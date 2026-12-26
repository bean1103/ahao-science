/**
 * exp-6-1-a.js｜6-1 探究實作：動植物的呼吸作用氣體檢測（講義 P.178–180）｜看圖動手版
 * 對石灰水吹氣 → 三支針筒壓氣搖一搖 → 氯化亞鈷試紙測水氣
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const SY = [["對照組", "空針筒", "#9bc0d6", 0], ["萌芽綠豆", "會呼吸", C.teal, 1], ["乾燥綠豆", "睡著了", C.orange, 0]];
  const SX = [92, 260, 428];
  const DRY = [430, 110];
  const n = (s) => Object.keys(s.push).length;
  const milky = (k) => `rgba(${Math.round(150 + 95 * k)},${Math.round(212 + 33 * k)},${Math.round(236 + 12 * k)},${D.n1(0.45 + 0.5 * k)})`;
  const dryer = (x, y) => D.path(`M ${D.n1(x - 58)} ${D.n1(y - 32)} L ${D.n1(x + 24)} ${D.n1(y - 40)} Q ${D.n1(x + 62)} ${D.n1(y - 8)} ${D.n1(x + 24)} ${D.n1(y + 20)} L ${D.n1(x - 58)} ${D.n1(y + 14)} Z`, C.ink, 4, { fill: "#8f7bd8" }) + D.rect(x + 2, y + 12, 28, 60, "#6f5bb8", { r: 9, s: C.ink, sw: 4 });
  const press = (s, i) => { if (s.push[i] === undefined) s.push[i] = 0; };

  define({
    show: true,
    id: "g7-1-exp-6-1-a",
    code: "CH6 · 6-1A",
    title: "探究實作｜呼吸作用的氣體檢測",
    subtitle: "對應講義 P.178–180｜呼出來的氣體裡有什麼？",
    state: () => ({ on: false, blow: 0, push: {}, dry: 0, wet: 0, act: "" }),
    watch: ["blow", "press", "dry", "wet"],
    steps: [
      {
        name: "吹石灰水",
        ask: "對澄清石灰水吹氣，會怎樣？",
        guess: { opts: ["變藍色", "變白色混濁", "沒有變化"], right: 1, why: "呼出的二氧化碳碰到石灰水，會產生白色的碳酸鈣。" },
        say: (s) => (s.blow >= 1 ? "變<b>白色混濁</b>，呼氣裡有二氧化碳" : s.on ? "慢慢吹……" : "點<b>嘴巴</b>，用吸管慢慢吹氣"),
        svg: (s) => {
          let g = A.defs + A.table(410) + A.water(236, 210, 236, 406, milky(s.blow)) + (s.on ? A.bubbles(300, 60, 246, 380, s.t, 14) : "");
          g += D.path("M 138 116 L 230 116 L 330 376", "#fff", 15) + D.path("M 138 116 L 230 116 L 330 376", "#ff8f78", 9) + A.glass(236, 210, 180, 406) + D.line(230, 178, 452, 178, "rgba(214,243,255,.7)", 7);
          g += `<g data-act="blow">${A.hit(0, 10, 200, 210)}${D.circle(66, 108, 82, "#f6c9a0", { s: C.ink, sw: 5 })}${D.circle(88, 82, 9, C.ink)}${s.on ? D.circle(100, 122, 19, "#f0a27c") : ""}${D.path("M 122 106 Q 150 102 150 116 Q 150 130 122 128 Z", C.ink, 4, { fill: "#e8614f" })}</g>`;
          return g + A.text(s.blow >= 1 ? 341 : 388, 330, s.blow >= 1 ? "白色混濁" : "石灰水", { size: 30, fill: s.blow > 0.5 ? C.ink : "#fff" });
        },
        anim: (s) => s.on,
        hand: () => [120, 150, 0, -12],
        tasks: (s) => [["吹到石灰水變色", s.blow >= 1]],
        panel: (s) => H.btn(s.on ? "吹氣中…" : "吹氣", "blow", null, { kind: s.blow ? "" : "orange", disabled: s.on || s.blow >= 1 }),
      },
      {
        name: "綠豆呼吸",
        ask: "哪一支會讓石灰水變混濁？",
        guess: { opts: ["萌芽的綠豆", "乾燥的綠豆", "兩支都會"], right: 0, why: "萌芽的綠豆呼吸很旺盛，放出很多二氧化碳。" },
        say: (s) => (SY.every((_, i) => s.push[i] >= 1) ? "只有<b>萌芽綠豆</b>讓石灰水變混濁" : n(s) ? "再點<b>其他針筒</b>，壓氣搖一搖" : "放 2 小時了。點<b>針筒</b>壓氣，搖 20 下"),
        svg: (s) => {
          let g = A.defs + A.table(388);
          SY.forEach(([name, tag, col, cl], i) => {
            const x = SX[i];
            const v = s.push[i];
            const p = v === undefined ? 0 : Math.min(1, v * 2.5);
            const sh = v !== undefined && v < 1 && v > 0.4 ? Math.sin(s.t * 38) * 6 : 0;
            const top = 40 + p * 46;
            g += `<g data-act="press" data-v="${i}" transform="translate(${D.n1(sh)} 0)">${A.hit(x - 78, 20, 156, 370)}` + D.rect(x - 34, top - 14, 68, 13, col, { r: 6, s: C.ink, sw: 3 }) + D.rect(x - 7, top, 14, 60, "#c9d5dc", { s: C.ink, sw: 3 }) + D.rect(x - 32, top + 58, 64, 14, "#33424d", { r: 4 });
            if (i) for (let k = 0; k < 6; k += 1) { const [bx, by] = [x - 20 + (k % 3) * 20, 196 - Math.floor(k / 3) * 17]; g += `<ellipse cx="${bx}" cy="${by}" rx="10" ry="8" fill="${i === 1 ? "#7ccf62" : "#5f8f3c"}" stroke="${C.ink}" stroke-width="2"/>` + (i === 1 ? D.path(`M ${bx + 6} ${by - 5} q 9 -7 6 -16`, "#fff", 4) : ""); }
            g += D.path(`M ${x - 36} 88 L ${x - 36} 208 L ${x - 8} 222 L ${x - 8} 258 L ${x + 8} 258 L ${x + 8} 222 L ${x + 36} 208 L ${x + 36} 88`, "#fff", 4.5, { fill: "rgba(255,255,255,.08)" });
            g += A.water(x - 46, 92, 300, 384, milky(cl ? Math.max(0, Math.min(1, ((v || 0) - 0.4) / 0.6)) : 0)) + A.glass(x - 46, 92, 256, 384);
            if (v >= 1) g += A.text(x, 352, cl ? "混濁" : "澄清", { size: 29, fill: cl ? C.ink : "#fff" });
            g += `</g>` + A.text(x, 430, name, { size: 27, fill: col });
          });
          return g;
        },
        anim: (s) => SY.some((_, i) => s.push[i] !== undefined && s.push[i] < 1),
        hand: () => [264, 70, 0, 26],
        tasks: (s) => [[`三支都壓氣搖一搖（${SY.filter((_, i) => s.push[i] >= 1).length}/3）`, SY.every((_, i) => s.push[i] >= 1)]],
        panel: (s) => `<div class="kit-three">${SY.map((q, i) => H.btn(q[0], "press", i, { disabled: s.push[i] !== undefined })).join("")}</div>`,
      },
      {
        name: "測水氣",
        ask: "藍色試紙碰到水，會變什麼顏色？",
        guess: { opts: ["粉紅色", "黑色", "還是藍色"], right: 0, why: "氯化亞鈷試紙乾的時候是藍色，碰到水變粉紅色。" },
        say: (s) => (s.wet >= 1 ? "變<b>粉紅色</b>，呼氣裡有水" : s.act ? (s.act === "dry" ? "吹乾中，變成<b>藍色</b>……" : "呼氣中……") : s.dry >= 1 ? "點<b>嘴巴</b>，對著試紙呼氣" : "把<b>吹風機</b>拖過去，先吹乾試紙"),
        svg: (s) => {
          const k = s.dry >= 1 ? 1 - s.wet : s.dry;
          const c = `rgb(${[[245, 52], [152, 143], [179, 235]].map(([a, b]) => Math.round(a + (b - a) * k)).join(",")})`;
          let g = A.defs + A.table(410) + D.rect(128, 180, 180, 224, "rgba(214,243,255,.12)", { r: 26, s: C.line, sw: 5 }) + D.rect(172, 130, 92, 54, "rgba(214,243,255,.12)", { s: C.line, sw: 5 }) + D.rect(184, 216, 68, 160, c, { r: 6, s: C.ink, sw: 4 }) + A.text(218, 306, k > 0.5 ? "藍" : "粉紅", { size: 30, fill: k > 0.5 ? "#fff" : C.ink });
          if (s.act === "dry") g += dryer(310, 88) + [0, 1, 2].map((i) => D.path(`M ${240 - i * 8} ${72 + i * 18} q -14 8 -24 ${26 - i * 4}`, "#ffb070", 5)).join("");
          else if (s.dry < 1) g += A.item(s, "dry", DRY, [134, 126], dryer) + A.text(430, 214, "吹風機", { size: 27 });
          if (s.dry >= 1) g += `<g data-act="wet">${A.hit(300, 10, 210, 200)}${D.circle(420, 96, 76, "#f6c9a0", { s: C.ink, sw: 5 })}${D.circle(398, 74, 9, C.ink)}${s.act === "wet" ? D.circle(388, 112, 17, "#f0a27c") : ""}${D.path("M 356 96 Q 334 94 334 106 Q 334 118 358 118 Z", C.ink, 4, { fill: "#e8614f" })}</g>` + (s.act === "wet" ? [0, 1, 2].map((i) => D.path(`M ${318 - i * 20} ${108 + i * 12} q -12 2 -20 14`, "#bdeaff", 6)).join("") : "");
          return g + A.text(66, 250, "氯化亞鈷", { size: 24, fill: C.soft }) + A.text(66, 284, "試紙", { size: 24, fill: C.soft });
        },
        anim: (s) => Boolean(s.act),
        hand: (s) => (s.dry >= 1 ? [364, 140, 0, -10] : [436, 130, -200, -10]),
        drags: { dry: A.drop("dry", DRY, [60, 20, 300, 300], (s) => { s.act = "dry"; }) },
        tasks: (s) => [["吹乾試紙", s.dry >= 1], ["對試紙呼氣", s.wet >= 1]],
        panel: (s) => H.row(H.btn("用吹風機吹乾", "dry", null, { kind: s.dry < 1 ? "orange" : "", disabled: s.dry >= 1 || Boolean(s.act) }), H.btn("對試紙呼氣", "wet", null, { kind: s.dry >= 1 && s.wet < 1 ? "orange" : "", disabled: s.dry < 1 || s.wet >= 1 || Boolean(s.act) })),
      },
    ],
    onStep(s) { s.act = ""; },
    tick(s, dt) {
      if (s.on) { s.blow = Math.min(1, s.blow + dt / 2.5); if (s.blow >= 1) { s.on = false; return true; } }
      let end = false;
      SY.forEach((_, i) => { if (s.push[i] !== undefined && s.push[i] < 1) { s.push[i] = Math.min(1, s.push[i] + dt / 1.8); if (s.push[i] >= 1) end = true; } });
      if (s.act) { s[s.act] = Math.min(1, s[s.act] + dt / 1.8); if (s[s.act] >= 1) { s.act = ""; end = true; } }
      return end;
    },
    acts: { blow(s) { if (s.blow < 1) s.on = true; }, press, dry(s) { if (s.dry < 1) s.act = "dry"; }, wet(s) { if (s.dry >= 1 && s.wet < 1) s.act = "wet"; } },
    quiz: [
      { q: "石灰水變混濁，表示呼出的氣體有什麼？", opts: ["二氧化碳", "氧氣"], a: 0, why: "只有二氧化碳會讓澄清石灰水變混濁。", hint: "回步驟 1 看看原因。", at: 0 },
      { q: "針筒實驗告訴我們什麼？", opts: ["萌芽的綠豆會放出二氧化碳", "乾燥的綠豆放出更多二氧化碳"], a: 0, why: "植物也會呼吸，萌芽時特別旺盛。", hint: "哪一支變混濁了？", at: 1 },
      { q: "試紙由藍變粉紅，表示呼出的氣體有什麼？", opts: ["水", "氮氣"], a: 0, why: "氯化亞鈷試紙是用來檢驗水的。", hint: "對著鏡子呼氣，會看到什麼？", at: 2 },
    ],
    win: "冬天呼氣有白霧，就是你呼出的水。",
  });
})(window);
