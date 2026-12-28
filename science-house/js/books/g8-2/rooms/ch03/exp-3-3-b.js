/** exp-3-3-b.js｜3-3 酸性溶液加水稀釋（講義 P.22）｜酸靠近 7、鹼也靠近 7、濃硫酸要倒進水裡 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const ACID = [1, 2, 3, 4, 5, 6, 6.8, 7];
  const BASE = [13, 12, 11, 10, 9, 8, 7.2, 7];
  const PX = (p) => 24 + (p / 14) * 472;
  const bar = (y, h) => Array.from({ length: 56 }, (_, i) => D.rect(24 + i * 8.43, y, 9, h, K.ph(i / 4), { r: 0 })).join("") + D.rect(24, y, 472, h, "none", { r: 6, s: "#fff", sw: 3 });
  const bench = (s, k, act) => {
    const arr = k === "a" ? ACID : BASE;
    const i = s[k];
    const v = arr[i];
    let g = A.defs + bar(26, 40) + [0, 7, 14].map((p) => A.text(PX(p), 98, p, { size: 25, fill: p === 7 ? C.teal : "#fff" })).join("");
    arr.slice(0, i).forEach((p) => { g += D.circle(PX(p), 46, 7, "#fff", { extra: 'opacity=".55"' }); });
    g += D.path(`M ${PX(v)} 70 l -13 24 l 26 0 Z`, C.ink, 3, { fill: C.orange });
    g += A.table(410) + K.beaker(260, 402, 220, 250, K.ph(v), 0.3 + i * 0.08);
    g += `<g data-act="${act}">${A.hit(300, 120, 150, 120)}${D.path("M 420 128 L 484 150 L 452 232 L 388 208 Z", C.line, 4, { fill: "rgba(77,185,238,.65)" })}${i < 7 ? D.path("M 392 206 Q 360 216 352 262", "#6fcbff", 9) : ""}${A.text(440, 268, "加水", { size: 27, fill: C.orange })}</g>`;
    return g + A.text(80, 200, "pH", { size: 28, fill: C.soft }) + A.text(80, 256, i >= 7 ? "約 7" : v, { size: 48 }) + A.text(80, 300, i >= 7 ? "接近中性" : v < 7 ? "酸性" : "鹼性", { size: 27, fill: i >= 7 ? C.teal : C.orange });
  };
  const POUR = { aw: [126, 80], wa: [394, 80] };
  define({
    show: true,
    id: "g8-2-exp-3-3-b",
    code: "CH3 · 3-3B",
    title: "探究實作｜酸加水稀釋，會變成鹼嗎？",
    subtitle: "對應講義 P.22｜一直加水，pH 值會跑到哪裡？",
    state: () => ({ a: 0, b: 0, tried: {}, p: "", pt: 0 }),
    watch: ["wa", "wb", "pour"],
    steps: [
      {
        name: "酸加水",
        ask: "酸一直加水，最後會變成鹼性嗎？",
        guess: { opts: ["會變成鹼性", "不會，最多接近中性"], right: 1, why: "加水只會讓氫離子變稀，pH 慢慢靠近 7，不會多出鹼來，所以不會超過 7。" },
        say: (s) => (s.a === 0 ? "點<b>水杯</b>加水，看 pH 尺的橘色箭頭" : s.a < 7 ? "酸變<b>稀</b>了，pH 變大。繼續加水" : "加再多水，也<b>不會超過 7</b>"),
        svg: (s) => bench(s, "a", "wa"),
        hand: () => [436, 190, 0, -12],
        tasks: (s) => [["加水到 pH 不再變化", s.a === 7]],
        panel: (s) => H.btn("加 9 倍的水", "wa", null, { kind: "orange", disabled: s.a === 7 }) + H.desc("模擬強酸，每次把濃度變成十分之一。"),
      },
      {
        name: "鹼加水",
        ask: "鹼一直加水，pH 會往哪邊走？",
        guess: { opts: ["變大", "變小，接近 7", "變小，變成酸"], right: 1, why: "鹼變稀，pH 變小，也只會靠近 7，不會變成酸。" },
        say: (s) => (s.b === 0 ? "換成<b>鹼</b>，一樣點水杯加水" : s.b < 7 ? "顏色從<b>紫變藍</b>，pH 變小了" : "酸和鹼加水，都往<b>中間的 7</b> 靠近"),
        svg: (s) => bench(s, "b", "wb"),
        hand: () => [436, 190, 0, -12],
        tasks: (s) => [["加水到 pH 不再變化", s.b === 7]],
        panel: (s) => H.btn("加 9 倍的水", "wb", null, { kind: "orange", disabled: s.b === 7 }),
      },
      {
        name: "稀釋濃硫酸",
        ask: "稀釋濃硫酸，要誰倒進誰？",
        guess: { opts: ["水倒進濃硫酸", "濃硫酸慢慢倒進水"], right: 1, why: "濃硫酸遇水放出大量的熱。水倒進酸裡會瞬間沸騰，把酸噴出來。" },
        say: (s) => (!s.p ? "兩種方法都<b>點一下</b>，看會發生什麼事" : s.p === "wa" ? "危險！水瞬間沸騰，<b>酸噴出來了</b>" : "熱被大量的水吸收，<b>慢慢倒、邊攪拌</b>就安全"),
        svg: (s) => {
          let g = A.defs + A.table(404);
          [["aw", 126, "酸倒進水", "濃硫酸", "水", "#f3e2a8", "url(#baWater)"], ["wa", 394, "水倒進酸", "水", "濃硫酸", "#6fcbff", "#f3e2a8"]].forEach(([k, x, n, from, to, c1, c2]) => {
            const on = s.p === k;
            g += `<g data-act="pour" data-v="${k}">${A.hit(x - 124, 6, 248, 420)}${D.rect(x - 122, 8, 244, 386, on ? "rgba(255,157,77,.12)" : "rgba(255,255,255,.05)", { r: 18, s: on ? C.orange : "#5b7a89", sw: 3 })}`;
            g += D.path(`M ${x + 14} 78 L ${x + 84} 98 L ${x + 58} 170 L ${x - 12} 148 Z`, C.line, 4, { fill: c1 }) + A.text(x - 52, 100, from, { size: 25 });
            g += K.beaker(x, 396, 150, 150, c2, 0.6) + A.text(x, 352, to, { size: 26, fill: k === "wa" ? C.ink : "#fff" });
            if (on) g += D.path(`M ${x - 10} 150 Q ${x - 22} 200 ${x - 14} 304`, c1, 8);
            if (on && k === "wa") g += Array.from({ length: 16 }, (_, i) => { const q = (s.pt * 1.3 + D.rnd(i, 1)) % 1; const a = -1.57 + (D.rnd(i, 2) - 0.5) * 2; return D.circle(x + Math.cos(a) * q * 130, 300 + Math.sin(a) * q * 130 + q * q * 60, 7, "#f3e2a8", { s: "#c98420", sw: 2 }); }).join("") + A.steam(x, 250, s.pt);
            g += `${A.tag(x, 40, n, s.tried[k] ? (k === "aw" ? "teal" : "orange") : null, { size: 27 })}</g>`;
          });
          return g + (s.tried.aw ? A.text(126, 434, "✓ 正確", { size: 25, fill: C.teal }) : "") + (s.tried.wa ? A.text(394, 434, "✗ 危險", { size: 25, fill: C.orange }) : "");
        },
        anim: (s) => s.p === "wa" && s.pt < 3,
        hand: () => [POUR.aw[0], 190, 0, -12],
        tasks: (s) => [["比較兩種倒法", Boolean(s.tried.aw && s.tried.wa)]],
        panel: (s) => H.row(H.btn("酸倒進水", "pour", "aw", { active: s.p === "aw" }), H.btn("水倒進酸", "pour", "wa", { active: s.p === "wa" })) + H.desc("這裡只是模擬。真的濃硫酸一定要由老師操作。"),
      },
    ],
    tick(s, dt) { s.pt += dt; return false; },
    acts: {
      wa(s) { s.a = Math.min(7, s.a + 1); },
      wb(s) { s.b = Math.min(7, s.b + 1); },
      pour(s, k) { s.p = k; s.pt = 0; s.tried[k] = true; },
    },
    quiz: [
      { q: "鹽酸加水稀釋，pH 值會？", opts: ["變大，但不超過 7", "變大，超過 7", "變小"], a: 0, why: "酸變稀，pH 變大，最多接近 7。", hint: "看步驟 1 的橘色箭頭。", at: 0 },
      { q: "廣用試紙上的鹽酸一直加水，顏色會怎麼變？", opts: ["紅、橙、黃、接近綠", "紅、紫、藍", "一直是紅色"], a: 0, why: "從紅色慢慢走到接近中性的綠色。", hint: "沿著 pH 尺往中間走。", at: 0 },
      { q: "氫氧化鈉溶液加水，下列哪一個不會改變？", opts: ["溶質的質量", "溶液的濃度", "溶液的體積"], a: 0, why: "只有加水，氫氧化鈉並沒有變多或變少。", hint: "你加進去的只有水。", at: 1 },
      { q: "稀釋濃硫酸的正確做法是？", opts: ["水快速倒進濃硫酸", "濃硫酸沿玻棒慢慢倒進水", "兩個一起倒"], a: 1, why: "讓大量的水吸收放出來的熱。", hint: "回想噴出來的是哪一杯。", at: 2 },
    ],
    win: "加水只會變稀，不會讓酸變成鹼。",
  });
})(window);
