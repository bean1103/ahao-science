/**
 * exp-3-1.js｜3-1 探究實作：澱粉與糖分的測定（講義 P.57–59）｜看圖動手版
 * 用碘液找澱粉 → 用本氏液加熱找糖
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = global.ScienceHouse.BioArt;
  const W = [["水", 0], ["澱粉液", 1], ["葡萄糖", 0], ["米飯", 1], ["馬鈴薯", 1], ["蘋果", 0], ["檸檬", 0]];
  const pos = (i) => { if (!i) return [192, 210]; const a = (-120 + (i - 1) * 60) * (Math.PI / 180); return [192 + Math.cos(a) * 128, 210 + Math.sin(a) * 128]; };
  const PIP = [452, 130];
  const n = (s) => Object.keys(s.io).length;
  const near = (p) => W.findIndex((_, i) => { const [x, y] = pos(i); return Math.hypot(p.x - x, p.y + 60 - y) < 62 || Math.hypot(p.x - x, p.y - y) < 52; });
  const drip = (s, i) => { s.io[i] = true; s.last = i; };
  const TB = [["葡萄糖", "#d9412b", "紅"], ["水", "#2e86de", "藍"], ["蘋果汁", "#ee7b2f", "橘"], ["芭樂汁", "#e6c02f", "黃"], ["檸檬汁", "#4fae55", "綠"], ["白飯", "#2e86de", "藍"]];
  const TX = (i) => 50 + i * 84;
  const BOT = [260, 46];
  const add = (s) => { s.ben = true; };
  const mix = (a, b, k) => { const v = (h, j) => parseInt(h.slice(1 + j * 2, 3 + j * 2), 16); return `rgb(${[0, 1, 2].map((j) => Math.round(v(a, j) + (v(b, j) - v(a, j)) * k)).join(",")})`; };

  define({
    show: true,
    id: "g7-1-exp-3-1",
    code: "CH3 · 3-1",
    title: "探究實作｜澱粉與糖分的測定",
    subtitle: "對應講義 P.57–59｜用碘液找澱粉，用本氏液找糖",
    state: () => ({ io: {}, last: -1, ben: false, heat: 0, on: false }),
    watch: ["drip", "ben", "fire"],
    steps: [
      {
        name: "碘液找澱粉",
        ask: "滴碘液，誰會變成藍黑色？",
        guess: { opts: ["有澱粉的", "有甜味的", "全部都會"], right: 0, why: "碘液碰到澱粉會變藍黑色。葡萄糖、蘋果、檸檬沒有變，還是黃褐色。" },
        say: (s) => (s.last < 0 ? "把<b>碘液滴管</b>拖到每一格" : n(s) === 7 ? "澱粉液、米飯、馬鈴薯<b>有澱粉</b>" : W[s.last][1] ? `${W[s.last][0]}變<b>藍黑色</b>，有澱粉` : `${W[s.last][0]}還是<b>黃褐色</b>，沒有澱粉`),
        svg: (s) => {
          let g = A.defs + D.circle(192, 210, 188, "#eef3f6", { s: "#b9c8d1", sw: 5 });
          W.forEach(([name, st], i) => {
            const [x, y] = pos(i);
            const on = s.io[i];
            g += `<g data-act="drip" data-v="${i}">${D.circle(x, y, 53, on ? (st ? "#1c2340" : "#c98a35") : "#dbe9ee", { s: s.last === i ? C.orange : "#8aa3b0", sw: s.last === i ? 7 : 4 })}${A.text(x, y + 9, name, { size: 26, fill: on ? "#fff" : C.ink })}</g>`;
          });
          return g + A.text(452, 36, "碘液", { size: 27, fill: "#f0b45a" }) + A.item(s, "pip", PIP, [80, 146], B.pip("#c98a35")) + A.tag(450, 262, "藍黑色", null, { size: 24 }) + A.text(450, 306, "＝有澱粉", { size: 25 });
        },
        hand: () => [456, 150, -250, 0],
        drags: { pip: Object.assign(A.drop("pip", PIP, [0, 0, 0, 0], () => {}), { end(s) { const p = s.mv; s.mv = null; const i = p && p.go ? near(p) : -1; if (i >= 0) drip(s, i); } }) },
        tasks: (s) => [[`7 格都滴碘液（${n(s)}/7）`, n(s) === 7]],
        panel: (s) => `<div class="kit-three">${W.map((w, i) => H.btn(`${s.io[i] ? "✓ " : ""}${w[0]}`, "drip", i, { disabled: Boolean(s.io[i]) })).join("")}</div>`,
      },
      {
        name: "本氏液找糖",
        ask: "加了本氏液，馬上就變色嗎？",
        guess: { opts: ["馬上變色", "要加熱才會變色"], right: 1, why: "本氏液原本是藍色，隔水加熱後，有糖的才會變色。糖越多越接近紅色。" },
        say: (s) => (s.heat >= 1 ? "糖由少到多：<b>綠、黃、橘、紅</b>" : s.on ? "加熱中，顏色<b>慢慢變了</b>" : s.ben ? "全部都是藍色。點<b>酒精燈</b>加熱" : "把<b>本氏液</b>拖到試管上"),
        svg: (s) => {
          let g = A.defs + A.stand(260, 344, 440, 432) + A.water(14, 492, 210, 336, s.on || s.heat ? "rgba(255,154,120,.45)" : "rgba(143,220,255,.35)");
          TB.forEach(([name, c, t], i) => {
            const x = TX(i);
            const fill = s.ben ? mix("#2e86de", c, s.heat) : "rgba(220,235,240,.55)";
            g += D.path(`M ${x - 21} 190 L ${x - 21} 296 Q ${x - 21} 320 ${x} 320 Q ${x + 21} 320 ${x + 21} 296 L ${x + 21} 190 Z`, "none", 0, { fill }) + D.path(`M ${x - 23} 128 L ${x - 23} 296 Q ${x - 23} 322 ${x} 322 Q ${x + 23} 322 ${x + 23} 296 L ${x + 23} 128`, "#fff", 4.5) + A.text(x, 116, name, { size: name.length > 2 ? 25 : 26 });
            if (s.heat >= 1) g += A.text(x, 266, t, { size: 30, fill: i === 3 ? C.ink : "#fff" });
          });
          if (s.on) g += A.bubbles(24, 470, 220, 330, s.t, 16);
          g += A.glass(14, 492, 172, 336);
          if (s.ben) g += `<g data-act="fire">${A.hit(190, 346, 140, 92)}${A.burner(260, 382, s.on, s.t)}</g>` + (s.heat < 1 && !s.on ? A.text(360, 420, "← 點我加熱", { size: 24, fill: C.orange }) : "");
          else g += A.item(s, "ben", BOT, [128, 78], (x, y) => A.jar(x, y, "本氏液", "#2e86de"));
          return g;
        },
        anim: (s) => s.on,
        hand: (s) => (s.ben ? [264, 418, 0, -10] : [266, 80, 0, 110]),
        drags: { ben: A.drop("ben", BOT, [0, 110, 520, 240], add) },
        tasks: (s) => [["加本氏液", s.ben], ["隔水加熱到變色", s.heat >= 1]],
        panel: (s) => H.row(H.btn("加本氏液", "ben", null, { kind: s.ben ? "" : "orange", disabled: s.ben }), H.btn(s.on ? "加熱中…" : "隔水加熱", "fire", null, { kind: s.ben && s.heat < 1 ? "orange" : "", disabled: !s.ben || s.on || s.heat >= 1 })),
      },
    ],
    tick(s, dt) { s.heat = Math.min(1, s.heat + dt / 4); if (s.heat >= 1) { s.on = false; return true; } return false; },
    acts: { drip, ben: add, fire(s) { if (s.ben && s.heat < 1) s.on = true; } },
    quiz: [
      { q: "碘液碰到哪一種會變藍黑色？", opts: ["澱粉液", "葡萄糖液"], a: 0, why: "碘液是用來檢驗澱粉的。", hint: "回步驟 1，看哪幾格變色。", at: 0 },
      { q: "為什麼要多做一組「水」？", opts: ["讓食物更甜", "當作比較用的對照組", "把顏色洗掉"], a: 1, why: "有對照組，才知道什麼顏色算「沒有變」。", hint: "水裡沒有澱粉也沒有糖。" },
      { q: "本氏液加入哪一種，加熱後會變色？", opts: ["澱粉液", "葡萄糖液"], a: 1, why: "本氏液是用來檢驗葡萄糖的。白飯是澱粉，沒有變色。", hint: "看試管：葡萄糖和白飯，哪個變色？" },
      { q: "含糖量由少到多，本氏液的顏色是？", opts: ["紅、橘、黃、綠", "綠、黃、橘、紅"], a: 1, why: "糖越多，顏色越接近紅色。", hint: "葡萄糖液最甜，它是什麼顏色？" },
    ],
    win: "檸檬很酸，可是裡面也有一點糖。",
  });
})(window);
