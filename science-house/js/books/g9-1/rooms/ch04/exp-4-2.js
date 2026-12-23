/**
 * exp-4-2.js｜4-2 探究實作：串聯與並聯的電流（講義 P.121–122）
 * 2 顆 1.5V 電池＋2 燈泡＋3 個安培計，實測串聯 (I1=I2=I總) 與並聯 (I1+I2=I總) 及拔掉一顆燈泡的變化
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g9-1-exp-4-2",
    code: "CH4 · 4-2",
    title: "探究實作｜串聯與並聯的電流（安培計實測）",
    subtitle: "對應講義 P.121–122｜切換串並聯電路並測試旋下 L1 燈泡，歸納串並聯電流規律",

    mount(container, api) {
      const steps = ["1. 實測串並聯電流與拔燈泡", "2. 講義電流規律核對"];
      const state = {
        step: 0,
        circuit: "series", // series | parallel
        l1Removed: false,
        tested: { "series-0": true },
        qSeries: "",   // eq
        qParallel: "", // sum
        qRemove: "",   // para_on
        checked: false,
      };

      function getReadings() {
        if (state.circuit === "series") {
          if (state.l1Removed) return { i1: 0, i2: 0, it: 0, l1On: false, l2On: false };
          return { i1: 0.15, i2: 0.15, it: 0.15, l1On: true, l2On: true };
        }
        if (state.l1Removed) return { i1: 0, i2: 0.30, it: 0.30, l1On: false, l2On: true };
        return { i1: 0.30, i2: 0.30, it: 0.60, l1On: true, l2On: true };
      }

      function checkDone() {
        const expOk = state.tested["series-0"] && state.tested["series-1"] && state.tested["parallel-0"] && state.tested["parallel-1"];
        const qOk = state.qSeries === "eq" && state.qParallel === "sum" && state.qRemove === "para_on";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const rd = getReadings();
        const testedCount = Object.keys(state.tested).length;
        const qOk = state.qSeries === "eq" && state.qParallel === "sum" && state.qRemove === "para_on";

        const bulb = (cx, cy, label, on, removed) => `
          <circle cx="${cx}" cy="${cy}" r="18" fill="${removed ? "rgba(255,255,255,0.06)" : on ? "#ffd84a" : "#3a4d5c"}" stroke="${removed ? "#f08a8a" : "#fff"}" stroke-width="2" stroke-dasharray="${removed ? "4 3" : "none"}" />
          <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="${on ? "#4a2c08" : "#dcebf5"}" font-size="11" font-weight="900">${removed ? "拔除" : label}</text>
        `;
        const ammeter = (cx, cy, name, val) => `
          <rect x="${cx - 34}" y="${cy - 18}" width="68" height="36" rx="8" fill="#102533" stroke="#3cc6a3" stroke-width="2" />
          <text x="${cx}" y="${cy - 3}" text-anchor="middle" fill="#7ee3bd" font-size="9" font-weight="800">${name}</text>
          <text x="${cx}" y="${cy + 12}" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">${val.toFixed(2)} A</text>
        `;

        const circuitSvg = state.circuit === "series"
          ? `
            <rect x="64" y="64" width="392" height="176" rx="14" fill="none" stroke="${rd.it > 0 ? "#f28c38" : "#6c8596"}" stroke-width="4" />
            <!-- 電源 3V -->
            <rect x="210" y="222" width="100" height="34" rx="7" fill="#2c4a5c" stroke="#ffd84a" stroke-width="2" />
            <text x="260" y="243" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">🔋 3.0 V 串聯電源</text>
            ${bulb(160, 64, "L1", rd.l1On, state.l1Removed)}
            ${bulb(360, 64, "L2", rd.l2On, false)}
            ${ammeter(64, 152, "A1 (L1側)", rd.i1)}
            ${ammeter(456, 152, "A2 (L2側)", rd.i2)}
            ${ammeter(260, 148, "A總 (總電流)", rd.it)}
          `
          : `
            <!-- 外圈 (L1支路) -->
            <rect x="64" y="54" width="392" height="186" rx="14" fill="none" stroke="${rd.l1On ? "#f28c38" : "#6c8596"}" stroke-width="4" />
            <!-- 中橫線 (L2支路) -->
            <line x1="64" y1="142" x2="456" y2="142" stroke="${rd.l2On ? "#f28c38" : "#6c8596"}" stroke-width="4" />
            <rect x="210" y="222" width="100" height="34" rx="7" fill="#2c4a5c" stroke="#ffd84a" stroke-width="2" />
            <text x="260" y="243" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">🔋 3.0 V 電源</text>
            ${bulb(185, 54, "L1", rd.l1On, state.l1Removed)}
            ${ammeter(340, 54, "A1 (支路1)", rd.i1)}
            ${bulb(185, 142, "L2", rd.l2On, false)}
            ${ammeter(340, 142, "A2 (支路2)", rd.i2)}
            ${ammeter(112, 239, "A總 (總電流)", rd.it)}
          `;

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 切換串並聯並測試旋下燈泡 L1（完成 4 種組合）</div>
              <h3>觀察 A1、A2、A總 讀數與 L2 燈泡明暗！</h3>
              <div class="tool-btn-grid" style="margin-bottom:8px;">
                <button type="button" class="tool-btn ${state.circuit === "series" ? "active" : ""}" id="btnSeries42">🔗 串聯電路</button>
                <button type="button" class="tool-btn ${state.circuit === "parallel" ? "active" : ""}" id="btnPara42">🔀 並聯電路</button>
              </div>
              <button type="button" class="tool-btn ${state.l1Removed ? "orange-action" : ""}" id="btnToggleL1" style="width:100%;margin-bottom:10px;">
                ${state.l1Removed ? "💡 裝回燈泡 L1" : "🔧 旋下燈泡 L1（測試斷路）"}
              </button>
              <div class="insight-pill ${state.l1Removed && state.circuit === "series" ? "warn" : "success"}">
                ${state.circuit === "series"
                  ? state.l1Removed
                    ? "⚠️ 串聯拔掉 L1：整條迴路斷裂，L2 也跟著熄滅，所有安培計讀數瞬間歸零（0 A）！"
                    : "✔ 串聯電流處處相等：I1 (0.15 A) ＝ I2 (0.15 A) ＝ I總 (0.15 A)！"
                  : state.l1Removed
                    ? "✔ 並聯拔掉 L1：L1 支路變 0 A，但 L2 支路不受影響依然維持 0.30 A 正常發亮！總電流變為 0.30 A。"
                    : "✔ 並聯總電流等於各支路總和：I總 (0.60 A) ＝ I1 (0.30 A) ＋ I2 (0.30 A)！"}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnNext42" style="width:100%;margin-top:10px;" ${testedCount >= 4 ? "" : "disabled"}>
                ${testedCount >= 4 ? "前往電流規律核對 →" : `請測完串/並聯「裝上」與「拔除 L1」全部 4 組合 (${testedCount}/4)`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.122 串並聯電流規律核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 兩燈泡「串聯」時，I1、I2 與總電流 I總 的關係為？
                  <select id="q42a" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="eq" ${state.qSeries === "eq" ? "selected" : ""}>I1 ＝ I2 ＝ I總（處處相等）</option>
                    <option value="sum" ${state.qSeries === "sum" ? "selected" : ""}>I1 ＋ I2 ＝ I總</option>
                  </select>
                </label>
                <label>(2) 兩燈泡「並聯」時，支路電流與總電流的關係為？
                  <select id="q42b" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="eq" ${state.qParallel === "eq" ? "selected" : ""}>I1 ＝ I2 ＝ I總</option>
                    <option value="sum" ${state.qParallel === "sum" ? "selected" : ""}>I1 ＋ I2 ＝ I總（分流相加）</option>
                  </select>
                </label>
                <label>(3) 家庭插座電器多採用哪種接法，才能在拔掉一台電器時其他電器照常運作？
                  <select id="q42c" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="ser_on" ${state.qRemove === "ser_on" ? "selected" : ""}>串聯</option>
                    <option value="para_on" ${state.qRemove === "para_on" ? "selected" : ""}>並聯（支路互不干擾）</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck42" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 4-2 串並聯電流！記得安培計本身要與待測元件「串聯」喔！</div>`
                : `<div class="insight-pill warn">再核對剛剛測的數字：串聯 0.15=0.15=0.15；並聯 0.30+0.30=0.60！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">安培計電路實測台（${state.circuit === "series" ? "串聯" : "並聯"}）</span>
                  <span class="bench-premise">I總 = ${rd.it.toFixed(2)} A</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 278" xmlns="http://www.w3.org/2000/svg">
                  ${circuitSvg}
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        const bindClick = (id, fn) => { const el = container.querySelector(id); if (el) el.addEventListener("click", fn); };
        bindClick("#btnSeries42", () => { state.circuit = "series"; state.tested[`${state.circuit}-${state.l1Removed ? 1 : 0}`] = true; render(); });
        bindClick("#btnPara42", () => { state.circuit = "parallel"; state.tested[`${state.circuit}-${state.l1Removed ? 1 : 0}`] = true; render(); });
        bindClick("#btnToggleL1", () => { state.l1Removed = !state.l1Removed; state.tested[`${state.circuit}-${state.l1Removed ? 1 : 0}`] = true; render(); });
        bindClick("#btnNext42", () => { state.step = 1; render(); });
        const bindSel = (id, key) => { const el = container.querySelector(id); if (el) el.addEventListener("change", () => { state[key] = el.value; state.checked = false; }); };
        bindSel("#q42a", "qSeries");
        bindSel("#q42b", "qParallel");
        bindSel("#q42c", "qRemove");
        bindClick("#btnCheck42", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
