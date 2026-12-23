/**
 * exp-2-3.js｜2-3 探究實作：站立互拉／推牆體驗（講義 P.46–47）
 * 手輕放牆面 / 輕推牆面 / 用力推牆面，體會牛頓第三運動定律（作用力與反作用力）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const LEVELS = [
    { id: "touch", label: "① 手輕放牆面", force: 0, recoil: 0, tip: "手只是輕觸牆面沒有施力（0 N），牆也不會對你施反作用力，身體維持原位。" },
    { id: "light", label: "② 輕輕推牆面", force: 15, recoil: 85, tip: "你向左推牆 15 N，牆同時向右推你 15 N，腳下穿滑輪就往後滑一小段！" },
    { id: "hard", label: "③ 用力推牆面", force: 35, recoil: 215, tip: "你向左用力推牆 35 N，牆也同時向右猛推你 35 N，身體立刻大幅向後彈開！" },
  ];

  SH.registerExperiment({
    id: "g9-1-exp-2-3",
    code: "CH2 · 2-3",
    title: "探究實作｜推牆體驗（作用力與反作用力）",
    subtitle: "對應講義 P.46–47｜體驗輕放、輕推與用力推牆的受力變化，歸納牛頓第三運動定律",

    mount(container, api) {
      const steps = ["1. 三段力道推牆體驗", "2. 講義第三定律性質核對"];
      const state = {
        step: 0,
        levelId: "touch",
        tested: { touch: true },
        qMag: "",    // equal
        qCancel: "", // no
        qObj: "",    // diff
        checked: false,
      };

      function checkDone() {
        const expOk = Object.keys(state.tested).length >= 3;
        const qOk = state.qMag === "equal" && state.qCancel === "no" && state.qObj === "diff";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const lv = LEVELS.find((x) => x.id === state.levelId) || LEVELS[0];
        const testedCount = Object.keys(state.tested).length;
        const qOk = state.qMag === "equal" && state.qCancel === "no" && state.qObj === "diff";
        const personX = 148 + lv.recoil;

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 依講義 P.46 順序操作三種推牆力道</div>
              <h3>觀察雙向力箭頭與身體後滑距離</h3>
              <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">
                ${LEVELS.map((item) => `
                  <button type="button" class="tool-btn ${state.levelId === item.id ? "active" : ""}" data-lv="${item.id}">
                    ${state.tested[item.id] ? "✓ " : ""}${item.label}（${item.force} N）
                  </button>
                `).join("")}
              </div>
              <div class="insight-pill">${lv.tip}</div>
              <button type="button" class="tool-btn teal-action" id="btnNext23" style="width:100%;margin-top:10px;" ${testedCount >= 3 ? "" : "disabled"}>
                ${testedCount >= 3 ? "前往第三定律性質核對 →" : `請依序體驗完 3 種力道（目前 ${testedCount}/3）`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.47 作用力與反作用力四大性質</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 手推牆的作用力與牆推手的反作用力，大小與方向關係為何？
                  <select id="q23a" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="equal" ${state.qMag === "equal" ? "selected" : ""}>大小相等、方向相反、在同一直線上</option>
                    <option value="bigger" ${state.qMag === "bigger" ? "selected" : ""}>牆比較重，所以牆推手的力比手推牆大</option>
                  </select>
                </label>
                <label>(2) 這一對力分別作用在誰身上？
                  <select id="q23b" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="same" ${state.qObj === "same" ? "selected" : ""}>都作用在同學自己身上</option>
                    <option value="diff" ${state.qObj === "diff" ? "selected" : ""}>分別作用在不同物體（牆面 vs. 同學的手）</option>
                  </select>
                </label>
                <label>(3) 既然大小相等、方向相反，這兩個力可以互相抵銷嗎？
                  <select id="q23c" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="yes" ${state.qCancel === "yes" ? "selected" : ""}>可以抵銷，所以人不會移動</option>
                    <option value="no" ${state.qCancel === "no" ? "selected" : ""}>不能抵銷！因為作用在不同物體上</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck23" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 2-3！記住關鍵口訣：「同時產生、同時消失、作用不同物體，絕不抵銷！」</div>`
                : `<div class="insight-pill warn">小提示：作用力在牆上、反作用力在你身上，不同物體的力無法抵銷喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">推牆互拉體驗工作台</span>
                  <span class="bench-premise">作用力 ＝ ${lv.force} N ｜ 反作用力 ＝ ${lv.force} N</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 285" xmlns="http://www.w3.org/2000/svg">
                  <!-- 堅固牆面 -->
                  <rect x="24" y="42" width="66" height="196" rx="4" fill="#9e5a47" stroke="#d49e8d" stroke-width="2" />
                  <text x="57" y="146" text-anchor="middle" fill="#fff" font-size="13" font-weight="900">牆壁</text>
                  <!-- 地板 -->
                  <rect x="24" y="238" width="472" height="24" rx="4" fill="#2e4a5b" />

                  <!-- 受力雙箭頭 -->
                  ${lv.force > 0 ? `
                    <line x1="126" y1="98" x2="${126 - lv.force * 1.4}" y2="98" stroke="#f28c38" stroke-width="5" stroke-linecap="round" />
                    <polygon points="${126 - lv.force * 1.4},91 ${114 - lv.force * 1.4},98 ${126 - lv.force * 1.4},105" fill="#f28c38" />
                    <text x="155" y="76" fill="#f28c38" font-size="11" font-weight="900">← 手推牆（作用力 ${lv.force} N）</text>

                    <line x1="126" y1="130" x2="${126 + lv.force * 2.2}" y2="130" stroke="#3cc6a3" stroke-width="5" stroke-linecap="round" />
                    <polygon points="${126 + lv.force * 2.2},123 ${138 + lv.force * 2.2},130 ${126 + lv.force * 2.2},137" fill="#3cc6a3" />
                    <text x="155" y="152" fill="#3cc6a3" font-size="11" font-weight="900">牆推手（反作用力 ${lv.force} N）→</text>
                  ` : `<text x="275" y="98" text-anchor="middle" fill="#b8d0de" font-size="12" font-weight="800">手輕放牆面（施力 0 N，反作用力 0 N）</text>`}

                  <!-- 學生與滑板 -->
                  <g transform="translate(${personX}, 178)">
                    <rect x="-22" y="48" width="44" height="7" rx="3" fill="#ffd84a" />
                    <circle cx="-14" cy="57" r="4" fill="#111" stroke="#fff" stroke-width="1" />
                    <circle cx="14" cy="57" r="4" fill="#111" stroke="#fff" stroke-width="1" />
                    <rect x="-15" y="-2" width="30" height="46" rx="10" fill="#5da9e9" stroke="#fff" stroke-width="2" />
                    <circle cx="0" cy="-16" r="13" fill="#ffe0c2" stroke="#fff" stroke-width="1.5" />
                    <!-- 伸手 -->
                    <line x1="-14" y1="10" x2="${lv.force === 0 ? -56 : -36}" y2="10" stroke="#ffe0c2" stroke-width="6" stroke-linecap="round" />
                    <text x="0" y="24" text-anchor="middle" fill="#fff" font-size="10" font-weight="900">我</text>
                  </g>
                </svg>
              </div>
              <div class="data-subcard">
                <div class="subcard-title"><span>雙色力箭頭對照</span><span>後滑距離：${lv.recoil} cm</span></div>
                <div class="legend-row">
                  <span><i class="dot orange"></i>作用力（手→牆）</span>
                  <span><i class="dot teal"></i>反作用力（牆→手）</span>
                </div>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-lv]").forEach((b) => {
          b.addEventListener("click", () => { state.levelId = b.dataset.lv; state.tested[state.levelId] = true; render(); });
        });
        const bn = container.querySelector("#btnNext23");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const bindSel = (id, key) => { const el = container.querySelector(id); if (el) el.addEventListener("change", () => { state[key] = el.value; state.checked = false; }); };
        bindSel("#q23a", "qMag");
        bindSel("#q23b", "qObj");
        bindSel("#q23c", "qCancel");
        const bc = container.querySelector("#btnCheck23");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
