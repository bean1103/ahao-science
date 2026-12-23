/**
 * exp-6-4-a.js｜6-4 探究實作：元素卡牌（講義 P.52–54）
 * 依性質分成四族 → 依原子序排進週期表
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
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

  define({
    id: "g8-1-exp-6-4-a",
    code: "CH6 · 6-4A",
    title: "探究實作｜元素卡牌與週期表",
    subtitle: "對應講義 P.52–54｜把性質相似的元素放在一起，再依原子序排排看",
    state: () => ({ cur: -1, put: {}, tip: "", ok: true }),
    sorters: { fam: cfg },
    steps: [
      {
        name: "依性質分類", kicker: "步驟 1 · 12 張元素卡", title: "看卡片上的性質，分成四個家族",
        round: "元素卡", premise: (s) => `已完成 ${Object.keys(s.sort_fam.done).length} / 12`,
        svg: (s) => COLS.map((g, c) => { const x = 8 + c * 128; return D.rect(x, 16, 120, 270, "rgba(255,255,255,.06)", { r: 10, s: G[g][2] }) + D.text(x + 60, 42, G[g][1], { size: 17, fill: "#ffd84a" }) + cfg.items.map((it, i) => [it, i]).filter(([it, i]) => it.g === `g${g}` && s.sort_fam.done[i]).map(([it], r) => D.rect(x + 14, 56 + r * 74, 92, 64, G[g][2], { r: 8 }) + D.text(x + 60, 96 + r * 74, it.name, { size: 19, fill: "#fff" })).join(""); }).join(""),
        tasks: (s) => [["12 張卡片全部分對", H.sorted(s, "fam")]],
        panel: (s) => H.table(["家族", "特徵"], COLS.map((g) => [G[g][1], HINT[g]])) + "<div style='height:10px'></div>" + H.sorter(s, "fam", cfg),
      },
      {
        name: "排進週期表", kicker: "步驟 2 · 依原子序由小到大", title: "選一張卡，再點它的位置",
        round: "簡化週期表", premise: "橫列是週期，縱行是族",
        svg: (s) => {
          let g = COLS.map((c, i) => D.text([110, 200, 330, 420][i], 24, `${c} 族`, { size: 16, fill: "#ffd84a" })).join("") + D.text(265, 160, "…", { size: 30 });
          for (let p = 1; p <= 4; p += 1) {
            const y = 34 + (p - 1) * 64;
            g += D.text(34, y + 36, `週期 ${p}`, { size: 14, fill: "#b7d3e3" });
            COLS.forEach((c, i) => {
              const x = [110, 200, 330, 420][i] - 42;
              const e = E.findIndex((k) => k[3] === c && k[4] === p);
              const skip = e < 0;
              const on = !skip && s.put[e];
              g += `<g ${skip ? "" : `data-act="slot" data-v="${c}|${p}"`}>${D.rect(x, y, 84, 58, on ? G[c][2] : skip ? "rgba(255,255,255,.03)" : "rgba(255,255,255,.12)", { r: 7, s: on ? "#fff" : skip ? "none" : "#9fd0ff" })}${on ? D.text(x + 42, y + 34, E[e][0], { size: 22, fill: "#fff" }) + D.text(x + 42, y + 52, `${E[e][2]} ${E[e][1]}`, { size: 14, fill: "#fff" }) : skip ? "" : D.text(x + 42, y + 37, "？", { size: 20, fill: "#9fd0ff" })}</g>`;
            });
          }
          return g;
        },
        tasks: (s) => [[`12 張卡片放到正確位置（${Object.keys(s.put).length}/12）`, Object.keys(s.put).length === 12]],
        panel: (s) => H.desc("卡片上的數字是原子序。選好卡片後，點工作台上的「？」格子。") + `<div class="kit-weights">${E.map((e, i) => H.btn(`${e[2]} ${e[0]}`, "card", i, { active: s.cur === i, disabled: Boolean(s.put[i]) })).join("")}</div>` + (s.cur >= 0 ? `<div class="kit-q-title" style="margin-top:10px">${E[s.cur][1]} ${E[s.cur][0]}：放到哪一族、哪一週期？</div>` + `<div class="kit-weights">${COLS.map((c) => [1, 2, 3, 4].filter((p) => E.some((k) => k[3] === c && k[4] === p) && !s.put[E.findIndex((k) => k[3] === c && k[4] === p)]).map((p) => H.btn(`${c} 族<br>週期 ${p}`, "slot", `${c}|${p}`)).join("")).join("")}</div>` : "") + (s.tip ? H.pill(s.tip, s.ok ? "success" : "warn") : ""),
      },
    ],
    acts: {
      card(s, i) { s.cur = i; s.tip = ""; },
      slot(s, v) {
        if (s.cur < 0) { s.ok = false; s.tip = "先選一張元素卡。"; return; }
        const [c, p] = v.split("|").map(Number);
        const e = E[s.cur];
        if (e[3] === c && e[4] === p) { s.put[s.cur] = true; s.ok = true; s.tip = `${e[1]}放對了！`; s.cur = -1; return; }
        s.ok = false;
        s.tip = e[3] !== c ? `${e[1]}是${G[e[3]][1]}，應該在第 ${e[3]} 族。` : `族對了，週期不對。原子序越大，位置越下面。`;
      },
    },
    quiz: [
      { q: "現在的週期表，元素是依照什麼排列？", opts: ["發現的先後", "原子序由小到大", "名字的筆畫"], a: 1, why: "莫斯利之後改成依原子序排列。", hint: "步驟 2 卡片上的數字是什麼？" },
      { q: "同一族（縱行）的元素，通常有什麼特色？", opts: ["顏色都一樣", "化學性質相似", "質量都一樣"], a: 1, why: "所以才會把它們放在同一縱行。", hint: "步驟 1 是根據什麼把元素分成同一家族？" },
      { q: "展示櫃裡通入氬氣保護金屬文物，是因為氬氣？", opts: ["性質安定，不易和金屬反應", "能把金屬磨亮", "會吸收金屬"], a: 0, why: "惰性氣體很安定，可以防止文物氧化。", hint: "氬屬於哪一個家族？" },
      { q: "鈉和水會劇烈反應，下列哪個元素最可能有類似反應？", opts: ["氯", "氖", "鉀"], a: 2, why: "鉀和鈉同樣在第 1 族。", hint: "找和鈉同一族的元素。" },
    ],
    win: "看位置就能猜性質，這就是週期表厲害的地方。",
  });
})(window);
