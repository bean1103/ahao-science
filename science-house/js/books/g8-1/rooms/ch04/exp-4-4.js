/**
 * exp-4-4.js｜4-4 探究實作：實驗 4-2 凸透鏡的成像觀察（講義 P.44–46）
 * 找焦距 → 移動燈與紙屏，記錄 5 種位置的成像性質
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const F = 10;
  const K = 6;
  const LX = 260;
  const CY = 140;
  const HO = 30;
  const di = (d) => (F * d) / (d - F);
  const zone = (d) => (d > 20 ? "a" : d === 20 ? "b" : d > 10 ? "c" : d === 10 ? "d" : "e");
  const ZN = { a: "兩倍焦距外（> 2f）", b: "兩倍焦距上（= 2f）", c: "2f 與 f 之間", d: "焦距上（= f）", e: "焦點以內（< f）" };
  const RES = { a: ["能", "倒立縮小實像"], b: ["能", "倒立相等實像"], c: ["能", "倒立放大實像"], d: ["否", "不成像"], e: ["否", "正立放大虛像"] };
  const lens = () => D.path(`M ${LX} 62 Q ${LX + 20} ${CY} ${LX} 218 Q ${LX - 20} ${CY} ${LX} 62 Z`, "#cfe6f0", 3, { fill: "rgba(150,215,245,.35)" });
  const candle = (x, y, h, op, blur) => {
    const u = h / 30;
    return `<g transform="translate(${D.n1(x)} ${D.n1(y)}) scale(${D.n1(Math.abs(u) * 100) / 100} ${D.n1(u * 100) / 100})" opacity="${op || 1}" ${blur ? `style="filter:blur(${D.n1(blur)}px)"` : ""}>${D.rect(-4, -18, 8, 18, "#fff", { r: 1 })}<path d="M 0 -17 C -7 -21 -3 -27 0 -32 C 3 -27 7 -21 0 -17 Z" fill="#ff8a3c"/></g>`;
  };

  define({
    id: "g8-1-exp-4-4",
    code: "CH4 · 4-4",
    title: "探究實作｜凸透鏡的成像觀察",
    subtitle: "對應講義 P.44–46（實驗 4-2）｜移動燈和紙屏，找出清楚的像",
    state: () => ({ sc: 20, fok: false, d: 30, p: 25, rec: {}, tip: "", ok: false }),
    steps: [
      {
        name: "找焦距", kicker: "步驟 1 · 對準遠方的大樓", title: "移動白紙，找到最清楚的位置",
        round: "遠方的光近似平行光", premise: (s) => `白紙離透鏡 ${s.sc} cm`,
        svg: (s) => {
          const x = LX + s.sc * 9;
          const fx = LX + F * 9;
          let g = lens() + D.line(20, CY, 500, CY, "rgba(255,255,255,.3)", 1.5, 'stroke-dasharray="8 6"');
          [-50, -25, 0, 25, 50].forEach((dy) => { const y2 = CY + dy - (dy * (x - LX)) / (fx - LX); g += D.line(20, CY + dy, LX, CY + dy, "#ffd84a", 2) + D.line(LX, CY + dy, x, y2, "#ffd84a", 2); });
          g += D.rect(x - 3, 70, 6, 140, "#fff");
          const b = Math.abs(s.sc - F);
          const bl = (o) => `<g style="filter:blur(${b}px)">${o}</g>`;
          g += D.rect(18, 206, 124, 84, "#dfeaf0", { r: 6, s: "#fff" }) + bl(`<g transform="rotate(180 80 248)">${D.rect(44, 238, 22, 38, "#5b7688")}${D.rect(70, 222, 24, 54, "#e07a5f")}${D.rect(98, 246, 20, 30, "#4d9480")}</g>`) + D.text(154, 278, b === 0 ? "最清楚！大樓是倒立的" : "模糊的像", { a: "start", size: 17, fill: b === 0 ? "#7ee3bd" : "#ffd84a" });
          return g + D.text(70, 40, "遠方大樓的光") + D.text(x, 60, "白紙");
        },
        tasks: (s) => [["找出這個透鏡的焦距", s.fok]],
        panel: (s) => H.slider(s, "sc", "白紙到透鏡的距離", 5, 25, 1, " cm") + H.btn("這裡最清楚，記錄焦距", "foc", null, { kind: "teal" }) + (s.tip ? H.pill(s.tip, s.ok ? "success" : "warn") : ""),
      },
      {
        name: "五種位置", kicker: "步驟 2 · 焦距 f = 10 cm", title: "移動燈，再移動紙屏找清楚的像",
        round: (s) => ZN[zone(s.d)], premise: (s) => `物距 ${s.d} cm，紙屏 ${s.p} cm`,
        svg: (s) => {
          const ox = LX - s.d * K;
          let g = D.line(10, CY, 510, CY, "rgba(255,255,255,.4)", 1.5) + lens();
          [[-20, "2f"], [-10, "f"], [10, "f"], [20, "2f"]].forEach(([c, n]) => { g += D.circle(LX + c * K, CY, 4, "#fff") + D.text(LX + c * K, CY + 22, n, { size: 15 }); });
          const px = LX + s.p * K;
          g += D.rect(px - 2, 40, 4, 200, "rgba(255,255,255,.65)");
          const yT = CY - HO;
          if (s.d > F) {
            const v = di(s.d);
            const ix = LX + v * K;
            const ih = (v / s.d) * HO;
            const ext = (x1, y1, x2, y2) => { const m = (y2 - y1) / (x2 - x1); return D.line(x1, y1, 516, y1 + m * (516 - x1), "rgba(255,216,74,.75)", 2); };
            g += D.line(ox, yT, LX, yT, "#ffd84a", 2) + ext(LX, yT, ix, CY + ih) + ext(ox, yT, ix, CY + ih);
            const blur = Math.min(9, Math.abs(s.p - v) * 0.9);
            g += candle(px, CY, -(s.p / s.d) * HO, blur > 0.5 ? 0.6 : 1, blur > 0.5 ? blur : 0);
          } else if (s.d === F) {
            g += D.line(ox, yT, LX, yT, "#ffd84a", 2) + D.line(LX, yT, 516, yT + HO * (256 / 60), "rgba(255,216,74,.75)", 2) + D.line(ox, yT, 516, yT + (HO / 60) * (516 - ox), "rgba(255,216,74,.75)", 2) + D.text(400, 40, "光線平行，不會交會", { fill: "#ffd84a", size: 16 });
          } else {
            const v = (F * s.d) / (F - s.d);
            const ix = LX - v * K;
            const ih = (v / s.d) * HO;
            g += D.line(ox, yT, LX, yT, "#ffd84a", 2) + D.line(LX, yT, 516, yT + (HO / 60) * 256, "rgba(255,216,74,.75)", 2) + D.line(ox, yT, 516, yT + (HO / (s.d * K)) * (516 - ox), "rgba(255,216,74,.75)", 2) + D.line(LX, yT, ix, CY - ih, "rgba(255,255,255,.5)", 1.5, 'stroke-dasharray="5 5"') + D.line(ox, yT, ix, CY - ih, "rgba(255,255,255,.5)", 1.5, 'stroke-dasharray="5 5"') + candle(ix, CY, ih, 0.55) + D.text(80, 280, "從右邊透過透鏡看，才看得到虛像", { a: "start", fill: "#b7d3e3" });
          }
          g += candle(ox, CY, HO) + D.text(ox, CY + 44, "燈", { fill: "#ff8a5c", size: 16 }) + D.text(px, 32, "紙屏");
          return g;
        },
        sub: (s) => H.card("成像紀錄", "講義 P.45 表格", H.table(["燈的位置", "紙屏成像", "性質"], Object.keys(ZN).map((k) => [ZN[k], s.rec[k] ? RES[k][0] : "—", s.rec[k] ? RES[k][1] : "—"]))),
        tasks: (s) => [[`五種位置都記錄（${Object.keys(s.rec).length}/5）`, Object.keys(s.rec).length === 5]],
        panel: (s) => H.slider(s, "d", "燈到透鏡（物距）", 5, 40, 1, " cm") + H.slider(s, "p", "紙屏到透鏡", 5, 40, 0.5, " cm") + H.btn("記錄這個位置", "rec", null, { kind: "teal" }) + (s.tip ? H.pill(s.tip, s.ok ? "success" : "warn") : H.desc("提示：物距 30、20、15、10、7 cm 都試試看。")),
      },
    ],
    onStep(s) { s.tip = ""; },
    onInput(s) { s.tip = ""; },
    acts: {
      foc(s) { s.ok = s.sc === F; if (s.ok) s.fok = true; s.tip = s.ok ? "焦距是 10 cm！遠方來的平行光會聚在焦點上。" : "像還有點模糊，再移動一下。"; },
      rec(s) {
        const z = zone(s.d);
        if (s.d > F) {
          const v = di(s.d);
          if (v > 40) { s.ok = false; s.tip = "像在桌子外面太遠了，把燈往後移一點（物距 14 cm 以上）。"; return; }
          if (Math.abs(v - s.p) > 0.6) { s.ok = false; s.tip = `紙屏上的像還是模糊的，${v > s.p ? "把紙屏往遠處移" : "把紙屏往透鏡移"}。`; return; }
        }
        s.ok = true;
        s.rec[z] = true;
        s.tip = z === "d" ? "燈在焦點上：折射後的光線互相平行，找不到像。" : z === "e" ? "紙屏上怎麼移都沒有像；從另一側透過透鏡看，會看到正立放大的虛像，這就是放大鏡。" : `紙屏上出現${RES[z][1]}。`;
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
