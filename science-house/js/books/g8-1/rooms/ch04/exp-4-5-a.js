/**
 * exp-4-5-a.js｜4-5 探究實作一、二：陽光的色散、混合色光（講義 P.56–57）｜看圖動手版
 * 轉動三稜鏡找彩虹 → 把三色光圈拖在一起，混出新顏色
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const RB = [["紅", "#ff4b4b"], ["橙", "#ff9a3c"], ["黃", "#ffe14a"], ["綠", "#4fd06a"], ["藍", "#3f8cff"], ["靛", "#3f51c8"], ["紫", "#9a4fe0"]];
  const MIX = { "": ["全暗", "#0c1c26"], r: ["紅色", "#ff0000"], g: ["綠色", "#00ff00"], b: ["藍色", "#0000ff"], rg: ["黃色", "#ffff00"], rb: ["洋紅色", "#ff00ff"], gb: ["青色", "#00ffff"], rgb: ["白色", "#ffffff"] };
  const good = (s) => s.ang >= 30 && s.ang <= 45;
  const LAMP = { r: ["#ff0000", "紅"], g: ["#00ff00", "綠"], b: ["#0000ff", "藍"] };
  const START = () => ({ r: [98, 104], g: [422, 104], b: [260, 336] });
  const R = 92;
  const TOGETHER = { rg: { r: [205, 200], g: [315, 200], b: [440, 350] }, rb: { r: [205, 200], b: [315, 200], g: [440, 350] }, gb: { g: [205, 200], b: [315, 200], r: [440, 350] }, rgb: { r: [212, 170], g: [308, 170], b: [260, 252] } };
  const near = (s, a, b) => Math.hypot(s.p[a][0] - s.p[b][0], s.p[a][1] - s.p[b][1]) < 128;
  const pairs = (s) => [["r", "g"], ["r", "b"], ["g", "b"]].filter(([a, b]) => near(s, a, b)).map((x) => x.join(""));
  const all = (s) => pairs(s).length === 3;
  function look(s) { pairs(s).forEach((k) => { s.got[k] = true; }); if (all(s)) s.got.rgb = true; }

  define({
    show: true,
    id: "g8-1-exp-4-5-a",
    code: "CH4 · 4-5A",
    title: "探究實作｜陽光的色散與混合色光",
    subtitle: "對應講義 P.56–57｜把白光拆開，再用紅綠藍三色光合成白光",
    state: () => ({ ang: 0, found: false, p: START(), got: {} }),
    watch: ["mix"],
    steps: [
      {
        name: "三稜鏡色散",
        ask: "白光穿過三稜鏡，會變成？",
        guess: { opts: ["還是白光", "分成七種顏色"], right: 1, why: "白光是很多色光混成的。每種色光轉彎的程度不同，紫光轉最多，所以分開了。" },
        say: (s) => (good(s) ? "紅橙黃綠藍靛紫，<b>白光被拆開了</b>" : "左右拖<b>三稜鏡</b>，慢慢轉它"),
        svg: (s) => {
          const on = good(s);
          let g = A.defs + D.path("M -6 330 L 214 246", "#fffbe6", 15) + A.text(74, 392, "陽光", { size: 28, fill: "#ffe07a" });
          if (on) RB.forEach(([, c], i) => { g += D.path(`M 280 232 L 430 ${142 + i * 34} L 430 ${177 + i * 34} Z`, "none", 0, { fill: c, extra: 'opacity=".92"' }); });
          else g += D.path(`M 280 232 L 430 ${s.ang < 30 ? 100 : 400}`, "rgba(255,251,230,.35)", 11);
          g += D.rect(430, 60, 16, 366, C.paper, { r: 4, s: C.ink }) + A.text(438, 44, "白紙", { size: 24 });
          if (on) g += RB.map(([n, c], i) => A.text(482, 170 + i * 34, n, { fill: i > 4 ? "#c9b6ff" : c, size: 28 })).join("");
          return g + `<g data-drag="prism">${A.hit(130, 100, 230, 250)}<g transform="rotate(${s.ang - 38} 248 236)">${D.path("M 248 128 L 344 300 L 152 300 Z", "#fff", 7, { fill: "rgba(170,225,255,.42)" })}${D.path("M 246 158 L 180 278", "#fff", 5, { extra: 'opacity=".7"' })}</g></g>` + A.tag(248, 406, `轉了 ${s.ang}°`, on ? "teal" : "orange", { size: 25 });
        },
        hand: () => [236, 250, 100, 0],
        drags: { prism: { start(s, x) { s.gx = x; s.a0 = s.ang; }, move(s, x) { s.ang = Math.max(0, Math.min(70, Math.round((s.a0 + (x - s.gx) * 0.32) / 2) * 2)); if (good(s)) s.found = true; } } },
        tasks: (s) => [["轉到看見彩色光帶", s.found]],
        panel: (s) => H.slider(s, "ang", "三稜鏡的角度", 0, 70, 2, "°"),
      },
      {
        name: "混合色光",
        ask: (s) => (s.guessed[1] === undefined ? "紅光加綠光，會變成什麼顏色？" : "把光圈拖在一起，會變什麼顏色？"),
        guess: { opts: ["黃色", "黑色", "咖啡色"], right: 0, why: "色光越加越亮，紅＋綠＝黃，三色一起就是白光。和顏料混色不一樣。" },
        say: (s) => { const k = pairs(s); return all(s) ? "紅＋綠＋藍 ＝ <b>白色</b>" : k.length ? k.map((x) => `${LAMP[x[0]][1]}＋${LAMP[x[1]][1]} ＝ <b>${MIX[x][0]}</b>`).join("　") : "拖動<b>光圈</b>，讓它們疊在一起"; },
        svg: (s) => {
          let g = A.defs + D.rect(6, 6, 508, 428, "#050b10", { r: 18 }) + '<g style="isolation:isolate">';
          Object.keys(LAMP).forEach((k) => { g += D.circle(s.p[k][0], s.p[k][1], R, LAMP[k][0], { extra: 'style="mix-blend-mode:screen"' }); });
          g += "</g>";
          const c = [0, 1].map((i) => (s.p.r[i] + s.p.g[i] + s.p.b[i]) / 3);
          Object.keys(LAMP).forEach((k) => {
            const [x, y] = s.p[k];
            const d = Math.hypot(x - c[0], y - c[1]) || 1;
            const out = pairs(s).some((q) => q.includes(k)) ? 46 : 0;
            g += `<g data-drag="${k}">${D.circle(x, y, R, "rgba(0,0,0,.001)", { s: "rgba(255,255,255,.6)", sw: 3 })}${A.text(x + ((x - c[0]) / d) * out, y + ((y - c[1]) / d) * out + 12, LAMP[k][1], { size: 34, fill: k === "g" ? C.ink : "#fff" })}</g>`;
          });
          return g;
        },
        hand: (s) => [s.p.r[0], s.p.r[1] + 10, 150, 30],
        drags: Object.fromEntries(Object.keys(LAMP).map((k) => [k, { start(s, x, y) { s.off = [s.p[k][0] - x, s.p[k][1] - y]; }, move(s, x, y) { s.p[k] = [Math.max(60, Math.min(460, x + s.off[0])), Math.max(60, Math.min(380, y + s.off[1]))]; }, end: look }])),
        sub: (s) => H.table(["紅＋綠", "紅＋藍", "綠＋藍", "三色"], [["rg", "rb", "gb", "rgb"].map((k) => (s.got[k] ? MIX[k][0] : "—"))]),
        tasks: (s) => [["rg", "紅＋綠"], ["rb", "紅＋藍"], ["gb", "綠＋藍"], ["rgb", "三色疊在一起"]].map(([k, n]) => [n, Boolean(s.got[k])]),
        panel: () => H.row(H.btn("紅＋綠", "mix", "rg"), H.btn("紅＋藍", "mix", "rb"), H.btn("綠＋藍", "mix", "gb"), H.btn("三色一起", "mix", "rgb")),
      },
    ],
    onInput(s) { if (good(s)) s.found = true; },
    acts: { mix(s, k) { const t = TOGETHER[k]; s.p = { r: t.r.slice(), g: t.g.slice(), b: t.b.slice() }; look(s); } },
    quiz: [
      { q: "陽光通過三稜鏡分成七種色光，說明陽光是？", opts: ["單色光", "由多種色光混合而成"], a: 1, why: "三稜鏡沒有替光染色，只是把它們分開。", hint: "彩色光是從哪裡來的？" },
      { q: "光的三原色是？", opts: ["紅、黃、藍", "紅、綠、藍", "青、洋紅、黃"], a: 1, why: "紅綠藍三色光可以混合出各種色光。", hint: "步驟 2 用了哪三種燈？" },
      { q: "紅光和綠光重疊，會看到？", opts: ["黃色", "黑色", "青色"], a: 0, why: "色光越加越亮，和顏料混色不一樣。", hint: "關掉藍燈，只開紅燈和綠燈。" },
      { q: "下列哪一個也是色散現象？", opts: ["雨後的彩虹", "鏡子裡的自己", "針孔成像"], a: 0, why: "小水滴像三稜鏡一樣，把陽光分開。", hint: "哪一個會出現七種顏色？" },
    ],
    win: "手機螢幕的每個小點，也是用紅綠藍三色光組成的。",
  });
})(window);
