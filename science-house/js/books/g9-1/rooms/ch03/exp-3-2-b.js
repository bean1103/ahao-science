/**
 * exp-3-2-b.js｜3-2 探究實作：重力位能的秘密（講義 P.82）｜看圖動手版
 * 把書拖到高處放手，看黏土凹多深 → 一樣高，比 1 本和 3 本
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const Ep = (n, h) => 0.5 * n * 9.8 * (h / 100);
  const Y = (h) => 330 - h * 2.7; // 書的底部
  const dent = (n, h) => Math.round(Ep(n, h) * 4.2);
  const books = (x, y, n) => [0, 1, 2].slice(0, n).map((i) => D.rect(x - 56, y - 24 - i * 24, 112, 24, ["#5ec4e8", C.orange, "#5ee2c0"][i], { r: 4, s: C.ink, sw: 3.5 }) + D.rect(x - 50, y - 17 - i * 24, 106, 10, "#fff", { r: 2 })).join("");
  const clay = (x, w, d) => D.path(`M ${x - w} 330 L ${x - 60} 330 L ${x - 56} ${330 + d} L ${x + 56} ${330 + d} L ${x + 60} 330 L ${x + w} 330 L ${x + w} 412 L ${x - w} 412 Z`, C.ink, 4, { fill: "#c98f6b" });
  const ruler = () => D.line(66, 60, 66, 330, "#dcebf5", 4) + [0, 30, 60, 90].map((h) => D.line(56, Y(h), 76, Y(h), "#dcebf5", 4) + A.text(48, Y(h) + 8, h, { size: 23, a: "end", fill: C.soft })).join("") + A.text(8, 40, "公分", { size: 22, a: "start", fill: C.soft });
  const drop = (s, n, h) => { s.f = { n, h, p: 0 }; };
  const cur = (s) => (s.f ? s.f.h * (1 - s.f.p * s.f.p) : s.h);

  define({
    show: true,
    id: "g9-1-exp-3-2-b",
    code: "CH3 · 3-2B",
    title: "探究實作｜重力位能的秘密",
    subtitle: "對應講義 P.82｜放得越高、越重，黏土凹得越深嗎？",
    state: () => ({ h: 0, f: null, last: null, low: 0, up: 0, one: false, three: false }),
    watch: ["let", "num"],
    steps: [
      {
        name: "比高度",
        ask: "書放得越高，黏土會怎樣？",
        guess: { opts: ["凹得越深", "凹得越淺", "都一樣"], right: 0, why: "越高，重力位能越大，掉下來撞得越用力。" },
        say: (s) => (s.f ? "掉下去了！" : s.up && s.low ? "高的凹 <b>比較深</b>，位能比較大" : s.last ? (s.low ? "再拖到<b>80 公分以上</b>放手" : "再從<b>低的地方</b>放手一次") : "把<b>書</b>往上拖，再放手"),
        svg: (s) => {
          const y = Y(cur(s));
          const hit = !s.f && s.last && !s.h;
          let g = A.defs + ruler() + clay(230, 130, hit ? s.last[1] : 0) + `<g data-drag="bk">${A.hit(160, y - 60 + (hit ? s.last[1] : 0), 140, 90)}${books(230, y + (hit ? s.last[1] : 0), 1)}${!s.f && !s.h && !s.last ? D.arrow(230, y - 34, 230, y - 96, C.orange, 9) : ""}</g>`;
          if (s.h && !s.f) g += A.tag(230, y + 26, `${s.h} 公分`, "orange", { size: 26 });
          g += A.text(440, 76, "凹下去", { size: 27, fill: C.soft }) + [["low", "低處", 150], ["up", "高處", 236]].map(([k, n, ty]) => A.text(440, ty, n, { size: 25, fill: k === "low" ? C.teal : C.orange }) + A.text(440, ty + 36, s[k] ? `${s[k]} 毫米` : "—", { size: 30 })).join("");
          return g;
        },
        anim: (s) => Boolean(s.f),
        hand: (s) => (s.last ? [600, 600, 0, 0] : [234, 326, 0, -190]),
        drags: { bk: { start(s, x, y) { if (s.f) return; s.gy = y; s.v0 = 0; s.h = 1; s.dg = true; }, move(s, x, y) { if (s.dg) s.h = Math.max(1, Math.min(90, Math.round((s.gy - y) / 2.7))); }, end(s) { if (!s.dg) return; s.dg = false; const h = s.h > 8 ? s.h : 30; s.h = 0; drop(s, 1, h); } } },
        tasks: (s) => [["從低處放手（40 公分以下）", Boolean(s.low)], ["從高處放手（80 公分以上）", Boolean(s.up)]],
        panel: (s) => H.row(H.btn("從 30 公分放", "let", 30, { disabled: Boolean(s.f) }), H.btn("從 90 公分放", "let", 90, { disabled: Boolean(s.f) })),
      },
      {
        name: "比重量",
        ask: "一樣高，3 本會凹得比較深嗎？",
        guess: { opts: ["會，深很多", "一樣深", "比較淺"], right: 0, why: "3 本的質量是 3 倍，重力位能也是 3 倍。" },
        say: (s) => (s.f ? "都從 <b>90 公分</b>放手" : s.one && s.three ? "3 倍重，凹下去也約 <b>3 倍深</b>" : "點下面，比較 <b>1 本和 3 本</b>"),
        svg: (s) => {
          let g = A.defs;
          [[1, 134, "one"], [3, 386, "three"]].forEach(([n, x, k]) => {
            const fly = s.f && s.f.n === n;
            const d = s[k] && !fly ? dent(n, 90) : 0;
            const y = fly ? Y(cur(s)) : s[k] ? 330 + d : Y(90) + 26;
            g += clay(x, 112, d) + `<g data-act="num" data-v="${n}">${A.hit(x - 110, 20, 220, 310)}${books(x, y, n)}</g>` + (s[k] && !fly ? A.tag(x, 200, `${d} 毫米`, n > 1 ? "orange" : "teal", { size: 31 }) : fly ? "" : `<g data-act="num" data-v="${n}">${D.rect(x - 78, 196, 156, 62, C.orange, { r: 18, s: "#fff", sw: 4 })}${A.text(x, 238, `放 ${n} 本`, { size: 31, fill: C.ink })}</g>`);
          });
          return g + A.text(134, 434, "0.5 公斤", { size: 24, fill: C.soft }) + A.text(386, 434, "1.5 公斤", { size: 24, fill: C.soft });
        },
        anim: (s) => Boolean(s.f),
        hand: (s) => (s.one || s.three ? [600, 600, 0, 0] : [160, 246, 0, -10]),
        sub: (s) => H.table(["", "公斤", "位能（焦耳）", "凹下去"], [["1 本", 0.5, s.one ? Ep(1, 90).toFixed(1) : "—", s.one ? `${dent(1, 90)} 毫米` : "—"], ["3 本", 1.5, s.three ? Ep(3, 90).toFixed(1) : "—", s.three ? `${dent(3, 90)} 毫米` : "—"]]),
        tasks: (s) => [["放 1 本", s.one], ["放 3 本", s.three]],
        panel: (s) => H.row(H.btn("放 1 本", "num", 1, { disabled: Boolean(s.f) }), H.btn("放 3 本", "num", 3, { disabled: Boolean(s.f) })),
      },
    ],
    onStep(s) { s.f = null; s.h = 0; },
    tick(s, dt) {
      if (!s.f) return false;
      s.f.p = Math.min(1, s.f.p + dt / 0.8);
      if (s.f.p < 1) return false;
      const { n, h } = s.f;
      s.f = null;
      if (s.step === 0) { s.last = [h, dent(1, h)]; if (h <= 40) s.low = dent(1, h); if (h >= 80) s.up = dent(1, h); } else s[n > 1 ? "three" : "one"] = true;
      return true;
    },
    acts: { let(s, h) { drop(s, 1, Number(h)); }, num(s, n) { if (!s.f) drop(s, Number(n), 90); } },
    quiz: [
      { q: "重力位能和質量、高度有什麼關係？", opts: ["越重、越高，位能越大", "越高，位能越小"], a: 0, why: "Ep＝mgh，和質量、高度都成正比。", hint: "哪一次黏土凹得最深？" },
      { q: "從高樓丟下一顆小石頭，危險嗎？", opts: ["不危險，因為很小", "很危險，因為很高"], a: 1, why: "高度很高，位能會變成很大的動能。", hint: "回步驟 1，比較高處和低處。", at: 0 },
      { q: "書往下掉的時候，位能變成什麼？", opts: ["動能", "消失了"], a: 0, why: "越掉越快，位能慢慢變成動能。", hint: "書越掉越快還是越慢？" },
    ],
    win: "水力發電廠，就是用高處的水來發電。",
  });
})(window);
