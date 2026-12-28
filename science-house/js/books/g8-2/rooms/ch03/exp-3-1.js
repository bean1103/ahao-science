/** exp-3-1.js｜3-1 電解質與非電解質的區分（講義 P.1–2）｜燈泡會不會亮、分類、離子往哪裡跑 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const L = {
    pure: ["純水", 0, "#a9dcf0"], sugar: ["糖水", 0, "#cfe8f2"], alc: ["酒精", 0, "#d5eef5"], salt0: ["食鹽固體", 0, ""],
    salt: ["食鹽水", 1, "#b9e2ef"], hcl: ["鹽酸", 1, "#bfe6ef"], naoh: ["氫氧化鈉", 1, "#b3dbee"], cit: ["檸檬酸", 0.45, "#e6eebc"],
  };
  const KS = Object.keys(L);
  const SORT = {
    items: [
      { name: "食鹽", g: "y", why: "食鹽溶在水裡能導電，是電解質。" },
      { name: "蔗糖", g: "n", why: "糖水不能導電。" },
      { name: "氫氧化鈉", g: "y", why: "它的水溶液能導電。" },
      { name: "銅線", note: "拿來做電線", g: "n", why: "銅會導電，但它是元素，不是溶於水的化合物。" },
      { name: "酒精", g: "n", why: "酒精溶在水裡不會導電。" },
      { name: "氯化氫", note: "溶於水就是鹽酸", g: "y", why: "鹽酸能導電。" },
      { name: "檸檬酸", g: "y", why: "燈泡微亮，是比較弱的電解質。" },
      { name: "硫酸銅", g: "y", why: "它的藍色水溶液能導電。" },
    ],
    groups: [["y", "電解質"], ["n", "不是電解質"]],
  };
  const bulb = (x, y, k) => (k ? D.circle(x, y, 38 + 40 * k, "#ffd45e", { extra: `opacity="${0.18 + 0.2 * k}"` }) : "") + D.circle(x, y, 30, k ? K.mix("#4a5a62", "#ffe98a", 0.35 + 0.65 * k) : "#33505e", { s: C.line, sw: 4 }) + D.path(`M ${x - 11} ${y + 12} L ${x - 6} ${y - 6} L ${x} ${y + 6} L ${x + 6} ${y - 6} L ${x + 11} ${y + 12}`, k ? "#f0652f" : C.soft, 3) + D.rect(x - 13, y + 28, 26, 16, "url(#baSteel)", { r: 4, s: C.ink, sw: 2 });
  define({
    show: true,
    id: "g8-2-exp-3-1",
    code: "CH3 · 3-1",
    title: "探究實作｜電解質與非電解質",
    subtitle: "對應講義 P.1–2｜哪些東西溶在水裡，能讓燈泡亮起來？",
    state: () => ({ liq: "", seen: {}, on: false, run: 0 }),
    watch: ["liq", "power"],
    steps: [
      {
        name: "燈泡會不會亮",
        ask: "純水能讓燈泡亮起來嗎？",
        guess: { opts: ["會很亮", "不會亮"], right: 1, why: "純水幾乎沒有離子，不容易導電。平常的水會導電，是因為裡面溶了其他東西。" },
        say: (s) => (!s.liq ? "點上面的<b>名字</b>，把碳棒放進去測" : L[s.liq][1] === 1 ? `${L[s.liq][0]}：燈泡<b>亮了</b>，碳棒旁邊有氣泡` : L[s.liq][1] ? `${L[s.liq][0]}：燈泡<b>微微亮</b>，導電比較弱` : `${L[s.liq][0]}：燈泡<b>不亮</b>`),
        svg: (s) => {
          const l = s.liq ? L[s.liq] : ["", 0, ""];
          let g = A.defs + K.chips("liq", KS.slice(0, 4).map((k) => [k, L[k][0]]), s.liq, s.seen, 6, { h: 46, size: 24 }) + K.chips("liq", KS.slice(4).map((k) => [k, L[k][0]]), s.liq, s.seen, 58, { h: 46, size: 24 }) + A.table(414);
          g += D.path("M 212 280 L 212 160 L 306 160 M 366 160 L 460 160 L 460 226 M 460 262 L 460 340 M 308 280 L 308 214 L 400 214 L 400 340 L 460 340", "#eaf4f9", 5);
          g += D.rect(426, 226, 68, 38, "#d8604a", { r: 7, s: C.ink, sw: 3 }) + A.text(460, 253, "電池", { size: 23 }) + `<g pointer-events="none">${bulb(336, 152, l[1])}</g>`;
          if (s.liq === "salt0") g += K.pile(260, 404, 150, "#fff", 34, 8) + A.glass(170, 180, 250, 408);
          else g += K.beaker(260, 408, 180, 158, l[2] || "#2b4a59", s.liq ? 0.72 : 0);
          g += D.rect(202, 262, 20, 120, "#23272b", { r: 5, s: "#6d828e" }) + D.rect(298, 262, 20, 120, "#23272b", { r: 5, s: "#6d828e" });
          if (l[1]) g += A.bubbles(186, 14, 300, 384, s.t, 3 + 5 * l[1]) + A.bubbles(320, 14, 300, 384, s.t, 3 + 5 * l[1]);
          return g + A.text(90, 330, s.liq ? (l[1] === 1 ? "亮" : l[1] ? "微亮" : "不亮") : "？", { size: 40, fill: l[1] ? C.orange : C.soft });
        },
        anim: (s) => Boolean(s.liq && L[s.liq][1]),
        hand: () => [70, 34, 0, -12],
        sub: (s) => H.table(["會亮", "不會亮"], [[KS.filter((k) => s.seen[k] && L[k][1]).map((k) => L[k][0]).join("、") || "—", KS.filter((k) => s.seen[k] && !L[k][1]).map((k) => L[k][0]).join("、") || "—"]]),
        tasks: (s) => [[`八種都測過（${Object.keys(s.seen).length}/8）`, Object.keys(s.seen).length === 8]],
        panel: (s) => H.row(...KS.map((k) => H.btn(`${s.seen[k] ? "✓ " : ""}${L[k][0]}`, "liq", k, { active: s.liq === k }))),
      },
      A.sortStep("ele", SORT, { name: "分成兩類", ask: "溶於水能導電的「化合物」是哪些？", bin: 250, lh: 36, done: "溶於水能導電的<b>化合物</b>，才叫電解質" }),
      {
        name: "離子往哪裡跑",
        ask: "通電後，帶正電的鈉離子會往哪一極跑？",
        guess: { opts: ["正極", "負極", "不會動"], right: 1, why: "異性相吸：正離子往負極，負離子往正極。離子移動，電路才會通。" },
        say: (s) => (!s.on ? "點<b>電池</b>通電，看離子怎麼移動" : s.run < 1 ? "看顏色：離子正在<b>往兩邊跑</b>" : "正離子到<b>負極</b>，負離子到<b>正極</b>"),
        svg: (s) => {
          let g = A.defs + D.path("M 100 200 L 100 54 L 210 54 M 310 54 L 420 54 L 420 200", "#eaf4f9", 6);
          g += `<g data-act="power">${A.hit(190, 10, 140, 90)}${D.rect(204, 28, 112, 52, s.on ? C.orange : "#d8604a", { r: 10, s: "#fff", sw: 3 })}${A.text(260, 63, s.on ? "通電中" : "通電", { size: 27 })}</g>`;
          g += K.beaker(260, 412, 440, 262, "rgba(150,215,240,.55)", 0.86);
          g += D.rect(82, 180, 36, 200, "#23272b", { r: 7, s: "#fff" }) + D.rect(402, 180, 36, 200, "#23272b", { r: 7, s: "#fff" }) + A.text(100, 240, "＋", { size: 34, fill: C.orange }) + A.text(420, 240, "－", { size: 34, fill: C.teal }) + A.text(56, 150, "正極", { size: 25 }) + A.text(464, 150, "負極", { size: 25 });
          for (let i = 0; i < 6; i += 1) {
            const pos = i % 2 === 0;
            const x0 = 180 + D.rnd(i, 1) * 160;
            const x1 = pos ? 370 - (i % 3) * 14 : 150 + (i % 3) * 14;
            const x = x0 + (x1 - x0) * s.run + 4 * Math.sin(s.t * 3 + i);
            const y = 218 + i * 31;
            g += D.circle(x, y, 23, pos ? "#c9a6ff" : "#8fe08a", { s: C.ink, sw: 3 }) + A.text(x, y + 8, pos ? "Na⁺" : "Cl⁻", { size: 22, fill: C.ink });
          }
          return g;
        },
        anim: (s) => s.on && s.run < 1,
        hand: () => [260, 60, 0, -12],
        tasks: (s) => [["通電，看離子移動", s.run >= 1]],
        panel: (s) => H.btn("通電", "power", null, { kind: "orange", disabled: s.on }),
      },
    ],
    sorters: { ele: SORT },
    tick(s, dt) { if (s.on && s.run < 1) { s.run = Math.min(1, s.run + dt / 3); return s.run >= 1; } return false; },
    acts: {
      liq(s, k) { s.liq = k; s.seen[k] = true; },
      power(s) { s.on = true; },
    },
    quiz: [
      { q: "食鹽固體不導電，溶在水裡卻能導電，是因為？", opts: ["水本來就很會導電", "食鹽在水中解離成能移動的離子", "食鹽變成金屬"], a: 1, why: "鈉離子和氯離子能在水中移動，才會導電。", hint: "看步驟 3，誰在水裡跑？" },
      { q: "銅線會導電，所以銅是電解質嗎？", opts: ["是", "不是"], a: 1, why: "電解質是溶於水能導電的化合物，銅是元素。", hint: "銅是元素還是化合物？" },
      { q: "通電時，氯離子 Cl⁻ 會往哪裡移動？", opts: ["正極", "負極"], a: 0, why: "氯離子帶負電，被正極吸引。", hint: "異性相吸。", at: 2 },
      { q: "為什麼手濕濕的時候不能碰插座？", opts: ["水會讓插座變冷", "手上的水溶有電解質，容易導電", "水會燃燒"], a: 1, why: "汗和自來水裡都有離子，容易觸電。", hint: "平常的水和純水哪裡不一樣？" },
    ],
    win: "有能移動的離子，水溶液才會導電。",
  });
})(window);
