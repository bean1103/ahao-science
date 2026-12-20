/**
 * exp-4-4.js｜4-4 探究實作：歐姆定律（講義 P.132–134）
 * 0～3 顆 1.5V 電池串聯＋毫安培計＋伏特計，實測鉛筆芯（歐姆式導體，過原點斜直線）vs. LED（非歐姆式導體，長腳接正極）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const DATA = {
    pencil: {
      name: "鉛筆芯（碳棒）",
      pts: [
        { n: 0, v: 0, ma: 0 },
        { n: 1, v: 1.5, ma: 30 },
        { n: 2, v: 3.0, ma: 60 },
        { n: 3, v: 4.5, ma: 90 },
      ],
      tip: "鉛筆芯（碳棒）每增加 1.5V，電流穩定增加 30 mA（V/I = 50 Ω 固定），I-V 圖是過原點的斜直線 → 歐姆式導體！",
    },
    led: {
      name: "LED 燈泡（長腳正極）",
      pts: [
        { n: 0, v: 0, ma: 0 },
        { n: 1, v: 1.5, ma: 0 },
        { n: 2, v: 3.0, ma: 45 },
        { n: 3, v: 4.5, ma: 125 },
      ],
      tip: "LED 在 1.5V 尚未達啟動電壓（0 mA），3.0V 以上電流才急劇上升，I-V 圖不是斜直線 → 非歐姆式導體！（且反接完全不亮）",
    },
  };

  SH.registerExperiment({
    id: "g9-1-exp-4-4",
    code: "CH4 · 4-4",
    title: "探究實作｜歐姆定律（鉛筆芯 vs. LED 的 I-V 圖）",
    subtitle: "對應講義 P.132–134｜逐顆串聯 0～3 顆 1.5V 電池，實測繪製鉛筆芯與 LED 的電流-電壓關係圖",

    mount(container, api) {
      const steps = ["1. 實測鉛筆芯與 LED 繪圖", "2. 歐姆定律判讀核對"];
      const state = {
        step: 0,
        part: "pencil", // pencil | led
        batCount: 0,    // 0..3
        ledReversed: false,
        logged: { pencil: { 0: true }, led: {} },
        qOhm: "",    // pencil
        qLedLeg: "", // long_pos
        checked: false,
      };

      function pencilDone() { return Object.keys(state.logged.pencil).length >= 4; }
      function ledDone() { return Object.keys(state.logged.led).length >= 4; }

      function checkDone() {
        const qOk = state.qOhm === "pencil" && state.qLedLeg === "long_pos";
        if (state.checked && pencilDone() && ledDone() && qOk) api.markComplete();
      }

      function mapV(v) { return 78 + (v / 4.5) * 380; }
      function mapI(ma) { return 230 - (ma / 140) * 175; }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const info = DATA[state.part];
        const curPt = info.pts[state.batCount];
        const curMa = state.part === "led" && state.ledReversed ? 0 : curPt.ma;
        const pReady = pencilDone();
        const lReady = ledDone();
        const qOk = state.qOhm === "pencil" && state.qLedLeg === "long_pos";

        const buildLoggedLine = (key) => {
          const arr = DATA[key].pts.filter((p) => state.logged[key][p.n]);
          return arr.map((p) => `${mapV(p.v).toFixed(1)},${mapI(p.ma).toFixed(1)}`).join(" ");
        };

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 分別測完鉛筆芯與 LED 的 0～3 顆電池讀數</div>
              <h3>目前待測元件：${info.name}</h3>
              <div class="tool-btn-grid" style="margin-bottom:8px;">
                <button type="button" class="tool-btn ${state.part === "pencil" ? "active" : ""}" id="btnPartPencil">${pReady ? "★ " : ""}✏️ 鉛筆芯 (${Object.keys(state.logged.pencil).length}/4)</button>
                <button type="button" class="tool-btn ${state.part === "led" ? "active" : ""}" id="btnPartLed">${lReady ? "★ " : ""}💡 LED 燈 (${Object.keys(state.logged.led).length}/4)</button>
              </div>
              <div style="font-size:12px;font-weight:800;margin-bottom:5px;">串聯 1.5V 電池數量（點擊即記錄數據點）：</div>
              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:8px;">
                ${[0, 1, 2, 3].map((n) => `
                  <button type="button" class="tool-btn ${state.batCount === n ? "active" : ""}" data-bat="${n}" style="padding:7px 4px;font-size:12px;">
                    ${state.logged[state.part][n] ? "✓" : ""}${n}顆<br><span style="font-size:10px;">${(n * 1.5).toFixed(1)}V</span>
                  </button>
                `).join("")}
              </div>
              ${state.part === "led" ? `
                <button type="button" class="tool-btn ${state.ledReversed ? "orange-action" : ""}" id="btnFlipLed" style="width:100%;margin-bottom:8px;">
                  ${state.ledReversed ? "⚠️ 目前接反（短腳接正極，不亮！）點此改回長腳接正極" : "🔄 測試 LED 接反（短腳接正極）"}
                </button>
              ` : ""}
              <div class="insight-pill ${state.part === "led" && state.ledReversed ? "warn" : ""}">
                ${state.part === "led" && state.ledReversed
                  ? "⚠️ LED 具有「單向導通」特性！短腳接正極會完全沒有電流（0 mA），必須「長腳接正極、短腳接負極」才會亮！"
                  : info.tip}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnNext44" style="width:100%;margin-top:8px;" ${pReady && lReady ? "" : "disabled"}>
                ${pReady && lReady ? "前往歐姆定律核對 →" : "請將鉛筆芯與 LED 的 0～3 顆電池數據都測完"}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.134 歐姆定律實驗結論</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 比較兩條 I-V 圖線，哪一個屬於「遵守歐姆定律（歐姆式導體）」？
                  <select id="q44a" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="pencil" ${state.qOhm === "pencil" ? "selected" : ""}>鉛筆芯（I-V 為過原點斜直線，V/I 電阻值固定為 50 Ω）</option>
                    <option value="led" ${state.qOhm === "led" ? "selected" : ""}>LED（I-V 為彎曲曲線）</option>
                  </select>
                </label>
                <label>(2) 使用 LED 進行電路實驗時，腳位正負極該如何正確連接？
                  <select id="q44b" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="long_pos" ${state.qLedLeg === "long_pos" ? "selected" : ""}>長腳接電池正極（＋）、短腳接電池負極（−）</option>
                    <option value="any" ${state.qLedLeg === "any" ? "selected" : ""}>正反隨便接都會發亮</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck44" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 4-4 歐姆定律！V = I × R，過原點斜直線代表電阻為定值！</div>`
                : `<div class="insight-pill warn">小提醒：鉛筆芯的 I-V 圖是過原點斜直線（歐姆式導體），LED 要長腳接正極才會亮喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">I-V 電流-電壓關係圖工作台</span>
                  <span class="bench-premise">V = ${curPt.v.toFixed(1)} V ｜ I = ${curMa} mA</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 285" xmlns="http://www.w3.org/2000/svg">
                  <!-- 座標軸 -->
                  ${[0, 30, 60, 90, 120].map((ma) => {
                    const y = mapI(ma);
                    return `<line x1="78" y1="${y}" x2="466" y2="${y}" stroke="rgba(255,255,255,0.12)" />
                            <text x="68" y="${y + 4}" text-anchor="end" fill="#b8d0de" font-size="10" font-weight="800">${ma}</text>`;
                  }).join("")}
                  ${[0, 1.5, 3.0, 4.5].map((v) => {
                    const x = mapV(v);
                    return `<line x1="${x}" y1="45" x2="${x}" y2="230" stroke="rgba(255,255,255,0.12)" />
                            <text x="${x}" y="248" text-anchor="middle" fill="#b8d0de" font-size="10" font-weight="800">${v.toFixed(1)}V</text>`;
                  }).join("")}
                  <line x1="78" y1="230" x2="468" y2="230" stroke="#dcebf5" stroke-width="2" />
                  <line x1="78" y1="45" x2="78" y2="230" stroke="#dcebf5" stroke-width="2" />
                  <text x="24" y="142" fill="#dcebf5" font-size="11" font-weight="800" transform="rotate(-90 24 142)" text-anchor="middle">電流 I (mA)</text>
                  <text x="272" y="272" text-anchor="middle" fill="#dcebf5" font-size="11" font-weight="800">電壓 V (伏特)</text>

                  <!-- 鉛筆芯曲線 (青) -->
                  <polyline points="${buildLoggedLine("pencil")}" fill="none" stroke="#3cc6a3" stroke-width="3.5" />
                  ${DATA.pencil.pts.filter((p) => state.logged.pencil[p.n]).map((p) => `<circle cx="${mapV(p.v)}" cy="${mapI(p.ma)}" r="5" fill="#3cc6a3" stroke="#fff" stroke-width="1.5" />`).join("")}

                  <!-- LED 曲線 (橘) -->
                  <polyline points="${buildLoggedLine("led")}" fill="none" stroke="#f28c38" stroke-width="3.5" />
                  ${DATA.led.pts.filter((p) => state.logged.led[p.n]).map((p) => `<circle cx="${mapV(p.v)}" cy="${mapI(p.ma)}" r="5" fill="#f28c38" stroke="#fff" stroke-width="1.5" />`).join("")}
                </svg>
              </div>
              <div class="data-subcard">
                <div class="subcard-title"><span>雙色曲線對照</span><span>斜直線＝歐姆式導體</span></div>
                <div class="legend-row">
                  <span><i class="dot teal"></i>鉛筆芯（R = 50 Ω 定值）</span>
                  <span><i class="dot orange"></i>LED（非歐姆式導體）</span>
                </div>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        const bindClick = (id, fn) => { const el = container.querySelector(id); if (el) el.addEventListener("click", fn); };
        bindClick("#btnPartPencil", () => { state.part = "pencil"; state.ledReversed = false; state.logged.pencil[state.batCount] = true; render(); });
        bindClick("#btnPartLed", () => { state.part = "led"; state.logged.led[state.batCount] = true; render(); });
        bindClick("#btnFlipLed", () => { state.ledReversed = !state.ledReversed; render(); });
        container.querySelectorAll("[data-bat]").forEach((b) => {
          b.addEventListener("click", () => {
            state.batCount = Number(b.dataset.bat);
            if (!(state.part === "led" && state.ledReversed)) {
              state.logged[state.part][state.batCount] = true;
            }
            render();
          });
        });
        bindClick("#btnNext44", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q44a");
        const q2 = container.querySelector("#q44b");
        if (q1) q1.addEventListener("change", () => { state.qOhm = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qLedLeg = q2.value; state.checked = false; });
        bindClick("#btnCheck44", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
