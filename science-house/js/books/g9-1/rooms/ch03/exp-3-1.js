/**
 * exp-3-1.js｜3-1 探究實作：功（講義 P.71–73）｜看圖動手版
 * 用三種力推購物車 1 秒 → 分辨有沒有作功
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const S = (f) => 0.5 * f; // 1 公斤、推 1 秒走的距離
  const W = (f) => f * S(f);
  const F = [5, 10, 15];
  const cfg = {
    groups: [["yes", "有作功"], ["no", "沒有作功"]],
    items: [
      { name: "推車往前走", g: "yes", why: "力往前，車子也往前" },
      { name: "提書包往前走", g: "no", why: "力往上，移動往前，互相垂直" },
      { name: "把書往上搬", g: "yes", why: "力往上，書也往上" },
      { name: "推牆推不動", g: "no", why: "牆沒有移動，距離是 0" },
    ],
  };
  const X = (m) => 74 + m * 48;

  define({
    show: true,
    id: "g9-1-exp-3-1",
    code: "CH3 · 3-1",
    title: "探究實作｜功",
    subtitle: "對應講義 P.71–73｜推得越用力，作的功越多嗎？",
    sorters: { work: cfg },
    state: () => ({ f: 0, p: 0, on: false, seen: {} }),
    watch: ["push"],
    steps: [
      {
        name: "推購物車",
        ask: "推力變 2 倍，作的功變幾倍？",
        guess: { opts: ["2 倍", "4 倍", "一樣多"], right: 1, why: "推力 2 倍，1 秒走的距離也變 2 倍。功＝力×距離，所以是 4 倍。" },
        say: (s) => (s.on ? "推 <b>1 秒</b>，看車子走多遠" : s.seen[s.f] ? `${s.f} 牛頓 × ${S(s.f)} 公尺＝<b>${W(s.f)} 焦耳</b>` : "點下面，用<b>三種力</b>推車"),
        svg: (s) => {
          const x = X(s.f ? S(s.f) * s.p * s.p : 0);
          let g = A.defs + A.table(216) + [0, 2, 4, 6, 8].map((m) => D.line(X(m), 216, X(m), 238, "#fff", 3) + A.text(X(m), 262, m ? `${m}` : "0 公尺", { size: 23, fill: C.soft, a: m ? "middle" : "middle" })).join("");
          F.forEach((f, i) => { if (s.seen[f]) g += D.line(X(S(f)), 74 + i * 26, X(S(f)), 214, C.teal, 3, 'stroke-dasharray="7 6"') + A.tag(X(S(f)), 52 + i * 34, `${f} 牛頓`, f === s.f ? "orange" : "teal", { size: 23 }); });
          if (s.on || !s.f) g += D.arrow(x - 42 - (s.f || 5) * 1.6 - 10, 176, x - 40, 176, C.orange, 8 + (s.f || 5) * 0.4);
          g += D.path(`M ${x - 34} 146 L ${x - 22} 188 L ${x + 30} 188 L ${x + 38} 152 L ${x - 30} 152`, "#dcebf5", 6) + D.path(`M ${x - 12} 154 L ${x - 6} 186 M ${x + 14} 154 L ${x + 12} 186`, "#dcebf5", 3) + D.circle(x - 16, 206, 9, "#33424d", { s: "#fff", sw: 3 }) + D.circle(x + 24, 206, 9, "#33424d", { s: "#fff", sw: 3 }) + A.text(x + 2, 140, "1 公斤", { size: 22 });
          return g + A.text(260, 324, "推力有多大？", { size: 26, fill: C.soft }) + P.chips("push", F.map((f) => [f, `${f} 牛頓`]), s.f, s.seen, 346, { size: 30, h: 76 });
        },
        anim: (s) => s.on,
        hand: (s) => (s.f ? [600, 600, 0, 0] : [90, 402, 0, -10]),
        sub: (s) => H.table(["推力（牛頓）", "距離（公尺）", "功（焦耳）"], F.map((f) => [f, s.seen[f] ? S(f) : "—", s.seen[f] ? W(f) : "—"])),
        tasks: (s) => [[`三種推力都試（${Object.keys(s.seen).length}/3）`, Object.keys(s.seen).length === 3]],
        panel: (s) => `<div class="kit-three">${F.map((f) => H.btn(`${s.seen[f] ? "✓ " : ""}${f} 牛頓`, "push", f, { active: s.f === f })).join("")}</div>`,
      },
      A.sortStep("work", cfg, { name: "有沒有作功", ask: "這樣做，有沒有作功？", first: "東西要<b>順著力的方向</b>移動才算", done: "力和移動<b>垂直</b>，或<b>沒移動</b>，功是 0", bin: 270 }),
    ],
    onStep(s) { s.on = false; },
    tick(s, dt) { if (s.on) { s.p = Math.min(1, s.p + dt / 1.6); if (s.p >= 1) { s.on = false; s.seen[s.f] = true; return true; } } return false; },
    acts: { push(s, f) { s.f = Number(f); s.p = 0; s.on = true; } },
    quiz: [
      { q: "功要怎麼算？", opts: ["力×距離", "力＋距離", "力÷距離"], a: 0, why: "W＝F×S，單位是焦耳。", hint: "回步驟 1 看表格：10 × 5＝50。", at: 0 },
      { q: "提著書包水平往前走，手對書包作的功是？", opts: ["0", "很大"], a: 0, why: "手的力往上，書包往前走，方向互相垂直。", hint: "書包有沒有往上移動？", at: 1 },
      { q: "對購物車作功，車子的什麼會增加？", opts: ["質量", "動能"], a: 1, why: "作的功變成了車子的動能，所以車越跑越快。", hint: "推完以後，車子變快了還是變重了？" },
    ],
    win: "推不動的東西，流再多汗，也沒有作功。",
  });
})(window);
