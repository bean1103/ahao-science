/**
 * exp-2-3.js｜2-3 探究實作：推牆體驗（講義 P.46–47）｜看圖動手版
 * 穿溜冰鞋推牆，看人往哪裡跑、兩個力一不一樣大
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const LV = { touch: ["輕輕放", 0, 0, "沒有用力，人<b>不會動</b>"], light: ["輕輕推", 15, 85, "你推牆，<b>牆也推你</b>"], hard: ["用力推", 35, 215, "推得越大力，自己<b>退得越遠</b>"] };

  define({
    show: true,
    id: "g9-1-exp-2-3",
    code: "CH2 · 2-3",
    title: "探究實作｜推牆體驗",
    subtitle: "對應講義 P.46–47｜你推牆的時候，牆也在推你",
    state: () => ({ k: "", p: 0, on: false, seen: {} }),
    watch: ["push"],
    steps: [
      {
        name: "推牆",
        ask: "穿溜冰鞋推牆，會怎樣？",
        guess: { opts: ["牆往後退", "我自己往後滑", "都不會動"], right: 1, why: "你推牆，牆會用一樣大的力推回來，所以你往後滑。" },
        say: (s) => (s.on || s.seen[s.k] ? LV[s.k][3] : "點下面，用<b>三種力氣</b>推牆"),
        svg: (s) => {
          const q = s.k ? LV[s.k] : ["", 0, 0];
          const e = 1 - (1 - s.p) ** 2;
          const x = 160 + q[2] * 1.15 * e;
          let g = A.defs + D.rect(0, 20, 86, 306, "#8a6f5a", { r: 0, s: C.ink, sw: 4 }) + [0, 1, 2, 3, 4, 5].map((i) => D.line(0, 70 + i * 50, 86, 70 + i * 50, C.ink, 3) + D.line(i % 2 ? 30 : 58, 20 + i * 50, i % 2 ? 30 : 58, 70 + i * 50, C.ink, 3)).join("") + D.rect(0, 322, 520, 12, "url(#baSteel)");
          g += P.man(x, 304, 1.75, { flip: true, push: true }) + [-18, 18].map((d) => D.rect(x + d - 20, 298, 40, 10, "#e8614f", { r: 5, s: C.ink, sw: 2.5 }) + D.circle(x + d - 10, 314, 7, "#ffd84a", { s: C.ink, sw: 2 }) + D.circle(x + d + 10, 314, 7, "#ffd84a", { s: C.ink, sw: 2 })).join("");
          if (q[1] && s.p > 0) {
            const L = q[1] * 2.2 + 16;
            g += D.arrow(108, 62, 108 - Math.min(96, L), 62, C.orange, 13) + A.text(122, 70, `我推牆 ${q[1]} 牛頓`, { size: 27, a: "start", fill: C.orange }) + D.arrow(122, 112, 122 + L, 112, C.teal, 13) + A.text(134 + L, 120, `牆推我 ${q[1]} 牛頓`, { size: 27, a: "start", fill: C.teal });
          }
          return g + P.chips("push", Object.keys(LV).map((k) => [k, LV[k][0]]), s.k, s.seen, 354, { size: 32, h: 74 });
        },
        anim: (s) => s.on,
        hand: (s) => (s.k ? [600, 600, 0, 0] : [434, 402, 0, -10]),
        sub: (s) => H.table(["力氣", "我推牆", "牆推我", "往後滑"], Object.keys(LV).map((k) => [LV[k][0], ...(s.seen[k] ? [`${LV[k][1]} 牛頓`, `${LV[k][1]} 牛頓`, `${LV[k][2]} 公分`] : ["—", "—", "—"])])),
        tasks: (s) => [[`三種力氣都試（${Object.keys(s.seen).length}/3）`, Object.keys(s.seen).length === 3]],
        panel: (s) => `<div class="kit-three">${Object.keys(LV).map((k) => H.btn(`${s.seen[k] ? "✓ " : ""}${LV[k][0]}`, "push", k, { active: s.k === k })).join("")}</div>`,
      },
    ],
    tick(s, dt) { if (s.on) { s.p = Math.min(1, s.p + dt / 1.2); if (s.p >= 1) { s.on = false; s.seen[s.k] = true; return true; } } return false; },
    acts: { push(s, k) { s.k = k; s.p = 0; s.on = true; } },
    quiz: [
      { q: "我推牆和牆推我，哪個力比較大？", opts: ["牆推我比較大", "一樣大，方向相反"], a: 1, why: "作用力和反作用力永遠一樣大。", hint: "看兩支箭頭旁邊的數字。" },
      { q: "這兩個力分別作用在誰身上？", opts: ["都在我身上", "一個在牆上，一個在我身上"], a: 1, why: "它們作用在不同的物體上。", hint: "「我推牆」是推在誰身上？" },
      { q: "一樣大又方向相反，會互相抵銷嗎？", opts: ["會，所以人不動", "不會，因為作用在不同物體"], a: 1, why: "只有作用在同一個物體的力，才能抵銷。", hint: "剛剛人有沒有往後滑？" },
    ],
    win: "火箭往下噴氣，自己就往上飛，也是一樣的道理。",
  });
})(window);
