/**
 * exp-2-2-b.js｜2-2 探究實作三：影響溶解度的因素（講義 P.55–56）
 * 汽水泡冰水／熱水 → 硝酸鉀溶解度與溫度（數據依講義 P.56 表一）
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const S = [13.3, 22.0, 31.6, 45.6, 63.9, 85.2, 110.0];
  const sol = (t) => { const i = Math.min(5, Math.floor(t / 10)); return S[i] + (S[i + 1] - S[i]) * ((t - i * 10) / 10); };
  const solid = (s) => Math.max(0, s.add - sol(s.temp));

  define({
    id: "g8-1-exp-2-2-b",
    code: "CH2 · 2-2B",
    title: "探究實作｜影響溶解度的因素",
    subtitle: "對應講義 P.55–56｜汽水冰的熱的哪杯泡泡多？硝酸鉀加熱會溶更多嗎？",
    state: () => ({ dip: false, temp: 20, add: 0, sat: false, hot: false, cool: false }),
    steps: [
      {
        name: "汽水冒泡", kicker: "步驟 1 · 兩杯 50 mL 汽水隔水觀察", title: "冰水和熱水，哪一杯泡泡多？",
        round: "氣體的溶解度", premise: "汽水裡溶有二氧化碳",
        svg: (s) => [["冰水", 5, "rgba(120,190,255,.45)", 5, 40], ["熱水", 60, "rgba(255,130,90,.45)", 26, 290]].map(([n, t, c, k, x]) => {
          const bub = s.dip ? Array.from({ length: k }, (_, i) => D.circle(x + 58 + ((i * 41) % 76), 214 - ((s.t * (22 + (i % 5) * 9) + i * 23) % 98), 2.5 + (i % 3), "none", { s: "#fff", sw: 1.6 })).join("") : "";
          return D.beaker(x, 70, 190, 176, 0.72, c) + (s.dip ? D.beaker(x + 48, 90, 94, 130, 0.8, "rgba(200,140,60,.75)") : D.beaker(x + 48, 20, 94, 40, 0.1, "rgba(200,140,60,.75)")) + bub + D.text(x + 95, 276, `${n} ${t}℃`, { size: 18 });
        }).join(""),
        anim: (s) => s.dip,
        tasks: (s) => [["把兩杯汽水放進冰水和熱水", s.dip]],
        panel: (s) => H.btn("放入兩杯汽水", "dip", null, { kind: "orange", disabled: s.dip }) + (s.dip ? H.pill("熱水中的汽水冒出很多氣泡：溫度越高，氣體的溶解度越小，二氧化碳留不住就跑出來了。", "success") : ""),
      },
      {
        name: "硝酸鉀溶解", kicker: "步驟 2 · 100 g 的水", title: "改變溫度，看能溶多少硝酸鉀",
        round: (s) => `水溫 ${s.temp}℃`, premise: (s) => `最多溶 ${sol(s.temp).toFixed(1)} g`,
        svg: (s) => {
          const left = solid(s);
          const h = Math.min(46, left * 0.8);
          let g = D.beaker(24, 70, 130, 180, 0.75, "rgba(130,205,240,.45)");
          if (left > 0.05) g += D.path(`M 32 244 Q 89 ${244 - h * 2} 146 244 Z`, "none", 0, { fill: "#f7f9fb" });
          g += D.thermo(170, 70, 160, (s.temp + 5) / 70) + D.text(89, 276, left > 0.05 ? `沉澱 ${left.toFixed(1)} g` : s.add ? "全部溶解" : "還沒加", { size: 17, fill: left > 0.05 ? "#ffd84a" : "#7ee3bd" });
          const pts = S.map((v, i) => [i * 10, v]);
          g += D.plot({ x: 256, y: 40, w: 244, h: 196, xmax: 60, ymax: 120, xt: [0, 20, 40, 60], yt: [0, 40, 80, 120], xl: "溫度 (℃)", yl: "溶解度 (g/100 g 水)", series: [{ pts, color: "#7ee3bd" }, { pts: [[s.temp, Math.min(120, s.add)]], color: left > 0.05 ? "#ff8a5c" : "#ffd84a", dots: true }] });
          return g;
        },
        sub: () => H.card("講義表一", "g／100 g 水", H.table(["℃", 0, 10, 20, 30, 40, 50, 60], [["硝酸鉀"].concat(S)])),
        tasks: (s) => [["在 20℃ 加到出現沉澱", s.sat], ["加熱到沉澱全部溶解", s.hot], ["再降溫，讓晶體跑出來", s.cool]],
        panel: (s) => H.slider(s, "add", "加入的硝酸鉀", 0, 100, 10, " g") + H.slider(s, "temp", "水溫", 0, 60, 5, "℃") + H.pill(s.add === 0 ? "先在 20℃ 加硝酸鉀，看加到多少會溶不完。" : solid(s) > 0.05 ? `已經飽和：溶了 ${sol(s.temp).toFixed(1)} g，剩 ${solid(s).toFixed(1)} g 沉在杯底。` : `還沒飽和：${s.add} g 全部溶解，還能再溶 ${(sol(s.temp) - s.add).toFixed(1)} g。`),
      },
    ],
    onInput(s) {
      const left = solid(s) > 0.05;
      if (s.temp === 20 && left) s.sat = true;
      if (s.sat && s.temp > 20 && s.add >= 40 && !left) s.hot = true;
      if (s.hot && left) s.cool = true;
    },
    acts: { dip(s) { s.dip = true; } },
    quiz: [
      { q: "溫度升高時，氣體在水中的溶解度會？", opts: ["變大", "變小", "不變"], a: 1, why: "所以熱汽水冒泡多，夏天魚塭也要打水補充氧氣。", hint: "哪一杯汽水冒出比較多氣泡？" },
      { q: "溫度升高時，硝酸鉀在水中的溶解度會？", opts: ["變大", "變小", "不變"], a: 0, why: "20℃ 是 31.6 g，60℃ 是 110.0 g。", hint: "看步驟 2 的曲線往上還是往下。" },
      { q: "40℃ 時，100 g 水加入 80 g 硝酸鉀，沉澱幾公克？", opts: ["80 g", "63.9 g", "16.1 g"], a: 2, why: "最多溶 63.9 g，剩下 80 − 63.9 = 16.1 g。", hint: "先查 40℃ 的溶解度，再相減。" },
      { q: "煮沸後剛冷卻的開水不適合養魚，是因為？", opts: ["水裡的氧氣變少了", "水變甜了", "水變重了"], a: 0, why: "加熱讓溶在水裡的氧氣跑掉了。", hint: "氣體遇熱溶解度會怎樣？" },
    ],
    win: "固體和氣體的溶解度，遇熱通常剛好相反。",
  });
})(window);
