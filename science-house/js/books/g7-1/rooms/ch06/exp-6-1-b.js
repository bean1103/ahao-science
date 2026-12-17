/**
 * exp-6-1-b.js｜6-1 探究實作：動物的呼吸系統與運作（講義 P.181–183）
 * 活動 1：人體呼吸運動模型（親手拉／推底部橫膈氣球膜，觀察肺臟脹縮與吸氣／吐氣）
 * 活動 2：豬肺的觀察（注射筒拉壓豬肺組織＋豬肺與豬里肌肉浮水比較＋原理核對）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-6-1-b",
    code: "CH6 · 6-1(二)",
    title: "探究實作｜動物的呼吸系統與運作（呼吸模型 × 豬肺）",
    subtitle: "對應講義 P.181–183｜操作橫膈呼吸模型、注射筒拉壓豬肺與浮水比較，理解胸腔壓力原理",

    mount(container, api) {
      const steps = ["1. 操作呼吸運動模型", "2. 注射筒豬肺與浮水測試", "3. 呼吸運動原理核對"];
      const state = {
        step: 0,
        // 活動 1：橫膈位置（0 上升吐氣 ~ 100 下降吸氣）
        diaphragm: 50,
        testedInhale: false,
        testedExhale: false,
        // 活動 2：注射筒拉壓（pull / neutral / push）與浮水測試
        syringe: "neutral",
        testedPull: false,
        testedPush: false,
        floatTested: false,
        // 步驟 3：講義 P.181 & P.183 結論核對
        qDownLung: "",  // bigger
        qDownAir: "",   // inhale
        qLungMuscle: "",// no_muscle
        qChecked: false,
      };

      function checkDone() {
        const ok1 = state.testedInhale && state.testedExhale;
        const ok2 = state.testedPull && state.testedPush && state.floatTested;
        const ok3 = state.qDownLung === "bigger" && state.qDownAir === "inhale" && state.qLungMuscle === "no_muscle";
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
          const d = state.diaphragm; // 0 = 最上(呼氣), 100 = 最下(吸氣)
          const isInhale = d >= 70;
          const isExhale = d <= 30;
          const lungScale = 0.65 + (d / 100) * 0.62;
          const membraneCurveY = 204 + (d - 50) * 0.8; // d=100 -> 往下拉(244), d=0 -> 往上頂(164)

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">活動 1 · 人體呼吸運動模型（講義 P.181）</span>
              <span class="bench-premise">${isInhale ? "狀態：吸氣（胸腔變大、壓力變小）" : isExhale ? "狀態：呼氣（胸腔縮小、壓力變大）" : "請上下拉動橫膈滑桿！"}</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg">
              <!-- 瓶口氣管與空氣進出箭頭 -->
              <rect x="248" y="42" width="24" height="54" fill="#c8dce8" />
              ${isInhale ? `<text x="260" y="30" text-anchor="middle" fill="#7ee3bd" font-size="13" font-weight="900">↓↓↓ 空氣吸入肺臟</text>` : ""}
              ${isExhale ? `<text x="260" y="30" text-anchor="middle" fill="#ffbc7d" font-size="13" font-weight="900">↑↑↑ 空氣吐出體外</text>` : ""}

              <!-- 寶特瓶身（模擬胸腔） -->
              <path d="M 232 68 L 166 106 L 166 218 L 354 218 L 354 106 L 288 68" fill="rgba(180,224,242,0.12)" stroke="#c8dce8" stroke-width="3.5" />

              <!-- 瓶內氣球（模擬肺臟，隨橫膈下降而膨大！） -->
              <ellipse cx="260" cy="144" rx="${Math.round(38 * lungScale)}" ry="${Math.round(48 * lungScale)}" fill="#e67e88" stroke="#ffb8bf" stroke-width="2.5" />
              <text x="260" y="148" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">模擬肺臟</text>

              <!-- 底部彈性氣球膜（模擬橫膈） -->
              <path d="M 166 218 Q 260 ${membraneCurveY} 354 218" fill="rgba(242,140,56,0.35)" stroke="#f28c38" stroke-width="5" />
              <circle cx="260" cy="${(218 + membraneCurveY) / 2}" r="9" fill="#ffd84a" />
              <text x="260" y="276" text-anchor="middle" fill="#ffbc7d" font-size="12" font-weight="900">
                模擬橫膈：${isInhale ? "往下拉（下降）" : isExhale ? "往上推（上升）" : "居中平衡"}
              </text>

              <!-- 右側標註 -->
              <text x="435" y="128" text-anchor="middle" fill="#b7d3e3" font-size="11">寶特瓶 ＝ 胸腔</text>
              <text x="435" y="152" text-anchor="middle" fill="#ffb8bf" font-size="11">瓶內氣球 ＝ 肺臟</text>
              <text x="435" y="176" text-anchor="middle" fill="#ffbc7d" font-size="11">底膜 ＝ 橫膈</text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>講義 P.181 實驗紀錄表</span><span>拉下 vs. 推上</span></div>
            <div class="legend-row">
              <span>${state.testedInhale ? "✔" : "○"} 橫膈下降 → 肺臟變大、空氣吸入</span>
              <span>${state.testedExhale ? "✔" : "○"} 橫膈上升 → 肺臟變小、空氣吐出</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">活動 1 · 親手拉動／上推底部橫膈膜！</div>
              <h3>感受橫膈如何靠「胸腔壓力」驅動肺臟</h3>
              <div class="slider-group">
                <div class="slider-label">
                  <span>橫膈位置（推上呼氣 ← → 拉下吸氣）</span>
                  <span style="color:#d97121;">${d >= 70 ? "下降（吸氣）" : d <= 30 ? "上升（呼氣）" : "中間"}</span>
                </div>
                <input type="range" id="slDia" min="0" max="100" value="${d}" />
              </div>
              <div class="tool-btn-grid" style="margin-top:8px;">
                <button type="button" class="tool-btn teal-action" id="btnPullDia">⬇ 往下拉（模擬吸氣）</button>
                <button type="button" class="tool-btn orange-action" id="btnPushDia">⬆ 往上推（模擬呼氣）</button>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnGoPig" style="width:100%;margin-top:12px;" ${state.testedInhale && state.testedExhale ? "" : "disabled"}>
                ${state.testedInhale && state.testedExhale ? "前往活動 2：豬肺注射筒與浮水觀察 →" : "請先分別操作一次「往下拉」與「往上推」"}
              </button>
            </div>
          `;
        } else if (state.step === 1) {
          const isPull = state.syringe === "pull";
          const isPush = state.syringe === "push";
          const lungR = isPull ? 30 : isPush ? 16 : 22;
          const pistonX = isPull ? 210 : isPush ? 142 : 176;

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">活動 2 · 豬肺注射筒拉壓 × 浮水測試（講義 P.181）</span>
              <span class="bench-premise">對照組：豬肺組織 vs. 豬里肌肉</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg">
              <!-- 左側：50~100mL 注射筒按住開口拉壓豬肺 -->
              <rect x="24" y="28" width="234" height="244" rx="12" fill="rgba(10,22,30,0.55)" stroke="#3b5e73" stroke-width="1.5" />
              <text x="141" y="52" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">拇指按住針筒口：拉壓豬肺</text>
              <!-- 針筒與拇指 -->
              <rect x="44" y="138" width="14" height="18" rx="4" fill="#ffe0c2" />
              <text x="50" y="128" text-anchor="middle" fill="#ffd84a" font-size="10">拇指封口</text>
              <rect x="58" y="116" width="166" height="62" rx="6" fill="rgba(218,238,248,0.18)" stroke="#c8dce8" stroke-width="2.5" />
              <!-- 筒內豬肺組織 -->
              <ellipse cx="102" cy="147" rx="${lungR}" ry="${Math.round(lungR * 0.78)}" fill="#e38690" stroke="#ffb8c0" stroke-width="2" />
              <!-- 活塞 -->
              <rect x="${pistonX}" y="119" width="12" height="56" fill="#2c3e4c" />
              <line x1="${pistonX + 12}" y1="147" x2="${pistonX + 36}" y2="147" stroke="#c8dce8" stroke-width="7" />
              <text x="141" y="218" text-anchor="middle" fill="${isPull ? "#7ee3bd" : isPush ? "#ffbc7d" : "#b7d3e3"}" font-size="12" font-weight="900">
                ${isPull ? "拉開針筒 → 筒內壓力小 → 豬肺變大！" : isPush ? "壓下針筒 → 筒內壓力大 → 豬肺變小！" : "點擊右側「拉」或「壓」活塞"}
              </text>

              <!-- 右側：燒杯浮水測試（豬肺浮起 vs 豬里肌肉沉底） -->
              <rect x="276" y="28" width="220" height="244" rx="12" fill="rgba(10,22,30,0.55)" stroke="#3b5e73" stroke-width="1.5" />
              <text x="386" y="52" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">自來水燒杯：豬肺 vs. 里肌肉</text>
              <rect x="314" y="124" width="144" height="106" rx="6" fill="rgba(116,206,245,0.28)" />
              <path d="M 310 92 L 310 228 Q 310 232 318 232 L 454 232 Q 462 232 462 228 L 462 92" fill="none" stroke="#c8dce8" stroke-width="3" />
              ${state.floatTested ? `
                <!-- 豬肺浮在水面 -->
                <ellipse cx="354" cy="130" rx="26" ry="15" fill="#e8949d" stroke="#fff" stroke-width="1.5" />
                <text x="354" y="106" text-anchor="middle" fill="#7ee3bd" font-size="11" font-weight="900">豬肺浮起！</text>
                <!-- 豬里肌肉沉在杯底 -->
                <ellipse cx="420" cy="214" rx="26" ry="13" fill="#a84444" stroke="#f09a9a" stroke-width="1.5" />
                <text x="420" y="194" text-anchor="middle" fill="#ffbc7d" font-size="11" font-weight="900">里肌肉沉底</text>
              ` : `
                <text x="386" y="182" text-anchor="middle" fill="#9bc0d6" font-size="11">點右側「放入水中比較」</text>
              `}
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>豬肺構造秘密</span><span>觸感鬆軟像海綿</span></div>
            <div class="legend-row"><span>豬肺由無數充滿空氣的「肺泡」組成、不含肌肉，所以會浮在水上且隨壓力脹縮！</span></div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">活動 2 · 注射筒拉壓 ＋ 浮水對照</div>
              <h3>依講義 P.181 步驟操作豬肺組織！</h3>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn ${isPull ? "teal-action" : ""}" id="btnSyrPull">⬅ 拉動注射筒</button>
                <button type="button" class="tool-btn ${isPush ? "orange-action" : ""}" id="btnSyrPush">➡ 壓下注射筒</button>
              </div>
              <button type="button" class="tool-btn ${state.floatTested ? "teal-action" : "orange-action"}" id="btnFloat" style="width:100%;" ${state.floatTested ? "disabled" : ""}>
                ${state.floatTested ? "✓ 已放入水中：豬肺浮起、豬里肌肉沉底！" : "💧 將豬肺與豬里肌肉同時放入水中比較"}
              </button>
              <button type="button" class="tool-btn teal-action" id="btnGoQ61b" style="width:100%;margin-top:10px;" ${state.testedPull && state.testedPush && state.floatTested ? "" : "disabled"}>
                前往步驟 3：呼吸運動原理核對 →
              </button>
            </div>
          `;
        } else {
          const ok = state.qDownLung === "bigger" && state.qDownAir === "inhale" && state.qLungMuscle === "no_muscle";
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">步驟 3 · 呼氣與吸氣對照總結（講義 P.183）</span>
              <span class="bench-premise">肋骨 ＋ 橫膈改變胸腔體積與壓力</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 230" xmlns="http://www.w3.org/2000/svg">
              <rect x="26" y="24" width="222" height="182" rx="14" fill="rgba(16,32,44,0.65)" stroke="#3cc6a3" stroke-width="2" />
              <text x="137" y="54" text-anchor="middle" fill="#7ee3bd" font-size="15" font-weight="900">吸氣（用力）</text>
              <text x="137" y="88" text-anchor="middle" fill="#fff" font-size="12">肋骨上升 · 橫膈下降</text>
              <text x="137" y="116" text-anchor="middle" fill="#fff" font-size="12">胸腔體積變大 → 壓力變小</text>
              <text x="137" y="152" text-anchor="middle" fill="#ffd84a" font-size="13" font-weight="900">外面空氣「壓」進肺臟</text>

              <rect x="272" y="24" width="222" height="182" rx="14" fill="rgba(16,32,44,0.65)" stroke="#f28c38" stroke-width="2" />
              <text x="383" y="54" text-anchor="middle" fill="#ffbc7d" font-size="15" font-weight="900">呼氣（放鬆）</text>
              <text x="383" y="88" text-anchor="middle" fill="#fff" font-size="12">肋骨下降 · 橫膈上升</text>
              <text x="383" y="116" text-anchor="middle" fill="#fff" font-size="12">胸腔體積縮小 → 壓力變大</text>
              <text x="383" y="152" text-anchor="middle" fill="#ffd84a" font-size="13" font-weight="900">把肺內空氣「壓」出去</text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>關鍵觀念（講義 P.183 問題 9）</span><span>肺臟無肌肉</span></div>
            <div class="legend-row"><span>肺臟不具有肌肉組織，無法主動收縮，必須靠胸腔體積與壓力改變帶動呼吸！</span></div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 3 · 講義 P.181 & P.183 結論核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>1. 橫膈「下降」時，肺臟體積會：
                  <select id="q61dl" style="margin-left:4px;padding:4px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option><option value="bigger" ${state.qDownLung === "bigger" ? "selected" : ""}>變大</option><option value="smaller" ${state.qDownLung === "smaller" ? "selected" : ""}>變小</option>
                  </select>
                </label>
                <label>2. 橫膈「下降」時，空氣的流向是：
                  <select id="q61da" style="margin-left:4px;padding:4px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option><option value="inhale" ${state.qDownAir === "inhale" ? "selected" : ""}>吸入</option><option value="exhale" ${state.qDownAir === "exhale" ? "selected" : ""}>吐出</option>
                  </select>
                </label>
                <label>3. 由豬肺觀察可知，肺臟本身能否主動舒張與收縮？
                  <select id="q61lm" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="no_muscle" ${state.qLungMuscle === "no_muscle" ? "selected" : ""}>不能，因肺臟不具肌肉組織，需靠胸腔壓力改變</option>
                    <option value="has_muscle" ${state.qLungMuscle === "has_muscle" ? "selected" : ""}>能，肺臟像心臟一樣由強壯肌肉組成</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck61b" style="width:100%;">核對結論答案</button>
              ${state.qChecked ? (ok
                ? `<div class="insight-pill success">★ 恭喜通關 6-1 動物的呼吸系統與運作！七上全冊六章科學屋探索圓滿完成！</div>`
                : `<div class="insight-pill warn">再看一下左邊吸氣／呼氣對照表：橫膈下降時胸腔變大、肺變大而吸氣喔！</div>`
              ) : ""}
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

        const slD = container.querySelector("#slDia");
        if (slD) {
          slD.addEventListener("input", () => {
            state.diaphragm = Number(slD.value);
            if (state.diaphragm >= 70) state.testedInhale = true;
            if (state.diaphragm <= 30) state.testedExhale = true;
            render();
          });
        }
        const bPD = container.querySelector("#btnPullDia");
        if (bPD) bPD.addEventListener("click", () => { state.diaphragm = 95; state.testedInhale = true; render(); });
        const bPuD = container.querySelector("#btnPushDia");
        if (bPuD) bPuD.addEventListener("click", () => { state.diaphragm = 10; state.testedExhale = true; render(); });
        const bGP = container.querySelector("#btnGoPig");
        if (bGP) bGP.addEventListener("click", () => { state.step = 1; render(); });

        const bSP = container.querySelector("#btnSyrPull");
        if (bSP) bSP.addEventListener("click", () => { state.syringe = "pull"; state.testedPull = true; render(); });
        const bSPu = container.querySelector("#btnSyrPush");
        if (bSPu) bSPu.addEventListener("click", () => { state.syringe = "push"; state.testedPush = true; render(); });
        const bFl = container.querySelector("#btnFloat");
        if (bFl) bFl.addEventListener("click", () => { state.floatTested = true; render(); });
        const bGQ = container.querySelector("#btnGoQ61b");
        if (bGQ) bGQ.addEventListener("click", () => { state.step = 2; render(); });

        const qdl = container.querySelector("#q61dl");
        const qda = container.querySelector("#q61da");
        const qlm = container.querySelector("#q61lm");
        if (qdl) qdl.addEventListener("change", () => { state.qDownLung = qdl.value; state.qChecked = false; });
        if (qda) qda.addEventListener("change", () => { state.qDownAir = qda.value; state.qChecked = false; });
        if (qlm) qlm.addEventListener("change", () => { state.qLungMuscle = qlm.value; state.qChecked = false; });

        const bChk = container.querySelector("#btnCheck61b");
        if (bChk) bChk.addEventListener("click", () => { state.qChecked = true; render(); });
      }

      render();
    },
  });
})(window);
