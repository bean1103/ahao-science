/**
 * exp-2-4.js｜2-4 探究實作：膠帶硬幣（講義 P.53）
 * 透明膠帶內緣搖動硬幣做圓周運動 → 停止搖動 → 垂直提起膠帶觀察硬幣沿切線飛出
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g9-1-exp-2-4",
    code: "CH2 · 2-4",
    title: "探究實作｜膠帶硬幣（圓周運動與向心力）",
    subtitle: "對應講義 P.53｜搖動透明膠帶使硬幣做圓周運動，再垂直提起觀察向心力消失後的飛行軌跡",

    mount(container, api) {
      const steps = ["1. 操作膠帶與硬幣", "2. 講義向心力討論核對"];
      const state = {
        step: 0,
        mode: "spin", // spin | stop | lift
        tested: { spin: true },
        angle: 0,
        flyDist: 0,
        qSource: "", // wall
        qPath: "",   // tangent
        checked: false,
      };

      let rafId = null;
      let lastTs = 0;

      function stopLoop() {
        if (rafId) { global.cancelAnimationFrame(rafId); rafId = null; }
      }

      function checkDone() {
        const expOk = state.tested.spin && state.tested.stop && state.tested.lift;
        const qOk = state.qSource === "wall" && state.qPath === "tangent";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function startLoop() {
        stopLoop();
        lastTs = global.performance.now();
        const tick = (now) => {
          const dt = Math.min(0.05, (now - lastTs) / 1000);
          lastTs = now;
          if (state.mode === "spin") {
            state.angle = (state.angle + dt * 3.6) % (Math.PI * 2);
            state.flyDist = 0;
          } else if (state.mode === "stop") {
            state.angle = (state.angle + dt * 0.7) % (Math.PI * 2);
            state.flyDist = 0;
          } else if (state.mode === "lift") {
            state.flyDist = Math.min(135, state.flyDist + dt * 160);
          }
          updateCoin();
          rafId = global.requestAnimationFrame(tick);
        };
        rafId = global.requestAnimationFrame(tick);
      }

      function updateCoin() {
        const cx = 250;
        const cy = 152;
        const r = 74;
        const coin = container.querySelector("#coinNode");
        const fcLine = container.querySelector("#fcArrow");
        const vLine = container.querySelector("#vArrow");
        const flyPath = container.querySelector("#flyTrail");
        if (!coin) return;

        const baseX = cx + Math.cos(state.angle) * r;
        const baseY = cy + Math.sin(state.angle) * r;
        // 切線單位向量（逆時針方向）
        const tx = -Math.sin(state.angle);
        const ty = Math.cos(state.angle);

        const curX = state.mode === "lift" ? baseX + tx * state.flyDist : baseX;
        const curY = state.mode === "lift" ? baseY + ty * state.flyDist : baseY;
        coin.setAttribute("transform", `translate(${curX.toFixed(1)}, ${curY.toFixed(1)})`);

        if (fcLine) {
          if (state.mode === "lift") {
            fcLine.setAttribute("opacity", "0");
          } else {
            fcLine.setAttribute("opacity", "1");
            fcLine.setAttribute("x1", baseX.toFixed(1));
            fcLine.setAttribute("y1", baseY.toFixed(1));
            fcLine.setAttribute("x2", (baseX + (cx - baseX) * 0.45).toFixed(1));
            fcLine.setAttribute("y2", (baseY + (cy - baseY) * 0.45).toFixed(1));
          }
        }
        if (vLine) {
          vLine.setAttribute("x1", curX.toFixed(1));
          vLine.setAttribute("y1", curY.toFixed(1));
          vLine.setAttribute("x2", (curX + tx * 36).toFixed(1));
          vLine.setAttribute("y2", (curY + ty * 36).toFixed(1));
        }
        if (flyPath) {
          if (state.mode === "lift") {
            flyPath.setAttribute("opacity", "1");
            flyPath.setAttribute("x1", baseX.toFixed(1));
            flyPath.setAttribute("y1", baseY.toFixed(1));
            flyPath.setAttribute("x2", curX.toFixed(1));
            flyPath.setAttribute("y2", curY.toFixed(1));
          } else {
            flyPath.setAttribute("opacity", "0");
          }
        }
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const testedCount = Object.keys(state.tested).length;
        const qOk = state.qSource === "wall" && state.qPath === "tangent";

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 依講義 P.53 操作三個階段</div>
              <h3>觀察硬幣的向心力箭頭與提起膠帶的飛出方向</h3>
              <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">
                <button type="button" class="tool-btn ${state.mode === "spin" ? "active" : ""}" id="btnSpin24">${state.tested.spin ? "✓ " : ""}🔄 ① 持續搖動膠帶（圓周運動）</button>
                <button type="button" class="tool-btn ${state.mode === "stop" ? "active" : ""}" id="btnStop24">${state.tested.stop ? "✓ " : ""}✋ ② 停止搖動膠帶（靠慣性滑轉漸慢）</button>
                <button type="button" class="tool-btn orange-action" id="btnLift24">${state.tested.lift ? "✓ " : ""}⬆️ ③ 垂直拿起膠帶！（向心力消失）</button>
              </div>
              <div class="insight-pill">
                ${state.mode === "spin"
                  ? "硬幣貼著膠帶內壁做圓周運動：青色箭頭是膠帶內壁給的「向心力（指向圓心）」，橘色箭頭是當下的「切線速度」。"
                  : state.mode === "stop"
                    ? "停止搖動後，因為桌面與內壁摩擦力，硬幣越轉越慢，但仍貼著內壁繞圓轉。"
                    : "⚡ 垂直拿起膠帶瞬間，向心力消失！硬幣因慣性直接沿著「當下速度的切線方向」直線飛出！"}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnNext24" style="width:100%;margin-top:10px;" ${testedCount >= 3 ? "" : "disabled"}>
                ${testedCount >= 3 ? "前往講義問題討論 →" : `請操作完 3 個階段（目前 ${testedCount}/3）`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.53 問題核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 硬幣能沿圓形軌道轉動，提供「向心力」的是什麼？
                  <select id="q24a" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="wall" ${state.qSource === "wall" ? "selected" : ""}>透明膠帶內壁對硬幣指向圓心的推力（正向力）</option>
                    <option value="gravity" ${state.qSource === "gravity" ? "selected" : ""}>地球對硬幣向下的萬有引力</option>
                  </select>
                </label>
                <label>(2) 當突然把膠帶垂直拿起來時，硬幣會朝哪個方向移動？
                  <select id="q24b" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="radial" ${state.qPath === "radial" ? "selected" : ""}>沿著圓心往外垂直射出</option>
                    <option value="tangent" ${state.qPath === "tangent" ? "selected" : ""}>沿著消失瞬間的「圓周切線方向」直線飛出</option>
                    <option value="still" ${state.qPath === "still" ? "selected" : ""}>立刻停在原地</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck24" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 2-4 膠帶硬幣！向心力一旦消失，物體必依慣性沿切線飛出！</div>`
                : `<div class="insight-pill warn">再看看剛剛提起膠帶時的虛線軌跡：是沿著圓的「切線」飛出去，不是從圓心往外射出喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">俯視角 · 透明膠帶圓周軌道</span>
                  <span class="bench-premise">${state.mode === "lift" ? "膠帶已提起（向心力 = 0）" : "膠帶平放桌面（提供向心力）"}</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 295" xmlns="http://www.w3.org/2000/svg">
                  <!-- 透明膠帶環 -->
                  <circle cx="250" cy="152" r="92" fill="none" stroke="${state.mode === "lift" ? "rgba(255,255,255,0.22)" : "rgba(180,224,242,0.55)"}" stroke-width="24" stroke-dasharray="${state.mode === "lift" ? "8 6" : "none"}" />
                  <circle cx="250" cy="152" r="80" fill="none" stroke="${state.mode === "lift" ? "rgba(255,255,255,0.25)" : "#e7f4fa"}" stroke-width="2" />
                  <circle cx="250" cy="152" r="4" fill="#ffd84a" />
                  <text x="250" y="170" text-anchor="middle" fill="#ffd84a" font-size="10" font-weight="800">圓心 O</text>

                  <!-- 飛出切線軌跡 -->
                  <line id="flyTrail" x1="0" y1="0" x2="0" y2="0" stroke="#ffd84a" stroke-width="3" stroke-dasharray="6 4" opacity="0" />
                  <!-- 向心力與切線速度箭頭 -->
                  <line id="fcArrow" x1="0" y1="0" x2="0" y2="0" stroke="#3cc6a3" stroke-width="4" stroke-linecap="round" />
                  <line id="vArrow" x1="0" y1="0" x2="0" y2="0" stroke="#f28c38" stroke-width="3.5" stroke-linecap="round" />

                  <!-- 硬幣 -->
                  <g id="coinNode" transform="translate(324, 152)">
                    <circle cx="0" cy="0" r="11" fill="#ffd84a" stroke="#996c14" stroke-width="2.5" />
                    <text x="0" y="3.5" text-anchor="middle" fill="#5e3e08" font-size="9" font-weight="900">10</text>
                  </g>
                </svg>
              </div>
              <div class="data-subcard">
                <div class="subcard-title"><span>向量箭頭圖例</span><span>圓周運動垂直關係</span></div>
                <div class="legend-row">
                  <span><i class="dot teal"></i>向心力 Fc（指向圓心）</span>
                  <span><i class="dot orange"></i>瞬間速度 v（沿切線方向）</span>
                </div>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        updateCoin();
        startLoop();

        const bindClick = (id, fn) => { const el = container.querySelector(id); if (el) el.addEventListener("click", fn); };
        bindClick("#btnSpin24", () => { state.mode = "spin"; state.tested.spin = true; render(); });
        bindClick("#btnStop24", () => { state.mode = "stop"; state.tested.stop = true; render(); });
        bindClick("#btnLift24", () => { state.mode = "lift"; state.flyDist = 0; state.tested.lift = true; render(); });
        bindClick("#btnNext24", () => { state.step = 1; render(); });
        const qa = container.querySelector("#q24a");
        const qb = container.querySelector("#q24b");
        if (qa) qa.addEventListener("change", () => { state.qSource = qa.value; state.checked = false; });
        if (qb) qb.addEventListener("change", () => { state.qPath = qb.value; state.checked = false; });
        bindClick("#btnCheck24", () => { state.checked = true; render(); });
      }

      render();
      return () => stopLoop();
    },
  });
})(window);
