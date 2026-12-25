/**
 * exp-4-5-b.js｜4-5 探究實作三、四：顏色大變身、有色玻璃紙（講義 P.58–59）
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const L = { w: ["白光", "#ffffff", "rgb"], r: ["紅光", "#ff3b30", "r"], g: ["綠光", "#2fd05a", "g"], b: ["藍光", "#3f7dff", "b"] };
  const P = [["白紙", "rgb"], ["紅紙", "r"], ["綠紙", "g"], ["藍紙", "b"], ["黑紙", ""]];
  const mix = (a, b) => ["r", "g", "b"].filter((k) => a.includes(k) && b.includes(k)).join("");
  const C = { rgb: ["白色", "#ffffff"], r: ["紅色", "#e23b33"], g: ["綠色", "#27b14e"], b: ["藍色", "#2f6bf0"], "": ["黑色", "#15181b"] };
  const Q = [["w", "白色的臉", "rgb"], ["b", "藍色的身體", "b"], ["r", "紅色的項圈", "r"]];

  define({
    id: "g8-1-exp-4-5-b",
    code: "CH4 · 4-5B",
    title: "探究實作｜顏色大變身",
    subtitle: "對應講義 P.58–59｜紅光下的藍紙是什麼顏色？玻璃紙能擋住白光嗎？",
    state: () => ({ light: "w", seen: { w: true }, ans3: {}, tip: "", ok: false, f: [], f1: false, dark: false }),
    steps: [
      {
        name: "色光照色紙", kicker: "步驟 1 · 在黑色紙筒裡觀察", title: "換不同色光，照同樣五張紙",
        round: (s) => `${L[s.light][0]}照射`, premise: "色紙只反射自己的顏色",
        svg: (s) => {
          let g = D.path("M 220 56 L 20 210 L 500 210 L 300 56 Z", "none", 0, { fill: L[s.light][1], extra: 'opacity=".2"' }) + D.rect(216, 14, 88, 42, "#2c4a5c", { r: 8, s: "#fff" }) + D.text(260, 42, L[s.light][0], { size: 18, fill: s.light === "w" ? "#fff" : L[s.light][1] });
          P.forEach(([n, c], i) => {
            const x = 16 + i * 99;
            const res = C[mix(L[s.light][2], c)];
            g += D.rect(x, 150, 92, 84, res[1], { r: 6, s: "rgba(255,255,255,.55)" }) + D.text(x + 46, 200, res[0], { size: 18, fill: res[0] === "白色" ? "#172b3a" : "#fff" }) + D.text(x + 46, 260, n, { size: 17 });
          });
          return g + D.text(260, 288, "上面寫的是看起來的顏色，下面是紙本來的名字", { size: 14, fill: "#b7d3e3" });
        },
        sub: (s) => H.card("觀察紀錄", "", H.table(["", "白光", "紅光", "綠光", "藍光"], P.map(([n, c]) => [n].concat(Object.keys(L).map((k) => (s.seen[k] ? C[mix(L[k][2], c)][0] : "—")))))),
        tasks: (s) => [[`四種光都照過（${Object.keys(s.seen).length}/4）`, Object.keys(s.seen).length === 4]],
        panel: (s) => `<div class="tool-btn-grid kit-gap">${Object.keys(L).map((k) => H.btn(L[k][0], "light", k, { active: s.light === k })).join("")}</div>` + H.pill("不透明的物體只反射和自己同色的光，其他色光被吸收。沒有光反射到眼睛，看起來就是黑色。"),
      },
      {
        name: "玩偶變色", kicker: "步驟 2 · 先預測再照光", title: "紅光照這個玩偶，每個部位變什麼顏色？",
        round: (s) => (s.ok ? "紅光照射" : "白光照射"), premise: "臉白、身體藍、項圈紅",
        svg: (s) => {
          const c = (k) => C[s.ok ? mix("r", k) : k][1];
          return D.rect(0, 0, 520, 300, s.ok ? "rgba(226,59,51,.18)" : "rgba(255,255,255,.04)", { r: 0 }) + D.path("M 170 250 Q 160 170 260 170 Q 360 170 350 250 Z", "#fff", 2, { fill: c("b") }) + D.circle(260, 104, 82, c("b"), { s: "#fff" }) + D.circle(260, 116, 62, c("rgb")) + D.circle(238, 96, 7, "#111") + D.circle(282, 96, 7, "#111") + D.path("M 228 128 q 32 28 64 0", "#111", 4) + D.rect(196, 170, 128, 16, c("r"), { r: 8, s: "#fff" }) + D.text(430, 110, "臉", { size: 17 }) + D.line(414, 106, 322, 112, "#fff", 1.5) + D.text(430, 182, "項圈", { size: 17 }) + D.line(408, 178, 326, 178, "#fff", 1.5) + D.text(430, 240, "身體", { size: 17 }) + D.line(408, 236, 340, 230, "#fff", 1.5);
        },
        tasks: (s) => [["三個部位都預測正確", s.ok]],
        panel: (s) => Q.map(([k, n]) => `<div class="kit-q-title">${n}</div><div class="kit-three">${[["r", "紅色"], ["b", "藍色"], ["", "黑色"]].map(([v, t]) => H.btn(t, "guess", `${k}|${v}`, { active: s.ans3[k] === v })).join("")}</div>`).join("") + H.btn("🔴 打開紅光", "chk3", null, { kind: "orange", disabled: Object.keys(s.ans3).length < 3 }) + (s.tip ? H.pill(s.tip, s.ok ? "success" : "warn") : ""),
      },
      {
        name: "疊玻璃紙", kicker: "步驟 3 · 有色的透明物", title: "疊幾張玻璃紙，才能擋住白光？",
        round: "日光燈與玻璃紙", premise: (s) => `透過的光：${s.f.length ? (C[s.f.reduce(mix, "rgb")] || C[""])[0].replace("黑色", "沒有光") : "白色"}`,
        svg: (s) => {
          let cur = "rgb";
          let x = 90;
          let g = D.rect(20, 60, 56, 170, "#fff", { r: 12 }) + D.text(48, 256, "日光燈");
          const beam = (x1, x2, c) => (c ? ["r", "g", "b"].filter((k) => c.includes(k)).map((k) => { const i = "rgb".indexOf(k); return D.arrow(x1, 100 + i * 45, x2, 100 + i * 45, C[k][1], 7); }).join("") : "");
          s.f.forEach((k, i) => { const nx = 190 + i * 95; g += beam(x, nx - 8, cur); g += D.rect(nx - 6, 50, 14, 190, C[k][1], { r: 3, extra: 'opacity=".75"' }) + D.text(nx, 262, `${C[k][0][0]}色`, { size: 15 }); cur = mix(cur, k); x = nx + 14; });
          g += beam(x, 420, cur) + D.path("M 440 145 Q 468 118 500 145 Q 468 172 440 145 Z", "#3a2a20", 3, { fill: "#fff" }) + D.circle(462, 145, 10, "#3a2a20") + D.text(468, 214, cur === "" ? "一片黑" : C[cur][0], { size: 19, fill: "#ffd84a" });
          return g;
        },
        tasks: (s) => [["放一張玻璃紙，看透過的光", s.f1], ["用最少張數擋住全部白光", s.dark]],
        panel: (s) => `<div class="kit-three">${[["r", "紅色"], ["g", "綠色"], ["b", "藍色"]].map(([k, n]) => H.btn(s.f.includes(k) ? `✓ ${n}` : `＋${n}`, "film", k, { active: s.f.includes(k) })).join("")}</div>` + H.pill(s.f.length === 0 ? "紅色玻璃紙只讓紅光透過，其他色光被吸收。" : s.f.length === 1 ? `只有${C[s.f[0]][0][0]}光能透過。` : `第一張只放行${C[s.f[0]][0][0]}光，第二張又把${C[s.f[0]][0][0]}光吸收，所以沒有光透過。理論上兩張不同顏色就夠了。`, s.f.length > 1 ? "success" : ""),
      },
    ],
    acts: {
      light(s, k) { s.light = k; s.seen[k] = true; },
      guess(s, v) { const [k, x] = v.split("|"); s.ans3[k] = x; s.tip = ""; s.ok = false; },
      chk3(s) { const bad = Q.filter(([k, , c]) => s.ans3[k] !== mix("r", c)); s.ok = bad.length === 0; s.tip = s.ok ? "全對！白色反射紅光變紅色，藍色把紅光吸收變黑色，紅色還是紅色。" : `再想想「${bad[0][1]}」：它會反射紅光嗎？可以回步驟 1 看紀錄。`; },
      film(s, k) { s.f = s.f.includes(k) ? s.f.filter((x) => x !== k) : s.f.concat(k); if (s.f.length === 1) s.f1 = true; if (s.f.length === 2) s.dark = true; },
    },
    quiz: [
      { q: "在白光下，為什麼紅紙看起來是紅色？", opts: ["紅紙吸收紅光", "紅紙只反射紅光", "紅紙自己會發紅光"], a: 1, why: "其他色光被吸收，只有紅光反射到眼睛。", hint: "進到你眼睛的是哪一種色光？" },
      { q: "綠紙在紅光下看起來是？", opts: ["紅色", "綠色", "黑色"], a: 2, why: "綠紙吸收紅光，沒有光反射出來。", hint: "看步驟 1 的紀錄表。" },
      { q: "白光通過藍色玻璃紙，透過來的是？", opts: ["藍光", "白光", "紅光"], a: 0, why: "藍色玻璃紙只讓藍光透過。", hint: "有色透明物讓哪一種光通過？" },
      { q: "透過紅色玻璃紙看藍色的字（白光下），字看起來是？", opts: ["藍色", "黑色", "紅色"], a: 1, why: "藍字只反射藍光，藍光被紅色玻璃紙吸收。", hint: "藍光能通過紅色玻璃紙嗎？" },
    ],
    win: "看到什麼顏色，要看「照什麼光」和「反射什麼光」。",
  });
})(window);
