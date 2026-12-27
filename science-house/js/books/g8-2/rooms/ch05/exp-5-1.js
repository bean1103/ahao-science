/** exp-5-1.js｜5-1 乾餾（講義 P.2–3）｜包鋁箔加熱、竹筷的三態產物、有機和無機分類 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const M = {
    stick: ["竹筷", "#d9b26a", 1], noodle: ["泡麵", "#ecc65e", 1], tea: ["綠茶粉", "#7fa04a", 1], salt: ["食鹽", "#ffffff", 0], soda: ["碳酸鈉", "#eef1f2", 0],
  };
  const KS = Object.keys(M);
  const PROD = {
    y: 404, size: 24,
    tags: [["gas", "可燃氣體"], ["liq", "焦油和醋液"], ["sol", "木炭"]],
    zones: [
      { k: "gas", r: [330, 0, 190, 160], at: [430, 36], name: "管口跑出的煙", why: "這裡跑出來的是甲烷、氫氣、一氧化碳，點火會燃燒。" },
      { k: "liq", r: [250, 180, 180, 200], at: [330, 350], name: "U 形管底部", why: "熱氣在這裡冷卻，變成黏黏的褐色液體，還有酸性。" },
      { k: "sol", r: [10, 100, 230, 200], at: [110, 118], name: "試管裡剩下的", why: "竹筷留下黑色的固體，主要成分是碳。" },
    ],
  };
  const ORG = {
    items: [
      { name: "砂糖", g: "y", why: "砂糖含碳，乾餾後會變黑。" },
      { name: "食鹽", g: "n", why: "食鹽沒有碳，加熱也不變黑。" },
      { name: "酒精", g: "y", why: "酒精是含碳的有機化合物。" },
      { name: "二氧化碳", g: "n", why: "雖然有碳，但是碳的氧化物屬於無機。" },
      { name: "塑膠袋", g: "y", why: "塑膠是石油做成的有機化合物。" },
      { name: "大理石", g: "n", why: "碳酸鹽雖然有碳，仍然屬於無機。" },
      { name: "醋酸", g: "y", why: "醋酸是有機酸。" },
      { name: "水", g: "n", why: "水沒有碳。" },
    ],
    groups: [["y", "有機化合物"], ["n", "無機化合物"]],
  };
  define({
    show: true,
    id: "g8-2-exp-5-1",
    code: "CH5 · 5-1",
    title: "探究實作｜竹筷的乾餾",
    subtitle: "對應講義 P.2–3｜包起來不讓空氣進去，加熱會變成什麼？",
    state: () => ({ m: "stick", on: false, k: {}, fire: {}, prod: K.newMatch(PROD) }),
    watch: ["m", "lamp", "match"],
    steps: [
      {
        name: "隔絕空氣加熱",
        ask: "竹筷包在鋁箔裡加熱，會變成什麼？",
        guess: { opts: ["白色的灰", "黑色的炭", "沒有改變"], right: 1, why: "沒有空氣，竹筷不能燃燒，只能分解。氣體和液體跑掉，剩下黑色的碳。" },
        say: (s) => { const k = s.k[s.m] || 0; return k >= 1 ? (M[s.m][2] ? (s.fire[s.m] ? "煙<b>能燃燒</b>，剩下的固體<b>變黑</b>了" : "變黑了，還冒煙！點<b>火柴</b>試試能不能燒") : `${M[s.m][0]}<b>沒有變黑</b>，也沒有冒煙`) : s.on ? "看小孔有沒有<b>冒煙</b>" : "點<b>酒精燈</b>，加熱鋁箔包"; },
        svg: (s) => {
          const [n, c, org] = M[s.m];
          const k = s.k[s.m] || 0;
          const smoke = org && (s.on ? k > 0.2 : k >= 1);
          let g = A.defs + K.chips("m", KS.map((q) => [q, M[q][0]]), s.m, Object.fromEntries(KS.map((q) => [q, s.k[q] >= 1 && (!M[q][2] || s.fire[q])])), 8, { size: 23 }) + A.table(410);
          const col = org ? K.mix(c, "#1b1d1f", k) : c;
          g += D.path("M 80 188 L 330 176 L 354 200 L 330 224 L 80 236 Q 66 212 80 188 Z", C.ink, 3, { fill: "url(#baSteel)" }) + D.path("M 104 200 L 316 190 L 316 212 L 104 224 Z", C.ink, 2, { fill: "#0d2230" });
          g += s.m === "stick" ? D.line(116, 212, 304, 202, col, 13) : s.m === "noodle" ? [0, 1, 2].map((i) => D.path(`M 114 ${206 + i * 6} ${Array.from({ length: 9 }, () => "q 5 -8 10 0 q 5 8 10 0").join(" ")}`, col, 5)).join("") : Array.from({ length: 40 }, (_, i) => D.circle(114 + D.rnd(i, 1) * 192, 206 + D.rnd(i, 2) * 10, 4.5, col)).join("");
          g += D.line(354, 200, 500, 150, "#8aa3b0", 9);
          if (smoke) g += s.fire[s.m] ? A.flame(346, 182, s.t, 1) : K.smoke(346, 182, s.t, "#e9edf0", 6);
          g += `<g data-act="lamp">${A.hit(140, 256, 140, 150)}${A.burner(210, 350, s.on, s.t)}</g>`;
          if (org && k >= 1 && !s.fire[s.m]) g += A.item(s, "match", [440, 280], [80, 90], (x, y) => A.match(x, y, s.t));
          return g + A.tag(90, 280, n, null, { size: 26 }) + (k >= 1 ? A.tag(90, 330, org ? "變黑" : "不變", org ? "orange" : "teal", { size: 28 }) : "");
        },
        anim: (s) => s.on || (s.k[s.m] >= 1 && Boolean(M[s.m][2])),
        hand: () => [210, 372, 0, -12],
        drags: { match: A.drop("match", [440, 280], [280, 90, 160, 160], (s) => { if (s.k[s.m] >= 1) s.fire[s.m] = true; }) },
        sub: (s) => H.table(["會變黑冒煙", "不變"], [[KS.filter((k) => s.k[k] >= 1 && M[k][2]).map((k) => M[k][0]).join("、") || "—", KS.filter((k) => s.k[k] >= 1 && !M[k][2]).map((k) => M[k][0]).join("、") || "—"]]),
        tasks: (s) => [["加熱竹筷，點燃跑出來的煙", Boolean(s.fire.stick)], ["再加熱另一種會變黑的", KS.some((k) => k !== "stick" && M[k][2] && s.k[k] >= 1)], ["加熱一種不會變黑的", KS.some((k) => !M[k][2] && s.k[k] >= 1)]],
        panel: (s) => H.pick(s, "m", KS.map((k) => [k, `${s.k[k] >= 1 ? "✓ " : ""}${M[k][0]}`])) + H.row(H.btn("加熱", "lamp", null, { kind: "orange", disabled: s.on || s.k[s.m] >= 1 }), H.btn("用火柴點煙", "match", null, { disabled: !(s.k[s.m] >= 1 && M[s.m][2]) || Boolean(s.fire[s.m]) })),
      },
      K.match("prod", PROD, {
        name: "竹筷變成什麼",
        ask: "固體、液體、氣體產物，各在哪裡？",
        first: "把<b>名牌</b>拖到裝置上",
        done: "竹筷乾餾：<b>木炭、焦油和醋液、可燃氣體</b>",
        task: "貼好三種產物",
        draw: (s) => A.defs + `<g transform="rotate(3 130 200)">${D.rect(20, 176, 220, 50, "rgba(255,255,255,.1)", { r: 25, s: C.line, sw: 4 })}${D.line(50, 206, 180, 206, "#1b1d1f", 12)}${D.rect(232, 172, 20, 58, "#b5673e", { r: 5, s: C.ink, sw: 2 })}</g>` + A.burner(100, 300, true, s.t) + D.path("M 252 208 L 292 208 L 292 270 Q 292 306 330 306 Q 368 306 368 270 L 368 208 L 430 208 L 430 120", C.line, 17) + D.path("M 252 208 L 292 208 L 292 270 Q 292 306 330 306 Q 368 306 368 270 L 368 208 L 430 208 L 430 120", "#1d4152", 9) + D.path("M 294 276 Q 298 306 330 306 Q 362 306 366 276", "#6b431c", 10) + A.flame(430, 118, s.t, 0.9) + D.line(110, 142, 110, 190, C.orange, 3) + PROD.zones.map((z) => (s.prod.ok[z.k] ? "" : D.rect(z.at[0] - 60, z.at[1] - 20, 120, 40, "rgba(13,34,48,.8)", { r: 12, s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' }) + A.text(z.at[0], z.at[1] + 9, "？", { size: 25, fill: C.orange }))).join(""),
        anim: true,
      }),
      A.sortStep("org", ORG, { name: "有機還是無機", ask: "它是有機化合物，還是無機化合物？", lh: 40, done: "有機一定含碳，但<b>二氧化碳、碳酸鹽</b>是無機" }),
    ],
    sorters: { org: ORG },
    tick(s, dt) {
      if (!s.on || s.step) return false;
      s.k[s.m] = Math.min(1, (s.k[s.m] || 0) + dt / 3);
      if (s.k[s.m] >= 1) { s.on = false; return true; }
      return false;
    },
    acts: Object.assign({
      m(s, k) { s.m = k; s.on = false; },
      lamp(s) { if (!(s.k[s.m] >= 1)) s.on = true; },
      match(s) { if (s.k[s.m] >= 1 && M[s.m][2]) s.fire[s.m] = true; },
    }, K.matchActs("prod", PROD)),
    quiz: [
      { q: "乾餾是什麼意思？", opts: ["隔絕空氣加熱", "加水加熱", "在空氣中燃燒"], a: 0, why: "沒有空氣，物質只會分解，不會燃燒。", hint: "為什麼要用鋁箔包起來？", at: 0 },
      { q: "竹筷乾餾後剩下的黑色固體，主要成分是？", opts: ["鐵", "碳", "食鹽"], a: 1, why: "就是木炭，還可以繼續燃燒。", hint: "木炭的「炭」。", at: 1 },
      { q: "竹筷乾餾得到的液體，讓藍色石蕊試紙變紅，因為含有？", opts: ["醋酸", "氫氧化鈉", "食鹽水"], a: 0, why: "液體裡有醋酸，呈酸性。", hint: "藍變紅是酸還是鹼？", at: 1 },
      { q: "「含碳的化合物一定是有機化合物」這句話？", opts: ["對", "錯，例如二氧化碳是無機物"], a: 1, why: "碳的氧化物、碳酸鹽等都屬於無機化合物。", hint: "回想二氧化碳和大理石放在哪一箱。" },
    ],
    win: "會變黑的，多半是有機化合物，因為裡面有碳。",
  });
})(window);
