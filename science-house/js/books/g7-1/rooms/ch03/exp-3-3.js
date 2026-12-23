/**
 * exp-3-3.js｜3-3 探究實作：光與光合作用（講義 P.74–75）
 * 學生依序操作：拆鋁箔 → 沸水軟化 → 酒精「隔水」加熱脫色（含直接加熱安全警報！）→ 熱水漂洗 → 滴碘液顯影
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-3-3",
    code: "CH3 · 3-3",
    title: "探究實作｜光與光合作用（葉片脫色 × 碘液顯影）",
    subtitle: "對應講義 P.74–75｜依序完成鋁箔遮光、沸水軟化、酒精隔水加熱、熱水漂洗與碘液檢測",

    mount(container, api) {
      const steps = ["1. 拆鋁箔與沸水軟化", "2. 酒精隔水加熱脫色", "3. 熱水漂洗與滴碘液", "4. 實驗紀錄與討論"];
      const state = {
        step: 0,
        foilRemoved: false,
        softened: false,
        fireWarn: false,
        decolored: false,
        rinsed: false,
        iodineTested: false,
        // 講義 P.75 問題核對
        qFoil: "",   // block_light
        qIodine: "", // starch_light
        qChecked: false,
      };

      function checkDone() {
        const ok = state.qFoil === "block_light" && state.qIodine === "starch_light";
        if (state.iodineTested && ok) {
          api.markComplete();
        }
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          if (
            idx <= state.step ||
            (idx === 1 && state.softened) ||
            (idx === 2 && state.decolored) ||
            (idx === 3 && state.iodineTested)
          ) {
            state.step = idx;
            render();
          }
        });

        // 葉片未遮光區與遮光區顏色狀態
        let exposedCol = "#3d9b5f";
        let coveredCol = "#5da874";
        if (state.decolored && !state.iodineTested) {
          exposedCol = "#ece5c8";
          coveredCol = "#f2edd8";
        } else if (state.iodineTested) {
          exposedCol = "#1f2747"; // 藍黑色（有澱粉）
          coveredCol = "#c28735"; // 黃褐色（無澱粉）
        }

        const alcCol = state.decolored ? "rgba(62, 168, 92, 0.72)" : "rgba(218, 238, 248, 0.35)";

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 拆鋁箔 ＋ 沸水軟化葉片（講義 P.74）</div>
              <h3>將照光一週的大花咸豐草／朱槿葉片拆開並軟化</h3>
              <p class="panel-desc">先取下包裹葉片中央的鋁箔，再放入沸水中加熱，破壞角質層與細胞膜讓葉片軟化。</p>
              <div class="choice-list">
                <button type="button" class="tool-btn ${state.foilRemoved ? "teal-action" : "orange-action"}" id="btnFoil" ${state.foilRemoved ? "disabled" : ""}>
                  ${state.foilRemoved ? "✓ 1. 已取下鋁箔（葉片仍呈綠色）" : "✂️ 1. 剪下葉片並取下鋁箔紙"}
                </button>
                <button type="button" class="tool-btn ${state.softened ? "teal-action" : "orange-action"}" id="btnSoft" ${!state.foilRemoved || state.softened ? "disabled" : ""}>
                  ${state.softened ? "✓ 2. 已於沸水中加熱軟化葉片" : "♨️ 2. 將葉片放入沸水中軟化"}
                </button>
              </div>
              ${state.softened ? `
                <button type="button" class="tool-btn teal-action" id="btnGoAlc" style="width:100%;margin-top:10px;">
                  前往步驟 2：用酒精溶出葉綠素 →
                </button>
              ` : ""}
            </div>
          `;
        } else if (state.step === 1) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 安全關鍵！酒精如何加熱脫色？</div>
              <h3>選擇正確的加熱方式洗掉葉綠素</h3>
              <p class="panel-desc">如果不洗掉葉綠素，綠色會蓋住等一下的碘液顏色。請問裝酒精的小燒杯該怎麼加熱？</p>
              <div class="choice-list">
                <button type="button" class="tool-btn" id="btnDirectFire">🔥 酒精燒杯直接放在酒精燈火上烤</button>
                <button type="button" class="tool-btn ${state.decolored ? "teal-action" : "orange-action"}" id="btnWaterBath" ${state.decolored ? "disabled" : ""}>
                  ${state.decolored ? "✓ 已完成酒精「隔水加熱」脫色！" : "♨️ 將酒精小燒杯放入大熱水燒杯「隔水加熱」"}
                </button>
              </div>
              ${state.fireWarn ? `<div class="insight-pill warn">🚨 危險警報！酒精易燃且沸點僅 78°C，嚴禁直接放在火上加熱！請改用「隔水加熱」（並備妥濕抹布）！</div>` : ""}
              ${state.decolored ? `
                <div class="insight-pill success">
                  觀察紀錄：酒精由<strong>無色 → 綠色</strong>（溶出葉綠素）；葉片由<strong>綠色 → 黃白色</strong>！
                </div>
                <button type="button" class="tool-btn teal-action" id="btnGoIod" style="width:100%;margin-top:10px;">
                  前往步驟 3：熱水漂洗與滴碘液顯影 →
                </button>
              ` : ""}
            </div>
          `;
        } else if (state.step === 2) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 3 · 熱水漂洗 → 滴加碘液</div>
              <h3>最後兩步，讓葉片澱粉「顯影」！</h3>
              <div class="choice-list">
                <button type="button" class="tool-btn ${state.rinsed ? "teal-action" : "orange-action"}" id="btnRinse" ${state.rinsed ? "disabled" : ""}>
                  ${state.rinsed ? "✓ 1. 已於熱水中漂洗（洗掉酒精並軟化）" : "💧 1. 取出葉片放入熱水中漂洗"}
                </button>
                <button type="button" class="tool-btn ${state.iodineTested ? "teal-action" : "orange-action"}" id="btnDropIod" ${!state.rinsed || state.iodineTested ? "disabled" : ""}>
                  ${state.iodineTested ? "✓ 2. 已平放玻璃片並滴上碘液！" : "🧪 2. 平放玻璃片，均勻滴上碘液"}
                </button>
              </div>
              ${state.iodineTested ? `
                <div class="insight-pill success">
                  顯影成功！<strong>未包鋁箔（有照光）變藍黑色</strong>，<strong>包鋁箔（無照光）維持黃褐色</strong>！
                </div>
                <button type="button" class="tool-btn teal-action" id="btnGoQ33" style="width:100%;margin-top:10px;">
                  前往步驟 4：完成講義 P.75 實驗討論 →
                </button>
              ` : ""}
            </div>
          `;
        } else {
          const ok = state.qFoil === "block_light" && state.qIodine === "starch_light";
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 4 · 講義 P.75 問題與討論核對</div>
              <p class="panel-desc" style="margin-bottom:5px;"><strong>(1) 請問用鋁箔紙包裹葉片的目的是什麼？</strong></p>
              <div class="choice-list" style="margin-bottom:10px;">
                <button type="button" class="choice-btn ${state.qFoil === "warm" ? "selected" : ""}" data-qf="warm">幫葉片保暖，加速光合作用</button>
                <button type="button" class="choice-btn ${state.qFoil === "block_light" ? "selected" : ""}" data-qf="block_light">阻擋和隔絕陽光，以對照觀察光照對葉片的影響</button>
              </div>
              <p class="panel-desc" style="margin-bottom:5px;"><strong>(2) 滴上碘液後，為何未包裹鋁箔的部位呈現藍黑色？</strong></p>
              <div class="choice-list" style="margin-bottom:10px;">
                <button type="button" class="choice-btn ${state.qIodine === "starch_light" ? "selected" : ""}" data-qi="starch_light">因為有光照進行光合作用產生澱粉，遇碘液呈藍黑色</button>
                <button type="button" class="choice-btn ${state.qIodine === "alc" ? "selected" : ""}" data-qi="alc">因為殘留的酒精讓葉片變成藍黑色</button>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck33" style="width:100%;">核對討論答案</button>
              ${state.qChecked ? (ok
                ? `<div class="insight-pill success">★ 恭喜通關 3-3 光與光合作用！第 3 章三座實驗台全部探索完成！</div>`
                : `<div class="insight-pill warn">再看一下左側顯影葉片：鋁箔是用來遮光對照，有照光的地方才能測出澱粉喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">${state.iodineTested ? "顯影完成：有光藍黑 vs. 遮光黃褐" : state.decolored ? "酒精隔水脫色完成" : "光與光合作用操作台"}</span>
                  <span class="bench-premise">大花咸豐草／朱槿 · 95% 酒精隔水加熱</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
                  <!-- 左側：葉片狀態特寫 -->
                  <rect x="24" y="28" width="252" height="248" rx="14" fill="rgba(255,255,255,0.08)" stroke="#3d6175" stroke-width="1.5" />
                  <text x="150" y="52" text-anchor="middle" fill="#e6f2f8" font-size="12" font-weight="800">葉片即時狀態（玻璃片俯視）</text>

                  <!-- 葉片外型 -->
                  <path d="M 150 76 C 215 96 232 184 150 232 C 68 184 85 96 150 76 Z" fill="${exposedCol}" stroke="#c8dce8" stroke-width="2" />
                  <!-- 中央鋁箔遮光條區域 -->
                  <rect x="92" y="132" width="116" height="44" rx="4" fill="${!state.foilRemoved ? "#bcc6cc" : coveredCol}" stroke="${!state.foilRemoved ? "#ffffff" : "rgba(255,255,255,0.35)"}" stroke-width="1.5" />
                  <!-- 葉脈線 -->
                  <line x1="150" y1="78" x2="150" y2="248" stroke="rgba(255,255,255,0.35)" stroke-width="2.5" />

                  <text x="150" y="158" text-anchor="middle" fill="${!state.foilRemoved ? "#1b2830" : state.iodineTested ? "#fff" : "#3a454d"}" font-size="11" font-weight="900">
                    ${!state.foilRemoved ? "鋁箔遮光區" : state.iodineTested ? "遮光區：黃褐（無澱粉）" : "原包裹鋁箔區"}
                  </text>
                  <text x="150" y="114" text-anchor="middle" fill="${state.decolored && !state.iodineTested ? "#3a454d" : "#fff"}" font-size="10" font-weight="800">
                    ${state.iodineTested ? "照光區：藍黑（有澱粉）" : "未包裹照光區"}
                  </text>

                  <!-- 右側：大小燒杯隔水加熱裝置 -->
                  <rect x="296" y="28" width="200" height="248" rx="14" fill="rgba(10,22,30,0.55)" stroke="#3d6175" stroke-width="1.5" />
                  <text x="396" y="52" text-anchor="middle" fill="#e6f2f8" font-size="12" font-weight="800">酒精隔水加熱裝置</text>
                  <!-- 大燒杯（500 mL 熱水） -->
                  <rect x="330" y="128" width="132" height="100" rx="6" fill="rgba(116,206,245,0.22)" />
                  <path d="M 326 100 L 326 226 Q 326 232 334 232 L 458 232 Q 466 232 466 226 L 466 100" fill="none" stroke="#c8dce8" stroke-width="3" />
                  <!-- 小燒杯（250 mL 酒精） -->
                  <rect x="364" y="142" width="64" height="72" rx="5" fill="${alcCol}" />
                  <path d="M 362 118 L 362 212 Q 362 216 368 216 L 424 216 Q 430 216 430 212 L 430 118" fill="none" stroke="#ffd84a" stroke-width="2.2" />
                  <text x="396" y="182" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">${state.decolored ? "綠色酒精" : "無色酒精"}</text>
                  <text x="396" y="256" text-anchor="middle" fill="#9bc0d6" font-size="10">外杯：熱水 ｜ 內杯：酒精</text>
                </svg>
              </div>

              <div class="data-subcard">
                <div class="subcard-title"><span>講義 P.75 顏色變化紀錄表</span><span>隔水加熱前後</span></div>
                <table class="mini-table" style="margin-top:4px;">
                  <thead><tr><th>觀察階段</th><th>酒精顏色</th><th>葉片（照光 / 遮光）</th></tr></thead>
                  <tbody>
                    <tr><td>隔水加熱前</td><td>無色</td><td>綠色 / 淡綠</td></tr>
                    <tr><td>隔水加熱後</td><td><strong>${state.decolored ? "綠色" : "待測"}</strong></td><td><strong>${state.decolored ? "黃白色 / 黃白色" : "待測"}</strong></td></tr>
                    <tr><td>加上碘液後</td><td>—</td><td><strong>${state.iodineTested ? "藍黑色 / 黃褐色" : "待測"}</strong></td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        // 事件綁定
        const bF = container.querySelector("#btnFoil");
        if (bF) bF.addEventListener("click", () => { state.foilRemoved = true; render(); });
        const bS = container.querySelector("#btnSoft");
        if (bS) bS.addEventListener("click", () => { state.softened = true; render(); });
        const bGA = container.querySelector("#btnGoAlc");
        if (bGA) bGA.addEventListener("click", () => { state.step = 1; render(); });

        const bDF = container.querySelector("#btnDirectFire");
        if (bDF) bDF.addEventListener("click", () => { state.fireWarn = true; render(); });
        const bWB = container.querySelector("#btnWaterBath");
        if (bWB) bWB.addEventListener("click", () => { state.fireWarn = false; state.decolored = true; render(); });
        const bGI = container.querySelector("#btnGoIod");
        if (bGI) bGI.addEventListener("click", () => { state.step = 2; render(); });

        const bR = container.querySelector("#btnRinse");
        if (bR) bR.addEventListener("click", () => { state.rinsed = true; render(); });
        const bDI = container.querySelector("#btnDropIod");
        if (bDI) bDI.addEventListener("click", () => { state.iodineTested = true; render(); });
        const bGQ = container.querySelector("#btnGoQ33");
        if (bGQ) bGQ.addEventListener("click", () => { state.step = 3; render(); });

        container.querySelectorAll("[data-qf]").forEach((btn) => {
          btn.addEventListener("click", () => { state.qFoil = btn.getAttribute("data-qf"); state.qChecked = false; render(); });
        });
        container.querySelectorAll("[data-qi]").forEach((btn) => {
          btn.addEventListener("click", () => { state.qIodine = btn.getAttribute("data-qi"); state.qChecked = false; render(); });
        });
        const bChk = container.querySelector("#btnCheck33");
        if (bChk) bChk.addEventListener("click", () => { state.qChecked = true; render(); });
      }

      render();
    },
  });
})(window);
