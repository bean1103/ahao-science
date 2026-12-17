/**
 * exp-5-2.js｜5-2 探究實作：反應時間的測定（接尺實驗，講義 P.138–139）
 * 學生親手操作真實重力自由落體接尺儀：隨機延遲放尺 → 立刻點擊接尺 → 連測 5 次計算平均距離並換算反應時間 → 講義問題討論
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-5-2",
    code: "CH5 · 5-2",
    title: "探究實作｜反應時間的測定（互動接尺實驗）",
    subtitle: "對應講義 P.138–139｜操作 30 cm 接尺實測 5 次計算平均距離與反應時間，探討神經傳導路徑",

    mount(container, api) {
      const steps = ["1. 實際接尺實測（5 次）", "2. 講義問題討論核對"];
      const state = {
        step: 0,
        phase: "ready", // ready | waiting | falling | caught | missed | early
        dropCm: 0,
        trials: [], // 記錄每次接到的距離 (cm)
        // 講義 P.138–139 問題討論
        qOrgan: "",  // eye_hand
        qType: "",   // conscious
        qFaster: "", // wang (15cm比25cm快)
        qOnce: "",   // no (不正確，有誤差需多次平均)
        qChecked: false,
      };

      let waitTimer = null;
      let rafId = null;
      let fallStart = 0;

      function clearAnim() {
        if (waitTimer) { global.clearTimeout(waitTimer); waitTimer = null; }
        if (rafId) { global.cancelAnimationFrame(rafId); rafId = null; }
      }

      function avgCm() {
        if (!state.trials.length) return 0;
        return Math.round(state.trials.reduce((a, b) => a + b, 0) / state.trials.length);
      }

      function cmToSec(cm) {
        if (!cm) return "—";
        // d = 0.5 * g * t^2 (g = 980 cm/s^2)
        return Math.sqrt((2 * cm) / 980).toFixed(2) + " 秒";
      }

      function checkDone() {
        const qOk =
          state.qOrgan === "eye_hand" &&
          state.qType === "conscious" &&
          state.qFaster === "wang" &&
          state.qOnce === "no";
        if (state.trials.length >= 3 && qOk) {
          api.markComplete();
        }
      }

      function startDrop() {
        clearAnim();
        state.phase = "waiting";
        state.dropCm = 0;
        render();

        // 主試者不可提前通知：隨機 900~2400 ms 後放手
        const delay = 900 + Math.random() * 1500;
        waitTimer = global.setTimeout(() => {
          state.phase = "falling";
          fallStart = global.performance.now();
          render();

          const tick = (now) => {
            if (state.phase !== "falling") return;
            const sec = (now - fallStart) / 1000;
            // 真實重力加速 d = 0.5 * 980 * t^2（稍微調成 0.72 倍方便網頁滑鼠點擊體感）
            const cm = 0.5 * 700 * sec * sec;
            if (cm >= 30) {
              state.dropCm = 30;
              state.phase = "missed";
              render();
              return;
            }
            state.dropCm = Number(cm.toFixed(1));
            const rulerGroup = container.querySelector("#fallingRuler");
            const cmReadout = container.querySelector("#liveCmText");
            if (rulerGroup) rulerGroup.setAttribute("transform", `translate(0, ${(state.dropCm * 6.5).toFixed(1)})`);
            if (cmReadout) cmReadout.textContent = `掉落距離：${state.dropCm} cm`;
            rafId = global.requestAnimationFrame(tick);
          };
          rafId = global.requestAnimationFrame(tick);
        }, delay);
      }

      function catchRuler() {
        if (state.phase === "waiting") {
          clearAnim();
          state.phase = "early";
          render();
          return;
        }
        if (state.phase === "falling") {
          clearAnim();
          const finalCm = Math.max(4, Math.min(30, Math.round(state.dropCm)));
          state.dropCm = finalCm;
          state.phase = "caught";
          if (state.trials.length < 5) {
            state.trials.push(finalCm);
          }
          render();
        }
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          clearAnim();
          if (state.phase === "waiting" || state.phase === "falling") state.phase = "ready";
          state.step = idx;
          render();
        });

        const avg = avgCm();
        let rightHtml = "";

        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 親手接尺測試（講義 P.138 注意事項）</div>
              <h3>手放桌上不可懸空、專心盯著 0 cm 刻度！</h3>
              <p class="panel-desc">按下「主試者準備放尺」後，尺會在<strong>隨機時間</strong>突然掉落，一看到尺動就立刻按下「✋ 接住尺！」（至少測 3 次，最多 5 次）。</p>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn teal-action" id="btnStartDrop" ${state.phase === "waiting" || state.phase === "falling" || state.trials.length >= 5 ? "disabled" : ""}>
                  🎬 主試者準備放尺
                </button>
                <button type="button" class="tool-btn orange-action" id="btnCatch" ${state.phase === "waiting" || state.phase === "falling" ? "" : "disabled"}>
                  ✋ 看到就接住！
                </button>
              </div>
              <div class="insight-pill ${state.phase === "early" || state.phase === "missed" ? "warn" : state.phase === "caught" ? "success" : ""}">
                ${state.phase === "ready" ? "按下左側「主試者準備放尺」，眼神緊盯直尺底端 0 cm 處！"
                  : state.phase === "waiting" ? "👀 準備中… 主試者隨時會放手（不要偷跑！）"
                  : state.phase === "falling" ? "⚡ 掉下來了！快按「✋ 看到就接住！」"
                  : state.phase === "early" ? "⚠️ 偷跑了！主試者還沒放手，請重新開始這一次。"
                  : state.phase === "missed" ? "💨 沒接到（超過 30 cm），再專心試一次！"
                  : `✔ 接住了！這次掉落距離 <strong>${state.dropCm} cm</strong>（約 ${cmToSec(state.dropCm)}）`}
              </div>

              <table class="mini-table">
                <thead><tr><th>第1次</th><th>第2次</th><th>第3次</th><th>第4次</th><th>第5次</th><th>平均</th></tr></thead>
                <tbody>
                  <tr>
                    ${[0, 1, 2, 3, 4].map((i) => `<td>${state.trials[i] != null ? state.trials[i] : "—"}</td>`).join("")}
                    <td><strong>${avg ? avg + "cm" : "—"}</strong></td>
                  </tr>
                </tbody>
              </table>
              <div style="display:flex;gap:8px;margin-top:10px;">
                <button type="button" class="tool-btn" id="btnResetTrials" style="flex:0.8;">↺ 重測</button>
                <button type="button" class="tool-btn teal-action" id="btnToQ52" style="flex:1.5;" ${state.trials.length >= 3 ? "" : "disabled"}>
                  ${state.trials.length >= 3 ? "前往講義問題討論 →" : `請至少完成 3 次接尺（目前 ${state.trials.length}/3）`}
                </button>
              </div>
            </div>
          `;
        } else {
          const qOk =
            state.qOrgan === "eye_hand" &&
            state.qType === "conscious" &&
            state.qFaster === "wang" &&
            state.qOnce === "no";

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.138–139 問題討論核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 接尺活動的受器與動器分別位於哪個器官？
                  <select id="q52o" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="eye_hand" ${state.qOrgan === "eye_hand" ? "selected" : ""}>受器：眼睛；動器：手部（手臂肌肉）</option>
                    <option value="hand_eye" ${state.qOrgan === "hand_eye" ? "selected" : ""}>受器：手部；動器：眼睛</option>
                  </select>
                </label>
                <label>(2) 「看到尺掉→用手接住」屬於哪種行為？
                  <select id="q52t" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="reflex" ${state.qType === "reflex" ? "selected" : ""}>無意識反射（不經大腦）</option>
                    <option value="conscious" ${state.qType === "conscious" ? "selected" : ""}>有意識行為（經大腦判斷→脊髓→手部肌肉）</option>
                  </select>
                </label>
                <label>(3) 張小明平均 25 cm，王中明平均 15 cm，誰反應較快？
                  <select id="q52f" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="chang" ${state.qFaster === "chang" ? "selected" : ""}>張小明（25 cm）</option>
                    <option value="wang" ${state.qFaster === "wang" ? "selected" : ""}>王中明（15 cm，尺掉較短就接到了！）</option>
                  </select>
                </label>
                <label>(4) 「只要測一次，就知道誰反應最快」正確嗎？
                  <select id="q52x" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="yes" ${state.qOnce === "yes" ? "selected" : ""}>正確，測一次就夠準</option>
                    <option value="no" ${state.qOnce === "no" ? "selected" : ""}>不正確，每次可能有誤差，需多次測量求平均</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck52" style="width:100%;">核對討論答案</button>
              ${state.qChecked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 5-2 反應時間的測定！你的平均反應時間約 ${cmToSec(avg)}！</div>`
                : `<div class="insight-pill warn">再檢查一下：接尺需要「眼睛看→大腦決定→手接」，掉的距離越短代表反應越快喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">互動接尺儀 · 30 cm 刻度尺</span>
                  <span class="bench-premise" id="liveCmText">掉落距離：${state.dropCm} cm</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
                  <!-- 桌緣支撐（受試者手放桌上不可懸空） -->
                  <rect x="20" y="232" width="175" height="58" rx="6" fill="#9c734b" />
                  <text x="106" y="266" text-anchor="middle" fill="#f7eedf" font-size="11" font-weight="800">桌面（手平放不可懸空）</text>

                  <!-- 30 cm 下落直尺 -->
                  <g id="fallingRuler" transform="translate(0, ${(state.dropCm * 6.5).toFixed(1)})">
                    <rect x="242" y="28" width="38" height="196" rx="4" fill="#ffd84a" stroke="#b3891c" stroke-width="2" />
                    ${[0, 5, 10, 15, 20, 25, 30].map((cm) => {
                      const y = 224 - cm * 6.5;
                      return `<line x1="242" y1="${y}" x2="256" y2="${y}" stroke="#2b241d" stroke-width="1.5" />
                              <text x="275" y="${y + 3}" text-anchor="end" fill="#2b241d" font-size="9" font-weight="900">${cm}</text>`;
                    }).join("")}
                  </g>

                  <!-- 受試者虎口接尺基準線（對準 0 cm） -->
                  <line x1="185" y1="224" x2="345" y2="224" stroke="#3cc6a3" stroke-width="2" stroke-dasharray="6 4" />
                  <rect x="176" y="210" width="60" height="26" rx="10" fill="#ffe0c2" stroke="#c99768" stroke-width="2" />
                  <text x="206" y="227" text-anchor="middle" fill="#3b2614" font-size="11" font-weight="900">受試手</text>
                  <text x="415" y="228" text-anchor="middle" fill="#7ee3bd" font-size="11" font-weight="800">接尺讀取基準線</text>

                  <!-- 主試者放尺狀態 -->
                  <rect x="318" y="34" width="174" height="58" rx="10" fill="rgba(16,32,44,0.72)" stroke="#4c748c" />
                  <text x="405" y="58" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">
                    ${state.phase === "waiting" ? "主試者：握著尺…" : state.phase === "falling" ? "主試者：已放手！" : "主試者（不預告放尺）"}
                  </text>
                  <text x="405" y="78" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="700">平均反應時間：${cmToSec(avg)}</text>
                </svg>
              </div>

              <div class="data-subcard">
                <div class="subcard-title"><span>你的平均成績換算</span><span>距離越短＝反應越快</span></div>
                <div class="legend-row">
                  <span><i class="dot teal"></i>平均距離：${avg ? avg + " cm" : "待測"}</span>
                  <span><i class="dot orange"></i>估算反應時間：${cmToSec(avg)}</span>
                </div>
              </div>
            </div>

            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        const bStart = container.querySelector("#btnStartDrop");
        if (bStart) bStart.addEventListener("click", startDrop);
        const bCatch = container.querySelector("#btnCatch");
        if (bCatch) bCatch.addEventListener("click", catchRuler);
        const bRst = container.querySelector("#btnResetTrials");
        if (bRst) bRst.addEventListener("click", () => { clearAnim(); state.trials = []; state.phase = "ready"; state.dropCm = 0; render(); });
        const bToQ = container.querySelector("#btnToQ52");
        if (bToQ) bToQ.addEventListener("click", () => { clearAnim(); state.step = 1; render(); });

        const qo = container.querySelector("#q52o");
        const qt = container.querySelector("#q52t");
        const qf = container.querySelector("#q52f");
        const qx = container.querySelector("#q52x");
        if (qo) qo.addEventListener("change", () => { state.qOrgan = qo.value; state.qChecked = false; });
        if (qt) qt.addEventListener("change", () => { state.qType = qt.value; state.qChecked = false; });
        if (qf) qf.addEventListener("change", () => { state.qFaster = qf.value; state.qChecked = false; });
        if (qx) qx.addEventListener("change", () => { state.qOnce = qx.value; state.qChecked = false; });
        const bChk = container.querySelector("#btnCheck52");
        if (bChk) bChk.addEventListener("click", () => { state.qChecked = true; render(); });
      }

      render();
      return () => clearAnim();
    },
  });
})(window);
