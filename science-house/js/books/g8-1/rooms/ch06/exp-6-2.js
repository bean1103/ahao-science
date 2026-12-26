/**
 * exp-6-2.js｜6-2 探究實作：生活中常見元素的性質與分類（講義 P.40–41）｜看圖動手版
 * 把砂紙、電路、鐵鎚拖到五種元素上測試 → 用紀錄分出金屬與非金屬
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const E = {
    al: { n: "鋁棒", c: "#cfd8de", dull: "#97a3ab", shine: true, cond: true, hit: "變扁", col: "銀白色", g: "m" },
    fe: { n: "鐵棒", c: "#b9c2c8", dull: "#7d5b4a", shine: true, cond: true, hit: "變扁", col: "銀灰色", g: "m" },
    cu: { n: "銅棒", c: "#e08a52", dull: "#8a5a3c", shine: true, cond: true, hit: "變扁", col: "紅棕色", g: "m" },
    gr: { n: "石墨棒", c: "#3b4046", dull: "#2d3135", shine: false, cond: true, hit: "碎裂", col: "黑色", g: "n" },
    su: { n: "硫塊", c: "#f2dc3f", dull: "#e0cb3a", shine: false, cond: false, hit: "碎裂", col: "黃色", g: "n" },
  };
  const IDS = Object.keys(E);
  const cnt = (s) => Object.keys(s.rec).length;
  const TOOL = { sand: ["砂紙", [92, 50]], cond: ["燈泡", [260, 50]], hit: ["鐵鎚", [428, 50]] };
  const KS = Object.keys(TOOL);
  const full = (s, k) => KS.every((t) => s.rec[k + t]);
  const test = (s, k) => { s.act = k; s.rec[s.el + k] = true; };
  const tool = {
    sand: (x, y) => D.rect(x - 48, y - 24, 96, 48, "#c79a63", { r: 6, s: C.ink, sw: 4 }) + A.text(x, y + 9, "砂紙", { size: 25, fill: C.ink }),
    cond: (x, y, on) => (on ? D.circle(x, y - 12, 44, "#ffe98a", { extra: 'opacity=".35"' }) : "") + D.circle(x, y - 12, 27, on ? "#ffe04a" : "#d5e3ea", { s: C.ink, sw: 4 }) + D.rect(x - 13, y + 13, 26, 20, "#8c9aa3", { r: 4, s: C.ink, sw: 3 }) + D.path(`M ${x - 9} ${y - 6} l 5 -11 l 5 11 l 5 -11 l 5 11`, C.ink, 3),
    hit: (x, y) => D.rect(x - 44, y - 5, 92, 15, "#a5814c", { r: 6, s: C.ink, sw: 3 }) + D.rect(x - 58, y - 28, 38, 60, "#8fa4b0", { r: 7, s: C.ink, sw: 4 }),
  };
  const cfg = {
    groups: [["m", "金屬"], ["n", "非金屬"]],
    items: ["gr", "al", "su", "cu", "fe"].map((k) => ({ name: E[k].n, g: E[k].g, note: `${E[k].shine ? "有" : "無"}金屬光澤、${E[k].cond ? "會" : "不"}導電、敲了${E[k].hit}`, why: k === "gr" ? "能導電，但敲了會碎。" : E[k].g === "m" ? "有光澤、能導電、敲不碎。" : "不導電，敲了會碎。" })),
  };

  define({
    show: true,
    id: "g8-1-exp-6-2",
    code: "CH6 · 6-2",
    title: "探究實作｜常見元素的性質與分類",
    subtitle: "對應講義 P.40–41｜磨一磨、接上電路、敲一敲，分出金屬與非金屬",
    state: () => ({ el: "al", act: "", rec: {} }),
    sorters: { cls: cfg },
    watch: ["test"],
    steps: [
      {
        name: "三種測試",
        ask: "哪一種能導電，卻不是金屬？",
        guess: { opts: ["銅", "石墨", "硫"], right: 1, why: "石墨能導電，但沒有金屬光澤，敲了會碎，所以是非金屬。" },
        say: (s) => {
          const e = E[s.el];
          const end = cnt(s) === 15 ? "全部測完了" : full(s, s.el) ? "點下面換一種" : "";
          if (!s.act) return `把<b>工具</b>拖到${e.n}上面`;
          return { sand: e.shine ? "磨亮後，有<b>金屬光澤</b>" : "<b>沒有</b>金屬光澤", cond: e.cond ? "燈泡亮了，<b>能導電</b>" : "燈泡不亮，<b>不能導電</b>", hit: e.hit === "變扁" ? "變扁沒有碎，<b>有延展性</b>" : "敲碎了，<b>沒有延展性</b>" }[s.act] + (end ? `。${end}` : "");
        },
        svg: (s) => {
          const e = E[s.el];
          const sanded = s.rec[`${s.el}sand`];
          let g = A.defs + D.rect(70, 268, 380, 20, "url(#baSteel)", { r: 6 });
          const T = e.c === "#3b4046" ? "#fff" : C.ink;
          if (s.act === "hit") {
            g += e.hit === "變扁" ? D.path("M 100 266 L 100 206 L 206 206 Q 260 244 314 206 L 420 206 L 420 266 Z", C.ink, 4, { fill: e.c }) : [[104, 214, 100, -8], [212, 232, 46, 14], [268, 210, 40, 32], [306, 224, 60, -14], [374, 236, 44, 8]].map(([x, y, w, a]) => `<g transform="rotate(${a} ${x + w / 2} ${y})">${D.rect(x, y, w, 30, e.c, { r: 4, s: C.ink, sw: 3 })}</g>`).join("");
            g += `<g transform="rotate(-62 300 160)">${tool.hit(280, 170)}</g>`;
          } else {
            g += D.rect(100, 200, 320, 66, sanded ? e.c : e.dull, { r: 16, s: C.ink, sw: 4 });
            if (sanded && e.shine) g += D.path("M 122 214 L 398 214", "rgba(255,255,255,.95)", 8) + D.path("M 392 170 l 8 20 l 20 8 l -20 8 l -8 20 l -8 -20 l -20 -8 l 20 -8 Z", "#fff", 1, { fill: "#fff" });
            g += A.text(260, 246, e.n, { size: 28, fill: sanded ? T : "#fff" });
          }
          if (s.act === "sand") g += tool.sand(180, 186);
          if (s.act === "cond") g += D.path("M 100 234 L 40 234 L 40 140 L 224 140 M 296 140 L 480 140 L 480 234 L 420 234", e.cond ? "#ffe04a" : "#7b93a0", 6) + D.rect(70, 122, 84, 36, "#2c4a5c", { r: 7, s: "#fff", sw: 3 }) + A.text(112, 149, "電池", { size: 23 }) + tool.cond(260, 128, e.cond);
          KS.forEach((k) => { const [n, h] = TOOL[k]; if (s.act === k) return; g += A.item(s, k, h, [116, 64], (x, y) => tool[k](x, y), Boolean(s.rec[s.el + k])) + A.text(h[0], 115, s.rec[s.el + k] ? "✓" : k === "sand" ? "" : n, { size: 23, fill: s.rec[s.el + k] ? C.teal : C.soft }); });
          const next = full(s, s.el) ? IDS.find((k) => !full(s, k)) : "";
          IDS.forEach((k, i) => { const x = 6 + i * 102; const cur = s.el === k; g += `<g data-act="el" data-v="${k}">${D.rect(x, 330, 100, 84, cur ? C.paper : "rgba(255,255,255,.1)", { r: 14, s: k === next ? C.orange : cur ? "#fff" : "rgba(255,255,255,.35)", sw: k === next ? 6 : 3 })}${D.rect(x + 18, 344, 64, 20, E[k].c, { r: 6, s: C.ink, sw: 2 })}${A.text(x + 50, 398, E[k].n, { size: 23, fill: cur ? C.ink : "#fff" })}${full(s, k) ? D.circle(x + 88, 336, 14, C.teal, { s: C.ink, sw: 2 }) + A.text(x + 88, 344, "✓", { size: 21, fill: C.ink }) : ""}</g>`; });
          return g;
        },
        hand: () => [98, 84, 80, 130],
        drags: Object.fromEntries(KS.map((k) => [k, A.drop(k, TOOL[k][1], [50, 132, 420, 170], (s) => test(s, k))])),
        sub: (s) => H.table(["元素", "光澤", "導電", "敲擊", "顏色"], IDS.map((k) => [E[k].n, s.rec[`${k}sand`] ? (E[k].shine ? "有" : "無") : "—", s.rec[`${k}cond`] ? (E[k].cond ? "會" : "不會") : "—", s.rec[`${k}hit`] ? E[k].hit : "—", s.rec[`${k}sand`] ? E[k].col : "—"])),
        tasks: (s) => [[`完成 15 項測試（${cnt(s)}/15）`, cnt(s) === 15]],
        panel: (s) => `<div class="kit-three">${IDS.map((k) => H.btn(E[k].n, "el", k, { active: s.el === k })).join("")}</div><div class="kit-three">${[["sand", "砂紙磨"], ["cond", "測導電"], ["hit", "鐵鎚敲"]].map(([k, n]) => H.btn(`${s.rec[s.el + k] ? "✓ " : ""}${n}`, "test", k, { kind: s.rec[s.el + k] ? "teal" : "orange" })).join("")}</div>`,
      },
      A.sortStep("cls", cfg, { name: "分類", ask: "它是金屬，還是非金屬？", done: "要看<b>好幾項</b>，不能只看導電", lh: 42 }),
    ],
    acts: { el(s, k) { s.el = k; s.act = ""; }, test },
    quiz: [
      { q: "哪一種元素能導電，卻不是金屬？", opts: ["硫", "石墨", "鋁"], a: 1, why: "石墨是能導電的非金屬。", hint: "看紀錄表，誰會導電但敲了會碎？" },
      { q: "金屬可以打成薄片、拉成細線，這種性質叫？", opts: ["延展性", "助燃性", "溶解度"], a: 0, why: "所以能做成鋁箔和銅線。", hint: "用鐵鎚敲金屬，它是變扁還是碎裂？" },
      { q: "用砂紙磨金屬表面，目的是？", opts: ["讓它變輕", "除去表面的氧化物，看到原本的光澤", "讓它變熱"], a: 1, why: "金屬表面常有氧化物，磨掉才看得到光澤，也比較好導電。", hint: "比較鐵棒磨之前和磨之後。" },
      { q: "導電性最好的金屬是？", opts: ["鐵", "鋁", "銀"], a: 2, why: "銀第一、銅第二。電線多用銅，是因為銀太貴。", hint: "不是常拿來做電線的銅，而是更貴的那一種。" },
    ],
    win: "判斷金屬要看好幾項性質，不能只看一項。",
  });
})(window);
