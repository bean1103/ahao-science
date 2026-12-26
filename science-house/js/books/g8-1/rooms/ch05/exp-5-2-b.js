/**
 * exp-5-2-b.js｜5-2 探究實作：熱平衡（講義 P.11–12）｜看圖動手版
 * 把冷水試管拖進熱水，看兩支溫度計和兩條線最後怎麼了
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const MH = 50;
  const TH = 70;
  const TC = 20;
  const teq = (m) => (MH * TH + m * TC) / (MH + m);
  const at = (m, t) => { const e = teq(m); const k = Math.exp(-t * 1.15); return [e + (TH - e) * k, e + (TC - e) * k]; };
  const HOME = [118, 124];
  const go = (s) => { if (s.on) return; s.min = 0; s.on = true; };

  define({
    show: true,
    id: "g8-1-exp-5-2-b",
    code: "CH5 · 5-2B",
    title: "探究實作｜熱平衡",
    subtitle: "對應講義 P.11–12｜冷水試管放進熱水裡，兩邊的溫度最後會怎樣？",
    state: () => ({ mc: 25, min: 0, on: false, runs: [] }),
    watch: ["go"],
    steps: [
      {
        name: "冷熱接觸",
        ask: "冷水碰到熱水，溫度最後會？",
        guess: { opts: ["變成一樣", "熱的還是比較熱", "都變成 20℃"], right: 0, why: "熱量從高溫傳到低溫，直到兩邊溫度一樣，叫做熱平衡。" },
        say: (s) => { const [h, c] = at(s.mc, s.min); return s.min >= 5 ? `兩邊都接近 <b>${teq(s.mc).toFixed(0)}℃</b>，不再改變` : s.on ? `熱水 ${h.toFixed(0)}℃，冷水 <b>${c.toFixed(0)}℃</b>` : "把<b>冷水試管</b>拖進熱水裡"; },
        svg: (s) => {
          const [h, c] = at(s.mc, s.min);
          const inn = s.on || s.min > 0;
          const mix = (t) => { const k = (t - 20) / 25 - 1; const [a, b] = k < 0 ? [[167, 139, 216], [77, 185, 238]] : [[167, 139, 216], [255, 154, 120]]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.abs(k))).join(",")})`; };
          const tube = (x, y) => { const lv = 20 + s.mc * 1.6; return D.rect(x - 24, y + 92 - lv, 48, lv, mix(c), { r: 18 }) + D.path(`M ${x - 27} ${y - 96} L ${x - 27} ${y + 70} Q ${x - 27} ${y + 95} ${x} ${y + 95} Q ${x + 27} ${y + 95} ${x + 27} ${y + 70} L ${x + 27} ${y - 96}`, "#fff", 4.5, { fill: "rgba(255,255,255,.1)" }) + D.rect(x - 5, y - 80, 10, 150, "#f7fcff", { r: 5, s: C.ink, sw: 2 }) + D.rect(x - 2.5, y + 66 - 1.35 * c, 5, 1.35 * c, "#2f7fd1") + D.circle(x, y + 70, 8, "#2f7fd1", { s: C.ink }); };
          let g = A.defs + D.rect(6, 414, 230, 12, "url(#baWood)", { r: 6 }) + A.water(20, 196, 254, 410, mix(h)) + A.thermo(48, 170, 214, h);
          g += inn ? tube(130, 300) : "";
          if (s.on) g += D.arrow(70, 330, 98, 330, C.orange, 6) + D.arrow(206, 330, 164, 330, C.orange, 6);
          g += A.glass(20, 196, 226, 410) + (inn ? "" : A.item(s, "tube", HOME, [60, 200], tube));
          const ts = Array.from({ length: 41 }, (_, i) => i / 8).filter((t) => t <= s.min + 0.001);
          g += A.chart({ x: 294, y: 86, w: 210, h: 272, xmax: 5, ymax: 80, xt: [0, 1, 2, 3, 4, 5], yt: [0, 20, 40, 60, 80], xl: "時間 (分)", yl: "溫度 (℃)", series: [{ pts: ts.map((t) => [t, at(s.mc, t)[0]]), color: C.orange }, { pts: ts.map((t) => [t, at(s.mc, t)[1]]), color: "#6db8ff" }, { pts: [[s.min, h]], color: C.orange, dots: true }, { pts: [[s.min, c]], color: "#6db8ff", dots: true }] });
          return g + A.text(390, 32, `熱 ${h.toFixed(0)}℃`, { size: 28, a: "end", fill: C.orange }) + A.text(506, 32, `冷 ${c.toFixed(0)}℃`, { size: 28, a: "end", fill: "#8fc8ff" });
        },
        anim: (s) => s.on,
        hand: () => [122, 160, 0, 130],
        drags: { tube: A.drop("tube", HOME, [10, 180, 230, 250], go) },
        sub: (s) => (s.runs.length ? H.table(["冷水", "最後溫度", "熱水放熱", "冷水吸熱"], s.runs.map((m) => [`${m} mL`, `${teq(m).toFixed(1)}℃`, `${Math.round(MH * (TH - teq(m)))} 卡`, `${Math.round(m * (teq(m) - TC))} 卡`])) : ""),
        tasks: (s) => [["完成一次 5 分鐘", s.runs.length >= 1], ["換冷水的量，再做一次", s.runs.length >= 2]],
        panel: (s) => `<div class="kit-q-title">冷水要放多少？</div><div class="kit-three">${[10, 25, 50].map((v) => H.btn(`${v} mL`, "set", v, { k: "mc", active: s.mc === v })).join("")}</div>` + H.btn(s.on ? "記錄中…" : "放進熱水", "go", null, { kind: "orange", disabled: s.on }),
      },
    ],
    onInput(s) { s.on = false; s.min = 0; },
    tick(s, dt) {
      s.min += dt;
      if (s.min >= 5) { s.min = 5; s.on = false; if (!s.runs.includes(s.mc)) s.runs = s.runs.concat(s.mc).slice(-4); return true; }
      return false;
    },
    acts: { go },
    quiz: [
      { q: "冷水試管放入熱水後，熱量往哪裡傳？", opts: ["從低溫傳到高溫", "從高溫傳到低溫", "不會傳遞"], a: 1, why: "熱量會從高溫處傳到低溫處。", hint: "圖中黃色箭頭從哪裡指向哪裡？" },
      { q: "什麼時候達到熱平衡？", opts: ["兩者溫度相同、不再改變", "兩者的水量相同", "熱水變成 0℃"], a: 0, why: "溫度相同後，溫度計讀數就不再變化。", hint: "兩條線最後怎麼了？" },
      { q: "沒有熱量散失時，熱水放出的熱量和冷水吸收的熱量？", opts: ["放出的比較多", "吸收的比較多", "相等"], a: 2, why: "熱水放熱 = 冷水吸熱。", hint: "看紀錄表最後兩欄。" },
      { q: "真實實驗中，最後溫度常比計算的低一點，最可能的原因是？", opts: ["有些熱散失到空氣和容器", "溫度計會吃掉溫度", "水變少了一半"], a: 0, why: "真實環境不是完全絕熱。", hint: "熱水旁邊除了冷水，還有什麼比它冷？" },
    ],
    win: "量體溫要等一下，就是在等熱平衡。",
  });
})(window);
