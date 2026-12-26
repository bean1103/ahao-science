/**
 * exp-4-5-b.js｜4-5 探究實作三、四：顏色大變身、有色玻璃紙（講義 P.58–59）｜看圖動手版
 * 點不同色光照五張色紙 → 把顏色拖到玩偶身上預測 → 把玻璃紙拖進光線裡
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const L = { w: ["白光", "#ffffff", "rgb"], r: ["紅光", "#ff3b30", "r"], g: ["綠光", "#2fd05a", "g"], b: ["藍光", "#3f7dff", "b"] };
  const P = [["白紙", "rgb"], ["紅紙", "r"], ["綠紙", "g"], ["藍紙", "b"], ["黑紙", ""]];
  const mix = (a, b) => ["r", "g", "b"].filter((k) => a.includes(k) && b.includes(k)).join("");
  const CO = { rgb: ["白色", "#ffffff"], r: ["紅色", "#e8423a"], g: ["綠色", "#27b14e"], b: ["藍色", "#2f6bf0"], "": ["黑色", "#15181b"] };
  const Q = [["w", "白色的臉", "rgb"], ["b", "藍色的身體", "b"], ["r", "紅色的項圈", "r"]];
  const KEY = { r: "r", b: "b", k: "" }; // 顏料罐
  const POT = [["r", [100, 396]], ["b", [260, 396]], ["k", [420, 396]]];
  const ZONE = [["r", [170, 218, 180, 38]], ["w", [172, 60, 176, 154]], ["b", [130, 40, 260, 320]]];
  const FILM = [["r", [100, 388]], ["g", [260, 388]], ["b", [420, 388]]];
  const right = (s) => Q.every(([k, , c]) => s.ans3[k] === mix("r", c));
  const film = (s, k) => { s.f = s.f.includes(k) ? s.f.filter((x) => x !== k) : s.f.concat(k); if (s.f.length === 1) s.f1 = true; if (s.f.length === 2) s.dark = true; };
  const paint = (s, k, v) => { s.ans3[k] = v; s.lit = false; };

  define({
    show: true,
    id: "g8-1-exp-4-5-b",
    code: "CH4 · 4-5B",
    title: "探究實作｜顏色大變身",
    subtitle: "對應講義 P.58–59｜紅光下的藍紙是什麼顏色？玻璃紙能擋住白光嗎？",
    state: () => ({ light: "w", seen: { w: true }, ans3: {}, lit: false, f: [], f1: false, dark: false }),
    watch: ["light", "chk3", "film"],
    steps: [
      {
        name: "色光照色紙",
        ask: "紅光照藍紙，看起來是什麼顏色？",
        guess: { opts: ["藍色", "紫色", "黑色"], right: 2, why: "藍紙只會反射藍光。紅光被它吸收，沒有光進到眼睛，看起來就是黑色。" },
        say: (s) => (s.light === "w" ? "點上面的<b>燈</b>，換不同顏色的光" : `${L[s.light][0]}下，不是${L[s.light][0][0]}色的紙都<b>變黑</b>了（白紙除外）`),
        svg: (s) => {
          let g = A.defs;
          Object.keys(L).forEach((k, i) => {
            const x = 74 + i * 124;
            const on = s.light === k;
            if (on) g += D.path(`M ${x - 34} 84 L 6 236 L 514 236 L ${x + 34} 84 Z`, "none", 0, { fill: L[k][1], extra: 'opacity=".28"' });
            g += `<g data-act="light" data-v="${k}">${A.hit(x - 60, 4, 120, 120)}${D.circle(x, 48, 38, on ? L[k][1] : "#24404f", { s: on ? "#fff" : L[k][1], sw: on ? 6 : 5 })}${A.text(x, 58, L[k][0], { size: 25, fill: on && k === "w" ? C.ink : "#fff" })}</g>`;
          });
          P.forEach(([n, c], i) => {
            const x = 8 + i * 102;
            const res = CO[mix(L[s.light][2], c)];
            g += D.rect(x, 200, 96, 150, res[1], { r: 8, s: "rgba(255,255,255,.7)", sw: 3 }) + A.text(x + 48, 284, res[0], { size: 27, fill: res[0] === "白色" ? C.ink : "#fff" }) + A.text(x + 48, 386, n, { size: 26, fill: C.soft });
          });
          return g + A.text(260, 424, "上面是看起來的顏色，下面是紙的名字", { size: 22, fill: C.soft });
        },
        hand: () => [198, 56, 0, -12],
        sub: (s) => H.table(["", "白光", "紅光", "綠光", "藍光"], P.map(([n, c]) => [n].concat(Object.keys(L).map((k) => (s.seen[k] ? CO[mix(L[k][2], c)][0] : "—"))))),
        tasks: (s) => [[`四種光都照過（${Object.keys(s.seen).length}/4）`, Object.keys(s.seen).length === 4]],
        panel: (s) => `<div class="tool-btn-grid kit-gap">${Object.keys(L).map((k) => H.btn(`${s.seen[k] ? "✓ " : ""}${L[k][0]}`, "light", k, { active: s.light === k })).join("")}</div>`,
      },
      {
        name: "玩偶變色",
        ask: "紅光照下去，玩偶變什麼顏色？",
        say: (s) => { const bad = Q.filter(([k, , c]) => s.ans3[k] !== mix("r", c)); return s.lit ? (right(s) ? "全對！<b>藍色變黑</b>，白色變紅" : `再想想「${bad[0][1]}」，它會<b>反射紅光</b>嗎？`) : Object.keys(s.ans3).length < 3 ? "把下面的<b>顏色</b>拖到臉、項圈、身體" : "都塗好了，點<b>紅燈</b>對答案"; },
        svg: (s) => {
          const ok = s.lit && right(s);
          const orig = { w: "#ffffff", b: CO.b[1], r: CO.r[1] };
          const c = (k) => (s.ans3[k] === undefined ? orig[k] : CO[s.ans3[k]][1]);
          const bad = (k) => s.lit && s.ans3[k] !== mix("r", Q.find((q) => q[0] === k)[2]);
          const ln = (k) => (bad(k) ? { s: C.orange, sw: 7 } : { s: "#fff", sw: 3 });
          let g = A.defs + D.rect(0, 0, 520, 440, s.lit ? "rgba(232,66,58,.28)" : "rgba(255,255,255,.03)", { r: 0 });
          g += D.path("M 146 346 Q 130 230 260 230 Q 390 230 374 346 Z", ln("b").s, ln("b").sw, { fill: c("b") }) + D.path("M 170 92 L 156 26 L 222 56 M 350 92 L 364 26 L 298 56", "#fff", 3, { fill: c("b") }) + D.circle(260, 134, 104, c("b"), ln("b")) + D.circle(260, 148, 76, c("w"), ln("w"));
          const face = s.ans3.w === "" ? "#fff" : C.ink;
          g += D.circle(232, 128, 9, face) + D.circle(288, 128, 9, face) + D.path("M 224 166 q 36 32 72 0", face, 6) + D.rect(180, 224, 160, 26, c("r"), Object.assign({ r: 13 }, ln("r")));
          g += A.text(96, 154, "白臉", { size: 24, fill: C.soft }) + A.text(424, 246, "紅項圈", { size: 24, fill: C.soft }) + A.text(94, 312, "藍身體", { size: 24, fill: C.soft });
          g += `<g data-act="chk3">${A.hit(400, 10, 116, 130)}${D.circle(456, 66, 44, s.lit ? "#ff3b30" : "#5a2a2c", { s: "#fff", sw: 5 })}${A.text(456, 76, "紅燈", { size: 26 })}</g>`;
          g += D.rect(6, 360, 508, 74, "rgba(255,255,255,.08)", { r: 14 }) + (ok ? A.tag(260, 397, "預測全對", "teal", { size: 30 }) : POT.map(([k, h]) => A.item(s, `p${k}`, h, [116, 44], (x, y) => D.rect(x - 58, y - 22, 116, 44, CO[KEY[k]][1], { r: 22, s: "#fff", sw: 3 }) + A.text(x, y + 9, CO[KEY[k]][0], { size: 26 }))).join(""));
          return g;
        },
        hand: () => [104, 400, 150, -230],
        drags: Object.fromEntries(POT.map(([k, h]) => [`p${k}`, A.drop(`p${k}`, h, ZONE.map((z) => z[1]), (s, i) => paint(s, ZONE[i][0], KEY[k]))])),
        tasks: (s) => [["三個部位都預測正確", s.lit && right(s)]],
        panel: (s) => Q.map(([k, n]) => `<div class="kit-q-title">${n}</div><div class="kit-three">${[["r", "紅色"], ["b", "藍色"], ["k", "黑色"]].map(([v, t]) => H.btn(t, "paint", `${k}|${v}`, { active: s.ans3[k] === KEY[v] })).join("")}</div>`).join("") + H.btn("打開紅燈對答案", "chk3", null, { kind: "orange", disabled: Object.keys(s.ans3).length < 3 }),
      },
      {
        name: "疊玻璃紙",
        ask: "最少疊幾張，才能擋住全部白光？",
        guess: { opts: ["1 張", "2 張不同顏色", "3 張不同顏色"], right: 1, why: "第一張只放行一種色光，第二張又把它吸收，就沒有光了。" },
        say: (s) => (s.f.length === 0 ? "把<b>玻璃紙</b>拖到光的路上" : s.f.length === 1 ? `只有<b>${CO[s.f[0]][0][0]}光</b>能通過。再疊一張看看` : `第二張把${CO[s.f[0]][0][0]}光也吸收了，<b>一片黑</b>`),
        svg: (s) => {
          let cur = "rgb";
          let x = 78;
          const cy = 170;
          let g = A.defs + D.rect(20, 60, 54, 220, "#fff", { r: 16, s: "#dbe6ec", sw: 5 }) + A.text(50, 318, "日光燈", { size: 24 });
          const beam = (x1, x2, c) => ["r", "g", "b"].filter((k) => c.includes(k)).map((k) => { const y = cy - 60 + "rgb".indexOf(k) * 60; return D.arrow(x1, y, x2, y, CO[k][1], 13); }).join("");
          s.f.forEach((k, i) => { const nx = 170 + i * 84; g += beam(x + 6, nx - 14, cur) + `<g data-act="film" data-v="${k}">${A.hit(nx - 24, 40, 54, 260)}${D.rect(nx - 8, 50, 20, 240, CO[k][1], { r: 5, s: "#fff", extra: 'opacity=".85"' })}</g>`; cur = mix(cur, k); x = nx + 14; });
          g += beam(x + 6, 396, cur) + A.eye(456, cy, C.teal) + A.tag(446, 262, cur === "" ? "一片黑" : CO[cur][0], cur === "" ? "orange" : "teal", { size: 27 });
          if (!s.f.length) g += D.rect(160, 44, 180, 252, "none", { r: 14, s: C.orange, sw: 3, extra: 'stroke-dasharray="9 8"' });
          g += D.rect(6, 344, 508, 90, "rgba(255,255,255,.08)", { r: 14 });
          FILM.forEach(([k, h]) => { if (!s.f.includes(k)) g += A.item(s, `f${k}`, h, [116, 56], (px, py) => D.rect(px - 58, py - 28, 116, 56, CO[k][1], { r: 6, s: "#fff", sw: 3, extra: 'opacity=".9"' }) + A.text(px, py + 10, CO[k][0], { size: 27 })); });
          return g;
        },
        hand: () => [104, 394, 130, -200],
        drags: Object.fromEntries(FILM.map(([k, h]) => [`f${k}`, A.drop(`f${k}`, h, [110, 20, 300, 300], (s) => film(s, k))])),
        tasks: (s) => [["放一張玻璃紙看看", s.f1], ["疊到完全沒有光", s.dark]],
        panel: (s) => `<div class="kit-three">${[["r", "紅色"], ["g", "綠色"], ["b", "藍色"]].map(([k, n]) => H.btn(s.f.includes(k) ? `拿掉${n}` : n, "film", k, { active: s.f.includes(k) })).join("")}</div>`,
      },
    ],
    acts: {
      light(s, k) { s.light = k; s.seen[k] = true; },
      paint(s, v) { const [k, x] = v.split("|"); paint(s, k, KEY[x]); },
      chk3(s) { if (Object.keys(s.ans3).length === 3) s.lit = true; },
      film,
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
