/* ============================================================
 *  OEJTS · 开放扩展荣格类型量表
 *  Open Extended Jungian Type Scales 1.2
 *
 *  题目来源：openpsychometrics.org/tests/OEJTS/
 *  授权：Creative Commons Attribution-NonCommercial-ShareAlike 4.0
 *       题目原文与其中文翻译均为该协议下的衍生作品。
 *
 *  ⚠ 计分方向说明
 *  OEJTS 官方计分在服务端，页面上取不到。本模块的量表分组
 *  （四题一轮循环，每个量表 8 题）由题号结构直接确定，可靠；
 *  但每道题的正/反向是按题目语义判定的，不是官方计分键。
 *  绝大多数题方向无歧义，个别题（如 29 works hard / plays hard）
 *  可以商榷。详见 docs/计分与常模.md。
 * ============================================================ */
window.SCALES = window.SCALES || {};
(function () {
  "use strict";

  /* ---------- 题库 ----------
   * [左极, 右极, 维度, 是否反向]
   * 反向 = 左极代表该维度的「高分端」，需换算为 6 - v
   * 高分端约定：ie→外倾E，sn→直觉N，tf→情感F，jp→知觉P
   */
  const ITEMS = [
    ["列清单", "靠记性", "jp", 0],
    ["先怀疑", "愿意相信", "tf", 0],
    ["独处久了会无聊", "需要独处的时间", "ie", 1],
    ["接受事情本来的样子", "对现状总觉得不满", "sn", 0],
    ["房间收拾得整齐", "东西随手一放", "jp", 0],
    ["觉得说人「像机器」是贬义", "追求像机器一样精确的头脑", "tf", 1],
    ["精力充沛", "慢条斯理", "ie", 1],
    ["更愿意做选择题", "更愿意写论述题", "sn", 0],
    ["杂乱", "有条理", "jp", 1],
    ["容易受伤", "皮实", "tf", 1],
    ["在群体里效率最高", "独自工作效率最高", "ie", 1],
    ["关注当下", "关注未来", "sn", 0],
    ["早早做好计划", "临到头才安排", "jp", 0],
    ["想要别人的尊重", "想要别人的喜爱", "tf", 0],
    ["聚会让我累", "聚会让我兴奋", "ie", 0],
    ["融入其中", "与众不同", "sn", 0],
    ["保留选择余地", "早点定下来", "jp", 1],
    ["想擅长修东西", "想擅长理解人", "tf", 0],
    ["说得多", "听得多", "ie", 1],
    ["讲一件事时，说发生了什么", "讲一件事时，说它意味着什么", "sn", 0],
    ["事情马上做完", "拖到最后", "jp", 0],
    ["跟着感觉走", "跟着理智走", "tf", 1],
    ["待在家里", "出门玩", "ie", 0],
    ["先要整体图景", "先要具体细节", "sn", 1],
    ["临场发挥", "提前准备", "jp", 1],
    ["道德建立在公正上", "道德建立在体恤上", "tf", 0],
    ["很难大声喊出来", "隔老远喊人很自然", "ie", 0],
    ["偏理论", "偏实证", "sn", 1],
    ["拼命工作", "尽情玩", "jp", 0],
    ["不太自在谈情绪", "重视情绪", "tf", 0],
    ["喜欢在人前表演", "避免公开发言", "ie", 1],
    ["关心谁、什么、何时", "关心为什么", "sn", 0]
  ].map(function (x) { return { left: x[0], right: x[1], dim: x[2], rev: x[3] }; });

  /* ---------- 维度 ---------- */
  /* 每量表 8 题 × 1–5 分 → 8–40，中点 24。无常模，只以中点分界 */
  const DIMS = [
    { key: "ie", name: "态度取向", short: "I/E", en: "Attitude", color: "var(--accent)", min: 8, max: 40,
      poles: { low: "内倾 I", high: "外倾 E" }, letters: ["I", "E"],
      gloss: "注意力默认朝向内部世界，还是外部世界。" },
    { key: "sn", name: "认知方式", short: "S/N", en: "Perceiving", color: "var(--avo)", min: 8, max: 40,
      poles: { low: "实感 S", high: "直觉 N" }, letters: ["S", "N"],
      gloss: "先接收具体事实，还是先接收模式与可能性。" },
    { key: "tf", name: "判断依据", short: "T/F", en: "Judging", color: "var(--anx)", min: 8, max: 40,
      poles: { low: "思考 T", high: "情感 F" }, letters: ["T", "F"],
      gloss: "拿逻辑一致性做判断，还是拿人的价值与感受做判断。" },
    { key: "jp", name: "生活取向", short: "J/P", en: "Orientation", color: "var(--fearful)", min: 8, max: 40,
      poles: { low: "判断 J", high: "知觉 P" }, letters: ["J", "P"],
      gloss: "倾向把事情定下来，还是倾向让它保持开放。" }
  ];

  /* ---------- 八个认知功能 ---------- */
  const FN = {
    Ni: ["内倾直觉", "把零散线索在暗处收敛成一个方向感。结论常常先于理由出现，说不清怎么来的，但指得挺准。"],
    Ne: ["外倾直觉", "从一个点向外发散出许多可能，看什么都能看出别的解法。启动快，收尾难。"],
    Si: ["内倾感觉", "把当下和积累的经验细致比对。对「跟上次不一样」极其敏感，稳定性来自这里。"],
    Se: ["外倾感觉", "直接接住此刻的具体信息，身体反应快过思考。临场应变强，不爱纸上谈兵。"],
    Ti: ["内倾思考", "在心里搭一套自洽的逻辑，任何说法都要能放进这套框架才接受。追求精确胜过追求共识。"],
    Te: ["外倾思考", "把事情组织成可执行、可衡量的流程。关心的是「这样能不能跑通」。"],
    Fi: ["内倾情感", "对照自己内心那把价值尺子。很少宣讲，但触到底线时寸步不让。"],
    Fe: ["外倾情感", "感知并照料场域里的情绪，自动去维持关系的温度。容易先照顾别人再想起自己。"]
  };

  /* ---------- 由四个字母推导功能栈（Grant 模型） ----------
   * 注意：这是从字母按规则推出来的，不是量表实测的。
   * 规则：J → 判断功能(T/F)外倾；P → 知觉功能(S/N)外倾。
   *       E → 那个外倾功能为主导；I → 另一个（内倾的）为主导。
   *       第三功能 = 辅助功能的对立面，态度同主导。
   *       劣势功能 = 主导功能的对立面，态度与主导相反。
   */
  function stackOf(code) {
    const e = code[0] === "E";
    const per = code[1];                    // S 或 N
    const jud = code[2];                    // T 或 F
    const j = code[3] === "J";
    const opp = { S: "N", N: "S", T: "F", F: "T" };

    /* 哪个功能朝外 */
    const extFn = j ? jud : per;
    const intFn = j ? per : jud;

    const dom = e ? extFn : intFn;
    const aux = e ? intFn : extFn;
    /* 主导的态度：E 型主导外倾，I 型主导内倾 */
    const dAtt = e ? "e" : "i";
    const aAtt = e ? "i" : "e";
    const ter = opp[aux];
    const inf = opp[dom];
    const cap = function (f, att) { return f + att; };
    return [
      { rank: "主导 Dominant", fn: cap(dom, dAtt) },
      { rank: "辅助 Auxiliary", fn: cap(aux, aAtt) },
      { rank: "第三 Tertiary", fn: cap(ter, dAtt) },
      { rank: "劣势 Inferior", fn: cap(inf, aAtt) }
    ];
  }

  /* ---------- 16 型 ----------
   * 命名为本项目自撰的描述性短语，不沿用任何商业测评的类型昵称。
   * group 决定配色：NT / NF / SJ / SP 四个气质群。
   */
  const G = { NT: "var(--accent)", NF: "var(--fearful)", SJ: "var(--avo)", SP: "var(--anx)" };
  const T = {
    INTJ: ["远景推进者", "NT", "把一个长期方向拆成可执行的步骤，然后自己扛着往前走。对「差不多就行」几乎没有耐心。",
           "你的判断常常在能说清理由之前就成形了，这让你显得笃定，也让你难以说服别人——因为你自己也需要事后补论证。"],
    INTP: ["体系拆解者", "NT", "对任何说法的第一反应是把它拆开，看内部逻辑能不能自洽。精确比合群重要。",
           "你能长时间停在「还没想清楚」的状态里而不焦虑，这是优势也是代价：想清楚和做出来之间，常常隔着很久。"],
    ENTJ: ["局面组织者", "NT", "看见一摊乱事的第一反应是把它结构化：谁负责什么、按什么顺序、怎么衡量。",
           "推进力是你最锋利的地方，也是最容易伤人的地方。效率对你是自明的价值，对别人未必。"],
    ENTP: ["可能性发起者", "NT", "从一个念头能长出十个方向，辩论对你不是冲突而是思考方式。",
           "启动的兴奋感是真的，收尾的乏味感也是真的。你缺的通常不是想法，是把某一个想法带过终点线。"],
    INFJ: ["意义解读者", "NF", "习惯从表面的事情里读出底下的动机和走向，对人的状态敏感得近乎负担。",
           "你能很深地理解别人，却很少让别人同样理解你——因为你的内在过程复杂到自己也难以完整讲出。"],
    INFP: ["价值守护者", "NF", "内心有一把不轻易示人的尺子，平时随和，触到底线时会突然变得毫不退让。",
           "你对「这件事对不对」的感受比对「这件事有没有用」的判断强烈得多，这让你真诚，也让你在妥协面前格外痛苦。"],
    ENFJ: ["关系推动者", "NF", "能读出一群人的情绪走向并把它往好的方向带，天然承担组织者和调和者的角色。",
           "你太擅长照顾别人的需要，以至于自己的需要常常最后才被想起，甚至先被自己否定掉。"],
    ENFP: ["热度点燃者", "NF", "对人和可能性同时充满兴趣，能迅速让一个场子活起来，也能迅速对已经熟悉的事情失去兴趣。",
           "你的热情是真的，转移也是真的。区分「这件事我不再热爱了」和「这件事刚好进入了枯燥期」，是你长期的功课。"],
    ISTJ: ["秩序承担者", "SJ", "把该做的事按该有的样子做完，不声张。可靠是你最不刻意的品质。",
           "你对变动的抵触往往不是保守，而是你比别人更清楚变动会带来多少没人愿意收拾的烂摊子。"],
    ISFJ: ["细节照护者", "SJ", "记得别人不记得的细节，并且默默按这些细节去照顾人。",
           "你付出的方式安静到容易被当成理所当然，而你又不擅长开口要回应——委屈往往是这样积起来的。"],
    ESTJ: ["执行落实者", "SJ", "把标准立清楚、把流程跑起来，对含糊其辞的计划没有耐心。",
           "你的直接是效率的一部分，但在需要先安抚再讨论的场合，它会被读成不近人情。"],
    ESFJ: ["群体维系者", "SJ", "主动维护关系的温度，记住每个人的偏好，让场子舒服。",
           "你对他人评价的敏感度高于自己承认的程度，这让你周到，也让你难以做出会让人失望的决定。"],
    ISTP: ["实地解决者", "SP", "遇到问题先上手拆，理解方式是动手而不是读说明书。",
           "你在紧急情况下异常冷静，在需要持续投入情绪的关系里却容易撤退——两者是同一种机制。"],
    ISFP: ["当下感受者", "SP", "对色彩、质地、氛围这类具体的东西敏感，表达常常不靠语言。",
           "你不争不抢的样子容易被误读为没有主见，其实你只是把判断留在了心里，而且不打算辩解。"],
    ESTP: ["临场应变者", "SP", "在变化的现场反应最快，规则对你是参考不是约束。",
           "你解决眼前问题的能力极强，代价是长期后果常常要等它真的发生了你才认真对待。"],
    ESFP: ["现场感染者", "SP", "把注意力和热度带给当下这群人，让此刻变得值得记住。",
           "你活在当下的能力是天赋，但它和「回避需要独自面对的长期问题」之间，界限有时很薄。"]
  };

  const STYLES = {};
  Object.keys(T).forEach(function (code) {
    const t = T[code];
    STYLES[code] = {
      name: t[0], en: code, color: G[t[1]], group: t[1],
      tag: DIMS.map(function (d, i) { return d.poles[code[i] === d.letters[0] ? "low" : "high"]; }).join(" · "),
      portrait: [t[2], t[3]]
    };
  });

  const MID = 24;

  window.SCALES["oejts"] = {
    id: "oejts",
    version: "1.0.0",
    name: "荣格类型量表",
    short: "OEJTS",
    en: "Open Extended Jungian Type Scales 1.2",
    cite: 'openpsychometrics.org · <a href="http://creativecommons.org/licenses/by-nc-sa/4.0/" rel="noopener">CC BY-NC-SA 4.0</a>',
    domain: "人格类型",
    blurb: "在四组对立倾向上定位，组合成 16 型中的一个。它是 <strong>MBTI 的开放替代品</strong>——同样的四个二分法，但题目和计分公开可查，不需要授权。",
    minutes: "5–8",
    points: 5,
    perPage: 8,
    itemFormat: "bipolar",
    bipolarLabels: ["很像左边", "有点像左边", "两边差不多", "有点像右边", "很像右边"],
    anchors: { low: "很像左边", mid: "两边差不多", high: "很像右边" },
    ready: true,

    brief: [
      ["怎么作答", "每题给出两个相反的描述，选你<b>更接近哪一边</b>。中间那档是「两边差不多」，但尽量少用——七成以上都选中间的话，结果会失去区分度。"],
      ["凭直觉", "想的是你<b>平时自然的样子</b>，不是你希望成为的样子，也不是你在工作场合被要求的样子。"],
      ["用时", "32 题，约 5–8 分钟，分 4 组。"],
      ["先说清楚", "四个字母是<b>连续分数切出来的类别</b>，不是天生的种类。分数靠近中点时，那个字母随时可能翻过去——报告里会标出来。"]
    ],

    items: ITEMS,
    dims: DIMS,
    styles: STYLES,

    /* 计分：每维度 8 题求和，反向题换算 6 - v */
    score: function (ans) {
      const sums = { ie: 0, sn: 0, tf: 0, jp: 0 };
      const by = { ie: [], sn: [], tf: [], jp: [] };
      ITEMS.forEach(function (it, i) {
        const raw = ans[i];
        const s = it.rev ? 6 - raw : raw;
        sums[it.dim] += s;
        by[it.dim].push({ s: s, raw: raw, t: it.left + " ↔ " + it.right, rev: it.rev, i: i });
      });
      return { scores: sums, by: by };
    },

    level: function () { return 1; },

    classify: function (scores) {
      return DIMS.map(function (d) {
        return scores[d.key] > MID ? d.letters[1] : d.letters[0];
      }).join("");
    },

    summarize: function (rec) {
      const k = rec.cached ? rec.cached.style : rec.style;
      return k + " · " + STYLES[k].name;
    },

    sections: function (ctx) {
      const S = ctx.S, r = ctx.r, St = ctx.St, H = ctx.H, code = ctx.styleKey;

      /* 贴近中点的维度：字母不稳定，必须说出来 */
      const shaky = DIMS.filter(function (d) { return Math.abs(r.scores[d.key] - MID) <= 2; });

      const stack = stackOf(code);
      const stackHtml = '<div class="stack">' + stack.map(function (s) {
        const f = FN[s.fn];
        return '<div class="srow" style="border-left-color:' + St.color + '">' +
          '<span class="rank">' + s.rank + '</span>' +
          '<span class="fn" style="color:' + St.color + '">' + s.fn + '</span>' +
          '<span class="fd"><b>' + f[0] + '</b>　' + f[1] + '</span>' +
        '</div>';
      }).join("") + '</div>';

      const codeHtml = '<div class="typecode">' +
        code.split("").map(function (c) { return "<span>" + c + "</span>"; }).join("") + '</div>';

      const out = [
        {
          eyebrow: "四组倾向",
          title: "你在每一组上偏向哪边",
          lead: "竖线是中点（24 分）。离中点越远，这个字母越稳定；贴着中点的，重测时很容易翻面。",
          html: codeHtml + H.dichotomy(S, r.scores)
        }
      ];

      if (shaky.length) {
        out.push({
          eyebrow: "结果稳定性",
          title: "这些字母不要当定论",
          lead: "以下维度的分数落在中点 ±2 分以内，属于<b>没有明显偏向</b>。把它们读成「两边都用得上」比读成某个字母更准确。",
          html: H.list(shaky.map(function (d) {
            return "<b>" + d.poles.low + " / " + d.poles.high + "</b>：你得 " + r.scores[d.key] +
              " 分，中点是 " + MID + "。这一组基本没有偏向，" +
              "换一天作答很可能得到另一个字母，整个类型代码也会跟着变。";
          }))
        });
      }

      out.push(
        { eyebrow: "类型描述", title: St.name + "（" + code + "）", html: H.prose(St.portrait) },
        {
          eyebrow: "认知功能栈",
          title: "推导出来的功能顺序",
          lead: "⚠ <b>这一节是按规则从四个字母推出来的，不是量表测出来的。</b>本量表测的是四个二分法，" +
                "功能栈是 Myers 与 Grant 提出的一套推导规则的产物，这套规则本身缺乏实证支持。" +
                "把它当作一种理解框架，不要当作对你认知过程的测量结果。",
          html: stackHtml
        },
        {
          eyebrow: "你的原始回应",
          title: "每组里最偏向一端的题",
          lead: "反向题的计分已换算。这些具体条目比四个字母更能说明你实际偏向哪边。",
          html: H.evidence(DIMS.map(function (d) {
            const rows = r.by[d.key].slice().sort(function (x, y) {
              return Math.abs(y.s - 3) - Math.abs(x.s - 3);
            }).slice(0, 2);
            return { name: d.poles.low + " ↔ " + d.poles.high, color: d.color, rows: rows };
          }))
        }
      );
      return out;
    },

    disclaimer: [
      ["题目来源与授权。", '本量表题目来自 <a href="https://openpsychometrics.org/tests/OEJTS/" rel="noopener">Open Extended Jungian Type Scales 1.2</a>，' +
        '经 25568 名熟悉自己类型的受测者筛选而成，作为 MBTI 的开放替代品发布。原题与本站中文翻译均依 ' +
        '<a href="http://creativecommons.org/licenses/by-nc-sa/4.0/" rel="noopener">CC BY-NC-SA 4.0</a> 授权。'],
      ["计分方向是推导的。", "OEJTS 的官方计分键在服务端，公开页面上取不到。本站的量表分组由题号结构直接确定（四题一轮，每组 8 题），" +
        "这部分可靠；但每道题的正反向由题目语义判定，个别题可以商榷。因此本站结果与 openpsychometrics 官方站可能存在少量差异。"],
      ["类型不是天生的种类。", "四个字母是把<b>连续分数在中点切一刀</b>得到的。这些分数在人群中是单峰分布而不是双峰分布——" +
        "也就是说大多数人都在中间，并不存在两拨泾渭分明的人。这正是类型测验重测常常变卦的根本原因，" +
        "不同研究给出的改变率在四到五成上下。请把它当作一种描述自己的语言，而不是对你的分类结论。"],
      ["和「16 型人格」网站的关系。", "网上流行的 16personalities 用的是 NERIS 模型，底层是大五人格，只是套了同样的字母，" +
        "还多加了一条 A/T 轴（本质是神经质）。它和荣格的认知功能理论没有关系。本量表走的是 MBTI 的四二分法路线。"]
    ]
  };
})();
