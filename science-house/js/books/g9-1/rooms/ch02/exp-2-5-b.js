/**
 * exp-2-5-b.js｜2-5 探究實作：槓桿原理（講義 P.65）｜看圖動手版
 * 把左邊的磚頭拖到對的格子，讓槓桿水平
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const Q = [[5, 8, 10], [5, 8, 20], [5, 6, 15], [10, 3, 5]]; // 右邊公斤、右邊格數、左邊公斤
  const G = 28; // 一格的寬度
  const L = (s) => Q[s.c][2] * s.x;
  const R = (s) => Q[s.c][0] * Q[s.c][1];
  const brick = (x, y, kg, col) => { const h = 30 + kg * 1.5; return D.rect(x - 32, y - h, 64, h, col, { r: 7, s: C.ink, sw: 4 }) + A.text(x, y - h / 2 + 9, kg, { size: 27, fill: C.ink }); };
  const goal = (s) => { const d = R(s) - L(s); return d ? Math.max(-14, Math.min(14, d * 0.45)) : 0; };
  const settle = (s) => { if (L(s) === R(s)) s.ok[s.c] = true; };
  const set = (s, v) => { s.x = Math.max(1, Math.min(8, v)); settle(s); };

  define({
    show: true,
    id: "g9-1-exp-2-5-b",
    code: "CH2 · 2-5B",
    title: "探究實作｜槓桿原理",
    subtitle: "對應講義 P.65｜重的磚頭要放近一點，還是遠一點？",
    state: () => ({ c: 0, x: 8, ok: {}, tilt: -14 }),
    steps: [
      {
        name: "平衡槓桿",
        ask: "左邊的磚頭，放哪裡才會平？",
        guess: { opts: ["離中間越遠越好", "比較重的，要靠近中間", "放哪裡都一樣"], right: 1, why: "重的靠近中間，輕的離遠一點，兩邊的「公斤 × 格數」一樣就平了。" },
        say: (s) => (L(s) === R(s) ? (Object.keys(s.ok).length === 4 ? "四題都<b>平衡了</b>" : "<b>平衡了！</b>點下面做下一題") : L(s) > R(s) ? "左邊太重，把橘色磚頭往<b>中間</b>拖" : "右邊太重，把橘色磚頭往<b>外面</b>拖"),
        svg: (s) => {
          const [rk, rp, lk] = Q[s.c];
          const even = L(s) === R(s);
          let g = A.defs + A.table(322) + D.path("M 260 196 L 312 320 L 208 320 Z", C.ink, 4, { fill: "#8fa7b4" });
          g += `<g transform="rotate(${D.n1(s.tilt)} 260 194)">${D.rect(8, 186, 504, 16, "url(#baWood)", { r: 6, s: C.ink, sw: 3 })}${[-1, 1].map((d) => [1, 2, 3, 4, 5, 6, 7, 8].map((i) => D.line(260 + d * i * G, 187, 260 + d * i * G, 201, C.ink, 3) + A.text(260 + d * i * G, 226, i, { size: 21, fill: (d < 0 ? s.x : rp) === i ? C.orange : C.soft })).join("")).join("")}${brick(260 + rp * G, 186, rk, C.teal)}<g data-drag="br">${A.hit(260 - s.x * G - 44, 90, 88, 130)}${brick(260 - s.x * G, 186, lk, C.orange)}</g></g>`;
          g += A.tag(134, 36, `${lk}×${s.x}＝${L(s)}`, even ? "teal" : "orange", { size: 29 }) + A.tag(386, 36, `${rk}×${rp}＝${R(s)}`, "teal", { size: 29 }) + A.text(260, 46, L(s) > R(s) ? "＞" : even ? "＝" : "＜", { size: 34 });
          return g + P.chips("q", [0, 1, 2, 3].map((i) => [i, `${s.ok[i] ? "✓ " : ""}第${i + 1}題`]), s.c, s.ok, 356, { size: 27, h: 70 });
        },
        anim: (s) => Math.abs(s.tilt - goal(s)) > 0.1,
        hand: (s) => (Object.keys(s.ok).length ? [600, 600, 0, 0] : [270 - s.x * G, 200, 70, 0]),
        drags: { br: { start(s, x) { s.gx = x; s.v0 = s.x; }, move(s, x) { s.x = Math.max(1, Math.min(8, Math.round(s.v0 - (x - s.gx) / G))); }, end(s) { settle(s); } } },
        sub: (s) => H.table(["", "左邊", "右邊"], Q.map(([rk, rp, lk], i) => [`第 ${i + 1} 題`, s.ok[i] ? `${lk}×${(rk * rp) / lk}＝${rk * rp}` : `${lk}×？`, `${rk}×${rp}＝${rk * rp}`])),
        tasks: (s) => [[`平衡 4 題（${Object.keys(s.ok).length}/4）`, Object.keys(s.ok).length === 4]],
        panel: (s) => H.row(H.btn("← 往外一格", "mv", 1), H.btn("往中間一格 →", "mv", -1)) + (s.ok[s.c] && s.c < 3 ? H.btn("下一題", "q", s.c + 1, { kind: "orange" }) : ""),
      },
    ],
    tick(s, dt) { s.tilt += (goal(s) - s.tilt) * Math.min(1, dt * 7); return false; },
    acts: { mv(s, v) { set(s, s.x + v); }, q(s, i) { s.c = Number(i); s.x = i % 2 ? 7 : 1; if (s.ok[i]) s.x = R(s) / Q[s.c][2]; } },
    quiz: [
      { q: "槓桿平衡的時候，兩邊的什麼一樣？", opts: ["公斤＋格數", "公斤×格數", "公斤"], a: 1, why: "這就是左右兩邊的力矩相等。", hint: "看上面兩個算式的答案。" },
      { q: "磚頭變成 2 倍重，要放在？", opts: ["原本一半的距離", "原本兩倍的距離"], a: 0, why: "5×8 和 10×4 都是 40。", hint: "比較第 1 題的左右兩邊。" },
      { q: "大人和小孩玩蹺蹺板，大人要坐哪裡？", opts: ["靠近中間", "最外面"], a: 0, why: "大人比較重，坐近一點才會平衡。", hint: "重的磚頭要放近還是放遠？" },
    ],
    win: "阿基米德說，給我一個支點，我就能舉起地球。",
  });
})(window);
