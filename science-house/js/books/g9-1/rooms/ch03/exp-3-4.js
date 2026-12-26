/**
 * exp-3-4.js｜3-4 探究實作：日常生活中的簡單機械（講義 P.96–97）｜看圖動手版
 * 12 種生活用品分到四類 → 用滑輪提箱子，看省力有沒有省功
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const cfg = {
    groups: [["lever", "槓桿"], ["slope", "斜面"], ["wheel", "輪軸"], ["pulley", "滑輪"]],
    items: [
      { name: "剪刀", g: "lever", why: "剪刀中間有支點" },
      { name: "斜坡道", g: "slope", why: "路變長，推起來省力" },
      { name: "方向盤", g: "wheel", why: "轉大輪，帶動中間的軸" },
      { name: "旗桿頂端", g: "pulley", why: "繩子繞過輪子，改變方向" },
      { name: "螺絲釘", g: "slope", why: "把斜面捲在圓柱上" },
      { name: "開瓶器", g: "lever", why: "頂住瓶蓋的地方是支點" },
      { name: "水龍頭", g: "wheel", why: "轉大的旋鈕，帶動小軸" },
      { name: "起重機", g: "pulley", why: "用動滑輪省一半的力" },
      { name: "指甲剪", g: "lever", why: "長柄壓下去，前面力量變大" },
      { name: "盤山公路", g: "slope", why: "繞遠路上山比較省力" },
      { name: "螺絲起子", g: "wheel", why: "粗握把是輪，細桿是軸" },
      { name: "窗簾拉繩", g: "pulley", why: "繩子繞過輪子，改變方向" },
    ],
  };
  const WAY = { hand: ["直接提", 10, 1], pul: ["用動滑輪", 5, 2] };
  const box = (x, y) => D.rect(x - 40, y - 64, 80, 64, "#c98f4e", { r: 6, s: C.ink, sw: 4 }) + A.text(x, y - 24, "10牛頓", { size: 21, fill: C.ink });

  define({
    show: true,
    id: "g9-1-exp-3-4",
    code: "CH3 · 3-4",
    title: "探究實作｜生活中的簡單機械",
    subtitle: "對應講義 P.96–97｜12 種用品，各用了哪一種機械？",
    sorters: { mac: cfg },
    state: () => ({ w: "", p: 0, on: false, seen: {} }),
    watch: ["lift"],
    steps: [
      A.sortStep("mac", cfg, { name: "分類 12 種用品", ask: "它用了哪一種簡單機械？", done: "四種簡單機械<b>都分好了</b>" }),
      {
        name: "省力省功嗎",
        ask: "用滑輪比較省力，也省功嗎？",
        guess: { opts: ["會省功", "不會，要拉比較長"], right: 1, why: "力氣少一半，繩子卻要拉 2 倍長，相乘還是一樣。" },
        say: (s) => (s.on ? "箱子往上 <b>1 公尺</b>" : s.seen.hand && s.seen.pul ? "一個省力、一個省距離，<b>功一樣多</b>" : "點下面，比較<b>兩種提法</b>"),
        svg: (s) => {
          const p1 = s.w === "hand" ? s.p : s.seen.hand ? 1 : 0;
          const p2 = s.w === "pul" ? s.p : s.seen.pul ? 1 : 0;
          let g = A.defs + A.table(292) + D.line(260, 20, 260, 330, "rgba(255,255,255,.2)", 3, 'stroke-dasharray="8 8"');
          const y1 = 290 - p1 * 84;
          g += D.line(96, y1 - 62, 96, y1 - 104, "#ffe9b0", 6) + box(96, y1) + D.circle(96, y1 - 112, 17, "#f6c9a0", { s: C.ink, sw: 4 }) + D.arrow(150, y1 - 60, 150, y1 - 124, C.orange, 13);
          const y2 = 290 - p2 * 84;
          const hy = 176 - p2 * 126;
          g += D.rect(306, 14, 70, 12, "url(#baSteel)", { r: 4 }) + D.line(330, 26, 330, y2 - 88, "#ffe9b0", 5) + D.line(382, y2 - 88, 382, hy, "#ffe9b0", 5) + D.circle(356, y2 - 88, 26, "#8fa7b4", { s: C.ink, sw: 5 }) + D.line(356, y2 - 88, 356, y2 - 62, C.ink, 6) + box(356, y2) + D.circle(382, hy, 15, "#f6c9a0", { s: C.ink, sw: 4 }) + D.arrow(430, hy + 34, 430, hy - 8, C.teal, 9);
          const tx = (k, x, c) => (s.seen[k] ? A.text(x, 196, `${WAY[k][1]} 牛頓`, { size: 26, fill: c }) + A.text(x, 228, `×${WAY[k][2]} 公尺`, { size: 24 }) + A.text(x, 262, "＝10", { size: 28, fill: c }) : "");
          g += tx("hand", 204, C.orange) + tx("pul", 462, C.teal);
          return g + P.chips("lift", [["hand", "直接提"], ["pul", "用動滑輪"]], s.w, s.seen, 344, { size: 32, h: 76 });
        },
        anim: (s) => s.on,
        hand: (s) => (s.w ? [600, 600, 0, 0] : [130, 400, 0, -10]),
        sub: (s) => H.table(["提法", "力", "拉的距離", "功"], Object.keys(WAY).map((k) => [WAY[k][0], ...(s.seen[k] ? [`${WAY[k][1]} 牛頓`, `${WAY[k][2]} 公尺`, "10 焦耳"] : ["—", "—", "—"])])),
        tasks: (s) => [["直接提一次", Boolean(s.seen.hand)], ["用動滑輪提一次", Boolean(s.seen.pul)]],
        panel: (s) => H.row(H.btn("直接提", "lift", "hand"), H.btn("用動滑輪", "lift", "pul")),
      },
    ],
    onStep(s) { s.on = false; },
    tick(s, dt) { if (s.on) { s.p = Math.min(1, s.p + dt / 1.6); if (s.p >= 1) { s.on = false; s.seen[s.w] = true; return true; } } return false; },
    acts: { lift(s, k) { s.w = k; s.p = 0; s.on = true; } },
    quiz: [
      { q: "簡單機械可以幫我們省功嗎？", opts: ["可以，又省力又省功", "不行，省力就要費距離"], a: 1, why: "省力的機械，移動的距離一定比較長。", hint: "回步驟 2，比較兩邊的功。", at: 1 },
      { q: "螺絲釘其實是哪一種簡單機械？", opts: ["斜面", "滑輪"], a: 0, why: "螺紋就是捲起來的斜面。", hint: "回步驟 1，看斜面的箱子。", at: 0 },
      { q: "旗桿頂端的定滑輪有什麼用？", opts: ["省一半的力", "改變用力的方向"], a: 1, why: "往下拉，旗子就往上升。", hint: "升旗時，手往哪裡拉？" },
    ],
    win: "看看家裡，還有哪些東西是簡單機械？",
  });
})(window);
