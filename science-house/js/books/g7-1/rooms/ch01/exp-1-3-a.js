/**
 * exp-1-3-a.js｜1-3 顯微鏡的使用（任務 1～3，講義 P.20–21）｜看圖動手版
 * 在顯微鏡上找構造 → 比較鏡頭長度 → 照順序準備顯微鏡
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = global.ScienceHouse.BioArt;
  const X = 66; // 步驟 1 複式顯微鏡的位置
  // 構造：說明、[點的範圍]、[名牌位置]
  const PART = {
    eyepiece: ["目鏡", "眼睛看的地方", [X + 80, 4, 72, 56], [70, 32]],
    nosepiece: ["旋轉盤", "轉它來換物鏡", [X + 70, 116, 92, 28], [62, 124]],
    objective: ["物鏡", "靠近標本的鏡頭", [X + 70, 146, 92, 62], [56, 176]],
    stage: ["載物台", "放玻片的平台", [X + 40, 224, 128, 28], [52, 244]],
    aperture: ["光圈", "控制光線多少", [X + 78, 253, 74, 34], [66, 290]],
    mirror: ["反光鏡", "把光照進來", [X + 76, 334, 80, 40], [66, 352]],
    coarse: ["粗調節輪", "讓載物台大幅升降", [X + 168, 234, 56, 54], [352, 262]],
    fine: ["細調節輪", "把影像調得更清楚", [X + 172, 296, 48, 44], [352, 318]],
    arm: ["鏡臂", "拿顯微鏡時握這裡", [X + 170, 90, 56, 130], [340, 218]],
    inter: ["眼距調整器", "讓兩眼看成一個圓", [344, 46, 120, 84], [408, 30]],
  };
  const ORDER = ["eyepiece", "nosepiece", "objective", "stage", "aperture", "coarse", "fine", "inter"];
  const want = (s) => ORDER.find((k) => !s.found[k]);
  const OBJ = [["4X", 60, 84, "#e8614f"], ["10X", 142, 130, "#ffd84a"], ["40X", 224, 190, "#4ea8de"]];
  const EYE = [["10X", 354, 170, "#ff9d4d"], ["15X", 458, 110, "#ff9d4d"]];
  const ANS = { o1: "<", o2: "<", e1: ">" };
  const cmpOk = (s) => Object.keys(ANS).every((k) => s.cmp[k] === ANS[k]);
  // 準備動作：[要說的話, 點的範圍, 按鈕]
  const Z = 24;
  const PREP = [
    ["一手握<b>鏡臂</b>，一手托<b>鏡座</b>", [Z + 170, 90, 60, 130], "雙手拿好"],
    ["轉<b>旋轉盤</b>，換成最短的低倍物鏡", [Z + 62, 112, 108, 94], "轉到低倍"],
    ["把<b>玻片</b>拖到載物台上夾好", [Z + 40, 216, 156, 44], "放玻片"],
    ["點<b>光圈</b>，開到最大", [Z + 72, 250, 88, 38], "開大光圈"],
    ["轉<b>粗調節輪</b>，讓玻片靠近物鏡", [Z + 164, 230, 64, 62], "靠近物鏡"],
    ["點<b>反光鏡</b>，翻到另一面看看", [Z + 72, 326, 90, 52], "翻反光鏡"],
  ];
  const HOLD = [414, 356];
  const prep = (s, i) => { if (s.n === i) s.n += 1; };

  define({
    show: true,
    id: "g7-1-exp-1-3-a",
    code: "CH1 · 1-3A",
    title: "探究實作｜認識顯微鏡",
    subtitle: "對應講義 P.20–21 任務 1～3｜找構造、比較鏡頭長短、照順序準備顯微鏡",
    state: () => ({ found: {}, tip: "", help: false, cmp: { o1: "", o2: "", e1: "" }, n: 0 }),
    steps: [
      {
        name: "找構造",
        ask: (s) => (want(s) ? `「${PART[want(s)][0]}」在哪裡？` : "8 個構造都找到了！"),
        say: (s) => s.tip || "在圖上<b>點點看</b>",
        svg: (s) => {
          let g = A.defs + B.scope(X, { lens: 1 }) + B.dissect();
          g += A.text(182, 437, "複式顯微鏡", { size: 22, fill: C.soft }) + A.text(410, 437, "解剖顯微鏡", { size: 22, fill: C.soft });
          Object.keys(PART).forEach((k) => {
            const [n, , r, l] = PART[k];
            g += `<g data-act="part" data-v="${k}">${A.hit(...r)}</g>` + (s.found[k] ? A.tag(l[0], l[1], n, "teal", { size: 21 }) : "");
          });
          return g + (s.help && want(s) ? B.aim(...PART[want(s)][2]) : "");
        },
        tasks: (s) => [[`找到 8 個構造（${Object.keys(s.found).length}/8）`, !want(s)]],
        panel: (s) => (want(s) ? H.btn("給我提示", "help", null) : ""),
      },
      {
        name: "比長短",
        ask: "倍率越高，鏡頭就越長嗎？",
        guess: { opts: ["都是越長", "物鏡越長，目鏡越短", "都是越短"], right: 1, why: "物鏡：倍率低的短、高的長。目鏡剛好相反，倍率高的比較短。" },
        say: (s) => (cmpOk(s) ? "物鏡<b>高倍長</b>，目鏡<b>高倍短</b>" : Object.values(s.cmp).every(Boolean) ? "橘色的不對，再看一次<b>長度</b>" : "看圖比長度，點<b>「？」</b>換符號"),
        svg: (s) => {
          let g = A.defs + A.text(142, 34, "物鏡", { size: 27, fill: C.teal }) + A.text(406, 34, "目鏡", { size: 27, fill: C.orange }) + D.line(300, 20, 300, 420, "rgba(255,255,255,.2)", 2, 'stroke-dasharray="4 8"') + D.line(20, 56, 500, 56, "rgba(255,255,255,.35)", 2, 'stroke-dasharray="7 6"');
          OBJ.concat(EYE).forEach(([n, x, h, c]) => { g += B.lens(x, 56, h, c) + D.line(x - 32, 56 + h, x + 32, 56 + h, C.paper, 3, 'stroke-dasharray="6 5"'); });
          OBJ.concat(EYE).forEach(([n, x]) => { g += A.text(x, 296, n, { size: 27 }); });
          const ok = Object.values(s.cmp).every(Boolean);
          [["o1", 101], ["o2", 183], ["e1", 406]].forEach(([k, x]) => { g += B.sign("cmp", k, x, 346, s.cmp[k], !ok || s.cmp[k] === ANS[k]); });
          return g + A.text(142, 412, "點一下換 ＞ ＝ ＜", { size: 22, fill: C.soft });
        },
        hand: () => [101, 356, 0, -10],
        tasks: (s) => [["三個比較都填對", cmpOk(s)]],
        panel: (s) => H.row(H.btn("4X 和 10X 物鏡", "cmp", "o1"), H.btn("10X 和 40X 物鏡", "cmp", "o2")) + H.btn("10X 和 15X 目鏡", "cmp", "e1") + (cmpOk(s) ? "" : H.desc("按一下，換一個符號。")),
      },
      {
        name: "準備顯微鏡",
        ask: (s) => (s.n < 6 ? `第 ${s.n + 1} 步，要動哪裡？` : "顯微鏡準備好了！"),
        say: (s) => (s.n < 6 ? PREP[s.n][0] : "<b>凹面鏡</b>能聚光，光線不夠時用它"),
        svg: (s) => {
          const n = s.n;
          let g = A.defs + B.scope(Z, { lens: n > 1 ? 0 : 2, stage: n > 4 ? 186 : 238, slide: n > 2, ap: n > 3 ? 28 : 8, concave: n > 5 });
          if (n === 1) g += A.tag(Z + 262, 150, "握鏡臂", "teal", { size: 22 }) + A.tag(Z + 262, 404, "托鏡座", "teal", { size: 22 });
          // 右邊：從目鏡看到的亮度
          const dim = n > 5 ? 0 : n > 3 ? 0.3 : 0.75;
          g += D.circle(410, 156, 86, "#f3f7ea", { s: C.ink, sw: 8 }) + D.circle(410, 156, 84, "#04090d", { extra: `opacity="${dim}"` }) + (n > 2 ? B.field("prep", 410, 156, 82, B.onion(410, 156, n > 4 ? 0.5 : 0.5, true), { dim, blur: n > 4 ? 0 : 5 }) : "") + A.text(410, 46, "看到的亮度", { size: 24, fill: C.soft });
          if (n >= 5) g += A.tag(410, 300, n > 5 ? "凹面鏡：聚光" : "平面鏡", n > 5 ? "teal" : null, { size: 24 });
          const at = n < 6 ? PREP[n][1] : null;
          if (at) g += n === 4 ? `<g data-act="prep" data-v="4">${A.hit(...at)}${B.aim(...at)}</g>` : `<g data-act="prep" data-v="${n === 2 ? "x" : n}">${A.hit(...at)}${B.aim(...at)}</g>`;
          if (n === 2) g += A.item(s, "slide", HOLD, [118, 44], (x, y) => D.rect(x - 56, y - 15, 112, 30, "#d6f3ff", { r: 4, s: C.ink, sw: 3 }) + D.rect(x - 16, y - 10, 32, 20, "#9fd0a0", { r: 3 }));
          return g;
        },
        hand: () => [Z + 200, 170, 0, -12],
        drags: { slide: A.drop("slide", HOLD, [Z + 20, 150, 220, 160], (s) => prep(s, 2)) },
        tasks: (s) => [[`完成 6 個動作（${s.n}/6）`, s.n >= 6]],
        panel: (s) => (s.n < 6 ? H.btn(PREP[s.n][2], "prep", s.n, { kind: "orange" }) : ""),
      },
    ],
    acts: {
      part(s, k) {
        const w = want(s);
        if (!w) { s.tip = `<b>${PART[k][0]}</b>：${PART[k][1]}`; return; }
        if (k === w) { s.found[k] = true; s.help = false; s.tip = `對了！<b>${PART[k][0]}</b>：${PART[k][1]}`; } else s.tip = `這是<b>${PART[k][0]}</b>，${PART[k][1]}`;
      },
      help(s) { s.help = true; s.tip = `就在<b>橘色虛線</b>裡`; },
      cmp(s, k) { s.cmp[k] = B.next(s.cmp[k]); },
      prep,
    },
    quiz: [
      { q: "拿顯微鏡時，兩隻手要放哪裡？", opts: ["兩手都握目鏡", "一手握鏡臂，一手托鏡座", "一手握載物台，一手握物鏡"], a: 1, why: "這樣拿最穩，不會摔到。", hint: "想想準備顯微鏡的第 1 步。" },
      { q: "一開始觀察，要先用哪一支物鏡？", opts: ["最低倍（最短）", "最高倍（最長）", "哪一支都可以"], a: 0, why: "低倍看得範圍大，比較容易找到目標。", hint: "第 2 步轉旋轉盤，換成長的還是短的？" },
      { q: "10X 和 15X 目鏡，哪一支比較長？", opts: ["10X", "15X", "一樣長"], a: 0, why: "目鏡和物鏡相反，倍率高的比較短。", hint: "回步驟 2 看右邊兩支鏡頭。", at: 1 },
      { q: "光線比較暗時，反光鏡用哪一面？", opts: ["平面", "凹面"], a: 1, why: "凹面鏡可以聚光，視野會變亮。", hint: "哪一種鏡子能把光集中？" },
    ],
    win: "會拿、會轉、會調光，你可以開始觀察了。",
  });
})(window);
