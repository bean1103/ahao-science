/**
 * room3d/gear-kit.js｜做桌上儀器用的小工具，各冊的 walk-gear.js 共用
 * 桌面 y=0，x 沿桌子方向（±1.1），z 朝學生（±0.5）；零件寫法見 real-kit.js
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const RK = SH.RealKit;
  const PI = Math.PI;
  const W = RK.W;
  const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const steel = "metal:#aeb0ae";
  const iron = "metal:#55565a";
  const brass = "metal:#c08a36";

  /* ---------- 小工具 ---------- */
  // 從 (x1,y1) 到 (x2,y2) 的細桿或光線
  const rod = (x1, y1, x2, y2, z, w, mat) => ["cyl", [w, Math.hypot(x2 - x1, y2 - y1), w], [(x1 + x2) / 2, (y1 + y2) / 2, z], mat, { r: [0, 0, -Math.atan2(x2 - x1, y2 - y1)] }];
  const beaker = (x, z, w, h, color, lv) => {
    const p = [["cyl", [w, h, w], [x, h / 2, z], "glass:#e4f4fb"], ["ring", [w * 1.07, w * 1.07, w], [x, h, z], "glass:#ffffff", { r: [PI / 2, 0, 0] }]];
    if (color) p.push(["cyl", [w * 0.93, h * lv, w * 0.93], [x, (h * lv) / 2 + 0.015, z], `liquid:${color}`]);
    range(4, (i) => p.push(["box", [w * 0.22, 0.012, 0.012], [x, h * (0.25 + i * 0.16), z + w / 2], "plain:#ffffff"]));
    return p;
  };
  const flask = (x, z, w, h, color) => [["cone", [w, h * 0.72, w], [x, h * 0.36, z], "glass:#e4f4fb"], ["cyl", [w * 0.28, h * 0.32, w * 0.28], [x, h * 0.84, z], "glass:#e4f4fb"], ["cyl", [w * 0.86, h * 0.24, w * 0.86], [x, h * 0.13, z], `liquid:${color}`]];
  const tube = (x, y, z, h, color, lv, w) => {
    const d = w || 0.13;
    const p = [["cyl", [d, h, d], [x, y + h / 2, z], "glass:#e4f4fb"], ["ball", [d, d, d], [x, y, z], "glass:#e4f4fb"]];
    if (color) p.push(["cyl", [d * 0.86, h * lv, d * 0.86], [x, y + (h * lv) / 2, z], `liquid:${color}`]);
    return p;
  };
  const rack = (x, n, gap) => {
    const w = n * gap + 0.12;
    return [["box", [w, 0.05, 0.3], [x, 0.03, 0], W.light], ["box", [w, 0.05, 0.3], [x, 0.42, 0], W.light], ["box", [0.06, 0.45, 0.28], [x - w / 2, 0.22, 0], W.mid], ["box", [0.06, 0.45, 0.28], [x + w / 2, 0.22, 0], W.mid]];
  };
  const burner = (x, z) => [["ball", [0.3, 0.24, 0.3], [x, 0.12, z], "liquid:#b9c9e8"], ["cyl", [0.12, 0.08, 0.12], [x, 0.25, z], brass], ["cyl", [0.05, 0.05, 0.05], [x, 0.3, z], "plain:#f2ead6"]];
  const tripod = (x, z, w, h) => [["cyl", [w, 0.025, w], [x, h, z], iron]].concat(range(3, (i) => ["cyl", [0.035, h, 0.035], [x + Math.cos(i * 2.094 + 0.5) * w * 0.44, h / 2, z + Math.sin(i * 2.094 + 0.5) * w * 0.44], iron]));
  const flame = (x, y, z, s) => ({
    pivot: [x, y, z],
    parts: [["cone", [0.13 * s, 0.26 * s, 0.13 * s], [0, 0.12 * s, 0], "glow:#ff8a2a"], ["cone", [0.07 * s, 0.15 * s, 0.07 * s], [0, 0.08 * s, 0.035 * s], "glow:#ffe9a0"]],
    tick(g, t) { g.scale.set(1 + Math.sin(t * 17 + x) * 0.08, 1 + Math.sin(t * 11 + x * 3) * 0.16, 1); g.rotation.z = Math.sin(t * 7 + x) * 0.08; },
  });
  // 往上冒的氣泡：一組共用一個動作
  const bubbles = (x, z, w, y0, y1, n, speed) => range(n, (i) => ({
    pivot: [x + Math.sin(i * 2.7) * w, y0, z + Math.cos(i * 1.9) * w],
    parts: [["ball", [0.035 + (i % 3) * 0.01, 0.035 + (i % 3) * 0.01, 0.035], [0, 0, 0], "glass:#ffffff"]],
    tick(g, t) { g.position.y = y0 + (((t * speed + i / n) % 1) * (y1 - y0)); },
  }));
  const thermo = (x, y, z, h, lv) => [["cyl", [0.05, h, 0.05], [x, y + h / 2, z], "glass:#ffffff"], ["cyl", [0.022, h * lv, 0.022], [x, y + (h * lv) / 2, z], "glow:#d2281e"], ["ball", [0.075, 0.085, 0.075], [x, y, z], "glow:#d2281e"]];
  const card = (text, sub, bg, ink) => (c, w, h) => {
    c.fillStyle = bg || "#fbf3dc"; c.fillRect(0, 0, w, h);
    c.fillStyle = ink || "#33241a"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = `900 ${h * (sub ? 0.46 : 0.6)}px ${FONT}`; c.fillText(text, w / 2, h * (sub ? 0.36 : 0.54), w * 0.92);
    if (sub) { c.font = `700 ${h * 0.24}px ${FONT}`; c.fillText(sub, w / 2, h * 0.76, w * 0.92); }
  };
  // 英數字只佔半格寬
  const textW = (s) => 0.12 + Array.from(s).reduce((a, ch) => a + (/[\x20-\x7e]/.test(ch) ? 0.052 : 0.085), 0);
  // 立在桌邊的小名牌
  const tag = (x, text, z) => ({ w: textW(text), h: 0.13, px: Math.round(textW(text) * 640), p: [x, 0.075, z || 0.46], r: [-0.25, 0, 0], draw: card(text) });
  const lift = (parts, y) => parts.map((p) => { const q = p.slice(); q[2] = [p[2][0], p[2][1] + y, p[2][2]]; return q; });

  /** 整組縮放 k 倍後移到 (x, y, z) */
  const place = (parts, x, y, z, k) => parts.map((p) => { const q = p.slice(); const s = k || 1; q[1] = p[1].map((v) => v * s); q[2] = [p[2][0] * s + x, p[2][1] * s + y, p[2][2] * s + z]; return q; });
  // 箭頭：從 (x1,y1) 指向 (x2,y2)
  const arrow = (x1, y1, x2, y2, z, w, mat) => {
    const a = Math.atan2(x2 - x1, y2 - y1);
    const L = Math.hypot(x2 - x1, y2 - y1);
    const h = w * 3.2;
    const k = (L - h) / L;
    return [rod(x1, y1, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, z, w, mat), ["cone", [w * 2.8, h, w * 2.8], [x2 - Math.sin(a) * h * 0.5, y2 - Math.cos(a) * h * 0.5, z], mat, { r: [0, 0, -a] }]];
  };
  /** 複式顯微鏡；stereo 為解剖顯微鏡（兩個目鏡、白色載物台） */
  const scope = (x, z, k, stereo) => {
    const body = "plain:#e9e6dc";
    const dark = "plain:#2b2c30";
    const P = [["box", [0.36, 0.07, 0.46], [0, 0.035, 0], dark], ["box", [0.1, 0.62, 0.12], [0, 0.36, -0.18], body], ["cyl", [0.13, 0.26, 0.13], [0, 0.3, -0.18], steel, { r: [0, 0, PI / 2] }], ["box", [0.12, 0.09, 0.28], [0, 0.68, -0.08], body]];
    if (stereo) {
      P.push(["cyl", [0.28, 0.02, 0.28], [0, 0.08, 0.04], "plain:#ffffff"], ["cyl", [0.24, 0.2, 0.24], [0, 0.6, 0.04], body], ["cyl", [0.15, 0.08, 0.15], [0, 0.47, 0.04], dark]);
      [-1, 1].forEach((s) => P.push(["cyl", [0.09, 0.26, 0.09], [s * 0.08, 0.8, 0.07], body, { r: [0.3, 0, s * -0.12] }], ["cyl", [0.11, 0.07, 0.11], [s * 0.095, 0.93, 0.11], dark, { r: [0.3, 0, s * -0.12] }]));
    } else {
      P.push(["box", [0.34, 0.03, 0.3], [0, 0.36, 0.02], dark], ["box", [0.22, 0.01, 0.08], [0, 0.381, 0.04], "glass:#ffffff"], ["cyl", [0.16, 0.02, 0.16], [0, 0.17, 0.05], "metal:#e8ecec", { r: [0.6, 0, 0] }], ["cyl", [0.17, 0.05, 0.17], [0, 0.6, 0.04], steel],
        ["cyl", [0.05, 0.16, 0.05], [0, 0.5, 0.05], brass], ["cyl", [0.05, 0.1, 0.05], [0.06, 0.54, 0.01], steel, { r: [0, 0, 0.5] }], ["cyl", [0.05, 0.12, 0.05], [-0.06, 0.53, 0.01], steel, { r: [0, 0, -0.5] }], ["cyl", [0.11, 0.34, 0.11], [0, 0.8, 0.04], body], ["cyl", [0.085, 0.1, 0.085], [0, 1.01, 0.04], dark]);
    }
    return place(P, x, 0, z, k);
  };
  /** 圓形視野（透過鏡頭看到的畫面），draw(c, 半徑)：原點在圓心 */
  const view = (x, y, z, d, bg, draw) => ({ w: d, h: d, px: 320, p: [x, y, z], draw(c, w) {
    const r = w / 2;
    c.translate(r, r);
    c.fillStyle = "#1c1a18"; c.beginPath(); c.arc(0, 0, r * 0.99, 0, 7); c.fill();
    c.beginPath(); c.arc(0, 0, r * 0.9, 0, 7); c.clip();
    c.fillStyle = bg; c.fillRect(-r, -r, w, w);
    draw(c, r * 0.9);
  } });
  /** 紙板：draw(c, 寬, 高) */
  const board = (x, y, z, w, h, draw, r) => ({ w, h, px: Math.round(w * 560), p: [x, y, z], r, draw });
  /** 指針式電表 */
  const meter = (x, z, letter, color, k) => {
    const s = 0.36;
    return {
      parts: [["box", [s, s * 1.05, 0.16], [x, s * 0.52, z], `plain:${color}`], ["ball", [0.04, 0.04, 0.04], [x - 0.09, 0.05, z + 0.09], "plain:#b0302a"], ["ball", [0.04, 0.04, 0.04], [x + 0.09, 0.05, z + 0.09], "plain:#1c1c20"]],
      signs: [{ w: 0.3, h: 0.22, px: 260, p: [x, 0.24, z + 0.083], draw(c, w, h) {
        c.fillStyle = "#fffdf4"; c.fillRect(0, 0, w, h);
        c.strokeStyle = "#33241a"; c.lineWidth = 3; c.beginPath(); c.arc(w / 2, h * 1.02, h * 0.78, PI * 1.18, PI * 1.82); c.stroke();
        for (let i = 0; i <= 6; i += 1) { const a = PI * (1.18 + (0.64 * i) / 6); c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * h * 0.78, h * 1.02 + Math.sin(a) * h * 0.78); c.lineTo(w / 2 + Math.cos(a) * h * 0.67, h * 1.02 + Math.sin(a) * h * 0.67); c.stroke(); }
        const a = PI * (1.18 + 0.64 * k); c.strokeStyle = "#c22a1e"; c.lineWidth = 6; c.beginPath(); c.moveTo(w / 2, h * 1.0); c.lineTo(w / 2 + Math.cos(a) * h * 0.7, h * 1.02 + Math.sin(a) * h * 0.7); c.stroke();
        c.fillStyle = "#33241a"; c.font = `900 ${h * 0.34}px ${FONT}`; c.textAlign = "center"; c.fillText(letter, w / 2, h * 0.74);
      } }],
    };
  };
  // 1.5 V 電池：正極朝 dir
  const cell = (x, y, z, dir) => [["cyl", [0.15, 0.24, 0.15], [x - dir * 0.05, y, z], "plain:#2a2a2e", { r: [0, 0, PI / 2] }], ["cyl", [0.152, 0.1, 0.152], [x + dir * 0.11, y, z], "metal:#d08a3a", { r: [0, 0, PI / 2] }], ["cyl", [0.055, 0.04, 0.055], [x + dir * 0.18, y, z], steel, { r: [0, 0, PI / 2] }]];
  const bulb = (x, z, on) => [["cyl", [0.26, 0.05, 0.26], [x, 0.03, z], W.light], ["cyl", [0.11, 0.1, 0.11], [x, 0.1, z], brass], ["ball", [0.2, 0.22, 0.2], [x, 0.24, z], "glass:#fff6d8"], ["ball", [0.1, 0.11, 0.1], [x, 0.24, z], on === false ? "plain:#6a6a6a" : "glow:#ffe27a"]];
  /** 照著點連成的電線：[[x,y,z], …] 相鄰兩點只能有 x/y 或 z 其中一種變化 */
  const wire = (pts, color) => pts.slice(1).map((b, i) => {
    const a = pts[i];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const L = Math.hypot(d[0], d[1], d[2]) + 0.012;
    return ["cyl", [0.024, L, 0.024], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], `plain:${color}`, { r: Math.abs(d[2]) > 0.001 ? [Math.atan2(d[2], d[1]), 0, 0] : [0, 0, -Math.atan2(d[0], d[1])] }];
  });

  SH.GearKit = { W, FONT, range, steel, iron, brass, rod, beaker, flask, tube, rack, burner, tripod, flame, bubbles, thermo, card, tag, lift, place, arrow, scope, view, board, meter, cell, bulb, wire };
})(window);
