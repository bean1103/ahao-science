/** exp-1-2-b.js｜1-2 鹽酸與大理石（講義 P.9）｜密閉袋和開口袋的質量、變重變輕不變分類 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const MASS = {
    items: [
      { name: "鋼絲絨燃燒", g: "up", why: "鐵和空氣中的氧結合，固體變重。" },
      { name: "木材燒成灰", g: "down", why: "產生的二氧化碳和水蒸氣跑到空氣中了。" },
      { name: "鐵釘生鏽", g: "up", why: "鐵和氧結合，所以變重。" },
      { name: "大理石加鹽酸", g: "down", why: "產生的二氧化碳跑掉了。" },
      { name: "碳酸鈉加氯化鈣", g: "same", why: "只產生沉澱，沒有氣體進出。" },
      { name: "鎂帶燃燒", g: "up", why: "鎂和氧結合成氧化鎂，變重。" },
      { name: "小蘇打粉加熱", g: "down", why: "水蒸氣和二氧化碳跑掉了。" },
      { name: "冰塊熔化成水", g: "same", why: "只是狀態改變，沒有東西進出。" },
    ],
    groups: [["up", "變重"], ["down", "變輕"], ["same", "不變"]],
  };
  const ROCK = [430, 70];
  const mass = (s) => (s.open ? 102.4 - 0.9 * s.leak : 102.4).toFixed(1);
  const rock = (x, y) => D.path(`M ${x - 30} ${y + 18} L ${x - 34} ${y - 4} L ${x - 10} ${y - 24} L ${x + 22} ${y - 18} L ${x + 34} ${y + 8} L ${x + 20} ${y + 22} Z`, C.ink, 3.5, { fill: "#efe9df" }) + D.path(`M ${x - 18} ${y - 6} q 14 8 20 -4 M ${x + 4} ${y + 10} q 10 -8 18 0`, "#b6ab99", 3);
  const bench = (s) => {
    let g = A.defs + A.table(410);
    g += D.path("M 98 218 Q 200 208 302 218 L 300 272 Q 200 288 104 272 Z", "none", 0, { fill: "rgba(180,225,240,.7)" });
    if (s.drop) g += rock(200, 254) + (s.gas < 1 || s.open ? A.bubbles(160, 80, 214, 254, s.t, 10) : "");
    g += K.bag(200, 56, 220, 222, "rgba(255,255,255,.08)", s.open ? 0.25 : s.gas, s.open);
    if (s.open) g += K.smoke(200, 58, s.t, "#dff3ff", 5);
    g += D.rect(80, 284, 240, 12, "#dbe6ec", { r: 6, s: "#6d828e" }) + D.rect(96, 296, 208, 114, "url(#baSteel)", { r: 14 }) + D.rect(116, 314, 168, 60, C.ink, { r: 8 }) + A.text(200, 356, `${mass(s)} g`, { size: 34, fill: s.open ? C.orange : C.teal });
    return g;
  };
  define({
    show: true,
    id: "g8-2-exp-1-2-b",
    code: "CH1 · 1-2B",
    title: "探究實作｜鹽酸與大理石的反應",
    subtitle: "對應講義 P.9｜會冒氣泡的反應，質量還會守恆嗎？",
    state: () => ({ drop: false, gas: 0, open: false, leak: 0 }),
    watch: ["rock", "open"],
    steps: [
      {
        name: "密閉的袋子",
        ask: "袋口封好，大理石和鹽酸反應後會變重嗎？",
        guess: { opts: ["變重", "變輕", "不變"], right: 2, why: "產生的二氧化碳都留在袋子裡，所以總質量不變。" },
        say: (s) => (!s.drop ? "把<b>大理石</b>拖進有鹽酸的夾鏈袋" : s.gas < 1 ? "冒出好多氣泡，袋子<b>鼓起來</b>了" : "袋子鼓起來，天平還是 <b>102.4 g</b>"),
        svg: (s) => bench(s) + (s.drop ? A.tag(420, 130, s.gas < 1 ? "產生氣體" : "質量不變", s.gas < 1 ? "orange" : "teal", { size: 27 }) : A.item(s, "rock", ROCK, [80, 60], rock) + A.text(430, 146, "大理石", { size: 26 }) + A.text(430, 178, "（一起秤）", { size: 22, fill: C.soft })) + A.text(200, 34, "密閉", { size: 26, fill: C.teal }),
        anim: (s) => s.drop && s.gas < 1,
        hand: () => [430, 84, -170, 110],
        drags: { rock: A.drop("rock", ROCK, [80, 40, 240, 250], (s) => { s.drop = true; }) },
        tasks: (s) => [["密閉反應，看天平", s.gas >= 1]],
        panel: (s) => H.btn("放進大理石", "rock", null, { kind: "orange", disabled: s.drop }),
      },
      {
        name: "打開袋子",
        ask: "把袋子打開，天平的數字會怎樣？",
        guess: { opts: ["變重", "變輕", "不變"], right: 1, why: "二氧化碳跑到空氣中，留在袋子裡的東西變少了。氣體沒有消失，只是離開了。" },
        say: (s) => (!s.open ? "點<b>藍色夾鏈</b>，把袋子打開" : s.leak < 1 ? "<b>二氧化碳</b>跑出去了，看天平的數字" : "少掉的 <b>0.9 g</b>，就是跑掉的二氧化碳"),
        svg: (s) => { const v = Object.assign({}, s, { drop: true, gas: Math.max(s.gas, 1) }); return bench(v) + `<g data-act="open">${A.hit(80, 30, 240, 90)}</g>` + (s.leak >= 1 ? A.tag(422, 130, "少了 0.9 g", "orange", { size: 28 }) + A.text(422, 180, "二氧化碳", { size: 25 }) + A.text(422, 212, "跑到空氣中", { size: 25 }) : ""); },
        anim: (s) => s.open,
        hand: () => [200, 74, 0, -12],
        tasks: (s) => [["打開袋子，看天平變化", s.leak >= 1]],
        panel: (s) => H.btn("打開夾鏈袋", "open", null, { kind: "orange", disabled: s.open }),
      },
      A.sortStep("mass", MASS, { name: "變重、變輕、不變", ask: "在開口的容器裡，固體或溶液會變重嗎？", lh: 40, done: "有東西<b>跑掉</b>就變輕，有東西<b>加進來</b>就變重" }),
    ],
    sorters: { mass: MASS },
    tick(s, dt) {
      if (s.step === 0 && s.gas < 1) { s.gas = Math.min(1, s.gas + dt / 3); return s.gas >= 1; }
      if (s.open && s.leak < 1) { s.leak = Math.min(1, s.leak + dt / 3); return s.leak >= 1; }
      return false;
    },
    acts: { rock(s) { s.drop = true; }, open(s) { s.open = true; } },
    quiz: [
      { q: "鹽酸和大理石反應，產生的氣體是？", opts: ["氫氣", "氧氣", "二氧化碳"], a: 2, why: "大理石的主要成分是碳酸鈣，遇到酸產生二氧化碳。", hint: "這種氣體會讓石灰水變混濁。" },
      { q: "打開袋子後天平的數字變小，表示質量不守恆嗎？", opts: ["是，原子消失了", "不是，氣體跑到空氣中了"], a: 1, why: "把跑掉的二氧化碳算進去，總質量還是不變。", hint: "少掉的質量去哪裡了？", at: 1 },
      { q: "想用實驗證明質量守恆，有氣體產生時應該？", opts: ["在密閉容器裡做", "在開口燒杯裡做", "加熱趕走氣體"], a: 0, why: "密閉容器不讓氣體跑掉，前後才能比較。", hint: "比較步驟 1 和步驟 2。", at: 0 },
      { q: "木材燒完只剩一點灰，變輕的原因是？", opts: ["木材的原子消失了", "產生的氣體散到空氣中", "火把質量燒掉了"], a: 1, why: "木材和氧氣反應，產生二氧化碳和水蒸氣。", hint: "燃燒會產生哪些氣體？" },
    ],
    win: "質量不會消失，要記得把氣體也算進去。",
  });
})(window);
