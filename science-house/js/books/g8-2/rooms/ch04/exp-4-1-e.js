/** exp-4-1-e.js｜4-1 催化劑與反應速率（講義 P.41–42）｜雙氧水加金針菇、線香、催化劑的性質 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const MUSH = [448, 80];
  const STICK = [440, 90];
  const TRUE = {
    items: [
      { name: "讓反應變快", g: "y", why: "催化劑能改變反應速率。" },
      { name: "反應後自己被用光", g: "n", why: "催化劑的質量在反應前後不變。" },
      { name: "反應後質量不變", g: "y", why: "它參與反應，但最後又變回來。" },
      { name: "讓氧氣變得更多", note: "雙氧水一樣多", g: "n", why: "雙氧水一樣多，最後產生的氧氣也一樣多，只是比較快。" },
      { name: "酵素是生物的催化劑", g: "y", why: "金針菇裡的酵素就是催化劑。" },
      { name: "每種反應用同一種就好", g: "n", why: "不同的反應，需要不同的催化劑。" },
    ],
    groups: [["y", "催化劑是這樣"], ["n", "不是這樣"]],
  };
  const mush = (x, y, k) => [-24, -8, 8, 24].map((dx, i) => D.path(`M ${x + dx} ${y + 34 * k} Q ${x + dx + (i - 1.5) * 6} ${y} ${x + dx * 1.2} ${y - 26 * k}`, "#f3e7cd", 7) + D.circle(x + dx * 1.2, y - 28 * k, 9, "#f7dcae", { s: "#a8824a", sw: 2 })).join("");
  const bottle = (x, k, t, o) => D.path(`M ${x - 72} 318 L ${x + 72} 318 L ${x + 72} 386 Q ${x + 72} 398 ${x + 60} 398 L ${x - 60} 398 Q ${x - 72} 398 ${x - 72} 386 Z`, "none", 0, { fill: "rgba(170,222,240,.8)" }) + (o ? `<g transform="translate(${x} 372) rotate(90)">${mush(0, 0, 0.55)}</g>` : "") + A.bubbles(x - 60, 120, 326, 390, t, o ? 18 : 1) + (o && k ? Array.from({ length: Math.round(26 * k) }, (_, i) => D.circle(x - 60 + D.rnd(i, 1) * 120, 314 - D.rnd(i, 2) * 44 * k, 8, "rgba(255,255,255,.75)", { s: "#a9c8d6", sw: 1.5 })).join("") : "") + K.bottle(x, 166, 148, 234);
  define({
    show: true,
    id: "g8-2-exp-4-1-e",
    code: "CH4 · 4-1E",
    title: "探究實作｜催化劑與反應速率",
    subtitle: "對應講義 P.41–42｜金針菇能讓雙氧水冒泡？",
    state: () => ({ in: false, g: 0, st: {}, w: 0 }),
    watch: ["mush", "stick", "weigh"],
    steps: [
      {
        name: "加金針菇",
        ask: "雙氧水加了金針菇，會怎樣？",
        guess: { opts: ["沒有變化", "快速冒出氣泡", "變成藍色"], right: 1, why: "金針菇裡的酵素是催化劑，讓雙氧水很快分解出氧氣。" },
        say: (s) => (!s.in ? "把剪碎的<b>金針菇</b>拖到右邊的瓶子" : s.g < 1 ? "右邊<b>冒出好多泡泡</b>，左邊幾乎沒有" : "左邊也會產生氧氣，只是<b>非常慢</b>"),
        svg: (s) => {
          let g = A.defs + A.table(406) + bottle(130, 0, s.t, false) + bottle(330, s.g, s.t, s.in);
          g += A.text(130, 142, "只有雙氧水", { size: 25 }) + A.text(330, 142, s.in ? "加了金針菇" : "雙氧水", { size: 25, fill: s.in ? C.orange : "#fff" });
          if (!s.in) g += A.item(s, "mush", MUSH, [80, 90], (x, y) => mush(x, y, 1)) + A.text(448, 162, "金針菇", { size: 25 });
          return g + (s.g >= 1 ? A.tag(330, 60, "很快產生氧氣", "orange", { size: 27 }) : "");
        },
        anim: (s) => s.in,
        hand: () => [452, 96, -110, 200],
        drags: { mush: A.drop("mush", MUSH, [220, 100, 220, 300], (s) => { s.in = true; }) },
        tasks: (s) => [["加入金針菇，比較氣泡", s.g >= 1]],
        panel: (s) => H.btn("放進金針菇", "mush", null, { kind: "orange", disabled: s.in }),
      },
      {
        name: "用線香檢驗",
        ask: "點著的線香放進去，哪一瓶會燒得更亮？",
        guess: { opts: ["只有雙氧水的", "加金針菇的", "兩瓶都熄滅"], right: 1, why: "氧氣能幫助燃燒。加金針菇的瓶子裡氧氣多，線香燒得更亮。" },
        say: (s) => (s.st[0] && s.st[1] ? "右邊<b>燒出火焰</b>，證明產生了很多<b>氧氣</b>" : "把<b>線香</b>分別放進兩個瓶子"),
        svg: (s) => {
          let g = A.defs + A.table(406) + bottle(130, 0, s.t, false) + bottle(330, 1, s.t, true) + A.tag(130, 416, "只有雙氧水", "teal", { size: 24 }) + A.tag(330, 416, "加金針菇", "orange", { size: 24 });
          if (s.st[0]) g += K.stick(116, 268, s.t, 0);
          if (s.st[1]) g += D.circle(322, 236, 56, "#ffd45e", { extra: 'opacity=".25"' }) + K.stick(316, 268, s.t, 1.1);
          if (!(s.st[0] && s.st[1])) g += A.item(s, "stick", STICK, [100, 90], (x, y) => K.stick(x - 36, y + 34, s.t, 0));
          return g + (s.st[0] ? A.tag(120, 130, "差不多", null, { size: 25 }) : "") + (s.st[1] ? A.tag(320, 130, "燒得更旺", "orange", { size: 25 }) : "") + A.text(446, 168, "線香", { size: 25 });
        },
        anim: true,
        hand: () => [440, 100, -100, 150],
        drags: { stick: A.drop("stick", STICK, [[40, 120, 180, 280], [240, 120, 180, 280]], (s, i) => { s.st[i] = true; }) },
        tasks: (s) => [["檢驗左邊的瓶子", Boolean(s.st[0])], ["檢驗右邊的瓶子", Boolean(s.st[1])]],
        panel: (s) => H.row(H.btn("放進左邊", "stick", 0, { disabled: Boolean(s.st[0]) }), H.btn("放進右邊", "stick", 1, { disabled: Boolean(s.st[1]) })),
      },
      {
        name: "催化劑會用完嗎",
        ask: "二氧化錳也能催化。反應後會變少嗎？",
        guess: { opts: ["變少", "變多", "不變"], right: 2, why: "催化劑讓反應變快，自己的質量在反應前後不變。" },
        say: (s) => ["點<b>天平</b>，秤反應前的二氧化錳", "再點一次，讓雙氧水反應，<b>烘乾後再秤</b>", "一樣是 <b>2.0 g</b>，可以再用一次"][s.w],
        svg: (s) => {
          let g = A.defs + A.table(404);
          [["反應前", 134], ["反應後，烘乾", 386]].forEach(([n, x], i) => {
            const on = s.w > i;
            g += `<g data-act="weigh">${A.hit(x - 120, 60, 240, 350)}${i <= s.w ? K.pile(x, 326, 96, "#2b2f33", 34, 7) : ""}${A.scale(x, 404, on ? "2.0 g" : "按一下")}${A.text(x, 104, n, { size: 28, fill: on ? C.teal : "#fff" })}</g>`;
          });
          return g + D.arrow(216, 226, 304, 226, C.orange, 8) + A.text(260, 200, "雙氧水", { size: 23, fill: C.soft }) + A.text(260, 260, "分解完", { size: 23, fill: C.soft }) + (s.w === 2 ? A.tag(260, 160, "質量不變", "orange", { size: 29 }) : "");
        },
        hand: () => [134, 380, 0, -12],
        tasks: (s) => [["秤反應前和反應後", s.w === 2]],
        panel: (s) => H.btn(s.w ? "反應後再秤" : "秤反應前", "weigh", null, { kind: "orange", disabled: s.w === 2 }),
      },
      A.sortStep("true", TRUE, { name: "催化劑的特性", ask: "關於催化劑，哪些說法是對的？", bin: 250, lh: 38, done: "催化劑：<b>改變快慢</b>，但自己的質量不變" }),
    ],
    sorters: { true: TRUE },
    tick(s, dt) { if (s.step === 0 && s.g < 1) { s.g = Math.min(1, s.g + dt / 3); return s.g >= 1; } return false; },
    acts: {
      mush(s) { s.in = true; },
      stick(s, i) { s.st[i] = true; },
      weigh(s) { s.w = Math.min(2, s.w + 1); },
    },
    quiz: [
      { q: "雙氧水分解，產生的氣體是？", opts: ["氧氣", "氫氣", "二氧化碳"], a: 0, why: "氧氣幫助燃燒，讓線香燒得更旺。", hint: "看步驟 2 的線香。", at: 1 },
      { q: "金針菇在這個實驗中的角色是？", opts: ["反應物", "催化劑", "生成物"], a: 1, why: "它讓雙氧水分解得更快。", hint: "雙氧水自己也會分解，加了它只是變快。", at: 0 },
      { q: "反應前放 2 g 二氧化錳，反應完會剩下？", opts: ["0 g", "1 g", "2 g"], a: 2, why: "催化劑反應前後質量不變。", hint: "看步驟 3 的天平。", at: 2 },
      { q: "雙氧水一樣多，加了催化劑，最後得到的氧氣會？", opts: ["比較多", "一樣多", "比較少"], a: 1, why: "催化劑只改變快慢，不改變產量。", hint: "反應物有變多嗎？" },
    ],
    win: "催化劑幫忙加速，自己不會變少。",
  });
})(window);
