/**
 * exp-1-3-c.js｜1-3 探究實作 3：吐司的探究實驗（講義 P.31–32）｜看圖動手版
 * A 整片、B 半片、C 半片壓緊：動手切、動手壓，再比體積、質量、密度
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const T = {
    A: { l: 10, w: 10, h: 2, m: 40, n: "整片吐司" },
    B: { l: 10, w: 5, h: 2, m: 20, n: "半片吐司" },
    C: { l: 5, w: 2.5, h: 2, m: 20, n: "半片對折兩次再壓緊" },
  };
  const V = (k) => T[k].l * T[k].w * T[k].h;
  const ANS = { vol: ["A>B", "B>C"], mass: ["A>B", "B=C"], den: ["A=B", "B<C"] };
  const NAME = { vol: "佔的空間（體積）", mass: "物質的多少（質量）", den: "緊密程度（密度）" };
  const SIGN = { "": "？", ">": "＞", "=": "＝", "<": "＜" };
  const FORM = { A: [92, 44, 30], B: [46, 44, 30], C: [34, 22, 22] }; // 畫出來的寬、深、高
  const HOME = { A: [96, 120], B: [262, 120], C: [420, 120] };

  /** 吐司：正面中央在 x, y */
  function toast(x, y, k) {
    const [w, d, h] = FORM[k];
    const [l, t] = [x - (w + d) / 2, y - 2];
    let g = D.path(`M ${l} ${t} l ${w} 0 l ${d} ${-d * 0.6} l ${-w} 0 Z`, "#8a5a24", 3, { fill: "#fbeccb" }) + D.path(`M ${l} ${t} l ${w} 0 l 0 ${h} l ${-w} 0 Z`, "#8a5a24", 3, { fill: "#e3b673" }) + D.path(`M ${l + w} ${t} l ${d} ${-d * 0.6} l 0 ${h} l ${-d} ${d * 0.6} Z`, "#8a5a24", 3, { fill: "#c98f4c" });
    const n = k === "C" ? 24 : k === "A" ? 16 : 8;
    for (let i = 0; i < n; i += 1) { const v = D.rnd(i, 1); g += D.circle(l + 7 + D.rnd(i, 0) * (w - 12) + v * d, t - 3 - v * (d * 0.6 - 6), k === "C" ? 1.8 : 3, "#d9b476"); }
    return g;
  }
  const knife = (x, y) => D.path(`M ${x - 62} ${y - 9} L ${x + 26} ${y - 9} L ${x + 26} ${y + 11} L ${x - 44} ${y + 11} Q ${x - 60} ${y + 6} ${x - 62} ${y - 9} Z`, C.ink, 3, { fill: "url(#baSteel)" }) + D.rect(x + 26, y - 10, 48, 20, "url(#baWood)", { r: 7, s: C.ink, sw: 3 });
  const fist = (x, y) => D.rect(x - 32, y - 30, 64, 46, "#ffe3c2", { r: 16, s: C.ink, sw: 3 }) + [-14, 2, 18].map((d) => D.line(x + d, y - 6, x + d, y + 12, C.ink, 2.5)).join("") + D.rect(x - 24, y + 14, 48, 22, "#5a8fb0", { r: 6, s: C.ink, sw: 3 });
  const ready = (s, k) => k === "A" || (k === "B" ? s.cut : s.press);
  const weigh = (s, k) => { if (ready(s, k)) { s.on = k; s.rec[k] = true; } };
  const table = (s) => H.table(["", "體積 (cm³)", "質量 (g)", "密度"], ["A", "B", "C"].map((k) => (s.rec[k] ? [`${k} ${T[k].n}`, V(k), T[k].m, (T[k].m / V(k)).toFixed(2)] : [`${k} ${T[k].n}`, "—", "—", "—"])));

  define({
    show: true,
    id: "g8-1-exp-1-3-c",
    code: "CH1 · 1-3C",
    title: "探究實作｜吐司的探究實驗",
    subtitle: "對應講義 P.31–32｜把吐司壓扁，什麼改變了、什麼沒有變？",
    state: () => ({ cut: false, press: false, on: "", rec: {}, cmp: { vol: ["", ""], mass: ["", ""], den: ["", ""] }, tip: "", ok: false }),
    watch: ["cut", "press", "rec"],
    steps: [
      {
        name: "切一切、壓一壓",
        ask: "吐司用力壓扁，會變輕嗎？",
        guess: { opts: ["變輕", "變重", "一樣重"], right: 2, why: "沒有拿走任何東西，還是 20 g。變小的是體積，所以密度變大。" },
        say: (s) => (!s.cut ? "先把<b>刀子</b>拖到右邊那片吐司，切一半" : !s.press ? "把<b>拳頭</b>拖過去，用力壓扁 C" : s.on ? `${s.on} 吐司：<b>${T[s.on].m} g</b>，體積 ${V(s.on)} cm³` : "把 A、B、C 拖到<b>電子天平</b>上量"),
        svg: (s) => {
          let g = A.defs + D.rect(10, 146, 500, 14, "url(#baWood)", { r: 7 }) + A.table(420) + A.scale(260, 420, s.on ? `${T[s.on].m}` : "0") + A.text(340, 398, "g", { size: 24, fill: C.ink });
          if (s.on) g += toast(260, 316, s.on) + A.tag(436, 322, `${T[s.on].l}×${T[s.on].w}×${T[s.on].h}`, null, { size: 23 }) + A.tag(436, 370, `${V(s.on)} cm³`, "orange", { size: 24 });
          if (!s.cut) g += toast(364, 120, "A") + D.line(341, 74, 341, 158, C.orange, 4, 'stroke-dasharray="7 7"');
          const list = s.cut ? ["A", "B", "C"] : ["A"];
          list.forEach((k) => {
            const [x, y] = HOME[k];
            g += A.text(x, 40, k === "C" && !s.press ? "C 還沒壓" : k, { size: 28, fill: C.teal }) + (s.rec[k] ? A.text(x, 192, "✓ 量好了", { size: 21, fill: C.teal }) : "");
            if (s.on === k) return;
            if (!ready(s, k)) g += toast(x, y, "B");
            else g += A.item(s, k, [x, y], [110, 74], (px, py) => toast(px, py, k), !s.press || Boolean(s.rec[k]));
          });
          if (!s.cut) g += A.item(s, "knife", [88, 262], [150, 40], knife);
          else if (!s.press) g += A.item(s, "fist", [88, 262], [84, 84], fist);
          return g;
        },
        hand: () => [100, 270, 236, -130],
        drags: {
          knife: A.drop("knife", [88, 262], [250, 40, 220, 160], (s) => { s.cut = true; }),
          fist: A.drop("fist", [88, 262], [330, 30, 180, 170], (s) => { s.press = true; }),
          A: A.drop("A", HOME.A, [140, 210, 240, 220], (s) => weigh(s, "A")),
          B: A.drop("B", HOME.B, [140, 210, 240, 220], (s) => weigh(s, "B")),
          C: A.drop("C", HOME.C, [140, 210, 240, 220], (s) => weigh(s, "C")),
        },
        sub: table,
        tasks: (s) => [["切一半，再壓扁一塊", s.press], [`量完三種吐司（${Object.keys(s.rec).length}/3）`, Boolean(s.rec.A && s.rec.B && s.rec.C)]],
        panel: (s) => H.row(H.btn("切一半", "cut", null, { disabled: s.cut, kind: s.cut ? "" : "orange" }), H.btn("用力壓扁", "press", null, { disabled: !s.cut || s.press, kind: s.cut && !s.press ? "orange" : "" })) + `<div class="kit-three">${["A", "B", "C"].map((k) => H.btn(`量 ${k}`, "rec", k, { active: s.on === k, disabled: !ready(s, k) })).join("")}</div>`,
      },
      {
        name: "比大小",
        ask: "誰大誰小？點「？」換符號",
        say: (s) => s.tip || "照著下面的<b>紀錄表</b>，把六個格子填好",
        svg: (s) => {
          const X = { A: 170, B: 316, C: 462 };
          let g = A.defs + ["A", "B", "C"].map((k) => toast(X[k], 62, k) + A.text(X[k], 128, k, { size: 28, fill: C.teal })).join("");
          Object.keys(ANS).forEach((k, r) => {
            const y = 190 + r * 92;
            g += D.rect(8, y - 36, 504, 72, "rgba(255,255,255,.07)", { r: 14 }) + A.text(56, y + 10, NAME[k].slice(-3, -1), { size: 27, fill: C.soft });
            ["A", "B", "C"].forEach((t) => { g += A.text(X[t], y + 10, k === "vol" ? V(t) : k === "mass" ? T[t].m : (T[t].m / V(t)).toFixed(1), { size: 30 }); });
            [0, 1].forEach((i) => {
              const v = s.cmp[k][i];
              const x = 243 + i * 146;
              const good = s.tip && v && ANS[k][i][1] === v;
              g += `<g data-act="cmp" data-v="${k}|${i}">${D.rect(x - 31, y - 29, 62, 58, v ? (good ? C.teal : C.orange) : "#0d2230", { r: 14, s: v ? "#fff" : C.orange, sw: 3 })}${A.text(x, y + 12, SIGN[v], { size: 32, fill: v ? C.ink : C.orange })}</g>`;
            });
          });
          return g + A.text(260, 434, "單位：cm³、g、g/cm³", { size: 21, fill: C.soft });
        },
        hand: () => [243, 198, 0, -10],
        sub: table,
        tasks: (s) => [["三種比較都填對", s.ok]],
        panel: (s) => H.btn("核對", "chk", null, { kind: "teal", disabled: Object.values(s.cmp).some((x) => !x[0] || !x[1]) }),
      },
    ],
    onStep(s) { s.mv = null; },
    acts: {
      cut(s) { s.cut = true; },
      press(s) { s.press = true; },
      rec: weigh,
      cmp(s, v) { const [k, i] = v.split("|"); const L = [">", "=", "<"]; s.cmp[k][i] = L[(L.indexOf(s.cmp[k][i]) + 1) % 3]; s.tip = ""; s.ok = false; },
      chk(s) {
        const bad = Object.keys(ANS).filter((k) => ANS[k].some((x, i) => s.cmp[k][i] !== x[1]));
        s.ok = bad.length === 0;
        s.tip = s.ok ? "全對！體積變小、質量不變，<b>密度變大</b>" : `再看一次<b>${bad.map((k) => NAME[k].slice(-3, -1)).join("、")}</b>`;
      },
    },
    quiz: [
      { q: "半片吐司壓緊以後，哪一個沒有改變？", opts: ["體積", "質量", "密度"], a: 1, why: "沒有加吐司也沒有拿走，所含的物質一樣多。", hint: "比較 B 和 C 的紀錄。" },
      { q: "整片 A 和半片 B 的密度相比？", opts: ["A 比較大", "B 比較大", "一樣大"], a: 2, why: "質量和體積都變成一半，相除還是 0.20 g/cm³。", hint: "看紀錄表的密度欄。" },
      { q: "要知道物體含有多少物質，哪個方法不對？", opts: ["用天平和砝碼比較", "用彈簧看被拉長多少", "只量體積，越大就越多"], a: 2, why: "體積大不代表物質多，A 比 C 大很多，但不是塞得比較密。", hint: "鬆鬆的吐司和壓緊的吐司，體積差很多。" },
    ],
    win: "壓緊的吐司比較有嚼勁，就是因為密度變大了。",
  });
})(window);
