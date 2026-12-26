/**
 * exp-4-2.js｜4-2 探究實作：凸面鏡與凹面鏡的成像性質（講義 P.32–33）｜看圖動手版
 * 平行光射向凹面鏡和凸面鏡 → 拖玩偶由近到遠，看鏡子裡的像
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const F = 20;
  const mag = (s) => (s.mir === "cc" ? F / (F - s.d) : F / (F + s.d));
  const kind = (s) => {
    if (s.mir === "cv") return ["正立", "縮小", "虛像", "cv"];
    if (Math.abs(s.d - F) < 1.5) return ["", "", "看不清楚", "f"];
    if (s.d < F) return ["正立", "放大", "虛像", "near"];
    if (Math.abs(s.d - 2 * F) < 1) return ["倒立", "相等", "實像", "eq"];
    return s.d < 2 * F ? ["倒立", "放大", "實像", "mid"] : ["倒立", "縮小", "實像", "far"];
  };
  const doll = (x, y, k, flip, op) => `<g transform="translate(${D.n1(x)} ${D.n1(y)}) scale(${D.n1(k * 100) / 100} ${D.n1((flip ? -k : k) * 100) / 100})" opacity="${op || 1}">${D.path("M -15 -52 L -20 -74 L -5 -60 M 15 -52 L 20 -74 L 5 -60", "#c77f3e", 3, { fill: "#f2a65a" })}${D.circle(0, -42, 21, "#f2a65a", { s: "#c77f3e" })}${D.circle(-7, -45, 3, "#3a2a20")}${D.circle(7, -45, 3, "#3a2a20")}${D.path("M -5 -35 q 5 5 10 0", "#3a2a20", 2)}${D.rect(-14, -22, 28, 24, "#4a8fb8", { r: 8 })}</g>`;
  /** 鏡面：x 是鏡心，高度 y1~y2；cv 為凸面鏡（反射面都朝左） */
  function mirror(x, y1, y2, cv) {
    const b = cv ? -34 : 34;
    const m = (y1 + y2) / 2;
    const p = (d) => `M ${x + d - b / 2} ${y1} Q ${x + d + b / 2} ${m} ${x + d - b / 2} ${y2}`;
    return D.path(p(7), "#6d828e", 13) + D.path(p(0), "#e9fbff", 7);
  }
  const MX = 474; // 步驟 2 的鏡子
  const K = 5.6;
  const DX = (d) => MX - 16 - d * K;
  function see(s) {
    s.seen[kind(s)[3]] = true;
    if (s.mir === "cv") { if (s.d <= 15) s.seen.cvN = true; if (s.d >= 55) s.seen.cvF = true; }
  }

  define({
    show: true,
    id: "g8-1-exp-4-2",
    code: "CH4 · 4-2",
    title: "探究實作｜凹面鏡與凸面鏡的成像",
    subtitle: "對應講義 P.32–33｜三道平行光會怎麼走？鏡子裡的玩偶是正是倒？",
    state: () => ({ mir: "cc", light: false, l: {}, d: 10, seen: {} }),
    watch: ["light"],
    steps: [
      {
        name: "平行光",
        ask: "平行光照到凹面鏡，會往哪裡跑？",
        guess: { opts: ["集中到一點", "往外散開", "直直反射回來"], right: 0, why: "凹面鏡讓光會聚在焦點，太陽爐就是這樣。凸面鏡剛好相反，讓光散開。" },
        say: (s) => (!s.light ? "點<b>手電筒</b>，打開三道平行光" : s.mir === "cc" ? `凹面鏡：反射光<b>集中到焦點</b>${s.l.cv ? "" : "。換凸面鏡看看"}` : `凸面鏡：反射光<b>往外散開</b>${s.l.cc ? "" : "。換凹面鏡看看"}`),
        svg: (s) => {
          const cc = s.mir === "cc";
          const [x, cy] = [430, 200];
          let g = A.defs + D.line(20, cy, 506, cy, "rgba(255,255,255,.3)", 2.5, 'stroke-dasharray="9 8"') + mirror(x, 50, 350, !cc);
          const fx = cc ? 262 : 498;
          if (s.light) {
            [-90, 0, 90].forEach((dy) => {
              const hx = x + (dy ? (cc ? -5 : 5) : cc ? 0 : -1);
              g += D.arrow(110, cy + dy, 230, cy + dy, "#ffe07a", 5) + D.line(230, cy + dy, hx, cy + dy, "#ffe07a", 5);
              if (cc) { const t = dy ? 1.85 : 1.7; g += D.arrow(hx, cy + dy + (dy ? 0 : 9), hx + (fx - hx) * t, cy + dy - dy * t + (dy ? 0 : 9), C.orange, 5); } else if (dy) { const m = dy / (fx - hx); g += D.arrow(hx, cy + dy, hx - 74, cy + dy + m * 74, C.orange, 5) + D.line(hx, cy + dy, fx, cy, C.orange, 3, 'stroke-dasharray="7 7"'); } else g += D.arrow(hx, cy + 9, hx - 150, cy + 9, C.orange, 5);
            });
            g += D.circle(fx, cy, 10, "#fff", { s: C.ink, sw: 3 }) + A.tag(cc ? 262 : 448, cc ? 266 : 262, cc ? "焦點" : "虛焦點", "orange", { size: 25 });
          }
          g += `<g data-act="light">${A.hit(0, 80, 110, 240)}${D.rect(22, cy - 104, 70, 208, s.light ? "#ffe07a" : "#4a6473", { r: 16, s: C.ink, sw: 4 })}${D.rect(8, cy - 30, 20, 60, "#6d828e", { r: 6, s: C.ink, sw: 4 })}${A.text(57, cy + 9, s.light ? "亮" : "開", { size: 28, fill: s.light ? C.ink : "#fff" })}</g>`;
          return g + A.text(300, 34, cc ? "凹面鏡" : "凸面鏡", { size: 28 }) + D.line(60, 404, 100, 404, "#ffe07a", 6) + A.text(112, 412, "射進來的光", { a: "start", size: 24 }) + D.line(290, 404, 330, 404, C.orange, 6) + A.text(342, 412, "反射光", { a: "start", size: 24 });
        },
        hand: () => [60, 212, 0, -12],
        tasks: (s) => [["看凹面鏡的反射光", Boolean(s.l.cc)], ["看凸面鏡的反射光", Boolean(s.l.cv)]],
        panel: (s) => H.pick(s, "mir", [["cc", `${s.l.cc ? "✓ " : ""}凹面鏡`], ["cv", `${s.l.cv ? "✓ " : ""}凸面鏡`]]) + H.btn("打開平行光", "light", null, { kind: "orange", disabled: s.light }),
      },
      {
        name: "鏡中的像",
        ask: (s) => (s.guessed[1] === undefined ? "一直往後退，凹面鏡裡的像會？" : s.mir === "cc" ? "凹面鏡裡的像，怎麼變？" : "凸面鏡裡的像，怎麼變？"),
        guess: { opts: ["一直是正的", "突然倒過來"], right: 1, why: "超過焦點就倒過來。凸面鏡不管遠近，都是正立縮小。" },
        say: (s) => { const [a, b, c, k] = kind(s); return k === "f" ? "剛好在焦點上，<b>一片模糊</b>" : `離鏡子 ${s.d} cm：<b>${a}${b}</b>的${c}`; },
        svg: (s) => {
          const [a, b, , k] = kind(s);
          const m = mag(s);
          const cv = s.mir === "cv";
          const [cx, cy] = [214, 140];
          let g = A.defs + D.circle(cx, cy, 128, "#22485c", { s: "#b3c4cd", sw: 13 }) + D.circle(cx, cy, 122, "none", { s: "#fff", sw: 2 }) + `<clipPath id="mir42"><circle cx="${cx}" cy="${cy}" r="121"/></clipPath><g clip-path="url(#mir42)">`;
          const size = Math.min(3.4, Math.abs(m) * 1.25);
          if (k === "f") g += doll(cx, cy + 90, 3.6, false, 0.18);
          else g += doll(cx, cy + (m > 0 ? 1 : -1) * size * 32, size, m < 0);
          g += "</g>" + A.text(424, 42, "鏡子裡", { size: 25, fill: C.soft }) + (k === "f" ? A.tag(424, 92, "模糊", "orange", { size: 28 }) : A.tag(424, 92, a, "orange", { size: 28 }) + A.tag(424, 146, b, "orange", { size: 28 }));
          g += A.table(410) + mirror(MX, 290, 404, cv);
          if (!cv) [[F, "焦點"], [2 * F, "2 倍"]].forEach(([d, n]) => { g += D.line(DX(d) + 16, 400, DX(d) + 16, 418, C.teal, 4) + A.text(DX(d) + 16, 438, n, { size: 21, fill: C.teal }); });
          const x = DX(s.d);
          return g + `<g data-drag="doll">${A.hit(x - 38, 300, 76, 120)}${doll(x, 408, 1.15)}</g>`;
        },
        hand: (s) => [DX(s.d), 370, -130, 0],
        drags: { doll: { start: see, move(s, x) { s.d = Math.max(5, Math.min(70, Math.round((MX - 16 - x) / K))); see(s); } } },
        sub: (s) => H.table(["凹面鏡", "凸面鏡"], [[[["near", "正立放大"], ["mid", "倒立放大"], ["eq", "倒立相等"], ["far", "倒立縮小"]].filter(([k]) => s.seen[k]).map((x) => x[1]).join("、") || "—", s.seen.cv ? "正立縮小" : "—"]]),
        tasks: (s) => [["凹面鏡：找到正立放大", Boolean(s.seen.near)], ["凹面鏡：找到倒立放大", Boolean(s.seen.mid)], ["凹面鏡：找到倒立縮小", Boolean(s.seen.far)], ["凸面鏡：由近到遠看一遍", Boolean(s.seen.cvN && s.seen.cvF)]],
        panel: (s) => H.pick(s, "mir", [["cc", "凹面鏡"], ["cv", "凸面鏡"]]) + H.slider(s, "d", "玩偶到鏡子", 5, 70, 1, " cm"),
      },
    ],
    onStep(s) { if (s.step === 1) { s.mir = "cc"; see(s); } },
    onInput(s, k) {
      if (k === "mir") s.light = false;
      if (s.step === 1) see(s);
    },
    acts: { light(s) { s.light = true; s.l[s.mir] = true; } },
    quiz: [
      { q: "平行光射向凹面鏡，反射光會？", opts: ["會聚", "發散", "全部被吸收"], a: 0, why: "會聚在焦點上。", hint: "看步驟 1 橘色的線。" },
      { q: "凸面鏡看到的像是？", opts: ["倒立放大", "正立縮小", "有時正立有時倒立"], a: 1, why: "不管遠近，都是正立縮小的虛像。", hint: "把玩偶從近移到遠，有倒過來過嗎？" },
      { q: "山路轉彎處要看到更大的範圍，應該裝？", opts: ["凹面鏡", "平面鏡", "凸面鏡"], a: 2, why: "像縮小了，同一面鏡子就能裝進更多景物。", hint: "哪一種鏡子的像一定會縮小？" },
      { q: "手電筒的燈泡放在凹面鏡的焦點上，反射光會？", opts: ["變成平行光射出", "會聚成一點", "往後面跑"], a: 0, why: "光的路徑可以倒過來走，這是光的可逆性。", hint: "把步驟 1 的光線方向反過來想。" },
    ],
    win: "拿一支亮亮的湯匙，正反面都照照看！",
  });
})(window);
