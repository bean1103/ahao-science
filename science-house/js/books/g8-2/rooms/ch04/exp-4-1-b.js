/** exp-4-1-b.js｜4-1 濃度與反應速率（講義 P.41）｜1 M 和 0.5 M 鹽酸、粒子碰撞、氣體量曲線 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const POW = [430, 90];
  const curve = (k, end) => Array.from({ length: 13 }, (_, i) => [i * 10, end * (1 - Math.exp(-k * i * 10))]);
  const parts = (n, t, x, y, w, h) => Array.from({ length: n }, (_, i) => {
    const tri = (v) => { const m = v % 2; return m > 1 ? 2 - m : m; };
    return [x + tri(D.rnd(i, 1) * 2 + t * (0.25 + D.rnd(i, 3) * 0.3)) * w, y + tri(D.rnd(i, 2) * 2 + t * (0.25 + D.rnd(i, 4) * 0.3)) * h];
  });
  define({
    show: true,
    id: "g8-2-exp-4-1-b",
    code: "CH4 · 4-1B",
    title: "探究實作｜濃度與反應速率",
    subtitle: "對應講義 P.41｜濃鹽酸和稀鹽酸，誰和碳酸鈣反應快？",
    state: () => ({ in: false, g: 0, n: 4, hit: 0, seen: {}, pick: "" }),
    watch: ["put", "n", "pick"],
    steps: [
      {
        name: "兩種濃度比一比",
        ask: "哪一杯鹽酸，產生二氧化碳比較快？",
        guess: { opts: ["1 M（濃）", "0.5 M（稀）", "一樣快"], right: 0, why: "濃度大，氫離子多，和碳酸鈣碰撞的機會就多，所以反應快。" },
        say: (s) => (!s.in ? "把<b>碳酸鈣粉</b>拖過去，兩支同時加 1 g" : s.g < 1 ? "看氣球，<b>哪一個先鼓起來</b>？" : "同樣時間內，濃的產生<b>比較多</b>氣體"),
        svg: (s) => {
          let g = A.defs + D.rect(20, 246, 330, 20, "url(#baWood)", { r: 6 }) + D.rect(20, 384, 330, 20, "url(#baWood)", { r: 6 });
          [["1 M", 100, 1, "#7cc6ea"], ["0.5 M", 270, 0.5, "#bfe3ef"]].forEach(([n, x, k, c]) => {
            const r = 16 + 46 * s.g * k;
            g += D.circle(x, 178 - r - 6, r, "#ff8f7f", { s: C.ink, sw: 3 }) + D.path(`M ${x - 9} 176 L ${x + 9} 176 L ${x} 166 Z`, C.ink, 2, { fill: "#ff8f7f" }) + K.tube(x, 180, { w: 76, h: 214, lv: 0.55, liq: c });
            if (s.in) g += K.pile(x, 388, 52, "#f7f3ea", Math.round(18 - 9 * s.g * k), 6) + (s.g < 1 ? A.bubbles(x - 28, 56, 284, 380, s.t, k === 1 ? 15 : 6) : "");
            g += A.text(x, 430, n, { size: 28, fill: k === 1 ? C.orange : C.teal });
          });
          if (!s.in) g += A.item(s, "put", POW, [116, 74], (x, y) => A.jar(x, y, "碳酸鈣", "#d8d2c4")) + A.text(430, 160, "各 1 g", { size: 25, fill: C.soft });
          else g += A.text(430, 90, `${Math.round(s.g * 30)} 秒`, { size: 40, fill: C.orange });
          return g + A.text(436, 250, "同樣 10 mL", { size: 25 }) + A.text(436, 284, "只有濃度", { size: 25, fill: C.soft }) + A.text(436, 316, "不一樣", { size: 25, fill: C.soft });
        },
        anim: (s) => s.in && s.g < 1,
        hand: () => [440, 110, -200, 180],
        drags: { put: A.drop("put", POW, [30, 130, 320, 280], (s) => { s.in = true; }) },
        tasks: (s) => [["加入碳酸鈣，比較 30 秒", s.g >= 1]],
        panel: (s) => H.btn("兩支同時加碳酸鈣", "put", null, { kind: "orange", disabled: s.in }),
      },
      {
        name: "放大看粒子",
        ask: "粒子變多，碰撞次數會怎樣？",
        guess: { opts: ["變多", "變少", "不變"], right: 0, why: "同樣大的空間裡粒子越多，越容易互相撞到，反應就越快。" },
        say: (s) => (s.seen.hi && s.seen.lo ? "氫離子<b>越多</b>，撞到碳酸鈣的次數<b>越多</b>" : `現在有 <b>${s.n}</b> 個氫離子，按上面換濃度`),
        svg: (s) => {
          let g = A.defs + K.chips("n", [[4, "稀：4 個"], [16, "濃：16 個"]], s.n, { 4: s.seen.lo, 16: s.seen.hi }, 8);
          g += D.rect(10, 76, 500, 268, "rgba(77,185,238,.22)", { r: 16, s: C.line, sw: 4 }) + D.rect(420, 76, 88, 268, "#efe9df", { r: 12, s: C.ink, sw: 3 }) + A.text(464, 200, "碳酸", { size: 26, fill: C.ink }) + A.text(464, 232, "鈣", { size: 26, fill: C.ink });
          parts(s.n, s.t, 32, 100, 372, 220).forEach(([x, y]) => { const hot = x > 388; if (hot) g += D.circle(410, y, 25, "none", { s: C.orange, sw: 5 }); g += D.circle(x, y, 17, hot ? C.orange : "#ff8f7f", { s: C.ink, sw: 2.5 }) + A.text(x, y + 7, "H⁺", { size: 21, fill: C.ink }); });
          return g + A.text(130, 394, "每分鐘撞到", { size: 26, fill: C.soft }) + D.rect(220, 372, 270, 30, "rgba(255,255,255,.1)", { r: 8 }) + D.rect(220, 372, 270 * (s.n / 18), 30, C.orange, { r: 8 }) + A.text(355, 430, s.n > 4 ? "約 4 倍" : "少少的", { size: 25 });
        },
        anim: true,
        hand: () => [390, 44, 0, -12],
        tasks: (s) => [["看稀的", Boolean(s.seen.lo)], ["看濃的", Boolean(s.seen.hi)]],
        panel: (s) => H.row(H.btn("稀：4 個", "n", 4, { active: s.n === 4 }), H.btn("濃：16 個", "n", 16, { active: s.n === 16 })),
      },
      {
        name: "看圖認曲線",
        ask: "哪一條是 1 M（濃）鹽酸的線？",
        say: (s) => (!s.pick ? "點<b>甲</b>或<b>乙</b>" : s.pick === "a" ? "對！甲一開始<b>比較陡</b>，表示反應快" : "再看看，開始的時候，<b>誰上升得比較快</b>？"),
        svg: (s) => A.defs + A.chart({ x: 70, y: 48, w: 420, h: 270, xmax: 120, ymax: 120, xt: [30, 60, 90, 120], yt: [], xl: "時間（秒）", yl: "二氧化碳的量", series: [{ pts: curve(0.05, 100), color: s.pick === "a" ? C.orange : C.teal }, { pts: curve(0.018, 100), color: s.pick === "b" ? C.orange : "#c9a6ff" }] }) + `<g data-act="pick" data-v="a">${A.hit(120, 70, 90, 80)}${D.circle(160, 90, 26, C.teal, { s: "#fff", sw: 3 })}${A.text(160, 100, "甲", { size: 27, fill: C.ink })}</g><g data-act="pick" data-v="b">${A.hit(210, 200, 90, 80)}${D.circle(256, 236, 26, "#c9a6ff", { s: "#fff", sw: 3 })}${A.text(256, 246, "乙", { size: 27, fill: C.ink })}</g>` + A.text(260, 422, "兩杯的氫離子都夠用，最後產生的量一樣多", { size: 21, fill: C.soft }),
        hand: () => [160, 98, 0, -12],
        tasks: (s) => [["選出濃鹽酸的曲線", s.pick === "a"]],
        panel: (s) => H.row(H.btn("甲", "pick", "a", { active: s.pick === "a" }), H.btn("乙", "pick", "b", { active: s.pick === "b" })),
      },
    ],
    tick(s, dt) { if (s.step === 0 && s.g < 1) { s.g = Math.min(1, s.g + dt / 4); return s.g >= 1; } return false; },
    acts: {
      put(s) { s.in = true; },
      n(s, v) { s.n = Number(v); s.seen[s.n > 4 ? "hi" : "lo"] = true; },
      pick(s, v) { s.pick = v; },
    },
    quiz: [
      { q: "鹽酸濃度越大，和碳酸鈣反應越快，是因為？", opts: ["粒子碰撞的機會變多", "粒子變大了", "溫度變低了"], a: 0, why: "同樣體積裡氫離子比較多，碰撞次數增加。", hint: "回想步驟 2 的氫離子。", at: 1 },
      { q: "線香在純氧裡燒得比在空氣中旺，是因為？", opts: ["純氧比較冷", "氧氣的濃度比較大", "純氧會發光"], a: 1, why: "空氣中只有約五分之一是氧氣。", hint: "哪一邊的氧氣比較多？" },
      { q: "做這個實驗時，兩支試管應該不同的是？", opts: ["碳酸鈣的質量", "鹽酸的體積", "鹽酸的濃度"], a: 2, why: "想知道濃度的影響，就只改變濃度。", hint: "我們要比較的是哪一個變因？", at: 0 },
      { q: "0.5 M 的鹽酸 10 mL，可以怎麼用 1 M 鹽酸配？", opts: ["1 M 鹽酸 5 mL 加水 5 mL", "1 M 鹽酸 10 mL 加水 5 mL", "1 M 鹽酸 10 mL 不加水"], a: 0, why: "體積變兩倍，濃度變一半。", hint: "講義的 B 試管就是這樣做的。" },
    ],
    win: "濃度越大，碰撞越多，反應越快。",
  });
})(window);
