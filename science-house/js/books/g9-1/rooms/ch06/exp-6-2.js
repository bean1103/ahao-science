/**
 * exp-6-2.js｜6-2 探究實作：褶皺與斷層（紙黏土模擬岩層受力，講義 P.179–180）｜看圖動手版
 * 推擠軟黏土變成褶皺 → 把硬黏土拉、擠、錯開，看三種斷層
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const LAY = ["#f0c98c", "#d9825b", "#8fb7a5", "#6d7f94"];
  const fold = (p) => {
    const w = 210 - p * 56;
    const a = p * 36;
    const y = (x, i) => 144 + i * 40 - Math.cos((x / w) * Math.PI * 1.5) * a * 1 + (p * 2);
    const pts = Array.from({ length: 41 }, (_, j) => -w + (j * w) / 20);
    const row = (i, rev) => (rev ? pts.slice().reverse() : pts).map((x) => `${D.n1(260 + x)} ${D.n1(y(x, i))}`).join(" L ");
    return LAY.map((c, i) => `<path d="M ${row(i)} L ${row(i + 1, true)} Z" fill="${c}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>`).join("");
  };
  const wall = (x, d) => D.rect(x - 22, 96, 44, 240, "#c98a4d", { r: 8, s: C.ink, sw: 4 }) + D.arrow(x - d * 8, 216, x + d * 14, 216, "#fff", 8);
  /* 斷層面從左上往右下斜，右邊那塊壓在斷層面上面，所以右邊是上盤 */
  const FX = (y) => 214 + (y - 130) * 0.45;
  const DY = { nor: 46, rev: -46 };
  const NM = { nor: "正斷層", rev: "逆斷層", str: "平移斷層" };
  const blocks = (k, p) => {
    const dy = (DY[k] || 0) * p;
    const row = (i, right) => { const [a, b] = [130 + i * 42, 172 + i * 42]; return right ? `M ${D.n1(FX(a))} ${a} L 436 ${a} L 436 ${b} L ${D.n1(FX(b))} ${b} Z` : `M 84 ${a} L ${D.n1(FX(a))} ${a} L ${D.n1(FX(b))} ${b} L 84 ${b} Z`; };
    const one = (right) => LAY.map((c, i) => `<path d="${row(i, right)}" fill="${c}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>`).join("");
    return `<g>${one(false)}</g><g transform="translate(${D.n1(dy * 0.45)} ${D.n1(dy)})">${one(true)}</g>` + A.text(146, 202, "下盤", { size: 28, fill: C.ink }) + `<g transform="translate(${D.n1(dy * 0.45)} ${D.n1(dy)})">${A.text(376, 202, "上盤", { size: 28, fill: C.ink })}</g>`;
  };
  const slip = (p) => {
    const half = (d) => `<g transform="translate(0 ${D.n1(d * p * 30)})">${D.rect(d < 0 ? 100 : 260, 92, 160, 200, "#8dbb7a", { r: 0, s: C.ink, sw: 4 })}${D.rect(d < 0 ? 102 : 262, 172, 156, 36, "#5a646c", { r: 0 })}${[0, 1, 2].map((i) => D.rect((d < 0 ? 112 : 272) + i * 52, 187, 30, 6, "#fff", { r: 0 })).join("")}</g>`;
    return half(-1) + half(1) + A.text(260, 355, "從天上往下看，路斷成兩截", { size: 25, fill: C.soft });
  };
  const SAY = { nor: "往兩邊拉，<b>上盤往下滑</b>：正斷層", rev: "往中間擠，<b>上盤往上衝</b>：逆斷層", str: "前後錯開，高度沒變：<b>平移斷層</b>" };

  define({
    show: true,
    id: "g9-1-exp-6-2",
    code: "CH6 · 6-2",
    title: "探究實作｜褶皺與斷層",
    subtitle: "對應講義 P.179–180｜軟的會彎，硬的會斷",
    state: () => ({ sq: 0, k: "", p: 0, on: false, seen: {} }),
    watch: ["squeeze", "force"],
    steps: [
      {
        name: "擠軟黏土",
        ask: "軟的岩層被擠，會怎樣？",
        guess: { opts: ["彎起來", "斷成兩塊", "沒有變化"], right: 0, why: "地底深處又熱、壓力又大，岩層像軟黏土，會彎曲變成褶皺。" },
        say: (s) => (s.sq >= 1 ? "凸起來是<b>背斜</b>，凹下去是<b>向斜</b>" : s.sq ? "再往中間<b>推</b>" : "按住<b>木板</b>，往中間推"),
        svg: (s) => {
          const x = 210 - s.sq * 56 + 24;
          let g = A.defs + A.table(338) + fold(s.sq);
          g += [1, -1].map((d) => { const bx = 260 + d * x; return `<g data-drag="${d > 0 ? "wr" : "wl"}">${A.hit(bx - 36, 86, 72, 260)}${wall(bx, -d)}</g>`; }).join("");
          if (s.sq >= 1) g += A.tag(260, 62, "背斜", "orange", { size: 30 }) + A.tag(157, 386, "向斜", "teal", { size: 30 }) + A.tag(363, 386, "向斜", "teal", { size: 30 });
          else if (!s.sq) g += A.text(260, 76, "軟軟的岩層", { size: 28, fill: C.soft });
          return g;
        },
        hand: (s) => (s.sq ? [600, 600, 0, 0] : [494, 250, -70, 0]),
        drags: {
          wr: { start(s, x) { s.g0 = x + s.sq * 56; }, move(s, x) { s.sq = Math.max(0, Math.min(1, (s.g0 - x) / 56)); } },
          wl: { start(s, x) { s.g0 = x - s.sq * 56; }, move(s, x) { s.sq = Math.max(0, Math.min(1, (x - s.g0) / 56)); } },
        },
        tasks: (s) => [["擠到岩層彎起來", s.sq >= 1]],
        panel: (s) => H.row(H.btn("往中間擠", "squeeze", null, { kind: s.sq < 1 ? "orange" : "", disabled: s.sq >= 1 }), H.btn("重來", "flat", null, { disabled: !s.sq })),
      },
      {
        name: "硬黏土斷掉",
        ask: "硬的岩層被擠，哪塊會往上？",
        guess: { opts: ["上盤", "下盤", "都不動"], right: 0, why: "被擠的時候，壓在斷層面上的上盤會往上衝，叫逆斷層。" },
        say: (s) => (s.on ? "看岩層往哪裡動……" : s.k ? SAY[s.k] : "點下面，用<b>三種方法</b>出力"),
        svg: (s) => {
          const e = s.p * s.p * (3 - 2 * s.p);
          let g = A.defs;
          if (s.k === "str") g += slip(e) + D.arrow(64, 226, 64, 150, C.orange, 12) + D.arrow(456, 150, 456, 226, C.orange, 12);
          else {
            g += blocks(s.k, e);
            if (s.k === "nor") g += D.arrow(66, 216, 22, 216, C.orange, 12) + D.arrow(466, 216, 508, 216, C.orange, 12);
            if (s.k === "rev") g += D.arrow(22, 216, 68, 216, C.orange, 12) + D.arrow(508, 216, 452, 216, C.orange, 12);
          }
          if (s.k && s.p >= 1) g += A.tag(260, 40, NM[s.k], "teal", { size: 32 });
          else if (!s.k) g += A.text(260, 76, "乾掉、變硬的岩層", { size: 28, fill: C.soft });
          return g + P.chips("force", [["nor", "往外拉"], ["rev", "往內擠"], ["str", "前後錯開"]], s.k, s.seen, 366, { size: 30, h: 66 });
        },
        anim: (s) => s.on,
        hand: (s) => (s.k ? [600, 600, 0, 0] : [268, 410, 0, -10]),
        tasks: (s) => [[`三種方法都試（${Object.keys(s.seen).length}/3）`, Object.keys(s.seen).length === 3]],
        panel: (s) => `<div class="kit-three">${[["nor", "往外拉"], ["rev", "往內擠"], ["str", "前後錯開"]].map(([k, n]) => H.btn(`${s.seen[k] ? "✓ " : ""}${n}`, "force", k, { active: s.k === k })).join("")}</div>`,
      },
    ],
    onStep(s) { s.on = false; },
    tick(s, dt) { if (s.on) { s.p = Math.min(1, s.p + dt / 1.3); if (s.p >= 1) { s.on = false; s.seen[s.k] = true; return true; } } return false; },
    acts: { squeeze(s) { s.sq = Math.min(1, s.sq + 0.5); }, flat(s) { s.sq = 0; }, force(s, k) { s.k = k; s.p = 0; s.on = true; } },
    quiz: [
      { q: "褶皺比較容易出現在哪裡？", opts: ["又熱、壓力又大的深處", "又冷又硬的淺處"], a: 0, why: "深處的岩層像軟黏土，會彎不會斷。", hint: "軟黏土和硬黏土，哪一種會彎？", at: 0 },
      { q: "上盤往上衝，是哪一種斷層？", opts: ["正斷層", "逆斷層"], a: 1, why: "岩層被擠壓，就形成逆斷層。", hint: "回步驟 2，點「往內擠」。", at: 1 },
      { q: "把岩層往兩邊拉，會變成？", opts: ["正斷層", "逆斷層"], a: 0, why: "拉開以後，上盤往下滑。", hint: "回步驟 2，點「往外拉」。", at: 1 },
    ],
    win: "九二一地震的車籠埔斷層，就是逆斷層。",
  });
})(window);
