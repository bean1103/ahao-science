/**
 * exp-4-1-a.js｜4-1 探究實作：神奇的電荷（講義 P.106）
 * L 型文件夾與布料摩擦起電 → 靠近衛生紙屑與長頭髮觀察靜電吸引現象
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g9-1-exp-4-1-a",
    code: "CH4 · 4-1A",
    title: "探究實作｜神奇的電荷（L 夾摩擦起電）",
    subtitle: "對應講義 P.106｜用布料摩擦 L 型文件夾，觀察電子轉移與吸引衛生紙屑、長頭髮的現象",

    mount(container, api) {
      const steps = ["1. 摩擦起電與吸引測試", "2. 靜電原理核對"];
      const state = {
        step: 0,
        rubbed: false,
        target: "paper", // paper | hair
        testedPaper: false,
        testedHair: false,
        qMove: "",   // electron
        qAttract: "", // induction
        checked: false,
      };

      function checkDone() {
        const expOk = state.testedPaper && state.testedHair;
        const qOk = state.qMove === "electron" && state.qAttract === "induction";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const qOk = state.qMove === "electron" && state.qAttract === "induction";

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 操作 L 型文件夾摩擦並靠近兩種物體</div>
              <h3>先比對「未摩擦」與「布料摩擦後」的差別</h3>
              <div class="tool-btn-grid" style="margin-bottom:8px;">
                <button type="button" class="tool-btn ${state.target === "paper" ? "active" : ""}" id="btnTgtPaper">${state.testedPaper ? "✓ " : ""}🧻 靠近衛生紙屑</button>
                <button type="button" class="tool-btn ${state.target === "hair" ? "active" : ""}" id="btnTgtHair">${state.testedHair ? "✓ " : ""}💇 靠近長頭髮</button>
              </div>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn orange-action" id="btnRub41a">🧣 用布料來回摩擦 L 夾</button>
                <button type="button" class="tool-btn" id="btnDischarge41a">↺ 恢復電中性</button>
              </div>
              <div class="insight-pill ${state.rubbed ? "success" : ""}">
                ${state.rubbed
                  ? state.target === "paper"
                    ? "⚡ 摩擦後 L 夾獲得多餘電子帶負電（−），讓原本電中性的小紙屑產生靜電感應（近端帶正電）而被吸起！"
                    : "⚡ 帶負電的 L 夾靠近長頭髮，頭髮立刻被靜電吸引向上飄起來！"
                  : "目前 L 夾呈現「電中性」（正負電荷一樣多），靠近衛生紙屑或頭髮都不會產生吸引喔！"}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnNext41a" style="width:100%;margin-top:10px;" ${state.testedPaper && state.testedHair ? "" : "disabled"}>
                ${state.testedPaper && state.testedHair ? "前往靜電原理核對 →" : "請在摩擦狀態下分別測試「紙屑」與「頭髮」"}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.106 摩擦起電原理解密</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 布料與塑膠 L 夾摩擦起電時，實際發生轉移的是哪種粒子？
                  <select id="q41a1" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="proton" ${state.qMove === "proton" ? "selected" : ""}>原子核內的質子（帶正電）</option>
                    <option value="electron" ${state.qMove === "electron" ? "selected" : ""}>原子外圍的電子（帶負電）</option>
                  </select>
                </label>
                <label>(2) 衛生紙屑原本是電中性的，為什麼會被帶負電的 L 夾吸起來？
                  <select id="q41a2" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="induction" ${state.qAttract === "induction" ? "selected" : ""}>靜電感應使紙屑近端帶異性電（＋），異性電相吸且距離更近</option>
                    <option value="magnet" ${state.qAttract === "magnet" ? "selected" : ""}>塑膠夾具有磁鐵的磁力</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck41a" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 4-1 神奇的電荷！摩擦起電是「電子」轉移，不是質子移動喔！</div>`
                : `<div class="insight-pill warn">小提醒：原子核的質子動不了，摩擦起電一定是「電子」在轉移！</div>`
              ) : ""}
            </div>
          `;
        }

        const targetSvg = state.target === "paper"
          ? [140, 195, 250, 305, 360].map((px, i) => {
              const py = state.rubbed ? 140 + (i % 2) * 14 : 232 + (i % 2) * 6;
              return `<rect x="${px - 14}" y="${py}" width="28" height="14" rx="2" fill="#fbf9f3" stroke="#b8b0a0" transform="rotate(${state.rubbed ? (i - 2) * 14 : 0} ${px} ${py + 7})" />
                      ${state.rubbed ? `<text x="${px}" y="${py + 10}" text-anchor="middle" fill="#e16259" font-size="10" font-weight="900">+</text>` : ""}`;
            }).join("")
          : `<circle cx="260" cy="252" r="46" fill="#ffe0c2" stroke="#c99768" stroke-width="2" />
             ${[-42, -24, -8, 8, 24, 42].map((dx) => {
               const endY = state.rubbed ? 128 + Math.abs(dx) * 0.45 : 228;
               const ctrlX = 260 + dx * 1.1;
               return `<path d="M ${260 + dx} 214 Q ${ctrlX} ${(214 + endY) / 2} ${260 + dx * 0.85} ${endY}" fill="none" stroke="#2c221e" stroke-width="4" stroke-linecap="round" />`;
             }).join("")}
             <text x="260" y="264" text-anchor="middle" fill="#4a2c12" font-size="11" font-weight="900">同學頭髮</text>`;

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">靜電摩擦實驗台</span>
                  <span class="bench-premise">L 夾狀態：${state.rubbed ? "⚡ 帶負電（−）" : "電中性（0）"}</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 285" xmlns="http://www.w3.org/2000/svg">
                  <!-- L 型透明文件夾 -->
                  <rect x="92" y="54" width="336" height="54" rx="8" fill="${state.rubbed ? "rgba(94,196,232,0.38)" : "rgba(215,232,242,0.22)"}" stroke="${state.rubbed ? "#ffd84a" : "#9dc0d4"}" stroke-width="2.5" />
                  <text x="260" y="76" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">塑膠 L 型文件夾</text>
                  ${state.rubbed
                    ? [130, 182, 234, 286, 338, 390].map((cx) => `<text x="${cx}" y="99" text-anchor="middle" fill="#3cc6a3" font-size="14" font-weight="900">−</text>`).join("")
                    : `<text x="260" y="99" text-anchor="middle" fill="#b8d0de" font-size="11">＋ − ＋ −（正負相等，電中性）</text>`}

                  <!-- 桌面 -->
                  <rect x="34" y="252" width="452" height="18" rx="4" fill="#2c4454" />
                  ${targetSvg}
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        const bindClick = (id, fn) => { const el = container.querySelector(id); if (el) el.addEventListener("click", fn); };
        bindClick("#btnTgtPaper", () => { state.target = "paper"; if (state.rubbed) state.testedPaper = true; render(); });
        bindClick("#btnTgtHair", () => { state.target = "hair"; if (state.rubbed) state.testedHair = true; render(); });
        bindClick("#btnRub41a", () => {
          state.rubbed = true;
          if (state.target === "paper") state.testedPaper = true;
          else state.testedHair = true;
          render();
        });
        bindClick("#btnDischarge41a", () => { state.rubbed = false; render(); });
        bindClick("#btnNext41a", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q41a1");
        const q2 = container.querySelector("#q41a2");
        if (q1) q1.addEventListener("change", () => { state.qMove = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qAttract = q2.value; state.checked = false; });
        bindClick("#btnCheck41a", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
