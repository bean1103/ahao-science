/** exp-6-3-c.js｜6-3 帕斯卡原理與大氣壓力（講義 P.59–61）｜大小針筒、杯蓋托水、托里切利的水銀柱 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const ANG = { down: ["杯口朝下", 180], side: ["杯口朝旁", 90], tilt: ["斜斜的", 135] };
  const TUBE = { std: ["直立", 0, 26], wide: ["粗管子", 0, 50], lean: ["傾斜", 28, 26] };
  const PH = 226;
  define({
    show: true,
    id: "g8-2-exp-6-3-c",
    code: "CH6 · 6-3C",
    title: "探究實作｜帕斯卡原理與大氣壓力",
    subtitle: "對應講義 P.59–61｜小力量舉起大重量，空氣托住一杯水",
    state: () => ({ n: 0, y: 0, ok: false, ang: "", aseen: {}, tu: "std", tseen: {} }),
    watch: ["n", "ang", "tu"],
    steps: [
      {
        name: "大小針筒",
        ask: "小針筒壓 1 個砝碼，大針筒能頂起幾個？",
        guess: { opts: ["1 個", "2 個", "4 個"], right: 2, why: "壓力傳到每個地方都一樣大。大活塞面積是 4 倍，受到的力就是 4 倍。" },
        say: (s) => (s.n === 0 ? "點<b>＋砝碼</b>，放到大針筒上，直到兩邊平衡" : s.n < 4 ? "大針筒還會<b>往上升</b>，再放一個" : s.n === 4 ? "<b>4 個</b>剛好平衡，1 個就頂得住 4 個" : "太重了，大針筒<b>往下掉</b>"),
        svg: (s) => {
          const u = s.y;
          let g = A.defs + A.table(410);
          const yb = 220 - u * 14;
          const ys = 220 + u * 56;
          g += D.path(`M 92 ${ys} L 142 ${ys} L 142 340 L 300 340 L 300 ${yb} L 400 ${yb} L 400 400 L 92 400 Z`, "none", 0, { fill: "url(#baWater)" });
          g += D.path("M 92 130 L 92 400 L 400 400 L 400 130 M 142 130 L 142 340 L 300 340 L 300 130", C.line, 5);
          g += D.rect(94, ys - 16, 46, 16, "#3b4a52", { r: 3 }) + D.rect(108, ys - 80, 18, 64, "url(#baSteel)", { r: 3 }) + D.rect(84, ys - 90, 66, 12, "url(#baSteel)", { r: 4 }) + K.block(117, ys - 90, 48, 38, "#c9b24a", "50", 22);
          g += D.rect(302, yb - 16, 96, 16, "#3b4a52", { r: 3 }) + D.rect(336, yb - 60, 28, 44, "url(#baSteel)", { r: 3 }) + D.rect(296, yb - 70, 108, 12, "url(#baSteel)", { r: 4 });
          for (let i = 0; i < s.n; i += 1) g += K.block(324 + (i % 2) * 52, yb - 70 - Math.floor(i / 2) * 36, 48, 36, "#c9b24a", "50", 22);
          g += A.text(200, 180, "面積 1", { size: 25, fill: C.teal }) + A.text(462, 280, "面積 4", { size: 25, fill: C.teal }) + D.arrow(170, 372, 280, 372, C.orange, 7) + A.text(224, 326, "壓力相同", { size: 24, fill: C.orange });
          return g + `<g transform="translate(0 0)">${K.btn("n", 462, 340, 100, "＋砝碼", s.n >= 6, 1)}</g>` + (s.n === 4 ? A.tag(200, 40, "50 gw 頂住 200 gw", "orange", { size: 26 }) : "");
        },
        anim: (s) => Math.abs(s.y - Math.max(-1.6, Math.min(1.6, (4 - s.n) * 0.4))) > 0.01,
        hand: () => [462, 346, 0, -12],
        tasks: (s) => [["放到兩邊剛好平衡", s.n === 4]],
        panel: (s) => H.row(H.btn("大針筒＋1 個", "n", 1, { kind: "orange", disabled: s.n >= 6 }), H.btn("拿掉 1 個", "n", -1, { disabled: s.n === 0 })) + H.table(["", "小針筒", "大針筒"], [["面積", "1", "4"], ["重量", "50 gw", `${s.n * 50} gw`]]),
      },
      {
        name: "杯蓋托水",
        ask: "裝滿水的杯子蓋上薄板，倒過來會漏嗎？",
        guess: { opts: ["板子掉下來，水流光", "板子不會掉"], right: 1, why: "空氣從下面往上壓住薄板，大氣壓力大到能托住整杯水。" },
        say: (s) => (!s.ang ? "點下面的<b>方向</b>，把杯子轉過去" : Object.keys(s.aseen).length < 3 ? "沒有掉！再試<b>別的方向</b>" : "每個方向都不會掉，大氣壓力<b>來自四面八方</b>"),
        svg: (s) => {
          const a = s.ang ? ANG[s.ang][1] : 0;
          const r = (a * Math.PI) / 180;
          let g = A.defs + `<g transform="rotate(${a} 260 180)">${D.path("M 200 110 L 320 110 L 308 262 L 212 262 Z", C.line, 5, { fill: "url(#baWater)" })}${D.rect(180, 96, 160, 13, "#f2f7fa", { r: 4, s: C.ink, sw: 3 })}</g>`;
          if (s.ang) g += [-48, 0, 48].map((o) => { const px = Math.sin(r); const py = -Math.cos(r); const cx = 260 + px * 90 + py * o; const cy = 180 + py * 90 - px * o; return D.arrow(cx + px * 58, cy + py * 58, cx + px * 6, cy + py * 6, C.orange, 9); }).join("") + A.text(s.ang === "down" ? 400 : 110, 306, "大氣壓力", { size: 27, fill: C.orange });
          else g += A.text(260, 66, "塑膠薄板", { size: 26, fill: C.soft });
          return g + K.chips("ang", Object.keys(ANG).map((k) => [k, ANG[k][0]]), s.ang, s.aseen, 366, { h: 60, size: 25 });
        },
        hand: () => [90, 402, 0, -12],
        tasks: (s) => [[`三個方向都試過（${Object.keys(s.aseen).length}/3）`, Object.keys(s.aseen).length === 3]],
        panel: (s) => `<div class="kit-three">${Object.keys(ANG).map((k) => H.btn(ANG[k][0], "ang", k, { active: s.ang === k })).join("")}</div>`,
      },
      {
        name: "水銀柱",
        ask: "管子傾斜或變粗，水銀柱會變高嗎？",
        guess: { opts: ["會變高", "會變低", "垂直高度不變"], right: 2, why: "大氣壓力托住的水銀，垂直高度都是 76 公分，和管子的粗細、傾斜無關。" },
        say: (s) => (Object.keys(s.tseen).length < 3 ? "點上面三種<b>管子</b>，看水銀的垂直高度" : "都是 <b>76 公分</b>，這就是 1 大氣壓"),
        svg: (s) => {
          const [, a, w] = TUBE[s.tu];
          const base = 356;
          const L = PH / Math.cos((a * Math.PI) / 180);
          let g = A.defs + K.chips("tu", Object.keys(TUBE).map((k) => [k, TUBE[k][0]]), s.tu, s.tseen, 8) + A.table(414);
          g += D.path("M 70 356 L 330 356 L 330 396 Q 330 404 322 404 L 78 404 Q 70 404 70 396 Z", "none", 0, { fill: "url(#baSteel)" }) + D.path("M 66 326 L 70 396 Q 70 406 80 406 L 320 406 Q 330 406 330 396 L 334 326", C.line, 4.5);
          g += `<g transform="translate(160 ${base}) rotate(${a})">${D.rect(-w / 2, -L, w, L + 26, "url(#baSteel)", { r: 0 })}${D.path(`M ${-w / 2} 26 L ${-w / 2} -272 Q ${-w / 2} -286 0 -286 Q ${w / 2} -286 ${w / 2} -272 L ${w / 2} 26`, C.line, 4.5)}</g>`;
          g += D.line(60, base - PH, 440, base - PH, C.orange, 3, 'stroke-dasharray="9 8"') + D.line(330, base, 440, base, C.orange, 3, 'stroke-dasharray="9 8"') + D.arrow(410, base - 100, 410, base - PH + 4, C.orange, 5) + D.arrow(410, base - 130, 410, base - 4, C.orange, 5) + D.rect(362, base - 138, 96, 44, "#0d2230", { r: 8 }) + A.text(410, base - 106, "76 cm", { size: 28, fill: C.orange });
          return g + [100, 250, 290].map((x) => D.arrow(x, 296, x, 344, "#8fdcff", 6)).join("") + A.text(284, 282, "大氣", { size: 23, fill: "#8fdcff" }) + A.text(a ? 420 : 236, 100, "真空", { size: 23, fill: C.soft });
        },
        hand: () => [260, 40, 0, -12],
        tasks: (s) => [[`三種管子都看過（${Object.keys(s.tseen).length}/3）`, Object.keys(s.tseen).length === 3]],
        panel: (s) => `<div class="kit-three">${Object.keys(TUBE).map((k) => H.btn(TUBE[k][0], "tu", k, { active: s.tu === k })).join("")}</div>`,
      },
    ],
    tick(s, dt) { const to = Math.max(-1.6, Math.min(1.6, (4 - s.n) * 0.4)); s.y += (to - s.y) * Math.min(1, dt * 5); return false; },
    acts: {
      n(s, v) { s.n = Math.max(0, Math.min(6, s.n + Number(v))); },
      ang(s, k) { s.ang = k; s.aseen[k] = true; },
      tu(s, k) { s.tu = k; s.tseen[k] = true; },
    },
    quiz: [
      { q: "用油壓機舉起汽車，汽車應該放在哪一個活塞？", opts: ["小活塞", "大活塞"], a: 1, why: "大活塞得到的力比較大，小活塞只要出小小的力。", hint: "看步驟 1，哪一邊頂得住 4 個砝碼？", at: 0 },
      { q: "密閉液體裡，壓力傳到大小活塞時？", opts: ["壓力大小相同", "大活塞的壓力較大", "小活塞的壓力較大"], a: 0, why: "這就是帕斯卡原理。相同的是壓力，不同的是力。", hint: "圖裡橘色的字寫了什麼？", at: 0 },
      { q: "杯子朝各個方向，薄板都不會掉，表示大氣壓力？", opts: ["只有向下", "各個方向都有", "只有向上"], a: 1, why: "空氣從四面八方壓著我們。", hint: "看步驟 2 的橘色箭頭。", at: 1 },
      { q: "1 大氣壓能托住多高的水銀柱？", opts: ["76 公分", "76 公尺", "10 公分"], a: 0, why: "托里切利用水銀柱測出來的。", hint: "看步驟 3 的標示。", at: 2 },
    ],
    win: "壓力傳到每個地方都一樣，空氣也一直壓著我們。",
  });
})(window);
