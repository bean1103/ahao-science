/**
 * exp-1-3-b.js｜1-3 顯微鏡的使用與探究（任務 4～6：雙複式顯微鏡並列對照）
 * 任務 4：低倍（4X）vs. 高倍（10X）亮度與影像大小比較
 * 任務 5：小光圈 vs. 大光圈亮度比較
 * 任務 6：粗調節輪 vs. 細調節輪對載物台與影像清晰度的影響
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-1-3-b",
    code: "CH1 · 任務 4–6",
    title: "顯微鏡的使用與探究（中）：雙複式顯微鏡對照操作",
    subtitle: "對應講義 P.21 任務 4～6｜並排比較低／高倍、大小光圈，並親手操作粗／細調節輪",

    mount(container, api) {
      const steps = ["任務 4：4X vs. 10X 對照", "任務 5：小光圈 vs. 大光圈", "任務 6：粗／細調節輪操作"];
      const state = {
        step: 0,
        // 任務 4
        t4Bright: "", // >
        t4Size: "",   // <
        t4Checked: false,
        // 任務 5
        leftAp: "small",
        rightAp: "large",
        t5Bright: "", // <
        t5Checked: false,
        // 任務 6
        coarse: 18, // 0~100, target 50
        fine: 20,   // 0~100, target 50
        movedCoarse: false,
        movedFine: false,
        t6FineStage: "",   // 'no' (沒有明顯變化)
        t6CoarseStage: "", // 'yes' (上升或下降)
        t6Checked: false,
      };

      function checkAllDone() {
        const ok4 = state.t4Bright === ">" && state.t4Size === "<";
        const ok5 = state.t5Bright === "<";
        const ok6 = state.t6FineStage === "no" && state.t6CoarseStage === "yes" && state.movedCoarse && state.movedFine;
        if (ok4 && ok5 && ok6) {
          api.markComplete();
        }
      }

      function renderCellCluster(cx, cy, scale, count) {
        const items = [];
        for (let r = -count; r <= count; r++) {
          for (let c = -count; c <= count; c++) {
            const x = cx + c * 28 * scale;
            const y = cy + r * 20 * scale;
            items.push(`
              <rect x="${x - 13 * scale}" y="${y - 9 * scale}" width="${26 * scale}" height="${18 * scale}" rx="${2 * scale}" fill="rgba(116,196,158,0.38)" stroke="#235c47" stroke-width="${1.2 * scale}" />
              <circle cx="${x}" cy="${y}" r="${2.6 * scale}" fill="#1f497d" />
            `);
          }
        }
        return items.join("");
      }

      function render() {
        checkAllDone();
        api.setSteps(steps, state.step, (idx) => {
          state.step = idx;
          render();
        });

        let leftSvg = "";
        let subcardHtml = "";
        let rightHtml = "";

        if (state.step === 0) {
          const ok4 = state.t4Bright === ">" && state.t4Size === "<";
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">任務 4 · 兩台複式顯微鏡並列對照</span>
              <span class="bench-premise">目鏡皆 10X · 光圈大小相同 · 同種示範玻片</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <clipPath id="clipL4"><circle cx="140" cy="150" r="102" /></clipPath>
                <clipPath id="clipR4"><circle cx="380" cy="150" r="102" /></clipPath>
              </defs>

              <!-- 左機：物鏡 4X（較亮、細胞小、數目多） -->
              <circle cx="140" cy="150" r="107" fill="#0d1b24" stroke="#3cc6a3" stroke-width="3" />
              <circle cx="140" cy="150" r="102" fill="#f2fbff" opacity="1" />
              <g clip-path="url(#clipL4)">${renderCellCluster(140, 150, 0.9, 4)}</g>
              <rect x="64" y="268" width="152" height="24" rx="7" fill="#3cc6a3" />
              <text x="140" y="284" text-anchor="middle" fill="#0e261f" font-size="12" font-weight="900">左機：物鏡 4 倍（40X）</text>

              <!-- 右機：物鏡 10X（較暗、細胞大、數目少） -->
              <circle cx="380" cy="150" r="107" fill="#0d1b24" stroke="#f28c38" stroke-width="3" />
              <circle cx="380" cy="150" r="102" fill="#cfe2ec" opacity="0.72" />
              <g clip-path="url(#clipR4)">${renderCellCluster(380, 150, 2.0, 2)}</g>
              <rect x="304" y="268" width="152" height="24" rx="7" fill="#f28c38" />
              <text x="380" y="284" text-anchor="middle" fill="#2b1706" font-size="12" font-weight="900">右機：物鏡 10 倍（100X）</text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>雙機觀測比較重點</span><span>同目鏡 · 同光圈</span></div>
            <div class="legend-row">
              <span><i class="dot teal"></i>4倍物鏡：視野廣、細胞小且多、亮度較亮</span>
              <span><i class="dot orange"></i>10倍物鏡：視野窄、細胞大且少、亮度較暗</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">任務 4 · 講義 P.21 實測紀錄</div>
              <h3>比較兩台複式顯微鏡的亮度與影像大小</h3>
              <div style="display:flex;align-items:center;gap:8px;margin:10px 0;font-size:13px;font-weight:800;">
                <span>1. 亮度：物鏡 4 倍</span>
                <select id="selT4B" style="padding:5px 8px;border-radius:8px;border:1.5px solid #172b3a;font-weight:800;">
                  <option value="">請選</option><option value=">" ${state.t4Bright === ">" ? "selected" : ""}>＞</option><option value="=" ${state.t4Bright === "=" ? "selected" : ""}>＝</option><option value="<" ${state.t4Bright === "<" ? "selected" : ""}>＜</option>
                </select>
                <span>物鏡 10 倍</span>
              </div>
              <div style="display:flex;align-items:center;gap:8px;margin:10px 0 14px;font-size:13px;font-weight:800;">
                <span>2. 影像大小：物鏡 4 倍</span>
                <select id="selT4S" style="padding:5px 8px;border-radius:8px;border:1.5px solid #172b3a;font-weight:800;">
                  <option value="">請選</option><option value=">" ${state.t4Size === ">" ? "selected" : ""}>＞</option><option value="=" ${state.t4Size === "=" ? "selected" : ""}>＝</option><option value="<" ${state.t4Size === "<" ? "selected" : ""}>＜</option>
                </select>
                <span>物鏡 10 倍</span>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck4" style="width:100%;">核對任務 4 答案</button>
              ${state.t4Checked ? (ok4
                ? `<div class="insight-pill success">完全正確！低倍較亮（4X ＞ 10X），高倍影像較大（4X ＜ 10X）！</div>
                   <button type="button" class="tool-btn orange-action" id="btnGo5" style="width:100%;margin-top:8px;">前往任務 5：不同光圈亮度比較 →</button>`
                : `<div class="insight-pill warn">再觀察左右兩圓視野：左邊 4X 明亮但細胞小；右邊 10X 細胞大但比較暗喔！</div>`
              ) : ""}
            </div>
          `;
        } else if (state.step === 1) {
          const ok5 = state.t5Bright === "<";
          const apOpacity = { small: 0.48, mid: 0.78, large: 1.04 };
          const apRadius = { small: 8, mid: 14, large: 21 };

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">任務 5 · 不同光圈大小與亮度比較</span>
              <span class="bench-premise">兩機目鏡、物鏡倍率皆相同 · 只改光圈大小</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <clipPath id="clipL5"><circle cx="140" cy="138" r="92" /></clipPath>
                <clipPath id="clipR5"><circle cx="380" cy="138" r="92" /></clipPath>
              </defs>

              <!-- 左機 -->
              <circle cx="140" cy="138" r="97" fill="#0d1b24" stroke="#3cc6a3" stroke-width="3" />
              <circle cx="140" cy="138" r="92" fill="#eef9ff" opacity="${apOpacity[state.leftAp]}" />
              <g clip-path="url(#clipL5)" opacity="${apOpacity[state.leftAp]}">${renderCellCluster(140, 138, 1.45, 3)}</g>
              <!-- 左光圈盤示意 -->
              <circle cx="140" cy="264" r="26" fill="#243a47" stroke="#7ea2b8" stroke-width="1.5" />
              <circle cx="140" cy="264" r="${apRadius[state.leftAp]}" fill="#ffd84a" />
              <text x="206" y="268" fill="#7ee3bd" font-size="11" font-weight="800">左機：${state.leftAp === "small" ? "小光圈" : state.leftAp === "mid" ? "中光圈" : "大光圈"}</text>

              <!-- 右機 -->
              <circle cx="380" cy="138" r="97" fill="#0d1b24" stroke="#f28c38" stroke-width="3" />
              <circle cx="380" cy="138" r="92" fill="#eef9ff" opacity="${apOpacity[state.rightAp]}" />
              <g clip-path="url(#clipR5)" opacity="${apOpacity[state.rightAp]}">${renderCellCluster(380, 138, 1.45, 3)}</g>
              <!-- 右光圈盤示意 -->
              <circle cx="380" cy="264" r="26" fill="#243a47" stroke="#7ea2b8" stroke-width="1.5" />
              <circle cx="380" cy="264" r="${apRadius[state.rightAp]}" fill="#ffd84a" />
              <text x="446" y="268" fill="#ffbc7d" font-size="11" font-weight="800">右機：${state.rightAp === "small" ? "小光圈" : state.rightAp === "mid" ? "中光圈" : "大光圈"}</text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>進光量即時數據</span><span>倍率相同</span></div>
            <div class="bar-row">
              <span><i class="dot teal"></i>左機亮度</span>
              <div class="bar-track"><div class="bar-fill teal" style="width:${Math.round(apOpacity[state.leftAp] * 92)}%"></div></div>
              <span>${Math.round(apOpacity[state.leftAp] * 92)}%</span>
            </div>
            <div class="bar-row">
              <span><i class="dot orange"></i>右機亮度</span>
              <div class="bar-track"><div class="bar-fill orange" style="width:${Math.round(apOpacity[state.rightAp] * 92)}%"></div></div>
              <span>${Math.round(apOpacity[state.rightAp] * 92)}%</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">任務 5 · 親手旋轉兩台顯微鏡的光圈盤</div>
              <h3>動手調整左右機光圈，觀察亮度變化</h3>
              <p class="panel-desc" style="margin-bottom:6px;"><strong>左機光圈：</strong></p>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;">
                ${[{ k: "small", t: "小光圈" }, { k: "mid", t: "中光圈" }, { k: "large", t: "大光圈" }].map((a) => `
                  <button type="button" class="tool-btn ${state.leftAp === a.k ? "active" : ""}" style="padding:7px 4px;font-size:12px;" data-lap="${a.k}">${a.t}</button>
                `).join("")}
              </div>
              <p class="panel-desc" style="margin-bottom:6px;"><strong>右機光圈：</strong></p>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px;">
                ${[{ k: "small", t: "小光圈" }, { k: "mid", t: "中光圈" }, { k: "large", t: "大光圈" }].map((a) => `
                  <button type="button" class="tool-btn ${state.rightAp === a.k ? "active" : ""}" style="padding:7px 4px;font-size:12px;" data-rap="${a.k}">${a.t}</button>
                `).join("")}
              </div>
              <hr style="border:none;border-top:1px solid #e4ddce;margin:10px 0;" />
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:13px;font-weight:800;">
                <span>放大倍率相同時亮度：小光圈</span>
                <select id="selT5B" style="padding:5px 8px;border-radius:8px;border:1.5px solid #172b3a;font-weight:800;">
                  <option value="">請選</option><option value=">" ${state.t5Bright === ">" ? "selected" : ""}>＞</option><option value="=" ${state.t5Bright === "=" ? "selected" : ""}>＝</option><option value="<" ${state.t5Bright === "<" ? "selected" : ""}>＜</option>
                </select>
                <span>大光圈</span>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck5" style="width:100%;">核對任務 5 答案</button>
              ${state.t5Checked ? (ok5
                ? `<div class="insight-pill success">答對了！光圈孔徑越大，進光量越多，視野越亮（小光圈 ＜ 大光圈）！</div>
                   <button type="button" class="tool-btn orange-action" id="btnGo6" style="width:100%;margin-top:8px;">前往任務 6：粗／細調節輪功能比較 →</button>`
                : `<div class="insight-pill warn">把左機調成「小光圈」、右機調成「大光圈」，對比一下哪一邊比較亮喔！</div>`
              ) : ""}
            </div>
          `;
        } else {
          const ok6 = state.t6FineStage === "no" && state.t6CoarseStage === "yes";
          // 載物台高度：粗調節輪大幅移動（±42px），細調節輪幾乎不動（±1.5px）
          const stageY = 188 + (50 - state.coarse) * 0.85 + (50 - state.fine) * 0.03;
          const blurPx = Number((Math.abs(state.coarse - 50) * 0.16 + Math.abs(state.fine - 50) * 0.07).toFixed(1));

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">任務 6 · 10X 物鏡 × 粗／細調節輪聯動</span>
              <span class="bench-premise">同時觀察「載物台高度」與「目鏡影像清晰度」</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <clipPath id="clip6"><circle cx="362" cy="152" r="108" /></clipPath>
                <filter id="blur6"><feGaussianBlur stdDeviation="${blurPx}" /></filter>
              </defs>

              <!-- 左側：載物台側面高度刻度 -->
              <rect x="24" y="26" width="186" height="254" rx="12" fill="rgba(10,22,30,0.55)" stroke="#385b70" stroke-width="1.5" />
              <text x="117" y="48" text-anchor="middle" fill="#d9ebf5" font-size="12" font-weight="800">載物台側面高度</text>
              <!-- 10X 物鏡 -->
              <rect x="97" y="64" width="40" height="12" rx="3" fill="#9fb2bf" />
              <rect x="106" y="76" width="22" height="44" rx="3" fill="#3cc6a3" />
              <text x="117" y="102" text-anchor="middle" fill="#0d241d" font-size="10" font-weight="900">10X</text>

              <!-- 高度刻度線 -->
              <line x1="46" y1="132" x2="46" y2="246" stroke="#7ea2b8" stroke-width="1.5" />
              ${[0, 1, 2, 3, 4].map((i) => `<line x1="40" y1="${132 + i * 28}" x2="52" y2="${132 + i * 28}" stroke="#7ea2b8" stroke-width="1.5" />`).join("")}

              <!-- 會上下移動的載物台 -->
              <rect x="64" y="${stageY}" width="110" height="11" rx="3" fill="#f28c38" />
              <rect x="92" y="${stageY - 6}" width="54" height="6" rx="2" fill="#e6f7ff" />
              <text x="117" y="${stageY + 26}" text-anchor="middle" fill="#ffbc7d" font-size="10" font-weight="800">載物台位置</text>

              <!-- 右側：10X 目鏡視野 -->
              <circle cx="362" cy="152" r="113" fill="#0d1b24" stroke="${blurPx <= 0.8 ? "#3cc6a3" : "#9ec0d4"}" stroke-width="3" />
              <circle cx="362" cy="152" r="108" fill="#eff8fc" />
              <g clip-path="url(#clip6)" filter="url(#blur6)">
                ${renderCellCluster(362, 152, 1.9, 2)}
              </g>
              <text x="362" y="290" text-anchor="middle" fill="${blurPx <= 0.8 ? "#7ee3bd" : "#a8cadc"}" font-size="11" font-weight="800">
                ${blurPx <= 0.8 ? "✔ 已達最清晰焦距！（模糊度 " + blurPx + "px）" : "目前模糊度：" + blurPx + "px（先調粗調節輪，再用細調節輪微調）"}
              </text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>實測操作紀錄</span><span>先粗後細</span></div>
            <div class="legend-row">
              <span><i class="dot orange"></i>粗調節輪：載物台明顯升降，影像「快速」變清晰或模糊</span>
              <span><i class="dot teal"></i>細調節輪：載物台幾乎不動，影像「逐漸」變清晰或模糊</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">任務 6 · 親手轉動兩個調節輪</div>
              <div class="slider-group">
                <div class="slider-label">
                  <span>⚙️ 粗調節輪（目標約 50）</span>
                  <span>${state.coarse}</span>
                </div>
                <input type="range" id="slCoarse6" min="0" max="100" value="${state.coarse}" />
              </div>
              <div class="slider-group">
                <div class="slider-label">
                  <span>🔩 細調節輪（微調至最清晰）</span>
                  <span>${state.fine}</span>
                </div>
                <input type="range" id="slFine6" min="0" max="100" value="${state.fine}" />
              </div>
              <hr style="border:none;border-top:1px solid #e4ddce;margin:10px 0;" />
              <p class="panel-desc" style="margin-bottom:6px;"><strong>1. 轉動「細調節輪」時，載物台有什麼變化？</strong></p>
              <div class="tool-btn-grid" style="margin-bottom:8px;">
                <button type="button" class="choice-btn ${state.t6FineStage === "yes" ? "selected" : ""}" data-t6f="yes">□ 上升或下降</button>
                <button type="button" class="choice-btn ${state.t6FineStage === "no" ? "selected" : ""}" data-t6f="no">□ 沒有明顯變化</button>
              </div>
              <p class="panel-desc" style="margin-bottom:6px;"><strong>2. 轉動「粗調節輪」時，載物台有什麼變化？</strong></p>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="choice-btn ${state.t6CoarseStage === "yes" ? "selected" : ""}" data-t6c="yes">□ 上升或下降</button>
                <button type="button" class="choice-btn ${state.t6CoarseStage === "no" ? "selected" : ""}" data-t6c="no">□ 沒有明顯變化</button>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck6" style="width:100%;">核對任務 6 答案</button>
              ${state.t6Checked ? (ok6
                ? `<div class="insight-pill success">${api.isComplete() ? "★ 任務 4～6 全部通關！接著前往右側「任務 7：複式 vs. 解剖顯微鏡成像台」！" : "任務 6 答對！記得確認任務 4、5 也都完成並有滑動過兩個調節輪就能點亮星星喔！"}</div>`
                : `<div class="insight-pill warn">請親自拉動上方「粗調節輪」與「細調節輪」，盯著左圖橘色載物台有沒有明顯移動！</div>`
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

        // 事件綁定
        const s4b = container.querySelector("#selT4B");
        const s4s = container.querySelector("#selT4S");
        if (s4b) s4b.addEventListener("change", () => { state.t4Bright = s4b.value; state.t4Checked = false; });
        if (s4s) s4s.addEventListener("change", () => { state.t4Size = s4s.value; state.t4Checked = false; });
        const b4 = container.querySelector("#btnCheck4");
        if (b4) b4.addEventListener("click", () => { state.t4Checked = true; render(); });
        const go5 = container.querySelector("#btnGo5");
        if (go5) go5.addEventListener("click", () => { state.step = 1; render(); });

        container.querySelectorAll("[data-lap]").forEach((btn) => {
          btn.addEventListener("click", () => { state.leftAp = btn.getAttribute("data-lap"); render(); });
        });
        container.querySelectorAll("[data-rap]").forEach((btn) => {
          btn.addEventListener("click", () => { state.rightAp = btn.getAttribute("data-rap"); render(); });
        });
        const s5b = container.querySelector("#selT5B");
        if (s5b) s5b.addEventListener("change", () => { state.t5Bright = s5b.value; state.t5Checked = false; });
        const b5 = container.querySelector("#btnCheck5");
        if (b5) b5.addEventListener("click", () => { state.t5Checked = true; render(); });
        const go6 = container.querySelector("#btnGo6");
        if (go6) go6.addEventListener("click", () => { state.step = 2; render(); });

        const c6 = container.querySelector("#slCoarse6");
        if (c6) c6.addEventListener("input", () => { state.coarse = Number(c6.value); state.movedCoarse = true; render(); });
        const f6 = container.querySelector("#slFine6");
        if (f6) f6.addEventListener("input", () => { state.fine = Number(f6.value); state.movedFine = true; render(); });

        container.querySelectorAll("[data-t6f]").forEach((btn) => {
          btn.addEventListener("click", () => { state.t6FineStage = btn.getAttribute("data-t6f"); state.t6Checked = false; render(); });
        });
        container.querySelectorAll("[data-t6c]").forEach((btn) => {
          btn.addEventListener("click", () => { state.t6CoarseStage = btn.getAttribute("data-t6c"); state.t6Checked = false; render(); });
        });
        const b6 = container.querySelector("#btnCheck6");
        if (b6) b6.addEventListener("click", () => { state.t6Checked = true; render(); });
      }

      render();
    },
  });
})(window);
