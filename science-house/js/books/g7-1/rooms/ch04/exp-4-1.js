/**
 * exp-4-1.js｜4-1 探究實作：植物大「莖」豔（講義 P.90–91）
 * 活動 1：竹筷子吹泡泡（推測中空細管）
 * 活動 2：白花椰菜／白玫瑰紅藍墨水分色（觀察獨立平行管道）
 * 活動 3：五種常見蔬菜莖橫切面維管束排列分類（散生 vs. 環狀）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-4-1",
    code: "CH4 · 4-1",
    title: "探究實作｜植物大「莖」豔（維管束構造與排列）",
    subtitle: "對應講義 P.90–91｜操作竹筷吹泡泡、紅藍花染色與 5 種蔬菜莖橫切面分類",

    mount(container, api) {
      const steps = ["活動 1：竹筷子吹泡泡", "活動 2：紅藍墨水染色", "活動 3：蔬菜莖橫切面分類"];
      const veggies = [
        { id: "corn", name: "玉米筍", group: "scattered", desc: "橫切面小點點分散整面（單子葉）" },
        { id: "waterbamboo", name: "茭白筍", group: "scattered", desc: "橫切面維管束散生分布（單子葉）" },
        { id: "ginger", name: "薑", group: "scattered", desc: "橫切面纖維點散生分布（單子葉）" },
        { id: "zucchini", name: "櫛瓜", group: "ring", desc: "橫切面維管束呈環狀排列（雙子葉）" },
        { id: "cauliflower", name: "白花椰", group: "ring", desc: "橫切面染色點圍成一圈（雙子葉）" },
      ];

      const state = {
        step: 0,
        // 活動 1
        dippedSoap: false,
        blewAir: false,
        tubeGuess: "", // A(粗單管) | B(實心) | C(許多細管)
        a1Checked: false,
        // 活動 2
        splitStem: false,
        soakedInk: false,
        pipeType: "", // mesh(網狀混合) | parallel(平行獨立)
        a2Checked: false,
        // 活動 3
        assign: { corn: "", waterbamboo: "", ginger: "", zucchini: "", cauliflower: "" },
        a3Checked: false,
      };

      function checkAllDone() {
        const ok1 = state.blewAir && state.tubeGuess === "C";
        const ok2 = state.soakedInk && state.pipeType === "parallel";
        const ok3 = veggies.every((v) => state.assign[v.id] === v.group);
        if (ok1 && ok2 && ok3) {
          api.markComplete();
        }
      }

      function render() {
        checkAllDone();
        api.setSteps(steps, state.step, (idx) => {
          state.step = idx;
          render();
        });

        let leftSvg = "";
        let subcardHtml = "";
        let rightHtml = "";

        if (state.step === 0) {
          const ok1 = state.tubeGuess === "C";
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">活動 1 · 竹筷子吹泡泡（講義 P.90）</span>
              <span class="bench-premise">竹筷剪 3 段 · 一端沾肥皂水 · 另一端用力吹氣</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg">
              <!-- 左：竹筷沾肥皂水吹氣示意 -->
              <rect x="34" y="98" width="230" height="30" rx="10" fill="#d9ba82" stroke="#997744" stroke-width="2" />
              <!-- 吹氣箭頭 -->
              ${state.blewAir ? `
                <path d="M 10 113 L 30 113" stroke="#7ee3bd" stroke-width="5" stroke-linecap="round" />
                <text x="148" y="84" text-anchor="middle" fill="#7ee3bd" font-size="11" font-weight="800">💨 用力吹氣 → 氣體穿過竹筷內部！</text>
              ` : ""}
              <!-- 肥皂水杯 -->
              <rect x="256" y="128" width="76" height="58" rx="8" fill="rgba(122,214,242,0.32)" stroke="#b8dce8" stroke-width="2" />
              <text x="294" y="164" text-anchor="middle" fill="#b8dce8" font-size="10">肥皂水</text>

              <!-- 綿密小泡泡群 -->
              ${state.blewAir ? `
                <g fill="rgba(222,248,255,0.8)" stroke="#7ee3bd" stroke-width="1.5">
                  <circle cx="276" cy="108" r="10" /><circle cx="290" cy="98" r="8" /><circle cx="288" cy="118" r="9" />
                  <circle cx="304" cy="108" r="11" /><circle cx="312" cy="94" r="7" /><circle cx="316" cy="116" r="8" />
                  <circle cx="326" cy="104" r="9" /><circle cx="300" cy="86" r="6" />
                </g>
                <text x="355" y="108" fill="#ffd84a" font-size="12" font-weight="900">冒出綿密多數小泡泡！</text>
              ` : state.dippedSoap ? `
                <circle cx="268" cy="113" r="10" fill="rgba(160,232,255,0.5)" />
                <text x="295" y="100" fill="#9fe4ff" font-size="11">已沾肥皂水，快吹氣！</text>
              ` : ""}

              <!-- 下方：三種內部通道模型（對應講義 P.90 圖 A/B/C） -->
              ${[
                { k: "A", x: 54, title: "模型 A（單一粗中空）" },
                { k: "B", x: 198, title: "模型 B（完全實心）" },
                { k: "C", x: 342, title: "模型 C（許多細管道）" },
              ].map((m) => `
                <g>
                  <rect x="${m.x}" y="198" width="124" height="62" rx="10" fill="rgba(10,22,30,0.6)" stroke="${state.tubeGuess === m.k ? "#ffd84a" : "#3a5a6e"}" stroke-width="2" />
                  ${m.k === "A" ? `
                    <rect x="${m.x + 28}" y="208" width="12" height="42" fill="#b49566" />
                    <rect x="${m.x + 84}" y="208" width="12" height="42" fill="#b49566" />
                  ` : m.k === "B" ? `
                    <rect x="${m.x + 28}" y="208" width="68" height="42" fill="#b49566" />
                  ` : `
                    ${[0, 1, 2, 3, 4, 5].map((i) => `<line x1="${m.x + 34 + i * 11}" y1="208" x2="${m.x + 34 + i * 11}" y2="250" stroke="#d9ba82" stroke-width="5" />`).join("")}
                  `}
                  <text x="${m.x + 62}" y="278" text-anchor="middle" fill="#e6f2f8" font-size="11" font-weight="800">${m.title}</text>
                </g>
              `).join("")}
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>吹泡泡推論線索</span><span>講義 P.90–91</span></div>
            <div class="legend-row"><span>A（單一粗管）只會吹出一顆大泡泡；B（實心）吹不出泡泡；C（許多細管）才會吹出綿密多數泡泡！</span></div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">活動 1 · 動手沾肥皂水吹吹看</div>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn ${state.dippedSoap ? "teal-action" : "orange-action"}" id="btnDip" ${state.dippedSoap ? "disabled" : ""}>
                  ${state.dippedSoap ? "✓ 1. 已沾肥皂水" : "🫧 1. 沾肥皂水"}
                </button>
                <button type="button" class="tool-btn ${state.blewAir ? "teal-action" : "orange-action"}" id="btnBlow" ${!state.dippedSoap || state.blewAir ? "disabled" : ""}>
                  ${state.blewAir ? "✓ 2. 吹出綿密泡泡！" : "💨 2. 從另一端吹氣"}
                </button>
              </div>
              <p class="panel-desc" style="margin-bottom:6px;"><strong>依吹出綿密多數泡泡的結果，推測竹筷內部通道是哪一種？</strong></p>
              <div class="choice-list" style="margin-bottom:10px;">
                <button type="button" class="choice-btn ${state.tubeGuess === "A" ? "selected" : ""}" data-tg="A">模型 A（中間只有一根大空洞）</button>
                <button type="button" class="choice-btn ${state.tubeGuess === "B" ? "selected" : ""}" data-tg="B">模型 B（完全實心沒有通道）</button>
                <button type="button" class="choice-btn ${state.tubeGuess === "C" ? "selected" : ""}" data-tg="C">模型 C（內部有許多平行的中空細管）</button>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnChkA1" style="width:100%;">核對活動 1 推論</button>
              ${state.a1Checked ? (ok1
                ? `<div class="insight-pill success">答對了！竹子是植物，內部有許多中空細管（維管束），才能吹出綿密泡泡！</div>
                   <button type="button" class="tool-btn orange-action" id="btnGoA2" style="width:100%;margin-top:8px;">前往活動 2：白花椰菜紅藍分色實驗 →</button>`
                : `<div class="insight-pill warn">想想看：如果是單一粗管只會吹出一顆大泡泡，綿密小泡泡代表有許多細管喔！</div>`
              ) : ""}
            </div>
          `;
        } else if (state.step === 1) {
          const ok2 = state.pipeType === "parallel";
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">活動 2 · 白花椰菜／白玫瑰紅藍染色（講義 P.91）</span>
              <span class="bench-premise">莖下端縱切兩半 · 左浸紅墨水 · 右浸藍墨水</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg">
              <!-- 紅、藍兩個色素杯 -->
              <rect x="132" y="198" width="96" height="72" rx="8" fill="rgba(225,78,78,0.45)" stroke="#f09a9a" stroke-width="2.5" />
              <text x="180" y="256" text-anchor="middle" fill="#ffd2d2" font-size="11" font-weight="800">紅墨水</text>

              <rect x="292" y="198" width="96" height="72" rx="8" fill="rgba(64,142,224,0.45)" stroke="#9acbf5" stroke-width="2.5" />
              <text x="340" y="256" text-anchor="middle" fill="#d2ebff" font-size="11" font-weight="800">藍墨水</text>

              <!-- 植物莖（縱切為左右兩支） -->
              ${state.splitStem ? `
                <path d="M 248 118 L 248 164 L 182 232" fill="none" stroke="${state.soakedInk ? "#e65b5b" : "#9bd19b"}" stroke-width="14" stroke-linecap="round" />
                <path d="M 272 118 L 272 164 L 338 232" fill="none" stroke="${state.soakedInk ? "#4c96e6" : "#9bd19b"}" stroke-width="14" stroke-linecap="round" />
              ` : `
                <rect x="248" y="118" width="24" height="96" rx="6" fill="#9bd19b" />
              `}

              <!-- 白花椰菜／白玫瑰花冠（左半變紅、右半變藍，不混色！） -->
              <g>
                <circle cx="222" cy="96" r="32" fill="${state.soakedInk ? "#f28c8c" : "#f7f5ee"}" stroke="#d5cfc0" stroke-width="2" />
                <circle cx="242" cy="68" r="28" fill="${state.soakedInk ? "#e86b6b" : "#f7f5ee"}" stroke="#d5cfc0" stroke-width="2" />
                <circle cx="298" cy="96" r="32" fill="${state.soakedInk ? "#82bdf2" : "#f7f5ee"}" stroke="#d5cfc0" stroke-width="2" />
                <circle cx="278" cy="68" r="28" fill="${state.soakedInk ? "#5aa2e8" : "#f7f5ee"}" stroke="#d5cfc0" stroke-width="2" />
              </g>

              ${state.soakedInk ? `
                <text x="120" y="88" text-anchor="middle" fill="#ff9e9e" font-size="13" font-weight="900">左半花：變紅色！</text>
                <text x="400" y="88" text-anchor="middle" fill="#9bd0ff" font-size="13" font-weight="900">右半花：變藍色！</text>
              ` : ""}
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>分色結果關鍵解讀</span><span>講義 P.91</span></div>
            <div class="legend-row"><span>若內部管道像海綿交錯相通，花會變成「紅＋藍混合的紫色」；各自獨立平行細管才會呈現左紅右藍！</span></div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">活動 2 · 動手縱切莖並浸入雙色墨水</div>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn ${state.splitStem ? "teal-action" : "orange-action"}" id="btnSplit" ${state.splitStem ? "disabled" : ""}>
                  ${state.splitStem ? "✓ 1. 已縱切莖成兩半" : "🔪 1. 縱切白花椰菜莖"}
                </button>
                <button type="button" class="tool-btn ${state.soakedInk ? "teal-action" : "orange-action"}" id="btnSoak" ${!state.splitStem || state.soakedInk ? "disabled" : ""}>
                  ${state.soakedInk ? "✓ 2. 觀察：左紅右藍分明！" : "🧪 2. 放入紅、藍墨水"}
                </button>
              </div>
              <p class="panel-desc" style="margin-bottom:6px;"><strong>花朵呈現「一半紅、一半藍（沒有混成紫色）」，可推論內部管道是？</strong></p>
              <div class="choice-list" style="margin-bottom:10px;">
                <button type="button" class="choice-btn ${state.pipeType === "mesh" ? "selected" : ""}" data-pt="mesh">交錯相通的海綿網狀（會混成紫色）</button>
                <button type="button" class="choice-btn ${state.pipeType === "parallel" ? "selected" : ""}" data-pt="parallel">彼此獨立、平行直通的細管（紅藍分開輸送）</button>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnChkA2" style="width:100%;">核對活動 2 推論</button>
              ${state.a2Checked ? (ok2
                ? `<div class="insight-pill success">完全正確！維管束是一束一束彼此獨立的平行細管，紅藍各自往上送！</div>
                   <button type="button" class="tool-btn orange-action" id="btnGoA3" style="width:100%;margin-top:8px;">前往活動 3：5 種蔬菜莖橫切面分類 →</button>`
                : `<div class="insight-pill warn">如果是交錯網狀，紅藍墨水在莖裡就會混成紫色囉！再選一次。</div>`
              ) : ""}
            </div>
          `;
        } else {
          const ok3 = veggies.every((v) => state.assign[v.id] === v.group);
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">活動 3 · 觀察 5 種蔬菜莖的橫切面（講義 P.91）</span>
              <span class="bench-premise">觀察紅點點（維管束）排列方式並分成兩類</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg">
              ${veggies.map((v, idx) => {
                const col = idx < 3 ? idx : idx - 3;
                const cx = idx < 3 ? 95 + col * 165 : 178 + col * 165;
                const cy = idx < 3 ? 88 : 212;
                const isRing = v.group === "ring";
                const picked = state.assign[v.id];
                const ringStroke = picked === "scattered" ? "#3cc6a3" : picked === "ring" ? "#f28c38" : "#9bc0d6";

                const dots = isRing
                  ? Array.from({ length: 10 }, (_, k) => {
                      const a = (k / 10) * Math.PI * 2;
                      return `<circle cx="${cx + Math.cos(a) * 28}" cy="${cy + Math.sin(a) * 28}" r="3.8" fill="#e16259" />`;
                    }).join("")
                  : [
                      [-18, -14], [12, -20], [22, 6], [-8, 16], [4, -2],
                      [-24, 8], [16, 20], [-2, -26], [26, -12], [-14, 24],
                    ]
                      .map(([dx, dy]) => `<circle cx="${cx + dx}" cy="${cy + dy}" r="3.5" fill="#e16259" />`)
                      .join("");

                return `
                  <g>
                    <circle cx="${cx}" cy="${cy}" r="42" fill="#f5efd9" stroke="${ringStroke}" stroke-width="3.5" />
                    ${dots}
                    <text x="${cx}" y="${cy + 58}" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">${v.name}</text>
                  </g>
                `;
              }).join("")}
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>維管束排列兩大類（銜接講義 P.93）</span><span>散生 vs. 環狀</span></div>
            <div class="legend-row">
              <span><i class="dot teal"></i>散生排列（單子葉）：點點分散在整個切面</span>
              <span><i class="dot orange"></i>環狀排列（雙子葉）：點點整齊圍成一圈</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">活動 3 · 觀察左圖橫切面，將 5 種蔬菜分類！</div>
              <div style="display:flex;flex-direction:column;gap:7px;margin-bottom:10px;">
                ${veggies.map((v) => `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:#faf6ed;padding:6px 10px;border-radius:9px;border:1px solid #e0d7c3;">
                    <strong style="font-size:13px;">${v.name}</strong>
                    <div style="display:flex;gap:5px;">
                      <button type="button" class="tool-btn ${state.assign[v.id] === "scattered" ? "teal-action" : ""}" style="padding:4px 9px;font-size:11px;" data-vg="${v.id}" data-gr="scattered">散生</button>
                      <button type="button" class="tool-btn ${state.assign[v.id] === "ring" ? "orange-action" : ""}" style="padding:4px 9px;font-size:11px;" data-vg="${v.id}" data-gr="ring">環狀</button>
                    </div>
                  </div>
                `).join("")}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnChkA3" style="width:100%;">核對 5 種蔬菜分類</button>
              ${state.a3Checked ? (ok3
                ? `<div class="insight-pill success">${api.isComplete() ? "★ 恭喜通關 4-1 植物大「莖」豔！" : "分類全對！玉米筍、茭白筍、薑為散生；櫛瓜、白花椰為環狀（記得完成活動 1、2 即可點亮星星）！"}</div>`
                : `<div class="insight-pill warn">還有蔬菜分錯類喔！仔細看左圖紅點是「分散整面（散生）」還是「圍成一圈（環狀）」！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">${leftSvg}</div>
              <div class="data-subcard">${subcardHtml}</div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        // 事件綁定
        const bDip = container.querySelector("#btnDip");
        if (bDip) bDip.addEventListener("click", () => { state.dippedSoap = true; render(); });
        const bBlow = container.querySelector("#btnBlow");
        if (bBlow) bBlow.addEventListener("click", () => { state.blewAir = true; render(); });
        container.querySelectorAll("[data-tg]").forEach((btn) => {
          btn.addEventListener("click", () => { state.tubeGuess = btn.getAttribute("data-tg"); state.a1Checked = false; render(); });
        });
        const bC1 = container.querySelector("#btnChkA1");
        if (bC1) bC1.addEventListener("click", () => { state.a1Checked = true; render(); });
        const bG2 = container.querySelector("#btnGoA2");
        if (bG2) bG2.addEventListener("click", () => { state.step = 1; render(); });

        const bSp = container.querySelector("#btnSplit");
        if (bSp) bSp.addEventListener("click", () => { state.splitStem = true; render(); });
        const bSk = container.querySelector("#btnSoak");
        if (bSk) bSk.addEventListener("click", () => { state.soakedInk = true; render(); });
        container.querySelectorAll("[data-pt]").forEach((btn) => {
          btn.addEventListener("click", () => { state.pipeType = btn.getAttribute("data-pt"); state.a2Checked = false; render(); });
        });
        const bC2 = container.querySelector("#btnChkA2");
        if (bC2) bC2.addEventListener("click", () => { state.a2Checked = true; render(); });
        const bG3 = container.querySelector("#btnGoA3");
        if (bG3) bG3.addEventListener("click", () => { state.step = 2; render(); });

        container.querySelectorAll("[data-vg]").forEach((btn) => {
          btn.addEventListener("click", () => {
            state.assign[btn.getAttribute("data-vg")] = btn.getAttribute("data-gr");
            state.a3Checked = false;
            render();
          });
        });
        const bC3 = container.querySelector("#btnChkA3");
        if (bC3) bC3.addEventListener("click", () => { state.a3Checked = true; render(); });
      }

      render();
    },
  });
})(window);
