/**
 * exp-7-2-a.js｜7-2 探究實作：晝夜交替（講義 P.212–213）｜看圖動手版
 * 從北極上空看地球，拖著人繞一圈，看幾點 → 找出地球自轉的方向
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const O = [210, 212];
  const RR = 112;
  const at = (a, r) => [O[0] + Math.cos(a) * r, O[1] - Math.sin(a) * r];
  const TAU = Math.PI * 2;
  const norm = (a) => ((a % TAU) + TAU) % TAU;
  const hour = (a) => (12 + (norm(a) / TAU) * 24) % 24;
  const SPOT = [["noon", "中午 12 點", 0, "中午"], ["dusk", "傍晚 6 點", Math.PI / 2, "傍晚"], ["mid", "半夜 12 點", Math.PI, "半夜"], ["dawn", "早上 6 點", Math.PI * 1.5, "早上"]];
  const near = (a) => SPOT.find((q) => Math.abs(Math.atan2(Math.sin(a - q[2]), Math.cos(a - q[2]))) < 0.2);
  const sun = (t) => D.circle(520, 212, 66, "rgba(255,216,74,.25)") + D.circle(520, 212, 50, "#ffd84a", { s: "#ff9d4d", sw: 5 }) + [-90, -45, 0, 45, 90].map((d, i) => { const k = ((t || 0) * 0.6 + i * 0.2) % 1; return D.arrow(438, 212 + d, 410 - k * 14, 212 + d, "#ffd84a", 5); }).join("");
  const earth = (a, turn, drag) => {
    const [mx, my] = at(a, RR + 2);
    let g = D.circle(O[0], O[1], RR, "#3f9bd8", { s: C.ink, sw: 5 }) + `<g transform="rotate(${D.n1((-turn * 180) / Math.PI)} ${O[0]} ${O[1]})"><path d="M ${O[0] + 20} ${O[1] - 80} q 50 10 52 48 q -30 34 -58 8 q -22 -30 6 -56 Z M ${O[0] - 74} ${O[1] - 24} q 34 -26 48 6 q 6 40 -26 58 q -40 -20 -22 -64 Z M ${O[0] + 8} ${O[1] + 44} q 34 -10 42 20 q -20 32 -46 16 Z" fill="#5fb878"/></g>`;
    g += `<path d="M ${O[0]} ${O[1] - RR} A ${RR} ${RR} 0 0 0 ${O[0]} ${O[1] + RR} Z" fill="rgba(6,14,26,.68)"/>` + D.circle(O[0], O[1], 7, "#fff", { s: C.ink, sw: 3 }) + `<g pointer-events="none">${A.text(O[0], O[1] - 18, "北極", { size: 23 })}</g>`;
    return g + `<g ${drag ? 'data-drag="me"' : ""}>${drag ? A.hit(mx - 56, my - 56, 112, 112) : ""}<g transform="translate(${D.n1(mx)} ${D.n1(my)}) rotate(${D.n1(90 - (a * 180) / Math.PI)})">${P.man(0, 0, drag ? 0.82 : 0.62, { col: C.orange })}</g></g>`;
  };
  const clock = (a) => { const q = near(a); const h = hour(a); return A.tag(394, 40, q ? q[1] : h > 6 && h < 18 ? "白天" : "晚上", q ? "orange" : "", { size: 30, w: 220 }); };

  define({
    show: true,
    id: "g9-1-exp-7-2-a",
    code: "CH7 · 7-2A",
    title: "探究實作｜晝夜交替",
    subtitle: "對應講義 P.212–213｜站在地球上，現在是幾點？",
    state: () => ({ a: 0.75, seen: {}, dir: "", tr: 0, on: false, done: {} }),
    watch: ["spot", "turn"],
    steps: [
      {
        name: "現在幾點",
        ask: "人正對著太陽，是幾點？",
        guess: { opts: ["早上 6 點", "中午 12 點", "半夜 12 點"], right: 1, why: "太陽在頭頂正上方，就是中午 12 點。" },
        say: (s) => { const q = near(s.a); return Object.keys(s.seen).length === 4 ? "亮的一半是<b>白天</b>，暗的一半是<b>晚上</b>" : q ? `這裡是<b>${q[1]}</b>` : "按住<b>人</b>，繞著地球走一圈"; },
        svg: (s) => A.defs + sun(s.t) + earth(s.a, 0, true) + clock(s.a) + SPOT.map(([k, , a, n]) => { const [x, y] = at(a, k === "noon" ? 74 : 62); return `<g pointer-events="none">${s.seen[k] ? A.text(x, y + 9, n, { size: 26, fill: "#fff" }) : ""}</g>`; }).join(""),
        anim: () => true,
        hand: (s) => { const [x, y] = at(s.a, RR + 24); return Object.keys(s.seen).length ? [600, 600, 0, 0] : [x, y, -80, -20]; },
        drags: { me: { move(s, x, y) { s.a = norm(Math.atan2(O[1] - y, x - O[0])); const q = near(s.a); if (q) s.seen[q[0]] = true; } } },
        tasks: (s) => [[`走到四個時間（${Object.keys(s.seen).length}/4）`, Object.keys(s.seen).length === 4]],
        panel: (s) => `<div class="tool-btn-grid kit-gap">${SPOT.map(([k, n]) => H.btn(`${s.seen[k] ? "✓ " : ""}${n}`, "spot", k)).join("")}</div>`,
      },
      {
        name: "往哪邊轉",
        ask: "地球是往哪個方向轉？",
        guess: { opts: ["順時針", "逆時針"], right: 1, why: "從北極上空看，地球逆時針轉，也就是由西向東轉。" },
        say: (s) => (s.on ? "早上之後，是<b>中午還是半夜</b>？" : s.dir === "ccw" ? "早上、中午、傍晚，順序<b>對了</b>" : s.dir ? "早上之後變半夜，順序<b>不對</b>" : "點下面，讓地球<b>轉一圈</b>"),
        svg: (s) => {
          const d = s.dir === "cw" ? -1 : 1;
          const a = -Math.PI / 2 + d * s.tr * TAU;
          let g = A.defs + sun(s.t) + `<g transform="translate(0 -28)">${earth(a, d * s.tr * TAU, false)}</g>`;
          g += s.dir ? clock(a) : A.tag(394, 40, "早上 6 點", "orange", { size: 30, w: 220 });
          if (s.dir && !s.on) g += A.tag(108, 34, s.dir === "ccw" ? "✓ 對了" : "✗ 不對", s.dir === "ccw" ? "teal" : "", { size: 30 });
          return g + P.chips("turn", [["cw", "↻ 順時針"], ["ccw", "↺ 逆時針"]], s.dir, s.done, 368, { size: 31, h: 66 });
        },
        anim: () => true,
        hand: (s) => (s.dir ? [600, 600, 0, 0] : [386, 412, 0, -10]),
        tasks: (s) => [["順時針轉一圈", Boolean(s.done.cw)], ["逆時針轉一圈", Boolean(s.done.ccw)]],
        panel: (s) => H.row(H.btn("↻ 順時針", "turn", "cw"), H.btn("↺ 逆時針", "turn", "ccw")),
      },
    ],
    onStep(s) { s.on = false; },
    tick(s, dt) { if (s.on) { s.tr = Math.min(1, s.tr + dt / 4); if (s.tr >= 1) { s.on = false; s.done[s.dir] = true; } return true; } return false; },
    acts: { spot(s, k) { s.a = SPOT.find((q) => q[0] === k)[2]; s.seen[k] = true; }, turn(s, d) { s.dir = d; s.tr = 0; s.on = true; } },
    quiz: [
      { q: "為什麼會有白天和晚上？", opts: ["地球自己在轉", "太陽繞著地球跑"], a: 0, why: "地球自轉一圈，就是一天。", hint: "回步驟 2，誰在轉？", at: 1 },
      { q: "從北極上空看，地球往哪轉？", opts: ["順時針", "逆時針"], a: 1, why: "也就是由西向東轉。", hint: "哪一邊轉，早上之後才是中午？", at: 1 },
      { q: "太陽為什麼從東邊升起？", opts: ["地球由西向東轉", "太陽由東向西飛"], a: 0, why: "我們跟著地球往東轉，就先看到東邊的太陽。", hint: "坐車往前，路邊的樹看起來往哪跑？" },
    ],
    win: "台灣天亮的時候，美國正好是晚上。",
  });
})(window);
