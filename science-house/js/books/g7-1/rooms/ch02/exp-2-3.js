/**
 * exp-2-3.js｜2-3 探究實作：醃蘿蔔（講義 P.40–41）
 * 學生親手操作：鑽芯器取樣、電子秤量初重、放入 4 組環境（無／食鹽／清水／食鹽水）、靜置 20 分鐘、鑷子夾起實測與微觀透視
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-2-3",
    code: "CH2 · 2-3",
    title: "探究實作｜醃蘿蔔（水分進出細胞與滲透作用）",
    subtitle: "對應講義 P.40–41｜操作鑽芯器、電子秤與 4 組環境對照，靜置 20 分鐘觀察蘿蔔變化",

    mount(container, api) {
      const steps = ["1. 取樣與放入四組環境", "2. 靜置 20 分鐘與秤重", "3. 細胞微觀透視", "4. 實驗結論核對"];

      const groups = [
        { id: "dish1", title: "培養皿 1", varLabel: "無（對照）", color: "#9eb8c7", containerType: "dish" },
        { id: "dish2", title: "培養皿 2", varLabel: "加食鹽", color: "#f28c38", containerType: "dish" },
        { id: "beaker1", title: "燒杯 1", varLabel: "加清水", color: "#3cc6a3", containerType: "beaker" },
        { id: "beaker2", title: "燒杯 2", varLabel: "加食鹽水", color: "#e6735a", containerType: "beaker" },
      ];

      const state = {
        step: 0,
        cored: false,
        placed: false,
        minutes: 0, // 0 ~ 20
        inspected: "beaker1",
        microView: "water", // water | salt
        // 講義 P.41 實驗結論填空
        cWater: "",     // 水分
        cWaterEnv: "",  // less_water (水相對少的環境)
        cSaltEnv: "",   // more_salt (食鹽相對多的環境)
        cChecked: false,
      };

      function getGroupState(id) {
        const p = state.minutes / 20; // 0 -> 1
        if (id === "dish1") {
          return {
            mass: Number((5.0 - 0.1 * p).toFixed(1)),
            bend: 0,
            feel: p < 0.5 ? "硬挺（尚未變化）" : "幾乎沒變（表面略乾）",
            scale: 1,
          };
        }
        if (id === "dish2") {
          return {
            mass: Number((5.0 - 1.3 * p).toFixed(1)),
            bend: p * 22,
            feel: p < 0.3 ? "表面開始冒小水珠" : "明顯變軟、盤底滲出許多水！",
            scale: 1 - 0.16 * p,
          };
        }
        if (id === "beaker1") {
          return {
            mass: Number((5.0 + 0.5 * p).toFixed(1)),
            bend: 0,
            feel: p < 0.3 ? "逐漸吸水" : "變硬、飽滿有彈性（一折就脆斷）",
            scale: 1 + 0.08 * p,
          };
        }
        return {
          mass: Number((5.0 - 1.1 * p).toFixed(1)),
          bend: p * 20,
          feel: p < 0.3 ? "邊緣微軟" : "萎縮變軟、可輕鬆彎曲！",
          scale: 1 - 0.14 * p,
        };
      }

      function checkDone() {
        const ok = state.cWater === "water" && state.cWaterEnv === "less_water" && state.cSaltEnv === "more_salt";
        if (ok && state.minutes >= 20) {
          api.markComplete();
        }
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          if (idx <= state.step || (idx === 1 && state.placed) || (idx >= 2 && state.minutes >= 20)) {
            state.step = idx;
            render();
          }
        });

        let leftSvg = "";
        let subcardHtml = "";
        let rightHtml = "";

        if (state.step === 0 || state.step === 1) {
          const curInfo = getGroupState(state.inspected);
          const curMeta = groups.find((g) => g.id === state.inspected);

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">${state.step === 0 ? "步驟 1 · 準備 4 組白蘿蔔" : `步驟 2 · 靜置計時：${state.minutes} / 20 分鐘`}</span>
              <span class="bench-premise">鑽芯器取樣 · 初始皆 5.0 g · 同大小</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
              <rect x="18" y="242" width="484" height="16" rx="4" fill="#325063" />

              ${groups.map((g, idx) => {
                const x = 34 + idx * 120;
                const st = getGroupState(g.id);
                const selected = state.step === 1 && state.inspected === g.id;
                const w = Math.round(52 * st.scale);
                const h = Math.round(18 * st.scale);
                const bend = st.bend;

                return `
                  <g data-pickg="${g.id}" style="cursor:${state.step === 1 ? "pointer" : "default"};">
                    ${selected ? `<rect x="${x - 8}" y="58" width="106" height="232" rx="12" fill="rgba(255,216,74,0.12)" stroke="#ffd84a" stroke-width="2" stroke-dasharray="5 4" />` : ""}

                    ${g.containerType === "dish" ? `
                      <!-- 培養皿 -->
                      ${g.id === "dish2" && state.placed && state.minutes > 4 ? `<ellipse cx="${x + 45}" cy="234" rx="${22 + state.minutes}" ry="6" fill="rgba(140,218,245,0.55)" />` : ""}
                      <path d="M ${x + 6} 214 L ${x + 6} 236 Q ${x + 6} 242 ${x + 14} 242 L ${x + 76} 242 Q ${x + 84} 242 ${x + 84} 236 L ${x + 84} 214" fill="none" stroke="#c8dce8" stroke-width="3" />
                      ${g.id === "dish2" && state.placed ? `
                        <circle cx="${x + 26}" cy="234" r="2.2" fill="#fff" />
                        <circle cx="${x + 42}" cy="236" r="2.2" fill="#fff" />
                        <circle cx="${x + 62}" cy="234" r="2.2" fill="#fff" />
                      ` : ""}
                    ` : `
                      <!-- 燒杯 -->
                      <rect x="${x + 10}" y="156" width="70" height="84" rx="4" fill="${g.id === "beaker1" ? "rgba(116,214,242,0.36)" : "rgba(242,188,122,0.36)"}" />
                      <path d="M ${x + 8} 122 L ${x + 8} 236 Q ${x + 8} 242 ${x + 14} 242 L ${x + 76} 242 Q ${x + 82} 242 ${x + 82} 236 L ${x + 82} 122" fill="none" stroke="#c8dce8" stroke-width="3" />
                    `}

                    <!-- 白蘿蔔塊（會依失水彎軟或吸水膨脹！） -->
                    ${state.placed ? `
                      <path d="M ${x + 45 - w / 2} ${222 - h / 2} Q ${x + 45} ${222 - h / 2 - bend} ${x + 45 + w / 2} ${222 - h / 2} L ${x + 45 + w / 2} ${222 + h / 2} Q ${x + 45} ${222 + h / 2 - bend} ${x + 45 - w / 2} ${222 + h / 2} Z" fill="#f7f4eb" stroke="#d1c9b6" stroke-width="2" />
                    ` : state.cored ? `
                      <rect x="${x + 22}" y="76" width="46" height="16" rx="4" fill="#f7f4eb" stroke="#d1c9b6" stroke-width="2" />
                    ` : ""}

                    <!-- 質量浮標 -->
                    ${state.placed ? `
                      <rect x="${x + 15}" y="92" width="60" height="22" rx="6" fill="rgba(15,32,44,0.85)" stroke="${g.color}" stroke-width="1.5" />
                      <text x="${x + 45}" y="107" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">${st.mass} g</text>
                    ` : ""}

                    <!-- 底部組別牌 -->
                    <rect x="${x + 3}" y="262" width="84" height="24" rx="6" fill="${g.color}" />
                    <text x="${x + 45}" y="278" text-anchor="middle" fill="#10212b" font-size="11" font-weight="900">${g.title}·${g.varLabel.split("（")[0]}</text>
                  </g>
                `;
              }).join("")}
            </svg>
          `;

          subcardHtml = state.step === 0
            ? `<div class="subcard-title"><span>電子秤與取樣狀態</span><span>初始控制變因</span></div>
               <div class="legend-row"><span>${state.placed ? "✔ 4 塊等大蘿蔔（皆 5.0 g）已用鑷子放入 4 種環境！" : state.cored ? "✔ 鑽芯器已切出 4 塊等大蘿蔔（各 5.0 g），請放入容器。" : "請先用鑽芯器切出 4 塊大小相近的白蘿蔔。"}</span></div>`
            : `<div class="subcard-title"><span>🥢 鑷子實測：${curMeta.title}（${curMeta.varLabel}）</span><span>電子秤：${curInfo.mass} g（初重 5.0 g）</span></div>
               <div class="legend-row"><span><strong>軟硬觸感：</strong>${curInfo.feel}</span></div>`;

          if (state.step === 0) {
            rightHtml = `
              <div class="panel-card">
                <div class="panel-kicker">步驟 1 · 操作儀器：鑽芯器、電子秤與鑷子</div>
                <h3>先把 4 塊蘿蔔切得一樣大，再放入不同環境！</h3>
                <p class="panel-desc">講義 P.40 列出 4 種操作變因：不加東西、加食鹽、加清水、加食鹽水。</p>
                <div class="choice-list">
                  <button type="button" class="tool-btn ${state.cored ? "teal-action" : "orange-action"}" id="btnCore" ${state.cored ? "disabled" : ""}>
                    ${state.cored ? "✓ 已用鑽芯器切出 4 塊等大蘿蔔（電子秤皆 5.0 g）" : "🔧 1. 使用鑽芯器取樣＋電子秤量初重"}
                  </button>
                  <button type="button" class="tool-btn ${state.placed ? "teal-action" : "orange-action"}" id="btnPlace" ${!state.cored || state.placed ? "disabled" : ""}>
                    ${state.placed ? "✓ 已用鑷子放入 2 個培養皿與 2 個燒杯" : "🥢 2. 用鑷子夾入 4 組指定環境"}
                  </button>
                </div>
                ${state.placed ? `
                  <button type="button" class="tool-btn teal-action" id="btnToWait" style="width:100%;margin-top:12px;">
                    開始計時靜置 20 分鐘 →
                  </button>
                ` : ""}
              </div>
            `;
          } else {
            rightHtml = `
              <div class="panel-card">
                <div class="panel-kicker">步驟 2 · 操作儀器：⏱️ 計時器 ＋ ⚖️ 電子秤</div>
                <h3>拉動時間軸靜置 20 分鐘，點選各組實測！</h3>
                <div class="slider-group">
                  <div class="slider-label">
                    <span>靜置時間</span>
                    <span style="color:#d97121;">${state.minutes} 分鐘</span>
                  </div>
                  <input type="range" id="radishTime" min="0" max="20" step="2" value="${state.minutes}" />
                </div>
                <p class="panel-desc" style="margin-bottom:6px;">點選任一組，用鑷子夾起試捏軟硬並看電子秤讀數：</p>
                <div class="tool-btn-grid">
                  ${groups.map((g) => `
                    <button type="button" class="tool-btn ${state.inspected === g.id ? "active" : ""}" style="font-size:12px;" data-pickg="${g.id}">
                      ${g.title}（${g.varLabel.split("（")[0]}）
                    </button>
                  `).join("")}
                </div>
                <table class="mini-table">
                  <thead><tr><th>組別</th><th>操作變因</th><th>質量變化</th></tr></thead>
                  <tbody>
                    ${groups.map((g) => {
                      const st = getGroupState(g.id);
                      const diff = Number((st.mass - 5.0).toFixed(1));
                      return `<tr><td>${g.title}</td><td>${g.varLabel.split("（")[0]}</td><td><strong>${st.mass} g</strong> (${diff > 0 ? "+" + diff : diff})</td></tr>`;
                    }).join("")}
                  </tbody>
                </table>
                <button type="button" class="tool-btn orange-action" id="btnToMicro" style="width:100%;margin-top:10px;" ${state.minutes >= 20 ? "" : "disabled"}>
                  ${state.minutes >= 20 ? "放大看細胞內部發生了什麼事！→" : "請先將時間拉滿至 20 分鐘"}
                </button>
              </div>
            `;
          }
        } else if (state.step === 2) {
          const isWater = state.microView === "water";
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">步驟 3 · 細胞微觀透視（滲透作用原理）</span>
              <span class="bench-premise">目前檢視：${isWater ? "燒杯 1：清水中（低濃度）" : "燒杯 2：食鹽水中（高濃度）"}</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
              <!-- 外界溶液背景 -->
              <rect x="40" y="34" width="440" height="236" rx="14" fill="${isWater ? "rgba(60,198,163,0.18)" : "rgba(242,140,56,0.18)"}" stroke="${isWater ? "#3cc6a3" : "#f28c38"}" stroke-width="2" />
              <!-- 植物細胞壁（外框方正固定） -->
              <rect x="148" y="68" width="224" height="168" rx="16" fill="none" stroke="#85d6b6" stroke-width="8" />
              <text x="160" y="60" fill="#85d6b6" font-size="11" font-weight="800">細胞壁（保護形狀不破裂）</text>

              <!-- 細胞膜與內部（清水膨脹緊貼細胞壁；鹽水萎縮與細胞壁分離！） -->
              ${isWater ? `
                <rect x="155" y="75" width="210" height="154" rx="12" fill="rgba(122,216,245,0.45)" stroke="#ffd84a" stroke-width="3" />
                <ellipse cx="260" cy="152" rx="68" ry="44" fill="rgba(66,184,224,0.55)" />
                <text x="260" y="156" text-anchor="middle" fill="#fff" font-size="13" font-weight="900">液胞吸飽水膨脹！</text>
                <!-- 大箭頭進細胞 -->
                <path d="M 88 122 L 144 122" stroke="#7ee3bd" stroke-width="6" stroke-linecap="round" />
                <polygon points="148,122 134,113 134,131" fill="#7ee3bd" />
                <path d="M 432 182 L 376 182" stroke="#7ee3bd" stroke-width="6" stroke-linecap="round" />
                <polygon points="372,182 386,173 386,191" fill="#7ee3bd" />
                <text x="260" y="256" text-anchor="middle" fill="#7ee3bd" font-size="13" font-weight="900">水分子：進細胞 ＞ 出細胞 → 蘿蔔變硬挺！</text>
              ` : `
                <path d="M 192 104 Q 260 118 328 104 Q 314 152 328 200 Q 260 186 192 200 Q 206 152 192 104 Z" fill="rgba(242,164,104,0.45)" stroke="#ffd84a" stroke-width="3" />
                <text x="260" y="156" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">細胞膜萎縮與細胞壁分離</text>
                <!-- 大箭頭出細胞 -->
                <path d="M 164 122 L 100 122" stroke="#ffbc7d" stroke-width="6" stroke-linecap="round" />
                <polygon points="94,122 108,113 108,131" fill="#ffbc7d" />
                <path d="M 356 182 L 420 182" stroke="#ffbc7d" stroke-width="6" stroke-linecap="round" />
                <polygon points="426,182 412,173 412,191" fill="#ffbc7d" />
                <text x="260" y="256" text-anchor="middle" fill="#ffbc7d" font-size="13" font-weight="900">水分子：出細胞 ＞ 進細胞 → 蘿蔔萎縮變軟！</text>
              `}
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>微觀關鍵字（講義 P.43）</span><span>滲透作用</span></div>
            <div class="legend-row">
              <span><i class="dot teal"></i>清水（低濃度）：水往細胞內移動，植物細胞有細胞壁不會破裂</span>
              <span><i class="dot orange"></i>食鹽水（高濃度）：水往細胞外流出，細胞膜與細胞壁分離</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 3 · 切換透視鏡比較兩組細胞</div>
              <h3>為什麼一個變硬、一個變軟？</h3>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn ${isWater ? "teal-action" : ""}" data-mv="water">💧 看清水組細胞</button>
                <button type="button" class="tool-btn ${!isWater ? "orange-action" : ""}" data-mv="salt">🧂 看食鹽水組細胞</button>
              </div>
              <div class="insight-pill">
                記住口訣：水分子永遠往<strong>「水相對少（食鹽／溶質濃度高）」</strong>的那一側移動！
              </div>
              <button type="button" class="tool-btn teal-action" id="btnToConc" style="width:100%;margin-top:10px;">
                前往步驟 4：完成講義 P.41 實驗結論 →
              </button>
            </div>
          `;
        } else {
          const ok = state.cWater === "water" && state.cWaterEnv === "less_water" && state.cSaltEnv === "more_salt";
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">步驟 4 · 20 分鐘四組總覽對照</span>
              <span class="bench-premise">對應講義 P.41 實驗結論</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 260" xmlns="http://www.w3.org/2000/svg">
              ${groups.map((g, idx) => {
                const st = getGroupState(g.id);
                const x = 30 + idx * 120;
                const barH = Math.round((st.mass / 6) * 140);
                return `
                  <rect x="${x + 20}" y="${200 - barH}" width="54" height="${barH}" rx="8" fill="${g.color}" />
                  <text x="${x + 47}" y="${192 - barH}" text-anchor="middle" fill="#fff" font-size="13" font-weight="900">${st.mass} g</text>
                  <text x="${x + 47}" y="222" text-anchor="middle" fill="#dcebf5" font-size="11" font-weight="800">${g.title}</text>
                  <text x="${x + 47}" y="238" text-anchor="middle" fill="#9bc0d6" font-size="10">${g.varLabel.split("（")[0]}</text>
                `;
              }).join("")}
              <line x1="24" y1="${200 - Math.round((5 / 6) * 140)}" x2="496" y2="${200 - Math.round((5 / 6) * 140)}" stroke="#ffd84a" stroke-width="1.5" stroke-dasharray="5 4" />
              <text x="492" y="${194 - Math.round((5 / 6) * 140)}" text-anchor="end" fill="#ffd84a" font-size="10" font-weight="800">初重基準線 5.0 g</text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>四組結果摘要</span><span>講義 P.40–41</span></div>
            <div class="legend-row">
              <span>最容易變軟：培養皿 2（加食鹽）、燒杯 2（加食鹽水）｜最硬挺：燒杯 1（加清水）</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 4 · 講義 P.41 實驗結論核對</div>
              <p class="panel-desc" style="margin-bottom:6px;"><strong>(1) 蘿蔔變軟時，代表細胞中的什麼減少了？</strong></p>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="choice-btn ${state.cWater === "water" ? "selected" : ""}" data-cw="water">水分</button>
                <button type="button" class="choice-btn ${state.cWater === "salt" ? "selected" : ""}" data-cw="salt">食鹽</button>
              </div>

              <p class="panel-desc" style="margin-bottom:6px;"><strong>(2) 圈選出「水」會往什麼樣的環境移動？</strong></p>
              <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;font-size:12px;font-weight:800;">
                <label>A. 往：
                  <select id="selWEnv" style="padding:5px 8px;border-radius:8px;border:1.5px solid #172b3a;font-weight:800;">
                    <option value="">請選擇</option>
                    <option value="more_water" ${state.cWaterEnv === "more_water" ? "selected" : ""}>水相對多的環境</option>
                    <option value="less_water" ${state.cWaterEnv === "less_water" ? "selected" : ""}>水相對少的環境</option>
                    <option value="none" ${state.cWaterEnv === "none" ? "selected" : ""}>與水多少無關</option>
                  </select>
                </label>
                <label>B. 往：
                  <select id="selSEnv" style="padding:5px 8px;border-radius:8px;border:1.5px solid #172b3a;font-weight:800;">
                    <option value="">請選擇</option>
                    <option value="more_salt" ${state.cSaltEnv === "more_salt" ? "selected" : ""}>食鹽相對多的環境</option>
                    <option value="less_salt" ${state.cSaltEnv === "less_salt" ? "selected" : ""}>食鹽相對少的環境</option>
                    <option value="none" ${state.cSaltEnv === "none" ? "selected" : ""}>與食鹽多少無關</option>
                  </select>
                </label>
              </div>

              <button type="button" class="tool-btn teal-action" id="btnCheck23" style="width:100%;">核對實驗結論</button>
              ${state.cChecked ? (ok
                ? `<div class="insight-pill success">★ 恭喜通關 2-3 醃蘿蔔實驗！水會從水多處滲透往「水少／食鹽多」的環境移動！</div>`
                : `<div class="insight-pill warn">再想一下！加了食鹽的蘿蔔水分「流出去」了，代表水往「水相對少、食鹽相對多」的地方跑喔！</div>`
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

        // 綁定事件
        const bCore = container.querySelector("#btnCore");
        if (bCore) bCore.addEventListener("click", () => { state.cored = true; render(); });
        const bPlace = container.querySelector("#btnPlace");
        if (bPlace) bPlace.addEventListener("click", () => { state.placed = true; render(); });
        const bWait = container.querySelector("#btnToWait");
        if (bWait) bWait.addEventListener("click", () => { state.step = 1; render(); });

        const tSl = container.querySelector("#radishTime");
        if (tSl) tSl.addEventListener("input", () => { state.minutes = Number(tSl.value); render(); });

        container.querySelectorAll("[data-pickg]").forEach((el) => {
          el.addEventListener("click", () => {
            if (state.step === 1) {
              state.inspected = el.getAttribute("data-pickg");
              render();
            }
          });
        });

        const bMicro = container.querySelector("#btnToMicro");
        if (bMicro) bMicro.addEventListener("click", () => { state.step = 2; render(); });

        container.querySelectorAll("[data-mv]").forEach((btn) => {
          btn.addEventListener("click", () => { state.microView = btn.getAttribute("data-mv"); render(); });
        });

        const bConc = container.querySelector("#btnToConc");
        if (bConc) bConc.addEventListener("click", () => { state.step = 3; render(); });

        container.querySelectorAll("[data-cw]").forEach((btn) => {
          btn.addEventListener("click", () => { state.cWater = btn.getAttribute("data-cw"); state.cChecked = false; render(); });
        });
        const swe = container.querySelector("#selWEnv");
        const sse = container.querySelector("#selSEnv");
        if (swe) swe.addEventListener("change", () => { state.cWaterEnv = swe.value; state.cChecked = false; });
        if (sse) sse.addEventListener("change", () => { state.cSaltEnv = sse.value; state.cChecked = false; });

        const bCheck = container.querySelector("#btnCheck23");
        if (bCheck) bCheck.addEventListener("click", () => { state.cChecked = true; render(); });
      }

      render();
    },
  });
})(window);
