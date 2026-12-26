/**
 * exp-3-4.js｜3-4 探究實作 1、2：加油棒與聽診器、超聲波聽力測試（講義 P.17–18）｜看圖動手版
 * 把加油棒、聽診器拖到中間比比看 → 拖船發射聲納測海深 → 拖指針做聽力測試
 */
(function (global) {
  const { define, H, D, tone, hush } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const SPOT = [{ n: "甲", t: 0.4 }, { n: "乙", t: 1.2 }, { n: "丙", t: 2 }];
  const VW = 1500;
  const X = [100, 260, 420];
  const depth = (i) => (VW * SPOT[i].t) / 2;
  const FQ = [20, 50, 100, 250, 500, 1000, 2000, 4000, 8000, 10000, 12000, 14000, 16000, 18000, 20000];
  const TOOL = { none: ["直接聽", "小", 1.2], horn: ["加油棒", "大", 0.35], tube: ["聽診器", "最清楚", 0] };
  const HOME = { horn: [130, 384], tube: [380, 384] };
  const setTool = (s, k) => { s.tool = k; s.seen[k] = true; tone({ f: 330, vol: { none: 0.03, horn: 0.12, tube: 0.24 }[k], dur: 0.8 }); };
  const px = (f) => 34 + (Math.log10(f / 20) / 4) * 452;
  const toSpot = (s, i) => { if (s.spot !== i) { s.spot = i; s.ping = -1; s.pick = ""; } };
  const ping = (s) => { if (s.ping >= 0) return; s.ping = 0; tone({ f: 1400, vol: 0.12, dur: 0.4 }); };

  define({
    show: true,
    id: "g8-1-exp-3-4",
    code: "CH3 · 3-4",
    title: "探究實作｜回聲、聲納與聽力測試",
    subtitle: "對應講義 P.17–18｜聽診器的祕密、用回聲量海深、你能聽到多高的聲音？",
    state: () => ({ tool: "none", seen: {}, spot: 0, bx: null, ping: -1, meas: {}, pick: "", ok: {}, fi: 5, played: {}, limit: 0 }),
    watch: ["tool", "ping", "play"],
    steps: [
      {
        name: "加油棒與聽診器",
        ask: "聽診器會把聲音放大嗎？",
        guess: { opts: ["會，把聲音變大", "不會，只是不讓聲音散開"], right: 1, why: "聲音留在管子裡，不會往四面八方散掉，傳到耳朵的就比較多。" },
        say: (s) => `${TOOL[s.tool][0]}：${s.tool === "none" ? "聲音四散，只有<b>一點點</b>到耳朵" : s.tool === "horn" ? "聲音<b>集中往前</b>，比較大聲" : "聲音<b>留在管子裡</b>，最清楚"}`,
        svg: (s) => {
          const cy = 170;
          const spread = TOOL[s.tool][2];
          let g = A.defs;
          for (let i = 0; i < 34; i += 1) {
            const p = (s.t * 0.4 + i * 0.137) % 1;
            const a = ((i % 9) / 8 - 0.5) * 2 * spread;
            const x = 86 + p * 344 * Math.cos(a * 0.8);
            const y = cy + (s.tool === "tube" ? Math.sin(i * 3) * 9 : Math.sin(a) * p * 330 * 0.8);
            if (y > 8 && y < 320) g += D.circle(x, y, 7, C.orange, { extra: `opacity="${D.n1(1 - p * (s.tool === "tube" ? 0.1 : 0.5))}"` });
          }
          if (s.tool === "horn") g += D.path(`M 84 ${cy - 20} L 230 ${cy - 76} L 230 ${cy + 76} L 84 ${cy + 20} Z`, C.teal, 6, { fill: "rgba(95,224,192,.18)" });
          if (s.tool === "tube") g += D.path(`M 84 ${cy - 20} L 426 ${cy - 20} M 84 ${cy + 20} L 426 ${cy + 20}`, C.teal, 9);
          g += D.path(`M 20 ${cy - 20} L 48 ${cy - 20} L 78 ${cy - 46} L 78 ${cy + 46} L 48 ${cy + 20} L 20 ${cy + 20} Z`, C.ink, 4, { fill: "url(#baSteel)" });
          g += D.path(`M 440 ${cy - 6} Q 432 ${cy - 62} 470 ${cy - 62} Q 508 ${cy - 58} 498 ${cy - 6} Q 494 ${cy + 16} 482 ${cy + 30} Q 474 ${cy + 60} 456 ${cy + 50} Q 440 ${cy + 40} 448 ${cy + 16} Q 438 ${cy + 8} 440 ${cy - 6} Z`, C.ink, 4, { fill: "#ffe3c2" }) + D.path(`M 456 ${cy - 10} Q 456 ${cy - 40} 474 ${cy - 40} Q 488 ${cy - 34} 480 ${cy - 8} Q 470 ${cy + 6} 464 ${cy + 28}`, C.ink, 4);
          g += A.tag(448, 48, `音量：${TOOL[s.tool][1]}`, "orange", { size: 23, w: 134 }) + D.rect(8, 336, 504, 98, "rgba(255,255,255,.07)", { r: 16 });
          if (s.tool !== "horn") g += A.item(s, "horn", HOME.horn, [190, 62], (x, y) => D.path(`M ${x - 86} ${y - 9} L ${x - 30} ${y - 26} L ${x - 30} ${y + 26} L ${x - 86} ${y + 9} Z`, C.teal, 5, { fill: "rgba(95,224,192,.25)" }) + A.text(x + 34, y + 9, "加油棒", { size: 26 }), s.seen.horn);
          if (s.tool !== "tube") g += A.item(s, "tube", HOME.tube, [190, 62], (x, y) => D.path(`M ${x - 86} ${y - 11} L ${x - 24} ${y - 11} M ${x - 86} ${y + 11} L ${x - 24} ${y + 11}`, C.teal, 6) + A.text(x + 36, y + 9, "聽診器", { size: 26 }), s.seen.tube);
          return g;
        },
        anim: true,
        hand: () => [120, 390, 110, -200],
        drags: { horn: A.drop("horn", HOME.horn, [40, 40, 440, 270], (s) => setTool(s, "horn")), tube: A.drop("tube", HOME.tube, [40, 40, 440, 270], (s) => setTool(s, "tube")) },
        tasks: (s) => [["試過加油棒", Boolean(s.seen.horn)], ["試過聽診器", Boolean(s.seen.tube)]],
        panel: (s) => `<div class="kit-three">${Object.keys(TOOL).map((k) => H.btn(TOOL[k][0], "tool", k, { active: s.tool === k })).join("")}</div>`,
      },
      {
        name: "聲納測海深",
        ask: (s) => (s.guessed[1] === undefined ? "來回要 2 秒，單程到海底要幾秒？" : "海底有多深？用回聲算算看"),
        guess: { opts: ["1 秒", "2 秒", "4 秒"], right: 0, why: "收到的是「去＋回」的時間，算深度要除以 2。", say: "聲音會去海底，再<b>反射回來</b>" },
        say: (s) => { const T = SPOT[s.spot].t; const d = depth(s.spot); return s.ping >= 0 ? "等<b>回聲</b>回來" : !s.meas[s.spot] ? "拖船到想測的地方，<b>點船</b>發射聲波" : s.ok[s.spot] ? `1500 × ${T} ÷ 2 ＝ <b>${d} m</b>` : s.pick === d * 2 ? "這是<b>來回</b>的距離，深度只要一半" : s.pick ? "再算一次：1500 × 時間 ÷ <b>2</b>" : `來回 <b>${T} 秒</b>，每秒跑 1500 公尺`; },
        svg: (s) => {
          const sea = 96;
          const Y = (i) => sea + depth(i) * 0.178;
          const x = s.bx === null ? X[s.spot] : s.bx;
          let g = A.defs + D.rect(0, sea, 520, 344, "url(#baWater)", { r: 0, extra: 'opacity=".6"' }) + D.path(`M -4 ${Y(0) - 8} L 40 ${Y(0)} L 170 ${Y(0)} L 200 ${Y(1)} L 330 ${Y(1)} L 360 ${Y(2)} L 480 ${Y(2)} L 524 ${Y(2) - 20} L 524 444 L -4 444 Z`, C.ink, 4, { fill: "url(#baStone)" });
          SPOT.forEach((p, i) => { g += A.tag(X[i], Math.min(414, Y(i) + 34), s.ok[i] ? `${depth(i)} m` : p.n, s.ok[i] ? "teal" : i === s.spot ? "orange" : null, { size: 25 }); });
          if (s.ping >= 0) {
            const p = s.ping / SPOT[s.spot].t;
            const down = p < 0.5;
            const y = sea + 20 + (Y(s.spot) - sea - 26) * (down ? p * 2 : 2 - p * 2);
            g += [0, 1, 2].map((i) => D.path(`M ${x - 30 + i * 6} ${D.n1(y - (down ? 1 : -1) * i * 13)} q ${30 - i * 6} ${down ? 18 : -18} ${60 - i * 12} 0`, down ? C.orange : C.teal, 7, { extra: `opacity="${1 - i * 0.3}"` })).join("");
          }
          g += `<g data-drag="boat">${A.hit(x - 76, 20, 152, 104)}${D.path(`M ${x - 66} 74 L ${x + 66} 74 L ${x + 44} 112 L ${x - 44} 112 Z`, C.ink, 4, { fill: C.orange })}${D.rect(x - 22, 44, 48, 30, "#fff", { s: C.ink, sw: 4 })}${D.circle(x + 2, 59, 7, "#4db9ee", { s: C.ink })}</g>`;
          const sec = s.ping >= 0 ? s.ping : s.meas[s.spot] ? SPOT[s.spot].t : 0;
          return g + A.tag(x > 260 ? 92 : 428, 34, `${sec.toFixed(1)} 秒`, sec && s.ping < 0 ? "teal" : null, { size: 28 });
        },
        anim: (s) => s.ping >= 0,
        hand: () => [104, 90, 0, -10],
        drags: { boat: { start(s, x) { s.gx = x; s.bx = X[s.spot]; s.dragged = false; }, move(s, x) { if (s.ping >= 0) return; if (Math.abs(x - s.gx) > 8) s.dragged = true; s.bx = Math.max(70, Math.min(450, X[s.spot] + x - s.gx)); }, end(s) { const b = s.bx; s.bx = null; if (!s.dragged) { ping(s); return; } toSpot(s, X.map((v, i) => [Math.abs(v - b), i]).sort((m, n) => m[0] - n[0])[0][1]); } } },
        tasks: (s) => [[`算出三個點的深度（${Object.keys(s.ok).length}/3）`, Object.keys(s.ok).length === 3]],
        panel: (s) => { const d = depth(s.spot); return `<div class="kit-three">${SPOT.map((p, i) => H.btn(`${s.ok[i] ? "✓ " : ""}${p.n}點`, "spot", i, { active: s.spot === i })).join("")}</div>` + (s.meas[s.spot] ? `<div class="kit-q-title">海底有多深？</div><div class="kit-three">${[d / 2, d, d * 2].map((v) => H.btn(`${v} m`, "deep", v, { active: s.pick === v })).join("")}</div>` : H.btn(s.ping >= 0 ? "等待回聲…" : "發射超聲波", "ping", null, { kind: "orange", disabled: s.ping >= 0 })); },
      },
      {
        name: "聽力測試",
        ask: "你能聽到多高的聲音？",
        say: (s) => (s.limit ? `你聽得到的上限大約 <b>${s.limit} Hz</b>` : "<b>音量先調小</b>。拖橘色指針，再按播放"),
        svg: (s) => {
          const f = FQ[s.fi];
          const c = 2 + s.fi * 2.2;
          let d = "";
          for (let i = 0; i <= 480; i += 2) d += `${d ? " L" : "M"} ${20 + i} ${D.n1(80 - 50 * Math.sin((2 * Math.PI * c * i) / 480))}`;
          let g = A.defs + D.rect(8, 12, 504, 136, "#0b1b25", { r: 14, s: "#3e6577", sw: 3 }) + D.path(d, C.orange, 4);
          g += D.rect(px(20), 244, px(20000) - px(20), 46, C.teal, { r: 8 }) + D.rect(px(20000), 244, px(200000) - px(20000), 46, "#7968a6", { r: 8 });
          g += A.text((px(20) + px(20000)) / 2, 276, "人聽得到 20～20000", { size: 25, fill: C.ink }) + A.text((px(20000) + px(200000)) / 2, 276, "超聲波", { size: 24 });
          g += A.text(px(700), 326, "人說話", { size: 23, fill: C.soft }) + A.text(430, 326, "蝙蝠、海豚", { size: 23, fill: C.soft });
          if (s.limit) g += D.line(px(s.limit), 236, px(s.limit), 298, "#fff", 6);
          const x = px(f);
          g += `<g data-drag="freq">${A.hit(x - 50, 160, 100, 140)}${A.tag(Math.max(70, Math.min(450, x)), 188, `${f} Hz`, "orange", { size: 27 })}${D.path(`M ${x - 15} 214 L ${x + 15} 214 L ${x} 242 Z`, "#fff", 3, { fill: C.orange })}</g>`;
          return g + `<g data-act="play">${D.rect(150, 356, 220, 66, C.teal, { r: 33, s: "#fff", sw: 4 })}${A.text(260, 400, "播放 1 秒", { size: 29, fill: C.ink })}</g>`;
        },
        hand: (s) => [px(FQ[s.fi]), 230, 90, 0],
        drags: { freq: { move(s, x) { s.fi = FQ.map((f, i) => [Math.abs(px(f) - x), i]).sort((a, b) => a[0] - b[0])[0][1]; } } },
        tasks: (s) => [[`播放 3 種頻率（${Math.min(3, Object.keys(s.played).length)}/3）`, Object.keys(s.played).length >= 3], ["記下你聽得到的上限", s.limit > 0]],
        panel: (s) => H.slider(s, "fi", "選頻率", 0, FQ.length - 1, 1, "").replace(`<span>${s.fi}</span>`, `<span>${FQ[s.fi]} Hz</span>`) + H.row(H.btn("播放 1 秒", "play", null, { kind: "teal" }), H.btn("這是我的上限", "limit", null, { active: s.limit === FQ[s.fi] })) + H.desc("不要戴耳機開大聲。手機喇叭播不出太低或太高的聲音，結果只能參考。"),
      },
    ],
    onStep(s) { s.ping = -1; s.bx = null; },
    tick(s, dt) {
      if (s.step === 1 && s.ping >= 0) { s.ping += dt * 0.6; if (s.ping >= SPOT[s.spot].t) { s.ping = -1; s.meas[s.spot] = true; return true; } }
      return false;
    },
    acts: {
      tool: setTool,
      spot: toSpot,
      ping,
      deep(s, v) { s.pick = v; if (v === depth(s.spot)) s.ok[s.spot] = true; },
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
