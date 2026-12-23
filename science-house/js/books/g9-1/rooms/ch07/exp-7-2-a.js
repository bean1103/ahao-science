/**
 * exp-7-2-a.js｜7-2 探究實作：晝夜交替（講義 P.212–213）
 * 保麗龍球插竹籤（赤道、南北回歸線、圖釘標示台灣）＋手電筒照射，切換北極俯視與赤道側視觀察逆時針自轉與晝夜交替
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const TIMES = [
    { h: 6, label: "06:00 清晨（日出）", ang: 90, tip: "台灣從黑夜轉進陽光亮面邊界！向東看太陽剛從東方地平線升起！" },
    { h: 12, label: "12:00 正午（白晝）", ang: 0, tip: "台灣正對右側手電筒太陽光！陽光最強、影子最短，處於白天正中午！" },
    { h: 18, label: "18:00 黃昏（日落）", ang: 270, tip: "台灣即將從亮面轉進暗面！太陽正從西方地平線落下！" },
    { h: 0, label: "00:00 午夜（黑夜）", ang: 180, tip: "台灣完全背對太陽處於地球陰影中，正是滿天星斗的半夜 12 點！" },
  ];

  SH.registerExperiment({
    id: "g9-1-exp-7-2-a",
    code: "CH7 · 7-2A",
    title: "探究實作｜晝夜交替（保麗龍地球儀 × 手電筒）",
    subtitle: "對應講義 P.212–213｜切換北極俯視與赤道側視，逆時針轉動地球儀觀察台灣一天 24 小時的晝夜變化",

    mount(container, api) {
      const steps = ["1. 轉動地球儀觀察晝夜", "2. 自轉方向與太陽東升西落核對"];
      const state = {
        step: 0,
        view: "north", // north | side
        hourIdx: 1, // 0:6h, 1:12h, 2:18h, 3:0h
        testedHours: { 1: true },
        testedSide: false,
        qDir: "",   // ccw
        qRise: "",  // w2e
        checked: false,
      };

      function checkDone() {
        const expOk = Object.keys(state.testedHours).length >= 4 && state.testedSide;
        const qOk = state.qDir === "ccw" && state.qRise === "w2e";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const tm = TIMES[state.hourIdx];
        const hCount = Object.keys(state.testedHours).length;
        const readyNext = hCount >= 4 && state.testedSide;
        const qOk = state.qDir === "ccw" && state.qRise === "w2e";

        // 太陽光來自右側 (x = 460 -> 210)
        // 北極俯視：逆時針旋轉（正午 0° 在最右邊 +x；黃昏 270° 在最上方 -y；午夜 180° 在最左 -x；清晨 90° 在最下 +y）
        const rad = (tm.ang * Math.PI) / 180;
        const twX = 210 + Math.cos(rad) * 74;
        const twY = 148 + Math.sin(rad) * 74;

        // 側視台灣投影
        const sideX = 210 + Math.cos(rad) * 62;
        const sideBehind = tm.h === 18; // 18:00 在球背面

        const globeSvg = state.view === "north"
          ? `
            <!-- 太陽光線（由右向左） -->
            ${[76, 112, 148, 184, 220].map((y) => `<line x1="470" y1="${y}" x2="310" y2="${y}" stroke="#ffd84a" stroke-width="3" stroke-dasharray="8 4" />`).join("")}
            <text x="430" y="54" text-anchor="middle" fill="#ffd84a" font-size="12" font-weight="900">🔦 手電筒（太陽光）</text>

            <!-- 地球（左半夜、右半晝） -->
            <circle cx="210" cy="148" r="78" fill="#1b3042" stroke="#9ec5db" stroke-width="2.5" />
            <path d="M 210 70 A 78 78 0 0 1 210 226 Z" fill="#5da9e9" />
            <circle cx="210" cy="148" r="5" fill="#fff" />
            <text x="210" y="138" text-anchor="middle" fill="#fff" font-size="10" font-weight="900">北極 N</text>
            <text x="164" y="152" text-anchor="middle" fill="#b8d0de" font-size="12" font-weight="900">黑夜</text>
            <text x="252" y="152" text-anchor="middle" fill="#0f2430" font-size="12" font-weight="900">白晝</text>

            <!-- 逆時針箭頭 -->
            <path d="M 155 64 A 96 96 0 0 0 118 118" fill="none" stroke="#3cc6a3" stroke-width="3" />
            <text x="92" y="64" fill="#3cc6a3" font-size="11" font-weight="900">↺ 逆時針自轉</text>

            <!-- 台灣圖釘 -->
            <circle cx="${twX.toFixed(1)}" cy="${twY.toFixed(1)}" r="9" fill="#f28c38" stroke="#fff" stroke-width="2" />
            <text x="${twX.toFixed(1)}" y="${(twY - 14).toFixed(1)}" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">📌 台灣</text>
          `
          : `
            ${[76, 112, 148, 184, 220].map((y) => `<line x1="470" y1="${y}" x2="310" y2="${y}" stroke="#ffd84a" stroke-width="3" stroke-dasharray="8 4" />`).join("")}
            <text x="430" y="54" text-anchor="middle" fill="#ffd84a" font-size="12" font-weight="900">🔦 手電筒（太陽光）</text>
            <!-- 傾斜 23.5 度自轉軸（竹籤） -->
            <line x1="176" y1="42" x2="244" y2="254" stroke="#d9b67a" stroke-width="5" stroke-linecap="round" />
            <text x="166" y="42" fill="#ffd84a" font-size="10" font-weight="900">北極</text>
            <!-- 地球本體 -->
            <circle cx="210" cy="148" r="76" fill="#1b3042" stroke="#9ec5db" stroke-width="2.5" />
            <path d="M 210 72 A 76 76 0 0 1 210 224 Z" fill="#5da9e9" />
            <!-- 赤道與北回歸線 -->
            <line x1="138" y1="168" x2="282" y2="128" stroke="#fff" stroke-width="2" stroke-dasharray="4 3" />
            <line x1="146" y1="136" x2="274" y2="100" stroke="#ffd84a" stroke-width="1.8" />
            <text x="96" y="138" fill="#ffd84a" font-size="10" font-weight="800">北回歸線</text>
            <text x="96" y="172" fill="#fff" font-size="10" font-weight="800">赤道</text>
            <!-- 台灣圖釘（在北回歸線上） -->
            <circle cx="${sideX.toFixed(1)}" cy="122" r="8" fill="${sideBehind ? "rgba(242,140,56,0.4)" : "#f28c38"}" stroke="#fff" stroke-width="2" />
            <text x="${sideX.toFixed(1)}" y="108" text-anchor="middle" fill="#ffd84a" font-size="10" font-weight="900">${sideBehind ? "📌 台灣(背面)" : "📌 台灣"}</text>
          `;

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 切換視角並逆時針轉動地球儀一圈</div>
              <h3>目前台灣時間：${tm.label}</h3>
              <div class="tool-btn-grid" style="margin-bottom:8px;">
                <button type="button" class="tool-btn ${state.view === "north" ? "active" : ""}" id="btnViewN">🧭 北極上方俯視</button>
                <button type="button" class="tool-btn ${state.view === "side" ? "active" : ""}" id="btnViewS">${state.testedSide ? "✓ " : ""}🌍 赤道側視（含竹籤）</button>
              </div>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                ${TIMES.map((t, idx) => `
                  <button type="button" class="tool-btn ${state.hourIdx === idx ? "active" : ""}" data-hidx="${idx}" style="font-size:12px;">
                    ${state.testedHours[idx] ? "✓ " : ""}${t.label.slice(0, 8)}
                  </button>
                `).join("")}
              </div>
              <button type="button" class="tool-btn orange-action" id="btnRotateStep" style="width:100%;margin-bottom:8px;">↺ 逆時針轉動 6 小時（看晝夜交替）</button>
              <div class="insight-pill">${tm.tip}</div>
              <button type="button" class="tool-btn teal-action" id="btnNext72a" style="width:100%;margin-top:8px;" ${readyNext ? "" : "disabled"}>
                ${readyNext ? "前往講義問題核對 →" : `請走完 4 個時段 (${hCount}/4) 並切換看過赤道側視`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.212 晝夜交替原理解密</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 從「北極上空」往下看地球，地球自轉的方向為何？
                  <select id="q72a1" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="ccw" ${state.qDir === "ccw" ? "selected" : ""}>逆時針方向自轉（由西向東轉）</option>
                    <option value="cw" ${state.qDir === "cw" ? "selected" : ""}>順時針方向自轉（由東向西轉）</option>
                  </select>
                </label>
                <label>(2) 我們在台灣每天看到太陽「東升西落」，主要原因是什麼？
                  <select id="q72a2" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="sun_go" ${state.qRise === "sun_go" ? "selected" : ""}>太陽每天繞地球轉一圈</option>
                    <option value="w2e" ${state.qRise === "w2e" ? "selected" : ""}>地球「由西向東」自轉，使太陽相對呈現東升西落</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck72a" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 7-2 晝夜交替！地球由西向東（北極俯視逆時針）自轉 24 小時造成晝夜交替！</div>`
                : `<div class="insight-pill warn">小提醒：從北極上空看是「逆時針」，也就是由西向東自轉喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">保麗龍球地球儀工作台</span>
                  <span class="bench-premise">${state.view === "north" ? "視角：北極上空俯視" : "視角：赤道側面"}</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 278" xmlns="http://www.w3.org/2000/svg">
                  ${globeSvg}
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        const bindClick = (id, fn) => { const el = container.querySelector(id); if (el) el.addEventListener("click", fn); };
        bindClick("#btnViewN", () => { state.view = "north"; render(); });
        bindClick("#btnViewS", () => { state.view = "side"; state.testedSide = true; render(); });
        container.querySelectorAll("[data-hidx]").forEach((b) => {
          b.addEventListener("click", () => { state.hourIdx = Number(b.dataset.hidx); state.testedHours[state.hourIdx] = true; render(); });
        });
        bindClick("#btnRotateStep", () => {
          state.hourIdx = (state.hourIdx + 1) % 4;
          state.testedHours[state.hourIdx] = true;
          render();
        });
        bindClick("#btnNext72a", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q72a1");
        const q2 = container.querySelector("#q72a2");
        if (q1) q1.addEventListener("change", () => { state.qDir = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qRise = q2.value; state.checked = false; });
        bindClick("#btnCheck72a", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
