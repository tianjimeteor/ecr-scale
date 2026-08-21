/* ============================================================
 *  趣味测评 · 角色相似度工厂
 *  Character Resonance — shared factory
 *
 *  这是娱乐向内容，不是心理测量。维度选取与角色坐标均为
 *  本站主观设定，没有任何学术依据。
 *
 *  模型（v2 双因子）：受测者在 N 个维度上作答取均值（1–5），
 *  与每位角色的设定坐标算两个互补的贴近度再加权：
 *    - 水平贴近 simLevel = 1 − rms/4     （分数绝对位置像不像）
 *    - 形状贴近 simShape = (pearson + 1)/2（剖面起伏的模式像不像）
 *    sim = 100 × (0.65·simLevel + 0.35·simShape)
 *  引入形状项的原因：作答有宽松/严格倾向的人整体分数会齐涨齐落，
 *  只看距离会被这种反应风格带偏；剖面相关对整体抬高/压低不敏感，
 *  抓的是「哪强哪弱」的模式。两项都为满时 sim = 100。
 *  用户作答完全拉平（无起伏）时相关无定义，形状项记 0.5（中性）。
 *
 *  头像：不在仓库里存任何原作图像。角色配置了 bgm（Bangumi
 *  角色 id）时，经由番组计划的公开 API 引用外部图片；加载失败
 *  或未配置时回退为角色配色的首字徽章，页面不会开天窗。
 *
 *  各作品模块只提供数据（维度、题库、角色坐标与画像），
 *  由本工厂拼装成 window.SCALES 契约要求的量表对象。
 * ============================================================ */
