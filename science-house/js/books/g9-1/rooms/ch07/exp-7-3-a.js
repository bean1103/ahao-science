/**
 * exp-7-3-a.js｜7-3 探究實作：月相變化（黑黃球公轉實驗，講義 P.222–223）
 * 黃半面永遠朝向太陽（右側），月球逆時針繞地球公轉，觀察初一（新月）、初八（上弦月）、十五（滿月）、二十三（下弦月）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const PHASES = [
    { id: "d1", day: "農曆初一", name: "新月（朔）", ang: 0, tip: "月球在太陽與地球中間！地球面向月球的是「全黑的暗面」，所以幾乎看不見月亮！" },
    { id: "d8", day: "農曆初七、八", name: "上弦月", ang: 270, tip: "月球公轉到太陽與地球呈 90°！從北半球台灣看，亮面在「右半邊（西側）」，口訣：上弦右亮！" },
    { id: "d15", day: "農曆十五", name: "滿月（望）", ang: 180, tip: "地球在太陽與月球中間！地球正好完整看見月球被太陽照亮的「全黃亮面」，就是圓圓的滿月！" },
    { id: "d23", day: "農曆廿二、三", name: "下弦月", ang: 90, tip: "月球轉到最後四分之一圈！從台灣看，亮面在「左半邊（東側）」，口訣：下弦左亮！" },
  ];

  SH.registerExperiment({
    id: "g9-1-exp-7-3-a",
    code: "CH7 · 7-3A",
    title: "探究實作｜月相變化（黑黃球公轉觀察台）",
    subtitle: "對應講義 P.222–223｜固定黃半面朝向太陽逆時針公轉，對照太空視角與地球抬頭看到的月相",

    mount(container, api) {
      const steps = ["1. 逆時針公轉觀測四大月相", "2. 講義月相規律核對"];
      const state = {
        step: 0,
        pid: "d1",
        tested: { d1: true },
        qWhy: "",    // pos
        qWax: "",    // right
        checked: false,
      };

      function checkDone() {
        const expOk = Object.keys(state.tested).length >= 4;
        const qOk = state.qWhy === "pos" && state.qWax === "right";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function renderEarthViewMoon(pid) {
        if (pid === "d1") {
          return `<circle cx="412" cy="146" r="46" fill="#182430" stroke="#536d80" stroke-width="2" />
                  <text x="412" y="150" text-anchor="middle" fill="#8ca3b5" font-size="11" font-weight="800">全暗不可見</text>`;
        }
        if (pid === "d8") {
          return `<circle cx="412" cy="146" r="46" fill="#182430" stroke="#536d80" stroke-width="2" />
                  <path d="M 412 100 A 46 46 0 0 1 412 192 Z" fill="#ffd84a" />`;
        }
        if (pid === "d15") {
          return `<circle cx="412" cy="146" r="46" fill="#ffd84a" stroke="#fff" stroke-width="2" />`;
        }
        return `<circle cx="412" cy="146" r="46" fill="#182430" stroke="#536d80" stroke-width="2" />
                <path d="M 412 100 A 46 46 0 0 0 412 192 Z" fill="#ffd84a" />`;
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const ph = PHASES.find((p) => p.id === state.pid) || PHASES[0];
        const testedCount = Object.keys(state.tested).length;
        const qOk = state.qWhy === "pos" && state.qWax === "right";

        const rad = (ph.ang * Math.PI) / 180;
        const mx = 165 + Math.cos(rad) * 84;
        const my = 148 + Math.sin(rad) * 84;

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 黑黃球黃面恆朝向太陽（右側），逆時針公轉</div>
              <h3>${ph.day}｜${ph.name}</h3>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                ${PHASES.map((p) => `
                  <button type="button" class="tool-btn ${state.pid === p.id ? "active" : ""}" data-pid="${p.id}" style="font-size:12px;">
                    ${state.tested[p.id] ? "✓ " : ""}${p.day} ${p.name.slice(0, 2)}
                  </button>
                `).join("")}
              </div>
              <div class="insight-pill">${ph.tip}</div>
              <button type="button" class="tool-btn teal-action" id="btnNext73a" style="width:100%;margin-top:10px;" ${testedCount >= 4 ? "" : "disabled"}>
                ${testedCount >= 4 ? "前往月相觀念核對 →" : `請依序觀測 4 個關鍵農曆日期（目前 ${testedCount}/4）`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.223 月相成因核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 月亮每天出現陰晴圓缺（月相變化）的主要原因是什麼？
                  <select id="q73a1" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="shadow" ${state.qWhy === "shadow" ? "selected" : ""}>地球的影子每天擋住月亮</option>
                    <option value="pos" ${state.qWhy === "pos" ? "selected" : ""}>月球繞地球公轉，日、地、月相對位置改變，使我們看見月球受光面的比例不同</option>
                  </select>
                </label>
                <label>(2) 在北半球台灣觀測農曆初七、八的「上弦月」，發亮的是月亮的哪半邊？
                  <select id="q73a2" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="right" ${state.qWax === "right" ? "selected" : ""}>右半邊亮（西側亮）</option>
                    <option value="left" ${state.qWax === "left" ? "selected" : ""}>左半邊亮（東側亮）</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck73a" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 7-3 月相變化！千萬別把月相變化誤以為是地球影子造成的喔！</div>`
                : `<div class="insight-pill warn">小提醒：地球影子造成的是偶爾發生的「月食」，每天的月相變化是「日地月相對位置改變」；上弦月右半亮！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">黑黃球太空俯視 × 地球觀測雙視窗</span>
                  <span class="bench-premise">${ph.day} · ${ph.name}</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 282" xmlns="http://www.w3.org/2000/svg">
                  <!-- 左：太空俯視（太陽光由右射來） -->
                  <text x="165" y="24" text-anchor="middle" fill="#b8d0de" font-size="11" font-weight="800">太空北極俯視（太陽光 ←）</text>
                  <circle cx="165" cy="148" r="84" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2" stroke-dasharray="5 5" />
                  <!-- 地球 -->
                  <circle cx="165" cy="148" r="22" fill="#2c5f8a" stroke="#9ed2e8" stroke-width="2" />
                  <path d="M 165 126 A 22 22 0 0 1 165 170 Z" fill="#5da9e9" />
                  <text x="165" y="152" text-anchor="middle" fill="#fff" font-size="10" font-weight="900">地球</text>
                  <!-- 太陽光線指示 -->
                  <text x="292" y="138" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">☀️ 太陽</text>
                  <text x="292" y="154" text-anchor="middle" fill="#ffd84a" font-size="10" font-weight="800">← 平行光</text>
                  <!-- 黑黃球（永遠右半黃、左半黑！） -->
                  <g transform="translate(${mx.toFixed(1)}, ${my.toFixed(1)})">
                    <circle cx="0" cy="0" r="16" fill="#182430" stroke="#fff" stroke-width="2" />
                    <path d="M 0 -16 A 16 16 0 0 1 0 16 Z" fill="#ffd84a" />
                  </g>
                  <!-- 地球視線 -->
                  <line x1="165" y1="148" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#3cc6a3" stroke-width="2" stroke-dasharray="4 3" />

                  <!-- 右：地球上看到的月相 -->
                  <rect x="334" y="42" width="156" height="214" rx="12" fill="rgba(8,18,28,0.85)" stroke="#4c748c" stroke-width="2" />
                  <text x="412" y="68" text-anchor="middle" fill="#7ee3bd" font-size="11" font-weight="900">👀 台灣抬頭看月亮</text>
                  ${renderEarthViewMoon(ph.id)}
                  <text x="412" y="224" text-anchor="middle" fill="#ffd84a" font-size="13" font-weight="900">${ph.name}</text>
                  <text x="412" y="242" text-anchor="middle" fill="#b8d0de" font-size="10">${ph.day}</text>
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-pid]").forEach((b) => {
          b.addEventListener("click", () => { state.pid = b.dataset.pid; state.tested[state.pid] = true; render(); });
        });
        const bn = container.querySelector("#btnNext73a");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q73a1");
        const q2 = container.querySelector("#q73a2");
        if (q1) q1.addEventListener("change", () => { state.qWhy = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qWax = q2.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck73a");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
