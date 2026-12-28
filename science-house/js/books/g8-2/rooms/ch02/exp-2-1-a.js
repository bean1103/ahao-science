/** exp-2-1-a.js｜2-1 金屬的氧化（講義 P.35–37）｜燒鎂、鋅、銅，測氧化物的酸鹼，排活性 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const M = {
    mg: { n: "鎂帶", ox: "氧化鎂", f: "MgO", c: "#dfe7ec", ash: "#ffffff", fl: "#ffffff", r: "劇烈燃燒，發出<b>白色強光</b>", t: "白光", sol: "略溶" },
    zn: { n: "鋅粉", ox: "氧化鋅", f: "ZnO", c: "#9aa9b3", ash: "#f7f7f2", fl: "#d5f06a", r: "在火裡會燒，是<b>黃綠色</b>火焰", t: "黃綠色火焰", sol: "難溶" },
    cu: { n: "銅粉", ox: "氧化銅", f: "CuO", c: "#d77f45", ash: "#24282b", fl: "", r: "<b>不起火</b>，只是慢慢變黑", t: "變黑，沒有火焰", sol: "不溶" },
  };
  const KS = Object.keys(M);
  const RANK = {
    y: 398,
    tags: [["zn", "鋅"], ["cu", "銅"], ["mg", "鎂"]],
    zones: [
      { k: "mg", r: [6, 40, 166, 300], at: [89, 316], name: "第 1 名", why: "第 1 名最容易燃燒，還會發出刺眼的強光。" },
      { k: "zn", r: [176, 40, 166, 300], at: [260, 316], name: "第 2 名", why: "第 2 名會燃燒，但是沒有第 1 名那麼劇烈。" },
      { k: "cu", r: [346, 40, 168, 300], at: [431, 316], name: "第 3 名", why: "第 3 名不起火，只有表面變色。" },
    ],
  };
  const PAPER = [["red", "紅色試紙", "#e76a78", [390, 160]], ["blue", "藍色試紙", "#5f8fe0", [470, 160]]];
  const LAMP = [260, 372];
  define({
    show: true,
    id: "g8-2-exp-2-1-a",
    code: "CH2 · 2-1A",
    title: "探究實作｜金屬的氧化",
    subtitle: "對應講義 P.35–37｜鎂、鋅、銅，誰最容易和氧結合？",
    state: () => ({ m: "mg", on: false, k: { mg: 0, zn: 0, cu: 0 }, ox: "mg", dip: {}, rank: K.newMatch(RANK) }),
    watch: ["m", "lamp", "ox", "dip"],
    steps: [
      {
        name: "燒燒看",
        ask: "哪一種金屬燒起來最劇烈？",
        guess: { opts: ["鎂", "鋅", "銅"], right: 0, why: "鎂發出刺眼的白光，鋅出現黃綠色火焰，銅只變黑、不起火。" },
        say: (s) => (s.k[s.m] >= 1 ? `${M[s.m].n}：${M[s.m].r}` : s.on ? "仔細看<b>火焰的顏色</b>" : "點<b>酒精燈</b>，加熱燃燒匙裡的金屬"),
        svg: (s) => {
          const m = M[s.m];
          const k = s.k[s.m];
          const hot = s.on && k > 0.25 && k < 1;
          let g = A.defs + K.chips("m", KS.map((q) => [q, M[q].n]), s.m, Object.fromEntries(KS.map((q) => [q, s.k[q] >= 1])), 8) + A.table(410);
          if (hot && s.m === "mg") g += D.circle(260, 190, 118 + 10 * Math.sin(s.t * 30), "#fff", { extra: 'opacity=".22"' }) + D.circle(260, 190, 70 + 7 * Math.sin(s.t * 23), "#fff", { extra: 'opacity=".5"' });
          g += D.line(302, 208, 490, 150, "#8aa3b0", 9) + D.path("M 206 200 Q 212 240 260 240 Q 308 240 314 200 Z", C.ink, 4, { fill: "url(#baSteel)" });
          const col = K.mix(m.c, m.ash, k);
          g += s.m === "mg" ? D.path("M 218 198 q 14 -22 28 0 q 14 20 28 0 q 12 -18 26 0", col, 11) : K.pile(260, 206, 80, col, 20, 7);
          if (hot && m.fl) g += `<g transform="translate(260 196) scale(${s.m === "mg" ? 1.5 : 1.25} ${D.n1(1.4 + 0.1 * Math.sin(s.t * 14))})"><path d="M 0 0 C -20 -6 -20 -28 -6 -42 C -4 -34 0 -38 2 -56 C 12 -42 22 -26 16 -10 C 13 -3 7 0 0 0 Z" fill="${m.fl}" stroke="${s.m === "mg" ? "#dff1ff" : "#7fae2a"}" stroke-width="2"/></g>`;
          g += `<g data-act="lamp">${A.hit(190, 256, 140, 150)}${A.burner(LAMP[0], LAMP[1] - 20, s.on, s.t)}</g>`;
          return g + (k >= 1 ? A.tag(120, 300, m.t, "orange", { size: 24 }) + A.tag(410, 300, `${m.ox} ${m.f}`, "teal", { size: 24 }) : "");
        },
        anim: (s) => s.on,
        hand: () => [260, 370, 0, -12],
        sub: (s) => H.table(["金屬", "燃燒情形", "氧化物"], KS.map((k) => [M[k].n, s.k[k] >= 1 ? M[k].t : "—", s.k[k] >= 1 ? M[k].ox : "—"])),
        tasks: (s) => KS.map((k) => [`燒完${M[k].n}`, s.k[k] >= 1]),
        panel: (s) => H.pick(s, "m", KS.map((k) => [k, `${s.k[k] >= 1 ? "✓ " : ""}${M[k].n}`])) + H.btn("點火加熱", "lamp", null, { kind: "orange", disabled: s.on || s.k[s.m] >= 1 }),
      },
      {
        name: "氧化物加水",
        ask: "金屬氧化物溶在水裡，是酸性還是鹼性？",
        guess: { opts: ["酸性", "中性", "鹼性"], right: 2, why: "會溶的金屬氧化物，水溶液是鹼性，讓紅色石蕊試紙變藍。不溶的就不會變色。" },
        say: (s) => { const d = s.dip[s.ox] || {}; return !d.red && !d.blue ? "把兩張<b>石蕊試紙</b>都拖進燒杯" : d.red && s.ox === "mg" ? "紅色變<b>藍色</b>！氧化鎂的水溶液是<b>鹼性</b>" : d.red ? `紅色<b>沒有變</b>，因為${M[s.ox].ox}${M[s.ox].sol}於水` : "藍色<b>沒有變</b>，不是酸性"; },
        svg: (s) => {
          const d = s.dip[s.ox] || {};
          const m = M[s.ox];
          let g = A.defs + K.chips("ox", KS.map((q) => [q, M[q].ox]), s.ox, Object.fromEntries(KS.map((q) => [q, s.dip[q] && s.dip[q].red && s.dip[q].blue])), 8) + A.table(410);
          g += A.water(60, 250, 210, 398, s.ox === "mg" ? "rgba(214,232,240,.75)" : "rgba(150,215,240,.6)") + K.pile(186, 396, 170, m.ash, s.ox === "mg" ? 14 : 28, 7);
          PAPER.forEach(([k, n, c, h], i) => {
            const now = k === "red" && s.ox === "mg" ? "#4f7fdc" : c;
            if (d[k]) g += K.strip(130 + i * 110, 176, c, now, { w: 44, h: 130, k: 0.62 });
            else g += A.item(s, k, h, [52, 130], (x, y) => K.strip(x, y - 62, c, "", { w: 44, h: 124 })) + A.text(h[0], 262, n.slice(0, 2), { size: 24 });
          });
          g += A.glass(60, 250, 130, 398) + A.text(430, 294, "石蕊試紙", { size: 24, fill: C.soft });
          return g + (d.red && d.blue ? A.tag(424, 350, s.ox === "mg" ? "鹼性" : `${m.sol}，不變色`, s.ox === "mg" ? "orange" : "teal", { size: 26 }) : "");
        },
        hand: () => [396, 170, -200, 60],
        drags: Object.fromEntries(PAPER.map(([k, , , h]) => [k, A.drop(k, h, [40, 90, 290, 310], (s) => { (s.dip[s.ox] = s.dip[s.ox] || {})[k] = true; })])),
        tasks: (s) => KS.map((k) => [`測完${M[k].ox}`, Boolean(s.dip[k] && s.dip[k].red && s.dip[k].blue)]),
        panel: (s) => H.pick(s, "ox", KS.map((k) => [k, M[k].ox])) + H.row(H.btn("紅色試紙", "dip", "red"), H.btn("藍色試紙", "dip", "blue")),
      },
      K.match("rank", RANK, {
        name: "排出活性大小",
        ask: "誰最喜歡和氧結合？排出名次",
        first: "把金屬拖到<b>頒獎台</b>上",
        done: "對氧的活性：<b>鎂 ＞ 鋅 ＞ 銅</b>",
        task: "排好三種金屬",
        draw: () => A.defs + A.table(354) + [[89, 186, "1", "白色強光"], [260, 146, "2", "黃綠色火焰"], [431, 106, "3", "不起火，變黑"]].map(([x, h, n, t], i) => D.rect(x - 78, 354 - h, 156, h, i ? (i === 1 ? "#5a7f92" : "#46606d") : "#d69a3a", { r: 10, s: C.ink, sw: 3 }) + A.text(x, 354 - h + 40, n, { size: 36 }) + A.text(x, 354 - h - 16, t, { size: 23, fill: C.soft })).join("") + D.arrow(480, 40, 40, 40, C.orange, 6) + A.text(260, 82, "越來越容易和氧結合", { size: 25 }),
      }),
    ],
    tick(s, dt) {
      if (!s.on) return false;
      s.k[s.m] = Math.min(1, s.k[s.m] + dt / 3.2);
      if (s.k[s.m] >= 1) { s.on = false; return true; }
      return false;
    },
    acts: Object.assign({
      m(s, k) { s.m = k; s.on = false; },
      lamp(s) { if (s.k[s.m] < 1) s.on = true; },
      ox(s, k) { s.ox = k; },
      dip(s, k) { (s.dip[s.ox] = s.dip[s.ox] || {})[k] = true; },
    }, K.matchActs("rank", RANK)),
    quiz: [
      { q: "鎂帶燃燒時會發出什麼光？", opts: ["黃綠色光", "刺眼的白光", "藍紫色光"], a: 1, why: "仙女棒的強光也是因為裡面有鎂粉。", hint: "看步驟 1 的紀錄。", at: 0 },
      { q: "氧化鎂溶在水裡，會讓哪一張試紙變色？", opts: ["紅色石蕊變藍", "藍色石蕊變紅", "兩張都不變"], a: 0, why: "金屬氧化物的水溶液呈鹼性。", hint: "看步驟 2 的燒杯。", at: 1 },
      { q: "鈉要保存在礦物油裡，是因為鈉？", opts: ["對氧的活性很小", "對氧的活性很大", "不會和水反應"], a: 1, why: "鈉很容易和空氣中的氧氣、水氣反應，所以要隔絕空氣。", hint: "越容易燃燒，對氧的活性越怎樣？" },
      { q: "鋼板鍍一層鋅可以防鏽，是因為？", opts: ["鋅不會氧化", "氧化鋅很緻密，能隔絕空氣", "鋅會發光"], a: 1, why: "鋅表面形成緻密的氧化鋅，保護裡面的金屬。", hint: "鋅氧化後，表面多了一層什麼？" },
    ],
    win: "越容易燃燒，對氧的活性越大：鎂 ＞ 鋅 ＞ 銅。",
  });
})(window);
