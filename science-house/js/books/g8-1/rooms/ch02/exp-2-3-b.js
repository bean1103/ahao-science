/**
 * exp-2-3-b.js｜2-3 探究實作二：粗鹽純化（講義 P.59）
 * 加水溶解 → 沿玻棒過濾 → 蒸發結晶
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const salt = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => D.rect(x + ((i * 0.618) % 1) * w, y + ((i * 0.37 + 0.2) % 1) * h, 6, 6, "#fff", { r: 1, s: "#9fb4c0", sw: 0.8 })).join("");
  const sand = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => D.circle(x + ((i * 0.713) % 1) * w, y + ((i * 0.53 + 0.1) % 1) * h, 4, "#b5854a", { s: "#6b4a22", sw: 0.8 })).join("");

  define({
    id: "g8-1-exp-2-3-b",
    code: "CH2 · 2-3B",
    title: "探究實作｜粗鹽純化",
    subtitle: "對應講義 P.59｜食鹽混到細砂，怎麼把乾淨的鹽拿回來？",
    state: () => ({ water: false, stir: 0, fold: false, rod: "", pour: 0, pouring: false, bad: false, heat: false, dry: 0 }),
    steps: [
      {
        name: "溶解", kicker: "步驟 1 · 利用溶解度不同", title: "加入 20 mL 的水並攪拌",
        round: "食鹽＋細砂", premise: (s) => (s.stir >= 3 ? "食鹽溶解了，砂子沒有" : "混合物"),
        svg: (s) => {
          const lv = s.water ? 0.62 : 0.0;
          let g = D.beaker(170, 60, 180, 200, lv, `rgba(150,205,230,${s.stir >= 3 ? 0.45 : 0.6})`);
          g += sand(184, 226, 146, 24, 28);
          g += s.stir >= 3 ? salt(190, 150, 140, 70, 0) + D.text(260, 180, "食鹽溶在水裡，看不見", { size: 16, fill: "#eaf4f9" }) : salt(184, 210, 146, 36, 26 - s.stir * 8);
          if (s.water) { const dx = [0, 26, -26, 0][Math.min(3, s.stir)]; g += D.line(300 + dx, 20, 246 + dx, 244, "#dff3ff", 7); }
          return g + D.text(440, 210, "□ 食鹽", { fill: "#fff" }) + D.text(440, 236, "● 細砂", { fill: "#d9a565" });
        },
        tasks: (s) => [["加水", s.water], ["用玻棒攪拌到食鹽溶解", s.stir >= 3]],
        panel: (s) => H.row(H.btn("加入 20 mL 水", "water", null, { disabled: s.water, kind: "orange" }), H.btn(`攪拌（${s.stir}/3）`, "stir", null, { disabled: !s.water || s.stir >= 3, kind: "orange" })),
      },
      {
        name: "過濾", kicker: "步驟 2 · 利用顆粒大小不同", title: "用濾紙把砂子留下來",
        round: "過濾裝置", premise: "濾紙邊緣要低於漏斗",
        svg: (s) => {
          const k = Math.min(1, s.pour / 4);
          let g = D.line(60, 280, 460, 280, "#9fb4c0", 4) + D.line(400, 280, 400, 60, "#9fb4c0", 6) + D.line(400, 110, 318, 110, "#9fb4c0", 5);
          g += D.path("M 190 96 L 330 96 L 272 176 L 272 226 L 262 232 L 262 176 L 250 176 Z", "#cfe6f0", 3, { fill: "rgba(255,255,255,.08)" });
          if (s.fold) g += D.path("M 200 100 L 320 100 L 261 172 Z", "#e8e2cf", 2, { fill: "rgba(255,252,240,.9)" });
          if (k > 0 && !s.bad) g += sand(240, 126, 38, 24, Math.round(22 * k)) + (s.pouring ? D.path("M 212 108 L 308 108 L 268 158 L 254 158 Z", "none", 0, { fill: "rgba(120,195,230,.55)" }) + D.circle(264, 234 + ((s.t * 60) % 26), 3, "#9fe0ff") : "");
          g += D.beaker(196, 210, 130, 68, k * 0.62, "rgba(150,205,230,.6)");
          if (s.rod === "yes") g += D.line(150, 20, 232, 128, "#dff3ff", 6);
          g += `<g transform="rotate(${s.pouring ? 62 : 20} 110 80)">${D.beaker(70, 40, 76, 82, 0.6 * (1 - k) + 0.05, "rgba(150,205,230,.7)")}</g>`;
          if (s.bad) g += D.text(260, 34, "水直接倒，濺出來或沖破濾紙了！", { fill: "#ff9a8a", size: 17 });
          if (k >= 1) g += D.text(436, 150, "濾紙上：砂子", { fill: "#d9a565", size: 15 }) + D.text(104, 250, "濾液：食鹽水", { fill: "#9fe0ff", size: 15 });
          return g;
        },
        anim: (s) => s.pouring,
        tasks: (s) => [["摺好濾紙放進漏斗", s.fold], ["用正確方法倒完溶液", s.pour >= 4]],
        panel: (s) => H.btn("摺濾紙放進漏斗", "fold", null, { active: s.fold }) + `<div class="kit-q-title" style="margin-top:12px">溶液要怎麼倒？</div>` + H.row(H.btn("沿著玻棒慢慢倒", "pour", "yes", { disabled: !s.fold || s.pouring || s.pour >= 4 }), H.btn("直接快速倒下去", "pour", "no", { disabled: !s.fold || s.pouring || s.pour >= 4 })) + (s.bad ? H.pill("改用玻棒引流，讓水沿著玻棒慢慢流到濾紙上。", "warn") : s.pour >= 4 ? H.pill("砂子比濾紙的孔洞大，留在濾紙上；溶解的食鹽很小，跟著水穿過去。", "success") : ""),
      },
      {
        name: "蒸發結晶", kicker: "步驟 3 · 水先沸騰跑掉", title: "加熱濾液，直到蒸乾",
        round: "蒸發皿", premise: (s) => (s.dry >= 1 ? "請等蒸發皿冷卻再觀察" : "三腳架＋陶瓷纖維網"),
        svg: (s) => {
          let g = D.line(150, 170, 370, 170, "#9fb4c0", 7) + D.line(168, 172, 146, 284, "#9fb4c0", 6) + D.line(352, 172, 374, 284, "#9fb4c0", 6) + D.rect(170, 160, 180, 8, "#d8d3c6");
          const lv = 34 * (1 - s.dry);
          g += D.path("M 184 112 Q 260 190 336 112", "#fff", 5, { fill: "rgba(255,255,255,.12)" });
          if (lv > 1) g += D.path(`M ${198 + (34 - lv) * 1.3} ${150 - lv * 0.8} Q 260 ${166 + lv * 0.2} ${322 - (34 - lv) * 1.3} ${150 - lv * 0.8} Z`, "none", 0, { fill: "rgba(120,195,230,.8)" });
          if (s.dry > 0.3) g += salt(228, 132, 62, 14, Math.round((s.dry - 0.3) * 40));
          g += D.burner(260, 226, s.heat, s.t);
          if (s.heat) g += [0, 1, 2].map((i) => { const y = 104 - ((s.t * 30 + i * 26) % 78); return D.path(`M ${230 + i * 30} ${y} q 10 -10 0 -20 q -10 -10 0 -20`, "rgba(255,255,255,.6)", 3); }).join("") + D.text(420, 60, "水蒸氣", { fill: "#b7d3e3", size: 16 });
          if (s.dry >= 1) g += D.text(260, 84, "白色的食鹽結晶！", { fill: "#ffd84a", size: 20 });
          return g;
        },
        anim: (s) => s.heat,
        tasks: (s) => [["把水完全蒸乾", s.dry >= 1]],
        panel: (s) => H.btn(s.heat ? "加熱中…" : s.dry >= 1 ? "已蒸乾" : "🔥 點燃酒精燈", "heat", null, { kind: "orange", disabled: s.heat || s.dry >= 1 }) + (s.dry >= 1 ? H.pill("得到乾淨的食鹽，這叫蒸發結晶法。古人曬海水製鹽也是同樣的方法。", "success") : ""),
      },
    ],
    tick(s, dt) {
      if (s.pouring) { s.pour += dt; if (s.pour >= 4) { s.pour = 4; s.pouring = false; return true; } }
      if (s.heat) { s.dry += dt / 5; if (s.dry >= 1) { s.dry = 1; s.heat = false; return true; } }
      return false;
    },
    acts: {
      water(s) { s.water = true; }, stir(s) { s.stir += 1; }, fold(s) { s.fold = true; },
      pour(s, v) { if (v === "no") { s.bad = true; s.rod = ""; } else { s.bad = false; s.rod = "yes"; s.pouring = true; } },
      heat(s) { s.heat = true; },
    },
    quiz: [
      { q: "過濾後，濾紙上留下的是？", opts: ["食鹽", "細砂", "食鹽和細砂"], a: 1, why: "細砂不溶於水，顆粒比濾紙孔洞大。", hint: "哪一種沒有溶解？" },
      { q: "過濾後的濾液裡有什麼？", opts: ["只有水", "食鹽和水", "細砂和水"], a: 1, why: "濾液蒸乾後出現食鹽，表示食鹽溶在水裡穿過了濾紙。", hint: "步驟 3 蒸乾後看到什麼？" },
      { q: "整個實驗的順序是？", opts: ["溶解 → 過濾 → 蒸發", "過濾 → 溶解 → 蒸發", "蒸發 → 溶解 → 過濾"], a: 0, why: "先溶解才能把鹽和砂分開。", hint: "沒有加水就過濾，砂和鹽會分開嗎？" },
      { q: "粗鹽純化過程中的變化，屬於？", opts: ["化學變化", "物理變化"], a: 1, why: "從頭到尾都是食鹽、砂和水，沒有新物質。", hint: "有沒有產生新物質？" },
    ],
    win: "混合物可以利用性質差異分離。",
  });
})(window);
