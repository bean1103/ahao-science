/** exp-4-1-a.js｜4-1 物質本性與反應速率（講義 P.40）｜鎂鋅銅加鹽酸、氫氣爆鳴、快慢分類 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const M = [["mg", "鎂粉", "#dfe7ec", 16], ["zn", "鋅粉", "#93a4af", 6], ["cu", "銅粉", "#d77f45", 0]];
  const X = [96, 260, 424];
  const HOME = [[96, 62], [260, 62], [424, 62]];
  const SPEED = {
    items: [
      { name: "鈉丟進水裡", g: "f", why: "鈉的活性很大，馬上劇烈反應。" },
      { name: "鐵門生鏽", g: "s", why: "鐵在空氣中慢慢氧化，要好幾天才看得到。" },
      { name: "瓦斯點火", g: "f", why: "瓦斯燃燒，一瞬間就完成。" },
      { name: "酸雨侵蝕石像", g: "s", why: "要好多年才看得出來。" },
      { name: "酸鹼中和", g: "f", why: "離子在水中一碰到就反應。" },
      { name: "牛奶變酸", g: "s", why: "要放一段時間才會變質。" },
    ],
    groups: [["f", "反應快"], ["s", "反應慢"]],
  };
  const MATCH = [440, 90];
  define({
    show: true,
    id: "g8-2-exp-4-1-a",
    code: "CH4 · 4-1A",
    title: "探究實作｜物質的本性與反應速率",
    subtitle: "對應講義 P.40｜同樣加鹽酸，鎂、鋅、銅誰冒泡最快？",
    state: () => ({ in: {}, gas: {}, pop: false, pt: 0 }),
    watch: ["put", "match"],
    steps: [
      {
        name: "加鹽酸比一比",
        ask: "哪一種金屬加鹽酸，冒泡最快？",
        guess: { opts: ["鎂", "鋅", "銅"], right: 0, why: "鎂的活性最大，反應最快。銅的活性比氫小，和鹽酸不反應。" },
        say: (s) => (Object.keys(s.in).length === 0 ? "把<b>金屬粉</b>拖進下面的鹽酸" : Object.keys(s.in).length < 3 ? "再加別的金屬，<b>比較氣泡</b>多少" : "冒泡速度：<b>鎂 ＞ 鋅 ＞ 銅</b>（銅沒反應）"),
        svg: (s) => {
          let g = A.defs + D.rect(20, 206, 480, 22, "url(#baWood)", { r: 6 }) + D.rect(20, 380, 480, 20, "url(#baWood)", { r: 6 });
          M.forEach(([k, n, c, b], i) => {
            const gone = s.gas[k] || 0;
            g += K.tube(X[i], 150, { w: 78, h: 240, lv: 0.62, liq: "rgba(180,226,240,.8)" });
            if (s.in[k]) {
              g += K.pile(X[i], 384, 52, c, Math.max(0, Math.round((b ? 16 : 14) * (1 - gone * (b / 18)))), 6);
              if (b) g += A.bubbles(X[i] - 28, 56, 246, 376, s.t, b);
              g += A.tag(X[i], 124, ["很多氣泡", "一些氣泡", "沒有氣泡"][i], i ? (i === 1 ? "teal" : null) : "orange", { size: 24 });
            } else g += A.item(s, k, HOME[i], [116, 74], (x, y) => A.jar(x, y, n, c));
            g += A.text(X[i], 430, s.in[k] ? n : "鹽酸", { size: 26, fill: s.in[k] ? "#fff" : C.soft });
          });
          return g;
        },
        anim: (s) => Boolean(s.in.mg || s.in.zn),
        hand: () => [106, 80, 0, 170],
        drags: Object.fromEntries(M.map(([k], i) => [k, A.drop(k, HOME[i], [[X[0] - 80, 150, 160, 260], [X[1] - 80, 150, 160, 260], [X[2] - 80, 150, 160, 260]], (s) => { s.in[k] = true; })])),
        tasks: (s) => [[`三種金屬都加進去（${Object.keys(s.in).length}/3）`, Object.keys(s.in).length === 3]],
        panel: (s) => `<div class="kit-three">${M.map(([k, n]) => H.btn(`加${n}`, "put", k, { disabled: Boolean(s.in[k]) })).join("")}</div>`,
      },
      {
        name: "檢驗氫氣",
        ask: "把火柴靠近管口，會發生什麼事？",
        guess: { opts: ["火柴熄滅", "「啵」一聲", "沒有變化"], right: 1, why: "金屬和酸反應產生氫氣。氫氣點火會爆鳴，火焰是淡藍色。" },
        say: (s) => (s.pop ? "「啵！」是<b>爆鳴聲</b>，這個氣體是<b>氫氣</b>" : "把點燃的<b>火柴</b>拖到管口"),
        svg: (s) => {
          let g = A.defs + A.table(414) + K.tube(200, 160, { w: 96, h: 244, lv: 0.5, liq: "rgba(180,226,240,.8)" }) + K.pile(200, 396, 60, "#dfe7ec", 10, 6) + A.bubbles(164, 72, 288, 386, s.t, 12);
          g += Array.from({ length: 10 }, (_, i) => D.circle(168 + D.rnd(i, 1) * 64, 178 + D.rnd(i, 2) * 90 + 4 * Math.sin(s.t * 3 + i), 6, "#f4f8fa", { extra: 'opacity=".7"' })).join("");
          if (s.pop) { const k = Math.min(1, s.pt * 2.2); g += Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.28; return D.line(200 + Math.cos(a) * 40 * k, 136 + Math.sin(a) * 34 * k, 200 + Math.cos(a) * 110 * k, 136 + Math.sin(a) * 96 * k, i % 2 ? "#8fc6ff" : C.orange, 7); }).join("") + A.tag(200, 136, "啵！", "orange", { size: 44 }); } else g += A.item(s, "match", MATCH, [90, 90], (x, y) => A.match(x, y, s.t));
          return g + A.text(400, 250, "鎂 + 鹽酸", { size: 27 }) + A.text(400, 290, "產生的氣體", { size: 25, fill: C.soft }) + (s.pop ? A.tag(400, 340, "氫氣 H₂", "teal", { size: 28 }) : A.tag(400, 340, "？", null, { size: 28 }));
        },
        anim: true,
        hand: () => [450, 110, -220, 30],
        drags: { match: A.drop("match", MATCH, [110, 60, 200, 160], (s) => { s.pop = true; }) },
        tasks: (s) => [["用火柴檢驗氣體", s.pop]],
        panel: (s) => H.btn("火柴靠近管口", "match", null, { kind: "orange", disabled: s.pop }),
      },
      A.sortStep("speed", SPEED, { name: "生活中的快和慢", ask: "這個反應本來就快，還是慢？", lh: 46, done: "快或慢，首先要看<b>物質的本性</b>" }),
    ],
    sorters: { speed: SPEED },
    tick(s, dt) {
      if (s.step === 1) { if (s.pop) s.pt += dt; return false; }
      M.forEach(([k, , , b]) => { if (s.in[k] && b) s.gas[k] = Math.min(1, (s.gas[k] || 0) + (dt * b) / 120); });
      return false;
    },
    acts: { put(s, k) { s.in[k] = true; }, match(s) { s.pop = true; } },
    quiz: [
      { q: "鎂、鋅、銅加鹽酸，反應快慢不同，主要原因是？", opts: ["金屬的活性不同", "試管的大小不同", "鹽酸的顏色不同"], a: 0, why: "其他條件都相同，只有金屬的種類不同。", hint: "三支試管只有哪裡不一樣？", at: 0 },
      { q: "金屬和酸反應產生的氣體，點火會？", opts: ["讓石灰水混濁", "有爆鳴聲", "有臭味"], a: 1, why: "這是氫氣的特性。", hint: "回想步驟 2 的聲音。", at: 1 },
      { q: "銅粉放進鹽酸裡會？", opts: ["劇烈冒泡", "慢慢冒泡", "沒有反應"], a: 2, why: "銅的活性比氫小，不會和鹽酸反應。", hint: "看最右邊的試管。", at: 0 },
      { q: "比較反應快慢時，鹽酸的濃度和體積要？", opts: ["都一樣", "隨便加", "鎂加最多"], a: 0, why: "只改變一個條件，比較才公平。", hint: "這就是控制變因。" },
    ],
    win: "活性越大的物質，反應越快。",
  });
})(window);
