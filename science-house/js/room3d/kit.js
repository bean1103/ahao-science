/**
 * room3d/kit.js｜立體房間的「組件庫」
 *
 * 每個組件都是一組小零件（方塊、圓柱、球、星星），只描述尺寸、位置、顏色。
 * 因為組件知道自己由哪些零件組成，所以同一份資料可以：
 *   1. 合併成一個模型來畫（手機跑得順）
 *   2. 直接拆成碎片（Kit.chunks），不必另外製作破壞動畫
 *
 * 新增組件：Kit.define("名稱", (o) => ({ parts: [...], decals: [...], subs: [...] }))
 *   parts  [形狀, [寬,高,深], [x,y,z], 顏色, { r:[rx,ry,rz], m:"metal|glass|glow" }]
 *   decals { w, h, p, r, px:[寬,高], draw(ctx, w, h) }   貼在表面的字或圖
 *   subs   { pivot, parts, tick(group, 秒) }            會動的零件（擺錘、指針）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const T = global.THREE;
  const defs = {};

  /* ---------- 基本形狀（全部是 1x1x1，再依零件尺寸縮放） ---------- */
  // 邊角稍微磨圓的方塊：讓積木邊緣有一條亮邊
  function softBox(w, h, d) {
    const r = Math.min(0.045, Math.min(w, h, d) * 0.22);
    if (Math.min(w, h, d) < 0.07) return new T.BoxGeometry(w, h, d).toNonIndexed();
    const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3).toNonIndexed();
    const pos = g.attributes.position;
    const nor = g.attributes.normal;
    const half = [w / 2, h / 2, d / 2];
    const p = [0, 0, 0];
    for (let i = 0; i < pos.count; i += 1) {
      const src = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      const n = [0, 0, 0];
      let len = 0;
      for (let k = 0; k < 3; k += 1) {
        const outer = Math.abs(src[k]) > 0.4;
        const inner = Math.sign(src[k]) * (half[k] - r);
        n[k] = outer ? Math.sign(src[k]) : 0;
        p[k] = inner;
        len += n[k] * n[k];
      }
      len = Math.sqrt(len) || 1;
      pos.setXYZ(i, p[0] + (n[0] / len) * r, p[1] + (n[1] / len) * r, p[2] + (n[2] / len) * r);
      nor.setXYZ(i, n[0] / len, n[1] / len, n[2] / len);
    }
    return g;
  }
  function starShape() {
    const s = new T.Shape();
    for (let i = 0; i < 10; i += 1) {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 0.24 : 0.5;
      s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.15, bevelSegments: 1 });
    g.translate(0, 0, -0.35);
    return g.index ? g.toNonIndexed() : g;
  }
  const unit = {};
  function shape(kind, s) {
    if (kind === "box") return softBox(s[0], s[1], s[2]);
    if (!unit[kind]) {
      if (kind === "cyl") unit[kind] = new T.CylinderGeometry(0.5, 0.5, 1, 20).toNonIndexed();
      else if (kind === "pot") unit[kind] = new T.CylinderGeometry(0.5, 0.36, 1, 14).toNonIndexed();
      else if (kind === "cone") unit[kind] = new T.CylinderGeometry(0.14, 0.5, 1, 20).toNonIndexed();
      else if (kind === "ball") unit[kind] = new T.SphereGeometry(0.5, 16, 12).toNonIndexed();
      else if (kind === "rock") unit[kind] = new T.IcosahedronGeometry(0.5, 0);
      else if (kind === "star") unit[kind] = starShape();
      else if (kind === "prism") unit[kind] = new T.CylinderGeometry(0.5, 0.5, 1, 3).toNonIndexed();
      else if (kind === "ring") unit[kind] = new T.TorusGeometry(0.46, 0.04, 8, 28).toNonIndexed(); // 立著的圓環，中心朝 z
    }
    return unit[kind].clone().scale(s[0], s[1], s[2]);
  }

  /* ---------- 材質：全場共用四種 ---------- */
  const MAT = {
    matte: new T.MeshLambertMaterial({ vertexColors: true }),
    metal: new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x9a9a9a }),
    glow: new T.MeshBasicMaterial({ vertexColors: true }),
    glass: new T.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.38, shininess: 90, specular: 0xffffff, depthWrite: false }),
  };

  const M = new T.Matrix4();
  const Q = new T.Quaternion();
  const E = new T.Euler();
  const ONE = new T.Vector3(1, 1, 1);
  function partMatrix(part, out) {
    const r = (part[4] && part[4].r) || [0, 0, 0];
    return out.compose(new T.Vector3(part[2][0], part[2][1], part[2][2]), Q.setFromEuler(E.set(r[0], r[1], r[2])), ONE);
  }

  /** 把零件合併成最多四個 mesh（依材質） */
  function meshFrom(parts) {
    const group = new T.Group();
    const buckets = {};
    parts.forEach((part) => {
      const m = (part[4] && part[4].m) || "matte";
      const g = shape(part[0], part[1]);
      g.applyMatrix4(partMatrix(part, M));
      const c = new T.Color(part[3]);
      (buckets[m] = buckets[m] || []).push({ g, c });
    });
    Object.keys(buckets).forEach((m) => {
      const list = buckets[m];
      const n = list.reduce((a, x) => a + x.g.attributes.position.count, 0);
      const pos = new Float32Array(n * 3);
      const nor = new Float32Array(n * 3);
      const col = new Float32Array(n * 3);
      let at = 0;
      list.forEach(({ g, c }) => {
        pos.set(g.attributes.position.array, at * 3);
        nor.set(g.attributes.normal.array, at * 3);
        for (let i = 0; i < g.attributes.position.count; i += 1) c.toArray(col, (at + i) * 3);
        at += g.attributes.position.count;
        g.dispose();
      });
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.BufferAttribute(pos, 3));
      geo.setAttribute("normal", new T.BufferAttribute(nor, 3));
      geo.setAttribute("color", new T.BufferAttribute(col, 3));
      const mesh = new T.Mesh(geo, MAT[m]);
      mesh.castShadow = m !== "glass" && m !== "glow";
      mesh.receiveShadow = m === "matte" || m === "metal";
      if (m === "glass") mesh.renderOrder = 2;
      group.add(mesh);
    });
    return group;
  }

  function decalMesh(d) {
    const cv = document.createElement("canvas");
    cv.width = d.px[0];
    cv.height = d.px[1];
    d.draw(cv.getContext("2d"), cv.width, cv.height);
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    const mesh = new T.Mesh(new T.PlaneGeometry(d.w, d.h), new T.MeshLambertMaterial({ map: tex, transparent: true }));
    mesh.position.fromArray(d.p);
    if (d.r) mesh.rotation.set(d.r[0], d.r[1], d.r[2]);
    mesh.receiveShadow = true;
    return mesh;
  }

  const Kit = {
    define(name, fn) { defs[name] = fn; },

    /** 做出一個組件（three.js Group） */
    make(name, opt) {
      const def = defs[name](opt || {});
      const g = meshFrom(def.parts);
      g.userData.parts = def.parts;
      g.userData.ticks = [];
      (def.decals || []).forEach((d) => g.add(decalMesh(d)));
      (def.subs || []).forEach((s) => {
        const sub = meshFrom(s.parts);
        sub.position.fromArray(s.pivot);
        g.add(sub);
        g.userData.ticks.push((t) => s.tick(sub, t));
      });
      return g;
    },

    mesh: meshFrom,
    shape,
    partMatrix,
    /** 只取組件的零件清單（寫實版 real-kit.js 會換上材質貼圖） */
    def: (name, opt) => defs[name](opt || {}),

    /** 把組件拆成碎片：回傳每一塊的世界座標、尺寸、角度、顏色 */
    chunks(group, max) {
      group.updateMatrixWorld(true);
      const out = [];
      const local = new T.Matrix4();
      const world = new T.Matrix4();
      const cell = new T.Matrix4();
      group.userData.parts.forEach((part) => {
        const s = part[1];
        const n = s.map((v) => Math.max(1, Math.min(4, Math.round(v / 0.26))));
        const size = s.map((v, k) => v / n[k]);
        world.multiplyMatrices(group.matrixWorld, partMatrix(part, local));
        for (let i = 0; i < n[0]; i += 1)
          for (let j = 0; j < n[1]; j += 1)
            for (let k = 0; k < n[2]; k += 1) {
              // 實心大零件只留外殼，碎片數才不會爆增
              if (i > 0 && i < n[0] - 1 && j > 0 && j < n[1] - 1 && k > 0 && k < n[2] - 1) continue;
              cell.makeTranslation((i + 0.5) * size[0] - s[0] / 2, (j + 0.5) * size[1] - s[1] / 2, (k + 0.5) * size[2] - s[2] / 2);
              cell.premultiply(world);
              const p = new T.Vector3();
              const q = new T.Quaternion();
              cell.decompose(p, q, new T.Vector3());
              out.push({ p, q, s: new T.Vector3(size[0], size[1], size[2]), c: new T.Color(part[3]) });
            }
      });
      const cap = max || 90;
      if (out.length <= cap) return out;
      const step = out.length / cap;
      return Array.from({ length: cap }, (_, i) => out[Math.floor(i * step)]);
    },
  };

  /* ======================================================================
     色票：老台灣學校的理化教室（白灰牆、薄荷綠牆裙、檜木、磨石子、花磚）
     ====================================================================== */
  const C = (Kit.C = {
    lime: "#f4efe2", mint: "#8fc3ad", mintDark: "#5f9c87", rail: "#7a4a2b",
    wood: "#b9773f", woodLight: "#d79a5b", woodDark: "#7c4a28",
    slate: "#2b3a42", brass: "#d9a441", steel: "#b9c4cb", iron: "#46525a",
    cream: "#fff6e0", red: "#d9483b", blue: "#2f6fa8", gold: "#ffc933", leaf: "#3f8f55", leafLight: "#62b06a", clay: "#c4683f",
  });
  const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';

  /* ---------- 房子本體 ---------- */
  Kit.define("base", (o) => ({
    parts: [
      ["box", [o.w + 0.7, 0.3, o.d + 0.7], [0, -0.27, 0], "#cfc6b4"],
      ["box", [o.w + 0.5, 0.55, o.d + 0.5], [0, -0.68, 0], "#9a5f3a"],
      ["box", [o.w + 0.2, 0.25, o.d + 0.2], [0, -1.05, 0], "#744427"],
    ],
  }));

  // 磨石子地板：每片灑上不同顏色的小石子；tile 版是中央的花磚
  Kit.define("floor", (o) => ({
    parts: [["box", [o.w - 0.02, 0.12, o.d - 0.02], [0, -0.06, 0], (o.i + o.j) % 2 ? "#e3ddcf" : "#ebe6da"]],
    decals: [{
      w: o.w - 0.1, h: o.d - 0.1, p: [0, 0.004, 0], r: [-Math.PI / 2, 0, 0], px: [128, 128],
      draw(g, w, h) {
        let seed = o.i * 31 + o.j * 17 + 5;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < 12; i += 1) rnd();
        ["#b9ab93", "#8aa79b", "#c98f6d", "#ffffff", "#9b9b95"].forEach((c) => {
          g.fillStyle = c;
          for (let i = 0; i < 15; i += 1) {
            g.globalAlpha = 0.35 + rnd() * 0.4;
            g.beginPath();
            g.ellipse(rnd() * w, rnd() * h, 1 + rnd() * 2.2, 0.8 + rnd() * 1.4, rnd() * 3, 0, 7);
            g.fill();
          }
        });
      },
    }],
  }));

  Kit.define("tile", (o) => ({
    parts: [["box", [0.98, 0.05, 0.98], [0, 0.015, 0], "#f3ead6"]],
    decals: [{
      w: 0.94, h: 0.94, p: [0, 0.045, 0], r: [-Math.PI / 2, 0, 0], px: [128, 128],
      draw(g, w) {
        const a = o.a || "#2f7f8f";
        const b = o.b || "#d9593f";
        g.fillStyle = "#f8efda"; g.fillRect(0, 0, w, w);
        g.fillStyle = a;
        [[0, 0], [w, 0], [0, w], [w, w]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y); g.arc(x, y, w * 0.32, 0, 7); g.fill(); });
        g.fillStyle = "#f8efda";
        [[0, 0], [w, 0], [0, w], [w, w]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, w * 0.2, 0, 7); g.fill(); });
        g.translate(w / 2, w / 2);
        for (let i = 0; i < 8; i += 1) {
          g.rotate(Math.PI / 4);
          g.fillStyle = i % 2 ? b : "#e9b84a";
          g.beginPath(); g.ellipse(0, -w * 0.2, w * 0.075, w * 0.17, 0, 0, 7); g.fill();
        }
        g.fillStyle = a; g.beginPath(); g.arc(0, 0, w * 0.09, 0, 7); g.fill();
      },
    }],
  }));

  const H = 3; // 牆高
  const TH = 0.22; // 牆厚
  Kit.define("wall", (o) => {
    const w = o.w - 0.015;
    const parts = [
      ["box", [w, 0.12, TH + 0.12], [0, H + 0.05, 0], C.rail],
      ["box", [w, 0.09, TH + 0.08], [0, 1.0, 0.02], C.rail],
      ["box", [w, 0.16, TH + 0.08], [0, 0.08, 0.02], C.mintDark],
    ];
    if (o.k === "window") {
      const gw = w - 0.5;
      parts.push(
        ["box", [w, 0.96, TH], [0, 0.48, 0], C.mint],
        ["box", [0.25, 1.98, TH], [-w / 2 + 0.125, 1.99, 0], C.lime],
        ["box", [0.25, 1.98, TH], [w / 2 - 0.125, 1.99, 0], C.lime],
        ["box", [gw, 0.36, TH], [0, 2.8, 0], C.lime],
        ["box", [gw, 0.08, TH + 0.2], [0, 1.16, 0.05], C.woodLight],
        ["box", [gw, 0.08, TH], [0, 2.6, 0], C.woodLight],
        ["box", [0.07, 1.42, TH], [-gw / 2 + 0.035, 1.88, 0], C.woodLight],
        ["box", [0.07, 1.42, TH], [gw / 2 - 0.035, 1.88, 0], C.woodLight],
        ["box", [0.06, 1.42, 0.1], [0, 1.88, 0], C.woodLight],
        ["box", [gw, 0.05, 0.1], [0, 2.2, 0], C.woodLight],
        ["box", [gw - 0.1, 1.4, 0.03], [0, 1.88, -0.03], "#bfe6fa", { m: "glass" }]
      );
      // 鐵花窗
      const step = gw / 4;
      for (let i = 0; i < 4; i += 1) {
        const x = -gw / 2 + step * (i + 0.5);
        parts.push(
          ["box", [0.03, 0.42, 0.03], [x, 1.42, 0.08], "#ffffff", { r: [0, 0, 0.75] }],
          ["box", [0.03, 0.42, 0.03], [x, 1.42, 0.08], "#ffffff", { r: [0, 0, -0.75] }]
        );
      }
    } else if (o.k === "door") {
      const gw = 1.25;
      const side = (w - gw) / 2;
      parts.shift(); parts.length = 0;
      parts.push(["box", [w, 0.12, TH + 0.12], [0, H + 0.05, 0], C.rail], ["box", [gw, H - 2.25, TH], [0, 2.25 + (H - 2.25) / 2, 0], C.lime]);
      [-1, 1].forEach((k) => {
        const x = k * (gw / 2 + side / 2);
        parts.push(
          ["box", [side, 0.96, TH], [x, 0.48, 0], C.mint],
          ["box", [side, H - 0.96, TH], [x, 0.96 + (H - 0.96) / 2, 0], C.lime],
          ["box", [side, 0.09, TH + 0.08], [x, 1.0, 0.02], C.rail],
          ["box", [0.1, 2.3, TH + 0.14], [k * (gw / 2), 1.15, 0.02], C.woodDark],
          ["box", [gw / 2 - 0.08, 2.1, 0.07], [k * (gw / 4), 1.07, 0], o.color || C.blue],
          ["box", [gw / 2 - 0.26, 0.7, 0.04], [k * (gw / 4), 1.6, 0.05], "#cfeaf5"],
          ["ball", [0.09, 0.09, 0.09], [k * 0.09, 1.05, 0.08], C.brass, { m: "metal" }]
        );
      });
      parts.push(["box", [gw + 0.2, 0.12, TH + 0.18], [0, 2.3, 0.02], C.woodDark], ["box", [gw, 0.05, 0.6], [0, 0.03, 0.4], "#a8553a"]);
    } else {
      parts.push(["box", [w, 0.96, TH], [0, 0.48, 0], C.mint], ["box", [w, H - 0.96, TH], [0, 0.96 + (H - 0.96) / 2, 0], C.lime]);
    }
    return { parts };
  });
  Kit.define("post", () => ({
    parts: [["box", [0.4, H + 0.25, 0.4], [0, (H + 0.25) / 2, 0], C.wood], ["box", [0.52, 0.14, 0.52], [0, H + 0.28, 0], C.rail], ["box", [0.52, 0.3, 0.52], [0, 0.15, 0], C.woodDark]],
  }));

  /* ---------- 掛在牆上的東西 ---------- */
  Kit.define("board", (o) => ({
    parts: [
      ["box", [o.w, 1.6, 0.1], [0, 0, 0], C.woodDark],
      ["box", [o.w - 0.16, 1.44, 0.06], [0, 0, 0.04], "#2c5140"],
      ["box", [o.w - 0.1, 0.06, 0.2], [0, -0.78, 0.13], C.woodLight],
      ["box", [0.16, 0.05, 0.05], [-0.5, -0.73, 0.16], "#ffffff"], ["box", [0.13, 0.05, 0.05], [-0.25, -0.73, 0.16], "#ffd84a"], ["box", [0.3, 0.09, 0.1], [0.5, -0.71, 0.16], C.blue],
    ],
    decals: [{
      w: o.w - 0.2, h: 1.4, p: [0, 0, 0.075], px: [Math.round((o.w - 0.2) * 256), 358],
      draw(g, w, h) {
        g.textAlign = "center"; g.textBaseline = "middle";
        g.fillStyle = "#f7f4e6"; g.font = `900 92px ${FONT}`; g.fillText(o.title, w / 2, h * 0.36, w - 60);
        g.fillStyle = "#cfe3cf"; g.font = `700 46px ${FONT}`; g.fillText(o.sub, w / 2, h * 0.72, w - 60);
      },
    }],
  }));
  Kit.define("poster", (o) => ({
    parts: [["box", [1.0, 1.3, 0.05], [0, 0, 0], C.cream], ["box", [1.08, 0.07, 0.08], [0, 0.65, 0.01], C.wood], ["box", [1.08, 0.07, 0.08], [0, -0.65, 0.01], C.wood]],
    decals: [{
      w: 0.94, h: 1.2, p: [0, 0, 0.03], px: [240, 306],
      draw(g, w, h) {
        g.fillStyle = o.color || C.red; g.fillRect(0, 0, w, 84);
        g.textAlign = "center"; g.textBaseline = "middle";
        g.fillStyle = "#fff"; g.font = `900 46px ${FONT}`; g.fillText(o.title, w / 2, 44, w - 14);
        g.fillStyle = "#3b2c20"; g.font = `800 42px ${FONT}`;
        o.lines.forEach((t, i) => g.fillText(t, w / 2, 144 + i * 70, w - 14));
      },
    }],
  }));
  Kit.define("clock", () => ({
    parts: [["cyl", [0.82, 0.1, 0.82], [0, 0, 0], C.woodDark, { r: [Math.PI / 2, 0, 0] }], ["cyl", [0.68, 0.04, 0.68], [0, 0, 0.05], "#fffdf4", { r: [Math.PI / 2, 0, 0] }]].concat(
      Array.from({ length: 12 }, (_, i) => ["box", [0.03, 0.07, 0.02], [Math.sin((i * Math.PI) / 6) * 0.28, Math.cos((i * Math.PI) / 6) * 0.28, 0.08], C.slate, { r: [0, 0, (-i * Math.PI) / 6] }])),
    subs: [
      { pivot: [0, 0, 0.09], parts: [["box", [0.04, 0.2, 0.02], [0, 0.08, 0], C.slate]], tick: (g, t) => { g.rotation.z = -0.9 - t / 600; } },
      { pivot: [0, 0, 0.11], parts: [["box", [0.022, 0.3, 0.015], [0, 0.11, 0], C.red]], tick: (g, t) => { g.rotation.z = (-Math.floor(t) * Math.PI) / 30; } },
    ],
  }));
  // 掛牆的身高尺：基本測量教室的主題組件
  Kit.define("heightRuler", () => ({
    parts: [["box", [0.42, 2.7, 0.06], [0, 1.45, 0], "#ffd257"]].concat(
      Array.from({ length: 26 }, (_, i) => ["box", [i % 5 ? 0.12 : 0.24, 0.022, 0.02], [i % 5 ? 0.13 : 0.07, 0.2 + i * 0.1, 0.035], C.slate])),
  }));

  /* ---------- 家具 ---------- */
  Kit.define("bench", (o) => {
    const w = o.w || 2.4;
    const parts = [
      ["box", [w, 0.1, 1.15], [0, 0.95, 0], "#33464f"],
      ["box", [w + 0.06, 0.06, 1.21], [0, 0.88, 0], C.woodLight],
      ["box", [w - 0.16, 0.74, 0.95], [0, 0.48, 0], C.wood],
      ["box", [w - 0.24, 0.12, 0.86], [0, 0.06, 0], C.woodDark],
    ];
    const n = 3;
    const dw = (w - 0.24) / n;
    for (let i = 0; i < n; i += 1) {
      const x = -((n - 1) / 2) * dw + i * dw;
      parts.push(["box", [dw - 0.06, 0.2, 0.05], [x, 0.72, 0.48], C.woodLight], ["box", [dw - 0.06, 0.38, 0.05], [x, 0.38, 0.48], C.woodLight],
        ["box", [0.16, 0.04, 0.05], [x, 0.72, 0.52], C.brass, { m: "metal" }], ["box", [0.04, 0.12, 0.05], [x + dw * 0.32, 0.42, 0.52], C.brass, { m: "metal" }]);
    }
    return { parts };
  });
  Kit.define("stool", () => ({
    parts: [["cyl", [0.46, 0.08, 0.46], [0, 0.56, 0], C.woodLight]].concat(
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ["box", [0.07, 0.54, 0.07], [x * 0.14, 0.27, z * 0.14], C.wood, { r: [z * 0.1, 0, -x * 0.1] }]),
      [["box", [0.32, 0.05, 0.05], [0, 0.2, 0.16], C.woodDark], ["box", [0.32, 0.05, 0.05], [0, 0.2, -0.16], C.woodDark]]),
  }));
  Kit.define("cabinet", (o) => {
    const w = o.w || 1.5;
    const parts = [
      ["box", [w, 0.12, 0.6], [0, 0.06, 0], C.woodDark], ["box", [w, 0.08, 0.62], [0, 2.02, 0], C.woodDark],
      ["box", [w - 0.04, 1.9, 0.06], [0, 1.05, -0.25], C.wood], ["box", [0.07, 1.9, 0.56], [-w / 2 + 0.035, 1.05, 0], C.wood], ["box", [0.07, 1.9, 0.56], [w / 2 - 0.035, 1.05, 0], C.wood],
      ["box", [w - 0.1, 0.62, 0.52], [0, 0.42, 0], C.woodLight],
      ["box", [w - 0.1, 0.05, 0.5], [0, 1.1, 0], C.wood], ["box", [w - 0.1, 0.05, 0.5], [0, 1.55, 0], C.wood],
      ["box", [0.05, 1.24, 0.05], [0, 1.37, 0.27], C.wood], ["box", [w - 0.1, 1.2, 0.02], [0, 1.37, 0.27], "#d6f0fb", { m: "glass" }],
      ["box", [0.04, 0.16, 0.04], [0.08, 0.5, 0.28], C.brass, { m: "metal" }],
    ];
    const bottles = ["#d9593f", "#4aa3c7", "#e9b84a", "#5fae78", "#8b6bb0", "#f0f0ea"];
    [0.75, 1.13, 1.58].forEach((y, r) => {
      for (let i = 0; i < 5; i += 1) {
        const x = -w / 2 + 0.25 + (i * (w - 0.5)) / 4;
        const h = 0.2 + ((i * 7 + r * 3) % 4) * 0.035;
        parts.push(["cyl", [0.17, h, 0.17], [x, y + h / 2, 0.05], bottles[(i + r * 2) % 6]], ["cyl", [0.08, 0.07, 0.08], [x, y + h + 0.03, 0.05], C.woodDark]);
      }
    });
    return { parts };
  });
  Kit.define("plant", () => ({
    parts: [["pot", [0.5, 0.42, 0.5], [0, 0.21, 0], C.clay], ["cyl", [0.54, 0.08, 0.54], [0, 0.42, 0], "#d97e52"], ["cyl", [0.44, 0.04, 0.44], [0, 0.45, 0], "#4b3527"]].concat(
      Array.from({ length: 9 }, (_, i) => {
        const a = i * 2.4;
        const t = 0.25 + (i % 3) * 0.17;
        return ["ball", [0.2, 0.72, 0.07], [Math.cos(a) * 0.17, 0.78 + (i % 3) * 0.1, Math.sin(a) * 0.17], i % 2 ? C.leaf : C.leafLight, { r: [Math.sin(a) * t, -a, -Math.cos(a) * t] }];
      })),
  }));
  Kit.define("boxes", () => ({
    parts: [
      ["box", [0.7, 0.5, 0.6], [0, 0.25, 0], "#c99a62"], ["box", [0.72, 0.05, 0.12], [0, 0.49, 0], "#efe0bd"],
      ["box", [0.5, 0.36, 0.44], [0.04, 0.7, 0.02], "#d8ac74", { r: [0, 0.35, 0] }], ["box", [0.12, 0.37, 0.45], [0.04, 0.7, 0.02], "#efe0bd", { r: [0, 0.35, 0] }],
    ],
  }));
  // 大砝碼：基本測量教室的主題組件
  Kit.define("weights", () => ({
    parts: [[-0.36, 0.52, 0.5], [0.16, 0.42, 0.38], [0.54, 0.32, 0.28]].flatMap(([x, w, h]) => [
      ["cyl", [w, h, w], [x, h / 2, 0], C.brass, { m: "metal" }], ["cyl", [w * 0.36, h * 0.3, w * 0.36], [x, h * 1.12, 0], C.brass, { m: "metal" }], ["ball", [w * 0.6, h * 0.36, w * 0.6], [x, h * 1.38, 0], "#e8b95a", { m: "metal" }],
    ]),
  }));
  Kit.define("lamp", () => ({
    parts: [["cone", [0.7, 0.26, 0.7], [0, 0, 0], "#3d7d68"], ["cyl", [0.62, 0.03, 0.62], [0, -0.13, 0], "#fff3c4", { m: "glow" }], ["cyl", [0.12, 0.12, 0.12], [0, 0.18, 0], C.brass, { m: "metal" }], ["cyl", [0.025, 1.0, 0.025], [0, 0.72, 0], C.iron]],
  }));

  /* ---------- 通關寶箱與星星 ---------- */
  Kit.define("crate", () => {
    const s = 0.72;
    const parts = [["box", [s - 0.08, s - 0.08, s - 0.08], [0, s / 2, 0], "#c48548"]];
    [-1, 1].forEach((a) => {
      [-1, 1].forEach((b) => {
        parts.push(["box", [0.1, s, 0.1], [a * (s / 2 - 0.04), s / 2, b * (s / 2 - 0.04)], C.woodDark],
          ["box", [s, 0.1, 0.1], [0, s / 2 + a * (s / 2 - 0.05), b * (s / 2 - 0.04)], C.woodDark],
          ["box", [0.1, 0.1, s], [b * (s / 2 - 0.04), s / 2 + a * (s / 2 - 0.05), 0], C.woodDark]);
      });
    });
    parts.push(["star", [0.36, 0.36, 0.05], [0, s / 2, s / 2 - 0.02], C.gold], ["star", [0.36, 0.36, 0.05], [s / 2 - 0.02, s / 2, 0], C.gold, { r: [0, Math.PI / 2, 0] }], ["star", [0.36, 0.36, 0.05], [0, s - 0.03, 0], C.gold, { r: [-Math.PI / 2, 0, 0] }]);
    return { parts };
  });
  Kit.define("star", () => ({ parts: [["star", [0.62, 0.62, 0.2], [0, 0, 0], C.gold, { m: "metal" }]] }));

  /* ======================================================================
     八上第 1 章的儀器（放在實驗桌上，y=0 是桌面）
     ====================================================================== */
  Kit.define("balance", () => {
    const parts = [
      ["box", [1.5, 0.12, 0.5], [0, 0.06, 0], C.blue], ["box", [0.16, 0.5, 0.16], [0, 0.36, 0], C.steel, { m: "metal" }],
      ["box", [0.36, 0.3, 0.06], [0, 0.3, 0.12], "#ffffff"], ["box", [0.02, 0.2, 0.02], [0, 0.32, 0.16], C.red],
    ];
    const pan = (x) => [["cyl", [0.05, 0.2, 0.05], [x, 0.1, 0], C.iron], ["cyl", [0.66, 0.05, 0.66], [x, 0.22, 0], C.brass, { m: "metal" }]];
    return {
      parts,
      subs: [{
        pivot: [0, 0.62, 0],
        parts: [["box", [1.35, 0.08, 0.1], [0, 0, 0], C.steel, { m: "metal" }], ["ball", [0.36, 0.34, 0.36], [-0.58, 0.41, 0], "#d9483b"], ["box", [0.03, 0.12, 0.03], [-0.58, 0.62, 0], C.woodDark],
          ["cyl", [0.2, 0.24, 0.2], [0.5, 0.36, 0.05], "#e8b95a", { m: "metal" }], ["cyl", [0.1, 0.1, 0.1], [0.5, 0.52, 0.05], "#e8b95a", { m: "metal" }], ["cyl", [0.14, 0.16, 0.14], [0.72, 0.32, -0.05], "#e8b95a", { m: "metal" }]].concat(pan(-0.58), pan(0.58)),
        tick: (g, t) => { g.rotation.z = Math.sin(t * 1.3) * 0.045; },
      }],
    };
  });
  Kit.define("timer", () => ({
    parts: [
      ["box", [0.7, 0.07, 0.46], [0.5, 0.035, 0], C.woodDark], ["box", [0.06, 1.15, 0.06], [0.76, 0.6, 0], C.steel, { m: "metal" }], ["box", [0.42, 0.05, 0.05], [0.57, 1.15, 0], C.steel, { m: "metal" }],
      ["cyl", [0.82, 0.16, 0.82], [-0.45, 0.5, 0], C.red, { r: [Math.PI / 2 - 0.2, 0, 0] }], ["cyl", [0.66, 0.05, 0.66], [-0.45, 0.518, 0.085], "#fffdf4", { r: [Math.PI / 2 - 0.2, 0, 0] }],
      ["cyl", [0.13, 0.14, 0.13], [-0.45, 0.97, -0.09], C.steel, { m: "metal" }], ["box", [0.5, 0.09, 0.4], [-0.45, 0.05, 0], C.slate],
    ],
    subs: [
      { pivot: [0.42, 1.13, 0], parts: [["box", [0.018, 0.75, 0.018], [0, -0.375, 0], C.slate], ["ball", [0.2, 0.2, 0.2], [0, -0.8, 0], C.brass, { m: "metal" }]], tick: (g, t) => { g.rotation.z = Math.sin(t * 3.4) * 0.38; } },
      { pivot: [-0.45, 0.525, 0.12], parts: [["box", [0.035, 0.26, 0.015], [0, 0.1, 0], C.slate]], tick: (g, t) => { g.rotation.set(-0.2, 0, -t * 0.9); } },
    ],
  }));
  Kit.define("rulers", () => {
    const parts = [["box", [0.95, 0.16, 0.2], [-0.35, 0.09, 0.32], "#5fae78", { r: [0, 0, 0] }], ["cone", [0.2, 0.2, 0.2], [0.22, 0.09, 0.32], "#f3d9ae", { r: [0, 0, -Math.PI / 2] }]];
    const ruler = (z, y, h, c, n, big) => {
      parts.push(["box", [2.0, h, 0.07], [0, y, z], c, { r: [-0.16, 0, 0] }]);
      for (let i = 0; i <= n; i += 1) {
        const tall = i % big === 0;
        parts.push(["box", [0.022, tall ? h * 0.5 : h * 0.28, 0.02], [-0.92 + (1.84 * i) / n, y + h / 2 - (tall ? h * 0.25 : h * 0.14) - 0.02, z + 0.02 - (h / 2) * 0.1], C.slate, { r: [-0.16, 0, 0] }]);
      }
    };
    ruler(-0.3, 0.66, 0.46, "#ffd257", 10, 1);
    ruler(0.02, 0.27, 0.44, "#ffffff", 50, 5);
    return { parts };
  });
  Kit.define("cylinders", () => {
    const parts = [];
    const tube = (x, level) => {
      parts.push(["cyl", [0.62, 0.07, 0.62], [x, 0.035, 0], C.blue], ["cyl", [0.46, 1.2, 0.46], [x, 0.66, 0], "#e4f6ff", { m: "glass" }], ["cyl", [0.41, level, 0.41], [x, 0.07 + level / 2, 0], "#3fa9e0", { m: "glass" }], ["cyl", [0.5, 0.04, 0.5], [x, 1.25, 0], "#d9f1fb", { m: "glass" }]);
      for (let i = 0; i < 9; i += 1) parts.push(["box", [i % 2 ? 0.1 : 0.18, 0.022, 0.02], [x, 0.22 + i * 0.11, 0.235], C.slate]);
    };
    tube(-0.5, 0.82);
    tube(0.3, 0.56);
    parts.push(["rock", [0.3, 0.26, 0.28], [-0.5, 0.2, 0], "#8b7d70"], ["rock", [0.34, 0.28, 0.32], [0.86, 0.14, 0.2], "#9c8d7e"], ["ball", [0.24, 0.24, 0.24], [0.82, 0.12, -0.22], "#ff9a3c"]);
    return { parts };
  });
  Kit.define("cubes", () => ({
    parts: [
      ["box", [0.95, 0.14, 0.7], [-0.48, 0.07, 0], "#eef1f0"], ["box", [0.8, 0.04, 0.5], [-0.48, 0.16, -0.05], C.steel, { m: "metal" }], ["box", [0.34, 0.07, 0.02], [-0.48, 0.07, 0.355], "#9fd8a8"],
      ["box", [0.42, 0.42, 0.42], [-0.48, 0.39, -0.05], "#c97a4a", { m: "metal" }],
      ["box", [0.4, 0.4, 0.4], [0.32, 0.2, 0.05], "#d5dde2", { m: "metal" }], ["box", [0.4, 0.4, 0.4], [0.76, 0.2, 0.05], "#d5dde2", { m: "metal" }], ["box", [0.4, 0.4, 0.4], [0.54, 0.605, 0.05], "#d5dde2", { m: "metal" }],
    ],
  }));
  Kit.define("toast", () => {
    const parts = [["box", [1.75, 0.07, 0.8], [0, 0.035, 0], C.woodLight]];
    const slice = (x, w, h, r) => parts.push(["box", [w, h, 0.62], [x, 0.07 + h / 2, 0], "#c07a35", { r }], ["box", [w + 0.012, h - 0.1, 0.52], [x, 0.07 + h / 2, 0], "#fbe3b0", { r }], ["ball", [w, 0.2, 0.72], [x, 0.07 + h, 0], "#b36c2b", { r }]);
    slice(-0.45, 0.72, 0.5);
    slice(0.14, 0.13, 0.5, [0, 0, -0.14]);
    slice(0.36, 0.13, 0.5, [0, 0, -0.2]);
    parts.push(["box", [0.24, 0.1, 0.3], [0.7, 0.12, 0.05], "#fbe3b0"], ["box", [0.26, 0.05, 0.32], [0.7, 0.18, 0.05], "#c07a35"]);
    return { parts };
  });

  SH.Kit = Kit;
})(window);
