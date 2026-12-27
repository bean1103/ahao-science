/**
 * exp-2-5-b.js｜2-5 探究實作：槓桿原理（講義 P.65，對應 PhET 平衡動作）
 * 實測講義 4 組磚頭質量 × 刻度位置配對，驗證順時針力矩 ＝ 逆時針力矩達到水平平衡
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const CHALLENGES = [
    { id: 0, rightM: 5, rightPos: 8, leftM: 10, ansPos: 4, label: "題 1：右 5kg @ 8格 → 左放 10kg" },
    { id: 1, rightM: 5, rightPos: 8, leftM: 20, ansPos: 2, label: "題 2：右 5kg @ 8格 → 左放 20kg" },
    { id: 2, rightM: 5, rightPos: 6, leftM: 15, ansPos: 2, label: "題 3：右 5kg @ 6格 → 左放 15kg" },
    { id: 3, rightM: 10, rightPos: 3, leftM: 5, ansPos: 6, label: "題 4：右 10kg @ 3格 → 左放 5kg" },
  ];

  SH.registerExperiment({
    id: "g9-1-exp-2-5-b",
    code: "CH2 · 2-5B",
    title: "探究實作｜槓桿原理（磚頭力矩平衡台）",
    subtitle: "對應講義 P.65｜實測左右磚頭質量與支點距離，找到使槓桿水平平衡的刻度位置",

    mount(container, api) {
      const steps = ["1. 實測 4 組講義平衡任務", "2. 歸納槓桿平衡公式"];
      const state = {
        step: 0,
        cid: 0,
        leftPos: 1, // 1..8
        solved: {},
        qFormula: "", // mul
        checked: false,
      };

      function checkDone() {
        const solvedAll = Object.keys(state.solved).length >= 4;
        if (state.checked && solvedAll && state.qFormula === "mul") api.markComplete();
      }

      function render() {
        const ch = CHALLENGES[state.cid];
        const cwTorque = ch.rightM * ch.rightPos;
        const ccwTorque = ch.leftM * state.leftPos;
        const balanced = cwTorque === ccwTorque;
        if (balanced) state.solved[ch.id] = true;

        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const tiltDeg = balanced ? 0 : Math.max(-14, Math.min(14, (cwTorque - ccwTorque) * 0.45));
        const solvedCount = Object.keys(state.solved).length;
        const qOk = state.qFormula === "mul";

        const tickToX = (side, pos) => 260 + side * pos * 26;

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 講義 P.65 平衡實測（完成全部 4 題）</div>
              <h3>${ch.label}</h3>
              <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-bottom:10px;">
                ${CHALLENGES.map((item) => `
                  <button type="button" class="tool-btn ${state.cid === item.id ? "active" : ""}" data-cid="${item.id}" style="font-size:12px;">
                    ${state.solved[item.id] ? "★ " : ""}第 ${item.id + 1} 題
                  </button>
                `).join("")}
              </div>
              <div style="font-size:12px;font-weight:800;margin-bottom:6px;">
                把左側 <strong>${ch.leftM} kg</strong> 磚頭放到第幾格？（目前：第 ${state.leftPos} 格）
              </div>
              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px;">
                ${[1, 2, 3, 4, 5, 6, 7, 8].map((p) => `
                  <button type="button" class="tool-btn ${state.leftPos === p ? "active" : ""}" data-pos="${p}" style="padding:7px 4px;">左 ${p}</button>
                `).join("")}
              </div>
              <div class="insight-pill ${balanced ? "success" : ""}">
                ${balanced
                  ? `✔ 水平平衡！左側逆時針力矩 ${ch.leftM}×${state.leftPos} = ${ccwTorque}，等於右側順時針力矩 ${ch.rightM}×${ch.rightPos} = ${cwTorque}！`
                  : cwTorque > ccwTorque
                    ? `右側較重（順時針 ${cwTorque} > 逆時針 ${ccwTorque}），試著把左側磚頭往「更外格」移！`
                    : `左側較重（逆時針 ${ccwTorque} > 順時針 ${cwTorque}），試著把左側磚頭往「支點方向」移！`}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnNext25b" style="width:100%;margin-top:10px;" ${solvedCount >= 4 ? "" : "disabled"}>
                ${solvedCount >= 4 ? "前往槓桿結論核對 →" : `請解開 4 組平衡任務（目前 ${solvedCount}/4）`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.65 平衡規律歸納</div>
              <label style="display:block;font-size:12px;font-weight:800;margin-bottom:10px;">
                綜合四組實測數據，槓桿保持水平靜止平衡的數學條件為何？
                <select id="q25b" style="margin-top:5px;width:100%;padding:6px;border-radius:7px;border:1.5px solid #172b3a;">
                  <option value="">請選擇</option>
                  <option value="add" ${state.qFormula === "add" ? "selected" : ""}>左質量 ＋ 左格數 ＝ 右質量 ＋ 右格數</option>
                  <option value="mul" ${state.qFormula === "mul" ? "selected" : ""}>左質量 × 左格數（逆時針力矩）＝ 右質量 × 右格數（順時針力矩）</option>
                  <option value="same" ${state.qFormula === "same" ? "selected" : ""}>左右質量一定要完全相等才會平衡</option>
                </select>
              </label>
              <button type="button" class="tool-btn teal-action" id="btnCheck25b" style="width:100%;">核對結論</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 2-5 槓桿原理！質量變 2 倍時，距離只要一半即可平衡！</div>`
                : `<div class="insight-pill warn">看看 5×8 = 40 與 10×4 = 40、20×2 = 40，是「相乘」相等喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">槓桿平衡實驗台（左右各 8 格）</span>
                  <span class="bench-premise">${balanced ? "⚖️ 完美平衡！" : "傾斜中"}</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 285" xmlns="http://www.w3.org/2000/svg">
                  <!-- 水平參考虛線 -->
                  <line x1="36" y1="168" x2="484" y2="168" stroke="rgba(60,198,163,0.35)" stroke-width="1.5" stroke-dasharray="5 5" />
                  <!-- 旋轉橫桿與磚頭 -->
                  <g transform="rotate(${tiltDeg.toFixed(1)} 260 168)">
                    <rect x="42" y="162" width="436" height="12" rx="4" fill="#d9c095" stroke="#825f31" stroke-width="2" />
                    ${[1, 2, 3, 4, 5, 6, 7, 8].map((p) => `
                      <line x1="${tickToX(-1, p)}" y1="162" x2="${tickToX(-1, p)}" y2="174" stroke="#5e411d" stroke-width="1.5" />
                      <text x="${tickToX(-1, p)}" y="188" text-anchor="middle" fill="#cde3ef" font-size="9" font-weight="800">${p}</text>
                      <line x1="${tickToX(1, p)}" y1="162" x2="${tickToX(1, p)}" y2="174" stroke="#5e411d" stroke-width="1.5" />
                      <text x="${tickToX(1, p)}" y="188" text-anchor="middle" fill="#cde3ef" font-size="9" font-weight="800">${p}</text>
                    `).join("")}

                    <!-- 左側可移磚頭 -->
                    <g transform="translate(${tickToX(-1, state.leftPos)}, 162)">
                      <rect x="-18" y="-34" width="36" height="34" rx="4" fill="#3cc6a3" stroke="#fff" stroke-width="2" />
                      <text x="0" y="-13" text-anchor="middle" fill="#0d2b24" font-size="11" font-weight="900">${ch.leftM}kg</text>
                    </g>

                    <!-- 右側固定題目磚頭 -->
                    <g transform="translate(${tickToX(1, ch.rightPos)}, 162)">
                      <rect x="-18" y="-34" width="36" height="34" rx="4" fill="#f28c38" stroke="#fff" stroke-width="2" />
                      <text x="0" y="-13" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">${ch.rightM}kg</text>
                    </g>
                  </g>

                  <!-- 三角支點 -->
                  <polygon points="260,174 236,244 284,244" fill="#5d7db8" stroke="#cde3ef" stroke-width="2" />
                  <rect x="20" y="244" width="480" height="22" rx="4" fill="#2c4454" />
                  <text x="135" y="42" text-anchor="middle" fill="#3cc6a3" font-size="12" font-weight="900">逆時針力矩：${ch.leftM} × ${state.leftPos} = ${ccwTorque}</text>
                  <text x="385" y="42" text-anchor="middle" fill="#f28c38" font-size="12" font-weight="900">順時針力矩：${ch.rightM} × ${ch.rightPos} = ${cwTorque}</text>
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-cid]").forEach((b) => {
          b.addEventListener("click", () => { state.cid = Number(b.dataset.cid); state.leftPos = 1; render(); });
        });
        container.querySelectorAll("[data-pos]").forEach((b) => {
          b.addEventListener("click", () => { state.leftPos = Number(b.dataset.pos); render(); });
        });
        const bn = container.querySelector("#btnNext25b");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const q = container.querySelector("#q25b");
        if (q) q.addEventListener("change", () => { state.qFormula = q.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck25b");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
