/** exp-6-3-b.js｜6-3 液體壓力與連通管原理（講義 P.57–59）｜深度、液體種類、方向、連通管 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const TOP = 106;
  const BOT = 396;
  const PX = 12.4; // 1 公分的高度
  const depth = (s) => Math.max(0, Math.round((s.y - TOP) / PX));
  const read = (s) => Math.round(depth(s) * (s.liq === "salt" ? 1.2 : 1) * 10) / 10;
  const note = (s) => { const d = depth(s); if (s.liq === "water" && d >= 4 && d <= 8) s.rec.lo = true; if (s.liq === "water" && d >= 18) s.rec.hi = true; if (s.liq === "salt" && d >= 18) s.rec.salt = true; };
  const DIR = { down: ["朝下", 0], side: ["朝旁邊", -90], up: ["朝上", 180] };
  /** 探頭：膜的方向 a（0 = 朝下），凹陷 v */
  const probe = (x, y, a, v) => `<g transform="translate(${x} ${D.n1(y)}) rotate(${a})">${D.path("M -32 0 L -32 -30 L 32 -30 L 32 0", C.ink, 4, { fill: "url(#baSteel)" })}${D.path(`M -32 0 Q 0 ${D.n1(-v * 1.15)} 32 0`, C.orange, 7, { fill: "rgba(255,157,77,.35)" })}</g>`;
  const X = [[70, 62], [190, 24], [292, 40], [410, 90]];
  define({
    show: true,
    id: "g8-2-exp-6-3-b",
    code: "CH6 · 6-3B",
    title: "探究實作｜液體壓力與連通管",
    subtitle: "對應講義 P.57–59｜潛得越深，耳朵為什麼越痛？",
    state: () => ({ y: 130, liq: "water", rec: {}, dir: "down", dseen: {}, pour: 0, fill: 0, tilt: 0, tl: false }),
    watch: ["dep", "liq", "dir", "pour"],
    steps: [
      {
        name: "深度和鹽水",
        ask: "探頭放得越深，薄膜會怎樣？",
        guess: { opts: ["凹得越深", "凹得越淺", "都一樣"], right: 0, why: "越深，上面的水越重，水壓越大。同樣深度，密度大的鹽水壓力更大。" },
        say: (s) => (s.rec.hi && s.rec.salt ? "一樣深，<b>鹽水</b>的壓力比水大" : s.rec.hi ? "越深凹得越多！再換<b>鹽水</b>，放到一樣深" : "把<b>探頭</b>往下拖，看橘色薄膜"),
        svg: (s) => {
          let g = A.defs + K.chips("liq", [["water", "清水"], ["salt", "飽和鹽水"]], s.liq, { salt: s.rec.salt, water: s.rec.hi }, 8, { w: 320 }) + A.table(410);
          g += A.water(40, 260, TOP, 402, s.liq === "salt" ? "#6aa6c9" : "") + A.glass(40, 260, 76, 404);
          for (let i = 5; i <= 20; i += 5) g += D.line(40, TOP + i * PX, 62, TOP + i * PX, "#fff", 3) + A.text(84, TOP + i * PX + 8, i, { size: 21 });
          g += D.line(180, 70, 180, s.y - 30, "#b3c4cd", 8) + `<g data-drag="pb">${A.hit(130, s.y - 66, 100, 110)}${probe(180, s.y, 0, read(s))}</g>`;
          return g + A.text(410, 116, "深度", { size: 25, fill: C.soft }) + A.text(410, 160, `${depth(s)} cm`, { size: 40, fill: C.teal }) + A.text(410, 226, "水壓", { size: 25, fill: C.soft }) + A.text(410, 272, read(s), { size: 46, fill: C.orange }) + A.text(410, 306, "gw/cm²", { size: 24 }) + D.rect(396, 326, 28, 0, "none") + D.rect(330, 340, 160, 24, "rgba(255,255,255,.1)", { r: 8 }) + D.rect(330, 340, read(s) * 5.6, 24, C.orange, { r: 8 });
        },
        hand: () => [186, 130, 0, 180],
        drags: { pb: { start(s, x, y) { s.py = s.y - y; }, move(s, x, y) { s.y = Math.max(TOP + 12, Math.min(BOT - 14, y + s.py)); note(s); }, end() {} } },
        sub: (s) => H.table(["", "清水淺", "清水深", "鹽水深"], [["水壓", s.rec.lo ? "小" : "—", s.rec.hi ? "大" : "—", s.rec.salt ? "更大" : "—"]]),
        tasks: (s) => [["清水：約 5 公分", Boolean(s.rec.lo)], ["清水：20 公分左右", Boolean(s.rec.hi)], ["鹽水：20 公分左右", Boolean(s.rec.salt)]],
        panel: (s) => H.row(H.btn("清水", "liq", "water", { active: s.liq === "water" }), H.btn("飽和鹽水", "liq", "salt", { active: s.liq === "salt" })) + H.row(H.btn("放到 5 公分", "dep", 5), H.btn("放到 20 公分", "dep", 20)),
      },
      {
        name: "轉個方向",
        ask: "同樣深度，薄膜朝上，水壓會變小嗎？",
        guess: { opts: ["會變小", "會變大", "不變"], right: 2, why: "同一深度，各個方向的水壓都一樣大，而且都垂直壓在接觸面上。" },
        say: (s) => (Object.keys(s.dseen).length === 3 ? "三個方向<b>凹得一樣多</b>" : "點上面的<b>方向</b>，轉動探頭"),
        svg: (s) => {
          const a = DIR[s.dir][1];
          const r = (a * Math.PI) / 180;
          const vx = -Math.sin(r); const vy = Math.cos(r);
          return A.defs + K.chips("dir", Object.keys(DIR).map((k) => [k, DIR[k][0]]), s.dir, s.dseen, 8) + A.table(410) + A.water(60, 400, 110, 402) + A.glass(60, 400, 84, 404) + D.line(60, 262, 460, 262, "rgba(255,255,255,.4)", 3, 'stroke-dasharray="8 8"') + D.path("M 260 90 L 260 200", "#b3c4cd", 8) + `<g transform="translate(260 262) scale(1.5) translate(-260 -262)">${probe(260, 262, a, 13)}</g>` + [-28, 0, 28].map((o) => D.arrow(260 + vx * 112 + vy * o, 262 + vy * 112 + vx * o, 260 + vx * 42 + vy * o, 262 + vy * 42 + vx * o, C.orange, 7)).join("") + A.tag(410, 230, "13 公分深", null, { size: 23 }) + A.tag(120, 372, "水壓 13", "teal", { size: 26 });
        },
        hand: () => [260, 40, 0, -12],
        tasks: (s) => [[`三個方向都試過（${Object.keys(s.dseen).length}/3）`, Object.keys(s.dseen).length === 3]],
        panel: (s) => `<div class="kit-three">${Object.keys(DIR).map((k) => H.btn(DIR[k][0], "dir", k, { active: s.dir === k })).join("")}</div>`,
      },
      {
        name: "連通管",
        ask: "粗細不同的管子相通，哪一管水面最高？",
        guess: { opts: ["最細的", "最粗的", "一樣高"], right: 2, why: "底部相通的管子，水靜止時水面都在同一個水平面上，和粗細、形狀無關。" },
        say: (s) => (s.pour < 3 ? "點<b>水杯</b>，把水倒進最左邊的管子" : !s.tl ? "每一管<b>一樣高</b>！再左右移動<b>滑桿</b>，把它傾斜" : "傾斜以後，水面還是<b>水平的</b>"),
        svg: (s) => {
          const lv = 330 - s.fill * 60;
          const r = (s.tilt * Math.PI) / 180;
          let g = A.defs + `<clipPath id="ct">${X.map(([x, w], i) => (i === 2 ? `<path d="M ${x - 20} 330 L ${x - 20} 260 Q ${x + 34} 220 ${x - 10} 160 L ${x - 10} 96 L ${x + 30} 96 L ${x + 30} 160 Q ${x + 74} 220 ${x + 20} 260 L ${x + 20} 330 Z"/>` : `<rect x="${x - w / 2}" y="96" width="${w}" height="236"/>`)).join("")}<rect x="39" y="324" width="416" height="34"/></clipPath>`;
          g += `<g transform="rotate(${s.tilt} 247 340)"><g clip-path="url(#ct)"><g transform="rotate(${-s.tilt} 247 340)">${s.pour ? D.rect(-120, lv, 760, 420, "url(#baWater)", { r: 0 }) + D.line(-120, lv, 640, lv, "#e9fbff", 5) : ""}</g></g>`;
          X.forEach(([x, w], i) => { g += i === 2 ? D.path(`M ${x - 20} 324 L ${x - 20} 260 Q ${x + 34} 220 ${x - 10} 160 L ${x - 10} 90 M ${x + 30} 90 L ${x + 30} 160 Q ${x + 74} 220 ${x + 20} 260 L ${x + 20} 324`, C.line, 4.5) : D.path(`M ${x - w / 2} 90 L ${x - w / 2} 324 M ${x + w / 2} 90 L ${x + w / 2} 324`, C.line, 4.5); });
          g += D.path("M 39 324 L 39 358 L 455 358 L 455 324 M 101 324 L 178 324 M 202 324 L 272 324 M 312 324 L 365 324", C.line, 4.5) + "</g>";
          if (s.pour) g += D.line(4, lv, 516, lv, C.orange, 3, 'stroke-dasharray="9 8"');
          if (s.pour < 3) g += `<g data-act="pour">${A.hit(10, 0, 130, 100)}${D.path("M 44 14 L 104 30 L 84 88 L 26 70 Z", C.line, 4, { fill: "url(#baWater)" })}</g>` + A.text(170, 56, "倒水", { size: 27, fill: C.orange });
          return g + A.text(260, 428, Math.abs(r) > 0.02 ? `傾斜 ${Math.abs(s.tilt)} 度，水面還是水平` : "底部都相通", { size: 24, fill: C.soft });
        },
        anim: (s) => s.fill < s.pour,
        hand: () => [70, 60, 0, -12],
        tasks: (s) => [["倒三次水，看水面", s.pour >= 3], ["傾斜看看", s.tl]],
        panel: (s) => H.btn("倒水", "pour", null, { kind: "orange", disabled: s.pour >= 3 }) + (s.pour >= 3 ? H.slider(s, "tilt", "傾斜", -14, 14, 1, " 度") : ""),
      },
    ],
    onInput(s) { if (Math.abs(s.tilt) >= 6) s.tl = true; },
    tick(s, dt) { const was = s.fill; s.fill = Math.min(s.pour, s.fill + dt * 1.6); return was < s.pour && s.fill >= s.pour; },
    acts: {
      liq(s, k) { s.liq = k; note(s); },
      dep(s, v) { s.y = TOP + Number(v) * PX; note(s); },
      dir(s, k) { s.dir = k; s.dseen[k] = true; },
      pour(s) { s.pour = Math.min(3, s.pour + 1); },
    },
    quiz: [
      { q: "水庫的堤防，底部要做得比較厚，是因為？", opts: ["越深水壓越大", "底部比較冷", "比較好看"], a: 0, why: "水越深，壓力越大。", hint: "探頭放越深，薄膜會怎樣？", at: 0 },
      { q: "同樣 20 公分深，哪一種液體壓力大？", opts: ["清水", "飽和鹽水", "一樣大"], a: 1, why: "鹽水的密度比較大。", hint: "看步驟 1 的紀錄。", at: 0 },
      { q: "茶壺的壺嘴要做得和壺口差不多高，是利用？", opts: ["連通管原理", "帕斯卡原理", "摩擦力"], a: 0, why: "壺嘴太低，水還沒裝滿就流出來了。", hint: "壺嘴和壺身的底部是相通的。", at: 2 },
      { q: "同一深度的水壓，方向是？", opts: ["只有向下", "只有向上", "每個方向都有"], a: 2, why: "朝上、朝下、朝旁邊都一樣大。", hint: "看步驟 2。", at: 1 },
    ],
    win: "水壓看深度和密度，水面永遠要一樣高。",
  });
})(window);
