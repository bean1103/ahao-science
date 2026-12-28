/** exp-5-3.js｜5-3 熱縮片與衣料纖維（講義 P.18–21）｜熱縮片縮小、熱塑和熱固、燒纖維、纖維來源 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const GUN = [440, 90];
  const PLA = {
    items: [
      { name: "寶特瓶", g: "l", why: "遇熱會變形，可以回收再做成衣服。" },
      { name: "插座外殼", g: "n", why: "要耐熱，不能一熱就軟掉。" },
      { name: "塑膠袋", g: "l", why: "裝熱湯可能會熔化變形。" },
      { name: "炒菜鍋的握柄", g: "n", why: "握柄要耐熱，加熱也不容易變形。" },
      { name: "熱縮片", g: "l", why: "加熱會變軟、縮小。" },
      { name: "電路板", g: "n", why: "焊接的時候不能熔化。" },
      { name: "尼龍繩", g: "l", why: "尼龍是鏈狀聚合物，加熱會熔化。" },
    ],
    groups: [["l", "熱塑性（鏈狀）"], ["n", "熱固性（網狀）"]],
  };
  const F = {
    hair: ["頭髮", "#2a211b", "燒焦羽毛味", "捲曲，變成黑色小球，一捏就碎", 1],
    wool: ["羊毛", "#f6efe0", "燒焦羽毛味", "和頭髮一樣，因為都是蛋白質", 1],
    cot: ["棉線", "#a8b0b5", "燒紙的味道", "燒得很快，剩下灰白色的灰", 2],
    ny: ["尼龍線", "#e2544c", "刺鼻的塑膠味", "先熔化縮成一團，冷了變硬球", 3],
  };
  const FK = Object.keys(F);
  const FROM = {
    y: 400, size: 26,
    tags: [["pl", "植物纖維"], ["sy", "合成纖維"], ["an", "動物纖維"]],
    zones: [
      { k: "an", r: [6, 40, 166, 310], at: [89, 318], name: "羊毛、蠶絲", why: "它們是動物身上的蛋白質，燒起來像燒頭髮。" },
      { k: "pl", r: [177, 40, 166, 310], at: [260, 318], name: "棉、麻", why: "它們是植物的纖維素，燒起來像燒紙。" },
      { k: "sy", r: [348, 40, 166, 310], at: [431, 318], name: "尼龍、聚酯", why: "它們是石油做的，遇熱會熔化。" },
    ],
  };
  define({
    show: true,
    id: "g8-2-exp-5-3",
    code: "CH5 · 5-3",
    title: "探究實作｜熱縮片與衣料纖維",
    subtitle: "對應講義 P.18–21｜塑膠一加熱會怎樣？衣服是什麼做的？",
    state: () => ({ on: false, k: 0, f: "hair", fire: false, b: {}, from: K.newMatch(FROM) }),
    watch: ["gun", "f", "burn"],
    steps: [
      {
        name: "熱縮片",
        ask: "熱縮片加熱後，會變大還是變小？",
        guess: { opts: ["變大、變薄", "變小、變厚", "燒起來"], right: 1, why: "它是熱塑性塑膠，加熱變軟後縮回原來的樣子，面積變小，厚度變厚。" },
        say: (s) => (s.k >= 1 ? "面積<b>變小</b>，但是<b>變厚</b>了，質量不變" : s.on ? "變軟、捲起來，正在<b>縮小</b>" : "把<b>熱風槍</b>拖到熱縮片上"),
        svg: (s) => {
          const z = 1 - 0.58 * s.k;
          const wob = s.on ? Math.sin(s.t * 12) * 5 * (1 - s.k) : 0;
          let g = A.defs + A.table(330) + `<ellipse cx="200" cy="300" rx="190" ry="34" fill="#e9dcc0" stroke="${C.ink}" stroke-width="3"/>`;
          g += `<g transform="translate(200 ${D.n1(296 - 100 * z)}) scale(${D.n1(z * 100) / 100}) rotate(${D.n1(wob)})">${D.rect(-130, -86, 260, 176, "rgba(255,255,255,.92)", { r: 16, s: C.ink, sw: 4 })}${D.circle(-96, -56, 12, "#e9dcc0", { s: C.ink, sw: 3 })}<path d="M 0 -58 L 18 -18 L 62 -16 L 27 10 L 40 54 L 0 28 L -40 54 L -27 10 L -62 -16 L -18 -18 Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="4"/></g>`;
          if (s.on) g += [0, 1, 2].map((i) => D.path(`M ${330 - i * 6} ${140 + i * 30} q -22 -10 -44 6`, C.orange, 5)).join("");
          const gun = (x, y) => D.path(`M ${x - 64} ${y - 22} L ${x + 20} ${y - 34} Q ${x + 54} ${y - 30} ${x + 54} ${y} Q ${x + 54} ${y + 28} ${x + 20} ${y + 30} L ${x - 64} ${y + 18} Z`, C.ink, 4, { fill: C.orange }) + D.rect(x + 8, y + 26, 34, 62, "#8c4a1e", { r: 8, s: C.ink, sw: 3 });
          g += s.on || s.k >= 1 ? gun(410, 150) : A.item(s, "gun", GUN, [130, 130], (x, y) => gun(x, y - 16));
          return g + A.text(130, 372, "長度", { size: 25, fill: C.soft }) + A.text(130, 410, `${(10 - 5.8 * s.k).toFixed(1)} 公分`, { size: 32, fill: C.orange }) + A.text(380, 372, "厚度", { size: 25, fill: C.soft }) + A.text(380, 410, `${(0.3 + 1.4 * s.k).toFixed(1)} 公釐`, { size: 32, fill: C.teal });
        },
        anim: (s) => s.on,
        hand: () => [436, 110, -150, 80],
        drags: { gun: A.drop("gun", GUN, [60, 60, 330, 260], (s) => { if (s.k < 1) s.on = true; }) },
        tasks: (s) => [["加熱到完全縮小", s.k >= 1]],
        panel: (s) => H.btn("用熱風槍加熱", "gun", null, { kind: "orange", disabled: s.on || s.k >= 1 }) + H.desc("長度和厚度是模擬數字。真的操作時，熱風槍約 180～200℃，要戴手套。"),
      },
      A.sortStep("pla", PLA, { name: "熱塑還是熱固", ask: "這種塑膠加熱會熔化變形嗎？", bin: 280, lh: 38, done: "<b>鏈狀</b>加熱會熔化，可回收；<b>網狀</b>不會" }),
      {
        name: "燒燒看纖維",
        ask: "羊毛燒起來，味道最像哪一個？",
        guess: { opts: ["頭髮", "紙", "塑膠"], right: 0, why: "羊毛和頭髮都是蛋白質，燒起來有燒焦羽毛的臭味。" },
        say: (s) => (s.b[s.f] >= 1 ? `${F[s.f][2]}：<b>${F[s.f][3]}</b>` : s.fire ? "看它<b>怎麼燒</b>" : "點<b>打火機</b>，燒燒看"),
        svg: (s) => {
          const [, c, sm, , ty] = F[s.f];
          const k = s.b[s.f] || 0;
          let g = A.defs + K.chips("f", FK.map((q) => [q, F[q][0]]), s.f, Object.fromEntries(FK.map((q) => [q, s.b[q] >= 1])), 8) + A.table(410);
          const end = 380 - 190 * k;
          g += D.line(30, 170, 110, 180, "#b3c4cd", 13) + D.line(30, 196, 110, 186, "#b3c4cd", 13);
          g += [0, 1, 2, 3].map((i) => D.path(`M 100 ${176 + i * 5} Q ${D.n1((100 + end) / 2)} ${D.n1(160 + i * 12 + 6 * Math.sin(s.t * 2 + i))} ${D.n1(end)} ${180 + i * 3}`, c, s.f === "hair" ? 3 : 7)).join("");
          if (k > 0) g += ty === 2 ? Array.from({ length: Math.round(16 * k) }, (_, i) => D.circle(end + 8 + D.rnd(i, 1) * 100 * k, 382 - D.rnd(i, 2) * 14, 6, "#c9cdd0")).join("") : D.circle(end, 184, ty === 3 ? 16 + 10 * k : 10 + 7 * k, ty === 3 ? "#8f2f2a" : "#17191b", { s: "#5a6b74", sw: 2 });
          if (s.fire) g += A.flame(end + 14, 184, s.t, ty === 2 ? 1.7 : 1.1) + K.smoke(end + 10, 130, s.t, ty === 3 ? "#6d7478" : "#dfe6ea", 4);
          g += `<g data-act="burn">${A.hit(400, 200, 110, 200)}${s.fire ? A.flame(452, 268, s.t, 1) : ""}${D.rect(436, 270, 32, 24, "#dbe6ec", { r: 4, s: C.ink, sw: 3 })}${D.rect(426, 292, 52, 108, C.orange, { r: 9, s: C.ink, sw: 4 })}</g>`;
          return g + (k >= 1 ? A.tag(190, 312, sm, "orange", { size: 30 }) : "");
        },
        anim: (s) => s.fire,
        hand: () => [452, 340, 0, -12],
        sub: (s) => H.table(["纖維", "味道"], FK.map((k) => [F[k][0], s.b[k] >= 1 ? F[k][2] : "—"])),
        tasks: (s) => [[`四種都燒過（${FK.filter((k) => s.b[k] >= 1).length}/4）`, FK.every((k) => s.b[k] >= 1)]],
        panel: (s) => H.pick(s, "f", FK.map((k) => [k, `${s.b[k] >= 1 ? "✓ " : ""}${F[k][0]}`])) + H.btn("點火", "burn", null, { kind: "orange", disabled: s.fire || s.b[s.f] >= 1 }),
      },
      K.match("from", FROM, {
        name: "纖維從哪裡來",
        ask: "這些布料，是動物、植物還是合成的？",
        first: "把<b>名牌</b>拖到布料下面",
        done: "天然纖維來自動植物，<b>合成纖維</b>來自石油",
        task: "貼好三種來源",
        draw: (s) => A.defs + [["羊毛、蠶絲", "#f3e7cd", 89], ["棉、麻", "#dfe9ec", 260], ["尼龍、聚酯", "#f2a09a", 431]].map(([n, c, x], i) => D.path(`M ${x - 40} 90 L ${x - 74} 120 L ${x - 54} 152 L ${x - 44} 144 L ${x - 44} 236 L ${x + 44} 236 L ${x + 44} 144 L ${x + 54} 152 L ${x + 74} 120 L ${x + 40} 90 Q ${x} 116 ${x - 40} 90 Z`, C.ink, 4, { fill: c }) + A.text(x, 278, n, { size: 26 }) + A.text(x, 60, ["像燒頭髮", "像燒紙", "熔化縮球"][i], { size: 23, fill: C.soft }) + (s.from.ok[["an", "pl", "sy"][i]] ? "" : D.rect(x - 70, 296, 140, 44, "none", { r: 12, s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' }))).join(""),
      }),
    ],
    sorters: { pla: PLA },
    tick(s, dt) {
      if (s.step === 0 && s.on) { s.k = Math.min(1, s.k + dt / 3.5); if (s.k >= 1) { s.on = false; return true; } }
      if (s.step === 2 && s.fire) { s.b[s.f] = Math.min(1, (s.b[s.f] || 0) + dt / (s.f === "cot" ? 1.6 : 2.6)); if (s.b[s.f] >= 1) { s.fire = false; return true; } }
      return false;
    },
    acts: Object.assign({
      gun(s) { if (s.k < 1) s.on = true; },
      f(s, k) { s.f = k; s.fire = false; },
      burn(s) { if (!(s.b[s.f] >= 1)) s.fire = true; },
    }, K.matchActs("from", FROM)),
    quiz: [
      { q: "加熱會熔化變形、可以回收再利用的塑膠是？", opts: ["熱塑性（鏈狀）", "熱固性（網狀）"], a: 0, why: "寶特瓶、塑膠袋都是。", hint: "熱縮片是哪一種？", at: 0 },
      { q: "鍋子的握柄要用熱固性塑膠，是因為？", opts: ["比較便宜", "加熱不容易熔化變形", "比較軟"], a: 1, why: "網狀結構比較耐熱。", hint: "握柄軟掉會發生什麼事？", at: 1 },
      { q: "一塊布燒起來有燒頭髮的臭味，它可能是？", opts: ["棉", "羊毛", "尼龍"], a: 1, why: "羊毛是蛋白質纖維。", hint: "看步驟 3 的紀錄表。", at: 2 },
      { q: "棉花的主要成分是？", opts: ["纖維素", "蛋白質", "石油"], a: 0, why: "棉和麻都是植物的纖維素。", hint: "棉花來自動物還是植物？", at: 3 },
    ],
    win: "看加熱的樣子、聞燃燒的味道，就能認出材料。",
  });
})(window);