window.SCALES = window.SCALES || {};
window.FUN = window.FUN || {};
(function () {
  "use strict";

  const OPTS = ["完全不像我", "不太像我", "一半一半", "比较像我", "非常像我"];

  const esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };

  /* 角色头像：Bangumi 公开 API 引用 + 首字徽章兜底。
   * onerror 移除 img 后，底下的首字徽章自然露出。 */
  const avatar = function (c, size) {
    const img = c.bgm
      ? '<img src="https://api.bgm.tv/v0/characters/' + c.bgm + '/image?type=medium" alt="" ' +
        'loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">'
      : "";
    return '<span class="cav' + (size ? " " + size : "") + '" style="--cc:' + c.color + '">' +
      '<i>' + esc(String(c.name).slice(0, 1)) + '</i>' + img + '</span>';
  };
  window.FUN.avatar = avatar;

  /* 交错排列：每一轮依次取每个维度各一题，避免同维度连续作答 */
  function interleave(cfg) {
    const items = [];
    const rounds = cfg.bank[cfg.dims[0].key].length;
    for (let r = 0; r < rounds; r++) {
      cfg.dims.forEach(function (d) {
        items.push({ t: cfg.bank[d.key][r], dim: d.key, rev: 0 });
      });
    }
    return items;
  }

  const fmt1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };

  window.FUN.defineMatchScale = function (cfg) {
    const DIMS = cfg.dims;
    const CHARS = cfg.characters;
    const ITEMS = interleave(cfg);

    function similarity(scores, ch) {
      const n = DIMS.length;
      let ss = 0, su = 0, sc = 0;
      DIMS.forEach(function (d) {
        const diff = scores[d.key] - ch.vec[d.key];
        ss += diff * diff;
        su += scores[d.key]; sc += ch.vec[d.key];
      });
      const mu = su / n, mc = sc / n;
      let num = 0, du = 0, dc = 0;
      DIMS.forEach(function (d) {
        const a = scores[d.key] - mu, b = ch.vec[d.key] - mc;
        num += a * b; du += a * a; dc += b * b;
      });
      const simLevel = 1 - Math.sqrt(ss / n) / 4;
      const r = (du > 1e-9 && dc > 1e-9) ? num / Math.sqrt(du * dc) : 0;
      const simShape = (r + 1) / 2;
      return Math.max(0, Math.round(100 * (0.65 * simLevel + 0.35 * simShape)));
    }

    /* 二次元味的契合评级：S/A/B/C */
    function rating(sim) {
      return sim >= 85 ? "S" : sim >= 75 ? "A" : sim >= 65 ? "B" : "C";
    }

    function ranked(scores) {
      return CHARS.map(function (c) { return { c: c, sim: similarity(scores, c) }; })
        .sort(function (a, b) { return b.sim - a.sim; });
    }

    const STYLES = {};
    CHARS.forEach(function (c) {
      STYLES[c.key] = { name: c.name, en: c.en, color: c.color, tag: c.tag, portrait: c.about };
    });

    /* 说明页的登场角色一览 */
    const rosterHtml = '<div class="roster intro">' + CHARS.map(function (c) {
      return '<span class="rchip">' + avatar(c, "sm") + esc(c.name) + '</span>';
    }).join("") + '</div>';

    const S = {
      id: cfg.id,
      version: "0.2.0",
      category: "fun",                    /* 不进首页量表列表，归入 #/fun */
      name: cfg.name,
      short: cfg.short,
      en: cfg.en,
      work: cfg.work,
      jp: cfg.jp || "",
      accent: cfg.accent,
      cite: cfg.cite,
      domain: "趣味 · 角色相似度",
      blurb: cfg.blurb,
      minutes: cfg.minutes || "4–6",
      points: 5,
      perPage: DIMS.length,
      optionLabels: OPTS,
      anchors: { low: "完全不像我", mid: "一半一半", high: "非常像我" },
      ready: true,
      historyDims: [],

      brief: [
        ["先看这条", "<b>这是趣味向测评，不是心理测量。</b>维度选取与角色坐标由本站主观整理，没有任何学术依据，结果仅供娱乐。"],
        ["登场角色", rosterHtml],
        ["怎么算的", "你在 " + DIMS.length + " 个维度上的均值，与每位角色的设定坐标算距离，距离越近相似度越高。<b>全员都会给出百分比</b>，不止告诉你最像谁。"],
        ["答题方式", "题目问的是<b>现实生活里的你</b>，不是你在这部作品里想成为谁。照实答，匹配才有意思。"],
        ["用时", ITEMS.length + " 题，约 " + (cfg.minutes || "4–6") + " 分钟，每个维度 " + (ITEMS.length / DIMS.length) + " 题。"]
      ],

      items: ITEMS,
      dims: DIMS,
      styles: STYLES,
      characters: CHARS,

      score: function (ans) {
        const by = {};
        DIMS.forEach(function (d) { by[d.key] = []; });
        ITEMS.forEach(function (it, i) {
          by[it.dim].push({ s: ans[i], raw: ans[i], t: it.t, rev: 0, i: i });
        });
        const scores = {};
        Object.keys(by).forEach(function (k) {
          scores[k] = by[k].reduce(function (a, b) { return a + b.s; }, 0) / by[k].length;
        });
        return { by: by, scores: scores };
      },

      level: function () { return 1; },

      classify: function (scores) {
        return ranked(scores)[0].c.key;
      },

      summarize: function (rec) {
        const key = rec.cached ? rec.cached.style : rec.style;
        return "最像 " + STYLES[key].name;
      },

      sections: function (ctx) {
        const H = ctx.H, r = ctx.r;
        const list = ranked(r.scores);
        const top = list[0], second = list[1];
        const ch = top.c;

        /* --- 全员相似度排行（带头像） --- */
        const simHtml = '<div class="simlist">' + list.map(function (e, i) {
          return '<div class="simrow' + (i === 0 ? ' top' : '') + '" style="--cc:' + e.c.color + '">' +
            '<span class="srank">' + H.pad2(i + 1) + '</span>' +
            avatar(e.c, "sm") +
            '<span class="sname"><b>' + H.esc(e.c.name) + '</b><em>' + H.esc(e.c.tag) + '</em></span>' +
            '<span class="sbar"><i style="width:' + e.sim + '%"></i></span>' +
            '<span class="spct">' + e.sim + '%<u>' + rating(e.sim) + '</u></span>' +
          '</div>';
        }).join('') + '</div>';

        /* 匹配置信度：第一与第二名的差距 */
        const gap01 = top.sim - second.sim;
        const conf = gap01 >= 6
          ? '第一名领先第二名 ' + gap01 + ' 个百分点，这次匹配的<strong>区分度很高</strong>——你落在' + H.esc(ch.name) + '的坐标附近，不是勉强归类。'
          : gap01 >= 3
            ? '第一名领先第二名 ' + gap01 + ' 个百分点，区分度中等：' + H.esc(ch.name) + '是最贴的，但' + H.esc(second.c.name) + '也不远。'
            : '前两名只差 ' + gap01 + ' 个百分点——' + H.esc(ch.name) + '和' + H.esc(second.c.name) + '<strong>势均力敌</strong>，两份画像都值得读。';

        /* --- 角色档案卡：头像 + 优点 + 画像 + 百科传送门 --- */
        const links = [];
        if (ch.moe) links.push('<a class="wiki" href="' + esc(ch.moe) + '" target="_blank" rel="noopener">萌娘百科 ↗</a>');
        if (ch.bgm) links.push('<a class="wiki" href="https://bangumi.tv/character/' + ch.bgm + '" target="_blank" rel="noopener">Bangumi ↗</a>');
        const heroHtml =
          '<div class="chero" style="--cc:' + ch.color + '">' +
            '<div class="cava">' + avatar(ch, "lg") +
              '<span class="crate r' + rating(top.sim) + '" title="契合评级">' + rating(top.sim) + '</span>' +
              '<span class="csim">' + top.sim + '%</span>' +
            '</div>' +
            '<div class="cmain">' +
              '<div class="cname">' + H.esc(ch.name) + ' <span>' + H.esc(ch.en) + '</span></div>' +
              '<div class="ctagline">' + H.esc(ch.tag) + '</div>' +
              (ch.plus && ch.plus.length
                ? '<div class="cplus">' + ch.plus.map(function (p) {
                    return '<span>' + H.esc(p) + '</span>';
                  }).join('') + '</div>' : "") +
              H.prose(ch.about) +
              (links.length ? '<div class="clinks">' + links.join('') +
                '<span class="hint" style="font-size:11px">外部条目 · 内容与本站无关</span></div>' : "") +
            '</div>' +
          '</div>';

        /* --- 你 vs 最像角色的逐维对照 --- */
        const duoHtml = '<div class="duolist">' + DIMS.map(function (d) {
          const u = r.scores[d.key], c = ch.vec[d.key];
          return '<div class="duo">' +
            '<div class="dtop"><span class="dn">' + H.esc(d.name) + '</span>' +
              '<span class="dv">你 ' + fmt1(u) + ' · ' + H.esc(ch.name) + ' ' + fmt1(c) + '</span></div>' +
            '<div class="dtrack"><i class="du" style="width:' + H.pos(u, 1, 5) + '%;background:' + d.color + '"></i>' +
              '<i class="dc" style="left:' + H.pos(c, 1, 5) + '%"></i></div>' +
          '</div>';
        }).join('') +
        '<div class="duolegend"><span><i class="lu"></i>你的位置</span>' +
        '<span><i class="lc"></i>' + H.esc(ch.name) + ' 的设定坐标</span></div></div>';

        /* --- 重合与错位的文字解读 --- */
        const gaps = DIMS.map(function (d) {
          return { d: d, u: r.scores[d.key], c: ch.vec[d.key], gap: Math.abs(r.scores[d.key] - ch.vec[d.key]) };
        });
        const close = gaps.slice().sort(function (a, b) { return a.gap - b.gap; }).slice(0, 2);
        const far = gaps.slice().sort(function (a, b) { return b.gap - a.gap; })[0];
        const paras = [];
        paras.push('你们贴得最近的是<strong>' + H.esc(close[0].d.name) + '</strong>和<strong>' + H.esc(close[1].d.name) +
          '</strong>——' + H.esc(close[0].d.gloss) + '；' + H.esc(close[1].d.gloss) + '。这两处几乎重合，是这次匹配的主要来源。');
        if (far.gap >= 0.8) {
          const dir = far.u > far.c
            ? '你比' + ch.name + '更「' + far.d.hi + '」'
            : ch.name + '比你更「' + far.d.hi + '」';
          paras.push('错位最大的是<strong>' + H.esc(far.d.name) + '</strong>：' + H.esc(dir) +
            '（你 ' + fmt1(far.u) + '，TA ' + fmt1(far.c) + '）。相似不等于复制——这个落差恰好是你和这个角色不同的活法。');
        } else {
          paras.push('六个维度上你们都没有明显错位，这个匹配相当扎实。');
        }

        return [
          {
            eyebrow: cfg.work,
            title: "角色相似度排行",
            lead: "相似度由两部分加权：<b>水平贴近</b>（分数的绝对位置像不像）占 65%，<b>剖面形状</b>（哪强哪弱的模式像不像）占 35%——后者能抵消打分整体偏高或偏低的作答风格。评级：S ≥ 85，A ≥ 75，B ≥ 65。<b>角色坐标是本站的主观设定</b>，娱乐向，别太较真。",
            html: simHtml + '<p class="mdesc" style="margin-top:14px">' + conf + '</p>'
          },
          {
            eyebrow: "最像的是",
            title: "",
            html: heroHtml
          },
          {
            eyebrow: "逐维对照",
            title: "你与" + ch.name + "的重合与错位",
            html: duoHtml + H.prose(paras)
          },
          {
            eyebrow: "还有一点",
            title: "你身上也有 " + second.c.name + " 的影子",
            html: H.prose([
              '第二名是<strong>' + H.esc(second.c.name) + '</strong>（' + second.sim + '%）——' + H.esc(second.c.tag) +
              '。如果说' + H.esc(ch.name) + '是你的底色，' + H.esc(second.c.name) +
              '更像你在某些场合会切换出来的另一面。相似度是连续的光谱，不是单选题。'
            ])
          }
        ];
      },

      disclaimer: [
        ["趣味内容。", "维度选取与角色坐标均为本站主观设定，仅供娱乐，<b>不构成任何人格评价</b>。相似度低不代表你不喜欢这个角色，更不代表这个角色不好。"],
        ["版权。", "角色与作品的一切权利归原作者及相关权利方所有。本站不存储任何原作图像——角色头像经由 <b>Bangumi 番组计划</b>的公开 API 引用自外部，百科链接指向外部条目，内容与本站无关。"]
      ]
    };

    window.SCALES[cfg.id] = S;
    return S;
  };
})();
