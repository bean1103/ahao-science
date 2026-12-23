/**
 * exp-5-4.js｜5-4 探究實作一、二：尿尿小童、硫酸銅受熱的顏色變化（講義 P.20–21）
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;

  function boy(x, y, fill, out) {
    return D.circle(x, y - 66, 26, "#e9c49a", { s: "#8a6a4a" }) + D.path(`M ${x - 26} ${y - 72} q 26 -36 52 0`, "#3a2a20", 8) + D.circle(x - 8, y - 66, 3, "#3a2a20") + D.circle(x + 8, y - 66, 3, "#3a2a20") + D.path(`M ${x - 24} ${y - 36} Q ${x - 34} ${y + 20} ${x - 20} ${y + 40} L ${x + 20} ${y + 40} Q ${x + 34} ${y + 20} ${x + 24} ${y - 36} Z`, "#8a6a4a", 2.5, { fill: "#e9c49a" }) + (fill > 0 ? D.rect(x - 22, y + 36 - fill * 50, 44, fill * 50, "rgba(70,160,225,.75)", { r: 6 }) : "") + (out ? D.path(`M ${x + 28} ${y + 6} q 60 -20 84 74`, "#8fdcff", 6, { extra: `stroke-dasharray="14 8" stroke-dashoffset="${D.n1(-out * 90)}"` }) : "");
  }

  define({
    id: "g8-1-exp-5-4",
    code: "CH5 · 5-4",
    title: "探究實作｜尿尿小童與硫酸銅變色",
    subtitle: "對應講義 P.20–21｜熱會讓體積改變，也會讓物質變色",
    state: () => ({ st: 0, sec: 0, run: "", heat: 0, on: false, drop: false, cu: false }),
    steps: [
      {
        name: "尿尿小童", kicker: "步驟 1 · 熱水 → 冷水 → 淋熱水", title: "怎麼讓空心的小童尿尿？",
        round: (s) => ({ hot: "泡熱水中", cold: "泡冷水中", pour: "淋熱水" }[s.run] || "陶瓷空心娃娃，只有一個小洞"), premise: (s) => (s.run ? `${Math.floor(s.sec)} 秒` : "按順序做"),
        svg: (s) => {
          const inHot = s.run === "hot";
          const inCold = s.run === "cold";
          let g = D.beaker(20, 120, 150, 150, 0.8, "rgba(255,120,80,.5)") + D.text(95, 292, "熱水") + D.beaker(350, 120, 150, 150, 0.8, "rgba(90,170,255,.5)") + D.text(425, 292, "冷水");
          const x = inHot ? 95 : inCold ? 425 : 260;
          const y = inHot || inCold ? 214 : 190;
          const fill = inCold ? Math.min(1, s.sec / 30) * 0.8 : s.st >= 2 ? (s.run === "pour" ? 0.8 - Math.min(0.6, s.sec / 14) : s.st >= 3 ? 0.2 : 0.8) : 0;
          if (!inHot && !inCold) g += D.rect(214, 232, 92, 12, "#a5814c");
          g += boy(x, y, fill, s.run === "pour" ? s.t : 0);
          if (inHot) g += [0, 1, 2, 3].map((i) => D.circle(128 + (i % 2) * 8, 210 - ((s.t * 50 + i * 22) % 76), 5, "none", { s: "#fff" })).join("") + D.text(260, 60, "小洞冒出氣泡！", { fill: "#ffd84a", size: 19 });
          if (inCold) g += D.arrow(490, 218, 458, 218, "#fff", 3) + D.text(260, 60, "水被吸進小童肚子裡", { fill: "#ffd84a", size: 19 });
          if (s.run === "pour") g += D.path("M 206 24 L 262 46", "#cfe6f0", 16) + [0, 1, 2].map((i) => D.line(252 + i * 9, 56, 252 + i * 9, 92, "#ff9a6a", 4)).join("") + D.text(410, 90, "尿尿了！", { fill: "#ffd84a", size: 22 });
          return g;
        },
        anim: (s) => s.run !== "",
        tasks: (s) => [["泡熱水 15 秒", s.st >= 1], ["泡冷水 30 秒", s.st >= 2], ["淋熱水，看到尿尿", s.st >= 3]],
        panel: (s) => H.btn("1. 泡進熱水", "run", "hot", { kind: s.st === 0 ? "orange" : "", disabled: s.run !== "" || s.st > 0 }) + H.btn("2. 泡進冷水", "run", "cold", { kind: s.st === 1 ? "orange" : "", disabled: s.run !== "" || s.st !== 1 }) + H.btn("3. 用熱水淋頭", "run", "pour", { kind: s.st === 2 ? "orange" : "", disabled: s.run !== "" || s.st !== 2 }) + H.pill(["肚子裡是空的，裝滿了空氣。", "空氣受熱膨脹，一部分從小洞跑出來。", "剩下的空氣遇冷收縮，把水吸進肚子。", "淋熱水後，肚子裡的空氣膨脹，把水擠出來！這是氣體的熱脹冷縮。"][s.st], s.st >= 3 ? "success" : ""),
      },
      {
        name: "硫酸銅變色", kicker: "步驟 2 · 燃燒匙加熱藍色晶體", title: "加熱後會變什麼顏色？再滴水呢？",
        round: "硫酸銅晶體", premise: (s) => (s.drop ? "滴水後：藍色" : s.heat >= 1 ? "無水硫酸銅：白色" : s.on ? "加熱中" : "含水硫酸銅：藍色"),
        svg: (s) => {
          const k = s.drop ? 0.05 : s.heat;
          const col = mix([40, 110, 230], [246, 247, 250], k);
          let g = D.line(300, 150, 470, 90, "#9fb4c0", 7) + D.path("M 196 140 Q 246 200 306 146 Z", "#9fb4c0", 4, { fill: "#7d95a3" });
          for (let i = 0; i < 16; i += 1) g += D.rect(208 + (i % 8) * 11, 126 + Math.floor(i / 8) * 11, 12, 11, col, { r: 2, s: mix([20, 60, 150], [190, 198, 208], k), sw: 1 });
          g += D.rect(232, 236, 36, 50, "#f3ead2", { r: 4 }) + D.line(250, 236, 250, 226, "#333", 3) + (s.on ? D.flame(250, 226, s.t, 1.2) : "");
          if (s.on) g += [0, 1, 2].map((i) => { const y = 108 - ((s.t * 26 + i * 24) % 70); return D.path(`M ${226 + i * 24} ${y} q 8 -8 0 -16 q -8 -8 0 -16`, "rgba(255,255,255,.55)", 3); }).join("") + D.text(110, 70, "跑出水蒸氣", { size: 17, fill: "#b7d3e3" });
          if (s.drop) g += D.path("M 250 40 q -14 24 0 34 q 14 -10 0 -34 Z", "#8fdcff", 2, { fill: "#8fdcff" }) + D.text(110, 70, "加水又變藍了！", { size: 18, fill: "#ffd84a" });
          return g;
        },
        anim: (s) => s.on,
        tasks: (s) => [["加熱到顏色完全改變", s.heat >= 1], ["滴水，看顏色變化", s.drop]],
        panel: (s) => H.row(H.btn(s.on ? "加熱中…" : "🔥 點燃蠟燭", "fire", null, { kind: "orange", disabled: s.on || s.heat >= 1 }), H.btn("💧 滴一滴水", "drop", null, { kind: "orange", disabled: s.heat < 1 || s.drop })) + H.pill(s.drop ? "白色的無水硫酸銅遇到水會變回藍色，所以可以用來檢驗水。" : s.heat >= 1 ? "藍色晶體吸熱、失去水，變成白色的無水硫酸銅。" : "藍色硫酸銅晶體裡含有水。"),
      },
    ],
    tick(s, dt) {
      if (s.run) {
        s.sec += dt * (s.run === "pour" ? 2.4 : 7);
        const end = { hot: 15, cold: 30, pour: 8 }[s.run];
        if (s.sec >= end) { s.st += 1; s.run = ""; s.sec = 0; return true; }
        return false;
      }
      if (s.on) { s.heat = Math.min(1, s.heat + dt / 4); if (s.heat >= 1) { s.on = false; return true; } }
      return false;
    },
    onStep(s) { s.run = ""; s.sec = 0; s.on = false; },
    acts: { run(s, k) { s.run = k; s.sec = 0; }, fire(s) { s.on = true; }, drop(s) { s.drop = true; } },
    quiz: [
      { q: "尿尿小童會尿尿，主要是利用？", opts: ["氣體的熱脹冷縮", "陶瓷會溶化", "水會往高處流"], a: 0, why: "淋熱水後，肚子裡的空氣膨脹，把水擠出來。", hint: "淋熱水時，肚子裡的什麼變大了？" },
      { q: "一般情況下，受熱時體積變化最明顯的是？", opts: ["固體", "液體", "氣體"], a: 2, why: "氣體最明顯，液體其次，固體最不明顯。", hint: "空氣、水、陶瓷，誰造成了噴水？" },
      { q: "加熱藍色硫酸銅晶體，這個過程是？", opts: ["吸熱，屬於化學變化", "放熱，屬於物理變化"], a: 0, why: "吸收熱量，藍色含水硫酸銅變成白色無水硫酸銅，是新物質。", hint: "有沒有持續加熱？有沒有變成不同的物質？" },
      { q: "怎麼知道一滴透明液體裡有沒有水？", opts: ["滴在白色無水硫酸銅上，看有沒有變藍", "用手摸摸看", "看它是不是透明"], a: 0, why: "無水硫酸銅遇水會變藍。", hint: "步驟 2 最後滴水發生什麼事？" },
    ],
    win: "凹掉的乒乓球泡熱水會鼓起來，也是同樣的道理。",
  });
})(window);
