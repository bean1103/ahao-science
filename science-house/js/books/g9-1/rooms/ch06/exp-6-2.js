/**
 * exp-6-2.js｜6-2 探究實作：褶皺與斷層（紙黏土模擬岩層受力，講義 P.179–180）
 * 未乾紙黏土擠壓 → 褶皺（背斜／向斜）；吹乾硬脆紙黏土受張裂／擠壓／剪切 → 正斷層／逆斷層／平移斷層
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const CASES = [
    { id: "fold", clay: "wet", label: "① 未乾黏土 × 左右擠壓", result: "褶皺（彎曲不斷裂）", tip: "未乾紙黏土柔軟有塑性（模擬地底高溫高壓），受左右擠壓後彎曲成波浪狀的「褶皺」（凸起＝背斜、凹下＝向斜）！" },
    { id: "normal", clay: "dry", label: "② 吹乾黏土 × 左右拉張", result: "正斷層（上盤相對下滑）", tip: "吹乾紙黏土變硬變脆（模擬淺層岩石），受「張裂力」拉開斷裂，斷層面上方的「上盤」順坡下滑 → 正斷層！" },
    { id: "reverse", clay: "dry", label: "③ 吹乾黏土 × 左右擠壓", result: "逆斷層（上盤相對上衝）", tip: "硬脆岩層受「擠壓力」壓斷，斷層面上方的「上盤」被迫向上推擠爬升 → 逆斷層（台灣造山與 921 地震常見）！" },
    { id: "strike", clay: "dry", label: "④ 吹乾黏土 × 前後剪力", result: "平移斷層（水平錯移）", tip: "硬脆岩層受平行斷層面的「剪切力」作用，左右岩塊沿水平方向互相錯動 → 平移斷層！" },
  ];

  SH.registerExperiment({
    id: "g9-1-exp-6-2",
    code: "CH6 · 6-2",
    title: "探究實作｜褶皺與斷層（紙黏土模擬岩層受力）",
    subtitle: "對應講義 P.179–180｜操作未乾與吹乾的彩色分層紙黏土，比較褶皺與正、逆、平移斷層的形成條件",

    mount(container, api) {
      const steps = ["1. 模擬 4 種地質受力變形", "2. 講義斷層與褶皺核對"];
      const state = {
        step: 0,
        caseId: "fold",
        tested: { fold: true },
        qFold: "",   // ductile
        qRev: "",    // up
        checked: false,
      };

      function checkDone() {
        const expOk = Object.keys(state.tested).length >= 4;
        const qOk = state.qFold === "ductile" && state.qRev === "up";
        if (state.checked && expOk && qOk) api.markComplete();
      }

      function renderClaySvg(cid) {
        if (cid === "fold") {
          return `
            <text x="68" y="148" fill="#ffd84a" font-size="14" font-weight="900">擠壓 →</text>
            <text x="452" y="148" text-anchor="end" fill="#ffd84a" font-size="14" font-weight="900">← 擠壓</text>
            <path d="M 116 140 Q 188 76 260 140 T 404 140 L 404 168 Q 332 232 260 168 T 116 168 Z" fill="#e67d28" stroke="#fff" stroke-width="1.5" />
            <path d="M 116 168 Q 188 104 260 168 T 404 168 L 404 196 Q 332 260 260 196 T 116 196 Z" fill="#3cc6a3" stroke="#fff" stroke-width="1.5" />
            <path d="M 116 196 Q 188 132 260 196 T 404 196 L 404 222 Q 332 286 260 222 T 116 222 Z" fill="#5d7db8" stroke="#fff" stroke-width="1.5" />
            <text x="188" y="90" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">背斜（凸起）</text>
            <text x="332" y="252" text-anchor="middle" fill="#7ee3bd" font-size="11" font-weight="900">向斜（凹陷）</text>
          `;
        }
        if (cid === "normal") {
          // 斷層面從左上往右下傾：左＝下盤，右＝上盤（下滑）
          return `
            <text x="58" y="150" fill="#3cc6a3" font-size="13" font-weight="900">← 拉張</text>
            <text x="462" y="150" text-anchor="end" fill="#3cc6a3" font-size="13" font-weight="900">拉張 →</text>
            <!-- 左側下盤（相對高） -->
            <polygon points="104,104 226,104 246,132 104,132" fill="#e67d28" stroke="#fff" stroke-width="1.5" />
            <polygon points="104,132 246,132 266,160 104,160" fill="#3cc6a3" stroke="#fff" stroke-width="1.5" />
            <polygon points="104,160 266,160 286,188 104,188" fill="#5d7db8" stroke="#fff" stroke-width="1.5" />
            <text x="160" y="92" text-anchor="middle" fill="#b8d0de" font-size="11" font-weight="900">下盤</text>
            <!-- 右側上盤（下滑） -->
            <polygon points="262,144 416,144 416,172 282,172" fill="#e67d28" stroke="#fff" stroke-width="1.5" />
            <polygon points="282,172 416,172 416,200 302,200" fill="#3cc6a3" stroke="#fff" stroke-width="1.5" />
            <polygon points="302,200 416,200 416,228 322,228" fill="#5d7db8" stroke="#fff" stroke-width="1.5" />
            <text x="352" y="130" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">上盤（相對下滑 ↘）</text>
            <line x1="216" y1="84" x2="328" y2="244" stroke="#ff6b6b" stroke-width="3" stroke-dasharray="6 4" />
          `;
        }
        if (cid === "reverse") {
          // 斷層面左上往右下傾：右＝上盤（向上推擠）
          return `
            <text x="58" y="160" fill="#f28c38" font-size="13" font-weight="900">擠壓 →</text>
            <text x="462" y="160" text-anchor="end" fill="#f28c38" font-size="13" font-weight="900">← 擠壓</text>
            <!-- 左側下盤（較低） -->
            <polygon points="104,144 246,144 266,172 104,172" fill="#e67d28" stroke="#fff" stroke-width="1.5" />
            <polygon points="104,172 266,172 286,200 104,200" fill="#3cc6a3" stroke="#fff" stroke-width="1.5" />
            <polygon points="104,200 286,200 306,228 104,228" fill="#5d7db8" stroke="#fff" stroke-width="1.5" />
            <text x="160" y="132" text-anchor="middle" fill="#b8d0de" font-size="11" font-weight="900">下盤</text>
            <!-- 右側上盤（上衝） -->
            <polygon points="222,98 416,98 416,126 242,126" fill="#e67d28" stroke="#fff" stroke-width="1.5" />
            <polygon points="242,126 416,126 416,154 262,154" fill="#3cc6a3" stroke="#fff" stroke-width="1.5" />
            <polygon points="262,154 416,154 416,182 282,182" fill="#5d7db8" stroke="#fff" stroke-width="1.5" />
            <text x="342" y="86" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="900">上盤（相對上衝 ↖）</text>
            <line x1="210" y1="78" x2="318" y2="240" stroke="#ff6b6b" stroke-width="3" stroke-dasharray="6 4" />
          `;
        }
        // 平移斷層（俯視圖）
        return `
          <text x="260" y="42" text-anchor="middle" fill="#ffd84a" font-size="12" font-weight="900">【俯視視角】兩側岩塊沿斷層線水平錯動！</text>
          <!-- 上塊往左移 -->
          <rect x="108" y="76" width="248" height="62" rx="6" fill="#3cc6a3" stroke="#fff" stroke-width="2" />
          <rect x="218" y="76" width="24" height="62" fill="#e67d28" />
          <text x="158" y="112" fill="#0d2b24" font-size="12" font-weight="900">← 往左水平滑移</text>
          <!-- 斷層線 -->
          <line x1="56" y1="146" x2="464" y2="146" stroke="#ff6b6b" stroke-width="4" stroke-dasharray="8 4" />
          <!-- 下塊往右移 -->
          <rect x="164" y="154" width="248" height="62" rx="6" fill="#5d7db8" stroke="#fff" stroke-width="2" />
          <rect x="274" y="154" width="24" height="62" fill="#e67d28" />
          <text x="358" y="190" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">往右水平滑移 →</text>
          <text x="260" y="246" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="800">原本相連的橘色道路／河流被水平錯開！</text>
        `;
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const c = CASES.find((x) => x.id === state.caseId) || CASES[0];
        const testedCount = Object.keys(state.tested).length;
        const qOk = state.qFold === "ductile" && state.qRev === "up";

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 切換未乾 / 吹乾紙黏土與不同施力方向</div>
              <h3>目前變形結果：${c.result}</h3>
              <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">
                ${CASES.map((item) => `
                  <button type="button" class="tool-btn ${state.caseId === item.id ? "active" : ""}" data-cid="${item.id}" style="font-size:12px;">
                    ${state.tested[item.id] ? "✓ " : ""}${item.label}
                  </button>
                `).join("")}
              </div>
              <div class="insight-pill success">${c.tip}</div>
              <button type="button" class="tool-btn teal-action" id="btnNext62" style="width:100%;margin-top:10px;" ${testedCount >= 4 ? "" : "disabled"}>
                ${testedCount >= 4 ? "前往褶皺與斷層核對 →" : `請操作完 4 種受力變形（目前 ${testedCount}/4）`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.180 褶皺與斷層結論核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 為什麼未乾的紙黏土擠壓會形成「褶皺」，而吹乾後擠壓卻變成「斷層」？
                  <select id="q62a" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="ductile" ${state.qFold === "ductile" ? "selected" : ""}>地底高溫高壓下岩層具塑性易彎曲成褶皺；淺層低溫低壓岩層硬脆受力易斷裂成斷層</option>
                    <option value="color" ${state.qFold === "color" ? "selected" : ""}>因為紙黏土顏色不同</option>
                  </select>
                </label>
                <label>(2) 受到兩側「擠壓力」形成的「逆斷層」，上盤相對於下盤如何移動？
                  <select id="q62b" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="down" ${state.qRev === "down" ? "selected" : ""}>上盤相對向下滑動</option>
                    <option value="up" ${state.qRev === "up" ? "selected" : ""}>上盤相對向上推升（逆著重力往上爬！）</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck62" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 6-2 褶皺與斷層！口訣：「拉張正下滑、擠壓逆上衝」！</div>`
                : `<div class="insight-pill warn">小提醒：拉張→正斷層（上盤順坡下滑）；擠壓→逆斷層（上盤逆坡上衝）！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">三色分層紙黏土岩層模擬台</span>
                  <span class="bench-premise">${c.clay === "wet" ? "狀態：未乾柔軟" : "狀態：吹乾硬脆"}</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 278" xmlns="http://www.w3.org/2000/svg">
                  ${renderClaySvg(state.caseId)}
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-cid]").forEach((b) => {
          b.addEventListener("click", () => { state.caseId = b.dataset.cid; state.tested[state.caseId] = true; render(); });
        });
        const bn = container.querySelector("#btnNext62");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q62a");
        const q2 = container.querySelector("#q62b");
        if (q1) q1.addEventListener("change", () => { state.qFold = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qRev = q2.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck62");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
