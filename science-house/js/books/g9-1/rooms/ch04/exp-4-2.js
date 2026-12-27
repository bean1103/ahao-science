/**
 * exp-4-2.js｜4-2 探究實作：串聯與並聯的電流（講義 P.121–122）｜看圖動手版
 * 串聯電路拿掉一顆燈泡 → 並聯電路拿掉一顆燈泡，看三個安培計
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const RD = (kind, off) => (kind === "ser" ? (off ? [0, 0, 0] : [0.15, 0.15, 0.15]) : off ? [0, 0.3, 0.3] : [0.3, 0.3, 0.6]);
  const f2 = (v) => v.toFixed(2);
  const draw = (s, kind) => {
    const off = s.off[kind];
    const [a, b, t] = RD(kind, off);
    const lamp = (x, y, v, n, me) => (me ? `<g data-act="tw" data-v="${kind}">${A.hit(x - 56, y - 70, 112, 116)}${P.bulb(x, y, v, off ? "" : n, off)}</g>` : P.bulb(x, y, v, n));
    if (kind === "ser") {
      const w = "M 62 106 L 458 106 L 458 330 L 62 330 Z";
      return A.defs + P.wire(w, a * 8, s.t) + (off ? D.rect(142, 98, 56, 16, "#16394a") : "") + lamp(170, 106, a * 3, "燈泡 1", true) + lamp(350, 106, b * 3, "燈泡 2") + P.meter(62, 220, f2(a), "安培") + P.meter(458, 220, f2(b), "安培") + P.cell(140, 330) + P.cell(214, 330) + P.meter(356, 330, f2(t), "安培", C.orange) + A.text(356, 402, "總電流", { size: 25, fill: C.orange });
    }
    return A.defs + P.wire("M 60 86 L 460 86 M 60 86 L 60 208 M 460 86 L 460 208", a * 8, s.t) + P.wire("M 60 208 L 460 208 L 460 344 L 60 344 L 60 208", b * 8, s.t) + (off ? D.rect(142, 78, 56, 16, "#16394a") : "") + lamp(170, 86, a * 3, "", true) + lamp(170, 208, b * 3, "") + A.text(262, 74, "燈泡 1", { size: 24, fill: C.soft }) + A.text(262, 196, "燈泡 2", { size: 24, fill: C.soft }) + P.meter(350, 86, f2(a), "安培") + P.meter(350, 208, f2(b), "安培") + P.cell(140, 344) + P.cell(214, 344) + P.meter(356, 344, f2(t), "安培", C.orange) + A.text(356, 416, "總電流", { size: 25, fill: C.orange });
  };
  const step = (kind, o) => ({
    name: o.name, ask: o.ask, guess: o.guess,
    say: (s) => (s.off[kind] ? o.off : s.seen[kind] ? o.on : "點<b>燈泡 1</b>，把它拿掉"),
    svg: (s) => draw(s, kind),
    anim: () => true,
    hand: (s) => (s.seen[kind] ? [600, 600, 0, 0] : [176, kind === "ser" ? 116 : 96, 0, -10]),
    sub: () => H.table(["", "燈泡 1", "燈泡 2", "總電流"], [["都裝著", ...RD(kind, false).map(f2)], ["拿掉燈泡 1", ...RD(kind, true).map(f2)]]),
    tasks: (s) => [["拿掉燈泡 1", Boolean(s.seen[kind])], ["再裝回去", Boolean(s.back[kind])]],
    panel: (s) => H.btn(s.off[kind] ? "裝回燈泡 1" : "拿掉燈泡 1", "tw", kind, { kind: s.back[kind] ? "" : "orange" }),
  });

  define({
    show: true,
    id: "g9-1-exp-4-2",
    code: "CH4 · 4-2",
    title: "探究實作｜串聯與並聯的電流",
    subtitle: "對應講義 P.121–122｜拿掉一顆燈泡，另一顆還會亮嗎？",
    state: () => ({ off: {}, seen: {}, back: {} }),
    steps: [
      step("ser", { name: "串聯", ask: "拿掉一顆燈泡，另一顆還亮嗎？", guess: { opts: ["還是亮", "也不亮了", "變更亮"], right: 1, why: "串聯只有一條路。拿掉一顆，路就斷了，電流都變成 0。" }, off: "只有一條路，斷了就<b>全部不亮</b>", on: "三個電流<b>都一樣大</b>，0.15 安培" }),
      step("par", { name: "並聯", ask: "換成並聯，另一顆還亮嗎？", guess: { opts: ["還是亮", "也不亮了"], right: 0, why: "並聯有兩條路。拿掉一顆，電流還可以走另一條。" }, off: "還有另一條路，燈泡 2 <b>照樣亮</b>", on: "0.30 ＋ 0.30 ＝ <b>0.60</b>，兩條路加起來" }),
    ],
    acts: { tw(s, k) { if (s.off[k]) s.back[k] = true; s.off[k] = !s.off[k]; s.seen[k] = true; } },
    quiz: [
      { q: "串聯電路的電流有什麼特別？", opts: ["每個地方都一樣大", "兩顆燈泡加起來才是總電流"], a: 0, why: "只有一條路，電流到哪都一樣。", hint: "回步驟 1，看三個安培計。", at: 0 },
      { q: "並聯電路的總電流怎麼算？", opts: ["和每條路一樣大", "每條路的電流加起來"], a: 1, why: "0.30＋0.30＝0.60。", hint: "回步驟 2，看三個安培計。", at: 1 },
      { q: "家裡的電燈和電視，是怎麼接的？", opts: ["串聯", "並聯"], a: 1, why: "關掉一個，其他的還可以用。", hint: "關掉電燈，電視會跟著關嗎？" },
      { q: "安培計要怎麼接？", opts: ["和燈泡串聯", "和燈泡並聯"], a: 0, why: "要讓電流全部流過安培計。", hint: "看圖上的安培計，是不是和燈泡在同一條路？" },
    ],
    win: "舊的聖誕燈壞一顆就全暗，因為它是串聯。",
  });
})(window);
