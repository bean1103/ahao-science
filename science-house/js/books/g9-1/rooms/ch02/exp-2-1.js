/**
 * exp-2-1.js｜2-1 探究實作：慣性定律（講義 P.32–33）
 * 實驗一（鐵尺橫切疊象棋：慢推 vs 快切）＋ 實驗二（粗吸管＋迴紋針水平右移驟停）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g9-1-exp-2-1",
    code: "CH2 · 2-1",
    title: "探究實作｜慣性定律（象棋彈尺 × 吸管迴紋針）",
    subtitle: "對應講義 P.32–33｜操作靜止慣性與運動慣性兩組實驗，驗證牛頓第一運動定律",

    mount(container, api) {
      const steps = ["1. 實驗一：象棋與鐵尺", "2. 實驗二：吸管迴紋針與結論"];
      const state = {
        step: 0,
        chessMode: "idle", // idle | slow | fast
        testedSlow: false,
        testedFast: false,
        strawMode: "idle", // idle | moving | stopped
        testedStop: false,
        q1: "", // still
        q2: "", // moving
        checked: false,
      };

      function checkDone() {
        const expOk = state.testedSlow && state.testedFast && state.testedStop;
        const qOk = state.q1 === "still" && state.q2 === "moving";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          state.step = idx;
          render();
        });

        const qOk = state.q1 === "still" && state.q2 === "moving";
        let benchSvg = "";
        let rightHtml = "";

        if (state.step === 0) {
          // 象棋堆疊 SVG
          const stackHtml =
            state.chessMode === "idle"
              ? [0, 1, 2, 3, 4].map((i) => `<rect x="210" y="${214 - i * 26}" width="100" height="22" rx="6" fill="${i === 0 ? "#e67d28" : "#f4d8a8"}" stroke="#7c5025" stroke-width="2" /><text x="260" y="${229 - i * 26}" text-anchor="middle" fill="#3a2310" font-size="11" font-weight="900">${i === 0 ? "最底層棋子" : "象棋"}</text>`).join("")
              : state.chessMode === "slow"
                ? [0, 1, 2, 3, 4].map((i) => `<rect x="${240 + i * 16}" y="${214 - i * 24}" width="100" height="22" rx="6" fill="${i === 0 ? "#e67d28" : "#f4d8a8"}" stroke="#7c5025" stroke-width="2" transform="rotate(${i * 8} ${290 + i * 16} ${225 - i * 24})" />`).join("")
                : `<rect x="372" y="214" width="100" height="22" rx="6" fill="#e67d28" stroke="#fff" stroke-width="2" />
                   <text x="422" y="229" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">飛出！</text>
                   ${[1, 2, 3, 4].map((i) => `<rect x="210" y="${214 - (i - 1) * 26}" width="100" height="22" rx="6" fill="#f4d8a8" stroke="#3cc6a3" stroke-width="2" /><text x="260" y="${229 - (i - 1) * 26}" text-anchor="middle" fill="#3a2310" font-size="11" font-weight="900">原地落下</text>`).join("")}`;

          const rulerX = state.chessMode === "idle" ? 42 : state.chessMode === "slow" ? 132 : 246;
          benchSvg = `
            <svg class="bench-svg" viewBox="0 0 520 296" xmlns="http://www.w3.org/2000/svg">
              <rect x="20" y="240" width="480" height="36" rx="6" fill="#7c5c3e" />
              <text x="260" y="262" text-anchor="middle" fill="#f5ead8" font-size="11" font-weight="800">平滑實驗桌面</text>
              ${stackHtml}
              <!-- 鐵尺 -->
              <rect x="${rulerX}" y="220" width="142" height="12" rx="3" fill="#b8c9d6" stroke="#455d6e" stroke-width="2" />
              <text x="${rulerX + 71}" y="213" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="800">鐵尺 →</text>
              ${state.chessMode === "fast" ? `<path d="M 322 225 L 366 225" stroke="#ffd84a" stroke-width="3" stroke-dasharray="5 3" />` : ""}
              <text x="260" y="34" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">
                ${state.chessMode === "idle" ? "準備就緒：5 顆象棋垂直疊放在桌上" : state.chessMode === "slow" ? "慢慢推：摩擦力帶動整疊一起歪斜倒塌！" : "快速橫切彈開：底層飛出，上方棋子因「靜者恆靜」原地落下！"}
              </text>
            </svg>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 實驗一：象棋與鐵尺（講義 P.32）</div>
              <h3>比較「慢慢推」與「快速橫切彈開」的差別</h3>
              <p class="panel-desc">請依序測試兩種施力方式，觀察上方 4 顆象棋的運動情形。</p>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn ${state.chessMode === "slow" ? "active" : ""}" id="btnChessSlow">${state.testedSlow ? "✓ " : ""}🐢 用鐵尺慢慢推</button>
                <button type="button" class="tool-btn orange-action" id="btnChessFast">${state.testedFast ? "✓ " : ""}⚡ 快速橫切彈開</button>
              </div>
              <button type="button" class="tool-btn" id="btnChessReset" style="width:100%;margin-bottom:10px;">↺ 重新疊好象棋</button>
              <div class="insight-pill">
                ${state.chessMode === "fast"
                  ? "✔ 快速橫切時，作用時間極短，上方象棋水平方向幾乎不受力，因「慣性（靜者恆靜）」直接垂直掉回原位！"
                  : state.chessMode === "slow"
                    ? "慢慢推時，底層與上層之間有充分時間透過靜摩擦力傳遞力量，整疊會跟著移動傾倒。"
                    : "請點擊上方按鈕，比較慢推與快切！"}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnNext21" style="width:100%;margin-top:10px;" ${state.testedSlow && state.testedFast ? "" : "disabled"}>
                ${state.testedSlow && state.testedFast ? "前往實驗二：吸管與迴紋針 →" : "請先完成「慢推」與「快切」兩種測試"}
              </button>
            </div>
          `;
        } else {
          const strawX = state.strawMode === "idle" ? 70 : 210;
          const clipX = state.strawMode === "idle" ? 130 : state.strawMode === "moving" ? 270 : 420;
          benchSvg = `
            <svg class="bench-svg" viewBox="0 0 520 296" xmlns="http://www.w3.org/2000/svg">
              <text x="260" y="32" text-anchor="middle" fill="#ffd84a" font-size="13" font-weight="800">
                ${state.strawMode === "idle" ? "粗吸管尖端用釘書針封口，管身套上迴紋針" : state.strawMode === "moving" ? "吸管與迴紋針一起水平向右移動 →" : "手猛然停住吸管！迴紋針因「動者恆動」繼續向右飛出！"}
              </text>
              <!-- 方向箭頭 -->
              <line x1="70" y1="86" x2="440" y2="86" stroke="rgba(255,255,255,0.22)" stroke-width="2" stroke-dasharray="6 4" />
              <!-- 粗吸管 -->
              <g transform="translate(${strawX}, 148)">
                <rect x="0" y="-12" width="180" height="24" rx="5" fill="#7ec8e3" stroke="#ffffff" stroke-width="2" />
                <polygon points="180,-12 204,0 180,12" fill="#59a8c9" stroke="#fff" stroke-width="1.5" />
                <line x1="184" y1="-6" x2="184" y2="6" stroke="#172b3a" stroke-width="3" />
                <text x="90" y="4" text-anchor="middle" fill="#172b3a" font-size="11" font-weight="900">水平粗吸管（右端封口）</text>
              </g>
              <!-- 迴紋針 -->
              <g transform="translate(${clipX}, 148)">
                <rect x="-14" y="-20" width="28" height="40" rx="10" fill="none" stroke="#f28c38" stroke-width="5" />
                <text x="0" y="42" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">迴紋針</text>
              </g>
              ${state.strawMode === "stopped" ? `<path d="M 380 148 L 402 148" stroke="#3cc6a3" stroke-width="4" />` : ""}
              <rect x="34" y="226" width="452" height="50" rx="10" fill="rgba(12,26,38,0.75)" stroke="#3e6478" />
              <text x="260" y="255" text-anchor="middle" fill="#e6f4fa" font-size="12" font-weight="800">
                ${state.strawMode === "stopped" ? "觀察現象：吸管停住了，但迴紋針仍維持原本向右的運動狀態繼續前進！" : "點按鈕依序執行「向右加速移動」→「突然停住手」"}
              </text>
            </svg>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 實驗二：吸管與迴紋針（講義 P.33）</div>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn" id="btnStrawMove">➡️ 水平向右移動</button>
                <button type="button" class="tool-btn orange-action" id="btnStrawStop">${state.testedStop ? "✓ " : ""}🛑 突然停住吸管！</button>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin:10px 0;">
                <label>(1) 象棋快速彈開底層、上層原地落下，展現了哪種慣性？
                  <select id="q21a" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="still" ${state.q1 === "still" ? "selected" : ""}>靜止的物體保持靜止（靜者恆靜）</option>
                    <option value="moving" ${state.q1 === "moving" ? "selected" : ""}>運動的物體保持等速直線運動（動者恆動）</option>
                  </select>
                </label>
                <label>(2) 吸管右移驟停、迴紋針繼續向右衝出，展現了哪種慣性？
                  <select id="q21b" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="still" ${state.q2 === "still" ? "selected" : ""}>靜止的物體保持靜止（靜者恆靜）</option>
                    <option value="moving" ${state.q2 === "moving" ? "selected" : ""}>運動的物體保持原本向右運動（動者恆動）</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck21" style="width:100%;" ${state.testedStop ? "" : "disabled"}>
                ${state.testedStop ? "核對慣性定律結論" : "請先執行「突然停住吸管」觀察現象"}
              </button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 2-1 慣性定律！這就像公車急煞車時，乘客會向前傾一樣！</div>`
                : `<div class="insight-pill warn">再想一想：象棋原本靜止（靜者恆靜），迴紋針原本在向右動（動者恆動）喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">牛頓第一運動定律工作台</span>
                  <span class="bench-premise">不受外力（合力＝0）時維持原運動狀態</span>
                </div>
                ${benchSvg}
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        const bindClick = (id, fn) => { const el = container.querySelector(id); if (el) el.addEventListener("click", fn); };
        bindClick("#btnChessSlow", () => { state.chessMode = "slow"; state.testedSlow = true; render(); });
        bindClick("#btnChessFast", () => { state.chessMode = "fast"; state.testedFast = true; render(); });
        bindClick("#btnChessReset", () => { state.chessMode = "idle"; render(); });
        bindClick("#btnNext21", () => { state.step = 1; render(); });
        bindClick("#btnStrawMove", () => { state.strawMode = "moving"; render(); });
        bindClick("#btnStrawStop", () => { state.strawMode = "stopped"; state.testedStop = true; render(); });
        const q1 = container.querySelector("#q21a");
        const q2 = container.querySelector("#q21b");
        if (q1) q1.addEventListener("change", () => { state.q1 = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.q2 = q2.value; state.checked = false; });
        bindClick("#btnCheck21", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
