/**
 * exp-6-4-a.js｜6-4 探究實作：元素卡牌（講義 P.52–54）｜看圖動手版
 * 依性質把 12 張元素卡拖進四個家族 → 依原子序拖進週期表
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const G = { 1: ["第 1 族", "鹼金屬族", "#e07a5f"], 2: ["第 2 族", "鹼土金屬族", "#e6b84a"], 17: ["第 17 族", "鹵素", "#4d9480"], 18: ["第 18 族", "惰性氣體", "#7968a6"] };
  const E = [
    ["Li", "鋰", 3, 1, 2, "柔軟的金屬，會和水反應"], ["Na", "鈉", 11, 1, 3, "要泡在礦物油裡保存"], ["K", "鉀", 19, 1, 4, "和水反應非常劇烈"],
    ["Be", "鈹", 4, 2, 2, "金屬，常以化合物存在地殼"], ["Mg", "鎂", 12, 2, 3, "燃燒發出強烈白光"], ["Ca", "鈣", 20, 2, 4, "大理石和貝殼的成分元素"],
    ["F", "氟", 9, 17, 2, "淡黃色有毒氣體，很活潑"], ["Cl", "氯", 17, 17, 3, "黃綠色有毒氣體"], ["Br", "溴", 35, 17, 4, "暗紅色有毒液體"],
    ["He", "氦", 2, 18, 1, "很輕、不燃燒，可充氣球"], ["Ne", "氖", 10, 18, 2, "很安定，用在霓虹燈"], ["Ar", "氬", 18, 18, 3, "很安定，可保護文物"],
  ];
  const HINT = { 1: "柔軟、會和水劇烈反應的金屬", 2: "比第 1 族安定一點的金屬", 17: "活潑、有毒的非金屬", 18: "幾乎不和別人反應的氣體" };
  const cfg = {
    groups: Object.keys(G).map((k) => [`g${k}`, G[k][1]]),
    items: [1, 9, 4, 7, 10, 0, 8, 3, 11, 2, 6, 5].map((i) => ({ name: `${E[i][1]} ${E[i][0]}`, note: E[i][5], g: `g${E[i][3]}`, why: HINT[E[i][3]] + "。" })),
  };
  const COLS = [1, 2, 17, 18];
  const DECK = [1, 8, 4, 9, 0, 7, 11, 5, 2, 6, 10, 3]; // 發牌順序
  const INK = (g) => (g === 2 ? C.ink : C.paper);
  const CX = [130, 234, 354, 458];
  const RY = (p) => 42 + (p - 1) * 74;
  const HOME = [260, 390];
  const at = (c, p) => E.findIndex((k) => k[3] === c && k[4] === p);
  const cur = (s) => { const i = DECK.find((k) => !s.put[k]); return i === undefined ? -1 : i; };
  function slot(s, v) {
    const i = cur(s);
    if (i < 0) return;
    const [c, p] = v.split("|").map(Number);
    const e = E[i];
    s.ok = e[3] === c && e[4] === p;
    if (s.ok) { s.put[i] = true; s.tip = `<b>${e[1]}放對了！</b>${G[c][1]}，第 ${p} 週期`; } else s.tip = e[3] !== c ? `<b>${e[1]}</b>是${G[e[3]][1]}，在<b>第 ${e[3]} 族</b>` : "族對了。數字越大，位置<b>越下面</b>";
  }

  define({
    show: true,
    id: "g8-1-exp-6-4-a",
    code: "CH6 · 6-4A",
    title: "探究實作｜元素卡牌與週期表",
    subtitle: "對應講義 P.52–54｜把性質相似的元素放在一起，再依原子序排排看",
    state: () => ({ put: {}, tip: "", ok: true }),
    sorters: { fam: cfg },
    steps: [
      A.sortStep("fam", cfg, { name: "依性質分類", ask: "它和誰是同一家族？", first: "看卡片上的<b>性質</b>，拖到對的家族", done: "性質相似的，就是<b>同一族</b>", lh: 44, sub: () => H.table(["家族", "特徵"], COLS.map((g) => [G[g][1], HINT[g]])) }),
      {
        name: "排進週期表",
        ask: "這個元素，該放在哪一格？",
        say: (s) => (cur(s) < 0 ? "同一直行，<b>性質相似</b>" : s.tip || "拖到<b>同顏色</b>的格子，數字大的在下面"),
        svg: (s) => {
          let g = A.defs;
          const n = cur(s);
          COLS.forEach((c, i) => {
            g += A.text(CX[i], 32, `${c} 族`, { size: 25, fill: G[c][2] === "#7968a6" ? "#c3b4f0" : G[c][2] === "#4d9480" ? "#8fdcc4" : G[c][2] });
            for (let p = 1; p <= 4; p += 1) {
              const e = at(c, p);
              if (e < 0) continue;
              const [x, y, on] = [CX[i] - 48, RY(p), s.put[e]];
              const over = s.mv && s.mv.go && Math.abs(s.mv.x - CX[i]) < 48 && Math.abs(s.mv.y - y - 34) < 36;
              g += `<g data-act="slot" data-v="${c}|${p}">${D.rect(x, y, 96, 68, on ? G[c][2] : over ? "rgba(255,157,77,.4)" : "rgba(255,255,255,.08)", { r: 11, s: on ? "#fff" : over ? C.orange : G[c][2], sw: 4 })}${on ? A.text(x + 48, y + 32, `${E[e][2]} ${E[e][0]}`, { size: 26, fill: INK(c) }) + A.text(x + 48, y + 59, E[e][1], { size: 23, fill: INK(c) }) : A.text(x + 48, y + 45, "？", { size: 28, fill: C.soft })}</g>`;
            }
          });
          for (let p = 1; p <= 4; p += 1) g += A.text(38, RY(p) + 43, `週期${p}`, { size: 22, fill: C.soft });
          if (n < 0) return g + A.tag(260, 390, "12 張都排好了", "teal", { size: 28 });
          const e = E[n];
          return g + A.item(s, "card", HOME, [170, 84], (x, y) => D.rect(x - 85, y - 42, 170, 84, G[e[3]][2], { r: 14, s: "#fff", sw: 5 }) + A.text(x, y - 4, `${e[2]} ${e[0]}`, { size: 34, fill: INK(e[3]) }) + A.text(x, y + 30, e[1], { size: 25, fill: INK(e[3]) })) + A.text(506, 420, `${Object.keys(s.put).length + 1}/12`, { a: "end", size: 23, fill: C.soft });
        },
        hand: () => [290, 400, -140, -150],
        drags: { card: Object.assign(A.drop("card", HOME, [0, 0, 0, 0], () => {}), { end(s) { const m = s.mv; s.mv = null; if (!m || !m.go || m.y > 344) return; const i = CX.reduce((b, x, k) => (Math.abs(x - m.x) < Math.abs(CX[b] - m.x) ? k : b), 0); slot(s, `${COLS[i]}|${Math.max(1, Math.min(4, Math.floor((m.y - 42) / 74) + 1))}`); } }) },
        tasks: (s) => [[`12 張卡片放到正確位置（${Object.keys(s.put).length}/12）`, cur(s) < 0]],
        panel: (s) => (cur(s) < 0 ? "" : `<div class="kit-q-title">${E[cur(s)][1]} ${E[cur(s)][0]}，原子序 ${E[cur(s)][2]}</div><div class="kit-weights">${COLS.map((c) => [1, 2, 3, 4].filter((p) => at(c, p) >= 0 && !s.put[at(c, p)]).map((p) => H.btn(`${c} 族<br>週期 ${p}`, "slot", `${c}|${p}`)).join("")).join("")}</div>`),
      },
    ],
    acts: { slot },
    quiz: [
      { q: "現在的週期表，元素是依照什麼排列？", opts: ["發現的先後", "原子序由小到大", "名字的筆畫"], a: 1, why: "莫斯利之後改成依原子序排列。", hint: "步驟 2 卡片上的數字是什麼？" },
      { q: "同一族（縱行）的元素，通常有什麼特色？", opts: ["顏色都一樣", "化學性質相似", "質量都一樣"], a: 1, why: "所以才會把它們放在同一縱行。", hint: "步驟 1 是根據什麼把元素分成同一家族？" },
      { q: "展示櫃裡通入氬氣保護金屬文物，是因為氬氣？", opts: ["性質安定，不易和金屬反應", "能把金屬磨亮", "會吸收金屬"], a: 0, why: "惰性氣體很安定，可以防止文物氧化。", hint: "氬屬於哪一個家族？" },
      { q: "鈉和水會劇烈反應，下列哪個元素最可能有類似反應？", opts: ["氯", "氖", "鉀"], a: 2, why: "鉀和鈉同樣在第 1 族。", hint: "找和鈉同一族的元素。" },
    ],
    win: "看位置就能猜性質，這就是週期表厲害的地方。",
  });
})(window);
