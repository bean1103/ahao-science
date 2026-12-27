/**
 * exp-5-3-b.js｜5-3 探究實作：常見的礦物（講義 P.163–164）｜看圖動手版
 * 拿指甲和鐵釘刮三種礦物比硬度 → 滴稀鹽酸看誰冒泡
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = global.ScienceHouse.BioArt;
  const P = global.ScienceHouse.PhysArt;
  const M = [["talc", "滑石", 1, "#cfe3d3"], ["cal", "方解石", 3, "#f4e3c4"], ["qz", "石英", 7, "#d9ecf6"]];
  const TOOL = { nail: ["指甲", 2.5, [156, 366]], iron: ["鐵釘", 5, [366, 366]] };
  const MX = [92, 260, 428];
  const ZONE = MX.map((x) => [x - 80, 40, 160, 220]);
  const SH3 = [
    (x, y, c) => `<path d="M ${x - 62} ${y + 40} Q ${x - 74} ${y - 6} ${x - 34} ${y - 34} Q ${x + 8} ${y - 58} ${x + 46} ${y - 30} Q ${x + 74} ${y} ${x + 60} ${y + 42} Z" fill="${c}" stroke="${C.ink}" stroke-width="5"/><path d="M ${x - 44} ${y + 8} Q ${x - 10} ${y - 12} ${x + 40} ${y + 2}" stroke="#fff" stroke-width="6" fill="none" opacity=".7"/>`,
    (x, y, c) => `<path d="M ${x - 66} ${y + 42} L ${x - 40} ${y - 26} L ${x + 66} ${y - 26} L ${x + 42} ${y + 42} Z" fill="${c}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/><path d="M ${x - 40} ${y - 26} L ${x - 22} ${y - 46} L ${x + 78} ${y - 46} L ${x + 66} ${y - 26} Z" fill="#fff6e4" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>`,
    (x, y, c) => `<path d="M ${x - 34} ${y + 42} L ${x - 34} ${y - 30} L ${x} ${y - 72} L ${x + 34} ${y - 30} L ${x + 34} ${y + 42} Z" fill="${c}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/><path d="M ${x - 34} ${y - 30} L ${x - 8} ${y - 20} L ${x + 34} ${y - 30} M ${x - 8} ${y - 20} L ${x - 8} ${y + 40} M ${x - 8} ${y - 20} L ${x} ${y - 70}" stroke="#7fa7ba" stroke-width="4" fill="none"/>`,
  ];
  const rub = (s, t, i) => { const [k, n, h] = M[i]; const ok = TOOL[t][1] > h; s.cut[t + k] = ok ? "yes" : "no"; s.last = `${TOOL[t][0]}${ok ? "" : "刮不動"}${ok ? `在${n}上<b>刮出痕跡</b>` : `<b>${n}</b>`}，${ok ? `${n}比較軟` : `${n}比較硬`}`; };
  const draw = (x, y, t) => (t === "nail" ? B.hand(x - 4, y + 40, 0.92) : D.path(`M ${x - 44} ${y + 24} L ${x + 34} ${y - 20}`, C.ink, 17) + D.path(`M ${x - 44} ${y + 24} L ${x + 34} ${y - 20}`, "#c9d5dc", 10) + D.path(`M ${x + 26} ${y - 34} L ${x + 44} ${y - 4}`, C.ink, 15) + D.path(`M ${x + 26} ${y - 34} L ${x + 44} ${y - 4}`, "#c9d5dc", 8));
  const cuts = (s) => Object.keys(s.cut).length;
  const drops = (s) => Object.keys(s.acid).length;
  const stones = () => M.map(([, n, , c], i) => SH3[i](MX[i], 164, c) + A.text(MX[i], 66, n, { size: 30 })).join("") + A.table(206);
  const dragT = (t) => A.drop(t, TOOL[t][2], ZONE, (s, i) => { if (i !== undefined) rub(s, t, i); });
  const AC = [260, 372];

  define({
    show: true,
    id: "g9-1-exp-5-3-b",
    code: "CH5 · 5-3B",
    title: "探究實作｜常見的礦物",
    subtitle: "對應講義 P.163–164｜刮一刮、滴一滴，認出三種礦物",
    state: () => ({ cut: {}, last: "", acid: {}, al: "" }),
    watch: ["rub", "acid"],
    steps: [
      {
        name: "比硬度",
        ask: "鐵釘刮不動哪一種礦物？",
        guess: { opts: ["滑石", "方解石", "石英"], right: 2, why: "石英的硬度是 7，比鐵釘的 5 還硬。" },
        say: (s) => (cuts(s) === 6 ? "最硬到最軟：<b>石英、方解石、滑石</b>" : s.last || "把<b>指甲</b>和<b>鐵釘</b>拖到礦物上刮"),
        svg: (s) => {
          let g = A.defs + stones();
          M.forEach(([k], i) => {
            ["nail", "iron"].forEach((t, j) => {
              const v = s.cut[t + k];
              if (v === "yes") g += D.path(`M ${MX[i] - 26} ${158 + j * 20} L ${MX[i] + 22} ${146 + j * 20}`, "#d2452f", 6);
              if (v) g += A.text(MX[i], 254 + j * 34, `${TOOL[t][0]} ${v === "yes" ? "刮得動" : "刮不動"}`, { size: 23, fill: v === "yes" ? C.orange : C.soft });
            });
          });
          return g + ["nail", "iron"].map((t) => A.item(s, t, TOOL[t][2], [104, 96], (x, y) => draw(x, y, t)) + (A.held(s, t) ? "" : A.text(TOOL[t][2][0] + (t === "nail" ? -98 : 98), 380, TOOL[t][0], { size: 26 }))).join("");
        },
        hand: (s) => (cuts(s) ? [600, 600, 0, 0] : [376, 370, -100, -170]),
        drags: { nail: dragT("nail"), iron: dragT("iron") },
        tasks: (s) => [[`兩種工具都刮過三種礦物（${cuts(s)}/6）`, cuts(s) === 6]],
        panel: (s) => ["nail", "iron"].map((t) => `<p class="panel-desc">用${TOOL[t][0]}刮：</p><div class="kit-three">${M.map(([k, n], i) => H.btn(`${s.cut[t + k] ? "✓ " : ""}${n}`, "rub", `${t}|${i}`)).join("")}</div>`).join(""),
      },
      {
        name: "滴鹽酸",
        ask: "滴稀鹽酸，誰會冒泡？",
        guess: { opts: ["滑石", "方解石", "石英"], right: 1, why: "方解石的成分是碳酸鈣，碰到鹽酸會放出二氧化碳。" },
        say: (s) => (drops(s) === 3 ? "只有<b>方解石</b>冒泡，是<b>二氧化碳</b>" : s.al === "cal" ? "<b>冒泡了</b>！再滴別的礦物" : s.al ? "<b>沒有反應</b>，再滴別的礦物" : "把<b>滴管</b>拖到礦物上面"),
        svg: (s) => {
          let g = A.defs + stones();
          M.forEach(([k], i) => { if (s.acid[k]) g += D.circle(MX[i], 142, 9, "#bfe9ff", { s: "#4db9ee", sw: 3 }) + (k === "cal" ? A.bubbles(MX[i] - 40, 80, 78, 142, s.t, 14) : "") + A.text(MX[i], 262, k === "cal" ? "冒泡" : "沒反應", { size: 27, fill: k === "cal" ? C.orange : C.soft }); });
          return g + A.item(s, "acid", AC, [80, 110], (x, y) => D.path(`M ${x} ${y + 48} L ${x} ${y - 12}`, C.ink, 22) + D.path(`M ${x} ${y + 46} L ${x} ${y - 12}`, "#bfe9ff", 14) + D.rect(x - 16, y - 50, 32, 42, C.orange, { r: 14, s: C.ink, sw: 4 })) + (A.held(s, "acid") ? "" : A.text(372, 380, "稀鹽酸", { size: 27 }));
        },
        anim: (s) => Boolean(s.acid.cal),
        hand: (s) => (drops(s) ? [600, 600, 0, 0] : [268, 380, 0, -160]),
        drags: { acid: A.drop("acid", AC, ZONE, (s, i) => { if (i !== undefined) { s.al = M[i][0]; s.acid[s.al] = true; } }) },
        tasks: (s) => [[`三種礦物都滴過（${drops(s)}/3）`, drops(s) === 3]],
        panel: (s) => `<div class="kit-three">${M.map(([k, n]) => H.btn(`${s.acid[k] ? "✓ " : ""}滴${n}`, "acid", k)).join("")}</div>`,
      },
    ],
    acts: { rub(s, v) { const [t, i] = v.split("|"); rub(s, t, Number(i)); }, acid(s, k) { s.al = k; s.acid[k] = true; } },
    quiz: [
      { q: "三種礦物，誰最硬？", opts: ["滑石", "方解石", "石英"], a: 2, why: "石英 7，方解石 3，滑石 1。", hint: "哪一種連鐵釘都刮不動？", at: 0 },
      { q: "指甲刮得動哪一種？", opts: ["滑石", "石英"], a: 0, why: "滑石最軟，比指甲還軟。", hint: "回步驟 1，用指甲刮刮看。", at: 0 },
      { q: "方解石碰到鹽酸，冒出來的氣體是？", opts: ["氧氣", "二氧化碳"], a: 1, why: "碳酸鈣加鹽酸，會產生二氧化碳。", hint: "它的成分裡有「碳」。", at: 1 },
    ],
    win: "沙灘上亮亮的砂子，很多都是石英。",
  });
})(window);
