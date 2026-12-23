/**
 * exp-1-3-b.js｜1-3 探究實作 2：質量、體積、密度的關係（講義 P.27–28，課本實驗 1-1）
 * 電子天平＋排水法量 3 塊鋁、3 塊銅，比較 M×V 與 M/V，再畫 M-V 圖
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const B = [
    { n: "鋁塊 1", k: "al", m: 27.0, v: 10 }, { n: "鋁塊 2", k: "al", m: 54.0, v: 20 }, { n: "鋁塊 3", k: "al", m: 81.0, v: 30 },
    { n: "銅塊 1", k: "cu", m: 44.5, v: 5 }, { n: "銅塊 2", k: "cu", m: 89.0, v: 10 }, { n: "銅塊 3", k: "cu", m: 133.5, v: 15 },
  ];
  const COL = { al: "#c9d5dc", cu: "#e08a52" };
  const count = (s, k) => B.filter((b, i) => b.k === k && s.rec[i]).length;

  define({
    id: "g8-1-exp-1-3-b",
    code: "CH1 · 1-3B",
    title: "探究實作｜質量、體積、密度的關係",
    subtitle: "對應講義 P.27–28（課本實驗 1-1）｜量鋁塊與銅塊，找出不變的那個數",
    state: () => ({ cur: -1, rec: {}, lineAl: false, lineCu: false }),
    steps: [
      {
        name: "量質量與體積", kicker: "步驟 1 · 電子天平＋排水法", title: "點每一個金屬塊，量出 M 和 V",
        round: (s) => (s.cur < 0 ? "選一個金屬塊" : B[s.cur].n), premise: "量筒原本有 50 mL 的水",
        svg: (s) => {
          const b = B[s.cur];
          let g = D.rect(36, 170, 190, 84, "#dfe8ee", { r: 14 }) + D.rect(50, 156, 162, 16, "#9fb4c0", { r: 6 }) + D.rect(70, 190, 122, 44, "#12303a") + D.text(131, 221, b ? `${b.m.toFixed(1)} g` : "0.0 g", { size: 22, fill: "#7ee3bd" });
          const Y = (v) => 270 - v * 2.3;
          const lv = 50 + (b ? b.v : 0);
          g += D.rect(333, Y(lv), 84, 270 - Y(lv), "rgba(90,180,230,.5)", { r: 2 }) + D.path("M 330 40 L 330 272 L 420 272 L 420 40", "#cfe6f0", 3);
          for (let v = 10; v <= 90; v += 5) g += D.line(420, Y(v), 420 - (v % 10 ? 12 : 22), Y(v), "#fff", 1.5) + (v % 20 ? "" : D.text(428, Y(v) + 5, v, { a: "start" }));
          if (b) {
            const h = 16 + b.v * 1.6;
            g += D.rect(100, 156 - h, 62, h, COL[b.k], { r: 4, s: "#fff" }) + D.rect(345, 268 - h, 58, h, COL[b.k], { r: 4, s: "#fff" }) + D.line(374, 268 - h, 374, 24, "#ffd84a", 1.5);
            g += D.text(320, Y(lv) + 6, `${lv} mL`, { a: "end", fill: "#ffd84a", size: 18 });
          }
          return g + D.text(131, 284, "質量 M") + D.text(480, 284, "體積 V");
        },
        sub: (s) => H.card("實驗紀錄", "M×V 與 M/V 哪個固定？", H.table(["", "M (g)", "V (mL)", "M×V", "M/V"], B.map((b, i) => (s.rec[i] ? [b.n, b.m.toFixed(1), b.v, Math.round(b.m * b.v), (b.m / b.v).toFixed(1)] : [b.n, "—", "—", "—", "—"])))),
        tasks: (s) => [[`量完 3 個鋁塊（${count(s, "al")}/3）`, count(s, "al") === 3], [`量完 3 個銅塊（${count(s, "cu")}/3）`, count(s, "cu") === 3]],
        panel: (s) => `<div class="tool-btn-grid">${B.map((b, i) => H.btn(b.n, "take", i, { active: s.cur === i })).join("")}</div>` + (s.cur >= 0 ? H.pill(`${B[s.cur].n}：水面從 50 升到 ${50 + B[s.cur].v} mL，體積 ${B[s.cur].v} mL。`) : ""),
      },
      {
        name: "畫 M-V 圖", kicker: "步驟 2 · 把數據畫成圖", title: "把同一種金屬的點連起來",
        round: "質量－體積關係圖", premise: "斜率 ＝ M/V ＝ 密度",
        svg: (s) => D.plot({
          x: 66, y: 34, w: 420, h: 208, xmax: 40, ymax: 150, xt: [0, 10, 20, 30, 40], yt: [0, 50, 100, 150], xl: "體積 V (mL)", yl: "質量 M (g)",
          series: [
            { pts: s.lineAl ? [[0, 0], [38, 102.6]] : [], color: COL.al }, { pts: s.lineCu ? [[0, 0], [16.5, 146.9]] : [], color: COL.cu },
            { pts: B.filter((b) => b.k === "al").map((b) => [b.v, b.m]), color: COL.al, line: false, dots: true }, { pts: B.filter((b) => b.k === "cu").map((b) => [b.v, b.m]), color: COL.cu, line: false, dots: true },
          ],
        }) + D.text(396, 100, "鋁", { size: 18, fill: COL.al }) + D.text(206, 62, "銅", { size: 18, fill: COL.cu }),
        tasks: (s) => [["連出鋁的線", s.lineAl], ["連出銅的線", s.lineCu]],
        panel: (s) => H.row(H.btn("連鋁塊的點", "line", "lineAl", { active: s.lineAl }), H.btn("連銅塊的點", "line", "lineCu", { active: s.lineCu })) +
          (s.lineAl && s.lineCu ? H.pill("兩條都是通過原點的直線，表示同一種物質的質量和體積成正比。銅的線比較陡，密度比較大。", "success") : H.desc("線從原點 (0, 0) 出發：體積是 0，質量也是 0。")),
      },
    ],
    acts: {
      take(s, i) { s.cur = i; s.rec[i] = true; },
      line(s, k) { s[k] = true; },
    },
    quiz: [
      { q: "三個鋁塊大小不同，哪一個數值幾乎不變？", opts: ["M×V", "M/V", "M", "V"], a: 1, why: "M/V 就是密度，鋁大約 2.7 g/cm³。", hint: "看步驟 1 表格的最後兩欄。" },
      { q: "同一種物質，質量和體積的關係是？", opts: ["成正比", "成反比", "沒有關係"], a: 0, why: "圖形是通過原點的直線，所以成正比。", hint: "圖上的線是通過原點的直線還是曲線？" },
      { q: "把一個鋁塊切成一半，密度會？", opts: ["變成一半", "變成兩倍", "不變"], a: 2, why: "質量和體積都變一半，相除的結果不變。密度是物質的特性。", hint: "小鋁塊和大鋁塊的 M/V 一樣嗎？" },
      { q: "量筒裝 10、20、30 mL 的液體，連量筒一起秤是 30、38、46 g。空量筒的質量是？", opts: ["0 g", "10 g", "22 g"], a: 2, why: "每多 10 mL 增加 8 g，所以液體是 0 mL 時，剩下 30 − 8 = 22 g。", hint: "每多 10 mL 會多幾公克？往回推到 0 mL。" },
    ],
    win: "用密度就能分辨外表很像的物質。",
  });
})(window);
