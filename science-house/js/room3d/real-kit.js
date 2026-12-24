/**
 * room3d/real-kit.js｜寫實版組件：零件寫法與 kit.js 相同，只是第 4 欄改成「材質:染色」
 *   ["box", [寬,高,深], [x,y,z], "wood:#7a4a2b", { r:[rx,ry,rz] }]
 * 儀器直接沿用 kit.js 的零件，自動換成對應材質。
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const T = global.THREE;
  const Kit = SH.Kit;
  const defs = {};
  const MAT = {};
  // 每種貼圖重複一次等於幾公尺
  const METERS = { brick: 1.3, earth: 3.2, wood: 1.5, lacquer: 1.5, stone: 2.7, dirt: 4.5, plain: 1, metal: 1, glass: 1, glow: 1, liquid: 1, beam: 1 };

  const RK = (SH.RealKit = {
    MAT,
    init(tex) {
      const std = (o) => new T.MeshStandardMaterial(Object.assign({ vertexColors: true, metalness: 0 }, o));
      MAT.brick = std(Object.assign({ roughness: 0.95 }, tex.brick));
      MAT.earth = std(Object.assign({ roughness: 1 }, tex.earth));
      MAT.wood = std(Object.assign({ roughness: 0.78 }, tex.wood));
      MAT.lacquer = std(Object.assign({ roughness: 0.42 }, tex.wood));
      MAT.stone = std(Object.assign({ roughness: 0.92 }, tex.stone));
      MAT.dirt = std(Object.assign({ roughness: 1 }, tex.dirt));
      MAT.plain = std(Object.assign({ roughness: 0.7 }, tex.plain));
      MAT.metal = std({ roughness: 0.3, metalness: 1, normalMap: tex.plain.normalMap, normalScale: new T.Vector2(0.4, 0.4) });
      MAT.glass = std({ roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 1.6 });
      MAT.liquid = std({ roughness: 0.08, transparent: true, opacity: 0.8, depthWrite: false, envMapIntensity: 0.35 });
      MAT.beam = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending, fog: false, toneMapped: false });
      MAT.glow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    },
    define(name, fn) { defs[name] = fn; },
    def: (name, o) => defs[name](o || {}),

    /** 把零件（可帶整組位移）合併成每種材質一個 mesh */
    mesh(parts, matrix) {
      const m4 = new T.Matrix4();
      const buckets = {};
      parts.forEach((part, no) => {
        const [mat, tint] = part[3].split(":");
        const g = Kit.shape(part[0], part[1]);
        boxUv(g, part, METERS[mat], no);
        g.applyMatrix4(Kit.partMatrix(part, m4));
        if (part[5]) g.applyMatrix4(part[5]);
        if (matrix) g.applyMatrix4(matrix);
        (buckets[mat] = buckets[mat] || []).push({ g, c: new T.Color(tint || "#ffffff") });
      });
      const group = new T.Group();
      Object.keys(buckets).forEach((k) => {
        const n = buckets[k].reduce((a, b) => a + b.g.attributes.position.count, 0);
        const A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3), uv: new Float32Array(n * 2) };
        let at = 0;
        buckets[k].forEach(({ g, c }) => {
          const cnt = g.attributes.position.count;
          A.position.set(g.attributes.position.array, at * 3);
          A.normal.set(g.attributes.normal.array, at * 3);
          A.uv.set(g.userData.uv, at * 2);
          for (let i = 0; i < cnt; i += 1) c.toArray(A.color, (at + i) * 3);
          at += cnt;
          g.dispose();
        });
        const geo = new T.BufferGeometry();
        Object.keys(A).forEach((a) => geo.setAttribute(a, new T.BufferAttribute(A[a], a === "uv" ? 2 : 3)));
        const mesh = new T.Mesh(geo, MAT[k]);
        const clear = { liquid: 1, glass: 2, beam: 3 }[k] || 0;
        mesh.castShadow = !clear && k !== "glow" && k !== "dirt";
        mesh.receiveShadow = !clear && k !== "glow";
        mesh.renderOrder = clear;
        group.add(mesh);
      });
      // 給碎裂特效用：材質換成平均顏色
      const avg = { brick: "#9c8a6c", earth: "#c69a63", stone: "#9b917d", dirt: "#8d7550" };
      group.userData.parts = parts.map((p) => { const [mat, tint] = p[3].split(":"); return [p[0], p[1], p[2], tint || avg[mat] || "#ffffff", p[4]]; });
      return group;
    },

    /** 沿用 kit.js 的組件，換成寫實材質 */
    convert(name, opt) {
      const def = Kit.def(name, opt);
      const C = Kit.C;
      const woods = [C.wood, C.woodLight, C.woodDark, C.rail];
      const fix = (p) => {
        const kind = p[4] && p[4].m;
        let c = p[3];
        let mat = "plain";
        if (kind === "metal") mat = "metal";
        else if (kind === "glass" || kind === "glow") mat = kind;
        else if (p[0] === "rock") mat = "earth";
        else if (woods.indexOf(c) >= 0) { mat = "wood"; c = c === C.woodDark || c === C.rail ? "#6b4027" : "#b98452"; }
        else if (c === C.blue) { mat = "wood"; c = "#5c3a26"; }
        else if (c === C.red && p[0] === "cyl") { mat = "metal"; c = "#c98d3a"; }
        if (mat === "metal") c = c === C.brass || c === "#e8b95a" ? "#c08a36" : c === C.steel || c === "#d5dde2" ? "#aeb0ae" : c;
        const out = p.slice();
        out[3] = `${mat}:${c}`;
        return out;
      };
      return { parts: def.parts.map(fix), subs: (def.subs || []).map((s) => ({ pivot: s.pivot, tick: s.tick, parts: s.parts.map(fix) })) };
    },
  });

  // 依零件的實際尺寸鋪貼圖；木紋自動順著最長的方向走
  function boxUv(g, part, meters, no) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const uv = (g.userData.uv = new Float32Array(p.count * 2));
    const s = part[1];
    const wood = part[3].startsWith("wood") || part[3].startsWith("lacquer");
    const long = s[0] >= s[1] && s[0] >= s[2] ? 0 : s[1] >= s[2] ? 1 : 2;
    const ou = wood ? (no * 0.37) % 1 : 0;
    const ov = wood ? (no * 0.61) % 1 : 0;
    const round = part[0] !== "box";
    for (let i = 0; i < p.count; i += 1) {
      const v = [p.getX(i), p.getY(i), p.getZ(i)];
      const m = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
      let a;
      let b;
      if (round && m[1] < 0.9) {
        a = Math.atan2(v[2], v[0]) * Math.max(0.1, s[0] / 2);
        b = v[1];
        if (wood) [a, b] = [b, a];
      } else {
        // 以整個三角形的方向決定投影面，避免圓角處貼圖破碎
        const t = i - (i % 3);
        const f = [0, 1, 2].map((k) => Math.abs(n.getComponent(t, k) + n.getComponent(t + 1, k) + n.getComponent(t + 2, k)));
        const ax = f[0] > f[1] && f[0] > f[2] ? 0 : f[1] > f[2] ? 1 : 2;
        const rest = [0, 1, 2].filter((k) => k !== ax);
        if (wood) { const u = rest.indexOf(long) >= 0 ? long : rest[0]; a = v[u]; b = v[rest[0] === u ? rest[1] : rest[0]]; } else if (ax === 0) { a = v[2]; b = v[1]; } else { a = v[0]; b = v[ax === 1 ? 2 : 1]; }
        if (!wood) { a += part[2][ax === 0 ? 2 : 0]; b += part[2][ax === 1 ? 2 : 1]; }
      }
      uv[i * 2] = a / meters + ou;
      uv[i * 2 + 1] = b / meters + ov;
    }
  }

  /* ======================================================================
     組件
     ====================================================================== */
  const W = { dark: "wood:#54331f", mid: "wood:#7d5033", light: "wood:#b98452", red: "lacquer:#a3271f" };
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

  RK.define("bench", () => {
    const parts = [
      ["box", [2.5, 0.09, 1.15], [0, 0.96, 0], "plain:#5c564e"],
      ["box", [2.44, 0.12, 1.09], [0, 0.86, 0], W.mid],
      ["box", [2.2, 0.08, 0.9], [0, 0.24, 0], W.mid],
      ["box", [2.2, 0.5, 0.05], [0, 0.55, -0.42], W.dark],
    ];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => parts.push(["box", [0.15, 0.82, 0.15], [x * 1.1, 0.41, z * 0.43], W.dark], ["box", [0.18, 0.05, 0.18], [x * 1.1, 0.7, z * 0.43], "metal:#4c4a46"]));
    range(3, (i) => parts.push(["box", [0.64, 0.17, 0.05], [-0.7 + i * 0.7, 0.72, 0.5], W.light], ["ball", [0.06, 0.06, 0.06], [-0.7 + i * 0.7, 0.72, 0.55], "metal:#d8a042"]));
    range(3, (i) => parts.push(["pot", [0.26, 0.26, 0.26], [-0.6 + i * 0.62, 0.41, 0], ["plain:#8a5a3c", "plain:#5d6b62", "plain:#a98b62"][i]], ["cyl", [0.16, 0.05, 0.16], [-0.6 + i * 0.62, 0.56, 0], W.dark]));
    return parts;
  });
  RK.define("jar", (o) => {
    const c = `plain:${o.c || "#7a4a30"}`;
    return [["ball", [0.62, 0.72, 0.62], [0, 0.37, 0], c], ["cyl", [0.36, 0.14, 0.36], [0, 0.07, 0], c], ["cyl", [0.34, 0.16, 0.34], [0, 0.74, 0], c], ["cyl", [0.42, 0.06, 0.42], [0, 0.82, 0], c]];
  });
  RK.define("barrel", () => [["cyl", [0.62, 0.86, 0.62], [0, 0.43, 0], W.light], ["cyl", [0.65, 0.06, 0.65], [0, 0.18, 0], "metal:#55504a"], ["cyl", [0.65, 0.06, 0.65], [0, 0.68, 0], "metal:#55504a"], ["cyl", [0.54, 0.03, 0.54], [0, 0.87, 0], W.dark]]);
  RK.define("stool", () => [["box", [0.5, 0.07, 0.34], [0, 0.5, 0], W.light]].concat([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ["box", [0.06, 0.5, 0.06], [x * 0.18, 0.25, z * 0.11], W.mid, { r: [z * 0.09, 0, -x * 0.09] }])));
  RK.define("crate", () => {
    const parts = [];
    range(4, (i) => {
      const y = 0.11 + i * 0.18;
      parts.push(["box", [0.7, 0.165, 0.05], [0, y, 0.34], W.light], ["box", [0.7, 0.165, 0.05], [0, y, -0.34], W.light], ["box", [0.05, 0.165, 0.66], [0.34, y, 0], W.light], ["box", [0.05, 0.165, 0.66], [-0.34, y, 0], W.light], ["box", [0.17, 0.05, 0.74], [-0.27 + i * 0.18, 0.75, 0], W.light]);
    });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => parts.push(["box", [0.09, 0.78, 0.09], [x * 0.34, 0.39, z * 0.34], W.dark]));
    [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((a) => parts.push(["star", [0.34, 0.34, 0.05], [Math.sin(a) * 0.385, 0.4, Math.cos(a) * 0.385], "metal:#e0a83f", { r: [0, a, 0] }]));
    return parts;
  });
  RK.define("star", () => [["star", [0.42, 0.42, 0.13], [0, 0, 0], "metal:#ffc53d"]]);
  RK.define("lantern", () => [["ball", [0.42, 0.46, 0.42], [0, 0, 0], "glow:#e8622c"], ["cyl", [0.24, 0.06, 0.24], [0, 0.23, 0], W.dark], ["cyl", [0.24, 0.06, 0.24], [0, -0.23, 0], W.dark], ["cyl", [0.02, 0.8, 0.02], [0, 0.62, 0], W.dark], ["cyl", [0.05, 0.26, 0.05], [0, -0.38, 0], "plain:#b8322a"]].concat(
    range(8, (i) => ["box", [0.012, 0.44, 0.012], [Math.cos((i * Math.PI) / 4) * 0.2, 0, Math.sin((i * Math.PI) / 4) * 0.2], W.dark])));
  RK.define("gateLeaf", (o) => {
    // 門軸在 x=0，門板往 x 方向展開
    const w = o.w;
    const h = o.h;
    const parts = range(4, (i) => ["box", [w / 4 - 0.008, h, 0.1], [(w / 4) * (i + 0.5), h / 2 + 0.03, 0], o.c || W.red]);
    range(4, (c) => range(6, (r) => [-1, 1].forEach((s) => parts.push(["ball", [0.09, 0.09, 0.07], [(w / 4) * (c + 0.5), 0.35 + (r * (h - 0.65)) / 5, s * 0.055], "metal:#d8a042"]))));
    [-1, 1].forEach((s) => range(12, (i) => { const a = (i * Math.PI) / 6; parts.push(["box", [0.05, 0.028, 0.028], [w - 0.17 + Math.cos(a) * 0.085, 1.28 + Math.sin(a) * 0.085, s * 0.12], "metal:#d8a042", { r: [0, 0, a + Math.PI / 2] }]); }));
    return parts;
  });
  // 筒瓦屋頂：len 是屋脊長度（沿 x），run 是單邊水平寬度，rise 是高度
  RK.define("roof", (o) => {
    const parts = [];
    const a = Math.atan2(o.rise, o.run);
    const sl = Math.hypot(o.rise, o.run);
    const n = Math.round(o.len / 0.27);
    [-1, 1].forEach((s) => {
      const mid = [0, o.rise / 2, (s * o.run) / 2];
      parts.push(["box", [o.len, 0.09, sl + 0.1], mid, "plain:#4b4b48", { r: [s * a, 0, 0] }]);
      range(n, (i) => parts.push(["cyl", [0.15, sl + 0.12, 0.15], [-o.len / 2 + (i + 0.5) * (o.len / n), mid[1] + 0.06, mid[2]], i % 3 ? "plain:#62625d" : "plain:#6f6d65", { r: [s * a + Math.PI / 2, 0, 0] }]));
    });
    parts.push(["box", [o.len + 0.2, 0.26, 0.24], [0, o.rise + 0.12, 0], "plain:#50504c"]);
    [-1, 1].forEach((s) => parts.push(["box", [0.2, 0.42, 0.26], [s * (o.len / 2 + 0.08), o.rise + 0.24, 0], "plain:#5a5a55", { r: [0, 0, s * -0.3] }]));
    return parts;
  });

  /* ---------- 各章主題擺設 ---------- */
  RK.define("shelf", (o) => {
    const parts = [["box", [1.5, 0.08, 0.5], [0, 1.5, 0], W.mid], ["box", [1.5, 0.08, 0.5], [0, 2.25, 0], W.mid]];
    [-0.65, 0.65].forEach((k) => parts.push(["box", [0.08, 2.4, 0.46], [k, 1.2, 0], W.dark]));
    [0, 1].forEach((r) => [-0.4, 0, 0.4].forEach((k, i) => parts.push(["pot", [0.26, 0.24 + i * 0.07, 0.26], [k, 1.54 + r * 0.75 + (0.24 + i * 0.07) / 2, 0], `plain:${["#8a5a3c", o.c || "#5d6b62", "#b59a6e"][(i + r) % 3]}`])));
    return parts;
  });
  // 青銅鼎，底下燒著炭火
  RK.define("cauldron", () => {
    const b = "metal:#7d6a3e";
    const parts = [["pot", [1.15, 0.75, 1.15], [0, 0.98, 0], b], ["cyl", [1.25, 0.1, 1.25], [0, 1.38, 0], b], ["cyl", [1.2, 0.06, 1.2], [0, 1.1, 0], "metal:#a98a4a"], ["cyl", [1.08, 0.04, 1.08], [0, 1.42, 0], "liquid:#3f7f78"], ["cyl", [1.1, 0.1, 1.1], [0, 0.05, 0], "stone:#8a8275"]];
    range(3, (i) => { const a = i * 2.094; parts.push(["cyl", [0.16, 0.75, 0.16], [Math.cos(a) * 0.36, 0.38, Math.sin(a) * 0.36], b]); });
    [-1, 1].forEach((s) => parts.push(["ring", [0.4, 0.44, 0.9], [s * 0.52, 1.58, 0], b, { r: [0, Math.PI / 2, 0] }]));
    range(6, (i) => parts.push(["rock", [0.22, 0.16, 0.2], [Math.cos(i * 1.05) * 0.2, 0.16, Math.sin(i * 1.05) * 0.2], i % 2 ? "glow:#ff7a2a" : "plain:#2b2320"], ["cone", [0.2, 0.32, 0.2], [Math.cos(i * 1.05 + 0.5) * 0.14, 0.3, Math.sin(i * 1.05 + 0.5) * 0.14], i % 2 ? "glow:#ffb23d" : "glow:#ff6a24"]));
    return parts;
  });
  // 編鐘：兩排青銅鐘，由大到小
  RK.define("bells", () => {
    const parts = [["box", [2.6, 0.16, 0.2], [0, 2.3, 0], "lacquer:#7d241c"], ["box", [2.6, 0.14, 0.18], [0, 1.25, 0], "lacquer:#7d241c"], ["box", [2.7, 0.12, 0.7], [0, 0.06, 0], W.dark]];
    [-1, 1].forEach((s) => parts.push(["box", [0.18, 2.3, 0.2], [s * 1.22, 1.15, 0], W.dark], ["ball", [0.26, 0.26, 0.26], [s * 1.36, 2.3, 0], "metal:#c08a36"]));
    range(6, (i) => { const k = 1 - i * 0.09; const x = -0.92 + i * 0.37; parts.push(["cone", [0.34 * k, 0.5 * k, 0.26 * k], [x, 2.16 - 0.25 * k, 0], "metal:#8f7a42"], ["cyl", [0.05, 0.1, 0.05], [x, 2.2, 0], "metal:#8f7a42"]); });
    range(5, (i) => { const k = 1.35 - i * 0.12; const x = -0.86 + i * 0.44; parts.push(["cone", [0.36 * k, 0.55 * k, 0.28 * k], [x, 1.14 - 0.275 * k, 0], "metal:#7f7040"], ["cyl", [0.05, 0.1, 0.05], [x, 1.16, 0], "metal:#7f7040"]); });
    return parts;
  });
  RK.define("drum", () => {
    const r = { r: [Math.PI / 2, 0, 0] };
    return [["cyl", [1.5, 0.8, 1.5], [0, 1.35, 0], "lacquer:#a3271f", r], ["cyl", [1.44, 0.84, 1.44], [0, 1.35, 0], "plain:#e8d5ac", r], ["cyl", [0.5, 0.86, 0.5], [0, 1.35, 0], "plain:#c9a86c", r]].concat(
      range(18, (i) => ["ball", [0.07, 0.07, 0.07], [Math.cos(i * 0.349) * 0.75, 1.35 + Math.sin(i * 0.349) * 0.75, 0.33], "metal:#d8a042"]),
      [-1, 1].flatMap((s) => [["box", [0.16, 1.5, 0.16], [s * 0.82, 0.75, 0], W.dark], ["box", [0.2, 0.14, 1.0], [s * 0.82, 0.07, 0], W.dark]]), [["box", [1.6, 0.14, 0.16], [0, 0.42, 0], W.dark]]);
  });
  // 銅鏡：立在木座上的大圓鏡
  RK.define("mirror", () => [["cyl", [1.35, 0.08, 1.35], [0, 1.5, 0], "metal:#e8e6df", { r: [Math.PI / 2, 0, 0] }], ["ring", [1.6, 1.6, 1.8], [0, 1.5, 0], "metal:#a37a35"], ["box", [1.3, 0.2, 0.6], [0, 0.1, 0], W.dark], ["box", [0.18, 0.7, 0.18], [0, 0.45, 0], W.dark], ["box", [0.9, 0.16, 0.2], [0, 0.72, 0], W.dark, { r: [0, 0, 0] }]]);
  RK.define("kiln", () => {
    const parts = [["ball", [1.9, 2.5, 1.7], [0, 0.55, 0], "brick:#c98d6b"], ["cyl", [0.5, 1.1, 0.5], [0, 2.0, -0.1], "brick:#b57c5c"], ["cyl", [2.1, 0.3, 1.9], [0, 0.15, 0], "stone:#9a9184"], ["cyl", [0.72, 0.5, 0.72], [0, 0.72, 0.68], "plain:#2a1b14", { r: [Math.PI / 2, 0, 0] }], ["cyl", [0.56, 0.52, 0.56], [0, 0.7, 0.68], "glow:#ff7422", { r: [Math.PI / 2, 0, 0] }], ["ring", [0.82, 0.82, 1.6], [0, 0.72, 0.93], "brick:#8a5a42"]];
    range(3, (i) => parts.push(["cone", [0.16, 0.34, 0.06], [-0.13 + i * 0.13, 0.64 + (i % 2) * 0.06, 0.96], i % 2 ? "glow:#ffe08a" : "glow:#ffb03a"]));
    range(5, (i) => parts.push(["cyl", [0.16, 0.8, 0.16], [1.15 + (i % 3) * 0.17, 0.1 + Math.floor(i / 3) * 0.15, 0.3], W.light, { r: [Math.PI / 2, 0, 0] }]));
    return parts;
  });
  RK.define("ice", () => [["box", [1.8, 0.14, 1.2], [0, 0.07, 0], W.dark]].concat(
    [[-0.5, 0.42, 0, 0], [0.32, 0.42, 0.05, 0.12], [-0.12, 0.98, 0, -0.16], [0.05, 1.5, 0.02, 0.3]].map(([x, y, z, r], i) => ["box", [i === 3 ? 0.5 : 0.76, i === 3 ? 0.48 : 0.54, i === 3 ? 0.5 : 0.8], [x, y, z], i % 2 ? "liquid:#c4e6f2" : "liquid:#a9d6ea", { r: [0, r, 0] }])));
  // 藥櫃：一格一格的抽屜，標著元素符號（字由 walk.js 貼上）
  RK.define("drawers", () => {
    const parts = [["box", [2.5, 2.5, 0.7], [0, 1.25, 0], W.dark], ["box", [2.66, 0.14, 0.84], [0, 2.55, 0], W.mid], ["box", [2.6, 0.16, 0.8], [0, 0.08, 0], W.mid]];
    range(6, (r) => range(6, (k) => parts.push(["box", [0.37, 0.34, 0.06], [-0.98 + k * 0.392, 0.38 + r * 0.38, 0.35], W.light], ["ball", [0.05, 0.05, 0.05], [-0.98 + k * 0.392, 0.27 + r * 0.38, 0.4], "metal:#c08a36"])));
    return parts;
  });
  RK.define("sundial", () => [["cyl", [1.0, 0.14, 1.0], [0, 0.07, 0], "stone:#a9a294"], ["cyl", [0.5, 0.7, 0.5], [0, 0.45, 0], "stone:#b5ad9c"], ["cyl", [1.2, 0.1, 1.2], [0, 1.0, 0], "plain:#d5cbb5", { r: [0.6, 0, 0] }], ["cyl", [0.05, 0.75, 0.05], [0, 1.2, 0.12], "metal:#8f7a42", { r: [0.6, 0, 0] }]].concat(
    range(12, (i) => ["box", [0.03, 0.03, 0.14], [Math.sin(i * 0.5236) * 0.48, 1.05 - Math.cos(i * 0.5236) * 0.48 * Math.sin(-0.6) * -1, Math.cos(i * 0.5236) * 0.4 + 0.03], W.dark, { r: [0.6, i * 0.5236, 0] }])));
  RK.W = W;
})(window);
