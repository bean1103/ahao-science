/**
 * exp-3-2.js｜3-2 探究實作：溫度對唾液分解澱粉的影響（講義 P.63–64）｜看圖動手版
 * 四個夾鏈袋放糯米紙 → 泡溫水或冰水 20 分鐘 → 加本氏液煮沸看顏色
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  // 名稱、裡面的液體、泡什麼水、最後顏色、顏色名稱
  const BG = [["A", ["煮沸過", "的酵素"], "溫水", "#2e86de", "藍"], ["B", ["正常", "的酵素"], "溫水", "#ee6b2f", "橘紅"], ["C", ["正常", "的酵素"], "冰水", "#4fae55", "綠"], ["D", ["清水", "沒酵素"], "溫水", "#2e86de", "藍"]];
  const X = [68, 196, 324, 452];
  const PAPER = [260, 398];
  const BEN = [120, 396];
  const n = (s) => Object.keys(s.pa).length;
  const mix = (a, b, k) => { const v = (h, j) => parseInt(h.slice(1 + j * 2, 3 + j * 2), 16); return `rgb(${[0, 1, 2].map((j) => Math.round(v(a, j) + (v(b, j) - v(a, j)) * k)).join(",")})`; };
  /** 夾鏈袋：上緣 y */
  const bag = (i, y, o) => {
    const x = X[i];
    return D.rect(x - 54, y, 108, 158, "rgba(255,255,255,.12)", { r: 10, s: "#e9f1f5", sw: 4 }) + D.rect(x - 50, y + 64, 100, 90, o.fill, { r: 8 }) + D.rect(x - 54, y, 108, 16, C.teal, { r: 6 }) + A.text(x, y + 50, BG[i][0], { size: 34 }) + (o.paper ? `<g opacity="${o.op === undefined ? 1 : o.op}">${D.rect(x - 24, y + 84, 48, 40, "#fff", { r: 3, s: "#c9b48a", sw: 2 })}</g>` : "");
  };
  const wash = (i) => (i === 2 ? "rgba(120,205,245,.42)" : "rgba(255,154,120,.42)");

  define({
    show: true,
    id: "g7-1-exp-3-2",
    code: "CH3 · 3-2",
    title: "探究實作｜溫度對酵素的影響",
    subtitle: "對應講義 P.63–64｜哪一袋的澱粉會被分解成糖？",
    state: () => ({ pa: {}, min: 0, full: false, ben: false, heat: 0, on: false }),
    watch: ["ben", "fire"],
    steps: [
      {
        name: "放糯米紙",
        ask: "哪一袋，會分解出最多糖？",
        guess: { opts: ["A 煮沸過的酵素", "B 正常酵素泡溫水", "C 正常酵素泡冰水", "D 清水"], right: 1, why: "唾液裡的酵素在溫水中工作得最好，把糯米紙的澱粉分解成糖。" },
        say: (s) => (n(s) === 4 ? "四袋都放好了。糯米紙的成分是<b>澱粉</b>" : "把<b>糯米紙</b>拖進四個袋子"),
        svg: (s) => {
          let g = A.defs;
          BG.forEach((b, i) => { g += bag(i, 40, { fill: "rgba(190,225,240,.5)", paper: s.pa[i] }) + `<g data-act="pa" data-v="${i}">${A.hit(X[i] - 58, 34, 116, 170)}</g>` + b[1].map((t, k) => A.text(X[i], 244 + k * 32, t, { size: 26, fill: i === 0 ? C.orange : i === 3 ? "#8fdcff" : C.teal })).join(""); });
          return g + (n(s) < 4 ? A.item(s, "paper", PAPER, [76, 58], (x, y) => D.rect(x - 32, y - 26, 64, 52, "#fff", { r: 4, s: "#c9b48a", sw: 3 })) + A.text(260, 336, "糯米紙", { size: 25 }) : A.tag(260, 372, "都放好了", "teal", { size: 28 }));
        },
        hand: () => [264, 412, -190, -240],
        drags: { paper: A.drop("paper", PAPER, X.map((x) => [x - 64, 20, 128, 260]), (s, i) => { s.pa[i] = true; }) },
        tasks: (s) => [[`四袋都放糯米紙（${n(s)}/4）`, n(s) === 4]],
        panel: (s) => H.row(...[0, 1].map((i) => H.btn(`${BG[i][0]} 袋`, "pa", i, { active: Boolean(s.pa[i]) }))) + H.row(...[2, 3].map((i) => H.btn(`${BG[i][0]} 袋`, "pa", i, { active: Boolean(s.pa[i]) }))),
      },
      {
        name: "泡 20 分鐘",
        ask: "泡溫水和冰水，看得出不同嗎？",
        guess: { opts: ["馬上看得出來", "看不出糖，要再檢驗"], right: 1, why: "糖溶在水裡看不見，要用本氏液檢驗才知道。" },
        say: (s) => (s.full ? "時間到。糖<b>看不見</b>，下一步來檢驗" : `拖<b>時鐘</b>，現在泡了 ${s.min} 分鐘`),
        svg: (s) => {
          const p = s.min / 20;
          let g = A.defs;
          BG.forEach((b, i) => { g += bag(i, 60, { fill: "rgba(190,225,240,.5)", paper: true, op: 1 - p * [0, 0.85, 0.28, 0][i] }) + D.rect(X[i] - 62, 126, 124, 128, wash(i), { r: 10 }) + A.text(X[i], 294, b[2], { size: 28, fill: i === 2 ? "#8fdcff" : C.orange }) + A.text(X[i], 38, b[1].join("").replace("的酵素", "").replace("沒酵素", ""), { size: 25, fill: C.soft }); if (i === 2) g += [[-34, 140], [4, 134], [34, 146]].map(([a, y]) => D.rect(X[i] + a - 12, y, 24, 20, "#eaf8ff", { r: 4, s: "#8fdcff", sw: 2, extra: 'opacity=".9"' })).join(""); });
          const kx = 60 + p * 400;
          return g + D.line(60, 376, 460, 376, "rgba(255,255,255,.3)", 12) + D.line(60, 376, kx, 376, C.orange, 12) + `<g data-drag="time">${A.hit(kx - 44, 332, 88, 88)}${D.circle(kx, 376, 30, C.paper, { s: C.orange, sw: 6 })}${D.line(kx, 376, kx, 358, C.ink, 5)}${D.line(kx, 376, kx + 13, 376, C.ink, 5)}</g>` + (s.min < 18 ? A.text(494, 384, "20", { size: 25, fill: C.soft }) : "");
        },
        hand: () => [64, 388, 180, 0],
        drags: { time: { move(s, x) { s.min = Math.max(0, Math.min(20, Math.round((x - 60) / 20))); if (s.min >= 20) s.full = true; } } },
        tasks: (s) => [["泡滿 20 分鐘", s.full]],
        panel: (s) => H.slider(s, "min", "浸泡時間", 0, 20, 1, " 分"),
      },
      {
        name: "檢驗糖",
        ask: "加本氏液煮沸，誰會變色？",
        guess: { opts: ["四袋都會", "B 最明顯，C 一點點", "只有 D"], right: 1, why: "B 的糖最多，C 太冷所以只有一點。A 的酵素被煮壞了，D 沒有酵素，都沒有糖。" },
        say: (s) => (s.heat >= 1 ? "<b>B 最多糖</b>，C 一點點，A 和 D 沒有" : s.on ? "煮沸中，顏色<b>慢慢變了</b>" : s.ben ? "都是藍色。點<b>酒精燈</b>煮沸 2 分鐘" : "把<b>本氏液</b>拖到袋子上"),
        svg: (s) => {
          let g = A.defs;
          BG.forEach((b, i) => { g += bag(i, 58, { fill: s.ben ? mix("#2e86de", b[3], s.heat) : "rgba(190,225,240,.5)", paper: false }) + A.text(X[i], 36, `${b[1][0]}`, { size: 25, fill: C.soft }) + A.text(X[i], 256, b[2], { size: 25, fill: i === 2 ? "#8fdcff" : C.orange }); if (s.heat >= 1) g += A.text(X[i], 180, b[4], { size: 32 }); });
          if (s.on) g += A.bubbles(20, 480, 130, 214, s.t, 14);
          if (s.ben) g += `<g data-act="fire">${A.hit(190, 290, 140, 140)}${A.burner(260, 366, s.on, s.t)}</g>` + (s.heat < 1 && !s.on ? A.text(340, 404, "← 點我煮沸", { size: 25, a: "start", fill: C.orange }) : "");
          else g += A.item(s, "ben", BEN, [128, 78], (x, y) => A.jar(x, y, "本氏液", "#2e86de"));
          return g;
        },
        anim: (s) => s.on,
        hand: (s) => (s.ben ? [264, 404, 0, -10] : [126, 416, 60, -190]),
        drags: { ben: A.drop("ben", BEN, [0, 30, 520, 270], (s) => { s.ben = true; }) },
        tasks: (s) => [["加本氏液", s.ben], ["煮沸到變色", s.heat >= 1]],
        panel: (s) => H.row(H.btn("加本氏液", "ben", null, { kind: s.ben ? "" : "orange", disabled: s.ben }), H.btn(s.on ? "煮沸中…" : "煮沸", "fire", null, { kind: s.ben && s.heat < 1 ? "orange" : "", disabled: !s.ben || s.on || s.heat >= 1 })),
      },
    ],
    onInput(s) { if (s.min >= 20) s.full = true; },
    tick(s, dt) { s.heat = Math.min(1, s.heat + dt / 4); if (s.heat >= 1) { s.on = false; return true; } return false; },
    acts: { pa(s, i) { s.pa[i] = true; }, ben(s) { s.ben = true; }, fire(s) { if (s.ben && s.heat < 1) s.on = true; } },
    quiz: [
      { q: "B 和 D 兩袋，只有哪裡不同？", opts: ["有沒有酵素", "溫水或冰水"], a: 0, why: "B 有澱粉酶，D 只有清水，都泡溫水。", hint: "看袋子上面的字和下面的水。" },
      { q: "A 和 B 兩袋，只有哪裡不同？", opts: ["有沒有放糯米紙", "酵素有沒有先煮沸過"], a: 1, why: "A 的酵素煮沸過就失去作用，所以沒有糖。", hint: "兩袋都有糯米紙，也都泡溫水。" },
      { q: "B 和 C 兩袋，只有哪裡不同？", opts: ["泡的水溫", "本氏液的多少"], a: 0, why: "B 泡溫水，C 泡冰水，C 的糖少很多。", hint: "看袋子下面寫的字。" },
      { q: "酵素的作用會受溫度影響嗎？", opts: ["會，要在適合的溫度", "不會，幾度都一樣"], a: 0, why: "太冷作用變慢，100℃ 會讓酵素失去作用。", hint: "比較 A、B、C 三袋的顏色。" },
    ],
    win: "飯嚼久了會變甜，就是口水裡的酵素在工作。",
  });
})(window);
