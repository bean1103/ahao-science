/**
 * exp-5-1.js｜5-1 探究實作：冷暖大考驗、自製溫度計（講義 P.1–2，課本探討活動 5-1）｜看圖動手版
 * 左手泡熱水、右手泡冰水，再一起放進常溫水 → 拖錐形瓶做刻度 → 用刻度推算溫度
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const Hof = (t) => (t - 10) / 10 + 2; // 10℃→2 cm，60℃→7 cm
  const TEMP = { hot: 60, cold: 10, unk: 38, room: 25 };
  const HOME = { l: [88, 104], r: [432, 104] };
  const hand = (x, y0, c, y = y0 + 48) => D.path(`M ${D.n1(x - 26)} ${D.n1(y - 140)} L ${D.n1(x - 28)} ${D.n1(y - 6)} Q ${D.n1(x - 28)} ${D.n1(y + 40)} ${D.n1(x - 2)} ${D.n1(y + 40)} Q ${D.n1(x + 24)} ${D.n1(y + 40)} ${D.n1(x + 26)} ${D.n1(y)} L ${D.n1(x + 26)} ${D.n1(y - 140)} Z`, C.ink, 4, { fill: c }) + D.path(`M ${D.n1(x + 24)} ${D.n1(y - 26)} q 28 -4 22 28 q -8 16 -24 8`, C.ink, 4, { fill: c }) + [-12, 0, 12].map((d) => D.line(x + d - 2, y + 14, x + d - 2, y + 36, C.ink, 2.5)).join("");
  const tub = (x, n, fill, col) => D.path(`M ${x - 76} 290 L ${x - 62} 400 L ${x + 62} 400 L ${x + 76} 290 Z`, C.line, 6, { fill, extra: 'fill-opacity=".85"' }) + A.text(x, 432, n, { size: 25, fill: col });
  const soakIf = (s) => { if (s.lIn && s.rIn && s.soak < 30) s.soaking = true; };

  /* ---------- 自製溫度計：x 為中心，瓶底在 400 ---------- */
  const Y = (cm) => 262 - cm * 27;
  const FX = { hot: 92, cold: 428, room: 260, unk: 92 };
  function flask(x, dy, s) {
    const w = s.thin ? 9 : 18;
    const lv = 2 + (s.lv - 2) * (s.thin ? 1.35 : 1);
    let g = D.path(`M ${x - 18} 270 L ${x - 18} 300 L ${x - 62} 384 Q ${x - 64} 398 ${x - 50} 398 L ${x + 50} 398 Q ${x + 64} 398 ${x + 62} 384 L ${x + 18} 300 L ${x + 18} 270 Z`, C.line, 5, { fill: "#e0483e" }) + D.rect(x - 24, 258, 48, 18, "#7b5a34", { r: 5, s: C.ink, sw: 2.5 });
    g += D.rect(x - w / 2, 22, w, 238, "rgba(255,255,255,.18)", { r: 3, s: C.line, sw: 3 }) + D.rect(x - w / 2 + 2, Y(lv), w - 4, 262 - Y(lv), "#ff5a4f", { r: 2 });
    if (!s.thin) [["hot", 7, "60℃", C.orange], ["cold", 2, "10℃", "#6db8ff"]].forEach(([k, cm, t, c]) => { if (s.mark[k]) g += D.line(x - 18, Y(cm), x + 18, Y(cm), c, 5) + A.tag(x + 66, Y(cm), t, null, { size: 23 }); });
    return `<g transform="translate(0 ${D.n1(dy)})">${g}</g>`;
  }
  const bath = (x, n, k) => A.water(x - 84, 168, 320, 406, k) + A.glass(x - 84, 168, 296, 406) + A.text(x, 436, n, { size: 24, fill: C.soft });
  const goBath = (s, k) => { s.bath = k; s.moving = true; };
  /** 拖錐形瓶：放開時看落在哪一邊 */
  const flaskDrag = (pick) => ({
    start(s, x) { s.gx = x - FX[s.bath]; s.fx = FX[s.bath]; },
    move(s, x) { s.fx = Math.max(70, Math.min(450, x - s.gx)); },
    end(s) { const k = pick(s.fx); s.fx = null; if (k && k !== s.bath) goBath(s, k); },
  });
  const drawFlask = (s) => { const x = s.fx === null ? FX[s.bath] : s.fx; return `<g data-drag="flask">${A.hit(x - 70, 20, 140, 385)}${flask(x, s.fx === null ? 0 : -14, s)}</g>`; };
  const TY = (t) => Y(Hof(t));

  define({
    show: true,
    id: "g8-1-exp-5-1",
    code: "CH5 · 5-1",
    title: "探究實作｜冷暖大考驗與自製溫度計",
    subtitle: "對應講義 P.1–2｜手的感覺準嗎？用水的熱脹冷縮做一支溫度計",
    state: () => ({ lIn: false, rIn: false, soak: 0, soaking: false, mid: false, bath: "room", fx: null, lv: Hof(25), moving: false, mark: {}, thin: false, seenThin: false, guess: 18, ok: false, tip: "" }),
    watch: ["soak", "mid", "bath"],
    steps: [
      {
        name: "冷暖大考驗",
        ask: "兩手放進同一盆水，感覺一樣嗎？",
        guess: { opts: ["一樣", "不一樣"], right: 1, why: "左手剛泡過熱水，覺得涼；右手剛泡過冰水，覺得溫。所以要用溫度計，才客觀。" },
        say: (s) => (s.mid ? "同一盆水，左手覺得<b>涼</b>，右手覺得<b>溫</b>" : s.soaking ? `浸泡中，<b>${Math.round(s.soak)} 秒</b>` : s.soak >= 30 ? "泡好了。把手拖到<b>中間</b>的常溫水" : "左手拖進<b>熱水</b>，右手拖進<b>冰水</b>"),
        svg: (s) => {
          const k = Math.min(1, s.soak / 30);
          const col = { l: `rgb(255,${Math.round(227 - 70 * k)},${Math.round(194 - 70 * k)})`, r: `rgb(${Math.round(255 - 70 * k)},${Math.round(227 - 5 * k)},${Math.round(194 + 56 * k)})` };
          const at = { l: s.mid ? [222, 268] : s.lIn ? [88, 268] : HOME.l, r: s.mid ? [296, 268] : s.rIn ? [432, 268] : HOME.r };
          const can = (h) => !s.mid && (s.soak >= 30 || !(h === "l" ? s.lIn : s.rIn));
          let g = A.defs;
          ["l", "r"].forEach((h) => { g += can(h) ? A.item(s, h, at[h], [78, 196], (x, y) => hand(x, y, col[h]), s.soak >= 30) : hand(at[h][0], at[h][1], col[h]); });
          g += tub(88, "熱水", "#ff9a78", C.orange) + tub(260, "常溫水", "#7cc9b4", C.teal) + tub(432, "冰水", "#4db9ee", "#8fdcff");
          if (s.mid) g += A.tag(100, 140, "涼涼的", null, { size: 28 }) + A.tag(420, 140, "溫溫的", "orange", { size: 28 });
          else g += A.text(168, 60, "左手", { size: 26 }) + A.text(352, 60, "右手", { size: 26 });
          return g + (s.soaking ? A.tag(260, 200, `${Math.round(s.soak)} 秒`, "orange", { size: 32 }) : "");
        },
        anim: (s) => s.soaking,
        hand: () => [92, 190, 0, 130],
        drags: {
          l: A.drop("l", (s) => (s.soak >= 30 ? [88, 268] : HOME.l), (s) => (s.soak >= 30 ? [160, 180, 200, 250] : [0, 200, 190, 240]), (s) => { if (s.soak >= 30) s.mid = true; else { s.lIn = true; soakIf(s); } }),
          r: A.drop("r", (s) => (s.soak >= 30 ? [432, 268] : HOME.r), (s) => (s.soak >= 30 ? [160, 180, 200, 250] : [330, 200, 190, 240]), (s) => { if (s.soak >= 30) s.mid = true; else { s.rIn = true; soakIf(s); } }),
        },
        tasks: (s) => [["兩手分別泡 30 秒", s.soak >= 30], ["一起放進常溫水", s.mid]],
        panel: (s) => H.row(H.btn(s.soaking ? "浸泡中…" : "雙手泡 30 秒", "soak", null, { disabled: s.soaking || s.soak >= 30 }), H.btn("放進常溫水", "mid", null, { disabled: s.soak < 30 || s.mid })),
      },
      {
        name: "做刻度",
        ask: "瓶子放進熱水，水位會怎樣？",
        guess: { opts: ["上升", "下降", "不變"], right: 0, why: "水受熱膨脹，水位上升；遇冷收縮，水位下降。管子越細，變化越明顯。" },
        say: (s) => (s.moving ? "水位正在<b>移動</b>，等它停下來" : s.thin ? "管子變細，水位<b>變化更大</b>，更好讀" : s.bath === "room" ? "把<b>瓶子</b>拖進熱水或冷水" : !s.mark[s.bath] ? "水位停了，按<b>做記號</b>" : s.mark.hot && s.mark.cold ? (s.seenThin ? "刻度<b>做好了</b>" : "刻度做好了。再換<b>細管子</b>比比看") : "換到<b>另一盆</b>水"),
        svg: (s) => { const lv = 2 + (s.lv - 2) * (s.thin ? 1.35 : 1); const x = s.fx === null ? FX[s.bath] : s.fx; return A.defs + drawFlask(s) + bath(92, "60℃ 熱水", "hot") + bath(428, "10℃ 冷水") + (s.fx === null ? D.line(x - 30, Y(lv), x - 12, Y(lv), C.orange, 5) + A.tag(x < 200 ? x - 38 : x - 76, x < 200 ? Y(lv) - 28 : Y(lv), `${s.lv.toFixed(1)}`, "orange", { size: 24, w: 66 }) : ""); },
        anim: (s) => s.moving,
        hand: () => [264, 350, -130, 0],
        drags: { flask: flaskDrag((x) => (x < 190 ? "hot" : x > 330 ? "cold" : "")) },
        tasks: (s) => [["標出 60℃ 的水位", Boolean(s.mark.hot)], ["標出 10℃ 的水位", Boolean(s.mark.cold)], ["換細管子比較看看", s.seenThin]],
        panel: (s) => H.row(H.btn("放進熱水", "bath", "hot", { active: s.bath === "hot" }), H.btn("放進冷水", "bath", "cold", { active: s.bath === "cold" })) + H.row(H.btn("做記號", "mark", null, { kind: "orange", disabled: s.moving || !["hot", "cold"].includes(s.bath) || s.thin }), H.btn(s.thin ? "換回粗管子" : "換成細管子", "thin", null, { active: s.thin })),
      },
      {
        name: "測未知溫度",
        ask: "這盆水大約幾度？",
        say: (s) => s.tip || (s.bath !== "unk" ? "把<b>瓶子</b>拖進左邊那盆水" : s.moving ? "等水位<b>停下來</b>" : "拖右邊的<b>箭頭</b>，對準水位，再按核對"),
        svg: (s) => {
          const X = 330;
          let g = A.defs + drawFlask(s) + bath(92, "不知道幾度", "#9cc7a8") + D.rect(X, Y(7.6), 34, Y(1.4) - Y(7.6), "#f7e3a6", { r: 6, s: "#b8923e", sw: 3 });
          for (let c = 2; c <= 7; c += 1) g += D.line(X, Y(c), X + (c === 2 || c === 7 ? 34 : 20), Y(c), "#4a3410", c === 2 || c === 7 ? 4 : 2.5);
          g += A.text(X + 44, Y(7) - 20, "60℃", { a: "start", size: 25, fill: C.orange }) + A.text(X + 44, Y(2) + 38, "10℃", { a: "start", size: 25, fill: "#8fdcff" });
          if (s.bath === "unk" && !s.moving && s.fx === null) g += D.line(92 + 12, Y(s.lv), X, Y(s.lv), C.teal, 3.5, 'stroke-dasharray="9 8"');
          const y = TY(s.guess);
          return g + `<g data-drag="ptr">${A.hit(X, y - 34, 190, 68)}${D.path(`M ${X + 38} ${y} L ${X + 62} ${y - 15} L ${X + 62} ${y + 15} Z`, C.ink, 3, { fill: C.orange })}${A.tag(X + 116, y, `${s.guess}℃`, s.ok ? "teal" : "orange", { size: 28 })}</g>` + A.text(420, 384, "剛才做的刻度", { size: 24, fill: C.soft });
        },
        anim: (s) => s.moving,
        hand: () => [264, 350, -130, 0],
        drags: { flask: flaskDrag((x) => (x < 190 ? "unk" : "")), ptr: { move(s, x, y) { s.guess = Math.max(10, Math.min(60, Math.round(((262 - y) / 27 - 2) * 10 + 10))); s.tip = ""; s.ok = false; } } },
        tasks: (s) => [["把瓶子放進未知的水", s.bath === "unk" || s.ok], ["推算出溫度（差 2℃ 內）", s.ok]],
        panel: (s) => H.slider(s, "guess", "你推算的溫度", 10, 60, 1, "℃") + H.row(H.btn("放進未知的水", "bath", "unk", { active: s.bath === "unk" }), H.btn("核對", "chk", null, { kind: "teal", disabled: s.bath !== "unk" || s.moving })),
      },
    ],
    onStep(s) { s.thin = false; s.fx = null; s.moving = false; if (s.step === 1 && s.bath === "unk") { s.bath = "room"; s.lv = Hof(25); } if (s.step === 2 && s.bath !== "unk") { s.bath = "room"; s.lv = Hof(25); } },
    onInput(s) { s.tip = ""; },
    tick(s, dt) {
      if (s.soaking) { s.soak += dt * 10; if (s.soak >= 30) { s.soak = 30; s.soaking = false; return true; } return false; }
      if (s.moving) {
        const goal = Hof(TEMP[s.bath]);
        s.lv += (goal - s.lv) * Math.min(1, dt * 1.8);
        if (Math.abs(goal - s.lv) < 0.03) { s.lv = goal; s.moving = false; return true; }
      }
      return false;
    },
    acts: {
      soak(s) { s.lIn = true; s.rIn = true; s.soaking = true; }, mid(s) { s.mid = true; },
      bath: goBath,
      mark(s) { s.mark[s.bath] = true; },
      thin(s) { s.thin = !s.thin; s.seenThin = true; },
      chk(s) { s.ok = Math.abs(s.guess - 38) <= 2; s.tip = s.ok ? "答對！每 1 cm 是 10℃，<b>10 ＋ 28 ＝ 38℃</b>" : "還差一點，沿著<b>虛線</b>對過去看"; },
    },
    quiz: [
      { q: "為什麼不能只靠手的感覺判斷溫度？", opts: ["手太小了", "感覺會受之前碰過的冷熱影響", "手的溫度永遠不變"], a: 1, why: "泡過熱水和冰水的手，對同一盆水感覺不同。", hint: "步驟 1 兩隻手的感覺一樣嗎？" },
      { q: "水溫度計是利用水的什麼性質？", opts: ["熱脹冷縮", "會溶解東西", "沒有顏色"], a: 0, why: "水受熱體積變大，水位就上升。", hint: "放進熱水後，瓶裡水的體積怎麼變？" },
      { q: "想讓水位變化更明顯，玻璃管應該？", opts: ["換粗一點", "換細一點"], a: 1, why: "管子越細，同樣體積的水會升得越高。", hint: "步驟 2 換管子試試看。" },
      { q: "25℃ 時水位 3 cm，100℃ 時 8 cm。水位 5 cm 時大約幾度？", opts: ["45℃", "55℃", "62.5℃"], a: 1, why: "每 1 cm 是 75 ÷ 5 = 15℃，25 + 2 × 15 = 55℃。", hint: "先算每上升 1 cm 溫度增加多少。" },
    ],
    win: "你做出了一支真的能用的溫度計！",
  });
})(window);
