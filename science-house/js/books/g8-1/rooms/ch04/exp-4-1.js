/**
 * exp-4-1.js｜4-1 探究實作：光的直線前進與針孔成像（講義 P.23–25）
 * 雷射光＋牛奶水 → 三色 LED 針孔成像：物距、像距、孔的大小
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const LED = [["紅", "#ff5a4f", 0, -1], ["綠", "#4fd07a", -0.8, 0.6], ["藍", "#5a9bff", 0.8, 0.6]];

  define({
    id: "g8-1-exp-4-1",
    code: "CH4 · 4-1",
    title: "探究實作｜光的直線前進與針孔成像",
    subtitle: "對應講義 P.23–25（課本探討活動 4-1）｜小孔後面的像，為什麼會顛倒？",
    state: () => ({ laser: false, milk: 0, seenDry: false, u: 20, v: 10, hole: 1, m: {} }),
    steps: [
      {
        name: "看見光的路", kicker: "步驟 1 · 雷射光通過水", title: "加幾滴牛奶，光線變明顯了嗎？",
        round: "水槽側面圖", premise: "雷射光不可以照眼睛",
        svg: (s) => {
          const k = s.milk / 3;
          let g = D.rect(140, 70, 240, 170, `rgba(${Math.round(110 + 110 * k)},${Math.round(185 + 40 * k)},225,${D.n1(0.35 + 0.15 * k)})`, { r: 4, s: "#cfe6f0", sw: 4 }) + D.rect(20, 136, 78, 28, "#3c3c4a", { r: 6 }) + D.text(58, 186, "雷射筆") + D.rect(470, 50, 12, 200, "#dfe8ee", { r: 2 }) + D.text(476, 274, "牆");
          if (s.laser) {
            g += D.circle(470, 150, 7, "#ff4a4a") + D.line(98, 150, 140, 150, "rgba(255,74,74,.12)", 3) + D.line(380, 150, 470, 150, "rgba(255,74,74,.12)", 3) + D.line(142, 150, 378, 150, `rgba(255,74,74,${D.n1(0.1 + 0.9 * k)})`, 5);
          }
          return g + D.text(260, 40, !s.laser ? "先打開雷射筆" : s.milk === 0 ? "只看到牆上的紅點，看不到光的路" : "看得到一條筆直的光！", { size: 18, fill: s.laser && s.milk ? "#7ee3bd" : "#ffd84a" });
        },
        tasks: (s) => [["打開雷射筆觀察", s.laser], ["加入牛奶再觀察", s.laser && s.milk >= 3]],
        panel: (s) => H.row(H.btn(s.laser ? "關掉雷射筆" : "打開雷射筆", "laser", null, { active: s.laser }), H.btn(`滴牛奶（${s.milk}/3）`, "milk", null, { kind: "orange", disabled: s.milk >= 3 })) + (s.milk >= 3 && s.laser ? H.pill("牛奶的小微粒把光反射到你的眼睛，你才看得到光的路徑：光在均勻的介質中沿直線前進。", "success") : ""),
      },
      {
        name: "針孔成像", kicker: "步驟 2 · 三色 LED 與描圖紙", title: "改變距離和孔的大小，看像怎麼變",
        round: "針孔成像裝置", premise: (s) => `像是實物的 ${(s.v / s.u).toFixed(2)} 倍`,
        svg: (s) => {
          const hx = 210;
          const ox = hx - s.u * 5.5;
          const sx = hx + s.v * 5;
          const cy = 128;
          const h = 34;
          let g = D.rect(hx - 3, 40, 6, cy - 40 - s.hole * 2.4, "#c79a63", { r: 1 }) + D.rect(hx - 3, cy + s.hole * 2.4, 6, cy - 40 - s.hole * 2.4, "#c79a63", { r: 1 }) + D.path(`M ${hx} 42 L ${sx} 42 M ${hx} 214 L ${sx} 214`, "#c79a63", 3, { extra: 'stroke-dasharray="6 5"' }) + D.line(sx, 40, sx, 216, "#eaf4f9", 4);
          [[0, -1], [2, 1]].forEach(([i, k]) => {
            const y = cy + k * h;
            const iy = cy - k * h * (s.v / s.u);
            g += D.line(ox, y, sx, iy, LED[i][1], 2.5) + D.circle(ox, y, 9, LED[i][1], { s: "#fff" }) + D.circle(sx, iy, 5 + s.hole, LED[i][1]);
          });
          g += D.line(ox, cy - h, ox, cy + h, "#8b9aa4", 3) + D.text(ox, 238, "LED") + D.text(hx, 238, "針孔") + D.text(sx, 238, "紙屏");
          // 正面看紙屏
          const px = 440;
          const py = 120;
          const m = (s.v / s.u) * 22;
          g += D.rect(376, 40, 130, 160, "#0c1c26", { r: 8, s: "#eaf4f9" }) + D.text(441, 224, "紙屏上的像", { fill: "#ffd84a" });
          g += '<clipPath id="g81-screen"><rect x="377" y="41" width="128" height="158" rx="8"/></clipPath><g clip-path="url(#g81-screen)">';
          LED.forEach(([, c, dx, dy]) => { g += D.circle(px - dx * m, py - dy * m, 5 + m * 0.12 + s.hole * 3, c, { extra: `opacity="${D.n1(0.55 + s.hole * 0.09)}" ${s.hole > 2 ? `style="filter:blur(${s.hole - 1}px)"` : ""}` }); });
          g += "</g>";
          g += LED.map(([, c, dx, dy]) => D.circle(56 + dx * 14, 268 + dy * 12, 6, c)).join("") + D.text(82, 274, "← LED 正面排列：紅在上", { a: "start", size: 15 });
          return g;
        },
        tasks: (s) => [["物距變小", Boolean(s.m.u)], ["紙屏遠離針孔", Boolean(s.m.v)], ["把孔挖大", Boolean(s.m.h)]],
        panel: (s) => H.slider(s, "u", "物距：LED 到針孔", 10, 30, 1, " cm") + H.slider(s, "v", "像距：紙屏到針孔", 5, 25, 1, " cm") + H.slider(s, "hole", "孔的大小", 1, 5, 1, "") + H.pill(s.hole > 2 ? "孔變大：許多像重疊在一起，變亮但變模糊。" : "上方紅光往下、下方藍光往上，兩條直線在針孔交叉，所以像上下顛倒、左右相反。"),
      },
    ],
    onInput(s) { if (s.u <= 13) s.m.u = true; if (s.v >= 18) s.m.v = true; if (s.hole >= 4) s.m.h = true; },
    acts: { laser(s) { s.laser = !s.laser; }, milk(s) { s.milk += 1; } },
    quiz: [
      { q: "針孔成像在紙屏上的像，和實物相比？", opts: ["上下相同、左右相同", "上下顛倒、左右相反", "只有上下顛倒"], a: 1, why: "光線在針孔交叉，上下左右都相反。", hint: "看紙屏：紅燈跑到哪裡？綠燈和藍燈呢？" },
      { q: "紙屏遠離針孔時，像會？", opts: ["變大", "變小", "不變"], a: 0, why: "光線交叉後繼續散開，離越遠像越大。", hint: "拉動像距滑桿看看。" },
      { q: "針孔所成的像是？", opts: ["實像，由真實光線形成", "虛像，紙屏上看不到"], a: 0, why: "能呈現在紙屏上的是實像。", hint: "像有出現在紙屏上嗎？" },
      { q: "針孔成像可以驗證光的什麼性質？", opts: ["光會轉彎", "光沿直線前進", "光需要介質"], a: 1, why: "只有沿直線前進，像才會剛好顛倒。", hint: "圖中的光線是直的還是彎的？" },
    ],
    win: "影子和日晷，也是光沿直線前進的結果。",
  });
})(window);
