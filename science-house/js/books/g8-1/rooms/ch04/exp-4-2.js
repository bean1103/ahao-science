/**
 * exp-4-2.js｜4-2 探究實作：凸面鏡與凹面鏡的成像性質（講義 P.32–33）
 * 平行光入射 → 玩偶放在鏡前，由近到遠觀察像
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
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
  const mirror = (x, cv) => D.path(cv ? `M ${x + 22} 40 Q ${x - 26} 140 ${x + 22} 240` : `M ${x - 22} 40 Q ${x + 26} 140 ${x - 22} 240`, "#dff3ff", 7) + D.path(cv ? `M ${x + 30} 40 Q ${x - 18} 140 ${x + 30} 240` : `M ${x - 14} 40 Q ${x + 34} 140 ${x - 14} 240`, "#6f8c9b", 4);

  define({
    id: "g8-1-exp-4-2",
    code: "CH4 · 4-2",
    title: "探究實作｜凹面鏡與凸面鏡的成像",
    subtitle: "對應講義 P.32–33｜三道平行光會怎麼走？鏡子裡的玩偶是正是倒？",
    state: () => ({ mir: "cc", light: false, l: {}, d: 10, seen: {} }),
    steps: [
      {
        name: "平行光", kicker: "步驟 1 · 三道平行光射向鏡面", title: "哪一種鏡子會聚光？",
        round: (s) => (s.mir === "cc" ? "凹面鏡" : "凸面鏡"), premise: (s) => (s.light ? (s.mir === "cc" ? "反射光會聚" : "反射光發散") : "打開光源看看"),
        svg: (s) => {
          const cc = s.mir === "cc";
          const x = 380;
          let g = mirror(x, !cc) + D.line(30, 140, 470, 140, "rgba(255,255,255,.3)", 1.5, 'stroke-dasharray="8 6"');
          const fx = cc ? 250 : 470;
          if (s.light) [-56, 0, 56].forEach((dy) => {
            const hx = cc ? x - (dy ? 8 : -2) : x + (dy ? 8 : -2);
            g += D.arrow(40, 140 + dy, 200, 140 + dy, "#ffd84a", 3) + D.line(200, 140 + dy, hx, 140 + dy, "#ffd84a", 3);
            if (cc) { const t = 1.75; g += D.arrow(hx, 140 + dy, hx + (fx - hx) * t, 140 + dy - dy * t, "#ff8a5c", 3); } else if (dy) { const m = dy / (fx - hx); g += D.arrow(hx, 140 + dy, hx - 170, 140 + dy + m * 170 * 0.9, "#ff8a5c", 3) + D.line(hx, 140 + dy, fx, 140, "#ff8a5c", 2, 'stroke-dasharray="5 5"'); } else g += D.arrow(hx, 134, hx - 150, 134, "#ff8a5c", 3);
          });
          if (s.light) g += D.circle(fx, 140, 6, "#fff") + D.text(fx, cc ? 176 : 172, cc ? "焦點" : "虛焦點", { size: 16 });
          return g + D.text(100, 274, "黃：入射光", { fill: "#ffd84a", size: 16 }) + D.text(240, 274, "橘：反射光", { fill: "#ff8a5c", size: 16 });
        },
        tasks: (s) => [["看凹面鏡的反射光", Boolean(s.l.cc)], ["看凸面鏡的反射光", Boolean(s.l.cv)]],
        panel: (s) => H.pick(s, "mir", [["cc", "凹面鏡"], ["cv", "凸面鏡"]]) + H.btn("🔦 打開三道平行光", "light", null, { kind: "orange", disabled: s.light }) + (s.light ? H.pill(s.mir === "cc" ? "凹面鏡讓平行光會聚在焦點，太陽爐就是這樣加熱的。反過來，把燈放在焦點，就會射出平行光，像手電筒。" : "凸面鏡讓平行光發散，把反射光往鏡後延長，會交在一點。", "success") : ""),
      },
      {
        name: "鏡中的像", kicker: "步驟 2 · 由近到遠移動玩偶", title: "一共能看到幾種不同的像？",
        round: (s) => (s.mir === "cc" ? "凹面鏡（焦距 20 cm）" : "凸面鏡"), premise: (s) => `玩偶離鏡面 ${s.d} cm`,
        svg: (s) => {
          const [a, b, c, k] = kind(s);
          const m = mag(s);
          const cv = s.mir === "cv";
          let g = mirror(170, cv) + doll(170 - 24 - s.d * 1.8, 190, 0.55) + D.line(10, 200, 200, 200, "#a5814c", 6) + D.text(90, 268, "側面圖", { fill: "#b7d3e3" });
          g += D.circle(372, 140, 118, "#22485c", { s: "#cfe6f0", sw: 7 }) + `<clipPath id="mir42"><circle cx="372" cy="140" r="113"/></clipPath><g clip-path="url(#mir42)">`;
          const size = Math.min(3.4, Math.abs(m) * 1.15);
          if (k === "f") g += doll(372, 200, 3.2, false, 0.15) + D.text(372, 146, "一片模糊", { size: 22 });
          else if (m > 0) g += doll(372, 150 + size * 30, size, false);
          else g += doll(372, 150 - size * 30, size, true);
          g += "</g>" + D.text(372, 286, k === "f" ? "物體在焦點上" : `${a}・${b}・${c}`, { size: 19, fill: "#ffd84a" });
          return g;
        },
        sub: (s) => H.card("發現的像", "", H.table(["凹面鏡", "凸面鏡"], [[[["near", "正立放大"], ["mid", "倒立放大"], ["eq", "倒立相等"], ["far", "倒立縮小"]].filter(([k]) => s.seen[k]).map((x) => x[1]).join("、") || "—", s.seen.cv ? "正立縮小" : "—"]])),
        tasks: (s) => [["凹面鏡：找到正立放大的像", Boolean(s.seen.near)], ["凹面鏡：找到倒立放大的像", Boolean(s.seen.mid)], ["凹面鏡：找到倒立縮小的像", Boolean(s.seen.far)], ["凸面鏡：由近到遠看一遍", Boolean(s.seen.cvN && s.seen.cvF)]],
        panel: (s) => H.pick(s, "mir", [["cc", "凹面鏡"], ["cv", "凸面鏡"]]) + H.slider(s, "d", "玩偶到鏡面的距離", 5, 70, 1, " cm") + H.pill(s.mir === "cv" ? "凸面鏡的像都是正立縮小的虛像，所以能看到比較大的範圍。" : s.d < F ? "很靠近凹面鏡時，像是正立放大，化妝鏡就是這樣用。" : "離遠一點，像就變成倒立了。"),
      },
    ],
    onStep(s) { if (s.step === 1) this.onInput(s, "d"); },
    onInput(s, k) {
      if (k === "mir") s.light = false;
      if (s.step !== 1) return;
      s.seen[kind(s)[3]] = true;
      if (s.mir === "cv") { if (s.d <= 15) s.seen.cvN = true; if (s.d >= 55) s.seen.cvF = true; }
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
