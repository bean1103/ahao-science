/**
 * exp-3-1.js｜3-1 探究實作：功－外力大小對物體運動的影響（講義 P.71–73）
 * 對應 Javalab Shopping Cart：對 1 kg 購物車施不同外力 1 秒，記錄距離、末速度與作功 W = F × S
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g9-1-exp-3-1",
    code: "CH3 · 3-1",
    title: "探究實作｜功－外力大小對物體運動的影響",
    subtitle: "對應講義 P.71–73｜推 1 kg 購物車持續 1 秒，觀察位移 S、末速度 v 與外力作功 W = F × S",

    mount(container, api) {
      const steps = ["1. 推動購物車實測（1 秒）", "2. 講義作功公式核對"];
      const state = {
        step: 0,
        force: 5, // 5, 10, 15 N
        records: {},
        progress: 0, // 0..1
        running: false,
        qWork: "",   // fs
        qZero: "",   // perp
        checked: false,
      };

      let rafId = null;
      function stopAnim() {
        state.running = false;
        if (rafId) { global.cancelAnimationFrame(rafId); rafId = null; }
      }

      function checkDone() {
        const expOk = Object.keys(state.records).length >= 3;
        const qOk = state.qWork === "fs" && state.qZero === "perp";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function pushCart() {
        stopAnim();
        const F = state.force;
        const m = 1;
        const a = F / m;
        const S = 0.5 * a * 1 * 1; // 1 秒位移 (m)
        const v = a * 1;
        const W = F * S;
        state.running = true;
        state.progress = 0;
        const startTs = global.performance.now();
        render();

        const tick = (now) => {
          if (!state.running) return;
          const p = Math.min(1, (now - startTs) / 900);
          state.progress = p;
          const curS = S * p * p; // 等加速度位移與 t^2 成正比
          const cart = container.querySelector("#cartGrp");
          const sTxt = container.querySelector("#liveCartS");
          if (cart) cart.setAttribute("transform", `translate(${(72 + (curS / 8) * 355).toFixed(1)}, 172)`);
          if (sTxt) sTxt.textContent = `位移 S = ${curS.toFixed(2)} m ｜ 末速 v = ${(v * p).toFixed(1)} m/s`;
          if (p >= 1) {
            state.running = false;
            state.records[F] = { F, S: Number(S.toFixed(2)), v: Number(v.toFixed(1)), W: Number(W.toFixed(1)) };
            render();
            return;
          }
          rafId = global.requestAnimationFrame(tick);
        };
        rafId = global.requestAnimationFrame(tick);
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { stopAnim(); state.step = idx; render(); });

        const rows = [5, 10, 15].map((f) => state.records[f]).filter(Boolean);
        const rec = state.records[state.force];
        const curS = rec ? rec.S : 0;
        const qOk = state.qWork === "fs" && state.qZero === "perp";

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 對 1 kg 購物車施力 1 秒，測完 3 組推力</div>
              <h3>觀察外力大小如何影響 1 秒後的距離與速度</h3>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;">
                ${[5, 10, 15].map((f) => `
                  <button type="button" class="tool-btn ${state.force === f ? "active" : ""}" data-f="${f}">
                    ${state.records[f] ? "✓ " : ""}${f} N
                  </button>
                `).join("")}
              </div>
              <button type="button" class="tool-btn orange-action" id="btnPush31" style="width:100%;margin-bottom:10px;" ${state.running ? "disabled" : ""}>
                🛒 施力 ${state.force} N 推動 1 秒！
              </button>
              <table class="mini-table">
                <thead><tr><th>外力 F</th><th>1秒位移 S</th><th>末速 v</th><th>作功 W=F×S</th></tr></thead>
                <tbody>
                  ${rows.length ? rows.map((r) => `<tr><td>${r.F} N</td><td>${r.S} m</td><td>${r.v} m/s</td><td><strong>${r.W} J</strong></td></tr>`).join("") : `<tr><td colspan="4">請依序測試 5 N、10 N、15 N！</td></tr>`}
                </tbody>
              </table>
              <button type="button" class="tool-btn teal-action" id="btnNext31" style="width:100%;margin-top:10px;" ${rows.length >= 3 ? "" : "disabled"}>
                ${rows.length >= 3 ? "前往作功結論核對 →" : `請測完 3 種推力（目前 ${rows.length}/3）`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.73 功的定義與條件</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 外力 F 沿運動方向推動距離 S，作功 W 的計算式為何？
                  <select id="q31a" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="fs" ${state.qWork === "fs" ? "selected" : ""}>W ＝ F × S（單位：焦耳 J），且轉換為購物車增加的動能</option>
                    <option value="ft" ${state.qWork === "ft" ? "selected" : ""}>W ＝ F ÷ S</option>
                  </select>
                </label>
                <label>(2) 下列哪種情況外力「作功為 0」？
                  <select id="q31b" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="push_move" ${state.qZero === "push_move" ? "selected" : ""}>水平推購物車前進 5 公尺</option>
                    <option value="perp" ${state.qZero === "perp" ? "selected" : ""}>手提書包「水平等速」走路（向上施力與水平位移垂直）</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck31" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 3-1 功！外力作功 W = F × S，施力與位移垂直或位移為 0 時作功為 0！</div>`
                : `<div class="insight-pill warn">小提醒：功的定義是「施力 × 同方向位移」，力與位移垂直時作功為 0 喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">1 kg 購物車光滑軌道（推動 1 秒）</span>
                  <span class="bench-premise" id="liveCartS">${rec ? `位移 S = ${rec.S} m ｜ 作功 W = ${rec.W} J` : "選擇推力後按下推動"}</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 275" xmlns="http://www.w3.org/2000/svg">
                  <rect x="24" y="206" width="472" height="24" rx="4" fill="#2d4c5c" />
                  ${[0, 2, 4, 6, 8].map((m) => {
                    const x = 72 + (m / 8) * 355;
                    return `<line x1="${x}" y1="206" x2="${x}" y2="230" stroke="#9ec5db" stroke-width="1.5" />
                            <text x="${x}" y="248" text-anchor="middle" fill="#cde3ef" font-size="10" font-weight="800">${m} m</text>`;
                  }).join("")}
                  <g id="cartGrp" transform="translate(${(72 + (curS / 8) * 355).toFixed(1)}, 172)">
                    <line x1="${-28 - state.force * 2.2}" y1="4" x2="-24" y2="4" stroke="#f28c38" stroke-width="5" stroke-linecap="round" />
                    <polygon points="-24,-3 -12,4 -24,11" fill="#f28c38" />
                    <text x="${-26 - state.force}" y="-10" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">F=${state.force}N</text>
                    <rect x="-24" y="-14" width="48" height="32" rx="6" fill="#3cc6a3" stroke="#fff" stroke-width="2" />
                    <text x="0" y="6" text-anchor="middle" fill="#0d2b24" font-size="11" font-weight="900">1 kg</text>
                    <circle cx="-14" cy="24" r="6" fill="#172b3a" stroke="#fff" stroke-width="2" />
                    <circle cx="14" cy="24" r="6" fill="#172b3a" stroke="#fff" stroke-width="2" />
                  </g>
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-f]").forEach((b) => {
          b.addEventListener("click", () => { stopAnim(); state.force = Number(b.dataset.f); render(); });
        });
        const bp = container.querySelector("#btnPush31");
        if (bp) bp.addEventListener("click", pushCart);
        const bn = container.querySelector("#btnNext31");
        if (bn) bn.addEventListener("click", () => { stopAnim(); state.step = 1; render(); });
        const qa = container.querySelector("#q31a");
        const qb = container.querySelector("#q31b");
        if (qa) qa.addEventListener("change", () => { state.qWork = qa.value; state.checked = false; });
        if (qb) qb.addEventListener("change", () => { state.qZero = qb.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck31");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
      return () => stopAnim();
    },
  });
})(window);
