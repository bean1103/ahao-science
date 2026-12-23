/**
 * exp-6-1.js｜6-1 探究實作 1：物質的探索（講義 P.35–37）
 * 三種元素學說的先後 → 分解水與氧化汞 → 元素、化合物、混合物分類
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const TH = { A: ["亞里斯多德", "四元素：|水、火、土、氣", "古希臘"], B: ["帕拉塞爾蘇斯", "三元素：|硫、汞、鹽", "中世紀煉金術"], C: ["波以耳", "不能再分解的|物質才是元素", "近代化學"] };
  const cfg = {
    groups: [["e", "元素"], ["c", "化合物"], ["m", "混合物"]],
    items: [
      { name: "鈉 Na", g: "e", why: "只有一種成分，不能再分解。" }, { name: "二氧化碳 CO₂", g: "c", why: "由碳和氧以固定比例組成。" }, { name: "空氣", g: "m", why: "含有氮氣、氧氣等多種氣體。" }, { name: "氧氣 O₂", g: "e", why: "只由氧一種元素組成。" },
      { name: "氯化鈉 NaCl", g: "c", why: "由氯和鈉組成。" }, { name: "食鹽水", g: "m", why: "食鹽加水，比例可以改變。" }, { name: "氧化汞 HgO", g: "c", why: "加熱後可以分解成汞和氧氣。" }, { name: "汞 Hg", g: "e", why: "不能再分解成其他物質。" }, { name: "水 H₂O", g: "c", why: "通電可以分解成氫氣和氧氣。" },
    ],
  };

  define({
    id: "g8-1-exp-6-1",
    code: "CH6 · 6-1",
    title: "探究實作｜物質的探索：元素與化合物",
    subtitle: "對應講義 P.35–37｜從煉金術到現代化學，動手分解水和氧化汞",
    state: () => ({ order: [], v: 0, volt: false, sun: false, hg: 0 }),
    sorters: { mat: cfg },
    steps: [
      {
        name: "誰先提出", kicker: "步驟 1 · 科學史排序", title: "由早到晚，依序點選三種學說",
        round: "元素學說時間軸", premise: "由早到晚",
        svg: (s) => D.line(30, 210, 490, 210, "#ffd84a", 4) + D.arrow(460, 210, 498, 210, "#ffd84a", 4) + [0, 1, 2].map((i) => {
          const k = s.order[i];
          const x = 16 + i * 164;
          return D.rect(x, 50, 156, 130, k ? "#22485c" : "rgba(255,255,255,.06)", { r: 10, s: k ? "#ffd84a" : "#6f8c9b" }) + (k ? D.text(x + 78, 82, TH[k][0], { size: 18 }) + D.text(x + 78, 116, TH[k][1].split("|")[0], { size: 14, fill: "#b7d3e3" }) + D.text(x + 78, 138, TH[k][1].split("|")[1], { size: 14, fill: "#b7d3e3" }) : D.text(x + 78, 124, `第 ${i + 1} 個`, { fill: "#6f8c9b", size: 18 })) + D.circle(x + 78, 210, 8, "#ffd84a") + (s.order.join("") === "ABC" ? D.text(x + 78, 244, TH[k][2], { fill: "#7ee3bd", size: 16 }) : "");
        }).join(""),
        tasks: (s) => [["排出正確的先後順序", s.order.join("") === "ABC"]],
        panel: (s) => ["C", "A", "B"].map((k) => H.btn(`${TH[k][0]}：${TH[k][1].replace("|", "")}`, "ord", k, { disabled: s.order.includes(k) })).join("") + H.btn("重新排列", "clr", null, { disabled: !s.order.length }) + (s.order.length === 3 ? H.pill(s.order.join("") === "ABC" ? "正確！人們對元素的想法，會隨著新的證據一直修正。" : "順序不對。提示：古希臘最早，煉金術在中世紀，用實驗證據的化學最晚。", s.order.join("") === "ABC" ? "success" : "warn") : ""),
      },
      {
        name: "分解化合物", kicker: "步驟 2 · 它們還能再分解嗎？", title: "把水通電、用陽光加熱氧化汞",
        round: "化合物的分解", premise: "模擬示範，汞有毒不可自行操作",
        svg: (s) => {
          let g = D.text(130, 24, "水通電", { size: 17 }) + D.text(392, 24, "凸透鏡會聚陽光", { size: 17 }) + D.line(260, 14, 260, 286, "rgba(255,255,255,.2)", 2);
          g += D.beaker(40, 120, 180, 130, 0.78, "rgba(90,180,230,.45)");
          [[78, 1, "氫氣", "#ffb494"], [152, 0.5, "氧氣", "#9fd0ff"]].forEach(([x, r, n, c]) => {
            const h = 96 * r * s.v;
            g += D.rect(x, 80, 32, 130, "rgba(90,180,230,.7)", { r: 8 }) + D.rect(x, 80, 32, Math.max(0.1, h), "#173242", { r: 8 }) + D.path(`M ${x} 210 L ${x} 90 Q ${x} 80 ${x + 10} 80 L ${x + 22} 80 Q ${x + 32} 80 ${x + 32} 90 L ${x + 32} 210`, "#fff", 3) + D.line(x + 16, 240, x + 16, 186, "#c9d5dc", 5) + D.text(x + 16, 70, n, { fill: c, size: 16 });
            if (s.volt) g += [0, 1, 2].map((i) => D.circle(x + 10 + i * 6, 190 - ((s.t * 60 + i * 26) % 78), 3, "none", { s: "#fff", sw: 1.5 })).join("");
          });
          g += D.path("M 94 240 L 94 272 L 118 272 M 168 240 L 168 272 L 144 272", "#c9d5dc", 3) + D.rect(116, 260, 30, 24, "#ffd84a", { r: 4 }) + D.text(131, 278, "電", { fill: "#172b3a", size: 14 });
          const k = s.hg;
          g += D.circle(300, 60, 18, "#ffd84a") + D.path("M 336 54 Q 376 78 352 112 Q 318 92 336 54 Z", "#cfe6f0", 3, { fill: "rgba(170,225,255,.4)" }) + (s.sun || k > 0 ? D.path("M 312 74 L 338 88 M 350 90 L 404 208", "#ffe98a", 5) : "");
          g += D.path("M 340 160 L 340 232 Q 340 250 358 250 L 460 250 Q 478 250 478 232 L 478 160", "#fff", 3) + D.path("M 356 246 Q 409 206 462 246 Z", "none", 0, { fill: `rgb(${Math.round(216 - 24 * k)},${Math.round(80 + 120 * k)},${Math.round(40 + 168 * k)})` });
          if (s.sun) g += [0, 1, 2, 3].map((i) => D.circle(384 + i * 16, 206 - ((s.t * 40 + i * 20) % 50), 4, "none", { s: "#9fd0ff" })).join("");
          g += D.text(409, 278, k >= 1 ? "銀色的汞＋氧氣" : "橘紅色的氧化汞", { size: 16, fill: k >= 1 ? "#7ee3bd" : "#ffb494" });
          return g;
        },
        anim: (s) => s.volt || s.sun,
        tasks: (s) => [["把水分解", s.v >= 1], ["把氧化汞分解", s.hg >= 1]],
        panel: (s) => H.row(H.btn(s.volt ? "通電中…" : "⚡ 水通電", "volt", null, { kind: "orange", disabled: s.volt || s.v >= 1 }), H.btn(s.sun ? "加熱中…" : "☀️ 照射氧化汞", "sun", null, { kind: "orange", disabled: s.sun || s.hg >= 1 })) + (s.v >= 1 ? H.pill("水 → 氫氣＋氧氣（體積約 2：1）。水能再分解，所以不是元素。", "success") : "") + (s.hg >= 1 ? H.pill("氧化汞 → 汞＋氧氣。氧化汞也是化合物。", "success") : ""),
      },
      {
        name: "物質分類", kicker: "步驟 3 · 元素、化合物、混合物", title: "把 9 種物質分類",
        round: "分類卡片", premise: (s) => `已完成 ${Object.keys(s.sort_mat.done).length} / 9`,
        svg: (s) => D.text(150, 24, "純物質", { size: 17, fill: "#ffd84a" }) + D.path("M 20 44 L 20 34 L 330 34 L 330 44", "#ffd84a", 2) + cfg.groups.map(([k, n], c) => { const x = 10 + c * 170; return D.rect(x, 48, 160, 236, "rgba(255,255,255,.07)", { r: 10, s: "#9fd0ff" }) + D.text(x + 80, 76, n, { size: 18, fill: "#9fd0ff" }) + cfg.items.map((it, i) => [it, i]).filter(([it, i]) => it.g === k && s.sort_mat.done[i]).map(([it], r) => D.text(x + 80, 116 + r * 34, it.name, { size: 16 })).join(""); }).join(""),
        tasks: (s) => [["9 張卡片全部分類正確", H.sorted(s, "mat")]],
        panel: (s) => H.sorter(s, "mat", cfg),
      },
    ],
    tick(s, dt) {
      let full = false;
      if (s.volt) { s.v = Math.min(1, s.v + dt / 4); if (s.v >= 1) { s.volt = false; full = true; } }
      if (s.sun) { s.hg = Math.min(1, s.hg + dt / 4); if (s.hg >= 1) { s.sun = false; full = true; } }
      return full;
    },
    acts: { ord(s, k) { s.order = s.order.concat(k); }, clr(s) { s.order = []; }, volt(s) { s.volt = true; }, sun(s) { s.sun = true; } },
    quiz: [
      { q: "怎麼判斷一種純物質是不是元素？", opts: ["看它有沒有顏色", "用一般化學反應還能不能再分解出其他物質", "看它是固體還是氣體"], a: 1, why: "不能再分解出其他物質的純物質，就是元素。", hint: "水和氧化汞為什麼不是元素？" },
      { q: "水由氫和氧組成，水的性質和氫氣、氧氣？", opts: ["相同", "不同"], a: 1, why: "氫氣可燃、氧氣助燃，水卻可以滅火。化合物有自己的性質。", hint: "氫氣會燃燒，水會嗎？" },
      { q: "化合物和混合物最大的差別是？", opts: ["化合物的組成比例固定", "混合物都是液體", "化合物都有毒"], a: 0, why: "化合物有一定的組成比例和性質，混合物的比例可以改變。", hint: "食鹽水可以淡一點或鹹一點，水的氫和氧比例可以改變嗎？" },
      { q: "煉金術能把鉛變成金嗎？", opts: ["可以，加熱久一點就行", "不行，元素不能用一般化學反應變成別的元素"], a: 1, why: "鉛和金是不同元素。", hint: "鉛和金都是元素，化學反應能改變元素的種類嗎？" },
    ],
    win: "科學的知識會隨著證據不斷修正。",
  });
})(window);
