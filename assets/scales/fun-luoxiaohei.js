/* ============================================================
 *  趣味测评 · 罗小黑战记
 *  角色坐标与维度选取为本站主观设定，仅供娱乐。
 *  原作：MTJJ《罗小黑战记》
 * ============================================================ */
(function () {
  "use strict";

  const DIMS = [
    { key: "belong", name: "归属渴望", en: "Belonging", color: "var(--rose)", min: 1, max: 5,
      gloss: "想要一个「回去就安心」的地方", hi: "想有个家", lo: "四海为家也自在" },
    { key: "calm", name: "温和克制", en: "Calm", color: "var(--sky)", min: 1, max: 5,
      gloss: "力量再大也轻拿轻放", hi: "能不出手就不出手", lo: "有火直接发" },
    { key: "stand", name: "立场坚守", en: "Stand", color: "var(--accent)", min: 1, max: 5,
      gloss: "认下的道理，不因亲疏而改变", hi: "道理认了就守住", lo: "看情况灵活变通" },
    { key: "curious", name: "好奇玩心", en: "Curiosity", color: "var(--amber)", min: 1, max: 5,
      gloss: "对世界保持贪玩的新鲜感", hi: "什么都想戳一下", lo: "熟悉的就够了" },
    { key: "guard", name: "守护之心", en: "Guard", color: "var(--anx)", min: 1, max: 5,
      gloss: "见不得重要的东西受伤", hi: "想把重要的都护住", lo: "相信各自能照顾好自己" },
    { key: "lonewolf", name: "独来独往", en: "Solitude", color: "var(--avo)", min: 1, max: 5,
      gloss: "习惯一个人消化一切", hi: "一个人也过得好", lo: "喜欢热热闹闹" }
  ];

  const BANK = {
    belong: [
      "你一直在寻找一个「待着就安心」的地方。",
      "比起风景，你更羡慕别人「有地方可回」。",
      "在一群人里，你最在意的是「我属不属于这里」。",
      "你很容易对常去的店、常走的路产生感情。"
    ],
    calm: [
      "就算占理，你也不太会把话说得很重。",
      "有能力压过别人的时候，你反而会收着。",
      "你真正生气的次数，比身边人以为的少得多。",
      "被误解的时候，你通常选择慢慢解释，而不是当场发作。"
    ],
    stand: [
      "你认下的道理，不会因为对方是熟人就让步。",
      "大家都往一边倒的时候，你敢站在少数这边。",
      "立场和感情冲突时，你会难受，但不会装作没看见。",
      "就算会得罪人，你也会把「这不对」说出口。"
    ],
    curious: [
      "新鲜的东西，你总想上手试一试。",
      "你常常玩着玩着就忘了时间。",
      "陌生的地方对你来说是乐趣，不是负担。",
      "看到没见过的东西，你会忍不住查它是怎么回事。"
    ],
    guard: [
      "看到弱小的东西被欺负，你没法当没看见。",
      "你在乎的人和东西，你会下意识挡在前面。",
      "比起被保护，你更习惯当保护别人的那一个。",
      "朋友被欺负，你比自己被欺负还生气。"
    ],
    lonewolf: [
      "难过的时候，你的第一反应是自己待着。",
      "一个人的时间对你是充电，不是煎熬。",
      "你的事很少主动跟人讲，习惯自己消化。",
      "热闹散场后，你常常觉得松了一口气。"
    ]
  };

  const CHARS = [
    { key: "xiaohei", name: "罗小黑", en: "Luo Xiaohei", color: "var(--secure)",
      tag: "想找一个家的小妖精",
      bgm: 26123,
      moe: "https://zh.moegirl.org.cn/罗小黑",
      plus: ["学得飞快", "警惕又真诚", "知恩图报", "可爱即正义"],
      vec: { belong: 5, calm: 3, stand: 3.5, curious: 4.5, guard: 4, lonewolf: 2.5 },
      about: [
        "失去了栖身的森林，一路上把「谁值得信」这道题做了无数遍。他的成长不是变强，而是终于学会把「馆里」说成「家里」。",
        "像小黑的你，警惕心和亲近欲大概一样强。可以慢慢试探，但别忘了他最后学会的事：家不是找到的，是处出来的。"
      ] },
    { key: "wuxian", name: "无限", en: "Wuxian", color: "var(--sky)",
      tag: "最强却最温柔的执行人",
      bgm: 71747,
      moe: "https://zh.moegirl.org.cn/无限(罗小黑战记)",
      plus: ["强而不欺", "耐心天花板", "言出必行", "教学有方"],
      vec: { belong: 2.5, calm: 5, stand: 4.5, curious: 2.5, guard: 4.5, lonewolf: 4 },
      about: [
        "最强的执行人，出手却永远留着分寸。他不讲大道理，用日复一日的相处，把一只炸毛的小妖精带回了人间。耐心是他真正的必杀技。",
        "像无限的你，大概习惯少说多做、稳稳接住别人。你的沉默很可靠，但偶尔也容易被当成没有情绪——心里有波动的时候，说一句也不损失什么。"
      ] },
    { key: "fengxi", name: "风息", en: "Fengxi", color: "var(--avo)",
      tag: "为领地不惜一切的妖",
      bgm: 71748,
      moe: "https://zh.moegirl.org.cn/风息",
      plus: ["目标坚定", "敢作敢当", "执行力强", "深爱故土"],
      vec: { belong: 4.5, calm: 2, stand: 5, curious: 2, guard: 4, lonewolf: 4.5 },
      about: [
        "他不是坏，是走投无路——领地没了，同伴散了，最后用最激烈的方式想把失去的抢回来。他错误的方法底下，是一个完全成立的委屈。",
        "像风息的你，守护欲和固执大概都很强，受了委屈倾向于自己扛、用行动讨回。要小心的是他的结局所提示的：立场再对，方式选错了，最想守护的东西反而最先受伤。"
      ] },
    { key: "xiaobai", name: "罗小白", en: "Luo Xiaobai", color: "var(--rose)",
      tag: "元气满满的人类女孩",
      bgm: 26401,
      moe: "https://zh.moegirl.org.cn/罗小白",
      plus: ["元气治愈", "胆大心细", "接受力强", "真诚待妖"],
      vec: { belong: 3.5, calm: 4, stand: 3.5, curious: 4.5, guard: 4, lonewolf: 1.5 },
      about: [
        "普通人类，没有法力，胆子却比谁都大。面对妖精的世界，她的第一反应不是害怕，而是「哇」。元气是她的超能力。",
        "像小白的你，大概自带把气氛救活的体质。这种明亮很珍贵——它不是没心没肺，是选择了先看世界好的那一面。"
      ] },
    { key: "laojun", name: "老君", en: "Laojun", color: "var(--amber)",
      tag: "看尽人妖两界的掌门",
      bgm: 74452,
      moe: "https://zh.moegirl.org.cn/老君(罗小黑战记)",
      plus: ["定海神针", "格局大", "调停高手", "生活家"],
      vec: { belong: 2, calm: 5, stand: 4, curious: 3.5, guard: 3, lonewolf: 2.5 },
      about: [
        "见过人妖两界几百年的恩怨，依然愿意一碗一碗地熬粥。他的厉害不在境界，在于把「各退一步」这件最难的事做成了日常。",
        "像老君的你，大概是大家默认的定海神针：情绪稳、看得远、不轻易站队。唯一的提醒——仲裁者也有自己的立场和累，别把它们永远排在议程最后。"
      ] },
    { key: "nezha", name: "哪吒", en: "Nezha", color: "var(--anx)",
      tag: "嘴上不饶人的三太子",
      bgm: 180020,
      moe: "https://zh.moegirl.org.cn/哪吒(罗小黑战记)",
      plus: ["直脾气", "讲义气", "战力在线", "恩怨分明"],
      vec: { belong: 2.5, calm: 2.5, stand: 4.5, curious: 4, guard: 4, lonewolf: 3 },
      about: [
        "嘴比刀快，心比嘴软。规矩在他那里要先过一遍「服不服」：服了，比谁都守；不服，神仙来了也要顶两句。",
        "像哪吒的你，大概吃软不吃硬，讲义气也讲面子。你的直脾气让人省心——不用猜。只是「先怼后想」这个次序，偶尔换一换会省掉很多善后。"
      ] },
    { key: "diting", name: "谛听", en: "Diting", color: "var(--fearful)",
      tag: "老君身边的耳目",
      bgm: 26403,
      moe: "https://zh.moegirl.org.cn/谛听(罗小黑战记)",
      plus: ["洞察秋毫", "沉稳周到", "忠于职守", "刀子在鞘里"],
      vec: { belong: 3, calm: 4.5, stand: 4, curious: 2.5, guard: 3.5, lonewolf: 3 },
      about: [
        "老君身边最可靠的耳目，话不多，事事有回音。会馆的大事小情从他眼前过，轻重缓急在他心里排——能被托付「听」的人，先得学会不乱说。",
        "像谛听的你，大概是团队里的信息中枢和分寸担当：看得多，说得准，不抢戏。这种角色的价值常被低估——但离了你，很多事第一步就走歪。"
      ] },
    { key: "luozhu", name: "洛竹", en: "Luozhu", color: "var(--amber)",
      tag: "追随风息的木之御灵",
      bgm: 202770,
      moe: "https://zh.moegirl.org.cn/洛竹",
      plus: ["忠诚不二", "冷静收敛", "同伴优先", "静水深流"],
      vec: { belong: 4.5, calm: 3.5, stand: 4, curious: 2.5, guard: 3.5, lonewolf: 4 },
      about: [
        "风息身边的木之御灵，话少，稳，从不问「值不值」。家园失落之后，他把全部的立场都压在了同伴身上——风息走哪条路，他就把哪条路走完。",
        "像洛竹的你，大概把忠诚看得比对错更近身：选了人，就不在背后打折。这份跟随很重——也记得偶尔抬头自己看路，同伴才多一双眼睛。"
      ] },
    { key: "xuhuai", name: "虚淮", en: "Xuhuai", color: "var(--accent)",
      tag: "寡言的御灵力量担当",
      bgm: 202769,
      moe: "https://zh.moegirl.org.cn/虚淮",
      plus: ["力量担当", "沉默可靠", "护友心切", "出手有分量"],
      vec: { belong: 4.5, calm: 3, stand: 4, curious: 2, guard: 5, lonewolf: 3.5 },
      about: [
        "风息一伙里最沉默的那一个：力量大，话极少，立场从不动摇。他不擅长解释自己，就用挡在最前面的方式把态度说完。",
        "像虚淮的你，表达大概全靠行动——「在」，就是你的答案。这种沉默的守护很有分量，只是被守护的人有时需要一句话来确认，别吝啬那一句。"
      ] }
  ];

  window.FUN.defineMatchScale({
    id: "fun-luoxiaohei",
    name: "罗小黑 角色相似度",
    short: "罗小黑",
    en: "The Legend of Hei Character Resonance",
    work: "罗小黑战记",
    jp: "The Legend of Hei",
    accent: "var(--secure)",
    cite: "原作 MTJJ《罗小黑战记》 · 本站自撰趣味量表，维度与角色坐标为主观设定",
    blurb: "在人与妖共处的世界里，你最接近谁？<strong>归属、温和、立场、玩心、守护、独处</strong>六个维度，对照九位角色的坐标。",
    minutes: "5–7",
    dims: DIMS,
    bank: BANK,
    characters: CHARS
  });
})();
