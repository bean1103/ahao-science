/**
 * exp-6-1-a.js｜6-1 探究實作：動植物的呼吸作用氣體檢測（講義 P.178–180）
 * 檢測 1：人體呼氣吹入澄清石灰水（測 CO2）
 * 檢測 2：改良針筒綠豆呼吸作用實驗（萌芽綠豆 vs. 乾燥綠豆 vs. 對照組）
 * 檢測 3：氯化亞鈷試紙＋吹風機＋呼氣（測水氣）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-6-1-a",
    code: "CH6 · 6-1(一)",
    title: "探究實作｜動植物的呼吸作用氣體檢測（三項實操）",
    subtitle: "對應講義 P.178–180｜操作澄清石灰水、針筒萌芽綠豆與氯化亞鈷試紙，檢測呼吸產物 CO₂ 與水",

    mount(container, api) {
      const steps = ["檢測 1：人體呼氣測 CO₂", "檢測 2：針筒綠豆呼吸", "檢測 3：氯化亞鈷測水氣"];
      const state = {
        step: 0,
        // 檢測 1
        blewLime: false,
        q1Gas: "", // co2
        // 檢測 2
        pushedGreen: false,
        pushedRed: false,
        q2Result: "", // sprout_cloudy
        // 檢測 3
        driedPaper: false,
        breathedPaper: false,
        q3Water: "", // water
      };

      function checkDone() {
        const ok1 = state.blewLime && state.q1Gas === "co2";
        const ok2 = state.pushedGreen && state.pushedRed && state.q2Result === "sprout_cloudy";
        const ok3 = state.breathedPaper && state.q3Water === "water";
        if (ok1 && ok2 && ok3) {
          api.markComplete();
        }
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          state.step = idx;
          render();
        });

        let leftSvg = "";
        let subcardHtml = "";
        let rightHtml = "";

        if (state.step === 0) {
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">氣體成分檢測 1 · 人體呼氣＋澄清石灰水（講義 P.178–179）</span>
              <span class="bench-premise">20 mL 澄清石灰水（Ca(OH)₂）＋ 保鮮膜 ＋ 吸管</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 290" xmlns="http://www.w3.org/2000/svg">
              <rect x="80" y="236" width="360" height="14" rx="4" fill="#325063" />
              <!-- 燒杯與石灰水 -->
              <rect x="190" y="136" width="140" height="98" rx="6" fill="${state.blewLime ? "rgba(242, 246, 250, 0.88)" : "rgba(182, 224, 242, 0.28)"}" />
              <path d="M 186 92 L 186 232 Q 186 236 194 236 L 326 236 Q 334 236 334 232 L 334 92" fill="none" stroke="#c8dce8" stroke-width="3.5" />
              <!-- 保鮮膜封口 -->
              <line x1="184" y1="92" x2="336" y2="92" stroke="#9fe4ff" stroke-width="4" stroke-dasharray="8 4" />
              <!-- 吸管 -->
              <line x1="260" y1="30" x2="260" y2="210" stroke="#f28c38" stroke-width="8" stroke-linecap="round" />
              ${state.blewLime ? `
                <!-- 吹入氣泡與白色碳酸鈣沉澱 -->
                <circle cx="242" cy="182" r="6" fill="#fff" opacity="0.8" />
                <circle cx="276" cy="164" r="7" fill="#fff" opacity="0.8" />
                <circle cx="250" cy="148" r="5" fill="#fff" opacity="0.8" />
                <text x="260" y="196" text-anchor="middle" fill="#172b3a" font-size="13" font-weight="900">白色混濁（CaCO₃）</text>
              ` : `
                <text x="260" y="192" text-anchor="middle" fill="#cce4f2" font-size="13" font-weight="800">無色澄清透明</text>
              `}
              <text x="260" y="272" text-anchor="middle" fill="#ffd84a" font-size="12" font-weight="800">
                反應式：Ca(OH)₂ ＋ CO₂ → CaCO₃↓（白色難溶於水）＋ H₂O
              </text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>實驗紀錄（講義 P.178）</span><span>澄清石灰水變化</span></div>
            <div class="legend-row"><span>石灰水原本「無色」→ 吹氣後變「<strong>${state.blewLime ? "白色混濁" : "待操作"}</strong>」</span></div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">檢測 1 · 操作吸管緩慢吹氣</div>
              <h3>將呼出氣體吹入澄清石灰水中！</h3>
              <button type="button" class="tool-btn ${state.blewLime ? "teal-action" : "orange-action"}" id="btnBlowLime" style="width:100%;margin-bottom:10px;" ${state.blewLime ? "disabled" : ""}>
                ${state.blewLime ? "✓ 已吹氣！澄清石灰水變成白色混濁！" : "💨 插入吸管對石灰水緩慢吹氣"}
              </button>
              <p class="panel-desc" style="margin-bottom:6px;"><strong>實驗結論：此實驗證明人體呼氣中含有什麼成分？</strong></p>
              <div class="tool-btn-grid">
                <button type="button" class="choice-btn ${state.q1Gas === "co2" ? "correct" : ""}" data-q1="co2">二氧化碳 (CO₂)</button>
                <button type="button" class="choice-btn ${state.q1Gas === "o2" ? "wrong" : ""}" data-q1="o2">氧氣 (O₂)</button>
              </div>
              ${state.q1Gas === "co2" ? `
                <div class="insight-pill success">答對了！二氧化碳與澄清石灰水反應會產生白色碳酸鈣沉澱！</div>
                <button type="button" class="tool-btn teal-action" id="btnGoD2" style="width:100%;margin-top:8px;">前往檢測 2：改良針筒綠豆呼吸實驗 →</button>
              ` : state.q1Gas ? `<div class="insight-pill warn">氧氣不會使澄清石灰水變混濁喔，再選一次！</div>` : ""}
            </div>
          `;
        } else if (state.step === 1) {
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">氣體成分檢測 2 · 改良綠豆呼吸作用（講義 P.179）</span>
              <span class="bench-premise">20 mL 針筒 · 靜置 2 小時 · 壓入 5 mL 石灰水搖晃 20 次</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 290" xmlns="http://www.w3.org/2000/svg">
              ${[
                { title: "對照組", tag: "空白石灰水", x: 46, col: "#9bc0d6", cloudy: false, pushed: true },
                { title: "綠標籤（萌芽綠豆）", tag: "10 顆萌芽綠豆", x: 196, col: "#3cc6a3", cloudy: state.pushedGreen, pushed: state.pushedGreen },
                { title: "紅標籤（乾燥綠豆）", tag: "10 顆乾燥綠豆", x: 346, col: "#f28c38", cloudy: false, pushed: state.pushedRed },
              ].map((s) => `
                <g>
                  <!-- 針筒推桿 -->
                  <rect x="${s.x + 48}" y="${s.pushed ? 68 : 42}" width="16" height="44" fill="#b4c8d4" />
                  <rect x="${s.x + 36}" y="${s.pushed ? 64 : 38}" width="40" height="8" rx="3" fill="#dceaf2" />
                  <!-- 針筒外管 -->
                  <rect x="${s.x + 28}" y="96" width="56" height="122" rx="6" fill="rgba(255,255,255,0.08)" stroke="${s.col}" stroke-width="2.5" />
                  <!-- 5 mL 石灰水 -->
                  <rect x="${s.x + 31}" y="156" width="50" height="59" rx="3" fill="${s.cloudy ? "rgba(244,248,252,0.9)" : "rgba(176,222,242,0.3)"}" />
                  <text x="${s.x + 56}" y="190" text-anchor="middle" fill="${s.cloudy ? "#172b3a" : "#cce4f2"}" font-size="11" font-weight="900">
                    ${s.cloudy ? "白色混濁！" : "澄清透明"}
                  </text>
                  <!-- 標籤 -->
                  <rect x="${s.x + 4}" y="236" width="104" height="24" rx="6" fill="${s.col}" />
                  <text x="${s.x + 56}" y="252" text-anchor="middle" fill="#10212b" font-size="10" font-weight="900">${s.title}</text>
                  <text x="${s.x + 56}" y="276" text-anchor="middle" fill="#b7d3e3" font-size="10">${s.tag}</text>
                </g>
              `).join("")}
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>講義 P.179 紀錄表</span><span>萌芽 vs. 乾燥綠豆</span></div>
            <div class="legend-row">
              <span>對照組：澄清透明 ｜ 萌芽綠豆：<strong>${state.pushedGreen ? "白色混濁" : "待壓氣"}</strong> ｜ 乾燥綠豆：<strong>${state.pushedRed ? "透明" : "待壓氣"}</strong></span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">檢測 2 · 操作針筒軟管壓入氣體並搖晃 20 次</div>
              <h3>比較萌芽綠豆與乾燥綠豆釋出的氣體！</h3>
              <div class="choice-list" style="margin-bottom:10px;">
                <button type="button" class="tool-btn ${state.pushedGreen ? "teal-action" : "orange-action"}" id="btnPushG" ${state.pushedGreen ? "disabled" : ""}>
                  ${state.pushedGreen ? "✓ 綠標籤（萌芽綠豆）：搖晃 20 次後變白色混濁！" : "💉 1. 連接綠標籤（萌芽綠豆）壓氣並搖晃 20 次"}
                </button>
                <button type="button" class="tool-btn ${state.pushedRed ? "teal-action" : "orange-action"}" id="btnPushR" ${state.pushedRed ? "disabled" : ""}>
                  ${state.pushedRed ? "✓ 紅標籤（乾燥綠豆）：搖晃 20 次仍維持透明" : "💉 2. 連接紅標籤（乾燥綠豆）壓氣並搖晃 20 次"}
                </button>
              </div>
              <p class="panel-desc" style="margin-bottom:6px;"><strong>此實驗證明種子萌芽（植物行旺盛呼吸作用）會釋出什麼氣體？</strong></p>
              <div class="choice-list">
                <button type="button" class="choice-btn ${state.q2Result === "sprout_cloudy" ? "correct" : ""}" data-q2="sprout_cloudy">二氧化碳（只有萌芽綠豆呼吸旺盛，使石灰水變混濁）</button>
                <button type="button" class="choice-btn ${state.q2Result === "dry_cloudy" ? "wrong" : ""}" data-q2="dry_cloudy">乾燥綠豆比萌芽綠豆釋出更多二氧化碳</button>
              </div>
              ${state.q2Result === "sprout_cloudy" ? `
                <button type="button" class="tool-btn teal-action" id="btnGoD3" style="width:100%;margin-top:10px;">前往檢測 3：氯化亞鈷試紙測呼氣水氣 →</button>
              ` : ""}
            </div>
          `;
        } else {
          const paperCol = !state.driedPaper ? "#f598b3" : !state.breathedPaper ? "#348feb" : "#f598b3";
          const paperLabel = !state.driedPaper ? "原本：粉紅色（含水氣）" : !state.breathedPaper ? "吹乾後：藍色（乾燥）" : "呼氣後：變回粉紅色！";

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">氣體成分檢測 3 · 氯化亞鈷試紙（講義 P.180）</span>
              <span class="bench-premise">氯化亞鈷試紙 · 吹風機 · 瓶子</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 290" xmlns="http://www.w3.org/2000/svg">
              <!-- 吸濾瓶／錐形瓶 -->
              <path d="M 230 62 L 230 108 L 166 232 Q 160 244 176 244 L 344 244 Q 360 244 354 232 L 290 108 L 290 62" fill="rgba(210,236,248,0.14)" stroke="#c8dce8" stroke-width="3.5" />
              <!-- 瓶內氯化亞鈷試紙 -->
              <rect x="242" y="138" width="36" height="86" rx="5" fill="${paperCol}" stroke="#fff" stroke-width="2" />
              <text x="260" y="274" text-anchor="middle" fill="#ffd84a" font-size="13" font-weight="900">${paperLabel}</text>

              ${state.driedPaper && !state.breathedPaper ? `
                <text x="392" y="96" text-anchor="middle" fill="#9fe4ff" font-size="13" font-weight="900">💨 吹風機烘乾變藍！</text>
              ` : ""}
              ${state.breathedPaper ? `
                <text x="398" y="96" text-anchor="middle" fill="#ffb3c8" font-size="13" font-weight="900">😮‍💨 對瓶口呼氣變粉紅！</text>
              ` : ""}
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>氯化亞鈷試紙變色口訣（講義 P.180）</span><span>測水神器</span></div>
            <div class="legend-row">
              <span><i class="dot" style="background:#348feb;"></i>乾燥時：藍色</span>
              <span><i class="dot" style="background:#f598b3;"></i>遇水後：粉紅色</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">檢測 3 · 操作吹風機與呼氣測試</div>
              <div class="choice-list" style="margin-bottom:10px;">
                <button type="button" class="tool-btn ${state.driedPaper ? "teal-action" : "orange-action"}" id="btnDry" ${state.driedPaper ? "disabled" : ""}>
                  ${state.driedPaper ? "✓ 1. 已用吹風機吹乾（粉紅 → 藍色）" : "💨 1. 用吹風機將試紙吹乾成藍色"}
                </button>
                <button type="button" class="tool-btn ${state.breathedPaper ? "teal-action" : "orange-action"}" id="btnBreath" ${!state.driedPaper || state.breathedPaper ? "disabled" : ""}>
                  ${state.breathedPaper ? "✓ 2. 冷卻後對瓶口呼氣（藍 → 粉紅色！）" : "😮‍💨 2. 冷卻後對瓶口呼氣觀察變色"}
                </button>
              </div>
              <p class="panel-desc" style="margin-bottom:6px;"><strong>實驗結論：此實驗證明人體呼氣中含有什麼成分？</strong></p>
              <div class="tool-btn-grid">
                <button type="button" class="choice-btn ${state.q3Water === "water" ? "correct" : ""}" data-q3="water">水 (H₂O)</button>
                <button type="button" class="choice-btn ${state.q3Water === "n2" ? "wrong" : ""}" data-q3="n2">氮氣 (N₂)</button>
              </div>
              ${state.q3Water === "water" ? `<div class="insight-pill success">${api.isComplete() ? "★ 恭喜通關 6-1 動植物呼吸氣體檢測！人體與萌芽種子呼吸都會產生 CO₂ 與水！" : "答對了！記得確認檢測 1 與檢測 2 也都操作答對即可點亮星星！"}</div>` : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">${leftSvg}</div>
              <div class="data-subcard">${subcardHtml}</div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        const bL = container.querySelector("#btnBlowLime");
        if (bL) bL.addEventListener("click", () => { state.blewLime = true; render(); });
        container.querySelectorAll("[data-q1]").forEach((btn) => {
          btn.addEventListener("click", () => { state.q1Gas = btn.getAttribute("data-q1"); render(); });
        });
        const bG2 = container.querySelector("#btnGoD2");
        if (bG2) bG2.addEventListener("click", () => { state.step = 1; render(); });

        const bPG = container.querySelector("#btnPushG");
        if (bPG) bPG.addEventListener("click", () => { state.pushedGreen = true; render(); });
        const bPR = container.querySelector("#btnPushR");
        if (bPR) bPR.addEventListener("click", () => { state.pushedRed = true; render(); });
        container.querySelectorAll("[data-q2]").forEach((btn) => {
          btn.addEventListener("click", () => { state.q2Result = btn.getAttribute("data-q2"); render(); });
        });
        const bG3 = container.querySelector("#btnGoD3");
        if (bG3) bG3.addEventListener("click", () => { state.step = 2; render(); });

        const bDry = container.querySelector("#btnDry");
        if (bDry) bDry.addEventListener("click", () => { state.driedPaper = true; render(); });
        const bBr = container.querySelector("#btnBreath");
        if (bBr) bBr.addEventListener("click", () => { state.breathedPaper = true; render(); });
        container.querySelectorAll("[data-q3]").forEach((btn) => {
          btn.addEventListener("click", () => { state.q3Water = btn.getAttribute("data-q3"); render(); });
        });
      }

      render();
    },
  });
})(window);
