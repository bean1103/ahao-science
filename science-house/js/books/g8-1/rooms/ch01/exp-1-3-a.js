/**
 * exp-1-3-a.js｜1-3 探究實作 1：物體體積的測量（講義 P.25–27）
 * 量筒平視讀數 → 排水法測石頭 → 用石頭把乒乓球壓下去
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;

  // 量筒：0~250 mL 對應 y 270~50
  const Y = (v) => 270 - v * 0.88;
  function cylinder(x, level, max) {
    let g = D.rect(x + 3, Y(level), 104, 270 - Y(level), "rgba(90,180,230,.55)", { r: 2 });
    g += D.path(`M ${x} 40 L ${x} 272 L ${x + 110} 272 L ${x + 110} 40`, "#cfe6f0", 3) + D.rect(x - 16, 272, 142, 10, "#9fc0d0", { r: 4 });
    for (let v = 10; v <= max; v += 10) {
      const big = v % 50 === 0;
      g += D.line(x + 110, Y(v), x + 110 - (big ? 26 : 13), Y(v), "#fff", big ? 2.2 : 1.3);
      if (big) g += D.text(x + 118, Y(v) + 5, v, { a: "start", size: 15 });
    }
    return g;
  }
  const stone = (x, y) => D.path(`M ${x - 40} ${y} Q ${x - 44} ${y - 34} ${x - 10} ${y - 40} Q ${x + 34} ${y - 42} ${x + 40} ${y - 14} Q ${x + 42} ${y} ${x + 26} ${y} Z`, "#c5b8a5", 2, { fill: "#8f8371" });
  const ball = (x, y) => D.circle(x, y, 26, "#fff4dd", { s: "#f28c38", sw: 2.5 });
  const LV = { none: 100, stone: 160, ball: 104, both: 200 };
  const NAME = { none: "只有水", stone: "放入石頭", ball: "只放乒乓球", both: "石頭綁住乒乓球" };

  define({
    id: "g8-1-exp-1-3-a",
    code: "CH1 · 1-3A",
    title: "探究實作｜物體體積的測量（排水法）",
    subtitle: "對應講義 P.25–27｜正確讀量筒，量出石頭和會浮起來的乒乓球體積",
    state: () => ({ eye: "", eyeOk: false, put: "none", seen: { none: true }, vs: 0, vb: 0, tip: "", ok: false }),
    steps: [
      {
        name: "讀量筒", kicker: "步驟 1 · 視線要在哪裡？", title: "選一個位置讀水面刻度",
        round: "量筒讀數", premise: (s) => ({ high: "俯視讀到約 61 mL", mid: "平視讀到 57 mL", low: "仰視讀到約 53 mL" }[s.eye] || "選擇眼睛的高度"),
        svg: (s) => {
          let g = D.path("M 90 40 L 90 262 L 250 262 L 250 40", "#cfe6f0", 3);
          const y = (v) => 262 - (v - 40) * 8;
          g += D.path(`M 92 ${y(57) - 10} Q 170 ${y(57) + 10} 248 ${y(57) - 10} L 248 260 L 92 260 Z`, "none", 0, { fill: "rgba(90,180,230,.55)" });
          for (let v = 41; v <= 66; v += 1) {
            const b = v % 5 === 0;
            g += D.line(250, y(v), 250 - (b ? 34 : 18), y(v), "#fff", b ? 2.2 : 1.2);
            if (b) g += D.text(206, y(v) + 5, v, { size: 15 });
          }
          [["high", 40], ["mid", y(57)], ["low", 212]].forEach(([k, ey]) => {
            const on = s.eye === k;
            const col = on ? (k === "mid" ? "#7ee3bd" : "#ff8a5c") : "#6f8c9b";
            g += `<g data-act="eye" data-v="${k}">${D.rect(382, ey - 20, 120, 40, "rgba(0,0,0,.001)")}${D.path(`M 400 ${ey} Q 420 ${ey - 18} 440 ${ey} Q 420 ${ey + 18} 400 ${ey} Z`, col, 3, { fill: "#fff" })}${D.circle(418, ey, 7, "#172b3a")}${D.text(450, ey + 6, { high: "俯視", mid: "平視", low: "仰視" }[k], { a: "start", fill: col, size: 16 })}</g>`;
            if (on) g += D.line(396, ey, 170, y(57), col, 2.5, 'stroke-dasharray="7 5"');
          });
          return g;
        },
        tasks: (s) => [["用正確的視線讀出水的體積", s.eyeOk]],
        panel: (s) => H.row(H.btn("俯視", "eye", "high", { active: s.eye === "high" }), H.btn("平視", "eye", "mid", { active: s.eye === "mid" }), H.btn("仰視", "eye", "low", { active: s.eye === "low" })) +
          (s.eye ? H.pill(s.eye === "mid" ? "正確！視線和水面最低處平行，讀到 57 mL。" : s.eye === "high" ? "俯視時讀到的刻度會偏大。" : "仰視時讀到的刻度會偏小。", s.eye === "mid" ? "success" : "warn") : ""),
      },
      {
        name: "排水法", kicker: "步驟 2 · 水面上升多少，體積就是多少", title: "量石頭和乒乓球的體積",
        round: (s) => NAME[s.put], premise: (s) => `水面在 ${LV[s.put]} mL`,
        svg: (s) => {
          const lv = LV[s.put];
          let g = cylinder(170, lv, 250);
          if (s.put === "stone" || s.put === "both") g += stone(225, 268);
          if (s.put === "both") g += ball(225, 190) + D.line(225, 216, 225, 232, "#ffd84a", 2);
          if (s.put === "ball") g += ball(225, Y(lv) - 14);
          g += D.arrow(150, Y(lv), 168, Y(lv), "#ffd84a", 3) + D.text(144, Y(lv) + 6, `${lv} mL`, { a: "end", fill: "#ffd84a", size: 18 });
          if (s.put === "ball") g += D.text(420, 150, "浮起來了！", { fill: "#ffb494", size: 17 }) + D.text(420, 174, "沒有全部在水裡", { fill: "#ffb494", size: 15 });
          return g;
        },
        sub: (s) => H.card("水面紀錄", "單位 mL", H.table(["", "只有水", "放石頭", "石頭＋乒乓球"], [["水面刻度", 100, s.seen.stone ? 160 : "—", s.seen.both ? 200 : "—"]])),
        tasks: (s) => [["看看只放乒乓球會怎樣", Boolean(s.seen.ball)], ["算出石頭和乒乓球的體積", s.ok]],
        panel: (s) => `<div class="tool-btn-grid kit-gap">${Object.keys(NAME).map((k) => H.btn(NAME[k], "put", k, { active: s.put === k })).join("")}</div>` +
          H.slider(s, "vs", "石頭的體積", 0, 100, 10, " mL") + H.slider(s, "vb", "乒乓球的體積", 0, 100, 10, " mL") + H.btn("核對體積", "vol", null, { kind: "teal", disabled: !(s.seen.stone && s.seen.both) }) + (s.tip ? H.pill(s.tip, s.ok ? "success" : "warn") : ""),
      },
    ],
    onInput(s) { s.tip = ""; },
    acts: {
      eye(s, v) { s.eye = v; if (v === "mid") s.eyeOk = true; },
      put(s, v) { s.put = v; s.seen[v] = true; },
      vol(s) {
        s.ok = s.vs === 60 && s.vb === 40;
        s.tip = s.ok ? "石頭 160 − 100 = 60 mL；乒乓球 200 − 160 = 40 mL。" : s.vs !== 60 ? "石頭：用放石頭後的刻度，減掉只有水的刻度。" : "乒乓球：用「石頭＋乒乓球」的刻度，減掉「放石頭」的刻度。";
      },
    },
    quiz: [
      { q: "讀量筒刻度時，視線應該？", opts: ["從上往下看", "和水面最低處平行", "從下往上看"], a: 1, why: "平視才不會讀得太大或太小。", hint: "回步驟 1 比較三個位置讀到的數字。" },
      { q: "為什麼要用石頭綁住乒乓球？", opts: ["讓乒乓球完全沉到水裡", "讓乒乓球變重比較好拿", "讓水變多"], a: 0, why: "排水法要讓物體完全浸入水中，排開的水才等於它的體積。", hint: "只放乒乓球時，它有一部分露在外面。" },
      { q: "食鹽放進水裡會溶解，可以用排水法測體積嗎？", opts: ["可以，直接倒進水裡", "不行，要改用不會溶解食鹽的液體"], a: 1, why: "溶解後就量不出原本的體積，可以改用沙拉油等不溶食鹽的液體。", hint: "溶解之後，水面上升的體積還等於食鹽的體積嗎？" },
    ],
    win: "1 mL ＝ 1 cm³，兩種單位可以互換。",
  });
})(window);
