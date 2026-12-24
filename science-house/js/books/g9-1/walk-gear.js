/** g9-1/walk-gear.js｜九上 26 座實驗台桌上的儀器（寫法見 g8-1/walk-gear.js） */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const PI = Math.PI;
  const { W, FONT, range, steel, iron, brass, rod, beaker, bubbles, card, tag, place, arrow, board, meter, cell, bulb, wire } = SH.GearKit;
  const G = (SH.WalkGear = SH.WalkGear || {});
  const FLAT = { r: [PI / 2, 0, 0] };
  const RED = "plain:#c8372c";
  const BLUE = "plain:#2f62c0";

  /** 座標圖：lines 是 [[顏色, [[x,y], …]], …]，座標 0～1 */
  const graph = (xl, yl, lines) => (c, w, h) => {
    c.fillStyle = "#fffdf4"; c.fillRect(0, 0, w, h);
    const X = (v) => w * (0.16 + v * 0.76);
    const Y = (v) => h * (0.84 - v * 0.7);
    c.strokeStyle = "#e4dcc4"; c.lineWidth = 2;
    range(6, (i) => { c.beginPath(); c.moveTo(X(i / 5), Y(0)); c.lineTo(X(i / 5), Y(1)); c.moveTo(X(0), Y(i / 5)); c.lineTo(X(1), Y(i / 5)); c.stroke(); });
    c.strokeStyle = "#33241a"; c.lineWidth = 5; c.beginPath(); c.moveTo(X(0), Y(1.05)); c.lineTo(X(0), Y(0)); c.lineTo(X(1.04), Y(0)); c.stroke();
    c.fillStyle = "#33241a"; c.textAlign = "center"; c.font = `900 ${h * 0.11}px ${FONT}`; c.fillText(xl, X(1), h * 0.97); c.fillText(yl, w * 0.07, Y(0.9));
    lines.forEach(([col, pts]) => { c.strokeStyle = col; c.lineWidth = 9; c.lineJoin = "round"; c.beginPath(); pts.forEach((p, i) => c[i ? "lineTo" : "moveTo"](X(p[0]), Y(p[1]))); c.stroke(); });
  };
  const stand = (x, h, z) => [["box", [0.36, 0.05, 0.34], [x, 0.03, z], W.dark], ["cyl", [0.04, h, 0.04], [x, h / 2, z], steel]];
  const wheel = (x, y, z, d) => ["cyl", [d, 0.06, d], [x, y, z], "plain:#2a2a2e", FLAT];
  const book = (x, y, w, c) => [["box", [w, 0.075, 0.34], [x, y, 0], `plain:${c}`], ["box", [w - 0.02, 0.055, 0.345], [x + 0.015, y, 0.005], "plain:#f4efe0"]];
  const brick = (x, y, z) => ["box", [0.2, 0.1, 0.24], [x, y, z || 0], "brick:#c8704a"];

  /* ---------- 第 1 章 ---------- */
  // 走到 +2 停一下，再走回來
  const walkX = (t) => { const u = (t % 8) / 8; return u < 0.35 ? u / 0.35 : u < 0.6 ? 1 : u < 0.95 ? 1 - (u - 0.6) / 0.35 : 0; };
  G["g9-1-exp-1-2"] = () => {
    const parts = [["box", [2.2, 0.03, 0.26], [0, 0.02, 0.22], W.light], ["box", [0.9, 0.05, 0.12], [0.52, 0.03, -0.25], W.dark]];
    range(7, (i) => parts.push(["box", [0.015, 0.012, i === 3 ? 0.24 : 0.16], [-0.96 + i * 0.32, 0.04, 0.22], i === 3 ? RED : "plain:#33241a"]));
    return {
      parts,
      subs: [{ pivot: [0, 0.04, 0.18], parts: [["cyl", [0.13, 0.05, 0.13], [0, 0.03, 0], W.dark], ["cone", [0.17, 0.26, 0.15], [0, 0.18, 0], BLUE], ["ball", [0.15, 0.16, 0.15], [0, 0.38, 0], "plain:#e0a884"], ["ball", [0.16, 0.1, 0.16], [0, 0.43, -0.01], "plain:#2a1a12"]], tick(g, t) { g.position.x = walkX(t) * 0.64; } },
        { pivot: [0, 0, -0.2], parts: [["ball", [0.05, 0.05, 0.03], [0, 0, 0], "glow:#ff4a2a"]], tick(g, t) { const u = (t % 8) / 8; g.position.x = 0.52 + (0.16 + u * 0.76 - 0.5) * 0.92; g.position.y = 0.42 + (0.5 - (0.84 - walkX(t) * 0.8 * 0.7)) * 0.66; } }],
      signs: [board(0.52, 0.42, -0.22, 0.92, 0.66, graph("t", "X", [["#2f62c0", [[0, 0], [0.35, 0.8], [0.6, 0.8], [0.95, 0], [1, 0]]]])), tag(0, "0", 0.44), tag(-0.96, "−3 m", 0.44), tag(0.96, "+3 m", 0.44), board(-0.62, 0.4, -0.22, 0.7, 0.36, card("走走停停", "圖怎麼畫？"))],
    };
  };
  G["g9-1-exp-1-3"] = () => {
    const cartX = (t) => { const u = Math.min(1, (t % 4) / 2.6); return u * u; };
    return {
      parts: [["box", [2.1, 0.05, 0.36], [0.02, 0.03, -0.14], W.light], ["box", [0.3, 0.2, 0.26], [-0.9, 0.15, -0.14], "plain:#3a62a8"], ["cyl", [0.16, 0.04, 0.16], [-0.9, 0.27, -0.14], steel], ["box", [0.06, 0.18, 0.36], [1.05, 0.14, -0.14], W.dark], ["box", [2.0, 0.012, 0.15], [0, 0.012, 0.42], "plain:#fffdf4"]].concat(
        // 越來越快：點和點的距離一次比一次大
        range(9, (i) => ["cyl", [0.035, 0.014, 0.035], [-0.92 + i * i * 0.0285, 0.016, 0.42], "plain:#26262a"])),
      subs: [{ pivot: [-0.5, 0.06, -0.14], parts: [["box", [0.34, 0.1, 0.24], [0, 0.11, 0], RED], ["cyl", [0.13, 0.16, 0.13], [0, 0.24, 0], iron], wheel(-0.11, 0.05, 0.13, 0.1), wheel(0.11, 0.05, 0.13, 0.1), wheel(-0.11, 0.05, -0.13, 0.1), wheel(0.11, 0.05, -0.13, 0.1)], tick(g, t) { g.position.x = -0.5 + cartX(t) * 1.3; } },
        { pivot: [-0.76, 0.17, -0.14], parts: [["box", [1, 0.008, 0.08], [0.5, 0, 0], "plain:#fffdf4"]], tick(g, t) { g.scale.x = 0.1 + cartX(t) * 1.3; } }],
      signs: [tag(-0.9, "打點計時器", 0.1), tag(0.3, "紙帶：點變疏就是變快", 0.24)],
    };
  };

  /* ---------- 第 2 章 ---------- */
  G["g9-1-exp-2-1"] = () => {
    const parts = [];
    range(4, (i) => parts.push(["cyl", [0.24, 0.09, 0.24], [-0.6, 0.15 + i * 0.094, 0], W.light], ["cyl", [0.17, 0.094, 0.17], [-0.6, 0.151 + i * 0.094, 0], i % 2 ? RED : "plain:#26262a"]));
    return {
      parts,
      subs: [{ // 直尺快速切過最底下的棋子，上面的留在原地
        pivot: [-1.0, 0.035, 0], parts: [["box", [0.5, 0.025, 0.1], [-0.02, 0, 0], steel]], tick(g, t) { const u = t % 2.4; g.position.x = -1.0 + (u < 0.18 ? (u / 0.18) * 0.3 : Math.max(0, 0.3 - (u - 0.6) * 0.3) * (u > 0.6 ? 1 : 1)); },
      }, { pivot: [-0.6, 0.053, 0], parts: [["cyl", [0.24, 0.09, 0.24], [0, 0, 0], W.light], ["cyl", [0.17, 0.094, 0.17], [0, 0.001, 0], RED]], tick(g, t) { const u = t % 2.4; g.position.x = -0.6 + (u < 0.1 ? 0 : u < 2 ? (1 - Math.exp(-(u - 0.1) * 7)) * 0.52 : 0.52 * (1 - (u - 2) / 0.4)); } },
        { // 吸管往右移再急停，裡面的迴紋針繼續往前
          pivot: [0.5, 0.42, 0], parts: [["cyl", [0.11, 0.62, 0.11], [0, 0, 0], "glass:#ff9a90", { r: [0, 0, PI / 2] }]], tick(g, t) { const u = t % 2.4; g.position.x = 0.42 + (u < 0.5 ? u * 0.4 : u < 1.8 ? 0.2 : 0.2 * (1 - (u - 1.8) / 0.6)); } },
        { pivot: [0.42, 0.42, 0], parts: [["ring", [0.2, 0.07, 0.4], [0, 0, 0], steel], ["ring", [0.14, 0.045, 0.4], [0.02, 0, 0], steel]], tick(g, t) { const u = t % 2.4; g.position.x = 0.3 + (u < 0.5 ? u * 0.4 : u < 1.0 ? 0.2 + (u - 0.5) * 0.8 : u < 1.8 ? 0.6 : 0.6 * (1 - (u - 1.8) / 0.6)); } }],
      signs: [tag(-0.55, "快切：上面留原地"), tag(0.6, "急停：迴紋針往前")],
    };
  };
  G["g9-1-exp-2-2"] = () => {
    const skate = (load, a, z) => ({ pivot: [-0.8, 0.05, z], parts: [["box", [0.5, 0.03, 0.18], [0, 0.1, 0], "plain:#d8903a"], wheel(-0.16, 0.05, 0.07, 0.09), wheel(0.16, 0.05, 0.07, 0.09), wheel(-0.16, 0.05, -0.07, 0.09), wheel(0.16, 0.05, -0.07, 0.09)].concat(range(load, (i) => brick(0, 0.165 + i * 0.105, 0)), arrow(-0.52, 0.2, -0.24, 0.2, 0, 0.035, RED)), tick(g, t) { const u = Math.min(1.7, t % 2.6); g.position.x = -0.62 + Math.min(1.42, a * u * u); } });
    return { parts: [["box", [2.2, 0.03, 0.96], [0, 0.015, -0.02], "stone:#c9c1ae"]], subs: [skate(1, 0.5, -0.22), skate(3, 0.17, 0.2)], signs: [tag(-0.4, "推力一樣"), tag(0.55, "質量小，加速快")] };
  };
  G["g9-1-exp-2-3"] = () => {
    const parts = [];
    range(8, (r) => range(2, (k) => parts.push(["box", [0.24, 0.1, 0.36], [0.62 + (k - 0.5) * 0.25, 0.06 + r * 0.108, (r % 2) * 0.03 - 0.02], "brick:#c8704a"])));
    return {
      parts,
      subs: [{ // 推牆的人偶：推越用力，自己被推回來的力也越大
        pivot: [0.02, 0, 0], parts: [["cyl", [0.08, 0.36, 0.08], [-0.1, 0.18, 0.05], BLUE, { r: [0, 0, -0.25] }], ["cyl", [0.08, 0.36, 0.08], [-0.02, 0.18, -0.05], BLUE], ["box", [0.18, 0.32, 0.22], [0.02, 0.5, 0], "plain:#e0a03a", { r: [0, 0, -0.15] }], ["ball", [0.2, 0.22, 0.2], [0.08, 0.78, 0], "plain:#e0a884"], ["ball", [0.21, 0.13, 0.21], [0.07, 0.85, 0], "plain:#2a1a12"], ["cyl", [0.06, 0.34, 0.06], [0.22, 0.58, 0.09], "plain:#e0a884", { r: [0, 0, PI / 2] }], ["cyl", [0.06, 0.34, 0.06], [0.22, 0.58, -0.09], "plain:#e0a884", { r: [0, 0, PI / 2] }]], tick(g, t) { g.rotation.z = -0.05 - Math.max(0, Math.sin(t * 1.6)) * 0.07; } },
        { pivot: [0.36, 1.02, 0.1], parts: arrow(0, 0, 0.5, 0, 0, 0.045, RED), tick(g, t) { g.scale.x = 0.5 + Math.max(0, Math.sin(t * 1.6)) * 0.7; } }, { pivot: [0.3, 1.02, 0.1], parts: arrow(0, 0, -0.5, 0, 0, 0.045, BLUE), tick(g, t) { g.scale.x = 0.5 + Math.max(0, Math.sin(t * 1.6)) * 0.7; } }],
      signs: [tag(-0.4, "牆推人"), tag(0.6, "人推牆"), board(-0.72, 0.5, -0.1, 0.62, 0.36, card("一樣大", "方向相反"))],
    };
  };
  G["g9-1-exp-2-4"] = () => ({
    parts: [["ring", [0.8, 0.8, 1.6], [-0.55, 0.06, 0], "plain:#d8c48a", FLAT], ["cyl", [0.8, 0.1, 0.8], [-0.55, 0.06, 0], "glass:#f6e6b0"], ["ring", [0.8, 0.8, 1.6], [0.5, 0.62, -0.05], "plain:#d8c48a", { r: [PI / 2 - 0.3, 0, 0] }]].concat(arrow(0.86, 0.12, 0.86, 0.5, -0.1, 0.03, BLUE)),
    subs: [{ pivot: [-0.55, 0.05, 0], parts: [["cyl", [0.15, 0.03, 0.15], [0.29, 0, 0], brass]], tick(g, t) { g.rotation.y = t * 5; } },
      { // 膠帶提起來：先沿著圓走，之後沿切線直直飛出去
        pivot: [0.5, 0.03, 0], parts: [["cyl", [0.15, 0.03, 0.15], [0, 0, 0], brass]], tick(g, t) { const u = t % 3; const a = PI + Math.min(u, 1.05) * 4.488; const f = Math.max(0, u - 1.05) * 1.2; g.position.set(0.5 + Math.cos(a) * 0.29 + Math.min(f, 0.34) * -Math.sin(a), 0.03, -0.05 - Math.sin(a) * 0.29 - Math.min(f, 0.34) * Math.cos(a)); } }],
    signs: [tag(-0.55, "膠帶給向心力"), tag(0.5, "提起：沿切線飛")],
  });
  G["g9-1-exp-2-5-a"] = () => {
    const spin = (x, bend, speed) => ({ pivot: [x, 0.72, 0], parts: [-1, 1].flatMap((s) => [["cyl", [0.05, 0.3, 0.05], [s * 0.16, 0, 0], "plain:#e86a5a", { r: [0, 0, PI / 2] }], ["cyl", [0.05, 0.18, 0.05], [s * (0.31 + Math.cos(bend) * 0.08), 0, -s * Math.sin(bend) * 0.08], "plain:#f0c33c", { r: [0, s > 0 ? bend : bend, PI / 2] }]]).concat([["ball", [0.09, 0.09, 0.09], [0, 0, 0], steel]]), tick(g, t) { g.rotation.y = t * speed; } });
    return { parts: [-0.55, 0.55].flatMap((x) => [["cyl", [0.4, 0.06, 0.4], [x, 0.03, 0], W.dark], ["cyl", [0.03, 0.7, 0.03], [x, 0.36, 0], steel]]), subs: [spin(-0.55, PI / 2, 7), spin(0.55, 0.5, 2.2)], signs: [tag(-0.55, "彎 90°：轉得快"), tag(0.55, "彎得少：轉得慢")] };
  };
  G["g9-1-exp-2-5-b"] = () => ({
    parts: [["cone", [0.5, 0.36, 0.42], [0, 0.18, 0], "plain:#3a62a8"]],
    subs: [{ // 左邊 1 塊 × 4 格 ＝ 右邊 2 塊 × 2 格
      pivot: [0, 0.38, 0], parts: [["box", [2.1, 0.05, 0.26], [0, 0, 0], W.light], brick(-0.8, 0.08), brick(0.4, 0.08), brick(0.4, 0.185)].concat(range(11, (i) => ["box", [0.012, 0.054, 0.264], [-1 + i * 0.2, 0, 0], "plain:#5a3a20"])), tick(g, t) { g.rotation.z = Math.sin(t * 1.5) * 0.025; } }],
    signs: [tag(-0.76, "1 塊 × 4 格"), tag(0.46, "2 塊 × 2 格")],
  });

  /* ---------- 第 3 章 ---------- */
  G["g9-1-exp-3-1"] = () => {
    const cage = [];
    range(5, (i) => cage.push(["box", [0.012, 0.24, 0.3], [-0.2 + i * 0.1, 0.3, 0], steel]));
    [0.2, 0.3, 0.42].forEach((y) => cage.push(["box", [0.44, 0.014, 0.012], [0, y, 0.15], steel], ["box", [0.44, 0.014, 0.012], [0, y, -0.15], steel]));
    return {
      parts: [["box", [2.2, 0.03, 0.6], [0, 0.015, 0], "stone:#d8d0bc"]].concat(range(11, (i) => ["box", [0.014, 0.034, i % 5 ? 0.12 : 0.24], [-0.95 + i * 0.19, 0.017, 0.24], "plain:#33241a"])),
      subs: [{ pivot: [-0.6, 0.03, -0.04], parts: cage.concat([["box", [0.44, 0.02, 0.3], [0, 0.17, 0], steel], ["cyl", [0.04, 0.36, 0.04], [-0.3, 0.46, 0], RED, FLAT], rod(-0.2, 0.42, -0.3, 0.46, 0.14, 0.02, steel), rod(-0.2, 0.42, -0.3, 0.46, -0.14, 0.02, steel), wheel(-0.16, 0.06, 0.12, 0.11), wheel(0.16, 0.06, 0.12, 0.11), wheel(-0.16, 0.06, -0.12, 0.11), wheel(0.16, 0.06, -0.12, 0.11), ["box", [0.2, 0.16, 0.2], [0, 0.27, 0], "plain:#d8903a"]], arrow(-0.62, 0.46, -0.34, 0.46, 0, 0.04, RED)), tick(g, t) { const u = Math.min(1.6, t % 2.6); g.position.x = -0.42 + u * u * 0.44; } }],
      signs: [tag(-0.5, "推力 F"), tag(0.45, "位移 S")],
    };
  };
  const drop = (x, h, n, y0, slow) => ({ pivot: [x, 0, 0], parts: range(n, (i) => book(0, i * 0.08, 0.34, ["#3a62a8", "#b0302a", "#3f8a4a"][i % 3])).flat(), tick(g, t) { const u = t % 2.4; const f = Math.max(0, u - 0.8) * (slow || 1); g.position.y = Math.max(y0, h - f * f * 4.9) ; } });
  const palm = (x) => [["box", [0.34, 0.09, 0.32], [x, 0.13, 0], "plain:#e0a884"], ["box", [0.24, 0.16, 0.24], [x, 0.05, 0], "plain:#3a62a8"]].concat(range(4, (i) => ["cyl", [0.06, 0.18, 0.06], [x - 0.12 + i * 0.08, 0.14, 0.22], "plain:#e0a884", FLAT]));
  G["g9-1-exp-3-2-a"] = () => ({
    parts: palm(-0.8).concat(palm(-0.28), palm(0.36), palm(0.88)),
    subs: [drop(-0.8, 0.62, 1, 0.215), drop(-0.28, 0.62, 3, 0.215), drop(0.36, 0.45, 1, 0.215), drop(0.88, 0.95, 1, 0.215)],
    signs: [tag(-0.54, "同高：重的比較痛"), tag(0.62, "同重：快的比較痛")],
  });
  G["g9-1-exp-3-2-b"] = () => {
    const parts = stand(-1.05, 1.3, -0.2);
    parts.push(["box", [0.12, 1.2, 0.02], [-0.94, 0.62, -0.2], W.light]);
    range(13, (i) => parts.push(["box", [i % 3 ? 0.05 : 0.1, 0.01, 0.026], [-0.94, 0.08 + i * 0.09, -0.2], "plain:#33241a"]));
    // 黏土凹陷：越高、越重，坑越深
    [[-0.6, 0.02], [0.05, 0.06], [0.7, 0.06]].forEach(([x, d]) => parts.push(["box", [0.52, 0.16 - d, 0.44], [x, (0.16 - d) / 2, 0], "plain:#b5673f"], ["box", [0.08, 0.16, 0.44], [x - 0.23, 0.08, 0], "plain:#c0764a"], ["box", [0.08, 0.16, 0.44], [x + 0.23, 0.08, 0], "plain:#c0764a"]));
    return { parts, subs: [drop(-0.6, 0.45, 1, 0.18), drop(0.05, 1.05, 1, 0.14), drop(0.7, 0.45, 3, 0.14)], signs: [tag(-0.6, "30 cm，1 本"), tag(0.05, "90 cm，1 本"), tag(0.7, "30 cm，3 本")] };
  };
  G["g9-1-exp-3-3"] = () => {
    const A = 0.62;
    const ang = (t) => Math.cos(t * 2.4) * A;
    const L = 0.95;
    const ep = (t) => (1 - Math.cos(ang(t))) / (1 - Math.cos(A));
    const bar = (x, c, f) => ({ pivot: [x, 0.09, 0], parts: [["box", [0.16, 0.6, 0.12], [0, 0.3, 0], c]], tick(g, t) { g.scale.y = Math.max(0.02, f(t)); } });
    return {
      parts: [["box", [1.4, 0.06, 0.4], [-0.35, 0.03, -0.05], W.dark], ["box", [0.06, 1.28, 0.08], [-1.0, 0.66, -0.12], W.mid], ["box", [0.06, 1.28, 0.08], [0.3, 0.66, -0.12], W.mid], ["box", [1.36, 0.07, 0.1], [-0.35, 1.28, -0.12], W.mid], ["box", [0.06, 0.06, 0.16], [-0.35, 1.24, -0.04], steel], ["box", [0.62, 0.08, 0.3], [0.82, 0.04, 0], W.dark]].concat(
        [-A, 0, A].map((a) => ["ball", [0.05, 0.05, 0.02], [-0.35 + Math.sin(a) * L, 1.24 - Math.cos(a) * L, -0.08], "glow:#ffb03a"])),
      subs: [{ pivot: [-0.35, 1.24, 0], parts: [["cyl", [0.012, L, 0.012], [0, -L / 2, 0], "plain:#f0ead8"], ["ball", [0.19, 0.19, 0.19], [0, -L, 0], brass]], tick(g, t) { g.rotation.z = ang(t); } }, bar(0.68, RED, (t) => 1 - ep(t)), bar(0.96, BLUE, ep)],
      signs: [tag(-0.92, "A"), tag(-0.35, "B：最快"), tag(0.22, "C"), tag(0.66, "動能"), tag(0.98, "位能")],
    };
  };
  G["g9-1-exp-3-4"] = () => {
    const parts = [
      // 剪刀（槓桿）、斜面、螺絲起子（輪軸）、滑輪
      ["box", [0.04, 0.5, 0.02], [-0.92, 0.3, 0], steel, { r: [0, 0, 0.3] }], ["box", [0.04, 0.5, 0.02], [-0.82, 0.3, 0.02], steel, { r: [0, 0, -0.3] }], ["ring", [0.17, 0.2, 0.7], [-0.98, 0.1, 0], RED], ["ring", [0.17, 0.2, 0.7], [-0.76, 0.1, 0], RED], ["ball", [0.05, 0.05, 0.05], [-0.87, 0.28, 0.02], brass],
      ["box", [0.62, 0.035, 0.34], [-0.28, 0.17, 0], W.light, { r: [0, 0, 0.5] }], ["box", [0.05, 0.3, 0.34], [-0.03, 0.15, 0], W.dark],
      ["cyl", [0.13, 0.3, 0.13], [0.34, 0.5, 0], RED], ["cyl", [0.05, 0.34, 0.05], [0.34, 0.2, 0], steel], ["box", [0.26, 0.05, 0.26], [0.34, 0.02, 0], W.dark],
      ["box", [0.5, 0.05, 0.3], [0.88, 0.03, 0], W.dark], ["box", [0.05, 1.1, 0.06], [1.1, 0.56, -0.06], W.mid], ["box", [0.34, 0.05, 0.06], [0.96, 1.1, -0.06], W.mid], ["cyl", [0.24, 0.05, 0.24], [0.86, 0.93, -0.02], brass, FLAT], ["ring", [0.27, 0.27, 0.8], [0.86, 0.93, -0.02], iron],
    ];
    const lift = (t) => 0.5 - 0.5 * Math.cos(t * 1.2);
    return { parts, subs: [{ pivot: [-0.45, 0.2, 0], parts: [["cyl", [0.17, 0.22, 0.17], [0, 0, 0], W.mid, FLAT], ["ring", [0.17, 0.17, 0.6], [0, 0, 0.11], iron]], tick(g, t) { const u = lift(t); g.position.set(-0.5 + u * 0.36, 0.16 + u * 0.197, 0); g.rotation.z = -u * 4.2; } },
      { pivot: [0.74, 0.3, 0], parts: [["cyl", [0.012, 1, 0.012], [0, 0.5, 0], "plain:#e8dcc0"]], tick(g, t) { const y = 0.24 + lift(t) * 0.35; g.position.y = y; g.scale.y = 0.93 - y; } }, { pivot: [0.74, 0.2, 0], parts: [["box", [0.16, 0.16, 0.16], [0, 0, 0], iron]], tick(g, t) { g.position.y = 0.16 + lift(t) * 0.35; } },
      { pivot: [0.98, 0.93, 0], parts: [["cyl", [0.012, 1, 0.012], [0, -0.5, 0], "plain:#e8dcc0"], ["ball", [0.06, 0.03, 0.06], [0, -1, 0], RED]], tick(g, t) { g.scale.y = 0.3 + lift(t) * 0.35; } }],
      signs: [tag(-0.87, "槓桿"), tag(-0.28, "斜面"), tag(0.34, "輪軸"), tag(0.88, "滑輪")] };
  };

  /* ---------- 第 4 章 ---------- */
  G["g9-1-exp-4-1-a"] = () => ({
    parts: [["box", [0.5, 0.06, 0.42], [-0.72, 0.04, 0.05], "plain:#c8586a", { r: [0, 0.2, 0] }], ["box", [0.4, 0.05, 0.34], [-0.7, 0.09, 0.05], "plain:#d86a7a", { r: [0, -0.1, 0] }], ["cyl", [0.8, 0.02, 0.6], [0.35, 0.02, 0.05], "plain:#f0ead8"]],
    subs: [{ pivot: [0.35, 0.74, 0], parts: [["box", [0.72, 0.012, 0.5], [0, 0, 0], "liquid:#9fd0f0"], ["box", [0.72, 0.012, 0.5], [0, 0.03, 0], "liquid:#9fd0f0", { r: [0, 0, 0.05] }]].concat(range(5, (i) => ["box", [0.07, 0.014, 0.014], [-0.26 + i * 0.13, -0.03, 0.26], BLUE])), tick(g, t) { g.position.y = 0.72 + Math.sin(t * 1.3) * 0.12; } }].concat(
      // 衛生紙屑被吸上來
      range(14, (i) => ({ pivot: [0.35 + Math.cos(i * 2.4) * 0.27, 0.04, 0.05 + Math.sin(i * 2.4) * 0.18], parts: [["box", [0.055, 0.008, 0.045], [0, 0, 0], "plain:#ffffff", { r: [i, i * 2, 0] }]], tick(g, t) { const near = Math.max(0, -Math.sin(t * 1.3 - i * 0.04)); g.position.y = 0.045 + near ** 1.5 * 0.5; g.rotation.y = near * 3; } }))),
    signs: [tag(-0.72, "布料摩擦"), tag(0.35, "吸起紙屑")],
  });
  G["g9-1-exp-4-1-b"] = () => {
    const near = (t) => Math.max(0, Math.sin(t * 1.1)); // 帶電板靠近的程度
    const foil = (s) => ({ pivot: [0.1, 0.5, 0], parts: [["box", [0.11, 0.24, 0.006], [0, -0.12, 0], "metal:#e2e4e6", { r: [0, PI / 2, 0] }]], tick(g, t) { g.rotation.z = s * (0.05 + near(t) * 0.62); } });
    return {
      parts: [["cyl", [0.6, 0.62, 0.6], [0.1, 0.32, 0], "glass:#e8f6fc"], ["cone", [0.6, 0.18, 0.6], [0.1, 0.72, 0], "glass:#e8f6fc"], ["cyl", [0.2, 0.12, 0.2], [0.1, 0.84, 0], "plain:#6f4a30"], ["cyl", [0.03, 0.56, 0.03], [0.1, 0.76, 0], brass], ["ball", [0.16, 0.16, 0.16], [0.1, 1.08, 0], brass]],
      subs: [foil(1), foil(-1), { pivot: [-0.9, 1.1, 0], parts: [["box", [0.5, 0.36, 0.014], [-0.1, 0, 0], "liquid:#9fd0f0"]].concat(range(4, (i) => ["box", [0.06, 0.016, 0.02], [-0.02 + (i % 2) * 0.12, -0.1 + Math.floor(i / 2) * 0.18, 0.01], BLUE])), tick(g, t) { g.position.x = -0.78 + near(t) * 0.5; } }],
      signs: [board(0.78, 0.42, -0.1, 0.56, 0.4, card("靠近就張開", "拿開就合起來")), tag(-0.72, "帶負電的板子"), tag(0.1, "驗電瓶")],
    };
  };
  // 串聯：一條路，並聯：兩條路；電表指針位置照實測比例
  const circuit = (letter, color, k) => {
    const parts = cell(-0.94, 0.1, -0.3, 1).concat(cell(-0.56, 0.1, -0.3, 1), cell(0.24, 0.1, -0.3, 1), cell(0.62, 0.1, -0.3, 1));
    [[-0.75, true], [0.43, true]].forEach(([x]) => parts.push(["box", [0.86, 0.05, 0.22], [x, 0.025, -0.3], W.light]));
    parts.push.apply(parts, bulb(-0.98, 0.28).concat(bulb(-0.42, 0.28), bulb(0.62, 0.02), bulb(0.62, 0.34)));
    // 串聯迴路
    parts.push.apply(parts, wire([[-1.12, 0.1, -0.3], [-1.12, 0.1, 0.28], [-1.0, 0.1, 0.28]], "#26262a").concat(wire([[-0.93, 0.1, 0.28], [-0.47, 0.1, 0.28]], "#c8372c"), wire([[-0.37, 0.1, 0.28], [-0.24, 0.1, 0.28], [-0.24, 0.1, -0.3], [-0.38, 0.1, -0.3]], "#c8372c")));
    // 並聯迴路
    parts.push.apply(parts, wire([[0.06, 0.1, -0.3], [0.06, 0.1, 0.34], [0.57, 0.1, 0.34]], "#26262a").concat(wire([[0.06, 0.1, 0.02], [0.57, 0.1, 0.02]], "#26262a"), wire([[0.67, 0.1, 0.34], [1.1, 0.1, 0.34], [1.1, 0.1, -0.3], [0.8, 0.1, -0.3]], "#c8372c"), wire([[0.67, 0.1, 0.02], [1.1, 0.1, 0.02]], "#c8372c")));
    const a = meter(-0.68, -0.02, letter, color, k[0]);
    const b = meter(0.32, -0.02, letter, color, k[1]);
    return { parts: parts.concat(a.parts, b.parts), signs: a.signs.concat(b.signs) };
  };
  G["g9-1-exp-4-2"] = () => { const c = circuit("A", "#3a62a8", [0.3, 0.8]); c.signs.push(tag(-0.68, "串聯：電流相同", 0.5), tag(0.55, "並聯：電流分開走", 0.5)); return c; };
  G["g9-1-exp-4-3"] = () => { const c = circuit("V", "#3f8a4a", [0.4, 0.8]); c.signs.push(tag(-0.68, "串聯：電壓分掉", 0.5), tag(0.55, "並聯：電壓相同", 0.5)); return c; };
  G["g9-1-exp-4-4"] = () => {
    const mA = meter(-0.2, 0.06, "mA", "#3a62a8", 0.6);
    const V = meter(0.22, 0.06, "V", "#3f8a4a", 0.6);
    return {
      parts: [["box", [1.05, 0.05, 0.24], [-0.02, 0.025, -0.3], W.light]].concat(cell(-0.38, 0.12, -0.3, 1), cell(-0.02, 0.12, -0.3, 1), cell(0.34, 0.12, -0.3, 1), mA.parts, V.parts,
        [["cyl", [0.045, 0.4, 0.045], [-0.8, 0.14, 0.2], "plain:#2a2a30", { r: [0, 0, PI / 2] }], ["box", [0.06, 0.12, 0.1], [-0.98, 0.09, 0.2], brass], ["box", [0.06, 0.12, 0.1], [-0.62, 0.09, 0.2], brass],
          ["cyl", [0.13, 0.13, 0.13], [-0.8, 0.36, -0.2], "liquid:#ff5a4a"], ["ball", [0.13, 0.13, 0.13], [-0.8, 0.43, -0.2], "glow:#ff6a5a"], ["cyl", [0.014, 0.28, 0.014], [-0.83, 0.17, -0.2], steel], ["cyl", [0.014, 0.21, 0.014], [-0.77, 0.2, -0.2], steel], ["box", [0.24, 0.06, 0.2], [-0.8, 0.03, -0.2], W.dark]],
        wire([[-0.59, 0.1, 0.2], [-0.4, 0.1, 0.2]], "#c8372c")),
      signs: mA.signs.concat(V.signs, [board(0.82, 0.42, -0.12, 0.6, 0.58, graph("V", "I", [["#33343a", [[0, 0], [0.95, 0.8]]], ["#d8402e", [[0, 0], [0.55, 0.02], [0.68, 0.18], [0.76, 0.9]]]])), tag(-0.8, "鉛筆芯、LED"), tag(0.02, "兩種電表", 0.5), tag(0.82, "黑：鉛筆芯　紅：LED")]),
    };
  };

  /* ---------- 第 5 章 ---------- */
  G["g9-1-exp-5-3-a"] = () => {
    const parts = [["box", [2.1, 0.05, 0.9], [0, 0.025, -0.04], W.mid], ["box", [2.1, 0.2, 0.4], [0, 0.15, -0.28], W.dark]];
    const speck = (x, z, cols, n, s) => range(n, (i) => { const a = i * 2.4; const e = 1 - ((i + 0.5) / n) * 0.85; const r = Math.sqrt(1 - e * e); parts.push(["rock", [s, s * 0.6, s], [x + Math.cos(a) * r * 0.17, 0.12 + e * 0.13 + (z < 0 ? 0.2 : 0), z + Math.sin(a) * r * 0.14], `plain:${cols[i % cols.length]}`, { r: [i, i, 0] }]); });
    const base = (x, z, c) => parts.push(["rock", [0.38, 0.32, 0.32], [x, z < 0 ? 0.35 : 0.15, z], `stone:${c}`, { r: [0.4, x * 3, 0.2] }]);
    // 花崗岩：黑白粉紅的晶粒；玄武岩：黑又有氣孔
    base(-0.82, -0.26, "#d8ccc4"); speck(-0.82, -0.26, ["#2a2624", "#f6f2ea", "#e0a898"], 22, 0.075);
    base(-0.82, 0.2, "#4a4644"); speck(-0.82, 0.2, ["#1a1816"], 16, 0.04);
    // 砂岩、石灰岩：一層一層
    range(5, (i) => parts.push(["box", [0.42 - i * 0.02, 0.06, 0.3], [0, 0.28 + i * 0.058, -0.26], ["plain:#c89a62", "plain:#dcb47c"][i % 2], { r: [0, 0.1 + i * 0.03, 0] }]));
    range(4, (i) => parts.push(["box", [0.42 - i * 0.03, 0.07, 0.3], [0, 0.085 + i * 0.068, 0.2], ["plain:#cfcabc", "plain:#bdb8aa"][i % 2], { r: [0, -0.1 - i * 0.04, 0] }]));
    range(4, (i) => parts.push(["ring", [0.07, 0.07, 0.6], [-0.12 + i * 0.08, 0.16 + (i % 2) * 0.07, 0.36], "plain:#f0ece0"]));
    // 板岩：薄片；大理岩：白底灰紋
    range(9, (i) => parts.push(["box", [0.4 - (i % 3) * 0.03, 0.022, 0.3], [0.82 + (i % 2) * 0.012, 0.27 + i * 0.026, -0.26], i % 2 ? "plain:#4a5058" : "plain:#5c646c", { r: [0, i * 0.02, 0.12] }]));
    parts.push(["box", [0.36, 0.24, 0.26], [0.82, 0.17, 0.18], "plain:#f7f6f2", { r: [0, -0.2, 0] }]); range(3, (i) => parts.push(["box", [0.3 - i * 0.06, 0.012, 0.012], [0.8, 0.11 + i * 0.055, 0.315], "plain:#9aa0a2", { r: [0, -0.2, 0.3 + i * 0.12] }]));
    parts.push(["ring", [0.3, 0.3, 0.7], [0.42, 0.4, 0.1], brass, { r: [-0.5, 0, 0] }], ["cyl", [0.27, 0.016, 0.27], [0.42, 0.4, 0.1], "glass:#ffffff", { r: [PI / 2 - 0.5, 0, 0] }], ["cyl", [0.05, 0.3, 0.05], [0.42, 0.18, 0.2], W.dark, { r: [-0.4, 0, 0] }]);
    return { parts, signs: [tag(-0.82, "火成岩"), tag(0, "沉積岩"), tag(0.82, "變質岩")] };
  };
  G["g9-1-exp-5-3-b"] = () => ({
    parts: [["box", [2.1, 0.04, 0.8], [0, 0.02, -0.06], "plain:#3a3632"], ["rock", [0.44, 0.28, 0.36], [-0.78, 0.17, -0.08], "plain:#e6ece2", { r: [0.3, 0.6, 0] }], ["rock", [0.26, 0.18, 0.22], [-0.56, 0.12, 0.12], "plain:#dfe6da"],
      // 方解石：斜斜的平行六面體
      ["box", [0.36, 0.26, 0.3], [-0.06, 0.18, -0.08], "liquid:#f6ead0", { r: [0, 0.5, 0.26] }], ["box", [0.2, 0.15, 0.18], [0.17, 0.12, 0.12], "liquid:#fbf2dc", { r: [0, 0.2, 0.26] }],
      ["cyl", [0.13, 0.1, 0.13], [0.34, 0.86, -0.02], "plain:#b0302a", { r: [0, 0, -0.7] }], rod(0.02, 0.5, 0.3, 0.82, -0.02, 0.035, "glass:#ffffff")].concat(
      [[0.7, -0.08, 0.62, 0], [0.86, 0.04, 0.4, 0.25], [0.56, 0.05, 0.36, -0.3]].flatMap(([x, z, h, a]) => [["cyl", [0.16, h * 0.8, 0.16], [x, h * 0.4 + 0.04, z], "liquid:#f2f6fa", { r: [0, 0, -a] }], ["cone", [0.16, h * 0.26, 0.16], [x + Math.sin(a) * h * 0.52, h * 0.4 + 0.04 + Math.cos(a) * h * 0.52, z], "liquid:#ffffff", { r: [0, 0, -a] }]]),
      [["cyl", [0.03, 0.4, 0.03], [0.98, 0.06, 0.24], iron, { r: [0, 0.4, PI / 2] }], ["cyl", [0.08, 0.02, 0.08], [0.8, 0.06, 0.32], iron, { r: [0, 0.4, PI / 2] }]]),
    subs: bubbles(-0.04, -0.02, 0.1, 0.32, 0.46, 10, 1.1),
    signs: [tag(-0.74, "滑石：最軟"), tag(0, "方解石：冒泡"), tag(0.72, "石英：最硬")],
  });

  /* ---------- 第 6 章 ---------- */
  G["g9-1-exp-6-1"] = () => {
    // 白紙從中間的縫往兩邊拉：最早出來的（①最老）離得最遠
    const COL = ["#5d7db8", "#3cc6a3", "#f28c38"];
    const band = (s, i) => ({ pivot: [0, 0.31, 0], parts: [["box", [1, 0.02, 0.62], [s * 0.5, 0, 0], `plain:${COL[i]}`]], tick(g, t) { const p = Math.min(1, (t % 7) / 5) * 0.96; const a = i * 0.32; g.scale.x = Math.max(0.001, Math.min(0.32, p - a)); g.position.x = s * (0.03 + Math.max(0, p - a - 0.32)); } });
    return {
      parts: [-1, 1].map((s) => ["box", [1.06, 0.28, 0.8], [s * 0.56, 0.15, 0], W.mid]).concat([["box", [0.05, 0.02, 0.66], [0, 0.3, 0], "glow:#ff4a2a"]], arrow(0.3, 0.62, 0.9, 0.62, 0, 0.04, RED), arrow(-0.3, 0.62, -0.9, 0.62, 0, 0.04, RED)),
      subs: [0, 1, 2].flatMap((i) => [band(-1, i), band(1, i)]),
      signs: [tag(-0.8, "① 最老"), tag(0, "中洋脊"), tag(0.8, "① 最老")],
    };
  };
  G["g9-1-exp-6-2"] = () => {
    const C = ["#a8432e", "#e6c878", "#5f8a78", "#d88a4a"];
    const parts = [["box", [2.2, 0.04, 0.8], [0, 0.02, -0.06], W.dark]];
    // 褶皺：背斜拱起、向斜凹下
    range(4, (j) => range(12, (i) => { const x = -0.33 + i * 0.06; parts.push(["box", [0.072, 0.085, 0.44], [-0.72 + x, 0.2 + j * 0.082 + Math.sin(x * 9) * 0.085, -0.05], `plain:${C[j]}`, { r: [0, 0, Math.atan(Math.cos(x * 9) * 0.76)] }]); }));
    // 斷層：依斜面錯開；dir 1 正斷層（上盤下滑）、-1 逆斷層（上盤上推）
    const fault = (cx, dir) => range(4, (j) => {
      const cut = (y) => cx + (y - 0.2) * 0.55; // 斷層面往右上傾斜：左邊在斷層面上方，是上盤
      const y = 0.1 + j * 0.085;
      const shift = dir * 0.075;
      const xl = cx - 0.3;
      const xr = cx + 0.3;
      const c1 = cut(y);
      const c2 = cut(y + shift);
      parts.push(["box", [c1 - xl, 0.083, 0.44], [(xl + c1) / 2, y, -0.05], `plain:${C[j]}`], ["box", [xr - c2, 0.083, 0.44], [(xr + c2) / 2, y + shift, -0.05], `plain:${C[j]}`]);
    });
    fault(0.08, 1); fault(0.78, -1);
    return { parts, signs: [tag(-0.72, "褶皺：未乾"), tag(0.08, "正斷層"), tag(0.78, "逆斷層")] };
  };

  /* ---------- 第 7 章 ---------- */
  const torch = (x, y, z, a) => [["cyl", [0.13, 0.32, 0.13], [x, y, z], "plain:#2b2c30", { r: [0, 0, a] }], ["cyl", [0.2, 0.1, 0.2], [x - Math.sin(a) * 0.2, y + Math.cos(a) * 0.2, z], steel, { r: [0, 0, a] }], ["cyl", [0.17, 0.012, 0.17], [x - Math.sin(a) * 0.256, y + Math.cos(a) * 0.256, z], "glow:#fff2b8", { r: [0, 0, a] }]];
  const land = [[0.9, 0.35], [1.4, 0.5], [1.7, 0.1], [2.1, 0.55], [2.6, 0.25], [2.4, -0.4], [4.2, 0.5], [4.5, 0.15], [4.8, -0.3], [5.0, -0.6], [0.1, 0.3], [0.2, -0.2], [0.35, -0.5]];
  G["g9-1-exp-7-2-a"] = () => ({
    parts: [["box", [0.5, 0.06, 0.44], [0.3, 0.03, 0], W.dark], ["cyl", [0.04, 0.24, 0.04], [0.42, 0.16, 0], steel], ["box", [0.26, 0.3, 0.3], [-0.9, 0.15, 0], W.mid], ["cone", [0.62, 0.86, 0.62], [-0.3, 0.6, 0], "beam:#6a5a30", { r: [0, 0, PI / 2] }]].concat(torch(-0.92, 0.6, 0, -PI / 2)),
    subs: [{ // 地軸傾斜 23.5 度，由西向東轉
      pivot: [0.3, 0.6, 0], parts: [["ball", [0.68, 0.68, 0.68], [0, 0, 0], "plain:#2f7ab0"], ["cyl", [0.025, 0.96, 0.025], [0, 0, 0], W.light], ["ring", [0.74, 0.74, 0.3], [0, 0, 0], RED, FLAT]].concat(land.map(([a, b], i) => ["ball", [0.2 + (i % 3) * 0.06, 0.16, 0.05], [Math.cos(b) * Math.sin(a) * 0.325, Math.sin(b) * 0.325, Math.cos(b) * Math.cos(a) * 0.325], "plain:#5f9a4a", { r: [-b, a, 0] }]), [["cone", [0.05, 0.1, 0.05], [0.33, 0.145, 0], "glow:#ffd84a", { r: [0, 0, -1.15] }]]),
      tick(g, t) { g.rotation.set(0, t * 0.7, -0.41, "ZYX"); },
    }],
    signs: [tag(-0.92, "太陽"), tag(0.3, "地球自轉"), board(0.92, 0.34, -0.1, 0.42, 0.34, card("台灣", "黃色圖釘"))],
  });
  G["g9-1-exp-7-2-b"] = () => {
    const grid = (c, w, h) => { c.fillStyle = "#fffdf4"; c.fillRect(0, 0, w, h); c.strokeStyle = "#8fb4c8"; c.lineWidth = 2; range(17, (i) => { c.beginPath(); c.moveTo((i * w) / 16, 0); c.lineTo((i * w) / 16, h); c.stroke(); }); range(11, (i) => { c.beginPath(); c.moveTo(0, (i * h) / 10); c.lineTo(w, (i * h) / 10); c.stroke(); }); };
    const spot = (long, light) => (c, w, h) => { grid(c, w, h); c.fillStyle = light; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.15 * long, w * 0.15, 0, 0, 7); c.fill(); };
    const parts = stand(-1.05, 1.1, -0.3).concat(stand(1.08, 1.1, -0.3), torch(-0.52, 0.94, 0, PI), torch(0.86, 0.72, 0, PI - 0.95));
    parts.push(["cyl", [0.24, 0.66, 0.24], [-0.52, 0.35, 0], "beam:#6a5a28"], rod(0.66, 0.58, 0.42, 0.04, 0, 0.24, "beam:#3a3218"), rod(-1.05, 0.94, -0.58, 0.94, -0.12, 0.03, iron), rod(1.08, 0.74, 0.9, 0.74, -0.12, 0.03, iron));
    return { parts: place(parts, 0, 0, -0.14, 1), signs: [board(-0.52, 0.012, -0.12, 0.9, 0.62, spot(1, "#ffd21e"), [-PI / 2, 0, 0]), board(0.46, 0.012, -0.12, 0.9, 0.62, spot(2, "#ffe98a"), [-PI / 2, 0, 0]), tag(-0.52, "直射：光集中", 0.5), tag(0.46, "斜射：光分散", 0.5)] };
  };
  // 一半亮、一半暗的球：亮面朝 +x（太陽）
  const half = (x, y, z, d, lit) => [["ball", [d, d, d], [x, y, z], "plain:#1a1a20"], ["ball", [d, d, d], [x + d * 0.03, y, z], lit]];
  G["g9-1-exp-7-3-a"] = () => {
    const parts = [["ball", [0.26, 0.26, 0.26], [-0.2, 0.3, 0], "plain:#2f7ab0"], ["ball", [0.16, 0.1, 0.05], [-0.18, 0.34, 0.115], "plain:#5f9a4a"], ["cyl", [0.05, 0.2, 0.05], [-0.2, 0.1, 0], W.dark], ["cyl", [1.7, 0.015, 0.96], [-0.2, 0.012, -0.02], "plain:#23294a"], ["ball", [0.42, 0.42, 0.42], [0.96, 0.4, 0], "glow:#ffd23a"], ["cyl", [0.1, 0.2, 0.1], [0.96, 0.1, 0], W.dark]];
    range(8, (i) => { const a = (i * PI) / 4; const x = -0.2 + Math.cos(a) * 0.7; const z = -0.02 - Math.sin(a) * 0.4; parts.push.apply(parts, half(x, 0.3, z, 0.17, "plain:#ffd84a").concat([["cyl", [0.02, 0.24, 0.02], [x, 0.12, z], steel]])); });
    return { parts, signs: [tag(0.42, "初一", 0.24), tag(-0.2, "廿三"), tag(-0.95, "十五", 0.3), board(-0.2, 0.62, -0.42, 0.3, 0.13, card("初八")), tag(0.96, "太陽")] };
  };
  G["g9-1-exp-7-3-b"] = () => ({
    parts: [["ball", [0.6, 0.6, 0.6], [-0.86, 0.5, 0], "glow:#ffc93a"], ["cyl", [0.2, 0.22, 0.2], [-0.86, 0.11, 0], W.dark], ["ball", [0.46, 0.46, 0.46], [0.8, 0.5, 0], "plain:#2f7ab0"], ["ball", [0.26, 0.2, 0.05], [0.78, 0.56, 0.2], "plain:#5f9a4a", { r: [-0.2, -0.1, 0] }], ["cyl", [0.2, 0.28, 0.2], [0.8, 0.14, 0], W.dark], ["box", [1.5, 0.03, 0.08], [0, 0.03, 0.2], W.light]],
    // 月球走到太陽和地球中間：影子落在地球上
    subs: [{ pivot: [0.16, 0.5, 0], parts: [["ball", [0.18, 0.18, 0.18], [0, 0, 0], "plain:#b8b4aa"], ["cyl", [0.02, 0.46, 0.02], [0, -0.25, 0], steel], ["cone", [0.17, 0.42, 0.17], [0.22, 0, 0], "liquid:#14141c", { r: [0, 0, -PI / 2] }]], tick(g, t) { g.position.z = Math.sin(t * 0.8) * 0.4; } }],
    signs: [tag(-0.86, "太陽"), tag(0.14, "月球"), tag(0.8, "地球")],
  });
})(window);
