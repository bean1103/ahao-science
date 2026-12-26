/**
 * exp-5-5-a.js｜5-5 探究實作 1、4：熱傳導與熱輻射（講義 P.24、P.28）｜看圖動手版
 * 兩根棒子插進熱水，拖額溫槍量 → 黑布和白布靠近火焰，看誰升溫多
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const rod = (k, t) => 25 + (k === "metal" ? 33 : 3) * (1 - Math.exp(-t * 0.9));
  const cloth = (k, t) => 25 + (k === "black" ? 6 : 2.4) * t;
  const ROD = { metal: ["金屬棒", 190], glass: ["玻璃棒", 330] };
  const GUN = [448, 250];
  const RODS = [260, 126];
  const dip = (s) => { if (!s.a) s.aOn = true; };
  const gun = (s, k) => { if (s.a >= 3) s.gun[k] = true; };

  define({
    show: true,
    id: "g8-1-exp-5-5-a",
    code: "CH5 · 5-5A",
    title: "探究實作｜熱傳導與熱輻射",
    subtitle: "對應講義 P.24、P.28｜金屬棒和玻璃棒、黑布和白布，誰升溫比較快？",
    state: () => ({ a: 0, aOn: false, gun: {}, b: 0, bOn: false }),
    watch: ["a", "gun", "b"],
    steps: [
      {
        name: "熱傳導",
        ask: "泡進熱水，哪根棒子會變燙？",
        guess: { opts: ["金屬棒", "玻璃棒", "一樣燙"], right: 0, why: "熱沿著棒子從高溫傳到低溫，叫熱傳導。金屬比玻璃容易導熱。" },
        say: (s) => (s.gun.metal && s.gun.glass ? "同樣泡 3 分鐘，<b>金屬棒</b>燙多了" : s.aOn ? `等一等，<b>${s.a.toFixed(1)} 分鐘</b>` : s.a >= 3 ? "把<b>額溫槍</b>拖到棒子旁邊量" : "把<b>兩根棒子</b>拖進熱水"),
        svg: (s) => {
          const inn = s.aOn || s.a > 0;
          const v = (rod("metal", s.a) - 25) / 33;
          const hot = `rgb(${Math.round(179 + 76 * v)},${Math.round(196 - 90 * v)},${Math.round(205 - 150 * v)})`;
          const pair = (x, y) => D.rect(x - 84, y - 120, 28, 240, hot, { r: 9, s: C.ink, sw: 3.5 }) + D.rect(x + 56, y - 120, 28, 240, "#cdeffb", { r: 9, s: C.ink, sw: 3.5, extra: 'opacity=".85"' }) + D.rect(x + 61, y - 110, 6, 220, "#fff", { r: 3 });
          let g = A.defs + A.table(414);
          if (inn) g += pair(260, 254);
          g += A.water(110, 300, 280, 410, "rgba(255,130,92,.72)");
          if (s.aOn) g += [0, 1, 2, 3, 4].map((i) => D.circle(190, 350 - ((s.t * 90 + i * 42) % 210), 6, "#ffe07a", { s: C.ink, sw: 1.5 })).join("") + A.tag(260, 60, `${s.a.toFixed(1)} 分`, "orange", { size: 30 });
          g += A.glass(110, 300, 246, 410) + A.text(260, 396, "熱水 80℃", { size: 25, fill: C.ink });
          if (!inn) g += A.item(s, "rods", RODS, [180, 230], (x, y) => pair(x, y - 6));
          Object.keys(ROD).forEach((k, i) => { const [n, x] = ROD[k]; const lx = i ? 432 : 88; g += A.text(lx, inn ? 206 : 60, n, { size: 26 }); if (s.gun[k]) g += D.line(lx + (i ? -50 : 50), 160, x + (i ? 18 : -18), 160, C.orange, 4, 'stroke-dasharray="7 6"') + A.tag(lx, 160, `${rod(k, s.a).toFixed(0)}℃`, i ? null : "orange", { size: 30 }); });
          if (s.a >= 3 && !(s.gun.metal && s.gun.glass)) g += A.item(s, "gun", GUN, [92, 70], (x, y) => D.rect(x - 42, y - 30, 74, 34, "#fff", { r: 9, s: C.ink, sw: 4 }) + D.path(`M ${x + 4} ${y + 4} L ${x + 30} ${y + 4} L ${x + 38} ${y + 34} L ${x + 12} ${y + 34} Z`, C.ink, 4, { fill: "#fff" }) + D.rect(x - 50, y - 24, 12, 22, C.orange, { r: 3, s: C.ink, sw: 3 }));
          return g;
        },
        anim: (s) => s.aOn,
        hand: () => [204, 160, 0, 130],
        drags: { rods: A.drop("rods", RODS, [100, 180, 320, 260], dip), gun: A.drop("gun", GUN, [[60, 20, 200, 270], [261, 20, 170, 270]], (s, i) => gun(s, i ? "glass" : "metal")) },
        tasks: (s) => [["等 3 分鐘", s.a >= 3], ["量兩根棒子的溫度", Boolean(s.gun.metal && s.gun.glass)]],
        panel: (s) => (s.a < 3 ? H.btn(s.aOn ? "等待中…" : "插進熱水", "a", null, { kind: "orange", disabled: s.aOn }) : H.row(H.btn("量金屬棒", "gun", "metal", { active: Boolean(s.gun.metal) }), H.btn("量玻璃棒", "gun", "glass", { active: Boolean(s.gun.glass) }))),
      },
      {
        name: "熱輻射",
        ask: "靠近火焰，哪塊布升溫比較多？",
        guess: { opts: ["黑布", "白布", "一樣多"], right: 0, why: "深色比較容易吸收輻射熱。熱輻射不需要介質，太陽的熱就是這樣傳來的。" },
        say: (s) => (s.b >= 3 ? `黑布升到 <b>${cloth("black", 3).toFixed(0)}℃</b>，白布只有 ${cloth("white", 3).toFixed(0)}℃` : s.bOn ? "盯著兩支<b>溫度計</b>，誰升得快？" : "點一下<b>酒精燈</b>，點火觀察 3 分鐘"),
        svg: (s) => {
          let g = A.defs + A.table(414);
          if (s.bOn) g += [0, 1, 2].map((i) => { const p = (s.t * 0.6 + i / 3) % 1; const r = 46 + p * 90; return D.path(`M ${D.n1(260 - r)} 250 q -14 34 0 68 M ${D.n1(260 + r)} 250 q 14 34 0 68`, C.orange, 6, { extra: `opacity="${D.n1(1 - p)}"` }); }).join("");
          [["black", 90, "#22262a", "黑布"], ["white", 430, "#f7f5ee", "白布"]].forEach(([k, x, c, n]) => {
            const v = cloth(k, s.b);
            g += D.rect(x - 11, 90, 22, 240, "#f7fcff", { r: 11, s: C.ink, sw: 3 }) + D.rect(x - 5, 330 - (v - 15) * 7, 10, (v - 15) * 7, "#f0452f", { r: 3 }) + D.rect(x - 36, 268, 72, 108, c, { r: 20, s: k === "black" ? "#8aa3b0" : C.ink, sw: 4 }) + A.text(x, 332, n, { size: 26, fill: k === "black" ? "#fff" : C.ink }) + A.tag(x, 52, `${v.toFixed(0)}℃`, k === "black" ? "orange" : null, { size: 34 });
          });
          return g + `<g data-act="b">${A.hit(190, 250, 140, 160)}${A.burner(260, 356, s.bOn || s.b >= 3, s.t)}</g>` + A.tag(260, 160, `${s.b.toFixed(1)} 分`, null, { size: 28 });
        },
        anim: (s) => s.bOn,
        hand: () => [264, 386, 0, -12],
        tasks: (s) => [["觀察 3 分鐘", s.b >= 3]],
        panel: (s) => H.btn(s.bOn ? "觀察中…" : s.b >= 3 ? "已經 3 分鐘" : "點火觀察", "b", null, { kind: "orange", disabled: s.bOn || s.b >= 3 }),
      },
    ],
    tick(s, dt) {
      if (s.aOn) { s.a += dt * 0.8; if (s.a >= 3) { s.a = 3; s.aOn = false; return true; } }
      if (s.bOn) { s.b += dt * 0.8; if (s.b >= 3) { s.b = 3; s.bOn = false; return true; } }
      return false;
    },
    acts: { a: dip, gun, b(s) { if (!s.b) s.bOn = true; } },
    quiz: [
      { q: "鍋子用金屬做、握把用塑膠或木頭做，是因為？", opts: ["金屬導熱快，非金屬導熱慢", "金屬比較輕", "塑膠比較漂亮"], a: 0, why: "鍋身要快速傳熱，握把要避免燙手。", hint: "步驟 1 哪一根棒子比較燙？" },
      { q: "冬天同一個房間裡，金屬摸起來比木頭冰，兩者的溫度？", opts: ["金屬比較低", "木頭比較低", "相同"], a: 2, why: "溫度一樣，只是金屬導熱快，很快帶走手的熱。", hint: "放在同一個房間很久，會不會達到熱平衡？" },
      { q: "夏天想要涼快一點，適合穿哪種顏色的衣服？", opts: ["深色", "淺色"], a: 1, why: "淺色比較不容易吸收輻射熱。", hint: "黑布和白布，誰升溫比較慢？" },
      { q: "太陽的熱傳到地球，靠的是？", opts: ["傳導", "對流", "輻射"], a: 2, why: "太空幾乎是真空，只有輻射不需要介質。", hint: "太陽和地球之間有空氣嗎？" },
    ],
    win: "羽絨衣保暖，是因為裡面的空氣不容易導熱。",
  });
})(window);
