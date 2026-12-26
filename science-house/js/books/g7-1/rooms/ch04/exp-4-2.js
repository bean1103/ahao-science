/**
 * exp-4-2.js｜4-2 探究實作：植物體內水分的運輸（講義 P.99）｜看圖動手版
 * 水中切芹菜、乙去葉、補到 10 mL → 拖時間看水位 → 切開看染紅的木質部
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = global.ScienceHouse.BioArt;
  const LV = (s, i) => 10 - s.h * (i ? 0.1 : 0.75);
  const YV = (v) => 372 - v * 15.6; // 毫升換成高度
  const CX = [150, 376];
  const KNIFE = [430, 96];
  const PIP = [264, 84];
  const CUT = [430, 100];
  const knife = (x, y) => `<g transform="translate(${D.n1(x)} ${D.n1(y)}) rotate(-28)">${D.rect(-8, -13, 74, 26, C.orange, { r: 7, s: C.ink, sw: 4 })}${D.path("M -8 -11 L -58 -11 L -70 11 L -8 11 Z", C.ink, 3.5, { fill: "#e9f1f5" })}</g>`;
  const leafy = (x, y, k) => [[-34, 0, -40], [0, -20, 0], [34, 0, 40]].map(([a, b, r]) => `<g transform="translate(${D.n1(x + a * k)} ${D.n1(y + b * k)}) rotate(${r}) scale(${k})"><path d="M 0 26 Q -34 14 -28 -10 Q -16 -14 -14 -26 Q 0 -44 14 -26 Q 16 -14 28 -10 Q 34 14 0 26 Z" fill="#56b35a" stroke="${C.ink}" stroke-width="3.5"/></g>`).join("");
  const stalk = (x, y0, y1, red) => D.rect(x - 13, y0, 26, y1 - y0, "#b9df8a", { r: 6, s: C.ink, sw: 3.5 }) + (red ? [-5, 1, 7].map((d) => D.line(x + d, y0 + 6, x + d, y1 - 4, "#d9412b", 2.5)).join("") : D.line(x - 4, y0 + 6, x - 4, y1 - 6, "#8dbd62", 3));
  const cyl = (s, i, v) => {
    const x = CX[i];
    let g = A.water(x - 34, 68, YV(v), 372, "rgba(226,59,59,.72)") + stalk(x, 120, 362, s.h > 1);
    g += i === 0 || (!s.strip && s.step === 0) ? `<g ${i ? 'data-act="strip"' : ""}>${i ? A.hit(x - 74, 30, 148, 130) : ""}${leafy(x, 96, 1.05)}</g>` : D.line(x - 12, 118, x + 12, 114, C.ink, 5);
    for (let k = 0; k <= 10; k += 1) g += D.line(x + 34, YV(k), x + (k % 5 ? 22 : 12), YV(k), "#fff", 2.5);
    return g + A.glass(x - 34, 68, 184, 372) + A.text(x + 44, YV(10) + 8, "10", { size: 23, a: "start", fill: C.soft });
  };

  define({
    show: true,
    id: "g7-1-exp-4-2",
    code: "CH4 · 4-2",
    title: "探究實作｜植物體內水分的運輸",
    subtitle: "對應講義 P.99｜有葉子和沒葉子的芹菜，誰喝水比較多？",
    state: () => ({ cut: false, strip: false, fill: false, h: 0, full: false, slice: false }),
    steps: [
      {
        name: "準備芹菜",
        ask: "為什麼要在水裡切芹菜？",
        guess: { opts: ["切起來比較軟", "不讓空氣跑進細管子", "把芹菜洗乾淨"], right: 1, why: "空氣跑進細管子會擋住水，水就不容易往上送。" },
        say: (s) => (s.fill ? "兩筒都是 <b>10 mL</b>，只差<b>有沒有葉子</b>" : s.strip ? "把<b>紅墨水</b>拖過去，加到 10 mL" : s.cut ? "點<b>乙的葉子</b>，把葉子摘掉" : "把<b>刀子</b>拖到水裡的莖上"),
        svg: (s) => {
          if (!s.cut) return A.defs + A.table(410) + A.water(40, 330, 196, 406) + `<g transform="rotate(62 200 280)">${stalk(200, 170, 420)}${leafy(200, 140, 1.1)}</g>` + D.line(222, 226, 190, 330, C.orange, 5, 'stroke-dasharray="9 8"') + A.glass(40, 330, 160, 406) + A.item(s, "knife", KNIFE, [144, 96], knife) + A.text(430, 184, "美工刀", { size: 25 });
          const v = s.fill ? 10 : 5;
          let g = A.defs + A.table(388) + cyl(s, 0, v) + cyl(s, 1, v) + A.text(CX[0], 430, "甲　有葉子", { size: 26, fill: C.teal }) + A.text(CX[1], 430, s.strip ? "乙　沒葉子" : "乙", { size: 26, fill: C.orange });
          if (!s.strip) g += B.aim(CX[1] - 78, 34, 156, 114);
          else if (!s.fill) g += A.item(s, "pip", PIP, [70, 140], B.pip("#e23b3b"));
          return g;
        },
        hand: (s) => (s.strip ? [268, 110, -90, 90] : s.cut ? [380, 110, 0, -10] : [430, 120, -210, 150]),
        drags: { knife: A.drop("knife", KNIFE, [80, 180, 290, 240], (s) => { s.cut = true; }), pip: A.drop("pip", PIP, [[60, 60, 170, 330], [300, 60, 170, 330]], (s) => { s.fill = true; }) },
        tasks: (s) => [["在水裡切斷莖", s.cut], ["摘掉乙的葉子", s.strip], ["紅墨水加到 10 mL", s.fill]],
        panel: (s) => `<div class="kit-three">${H.btn("水中切莖", "cut", null, { kind: s.cut ? "" : "orange", disabled: s.cut })}${H.btn("摘乙的葉", "strip", null, { kind: s.cut && !s.strip ? "orange" : "", disabled: !s.cut || s.strip })}${H.btn("加到 10", "fill", null, { kind: s.strip && !s.fill ? "orange" : "", disabled: !s.strip || s.fill })}</div>`,
      },
      {
        name: "等 6 小時",
        ask: "哪一筒的水，會少得比較多？",
        guess: { opts: ["甲，有葉子", "乙，沒葉子", "一樣多"], right: 0, why: "葉子會蒸散水分，把水從莖往上拉。沒有葉子，水就幾乎不動。" },
        say: (s) => (s.h >= 6 ? "甲少了 <b>4.5 mL</b>，乙只少 0.6 mL" : `拖下面的<b>時鐘</b>，現在 ${s.h} 小時`),
        svg: (s) => {
          let g = A.defs + `<g transform="translate(0 -22) scale(1 .86)">${cyl(s, 0, LV(s, 0))}${cyl(s, 1, LV(s, 1))}</g>`;
          if (s.h > 0) g += [[92, 40], [150, 24], [208, 40]].map(([x, y]) => D.path(`M ${x} ${y} q 8 -8 0 -16 q -8 -8 0 -16`, "#bdeaff", 4)).join("");
          g += A.tag(CX[0] - 88, 200, `${LV(s, 0).toFixed(1)}`, "teal", { size: 29, w: 88 }) + A.tag(CX[1] - 88, 200, `${LV(s, 1).toFixed(1)}`, "orange", { size: 29, w: 88 }) + A.text(CX[0] - 88, 246, "mL", { size: 23, fill: C.soft }) + A.text(CX[1] - 88, 246, "mL", { size: 23, fill: C.soft });
          return g + A.text(CX[0], 330, "甲　有葉子", { size: 26, fill: C.teal }) + A.text(CX[1], 330, "乙　沒葉子", { size: 26, fill: C.orange }) + B.track(s.h / 6, 388, "6");
        },
        hand: () => [64, 402, 180, 0],
        drags: { time: B.trackDrag("h", 6) },
        sub: (s) => H.table(["", "0 時", "2 時", "4 時", "6 時"], [["甲", 10, 8.5, 7, 5.5], ["乙", 10, 9.8, 9.6, 9.4]].map((r) => r.map((v, i) => (i < 2 ? (i ? v.toFixed(1) : v) : s.h >= (i - 1) * 2 ? v.toFixed(1) : "—")))),
        tasks: (s) => [["等到 6 小時", s.full]],
        panel: (s) => H.slider(s, "h", "經過時間", 0, 6, 1, " 小時"),
      },
      {
        name: "切開看",
        ask: "紅墨水走的是哪一種管子？",
        guess: { opts: ["木質部", "韌皮部", "整根莖都走"], right: 0, why: "只有木質部染成紅色。木質部送水，韌皮部送養分。" },
        say: (s) => (s.slice ? "紅點就是送水的<b>木質部</b>" : "把<b>刀子</b>拖到莖上，切開它"),
        svg: (s) => {
          if (!s.slice) return A.defs + A.table(400) + `<g transform="rotate(90 220 300) scale(1)">${D.rect(180, 120, 80, 340, "#b9df8a", { r: 16, s: C.ink, sw: 5 })}${[196, 212, 228, 244].map((x) => D.line(x, 132, x, 448, "#d9412b", 4)).join("")}</g>` + D.line(220, 240, 220, 362, C.orange, 5, 'stroke-dasharray="9 8"') + A.item(s, "cut2", CUT, [144, 96], knife);
          return A.defs + D.path("M 34 150 Q 34 330 172 330 Q 310 330 310 150 Q 268 190 172 190 Q 76 190 34 150 Z", C.ink, 6, { fill: "#d6efae" }) + [[62, 214], [86, 254], [120, 282], [160, 296], [200, 294], [238, 276], [268, 246], [286, 208]].map(([x, y]) => D.circle(x, y, 15, "#b4d987", { s: "#7fae55", sw: 3 }) + D.circle(x, y, 9, "#d9412b", { s: "#8e1f12", sw: 2 })).join("") + A.text(172, 96, "橫著切", { size: 28 }) + A.tag(172, 386, "紅點＝木質部", "orange", { size: 27 }) +
            D.rect(366, 128, 112, 212, "#d6efae", { r: 12, s: C.ink, sw: 6 }) + [386, 408, 430, 452].map((x) => D.line(x, 134, x, 334, "#d9412b", 7)).join("") + A.text(422, 96, "直著切", { size: 28 }) + A.text(422, 394, "一條條細管", { size: 25, fill: C.orange });
        },
        hand: () => [430, 130, -190, 150],
        drags: { cut2: A.drop("cut2", CUT, [40, 200, 360, 220], (s) => { s.slice = true; }) },
        tasks: (s) => [["切開莖，找到紅點", s.slice]],
        panel: (s) => H.btn("切開莖", "slice", null, { kind: s.slice ? "" : "orange", disabled: s.slice }),
      },
    ],
    onInput(s) { if (s.h >= 6) s.full = true; },
    acts: { cut(s) { s.cut = true; }, strip(s) { if (s.cut) s.strip = true; }, fill(s) { if (s.strip) s.fill = true; }, slice(s) { s.slice = true; } },
    quiz: [
      { q: "哪一筒的水下降比較多？為什麼？", opts: ["甲，葉子蒸散把水往上拉", "乙，沒有葉子擋住"], a: 0, why: "蒸散作用是水往上走的主要力量。", hint: "回步驟 2，看兩筒最後剩多少。", at: 1 },
      { q: "莖裡面染成紅色的是什麼構造？", opts: ["木質部，負責送水", "韌皮部，負責送養分"], a: 0, why: "水從根沿著木質部送到葉子。", hint: "紅墨水是跟著水走的。" },
      { q: "為什麼要把乙的葉子摘掉？", opts: ["讓芹菜輕一點", "和有葉子的甲比較"], a: 1, why: "只差葉子，才知道葉子的影響。", hint: "兩筒除了葉子，還有別的不同嗎？" },
    ],
    win: "大樹就是這樣，把水送到最高的葉子。",
  });
})(window);
