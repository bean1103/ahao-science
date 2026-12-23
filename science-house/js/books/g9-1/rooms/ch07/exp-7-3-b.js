/**
 * exp-7-3-b.js｜7-3 探究實作：模擬日食／月食（籃球與桌球，講義 P.224–225）
 * 切換日食（初一：日-月-地，調月球距離比日全食／日環食／日偏食）與月食（十五：日-地-月，月全食紅月／月偏食）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const SCENES = [
    { id: "solar_total", group: "日食（初一）", name: "日全食", moonX: 252, moonY: 146, view: "total", tip: "【日－月－地】月球較靠近地球，本影剛好覆蓋觀測者，整個太陽被遮住只見外圈日冕！" },
    { id: "solar_annular", group: "日食（初一）", name: "日環食", moonX: 196, moonY: 146, view: "annular", tip: "【日－月－地】月球離地球較遠（視直徑比太陽小），本影尖端碰不到地面，中間暗、外圍留下一圈金黃光環！" },
    { id: "solar_partial", group: "日食（初一）", name: "日偏食", moonX: 252, moonY: 128, view: "partial", tip: "【日－月－地】觀測者位於月球的「半影區」，只能看到太陽被咬掉一角！" },
    { id: "lunar_total", group: "月食（十五）", name: "月全食（紅月亮）", moonX: 312, moonY: 146, view: "lunar_total", tip: "【日－地－月】農曆十五滿月整顆躲進地球本影區！地球大氣折射紅光打在月面上形成暗紅色血月！" },
    { id: "lunar_partial", group: "月食（十五）", name: "月偏食", moonX: 312, moonY: 118, view: "lunar_partial", tip: "【日－地－月】月球只有一部分進入地球本影區，月亮看起來缺了一大塊陰影！" },
  ];

  SH.registerExperiment({
    id: "g9-1-exp-7-3-b",
    code: "CH7 · 7-3B",
    title: "探究實作｜模擬日食／月食（籃球與桌球）",
    subtitle: "對應講義 P.224–225｜排列太陽、月球與地球相對位置並調整距離，比較日全食、日環食與月食成因",

    mount(container, api) {
      const steps = ["1. 模擬 5 種日食與月食", "2. 講義日月食條件核對"];
      const state = {
        step: 0,
        sid: "solar_total",
        tested: { solar_total: true },
        qSolarDay: "", // d1
        qRing: "",     // far
        qMonthly: "",  // tilt5
        checked: false,
      };

      function checkDone() {
        const expOk = state.tested.solar_total && state.tested.solar_annular && state.tested.lunar_total;
        const qOk = state.qSolarDay === "d1" && state.qRing === "far" && state.qMonthly === "tilt5";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function renderPreview(view) {
        if (view === "total") {
          return `<circle cx="432" cy="142" r="40" fill="rgba(255,216,74,0.35)" />
                  <circle cx="432" cy="142" r="30" fill="#0d1720" stroke="#ffd84a" stroke-width="2" />`;
        }
        if (view === "annular") {
          return `<circle cx="432" cy="142" r="34" fill="#ffd84a" />
                  <circle cx="432" cy="142" r="24" fill="#0d1720" />`;
        }
        if (view === "partial") {
          return `<circle cx="432" cy="142" r="32" fill="#ffd84a" />
                  <circle cx="448" cy="128" r="28" fill="#0d1720" />`;
        }
        if (view === "lunar_total") {
          return `<circle cx="432" cy="142" r="32" fill="#a83b2a" stroke="#e07b67" stroke-width="2" />`;
        }
        return `<circle cx="432" cy="142" r="32" fill="#ffd84a" />
                <circle cx="446" cy="160" r="32" fill="#18232e" />`;
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const sc = SCENES.find((s) => s.id === state.sid) || SCENES[0];
        const isSolar = sc.id.startsWith("solar");
        const testedCount = Object.keys(state.tested).length;
        const readyNext = state.tested.solar_total && state.tested.solar_annular && state.tested.lunar_total;
        const qOk = state.qSolarDay === "d1" && state.qRing === "far" && state.qMonthly === "tilt5";

        const alignmentSvg = isSolar
          ? `
            <!-- 太陽（籃球）在左 -->
            <circle cx="64" cy="146" r="42" fill="#f28c38" stroke="#ffd84a" stroke-width="3" />
            <text x="64" y="150" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">☀️ 太陽</text>
            <!-- 月球本影錐 -->
            <polygon points="${sc.moonX},${sc.moonY - 12} ${sc.moonX + (sc.id === "solar_annular" ? 86 : 114)},${sc.moonY} ${sc.moonX},${sc.moonY + 12}" fill="rgba(8,14,22,0.85)" />
            <polygon points="${sc.moonX},${sc.moonY - 12} 348,${sc.moonY - 38} 348,${sc.moonY + 38} ${sc.moonX},${sc.moonY + 12}" fill="rgba(8,14,22,0.28)" />
            <!-- 月球（桌球）在中間 -->
            <circle cx="${sc.moonX}" cy="${sc.moonY}" r="12" fill="#dcebf5" stroke="#fff" stroke-width="1.5" />
            <text x="${sc.moonX}" y="${sc.moonY - 18}" text-anchor="middle" fill="#dcebf5" font-size="10" font-weight="800">月球</text>
            <!-- 地球（觀測者）在右 -->
            <circle cx="326" cy="146" r="24" fill="#4a8fb8" stroke="#9ed2e8" stroke-width="2" />
            <text x="326" y="150" text-anchor="middle" fill="#fff" font-size="10" font-weight="900">地球</text>
          `
          : `
            <!-- 太陽在左 -->
            <circle cx="64" cy="146" r="42" fill="#f28c38" stroke="#ffd84a" stroke-width="3" />
            <text x="64" y="150" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">☀️ 太陽</text>
            <!-- 地球本影錐 -->
            <polygon points="214,122 356,138 356,154 214,170" fill="rgba(8,14,22,0.82)" />
            <!-- 地球在中間 -->
            <circle cx="214" cy="146" r="24" fill="#4a8fb8" stroke="#9ed2e8" stroke-width="2" />
            <text x="214" y="150" text-anchor="middle" fill="#fff" font-size="10" font-weight="900">地球</text>
            <!-- 月球躲進地球影區 -->
            <circle cx="${sc.moonX}" cy="${sc.moonY}" r="12" fill="${sc.id === "lunar_total" ? "#b84432" : "#ffd84a"}" stroke="#fff" stroke-width="1.5" />
            <text x="${sc.moonX}" y="${sc.moonY - 18}" text-anchor="middle" fill="#ffd84a" font-size="10" font-weight="800">月球</text>
          `;

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 切換 5 種日食／月食排列位置</div>
              <h3>${sc.group}｜${sc.name}</h3>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                ${SCENES.map((s) => `
                  <button type="button" class="tool-btn ${state.sid === s.id ? "active" : ""}" data-sid="${s.id}" style="font-size:12px;">
                    ${state.tested[s.id] ? "✓ " : ""}${s.name}
                  </button>
                `).join("")}
              </div>
              <div class="insight-pill">${sc.tip}</div>
              <button type="button" class="tool-btn teal-action" id="btnNext73b" style="width:100%;margin-top:10px;" ${readyNext ? "" : "disabled"}>
                ${readyNext ? "前往講義日月食核對 →" : `請至少觀測「日全食、日環食、月全食」（目前 ${testedCount}/5）`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.225 日食與月食觀念核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 日食與月食分別只可能發生在農曆哪一天？
                  <select id="q73b1" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="d1" ${state.qSolarDay === "d1" ? "selected" : ""}>日食必在農曆初一（朔）；月食必在農曆十五（望）</option>
                    <option value="d8" ${state.qSolarDay === "d8" ? "selected" : ""}>都在上弦月與下弦月</option>
                  </select>
                </label>
                <label>(2) 同樣是日食，為什麼有時出現「日全食」，有時卻出現「日環食」？
                  <select id="q73b2" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="far" ${state.qRing === "far" ? "selected" : ""}>月球公轉軌道為橢圓；月球離地球較「遠」時遮不住整個太陽，便形成日環食</option>
                    <option value="cloud" ${state.qRing === "cloud" ? "selected" : ""}>被雲層擋住太陽中間</option>
                  </select>
                </label>
                <label>(3) 為什麼不是每個月的初一與十五都會發生日食和月食？
                  <select id="q73b3" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="tilt5" ${state.qMonthly === "tilt5" ? "selected" : ""}>白道面（月球軌道）與黃道面有約 5° 夾角，三者不見得每次都排成一直線</option>
                    <option value="stop" ${state.qMonthly === "stop" ? "selected" : ""}>月球有時候會停止公轉</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck73b" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 7-3 日食與月食！G9 上全部 7 章天文與理化核心觀念你都掌握了！</div>`
                : `<div class="insight-pill warn">小提醒：初一日食、十五月食；月球較遠→日環食；因為白道與黃道有 5° 夾角所以不會每個月都發生！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">籃球（太陽）× 桌球（月球）模擬台</span>
                  <span class="bench-premise">${sc.group} · ${sc.name}</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 278" xmlns="http://www.w3.org/2000/svg">
                  ${alignmentSvg}
                  <!-- 右側地球視野特寫 -->
                  <rect x="372" y="54" width="120" height="178" rx="12" fill="#0b151f" stroke="#527b94" stroke-width="2" />
                  <text x="432" y="78" text-anchor="middle" fill="#7ee3bd" font-size="10" font-weight="900">🔭 地球觀測視角</text>
                  ${renderPreview(sc.view)}
                  <text x="432" y="212" text-anchor="middle" fill="#ffd84a" font-size="12" font-weight="900">${sc.name}</text>
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-sid]").forEach((b) => {
          b.addEventListener("click", () => { state.sid = b.dataset.sid; state.tested[state.sid] = true; render(); });
        });
        const bn = container.querySelector("#btnNext73b");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const bindSel = (id, key) => { const el = container.querySelector(id); if (el) el.addEventListener("change", () => { state[key] = el.value; state.checked = false; }); };
        bindSel("#q73b1", "qSolarDay");
        bindSel("#q73b2", "qRing");
        bindSel("#q73b3", "qMonthly");
        const bc = container.querySelector("#btnCheck73b");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
