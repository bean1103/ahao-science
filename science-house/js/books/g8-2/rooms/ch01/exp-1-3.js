/** exp-1-3.js｜1-3 用鈕扣拼反應式（講義 P.21）｜拼分子、拆開重組、平衡係數 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const MOL = {
    h2: { n: "氫氣", f: "H₂", need: { H: 2 }, at: [["H", -17, 0], ["H", 17, 0]] },
    o2: { n: "氧氣", f: "O₂", need: { O: 2 }, at: [["O", -24, 0], ["O", 24, 0]] },
    h2o: { n: "水", f: "H₂O", need: { O: 1, H: 2 }, at: [["O", 0, -8], ["H", -28, 18], ["H", 28, 18]] },
  };
  const KEY = Object.keys(MOL);
  const BOX = { h2: [90, 118], o2: [260, 118], h2o: [430, 118] };
  const has = (s, k, a) => s.put[k][a] || 0;
  const full = (s, k) => Object.keys(MOL[k].need).every((a) => has(s, k, a) === MOL[k].need[a]);
  const add = (s, a, i) => {
    const k = i === undefined ? KEY.find((q) => (MOL[q].need[a] || 0) > has(s, q, a)) : KEY[i];
    if (!k) return;
    if ((MOL[k].need[a] || 0) > has(s, k, a)) { s.put[k][a] = has(s, k, a) + 1; s.tip = ""; } else s.tip = `${MOL[k].n}（${MOL[k].f}）<b>${MOL[k].need[a] ? "已經夠了" : "不需要這種原子"}</b>`;
  };
  const drawPut = (s, k, x, y) => { const c = {}; return MOL[k].at.map(([a, dx, dy]) => { c[a] = (c[a] || 0) + 1; return c[a] <= has(s, k, a) ? K.atom(x + dx * 1.25, y + dy * 1.25, a, 1.2) : D.circle(x + dx * 1.25, y + dy * 1.25, a === "H" ? 19 : 29, "none", { s: C.soft, sw: 3, extra: 'stroke-dasharray="6 6"' }); }).join(""); };
  const EQ = {
    h2o: { l: [["H₂", { H: 2 }, [["H", -14, 0], ["H", 14, 0]]], ["O₂", { O: 2 }, [["O", -18, 0], ["O", 18, 0]]]], r: ["H₂O", { H: 2, O: 1 }, [["O", 0, -8], ["H", -22, 12], ["H", 22, 12]]], a: [2, 1, 2], at: ["H", "O"], n: "氫氣燃燒" },
    mgo: { l: [["Mg", { Mg: 1 }, [["Mg", 0, 0]]], ["O₂", { O: 2 }, [["O", -18, 0], ["O", 18, 0]]]], r: ["MgO", { Mg: 1, O: 1 }, [["Mg", -20, 0], ["O", 20, 0]]], a: [2, 1, 2], at: ["Mg", "O"], n: "鎂帶燃燒" },
    nh3: { l: [["N₂", { N: 2 }, [["N", -18, 0], ["N", 18, 0]]], ["H₂", { H: 2 }, [["H", -14, 0], ["H", 14, 0]]]], r: ["NH₃", { N: 1, H: 3 }, [["N", 0, -6], ["H", -24, 10], ["H", 24, 10], ["H", 0, 24]]], a: [1, 3, 2], at: ["N", "H"], n: "製造氨" },
  };
  const cnt = (s, a) => { const e = EQ[s.eq]; const c = s.co[s.eq]; return [(e.l[0][1][a] || 0) * c[0] + (e.l[1][1][a] || 0) * c[1], (e.r[1][a] || 0) * c[2]]; };
  const bal = (s, k) => EQ[k].a.every((v, i) => s.co[k][i] === v);
  const even = (s) => EQ[s.eq].at.every((a) => { const [l, r] = cnt(s, a); return l === r; });
  const HOME = [["H", [170, 368]], ["O", [350, 368]]];
  define({
    show: true,
    id: "g8-2-exp-1-3",
    code: "CH1 · 1-3",
    title: "探究實作｜用鈕扣拼化學反應式",
    subtitle: "對應講義 P.21｜一顆鈕扣代表一個原子，拼出 2 H₂ + O₂ → 2 H₂O",
    state: () => ({ put: { h2: {}, o2: {}, h2o: {} }, tip: "", cut: 0, eq: "h2o", co: { h2o: [1, 1, 1], mgo: [1, 1, 1], nh3: [1, 1, 1] } }),
    watch: ["atom", "cut", "eq"],
    steps: [
      {
        name: "拼出分子",
        ask: "一個水分子，需要哪幾顆原子？",
        say: (s) => (s.tip ? s.tip : KEY.every((k) => full(s, k)) ? "右下角的小數字，就是<b>原子的數目</b>" : "把<b>原子鈕扣</b>拖到虛線圓圈裡"),
        svg: (s) => A.defs + KEY.map((k) => { const [x, y] = BOX[k]; return D.rect(x - 80, y - 86, 160, 212, full(s, k) ? "rgba(95,224,192,.16)" : "rgba(255,255,255,.07)", { r: 18, s: full(s, k) ? C.teal : "#5b7a89", sw: 3 }) + drawPut(s, k, x, y) + A.text(x, y + 78, MOL[k].f, { size: 32 }) + A.text(x, y + 112, MOL[k].n, { size: 25, fill: C.soft }); }).join("") + HOME.map(([a, h]) => A.item(s, `b${a}`, h, [70, 70], (x, y) => K.atom(x, y, a, 1.3)) + A.text(h[0], 432, a === "H" ? "氫原子" : "氧原子", { size: 23, fill: C.soft })).join(""),
        hand: () => [180, 378, -90, -240],
        drags: Object.fromEntries(HOME.map(([a, h]) => [`b${a}`, A.drop(`b${a}`, h, KEY.map((k) => [BOX[k][0] - 84, 20, 168, 230]), (s, i) => add(s, a, i))])),
        tasks: (s) => KEY.map((k) => [`拼好${MOL[k].n} ${MOL[k].f}`, full(s, k)]),
        panel: () => H.row(H.btn("放一個 H", "atom", "H"), H.btn("放一個 O", "atom", "O")),
      },
      {
        name: "拆開再重組",
        ask: "要用掉所有原子，2 個氫分子配幾個氧分子？",
        guess: { opts: ["1 個", "2 個", "3 個"], right: 0, why: "2 個 H₂ 有 4 個 H，配 1 個 O₂ 的 2 個 O，剛好拼成 2 個 H₂O，一顆也不剩。" },
        say: (s) => ["點<b>剪刀</b>，把分子拆成原子", "再點一次，讓原子<b>重新組合</b>", "變成 <b>2 個水分子</b>，原子一顆也沒少"][s.cut],
        svg: (s) => {
          const p = s.cut;
          let g = A.defs + A.tag(260, 34, ["2 H₂ + O₂", "拆成 4 個 H 和 2 個 O", "2 H₂O"][p], p === 2 ? "teal" : null, { size: 30 });
          const S = [
            [["H", 80, 120], ["H", 124, 120], ["H", 80, 220], ["H", 124, 220], ["O", 372, 170], ["O", 436, 170]],
            [["H", 70, 110], ["H", 190, 150], ["H", 80, 230], ["H", 210, 250], ["O", 340, 130], ["O", 430, 220]],
            [["H", 98, 206], ["H", 188, 206], ["H", 332, 206], ["H", 422, 206], ["O", 143, 160], ["O", 377, 160]],
          ][p];
          g += (p === 2 ? S.slice(0, 4).concat(S.slice(4)) : S).map(([a, x, y]) => K.atom(x, y, a, 1.35)).join("");
          if (p === 0) g += A.text(102, 288, "2 個氫分子", { size: 26, fill: C.soft }) + A.text(404, 288, "1 個氧分子", { size: 26, fill: C.soft });
          if (p === 2) g += A.text(260, 288, "2 個水分子", { size: 27, fill: C.teal });
          return g + (p < 2 ? K.btn("cut", 260, 374, 230, p ? "重新組合" : "✂ 拆開") : A.text(260, 382, "反應前 H 4 個、O 2 個 ＝ 反應後 H 4 個、O 2 個", { size: 21, fill: C.soft }));
        },
        hand: () => [260, 382, 0, -12],
        tasks: (s) => [["拆開分子，再組成水", s.cut === 2]],
        panel: (s) => H.btn(s.cut ? "重新組合" : "拆開分子", "cut", null, { kind: "orange", disabled: s.cut === 2 }),
      },
      {
        name: "平衡反應式",
        ask: "調整係數，讓兩邊的原子一樣多",
        say: (s) => (bal(s, s.eq) ? "兩邊一樣多，<b>平衡了</b>！" : even(s) ? "一樣多，但還能<b>約成更小的整數</b>" : EQ[s.eq].at.map((a) => { const [l, r] = cnt(s, a); return `${a}：${l === r ? `${l} = ${r}` : `<b>${l} ≠ ${r}</b>`}`; }).join("　")),
        svg: (s) => {
          const e = EQ[s.eq];
          const c = s.co[s.eq];
          const X = [84, 254, 436];
          let g = A.defs + K.chips("eq", Object.keys(EQ).map((k) => [k, EQ[k].n]), s.eq, Object.fromEntries(Object.keys(EQ).map((k) => [k, bal(s, k)])), 8, { h: 48, size: 24 });
          [e.l[0], e.l[1], e.r].forEach(([f, , at], i) => {
            g += D.rect(X[i] - 76, 72, 152, 208, "rgba(255,255,255,.07)", { r: 14 });
            const sc = c[i] > 3 ? 0.72 : 0.95;
            for (let j = 0; j < c[i]; j += 1) g += K.mol(X[i] + (c[i] > 3 ? (j % 2 ? 36 : -36) : 0), c[i] > 3 ? 106 + Math.floor(j / 2) * 64 : 114 + j * 62, at, sc);
            g += A.text(X[i], 322, `${c[i] === 1 ? "" : c[i] + " "}${f}`, { size: 33 });
            g += K.btn("co", X[i] - 36, 372, 60, "－", c[i] <= 1, `${i}|-1`) + K.btn("co", X[i] + 36, 372, 60, "＋", c[i] >= 4, `${i}|1`);
          });
          g += A.text(169, 322, "+", { size: 33, fill: C.soft }) + A.text(345, 322, "→", { size: 33, fill: C.soft });
          return g + (bal(s, s.eq) ? A.tag(260, 420, "平衡", "teal", { size: 22 }) : "");
        },
        hand: () => [120, 378, 0, -12],
        tasks: (s) => Object.keys(EQ).map((k) => [`平衡「${EQ[k].n}」`, bal(s, k)]),
        panel: (s) => H.row(...Object.keys(EQ).map((k) => H.btn(`${bal(s, k) ? "✓ " : ""}${EQ[k].n}`, "eq", k, { active: s.eq === k }))) + H.table(["原子", "左邊", "右邊"], EQ[s.eq].at.map((a) => [a].concat(cnt(s, a)))),
      },
    ],
    acts: {
      atom(s, a) { add(s, a); },
      cut(s) { s.cut = Math.min(2, s.cut + 1); },
      eq(s, k) { s.eq = k; },
      co(s, v) { const [i, d] = String(v).split("|").map(Number); const c = s.co[s.eq]; c[i] = Math.max(1, Math.min(4, c[i] + d)); },
    },
    quiz: [
      { q: "2 H₂O 裡面，總共有幾個氫原子？", opts: ["2 個", "4 個", "6 個"], a: 1, why: "2 個水分子，每個有 2 個 H，共 4 個。", hint: "前面的 2 是分子數，右下角的 2 是原子數。" },
      { q: "平衡反應式的時候，可以改變的是？", opts: ["右下角的小數字", "化學式前面的係數", "元素符號"], a: 1, why: "改了右下角的數字，就變成另一種物質了。", hint: "步驟 3 你按的是哪一個數字？" },
      { q: "化學反應前後，一定不會改變的是？", opts: ["分子的種類", "原子的種類和數目", "分子的數目"], a: 1, why: "原子只是重新排列組合。", hint: "拆開再重組，鈕扣有變多或變少嗎？", at: 1 },
      { q: "C + O₂ → CO₂，碳 12 g 剛好用掉氧氣 32 g，產生二氧化碳？", opts: ["20 g", "32 g", "44 g"], a: 2, why: "12 + 32 = 44，總質量不變。", hint: "用質量守恆算算看。" },
    ],
    win: "反應式就是原子搬家的帳單，左右兩邊一定要相等。",
  });
})(window);
