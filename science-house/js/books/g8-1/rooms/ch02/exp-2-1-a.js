/**
 * exp-2-1-a.js｜2-1 探究實作 1、2：物理變化與化學變化（講義 P.42）｜看圖動手版
 * 撕紙和燒紙 → 對澄清石灰水吹氣 → 把 13 種變化拖進箱子
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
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
  cfg.items.forEach((it) => { it.name = it.name.replace(/^\S+ /, ""); });
  const sheet = (x, y, w, h) => D.rect(x, y, w, h, "#fbf7ea", { r: 2, s: "#8d8468", sw: 2.5 }) + Array.from({ length: Math.max(0, Math.floor((h - 14) / 24)) }, (_, i) => D.line(x + 12, y + 22 + i * 24, x + w - 12, y + 22 + i * 24, "#b7c7d1", 3)).join("");
  const MATCH = [474, 372];

  define({
    show: true,
    id: "g8-1-exp-2-1-a",
    code: "CH2 · 2-1A",
    title: "探究實作｜物理變化與化學變化",
    subtitle: "對應講義 P.42｜撕紙、燒紙、對石灰水吹氣，看有沒有產生新物質",
    state: () => ({ torn: false, pull: 0, burn: 0, burning: false, blow: 0, puff: 0 }),
    sorters: { chg: cfg },
    watch: ["tear", "fire", "blow"],
    steps: [
      {
        name: "撕紙與燒紙",
        ask: "哪一張紙，會變成別的東西？",
        guess: { opts: ["撕開的紙", "燒掉的紙", "兩張都會"], right: 1, why: "燒完變成灰燼和氣體，是新物質，叫化學變化。撕開的還是紙，叫物理變化。" },
        say: (s) => (s.torn && s.burn >= 3 ? "左邊<b>還是紙</b>，右邊變成<b>灰燼和氣體</b>" : s.burning ? "看，紙正在變成<b>別的東西</b>" : !s.torn ? "把左邊那張紙的右半邊，<b>往外拉</b>" : "把<b>火柴</b>拖到右邊那張紙"),
        svg: (s) => {
          const b = Math.min(1, s.burn / 3);
          const dx = s.torn ? 34 : s.pull / 2;
          let g = A.defs + A.table(404) + D.line(260, 30, 260, 390, "rgba(255,255,255,.18)", 2, 'stroke-dasharray="4 8"');
          g += `<g transform="rotate(${-dx * 0.25} 90 240)">${sheet(48 - dx * 0.5, 130, 72, 200)}</g><g data-drag="tear" transform="rotate(${dx * 0.3} 180 240)">${A.hit(120 + dx, 110, 100, 240)}${sheet(120 + dx, 130, 72, 200)}</g>`;
          g += A.tag(130, 62, s.torn ? "還是紙" : "用手撕", s.torn ? "teal" : null, { size: 28 });
          g += D.rect(300, 372, 170, 14, "url(#baSteel)", { r: 7 }) + D.rect(340, 386, 90, 18, "#6d828e", { r: 5 });
          if (b < 1) g += sheet(314, 150 + 222 * b, 142, 222 * (1 - b));
          if (s.burning) g += [340, 385, 430].map((x, i) => A.flame(x, 368, s.t + i, 1.7 + (i % 2) * 0.5)).join("") + A.steam(385, 130, s.t);
          if (b >= 1) g += Array.from({ length: 16 }, (_, i) => D.circle(316 + i * 9.2, 366 - D.rnd(i, 2) * 14, 9, i % 2 ? "#4b4b4b" : "#777")).join("");
          g += A.tag(385, 62, b >= 1 ? "變成灰燼" : "用火燒", b >= 1 ? "orange" : null, { size: 28 });
          return g + (s.burn === 0 ? A.item(s, "match", MATCH, [70, 80], (x, y) => A.match(x, y, s.t)) : "");
        },
        anim: (s) => s.burning,
        hand: () => [156, 230, 56, 0],
        drags: {
          tear: { start(s, x) { s.gx = x; }, move(s, x) { if (!s.torn) s.pull = Math.max(0, Math.min(70, x - s.gx)); }, end(s) { if (s.pull > 26) s.torn = true; s.pull = 0; } },
          match: A.drop("match", MATCH, [290, 90, 190, 300], (s) => { if (!s.burn) { s.burning = true; s.burn = 0.01; } }),
        },
        tasks: (s) => [["撕開一張紙", s.torn], ["點燃一張紙，看剩下什麼", s.burn >= 3]],
        panel: (s) => H.row(H.btn("撕開", "tear", null, { disabled: s.torn }), H.btn("點火", "fire", null, { disabled: s.burn > 0 })),
      },
      {
        name: "石灰水吹氣",
        ask: "對澄清石灰水吹氣，會怎樣？",
        guess: { opts: ["變白、變混濁", "變成藍色", "沒有變化"], right: 0, why: "呼出的二氧化碳和石灰水反應，產生不溶於水的白色碳酸鈣，是新物質。" },
        say: (s) => (s.blow >= 5 ? "變成<b>白色混濁</b>，產生新物質了" : s.blow ? `開始變白了，再吹 <b>${5 - s.blow}</b> 口` : "點<b>吸管</b>吹一口氣，只能吹、不可以吸"),
        svg: (s) => {
          const k = Math.min(1, s.blow / 5);
          let g = A.defs + A.table(404);
          g += D.path("M 520 60 Q 430 40 416 110 L 400 134 L 416 142 L 414 160 Q 404 168 416 178 Q 420 206 470 200 L 520 220 Z", C.ink, 4, { fill: "#ffe3c2" }) + D.circle(456, 108, 7, C.ink);
          g += `<g data-act="blow">${A.hit(210, 60, 220, 330)}` + A.water(120, 220, 200, 400, `rgba(${Math.round(140 + 110 * k)},${Math.round(205 + 43 * k)},${Math.round(235 + 13 * k)},${D.n1(0.5 + 0.5 * k)})`) + D.path("M 412 162 L 330 150 L 244 372", "#ff8fa6", 11) + (s.puff > 0 ? A.bubbles(180, 120, 210, 370, s.t, 14) : "") + A.glass(120, 220, 130, 400) + "</g>";
          return g + A.tag(230, 66, k >= 1 ? "白色混濁" : k > 0 ? "變白中" : "透明", k >= 1 ? "orange" : null, { size: 28 }) + (s.puff > 0 ? A.text(470, 270, "呼～", { size: 34, fill: C.orange }) : "");
        },
        anim: (s) => s.puff > 0,
        hand: () => [300, 236, 0, -14],
        tasks: (s) => [["吹到石灰水明顯改變", s.blow >= 5]],
        panel: (s) => H.btn(`吹一口氣（${Math.min(5, s.blow)}/5）`, "blow", null, { kind: "orange", disabled: s.blow >= 5 }),
      },
      A.sortStep("chg", cfg, { name: "變化分類", ask: "有沒有變成新物質？", first: "沒有新物質放<b>左邊</b>，有新物質放<b>右邊</b>", lh: 29 }),
    ],
    tick(s, dt) {
      if (s.puff > 0) { s.puff = Math.max(0, s.puff - dt); return s.puff === 0; }
      if (!s.burning) return false;
      s.burn += dt;
      if (s.burn >= 3) { s.burn = 3; s.burning = false; return true; }
      return false;
    },
    acts: { tear(s) { s.torn = true; }, fire(s) { s.burning = true; s.burn = 0.01; }, blow(s) { if (s.blow < 5) { s.blow += 1; s.puff = 1.2; } } },
    quiz: [
      { q: "判斷是不是化學變化，最重要的依據是？", opts: ["形狀有沒有改變", "有沒有產生新物質", "溫度有沒有改變"], a: 1, why: "產生新物質才是化學變化。", hint: "撕紙的形狀變了，它是化學變化嗎？" },
      { q: "對澄清石灰水吹氣後變混濁，屬於？", opts: ["化學變化", "物理變化"], a: 0, why: "產生了新的白色物質碳酸鈣。", hint: "白色的東西是本來就有的嗎？" },
      { q: "「水加熱變成水蒸氣」為什麼是物理變化？", opts: ["因為需要加熱", "因為看不見水蒸氣", "因為水蒸氣還是水，只是狀態改變"], a: 2, why: "三態變化沒有產生新物質。", hint: "水蒸氣遇冷會變回什麼？" },
    ],
    win: "看到變化，先問：有新物質嗎？",
  });
})(window);
