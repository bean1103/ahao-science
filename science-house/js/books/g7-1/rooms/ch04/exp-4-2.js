/**
 * exp-4-2.js｜4-2 探究實作：植物體內水分的運輸（講義 P.99）
 * 學生親手操作：水中切取 25cm 芹菜葉柄、摘除乙量筒葉片、滴管補至 10mL、計時觀察兩量筒液面高度、美工刀切面與放大鏡觀察木質部
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-4-2",
    code: "CH4 · 4-2",
    title: "探究實作｜植物體內水分的運輸（芹菜蒸散實驗）",
    subtitle: "對應講義 P.99｜操作 10 mL 量筒、水中切柄、去葉對照與切面放大鏡，探究蒸散作用與木質部",

    mount(container, api) {
      const steps = ["1. 水中切柄與去葉對照", "2. 計時記錄液面高度", "3. 切面觀察與討論"];
      const state = {
        step: 0,
        cutInWater: false,
        strippedB: false,
        filled10: false,
        hours: 0, // 0 | 2 | 4 | 6
        sliced: false,
        // 講義 P.99 問題討論
        qDrop: "",    // A (甲量筒)
        qStruct: "",  // xylem (木質部)
        qChecked: false,
      };

      function getLevels() {
        // 甲（有葉）每 2 小時降 1.5 mL；乙（去葉）每 2 小時僅微降 0.2 mL
        const a = Number((10 - state.hours * 0.75).toFixed(1));
        const b = Number((10 - state.hours * 0.1).toFixed(1));
        return { a, b };
      }

      function checkDone() {
        if (state.hours >= 6 && state.sliced && state.qDrop === "A" && state.qStruct === "xylem") {
          api.markComplete();
        }
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          if (idx <= state.step || (idx === 1 && state.filled10) || (idx === 2 && state.hours >= 6)) {
            state.step = idx;
            render();
          }
        });

        const lv = getLevels();
        const levelY = (ml) => 250 - (ml / 10) * 140; // 10 mL -> y=110, 0 mL -> y=250

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 準備甲、乙兩組芹菜量筒（講義 P.99）</div>
              <h3>先在水中切取 25 cm 葉柄，再摘除乙組葉片！</h3>
              <p class="panel-desc">為什麼一定要在<strong>水中</strong>切取葉柄？避免空氣進入木質部細管，妨礙水分往上運輸！</p>
              <div class="choice-list">
                <button type="button" class="tool-btn ${state.cutInWater ? "teal-action" : "orange-action"}" id="btnCutW" ${state.cutInWater ? "disabled" : ""}>
                  ${state.cutInWater ? "✓ 1. 已在水中切取兩枝 25 cm 芹菜放入量筒" : "🔪 1. 在水中切取兩枝粗細相近的芹菜"}
                </button>
                <button type="button" class="tool-btn ${state.strippedB ? "teal-action" : "orange-action"}" id="btnStrip" ${!state.cutInWater || state.strippedB ? "disabled" : ""}>
                  ${state.strippedB ? "✓ 2. 已摘除「乙量筒」芹菜的全部葉片" : "✂️ 2. 摘除乙量筒芹菜葉片（留甲組葉片）"}
                </button>
                <button type="button" class="tool-btn ${state.filled10 ? "teal-action" : "orange-action"}" id="btnFill10" ${!state.strippedB || state.filled10 ? "disabled" : ""}>
                  ${state.filled10 ? "✓ 3. 已用滴管將兩量筒有色溶液皆補齊至 10 mL" : "💧 3. 用滴管補齊兩量筒紅水至 10.0 mL"}
                </button>
              </div>
              ${state.filled10 ? `
                <button type="button" class="tool-btn teal-action" id="btnToTimer42" style="width:100%;margin-top:10px;">
                  開始計時，每隔 2 小時記錄液面高度 →
                </button>
              ` : ""}
            </div>
          `;
        } else if (state.step === 1) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 計時記錄甲、乙兩量筒液面高度</div>
              <h3>拖動時間軸觀察 0 → 6 小時水位變化！</h3>
              <div class="slider-group">
                <div class="slider-label">
                  <span>⏱️ 實驗經過時間</span>
                  <span style="color:#d97121;">${state.hours} 小時</span>
                </div>
                <input type="range" id="slHours42" min="0" max="6" step="2" value="${state.hours}" />
              </div>
              <table class="mini-table">
                <thead><tr><th>量筒</th><th>0 小時</th><th>2 小時</th><th>4 小時</th><th>6 小時</th></tr></thead>
                <tbody>
                  <tr>
                    <td><strong>甲（留葉）</strong></td>
                    <td>10.0</td>
                    <td>${state.hours >= 2 ? "8.5" : "—"}</td>
                    <td>${state.hours >= 4 ? "7.0" : "—"}</td>
                    <td><strong>${state.hours >= 6 ? "5.5 mL" : "—"}</strong></td>
                  </tr>
                  <tr>
                    <td><strong>乙（去葉）</strong></td>
                    <td>10.0</td>
                    <td>${state.hours >= 2 ? "9.8" : "—"}</td>
                    <td>${state.hours >= 4 ? "9.6" : "—"}</td>
                    <td><strong>${state.hours >= 6 ? "9.4 mL" : "—"}</strong></td>
                  </tr>
                </tbody>
              </table>
              <button type="button" class="tool-btn orange-action" id="btnToSlice" style="width:100%;margin-top:10px;" ${state.hours >= 6 ? "" : "disabled"}>
                ${state.hours >= 6 ? "前往步驟 3：美工刀切開葉柄觀察染色 →" : "請先將時間拉至 6 小時完成紀錄"}
              </button>
            </div>
          `;
        } else {
          const ok = state.qDrop === "A" && state.qStruct === "xylem";
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 3 · 操作美工刀與放大鏡 ＋ 講義 P.99 問題討論</div>
              <button type="button" class="tool-btn ${state.sliced ? "teal-action" : "orange-action"}" id="btnSlice" style="width:100%;margin-bottom:10px;" ${state.sliced ? "disabled" : ""}>
                ${state.sliced ? "✓ 已切開葉柄並用放大鏡觀察橫／縱切面！" : "🔍 用美工刀切開葉柄，以放大鏡觀察內部染色"}
              </button>

              <p class="panel-desc" style="margin-bottom:4px;"><strong>(1) 哪一量筒液面下降較多？原因為何？</strong></p>
              <div class="choice-list" style="margin-bottom:8px;">
                <button type="button" class="choice-btn ${state.qDrop === "A" ? "selected" : ""}" data-qd="A">甲量筒（留葉），因葉片可進行旺盛的蒸散作用產生向上拉力</button>
                <button type="button" class="choice-btn ${state.qDrop === "B" ? "selected" : ""}" data-qd="B">乙量筒（去葉），因少了葉片阻擋水分蒸發</button>
              </div>

              <p class="panel-desc" style="margin-bottom:4px;"><strong>(2) 葉柄橫切面環狀排列的紅色點點是什麼構造？</strong></p>
              <div class="choice-list" style="margin-bottom:10px;">
                <button type="button" class="choice-btn ${state.qStruct === "xylem" ? "selected" : ""}" data-qs="xylem">維管束中的木質部，功能是運輸水分</button>
                <button type="button" class="choice-btn ${state.qStruct === "phloem" ? "selected" : ""}" data-qs="phloem">維管束中的韌皮部，功能是運輸養分</button>
              </div>

              <button type="button" class="tool-btn teal-action" id="btnCheck42" style="width:100%;">核對討論答案</button>
              ${state.qChecked ? (ok
                ? `<div class="insight-pill success">${api.isComplete() ? "★ 恭喜通關 4-2 植物體內水分的運輸！" : "答案全對！別忘了點上方「用美工刀切開葉柄觀察」就能點亮星星！"}</div>`
                : `<div class="insight-pill warn">再看一下甲、乙液面高度差與運輸水分的維管束名稱喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">${state.sliced ? "放大鏡檢視：芹菜葉柄橫切面" : `甲（留葉）vs. 乙（去葉）· ${state.hours} 小時`}</span>
                  <span class="bench-premise">初始皆 10.0 mL · 25 cm 葉柄</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
                  ${state.step === 2 && state.sliced ? `
                    <!-- 放大鏡：芹菜葉柄橫切面（半圓弧形＋外緣弧狀排成一排的紅點＝木質部） -->
                    <circle cx="170" cy="152" r="108" fill="#0d1b24" stroke="#3cc6a3" stroke-width="3" />
                    <circle cx="170" cy="152" r="102" fill="#e8f3e4" />
                    <path d="M 92 140 Q 170 236 248 140 Q 214 156 170 156 Q 126 156 92 140 Z" fill="#b7dfa7" stroke="#538a45" stroke-width="3" />
                    <!-- 環狀／弧狀排列被染紅的木質部維管束 -->
                    ${[
                      [112, 160], [128, 174], [148, 184], [170, 188], [192, 184], [212, 174], [228, 160],
                    ].map(([rx, ry]) => `<circle cx="${rx}" cy="${ry}" r="6.5" fill="#d93838" stroke="#fff" stroke-width="1.2" />`).join("")}
                    <text x="170" y="280" text-anchor="middle" fill="#7ee3bd" font-size="11" font-weight="800">橫切面：紅色點點為木質部</text>

                    <!-- 右：縱切面長條紅線 -->
                    <rect x="316" y="46" width="170" height="210" rx="12" fill="rgba(10,22,30,0.55)" stroke="#385b70" stroke-width="1.5" />
                    <rect x="364" y="76" width="74" height="148" rx="8" fill="#b7dfa7" stroke="#538a45" stroke-width="2" />
                    ${[378, 394, 410, 424].map((lx) => `<line x1="${lx}" y1="78" x2="${lx}" y2="222" stroke="#d93838" stroke-width="3.5" />`).join("")}
                    <text x="401" y="246" text-anchor="middle" fill="#ffbc7d" font-size="11" font-weight="800">縱切面：貫穿上下之細管</text>
                  ` : `
                    <!-- 兩支 10 mL 量筒並排 -->
                    <rect x="30" y="250" width="430" height="14" rx="4" fill="#325063" />
                    <!-- 右側 0~10 mL 刻度尺 -->
                    <line x1="478" y1="110" x2="478" y2="250" stroke="#9bc0d6" stroke-width="1.5" />
                    ${[0, 5, 10].map((v) => {
                      const y = levelY(v);
                      return `<line x1="470" y1="${y}" x2="484" y2="${y}" stroke="#9bc0d6" stroke-width="1.5" />
                              <text x="488" y="${y + 4}" fill="#cce4f2" font-size="10">${v}mL</text>`;
                    }).join("")}
                    <line x1="80" y1="110" x2="478" y2="110" stroke="rgba(255,216,74,0.45)" stroke-dasharray="5 4" />

                    <!-- 甲量筒（留葉，暖橘框） -->
                    ${state.cutInWater ? `
                      <rect x="148" y="66" width="16" height="180" rx="5" fill="#77b863" />
                      <!-- 葉片與水蒸氣蒸散動畫標示 -->
                      <ellipse cx="132" cy="56" rx="26" ry="15" fill="${state.hours >= 4 ? "#a86b58" : "#4ea854"}" />
                      <ellipse cx="180" cy="54" rx="26" ry="15" fill="${state.hours >= 4 ? "#a86b58" : "#4ea854"}" />
                      <ellipse cx="156" cy="34" rx="22" ry="14" fill="${state.hours >= 4 ? "#a86b58" : "#5bc261"}" />
                      ${state.hours > 0 ? `<text x="156" y="18" text-anchor="middle" fill="#9fe4ff" font-size="11" font-weight="800">💨 氣孔蒸散拉水！</text>` : ""}
                    ` : ""}
                    <rect x="128" y="${levelY(state.filled10 ? lv.a : 5)}" width="56" height="${250 - levelY(state.filled10 ? lv.a : 5)}" fill="rgba(225,70,70,0.62)" />
                    <path d="M 126 98 L 126 248 Q 126 250 132 250 L 180 250 Q 186 250 186 248 L 186 98" fill="none" stroke="#f28c38" stroke-width="3" />
                    <text x="156" y="282" text-anchor="middle" fill="#ffbc7d" font-size="12" font-weight="900">甲（留葉）：${state.filled10 ? lv.a + " mL" : "5.0 mL"}</text>

                    <!-- 乙量筒（去葉，青綠框） -->
                    ${state.cutInWater ? `
                      <rect x="332" y="66" width="16" height="180" rx="5" fill="#77b863" />
                      ${!state.strippedB ? `
                        <ellipse cx="316" cy="56" rx="26" ry="15" fill="#4ea854" />
                        <ellipse cx="364" cy="54" rx="26" ry="15" fill="#4ea854" />
                      ` : `<text x="340" y="54" text-anchor="middle" fill="#9bc0d6" font-size="11">（已摘除葉片）</text>`}
                    ` : ""}
                    <rect x="312" y="${levelY(state.filled10 ? lv.b : 5)}" width="56" height="${250 - levelY(state.filled10 ? lv.b : 5)}" fill="rgba(225,70,70,0.62)" />
                    <path d="M 310 98 L 310 248 Q 310 250 316 250 L 364 250 Q 370 250 370 248 L 370 98" fill="none" stroke="#3cc6a3" stroke-width="3" />
                    <text x="340" y="282" text-anchor="middle" fill="#7ee3bd" font-size="12" font-weight="900">乙（去葉）：${state.filled10 ? lv.b + " mL" : "5.0 mL"}</text>
                  `}
                </svg>
              </div>

              <div class="data-subcard">
                <div class="subcard-title"><span>散失水量即時對照</span><span>蒸散動力</span></div>
                <div class="bar-row">
                  <span><i class="dot orange"></i>甲（留葉）</span>
                  <div class="bar-track"><div class="bar-fill orange" style="width:${Math.round(((10 - lv.a) / 5) * 100)}%"></div></div>
                  <span>少 ${(10 - lv.a).toFixed(1)} mL</span>
                </div>
                <div class="bar-row">
                  <span><i class="dot teal"></i>乙（去葉）</span>
                  <div class="bar-track"><div class="bar-fill teal" style="width:${Math.round(((10 - lv.b) / 5) * 100)}%"></div></div>
                  <span>少 ${(10 - lv.b).toFixed(1)} mL</span>
                </div>
              </div>
            </div>

            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        const bCW = container.querySelector("#btnCutW");
        if (bCW) bCW.addEventListener("click", () => { state.cutInWater = true; render(); });
        const bSt = container.querySelector("#btnStrip");
        if (bSt) bSt.addEventListener("click", () => { state.strippedB = true; render(); });
        const bF10 = container.querySelector("#btnFill10");
        if (bF10) bF10.addEventListener("click", () => { state.filled10 = true; render(); });
        const bT42 = container.querySelector("#btnToTimer42");
        if (bT42) bT42.addEventListener("click", () => { state.step = 1; render(); });

        const slH = container.querySelector("#slHours42");
        if (slH) slH.addEventListener("input", () => { state.hours = Number(slH.value); render(); });
        const bTS = container.querySelector("#btnToSlice");
        if (bTS) bTS.addEventListener("click", () => { state.step = 2; render(); });

        const bSl = container.querySelector("#btnSlice");
        if (bSl) bSl.addEventListener("click", () => { state.sliced = true; render(); });
        container.querySelectorAll("[data-qd]").forEach((btn) => {
          btn.addEventListener("click", () => { state.qDrop = btn.getAttribute("data-qd"); state.qChecked = false; render(); });
        });
        container.querySelectorAll("[data-qs]").forEach((btn) => {
          btn.addEventListener("click", () => { state.qStruct = btn.getAttribute("data-qs"); state.qChecked = false; render(); });
        });
        const bChk = container.querySelector("#btnCheck42");
        if (bChk) bChk.addEventListener("click", () => { state.qChecked = true; render(); });
      }

      render();
    },
  });
})(window);
