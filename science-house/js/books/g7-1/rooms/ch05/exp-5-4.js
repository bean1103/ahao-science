/**
 * exp-5-4.js｜5-4 探究實作：光對植物生長的影響（講義 P.168–169）｜看圖動手版
 * 三個紙盒開口朝上、朝下、朝右 → 拖天數看苜蓿怎麼長
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = global.ScienceHouse.BioArt;
  const BX = [["A", 14, "開口朝上", "up"], ["B", 184, "開口朝下", "down"], ["C", 354, "開口朝右", "right"]];
  const W = 146;
  const HOME = [260, 60];
  const n = (s) => Object.keys(s.box).length;
  /** 紙盒的三面牆，缺的那面就是開口 */
  const walls = (x, y, open) => { const q = [["up", x, y, x + W, y], ["down", x, y + 186, x + W, y + 186], ["left", x, y, x, y + 186], ["right", x + W, y, x + W, y + 186]].filter(([k]) => k !== open); return D.rect(x, y, W, 186, open === "down" ? "rgba(0,0,0,.5)" : "rgba(255,214,120,.13)") + q.map(([, a, b, c, d]) => D.line(a, b, c, d, "#c98f4e", 13)).join(""); };
  const sun = (x, y) => D.circle(x, y, 20, "#ffd84a", { s: "#e39b1f", sw: 4 }) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i * Math.PI) / 4; return D.line(x + Math.cos(a) * 26, y + Math.sin(a) * 26, x + Math.cos(a) * 34, y + Math.sin(a) * 34, "#ffd84a", 5); }).join("");
  const grow = (k, x, y, p) => [0, 1, 2, 3, 4].map((i) => {
    const sx = x + 27 + i * 23;
    if (p <= 0) return `<ellipse cx="${sx}" cy="${y - 5}" rx="6" ry="5" fill="#d9a03c" stroke="${C.ink}" stroke-width="2"/>`;
    const h = { A: 14 + p * 54, B: 18 + p * 92, C: 16 + p * 66 }[k] * 1.12 - (i % 2) * 7;
    const b = k === "C" ? p * 40 : 0;
    const col = k === "B" ? "#efe6b0" : "#5fbf52";
    const [tx, ty] = [sx + b, y - 6 - h];
    return D.path(`M ${sx} ${y - 4} Q ${sx} ${D.n1(y - 6 - h * 0.75)} ${D.n1(tx)} ${D.n1(ty)}`, col, 6) + `<g transform="translate(${D.n1(tx)} ${D.n1(ty)}) rotate(${D.n1(b * 1.5)})"><path d="M 0 2 Q -16 0 -15 -11 Q -3 -12 0 2 Q 3 -12 15 -11 Q 16 0 0 2 Z" fill="${k === "B" ? "#f6e98a" : "#3f9e3f"}" stroke="${C.ink}" stroke-width="2"/></g>`;
  }).join("");
  const dish = (x, y) => D.rect(x + 10, y, W - 20, 11, "#d6f3ff", { r: 5, s: C.ink, sw: 2.5 });

  define({
    show: true,
    id: "g7-1-exp-5-4",
    code: "CH5 · 5-4",
    title: "探究實作｜光對植物生長的影響",
    subtitle: "對應講義 P.168–169｜光從哪裡來，苜蓿就往哪裡長？",
    state: () => ({ box: {}, day: 0, full: false }),
    steps: [
      {
        name: "蓋紙盒",
        ask: "三個紙盒，只有哪裡不一樣？",
        guess: { opts: ["種子的數量", "光從哪裡照進來", "水的多少"], right: 1, why: "種子和水都一樣，只有開口方向不同，所以光的方向不同。" },
        say: (s) => (n(s) === 3 ? "A 光從上面，B <b>沒有光</b>，C 光從右邊" : "把<b>紙盒</b>拖到三盤種子上"),
        svg: (s) => {
          let g = A.defs;
          BX.forEach(([k, x, t, o], i) => { g += (s.box[i] ? walls(x, 166, o) : D.rect(x, 166, W, 186, "none", { r: 10, s: "rgba(255,255,255,.35)", sw: 3, extra: 'stroke-dasharray="9 8"' })) + dish(x, 336) + grow(k, x, 336, 0) + `<g data-act="box" data-v="${i}">${A.hit(x, 160, W, 200)}</g>` + A.text(x + W / 2, 384, k, { size: 31, fill: C.teal }) + A.text(x + W / 2, 420, t, { size: 26 }); });
          if (s.box[0]) g += sun(87, 116);
          if (s.box[2]) g += sun(484, 116) + D.path("M 506 152 L 506 196 M 498 184 L 506 198 L 514 184", "#ffd84a", 5);
          return g + (n(s) < 3 ? A.item(s, "bx", HOME, [104, 76], (x, y) => D.rect(x - 48, y - 32, 96, 64, "#c98f4e", { r: 6, s: C.ink, sw: 4 }) + D.line(x - 48, y - 10, x + 48, y - 10, "#8a5d2c", 4) + A.text(x, y + 20, "紙盒", { size: 26, fill: C.ink })) : A.tag(260, 60, "只有光不一樣", "teal", { size: 28 }));
        },
        hand: () => [264, 80, -170, 180],
        drags: { bx: A.drop("bx", HOME, BX.map(([, x]) => [x - 10, 130, W + 20, 250]), (s, i) => { s.box[i] = true; }) },
        tasks: (s) => [[`蓋上紙盒（${n(s)}/3）`, n(s) === 3]],
        panel: (s) => `<div class="kit-three">${BX.map(([k], i) => H.btn(`${s.box[i] ? "✓ " : ""}${k} 盒`, "box", i, { disabled: Boolean(s.box[i]) })).join("")}</div>`,
      },
      {
        name: "長 7 天",
        ask: "沒有光的 B，會長成什麼樣？",
        guess: { opts: ["長不出來", "又高又黃", "又矮又綠"], right: 1, why: "沒有光，苜蓿會一直往上長找光，又沒有葉綠素，所以又高又黃。" },
        say: (s) => (s.day >= 7 ? "A 矮又綠，B <b>高又黃</b>，C <b>彎向光</b>" : `拖<b>時鐘</b>過 7 天，現在第 ${s.day} 天`),
        svg: (s) => {
          let g = A.defs;
          BX.forEach(([k, x, , o]) => { g += walls(x, 80, o) + dish(x, 250) + grow(k, x, 250, s.day / 7) + A.text(x + W / 2, 302, k, { size: 31, fill: C.teal }) + A.text(x + W / 2, 336, s.day >= 7 ? { A: "矮、綠", B: "高、黃", C: "彎向右邊" }[k] : { A: "光從上面", B: "沒有光", C: "光從右邊" }[k], { size: 26, fill: s.day >= 7 ? C.orange : C.paper }); });
          return g + sun(87, 40) + sun(484, 40) + B.track(s.day / 7, 390, "7");
        },
        hand: () => [64, 402, 180, 0],
        drags: { time: B.trackDrag("day", 7) },
        tasks: (s) => [["長到第 7 天", s.full]],
        panel: (s) => H.slider(s, "day", "過了幾天", 0, 7, 1, " 天") + H.desc("每天加一點水，紙巾微濕就好，不要淹水。"),
      },
    ],
    onInput(s) { if (s.day >= 7) s.full = true; },
    acts: { box(s, i) { s.box[i] = true; } },
    quiz: [
      { q: "A（有光）和 B（沒有光）差在哪裡？", opts: ["A 矮又綠，B 高又偏黃", "B 最綠也最矮"], a: 0, why: "沒有光就不會變綠，莖卻長得特別高。", hint: "回步驟 2，拖到第 7 天。", at: 1 },
      { q: "C 往右邊彎，表示莖有什麼特性？", opts: ["向光性，往有光的地方長", "背光性，躲開光"], a: 0, why: "莖會朝著光彎過去。", hint: "C 的光從哪一邊來？", at: 1 },
      { q: "彎掉的莖，能變回原來的樣子嗎？", opts: ["可以，馬上就恢復", "不行，因為是長出來的"], a: 1, why: "向性是生長造成的，長好了就回不去。", hint: "你長高以後，會再變矮嗎？" },
    ],
    win: "看看窗邊的盆栽，是不是也往外面彎？",
  });
})(window);
