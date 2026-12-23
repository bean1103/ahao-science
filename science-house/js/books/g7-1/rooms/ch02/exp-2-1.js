/**
 * exp-2-1.js｜2-1 探究實作：細胞的觀察（講義 P.32–33）
 * 學生親手操作：製作三種標本水埋玻片、亞甲藍液引流染色、操作手機／平板對準目鏡拍攝顯微照、完成討論核對
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-2-1",
    code: "CH2 · 2-1",
    title: "探究實作｜細胞的觀察（染色 × 手機顯微攝影）",
    subtitle: "對應講義 P.32–33｜操作複式顯微鏡、亞甲藍液染色與手機對焦拍照，比較動植物細胞差異",

    mount(container, api) {
      const steps = ["1. 製作與染色玻片", "2. 手機對焦顯微拍照", "3. 實驗問題討論"];
      const samples = {
        onion: { name: "洋蔥鱗葉", needStain: true, hint: "排列緊密規則方格、有細胞壁、無葉綠體；染色後可清楚看見細胞核。" },
        cheek: { name: "口腔皮膜細胞", needStain: true, hint: "動物細胞，形狀扁平不規則、無細胞壁；需以亞甲藍液染色才能看清細胞核。" },
        leaf: { name: "葉下表皮", needStain: false, hint: "可見排列緊密的表皮細胞，以及成對半月形、含綠色葉綠體的保衛細胞與氣孔！" },
      };

      const state = {
        step: 0,
        sample: "onion", // onion | cheek | leaf
        stained: { onion: false, cheek: false, leaf: false },
        coverslip: { onion: false, cheek: false, leaf: false },
        // 步驟 2：手機距離目鏡（0 太近 ~ 100 太遠，最佳約 48~62 對應講義 P.32 三階段亮點→清晰圓視野）
        camDist: 88,
        photos: { onion: false, cheek: false, leaf: false },
        // 步驟 3：講義 P.32-33 三題核對
        q1Unstained: "", // cant (看不見)
        q1Stained: "",   // can (清楚看見)
        q2LeafDiff: "",  // green_pore
        q3AnimalDiff: "",// irregular
        qChecked: false,
      };

      function checkDone() {
        const photosOk = state.photos.onion && state.photos.cheek && state.photos.leaf;
        const qOk =
          state.q1Unstained === "cant" &&
          state.q1Stained === "can" &&
          state.q2LeafDiff === "green_pore" &&
          state.q3AnimalDiff === "irregular";
        if (photosOk && qOk) {
          api.markComplete();
        }
      }

      function renderCellsSvg(sampleKey, isStained, cx, cy) {
        if (sampleKey === "onion") {
          const cells = [];
          const nucOpacity = isStained ? 0.95 : 0.08;
          const fill = isStained ? "rgba(110, 168, 224, 0.25)" : "rgba(235, 245, 250, 0.22)";
          for (let r = -2; r <= 2; r++) {
            for (let c = -2; c <= 2; c++) {
              const x = cx + c * 52 + (r % 2) * 14;
              const y = cy + r * 30;
              cells.push(`
                <rect x="${x - 25}" y="${y - 14}" width="50" height="28" rx="3" fill="${fill}" stroke="#3e6478" stroke-width="1.8" />
                <circle cx="${x + ((r + c) % 2) * 8}" cy="${y}" r="4.5" fill="#184785" opacity="${nucOpacity}" />
              `);
            }
          }
          return cells.join("");
        }

        if (sampleKey === "cheek") {
          const nucOpacity = isStained ? 0.95 : 0.07;
          const fill = isStained ? "rgba(128, 182, 232, 0.42)" : "rgba(220, 232, 240, 0.16)";
          const stroke = isStained ? "#2c5f94" : "rgba(120,145,165,0.35)";
          const shapes = [
            { dx: -46, dy: -28, rot: 12 },
            { dx: 36, dy: -18, rot: -20 },
            { dx: -16, dy: 34, rot: 35 },
            { dx: 52, dy: 38, rot: -10 },
          ];
          return shapes
            .map(
              (s) => `
              <g transform="translate(${cx + s.dx}, ${cy + s.dy}) rotate(${s.rot})">
                <path d="M -26 -8 Q -18 -26 6 -22 Q 28 -18 24 4 Q 20 26 -6 22 Q -30 16 -26 -8 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" />
                <circle cx="2" cy="-1" r="6" fill="#143d73" opacity="${nucOpacity}" />
              </g>
            `
            )
            .join("");
        }

        // 葉下表皮：不規則拼圖狀無色表皮細胞 + 成對綠色半月形保衛細胞與氣孔
        const stomata = [
          { dx: -38, dy: -26, rot: 15 },
          { dx: 40, dy: 24, rot: -25 },
          { dx: -22, dy: 42, rot: 55 },
        ];
        return `
          <g stroke="#567a69" stroke-width="1.4" fill="rgba(225, 242, 232, 0.35)">
            <path d="M ${cx - 110} ${cy - 60} Q ${cx - 60} ${cy - 85} ${cx - 20} ${cy - 55} Q ${cx + 25} ${cy - 85} ${cx + 85} ${cy - 50} L ${cx + 100} ${cy + 65} Q ${cx + 30} ${cy + 95} ${cx - 25} ${cy + 60} Q ${cx - 75} ${cy + 90} ${cx - 110} ${cy + 50} Z" />
            <path d="M ${cx - 95} ${cy - 5} Q ${cx - 40} ${cy - 22} ${cx + 5} ${cy + 4} Q ${cx + 55} ${cy - 18} ${cx + 95} ${cy + 8}" fill="none" />
            <path d="M ${cx - 10} ${cy - 95} Q ${cx + 12} ${cy - 35} ${cx - 8} ${cy + 15} Q ${cx + 14} ${cy + 55} ${cx - 4} ${cy + 95}" fill="none" />
          </g>
          ${stomata
            .map(
              (st) => `
              <g transform="translate(${cx + st.dx}, ${cy + st.dy}) rotate(${st.rot})">
                <!-- 左、右半月形保衛細胞 -->
                <path d="M -2 -18 C -20 -16 -20 16 -2 18 C -8 8 -8 -8 -2 -18 Z" fill="#52b788" stroke="#1b5e3c" stroke-width="1.8" />
                <path d="M 2 -18 C 20 -16 20 16 2 18 C 8 8 8 -8 2 -18 Z" fill="#52b788" stroke="#1b5e3c" stroke-width="1.8" />
                <!-- 氣孔孔洞 -->
                <ellipse cx="0" cy="0" rx="4" ry="11" fill="#1b3a2c" />
                <!-- 葉綠體小綠點 -->
                <circle cx="-11" cy="-6" r="2.2" fill="#145a32" />
                <circle cx="-12" cy="5" r="2.2" fill="#145a32" />
                <circle cx="11" cy="-5" r="2.2" fill="#145a32" />
                <circle cx="12" cy="6" r="2.2" fill="#145a32" />
              </g>
            `
            )
            .join("")}
        `;
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => {
          state.step = idx;
          render();
        });

        const cur = samples[state.sample];
        const isStained = state.stained[state.sample];
        const hasCover = state.coverslip[state.sample];
        const photoCount = Object.values(state.photos).filter(Boolean).length;

        let leftSvg = "";
        let subcardHtml = "";
        let rightHtml = "";

        if (state.step === 0) {
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">步驟 1 · 複式顯微鏡觀察：${cur.name}</span>
              <span class="bench-premise">染劑：${isStained ? "已滴亞甲藍液引流" : "僅滴清水（無染色）"}</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
              <defs><clipPath id="clipCell"><circle cx="185" cy="152" r="112" /></clipPath></defs>
              <!-- 左：顯微視野 -->
              <circle cx="185" cy="152" r="117" fill="#0d1b24" stroke="${isStained || !cur.needStain ? "#3cc6a3" : "#9ec0d4"}" stroke-width="3" />
              <circle cx="185" cy="152" r="112" fill="#f2f8fc" />
              <g clip-path="url(#clipCell)">
                ${renderCellsSvg(state.sample, isStained, 185, 152)}
              </g>

              <!-- 右：玻片製作與紙巾引流染色示意 -->
              <rect x="328" y="34" width="172" height="236" rx="12" fill="rgba(10,22,30,0.55)" stroke="#385b70" stroke-width="1.5" />
              <text x="414" y="58" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">水埋玻片操作狀態</text>

              <!-- 載玻片 -->
              <rect x="348" y="138" width="132" height="44" rx="4" fill="rgba(210,238,255,0.3)" stroke="#a8d5ee" stroke-width="2" />
              <!-- 標本 -->
              <rect x="394" y="149" width="40" height="22" rx="3" fill="${state.sample === "leaf" ? "#52b788" : isStained ? "#4a90d9" : "#dce7ef"}" opacity="0.85" />
              <!-- 蓋玻片 -->
              ${hasCover ? `<rect x="386" y="143" width="56" height="34" rx="2" fill="none" stroke="#ffd84a" stroke-width="2" />` : `<text x="414" y="128" text-anchor="middle" fill="#ffd84a" font-size="10">尚未 45° 蓋上蓋玻片</text>`}
              <!-- 染液與衛生紙引流 -->
              ${isStained ? `
                <circle cx="378" cy="160" r="6" fill="#2b6cb0" />
                <rect x="444" y="150" width="28" height="20" rx="2" fill="#ffffff" />
                <text x="414" y="206" text-anchor="middle" fill="#7ee3bd" font-size="11" font-weight="800">✓ 亞甲藍液＋紙巾引流完成</text>
              ` : `
                <text x="414" y="206" text-anchor="middle" fill="#b7d3e3" font-size="11">${cur.needStain ? "目前無染色（細胞核難辨）" : "葉下表皮含葉綠體免染色"}</text>
              `}
              <text x="414" y="246" text-anchor="middle" fill="#9bc0d6" font-size="10">步驟：滴水 → 放標本 → 45°蓋玻片</text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>目前觀察筆記（${cur.name}）</span><span>比較有無染色</span></div>
            <div class="legend-row"><span>${cur.hint}</span></div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 切換標本並親手製作染色玻片</div>
              <h3>選擇 3 種觀察對象，比較染色前後！</h3>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;">
                ${Object.keys(samples).map((k) => `
                  <button type="button" class="tool-btn ${state.sample === k ? "active" : ""}" style="padding:8px 4px;font-size:12px;" data-samp="${k}">${samples[k].name}</button>
                `).join("")}
              </div>
              <div class="tool-btn-grid">
                <button type="button" class="tool-btn ${hasCover ? "teal-action" : ""}" id="btnCover">
                  ${hasCover ? "✓ 已 45° 蓋蓋玻片" : "📐 45° 放蓋玻片"}
                </button>
                <button type="button" class="tool-btn ${isStained ? "orange-action" : ""}" id="btnStain">
                  ${isStained ? "💧 切回無染色對照" : "🧪 滴亞甲藍液＋紙巾吸"}
                </button>
              </div>
              <div class="insight-pill">
                特別留意<strong>洋蔥鱗葉</strong>與<strong>口腔皮膜</strong>：先看無染色、再滴亞甲藍液，細胞核會瞬間變深藍現形！
              </div>
              <button type="button" class="tool-btn teal-action" id="btnToPhoto" style="width:100%;margin-top:10px;">
                進入步驟 2：用手機／平板拍攝顯微照 →
              </button>
            </div>
          `;
        } else if (state.step === 1) {
          // 對應講義 P.32 手機拍攝顯微影像 3 階段（camDist: 88 遠亮點 -> 55 最佳清晰圓視野 -> 15 太近裁切）
          const distErr = Math.abs(state.camDist - 55);
          const fovR = Math.max(18, Math.min(92, 92 - Math.abs(state.camDist - 55) * 1.45));
          const camBlur = Number((distErr * 0.14).toFixed(1));
          const isSharp = distErr <= 8;
          const stageMsg =
            state.camDist > 70
              ? "階段 (1)：鏡頭還太遠，螢幕上只看到小小亮點，請緩慢靠近目鏡！"
              : state.camDist < 38
                ? "太靠近目鏡了！請稍微拉開一點，找到完整圓形視野。"
                : isSharp
                  ? "階段 (3)：✔ 出現清晰、完整的圓形視野！快按下「📸 拍下顯微照」！"
                  : "階段 (2)：亮點越來越清楚了，再微調一點點！";

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">步驟 2 · 手機／平板顯微攝影（已拍 ${photoCount} / 3）</span>
              <span class="bench-premise">目前標本：${cur.name}（${isStained || !cur.needStain ? "清楚可拍" : "建議先染色"}）</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <clipPath id="clipCam"><circle cx="260" cy="152" r="${fovR}" /></clipPath>
                <filter id="camBlur"><feGaussianBlur stdDeviation="${camBlur}" /></filter>
              </defs>
              <!-- 模擬平板／手機黑色外框 -->
              <rect x="70" y="20" width="380" height="264" rx="22" fill="#10161c" stroke="#6c8799" stroke-width="4" />
              <rect x="86" y="34" width="348" height="236" rx="12" fill="#070b0e" />
              <!-- 螢幕中看到的亮點／圓形視野 -->
              <circle cx="260" cy="152" r="${fovR}" fill="#f1f8fc" filter="url(#camBlur)" />
              <g clip-path="url(#clipCam)" filter="url(#camBlur)">
                ${renderCellsSvg(state.sample, state.sample !== "leaf" ? true : false, 260, 152)}
              </g>
              ${isSharp ? `<circle cx="260" cy="152" r="${fovR}" fill="none" stroke="#3cc6a3" stroke-width="3" />` : ""}
              <!-- 攝影快門圓點裝飾 -->
              <circle cx="408" cy="152" r="14" fill="none" stroke="#fff" stroke-width="2" opacity="0.65" />
              <circle cx="408" cy="152" r="10" fill="${isSharp ? "#3cc6a3" : "#fff"}" opacity="0.8" />
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>講義 P.32 實驗結果紀錄：完成拍照後打勾</span><span>${photoCount} / 3</span></div>
            <div class="legend-row">
              <span>${state.photos.onion ? "☑" : "☐"} 洋蔥鱗葉</span>
              <span>${state.photos.cheek ? "☑" : "☐"} 口腔皮膜細胞</span>
              <span>${state.photos.leaf ? "☑" : "☐"} 葉下表皮</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 還原講義 P.32 手機拍攝顯微影像步驟</div>
              <h3>切換 3 種標本，調整手機距離拍下清晰圓形視野！</h3>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;">
                ${Object.keys(samples).map((k) => `
                  <button type="button" class="tool-btn ${state.sample === k ? "active" : ""}" style="padding:7px 4px;font-size:12px;" data-samp="${k}">
                    ${state.photos[k] ? "✓ " : ""}${samples[k].name}
                  </button>
                `).join("")}
              </div>
              <div class="slider-group">
                <div class="slider-label">
                  <span>📱 鏡頭與目鏡距離（遠 → 近）</span>
                  <span>${state.camDist} mm</span>
                </div>
                <input type="range" id="camSlider" min="15" max="100" value="${state.camDist}" />
              </div>
              <div class="insight-pill ${isSharp ? "success" : ""}">${stageMsg}</div>
              <button type="button" class="tool-btn orange-action" id="btnSnap" style="width:100%;margin-top:10px;" ${isSharp ? "" : "disabled"}>
                📸 拍下「${cur.name}」顯微影像
              </button>
              ${photoCount === 3 ? `
                <button type="button" class="tool-btn teal-action" id="btnToDiscuss" style="width:100%;margin-top:8px;">
                  3 種標本拍照完成！前往問題討論 →
                </button>
              ` : ""}
            </div>
          `;
        } else {
          const qOk =
            state.q1Unstained === "cant" &&
            state.q1Stained === "can" &&
            state.q2LeafDiff === "green_pore" &&
            state.q3AnimalDiff === "irregular";

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">步驟 3 · 三種細胞顯微照並排總對照</span>
              <span class="bench-premise">對照講義 P.32–33 實驗問題討論</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <clipPath id="cO"><circle cx="92" cy="142" r="72" /></clipPath>
                <clipPath id="cC"><circle cx="260" cy="142" r="72" /></clipPath>
                <clipPath id="cL"><circle cx="428" cy="142" r="72" /></clipPath>
              </defs>
              ${[
                { k: "onion", cx: 92, clip: "cO", title: "洋蔥表皮（染色）", col: "#3cc6a3" },
                { k: "cheek", cx: 260, clip: "cC", title: "口腔皮膜（染色）", col: "#f28c38" },
                { k: "leaf", cx: 428, clip: "cL", title: "葉下表皮", col: "#72d687" },
              ].map((it) => `
                <g>
                  <circle cx="${it.cx}" cy="142" r="76" fill="#0d1b24" stroke="${it.col}" stroke-width="3" />
                  <circle cx="${it.cx}" cy="142" r="72" fill="#f2f8fc" />
                  <g clip-path="url(#${it.clip})">${renderCellsSvg(it.k, it.k !== "leaf", it.cx, 142)}</g>
                  <rect x="${it.cx - 64}" y="232" width="128" height="24" rx="7" fill="${it.col}" />
                  <text x="${it.cx}" y="248" text-anchor="middle" fill="#10212b" font-size="11" font-weight="900">${it.title}</text>
                </g>
              `).join("")}
              <text x="260" y="286" text-anchor="middle" fill="#b7d3e3" font-size="11">比較外框形狀（細胞壁）、顏色（葉綠體）與氣孔構造</text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>動植物細胞重點整理</span><span>講義 P.33</span></div>
            <div class="legend-row">
              <span><i class="dot teal"></i>洋蔥表皮：規則方形、無葉綠體</span>
              <span><i class="dot orange"></i>口腔皮膜：扁平不規則、無細胞壁</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 3 · 講義 P.32–33 問題討論核對</div>
              <p class="panel-desc" style="margin-bottom:4px;"><strong>(1) 洋蔥表皮細胞能否清楚看見細胞核？</strong></p>
              <div style="display:flex;gap:8px;margin-bottom:8px;font-size:12px;font-weight:800;align-items:center;">
                <span>無染色：</span>
                <select id="selQ1U" style="padding:4px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                  <option value="">請選</option><option value="can" ${state.q1Unstained === "can" ? "selected" : ""}>清楚看見</option><option value="cant" ${state.q1Unstained === "cant" ? "selected" : ""}>看不見</option>
                </select>
                <span>有染色：</span>
                <select id="selQ1S" style="padding:4px 7px;border-radius:7px;border:1.5px solid #172b3a;">
                  <option value="">請選</option><option value="can" ${state.q1Stained === "can" ? "selected" : ""}>清楚看見</option><option value="cant" ${state.q1Stained === "cant" ? "selected" : ""}>看不見</option>
                </select>
              </div>

              <p class="panel-desc" style="margin-bottom:4px;"><strong>(2) 葉下表皮比洋蔥表皮多看到哪些特徵？</strong></p>
              <div class="choice-list" style="margin-bottom:8px;">
                <button type="button" class="choice-btn ${state.q2LeafDiff === "same" ? "selected" : ""}" data-q2="same">兩者完全一樣，都只有一種透明方格細胞</button>
                <button type="button" class="choice-btn ${state.q2LeafDiff === "green_pore" ? "selected" : ""}" data-q2="green_pore">可見不同種細胞、有氣孔構造與含綠色葉綠體的保衛細胞</button>
              </div>

              <p class="panel-desc" style="margin-bottom:4px;"><strong>(3) 動物（口腔皮膜）與植物（洋蔥）形態最大差異？</strong></p>
              <div class="choice-list" style="margin-bottom:10px;">
                <button type="button" class="choice-btn ${state.q3AnimalDiff === "irregular" ? "selected" : ""}" data-q3="irregular">洋蔥表皮排列規則方形；口腔皮膜形狀不規則（無細胞壁）</button>
                <button type="button" class="choice-btn ${state.q3AnimalDiff === "square" ? "selected" : ""}" data-q3="square">口腔皮膜比洋蔥更方正整齊</button>
              </div>

              <button type="button" class="tool-btn teal-action" id="btnCheck21" style="width:100%;">核對問題討論答案</button>
              ${state.qChecked ? (qOk
                ? `<div class="insight-pill success">${api.isComplete() ? "★ 恭喜通關 2-1 細胞的觀察！可以去右側「2-3 醃蘿蔔滲透實驗台」囉！" : "討論題全對！記得回步驟 2 把 3 種標本都拍照打勾就能點亮星星喔！"}</div>`
                : `<div class="insight-pill warn">有題目不太對喔！對照左側三張並排顯微照再檢查一次！</div>`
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
        container.querySelectorAll("[data-samp]").forEach((btn) => {
          btn.addEventListener("click", () => {
            state.sample = btn.getAttribute("data-samp");
            if (state.step === 1) state.camDist = 86;
            render();
          });
        });

        const btnCover = container.querySelector("#btnCover");
        if (btnCover) btnCover.addEventListener("click", () => { state.coverslip[state.sample] = true; render(); });

        const btnStain = container.querySelector("#btnStain");
        if (btnStain) btnStain.addEventListener("click", () => { state.stained[state.sample] = !state.stained[state.sample]; render(); });

        const btnToPhoto = container.querySelector("#btnToPhoto");
        if (btnToPhoto) btnToPhoto.addEventListener("click", () => { state.step = 1; render(); });

        const camSl = container.querySelector("#camSlider");
        if (camSl) camSl.addEventListener("input", () => { state.camDist = Number(camSl.value); render(); });

        const btnSnap = container.querySelector("#btnSnap");
        if (btnSnap) {
          btnSnap.addEventListener("click", () => {
            state.photos[state.sample] = true;
            // 自動切到下一個還沒拍的標本方便學生操作
            const nextUnshot = Object.keys(samples).find((k) => !state.photos[k]);
            if (nextUnshot) {
              state.sample = nextUnshot;
              state.camDist = 86;
            }
            render();
          });
        }

        const btnToDiscuss = container.querySelector("#btnToDiscuss");
        if (btnToDiscuss) btnToDiscuss.addEventListener("click", () => { state.step = 2; render(); });

        const q1u = container.querySelector("#selQ1U");
        const q1s = container.querySelector("#selQ1S");
        if (q1u) q1u.addEventListener("change", () => { state.q1Unstained = q1u.value; state.qChecked = false; });
        if (q1s) q1s.addEventListener("change", () => { state.q1Stained = q1s.value; state.qChecked = false; });

        container.querySelectorAll("[data-q2]").forEach((btn) => {
          btn.addEventListener("click", () => { state.q2LeafDiff = btn.getAttribute("data-q2"); state.qChecked = false; render(); });
        });
        container.querySelectorAll("[data-q3]").forEach((btn) => {
          btn.addEventListener("click", () => { state.q3AnimalDiff = btn.getAttribute("data-q3"); state.qChecked = false; render(); });
        });

        const bCheck = container.querySelector("#btnCheck21");
        if (bCheck) bCheck.addEventListener("click", () => { state.qChecked = true; render(); });
      }

      render();
    },
  });
})(window);
