/**
 * exp-1-3-b.js｜1-3 探究實作 2：質量、體積、密度的關係（講義 P.27–28，課本實驗 1-1）｜看圖動手版
 * 把金屬塊放進電子天平上的量筒，一次量到質量和體積 → 比較 M×V 與 M/V，再畫 M-V 圖
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = [
    { n: "鋁塊 1", k: "al", m: 27.0, v: 10 }, { n: "鋁塊 2", k: "al", m: 54.0, v: 20 }, { n: "鋁塊 3", k: "al", m: 81.0, v: 30 },
    { n: "銅塊 1", k: "cu", m: 44.5, v: 5 }, { n: "銅塊 2", k: "cu", m: 89.0, v: 10 }, { n: "銅塊 3", k: "cu", m: 133.5, v: 15 },
  ];
  const COL = { al: "#dfe8ee", cu: "#f0935a" };
  const NAME = { al: "鋁", cu: "銅" };
  const DEN = { al: 2.7, cu: 8.9 };
  const count = (s, k) => B.filter((b, i) => b.k === k && s.rec[i]).length;
  const Y = (v) => 334 - v * 2.9;
  const size = (b) => b.v * 4.2;
  const home = (i) => { const h = size(B[i]); return [300 + (i % 3) * 82, (i < 3 ? 186 : 360) - h / 2]; };
  const block = (b, x, y) => { const h = size(b); return D.rect(x - 33, y - h / 2, 66, h, COL[b.k], { r: 5, s: C.ink, sw: 3 }) + D.rect(x - 26, y - h / 2 + 5, 8, Math.max(4, h - 10), "#fff", { r: 4, extra: 'opacity=".5"' }); };
  const put = (s, i) => { s.cur = i; s.rec[i] = true; };

  // 關係圖：線繞著原點轉
  const P = { x: 66, y: 46, w: 400, h: 312, xmax: 40, ymax: 150 };
  const R = 270;
  const O = [P.x, P.y + P.h];
  const angOf = (d) => Math.atan2((d * P.h) / P.ymax, P.w / P.xmax);
  const goal = (s) => (!s.line.al ? "al" : !s.line.cu ? "cu" : "");

  define({
    show: true,
    id: "g8-1-exp-1-3-b",
    code: "CH1 · 1-3B",
    title: "探究實作｜質量、體積、密度的關係",
    subtitle: "對應講義 P.27–28（課本實驗 1-1）｜量鋁塊與銅塊，找出不變的那個數",
    state: () => ({ cur: -1, rec: {}, line: {}, ang: 0.12 }),
    watch: ["take"],
    steps: [
      {
        name: "量質量與體積",
        ask: "同一種金屬，哪個數不會變？",
        guess: { opts: ["質量 M", "體積 V", "質量 ÷ 體積"], right: 2, why: "鋁塊不管大小，M ÷ V 都是 2.7；銅塊都是 8.9。這就是密度。" },
        say: (s) => { const b = B[s.cur]; return b ? `${b.n}：${b.m} ÷ ${b.v} ＝ <b>${(b.m / b.v).toFixed(1)}</b>` : "把<b>金屬塊</b>一個一個放進量筒"; },
        svg: (s) => {
          const b = B[s.cur];
          const lv = 50 + (b ? b.v : 0);
          let g = A.defs + A.table(418) + A.scale(130, 418, b ? b.m.toFixed(1) : "0.0") + A.text(214, 396, "g", { size: 24, fill: C.ink });
          g += A.water(76, 108, Y(lv), 334) + (b ? block(b, 130, 333 - size(b) / 2) : "") + A.glass(76, 108, 60, 334);
          for (let v = 10; v <= 90; v += 5) g += D.line(182, Y(v), 182 - (v % 10 ? 14 : 28), Y(v), "#fff", v % 10 ? 2 : 3) + (v % 20 || v > 80 ? "" : A.text(192, Y(v) + 7, v, { a: "start", size: 21 }));
          g += D.line(66, Y(50), 118, Y(50), C.teal, 3, 'stroke-dasharray="7 6"') + D.line(58, Y(lv), 84, Y(lv), C.orange, 5) + A.tag(56, Y(lv) - 26, `${lv} mL`, "orange", { size: 23 });
          g += D.rect(256, 188, 252, 10, "url(#baWood)", { r: 5 }) + D.rect(256, 362, 252, 10, "url(#baWood)", { r: 5 });
          B.forEach((x, i) => { const [hx, hy] = home(i); if (s.cur !== i) g += A.item(s, `b${i}`, [hx, hy], [66, size(x)], (px, py) => block(x, px, py), Boolean(s.rec[i])); if (s.rec[i]) g += A.text(hx, (i < 3 ? 224 : 398), "✓", { size: 24, fill: C.teal }); });
          return g + A.text(264, 40, "鋁", { size: 28, fill: COL.al }) + A.text(264, 262, "銅", { size: 28, fill: COL.cu });
        },
        hand: () => [home(1)[0], home(1)[1] + 10, -190, -60],
        drags: Object.fromEntries(B.map((_, i) => [`b${i}`, A.drop(`b${i}`, home(i), [0, 0, 236, 420], (s) => put(s, i))])),
        sub: (s) => H.table(["", "M (g)", "V (mL)", "M×V", "M÷V"], B.map((b, i) => (s.rec[i] ? [b.n, b.m.toFixed(1), b.v, Math.round(b.m * b.v), (b.m / b.v).toFixed(1)] : [b.n, "—", "—", "—", "—"]))),
        tasks: (s) => [[`量完 3 個鋁塊（${count(s, "al")}/3）`, count(s, "al") === 3], [`量完 3 個銅塊（${count(s, "cu")}/3）`, count(s, "cu") === 3]],
        panel: (s) => `<div class="kit-three">${B.map((b, i) => H.btn(`${s.rec[i] ? "✓ " : ""}${b.n}`, "take", i, { active: s.cur === i })).join("")}</div>`,
      },
      {
        name: "畫 M-V 圖",
        ask: "鋁和銅，誰的線比較陡？",
        guess: { opts: ["鋁", "銅", "一樣陡"], right: 1, why: "同樣體積，銅比較重，所以密度大、線比較陡。" },
        say: (s) => (goal(s) ? `拖橘色圓點，讓線穿過<b>${NAME[goal(s)]}</b>的三個點` : "兩條都是<b>通過原點的直線</b>，M 和 V 成正比"),
        svg: (s) => {
          const g0 = goal(s);
          let g = A.defs + A.chart(Object.assign({ xt: [0, 10, 20, 30, 40], yt: [0, 50, 100, 150], xl: "體積 V (mL)", yl: "質量 M (g)", series: ["al", "cu"].map((k) => ({ pts: B.filter((b) => b.k === k).map((b) => [b.v, b.m]), color: COL[k], line: false, dots: true })) }, P));
          ["al", "cu"].forEach((k) => { if (s.line[k]) { const a = angOf(DEN[k]); const r = k === "al" ? 380 : 340; g += D.line(O[0], O[1], O[0] + Math.cos(a) * r, O[1] - Math.sin(a) * r, COL[k], 5) + A.text(O[0] + Math.cos(a) * r + (k === "al" ? 6 : 34), O[1] - Math.sin(a) * r + (k === "al" ? -16 : 10), NAME[k], { size: 28, fill: COL[k] }); } });
          if (g0) {
            const [hx, hy] = [O[0] + Math.cos(s.ang) * R, O[1] - Math.sin(s.ang) * R];
            g += D.line(O[0], O[1], hx, hy, C.orange, 5) + `<g data-drag="line">${A.hit(hx - 44, hy - 44, 88, 88)}${D.circle(hx, hy, 19, C.orange, { s: "#fff", sw: 5 })}</g>`;
          }
          return g;
        },
        hand: (s) => [O[0] + Math.cos(s.ang) * R, O[1] - Math.sin(s.ang) * R + 8, -14, -100],
        drags: {
          line: {
            move(s, x, y) { s.ang = Math.max(0.02, Math.min(1.5, Math.atan2(O[1] - y, Math.max(1, x - O[0])))); },
            end(s) { const k = goal(s); if (k && Math.abs(s.ang - angOf(DEN[k])) < 0.055) { s.line[k] = true; s.ang = 0.12; } },
          },
        },
        tasks: (s) => [["畫出鋁的線", Boolean(s.line.al)], ["畫出銅的線", Boolean(s.line.cu)]],
        panel: (s) => H.row(H.btn("連鋁塊的點", "line", "al", { active: Boolean(s.line.al) }), H.btn("連銅塊的點", "line", "cu", { active: Boolean(s.line.cu) })),
      },
    ],
    acts: {
      take: put,
      line(s, k) { s.line[k] = true; s.ang = 0.12; },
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
