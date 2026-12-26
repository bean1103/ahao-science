/**
 * exp-4-4.js｜4-4 探究實作：實驗 4-2 凸透鏡的成像觀察（講義 P.44–46）｜看圖動手版
 * 拖白紙找焦距 → 拖燈和紙屏，記錄 5 種位置的成像性質
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const F = 10; // 焦距 10 cm
  const K = 6; // 步驟 2：1 cm = 6
  const LX = 260;
  const CY = 170;
  const HO = 48;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const di = (d) => (F * d) / (d - F);
  const zone = (d) => (d > 20 ? "a" : d === 20 ? "b" : d > 10 ? "c" : d === 10 ? "d" : "e");
  const ZN = { a: "兩倍焦距外", b: "兩倍焦距上", c: "2f 與 f 之間", d: "焦點上", e: "焦點以內" };
  const CHIP = { a: "2f 外", b: "2f 上", c: "f～2f", d: "f 上", e: "f 內" };
  const SPOT = { a: 30, b: 20, c: 15, d: 10, e: 6 };
  const RES = { a: ["能", "倒立縮小實像"], b: ["能", "倒立相等實像"], c: ["能", "倒立放大實像"], d: ["否", "不成像"], e: ["否", "正立放大虛像"] };
  const RAY = "#ffe07a";

  // 用 SVG 濾鏡做模糊，iPhone 的 Safari 才看得到效果
  const soft = (v) => `<filter id="lnBlur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${D.n1(v)}"/></filter>`;
  const blurred = (v, g) => (v > 0.3 ? `<g filter="url(#lnBlur)">${g}</g>` : g);
  const lens = (h) => `<path d="M ${LX} ${CY - h} Q ${LX + 34} ${CY} ${LX} ${CY + h} Q ${LX - 34} ${CY} ${LX} ${CY - h} Z" fill="url(#baLens)" stroke="${C.line}" stroke-width="4" stroke-linejoin="round"/>` + D.path(`M ${LX - 8} ${CY - h * 0.6} Q ${LX - 13} ${CY - 10} ${LX - 9} ${CY + 14}`, "#fff", 4, { extra: 'opacity=".7"' });
  const ray = (x1, y1, x2, y2, w) => D.line(x1, y1, x2, y2, RAY, w || 3);
  /** 從正面看紙屏的小視窗 */
  const front = (title, inner) => D.rect(18, 296, 150, 128, C.paper, { r: 12, s: "#fff", sw: 4 }) + `<svg x="22" y="300" width="142" height="120" viewBox="0 0 142 120">${inner}</svg>` + A.text(182, 418, title, { a: "start", size: 22, fill: C.soft });

  const P = 9.5; // 步驟 1：1 cm = 9.5
  const paper = (name, x, h) => `<g data-drag="${name}">${A.hit(x - 30, CY - h - 40, 60, h * 2 + 80)}${D.rect(x - 5, CY - h, 10, h * 2, C.paper, { r: 3, s: C.ink, sw: 2 })}${A.tag(x, CY - h - 20, name === "paper" ? "白紙" : "紙屏", "orange", { size: 22 })}</g>`;
  const building = '<g><rect x="22" y="44" width="30" height="66" fill="#4a7fa0"/><rect x="58" y="18" width="34" height="92" fill="#ee7f2c"/><rect x="98" y="58" width="26" height="52" fill="#2f9d84"/><path d="M 30 56 h 14 M 30 70 h 14 M 67 32 h 16 M 67 46 h 16 M 67 60 h 16" stroke="#fff6e4" stroke-width="6"/></g>';

  const sharp = (s) => s.d > F && Math.abs(s.p - di(s.d)) < 0.3;
  function autoRecord(s) {
    s.tip = "";
    if (sharp(s)) s.rec[zone(s.d)] = true;
  }
  function sayImage(s) {
    const z = zone(s.d);
    if (s.d > F) {
      const v = di(s.d);
      if (v > 40) return "像跑到桌子外面了，把<b>燈</b>往後退一點";
      return sharp(s) ? `清楚了！是<b>${RES[z][1]}</b>` : `像還模糊，把<b>紙屏</b>${v > s.p ? "往右" : "往左"}拖`;
    }
    if (!s.rec[z]) return "拖拖看紙屏，找得到<b>清楚的像</b>嗎？";
    return z === "d" ? "燈在焦點上，光線互相平行，<b>不成像</b>" : "從右邊透過透鏡看，是<b>正立放大虛像</b>";
  }

  define({
    show: true,
    watch: ["spot"],
    id: "g8-1-exp-4-4",
    code: "CH4 · 4-4",
    title: "探究實作｜凸透鏡的成像觀察",
    subtitle: "對應講義 P.44–46（實驗 4-2）｜移動燈和紙屏，找出清楚的像",
    state: () => ({ sc: 21, fok: false, d: 30, dTo: null, p: 25, rec: {}, tip: "" }),
    steps: [
      {
        name: "找焦距",
        ask: "大樓的像，是正的還是倒的？",
        guess: { opts: ["正的", "倒的"], right: 1, why: "光線通過透鏡後交叉，落在紙上的像就上下顛倒了。" },
        say: (s) => (s.fok && s.sc === F ? "白紙離透鏡 <b>10 cm</b> 最清楚，這就是焦距" : s.sc === F ? "變清楚了！按下按鈕<b>記錄焦距</b>" : "左右拖<b>白紙</b>，拖到像最清楚"),
        svg: (s) => {
          const x = LX + s.sc * P;
          const fx = LX + F * P;
          const b = Math.abs(s.sc - F);
          let g = A.defs + soft(b * 1.1) + D.line(14, CY, 506, CY, "rgba(255,255,255,.28)", 2, 'stroke-dasharray="8 7"');
          [-70, -35, 0, 35, 70].forEach((dy) => { g += ray(14, CY + dy, LX, CY + dy) + ray(LX, CY + dy, x, CY + dy - (dy * (x - LX)) / (fx - LX)); });
          g += lens(100) + A.text(20, 62, "遠方大樓的光 →", { a: "start", size: 22, fill: RAY });
          g += paper("paper", x, 90);
          g += D.line(LX, CY + 112, x, CY + 112, C.orange, 3) + D.line(LX, CY + 104, LX, CY + 120, C.orange, 3) + D.line(x, CY + 104, x, CY + 120, C.orange, 3) + A.tag(Math.max(LX + 48, (LX + x) / 2), CY + 142, `${s.sc} cm`, "orange", { size: 25 });
          return g + front("紙上看到的", blurred(b, `<g transform="rotate(180 71 64)">${building}</g>`)) + (b === 0 ? A.tag(224, 376, "最清楚", "teal", { size: 24 }) : "");
        },
        hand: (s) => [LX + s.sc * P, CY + 30, -104, 0],
        drags: { paper: { move(s, x) { s.sc = clamp(Math.round((x - LX) / P), 4, 24); s.tip = ""; } } },
        tasks: (s) => [["找出這個透鏡的焦距", s.fok]],
        panel: (s) => H.slider(s, "sc", "白紙到透鏡", 4, 24, 1, " cm") + H.btn("這裡最清楚", "foc", null, { kind: "orange" }) + (s.tip ? H.pill(s.tip, "warn") : ""),
      },
      {
        name: "五種位置",
        ask: "燈越靠近焦點，紙屏上的像會？",
        guess: { opts: ["越來越大", "越來越小", "大小不變"], right: 0, why: "燈從 2f 外移向焦點，實像由小變大，而且離透鏡越來越遠。" },
        say: sayImage,
        svg: (s) => {
          const ox = LX - s.d * K;
          const px = LX + s.p * K;
          const yT = CY - HO;
          const ok = sharp(s);
          let g = A.defs;
          let img = "";
          let blur = 0;
          let rays = "";
          if (s.d > F) {
            const v = di(s.d);
            const ix = LX + v * K;
            const iy = CY + (v / s.d) * HO;
            const upto = (x1, y1) => { const m = (iy - y1) / (ix - x1); return ray(x1, y1, px, y1 + m * (px - x1)); };
            rays = ray(ox, yT, LX, yT) + upto(LX, yT) + upto(ox, yT);
            blur = Math.min(11, Math.abs(s.p - v) * 1.1);
            img = blurred(blur, A.candle(71, 60 - HO * clamp(s.p / s.d, 0.2, 1.9) * 0.5, -HO * clamp(s.p / s.d, 0.2, 1.9), s.t));
          } else if (s.d === F) {
            const m = HO / (F * K);
            rays = ray(ox, yT, LX, yT) + ray(LX, yT, 512, yT + m * (512 - LX)) + ray(ox, yT, 512, yT + m * (512 - ox));
            blur = 14;
            img = blurred(blur, A.candle(71, 0, -110, s.t));
          } else {
            const v = (F * s.d) / (F - s.d);
            const ix = LX - v * K;
            const ih = (v / s.d) * HO;
            const m1 = HO / (F * K);
            const m2 = HO / (s.d * K);
            rays = ray(ox, yT, LX, yT) + ray(LX, yT, 512, yT + m1 * (512 - LX)) + ray(ox, yT, 512, yT + m2 * (512 - ox));
            if (s.rec.e) rays += D.line(LX, yT, ix, CY - ih, "#fff", 2, 'stroke-dasharray="6 6" opacity=".7"') + D.line(ox, yT, ix, CY - ih, "#fff", 2, 'stroke-dasharray="6 6" opacity=".7"') + A.candle(ix, CY, ih, s.t, 'opacity=".5"') + A.text(ix - 30, CY - ih * 0.45, "虛像", { a: "end", size: 22, fill: C.teal });
            blur = 14;
            img = blurred(blur, A.candle(71, 0, -110, s.t));
          }
          g += soft(blur) + D.line(14, CY, 506, CY, "rgba(255,255,255,.5)", 3) + rays + lens(92);
          [[-20, "2f"], [-10, "f"], [10, "f"], [20, "2f"]].forEach(([c, n]) => { g += D.circle(LX + c * K, CY, 6, C.teal, { s: C.ink }) + A.text(LX + c * K, CY + 28, n, { size: 22, fill: C.teal }); });
          if (ok) g += A.candle(px, CY, (-HO * s.p) / s.d, s.t);
          g += `<g data-drag="screen">${A.hit(px - 28, 20, 56, 250)}${D.rect(px - 4, 60, 8, 220, C.paper, { r: 3, s: C.ink, sw: 1.5, extra: `opacity="${ok ? 0.45 : 0.9}"` })}${A.tag(px, 42, "紙屏", "orange", { size: 22 })}</g>`;
          g += `<g data-drag="lamp">${A.hit(ox - 32, CY - 90, 64, 150)}${A.candle(ox, CY, HO, s.t)}${s.dTo === null ? A.ring(ox, CY - 24, 38, 0) : ""}${A.tag(ox, CY - 84, "燈", "orange", { size: 22 })}</g>`;
          return g + front("紙屏上看到的", img) + (ok ? A.tag(258, 376, RES[zone(s.d)][1], "teal", { size: 22 }) : "");
        },
        anim: (s) => s.dTo !== null,
        hand: (s) => [LX + s.p * K, CY + 40, s.p > 15 ? -60 : 60, 0],
        drags: {
          lamp: { start(s) { s.dTo = null; }, move(s, x) { s.d = clamp(Math.round((LX - x) / K), 5, 38); s.tip = ""; }, end: autoRecord },
          screen: {
            move(s, x) {
              s.p = clamp(Math.round(((x - LX) / K) * 2) / 2, 5, 40);
              if (s.d > F && Math.abs(s.p - di(s.d)) < 0.8) s.p = di(s.d); // 靠近時吸過去，手指比較好對準
            },
            end: autoRecord,
          },
        },
        sub: (s) => H.card("成像紀錄", "講義 P.45 表格", H.table(["燈的位置", "紙屏成像", "性質"], Object.keys(ZN).map((k) => [ZN[k], s.rec[k] ? RES[k][0] : "—", s.rec[k] ? RES[k][1] : "—"]))),
        tasks: (s) => [[`五種位置都看過（${Object.keys(s.rec).length}/5）`, Object.keys(s.rec).length === 5]],
        panel: (s) => `<div class="show-five">${Object.keys(CHIP).map((k) => H.btn(`${s.rec[k] ? "✓ " : ""}${CHIP[k]}`, "spot", k, { active: zone(s.d) === k })).join("")}</div>` + H.slider(s, "p", "紙屏到透鏡", 5, 40, 0.5, " cm") + H.btn("怎麼移都沒有清楚的像", "none", null, { disabled: Boolean(s.rec[zone(s.d)]) }) + (s.tip ? H.pill(s.tip, "warn") : ""),
      },
    ],
    tick(s, dt) {
      if (s.dTo === null) return false;
      const m = 34 * dt;
      const gap = s.dTo - s.d;
      s.d = Math.abs(gap) <= m ? s.dTo : s.d + Math.sign(gap) * m;
      if (s.d !== s.dTo) return false;
      s.dTo = null;
      autoRecord(s);
      return true;
    },
    onStep(s) { s.tip = ""; if (s.dTo !== null) { s.d = s.dTo; s.dTo = null; } },
    onInput(s, k) { s.tip = ""; if (k === "p") autoRecord(s); },
    acts: {
      foc(s) { s.tip = s.sc === F ? "" : "還有點模糊，再拖一下白紙。"; if (s.sc === F) s.fok = true; },
      spot(s, z) { s.tip = ""; s.dTo = SPOT[z]; },
      none(s) {
        const z = zone(s.d);
        if (z === "d" || z === "e") { s.rec[z] = true; s.tip = ""; } else s.tip = "這個位置找得到，再慢慢拖紙屏。";
      },
    },
    quiz: [
      { q: "凸透鏡成「實像」時，像一定是？", opts: ["正立的", "倒立的", "放大的"], a: 1, why: "實像都是倒立，大小則可能放大、相等或縮小。", hint: "看紀錄表，能在紙屏成像的三種都是正立還倒立？" },
      { q: "用放大鏡看小字，字要放在？", opts: ["焦點以內", "兩倍焦距上", "兩倍焦距外"], a: 0, why: "焦點以內會看到正立放大的虛像。", hint: "哪一種位置的像是正立又放大？" },
      { q: "想在紙屏上得到和燈一樣大的像，燈要放在？", opts: ["焦距上", "兩倍焦距上", "焦點以內"], a: 1, why: "物距 = 2f 時，像距也是 2f，大小相等。", hint: "找紀錄表裡「相等」那一列。" },
      { q: "照相機拍遠方的人，底片（感光元件）上的像是？", opts: ["倒立縮小的實像", "正立放大的虛像", "倒立放大的實像"], a: 0, why: "人在兩倍焦距外，像是倒立縮小的實像。", hint: "人離鏡頭很遠，屬於哪一種位置？" },
    ],
    win: "物體越靠近焦點，實像就越大、越遠。",
  });
})(window);
