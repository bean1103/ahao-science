/**
 * exp-7-2-b.js｜7-2 探究實作：四季變化──直射與斜射（講義 P.213）
 * 棉線固定手電筒與方格紙距離，切換 90°（直射）、60°、30°（斜射），比較光斑面積與單位面積受光能量
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const ANGLES = [
    { deg: 90, season: "夏季（垂直直射 90°）", area: 10, energy: 100, rx: 38, ry: 38, tip: "垂直直射（90°）：相同光束集中在最小圓形光斑（10 格），每格獲得的能量高達 100%，地表升溫最快（夏天炎熱）！" },
    { deg: 60, season: "春秋（中度斜射 60°）", area: 12, energy: 87, rx: 46, ry: 38, tip: "中度斜射（60°）：光斑拉長成橢圓形（約 12 格），每格分到的平均光能降至 87%，氣溫溫和！" },
    { deg: 30, season: "冬季（大幅斜射 30°）", area: 20, energy: 50, rx: 76, ry: 38, tip: "大幅斜射（30°）：光斑被拉長成兩倍大（20 格），相同能量被分散到兩倍面積，每格只剩 50%，因此冬天寒冷！" },
  ];

  SH.registerExperiment({
    id: "g9-1-exp-7-2-b",
    code: "CH7 · 7-2B",
    title: "探究實作｜四季變化（手電筒直射與斜射）",
    subtitle: "對應講義 P.213｜用棉線固定手電筒距離，改變入射角度觀察方格紙光斑面積與單位面積能量",

    mount(container, api) {
      const steps = ["1. 比較 90°、60°、30° 光斑面積", "2. 破除四季成因迷思核對"];
      const state = {
        step: 0,
        deg: 90,
        tested: { 90: true },
        qArea: "",   // larger_less
        qSeason: "", // tilt
        checked: false,
      };

      function checkDone() {
        const expOk = Object.keys(state.tested).length >= 3;
        const qOk = state.qArea === "larger_less" && state.qSeason === "tilt";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const info = ANGLES.find((a) => a.deg === state.deg) || ANGLES[0];
        const testedCount = Object.keys(state.tested).length;
        const qOk = state.qArea === "larger_less" && state.qSeason === "tilt";

        // 左側側面照射圖：手電筒沿半徑 115 的棉線移動
        const rad = (info.deg * Math.PI) / 180;
        const fx = 152 - Math.cos(rad) * 102;
        const fy = 228 - Math.sin(rad) * 102;

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 保持棉線長度不變，測試 3 種入射角</div>
              <h3>${info.season}</h3>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;">
                ${ANGLES.map((a) => `
                  <button type="button" class="tool-btn ${state.deg === a.deg ? "active" : ""}" data-deg="${a.deg}">
                    ${state.tested[a.deg] ? "✓ " : ""}${a.deg}°
                  </button>
                `).join("")}
              </div>
              <div class="bar-row">
                <span>亮區面積</span>
                <div class="bar-track"><div class="bar-fill orange" style="width:${(info.area / 20) * 100}%"></div></div>
                <span>${info.area} 格</span>
              </div>
              <div class="bar-row" style="margin-bottom:10px;">
                <span>單位能量</span>
                <div class="bar-track"><div class="bar-fill teal" style="width:${info.energy}%"></div></div>
                <span>${info.energy}%</span>
              </div>
              <div class="insight-pill">${info.tip}</div>
              <button type="button" class="tool-btn teal-action" id="btnNext72b" style="width:100%;margin-top:10px;" ${testedCount >= 3 ? "" : "disabled"}>
                ${testedCount >= 3 ? "前往四季成因核對 →" : `請測完 90°、60°、30° 全部角度（目前 ${testedCount}/3）`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.213 四季變化原理核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 同一支手電筒、相同距離下，光線越「斜射」方格紙時，照亮面積與單位面積能量如何變化？
                  <select id="q72b1" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="larger_less" ${state.qArea === "larger_less" ? "selected" : ""}>照亮面積「越大」，單位面積分到的能量「越少」</option>
                    <option value="smaller_more" ${state.qArea === "smaller_more" ? "selected" : ""}>照亮面積越小，單位面積能量越多</option>
                  </select>
                </label>
                <label>(2) 地球上產生春夏秋冬四季交替的「最主要原因」是什麼？
                  <select id="q72b2" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="dist" ${state.qSeason === "dist" ? "selected" : ""}>夏天地球離太陽比較近、冬天比較遠</option>
                    <option value="tilt" ${state.qSeason === "tilt" ? "selected" : ""}>地球自轉軸傾斜 23.5° 並繞太陽公轉，造成陽光直射與斜射角度隨季節改變</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck72b" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 7-2 四季變化！其實北半球冬天時地球反而離太陽較近，真正的關鍵是「直射 vs. 斜射」！</div>`
                : `<div class="insight-pill warn">小提醒：四季不是距離遠近造成的，而是「自轉軸傾斜 23.5°」造成陽光直射與斜射角度改變！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">手電筒棉線固定距離實驗台</span>
                  <span class="bench-premise">入射角 ${info.deg}° ｜ 單位光能 ${info.energy}%</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 278" xmlns="http://www.w3.org/2000/svg">
                  <!-- 左：側面入射光束與棉線 -->
                  <text x="145" y="30" text-anchor="middle" fill="#b8d0de" font-size="11" font-weight="800">側面視角（棉線固定距離）</text>
                  <polygon points="${fx.toFixed(1)},${fy.toFixed(1)} ${152 - info.rx * 0.55},228 ${152 + info.rx * 0.55},228" fill="rgba(255,216,74,${(0.18 + info.energy / 260).toFixed(2)})" />
                  <line x1="${fx.toFixed(1)}" y1="${fy.toFixed(1)}" x2="152" y2="228" stroke="#ffffff" stroke-width="1.5" stroke-dasharray="4 4" />
                  <circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="15" fill="#f28c38" stroke="#fff" stroke-width="2" />
                  <text x="${fx.toFixed(1)}" y="${(fy + 4).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="10" font-weight="900">🔦</text>
                  <rect x="42" y="228" width="218" height="14" rx="3" fill="#e8e2d5" />
                  <text x="152" y="258" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">仰角 ${info.deg}°</text>

                  <!-- 右：方格紙俯視亮區面積 -->
                  <text x="392" y="30" text-anchor="middle" fill="#b8d0de" font-size="11" font-weight="800">方格紙俯視亮區（${info.area} 格）</text>
                  <rect x="292" y="54" width="200" height="176" rx="8" fill="#f7f4ec" stroke="#89a0ad" stroke-width="2" />
                  ${Array.from({ length: 9 }).map((_, i) => `<line x1="${312 + i * 20}" y1="54" x2="${312 + i * 20}" y2="230" stroke="#d5cfc0" />`).join("")}
                  ${Array.from({ length: 8 }).map((_, i) => `<line x1="292" y1="${74 + i * 20}" x2="492" y2="${74 + i * 20}" stroke="#d5cfc0" />`).join("")}
                  <ellipse cx="392" cy="142" rx="${info.rx}" ry="${info.ry}" fill="rgba(242,140,56,${(0.28 + info.energy / 170).toFixed(2)})" stroke="#d96b1f" stroke-width="2.5" />
                  <text x="392" y="146" text-anchor="middle" fill="#4a2306" font-size="12" font-weight="900">${info.area} 格 · ${info.energy}%</text>
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-deg]").forEach((b) => {
          b.addEventListener("click", () => { state.deg = Number(b.dataset.deg); state.tested[state.deg] = true; render(); });
        });
        const bn = container.querySelector("#btnNext72b");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q72b1");
        const q2 = container.querySelector("#q72b2");
        if (q1) q1.addEventListener("change", () => { state.qArea = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qSeason = q2.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck72b");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
