/**
 * exp-2-2-a.js｜2-2 探究實作一、二：認識與調配濃度（講義 P.52–53）｜看圖動手版
 * 兩種飲料各倒 100 mL 比甜度 → 把糖和水拖進杯子，調出指定濃度
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const pct = (g, w) => (g + w ? (g / (g + w)) * 100 : 0);
  const DR = { A: ["A 牌", 330, 35, "#e0694c", [84, 226]], B: ["B 牌", 600, 48, "#4a8fb8", [436, 206]] };
  const per = (k) => (DR[k][2] / DR[k][1]) * 100;
  const CUP = { a: ["甲杯", 10, 36], b: ["乙杯", 20, 304] };
  const ok = (s, k) => Math.abs(pct(s.g[k], s.w[k]) - CUP[k][1]) < 0.05;
  const cube = (x, y, k) => D.rect(x - 11 * k, y - 11 * k, 22 * k, 22 * k, "#fff", { r: 4, s: "#9fb4c0", sw: 2 });
  const SUGAR = [186, 396];
  const JUG = [334, 396];
  const add = (s, k, what) => { if (what === "g") s.g[k] = Math.min(50, s.g[k] + 10); else s.w[k] = Math.min(200, s.w[k] + 10); s.cup = k; };

  define({
    show: true,
    id: "g8-1-exp-2-2-a",
    code: "CH2 · 2-2A",
    title: "探究實作｜調配濃度",
    subtitle: "對應講義 P.52–53｜哪一杯比較甜？用重量百分濃度說清楚",
    state: () => ({ per: {}, g: { a: 0, b: 0 }, w: { a: 80, b: 80 }, cup: "" }),
    watch: ["per", "add"],
    steps: [
      {
        name: "比較飲料",
        ask: "哪一種飲料比較甜？",
        guess: { opts: ["A 牌：糖 35 g", "B 牌：糖 48 g", "一樣甜"], right: 0, why: "B 牌的糖比較多，但水更多。同樣 100 mL，A 牌的糖比較多。比甜度要看比例。" },
        say: (s) => (s.per.A && s.per.B ? "一樣多的飲料，<b>A 牌</b>的糖比較多" : "各倒 <b>100 mL</b> 到杯子，才公平"),
        svg: (s) => {
          let g = A.defs + A.table(410);
          Object.keys(DR).forEach((k, i) => {
            const [n, v, q, c, h] = DR[k];
            const hh = v / 4;
            const cx = 200 + i * 120;
            g += s.per[k] ? "" : A.item(s, k, h, [92, hh + 20], (x, y) => D.rect(x - 40, y - hh / 2, 80, hh, c, { r: 10, s: C.ink, sw: 3 }) + D.rect(x - 24, y - hh / 2 - 12, 48, 14, "url(#baSteel)", { r: 5, s: C.ink, sw: 2 }) + A.text(x, y + 9, n, { size: 26, fill: "#fff" }));
            g += A.text(h[0], 60, `${v} mL`, { size: 27 }) + A.text(h[0], 96, `糖 ${q} g`, { size: 27, fill: C.orange });
            g += s.per[k] ? A.water(cx - 46, 92, 262, 406, c) + Array.from({ length: Math.round(per(k)) }, (_, j) => cube(cx - 30 + (j % 4) * 20, 392 - Math.floor(j / 4) * 24, 0.85)).join("") : "";
            g += A.glass(cx - 46, 92, 230, 406) + D.line(cx - 46, 262, cx - 20, 262, "#fff", 3);
            if (s.per[k]) g += A.tag(cx, 196, `${per(k).toFixed(1)} g`, k === "A" ? "orange" : "teal", { size: 25 }) + A.text(h[0], 270, n, { size: 28, fill: C.soft });
          });
          return g + A.text(260, 40, "100 mL", { size: 25, fill: C.teal }) + A.text(260, 72, "的杯子", { size: 25, fill: C.teal });
        },
        hand: () => [94, 240, 110, 70],
        drags: { A: A.drop("A", DR.A[4], [140, 110, 240, 300], (s) => { s.per.A = true; }), B: A.drop("B", DR.B[4], [140, 110, 240, 300], (s) => { s.per.B = true; }) },
        tasks: (s) => [["兩種都倒出 100 mL 來比", Boolean(s.per.A && s.per.B)]],
        panel: (s) => H.row(H.btn("倒 A 牌", "per", "A", { active: Boolean(s.per.A) }), H.btn("倒 B 牌", "per", "B", { active: Boolean(s.per.B) })),
      },
      {
        name: "調配糖水",
        ask: (s) => (s.guessed[1] === undefined ? "10 g 糖加 100 g 水，是 10% 嗎？" : "調出 10% 和 20% 的糖水"),
        guess: { opts: ["是，剛好 10%", "不是，比 10% 淡一點"], right: 1, why: "分母是「糖＋水」的 110 g，10 ÷ 110 只有 9.1%。" },
        say: (s) => { const k = s.cup; return ok(s, "a") && ok(s, "b") ? "兩杯都<b>調好了</b>" : k ? `${CUP[k][0]}：${s.g[k]} ÷ (${s.g[k]} ＋ ${s.w[k]}) ＝ <b>${pct(s.g[k], s.w[k]).toFixed(1)}%</b>` : "把<b>糖</b>和<b>水</b>拖進杯子，每次 10 g"; },
        svg: (s) => {
          let g = A.defs + A.table(346);
          Object.keys(CUP).forEach((k) => {
            const [n, goal, x] = CUP[k];
            const top = 340 - (s.g[k] + s.w[k]) * 0.82;
            const good = ok(s, k);
            g += A.water(x, 180, top, 340) + Array.from({ length: s.g[k] }, (_, i) => D.circle(x + 12 + D.rnd(i, 0) * 156, top + 12 + D.rnd(i, 1) * (318 - top), 6, "#fff", { s: C.orange, sw: 2.5 })).join("") + A.glass(x, 180, 128, 340);
            g += A.text(x + 90, 34, `${n}要 ${goal}%`, { size: 27, fill: C.soft }) + A.tag(x + 90, 82, `${pct(s.g[k], s.w[k]).toFixed(1)}%${good ? " ✓" : ""}`, good ? "teal" : "orange", { size: 34 });
          });
          return g + A.item(s, "g", SUGAR, [110, 56], (x, y) => D.rect(x - 55, y - 28, 110, 56, "#fff", { r: 12, s: C.ink, sw: 3 }) + cube(x - 30, y, 1) + A.text(x + 18, y + 9, "糖", { size: 28, fill: C.ink })) + A.item(s, "w", JUG, [110, 56], (x, y) => D.rect(x - 55, y - 28, 110, 56, "#4db9ee", { r: 12, s: C.ink, sw: 3 }) + A.text(x, y + 10, "水", { size: 28, fill: C.ink }));
        },
        hand: () => [190, 404, -60, -180],
        drags: Object.fromEntries([["g", SUGAR], ["w", JUG]].map(([n, h]) => [n, A.drop(n, h, [[10, 60, 240, 290], [270, 60, 240, 290]], (s, i) => add(s, "ab"[i], n))])),
        sub: (s) => H.table(["", "糖", "水", "糖水", "濃度"], Object.keys(CUP).map((k) => [CUP[k][0], `${s.g[k]} g`, `${s.w[k]} g`, `${s.g[k] + s.w[k]} g`, `${pct(s.g[k], s.w[k]).toFixed(1)}%`])),
        tasks: (s) => [["甲杯調成 10%", ok(s, "a")], ["乙杯調成 20%", ok(s, "b")]],
        panel: () => ["a", "b"].map((k) => `<div class="kit-three">${H.btn(`${CUP[k][0]}加糖`, "add", `${k}|g`)}${H.btn(`${CUP[k][0]}加水`, "add", `${k}|w`)}${H.btn("倒掉重來", "reset", k)}</div>`).join(""),
      },
    ],
    acts: { per(s, k) { s.per[k] = true; }, add(s, v) { add(s, ...v.split("|")); }, reset(s, k) { s.g[k] = 0; s.w[k] = 80; s.cup = ""; } },
    quiz: [
      { q: "20 g 糖溶在 80 g 水中，重量百分濃度是？", opts: ["20%", "25%", "80%"], a: 0, why: "20 ÷ (20 + 80) × 100% = 20%。", hint: "分母是糖水的總質量。" },
      { q: "糖溶解在水裡，屬於哪一種變化？", opts: ["化學變化，糖不見了", "物理變化，糖還在水中"], a: 1, why: "沒有產生新物質，蒸乾以後還能得到糖。", hint: "喝起來還是甜的嗎？" },
      { q: "把一杯攪拌均勻的糖水倒掉一半，剩下的濃度會？", opts: ["變成一半", "變成兩倍", "不變"], a: 2, why: "糖和水都少了一半，比例不變。", hint: "糖和水是不是同時減少？" },
      { q: "1 公斤溶液中有 1 毫克溶質，濃度是？", opts: ["1 ppm", "1%", "1000 ppm"], a: 0, why: "1 公斤 = 1,000,000 毫克，百萬分之一就是 1 ppm。", hint: "ppm 是百萬分點。" },
    ],
    win: "看飲料標示，記得比每 100 mL 的糖。",
  });
})(window);
