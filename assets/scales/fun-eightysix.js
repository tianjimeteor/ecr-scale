/* ============================================================
 *  趣味测评 · 86 —不存在的战区—
 *  角色坐标与维度选取为本站主观设定，仅供娱乐。
 *  原作：安里アサト《86—エイティシックス—》
 * ============================================================ */
(function () {
  "use strict";

  const DIMS = [
    { key: "duty", name: "责任在肩", en: "Duty", color: "var(--accent)", min: 1, max: 5,
      gloss: "把职责看得比安稳更重", hi: "职责所在，义不容辞", lo: "先过好自己的日子" },
    { key: "pride", name: "尊严自持", en: "Pride", color: "var(--amber)", min: 1, max: 5,
      gloss: "处境再糟，也不丢掉做人的骄傲", hi: "可以输，不能跪", lo: "能屈能伸" },
    { key: "empathy", name: "共情越界", en: "Empathy", color: "var(--rose)", min: 1, max: 5,
      gloss: "会为立场不同、素未谋面的人真实地痛", hi: "隔着墙也感同身受", lo: "先顾好眼前人" },
    { key: "restraint", name: "情感封存", en: "Restraint", color: "var(--avo)", min: 1, max: 5,
      gloss: "把悲伤和恐惧收进匣子，继续往前走", hi: "把感情锁进匣子", lo: "情绪需要出口" },
    { key: "ideal", name: "理想燃烧", en: "Ideal", color: "var(--sky)", min: 1, max: 5,
      gloss: "相信更好的世界值得押上现实去换", hi: "明知天真也要做", lo: "只信做得到的事" },
    { key: "bond", name: "同伴羁绊", en: "Bond", color: "var(--anx)", min: 1, max: 5,
      gloss: "把「一起走下去」当作自己活着的理由", hi: "连名字都替他们记着", lo: "独行更自在" }
  ];

  const BANK = {
    duty: [
      "答应下来的事，再难你也会做到底。",
      "该你顶上的时候，你不会往后缩。",
      "比起「想不想」，你更常问自己「该不该」。"
    ],
    pride: [
      "处境再难看，你也不愿低声下气换取好处。",
      "有些底线，你宁可吃亏也不碰。",
      "你希望自己离场的姿态，和入场时一样体面。"
    ],
    empathy: [
      "看到和你毫无关系的人受苦，你也会真实地难受。",
      "你会替立场和你相反的人，设想他们的处境。",
      "新闻里远方的灾难，你不会划过去就忘。"
    ],
    restraint: [
      "再难受，你也会先把事情做完，再消化情绪。",
      "大家慌乱的时候，你反而会异常冷静。",
      "你的痛苦别人很少看见——不是没有，是收起来了。"
    ],
    ideal: [
      "你相信有些原则，比现实利益更重要。",
      "明知希望渺茫的事，你还是觉得应该有人去做。",
      "你无法接受「世界就是这样」这句话。"
    ],
    bond: [
      "对你来说，和谁一起走，比走到哪里更重要。",
      "同伴的事就是你的事，不用谁开口。",
      "你会一直记得那些陪你走过难关的人。"
    ]
  };

  const CHARS = [
    { key: "shin", name: "辛", en: "Shinei Nouzen", color: "var(--anx)",
      tag: "把死者名字全部带走的送葬人",
      bgm: 57716,
      moe: "https://zh.moegirl.org.cn/辛耶·诺赞",
      plus: ["温柔的冷静", "背负力惊人", "战场判断力", "记住每个名字"],
      vec: { duty: 4.5, pride: 4.5, empathy: 3.5, restraint: 5, ideal: 2.5, bond: 4.5 },
      about: [
        "他记得每一个死者的名字，把他们的碎片带在身边走到最后。被称作死神，实际上是整个战场上最温柔的人——只是这份温柔，以他自己的感受为代价。",
        "像辛的你，大概也习惯把该痛的部分先冻结起来，把事情做完再说。但冻结不是消化——总有一天要找一个允许自己「到达」的地方，把那些名字轻轻放下来。"
      ] },
    { key: "lena", name: "蕾娜", en: "Vladilena Milizé", color: "var(--sky)",
      tag: "隔着战场也要同行的指挥官",
      bgm: 57715,
      moe: "https://zh.moegirl.org.cn/index.php?search=弗拉迪蕾娜·米利杰",
      plus: ["理想不退让", "责任感满格", "越挫越韧", "真诚的共情"],
      vec: { duty: 5, pride: 4, empathy: 5, restraint: 2.5, ideal: 5, bond: 4 },
      about: [
        "隔着一整面墙，她坚持把无线电那头的声音当作「人」来对待——被嘲笑天真，被视作伪善，也没有退回安全的位置。后来，她走到了墙的这一边。",
        "像蕾娜的你，理想主义大概也曾被人当作年轻。她的答案值得参考：不是变得冷酷，而是让理想长出牙齿——学会指挥、学会负责、学会在泥里也不松手。"
      ] },
    { key: "raiden", name: "莱登", en: "Raiden Shuga", color: "var(--avo)",
      tag: "嘴硬心软的副手",
      bgm: 92002,
      moe: "https://zh.moegirl.org.cn/index.php?search=莱登·修迦",
      plus: ["可靠的兜底", "嘴硬心软", "团队粘合剂", "务实沉稳"],
      vec: { duty: 4.5, pride: 4, empathy: 3.5, restraint: 3.5, ideal: 3, bond: 5 },
      about: [
        "嘴上永远不饶人，肩膀永远借得出去。他是队伍的地基：不出彩，但塌不了。对辛，他骂得最凶，也懂得最深。",
        "像莱登的你，大概是朋友里那个「兜底的人」。地基的宿命是被踩着也不吭声——偶尔也让别人知道你累，队伍不会因此塌掉，只会更结实。"
      ] },
    { key: "theo", name: "赛欧", en: "Theoto Rikka", color: "var(--amber)",
      tag: "用画笔记住一切的毒舌",
      bgm: 92003,
      moe: "https://zh.moegirl.org.cn/index.php?search=赛欧特·力卡",
      plus: ["观察入微", "用作品说话", "清醒的毒舌", "重情"],
      vec: { duty: 3, pride: 4, empathy: 3, restraint: 2, ideal: 2.5, bond: 4.5 },
      about: [
        "他用毒舌处理愤怒，用画笔处理告别。那些不敢说出口的珍重，全都画进了速写本里。",
        "像赛欧的你，表达在乎的方式大概也是绕着弯的。绕弯没关系，别绕到对方到最后都没收到——有些话，趁本人在场的时候说，比画在纸上便宜得多。"
      ] },
    { key: "kurena", name: "可蕾娜", en: "Kurena Kukumila", color: "var(--rose)",
      tag: "把心事全放在脸上的狙击手",
      bgm: 92007,
      moe: "https://zh.moegirl.org.cn/index.php?search=可蕾娜·库库米拉",
      plus: ["情绪真实", "一根筋的忠诚", "狙击手的专注", "感知敏锐"],
      vec: { duty: 3.5, pride: 3.5, empathy: 3.5, restraint: 2, ideal: 3, bond: 5 },
      about: [
        "喜欢谁、讨厌谁、在害怕什么，全写在脸上。在一个人人学会麻木的地方，她固执地保留了「情绪完整」这件奢侈品。",
        "像可蕾娜的你，真实是你的天赋。会受伤，也会被小看，但队伍里最先察觉「不对劲」的往往是你——这份敏感是雷达，不是软肋。"
      ] },
    { key: "anju", name: "安琚", en: "Anju Emma", color: "var(--fearful)",
      tag: "温柔外表下的钢",
      bgm: 92006,
      moe: "https://zh.moegirl.org.cn/index.php?search=安琚·艾玛",
      plus: ["温柔且有钢", "稳定可靠", "照顾周到", "有边界感"],
      vec: { duty: 4, pride: 3.5, empathy: 4, restraint: 4, ideal: 3.5, bond: 4.5 },
      about: [
        "声音最软，手最稳。经历过足以让人变刻薄的事情，她选择的却是把温柔当铠甲穿——那不是没脾气，是脾气被更强的东西压住了。",
        "像安琚的你，大概也常被误读为「好说话」。让人知道你的温柔有边界，这份温柔反而会更被珍惜。"
      ] },
    { key: "frederica", name: "芙蕾德利嘉", en: "Frederica Rosenfort", color: "var(--accent)",
      tag: "想赎罪的小小帝王",
      bgm: 100319,
      moe: "https://zh.moegirl.org.cn/index.php?search=芙蕾德利嘉·罗森弗特",
      plus: ["早慧", "责任心超龄", "嘴硬的关心", "勇于赎罪"],
      vec: { duty: 3.5, pride: 4.5, empathy: 4, restraint: 2, ideal: 3.5, bond: 4 },
      about: [
        "小小年纪背着一整个帝国的旧账，用老气横秋的说话方式掩饰不安。她想赎罪，更想被允许留在这些人身边。",
        "像她的你，或许也习惯把「我有用」当作留下来的门票。但真正接纳你的人，要的从来不是你的用处——这件事她花了一整部作品才学会，你可以早一点。"
      ] }
  ];

  window.FUN.defineMatchScale({
    id: "fun-eightysix",
    name: "86 角色相似度",
    short: "86",
    en: "Eighty-Six Character Resonance",
    work: "86 —不存在的战区—",
    jp: "86―エイティシックス―",
    accent: "var(--sky)",
    cite: "原作 安里アサト《86—エイティシックス—》 · 本站自撰趣味量表，维度与角色坐标为主观设定",
    blurb: "在被夺走名字的战场上，你会是哪一个？<strong>责任、尊严、共情、封存、理想、羁绊</strong>六个维度，对照七位角色的坐标。",
    minutes: "4–6",
    dims: DIMS,
    bank: BANK,
    characters: CHARS
  });
})();
