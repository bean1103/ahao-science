/**
 * exp-2-2.js｜2-2 探究實作：影響加速度的因素（講義 P.39–40）
 * 滑板＋地磚距離(8 m)＋計時器：驗證 A（同質量比推力）＆驗證 B（同推力比質量）→ F = ma
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g9-1-exp-2-2",
    code: "CH2 · 2-2",
    title: "探究實作｜影響加速度的因素（滑板實驗）",
    subtitle: "對應講義 P.39–40｜控制變因實測外力 F 與質量 m 對滑板加速度 a 的影響，歸納 F = ma",

    mount(container, api) {
      const steps = ["1. 驗證 A＆B：滑板實測紀錄", "2. 歸納牛頓第二運動定律"];
      const state = {
        step: 0,
        force: 20, // 10 N or 20 N or 40 N
        mass: 40,  // 40 kg (輕) or 80 kg (重)
        records: {}, // key: `${F}-${m}` => { F, m, a, t }
        animX: 0,
        running: false,
        qForce: "", // direct
        qMass: "",  // inverse
        checked: false,
      };

      let rafId = null;
      function stopAnim() {
        state.running = false;
        if (rafId) { global.cancelAnimationFrame(rafId); rafId = null; }
      }

      function hasVerifyA() {
        // 同質量不同外力
        const vals = Object.values(state.records);
        return vals.some((r1) => vals.some((r2) => r1.m === r2.m && r1.F !== r2.F));
      }
      function hasVerifyB() {
        // 同外力不同質量
        const vals = Object.values(state.records);
        return vals.some((r1) => vals.some((r2) => r1.F === r2.F && r1.m !== r2.m));
      }

      function checkDone() {
        const qOk = state.qForce === "direct" && state.qMass === "inverse";
        if (state.checked && hasVerifyA() && hasVerifyB() && qOk) api.markComplete();
      }

      function launchBoard() {
        stopAnim();
        const a = state.force / state.mass; // m/s^2
        const dist = 8; // 8 m 地磚跑道
        const totalT = Math.sqrt((2 * dist) / a);
        state.running = true;
        state.animX = 0;
        const startTs = global.performance.now();
        render();

        const tick = (now) => {
          if (!state.running) return;
          const elapsed = ((now - startTs) / 1000) * 2.2; // 加速播放便於觀察
          const s = Math.min(dist, 0.5 * a * elapsed * elapsed);
          state.animX = s / dist;
          const skater = container.querySelector("#skaterGrp");
          const timerTxt = container.querySelector("#liveTimer22");
          if (skater) skater.setAttribute("transform", `translate(${(68 + state.animX * 365).toFixed(1)}, 170)`);
          if (timerTxt) timerTxt.textContent = `經過時間：${Math.min(totalT, elapsed).toFixed(2)} 秒`;
          if (s >= dist) {
            state.running = false;
            state.records[`${state.force}-${state.mass}`] = {
              F: state.force,
              m: state.mass,
              a: Number(a.toFixed(2)),
              t: Number(totalT.toFixed(2)),
            };
            render();
            return;
          }
          rafId = global.requestAnimationFrame(tick);
        };
        rafId = global.requestAnimationFrame(tick);
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          stopAnim();
          state.step = idx;
          render();
        });

        const vA = hasVerifyA();
        const vB = hasVerifyB();
        const curA = (state.force / state.mass).toFixed(2);
        const rows = Object.values(state.records);
        const qOk = state.qForce === "direct" && state.qMass === "inverse";

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 控制變因實測滑板衝刺（跑道 8 公尺）</div>
              <h3>先固定質量改推力（驗證 A），再固定推力改質量（驗證 B）</h3>
              <div style="font-size:12px;font-weight:800;margin-bottom:5px;">選擇外力大小 F：</div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px;">
                ${[10, 20, 40].map((f) => `<button type="button" class="tool-btn ${state.force === f ? "active" : ""}" data-f="${f}">${f} N</button>`).join("")}
              </div>
              <div style="font-size:12px;font-weight:800;margin-bottom:5px;">選擇總質量 m（滑板＋同學）：</div>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn ${state.mass === 40 ? "active" : ""}" data-m="40">輕（40 kg）</button>
                <button type="button" class="tool-btn ${state.mass === 80 ? "active" : ""}" data-m="80">重（80 kg）</button>
              </div>
              <button type="button" class="tool-btn orange-action" id="btnPush22" style="width:100%;margin-bottom:8px;" ${state.running ? "disabled" : ""}>
                🚀 開始推動並計時（8 m）
              </button>
              <table class="mini-table">
                <thead><tr><th>推力 F</th><th>質量 m</th><th>耗時 t</th><th>加速度 a</th></tr></thead>
                <tbody>
                  ${rows.length ? rows.map((r) => `<tr><td>${r.F} N</td><td>${r.m} kg</td><td>${r.t} s</td><td><strong>${r.a} m/s²</strong></td></tr>`).join("") : `<tr><td colspan="4">尚無紀錄，請按下推動計時！</td></tr>`}
                </tbody>
              </table>
              <div class="insight-pill ${vA && vB ? "success" : ""}">
                驗證 A（同 m 比 F）：${vA ? "✔ 完成" : "待測"} ｜ 驗證 B（同 F 比 m）：${vB ? "✔ 完成" : "待測"}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnNext22" style="width:100%;margin-top:8px;" ${vA && vB ? "" : "disabled"}>
                ${vA && vB ? "前往歸納 F = ma 結論 →" : "完成驗證 A 與驗證 B 後解鎖下一步"}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.40 數據歸納與討論</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 質量 m 固定時，外力 F 越大，加速度 a 變化為何？
                  <select id="q22f" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="direct" ${state.qForce === "direct" ? "selected" : ""}>成正比（推力變 2 倍，加速度也變 2 倍）</option>
                    <option value="inverse" ${state.qForce === "inverse" ? "selected" : ""}>成反比（推力越大，加速度越小）</option>
                  </select>
                </label>
                <label>(2) 外力 F 固定時，質量 m 越大，加速度 a 變化為何？
                  <select id="q22m" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="direct" ${state.qMass === "direct" ? "selected" : ""}>成正比（越重加速越快）</option>
                    <option value="inverse" ${state.qMass === "inverse" ? "selected" : ""}>成反比（質量變 2 倍，加速度變為 1/2）</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck22" style="width:100%;">核對結論</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 2-2！結合兩項實驗即得牛頓第二運動定律：F = m × a！</div>`
                : `<div class="insight-pill warn">對照剛剛的實驗表：同質量推力 2 倍→a 變 2 倍（正比）；同推力質量 2 倍→a 變一半（反比）！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">8 公尺地磚滑板跑道</span>
                  <span class="bench-premise" id="liveTimer22">理論加速度 a = ${curA} m/s²</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 285" xmlns="http://www.w3.org/2000/svg">
                  <!-- 地磚刻度 0~8m -->
                  <rect x="28" y="206" width="464" height="34" rx="4" fill="#2c4a5c" stroke="#537c94" />
                  ${[0, 2, 4, 6, 8].map((m) => {
                    const x = 68 + (m / 8) * 365;
                    return `<line x1="${x}" y1="206" x2="${x}" y2="240" stroke="#9ec5db" stroke-width="1.5" />
                            <text x="${x}" y="258" text-anchor="middle" fill="#cde3ef" font-size="10" font-weight="800">${m} m</text>`;
                  }).join("")}
                  <!-- 終點線 -->
                  <line x1="433" y1="86" x2="433" y2="206" stroke="#ffd84a" stroke-width="3" stroke-dasharray="6 4" />
                  <text x="433" y="76" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">🏁 終點 8 m</text>

                  <!-- 滑板與同學 -->
                  <g id="skaterGrp" transform="translate(${(68 + state.animX * 365).toFixed(1)}, 170)">
                    <!-- 推力箭頭 -->
                    <line x1="${-22 - state.force * 0.9}" y1="0" x2="-24" y2="0" stroke="#f28c38" stroke-width="5" stroke-linecap="round" />
                    <polygon points="-24,-7 -12,0 -24,7" fill="#f28c38" />
                    <text x="${-22 - state.force * 0.45}" y="-12" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">${state.force} N</text>
                    <!-- 滑板 -->
                    <rect x="-28" y="22" width="56" height="8" rx="4" fill="#3cc6a3" />
                    <circle cx="-18" cy="33" r="5" fill="#111" stroke="#fff" stroke-width="1.5" />
                    <circle cx="18" cy="33" r="5" fill="#111" stroke="#fff" stroke-width="1.5" />
                    <!-- 乘客（依質量變胖瘦） -->
                    <rect x="${state.mass === 80 ? -24 : -15}" y="-20" width="${state.mass === 80 ? 48 : 30}" height="42" rx="10" fill="${state.mass === 80 ? "#d96b52" : "#5ea8dc"}" stroke="#fff" stroke-width="2" />
                    <circle cx="0" cy="-32" r="12" fill="#ffe0c2" stroke="#fff" stroke-width="1.5" />
                    <text x="0" y="6" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">${state.mass}kg</text>
                  </g>
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-f]").forEach((b) => {
          b.addEventListener("click", () => { stopAnim(); state.force = Number(b.dataset.f); state.animX = 0; render(); });
        });
        container.querySelectorAll("[data-m]").forEach((b) => {
          b.addEventListener("click", () => { stopAnim(); state.mass = Number(b.dataset.m); state.animX = 0; render(); });
        });
        const bp = container.querySelector("#btnPush22");
        if (bp) bp.addEventListener("click", launchBoard);
        const bn = container.querySelector("#btnNext22");
        if (bn) bn.addEventListener("click", () => { stopAnim(); state.step = 1; render(); });
        const qf = container.querySelector("#q22f");
        const qm = container.querySelector("#q22m");
        if (qf) qf.addEventListener("change", () => { state.qForce = qf.value; state.checked = false; });
        if (qm) qm.addEventListener("change", () => { state.qMass = qm.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck22");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
      return () => stopAnim();
    },
  });
})(window);
