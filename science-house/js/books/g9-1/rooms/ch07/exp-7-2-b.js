/**
 * exp-7-2-b.js｜7-2 探究實作：四季變化──直射與斜射（講義 P.213）｜看圖動手版
 * 轉動手電筒，數照亮幾格 → 看夏天和冬天的陽光怎麼照台灣
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const L = { 90: [10, 100], 60: [12, 87], 30: [20, 50] };
  const ANG = [90, 60, 30];
  const G0 = [60, 316];
  const CW = 40;
  const lampAt = (a) => { const c = 60 + (L[a][0] / 2) * CW * 0.5; const r = (a * Math.PI) / 180; return [c + Math.cos(r) * 196, 288 - Math.sin(r) * 196, c]; };
  const SEA = { sum: ["夏至", -23.5, "90", "陽光<b>直直照</b>台灣，最熱"], equ: ["春分、秋分", 0, "66.5", "陽光<b>有點斜</b>，不冷不熱"], win: ["冬至", 23.5, "43", "陽光<b>很斜</b>，同樣的光散得比較開"] };
  const E0 = [330, 184];

  define({
    show: true,
    id: "g9-1-exp-7-2-b",
    code: "CH7 · 7-2B",
    title: "探究實作｜直射和斜射",
    subtitle: "對應講義 P.213｜為什麼夏天比冬天熱？",
    state: () => ({ a: 90, seen: {}, z: "", zs: {} }),
    watch: ["ang", "sea"],
    steps: [
      {
        name: "照手電筒",
        ask: "手電筒斜斜照，亮的地方會？",
        guess: { opts: ["變大", "變小", "一樣大"], right: 0, why: "光散到比較大的地方，每一格分到的光就變少。" },
        say: (s) => (Object.keys(s.seen).length ? `照亮 <b>${L[s.a][0]} 格</b>，每格亮度 <b>${L[s.a][1]}%</b>` : "按住<b>手電筒</b>，往右邊壓低"),
        svg: (s) => {
          const [lx, ly, c] = lampAt(s.a);
          const n = L[s.a][0] / 2;
          const w = n * CW;
          const r = (s.a * Math.PI) / 180;
          const [px, py] = [Math.sin(r) * 50, Math.cos(r) * 50];
          let g = A.defs + `<path d="M ${D.n1(lx - px)} ${D.n1(ly - py)} L ${D.n1(lx + px)} ${D.n1(ly + py)} L ${60 + w} 290 L 60 290 Z" fill="#ffe45c" opacity="${D.n1(0.2 + L[s.a][1] / 220)}"/>` + D.rect(40, 288, 440, 10, "url(#baWood)", { r: 4 });
          for (let i = 0; i < 20; i += 1) { const col = i % 10; const on = col < n; g += D.rect(G0[0] + col * CW, G0[1] + Math.floor(i / 10) * CW, CW, CW, on ? "#ffe45c" : "#1d4353", { r: 0, s: "#dcebf5", sw: 2.5, extra: on ? `fill-opacity="${L[s.a][1] / 100}"` : "" }); }
          g += `<g data-drag="lamp">${A.hit(lx - 66, ly - 60, 132, 120)}<g transform="translate(${D.n1(lx)} ${D.n1(ly)}) rotate(${90 - s.a})"><path d="M -46 30 L -28 -8 L 28 -8 L 46 30 Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>${D.rect(-22, -60, 44, 54, "url(#baSteel)", { r: 8, s: C.ink, sw: 5 })}</g></g>`;
          return g + A.tag(s.a === 90 ? 400 : 116, 60, `角度 ${s.a}°`, "orange", { size: 29 }) + A.text(260, 425, `亮了 ${L[s.a][0]} 格`, { size: 28 });
        },
        hand: () => [lampAt(90)[0] + 10, 84, 130, 60],
        drags: { lamp: { start(s) { s.seen[s.a] = true; }, move(s, x, y) { const d = (Math.atan2(Math.max(5, 288 - y), Math.max(1, x - lampAt(s.a)[2])) * 180) / Math.PI; s.a = ANG.reduce((p, q) => (Math.abs(q - d) < Math.abs(p - d) ? q : p)); s.seen[s.a] = true; } } },
        sub: (s) => H.table(["角度", "照亮", "每格亮度"], ANG.map((a) => [`${a}°`, s.seen[a] ? `${L[a][0]} 格` : "—", s.seen[a] ? `${L[a][1]}%` : "—"])),
        tasks: (s) => [[`三種角度都照過（${Object.keys(s.seen).length}/3）`, Object.keys(s.seen).length === 3]],
        panel: (s) => `<div class="kit-three">${ANG.map((a) => H.btn(`${s.seen[a] ? "✓ " : ""}${a}°`, "ang", a, { active: s.a === a && Boolean(s.seen[a]) })).join("")}</div>`,
      },
      {
        name: "夏天和冬天",
        ask: "夏天比較熱，是因為什麼？",
        guess: { opts: ["地球離太陽比較近", "陽光比較直射"], right: 1, why: "地球斜斜地繞太陽，夏天陽光直射台灣，和遠近沒有關係。" },
        say: (s) => (s.z ? SEA[s.z][3] : "點下面，換<b>季節</b>看看"),
        svg: (s) => {
          const tilt = s.z ? SEA[s.z][1] : 0;
          const R = 118;
          const rad = Math.PI / 180;
          const ta = (23.5 + tilt) * rad; // 台灣中午的位置：從正左邊往上轉
          const [tx, ty] = [E0[0] - Math.cos(ta) * R, E0[1] - Math.sin(ta) * R];
          let g = A.defs + D.circle(-6, 184, 74, "#ffd84a", { s: "#ff9d4d", sw: 6 });
          [-104, -62, 62, 104].forEach((d) => { g += D.arrow(84, 184 + d, 168, 184 + d, "rgba(255,216,74,.55)", 5); });
          g += D.circle(E0[0], E0[1], R, "#3f9bd8", { s: C.ink, sw: 5 }) + `<path d="M ${E0[0]} ${E0[1] - R} A ${R} ${R} 0 0 1 ${E0[0]} ${E0[1] + R} Z" fill="rgba(6,14,26,.6)"/>`;
          g += `<g transform="rotate(${tilt} ${E0[0]} ${E0[1]})">${D.line(E0[0], E0[1] - R - 34, E0[0], E0[1] + R + 24, "#fff", 5)}${D.line(E0[0] - R, E0[1], E0[0] + R, E0[1], "#fff", 3, 'stroke-dasharray="9 8"')}</g>` + A.text(E0[0] + Math.sin(tilt * rad) * 152 + 14, E0[1] - 128, "北", { size: 25, a: "start" });
          g += D.arrow(84, ty, tx - 14, ty, "#ffd84a", 11) + D.circle(tx, ty, 11, C.orange, { s: "#fff", sw: 4 }) + A.text(tx + 20, ty + 9, "台灣", { size: 28, a: "start" });
          if (s.z) g += A.tag(118, 34, `中午高度 ${SEA[s.z][2]}°`, "orange", { size: 25 });
          return g + P.chips("sea", [["sum", "夏至"], ["equ", "春分、秋分"], ["win", "冬至"]], s.z, s.zs, 366, { size: 28, h: 66 });
        },
        hand: (s) => (s.z ? [600, 600, 0, 0] : [92, 410, 0, -10]),
        tasks: (s) => [["看過夏至", Boolean(s.zs.sum)], ["看過冬至", Boolean(s.zs.win)]],
        panel: (s) => `<div class="kit-three">${Object.keys(SEA).map((k) => H.btn(`${s.zs[k] ? "✓ " : ""}${SEA[k][0]}`, "sea", k, { active: s.z === k })).join("")}</div>`,
      },
    ],
    acts: { ang(s, a) { s.a = Number(a); s.seen[a] = true; }, sea(s, k) { s.z = k; s.zs[k] = true; } },
    quiz: [
      { q: "陽光越斜，每一格分到的光？", opts: ["越多", "越少"], a: 1, why: "同樣的光，要分給比較多格。", hint: "回步驟 1，比較 90° 和 30°。", at: 0 },
      { q: "為什麼會有四季？", opts: ["地球斜斜地繞著太陽轉", "地球離太陽忽遠忽近"], a: 0, why: "地軸斜了 23.5 度，陽光直射的地方就會變。", hint: "回步驟 2，看地球中間那條白線。", at: 1 },
      { q: "台灣冬天的中午，影子會？", opts: ["比夏天長", "比夏天短"], a: 0, why: "冬天太陽比較低，影子就比較長。", hint: "陽光很斜的時候，影子會怎樣？", at: 1 },
    ],
    win: "台灣夏天的時候，澳洲正在過冬天。",
  });
})(window);
