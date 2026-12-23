/**
 * exp-5-3-b.js｜5-3 探究實作：常見的礦物（講義 P.163–164）
 * 滑石（硬度 1）、方解石（硬度 3, CaCO3）、石英（硬度 7, SiO2）：
 * 操作指甲（2.5）、鐵釘（5）互相刻劃比較硬度，再滴加 0.1M 稀鹽酸觀察方解石產生 CO2 氣泡
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const MINERALS = {
    talc: {
      name: "滑石",
      mohs: 1,
      formula: "含水矽酸鎂",
      color: "#eae8df",
      nailRes: "會留下明顯刮痕＋滑膩粉末（比指甲軟）",
      ironRes: "輕鬆刻出深刮痕（比鐵釘軟）",
      acidRes: "無明顯反應（不會冒氣泡）",
      bubble: false,
      nailScratch: true,
      ironScratch: true,
    },
    calcite: {
      name: "方解石",
      mohs: 3,
      formula: "CaCO₃（碳酸鈣）",
      color: "#d9ecf5",
      nailRes: "指甲刻不動（比指甲硬）",
      ironRes: "鐵釘可刻出刮痕（比鐵釘軟）",
      acidRes: "⚡ 劇烈冒出大量氣泡（產生二氧化碳 CO₂）！",
      bubble: true,
      nailScratch: false,
      ironScratch: true,
    },
    quartz: {
      name: "石英",
      mohs: 7,
      formula: "SiO₂（二氧化矽）",
      color: "#f5eef8",
      nailRes: "指甲完全刻不動（比指甲硬）",
      ironRes: "鐵釘也刻不動，反而鐵釘留金屬痕（比鐵釘硬！）",
      acidRes: "無明顯反應（不會冒氣泡）",
      bubble: false,
      nailScratch: false,
      ironScratch: false,
    },
  };

  SH.registerExperiment({
    id: "g9-1-exp-5-3-b",
    code: "CH5 · 5-3B",
    title: "探究實作｜常見的礦物（硬度刻劃 × 滴鹽酸檢驗）",
    subtitle: "對應講義 P.163–164｜用指甲、鐵釘與 0.1M 稀鹽酸檢驗滑石、方解石與石英的特性",

    mount(container, api) {
      const steps = ["1. 三礦物硬度與滴酸實測", "2. 講義礦物鑑定核對"];
      const state = {
        step: 0,
        mineral: "talc", // talc | calcite | quartz
        tool: "none",    // none | nail | iron | acid
        tested: {},      // `${mineral}-${tool}`
        qOrder: "",      // q_c_t
        qAcid: "",       // calcite_co2
        checked: false,
      };

      function testedCount() { return Object.keys(state.tested).length; }

      function checkDone() {
        const expOk =
          state.tested["talc-nail"] &&
          state.tested["calcite-iron"] &&
          state.tested["calcite-acid"] &&
          state.tested["quartz-iron"];
        const qOk = state.qOrder === "q_c_t" && state.qAcid === "calcite_co2";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const m = MINERALS[state.mineral];
        const readyNext =
          state.tested["talc-nail"] &&
          state.tested["calcite-iron"] &&
          state.tested["calcite-acid"] &&
          state.tested["quartz-iron"];
        const qOk = state.qOrder === "q_c_t" && state.qAcid === "calcite_co2";

        const resText =
          state.tool === "nail"
            ? `💅 指甲（硬度 2.5）刻劃【${m.name}】：${m.nailRes}`
            : state.tool === "iron"
              ? `🔩 鐵釘（硬度 5.0）刻劃【${m.name}】：${m.ironRes}`
              : state.tool === "acid"
                ? `🧪 滴加 0.1M 稀鹽酸於【${m.name}】：${m.acidRes}`
                : `已放上【${m.name}】標本，請選擇下方工具進行刻劃或滴稀鹽酸檢驗！`;

        const showScratch = (state.tool === "nail" && m.nailScratch) || (state.tool === "iron" && m.ironScratch);
        const showBubble = state.tool === "acid" && m.bubble;

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 切換 3 種礦物並操作 3 種檢驗工具</div>
              <h3>目前礦物：💎 ${m.name}（${m.formula}）</h3>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px;">
                ${Object.keys(MINERALS).map((k) => `
                  <button type="button" class="tool-btn ${state.mineral === k ? "active" : ""}" data-min="${k}">
                    ${MINERALS[k].name}
                  </button>
                `).join("")}
              </div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;">
                <button type="button" class="tool-btn ${state.tool === "nail" ? "active" : ""}" data-tool="nail" style="font-size:12px;">${state.tested[state.mineral + "-nail"] ? "✓ " : ""}💅 指甲刻劃</button>
                <button type="button" class="tool-btn ${state.tool === "iron" ? "active" : ""}" data-tool="iron" style="font-size:12px;">${state.tested[state.mineral + "-iron"] ? "✓ " : ""}🔩 鐵釘刻劃</button>
                <button type="button" class="tool-btn orange-action ${state.tool === "acid" ? "active" : ""}" data-tool="acid" style="font-size:12px;">${state.tested[state.mineral + "-acid"] ? "✓ " : ""}🧪 滴稀鹽酸</button>
              </div>
              <div class="insight-pill ${showBubble ? "success" : ""}">${resText}</div>
              <button type="button" class="tool-btn teal-action" id="btnNext53b" style="width:100%;margin-top:10px;" ${readyNext ? "" : "disabled"}>
                ${readyNext ? "前往礦物硬度與酸檢核對 →" : `請至少測完滑石指甲、方解石鐵釘＆滴酸、石英鐵釘（已測 ${testedCount()}/9）`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.164 常見礦物結論核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 根據刻劃結果，三種礦物的硬度由「硬到軟」排序為？
                  <select id="q53b1" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="q_c_t" ${state.qOrder === "q_c_t" ? "selected" : ""}>石英（7）＞ 方解石（3）＞ 滑石（1）</option>
                    <option value="t_c_q" ${state.qOrder === "t_c_q" ? "selected" : ""}>滑石 ＞ 方解石 ＞ 石英</option>
                  </select>
                </label>
                <label>(2) 滴加稀鹽酸會冒出氣泡的是哪種礦物？產生的氣體為何？
                  <select id="q53b2" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="calcite_co2" ${state.qAcid === "calcite_co2" ? "selected" : ""}>方解石（CaCO₃），產生二氧化碳（CO₂）氣泡</option>
                    <option value="quartz_o2" ${state.qAcid === "quartz_o2" ? "selected" : ""}>石英（SiO₂），產生氧氣</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck53b" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 5-3 常見的礦物！莫氏硬度：石英(7)＞鐵釘(5)＞方解石(3)＞指甲(2.5)＞滑石(1)！</div>`
                : `<div class="insight-pill warn">對照剛剛的實驗：鐵釘刻不動石英、但刻得動方解石；而且只有方解石滴稀鹽酸會冒 CO₂ 氣泡！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">礦物硬度與化學檢驗台</span>
                  <span class="bench-premise">莫氏硬度：${m.mohs}</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 280" xmlns="http://www.w3.org/2000/svg">
                  <!-- 標本托盤 -->
                  <ellipse cx="260" cy="216" rx="145" ry="26" fill="#2c4959" stroke="#6d93a8" stroke-width="2" />
                  <!-- 礦物晶體 -->
                  <polygon points="180,206 205,126 268,108 332,138 342,206" fill="${m.color}" stroke="#89a0ad" stroke-width="3" />
                  <text x="260" y="176" text-anchor="middle" fill="#172b3a" font-size="16" font-weight="900">${m.name}</text>

                  <!-- 刮痕視覺 -->
                  ${showScratch ? `<path d="M 218 144 L 302 156 M 224 152 L 295 163" stroke="#d9534f" stroke-width="3.5" stroke-linecap="round" />` : ""}
                  <!-- 工具提示 -->
                  ${state.tool === "nail" ? `<text x="260" y="70" text-anchor="middle" fill="#ffd84a" font-size="13" font-weight="900">💅 指甲（硬度 2.5）刻劃測試中 → ${m.nailScratch ? "留下刮痕！" : "完全刻不動！"}</text>` : ""}
                  ${state.tool === "iron" ? `<text x="260" y="70" text-anchor="middle" fill="#ffd84a" font-size="13" font-weight="900">🔩 鐵釘（硬度 5.0）刻劃測試中 → ${m.ironScratch ? "留下刮痕！" : "完全刻不動！"}</text>` : ""}
                  ${state.tool === "acid" ? `
                    <text x="260" y="64" text-anchor="middle" fill="#3cc6a3" font-size="13" font-weight="900">🧪 滴加 0.1M 稀鹽酸（HCl）</text>
                    <circle cx="260" cy="94" r="6" fill="#7ee3bd" />
                    ${showBubble ? `
                      <circle cx="236" cy="120" r="6" fill="none" stroke="#fff" stroke-width="2" />
                      <circle cx="255" cy="108" r="8" fill="none" stroke="#fff" stroke-width="2" />
                      <circle cx="276" cy="118" r="7" fill="none" stroke="#fff" stroke-width="2" />
                      <circle cx="290" cy="104" r="5" fill="none" stroke="#fff" stroke-width="2" />
                      <text x="260" y="256" text-anchor="middle" fill="#ffd84a" font-size="13" font-weight="900">🫧 嘶嘶冒泡！釋出大量二氧化碳（CO₂）氣體！</text>
                    ` : `<text x="260" y="256" text-anchor="middle" fill="#b8d0de" font-size="12" font-weight="800">液滴靜靜滑落，無氣泡產生。</text>`}
                  ` : ""}
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-min]").forEach((b) => {
          b.addEventListener("click", () => { state.mineral = b.dataset.min; state.tool = "none"; render(); });
        });
        container.querySelectorAll("[data-tool]").forEach((b) => {
          b.addEventListener("click", () => {
            state.tool = b.dataset.tool;
            state.tested[`${state.mineral}-${state.tool}`] = true;
            render();
          });
        });
        const bn = container.querySelector("#btnNext53b");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q53b1");
        const q2 = container.querySelector("#q53b2");
        if (q1) q1.addEventListener("change", () => { state.qOrder = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qAcid = q2.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck53b");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
