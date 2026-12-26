/**
 * exp-2-5-a.js｜2-5 探究實作：旋轉的快慢（雙吸管吹氣實驗，講義 P.61–62）｜看圖動手版
 * 改吸管彎的角度 → 改吹氣的力氣，看轉得快不快
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const arm = (d) => 5 * Math.sin((d * Math.PI) / 180);
  const tq = (s) => s.b * arm(s.d);
  const AN = [["0", "不彎"], ["45", "彎 45°"], ["90", "彎 90°"]];
  const BL = [["1", "輕輕吹"], ["2", "用力吹"]];
  /** 從上面看：兩支吸管插在中間的軸上，噴氣口在兩端 */
  const rotor = (s) => {
    const r = (s.d * Math.PI) / 180;
    const [c, n] = [Math.cos(r) * 52, Math.sin(r) * 52];
    const half = D.path(`M 0 0 L 132 0 L ${D.n1(132 + c)} ${D.n1(n)}`, C.ink, 28, { extra: 'stroke-linejoin="round"' }) + D.path(`M 0 0 L 132 0 L ${D.n1(132 + c)} ${D.n1(n)}`, "#7ee08f", 20, { extra: 'stroke-linejoin="round"' }) + [112, 121].map((x) => D.line(x, -9, x, 9, "#3f9e5a", 3)).join("") + (s.b && s.go ? [0, 1, 2].map((i) => { const q = 1.25 + ((s.t * 2 + i / 3) % 1) * (0.5 + s.b * 0.35); return D.circle(132 + c * q, n * q, 6 + s.b * 2, "#fff", { extra: `opacity="${D.n1(0.95 - (q - 1.25) * 0.6)}"` }); }).join("") : "");
    return `<g transform="translate(260 172) rotate(${D.n1(-s.rot)})">${half}<g transform="rotate(180)">${half}</g>${D.circle(0, 0, 17, "#ffd84a", { s: C.ink, sw: 5 })}</g>`;
  };
  const speed = (s) => { const v = tq(s); return !s.go ? "" : v < 0.1 ? "不會轉" : v < 4 ? "慢慢轉" : v < 6 ? "轉得快" : v < 8 ? "轉得更快" : "轉最快！"; };

  define({
    show: true,
    id: "g9-1-exp-2-5-a",
    code: "CH2 · 2-5A",
    title: "探究實作｜旋轉的快慢",
    subtitle: "對應講義 P.61–62｜怎麼吹，吸管才會轉得最快？",
    state: () => ({ d: 90, b: 2, go: false, rot: 20, da: {}, ba: {} }),
    watch: ["ang", "blow"],
    steps: [
      {
        name: "彎的角度",
        ask: "吸管彎幾度，轉得最快？",
        guess: { opts: ["不彎", "彎 45 度", "彎 90 度"], right: 2, why: "彎 90 度的時候，推力離中心的距離最長，轉得最快。" },
        say: (s) => (!s.go ? "點下面，換<b>彎的角度</b>" : s.d === 0 ? "推力正對中心，<b>轉不動</b>" : s.d === 45 ? "距離變短，轉得<b>比較慢</b>" : "推力的距離最長，<b>轉最快</b>"),
        svg: (s) => A.defs + D.circle(260, 172, 158, "rgba(255,255,255,.05)", { s: "rgba(255,255,255,.2)", sw: 3 }) + rotor(s) + (s.go ? A.tag(78, 36, speed(s), s.d ? "teal" : "orange", { size: 28 }) : "") + P.chips("ang", AN, s.go ? s.d : "", s.da, 352, { size: 32, h: 74 }),
        anim: (s) => s.go,
        hand: (s) => (s.go ? [600, 600, 0, 0] : [90, 402, 0, -10]),
        sub: (s) => H.table(["角度", "推力的距離", "轉的快慢"], AN.map(([v, n]) => [n, s.da[v] ? `${arm(Number(v)).toFixed(1)} 公分` : "—", s.da[v] ? { 0: "不會轉", 45: "比較慢", 90: "最快" }[v] : "—"])),
        tasks: (s) => [[`三種角度都試（${Object.keys(s.da).length}/3）`, Object.keys(s.da).length === 3]],
        panel: (s) => `<div class="kit-three">${AN.map(([v, n]) => H.btn(`${s.da[v] ? "✓ " : ""}${n}`, "ang", v, { active: s.go && s.d === Number(v) })).join("")}</div>`,
      },
      {
        name: "吹的力氣",
        ask: "一樣彎，用力吹會怎樣？",
        guess: { opts: ["轉得更快", "一樣快", "轉得更慢"], right: 0, why: "力氣越大，讓它轉動的效果就越大。" },
        say: (s) => (!s.go ? "點下面，換<b>吹氣的力氣</b>" : s.b === 1 ? "輕輕吹，轉得<b>比較慢</b>" : "用力吹，轉得<b>更快</b>"),
        svg: (s) => A.defs + D.circle(260, 172, 158, "rgba(255,255,255,.05)", { s: "rgba(255,255,255,.2)", sw: 3 }) + rotor(s) + P.chips("blow", BL, s.go ? s.b : "", s.ba, 352, { size: 32, h: 74 }),
        anim: (s) => s.go,
        hand: (s) => (s.go ? [600, 600, 0, 0] : [134, 402, 0, -10]),
        tasks: (s) => [[`兩種力氣都試（${Object.keys(s.ba).length}/2）`, Object.keys(s.ba).length === 2]],
        panel: (s) => H.row(...BL.map(([v, n]) => H.btn(`${s.ba[v] ? "✓ " : ""}${n}`, "blow", v, { active: s.go && s.b === Number(v) }))),
      },
    ],
    onStep(s) { s.go = false; s.d = 90; s.b = 2; },
    tick(s, dt) { if (s.go) s.rot = (s.rot + tq(s) * 34 * dt) % 360; return false; },
    acts: { ang(s, v) { s.d = Number(v); s.go = true; s.da[v] = true; }, blow(s, v) { s.b = Number(v); s.go = true; s.ba[v] = true; } },
    quiz: [
      { q: "吸管不彎的時候，為什麼轉不動？", opts: ["推力正對中心，距離是 0", "沒有吹出空氣"], a: 0, why: "力臂是 0，力矩就是 0。", hint: "回步驟 1，看表格的距離。", at: 0 },
      { q: "哪個角度的轉動效果最大？", opts: ["45 度", "90 度"], a: 1, why: "垂直的時候，力臂最長。", hint: "回步驟 1 再比一次。", at: 0 },
      { q: "想讓東西更容易轉動，可以？", opts: ["用力大一點，離中心遠一點", "用力小一點，離中心近一點"], a: 0, why: "力矩＝力×力臂。", hint: "門把為什麼裝在離門軸最遠的地方？" },
    ],
    win: "開門的時候推門把，比推門軸旁邊輕鬆多了。",
  });
})(window);
