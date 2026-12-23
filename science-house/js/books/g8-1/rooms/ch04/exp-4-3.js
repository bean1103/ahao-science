/**
 * exp-4-3.js｜4-3 探究實作：光的折射現象 1、2（講義 P.37–39）
 * 加水看見硬幣 → 筷子折斷了 → 量入射角與折射角
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const N = { water: 1.33, glass: 1.5 };
  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;
  // 眼睛 (470,60) 經過碗緣 (370,120) 的視線；水深 h 時落在碗底的位置
  const hit = (h) => 370 - (130 - h) / 0.6 - h * 0.843;
  const refr = (s) => (s.dir === "in" ? deg(Math.asin(Math.sin(rad(s.i)) / N[s.med])) : deg(Math.asin(Math.min(1, Math.sin(rad(s.i)) * N[s.med]))));

  define({
    id: "g8-1-exp-4-3",
    code: "CH4 · 4-3",
    title: "探究實作｜光的折射現象",
    subtitle: "對應講義 P.37–39｜加水後硬幣出現了，筷子卻「斷掉」了",
    state: () => ({ h: 0, stick: false, bend: "", dir: "in", med: "water", i: 0, rec: {} }),
    steps: [
      {
        name: "碗裡的硬幣", kicker: "步驟 1 · 眼睛和碗都不動", title: "慢慢加水，硬幣會出現嗎？",
        round: "側面圖", premise: (s) => (s.h >= 55 ? "看到整枚硬幣了！" : s.h > 10 ? "看到一部分硬幣" : "只看到硬幣的邊緣"),
        svg: (s) => {
          const sy = 250 - s.h;
          const xs = 370 - (130 - s.h) / 0.6;
          const hx = Math.max(142, hit(s.h));
          let g = D.rect(142, sy, 226, s.h, "rgba(80,170,225,.5)", { r: 0 }) + D.path("M 140 120 L 140 252 L 370 252 L 370 120", "#cfe6f0", 6) + D.rect(150, 243, 46, 7, "#ffd84a", { r: 3, s: "#a5814c" }) + D.text(173, 282, "硬幣");
          g += D.path("M 456 60 Q 474 42 494 60 Q 474 78 456 60 Z", "#3a2a20", 3, { fill: "#fff" }) + D.circle(470, 60, 7, "#3a2a20") + D.text(474, 100, "眼睛");
          g += D.line(456, 68, xs, sy, "#ff8a5c", 3) + D.line(xs, sy, hx, 247, "#ff8a5c", 3);
          if (s.h > 0) g += D.line(xs, sy, Math.max(100, xs - (250 - sy) / 0.6), 250, "rgba(255,138,92,.6)", 2, 'stroke-dasharray="5 5"') + D.line(xs, sy - 44, xs, sy + 44, "rgba(255,255,255,.6)", 1.5, 'stroke-dasharray="4 4"');
          const vis = Math.max(0.07, Math.min(1, (hit(s.h) - 150) / 46));
          g += D.rect(16, 24, 108, 96, "#0c1c26", { r: 10, s: "#eaf4f9" }) + `<clipPath id="eye43"><rect x="16" y="24" width="${D.n1(26 + vis * 56)}" height="96"/></clipPath><g clip-path="url(#eye43)">${D.circle(70, 72, 28, "#ffd84a", { s: "#a5814c", sw: 4 })}${D.text(70, 79, "10", { fill: "#7b5a34", size: 20 })}</g>` + D.text(70, 142, "你看到的", { fill: "#ffd84a" });
          return g;
        },
        tasks: (s) => [["加水到看見整枚硬幣", s.h >= 55]],
        panel: (s) => H.slider(s, "h", "加水的高度", 0, 110, 5, "") + H.pill(s.h >= 55 ? "硬幣沒有動，是硬幣的光從水進入空氣時轉了彎，才進到你的眼睛。" : "橘線是看得到的界線：碗緣擋住了硬幣大部分的光。", s.h >= 55 ? "success" : ""),
      },
      {
        name: "折斷的筷子", kicker: "步驟 2 · 把筷子斜斜放進水裡", title: "從側面看，水中的筷子往哪裡折？",
        round: "竹筷與水杯", premise: "筷子其實還是直的",
        svg: (s) => {
          let g = D.beaker(150, 60, 220, 210, 0.68, "rgba(80,170,225,.45)");
          const x0 = 220;
          const y0 = 126;
          if (!s.stick) return g + `<g transform="translate(-30 -70)">${D.line(150, 60, 330, 250, "#d9a565", 10)}</g>`;
          g += D.line(140, 20, x0 + 19, y0, "#d9a565", 10) + D.line(x0 + 19, y0, 340, 252, "rgba(255,255,255,.35)", 4, 'stroke-dasharray="7 7"') + D.line(x0 + 19, y0, 344, 202, "#d9a565", 10) + D.text(420, 196, "看起來在這裡", { fill: "#ffd84a", size: 16 }) + D.text(424, 252, "實際在這裡", { fill: "#b7d3e3", size: 16 });
          return g;
        },
        tasks: (s) => [["把筷子放入水中", s.stick], ["判斷水中部分往哪裡折", s.bend === "up"]],
        panel: (s) => H.btn("🥢 放入筷子", "stick", null, { kind: "orange", disabled: s.stick }) + (s.stick ? `<div class="kit-q-title" style="margin-top:12px">水中的筷子看起來？</div>` + H.pick(s, "bend", [["up", "往上折"], ["dn", "往下折"]]) + (s.bend ? H.pill(s.bend === "up" ? "對！水中物體看起來比較淺，所以池水看起來也比實際淺，下水前要小心。" : "比較實線（看起來）和虛線（實際），哪一個比較高？", s.bend === "up" ? "success" : "warn") : "") : ""),
      },
      {
        name: "量角度", kicker: "步驟 3 · 入射角與折射角", title: "光線會偏向法線，還是偏離法線？",
        round: (s) => (s.dir === "in" ? `空氣 → ${s.med === "water" ? "水" : "玻璃"}` : `${s.med === "water" ? "水" : "玻璃"} → 空氣`), premise: (s) => `入射角 ${s.i}°，折射角 ${refr(s).toFixed(0)}°`,
        svg: (s) => {
          const c = s.med === "water" ? "rgba(80,170,225,.5)" : "rgba(150,225,200,.45)";
          const top = s.dir === "in";
          const r = rad(refr(s));
          const i = rad(s.i);
          const L = 130;
          let g = D.rect(0, top ? 150 : 0, 520, 150, c, { r: 0 }) + D.line(0, 150, 520, 150, "#eaf4f9", 2) + D.line(260, 10, 260, 290, "#fff", 2, 'stroke-dasharray="7 6"') + D.text(272, 24, "法線", { a: "start" });
          g += D.text(20, 138, top ? "空氣" : s.med === "water" ? "水" : "玻璃", { a: "start", size: 18 }) + D.text(20, 178, top ? (s.med === "water" ? "水" : "玻璃") : "空氣", { a: "start", size: 18 });
          g += D.arrow(260 - Math.sin(i) * L, 150 - Math.cos(i) * L, 260 - Math.sin(i) * 50, 150 - Math.cos(i) * 50, "#ffd84a", 4) + D.line(260 - Math.sin(i) * 50, 150 - Math.cos(i) * 50, 260, 150, "#ffd84a", 4);
          g += D.arrow(260, 150, 260 + Math.sin(r) * L, 150 + Math.cos(r) * L, "#ff8a5c", 4) + D.line(260, 150, 260 + Math.sin(i) * L, 150 + Math.cos(i) * L, "rgba(255,255,255,.35)", 2, 'stroke-dasharray="4 6"');
          return g + D.text(130, 40, `入射角 ${s.i}°`, { fill: "#ffd84a", size: 18 }) + D.text(410, 270, `折射角 ${refr(s).toFixed(0)}°`, { fill: "#ff8a5c", size: 18 });
        },
        sub: (s) => H.card("測量紀錄", "入射角 40° 以上時記錄", H.table(["", "入射角", "折射角"], [["空氣→水", "inwater"], ["空氣→玻璃", "inglass"], ["水→空氣", "outwater"]].map(([n, k]) => [n].concat(s.rec[k] ? [`${s.rec[k][0]}°`, `${s.rec[k][1]}°`] : ["—", "—"])))),
        tasks: (s) => [["記錄空氣→水", Boolean(s.rec.inwater)], ["記錄空氣→玻璃", Boolean(s.rec.inglass)], ["記錄水→空氣", Boolean(s.rec.outwater)], ["試過垂直入射（0°）", Boolean(s.rec.zero)]],
        panel: (s) => H.pick(s, "dir", [["in", "從空氣射入"], ["out", "射出到空氣"]]) + H.pick(s, "med", [["water", "水"], ["glass", "玻璃"]]) + H.slider(s, "i", "入射角", 0, s.dir === "in" ? 70 : s.med === "water" ? 45 : 40, 5, "°") + H.btn("記錄這組角度", "rec", null, { kind: "teal" }) + H.pill(s.i === 0 ? "垂直入射時，光線直直通過，不偏折。" : s.dir === "in" ? "光變慢：折射線偏向法線，折射角比較小。" : "光變快：折射線偏離法線，折射角比較大。"),
      },
    ],
    onInput(s, k) { if (k === "dir" || k === "med") s.i = Math.min(s.i, s.dir === "in" ? 70 : s.med === "water" ? 45 : 40); },
    acts: {
      stick(s) { s.stick = true; },
      rec(s) { if (s.i === 0) s.rec.zero = true; else if (s.i >= 40) s.rec[s.dir + s.med] = [s.i, refr(s).toFixed(0)]; },
    },
    quiz: [
      { q: "加水後看得到硬幣，是因為？", opts: ["硬幣浮起來了", "硬幣的光從水進入空氣時偏折，進入眼睛", "水會發光"], a: 1, why: "硬幣沒動，是光的路徑改變了。", hint: "看步驟 1 的橘線在水面發生什麼事。" },
      { q: "光從空氣斜斜射入水中，折射線會？", opts: ["偏向法線", "偏離法線", "不偏折"], a: 0, why: "光在水中比較慢，折射角小於入射角。", hint: "看紀錄：折射角比入射角大還是小？" },
      { q: "同樣的入射角，射入玻璃的折射角比射入水更小，表示光在玻璃中？", opts: ["比在水中快", "比在水中慢", "一樣快"], a: 1, why: "傳播越慢的介質，折射角越小。", hint: "真空＞空氣＞水＞玻璃，是哪一個量的排序？" },
      { q: "站在岸邊看池水，池底看起來比實際？", opts: ["深", "淺", "一樣"], a: 1, why: "所以看起來很淺的水，可能比你想的深。", hint: "水中的筷子看起來是往上還是往下折？" },
    ],
    win: "玩水前別相信眼睛看到的深度！",
  });
})(window);
