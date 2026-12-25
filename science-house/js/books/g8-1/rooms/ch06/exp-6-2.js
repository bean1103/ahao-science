/**
 * exp-6-2.js｜6-2 探究實作：生活中常見元素的性質與分類（講義 P.40–41）
 * 鋁、鐵、銅、石墨、硫：砂紙磨、測導電、鐵鎚敲
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const E = {
    al: { n: "鋁棒", c: "#cfd8de", dull: "#97a3ab", shine: true, cond: true, hit: "變扁", col: "銀白色", g: "m" },
    fe: { n: "鐵棒", c: "#b9c2c8", dull: "#7d5b4a", shine: true, cond: true, hit: "變扁", col: "銀灰色", g: "m" },
    cu: { n: "銅棒", c: "#e08a52", dull: "#8a5a3c", shine: true, cond: true, hit: "變扁", col: "紅棕色", g: "m" },
    gr: { n: "石墨棒", c: "#3b4046", dull: "#2d3135", shine: false, cond: true, hit: "碎裂", col: "黑色", g: "n" },
    su: { n: "硫塊", c: "#f2dc3f", dull: "#e0cb3a", shine: false, cond: false, hit: "碎裂", col: "黃色", g: "n" },
  };
  const IDS = Object.keys(E);
  const cnt = (s) => Object.keys(s.rec).length;

  define({
    id: "g8-1-exp-6-2",
    code: "CH6 · 6-2",
    title: "探究實作｜常見元素的性質與分類",
    subtitle: "對應講義 P.40–41｜磨一磨、接上電路、敲一敲，分出金屬與非金屬",
    state: () => ({ el: "al", act: "", rec: {}, cls: {}, tip: "", ok: false }),
    steps: [
      {
        name: "三種測試", kicker: "步驟 1 · 五種元素 × 三種測試", title: "砂紙磨、測導電、鐵鎚敲",
        round: (s) => E[s.el].n, premise: (s) => `已完成 ${cnt(s)} / 15`,
        svg: (s) => {
          const e = E[s.el];
          const r = (k) => s.rec[s.el + k];
          if (s.act === "cond") {
            const on = e.cond;
            const c = on ? "#ffd84a" : "#6f8c9b";
            let g = D.path("M 110 210 L 60 210 L 60 70 L 200 70 M 320 70 L 460 70 L 460 210 L 400 210", c, 4) + D.rect(110, 190, 290, 40, e.c, { r: 8, s: "#fff" }) + D.text(255, 216, e.n, { size: 18, fill: s.el === "gr" ? "#fff" : "#172b3a" });
            g += D.rect(200, 50, 120, 40, "#2c4a5c", { r: 6, s: "#fff" }) + D.text(260, 76, "1.5 V × 2", { size: 16 }) + D.circle(60, 140, 26, on ? "#ffe98a" : "#3a4d5c", { s: "#fff", extra: on ? 'style="filter:drop-shadow(0 0 14px #ffd84a)"' : "" }) + D.text(60, 146, "燈泡", { size: 14, fill: on ? "#4a2c08" : "#fff" });
            return g + D.text(260, 276, on ? "燈泡亮了：能導電" : "燈泡不亮：不能導電", { size: 20, fill: on ? "#7ee3bd" : "#ffb494" });
          }
          if (s.act === "hit") {
            const flat = e.hit === "變扁";
            let g = D.rect(110, 220, 300, 24, "#6b7b85", { r: 4 });
            g += flat ? D.path("M 150 218 L 150 196 L 226 196 Q 260 212 294 196 L 370 196 L 370 218 Z", "#fff", 2, { fill: e.c }) : [[150, 196, 60, -8], [218, 204, 34, 12], [262, 190, 26, 30], [296, 200, 40, -14], [350, 206, 24, 8]].map(([x, y, w, a]) => `<g transform="rotate(${a} ${x} ${y})">${D.rect(x, y, w, 16, e.c, { r: 2, s: "#fff", sw: 1 })}</g>`).join("");
            return g + `<g transform="rotate(-24 260 150)">${D.rect(226, 130, 70, 38, "#9fb4c0", { r: 6, s: "#fff" })}${D.rect(292, 142, 130, 14, "#a5814c", { r: 5 })}</g>` + D.text(260, 280, flat ? "變扁，沒有碎：有延展性" : "碎掉了：沒有延展性", { size: 20, fill: flat ? "#7ee3bd" : "#ffb494" });
          }
          const sanded = r("sand");
          let g = D.rect(90, 120, 340, 60, sanded ? e.c : e.dull, { r: 12, s: "#fff" }) + D.text(260, 98, e.n, { size: 22 });
          if (sanded && e.shine) g += D.path("M 120 134 L 400 134", "rgba(255,255,255,.9)", 6) + D.path("M 380 100 l 6 14 l 14 6 l -14 6 l -6 14 l -6 -14 l -14 -6 l 14 -6 Z", "#fff", 1, { fill: "#fff" });
          if (s.act === "sand") g += D.rect(170, 172, 100, 26, "#c79a63", { r: 4 }) + D.text(220, 191, "砂紙", { fill: "#3a2a10", size: 14 }) + D.text(260, 250, e.shine ? "磨亮後有金屬光澤" : s.el === "gr" ? "表面黑亮，但不是金屬" : "沒有金屬光澤", { size: 20, fill: e.shine ? "#7ee3bd" : "#ffb494" });
          else g += D.text(260, 250, "選一種測試", { size: 18, fill: "#b7d3e3" });
          return g;
        },
        sub: (s) => H.card("實驗紀錄", "講義 P.40 表格", H.table(["元素", "光澤", "導電", "敲擊", "顏色"], IDS.map((k) => [E[k].n, s.rec[`${k}sand`] ? (E[k].shine ? "金屬光澤" : "無金屬光澤") : "—", s.rec[`${k}cond`] ? (E[k].cond ? "會" : "不會") : "—", s.rec[`${k}hit`] ? E[k].hit : "—", s.rec[`${k}sand`] ? E[k].col : "—"]))),
        tasks: (s) => [[`完成 15 項測試（${cnt(s)}/15）`, cnt(s) === 15]],
        panel: (s) => `<div class="kit-three">${IDS.map((k) => H.btn(E[k].n, "el", k, { active: s.el === k })).join("")}</div><div class="kit-three">${[["sand", "砂紙磨"], ["cond", "測導電"], ["hit", "鐵鎚敲"]].map(([k, n]) => H.btn(`${s.rec[s.el + k] ? "✓ " : ""}${n}`, "test", k, { kind: s.rec[s.el + k] ? "teal" : "orange" })).join("")}</div>`,
      },
      {
        name: "分類", kicker: "步驟 2 · 用紀錄表當證據", title: "哪些是金屬？哪些是非金屬？",
        round: "金屬與非金屬", premise: "不能只看導電這一項",
        svg: (s) => [["m", "金屬", 16, "#7ee3bd"], ["n", "非金屬", 268, "#ffb494"]].map(([g, n, x, c]) => D.rect(x, 24, 236, 256, "rgba(255,255,255,.07)", { r: 12, s: c }) + D.text(x + 118, 56, n, { size: 20, fill: c }) + IDS.filter((k) => s.cls[k] === g).map((k, i) => D.rect(x + 38, 72 + i * 40, 160, 32, E[k].c, { r: 8, s: "#fff" }) + D.text(x + 118, 94 + i * 40, E[k].n, { fill: k === "gr" ? "#fff" : "#172b3a", size: 17 })).join("")).join(""),
        tasks: (s) => [["五種元素分類正確", s.ok]],
        panel: (s) => IDS.map((k) => `<div class="kit-pair"><b>${E[k].n}</b>${H.btn("金屬", "cls", `${k}|m`, { active: s.cls[k] === "m" })}${H.btn("非金屬", "cls", `${k}|n`, { active: s.cls[k] === "n" })}</div>`).join("") + H.btn("核對分類", "chk", null, { kind: "teal", disabled: Object.keys(s.cls).length < 5 }) + (s.tip ? H.pill(s.tip, s.ok ? "success" : "warn") : ""),
      },
    ],
    acts: {
      el(s, k) { s.el = k; s.act = ""; },
      test(s, k) { s.act = k; s.rec[s.el + k] = true; },
      cls(s, v) { const [k, g] = v.split("|"); s.cls[k] = g; s.tip = ""; s.ok = false; },
      chk(s) { const bad = IDS.filter((k) => s.cls[k] !== E[k].g); s.ok = !bad.length; s.tip = s.ok ? "正確！鋁、鐵、銅有金屬光澤、能導電、有延展性；石墨和硫敲了會碎。石墨是能導電的非金屬。" : bad.includes("gr") ? "再看石墨：它能導電，但有金屬光澤嗎？敲了會變扁還是碎裂？" : `再看看${bad.map((k) => E[k].n).join("、")}的紀錄。`; },
    },
    quiz: [
      { q: "哪一種元素能導電，卻不是金屬？", opts: ["硫", "石墨", "鋁"], a: 1, why: "石墨是能導電的非金屬。", hint: "看紀錄表，誰會導電但敲了會碎？" },
      { q: "金屬可以打成薄片、拉成細線，這種性質叫？", opts: ["延展性", "助燃性", "溶解度"], a: 0, why: "所以能做成鋁箔和銅線。", hint: "用鐵鎚敲金屬，它是變扁還是碎裂？" },
      { q: "用砂紙磨金屬表面，目的是？", opts: ["讓它變輕", "除去表面的氧化物，看到原本的光澤", "讓它變熱"], a: 1, why: "金屬表面常有氧化物，磨掉才看得到光澤，也比較好導電。", hint: "比較鐵棒磨之前和磨之後。" },
      { q: "導電性最好的金屬是？", opts: ["鐵", "鋁", "銀"], a: 2, why: "銀第一、銅第二。電線多用銅，是因為銀太貴。", hint: "不是常拿來做電線的銅，而是更貴的那一種。" },
    ],
    win: "判斷金屬要看好幾項性質，不能只看一項。",
  });
})(window);
