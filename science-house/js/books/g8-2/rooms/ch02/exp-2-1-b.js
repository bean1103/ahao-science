/** exp-2-1-b.js｜2-1 非金屬的氧化（講義 P.38–39）｜燒硫粉和木炭、測酸鹼、氧化物分類 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const M = {
    s: { n: "硫粉", ox: "二氧化硫", c: "#f2d24a", fl: ["#8f7bff", "#5a4be0"], t: "藍紫色火焰", smell: "有刺鼻臭味", acid: "亞硫酸" },
    c: { n: "木炭", ox: "二氧化碳", c: "#2b2f33", fl: ["#ffb14e", "#f0652f"], t: "紅黃色火焰", smell: "沒有味道", acid: "碳酸" },
  };
  const KS = ["s", "c"];
  const OXI = {
    items: [
      { name: "氧化鎂", g: "base", why: "鎂是金屬，氧化鎂略溶於水，呈鹼性。" },
      { name: "二氧化硫", g: "acid", why: "硫是非金屬，溶於水變成亞硫酸。" },
      { name: "氧化鈉", g: "base", why: "鈉是金屬，溶於水變成氫氧化鈉。" },
      { name: "二氧化碳", g: "acid", why: "碳是非金屬，溶於水變成碳酸。" },
      { name: "氧化銅", g: "none", why: "氧化銅不溶於水，試紙不會變色。" },
      { name: "氧化鈣", g: "base", why: "鈣是金屬，溶於水變成石灰水。" },
      { name: "二氧化氮", g: "acid", why: "氮是非金屬，溶於水呈酸性，也是酸雨的原因。" },
    ],
    groups: [["base", "紅變藍"], ["acid", "藍變紅"], ["none", "都不變"]],
  };
  const PAPER = [["red", "#e76a78", [60, 250]], ["blue", "#5f8fe0", [460, 250]]];
  define({
    show: true,
    id: "g8-2-exp-2-1-b",
    code: "CH2 · 2-1B",
    title: "探究實作｜非金屬的氧化",
    subtitle: "對應講義 P.38–39｜硫粉和木炭燒完，溶在水裡會變成什麼？",
    state: () => ({ m: "s", on: false, k: { s: 0, c: 0 }, nose: {}, g: "s", dip: {} }),
    watch: ["m", "lamp", "nose", "g", "dip"],
    steps: [
      {
        name: "燒燒看",
        ask: "硫粉燃燒，火焰是什麼顏色？",
        guess: { opts: ["紅黃色", "藍紫色", "綠色"], right: 1, why: "硫粉燒出藍紫色火焰，產生有刺鼻臭味的二氧化硫。" },
        say: (s) => (s.nose[s.m] ? `${M[s.m].ox}<b>${M[s.m].smell}</b>` : s.k[s.m] >= 1 ? "點一下<b>鼻子</b>，用手搧過來聞聞看" : s.on ? "看<b>火焰的顏色</b>" : "點<b>酒精燈</b>點火"),
        svg: (s) => {
          const m = M[s.m];
          const k = s.k[s.m];
          let g = A.defs + K.chips("m", KS.map((q) => [q, M[q].n]), s.m, s.nose, 8) + A.table(410);
          g += D.line(232, 212, 420, 154, "#8aa3b0", 9) + D.path("M 126 200 Q 132 240 180 240 Q 228 240 234 200 Z", C.ink, 4, { fill: "url(#baSteel)" }) + K.pile(180, 206, 84, K.mix(m.c, "#8d8d8d", k * 0.7), Math.round(24 - 14 * k), 8);
          if (s.on) g += [-22, 4, 26].map((dx, i) => `<g transform="translate(${180 + dx} 194) scale(${i === 1 ? 1.35 : 0.85} ${D.n1((i === 1 ? 1.45 : 0.95) + 0.1 * Math.sin(s.t * 13 + i))})"><path d="M 0 0 C -20 -6 -20 -28 -6 -42 C -4 -34 0 -38 2 -56 C 12 -42 22 -26 16 -10 C 13 -3 7 0 0 0 Z" fill="${m.fl[0]}" stroke="${m.fl[1]}" stroke-width="3"/></g>`).join("") + K.smoke(180, 130, s.t, "#dfe6ea", 4);
          g += `<g data-act="lamp">${A.hit(110, 256, 140, 150)}${A.burner(180, 352, s.on, s.t)}</g>`;
          g += `<g data-act="nose">${A.hit(320, 210, 180, 190)}${D.path("M 410 232 Q 404 290 378 316 Q 364 340 392 344 Q 410 356 428 344 Q 456 340 442 316 Q 416 290 410 232 Z", C.ink, 4, { fill: "#f6c9a0" })}${D.path("M 388 334 q 6 -8 14 0 M 418 334 q 6 -8 14 0", C.ink, 4)}</g>`;
          g += A.tag(410, 384, s.nose[s.m] ? m.smell : "聞聞看", s.nose[s.m] ? "teal" : k >= 1 ? "orange" : null, { size: 25 });
          return g + (k >= 1 ? A.tag(400, 100, m.t, "teal", { size: 26 }) : "");
        },
        anim: (s) => s.on,
        hand: () => [180, 370, 0, -12],
        tasks: (s) => KS.map((k) => [`燒${M[k].n}，聞氣味`, Boolean(s.nose[k])]),
        panel: (s) => H.pick(s, "m", KS.map((k) => [k, `${s.nose[k] ? "✓ " : ""}${M[k].n}`])) + H.row(H.btn("點火", "lamp", null, { kind: "orange", disabled: s.on || s.k[s.m] >= 1 }), H.btn("搧過來聞", "nose", null, { disabled: s.k[s.m] < 1 })),
      },
      {
        name: "氣體溶在水裡",
        ask: "這兩種氣體溶在水裡，是酸性還是鹼性？",
        guess: { opts: ["酸性", "中性", "鹼性"], right: 0, why: "非金屬的氧化物溶在水裡呈酸性，會讓藍色石蕊試紙變紅。" },
        say: (s) => { const d = s.dip[s.g] || {}; return d.blue ? `藍色變<b>紅色</b>，水裡有<b>${M[s.g].acid}</b>，是酸性` : d.red ? "紅色<b>不變</b>。再試藍色試紙" : "把<b>石蕊試紙</b>拖進瓶子裡的水"; },
        svg: (s) => {
          const d = s.dip[s.g] || {};
          let g = A.defs + K.chips("g", KS.map((q) => [q, M[q].ox]), s.g, Object.fromEntries(KS.map((q) => [q, s.dip[q] && s.dip[q].red && s.dip[q].blue])), 8) + A.table(414);
          g += D.path("M 166 300 L 354 300 L 354 392 Q 354 402 344 402 L 176 402 Q 166 402 166 392 Z", "none", 0, { fill: "url(#baWater)", extra: 'opacity=".85"' });
          g += Array.from({ length: 12 }, (_, i) => D.circle(186 + D.rnd(i, 1) * 148, 158 + D.rnd(i, 2) * 126 + 4 * Math.sin(s.t * 2 + i), 6, s.g === "s" ? "#ffe07a" : "#dfe6ea", { extra: 'opacity=".75"' })).join("");
          PAPER.forEach(([k, c, h], i) => {
            if (d[k]) g += K.strip(222 + i * 76, 246, c, k === "blue" ? "#e85a68" : c, { w: 42, h: 120, k: 0.55 });
            else g += A.item(s, k, h, [50, 130], (x, y) => K.strip(x, y - 60, c, "", { w: 42, h: 120 })) + A.text(h[0], 352, k === "red" ? "紅色" : "藍色", { size: 25 });
          });
          return g + K.bottle(260, 92, 196, 312) + A.text(260, 134, M[s.g].ox, { size: 25 }) + (d.red && d.blue ? A.tag(438, 390, "酸性", "orange", { size: 28 }) : "");
        },
        hand: () => [466, 260, -170, 70],
        drags: Object.fromEntries(PAPER.map(([k, , h]) => [k, A.drop(k, h, [140, 130, 240, 290], (s) => { (s.dip[s.g] = s.dip[s.g] || {})[k] = true; })])),
        tasks: (s) => KS.map((k) => [`測完${M[k].ox}的水溶液`, Boolean(s.dip[k] && s.dip[k].red && s.dip[k].blue)]),
        panel: (s) => H.pick(s, "g", KS.map((k) => [k, M[k].ox])) + H.row(H.btn("紅色試紙", "dip", "red"), H.btn("藍色試紙", "dip", "blue")),
      },
      A.sortStep("oxi", OXI, { name: "氧化物分類", ask: "加水以後，石蕊試紙會怎麼變？", lh: 42, done: "金屬氧化物多是<b>鹼性</b>，非金屬氧化物多是<b>酸性</b>" }),
    ],
    sorters: { oxi: OXI },
    tick(s, dt) {
      if (!s.on) return false;
      s.k[s.m] = Math.min(1, s.k[s.m] + dt / 3);
      if (s.k[s.m] >= 1) { s.on = false; return true; }
      return false;
    },
    acts: {
      m(s, k) { s.m = k; s.on = false; },
      lamp(s) { if (s.k[s.m] < 1) s.on = true; },
      nose(s) { if (s.k[s.m] >= 1) s.nose[s.m] = true; },
      g(s, k) { s.g = k; },
      dip(s, k) { (s.dip[s.g] = s.dip[s.g] || {})[k] = true; },
    },
    quiz: [
      { q: "硫粉燃燒產生什麼？", opts: ["二氧化碳", "二氧化硫", "氧化鎂"], a: 1, why: "硫和氧結合成二氧化硫，有刺鼻臭味。", hint: "名稱裡有「硫」的是哪一個？" },
      { q: "二氧化碳溶在水裡，會讓藍色石蕊試紙？", opts: ["變紅", "不變", "變綠"], a: 0, why: "二氧化碳溶於水形成碳酸，呈酸性。", hint: "看步驟 2 的藍色試紙。", at: 1 },
      { q: "酸雨主要是哪些氣體造成的？", opts: ["氧氣和氮氣", "硫氧化物和氮氧化物", "氫氣和氦氣"], a: 1, why: "它們是非金屬氧化物，溶在雨水裡變成酸。", hint: "哪一類氧化物溶在水裡是酸性？" },
      { q: "想聞氣體的味道，正確的做法是？", opts: ["鼻子靠近瓶口用力吸", "用手把氣體搧過來聞", "直接喝一口水溶液"], a: 1, why: "有些氣體有毒或刺激性，要用手搧、輕輕聞。", hint: "怎麼做吸到的氣體最少？", at: 0 },
    ],
    win: "金屬氧化物偏鹼，非金屬氧化物偏酸。",
  });
})(window);
