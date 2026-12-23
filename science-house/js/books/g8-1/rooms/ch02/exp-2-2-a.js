/**
 * exp-2-2-a.js｜2-2 探究實作一、二：認識與調配濃度（講義 P.52–53）
 * 比較營養標示 → 自己調兩杯不同濃度的糖水，算重量百分濃度
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const pct = (g, w) => (g + w ? (g / (g + w)) * 100 : 0);
  const dots = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => D.circle(x + D.rnd(i, 0) * w, y + D.rnd(i, 1) * h, 4, "#fff", { s: "#f28c38", sw: 1.5 })).join("");

  define({
    id: "g8-1-exp-2-2-a",
    code: "CH2 · 2-2A",
    title: "探究實作｜調配濃度",
    subtitle: "對應講義 P.52–53｜哪一杯比較甜？用重量百分濃度說清楚",
    state: () => ({ pickd: "", per: false, sa: 10, wa: 190, sb: 10, wb: 100, cup: "a", ok: {} }),
    steps: [
      {
        name: "比較飲料", kicker: "步驟 1 · 看營養標示", title: "哪一種飲料比較甜？",
        round: "營養標示（模擬）", premise: "糖比較多就比較甜嗎？",
        svg: (s) => [["A 牌", 330, 35, "#e07a5f"], ["B 牌", 600, 48, "#4a8fb8"]].map(([n, v, g, c], i) => {
          const x = 40 + i * 240;
          const hh = v / 4.6;
          return D.rect(x, 200 - hh, 66, hh, c, { r: 8, s: "#fff" }) + D.text(x + 33, 224, n, { size: 17 }) + D.rect(x + 80, 60, 122, 140, "#fff", { r: 4 }) + D.text(x + 141, 84, "營養標示", { fill: "#172b3a" }) + D.line(x + 88, 94, x + 194, 94, "#172b3a", 2) + D.text(x + 141, 122, `容量 ${v} mL`, { fill: "#172b3a" }) + D.text(x + 141, 150, `糖 ${g} g`, { fill: "#a03232", size: 18 }) + (s.per ? D.text(x + 141, 184, `每 100 mL：${(g / v * 100).toFixed(1)} g`, { fill: "#172b3a", size: 12 }) + D.text(x + 120, 250, `每 100 mL 有 ${(g / v * 100).toFixed(1)} g 糖`, { fill: "#ffd84a", size: 17 }) : "");
        }).join(""),
        tasks: (s) => [["先猜哪一種比較甜", s.pickd !== ""], ["換算成每 100 mL 再比一次", s.per]],
        panel: (s) => H.pick(s, "pickd", [["A", "A 牌比較甜"], ["B", "B 牌比較甜"]]) + H.btn("換算成每 100 mL", "per", null, { kind: "orange", disabled: !s.pickd }) + (s.per ? H.pill("B 牌整瓶的糖比較多，但水也比較多。每 100 mL 的糖是 A 牌比較多，所以 A 牌比較甜。比甜度要看「比例」。", "success") : ""),
      },
      {
        name: "調配糖水", kicker: "步驟 2 · 糖＋水＝糖水", title: "調出甲杯 10%、乙杯 20%",
        round: "電子秤", premise: "濃度 ＝ 糖 ÷ 糖水 × 100%",
        svg: (s) => [["a", "甲杯", 10], ["b", "乙杯", 20]].map(([k, n, goal], i) => {
          const g = s[`s${k}`];
          const w = s[`w${k}`];
          const x = 60 + i * 240;
          const lv = (g + w) / 300;
          const on = s.cup === k;
          const p = pct(g, w);
          return D.beaker(x, 60, 150, 170, lv, "rgba(130,205,240,.5)") + dots(x + 14, 232 - lv * 160, 122, Math.max(6, lv * 150), Math.round(g * 0.8)) + D.rect(x - 14, 234, 178, 14, on ? "#ffd84a" : "#9fb4c0", { r: 6 }) + D.text(x + 75, 34, `${n}　目標 ${goal}%`, { size: 17, fill: on ? "#ffd84a" : "#eaf4f9" }) + D.text(x + 75, 280, `${p.toFixed(1)}%${Math.abs(p - goal) < 0.05 ? " ✔" : ""}`, { size: 24, fill: Math.abs(p - goal) < 0.05 ? "#7ee3bd" : "#fff" });
        }).join(""),
        sub: (s) => H.card("計算", "白點代表糖分子", H.table(["", "糖 (g)", "水 (g)", "糖水 (g)", "濃度"], [["甲杯", s.sa, s.wa, s.sa + s.wa, `${pct(s.sa, s.wa).toFixed(1)}%`], ["乙杯", s.sb, s.wb, s.sb + s.wb, `${pct(s.sb, s.wb).toFixed(1)}%`]])),
        tasks: (s) => [["甲杯調成 10%", Math.abs(pct(s.sa, s.wa) - 10) < 0.05], ["乙杯調成 20%", Math.abs(pct(s.sb, s.wb) - 20) < 0.05]],
        panel: (s) => H.pick(s, "cup", [["a", "調甲杯"], ["b", "調乙杯"]]) + (s.cup === "a" ? H.slider(s, "sa", "糖", 0, 50, 5, " g") + H.slider(s, "wa", "水", 50, 200, 5, " g") : H.slider(s, "sb", "糖", 0, 50, 5, " g") + H.slider(s, "wb", "水", 50, 200, 5, " g")) + H.desc("小心：分母是「糖＋水」的總質量，不是只有水。答案不只一種。"),
      },
    ],
    acts: { per(s) { s.per = true; } },
    quiz: [
      { q: "20 g 糖溶在 80 g 水中，重量百分濃度是？", opts: ["20%", "25%", "80%"], a: 0, why: "20 ÷ (20 + 80) × 100% = 20%。", hint: "分母是糖水的總質量。" },
      { q: "糖溶解在水裡，屬於哪一種變化？", opts: ["化學變化，糖不見了", "物理變化，糖還在水中"], a: 1, why: "沒有產生新物質，蒸乾以後還能得到糖。", hint: "喝起來還是甜的嗎？" },
      { q: "把一杯攪拌均勻的糖水倒掉一半，剩下的濃度會？", opts: ["變成一半", "變成兩倍", "不變"], a: 2, why: "糖和水都少了一半，比例不變。", hint: "糖和水是不是同時減少？" },
      { q: "1 公斤溶液中有 1 毫克溶質，濃度是？", opts: ["1 ppm", "1%", "1000 ppm"], a: 0, why: "1 公斤 = 1,000,000 毫克，百萬分之一就是 1 ppm。", hint: "ppm 是百萬分點。" },
    ],
    win: "看飲料標示，記得比每 100 mL 的糖。",
  });
})(window);
