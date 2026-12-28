/** exp-1-1-a.js｜1-1 小蘇打粉的加熱分解（講義 P.2–3）｜加熱、先移導管再熄火、檢驗水和二氧化碳 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const TAG = {
    y: 404, size: 25,
    tags: [["na", "碳酸鈉"], ["h2o", "水"], ["co2", "二氧化碳"]],
    zones: [
      { k: "h2o", r: [186, 20, 160, 140], at: [262, 60], name: "管口的水珠", why: "管口有小水珠，它讓藍色試紙變成粉紅色。" },
      { k: "na", r: [20, 170, 230, 120], at: [120, 330], name: "管底的白粉", why: "加熱後留在試管裡的白色固體，溶在水裡是鹼性。" },
      { k: "co2", r: [350, 120, 165, 240], at: [430, 330], name: "石灰水裡的氣泡", why: "這種氣體會讓澄清石灰水變混濁。" },
    ],
  };
  /** 整套裝置：tube 裡的粉、火、導管、石灰水 */
  const rig = (s, o) => {
    const p = Object.assign({ on: false, out: false, milk: 0, wet: 0 }, o);
    const bx = p.out ? 446 : 372;
    let g = A.table(400) + D.line(214, 90, 214, 400, "#8aa3b0", 9) + D.rect(196, 208, 36, 20, "#8aa3b0", { r: 5 });
    g += A.burner(92, 344, p.on, s.t);
    g += `<g transform="rotate(5 140 226)">${D.rect(40, 204, 212, 46, "rgba(255,255,255,.1)", { r: 23, s: C.line, sw: 4 })}${D.path("M 50 240 Q 60 222 90 226 L 150 236 Q 166 242 150 246 L 66 246 Q 52 246 50 240 Z", "#cdd8de", 2, { fill: "#fff" })}${p.wet ? [0, 1, 2, 3].map((i) => K.drop(196 + i * 12, 216 + (i % 2) * 16, "#8fdcff", 0.55 * p.wet)).join("") : ""}${D.rect(246, 200, 22, 54, "#b5673e", { r: 5, s: C.ink, sw: 2 })}</g>`;
    g += K.beaker(bx, 398, 116, 104, K.mix("#8fd0ea", "#f4f6f2", p.milk), 0.7);
    g += D.path("M 266 238 L 356 238 L 356 384", "#eaf4f9", 7);
    if (p.on && !p.out) g += A.bubbles(350, 14, 330, 384, s.t, 5);
    return g;
  };
  /** 單獨一支試管：右邊的管口是打開的，氣體跑得掉，剩下的才會變輕 */
  const openTube = () => D.path("M 252 40 L 50 40 A 30 30 0 0 0 50 100 L 252 100", "none", 0, { fill: "rgba(255,255,255,.1)" }) + D.path("M 262 32 Q 254 40 244 40 L 50 40 A 30 30 0 0 0 50 100 L 244 100 Q 254 100 262 108", C.line, 4) +
    [[44, 20], [96, 120]].map(([y, to]) => D.path(`M 262 ${y} Q 288 ${y} 310 ${to}`, C.orange, 4) + `<circle cx="310" cy="${to}" r="6" fill="${C.orange}"/>`).join("");
  const heating = (s) => s.fire && s.heat < 1;
  define({
    show: true,
    id: "g8-2-exp-1-1-a",
    code: "CH1 · 1-1A",
    title: "探究實作｜小蘇打粉的加熱分解",
    subtitle: "對應講義 P.2–3｜小蘇打粉加熱後，變成哪三種新物質？",
    state: () => ({ fire: false, out: false, heat: 0, safe: false, tip: "", wetp: false, w1: false, w2: false, tag: K.newMatch(TAG) }),
    watch: ["fire", "out", "paper", "weigh"],
    steps: [
      {
        name: "加熱與熄火",
        ask: "做完實驗，要先熄火還是先移開導管？",
        guess: { opts: ["先熄火", "先移開導管"], right: 1, why: "先熄火的話，試管裡的氣體變冷收縮，石灰水會倒流進熱試管，試管可能破裂。" },
        say: (s) => (s.tip ? s.tip : s.safe ? "導管先離開，再熄火，<b>安全完成</b>" : s.heat >= 1 ? (s.out ? "導管離開了，現在可以<b>熄火</b>" : "石灰水<b>變混濁</b>了！現在要怎麼收尾？") : s.fire ? "看石灰水，冒出來的氣泡讓它<b>慢慢變白</b>" : "點一下<b>酒精燈</b>，開始加熱"),
        svg: (s) => A.defs + rig(s, { on: s.fire, out: s.out, milk: s.heat, wet: s.heat }) + `<g data-act="fire">${A.hit(40, 290, 104, 110)}</g><g data-act="out">${A.hit(310, 220, 200, 180)}</g>` +
          A.text(118, 176, "小蘇打粉", { size: 25 }) + A.tag(412, 180, s.heat >= 1 ? "變混濁" : "澄清石灰水", s.heat >= 1 ? "orange" : null, { size: 25 }) +
          (s.suck ? D.path("M 356 384 L 356 238 L 250 238", "#4db9ee", 12) + A.tag(260, 60, "石灰水倒流進試管！", "orange", { size: 30 }) : ""),
        anim: (s) => s.fire,
        hand: () => [92, 352, 0, -12],
        tasks: (s) => [["加熱到石灰水變混濁", s.heat >= 1], ["用安全的順序收尾", s.safe]],
        panel: (s) => H.row(H.btn(s.fire ? "熄火" : "點火加熱", "fire", null, { kind: "orange", disabled: s.safe }), H.btn("移開導管", "out", null, { disabled: s.heat < 1 || s.out })),
      },
      {
        name: "檢查水和質量",
        ask: "加熱後，剩下的白粉和原來一樣重嗎？",
        guess: { opts: ["一樣重", "變輕了", "變重了"], right: 1, why: "有一部分變成水蒸氣和二氧化碳，從管口跑掉了，所以剩下的固體變輕。" },
        say: (s) => (!s.wetp ? "把<b>藍色試紙</b>拖到試管口的水珠上" : !(s.w1 && s.w2) ? "試紙變<b>粉紅色</b>，表示有水。再秤秤看加熱前後的質量" : "氣體從管口跑掉，少了 <b>1.8 g</b>"),
        svg: (s) => A.defs + openTube() + [0, 1, 2, 3, 4].map((i) => K.drop(172 + i * 16, 62 + (i % 2) * 20, "#8fdcff", 0.8)).join("") + D.path("M 34 88 Q 50 66 84 74 L 120 88 Q 124 96 112 96 L 46 96 Z", "#cdd8de", 2, { fill: "#fff" }) + A.text(150, 134, "管口打開，氣體會跑掉", { size: 24, fill: C.soft }) +
          (s.wetp ? `<g transform="translate(296 70) rotate(90)">${K.strip(0, 0, "#4d86d8", "#f58fb0", { w: 34, h: 80 })}</g>` + A.tag(390, 60, "遇水變粉紅", "orange", { size: 26 }) : A.item(s, "paper", [430, 70], [60, 100], (x, y) => K.strip(x, y - 48, "#4d86d8", "", { w: 34 })) + A.text(430, 158, "氯化亞鈷試紙", { size: 23 })) +
          ["w1", "w2"].map((k, i) => { const x = 134 + i * 252; return `<g data-act="weigh" data-v="${k}">${A.hit(x - 110, 200, 220, 220)}${K.pile(x, 328, 84, "#fff", i ? 11 : 16, 7)}${A.scale(x, 406, s[k] ? (i ? "23.2 g" : "25.0 g") : "按一下")}${A.text(x, 240, i ? "加熱後" : "加熱前", { size: 27 })}</g>`; }).join(""),
        hand: () => [436, 80, -170, -10],
        drags: { paper: A.drop("paper", [430, 70], [150, 0, 200, 150], (s) => { s.wetp = true; }) },
        tasks: (s) => [["用試紙檢查水珠", s.wetp], ["秤加熱前和加熱後的質量", s.w1 && s.w2]],
        panel: (s) => H.btn("試紙碰水珠", "paper", null, { kind: "orange", disabled: s.wetp }) + H.row(H.btn("秤加熱前", "weigh", "w1", { active: s.w1 }), H.btn("秤加熱後", "weigh", "w2", { active: s.w2 })),
      },
      K.match("tag", TAG, {
        name: "找出三種新物質",
        ask: "三種新物質，分別在哪裡？",
        first: "把下面的<b>名牌</b>拖到裝置上",
        done: "小蘇打粉加熱，變成<b>碳酸鈉、水、二氧化碳</b>",
        task: "貼好三種新物質",
        draw: (s) => A.defs + rig(s, { on: false, out: false, milk: 1, wet: 1 }).replace(/<rect x="14".*?>/, (m) => m) + D.rect(0, 366, 520, 74, "#123142", { r: 0 }) + TAG.zones.map((z) => (s.tag.ok[z.k] ? "" : D.rect(z.at[0] - 62, z.at[1] - 21, 124, 42, "rgba(13,34,48,.75)", { r: 12, s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' }) + A.text(z.at[0], z.at[1] + 9, "？", { size: 26, fill: C.orange }))).join("") + D.line(262, 84, 236, 206, C.orange, 3) + D.line(120, 308, 110, 262, C.orange, 3),
      }),
    ],
    tick(s, dt) {
      if (!heating(s) || s.out) return false;
      s.heat = Math.min(1, s.heat + dt / 4);
      return s.heat >= 1;
    },
    acts: Object.assign({
      fire(s) {
        if (s.safe) return;
        s.tip = "";
        s.suck = false;
        if (!s.fire) { s.fire = true; s.out = false; return; }
        s.fire = false;
        if (s.heat <= 0) return;
        if (s.out) s.safe = s.heat >= 1;
        else { s.suck = true; s.heat = 0; s.tip = "<b>石灰水倒流了！</b>導管還在水裡不能熄火。再點火重做一次"; }
      },
      out(s) { if (s.heat >= 1) s.out = true; },
      paper(s) { s.wetp = true; },
      weigh(s, k) { s[k] = true; },
    }, K.matchActs("tag", TAG)),
    quiz: [
      { q: "加熱小蘇打粉產生的氣體，讓澄清石灰水變混濁。這種氣體是？", opts: ["氧氣", "二氧化碳", "氫氣"], a: 1, why: "二氧化碳和石灰水反應，產生白色的碳酸鈣沉澱。", hint: "回想步驟 1，哪一種氣體用石灰水檢驗？" },
      { q: "藍色氯化亞鈷試紙碰到試管口的水珠，會變成？", opts: ["粉紅色", "綠色", "黑色"], a: 0, why: "乾燥時是藍色，遇到水變成粉紅色。", hint: "看步驟 2 的試紙。", at: 1 },
      { q: "為什麼試管口要稍微朝下？", opts: ["讓火比較大", "避免水珠流回熱的管底使試管破裂", "讓二氧化碳比較重"], a: 1, why: "水珠流到高溫的管底，試管冷熱不均會破裂。", hint: "加熱時管口有什麼東西出現？", at: 0 },
      { q: "小蘇打粉分解成碳酸鈉、水和二氧化碳，屬於哪一種變化？", opts: ["物理變化", "化學變化"], a: 1, why: "產生了新的物質，所以是化學變化。", hint: "有沒有新的物質產生？", at: 2 },
    ],
    win: "小蘇打粉受熱，分解成碳酸鈉、水和二氧化碳。",
  });
})(window);
