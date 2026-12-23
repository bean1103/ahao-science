/**
 * exp-3-2.js｜3-2 探究實作：溫度對唾液分解澱粉的影響（講義 P.63–64）
 * 嚴格對照講義 P.64：0號夾鏈袋 A、B、C、D 四袋 × 1/16張糯米紙 × 冰／溫水 20 分鐘 × 本氏液沸水顯色 × 三組變因比較
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-3-2",
    code: "CH3 · 3-2",
    title: "探究實作｜溫度對唾液分解澱粉的影響（0 號夾鏈袋）",
    subtitle: "對應講義 P.63–64｜依步驟操作 A、B、C、D 四個夾鏈袋與水浴加熱，比較溫度對酵素活性的影響",

    mount(container, api) {
      const steps = ["1. 配製四袋＋放糯米紙", "2. 冰／溫水浴 20 分鐘", "3. 加本氏液沸水顯色", "4. 變因比較與結論"];

      const bags = [
        { id: "A", title: "夾鏈袋 A", liquid: "100°C 沸水處理澱粉酶", bath: "溫水 20 分", finalCol: "#2e86de", finalName: "藍（無糖）", sugarPct: 0 },
        { id: "B", title: "夾鏈袋 B", liquid: "未處理澱粉酶", bath: "溫水 20 分", finalCol: "#ee7b2f", finalName: "橘／紅（最多糖）", sugarPct: 95 },
        { id: "C", title: "夾鏈袋 C", liquid: "未處理澱粉酶", bath: "冰水 20 分", finalCol: "#5cb85c", finalName: "綠（少量糖）", sugarPct: 28 },
        { id: "D", title: "夾鏈袋 D", liquid: "清水（對照組）", bath: "溫水 20 分", finalCol: "#2e86de", finalName: "藍（無糖）", sugarPct: 0 },
      ];

      const state = {
        step: 0,
        addedLiquid: false,
        addedPaper: false,
        bathMin: 0, // 0 ~ 20
        addedBenedict: false,
        boiled: false,
        // 講義 P.64 問題與討論
        cmpBD: "", // enzyme
        cmpAB: "", // boiled
        cmpBC: "", // temp
        concTemp: "", // yes (會)
        qChecked: false,
      };

      function checkDone() {
        const ok =
          state.cmpBD === "enzyme" &&
          state.cmpAB === "boiled" &&
          state.cmpBC === "temp" &&
          state.concTemp === "yes";
        if (state.boiled && ok) {
          api.markComplete();
        }
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          if (idx <= state.step || (idx === 1 && state.addedPaper) || (idx === 2 && state.bathMin >= 20) || (idx === 3 && state.boiled)) {
            state.step = idx;
            render();
          }
        });

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 配製 A、B、C、D 四個 0 號夾鏈袋</div>
              <h3>依講義 P.64 表格填入液體與 1/16 張糯米紙</h3>
              <p class="panel-desc">糯米紙的主要成分是<strong>澱粉</strong>。A 袋的澱粉酶已先用 100°C 沸水加熱 10 分鐘後放涼。</p>
              <div class="choice-list">
                <button type="button" class="tool-btn ${state.addedLiquid ? "teal-action" : "orange-action"}" id="btnLiq" ${state.addedLiquid ? "disabled" : ""}>
                  ${state.addedLiquid ? "✓ 1. 已依表於 A～D 袋加入對應液體" : "💧 1. 加入沸水酶／正常酶／清水至四袋"}
                </button>
                <button type="button" class="tool-btn ${state.addedPaper ? "teal-action" : "orange-action"}" id="btnPap" ${!state.addedLiquid || state.addedPaper ? "disabled" : ""}>
                  ${state.addedPaper ? "✓ 2. 已各放入 1/16 張糯米紙並封口" : "📄 2. 四袋各放入 1/16 張糯米紙"}
                </button>
              </div>
              ${state.addedPaper ? `
                <button type="button" class="tool-btn teal-action" id="btnToBath" style="width:100%;margin-top:10px;">
                  放入溫水與冰水水浴 20 分鐘 →
                </button>
              ` : ""}
            </div>
          `;
        } else if (state.step === 1) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 控制水浴環境（A/B/D 溫水、C 冰水）</div>
              <h3>拖動計時器浸泡 20 分鐘！</h3>
              <p class="panel-desc">觀察夾鏈袋裡的糯米紙變化（分解成無色小分子糖肉眼看不出，下一步要用本氏液檢測！）。</p>
              <div class="slider-group">
                <div class="slider-label">
                  <span>⏱️ 水浴浸泡時間</span>
                  <span style="color:#d97121;">${state.bathMin} / 20 分鐘</span>
                </div>
                <input type="range" id="slBath" min="0" max="20" step="2" value="${state.bathMin}" />
              </div>
              <div class="insight-pill ${state.bathMin >= 20 ? "success" : ""}">
                ${state.bathMin >= 20
                  ? "✔ 浸泡滿 20 分鐘！現在請打開夾鏈袋加入本氏液並泡沸水顯色。"
                  : "請將水浴計時滑桿拉到 20 分鐘，讓澱粉酶充分作用。"}
              </div>
              <button type="button" class="tool-btn orange-action" id="btnToBen" style="width:100%;margin-top:10px;" ${state.bathMin >= 20 ? "" : "disabled"}>
                前往步驟 3：加入本氏液 2 mL 並泡沸水 →
              </button>
            </div>
          `;
        } else if (state.step === 2) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 3 · 本氏液檢測（沸水加熱 2 分鐘）</div>
              <h3>看看哪幾袋成功把澱粉分解成糖！</h3>
              <div class="choice-list">
                <button type="button" class="tool-btn ${state.addedBenedict ? "teal-action" : "orange-action"}" id="btnBen32" ${state.addedBenedict ? "disabled" : ""}>
                  ${state.addedBenedict ? "✓ 4. 已於四袋各加入 2 mL 藍色本氏液" : "🧪 4. 四袋各加入 2 mL 本氏液"}
                </button>
                <button type="button" class="tool-btn ${state.boiled ? "teal-action" : "orange-action"}" id="btnBoil32" ${!state.addedBenedict || state.boiled ? "disabled" : ""}>
                  ${state.boiled ? "✓ 5. 已浸泡沸水 2 分鐘顯色完成！" : "♨️ 5. 四袋同時浸泡沸水 2 分鐘顯色"}
                </button>
              </div>
              ${state.boiled ? `
                <div class="insight-pill success">
                  顯色揭曉：<strong>B（溫水）變橘紅</strong>、<strong>C（冰水）僅微變綠</strong>、<strong>A（先煮沸）與 D（水）皆維持藍色</strong>！
                </div>
                <button type="button" class="tool-btn teal-action" id="btnToDiscuss32" style="width:100%;margin-top:10px;">
                  前往步驟 4：兩兩比對操作變因與結論 →
                </button>
              ` : ""}
            </div>
          `;
        } else {
          const ok =
            state.cmpBD === "enzyme" &&
            state.cmpAB === "boiled" &&
            state.cmpBC === "temp" &&
            state.concTemp === "yes";

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 4 · 講義 P.64 問題與討論核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 比較夾鏈袋 B、D，操作變因是？
                  <select id="sBD" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="enzyme" ${state.cmpBD === "enzyme" ? "selected" : ""}>是否加入澱粉酶</option>
                    <option value="temp" ${state.cmpBD === "temp" ? "selected" : ""}>浸泡溫水或冰水</option>
                  </select>
                </label>
                <label>(2) 比較夾鏈袋 A、B，操作變因是？
                  <select id="sAB" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="boiled" ${state.cmpAB === "boiled" ? "selected" : ""}>澱粉酶是否先浸泡過 100°C 沸水</option>
                    <option value="paper" ${state.cmpAB === "paper" ? "selected" : ""}>是否放入糯米紙</option>
                  </select>
                </label>
                <label>(3) 比較夾鏈袋 B、C，操作變因是？
                  <select id="sBC" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="temp" ${state.cmpBC === "temp" ? "selected" : ""}>反應時的環境溫度（溫水或冰水）</option>
                    <option value="boiled" ${state.cmpBC === "boiled" ? "selected" : ""}>本氏液的體積</option>
                  </select>
                </label>
                <label>(4) 唾液澱粉酶受溫度影響嗎？（100°C 會失去活性）
                  <select id="sCT" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="yes" ${state.concTemp === "yes" ? "selected" : ""}>會，酵素有適合作用的溫度範圍</option>
                    <option value="no" ${state.concTemp === "no" ? "selected" : ""}>不會，任何溫度活性皆相同</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck32" style="width:100%;">核對答案</button>
              ${state.qChecked ? (ok
                ? `<div class="insight-pill success">★ 恭喜通關 3-2 酵素實驗！高溫（100°C）會永久破壞酵素活性，低溫則使反應變慢！</div>`
                : `<div class="insight-pill warn">再核對一次 A、B、C、D 各自只差了哪一項條件喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">${state.boiled ? "顯色結果：4 袋並排對照" : state.step === 1 ? `水浴中：${state.bathMin} / 20 分鐘` : "0 號夾鏈袋微型實驗台"}</span>
                  <span class="bench-premise">皆放 1/16 張糯米紙 · 本氏液 2 mL</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
                  ${bags.map((b, idx) => {
                    const x = 30 + idx * 120;
                    const isIce = b.id === "C";
                    const liqFill = state.boiled
                      ? b.finalCol
                      : state.addedBenedict
                        ? "#2e86de"
                        : state.addedLiquid
                          ? "rgba(215, 236, 248, 0.45)"
                          : "transparent";
                    const bathColor = isIce ? "rgba(116, 206, 245, 0.25)" : "rgba(242, 164, 96, 0.22)";

                    return `
                      <g>
                        <!-- 水浴杯背景（步驟 2 顯示溫水／冰水） -->
                        ${state.step === 1 ? `
                          <rect x="${x}" y="130" width="96" height="118" rx="10" fill="${bathColor}" stroke="${isIce ? "#6ec6f5" : "#f28c38"}" stroke-width="1.8" />
                          <text x="${x + 48}" y="122" text-anchor="middle" fill="${isIce ? "#9fe4ff" : "#ffbc7d"}" font-size="10" font-weight="800">${isIce ? "❄️ 冰水浴" : "♨️ 溫水浴"}</text>
                        ` : ""}

                        <!-- 0 號夾鏈袋外框 -->
                        <rect x="${x + 12}" y="58" width="72" height="176" rx="8" fill="rgba(255,255,255,0.08)" stroke="#cde0ec" stroke-width="2" />
                        <!-- 夾鏈封口紅線 -->
                        <line x1="${x + 14}" y1="74" x2="${x + 82}" y2="74" stroke="#e16259" stroke-width="2.5" />
                        <!-- 袋內液體 -->
                        ${liqFill !== "transparent" ? `<rect x="${x + 15}" y="148" width="66" height="82" rx="5" fill="${liqFill}" />` : ""}
                        <!-- 1/16 張糯米紙 -->
                        ${state.addedPaper ? `
                          <rect x="${x + 32}" y="176" width="32" height="24" rx="3" fill="#ffffff" opacity="${state.boiled && b.id === "B" ? 0.12 : 0.8}" stroke="#cfd8df" />
                        ` : ""}

                        <!-- 編號圓標 -->
                        <circle cx="${x + 48}" cy="40" r="14" fill="${b.id === "B" ? "#f28c38" : b.id === "C" ? "#3cc6a3" : "#4b697d"}" />
                        <text x="${x + 48}" y="44" text-anchor="middle" fill="#fff" font-size="13" font-weight="900">${b.id}</text>

                        <!-- 底部說明 -->
                        <text x="${x + 48}" y="266" text-anchor="middle" fill="#eef6fa" font-size="10" font-weight="800">${b.liquid.slice(0, 8)}</text>
                        <text x="${x + 48}" y="281" text-anchor="middle" fill="#9bc0d6" font-size="10">${b.bath}</text>
                        ${state.boiled ? `<text x="${x + 48}" y="296" text-anchor="middle" fill="#ffd84a" font-size="10" font-weight="900">${b.finalName}</text>` : ""}
                      </g>
                    `;
                  }).join("")}
                </svg>
              </div>

              <div class="data-subcard">
                <div class="subcard-title"><span>四袋產糖量即時比較（應變變因）</span><span>本氏液顯色</span></div>
                ${bags.map((b) => `
                  <div class="bar-row">
                    <span>${b.title}</span>
                    <div class="bar-track"><div class="bar-fill ${b.id === "B" ? "orange" : "teal"}" style="width:${state.boiled ? b.sugarPct : 0}%"></div></div>
                    <span>${state.boiled ? b.finalName.split("（")[0] : "待測"}</span>
                  </div>
                `).join("")}
              </div>
            </div>

            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        // 事件綁定
        const bLiq = container.querySelector("#btnLiq");
        if (bLiq) bLiq.addEventListener("click", () => { state.addedLiquid = true; render(); });
        const bPap = container.querySelector("#btnPap");
        if (bPap) bPap.addEventListener("click", () => { state.addedPaper = true; render(); });
        const bBath = container.querySelector("#btnToBath");
        if (bBath) bBath.addEventListener("click", () => { state.step = 1; render(); });

        const slBath = container.querySelector("#slBath");
        if (slBath) slBath.addEventListener("input", () => { state.bathMin = Number(slBath.value); render(); });
        const bToBen = container.querySelector("#btnToBen");
        if (bToBen) bToBen.addEventListener("click", () => { state.step = 2; render(); });

        const bBen = container.querySelector("#btnBen32");
        if (bBen) bBen.addEventListener("click", () => { state.addedBenedict = true; render(); });
        const bBoil = container.querySelector("#btnBoil32");
        if (bBoil) bBoil.addEventListener("click", () => { state.boiled = true; render(); });
        const bDis = container.querySelector("#btnToDiscuss32");
        if (bDis) bDis.addEventListener("click", () => { state.step = 3; render(); });

        const sBD = container.querySelector("#sBD");
        const sAB = container.querySelector("#sAB");
        const sBC = container.querySelector("#sBC");
        const sCT = container.querySelector("#sCT");
        if (sBD) sBD.addEventListener("change", () => { state.cmpBD = sBD.value; state.qChecked = false; });
        if (sAB) sAB.addEventListener("change", () => { state.cmpAB = sAB.value; state.qChecked = false; });
        if (sBC) sBC.addEventListener("change", () => { state.cmpBC = sBC.value; state.qChecked = false; });
        if (sCT) sCT.addEventListener("change", () => { state.concTemp = sCT.value; state.qChecked = false; });

        const bChk = container.querySelector("#btnCheck32");
        if (bChk) bChk.addEventListener("click", () => { state.qChecked = true; render(); });
      }

      render();
    },
  });
})(window);
