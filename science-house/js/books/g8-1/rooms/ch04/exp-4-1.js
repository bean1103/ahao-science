/**
 * exp-4-1.js｜4-1 探究實作：光的直線前進與針孔成像（講義 P.23–25）｜看圖動手版
 * 打開雷射筆、滴牛奶，看見光的路 → 拖三色燈和紙屏，看針孔成像怎麼變
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const LED = [["#ff5a4f", 0, -1], ["#4fd07a", -0.8, 0.6], ["#5a9bff", 0.8, 0.6]]; // 顏色、從正面看的位置
  const MILK = [84, 92];
  const HX = 238; // 針孔
  const CY = 150;
  const HO = 44;
  const OX = (u) => HX - u * 6.6;
  const SX = (v) => HX + v * 9;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mark = (s) => { if (s.u <= 13) s.m.u = true; if (s.v >= 18) s.m.v = true; if (s.hole >= 4) s.m.h = true; };

  define({
    show: true,
    id: "g8-1-exp-4-1",
    code: "CH4 · 4-1",
    title: "探究實作｜光的直線前進與針孔成像",
    subtitle: "對應講義 P.23–25（課本探討活動 4-1）｜小孔後面的像，為什麼會顛倒？",
    state: () => ({ laser: false, milk: 0, dry: false, u: 24, v: 8, hole: 1, m: {} }),
    watch: ["laser", "milk"],
    steps: [
      {
        name: "看見光的路",
        ask: "雷射光穿過清水，看得到光線嗎？",
        guess: { opts: ["看得到一條紅線", "看不到"], right: 1, why: "清水裡的光直直往前走，沒有進到眼睛。牛奶的小微粒把光反射過來，才看得到。" },
        say: (s) => (!s.laser ? "點<b>雷射筆</b>打開，不可以照眼睛" : s.milk === 0 ? "牆上有紅點，水裡卻<b>看不到光</b>。滴牛奶試試" : s.milk < 3 ? "有點看到了，<b>再滴一些</b>" : "看到了！光是<b>直直往前走</b>的"),
        svg: (s) => {
          const k = s.milk / 3;
          const y = 270;
          let g = A.defs + A.table(404) + D.rect(150, 190, 250, 208, "url(#baWater)", { r: 6, extra: 'opacity=".75"' }) + D.rect(150, 190, 250, 208, "#f4fbff", { r: 6, extra: `opacity="${D.n1(k * 0.4)}"` }) + D.rect(462, 90, 18, 316, C.paper, { r: 4, s: C.ink }) + A.text(471, 72, "牆", { size: 26 });
          if (s.laser) g += D.line(112, y, 150, y, "rgba(255,74,74,.12)", 6) + D.line(154, y, 396, y, `rgba(255,60,60,${D.n1(0.05 + 0.95 * k)})`, 9) + D.circle(462, y, 12, "#ff3b3b") + D.circle(462, y, 20, "rgba(255,59,59,.35)");
          g += A.glass(150, 250, 150, 400);
          g += `<g data-act="laser">${A.hit(4, y - 50, 140, 100)}${D.rect(10, y - 22, 92, 44, "#4a4f63", { r: 12, s: C.ink, sw: 4 })}${D.rect(100, y - 12, 14, 24, "url(#baSteel)", { r: 3, s: C.ink })}${D.circle(56, y, 12, s.laser ? "#ff5a4f" : "#8aa3b0", { s: "#fff", sw: 3 })}</g>` + A.text(60, y + 58, s.laser ? "開著" : "雷射筆", { size: 24 });
          return g + (s.milk < 3 ? A.item(s, "milk", MILK, [116, 74], (x, yy) => A.jar(x, yy, "牛奶", "#e8eef2"), !s.laser) : "");
        },
        hand: () => [60, 276, 0, -12],
        drags: { milk: A.drop("milk", MILK, [130, 60, 290, 350], (s) => { s.milk += 1; }) },
        tasks: (s) => [["打開雷射筆觀察", s.laser], ["加牛奶再觀察", s.laser && s.milk >= 3]],
        panel: (s) => H.row(H.btn(s.laser ? "關掉雷射筆" : "打開雷射筆", "laser", null, { active: s.laser }), H.btn(`滴牛奶（${s.milk}/3）`, "milk", null, { disabled: s.milk >= 3 })),
      },
      {
        name: "針孔成像",
        ask: (s) => (s.guessed[1] === undefined ? "燈光穿過小孔，像會是什麼樣子？" : "動動看，像會怎麼變？"),
        guess: { opts: ["和原本一樣", "上下顛倒、左右相反"], right: 1, why: "光直直走，在小孔交叉：上面的光往下，下面的光往上。" },
        say: (s) => (s.hole > 2 ? "孔變大，像<b>變亮但變模糊</b>" : !s.m.u ? "把左邊的<b>燈</b>拖近小孔" : !s.m.v ? "像變大了。再把<b>紙屏</b>往右拖遠" : !s.m.h ? "紙屏越遠像<b>越大</b>。再換大一點的孔" : `像是燈的 <b>${(s.v / s.u).toFixed(1)} 倍</b>大`),
        svg: (s) => {
          const ox = OX(s.u);
          const sx = SX(s.v);
          const r = s.v / s.u;
          const gap = s.hole * 2.6;
          let g = A.defs + D.rect(HX - 5, 24, 10, CY - 24 - gap, "url(#baWood)", { r: 2 }) + D.rect(HX - 5, CY + gap, 10, 126 - gap, "url(#baWood)", { r: 2 });
          [[0, -1], [2, 1]].forEach(([i, k]) => {
            const [y, iy] = [CY + k * HO, CY - k * HO * r];
            if (iy > 16 && iy < 292) g += D.circle(sx, iy, 7 + s.hole, LED[i][0]);
            const cut = Math.min(1, (k > 0 ? CY - 16 : 292 - CY) / Math.max(1, HO * r));
            g += D.line(ox, y, HX + (sx - HX) * cut, CY - k * HO * r * cut, LED[i][0], 4.5);
          });
          g += `<g data-drag="screen">${A.hit(sx - 32, 10, 64, 290)}${D.rect(sx - 4, 20, 8, 262, C.paper, { r: 3, s: C.ink, sw: 1.5, extra: 'opacity=".85"' })}</g>`;
          g += `<g data-drag="lamp">${A.hit(ox - 34, CY - 76, 68, 150)}${D.line(ox, CY - HO, ox, CY + HO, "#8aa3b0", 7)}${D.circle(ox, CY - HO, 13, LED[0][0], { s: "#fff", sw: 3 })}${D.circle(ox, CY + HO, 13, LED[2][0], { s: "#fff", sw: 3 })}</g>`;
          g += A.tag(ox, 246, "燈", "orange", { size: 23 }) + A.text(HX, 306, "小孔", { size: 23, fill: C.soft }) + A.tag(Math.min(470, sx), 306, "紙屏", "orange", { size: 23 });
          // 正面看：左邊是燈，右邊是紙屏上的像
          const face = (cx, m, dot, o, extra) => LED.map(([c, dx, dy]) => D.circle(cx + dx * m, 384 + dy * m, dot, c, { extra: `opacity="${o}" ${extra || ""}` })).join("");
          const m = Math.min(46, r * 34);
          g += D.rect(14, 330, 104, 104, "#0b1b25", { r: 12, s: "#3e6577", sw: 3 }) + face(66, 26, 9, 1) + A.text(130, 378, "原本的燈", { a: "start", size: 23, fill: C.soft }) + A.text(130, 410, "（紅在上）", { a: "start", size: 22, fill: C.soft });
          g += `<filter id="phBlur"><feGaussianBlur stdDeviation="${Math.max(0.01, (s.hole - 1) * 1.8)}"/></filter><clipPath id="phClip"><rect x="380" y="330" width="126" height="104" rx="12"/></clipPath>` + D.rect(380, 330, 126, 104, "#0b1b25", { r: 12, s: C.orange, sw: 4 }) + `<g clip-path="url(#phClip)">${face(443, -m, 6 + m * 0.12 + s.hole * 3, D.n1(0.6 + s.hole * 0.08), s.hole > 1 ? 'filter="url(#phBlur)"' : "")}</g>`;
          return g + A.text(368, 394, "像 →", { a: "end", size: 24, fill: C.orange });
        },
        hand: (s) => [OX(s.u), CY + 10, 74, 0],
        drags: {
          lamp: { move(s, x) { s.u = clamp(Math.round((HX - x) / 6.6), 10, 30); mark(s); } },
          screen: { move(s, x) { s.v = clamp(Math.round((x - HX) / 9), 5, 25); mark(s); } },
        },
        tasks: (s) => [["把燈拖近小孔", Boolean(s.m.u)], ["把紙屏拖遠", Boolean(s.m.v)], ["換大的孔", Boolean(s.m.h)]],
        panel: (s) => `<div class="kit-three">${[[1, "小孔"], [3, "中孔"], [5, "大孔"]].map(([v, n]) => H.btn(n, "set", v, { k: "hole", active: s.hole === v })).join("")}</div>` + H.slider(s, "u", "燈到小孔", 10, 30, 1, " cm") + H.slider(s, "v", "紙屏到小孔", 5, 25, 1, " cm"),
      },
    ],
    onInput: mark,
    acts: { laser(s) { s.laser = !s.laser; }, milk(s) { s.milk = Math.min(3, s.milk + 1); } },
    quiz: [
      { q: "針孔成像在紙屏上的像，和實物相比？", opts: ["上下相同、左右相同", "上下顛倒、左右相反", "只有上下顛倒"], a: 1, why: "光線在針孔交叉，上下左右都相反。", hint: "看紙屏：紅燈跑到哪裡？綠燈和藍燈呢？" },
      { q: "紙屏遠離針孔時，像會？", opts: ["變大", "變小", "不變"], a: 0, why: "光線交叉後繼續散開，離越遠像越大。", hint: "拉動像距滑桿看看。" },
      { q: "針孔所成的像是？", opts: ["實像，由真實光線形成", "虛像，紙屏上看不到"], a: 0, why: "能呈現在紙屏上的是實像。", hint: "像有出現在紙屏上嗎？" },
      { q: "針孔成像可以驗證光的什麼性質？", opts: ["光會轉彎", "光沿直線前進", "光需要介質"], a: 1, why: "只有沿直線前進，像才會剛好顛倒。", hint: "圖中的光線是直的還是彎的？" },
    ],
    win: "影子和日晷，也是光沿直線前進的結果。",
  });
})(window);
