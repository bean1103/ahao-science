/**
 * exp-6-1-b.js｜6-1 探究實作：動物的呼吸系統與運作（講義 P.181–183）｜看圖動手版
 * 拉寶特瓶底膜看氣球 → 用針筒把空氣打進豬肺 → 豬肺和里肌肉放進水裡
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const MEAT = { lung: [90, 90, "豬肺", "#f4a9b0"], pork: [90, 270, "里肌肉", "#d9606a"] };
  const mark = (s) => { if (s.d >= 85) s.inh = true; if (s.d <= 15 && s.inh) s.exh = true; };
  const mark2 = (s) => { if (s.p <= 15) s.push = true; if (s.p >= 85 && s.push) s.pull = true; }; // p：活塞位置，100 拉到底、0 壓到底
  const lungArt = (x, y, k, c) => `<g transform="translate(${D.n1(x)} ${D.n1(y)}) scale(${D.n1(k * 100) / 100})"><path d="M -44 8 Q -50 -30 -14 -34 Q 28 -42 46 -10 Q 54 22 24 32 Q -34 40 -44 8 Z" fill="${c}" stroke="${C.ink}" stroke-width="4"/>${[[-20, -8], [4, -18], [22, 4], [-6, 14], [-28, 12]].map(([a, b]) => D.circle(a, b, 5, "rgba(255,255,255,.55)")).join("")}</g>`;
  const porkArt = (x, y) => `<g transform="translate(${D.n1(x)} ${D.n1(y)})"><path d="M -46 -16 Q -10 -34 40 -22 Q 56 4 38 24 Q -8 36 -44 22 Q -56 4 -46 -16 Z" fill="#d9606a" stroke="${C.ink}" stroke-width="4"/><path d="M -30 -10 Q 0 -2 30 -12 M -32 10 Q 4 18 30 8" stroke="#f7c4c4" stroke-width="5" fill="none"/></g>`;

  /** 整副豬肺：從氣管分岔處 (0, 0) 往下長，a 是打進去的空氣量 0~1 */
  const lungPair = (x, y, a) => {
    const lobe = "M 8 -4 Q 30 -30 58 4 Q 92 56 86 124 Q 82 152 52 142 Q 22 130 10 98 Q 2 50 8 -4 Z";
    const sac = [[34, 22, 0.15], [58, 48, 0.3], [30, 62, 0.45], [64, 88, 0.6], [40, 104, 0.75], [68, 122, 0.9]];
    const side = (d) => `<g transform="translate(${D.n1(d * 4)} 0) scale(${D.n1(d * (62 + a * 60)) / 100} ${D.n1(74 + a * 56) / 100})"><path d="${lobe}" fill="${a > 0.5 ? "#f7b3b8" : "#e8939c"}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>${sac.map(([cx, cy, k]) => D.circle(cx, cy, a >= k ? 10 : 5, a >= k ? "#ffffff" : "rgba(255,255,255,.4)", { extra: `opacity="${a >= k ? 0.9 : 0.6}"` })).join("")}</g>`;
    return `<g transform="translate(${x} ${y})">${side(-1)}${side(1)}</g>`;
  };

  define({
    show: true,
    id: "g7-1-exp-6-1-b",
    code: "CH6 · 6-1B",
    title: "探究實作｜呼吸系統與運作",
    subtitle: "對應講義 P.181–183｜肺自己不會動，是誰讓它變大變小？",
    state: () => ({ d: 50, inh: false, exh: false, p: 100, pull: false, push: false, wat: {} }),
    steps: [
      {
        name: "呼吸模型",
        ask: "橫膈往下拉，裡面的氣球會？",
        guess: { opts: ["變大", "變小", "不變"], right: 0, why: "空間變大、壓力變小，外面的空氣就進到氣球裡，這就是吸氣。" },
        say: (s) => (s.exh ? "往下是<b>吸氣</b>，往上是<b>呼氣</b>" : s.inh ? "吸氣了！再把底膜<b>往上推</b>" : "把下面的<b>底膜</b>往下拉"),
        svg: (s) => {
          const k = 0.62 + (s.d / 100) * 0.62;
          const y = 292 + (s.d - 50) * 1.3;
          let g = A.defs + D.path(`M 170 330 L 170 150 Q 170 104 226 84 L 226 40 L 294 40 L 294 84 Q 350 104 350 150 L 350 330`, C.line, 6, { fill: "rgba(214,243,255,.14)" });
          g += D.path("M 260 14 L 260 116 M 260 116 L 214 150 M 260 116 L 306 150", C.ink, 17) + D.path("M 260 14 L 260 116 M 260 116 L 214 150 M 260 116 L 306 150", "#e9f1f5", 10);
          g += [214, 306].map((x) => `<ellipse cx="${x}" cy="${D.n1(150 + 46 * k)}" rx="${D.n1(35 * k)}" ry="${D.n1(48 * k)}" fill="#ff8f9c" stroke="${C.ink}" stroke-width="4"/>`).join("");
          g += `<g data-drag="film">${A.hit(130, 240, 260, 190)}${D.path(`M 170 330 Q 180 ${D.n1(y)} 260 ${D.n1(y)} Q 340 ${D.n1(y)} 350 330`, C.ink, 17)}${D.path(`M 170 330 Q 180 ${D.n1(y)} 260 ${D.n1(y)} Q 340 ${D.n1(y)} 350 330`, C.orange, 10)}${D.circle(260, y + 8, 19, C.orange, { s: C.ink, sw: 4 })}</g>`;
          const st = s.d > 60 ? ["吸氣", "↓ 空氣進來"] : s.d < 40 ? ["呼氣", "↑ 空氣出去"] : null;
          if (st) g += A.tag(424, 50, st[0], s.d > 60 ? "teal" : "orange", { size: 32 }) + A.text(424, 104, st[1], { size: 25 });
          return g + A.text(78, 202, "氣球＝肺", { size: 25, fill: "#ffb3bc" }) + A.text(78, 300, "底膜", { size: 25, fill: C.orange }) + A.text(78, 334, "＝橫膈", { size: 25, fill: C.orange }) + A.text(436, 220, "瓶子", { size: 25, fill: C.soft }) + A.text(436, 254, "＝胸腔", { size: 25, fill: C.soft });
        },
        hand: () => [264, 316, 0, 70],
        drags: { film: { start(s, x, y) { s.gy = y; s.v0 = s.d; }, move(s, x, y) { s.d = Math.max(0, Math.min(100, Math.round(s.v0 + (y - s.gy) / 1.3))); mark(s); } } },
        tasks: (s) => [["往下拉，看吸氣", s.inh], ["往上推，看呼氣", s.exh]],
        panel: (s) => H.slider(s, "d", "橫膈的位置（大＝往下）", 0, 100, 1, "") + H.row(H.btn("往下拉", "film", 100), H.btn("往上推", "film", 0)),
      },
      {
        name: "針筒豬肺",
        ask: "把針筒的空氣打進豬肺，豬肺會？",
        guess: { opts: ["變大", "變小", "不變"], right: 0, why: "空氣從氣管跑進豬肺裡的許多小氣囊（肺泡），把肺撐大。" },
        say: (s) => (s.p < 40 ? (s.pull ? "空氣進到豬肺，豬肺<b>變大</b>" : "豬肺<b>變大</b>了！再把活塞<b>往右拉</b>") : s.p > 60 && s.pull ? "空氣被抽回針筒，豬肺<b>變小</b>" : "把<b>活塞</b>往左壓，把空氣<b>打進豬肺</b>"),
        svg: (s) => {
          const x = 290 + s.p; // 活塞頭
          const air = 1 - s.p / 100;
          const tube = "M 268 106 L 158 106 Q 134 106 134 130 L 134 196";
          let g = A.defs + lungPair(134, 200, air) + D.path(tube, C.ink, 27) + D.path(tube, "#e9f1f5", 19);
          g += [140, 158, 176].map((y) => D.line(126, y, 142, y, "#b3c4cd", 4)).join(""); // 氣管的軟骨環
          g += D.rect(264, 97, 20, 18, "#dcebf5", { r: 3, s: C.ink, sw: 3 }) + D.rect(282, 66, 132, 80, "rgba(214,243,255,.16)", { r: 10, s: C.line, sw: 6 });
          // 針筒裡的空氣：活塞往左壓，留在筒裡的就變少
          g += Array.from({ length: 10 }, (_, i) => [298 + i * 9.6, 86 + (i % 3) * 20]).filter(([cx]) => cx < x - 6).map(([cx, cy]) => D.circle(cx, cy, 5, "#fff", { extra: 'opacity=".85"' })).join("");
          g += `<g data-drag="pist">${A.hit(x - 14, 40, 142, 134)}${D.rect(x, 72, 18, 68, "#33424d", { r: 6, s: C.ink, sw: 3 })}${D.rect(x + 18, 96, 88, 20, "#c9d5dc", { s: C.ink, sw: 3 })}${D.rect(x + 104, 62, 18, 88, C.orange, { r: 8, s: C.ink, sw: 4 })}</g>`;
          const st = s.p < 40 ? ["豬肺變大", "teal", "← 空氣進去"] : s.p > 60 && s.pull ? ["豬肺變小", "orange", "空氣出來 →"] : null;
          if (st) g += A.tag(390, 286, st[0], st[1], { size: 32 }) + A.text(390, 342, st[2], { size: 26 });
          return g + A.text(196, 82, "氣管", { size: 25, fill: C.soft }) + A.text(348, 46, "針筒", { size: 25, fill: C.soft }) + A.text(390, 206, "← 壓　　拉 →", { size: 28, fill: C.orange }) + A.text(134, 348 + air * 76, "豬肺", { size: 28, fill: "#ffb3bc" });
        },
        hand: (s) => (s.push ? [404 + s.p, 120, 60, 0] : [404 + s.p, 120, -70, 0]),
        drags: { pist: { start(s, x) { s.gx = x; s.v0 = s.p; }, move(s, x) { s.p = Math.max(0, Math.min(100, Math.round(s.v0 + x - s.gx))); mark2(s); } } },
        tasks: (s) => [["壓活塞，把空氣打進豬肺", s.push], ["拉活塞，把空氣抽出來", s.pull]],
        panel: (s) => H.slider(s, "p", "活塞的位置（小＝壓進去）", 0, 100, 1, "") + H.row(H.btn("打氣進去", "pist", 0), H.btn("抽氣出來", "pist", 100)),
      },
      {
        name: "放進水裡",
        ask: "豬肺和里肌肉，哪個會浮起來？",
        guess: { opts: ["豬肺", "里肌肉", "都會沉"], right: 0, why: "豬肺像海綿，裡面有很多空氣，所以會浮。里肌肉是實心的肌肉，會沉。" },
        say: (s) => (s.wat.lung && s.wat.pork ? "豬肺裡有<b>很多空氣</b>，所以浮起來" : "把<b>豬肺</b>和<b>里肌肉</b>拖進水裡"),
        svg: (s) => {
          let g = A.defs + A.table(410) + A.water(204, 290, 150, 406);
          if (s.wat.lung) g += lungArt(286, 146, 1.05, "#f4a9b0") + A.tag(286, 62, "浮起來", "teal", { size: 29 });
          if (s.wat.pork) g += porkArt(406, 374) + A.tag(406, 306, "沉下去", "orange", { size: 29 });
          g += A.glass(204, 290, 100, 406);
          Object.entries(MEAT).forEach(([k, [x, y, name]]) => { if (!s.wat[k]) g += A.item(s, k, [x, y], [116, 84], (a, b) => (k === "lung" ? lungArt(a, b, 1.05, "#f4a9b0") : porkArt(a, b))) + A.text(x, y + 82, name, { size: 27 }); });
          return g;
        },
        hand: (s) => (s.wat.lung ? [96, 296, 230, -20] : [96, 110, 200, 90]),
        drags: Object.fromEntries(Object.entries(MEAT).map(([k, [x, y]]) => [k, A.drop(k, [x, y], [196, 40, 310, 390], (s) => { s.wat[k] = true; })])),
        tasks: (s) => [["兩個都放進水裡", Boolean(s.wat.lung && s.wat.pork)]],
        panel: (s) => H.row(H.btn("放豬肺", "wat", "lung", { disabled: Boolean(s.wat.lung) }), H.btn("放里肌肉", "wat", "pork", { disabled: Boolean(s.wat.pork) })),
      },
    ],
    onInput(s) { mark(s); mark2(s); },
    acts: { film(s, v) { s.d = v; mark(s); }, pist(s, v) { s.p = v; mark2(s); }, wat(s, k) { s.wat[k] = true; } },
    quiz: [
      { q: "橫膈往下降，肺會？", opts: ["變大", "變小"], a: 0, why: "胸腔變大，肺也跟著變大。", hint: "回步驟 1，把底膜往下拉。", at: 0 },
      { q: "橫膈往下降，空氣會？", opts: ["吸進來", "呼出去"], a: 0, why: "胸腔壓力變小，外面的空氣就進來了。", hint: "看模型上面的箭頭。", at: 0 },
      { q: "肺自己會用力變大變小嗎？", opts: ["不會，肺沒有肌肉", "會，像心臟一樣"], a: 0, why: "肺要靠橫膈和肋骨改變胸腔的大小。", hint: "豬肺和里肌肉摸起來一樣嗎？" },
    ],
    win: "深吸一口氣，感覺肚子上方的橫膈往下降。",
  });
})(window);
