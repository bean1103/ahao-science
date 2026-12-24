/**
 * room3d/court.js｜寫實合院大廳：每一冊共用的天井，四周是各章的門
 * 由 walk.js 載入主題時呼叫（theme.court = true）。每一冊的主題寫在 walk-rooms.js 的 lobby：
 *   name 院名；motto 正廳大匾；intro 進門字幕；hello 阿豪老師的話；pose 老師的姿勢
 *   left、right 天井裡左右兩座大擺設（furnace、bronzeBell…，之後的冊別可自己加）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const T = global.THREE;
  const RK = SH.RealKit;
  const W = RK.W;
  const PI = Math.PI;
  const SERIF = '"Noto Serif TC","Songti TC","PMingLiU",serif';
  const EYE = 1.6;
  const BIG = 0.86; // 天井兩座大擺設的縮放
  const LIT = "ahao_science_house_lanterns_v1"; // 已經播過點燈動畫的章節
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const near = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // 天井尺寸與門的位置：左廂由近到遠、正廳由左到右、右廂由遠到近，照章節順序繞一圈
  const SIDE = 5; // 左右廂房牆面
  const BACK = -6.6; // 正廳牆面
  const FRONT = 7.7; // 門樓
  const SPOTS = {
    6: [["L", 1.7], ["L", -3], ["B", -3.35], ["B", 3.35], ["R", -3], ["R", 1.7]],
    7: [["L", 1.7], ["L", -3], ["B", -3.7], ["B", 0], ["B", 3.7], ["R", -3], ["R", 1.7]],
  };
  // 每一面牆：自己的座標（x 沿著牆、z 朝天井）換成天井座標
  const FACES = {
    L: { ry: PI / 2, at: [-SIDE, 0, 0.6], u: (z) => 0.6 - z },
    R: { ry: -PI / 2, at: [SIDE, 0, 0.6], u: (z) => z - 0.6 },
    B: { ry: 0, at: [0, 0, BACK], u: (x) => x },
  };
  const matrix = (f, u, y, d) => new T.Matrix4().makeRotationY(f.ry).setPosition(f.at[0], f.at[1], f.at[2]).multiply(new T.Matrix4().makeTranslation(u || 0, y || 0, d || 0));

  /* ---------- 組件 ---------- */
  const TILE = ["#a4553a", "#b5644a", "#8a4431"]; // 紅瓦
  // 紅瓦屋頂；tail=true 時屋脊兩端翹起來（燕尾脊）
  RK.define("redRoof", (o) => {
    const parts = RK.def("roof", o).map((p) => {
      const q = p.slice();
      q[3] = { "plain:#4b4b48": `plain:${TILE[2]}`, "plain:#62625d": `plain:${TILE[0]}`, "plain:#6f6d65": `plain:${TILE[1]}` }[p[3]] || p[3];
      return q;
    });
    if (!o.tail) return parts;
    const ridge = parts.slice(0, -2).concat([["box", [o.len * 0.8, 0.1, 0.34], [0, o.rise + 0.3, 0], "plain:#e8dcc4"]]);
    [-1, 1].forEach((s) => range(6, (i) => ridge.push(["box", [0.4, 0.24 - i * 0.026, 0.24 - i * 0.02], [s * (o.len / 2 - 0.25 + i * 0.3), o.rise + 0.2 + i * i * 0.032, 0], i % 2 ? "plain:#9c4a35" : "plain:#a8553d", { r: [0, 0, s * i * 0.11] }])));
    return ridge;
  });
  // 竹節窗：紅磚框，綠釉竹節
  const bambooWindow = (x) => [
    ["box", [1.5, 0.14, 0.2], [x, 2.5, 0.06], "brick:#d7825f"], ["box", [1.5, 0.14, 0.24], [x, 1.35, 0.08], "stone:#c9c2b2"],
    ["box", [0.14, 1.1, 0.2], [x - 0.68, 1.92, 0.06], "brick:#d7825f"], ["box", [0.14, 1.1, 0.2], [x + 0.68, 1.92, 0.06], "brick:#d7825f"],
    ["box", [1.24, 1.02, 0.04], [x, 1.92, 0.012], "plain:#1d1712"],
  ].concat(range(7, (i) => ["cyl", [0.1, 1.02, 0.1], [x - 0.51 + i * 0.17, 1.92, 0.07], "plain:#3f7d68"]), range(7, (i) => ["cyl", [0.125, 0.05, 0.125], [x - 0.51 + i * 0.17, 1.72 + (i % 2) * 0.36, 0.07], "plain:#5d9c84"]));

  // 一整面牆：石基、紅磚、白灰牆，門的位置留洞
  function facade(len, h, doors, windows) {
    const P = [];
    const half = 0.78; // 門洞半寬
    const top = 2.5;
    let from = -len / 2;
    doors.slice().sort((a, b) => a - b).concat([null]).forEach((d) => {
      const to = d === null ? len / 2 : d - half;
      const w = to - from;
      const c = (from + to) / 2;
      P.push(["box", [w, 0.45, 0.5], [c, 0.225, -0.2], "stone:#bdb6a6"], ["box", [w, 0.75, 0.42], [c, 0.82, -0.2], "brick:#dd8c68"], ["box", [w, h - 1.2, 0.38], [c, 1.2 + (h - 1.2) / 2, -0.2], "plain:#ece2cc"], ["box", [w, 0.07, 0.46], [c, 1.22, -0.2], "brick:#c97250"]);
      if (d === null) return;
      from = d + half;
      P.push(["box", [half * 2, h - top, 0.38], [d, top + (h - top) / 2, -0.2], "plain:#ece2cc"]);
      // 石門框、門檻、門後透出來的光
      [-1, 1].forEach((s) => P.push(["box", [0.2, top + 0.1, 0.5], [d + s * (half + 0.02), (top + 0.1) / 2, -0.16], "stone:#cfc8b8"], ["box", [0.26, 0.3, 0.56], [d + s * (half + 0.02), 0.15, -0.13], "stone:#aaa394"]));
      P.push(["box", [half * 2 + 0.36, 0.22, 0.52], [d, top + 0.06, -0.16], "stone:#cfc8b8"], ["box", [1.6, 0.1, 0.4], [d, 0.05, -0.16], W.dark], ["box", [1.9, 0.07, 0.7], [d, 0.035, 0.36], "stone:#c4bdad"]);
      P.push(["box", [1.6, 2.5, 0.05], [d, 1.25, -1.5], "glow:#f2bd74"], ["box", [1.6, 0.06, 1.3], [d, 0.01, -0.9], W.mid]);
      [-1, 1].forEach((s) => P.push(["box", [0.05, 2.5, 1.2], [d + s * 0.82, 1.25, -0.95], "glow:#b9793c"]));
      P.push(["box", [1.6, 0.05, 1.2], [d, 2.5, -0.95], "glow:#8e5a2c"]);
    });
    windows.forEach((x) => P.push.apply(P, bambooWindow(x)));
    // 屋簷下的木樑與吊筒
    P.push(["box", [len, 0.24, 0.2], [0, h - 0.12, 0.12], W.dark]);
    range(Math.floor(len / 0.62), (i) => P.push(["box", [0.1, 0.12, 0.95], [-len / 2 + 0.4 + i * 0.62, h + 0.02, 0.42], W.mid]));
    return P;
  }
  RK.define("leaf2", (o) => [["box", [0.745, 2.36, 0.07], [0.372, 1.3, 0], `lacquer:${o.c}`]].concat(
    [[0.86, 1.88], [0.86, 0.72]].map(([h, y]) => ["box", [0.5, h, 0.1], [0.36, y, 0], `lacquer:${o.c}`]),
    [[1.5, 1.42]].map(() => ["ring", [0.17, 0.17, 0.5], [0.62, 1.22, 0.07], "lacquer:#e0ab4e"])));
  RK.define("shade", (o) => {
    const c = o.lit ? "glow:#ff8f3a" : "plain:#8d4a3c";
    return [["ball", [0.5, 0.56, 0.5], [0, 0, 0], c], ["cyl", [0.28, 0.07, 0.28], [0, 0.27, 0], W.dark], ["cyl", [0.28, 0.07, 0.28], [0, -0.27, 0], W.dark], ["cyl", [0.02, 0.36, 0.02], [0, 0.46, 0], W.dark], ["cyl", [0.06, 0.28, 0.06], [0, -0.44, 0], "plain:#b8322a"]]
      .concat(range(8, (i) => ["box", [0.014, 0.5, 0.014], [Math.cos((i * PI) / 4) * 0.243, 0, Math.sin((i * PI) / 4) * 0.243], o.lit ? "plain:#a8431f" : W.dark]));
  });
  // 煉丹爐：三足、爐膛有火、葫蘆寶頂
  RK.define("furnace", () => {
    const b = "metal:#8a6f3c";
    const d = "metal:#5e5236";
    const P = [["cyl", [1.5, 0.16, 1.5], [0, 0.08, 0], "stone:#a59d8c"], ["cyl", [1.25, 0.14, 1.25], [0, 0.22, 0], "stone:#bab2a0"],
      ["ball", [1.16, 1.02, 1.16], [0, 1.18, 0], b], ["cyl", [1.2, 0.09, 1.2], [0, 1.18, 0], d], ["cyl", [0.9, 0.12, 0.9], [0, 1.68, 0], b], ["cyl", [1.02, 0.05, 1.02], [0, 1.75, 0], d],
      ["cyl", [0.7, 0.26, 0.7], [0, 1.88, 0], "glow:#ff9a3c"], ["cone", [1.24, 0.34, 1.24], [0, 2.16, 0], b], ["cyl", [1.26, 0.05, 1.26], [0, 2.0, 0], d],
      ["ball", [0.32, 0.32, 0.32], [0, 2.42, 0], b], ["ball", [0.2, 0.2, 0.2], [0, 2.63, 0], b], ["cone", [0.07, 0.16, 0.07], [0, 2.78, 0], "metal:#d8a042"],
      ["cyl", [0.5, 0.2, 0.5], [0, 1.08, 0.5], "glow:#ff7422", { r: [PI / 2, 0, 0] }], ["ring", [0.66, 0.66, 1.3], [0, 1.08, 0.56], d]];
    range(8, (i) => { const a = (i * PI) / 4 + PI / 8; P.push(["box", [0.07, 0.3, 0.07], [Math.cos(a) * 0.37, 1.88, Math.sin(a) * 0.37], d], ["ball", [0.07, 0.07, 0.07], [Math.cos(a) * 0.6, 1.18, Math.sin(a) * 0.6], "metal:#d8a042"], ["box", [0.16, 0.06, 0.1], [Math.cos(a) * 0.6, 2.03, Math.sin(a) * 0.6], d, { r: [0, -a, 0.5] }]); });
    range(3, (i) => { const a = i * 2.094 + PI / 2 + 1.047; P.push(["cyl", [0.17, 0.5, 0.17], [Math.cos(a) * 0.4, 0.52, Math.sin(a) * 0.4], b], ["ball", [0.24, 0.18, 0.24], [Math.cos(a) * 0.42, 0.34, Math.sin(a) * 0.42], d]); });
    range(3, (i) => P.push(["cone", [0.13, 0.3 + (i % 2) * 0.1, 0.05], [-0.12 + i * 0.12, 1.04 + (i % 2) * 0.05, 0.62], i % 2 ? "glow:#ffe08a" : "glow:#ffbd4a"]));
    [-1, 1].forEach((s) => P.push(["ring", [0.34, 0.42, 1], [s * 0.66, 1.42, 0], b, { r: [0, 0, s * -0.3] }]));
    return P;
  });
  // 銅鐘的木架（鐘身另外做，才能搖）
  RK.define("bronzeBell", () => {
    const P = [["box", [1.9, 0.12, 1.0], [0, 0.06, 0], "stone:#b3ab9b"], ["box", [1.9, 0.2, 0.2], [0, 2.52, 0], W.dark], ["box", [2.2, 0.07, 0.7], [0, 2.7, 0], "plain:#8a4431"], ["box", [2.0, 0.09, 0.4], [0, 2.77, 0], "plain:#a4553a"], ["box", [1.5, 0.1, 0.12], [0, 0.34, 0], W.mid]];
    [-1, 1].forEach((s) => P.push(["box", [0.17, 2.5, 0.17], [s * 0.78, 1.3, 0], "lacquer:#7d241c"], ["box", [0.1, 0.75, 0.1], [s * 0.78, 0.42, 0.3], W.mid, { r: [-0.6, 0, 0] }], ["box", [0.1, 0.75, 0.1], [s * 0.78, 0.42, -0.3], W.mid, { r: [0.6, 0, 0] }]));
    return P;
  });
  RK.define("bellBody", () => {
    const b = "metal:#7f7a48";
    const g = "metal:#a88f4c";
    const P = [["cyl", [0.76, 0.7, 0.76], [0, -0.66, 0], b], ["ball", [0.76, 0.5, 0.76], [0, -0.32, 0], b], ["cyl", [0.86, 0.14, 0.86], [0, -1.05, 0], b], ["cyl", [0.9, 0.06, 0.9], [0, -1.12, 0], g], ["cyl", [0.79, 0.04, 0.79], [0, -0.8, 0], g], ["cyl", [0.79, 0.04, 0.79], [0, -0.42, 0], g], ["ring", [0.24, 0.26, 1], [0, -0.05, 0], g], ["cyl", [0.18, 0.04, 0.18], [0, -0.92, 0.38], g, { r: [PI / 2, 0, 0] }]];
    range(12, (i) => { const a = (i * PI) / 6; P.push(["ball", [0.06, 0.06, 0.06], [Math.cos(a) * 0.385, -0.52, Math.sin(a) * 0.385], g], ["box", [0.025, 0.34, 0.02], [Math.cos(a + 0.26) * 0.38, -0.61, Math.sin(a + 0.26) * 0.38], g]); });
    return P;
  });
  // 阿豪老師的講桌：四面都有板子
  RK.define("counter", () => {
    const P = [["box", [1.95, 0.08, 0.95], [0, 0.96, 0], W.light], ["box", [1.8, 0.84, 0.05], [0, 0.5, 0.38], W.mid], ["box", [1.8, 0.84, 0.05], [0, 0.5, -0.38], W.mid], ["box", [0.05, 0.84, 0.76], [-0.88, 0.5, 0], W.mid], ["box", [0.05, 0.84, 0.76], [0.88, 0.5, 0], W.mid], ["box", [1.95, 0.1, 0.92], [0, 0.05, 0], W.dark]];
    [-1, 1].forEach((s) => P.push(["box", [0.1, 0.92, 0.1], [s * 0.9, 0.48, 0.4], W.dark], ["box", [0.1, 0.92, 0.1], [s * 0.9, 0.48, -0.4], W.dark]));
    [["#7d2f26", 0.09], ["#24486b", 0.08], ["#5d6b3c", 0.1]].reduce((y, [c, h], i) => { P.push(["box", [0.42 - i * 0.03, h - 0.02, 0.3], [-0.66, y + h / 2, 0.12], `plain:${c}`, { r: [0, 0.15 - i * 0.2, 0] }], ["box", [0.4 - i * 0.03, h - 0.045, 0.31], [-0.66, y + h / 2, 0.12], "plain:#eee3c8", { r: [0, 0.15 - i * 0.2, 0] }]); return y + h; }, 1.0);
    P.push(["cone", [0.24, 0.26, 0.24], [0.68, 1.13, 0.14], "glass:#dff2f6"], ["cone", [0.21, 0.13, 0.21], [0.68, 1.07, 0.14], "liquid:#3aa8c4"], ["cyl", [0.07, 0.12, 0.07], [0.68, 1.31, 0.14], "glass:#dff2f6"]);
    return P;
  });
  RK.define("planterPot", (o) => [["pot", [0.62, 0.5, 0.62], [0, 0.25, 0], `plain:${o.c || "#3e6f78"}`], ["cyl", [0.68, 0.07, 0.68], [0, 0.49, 0], `plain:${o.c || "#3e6f78"}`], ["cyl", [0.58, 0.04, 0.58], [0, 0.51, 0], "dirt"]]);

  /* ---------- 蓋出整座天井 ---------- */
  function build(w) {
    const theme = w.theme;
    const n = w.count;
    const spots = SPOTS[n] || SPOTS[6];
    const P = [];
    const box = (s, p, m, r) => P.push(["box", s, p, m, r ? { r } : undefined]);
    const add = (parts, m) => parts.forEach((p) => { const q = p.slice(); q[4] = p[4]; q[5] = m; P.push(q); });
    const put = (name, o, x, y, z, ry) => add(RK.def(name, o), new T.Matrix4().makeRotationY(ry || 0).scale(new T.Vector3().setScalar(o.k || 1)).setPosition(x, y, z));

    // 地面：外面泥地，天井鋪石板，中間紅磚走道
    box([70, 0.2, 60], [0, -0.13, 6], "dirt");
    box([10.4, 0.1, 14.6], [0, -0.05, 0.6], "stone:#d9d0be");
    box([2.2, 0.1, 9.6], [0, -0.042, 2.9], "brick:#cf8363");
    [-1, 1].forEach((s) => { box([0.16, 0.1, 9.6], [s * 1.18, -0.036, 2.9], "stone:#a9a293"); box([1.3, 0.1, 12.4], [s * 4.4, -0.03, 0.6], "brick:#c57c5e"); });
    box([10.4, 0.1, 1.5], [0, -0.03, -5.9], "brick:#c57c5e");
    box([2.6, 0.1, 9], [0, -0.04, 12.4], "stone:#d0c6b2");

    // 三面房子
    const us = (k) => spots.filter((s) => s[0] === k).map((s) => FACES[k].u(s[1]));
    ["L", "R"].forEach((k) => add(facade(12.8, 3.25, us(k), [FACES[k].u(-0.65), FACES[k].u(4.45)]), matrix(FACES[k])));
    add(facade(10.6, 3.95, us("B"), []), matrix(FACES.B));
    [-1, 1].forEach((s) => put("redRoof", { len: 13.4, run: 2.75, rise: 1.25 }, s * 6.75, 3.2, 0.7, PI / 2));
    put("redRoof", { len: 11.2, run: 2.6, rise: 1.55, tail: true }, 0, 3.95, -8.2, 0);
    [-1, 1].forEach((s) => box([0.3, 5.2, 3.2], [s * 5.4, 2.6, -8.2], "brick:#d58361"));

    // 廂房和正廳之間的轉角
    [-1, 1].forEach((s) => { box([0.5, 1.2, 1.0], [s * 5.2, 0.6, -6.25], "brick:#dd8c68"); box([0.44, 2.7, 1.0], [s * 5.2, 2.5, -6.25], "plain:#ece2cc"); });

    // 正廳中間：木格扇與大匾
    if (n < 7) {
      box([3.1, 2.75, 0.1], [0, 1.6, BACK + 0.02], W.dark);
      range(4, (i) => { const x = -1.08 + i * 0.72; box([0.64, 0.9, 0.08], [x, 0.78, BACK + 0.08], `lacquer:${theme.lacquer}`); box([0.62, 1.45, 0.03], [x, 2.06, BACK + 0.07], "glow:#e8b469"); range(4, (j) => box([0.035, 1.45, 0.05], [x - 0.225 + j * 0.15, 2.06, BACK + 0.1], W.red)); range(5, (j) => box([0.62, 0.035, 0.05], [x, 1.45 + j * 0.3, BACK + 0.1], W.red)); });
    }
    [-1.75, 1.75].forEach((x) => { P.push(["cyl", [0.3, 3.75, 0.3], [x, 1.95, BACK + 0.62], "lacquer:#8f2a20"], ["cyl", [0.46, 0.24, 0.46], [x, 0.14, BACK + 0.62], "stone:#b9b2a2"]); });
    box([3.4, 0.85, 0.12], [0, 3.42, BACK + 0.5], W.dark, [0.12, 0, 0]);

    // 門樓：紅磚牆、紅門、小屋頂
    [-1, 1].forEach((s) => {
      box([3.9, 3.0, 0.55], [s * 3.25, 1.5, FRONT], "brick:#d98966");
      box([3.95, 0.45, 0.65], [s * 3.25, 0.22, FRONT], "stone:#b3ab9b");
      box([4.0, 0.16, 0.8], [s * 3.3, 3.05, FRONT], "plain:#9c4a35");
      box([0.22, 3.1, 0.75], [s * 1.38, 1.55, FRONT], W.dark);
      box([8, 2.7, 0.5], [s * 9.2, 1.35, FRONT], "brick:#c97d5d");
      box([1.5, 1.5, 0.06], [s * 3.3, 1.75, FRONT + 0.3], "plain:#e4d8bf"); range(7, (i) => P.push(["cyl", [0.09, 1.2, 0.09], [s * 3.3 - 0.45 + i * 0.15, 1.75, FRONT + 0.34], "plain:#3f7d68"]));
    });
    box([3.0, 0.9, 0.6], [0, 3.45, FRONT], W.dark);
    put("redRoof", { len: 4.6, run: 1.1, rise: 0.65, tail: true }, 0, 3.9, FRONT, 0);

    // 天井中央與左右擺設
    put("counter", {}, 0, 0, -1.25, 0);
    put(theme.left, { k: BIG }, -1.55, 0, -4.35, 0.12);
    put(theme.right, { k: BIG }, 1.55, 0, -4.35, -0.12);
    const pots = [[-4.6, -5.6, 0.5], [4.6, -5.6, 0.5], [-4.4, 4.5, 0.75], [4.4, 4.5, 0.75], [-4.4, -0.65, 0.55], [4.4, -0.65, 0.55], [-2.3, 6.9, 0.7], [2.3, 6.9, 0.7]];
    pots.forEach(([x, z], i) => put("planterPot", { c: ["#3e6f78", "#8a5a3c", "#5d6b62"][i % 3] }, x, 0, z));

    w.static = RK.mesh(P);
    w.world.add(w.static);

    // 門樓的兩扇門（walk.js 的導覽會推開）
    w.doors = [-1, 1].map((s) => {
      const g = RK.mesh(RK.def("gateLeaf", { w: 1.268, h: 2.85, c: `lacquer:${theme.lacquer}` }));
      g.position.set(s * 1.27, 0, FRONT + 0.1);
      g.rotation.y = s > 0 ? PI : 0;
      g.userData.exit = true;
      w.world.add(g);
      return { g, base: g.rotation.y, dir: s };
    });
    [[-SIDE + 0.25, 0.6, 1.4, 14], [SIDE - 0.25, 0.6, 1.4, 14], [0, BACK + 0.3, 12, 1.5], [0, -1.25, 2.9, 1.9], [-1.55, -4.35, 2.1, 2.1], [1.55, -4.35, 2.3, 1.7]].forEach((a) => w._shade(w.world, a[0], a[1], a[2], a[3]));

    const board = (text, bg, sub) => (c, cw, h) => {
      c.fillStyle = bg; c.fillRect(0, 0, cw, h);
      c.strokeStyle = "#c99a45"; c.lineWidth = h * 0.035; c.strokeRect(h * 0.07, h * 0.07, cw - h * 0.14, h - h * 0.14);
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#e9cf94";
      c.font = `900 ${h * (sub ? 0.5 : 0.62)}px ${SERIF}`; c.fillText(text, cw / 2, h * (sub ? 0.4 : 0.52), cw * 0.88);
      if (sub) { c.font = `700 ${h * 0.2}px ${SERIF}`; c.fillText(sub, cw / 2, h * 0.78, cw * 0.88); }
    };
    w._sign(3.24, 0.72, 1024, board(theme.motto, theme.sign || "#2a1a12"), 0, 3.42, BACK + 0.575).rotation.x = 0.12;
    w._sign(2.7, 0.74, 768, board(theme.name, "#2a1a12", `探究實作屋・${theme.house}`), 0, 3.45, FRONT + 0.32);
    const out = w._sign(2.7, 0.74, 768, board("回到街區", "#2a1a12"), 0, 3.45, FRONT - 0.32, PI);
    out.userData.exit = true;
    w._sign(1.2, 0.42, 384, (c, cw, h) => { c.fillStyle = "#8f2a20"; c.fillRect(0, 0, cw, h); c.strokeStyle = "#e0b45c"; c.lineWidth = 8; c.strokeRect(10, 10, cw - 20, h - 20); c.fillStyle = "#f7e6bd"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${h * 0.56}px ${SERIF}`; c.fillText("阿豪老師", cw / 2, h * 0.53); }, 0, 0.6, -0.83);

    plants(w, pots);
    teacher(w);
    chapters(w, spots);
    ornaments(w);
    haze(w);
  }

  // 盆栽、牆外大樹：全部葉子共用一個 InstancedMesh
  function plants(w, pots) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const g = cv.getContext("2d");
    range(26, (i) => {
      g.save();
      g.translate(20 + Math.random() * 88, 20 + Math.random() * 88);
      g.rotate(Math.random() * 6.28);
      g.fillStyle = ["#4d6b2c", "#64843a", "#7c9a48", "#3c5a28"][i % 4];
      g.beginPath(); g.ellipse(0, 0, 17, 7, 0, 0, 7); g.fill();
      g.restore();
    });
    const map = new T.CanvasTexture(cv);
    map.colorSpace = T.SRGBColorSpace;
    const balls = pots.map(([x, z, r]) => [x, 0.55 + r * 0.55, z, r * 0.62, 34]);
    [[-9.5, 6.6, -11.5, 2.9], [-7.2, 7.4, -12.5, 2.4], [8.8, 6.9, -12, 3.0], [11, 5.8, -9.5, 2.3], [-11.2, 5.6, 3, 2.4], [11.4, 5.6, 4, 2.4]].forEach((b) => balls.push(b.concat(130)));
    const total = balls.reduce((a, b) => a + b[4], 0);
    const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map, alphaTest: 0.4, side: T.DoubleSide, roughness: 1 }), total);
    const m = new T.Object3D();
    const c = new T.Color();
    let at = 0;
    balls.forEach(([x, y, z, r, k]) => range(k, () => {
      const u = Math.random() * 2 - 1;
      const a = Math.random() * 6.28;
      const q = r * (0.55 + Math.random() * 0.45);
      const s = Math.sqrt(1 - u * u);
      m.position.set(x + Math.cos(a) * s * q, y + u * q * 0.8, z + Math.sin(a) * s * q);
      m.rotation.set(Math.random() * 3, Math.random() * 6, Math.random() * 3);
      m.scale.setScalar(r > 1.5 ? 1.25 : r * 0.72);
      m.updateMatrix();
      mesh.setMatrixAt(at, m.matrix);
      mesh.setColorAt(at, c.setScalar(0.6 + (u + 1) * 0.28));
      at += 1;
    }));
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    w.world.add(mesh);
  }

  function teacher(w) {
    const img = new T.TextureLoader().load(`${SH.MASCOT_BASE || "../assets/chars/"}${w.theme.pose || "point"}.webp`, (t) => {
      const h = 1.22;
      m.scale.set((h * t.image.width) / t.image.height, h, 1);
      m.visible = true;
    });
    img.colorSpace = T.SRGBColorSpace;
    img.anisotropy = 4;
    const m = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), new T.MeshBasicMaterial({ map: img, alphaTest: 0.5, toneMapped: false, color: 0xeee6da }));
    m.position.set(0, 0.92, -1.35);
    m.visible = false;
    const g = new T.Group();
    g.add(m);
    g.userData.teacher = true;
    w.world.add(g);
    w.teacher = { g, m };
  }

  /* ---------- 各章的門 ---------- */
  function chapters(w, spots) {
    const seen = litList();
    w.stations = w.room.stations.map((st, i) => {
      const [k, along] = spots[i];
      const f = FACES[k];
      const u = f.u(along);
      const g = new T.Group();
      g.applyMatrix4(matrix(f, u));
      const s = { i, st, face: k, g, ticks: [], dir: new T.Vector3(Math.sin(f.ry), 0, Math.cos(f.ry)) };
      s.x = g.position.x; s.z = g.position.z;
      g.userData.station = s;
      s.leaves = [-1, 1].map((d) => {
        const leaf = RK.mesh(RK.def("leaf2", { c: st.color }));
        leaf.position.set(d * 0.75, 0, -0.2);
        if (d > 0) { leaf.scale.x = -1; leaf.children.forEach((q) => { q.material = mirrored(q.material); }); }
        g.add(leaf);
        return { leaf, d };
      });
      // 門匾和門聯畫在同一張：省下很多次繪圖
      const face = w._sign(2.6, 3.0, 640, (c, cw, h) => {
        const px = cw / 2.6;
        c.fillStyle = "#2a1a12"; c.fillRect(0.3 * px, 0, 2.0 * px, 0.5 * px);
        c.strokeStyle = "#c99a45"; c.lineWidth = 5; c.strokeRect(0.34 * px, 0.04 * px, 1.92 * px, 0.42 * px);
        c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#f0d79c";
        c.font = `900 ${0.27 * px}px ${SERIF}`; c.fillText(st.title, cw / 2, 0.26 * px, 1.8 * px);
        st.couplet.forEach((t, j) => {
          const x = j ? 0.02 * px : 2.32 * px; // 上聯在右邊
          c.fillStyle = "#a5281e"; c.fillRect(x, 0.86 * px, 0.26 * px, 1.55 * px);
          c.fillStyle = "#f6e2ae"; c.font = `900 ${0.19 * px}px ${SERIF}`;
          t.split("").forEach((ch, q) => c.fillText(ch, x + 0.13 * px, (1.06 + q * (1.2 / Math.max(1, t.length - 1))) * px));
        });
      }, 0, 1.49, 0.13);
      face.material.alphaTest = 0.5; face.material.transparent = false;
      g.add(face);
      // 廂房的門是側面，從天井中間看不到匾額，所以加一塊伸出來的招牌
      if (k !== "B") {
        const near1 = k === "L" ? -1 : 1; // 靠門樓那一側
        const hang = new T.Group();
        hang.position.set(near1 * 1.72, 2.12, 0.62);
        hang.rotation.y = near1 * (PI / 2);
        hang.add(RK.mesh([["box", [0.62, 1.3, 0.07], [0, 0, 0], W.dark], ["box", [0.95, 0.07, 0.07], [0, 0.78, 0], W.dark], ["cyl", [0.02, 0.16, 0.02], [-0.22, 0.7, 0], "metal:#8a7a4a"], ["cyl", [0.02, 0.16, 0.02], [0.22, 0.7, 0], "metal:#8a7a4a"]]));
        const sg = w._sign(0.56, 1.24, 256, (c, cw, h) => {
          c.fillStyle = "#33211a"; c.fillRect(0, 0, cw, h); c.strokeStyle = "#c99a45"; c.lineWidth = 7; c.strokeRect(9, 9, cw - 18, h - 18);
          c.fillStyle = "#d8a042"; c.beginPath(); c.arc(cw / 2, 62, 40, 0, 7); c.fill();
          c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#2a1a12"; c.font = `900 56px ${SERIF}`; c.fillText(String(i + 1), cw / 2, 66);
          const words = st.title.replace("、", "");
          const rows = words.length > 5 ? [words.slice(0, Math.ceil(words.length / 2)), words.slice(Math.ceil(words.length / 2))] : [words];
          const longest = Math.max(...rows.map((r) => r.length));
          const size = Math.min(rows.length > 1 ? 86 : 100, (h - 130) / longest - 4);
          c.fillStyle = "#f4dfa8"; c.font = `900 ${size}px ${SERIF}`;
          rows.forEach((r, q) => r.split("").forEach((ch, j) => c.fillText(ch, rows.length > 1 ? cw * (q ? 0.29 : 0.71) : cw / 2, 122 + ((h - 140) * (j + 0.5)) / longest)));
        }, 0, 0, 0.042);
        const back = new T.Mesh(sg.geometry, sg.material);
        back.position.z = -0.042; back.rotation.y = PI;
        hang.add(sg, back);
        g.add(hang);
      }
      s.done = w.cleared.has(st.expId);
      lamps(s, s.done && seen.includes(st.key));
      if (s.done && !s.lit) (w.toLight = w.toLight || []).push(s);
      w.world.add(g);
      w._shade(w.world, s.x + s.dir.x * 0.4, s.z + s.dir.z * 0.4, 2, 1.4);
      return s;
    });
    w.breaks = [["jar", -3.95, -4.75, { c: "#6b4630" }], ["barrel", 3.95, -4.75], ["jar", -4.2, 5.5, { c: "#9a7a52" }], ["barrel", 4.2, 5.5], ["stool", -1.5, -0.35], ["stool", 1.5, -0.35]].map(([name, x, z, o]) => {
      const g = RK.mesh(RK.def(name, o));
      g.position.set(x, 0, z);
      g.rotation.y = x * 3 + z;
      const b = { g };
      g.userData.breakable = b;
      g.add(w._shade(g, 0, 0, 1.1, 1.1));
      w.world.add(g);
      return b;
    });
  }
  // 左右對稱的門板用鏡像做，材質要翻面
  const flips = {};
  function mirrored(mat) {
    if (!flips[mat.uuid]) { flips[mat.uuid] = mat.clone(); flips[mat.uuid].side = T.DoubleSide; }
    return flips[mat.uuid];
  }

  let haloMat;
  function halo() {
    if (haloMat) return haloMat;
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const g = cv.getContext("2d");
    const r = g.createRadialGradient(64, 64, 6, 64, 64, 64);
    r.addColorStop(0, "rgba(255,190,96,.85)"); r.addColorStop(0.35, "rgba(255,140,50,.32)"); r.addColorStop(1, "rgba(255,110,20,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    haloMat = new T.SpriteMaterial({ map: new T.CanvasTexture(cv), blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
    return haloMat;
  }
  /** 門口的兩盞燈籠：通關才亮 */
  function lamps(s, lit) {
    if (s.lamp) { s.lamp.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); s.g.remove(s.lamp); }
    const parts = [];
    [-1.18, 1.18].forEach((x) => RK.def("shade", { lit }).forEach((p) => { const q = p.slice(); q[4] = p[4]; q[5] = new T.Matrix4().makeTranslation(x, 2.68, 0.52); parts.push(q); }));
    s.lamp = RK.mesh(parts);
    s.halos = [];
    if (lit) [-1.18, 1.18].forEach((x) => {
      const h = new T.Sprite(halo());
      h.position.set(x, 2.68, 0.56);
      h.scale.setScalar(1.9);
      s.lamp.add(h);
      s.halos.push(h);
    });
    s.lit = lit;
    s.g.add(s.lamp);
  }
  function litList(add) {
    try {
      const list = JSON.parse(global.localStorage.getItem(LIT) || "[]");
      if (add && !list.includes(add)) global.localStorage.setItem(LIT, JSON.stringify(list.concat(add)));
      return list;
    } catch (_) { return []; }
  }

  function ornaments(w) {
    w.bell = null;
    if (w.theme.right === "bronzeBell") {
      const g = RK.mesh(RK.def("bellBody"));
      const hold = new T.Group();
      hold.position.set(1.55, 2.44 * BIG, -4.35);
      hold.scale.setScalar(BIG);
      hold.rotation.y = -0.12;
      hold.add(g);
      hold.userData.bell = true;
      w.world.add(hold);
      w.bell = { g, t: 99 };
    }
  }
  // 爐頂的煙和爐口的火光
  function haze(w) {
    w.smoke = [];
    if (w.theme.left !== "furnace") return;
    const cv = document.createElement("canvas");
    cv.width = cv.height = 64;
    const g = cv.getContext("2d");
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    r.addColorStop(0, "rgba(240,236,228,.5)"); r.addColorStop(1, "rgba(240,236,228,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const map = new T.CanvasTexture(cv);
    w.smoke = range(5, (i) => {
      const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }));
      s.userData.k = i / 5;
      w.world.add(s);
      return s;
    });
    const fire = new T.Sprite(halo());
    fire.position.set(-1.49, 0.93, -3.7);
    w.world.add(fire);
    w.fire = fire;
  }

  /* ---------- 走動 ---------- */
  const landing = { x: 0, z: 5.7 };
  // 直線會撞到講桌或擺設時，從旁邊繞過去
  function route(a, b) {
    const hit = (p, q) => range(21, (i) => i / 20).some((t) => {
      const x = p.x + (q.x - p.x) * t;
      const z = p.z + (q.z - p.z) * t;
      return (Math.abs(x) < 1.35 && Math.abs(z + 1.25) < 0.95) || (Math.abs(x) < 2.62 && Math.abs(z + 4.35) < 0.87);
    });
    if (!hit(a, b)) return null;
    const mids = [[0, 0.5], [0, -2.75], [-1.9, 0.2], [1.9, 0.2], [-2.6, -2.6], [2.6, -2.6]].map(([x, z]) => new T.Vector3(x, EYE, z));
    const ok = mids.filter((m) => !hit(a, m) && !hit(m, b)).sort((p, q) => p.distanceTo(a) + p.distanceTo(b) - q.distanceTo(a) - q.distanceTo(b));
    return ok[0] || null;
  }
  function go(w, i, enter) {
    if (w.tour) w.skipTour();
    if (w.entering) return;
    const s = w.stations[(i + w.count) % w.count];
    if (w.at === s.i && !w.glide) { if (enter) open(w, s); return; }
    w.at = s.i;
    const tall = w.w / w.h < 1;
    const back = s.face === "B" ? 3 : 3.7;
    const to = new T.Vector3(s.x + s.dir.x * back, EYE, s.z + s.dir.z * back);
    const via = route(w.pos, to);
    const d = via ? via.distanceTo(w.pos) + via.distanceTo(to) : to.distanceTo(w.pos);
    w.glide = { t: 0, d: clamp(d / 3.4, 0.7, 3), a: w.pos.clone(), b: to, via, y0: w.yaw, y1: w.yaw + near(Math.atan2(s.dir.x, s.dir.z) - w.yaw), p0: w.pitch, p1: tall ? 0.02 : 0.06, enter };
    w.hooks.onCaption(s.st.label, s.st.sublabel, s);
  }
  /** 推開門走進去 */
  function open(w, s) {
    if (w.entering) return;
    w.glide = null;
    w.entering = { s, t: 0, a: w.pos.clone(), b: new T.Vector3(s.x - s.dir.x * 0.1, EYE, s.z - s.dir.z * 0.1) };
  }
  function tap(w, o, point) {
    let g = o;
    const u = () => g.userData;
    while (g && !u().station && !u().breakable && !u().teacher && !u().bell && !u().exit) g = g.parent;
    if (!g) return false;
    if (u().station) go(w, u().station.i, true);
    else if (u().exit) w.hooks.onExit();
    else if (u().bell) ring(w);
    else if (u().teacher) greet(w);
    else if (w.freeBreak) w.smash(u().breakable);
    else w.hooks.onSay("六章都通關後，就可以打碎它".replace("六", "零一二三四五六七"[w.count]));
    return true;
  }
  /** 阿豪老師：告訴你下一章去哪裡 */
  function greet(w) {
    const next = w.stations.find((s) => !s.done);
    w.at = -1;
    if (!next) { w.hooks.onCaption("阿豪老師", "全部通關了，燈籠都亮了！院子裡的陶甕和木桶可以打碎看看。", null); return; }
    w.hooks.onCaption("阿豪老師", `${w.theme.hello}先去「${next.st.label}」好嗎？`, { guide: next.i });
  }
  function ring(w) {
    if (!w.bell) return;
    w.bell.t = 0;
    w.hooks.onSay("噹～鐘在振動，所以有聲音");
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      const ac = (w.ac = w.ac || new AC());
      ac.resume();
      [[196, 0.16, 3.2], [392, 0.09, 2.2], [470, 0.06, 1.6], [588, 0.05, 1.2], [1010, 0.025, 0.6]].forEach(([f, v, d]) => {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(v, ac.currentTime + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d);
        o.connect(g).connect(ac.destination);
        o.start(); o.stop(ac.currentTime + d);
      });
    } catch (_) { /* 沒有聲音也沒關係 */ }
  }

  /* ---------- 開場與每一格 ---------- */
  function tour(w) {
    const t = w.tour.t;
    const cues = [[0, `探究實作屋・${w.theme.house}`, "推開紅門，走進合院"], [3.6, w.theme.name, w.theme.intro]];
    cues.forEach((c, i) => { if (t >= c[0] && w.tour.cue < i) { w.tour.cue = i; w.hooks.onCaption(c[1], c[2], null); } });
    const o = ease(clamp((t - 0.9) / 1.9, 0, 1));
    if (t > 0.8 && t < 3) w._shadow();
    w.doors.forEach((d) => { d.g.rotation.y = d.base + d.dir * -o * 1.5; });
    const k = clamp(t / 7, 0, 1);
    w.pos.set(0, EYE + Math.sin(t * 3.4) * 0.012, 14 + (landing.z - 14) * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2));
    w.yaw = 0;
    w.pitch = 0.12 * (1 - ease(clamp(k * 1.6, 0, 1)));
    if (t > 7.2) w.skipTour();
  }
  function land(w) {
    w.pos.set(landing.x, EYE, landing.z);
    w.yaw = 0;
    w.pitch = 0;
    w.doors.forEach((d) => { d.g.rotation.y = d.base; }); // 門在身後關上
    w.hooks.onCaption(w.theme.name, "點一扇門走進去，拖曳轉頭看四周", null);
    if (w.toLight) { w.lighting = { t: 0, list: w.toLight }; w.toLight = null; go(w, w.lighting.list[0].i); }
  }
  function step(w, dt) {
    const e = w.entering;
    if (e) {
      e.t += dt;
      const k = ease(clamp((e.t - 0.35) / 1.0, 0, 1));
      const o = ease(clamp(e.t / 0.8, 0, 1));
      e.s.leaves.forEach((l) => { l.leaf.rotation.y = l.d * o * 1.45; });
      w._shadow();
      w.pos.lerpVectors(e.a, e.b, k);
      if (e.t > 0.75 && !e.veil) { e.veil = true; w.hooks.onVeil(); }
      if (e.t > 1.4 && !e.done) { e.done = true; w.hooks.onEnter(e.s.st); }
    }
    const L = w.lighting;
    if (L && !w.glide) {
      L.t += dt;
      if (L.t > 0.7) {
        const s = L.list.shift();
        lamps(s, true);
        litList(s.st.key);
        w._shadow();
        [-1.18, 1.18].forEach((x) => w.fx.sparkle(s.g.localToWorld(new T.Vector3(x, 2.7, 0.55)), 16));
        w.hooks.onSay(`${s.st.label}通關，門口的燈籠亮了！`);
        L.t = -2.2;
        if (L.list.length) go(w, L.list[0].i); else w.lighting = null;
      }
    }
    w.stations.forEach((s) => s.halos.forEach((h, i) => h.scale.setScalar(1.85 + Math.sin(w.time * 2.6 + s.i * 1.7 + i) * 0.13)));
    w.teacher.g.children[0].rotation.y = Math.atan2(w.pos.x - 0, w.pos.z + 1.35);
    w.teacher.m.scale.y = 1.22 * (1 + Math.sin(w.time * 1.8) * 0.006);
    if (w.bell && w.bell.t < 5) { w.bell.t += dt; w.bell.g.rotation.x = Math.sin(w.bell.t * 4.2) * 0.13 * Math.exp(-w.bell.t * 0.75); w._shadow(); }
    w.smoke.forEach((s) => {
      const k = (s.userData.k + w.time * 0.13) % 1;
      s.position.set(-1.55 + Math.sin(k * 5 + s.userData.k * 9) * 0.14 * k, 2.4 + k * 2.1, -4.35 + k * 0.2);
      s.scale.setScalar(0.35 + k * 1.15);
      s.material.opacity = Math.sin(Math.min(1, k * 1.05) * PI) * 0.6;
    });
    if (w.fire) w.fire.scale.setScalar(1.05 + Math.sin(w.time * 11) * 0.08 + Math.sin(w.time * 7.3) * 0.07);
  }
  function fence(p) { p.x = clamp(p.x, -3.7, 3.7); p.z = clamp(p.z, -5, 6.4); return p; }
  /** 自由走動時不要穿過講桌和擺設 */
  function blocked(p) { return (Math.abs(p.x) < 1.2 && Math.abs(p.z + 1.25) < 0.8) || (Math.abs(p.x) < 2.6 && Math.abs(p.z + 4.35) < 0.85); }

  SH.Court = { build, go, tap, greet, tour, land, step, fence, blocked, route };
})(window);
