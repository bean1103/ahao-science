/**
 * exp-1-3-b.js｜1-3 顯微鏡的使用（任務 4～6，講義 P.21）｜看圖動手版
 * 換低倍和高倍物鏡 → 開關光圈 → 轉粗、細調節輪找到清楚的影像
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = global.ScienceHouse.BioArt;
  const blur = (s) => Math.abs(s.coarse - 50) * 0.16 + Math.abs(s.fine - 50) * 0.07;
  const lim = (v) => Math.max(0, Math.min(100, v));
  const see = (s) => { if (s.m.c && s.m.f && blur(s) <= 0.8) s.clear = true; };
  const knob = (k, cx) => ({
    start(s, x) { s.gx = x; s.v0 = s[k]; },
    move(s, x) { s[k] = lim(Math.round(s.v0 + (x - s.gx) * 0.4)); s.m[k[0]] = true; see(s); },
  });
  const wheel = (name, x, y, r, v, col, label) => `<g data-drag="${name}">${A.hit(x - r - 14, y - r - 10, r * 2 + 28, r * 2 + 20)}${D.circle(x, y, r, col, { s: C.ink, sw: 5 })}${[0, 1, 2, 3, 4, 5].map((i) => { const a = ((i * 60 + v * 6) * Math.PI) / 180; return D.line(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, C.ink, 4); }).join("")}${A.text(x, y + 9, label, { size: 25, fill: C.ink })}</g>`;

  define({
    show: true,
    id: "g7-1-exp-1-3-b",
    code: "CH1 · 1-3B",
    title: "探究實作｜倍率、光圈和調節輪",
    subtitle: "對應講義 P.21 任務 4～6｜低倍和高倍差在哪？光圈和調節輪怎麼用？",
    state: () => ({ see4: false, see10: false, ap: 5, lo: false, hi: false, coarse: 18, fine: 24, m: {}, clear: false }),
    watch: ["look"],
    steps: [
      {
        name: "低倍和高倍",
        ask: "換成高倍物鏡，看到的會怎樣？",
        guess: { opts: ["變大、也變亮", "變大、但變暗", "變小、但變亮"], right: 1, why: "倍率越高，影像越大，但是看到的範圍變小，視野也變暗。" },
        say: (s) => (s.see4 && s.see10 ? "高倍：細胞<b>變大、變少</b>，視野<b>變暗</b>" : "點下面的<b>物鏡</b>，看看視野"),
        svg: (s) => {
          let g = A.defs;
          g += s.see4 ? B.field("f4", 134, 134, 116, B.onion(134, 134, 0.55, true, 4)) : B.empty(134, 134, 116);
          g += s.see10 ? B.field("f10", 386, 134, 116, B.onion(386, 134, 1.38, true, 2), { dim: 0.42 }) : B.empty(386, 134, 116);
          [["4", 134, 84, "#e8614f", s.see4, "亮、小、多"], ["10", 386, 118, "#ffd84a", s.see10, "暗、大、少"]].forEach(([k, x, h, c, on, t]) => {
            g += `<g data-act="look" data-v="${k}">${A.hit(x - 90, 270, 180, 166)}${B.lens(x - 44, 282, h, c)}${A.text(x + 34, 330, `${k}X`, { size: 38, fill: on ? C.teal : C.orange })}</g>` + (on ? A.tag(x + 46, 384, t, "teal", { size: 22 }) : "");
          });
          return g;
        },
        hand: () => [94, 340, 0, -12],
        tasks: (s) => [["用 4X 物鏡看", s.see4], ["用 10X 物鏡看", s.see10]],
        panel: (s) => H.row(H.btn("4X 物鏡", "look", "4", { active: s.see4 }), H.btn("10X 物鏡", "look", "10", { active: s.see10 })),
      },
      {
        name: "光圈",
        ask: "光圈開大一點，視野會怎樣？",
        guess: { opts: ["變亮", "變暗", "影像變大"], right: 0, why: "光圈越大，進來的光越多，視野越亮。影像大小不會變。" },
        say: (s) => (s.ap >= 9 ? "光圈<b>最大</b>，視野<b>最亮</b>" : s.ap <= 2 ? "光圈<b>最小</b>，視野<b>很暗</b>" : "左右拖<b>橘色圓點</b>，開關光圈"),
        svg: (s) => {
          const r = 8 + s.ap * 7;
          let g = A.defs + B.field("fa", 158, 200, 146, B.onion(158, 200, 0.9, true), { dim: 0.78 - s.ap * 0.078 });
          g += D.circle(414, 200, 92, "#2d3b45", { s: C.ink, sw: 5 }) + Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return D.line(414 + Math.cos(a) * r, 200 + Math.sin(a) * r, 414 + Math.cos(a + 0.5) * 90, 200 + Math.sin(a + 0.5) * 90, "#5f7886", 3); }).join("") + D.circle(414, 200, r, "#ffe98a", { s: "#fff", sw: 4 });
          g += `<g data-drag="ap">${A.hit(414, 150, 106, 100)}${D.circle(414 + r, 200, 17, C.orange, { s: "#fff", sw: 4 })}</g>`;
          return g + A.text(158, 392, "看到的視野", { size: 25, fill: C.soft }) + A.text(414, 338, "光圈", { size: 27 });
        },
        hand: (s) => [414 + 8 + s.ap * 7, 214, 30, 0],
        drags: { ap: { move(s, x) { s.ap = Math.max(1, Math.min(10, Math.round((x - 422) / 7))); if (s.ap <= 2) s.lo = true; if (s.ap >= 9) s.hi = true; } } },
        tasks: (s) => [["把光圈關到最小", s.lo], ["把光圈開到最大", s.hi]],
        panel: (s) => H.slider(s, "ap", "光圈大小", 1, 10, 1, ""),
      },
      {
        name: "調節輪",
        ask: "轉哪個輪，載物台會明顯動？",
        guess: { opts: ["粗調節輪", "細調節輪", "都會"], right: 0, why: "粗調節輪讓載物台大幅升降，先找到影像；細調節輪幾乎看不出移動，只把影像調得更清楚。" },
        say: (s) => (blur(s) <= 0.8 ? "<b>清楚了！</b>先轉粗的，再轉細的" : !s.m.c ? "左右拖<b>粗</b>調節輪，看載物台" : Math.abs(s.coarse - 50) > 5 ? "繼續轉<b>粗</b>，找到比較清楚的地方" : "再左右拖<b>細</b>調節輪，調到最清楚"),
        svg: (s) => {
          const y = 176 + (50 - s.coarse) * 1.5 + (50 - s.fine) * 0.04;
          let g = A.defs + B.field("ff", 372, 172, 140, B.onion(372, 172, 1.15, true, 2), { blur: Math.min(9, blur(s) * 1.5) });
          g += D.line(192, 14, 192, 276, "#8fa7b4", 14) + D.line(192, 40, 100, 40, "#8fa7b4", 14) + B.lens(100, 30, 78, "#ffd84a") + A.text(50, 78, "10X", { size: 24 }) + D.rect(24, y, 168, 16, "#4a606e", { r: 4, s: C.ink, sw: 3 }) + D.rect(62, y - 9, 80, 9, "#d6f3ff", { r: 2, s: C.ink, sw: 2 }) + A.text(98, y + 42, "載物台", { size: 23, fill: C.orange });
          g += wheel("coarse", 96, 366, 54, s.coarse, "#e9f1f5", "粗") + wheel("fine", 228, 378, 38, s.fine, "#ffd84a", "細");
          return g + (blur(s) <= 0.8 ? A.tag(400, 372, "很清楚", "teal", { size: 28 }) : A.tag(400, 372, blur(s) > 3 ? "很模糊" : "有點模糊", null, { size: 28 }));
        },
        hand: () => [86, 400, 60, 0],
        drags: { coarse: knob("coarse"), fine: knob("fine") },
        tasks: (s) => [["轉粗調節輪", Boolean(s.m.c)], ["轉細調節輪", Boolean(s.m.f)], ["調到清楚", s.clear]],
        panel: (s) => H.slider(s, "coarse", "粗調節輪", 0, 100, 1, "") + H.slider(s, "fine", "細調節輪", 0, 100, 1, ""),
      },
    ],
    onInput(s, k) { if (k === "ap") { if (s.ap <= 2) s.lo = true; if (s.ap >= 9) s.hi = true; } else { s.m[k[0]] = true; see(s); } },
    acts: { look(s, v) { s[`see${v}`] = true; } },
    quiz: [
      { q: "目鏡和光圈都一樣，4X 和 10X 物鏡哪個比較亮？", opts: ["4X", "10X", "一樣亮"], a: 0, why: "低倍視野比較亮。", hint: "回步驟 1 比較兩個圓。", at: 0 },
      { q: "目鏡一樣，哪支物鏡看到的影像比較大？", opts: ["4X", "10X", "一樣大"], a: 1, why: "倍率越高，影像越大，看到的細胞越少。", hint: "哪個圓裡的細胞比較大？", at: 0 },
      { q: "倍率不變，視野太暗要怎麼辦？", opts: ["把光圈開大", "把光圈關小", "轉細調節輪"], a: 0, why: "光圈開大，進光量變多。", hint: "步驟 2 光圈大小和亮度的關係。", at: 1 },
      { q: "轉細調節輪時，載物台看起來？", opts: ["明顯升降", "幾乎沒有動"], a: 1, why: "細調節輪移動很少，用來把影像調清楚。", hint: "回步驟 3 再轉一次細調節輪。", at: 2 },
    ],
    win: "先低倍、再高倍；先粗調、再細調。",
  });
})(window);
