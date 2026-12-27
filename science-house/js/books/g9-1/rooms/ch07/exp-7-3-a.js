/**
 * exp-7-3-a.js｜7-3 探究實作：月相變化（黑黃球公轉實驗，講義 P.222–223）｜看圖動手版
 * 拖著月球繞地球，看月亮變成什麼樣子 → 自己把月球放到對的位置
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const O = [166, 214];
  const RR = 124;
  const TAU = Math.PI * 2;
  const norm = (a) => ((a % TAU) + TAU) % TAU;
  const PH = [["new", "新月", 0, "初一"], ["fir", "上弦月", Math.PI / 2, "初七、初八"], ["full", "滿月", Math.PI, "十五"], ["las", "下弦月", Math.PI * 1.5, "廿二、廿三"]];
  const near = (a, w) => PH.find((q) => Math.abs(Math.atan2(Math.sin(a - q[2]), Math.cos(a - q[2]))) < (w || 0.17));
  const YEL = "#ffe27a";
  const DK = "#2b3a45";
  /** 從地球看到的月亮：a 是月球的角度，0 是新月，逆時針變大 */
  const moon = (x, y, r, a) => {
    const c = Math.cos(a);
    const wax = Math.sin(a) >= 0;
    const lit = `M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} A ${D.n1(Math.max(0.1, Math.abs(c) * r))} ${r} 0 0 ${c > 0 ? 0 : 1} 0 ${-r} Z`;
    return `<g transform="translate(${x} ${y})">${D.circle(0, 0, r, DK, { s: "#8aa3b0", sw: 4 })}<g transform="scale(${wax ? 1 : -1} 1)"><path d="${lit}" fill="${YEL}"/></g></g>`;
  };
  const space = (s, drag) => {
    const [mx, my] = [O[0] + Math.cos(s.a) * RR, O[1] - Math.sin(s.a) * RR];
    let g = A.defs + D.circle(O[0], O[1], RR, "none", { s: "rgba(255,255,255,.35)", sw: 3, extra: 'stroke-dasharray="8 9"' });
    g += [-92, -46, 0, 46].map((d, i) => { const k = ((s.t || 0) * 0.6 + i * 0.2) % 1; return D.arrow(382, 190 + d, 352 - k * 12, 190 + d, "#ffd84a", 6); }).join("") + A.text(366, 76, "太陽光", { size: 25, fill: "#ffd84a" });
    g += D.circle(O[0], O[1], 34, "#3f9bd8", { s: C.ink, sw: 4 }) + `<path d="M ${O[0]} ${O[1] - 34} A 34 34 0 0 0 ${O[0]} ${O[1] + 34} Z" fill="rgba(6,14,26,.6)"/>` + A.text(O[0], O[1] + 64, "地球", { size: 25 });
    return g + `<g data-drag="moon">${A.hit(mx - 48, my - 48, 96, 96)}${D.circle(mx, my, 25, DK, { s: "#fff", sw: 3 })}<path d="M ${D.n1(mx)} ${D.n1(my - 24)} A 24 24 0 0 1 ${D.n1(mx)} ${D.n1(my + 24)} Z" fill="${YEL}"/>${D.circle(mx, my, 34, "none", { s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' })}</g>`;
  };
  const drag = (fn, end) => ({ moon: { move(s, x, y) { s.a = norm(Math.atan2(O[1] - y, x - O[0])); fn(s); }, end } });
  const GOAL = ["full", "fir", "las"];
  const nm = (k) => PH.find((q) => q[0] === k)[1];
  const check = (s) => { const q = near(s.a, 0.3); if (s.g >= 3) return; if (q && q[0] === GOAL[s.g]) { s.a = q[2]; s.g += 1; s.tip = `<b>對了！</b>${s.g < 3 ? `再來找${nm(GOAL[s.g])}` : "三個都找到了"}`; } else s.tip = `這樣看到的不是<b>${nm(GOAL[s.g])}</b>，再試`; };

  define({
    show: true,
    id: "g9-1-exp-7-3-a",
    code: "CH7 · 7-3A",
    title: "探究實作｜月相變化",
    subtitle: "對應講義 P.222–223｜月亮的形狀，為什麼每天不一樣？",
    state: () => ({ a: 0.75, seen: {}, g: 0, tip: "" }),
    watch: ["phase", "put"],
    steps: [
      {
        name: "繞一圈",
        ask: "月球在地球後面，會看到什麼？",
        guess: { opts: ["滿月", "新月", "半個月亮"], right: 0, why: "太陽照亮的那一面正好對著地球，所以看到整個亮的月亮。" },
        say: (s) => { const q = near(s.a); return Object.keys(s.seen).length === 4 ? "月球永遠亮一半，只是我們<b>看的角度不同</b>" : q ? `${q[3]}看到<b>${q[1]}</b>` : "按住<b>月球</b>，繞地球一圈"; },
        svg: (s) => { const q = near(s.a); return space(s) + D.rect(352, 268, 162, 166, "#0a1a24", { r: 16, s: "#3e6577", sw: 3 }) + moon(433, 366, 48, s.a) + A.text(433, 302, "從地球看", { size: 24, fill: C.soft }) + A.tag(150, 32, q ? q[1] : `農曆約 ${Math.max(1, Math.round((s.a / TAU) * 29.5) + 1)} 日`, q ? "orange" : "", { size: 29 }); },
        anim: () => true,
        hand: (s) => (Object.keys(s.seen).length ? [600, 600, 0, 0] : [O[0] + Math.cos(s.a) * RR + 4, O[1] - Math.sin(s.a) * RR + 8, -80, -30]),
        drags: drag((s) => { const q = near(s.a); if (q) s.seen[q[0]] = true; }),
        tasks: (s) => [[`看到四種月亮（${Object.keys(s.seen).length}/4）`, Object.keys(s.seen).length === 4]],
        panel: (s) => `<div class="tool-btn-grid kit-gap">${PH.map(([k, n]) => H.btn(`${s.seen[k] ? "✓ " : ""}${n}`, "phase", k)).join("")}</div>`,
      },
      {
        name: "放對位置",
        ask: (s) => (s.g < 3 ? `想看到${nm(GOAL[s.g])}，月球放哪裡？` : "三種月亮都放對了！"),
        say: (s) => s.tip || "把<b>月球</b>拖到對的位置，再放開",
        svg: (s) => space(s) + D.rect(352, 268, 162, 166, "#0a1a24", { r: 16, s: "#3e6577", sw: 3 }) + (s.g < 3 ? moon(433, 366, 48, PH.find((q) => q[0] === GOAL[s.g])[2]) + A.text(433, 302, "想看到這個", { size: 24, fill: C.orange }) : A.text(433, 364, "完成", { size: 40, fill: C.teal })),
        anim: () => true,
        hand: (s) => (s.tip ? [600, 600, 0, 0] : [O[0] + Math.cos(s.a) * RR + 4, O[1] - Math.sin(s.a) * RR + 8, -30, 50]),
        drags: drag(() => {}, check),
        tasks: (s) => [[`放對三個位置（${s.g}/3）`, s.g >= 3]],
        panel: (s) => `<div class="tool-btn-grid kit-gap">${[["放右邊", 0], ["放上面", 1], ["放左邊", 2], ["放下面", 3]].map(([n, i]) => H.btn(n, "put", i, { disabled: s.g >= 3 })).join("")}</div>`,
      },
    ],
    onStep(s) { if (s.step === 1 && !s.g) s.a = 5.6; },
    acts: { phase(s, k) { s.a = PH.find((q) => q[0] === k)[2]; s.seen[k] = true; }, put(s, i) { s.a = PH[i][2]; check(s); } },
    quiz: [
      { q: "月亮的形狀為什麼會變？", opts: ["被地球的影子擋住", "我們看到亮面的角度不同"], a: 1, why: "地球影子擋住的時候，叫做月食。", hint: "回步驟 1，月球是不是永遠亮一半？", at: 0 },
      { q: "上弦月是哪一邊亮？", opts: ["右邊", "左邊"], a: 0, why: "上弦月右邊亮，下弦月左邊亮。", hint: "回步驟 1，把月球拖到上面。", at: 0 },
      { q: "農曆十五，太陽、地球、月球怎麼排？", opts: ["地球在中間", "月球在中間"], a: 0, why: "地球在中間，月球亮面對著我們，就是滿月。", hint: "滿月的時候，月球在地球哪一邊？", at: 1 },
    ],
    win: "今天晚上抬頭看，猜猜農曆幾號。",
  });
})(window);
