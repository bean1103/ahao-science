/** exp-6-3-a.js｜6-3 影響壓力的因素（講義 P.55）｜瓶子正立倒立、水量、磚塊三種放法、壓力公式 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const pet = (x, y, k, flip, w) => {
    const lv = 150 * k;
    const b = D.path("M -14 0 L -14 -16 L 14 -16 L 14 0", "none", 0);
    const shape = "M -13 -196 L -13 -180 Q -38 -166 -38 -140 L -38 -8 Q -38 0 -30 0 L 30 0 Q 38 0 38 -8 L 38 -140 Q 38 -166 13 -180 L 13 -196 Z";
    const id = `pt${Math.round(x)}${flip ? "f" : ""}`;
    return `${b}<g transform="translate(${x} ${y})${flip ? " translate(0 -208) scale(1 -1)" : ""}"><clipPath id="${id}"><path d="${shape}"/></clipPath><g clip-path="url(#${id})">${flip ? D.rect(-44, -208, 88, 58 + lv, "url(#baWater)", { r: 0 }) : D.rect(-44, -lv - (k === 1 ? 26 : 0), 88, lv + 30, "url(#baWater)", { r: 0 })}</g>${D.path(shape, C.line, 4, { fill: "rgba(255,255,255,.08)" })}${D.rect(-17, -208, 34, 15, C.orange, { r: 4, s: C.ink, sw: 2.5 })}</g>${w || ""}`;
  };
  /** 海綿：在 x 被寬 bw 的東西壓下 d */
  const sponge = (x, top, d, bw) => D.path(`M ${x - 110} ${top} L ${x - bw / 2 - 16} ${top} Q ${x - bw / 2} ${top} ${x - bw / 2} ${top + d} L ${x + bw / 2} ${top + d} Q ${x + bw / 2} ${top} ${x + bw / 2 + 16} ${top} L ${x + 110} ${top} L ${x + 110} ${top + 76} L ${x - 110} ${top + 76} Z`, C.ink, 3.5, { fill: "#f3cf4e" }) + Array.from({ length: 12 }, (_, i) => D.circle(x - 94 + i * 17, top + 48 + (i % 3) * 9, 4, "#c99f22")).join("");
  const POS = { flat: ["平放", 200, 96, 48, 10], side: ["側放", 100, 96, 96, 20], up: ["直立", 50, 48, 190, 40] };
  define({
    show: true,
    id: "g8-2-exp-6-3-a",
    code: "CH6 · 6-3A",
    title: "探究實作｜影響壓力的因素",
    subtitle: "對應講義 P.55｜一樣重的瓶子，為什麼壓得不一樣深？",
    state: () => ({ flip: false, half: false, pos: "flat", seen: {} }),
    watch: ["flip", "half", "pos"],
    steps: [
      {
        name: "正立和倒立",
        ask: "把右邊的瓶子倒立，海綿會陷得更深嗎？",
        guess: { opts: ["更深", "更淺", "一樣深"], right: 0, why: "重量一樣，但瓶蓋的面積小很多，每一平方公分受到的力變大，所以陷得深。" },
        say: (s) => (s.flip ? "重量一樣，<b>接觸面積小</b>，陷得<b>更深</b>" : "點右邊的<b>瓶子</b>，讓它倒立"),
        svg: (s) => A.defs + A.table(404) + sponge(130, 328, 12, 78) + pet(130, 340, 1, false) + sponge(390, 328, s.flip ? 46 : 12, s.flip ? 36 : 78) + `<g data-act="flip">${A.hit(330, 100, 120, 260)}${pet(390, s.flip ? 374 : 340, 1, s.flip)}</g>` + A.text(130, 60, "正立", { size: 28 }) + A.text(390, 60, s.flip ? "倒立" : "正立", { size: 28, fill: s.flip ? C.orange : "#fff" }) + A.text(260, 100, "都是 600 gw", { size: 23, fill: C.soft }) + (s.flip ? D.arrow(476, 300, 440, 362, C.orange, 6) : ""),
        hand: () => [390, 230, 0, -12],
        tasks: (s) => [["把瓶子倒立，比較凹陷", s.flip]],
        panel: (s) => H.btn(s.flip ? "放回正立" : "把右邊倒立", "flip", null, { kind: "orange" }),
      },
      {
        name: "水倒掉一半",
        ask: "兩瓶都正立，水少一半的會陷得？",
        guess: { opts: ["比較深", "比較淺", "一樣深"], right: 1, why: "接觸面積一樣，重量小的，壓力就小。" },
        say: (s) => (s.half ? "面積一樣，<b>比較輕</b>的陷得<b>比較淺</b>" : "點右邊的<b>瓶子</b>，倒掉一半的水"),
        svg: (s) => A.defs + A.table(404) + sponge(130, 328, 22, 78) + pet(130, 350, 1, false) + sponge(390, 328, s.half ? 10 : 22, 78) + `<g data-act="half">${A.hit(330, 100, 120, 260)}${pet(390, s.half ? 338 : 350, s.half ? 0.5 : 1, false)}</g>` + A.text(130, 60, "600 gw", { size: 30 }) + A.text(390, 60, s.half ? "300 gw" : "600 gw", { size: 30, fill: s.half ? C.orange : "#fff" }) + A.text(260, 100, "瓶底一樣大", { size: 23, fill: C.soft }) + (s.half ? D.line(20, 350, 240, 350, C.orange, 3, 'stroke-dasharray="7 6"') + D.line(280, 338, 500, 338, C.orange, 3, 'stroke-dasharray="7 6"') : ""),
        hand: () => [390, 230, 0, -12],
        tasks: (s) => [["倒掉一半的水，比較凹陷", s.half]],
        panel: (s) => H.btn(s.half ? "再裝滿" : "倒掉一半", "half", null, { kind: "orange" }),
      },
      {
        name: "算出壓力",
        ask: "同一塊磚，怎麼放壓力最大？",
        guess: { opts: ["平放", "側放", "直立"], right: 2, why: "直立時接觸面積最小，2000 ÷ 50 = 40，壓力最大。" },
        say: (s) => `2000 gw ÷ ${POS[s.pos][1]} cm² = <b>${POS[s.pos][4]} gw/cm²</b>`,
        svg: (s) => {
          const [, a, w, h, p] = POS[s.pos];
          const W = s.pos === "flat" ? 190 : w;
          const d = p * 0.9;
          return A.defs + K.chips("pos", Object.keys(POS).map((k) => [k, POS[k][0]]), s.pos, s.seen, 8) + A.table(404) + D.path(`M 20 328 L ${160 - W / 2 - 12} 328 Q ${160 - W / 2} 328 ${160 - W / 2} ${328 + d} L ${160 + W / 2} ${328 + d} Q ${160 + W / 2} 328 ${160 + W / 2 + 12} 328 L 300 328 L 300 404 L 20 404 Z`, C.ink, 3.5, { fill: "#f3cf4e" }) + K.block(160, 328 + d, W, h, "#c0563c", W > 70 ? "2000" : "", 25) + (W > 70 ? "" : A.text(160, 328 + d - h - 14, "2000", { size: 25 })) + A.text(410, 110, "接觸面積", { size: 24, fill: C.soft }) + A.text(410, 150, `${a} cm²`, { size: 34, fill: C.teal }) + A.text(410, 208, "壓力", { size: 24, fill: C.soft }) + A.text(410, 252, String(p), { size: 46, fill: C.orange }) + A.text(410, 284, "gw/cm²", { size: 24 }) + D.rect(330, 310, 160, 24, "rgba(255,255,255,.1)", { r: 8 }) + D.rect(330, 310, p * 4, 24, C.orange, { r: 8 }) + A.text(410, 380, "力 ÷ 面積", { size: 27 });
        },
        hand: () => [430, 40, 0, -12],
        sub: (s) => H.table(["放法", "面積 cm²", "壓力"], Object.keys(POS).map((k) => [POS[k][0], POS[k][1], s.seen[k] ? POS[k][4] : "—"])),
        tasks: (s) => [[`三種放法都試過（${Object.keys(s.seen).length}/3）`, Object.keys(s.seen).length === 3]],
        panel: (s) => `<div class="kit-three">${Object.keys(POS).map((k) => H.btn(POS[k][0], "pos", k, { active: s.pos === k })).join("")}</div>`,
      },
    ],
    acts: {
      flip(s) { s.flip = !s.flip; },
      half(s) { s.half = !s.half; },
      pos(s, k) { s.pos = k; s.seen[k] = true; },
    },
    quiz: [
      { q: "兩根食指壓住筆的兩端，哪一邊比較痛？", opts: ["筆尖那邊", "平的那邊", "一樣痛"], a: 0, why: "兩邊的力一樣大，筆尖面積小，壓力大。", hint: "面積小，壓力會怎樣？" },
      { q: "壓力的算法是？", opts: ["力 × 面積", "力 ÷ 面積", "面積 ÷ 力"], a: 1, why: "壓力是單位面積受到的力。", hint: "看步驟 3 的算式。", at: 2 },
      { q: "書包背帶做得寬寬的，是為了？", opts: ["增加面積，減少壓力", "減少面積，增加壓力", "讓書包變輕"], a: 0, why: "面積大，肩膀比較不痛。", hint: "重量沒變，變的是哪一個？" },
      { q: "重 300 gw 的盒子，底面積 30 cm²，對桌面的壓力是？", opts: ["10 gw/cm²", "270 gw/cm²", "9000 gw/cm²"], a: 0, why: "300 ÷ 30 = 10。", hint: "力 ÷ 面積。" },
    ],
    win: "力越大、面積越小，壓力就越大。",
  });
})(window);
