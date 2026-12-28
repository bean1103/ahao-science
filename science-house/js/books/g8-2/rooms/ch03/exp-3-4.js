/** exp-3-4.js｜3-4 酸鹼中和（講義 P.27–28）｜滴定變色、溫度上升、離子結合、蒸發出食鹽 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const temp = (v) => (v <= 10 ? 25 + (6.7 * v * 20) / (10 * (10 + v)) : 25 + 134 / (10 + v));
  const OH = [[330, 368], [400, 368], [470, 368]];
  const ion = (x, y, str, c) => D.circle(x, y, 31, c, { s: C.ink, sw: 3 }) + A.text(x, y + 9, str, { size: 25, fill: C.ink });
  define({
    show: true,
    id: "g8-2-exp-3-4",
    code: "CH3 · 3-4",
    title: "探究實作｜酸鹼中和",
    subtitle: "對應講義 P.27–28｜鹽酸加氫氧化鈉，最後剩下什麼？",
    state: () => ({ v: 0, w: 0, fire: false, dry: 0 }),
    watch: ["drip", "pair", "fire"],
    steps: [
      {
        name: "滴定到變色",
        ask: "鹽酸裡滴氫氧化鈉，溫度會怎麼變？",
        guess: { opts: ["上升", "下降", "不變"], right: 0, why: "酸鹼中和會放熱。溶液從無色變成粉紅色，表示酸剛好用完了。" },
        say: (s) => (s.v === 0 ? "點<b>滴定管開關</b>，滴氫氧化鈉" : s.v < 10 ? `滴了 ${s.v} mL，還是無色，溫度<b>一直上升</b>` : "變成<b>粉紅色</b>！剛好滴了 10 mL"),
        svg: (s) => {
          const pink = s.v >= 10;
          const top = 26 + s.v * 9;
          let g = A.defs + A.table(412) + D.line(40, 20, 40, 412, "#8aa3b0", 9) + D.line(40, 120, 166, 120, "#8aa3b0", 7);
          g += D.rect(160, top, 28, 190 - top, "rgba(150,215,240,.85)", { r: 0 }) + D.path("M 158 14 L 158 192 L 168 206 L 168 236 M 190 14 L 190 192 L 180 206 L 180 236", C.line, 4);
          for (let i = 0; i <= 10; i += 2) g += D.line(178, 26 + i * 9, 190, 26 + i * 9, "#fff", 2) + (i % 10 === 0 ? A.text(212, 34 + i * 9, i, { size: 21 }) : "");
          g += `<g data-act="drip">${A.hit(120, 184, 120, 60)}${D.rect(146, 206, 56, 16, C.orange, { r: 8, s: "#fff", sw: 3 })}</g>`;
          if (s.v && !pink) g += K.drop(174, 262, "#8fdcff", 0.9);
          g += D.path("M 118 350 L 230 350 L 260 396 Q 266 408 250 408 L 98 408 Q 82 408 88 396 Z", "none", 0, { fill: pink ? "#f38ab8" : "rgba(190,228,240,.75)" }) + D.path("M 154 272 L 154 296 L 86 394 Q 78 410 98 410 L 250 410 Q 270 410 262 394 L 194 296 L 194 272", C.line, 4.5) + A.text(174, 392, pink ? "粉紅色" : "無色", { size: 24, fill: C.ink });
          g += A.thermo(330, 60, 250, temp(s.v) - 15, 25) + A.text(330, 372, `${temp(s.v).toFixed(1)}℃`, { size: 28, fill: s.v ? C.orange : "#fff" });
          return g + A.text(440, 88, "氫氧化鈉", { size: 25 }) + A.text(440, 132, `${s.v} mL`, { size: 38, fill: pink ? C.orange : C.teal }) + A.text(440, 240, "錐形瓶裡", { size: 23, fill: C.soft }) + A.text(440, 272, "鹽酸 10 mL", { size: 24 }) + A.text(440, 304, "酚酞 1 滴", { size: 24 });
        },
        hand: () => [174, 214, 0, -12],
        tasks: (s) => [["滴到溶液剛好變色", s.v >= 10]],
        panel: (s) => H.btn("滴 1 mL", "drip", null, { kind: "orange", disabled: s.v >= 10 }) + H.table(["滴入", "溫度", "顏色"], [[`${s.v} mL`, `${temp(s.v).toFixed(1)}℃`, s.v >= 10 ? "粉紅" : "無色"]]),
      },
      {
        name: "離子結合成水",
        ask: "把 OH⁻ 拖給 H⁺，會變成什麼？",
        say: (s) => (s.w === 0 ? "把下面的 <b>OH⁻</b> 拖到燒杯裡的 H⁺ 上" : s.w < 3 ? "變成一個<b>水分子</b>。繼續" : "H⁺ 用完了。Na⁺ 和 Cl⁻ <b>從頭到尾沒變</b>"),
        svg: (s) => {
          let g = A.defs + K.beaker(200, 326, 370, 290, "rgba(150,215,240,.4)", 0.9);
          for (let i = 0; i < 3; i += 1) {
            const x = 76 + i * 122;
            g += i < s.w ? K.mol(x, 126, [["O", 0, 0], ["H", -26, 18], ["H", 26, 18]], 1.15) + A.text(x, 186, "H₂O", { size: 25, fill: C.teal }) : ion(x, 126, "H⁺", "#f4f8fa");
            g += ion(76 + i * 122, 242, "Cl⁻", "#8fe08a");
          }
          for (let i = 0; i < 3; i += 1) g += i < s.w ? ion(140 + i * 100, 294, "Na⁺", "#c9a6ff") : A.item(s, `oh${i}`, OH[i], [60, 60], (x, y) => ion(x, y, "OH⁻", "#ff9f8f"), i !== s.w);
          return g + A.text(120, 378, "氫氧化鈉滴進去：", { size: 25, fill: C.soft }) + (s.w === 3 ? A.text(400, 380, "H⁺ + OH⁻ → H₂O", { size: 27, fill: C.orange }) : "") + (s.w < 3 ? A.text(120, 414, `還有 ${3 - s.w} 個`, { size: 23, fill: C.soft }) : "");
        },
        hand: () => [340, 376, -200, -220],
        drags: Object.fromEntries(OH.map((h, i) => [`oh${i}`, A.drop(`oh${i}`, h, [10, 20, 390, 310], (s) => { s.w = Math.min(3, s.w + 1); })])),
        tasks: (s) => [[`組成水分子（${s.w}/3）`, s.w === 3]],
        panel: (s) => H.btn("加一個 OH⁻", "pair", null, { kind: "orange", disabled: s.w === 3 }),
      },
      {
        name: "蒸乾看看",
        ask: "把中和後的溶液蒸乾，會剩下什麼？",
        guess: { opts: ["什麼都沒有", "白色的食鹽", "黑色的碳"], right: 1, why: "水蒸發後，鈉離子和氯離子結合成白色的氯化鈉，就是食鹽。" },
        say: (s) => (s.dry >= 1 ? "蒸發皿裡留下<b>白色的氯化鈉</b>" : s.fire ? "水<b>慢慢變少</b>了" : "點<b>酒精燈</b>，把水蒸乾"),
        svg: (s) => {
          let g = A.defs + A.table(404) + A.stand(260, 262, 240, 404);
          g += K.dish(260, 206, 220);
          if (s.dry < 1) g += `<ellipse cx="260" cy="${D.n1(214 + s.dry * 24)}" rx="${D.n1(100 - s.dry * 46)}" ry="9" fill="#a9dcf0"/>`;
          g += K.pile(260, 246, 120, "#fff", Math.round(26 * Math.max(0, (s.dry - 0.35) / 0.65)), 6);
          if (s.fire) g += A.steam(260, 190, s.t);
          g += `<g data-act="fire">${A.hit(190, 270, 140, 130)}${A.burner(260, 350, s.fire, s.t)}</g>`;
          return g + (s.dry >= 1 ? A.tag(260, 90, "氯化鈉 NaCl", "orange", { size: 30 }) + D.arrow(260, 114, 260, 196, C.orange, 6) : A.text(260, 60, "氫氧化鈉＋鹽酸", { size: 26, fill: C.soft }));
        },
        anim: (s) => s.fire,
        hand: () => [260, 368, 0, -12],
        tasks: (s) => [["把水蒸乾", s.dry >= 1]],
        panel: (s) => H.btn("點火加熱", "fire", null, { kind: "orange", disabled: s.fire || s.dry >= 1 }),
      },
    ],
    tick(s, dt) {
      if (!s.fire) return false;
      s.dry = Math.min(1, s.dry + dt / 4);
      if (s.dry >= 1) { s.fire = false; return true; }
      return false;
    },
    acts: {
      drip(s) { s.v = Math.min(10, s.v + 1); },
      pair(s) { s.w = Math.min(3, s.w + 1); },
      fire(s) { if (s.dry < 1) s.fire = true; },
    },
    quiz: [
      { q: "酸鹼中和時，真正結合的是哪兩種離子？", opts: ["Na⁺ 和 Cl⁻", "H⁺ 和 OH⁻", "H⁺ 和 Cl⁻"], a: 1, why: "H⁺ 和 OH⁻ 結合成水。", hint: "看步驟 2，誰變成了水分子？", at: 1 },
      { q: "酸鹼中和是哪一種反應？", opts: ["吸熱反應", "放熱反應"], a: 1, why: "溫度計從 25℃ 升到約 32℃。", hint: "溫度計往上還是往下？", at: 0 },
      { q: "鹽酸裡加了酚酞，變成粉紅色表示？", opts: ["酸還很多", "酸剛好用完，開始變鹼性", "水蒸發了"], a: 1, why: "酚酞在酸性時無色，在鹼性時是紅色。", hint: "酚酞遇到什麼會變紅？", at: 0 },
      { q: "鹽酸和氫氧化鈉中和，產生的鹽類是？", opts: ["氯化鈉", "碳酸鈣", "硫酸鈉"], a: 0, why: "Na⁺ 和 Cl⁻ 形成氯化鈉。", hint: "蒸乾後留下的白色粉末。", at: 2 },
    ],
    win: "酸加鹼，變成鹽和水，還會放熱。",
  });
})(window);
