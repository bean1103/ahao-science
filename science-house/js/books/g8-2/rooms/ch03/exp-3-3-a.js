/** exp-3-3-a.js｜3-3 五彩繽紛酸鹼實驗（講義 P.21）｜廣用指示劑、pH 排隊、調出五種顏色 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const L = [["鹽酸", 1], ["汽水", 4], ["自來水", 7], ["小蘇打", 8.5], ["氫氧化鈉", 13]];
  const CLEAR = "#bfe3ef";
  const PX = (p) => 24 + (p / 14) * 472;
  const bar = (y, h) => Array.from({ length: 56 }, (_, i) => D.rect(24 + i * 8.43, y, 9, h, K.ph(i / 4), { r: 0 })).join("") + D.rect(24, y, 472, h, "none", { r: 6, s: "#fff", sw: 3 });
  const ZX = [52, 156, 260, 364, 468];
  const ORDER = {
    y: 404, size: 21,
    tags: [["s2", "自來水"], ["s0", "鹽酸"], ["s4", "氫氧化鈉"], ["s1", "汽水"], ["s3", "小蘇打"]],
    zones: [
      ["s0", "紅色 pH 1", "紅色是很強的酸。"], ["s1", "橙黃色 pH 4", "這是弱酸，裡面溶有二氧化碳。"], ["s2", "綠色 pH 7", "綠色是中性。"], ["s3", "藍綠色 pH 8.5", "這是弱鹼，煮菜也會用到。"], ["s4", "紫色 pH 13", "紫色是很強的鹼。"],
    ].map(([k, name, why], i) => ({ k, r: [ZX[i] - 52, 30, 104, 320], at: [ZX[i], 316], name, why })),
  };
  const GOAL = [["red", "紅", 0, 3], ["yel", "黃", 5, 6], ["grn", "綠", 7, 7], ["blu", "藍", 9, 10], ["pur", "紫", 12, 14]];
  define({
    show: true,
    id: "g8-2-exp-3-3-a",
    code: "CH3 · 3-3A",
    title: "探究實作｜五彩繽紛酸鹼實驗",
    subtitle: "對應講義 P.21｜一種指示劑，調出紅、黃、綠、藍、紫",
    state: () => ({ drop: {}, ord: K.newMatch(ORDER), ph: 7, got: {} }),
    watch: ["ind", "ph", "snap"],
    steps: [
      {
        name: "滴入廣用指示劑",
        ask: "自來水加廣用指示劑，會是什麼顏色？",
        guess: { opts: ["紅色", "綠色", "紫色"], right: 1, why: "自來水接近中性，所以是綠色。越酸越紅，越鹼越紫。" },
        say: (s) => (Object.keys(s.drop).length === 5 ? "五支試管，<b>五種顏色</b>！" : "點每一支<b>試管</b>，滴入指示劑"),
        svg: (s) => A.defs + D.rect(14, 186, 492, 22, "url(#baWood)", { r: 6 }) + D.rect(14, 350, 492, 22, "url(#baWood)", { r: 6 }) + L.map(([n, p], i) => {
          const x = ZX[i];
          return `<g data-act="ind" data-v="${i}">${A.hit(x - 50, 20, 100, 400)}${s.drop[i] ? "" : K.dropper(x, 126, "#4f9a52")}${K.tube(x, 142, { w: 62, h: 222, lv: 0.62, liq: s.drop[i] ? K.ph(p) : CLEAR })}</g>${A.text(x, 408, n, { size: 24 })}`;
        }).join(""),
        hand: () => [260, 110, 0, -12],
        tasks: (s) => [[`五支都滴好（${Object.keys(s.drop).length}/5）`, Object.keys(s.drop).length === 5]],
        panel: (s) => H.row(...L.map(([n], i) => H.btn(n, "ind", i, { disabled: Boolean(s.drop[i]) }))),
      },
      K.match("ord", ORDER, {
        name: "照 pH 排隊",
        ask: "從最酸排到最鹼，誰站哪裡？",
        first: "把<b>名牌</b>拖到對的顏色下面",
        done: "pH 越小越<b>酸</b>，越大越<b>鹼</b>，7 是中性",
        task: "排好五種溶液",
        draw: (s) => A.defs + bar(34, 46) + [0, 7, 14].map((p) => A.text(PX(p), 110, p, { size: 26 })).join("") + A.text(130, 110, "← 酸性", { size: 24, fill: C.soft }) + A.text(390, 110, "鹼性 →", { size: 24, fill: C.soft }) + L.map(([, p], i) => K.tube(ZX[i], 134, { w: 56, h: 136, lv: 0.7, liq: K.ph(p) }) + (s.ord.ok[`s${i}`] ? "" : D.rect(ZX[i] - 46, 292, 92, 46, "none", { r: 12, s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' }))).join(""),
      }),
      {
        name: "調出五種顏色",
        ask: "加酸或加鹼，調出五種顏色拍照",
        say: (s) => { const g = GOAL.find((q) => s.ph >= q[2] && s.ph <= q[3]); return Object.keys(s.got).length === 5 ? "紅、黃、綠、藍、紫，<b>全部收集完成</b>" : g && !s.got[g[0]] ? `這是<b>${g[1]}色</b>！按<b>相機</b>拍下來` : "按<b>加酸</b>或<b>加鹼</b>，看顏色怎麼變"; },
        svg: (s) => {
          let g = A.defs + bar(18, 34) + D.path(`M ${PX(s.ph)} 58 l -12 20 l 24 0 Z`, "#fff", 3, { fill: "#fff" }) + A.text(PX(s.ph) + (s.ph > 11 ? -50 : 50), 82, `pH ${s.ph}`, { size: 26 });
          g += K.beaker(260, 312, 190, 200, K.ph(s.ph), 0.72);
          g += K.btn("ph", 84, 224, 130, "加酸", s.ph <= 1, -1) + K.btn("ph", 436, 224, 130, "加鹼", s.ph >= 14, 1);
          g += `<g data-act="snap">${A.hit(210, 200, 100, 84)}${D.rect(222, 216, 76, 50, "#0d2230", { r: 10, s: "#fff", sw: 3 })}${D.rect(246, 206, 28, 14, "#0d2230", { r: 4, s: "#fff", sw: 3 })}${D.circle(260, 242, 15, C.teal, { s: "#fff", sw: 3 })}</g>`;
          GOAL.forEach(([k, n, a, b], i) => { const x = 60 + i * 100; const c = K.ph((a + b) / 2); g += D.rect(x - 40, 344, 80, 80, s.got[k] ? c : "rgba(255,255,255,.06)", { r: 12, s: s.got[k] ? "#fff" : c, sw: 4 }) + A.text(x, 395, s.got[k] ? "✓" : n, { size: 30, fill: "#fff" }); });
          return g;
        },
        hand: () => [84, 230, 0, -12],
        tasks: (s) => [[`拍到五種顏色（${Object.keys(s.got).length}/5）`, Object.keys(s.got).length === 5]],
        panel: (s) => H.row(H.btn("加酸", "ph", -1, { disabled: s.ph <= 1 }), H.btn("加鹼", "ph", 1, { disabled: s.ph >= 14 })) + H.btn("拍照", "snap", null, { kind: "orange" }),
      },
    ],
    acts: Object.assign({
      ind(s, i) { s.drop[i] = true; },
      ph(s, v) { s.ph = Math.max(1, Math.min(14, s.ph + Number(v))); },
      snap(s) { const g = GOAL.find((q) => s.ph >= q[2] && s.ph <= q[3]); if (g) s.got[g[0]] = true; },
    }, K.matchActs("ord", ORDER)),
    quiz: [
      { q: "廣用指示劑變成藍紫色，表示溶液是？", opts: ["酸性", "中性", "鹼性"], a: 2, why: "鹼性溶液讓廣用指示劑變藍、紫色。", hint: "看 pH 尺的右邊。", at: 1 },
      { q: "甲 pH = 2，乙 pH = 5，哪一杯比較酸？", opts: ["甲", "乙", "一樣酸"], a: 0, why: "pH 越小，酸性越強。", hint: "pH 尺的左邊是酸還是鹼？", at: 1 },
      { q: "汽水是酸性，是因為裡面溶了？", opts: ["食鹽", "二氧化碳", "小蘇打"], a: 1, why: "二氧化碳溶在水裡變成碳酸。", hint: "打開汽水，冒出來的氣體是什麼？" },
      { q: "哪一種試紙不能用來測酸鹼？", opts: ["石蕊試紙", "廣用試紙", "氯化亞鈷試紙"], a: 2, why: "氯化亞鈷試紙是用來檢查有沒有水。", hint: "第 1 章用它檢查過什麼？" },
    ],
    win: "看顏色就知道酸鹼：紅橙黃是酸，綠是中性，藍紫是鹼。",
  });
})(window);
