/**
 * exp-4-3-b.js｜4-3 探究活動：血液如何流動？（小魚尾鰭血流觀察，講義 P.110）
 * 學生親手操作：切換流速慢動作觀察小動脈→微血管→小靜脈、標示三種血管、並結合複式顯微鏡反像推斷小魚頭部方向
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-4-3-b",
    code: "CH4 · 4-3(二)",
    title: "探究活動｜血液如何流動？（小魚尾鰭顯微觀察）",
    subtitle: "對應講義 P.110｜觀察不同粗細血管流速與流向，分辨小動脈、微血管、小靜脈與小魚頭部方向",

    mount(container, api) {
      const steps = ["1. 辨識小動脈／微血管／小靜脈", "2. 推斷小魚頭部擺放位置"];
      const state = {
        step: 0,
        slowMo: false,
        pickTop: "",   // artery (流出分支)
        pickMid: "",   // capillary (紅血球單列通過)
        pickBot: "",   // vein (匯聚流入)
        s1Checked: false,
        // 步驟 2：視野中上方小動脈流向「右」-> 複式顯微鏡上下左右相反 -> 實際小魚心臟（頭部）在「右」側！（對應講義 P.110 圖）
        headPos: "", // right (心臟在右側、尾鰭在左側)
        s2Checked: false,
      };

      function checkDone() {
        const ok1 = state.pickTop === "artery" && state.pickMid === "capillary" && state.pickBot === "vein";
        const ok2 = state.headPos === "right";
        if (ok1 && ok2) {
          api.markComplete();
        }
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          state.step = idx;
          render();
        });

        let rightHtml = "";
        if (state.step === 0) {
          const ok1 = state.pickTop === "artery" && state.pickMid === "capillary" && state.pickBot === "vein";
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 依據血流方向判斷三種血管（講義 P.110）</div>
              <h3>觀察視野中甲、乙、丙三條血管的箭頭與紅血球！</h3>
              <button type="button" class="tool-btn ${state.slowMo ? "orange-action" : ""}" id="btnSlow" style="width:100%;margin-bottom:10px;">
                ${state.slowMo ? "🐢 目前：慢動作放大（清楚看紅血球單排通過微血管）" : "🔍 切換慢動作看紅血球排隊方向"}
              </button>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>血管甲（血流由粗管「分支流出」到細管）：
                  <select id="selTop" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="artery" ${state.pickTop === "artery" ? "selected" : ""}>小動脈（流速最快）</option>
                    <option value="capillary" ${state.pickTop === "capillary" ? "selected" : ""}>微血管（流速最慢）</option>
                    <option value="vein" ${state.pickTop === "vein" ? "selected" : ""}>小靜脈（流速中等）</option>
                  </select>
                </label>
                <label>血管乙（最細、紅血球只能一顆一顆單列通過）：
                  <select id="selMid" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="artery" ${state.pickMid === "artery" ? "selected" : ""}>小動脈</option>
                    <option value="capillary" ${state.pickMid === "capillary" ? "selected" : ""}>微血管（物質交換場所）</option>
                    <option value="vein" ${state.pickMid === "vein" ? "selected" : ""}>小靜脈</option>
                  </select>
                </label>
                <label>血管丙（各細管血流「匯聚流入」回主幹）：
                  <select id="selBot" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="artery" ${state.pickBot === "artery" ? "selected" : ""}>小動脈</option>
                    <option value="capillary" ${state.pickBot === "capillary" ? "selected" : ""}>微血管</option>
                    <option value="vein" ${state.pickBot === "vein" ? "selected" : ""}>小靜脈（流回心臟）</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnChk43b1" style="width:100%;">核對血管標示</button>
              ${state.s1Checked ? (ok1
                ? `<div class="insight-pill success">完全正確！口訣：分支流出是「小動脈」、單列最細是「微血管」、匯聚流回是「小靜脈」！</div>
                   <button type="button" class="tool-btn orange-action" id="btnGoHead" style="width:100%;margin-top:8px;">進入步驟 2：反推小魚頭部擺放位置 →</button>`
                : `<div class="insight-pill warn">盯著左圖箭頭方向：血液永遠是 小動脈 → 微血管 → 小靜脈 喔！</div>`
              ) : ""}
            </div>
          `;
        } else {
          const ok2 = state.headPos === "right";
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 結合複式顯微鏡反像推論（講義 P.110 第 3 題）</div>
              <h3>視野中小動脈由「左往右」流，小魚的頭（心臟）實際在培養皿哪一邊？</h3>
              <p class="panel-desc">提示：① 動脈血是「離開心臟」往尾鰭流 → 視野中看似心臟在左邊；② <strong>複式顯微鏡上下左右相反</strong>！</p>
              <div class="choice-list" style="margin-bottom:10px;">
                <button type="button" class="choice-btn ${state.headPos === "left" ? "selected" : ""}" data-hp="left">🐟 小魚頭部（心臟）在左側、尾鰭在右側</button>
                <button type="button" class="choice-btn ${state.headPos === "right" ? "selected" : ""}" data-hp="right">🐟 小魚頭部（心臟）在右側、尾鰭在左側</button>
                <button type="button" class="choice-btn ${state.headPos === "top" ? "selected" : ""}" data-hp="top">🐟 小魚頭部（心臟）在正上方</button>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnChk43b2" style="width:100%;">核對小魚擺放方向</button>
              ${state.s2Checked ? (ok2
                ? `<div class="insight-pill success">${api.isComplete() ? "★ 恭喜通關 4-3 血液如何流動！第 4 章四座實驗台全部搞定！" : "答對了！複式顯微鏡左右相反，視野動脈向右流代表實物動脈向左流，所以心臟在右側！（記得確認步驟 1 完成即點亮星星）"}</div>`
                : `<div class="insight-pill warn">小心陷阱！複式顯微鏡影像「左右相反」，視野中從左邊流出，實物其實是從右邊（心臟）流向左邊（尾鰭）喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">複式顯微鏡視野 · 小魚尾鰭血管</span>
                  <span class="bench-premise">血流順序：小動脈 → 微血管 → 小靜脈</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg">
                  <defs><clipPath id="clipFish"><circle cx="260" cy="150" r="122" /></clipPath></defs>
                  <circle cx="260" cy="150" r="127" fill="#0d1b24" stroke="#3cc6a3" stroke-width="3" />
                  <circle cx="260" cy="150" r="122" fill="#f7eedf" />

                  <g clip-path="url(#clipFish)">
                    <!-- 血管甲（上方主幹：小動脈，血流左→右並向下分支） -->
                    <path d="M 120 96 L 400 96" stroke="#d94848" stroke-width="20" />
                    <text x="195" y="100" fill="#fff" font-size="12" font-weight="900">甲 ➔ ➔ ➔</text>

                    <!-- 血管乙（中間細支：微血管，向下流動，紅血球單顆排隊） -->
                    <path d="M 200 104 L 200 202 M 260 104 L 260 202 M 320 104 L 320 202" stroke="#f09c9c" stroke-width="9" />
                    ${[200, 260, 320].map((mx) => `
                      <circle cx="${mx}" cy="${state.slowMo ? 132 : 126}" r="3.8" fill="#c92a2a" />
                      <circle cx="${mx}" cy="${state.slowMo ? 154 : 152}" r="3.8" fill="#c92a2a" />
                      <circle cx="${mx}" cy="${state.slowMo ? 176 : 180}" r="3.8" fill="#c92a2a" />
                    `).join("")}
                    <text x="272" y="156" fill="#7a1b1b" font-size="12" font-weight="900">乙 ↓</text>

                    <!-- 血管丙（下方主幹：小靜脈，匯集右→左流回心臟） -->
                    <path d="M 120 206 L 400 206" stroke="#4c78b8" stroke-width="20" />
                    <text x="235" y="210" fill="#fff" font-size="12" font-weight="900">⬅ ⬅ ⬅ 丙</text>
                  </g>

                  <text x="260" y="294" text-anchor="middle" fill="#a8cadc" font-size="11" font-weight="700">複式顯微鏡視野（注意：與實際方向上下左右相反！）</text>
                </svg>
              </div>

              <div class="data-subcard">
                <div class="subcard-title"><span>三種血管流速比較</span><span>講義 P.109–110</span></div>
                <div class="legend-row">
                  <span><i class="dot orange"></i>小動脈：流速最快（由粗分支到細）</span>
                  <span><i class="dot teal"></i>微血管：流速最慢（紅血球單列通過）</span>
                </div>
              </div>
            </div>

            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        const bSlow = container.querySelector("#btnSlow");
        if (bSlow) bSlow.addEventListener("click", () => { state.slowMo = !state.slowMo; render(); });
        const st = container.querySelector("#selTop");
        const sm = container.querySelector("#selMid");
        const sb = container.querySelector("#selBot");
        if (st) st.addEventListener("change", () => { state.pickTop = st.value; state.s1Checked = false; });
        if (sm) sm.addEventListener("change", () => { state.pickMid = sm.value; state.s1Checked = false; });
        if (sb) sb.addEventListener("change", () => { state.pickBot = sb.value; state.s1Checked = false; });

        const b1 = container.querySelector("#btnChk43b1");
        if (b1) b1.addEventListener("click", () => { state.s1Checked = true; render(); });
        const bGH = container.querySelector("#btnGoHead");
        if (bGH) bGH.addEventListener("click", () => { state.step = 1; render(); });

        container.querySelectorAll("[data-hp]").forEach((btn) => {
          btn.addEventListener("click", () => { state.headPos = btn.getAttribute("data-hp"); state.s2Checked = false; render(); });
        });
        const b2 = container.querySelector("#btnChk43b2");
        if (b2) b2.addEventListener("click", () => { state.s2Checked = true; render(); });
      }

      render();
    },
  });
})(window);
