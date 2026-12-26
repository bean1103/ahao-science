/**
 * exp-3-3.js｜3-3 探究實作：單擺與力學能轉換（講義 P.87–88）｜看圖動手版
 * 把擺錘拉高再放手，看動能和位能互換 → 加上摩擦，看能量跑去哪
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const PV = [150, 30];
  const LEN = 230;
  const OM = 2.4;
  const st = (s) => {
    const k = s.step === 1 ? 0.16 : 0;
    const damp = Math.exp(-k * s.sw);
    const th = s.go ? s.th * damp * Math.cos(OM * s.sw) : s.th;
    const tot = s.go ? damp * damp : 1;
    const ep = Math.min(tot, (1 - Math.cos(th)) / (1 - Math.cos(s.th)));
    return { th, ep: s.th ? ep : 0, ek: s.th ? Math.max(0, tot - ep) : 0, tot: s.th ? tot : 0, heat: s.go ? 1 - tot : 0 };
  };
  const view = (s) => {
    const e = st(s);
    const [x, y] = [PV[0] + Math.sin(e.th) * LEN, PV[1] + Math.cos(e.th) * LEN];
    let g = A.defs + D.rect(70, 16, 160, 14, "url(#baSteel)", { r: 5 }) + D.path(`M ${PV[0] - Math.sin(0.95) * LEN} ${PV[1] + Math.cos(0.95) * LEN} A ${LEN} ${LEN} 0 0 0 ${PV[0] + Math.sin(0.62) * LEN} ${PV[1] + Math.cos(0.62) * LEN}`, "rgba(255,255,255,.25)", 3, { extra: 'stroke-dasharray="7 8"' });
    g += D.line(PV[0], PV[1], x, y, "#fff", 5) + `<g data-drag="bob">${A.hit(x - 46, y - 46, 92, 92)}${D.circle(x, y, 32, C.orange, { s: C.ink, sw: 5 })}</g>` + A.text(150, 326, "最低點", { size: 24, fill: C.soft });
    const bars = [["動能", e.ek, C.orange], ["位能", e.ep, "#8fbcff"], ["合計", e.tot, C.teal]].concat(s.step === 1 ? [["熱", e.heat, "#ff7b6b"]] : []);
    const w = bars.length > 3 ? 40 : 50;
    bars.forEach(([n, v, c], i) => { g += P.bar(312 + i * (w + 11), 290, w, 230, v, c, n); });
    return g;
  };
  const drag = { bob: { start(s) { s.go = false; s.dg = true; }, move(s, x, y) { s.th = Math.max(-0.95, Math.min(0.62, Math.atan2(x - PV[0], Math.max(20, y - PV[1])))); }, end(s) { s.dg = false; if (Math.abs(s.th) < 0.2) s.th = -0.8; s.go = true; s.sw = 0; } } };
  const base = (key, o) => Object.assign({
    svg: (s) => view(s) + `<g data-act="rel">${D.rect(140, 356, 240, 66, s.go ? "#123142" : C.orange, { r: 20, s: "#fff", sw: 4 })}${A.text(260, 400, s.go ? "重新放手" : "拉高再放手", { size: 32, fill: s.go ? "#fff" : C.ink })}</g>`,
    anim: (s) => s.go,
    hand: (s) => { if (s.go || s.ok[key]) return [600, 600, 0, 0]; return [156, 284, -130, -60]; },
    drags: drag,
    panel: (s) => H.btn(s.go ? "重新放手" : "拉高再放手", "rel", null, { kind: s.ok[key] ? "" : "orange" }),
  }, o);

  define({
    show: true,
    id: "g9-1-exp-3-3",
    code: "CH3 · 3-3",
    title: "探究實作｜單擺與能量轉換",
    subtitle: "對應講義 P.87–88｜擺來擺去，能量變成什麼？",
    state: () => ({ th: 0, sw: 0, go: false, ok: {} }),
    watch: ["rel"],
    steps: [
      base("a", {
        name: "沒有摩擦",
        ask: "擺到最低點，什麼能量最大？",
        guess: { opts: ["動能", "位能", "都是 0"], right: 0, why: "最低點跑得最快，動能最大；兩邊最高點停一下，位能最大。" },
        say: (s) => (!s.go ? "把<b>擺錘</b>往旁邊拉高，再放手" : s.ok.a ? "動能和位能互換，<b>合計都不變</b>" : "看三根柱子，誰<b>上上下下</b>？"),
        tasks: (s) => [["看它擺動 4 秒", Boolean(s.ok.a)]],
      }),
      base("b", {
        name: "有摩擦",
        ask: "有摩擦，少掉的能量去哪了？",
        guess: { opts: ["不見了", "變成熱", "變成重量"], right: 1, why: "能量不會消失，只是慢慢變成熱。" },
        say: (s) => (!s.go ? "再把<b>擺錘</b>拉高放手一次" : s.ok.b ? "越擺越低，能量慢慢<b>變成熱</b>" : "看紅色的<b>熱</b>，慢慢長高"),
        tasks: (s) => [["看它擺動 6 秒", Boolean(s.ok.b)]],
      }),
    ],
    onStep(s) { s.go = false; s.th = 0; s.sw = 0; },
    tick(s, dt) {
      if (!s.go) return false;
      s.sw += dt;
      const k = s.step === 1 ? "b" : "a";
      if (!s.ok[k] && s.sw > (s.step === 1 ? 6 : 4)) { s.ok[k] = true; return true; }
      return false;
    },
    acts: { rel(s) { s.th = -0.8; s.sw = 0; s.go = true; } },
    quiz: [
      { q: "擺到最低點的時候，能量怎麼樣？", opts: ["動能最大，位能最小", "位能最大，動能是 0"], a: 0, why: "最低點最快，所以動能最大。", hint: "回步驟 1，盯著最低點看柱子。", at: 0 },
      { q: "沒有摩擦時，動能加位能會怎樣？", opts: ["一直不變", "越來越少"], a: 0, why: "這叫做力學能守恆。", hint: "看「合計」那根柱子。", at: 0 },
      { q: "有摩擦時，力學能為什麼變少？", opts: ["能量憑空消失", "變成熱散掉了"], a: 1, why: "全部加起來，總能量還是一樣多。", hint: "回步驟 2，看紅色柱子。", at: 1 },
    ],
    win: "盪鞦韆也一樣，不推它就會慢慢停下來。",
  });
})(window);
