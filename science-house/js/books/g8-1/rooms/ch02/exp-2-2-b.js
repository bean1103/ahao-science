/**
 * exp-2-2-b.js｜2-2 探究實作三：影響溶解度的因素（講義 P.55–56）｜看圖動手版
 * 把汽水放進冰水和熱水 → 加硝酸鉀、拖溫度計，看能溶多少（數據依講義 P.56 表一）
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const S = [13.3, 22.0, 31.6, 45.6, 63.9, 85.2, 110.0];
  const sol = (t) => { const i = Math.min(5, Math.floor(t / 10)); return S[i] + (S[i + 1] - S[i]) * ((t - i * 10) / 10); };
  const solid = (s) => Math.max(0, s.add - sol(s.temp));
  const SODA = { cold: ["冰水 5℃", 136, 3], hot: ["熱水 60℃", 384, 22] };
  const can = (x, y) => A.water(x - 38, 76, y - 34, y + 60, "#c9822e") + A.glass(x - 38, 76, y - 66, y + 60);
  const TY = (t) => 318 - (t / 60) * 210; // 溫度計刻度
  const SPOON = [78, 400];
  const addK = (s) => { s.add = Math.min(100, s.add + 10); check(s); };
  function check(s) {
    const left = solid(s) > 0.05;
    if (s.temp === 20 && left) s.sat = true;
    if (s.sat && s.temp > 20 && s.add >= 40 && !left) s.hot = true;
    if (s.hot && left) s.cool = true;
  }

  define({
    show: true,
    id: "g8-1-exp-2-2-b",
    code: "CH2 · 2-2B",
    title: "探究實作｜影響溶解度的因素",
    subtitle: "對應講義 P.55–56｜汽水冰的熱的哪杯泡泡多？硝酸鉀加熱會溶更多嗎？",
    state: () => ({ dip: {}, temp: 20, add: 0, sat: false, hot: false, cool: false }),
    watch: ["dip", "add"],
    steps: [
      {
        name: "汽水冒泡",
        ask: "冰的和熱的，哪杯汽水泡泡多？",
        guess: { opts: ["冰水裡的", "熱水裡的", "一樣多"], right: 1, why: "溫度越高，氣體越不容易溶在水裡，二氧化碳就跑出來了。" },
        say: (s) => (s.dip.cold && s.dip.hot ? "<b>熱水</b>裡的汽水，泡泡多很多" : "把兩杯<b>汽水</b>分別拖進冰水和熱水"),
        svg: (s) => {
          let g = A.defs + A.table(414);
          Object.keys(SODA).forEach((k) => {
            const [n, cx, c] = SODA[k];
            g += A.water(cx - 104, 208, 250, 410, k === "hot" ? "hot" : "") + (s.dip[k] ? can(cx, 330) + A.bubbles(cx - 28, 56, 300, 384, s.t, c) + (k === "hot" ? A.bubbles(cx - 24, 48, 262, 296, s.t, 6) : "") : "") + A.glass(cx - 104, 208, 200, 410) + A.text(cx, 186, n, { size: 28, fill: k === "hot" ? C.orange : C.teal });
            if (!s.dip[k]) g += A.item(s, k, [cx, 82], [80, 130], can);
          });
          return g;
        },
        anim: (s) => Boolean(s.dip.cold || s.dip.hot),
        hand: () => [136, 90, 0, 210],
        drags: Object.fromEntries(Object.keys(SODA).map((k) => [k, A.drop(k, [SODA[k][1], 82], [SODA[k][1] - 110, 160, 220, 270], (s) => { s.dip[k] = true; })])),
        tasks: (s) => [["兩杯汽水都放進去", Boolean(s.dip.cold && s.dip.hot)]],
        panel: (s) => H.row(H.btn("放進冰水", "dip", "cold", { active: Boolean(s.dip.cold) }), H.btn("放進熱水", "dip", "hot", { active: Boolean(s.dip.hot) })),
      },
      {
        name: "硝酸鉀溶解",
        ask: "水變熱，硝酸鉀會溶更多嗎？",
        guess: { opts: ["會溶更多", "會溶更少", "一樣多"], right: 0, why: "20℃ 只能溶 31.6 g，60℃ 可以溶 110 g。固體大多越熱溶越多。" },
        say: (s) => (!s.sat ? (s.temp !== 20 ? "先把溫度調回 <b>20℃</b>" : `100 g 水，加了 <b>${s.add} g</b>，加到溶不完`) : !s.hot ? (s.add < 40 ? "再多加一點" : "溶不完了！把溫度計<b>往上拖</b>") : !s.cool ? "全部溶解了！再把溫度<b>往下拖</b>" : "降溫後溶不下，<b>晶體又跑出來</b>了"),
        svg: (s) => {
          const left = solid(s);
          const h = Math.min(70, left * 1.1);
          let g = A.defs + D.rect(8, 354, 236, 14, "url(#baWood)", { r: 7 }) + A.water(18, 132, 210, 350, s.temp > 40 ? "hot" : "");
          if (left > 0.05) g += D.path(`M 22 348 Q 84 ${348 - h * 2} 146 348 Z`, "#9fb4c0", 2, { fill: "#fff" });
          g += A.glass(18, 132, 150, 350) + A.tag(84, 112, left > 0.05 ? `沉澱 ${left.toFixed(0)} g` : s.add ? "全部溶解" : "還沒加", left > 0.05 ? "orange" : "teal", { size: 25 });
          g += A.item(s, "k", SPOON, [124, 52], (x, y) => D.rect(x - 62, y - 26, 124, 52, "#fff", { r: 12, s: C.ink, sw: 3 }) + A.text(x, y + 9, "加 10 g", { size: 26, fill: C.ink }));
          const ty = TY(s.temp);
          g += D.rect(203, 92, 18, 240, "#f7fcff", { r: 9, s: C.ink, sw: 2.5 }) + D.rect(208, ty, 8, 336 - ty, "#f0452f", { r: 3 }) + D.circle(212, 338, 14, "#f0452f", { s: C.ink, sw: 2.5 });
          g += `<g data-drag="temp">${A.hit(172, ty - 32, 80, 64)}${A.tag(212, ty, `${s.temp}℃`, "orange", { size: 24 })}</g>`;
          g += A.chart({ x: 304, y: 74, w: 196, h: 270, xmax: 60, ymax: 120, xt: [0, 20, 40, 60], yt: [0, 40, 80, 120], xl: "溫度 (℃)", yl: "最多溶幾 g", series: [{ pts: S.map((v, i) => [i * 10, v]), color: C.teal }, { pts: [[s.temp, s.add]], color: left > 0.05 ? C.orange : "#fff", dots: true }] });
          return g;
        },
        hand: () => [80, 406, 0, -160],
        drags: { k: A.drop("k", SPOON, [0, 60, 180, 300], addK), temp: { move(s, x, y) { s.temp = Math.max(0, Math.min(60, Math.round((318 - y) / 210 * 12) * 5)); check(s); } } },
        tasks: (s) => [["20℃ 時加到溶不完", s.sat], ["加熱到全部溶解", s.hot], ["降溫，讓晶體跑出來", s.cool]],
        panel: (s) => H.slider(s, "temp", "水溫", 0, 60, 5, "℃") + H.row(H.btn("加 10 g", "add", null, { disabled: s.add >= 100 }), H.btn("換一杯水", "fresh")),
      },
    ],
    onInput: check,
    acts: { dip(s, k) { s.dip[k] = true; }, add: addK, fresh(s) { s.add = 0; s.temp = 20; } },
    quiz: [
      { q: "溫度升高時，氣體在水中的溶解度會？", opts: ["變大", "變小", "不變"], a: 1, why: "所以熱汽水冒泡多，夏天魚塭也要打水補充氧氣。", hint: "哪一杯汽水冒出比較多氣泡？" },
      { q: "溫度升高時，硝酸鉀在水中的溶解度會？", opts: ["變大", "變小", "不變"], a: 0, why: "20℃ 是 31.6 g，60℃ 是 110.0 g。", hint: "看步驟 2 的曲線往上還是往下。" },
      { q: "40℃ 時，100 g 水加入 80 g 硝酸鉀，沉澱幾公克？", opts: ["80 g", "63.9 g", "16.1 g"], a: 2, why: "最多溶 63.9 g，剩下 80 − 63.9 = 16.1 g。", hint: "先查 40℃ 的溶解度，再相減。" },
      { q: "煮沸後剛冷卻的開水不適合養魚，是因為？", opts: ["水裡的氧氣變少了", "水變甜了", "水變重了"], a: 0, why: "加熱讓溶在水裡的氧氣跑掉了。", hint: "氣體遇熱溶解度會怎樣？" },
    ],
    win: "固體和氣體的溶解度，遇熱通常剛好相反。",
  });
})(window);
