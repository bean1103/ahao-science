/**
 * exp-2-4.js｜2-4 探究實作：膠帶硬幣（講義 P.53）｜看圖動手版
 * 搖動膠帶讓硬幣繞圈 → 停止搖動 → 拿起膠帶，看硬幣往哪裡飛
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const O = [260, 172];
  const R = 104;
  const MO = [["spin", "搖動膠帶"], ["stop", "停止搖"], ["lift", "拿起膠帶"]];
  const TIP = { spin: "膠帶把硬幣<b>往中間推</b>，才能繞圈", stop: "硬幣還貼著膠帶，<b>越轉越慢</b>", lift: "沒有膠帶推它，硬幣<b>直直飛走</b>" };

  define({
    show: true,
    id: "g9-1-exp-2-4",
    code: "CH2 · 2-4",
    title: "探究實作｜膠帶硬幣",
    subtitle: "對應講義 P.53｜硬幣為什麼會乖乖繞圈？",
    state: () => ({ m: "", a: 1.1, w: 0, fly: 0, seen: {} }),
    watch: ["mode"],
    steps: [
      {
        name: "膠帶硬幣",
        ask: "突然拿起膠帶，硬幣往哪飛？",
        guess: { opts: ["從圓心往外飛", "照原本的方向直直飛", "停在原地"], right: 1, why: "硬幣沿著圓的切線直直飛出去，這是慣性。" },
        say: (s) => (s.m ? TIP[s.m] : "從<b>上面</b>往下看。先點「搖動膠帶」"),
        svg: (s) => {
          const lift = s.m === "lift";
          const [c, n] = [Math.cos(s.a), Math.sin(s.a)];
          const [bx, by] = [O[0] + c * (R - 22), O[1] + n * (R - 22)];
          const [x, y] = [bx - n * s.fly, by + c * s.fly];
          let g = A.defs + D.rect(6, 6, 508, 338, "#5b3f2a", { r: 18, s: C.ink, sw: 4 });
          g += D.circle(O[0], O[1], R + 12, "none", { s: "#ffe9b0", sw: 24, extra: `opacity="${lift ? 0.18 : 0.95}"` }) + D.circle(O[0], O[1], R, "none", { s: C.ink, sw: 2, extra: `opacity="${lift ? 0.2 : 1}"` }) + D.circle(O[0], O[1], 5, C.soft);
          if (lift) g += D.line(bx, by, x, y, "#ffd84a", 5, 'stroke-dasharray="10 8"');
          else if (s.m) g += D.arrow(bx, by, bx - c * 62, by - n * 62, C.teal, 9);
          if (s.m && s.w > 0.2) g += D.arrow(x, y, x - n * (30 + s.w * 14), y + c * (30 + s.w * 14), C.orange, 9);
          g += D.circle(x, y, 22, "url(#baSteel)", { s: C.ink, sw: 4 }) + A.text(x, y + 9, "10", { size: 23, fill: C.ink });
          g += A.text(22, 40, "膠帶推硬幣", { size: 23, a: "start", fill: C.teal }) + A.text(498, 40, "硬幣的方向", { size: 23, a: "end", fill: C.orange });
          return g + P.chips("mode", MO, s.m, s.seen, 358, { size: 29, h: 70 });
        },
        anim: (s) => Boolean(s.m) && (s.m === "lift" ? s.fly < 420 : s.w > 0.05),
        hand: (s) => (s.m ? [600, 600, 0, 0] : [88, 404, 0, -10]),
        tasks: (s) => MO.map(([k, n]) => [n, Boolean(s.seen[k])]),
        panel: (s) => `<div class="kit-three">${MO.map(([k, n]) => H.btn(`${s.seen[k] ? "✓ " : ""}${n}`, "mode", k, { active: s.m === k })).join("")}</div>`,
      },
    ],
    tick(s, dt) {
      if (s.m === "lift") { s.fly += dt * 190; return false; }
      if (s.m === "stop") s.w = Math.max(0, s.w - dt * 0.7);
      if (s.m) s.a += s.w * dt;
      return false;
    },
    acts: { mode(s, k) { if (k === "lift" && (s.m === "" || s.w < 1)) s.w = 2.4; if (k === "spin") s.w = 3.4; if (k === "stop" && !s.w) s.w = 3; s.m = k; s.fly = 0; s.seen[k] = true; } },
    quiz: [
      { q: "是誰讓硬幣一直繞圈？", opts: ["膠帶內側往圓心推它", "地球往下拉它"], a: 0, why: "這個指向圓心的力，叫做向心力。", hint: "看藍綠色的箭頭是誰給的。" },
      { q: "向心力消失後，硬幣會怎麼走？", opts: ["沿著圓心往外衝", "沿著切線直直飛", "馬上停住"], a: 1, why: "沒有力拉它轉彎，就照原本的方向走。", hint: "再拿起一次膠帶，看黃色虛線。" },
      { q: "繞圈的時候，速度方向和向心力方向？", opts: ["互相垂直", "一樣的方向"], a: 0, why: "速度沿著切線，向心力指向圓心。", hint: "看兩支箭頭的夾角。" },
    ],
    win: "洗衣機脫水時，水也是這樣從小洞飛出去的。",
  });
})(window);
