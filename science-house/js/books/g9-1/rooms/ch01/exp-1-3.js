/**
 * exp-1-3.js｜1-3 探究實作：打點計時器與運動圖形（講義 P.18–21）｜看圖動手版
 * 小車拉紙帶，看點的距離 → 改打點的快慢 → 幫四條紙帶找出對的運動
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const MO = { rest: ["不動", 0, 0, "點都<b>疊在一起</b>"], slow: ["慢穩", 1.6, 0, "點一樣遠，而且<b>很密</b>"], fast: ["快穩", 3.4, 0, "點一樣遠，而且<b>很寬</b>"], acc: ["越來越快", 0.5, 0.75, "點的距離<b>越來越寬</b>"], dec: ["越來越慢", 4, -0.75, "點的距離<b>越來越窄</b>"] };
  const END = 4.5;
  const X = (k, t) => MO[k][1] * t + 0.5 * MO[k][2] * t * t;
  const V = (k, t) => MO[k][1] + MO[k][2] * t;
  const PX = 25;
  /** 紙帶：打點器在左邊，小車往右拉 */
  const tape = (k, f, t, y) => {
    const x = X(k, t) * PX;
    let g = D.rect(20, y - 26, 72 + x + 14, 52, "#fff6e4", { r: 4, s: "#c9b48a", sw: 2 });
    const n = Math.floor(t * f + 1e-6);
    for (let i = n; i >= 0; i -= 1) g += D.circle(72 + x - X(k, i / f) * PX, y, 8, i ? C.ink : C.orange, i ? undefined : { s: C.ink, sw: 2 });
    return g + D.rect(46, y - 62, 52, 32, "#33424d", { r: 6, s: "#dcebf5", sw: 3 }) + D.rect(67, y - 32, 10, 18, "#dcebf5", { r: 2 }) + P.cart(72 + x + 40, y + 42, "", C.teal, 72);
  };
  const mini = (x, name, col, f, t) => {
    let d = "";
    for (let i = 0; i <= 24; i += 1) { const q = (i / 24) * t; d += `${i ? "L" : "M"} ${D.n1(x + 12 + (q / END) * 134)} ${D.n1(296 - f(q) * 62)} `; }
    return D.rect(x, 208, 160, 110, "rgba(255,255,255,.07)", { r: 12 }) + D.line(x + 12, 296, x + 150, 296, C.soft, 2) + D.path(d, col, 5) + A.text(x + 80, 234, name, { size: 23, fill: col });
  };
  const go = (s) => { s.t = 0; s.on = true; };
  const FR = [["0.5", "0.5 次"], ["1", "1 次"], ["2", "2 次"]];
  const TP = [["甲", [450, 385, 330, 285, 250, 225, 208]], ["乙", [450, 415, 380, 345, 310, 275, 240]], ["丙", [450, 434, 410, 376, 332, 276, 208]], ["丁", [450, 396, 342, 288, 234, 180, 126]]];
  const cfg = {
    tags: [["acc", "越來越快"], ["dec", "越來越慢"], ["fast", "快又穩"], ["slow", "慢又穩"]],
    zones: [["dec", "點的距離<b>越來越窄</b>"], ["slow", "點一樣遠，但是<b>比較密</b>"], ["acc", "點的距離<b>越來越寬</b>"], ["fast", "點一樣遠，而且<b>比較寬</b>"]].map(([k, why], i) => ({ k, r: [0, 4 + i * 88, 520, 88], at: [120, 66 + i * 88], name: TP[i][0], why })),
    size: 25,
  };

  define({
    show: true,
    id: "g9-1-exp-1-3",
    code: "CH1 · 1-3",
    title: "探究實作｜打點計時器",
    subtitle: "對應講義 P.18–21｜看紙帶上的點，就知道車子怎麼跑",
    state: () => ({ k: "slow", f: "2", t: 0, on: false, seen: {}, fs: {}, tape: P.newMatch(cfg) }),
    watch: ["mode", "freq"],
    steps: [
      {
        name: "拉紙帶",
        ask: "車子越跑越快，點會怎樣？",
        guess: { opts: ["越來越寬", "越來越密", "一樣寬"], right: 0, why: "每一點的時間都一樣。跑得越快，同樣的時間走得越遠，點就越寬。" },
        say: (s) => (s.on ? "每隔<b>一樣的時間</b>打一個點" : s.seen[s.k] ? MO[s.k][3] : "點下面的<b>跑法</b>，看紙帶上的點"),
        svg: (s) => A.defs + A.table(158) + tape(s.k, 2, s.t, 108) + mini(8, "位置", C.teal, (q) => X(s.k, q) / 15.3, s.t) + mini(180, "速度", C.orange, (q) => V(s.k, q) / 4.2, s.t) + mini(352, "加速度", "#ffd84a", () => MO[s.k][2] / 1.6, s.t) + P.chips("mode", Object.keys(MO).map((k) => [k, MO[k][0].replace("越來", "")]), s.on || s.seen[s.k] ? s.k : "", s.seen, 352, { size: 25, h: 68 }),
        anim: (s) => s.on,
        hand: (s) => (Object.keys(s.seen).length ? [600, 600, 0, 0] : [378, 396, 0, -10]),
        tasks: (s) => [[`看過 4 種跑法（${Math.min(4, Object.keys(s.seen).length)}/4）`, Object.keys(s.seen).length >= 4]],
        panel: (s) => `<div class="kit-three">${Object.keys(MO).map((k) => H.btn(`${s.seen[k] ? "✓ " : ""}${MO[k][0]}`, "mode", k, { active: s.k === k && (s.on || s.seen[k]) })).join("")}</div>`,
      },
      {
        name: "打點快慢",
        ask: "同樣的車速，打點變快會怎樣？",
        guess: { opts: ["點變寬", "點變密", "沒有不同"], right: 1, why: "兩點之間的時間變短，車子走得比較少，所以點變密。" },
        say: (s) => (s.on ? "看點和點<b>隔多遠</b>" : s.fs[s.f] ? `每秒打 ${s.f} 次，隔 <b>${1 / s.f} 秒</b>一點` : "點下面，改<b>每秒打幾次</b>"),
        svg: (s) => A.defs + A.table(238) + tape("fast", Number(s.f), s.t, 188) + A.text(260, 76, "車速都一樣", { size: 28 }) + A.text(260, 322, "每秒打幾次點？", { size: 27, fill: C.soft }) + P.chips("freq", FR, s.on || s.fs[s.f] ? s.f : "", s.fs, 344, { size: 30, h: 76 }),
        anim: (s) => s.on,
        hand: (s) => (Object.keys(s.fs).length ? [600, 600, 0, 0] : [90, 398, 0, -10]),
        tasks: (s) => [[`比較 3 種快慢（${Object.keys(s.fs).length}/3）`, Object.keys(s.fs).length >= 3]],
        panel: (s) => `<div class="kit-three">${FR.map(([v, n]) => H.btn(`${s.fs[v] ? "✓ " : ""}每秒 ${n}`, "freq", v)).join("")}</div>`,
      },
      P.match("tape", cfg, {
        name: "四條紙帶",
        ask: "四條紙帶，車子各是怎麼跑的？",
        first: "橘點<b>最早</b>打。從右往左看距離",
        done: "看<b>點的距離</b>，就知道跑得快或慢",
        task: "貼好四條紙帶",
        draw: () => A.defs + TP.map(([n, pts], i) => D.rect(56, 10 + i * 88, 456, 38, "#fff6e4", { r: 4, s: "#c9b48a", sw: 2 }) + A.text(28, 38 + i * 88, n, { size: 30 }) + pts.map((p, j) => D.circle(488 - (450 - p) * 1.28, 29 + i * 88, 8, j ? C.ink : C.orange, j ? undefined : { s: C.ink, sw: 2 })).join("") + A.text(486, 72 + i * 88, i ? "" : "最早", { size: 22, a: "end", fill: C.orange })).join(""),
      }),
    ],
    onStep(s) { s.on = false; s.t = 0; if (s.step === 1) s.f = "2"; },
    tick(s, dt) {
      if (!s.on) return false;
      s.t = Math.min(END, s.t + dt * 2);
      if (s.t < END) return false;
      s.on = false;
      if (s.step === 0) s.seen[s.k] = true; else s.fs[s.f] = true;
      return true;
    },
    acts: Object.assign({ mode(s, k) { s.k = k; go(s); }, freq(s, v) { s.f = String(v); go(s); } }, P.matchActs("tape", cfg)),
    quiz: [
      { q: "點和點都一樣遠，車子是怎麼跑的？", opts: ["速度固定不變", "越來越快"], a: 0, why: "一樣的時間走一樣的距離，就是等速度。", hint: "回步驟 1，看「快穩」的點。", at: 0 },
      { q: "速度圖是一條平平的線，加速度是多少？", opts: ["0", "越來越大"], a: 0, why: "速度沒有改變，加速度就是 0。", hint: "加速度是「速度的改變」。" },
      { q: "點的距離越來越窄，表示？", opts: ["越跑越快", "越跑越慢"], a: 1, why: "一樣的時間，走的距離越來越短。", hint: "從最早的橘點開始看。", at: 2 },
    ],
    win: "一條紙帶，就把車子的一舉一動記下來了。",
  });
})(window);
