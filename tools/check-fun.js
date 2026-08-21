/* ============================================================
 *  趣味测评 · 数据自查
 *  用法：node tools/check-fun.js
 *
 *  检查项：
 *  1. 每个维度题数一致（当前 4 题/维）
 *  2. 角色向量完整、plus/about/tag 齐全
 *  3. 自拟合：按角色向量取整作答，必须匹配到角色自己
 *  4. 区分度：任意两个角色坐标的 RMS 距离 ≥ 0.55，
 *     否则两位角色在结果里难以区分，需要拉开坐标
 *  改动任何角色坐标或题库后必须重跑本脚本。
 * ============================================================ */
global.window = {};
["fun-core", "fun-rezero", "fun-eightysix", "fun-luoxiaohei", "fun-mushoku"]
  .forEach(function (f) { require("../assets/scales/" + f + ".js"); });

const MIN_DIST = 0.55;
let bad = 0;

Object.keys(window.SCALES).forEach(function (id) {
  const S = window.SCALES[id];
  const perDim = S.items.length / S.dims.length;
  console.log("== " + id + ": " + S.items.length + " 题 / " + S.dims.length + " 维（每维 " + perDim + " 题）/ " + S.characters.length + " 位角色");

  const cnt = {};
  S.items.forEach(function (it) { cnt[it.dim] = (cnt[it.dim] || 0) + 1; });
  S.dims.forEach(function (d) {
    if (cnt[d.key] !== perDim) { console.log("  ✗ 维度题数不齐: " + d.key + " = " + cnt[d.key]); bad++; }
  });

  S.characters.forEach(function (c) {
    S.dims.forEach(function (d) {
      if (typeof c.vec[d.key] !== "number") { console.log("  ✗ " + c.key + " 缺维度 " + d.key); bad++; }
    });
    if (!c.plus || c.plus.length < 3) { console.log("  ✗ " + c.key + " plus 不足"); bad++; }
    if (!c.about || c.about.length !== 2) { console.log("  ✗ " + c.key + " about 应为两段"); bad++; }
    if (!S.styles[c.key]) { console.log("  ✗ styles 缺 " + c.key); bad++; }
  });

  /* 自拟合 */
  let selfOk = 0;
  S.characters.forEach(function (c) {
    const ans = S.items.map(function (it) { return Math.round(c.vec[it.dim]); });
    const got = S.classify(S.score(ans).scores);
    if (got === c.key) selfOk++;
    else { console.log("  ✗ 自拟合失败: " + c.key + " → " + got); bad++; }
  });
  console.log("  自拟合 " + selfOk + "/" + S.characters.length);

  /* 两两区分度 */
  const rms = function (a, b) {
    let ss = 0;
    S.dims.forEach(function (d) { const x = a.vec[d.key] - b.vec[d.key]; ss += x * x; });
    return Math.sqrt(ss / S.dims.length);
  };
  let minPair = null;
  for (let i = 0; i < S.characters.length; i++) {
    for (let j = i + 1; j < S.characters.length; j++) {
      const d = rms(S.characters[i], S.characters[j]);
      if (!minPair || d < minPair.d) minPair = { d: d, a: S.characters[i].key, b: S.characters[j].key };
      if (d < MIN_DIST) { console.log("  ✗ 坐标过近 (" + d.toFixed(2) + "): " + S.characters[i].key + " ↔ " + S.characters[j].key); bad++; }
    }
  }
  console.log("  最近的一对: " + minPair.a + " ↔ " + minPair.b + " (rms " + minPair.d.toFixed(2) + ")");
});

console.log(bad ? "\nFAILED: " + bad + " 处问题" : "\nALL CHECKS PASSED");
process.exit(bad ? 1 : 0);
