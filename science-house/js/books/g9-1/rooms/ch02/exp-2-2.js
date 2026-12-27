/**
 * exp-2-2.js｜2-2 探究實作：影響加速度的因素（講義 P.39–40）｜看圖動手版
 * 同樣重、推力不同的比賽 → 同樣推力、輕重不同的比賽
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const LEN = 8;
  const RA = [[10, 40], [20, 40], [40, 40]];
  const RB = [[20, 40], [20, 80]];
  const need = (F, m) => Math.sqrt((2 * LEN * m) / F);
  const X = (F, m, t) => 96 + Math.min(1, ((0.5 * F) / m) * t * t / LEN) * 336;
  const race = (rows, t, y0, gap, big) => {
    let g = A.defs + D.rect(454, y0 - 84, 10, rows.length * gap + 4, "#fff") + A.text(480, y0 - 96, "終點", { size: 23, fill: "#ffd84a" });
    rows.forEach(([F, m], i) => {
      const y = y0 + i * gap;
      const x = X(F, m, t);
      const f = F * 0.9 + 18;
      g += D.line(20, y + 6, 500, y + 6, "rgba(255,255,255,.35)", 4) + D.rect(x - 34, y - 14, 68, 9, "#c98f4e", { r: 4, s: C.ink, sw: 2.5 }) + D.circle(x - 22, y - 1, 6, "#dcebf5") + D.circle(x + 22, y - 1, 6, "#dcebf5") + P.man(x, y - 13, big ? (m > 40 ? 0.96 : 0.68) : 0.62, { col: m > 40 ? "#b07ad8" : "#4fa8d8" });
      g += D.arrow(x - 26 - f, y - 40, x - 24, y - 40, C.orange, F * 0.16 + 5);
      if (t >= need(F, m)) g += A.text(36, y - 30, `${big ? `${m} 公斤` : `推力 ${F}`}：${need(F, m).toFixed(1)} 秒`, { size: 27, a: "start", fill: C.teal });
      else if (t === 0 || big) g += A.text(t ? 130 : x + 34, y - 40 + (big && t ? 70 : 0), big ? `${m} 公斤` : `推力 ${F}`, { size: 25, a: "start", fill: big ? C.paper : C.orange });
    });
    return g;
  };
  const btn = (s, k) => `<g data-act="go">${D.rect(160, 374, 200, 58, s.on ? "#3a4d5a" : C.orange, { r: 18, s: "#fff", sw: 4 })}${A.text(260, 414, s.on ? "比賽中…" : s[k] ? "再比一次" : "開始", { size: 31, fill: s.on ? C.soft : C.ink })}</g>`;
  const rowsOf = (rows, ok) => rows.map(([F, m]) => [`${F}`, `${m}`, ok ? need(F, m).toFixed(1) : "—", ok ? (F / m).toFixed(2) : "—"]);

  define({
    show: true,
    id: "g9-1-exp-2-2",
    code: "CH2 · 2-2",
    title: "探究實作｜影響加速度的因素",
    subtitle: "對應講義 P.39–40｜推力和重量，怎麼影響加速？",
    state: () => ({ t: 0, on: false, a: false, b: false }),
    watch: ["go"],
    steps: [
      {
        name: "推力不同",
        ask: "一樣重，推力越大會怎樣？",
        guess: { opts: ["加速越快", "都一樣快", "加速越慢"], right: 0, why: "推力變 2 倍，加速度也變 2 倍，所以先到終點。" },
        say: (s) => (s.on ? "三個人都是 <b>40 公斤</b>" : s.a ? "推力 <b>2 倍</b>，加速度也 <b>2 倍</b>" : "點<b>開始</b>，看誰先到終點"),
        svg: (s) => race(RA, s.t, 128, 112, false) + btn(s, "a"),
        anim: (s) => s.on,
        hand: () => [310, 414, 0, -10],
        sub: (s) => H.table(["推力（牛頓）", "公斤", "秒數", "加速度"], rowsOf(RA, s.a)),
        tasks: (s) => [["比較三種推力", s.a]],
        panel: (s) => H.btn(s.a ? "再比一次" : "開始", "go", null, { kind: s.a ? "" : "orange", disabled: s.on }),
      },
      {
        name: "輕重不同",
        ask: "推力一樣，誰跑得比較慢？",
        guess: { opts: ["比較重的", "比較輕的", "一樣快"], right: 0, why: "質量變 2 倍，加速度只剩一半。越重越難推動。" },
        say: (s) => (s.on ? "推力都是 <b>20 牛頓</b>" : s.b ? "重 <b>2 倍</b>，加速度只剩<b>一半</b>" : "點<b>開始</b>，看輕的和重的"),
        svg: (s) => race(RB, s.t, 158, 170, true) + btn(s, "b"),
        anim: (s) => s.on,
        hand: () => [310, 414, 0, -10],
        sub: (s) => H.table(["推力（牛頓）", "公斤", "秒數", "加速度"], rowsOf(RB, s.b)),
        tasks: (s) => [["比較輕和重", s.b]],
        panel: (s) => H.btn(s.b ? "再比一次" : "開始", "go", null, { kind: s.b ? "" : "orange", disabled: s.on }),
      },
    ],
    onStep(s) { s.on = false; s.t = 0; },
    tick(s, dt) {
      if (!s.on) return false;
      s.t += dt * 2.2;
      if (s.t < 8.05) return false;
      s.on = false;
      s[s.step === 0 ? "a" : "b"] = true;
      return true;
    },
    acts: { go(s) { if (!s.on) { s.t = 0; s.on = true; } } },
    quiz: [
      { q: "質量一樣，推力變 2 倍，加速度會？", opts: ["變 2 倍", "變一半"], a: 0, why: "加速度和推力成正比。", hint: "回步驟 1，看推力 10 和 20 的加速度。", at: 0 },
      { q: "推力一樣，質量變 2 倍，加速度會？", opts: ["變 2 倍", "變一半"], a: 1, why: "加速度和質量成反比。", hint: "回步驟 2，看表格最右邊。", at: 1 },
      { q: "合起來，牛頓第二運動定律是？", opts: ["力＝質量×加速度", "力＝質量＋加速度"], a: 0, why: "寫成 F＝ma。", hint: "40 公斤 × 0.5 等於多少？" },
    ],
    win: "空的購物車比裝滿的好推，就是這個道理。",
  });
})(window);
