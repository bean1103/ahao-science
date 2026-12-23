/**
 * exp-5-5-b.js｜5-5 探究實作 2、3：熱對流、冷熱反轉（講義 P.25–27）
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;

  define({
    id: "g8-1-exp-5-5-b",
    code: "CH5 · 5-5B",
    title: "探究實作｜熱對流與冷熱反轉",
    subtitle: "對應講義 P.25–27｜茶渣在水裡繞圈圈，抽掉塑膠片後紅墨水往哪跑？",
    state: () => ({ side: "l", ph: 0, sp: 0, on: false, seen: {}, setup: "hotTop", pull: 0, res: {}, room: "", ac: "", heater: "" }),
    steps: [
      {
        name: "茶渣繞圈圈", kicker: "步驟 1 · 加熱燒杯底部", title: "換加熱的位置，茶渣怎麼走？",
        round: "400 mL 的水＋茶渣", premise: (s) => (s.on ? "熱水上升，冷水下沉" : "點火後觀察"),
        svg: (s) => {
          let g = D.beaker(130, 40, 260, 170, 0.86, "rgba(90,180,230,.42)") + D.line(110, 218, 410, 218, "#9fb4c0", 6);
          const dir = s.side === "l" ? 1 : -1;
          for (let i = 0; i < 26; i += 1) {
            const p = (i / 26 + s.ph) * 2 * Math.PI * dir;
            const k = 0.45 + (i % 4) * 0.17;
            const x = 260 - Math.cos(p) * 108 * k;
            const y = 134 - Math.sin(p) * 60 * k;
            g += `<ellipse cx="${D.n1(x)}" cy="${D.n1(y)}" rx="6" ry="3" fill="#5a3d1c" transform="rotate(${(i * 47) % 180} ${D.n1(x)} ${D.n1(y)})"/>`;
          }
          const bx = s.side === "l" ? 176 : 344;
          const ox = s.side === "l" ? 344 : 176;
          g += D.burner(bx, 256, s.on, s.t);
          if (s.on) g += D.arrow(bx, 190, bx, 84, "#ff8a5c", 5) + D.arrow(ox, 84, ox, 190, "#9fd0ff", 5) + D.text(s.side === "l" ? 74 : 446, 130, "熱水上升", { fill: "#ffb494", size: 16 }) + D.text(s.side === "l" ? 446 : 74, 130, "冷水下沉", { fill: "#9fd0ff", size: 16 });
          return g;
        },
        anim: (s) => s.on,
        tasks: (s) => [["加熱左邊", Boolean(s.seen.l)], ["加熱右邊", Boolean(s.seen.r)]],
        panel: (s) => H.row(H.btn("🔥 加熱左邊", "fire", "l", { active: s.on && s.side === "l" }), H.btn("🔥 加熱右邊", "fire", "r", { active: s.on && s.side === "r" })) + H.pill("水受熱體積變大、密度變小而上升，冷水密度大而下沉，形成循環，這就是對流。茶渣只是幫我們看出水怎麼流。"),
      },
      {
        name: "冷熱反轉", kicker: "步驟 2 · 兩杯水對扣，中間隔塑膠片", title: "抽掉塑膠片，紅色熱水會往哪裡跑？",
        round: (s) => (s.setup === "hotTop" ? "情境一：熱水在上" : "情境二：冷水在上"), premise: (s) => (s.pull >= 1 ? (s.setup === "hotTop" ? "幾乎沒有混合" : "很快混合") : "紅色是熱水"),
        svg: (s) => {
          const hotTop = s.setup === "hotTop";
          const k = hotTop ? 0 : s.pull;
          const c = (h, a) => { const r = h ? 1 - a * 0.5 : a * 0.5; return `rgba(${Math.round(150 + 90 * r)},${Math.round(200 - 110 * r)},${Math.round(235 - 130 * r)},.8)`; };
          let g = D.path("M 214 24 L 306 24 L 336 146 L 184 146 Z", "#eaf4f9", 4, { fill: c(hotTop, k) }) + D.path("M 184 154 L 336 154 L 306 276 L 214 276 Z", "#eaf4f9", 4, { fill: c(!hotTop, k) });
          if (s.pull < 0.12) g += D.rect(150 - s.pull * 1500, 146, 220, 8, "#ffd84a", { r: 2 }) + D.text(100, 136, "塑膠片", { fill: "#ffd84a" });
          if (!hotTop && s.pull > 0.05 && s.pull < 1) g += [0, 1, 2].map((i) => { const y = 230 - ((s.t * 90 + i * 52) % 170); return D.circle(226 + i * 14, y, 11, "rgba(240,90,90,.6)") + D.circle(280 + i * 12, 300 - y, 11, "rgba(140,200,240,.7)"); }).join("");
          return g + D.text(420, 90, hotTop ? "熱水" : "冷水", { size: 20, fill: hotTop ? "#ff9a8a" : "#9fd0ff" }) + D.text(420, 224, hotTop ? "冷水" : "熱水", { size: 20, fill: hotTop ? "#9fd0ff" : "#ff9a8a" });
        },
        anim: (s) => s.pull > 0 && s.pull < 1,
        sub: (s) => H.card("觀察紀錄", "", H.table(["熱水在上", "冷水在上"], [[s.res.hotTop ? "上紅下透明，不太混合" : "—", s.res.coldTop ? "紅色往上跑，很快混合" : "—"]])),
        tasks: (s) => [["做情境一：熱水在上", Boolean(s.res.hotTop)], ["做情境二：冷水在上", Boolean(s.res.coldTop)]],
        panel: (s) => H.pick(s, "setup", [["hotTop", "熱水在上"], ["coldTop", "冷水在上"]]) + H.btn("抽掉塑膠片", "pull", null, { kind: "orange", disabled: s.pull > 0 }) + (s.pull >= 1 ? H.pill(s.setup === "hotTop" ? "熱水密度小，本來就在上面，所以不會對流。" : "冷水密度大往下沉、熱水往上升，產生對流，很快就混合了。", "success") : ""),
      },
      {
        name: "裝冷氣和暖器", kicker: "步驟 3 · 用對流設計房間", title: "冷氣和電暖器，要裝在上面還是下面？",
        round: "房間設計師", premise: "想想冷熱空氣會往哪裡去",
        svg: (s) => {
          let g = "";
          [["冷氣機", s.ac, "up", 16, "#9fd0ff"], ["電暖器", s.heater, "down", 270, "#ff9a6a"]].forEach(([n, v, a, x, c]) => {
            g += D.rect(x, 40, 234, 220, "rgba(255,255,255,.07)", { r: 6, s: "#cfe6f0", sw: 3 });
            if (v) {
              const y = v === "up" ? 56 : 210;
              g += D.rect(x + 12, y, 66, 32, c, { r: 6, s: "#fff" });
              g += v === a ? D.path(a === "up" ? `M ${x + 84} 72 Q ${x + 200} 80 ${x + 200} 160 Q ${x + 200} 236 ${x + 110} 236 Q ${x + 40} 236 ${x + 40} 110` : `M ${x + 40} 200 Q ${x + 40} 70 ${x + 120} 66 Q ${x + 204} 66 ${x + 204} 160 Q ${x + 204} 234 ${x + 90} 228`, c, 5, { extra: `stroke-dasharray="12 9" stroke-dashoffset="${D.n1(-s.t * 40)}"` }) + D.text(x + 120, 156, "整間都舒服", { fill: "#7ee3bd", size: 17 }) : D.rect(x + 8, a === "up" ? 200 : 46, 218, 52, c, { r: 8, extra: 'opacity=".3"' }) + D.text(x + 120, 150, a === "up" ? "冷空氣停在下面" : "熱空氣停在上面", { fill: "#ffd84a", size: 17 });
            }
            g += D.text(x + 117, 284, n, { size: 17 });
          });
          return g;
        },
        anim: (s) => s.step === 2,
        tasks: (s) => [["冷氣機裝對位置", s.ac === "up"], ["電暖器放對位置", s.heater === "down"]],
        panel: (s) => `<div class="kit-q-title">冷氣機</div>` + H.pick(s, "ac", [["up", "裝在上方"], ["down", "裝在下方"]]) + `<div class="kit-q-title">電暖器</div>` + H.pick(s, "heater", [["up", "放在上方"], ["down", "放在下方"]]) + (s.ac === "up" && s.heater === "down" ? H.pill("冷空氣往下沉、熱空氣往上升，才能讓整個房間的空氣循環。", "success") : ""),
      },
    ],
    onInput(s, k) { if (k === "setup") s.pull = 0; },
    tick(s, dt) {
      if (s.step === 0) { s.sp = Math.min(0.16, s.sp + dt * 0.05); s.ph += dt * s.sp; }
      if (s.step === 1) { s.pull = Math.min(1, s.pull + dt / 2.6); if (s.pull >= 1) { s.res[s.setup] = true; return true; } }
      return false;
    },
    acts: { fire(s, v) { if (s.side !== v) s.sp = 0; s.side = v; s.on = true; s.seen[v] = true; }, pull(s) { s.pull = 0.01; } },
    quiz: [
      { q: "水受熱後會上升，是因為？", opts: ["質量變小", "體積變大、密度變小", "水變成氣體"], a: 1, why: "密度比周圍的冷水小，就會往上升。", hint: "熱脹冷縮：受熱後體積怎麼變？密度呢？" },
      { q: "熱對流只會發生在哪些物質中？", opts: ["固體", "液體和氣體", "真空"], a: 1, why: "流體才能流動循環，固體無法對流。", hint: "哪些物質能「流動」？" },
      { q: "加熱試管的水，想讓整管水都熱起來，應該加熱？", opts: ["上方", "底部"], a: 1, why: "加熱底部才會產生對流；只加熱上方，熱水留在上面。", hint: "想想情境一「熱水在上」的結果。" },
      { q: "夏天的白天，海邊的風通常怎麼吹？", opts: ["從海洋吹向陸地（海風）", "從陸地吹向海洋（陸風）"], a: 0, why: "陸地升溫快，陸地上的熱空氣上升，海上的冷空氣補過來。", hint: "白天陸地和海水誰比較熱？熱空氣上升後誰來補？" },
    ],
    win: "天燈會往上飛，也是因為熱空氣密度小。",
  });
})(window);
