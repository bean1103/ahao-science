/**
 * exp-3-4.js｜3-4 探究實作：日常生活中的簡單機械分類大挑戰（講義 P.96–97）
 * 12 種生活物品卡片分類（槓桿、斜面、輪軸、滑輪）並核對省力不省功核心觀念
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const ITEMS = [
    { id: "i1", icon: "✂️", name: "剪刀", cat: "lever", hint: "有中心支點，施力臂與抗力臂繞支點轉動" },
    { id: "i2", icon: "🍾", name: "開瓶器", cat: "lever", hint: "前端頂住瓶蓋作支點，長柄省力撬起" },
    { id: "i3", icon: "💅", name: "指甲剪", cat: "lever", hint: "利用槓桿放大指尖壓力" },
    { id: "i4", icon: "♿", name: "無障礙斜坡道", cat: "slope", hint: "拉長移動距離來減少向上推力" },
    { id: "i5", icon: "🔩", name: "螺絲釘", cat: "slope", hint: "把長長的斜面螺旋捲繞在圓柱上！" },
    { id: "i6", icon: "🛣️", name: "盤山公路", cat: "slope", hint: "蜿蜒緩坡增加路程以省力上山" },
    { id: "i7", icon: "🚗", name: "汽車方向盤", cat: "wheel", hint: "轉動大輪帶動小軸，施力在輪上最省力" },
    { id: "i8", icon: "🚰", name: "水龍頭旋鈕", cat: "wheel", hint: "轉動較大外輪帶動內部轉軸開水" },
    { id: "i9", icon: "🪛", name: "螺絲起子", cat: "wheel", hint: "粗握把是輪、細金屬桿是軸" },
    { id: "i10", icon: "🚩", name: "旗桿頂滑輪", cat: "pulley", hint: "定滑輪：不省力但能改變施力方向" },
    { id: "i11", icon: "🏗️", name: "起重機動滑輪", cat: "pulley", hint: "動滑輪：可省一半力，但拉繩距離加倍" },
    { id: "i12", icon: "🪟", name: "窗簾拉繩滑輪", cat: "pulley", hint: "透過繩索與溝槽輪改變施力方向" },
  ];

  const CATS = [
    { id: "lever", label: "槓桿", color: "#3cc6a3" },
    { id: "slope", label: "斜面", color: "#f28c38" },
    { id: "wheel", label: "輪軸", color: "#5da9e9" },
    { id: "pulley", label: "滑輪", color: "#a882e8" },
  ];

  SH.registerExperiment({
    id: "g9-1-exp-3-4",
    code: "CH3 · 3-4",
    title: "探究實作｜日常生活中的簡單機械分類大挑戰",
    subtitle: "對應講義 P.96–97｜將 12 種生活工具正確分類至槓桿、斜面、輪軸與滑輪，並歸納簡單機械原理",

    mount(container, api) {
      const steps = ["1. 12 張生活機械分類", "2. 簡單機械共同特徵核對"];
      const state = {
        step: 0,
        idx: 0,
        placed: {}, // itemId -> catId
        feedback: "點擊下方分類按鈕，把每張生活物品卡放進正確的簡單機械箱中！",
        qRule: "", // no_save_work
        qScrew: "", // slope
        checked: false,
      };

      function correctCount() {
        return ITEMS.filter((it) => state.placed[it.id] === it.cat).length;
      }

      function checkDone() {
        const qOk = state.qRule === "no_save_work" && state.qScrew === "slope";
        if (state.checked && correctCount() >= 12 && qOk) api.markComplete();
      }

      function pickCat(catId) {
        const item = ITEMS[state.idx];
        if (!item) return;
        if (catId === item.cat) {
          state.placed[item.id] = catId;
          state.feedback = `✔ 答對了！「${item.name}」屬於【${CATS.find((c) => c.id === catId).label}】— ${item.hint}。`;
          // 找下一個尚未完成的題目
          const nextIdx = ITEMS.findIndex((it) => state.placed[it.id] !== it.cat);
          if (nextIdx >= 0) state.idx = nextIdx;
        } else {
          state.feedback = `✖ 再想想！「${item.name}」的運作方式提示：${item.hint}。`;
        }
        render();
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const doneCount = correctCount();
        const curItem = ITEMS[state.idx] || ITEMS[0];
        const qOk = state.qRule === "no_save_work" && state.qScrew === "slope";

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 12 種生活物品分類（已完成 ${doneCount}/12）</div>
              <h3>${doneCount >= 12 ? "🎉 12 種機械全部歸類完成！" : `目前卡片：${curItem.icon} ${curItem.name}`}</h3>
              <p class="panel-desc">${doneCount >= 12 ? "請前往下一步核對簡單機械的共通原理！" : "請問它主要運用哪一種簡單機械的原理？"}</p>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                ${CATS.map((c) => `
                  <button type="button" class="tool-btn" data-cat="${c.id}" ${doneCount >= 12 ? "disabled" : ""}>
                    📦 ${c.label}
                  </button>
                `).join("")}
              </div>
              <div class="insight-pill ${state.feedback.startsWith("✔") ? "success" : state.feedback.startsWith("✖") ? "warn" : ""}">
                ${state.feedback}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnNext34" style="width:100%;margin-top:10px;" ${doneCount >= 12 ? "" : "disabled"}>
                ${doneCount >= 12 ? "前往原理歸納核對 →" : `還差 ${12 - doneCount} 張卡片就能解鎖`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.97 簡單機械核心結論</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 所有簡單機械（槓桿、斜面、輪軸、滑輪）在理想無摩擦下共同遵守哪條定律？
                  <select id="q34a" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="save_work" ${state.qRule === "save_work" ? "selected" : ""}>可以同時省力又省功</option>
                    <option value="no_save_work" ${state.qRule === "no_save_work" ? "selected" : ""}>絕不省功！省力一定費距離（費時），費力則省時，或單純改變施力方向</option>
                  </select>
                </label>
                <label>(2) 螺絲釘與開瓶器分別屬於哪種簡單機械的變形應用？
                  <select id="q34b" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="slope" ${state.qScrew === "slope" ? "selected" : ""}>螺絲釘＝螺旋狀「斜面」；開瓶器＝省力「槓桿」</option>
                    <option value="pulley" ${state.qScrew === "pulley" ? "selected" : ""}>兩者都屬於定滑輪</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck34" style="width:100%;">核對結論</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 3-4 簡單機械分類大挑戰！記住「省力不省功」這條鐵則喔！</div>`
                : `<div class="insight-pill warn">小提醒：簡單機械都無法省功（W = F × S），螺絲釘是捲起來的斜面喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">四大簡單機械分類工作台</span>
                  <span class="bench-premise">進度：${doneCount} / 12</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 290" xmlns="http://www.w3.org/2000/svg">
                  <!-- 目前待分類大卡片 -->
                  <rect x="138" y="14" width="244" height="72" rx="12" fill="rgba(255,255,255,0.12)" stroke="#ffd84a" stroke-width="2" />
                  <text x="260" y="45" text-anchor="middle" fill="#fff" font-size="22" font-weight="900">
                    ${doneCount >= 12 ? "🏆 全部完成！" : `${curItem.icon} ${curItem.name}`}
                  </text>
                  <text x="260" y="72" text-anchor="middle" fill="#ffd84a" font-size="11" font-weight="800">
                    ${doneCount >= 12 ? "12 種日常機械全數分類正確" : "請為這項生活物品選擇正確分類箱"}
                  </text>

                  <!-- 四個分類箱 -->
                  ${CATS.map((c, idx) => {
                    const bx = 18 + idx * 124;
                    const boxItems = ITEMS.filter((it) => state.placed[it.id] === c.id);
                    return `
                      <rect x="${bx}" y="106" width="114" height="168" rx="10" fill="rgba(10,24,34,0.75)" stroke="${c.color}" stroke-width="2.5" />
                      <rect x="${bx}" y="106" width="114" height="30" rx="8" fill="${c.color}" />
                      <text x="${bx + 57}" y="126" text-anchor="middle" fill="#0f2430" font-size="13" font-weight="900">${c.label} (${boxItems.length}/3)</text>
                      ${boxItems.map((bi, biIdx) => `
                        <text x="${bx + 57}" y="${164 + biIdx * 36}" text-anchor="middle" fill="#ffffff" font-size="12" font-weight="800">${bi.icon} ${bi.name}</text>
                      `).join("")}
                    `;
                  }).join("")}
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-cat]").forEach((b) => {
          b.addEventListener("click", () => pickCat(b.dataset.cat));
        });
        const bn = container.querySelector("#btnNext34");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q34a");
        const q2 = container.querySelector("#q34b");
        if (q1) q1.addEventListener("change", () => { state.qRule = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qScrew = q2.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck34");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
