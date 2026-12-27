/**
 * exp-6-1.js｜6-1 探究實作：板塊間的相對運動（模擬冰島中洋脊，講義 P.172–173）｜看圖動手版
 * 從桌縫往兩邊拉出白紙，看三段岩石的順序 → 貼上最老和最新
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const COL = ["#8fa7b4", "#5ee2c0", C.orange];
  const NM = ["最先出來", "第二", "剛出來"];
  const FULL = 216;
  const Y = [104, 200];
  const snap = (v) => (v > 0.95 ? 1 : v);
  /** 每一段的內側、外側距離：第 0 段最先出來，被推到最外面 */
  const bands = (p) => [0, 1, 2].map((i) => { const out = p * FULL - i * 72; return [Math.max(0, i === 2 ? 0 : out - 72), Math.max(0, out)]; });
  const scene = (p, t, label) => {
    let g = A.defs + D.rect(8, 76, 504, 252, "#a87444", { r: 12, s: C.ink, sw: 4 }) + [0, 1, 2, 3].map((i) => D.line(16, 122 + i * 52, 504, 122 + i * 52, "rgba(60,30,8,.22)", 3)).join("");
    bands(p).forEach(([a, b], i) => {
      if (b - a < 2) return;
      [1, -1].forEach((d) => { const x = d > 0 ? 260 + a : 260 - b; g += D.rect(x, Y[0], b - a, Y[1], COL[i], { r: 0, s: C.ink, sw: 3 }) + (label && b - a > 60 ? A.text(x + (b - a) / 2, 190, `${"①②③"[i]}`, { size: 38, fill: C.ink }) : ""); });
    });
    g += D.rect(251, 76, 18, 252, "#1a1210", { r: 6, s: "#ff7b3d", sw: 4 }) + A.tag(260, 48, "中洋脊（裂縫）", "orange", { size: 26 });
    return g;
  };
  const cfg = {
    y: 392, size: 29,
    tags: [["old", "最老的岩石"], ["new", "最新的岩石"]],
    zones: [
      { k: "old", r: [40, 90, 76, 230], at: [96, 300], name: "左邊最外面", why: "先冒出來的，被推到最外面。", yes: "最先出來，被推得最遠。" },
      { k: "new", r: [184, 90, 152, 230], at: [260, 246], name: "靠近中洋脊", why: "剛從裂縫冒出來的，最靠近中間。", yes: "剛從裂縫冒出來。" },
      { k: "old", r: [404, 90, 76, 230], at: [424, 300], name: "右邊最外面", why: "先冒出來的，被推到最外面。", yes: "最先出來，被推得最遠。" },
    ],
  };

  define({
    show: true,
    id: "g9-1-exp-6-1",
    code: "CH6 · 6-1",
    title: "探究實作｜板塊間的相對運動",
    subtitle: "對應講義 P.172–173｜冰島的地面，正在往兩邊裂開",
    state: () => ({ p: 0, ag: P.newMatch(cfg) }),
    watch: ["pull"],
    steps: [
      {
        name: "往兩邊拉",
        ask: "新的岩石，從哪裡長出來？",
        guess: { opts: ["中間的裂縫", "兩邊的最外面"], right: 0, why: "岩漿從裂縫冒出來，冷卻變成新的岩石，把舊的往兩邊推。" },
        say: (s) => (s.p >= 1 ? "兩邊的順序<b>一樣</b>，舊的都在外面" : s.p > 0.66 ? "又有<b>更新的</b>冒出來了" : s.p > 0.33 ? "新的出來，舊的被<b>往外推</b>" : "按住<b>紙的邊邊</b>，往外拉"),
        svg: (s) => {
          const x = 260 + Math.max(30, s.p * FULL);
          const g = scene(s.p, 0, true);
          return g + [1, -1].map((d) => { const hx = d > 0 ? x : 520 - x; return `<g data-drag="${d > 0 ? "pr" : "pl"}">${A.hit(d > 0 ? Math.max(261, hx - 44) : hx - 44, 90, Math.min(88, Math.abs(hx - 260) + 43), 230)}${D.rect(hx - 9, 164, 18, 76, "#fff", { r: 9, s: C.ink, sw: 4 })}${s.p < 1 ? D.arrow(hx + d * 16, 202, hx + d * 52, 202, "#fff", 9) : ""}</g>`; }).join("") + (s.p > 0.1 ? [0, 1, 2].map((i) => (s.p * 3 > i + 0.3 ? D.rect(20 + i * 166, 350, 30, 30, COL[i], { r: 6, s: "#fff", sw: 3 }) + A.text(58 + i * 166, 375, NM[i], { size: 25, a: "start" }) : "")).join("") : "");
        },
        hand: (s) => (s.p ? [600, 600, 0, 0] : [294, 214, 140, 0]),
        drags: {
          pr: { start(s, x) { s.g0 = x - s.p * FULL; }, move(s, x) { s.p = Math.max(s.p, snap((x - s.g0) / FULL)); } },
          pl: { start(s, x) { s.g0 = x + s.p * FULL; }, move(s, x) { s.p = Math.max(s.p, snap((s.g0 - x) / FULL)); } },
        },
        tasks: (s) => [[`三段岩石都拉出來（${Math.min(3, Math.floor(s.p * 3 + 0.01))}/3）`, s.p >= 1]],
        panel: (s) => H.row(H.btn("往兩邊拉", "pull", null, { kind: s.p < 1 ? "orange" : "", disabled: s.p >= 1 }), H.btn("重來", "zero", null, { disabled: !s.p })),
      },
      P.match("ag", cfg, { name: "誰最老", ask: "哪裡的岩石最老？", first: "把<b>名牌</b>拖到岩石上", done: "離中洋脊<b>越遠</b>，岩石<b>越老</b>", draw: () => scene(1, 0, false) }),
    ],
    acts: Object.assign({ pull(s) { s.p = Math.min(1, s.p + 1 / 3 + 0.001); }, zero(s) { s.p = 0; } }, P.matchActs("ag", cfg)),
    quiz: [
      { q: "越靠近中洋脊，岩石越？", opts: ["年輕", "古老"], a: 0, why: "新的岩石都從中洋脊冒出來。", hint: "回步驟 2，看最新的在哪裡。", at: 1 },
      { q: "中洋脊兩邊的板塊，怎麼動？", opts: ["互相靠近", "互相分開"], a: 1, why: "這叫張裂性板塊邊界。", hint: "剛才的紙往哪裡拉？", at: 0 },
      { q: "兩邊岩石的年齡，排起來怎麼樣？", opts: ["左右對稱", "左邊比較老"], a: 0, why: "兩邊同時長出來，所以左右一樣。", hint: "回步驟 1，比較左右的 ①②③。", at: 0 },
    ],
    win: "冰島每年大約變寬 2 公分。",
  });
})(window);
