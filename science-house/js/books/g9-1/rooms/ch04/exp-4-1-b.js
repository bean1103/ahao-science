/**
 * exp-4-1-b.js｜4-1 探究實作：驗電瓶實驗（講義 P.108–109，彈性單元）
 * 實驗一（感應：未摩擦靠近 / 摩擦靠近不接觸 / 移開）＋ 實驗二（接觸起電：摩擦接觸 / 移開 / 手指接地）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const ACTIONS = [
    { id: "neutral", group: 1, label: "① 未摩擦尺靠近", rodNear: true, rodCharged: false, touch: false, finger: false, foilAngle: 3, topCharge: "", botCharge: "", tip: "塑膠尺未摩擦不帶電，驗電瓶內電荷維持均勻中性，兩片鋁箔垂下不動。" },
    { id: "induce", group: 1, label: "② 摩擦尺靠近（不接觸）", rodNear: true, rodCharged: true, touch: false, finger: false, foilAngle: 34, topCharge: "＋ ＋ ＋", botCharge: "−  −", tip: "【靜電感應】負電塑膠尺把電子排斥到最底端鋁箔！頂端帶正電，兩片鋁箔都帶負電互相排斥而張開！" },
    { id: "induceAway", group: 1, label: "③ 移開塑膠尺", rodNear: false, rodCharged: false, touch: false, finger: false, foilAngle: 3, topCharge: "", botCharge: "", tip: "剛剛完全沒有接觸，總電荷仍為 0！塑膠尺一移開，電子流回原位，鋁箔立刻閉合！" },
    { id: "contact", group: 2, label: "④ 摩擦尺接觸迴紋針", rodNear: true, rodCharged: true, touch: true, finger: false, foilAngle: 38, topCharge: "− −", botCharge: "−  −", tip: "【接觸起電】塑膠尺直接碰到金屬迴紋針，多餘的電子直接轉移進驗電瓶，鋁箔大張開！" },
    { id: "contactAway", group: 2, label: "⑤ 接觸後移開塑膠尺", rodNear: false, rodCharged: false, touch: false, finger: false, foilAngle: 30, topCharge: "− −", botCharge: "−  −", tip: "重點觀察！因為電子已經轉移進瓶內，即使移開塑膠尺，兩片鋁箔依然帶負電「保持張開」！" },
    { id: "ground", group: 2, label: "⑥ 手指碰迴紋針（接地）", rodNear: false, rodCharged: false, touch: false, finger: true, foilAngle: 3, topCharge: "", botCharge: "", tip: "【接地放電】人體是導體，手指碰觸後多餘電子經人體導入大地，驗電瓶恢復電中性，鋁箔立刻閉合！" },
  ];

  SH.registerExperiment({
    id: "g9-1-exp-4-1-b",
    code: "CH4 · 4-1B",
    title: "探究實作｜驗電瓶實驗（感應 × 接觸 × 接地）",
    subtitle: "對應講義 P.108–109｜操作驗電瓶 6 步驟，清楚比較靜電感應與接觸起電後鋁箔開合的差異",

    mount(container, api) {
      const steps = ["1. 操作驗電瓶 6 步驟", "2. 感應 vs. 接觸核對"];
      const state = {
        step: 0,
        actId: "neutral",
        tested: { neutral: true },
        qWhyOpen: "", // repel
        qDiff: "",    // stay_open
        checked: false,
      };

      function checkDone() {
        const expOk = state.tested.induce && state.tested.induceAway && state.tested.contactAway && state.tested.ground;
        const qOk = state.qWhyOpen === "repel" && state.qDiff === "stay_open";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const act = ACTIONS.find((a) => a.id === state.actId) || ACTIONS[0];
        const testedCount = Object.keys(state.tested).length;
        const readyNext = state.tested.induce && state.tested.induceAway && state.tested.contactAway && state.tested.ground;
        const qOk = state.qWhyOpen === "repel" && state.qDiff === "stay_open";

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 依序操作講義實驗一（感應）與實驗二（接觸）</div>
              <h3>觀察上方迴紋針與底部兩片鋁箔的電荷分布</h3>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                ${ACTIONS.map((a) => `
                  <button type="button" class="tool-btn ${state.actId === a.id ? "active" : ""}" data-act="${a.id}" style="font-size:11.5px;padding:7px 6px;">
                    ${state.tested[a.id] ? "✓ " : ""}${a.label}
                  </button>
                `).join("")}
              </div>
              <div class="insight-pill ${act.foilAngle > 10 ? "success" : ""}">${act.tip}</div>
              <button type="button" class="tool-btn teal-action" id="btnNext41b" style="width:100%;margin-top:10px;" ${readyNext ? "" : "disabled"}>
                ${readyNext ? "前往感應 vs. 接觸核對 →" : `請操作 ②③⑤⑥ 關鍵步驟對照（已測 ${testedCount}/6）`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.108–109 驗電瓶結論核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 無論感應或接觸，驗電瓶底部的兩片鋁箔為什麼會「張開」？
                  <select id="q41b1" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="repel" ${state.qWhyOpen === "repel" ? "selected" : ""}>兩片鋁箔帶了「同性電荷」，同性相斥而彼此推開</option>
                    <option value="wind" ${state.qWhyOpen === "wind" ? "selected" : ""}>塑膠尺扇風把鋁箔吹開</option>
                  </select>
                </label>
                <label>(2) 「靜電感應」與「接觸起電」在移開帶電塑膠尺後，最大差別為何？
                  <select id="q41b2" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="both_close" ${state.qDiff === "both_close" ? "selected" : ""}>兩者移開後都會立刻閉合</option>
                    <option value="stay_open" ${state.qDiff === "stay_open" ? "selected" : ""}>感應移開後會立刻閉合；接觸起電移開後因已得電子會「保持張開」，直到接地才閉合</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck41b" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 4-1 驗電瓶實驗！感應是暫時分離電荷、接觸則是真的把電子轉移過去！</div>`
                : `<div class="insight-pill warn">小提醒：鋁箔張開一定是「同性電相斥」，接觸起電移開後仍保有電子所以繼續張開喔！</div>`
              ) : ""}
            </div>
          `;
        }

        const rodX = act.touch ? 248 : 138;

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">透明玻璃驗電瓶工作台</span>
                  <span class="bench-premise">鋁箔狀態：${act.foilAngle > 10 ? "⚡ 張開（同性相斥）" : "閉合（電中性）"}</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 290" xmlns="http://www.w3.org/2000/svg">
                  <!-- 帶電／未帶電塑膠尺 -->
                  ${act.rodNear ? `
                    <rect x="${rodX - 108}" y="52" width="116" height="24" rx="5" fill="${act.rodCharged ? "#f28c38" : "#95a8b5"}" stroke="#fff" stroke-width="2" />
                    <text x="${rodX - 50}" y="68" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">${act.rodCharged ? "− − − 帶負電尺" : "未摩擦尺"}</text>
                  ` : ""}

                  <!-- 手指接地 -->
                  ${act.finger ? `
                    <rect x="272" y="54" width="120" height="22" rx="11" fill="#ffe0c2" stroke="#c99768" stroke-width="2" />
                    <text x="334" y="69" text-anchor="middle" fill="#4a2c12" font-size="10" font-weight="900">👆 手指接地導走電子</text>
                  ` : ""}

                  <!-- 驗電瓶玻璃瓶身 -->
                  <rect x="175" y="106" width="170" height="162" rx="22" fill="rgba(195,232,248,0.16)" stroke="#9ed2e8" stroke-width="3" />
                  <!-- 瓶蓋與絕緣塞 -->
                  <rect x="218" y="92" width="84" height="18" rx="4" fill="#8b6b4c" />
                  <!-- 迴紋針金屬球與導線 -->
                  <circle cx="260" cy="64" r="16" fill="#d9e4ec" stroke="#607b8c" stroke-width="2.5" />
                  <line x1="260" y1="80" x2="260" y2="168" stroke="#d9e4ec" stroke-width="4" />
                  <!-- 頂端電荷 -->
                  <text x="260" y="42" text-anchor="middle" fill="${act.topCharge.includes("＋") ? "#ff7b72" : "#3cc6a3"}" font-size="13" font-weight="900">${act.topCharge}</text>

                  <!-- 兩片金屬鋁箔 -->
                  <g transform="translate(260, 168)">
                    <line x1="0" y1="0" x2="0" y2="68" stroke="#ffd84a" stroke-width="6" stroke-linecap="round" transform="rotate(${act.foilAngle})" />
                    <line x1="0" y1="0" x2="0" y2="68" stroke="#ffd84a" stroke-width="6" stroke-linecap="round" transform="rotate(${-act.foilAngle})" />
                    <text x="0" y="88" text-anchor="middle" fill="#3cc6a3" font-size="14" font-weight="900">${act.botCharge}</text>
                  </g>
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-act]").forEach((b) => {
          b.addEventListener("click", () => { state.actId = b.dataset.act; state.tested[state.actId] = true; render(); });
        });
        const bn = container.querySelector("#btnNext41b");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q41b1");
        const q2 = container.querySelector("#q41b2");
        if (q1) q1.addEventListener("change", () => { state.qWhyOpen = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qDiff = q2.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck41b");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
