/**
 * room3d/props.js｜七上、九上各間工坊的大型主題擺設（零件寫法見 real-kit.js）
 * 每件都站在地上，正面朝 +z，寬度大約 1.5 公尺以內
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const RK = SH.RealKit;
  const W = RK.W;
  const PI = Math.PI;
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const brass = "metal:#b98a3c";
  const bronze = "metal:#8f7a42";
  const FLAT = { r: [PI / 2, 0, 0] };
  const SIDE = { r: [0, 0, PI / 2] };

  // 黃銅大顯微鏡
  RK.define("microscope", () => [["box", [1.1, 0.5, 0.9], [0, 0.25, 0], W.dark], ["cyl", [0.8, 0.08, 0.8], [0, 0.54, 0], brass], ["box", [0.14, 1.2, 0.18], [0, 1.15, -0.28], brass], ["cyl", [0.3, 0.3, 0.3], [0, 1.0, -0.28], bronze, SIDE], ["box", [0.62, 0.05, 0.56], [0, 1.1, 0.06], "metal:#4a4a4c"],
    ["cyl", [0.34, 0.04, 0.34], [0, 0.78, 0.1], "metal:#e8ecec", { r: [0.5, 0, 0] }], ["box", [0.18, 0.14, 0.5], [0, 1.68, -0.1], brass], ["cyl", [0.24, 0.8, 0.24], [0, 1.85, 0.1], brass], ["cyl", [0.3, 0.05, 0.3], [0, 2.1, 0.1], bronze], ["cyl", [0.18, 0.24, 0.18], [0, 2.36, 0.1], bronze], ["cyl", [0.32, 0.08, 0.32], [0, 1.42, 0.1], bronze], ["cyl", [0.1, 0.24, 0.1], [0, 1.27, 0.1], brass]]);

  // 竹籃裝蔬果：蘿蔔、洋蔥、青菜
  RK.define("basket", (o) => {
    const parts = [["pot", [1.1, 0.55, 1.1], [0, 0.3, 0], "wood:#c79a5c"], ["ring", [1.16, 1.16, 1.4], [0, 0.57, 0], W.light, FLAT], ["ring", [0.98, 0.98, 1], [0, 0.32, 0], W.mid, FLAT]];
    range(7, (i) => {
      const a = i * 0.9;
      const x = Math.cos(a) * 0.28;
      const z = Math.sin(a) * 0.28;
      if (i % 2) parts.push(["ball", [0.32, 0.3, 0.32], [x, 0.66, z], o.b || "plain:#b5653f"]);
      else parts.push(["cone", [0.24, 0.62, 0.24], [x, 0.82, z], o.a || "plain:#f3efe2", { r: [PI + z, 0, x] }], ["ball", [0.26, 0.3, 0.2], [x * 1.3, 1.18, z * 1.3], "plain:#5b8a35"]);
    });
    return parts;
  });

  // 盆栽：葉子一層一層
  RK.define("planter", (o) => {
    const parts = [["pot", [0.9, 0.62, 0.9], [0, 0.31, 0], `plain:${o.c || "#9a5a38"}`], ["ring", [0.96, 0.96, 1.4], [0, 0.6, 0], `plain:${o.c || "#9a5a38"}`, FLAT], ["cyl", [0.78, 0.04, 0.78], [0, 0.6, 0], "plain:#4a3524"]];
    const lean = o.lean || 0;
    range(5, (i) => parts.push(["cyl", [0.075 - i * 0.008, 0.4, 0.075 - i * 0.008], [lean * i * i * 0.05, 0.78 + i * 0.34, 0], "wood:#7f8a4a", { r: [0, 0, -lean * i * 0.22] }]));
    range(18, (i) => {
      const a = i * 2.4;
      const h = Math.floor(i / 4);
      const r = 0.36 - h * 0.035;
      parts.push(["ball", [0.46 - h * 0.04, 0.045, 0.22], [Math.cos(a) * r + lean * h * h * 0.06, 0.95 + h * 0.33 + (i % 4) * 0.04, Math.sin(a) * r], ["plain:#4f8a34", "plain:#6ba043", "plain:#3f7a35"][i % 3], { r: [0, -a, 0.35] }]);
    });
    return parts;
  });

  // 養小魚的大陶缸
  RK.define("tank", () => {
    const parts = [["box", [1.7, 0.6, 0.8], [0, 0.3, 0], W.dark], ["box", [1.6, 0.85, 0.7], [0, 1.03, 0], "glass:#dff2fb"], ["box", [1.54, 0.68, 0.64], [0, 0.96, 0], "liquid:#6fb4cc"], ["box", [1.66, 0.06, 0.76], [0, 1.48, 0], W.mid]];
    range(4, (i) => { const x = -0.52 + i * 0.34; const y = 0.84 + (i % 2) * 0.24; parts.push(["ball", [0.26, 0.13, 0.08], [x, y, 0.1], i % 2 ? "plain:#e8762e" : "plain:#d8a03a"], ["prism", [0.14, 0.03, 0.14], [x - 0.15, y, 0.1], i % 2 ? "plain:#e8762e" : "plain:#d8a03a", { r: [PI / 2, 0, PI / 2] }]); });
    range(5, (i) => parts.push(["cyl", [0.03, 0.5, 0.03], [0.5 + (i % 3) * 0.08, 0.88, -0.14 + i * 0.05], "plain:#3f7a35", { r: [0, 0, (i - 2) * 0.1] }]));
    return parts;
  });

  // 風箱：一拉一推，空氣就進出（和呼吸的原理一樣）
  RK.define("bellows", () => {
    const parts = [["box", [1.7, 0.14, 0.8], [0, 0.4, 0], W.dark], ["box", [0.12, 1.0, 0.8], [-0.72, 0.95, 0], W.mid], ["box", [0.1, 0.9, 0.7], [0.5, 0.95, 0], W.mid], ["cyl", [0.12, 0.5, 0.12], [-1.0, 0.95, 0], bronze, SIDE], ["cyl", [0.08, 0.6, 0.08], [0.82, 0.95, 0], W.light, SIDE], ["cyl", [0.09, 0.5, 0.09], [1.1, 0.95, 0], W.dark, FLAT]];
    range(9, (i) => parts.push(["box", [0.13, i % 2 ? 0.92 : 0.74, i % 2 ? 0.72 : 0.56], [-0.6 + i * 0.128, 0.95, 0], i % 2 ? "plain:#6e4530" : "plain:#3e2418"]));
    [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]].forEach(([x, z]) => parts.push(["box", [0.12, 0.4, 0.12], [x, 0.2, z], W.dark]));
    return parts;
  });

  // 銅壺滴漏：三層水壺，用滴水計時
  RK.define("clepsydra", () => {
    const parts = [];
    range(3, (i) => {
      const y = 1.95 - i * 0.68;
      const x = -0.5 + i * 0.45;
      parts.push(["box", [0.62, y, 0.62], [x, y / 2, 0], i % 2 ? W.mid : W.dark], ["pot", [0.6, 0.45, 0.6], [x, y + 0.23, 0], bronze], ["ring", [0.64, 0.64, 1.2], [x, y + 0.45, 0], brass, FLAT], ["cyl", [0.54, 0.02, 0.54], [x, y + 0.42, 0], "liquid:#6fa8b8"], ["cyl", [0.05, 0.2, 0.05], [x + 0.32, y + 0.12, 0], brass, SIDE]);
    });
    parts.push(["cyl", [0.06, 0.9, 0.06], [0.4, 1.3, 0], W.light]);
    return parts;
  });

  // 木板車
  RK.define("cart", () => {
    const parts = [["box", [1.4, 0.1, 0.8], [0, 0.72, 0], W.mid], ["box", [1.4, 0.24, 0.06], [0, 0.88, -0.38], W.light], ["box", [1.4, 0.24, 0.06], [0, 0.88, 0.38], W.light], ["cyl", [0.08, 1.1, 0.08], [0, 0.5, 0], W.dark, FLAT], ["cyl", [0.06, 0.9, 0.06], [1.05, 0.68, 0.3], W.dark, { r: [0, 0, 1.45] }], ["cyl", [0.06, 0.9, 0.06], [1.05, 0.68, -0.3], W.dark, { r: [0, 0, 1.45] }]];
    [-1, 1].forEach((s) => {
      parts.push(["ring", [1.0, 1.0, 1.8], [0, 0.5, s * 0.5], W.dark], ["cyl", [0.2, 0.14, 0.2], [0, 0.5, s * 0.5], W.mid, FLAT]);
      range(4, (i) => parts.push(["box", [0.05, 0.9, 0.05], [0, 0.5, s * 0.5], W.mid, { r: [0, 0, (i * PI) / 4] }]));
    });
    range(3, (i) => parts.push(["ball", [0.48, 0.36, 0.5], [-0.4 + i * 0.4, 0.95, 0], "plain:#c9b48a"]));
    return parts;
  });

  // 大天平
  RK.define("scale", () => {
    const parts = [["box", [1.0, 0.16, 0.6], [0, 0.08, 0], W.dark], ["box", [0.18, 2.1, 0.18], [0, 1.1, 0], W.dark], ["box", [1.9, 0.1, 0.12], [0, 2.1, 0.06], brass, { r: [0, 0, 0.06] }], ["ball", [0.22, 0.22, 0.22], [0, 2.14, 0.06], brass]];
    [-1, 1].forEach((s) => {
      const top = 2.1 + s * 0.055;
      [-0.2, 0.2].forEach((k) => parts.push(["cyl", [0.018, 0.95, 0.018], [s * 0.88 + k * 0.6, top - 0.47, 0.06], bronze, { r: [0, 0, k * 0.55] }]));
      parts.push(["pot", [0.66, 0.12, 0.66], [s * 0.88, top - 0.98, 0.06], brass]);
      range(s < 0 ? 3 : 2, (i) => parts.push(["cyl", [0.2, 0.24, 0.2], [s * 0.88 + (i - 0.8) * 0.2, top - 0.82, 0.06], "metal:#55565a"]));
    });
    return parts;
  });

  // 石磨：推動長柄就會轉
  RK.define("millstone", () => [["cyl", [1.5, 0.5, 1.5], [0, 0.25, 0], "stone:#8d8678"], ["cyl", [1.65, 0.1, 1.65], [0, 0.54, 0], "stone:#a59d8c"], ["cyl", [1.1, 0.3, 1.1], [0, 0.74, 0], "stone:#b8b09e"], ["cyl", [0.24, 0.06, 0.24], [0.12, 0.9, 0], "plain:#3a2a20"], ["box", [1.9, 0.09, 0.1], [0.5, 0.8, 0.1], W.mid, { r: [0, 0.4, 0] }], ["cyl", [0.07, 0.4, 0.07], [1.3, 0.98, -0.24], W.light]].concat(
    range(10, (i) => ["box", [0.03, 0.02, 0.44], [Math.sin(i * 0.628) * 0.32, 0.895, Math.cos(i * 0.628) * 0.32], "stone:#7d7668", { r: [0, i * 0.628, 0] }])));

  // 水車：水的位能變成轉動的動能
  RK.define("waterwheel", () => {
    const c = 1.2;
    const parts = [["box", [2.0, 0.24, 0.9], [0, 0.12, 0], "stone:#8d8678"], ["box", [1.86, 0.04, 0.76], [0, 0.24, 0], "liquid:#6fb4cc"], ["cyl", [0.16, 1.0, 0.16], [0, c, 0], W.dark, FLAT]];
    [-1, 1].forEach((s) => {
      parts.push(["ring", [1.9, 1.9, 1.6], [0, c, s * 0.24], W.mid], ["box", [0.14, 1.3, 0.1], [-0.2, 0.6, s * 0.45], W.dark, { r: [0, 0, -0.3] }], ["box", [0.14, 1.3, 0.1], [0.2, 0.6, s * 0.45], W.dark, { r: [0, 0, 0.3] }]);
      range(4, (i) => parts.push(["box", [0.07, 1.76, 0.06], [0, c, s * 0.24], W.light, { r: [0, 0, (i * PI) / 4] }]));
    });
    range(12, (i) => { const a = (i * PI) / 6; parts.push(["box", [0.05, 0.3, 0.5], [Math.sin(a) * 0.86, c + Math.cos(a) * 0.86, 0], W.light, { r: [0, 0, -a] }]); });
    return parts;
  });

  // 萊頓瓶與銅球：早期儲存電荷的瓶子
  RK.define("leyden", () => {
    const parts = [["box", [1.7, 0.7, 0.8], [0, 0.35, 0], W.dark], ["box", [1.76, 0.06, 0.86], [0, 0.72, 0], W.mid]];
    [-0.52, 0, 0.52].forEach((x, i) => { const h = 0.74 + (i % 2) * 0.2; parts.push(["cyl", [0.4, h, 0.4], [x, 0.75 + h / 2, 0], "glass:#cfe6f4"], ["cyl", [0.41, h * 0.55, 0.41], [x, 0.76 + h * 0.275, 0], "metal:#c98d3a"], ["cyl", [0.42, 0.07, 0.42], [x, 0.78 + h, 0], W.mid], ["cyl", [0.035, 0.42, 0.035], [x, 1.0 + h, 0], brass], ["ball", [0.17, 0.17, 0.17], [x, 1.24 + h, 0], brass]); });
    // 兩顆銅球之間的電火花
    [[-0.4, 2.02, 0.7], [-0.29, 2.08, -0.5], [-0.18, 2.14, 0.6]].forEach(([x, y, r]) => parts.push(["box", [0.02, 0.18, 0.02], [x, y, 0], "glow:#cfe4ff", { r: [0, 0, r - PI / 2] }]));
    return parts;
  });

  // 太湖石假山
  RK.define("rocks", (o) => [["cyl", [1.6, 0.2, 1.2], [0, 0.1, 0], "stone:#8d8678"]].concat([[-0.3, 0.55, 0, 0.95, 0.9, 0], [0.38, 0.45, 0.1, 0.8, 0.7, 1], [-0.05, 1.1, -0.05, 0.75, 0.9, 2], [0.12, 1.65, 0, 0.5, 0.75, 0], [-0.55, 0.3, 0.3, 0.5, 0.4, 1], [0.6, 0.28, 0.35, 0.42, 0.35, 2]].map(([x, y, z, w, h, k], i) => ["rock", [w, h, w * 0.85], [x, y, z], `stone:${(o.c || ["#b9b2a4", "#a08a78", "#8f9aa0"])[k]}`, { r: [i * 0.7, i * 1.3, i * 0.4] }])));

  // 水晶簇
  RK.define("crystals", (o) => {
    const c = o.c || "#c9b4ee";
    const parts = [["box", [1.1, 0.5, 0.8], [0, 0.25, 0], W.dark], ["rock", [1.1, 0.5, 0.8], [0, 0.6, 0], "stone:#6f675e"]];
    range(9, (i) => {
      const a = i * 2.4;
      const h = 0.9 - (i % 4) * 0.17;
      const r = i ? 0.3 : 0;
      const t = { r: [Math.sin(a) * 0.45 * (i ? 1 : 0), 0, -Math.cos(a) * 0.45 * (i ? 1 : 0)] };
      parts.push(["prism", [0.22, h, 0.22], [Math.cos(a) * r, 0.75 + h / 2, Math.sin(a) * r], `liquid:${c}`, t], ["cone", [0.2, 0.2, 0.2], [Math.cos(a) * r * (1 + h * 0.75), 0.83 + h * (i ? 0.95 : 1), Math.sin(a) * r * (1 + h * 0.75)], `liquid:${c}`, t]);
    });
    return parts;
  });

  // 地層模型：彎曲的岩層
  RK.define("strata", () => {
    const parts = [["box", [2.0, 0.3, 0.9], [0, 0.15, 0], W.dark]];
    ["#8a5a3c", "#d8b070", "#a8432e", "#e6d6a8", "#6f7f78", "#c98a4e"].forEach((c, j) => range(12, (i) => {
      const x = -0.9 + i * 0.164;
      parts.push(["box", [0.185, 0.2, 0.78], [x, 0.62 + j * 0.2 + Math.sin(x * 3.4) * 0.22, 0], `plain:${c}`, { r: [0, 0, Math.atan(Math.cos(x * 3.4) * 0.75)] }]);
    }));
    return parts;
  });

  // 渾天儀
  RK.define("armillary", () => {
    const y = 1.55;
    const parts = [["cyl", [1.3, 0.16, 1.3], [0, 0.08, 0], "stone:#a9a294"], ["ball", [0.42, 0.42, 0.42], [0, y, 0], "plain:#3f7fa8"], ["cyl", [0.03, 1.7, 0.03], [0, y, 0], brass, { r: [0, 0, 0.41] }]];
    range(4, (i) => { const a = (i * PI) / 2 + PI / 4; parts.push(["cyl", [0.1, 0.95, 0.1], [Math.cos(a) * 0.52, 0.6, Math.sin(a) * 0.52], bronze, { r: [Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2] }], ["ball", [0.18, 0.18, 0.18], [Math.cos(a) * 0.45, 0.2, Math.sin(a) * 0.45], bronze]); });
    [[1.62, [PI / 2, 0, 0], bronze], [1.6, [0, 0, 0], brass], [1.56, [0, PI / 2, 0], brass], [1.46, [PI / 2 - 0.41, 0.2, 0], "metal:#d8a042"], [1.38, [PI / 2, 0.41, 0], "metal:#c8c4b4"]].forEach(([d, r, c]) => parts.push(["ring", [d, d, 1.2], [0, y, 0], c, { r }]));
    return parts;
  });

  // 三口染缸：酸、中性、鹼，指示劑的顏色不同
  RK.define("dyeVats", (o) => {
    const parts = [["box", [2.1, 0.14, 1.2], [0, 0.07, 0], "stone:#a9a294"], ["cyl", [0.06, 1.9, 0.06], [-0.98, 1.0, -0.42], W.mid], ["cyl", [0.06, 1.9, 0.06], [0.98, 1.0, -0.42], W.mid], ["cyl", [0.05, 2.1, 0.05], [0, 1.9, -0.42], W.light, SIDE]];
    [["#d8402c", -0.64], ["#5cae4a", 0], ["#6a4ab8", 0.64]].forEach(([c, x], i) => {
      parts.push(["pot", [0.6, 0.62, 0.6], [x, 0.45, 0.12], "plain:#6b4a34"], ["ring", [0.66, 0.66, 1.3], [x, 0.76, 0.12], "plain:#7d5a40", FLAT], ["box", [0.42, 0.84, 0.025], [x, 1.46, -0.42], `plain:${c}`, { r: [0, 0, (i - 1) * 0.02] }], ["cyl", [0.045, 0.75, 0.045], [x + 0.14, 0.98, 0.06], W.light, { r: [0.1, 0, -0.32] }]);
      if (!o.empty) parts.push(["cyl", [0.54, 0.03, 0.54], [x, 0.74, 0.12], `plain:${c}`]);
    });
    return parts;
  });

  // 大木桶裡浮著小船
  const toyBoat = [["box", [0.62, 0.16, 0.3], [0, 0.03, 0], W.light], ["prism", [0.3, 0.16, 0.26], [0.38, 0.03, 0], W.light, { r: [0, PI / 2, 0] }], ["cyl", [0.03, 0.62, 0.03], [0, 0.4, 0], W.dark], ["box", [0.36, 0.4, 0.015], [0.02, 0.48, 0.02], "plain:#f3e8cc"], ["rock", [0.2, 0.16, 0.2], [-0.2, 0.17, 0], "stone:#8f887d"]];
  RK.define("toyBoat", () => toyBoat);
  RK.define("floatTub", (o) => {
    const parts = [["cyl", [1.7, 0.1, 1.7], [0, 0.05, 0], "stone:#a9a294"], ["cyl", [1.5, 0.78, 1.5], [0, 0.48, 0], W.dark], ["cyl", [1.4, 0.03, 1.4], [0, 0.865, 0], "plain:#3f93b4"], ["ring", [1.52, 1.52, 1.5], [0, 0.9, 0], W.mid, FLAT], ["ring", [1.54, 1.54, 1], [0, 0.3, 0], "metal:#55504a", FLAT], ["ring", [1.54, 1.54, 1], [0, 0.68, 0], "metal:#55504a", FLAT]];
    range(20, (i) => { const a = (i * PI) / 10; parts.push(["box", [0.2, 0.76, 0.05], [Math.sin(a) * 0.745, 0.48, Math.cos(a) * 0.745], i % 2 ? W.mid : W.light, { r: [0, a, 0] }]); });
    return o.empty ? parts : parts.concat(toyBoat.map((p) => { const q = p.slice(); q[2] = [p[2][0], p[2][1] + 0.9, p[2][2]]; return q; }));
  });
})(window);
