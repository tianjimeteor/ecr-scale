/* ============================================================
 *  自知 · 应用引擎
 *  ------------------------------------------------------------
 *  职责：路由 / 存储 / 视图渲染 / 计分调度
 *  量表内容一律来自 window.SCALES，引擎不含任何量表专属知识，
 *  新增量表只需往 assets/scales/ 放一个模块并在 index.html 引入。
 * ============================================================ */
(function () {
  "use strict";

  /* ============ 存储 ============ */
  /* schema 2：记录自带量表版本与题库指纹。
   *
   * 为什么需要指纹：报告是拿「当前量表」给「历史作答」重新计分的。
   * 只要题目顺序、反向标记或维度归属变过一次，旧记录就会被静默地
   * 算成另一个分数——不报错，只是悄悄给出错误结论，而长期跟踪的
   * 全部价值恰恰建立在历史可比上。指纹对不上时改用记录里存的
   * 快照分数，并在界面上标出来。 */
  const KEY = "zizhi.records.v2";
  const KEY_V1 = "zizhi.records.v1";
  const THEME_KEY = "zizhi.theme";
  const DEVICE_KEY = "zizhi.device";
  const SCHEMA = 2;

  const lsGet = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };

  const uid = function (p) {
    return (p || "r") + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  };

  /* 本机标识：将来多设备同步时用于合并，不含任何个人信息 */
  const deviceId = (function () {
    let d = lsGet(DEVICE_KEY);
    if (!d) { d = uid("d"); lsSet(DEVICE_KEY, d); }
    return d;
  })();

  /* FNV-1a 32 位：只用于侦测题库漂移，不是密码学用途 */
  function hashStr(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return ("0000000" + h.toString(16)).slice(-8);
  }

  /* 题库指纹：题干 + 维度 + 反向标记 + 顺序，任何一项变了都会变 */
  const hashCache = {};
  function itemsHash(S) {
    if (hashCache[S.id]) return hashCache[S.id];
    const sig = S.items.map(function (it, i) {
      return i + "|" + (it.t || (it.left + "↔" + it.right)) + "|" + it.dim + "|" + (it.rev ? 1 : 0);
    }).join("\n") + "\n#" + S.points + "|" + S.dims.map(function (d) { return d.key; }).join(",");
    return (hashCache[S.id] = hashStr(sig));
  }

  /* 记录的结果类型：v2 存在 cached 里，v1 迁移记录也已归一 */
  function styleOf(rec) {
    return (rec.cached && rec.cached.style) || rec.style;
  }
  /* 记录的分数（快照），供列表与趋势图使用 */
  function scoresCache(rec) {
    return (rec.cached && rec.cached.scores) || rec.scores || {};
  }

  /* 记录的分数是否还能用当前量表重算 */
  function isFresh(rec) {
    const S = window.SCALES[rec.scaleId];
    if (!S) return false;
    if (!rec.itemsHash) return false;          /* 迁移来的旧记录，来源不明 */
    return rec.itemsHash === itemsHash(S);
  }

  /* 取分数：指纹一致就重算，否则用记录里的快照 */
  function scoresOf(rec) {
    const S = window.SCALES[rec.scaleId];
    if (isFresh(rec)) return S.score(rec.ans);
    return null;                                /* 调用方回退到 rec.cached */
  }

  const store = {
    all: function () {
      try {
        const raw = lsGet(KEY);
        const list = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(list)) return [];
        return list.filter(function (r) { return r && !r.deletedAt; });
      } catch (e) { return []; }
    },
    /* 含墓碑，导出与将来的同步需要 */
    raw: function () {
      try {
        const raw = lsGet(KEY);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
      } catch (e) { return []; }
    },
    save: function (list) {
      if (!lsSet(KEY, JSON.stringify(list))) {
        alert("保存失败：浏览器存储空间不足，或处于隐私模式。请先到「档案」页导出备份。");
        return false;
      }
      return true;
    },
    add: function (rec) { const l = store.raw(); l.push(rec); store.save(l); return rec; },
    get: function (id) { return store.all().find(function (r) { return r.id === id; }); },
    /* 软删除：留墓碑，将来同步时才知道「这条是删了」而不是「这台设备还没有」 */
    remove: function (id) {
      const l = store.raw();
      const r = l.find(function (x) { return x.id === id; });
      if (r) { r.deletedAt = new Date().toISOString(); r.updatedAt = r.deletedAt; }
      store.save(l);
    },
    clear: function () {
      const now = new Date().toISOString();
      store.save(store.raw().map(function (r) {
        if (!r.deletedAt) { r.deletedAt = now; r.updatedAt = now; }
        return r;
      }));
    },
    purge: function () { store.save([]); },
    forScale: function (scaleId) {
      return store.all()
        .filter(function (r) { return r.scaleId === scaleId; })
        .sort(function (a, b) { return new Date(a.takenAt) - new Date(b.takenAt); });
    }
  };

  /* ---- v1 → v2 迁移：只跑一次 ---- */
  (function migrate() {
    if (lsGet(KEY)) return;
    const old = lsGet(KEY_V1);
    if (!old) return;
    let list;
    try { list = JSON.parse(old); } catch (e) { return; }
    if (!Array.isArray(list) || !list.length) return;
    const now = new Date().toISOString();
    const out = list.map(function (r) {
      const S = window.SCALES[r.scaleId];
      let cached = { scores: r.scores, style: r.style };
      return {
        id: r.id, schema: SCHEMA,
        scaleId: r.scaleId,
        scaleVersion: S ? (S.version || "unknown") : "unknown",
        /* 迁移记录无法确认当时的题库，指纹留空 = 一律用快照分数 */
        itemsHash: null, migrated: true,
        takenAt: r.at, createdAt: r.at, updatedAt: now, deletedAt: null,
        deviceId: deviceId,
        ans: r.ans, durationMs: null, quality: null, note: "",
        cached: cached
      };
    });
    if (store.save(out)) {
      try { localStorage.setItem(KEY_V1 + ".backup", old); localStorage.removeItem(KEY_V1); } catch (e) {}
    }
  })();

  /* 把导入的记录整形成 schema 2。v1 备份、别的设备导出的都能吃 */
  function normalize(r) {
    const takenAt = r.takenAt || r.at || new Date().toISOString();
    return {
      id: r.id,
      schema: SCHEMA,
      scaleId: r.scaleId,
      scaleVersion: r.scaleVersion || "unknown",
      /* v1 没有指纹，留空表示「来源不明，只信快照」 */
      itemsHash: r.itemsHash || null,
      migrated: r.itemsHash ? !!r.migrated : true,
      takenAt: takenAt,
      createdAt: r.createdAt || takenAt,
      updatedAt: r.updatedAt || takenAt,
      deletedAt: r.deletedAt || null,
      deviceId: r.deviceId || "imported",
      ans: r.ans.slice(),
      durationMs: r.durationMs != null ? r.durationMs : null,
      quality: r.quality || null,
      note: r.note || "",
      cached: r.cached || { scores: r.scores, style: r.style }
    };
  }

  /* ---- 作答质量信号 ----
   * 不是为了评判用户，是为了让「这次结果可信度多高」变成可见的信息，
   * 也为将来汇总常模时过滤掉无效作答。 */
  function qualityOf(S, ans, durationMs) {
    const n = ans.length;
    const mid = (1 + S.points) / 2;
    let same = 1, sameRun = 1, atMid = 0;
    for (let i = 0; i < n; i++) {
      if (ans[i] === mid) atMid++;
      if (i > 0) {
        if (ans[i] === ans[i - 1]) { sameRun++; same = Math.max(same, sameRun); }
        else sameRun = 1;
      }
    }
    const perItem = durationMs ? durationMs / n : null;
    return {
      longestRun: same,
      straightLining: same >= Math.max(8, Math.round(n * 0.4)),
      midpointRatio: +(atMid / n).toFixed(3),
      msPerItem: perItem ? Math.round(perItem) : null,
      tooFast: perItem != null && perItem < 1200
    };
  }

  /* ============ 工具 ============ */
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const app = $("#app");
  const railFill = $("#railFill");

  const esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  const pad2 = function (n) { return String(n).padStart(2, "0"); };
  const fmtDate = function (iso) {
    const d = new Date(iso);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) +
           " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  };
  const fmtDay = function (iso) {
    const d = new Date(iso);
    return (d.getMonth() + 1) + "/" + d.getDate();
  };
  /* 7 点量表 → 0–100% */
  const pct = function (x) { return (x - 1) / 6 * 100; };

  const setRail = function (p) { railFill.style.width = (p * 100) + "%"; };

  const revealAll = function () {
    const nodes = app.querySelectorAll(".reveal");
    if (!nodes.length) return;
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) {
      nodes.forEach(function (n) { n.classList.add("in"); });
      return;
    }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    nodes.forEach(function (n) { io.observe(n); });
  };

  const scales = function () {
    return Object.keys(window.SCALES || {}).map(function (k) { return window.SCALES[k]; });
  };

  /* ============ 主题 ============ */
  (function theme() {
    const root = document.documentElement;
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (saved) root.setAttribute("data-theme", saved);
    $("#theme").addEventListener("click", function () {
      const dark = root.getAttribute("data-theme") === "dark" ||
        (!root.hasAttribute("data-theme") && matchMedia("(prefers-color-scheme:dark)").matches);
      const next = dark ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  })();

  /* ============ 路由 ============ */
  const routes = {
    "": viewHome,
    "test": viewTest,
    "report": viewReport,
    "history": viewHistory,
    "fun": viewFun
  };

  /* 趣味模式：切换 body 主题类与作品主题色（--wa）。
   * 正经量表不受影响；每次路由先复位，趣味视图自行开启。 */
  function funMode(on, accent) {
    document.body.classList.toggle("funmode", !!on);
    if (on && accent) document.body.style.setProperty("--wa", accent);
    else document.body.style.removeProperty("--wa");
  }

  /* 目标与当前哈希相同时不会触发 hashchange，需手动重绘 */
  function go(hash) {
    const norm = hash.replace(/\/$/, "");
    if (location.hash.replace(/\/$/, "") === norm) route();
    else location.hash = hash;
  }

  function route() {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    const fn = routes[parts[0] || ""] || viewHome;
    app.innerHTML = "";
    funMode(false);
    setRail(0);
    fn(parts.slice(1));
    syncNav(parts[0] || "");
    revealAll();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function syncNav(active) {
    document.querySelectorAll(".navbtn[data-route]").forEach(function (b) {
      if (b.dataset.route === active) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    const n = store.all().length;
    const badge = $("#histBadge");
    badge.textContent = n ? n : "";
    badge.hidden = !n;
  }

  /* ============ 视图：首页 ============ */
  function viewHome() {
    const recs = store.all().sort(function (a, b) { return new Date(b.takenAt) - new Date(a.takenAt); });
    /* 首页只列正式量表；带 category 的（如趣味测评）归入各自的子页面 */
    const list = scales().filter(function (S) { return !S.category; });
    const fun = scales().filter(function (S) { return S.category === "fun"; });

    app.innerHTML =
      '<section class="hero">' +
        '<div class="eyebrow">自我认识 · 测量档案</div>' +
        '<h1>看清自己在关系里的坐标</h1>' +
        '<p class="sub">这里收录经过验证的心理学量表。测完不只给你一个标签，而是给出你在连续维度上的具体位置、它对应的真实需求，以及随时间变化的轨迹。</p>' +
        '<div class="axisdemo">' +
          '<div class="axischip"><span class="sw" style="background:var(--anx)"></span><b>Anxiety</b>怕失去</div>' +
          '<div class="axischip"><span class="sw" style="background:var(--avo)"></span><b>Avoidance</b>怕靠近</div>' +
          '<div class="axischip"><span class="sw" style="background:var(--accent)"></span><b>Archive</b>多次测量可对比</div>' +
        '</div>' +
      '</section>' +

      (recs.length ?
      '<section class="sec reveal">' +
        '<div class="eyebrow">最近的记录</div>' +
        '<h2>你的档案</h2>' +
        '<p class="lead">共 ' + recs.length + ' 条记录，全部保存在这台设备的浏览器里。</p>' +
        '<div class="recent">' +
          recs.slice(0, 3).map(function (r) {
            const S = window.SCALES[r.scaleId];
            if (!S) return "";
            const st = S.styles[styleOf(r)];
            return '<button class="recentrow" data-open="' + r.id + '">' +
              '<span class="dot" style="background:' + st.color + '"></span>' +
              '<span class="t"><b>' + esc(st.name) + '</b> · ' + esc(S.short) + '</span>' +
              '<span class="d">' + fmtDate(r.takenAt) + '</span>' +
            '</button>';
          }).join("") +
        '</div>' +
        (recs.length > 3 ? '<div style="margin-top:14px"><button class="btn btn-ghost btn-sm" data-go="history">查看全部 ' + recs.length + ' 条 →</button></div>' : "") +
      '</section>' : "") +

      '<section class="sec reveal">' +
        '<div class="eyebrow">可用量表</div>' +
        '<h2>选择一个开始</h2>' +
        '<p class="lead">每份量表都标注了原始出处。这些是研究与教学中使用的自陈工具，测的是倾向的强弱，不是诊断。</p>' +
        '<div class="scalelist">' +
          list.map(function (S) {
            const n = store.forScale(S.id).length;
            return '<div class="scalecard ' + (S.ready ? "ready" : "soon") + '">' +
              '<div>' +
                '<div class="meta"><h3>' + esc(S.name) + '</h3><span class="tag">' + esc(S.short) + '</span>' +
                  (n ? '<span class="tag" style="border-color:var(--accent);color:var(--accent)">已测 ' + n + ' 次</span>' : "") +
                  (S.experimental ? '<span class="tag warn">未验证</span>' : "") +
                '</div>' +
                '<p class="desc">' + S.blurb + '</p>' +
                '<div class="facts"><span>' + S.items.length + ' 题</span><span>' + S.minutes + ' 分钟</span><span>' + S.domain + '</span></div>' +
              '</div>' +
              (S.ready ? '<button class="btn" data-start="' + S.id + '">开始测评</button>'
                       : '<span class="cta">敬请期待</span>') +
            '</div>';
          }).join("") +
          '<div class="scalecard soon">' +
            '<div>' +
              '<div class="meta"><h3>更多维度</h3><span class="tag">规划中</span></div>' +
              '<p class="desc">情绪调节、人际取向、自我概念清晰度等方向的量表会陆续加入，与已有记录并列在同一份档案里。</p>' +
            '</div>' +
            '<span class="cta">规划中</span>' +
          '</div>' +
        '</div>' +
      '</section>' +

      (fun.length ?
      '<section class="sec reveal">' +
        '<div class="eyebrow">趣味向</div>' +
        '<h2>换个轻松的测法</h2>' +
        '<p class="lead">正经量表之外的甜点区：从喜欢的作品里抽出核心维度，看看你和哪个角色最像。</p>' +
        '<button class="funentry" data-go="fun">' +
          '<span>' +
            '<span class="eyebrow" style="color:var(--accent)">Character Resonance</span>' +
            '<h3>二次元角色相似度测评</h3>' +
            '<p class="desc">把角色标定成多维坐标，与你的作答逐维对比，全员给出相似度百分比。</p>' +
            '<span class="works">' +
              fun.map(function (S) {
                return '<span><i style="background:' + S.accent + '"></i>' + esc(S.work) + '</span>';
              }).join("") +
            '</span>' +
          '</span>' +
          '<span class="arrow">→</span>' +
        '</button>' +
      '</section>' : "") +

      '<section class="sec reveal">' +
        '<div class="note">' +
          '<b>关于隐私。</b>所有作答与结果只写入这台设备浏览器的 localStorage，不会上传到任何服务器——这个站点没有后端。清除浏览器数据或换设备，记录就没了，需要保留请到「档案」页导出 JSON。' +
        '</div>' +
      '</section>';

  }

  /* ============ 视图：趣味测评索引 ============ */
  function viewFun() {
    const list = scales().filter(function (S) { return S.category === "fun"; });
    if (!list.length) return go("#/");
    funMode(true, null);

    const nChars = list.reduce(function (a, S) { return a + (S.characters || []).length; }, 0);
    const av = (window.FUN && window.FUN.avatar) || function () { return ""; };

    app.innerHTML =
      '<section class="funhero">' +
        '<div class="eyebrow">趣味向 · Character Resonance</div>' +
        '<h1>你和哪个<span class="grad">角色</span>最像？<span class="spark" aria-hidden="true">✦</span></h1>' +
        '<p class="sub">从每部作品里抽出六个核心维度，把主要角色标定成坐标，再看你的作答落在离谁最近的地方。不是「测你是谁」，是把你放进那个世界里比一比。</p>' +
        '<div class="funstats">' +
          '<span><b>' + list.length + '</b>部作品</span>' +
          '<span><b>' + nChars + '</b>位角色</span>' +
          '<span><b>6</b>维坐标</span>' +
          '<span><b>全员</b>相似度</span>' +
        '</div>' +
      '</section>' +

      '<div class="workgrid">' +
        list.map(function (S) {
          const n = store.forScale(S.id).length;
          return '<div class="workcard reveal" style="--wa:' + S.accent + '">' +
            '<div class="wtop">' +
              '<div>' +
                (S.jp ? '<div class="wjp">' + esc(S.jp) + '</div>' : "") +
                '<h3>' + esc(S.work) + '</h3>' +
              '</div>' +
              '<span class="wtag">' + esc(S.short) + '</span>' +
            '</div>' +
            '<p class="desc">' + S.blurb + '</p>' +
            '<div class="wroster">' +
              (S.characters || []).map(function (c) {
                return '<span class="rchip" title="' + esc(c.tag) + '">' + av(c, "sm") + esc(c.name) + '</span>';
              }).join("") +
            '</div>' +
            '<div class="wfoot">' +
              '<span class="facts"><span>' + S.items.length + ' 题</span><span>' + S.minutes + ' 分钟</span>' +
                (n ? '<span style="color:var(--wa)">已测 ' + n + ' 次</span>' : "") + '</span>' +
              '<button class="btn wbtn" data-start="' + S.id + '">开始测评</button>' +
            '</div>' +
          '</div>';
        }).join("") +
      '</div>' +

      '<section class="sec reveal">' +
        '<div class="note">' +
          '<b>先说清楚。</b>这一区是娱乐向内容，不是心理测量：维度选取与角色坐标都是本站的主观设定，没有任何学术依据。相似度低不代表你不喜欢那个角色，更不代表角色不好。<br><br>' +
          '<b>版权。</b>角色与作品的一切权利归原作者及相关权利方所有。本站不存储任何原作图像——角色头像经由 Bangumi 番组计划的公开 API 引用自外部，百科链接指向外部条目。结果同样只存在本机。' +
        '</div>' +
      '</section>';
  }

  /* ============ 视图：作答 ============ */
  function viewTest(args) {
    const S = window.SCALES[args[0]];
    if (!S) return go("#/");
    if (S.category === "fun") funMode(true, S.accent);

    const ans = new Array(S.items.length).fill(null);
    const per = S.perPage;
    const pages = Math.ceil(S.items.length / per);
    let page = -1; /* -1 = 说明页 */
    let startedAt = null;

    render();

    function answered() { return ans.filter(function (v) { return v !== null; }).length; }

    function render() {
      if (page < 0) return renderIntro();
      renderPage();
    }

    function renderIntro() {
      setRail(0);
      app.innerHTML =
        '<section class="hero">' +
          '<div class="eyebrow">' + esc(S.short) + ' · ' + esc(S.domain) + '</div>' +
          '<h1>' + esc(S.name) + '</h1>' +
          '<p class="sub">' + S.blurb + '</p>' +
          '<p class="hint" style="font-family:var(--mono);font-size:11.5px;color:var(--faint);margin-top:10px">' + esc(S.en) + '<br>' + S.cite + '</p>' +
        '</section>' +
        '<section class="sec">' +
          '<div class="card">' +
            '<div class="eyebrow">作答前</div>' +
            '<dl style="display:grid;grid-template-columns:auto 1fr;gap:12px 18px;align-items:baseline;margin:18px 0 0">' +
              S.brief.map(function (b) {
                return '<dt style="font-family:var(--mono);font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);white-space:nowrap">' + esc(b[0]) + '</dt>' +
                       '<dd style="margin:0;color:var(--ink-2);font-size:14.5px">' + b[1] + '</dd>';
              }).join("") +
            '</dl>' +
            '<div style="margin-top:26px;display:flex;gap:12px;flex-wrap:wrap">' +
              '<button class="btn" id="begin">开始作答</button>' +
              '<button class="btn btn-ghost" id="back">返回</button>' +
            '</div>' +
          '</div>' +
        '</section>';
      $("#begin").addEventListener("click", function () {
        startedAt = Date.now(); page = 0; render();
      });
      $("#back").addEventListener("click", function () { go("#/"); });
    }

    function renderPage() {
      const start = page * per, end = Math.min(start + per, S.items.length);
      let html =
        '<div class="qhead">' +
          '<div class="eyebrow">第 ' + (page + 1) + ' 组 / 共 ' + pages + ' 组</div>' +
          '<div class="count" id="counter">' + answered() + ' / ' + S.items.length + ' 已作答</div>' +
        '</div>' +
        '<div class="card">' +
          (S.optionLabels ? "" : '<div class="anchors"><span>1 ' + esc(S.anchors.low) + '</span><span>4 ' + esc(S.anchors.mid) + '</span><span>' + S.points + ' ' + esc(S.anchors.high) + '</span></div>') +
          '<div id="items">';
      for (let i = start; i < end; i++) {
        let opts = "";
        for (let v = 1; v <= S.points; v++) {
          const lb = S.itemFormat === "bipolar"
            ? (S.bipolarLabels ? S.bipolarLabels[v - 1] : null)
            : (S.optionLabels ? S.optionLabels[v - 1] : null);
          opts += '<label' + (lb ? ' title="' + esc(lb) + '"' : "") + '>' +
            '<input type="radio" name="q' + i + '" value="' + v + '"' + (ans[i] === v ? " checked" : "") + '>' +
            '<span class="v">' + v + '</span>' +
            (lb ? '<span class="lb">' + esc(lb) + '</span>' : "") +
          '</label>';
        }
        const it = S.items[i];
        if (S.itemFormat === "bipolar") {
          html += '<div class="item bipolar" data-i="' + i + '">' +
              '<div class="q"><div class="n">' + pad2(i + 1) + '</div>' +
                '<div class="poles"><span class="pl">' + esc(it.left) + '</span>' +
                '<span class="psep">还是</span>' +
                '<span class="pr">' + esc(it.right) + '</span></div></div>' +
              '<div class="scale bp" role="radiogroup">' + opts + '</div>' +
            '</div>';
        } else {
          html += '<div class="item" data-i="' + i + '">' +
              '<div class="q"><div class="n">' + pad2(i + 1) + '</div><div class="t">' + esc(it.t) + '</div></div>' +
              '<div class="scale" role="radiogroup">' + opts + '</div>' +
            '</div>';
        }
      }
      html += '</div>' +
          '<div class="nav">' +
            '<button class="btn btn-ghost" id="prev"' + (page === 0 ? ' style="visibility:hidden"' : "") + '>上一组</button>' +
            '<span class="hint" id="hint"></span>' +
            '<button class="btn" id="next">' + (page === pages - 1 ? "生成报告" : "下一组") + '</button>' +
          '</div>' +
        '</div>';
      app.innerHTML = html;

      app.querySelectorAll(".scale input").forEach(function (inp) {
        inp.addEventListener("change", function (e) {
          const i = +e.target.name.slice(1);
          ans[i] = +e.target.value;
          e.target.closest(".item").classList.remove("unanswered");
          $("#counter").textContent = answered() + " / " + S.items.length + " 已作答";
          setRail(answered() / S.items.length);
          sync();
        });
      });
      $("#prev").addEventListener("click", function () { if (page > 0) { page--; render(); window.scrollTo({ top: 0 }); } });
      $("#next").addEventListener("click", function () {
        if (!complete()) { flag(); return; }
        if (page < pages - 1) { page++; render(); window.scrollTo({ top: 0 }); }
        else finish();
      });
      sync();
      setRail(answered() / S.items.length);
    }

    function complete() {
      const start = page * per, end = Math.min(start + per, S.items.length);
      for (let i = start; i < end; i++) if (ans[i] === null) return false;
      return true;
    }
    function sync() {
      const ok = complete();
      $("#next").disabled = !ok;
      $("#hint").textContent = ok ? "" : "本组还有题目未作答";
    }
    function flag() {
      const start = page * per, end = Math.min(start + per, S.items.length);
      for (let i = start; i < end; i++) {
        const el = app.querySelector('.item[data-i="' + i + '"]');
        if (el) el.classList.toggle("unanswered", ans[i] === null);
      }
    }
    function finish() {
      const r = S.score(ans);
      const now = new Date().toISOString();
      const style = S.classify(r.scores);
      const rec = {
        id: uid(), schema: SCHEMA,
        scaleId: S.id,
        scaleVersion: S.version || "unknown",
        itemsHash: itemsHash(S),
        takenAt: now, createdAt: now, updatedAt: now, deletedAt: null,
        deviceId: deviceId,
        ans: ans.slice(),
        durationMs: startedAt ? Date.now() - startedAt : null,
        quality: qualityOf(S, ans, startedAt ? Date.now() - startedAt : null),
        note: "",
        /* 快照：题库将来若变动，这份分数仍然可读 */
        cached: { scores: r.scores, style: style }
      };
      store.add(rec);
      go("#/report/" + rec.id);
    }
  }

  /* ============ 通用渲染件 ============ */
  /* 供量表模块拼装报告分节；引擎本身不知道任何量表的内容结构 */
  const H = {
    esc: esc,
    pad2: pad2,
    /* 值在量程内的百分比 */
    pos: function (v, min, max) { return (v - min) / (max - min) * 100; },

    prose: function (paras) {
      return '<div class="prose">' + paras.map(function (p) { return "<p>" + p + "</p>"; }).join("") + '</div>';
    },

    list: function (arr) {
      return '<div class="needs">' + arr.map(function (t, i) {
        return '<div class="need"><div class="k">' + pad2(i + 1) + '</div><div class="b">' + t + '</div></div>';
      }).join("") + '</div>';
    },

    compare: function (pairs, lhead, rhead) {
      return '<div class="cmp">' +
        '<div class="head"><div class="lab">' + esc(lhead) + '</div><div class="lab" style="padding-left:22px">' + esc(rhead) + '</div></div>' +
        pairs.map(function (p) {
          return '<div class="row">' +
            '<div class="c l"><div class="lab">' + esc(lhead) + '</div><div class="v">「' + p[0] + '」</div></div>' +
            '<div class="c r"><div class="lab">' + esc(rhead) + '</div><div class="v">' + p[1] + '</div></div></div>';
        }).join("") + '</div>';
    },

    /* groups: [{name, color, rows:[{t, rev, raw, s}]}] */
    evidence: function (groups) {
      return '<div class="evid">' + groups.map(function (g) {
        return '<div class="eyebrow" style="margin:4px 0 2px;color:' + g.color + '">' + esc(g.name) + '</div>' +
          g.rows.map(function (o) {
            return '<div class="ev" style="border-left-color:' + g.color + '">' +
              '<div class="txt">' + esc(o.t) + (o.rev ? ' <em>（反向题）</em>' : "") + '</div>' +
              '<div class="sc">你答 ' + o.raw + " → 计 " + o.s + '</div></div>';
          }).join("");
      }).join("") + '</div>';
    },

    /* 二维象限定位图（需要 S.quadrants） */
    quadrant: function (S, scores, styleKey, prevScores, prevStyleKey) {
      const dx = S.dims[1], dy = S.dims[0];
      const xmin = dx.min != null ? dx.min : 1, xmax = dx.max != null ? dx.max : S.points;
      const ymin = dy.min != null ? dy.min : 1, ymax = dy.max != null ? dy.max : S.points;
      const px = H.pos(scores[dx.key], xmin, xmax), py = H.pos(scores[dy.key], ymin, ymax);
      const col = S.styles[styleKey].color;
      const quads = S.quadrants.map(function (q) {
        const qs = S.styles[q.key], on = q.key === styleKey;
        return '<div class="quad' + (on ? " on" : "") + '" style="' + q.y + ':0;' + q.x + ':0;color:' + qs.color +
          (on ? ';background:color-mix(in srgb,' + qs.color + ' 11%,transparent)' : "") + '">' +
          '<b' + (on ? ' style="color:' + qs.color + '"' : "") + '>' + esc(qs.name) + '</b><i>' + esc(qs.tag) + '</i></div>';
      }).join("");
      return '<div class="plot-wrap"><div class="plot" style="color:' + col + '">' + quads +
          '<div class="axis ax-h"></div><div class="axis ax-v"></div>' +
          (prevScores ? '<div class="pin ghost" style="background:' + S.styles[prevStyleKey].color +
            ';left:' + H.pos(prevScores[dx.key], xmin, xmax) + '%;bottom:' + H.pos(prevScores[dy.key], ymin, ymax) + '%"></div>' : "") +
          '<div class="cross" id="cx" style="height:1px;left:0;width:0"></div>' +
          '<div class="cross" id="cy" style="width:1px;bottom:0;height:0"></div>' +
          '<div class="pin" id="pin" data-x="' + px + '" data-y="' + py + '" style="background:' + col + ';left:50%;bottom:50%"></div>' +
        '</div><div class="axlabel">← ' + esc(dx.name) + ' →</div></div>';
    },

    /* 双极量表条：以中点为界向两侧偏移 */
    dichotomy: function (S, scores) {
      return '<div class="dich">' + S.dims.map(function (d) {
        const min = d.min, max = d.max, mid = (min + max) / 2;
        const v = scores[d.key];
        const toHigh = v > mid;
        const frac = Math.abs(v - mid) / ((max - min) / 2) * 50;
        return '<div class="drow">' +
          '<span class="dp lo' + (toHigh ? "" : " win") + '">' + esc(d.poles.low) + '</span>' +
          '<span class="dbar"><i class="mid"></i>' +
            '<i class="fillbar" style="' + (toHigh ? "left:50%" : "right:50%") + ';width:' + frac + '%;background:' + d.color + '"></i>' +
          '</span>' +
          '<span class="dp hi' + (toHigh ? " win" : "") + '">' + esc(d.poles.high) + '</span>' +
          '<span class="dnum">' + v + '</span>' +
        '</div>';
      }).join("") + '</div>';
    },

    /* N 维剖面：按分数排序的横条 */
    profile: function (dims, scores, min, max) {
      const sorted = dims.slice().sort(function (x, y) { return scores[y.key] - scores[x.key]; });
      return '<div class="prof">' + sorted.map(function (d, i) {
        const w = H.pos(scores[d.key], min, max);
        return '<div class="prow' + (i < 2 ? " top" : "") + '">' +
          '<span class="pname">' + esc(d.name) + '<em>' + esc(d.en) + '</em></span>' +
          '<span class="pbar"><i style="width:' + w + '%;background:' + d.color + '"></i></span>' +
          '<span class="pnum">' + scores[d.key].toFixed(1) + '</span>' +
        '</div>';
      }).join("") + '</div>';
    }
  };

  /* 作答质量提示：不是评判，是让「这次结果可信度多高」变成可见信息 */
  function qualityNote(rec) {
    const q = rec.quality;
    if (!q) return "";
    const flags = [];
    if (q.straightLining) {
      flags.push("有连续 " + q.longestRun + " 题选了同一个选项。连续相同的作答通常意味着注意力已经离开题目，" +
        "这会让分数向中间收拢，拉平本来存在的差异。");
    }
    if (q.tooFast) {
      flags.push("平均每题只用了 " + (q.msPerItem / 1000).toFixed(1) + " 秒。" +
        "读完题干并做出判断一般需要更久，这次的结果建议只当参考。");
    }
    if (q.midpointRatio > 0.6) {
      flags.push("有 " + Math.round(q.midpointRatio * 100) + "% 的题选了中间档。" +
        "中间档过多时，各维度分数会互相靠拢，排名和归类都会失去区分度。");
    }
    if (!flags.length) return "";
    return '<section class="sec reveal"><div class="note warn">' +
      '<b>关于这次作答本身。</b>系统注意到以下情况，它们会影响结果的可信度：<br><br>' +
      flags.map(function (f) { return "· " + f; }).join("<br><br>") +
      '<br><br>这条提示只存在你自己的设备上，不会上传，也不影响记录保存。' +
      '</div></section>';
  }

  /* ============ 视图：报告 ============ */
  function viewReport(args) {
    const rec = store.get(args[0]);
    if (!rec) return go("#/");
    const S = window.SCALES[rec.scaleId];
    if (!S) return go("#/");
    if (S.category === "fun") funMode(true, S.accent);

    /* 题库指纹一致才重算；否则只用记录里的快照分数 */
    const live = scoresOf(rec);
    const stale = !live;
    const r = live || { scores: (rec.cached && rec.cached.scores) || {}, by: {}, a: [], v: [] };
    const styleKey = styleOf(rec);
    const St = S.styles[styleKey] || S.styles[Object.keys(S.styles)[0]];

    const hist = store.forScale(S.id);
    const myIdx = hist.findIndex(function (x) { return x.id === rec.id; });
    const prev = myIdx > 0 ? hist[myIdx - 1] : null;

    /* --- 维度量尺：有常模的画常模带，没有的只画量程 --- */
    const meters = S.dims.map(function (d) {
      const min = d.min != null ? d.min : 1, max = d.max != null ? d.max : S.points;
      const val = r.scores[d.key];
      const prevVal = prev ? scoresCache(prev)[d.key] : null;
      let delta = "";
      if (prevVal != null) {
        const dv = val - prevVal;
        delta = Math.abs(dv) < 0.005
          ? '<span class="delta">较上次持平</span>'
          : '<span class="delta">较上次 ' + (dv > 0 ? "↑" : "↓") + " " + Math.abs(dv).toFixed(2) + '</span>';
      }
      let band = "";
      let foot = '<span>' + min + '</span><span></span><span>' + max + '</span>';
      let desc = "";
      if (d.norm) {
        const lo = H.pos(d.norm.m - 0.5 * d.norm.sd, min, max);
        const hi = H.pos(d.norm.m + 0.5 * d.norm.sd, min, max);
        band = '<div class="norm" style="left:' + lo + '%;width:' + (hi - lo) + '%"></div>';
        foot = '<span>' + min + '</span><span>灰色区间 = 一般人群常模范围 (' +
          (d.norm.m - 0.5 * d.norm.sd).toFixed(1) + "–" + (d.norm.m + 0.5 * d.norm.sd).toFixed(1) +
          ')</span><span>' + max + '</span>';
      }
      if (S.dimtext && S.dimtext[d.key]) {
        const t = S.dimtext[d.key][S.level(val, d.key)];
        desc = '<p class="mdesc"><strong>' + esc(t[0]) + '。</strong>' + esc(t[1]) + " " + delta + '</p>';
      } else if (delta) {
        desc = '<p class="mdesc">' + (d.gloss ? esc(d.gloss) + " " : "") + delta + '</p>';
      } else if (d.gloss) {
        desc = '<p class="mdesc">' + esc(d.gloss) + '</p>';
      }
      return '<div class="meter">' +
        '<div class="mtop"><span class="mname">' + esc(d.name) + ' <span>' + esc(d.en) + '</span></span>' +
        '<span class="mval" style="color:' + d.color + '">' + (Number.isInteger(val) ? val : val.toFixed(2)) +
          '<small> / ' + max + '</small></span></div>' +
        '<div class="track">' + band + '<div class="fill" data-w="' + H.pos(val, min, max) + '" style="background:' + d.color + '"></div></div>' +
        '<div class="mfoot">' + foot + '</div>' + desc + '</div>';
    }).join("");

    /* --- 量表自己提供的分节 --- */
    const ctx = { rec: rec, S: S, r: r, St: St, prev: prev, H: H, styleKey: styleKey, stale: stale };
    const sections = (S.sections && !stale ? S.sections(ctx) : []).map(function (s) {
      return '<section class="sec reveal">' +
        (s.eyebrow ? '<div class="eyebrow">' + esc(s.eyebrow) + '</div>' : "") +
        (s.title ? '<h2>' + esc(s.title) + '</h2>' : "") +
        (s.lead ? '<p class="lead">' + s.lead + '</p>' : "") +
        '<div' + (s.title || s.eyebrow ? ' style="margin-top:16px"' : "") + '>' + s.html + '</div>' +
      '</section>';
    }).join("");

    const disclaimer = (S.disclaimer || []).map(function (d) {
      return '<b>' + esc(d[0]) + '</b>' + d[1];
    }).join("<br><br>");

    app.innerHTML =
      (stale ? '<div class="stalebar">' +
        '<b>这条记录来自旧版量表。</b>题库或计分方式在这次作答之后改动过，' +
        '因此下面显示的是<b>当时存下的分数快照</b>，而不是用现在的量表重算的结果。' +
        '需要可比的最新数据，请重新测一次。</div>' : "") +
      '<section class="rhead">' +
        '<div class="styleline"><span class="dot" style="background:' + St.color + '"></span>' +
          esc(S.short) + ' · ' + esc(St.tag) + '</div>' +
        '<h1>' + esc(St.name) + ' <span style="font-family:var(--mono);font-size:15px;color:var(--muted);letter-spacing:.04em">' + esc(St.en) + '</span></h1>' +
        '<p class="lead" style="color:var(--muted);font-size:14.5px;max-width:56ch;margin-top:8px">' +
          '测于 ' + fmtDate(rec.takenAt) +
          (prev ? '，上一次是 ' + fmtDate(prev.takenAt) + '，下方标出了变化。' : '。这是你的第一次记录，再测一次就能看到变化轨迹。') +
        '</p>' +
      '</section>' +
      '<div class="card"><div class="meters">' + meters + '</div></div>' +
      qualityNote(rec) +
      sections +
      (disclaimer ? '<section class="sec reveal"><div class="note">' + disclaimer + '</div></section>' : "") +
      '<div class="foot">' +
        '<button class="btn btn-ghost" data-go="history">查看档案</button>' +
        '<button class="btn btn-ghost" data-retest="' + S.id + '">再测一次</button>' +
        '<button class="btn btn-ghost" data-go="">返回首页</button>' +
        '<span class="hint">本次结果已存入档案。</span>' +
      '</div>';

    /* 动画：量尺充填与象限定位点 */
    requestAnimationFrame(function () {
      setTimeout(function () {
        app.querySelectorAll(".fill").forEach(function (f) { f.style.width = f.dataset.w + "%"; });
        const pin = $("#pin");
        if (pin) {
          const px = pin.dataset.x, py = pin.dataset.y;
          pin.style.left = px + "%"; pin.style.bottom = py + "%";
          $("#cx").style.width = px + "%"; $("#cx").style.bottom = py + "%";
          $("#cy").style.height = py + "%"; $("#cy").style.left = px + "%";
        }
      }, 90);
    });
    setRail(1);
  }

  /* ============ 视图：档案 ============ */
  function viewHistory() {
    const all = store.all().sort(function (a, b) { return new Date(b.takenAt) - new Date(a.takenAt); });

    if (!all.length) {
      app.innerHTML =
        '<section class="hhead"><div><div class="eyebrow">档案</div><h1>还没有记录</h1></div></section>' +
        '<div class="empty"><h3>测完第一份量表后，记录会出现在这里</h3>' +
        '<p class="hint">两次以上的记录会自动生成变化趋势图。</p>' +
        '<div style="margin-top:22px"><button class="btn" data-go="">去选量表</button></div></div>';
      return;
    }

    /* 按量表分组画趋势 */
    const groups = {};
    all.forEach(function (r) { (groups[r.scaleId] = groups[r.scaleId] || []).push(r); });

    app.innerHTML =
      '<section class="hhead">' +
        '<div><div class="eyebrow">档案</div><h1>你的测量记录</h1>' +
        '<p class="hint">共 ' + all.length + ' 条，保存在本机浏览器。</p></div>' +
        '<div class="tools">' +
          '<button class="btn btn-ghost btn-sm" id="export">导出 JSON</button>' +
          '<button class="btn btn-ghost btn-sm" id="importBtn">导入</button>' +
          '<button class="btn btn-danger btn-sm" id="clear">清空</button>' +
          '<input type="file" id="importFile" accept="application/json" hidden>' +
        '</div>' +
      '</section>' +

      Object.keys(groups).map(function (sid) {
        const S = window.SCALES[sid];
        if (!S) return "";
        const asc = store.forScale(sid);
        return (asc.length >= 2 ? '<div class="trend reveal">' + trendSvg(S, asc) + '</div>' : "") +
          '<div class="hlist">' +
            groups[sid].map(function (r, i) {
              const st = S.styles[styleOf(r)];
              const idx = asc.findIndex(function (x) { return x.id === r.id; });
              const before = idx > 0 ? asc[idx - 1] : null;
              return '<div class="hrow">' +
                '<span class="idx">#' + (idx + 1) + '</span>' +
                '<button class="main" data-open="' + r.id + '">' +
                  '<span class="style"><span class="dot" style="background:' + st.color + '"></span>' + esc(st.name) + '</span>' +
                  '<span class="when">' + fmtDate(r.takenAt) + ' · ' + esc(S.short) + '</span>' +
                '</button>' +
                '<span class="nums">' +
                  (S.historyDims || S.dims).slice(0, 3).map(function (d) {
                    const v = scoresCache(r)[d.key];
                    const b = before ? scoresCache(before)[d.key] : null;
                    /* 记录可能来自缺少该维度的旧版量表，缺就留空而不是让整页崩掉 */
                    if (v == null) return '<span><u>' + esc(d.short || d.name) + '</u>—</span>';
                    return '<span><u>' + esc(d.short || d.name) + '</u>' +
                      (Number.isInteger(v) ? v : v.toFixed(2)) + arrow(v, b) + '</span>';
                  }).join('') +
                '</span>' +
                '<button class="del" data-del="' + r.id + '" aria-label="删除这条记录" title="删除">' +
                  '<svg viewBox="0 0 24 24"><path d="M4 7h16M9.5 7V5h5v2M6.5 7l1 12h9l1-12"/></svg>' +
                '</button>' +
              '</div>';
            }).join("") +
          '</div>';
      }).join("") +

      '<section class="sec reveal"><div class="note">' +
        '<b>怎么看变化。</b>依恋分数会随生活阶段和当前关系而移动，短期内的小幅波动（±0.3 以内）更多反映当下心情，不必过度解读。真正有意义的是<b>跨越几个月的方向性变化</b>。<br><br>' +
        '<b>导出与备份。</b>清除浏览器数据、换设备或换浏览器都会丢失记录。导出的 JSON 包含每次的原始作答，重新导入即可完整还原。' +
      '</div></section>';

    $("#export").addEventListener("click", function () {
      /* 自描述备份：连量表快照一起带走，日后题库改了也还原得回来 */
      const recs = store.raw();
      const used = {};
      recs.forEach(function (r) { used[r.scaleId] = true; });
      const payload = {
        app: "zizhi", schema: SCHEMA, exportedAt: new Date().toISOString(),
        deviceId: deviceId, count: recs.length,
        scales: Object.keys(used).map(function (id) {
          const S = window.SCALES[id];
          if (!S) return { id: id, missing: true };
          return { id: id, name: S.name, short: S.short, version: S.version || "unknown",
                   itemsHash: itemsHash(S), points: S.points,
                   dims: S.dims.map(function (d) { return { key: d.key, name: d.name, min: d.min, max: d.max }; }),
                   items: S.items.map(function (it) { return it.t || (it.left + " ↔ " + it.right); }) };
        }),
        records: recs
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "自知-档案-" + new Date().toISOString().slice(0, 10) + ".json";
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
    $("#importBtn").addEventListener("click", function () { $("#importFile").click(); });
    $("#importFile").addEventListener("change", function (e) {
      const f = e.target.files[0]; if (!f) return;
      const fr = new FileReader();
      fr.onload = function () {
        try {
          const data = JSON.parse(fr.result);
          const incoming = Array.isArray(data) ? data : data.records;
          if (!Array.isArray(incoming)) throw new Error("格式不符");
          const have = store.raw();
          const byId = {};
          have.forEach(function (r) { byId[r.id] = r; });
          let added = 0, updated = 0, skipped = 0;
          incoming.forEach(function (r) {
            if (!r || !r.id || !r.scaleId || !Array.isArray(r.ans)) { skipped++; return; }
            const rec = normalize(r);
            const cur = byId[rec.id];
            if (!cur) { have.push(rec); byId[rec.id] = rec; added++; return; }
            /* 同一条记录以 updatedAt 较新的为准，删除也是一种更新 */
            if (new Date(rec.updatedAt || 0) > new Date(cur.updatedAt || 0)) {
              Object.keys(rec).forEach(function (k) { cur[k] = rec[k]; });
              updated++;
            } else skipped++;
          });
          store.save(have);
          alert("导入完成：新增 " + added + " 条，更新 " + updated + " 条，跳过 " + skipped + " 条。");
          route();
        } catch (err) { alert("导入失败：文件不是有效的档案 JSON。"); }
      };
      fr.readAsText(f);
    });
    $("#clear").addEventListener("click", function () {
      if (confirm("清空全部 " + store.all().length + " 条记录？建议先导出备份。此操作不可撤销。")) { store.clear(); route(); }
    });
  }

  function arrow(now, before) {
    if (before == null) return "";
    const d = now - before;
    if (Math.abs(d) < 0.005) return '<span style="color:var(--faint)"> =</span>';
    return '<span style="color:var(--faint)"> ' + (d > 0 ? "↑" : "↓") + Math.abs(d).toFixed(2) + "</span>";
  }

  /* 趋势图：x = 第几次，y = 各维度的共同量程
   * 维度可能没有常模（如 OEJTS），也可能量程不是 1..points，两者都要兼容 */
  function trendSvg(S, asc) {
    const W = 660, HH = 220, mL = 32, mR = 14, mT = 12, mB = 26;
    const iw = W - mL - mR, ih = HH - mT - mB;

    const lo = Math.min.apply(null, S.dims.map(function (d) { return d.min != null ? d.min : 1; }));
    const hi = Math.max.apply(null, S.dims.map(function (d) { return d.max != null ? d.max : S.points; }));

    const x = function (i) { return mL + (asc.length === 1 ? iw / 2 : iw * i / (asc.length - 1)); };
    const y = function (v) { return mT + ih * (1 - (v - lo) / (hi - lo)); };

    /* 刻度：量程小的逐格标，量程大的取 5 档 */
    const ticks = [];
    if (hi - lo <= 8) {
      for (let v = lo; v <= hi; v++) ticks.push(v);
    } else {
      for (let k = 0; k <= 4; k++) ticks.push(Math.round(lo + (hi - lo) * k / 4));
    }

    let g = "";
    ticks.forEach(function (v) {
      g += '<line class="gl" x1="' + mL + '" y1="' + y(v) + '" x2="' + (W - mR) + '" y2="' + y(v) + '"/>' +
           '<text class="yl" x="' + (mL - 7) + '" y="' + (y(v) + 3) + '" text-anchor="end">' + v + '</text>';
    });

    /* 常模带：只有声明了 norm 的维度才画 */
    let hasNorm = false;
    S.dims.forEach(function (d) {
      if (!d.norm) return;
      hasNorm = true;
      const y1 = y(d.norm.m + 0.5 * d.norm.sd), y2 = y(d.norm.m - 0.5 * d.norm.sd);
      g += '<rect class="nb" x="' + mL + '" y="' + y1 + '" width="' + iw + '" height="' + (y2 - y1) + '" opacity=".55"/>';
    });

    /* 线与点 */
    S.dims.forEach(function (d) {
      const pts = asc.map(function (r, i) { return x(i) + "," + y(scoresCache(r)[d.key]); });
      g += '<polyline class="ln" points="' + pts.join(" ") + '" stroke="' + d.color + '"/>';
      asc.forEach(function (r, i) {
        const v = scoresCache(r)[d.key];
        g += '<circle class="pt" cx="' + x(i) + '" cy="' + y(v) + '" r="3.6" fill="' + d.color + '"><title>' +
             d.name + " " + (Number.isInteger(v) ? v : v.toFixed(2)) + " · " + fmtDate(r.takenAt) + '</title></circle>';
      });
    });

    asc.forEach(function (r, i) {
      const showIt = i === 0 || i === asc.length - 1 || asc.length <= 4;
      if (showIt) g += '<text class="xl" x="' + x(i) + '" y="' + (HH - 8) + '" text-anchor="middle">' + fmtDay(r.takenAt) + '</text>';
    });

    return '<div class="tlegend">' +
        S.dims.map(function (d) { return '<span><i style="background:' + d.color + '"></i>' + esc(d.short || d.name) + '</span>'; }).join("") +
        (hasNorm ? '<span><i style="background:var(--surface-3)"></i>常模区间</span>' : "") +
        '<span style="margin-left:auto;color:var(--faint)">' + esc(S.short) + ' · ' + asc.length + ' 次</span>' +
      '</div>' +
      '<svg viewBox="0 0 ' + W + " " + HH + '" role="img" aria-label="' + esc(S.short) + '各维度随时间的变化趋势">' + g + '</svg>';
  }

  /* ============ 启动 ============ */
  /* 单一委托处理器：#app 跨路由复用，逐视图挂监听会导致监听器叠加 */
  app.addEventListener("click", function (e) {
    const s = e.target.closest("[data-start]");
    if (s) return go("#/test/" + s.dataset.start);
    const rt = e.target.closest("[data-retest]");
    if (rt) return go("#/test/" + rt.dataset.retest);
    const o = e.target.closest("[data-open]");
    if (o) return go("#/report/" + o.dataset.open);
    const d = e.target.closest("[data-del]");
    if (d) {
      if (confirm("删除这条记录？此操作不可撤销。")) { store.remove(d.dataset.del); route(); }
      return;
    }
    const g = e.target.closest("[data-go]");
    if (g) return go("#/" + g.dataset.go);
  });

  document.querySelectorAll("[data-nav]").forEach(function (b) {
    b.addEventListener("click", function () { go("#/" + b.dataset.nav); });
  });
  window.addEventListener("hashchange", route);
  route();
})();
