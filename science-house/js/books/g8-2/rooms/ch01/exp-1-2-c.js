/** exp-1-2-c.js｜1-2 鋼絲絨的燃燒（講義 P.12）｜開口變重、密閉不變、算出氧的質量 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const wool = (x, y, b, seed) => Array.from({ length: 16 }, (_, i) => D.path(`M ${D.n1(x - 50 + D.rnd(i, seed) * 90)} ${D.n1(y - 8 - D.rnd(i, 7) * 34)} q ${D.n1(10 + D.rnd(i, 8) * 20)} ${D.n1(-22 + D.rnd(i, 9) * 40)} ${D.n1(22 + D.rnd(i, 4) * 16)} ${D.n1(-6 + D.rnd(i, 5) * 16)}`, b > D.rnd(i, 6) ? "#3b4147" : "#c4d0d7", 5)).join("");
  const MATCH = [444, 60];
  const spark = (x, y, t) => Array.from({ length: 14 }, (_, i) => { const p = (t * 1.6 + D.rnd(i, 2)) % 1; const a = D.rnd(i, 3) * 6.28; return D.circle(x + Math.cos(a) * p * 62, y - 14 + Math.sin(a) * p * 46, 5 * (1 - p) + 1.5, i % 2 ? "#ffd45e" : C.orange); }).join("");
  const JM = [446, 66];
  define({
    show: true,
    id: "g8-2-exp-1-2-c",
    code: "CH1 · 1-2C",
    title: "探究實作｜鋼絲絨的燃燒",
    subtitle: "對應講義 P.12｜燒過的鋼絲絨，會變輕還是變重？",
    state: () => ({ lit: false, burn: 0, jl: false, jb: 0, jo: false, o: 0, chk: false }),
    watch: ["match", "jar", "cap", "ox"],
    steps: [
      {
        name: "開口燃燒",
        ask: "右邊的鋼絲絨燒過以後，天平會往哪邊斜？",
        guess: { opts: ["燒過的變輕，往左斜", "燒過的變重，往右斜", "還是平的"], right: 1, why: "鐵燃燒時和空氣中的氧氣結合，變成黑色的氧化鐵，所以變重。" },
        say: (s) => (!s.lit ? "把<b>火柴</b>拖到右邊的鋼絲絨" : s.burn < 1 ? "燒起來了！看天平<b>慢慢往哪邊斜</b>" : "燒過的變黑，而且<b>變重</b>了"),
        svg: (s) => {
          const r = s.burn * 9;
          const dy = Math.sin((r * Math.PI) / 180) * 150;
          const pan = (x, y, b, seed) => D.line(x, y, x - 68, y + 104, "#b3c4cd", 3) + D.line(x, y, x + 68, y + 104, "#b3c4cd", 3) + D.rect(x - 78, y + 104, 156, 13, "url(#baSteel)", { r: 6 }) + wool(x, y + 104, b, seed);
          let g = A.defs + A.table(400) + D.path("M 232 400 L 260 116 L 288 400 Z", "#6d828e", 3, { fill: "url(#baSteel)" });
          g += pan(110, 116 - dy, 0, 1) + pan(410, 116 + dy, s.burn, 1);
          g += `<g transform="rotate(${D.n1(r)} 260 116)">${D.rect(102, 108, 316, 16, "url(#baWood)", { r: 8, s: C.ink, sw: 2 })}</g>${D.circle(260, 116, 13, C.orange, { s: C.ink, sw: 3 })}`;
          if (s.lit && s.burn < 1) g += spark(410, 214 + dy, s.t);
          g += A.text(110, 326, "沒燒的", { size: 27, fill: C.soft }) + A.text(414, 326, s.burn >= 1 ? "燒過，變黑" : "鋼絲絨", { size: 27, fill: s.burn >= 1 ? C.orange : C.soft });
          if (!s.lit) g += A.item(s, "match", MATCH, [70, 90], (x, y) => A.match(x, y, 0));
          return g + (s.burn >= 1 ? A.tag(414, 366, "比較重", "orange", { size: 28 }) : "");
        },
        anim: (s) => s.lit && s.burn < 1,
        hand: () => [454, 80, -40, 120],
        drags: { match: A.drop("match", MATCH, [310, 120, 200, 160], (s) => { s.lit = true; }) },
        tasks: (s) => [["點燃鋼絲絨，看天平", s.burn >= 1]],
        panel: (s) => H.btn("點燃右邊的鋼絲絨", "match", null, { kind: "orange", disabled: s.lit }),
      },
      {
        name: "密閉燃燒",
        ask: "在塞緊的瓶子裡燒，整瓶會變重嗎？",
        guess: { opts: ["變重", "變輕", "不變"], right: 2, why: "氧氣本來就在瓶子裡，只是從空氣中搬到鐵上。整瓶的總質量不變。" },
        say: (s) => (!s.jl ? "點<b>通電鈕</b>，讓瓶裡的鋼絲絨燒起來" : s.jb < 1 ? "瓶裡的<b>氧氣</b>正在和鐵結合" : !s.jo ? "還是 250.0 g！現在點<b>橡皮塞</b>，把它打開" : "「嘶」一聲，空氣<b>跑進去</b>，瓶子變重了"),
        svg: (s) => {
          let g = A.defs + A.table(410);
          g += K.bottle(190, 66, 200, 214, "rgba(180,225,240,.12)") + wool(190, 262, s.jb, 2);
          const left = Math.round(10 * (1 - s.jb)) + (s.jo ? 7 : 0);
          g += Array.from({ length: left }, (_, i) => D.circle(118 + D.rnd(i, 1) * 144, 118 + D.rnd(i, 2) * 86, 9, "#ff7a6b", { s: C.ink, sw: 2 })).join("");
          if (s.jl && s.jb < 1) g += spark(190, 250, s.t);
          g += `<g data-act="cap">${A.hit(110, 6, 160, 80)}${s.jo ? `<g transform="translate(110 -16) rotate(24 190 50)">${D.rect(152, 42, 76, 36, "#b5673e", { r: 8, s: C.ink, sw: 3 })}</g>` + D.arrow(190, 16, 190, 92, C.orange, 7) : D.rect(152, 42, 76, 36, "#b5673e", { r: 8, s: C.ink, sw: 3 })}</g>`;
          g += D.rect(76, 284, 228, 12, "#dbe6ec", { r: 6, s: "#6d828e" }) + D.rect(92, 296, 196, 114, "url(#baSteel)", { r: 14 }) + D.rect(106, 314, 168, 60, C.ink, { r: 8 }) + A.text(190, 356, s.jo ? "250.6 g" : "250.0 g", { size: 33, fill: s.jo ? C.orange : C.teal });
          g += `<g data-act="jar">${A.hit(350, 120, 160, 130)}${D.circle(430, 176, 42, s.jl ? "#5a6b74" : C.orange, { s: "#fff", sw: 5 })}${D.path("M 438 146 L 416 180 L 432 180 L 422 208 L 446 172 L 430 172 Z", C.ink, 2, { fill: C.ink })}</g>${A.text(430, 254, "通電點火", { size: 25 })}`;
          return g + D.circle(368, 318, 9, "#ff7a6b", { s: C.ink, sw: 2 }) + A.text(384, 326, "氧氣", { size: 25, a: "start" });
        },
        anim: (s) => s.jl && s.jb < 1,
        hand: () => [430, 184, 0, -12],
        tasks: (s) => [["密閉燃燒，看天平", s.jb >= 1], ["打開塞子，看天平", s.jo]],
        panel: (s) => H.row(H.btn("通電點火", "jar", null, { kind: "orange", disabled: s.jl }), H.btn("打開橡皮塞", "cap", null, { disabled: s.jb < 1 || s.jo })),
      },
      {
        name: "算氧的質量",
        ask: "多出來的質量是誰的？要多少才平衡？",
        say: (s) => (s.chk && s.o === 6 ? "5.0 + <b>0.6</b> = 5.6，多的就是<b>氧</b>的質量" : s.o ? (s.o > 6 ? "<b>太多</b>了，拿掉一些" : "還<b>不夠</b>，再加") : "5.0 g 的鐵燒完變 5.6 g。加上<b>氧</b>，讓兩邊相等"),
        svg: (s) => {
          const u = 30;
          const ok = s.o === 6;
          let g = A.defs + A.text(130, 48, "燃燒前", { size: 27, fill: C.soft }) + A.text(390, 48, "燃燒後", { size: 27, fill: C.soft }) + A.table(322);
          g += D.rect(60, 172, 140, 150, "url(#baSteel)", { r: 6, s: C.ink, sw: 3 }) + A.text(130, 238, "鐵", { size: 30, fill: C.ink }) + A.text(130, 274, "5.0 g", { size: 28, fill: C.ink });
          g += Array.from({ length: s.o }, (_, i) => D.rect(60, 172 - (i + 1) * (u * 0.42), 140, u * 0.42, "#ff7a6b", { r: 3, s: C.ink, sw: 2 })).join("");
          g += D.rect(320, 172 - 6 * u * 0.42, 140, 150 + 6 * u * 0.42, "#3b4147", { r: 6, s: "#fff", sw: 3 }) + A.text(390, 214, "氧化鐵", { size: 28 }) + A.text(390, 254, "5.6 g", { size: 28 });
          g += D.line(40, 172 - 6 * u * 0.42, 480, 172 - 6 * u * 0.42, C.teal, 3, 'stroke-dasharray="9 8"') + A.text(260, 236, ok ? "=" : "≠", { size: 52, fill: ok ? C.teal : C.orange });
          return g + K.btn("ox", 74, 388, 120, "－0.1", !s.o, -1) + A.tag(260, 388, `氧 ${(s.o / 10).toFixed(1)} g`, ok ? "teal" : "orange", { size: 32 }) + K.btn("ox", 446, 388, 120, "＋0.1", false, 1);
        },
        hand: () => [446, 394, 0, -12],
        tasks: (s) => [["算出和鐵結合的氧有多重", s.chk && s.o === 6]],
        panel: (s) => H.row(H.btn("少 0.1 g", "ox", -1), H.btn("多 0.1 g", "ox", 1)) + H.table(["鐵", "氧", "合起來"], [["5.0", (s.o / 10).toFixed(1), (5 + s.o / 10).toFixed(1)]]),
      },
    ],
    tick(s, dt) {
      if (s.step === 0) { s.burn = Math.min(1, s.burn + dt / 3.5); return s.burn >= 1; }
      s.jb = Math.min(1, s.jb + dt / 3);
      return s.jb >= 1;
    },
    acts: {
      match(s) { s.lit = true; },
      jar(s) { s.jl = true; },
      cap(s) { if (s.jb >= 1) s.jo = true; },
      ox(s, v) { s.o = Math.max(0, Math.min(10, s.o + Number(v))); s.chk = true; },
    },
    quiz: [
      { q: "鋼絲絨燃燒後變重，多出來的質量來自？", opts: ["火焰", "空氣中的氧氣", "熱量"], a: 1, why: "鐵和氧氣結合成氧化鐵。", hint: "燃燒需要空氣中的哪一種氣體？" },
      { q: "在密閉的瓶子裡燃燒鋼絲絨，整瓶的質量？", opts: ["變大", "變小", "不變"], a: 2, why: "沒有東西進出瓶子，總質量不變。", hint: "看步驟 2 打開塞子前的天平。", at: 1 },
      { q: "鎂 4.8 g 完全燃燒，得到氧化鎂 8.0 g。用掉多少氧氣？", opts: ["3.2 g", "8.0 g", "12.8 g"], a: 0, why: "4.8 + 氧 = 8.0，所以氧是 3.2 g。", hint: "反應前的總質量等於反應後的總質量。" },
      { q: "鋼絲絨燃燒後的顏色是？", opts: ["銀白色", "黑色", "藍色"], a: 1, why: "變成黑色的氧化鐵。", hint: "看步驟 1 右邊的秤盤。", at: 0 },
    ],
    win: "金屬燃燒會變重，多的就是氧的質量。",
  });
})(window);
