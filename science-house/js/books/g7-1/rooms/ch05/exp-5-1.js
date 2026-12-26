/**
 * exp-5-1.js｜5-1 探究實作：人體的感覺（講義 P.135–136）｜看圖動手版
 * 盯綠蘋果 8 秒再看白紙 → 兩手泡冷水、熱水，再一起放進溫水
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = global.ScienceHouse.BioArt;
  const CUP = [[88, "丙 10°C", "rgba(86,168,238,.75)"], [260, "乙 25°C", "rgba(116,204,194,.6)"], [432, "甲 40°C", "hot"]];
  const LH = (s) => (s.soak >= 1 ? [88, 250] : [176, 96]);
  const RH = (s) => (s.soak >= 1 ? [432, 250] : [344, 96]);
  const both = (s) => s.l && s.r;
  const inHand = (x, y, flip) => B.hand(x, y + 56, 0.95, flip);

  define({
    show: true,
    id: "g7-1-exp-5-1",
    code: "CH5 · 5-1",
    title: "探究實作｜人體的感覺",
    subtitle: "對應講義 P.135–136｜眼睛和皮膚，都會被騙",
    state: () => ({ sec: 0, go: false, seen: false, l: false, r: false, soak: 0, ml: false, mr: false }),
    watch: ["stare", "soak"],
    steps: [
      {
        name: "看蘋果",
        ask: "盯著綠蘋果，再看白紙會怎樣？",
        guess: { opts: ["看到綠色蘋果", "看到粉紅色蘋果", "什麼都沒有"], right: 1, why: "眼睛看綠色看累了，換看白紙就會出現它的互補色。" },
        say: (s) => (s.go ? "盯住<b>黑點</b>，眼睛不要動" : s.seen ? "繼續看黑點，有<b>淡粉紅</b>的蘋果嗎？" : "點<b>圖片</b>開始，盯住黑點 8 秒"),
        svg: (s) => {
          const white = s.seen && !s.go;
          let g = D.rect(10, 10, 500, 420, "#ffffff", { r: 20 });
          if (!white) g += D.path("M 260 128 Q 214 88 164 122 Q 112 166 142 262 Q 172 348 226 340 Q 260 328 294 340 Q 348 348 378 262 Q 408 166 356 122 Q 306 88 260 128 Z", "#1c8f45", 4, { fill: "#2fc463" }) + D.path("M 260 126 Q 256 92 276 66", "#6b4a24", 11) + D.path("M 276 84 Q 316 46 346 74 Q 316 106 276 84 Z", "#1c8f45", 3, { fill: "#7ee08f" });
          g += D.circle(260, 226, 9, "#000");
          if (s.go) g += A.text(456, 66, Math.ceil(8 - s.sec), { size: 46, fill: C.ink });
          else g += `<g data-act="stare">${white ? A.hit(150, 356, 220, 72) + D.rect(166, 362, 188, 58, "#e9f1f5", { r: 18, s: C.ink, sw: 3 }) + A.text(260, 400, "再看一次", { size: 27, fill: C.ink }) : A.hit(10, 10, 500, 420) + D.rect(150, 358, 220, 62, C.orange, { r: 20, s: C.ink, sw: 4 }) + A.text(260, 399, "開始盯著看", { size: 30, fill: C.ink })}</g>`;
          return g;
        },
        anim: (s) => s.go,
        hand: () => [340, 410, 0, -10],
        tasks: (s) => [["盯著看 8 秒，再看白紙", s.seen]],
        panel: (s) => H.btn(s.go ? "盯住黑點…" : s.seen ? "再看一次" : "開始盯著看", "stare", null, { kind: s.seen || s.go ? "" : "orange", disabled: s.go }) + (s.seen ? H.desc("醫生開刀時一直看紅色的血，所以手術衣和布用<b>綠色</b>，減少眼睛裡的殘影。") : ""),
      },
      {
        name: "三杯水",
        ask: "兩手放進同一杯水，感覺一樣嗎？",
        guess: { opts: ["一樣溫溫的", "一手覺得冷，一手覺得熱"], right: 1, why: "泡過熱水的手覺得冷，泡過冷水的手覺得熱。皮膚感覺的是「變化」。" },
        say: (s) => (s.ml && s.mr ? "同一杯水，左手覺得<b>熱</b>，右手覺得<b>冷</b>" : s.soak >= 1 ? "把<b>兩隻手</b>都拖到中間" : both(s) ? "泡 1 分鐘……" : "左手拖到<b>冷水</b>，右手拖到<b>熱水</b>"),
        svg: (s) => {
          let g = A.defs + A.table(404);
          CUP.forEach(([x, , c]) => { g += A.water(x - 72, 144, 254, 400, c); });
          const ph = s.soak >= 1;
          if (s.l && !ph) g += inHand(88, 250);
          if (s.r && !ph) g += inHand(432, 250, true);
          if (s.ml) g += inHand(222, 250);
          if (s.mr) g += inHand(298, 250, true);
          if (!(ph ? s.ml : s.l)) g += A.item(s, "lh", LH(s), [84, 124], (x, y) => inHand(x, y));
          if (!(ph ? s.mr : s.r)) g += A.item(s, "rh", RH(s), [84, 124], (x, y) => inHand(x, y, true));
          CUP.forEach(([x, n]) => { g += A.glass(x - 72, 144, 214, 400) + A.text(x, 374, n, { size: 27, fill: C.ink }); });
          if (!ph) g += s.l && s.r ? A.tag(260, 100, `${Math.round(s.soak * 60)} 秒`, "orange", { size: 34 }) : (s.l ? "" : A.text(80, 104, "左手", { size: 28 })) + (s.r ? "" : A.text(442, 104, "右手", { size: 28 }));
          if (s.ml) g += A.tag(140, 60, "左手：熱", "orange", { size: 30 });
          if (s.mr) g += A.tag(380, 60, "右手：冷", null, { size: 30 });
          return g;
        },
        anim: (s) => both(s) && s.soak < 1,
        hand: (s) => (s.soak >= 1 ? [96, 270, 130, 0] : [180, 120, -90, 140]),
        drags: {
          lh: A.drop("lh", LH, (s) => (s.soak >= 1 ? [186, 120, 150, 300] : [6, 130, 170, 290]), (s) => { if (s.soak >= 1) s.ml = true; else s.l = true; }),
          rh: A.drop("rh", RH, (s) => (s.soak >= 1 ? [186, 120, 150, 300] : [346, 130, 170, 290]), (s) => { if (s.soak >= 1) s.mr = true; else s.r = true; }),
        },
        tasks: (s) => [["冷水、熱水各泡 1 分鐘", s.soak >= 1], ["兩手一起放進溫水", s.ml && s.mr]],
        panel: (s) => H.row(H.btn("冷、熱水各泡一手", "soak", null, { kind: both(s) ? "" : "orange", disabled: both(s) }), H.btn("一起放進溫水", "mid", null, { kind: s.soak >= 1 && !(s.ml && s.mr) ? "orange" : "", disabled: s.soak < 1 || (s.ml && s.mr) })),
      },
    ],
    onStep(s) { s.go = false; },
    tick(s, dt) {
      if (s.go) { s.sec += dt; if (s.sec >= 8) { s.go = false; s.seen = true; return true; } }
      if (s.step === 1 && both(s) && s.soak < 1) { s.soak = Math.min(1, s.soak + dt / 2.5); return s.soak >= 1; }
      return false;
    },
    acts: { stare(s) { if (!s.go) { s.go = true; s.sec = 0; } }, soak(s) { s.l = true; s.r = true; }, mid(s) { if (s.soak >= 1) { s.ml = true; s.mr = true; } } },
    quiz: [
      { q: "左手先泡 10°C，再放進 25°C，會覺得？", opts: ["熱", "冷"], a: 0, why: "手習慣了冷水，25°C 就覺得熱。", hint: "回步驟 2，看左手的牌子。", at: 1 },
      { q: "右手先泡 40°C，再放進 25°C，會覺得？", opts: ["熱", "冷"], a: 1, why: "手習慣了熱水，25°C 就覺得冷。", hint: "回步驟 2，看右手的牌子。", at: 1 },
      { q: "想知道有沒有發燒，怎麼量比較準？", opts: ["用手摸額頭", "用額溫計或耳溫計"], a: 1, why: "手的感覺會被剛剛碰過的東西影響。", hint: "同一杯水，兩隻手感覺都不一樣了。" },
      { q: "一直受到同樣的刺激，感覺變遲鈍，叫做？", opts: ["感覺疲勞", "反射作用"], a: 0, why: "久聞不覺香，也是感覺疲勞。", hint: "感覺「累了」。" },
    ],
    win: "感覺會騙人，所以科學家要用儀器測量。",
  });
})(window);
