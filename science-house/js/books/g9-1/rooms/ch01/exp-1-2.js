/**
 * exp-1-2.js｜1-2 探究實作：位置-時間關係圖（講義 P.9–11）
 * 模擬 6 組秘密任務直線運動（原點出發/左/右、折返、過原點、靜止），即時同步記錄 X-t 圖，並完成講義判讀挑戰
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const MISSIONS = [
    {
      id: "m1",
      name: "任務 A｜原點向右等速",
      desc: "從原點 (0) 出發，每秒向右走 0.5 格，不折返。",
      pts: [[0, 0], [4, 2], [8, 4], [12, 6], [16, 8]],
      feature: "通過原點起點、向上斜直線，速度固定向右。",
    },
    {
      id: "m2",
      name: "任務 B｜左側出發過原點",
      desc: "從原點左側 -4 出發，向右經過原點到 +4。",
      pts: [[0, -4], [4, -2], [8, 0], [12, 2], [16, 4]],
      feature: "t = 8 秒時 X = 0，代表物體通過原點！",
    },
    {
      id: "m3",
      name: "任務 C｜先右後停（靜止）",
      desc: "從原點出發向右到 +6，8 秒後原地靜止不動。",
      pts: [[0, 0], [4, 3], [8, 6], [12, 6], [16, 6]],
      feature: "8～16 秒呈現水平線，位置不變代表「靜止」。",
    },
    {
      id: "m4",
      name: "任務 D｜右側出發折返 1 次",
      desc: "從 +6 出發先向左走到 -2，第 8 秒折返向右走回 +4。",
      pts: [[0, 6], [4, 2], [8, -2], [12, 1], [16, 4]],
      feature: "第 8 秒出現 V 字轉折點，代表方向改變「折返 1 次」，且兩度通過原點。",
    },
    {
      id: "m5",
      name: "任務 E｜折返 2 次來回巡邏",
      desc: "從 0 出發到 +5 折返到 -3，再折返到 +3。",
      pts: [[0, 0], [5, 5], [11, -3], [16, 3]],
      feature: "圖形有 2 個尖端轉折點（t=5s、t=11s），代表折返 2 次。",
    },
    {
      id: "m6",
      name: "任務 F｜全程靜止待命",
      desc: "全程停在原點右側 +3 格處完全不動。",
      pts: [[0, 3], [4, 3], [8, 3], [12, 3], [16, 3]],
      feature: "從頭到尾都是水平直線，位移與路程皆為 0。",
    },
  ];

  function interpX(pts, t) {
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const [t0, x0] = pts[i - 1];
      const [t1, x1] = pts[i];
      if (t <= t1) {
        const r = (t - t0) / (t1 - t0);
        return x0 + (x1 - x0) * r;
      }
    }
    return pts[pts.length - 1][1];
  }

  SH.registerExperiment({
    id: "g9-1-exp-1-2",
    code: "CH1 · 1-2",
    title: "探究實作｜位置-時間關係圖（X-t 圖）",
    subtitle: "對應講義 P.9–11｜操作 6 組直線秘密任務，觀察數線走動與 X-t 折線圖的對應關係",

    mount(container, api) {
      const steps = ["1. 執行直線任務並繪製 X-t 圖", "2. 講義 X-t 圖判讀挑戰"];
      const state = {
        step: 0,
        missionId: "m1",
        tested: {},
        t: 0,
        playing: false,
        qRest: "",
        qTurn: "",
        qOrigin: "",
        qFast: "",
        checked: false,
      };

      let rafId = null;
      let lastTs = 0;

      function stopAnim() {
        state.playing = false;
        if (rafId) {
          global.cancelAnimationFrame(rafId);
          rafId = null;
        }
      }

      function getMission() {
        return MISSIONS.find((m) => m.id === state.missionId) || MISSIONS[0];
      }

      function checkDone() {
        const testedCount = Object.keys(state.tested).length;
        const qOk =
          state.qRest === "horizontal" &&
          state.qTurn === "vertex" &&
          state.qOrigin === "cross0" &&
          state.qFast === "steeper";
        if (state.checked && testedCount >= 3 && qOk) api.markComplete();
      }

      function startPlay() {
        stopAnim();
        state.t = 0;
        state.playing = true;
        state.tested[state.missionId] = true;
        lastTs = global.performance.now();
        render();

        const loop = (now) => {
          if (!state.playing) return;
          const dt = Math.min(0.05, (now - lastTs) / 1000);
          lastTs = now;
          state.t = Math.min(16, state.t + dt * 4); // 4 秒播完 0~16 秒
          updateVisual();
          if (state.t >= 16) {
            state.playing = false;
            render();
            return;
          }
          rafId = global.requestAnimationFrame(loop);
        };
        rafId = global.requestAnimationFrame(loop);
      }

      function mapT(t) {
        return 66 + (t / 16) * 412;
      }
      function mapXGraph(x) {
        // x in [-6, +8] -> y in [205, 45]
        return 145 - x * 11;
      }
      function mapXLine(x) {
        // number line x in [-6, +8] -> px in [66, 478]
        return 66 + ((x + 6) / 14) * 412;
      }

      function buildPath(pts, maxT) {
        const coords = [];
        for (let t = 0; t <= maxT; t += 0.25) {
          coords.push(`${mapT(t).toFixed(1)},${mapXGraph(interpX(pts, t)).toFixed(1)}`);
        }
        coords.push(`${mapT(maxT).toFixed(1)},${mapXGraph(interpX(pts, maxT)).toFixed(1)}`);
        return coords.join(" ");
      }

      function updateVisual() {
        const m = getMission();
        const curX = interpX(m.pts, state.t);
        const poly = container.querySelector("#xtPolyline");
        const dot = container.querySelector("#xtDot");
        const walker = container.querySelector("#lineWalker");
        const label = container.querySelector("#liveReadout");
        if (poly) poly.setAttribute("points", buildPath(m.pts, state.t));
        if (dot) {
          dot.setAttribute("cx", mapT(state.t).toFixed(1));
          dot.setAttribute("cy", mapXGraph(curX).toFixed(1));
        }
        if (walker) walker.setAttribute("transform", `translate(${mapXLine(curX).toFixed(1)}, 262)`);
        if (label) label.textContent = `t = ${state.t.toFixed(1)} 秒 ｜ X = ${curX >= 0 ? "+" : ""}${curX.toFixed(1)} 格`;
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          stopAnim();
          state.step = idx;
          render();
        });

        const m = getMission();
        const curX = interpX(m.pts, state.t);
        const testedCount = Object.keys(state.tested).length;
        const qOk =
          state.qRest === "horizontal" &&
          state.qTurn === "vertex" &&
          state.qOrigin === "cross0" &&
          state.qFast === "steeper";

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 選擇秘密任務並執行紀錄（至少實測 3 組）</div>
              <h3>${m.name}</h3>
              <p class="panel-desc">${m.desc}</p>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                ${MISSIONS.map((item) => `
                  <button type="button" class="tool-btn ${state.missionId === item.id ? "active" : ""}" data-mid="${item.id}" style="font-size:12px;padding:7px 8px;">
                    ${state.tested[item.id] ? "✓ " : ""}${item.name.split("｜")[1]}
                  </button>
                `).join("")}
              </div>
              <div class="slider-group">
                <div class="slider-label"><span>手動拖曳時間軸觀察位置</span><span>${state.t.toFixed(1)} 秒</span></div>
                <input type="range" id="timeSlider" min="0" max="16" step="0.5" value="${state.t}" />
              </div>
              <div class="tool-btn-grid" style="margin-top:8px;">
                <button type="button" class="tool-btn orange-action" id="btnPlayMission">▶ 開始走動記錄</button>
                <button type="button" class="tool-btn teal-action" id="btnNext12" ${testedCount >= 3 ? "" : "disabled"}>
                  ${testedCount >= 3 ? "前往判讀挑戰 →" : `已實測 ${testedCount}/3 組`}
                </button>
              </div>
              <div class="insight-pill">${m.feature}</div>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.10–11 X-t 圖形特徵核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 在 X-t 圖中，哪種線段代表物體「靜止不動」？
                  <select id="q12Rest" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="horizontal" ${state.qRest === "horizontal" ? "selected" : ""}>平行於時間軸的水平線（位置不隨時間改變）</option>
                    <option value="slant" ${state.qRest === "slant" ? "selected" : ""}>向上傾斜的直線</option>
                  </select>
                </label>
                <label>(2) 如何從 X-t 圖看出物體「折返（改變方向）」了幾次？
                  <select id="q12Turn" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="vertex" ${state.qTurn === "vertex" ? "selected" : ""}>看折線出現「上升轉下降」或「下降轉上升」的轉折點個數</option>
                    <option value="cross" ${state.qTurn === "cross" ? "selected" : ""}>看線段穿過原點 X=0 的次數</option>
                  </select>
                </label>
                <label>(3) X-t 圖線與橫軸（X = 0）相交，代表什麼意義？
                  <select id="q12Origin" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="stop" ${state.qOrigin === "stop" ? "selected" : ""}>物體速度變為 0 並停下來</option>
                    <option value="cross0" ${state.qOrigin === "cross0" ? "selected" : ""}>物體在該時刻「通過原點」</option>
                  </select>
                </label>
                <label>(4) 兩條斜直線相比，斜度（傾斜程度）越陡代表？
                  <select id="q12Fast" style="margin-top:3px;width:100%;padding:5px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="steeper" ${state.qFast === "steeper" ? "selected" : ""}>相同時間移動距離越大，速率越快</option>
                    <option value="slower" ${state.qFast === "slower" ? "selected" : ""}>移動距離越短，速率越慢</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck12" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 1-2 位置-時間關係圖！你已經能從 X-t 圖一眼看穿靜止、折返與快慢！</div>`
                : `<div class="insight-pill warn">再檢查一下：X = 0 的橫軸代表「原點」，尖端轉折才是「折返」喔！</div>`
              ) : ""}
            </div>
          `;
        }

        const gridY = [-4, -2, 0, 2, 4, 6, 8];
        const gridT = [0, 4, 8, 12, 16];

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">X-t 位置-時間記錄工作台</span>
                  <span class="bench-premise" id="liveReadout">t = ${state.t.toFixed(1)} 秒 ｜ X = ${curX >= 0 ? "+" : ""}${curX.toFixed(1)} 格</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg">
                  <!-- 座標網格 -->
                  ${gridY.map((xv) => {
                    const y = mapXGraph(xv);
                    const isZero = xv === 0;
                    return `<line x1="66" y1="${y}" x2="478" y2="${y}" stroke="${isZero ? "#ffd84a" : "rgba(255,255,255,0.14)"}" stroke-width="${isZero ? 2 : 1}" />
                            <text x="56" y="${y + 4}" text-anchor="end" fill="${isZero ? "#ffd84a" : "#b8d0de"}" font-size="10" font-weight="800">${xv > 0 ? "+" + xv : xv}</text>`;
                  }).join("")}
                  ${gridT.map((tv) => {
                    const x = mapT(tv);
                    return `<line x1="${x}" y1="45" x2="${x}" y2="205" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
                            <text x="${x}" y="220" text-anchor="middle" fill="#b8d0de" font-size="10" font-weight="800">${tv}s</text>`;
                  }).join("")}

                  <text x="20" y="130" fill="#d7e8f2" font-size="11" font-weight="800" transform="rotate(-90 20 130)" text-anchor="middle">位置 X（格）</text>
                  <text x="486" y="149" fill="#ffd84a" font-size="10" font-weight="800">原點</text>

                  <!-- 參考淡虛線（完整軌跡預告） -->
                  <polyline points="${buildPath(m.pts, 16)}" fill="none" stroke="rgba(60,198,163,0.22)" stroke-width="2" stroke-dasharray="5 5" />
                  <!-- 實時走過軌跡 -->
                  <polyline id="xtPolyline" points="${buildPath(m.pts, state.t)}" fill="none" stroke="#3cc6a3" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" />
                  <circle id="xtDot" cx="${mapT(state.t).toFixed(1)}" cy="${mapXGraph(curX).toFixed(1)}" r="6" fill="#f28c38" stroke="#fff" stroke-width="2" />

                  <!-- 下方真實直線數線跑道 -->
                  <rect x="44" y="236" width="452" height="52" rx="10" fill="rgba(10,24,34,0.65)" stroke="#35586e" />
                  <line x1="66" y1="262" x2="478" y2="262" stroke="#dcebf5" stroke-width="2.5" />
                  ${[-6, -4, -2, 0, 2, 4, 6, 8].map((xv) => {
                    const lx = mapXLine(xv);
                    return `<line x1="${lx}" y1="256" x2="${lx}" y2="268" stroke="${xv === 0 ? "#ffd84a" : "#9dc0d4"}" stroke-width="${xv === 0 ? 2.5 : 1.5}" />
                            <text x="${lx}" y="281" text-anchor="middle" fill="${xv === 0 ? "#ffd84a" : "#b8d0de"}" font-size="9" font-weight="800">${xv}</text>`;
                  }).join("")}
                  <g id="lineWalker" transform="translate(${mapXLine(curX).toFixed(1)}, 262)">
                    <circle cx="0" cy="-9" r="9" fill="#f28c38" stroke="#fff" stroke-width="2" />
                    <text x="0" y="-6" text-anchor="middle" fill="#fff" font-size="9" font-weight="900">人</text>
                  </g>
                </svg>
              </div>

              <div class="data-subcard">
                <div class="subcard-title"><span>已實測任務進度</span><span>${testedCount} / 6 組</span></div>
                <div class="legend-row">
                  <span><i class="dot teal"></i>青線：即時記錄的 X-t 圖</span>
                  <span><i class="dot orange"></i>橘點：當下時間位置</span>
                </div>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-mid]").forEach((btn) => {
          btn.addEventListener("click", () => {
            stopAnim();
            state.missionId = btn.dataset.mid;
            state.t = 16;
            state.tested[state.missionId] = true;
            render();
          });
        });
        const sl = container.querySelector("#timeSlider");
        if (sl) {
          sl.addEventListener("input", () => {
            stopAnim();
            state.t = parseFloat(sl.value);
            state.tested[state.missionId] = true;
            updateVisual();
          });
        }
        const bPlay = container.querySelector("#btnPlayMission");
        if (bPlay) bPlay.addEventListener("click", startPlay);
        const bNext = container.querySelector("#btnNext12");
        if (bNext) bNext.addEventListener("click", () => { stopAnim(); state.step = 1; render(); });

        const bindSel = (id, key) => {
          const el = container.querySelector(id);
          if (el) el.addEventListener("change", () => { state[key] = el.value; state.checked = false; });
        };
        bindSel("#q12Rest", "qRest");
        bindSel("#q12Turn", "qTurn");
        bindSel("#q12Origin", "qOrigin");
        bindSel("#q12Fast", "qFast");
        const bChk = container.querySelector("#btnCheck12");
        if (bChk) bChk.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
      return () => stopAnim();
    },
  });
})(window);
