/**
 * exp-2-3-a.js｜2-3 探究實作一：認識色層分析（講義 P.58）｜看圖動手版
 * 拖水面高度 → 把畫好線的濾紙放進水裡 → 水往上爬，把顏料分開
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const PEN = {
    black: { n: "黑色", c: "#2b2b2b", parts: [["黃", "#f5c518", 0.88], ["紅", "#e0457b", 0.62], ["藍", "#2f7fd1", 0.38]] },
    red: { n: "紅色", c: "#d8343f", parts: [["黃", "#f5a718", 0.82], ["桃紅", "#e83e8c", 0.52]] },
  };
  const LINE = 1.5;
  const BASE = 412;
  const CM = 34;
  const UP = -96; // 還沒放進水裡時，濾紙抬高多少
  const go = (s) => { s.climb = 0; if (s.water > LINE) { s.bad = true; s.inn = true; return; } s.bad = false; s.inn = true; s.climb = 0.01; s.run = true; };
  const setWater = (s, v) => { if (v !== s.water) { s.water = v; s.run = false; s.climb = 0; s.bad = false; s.inn = false; } };

  define({
    show: true,
    id: "g8-1-exp-2-3-a",
    code: "CH2 · 2-3A",
    title: "探究實作｜認識色層分析",
    subtitle: "對應講義 P.58｜黑色彩色筆裡藏了哪些顏色？",
    state: () => ({ pen: "black", water: 2.5, inn: false, climb: 0, run: false, bad: false, got: {} }),
    watch: ["go"],
    steps: [
      {
        name: "濾紙色層分析",
        ask: "黑色彩色筆，裡面有幾種顏色？",
        guess: { opts: ["只有黑色", "藏了好幾種"], right: 1, why: "黑色是黃、紅、藍混合成的。跟著水跑得快的，就爬得比較高。" },
        say: (s) => (s.bad ? "水蓋過畫線，顏料<b>溶到水裡</b>了。把水調低" : s.climb >= 1 ? `${PEN[s.pen].n}分成 <b>${PEN[s.pen].parts.map((x) => x[0]).join("、")}</b>` : s.run ? "水往上爬，把<b>顏料帶著走</b>" : s.water > LINE ? "先拖右邊的<b>水面</b>，要比畫線低" : "把<b>濾紙</b>往下拖進水裡"),
        svg: (s) => {
          const p = PEN[s.pen];
          const wy = BASE - s.water * CM;
          const off = A.held(s, "paper") ? s.mv.y - 170 : s.inn ? 0 : UP;
          const yl = BASE - LINE * CM + off;
          const top = wy - s.climb * 250;
          let paper = D.rect(150, 86 + off, 180, BASE - 86, "#fdfcf6", { r: 3, s: "#8d8468", sw: 2.5 });
          if (s.climb > 0) paper += D.rect(152, top, 176, BASE - top, "rgba(120,190,225,.32)", { r: 0 });
          if (s.climb > 0) p.parts.forEach(([, c, r]) => { const y = yl - Math.max(0, yl - top) * r; const h = 12 + s.climb * 18; paper += D.rect(166, y - h / 2, 148, h, c, { r: 12, extra: 'opacity=".88"' }); });
          if (s.climb < 0.12 && !s.bad) paper += D.line(170, yl, 310, yl, p.c, 9);
          let g = A.defs + A.table(418);
          g += s.inn ? paper : `<g data-drag="paper">${A.hit(140, 0, 200, 330)}${paper}</g>`;
          g += D.rect(76, wy, 328, BASE - wy, s.bad ? p.c : "rgba(77,185,238,.6)", { r: 0, extra: s.bad ? 'opacity=".5"' : "" }) + D.path("M 66 300 L 74 404 Q 75 416 88 416 L 392 416 Q 405 416 406 404 L 414 300", C.line, 5);
          if (s.climb >= 1) p.parts.forEach(([n, c, r]) => { const y = yl - (yl - top) * r; g += D.line(318, y, 346, y, "#fff", 2.5) + A.tag(384, y, n, null, { size: 25 }) + D.circle(340, y, 7, c, { s: "#fff" }); });
          if (!s.inn) g += D.line(62, BASE - LINE * CM, 150, BASE - LINE * CM, C.teal, 3, 'stroke-dasharray="7 6"') + A.text(58, BASE - LINE * CM - 96, "畫線會", { size: 21, fill: C.teal }) + A.text(58, BASE - LINE * CM - 70, "在這裡", { size: 21, fill: C.teal });
          return g + (s.run || s.climb >= 1 ? "" : `<g data-drag="water">${A.hit(400, wy - 34, 116, 68)}${D.line(404, wy, 440, wy, C.orange, 5)}${A.tag(468, wy, "水面", "orange", { size: 22 })}</g>`);
        },
        anim: (s) => s.run,
        hand: (s) => (s.water > LINE ? [468, BASE - s.water * CM + 6, 0, 50] : [240, 200, 0, 90]),
        drags: {
          water: { move(s, x, y) { setWater(s, Math.max(0.5, Math.min(2.5, Math.round(((BASE - y) / CM) * 2) / 2))); } },
          paper: A.drop("paper", [240, 170 + UP], [0, 105, 520, 400], go),
        },
        sub: (s) => H.table(["", "分離出的顏色"], ["black", "red"].map((k) => [PEN[k].n, s.got[k] ? PEN[k].parts.map((x) => x[0]).join("、") : "—"])),
        tasks: (s) => [["分離黑色彩色筆", Boolean(s.got.black)], ["分離紅色彩色筆", Boolean(s.got.red)]],
        panel: (s) => H.pick(s, "pen", [["black", `${s.got.black ? "✓ " : ""}黑色筆`], ["red", `${s.got.red ? "✓ " : ""}紅色筆`]]) + H.slider(s, "water", "水面高度", 0.5, 2.5, 0.5, " 公分") + H.btn("把濾紙放進水裡", "go", null, { kind: "orange", disabled: s.run }),
      },
    ],
    onInput(s) { s.run = false; s.climb = 0; s.bad = false; s.inn = false; },
    tick(s, dt) {
      s.climb = Math.min(1, s.climb + dt / 4);
      if (s.climb >= 1) { s.run = false; s.got[s.pen] = true; return true; }
      return false;
    },
    acts: { go },
    quiz: [
      { q: "黑色彩色筆分出好幾種顏色，說明它的顏料是？", opts: ["純物質", "混合物"], a: 1, why: "它由兩種以上的顏料混合而成。", hint: "純物質能用這種物理方法再分開嗎？" },
      { q: "水面為什麼不能超過畫線？", opts: ["濾紙會破掉", "顏料會直接溶到水裡", "水會爬太快"], a: 1, why: "顏料溶到培養皿的水裡，就不會沿濾紙分開。", hint: "把水調到 2 公分看看會怎樣。" },
      { q: "色層分析利用各種物質的什麼差異來分離？", opts: ["沸點不同", "顆粒大小不同", "在濾紙上附著和移動的能力不同"], a: 2, why: "附著能力強的跑得慢，留在比較低的地方。", hint: "為什麼有的顏色跑得高、有的跑得低？" },
    ],
    win: "色層分析最早就是用來分離植物的色素。",
  });
})(window);
