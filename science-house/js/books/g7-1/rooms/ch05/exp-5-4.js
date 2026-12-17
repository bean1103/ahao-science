/**
 * exp-5-4.js｜5-4 探究實作：光對植物生長的影響（苜蓿向光性，講義 P.168–169）
 * 嚴格對應講義 P.168–169：A組開口朝上、B組開口朝下（暗室）、C組開口朝右 → 7 天生長觀察 → 討論與向性結論
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-5-4",
    code: "CH5 · 5-4",
    title: "探究實作｜光對植物生長的影響（三組開口紙盒）",
    subtitle: "對應講義 P.168–169｜將苜蓿種子放入開口朝上／下／右的紙盒，觀察 7 天向光性與背地性",

    mount(container, api) {
      const steps = ["1. 布置三組開口紙盒", "2. 觀察 7 天發芽生長", "3. 結果與討論核對"];
      const state = {
        step: 0,
        planted: false,
        boxed: false,
        day: 0, // 0 ~ 7
        // 講義 P.169 結果與討論核對
        qAB: "",      // a_short_green
        qDir: "",     // toward_light
        qRecover: "", // no (不可以回復原狀)
        qChecked: false,
      };

      function checkDone() {
        const ok = state.qAB === "a_short_green" && state.qDir === "toward_light" && state.qRecover === "no";
        if (state.day >= 7 && ok) {
          api.markComplete();
        }
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          if (idx <= state.step || (idx === 1 && state.boxed) || (idx === 2 && state.day >= 7)) {
            state.step = idx;
            render();
          }
        });

        const p = state.day / 7; // 0 -> 1
        let rightHtml = "";

        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 布置三組苜蓿培養皿與開口紙盒（講義 P.168）</div>
              <h3>鋪上微濕紙巾（不可淹水），放入三個不同開口紙盒！</h3>
              <p class="panel-desc">A 組：開口朝<strong>上</strong>｜B 組：開口朝<strong>下</strong>（內部黑暗）｜C 組：開口朝<strong>右</strong>（側光）。</p>
              <div class="choice-list">
                <button type="button" class="tool-btn ${state.planted ? "teal-action" : "orange-action"}" id="btnPlant" ${state.planted ? "disabled" : ""}>
                  ${state.planted ? "✓ 1. 三個培養皿皆鋪微濕紙巾＋放入 20 顆苜蓿" : "🌱 1. 鋪濕紙巾並均勻放入 20 顆苜蓿種子"}
                </button>
                <button type="button" class="tool-btn ${state.boxed ? "teal-action" : "orange-action"}" id="btnBox" ${!state.planted || state.boxed ? "disabled" : ""}>
                  ${state.boxed ? "✓ 2. 已分別罩上「朝上、朝下、朝右」開口紙盒" : "📦 2. 放入 A(上)、B(下)、C(右) 開口紙盒"}
                </button>
              </div>
              ${state.boxed ? `
                <button type="button" class="tool-btn teal-action" id="btnToGrow" style="width:100%;margin-top:10px;">
                  開始每天適量加水，觀察 7 天生長 →
                </button>
              ` : ""}
            </div>
          `;
        } else if (state.step === 1) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 跨天觀察苜蓿發芽生長（第 ${state.day} 天）</div>
              <h3>拖動天數滑桿，比較三組的「高度、顏色與方向」！</h3>
              <div class="slider-group">
                <div class="slider-label">
                  <span>📅 觀察天數（每日適量補水）</span>
                  <span style="color:#d97121;">第 ${state.day} 天 / 7 天</span>
                </div>
                <input type="range" id="slDay54" min="0" max="7" step="1" value="${state.day}" />
              </div>
              <div class="insight-pill ${state.day >= 7 ? "success" : ""}">
                ${state.day < 2
                  ? "種子正在吸水萌芽，繼續往後拉天數看看幼苗長高後的差異！"
                  : state.day < 7
                    ? "看！C 組幼苗正明顯往右側有光的開口彎過去；B 組在暗盒裡長得又高又淡黃！"
                    : "第 7 天結果清晰：A 組矮且翠綠向上；B 組徒長較高且偏白黃；C 組明顯向右彎曲（向光性）！"}
              </div>
              <button type="button" class="tool-btn orange-action" id="btnToQ54" style="width:100%;margin-top:10px;" ${state.day >= 7 ? "" : "disabled"}>
                ${state.day >= 7 ? "前往步驟 3：講義 P.169 結果與討論核對 →" : "請先將觀察天數拉到第 7 天"}
              </button>
            </div>
          `;
        } else {
          const ok = state.qAB === "a_short_green" && state.qDir === "toward_light" && state.qRecover === "no";
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 3 · 講義 P.169 結果與討論核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) A 組（開口朝上）與 B 組（開口朝下）有何差異？
                  <select id="q54ab" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="a_short_green" ${state.qAB === "a_short_green" ? "selected" : ""}>A 組較矮但翠綠；B 組較高但偏白偏黃</option>
                    <option value="b_green" ${state.qAB === "b_green" ? "selected" : ""}>B 組最綠且最短</option>
                  </select>
                </label>
                <label>(2) 由 C 組（開口朝右）可推論植物的莖具有什麼向性？
                  <select id="q54dir" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="toward_light" ${state.qDir === "toward_light" ? "selected" : ""}>向光性（朝向有光的地方彎曲生長）</option>
                    <option value="avoid_light" ${state.qDir === "avoid_light" ? "selected" : ""}>背光性（逃離有光的地方）</option>
                  </select>
                </label>
                <label>(3) 植物的莖向上或彎曲生長（向性）後，可以回復原狀嗎？
                  <select id="q54rec" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選</option>
                    <option value="yes" ${state.qRecover === "yes" ? "selected" : ""}>可以，馬上恢復原狀</option>
                    <option value="no" ${state.qRecover === "no" ? "selected" : ""}>不可以，向性是生長造成的不可逆改變</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck54" style="width:100%;">核對討論答案</button>
              ${state.qChecked ? (ok
                ? `<div class="insight-pill success">★ 恭喜通關 5-4 光對植物生長的影響！第 5 章三座實驗台全部探索完成！</div>`
                : `<div class="insight-pill warn">再觀察一下 A、B、C 三組紙盒裡的幼苗高度、顏色與向性特性喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">三組開口紙盒對照 · 第 ${state.day} 天</span>
                  <span class="bench-premise">每組約 20 顆苜蓿 · 紙巾微濕不淹水</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg">
                  ${[
                    { k: "A", x: 30, title: "A 組：開口朝上", open: "top" },
                    { k: "B", x: 192, title: "B 組：開口朝下(暗)", open: "bottom" },
                    { k: "C", x: 354, title: "C 組：開口朝右", open: "right" },
                  ].map((box) => {
                    const bx = box.x;
                    const by = 66;
                    const bw = 136;
                    const bh = 166;
                    // 陽光箭頭
                    const sunArrow = box.open === "top"
                      ? `<text x="${bx + bw / 2}" y="48" text-anchor="middle" fill="#ffd84a" font-size="13" font-weight="900">☀️ ↓↓↓ 光線</text>`
                      : box.open === "right"
                        ? `<text x="${bx + bw - 8}" y="52" text-anchor="end" fill="#ffd84a" font-size="12" font-weight="900">☀️ 側光 ⬅</text>`
                        : `<text x="${bx + bw / 2}" y="50" text-anchor="middle" fill="#9bc0d6" font-size="11">（內部全暗無光）</text>`;

                    // 幼苗繪製
                    const sprouts = [0, 1, 2, 3, 4].map((i) => {
                      const sx = bx + 32 + i * 18;
                      const sy = by + bh - 18;
                      if (state.day === 0) {
                        return state.planted ? `<circle cx="${sx}" cy="${sy}" r="3.2" fill="#c79e5e" />` : "";
                      }
                      if (box.k === "A") {
                        const h = 14 + p * 54;
                        return `
                          <line x1="${sx}" y1="${sy}" x2="${sx}" y2="${sy - h}" stroke="#4ec970" stroke-width="3" stroke-linecap="round" />
                          <ellipse cx="${sx - 5}" cy="${sy - h}" rx="5" ry="3" fill="#32a852" />
                          <ellipse cx="${sx + 5}" cy="${sy - h}" rx="5" ry="3" fill="#32a852" />
                        `;
                      }
                      if (box.k === "B") {
                        const h = 18 + p * 92; // 徒長較高且偏白黃
                        return `
                          <line x1="${sx}" y1="${sy}" x2="${sx}" y2="${sy - h}" stroke="#f2eab8" stroke-width="2.6" stroke-linecap="round" />
                          <ellipse cx="${sx - 4}" cy="${sy - h}" rx="4" ry="2.5" fill="#e6d67a" />
                          <ellipse cx="${sx + 4}" cy="${sy - h}" rx="4" ry="2.5" fill="#e6d67a" />
                        `;
                      }
                      // C 組：向右側開口明顯彎曲（向光性！）
                      const h = 16 + p * 66;
                      const bendX = p * 34;
                      return `
                        <path d="M ${sx} ${sy} Q ${sx + bendX * 0.4} ${sy - h * 0.6} ${sx + bendX} ${sy - h}" fill="none" stroke="#52c973" stroke-width="3" stroke-linecap="round" />
                        <ellipse cx="${sx + bendX + 4}" cy="${sy - h - 2}" rx="5" ry="3" fill="#32a852" />
                      `;
                    }).join("");

                    return `
                      <g>
                        ${sunArrow}
                        <!-- 紙盒內部背景 -->
                        <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="${box.open === "bottom" ? "rgba(8,14,20,0.82)" : "rgba(255,255,255,0.08)"}" />
                        <!-- 紙盒四邊牆（開口邊留空！） -->
                        ${box.open !== "top" ? `<line x1="${bx}" y1="${by}" x2="${bx + bw}" y2="${by}" stroke="#c99f6b" stroke-width="5" />` : `<line x1="${bx}" y1="${by}" x2="${bx + bw}" y2="${by}" stroke="#ffd84a" stroke-width="2" stroke-dasharray="6 4" />`}
                        ${box.open !== "bottom" ? `<line x1="${bx}" y1="${by + bh}" x2="${bx + bw}" y2="${by + bh}" stroke="#c99f6b" stroke-width="5" />` : `<line x1="${bx}" y1="${by + bh}" x2="${bx + bw}" y2="${by + bh}" stroke="#7ea2b8" stroke-width="2" stroke-dasharray="6 4" />`}
                        <line x1="${bx}" y1="${by}" x2="${bx}" y2="${by + bh}" stroke="#c99f6b" stroke-width="5" />
                        ${box.open !== "right" ? `<line x1="${bx + bw}" y1="${by}" x2="${bx + bw}" y2="${by + bh}" stroke="#c99f6b" stroke-width="5" />` : `<line x1="${bx + bw}" y1="${by}" x2="${bx + bw}" y2="${by + bh}" stroke="#ffd84a" stroke-width="2" stroke-dasharray="6 4" />`}

                        <!-- 培養皿 -->
                        <ellipse cx="${bx + bw / 2}" cy="${by + bh - 14}" rx="48" ry="8" fill="#dceaf2" stroke="#8eb0c4" stroke-width="2" />
                        ${sprouts}
                        <text x="${bx + bw / 2}" y="262" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">${box.title}</text>
                      </g>
                    `;
                  }).join("")}
                </svg>
              </div>

              <div class="data-subcard">
                <div class="subcard-title"><span>三組生長觀察重點</span><span>向光性 × 背地性</span></div>
                <div class="legend-row">
                  <span><i class="dot teal"></i>A(上光)：矮且翠綠 ｜ B(暗)：徒長高且偏黃白</span>
                  <span><i class="dot orange"></i>C(右光)：莖明顯向右彎曲（向光性）</span>
                </div>
              </div>
            </div>

            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        const bPl = container.querySelector("#btnPlant");
        if (bPl) bPl.addEventListener("click", () => { state.planted = true; render(); });
        const bBx = container.querySelector("#btnBox");
        if (bBx) bBx.addEventListener("click", () => { state.boxed = true; render(); });
        const bGr = container.querySelector("#btnToGrow");
        if (bGr) bGr.addEventListener("click", () => { state.step = 1; render(); });

        const slD = container.querySelector("#slDay54");
        if (slD) slD.addEventListener("input", () => { state.day = Number(slD.value); render(); });
        const bQ = container.querySelector("#btnToQ54");
        if (bQ) bQ.addEventListener("click", () => { state.step = 2; render(); });

        const qab = container.querySelector("#q54ab");
        const qd = container.querySelector("#q54dir");
        const qr = container.querySelector("#q54rec");
        if (qab) qab.addEventListener("change", () => { state.qAB = qab.value; state.qChecked = false; });
        if (qd) qd.addEventListener("change", () => { state.qDir = qd.value; state.qChecked = false; });
        if (qr) qr.addEventListener("change", () => { state.qRecover = qr.value; state.qChecked = false; });

        const bChk = container.querySelector("#btnCheck54");
        if (bChk) bChk.addEventListener("click", () => { state.qChecked = true; render(); });
      }

      render();
    },
  });
})(window);
