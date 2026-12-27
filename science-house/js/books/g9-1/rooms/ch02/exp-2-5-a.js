/**
 * exp-2-5-a.js｜2-5 探究實作：旋轉的快慢（雙吸管吹氣實驗，講義 P.61–62）
 * 兩支 5 cm 可彎吸管套入細軸吹氣，實測「吹氣力道」與「彎折角度（力臂）」對轉動快慢（力矩）的影響
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g9-1-exp-2-5-a",
    code: "CH2 · 2-5A",
    title: "探究實作｜旋轉的快慢（雙吸管吹氣力矩）",
    subtitle: "對應講義 P.61–62｜調整吹氣力道與吸管彎折角度，驗證外力與垂直力臂如何影響力矩大小",

    mount(container, api) {
      const steps = ["1. 測試吹氣力道與吸管角度", "2. 講義力矩結論核對"];
      const state = {
        step: 0,
        blow: 2,   // 1 (輕吹) | 2 (用力吹)
        angleDeg: 90, // 0 (筆直對支點) | 45 (斜彎) | 90 (垂直)
        testedAngles: { 90: true },
        testedBlows: { 2: true },
        rot: 0,
        qZero: "",  // pass_pivot
        qMax: "",   // deg90
        checked: false,
      };

      let rafId = null;
      let lastTs = 0;

      function getTorque() {
        const rad = (state.angleDeg * Math.PI) / 180;
        const arm = 5 * Math.sin(rad); // 5 cm * sin(theta)
        return Number((state.blow * arm).toFixed(2));
      }

      function stopLoop() {
        if (rafId) { global.cancelAnimationFrame(rafId); rafId = null; }
      }

      function startLoop() {
        stopLoop();
        lastTs = global.performance.now();
        const tick = (now) => {
          const dt = Math.min(0.05, (now - lastTs) / 1000);
          lastTs = now;
          const torque = getTorque();
          state.rot = (state.rot + dt * torque * 36) % 360;
          const rotor = container.querySelector("#strawRotor");
          if (rotor) rotor.setAttribute("transform", `rotate(${state.rot.toFixed(1)} 260 150)`);
          rafId = global.requestAnimationFrame(tick);
        };
        rafId = global.requestAnimationFrame(tick);
      }

      function checkDone() {
        const expOk = Object.keys(state.testedAngles).length >= 3 && Object.keys(state.testedBlows).length >= 2;
        const qOk = state.qZero === "pass_pivot" && state.qMax === "deg90";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const rad = (state.angleDeg * Math.PI) / 180;
        const arm = (5 * Math.sin(rad)).toFixed(2);
        const torque = getTorque();
        const aCount = Object.keys(state.testedAngles).length;
        const bCount = Object.keys(state.testedBlows).length;
        const qOk = state.qZero === "pass_pivot" && state.qMax === "deg90";

        // 吸管末端噴氣彎頭方向
        const tipDx = Math.cos(rad) * 28;
        const tipDy = Math.sin(rad) * 28;

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 調整兩支 5 cm 彎頭吸管的吹氣條件</div>
              <h3>試試看 0°、45°、90° 與輕吹／用力吹的轉速差別！</h3>
              <div style="font-size:12px;font-weight:800;margin-bottom:5px;">吸管彎折角度（施力與桿身夾角）：</div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;">
                ${[0, 45, 90].map((deg) => `
                  <button type="button" class="tool-btn ${state.angleDeg === deg ? "active" : ""}" data-deg="${deg}">
                    ${state.testedAngles[deg] ? "✓ " : ""}${deg}°
                  </button>
                `).join("")}
              </div>
              <div style="font-size:12px;font-weight:800;margin-bottom:5px;">吹氣力道（外力大小 F）：</div>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn ${state.blow === 1 ? "active" : ""}" data-blow="1">${state.testedBlows[1] ? "✓ " : ""}🌬️ 輕輕吹（1 單位）</button>
                <button type="button" class="tool-btn orange-action ${state.blow === 2 ? "active" : ""}" data-blow="2">${state.testedBlows[2] ? "✓ " : ""}💨 用力吹（2 單位）</button>
              </div>
              <div class="insight-pill ${state.angleDeg === 0 ? "warn" : ""}">
                ${state.angleDeg === 0
                  ? "⚠️ 吸管筆直（0°）時，氣流推力的作用線「直接通過中心支點」，垂直力臂 = 0 cm，所以完全不會轉動！"
                  : state.angleDeg === 45
                    ? `斜彎 45° 時，垂直力臂縮短為 ${arm} cm，轉速明顯比 90° 慢！`
                    : `垂直 90° 時，垂直力臂達到最大（5.00 cm），力矩最大、旋轉最快！`}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnNext25a" style="width:100%;margin-top:10px;" ${aCount >= 3 && bCount >= 2 ? "" : "disabled"}>
                ${aCount >= 3 && bCount >= 2 ? "前往力矩結論核對 →" : `請測完 3 種角度 (${aCount}/3) 與 2 種力道 (${bCount}/2)`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.62 影響旋轉快慢的因素</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 為什麼把吸管拉直成 0° 用力吹，吸管卻完全不會轉？
                  <select id="q25a1" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="pass_pivot" ${state.qZero === "pass_pivot" ? "selected" : ""}>因為施力作用線通過支點，垂直力臂為 0，力矩為 0</option>
                    <option value="no_air" ${state.qZero === "no_air" ? "selected" : ""}>因為吹氣沒有產生反作用力</option>
                  </select>
                </label>
                <label>(2) 相同吹氣力道下，吸管彎成幾度時「力臂最長、轉得最快」？
                  <select id="q25a2" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="deg45" ${state.qMax === "deg45" ? "selected" : ""}>45° 斜吹</option>
                    <option value="deg90" ${state.qMax === "deg90" ? "selected" : ""}>90° 垂直於吸管桿身吹氣</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck25a" style="width:100%;">核對結論</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 2-5 旋轉的快慢！力矩 ＝ 外力 × 垂直力臂，兩者缺一不可！</div>`
                : `<div class="insight-pill warn">小提醒：只有垂直於桿身（90°）時力臂才最長，通過支點（0°）力臂為 0 喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">俯視 · 5 cm 雙彎頭吸管轉盤</span>
                  <span class="bench-premise">力臂 d = ${arm} cm ｜ 力矩 τ = ${torque}</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 295" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="260" cy="150" r="98" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2" stroke-dasharray="6 5" />
                  <g id="strawRotor" transform="rotate(${state.rot.toFixed(1)} 260 150)">
                    <!-- 左右兩支 5 cm 吸管 -->
                    <rect x="172" y="142" width="176" height="16" rx="8" fill="#5ec4e8" stroke="#fff" stroke-width="2" />
                    <!-- 右側彎頭與噴氣反作用力 -->
                    <line x1="346" y1="150" x2="${(346 + tipDx).toFixed(1)}" y2="${(150 - tipDy).toFixed(1)}" stroke="#ffd84a" stroke-width="12" stroke-linecap="round" />
                    <line x1="346" y1="150" x2="${(346 - tipDx * 1.4).toFixed(1)}" y2="${(150 + tipDy * 1.4).toFixed(1)}" stroke="#f28c38" stroke-width="4" stroke-dasharray="4 3" />
                    <!-- 左側對稱彎頭 -->
                    <line x1="174" y1="150" x2="${(174 - tipDx).toFixed(1)}" y2="${(150 + tipDy).toFixed(1)}" stroke="#ffd84a" stroke-width="12" stroke-linecap="round" />
                    <line x1="174" y1="150" x2="${(174 + tipDx * 1.4).toFixed(1)}" y2="${(150 - tipDy * 1.4).toFixed(1)}" stroke="#f28c38" stroke-width="4" stroke-dasharray="4 3" />
                  </g>
                  <!-- 中心細軸支點 -->
                  <circle cx="260" cy="150" r="11" fill="#172b3a" stroke="#3cc6a3" stroke-width="3" />
                  <text x="260" y="274" text-anchor="middle" fill="#cfe4f0" font-size="11" font-weight="800">
                    ${torque === 0 ? "轉速：0 rpm（靜止不動）" : `旋轉中！力矩指標 ${torque}（力道 ${state.blow} × 力臂 ${arm} cm）`}
                  </text>
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        startLoop();

        container.querySelectorAll("[data-deg]").forEach((b) => {
          b.addEventListener("click", () => { state.angleDeg = Number(b.dataset.deg); state.testedAngles[state.angleDeg] = true; render(); });
        });
        container.querySelectorAll("[data-blow]").forEach((b) => {
          b.addEventListener("click", () => { state.blow = Number(b.dataset.blow); state.testedBlows[state.blow] = true; render(); });
        });
        const bn = container.querySelector("#btnNext25a");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q25a1");
        const q2 = container.querySelector("#q25a2");
        if (q1) q1.addEventListener("change", () => { state.qZero = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qMax = q2.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck25a");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
      return () => stopLoop();
    },
  });
})(window);
