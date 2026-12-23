/**
 * exp-5-1.js｜5-1 探究實作：人體的感覺（講義 P.135–136）
 * 活動 1：視覺被騙了？（正片後像 vs. 負片後像體驗）
 * 活動 2：對溫度的感覺（甲 40°C、乙 25°C、丙 10°C 三杯水感覺疲勞實驗）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-5-1",
    code: "CH5 · 5-1",
    title: "探究實作｜人體的感覺（視覺後像 × 溫度感覺疲勞）",
    subtitle: "對應講義 P.135–136｜體驗視覺負片後像，並操作三杯水實驗感受溫度受器的感覺疲勞",

    mount(container, api) {
      const steps = ["活動 1：視覺被騙了？", "活動 2：三杯水溫度感覺", "3. 感覺疲勞結論核對"];
      const state = {
        step: 0,
        // 活動 1：負片後像倒數計時
        staring: false,
        stareSec: 8,
        whiteBlank: false,
        afterimageTried: false,
        // 活動 2：三杯水（右手甲 40°C、左手丙 10°C -> 同時放乙 25°C）
        handsPhase: "idle", // idle | soaked1 | movedToMid
        // 結論核對（講義 P.136）
        qLeftMid: "",  // hot (熱)
        qRightMid: "", // cold (冷)
        qFever: "",    // thermometer
        qTerm: "",     // fatigue
        qChecked: false,
      };

      let timerId = null;
      function stopTimer() {
        if (timerId) {
          global.clearInterval(timerId);
          timerId = null;
        }
      }

      function checkDone() {
        const ok =
          state.qLeftMid === "hot" &&
          state.qRightMid === "cold" &&
          state.qFever === "thermometer" &&
          state.qTerm === "fatigue";
        if (state.handsPhase === "movedToMid" && ok) {
          api.markComplete();
        }
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          stopTimer();
          state.staring = false;
          state.step = idx;
          render();
        });

        let leftSvg = "";
        let subcardHtml = "";
        let rightHtml = "";

        if (state.step === 0) {
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">活動 1 · 視覺後像實測（講義 P.135）</span>
              <span class="bench-premise">${state.whiteBlank ? "已切換白紙！盯著中央黑點看互補色" : "直視中央黑點 8 秒勿眨眼"}</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg">
              <rect x="40" y="20" width="440" height="260" rx="14" fill="#ffffff" stroke="#c8dce8" stroke-width="2" />
              ${!state.whiteBlank ? `
                <!-- 青綠色蘋果形狀（凝視後看白紙會出現互補色：洋紅／紅色蘋果！） -->
                <path d="M 260 94 C 215 80 175 118 184 176 C 192 222 232 240 260 226 C 288 240 328 222 336 176 C 345 118 305 80 260 94 Z" fill="#18c98e" />
                <path d="M 260 94 Q 268 62 292 54" fill="none" stroke="#9944cc" stroke-width="6" stroke-linecap="round" />
                <circle cx="260" cy="158" r="5" fill="#111111" />
                <text x="260" y="266" text-anchor="middle" fill="#3a4c59" font-size="12" font-weight="800">
                  ${state.staring ? `請盯著中心黑點不動… 倒數 ${state.stareSec} 秒` : "點右側「開始 8 秒凝視挑戰」，不要轉移視線！"}
                </text>
              ` : `
                <!-- 白紙畫面：微微提示互補色殘影感 -->
                <circle cx="260" cy="158" r="4" fill="#222222" />
                <text x="260" y="262" text-anchor="middle" fill="#d94848" font-size="13" font-weight="900">現在盯著黑點！是不是看到淡淡的「粉紅色蘋果」？（負片後像）</text>
              `}
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>正片後像 vs. 負片後像（講義 P.135–136）</span><span>視覺暫留與疲勞</span></div>
            <div class="legend-row">
              <span><i class="dot teal"></i>正片後像：顏色與原物相同（如仙女棒光跡、卡通動畫）</span>
              <span><i class="dot orange"></i>負片後像：出現原色的「互補色」（與視覺疲勞有關）</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">活動 1 · 親眼體驗負片後像！</div>
              <h3>為什麼開刀房無菌被單常是綠色／淺藍色？</h3>
              <p class="panel-desc">醫師盯著鮮紅血液太久會產生視覺疲勞，看白牆會出現青綠色殘影；使用互補色（綠色）被單就能減輕眼睛疲勞！</p>
              <div class="tool-btn-grid">
                <button type="button" class="tool-btn orange-action" id="btnStare" ${state.staring ? "disabled" : ""}>
                  👁️ ${state.staring ? `倒數 ${state.stareSec} 秒` : "開始 8 秒凝視"}
                </button>
                <button type="button" class="tool-btn" id="btnResetStare">↺ 重新凝視</button>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnGoWater51" style="width:100%;margin-top:10px;">
                前往活動 2：三杯水溫度感覺疲勞實驗 →
              </button>
            </div>
          `;
        } else if (state.step === 1) {
          const isSoaked = state.handsPhase === "soaked1";
          const isMid = state.handsPhase === "movedToMid";

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">活動 2 · 對溫度的感覺（講義 P.136）</span>
              <span class="bench-premise">甲：40°C（熱）｜乙：25°C（溫）｜丙：10°C（冷）</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg">
              <rect x="24" y="240" width="472" height="14" rx="4" fill="#325063" />

              <!-- 三盆水（照講義 P.136 順序：甲 40°C 在左、乙 25°C 在中、丙 10°C 在右） -->
              ${[
                { name: "甲：40°C", x: 46, fill: "rgba(235,95,75,0.45)", stroke: "#f28c38", hand: isSoaked ? "右手" : "" },
                { name: "乙：25°C", x: 196, fill: "rgba(116,204,194,0.38)", stroke: "#3cc6a3", hand: isMid ? "右手＋左手" : "" },
                { name: "丙：10°C", x: 346, fill: "rgba(86,168,238,0.45)", stroke: "#7cc5fa", hand: isSoaked ? "左手" : "" },
              ].map((b) => `
                <g>
                  <rect x="${b.x + 6}" y="148" width="116" height="90" rx="6" fill="${b.fill}" />
                  <path d="M ${b.x + 4} 118 L ${b.x + 4} 236 Q ${b.x + 4} 240 ${b.x + 12} 240 L ${b.x + 116} 240 Q ${b.x + 124} 240 ${b.x + 124} 236 L ${b.x + 124} 118" fill="none" stroke="${b.stroke}" stroke-width="3" />
                  <text x="${b.x + 64}" y="274" text-anchor="middle" fill="#fff" font-size="13" font-weight="900">${b.name}</text>
                  ${b.hand ? `
                    <rect x="${b.x + 20}" y="68" width="88" height="44" rx="10" fill="#ffe0c2" stroke="#c99768" stroke-width="2" />
                    <text x="${b.x + 64}" y="95" text-anchor="middle" fill="#3b2614" font-size="12" font-weight="900">✋ ${b.hand}</text>
                  ` : ""}
                </g>
              `).join("")}

              ${isMid ? `
                <rect x="74" y="16" width="372" height="36" rx="10" fill="rgba(16,32,44,0.9)" stroke="#ffd84a" stroke-width="2" />
                <text x="260" y="39" text-anchor="middle" fill="#ffd84a" font-size="13" font-weight="900">同一盆 25°C：右手覺得「冷」、左手覺得「熱」！</text>
              ` : ""}
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>左右手即時溫度感覺紀錄</span><span>講義 P.136</span></div>
            <div class="legend-row">
              <span><i class="dot orange"></i>右手（原 40°C → 進 25°C）：${isMid ? "覺得冷！" : isSoaked ? "覺得熱" : "尚未放入"}</span>
              <span><i class="dot teal"></i>左手（原 10°C → 進 25°C）：${isMid ? "覺得熱！" : isSoaked ? "覺得冷" : "尚未放入"}</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">活動 2 · 依講義 P.136 圖示動手操作雙手</div>
              <h3>為什麼同一杯 25°C 的水，兩隻手感覺完全相反？</h3>
              <div class="choice-list">
                <button type="button" class="tool-btn ${isSoaked || isMid ? "teal-action" : "orange-action"}" id="btnSoak51" ${isSoaked || isMid ? "disabled" : ""}>
                  ${isSoaked || isMid ? "✓ 1. 右手放甲(40°C)、左手放丙(10°C) 泡滿 1 分鐘" : "✋ 1. 右手入甲(40°C)、左手入丙(10°C) 1 分鐘"}
                </button>
                <button type="button" class="tool-btn ${isMid ? "teal-action" : "orange-action"}" id="btnMoveMid" ${!isSoaked ? "disabled" : ""}>
                  ${isMid ? "✓ 2. 兩手已同時移入乙(25°C)！" : "💧 2. 兩手同時移入中間的乙(25°C)"}
                </button>
              </div>
              ${isMid ? `
                <div class="insight-pill success">
                  神奇現象！泡過 40°C 的右手進 25°C 覺得<strong>冷</strong>；泡過 10°C 的左手進 25°C 覺得<strong>熱</strong>！
                </div>
                <button type="button" class="tool-btn teal-action" id="btnGoQ51" style="width:100%;margin-top:10px;">
                  前往步驟 3：講義 P.136 結論核對 →
                </button>
              ` : ""}
            </div>
          `;
        } else {
          const ok =
            state.qLeftMid === "hot" &&
            state.qRightMid === "cold" &&
            state.qFever === "thermometer" &&
            state.qTerm === "fatigue";

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">步驟 3 · 感覺疲勞觀念總結</span>
              <span class="bench-premise">對應講義 P.136 全部填空</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 220" xmlns="http://www.w3.org/2000/svg">
              <rect x="30" y="30" width="215" height="160" rx="14" fill="rgba(16,32,44,0.65)" stroke="#f28c38" stroke-width="2" />
              <text x="137" y="64" text-anchor="middle" fill="#ffbc7d" font-size="14" font-weight="900">右手（40°C → 25°C）</text>
              <text x="137" y="104" text-anchor="middle" fill="#fff" font-size="13">對高溫已疲勞</text>
              <text x="137" y="142" text-anchor="middle" fill="#9fe4ff" font-size="18" font-weight="900">感覺：冷</text>

              <rect x="275" y="30" width="215" height="160" rx="14" fill="rgba(16,32,44,0.65)" stroke="#3cc6a3" stroke-width="2" />
              <text x="382" y="64" text-anchor="middle" fill="#7ee3bd" font-size="14" font-weight="900">左手（10°C → 25°C）</text>
              <text x="382" y="104" text-anchor="middle" fill="#fff" font-size="13">對低溫已疲勞</text>
              <text x="382" y="142" text-anchor="middle" fill="#ffbc7d" font-size="18" font-weight="900">感覺：熱</text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>生活應用</span><span>講義 P.136</span></div>
            <div class="legend-row"><span>人的皮膚受器會因先前環境產生偏差，所以量體溫必須使用額溫計或耳溫計才準確！</span></div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 3 · 講義 P.136 結論填空核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>1. 移入乙(25°C)時，左手（原 10°C）實際感覺：
                  <select id="q51l" style="margin-left:4px;padding:4px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option><option value="hot" ${state.qLeftMid === "hot" ? "selected" : ""}>熱</option><option value="cold" ${state.qLeftMid === "cold" ? "selected" : ""}>冷</option>
                  </select>
                </label>
                <label>2. 移入乙(25°C)時，右手（原 40°C）實際感覺：
                  <select id="q51r" style="margin-left:4px;padding:4px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option><option value="hot" ${state.qRightMid === "hot" ? "selected" : ""}>熱</option><option value="cold" ${state.qRightMid === "cold" ? "selected" : ""}>冷</option>
                  </select>
                </label>
                <label>3. 測量有沒有發燒，怎麼做比較準確？
                  <select id="q51f" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="hand" ${state.qFever === "hand" ? "selected" : ""}>用手摸額頭比較</option>
                    <option value="thermometer" ${state.qFever === "thermometer" ? "selected" : ""}>用額溫計或耳溫計測量</option>
                  </select>
                </label>
                <label>4. 受器連續接受相同刺激、敏感度降低的現象稱為？
                  <select id="q51t" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="fatigue" ${state.qTerm === "fatigue" ? "selected" : ""}>感覺疲勞</option>
                    <option value="reflex" ${state.qTerm === "reflex" ? "selected" : ""}>反射作用</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck51" style="width:100%;">核對結論答案</button>
              ${state.qChecked ? (ok
                ? `<div class="insight-pill success">★ 恭喜通關 5-1 人體的感覺！</div>`
                : `<div class="insight-pill warn">有選項錯了喔，對照左圖右手／左手的變化再檢查一次！</div>`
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

        const bStare = container.querySelector("#btnStare");
        if (bStare) {
          bStare.addEventListener("click", () => {
            stopTimer();
            state.whiteBlank = false;
            state.staring = true;
            state.stareSec = 8;
            render();
            timerId = global.setInterval(() => {
              state.stareSec -= 1;
              if (state.stareSec <= 0) {
                stopTimer();
                state.staring = false;
                state.whiteBlank = true;
                state.afterimageTried = true;
              }
              render();
            }, 1000);
          });
        }
        const bRSt = container.querySelector("#btnResetStare");
        if (bRSt) bRSt.addEventListener("click", () => { stopTimer(); state.staring = false; state.whiteBlank = false; state.stareSec = 8; render(); });
        const bGW = container.querySelector("#btnGoWater51");
        if (bGW) bGW.addEventListener("click", () => { stopTimer(); state.step = 1; render(); });

        const bS51 = container.querySelector("#btnSoak51");
        if (bS51) bS51.addEventListener("click", () => { state.handsPhase = "soaked1"; render(); });
        const bMM = container.querySelector("#btnMoveMid");
        if (bMM) bMM.addEventListener("click", () => { state.handsPhase = "movedToMid"; render(); });
        const bGQ = container.querySelector("#btnGoQ51");
        if (bGQ) bGQ.addEventListener("click", () => { state.step = 2; render(); });

        const ql = container.querySelector("#q51l");
        const qr = container.querySelector("#q51r");
        const qf = container.querySelector("#q51f");
        const qt = container.querySelector("#q51t");
        if (ql) ql.addEventListener("change", () => { state.qLeftMid = ql.value; state.qChecked = false; });
        if (qr) qr.addEventListener("change", () => { state.qRightMid = qr.value; state.qChecked = false; });
        if (qf) qf.addEventListener("change", () => { state.qFever = qf.value; state.qChecked = false; });
        if (qt) qt.addEventListener("change", () => { state.qTerm = qt.value; state.qChecked = false; });

        const bChk = container.querySelector("#btnCheck51");
        if (bChk) bChk.addEventListener("click", () => { state.qChecked = true; render(); });
      }

      render();
      return () => stopTimer();
    },
  });
})(window);
