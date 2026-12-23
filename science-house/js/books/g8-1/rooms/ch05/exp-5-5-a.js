/**
 * exp-5-5-a.js｜5-5 探究實作 1、4：熱傳導與熱輻射（講義 P.24、P.28）
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const rod = (k, t) => 25 + (k === "metal" ? 33 : 3) * (1 - Math.exp(-t * 0.9));
  const cloth = (k, t) => 25 + (k === "black" ? 6 : 2.4) * t;

  define({
    id: "g8-1-exp-5-5-a",
    code: "CH5 · 5-5A",
    title: "探究實作｜熱傳導與熱輻射",
    subtitle: "對應講義 P.24、P.28｜金屬棒和玻璃棒、黑布和白布，誰升溫比較快？",
    state: () => ({ a: 0, aOn: false, gun: {}, b: 0, bOn: false, guess: "" }),
    steps: [
      {
        name: "熱傳導", kicker: "步驟 1 · 兩根棒子插進熱水", title: "過 3 分鐘，用額溫槍量同樣高度",
        round: "杯口蓋鋁箔紙", premise: (s) => `${s.a.toFixed(1)} 分鐘`,
        svg: (s) => {
          const hot = (k) => { const v = (rod(k, s.a) - 25) / 33; return `rgb(${Math.round(170 + 80 * v)},${Math.round(185 - 80 * v)},${Math.round(195 - 130 * v)})`; };
          let g = D.beaker(150, 150, 220, 126, 0.78, "rgba(255,120,80,.5)") + D.rect(206, 40, 16, 218, s.a ? hot("metal") : "#aab9c3", { r: 6, s: "#6b7b85" }) + D.rect(298, 40, 16, 218, "rgba(200,240,255,.55)", { r: 6, s: "#cfe6f0" }) + D.rect(140, 140, 240, 12, "#dfe8ee", { r: 3 });
          g += D.text(214, 30, "金屬棒", { size: 16 }) + D.text(306, 30, "玻璃棒", { size: 16 });
          if (s.aOn) g += [0, 1, 2, 3].map((i) => D.circle(214, 250 - ((s.t * 80 + i * 50) % 200), 4, "#ffd84a")).join("");
          ["metal", "glass"].forEach((k, i) => {
            const x = i ? 420 : 100;
            if (s.gun[k]) g += D.line(i ? 400 : 122, 80, i ? 318 : 204, 80, "#ff4a4a", 2, 'stroke-dasharray="5 4"') + D.rect(x - 46, 62, 80, 38, "#12303a", { r: 8, s: "#fff" }) + D.text(x - 6, 88, `${rod(k, s.a).toFixed(0)}℃`, { size: 20, fill: "#7ee3bd" });
          });
          return g + D.text(260, 294, "熱水 80℃", { size: 15 });
        },
        anim: (s) => s.aOn,
        tasks: (s) => [["等 3 分鐘", s.a >= 3], ["量兩根棒子的溫度", Boolean(s.gun.metal && s.gun.glass)]],
        panel: (s) => H.btn(s.aOn ? "等待中…" : s.a >= 3 ? "已經 3 分鐘" : "插入熱水，開始計時", "a", null, { kind: "orange", disabled: s.aOn || s.a >= 3 }) + H.row(H.btn("🌡️ 量金屬棒", "gun", "metal", { disabled: s.a < 3 }), H.btn("🌡️ 量玻璃棒", "gun", "glass", { disabled: s.a < 3 })) + (s.gun.metal && s.gun.glass ? H.pill("金屬棒比較燙：熱沿著棒子從高溫處傳到低溫處，叫做熱傳導。金屬比玻璃容易導熱。", "success") : ""),
      },
      {
        name: "熱輻射", kicker: "步驟 2 · 黑布與白布包住溫度計", title: "靠近酒精燈 3 分鐘，誰升溫多？",
        round: "不可以太靠近火焰", premise: (s) => `${s.b.toFixed(1)} 分鐘`,
        svg: (s) => {
          let g = D.burner(260, 220, true, s.t) + (s.bOn ? [0, 1, 2].map((i) => { const r = 40 + ((s.t * 50 + i * 34) % 100); return D.path(`M ${260 - r} 170 q -8 20 0 40 M ${260 + r} 170 q 8 20 0 40`, `rgba(255,160,90,${D.n1(1 - r / 150)})`, 4); }).join("") : "");
          [["black", 90, "#22262a", "黑布"], ["white", 430, "#f7f5ee", "白布"]].forEach(([k, x, c, n]) => {
            g += D.thermo(x, 40, 160, (cloth(k, s.b) - 10) / 45) + D.rect(x - 17, 178, 34, 54, c, { r: 10, s: "#9fb4c0" }) + D.text(x, 262, n, { size: 17 }) + D.text(x + (k === "black" ? 62 : -62), 90, `${cloth(k, s.b).toFixed(1)}℃`, { size: 21, fill: "#ffd84a" });
          });
          return g;
        },
        anim: (s) => s.bOn || s.step === 1,
        tasks: (s) => [["先預測", s.guess !== ""], ["觀察 3 分鐘", s.b >= 3]],
        panel: (s) => `<div class="kit-q-title">你覺得哪一支上升比較多？</div>` + H.pick(s, "guess", [["black", "包黑布"], ["white", "包白布"]]) + H.btn(s.bOn ? "觀察中…" : "開始觀察 3 分鐘", "b", null, { kind: "orange", disabled: s.bOn || !s.guess || s.b >= 3 }) + (s.b >= 3 ? H.pill(`${s.guess === "black" ? "猜對了！" : "結果是黑布！"}深色物體比較容易吸收輻射熱。熱輻射不需要介質，太陽的熱就是這樣傳到地球的。`, "success") : ""),
      },
    ],
    tick(s, dt) {
      if (s.aOn) { s.a += dt * 0.8; if (s.a >= 3) { s.a = 3; s.aOn = false; return true; } }
      if (s.bOn) { s.b += dt * 0.8; if (s.b >= 3) { s.b = 3; s.bOn = false; return true; } }
      return false;
    },
    acts: { a(s) { s.aOn = true; }, gun(s, k) { s.gun[k] = true; }, b(s) { s.bOn = true; } },
    quiz: [
      { q: "鍋子用金屬做、握把用塑膠或木頭做，是因為？", opts: ["金屬導熱快，非金屬導熱慢", "金屬比較輕", "塑膠比較漂亮"], a: 0, why: "鍋身要快速傳熱，握把要避免燙手。", hint: "步驟 1 哪一根棒子比較燙？" },
      { q: "冬天同一個房間裡，金屬摸起來比木頭冰，兩者的溫度？", opts: ["金屬比較低", "木頭比較低", "相同"], a: 2, why: "溫度一樣，只是金屬導熱快，很快帶走手的熱。", hint: "放在同一個房間很久，會不會達到熱平衡？" },
      { q: "夏天想要涼快一點，適合穿哪種顏色的衣服？", opts: ["深色", "淺色"], a: 1, why: "淺色比較不容易吸收輻射熱。", hint: "黑布和白布，誰升溫比較慢？" },
      { q: "太陽的熱傳到地球，靠的是？", opts: ["傳導", "對流", "輻射"], a: 2, why: "太空幾乎是真空，只有輻射不需要介質。", hint: "太陽和地球之間有空氣嗎？" },
    ],
    win: "羽絨衣保暖，是因為裡面的空氣不容易導熱。",
  });
})(window);
