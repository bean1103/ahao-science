/**
 * exp-4-2.js｜4-2 探究實作：串聯與並聯的電流（講義 P.121–122）｜看圖動手版
 * 自己組裝串聯 → 拿掉一顆燈泡 → 改接成並聯 → 再拿掉一顆，看三個安培計（組裝在 circuit-kit.js）
 */
(function (global) {
  const { define, H } = global.ScienceHouse.G8Lab;
  const P = global.ScienceHouse.PhysArt;
  const RD = (kind, off) => (kind === "ser" ? (off ? [0, 0, 0] : [0.15, 0.15, 0.15]) : off ? [0, 0.3, 0.3] : [0.3, 0.3, 0.6]);
  const f2 = (v) => v.toFixed(2);
  const K = global.ScienceHouse.Circuit({ amp: true });
  const draw = (s, kind) => {
    const off = Boolean(s.off[kind]);
    const read = RD(kind, off);
    return K.draw(s, kind, { off, tw: true, lit: kind === "ser" ? 0.45 : 0.95, read: read.map(f2) }) + P.chips("tw", [[kind, off ? "裝回燈泡 1" : "拿掉燈泡 1"]], s.back[kind] ? "" : kind, null, 348, { x: 110, w: 300, h: 72, size: 30 });
  };
  const step = (kind, o) => ({
    name: o.name, ask: o.ask, guess: o.guess,
    say: (s) => (s.off[kind] ? o.off : s.seen[kind] ? o.on : "點<b>燈泡 1</b>，把它拿掉"),
    svg: (s) => draw(s, kind),
    anim: () => true,
    hand: (s) => (s.seen[kind] ? [600, 600, 0, 0] : [180, 84, 0, -10]),
    sub: () => H.table(["", "燈泡 1", "燈泡 2", "總電流"], [["都裝著", ...RD(kind, false).map(f2)], ["拿掉燈泡 1", ...RD(kind, true).map(f2)]]),
    tasks: (s) => [["拿掉燈泡 1", Boolean(s.seen[kind])], ["再裝回去", Boolean(s.back[kind])]],
    panel: (s) => H.btn(s.off[kind] ? "裝回燈泡 1" : "拿掉燈泡 1", "tw", kind, { kind: s.back[kind] ? "" : "orange" }),
  });

  define({
    show: true,
    id: "g9-1-exp-4-2",
    code: "CH4 · 4-2",
    title: "探究實作｜串聯與並聯的電流",
    subtitle: "對應講義 P.121–122｜自己接出串聯和並聯，再拿掉一顆燈泡",
    state: () => Object.assign(K.state(), { off: {}, seen: {}, back: {} }),
    onStep: K.onStep,
    steps: [
      K.build("ser", { name: "組裝串聯", ask: "把兩顆燈泡接成串聯", wire: "點兩個接點，接成<b>一條路</b>繞一圈", done: "電流只有<b>一條路</b>，兩顆燈泡都亮了", read: RD("ser", false).map(f2) }),
      step("ser", { name: "串聯電流", ask: "拿掉一顆燈泡，另一顆還亮嗎？", guess: { opts: ["還是亮", "也不亮了", "變更亮"], right: 1, why: "串聯只有一條路。拿掉一顆，路就斷了，電流都變成 0。" }, off: "只有一條路，斷了就<b>全部不亮</b>", on: "三個電流<b>都一樣大</b>，0.15 安培" }),
      K.build("par", { name: "組裝並聯", ask: "元件不動，改接成並聯", wire: "每顆燈泡的兩端，都要連到<b>電池兩端</b>", done: "電流有<b>兩條路</b>，燈泡更亮了", read: RD("par", false).map(f2) }),
      step("par", { name: "並聯電流", ask: "拿掉一顆燈泡，另一顆還亮嗎？", guess: { opts: ["還是亮", "也不亮了"], right: 0, why: "並聯有兩條路。拿掉一顆，電流還可以走另一條。" }, off: "還有另一條路，燈泡 2 <b>照樣亮</b>", on: "0.30 ＋ 0.30 ＝ <b>0.60</b>，兩條路加起來" }),
    ],
    acts: Object.assign({ tw(s, k) { if (s.off[k]) s.back[k] = true; s.off[k] = !s.off[k]; s.seen[k] = true; } }, K.acts),
    quiz: [
      { q: "串聯電路的電流有什麼特別？", opts: ["每個地方都一樣大", "兩顆燈泡加起來才是總電流"], a: 0, why: "只有一條路，電流到哪都一樣。", hint: "回步驟 2，看三個安培計。", at: 1 },
      { q: "並聯電路的總電流怎麼算？", opts: ["和每條路一樣大", "每條路的電流加起來"], a: 1, why: "0.30＋0.30＝0.60。", hint: "回步驟 4，看三個安培計。", at: 3 },
      { q: "家裡的電燈和電視，是怎麼接的？", opts: ["串聯", "並聯"], a: 1, why: "關掉一個，其他的還可以用。", hint: "關掉電燈，電視會跟著關嗎？" },
      { q: "安培計要怎麼接？", opts: ["和燈泡串聯", "和燈泡並聯"], a: 0, why: "要讓電流全部流過安培計。", hint: "看圖上的安培計，是不是和燈泡在同一條路？" },
    ],
    win: "舊的聖誕燈壞一顆就全暗，因為它是串聯。",
  });
})(window);
