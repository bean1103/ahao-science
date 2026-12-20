/**
 * exp-1-3.js｜1-3 探究實作：打點計時器與運動圖形（講義 P.18–21）
 * 對應 CoSci 打點計時器：切換頻率 0.5/1/2 Hz 與 5 種運動情境，觀察紙帶點距與 X-t/V-t/a-t 圖，並完成 P.21 甲乙丙丁四車挑戰
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const MODES = {
    rest: { name: "靜止不動", v0: 0, a: 0, tip: "紙帶沒被拉動，所有點重疊在同一處！V = 0、a = 0。" },
    slow: { name: "慢穩（慢等速）", v0: 1.6, a: 0, tip: "相鄰兩點間距「固定且較密」，V-t 為較低的水平線，a = 0。" },
    fast: { name: "快穩（快等速）", v0: 3.4, a: 0, tip: "相鄰兩點間距「固定且較寬」，V-t 為較高的水平線，a = 0。" },
    accel: { name: "慢而快（等加速）", v0: 0.5, a: 0.75, tip: "越晚打的點（靠左側）間距越來越大！V-t 為斜向上直線，a > 0。" },
    decel: { name: "快而慢（等減速）", v0: 4.0, a: -0.75, tip: "越晚打的點（靠左側）間距越來越小！V-t 為斜向下直線，a < 0。" },
  };

  SH.registerExperiment({
    id: "g9-1-exp-1-3",
    code: "CH1 · 1-3",
    title: "探究實作｜打點計時器與運動圖形",
    subtitle: "對應講義 P.18–21｜調整打點頻率與 5 種運動情境，觀察紙帶點距與 X-t／V-t／a-t 圖並破解四車紙帶",

    mount(container, api) {
      const steps = ["1. 操作打點計時器（5 種情境）", "2. 講義 P.21 甲乙丙丁四車挑戰"];
      const state = {
        step: 0,
        freq: 1, // 0.5, 1, 2 Hz
        mode: "slow",
        testedModes: { slow: true },
        testedFreqs: { 1: true },
        // P.21 甲乙丙丁（紙帶向右拉，最右邊是第 1 個點）
        qA: "", // decel (甲：右寬左密 -> 越來越慢)
        qB: "", // slow (乙：等距且密 -> 慢等速)
        qC: "", // accel (丙：右密左寬 -> 越來越快)
        qD: "", // fast (丁：等距且寬 -> 快等速)
        checked: false,
      };

      function checkDone() {
        const expOk = Object.keys(state.testedModes).length >= 4 && Object.keys(state.testedFreqs).length >= 2;
        const qOk = state.qA === "decel" && state.qB === "slow" && state.qC === "accel" && state.qD === "fast";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function computeDots(modeKey, freq) {
        const m = MODES[modeKey];
        const dt = 1 / freq;
        const totalT = 4.5;
        const xs = [];
        for (let t = 0; t <= totalT + 0.001; t += dt) {
          let x = m.v0 * t + 0.5 * m.a * t * t;
          if (m.a < 0) {
            const tStop = -m.v0 / m.a;
            if (t > tStop) x = m.v0 * tStop + 0.5 * m.a * tStop * tStop;
          }
          xs.push(x);
        }
        return xs;
      }

      function renderMiniGraph(title, color, fn) {
        const pts = [];
        for (let i = 0; i <= 20; i++) {
          const t = (i / 20) * 4.5;
          const val = Math.max(-1, Math.min(1, fn(t)));
          const px = 14 + (i / 20) * 124;
          const py = 58 - val * 36;
          pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
        }
        return `
          <rect x="0" y="0" width="150" height="84" rx="8" fill="rgba(12,26,38,0.72)" stroke="#37576b" />
          <text x="10" y="16" fill="#fff" font-size="11" font-weight="800">${title}</text>
          <line x1="14" y1="58" x2="138" y2="58" stroke="rgba(255,255,255,0.28)" stroke-width="1" />
          <line x1="14" y1="22" x2="14" y2="74" stroke="rgba(255,255,255,0.28)" stroke-width="1" />
          <polyline points="${pts.join(" ")}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" />
        `;
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          state.step = idx;
          render();
        });

        const m = MODES[state.mode];
        const dots = computeDots(state.mode, state.freq);
        const maxX = Math.max(15.5, dots[dots.length - 1] || 1);
        const testedCount = Object.keys(state.testedModes).length;
        const freqCount = Object.keys(state.testedFreqs).length;

        // 紙帶向右拉：第 1 個點在最右側 (x=456)，越晚打的點越靠左
        const dotCircles = dots.map((x, idx) => {
          const px = 456 - (x / maxX) * 388;
          return `<circle cx="${px.toFixed(1)}" cy="72" r="${idx === 0 ? 4.8 : 3.6}" fill="${idx === 0 ? "#f28c38" : "#172b3a"}" />`;
        }).join("");

        const qOk = state.qA === "decel" && state.qB === "slow" && state.qC === "accel" && state.qD === "fast";

        let benchSvg = "";
        if (state.step === 0) {
          benchSvg = `
            <svg class="bench-svg" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg">
              <!-- 打點器與紙帶 -->
              <text x="260" y="24" text-anchor="middle" fill="#ffd84a" font-size="12" font-weight="800">紙帶向右拉動 →（橘點＝最先打出的第 1 點）</text>
              <rect x="40" y="48" width="440" height="48" rx="4" fill="#f7f1e3" stroke="#cbbd9f" stroke-width="2" />
              <rect x="24" y="38" width="38" height="68" rx="6" fill="#2c4b5e" stroke="#7fb3cc" stroke-width="2" />
              <text x="43" y="76" text-anchor="middle" fill="#fff" font-size="10" font-weight="900">打點</text>
              ${dotCircles}
              <text x="456" y="114" text-anchor="middle" fill="#f28c38" font-size="10" font-weight="800">第1點（最早）</text>
              <text x="108" y="114" text-anchor="middle" fill="#b8d0de" font-size="10" font-weight="700">← 較晚打出的點</text>

              <!-- 同步三圖 X-t / V-t / a-t -->
              <g transform="translate(22, 134)">
                ${renderMiniGraph("X-t 圖（位置）", "#3cc6a3", (t) => {
                  let x = m.v0 * t + 0.5 * m.a * t * t;
                  if (m.a < 0) {
                    const ts = -m.v0 / m.a;
                    if (t > ts) x = m.v0 * ts + 0.5 * m.a * ts * ts;
                  }
                  return x / 16;
                })}
              </g>
              <g transform="translate(185, 134)">
                ${renderMiniGraph("V-t 圖（速度）", "#f28c38", (t) => Math.max(0, m.v0 + m.a * t) / 4.2)}
              </g>
              <g transform="translate(348, 134)">
                ${renderMiniGraph("a-t 圖（加速度）", "#ffd84a", () => m.a / 1.1)}
              </g>

              <rect x="22" y="232" width="476" height="52" rx="10" fill="rgba(16,32,44,0.75)" stroke="#3e6478" />
              <text x="260" y="254" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">目前設定：${m.name} ｜ 打點頻率 ${state.freq} Hz（每 ${(1 / state.freq).toFixed(1)} 秒打 1 點）</text>
              <text x="260" y="274" text-anchor="middle" fill="#7ee3bd" font-size="11" font-weight="700">提示：頻率越高，相同速度下點與點越密！</text>
            </svg>
          `;
        } else {
          // P.21 甲乙丙丁四條紙帶（拉動方向向右 →，右邊是第 1 個點）
          const strips = [
            { label: "甲車", pts: [450, 385, 330, 285, 250, 225, 208] }, // 右寬左密 -> 減速
            { label: "乙車", pts: [450, 415, 380, 345, 310, 275, 240] }, // 等距較密 -> 慢等速
            { label: "丙車", pts: [450, 434, 410, 376, 332, 276, 208] }, // 右密左寬 -> 加速
            { label: "丁車", pts: [450, 396, 342, 288, 234, 180, 126] }, // 等距較寬 -> 快等速
          ];
          benchSvg = `
            <svg class="bench-svg" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg">
              <text x="260" y="24" text-anchor="middle" fill="#ffd84a" font-size="12" font-weight="800">四台車皆以相同頻率打點，紙帶「向右拉動 →」（最右為第 1 點）</text>
              ${strips.map((st, idx) => {
                const y = 46 + idx * 60;
                return `
                  <text x="36" y="${y + 24}" fill="#fff" font-size="13" font-weight="900">${st.label}</text>
                  <rect x="78" y="${y}" width="404" height="38" rx="4" fill="#f7f1e3" stroke="#cbbd9f" stroke-width="1.5" />
                  ${st.pts.map((px, i) => `<circle cx="${px}" cy="${y + 19}" r="${i === 0 ? 4.5 : 3.6}" fill="${i === 0 ? "#f28c38" : "#172b3a"}" />`).join("")}
                `;
              }).join("")}
            </svg>
          `;
        }

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 切換打點頻率與 5 種運動模式</div>
              <h3>觀察紙帶點距如何對應 X-t／V-t／a-t 圖</h3>
              <div style="margin-bottom:8px;font-size:12px;font-weight:800;color:#172b3a;">打點頻率（每秒打點次數）：</div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;">
                ${[0.5, 1, 2].map((f) => `
                  <button type="button" class="tool-btn ${state.freq === f ? "active" : ""}" data-freq="${f}">${f} Hz</button>
                `).join("")}
              </div>
              <div style="margin-bottom:8px;font-size:12px;font-weight:800;color:#172b3a;">選擇小車運動情境：</div>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                ${Object.keys(MODES).map((k) => `
                  <button type="button" class="tool-btn ${state.mode === k ? "active" : ""}" data-mode="${k}" style="font-size:12px;">
                    ${state.testedModes[k] ? "✓ " : ""}${MODES[k].name}
                  </button>
                `).join("")}
              </div>
              <div class="insight-pill">${m.tip}</div>
              <button type="button" class="tool-btn teal-action" id="btnTo13Q" style="width:100%;margin-top:10px;" ${testedCount >= 4 && freqCount >= 2 ? "" : "disabled"}>
                ${testedCount >= 4 && freqCount >= 2 ? "前往甲乙丙丁四車挑戰 →" : `請至少測試 4 種運動 (${testedCount}/4) 與 2 種頻率 (${freqCount}/2)`}
              </button>
            </div>
          `;
        } else {
          const opts = (val) => `
            <option value="">請判斷運動狀態</option>
            <option value="accel" ${val === "accel" ? "selected" : ""}>等加速度運動（越來越快）</option>
            <option value="decel" ${val === "decel" ? "selected" : ""}>等減速度運動（越來越慢）</option>
            <option value="fast" ${val === "fast" ? "selected" : ""}>較快的等速度運動</option>
            <option value="slow" ${val === "slow" ? "selected" : ""}>較慢的等速度運動</option>
          `;
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.21 四車紙帶判讀</div>
              <p class="panel-desc">記住要從「最早打出的第 1 點（橘色點，最右端）」往左讀時間先後！</p>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>甲車紙帶：<select id="q13A" style="width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">${opts(state.qA)}</select></label>
                <label>乙車紙帶：<select id="q13B" style="width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">${opts(state.qB)}</select></label>
                <label>丙車紙帶：<select id="q13C" style="width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">${opts(state.qC)}</select></label>
                <label>丁車紙帶：<select id="q13D" style="width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">${opts(state.qD)}</select></label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck13" style="width:100%;">核對四車判讀</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 全部答對！恭喜通關 1-3 打點計時器探究實作！</div>`
                : `<div class="insight-pill warn">小提醒：從最右邊橘點往左看，甲的間距越變越小（減速），丙的間距越變越大（加速）喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">打點計時器工作台</span>
                  <span class="bench-premise">點距＝該段時間內的位移</span>
                </div>
                ${benchSvg}
              </div>
              <div class="data-subcard">
                <div class="subcard-title"><span>探索進度</span><span>情境 ${testedCount}/5 ｜ 頻率 ${freqCount}/3</span></div>
                <div class="legend-row">
                  <span><i class="dot teal"></i>X-t 位置圖</span>
                  <span><i class="dot orange"></i>V-t 速度圖</span>
                </div>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-freq]").forEach((b) => {
          b.addEventListener("click", () => {
            state.freq = parseFloat(b.dataset.freq);
            state.testedFreqs[state.freq] = true;
            render();
          });
        });
        container.querySelectorAll("[data-mode]").forEach((b) => {
          b.addEventListener("click", () => {
            state.mode = b.dataset.mode;
            state.testedModes[state.mode] = true;
            render();
          });
        });
        const bNext = container.querySelector("#btnTo13Q");
        if (bNext) bNext.addEventListener("click", () => { state.step = 1; render(); });

        const bindSel = (id, key) => {
          const el = container.querySelector(id);
          if (el) el.addEventListener("change", () => { state[key] = el.value; state.checked = false; });
        };
        bindSel("#q13A", "qA");
        bindSel("#q13B", "qB");
        bindSel("#q13C", "qC");
        bindSel("#q13D", "qD");
        const bChk = container.querySelector("#btnCheck13");
        if (bChk) bChk.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
