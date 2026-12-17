/**
 * exp-3-1.js｜3-1 探究實作：澱粉與糖分的測定（講義 P.57–59）
 * 步驟 1：梅花盤＋碘液測澱粉（7格配置）
 * 步驟 2：6支試管＋本氏液＋隔水加熱測葡萄糖
 * 步驟 3：講義 P.58–59 問題討論核對
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-3-1",
    code: "CH3 · 3-1",
    title: "探究實作｜澱粉與糖分的測定（碘液 × 本氏液）",
    subtitle: "對應講義 P.57–59｜依序操作梅花盤碘液檢測與本氏液隔水加熱，辨識食物中的醣類",

    mount(container, api) {
      const steps = ["1. 梅花盤測澱粉（碘液）", "2. 試管測糖分（本氏液）", "3. 實驗問題與討論"];

      // 梅花盤 7 格（對應講義 P.58 圖示）
      const wells = [
        { id: "w1", num: "①", name: "水（對照）", hasStarch: false, cx: 260, cy: 152 },
        { id: "w2", num: "②", name: "澱粉液", hasStarch: true, cx: 215, cy: 76 },
        { id: "w3", num: "③", name: "葡萄糖液", hasStarch: false, cx: 305, cy: 76 },
        { id: "w4", num: "④", name: "米飯", hasStarch: true, cx: 348, cy: 152 },
        { id: "w5", num: "⑤", name: "馬鈴薯", hasStarch: true, cx: 305, cy: 228 },
        { id: "w6", num: "⑥", name: "蘋果", hasStarch: false, cx: 215, cy: 228 },
        { id: "w7", num: "⑦", name: "檸檬", hasStarch: false, cx: 172, cy: 152 },
      ];

      // 6 支試管（對應講義 P.59 紀錄表：甲葡萄糖、乙水、丙～己自備食物）
      const tubes = [
        { id: "t1", code: "甲", name: "葡萄糖液", heatedCol: "#d9412b", heatedText: "紅（極高）" },
        { id: "t2", code: "乙", name: "水(對照)", heatedCol: "#2e86de", heatedText: "藍（無糖）" },
        { id: "t3", code: "丙", name: "蘋果汁", heatedCol: "#ee7b2f", heatedText: "橘（高）" },
        { id: "t4", code: "丁", name: "芭樂汁", heatedCol: "#e6b830", heatedText: "黃（中）" },
        { id: "t5", code: "戊", name: "檸檬汁", heatedCol: "#5cb85c", heatedText: "綠（低）" },
        { id: "t6", code: "己", name: "白飯泥", heatedCol: "#2e86de", heatedText: "藍（無糖）" },
      ];

      const state = {
        step: 0,
        iodineDropped: {}, // wellId -> true
        benedictAdded: false,
        waterBathHeated: false,
        // 步驟 3 問題核對
        qIodine: "",     // starch
        qControl: "",    // control
        qBenedict: "",   // glucose
        qOrder: "",      // gy_or (綠黃橘紅)
        qChecked: false,
      };

      function checkDone() {
        const allIodine = wells.every((w) => state.iodineDropped[w.id]);
        const qOk =
          state.qIodine === "starch" &&
          state.qControl === "control" &&
          state.qBenedict === "glucose" &&
          state.qOrder === "gyor";
        if (allIodine && state.waterBathHeated && qOk) {
          api.markComplete();
        }
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          state.step = idx;
          render();
        });

        const droppedCount = wells.filter((w) => state.iodineDropped[w.id]).length;
        let leftSvg = "";
        let subcardHtml = "";
        let rightHtml = "";

        if (state.step === 0) {
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">一、澱粉的測定（已滴碘液 ${droppedCount} / 7 格）</span>
              <span class="bench-premise">梅花盤 · 碘液原色為黃褐色 · 常溫反應</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
              <!-- 梅花盤本體 -->
              <circle cx="260" cy="152" r="134" fill="#f7f4ec" stroke="#c8c0ae" stroke-width="4" />
              ${wells.map((w) => {
                const done = Boolean(state.iodineDropped[w.id]);
                const fill = !done ? "#e6e1d5" : w.hasStarch ? "#1c2340" : "#b87a28";
                const txtFill = !done ? "#2c3d4a" : "#ffffff";
                return `
                  <g data-well="${w.id}" style="cursor:pointer;">
                    <circle cx="${w.cx}" cy="${w.cy}" r="36" fill="${fill}" stroke="${done ? "#ffd84a" : "#b9b09c"}" stroke-width="2.5" />
                    <text x="${w.cx}" y="${w.cy - 4}" text-anchor="middle" fill="${txtFill}" font-size="11" font-weight="900">${w.num} ${w.name}</text>
                    <text x="${w.cx}" y="${w.cy + 14}" text-anchor="middle" fill="${done ? "#f4e8c1" : "#6c767f"}" font-size="10" font-weight="700">${!done ? "點我滴碘液" : w.hasStarch ? "藍黑色" : "黃褐色"}</text>
                  </g>
                `;
              }).join("")}
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>碘液檢測對照規則（講義 P.58）</span><span>${droppedCount} / 7</span></div>
            <div class="legend-row">
              <span><i class="dot" style="background:#1c2340;"></i>藍黑色：含有澱粉（澱粉液、米飯、馬鈴薯）</span>
              <span><i class="dot orange"></i>黃褐色：不含澱粉（水、葡萄糖液、蘋果、檸檬）</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">一、澱粉的測定 · 操作儀器：🧪 碘液滴管</div>
              <h3>點擊左側梅花盤各凹槽，逐一滴入碘液！</h3>
              <p class="panel-desc">中間 ① 水作為對照組，外圍依序滴入澱粉液、葡萄糖液、米飯與自備食物（馬鈴薯、蘋果、檸檬）。</p>
              <div class="tool-btn-grid">
                <button type="button" class="tool-btn orange-action" id="btnDropAll">💧 全部凹槽滴碘液</button>
                <button type="button" class="tool-btn" id="btnClearIodine">↺ 清空梅花盤</button>
              </div>
              <div class="insight-pill ${droppedCount === 7 ? "success" : ""}">
                ${droppedCount === 7
                  ? "✔ 7 格檢測完畢！只有「澱粉液、米飯、馬鈴薯」變藍黑色，葡萄糖液不會使碘液變色！"
                  : "提示：你可以一格一格點左側梅花盤觀察，或按「全部凹槽滴碘液」。"}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnToStep2" style="width:100%;margin-top:10px;" ${droppedCount === 7 ? "" : "disabled"}>
                前往二、葡萄糖的測定（本氏液隔水加熱）→
              </button>
            </div>
          `;
        } else if (state.step === 1) {
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">二、葡萄糖的測定（6 支試管並列）</span>
              <span class="bench-premise">本氏液 2 mL（原色藍） · ${state.waterBathHeated ? "✔ 已隔水加熱" : "尚未隔水加熱"}</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
              <!-- 熱水隔水加熱燒杯外框（加熱時顯示） -->
              ${state.waterBathHeated ? `
                <rect x="26" y="138" width="468" height="126" rx="12" fill="rgba(242,140,56,0.16)" stroke="#f28c38" stroke-width="2" stroke-dasharray="6 4" />
                <text x="260" y="156" text-anchor="middle" fill="#ffbc7d" font-size="11" font-weight="800">♨️ 熱水燒杯隔水加熱中（顏色依含糖量由低→高顯色）</text>
              ` : ""}

              <!-- 試管架底座 -->
              <rect x="34" y="246" width="452" height="14" rx="4" fill="#9c734b" />

              ${tubes.map((t, idx) => {
                const x = 58 + idx * 72;
                const liqCol = !state.benedictAdded
                  ? "rgba(215, 232, 242, 0.45)"
                  : !state.waterBathHeated
                    ? "#2e86de"
                    : t.heatedCol;
                return `
                  <g>
                    <!-- 試管內液體 -->
                    <rect x="${x + 5}" y="148" width="32" height="94" rx="14" fill="${liqCol}" />
                    <!-- 試管玻璃輪廓 -->
                    <path d="M ${x + 3} 74 L ${x + 3} 228 Q ${x + 3} 244 ${x + 21} 244 Q ${x + 39} 244 ${x + 39} 228 L ${x + 39} 74" fill="none" stroke="#d0e3ee" stroke-width="2.5" />
                    <!-- 編號 -->
                    <rect x="${x + 8}" y="50" width="26" height="20" rx="6" fill="#2b4a5e" />
                    <text x="${x + 21}" y="64" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">${t.code}</text>
                    <!-- 食物名與顯色 -->
                    <text x="${x + 21}" y="276" text-anchor="middle" fill="#e6f2f8" font-size="11" font-weight="800">${t.name}</text>
                    <text x="${x + 21}" y="292" text-anchor="middle" fill="#ffd84a" font-size="10" font-weight="700">
                      ${!state.benedictAdded ? "待加試劑" : !state.waterBathHeated ? "加熱前：藍" : t.heatedText}
                    </text>
                  </g>
                `;
              }).join("")}
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>本氏液含糖量彩虹色階（由低 → 高）</span><span>無糖維持藍</span></div>
            <div class="legend-row">
              <span><i class="dot" style="background:#2e86de;"></i>藍（無）</span>
              <span><i class="dot" style="background:#5cb85c;"></i>綠（低）</span>
              <span><i class="dot" style="background:#e6b830;"></i>黃</span>
              <span><i class="dot" style="background:#ee7b2f;"></i>橘</span>
              <span><i class="dot" style="background:#d9412b;"></i>紅（高）</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">二、葡萄糖的測定 · 試管 ＋ 本氏液 ＋ 隔水加熱</div>
              <h3>先加 2 mL 本氏液，再放入熱水燒杯隔水加熱！</h3>
              <p class="panel-desc">注意觀察：<strong>加熱前</strong> 6 支試管都是本氏液原本的藍色，必須<strong>隔水加熱</strong>才會顯色！</p>
              <div class="choice-list">
                <button type="button" class="tool-btn ${state.benedictAdded ? "teal-action" : "orange-action"}" id="btnAddBen" ${state.benedictAdded ? "disabled" : ""}>
                  ${state.benedictAdded ? "✓ 1. 已於 6 支試管各加入 2 mL 藍色本氏液" : "🧪 1. 各試管加入 2 mL 本氏液並搖勻"}
                </button>
                <button type="button" class="tool-btn ${state.waterBathHeated ? "teal-action" : "orange-action"}" id="btnHeatBen" ${!state.benedictAdded || state.waterBathHeated ? "disabled" : ""}>
                  ${state.waterBathHeated ? "✓ 2. 已完成隔水加熱顯色！" : "♨️ 2. 放入 250 mL 熱水燒杯隔水加熱"}
                </button>
              </div>
              ${state.waterBathHeated ? `
                <div class="insight-pill success">
                  觀察結果：乙（水）與己（白飯泥）維持藍色；檸檬吃起來很酸卻變綠色（其實含少量糖）；蘋果汁橘色、葡萄糖液紅色！
                </div>
                <button type="button" class="tool-btn teal-action" id="btnToStep3" style="width:100%;margin-top:10px;">
                  前往步驟 3：講義問題與討論核對 →
                </button>
              ` : ""}
            </div>
          `;
        } else {
          const qOk =
            state.qIodine === "starch" &&
            state.qControl === "control" &&
            state.qBenedict === "glucose" &&
            state.qOrder === "gyor";

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">步驟 3 · 兩把檢測尺總整理</span>
              <span class="bench-premise">對應講義 P.58–59 問題與討論</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 245" xmlns="http://www.w3.org/2000/svg">
              <rect x="24" y="28" width="224" height="190" rx="14" fill="rgba(16,32,44,0.65)" stroke="#3cc6a3" stroke-width="2" />
              <text x="136" y="58" text-anchor="middle" fill="#7ee3bd" font-size="14" font-weight="900">尺 A：碘液（測澱粉）</text>
              <text x="136" y="90" text-anchor="middle" fill="#dcebf5" font-size="12">本身顏色：黃褐色</text>
              <text x="136" y="118" text-anchor="middle" fill="#dcebf5" font-size="12">反應條件：常溫即可</text>
              <rect x="52" y="142" width="168" height="44" rx="10" fill="#1c2340" stroke="#ffd84a" />
              <text x="136" y="169" text-anchor="middle" fill="#fff" font-size="13" font-weight="900">遇澱粉 → 藍黑色</text>

              <rect x="272" y="28" width="224" height="190" rx="14" fill="rgba(16,32,44,0.65)" stroke="#f28c38" stroke-width="2" />
              <text x="384" y="58" text-anchor="middle" fill="#ffbc7d" font-size="14" font-weight="900">尺 B：本氏液（測糖分）</text>
              <text x="384" y="90" text-anchor="middle" fill="#dcebf5" font-size="12">本身顏色：藍色</text>
              <text x="384" y="118" text-anchor="middle" fill="#ffd84a" font-size="12" font-weight="800">反應條件：必須隔水加熱！</text>
              <rect x="300" y="142" width="168" height="44" rx="10" fill="#ee7b2f" />
              <text x="384" y="169" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">低→高：綠 → 黃 → 橘 → 紅</text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>對照組觀念</span><span>講義 P.58–59</span></div>
            <div class="legend-row"><span>「水＋碘液」與「水＋本氏液」都是用來當比較基準的對照組！</span></div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 3 · 講義 P.58–59 問題核對</div>
              <div style="display:flex;flex-direction:column;gap:9px;font-size:12px;font-weight:800;margin-bottom:12px;">
                <label>1. 碘液碰到哪一種會變藍黑色？
                  <select id="q31a" style="margin-left:4px;padding:4px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option><option value="starch" ${state.qIodine === "starch" ? "selected" : ""}>澱粉液</option><option value="glucose" ${state.qIodine === "glucose" ? "selected" : ""}>葡萄糖液</option>
                  </select>
                </label>
                <label>2. 「水加試劑」這一組的功能是？
                  <select id="q31b" style="margin-left:4px;padding:4px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option><option value="control" ${state.qControl === "control" ? "selected" : ""}>比較用的對照組</option><option value="sweet" ${state.qControl === "sweet" ? "selected" : ""}>增加食物甜度</option>
                  </select>
                </label>
                <label>3. 本氏液加哪種並加熱會變色？
                  <select id="q31c" style="margin-left:4px;padding:4px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option><option value="starch" ${state.qBenedict === "starch" ? "selected" : ""}>澱粉液</option><option value="glucose" ${state.qBenedict === "glucose" ? "selected" : ""}>葡萄糖液</option>
                  </select>
                </label>
                <label>4. 含糖量由低到高的本氏液顏色順序：
                  <select id="q31d" style="margin-left:4px;padding:4px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option><option value="gyor" ${state.qOrder === "gyor" ? "selected" : ""}>綠 → 黃 → 橘 → 紅</option><option value="rogy" ${state.qOrder === "rogy" ? "selected" : ""}>紅 → 橘 → 黃 → 綠</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck31" style="width:100%;">核對答案</button>
              ${state.qChecked ? (qOk
                ? `<div class="insight-pill success">${api.isComplete() ? "★ 恭喜通關 3-1 澱粉與糖分的測定！" : "全對！記得把步驟 1 梅花盤與步驟 2 隔水加熱都操作過一次即可點亮星星！"}</div>`
                : `<div class="insight-pill warn">有題目選錯了，對照左邊兩把檢測尺整理再檢查一次！</div>`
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

        // 事件綁定
        container.querySelectorAll("[data-well]").forEach((el) => {
          el.addEventListener("click", () => {
            state.iodineDropped[el.getAttribute("data-well")] = true;
            render();
          });
        });
        const bAll = container.querySelector("#btnDropAll");
        if (bAll) bAll.addEventListener("click", () => { wells.forEach((w) => { state.iodineDropped[w.id] = true; }); render(); });
        const bClr = container.querySelector("#btnClearIodine");
        if (bClr) bClr.addEventListener("click", () => { state.iodineDropped = {}; render(); });
        const bS2 = container.querySelector("#btnToStep2");
        if (bS2) bS2.addEventListener("click", () => { state.step = 1; render(); });

        const bBen = container.querySelector("#btnAddBen");
        if (bBen) bBen.addEventListener("click", () => { state.benedictAdded = true; render(); });
        const bHeat = container.querySelector("#btnHeatBen");
        if (bHeat) bHeat.addEventListener("click", () => { state.waterBathHeated = true; render(); });
        const bS3 = container.querySelector("#btnToStep3");
        if (bS3) bS3.addEventListener("click", () => { state.step = 2; render(); });

        const qa = container.querySelector("#q31a");
        const qb = container.querySelector("#q31b");
        const qc = container.querySelector("#q31c");
        const qd = container.querySelector("#q31d");
        if (qa) qa.addEventListener("change", () => { state.qIodine = qa.value; state.qChecked = false; });
        if (qb) qb.addEventListener("change", () => { state.qControl = qb.value; state.qChecked = false; });
        if (qc) qc.addEventListener("change", () => { state.qBenedict = qc.value; state.qChecked = false; });
        if (qd) qd.addEventListener("change", () => { state.qOrder = qd.value; state.qChecked = false; });

        const bChk = container.querySelector("#btnCheck31");
        if (bChk) bChk.addEventListener("click", () => { state.qChecked = true; render(); });
      }

      render();
    },
  });
})(window);
