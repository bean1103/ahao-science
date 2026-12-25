/**
 * exp-3-4.js｜3-4 探究實作 1、2：加油棒與聽診器、超聲波聽力測試（講義 P.17–18）
 * 聲音集中傳遞 → 聲納測海深 → 20–20000 Hz 聽力測試
 */
(function (global) {
  const { define, H, D, tone, hush } = global.ScienceHouse.G8Lab;
  const SPOT = [{ n: "甲", t: 0.4 }, { n: "乙", t: 1.2 }, { n: "丙", t: 2 }];
  const VW = 1500;
  const X = [110, 260, 410];
  const depth = (i) => (VW * SPOT[i].t) / 2;
  const FQ = [20, 50, 100, 250, 500, 1000, 2000, 4000, 8000, 10000, 12000, 14000, 16000, 18000, 20000];

  define({
    id: "g8-1-exp-3-4",
    code: "CH3 · 3-4",
    title: "探究實作｜回聲、聲納與聽力測試",
    subtitle: "對應講義 P.17–18｜聽診器的祕密、用回聲量海深、你能聽到多高的聲音？",
    state: () => ({ tool: "none", seen: { none: true }, spot: 0, ping: -1, meas: {}, guess: 100, ok: {}, tip: "", good: false, fi: 5, played: {}, limit: 0 }),
    steps: [
      {
        name: "加油棒與聽診器", kicker: "步驟 1 · 讓聲音不要散開", title: "比較三種聽聲音的方法",
        round: (s) => ({ none: "直接聽", horn: "加油棒（喇叭筒）", tube: "聽診器" }[s.tool]), premise: (s) => `對面聽到的音量：${{ none: "小", horn: "大", tube: "最清楚" }[s.tool]}`,
        svg: (s) => {
          let g = D.circle(50, 150, 26, "#e07a5f", { s: "#fff" }) + D.text(50, 205, "聲源") + D.circle(470, 150, 28, "#f5d2b3", { s: "#8a6a4a" }) + D.path("M 452 140 q -12 10 0 22", "#8a6a4a", 5) + D.text(470, 205, "耳朵");
          const spread = { none: 1.2, horn: 0.35, tube: 0 }[s.tool];
          for (let i = 0; i < 26; i += 1) {
            const p = ((s.t * 0.45 + i * 0.137) % 1);
            const a = ((i % 9) / 8 - 0.5) * 2 * spread;
            const x = 80 + p * 370 * Math.cos(a * 0.8);
            const y = 150 + (s.tool === "tube" ? Math.sin(i * 3) * 6 : Math.sin(a) * p * 370 * 0.8);
            if (y > 10 && y < 290) g += D.circle(x, y, 5, `rgba(255,216,74,${D.n1(1 - p * (s.tool === "tube" ? 0.1 : 0.5))})`);
          }
          if (s.tool === "horn") g += D.path("M 82 136 L 190 92 L 190 208 L 82 164 Z", "#4a8fb8", 4, { fill: "rgba(74,143,184,.25)" });
          if (s.tool === "tube") g += D.path("M 82 138 L 440 138 M 82 162 L 440 162", "#4a8fb8", 6);
          return g + D.text(260, 276, "黃點代表聲音的能量", { fill: "#b7d3e3" });
        },
        anim: true,
        tasks: (s) => [["試過加油棒", Boolean(s.seen.horn)], ["試過聽診器", Boolean(s.seen.tube)]],
        panel: (s) => `<div class="kit-three">${[["none", "直接聽"], ["horn", "加油棒"], ["tube", "聽診器"]].map(([k, n]) => H.btn(n, "tool", k, { active: s.tool === k })).join("")}</div>` + H.pill({ none: "聲音往四面八方散開，傳到耳朵的能量很少。", horn: "聲音在筒壁反射，集中往前送，前面的人聽起來比較大聲。", tube: "聲音被限制在管子裡反射前進，不容易散失。聽診器沒有放大聲音，只是留住了能量。" }[s.tool]),
      },
      {
        name: "聲納測海深", kicker: "步驟 2 · 利用回聲", title: "發射超聲波，算出海底多深",
        round: (s) => `測量點 ${SPOT[s.spot].n}`, premise: "海水中聲速約 1500 m/s",
        svg: (s) => {
          const sea = 66;
          const Y = (i) => sea + depth(i) * 0.128;
          let g = D.rect(0, sea, 520, 234, "rgba(50,130,190,.45)", { r: 0 }) + D.path(`M 0 ${Y(0) - 8} L 60 ${Y(0)} L 170 ${Y(0)} L 220 ${Y(1)} L 310 ${Y(1)} L 360 ${Y(2)} L 470 ${Y(2)} L 520 ${Y(2) - 20} L 520 300 L 0 300 Z`, "#6b4a22", 3, { fill: "#8a6a3a" });
          const x = X[s.spot];
          g += D.path(`M ${x - 44} 48 L ${x + 44} 48 L ${x + 30} 72 L ${x - 30} 72 Z`, "#fff", 2, { fill: "#e07a5f" }) + D.rect(x - 14, 28, 30, 20, "#fff");
          SPOT.forEach((p, i) => { g += D.text(X[i], Y(i) + 26, s.ok[i] ? `${p.n}　${depth(i)} m` : p.n, { size: 17, fill: s.ok[i] ? "#7ee3bd" : "#fff" }); });
          if (s.ping >= 0) {
            const T = SPOT[s.spot].t;
            const p = s.ping / T;
            const down = p < 0.5;
            const y = sea + 6 + (Y(s.spot) - sea - 6) * (down ? p * 2 : 2 - p * 2);
            g += D.path(`M ${x - 20} ${D.n1(y)} q 20 ${down ? 14 : -14} 40 0`, down ? "#ffd84a" : "#7ee3bd", 5) + D.text(x + 34, y, down ? "發射" : "反射", { a: "start" });
          }
          g += D.text(16, 28, s.ping >= 0 ? `${s.ping.toFixed(1)} 秒` : s.meas[s.spot] ? `來回 ${SPOT[s.spot].t} 秒` : "", { a: "start", size: 20, fill: "#ffd84a" });
          return g;
        },
        anim: (s) => s.ping >= 0,
        tasks: (s) => [[`算出三個點的深度（${Object.keys(s.ok).length}/3）`, Object.keys(s.ok).length === 3]],
        panel: (s) => `<div class="kit-three">${SPOT.map((p, i) => H.btn(`${p.n}點`, "spot", i, { active: s.spot === i })).join("")}</div>` + H.btn(s.ping >= 0 ? "等待回聲…" : "📡 發射超聲波", "ping", null, { kind: "orange", disabled: s.ping >= 0 }) + (s.meas[s.spot] ? H.slider(s, "guess", `來回 ${SPOT[s.spot].t} 秒，海底深度是？`, 0, 3000, 100, " m") + H.btn("核對深度", "chk", null, { kind: "teal" }) : "") + (s.tip ? H.pill(s.tip, s.good ? "success" : "warn") : ""),
      },
      {
        name: "聽力測試", kicker: "步驟 3 · 你的耳朵幾歲？", title: "頻率越來越高，聽到哪裡為止？",
        round: "聽力測試", premise: (s) => `${FQ[s.fi]} Hz`,
        svg: (s) => {
          const px = (f) => 40 + (Math.log10(f / 20) / 4) * 440;
          let g = D.rect(px(20), 176, px(20000) - px(20), 34, "rgba(126,227,189,.35)", { r: 6 }) + D.rect(px(20000), 176, px(200000) - px(20000), 34, "rgba(255,138,92,.4)", { r: 6 });
          g += D.text((px(20) + px(20000)) / 2, 199, "人耳能聽到的範圍 20～20000 Hz", { size: 16 }) + D.text((px(20000) + 480) / 2, 199, "超聲波", { size: 15 });
          g += D.text(px(1000), 238, "🧑 說話", { size: 16 }) + D.text(px(60000), 238, "🦇 蝙蝠", { size: 16 }) + D.text(px(60000), 264, "🐬 海豚", { size: 16 });
          g += D.path(`M ${px(FQ[s.fi])} 172 l -9 -16 l 18 0 Z`, "#ffd84a", 1, { fill: "#ffd84a" });
          if (s.limit) g += D.line(px(s.limit), 168, px(s.limit), 216, "#ff6b8a", 4) + D.text(px(s.limit), 290, `你的上限約 ${s.limit} Hz`, { fill: "#ff9db0", a: "end" });
          const c = 2 + s.fi * 2.2;
          let d = "";
          for (let i = 0; i <= 260; i += 1) d += `${d ? " L" : "M"} ${130 + i} ${D.n1(84 - 36 * Math.sin((2 * Math.PI * c * i) / 260))}`;
          return g + D.path(d, "#7ee3bd", 2.5);
        },
        tasks: (s) => [["播放 3 種以上的頻率", Object.keys(s.played).length >= 3], ["記下你聽得到的上限", s.limit > 0]],
        panel: (s) => H.desc("先把音量調小，不要戴耳機開大聲。") + H.slider(s, "fi", "選頻率", 0, FQ.length - 1, 1, "").replace(`<span>${s.fi}</span>`, `<span>${FQ[s.fi]} Hz</span>`) + H.row(H.btn("🔊 播放 1 秒", "play", null, { kind: "orange" }), H.btn("這是我聽得到最高的", "limit", null, { active: s.limit === FQ[s.fi] })) + H.pill("年紀越大，通常越聽不到高頻率。手機喇叭播不出太低或太高的聲音，結果只能參考。"),
      },
    ],
    onStep(s) { s.ping = -1; },
    onInput(s, k) { if (k === "guess") s.tip = ""; },
    tick(s, dt) {
      if (s.step === 1 && s.ping >= 0) { s.ping += dt * 0.6; if (s.ping >= SPOT[s.spot].t) { s.ping = -1; s.meas[s.spot] = true; return true; } }
      return false;
    },
    acts: {
      tool(s, k) { s.tool = k; s.seen[k] = true; tone({ f: 330, vol: { none: 0.03, horn: 0.12, tube: 0.24 }[k], dur: 0.8 }); },
      spot(s, i) { s.spot = i; s.ping = -1; s.tip = ""; },
      ping(s) { s.ping = 0; s.tip = ""; tone({ f: 1400, vol: 0.12, dur: 0.4 }); },
      chk(s) {
        s.good = s.guess === depth(s.spot);
        if (s.good) s.ok[s.spot] = true;
        s.tip = s.good ? `正確！1500 × ${SPOT[s.spot].t} ÷ 2 = ${depth(s.spot)} m。` : s.guess === depth(s.spot) * 2 ? "這是來回的總距離，海底深度只要一半。" : "先算來回的距離＝聲速 × 時間，再除以 2。";
      },
      play(s) { s.played[s.fi] = true; hush(); tone({ f: FQ[s.fi], vol: 0.12, dur: 1, decay: false }); },
      limit(s) { s.limit = FQ[s.fi]; },
    },
    quiz: [
      { q: "聽診器為什麼能聽清楚心跳聲？", opts: ["它把聲音放大了", "聲音留在管內傳遞，不容易散開", "它讓心跳變快"], a: 1, why: "能量不易散失，傳到耳朵的聲音就比較大。", hint: "看步驟 1，黃點跑到管子外面了嗎？" },
      { q: "聲納發射後 2 秒收到回聲（聲速 1500 m/s），海底多深？", opts: ["750 m", "1500 m", "3000 m"], a: 1, why: "1500 × 2 ÷ 2 = 1500 m。", hint: "聲音是「來回」，總距離要除以 2。" },
      { q: "超聲波是指頻率超過多少的聲波？", opts: ["20 Hz", "2000 Hz", "20000 Hz"], a: 2, why: "超過 20000 Hz，人耳就聽不到。", hint: "看步驟 3 橘色區域從哪裡開始。" },
      { q: "音樂教室的牆面貼吸音棉，是因為柔軟多孔的表面？", opts: ["容易吸收聲音，減少回聲", "容易反射聲音，增加回聲"], a: 0, why: "堅硬光滑的表面容易反射，柔軟多孔的表面容易吸收。", hint: "空教室和放滿棉被的房間，哪裡回聲大？" },
    ],
    win: "超聲波傳得和一般聲音一樣快，只是頻率比較高。",
  });
})(window);
