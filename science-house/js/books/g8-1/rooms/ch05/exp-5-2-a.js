/**
 * exp-5-2-a.js｜5-2 探究實作：影響物質溫度上升的因素（講義 P.7–9，課本實驗 5-1）｜看圖動手版
 * 兩杯並排、同時加熱：水 100 g 對 200 g → 水對甘油 → 拖時間線讀圖
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  // 100 g 水每分鐘吸熱 1000 卡（依講義 P.9 數據）；甘油比熱約 0.58
  const M = {
    w1: { n: "水 100 g", m: 100, c: 1, lv: 62, col: C.teal },
    w2: { n: "水 200 g", m: 200, c: 1, lv: 124, col: "#6db8ff" },
    gl: { n: "甘油 100 g", m: 100, c: 0.58, lv: 50, col: C.orange },
  };
  const rate = (k) => 1000 / (M[k].m * M[k].c);
  const T = (k, t) => 20 + rate(k) * t;
  const MAX = 4;

  function cup(s, key, k, cx) {
    const min = s[key];
    const on = s.on === key;
    const w = 150;
    const x = cx - w / 2;
    const bot = 286;
    const m = M[k];
    const temp = T(k, min);
    let g = A.tag(cx, 32, m.n, k === "w1" ? "teal" : "orange", { size: 25 });
    g += D.path(`M ${cx - 92} 292 L ${cx + 92} 292`, "#8aa3b0", 7) + D.path(`M ${cx - 78} 295 L ${cx - 88} 402 M ${cx + 78} 295 L ${cx + 88} 402`, "#8aa3b0", 7);
    g += `<g data-act="fire" data-v="${key}">${A.hit(cx - 60, 298, 120, 106)}${A.burner(cx, 352, on, s.t)}</g>`; // 點酒精燈就點火
    g += A.water(x, w, bot - m.lv, bot, k === "gl" ? "gly" : "water");
    // 溫度計：0~100℃
    const tx = cx + 34;
    const h = 176;
    const len = 8 + (h - 14) * (temp / 100);
    g += D.rect(tx - 9, 88, 18, h, "#f7fcff", { r: 9, s: C.ink, sw: 2.5 }) + D.rect(tx - 4, 88 + h - len, 8, len + 6, "#f0452f", { r: 3 }) + D.circle(tx, 88 + h + 4, 13, "#f0452f", { s: C.ink, sw: 2.5 });
    if (on) g += [0, 1, 2, 3].map((i) => { const p = (s.t * 0.9 + i * 0.27) % 1; return D.circle(x + 26 + i * 24, bot - 8 - p * (m.lv - 14), 3 + p * 3, "none", { s: "#fff", sw: 2, extra: `opacity="${D.n1(0.9 - p * 0.6)}"` }); }).join("");
    g += A.glass(x, w, 116, bot);
    return g + A.text(cx - 26, 96, `${temp.toFixed(0)}℃`, { size: 36 });
  }
  /** 兩杯並排的一個步驟；key 是這一輪的狀態名稱 */
  function race(key, a, b, o) {
    return Object.assign({
      svg: (s) => A.defs + cup(s, key, a, 136) + cup(s, key, b, 384) + A.table(404) + D.line(260, 70, 260, 300, "rgba(255,255,255,.16)", 2, 'stroke-dasharray="4 8"') + A.tag(260, 330, `${s[key].toFixed(1)} 分`, null, { size: 25, w: 96 }),
      hand: () => [136, 372, 0, -14],
      anim: (s) => s.on === key,
      tasks: (s) => [["兩杯一起加熱 4 分鐘", Boolean(s.done[key])]],
      panel: (s) => H.btn(s.on === key ? "加熱中…" : s.done[key] ? "再看一次" : "🔥 同時點火", "fire", key, { kind: "orange", disabled: s.on === key }),
    }, o);
  }

  // 關係圖座標
  const GX = 62;
  const GW = 330;
  const GY = 40;
  const GH = 330;
  const X = (t) => GX + (t / MAX) * GW;
  const Yt = (v) => GY + GH - (v / 100) * GH;
  const goal = (s) => (!s.hit.w1 ? "w1" : "w2");
  function readChart(s) {
    if (s.look === 2) s.hit.w1 = true;
    if (s.look === 4 && s.hit.w1) s.hit.w2 = true;
  }

  define({
    show: true,
    watch: ["fire"],
    id: "g8-1-exp-5-2-a",
    code: "CH5 · 5-2A",
    title: "探究實作｜影響溫度上升的因素",
    subtitle: "對應講義 P.7–9（課本實驗 5-1）｜同樣的火，水多水少、水和甘油誰熱得快？",
    state: () => ({ on: "", amt: 0, kind: 0, done: {}, look: 1, hit: {} }),
    steps: [
      race("amt", "w1", "w2", {
        name: "比水量",
        ask: "同樣的火，哪一杯先熱？",
        guess: { opts: ["水少的先熱", "水多的先熱", "一樣快"], right: 0, why: "水少的升高 40℃，水多的只升高 20℃。水變 2 倍，升溫就剩一半。", say: "只有<b>水量</b>不一樣，火力都相同" },
        say: (s) => (s.on ? "盯著兩支<b>溫度計</b>，誰跑得快？" : s.done.amt ? "同樣加熱 4 分鐘，水多的只到 <b>40℃</b>" : "只有<b>水量</b>不一樣，火力都相同"),
      }),
      race("kind", "w1", "gl", {
        name: "比種類",
        ask: "一樣重，水和甘油誰先熱？",
        guess: { opts: ["水先熱", "甘油先熱", "一樣快"], right: 1, why: "吸收的熱量一樣多，甘油卻升溫比較多。不同物質，升溫的難易不同。", say: "這次只有<b>種類</b>不一樣" },
        say: (s) => (s.on ? "盯著兩支<b>溫度計</b>，誰跑得快？" : s.done.kind ? "一樣是 100 g，甘油到了 <b>89℃</b>" : "這次只有<b>種類</b>不一樣"),
      }),
      {
        name: "讀關係圖",
        ask: "要熱到 40℃，各要幾分鐘？",
        say: (s) => (s.hit.w2 ? "水變 2 倍，加熱時間也要 <b>2 倍</b>" : goal(s) === "w1" ? "拖時間線，找出水 <b>100 g</b> 剛好 40℃" : "100 g 要 2 分鐘。再找水 <b>200 g</b> 剛好 40℃"),
        svg: (s) => {
          let g = A.defs + D.rect(GX, GY, GW, GH, "rgba(255,255,255,.05)", { r: 0 });
          [0, 20, 40, 60, 80, 100].forEach((v) => { g += D.line(GX, Yt(v), GX + GW, Yt(v), "rgba(255,255,255,.14)", 1.5) + A.text(GX - 9, Yt(v) + 6, v, { a: "end", size: 21, fill: v === 40 ? C.orange : C.soft }); });
          [0, 1, 2, 3, 4].forEach((v) => { g += D.line(X(v), GY, X(v), GY + GH, "rgba(255,255,255,.14)", 1.5) + A.text(X(v), GY + GH + 24, v, { size: 21, fill: C.soft }); });
          g += D.line(GX, Yt(40), GX + GW, Yt(40), C.orange, 2.5, 'stroke-dasharray="8 7"');
          g += A.text(GX - 34, 26, "溫度 (℃)", { a: "start", size: 21, fill: C.soft }) + A.text(GX + GW + 44, GY + GH + 28, "時間(分)", { a: "start", size: 21, fill: C.soft });
          Object.keys(M).forEach((k) => { const dim = k === "gl" ? 0.45 : 1; g += `<g opacity="${dim}">${D.line(X(0), Yt(20), X(4), Yt(T(k, 4)), M[k].col, 5)}${A.text(GX + GW + 16, Yt(T(k, 4)) + 6, M[k].n, { a: "start", size: 22, fill: M[k].col })}</g>`; });
          const lx = X(s.look);
          g += D.line(lx, GY - 6, lx, GY + GH, "#fff", 3);
          ["w1", "w2"].forEach((k) => { const on = k === goal(s); g += D.circle(lx, Yt(T(k, s.look)), on ? 10 : 7, M[k].col, { s: "#fff", sw: 3 }); if (on) g += A.tag(lx + (s.look > 2.4 ? -46 : 46), Yt(T(k, s.look)) - 26, `${T(k, s.look).toFixed(0)}℃`, T(k, s.look) === 40 ? "orange" : null, { size: 24 }); });
          return g + `<g data-drag="time">${A.hit(lx - 34, GY - 20, 68, GH + 70)}${A.tag(lx, GY + GH + 22, `${s.look} 分`, "teal", { size: 24 })}</g>`;
        },
        hand: (s) => [X(s.look), GY + GH + 24, 82, 0],
        drags: { time: { move(s, x) { s.look = Math.max(0, Math.min(MAX, Math.round(((x - GX) / GW) * MAX * 2) / 2)); }, end: readChart } },
        sub: () => H.card("加熱 4 分鐘", "起始都是 20℃（模擬值）", H.table(["", "升高", "吸收熱量"], Object.keys(M).map((k) => [M[k].n, `${(rate(k) * 4).toFixed(0)}℃`, "4000 卡"]))),
        tasks: (s) => [["找出水 100 g 到 40℃ 的時間", Boolean(s.hit.w1)], ["找出水 200 g 到 40℃ 的時間", Boolean(s.hit.w2)]],
        panel: (s) => H.slider(s, "look", "加熱時間", 0, 4, 0.5, " 分鐘"),
      },
    ],
    onInput(s) { readChart(s); },
    onStep(s) { if (s.on) { s[s.on] = 0; s.on = ""; } },
    tick(s, dt) {
      if (!s.on) return false;
      s[s.on] = Math.min(MAX, s[s.on] + dt * 0.8); // 4 分鐘縮成 5 秒
      if (s[s.on] < MAX) return false;
      s.done[s.on] = true;
      s.on = "";
      return true;
    },
    acts: { fire(s, key) { if (s.on) return; s[key] = 0; s.on = key; } },
    quiz: [
      { q: "同一杯水，加熱時間越久，上升的溫度？", opts: ["越多，兩者成正比", "越少，兩者成反比", "固定不變"], a: 0, why: "每多 1 分鐘，100 g 水多上升 10℃。", hint: "看關係圖，每過 1 分鐘，線升高的度數一樣嗎？" },
      { q: "要讓 100 g 和 200 g 的水都上升 20℃，哪一杯加熱比較久？", opts: ["100 g", "200 g", "一樣久"], a: 1, why: "上升溫度相同時，加熱時間和水量成正比。", hint: "看圖：到達 40℃ 分別花了幾分鐘？" },
      { at: 1, q: "鴛鴦鍋兩邊一樣多，油湯通常比清湯先熱，是因為？", opts: ["油比較重", "不同物質吸收同樣的熱，上升的溫度不同", "火只加熱油"], a: 1, why: "就像甘油比水容易升溫。", hint: "比較 100 g 水和 100 g 甘油。" },
      { q: "50 g 的水從 20℃ 加熱到 60℃，吸收多少熱量？", opts: ["200 卡", "2000 卡", "3000 卡"], a: 1, why: "H = 50 × 1 × (60 − 20) = 2000 卡。", hint: "熱量 = 水量 × 溫度變化。" },
    ],
    win: "1 g 的水上升 1℃，需要 1 卡的熱量。",
  });
})(window);
