/** exp-6-4.js｜6-4 浮力（講義 P.66–68）｜提石頭、壓球、阿基米德、影響浮力的因素 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const AIR = 178;
  const SURF = 226; // 液面
  const den = (s) => (s.liq === "salt" ? 1.2 : 1);
  const under = (s) => Math.max(0, Math.min(20, ((s.cy - SURF) / 56) * 20));
  const mark = (s) => { const v = under(s); const k = s.liq; if (v === 0) s.rec.air = true; else if (v >= 7 && v <= 13) s.rec[`${k}h`] = true; else if (v === 20) { s.rec[`${k}f`] = true; if (s.cy > SURF + 90) s.rec.deep = true; } };
  const stoneUp = (s) => Math.max(0, Math.min(1, (s.sy - 214) / 56)); // 還在水裡的比例
  const FAC = {
    items: [
      { name: "排開液體的體積", g: "y", why: "排開越多，浮力越大。" },
      { name: "沒入以後的深度", g: "n", why: "完全沒入以後，放得更深，讀數也不變。" },
      { name: "液體的密度", g: "y", why: "鹽水的密度大，浮力也比較大。" },
      { name: "物體的材質", note: "體積相同、都完全沒入", g: "n", why: "浮力只看排開多少液體，和物體是什麼做的無關。" },
      { name: "排開液體的重量", g: "y", why: "浮力就等於排開液體的重量。" },
    ],
    groups: [["y", "會影響浮力"], ["n", "不會影響"]],
  };
  define({
    show: true,
    id: "g8-2-exp-6-4",
    code: "CH6 · 6-4",
    title: "探究實作｜浮力與阿基米德原理",
    subtitle: "對應講義 P.66–68｜石頭在水裡，為什麼提起來比較輕？",
    state: () => ({ sy: 350, out: false, by: 170, max: false, rel: false, vy: 0, cy: 170, liq: "water", rec: { air: true } }),
    watch: ["lift", "push", "rel", "liq", "cu"],
    steps: [
      {
        name: "提起石頭",
        ask: "石頭離開水面的時候，手感覺會？",
        guess: { opts: ["突然變輕", "慢慢變重", "一樣重"], right: 1, why: "在水裡有浮力幫忙往上托。離開水面，浮力變小，手就要出更大的力。" },
        say: (s) => (s.out ? "完全離開水，浮力是 0，手要出<b>全部的力</b>" : s.sy < 270 ? "一離開水，<b>讀數就變大</b>了" : "把<b>石頭</b>往上拖，看手出多少力"),
        svg: (s) => {
          const u = stoneUp(s);
          const f = Math.round(800 - 300 * u);
          let g = A.defs + A.table(410) + D.line(170, 0, 170, s.sy - 90, "#d9a565", 5) + `<g data-drag="stone">${A.hit(80, s.sy - 110, 180, 130)}<g transform="translate(170 ${D.n1(s.sy)}) scale(1.8)">${A.stone(0, 0)}</g></g>` + `<g pointer-events="none" opacity=".6">${A.water(30, 290, 220, 402)}</g>` + A.glass(30, 290, 180, 404);
          g += A.text(416, 84, "手的拉力", { size: 25, fill: C.soft }) + A.text(416, 132, `${f}`, { size: 46, fill: C.orange }) + A.text(416, 162, "gw", { size: 24 }) + A.text(416, 226, "水的浮力", { size: 25, fill: C.soft }) + A.text(416, 274, `${800 - f}`, { size: 46, fill: C.teal }) + A.text(416, 304, "gw", { size: 24 });
          if (u > 0.05) g += `<g pointer-events="none">${D.arrow(170, s.sy + 10, 170, s.sy - 36 - 24 * u, C.teal, 9)}</g>`;
          return g + A.text(416, 372, "石頭重 800 gw", { size: 23, fill: C.soft });
        },
        hand: () => [174, 320, 0, -180],
        drags: { stone: { start(s, x, y) { s.d0 = s.sy - y; }, move(s, x, y) { s.sy = Math.max(170, Math.min(396, y + s.d0)); if (s.sy <= 214) s.out = true; }, end() {} } },
        tasks: (s) => [["把石頭提出水面", s.out]],
        panel: (s) => H.row(H.btn("提高一點", "lift", -45, { kind: "orange", disabled: s.sy <= 170 }), H.btn("放低一點", "lift", 45, { disabled: s.sy >= 396 })),
      },
      {
        name: "把球壓下去",
        ask: "把球慢慢壓進水裡，手要出的力會？",
        guess: { opts: ["越來越大", "越來越小", "不變"], right: 0, why: "壓進水裡的體積越多，浮力越大，所以越來越難壓。放手後，球會往上衝。" },
        say: (s) => (s.rel ? "球<b>往上衝</b>，因為浮力是<b>向上</b>的" : s.max ? "整顆都進去了！點<b>放手</b>看看" : "把<b>球</b>往下壓"),
        svg: (s) => {
          const k = Math.max(0, Math.min(1, (s.by - 170) / 80));
          let g = A.defs + A.table(410) + A.water(30, 290, 200, 402) + `<g data-drag="ball">${A.hit(90, s.by - 110, 160, 190)}<g transform="translate(170 ${D.n1(s.by)}) scale(1.95)">${A.ball(0, 0)}</g>${s.rel ? "" : K.finger(170, s.by - 52)}</g>` + D.rect(30, 206, 290, 194, "rgba(60,150,200,.28)", { r: 0, extra: 'pointer-events="none"' }) + A.glass(30, 290, 150, 404);
          if (k > 0.05) g += `<g pointer-events="none">${D.arrow(170, s.by + 100, 170, s.by + 100 - 26 - 40 * k, C.teal, 11)}</g>`;
          return g + A.text(416, 100, "手往下壓", { size: 25, fill: C.soft }) + A.text(416, 150, `${s.rel ? 0 : Math.round(k * 60)} gw`, { size: 42, fill: C.orange }) + (s.max && !s.rel ? K.btn("rel", 416, 240, 150, "放手") : s.rel ? A.tag(416, 240, "往上衝", "orange", { size: 30 }) : "") + A.text(416, 340, "沒入越多", { size: 25 }) + A.text(416, 374, "浮力越大", { size: 25, fill: C.teal });
        },
        anim: (s) => s.rel && (Math.abs(s.vy) > 2 || s.by > 172),
        hand: () => [174, 150, 0, 110],
        drags: { ball: { start(s, x, y) { s.d1 = s.by - y; }, move(s, x, y) { if (s.rel) return; s.by = Math.max(170, Math.min(330, y + s.d1)); if (s.by >= 250) s.max = true; }, end() {} } },
        tasks: (s) => [["把球整顆壓進水裡", s.max], ["放手，看球往哪裡跑", s.rel]],
        panel: (s) => H.row(H.btn("往下壓", "push", 40, { kind: "orange", disabled: s.max }), H.btn("放手", "rel", null, { disabled: !s.max || s.rel })),
      },
      {
        name: "量出浮力",
        ask: "銅塊完全放進水裡，讀數會少多少？",
        guess: { opts: ["20 gw", "178 gw", "不會變"], right: 0, why: "銅塊體積 20 立方公分，排開 20 毫升的水，重 20 gw，浮力就是 20 gw。" },
        say: (s) => { const v = under(s); const b = Math.round(v * den(s)); return v === 0 ? "把<b>銅塊</b>慢慢放進量筒" : `減輕 <b>${b}</b> gw ＝ 排開的${s.liq === "salt" ? "鹽水" : "水"} ${Math.round(v)} mL 的重量`; },
        svg: (s) => {
          const v = under(s);
          const w = Math.round(AIR - v * den(s));
          const lv = SURF - v * 1.2;
          let g = A.defs + K.chips("liq", [["water", "水"], ["salt", "食鹽水 1.2"]], s.liq, { water: s.rec.waterf, salt: s.rec.saltf }, 8, { w: 330, h: 46 }) + A.table(414);
          g += A.water(116, 108, lv, 404, s.liq === "salt" ? "#6aa6c9" : "") + D.path("M 108 150 L 116 158 L 116 404 L 224 404 L 224 158 L 232 150", C.line, 4.5, { fill: "url(#baGlass)" });
          for (let i = 0; i <= 7; i += 1) { const y = 398 - i * 34.4; g += D.line(200, y, 222, y, "#fff", 2.5); }
          g += A.text(252, 406 - 5 * 34.4, "50", { size: 21, a: "start" });
          g += D.line(170, 60, 170, s.cy - 56, "#eaf4f9", 3) + `<g data-drag="cu">${A.hit(100, s.cy - 80, 140, 110)}${D.rect(138, s.cy - 56, 64, 56, "#d77f45", { r: 6, s: C.ink, sw: 3.5 })}${A.text(170, s.cy - 18, "銅塊", { size: 24, fill: C.ink })}</g>`;
          g += D.rect(118, 58, 104, 44, C.paper, { r: 10, s: C.ink, sw: 3 }) + A.text(170, 90, `${w} gw`, { size: 26, fill: C.ink });
          return g + A.text(404, 122, "減輕（浮力）", { size: 25, fill: C.soft }) + A.text(404, 170, `${AIR - w} gw`, { size: 42, fill: C.orange }) + A.text(404, 236, "液面上升", { size: 25, fill: C.soft }) + A.text(404, 284, `${Math.round(v)} mL`, { size: 42, fill: C.teal }) + A.text(404, 350, v === 20 ? (s.cy > SURF + 90 ? "放深一點，還是一樣" : "完全沒入") : v > 0 ? "一部分沒入" : "還在空氣中", { size: 24 });
        },
        hand: () => [174, 160, 0, 150],
        drags: { cu: { start(s, x, y) { s.d2 = s.cy - y; }, move(s, x, y) { s.cy = Math.max(170, Math.min(396, y + s.d2)); mark(s); }, end() {} } },
        sub: (s) => H.table(["", "空氣中", "沒入一半", "完全沒入"], [["水", s.rec.air ? 178 : "—", s.rec.waterh ? "約 168" : "—", s.rec.waterf ? 158 : "—"], ["食鹽水", 178, s.rec.salth ? "約 166" : "—", s.rec.saltf ? 154 : "—"]]),
        tasks: (s) => [["在水裡完全沒入", Boolean(s.rec.waterf)], ["放得更深，看讀數", Boolean(s.rec.deep)], ["換成食鹽水再量一次", Boolean(s.rec.saltf)]],
        panel: (s) => H.row(H.btn("水", "liq", "water", { active: s.liq === "water" }), H.btn("食鹽水", "liq", "salt", { active: s.liq === "salt" })) + H.row(H.btn("沒入一半", "cu", SURF + 28), H.btn("完全沒入", "cu", SURF + 60), H.btn("放到更深", "cu", SURF + 140), H.btn("拿出來", "cu", 170)),
      },
      A.sortStep("fac", FAC, { name: "哪些會影響浮力", ask: "這件事會影響浮力的大小嗎？", bin: 250, lh: 44, done: "浮力 ＝ <b>排開的體積 × 液體的密度</b>" }),
    ],
    sorters: { fac: FAC },
    tick(s, dt) {
      if (s.step === 1 && s.rel) { s.vy += (s.by > 170 ? -520 : 520) * dt; s.vy *= 1 - 1.6 * dt; s.by += s.vy * dt; if (Math.abs(s.by - 170) < 3 && Math.abs(s.vy) < 16) { s.by = 170; s.vy = 0; } s.by = Math.max(120, s.by); }
      return false;
    },
    acts: {
      lift(s, v) { s.sy = Math.max(170, Math.min(396, s.sy + Number(v))); if (s.sy <= 214) s.out = true; },
      push(s, v) { s.by = Math.min(330, s.by + Number(v)); if (s.by >= 250) s.max = true; },
      rel(s) { if (s.max) { s.rel = true; s.vy = 0; } },
      liq(s, k) { s.liq = k; mark(s); },
      cu(s, y) { s.cy = Number(y); mark(s); },
    },
    quiz: [
      { q: "一塊鐵在空氣中重 300 gw，完全沒入水中重 260 gw，浮力是？", opts: ["40 gw", "260 gw", "560 gw"], a: 0, why: "減輕的重量就是浮力：300 − 260 = 40。", hint: "少掉的重量去哪裡了？", at: 2 },
      { q: "承上題，鐵塊的體積是？", opts: ["40 cm³", "260 cm³", "300 cm³"], a: 0, why: "排開 40 gw 的水，就是 40 立方公分。", hint: "1 立方公分的水重 1 gw。", at: 2 },
      { q: "人在死海很容易浮起來，是因為？", opts: ["死海的水比較冷", "死海的水密度大", "死海比較深"], a: 1, why: "鹽分多，密度大，浮力就大。", hint: "食鹽水和水，哪一個讓銅塊減輕比較多？", at: 2 },
      { q: "銅塊完全沒入水中以後，再放深一點，浮力會？", opts: ["變大", "變小", "不變"], a: 2, why: "排開的體積沒有變，浮力就不變。", hint: "按「放到更深」，看看讀數。", at: 2 },
    ],
    win: "浮力等於排開液體的重量。",
  });
})(window);
