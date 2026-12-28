/** exp-2-3-c.js｜2-3 自製透明碘酒無字天書（講義 P.47–48）｜寫字、噴維他命 C、噴雙氧水 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const SHEET = [30, 20, 460, 270];
  const PEN = [120, 370];
  const DEMO = [[110, 90], [150, 70], [190, 90], [190, 130], [150, 170], [110, 210], [200, 210], null, [300, 80], [260, 150], [330, 150], null, [310, 110], [310, 220]];
  const PAIR = {
    y: 398, size: 25,
    tags: [["i2", "碘（褐色）"], ["im", "碘離子（無色）"]],
    zones: [
      { k: "im", r: [264, 60, 250, 290], at: [398, 250], name: "看不見字的紙", why: "碘被維他命C還原成碘離子，沒有顏色，所以字看不見。" },
      { k: "i2", r: [6, 60, 250, 290], at: [122, 250], name: "看得見字的紙", why: "雙氧水讓碘離子變回碘，褐色又出現了。" },
    ],
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const stroke = (pts, col, w) => { let d = ""; let up = true; pts.forEach((p) => { if (!p) { up = true; return; } d += `${up ? "M" : "L"} ${D.n1(p[0])} ${D.n1(p[1])} `; up = false; }); return d ? D.path(d, col, w || 15) : ""; };
  const paper = (inner) => D.rect(...SHEET, "#fffdf4", { r: 6, s: C.ink, sw: 4 }) + inner;
  const spray = (x, y, col, n) => D.rect(x - 34, y, 68, 84, col, { r: 12, s: C.ink, sw: 3.5 }) + D.rect(x - 14, y - 18, 28, 20, "#dbe6ec", { r: 4, s: C.ink, sw: 3 }) + D.path(`M ${x - 30} ${y - 44} L ${x + 26} ${y - 44} L ${x + 26} ${y - 18} L ${x - 14} ${y - 18} L ${x - 20} ${y - 28} L ${x - 30} ${y - 28} Z`, C.ink, 3.5, { fill: "#d8604a" }) + (n ? Array.from({ length: 9 }, (_, i) => D.circle(x - 42 - D.rnd(i, 1) * 40, y - 60 - D.rnd(i, 2) * 40, 3 + D.rnd(i, 3) * 3, col)).join("") : "");
  define({
    show: true,
    id: "g8-2-exp-2-3-c",
    code: "CH2 · 2-3C",
    title: "探究實作｜無字天書",
    subtitle: "對應講義 P.47–48｜寫好的字不見了，還能叫它回來嗎？",
    state: () => ({ pts: [], len: 0, vc: 0, ho: 0, last: "", pair: K.newMatch(PAIR) }),
    watch: ["demo", "spray"],
    steps: [
      {
        name: "用碘液寫字",
        ask: "沾碘液，在紙上寫字或畫圖",
        say: (s) => (s.len > 260 ? "字是<b>褐色</b>的，因為有碘。可以繼續畫，也可以下一步" : "按住<b>紙</b>，用手指寫字"),
        svg: (s) => A.defs + `<g data-drag="pen">${paper(stroke(s.pts, "#b0682a"))}${A.hit(...SHEET)}</g>` + (s.pts.length ? "" : A.text(260, 164, "在這裡寫字", { size: 30, fill: "#c9bfa8" })) + D.path(`M ${PEN[0]} ${PEN[1] + 36} L ${PEN[0] + 170} ${PEN[1] - 44}`, "#c98a4d", 13) + D.path(`M ${PEN[0] - 34} ${PEN[1] + 50} Q ${PEN[0] - 14} ${PEN[1] + 16} ${PEN[0] + 12} ${PEN[1] + 22} Q ${PEN[0] + 4} ${PEN[1] + 46} ${PEN[0] - 34} ${PEN[1] + 50} Z`, C.ink, 3, { fill: "#b0682a" }) + K.beaker(420, 424, 110, 100, "#c27a35", 0.6) + A.text(420, 312, "稀釋的碘液", { size: 23, fill: C.soft }),
        hand: () => [150, 110, 180, 60],
        drags: {
          pen: {
            start(s, x, y) { s.pts.push(null, [clamp(x, 44, 476), clamp(y, 34, 276)]); },
            move(s, x, y) {
              const p = s.pts[s.pts.length - 1];
              const q = [clamp(x, 44, 476), clamp(y, 34, 276)];
              const d = p ? Math.hypot(q[0] - p[0], q[1] - p[1]) : 0;
              if (p && d < 5) return;
              s.pts.push(q);
              s.len += d;
            },
            end() {},
          },
        },
        tasks: (s) => [["在紙上寫字或畫圖", s.len > 260]],
        panel: () => H.row(H.btn("幫我寫「24」", "demo"), H.btn("擦掉重寫", "wipe")),
      },
      {
        name: "消失又出現",
        ask: "噴維他命C，再噴雙氧水，字會怎樣？",
        guess: { opts: ["一直都在", "消失後，不會再出現", "先消失，再出現"], right: 2, why: "維他命C把碘變成無色的碘離子，雙氧水又把碘離子變回褐色的碘。" },
        say: (s) => (s.vc < 3 ? "點<b>維他命C</b>噴瓶，噴 3 下" : s.ho < 3 ? (s.ho ? "字<b>慢慢回來</b>了，再噴" : "字不見了！換<b>雙氧水</b>噴 3 下") : "褐色的字<b>又出現</b>了"),
        svg: (s) => {
          const k = s.vc / 3 - s.ho / 3;
          const pts = s.pts.length > 3 ? s.pts : DEMO;
          let g = A.defs + paper(stroke(pts, K.mix("#b0682a", "#fffdf4", k * 0.985)));
          g += `<g data-act="spray" data-v="vc">${A.hit(90, 300, 150, 140)}${spray(150, 348, "#ffb14e", s.last === "vc")}${A.text(222, 392, `${s.vc}/3`, { size: 26, fill: s.vc < 3 ? C.orange : C.teal })}</g>`;
          g += `<g data-act="spray" data-v="ho">${A.hit(320, 300, 160, 140)}${spray(380, 348, "#8fdcff", s.last === "ho")}${A.text(452, 392, `${s.ho}/3`, { size: 26, fill: s.vc >= 3 && s.ho < 3 ? C.orange : C.soft })}</g>`;
          return g + A.text(52, 392, "維他命C", { size: 23 }) + A.text(290, 392, "雙氧水", { size: 23 });
        },
        hand: () => [150, 372, 0, -12],
        tasks: (s) => [["噴維他命C，讓字消失", s.vc >= 3], ["噴雙氧水，讓字出現", s.ho >= 3]],
        panel: (s) => H.row(H.btn("噴維他命C", "spray", "vc", { disabled: s.vc >= 3 }), H.btn("噴雙氧水", "spray", "ho", { disabled: s.vc < 3 || s.ho >= 3 })),
      },
      K.match("pair", PAIR, {
        name: "碘去哪裡了",
        ask: "哪一張紙上是碘？哪一張是碘離子？",
        first: "把<b>名牌</b>拖到兩張紙上",
        done: "碘一直都在，只是<b>換了樣子</b>",
        draw: () => A.defs + D.rect(20, 76, 204, 142, "#fffdf4", { r: 6, s: C.ink, sw: 4 }) + D.rect(296, 76, 204, 142, "#fffdf4", { r: 6, s: C.ink, sw: 4 }) + `<g transform="translate(18 64) scale(.46)">${stroke(DEMO, "#b0682a", 18)}</g>` + D.arrow(228, 116, 290, 116, C.orange, 7) + D.arrow(292, 180, 230, 180, "#8fdcff", 7) + A.text(260, 60, "噴維他命C", { size: 24, fill: C.orange }) + A.text(260, 318, "噴雙氧水", { size: 24, fill: "#8fdcff" }) + D.line(260, 192, 260, 292, "#8fdcff", 3, 'stroke-dasharray="6 7"'),
      }),
    ],
    acts: Object.assign({
      demo(s) { s.pts = DEMO.slice(); s.len = 999; },
      wipe(s) { s.pts = []; s.len = 0; },
      spray(s, v) { s.last = v; if (v === "vc") s.vc = Math.min(3, s.vc + 1); else if (s.vc >= 3) s.ho = Math.min(3, s.ho + 1); else s.last = ""; },
    }, K.matchActs("pair", PAIR)),
    quiz: [
      { q: "噴維他命C後字看不見，是因為碘？", opts: ["被還原成無色的碘離子", "被水沖走", "蒸發到空氣中"], a: 0, why: "碘離子沒有顏色，但還留在紙上。", hint: "後來噴雙氧水，字又回來了。", at: 1 },
      { q: "雙氧水讓字再出現，它的作用是？", opts: ["讓碘離子氧化成碘", "讓紙變白", "讓碘離子還原"], a: 0, why: "雙氧水讓碘離子氧化，變回褐色的碘。", hint: "雙氧水是氧化型還是還原型？", at: 1 },
      { q: "把竹筷泡過的水滴進碘液，碘液褪色了，可能表示？", opts: ["竹筷很乾淨", "竹筷可能殘留二氧化硫", "竹筷有澱粉"], a: 1, why: "二氧化硫也能讓碘還原而褪色。", hint: "哪種漂白竹筷的物質會讓別人還原？" },
      { q: "一種清潔劑能讓碘液變透明，就代表它洗得比較乾淨嗎？", opts: ["是", "不一定"], a: 1, why: "只表示它能讓碘還原，和清潔力沒有關係。", hint: "維他命C也能讓碘液變透明，它能洗衣服嗎？" },
    ],
    win: "還原讓字消失，氧化讓字回來。",
  });
})(window);
