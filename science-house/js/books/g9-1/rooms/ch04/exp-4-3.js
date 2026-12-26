/**
 * exp-4-3.js｜4-3 探究實作：串聯與並聯的電壓（講義 P.127–129）｜看圖動手版
 * 拖伏特計去量燈泡和電池 → 換成並聯再量 → 比較電池串聯和並聯
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const V = { ser: [1.5, 1.5, 3], par: [3, 3, 3] };
  const SP = { ser: [[150, 112], [370, 112], [260, 344]], par: [[150, 88], [150, 214], [180, 352]] };
  const HM = { ser: [260, 224], par: [380, 214] };
  const n = (s, k) => Object.keys(s.got[k]).length;
  const step = (k, o) => ({
    name: o.name, ask: o.ask, guess: o.guess,
    say: (s) => (n(s, k) === 3 ? o.done : n(s, k) ? "再量<b>其他地方</b>" : "把<b>伏特計</b>拖到燈泡上"),
    svg: (s) => {
      const w = k === "ser" ? "M 60 112 L 460 112 L 460 344 L 60 344 Z" : "M 60 88 L 270 88 L 270 352 L 60 352 Z M 60 214 L 270 214";
      let g = A.defs + P.wire(w, 1.6, s.t);
      const b = k === "ser" ? 0.45 : 0.95;
      g += P.bulb(...SP[k][0], b, "") + P.bulb(...SP[k][1], b, "") + P.cell(SP[k][2][0] - 38, SP[k][2][1]) + P.cell(SP[k][2][0] + 38, SP[k][2][1]);
      SP[k].forEach(([x, y], i) => { g += `<g data-act="mea" data-v="${k}|${i}">${A.hit(x - 78, y - 58, 156, 108)}</g>` + (s.got[k][i] ? A.tag(k === "ser" || i === 2 ? x : x + 86, k === "ser" && i < 2 ? y - 72 : i === 2 ? y + 50 : y - 30, `${V[k][i].toFixed(1)} 伏特`, i === 2 ? "orange" : "teal", { size: 27 }) : ""); });
      return g + (n(s, k) < 3 ? A.item(s, `vm${k}`, HM[k], [92, 92], (x, y) => D.path(`M ${x - 30} ${y + 34} Q ${x - 50} ${y + 60} ${x - 36} ${y + 72} M ${x + 30} ${y + 34} Q ${x + 50} ${y + 60} ${x + 36} ${y + 72}`, "#ff7b6b", 5) + P.meter(x, y, "？", "伏特", "#ff7b6b"), false) : A.tag(...(k === "ser" ? [260, 228] : [392, 214]), k === "ser" ? "1.5＋1.5＝3" : "都是 3 伏特", "teal", { size: 29 }));
    },
    anim: () => true,
    hand: (s) => (n(s, k) ? [600, 600, 0, 0] : [HM[k][0] + 6, HM[k][1] + 16, (SP[k][0][0] - HM[k][0]) * 0.75, (SP[k][0][1] - HM[k][1]) * 0.75]),
    drags: { [`vm${k}`]: A.drop(`vm${k}`, HM[k], SP[k].map(([x, y]) => [x - 84, y - 64, 168, 122]), (s, i) => { if (i !== undefined) s.got[k][i] = true; }) },
    tasks: (s) => [[`量三個地方（${n(s, k)}/3）`, n(s, k) === 3]],
    panel: (s) => `<div class="kit-three">${["燈泡 1", "燈泡 2", "電池"].map((t, i) => H.btn(`${s.got[k][i] ? "✓ " : "量"}${t}`, "mea", `${k}|${i}`, { disabled: Boolean(s.got[k][i]) })).join("")}</div>`,
  });

  define({
    show: true,
    id: "g9-1-exp-4-3",
    code: "CH4 · 4-3",
    title: "探究實作｜串聯與並聯的電壓",
    subtitle: "對應講義 P.127–129｜拿伏特計，量量看每個地方",
    state: () => ({ got: { ser: {}, par: {} }, bat: "", bs: {} }),
    steps: [
      step("ser", { name: "燈泡串聯", ask: "兩顆串聯，各分到多少電壓？", guess: { opts: ["都是 3 伏特", "3 伏特分成兩份"], right: 1, why: "串聯的燈泡要分電壓，1.5 加 1.5 等於 3。" }, done: "兩顆燈泡<b>分掉</b> 3 伏特" }),
      step("par", { name: "燈泡並聯", ask: "換成並聯，各得到多少電壓？", guess: { opts: ["都是 3 伏特", "3 伏特分成兩份"], right: 0, why: "並聯的燈泡兩端都直接接到電池，電壓都一樣。" }, done: "每個地方都<b>一樣</b>是 3 伏特" }),
      {
        name: "電池怎麼接",
        ask: "兩顆電池並聯，燈泡會更亮嗎？",
        guess: { opts: ["會，跟串聯一樣亮", "不會，和一顆電池一樣"], right: 1, why: "並聯的電壓還是 1.5 伏特，只是可以用比較久。" },
        say: (s) => (s.bat === "ser" ? "電池<b>串聯</b>：1.5＋1.5＝3 伏特，很亮" : s.bat === "par" ? "電池<b>並聯</b>：還是 1.5 伏特，用比較久" : "點下面，換<b>電池的接法</b>"),
        svg: (s) => {
          const b = s.bat;
          let g = A.defs;
          if (b === "par") g += P.wire("M 90 110 L 430 110 L 430 286 L 90 286 Z M 90 222 L 430 222", 0.8, s.t) + P.cell(260, 222, 96) + P.cell(260, 286, 96);
          else g += P.wire("M 90 110 L 430 110 L 430 262 L 90 262 Z", b ? 1.6 : 0, s.t) + (b ? P.cell(208, 262, 96) + P.cell(306, 262, 96) : D.rect(150, 238, 220, 48, "#16394a", { r: 10, s: C.orange, sw: 3, extra: 'stroke-dasharray="9 7"' }) + A.text(260, 271, "電池放這裡", { size: 26, fill: C.orange }));
          g += `<g transform="translate(260 114) scale(1.35) translate(-260 -114)">${P.bulb(260, 114, b === "ser" ? 1 : b ? 0.35 : 0, "")}</g>`;
          if (b) g += A.tag(96, 40, b === "ser" ? "3.0 伏特" : "1.5 伏特", b === "ser" ? "orange" : "teal", { size: 29 }) + A.text(430, 50, b === "ser" ? "很亮" : "比較暗", { size: 29 });
          return g + P.chips("bat", [["ser", "電池串聯"], ["par", "電池並聯"]], b, s.bs, 344, { size: 32, h: 76 });
        },
        anim: (s) => Boolean(s.bat),
        hand: (s) => (s.bat ? [600, 600, 0, 0] : [134, 400, 0, -10]),
        tasks: (s) => [["電池串聯", Boolean(s.bs.ser)], ["電池並聯", Boolean(s.bs.par)]],
        panel: (s) => H.row(H.btn("電池串聯", "bat", "ser", { active: s.bat === "ser" }), H.btn("電池並聯", "bat", "par", { active: s.bat === "par" })),
      },
    ],
    acts: { mea(s, v) { const [k, i] = v.split("|"); s.got[k][i] = true; }, bat(s, k) { s.bat = k; s.bs[k] = true; } },
    quiz: [
      { q: "燈泡串聯時，電壓有什麼關係？", opts: ["兩顆加起來等於電池", "每顆都和電池一樣"], a: 0, why: "串聯會分電壓。", hint: "回步驟 1，1.5 和 3 有什麼關係？", at: 0 },
      { q: "燈泡並聯時，電壓有什麼關係？", opts: ["兩顆加起來等於電池", "每顆都和電池一樣"], a: 1, why: "並聯的電壓都一樣大。", hint: "回步驟 2，看三個數字。", at: 1 },
      { q: "兩顆 1.5 伏特的電池並聯，總電壓是？", opts: ["3 伏特", "1.5 伏特"], a: 1, why: "電壓不變，但是可以用比較久。", hint: "回步驟 3 看看。", at: 2 },
      { q: "伏特計要怎麼接？", opts: ["和燈泡串聯", "和燈泡並聯"], a: 1, why: "伏特計要接在燈泡的兩端。", hint: "剛剛伏特計的兩條線，接在哪裡？" },
    ],
    win: "遙控器要放兩顆電池，就是要讓電壓變大。",
  });
})(window);
