/**
 * exp-2-3.js｜2-3 探究實作：醃蘿蔔（講義 P.40–41）｜看圖動手版
 * 把蘿蔔放進四種環境 → 拖時鐘等 20 分鐘 → 放大看水往哪裡跑
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  // 名稱、20 分鐘後的質量變化、彎曲、手感
  const GP = [["沒加東西", -0.1, 0, "幾乎沒變", "#9eb8c7"], ["加食鹽", -1.3, 1, "變軟，還出水", C.orange], ["加清水", 0.5, 0, "變硬、變胖", C.teal], ["加鹽水", -1.1, 0.9, "變軟、能彎曲", "#ff8f78"]];
  const X = [68, 196, 324, 452];
  const HOME = [260, 74];
  const m = (s, i) => 5 + (GP[i][1] * s.min) / 20;
  const inn = (s) => Object.keys(s.put).length;
  /** 蘿蔔條：b 彎曲 0~1，k 大小 */
  const radish = (x, y, b, k) => `<g transform="translate(${D.n1(x)} ${D.n1(y)}) scale(${D.n1(k * 100) / 100})">${D.path(`M -40 0 Q 0 ${D.n1(b * 46)} 40 0`, "#c9b48a", 34, { extra: 'stroke-linecap="round"' })}${D.path(`M -40 0 Q 0 ${D.n1(b * 46)} 40 0`, "#fdf8ea", 28, { extra: 'stroke-linecap="round"' })}${D.path(`M -36 -6 Q 0 ${D.n1(b * 46 - 6)} 36 -6`, "#fff", 5, { extra: 'opacity=".9"' })}</g>`;
  const cup = (i, s) => {
    const x = X[i];
    const wet = i > 1;
    let g = "";
    if (wet) g += A.water(x - 50, 100, 262, 372, i === 3 ? "rgba(170,215,225,.7)" : undefined) + A.glass(x - 50, 100, 220, 372);
    else g += `<ellipse cx="${x}" cy="350" rx="60" ry="20" fill="rgba(220,235,245,.25)" stroke="#dcebf5" stroke-width="4"/>` + (i === 1 && s.min > 3 ? `<ellipse cx="${x}" cy="352" rx="${20 + s.min * 1.6}" ry="${8 + s.min * 0.4}" fill="#4db9ee" opacity=".7"/>` : "");
    return g;
  };
  const salt = (i, x, y) => (i === 1 || i === 3 ? [[-34, -16], [-12, -24], [14, -20], [34, -12], [-22, 14], [6, 18], [28, 12]].map(([a, b]) => D.rect(x + a, y + b, 7, 7, "#fff", { r: 1, s: "#9fb4c0", sw: 1 })).join("") : "");

  define({
    show: true,
    id: "g7-1-exp-2-3",
    code: "CH2 · 2-3",
    title: "探究實作｜醃蘿蔔",
    subtitle: "對應講義 P.40–41｜蘿蔔碰到鹽為什麼會變軟？水跑到哪裡去了？",
    state: () => ({ put: {}, min: 0, env: "water", seen: {} }),
    steps: [
      {
        name: "放蘿蔔",
        ask: "放 20 分鐘，哪一條會變軟？",
        guess: { opts: ["加清水的", "加食鹽和加鹽水的", "四條都會"], right: 1, why: "鹽讓蘿蔔裡的水跑出來，所以變軟。" },
        say: (s) => (inn(s) === 4 ? "四條一樣大，都是 <b>5.0 g</b>" : "把<b>蘿蔔條</b>拖進四個容器"),
        svg: (s) => {
          let g = A.defs + A.table(386);
          GP.forEach((q, i) => { g += (s.put[i] && i < 2 ? "" : "") + cup(i, s) + (s.put[i] ? radish(X[i], i < 2 ? 336 : 322, 0, 0.92) + salt(i, X[i], i < 2 ? 336 : 322) : `<g data-act="put" data-v="${i}">${A.hit(X[i] - 60, 220, 120, 160)}</g>`) + A.text(X[i], 430, q[0], { size: 25, fill: q[4] }); });
          if (inn(s) < 4) g += A.item(s, "bar", HOME, [116, 60], (x, y) => radish(x, y, 0, 1)) + A.text(260, 150, `還有 ${4 - inn(s)} 條，每條 5.0 g`, { size: 24, fill: C.soft });
          else g += A.tag(260, 90, "4 條都放好了", "teal", { size: 28 });
          return g;
        },
        hand: () => [264, 96, -190, 200],
        drags: { bar: A.drop("bar", HOME, X.map((x) => [x - 64, 180, 128, 240]), (s, i) => { s.put[i] = true; }) },
        tasks: (s) => [[`放進四個容器（${inn(s)}/4）`, inn(s) === 4]],
        panel: (s) => H.row(...[0, 1].map((i) => H.btn(GP[i][0], "put", i, { active: Boolean(s.put[i]) }))) + H.row(...[2, 3].map((i) => H.btn(GP[i][0], "put", i, { active: Boolean(s.put[i]) }))),
      },
      {
        name: "等 20 分鐘",
        ask: "蘿蔔會變重，還是變輕？",
        guess: { opts: ["都變輕", "都變重", "加清水變重，加鹽變輕"], right: 2, why: "清水組的水跑進細胞，變重變硬；加鹽的水跑出細胞，變輕變軟。" },
        say: (s) => (s.min >= 20 ? "清水組<b>變重</b>，加鹽的兩組<b>變輕</b>" : `拖下面的<b>時鐘</b>，現在 ${s.min} 分鐘`),
        svg: (s) => {
          const p = s.min / 20;
          let g = A.defs;
          GP.forEach((q, i) => {
            const y = i < 2 ? 336 : 322;
            const dy = -96;
            g += `<g transform="translate(0 ${dy})">${cup(i, s)}${radish(X[i], y - q[2] * p * 14, q[2] * p, 0.92 * (1 + q[1] * p * 0.12))}${salt(i, X[i], y)}</g>`;
            const d = q[1] * p;
            g += A.tag(X[i], 44, `${m(s, i).toFixed(1)} g`, Math.abs(d) < 0.15 ? null : d > 0 ? "teal" : "orange", { size: 28, w: 112 }) + A.text(X[i], 322, q[0], { size: 25, fill: q[4] });
            if (s.min >= 20) g += A.text(X[i], 102, ["沒變", "變軟", "變硬", "變軟"][i], { size: 27 });
          });
          const kx = 60 + p * 400;
          g += D.line(60, 384, 460, 384, "rgba(255,255,255,.3)", 12) + D.line(60, 384, kx, 384, C.orange, 12) + `<g data-drag="time">${A.hit(kx - 44, 342, 88, 88)}${D.circle(kx, 384, 30, C.paper, { s: C.orange, sw: 6 })}${D.line(kx, 384, kx, 366, C.ink, 5)}${D.line(kx, 384, kx + 13, 384, C.ink, 5)}</g>`;
          return g + (s.min < 18 ? A.text(494, 392, "20", { size: 25, fill: C.soft }) : "");
        },
        hand: () => [64, 396, 180, 0],
        drags: { time: { move(s, x) { s.min = Math.max(0, Math.min(20, Math.round((x - 60) / 20))); if (s.min >= 20) s.full = true; } } },
        sub: (s) => H.table(["", "開始", "現在", "摸起來"], GP.map((q, i) => [q[0], "5.0 g", `${m(s, i).toFixed(1)} g`, s.min >= 20 ? q[3] : "—"])),
        tasks: (s) => [["等到 20 分鐘", Boolean(s.full)]],
        panel: (s) => H.slider(s, "min", "經過時間", 0, 20, 1, " 分"),
      },
      {
        name: "放大看細胞",
        ask: "水會往哪一邊跑？",
        guess: { opts: ["往鹽多的地方跑", "往鹽少的地方跑", "不會動"], right: 0, why: "水會往「水比較少、鹽比較多」的那一邊移動，這就是滲透作用。" },
        say: (s) => (s.env === "water" ? "泡清水：水<b>跑進</b>細胞，細胞變飽滿" : "泡鹽水：水<b>跑出</b>細胞，細胞膜縮起來"),
        svg: (s) => {
          const w = s.env === "water";
          const k = Math.min(1, s.mt / 2);
          const z = w ? 0.86 + 0.14 * k : 1 - 0.34 * k;
          let g = A.defs + D.rect(8, 8, 504, 320, w ? "rgba(77,185,238,.28)" : "rgba(170,215,225,.28)", { r: 20 }) + D.rect(108, 48, 304, 240, "rgba(160,205,120,.22)", { r: 22, s: "#9ccf72", sw: 12 });
          g += `<ellipse cx="260" cy="168" rx="${D.n1(142 * z)}" ry="${D.n1(110 * z)}" fill="#e9f7d9" stroke="#e0a34d" stroke-width="5"/><ellipse cx="260" cy="168" rx="${D.n1(104 * z * z)}" ry="${D.n1(78 * z * z)}" fill="#8fdcff" opacity=".85"/>` + A.text(260, 177, "細胞", { size: 27, fill: C.ink });
          for (let i = 0; i < 12; i += 1) {
            const a = (i * Math.PI) / 6 + 0.2;
            let q = (s.t * 0.4 + D.rnd(i, 3)) % 1;
            if (w) q = 1 - q;
            const r = 0.5 + q * 0.62;
            g += D.circle(260 + Math.cos(a) * 232 * r, 168 + Math.sin(a) * 146 * r, 8, "#2f9be0", { s: "#fff", sw: 2 });
          }
          if (!w) g += [[40, 60], [70, 210], [36, 290], [470, 70], [448, 180], [480, 270], [250, 26], [330, 306], [170, 308]].map(([x, y]) => D.rect(x, y, 12, 12, "#fff", { r: 2 })).join("");
          [["water", "泡清水", 22], ["salt", "泡鹽水", 268]].forEach(([v, n, x]) => { const on = s.env === v; g += `<g data-act="env" data-v="${v}">${D.rect(x, 346, 230, 78, on ? C.orange : "rgba(255,255,255,.1)", { r: 18, s: "#fff", sw: on ? 5 : 3 })}${A.text(x + 115, 396, `${s.seen[v] ? "✓ " : ""}${n}`, { size: 31, fill: on ? C.ink : "#fff" })}</g>`; });
          return g;
        },
        anim: () => true,
        hand: (s) => (s.env === "water" ? [390, 396, 0, -12] : [600, 600, 0, 0]),
        tasks: (s) => [["看泡清水的細胞", Boolean(s.seen.water)], ["看泡鹽水的細胞", Boolean(s.seen.salt)]],
        panel: (s) => H.row(H.btn("泡清水", "env", "water", { active: s.env === "water" }), H.btn("泡鹽水", "env", "salt", { active: s.env === "salt" })),
      },
    ],
    onStep(s) { if (s.step === 2) { s.seen[s.env] = true; s.mt = 0; } },
    onInput(s) { if (s.min >= 20) s.full = true; },
    tick(s, dt) { s.mt = (s.mt || 0) + dt; return false; },
    acts: { put(s, i) { s.put[i] = true; }, env(s, v) { s.env = v; s.seen[v] = true; s.mt = 0; } },
    quiz: [
      { q: "蘿蔔變軟，是因為細胞裡的什麼變少了？", opts: ["水分", "食鹽", "葉綠素"], a: 0, why: "水跑出細胞，蘿蔔就變軟、變輕。", hint: "培養皿裡多出來的是什麼？", at: 1 },
      { q: "水會往哪一種環境移動？", opts: ["水比較多的地方", "水比較少的地方", "和水多少沒關係"], a: 1, why: "水往水比較少的一邊移動。", hint: "鹽水裡的水，比細胞裡多還是少？" },
      { q: "換個說法，水會往食鹽比較多還是比較少的地方移動？", opts: ["食鹽比較多", "食鹽比較少"], a: 0, why: "食鹽多的地方，水就比較少。", hint: "加鹽的蘿蔔，水往外跑還是往內跑？" },
      { q: "泡清水的植物細胞為什麼不會破掉？", opts: ["有細胞壁保護", "水進不去", "細胞膜很厚"], a: 0, why: "細胞壁很堅固，細胞吸飽水也不會破。", hint: "圖上最外面那層綠色的框是什麼？" },
    ],
    win: "下次看到醃小黃瓜，你就知道水從哪裡來了。",
  });
})(window);
