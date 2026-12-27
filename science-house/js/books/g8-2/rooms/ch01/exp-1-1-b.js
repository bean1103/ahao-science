/** exp-1-1-b.js｜1-1 硫酸銅和氯化亞鈷的變色（講義 P.3–4）｜加熱去水、加水變回來、吸熱放熱分類 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const BLUE = "#2f7df0";
  const HEAT = {
    items: [
      { name: "小蘇打粉加熱分解", g: "in", why: "要一直加熱才會分解，是吸熱。" },
      { name: "白色硫酸銅加水", g: "out", why: "變藍的時候溫度會上升，是放熱。" },
      { name: "蠟燭燃燒", g: "out", why: "燃燒會放出光和熱。" },
      { name: "藍色硫酸銅加熱變白", g: "in", why: "要吸收熱，才能把水趕走。" },
      { name: "植物的光合作用", g: "in", why: "植物要吸收太陽的光能。" },
      { name: "電解水", g: "in", why: "要一直供應電能，水才會分解。" },
      { name: "鹽酸加氫氧化鈉", g: "out", why: "酸鹼中和會放熱。" },
      { name: "呼吸作用", g: "out", why: "分解養分，放出能量給身體用。" },
    ],
    groups: [["in", "吸熱（吸收能量）"], ["out", "放熱（放出能量）"]],
  };
  define({
    show: true,
    id: "g8-2-exp-1-1-b",
    code: "CH1 · 1-1B",
    title: "探究實作｜硫酸銅與氯化亞鈷的變色",
    subtitle: "對應講義 P.3–4｜把水趕走會變色，加水又變回來",
    state: () => ({ fire: false, dry: 0, temp: 25, white: false, back: false, paper: "none", seen: {} }),
    watch: ["fire", "water", "paper"],
    steps: [
      {
        name: "硫酸銅變色",
        ask: "藍色硫酸銅加熱後，會變成什麼顏色？",
        guess: { opts: ["更藍", "白色", "黑色"], right: 1, why: "藍色硫酸銅晶體裡含有水，加熱把水趕走就變成白色。加水又變回藍色。" },
        say: (s) => (s.back ? "加水變回<b>藍色</b>，溫度還上升了，這是<b>放熱</b>" : s.white ? "變成<b>白色粉末</b>了！錶玻璃上有水珠。現在滴水看看" : s.fire ? "水變成水蒸氣，在<b>錶玻璃</b>上凝結成水珠" : "點<b>酒精燈</b>加熱"),
        svg: (s) => {
          const col = K.mix(BLUE, "#f4f7fa", s.dry);
          let g = A.defs + A.table(404) + A.stand(200, 272, 210, 404) + A.burner(200, 350, s.fire, s.t);
          g += K.dish(200, 224, 180) + K.pile(200, 236, 130, col, 26, 9);
          if (!s.white) g += D.path("M 100 176 Q 200 216 300 176", C.line, 6) + Array.from({ length: Math.round(s.dry * 7) }, (_, i) => K.drop(140 + i * 20, 206 + (i % 2) * 4, "#8fdcff", 0.75)).join("") + A.text(200, 152, "錶玻璃", { size: 24, fill: C.soft });
          if (s.fire) g += A.steam(200, 212, s.t);
          g += `<g data-act="fire">${A.hit(140, 290, 120, 112)}</g>`;
          g += A.thermo(420, 120, 220, s.temp, 100) + A.text(420, 392, `${Math.round(s.temp)}℃`, { size: 27 });
          if (s.white && !s.back) g += A.item(s, "water", [400, 60], [50, 120], (x, y) => K.dropper(x, y + 54)) + A.text(462, 66, "水", { size: 27 });
          return g + A.tag(110, 40, s.back ? "藍色，含水" : s.white ? "白色，不含水" : s.dry > 0.1 ? "正在變色" : "藍色，含水", s.white && !s.back ? "orange" : "teal", { size: 26 });
        },
        anim: (s) => s.fire || (s.back && s.temp < 60),
        hand: (s) => (s.white ? [400, 100, -150, 40] : [200, 356, 0, -12]),
        drags: { water: A.drop("water", [400, 60], [90, 60, 230, 230], (s) => { s.back = true; s.dry = 0; }) },
        tasks: (s) => [["加熱到完全變白", s.white], ["加水，看顏色和溫度", s.back]],
        panel: (s) => H.row(H.btn(s.fire ? "加熱中" : "點火加熱", "fire", null, { kind: "orange", disabled: s.fire || s.white }), H.btn("滴水", "water", null, { disabled: !s.white || s.back })),
      },
      {
        name: "氯化亞鈷試紙",
        ask: "怎麼用試紙檢查「有沒有水」？",
        guess: { opts: ["乾的藍色，遇水變粉紅", "乾的粉紅，遇水變藍色"], right: 0, why: "藍色的氯化亞鈷試紙遇到水會變粉紅色，烘乾又變回藍色，可以重複使用。" },
        say: (s) => (s.paper === "none" ? "點<b>滴管</b>或<b>吹風機</b>，看試紙的顏色" : s.paper === "wet" ? "有水，變成<b>粉紅色</b>" : "水被趕走，又變成<b>藍色</b>"),
        svg: (s) => {
          const wet = s.paper === "wet";
          const col = wet ? "#f58fb0" : "#4d86d8";
          let g = A.defs + D.rect(190, 90, 140, 220, col, { r: 10, s: "#fff", sw: 5 }) + A.text(260, 210, wet ? "粉紅色" : "藍色", { size: 32 }) + A.text(260, 352, "氯化亞鈷試紙", { size: 26, fill: C.soft });
          g += `<g data-act="paper" data-v="wet">${A.hit(20, 90, 140, 260)}${K.dropper(90, 240)}${wet ? K.drop(150, 200, "#6fcbff", 1.3) : ""}${A.tag(90, 300, "滴水", wet ? "orange" : null, { size: 27 })}</g>`;
          g += `<g data-act="paper" data-v="dry">${A.hit(360, 90, 150, 260)}${D.path("M 366 150 L 440 134 Q 484 136 484 170 Q 484 204 440 206 L 366 190 Z", C.ink, 4, { fill: "#d8604a" })}${D.rect(436, 200, 30, 62, "#8c3526", { r: 8, s: C.ink, sw: 3 })}${s.paper === "dry" ? [0, 1, 2].map((i) => D.path(`M 356 ${152 + i * 18} q -10 -8 -20 0`, C.orange, 4)).join("") : ""}${A.tag(434, 300, "吹乾", s.paper === "dry" ? "orange" : null, { size: 27 })}</g>`;
          return g;
        },
        hand: () => [90, 306, 0, -12],
        tasks: (s) => [["滴水看顏色", Boolean(s.seen.wet)], ["吹乾看顏色", Boolean(s.seen.dry)]],
        panel: (s) => H.row(H.btn("滴水", "paper", "wet", { active: s.paper === "wet" }), H.btn("吹乾", "paper", "dry", { active: s.paper === "dry" })),
      },
      A.sortStep("heat", HEAT, { name: "吸熱還是放熱", ask: "這個變化是吸熱，還是放熱？", done: "需要一直供應能量的是<b>吸熱</b>，會變熱的是<b>放熱</b>" }),
    ],
    sorters: { heat: HEAT },
    tick(s, dt) {
      if (s.fire) {
        s.dry = Math.min(1, s.dry + dt / 4);
        s.temp = Math.min(95, s.temp + dt * 17);
        if (s.dry >= 1) { s.fire = false; s.white = true; s.temp = 25; return true; }
      } else if (s.back) s.temp = Math.min(60, s.temp + dt * 22);
      return false;
    },
    acts: {
      fire(s) { if (!s.white) s.fire = true; },
      water(s) { if (s.white) { s.back = true; s.dry = 0; } },
      paper(s, v) { s.paper = v; s.seen[v] = true; },
    },
    quiz: [
      { q: "藍色硫酸銅晶體加熱後變成白色，是因為？", opts: ["失去了水", "和氧氣燃燒", "變成碳"], a: 0, why: "水被趕走，就變成白色的無水硫酸銅。", hint: "錶玻璃上出現了什麼？", at: 0 },
      { q: "白色硫酸銅加水時，溫度會？", opts: ["下降", "不變", "上升"], a: 2, why: "這是放熱反應，所以溫度上升。", hint: "看步驟 1 的溫度計。", at: 0 },
      { q: "想檢查一滴無色液體裡有沒有水，可以用？", opts: ["澄清石灰水", "藍色氯化亞鈷試紙", "點火的線香"], a: 1, why: "變成粉紅色，就表示有水。", hint: "哪一種試紙遇水會變色？", at: 1 },
      { q: "下列哪一個是吸熱反應？", opts: ["木材燃燒", "酸鹼中和", "電解水"], a: 2, why: "電解水要持續供應電能。", hint: "哪一個要一直供應能量才會進行？" },
    ],
    win: "有水沒水，看顏色就知道；吸熱放熱，看能量往哪裡去。",
  });
})(window);
