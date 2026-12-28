/** exp-6-1.js｜6-1 力的測量與平衡（講義 P.37、40）｜橡皮筋伸長、兩個彈簧秤互拉、串聯、並聯 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const LEN = (f) => 6 + f / 25;
  const RX = (cm) => 60 + cm * 20;
  const FS = [100, 200, 300];
  const ring = (x, y) => D.circle(x, y, 27, "none", { s: "#b3c4cd", sw: 10 }) + D.line(x - 13, y, x + 13, y, C.orange, 4) + D.line(x, y - 13, x, y + 13, C.orange, 4);
  const hand = (x, y, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)">${D.path("M 0 -16 L 34 -16 Q 48 -16 48 -2 L 48 20 Q 44 34 28 34 L 0 34 Q -10 26 -8 10 Z", C.ink, 3.5, { fill: "#f6c9a0" })}${D.path("M -4 4 L 24 4 M -6 18 L 22 18", "rgba(0,0,0,.3)", 3)}</g>`;
  define({
    show: true,
    id: "g8-2-exp-6-1",
    code: "CH6 · 6-1",
    title: "探究實作｜力的測量與平衡",
    subtitle: "對應講義 P.37、40｜鋼圈不動的時候，兩邊的力有什麼關係？",
    state: () => ({ f: 0, rec: {}, a: 0, one: {}, two: {}, thr: {} }),
    watch: ["rub", "a"],
    steps: [
      {
        name: "拉長橡皮筋",
        ask: "越用力拉，橡皮筋會怎樣？",
        guess: { opts: ["越長", "越短", "長度不變"], right: 0, why: "受力越大，形變越大。彈簧秤就是用這個道理測量力。" },
        say: (s) => (s.f ? `用 <b>${s.f} gw</b> 的力，長度 <b>${LEN(s.f)}</b> 公分` : "把<b>手</b>往右拉"),
        svg: (s) => {
          const x = RX(LEN(s.f));
          let g = A.defs + D.rect(40, 236, 460, 54, C.paper, { r: 5, s: C.ink, sw: 3 });
          for (let i = 0; i <= 21; i += 1) g += D.line(RX(i), 238, RX(i), i % 5 ? 250 : 260, C.ink, 2.5) + (i % 5 ? "" : A.text(RX(i), 282, i, { size: 21, fill: C.ink }));
          g += D.circle(60, 170, 12, "url(#baSteel)", { s: C.ink, sw: 3 }) + D.path(`M 60 158 L ${x} 158 M 60 182 L ${x} 182`, "#e0a24e", D.n1(9 - s.f / 60)) + D.path(`M 60 158 A 12 12 0 0 0 60 182 M ${x} 158 A 12 12 0 0 1 ${x} 182`, "#e0a24e", 7);
          g += D.line(x + 10, 184, x + 10, 236, C.orange, 3, 'stroke-dasharray="6 6"') + `<g data-drag="rub">${A.hit(x - 20, 110, 130, 110)}${hand(x + 6, 160)}</g>`;
          return g + A.text(130, 70, `${s.f} gw`, { size: 42, fill: C.orange }) + A.text(130, 104, "拉力", { size: 24, fill: C.soft }) + A.text(380, 70, `${LEN(s.f)} cm`, { size: 42, fill: C.teal }) + A.text(380, 104, "長度", { size: 24, fill: C.soft }) + FS.map((f, i) => A.tag(100 + i * 160, 356, s.rec[f] ? `${f} gw ✓` : `${f} gw`, s.rec[f] ? "teal" : null, { size: 25 })).join("") + A.text(260, 416, "拉到 100、200、300 gw 都記錄下來", { size: 23, fill: C.soft });
        },
        hand: () => [RX(6) + 30, 180, 120, 0],
        drags: { rub: { start(s, x) { s.rx = x - RX(LEN(s.f)); }, move(s, x) { s.f = Math.max(0, Math.min(300, Math.round((((x - s.rx - 60) / 20 - 6) * 25) / 25) * 25)); if (FS.includes(s.f)) s.rec[s.f] = true; }, end() {} } },
        sub: (s) => H.table(["拉力", "長度"], FS.map((f) => [`${f} gw`, s.rec[f] ? `${LEN(f)} cm` : "—"])),
        tasks: (s) => [[`記錄三個長度（${Object.keys(s.rec).length}/3）`, Object.keys(s.rec).length === 3]],
        panel: (s) => `<div class="kit-three">${FS.map((f) => H.btn(`${f} gw`, "rub", f, { active: s.f === f })).join("")}</div>` + H.desc("這是模擬的橡皮筋，真的橡皮筋不一定這麼規律。"),
      },
      {
        name: "兩邊互拉",
        ask: "鋼圈不動時，A 和 B 哪一個讀數大？",
        guess: { opts: ["A 比較大", "B 比較大", "一樣大"], right: 2, why: "鋼圈靜止，左右兩個力大小相等、方向相反，叫做兩力平衡。" },
        say: (s) => (s.a ? `A 是 ${s.a}，B 也是 <b>${s.a}</b>，鋼圈<b>不動</b>` : "點下面的數字，決定 <b>A 的拉力</b>"),
        svg: (s) => A.defs + D.rect(60, 90, 400, 190, "#fffdf4", { r: 8, s: C.ink, sw: 3, extra: 'opacity=".14"' }) + K.hscale(54, 186, 176, `${s.a} gw`, "A", true) + K.hscale(290, 186, 176, `${s.a} gw`, "B") + ring(260, 186) + hand(8, 178) + hand(512, 178, true) + (s.a ? D.arrow(224, 262, 224 - s.a * 0.5, 262, C.orange, 9) + D.arrow(296, 262, 296 + s.a * 0.5, 262, C.teal, 9) : "") + A.text(260, 56, "鋼圈停在十字上", { size: 26, fill: C.soft }) + K.chips("a", FS.map((f) => [f, `A = ${f}`]), s.a, s.one, 330, { h: 60 }) + (s.a ? A.text(260, 426, "箭頭一樣長，方向相反", { size: 24, fill: C.soft }) : ""),
        hand: () => [90, 364, 0, -12],
        tasks: (s) => [[`三種拉力都試過（${Object.keys(s.one).length}/3）`, Object.keys(s.one).length === 3]],
        panel: (s) => `<div class="kit-three">${FS.map((f) => H.btn(`A = ${f}`, "a", f, { active: s.a === f })).join("")}</div>`,
      },
      {
        name: "串在一起",
        ask: "右邊改成 B、C 串在一起，各是多少？",
        guess: { opts: ["B、C 都和 A 一樣", "B、C 各分一半", "C 比較大"], right: 0, why: "串在一起時，力沒有分開，每一個彈簧秤都受到同樣的拉力。" },
        say: (s) => (s.a ? `A、B、C 都是 <b>${s.a}</b>，力<b>沒有變小</b>` : "點下面的數字，決定 <b>A 的拉力</b>"),
        svg: (s) => A.defs + K.hscale(2, 186, 148, `${s.a} gw`, "A", true) + K.hscale(204, 186, 148, `${s.a} gw`, "B") + K.hscale(352, 186, 148, `${s.a} gw`, "C") + ring(177, 186) + hand(522, 178, true) + A.text(260, 70, "B 和 C 串聯", { size: 30 }) + (s.a ? A.tag(260, 280, `${s.a} = ${s.a} = ${s.a}`, "orange", { size: 30 }) : "") + K.chips("a", FS.map((f) => [f, `A = ${f}`]), s.a, s.two, 340, { h: 60 }),
        hand: () => [90, 374, 0, -12],
        tasks: (s) => [[`試兩種以上的拉力（${Math.min(2, Object.keys(s.two).length)}/2）`, Object.keys(s.two).length >= 2]],
        panel: (s) => `<div class="kit-three">${FS.map((f) => H.btn(`A = ${f}`, "a", f, { active: s.a === f })).join("")}</div>`,
      },
      {
        name: "並排一起拉",
        ask: "B、C 並排拉，A 是 200，B 和 C 各多少？",
        guess: { opts: ["各 200 gw", "各 100 gw", "各 400 gw"], right: 1, why: "並排時兩個一起分擔，B 加 C 等於 A，各是 100 gw。" },
        say: (s) => (s.a ? `B + C = ${s.a / 2} + ${s.a / 2} = <b>${s.a}</b>，剛好等於 A` : "點下面的數字，決定 <b>A 的拉力</b>"),
        svg: (s) => A.defs + K.hscale(20, 170, 176, `${s.a} gw`, "A", true) + D.line(250, 170, 288, 170, "#b3c4cd", 7) + D.line(288, 104, 288, 236, "#b3c4cd", 9) + K.hscale(290, 104, 176, `${s.a / 2} gw`, "B") + K.hscale(290, 236, 176, `${s.a / 2} gw`, "C") + ring(226, 170) + D.line(470, 104, 470, 236, "#b3c4cd", 9) + hand(516, 162, true) + (s.a ? A.tag(130, 290, `A = B + C`, "orange", { size: 28 }) : "") + K.chips("a", FS.map((f) => [f, `A = ${f}`]), s.a, s.thr, 340, { h: 60 }),
        hand: () => [260, 374, 0, -12],
        tasks: (s) => [["試 A = 200 gw", Boolean(s.thr[200])], ["再試另一個拉力", Object.keys(s.thr).length >= 2]],
        panel: (s) => `<div class="kit-three">${FS.map((f) => H.btn(`A = ${f}`, "a", f, { active: s.a === f })).join("")}</div>` + H.table(["A", "B", "C"], FS.map((f) => (s.thr[f] ? [f, f / 2, f / 2] : [f, "—", "—"]))),
      },
    ],
    onStep(s) { s.a = 0; },
    acts: {
      rub(s, v) { s.f = Number(v); s.rec[s.f] = true; },
      a(s, v) { s.a = Number(v); [null, s.one, s.two, s.thr][s.step][s.a] = true; },
    },
    quiz: [
      { q: "物體靜止時，受到左右兩個力，這兩個力？", opts: ["大小相等、方向相反", "大小相等、方向相同", "一大一小"], a: 0, why: "這就是兩力平衡，合力是 0。", hint: "看步驟 2 的兩個箭頭。" },
      { q: "彈簧秤能測量力，是利用？", opts: ["受力越大，伸長越多", "受力越大，越熱", "受力越大，越重"], a: 0, why: "彈簧的伸長量會隨著受力規律改變。", hint: "橡皮筋越用力拉會怎樣？" },
      { q: "兩個彈簧秤串在一起拉 300 gw，讀數各是？", opts: ["各 150 gw", "各 300 gw", "各 600 gw"], a: 1, why: "串聯時，每一個都受到同樣大小的力。", hint: "回想步驟 3。" },
      { q: "兩個人並排一起提一桶 200 gw 的水，平均每人出力？", opts: ["100 gw", "200 gw", "400 gw"], a: 0, why: "兩個人分擔，加起來等於水桶的重量。", hint: "回想步驟 4 的 B 和 C。" },
    ],
    win: "不動，就表示力互相抵消了。",
  });
})(window);
