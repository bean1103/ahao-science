/** exp-4-1-c.js｜4-1 接觸面積與反應速率（講義 P.41–43）｜鋼絲絨粗細、顆粒和粉末、切立方體 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const BAT = [440, 90];
  const POW = [430, 70];
  const wool = (x, y, n, w, b, seed) => Array.from({ length: n }, (_, i) => D.path(`M ${D.n1(x - 62 + D.rnd(i, seed) * 100)} ${D.n1(y - 6 - D.rnd(i, 7) * 60)} q ${D.n1(10 + D.rnd(i, 8) * 20)} ${D.n1(-26 + D.rnd(i, 9) * 50)} ${D.n1(26 + D.rnd(i, 4) * 18)} ${D.n1(-8 + D.rnd(i, 5) * 20)}`, D.rnd(i, 6) < b ? "#2e3338" : "#c4d0d7", w)).join("");
  const sparks = (x, y, t, n) => Array.from({ length: n }, (_, i) => { const p = (t * 1.7 + D.rnd(i, 2)) % 1; const a = D.rnd(i, 3) * 6.28; return D.circle(x + Math.cos(a) * p * 74, y - 34 + Math.sin(a) * p * 56, 6 * (1 - p) + 1.5, i % 2 ? "#ffd45e" : C.orange); }).join("");
  const AREA = [24, 48, 96];
  const cubes = (k) => {
    const n = [1, 2, 4][k];
    const u = [120, 62, 32][k];
    const gap = k ? 8 : 0;
    let g = "";
    for (let r = n - 1; r >= 0; r -= 1) for (let c = 0; c < n; c += 1) {
      const x = 190 - ((n * u + (n - 1) * gap) / 2) + c * (u + gap);
      const y = 270 - (r + 1) * u - r * gap;
      const d = u * 0.34;
      g += D.path(`M ${x} ${y} l ${d} ${-d} l ${u} 0 l ${-d} ${d} Z`, C.ink, 2.5, { fill: "#fff" }) + D.path(`M ${x + u} ${y} l ${d} ${-d} l 0 ${u} l ${-d} ${d} Z`, C.ink, 2.5, { fill: "#c9bfae" }) + D.rect(x, y, u, u, "#efe9df", { r: 0, s: C.ink, sw: 2.5 });
    }
    return g;
  };
  define({
    show: true,
    id: "g8-2-exp-4-1-c",
    code: "CH4 · 4-1C",
    title: "探究實作｜接觸面積與反應速率",
    subtitle: "對應講義 P.41–43｜切得越細，反應越快嗎？",
    state: () => ({ lit: {}, b: {}, on: 0, in: false, g: 0, cut: 0 }),
    watch: ["bat", "put", "cut"],
    steps: [
      {
        name: "鋼絲絨碰電池",
        ask: "9V 電池碰鋼絲絨，哪一種燒得比較快？",
        guess: { opts: ["細的", "粗的", "都不會燒"], right: 0, why: "細鋼絲絨和空氣接觸的面積大，也容易變熱，一下子就燒完。" },
        say: (s) => (s.lit[0] && s.lit[1] ? (s.b[1] >= 0.35 ? "<b>細的</b>很快燒完，粗的只燒到一小部分" : "兩邊都碰過了，比較<b>火花</b>") : "把<b>電池</b>拖去碰兩團鋼絲絨"),
        svg: (s) => {
          let g = A.defs + A.table(392);
          [["細鋼絲絨", 130, 26, 3.5], ["一般鋼絲絨", 390, 13, 8]].forEach(([n, x, m, w], i) => {
            g += D.path(`M ${x - 104} 344 L ${x - 90} 380 L ${x + 90} 380 L ${x + 104} 344 Z`, C.ink, 3, { fill: "url(#baSteel)" }) + wool(x, 346, m, w, s.b[i] || 0, i + 1);
            if (s.lit[i] && (s.b[i] || 0) < (i ? 0.35 : 1)) g += sparks(x, 340, s.t, i ? 5 : 20);
            g += A.tag(x, 414, n, i ? "teal" : "orange", { size: 25 });
          });
          g += A.item(s, "bat", BAT, [70, 96], (x, y) => D.rect(x - 32, y - 38, 64, 84, "#3b4a52", { r: 7, s: C.ink, sw: 3 }) + D.rect(x - 32, y - 4, 64, 50, C.orange, { r: 5 }) + D.rect(x - 22, y - 48, 16, 12, "#dbe6ec", { r: 3, s: C.ink, sw: 2 }) + D.rect(x + 6, y - 48, 16, 12, "#dbe6ec", { r: 3, s: C.ink, sw: 2 }) + A.text(x, y + 30, "9V", { size: 27, fill: C.ink }), s.lit[0] && s.lit[1]);
          return g + [0, 1].map((i) => (s.lit[i] ? A.tag([130, 390][i], 222, i ? "慢慢燒" : "一下就燒完", i ? "teal" : "orange", { size: 26 }) : "")).join("");
        },
        anim: (s) => (s.lit[0] && s.b[0] < 1) || (s.lit[1] && s.b[1] < 0.35),
        hand: () => [446, 110, -280, 190],
        drags: { bat: A.drop("bat", BAT, [[20, 200, 230, 200], [270, 200, 230, 200]], (s, i) => { s.lit[i] = true; s.b[i] = s.b[i] || 0; }) },
        tasks: (s) => [["電池碰細鋼絲絨", Boolean(s.lit[0])], ["電池碰一般鋼絲絨", Boolean(s.lit[1])]],
        panel: (s) => H.row(H.btn("碰細的", "bat", 0, { disabled: Boolean(s.lit[0]) }), H.btn("碰粗的", "bat", 1, { disabled: Boolean(s.lit[1]) })),
      },
      {
        name: "顆粒和粉末",
        ask: "同樣 5 g 碳酸鈣，哪一種冒泡比較快？",
        guess: { opts: ["顆粒", "粉末", "一樣快"], right: 1, why: "粉末的總表面積比較大，鹽酸碰得到的地方多，所以反應快。" },
        say: (s) => (!s.in ? "點<b>鹽酸</b>，同時倒進兩支試管" : s.g < 1 ? "比較兩邊的<b>氣泡</b>" : "粉末的氣泡<b>又多又快</b>"),
        svg: (s) => {
          let g = A.defs + D.rect(20, 220, 330, 20, "url(#baWood)", { r: 6 }) + D.rect(20, 380, 330, 20, "url(#baWood)", { r: 6 });
          [["顆粒", 100, 10, 0], ["粉末", 270, 4.5, 1]].forEach(([n, x, r, i]) => {
            g += K.tube(x, 130, { w: 84, h: 262, lv: s.in ? 0.6 : 0, liq: "rgba(180,226,240,.8)" }) + (i ? K.pile(x, 388, 66, "#f7f3ea", 46, r) : [[-22, 0], [6, 2], [26, 0], [-8, -20], [16, -20]].map(([dx, dy]) => D.path(`M ${x + dx - 12} ${384 + dy} l 2 -16 l 14 -6 l 10 10 l -4 12 Z`, C.ink, 2, { fill: "#efe9df" })).join(""));
            if (s.in) g += A.bubbles(x - 32, 64, 244, 366, s.t, i ? 18 : 5);
            g += A.text(x, 430, n, { size: 27, fill: i ? C.orange : C.teal });
            if (s.g >= 1) g += A.tag(x, 100, i ? "很多" : "很少", i ? "orange" : "teal", { size: 26 });
          });
          return g + `<g data-act="put">${A.hit(360, 30, 150, 130)}${A.jar(POW[0], POW[1], "鹽酸", "#7cc6ea")}${s.in ? "" : D.rect(364, 24, 132, 92, "none", { r: 14, s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' })}</g>` + A.text(436, 260, "一樣 5 g", { size: 26 }) + A.text(436, 298, "顆粒大小不同", { size: 24, fill: C.soft });
        },
        anim: (s) => s.in,
        hand: () => [430, 90, 0, -12],
        tasks: (s) => [["倒鹽酸，比較氣泡", s.g >= 1]],
        panel: (s) => H.btn("倒入鹽酸", "put", null, { kind: "orange", disabled: s.in }),
      },
      {
        name: "切開算面積",
        ask: "邊長 2 公分的方塊切小，表面積會怎樣？",
        guess: { opts: ["變大", "變小", "不變"], right: 0, why: "每切一刀，就多出新的面。體積一樣，但是能接觸的面積變大了。" },
        say: (s) => ["點<b>刀子</b>，把方塊切成小塊", "切成 8 塊，表面積變 <b>2 倍</b>。再切", "切成 64 塊，表面積變 <b>4 倍</b>"][s.cut],
        svg: (s) => A.defs + A.table(284) + cubes(s.cut) + AREA.map((v, i) => (i <= s.cut ? K.bar(396 + i * 40, 250, 32, 190, v / 100, i === s.cut ? C.orange : C.teal) + A.text(412 + i * 40, 280, v, { size: 21 }) : "")).join("") + A.text(450, 44, "表面積", { size: 23, fill: C.soft }) + A.text(130, 340, `每塊邊長 ${[2, 1, 0.5][s.cut]} 公分`, { size: 26 }) + A.text(130, 384, `共 ${[1, 8, 64][s.cut]} 塊`, { size: 28, fill: C.teal }) + `${s.cut < 2 ? K.btn("cut", 390, 356, 190, "切一刀") : A.tag(390, 356, "24 → 96 cm²", "orange", { size: 28 })}` + A.text(390, 420, `總表面積 ${AREA[s.cut]} 平方公分`, { size: 23, fill: C.soft }),
        hand: () => [390, 364, 0, -12],
        sub: (s) => H.table(["邊長", "塊數", "總表面積"], AREA.map((v, i) => [`${[2, 1, 0.5][i]} cm`, [1, 8, 64][i], i <= s.cut ? `${v} cm²` : "？"])),
        tasks: (s) => [["切兩次，看表面積", s.cut === 2]],
        panel: (s) => H.btn("切成更小塊", "cut", null, { kind: "orange", disabled: s.cut === 2 }),
      },
    ],
    tick(s, dt) {
      if (s.step === 0) {
        if (s.lit[0]) s.b[0] = Math.min(1, s.b[0] + dt / 1.8);
        if (s.lit[1]) { const was = s.b[1]; s.b[1] = Math.min(0.35, s.b[1] + dt / 8); if (was < 0.35 && s.b[1] >= 0.35) return true; }
      } else if (s.step === 1 && s.in && s.g < 1) { s.g = Math.min(1, s.g + dt / 3); return s.g >= 1; }
      return false;
    },
    acts: {
      bat(s, i) { s.lit[i] = true; s.b[i] = s.b[i] || 0; },
      put(s) { s.in = true; },
      cut(s) { s.cut = Math.min(2, s.cut + 1); },
    },
    quiz: [
      { q: "同質量的大理石，顆粒越小反應越快，是因為？", opts: ["總表面積越大", "質量變大", "體積變大"], a: 0, why: "碰得到鹽酸的地方變多了。", hint: "看步驟 3 的長條圖。", at: 2 },
      { q: "烤肉時把肉切成小塊，是為了？", opts: ["增加接觸面積，快點熟", "讓肉變重", "減少接觸面積"], a: 0, why: "接觸熱的面積變大，比較快烤熟。", hint: "切小塊，面積變大還是變小？" },
      { q: "麵粉工廠要小心粉塵爆炸，是因為？", opts: ["麵粉很重", "粉塵和氧氣的接觸面積很大", "麵粉不會燃燒"], a: 1, why: "細小的粉塵一點火就會快速燃燒。", hint: "像細鋼絲絨一樣。", at: 0 },
      { q: "一個邊長 2 cm 的立方體切成 8 個邊長 1 cm 的，總表面積？", opts: ["不變", "變成 2 倍", "變成 8 倍"], a: 1, why: "從 24 變成 48 平方公分。", hint: "看步驟 3 的紀錄表。", at: 2 },
    ],
    win: "切得越細，接觸面積越大，反應越快。",
  });
})(window);
