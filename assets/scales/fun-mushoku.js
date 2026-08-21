/* ============================================================
 *  趣味测评 · 无职转生
 *  角色坐标与维度选取为本站主观设定，仅供娱乐。
 *  原作：理不尽な孫の手《無職転生 〜異世界行ったら本気だす〜》
 * ============================================================ */
(function () {
  "use strict";

  const DIMS = [
    { key: "redo", name: "重来觉悟", en: "Redo", color: "var(--accent)", min: 1, max: 5,
      gloss: "带着悔意，认真地重活一次", hi: "这次绝不重蹈覆辙", lo: "过去就让它过去" },
    { key: "diligence", name: "修行自律", en: "Diligence", color: "var(--avo)", min: 1, max: 5,
      gloss: "日复一日的基本功不觉得苦", hi: "每天的功课雷打不动", lo: "更信灵感和状态" },
    { key: "desire", name: "欲望坦率", en: "Candor", color: "var(--rose)", min: 1, max: 5,
      gloss: "对自己想要什么毫不装样", hi: "想要就承认", lo: "克己而含蓄" },
    { key: "family", name: "家庭羁绊", en: "Family", color: "var(--amber)", min: 1, max: 5,
      gloss: "把家人当作行动的最终理由", hi: "家人在哪，家就在哪", lo: "自己的路自己走" },
    { key: "temper", name: "血气冲动", en: "Temper", color: "var(--anx)", min: 1, max: 5,
      gloss: "感情上头快，先动手后动脑", hi: "上头比思考快", lo: "先冷静三秒" },
    { key: "plan", name: "谨慎筹划", en: "Planning", color: "var(--sky)", min: 1, max: 5,
      gloss: "做事之前，先把风险盘一遍", hi: "退路想好才动身", lo: "车到山前必有路" }
  ];

  const BANK = {
    redo: [
      "你常常想，「如果能重来，我一定不这样」。",
      "过去搞砸的事，你会真的去改，而不只是后悔。",
      "你把现在当成弥补过去的机会在过。"
    ],
    diligence: [
      "枯燥的基本功，你能日复一日地坚持下来。",
      "没有人监督的时候，你也照样完成自己的功课。",
      "你相信笨功夫，胜过相信天赋。"
    ],
    desire: [
      "想要什么，你敢承认，不装淡泊。",
      "喜欢一个人或一样东西，你会直接去争取。",
      "你觉得欲望不丢人，丢人的是又想要又不认。"
    ],
    family: [
      "做重大决定时，家人的位置排在最前面。",
      "家里出了事，你会放下手头的一切赶回去。",
      "你努力的理由里，一大半是为了身边的人。"
    ],
    temper: [
      "被冒犯的时候，你的火气上来得很快。",
      "你有过先动手（或先开口怼）后后悔的经历。",
      "情绪上头时，讲道理对你基本没用。"
    ],
    plan: [
      "出发之前，你习惯把最坏的情况先想一遍。",
      "你的计划里总留着后备方案。",
      "比起临场发挥，你更信赖事前准备。"
    ]
  };

  const CHARS = [
    { key: "rudeus", name: "鲁迪乌斯", en: "Rudeus Greyrat", color: "var(--accent)",
      tag: "前世宅男，今世魔术师",
      bgm: 46462,
      moe: "https://zh.moegirl.org.cn/鲁迪乌斯·格雷拉特",
      plus: ["复盘狂魔", "学习能力点满", "家人优先", "敢面对黑历史"],
      vec: { redo: 5, diligence: 4.5, desire: 4.5, family: 4.5, temper: 2, plan: 4 },
      about: [
        "带着三十四年的悔恨重生，从睁开眼那天起就拼命地活。他的可贵不在天赋，而在于每一次想缩回去的时候，都想起上一世缩回去的代价。",
        "像鲁迪的你，大概对「浪费时间」有真实的恐惧，自省起来也毫不留情。记得他花了两世才明白的事：认真活着的人，允许自己偶尔不进步。"
      ] },
    { key: "roxy", name: "洛琪希", en: "Roxy Migurdia", color: "var(--sky)",
      tag: "水圣级的引路人",
      bgm: 46465,
      moe: "https://zh.moegirl.org.cn/洛琪希·米格路迪亚",
      plus: ["踏实积累", "育人有方", "关键时刻靠谱", "谦逊"],
      vec: { redo: 3.5, diligence: 5, desire: 2.5, family: 3, temper: 2, plan: 3.5 },
      about: [
        "水圣级魔术师，更是改变了一个人一生的老师。她自认平凡，靠踏实的努力走到今天，也因此最懂怎么把一个困在房间里的人领出门。",
        "像洛琪希的你，大概不觉得自己有什么特别——但你恰恰是别人回忆里「多亏了那个人」的那一个。你的普通感是错觉，你的稳定是稀缺品。"
      ] },
    { key: "sylphy", name: "希露菲", en: "Sylphiette", color: "var(--secure)",
      tag: "一直在等的青梅竹马",
      bgm: 46463,
      moe: "https://zh.moegirl.org.cn/希露菲叶特",
      plus: ["温柔坚定", "默默守护", "情绪稳定", "体贴入微"],
      vec: { redo: 3, diligence: 4, desire: 2.5, family: 4.5, temper: 2, plan: 3 },
      about: [
        "从被欺负的小孩，到守在别人身边的护卫，她的温柔一以贯之：不声张、不邀功，在你需要的时候刚好在。",
        "像希露菲的你，大概习惯把自己的愿望排在别人后面。等待和成全是你的强项，但她的故事里也有一课：想要的东西，最后还是要自己伸手。"
      ] },
    { key: "eris", name: "艾莉丝", en: "Eris Boreas Greyrat", color: "var(--anx)",
      tag: "剑之国度的狂犬",
      bgm: 46464,
      moe: "https://zh.moegirl.org.cn/艾莉丝·伯雷亚斯·格雷拉特",
      plus: ["行动力爆表", "爱憎分明", "修炼狂热", "直球浪漫"],
      vec: { redo: 3.5, diligence: 4.5, desire: 4, family: 3.5, temper: 5, plan: 1.5 },
      about: [
        "狂犬式的直球人生：不服就打，喜欢就追，弱了就去变强。她用几年的离开换一句「配得上站在你身边」，浪漫得像一把剑。",
        "像艾莉丝的你，情绪来得快，行动比情绪更快。你的莽撞其实是一种诚实——只是记得她也学过的那一课：有些告别，要把理由说完再走。"
      ] },
    { key: "paul", name: "保罗", en: "Paul Greyrat", color: "var(--amber)",
      tag: "不完美但拼命的父亲",
      bgm: 75893,
      moe: "https://zh.moegirl.org.cn/保罗·格雷拉特",
      plus: ["屡败屡战", "家庭至上", "实战强者", "敢认错"],
      vec: { redo: 4, diligence: 2.5, desire: 4.5, family: 5, temper: 4, plan: 2 },
      about: [
        "他不是模范父亲——会犯错、会逃避、会被儿子指着骂。但每一次被打倒之后，他都选择笨拙地重新当回父亲。他的爱毛边很多，分量很足。",
        "像保罗的你，大概活得用力而不完美，搞砸和挽回都全力以赴。别用别人的整洁来审判自己的狼狈——把家人一次次捞回来的人，资格比姿态重要。"
      ] },
    { key: "ruijerd", name: "瑞杰路德", en: "Ruijerd Superdia", color: "var(--avo)",
      tag: "背负污名的战士",
      bgm: 87232,
      moe: "https://zh.moegirl.org.cn/瑞杰路德·斯佩路迪亚",
      plus: ["原则如铁", "守护孩子", "沉默可靠", "战士的骄傲"],
      vec: { redo: 3, diligence: 4, desire: 1.5, family: 4, temper: 3, plan: 3.5 },
      about: [
        "背着整个种族被污名化的重担，他仍然把「守护孩子」的戒律执行到近乎固执。世界辜负了他，他没有辜负自己的枪。",
        "像瑞杰路德的你，原则大概比利益硬得多，被误解也懒得辩解。这种沉默的正直很贵——但偶尔为自己辩护一句，不算玷污骄傲。"
      ] },
    { key: "ghislaine", name: "基列奴", en: "Ghislaine Dedoldia", color: "var(--rose)",
      tag: "剑王级的兽族剑士",
      bgm: 90584,
      moe: "https://zh.moegirl.org.cn/基列奴",
      plus: ["专注纯粹", "尊师重道", "身体天才", "坦率"],
      vec: { redo: 2.5, diligence: 4.5, desire: 3, family: 2.5, temper: 3.5, plan: 2 },
      about: [
        "不识字的剑王级剑士，把复杂的世界删减成两件事：变强，和报恩。头脑不擅长的，身体替她记住。",
        "像基列奴的你，大概信奉「练就完了」：对擅长的事极度专注，对不擅长的坦然认账。这种纯粹很省心——你的成长曲线不花哨，但从不回头。"
      ] }
  ];

  window.FUN.defineMatchScale({
    id: "fun-mushoku",
    name: "无职转生 角色相似度",
    short: "无职",
    en: "Mushoku Tensei Character Resonance",
    work: "无职转生",
    jp: "無職転生 〜異世界行ったら本気だす〜",
    accent: "var(--amber)",
    cite: "原作 理不尽な孫の手《無職転生》 · 本站自撰趣味量表，维度与角色坐标为主观设定",
    blurb: "如果人生可以重来一次，你会像谁那样活？<strong>重来、自律、坦率、家庭、血气、筹划</strong>六个维度，对照七位角色的坐标。",
    minutes: "4–6",
    dims: DIMS,
    bank: BANK,
    characters: CHARS
  });
})();
