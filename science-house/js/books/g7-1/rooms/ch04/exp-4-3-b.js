/**
 * exp-4-3-b.js｜4-3 探究活動：血液如何流動？（小魚尾鰭血流觀察，講義 P.110）｜看圖動手版
 * 把名牌貼到三種血管 → 利用影像左右相反，找出小魚的頭在哪一邊
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const NM = [["art", "小動脈"], ["cap", "微血管"], ["vein", "小靜脈"]];
  const HM = { art: [90, 392], cap: [260, 392], vein: [430, 392] };
  const ZN = [[20, 20, 480, 84], [20, 104, 480, 126], [20, 230, 480, 90]];
  const WHY = ["這條流得最快，再<b>分支</b>出去", "這裡最細，血球<b>一顆一顆</b>過", "細管子的血在這裡<b>匯合</b>"];
  const put = (s, k, z) => { const ok = NM[z][0] === k; if (ok) { s.nm[k] = true; s.tip = `<b>對了！</b>${WHY[z].replace(/<\/?b>/g, "")}`; } else s.tip = WHY[z]; };
  const CAPX = [130, 215, 300, 385];
  const vessels = (t, k) => {
    let g = D.path("M 0 66 L 520 66", "#f08a7a", 50) + D.path("M 0 270 L 520 270", "#b06a9a", 56) + CAPX.map((x) => D.path(`M ${x} 66 Q ${x + 16} 168 ${x} 270`, "#e0a0a0", 19)).join("");
    const cell = (x, y, c) => `<ellipse cx="${D.n1(x)}" cy="${D.n1(y)}" rx="10" ry="7" fill="${c}" stroke="#7a1010" stroke-width="2"/>`;
    for (let i = 0; i < 15; i += 1) g += cell(((D.rnd(i, 1) * 520 + t * 170) % 560) - 20, 52 + D.rnd(i, 2) * 28, "#e23b3b");
    for (let i = 0; i < 13; i += 1) g += cell(540 - ((D.rnd(i, 3) * 520 + t * 90) % 560), 254 + D.rnd(i, 4) * 32, "#a8325a");
    CAPX.forEach((x, c) => { for (let i = 0; i < 4; i += 1) { const p = (t * 0.16 + i / 4 + c * 0.07) % 1; g += `<ellipse cx="${D.n1(x + 32 * p * (1 - p))}" cy="${D.n1(92 + p * 152)}" rx="7" ry="9" fill="#d23a4a" stroke="#7a1010" stroke-width="2"/>`; } });
    return k ? g : g + A.text(470, 76, "→", { size: 38, fill: "#fff" }) + A.text(50, 282, "←", { size: 38, fill: "#fff" });
  };
  const fish = (x, y, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)"><path d="M 96 0 L 168 -50 Q 152 0 168 50 Z" fill="#ffc48a" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/><path d="M -150 0 Q -90 -62 10 -46 Q 70 -34 106 0 Q 70 34 10 46 Q -90 62 -150 0 Z" fill="#ff9d4d" stroke="${C.ink}" stroke-width="5"/><circle cx="-108" cy="-12" r="9" fill="${C.ink}"/><path d="M -76 -40 Q -60 0 -76 40" fill="none" stroke="${C.ink}" stroke-width="4"/><path transform="translate(-48 6) scale(.8)" d="M 0 26 C -44 -4 -30 -34 -12 -28 Q -2 -26 0 -14 Q 2 -26 12 -28 C 30 -34 44 -4 0 26 Z" fill="#f0452f" stroke="${C.ink}" stroke-width="4"/></g>`;

  define({
    show: true,
    id: "g7-1-exp-4-3-b",
    code: "CH4 · 4-3B",
    title: "探究活動｜血液如何流動？",
    subtitle: "對應講義 P.110｜在小魚的尾鰭上，找出三種血管",
    state: () => ({ nm: {}, sel: "art", tip: "", head: "left", ok: false }),
    steps: [
      {
        name: "認血管",
        ask: "血球排隊一顆顆過，是哪種血管？",
        guess: { opts: ["小動脈", "微血管", "小靜脈"], right: 1, why: "微血管最細、流得最慢，血液在這裡和細胞交換物質。" },
        say: (s) => (NM.every(([k]) => s.nm[k]) ? "順序：小動脈、<b>微血管</b>、小靜脈" : s.tip || "看血流方向，把<b>名牌</b>拖上去"),
        svg: (s) => {
          let g = A.defs + `<clipPath id="fin"><rect x="8" y="8" width="504" height="320" rx="20"/></clipPath><g clip-path="url(#fin)">${D.rect(8, 8, 504, 320, "#fbe9d2")}${vessels(s.t)}</g>` + D.rect(8, 8, 504, 320, "none", { r: 20, s: C.ink, sw: 6 });
          if (s.nm.art) g += A.tag(260, 66, "小動脈", "teal", { size: 28 });
          if (s.nm.cap) g += A.tag(260, 170, "微血管", "teal", { size: 28 });
          if (s.nm.vein) g += A.tag(260, 270, "小靜脈", "teal", { size: 28 });
          NM.forEach(([k, n]) => { if (!s.nm[k]) g += A.item(s, k, HM[k], [128, 48], (x, y) => D.rect(x - 64, y - 24, 128, 48, C.paper, { r: 12, s: C.ink, sw: 3 }) + A.text(x, y + 10, n, { size: 29, fill: C.ink })); });
          return g;
        },
        anim: () => true,
        hand: (s) => (s.nm.art ? [600, 600, 0, 0] : [94, 406, 100, -320]),
        drags: Object.fromEntries(NM.map(([k]) => [k, Object.assign(A.drop(k, HM[k], ZN, (s, z) => put(s, k, z)), {})])),
        tasks: (s) => [[`認出三種血管（${Object.keys(s.nm).length}/3）`, NM.every(([k]) => s.nm[k])]],
        panel: (s) => H.desc("先選名字，再選它是哪一條血管。") + `<div class="kit-three">${NM.map(([k, n]) => H.btn(n, "sel", k, { active: s.sel === k, disabled: Boolean(s.nm[k]) })).join("")}</div><div class="kit-three">${["上面", "中間", "下面"].map((n, i) => H.btn(n, "place", i)).join("")}</div>`,
      },
      {
        name: "找魚頭",
        ask: "鏡頭裡的左右，和真的一樣嗎？",
        guess: { opts: ["一樣", "左右相反"], right: 1, why: "複式顯微鏡看到的影像，上下和左右都相反。" },
        say: (s) => (s.ok ? "<b>對了！</b>心臟在右邊，血往左流到尾鰭" : s.tip || "鏡頭裡血往右，<b>真的往左</b>。點魚轉方向"),
        svg: (s) => {
          let g = A.defs + `<clipPath id="eyep"><circle cx="132" cy="118" r="102"/></clipPath><g clip-path="url(#eyep)">${D.rect(20, 10, 224, 220, "#fbe9d2")}<g transform="translate(20 46) scale(.46)">${vessels(s.t, true)}</g></g>` + D.circle(132, 118, 102, "none", { s: C.ink, sw: 9 }) + D.circle(132, 118, 107, "none", { s: "#8aa3b0", sw: 3 });
          g += A.text(376, 52, "鏡頭裡", { size: 26, fill: C.soft }) + A.text(376, 98, "動脈往右 →", { size: 28 }) + A.text(376, 160, "真的魚身上", { size: 26, fill: C.soft }) + A.text(376, 206, "動脈往左 ←", { size: 28, fill: C.orange });
          g += D.rect(12, 252, 496, 172, "rgba(143,220,255,.18)", { r: 24, s: s.ok ? C.teal : "#8fdcff", sw: 5 }) + `<g data-act="flip">${A.hit(20, 256, 480, 164)}${fish(260, 338, s.head === "right")}</g>`;
          const d = s.head === "right" ? 1 : -1;
          return g + A.text(260 + d * 214, 408, "頭", { size: 28 }) + A.text(260 - d * 214, 408, "尾", { size: 28 });
        },
        anim: () => true,
        hand: () => [300, 366, 0, -12],
        tasks: (s) => [["魚頭轉到對的一邊", s.ok]],
        panel: (s) => H.row(H.btn("頭在左邊", "head", "left", { active: s.head === "left" }), H.btn("頭在右邊", "head", "right", { active: s.head === "right" })),
      },
    ],
    onStep(s) { s.tip = ""; },
    acts: {
      sel(s, k) { s.sel = k; },
      place(s, z) { put(s, s.sel, z); const n = NM.find(([k]) => !s.nm[k]); if (s.nm[s.sel] && n) s.sel = n[0]; },
      flip(s) { s.head = s.head === "right" ? "left" : "right"; s.ok = s.head === "right"; s.tip = "動脈從<b>心臟</b>流向尾鰭，再想想"; },
      head(s, v) { s.head = v; s.ok = v === "right"; s.tip = "動脈從<b>心臟</b>流向尾鰭，再想想"; },
    },
    quiz: [
      { q: "血液流過血管的順序是？", opts: ["小靜脈、微血管、小動脈", "小動脈、微血管、小靜脈"], a: 1, why: "血從小動脈分出去，經過微血管，再匯合到小靜脈。", hint: "回步驟 1，看箭頭怎麼走。", at: 0 },
      { q: "哪一種血管流得最慢，是交換物質的地方？", opts: ["小動脈", "微血管", "小靜脈"], a: 1, why: "流得慢又很薄，才來得及交換。", hint: "哪裡的血球要排隊？" },
      { q: "鏡頭裡小動脈往右流，魚頭其實在哪一邊？", opts: ["左邊", "右邊"], a: 1, why: "影像相反，真的血是往左流，所以心臟和頭在右邊。", hint: "先把左右反過來，再想血從哪裡來。", at: 1 },
    ],
    win: "只看尾鰭的血流，你就知道魚頭在哪裡了。",
  });
})(window);
