/**
 * exp-2-1.js｜2-1 探究實作：慣性定律（講義 P.32–33）｜看圖動手版
 * 鐵尺慢推和快打象棋 → 吸管突然停住，看迴紋針
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const WORD = "將士象車馬";
  const disc = (x, y, i, r) => `<g transform="translate(${D.n1(x)} ${D.n1(y)}) rotate(${D.n1(r || 0)})">${D.rect(-56, -17, 112, 34, i ? "#f4d8a8" : C.orange, { r: 9, s: C.ink, sw: 4 })}${A.text(0, 10, WORD[i], { size: 26, fill: i ? "#a8321e" : C.ink })}</g>`;
  const E = (v) => Math.max(0, Math.min(1, v));

  define({
    show: true,
    id: "g9-1-exp-2-1",
    code: "CH2 · 2-1",
    title: "探究實作｜慣性定律",
    subtitle: "對應講義 P.32–33｜象棋和迴紋針，都不想改變",
    state: () => ({ m: "", p: 0, on: false, seen: {}, sp: 0, son: false, sok: false }),
    watch: ["hit", "stop"],
    steps: [
      {
        name: "打象棋",
        ask: "很快打掉最下面一顆，上面會？",
        guess: { opts: ["跟著飛出去", "直直掉下來", "整疊倒掉"], right: 1, why: "上面的象棋原本不動，就想繼續不動，所以直直掉下來。" },
        say: (s) => (s.on ? "看上面的象棋……" : s.m === "fast" ? "上面的<b>直直掉下來</b>，靜者恆靜" : s.m === "slow" ? "慢慢推，整疊<b>跟著動</b>就倒了" : "點<b>很快打</b>和<b>慢慢推</b>，比比看"),
        svg: (s) => {
          const p = s.p;
          let g = A.defs + A.table(330);
          let ruler = 40;
          if (s.m === "fast") {
            ruler = 40 + E(p * 5) * 96;
            for (let i = 4; i >= 1; i -= 1) g += disc(250, 312 - i * 36 + E((p - 0.25) * 4) ** 2 * 36, i);
            g += disc(250 + E((p - 0.16) * 2.4) * 210, 312, 0);
          } else if (s.m === "slow") {
            const d = E(p * 1.6) * 100;
            const f = E((p - 0.55) * 2.4);
            ruler = 40 + d;
            for (let i = 4; i >= 0; i -= 1) g += disc(250 + d * (1 - i * 0.06) - f * i * 34, 312 - i * 36 + f * i * (i > 1 ? 30 : 8), i, -f * i * 17);
          } else for (let i = 4; i >= 0; i -= 1) g += disc(250, 312 - i * 36, i);
          g += D.rect(ruler - 30, 304, 180 - 22, 16, "url(#baSteel)", { r: 3, s: C.ink, sw: 3 }) + A.text(ruler + 40, 292, "鐵尺", { size: 25, fill: C.soft });
          return g + P.chips("hit", [["slow", "慢慢推"], ["fast", "很快打"]], s.m, s.seen, 358, { size: 32, h: 72 });
        },
        anim: (s) => s.on,
        hand: (s) => (s.m ? [600, 600, 0, 0] : [386, 404, 0, -10]),
        tasks: (s) => [["很快打", Boolean(s.seen.fast)], ["慢慢推", Boolean(s.seen.slow)]],
        panel: (s) => H.row(H.btn("慢慢推", "hit", "slow", { disabled: s.on }), H.btn("很快打", "hit", "fast", { kind: "orange", disabled: s.on })),
      },
      {
        name: "吸管停住",
        ask: "吸管突然停住，迴紋針會怎樣？",
        guess: { opts: ["跟著停住", "繼續往前飛", "往後退"], right: 1, why: "迴紋針原本在往右跑，就想繼續往右跑。" },
        say: (s) => (s.son ? (s.sp < 0.45 ? "吸管和迴紋針<b>一起往右</b>" : "吸管<b>停住了</b>！") : s.sok ? "迴紋針<b>繼續往前</b>，動者恆動" : "點<b>往右再停</b>，看迴紋針"),
        svg: (s) => {
          const a = E(s.sp / 0.45) ** 2 * 150;
          const b = E((s.sp - 0.45) / 0.55);
          const cx = 130 + a + b * 250;
          const cy = 186 + (b > 0.42 ? ((b - 0.42) / 0.58) ** 2 * 86 : 0);
          let g = A.defs + A.table(330) + D.rect(20 + a, 172, 250, 28, "#7ee08f", { r: 6, s: C.ink, sw: 4 }) + D.rect(14 + a, 160, 44, 54, "#f6c9a0", { r: 16, s: C.ink, sw: 4 }) + A.text(150 + a, 246, "吸管", { size: 25, fill: C.soft });
          g += `<g transform="translate(${D.n1(cx)} ${D.n1(cy)})"><path d="M -22 -26 L -22 22 Q -22 32 -8 32 Q 8 32 8 22 L 8 -20 Q 8 -30 -4 -30 Q -14 -30 -14 -20 L -14 14" fill="none" stroke="#dcebf5" stroke-width="6" stroke-linecap="round"/></g>` + A.text(Math.min(440, cx), Math.max(130, cy - 50), "迴紋針", { size: 25, fill: C.orange });
          if (b > 0) g += A.tag(150, 110, "手停住！", "orange", { size: 28 });
          return g + `<g data-act="stop">${D.rect(130, 356, 260, 74, s.son ? "#3a4d5a" : C.orange, { r: 20, s: "#fff", sw: 4 })}${A.text(260, 404, s.son ? "移動中…" : s.sok ? "再看一次" : "往右再停", { size: 33, fill: s.son ? C.soft : C.ink })}</g>`;
        },
        anim: (s) => s.son,
        hand: () => [330, 408, 0, -10],
        tasks: (s) => [["讓吸管突然停住", s.sok]],
        panel: (s) => H.btn(s.sok ? "再看一次" : "往右再停", "stop", null, { kind: s.sok ? "" : "orange", disabled: s.son }),
      },
    ],
    tick(s, dt) {
      if (s.on) { s.p = Math.min(1, s.p + dt / 1.6); if (s.p >= 1) { s.on = false; s.seen[s.m] = true; return true; } }
      if (s.son) { s.sp = Math.min(1, s.sp + dt / 2.2); if (s.sp >= 1) { s.son = false; s.sok = true; return true; } }
      return false;
    },
    acts: { hit(s, m) { if (s.on) return; s.m = m; s.p = 0; s.on = true; }, stop(s) { if (!s.son) { s.son = true; s.sp = 0; } } },
    quiz: [
      { q: "上面的象棋直直掉下來，表示？", opts: ["靜止的東西想繼續靜止", "運動的東西想繼續運動"], a: 0, why: "這叫靜者恆靜。", hint: "被打之前，上面的象棋在動嗎？", at: 0 },
      { q: "迴紋針繼續往前飛，表示？", opts: ["靜止的東西想繼續靜止", "運動的東西想繼續運動"], a: 1, why: "這叫動者恆動。", hint: "吸管停住之前，迴紋針在動嗎？", at: 1 },
      { q: "公車突然煞車，乘客會怎樣？", opts: ["往前傾", "往後倒"], a: 0, why: "身體原本往前跑，就想繼續往前。", hint: "公車像吸管，乘客像迴紋針。" },
    ],
    win: "坐車要繫安全帶，就是因為慣性。",
  });
})(window);
