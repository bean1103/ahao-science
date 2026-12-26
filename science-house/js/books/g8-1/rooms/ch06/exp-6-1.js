/**
 * exp-6-1.js｜6-1 探究實作 1：物質的探索（講義 P.35–37）｜看圖動手版
 * 把三種元素學說拖到時間軸 → 通電分解水、陽光加熱氧化汞 → 元素、化合物、混合物分類
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const TH = { A: ["亞里斯多德", "四元素：|水、火、土、氣", "古希臘"], B: ["帕拉塞爾蘇斯", "三元素：|硫、汞、鹽", "中世紀煉金術"], C: ["波以耳", "不能再分解的|物質才是元素", "近代化學"] };
  const cfg = {
    groups: [["e", "元素"], ["c", "化合物"], ["m", "混合物"]],
    items: [
      { name: "鈉 Na", g: "e", why: "只有一種成分，不能再分解。" }, { name: "二氧化碳 CO₂", g: "c", why: "由碳和氧以固定比例組成。" }, { name: "空氣", g: "m", why: "含有氮氣、氧氣等多種氣體。" }, { name: "氧氣 O₂", g: "e", why: "只由氧一種元素組成。" },
      { name: "氯化鈉 NaCl", g: "c", why: "由氯和鈉組成。" }, { name: "食鹽水", g: "m", why: "食鹽加水，比例可以改變。" }, { name: "氧化汞 HgO", g: "c", why: "加熱後可以分解成汞和氧氣。" }, { name: "汞 Hg", g: "e", why: "不能再分解成其他物質。" }, { name: "水 H₂O", g: "c", why: "通電可以分解成氫氣和氧氣。" },
    ],
  };
  const AT = { C: [90, 340], A: [260, 340], B: [430, 340] };
  const SLOT = { A: [90, 130], B: [260, 130], C: [430, 130] };
  const ORDER = ["A", "B", "C"];
  const LENS = [470, 196];
  const FOCUS = [372, 196];
  const put = (s, k, i) => { s.no = ORDER[i] !== k; if (!s.no) s.on[k] = true; };
  const card = (k) => (x, y) => { const [a, b] = TH[k][1].split("|"); return D.rect(x - 80, y - 62, 160, 124, C.paper, { r: 14, s: "#fff", sw: 4 }) + A.text(x, y - 26, TH[k][0], { size: 25, fill: "#b5530c" }) + A.text(x, y + 10, a, { size: 21, fill: C.ink }) + A.text(x, y + 40, b, { size: 21, fill: C.ink }); };
  const sun = (s) => { if (s.hg < 1) s.sun = true; };

  define({
    show: true,
    id: "g8-1-exp-6-1",
    code: "CH6 · 6-1",
    title: "探究實作｜物質的探索：元素與化合物",
    subtitle: "對應講義 P.35–37｜從煉金術到現代化學，動手分解水和氧化汞",
    state: () => ({ on: {}, no: false, v: 0, volt: false, sun: false, hg: 0 }),
    sorters: { mat: cfg },
    watch: ["volt", "sun"],
    steps: [
      {
        name: "誰先提出",
        ask: "元素是什麼？誰最早提出？",
        say: (s) => (ORDER.every((k) => s.on[k]) ? "有了新的證據，想法就<b>一直修正</b>" : s.no ? "<b>順序不對。</b>古希臘最早，近代化學最晚" : "把卡片拖到<b>時間軸</b>，由早排到晚"),
        svg: (s) => {
          let g = A.defs + D.arrow(14, 222, 508, 222, C.orange, 7);
          ORDER.forEach((k) => {
            const [x, y] = SLOT[k];
            g += D.circle(x, 222, 11, C.orange, { s: C.ink, sw: 3 }) + A.text(x, 40, { A: "古希臘", B: "中世紀", C: "近代化學" }[k], { size: 25, fill: C.soft });
            g += s.on[k] ? card(k)(x, y) : D.rect(x - 80, y - 62, 160, 124, "none", { r: 14, s: "rgba(255,255,255,.4)", sw: 3, extra: 'stroke-dasharray="10 8"' }) + A.text(x, y + 10, ["最早", "中間", "最晚"][ORDER.indexOf(k)], { size: 27, fill: C.soft });
          });
          return g + ["C", "A", "B"].filter((k) => !s.on[k]).map((k) => A.item(s, `c${k}`, AT[k], [160, 124], card(k))).join("");
        },
        hand: () => [264, 370, -165, -200],
        drags: Object.fromEntries(ORDER.map((k) => [`c${k}`, A.drop(`c${k}`, AT[k], [[0, 0, 174, 250], [175, 0, 170, 250], [346, 0, 174, 250]], (s, i) => put(s, k, i))])),
        tasks: (s) => [["排出正確的先後順序", ORDER.every((k) => s.on[k])]],
        panel: (s) => (ORDER.every((k) => s.on[k]) ? "" : `<div class="kit-q-title">也可以由早到晚依序點</div>` + ["C", "A", "B"].map((k) => H.btn(TH[k][0], "ord", k, { disabled: Boolean(s.on[k]) })).join("")),
      },
      {
        name: "分解化合物",
        ask: "水通電以後，會變成什麼？",
        guess: { opts: ["水蒸氣", "氫氣和氧氣", "還是水"], right: 1, why: "水能再分解成氫氣和氧氣，所以水不是元素，是化合物。" },
        say: (s) => (s.volt ? "左管的氫氣，大約是氧氣的 <b>2 倍</b>" : s.sun ? "橘紅色的氧化汞，正在<b>分解</b>" : s.v >= 1 && s.hg >= 1 ? "都能再分解，所以都是<b>化合物</b>" : s.v < 1 ? "點一下<b>電池</b>，讓水通電" : "把<b>放大鏡</b>拖到太陽和氧化汞中間"),
        svg: (s) => {
          let g = A.defs + D.line(260, 20, 260, 420, "rgba(255,255,255,.2)", 2, 'stroke-dasharray="4 8"') + A.water(24, 236, 190, 350);
          [[84, 1, "氫氣", C.orange], [178, 0.5, "氧氣", "#8fdcff"]].forEach(([x, r, n, c]) => {
            const h = 170 * r * s.v;
            const tube = `M ${x - 24} 300 L ${x - 24} 92 Q ${x - 24} 72 ${x} 72 Q ${x + 24} 72 ${x + 24} 92 L ${x + 24} 300 Z`;
            g += D.path(tube, "none", 0, { fill: "#3f9fd6" }) + (h > 1 ? `<clipPath id="hg${x}"><path d="${tube}"/></clipPath><g clip-path="url(#hg${x})">${D.rect(x - 26, 70, 52, h, "#143746")}</g>` : "") + D.path(tube.replace(" Z", ""), C.line, 4) + D.line(x, 392, x, 270, "#c9d5dc", 9) + A.text(x, 52, n, { fill: c, size: 27 });
            if (s.volt) g += A.bubbles(x, 14, 90 + h, 264, s.t, 6);
          });
          g += A.glass(24, 236, 160, 350) + D.path("M 84 350 L 84 396 M 178 350 L 178 396", "#c9d5dc", 7) + `<g data-act="volt">${A.hit(40, 366, 180, 70)}${D.rect(72, 382, 118, 44, s.volt || s.v >= 1 ? C.orange : C.paper, { r: 12, s: C.ink, sw: 4 })}${A.text(131, 413, s.volt ? "通電中" : "電池", { size: 25, fill: C.ink })}</g>`;
          const k = s.hg;
          g += D.circle(316, 72, 34, "#ffd84a", { s: "#fff3b0", sw: 6 }) + A.text(380, 82, "太陽", { size: 25, a: "start", fill: "#ffe98a" });
          if (s.sun || k > 0) g += D.path("M 330 104 L 352 182 M 344 98 L 392 182 M 352 206 L 402 366 M 392 206 L 402 366", "#ffe98a", 6, { extra: 'opacity=".85"' });
          g += D.path("M 330 372 Q 402 308 474 372 Z", C.ink, 3, { fill: `rgb(${Math.round(226 - 30 * k)},${Math.round(88 + 118 * k)},${Math.round(40 + 172 * k)})` }) + D.path("M 312 300 L 318 376 L 486 376 L 492 300", C.line, 5);
          if (s.sun) g += A.bubbles(402, 60, 240, 340, s.t, 7);
          g += A.text(402, 416, k >= 1 ? "銀色的汞＋氧氣" : "橘紅色氧化汞", { size: 25, fill: k >= 1 ? C.teal : C.orange });
          const lens = (x, y) => `<ellipse cx="${D.n1(x)}" cy="${D.n1(y)}" rx="42" ry="15" fill="rgba(190,235,255,.55)" stroke="#fff" stroke-width="5"/>` + D.line(x + 40, y, x + 66, y + 4, "#a9763c", 11);
          if (s.sun || k > 0) g += lens(FOCUS[0], FOCUS[1]);
          else g += A.item(s, "lens", [LENS[0] - 22, LENS[1]], [104, 62], (x, y) => lens(x - 12, y));
          return g;
        },
        anim: (s) => s.volt || s.sun,
        hand: (s) => (s.v < 1 ? [134, 416, 0, -10] : [440, 206, -72, 0]),
        drags: { lens: A.drop("lens", [LENS[0] - 22, LENS[1]], [300, 110, 124, 180], sun) },
        tasks: (s) => [["把水分解", s.v >= 1], ["把氧化汞分解", s.hg >= 1]],
        panel: (s) => H.row(H.btn(s.volt ? "通電中…" : "水通電", "volt", null, { kind: s.v < 1 ? "orange" : "", disabled: s.volt || s.v >= 1 }), H.btn(s.sun ? "加熱中…" : "照射氧化汞", "sun", null, { kind: s.v >= 1 && s.hg < 1 ? "orange" : "", disabled: s.sun || s.hg >= 1 })) + H.desc("這是模擬。汞有毒，不可以自己做。"),
      },
      A.sortStep("mat", cfg, { name: "物質分類", ask: "它是哪一類的物質？", done: "元素和化合物都是<b>純物質</b>" }),
    ],
    tick(s, dt) {
      let full = false;
      if (s.volt) { s.v = Math.min(1, s.v + dt / 4); if (s.v >= 1) { s.volt = false; full = true; } }
      if (s.sun) { s.hg = Math.min(1, s.hg + dt / 4); if (s.hg >= 1) { s.sun = false; full = true; } }
      return full;
    },
    acts: { ord(s, k) { put(s, k, ORDER.findIndex((x) => !s.on[x])); }, volt(s) { if (s.v < 1) s.volt = true; }, sun },
    quiz: [
      { q: "怎麼判斷一種純物質是不是元素？", opts: ["看它有沒有顏色", "用一般化學反應還能不能再分解出其他物質", "看它是固體還是氣體"], a: 1, why: "不能再分解出其他物質的純物質，就是元素。", hint: "水和氧化汞為什麼不是元素？" },
      { q: "水由氫和氧組成，水的性質和氫氣、氧氣？", opts: ["相同", "不同"], a: 1, why: "氫氣可燃、氧氣助燃，水卻可以滅火。化合物有自己的性質。", hint: "氫氣會燃燒，水會嗎？" },
      { q: "化合物和混合物最大的差別是？", opts: ["化合物的組成比例固定", "混合物都是液體", "化合物都有毒"], a: 0, why: "化合物有一定的組成比例和性質，混合物的比例可以改變。", hint: "食鹽水可以淡一點或鹹一點，水的氫和氧比例可以改變嗎？" },
      { q: "煉金術能把鉛變成金嗎？", opts: ["可以，加熱久一點就行", "不行，元素不能用一般化學反應變成別的元素"], a: 1, why: "鉛和金是不同元素。", hint: "鉛和金都是元素，化學反應能改變元素的種類嗎？" },
    ],
    win: "科學的知識會隨著證據不斷修正。",
  });
})(window);
