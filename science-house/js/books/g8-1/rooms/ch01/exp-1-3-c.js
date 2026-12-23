/**
 * exp-1-3-c.js｜1-3 探究實作 3：吐司的探究實驗（講義 P.31–32）
 * A 整片、B 半片、C 半片對折壓緊：比體積、質量、密度
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const T = {
    A: { l: 10, w: 10, h: 2, m: 40, n: "整片吐司" },
    B: { l: 10, w: 5, h: 2, m: 20, n: "半片吐司" },
    C: { l: 5, w: 2.5, h: 2, m: 20, n: "半片對折兩次再壓緊" },
  };
  const V = (k) => T[k].l * T[k].w * T[k].h;
  const ANS = { vol: ["A>B", "B>C"], mass: ["A>B", "B=C"], den: ["A=B", "B<C"] };
  const NAME = { vol: "佔的空間（體積）", mass: "物質的多少（質量）", den: "緊密程度（密度）" };

  function toast(x, y, w, d, h, dense) {
    let g = D.path(`M ${x} ${y} l ${w} 0 l ${d} ${-d * 0.6} l ${-w} 0 Z`, "#b57a3c", 2, { fill: "#fbeccb" }) + D.path(`M ${x} ${y} l ${w} 0 l 0 ${h} l ${-w} 0 Z`, "#b57a3c", 2, { fill: "#e3b673" }) + D.path(`M ${x + w} ${y} l ${d} ${-d * 0.6} l 0 ${h} l ${-d} ${d * 0.6} Z`, "#b57a3c", 2, { fill: "#c98f4c" });
    const n = dense ? 26 : Math.round((w * d) / 330);
    for (let i = 0; i < n; i += 1) {
      const u = ((i * 37) % 97) / 97;
      const v = ((i * 61) % 89) / 89;
      g += D.circle(x + 6 + u * (w - 12) + v * d, y - v * d * 0.6 - 1, dense ? 1.6 : 2.6, "#d9b476");
    }
    return g;
  }

  define({
    id: "g8-1-exp-1-3-c",
    code: "CH1 · 1-3C",
    title: "探究實作｜吐司的探究實驗",
    subtitle: "對應講義 P.31–32｜把吐司壓扁，什麼改變了、什麼沒有變？",
    state: () => ({ cut: false, press: false, rec: {}, cmp: {}, tip: "", ok: false }),
    steps: [
      {
        name: "製作並測量", kicker: "步驟 1 · 準備 A、B、C 三種吐司", title: "切一半、對折壓緊，再量一量",
        round: "吐司工作台", premise: "體積 ＝ 長 × 寬 × 高",
        svg: (s) => {
          let g = toast(26, 170, 130, 62, 34) + D.text(100, 250, "A", { size: 24, fill: "#ffd84a" }) + D.text(100, 274, "整片");
          g += s.cut ? toast(236, 170, 65, 62, 34) + D.text(284, 250, "B", { size: 24, fill: "#ffd84a" }) + D.text(284, 274, "半片") : D.text(330, 160, "還有一片等你切", { fill: "#b7d3e3" });
          if (s.cut) g += s.press ? toast(410, 182, 42, 24, 26, true) + D.text(438, 250, "C", { size: 24, fill: "#ffd84a" }) + D.text(438, 274, "壓緊的半片") : toast(390, 170, 65, 62, 34) + D.text(438, 250, "另外半片", { fill: "#b7d3e3" });
          return g;
        },
        sub: (s) => H.card("測量紀錄", "", H.table(["", "長×寬×高 (cm)", "體積 (cm³)", "質量 (g)", "密度 (g/cm³)"], ["A", "B", "C"].map((k) => (s.rec[k] ? [k, `${T[k].l}×${T[k].w}×${T[k].h}`, V(k), T[k].m, (T[k].m / V(k)).toFixed(2)] : [k, "—", "—", "—", "—"])))),
        tasks: (s) => [["切一半做成 B", s.cut], ["另外半片壓成 C", s.press], ["量完三種吐司", s.rec.A && s.rec.B && s.rec.C]],
        panel: (s) => H.row(H.btn("🔪 切一半", "cut", null, { disabled: s.cut, kind: "orange" }), H.btn("✊ 對折壓緊", "press", null, { disabled: !s.cut || s.press, kind: "orange" })) + H.desc("用尺和電子天平測量：") + H.row(H.btn("量 A", "rec", "A", { active: Boolean(s.rec.A) }), H.btn("量 B", "rec", "B", { active: Boolean(s.rec.B), disabled: !s.cut }), H.btn("量 C", "rec", "C", { active: Boolean(s.rec.C), disabled: !s.press })),
      },
      {
        name: "比大小", kicker: "步驟 2 · 填入 >、<、=", title: "比較三種吐司",
        round: "吐司比一比", premise: "用剛剛的紀錄判斷",
        svg: () => {
          const bar = (y, title, arr, max, u, c) => D.text(20, y + 26, title, { a: "start", size: 16 }) + arr.map((v, i) => D.rect(150, y + i * 21, (v / max) * 270, 16, c[i], { r: 4 }) + D.text(140, y + i * 21 + 14, "ABC"[i], { size: 14 }) + D.text(156 + (v / max) * 270, y + i * 21 + 14, `${v}${u}`, { a: "start", size: 14 })).join("");
          const c = ["#ffd84a", "#f2a65a", "#e07a5f"];
          return bar(18, "體積", [200, 100, 25], 200, " cm³", c) + bar(112, "質量", [40, 20, 20], 40, " g", c) + bar(206, "密度", [0.2, 0.2, 0.8], 0.8, "", c);
        },
        tasks: (s) => [["三種比較都填對", s.ok]],
        panel: (s) => Object.keys(ANS).map((k) => `<div class="kit-q-title">${NAME[k]}</div>` + ["AB", "BC"].map((p, i) => `<div class="kit-cmp"><b>${p[0]}</b>${[">", "=", "<"].map((o) => H.btn(o === ">" ? "＞" : o === "<" ? "＜" : "＝", "cmp", `${k}|${i}|${p[0]}${o === ">" ? "&gt;" : o === "<" ? "&lt;" : "="}${p[1]}`, { active: (s.cmp[k] || [])[i] === `${p[0]}${o}${p[1]}` })).join("")}<b>${p[1]}</b></div>`).join("")).join("") + H.btn("核對", "chk", null, { kind: "teal" }) + (s.tip ? H.pill(s.tip, s.ok ? "success" : "warn") : ""),
      },
    ],
    acts: {
      cut(s) { s.cut = true; },
      press(s) { s.press = true; },
      rec(s, k) { s.rec[k] = true; },
      cmp(s, v) { const [k, i, x] = v.split("|"); s.cmp[k] = s.cmp[k] || []; s.cmp[k][i] = x; s.tip = ""; },
      chk(s) {
        const bad = Object.keys(ANS).filter((k) => ANS[k].some((x, i) => (s.cmp[k] || [])[i] !== x));
        s.ok = bad.length === 0;
        s.tip = s.ok ? "全對！壓扁後體積變小、質量不變，所以密度變大。" : `再看一次圖表：${bad.map((k) => NAME[k]).join("、")}。`;
      },
    },
    quiz: [
      { q: "半片吐司壓緊以後，哪一個沒有改變？", opts: ["體積", "質量", "密度"], a: 1, why: "沒有加吐司也沒有拿走，所含的物質一樣多。", hint: "比較 B 和 C 的紀錄。" },
      { q: "整片 A 和半片 B 的密度相比？", opts: ["A 比較大", "B 比較大", "一樣大"], a: 2, why: "質量和體積都變成一半，相除還是 0.20 g/cm³。", hint: "看紀錄表的密度欄。" },
      { q: "要知道物體含有多少物質，哪個方法不對？", opts: ["用天平和砝碼比較", "用彈簧看被拉長多少", "只量體積，越大就越多"], a: 2, why: "體積大不代表物質多，A 比 C 大很多，但不是塞得比較密。", hint: "鬆鬆的吐司和壓緊的吐司，體積差很多。" },
    ],
    win: "壓緊的吐司比較有嚼勁，就是因為密度變大了。",
  });
})(window);
