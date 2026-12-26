/**
 * exp-3-2-a.js｜3-2 探究實作：影響動能大小的因素（講義 P.79–80）｜看圖動手版
 * 三組課本掉到手上：比輕重 → 比快慢 → 比高低
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const SC = {
    mass: [["薄的書", "0.3 公斤", 50, 3.1, 1.4, 20, "#5ec4e8"], ["厚的書", "0.9 公斤", 50, 3.1, 4.3, 46, C.orange]],
    speed: [["輕輕放手", "50 公分高", 50, 3.1, 2.4, 32, "#5ee2c0"], ["用力往下丟", "50 公分高", 50, 6.2, 9.6, 32, "#ff7b6b"]],
    high: [["低低放手", "20 公分高", 20, 2, 1, 32, "#8fb8e8"], ["高高放手", "60 公分高", 60, 3.4, 3, 32, C.orange]],
  };
  const TOP = (h) => 262 - h * 2.7;
  const mk = (k, o) => ({
    name: o.name,
    ask: o.ask,
    guess: o.guess,
    say: (s) => (s.on === k ? "看哪一隻手<b>比較痛</b>" : s.ok[k] ? o.done : "點<b>書</b>，兩邊同時放手"),
    svg: (s) => {
      let g = A.defs;
      SC[k].forEach((q, i) => {
        const x = i ? 384 : 136;
        const [name, sub, h, v, e, th, col] = q;
        const run = s.on === k ? s.p : s.ok[k] ? 1 : 0;
        const pp = Math.min(1, run * (k === "speed" && i ? 1.9 : 1) * (k === "high" && !i ? 1.7 : 1.05));
        const y = TOP(h) + (262 - TOP(h)) * pp * (k === "speed" && i ? 1 : pp);
        g += D.path(`M ${x - 78} 292 Q ${x - 60} 268 ${x - 20} 270 L ${x + 52} 270 Q ${x + 74} 272 ${x + 72} 288 Q ${x + 60} 312 ${x} 312 L ${x - 78} 312 Z`, C.ink, 4, { fill: pp >= 1 && s.ok[k] && e > 2.5 ? "#f08a7a" : "#f6c9a0" });
        g += `<g data-act="drop">${A.hit(x - 90, 40, 180, 280)}${D.rect(x - 58, y - th + 4, 116, th, col, { r: 5, s: C.ink, sw: 4 })}${D.rect(x - 52, y - th * 0.7 + 4, 110, th * 0.42, "#fff", { r: 2 })}</g>`;
        if (k === "speed" && i && !run) g += D.arrow(x, y + 14, x, y + 62, "#ff7b6b", 11);
        if (pp >= 1 && s.ok[k]) g += [-1, 0, 1].map((d) => D.line(x + d * 62, 246 - (d ? 0 : 6) - th, x + d * (74 + e * 3), 222 - (d ? 0 : 8) - th - e * 3, "#ffd84a", 6)).join("") + A.tag(x, 40, `動能 ${e}`, i ? "orange" : "teal", { size: 30 });
        else g += A.text(x, 40, sub, { size: 25, fill: C.soft });
        g += A.text(x, 346, name, { size: 29, fill: i ? C.orange : C.teal }) + (s.ok[k] ? A.text(x, 380, `速率 ${v}`, { size: 25, fill: C.soft }) : "");
      });
      return g + D.line(260, 30, 260, 390, "rgba(255,255,255,.2)", 3, 'stroke-dasharray="8 8"') + (s.on === k || s.ok[k] ? "" : `<g data-act="drop">${D.rect(160, 366, 200, 62, C.orange, { r: 18, s: "#fff", sw: 4 })}${A.text(260, 408, "一起放手", { size: 32, fill: C.ink })}</g>`);
    },
    anim: (s) => s.on === k,
    hand: () => [310, 410, 0, -10],
    tasks: (s) => [["兩邊一起放手", Boolean(s.ok[k])]],
    panel: (s) => H.btn(s.ok[k] ? "再放一次" : "一起放手", "drop", null, { kind: s.ok[k] ? "" : "orange", disabled: Boolean(s.on) }),
  });

  define({
    show: true,
    id: "g9-1-exp-3-2-a",
    code: "CH3 · 3-2A",
    title: "探究實作｜動能大驚奇",
    subtitle: "對應講義 P.79–80｜哪一本書掉到手上比較痛？",
    state: () => ({ on: "", p: 0, ok: {} }),
    watch: ["drop"],
    steps: [
      mk("mass", { name: "比輕重", ask: "一樣高，哪本打到手比較痛？", guess: { opts: ["薄的書", "厚的書", "一樣痛"], right: 1, why: "掉到手上時一樣快，但厚的書質量大，動能也大。" }, done: "一樣快，<b>越重</b>動能越大" }),
      mk("speed", { name: "比快慢", ask: "速率變 2 倍，動能變幾倍？", guess: { opts: ["2 倍", "4 倍", "一樣"], right: 1, why: "動能和速率的平方成正比，2×2＝4 倍。" }, done: "速率 2 倍，動能變成 <b>4 倍</b>" }),
      mk("high", { name: "比高低", ask: "同一本書，從哪裡放比較痛？", guess: { opts: ["低的地方", "高的地方", "一樣痛"], right: 1, why: "越高，掉到手上時的速率越快，動能就越大。" }, done: "越高，掉下來<b>越快</b>，動能越大" }),
    ],
    onStep(s) { s.on = ""; },
    tick(s, dt) { if (s.on) { s.p = Math.min(1, s.p + dt / 1.1); if (s.p >= 1) { s.ok[s.on] = true; s.on = ""; return true; } } return false; },
    acts: { drop(s) { if (!s.on) { s.on = ["mass", "speed", "high"][s.step]; s.ok[s.on] = false; s.p = 0; } } },
    quiz: [
      { q: "動能的大小，和哪兩件事有關？", opts: ["質量和速率", "顏色和頁數"], a: 0, why: "越重、越快，動能越大。", hint: "回想步驟 1 和步驟 2。" },
      { q: "速率變成 2 倍，動能變成幾倍？", opts: ["2 倍", "4 倍"], a: 1, why: "動能和速率的平方成正比。", hint: "回步驟 2，比較 2.4 和 9.6。", at: 1 },
      { q: "哪一種車比較難停下來？", opts: ["又重又快的砂石車", "慢慢騎的腳踏車"], a: 0, why: "質量大、速率快，動能很大，煞車要很長的距離。", hint: "誰的動能比較大？" },
    ],
    win: "動能的單位是焦耳，和功一樣。",
  });
})(window);
