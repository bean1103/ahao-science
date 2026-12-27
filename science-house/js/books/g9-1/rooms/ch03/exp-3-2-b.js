/**
 * exp-3-2-b.js｜3-2 探究實作：重力位能的秘密──高度與質量的關係（講義 P.82）
 * 控制變因改變質量（1 本 vs 3 本）與高度（30 cm vs 90 cm），觀察落下聲響分貝與黏土凹陷深度，歸納 Ep = mgh
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g9-1-exp-3-2-b",
    code: "CH3 · 3-2B",
    title: "探究實作｜重力位能的秘密（高度與質量）",
    subtitle: "對應講義 P.82｜實測不同高度與質量落體的聲響與凹陷深度，推導重力位能 Ep = mgh",

    mount(container, api) {
      const steps = ["1. 調整高度與質量實測", "2. 重力位能與高空墜物討論"];
      const state = {
        step: 0,
        massKg: 0.5, // 0.5 or 1.5 kg
        heightCm: 30, // 30 or 90 cm
        dropped: false,
        records: {},
        qFormula: "", // mgh
        qSafety: "",  // danger
        checked: false,
      };

      function calcEp(m, hCm) {
        return Number((m * 9.8 * (hCm / 100)).toFixed(2));
      }

      function hasHeightCmp() {
        const vals = Object.values(state.records);
        return vals.some((a) => vals.some((b) => a.m === b.m && a.h !== b.h));
      }
      function hasMassCmp() {
        const vals = Object.values(state.records);
        return vals.some((a) => vals.some((b) => a.h === b.h && a.m !== b.m));
      }

      function checkDone() {
        const qOk = state.qFormula === "mgh" && state.qSafety === "danger";
        if (state.checked && hasHeightCmp() && hasMassCmp() && qOk) api.markComplete();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const ep = calcEp(state.massKg, state.heightCm);
        const dentMm = state.dropped ? Math.round(ep * 4.2) : 0;
        const db = state.dropped ? Math.round(52 + ep * 3.1) : 0;
        const hCmp = hasHeightCmp();
        const mCmp = hasMassCmp();
        const rows = Object.values(state.records);
        const qOk = state.qFormula === "mgh" && state.qSafety === "danger";

        const yTop = state.dropped ? 212 + dentMm * 0.25 : 190 - state.heightCm * 1.45;
        const books = state.massKg > 1 ? 3 : 1;

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 控制變因實測重力位能（講義 P.82）</div>
              <h3>改變高度或書本數量後釋放，觀察黏土凹陷與聲響</h3>
              <div style="font-size:12px;font-weight:800;margin-bottom:5px;">選擇書本質量：</div>
              <div class="tool-btn-grid" style="margin-bottom:8px;">
                <button type="button" class="tool-btn ${state.massKg === 0.5 ? "active" : ""}" data-m="0.5">1 本書（0.5 kg）</button>
                <button type="button" class="tool-btn ${state.massKg === 1.5 ? "active" : ""}" data-m="1.5">3 本書（1.5 kg）</button>
              </div>
              <div style="font-size:12px;font-weight:800;margin-bottom:5px;">選擇釋放高度：</div>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn ${state.heightCm === 30 ? "active" : ""}" data-h="30">低處（30 cm）</button>
                <button type="button" class="tool-btn ${state.heightCm === 90 ? "active" : ""}" data-h="90">高處（90 cm）</button>
              </div>
              <button type="button" class="tool-btn orange-action" id="btnDrop32b" style="width:100%;margin-bottom:8px;">⬇️ 釋放落書並測量</button>
              <table class="mini-table">
                <thead><tr><th>質量</th><th>高度</th><th>重力位能</th><th>凹陷 / 聲響</th></tr></thead>
                <tbody>
                  ${rows.length ? rows.map((r) => `<tr><td>${r.m} kg</td><td>${r.h} cm</td><td><strong>${r.ep} J</strong></td><td>${r.dent}mm / ${r.db}dB</td></tr>`).join("") : `<tr><td colspan="4">請至少完成「同質比高」與「同高比質」對照！</td></tr>`}
                </tbody>
              </table>
              <div class="insight-pill ${hCmp && mCmp ? "success" : ""}">
                比高度：${hCmp ? "✔ 完成" : "待測"} ｜ 比質量：${mCmp ? "✔ 完成" : "待測"}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnNext32b" style="width:100%;margin-top:8px;" ${hCmp && mCmp ? "" : "disabled"}>
                ${hCmp && mCmp ? "前往講義高空墜物討論 →" : "完成兩組變因對照後解鎖"}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.82 歸納與生活應用</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 重力位能大小與物體質量 m、離地高度 h 的關係為何？
                  <select id="q32b1" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="mgh" ${state.qFormula === "mgh" ? "selected" : ""}>皆成正比（Ep = m g h），質量越大、高度越高，重力位能越大</option>
                    <option value="inv" ${state.qFormula === "inv" ? "selected" : ""}>高度越高，重力位能越小</option>
                  </select>
                </label>
                <label>(2) 為什麼從大樓 10 樓掉落一顆小螺絲或小石頭也非常危險？
                  <select id="q32b2" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="safe" ${state.qSafety === "safe" ? "selected" : ""}>質量小就一定安全</option>
                    <option value="danger" ${state.qSafety === "danger" ? "selected" : ""}>高度極高使重力位能很大，落地時全轉為巨大動能造成嚴重傷害</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck32b" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 3-2 重力位能的秘密！Ep = mgh，高空絕不可拋物！</div>`
                : `<div class="insight-pill warn">再檢查一下：高度越大、質量越大，重力位能越大喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">重力位能落體檢測台</span>
                  <span class="bench-premise">Ep = ${ep} J ｜ ${state.dropped ? `聲響 ${db} dB` : "準備釋放"}</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 285" xmlns="http://www.w3.org/2000/svg">
                  <!-- 高度尺 -->
                  <line x1="90" y1="45" x2="90" y2="232" stroke="#9ec5db" stroke-width="2" />
                  <line x1="82" y1="60" x2="98" y2="60" stroke="#ffd84a" stroke-width="2" />
                  <text x="72" y="64" text-anchor="end" fill="#ffd84a" font-size="10" font-weight="800">90cm</text>
                  <line x1="82" y1="146" x2="98" y2="146" stroke="#3cc6a3" stroke-width="2" />
                  <text x="72" y="150" text-anchor="end" fill="#3cc6a3" font-size="10" font-weight="800">30cm</text>
                  <text x="72" y="232" text-anchor="end" fill="#b8d0de" font-size="10" font-weight="800">0cm</text>

                  <!-- 書本堆 -->
                  <g transform="translate(260, ${yTop.toFixed(1)})">
                    ${Array.from({ length: books }).map((_, i) => `
                      <rect x="-56" y="${-16 - i * 16}" width="112" height="14" rx="3" fill="${i % 2 === 0 ? "#f28c38" : "#e36d2d"}" stroke="#fff" stroke-width="1.5" />
                    `).join("")}
                    <text x="0" y="${-20 - books * 16}" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">${state.massKg} kg（${books} 本）</text>
                  </g>

                  <!-- 測試黏土墊 -->
                  <path d="M 140 232 L 195 232 Q 260 ${232 + dentMm * 0.7} 325 232 L 380 232 L 380 264 L 140 264 Z" fill="#b88b67" stroke="#e6c8a8" stroke-width="2" />
                  <text x="260" y="255" text-anchor="middle" fill="#2b1b0e" font-size="11" font-weight="900">
                    ${state.dropped ? `撞擊凹陷深度：${dentMm} mm ｜ 聲響 ${db} dB` : "平整黏土吸收墊（等待撞擊）"}
                  </text>
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-m]").forEach((b) => {
          b.addEventListener("click", () => { state.massKg = Number(b.dataset.m); state.dropped = false; render(); });
        });
        container.querySelectorAll("[data-h]").forEach((b) => {
          b.addEventListener("click", () => { state.heightCm = Number(b.dataset.h); state.dropped = false; render(); });
        });
        const bd = container.querySelector("#btnDrop32b");
        if (bd) {
          bd.addEventListener("click", () => {
            state.dropped = true;
            const epVal = calcEp(state.massKg, state.heightCm);
            state.records[`${state.massKg}-${state.heightCm}`] = {
              m: state.massKg,
              h: state.heightCm,
              ep: epVal,
              dent: Math.round(epVal * 4.2),
              db: Math.round(52 + epVal * 3.1),
            };
            render();
          });
        }
        const bn = container.querySelector("#btnNext32b");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q32b1");
        const q2 = container.querySelector("#q32b2");
        if (q1) q1.addEventListener("change", () => { state.qFormula = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qSafety = q2.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck32b");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
