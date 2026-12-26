/**
 * exp-5-5-b.js｜5-5 探究實作 2、3：熱對流、冷熱反轉（講義 P.25–27）｜看圖動手版
 * 拖酒精燈換加熱位置 → 抽掉塑膠片 → 把冷氣機和電暖器裝到房間裡
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const LAMP = [260, 372];
  const SX = { l: 160, r: 360 };
  const fire = (s, v) => { if (s.side !== v) s.sp = 0; s.side = v; s.on = true; s.seen[v] = true; };
  const pullOut = (s) => { if (!s.pull) s.pull = 0.01; };
  const UNIT = { ac: ["冷氣機", 8, "up", "#6fcbff"], heater: ["電暖器", 268, "down", C.orange] };

  define({
    show: true,
    id: "g8-1-exp-5-5-b",
    code: "CH5 · 5-5B",
    title: "探究實作｜熱對流與冷熱反轉",
    subtitle: "對應講義 P.25–27｜茶渣在水裡繞圈圈，抽掉塑膠片後紅墨水往哪跑？",
    state: () => ({ side: "", ph: 0, sp: 0, on: false, seen: {}, setup: "hotTop", pull: 0, cx: 0, res: {}, ac: "", heater: "" }),
    watch: ["fire", "pull"],
    steps: [
      {
        name: "茶渣繞圈圈",
        ask: "加熱左邊，左邊的水會往哪跑？",
        guess: { opts: ["往上", "往下", "不會動"], right: 0, why: "水受熱體積變大、密度變小，所以上升；冷水下沉來補位，這就是對流。" },
        say: (s) => (!s.on ? "把<b>酒精燈</b>拖到杯底的左邊" : s.seen.l && s.seen.r ? "換邊加熱，<b>方向也反過來</b>了" : `${s.side === "l" ? "左" : "右"}邊的水<b>往上跑</b>，換${s.side === "l" ? "右" : "左"}邊試試`),
        svg: (s) => {
          let g = A.defs + A.water(92, 336, 66, 286, "rgba(77,185,238,.55)");
          const dir = s.side === "r" ? -1 : 1;
          for (let i = 0; i < 30; i += 1) {
            const p = (i / 30 + s.ph) * 2 * Math.PI * dir;
            const k = 0.45 + (i % 4) * 0.17;
            const [x, y] = [260 - Math.cos(p) * 146 * k, 180 - Math.sin(p) * 92 * k];
            g += `<ellipse cx="${D.n1(x)}" cy="${D.n1(y)}" rx="9" ry="4.5" fill="#5a3d1c" stroke="#e7c79a" stroke-width="1" transform="rotate(${(i * 47) % 180} ${D.n1(x)} ${D.n1(y)})"/>`;
          }
          if (s.on) { const [a, b] = s.side === "l" ? [120, 400] : [400, 120]; g += D.arrow(a, 250, a, 100, C.orange, 11) + D.arrow(b, 100, b, 250, "#d6f3ff", 11) + A.tag(a === 120 ? 180 : 340, 104, "熱水上升", "orange", { size: 23 }) + A.tag(a === 120 ? 338 : 182, 246, "冷水下沉", null, { size: 23 }); }
          g += A.glass(92, 336, 26, 286) + A.stand(260, 296, 400, 430);
          const h = s.on ? [SX[s.side], 372] : LAMP;
          return g + A.item(s, "lamp", h, [74, 92], (x, y) => A.burner(x, y - 6, s.on, s.t), s.on);
        },
        anim: (s) => s.on,
        hand: () => [264, 392, -100, 0],
        drags: { lamp: Object.assign(A.drop("lamp", (s) => (s.on ? [SX[s.side], 372] : LAMP), [0, 0, 0, 0], () => {}), { end(s) { const m = s.mv; s.mv = null; if (m && m.go) fire(s, m.x < 260 ? "l" : "r"); } }) },
        tasks: (s) => [["加熱左邊", Boolean(s.seen.l)], ["加熱右邊", Boolean(s.seen.r)]],
        panel: (s) => H.row(H.btn("加熱左邊", "fire", "l", { active: s.on && s.side === "l" }), H.btn("加熱右邊", "fire", "r", { active: s.on && s.side === "r" })),
      },
      {
        name: "冷熱反轉",
        ask: "抽掉塑膠片，兩杯水會混合嗎？",
        guess: { opts: ["都會混合", "熱水在上不會，冷水在上才會", "都不會混合"], right: 1, why: "熱水密度小，本來就在上面，不會對流。冷水在上就會往下沉，很快混合。" },
        say: (s) => (s.pull >= 1 ? (s.setup === "hotTop" ? `<b>幾乎沒混合</b>。${s.res.coldTop ? "" : "換冷水在上面試試"}` : `<b>很快混合</b>了。${s.res.hotTop ? "" : "換熱水在上面試試"}`) : s.pull > 0 ? "看紅色的熱水<b>往哪裡跑</b>" : "抓住<b>塑膠片</b>，往右抽出來"),
        svg: (s) => {
          const hotTop = s.setup === "hotTop";
          const k = hotTop ? 0 : s.pull;
          const c = (h) => { const r = h ? 1 - k * 0.5 : k * 0.5; return `rgb(${Math.round(90 + 165 * r)},${Math.round(190 - 85 * r)},${Math.round(238 - 150 * r)})`; };
          let g = A.defs + D.path("M 176 20 L 304 20 L 340 204 L 140 204 Z", C.line, 6, { fill: c(hotTop) }) + D.path("M 140 220 L 340 220 L 304 420 L 176 420 Z", C.line, 6, { fill: c(!hotTop) });
          if (!hotTop && s.pull > 0.03 && s.pull < 1) g += Array.from({ length: 7 }, (_, i) => { const p = (s.t * 0.7 + i / 7) % 1; return D.circle(170 + (i % 3) * 26, 390 - p * 330, 15, "#ff7a5c", { extra: 'opacity=".85"' }) + D.circle(258 + (i % 3) * 22, 50 + p * 330, 15, "#4db9ee", { extra: 'opacity=".9"' }); }).join("");
          g += A.tag(430, 110, hotTop ? "熱水" : "冷水", hotTop ? "orange" : null, { size: 29 }) + A.tag(430, 330, hotTop ? "冷水" : "熱水", hotTop ? null : "orange", { size: 29 });
          const x = s.cx + (s.pull > 0 ? 260 : 0);
          return g + (s.pull > 0.3 ? "" : `<g data-drag="card">${A.hit(110 + x, 180, 330, 64)}${D.rect(118 + x, 205, 252, 14, "#ffe07a", { r: 4, s: C.ink, sw: 2.5 })}${D.rect(350 + x, 196, 48, 32, "#ffe07a", { r: 8, s: C.ink, sw: 3 })}${A.text(446 + x, 220, "抽 →", { size: 25, fill: "#ffe07a" })}</g>`);
        },
        anim: (s) => s.pull > 0 && s.pull < 1,
        hand: () => [376, 222, 90, 0],
        drags: { card: { start(s, x) { s.gx = x; }, move(s, x) { if (!s.pull) s.cx = Math.max(0, Math.min(200, x - s.gx)); }, end(s) { if (s.cx > 50) pullOut(s); s.cx = 0; } } },
        sub: (s) => H.table(["熱水在上", "冷水在上"], [[s.res.hotTop ? "幾乎不混合" : "—", s.res.coldTop ? "很快混合" : "—"]]),
        tasks: (s) => [["試熱水在上", Boolean(s.res.hotTop)], ["試冷水在上", Boolean(s.res.coldTop)]],
        panel: (s) => H.pick(s, "setup", [["hotTop", `${s.res.hotTop ? "✓ " : ""}熱水在上`], ["coldTop", `${s.res.coldTop ? "✓ " : ""}冷水在上`]]) + H.btn(s.pull > 0 ? "已經抽掉" : "抽掉塑膠片", "pull", null, { kind: "orange", disabled: s.pull > 0 }),
      },
      {
        name: "裝冷氣和暖器",
        ask: "冷氣和電暖器，該裝在哪裡？",
        say: (s) => { const bad = Object.keys(UNIT).find((k) => s[k] && s[k] !== UNIT[k][2]); return bad ? (bad === "ac" ? "冷空氣<b>停在下面</b>，上面還是熱的" : "熱空氣<b>停在上面</b>，下面還是冷的") : s.ac && s.heater ? "冷的往下、熱的往上，<b>整間都舒服</b>" : "把機器<b>拖到</b>房間的上面或下面"; },
        svg: (s) => {
          let g = A.defs;
          Object.keys(UNIT).forEach((k) => {
            const [n, x, a, c] = UNIT[k];
            const v = s[k];
            g += D.rect(x, 12, 244, 372, "rgba(255,255,255,.07)", { r: 12, s: C.line, sw: 5 });
            if (v) {
              g += v === a ? D.path(a === "up" ? `M ${x + 170} 60 Q ${x + 222} 70 ${x + 222} 200 Q ${x + 222} 356 ${x + 120} 356 Q ${x + 24} 356 ${x + 24} 200 Q ${x + 24} 110 ${x + 60} 92` : `M ${x + 60} 306 Q ${x + 24} 290 ${x + 24} 200 Q ${x + 24} 40 ${x + 122} 40 Q ${x + 222} 40 ${x + 222} 200 Q ${x + 222} 330 ${x + 172} 344`, c, 11, { extra: `stroke-dasharray="26 18" stroke-dashoffset="${D.n1(-s.t * 70)}"` }) : D.rect(x + 8, a === "up" ? 270 : 18, 228, 108, c, { r: 8, extra: 'opacity=".45"' });
              g += A.tag(x + 122, 200, v === a ? "整間都舒服" : a === "up" ? "只有下面冷" : "只有上面熱", v === a ? "teal" : "orange", { size: 25 });
            } else g += [[70, "上面"], [330, "下面"]].map(([y, t]) => D.rect(x + 42, y - 34, 160, 68, "none", { r: 14, s: "rgba(255,255,255,.4)", sw: 3, extra: 'stroke-dasharray="9 8"' }) + A.text(x + 122, y + 10, t, { size: 26, fill: C.soft })).join("");
            const h = [x + 122, v === "up" ? 62 : v === "down" ? 336 : 410];
            g += A.item(s, k, h, [136, 46], (px, py) => D.rect(px - 68, py - 25, 136, 50, c, { r: 12, s: C.ink, sw: 4 }) + A.text(px, py + 9, n, { size: 26, fill: C.ink }), Boolean(v));
          });
          return g;
        },
        anim: (s) => Boolean(s.ac || s.heater),
        hand: () => [134, 414, 0, -80],
        drags: Object.fromEntries(Object.keys(UNIT).map((k) => [k, A.drop(k, (s) => [UNIT[k][1] + 122, s[k] === "up" ? 62 : s[k] === "down" ? 336 : 410], [[0, 0, 520, 196], [0, 196, 520, 190]], (s, i) => { s[k] = i ? "down" : "up"; })])),
        tasks: (s) => [["冷氣機裝對位置", s.ac === "up"], ["電暖器放對位置", s.heater === "down"]],
        panel: (s) => `<div class="kit-q-title">冷氣機</div>` + H.pick(s, "ac", [["up", "裝上面"], ["down", "裝下面"]]) + `<div class="kit-q-title">電暖器</div>` + H.pick(s, "heater", [["up", "放上面"], ["down", "放下面"]]),
      },
    ],
    onInput(s, k) { if (k === "setup") s.pull = 0; },
    tick(s, dt) {
      if (s.step === 0) { s.sp = Math.min(0.16, s.sp + dt * 0.05); s.ph += dt * s.sp; }
      if (s.step === 1) { s.pull = Math.min(1, s.pull + dt / 2.6); if (s.pull >= 1) { s.res[s.setup] = true; return true; } }
      return false;
    },
    acts: { fire, pull: pullOut },
    quiz: [
      { q: "水受熱後會上升，是因為？", opts: ["質量變小", "體積變大、密度變小", "水變成氣體"], a: 1, why: "密度比周圍的冷水小，就會往上升。", hint: "熱脹冷縮：受熱後體積怎麼變？密度呢？" },
      { q: "熱對流只會發生在哪些物質中？", opts: ["固體", "液體和氣體", "真空"], a: 1, why: "流體才能流動循環，固體無法對流。", hint: "哪些物質能「流動」？" },
      { q: "加熱試管的水，想讓整管水都熱起來，應該加熱？", opts: ["上方", "底部"], a: 1, why: "加熱底部才會產生對流；只加熱上方，熱水留在上面。", hint: "想想情境一「熱水在上」的結果。" },
      { q: "夏天的白天，海邊的風通常怎麼吹？", opts: ["從海洋吹向陸地（海風）", "從陸地吹向海洋（陸風）"], a: 0, why: "陸地升溫快，陸地上的熱空氣上升，海上的冷空氣補過來。", hint: "白天陸地和海水誰比較熱？熱空氣上升後誰來補？" },
    ],
    win: "天燈會往上飛，也是因為熱空氣密度小。",
  });
})(window);
