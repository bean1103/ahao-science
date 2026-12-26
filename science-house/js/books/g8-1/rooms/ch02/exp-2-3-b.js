/**
 * exp-2-3-b.js｜2-3 探究實作二：粗鹽純化（講義 P.59）｜看圖動手版
 * 加水、拖玻棒攪拌 → 放濾紙、放玻棒再倒 → 點酒精燈蒸乾
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const salt = (x, y, w, h, n) => Array.from({ length: Math.max(0, n) }, (_, i) => D.rect(x + D.rnd(i, 0) * w, y + D.rnd(i, 1) * h, 10, 10, "#fff", { r: 2, s: "#9fb4c0", sw: 1.5 })).join("");
  const sand = (x, y, w, h, n) => Array.from({ length: Math.max(0, n) }, (_, i) => D.circle(x + D.rnd(i, 2) * w, y + D.rnd(i, 3) * h, 6, "#b5854a", { s: "#5f411d", sw: 1.5 })).join("");
  const JUG = [440, 110];
  const PAPER = [82, 90];
  const ROD = [82, 250];
  const CUP = [434, 120];
  const smallCup = (x, y, k) => A.water(x - 52, 104, y + 46 - 76 * k, y + 46) + sand(x - 42, y + 32, 80, 8, 10) + A.glass(x - 52, 104, y - 50, y + 46);
  const pour = (s) => { if (!s.fold || s.pouring || s.pour >= 4) return; if (s.rod) { s.bad = false; s.pouring = true; } else s.bad = true; };

  define({
    show: true,
    id: "g8-1-exp-2-3-b",
    code: "CH2 · 2-3B",
    title: "探究實作｜粗鹽純化",
    subtitle: "對應講義 P.59｜食鹽混到細砂，怎麼把乾淨的鹽拿回來？",
    state: () => ({ water: false, stir: 0, rx: 260, fold: false, rod: false, pour: 0, pouring: false, bad: false, heat: false, dry: 0 }),
    watch: ["water", "stir", "fold", "rod", "pour", "heat"],
    steps: [
      {
        name: "溶解",
        ask: "加水攪一攪，誰會不見？",
        guess: { opts: ["食鹽", "細砂", "兩個都不見"], right: 0, why: "食鹽溶在水裡，看不見但還在；細砂不溶於水，沉在杯底。" },
        say: (s) => (!s.water ? "把<b>水</b>拖進杯子" : s.stir < 3 ? "左右拖<b>玻棒</b>，攪一攪" : "食鹽<b>溶解</b>了，只剩砂子看得見"),
        svg: (s) => {
          const k = Math.min(1, s.stir / 3);
          let g = A.defs + A.table(414);
          if (s.water) g += A.water(130, 260, 210, 410);
          g += sand(150, 376, 212, 20, 44) + salt(150, 336, 206, 52, Math.round(34 * (1 - k)));
          if (s.water) g += `<g data-drag="stir">${A.hit(s.rx - 46, 20, 100, 370)}${D.line(s.rx + 34, 34, s.rx, 380, "#dff3ff", 13)}${D.line(s.rx + 30, 40, s.rx, 372, "#fff", 3)}</g>`;
          g += A.glass(130, 260, 120, 410);
          if (!s.water) g += A.item(s, "water", JUG, [116, 74], (x, y) => A.jar(x, y, "水", "#4db9ee"));
          return g + salt(24, 212, 1, 1, 1) + A.text(84, 226, "食鹽", { size: 25 }) + sand(29, 260, 1, 1, 1) + A.text(84, 268, "細砂", { size: 25, fill: "#e0ac6b" });
        },
        hand: (s) => (s.water ? [600, 600, 0, 0] : [444, 130, -160, 130]),
        drags: {
          water: A.drop("water", JUG, [110, 60, 300, 350], (s) => { s.water = true; }),
          stir: { start(s, x) { s.gx = x - s.rx; }, move(s, x) { const n = Math.max(160, Math.min(350, x - s.gx)); s.stir = Math.min(3, s.stir + Math.abs(n - s.rx) / 300); s.rx = n; } },
        },
        tasks: (s) => [["加水", s.water], ["攪拌到食鹽溶解", s.stir >= 3]],
        panel: (s) => H.row(H.btn("加水", "water", null, { disabled: s.water }), H.btn("攪拌", "stir", null, { disabled: !s.water || s.stir >= 3 })),
      },
      {
        name: "過濾",
        ask: "溶液要怎麼倒，才不會濺出來？",
        guess: { opts: ["直接快快倒", "沿著玻棒慢慢倒"], right: 1, why: "玻棒引導水流到濾紙上。砂子比孔洞大，留在濾紙；鹽水穿過去。" },
        say: (s) => (s.pour >= 4 ? "<b>砂子</b>留在濾紙上，<b>鹽水</b>流下去了" : s.pouring ? "看漏斗下面，流出來的是<b>什麼</b>？" : s.bad ? "<b>濺出來了！</b>先把玻棒放好再倒" : !s.fold ? "先把<b>濾紙</b>拖進漏斗" : s.rod ? "把<b>杯子</b>拖過去倒" : "放好玻棒再倒。直接倒會怎樣？"),
        svg: (s) => {
          const k = Math.min(1, s.pour / 4);
          let g = A.defs + A.table(418) + D.line(352, 414, 352, 150, "#8aa3b0", 9) + D.line(352, 206, 306, 206, "#8aa3b0", 8);
          if (s.fold) g += D.path("M 178 156 L 326 156 L 252 246 Z", "#a89c78", 2.5, { fill: "#fffaf0" });
          if (k > 0) g += sand(228, 190, 40, 32, Math.round(26 * k)) + (s.pouring ? D.path("M 194 170 L 310 170 L 262 226 L 242 226 Z", "none", 0, { fill: "rgba(77,185,238,.6)" }) + D.circle(252, 310 + ((s.t * 90) % 40), 6, "#9fe0ff") : "");
          g += D.path("M 162 144 L 342 144 L 262 250 L 262 306 L 244 316 L 244 250 Z", C.line, 5, { fill: "rgba(255,255,255,.1)" });
          g += A.water(182, 142, 414 - 72 * k, 414) + A.glass(182, 142, 324, 414);
          if (s.rod) g += D.line(196, 30, 244, 214, "#dff3ff", 11);
          const busy = s.pouring || s.pour >= 4;
          if (busy) g += `<g transform="rotate(-58 330 80)">${smallCup(330, 80, 0.75 * (1 - k) + 0.02)}</g>`;
          else g += A.item(s, "cup", CUP, [112, 110], (x, y) => smallCup(x, y, 0.75), !s.fold);
          if (!s.fold) g += A.item(s, "paper", PAPER, [120, 84], (x, y) => D.circle(x, y, 40, "#fffaf0", { s: "#8d8468", sw: 3 }) + D.path(`M ${x} ${y - 40} L ${x} ${y + 40} M ${x - 40} ${y} L ${x + 40} ${y}`, "#cfc4a4", 2) + A.text(x, y + 8, "濾紙", { size: 24, fill: C.ink }));
          if (!s.rod) g += A.item(s, "rod", ROD, [110, 60], (x, y) => D.line(x - 48, y + 18, x + 48, y + 18, "#dff3ff", 11) + A.text(x, y - 2, "玻棒", { size: 24 }), !s.fold);
          if (s.bad) g += Array.from({ length: 12 }, (_, i) => D.circle(150 + D.rnd(i, 0) * 210, 70 + D.rnd(i, 1) * 70, 7, "#8fdcff")).join("");
          if (k >= 1) g += A.tag(92, 208, "砂子", "orange", { size: 26 }) + A.tag(92, 380, "鹽水", "teal", { size: 26 });
          return g;
        },
        anim: (s) => s.pouring,
        hand: () => [86, 100, 160, 100],
        drags: {
          paper: A.drop("paper", PAPER, [160, 90, 190, 180], (s) => { s.fold = true; }),
          rod: A.drop("rod", ROD, [150, 40, 200, 240], (s) => { if (s.fold) { s.rod = true; s.bad = false; } }),
          cup: A.drop("cup", CUP, [150, 0, 220, 240], pour),
        },
        tasks: (s) => [["放好濾紙", s.fold], ["用對的方法倒完", s.pour >= 4]],
        panel: (s) => `<div class="kit-three">${H.btn("放濾紙", "fold", null, { active: s.fold })}${H.btn("放玻棒", "rod", null, { active: s.rod, disabled: !s.fold })}${H.btn("倒溶液", "pour", null, { disabled: !s.fold || s.pouring || s.pour >= 4 })}</div>`,
      },
      {
        name: "蒸發結晶",
        ask: "把鹽水蒸乾，會剩下什麼？",
        guess: { opts: ["什麼都沒有", "白色的食鹽", "砂子"], right: 1, why: "水變成水蒸氣跑掉，食鹽留下來。古人曬海水製鹽也是這樣。" },
        say: (s) => (s.dry >= 1 ? "白色的<b>食鹽結晶</b>回來了" : s.heat ? "水變成<b>水蒸氣</b>跑掉了" : "點一下<b>酒精燈</b>，開始加熱"),
        svg: (s) => {
          const lv = 1 - s.dry;
          const y = 214 - lv * 50;
          const half = 34 + lv * 78;
          let g = A.defs + A.table(418) + A.stand(260, 236, 260, 414);
          if (lv > 0.03) g += D.path(`M ${260 - half} ${y} Q 260 ${226 + lv * 22} ${260 + half} ${y} Z`, "none", 0, { fill: "url(#baWater)" }) + `<ellipse cx="260" cy="${D.n1(y)}" rx="${D.n1(half)}" ry="7" fill="#bdeaff"/>`;
          if (s.dry > 0.3) g += salt(200, 190, 108, 22, Math.round((s.dry - 0.3) * 60));
          g += D.path("M 130 142 Q 150 230 260 232 Q 370 230 390 142", "#fff", 8);
          if (s.heat) g += A.steam(220, 130, s.t) + A.steam(300, 120, s.t + 0.6) + A.bubbles(200, 120, y, 216, s.t, 10);
          g += `<g data-act="heat">${A.hit(190, 270, 140, 140)}${A.burner(260, 346, s.heat, s.t).replace(/scale\(0.78/, "scale(1.1")}</g>`;
          return g + (s.dry >= 1 ? A.tag(260, 84, "食鹽結晶", "orange", { size: 32 }) : "");
        },
        anim: (s) => s.heat,
        hand: () => [264, 376, 0, -12],
        tasks: (s) => [["把水完全蒸乾", s.dry >= 1]],
        panel: (s) => H.btn(s.heat ? "加熱中…" : s.dry >= 1 ? "已經蒸乾" : "點燃酒精燈", "heat", null, { kind: "orange", disabled: s.heat || s.dry >= 1 }),
      },
    ],
    tick(s, dt) {
      if (s.pouring) { s.pour += dt; if (s.pour >= 4) { s.pour = 4; s.pouring = false; return true; } }
      if (s.heat) { s.dry += dt / 5; if (s.dry >= 1) { s.dry = 1; s.heat = false; return true; } }
      return false;
    },
    acts: {
      water(s) { s.water = true; }, stir(s) { s.stir = Math.min(3, s.stir + 1); s.rx = s.rx > 260 ? 200 : 320; }, fold(s) { s.fold = true; }, rod(s) { s.rod = true; s.bad = false; }, pour,
      heat(s) { if (s.dry < 1) s.heat = true; },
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
