/**
 * exp-4-3.js｜4-3 探究實作：光的折射現象 1、2（講義 P.37–39）｜看圖動手版
 * 拖水面，硬幣出現了 → 把筷子拖進水裡 → 拖手電筒，量入射角與折射角
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const N = { water: 1.33, glass: 1.5 };
  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;
  // 眼睛 (470,60) 經過碗緣 (370,120) 的視線；水深 h 時落在碗底的位置
  const hit = (h) => 370 - (130 - h) / 0.6 - h * 0.843;
  const refr = (s) => (s.dir === "in" ? deg(Math.asin(Math.sin(rad(s.i)) / N[s.med])) : deg(Math.asin(Math.min(1, Math.sin(rad(s.i)) * N[s.med]))));
  const MAXI = (s) => (s.dir === "in" ? 70 : s.med === "water" ? 45 : 40);
  const MED = { water: "水", glass: "玻璃" };
  const STICK = [424, 90];
  // 步驟 1 用原本的座標再放大：畫面 x = (x - 110) * 1.28
  const Z = 1.28;
  const PX = (x) => (x - 110) * Z - 20;
  const PY = (y) => (y - 20) * Z + 54;
  function record(s) {
    if (s.i === 0) s.rec.zero = true;
    else if (s.i >= 40) s.rec[s.dir + s.med] = [s.i, refr(s).toFixed(0)];
  }
  const R3 = [["空氣→水", "inwater"], ["空氣→玻璃", "inglass"], ["水→空氣", "outwater"]];

  define({
    show: true,
    id: "g8-1-exp-4-3",
    code: "CH4 · 4-3",
    title: "探究實作｜光的折射現象",
    subtitle: "對應講義 P.37–39｜加水後硬幣出現了，筷子卻「斷掉」了",
    state: () => ({ h: 0, stick: false, dir: "in", med: "water", i: 20, rec: {} }),
    watch: ["stick", "pour"],
    steps: [
      {
        name: "碗裡的硬幣",
        ask: "加水以後，看得到硬幣嗎？",
        guess: { opts: ["看得到", "還是看不到"], right: 0, why: "硬幣沒有動。它的光從水進到空氣時轉了彎，才進到你的眼睛。" },
        say: (s) => (s.h >= 55 ? "看到<b>整枚硬幣</b>了，眼睛和碗都沒有動" : s.h > 10 ? "看到<b>一部分</b>了，再加一點水" : "碗邊擋住了。把<b>水面</b>往上拖"),
        svg: (s) => {
          const sy = 250 - s.h;
          const xs = 370 - (130 - s.h) / 0.6;
          const hx = Math.max(142, hit(s.h));
          const L = (a, b, c, d, col, w, e) => D.line(PX(a), PY(b), PX(c), PY(d), col, w, e);
          let g = A.defs + A.table(PY(250) + 8);
          if (s.h) g += `<rect x="${PX(142)}" y="${D.n1(PY(sy))}" width="${226 * Z}" height="${D.n1(s.h * Z)}" fill="url(#baWater)" opacity=".85"/>`;
          g += D.rect(PX(150), PY(243), 46 * Z, 10, "#ffd45e", { r: 5, s: C.ink, sw: 2.5 }) + D.path(`M ${PX(140)} ${PY(120)} L ${PX(140)} ${PY(251)} L ${PX(371)} ${PY(251)} L ${PX(371)} ${PY(120)}`, C.line, 9);
          g += L(452, 71, xs, sy, C.orange, 5) + L(xs, sy, hx, 246, C.orange, 5) + D.circle(PX(hx), PY(246), 7, C.orange, { s: C.ink });
          const vis = Math.max(0.07, Math.min(1, (hit(s.h) - 150) / 46));
          g += A.eye(PX(474), PY(56), C.teal);
          g += D.rect(14, 14, 150, 118, "#0b1b25", { r: 16, s: C.orange, sw: 4 }) + `<clipPath id="eye43"><rect x="14" y="14" width="${D.n1(36 + vis * 80)}" height="118"/></clipPath><g clip-path="url(#eye43)">${D.circle(89, 73, 38, "#ffd45e", { s: "#a5814c", sw: 6 })}${A.text(89, 84, "10", { fill: "#7b5a34", size: 30 })}</g>` + A.text(176, 44, "眼睛看到的", { a: "start", size: 24, fill: C.orange });
          return g + `<g data-drag="lv">${A.hit(PX(371) - 30, PY(sy) - 38, 130, 76)}${D.line(PX(366), PY(sy), PX(392), PY(sy), C.orange, 5)}${A.tag(PX(371) + 58, PY(sy), "水面", "orange", { size: 24 })}</g>` + A.text(PX(173), PY(251) + 48, "硬幣", { size: 24 });
        },
        hand: (s) => [PX(371) + 58, PY(250 - s.h) + 8, 0, -80],
        drags: { lv: { move(s, x, y) { s.h = Math.max(0, Math.min(110, Math.round((250 - ((y - 54) / Z + 20)) / 5) * 5)); } } },
        tasks: (s) => [["加水到看見整枚硬幣", s.h >= 55]],
        panel: (s) => H.slider(s, "h", "加水的高度", 0, 110, 5, ""),
      },
      {
        name: "折斷的筷子",
        ask: "筷子斜斜放進水裡，看起來會？",
        guess: { opts: ["在水面往上折", "在水面往下折", "還是直的"], right: 0, why: "水裡的東西看起來比較淺，所以池水也比看起來的深，下水前要小心。" },
        say: (s) => (s.stick ? "實線是<b>看起來</b>的樣子，虛線才是真正的位置" : "把<b>筷子</b>拖進水裡"),
        svg: (s) => {
          const [x0, y0] = [214, 190];
          let g = A.defs + A.table(410) + A.water(90, 300, y0, 406);
          if (s.stick) g += D.line(x0, y0, 356, 392, "rgba(255,255,255,.6)", 5, 'stroke-dasharray="10 10"') + D.line(x0, y0, 366, 310, C.ink, 19) + D.line(x0, y0, 366, 310, "#e0a25c", 13) + D.line(92, 16, x0, y0, C.ink, 19) + D.line(92, 16, x0, y0, "#e0a25c", 13);
          g += A.glass(90, 300, 100, 406);
          if (s.stick) g += A.tag(438, 296, "看起來", "orange", { size: 25 }) + A.tag(438, 372, "真正的", null, { size: 25 }) + D.line(104, y0, 390, y0, "#fff", 2);
          else g += A.item(s, "stick", STICK, [120, 150], (x, y) => D.line(x - 50, y - 66, x + 50, y + 66, C.ink, 19) + D.line(x - 50, y - 66, x + 50, y + 66, "#e0a25c", 13));
          return g;
        },
        hand: () => [430, 100, -170, 110],
        drags: { stick: A.drop("stick", STICK, [70, 40, 330, 370], (s) => { s.stick = true; }) },
        tasks: (s) => [["把筷子放進水裡看", s.stick]],
        panel: (s) => H.btn("放入筷子", "stick", null, { kind: "orange", disabled: s.stick }),
      },
      {
        name: "量角度",
        ask: (s) => (s.guessed[2] === undefined ? "光斜斜射進水裡，會往哪邊折？" : s.dir === "in" ? `光從空氣射進${MED[s.med]}` : `光從${MED[s.med]}射到空氣`),
        guess: { opts: ["靠近白色虛線", "遠離白色虛線", "不會折"], right: 0, why: "光在水裡變慢，會偏向法線；從水裡出來變快，就偏離法線。" },
        say: (s) => (s.i === 0 ? "垂直射入，光<b>直直通過</b>，不會折" : `入射角 ${s.i}°，折射角 <b>${refr(s).toFixed(0)}°</b>${s.dir === "in" ? "，比較小" : "，比較大"}`),
        svg: (s) => {
          const top = s.dir === "in";
          const [r, i] = [rad(refr(s)), rad(s.i)];
          const [cx, cy, L] = [260, 220, 172];
          const fill = s.med === "water" ? "url(#baWater)" : "#58b9a4";
          let g = A.defs + D.rect(0, top ? cy : 0, 520, 220, fill, { r: 0, extra: 'opacity=".7"' }) + D.line(0, cy, 520, cy, "#fff", 3) + D.line(cx, 16, cx, 424, "#fff", 3, 'stroke-dasharray="10 9"') + A.text(cx + 12, 424, "法線", { a: "start", size: 23 });
          g += A.text(16, cy - 14, top ? "空氣" : MED[s.med], { a: "start", size: 26 }) + A.text(16, cy + 34, top ? MED[s.med] : "空氣", { a: "start", size: 26 });
          g += D.line(cx, cy, cx + Math.sin(i) * L, cy + Math.cos(i) * L, "rgba(255,255,255,.45)", 3, 'stroke-dasharray="4 9"');
          const [lx, ly] = [cx - Math.sin(i) * L, cy - Math.cos(i) * L];
          g += D.line(lx, ly, cx, cy, "#ffe07a", 7) + D.arrow(cx, cy, cx + Math.sin(r) * L, cy + Math.cos(r) * L, C.orange, 7);
          const arc = (a, R, up, c) => (a > 0.05 ? D.path(up ? `M ${cx} ${cy - R} A ${R} ${R} 0 0 0 ${D.n1(cx - Math.sin(a) * R)} ${D.n1(cy - Math.cos(a) * R)}` : `M ${cx} ${cy + R} A ${R} ${R} 0 0 0 ${D.n1(cx + Math.sin(a) * R)} ${D.n1(cy + Math.cos(a) * R)}`, c, 4) : "");
          g += arc(i, 60, true, "#ffe07a") + arc(r, 60, false, C.orange) + A.tag(400, 60, `入射角 ${s.i}°`, null, { size: 25 }) + A.tag(118, 380, `折射角 ${refr(s).toFixed(0)}°`, "orange", { size: 25 });
          return g + `<g data-drag="torch">${A.hit(lx - 52, ly - 52, 104, 104)}<g transform="translate(${D.n1(lx)} ${D.n1(ly)}) rotate(${-s.i})">${D.rect(-17, -40, 34, 40, "#4a4f63", { r: 7, s: C.ink, sw: 4 })}${D.path("M -17 -6 L 17 -6 L 24 12 L -24 12 Z", C.ink, 4, { fill: C.orange })}</g></g>`;
        },
        hand: (s) => [260 - Math.sin(rad(s.i)) * 172, 220 - Math.cos(rad(s.i)) * 172 + 6, -70, 50],
        drags: { torch: { move(s, x, y) { const a = Math.round(deg(Math.atan2(260 - x, Math.max(1, 220 - y))) / 5) * 5; s.i = Math.max(0, Math.min(MAXI(s), a)); }, end: record } },
        sub: (s) => H.table(["", "入射角", "折射角"], R3.map(([n, k]) => [n].concat(s.rec[k] ? [`${s.rec[k][0]}°`, `${s.rec[k][1]}°`] : ["—", "—"]))),
        tasks: (s) => R3.map(([n, k]) => [`${n}：拖到 40° 以上`, Boolean(s.rec[k])]).concat([["試試垂直射入（0°）", Boolean(s.rec.zero)]]),
        panel: (s) => H.pick(s, "dir", [["in", "從空氣射入"], ["out", "射出到空氣"]]) + H.pick(s, "med", [["water", "水"], ["glass", "玻璃"]]) + H.slider(s, "i", "入射角", 0, MAXI(s), 5, "°"),
      },
    ],
    onInput(s, k) { if (k === "dir" || k === "med") s.i = 20; if (k === "i") record(s); },
    acts: { stick(s) { s.stick = true; } },
    quiz: [
      { q: "加水後看得到硬幣，是因為？", opts: ["硬幣浮起來了", "硬幣的光從水進入空氣時偏折，進入眼睛", "水會發光"], a: 1, why: "硬幣沒動，是光的路徑改變了。", hint: "看步驟 1 的橘線在水面發生什麼事。" },
      { q: "光從空氣斜斜射入水中，折射線會？", opts: ["偏向法線", "偏離法線", "不偏折"], a: 0, why: "光在水中比較慢，折射角小於入射角。", hint: "看紀錄：折射角比入射角大還是小？" },
      { q: "同樣的入射角，射入玻璃的折射角比射入水更小，表示光在玻璃中？", opts: ["比在水中快", "比在水中慢", "一樣快"], a: 1, why: "傳播越慢的介質，折射角越小。", hint: "真空＞空氣＞水＞玻璃，是哪一個量的排序？" },
      { q: "站在岸邊看池水，池底看起來比實際？", opts: ["深", "淺", "一樣"], a: 1, why: "所以看起來很淺的水，可能比你想的深。", hint: "水中的筷子看起來是往上還是往下折？" },
    ],
    win: "玩水前別相信眼睛看到的深度！",
  });
})(window);
