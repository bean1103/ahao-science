/**
 * exp-1-2.js｜1-2 探究實作 1～3：測量與估計（講義 P.20–21）｜看圖動手版
 * 眼睛看到的不一定準 → 拖鐵釘對齊 0，用 A 尺和 B 尺讀釘尖 → 準確值＋一位估計值
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const NAIL = 6.34;
  const K = 44; // 1 公分 = 44
  const X0 = 40;
  const ZM = { A: 430, B: 150 }; // 放大圖裡 1 公分的寬度
  const READ = {
    A: { main: [["6.2", 6.2], ["6.3", 6.3], ["6.4", 6.4]], est: [["0.04", 4], ["0.4", 40], ["0.08", 8]], ok: [6.3, 4], out: "6.34", why: "最小刻度 0.1，估計到下一位" },
    B: { main: [["5", 5], ["6", 6], ["7", 7]], est: [["0.03", 3], ["0.3", 30], ["0.8", 80]], ok: [6, 30], out: "6.3", why: "最小刻度 1，估計到下一位" },
  };

  /** 尺：k 是 1 公分的寬度，畫 from~to 公分 */
  function ruler(x, y, k, fine, from, to, h) {
    let g = "";
    for (let i = Math.ceil(from * (fine ? 10 : 1)); i <= to * (fine ? 10 : 1); i += 1) {
      const c = fine ? i / 10 : i;
      const big = Number.isInteger(c);
      g += D.line(x + c * k, y, x + c * k, y + h * (big ? 1 : Number.isInteger(c * 2) ? 0.75 : 0.5), "#4a3410", big ? 3 : k > 100 ? 2.5 : 1.2);
      if (big) g += A.text(x + c * k, y + h + 26, c, { size: 26, fill: "#4a3410" });
    }
    return g;
  }
  const nail = (x, y, k, w) => D.rect(x, y - 15 * w, 7, 30 * w, "url(#baSteel)", { r: 2, s: C.ink, sw: 1.5 }) + D.path(`M ${x + 7} ${y - 6 * w} L ${x + NAIL * k - 26 * w} ${y - 6 * w} L ${x + NAIL * k} ${y} L ${x + NAIL * k - 26 * w} ${y + 6 * w} L ${x + 7} ${y + 6 * w} Z`, C.ink, 1.5, { fill: "#c9d5dc" });

  function nailBench(s) {
    const r = s.ruler;
    const x = X0 + s.shift * K;
    let g = A.defs + D.rect(X0 - 24, 72, 10 * K + 48, 66, "#f7e3a6", { r: 8, s: "#b8923e" }) + ruler(X0, 74, K, r === "A", 0, 10, 26);
    g += `<g data-drag="nail">${A.hit(x - 30, 10, NAIL * K + 60, 62)}${nail(x, 48, K, 1)}</g>`;
    if (s.shift !== 0) return g + D.line(X0, 20, X0, 150, C.orange, 4, 'stroke-dasharray="8 7"') + A.tag(76, 178, "對齊 0", "orange", { size: 24 }) + A.text(260, 300, "先把鐵釘往左拖", { size: 30, fill: C.soft });
    // 放大圖：以釘尖為中心
    const z = ZM[r];
    const zx = 260 - NAIL * z;
    const tip = X0 + NAIL * K;
    g += D.rect(tip - 15, 30, 30, 76, "none", { r: 6, s: C.orange, sw: 3 }) + D.line(tip - 15, 106, 20, 182, C.orange, 2.5) + D.line(tip + 15, 106, 500, 182, C.orange, 2.5);
    g += `<clipPath id="ln12"><rect x="16" y="182" width="488" height="244" rx="18"/></clipPath><g clip-path="url(#ln12)">${D.rect(16, 182, 488, 244, "#234c5c", { r: 0 })}${D.rect(16, 298, 488, 130, "#f7e3a6", { r: 0 })}${ruler(zx, 298, z, r === "A", NAIL - 260 / z, NAIL + 260 / z, 62)}${nail(zx, 262, z, 2.6)}</g>` + D.rect(16, 182, 488, 244, "none", { r: 18, s: C.orange, sw: 4 });
    return g + D.line(260, 262, 260, 352, C.orange, 4, 'stroke-dasharray="8 7"') + (s.rec[r] ? A.tag(400, 218, `${s.rec[r]} 公分`, "teal", { size: 27 }) : A.tag(82, 212, "放大", null, { size: 22 }));
  }

  define({
    show: true,
    id: "g8-1-exp-1-2",
    code: "CH1 · 1-2",
    title: "探究實作｜測量與估計（A 尺與 B 尺）",
    subtitle: "對應講義 P.20–21｜測量值 ＝ 準確值 ＋ 一位估計值 ＋ 單位",
    state: () => ({ meas: false, shift: 1, ruler: "A", main: { A: "", B: "" }, est: { A: "", B: "" }, rec: {}, tip: "" }),
    watch: ["measure"],
    steps: [
      {
        name: "超級比一比",
        ask: "哪一條橫線比較長？",
        guess: { opts: ["甲比較長", "乙比較長", "一樣長"], right: 2, why: "都是 5.0 公分。眼睛會被箭頭騙，所以要用工具測量。" },
        say: (s) => (s.meas ? "尺量出來，兩條都是 <b>5.0 公分</b>" : "把<b>尺</b>拖到線上量量看"),
        svg: (s) => {
          const wing = (x, y, d) => D.path(`M ${x + d * 34} ${y - 26} L ${x} ${y} L ${x + d * 34} ${y + 26}`, C.paper, 7);
          let g = A.defs + A.text(48, 88, "甲", { size: 34 }) + A.text(48, 238, "乙", { size: 34 }) + D.line(130, 76, 390, 76, C.orange, 8) + D.line(130, 226, 390, 226, C.orange, 8) + wing(130, 76, 1) + wing(390, 76, -1) + wing(130, 226, -1) + wing(390, 226, 1);
          const rul = (x, y) => { let r = D.rect(x - 152, y - 34, 304, 68, "#f7e3a6", { r: 8, s: "#b8923e", sw: 3 }); for (let i = 0; i <= 5; i += 1) r += D.line(x - 130 + i * 52, y - 32, x - 130 + i * 52, y - 8, "#4a3410", 3) + A.text(x - 130 + i * 52, y + 20, i, { size: 24, fill: "#4a3410" }); return r; };
          if (s.meas) g += D.line(130, 30, 130, 330, C.teal, 4, 'stroke-dasharray="9 8"') + D.line(390, 30, 390, 330, C.teal, 4, 'stroke-dasharray="9 8"') + rul(260, 150) + A.tag(260, 350, "都是 5.0 公分", "teal", { size: 30 });
          else g += A.item(s, "ruler", [260, 370], [304, 68], rul);
          return g;
        },
        hand: () => [330, 380, 0, -200],
        drags: { ruler: A.drop("ruler", [260, 370], [80, 10, 360, 290], (s) => { s.meas = true; }) },
        tasks: (s) => [["用尺量一次", s.meas]],
        panel: (s) => H.btn("用尺量量看", "measure", null, { kind: "orange", disabled: s.meas }),
      },
      {
        name: "量鐵釘",
        ask: (s) => (s.shift !== 0 ? "把釘頭對齊刻度 0" : "釘尖指在幾公分？"),
        say: (s) => (s.shift !== 0 ? "左右拖<b>鐵釘</b>，讓左邊的釘頭對齊 0" : s.rec[s.ruler] ? `${s.ruler} 尺讀到 <b>${s.rec[s.ruler]} 公分</b>，${READ[s.ruler].why}` : s.tip || "看放大圖，釘尖<b>超過了</b>哪一條線？"),
        svg: nailBench,
        hand: (s) => (s.shift ? [X0 + s.shift * K + 60, 54, -44, 0] : [600, 600, 0, 0]),
        drags: { nail: { start(s, x) { s.gx = x - s.shift * K; }, move(s, x) { s.shift = Math.max(0, Math.min(2, Math.round((x - s.gx) / K * 10) / 10)); if (s.shift < 0.15) s.shift = 0; } } },
        sub: (s) => H.table(["", "A 尺（最小 0.1）", "B 尺（最小 1）"], [["鐵釘長度", s.rec.A ? `${s.rec.A} 公分` : "—", s.rec.B ? `${s.rec.B} 公分` : "—"]]),
        tasks: (s) => [["用 A 尺量出長度", Boolean(s.rec.A)], ["用 B 尺量出長度", Boolean(s.rec.B)]],
        panel: (s) => {
          const r = s.ruler;
          const q = READ[r];
          const row = (key, list) => `<div class="kit-three">${list.map(([t, v]) => H.btn(t, "read", `${key}|${v}`, { active: s[key][r] === v })).join("")}</div>`;
          return H.pick(s, "ruler", [["A", `${s.rec.A ? "✓ " : ""}A 尺`], ["B", `${s.rec.B ? "✓ " : ""}B 尺`]]) + (s.shift !== 0 ? H.btn("對齊 0", "zero", null, { kind: "orange" }) : `<div class="kit-q-title">準確值：超過哪條線？</div>${row("main", q.main)}<div class="kit-q-title">估計值：再多一點點</div>${row("est", q.est)}`);
        },
      },
    ],
    onInput(s) { s.tip = ""; },
    acts: {
      measure(s) { s.meas = true; },
      zero(s) { s.shift = 0; },
      read(s, v) {
        const [key, n] = v.split("|");
        const r = s.ruler;
        const q = READ[r];
        s[key][r] = Number(n);
        const [m, e] = [s.main[r], s.est[r]];
        s.tip = m !== "" && m !== q.ok[0] ? "<b>準確值</b>不對，看釘尖左邊最近的那條線" : e !== "" && e !== q.ok[1] ? "<b>估計值</b>不對，把一小格想成 10 等分" : m === "" ? "再選<b>準確值</b>" : "接著選<b>估計值</b>";
        if (m === q.ok[0] && e === q.ok[1]) { s.rec[r] = q.out; s.tip = ""; }
      },
    },
    quiz: [
      { q: "A 尺的最小刻度是？", opts: ["1 公尺", "1 公分", "0.1 公分"], a: 2, why: "A 尺每 1 公分再分成 10 小格，一格 0.1 公分。", hint: "數數看 1 公分裡有幾小格。" },
      { q: "哪一把尺量得比較準確？為什麼？", opts: ["A 尺，因為最小刻度比較小", "B 尺，因為刻度少比較好讀", "一樣準，因為量的是同一根鐵釘"], a: 0, why: "最小刻度越小，測量值越準確。", hint: "比較兩把尺記錄到小數點後第幾位。" },
      { q: "用 A 尺量到 6.34 公分，估計值是哪一位？", opts: ["6", "0.3", "0.04"], a: 2, why: "6.3 是準確值，最後一位 0.04 是估計出來的。", hint: "哪一個數字是尺上沒有刻度、用猜的？" },
    ],
    win: "測量結果記得寫上單位！",
  });
})(window);
