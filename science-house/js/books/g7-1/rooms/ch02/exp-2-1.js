/**
 * exp-2-1.js｜2-1 探究實作：細胞的觀察（講義 P.32–33）｜看圖動手版
 * 做水埋玻片 → 滴亞甲藍液看細胞核 → 用手機拍下三種細胞
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = global.ScienceHouse.BioArt;
  const SM = { onion: ["洋蔥鱗葉", "#d9b3d6"], cheek: ["口腔皮膜", "#f3b8a6"], leaf: ["葉下表皮", "#7ccf72"] };
  const SH3 = { onion: "洋蔥", cheek: "口腔", leaf: "葉子" };
  const KS = Object.keys(SM);
  const cells = (k, x, y, z, st) => (k === "leaf" ? B.leaf(x, y, z * 0.95) : B[k](x, y, z, st));
  const DROP = [84, 112];
  const BIT = [84, 246];
  const COVER = [430, 126];
  const DYE = [432, 126];
  const LENS = 262; // 手機最剛好的位置（x）
  const PH = (s) => Math.abs(s.ph - 55);
  const go = (s, n) => { if (s.mk === n) s.mk += 1; };
  const dye = (s) => { s.st[s.k] = true; if (s.k === "leaf") s.tip = "葉下表皮有<b>葉綠體</b>，不染也看得到"; else s.tip = ""; };
  const snap = (s) => {
    if (PH(s) > 8) { s.tip = "還不清楚，再<b>移動手機</b>"; return; }
    s.pic[s.p] = true;
    const n = KS.find((k) => !s.pic[k]);
    s.tip = n ? `拍好了！換拍<b>${SM[n][0]}</b>` : "";
    if (n) { s.p = n; s.ph = 92; }
  };
  const PX = (v) => 60 + v * 3.4; // 手機離目鏡的距離換成 x

  define({
    show: true,
    id: "g7-1-exp-2-1",
    code: "CH2 · 2-1",
    title: "探究實作｜細胞的觀察",
    subtitle: "對應講義 P.32–33｜做玻片、染色、用手機拍下三種細胞",
    state: () => ({ mk: 0, k: "onion", st: {}, sawLeaf: false, p: "onion", ph: 92, pic: {}, tip: "" }),
    watch: ["make", "dye", "snap"],
    steps: [
      {
        name: "做玻片",
        ask: "蓋玻片怎麼放，才不會有氣泡？",
        guess: { opts: ["平平地壓下去", "斜 45 度，慢慢放下"], right: 1, why: "一邊先碰到水，再慢慢放下，空氣才跑得出去。" },
        say: (s) => ["先把<b>水</b>拖到玻片上", "再把<b>洋蔥</b>拖到水滴裡", "把<b>蓋玻片</b>斜斜拖過去", "慢慢放下，<b>沒有氣泡</b>"][s.mk],
        svg: (s) => {
          let g = A.defs + A.table(400) + D.rect(150, 330, 310, 26, "#d6f3ff", { r: 5, s: C.ink, sw: 4 }) + D.rect(170, 356, 270, 44, "url(#baWood)", { r: 6 });
          if (s.mk > 0) g += D.path("M 226 330 Q 240 296 305 296 Q 370 296 384 330 Z", "#bdeaff", 3, { fill: "rgba(77,185,238,.65)" });
          if (s.mk > 1) g += D.rect(262, 316, 86, 11, SM.onion[1], { r: 4, s: C.ink, sw: 2 });
          if (s.mk > 2) g += D.rect(216, 296, 178, 9, "#fff", { r: 3, s: C.ink, sw: 2.5 }) + A.tag(305, 250, "蓋好了", "teal", { size: 27 });
          if (s.mk === 0) g += A.item(s, "drop", DROP, [80, 146], B.pip("#4db9ee")) + A.text(84, 32, "清水", { size: 25 });
          if (s.mk === 1) g += A.item(s, "bit", BIT, [96, 60], (x, y) => D.rect(x - 42, y - 8, 84, 16, SM.onion[1], { r: 5, s: C.ink, sw: 3 })) + A.text(84, 202, "洋蔥薄皮", { size: 25 });
          if (s.mk === 2) g += A.item(s, "cover", COVER, [150, 130], (x, y) => `<g transform="rotate(-45 ${D.n1(x)} ${D.n1(y)})">${D.rect(x - 78, y - 5, 156, 10, "#fff", { r: 3, s: C.ink, sw: 2.5 })}</g>`) + A.text(404, 34, "蓋玻片", { size: 25 });
          return g;
        },
        hand: () => [94, 170, 150, 110],
        drags: { drop: A.drop("drop", DROP, [180, 90, 270, 300], (s) => go(s, 0)), bit: A.drop("bit", BIT, [180, 200, 270, 180], (s) => go(s, 1)), cover: A.drop("cover", COVER, [180, 170, 270, 220], (s) => go(s, 2)) },
        tasks: (s) => [["滴水、放洋蔥、蓋上蓋玻片", s.mk > 2]],
        panel: (s) => `<div class="kit-three">${["滴水", "放洋蔥", "蓋玻片"].map((n, i) => H.btn(`${s.mk > i ? "✓ " : ""}${n}`, "make", i, { kind: s.mk === i ? "orange" : "", disabled: s.mk !== i })).join("")}</div>`,
      },
      {
        name: "染色",
        ask: "沒有染色，看得到細胞核嗎？",
        guess: { opts: ["看得很清楚", "很難看到"], right: 1, why: "細胞核幾乎透明。亞甲藍液把細胞核染成深藍色，才看得清楚。" },
        say: (s) => s.tip || (s.k === "leaf" ? "綠色半月形是<b>保衛細胞</b>，中間是氣孔" : s.st[s.k] ? "細胞核變成<b>深藍色</b>了" : "把<b>亞甲藍液</b>拖到圓圈裡"),
        svg: (s) => {
          let g = A.defs + B.field("sv", 172, 156, 146, cells(s.k, 172, 156, 1.05, s.st[s.k]));
          KS.forEach((k, i) => { const x = 8 + i * 170; const on = s.k === k; const ok = k === "leaf" ? s.sawLeaf : s.st[k]; g += `<g data-act="sam" data-v="${k}">${D.rect(x, 330, 164, 94, on ? C.paper : "rgba(255,255,255,.1)", { r: 16, s: ok ? C.teal : on ? "#fff" : "rgba(255,255,255,.35)", sw: 4 })}${D.rect(x + 52, 344, 60, 26, SM[k][1], { r: 8, s: C.ink, sw: 2 })}${A.text(x + 82, 406, `${ok ? "✓ " : ""}${SM[k][0]}`, { size: 25, fill: on ? C.ink : "#fff" })}</g>`; });
          return g + A.text(432, 34, "亞甲藍液", { size: 25, fill: "#8fbcff" }) + (s.st[s.k] ? A.tag(432, 130, "染好了", "teal", { size: 26 }) : A.item(s, "dye", DYE, [80, 146], B.pip("#3f7de0")));
        },
        hand: () => [436, 170, -190, 10],
        drags: { dye: A.drop("dye", DYE, [20, 10, 310, 310], dye) },
        tasks: (s) => [["染洋蔥鱗葉", Boolean(s.st.onion)], ["染口腔皮膜", Boolean(s.st.cheek)], ["看葉下表皮", s.sawLeaf]],
        panel: (s) => `<div class="kit-three">${KS.map((k) => H.btn(SM[k][0], "sam", k, { active: s.k === k })).join("")}</div>` + H.btn("滴亞甲藍液", "dye", null, { kind: "orange", disabled: Boolean(s.st[s.k]) }),
      },
      {
        name: "手機拍照",
        ask: "手機離目鏡多遠，才拍得清楚？",
        guess: { opts: ["越遠越好", "貼著目鏡最好", "剛剛好的距離"], right: 2, why: "太遠只看到小亮點，太近會缺一塊。慢慢靠近，看到完整的圓再拍。" },
        say: (s) => (KS.every((k) => s.pic[k]) ? "三張都<b>拍好了</b>" : s.tip || (PH(s) <= 8 ? "<b>很清楚！</b>點「拍照」" : s.ph > 63 ? "太遠了，把<b>手機</b>往左拖" : "太近了，把<b>手機</b>往右拖一點")),
        svg: (s) => {
          const d = PH(s);
          const r = Math.max(22, 116 - d * 2.3);
          let g = A.defs + D.rect(14, 10, 318, 250, "#0b1a23", { r: 24, s: "#dcebf5", sw: 7 });
          g += `<clipPath id="scr"><rect x="20" y="16" width="306" height="238" rx="18"/></clipPath><g clip-path="url(#scr)">${B.field("cam", 172 + (s.ph < 47 ? (47 - s.ph) * 2.6 : 0), 135, s.ph < 47 ? 116 + (47 - s.ph) * 2 : r, cells(s.p, 172, 135, 0.8 * Math.max(0.35, r / 116), true), { blur: Math.max(0, d - 8) * 0.14 })}</g>`;
          g += A.text(424, 34, "拍好的", { size: 24, fill: C.soft }) + KS.map((k, i) => { const y = 78 + i * 76; return s.pic[k] ? B.field(`t${k}`, 382, y, 28, cells(k, 382, y, 0.34, true)) + A.text(420, y + 8, SH3[k], { size: 24, a: "start", fill: C.teal }) : D.circle(382, y, 28, "none", { s: s.p === k ? C.orange : "rgba(255,255,255,.35)", sw: 3, extra: 'stroke-dasharray="6 5"' }) + A.text(420, y + 8, SH3[k], { size: 24, a: "start", fill: s.p === k ? C.orange : C.soft }); }).join("");
          // 下排：目鏡和手機
          g += D.rect(16, 330, 60, 56, "#33424d", { r: 8, s: C.ink, sw: 4 }) + D.rect(76, 338, 22, 40, "#5f7886", { s: C.ink, sw: 3 }) + A.text(56, 418, "目鏡", { size: 23, fill: C.soft });
          const x = PX(s.ph) - 90;
          g += `<g data-drag="phone">${A.hit(x - 34, 284, 120, 136)}${D.rect(x - 4, 292, 30, 116, "#e9f1f5", { r: 8, s: C.ink, sw: 4 })}${D.rect(x - 12, 340, 10, 20, C.ink, { r: 3 })}${A.text(x + 58, 358, "手機", { size: 24, fill: C.orange })}</g>`;
          return g + `<g data-act="snap">${D.rect(396, 312, 112, 96, d <= 8 ? C.orange : "#3a4d5a", { r: 20, s: "#fff", sw: 4 })}${A.text(452, 370, "拍照", { size: 31, fill: d <= 8 ? C.ink : "#9fb4c0" })}</g>`;
        },
        hand: (s) => [PX(s.ph) - 74, 372, -100, 0],
        drags: { phone: { start(s, x) { s.gx = x; s.v0 = s.ph; s.tip = ""; }, move(s, x) { s.ph = Math.max(12, Math.min(100, Math.round(s.v0 + (x - s.gx) / 3.4))); } } },
        tasks: (s) => [[`拍下三種細胞（${Object.keys(s.pic).length}/3）`, KS.every((k) => s.pic[k])]],
        panel: (s) => H.slider(s, "ph", "手機和目鏡的距離", 12, 100, 1, "") + H.btn("拍照", "snap", null, { kind: "orange", disabled: PH(s) > 8 }),
      },
    ],
    onStep(s) { s.tip = ""; },
    onInput(s) { s.tip = ""; },
    acts: { make: go, sam(s, k) { s.k = k; s.tip = ""; if (k === "leaf") s.sawLeaf = true; }, dye, snap },
    quiz: [
      { q: "洋蔥表皮細胞沒有染色時，細胞核看得清楚嗎？", opts: ["清楚看見", "看不清楚"], a: 1, why: "滴了亞甲藍液，細胞核才變得清楚。", hint: "回步驟 2，比較染色前後。" },
      { q: "葉下表皮比洋蔥表皮多看到什麼？", opts: ["氣孔和有葉綠體的保衛細胞", "什麼都一樣", "很多根毛"], a: 0, why: "綠色成對的就是保衛細胞，中間的開口是氣孔。", hint: "找一找綠色、像半月形的細胞。" },
      { q: "口腔皮膜細胞和洋蔥表皮細胞，形狀差在哪？", opts: ["口腔的比較方正", "洋蔥整齊像方格，口腔形狀不規則"], a: 1, why: "植物細胞有細胞壁，形狀固定；動物細胞沒有細胞壁。", hint: "哪一種細胞有細胞壁？" },
    ],
    win: "你拍到了三種細胞，跟真的顯微鏡一樣。",
  });
})(window);
