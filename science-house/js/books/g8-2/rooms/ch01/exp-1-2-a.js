/** exp-1-2-a.js｜1-2 碳酸鈉與氯化鈣的反應（講義 P.8、13）｜混合前後秤重、離子換夥伴、質量總和 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const ION = {
    y: 400, size: 30,
    tags: [["na", "Na"], ["co", "CO₃"]],
    zones: [
      { k: "co", r: [10, 200, 250, 150], at: [196, 292], name: "和 Ca 配對", why: "Ca 會和 CO₃ 結合，變成不溶於水的白色沉澱。" },
      { k: "na", r: [262, 200, 250, 150], at: [450, 292], name: "和 Cl 配對", why: "Cl 和 Na 結合就是食鹽，溶在水裡看不見。" },
    ],
  };
  const box = (x, y, str, col) => D.rect(x - 44, y - 25, 88, 50, col, { r: 12, s: C.ink, sw: 3 }) + A.text(x, y + 10, str, { size: 28, fill: C.ink });
  const bag = (s, mixed) => {
    let g = K.bag(200, 60, 230, 224, "rgba(255,255,255,.1)", 0);
    if (!mixed) g += K.tube(156, 100, { h: 156, lv: 0.6, liq: "rgba(150,215,240,.75)" }) + K.tube(244, 100, { h: 156, lv: 0.6, liq: "rgba(150,215,240,.75)" });
    else g += D.path("M 92 196 Q 200 186 308 196 L 304 276 Q 200 290 98 276 Z", "none", 0, { fill: "rgba(235,242,244,.75)" }) + Array.from({ length: 30 }, (_, i) => D.circle(108 + D.rnd(i, 1) * 184, 262 - D.rnd(i, 2) * (60 * (1 - s.mix)) - (i % 3) * 5, 5, "#fff")).join("");
    return g;
  };
  define({
    show: true,
    id: "g8-2-exp-1-2-a",
    code: "CH1 · 1-2A",
    title: "探究實作｜碳酸鈉與氯化鈣的反應",
    subtitle: "對應講義 P.8、13｜出現沉澱以後，總質量會變嗎？",
    state: () => ({ w0: false, mixed: false, mix: 0, w1: false, ion: K.newMatch(ION), ca: 60, chk: false }),
    watch: ["mix", "weigh", "chk"],
    steps: [
      {
        name: "混合前後秤重",
        ask: "兩杯透明溶液混合，出現白色沉澱，會變重嗎？",
        guess: { opts: ["變重", "變輕", "不變"], right: 2, why: "沉澱是原來的原子重新組合出來的，原子沒有增加也沒有減少。" },
        say: (s) => (!s.w0 ? "先按<b>電子天平</b>，秤反應前的質量" : !s.mixed ? "再點<b>夾鏈袋</b>，把兩支試管倒過來混合" : !s.w1 ? "出現<b>白色沉澱</b>！再秤一次" : "反應前後都是 <b>84.6 g</b>"),
        svg: (s) => {
          let g = A.defs + A.table(408);
          g += `<g data-act="mix">${A.hit(70, 50, 260, 240)}${bag(s, s.mixed)}</g>`;
          g += `<g data-act="weigh">${A.hit(90, 300, 220, 110)}${D.rect(80, 288, 240, 12, "#dbe6ec", { r: 6, s: "#6d828e" })}${D.rect(96, 300, 208, 108, "url(#baSteel)", { r: 14 })}${D.rect(124, 318, 152, 58, C.ink, { r: 8 })}${A.text(200, 358, (s.mixed ? s.w1 : s.w0) ? "84.6 g" : "按一下", { size: 32, fill: C.teal })}</g>`;
          if (!s.mixed) g += A.text(120, 44, "碳酸鈉", { size: 25 }) + A.text(284, 44, "氯化鈣", { size: 25 });
          else g += A.tag(200, 38, "白色沉澱：碳酸鈣", "orange", { size: 25 });
          g += D.rect(360, 96, 150, 210, "rgba(255,255,255,.08)", { r: 16 }) + A.text(435, 134, "反應前", { size: 25, fill: C.soft }) + A.text(435, 176, s.w0 ? "84.6 g" : "？", { size: 32, fill: C.teal }) + A.text(435, 232, "反應後", { size: 25, fill: C.soft }) + A.text(435, 276, s.w1 ? "84.6 g" : "？", { size: 32, fill: C.orange });
          return g;
        },
        anim: (s) => s.mixed && s.mix < 1,
        hand: (s) => (s.w0 ? [200, 180, 0, -12] : [200, 350, 0, -12]),
        tasks: (s) => [["秤反應前的質量", s.w0], ["混合，產生沉澱", s.mixed], ["秤反應後的質量", s.w1]],
        panel: (s) => H.row(H.btn("秤一秤", "weigh", null, { kind: "orange", disabled: s.mixed ? s.w1 : s.w0 }), H.btn("倒過來混合", "mix", null, { disabled: !s.w0 || s.mixed })),
      },
      K.match("ion", ION, {
        name: "交換夥伴",
        ask: "誰和誰結合，會變成白色沉澱？",
        first: "把下面的 <b>Na</b> 和 <b>CO₃</b> 拖給新的夥伴",
        done: "只是<b>交換夥伴</b>，原子一個也沒少",
        draw: (s) => {
          let g = A.defs + A.text(260, 36, "反應前", { size: 25, fill: C.soft });
          g += box(76, 84, "Na", "#c9a6ff") + box(166, 84, "CO₃", "#ffd45e") + A.text(260, 96, "+", { size: 34 }) + box(354, 84, "Ca", "#8fdcff") + box(444, 84, "Cl", "#8fe08a") + A.text(120, 140, "碳酸鈉", { size: 25 }) + A.text(400, 140, "氯化鈣", { size: 25 });
          g += D.arrow(260, 134, 260, 186, C.orange, 7) + A.text(260, 222, "反應後", { size: 25, fill: C.soft });
          g += box(80, 292, "Ca", "#8fdcff") + box(334, 292, "Cl", "#8fe08a");
          if (!s.ion.ok.co) g += D.rect(146, 266, 100, 52, "none", { r: 12, s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' });
          if (!s.ion.ok.na) g += D.rect(400, 266, 100, 52, "none", { r: 12, s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' });
          return g + A.text(136, 350, s.ion.ok.co ? "碳酸鈣（白色沉澱）" : "？", { size: 25, fill: C.orange }) + A.text(400, 350, s.ion.ok.na ? "氯化鈉（溶在水裡）" : "？", { size: 25, fill: C.teal });
        },
      }),
      {
        name: "算沉澱的質量",
        ask: "加起來要相等，碳酸鈣有幾公克？",
        say: (s) => (s.chk ? (s.ca === 100 ? "106 + 111 = <b>100</b> + 117，兩邊都是 217" : s.ca > 100 ? "右邊<b>太重</b>了，再減一點" : "右邊<b>太輕</b>了，再加一點") : "調整右邊的<b>碳酸鈣</b>，讓天平平衡"),
        svg: (s) => {
          const r = Math.max(-1, Math.min(1, (s.ca - 100) / 60)) * 8;
          const pan = (x, a, b, c1, c2) => D.line(x, 96, x - 90, 200, "#b3c4cd", 3) + D.line(x, 96, x + 90, 200, "#b3c4cd", 3) + K.block(x - 46, 200, 88, 76, c1, a, 27) + K.block(x + 46, 200, 88, 76, c2, b, 27) + D.rect(x - 106, 200, 212, 14, "url(#baSteel)", { r: 7 });
          let g = A.defs + A.table(330) + D.path("M 236 330 L 260 96 L 284 330 Z", "#6d828e", 3, { fill: "url(#baSteel)" });
          g += `<g transform="translate(0 ${D.n1(-r * 4)})">${pan(130, "106", "111", "#c9a6ff", "#8fdcff")}${A.text(84, 246, "碳酸鈉", { size: 23 })}${A.text(178, 246, "氯化鈣", { size: 23 })}</g><g transform="translate(0 ${D.n1(r * 4)})">${pan(390, String(s.ca), "117", "#fff", "#8fe08a")}${A.text(344, 246, "碳酸鈣", { size: 23, fill: C.orange })}${A.text(440, 246, "氯化鈉", { size: 23 })}</g>`;
          g += `<g transform="rotate(${D.n1(r)} 260 92)">${D.rect(120, 84, 280, 14, "url(#baWood)", { r: 7, s: C.ink, sw: 2 })}</g>` + D.circle(260, 92, 12, C.orange, { s: C.ink, sw: 3 });
          g += K.btn("ca", 74, 388, 124, "－10", false, -10) + A.tag(260, 388, `碳酸鈣 ${s.ca} g`, s.ca === 100 ? "teal" : "orange", { size: 30 }) + K.btn("ca", 446, 388, 124, "＋10", false, 10);
          return g + A.text(130, 40, "217 g", { size: 30, fill: C.teal }) + A.text(390, 40, `${s.ca + 117} g`, { size: 30, fill: s.ca === 100 ? C.teal : C.orange });
        },
        hand: () => [446, 394, 0, -12],
        tasks: (s) => [["讓反應前後的總質量相等", s.chk && s.ca === 100]],
        panel: (s) => H.row(H.btn("少 10 g", "ca", -10), H.btn("多 10 g", "ca", 10)) + H.table(["物質", "質量"], [["碳酸鈉＋氯化鈣", "106 + 111 = 217"], ["碳酸鈣＋氯化鈉", `${s.ca} + 117 = ${s.ca + 117}`]]),
      },
    ],
    tick(s, dt) { s.mix = Math.min(1, s.mix + dt / 2); return false; },
    acts: Object.assign({
      mix(s) { if (s.w0) s.mixed = true; },
      weigh(s) { if (s.mixed) s.w1 = true; else s.w0 = true; },
      ca(s, v) { s.ca = Math.max(0, Math.min(200, s.ca + Number(v))); s.chk = true; },
    }, K.matchActs("ion", ION)),
    quiz: [
      { q: "碳酸鈉和氯化鈣混合，產生的白色沉澱是？", opts: ["氯化鈉", "碳酸鈣", "氧化鈣"], a: 1, why: "碳酸鈣難溶於水，所以沉下來。", hint: "看步驟 2，誰和誰結合？", at: 1 },
      { q: "反應後出現沉澱，總質量不變，是因為？", opts: ["沉澱很輕", "原子的種類和數目都沒有改變", "水變少了"], a: 1, why: "化學反應只是原子重新排列。", hint: "原子有增加或減少嗎？", at: 1 },
      { q: "甲 10 g 和乙 15 g 完全反應，只產生丙 8 g 和丁。丁有幾公克？", opts: ["17 g", "25 g", "33 g"], a: 0, why: "10 + 15 = 8 + 17。", hint: "反應前後的總質量要相等。" },
      { q: "發現「質量守恆定律」的科學家是？", opts: ["道耳頓", "拉瓦節", "門得列夫"], a: 1, why: "拉瓦節用精密的天平做實驗，發現反應前後總質量不變。", hint: "他被稱為近代化學之父。" },
    ],
    win: "化學反應前後，總質量不變。",
  });
})(window);
