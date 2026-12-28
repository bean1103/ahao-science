/** exp-5-2-a.js｜5-2 乙醇與甲醚的比較（講義 P.8）｜移動氧原子拼出兩種分子、性質分類 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const X = [130, 260, 390];
  const Y = 170;
  const kind = (o) => (o === 1 ? "dme" : "eth");
  const PROP = {
    items: [
      { name: "常溫是液體", g: "e", why: "乙醇的沸點是 78.4℃，常溫是液體。" },
      { name: "常溫是氣體", g: "d", why: "甲醚的沸點是 －23℃，常溫是氣體。" },
      { name: "有 2 個碳", g: "b", why: "兩種都有 2 個碳原子。" },
      { name: "氧兩邊都接碳", g: "d", why: "甲醚的氧夾在兩個碳中間。" },
      { name: "C₂H₆O", note: "分子式", g: "b", why: "兩種的分子式都是 C₂H₆O。" },
      { name: "氧接碳和氫", g: "e", why: "乙醇的氧一邊接碳，另一邊接氫。" },
      { name: "消毒用酒精", g: "e", why: "酒精就是乙醇。" },
    ],
    groups: [["e", "乙醇"], ["d", "甲醚"], ["b", "兩種都是"]],
  };
  /** 三個骨架位置，o 是氧在第幾個；其他是碳，再依照鍵數補氫 */
  const model = (o, y, k, x0, noO) => {
    const x = (i) => x0 + (X[i] - 260) * k;
    let g = D.line(x(0), y, x(2), y, "#dbe6ec", 9);
    let h = "";
    [0, 1, 2].forEach((i) => {
      const end = i === 0 ? -1 : i === 2 ? 1 : 0;
      const pts = i === o ? (end ? [[end * 74, 0]] : []) : end ? [[0, -78], [0, 78], [end * 74, 0]] : [[0, -78], [0, 78]];
      pts.forEach(([dx, dy]) => { g += D.line(x(i), y, x(i) + dx * k, y + dy * k, "#dbe6ec", 7); h += K.atom(x(i) + dx * k, y + dy * k, "H", 1.25 * k); });
    });
    return g + h + [0, 1, 2].map((i) => (i === o ? (noO ? D.circle(x(i), y, 34 * k, "none", { s: C.orange, sw: 3, extra: 'stroke-dasharray="7 7"' }) : K.atom(x(i), y, "O", 1.5 * k)) : K.atom(x(i), y, "C", 1.4 * k))).join("");
  };
  define({
    show: true,
    id: "g8-2-exp-5-2-a",
    code: "CH5 · 5-2A",
    title: "探究實作｜乙醇與甲醚的比較",
    subtitle: "對應講義 P.8｜原子一樣多，為什麼不是同一種東西？",
    state: () => ({ o: 1, eth: false, dme: false, moved: false }),
    watch: ["mo"],
    steps: [
      {
        name: "拼出兩種分子",
        ask: "把氧原子換個位置，還是同一種物質嗎？",
        guess: { opts: ["是，原子都一樣", "不是，排法不同就不同"], right: 1, why: "分子式都是 C₂H₆O，但原子的連接方式不同，性質也不同，叫做同分異構物。" },
        say: (s) => (!s.moved ? "現在是<b>甲醚</b>。把紅色的 <b>O</b> 拖到旁邊碳的位置" : kind(s.o) === "eth" ? "O 移到最旁邊，變成<b>乙醇</b>（酒精）！" : "O 夾在兩個 C 中間，是<b>甲醚</b>"),
        svg: (s) => A.defs + model(s.o, Y, 1, 260, true) + A.item(s, "ox", [X[s.o], Y], [70, 70], (x, y) => K.atom(x, y, "O", 1.5), true) + A.tag(260, 306, kind(s.o) === "eth" ? "乙醇 C₂H₅OH" : "甲醚 CH₃OCH₃", kind(s.o) === "eth" ? "orange" : "teal", { size: 30 }) + A.text(260, 366, kind(s.o) === "eth" ? "常溫是液體，沸點 78.4℃" : "常溫是氣體，沸點 －23℃", { size: 26 }) + A.text(260, 412, "碳 2 個、氫 6 個、氧 1 個，一個都沒變", { size: 23, fill: C.soft }),
        hand: () => [264, 180, 120, 0],
        drags: { ox: A.drop("ox", (s) => [X[s.o], Y], X.map((x) => [x - 62, 60, 124, 220]), (s, i) => { if (i === undefined) return; s.o = i; s.moved = true; s[kind(i)] = true; }) },
        tasks: (s) => [["拼出乙醇", s.eth], ["再拼回甲醚", s.dme]],
        panel: (s) => `<div class="kit-three">${["O 放左邊", "O 放中間", "O 放右邊"].map((n, i) => H.btn(n, "mo", i, { active: s.o === i })).join("")}</div>`,
      },
      A.sortStep("prop", PROP, { name: "相同和不同", ask: "這是乙醇、甲醚，還是兩種都有？", lh: 42, done: "分子式一樣，<b>排法不同</b>，性質就不同" }),
    ],
    sorters: { prop: PROP },
    acts: { mo(s, i) { s.o = Number(i); s.moved = true; s[kind(s.o)] = true; } },
    quiz: [
      { q: "乙醇和甲醚的分子式都是 C₂H₆O，它們是？", opts: ["同一種物質", "同分異構物", "混合物"], a: 1, why: "分子式相同，但原子連接方式不同。", hint: "「同分」子式，「異」構造。" },
      { q: "乙醇的氧原子連接的是？", opts: ["兩邊都是碳", "一邊碳，一邊氫", "兩邊都是氫"], a: 1, why: "所以乙醇有 OH 這個原子團。", hint: "回步驟 1，把 O 放到最旁邊看看。" },
      { q: "常溫下，哪一個是氣體？", opts: ["乙醇", "甲醚"], a: 1, why: "甲醚的沸點 －23℃，比室溫低。", hint: "沸點比室溫低的，常溫就是氣體。" },
      { q: "有機化合物種類非常多，主要是因為？", opts: ["碳原子的連接方式很多", "地球上碳最重", "碳會發光"], a: 0, why: "碳能連成長鏈、分支或環狀，種類就很多。", hint: "同樣的原子，換個排法就是新的物質。" },
    ],
    win: "原子一樣多，排法不同，就是不同的物質。",
  });
})(window);
