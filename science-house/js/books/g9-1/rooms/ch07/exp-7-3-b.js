/**
 * exp-7-3-b.js｜7-3 探究實作：模擬日食／月食（籃球與桌球，講義 P.224–225）｜看圖動手版
 * 拖著月球擋住太陽，看三種日食 → 把月球拖進地球的影子，看月食
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const Y0 = 132;
  const EX = 462;
  const SX = 20;
  const sun = () => D.circle(SX, Y0, 92, "rgba(255,216,74,.22)") + D.circle(SX, Y0, 74, "#ffd84a", { s: "#ff9d4d", sw: 5 }) + A.text(SX + 4, Y0 + 10, "太陽", { size: 27, a: "start", fill: C.ink });
  const ball = (x, y, r, lit) => D.circle(x, y, r, "#38474f", { s: "#fff", sw: 3 }) + (lit ? `<path d="M ${D.n1(x)} ${D.n1(y - r + 1)} A ${r - 1} ${r - 1} 0 0 0 ${D.n1(x)} ${D.n1(y + r - 1)} Z" fill="#fff3c0"/>` : "");
  const earth = (x, r) => D.circle(x, Y0, r, "#3f9bd8", { s: C.ink, sw: 4 }) + `<path d="M ${x} ${Y0 - r} A ${r} ${r} 0 0 1 ${x} ${Y0 + r} Z" fill="rgba(6,14,26,.6)"/>`;
  const box = (inner, title) => D.rect(150, 246, 220, 188, "#0a1a24", { r: 18, s: "#3e6577", sw: 3 }) + `<clipPath id="sky"><rect x="152" y="248" width="216" height="184" rx="16"/></clipPath><g clip-path="url(#sky)">${inner}</g>` + A.text(140, 276, title, { size: 24, a: "end", fill: C.soft });
  const SOL = { tot: ["日全食", "太陽<b>全部被擋住</b>，月球離我們比較近"], ann: ["日環食", "月球比較遠、看起來小，剩下<b>一圈光</b>"], par: ["日偏食", "只擋住<b>一部分</b>的太陽"] };
  const solar = (s) => { const d = Math.abs(s.my - Y0); return d > 46 ? "" : d > 7 ? "par" : s.mx >= 356 ? "tot" : "ann"; };
  const LUN = { tot: ["月全食", "整個躲進影子，變成<b>暗紅色</b>"], par: ["月偏食", "只有<b>一部分</b>進到影子裡"] };
  const lunar = (s) => { const d = Math.abs(s.ly - Y0); return d > 44 ? "" : d > 13 ? "par" : "tot"; };
  const SPOT = { tot: [384, Y0], ann: [316, Y0], par: [384, Y0 - 26] };

  define({
    show: true,
    id: "g9-1-exp-7-3-b",
    code: "CH7 · 7-3B",
    title: "探究實作｜日食和月食",
    subtitle: "對應講義 P.224–225｜誰擋住了誰？",
    state: () => ({ mx: 350, my: 52, ly: 40, so: {}, lu: {} }),
    watch: ["sol", "lun"],
    steps: [
      {
        name: "日食",
        ask: "日食的時候，誰在中間？",
        guess: { opts: ["月球", "地球", "太陽"], right: 0, why: "月球跑到太陽和地球中間，把太陽擋住了。" },
        say: (s) => { const k = solar(s); return k ? SOL[k][1] : "把<b>月球</b>拖到太陽和地球<b>中間</b>"; },
        svg: (s) => {
          const k = solar(s);
          const tip = s.mx + 76;
          let g = A.defs + `<path d="M ${SX + 6} ${Y0 - 74} L ${EX} ${Y0 - 34} L ${EX} ${Y0 + 34} L ${SX + 6} ${Y0 + 74} Z" fill="#ffe45c" opacity=".16"/>` + D.line(100, Y0, 420, Y0, "rgba(255,255,255,.3)", 3, 'stroke-dasharray="8 9"') + sun();
          g += `<path d="M ${D.n1(s.mx)} ${D.n1(s.my - 20)} L ${D.n1(tip)} ${D.n1(s.my + (s.my - Y0) * 0.2)} L ${D.n1(s.mx)} ${D.n1(s.my + 20)} Z" fill="#050d14" opacity=".85"/>` + earth(EX, 34) + A.text(EX, Y0 + 66, "地球", { size: 25 });
          g += `<g data-drag="mo">${A.hit(s.mx - 46, s.my - 46, 92, 92)}${ball(s.mx, s.my, 20, true)}${D.circle(s.mx, s.my, 30, "none", { s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' })}</g>` + `<g pointer-events="none">${A.text(s.mx, s.my + (s.my < 90 ? 56 : -38), "月球", { size: 25 })}</g>`;
          const r = s.mx >= 356 ? 66 : 50;
          const off = (s.my - Y0) * 2.6;
          return g + box(D.circle(260, 340, 60, "#ffd84a") + (k === "tot" ? D.circle(260, 340, 76, "rgba(255,255,255,.35)") : "") + D.circle(260, 340 + off, r, "#0a1a24", { s: k === "tot" ? "#fff" : "none", sw: 4 }), "抬頭看") + (k ? A.tag(446, 340, SOL[k][0], "orange", { size: 30 }) : "");
        },
        hand: (s) => (Object.keys(s.so).length ? [600, 600, 0, 0] : [356, 60, 0, 74]),
        drags: { mo: { start(s, x, y) { s.off = [s.mx - x, s.my - y]; }, move(s, x, y) { s.mx = Math.max(306, Math.min(396, x + s.off[0])); s.my = Math.max(44, Math.min(212, y + s.off[1])); if (Math.abs(s.my - Y0) < 9) s.my = Y0; const k = solar(s); if (k) s.so[k] = true; } } },
        tasks: (s) => ["tot", "ann", "par"].map((k) => [{ tot: "日全食：月球近一點", ann: "日環食：月球遠一點", par: "日偏食：沒有對齊" }[k], Boolean(s.so[k])]),
        panel: (s) => `<div class="kit-three">${Object.keys(SOL).map((k) => H.btn(`${s.so[k] ? "✓ " : ""}${SOL[k][0]}`, "sol", k)).join("")}</div>`,
      },
      {
        name: "月食",
        ask: "月全食的月亮，是什麼顏色？",
        guess: { opts: ["全黑，看不見", "暗紅色", "藍色"], right: 1, why: "地球的大氣讓紅光彎進影子裡，照在月球上。" },
        say: (s) => { const k = lunar(s); return k ? LUN[k][1] : "把<b>月球</b>往下拖，進到地球的影子"; },
        svg: (s) => {
          const k = lunar(s);
          const x = 424;
          let g = A.defs + sun() + `<path d="M 250 ${Y0 - 40} L 520 ${Y0 - 24} L 520 ${Y0 + 24} L 250 ${Y0 + 40} Z" fill="#050d14" opacity=".9"/>` + earth(250, 40) + A.text(250, Y0 + 74, "地球", { size: 25 }) + A.text(338, Y0 + 9, "影子", { size: 23, fill: C.soft });
          g += `<g data-drag="ml">${A.hit(x - 46, s.ly - 46, 92, 92)}${k === "tot" ? D.circle(x, s.ly, 17, "#b5452c", { s: "#fff", sw: 3 }) : ball(x, s.ly, 17, true)}${D.circle(x, s.ly, 27, "none", { s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' })}</g><g pointer-events="none">${A.text(x + 34, s.ly + 9, "月球", { size: 25, a: "start" })}</g>`;
          const off = (Y0 - s.ly) * 4.1;
          return g + box(D.circle(260, 340, 58, k === "tot" ? "#b5452c" : "#ffe9a0") + (k === "par" ? `<clipPath id="mo"><circle cx="260" cy="340" r="58"/></clipPath><g clip-path="url(#mo)">${D.circle(260, 340 + off, 112, "#2a1512", { extra: 'opacity=".9"' })}</g>` : ""), "抬頭看") + (k ? A.tag(446, 340, LUN[k][0], "orange", { size: 30 }) : A.text(446, 348, "滿月", { size: 28, fill: C.soft }));
        },
        hand: (s) => (Object.keys(s.lu).length ? [600, 600, 0, 0] : [430, 50, 0, 80]),
        drags: { ml: { start(s, x, y) { s.off = [0, s.ly - y]; }, move(s, x, y) { s.ly = Math.max(36, Math.min(214, y + s.off[1])); const k = lunar(s); if (k) s.lu[k] = true; } } },
        tasks: (s) => [["月偏食：進去一部分", Boolean(s.lu.par)], ["月全食：整個進去", Boolean(s.lu.tot)]],
        panel: (s) => H.row(H.btn(`${s.lu.par ? "✓ " : ""}月偏食`, "lun", "par"), H.btn(`${s.lu.tot ? "✓ " : ""}月全食`, "lun", "tot")),
      },
    ],
    acts: { sol(s, k) { [s.mx, s.my] = SPOT[k]; s.so[k] = true; }, lun(s, k) { s.ly = k === "tot" ? Y0 : Y0 - 28; s.lu[k] = true; } },
    quiz: [
      { q: "日食和月食，各在農曆什麼時候？", opts: ["日食初一，月食十五", "日食十五，月食初一"], a: 0, why: "初一月球在中間，十五地球在中間。", hint: "日食時月球在哪裡？那天看得到月亮嗎？", at: 0 },
      { q: "日環食為什麼會剩一圈光？", opts: ["月球離地球比較遠", "月球離地球比較近"], a: 0, why: "比較遠，看起來就比較小，擋不住整個太陽。", hint: "回步驟 1，把月球往左拖遠一點。", at: 0 },
      { q: "為什麼不是每個月都有日食？", opts: ["月球走的路斜了約 5 度", "月球有時候會消失"], a: 0, why: "大部分的時候，三個沒有剛好排成一直線。", hint: "把月球拖高一點，還擋得住太陽嗎？", at: 0 },
    ],
    win: "看日食一定要用專用的濾鏡，不能直接看太陽。",
  });
})(window);
