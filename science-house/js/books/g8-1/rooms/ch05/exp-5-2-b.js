/**
 * exp-5-2-b.js｜5-2 探究實作：熱平衡（講義 P.11–12）
 * 冷水試管放進熱水燒杯，記錄兩支溫度計 5 分鐘
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const MH = 50;
  const TH = 70;
  const TC = 20;
  const teq = (m) => (MH * TH + m * TC) / (MH + m);
  const at = (m, t) => { const e = teq(m); const k = Math.exp(-t * 1.15); return [e + (TH - e) * k, e + (TC - e) * k]; };

  define({
    id: "g8-1-exp-5-2-b",
    code: "CH5 · 5-2B",
    title: "探究實作｜熱平衡",
    subtitle: "對應講義 P.11–12｜冷水試管放進熱水裡，兩邊的溫度最後會怎樣？",
    state: () => ({ mc: 25, min: 0, on: false, runs: [] }),
    steps: [
      {
        name: "冷熱接觸", kicker: "步驟 1 · 熱水 50 mL（70℃）", title: "放入冷水試管，每分鐘讀兩支溫度計",
        round: "假設沒有熱量散失", premise: (s) => `${s.min.toFixed(1)} 分鐘`,
        svg: (s) => {
          const [h, c] = at(s.mc, s.min);
          const inn = s.on || s.min > 0;
          const y = inn ? 0 : -74;
          const mix = (t) => `rgba(${Math.round(90 + (t - 20) * 3.2)},${Math.round(170 - (t - 20) * 0.9)},${Math.round(230 - (t - 20) * 2.9)},.75)`;
          let g = D.beaker(40, 130, 150, 140, 0.68, mix(h)) + D.thermo(64, 90, 146, h / 100);
          const top = 226 - s.mc * 1.5;
          g += `<g transform="translate(0 ${y})">${D.rect(101, top, 38, 258 - top, mix(c), { r: 12 })}${D.path("M 98 110 L 98 244 Q 98 262 120 262 Q 142 262 142 244 L 142 110", "#fff", 3)}${D.thermo(120, 96, 138, c / 100, "#5b8fff")}</g>`;
          if (s.on) g += D.arrow(78, 214, 96, 214, "#ffd84a", 4) + D.arrow(164, 214, 146, 214, "#ffd84a", 4);
          const ts = Array.from({ length: 41 }, (_, i) => i / 8).filter((t) => t <= s.min + 0.001);
          g += D.plot({ x: 262, y: 40, w: 238, h: 200, xmax: 5, ymax: 80, xt: [0, 1, 2, 3, 4, 5], yt: [0, 20, 40, 60, 80], xl: "時間 (分鐘)", yl: "溫度 (℃)", series: [{ pts: ts.map((t) => [t, at(s.mc, t)[0]]), color: "#ff6b5e" }, { pts: ts.map((t) => [t, at(s.mc, t)[1]]), color: "#5b9bff" }] });
          return g + D.text(330, 62, `熱水 ${h.toFixed(1)}℃`, { fill: "#ff9a8a", size: 16 }) + D.text(440, 62, `冷水 ${c.toFixed(1)}℃`, { fill: "#a9c8ff", size: 16 });
        },
        anim: (s) => s.on,
        sub: (s) => H.card("實驗紀錄", "冷水初溫都是 20℃", s.runs.length ? H.table(["冷水量", "最後溫度", "熱水放熱", "冷水吸熱"], s.runs.map((m) => [`${m} mL`, `${teq(m).toFixed(1)}℃`, `${Math.round(MH * (TH - teq(m)))} 卡`, `${Math.round(m * (teq(m) - TC))} 卡`])) : "<div class='legend-row'>完成一次實驗就會記錄在這裡。</div>"),
        tasks: (s) => [["完成一次 5 分鐘的紀錄", s.runs.length >= 1], ["換不同的冷水量再做一次", s.runs.length >= 2]],
        panel: (s) => H.slider(s, "mc", "試管裡的冷水", 10, 50, 5, " mL") + H.btn(s.on ? "記錄中…（1 秒＝ 1 分鐘）" : "把冷水試管放入熱水", "go", null, { kind: "orange", disabled: s.on }) + (s.min >= 5 ? H.pill(`兩支溫度計都接近 ${teq(s.mc).toFixed(1)}℃，不再改變，達到熱平衡。`, "success") : H.desc("觀察：紅線和藍線會往哪裡走？")),
      },
    ],
    onInput(s) { s.on = false; s.min = 0; },
    tick(s, dt) {
      s.min += dt;
      if (s.min >= 5) { s.min = 5; s.on = false; if (!s.runs.includes(s.mc)) s.runs = s.runs.concat(s.mc).slice(-4); return true; }
      return false;
    },
    acts: { go(s) { s.min = 0; s.on = true; } },
    quiz: [
      { q: "冷水試管放入熱水後，熱量往哪裡傳？", opts: ["從低溫傳到高溫", "從高溫傳到低溫", "不會傳遞"], a: 1, why: "熱量會從高溫處傳到低溫處。", hint: "圖中黃色箭頭從哪裡指向哪裡？" },
      { q: "什麼時候達到熱平衡？", opts: ["兩者溫度相同、不再改變", "兩者的水量相同", "熱水變成 0℃"], a: 0, why: "溫度相同後，溫度計讀數就不再變化。", hint: "兩條線最後怎麼了？" },
      { q: "沒有熱量散失時，熱水放出的熱量和冷水吸收的熱量？", opts: ["放出的比較多", "吸收的比較多", "相等"], a: 2, why: "熱水放熱 = 冷水吸熱。", hint: "看紀錄表最後兩欄。" },
      { q: "真實實驗中，最後溫度常比計算的低一點，最可能的原因是？", opts: ["有些熱散失到空氣和容器", "溫度計會吃掉溫度", "水變少了一半"], a: 0, why: "真實環境不是完全絕熱。", hint: "熱水旁邊除了冷水，還有什麼比它冷？" },
    ],
    win: "量體溫要等一下，就是在等熱平衡。",
  });
})(window);
