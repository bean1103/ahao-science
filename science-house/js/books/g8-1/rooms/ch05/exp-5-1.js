/**
 * exp-5-1.js｜5-1 探究實作：冷暖大考驗、自製溫度計（講義 P.1–2，課本探討活動 5-1）
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const Hof = (t) => (t - 10) / 10 + 2; // 10℃→2 cm，60℃→7 cm
  const BATH = { hot: ["60℃ 熱水", 60, "rgba(255,120,80,.5)"], cold: ["10℃ 冷水", 10, "rgba(90,170,255,.5)"], unk: ["未知溫度的水", 38, "rgba(160,200,170,.5)"], room: ["放在桌上", 25, ""] };

  define({
    id: "g8-1-exp-5-1",
    code: "CH5 · 5-1",
    title: "探究實作｜冷暖大考驗與自製溫度計",
    subtitle: "對應講義 P.1–2｜手的感覺準嗎？用水的熱脹冷縮做一支溫度計",
    state: () => ({ soak: 0, soaking: false, mid: false, bath: "room", lv: Hof(25), moving: false, mark: {}, thin: false, seenThin: false, guess: 25, ok: false, tip: "" }),
    steps: [
      {
        name: "冷暖大考驗", kicker: "步驟 1 · 三盆水", title: "左手泡熱水、右手泡冰水，再一起放進常溫水",
        round: "三盆水", premise: (s) => (s.mid ? "兩手在同一盆水" : s.soaking || s.soak ? `浸泡 ${Math.min(30, Math.round(s.soak))} 秒` : "熱水以手能接受為主"),
        svg: (s) => {
          const tub = (x, n, c) => D.path(`M ${x} 170 L ${x + 14} 250 L ${x + 136} 250 L ${x + 150} 170 Z`, "#cfe6f0", 4, { fill: c }) + D.text(x + 75, 280, n, { size: 16 });
          let g = tub(12, "甲　熱水", "rgba(255,120,80,.6)") + tub(185, "乙　常溫", "rgba(130,200,170,.55)") + tub(358, "丙　冰水", "rgba(90,170,255,.6)");
          const hand = (x, y, c, n) => D.path(`M ${x - 16} ${y - 96} L ${x - 18} ${y - 14} q 0 20 18 20 q 18 0 18 -20 L ${x + 16} ${y - 96} Z M ${x + 17} ${y - 40} q 18 -4 16 16`, "#8a6a4a", 2.5, { fill: c }) + D.text(x, y - 108, n, { size: 17 });
          const lx = s.mid ? 232 : 87;
          const rx = s.mid ? 292 : 433;
          const dy = s.soaking || s.soak || s.mid ? 214 : 160;
          const k = Math.min(1, s.soak / 30);
          g += hand(lx, dy, `rgb(245,${Math.round(210 - 60 * k)},${Math.round(179 - 60 * k)})`, "左手") + hand(rx, dy, `rgb(${Math.round(245 - 60 * k)},210,${Math.round(179 + 60 * k)})`, "右手");
          if (s.mid) g += D.text(110, 70, "左手覺得：涼涼的", { size: 18, fill: "#9fd0ff" }) + D.text(410, 70, "右手覺得：溫溫的", { size: 18, fill: "#ffb494" });
          return g;
        },
        anim: (s) => s.soaking,
        tasks: (s) => [["兩手分別泡 30 秒", s.soak >= 30], ["一起放入常溫水", s.mid]],
        panel: (s) => H.row(H.btn(s.soaking ? "浸泡中…" : "雙手放入熱水和冰水", "soak", null, { kind: "orange", disabled: s.soaking || s.soak >= 30 }), H.btn("雙手一起放入常溫水", "mid", null, { kind: "orange", disabled: s.soak < 30 || s.mid })) + (s.mid ? H.pill("同一盆水，兩手的感覺卻不同！感官會受到之前的經驗影響，所以要用溫度計這種客觀的工具。", "success") : ""),
      },
      {
        name: "做刻度", kicker: "步驟 2 · 錐形瓶＋細玻璃管＋染色水", title: "放進熱水、冷水，標出水位",
        round: (s) => BATH[s.bath][0], premise: (s) => `細管水位 ${s.lv.toFixed(1)} cm`, svg: flask, anim: (s) => s.moving,
        tasks: (s) => [["標出 60℃ 的水位", Boolean(s.mark.hot)], ["標出 10℃ 的水位", Boolean(s.mark.cold)], ["換細一點的玻璃管比較看看", s.seenThin]],
        panel: (s) => H.row(H.btn("放入 60℃ 熱水", "bath", "hot", { active: s.bath === "hot" }), H.btn("放入 10℃ 冷水", "bath", "cold", { active: s.bath === "cold" })) + H.row(H.btn("✏️ 在水位做記號", "mark", null, { kind: "teal", disabled: s.moving || !["hot", "cold"].includes(s.bath) || s.thin }), H.btn(s.thin ? "換回原本的管子" : "換成更細的管子", "thin", null, { active: s.thin })) + H.pill(s.thin ? "管子越細，同樣的體積變化會讓水位升降更多，變化更明顯，刻度更好讀。" : s.bath === "room" ? "水受熱會膨脹、遇冷會收縮，水位就跟著升降。" : "等水位不再變化，再做記號。"),
      },
      {
        name: "測未知溫度", kicker: "步驟 3 · 用刻度推算", title: "這杯水大約幾度？",
        round: "未知溫度的水", premise: (s) => `細管水位 ${s.lv.toFixed(1)} cm`, svg: flask, anim: (s) => s.moving,
        tasks: (s) => [["放入未知溫度的水", s.bath === "unk" || s.ok], ["推算出溫度（誤差 2℃ 內）", s.ok]],
        panel: (s) => H.btn("放入未知溫度的水", "bath", "unk", { kind: "orange" }) + H.table(["水位", "7.0 cm", s.bath === "unk" && !s.moving ? `${s.lv.toFixed(1)} cm` : "？", "2.0 cm"], [["溫度", "60℃", "？", "10℃"]]) + H.slider(s, "guess", "你推算的溫度", 10, 60, 1, "℃") + H.btn("核對", "chk", null, { kind: "teal", disabled: s.bath !== "unk" || s.moving }) + (s.tip ? H.pill(s.tip, s.ok ? "success" : "warn") : ""),
      },
    ],
    onStep(s) { s.thin = false; if (s.step === 1 && s.bath === "unk") { s.bath = "room"; s.lv = Hof(25); } },
    onInput(s) { s.tip = ""; },
    tick(s, dt) {
      if (s.soaking) { s.soak += dt * 10; if (s.soak >= 30) { s.soak = 30; s.soaking = false; return true; } return false; }
      if (s.moving) {
        const goal = Hof(BATH[s.bath][1]);
        s.lv += (goal - s.lv) * Math.min(1, dt * 1.8);
        if (Math.abs(goal - s.lv) < 0.03) { s.lv = goal; s.moving = false; return true; }
      }
      return false;
    },
    acts: {
      soak(s) { s.soaking = true; }, mid(s) { s.mid = true; },
      bath(s, k) { s.bath = k; s.moving = true; },
      mark(s) { s.mark[s.bath] = true; },
      thin(s) { s.thin = !s.thin; s.seenThin = true; },
      chk(s) { s.ok = Math.abs(s.guess - 38) <= 2; s.tip = s.ok ? "答對！水位差 5 cm 等於溫度差 50℃，每 1 cm 是 10℃。4.8 cm 比 2.0 cm 高 2.8 cm，所以 10 + 28 = 38℃。" : "先算：水位從 2 cm 到 7 cm，溫度從 10℃ 到 60℃，每 1 cm 代表幾度？"; },
    },
    quiz: [
      { q: "為什麼不能只靠手的感覺判斷溫度？", opts: ["手太小了", "感覺會受之前碰過的冷熱影響", "手的溫度永遠不變"], a: 1, why: "泡過熱水和冰水的手，對同一盆水感覺不同。", hint: "步驟 1 兩隻手的感覺一樣嗎？" },
      { q: "水溫度計是利用水的什麼性質？", opts: ["熱脹冷縮", "會溶解東西", "沒有顏色"], a: 0, why: "水受熱體積變大，水位就上升。", hint: "放進熱水後，瓶裡水的體積怎麼變？" },
      { q: "想讓水位變化更明顯，玻璃管應該？", opts: ["換粗一點", "換細一點"], a: 1, why: "管子越細，同樣體積的水會升得越高。", hint: "步驟 2 換管子試試看。" },
      { q: "25℃ 時水位 3 cm，100℃ 時 8 cm。水位 5 cm 時大約幾度？", opts: ["45℃", "55℃", "62.5℃"], a: 1, why: "每 1 cm 是 75 ÷ 5 = 15℃，25 + 2 × 15 = 55℃。", hint: "先算每上升 1 cm 溫度增加多少。" },
    ],
    win: "你做出了一支真的能用的溫度計！",
  });

  function flask(s) {
    const b = BATH[s.bath];
    const thinK = s.thin ? 1.35 : 1;
    const Y = (cm) => 150 - cm * 15;
    const lv = 2 + (s.lv - 2) * thinK;
    let g = D.beaker(150, 140, 220, 140, s.bath === "room" ? 0 : 0.72, b[2] || "transparent");
    g += D.path("M 246 150 L 246 176 L 206 256 Q 202 266 214 266 L 306 266 Q 318 266 314 256 L 274 176 L 274 150 Z", "#eaf4f9", 3, { fill: "#d8453d" }) + D.rect(242, 142, 36, 14, "#6b4a2e", { r: 3 });
    const w = s.thin ? 5 : 10;
    g += D.rect(260 - w / 2, 14, w, 136, "rgba(255,255,255,.15)", { r: 2, s: "#eaf4f9", sw: 1.5 }) + D.rect(260 - w / 2 + 1, Y(lv), w - 2, 152 - Y(lv), "#ff5a4f", { r: 1 });
    if (!s.thin) {
      if (s.mark.hot) g += D.line(268, Y(7), 300, Y(7), "#ffd84a", 3) + D.text(306, Y(7) + 5, "60℃（7.0 cm）", { a: "start", fill: "#ffd84a", size: 16 });
      if (s.mark.cold) g += D.line(268, Y(2), 300, Y(2), "#9fd0ff", 3) + D.text(306, Y(2) + 5, "10℃（2.0 cm）", { a: "start", fill: "#9fd0ff", size: 16 });
    }
    return g + D.arrow(196, Y(lv), 246, Y(lv), "#fff", 2.5) + D.text(190, Y(lv) + 5, "水位", { a: "end", size: 16 }) + D.text(440, 220, b[0], { size: 16, fill: "#b7d3e3" });
  }
})(window);
