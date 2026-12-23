/**
 * exp-2-1-a.js｜2-1 探究實作 1、2：物理變化與化學變化（講義 P.42）
 * 撕紙 vs. 燒紙 → 對澄清石灰水吹氣 → 13 種變化分類
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const cfg = {
    groups: [["p", "物理變化"], ["c", "化學變化"]],
    items: [
      { name: "🔥 木頭燃燒", g: "c", why: "燒完變成灰燼和二氧化碳等新物質。" },
      { name: "👕 衣服沾染墨汁", g: "p", why: "墨汁和布都還是原來的物質。" },
      { name: "♨️ 水加熱變成水蒸氣", g: "p", why: "只是狀態改變，還是水。" },
      { name: "🍬 糖溶解在水中", g: "p", why: "糖還是糖，只是分散在水裡。" },
      { name: "🪨 大理石遇到鹽酸冒泡", g: "c", why: "產生新物質二氧化碳。" },
      { name: "🔩 鐵生鏽", g: "c", why: "鐵變成新物質氧化鐵。" },
      { name: "🎆 煙火爆炸", g: "c", why: "火藥燃燒產生新物質。" },
      { name: "🌡️ 金屬熱脹冷縮", g: "p", why: "只有體積改變。" },
      { name: "🧴 雙氧水分解", g: "c", why: "產生氧氣和水。" },
      { name: "🌿 光合作用", g: "c", why: "二氧化碳和水變成葡萄糖和氧氣。" },
      { name: "❄️ 乾冰昇華", g: "p", why: "固態二氧化碳直接變成氣態，還是二氧化碳。" },
      { name: "🔌 銅線導電", g: "p", why: "銅線還是銅線。" },
      { name: "🧊 冰塊熔化", g: "p", why: "冰和水是同一種物質。" },
    ],
  };
  const paper = (x, y, w, h) => D.rect(x, y, w, h, "#fbf7ea", { r: 2, s: "#cbbf9d" }) + [14, 28, 42, 56].filter((d) => d < h - 8).map((d) => D.line(x + 10, y + d, x + w - 10, y + d, "#b7c7d1", 2)).join("");

  define({
    id: "g8-1-exp-2-1-a",
    code: "CH2 · 2-1A",
    title: "探究實作｜物理變化與化學變化",
    subtitle: "對應講義 P.42｜撕紙、燒紙、對石灰水吹氣，看有沒有產生新物質",
    state: () => ({ torn: false, burn: 0, burning: false, blow: 0 }),
    sorters: { chg: cfg },
    steps: [
      {
        name: "撕紙與燒紙", kicker: "步驟 1 · 同樣一張紙，兩種變化", title: "撕開和燃燒有什麼不同？",
        round: "紙張實驗", premise: "燃燒請在老師陪同下進行",
        svg: (s) => {
          let g = D.text(130, 34, "撕開", { size: 18 }) + D.text(390, 34, "燃燒", { size: 18 }) + D.line(260, 20, 260, 280, "rgba(255,255,255,.2)", 2);
          g += s.torn ? `<g transform="rotate(-10 80 130)">${paper(48, 90, 64, 90)}</g><g transform="rotate(12 180 130)">${paper(146, 96, 64, 90)}</g>` + D.text(130, 240, "還是紙，只是變小", { fill: "#7ee3bd", size: 17 }) : paper(66, 84, 128, 90);
          const b = Math.min(1, s.burn / 3);
          g += D.rect(310, 200, 160, 14, "#8b9aa4", { r: 6 });
          if (b < 1) g += `<g transform="translate(0 ${D.n1(b * 60)}) ">${paper(326, 104, 128, 96 * (1 - b) + 0.1)}</g>`;
          if (s.burning) g += D.flame(360, 200, s.t, 1.6) + D.flame(396, 200, s.t + 1, 2) + D.flame(430, 200, s.t + 2, 1.5);
          if (b >= 1) g += [0, 1, 2, 3, 4, 5, 6].map((i) => D.circle(340 + i * 17, 196 - (i % 3) * 5, 9, i % 2 ? "#4b4b4b" : "#6a6a6a")).join("") + D.text(390, 240, "變成灰燼和氣體", { fill: "#ffb494", size: 17 });
          return g;
        },
        anim: (s) => s.burning,
        tasks: (s) => [["撕開紙張", s.torn], ["點燃紙張，看燒完剩什麼", s.burn >= 3]],
        panel: (s) => H.row(H.btn("✋ 撕開", "tear", null, { disabled: s.torn, kind: "orange" }), H.btn("🔥 點火", "fire", null, { disabled: s.burn > 0, kind: "orange" })) + (s.torn && s.burn >= 3 ? H.pill("撕開沒有產生新物質，是物理變化；燃燒產生灰燼和二氧化碳等新物質，是化學變化。", "success") : ""),
      },
      {
        name: "石灰水吹氣", kicker: "步驟 2 · 用吸管對澄清石灰水吹氣", title: "多吹幾口，觀察顏色",
        round: "澄清石灰水", premise: "只能吹，不可以吸",
        svg: (s) => {
          const k = Math.min(1, s.blow / 5);
          const bub = s.blow ? [0, 1, 2, 3, 4, 5].map((i) => D.circle(250 + ((i * 23) % 60) - 14, 236 - ((i * 31 + s.blow * 17) % 100), 4 + (i % 3) * 2, "none", { s: "#fff" })).join("") : "";
          return D.beaker(180, 80, 160, 190, 0.72, `rgba(${Math.round(150 + 95 * k)},${Math.round(205 + 40 * k)},${Math.round(230 + 12 * k)},${D.n1(0.35 + 0.6 * k)})`) + D.line(300, 20, 256, 244, "#ff9db0", 8) + bub + D.text(90, 160, k >= 1 ? "白色混濁" : k > 0 ? "開始變白…" : "透明澄清", { size: 18, fill: k >= 1 ? "#ffd84a" : "#b7d3e3" }) + D.text(420, 40, "呼出的氣體", { size: 15 }) + D.text(420, 62, "含有二氧化碳", { size: 15 });
        },
        tasks: (s) => [["吹到石灰水出現明顯變化", s.blow >= 5]],
        panel: (s) => H.btn(`💨 吹一口氣（${Math.min(5, s.blow)}/5）`, "blow", null, { kind: "orange", disabled: s.blow >= 5 }) + (s.blow >= 5 ? H.pill("二氧化碳和石灰水反應，產生不溶於水的白色物質（碳酸鈣），有新物質，是化學變化。", "success") : ""),
      },
      {
        name: "變化分類", kicker: "步驟 3 · 判斷依據：有沒有產生新物質", title: "把 13 種變化分成兩類",
        round: "分類卡片", premise: (s) => `已完成 ${Object.keys(s.sort_chg.done).length} / 13`,
        svg: (s) => {
          const col = (x, g, t, c) => D.rect(x, 24, 232, 262, "rgba(255,255,255,.07)", { r: 12, s: c }) + D.text(x + 116, 50, t, { fill: c, size: 17 }) + cfg.items.map((it, i) => [it, i]).filter(([it, i]) => it.g === g && s.sort_chg.done[i]).map(([it], n) => D.text(x + 116, 80 + n * 29, it.name, { size: 16 })).join("");
          return col(16, "p", "物理變化", "#7ee3bd") + col(272, "c", "化學變化", "#ffb494");
        },
        tasks: (s) => [["13 張卡片全部分類正確", H.sorted(s, "chg")]],
        panel: (s) => H.sorter(s, "chg", cfg),
      },
    ],
    tick(s, dt) {
      if (!s.burning) return false;
      s.burn += dt;
      if (s.burn >= 3) { s.burn = 3; s.burning = false; return true; }
      return false;
    },
    acts: { tear(s) { s.torn = true; }, fire(s) { s.burning = true; s.burn = 0.01; }, blow(s) { s.blow += 1; } },
    quiz: [
      { q: "判斷是不是化學變化，最重要的依據是？", opts: ["形狀有沒有改變", "有沒有產生新物質", "溫度有沒有改變"], a: 1, why: "產生新物質才是化學變化。", hint: "撕紙的形狀變了，它是化學變化嗎？" },
      { q: "對澄清石灰水吹氣後變混濁，屬於？", opts: ["化學變化", "物理變化"], a: 0, why: "產生了新的白色物質碳酸鈣。", hint: "白色的東西是本來就有的嗎？" },
      { q: "「水加熱變成水蒸氣」為什麼是物理變化？", opts: ["因為需要加熱", "因為看不見水蒸氣", "因為水蒸氣還是水，只是狀態改變"], a: 2, why: "三態變化沒有產生新物質。", hint: "水蒸氣遇冷會變回什麼？" },
    ],
    win: "看到變化，先問：有新物質嗎？",
  });
})(window);
