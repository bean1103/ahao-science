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
  const METERS = { brick: 1.3, earth: 3.2, wood: 1.5, lacquer: 1.5, stone: 2.7, dirt: 4.5, plain: 1, metal: 1, glass: 1, glow: 1 };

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
      MAT.glow = new T.MeshBasicMaterial({ vertexColors: true });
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
        mesh.castShadow = k !== "glass" && k !== "glow" && k !== "dirt";
        mesh.receiveShadow = k !== "glass" && k !== "glow";
        if (k === "glass") mesh.renderOrder = 2;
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
    const parts = range(4, (i) => ["box", [w / 4 - 0.008, h, 0.1], [(w / 4) * (i + 0.5), h / 2 + 0.03, 0], W.red]);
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
  RK.W = W;
})(window);
