/**
 * exp-3-3.js｜3-3 探究實作：光與光合作用（講義 P.74–75）｜看圖動手版
 * 拆鋁箔、煮軟葉片 → 酒精隔水加熱脫色 → 漂洗後滴碘液，看哪裡有澱粉
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = global.ScienceHouse.BioArt;
  /** 葉片：a 照光處顏色、b 遮光處顏色 */
  const leafArt = (x, y, k, a, b, foil) => `<g transform="translate(${D.n1(x)} ${D.n1(y)}) scale(${k})"><clipPath id="lf${Math.round(k * 100)}"><path d="M 0 -150 Q 104 -60 88 40 Q 70 118 0 150 Q -70 118 -88 40 Q -104 -60 0 -150 Z"/></clipPath><path d="M 0 146 L 0 190" stroke="#4f7d3c" stroke-width="10" stroke-linecap="round"/><g clip-path="url(#lf${Math.round(k * 100)})"><rect x="-110" y="-160" width="220" height="320" fill="${a}"/><rect x="-110" y="-40" width="220" height="84" fill="${b}"/></g><path d="M 0 -150 Q 104 -60 88 40 Q 70 118 0 150 Q -70 118 -88 40 Q -104 -60 0 -150 Z" fill="none" stroke="${C.ink}" stroke-width="5"/><path d="M 0 -130 L 0 146 M 0 -80 L 46 -104 M 0 -80 L -46 -104 M 0 -10 L 74 -44 M 0 -10 L -74 -44 M 0 66 L 72 36 M 0 66 L -72 36" stroke="rgba(13,34,48,.35)" stroke-width="4" fill="none"/>${foil ? '<rect x="-112" y="-46" width="224" height="96" rx="8" fill="url(#baSteel)" stroke="#0d2230" stroke-width="4"/><path d="M -90 -30 L -50 30 M -30 -36 L 0 36 M 30 -30 L 60 34 M 80 -34 L 98 10" stroke="#fff" stroke-width="4" opacity=".7"/>' : ""}</g>`;
  const FOIL = [170, 206];
  const LEAF = [150, 200];
  const JAR = [260, 92];
  const SOAK = [140, 180];
  const PIP = [452, 120];
  const ALC = (s) => `rgba(${Math.round(225 - 150 * s.de)},${Math.round(240 - 60 * s.de)},${Math.round(248 - 150 * s.de)},.85)`;
  const mixc = (k) => `rgb(${Math.round(70 + 166 * k)},${Math.round(160 + 68 * k)},${Math.round(90 + 110 * k)})`;
  const boil = (s) => { if (s.foil && !s.soft) s.soft = 0.01; };
  const heat = (s, i) => { if (i === 0) { s.warn = true; return; } s.warn = false; if (!s.de) s.de = 0.01; s.bath = true; };
  const pot = (x, w, t, on) => A.water(x, w, 266, 366, "rgba(255,154,120,.5)") + (on ? A.bubbles(x + 10, w - 20, 272, 356, t, 9) : "") + A.glass(x, w, 226, 366);

  define({
    show: true,
    id: "g7-1-exp-3-3",
    code: "CH3 · 3-3",
    title: "探究實作｜光與光合作用",
    subtitle: "對應講義 P.74–75｜包住鋁箔的地方，也會有澱粉嗎？",
    state: () => ({ foil: false, soft: 0, de: 0, bath: false, warn: false, wash: false, io: false }),
    watch: ["boil", "heat", "io"],
    steps: [
      {
        name: "煮軟葉片",
        ask: "葉子中間包鋁箔，是為了什麼？",
        guess: { opts: ["幫葉子保暖", "讓那裡照不到光", "防止蟲咬"], right: 1, why: "包住的地方照不到光，就能和有照光的地方比較。" },
        say: (s) => (s.soft >= 1 ? "葉子<b>煮軟了</b>，還是綠色的" : s.soft ? "用沸水把葉子<b>煮軟</b>" : s.foil ? "把<b>葉子</b>拖進沸水裡" : "把<b>鋁箔</b>拉下來"),
        svg: (s) => {
          let g = A.defs + A.table(410) + pot(318, 176, s.t, true);
          if (!s.foil) g += leafArt(150, 200, 0.98, "#46a05a", "#63b074", false) + A.item(s, "foil", FOIL, [214, 88], (x, y) => D.rect(x - 128, y - 44, 220, 92, "url(#baSteel)", { r: 8, s: C.ink, sw: 4 }) + D.path(`M ${D.n1(x - 104)} ${D.n1(y - 30)} l 36 60 M ${D.n1(x - 44)} ${D.n1(y - 34)} l 30 66 M ${D.n1(x + 20)} ${D.n1(y - 30)} l 28 62`, "#fff", 4, { extra: 'opacity=".7"' }) + A.text(x - 18, y + 12, "鋁箔", { size: 28, fill: C.ink }));
          else if (!s.soft) g += A.item(s, "leaf", LEAF, [180, 340], (x, y) => leafArt(x, y, 0.98, "#46a05a", "#63b074", false));
          else g += `<g transform="rotate(${s.soft >= 1 ? 14 : 0} 406 300)">${leafArt(406, 272, 0.5, "#46a05a", "#63b074", false)}</g>` + A.water(318, 176, 300, 366, "rgba(255,154,120,.28)");
          return g + A.text(406, 204, "沸水", { size: 27, fill: C.orange }) + (s.soft >= 1 ? A.tag(150, 200, "煮軟了", "teal", { size: 30 }) : "");
        },
        anim: (s) => s.foil && s.soft < 1,
        hand: () => [190, 226, 130, -60],
        drags: { foil: A.drop("foil", FOIL, [[0, 0, 80, 440], [240, 0, 280, 440], [0, 0, 520, 120], [0, 300, 520, 140]], (s) => { s.foil = true; }), leaf: A.drop("leaf", LEAF, [270, 60, 250, 370], boil) },
        tasks: (s) => [["拆下鋁箔", s.foil], ["煮軟葉片", s.soft >= 1]],
        panel: (s) => H.row(H.btn("拆下鋁箔", "foil", null, { kind: s.foil ? "" : "orange", disabled: s.foil }), H.btn("放進沸水", "boil", null, { kind: s.foil && !s.soft ? "orange" : "", disabled: !s.foil || Boolean(s.soft) })),
      },
      {
        name: "洗掉綠色",
        ask: "裝酒精的杯子，要怎麼加熱？",
        guess: { opts: ["直接放在火上", "放進熱水裡，隔水加熱"], right: 1, why: "酒精很容易著火，一定要隔水加熱，不可以碰到火。" },
        say: (s) => (s.warn ? "<b>危險！</b>酒精會著火，換另一邊" : s.de >= 1 ? "酒精<b>變綠</b>，葉子變<b>黃白色</b>" : s.de ? "葉綠素<b>溶進酒精</b>裡了" : "把<b>酒精杯</b>拖到要加熱的地方"),
        svg: (s) => {
          let g = A.defs + A.table(410);
          g += A.stand(118, 268, 160, 410) + A.burner(118, 350, true, s.t) + A.text(118, 250, "直接用火", { size: 26, fill: C.orange });
          const glass = (x, y) => D.rect(x - 38, y - 34, 76, 80, ALC(s), { r: 6 }) + leafArt(x, y + 6, 0.2, mixc(s.de), mixc(s.de), false) + D.path(`M ${D.n1(x - 42)} ${D.n1(y - 62)} L ${D.n1(x - 42)} ${D.n1(y + 50)} L ${D.n1(x + 42)} ${D.n1(y + 50)} L ${D.n1(x + 42)} ${D.n1(y - 62)}`, "#fff", 5);
          if (s.bath) g += glass(390, 300);
          g += pot(300, 180, s.t, s.bath) + A.text(390, 212, "熱水", { size: 26, fill: C.teal });
          if (s.warn) g += [90, 118, 146].map((x, i) => A.flame(x, 262, s.t + i, 1.7)).join("") + A.tag(118, 150, "會著火！", "orange", { size: 28 });
          if (!s.bath) g += A.item(s, "alc", JAR, [104, 124], glass) + A.text(384, 84, "酒精＋葉子", { size: 25 });
          else if (s.de >= 1) g += A.tag(260, 60, "葉綠素溶到酒精裡", "teal", { size: 27 });
          return g;
        },
        anim: (s) => s.de < 1,
        hand: () => [264, 110, 110, 160],
        drags: { alc: A.drop("alc", JAR, [[20, 140, 200, 280], [280, 170, 220, 260]], heat) },
        sub: (s) => H.table(["", "酒精", "葉子"], [["加熱前", "無色", "綠色"], ["加熱後", s.de >= 1 ? "綠色" : "—", s.de >= 1 ? "黃白色" : "—"]]),
        tasks: (s) => [["用安全的方法洗掉葉綠素", s.de >= 1]],
        panel: (s) => H.row(H.btn("直接用火", "heat", 0, { disabled: s.bath }), H.btn("隔水加熱", "heat", 1, { disabled: s.bath })),
      },
      {
        name: "滴碘液",
        ask: "滴上碘液，哪裡會變藍黑色？",
        guess: { opts: ["包過鋁箔的地方", "有照到光的地方", "整片葉子"], right: 1, why: "有光才能行光合作用、製造澱粉，澱粉遇到碘液變成藍黑色。" },
        say: (s) => (s.io ? "照到光的地方<b>有澱粉</b>，遮住的沒有" : s.wash ? "把<b>碘液</b>拖到葉子上" : "先點<b>熱水</b>，把葉子漂洗乾淨"),
        svg: (s) => {
          let g = A.defs + D.rect(18, 12, 300, 416, "rgba(214,243,255,.16)", { r: 14, s: "#d6f3ff", sw: 4 }) + leafArt(168, 206, 1.14, s.io ? "#1f2747" : "#ece5c8", s.io ? "#c28735" : "#f2edd8", false);
          if (s.io) g += A.tag(168, 108, "有照光", "teal", { size: 25 }) + A.tag(168, 208, "包鋁箔", "orange", { size: 25 });
          g += `<g data-act="wash">${A.hit(350, 262, 160, 170)}${A.water(364, 132, 330, 400, "hot")}${A.glass(364, 132, 296, 400)}${A.text(430, 284, "熱水", { size: 26, fill: s.wash ? C.soft : C.orange })}${s.wash ? A.text(430, 378, "✓", { size: 34, fill: C.ink }) : A.text(430, 376, "漂洗", { size: 27, fill: C.ink })}</g>`;
          return g + (s.wash && !s.io ? A.text(452, 28, "碘液", { size: 26, fill: "#f0b45a" }) + A.item(s, "pip", PIP, [80, 146], B.pip("#c98a35")) : "");
        },
        hand: (s) => (s.wash ? [456, 140, -240, 40] : [434, 380, 0, -12]),
        drags: { pip: A.drop("pip", PIP, [20, 10, 310, 420], (s) => { s.io = true; }) },
        tasks: (s) => [["用熱水漂洗", s.wash], ["滴碘液", s.io]],
        panel: (s) => H.row(H.btn("用熱水漂洗", "wash", null, { kind: s.wash ? "" : "orange", disabled: s.wash }), H.btn("滴碘液", "io", null, { kind: s.wash && !s.io ? "orange" : "", disabled: !s.wash || s.io })),
      },
    ],
    tick(s, dt) {
      if (s.step === 0 && s.soft && s.soft < 1) { s.soft = Math.min(1, s.soft + dt / 2.5); return s.soft >= 1; }
      if (s.step === 1 && s.de && s.de < 1) { s.de = Math.min(1, s.de + dt / 3.5); return s.de >= 1; }
      return false;
    },
    acts: { foil(s) { s.foil = true; }, boil, heat, wash(s) { s.wash = true; }, io(s) { if (s.wash) s.io = true; } },
    quiz: [
      { q: "用鋁箔包住葉片，目的是什麼？", opts: ["讓葉片保暖", "擋住陽光，和照光的地方比較", "讓葉片長得快"], a: 1, why: "只差「有沒有照光」，才能知道光的影響。", hint: "鋁箔不透光。" },
      { q: "沒包鋁箔的地方，為什麼變藍黑色？", opts: ["有照光，製造了澱粉", "酒精把它染黑", "葉子燒焦了"], a: 0, why: "光合作用製造澱粉，遇到碘液變成藍黑色。", hint: "碘液碰到什麼會變藍黑色？" },
      { q: "為什麼要先洗掉葉綠素？", opts: ["讓葉子變軟", "綠色會擋住碘液的顏色"], a: 1, why: "葉子變成黃白色，才看得清楚藍黑色。", hint: "綠色的葉子上滴碘液，看得清楚嗎？" },
    ],
    win: "葉子曬到太陽，才會製造養分。",
  });
})(window);
