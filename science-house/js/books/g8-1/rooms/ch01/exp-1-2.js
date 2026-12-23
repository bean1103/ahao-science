/**
 * exp-1-2.js｜1-2 探究實作 1～3：測量與估計（講義 P.20–21）
 * 眼見不一定為憑 → A 尺（0.1 公分）與 B 尺（1 公分）量鐵釘 → 準確值＋一位估計值
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const NAIL = 6.34;
  const K = 44;

  function ruler(x, y, fine) {
    let g = D.rect(x - 14, y, 10 * K + 28, 62, "#f7e3a6", { r: 5, s: "#b8923e" });
    const n = fine ? 100 : 10;
    for (let i = 0; i <= n; i += 1) {
      const c = fine ? i / 10 : i;
      const h = Number.isInteger(c) ? 24 : Number.isInteger(c * 2) ? 17 : 11;
      g += D.line(x + c * K, y, x + c * K, y + h, "#4a3410", Number.isInteger(c) ? 1.8 : 0.9);
      if (Number.isInteger(c)) g += D.text(x + c * K, y + 44, c, { size: 16, fill: "#4a3410" });
    }
    return g;
  }
  const nail = (x, y) => D.rect(x, y - 13, 5, 26, "#aebdc7", { r: 1 }) + D.path(`M ${x + 4} ${y - 5} L ${x + NAIL * K - 16} ${y - 5} L ${x + NAIL * K} ${y} L ${x + NAIL * K - 16} ${y + 5} L ${x + 4} ${y + 5} Z`, "#7e909b", 1, { fill: "#c9d5dc" });

  function nailBench(s) {
    const x0 = 40;
    const x = x0 + s.shift * K;
    const fine = s.ruler === "A";
    const scene = nail(x, 34) + ruler(x0, 52, fine);
    const tip = x + NAIL * K;
    let g = scene + D.rect(tip - 14, 20, 28, 62, "none", { r: 4, s: "#ff8a5c", sw: 2 });
    g += `<clipPath id="lens12"><rect x="150" y="136" width="220" height="150" rx="14"/></clipPath>`;
    g += `<g clip-path="url(#lens12)">${D.rect(150, 136, 220, 150, "#0f2430")}<g transform="translate(${D.n1(260 - tip * 4)} ${-24}) scale(4)"><g transform="translate(0 20)">${scene.replace(/font-size="16"/g, 'font-size="9"')}</g></g></g>`;
    g += D.rect(150, 136, 220, 150, "none", { r: 14, s: "#ff8a5c", sw: 3 }) + D.text(84, 214, "釘尖放大", { fill: "#ffb494", size: 16 });
    return g;
  }
  const reading = (s) => (s.ruler === "A" ? s.main + s.est * 0.01 : Math.floor(s.main) + s.est * 0.1);

  define({
    id: "g8-1-exp-1-2",
    code: "CH1 · 1-2",
    title: "探究實作｜測量與估計（A 尺與 B 尺）",
    subtitle: "對應講義 P.20–21｜測量值 ＝ 準確值 ＋ 一位估計值 ＋ 單位",
    state: () => ({ show: false, guess: "", shift: 0.6, ruler: "A", main: 5, est: 0, rec: {}, tip: "" }),
    steps: [
      {
        name: "超級比一比", kicker: "步驟 1 · 眼睛看到的準嗎？", title: "甲、乙兩條線段一樣長嗎？",
        round: "目測比長短", premise: (s) => (s.show ? "尺量結果：都是 5.0 公分" : "先用眼睛看"),
        svg: (s) => {
          const wing = (x, y, d) => D.path(`M ${x + d * 26} ${y - 20} L ${x} ${y} L ${x + d * 26} ${y + 20}`, "#ffd84a", 4);
          let g = D.text(70, 96, "甲", { size: 20 }) + D.line(150, 90, 370, 90, "#ffd84a", 5) + wing(150, 90, 1) + wing(370, 90, -1);
          g += D.text(70, 206, "乙", { size: 20 }) + D.line(150, 200, 370, 200, "#ffd84a", 5) + wing(150, 200, -1) + wing(370, 200, 1);
          if (s.show) {
            g += D.line(150, 60, 150, 240, "#7ee3bd", 2, 'stroke-dasharray="6 5"') + D.line(370, 60, 370, 240, "#7ee3bd", 2, 'stroke-dasharray="6 5"');
            g += D.text(260, 130, "5.0 公分", { fill: "#7ee3bd", size: 18 }) + D.text(260, 178, "5.0 公分", { fill: "#7ee3bd", size: 18 });
          }
          return g;
        },
        tasks: (s) => [["先用眼睛猜", s.guess !== ""], ["再用尺量一次", s.show]],
        panel: (s) => H.pick(s, "guess", [["甲", "甲比較長"], ["乙", "乙比較長"], ["同", "一樣長"]]) + H.btn("📏 用尺量量看", "measure", null, { kind: "orange", disabled: s.guess === "" }) +
          (s.show ? H.pill(s.guess === "同" ? "猜對了！中間的線段一樣長，只是箭頭方向不同。" : "其實一樣長！眼睛會被箭頭騙，所以要用工具測量。", "success") : ""),
      },
      {
        name: "量鐵釘", kicker: "步驟 2 · 用兩把尺量同一根鐵釘", title: "釘頭對齊 0，再讀釘尖的刻度",
        round: (s) => `${s.ruler} 尺`, premise: (s) => `最小刻度 ${s.ruler === "A" ? "0.1" : "1"} 公分`, svg: nailBench,
        sub: (s) => H.card("測量紀錄", "準確值＋一位估計值", H.table(["", "A 尺", "B 尺"], [["鐵釘長度", s.rec.A ? `${s.rec.A} 公分` : "—", s.rec.B ? `${s.rec.B} 公分` : "—"]])),
        tasks: (s) => [["用 A 尺量出長度", Boolean(s.rec.A)], ["用 B 尺量出長度", Boolean(s.rec.B)]],
        panel: (s) => H.pick(s, "ruler", [["A", "A 尺"], ["B", "B 尺"]]) +
          H.slider(s, "shift", "移動鐵釘（釘頭對齊 0）", 0, 1, 0.1, " 公分") +
          (s.ruler === "A" ? H.slider(s, "main", "準確值（讀到最小刻度）", 5, 8, 0.1, " 公分") : H.slider(s, "main", "準確值（讀到最小刻度）", 5, 8, 1, " 公分")) +
          H.slider(s, "est", "估計值（最小刻度的十分之幾）", 0, 9, 1, "") +
          H.pill(`你的讀數：${reading(s).toFixed(s.ruler === "A" ? 2 : 1)} 公分`) + H.btn("記錄讀數", "rec", null, { kind: "teal" }) + (s.tip ? H.pill(s.tip, s.ok ? "success" : "warn") : ""),
      },
    ],
    onInput(s, k) {
      s.main = Math.round(s.main * 10) / 10;
      if (k === "ruler") { s.main = 5; s.est = 0; }
      s.tip = "";
    },
    acts: {
      measure(s) { s.show = true; },
      rec(s) {
        const r = reading(s);
        s.ok = false;
        if (s.shift !== 0) { s.tip = "釘頭還沒有對齊刻度 0，先移動鐵釘。"; return; }
        const good = s.ruler === "A" ? s.main === 6.3 && s.est >= 2 && s.est <= 6 : s.main === 6 && s.est >= 2 && s.est <= 5;
        if (!good) { s.tip = (s.ruler === "A" ? s.main !== 6.3 : s.main !== 6) ? "準確值不對：看放大圖，釘尖已經超過哪一條刻度線？" : "估計值差太多：把一小格想成 10 等分，釘尖大約在第幾等分？"; return; }
        s.ok = true;
        s.rec[s.ruler] = r.toFixed(s.ruler === "A" ? 2 : 1);
        s.tip = "記錄完成！估計值每個人會差一點點，這是正常的。";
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
