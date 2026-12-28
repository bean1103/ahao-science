/** exp-6-2.js｜6-2 影響摩擦力的因素（講義 P.47–48）｜翻面、加砝碼、換接觸面，找出恰好移動的拉力 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const SET = [
    { key: "face", list: [["a", "甲面（大面）", 40], ["b", "乙面（小面）", 40]], how: "先翻<b>大面</b>和<b>小面</b>比一比" },
    { key: "load", list: [["0", "只有木塊", 40], ["50", "＋50 gw", 60], ["100", "＋100 gw", 80]], how: "把<b>砝碼</b>放上去再拉" },
    { key: "surf", list: [["desk", "桌面", 40], ["sand", "砂紙", 70], ["glass", "玻璃", 20]], how: "換不同的<b>接觸面</b>再拉" },
  ];
  const cur = (s) => SET[Math.min(2, s.step)].list.find((q) => q[0] === s.pick[SET[Math.min(2, s.step)].key]);
  const done = (s, i) => SET[i].list.every((q) => s.rec[SET[i].key + q[0]]);
  const setF = (s, f) => {
    if (s.go) return;
    s.f = Math.max(0, Math.min(90, f));
    if (s.f >= cur(s)[2]) { s.f = cur(s)[2]; s.go = true; s.rec[SET[s.step].key + cur(s)[0]] = true; }
  };
  const scene = (s) => {
    const c = cur(s);
    const st = SET[Math.min(2, s.step)];
    const small = st.key === "face" && c[0] === "b";
    const [w, h] = small ? [84, 128] : [150, 76];
    const surf = st.key === "surf" ? c[0] : "desk";
    const mv = s.mvd || 0;
    const x = 120 + mv;
    const bot = 300;
    const pull = s.f * 0.7;
    let g = A.defs + K.chips("pick", st.list.map((q) => [q[0], q[1]]), c[0], Object.fromEntries(st.list.map((q) => [q[0], s.rec[st.key + q[0]]])), 8, { size: 24 });
    g += surf === "desk" ? D.rect(10, bot, 500, 26, "url(#baWood)", { r: 4 }) : surf === "sand" ? D.rect(10, bot, 500, 26, "#a5763f", { r: 4 }) + Array.from({ length: 60 }, (_, i) => D.circle(16 + i * 8.3, bot + 2 + D.rnd(i, 1) * 4, 3.5, "#6d4a22")).join("") : D.rect(10, bot, 500, 26, "rgba(170,225,245,.55)", { r: 4, s: "#e9fbff", sw: 3 });
    g += K.block(x, bot, w, h, "url(#baWood)", small ? "乙面" : "甲面", 25);
    if (st.key === "load" && c[0] !== "0") g += K.block(x, bot - h, c[0] === "50" ? 60 : 84, c[0] === "50" ? 40 : 52, "#c9b24a", c[0], 24);
    const sx = x + w / 2;
    g += D.line(sx, bot - 34, sx + 14 + pull * 0.35, bot - 34, "#b3c4cd", 6) + D.rect(sx + 14 + pull * 0.35, bot - 58, 130, 48, C.paper, { r: 11, s: C.ink, sw: 3.5 }) + A.text(sx + 79 + pull * 0.35, bot - 25, `${s.f} gw`, { size: 27, fill: C.ink });
    const hx = Math.min(486, sx + 164 + pull * 0.35);
    g += `<g data-drag="pull">${A.hit(hx - 90, bot - 100, 150, 110)}${D.path(`M ${hx - 22} ${bot - 54} l 30 0 q 14 0 14 14 l 0 22 q -4 14 -20 14 l -24 0 q -12 -8 -8 -24 Z`, C.ink, 3.5, { fill: "#f6c9a0" })}</g>`;
    if (s.f) g += D.arrow(x + 40, bot + 58, x + 40 + s.f * 2, bot + 58, C.orange, 9) + D.arrow(x - 10, bot + 58, x - 10 - s.f * 1.2, bot + 58, C.teal, 9) + A.text(x + 60, bot + 98, "拉力", { size: 24, fill: C.orange }) + A.text(x - 42, bot + 98, "摩擦力", { size: 24, fill: C.teal });
    return g + (s.go ? A.tag(380, 116, "動了！", "orange", { size: 34 }) : A.tag(400, 116, s.f ? "還沒動" : "慢慢拉", null, { size: 28 })) + A.text(462, 424, `恰好移動：${s.go ? c[2] : "？"} gw`, { size: 24, a: "end" });
  };
  const step = (i, o) => Object.assign({
    say: (s) => (s.go ? (done(s, i) ? o.end : `拉到 <b>${cur(s)[2]} gw</b> 恰好移動。換下一個`) : s.f ? "還沒動，摩擦力和拉力<b>一樣大</b>。再用力" : `${SET[i].how}，把<b>手</b>往右拉`),
    svg: scene,
    anim: (s) => s.go && s.mvd < 34,
    hand: () => [410, 270, 70, 0],
    drags: { pull: { start(s, x) { s.px = x; s.f0 = s.f; }, move(s, x) { if (!s.go) setF(s, Math.round((s.f0 + (x - s.px) * 0.8) / 10) * 10); }, end() {} } },
    sub: (s) => H.table(SET[i].list.map((q) => q[1]), [SET[i].list.map((q) => (s.rec[SET[i].key + q[0]] ? `${q[2]} gw` : "—"))]),
    tasks: (s) => SET[i].list.map((q) => [`測「${q[1]}」`, Boolean(s.rec[SET[i].key + q[0]])]),
    panel: (s) => H.row(...SET[i].list.map((q) => H.btn(`${s.rec[SET[i].key + q[0]] ? "✓ " : ""}${q[1]}`, "pick", q[0], { active: cur(s)[0] === q[0] }))) + H.btn("多拉 10 gw", "more", null, { kind: "orange", disabled: s.go }),
  }, o);
  define({
    show: true,
    id: "g8-2-exp-6-2",
    code: "CH6 · 6-2",
    title: "探究實作｜影響摩擦力的因素",
    subtitle: "對應講義 P.47–48（探究實作 6-1）｜木塊重 100 gw，數字是模擬的",
    state: () => ({ f: 0, go: false, mvd: 0, pick: { face: "a", load: "0", surf: "desk" }, rec: {} }),
    watch: ["pick", "more"],
    steps: [
      step(0, { name: "翻面", ask: "接觸面積變小，摩擦力會變小嗎？", guess: { opts: ["會變小", "會變大", "不變"], right: 2, why: "同一個木塊，大面和小面都是 40 gw。摩擦力和接觸面積沒有關係。" }, end: "大面和小面都是 40 gw，<b>和面積無關</b>" }),
      step(1, { name: "加砝碼", ask: "木塊變重，摩擦力會怎樣？", guess: { opts: ["變大", "變小", "不變"], right: 0, why: "壓在接觸面上的力越大，摩擦力越大。" }, end: "越重，摩擦力<b>越大</b>：40、60、80 gw" }),
      step(2, { name: "換接觸面", ask: "哪一種表面最難拉動？", guess: { opts: ["桌面", "砂紙", "玻璃"], right: 1, why: "表面越粗糙，摩擦力越大。砂紙最大，玻璃最小。" }, end: "越粗糙，摩擦力越大：<b>砂紙 ＞ 桌面 ＞ 玻璃</b>" }),
    ],
    onStep(s) { s.f = 0; s.go = false; s.mvd = 0; if (s.step > 2) s.go = true; },
    tick(s, dt) { if (s.go) s.mvd = Math.min(34, s.mvd + dt * 60); return false; },
    acts: {
      pick(s, k) { s.pick[SET[s.step].key] = String(k); s.f = 0; s.go = false; s.mvd = 0; },
      more(s) { setF(s, s.f + 10); },
    },
    quiz: [
      { q: "用 20 gw 拉木塊，木塊沒有動。這時摩擦力是？", opts: ["0 gw", "20 gw", "40 gw"], a: 1, why: "物體靜止，摩擦力和拉力一樣大、方向相反。", hint: "物體不動，左右的力要怎樣？" },
      { q: "下列哪一個不會影響最大靜摩擦力？", opts: ["接觸面的粗糙程度", "物體的重量", "接觸面積的大小"], a: 2, why: "翻面以後，恰好移動的拉力還是 40 gw。", hint: "回想步驟 1 的結果。" },
      { q: "鞋底有花紋，是為了？", opts: ["增加摩擦力，避免滑倒", "減少摩擦力", "讓鞋子變輕"], a: 0, why: "粗糙的鞋底比較不容易滑。", hint: "砂紙和玻璃，哪一個比較滑？" },
      { q: "想輕鬆推動一個重箱子，可以？", opts: ["在箱子上再放東西", "在箱子下面裝輪子", "在地上鋪砂紙"], a: 1, why: "滾動的摩擦力比滑動小很多。", hint: "哪一個方法讓摩擦力變小？" },
    ],
    win: "摩擦力看兩件事：壓得多重、表面多粗糙。",
  });
})(window);
