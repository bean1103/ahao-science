/**
 * exp-5-2-a.js｜5-2 探究實作：影響物質溫度上升的因素（講義 P.7–9，課本實驗 5-1）
 * 同一個熱源加熱 100 g 水、200 g 水、100 g 甘油
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  // 100 g 水每分鐘吸熱 1000 卡（依講義 P.9 數據）；甘油比熱約 0.58
  const M = {
    w1: { n: "水 100 g", m: 100, c: 1, col: "#5bb8f0", lv: 0.36 },
    w2: { n: "水 200 g", m: 200, c: 1, col: "#7ee3bd", lv: 0.68 },
    gl: { n: "甘油 100 g", m: 100, c: 0.58, col: "#ffb03a", lv: 0.3 },
  };
  const rate = (k) => 1000 / (M[k].m * M[k].c);
  const T = (k, t) => 20 + rate(k) * t;

  define({
    id: "g8-1-exp-5-2-a",
    code: "CH5 · 5-2A",
    title: "探究實作｜影響溫度上升的因素",
    subtitle: "對應講義 P.7–9（課本實驗 5-1）｜同樣的火，水多水少、水和甘油誰熱得快？",
    state: () => ({ k: "w1", min: 0, on: false, done: {}, look: 4, cmp: {} }),
    steps: [
      {
        name: "加熱並記錄", kicker: "步驟 1 · 用相同的酒精燈各加熱 4 分鐘", title: "每分鐘讀一次溫度",
        round: (s) => M[s.k].n, premise: (s) => `${s.min.toFixed(1)} 分鐘　${T(s.k, s.min).toFixed(0)}℃`,
        svg: (s) => {
          const m = M[s.k];
          let g = D.line(110, 196, 290, 196, "#9fb4c0", 6) + D.line(124, 198, 108, 288, "#9fb4c0", 5) + D.line(276, 198, 292, 288, "#9fb4c0", 5) + D.beaker(140, 60, 120, 132, m.lv, s.k === "gl" ? "rgba(255,200,110,.55)" : "rgba(90,180,230,.55)") + D.thermo(200, 24, 142, (T(s.k, s.min) - 0) / 100) + D.burner(200, 246, s.on, s.t);
          if (s.on) g += [0, 1, 2].map((i) => D.circle(170 + i * 26, 182 - ((s.t * 36 + i * 30) % (120 * m.lv)), 4, "none", { s: "#fff", sw: 1.5 })).join("");
          g += D.rect(330, 60, 160, 90, "#12303a", { r: 10, s: "#7ee3bd" }) + D.text(410, 92, `${T(s.k, s.min).toFixed(0)}℃`, { size: 28, fill: "#7ee3bd" }) + D.text(410, 128, `${s.min.toFixed(1)} 分鐘`, { size: 20 });
          return g + D.text(410, 190, m.n, { size: 20, fill: m.col });
        },
        anim: (s) => s.on,
        sub: (s) => H.card("溫度紀錄 (℃)", "起始都是 20℃（模擬值）", H.table(["分鐘", 0, 1, 2, 3, 4], Object.keys(M).map((k) => [M[k].n].concat([0, 1, 2, 3, 4].map((t) => (s.done[k] || (k === s.k && s.min >= t && s.min > 0) ? T(k, t).toFixed(0) : "—")))))),
        tasks: (s) => Object.keys(M).map((k) => [`加熱${M[k].n}`, Boolean(s.done[k])]),
        panel: (s) => `<div class="kit-three">${Object.keys(M).map((k) => H.btn(M[k].n, "sel", k, { active: s.k === k, disabled: s.on })).join("")}</div>` + H.btn(s.on ? "加熱中…（1 秒＝ 1 分鐘）" : s.done[s.k] ? "再加熱一次" : "🔥 開始加熱", "fire", null, { kind: "orange", disabled: s.on }) + H.desc("三次實驗只能改變一個條件，火力都要一樣。"),
      },
      {
        name: "看圖比較", kicker: "步驟 2 · 上升溫度與加熱時間", title: "移動時間，讀出三條線的差別",
        round: "溫度－時間關係圖", premise: (s) => `加熱 ${s.look} 分鐘`,
        svg: (s) => D.plot({ x: 60, y: 34, w: 330, h: 208, xmax: 4, ymin: 0, ymax: 100, xt: [0, 1, 2, 3, 4], yt: [0, 20, 40, 60, 80, 100], xl: "加熱時間 (分鐘)", yl: "溫度 (℃)", series: Object.keys(M).map((k) => ({ pts: [0, 1, 2, 3, 4].map((t) => [t, T(k, t)]), color: M[k].col, dots: true })).concat([{ pts: [[s.look, 0], [s.look, 100]], color: "#fff", dash: true }]) }) + Object.keys(M).map((k) => D.text(400, 242 - T(k, 4) * 2.08 + 5, M[k].n, { a: "start", fill: M[k].col, size: 16 })).join(""),
        sub: (s) => H.card(`加熱 ${s.look} 分鐘後`, "", H.table(["", "上升溫度", "吸收熱量"], Object.keys(M).map((k) => [M[k].n, `${(rate(k) * s.look).toFixed(0)}℃`, `${1000 * s.look} 卡`]))),
        tasks: (s) => [["比較水量：判斷正確", s.cmp.a === "1"], ["比較種類：判斷正確", s.cmp.b === "g"]],
        panel: (s) => H.slider(s, "look", "加熱時間", 1, 4, 1, " 分鐘") + `<div class="kit-q-title">水量變 2 倍，上升的溫度變成？</div>` + H.row(H.btn("一半", "cmp", "a|1", { active: s.cmp.a === "1" }), H.btn("2 倍", "cmp", "a|2", { active: s.cmp.a === "2" })) + `<div class="kit-q-title">同樣 100 g，誰上升比較多？</div>` + H.row(H.btn("水", "cmp", "b|w", { active: s.cmp.b === "w" }), H.btn("甘油", "cmp", "b|g", { active: s.cmp.b === "g" })) + (s.cmp.a === "1" && s.cmp.b === "g" ? H.pill("加熱時間相同，表示吸收的熱量相同。水越多升溫越少；同樣質量，甘油比水容易升溫。", "success") : s.cmp.a || s.cmp.b ? H.pill("對照上方的表格再確認一次。") : ""),
      },
    ],
    tick(s, dt) {
      if (!s.on) return false;
      const b = Math.floor(s.min);
      s.min += dt;
      if (s.min >= 4) { s.min = 4; s.on = false; s.done[s.k] = true; return true; }
      return Math.floor(s.min) !== b;
    },
    acts: {
      sel(s, k) { s.k = k; s.min = 0; }, fire(s) { s.min = 0; s.on = true; },
      cmp(s, v) { const [k, x] = v.split("|"); s.cmp[k] = x; },
    },
    quiz: [
      { q: "同一杯水，加熱時間越久，上升的溫度？", opts: ["越多，兩者成正比", "越少，兩者成反比", "固定不變"], a: 0, why: "每多 1 分鐘，100 g 水多上升 10℃。", hint: "看紀錄表，每分鐘增加的度數一樣嗎？" },
      { q: "要讓 100 g 和 200 g 的水都上升 20℃，哪一杯加熱比較久？", opts: ["100 g", "200 g", "一樣久"], a: 1, why: "上升溫度相同時，加熱時間和水量成正比。", hint: "看圖：到達 40℃ 分別花了幾分鐘？" },
      { q: "鴛鴦鍋兩邊一樣多，油湯通常比清湯先熱，是因為？", opts: ["油比較重", "不同物質吸收同樣的熱，上升的溫度不同", "火只加熱油"], a: 1, why: "就像甘油比水容易升溫。", hint: "比較 100 g 水和 100 g 甘油。" },
      { q: "50 g 的水從 20℃ 加熱到 60℃，吸收多少熱量？", opts: ["200 卡", "2000 卡", "3000 卡"], a: 1, why: "H = 50 × 1 × (60 − 20) = 2000 卡。", hint: "熱量 = 水量 × 溫度變化。" },
    ],
    win: "1 g 的水上升 1℃，需要 1 卡的熱量。",
  });
})(window);
