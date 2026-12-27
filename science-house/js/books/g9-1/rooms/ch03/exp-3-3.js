/**
 * exp-3-3.js｜3-3 探究實作：單擺與力學能轉換（講義 P.87–88，對應 CoSci 單擺）
 * 擺長 30、質量 200、初速 0，可切換摩擦係數 r = 0（力學能守恆）vs r > 0（漸轉為熱能），同步觀察動能／位能／總力學能消長
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g9-1-exp-3-3",
    code: "CH3 · 3-3",
    title: "探究實作｜單擺與力學能轉換（CoSci 模擬台）",
    subtitle: "對應講義 P.87–88｜觀察單擺從最高點 A→最低點 B→另一最高點 C 的動能、位能與摩擦力影響",

    mount(container, api) {
      const steps = ["1. 單擺擺盪與能量即時監測", "2. 講義力學能守恆核對"];
      const state = {
        step: 0,
        friction: 0, // 0 or 0.12
        testedZero: true,
        testedFric: false,
        paused: false,
        simT: 0,
        qB: "",     // ek_max
        qFric: "",  // heat
        checked: false,
      };

      let rafId = null;
      let lastTs = 0;

      function stopLoop() {
        if (rafId) { global.cancelAnimationFrame(rafId); rafId = null; }
      }

      function computeEnergy(t) {
        const theta0 = 0.72; // 約 41 度
        const omega = 2.4;
        const damp = Math.exp(-state.friction * t);
        const theta = theta0 * damp * Math.cos(omega * t);
        // 歸一化能量 (0..100)
        const maxH = 1 - Math.cos(theta0);
        const curH = 1 - Math.cos(theta);
        const totalMech = Math.max(0, Math.min(100, damp * damp * 100));
        const ep = Math.max(0, Math.min(totalMech, (curH / maxH) * 100));
        const ek = Math.max(0, totalMech - ep);
        const heat = Math.max(0, 100 - totalMech);
        return { theta, ek, ep, totalMech, heat };
      }

      function updateVisual() {
        const { theta, ek, ep, totalMech, heat } = computeEnergy(state.simT);
        const pivotX = 168;
        const pivotY = 44;
        const len = 175;
        const bx = pivotX + Math.sin(theta) * len;
        const by = pivotY + Math.cos(theta) * len;

        const rod = container.querySelector("#pendRod");
        const bob = container.querySelector("#pendBob");
        if (rod) { rod.setAttribute("x2", bx.toFixed(1)); rod.setAttribute("y2", by.toFixed(1)); }
        if (bob) { bob.setAttribute("cx", bx.toFixed(1)); bob.setAttribute("cy", by.toFixed(1)); }

        const setBar = (id, pct) => {
          const el = container.querySelector(id);
          if (el) el.setAttribute("height", Math.max(2, pct * 1.6).toFixed(1));
          if (el) el.setAttribute("y", (220 - Math.max(2, pct * 1.6)).toFixed(1));
        };
        setBar("#barEk", ek);
        setBar("#barEp", ep);
        setBar("#barEt", totalMech);
        setBar("#barHeat", heat);

        const txt = container.querySelector("#liveEnergyTxt");
        if (txt) txt.textContent = `動能 ${Math.round(ek)}% ｜ 位能 ${Math.round(ep)}% ｜ 總力學能 ${Math.round(totalMech)}%`;
      }

      function startLoop() {
        stopLoop();
        lastTs = global.performance.now();
        const tick = (now) => {
          const dt = Math.min(0.05, (now - lastTs) / 1000);
          lastTs = now;
          if (!state.paused) {
            state.simT += dt;
            updateVisual();
          }
          rafId = global.requestAnimationFrame(tick);
        };
        rafId = global.requestAnimationFrame(tick);
      }

      function checkDone() {
        const expOk = state.testedZero && state.testedFric;
        const qOk = state.qB === "ek_max" && state.qFric === "heat";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const qOk = state.qB === "ek_max" && state.qFric === "heat";

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 切換摩擦係數（擺長 30 · 質量 200 · 初速 0）</div>
              <h3>觀察無摩擦 vs. 有摩擦時，四根能量柱的消長！</h3>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn ${state.friction === 0 ? "active" : ""}" id="btnFric0">
                  ${state.testedZero ? "✓ " : ""}✨ 無摩擦（r = 0）
                </button>
                <button type="button" class="tool-btn orange-action ${state.friction > 0 ? "active" : ""}" id="btnFric1">
                  ${state.testedFric ? "✓ " : ""}🔥 有摩擦（r > 0）
                </button>
              </div>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn" id="btnPause33">${state.paused ? "▶ 繼續擺盪" : "⏸ 暫停觀察"}</button>
                <button type="button" class="tool-btn" id="btnReset33">↺ 重新從 A 釋放</button>
              </div>
              <div class="insight-pill">
                ${state.friction === 0
                  ? "無摩擦（r = 0）：從最高點 A（位能最大）擺到最低點 B（動能最大），總力學能（藍柱）始終維持 100% 不變！"
                  : "有摩擦（r > 0）：擺幅越來越小！減少的力學能並沒有憑空消失，而是轉成紫色的「熱能（摩擦生熱）」！"}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnNext33" style="width:100%;margin-top:10px;" ${state.testedZero && state.testedFric ? "" : "disabled"}>
                ${state.testedZero && state.testedFric ? "前往講義結論核對 →" : "請先切換「無摩擦」與「有摩擦」各觀察一次"}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.88 力學能守恆問題核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 單擺擺到「最低點 B」瞬間，哪種能量達到最大值？
                  <select id="q33a" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="ep_max" ${state.qB === "ep_max" ? "selected" : ""}>重力位能最大，動能為 0</option>
                    <option value="ek_max" ${state.qB === "ek_max" ? "selected" : ""}>動能最大（速率最快），重力位能最小</option>
                  </select>
                </label>
                <label>(2) 當有空氣阻力與軸心摩擦（r > 0）時，為什麼單擺最後會停下來？
                  <select id="q33b" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="vanish" ${state.qFric === "vanish" ? "selected" : ""}>能量憑空消失了</option>
                    <option value="heat" ${state.qFric === "heat" ? "selected" : ""}>總力學能逐漸轉變為熱能散失（總能量仍守恆）</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck33" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 3-3 單擺與力學能轉換！無阻力時動能與位能完美互換，總力學能守恆！</div>`
                : `<div class="insight-pill warn">再看一下能量條：最低點 B 速度最快＝動能最大；有摩擦時藍柱變短、紫柱（熱能）變高！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">單擺力學能即時模擬器</span>
                  <span class="bench-premise" id="liveEnergyTxt">r = ${state.friction}</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 285" xmlns="http://www.w3.org/2000/svg">
                  <!-- 左側單擺 -->
                  <rect x="64" y="34" width="208" height="10" rx="4" fill="#9eb5c4" />
                  <path d="M 52 178 A 175 175 0 0 0 284 178" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2" stroke-dasharray="5 5" />
                  <text x="48" y="168" fill="#ffd84a" font-size="11" font-weight="900">A(高)</text>
                  <text x="168" y="246" text-anchor="middle" fill="#3cc6a3" font-size="11" font-weight="900">B(最低點)</text>
                  <text x="272" y="168" fill="#ffd84a" font-size="11" font-weight="900">C(高)</text>
                  <line id="pendRod" x1="168" y1="44" x2="168" y2="219" stroke="#e4eef4" stroke-width="3" />
                  <circle cx="168" cy="44" r="5" fill="#ffd84a" />
                  <circle id="pendBob" cx="168" cy="219" r="16" fill="#f28c38" stroke="#fff" stroke-width="2.5" />

                  <!-- 右側能量長條圖 -->
                  <rect x="314" y="42" width="186" height="208" rx="10" fill="rgba(10,24,34,0.72)" stroke="#3e6478" />
                  <text x="407" y="60" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">即時能量長條圖</text>
                  <line x1="326" y1="220" x2="488" y2="220" stroke="#7a9bb0" stroke-width="1.5" />
                  <rect id="barEk" x="334" y="218" width="28" height="2" rx="3" fill="#3cc6a3" />
                  <rect id="barEp" x="374" y="60" width="28" height="160" rx="3" fill="#f28c38" />
                  <rect id="barEt" x="414" y="60" width="28" height="160" rx="3" fill="#5da9e9" />
                  <rect id="barHeat" x="454" y="218" width="28" height="2" rx="3" fill="#a882e8" />
                  <text x="348" y="236" text-anchor="middle" fill="#3cc6a3" font-size="10" font-weight="800">動能</text>
                  <text x="388" y="236" text-anchor="middle" fill="#f28c38" font-size="10" font-weight="800">位能</text>
                  <text x="428" y="236" text-anchor="middle" fill="#5da9e9" font-size="10" font-weight="800">力學</text>
                  <text x="468" y="236" text-anchor="middle" fill="#c2a6f5" font-size="10" font-weight="800">熱能</text>
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        updateVisual();
        startLoop();

        const bindClick = (id, fn) => { const el = container.querySelector(id); if (el) el.addEventListener("click", fn); };
        bindClick("#btnFric0", () => { state.friction = 0; state.simT = 0; state.paused = false; state.testedZero = true; render(); });
        bindClick("#btnFric1", () => { state.friction = 0.14; state.simT = 0; state.paused = false; state.testedFric = true; render(); });
        bindClick("#btnPause33", () => { state.paused = !state.paused; render(); });
        bindClick("#btnReset33", () => { state.simT = 0; state.paused = false; render(); });
        bindClick("#btnNext33", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q33a");
        const q2 = container.querySelector("#q33b");
        if (q1) q1.addEventListener("change", () => { state.qB = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qFric = q2.value; state.checked = false; });
        bindClick("#btnCheck33", () => { state.checked = true; render(); });
      }

      render();
      return () => stopLoop();
    },
  });
})(window);
