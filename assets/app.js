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
  const KEY = "zizhi.records.v1";
  const THEME_KEY = "zizhi.theme";

  const store = {
    all: function () {
      try {
        const raw = localStorage.getItem(KEY);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
      } catch (e) { return []; }
    },
    save: function (list) {
      try { localStorage.setItem(KEY, JSON.stringify(list)); return true; }
      catch (e) { alert("保存失败：浏览器存储空间不足或被禁用。"); return false; }
    },
    add: function (rec) { const l = store.all(); l.push(rec); store.save(l); return rec; },
    get: function (id) { return store.all().find(function (r) { return r.id === id; }); },
    remove: function (id) { store.save(store.all().filter(function (r) { return r.id !== id; })); },
    clear: function () { store.save([]); },
    /* 同一量表、按时间升序 */
    forScale: function (scaleId) {
      return store.all()
        .filter(function (r) { return r.scaleId === scaleId; })
        .sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
    }
  };

  const uid = function () {
    return "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };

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
    "history": viewHistory
  };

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
    const recs = store.all().sort(function (a, b) { return new Date(b.at) - new Date(a.at); });
    const list = scales();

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
            const st = S.styles[r.style];
            return '<button class="recentrow" data-open="' + r.id + '">' +
              '<span class="dot" style="background:' + st.color + '"></span>' +
              '<span class="t"><b>' + esc(st.name) + '</b> · ' + esc(S.short) + '</span>' +
              '<span class="d">' + fmtDate(r.at) + '</span>' +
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

      '<section class="sec reveal">' +
        '<div class="note">' +
          '<b>关于隐私。</b>所有作答与结果只写入这台设备浏览器的 localStorage，不会上传到任何服务器——这个站点没有后端。清除浏览器数据或换设备，记录就没了，需要保留请到「档案」页导出 JSON。' +
        '</div>' +
      '</section>';

  }

  /* ============ 视图：作答 ============ */
  function viewTest(args) {
    const S = window.SCALES[args[0]];
    if (!S) return go("#/");

    const ans = new Array(S.items.length).fill(null);
    const per = S.perPage;
    const pages = Math.ceil(S.items.length / per);
    let page = -1; /* -1 = 说明页 */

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
      $("#begin").addEventListener("click", function () { page = 0; render(); });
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
      const rec = {
        id: uid(), scaleId: S.id, at: new Date().toISOString(),
        ans: ans.slice(), scores: r.scores, style: S.classify(r.scores)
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

  /* ============ 视图：报告 ============ */
  function viewReport(args) {
    const rec = store.get(args[0]);
    if (!rec) return go("#/");
    const S = window.SCALES[rec.scaleId];
    if (!S) return go("#/");

    const r = S.score(rec.ans);
    const St = S.styles[rec.style];

    const hist = store.forScale(S.id);
    const myIdx = hist.findIndex(function (x) { return x.id === rec.id; });
    const prev = myIdx > 0 ? hist[myIdx - 1] : null;

    /* --- 维度量尺：有常模的画常模带，没有的只画量程 --- */
    const meters = S.dims.map(function (d) {
      const min = d.min != null ? d.min : 1, max = d.max != null ? d.max : S.points;
      const val = r.scores[d.key];
      const prevVal = prev ? prev.scores[d.key] : null;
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
    const ctx = { rec: rec, S: S, r: r, St: St, prev: prev, H: H };
    const sections = (S.sections ? S.sections(ctx) : []).map(function (s) {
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
      '<section class="rhead">' +
        '<div class="styleline"><span class="dot" style="background:' + St.color + '"></span>' +
          esc(S.short) + ' · ' + esc(St.tag) + '</div>' +
        '<h1>' + esc(St.name) + ' <span style="font-family:var(--mono);font-size:15px;color:var(--muted);letter-spacing:.04em">' + esc(St.en) + '</span></h1>' +
        '<p class="lead" style="color:var(--muted);font-size:14.5px;max-width:56ch;margin-top:8px">' +
          '测于 ' + fmtDate(rec.at) +
          (prev ? '，上一次是 ' + fmtDate(prev.at) + '，下方标出了变化。' : '。这是你的第一次记录，再测一次就能看到变化轨迹。') +
        '</p>' +
      '</section>' +
      '<div class="card"><div class="meters">' + meters + '</div></div>' +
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
    const all = store.all().sort(function (a, b) { return new Date(b.at) - new Date(a.at); });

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
              const st = S.styles[r.style];
              const idx = asc.findIndex(function (x) { return x.id === r.id; });
              const before = idx > 0 ? asc[idx - 1] : null;
              return '<div class="hrow">' +
                '<span class="idx">#' + (idx + 1) + '</span>' +
                '<button class="main" data-open="' + r.id + '">' +
                  '<span class="style"><span class="dot" style="background:' + st.color + '"></span>' + esc(st.name) + '</span>' +
                  '<span class="when">' + fmtDate(r.at) + ' · ' + esc(S.short) + '</span>' +
                '</button>' +
                '<span class="nums">' +
                  (S.historyDims || S.dims).slice(0, 3).map(function (d) {
                    const v = r.scores[d.key];
                    const b = before ? before.scores[d.key] : null;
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
      const blob = new Blob([JSON.stringify({ app: "zizhi", version: 1, exportedAt: new Date().toISOString(), records: store.all() }, null, 2)], { type: "application/json" });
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
          const have = store.all(), ids = new Set(have.map(function (r) { return r.id; }));
          let added = 0;
          incoming.forEach(function (r) {
            if (r && r.id && r.scaleId && Array.isArray(r.ans) && !ids.has(r.id)) { have.push(r); added++; }
          });
          store.save(have);
          alert("已导入 " + added + " 条新记录" + (incoming.length - added ? "，跳过 " + (incoming.length - added) + " 条重复或无效记录。" : "。"));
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
      const pts = asc.map(function (r, i) { return x(i) + "," + y(r.scores[d.key]); });
      g += '<polyline class="ln" points="' + pts.join(" ") + '" stroke="' + d.color + '"/>';
      asc.forEach(function (r, i) {
        const v = r.scores[d.key];
        g += '<circle class="pt" cx="' + x(i) + '" cy="' + y(v) + '" r="3.6" fill="' + d.color + '"><title>' +
             d.name + " " + (Number.isInteger(v) ? v : v.toFixed(2)) + " · " + fmtDate(r.at) + '</title></circle>';
      });
    });

    asc.forEach(function (r, i) {
      const showIt = i === 0 || i === asc.length - 1 || asc.length <= 4;
      if (showIt) g += '<text class="xl" x="' + x(i) + '" y="' + (HH - 8) + '" text-anchor="middle">' + fmtDay(r.at) + '</text>';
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
