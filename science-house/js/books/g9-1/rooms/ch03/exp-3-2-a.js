/**
 * exp-3-2-a.js｜3-2 探究實作：動能大驚奇──影響物體動能大小的因素（講義 P.79–80）
 * 3 組課本撞擊手掌對照實驗（同高比輕重、同重同高比自由/加速落下、同重比低高），歸納動能與質量、速率的關係
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const SCENES = [
    {
      id: "mass",
      name: "情境 1｜同高度比質量",
      left: { title: "薄講義（0.3 kg）", h: 50, v: 3.1, ek: 1.4, color: "#5ec4e8", thick: 12 },
      right: { title: "厚精裝書（0.9 kg）", h: 50, v: 3.1, ek: 4.3, color: "#e67d28", thick: 28 },
      obs: "同樣從 50 cm 落下（撞擊速率相同），較重的厚精裝書打在手上明顯更痛 → 質量越大，動能越大！",
    },
    {
      id: "speed",
      name: "情境 2｜同重同高比速率",
      left: { title: "自由落下（初速 0）", h: 50, v: 3.1, ek: 2.4, color: "#3cc6a3", thick: 20 },
      right: { title: "用力下拋（高速）", h: 50, v: 6.2, ek: 9.6, color: "#e16259", thick: 20 },
      obs: "同一本書從同高度落下，用力往下加速拋出時速率變 2 倍，撞擊能量暴增 4 倍 → 速率越快，動能越大！",
    },
    {
      id: "height",
      name: "情境 3｜同重比不同高度",
      left: { title: "20 cm 落下", h: 20, v: 2.0, ek: 1.0, color: "#79a8d8", thick: 20 },
      right: { title: "60 cm 落下", h: 60, v: 3.4, ek: 3.0, color: "#f28c38", thick: 20 },
      obs: "高度越高，落到手掌時的瞬間速率越快，因此撞擊手掌的動能也越大！",
    },
  ];

  SH.registerExperiment({
    id: "g9-1-exp-3-2-a",
    code: "CH3 · 3-2A",
    title: "探究實作｜動能大驚奇（課本撞手實驗）",
    subtitle: "對應講義 P.79–80｜操作 3 組課本撞擊手掌對照情境，探究質量與速率如何決定動能大小",

    mount(container, api) {
      const steps = ["1. 操作 3 組課本撞擊對照", "2. 歸納動能影響因素"];
      const state = {
        step: 0,
        sceneId: "mass",
        dropped: false,
        tested: {},
        qFactors: "", // mv
        qDouble: "",  // 4x
        checked: false,
      };

      function checkDone() {
        const expOk = Object.keys(state.tested).length >= 3;
        const qOk = state.qFactors === "mv" && state.qDouble === "4x";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const sc = SCENES.find((s) => s.id === state.sceneId) || SCENES[0];
        const testedCount = Object.keys(state.tested).length;
        const qOk = state.qFactors === "mv" && state.qDouble === "4x";

        const bookY = (h) => (state.dropped ? 196 : 164 - h * 1.7);

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 依序測試講義 P.79–80 三組對照情境</div>
              <h3>${sc.name}</h3>
              <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">
                ${SCENES.map((s) => `
                  <button type="button" class="tool-btn ${state.sceneId === s.id ? "active" : ""}" data-sc="${s.id}" style="font-size:12px;">
                    ${state.tested[s.id] ? "✓ " : ""}${s.name}
                  </button>
                `).join("")}
              </div>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn orange-action" id="btnDrop32a">⬇️ 雙手同時放開落書</button>
                <button type="button" class="tool-btn" id="btnReset32a">↺ 舉回起點</button>
              </div>
              <div class="insight-pill ${state.dropped ? "success" : ""}">
                ${state.dropped ? sc.obs : "點擊「雙手同時放開落書」，比較左右兩手感受到的撞擊動能大小！"}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnNext32a" style="width:100%;margin-top:10px;" ${testedCount >= 3 ? "" : "disabled"}>
                ${testedCount >= 3 ? "前往歸納動能公式 →" : `請實測全部 3 組情境（目前 ${testedCount}/3）`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.80 動能結論核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 綜合三組實驗，影響物體「動能」大小的兩大因素為何？
                  <select id="q32a1" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="mv" ${state.qFactors === "mv" ? "selected" : ""}>物體的「質量 m」與「速率 v」</option>
                    <option value="color" ${state.qFactors === "color" ? "selected" : ""}>課本的顏色與頁數</option>
                  </select>
                </label>
                <label>(2) 同質量物體，當速率變為原來的 2 倍時（Ek = ½mv²），動能變為原來的幾倍？
                  <select id="q32a2" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="2x" ${state.qDouble === "2x" ? "selected" : ""}>2 倍</option>
                    <option value="4x" ${state.qDouble === "4x" ? "selected" : ""}>4 倍（與速率的平方成正比！）</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck32a" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 3-2 動能大驚奇！這也是為什麼高速行駛的砂石車（質量大＋速率快）煞車距離極長！</div>`
                : `<div class="insight-pill warn">對照情境 2 數據：速率變 2 倍時，動能從 2.4 J 暴增為 9.6 J（4 倍）喔！</div>`
              ) : ""}
            </div>
          `;
        }

        const renderSide = (cx, item) => {
          const y = bookY(item.h);
          return `
            <text x="${cx}" y="30" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">${item.title}</text>
            <line x1="${cx}" y1="42" x2="${cx}" y2="216" stroke="rgba(255,255,255,0.16)" stroke-dasharray="4 4" />
            <rect x="${cx - 48}" y="${y - item.thick}" width="96" height="${item.thick}" rx="4" fill="${item.color}" stroke="#fff" stroke-width="2" />
            <rect x="${cx - 42}" y="216" width="84" height="18" rx="9" fill="#ffe0c2" stroke="#c99768" stroke-width="2" />
            <text x="${cx}" y="229" text-anchor="middle" fill="#4a2c12" font-size="10" font-weight="900">受試手掌</text>
            ${state.dropped ? `<text x="${cx}" y="260" text-anchor="middle" fill="#ffd84a" font-size="12" font-weight="900">撞擊動能：${item.ek} J（v=${item.v} m/s）</text>` : `<text x="${cx}" y="260" text-anchor="middle" fill="#b8d0de" font-size="11">高度 ${item.h} cm 待命</text>`}
          `;
        };

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">雙手對照落書工作台</span>
                  <span class="bench-premise">Ek = ½ m v²</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 280" xmlns="http://www.w3.org/2000/svg">
                  <line x1="260" y1="20" x2="260" y2="265" stroke="rgba(255,255,255,0.15)" stroke-dasharray="6 4" />
                  ${renderSide(130, sc.left)}
                  ${renderSide(390, sc.right)}
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-sc]").forEach((b) => {
          b.addEventListener("click", () => { state.sceneId = b.dataset.sc; state.dropped = false; render(); });
        });
        const bd = container.querySelector("#btnDrop32a");
        if (bd) bd.addEventListener("click", () => { state.dropped = true; state.tested[state.sceneId] = true; render(); });
        const br = container.querySelector("#btnReset32a");
        if (br) br.addEventListener("click", () => { state.dropped = false; render(); });
        const bn = container.querySelector("#btnNext32a");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q32a1");
        const q2 = container.querySelector("#q32a2");
        if (q1) q1.addEventListener("change", () => { state.qFactors = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qDouble = q2.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck32a");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
