/**
 * exp-4-1.js｜4-1 探究實作：植物莖的觀察（講義 P.90–91）｜看圖動手版
 * 竹筷吹泡泡 → 花椰菜莖插兩種墨水 → 分辨維管束排成一圈或散開
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const cfg = {
    groups: [["ring", "排成一圈"], ["scat", "到處散開"]],
    items: [
      { name: "玉米筍", g: "scat", why: "玉米筍的維管束是散開的" },
      { name: "櫛瓜", g: "ring", why: "櫛瓜的維管束排成一圈" },
      { name: "茭白筍", g: "scat", why: "茭白筍的維管束是散開的" },
      { name: "白花椰", g: "ring", why: "白花椰的維管束排成一圈" },
      { name: "薑", g: "scat", why: "薑的維管束是散開的" },
    ],
  };
  const STICK = [200, 86];
  const FLOW = [260, 120];
  const stick = (x, y) => D.rect(x - 110, y - 13, 220, 26, "#e2c07c", { r: 5, s: C.ink, sw: 4 }) + [-5, 0, 5].map((d) => D.line(x - 104, y + d, x + 104, y + d, "#b98f45", 2)).join("");
  /** 縱切一半的花椰菜，p 是墨水上升 0~1 */
  const cauli = (x, y, p) => {
    const m = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * p)).join(",")})`;
    const [r, b] = [m([250, 246, 228], [240, 120, 120]), m([250, 246, 228], [112, 158, 238])];
    let g = D.path(`M ${x - 6} ${y - 10} L ${x - 6} ${y + 60} L ${x - 96} ${y + 190} L ${x - 122} ${y + 176} L ${x - 42} ${y + 50} L ${x - 42} ${y - 10} Z`, C.ink, 4, { fill: "#cfe3a4" }) + D.path(`M ${x + 6} ${y - 10} L ${x + 6} ${y + 60} L ${x + 96} ${y + 190} L ${x + 122} ${y + 176} L ${x + 42} ${y + 50} L ${x + 42} ${y - 10} Z`, C.ink, 4, { fill: "#cfe3a4" });
    if (p > 0) g += [[-1, "#e23b3b"], [1, "#2e6fe0"]].map(([d, c]) => [0, 12].map((o) => D.path(`M ${x + d * (106 - o)} ${y + 180} L ${x + d * (30 - o)} ${y + 54} L ${x + d * (30 - o)} ${y - 6}`, c, 5, { extra: `stroke-dasharray="230" stroke-dashoffset="${D.n1(230 * (1 - Math.min(1, p * 1.6)))}"` })).join("")).join("");
    return g + [[-74, -36, 34], [-38, -66, 36], [-30, -26, 34]].map(([a, c, q]) => D.circle(x + a, y + c, q, r, { s: C.ink, sw: 3 })).join("") + [[74, -36, 34], [38, -66, 36], [30, -26, 34]].map(([a, c, q]) => D.circle(x + a, y + c, q, b, { s: C.ink, sw: 3 })).join("");
  };

  define({
    show: true,
    id: "g7-1-exp-4-1",
    code: "CH4 · 4-1",
    title: "探究實作｜植物莖的觀察",
    subtitle: "對應講義 P.90–91｜莖裡面藏著很多細管子",
    sorters: { vas: cfg },
    state: () => ({ dip: false, blow: 0, on: false, ink: false, up: 0 }),
    watch: ["dip", "blow", "ink"],
    steps: [
      {
        name: "竹筷吹泡泡",
        ask: "實心的竹筷，吹得出泡泡嗎？",
        guess: { opts: ["不行，它是實心的", "可以，吹出很多小泡泡"], right: 1, why: "竹子的莖裡面有很多細管子，空氣會從細管子跑出來。" },
        say: (s) => (s.blow >= 1 ? "很多<b>小泡泡</b>，裡面有很多<b>細管子</b>" : s.on ? "用力吹……" : s.dip ? "點<b>嘴巴</b>，對著筷子吹氣" : "把<b>竹筷</b>拖去沾肥皂水"),
        svg: (s) => {
          let g = A.defs + A.table(410);
          if (!s.dip) return g + A.water(330, 160, 330, 406) + A.glass(330, 160, 286, 406) + A.text(410, 268, "肥皂水", { size: 27, fill: C.teal }) + A.item(s, "stick", STICK, [230, 50], stick) + A.text(200, 40, "竹筷", { size: 27 });
          g += `<g data-act="blow">${A.hit(6, 110, 170, 200)}${D.circle(66, 210, 78, "#f6c9a0", { s: C.ink, sw: 4 })}${D.circle(84, 188, 9, C.ink)}${s.on ? D.circle(126, 232, 17, "#f0a27c", { s: C.ink, sw: 3 }) : ""}${D.path("M 118 224 Q 146 218 146 232 Q 146 246 118 240 Z", C.ink, 4, { fill: "#e8614f" })}</g>` + stick(256, 232);
          const n = Math.round((s.on || s.blow >= 1 ? Math.max(0.15, s.blow) : 0) * 34);
          for (let i = 0; i < n; i += 1) { const a = D.rnd(i, 1) * 2.6 - 1.3; const r = 18 + D.rnd(i, 2) * 116; g += D.circle(372 + Math.cos(a) * r, 232 + Math.sin(a) * r * 0.9, 7 + D.rnd(i, 3) * 9, "rgba(190,232,255,.35)", { s: "#fff", sw: 2.5 }); }
          return g + (s.blow >= 1 ? A.tag(260, 370, "竹筷不是實心的", "teal", { size: 28 }) : "");
        },
        anim: (s) => s.on,
        hand: (s) => (s.dip ? [130, 262, 0, -10] : [210, 104, 180, 180]),
        drags: { stick: A.drop("stick", STICK, [250, 200, 270, 230], (s) => { s.dip = true; }) },
        tasks: (s) => [["沾肥皂水", s.dip], ["吹出泡泡", s.blow >= 1]],
        panel: (s) => H.row(H.btn("沾肥皂水", "dip", null, { kind: s.dip ? "" : "orange", disabled: s.dip }), H.btn("吹氣", "blow", null, { kind: s.dip && !s.blow ? "orange" : "", disabled: !s.dip || s.on || s.blow >= 1 })),
      },
      {
        name: "兩色墨水",
        ask: "一根莖插兩種顏色，花會怎樣？",
        guess: { opts: ["混成紫色", "一半紅、一半藍", "不會變色"], right: 1, why: "每條細管子各走各的，墨水不會混在一起。" },
        say: (s) => (s.up >= 1 ? "一半紅、一半藍，細管子<b>各自獨立</b>" : s.ink ? "墨水沿著細管子<b>往上走</b>" : "把<b>花椰菜</b>拖到兩杯墨水裡"),
        svg: (s) => {
          let g = A.defs + A.table(410) + A.water(96, 116, 336, 406, "rgba(226,59,59,.85)") + A.water(308, 116, 336, 406, "rgba(46,111,224,.85)");
          if (s.ink) g += cauli(260, 188, s.up);
          g += A.glass(96, 116, 306, 406) + A.glass(308, 116, 306, 406) + A.text(48, 392, "紅", { size: 30, fill: "#ff8f8f" }) + A.text(470, 392, "藍", { size: 30, fill: "#8fbcff" });
          return s.ink ? g : g + A.item(s, "cauli", FLOW, [270, 236], (x, y) => `<g transform="translate(${D.n1(x)} ${D.n1(y)}) scale(.8)">${cauli(0, -40, 0)}</g>`, false);
        },
        anim: (s) => s.ink && s.up < 1,
        hand: () => [264, 150, 0, 90],
        drags: { cauli: A.drop("cauli", FLOW, [120, 150, 280, 280], (s) => { s.ink = true; }) },
        tasks: (s) => [["插進兩種墨水，看顏色往上走", s.up >= 1]],
        panel: (s) => H.btn("插進兩杯墨水", "ink", null, { kind: s.ink ? "" : "orange", disabled: s.ink }),
      },
      A.sortStep("vas", cfg, { name: "切開分類", ask: "切開的莖，管子怎麼排？", first: "拖到<b>一圈</b>或<b>散開</b>的箱子", done: "單子葉植物<b>散開</b>，雙子葉植物排成<b>一圈</b>" }),
    ],
    tick(s, dt) {
      if (s.on) { s.blow = Math.min(1, s.blow + dt / 2); if (s.blow >= 1) { s.on = false; return true; } }
      if (s.ink && s.up < 1) { s.up = Math.min(1, s.up + dt / 3.5); return s.up >= 1; }
      return false;
    },
    acts: { dip(s) { s.dip = true; }, blow(s) { if (s.dip && !s.blow) s.on = true; }, ink(s) { s.ink = true; } },
    quiz: [
      { q: "竹筷吹得出泡泡，表示莖裡面有什麼？", opts: ["一個大空洞", "很多細細的管子", "肥皂"], a: 1, why: "這些細管子就在維管束裡。", hint: "泡泡是很多小的，還是一個大的？", at: 0 },
      { q: "花椰菜一半紅、一半藍，表示細管子是？", opts: ["互相混在一起", "平行，而且各自獨立"], a: 1, why: "如果會混在一起，就會變成紫色。", hint: "中間有沒有變成紫色？", at: 1 },
      { q: "哪一組的維管束是散開的？", opts: ["玉米筍、茭白筍、薑", "櫛瓜、白花椰"], a: 0, why: "它們是單子葉植物，維管束散生。", hint: "回步驟 3 看右邊的箱子。", at: 2 },
    ],
    win: "下次用竹筷吃飯，記得它裡面全是細管子。",
  });
})(window);
