/** exp-3-2.js｜3-2 酸和鹼的性質（講義 P.8–11）｜試紙變色、加鎂帶／碳酸鈣／油脂、性質分類 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const L = { hcl: ["鹽酸", 1], ac: ["醋酸", 3], soda: ["小蘇打", 8.4], nh: ["氨水", 11], naoh: ["氫氧化鈉", 13.5] };
  const KS = Object.keys(L);
  const T4 = ["hcl", "ac", "nh", "naoh"];
  const ADD = {
    mg: { n: "鎂帶", say: "只有<b>酸</b>會冒泡，產生的是<b>氫氣</b>" },
    ca: { n: "碳酸鈣", say: "只有<b>酸</b>會冒泡，產生的是<b>二氧化碳</b>" },
    oil: { n: "沙拉油", say: "只有<b>鹼</b>能和油混合在一起，所以能做清潔劑" },
  };
  const PROP = {
    items: [
      { name: "藍色石蕊變紅", g: "a", why: "酸讓藍色石蕊試紙變紅。" },
      { name: "摸起來滑滑的", g: "b", why: "鹼能溶解皮膚的油脂，所以有滑膩感。" },
      { name: "加鎂帶產生氫氣", g: "a", why: "酸和活潑金屬反應產生氫氣。" },
      { name: "能溶解油脂", g: "b", why: "所以廚房清潔劑常是鹼性的。" },
      { name: "酚酞變成紅色", g: "b", why: "酚酞在鹼性溶液中是紅色，酸性是無色。" },
      { name: "加大理石會冒泡", g: "a", why: "酸和碳酸鈣反應產生二氧化碳。" },
      { name: "紅色石蕊變藍", g: "b", why: "鹼讓紅色石蕊試紙變藍。" },
    ],
    groups: [["a", "酸的性質"], ["b", "鹼的性質"]],
  };
  define({
    show: true,
    id: "g8-2-exp-3-2",
    code: "CH3 · 3-2",
    title: "探究實作｜酸和鹼的性質",
    subtitle: "對應講義 P.8–11｜不能用嘴巴嚐，要怎麼分出酸和鹼？",
    state: () => ({ liq: "hcl", drop: {}, add: "", seen: {} }),
    watch: ["liq", "drip", "add"],
    steps: [
      {
        name: "試紙變色",
        ask: "鹼性溶液會讓廣用試紙變成什麼顏色？",
        guess: { opts: ["紅、橙色", "綠色", "藍、紫色"], right: 2, why: "酸性是紅、橙、黃，中性是綠色，鹼性是藍、紫色。" },
        say: (s) => (s.drop[s.liq] ? (L[s.liq][1] < 7 ? `${L[s.liq][0]}：藍色石蕊<b>變紅</b>，是酸性` : `${L[s.liq][0]}：紅色石蕊<b>變藍</b>，是鹼性`) : "點<b>滴管</b>，把溶液滴在三張試紙上"),
        svg: (s) => {
          const on = s.drop[s.liq];
          const ph = L[s.liq][1];
          let g = A.defs + K.chips("liq", KS.map((k) => [k, L[k][0]]), s.liq, s.drop, 8, { size: 22 });
          g += `<g data-act="drip">${A.hit(200, 66, 120, 130)}${K.dropper(260, 180, "#cfeaf4")}${on ? "" : D.rect(224, 66, 72, 124, "none", { r: 14, s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' })}</g>`;
          [["紅色石蕊", "#e76a78", ph > 7 ? "#4f7fdc" : "#e76a78"], ["藍色石蕊", "#5f8fe0", ph < 7 ? "#e85a68" : "#5f8fe0"], ["廣用試紙", "#e9c65a", K.ph(ph)]].forEach(([n, c, t], i) => {
            const x = 90 + i * 170;
            g += D.rect(x - 58, 214, 116, 150, c, { r: 8, s: "#fff", sw: 4 });
            if (on) g += D.circle(x, 288, 42, t, { s: "rgba(255,255,255,.6)", sw: 3 }) + K.drop(x, 202, "#cfeaf4", 0.8);
            g += A.text(x, 398, n, { size: 26 }) + (on && c !== t && i < 2 ? A.text(x, 430, i ? "變紅" : "變藍", { size: 26, fill: C.orange }) : on && i < 2 ? A.text(x, 430, "不變", { size: 24, fill: C.soft }) : "");
          });
          return g + (on ? A.tag(430, 110, ph < 7 ? "酸性" : "鹼性", ph < 7 ? "orange" : "teal", { size: 30 }) : "");
        },
        hand: () => [260, 170, 0, -12],
        sub: (s) => H.table(["溶液"].concat(KS.map((k) => L[k][0])), [["酸鹼"].concat(KS.map((k) => (s.drop[k] ? (L[k][1] < 7 ? "酸" : "鹼") : "—")))]),
        tasks: (s) => [[`五種溶液都測過（${Object.keys(s.drop).length}/5）`, Object.keys(s.drop).length === 5]],
        panel: (s) => H.pick(s, "liq", KS.map((k) => [k, `${s.drop[k] ? "✓ " : ""}${L[k][0]}`])) + H.btn("滴在試紙上", "drip", null, { kind: "orange", disabled: Boolean(s.drop[s.liq]) }),
      },
      {
        name: "加東西看反應",
        ask: "把鎂帶放進酸和鹼，誰會冒泡？",
        guess: { opts: ["酸", "鹼", "都會"], right: 0, why: "酸和鎂反應產生氫氣，點火會有爆鳴聲。鹼不會和鎂反應。" },
        say: (s) => (s.add ? ADD[s.add].say : "點上面的<b>東西</b>，同時加進四支試管"),
        svg: (s) => {
          let g = A.defs + K.chips("add", Object.keys(ADD).map((k) => [k, ADD[k].n]), s.add, s.seen, 8);
          g += D.rect(20, 172, 480, 22, "url(#baWood)", { r: 6 }) + D.rect(20, 366, 480, 22, "url(#baWood)", { r: 6 });
          T4.forEach((k, i) => {
            const x = 82 + i * 119;
            const acid = i < 2;
            const mix = s.add === "oil" && !acid;
            g += K.tube(x, 120, { w: 66, h: 256, lv: 0.5, liq: mix ? "rgba(246,226,150,.9)" : "rgba(170,222,240,.8)", top: s.add === "oil" && acid ? ["#f3c83e", 0.16] : null });
            if (s.add === "mg") g += D.path(`M ${x - 8} 290 q 16 16 0 34 q -14 14 4 28`, "#eef3f6", 8);
            if (s.add === "ca") g += K.pile(x, 372, 46, "#f3efe6", 9, 7);
            if ((s.add === "mg" || s.add === "ca") && acid) g += A.bubbles(x - 24, 48, 252, 360, s.t, i ? 6 : 13);
            g += A.text(x, 420, L[k][0], { size: 25, fill: acid ? C.orange : C.teal });
            if (s.add) g += A.text(x, 100, s.add === "oil" ? (acid ? "分兩層" : "混合") : acid ? "冒泡" : "沒反應", { size: 25, fill: (s.add === "oil") !== acid ? C.orange : C.soft });
          });
          return g;
        },
        anim: (s) => s.add === "mg" || s.add === "ca",
        hand: () => [90, 40, 0, -12],
        tasks: (s) => Object.keys(ADD).map((k) => [`加${ADD[k].n}`, Boolean(s.seen[k])]),
        panel: (s) => `<div class="kit-three">${Object.keys(ADD).map((k) => H.btn(ADD[k].n, "add", k, { active: s.add === k })).join("")}</div>`,
      },
      A.sortStep("prop", PROP, { name: "酸和鹼的共同性質", ask: "這是酸的性質，還是鹼的性質？", bin: 270, lh: 42, done: "酸：遇金屬、大理石會<b>冒泡</b>。鹼：<b>滑滑的</b>，能去油" }),
    ],
    sorters: { prop: PROP },
    acts: {
      liq(s, k) { s.liq = k; },
      drip(s) { s.drop[s.liq] = true; },
      add(s, k) { s.add = k; s.seen[k] = true; },
    },
    quiz: [
      { q: "用什麼方法分辨酸和鹼最安全？", opts: ["用嘴巴嚐", "用手摸", "用石蕊試紙測"], a: 2, why: "酸和鹼都可能腐蝕皮膚，不能嚐也不要摸。", hint: "步驟 1 你用了什麼？" },
      { q: "酸和鎂帶反應，產生的氣體是？", opts: ["氧氣", "氫氣", "二氧化碳"], a: 1, why: "靠近火焰會有爆鳴聲。", hint: "加碳酸鈣才會產生二氧化碳。", at: 1 },
      { q: "廚房的油垢，用哪一種清潔劑比較有效？", opts: ["鹼性", "酸性", "中性的水"], a: 0, why: "鹼能和油脂作用，把油帶走。", hint: "看步驟 2 加沙拉油的結果。", at: 1 },
      { q: "酚酞指示劑滴進氨水，會變成？", opts: ["無色", "紅色", "黃色"], a: 1, why: "氨水是鹼性，酚酞在鹼性中呈紅色。", hint: "氨水是酸還是鹼？" },
    ],
    win: "酸鹼不用嚐，試紙和反應都會告訴你。",
  });
})(window);
