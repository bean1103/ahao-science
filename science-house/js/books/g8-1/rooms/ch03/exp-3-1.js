/**
 * exp-3-1.js｜3-1 探究實作 1、2：水波與彈簧波觀察（講義 P.2–3）｜看圖動手版
 * 點水面看葉片 → 用手上下晃彈簧（橫波）→ 前後推拉（縱波）
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const V = 120; // 同一條彈簧，波速固定（px/s）
  const lam = (f) => V / f;
  const HX = 48;
  const hand = (x, y) => D.path(`M ${x - 50} ${y - 16} L ${x - 14} ${y - 20} Q ${x + 16} ${y - 24} ${x + 20} ${y - 6} Q ${x + 24} ${y + 14} ${x + 4} ${y + 20} L ${x - 50} ${y + 18} Z`, C.ink, 3.5, { fill: "#ffe3c2" }) + [-8, 2].map((d) => D.line(x + 2, y + d, x + 17, y + d - 1, C.ink, 2)).join("");

  define({
    show: true,
    id: "g8-1-exp-3-1",
    code: "CH3 · 3-1",
    title: "探究實作｜水波與彈簧波觀察",
    subtitle: "對應講義 P.2–3｜波往前跑，葉片和髮圈會跟著跑嗎？",
    state: () => ({ tap: false, t0: 0, amp: 0, pull: 0, f: 1, a0: false, f0: false, longi: false, px: 0 }),
    watch: ["tap", "longi"],
    steps: [
      {
        name: "水波",
        ask: "水波會把葉片帶走嗎？",
        guess: { opts: ["會，跟著波往前跑", "不會，只在原地上下動"], right: 1, why: "波傳遞的是能量，水和葉片都留在原地附近振動。" },
        say: (s) => (s.tap ? "波往右跑，葉片<b>只在虛線旁上下動</b>" : "點一下<b>鉛筆</b>，讓它輕點水面"),
        svg: (s) => {
          const t = s.t - s.t0;
          const y = (x) => (s.tap && x < 80 + t * 100 ? 236 + 24 * Math.sin((x - 80 - t * 100) / 20) * Math.exp(-(x - 80) / 900) : 236);
          let d = "M 16 236";
          for (let x = 22; x <= 504; x += 7) d += ` L ${x} ${D.n1(y(x))}`;
          const ly = y(350);
          const py = s.tap ? 12 * Math.sin(t * 5) : 0;
          let g = A.defs + D.path(`${d} L 504 400 L 16 400 Z`, "none", 0, { fill: "url(#baWater)", extra: 'opacity=".88"' }) + D.path(d, "#d6f3ff", 6) + D.path("M 12 170 L 12 404 L 508 404 L 508 170", C.line, 6);
          g += D.line(350, 130, 350, 380, C.orange, 3.5, 'stroke-dasharray="9 8"') + A.text(350, 116, "葉片原來的位置", { size: 23, fill: C.orange });
          g += D.path(`M 306 ${D.n1(ly - 6)} Q 350 ${D.n1(ly - 40)} 398 ${D.n1(ly - 6)} Q 350 ${D.n1(ly + 12)} 306 ${D.n1(ly - 6)} Z`, "#1f5a2c", 3.5, { fill: "#6cc06f" }) + D.line(312, ly - 7, 388, ly - 8, "#1f5a2c", 2.5);
          g += `<g data-act="tap">${A.hit(30, 40, 100, 220)}<g transform="translate(0 ${D.n1(py)})">${D.path("M 64 60 L 96 60 L 96 190 L 80 226 L 64 190 Z", C.ink, 3.5, { fill: "#f7be5c" })}${D.path("M 74 212 L 86 212 L 80 226 Z", C.ink, 1, { fill: C.ink })}</g></g>`;
          if (s.tap) g += D.arrow(120, 60, 260, 60, C.teal, 6) + A.text(190, 40, "波往前", { size: 25, fill: C.teal });
          return g;
        },
        anim: (s) => s.tap,
        hand: () => [84, 130, 0, 24],
        tasks: (s) => [["點水面，看葉片怎麼動", s.tap]],
        panel: () => H.btn("用筆輕點水面", "tap", null, { kind: "orange" }),
      },
      {
        name: "上下晃彈簧",
        ask: "晃得更快，波會怎麼變？",
        guess: { opts: ["波變密，波長變短", "波變高", "波跑得更快"], right: 0, why: "晃得快，波比較密。晃得大力，波才會變高。波往前跑的速度沒有變。" },
        say: (s) => (!s.a0 ? "把<b>手</b>往上或往下拖，拖越遠晃越大力" : !s.f0 ? "波變<b>高</b>了。再換換看晃動的<b>快慢</b>" : `波長 <b>${(lam(s.f) / 40).toFixed(1)} 格</b>，髮圈只上下動`),
        svg: (s) => {
          const amp = s.amp;
          const y = (x) => 200 + amp * Math.sin((2 * Math.PI * (x - HX)) / lam(s.f) - 2 * Math.PI * s.f * s.t);
          let d = "";
          for (let x = HX; x <= 512; x += 5) d += `${d ? " L" : "M"} ${x} ${D.n1(y(x))}`;
          let g = A.defs;
          for (let x = HX; x <= 512; x += 40) g += D.line(x, 60, x, 340, "rgba(255,255,255,.12)", 1.5);
          g += D.line(HX, 200, 512, 200, "rgba(255,255,255,.4)", 2.5, 'stroke-dasharray="7 7"') + D.path(d, "#ffe07a", 8);
          g += D.circle(328, y(328), 14, C.orange, { s: "#fff", sw: 4 }) + A.text(328, 44, "髮圈", { size: 24, fill: C.orange }) + D.arrow(400, 36, 500, 36, C.teal, 6);
          const L = Math.min(lam(s.f), 440);
          if (amp > 2) g += D.line(88, 366, 88 + L, 366, C.teal, 4) + D.line(88, 356, 88, 376, C.teal, 4) + D.line(88 + L, 356, 88 + L, 376, C.teal, 4) + A.text(88 + L / 2 < 150 ? 150 : 88 + L / 2, 404, "一個波長", { size: 24, fill: C.teal });
          const held = s.hold;
          const hy = held ? 200 - s.pull : y(HX);
          return g + `<g data-drag="hand">${A.hit(0, 100, 100, 200)}${hand(HX, hy)}${held ? A.tag(150, hy, Math.abs(s.pull) > 45 ? "很大力" : Math.abs(s.pull) > 22 ? "中等" : "小力", "orange", { size: 24 }) : ""}</g>`;
        },
        anim: true,
        hand: () => [HX + 6, 210, 0, -60],
        drags: { hand: { start(s, x, y) { s.hold = true; s.gy = y; s.pull = 0; }, move(s, x, y) { s.pull = Math.max(-75, Math.min(75, s.gy - y)); }, end(s) { s.hold = false; if (Math.abs(s.pull) > 6) { s.amp = Math.round(Math.abs(s.pull)); s.a0 = true; } s.pull = 0; } } },
        tasks: (s) => [["改變晃動的力量", s.a0], ["改變晃動的快慢", s.f0]],
        panel: (s) => `<div class="kit-three">${[[0.5, "慢慢晃"], [1, "普通"], [2, "快快晃"]].map(([v, n]) => H.btn(n, "set", v, { k: "f", active: s.f === v })).join("")}</div>` + H.slider(s, "amp", "晃動力量", 0, 75, 5, ""),
      },
      {
        name: "前後推彈簧",
        ask: "改成前後推，會看到什麼？",
        guess: { opts: ["高高低低的波", "有的擠、有的鬆"], right: 1, why: "彈簧圈前後動，波也往前走，方向平行，叫縱波，也叫疏密波。聲波就是縱波。" },
        say: (s) => (s.longi ? "擠在一起是<b>密部</b>，拉開的是<b>疏部</b>" : "把<b>手</b>往右推、往左拉"),
        svg: (s) => {
          const k = (2 * Math.PI) / 170;
          const W = 2 * Math.PI * 0.7;
          let g = A.defs + D.line(20, 306, 506, 306, "rgba(255,255,255,.25)", 4);
          for (let i = 0; i <= 52; i += 1) {
            const x0 = 80 + i * 8.2;
            const x = x0 + (s.longi ? 18 * Math.sin(k * x0 - W * s.t) : s.px * Math.exp(-i / 10));
            g += D.path(`M ${D.n1(x)} 170 q 14 60 0 120`, i === 30 ? C.orange : "#ffe07a", i === 30 ? 9 : 4.5);
          }
          if (s.longi) {
            const c = [];
            for (let n = -2; n < 6; n += 1) { const x = (W * s.t + Math.PI) / k + n * 170 - Math.floor((W * s.t) / k / 170) * 170; if (x > 110 && x < 480) c.push(x); }
            g += c.map((x) => A.tag(x, 132, "密", "teal", { size: 25 })).join("") + D.arrow(180, 56, 340, 56, C.teal, 6) + A.text(260, 38, "波往前", { size: 25, fill: C.teal });
          }
          g += A.text(326, 350, "橘色圈只在原地前後動", { size: 24, fill: C.orange });
          const hx = 46 + (s.longi && !s.hold ? 14 * Math.sin(k * 80 - W * s.t) : s.px);
          return g + `<g data-drag="push">${A.hit(0, 150, 120, 170)}${hand(hx, 230)}</g>`;
        },
        anim: (s) => s.longi,
        hand: () => [56, 240, 44, 0],
        drags: { push: { start(s, x) { s.hold = true; s.gx = x; }, move(s, x) { s.px = Math.max(-30, Math.min(44, x - s.gx)); if (Math.abs(s.px) > 14) s.longi = true; }, end(s) { s.hold = false; s.px = 0; } } },
        tasks: (s) => [["前後推拉，找到密部和疏部", s.longi]],
        panel: (s) => H.btn("前後推拉彈簧", "longi", null, { kind: "orange", disabled: s.longi }),
      },
    ],
    onStep(s) { s.hold = false; s.pull = 0; s.px = 0; },
    onInput(s, k) { if (k === "amp") s.a0 = true; if (k === "f") { s.f0 = true; if (!s.amp) s.amp = 35; } },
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
