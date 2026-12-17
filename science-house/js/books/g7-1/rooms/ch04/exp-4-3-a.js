/**
 * exp-4-3-a.js｜4-3 探究實作：探測心音與脈搏（講義 P.105–106）
 * 學生親手操作：靜坐 1 分鐘、使用聽診器（附不可敲擊薄膜安全提醒）與食指中指測脈搏、起立蹲下 40 下後再測對照
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-4-3-a",
    code: "CH4 · 4-3(一)",
    title: "探究實作｜探測心音與脈搏（運動前後對照）",
    subtitle: "對應講義 P.105–106｜操作聽診器與手腕脈搏計時，比較靜坐與起立蹲下 40 下後的變化",

    mount(container, api) {
      const steps = ["1. 靜坐測量運動前", "2. 起立蹲下 40 下再測", "3. 講義問題與討論"];
      const state = {
        step: 0,
        rested: false,
        measuredBefore: false,
        knockWarn: false,
        squats: 0, // 0 ~ 40
        measuredAfter: false,
        // 講義 P.105–106 問題討論
        qRest: "",  // baseline
        qSame: "",  // equal
        qWhy: "",   // oxygen
        qChecked: false,
      };

      function checkDone() {
        const ok = state.qRest === "baseline" && state.qSame === "equal" && state.qWhy === "oxygen";
        if (state.measuredBefore && state.measuredAfter && ok) {
          api.markComplete();
        }
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          if (idx <= state.step || (idx === 1 && state.measuredBefore) || (idx === 2 && state.measuredAfter)) {
            state.step = idx;
            render();
          }
        });

        const hrBefore = state.measuredBefore ? 74 : 0;
        const pulseBefore = state.measuredBefore ? 74 : 0;
        const hrAfter = state.measuredAfter ? 118 : 0;
        const pulseAfter = state.measuredAfter ? 118 : 0;

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 運動前測量（講義 P.105）</div>
              <h3>先靜坐 1 分鐘，再用聽診器與手指同步計時！</h3>
              <p class="panel-desc">甲持聽診器壓緊左胸前測心音；乙用<strong>食指與中指</strong>探測甲的左手腕脈搏（不可用大拇指，大拇指本身有脈搏）。</p>
              <div class="choice-list">
                <button type="button" class="tool-btn ${state.rested ? "teal-action" : "orange-action"}" id="btnRest" ${state.rested ? "disabled" : ""}>
                  ${state.rested ? "✓ 1. 已靜坐 1 分鐘回復平靜狀態" : "🪑 1. 受試者先靜坐 1 分鐘"}
                </button>
                <button type="button" class="tool-btn ${state.measuredBefore ? "teal-action" : "orange-action"}" id="btnMeasB" ${!state.rested || state.measuredBefore ? "disabled" : ""}>
                  ${state.measuredBefore ? "✓ 2. 已測得運動前：心音 74、脈搏 74 次/分" : "🩺 2. 放上聽診器＆測脈搏（計時 1 分鐘）"}
                </button>
                <button type="button" class="tool-btn" id="btnKnock">💥 （錯誤示範）戴著聽診器敲擊薄膜</button>
              </div>
              ${state.knockWarn ? `<div class="insight-pill warn">⚠️ 講義安全警告：使用聽診器絕對不可敲擊薄膜，以免瞬間巨響造成聽力受損！</div>` : ""}
              ${state.measuredBefore ? `
                <button type="button" class="tool-btn teal-action" id="btnToSq" style="width:100%;margin-top:10px;">
                  前往步驟 2：進行起立蹲下 40 下並再測 →
                </button>
              ` : ""}
            </div>
          `;
        } else if (state.step === 1) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 運動後對照測量（起立蹲下 40 下）</div>
              <h3>完成起立蹲下 40 下，立刻再測 1 分鐘！</h3>
              <div class="slider-group">
                <div class="slider-label">
                  <span>🏃 起立蹲下進度</span>
                  <span style="color:#d97121;">${state.squats} / 40 下</span>
                </div>
                <input type="range" id="slSquat" min="0" max="40" step="5" value="${state.squats}" />
              </div>
              <button type="button" class="tool-btn ${state.measuredAfter ? "teal-action" : "orange-action"}" id="btnMeasA" style="width:100%;" ${state.squats < 40 || state.measuredAfter ? "disabled" : ""}>
                ${state.measuredAfter ? "✓ 運動後測得：心音 118、脈搏 118 次/分！" : "🩺 立刻測「運動後」心音與脈搏（1 分鐘）"}
              </button>
              ${state.measuredAfter ? `
                <div class="insight-pill success">
                  明顯上升！心音與脈搏從 <strong>74 次/分 → 118 次/分</strong>，而且同一次測量的兩者次數相等！
                </div>
                <button type="button" class="tool-btn teal-action" id="btnToQ43a" style="width:100%;margin-top:10px;">
                  前往步驟 3：講義 P.105–106 問題討論 →
                </button>
              ` : ""}
            </div>
          `;
        } else {
          const ok = state.qRest === "baseline" && state.qSame === "equal" && state.qWhy === "oxygen";
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 3 · 講義 P.105–106 問題與討論核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 為什麼要先靜坐 1 分鐘才測量？
                  <select id="q43r" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="baseline" ${state.qRest === "baseline" ? "selected" : ""}>取得平靜時的基準值，才能與運動後比較</option>
                    <option value="tired" ${state.qRest === "tired" ? "selected" : ""}>因為靜坐心跳會比運動更快</option>
                  </select>
                </label>
                <label>(2) 同一次測量時，心搏與脈搏次數的關係？
                  <select id="q43s" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="equal" ${state.qSame === "equal" ? "selected" : ""}>相同（脈搏是由心臟搏動引起動脈管壁搏動）</option>
                    <option value="double" ${state.qSame === "double" ? "selected" : ""}>脈搏一定是心搏的兩倍</option>
                  </select>
                </label>
                <label>(3) 運動後心搏與脈搏加快的主要原因是？
                  <select id="q43w" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="oxygen" ${state.qWhy === "oxygen" ? "selected" : ""}>加速血液循環，提供肌肉更多氧氣與養分並帶走廢物</option>
                    <option value="cold" ${state.qWhy === "cold" ? "selected" : ""}>為了讓體溫降到 0°C</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck43a" style="width:100%;">核對討論答案</button>
              ${state.qChecked ? (ok
                ? `<div class="insight-pill success">★ 恭喜通關 4-3 探測心音與脈搏！</div>`
                : `<div class="insight-pill warn">有題目不太對喔，再檢查一下三個選項！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">${state.measuredAfter ? "運動前後心搏與脈搏對照" : "2 人一組 · 聽診器與脈搏探測台"}</span>
                  <span class="bench-premise">計時皆為 1 分鐘 · 單位：次/分鐘</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 280" xmlns="http://www.w3.org/2000/svg">
                  <!-- 心電波紋裝飾 -->
                  <path d="M 24 72 L 110 72 L 124 38 L 138 102 L 152 54 L 166 72 L 260 72 L 274 32 L 288 106 L 302 50 L 316 72 L 496 72" fill="none" stroke="${state.measuredAfter ? "#f28c38" : "#3cc6a3"}" stroke-width="3" opacity="0.85" />

                  <!-- 柱狀比較圖：運動前 vs 運動後 -->
                  <line x1="60" y1="228" x2="460" y2="228" stroke="#8db2c7" stroke-width="2" />
                  ${[
                    { label: "運動前·心音", val: hrBefore, x: 96, col: "#3cc6a3" },
                    { label: "運動前·脈搏", val: pulseBefore, x: 186, col: "#5fd9ba" },
                    { label: "運動後·心音", val: hrAfter, x: 296, col: "#f28c38" },
                    { label: "運動後·脈搏", val: pulseAfter, x: 386, col: "#ffaa63" },
                  ].map((b) => {
                    const h = Math.round((b.val / 140) * 115);
                    return `
                      <rect x="${b.x}" y="${228 - h}" width="54" height="${h}" rx="7" fill="${b.col}" />
                      <text x="${b.x + 27}" y="${220 - h}" text-anchor="middle" fill="#fff" font-size="13" font-weight="900">${b.val || "—"}</text>
                      <text x="${b.x + 27}" y="248" text-anchor="middle" fill="#d9ebf5" font-size="10" font-weight="800">${b.label}</text>
                    `;
                  }).join("")}
                </svg>
              </div>

              <div class="data-subcard">
                <div class="subcard-title"><span>講義 P.105 實驗紀錄表</span><span>單位：次/分鐘</span></div>
                <table class="mini-table" style="margin-top:4px;">
                  <thead><tr><th>項目</th><th>運動前（靜坐後）</th><th>運動後（起立蹲下 40 下）</th></tr></thead>
                  <tbody>
                    <tr><td>心音次數</td><td><strong>${hrBefore || "待測"}</strong></td><td><strong>${hrAfter || "待測"}</strong></td></tr>
                    <tr><td>脈搏次數</td><td><strong>${pulseBefore || "待測"}</strong></td><td><strong>${pulseAfter || "待測"}</strong></td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        const bR = container.querySelector("#btnRest");
        if (bR) bR.addEventListener("click", () => { state.rested = true; render(); });
        const bMB = container.querySelector("#btnMeasB");
        if (bMB) bMB.addEventListener("click", () => { state.measuredBefore = true; state.knockWarn = false; render(); });
        const bK = container.querySelector("#btnKnock");
        if (bK) bK.addEventListener("click", () => { state.knockWarn = true; render(); });
        const bSq = container.querySelector("#btnToSq");
        if (bSq) bSq.addEventListener("click", () => { state.step = 1; render(); });

        const slS = container.querySelector("#slSquat");
        if (slS) slS.addEventListener("input", () => { state.squats = Number(slS.value); render(); });
        const bMA = container.querySelector("#btnMeasA");
        if (bMA) bMA.addEventListener("click", () => { state.measuredAfter = true; render(); });
        const bQ = container.querySelector("#btnToQ43a");
        if (bQ) bQ.addEventListener("click", () => { state.step = 2; render(); });

        const qr = container.querySelector("#q43r");
        const qs = container.querySelector("#q43s");
        const qw = container.querySelector("#q43w");
        if (qr) qr.addEventListener("change", () => { state.qRest = qr.value; state.qChecked = false; });
        if (qs) qs.addEventListener("change", () => { state.qSame = qs.value; state.qChecked = false; });
        if (qw) qw.addEventListener("change", () => { state.qWhy = qw.value; state.qChecked = false; });

        const bChk = container.querySelector("#btnCheck43a");
        if (bChk) bChk.addEventListener("click", () => { state.qChecked = true; render(); });
      }

      render();
    },
  });
})(window);
