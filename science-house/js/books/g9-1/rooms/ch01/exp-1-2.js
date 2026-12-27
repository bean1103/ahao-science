/**
 * exp-1-2.js｜1-2 探究實作：位置-時間關係圖（講義 P.9–11）｜看圖動手版
 * 看人走路畫出 X-t 圖 → 自己拖著人走，畫一張自己的圖
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const M = [
    ["m1", "往右走", [[0, 0], [16, 8]], "直線往上斜，速度<b>固定</b>"],
    ["m2", "經過原點", [[0, -4], [16, 4]], "線碰到 0，就是<b>通過原點</b>"],
    ["m3", "走完停住", [[0, 0], [8, 6], [16, 6]], "後半段是平的，代表<b>靜止</b>"],
    ["m4", "回頭一次", [[0, 6], [8, -2], [16, 4]], "一個尖角，代表<b>折返 1 次</b>"],
    ["m5", "回頭兩次", [[0, 0], [5, 5], [11, -3], [16, 3]], "兩個尖角，代表<b>折返 2 次</b>"],
    ["m6", "都不動", [[0, 3], [16, 3]], "整條都是平的，<b>一直沒動</b>"],
  ];
  const cur = (s) => M.find((m) => m[0] === s.m);
  const at = (pts, t) => { for (let i = 1; i < pts.length; i += 1) if (t <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]); } return pts[pts.length - 1][1]; };
  const LX = (x) => 90 + (x + 4) * 34;
  const GY = (x) => 194 - x * 21;
  /** 上面是 X-t 圖，下面是走路的路線；tm 是時間軸的長度 */
  const scene = (pts, tm, x, walk, drag) => {
    const GX = (t) => 78 + (t / tm) * 420;
    let g = A.defs + D.rect(78, 18, 420, 262, "rgba(255,255,255,.05)", { r: 0 });
    [-4, 0, 4, 8].forEach((v) => { g += D.line(78, GY(v), 498, GY(v), v ? "rgba(255,255,255,.18)" : "#ffd84a", v ? 1.5 : 3) + A.text(68, GY(v) + 8, v, { size: 23, a: "end", fill: v ? C.soft : "#ffd84a" }); });
    g += [0, 1, 2, 3, 4].map((i) => A.text(GX((tm / 4) * i), 304, `${(tm / 4) * i}`, { size: 22, fill: C.soft })).join("") + A.text(90, 42, "位置", { size: 23, a: "start", fill: C.teal });
    if (pts.length > 1) g += D.path("M " + pts.map(([t, v]) => `${D.n1(GX(t))} ${D.n1(GY(v))}`).join(" L "), C.teal, 7, { extra: 'stroke-linejoin="round" stroke-linecap="round"' });
    if (pts.length) { const [t, v] = pts[pts.length - 1]; g += D.circle(GX(t), GY(v), 10, C.orange, { s: "#fff", sw: 3 }); }
    g += D.line(74, 398, 506, 398, "#dcebf5", 5) + [-4, 0, 4, 8].map((v) => D.line(LX(v), 391, LX(v), 405, v ? "#dcebf5" : "#ffd84a", 5) + A.text(LX(v), 430, v, { size: 23, fill: v ? C.soft : "#ffd84a" })).join("") + A.text(8, 388, "路", { size: 22, a: "start", fill: C.soft });
    return g + `<g ${drag ? 'data-drag="me"' : ""}>${drag ? A.hit(LX(x) - 40, 308, 80, 94) + D.circle(LX(x), 354, 44, "none", { s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' }) : ""}${P.man(LX(x), 396, 0.78, { walk, flip: false, col: C.orange })}</g>`;
  };
  const part = (pts, t) => { const o = pts.filter((p) => p[0] < t); o.push([t, at(pts, t)]); return o; };
  const T9 = 8; // 自己走的秒數
  const start = (s) => { if (!s.rec) { s.rec = true; s.me = [[0, s.x]]; s.tm = 0; s.fin = false; } };

  define({
    show: true,
    id: "g9-1-exp-1-2",
    code: "CH1 · 1-2",
    title: "探究實作｜位置和時間關係圖",
    subtitle: "對應講義 P.9–11｜人在下面走，圖在上面畫",
    state: () => ({ m: "m1", t: 0, on: false, seen: {}, x: 0, rec: false, me: [], tm: 0, fin: false }),
    watch: ["go"],
    steps: [
      {
        name: "看人走路",
        ask: "人站著不動，線會怎麼畫？",
        guess: { opts: ["畫出一條平平的線", "什麼都沒畫", "往上斜的線"], right: 0, why: "時間一直過，位置沒有變，所以線是平的。" },
        say: (s) => (s.on ? "人走到哪，線就<b>畫到哪</b>" : s.seen[s.m] ? cur(s)[3] : "點<b>人</b>，看他走，看線怎麼畫"),
        svg: (s) => `<g data-act="go">${A.hit(0, 0, 520, 440)}${scene(part(cur(s)[2], s.t), 16, at(cur(s)[2], s.t), s.on ? s.t * 5 : 0)}</g>`,
        anim: (s) => s.on,
        hand: (s) => [LX(at(cur(s)[2], 0)) + 8, 376, 0, -10],
        tasks: (s) => [[`看完 3 種走法（${Math.min(3, Object.keys(s.seen).length)}/3）`, Object.keys(s.seen).length >= 3]],
        panel: (s) => `<div class="kit-three">${M.map((m) => H.btn(`${s.seen[m[0]] ? "✓ " : ""}${m[1]}`, "pick", m[0], { active: s.m === m[0] })).join("")}</div>` + H.btn(s.on ? "走路中…" : "開始走", "go", null, { kind: "orange", disabled: s.on }),
      },
      {
        name: "自己走",
        ask: "你來走，畫出一座山，做得到嗎？",
        guess: { opts: ["往右走，再往左走", "一直往右走", "站著不動"], right: 0, why: "往右走線往上，回頭往左走線往下，就變成一座山。" },
        say: (s) => (s.rec ? `拖著人走，還有 <b>${Math.max(0, Math.ceil(T9 - s.tm))} 秒</b>` : s.fin ? "這是<b>你走出來</b>的圖，想再畫就再拖" : "按住<b>人</b>左右拖，放開就是靜止"),
        svg: (s) => scene(s.me, T9, s.x, s.rec ? s.x * 4 : 0, true),
        anim: (s) => s.rec,
        hand: () => [LX(0) + 6, 376, 110, 0],
        drags: { me: { start(s, x) { start(s); s.gx = x; s.v0 = s.x; }, move(s, x) { s.x = Math.max(-4, Math.min(8, s.v0 + (x - s.gx) / 34)); } } },
        tasks: (s) => [["走滿 8 秒，畫出一張圖", Boolean(s.once)]],
        panel: () => H.row(H.btn("← 往左一步", "walk", -1), H.btn("往右一步 →", "walk", 1)),
      },
    ],
    onStep(s) { s.on = false; s.rec = false; },
    tick(s, dt) {
      if (s.on) { s.t = Math.min(16, s.t + dt * 5); if (s.t >= 16) { s.on = false; s.seen[s.m] = true; return true; } }
      if (s.rec) { s.tm = Math.min(T9, s.tm + dt); s.me.push([s.tm, s.x]); if (s.tm >= T9) { s.rec = false; s.fin = true; s.once = true; return true; } }
      return false;
    },
    acts: { pick(s, v) { s.m = v; s.t = 0; s.on = true; }, go(s) { if (!s.on) { s.t = 0; s.on = true; } }, walk(s, v) { start(s); s.x = Math.max(-4, Math.min(8, s.x + v)); } },
    quiz: [
      { q: "哪一種線代表人站著不動？", opts: ["平平的線", "往上斜的線"], a: 0, why: "位置沒有隨時間改變。", hint: "回步驟 1，選「都不動」看看。", at: 0 },
      { q: "怎麼從圖上看出回頭幾次？", opts: ["數一數有幾個尖角", "數一數碰到 0 幾次"], a: 0, why: "線從上升變下降，就是回頭了。", hint: "回步驟 1，比較回頭一次和兩次。", at: 0 },
      { q: "線碰到位置 0，代表什麼？", opts: ["人停下來了", "人通過原點"], a: 1, why: "位置是 0，就是剛好在原點。", hint: "黃色那條線就是原點。" },
      { q: "兩條斜線，哪一條走得比較快？", opts: ["比較陡的", "比較平的"], a: 0, why: "同樣的時間走得比較遠，線就比較陡。", hint: "走很快的時候，線會怎樣？自己走走看。", at: 1 },
    ],
    win: "看一張圖，就知道一個人怎麼走路。",
  });
})(window);
