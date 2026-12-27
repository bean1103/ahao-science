/** exp-4-1-d.js｜4-1 溫度與反應速率（講義 P.40、43–44）｜冷熱水發泡、蓋住十字、溫度與時間圖 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const T = [[25, 60], [50, 12], [70, 4]];
  const CUP = [100, 260, 420];
  const PRED = { 40: 21 };
  const PX = (t) => 62 + (t / 80) * 420;
  const PY = (v) => 44 + 280 - (v / 70) * 280;
  define({
    show: true,
    id: "g8-2-exp-4-1-d",
    code: "CH4 · 4-1D",
    title: "探究實作｜溫度與反應速率",
    subtitle: "對應講義 P.40、43–44｜熱一點，反應會快多少？",
    state: () => ({ in: false, g: 0, run: {}, k: {}, p: 45, chk: false }),
    watch: ["put", "go", "p", "chk"],
    steps: [
      {
        name: "冷水和熱水",
        ask: "小蘇打加檸檬酸，用哪一種水冒泡快？",
        guess: { opts: ["冷水", "熱水", "一樣快"], right: 1, why: "溫度高，粒子的能量大，碰撞後比較容易反應。" },
        say: (s) => (!s.in ? "點<b>水</b>，兩杯同時倒 10 mL" : s.g < 1 ? "看<b>泡泡的高度</b>" : "熱水那杯<b>一下子</b>就衝上來了"),
        svg: (s) => {
          let g = A.defs + A.table(404);
          [["冷水", 130, 0.35, "url(#baWater)", "5℃"], ["熱水", 390, 1, "url(#baHot)", "70℃"]].forEach(([n, x, k, c, t]) => {
            const foam = s.in ? 130 * Math.min(1, s.g * 1.6) * k : 0;
            const top = s.in ? 330 : 394;
            g += K.pile(x, 396, 96, "#fff", s.in ? 5 : 26, 6);
            if (s.in) g += A.water(x - 75, 150, top, 396, c) + Array.from({ length: Math.round(foam / 5) }, (_, i) => D.circle(x - 62 + D.rnd(i, 1) * 124, top - D.rnd(i, 2) * foam, 9 + D.rnd(i, 3) * 6, "rgba(255,255,255,.8)", { s: "#a9c8d6", sw: 1.5 })).join("") + A.bubbles(x - 66, 132, top, 390, s.t, k === 1 ? 18 : 5);
            g += A.glass(x - 75, 150, 190, 398) + A.tag(x, 416, n, k === 1 ? "orange" : "teal", { size: 25 });
            g += `<g data-act="put">${A.hit(x - 70, 20, 140, 120)}${D.path(`M ${x - 40} 40 L ${x + 40} 40 L ${x + 32} 116 L ${x - 32} 116 Z`, C.line, 4, { fill: s.in ? "rgba(255,255,255,.08)" : c })}${A.text(x, 92, t, { size: 26 })}</g>`;
          });
          return g;
        },
        anim: (s) => s.in && s.g < 1.6,
        hand: () => [260, 76, 0, -12],
        tasks: (s) => [["倒水，比較泡泡", s.g >= 1]],
        panel: (s) => H.btn("兩杯同時倒水", "put", null, { kind: "orange", disabled: s.in }),
      },
      {
        name: "蓋住十字",
        ask: "哪一杯會最快看不到底下的十字？",
        guess: { opts: ["25℃", "50℃", "70℃"], right: 2, why: "溫度越高反應越快，黃色的硫沉澱越快出現，十字最快被蓋住。" },
        say: (s) => (T.every((_, i) => s.k[i] >= 1) ? "溫度越高，遮住十字的時間<b>越短</b>" : Object.keys(s.run).length ? "看<b>黃色的硫</b>慢慢把十字蓋住" : "點每一杯，把<b>鹽酸</b>倒進去開始計時"),
        svg: (s) => A.defs + T.map(([t, sec], i) => {
          const x = CUP[i];
          const k = s.k[i] || 0;
          return `<g data-act="go" data-v="${i}">${A.hit(x - 78, 20, 156, 330)}${A.text(x, 58, `${t}℃`, { size: 34, fill: [C.teal, "#ffd45e", C.orange][i] })}${D.circle(x, 180, 72, "#fffdf4", { s: C.line, sw: 5 })}${D.path(`M ${x - 34} 180 L ${x + 34} 180 M ${x} 146 L ${x} 214`, "#15181b", 13)}${D.circle(x, 180, 69, "#efd04a", { extra: `opacity="${D.n1(k * 10) / 10}"` })}${s.run[i] ? "" : D.circle(x, 180, 80, "none", { s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' })}${A.text(x, 316, s.run[i] ? `${Math.round(sec * k)} 秒` : "倒鹽酸", { size: 32, fill: k >= 1 ? C.orange : "#fff" })}</g>`;
        }).join("") + A.text(260, 372, "從杯子正上方往下看", { size: 24, fill: C.soft }) + A.text(260, 408, "（時間快轉，數字是模擬的）", { size: 22, fill: C.soft }),
        anim: (s) => T.some((_, i) => s.run[i] && s.k[i] < 1),
        hand: () => [100, 190, 0, -12],
        sub: (s) => H.table(["溫度"].concat(T.map(([t]) => `${t}℃`)), [["秒數"].concat(T.map(([, v], i) => (s.k[i] >= 1 ? v : "—")))]),
        tasks: (s) => T.map(([t], i) => [`測 ${t}℃`, s.k[i] >= 1]),
        panel: (s) => `<div class="kit-three">${T.map(([t], i) => H.btn(`${t}℃`, "go", i, { disabled: Boolean(s.run[i]) })).join("")}</div>`,
      },
      {
        name: "預測 40℃",
        ask: "用圖預測：40℃ 大約要幾秒？",
        say: (s) => (!s.chk ? "上下移動<b>橘色點</b>，再按<b>對答案</b>" : Math.abs(s.p - PRED[40]) <= 6 ? "很準！溫度越高，線越往下，時間<b>越短</b>" : s.p > PRED[40] ? "<b>太久</b>了，再低一點" : "<b>太短</b>了，再高一點"),
        svg: (s) => {
          const ok = s.chk && Math.abs(s.p - PRED[40]) <= 6;
          const cur = []; for (let t = 20; t <= 74; t += 3) cur.push([t, 60 * Math.exp(-0.0322 * (t - 25)) * (1 - 0.0024 * Math.max(0, t - 25))]);
          return A.defs + A.chart({ xmax: 80, ymax: 70, w: 420, h: 280, xt: [20, 40, 60, 80], yt: [20, 40, 60], xl: "溫度（℃）", yl: "蓋住十字的時間（秒）", series: [{ pts: T, color: C.teal, dots: true, line: false }].concat(ok ? [{ pts: cur, color: C.teal, dash: true }] : []) }) + D.line(PX(40), 44, PX(40), 324, C.orange, 3, 'stroke-dasharray="7 7"') + `<g data-drag="pt">${A.hit(PX(40) - 44, PY(s.p) - 40, 88, 80)}${D.circle(PX(40), PY(s.p), 17, C.orange, { s: "#fff", sw: 4 })}</g>` + A.tag(PX(40) + 78, PY(s.p) - 6, `${s.p} 秒`, "orange", { size: 25 }) + K.btn("chk", 180, 412, 180, "對答案", ok);
        },
        hand: (s) => [PX(40), PY(s.p) + 8, 0, 70],
        drags: { pt: { move(s, x, y) { s.p = Math.max(1, Math.min(68, Math.round(((324 - y) / 280) * 70))); s.chk = false; }, end() {} } },
        tasks: (s) => [["預測 40℃ 的時間", s.chk && Math.abs(s.p - PRED[40]) <= 6]],
        panel: (s) => H.slider(s, "p", "40℃ 要幾秒", 1, 68, 1, " 秒") + H.btn("對答案", "chk", null, { kind: "orange" }),
      },
    ],
    onInput(s) { s.chk = false; },
    tick(s, dt) {
      let full = false;
      if (s.step === 0 && s.in) { const was = s.g; s.g += dt / 2.6; full = was < 1 && s.g >= 1; }
      if (s.step === 1) T.forEach(([, sec], i) => { if (s.run[i] && s.k[i] < 1) { s.k[i] = Math.min(1, s.k[i] + (dt * 11) / sec); if (s.k[i] >= 1) full = true; } });
      return full;
    },
    acts: {
      put(s) { s.in = true; },
      go(s, i) { if (!s.run[i]) { s.run[i] = true; s.k[i] = 0; } },
      chk(s) { s.chk = true; },
    },
    quiz: [
      { q: "溫度升高，反應變快，是因為？", opts: ["粒子能量變大，有效的碰撞變多", "粒子變大", "粒子變少"], a: 0, why: "粒子跑得比較快，碰撞也比較容易反應。", hint: "加熱給了粒子什麼？", at: 0 },
      { q: "硫代硫酸鈉和鹽酸反應，蓋住十字的黃色物質是？", opts: ["食鹽", "硫", "水"], a: 1, why: "反應產生不溶於水的硫，溶液變混濁。", hint: "黃色、不溶於水的固體。", at: 1 },
      { q: "蓋住十字的時間越短，表示反應？", opts: ["越快", "越慢"], a: 0, why: "花的時間短，就是速率快。", hint: "跑 100 公尺用 10 秒和 20 秒，誰快？", at: 1 },
      { q: "食物放冰箱比較不容易壞，是因為低溫讓？", opts: ["食物變重", "腐敗的反應變慢", "氧氣消失"], a: 1, why: "溫度低，反應速率變慢。", hint: "溫度低，反應變快還是變慢？" },
    ],
    win: "溫度越高，反應越快。",
  });
})(window);
