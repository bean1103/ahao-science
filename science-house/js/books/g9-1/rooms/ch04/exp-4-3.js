/**
 * exp-4-3.js｜4-3 探究實作：串聯與並聯的電壓（講義 P.127–129）
 * 實測 3 個伏特計在燈泡串並聯時的讀數（V1+V2=V總 vs V1=V2=V總），並挑戰 P.129 電池串聯 vs 並聯
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const MODES = [
    { id: "bulb_ser", name: "① 燈泡串聯（3V 電源）", v1: 1.5, v2: 1.5, vt: 3.0, tip: "燈泡串聯會「分壓」：V1 (1.5V) ＋ V2 (1.5V) ＝ V總 (3.0V)！" },
    { id: "bulb_par", name: "② 燈泡並聯（3V 電源）", v1: 3.0, v2: 3.0, vt: 3.0, tip: "燈泡並聯各支路電壓皆相同：V1 (3.0V) ＝ V2 (3.0V) ＝ V總 (3.0V)！" },
    { id: "bat_ser", name: "③ 挑戰：2 電池串聯", v1: 1.5, v2: 1.5, vt: 3.0, tip: "2 顆 1.5V 電池串聯（正接負），總電壓相加變成 3.0 V，燈泡變超亮！" },
    { id: "bat_par", name: "④ 挑戰：2 電池並聯", v1: 1.5, v2: 1.5, vt: 1.5, tip: "2 顆 1.5V 電池並聯（正接正、負接負），總電壓維持 1.5 V，燈泡亮度同單顆但使用時間更久！" },
  ];

  SH.registerExperiment({
    id: "g9-1-exp-4-3",
    code: "CH4 · 4-3",
    title: "探究實作｜串聯與並聯的電壓（伏特計＋電池挑戰）",
    subtitle: "對應講義 P.127–129｜實測燈泡串並聯與電池串並聯的電壓分配規律",

    mount(container, api) {
      const steps = ["1. 燈泡與電池串並聯實測", "2. 講義電壓規律核對"];
      const state = {
        step: 0,
        modeId: "bulb_ser",
        tested: { bulb_ser: true },
        qBulbSer: "", // sum
        qBulbPar: "", // eq
        qBatPar: "",  // 1.5v
        checked: false,
      };

      function checkDone() {
        const expOk = Object.keys(state.tested).length >= 4;
        const qOk = state.qBulbSer === "sum" && state.qBulbPar === "eq" && state.qBatPar === "1.5v";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const m = MODES.find((x) => x.id === state.modeId) || MODES[0];
        const testedCount = Object.keys(state.tested).length;
        const qOk = state.qBulbSer === "sum" && state.qBulbPar === "eq" && state.qBatPar === "1.5v";

        const voltBox = (cx, cy, label, v) => `
          <rect x="${cx - 38}" y="${cy - 18}" width="76" height="36" rx="8" fill="#102533" stroke="#f28c38" stroke-width="2" />
          <text x="${cx}" y="${cy - 3}" text-anchor="middle" fill="#ffd84a" font-size="9" font-weight="800">${label}</text>
          <text x="${cx}" y="${cy + 12}" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">${v.toFixed(1)} V</text>
        `;

        let diagram = "";
        if (m.id === "bulb_ser") {
          diagram = `
            <rect x="76" y="76" width="368" height="148" rx="12" fill="none" stroke="#3cc6a3" stroke-width="4" />
            <circle cx="176" cy="76" r="18" fill="#ffd84a" stroke="#fff" stroke-width="2" /><text x="176" y="80" text-anchor="middle" fill="#3a2308" font-size="11" font-weight="900">L1</text>
            <circle cx="344" cy="76" r="18" fill="#ffd84a" stroke="#fff" stroke-width="2" /><text x="344" y="80" text-anchor="middle" fill="#3a2308" font-size="11" font-weight="900">L2</text>
            <rect x="206" y="206" width="108" height="34" rx="7" fill="#2c4a5c" stroke="#ffd84a" stroke-width="2" /><text x="260" y="227" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">🔋 3.0 V 電源</text>
            ${voltBox(176, 30, "V1 (並聯L1)", m.v1)}
            ${voltBox(344, 30, "V2 (並聯L2)", m.v2)}
            ${voltBox(260, 152, "V總 (電源)", m.vt)}
          `;
        } else if (m.id === "bulb_par") {
          diagram = `
            <rect x="76" y="64" width="368" height="162" rx="12" fill="none" stroke="#3cc6a3" stroke-width="4" />
            <line x1="76" y1="142" x2="444" y2="142" stroke="#3cc6a3" stroke-width="4" />
            <circle cx="212" cy="64" r="18" fill="#ffe46b" stroke="#fff" stroke-width="2.5" /><text x="212" y="68" text-anchor="middle" fill="#3a2308" font-size="11" font-weight="900">L1</text>
            <circle cx="212" cy="142" r="18" fill="#ffe46b" stroke="#fff" stroke-width="2.5" /><text x="212" y="146" text-anchor="middle" fill="#3a2308" font-size="11" font-weight="900">L2</text>
            <rect x="206" y="208" width="108" height="34" rx="7" fill="#2c4a5c" stroke="#ffd84a" stroke-width="2" /><text x="260" y="229" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">🔋 3.0 V 電源</text>
            ${voltBox(340, 64, "V1 (並聯L1)", m.v1)}
            ${voltBox(340, 142, "V2 (並聯L2)", m.v2)}
            ${voltBox(118, 224, "V總", m.vt)}
          `;
        } else if (m.id === "bat_ser") {
          diagram = `
            <rect x="86" y="64" width="348" height="156" rx="12" fill="none" stroke="#ffd84a" stroke-width="4" />
            <circle cx="260" cy="64" r="24" fill="#ffe66d" stroke="#fff" stroke-width="3" /><text x="260" y="68" text-anchor="middle" fill="#3a2308" font-size="11" font-weight="900">超亮！</text>
            <rect x="148" y="202" width="96" height="34" rx="6" fill="#2c4a5c" stroke="#3cc6a3" stroke-width="2" /><text x="196" y="223" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">🔋 1.5V (＋−)</text>
            <rect x="276" y="202" width="96" height="34" rx="6" fill="#2c4a5c" stroke="#3cc6a3" stroke-width="2" /><text x="324" y="223" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">🔋 1.5V (＋−)</text>
            ${voltBox(260, 146, "V總 (電池串聯)", m.vt)}
          `;
        } else {
          diagram = `
            <rect x="86" y="54" width="348" height="170" rx="12" fill="none" stroke="#9ec5db" stroke-width="4" />
            <line x1="142" y1="162" x2="378" y2="162" stroke="#9ec5db" stroke-width="4" />
            <line x1="142" y1="162" x2="142" y2="224" stroke="#9ec5db" stroke-width="4" />
            <line x1="378" y1="162" x2="378" y2="224" stroke="#9ec5db" stroke-width="4" />
            <circle cx="260" cy="54" r="20" fill="#d9b44a" stroke="#fff" stroke-width="2" /><text x="260" y="58" text-anchor="middle" fill="#3a2308" font-size="10" font-weight="900">微亮</text>
            <rect x="206" y="146" width="108" height="30" rx="6" fill="#2c4a5c" stroke="#3cc6a3" stroke-width="2" /><text x="260" y="165" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">🔋 1.5V (上)</text>
            <rect x="206" y="208" width="108" height="30" rx="6" fill="#2c4a5c" stroke="#3cc6a3" stroke-width="2" /><text x="260" y="227" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">🔋 1.5V (下)</text>
            ${voltBox(260, 108, "V總 (電池並聯)", m.vt)}
          `;
        }

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 切換 4 組伏特計實測（含 P.129 電池挑戰）</div>
              <h3>${m.name}</h3>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                ${MODES.map((item) => `
                  <button type="button" class="tool-btn ${state.modeId === item.id ? "active" : ""}" data-mid="${item.id}" style="font-size:11.5px;padding:7px 6px;">
                    ${state.tested[item.id] ? "✓ " : ""}${item.name.slice(2)}
                  </button>
                `).join("")}
              </div>
              <div class="insight-pill success">${m.tip}</div>
              <button type="button" class="tool-btn teal-action" id="btnNext43" style="width:100%;margin-top:10px;" ${testedCount >= 4 ? "" : "disabled"}>
                ${testedCount >= 4 ? "前往電壓規律核對 →" : `請實測完 4 種接法（目前 ${testedCount}/4）`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.128–129 電壓結論核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 兩燈泡「串聯」時，V1、V2 與總電壓 V總 的關係為？
                  <select id="q43a" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="sum" ${state.qBulbSer === "sum" ? "selected" : ""}>V1 ＋ V2 ＝ V總（分壓相加）</option>
                    <option value="eq" ${state.qBulbSer === "eq" ? "selected" : ""}>V1 ＝ V2 ＝ V總</option>
                  </select>
                </label>
                <label>(2) 兩燈泡「並聯」時，各支路電壓與電源總電壓關係為？
                  <select id="q43b" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="sum" ${state.qBulbPar === "sum" ? "selected" : ""}>V1 ＋ V2 ＝ V總</option>
                    <option value="eq" ${state.qBulbPar === "eq" ? "selected" : ""}>V1 ＝ V2 ＝ V總（處處相等）</option>
                  </select>
                </label>
                <label>(3) 將兩顆 1.5V 乾電池「並聯」使用時，電源總電壓為多少？
                  <select id="q43c" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="3.0v" ${state.qBatPar === "3.0v" ? "selected" : ""}>3.0 V</option>
                    <option value="1.5v" ${state.qBatPar === "1.5v" ? "selected" : ""}>維持 1.5 V（但可供電更持久）</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck43" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 4-3 串並聯電壓！伏特計記得要跟待測元件「並聯」喔！</div>`
                : `<div class="insight-pill warn">對照口訣：串聯「流同壓加」、並聯「壓同流加」；電池並聯電壓不變！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">伏特計實測工作台</span>
                  <span class="bench-premise">V總 = ${m.vt.toFixed(1)} V</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 272" xmlns="http://www.w3.org/2000/svg">
                  ${diagram}
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-mid]").forEach((b) => {
          b.addEventListener("click", () => { state.modeId = b.dataset.mid; state.tested[state.modeId] = true; render(); });
        });
        const bn = container.querySelector("#btnNext43");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const bindSel = (id, key) => { const el = container.querySelector(id); if (el) el.addEventListener("change", () => { state[key] = el.value; state.checked = false; }); };
        bindSel("#q43a", "qBulbSer");
        bindSel("#q43b", "qBulbPar");
        bindSel("#q43c", "qBatPar");
        const bc = container.querySelector("#btnCheck43");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
