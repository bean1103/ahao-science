/** exp-5-2-c.js｜5-2 酯類的特性（講義 P.13–14）｜加濃硫酸和熱水、加水分層、酯化反應式 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const X = [140, 380];
  const EQ = {
    y: 402, size: 24,
    tags: [["w", "水"], ["e", "酯類"], ["h", "加熱和濃硫酸"]],
    zones: [
      { k: "h", r: [130, 130, 260, 100], at: [260, 178], name: "箭頭上面", why: "這是讓反應變快的條件。" },
      { k: "e", r: [6, 236, 250, 110], at: [140, 290], name: "有香味的產物", why: "有水果香味、浮在水面上的，是酯類。" },
      { k: "w", r: [262, 236, 250, 110], at: [390, 290], name: "另一個產物", why: "酸和醇結合時，會多出一個很常見的小分子。" },
    ],
  };
  define({
    show: true,
    id: "g8-2-exp-5-2-c",
    code: "CH5 · 5-2C",
    title: "探究實作｜酯類的製造",
    subtitle: "對應講義 P.13–14｜刺鼻的醋酸，怎麼變成水果香？",
    state: () => ({ acid: false, go: false, k: 0, nose: {}, w: false, wk: 0, eq: K.newMatch(EQ) }),
    watch: ["acid", "go", "nose", "water"],
    steps: [
      {
        name: "做出香味",
        ask: "哪一支試管會有水果香？",
        guess: { opts: ["甲：常溫水", "乙：熱水＋濃硫酸", "兩支都香"], right: 1, why: "濃硫酸是催化劑，再加上熱水的高溫，乙酸和丁醇很快變成有香味的酯。" },
        say: (s) => (!s.acid ? "點<b>濃硫酸</b>，滴 3 滴到乙試管" : !s.go ? "點<b>計時器</b>，泡在水裡 5 分鐘" : s.k < 1 ? "等一下，<b>乙</b>正在反應" : s.nose[0] && s.nose[1] ? "乙有<b>水果香</b>，甲還是刺鼻的醋酸味" : "點<b>試管口</b>，用手搧過來聞"),
        svg: (s) => {
          let g = A.defs + A.table(410);
          X.forEach((x, i) => {
            g += K.beaker(x, 402, 170, 170, i ? "hot" : "", 0.75) + `<g data-act="nose" data-v="${i}">${A.hit(x - 70, 70, 140, 200)}${K.tube(x, 130, { w: 54, h: 254, lv: 0.4, liq: i ? K.mix("#d7ecf4", "#f6e3a2", s.k) : "#d7ecf4" })}</g>`;
            if (i && s.go && s.k < 1) g += A.bubbles(x - 20, 40, 290, 370, s.t, 6);
            if (i && s.k >= 1) g += K.smoke(x, 116, s.t, "#ffd98a", 4);
            g += A.tag(x, 414, i ? "乙：70℃" : "甲：25℃", i ? "orange" : "teal", { size: 24 });
            if (s.nose[i]) g += A.tag(x, 92, i ? "水果香" : "刺鼻醋味", i ? "orange" : null, { size: 26 });
          });
          g += `<g data-act="acid">${A.hit(436, 0, 84, 150)}${K.dropper(476, 122, "#f3e2a8")}</g>` + A.text(474, 148, "濃硫酸", { size: 22, fill: s.acid ? C.teal : C.orange }) + (s.acid && !s.go ? K.drop(380, 118, "#f3e2a8") : "");
          g += `<g data-act="go">${A.hit(206, 20, 108, 130)}${D.circle(260, 72, 42, C.paper, { s: s.acid && !s.go ? C.orange : C.line, sw: 5 })}${A.text(260, 82, `${Math.round(s.k * 5)} 分`, { size: 25, fill: C.ink })}</g>`;
          return g;
        },
        anim: (s) => s.go,
        hand: () => [476, 90, 0, -12],
        tasks: (s) => [["乙試管滴濃硫酸", s.acid], ["泡 5 分鐘", s.k >= 1], ["聞兩支試管", Boolean(s.nose[0] && s.nose[1])]],
        panel: (s) => H.row(H.btn("滴濃硫酸", "acid", null, { disabled: s.acid }), H.btn("泡 5 分鐘", "go", null, { disabled: !s.acid || s.go })) + H.row(H.btn("聞甲", "nose", 0, { disabled: s.k < 1 }), H.btn("聞乙", "nose", 1, { disabled: s.k < 1 })) + H.desc("兩支都先加了 2 mL 乙酸和 2 mL 丁醇。"),
      },
      {
        name: "加水看分層",
        ask: "加水以後，酯會在哪裡？",
        guess: { opts: ["溶在水裡", "浮在上面", "沉在下面"], right: 1, why: "酯難溶於水，密度又比水小，所以浮在上層。剩下的乙酸溶在下面的水裡。" },
        say: (s) => (!s.w ? "點<b>滴管</b>，兩支都加 5 mL 的水" : s.wk < 1 ? "慢慢<b>分層</b>了" : "乙的上層就是<b>有香味的酯</b>"),
        svg: (s) => {
          let g = A.defs + D.rect(30, 206, 460, 20, "url(#baWood)", { r: 6 }) + D.rect(30, 384, 460, 20, "url(#baWood)", { r: 6 });
          X.forEach((x, i) => {
            const lv = 0.32 + (s.w ? 0.3 * s.wk : 0);
            g += K.tube(x, 130, { w: 90, h: 266, lv, liq: i && s.wk < 0.5 ? "#f0e3ae" : "#cfe6f0", top: i && s.wk >= 0.5 ? ["#f3c83e", 0.13] : null }) + A.text(x, 434, i ? "乙" : "甲", { size: 30, fill: i ? C.orange : C.teal });
            g += `<g data-act="water">${A.hit(x - 50, 0, 100, 130)}${s.w ? "" : K.dropper(x, 112)}</g>`;
          });
          return g + (s.wk >= 1 ? D.arrow(296, 212, 330, 212, C.orange, 6) + A.text(258, 200, "酯", { size: 34, fill: C.orange }) + A.text(258, 336, "水層", { size: 26 }) + A.tag(140, 90, "幾乎沒有分層", null, { size: 24 }) + A.tag(380, 90, "分成兩層", "orange", { size: 24 }) : "");
        },
        anim: (s) => s.w && s.wk < 1,
        hand: () => [140, 80, 0, -12],
        tasks: (s) => [["兩支都加水，看分層", s.wk >= 1]],
        panel: (s) => H.btn("各加 5 mL 水", "water", null, { kind: "orange", disabled: s.w }),
      },
      K.match("eq", EQ, {
        name: "寫出反應",
        ask: "酸加醇，會變成什麼？",
        first: "把<b>名牌</b>拖到反應式裡",
        done: "有機酸＋醇 → <b>酯＋水</b>",
        task: "完成反應式",
        draw: (s) => A.defs + D.rect(20, 40, 200, 76, "#8fdcff", { r: 14, s: C.ink, sw: 3 }) + A.text(120, 88, "有機酸", { size: 30, fill: C.ink }) + A.text(260, 90, "+", { size: 40 }) + D.rect(300, 40, 200, 76, "#c9a6ff", { r: 14, s: C.ink, sw: 3 }) + A.text(400, 88, "醇", { size: 30, fill: C.ink }) + D.arrow(260, 126, 260, 236, C.orange, 9) + A.text(262, 300, "+", { size: 40 }) + EQ.zones.map((z) => (s.eq.ok[z.k] ? "" : D.rect(z.at[0] - 90, z.at[1] - 26, 180, 52, "#12303f", { r: 14, s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' }) + A.text(z.at[0], z.at[1] + 10, "？", { size: 28, fill: C.orange }))).join("") + A.text(140, 346, "有香味，浮在水上", { size: 22, fill: C.soft }),
      }),
    ],
    tick(s, dt) {
      if (s.step === 0 && s.go && s.k < 1) { s.k = Math.min(1, s.k + dt / 3.5); return s.k >= 1; }
      if (s.step === 1 && s.w && s.wk < 1) { s.wk = Math.min(1, s.wk + dt / 2); return s.wk >= 1; }
      return false;
    },
    acts: Object.assign({
      acid(s) { s.acid = true; },
      go(s) { if (s.acid) s.go = true; },
      nose(s, i) { if (s.k >= 1) s.nose[i] = true; },
      water(s) { s.w = true; },
    }, K.matchActs("eq", EQ)),
    quiz: [
      { q: "製造酯類時，濃硫酸的作用是？", opts: ["當催化劑，讓反應變快", "讓溶液變甜", "讓溫度下降"], a: 0, why: "加了濃硫酸，酯化反應比較快。", hint: "第 4 章讓反應變快的東西叫什麼？", at: 0 },
      { q: "加水後，酯會浮在上面，是因為酯？", opts: ["難溶於水，密度比水小", "易溶於水", "密度比水大"], a: 0, why: "所以可以把上層的酯取出來。", hint: "看步驟 2 的乙試管。", at: 1 },
      { q: "香蕉油、水果糖的香味，多半來自？", opts: ["烷類", "酯類", "鹽類"], a: 1, why: "酯類常有花果的香味。", hint: "步驟 1 聞到的是什麼？", at: 0 },
      { q: "想讓酯做得更快，可以用？", opts: ["冰水", "熱水", "常溫水"], a: 1, why: "溫度越高，反應越快。", hint: "乙試管泡在幾度的水裡？", at: 0 },
    ],
    win: "酸加醇，變成有香味的酯和水。",
  });
})(window);
