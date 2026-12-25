/**
 * exp-3-1.js｜3-1 探究實作 1、2：水波與彈簧波觀察（講義 P.2–3）
 * 葉片會不會跟著波走 → 上下晃（橫波）改變力量與快慢 → 前後晃（縱波）
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const V = 120; // 同一條彈簧，波速固定（px/s）
  const lam = (f) => V / f;

  define({
    id: "g8-1-exp-3-1",
    code: "CH3 · 3-1",
    title: "探究實作｜水波與彈簧波觀察",
    subtitle: "對應講義 P.2–3｜波往前跑，葉片和髮圈會跟著跑嗎？",
    state: () => ({ tap: false, t0: 0, amp: 20, f: 1, a0: false, f0: false, side: "", longi: false }),
    steps: [
      {
        name: "水波", kicker: "步驟 1 · 用筆輕點水面", title: "葉片會不會跟著波前進？",
        round: "水盆側面圖", premise: "黃線是葉片原來的位置",
        svg: (s) => {
          const t = s.t - s.t0;
          const front = 70 + t * 90;
          const y = (x) => (s.tap && x < front ? 150 + 13 * Math.sin((x - 70 - t * 90) / 15) * Math.exp(-(x - 70) / 700) : 150);
          let d = "M 30 150";
          for (let x = 34; x <= 490; x += 6) d += ` L ${x} ${D.n1(y(x))}`;
          let g = D.path(`${d} L 490 260 L 30 260 Z`, "none", 0, { fill: "rgba(70,160,215,.55)" }) + D.path(d, "#aee3f7", 4) + D.path("M 26 90 L 26 262 L 494 262 L 494 90", "#cfe6f0", 4);
          const ly = y(330);
          g += D.line(330, 84, 330, 250, "#ffd84a", 1.5, 'stroke-dasharray="5 5"') + D.path(`M 306 ${ly - 5} Q 330 ${ly - 22} 354 ${ly - 5} Q 330 ${ly + 5} 306 ${ly - 5} Z`, "#2f7d3c", 2, { fill: "#6cc06f" });
          g += D.line(70, 40 + (s.tap ? 8 * Math.sin(t * 6) : 0), 70, 140 + (s.tap ? 8 * Math.sin(t * 6) : 0), "#f28c38", 8) + D.text(70, 28, "筆");
          if (s.tap) g += D.arrow(150, 110, 260, 110, "#ffd84a", 4) + D.text(205, 98, "波前進的方向", { fill: "#ffd84a" }) + D.arrow(382, 158, 382, 132, "#7ee3bd", 3) + D.arrow(382, 158, 382, 176, "#7ee3bd", 3) + D.text(392, 128, "葉片上下動", { a: "start", fill: "#7ee3bd" });
          return g;
        },
        anim: (s) => s.tap,
        tasks: (s) => [["點水面製造水波", s.tap], ["判斷葉片有沒有隨波前進", s.side === "n"]],
        panel: (s) => H.btn("✏️ 用筆輕點水面", "tap", null, { kind: "orange" }) + `<div class="kit-q-title" style="margin-top:12px">葉片有隨波的前進方向移動嗎？</div>` + H.pick(s, "side", [["y", "有"], ["n", "沒有"]]) + (s.side ? H.pill(s.side === "n" ? "沒錯！波傳遞的是能量，水和葉片只在原地附近振動。" : "看黃色虛線：葉片一直在原來的位置附近上下動。", s.side === "n" ? "success" : "warn") : ""),
      },
      {
        name: "上下晃彈簧", kicker: "步驟 2 · 橫波", title: "改變力量和快慢，波形怎麼變？",
        round: "橫波：振動方向 ⟂ 前進方向", premise: (s) => `波長 ${(lam(s.f) / 40).toFixed(1)} 格`,
        svg: (s) => {
          const y = (x) => 150 + s.amp * Math.sin((2 * Math.PI * (x - 60)) / lam(s.f) - 2 * Math.PI * s.f * s.t);
          let d = "";
          for (let x = 60; x <= 490; x += 5) d += `${d ? " L" : "M"} ${x} ${D.n1(y(x))}`;
          let g = "";
          for (let x = 60; x <= 490; x += 40) g += D.line(x, 50, x, 250, "rgba(255,255,255,.12)", 1);
          g += D.line(60, 150, 490, 150, "rgba(255,255,255,.35)", 1.5, 'stroke-dasharray="5 5"') + D.path(d, "#ffd84a", 5) + D.circle(50, y(60), 14, "#f5d2b3", { s: "#fff" }) + D.text(50, 286, "手");
          g += D.circle(300, y(300), 9, "#ff6b8a", { s: "#fff" }) + D.text(300, 286, "髮圈（只上下動）", { fill: "#ff9db0" }) + D.arrow(380, 36, 480, 36, "#7ee3bd", 4) + D.text(430, 24, "波前進", { fill: "#7ee3bd" });
          const L = Math.min(lam(s.f), 420);
          g += D.arrow(100, 262, 100 + L, 262, "#9fd0ff", 2) + D.arrow(100 + L, 262, 100, 262, "#9fd0ff", 2) + D.text(100, 252, "一個波長", { fill: "#9fd0ff", size: 14, a: "start" });
          return g;
        },
        anim: true,
        tasks: (s) => [["改變晃動的力量", s.a0], ["改變晃動的快慢", s.f0]],
        panel: (s) => H.slider(s, "amp", "晃動力量", 10, 60, 5, "") + H.slider(s, "f", "晃動快慢（每秒次數）", 0.5, 2, 0.25, " 次") + H.pill("力量越大，起伏越大（振幅變大）。晃得越快，波越多、波長越短，但波前進的速度不變。"),
      },
      {
        name: "前後晃彈簧", kicker: "步驟 3 · 縱波", title: "改成前後推拉，波形會是什麼樣子？",
        round: "縱波：振動方向 ∥ 前進方向", premise: "疏密相間的波形",
        svg: (s) => {
          let g = "";
          const k = (2 * Math.PI) / 150;
          for (let i = 0; i <= 60; i += 1) {
            const x0 = 60 + i * 7;
            const x = x0 + (s.longi ? 13 * Math.sin(k * x0 - 2 * Math.PI * 0.8 * s.t) : 0);
            g += D.path(`M ${D.n1(x)} 112 q 9 38 0 76`, i === 34 ? "#ff6b8a" : "#ffd84a", i === 34 ? 6 : 3);
          }
          g += D.text(298, 230, "粉紅色圈：只在原地前後動", { fill: "#ff9db0" });
          if (s.longi) g += D.arrow(200, 76, 330, 76, "#7ee3bd", 4) + D.text(265, 62, "波前進", { fill: "#7ee3bd" }) + D.text(265, 268, "擠在一起的是密部，拉開的是疏部", { size: 16 });
          return g;
        },
        anim: (s) => s.longi,
        tasks: (s) => [["前後推拉彈簧，找到密部和疏部", s.longi]],
        panel: (s) => H.btn("↔ 前後推拉彈簧", "longi", null, { kind: "orange", disabled: s.longi }) + (s.longi ? H.pill("彈簧圈前後動，波也往前走，兩個方向平行，這是縱波，也叫疏密波。聲波就是縱波。", "success") : ""),
      },
    ],
    onInput(s, k) { if (k === "amp") s.a0 = true; if (k === "f") s.f0 = true; },
    acts: { tap(s) { s.tap = true; s.t0 = s.t; }, longi(s) { s.longi = true; } },
    quiz: [
      { q: "晃動彈簧的力量增加時，波的什麼會改變？", opts: ["起伏大小", "波長", "波的數量"], a: 0, why: "力量變大，振幅變大。", hint: "回步驟 2，只動「晃動力量」看看。" },
      { q: "晃動次數更快時，會看到？", opts: ["起伏變大", "波長變短、波的數量變多", "波前進得更快"], a: 1, why: "同一條彈簧波速固定，頻率越大波長越短。", hint: "回步驟 2，只動「晃動快慢」看看。" },
      { q: "橫波的介質振動方向和波前進方向？", opts: ["互相平行", "互相垂直"], a: 1, why: "上下振動、往旁邊前進，互相垂直，所以有高低起伏。", hint: "髮圈上下動，波往右走。" },
      { q: "波能不能把物質帶到遠方？", opts: ["能，物質跟著波跑", "不能，波只傳遞能量"], a: 1, why: "葉片和髮圈都留在原地附近振動。", hint: "葉片有離開黃色虛線嗎？" },
    ],
    win: "波傳遞的是能量，不是物質。",
  });
})(window);
