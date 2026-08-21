/* ============================================================
 *  认知功能部署量表（探索版）
 *  Cognitive Function Deployment — Exploratory
 *
 *  ⚠ 这不是一份经过效度验证的心理测量工具。
 *
 *  题目为本项目自撰，方法学参照 Singer-Loomis Type Deployment
 *  Inventory（SL-TDI）的思路：八个功能各自独立计分、不做强迫选择、
 *  题干情境化，测「你实际会怎么做」而不是「你偏好哪一边」。
 *  但它没有做过任何信度效度研究，没有常模，不能用于任何评估用途。
 *
 *  为什么要自己写：MBTI 与 SL-TDI 均为商业授权量表，题目受版权保护，
 *  不能复制；而目前不存在可用的公有领域八功能量表。
 *
 *  方法学出处：
 *  Loomis, M., & Singer, J. (1980). Testing the bipolar assumption
 *  in Jung's typology. Journal of Analytical Psychology, 25(4), 351–356.
 *  该文实测了 MBTI 的双极假设——「思考高则情感必低」——并发现
 *  它站不住：一个人可以两个都高，也可以两个都低。这正是本量表
 *  让八个功能各自独立计分的理由。
 * ============================================================ */
window.SCALES = window.SCALES || {};
(function () {
  "use strict";

  /* ---------- 八个功能 ---------- */
  /* 配色按功能家族：直觉 / 感觉 / 思考 / 情感，内外倾同族同色 */
  const FAM = {
    N: "var(--accent)", S: "var(--avo)", T: "var(--anx)", F: "var(--fearful)"
  };
  const FNS = [
    ["ni", "内倾直觉", "Ni", "N", "把零散线索在暗处收敛成一个方向感"],
    ["ne", "外倾直觉", "Ne", "N", "从一个点向外发散出许多可能"],
    ["si", "内倾感觉", "Si", "S", "拿当下和积累的经验细致比对"],
    ["se", "外倾感觉", "Se", "S", "直接接住此刻的具体信息"],
    ["ti", "内倾思考", "Ti", "T", "在心里搭一套必须自洽的逻辑"],
    ["te", "外倾思考", "Te", "T", "把事情组织成可执行、可衡量的流程"],
    ["fi", "内倾情感", "Fi", "F", "对照自己内心那把价值尺子"],
    ["fe", "外倾情感", "Fe", "F", "感知并照料场域里的情绪"]
  ];

  const DIMS = FNS.map(function (f) {
    return {
      key: f[0], name: f[1], short: f[2], en: f[2], color: FAM[f[3]],
      min: 1, max: 5, family: f[3], gloss: f[4] + "。"
    };
  });

  /* ---------- 题库 ----------
   * 情境式题干，1 = 完全不像我，5 = 非常像我。
   * 八个功能各 4 题，交错排列避免同功能连续作答。
   */
  const BANK = {
    ni: [
      "一件事刚开了个头，你就已经有了它大概会怎么收场的预感。",
      "别人还在讨论细节的时候，你想的是「这件事最后会走到哪里」。",
      "你有时会突然确信某个结论，但要过一阵才说得清是怎么想到的。",
      "面对一堆杂乱的信息，你更想找出它们背后共同指向的那一件事。"
    ],
    ne: [
      "听到一个想法，你脑子里会立刻冒出好几个它还能怎么用的方向。",
      "讨论的时候，你常常把话题带到「那如果反过来呢」。",
      "手上的事还没做完，你已经对另一个新点子兴奋起来了。",
      "你喜欢把两个看起来无关的东西凑到一起，看会碰出什么。"
    ],
    si: [
      "遇到新情况，你会先回想「以前类似的情形是怎么处理的」。",
      "环境里有东西和平常不一样，你很快就会注意到。",
      "做过一次的流程你记得很牢，下次能照着走下来。",
      "你偏好用已经验证过好使的方法，而不是去试新的。"
    ],
    se: [
      "情况突然变化时，你的身体反应比脑子快。",
      "你更愿意直接上手试，而不是先把说明看完。",
      "你对眼前环境的具体细节——声音、光线、别人的小动作——感知敏锐。",
      "需要临场应付的场合，你反而比准备充分的场合更来劲。"
    ],
    ti: [
      "别人给的解释只要有一处说不通，你就没法接受整个说法。",
      "你会在心里反复推敲一个概念到底该怎么定义才准确。",
      "讨论时你在意的是逻辑对不对，而不是结论受不受欢迎。",
      "你宁愿说「我还没想清楚」，也不愿给一个自己不确信的答案。"
    ],
    te: [
      "事情一乱，你的第一反应是把它排成有先后的步骤。",
      "你会想办法给结果找一个能衡量的标准。",
      "看到低效的做法，你会忍不住去改流程。",
      "你更关心「这样能不能跑通」，而不是「这样是不是最漂亮」。"
    ],
    fi: [
      "有些事你说不出具体理由，但就是觉得不能做。",
      "要你说违心的话，比让你多干一倍的活还难受。",
      "你对自己在乎什么很清楚，但很少主动跟人讲。",
      "别人劝你「灵活一点」的时候，你心里知道自己不会让步。"
    ],
    fe: [
      "走进一个房间，你很快能感觉到气氛对不对。",
      "别人不舒服的时候，你会不自觉地想把场面缓过来。",
      "做决定时，你会先想这对相关的人各自意味着什么。",
      "你容易在照顾完所有人之后，才发现自己没被照顾到。"
    ]
  };

  /* 交错：每一轮依次取八个功能各一题 */
  const ITEMS = [];
  for (let round = 0; round < 4; round++) {
    FNS.forEach(function (f) {
      ITEMS.push({ t: BANK[f[0]][round], dim: f[0], rev: 0 });
    });
  }

  /* ---------- 结果类型：以哪个功能为最常部署 ---------- */
  const PORTRAIT = {
    ni: ["你最常调用的是<strong>内倾直觉</strong>——在信息还不完整的时候，先形成一个关于「这会走向哪里」的判断。",
         "它的代价是：结论来得比理由早，所以你既容易被当成有远见，也容易被当成主观。把预感往回拆成可讲的依据，是这个功能最需要的配套训练。"],
    ne: ["你最常调用的是<strong>外倾直觉</strong>——不断从眼前的东西向外看到别的可能，联想和跳跃是你的默认动作。",
         "它的代价是：可能性越多，收敛越难。你缺的通常不是想法，而是把某一个想法带过终点线的那段枯燥期。"],
    si: ["你最常调用的是<strong>内倾感觉</strong>——把当下的一切与积累的经验细致比对，因此对「和以前不一样」极其敏感。",
         "它的代价是：经验越可靠，越难对没有先例的情况松手。你的稳妥不是保守，但在别人眼里常常长得很像。"],
    se: ["你最常调用的是<strong>外倾感觉</strong>——直接接住此刻的具体信息，动手快于分析。",
         "它的代价是：对当下的高度在场，往往伴随对长期后果的低度关注。你解决眼前问题的能力越强，越容易把该早点处理的事拖到它真的爆发。"],
    ti: ["你最常调用的是<strong>内倾思考</strong>——所有说法都要能放进你心里那套框架才算数，精确优先于共识。",
         "它的代价是：你能长时间停在「还没想清楚」而不焦虑，于是想清楚和做出来之间常常隔着很久。"],
    te: ["你最常调用的是<strong>外倾思考</strong>——把混乱的局面组织成可执行、可衡量的流程。",
         "它的代价是：效率对你是自明的价值，对别人未必。你推进得越顺，越容易忽略有人是被推着走的。"],
    fi: ["你最常调用的是<strong>内倾情感</strong>——对照内心那把不轻易示人的尺子做判断。",
         "它的代价是：这把尺子很少被说出口，所以别人往往在越线之后才知道有线。把标准提前讲明白，能省掉大量本可避免的失望。"],
    fe: ["你最常调用的是<strong>外倾情感</strong>——自动感知并照料场域里的情绪，维持关系的温度。",
         "它的代价是：照顾别人的自动化程度太高，以至于自己的需要常常最后才被想起，甚至先被自己否定掉。"]
  };

  const STYLES = {};
  FNS.forEach(function (f) {
    STYLES[f[0]] = {
      name: f[1] + "为先",
      en: f[2],
      color: FAM[f[3]],
      tag: "最常部署 " + f[2],
      portrait: PORTRAIT[f[0]]
    };
  });

  window.SCALES["functions"] = {
    id: "functions",
    version: "0.1.0",
    name: "认知功能部署量表",
    short: "功能剖面",
    en: "Cognitive Function Deployment — Exploratory",
    cite: "本站自撰题目 · 方法学参照 Singer-Loomis SL-TDI（Loomis &amp; Singer, 1980）",
    domain: "荣格认知功能",
    blurb: "八个认知功能<strong>各自独立计分</strong>，不做二选一。输出的是一张部署剖面图，不是一个类型标签。<strong>⚠ 未经效度验证的探索工具。</strong>",
    minutes: "5–7",
    points: 5,
    perPage: 8,
    optionLabels: ["完全不像我", "不太像我", "一半一半", "比较像我", "非常像我"],
    anchors: { low: "完全不像我", mid: "一半一半", high: "非常像我" },
    ready: true,
    experimental: true,
    historyDims: [],

    brief: [
      ["先看这条", "<b>这份量表没有做过任何信度效度研究，也没有常模。</b>它是按 SL-TDI 的方法学自撰的探索工具，用来给你一个自我观察的抓手，<b>不能用作任何评估依据</b>。站内 ECR-R 与 OEJTS 有明确出处，这一份没有。"],
      ["测的是行为不是偏好", "题目问的是<b>你实际会怎么做</b>，不是你觉得哪种更好、更像理想的自己。"],
      ["八个功能分开计分", "不存在「思考高则情感必低」的强制关系——八个都高、八个都低都是可能的结果，那本身就是信息。"],
      ["用时", "32 题，约 5–7 分钟，分 4 组。"]
    ],

    items: ITEMS,
    dims: DIMS,
    styles: STYLES,

    /* 计分：每个功能 4 题取均值，量纲 1–5 */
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
      return DIMS.reduce(function (best, d) {
        return scores[d.key] > scores[best] ? d.key : best;
      }, DIMS[0].key);
    },

    summarize: function (rec) {
      return STYLES[rec.cached ? rec.cached.style : rec.style].name;
    },

    sections: function (ctx) {
      const S = ctx.S, r = ctx.r, St = ctx.St, H = ctx.H;
      const sorted = DIMS.slice().sort(function (a, b) { return r.scores[b.key] - r.scores[a.key]; });
      const top2 = sorted.slice(0, 2), bot2 = sorted.slice(-2);
      const spread = r.scores[sorted[0].key] - r.scores[sorted[7].key];
      const avg = DIMS.reduce(function (a, d) { return a + r.scores[d.key]; }, 0) / 8;

      /* 剖面形状的解读比排名本身更有意义 */
      let shape;
      if (spread < 0.75) {
        shape = "你的八个功能分数<b>非常接近</b>（最高与最低相差 " + spread.toFixed(2) +
          "）。这通常有两种可能：一是你确实在不同场合都调用得比较均衡，二是作答时倾向于选中间档。" +
          "如果是后者，排名就没有解读价值——差距太小的名次是噪音。";
      } else if (spread > 2.2) {
        shape = "你的剖面<b>落差很大</b>（最高与最低相差 " + spread.toFixed(2) +
          "），说明你在不同功能上的部署强度差异明显。排在最后的那两个不代表你「不会」，" +
          "而是你在需要它们的场合会明显更吃力、更耗神。";
      } else {
        shape = "你的剖面<b>有清晰的主次但不极端</b>（最高与最低相差 " + spread.toFixed(2) +
          "），前两个是你的默认手段，后面的更多是被情境逼出来时才启用。";
      }
      if (avg > 4.2) {
        shape += "另外，你的整体分数偏高（均值 " + avg.toFixed(2) +
          "），可能是宽松作答倾向。这种情况下，<b>相对排名比绝对分数可信</b>。";
      } else if (avg < 2.3) {
        shape += "另外，你的整体分数偏低（均值 " + avg.toFixed(2) +
          "），可能是严格作答倾向。同样地，<b>看相对排名而不是绝对高低</b>。";
      }

      const fnCard = function (d, label) {
        return '<div class="srow" style="border-left-color:' + d.color + '">' +
          '<span class="rank">' + label + '</span>' +
          '<span class="fn" style="color:' + d.color + '">' + d.short + '</span>' +
          '<span class="fd"><b>' + H.esc(d.name) + '</b>　' + H.esc(d.gloss) +
            '　<span style="font-family:var(--mono);color:var(--faint)">' + r.scores[d.key].toFixed(2) + ' / 5</span></span>' +
        '</div>';
      };

      return [
        {
          eyebrow: "部署剖面",
          title: "八个功能各自的强度",
          lead: "每个功能独立计分，互不牵制。<b>看形状和排序，不要看绝对分数</b>——没有常模，单个数字本身没有参照系。",
          html: H.profile(DIMS, r.scores, 1, 5)
        },
        {
          eyebrow: "怎么读这张图",
          title: "剖面的形状说明了什么",
          html: H.prose([shape])
        },
        {
          eyebrow: "主次",
          title: "你的默认手段与吃力区",
          html: '<div class="stack">' +
            top2.map(function (d) { return fnCard(d, "最常用"); }).join("") +
            bot2.map(function (d) { return fnCard(d, "最少用"); }).join("") +
            '</div>'
        },
        {
          eyebrow: "类型描述",
          title: St.name,
          html: H.prose(St.portrait)
        },
        {
          eyebrow: "你的原始回应",
          title: "得分最高的两个功能里，你打分最高的题",
          html: H.evidence(top2.map(function (d) {
            return {
              name: d.name + " " + d.short, color: d.color,
              rows: r.by[d.key].slice().sort(function (x, y) { return y.s - x.s; }).slice(0, 2)
            };
          }))
        }
      ];
    },

    disclaimer: [
      ["这份量表未经验证。", "题目为本站自撰，<b>没有做过信度效度研究，没有常模，没有同行评议</b>。它的作用是给你一个自我观察的框架，" +
        "不能用于任何评估、筛选或决策用途。站内的 ECR-R 与 OEJTS 有明确出处，这一份没有——请区别对待。"],
      ["为什么要自己写题。", "测量八个认知功能的成熟工具主要是 <b>Singer-Loomis Type Deployment Inventory（SL-TDI）</b>，" +
        "但它和 MBTI 一样是商业授权量表，题目受版权保护，不能复制。目前不存在可用的公有领域八功能量表，" +
        "所以这里只能参照其方法学自撰题目。"],
      ["方法学来自哪里。", "Loomis 与 Singer 在 1980 年那篇论文里实测了 MBTI 的<b>双极假设</b>——「思考高则情感必低」——" +
        "结果发现它站不住：一个人可以两个都高，也可以两个都低。把它们压到一根轴上会丢掉信息。" +
        "这就是本量表让八个功能各自独立计分、不做强迫选择的理由。"],
      ["和 OEJTS 的关系。", "OEJTS 报告里那个功能栈是<b>从四个字母按规则推出来的</b>，不是测出来的；这份量表则是直接问你八个功能的行为。" +
        "两者结果不一致很正常，而且恰恰是有意思的地方——推导模型说你应该主用某个功能，实际部署却不是，" +
        "这个落差比任何一边单独的结论都更值得琢磨。但请记住：不一致也可能只是因为这份量表本身不准。"]
    ]
  };
})();
