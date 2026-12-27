/**
 * exp-5-3-a.js｜5-3 探究實作：辨別岩石（講義 P.162）｜看圖動手版
 * 點開六種岩石看花紋 → 分到火成岩、沉積岩、變質岩
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const R = {
    gra: ["花崗岩", "看得到<b>大大的結晶</b>，岩漿慢慢冷卻"],
    bas: ["玄武岩", "黑黑的，有<b>氣孔</b>，岩漿很快冷卻"],
    san: ["砂岩", "一粒一粒的砂，<b>一層一層</b>疊起來"],
    lim: ["石灰岩", "裡面有<b>化石</b>，滴鹽酸會冒泡"],
    mar: ["大理岩", "有<b>波浪花紋</b>，石灰岩受熱變成的"],
    sla: ["板岩", "可以剝成<b>一片一片</b>，頁岩受壓變成的"],
  };
  const SHAPE = "M 84 196 Q 66 122 128 72 Q 196 26 292 38 Q 398 44 432 112 Q 456 178 408 224 Q 330 248 238 240 Q 118 244 84 196 Z";
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i, 80 + D.rnd(i, 1) * 360, 36 + D.rnd(i, 2) * 204)).join("");
  const LOOK = {
    gra: () => ["#e9e4dc", many(95, (i, x, y) => { const r = 9 + D.rnd(i, 3) * 13; return `<path d="M ${D.n1(x - r)} ${D.n1(y)} L ${D.n1(x - r * 0.3)} ${D.n1(y - r)} L ${D.n1(x + r)} ${D.n1(y - r * 0.4)} L ${D.n1(x + r * 0.6)} ${D.n1(y + r * 0.8)} Z" fill="${["#e59a86", "#3a3f45", "#f8f5ee", "#b9b3a8"][i % 4]}"/>`; })],
    bas: () => ["#3f454c", many(46, (i, x, y) => `<ellipse cx="${D.n1(x)}" cy="${D.n1(y)}" rx="${D.n1(4 + D.rnd(i, 3) * 11)}" ry="${D.n1(3 + D.rnd(i, 4) * 7)}" fill="#14181c" stroke="#69727b" stroke-width="2"/>`)],
    san: () => ["#dcb27a", [0, 1, 2, 3, 4, 5].map((i) => D.rect(60, 34 + i * 36, 400, 17, i % 2 ? "#c88f55" : "#ecca98", { r: 0 })).join("") + many(170, (i, x, y) => D.circle(x, y, 2.6, i % 2 ? "#8f6235" : "#fff0d2"))],
    lim: () => ["#cfccbf", many(60, (i, x, y) => D.circle(x, y, 2.4, "#a29e8e")) + [[180, 120, 1.25], [330, 168, 1], [300, 78, 0.7]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><circle r="31" fill="#a68c66" stroke="#5e4a30" stroke-width="4"/><path d="M 0 0 q 7 -9 13 1 q 2 15 -13 15 q -20 -3 -19 -20 q 5 -21 24 -19" fill="none" stroke="#5e4a30" stroke-width="4" stroke-linecap="round"/></g>`).join("")],
    mar: () => ["#f1f0ec", [0, 1, 2, 3, 4, 5, 6].map((i) => D.path(`M 60 ${40 + i * 34} q 50 ${-30 + i * 3} 100 2 t 100 0 t 100 4 t 110 -2`, i % 2 ? "#8b979d" : "#c3cacc", i % 2 ? 5 : 11)).join("")],
    sla: () => ["#5d6c78", [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => D.path(`M 60 ${50 + i * 25} L 200 ${43 + i * 25} L 330 ${47 + i * 25} L 460 ${37 + i * 25}`, i % 2 ? "#33404a" : "#8c9ca8", i % 2 ? 5 : 3)).join("")],
  };
  const big = (k) => { const [base, tex] = LOOK[k](); return `<clipPath id="rk${k}"><path d="${SHAPE}"/></clipPath><path d="${SHAPE}" fill="${base}"/><g clip-path="url(#rk${k})">${tex}</g><path d="${SHAPE}" fill="none" stroke="${C.ink}" stroke-width="6"/>`; };
  const K = Object.keys(R);
  const chip = (s, k, i) => P.chips("look", [[k, R[k][0]]], s.k, s.seen, 268 + (i > 2 ? 84 : 0), { x: 8 + (i % 3) * 172, w: 160, h: 74, size: 30 });
  const cfg = {
    groups: [["ig", "火成岩"], ["se", "沉積岩"], ["me", "變質岩"]],
    items: [
      { name: "花崗岩", g: "ig", why: "有大結晶，岩漿冷卻變成的" },
      { name: "石灰岩", g: "se", why: "裡面有化石" },
      { name: "大理岩", g: "me", why: "石灰岩受熱、受壓變成的" },
      { name: "玄武岩", g: "ig", why: "有氣孔，岩漿冷卻變成的" },
      { name: "板岩", g: "me", why: "受壓後變成一片一片" },
      { name: "砂岩", g: "se", why: "砂子一層一層疊起來" },
    ],
  };

  define({
    show: true,
    id: "g9-1-exp-5-3-a",
    code: "CH5 · 5-3A",
    title: "探究實作｜辨別岩石",
    subtitle: "對應講義 P.162｜看花紋，猜猜岩石怎麼來的",
    sorters: { rock: cfg },
    state: () => ({ k: "", seen: {} }),
    watch: ["look"],
    steps: [
      {
        name: "看花紋",
        ask: "哪一類岩石，找得到化石？",
        guess: { opts: ["火成岩", "沉積岩", "變質岩"], right: 1, why: "生物被泥沙一層一層埋起來，就變成沉積岩裡的化石。" },
        say: (s) => (s.k ? R[s.k][1] : "點<b>岩石的名字</b>，看它的花紋"),
        svg: (s) => A.defs + (s.k ? big(s.k) : `<path d="${SHAPE}" fill="rgba(255,255,255,.07)" stroke="#8aa3b0" stroke-width="4" stroke-dasharray="12 10"/>` + A.text(260, 152, "？", { size: 80, fill: C.soft })) + K.map((k, i) => chip(s, k, i)).join(""),
        hand: (s) => (s.k ? [600, 600, 0, 0] : [100, 318, 0, -10]),
        tasks: (s) => [[`六種都看過（${Object.keys(s.seen).length}/6）`, Object.keys(s.seen).length === 6]],
        panel: (s) => `<div class="kit-three">${K.map((k) => H.btn(`${s.seen[k] ? "✓ " : ""}${R[k][0]}`, "look", k, { active: s.k === k })).join("")}</div>`,
      },
      A.sortStep("rock", cfg, { name: "分成三類", ask: "它是怎麼來的岩石？", first: "想想剛才的花紋，把卡片<b>拖到</b>箱子" }),
    ],
    acts: { look(s, k) { s.k = k; s.seen[k] = true; } },
    quiz: [
      { q: "岩石裡面有化石，它是哪一類？", opts: ["火成岩", "沉積岩", "變質岩"], a: 1, why: "岩漿太燙，不會留下化石。", hint: "回步驟 1，看看石灰岩。", at: 0 },
      { q: "太魯閣的大理岩，是哪一類？", opts: ["沉積岩", "變質岩"], a: 1, why: "石灰岩受到高溫高壓，就變成大理岩。", hint: "回步驟 2，看大理岩在哪個箱子。", at: 1 },
      { q: "花崗岩的結晶為什麼比較大？", opts: ["岩漿慢慢冷卻", "岩漿很快冷卻"], a: 0, why: "在地底深處慢慢冷，結晶有時間長大。", hint: "玄武岩很快冷卻，看得到大結晶嗎？", at: 0 },
    ],
    win: "下次在路邊看到石頭，先找花紋。",
  });
})(window);
