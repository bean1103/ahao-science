/**
 * exp-4-1-a.js｜4-1 探究實作：神奇的電荷（講義 P.106）｜看圖動手版
 * 用布摩擦 L 夾 → 拿 L 夾靠近紙屑和頭髮
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const CLOTH = [120, 330];
  const FOLD = [260, 74];
  const folder = (x, y, n) => D.path(`M ${D.n1(x - 120)} ${D.n1(y - 42)} L ${D.n1(x + 120)} ${D.n1(y - 42)} L ${D.n1(x + 120)} ${D.n1(y + 42)} L ${D.n1(x - 120)} ${D.n1(y + 42)} Z`, C.ink, 4, { fill: "#7fc4ee" }) + D.rect(x - 112, y - 34, 224, 60, "rgba(255,255,255,.35)", { r: 4 }) + Array.from({ length: n }, (_, i) => A.text(x - 90 + (i % 5) * 45, y + (i > 4 ? 32 : 2), "−", { size: 34, fill: "#17324d" })).join("");
  const near = (s, zx) => { if (!s.mv || !s.mv.go || !s.neg) return 0; const d = Math.hypot(s.mv.x - zx, (s.mv.y - 250) * 1.2); return Math.max(0, Math.min(1, (190 - d) / 110)); };

  define({
    show: true,
    id: "g9-1-exp-4-1-a",
    code: "CH4 · 4-1A",
    title: "探究實作｜神奇的電荷",
    subtitle: "對應講義 P.106｜摩擦過的 L 夾，為什麼會吸東西？",
    state: () => ({ rub: 0, neg: false, pap: false, hair: false }),
    steps: [
      {
        name: "用布摩擦",
        ask: "摩擦以後，什麼跑到 L 夾上？",
        guess: { opts: ["電子", "質子", "灰塵"], right: 0, why: "只有電子會跑來跑去。L 夾得到電子，就帶負電。" },
        say: (s) => (s.neg ? "L 夾多了電子，<b>帶負電</b>" : s.rub ? "繼續<b>來回摩擦</b>……" : "按住<b>布</b>，在 L 夾上來回擦"),
        svg: (s) => {
          const [x, y] = s.cl || CLOTH;
          let g = A.defs + A.table(384) + `<g transform="translate(260 180) scale(1.55) translate(-260 -180)">${folder(260, 180, Math.min(10, Math.floor(s.rub * 10)))}</g>` + A.text(260, 90, "L 夾", { size: 29 });
          g += `<g data-drag="cloth">${A.hit(x - 70, y - 50, 140, 100)}${D.path(`M ${D.n1(x - 58)} ${D.n1(y - 26)} Q ${D.n1(x - 20)} ${D.n1(y - 44)} ${D.n1(x + 14)} ${D.n1(y - 30)} Q ${D.n1(x + 54)} ${D.n1(y - 34)} ${D.n1(x + 58)} ${D.n1(y + 8)} Q ${D.n1(x + 30)} ${D.n1(y + 36)} ${D.n1(x - 10)} ${D.n1(y + 28)} Q ${D.n1(x - 60)} ${D.n1(y + 34)} ${D.n1(x - 58)} ${D.n1(y - 26)} Z`, C.ink, 4, { fill: C.orange })}${A.text(x, y + 8, "布", { size: 30, fill: C.ink })}</g>`;
          return g + (s.neg ? A.tag(370, 340, "帶負電", "teal", { size: 29 }) : "");
        },
        hand: (s) => (s.rub ? [600, 600, 0, 0] : [130, 350, 200, -130]),
        drags: { cloth: { start(s, x, y) { const c = s.cl || CLOTH; s.off = [c[0] - x, c[1] - y]; s.lx = x; }, move(s, x, y) { s.cl = [Math.max(60, Math.min(460, x + s.off[0])), Math.max(50, Math.min(390, y + s.off[1]))]; if (s.cl[1] < 262 && s.cl[1] > 90) { s.rub = Math.min(1, s.rub + Math.abs(x - s.lx) / 900); if (s.rub >= 1) s.neg = true; } s.lx = x; }, end(s) { if (s.neg) s.cl = null; } } },
        tasks: (s) => [["摩擦到帶負電", s.neg]],
        panel: (s) => H.btn("來回摩擦", "rubit", null, { kind: s.neg ? "" : "orange", disabled: s.neg }),
      },
      {
        name: "靠近看看",
        ask: "L 夾靠近紙屑，紙屑會怎樣？",
        guess: { opts: ["跳起來黏上去", "被吹走", "沒有反應"], right: 0, why: "紙屑靠近 L 夾的那一面出現正電，正負相吸，就被吸起來。" },
        say: (s) => (!s.neg ? "L 夾還沒帶電，<b>先回去摩擦</b>" : s.pap && s.hair ? "正電和負電<b>互相吸引</b>" : s.pap ? "再把 <b>L 夾</b>拖到頭髮上面" : "把 <b>L 夾</b>拖到紙屑上面"),
        svg: (s) => {
          const [pa, ha] = [near(s, 130), near(s, 386)];
          const fy = s.mv ? s.mv.y + 42 : 0;
          let g = A.defs + A.table(410);
          for (let i = 0; i < 9; i += 1) { const x = 54 + i * 18; const up = Math.max(0, 392 - (i % 3) * 7 - (fy + 12)); g += `<g transform="translate(${x} ${D.n1(392 - (i % 3) * 7 - up * pa * (0.7 + D.rnd(i, 2) * 0.3))}) rotate(${i * 37 + pa * 90})">${D.rect(-10, -6, 20, 12, "#fff", { r: 2, s: "#8aa3b0", sw: 1.5 })}</g>`; }
          g += D.circle(386, 372, 50, "#f6c9a0", { s: C.ink, sw: 4 }) + D.circle(370, 380, 5, C.ink) + D.circle(402, 380, 5, C.ink);
          for (let i = -5; i <= 5; i += 1) { const bx = 386 + i * 9; const by = 330 + Math.abs(i) * 3.4; g += D.path(`M ${bx} ${by} Q ${D.n1(bx + i * 7 * (1 - ha))} ${D.n1(by - 8 - 40 * ha)} ${D.n1(386 + i * (15 - ha * 2))} ${D.n1(by + 44 * (1 - ha) - 74 * ha)}`, "#33424d", 5); }
          g += A.text(130, 350, pa ? "" : "紙屑", { size: 26, fill: C.soft }) + A.text(386, 270, ha ? "" : "長頭髮", { size: 26, fill: C.soft });
          return g + A.item(s, "fold", FOLD, [250, 96], (x, y) => folder(x, y, s.neg ? 10 : 0), !s.neg) + (s.pap ? A.tag(130, 210, "✓ 吸起來", "teal", { size: 25 }) : "") + (s.hair ? A.tag(386, 164, "✓ 飄起來", "teal", { size: 25 }) : "");
        },
        hand: (s) => (s.pap || s.hair ? [600, 600, 0, 0] : [270, 100, -130, 150]),
        drags: { fold: (() => { const d = A.drop("fold", FOLD, [0, 0, 0, 0], () => {}); return { start: d.start, move(s, x, y) { d.move(s, x, y); s.mv.y = Math.min(s.mv.y, s.mv.x > 250 ? 236 : 300); if (near(s, 130) > 0.6) s.pap = true; if (near(s, 386) > 0.6) s.hair = true; }, end(s) { s.mv = null; } }; })() },
        tasks: (s) => [["靠近紙屑", s.pap], ["靠近長頭髮", s.hair]],
        panel: (s) => (s.neg ? H.row(H.btn("靠近紙屑", "to", "pap", { active: s.pap }), H.btn("靠近頭髮", "to", "hair", { active: s.hair })) : H.btn("先摩擦 L 夾", "rubit", null, { kind: "orange" })),
      },
    ],
    acts: { rubit(s) { s.rub = 1; s.neg = true; s.cl = null; }, to(s, k) { if (s.neg) s[k] = true; } },
    quiz: [
      { q: "摩擦起電的時候，是什麼在移動？", opts: ["質子", "電子"], a: 1, why: "質子在原子核裡，跑不出來。", hint: "回步驟 1，L 夾上多了什麼符號？", at: 0 },
      { q: "紙屑沒有帶電，為什麼會被吸起來？", opts: ["靠近的那一面出現相反的電", "L 夾有磁鐵"], a: 0, why: "這叫靜電感應，相反的電會互相吸引。", hint: "正電和負電會互相吸還是推？", at: 1 },
      { q: "L 夾沒有摩擦過，靠近紙屑會怎樣？", opts: ["一樣會吸起來", "沒有反應"], a: 1, why: "正電和負電一樣多，就不會吸東西。", hint: "沒摩擦的 L 夾有多出來的電子嗎？" },
    ],
    win: "冬天脫毛衣會啪啪響，也是摩擦起電。",
  });
})(window);
