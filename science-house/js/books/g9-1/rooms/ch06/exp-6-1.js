/**
 * exp-6-1.js｜6-1 探究實作：板塊間的相對運動（模擬冰島中洋脊，講義 P.172–173）
 * A4 白紙畫中洋脊紅線、摺成 V 字放 1 cm 桌縫向兩側等速拉出，觀察對稱條帶 ①（最老）②（次新）③（最新）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g9-1-exp-6-1",
    code: "CH6 · 6-1",
    title: "探究實作｜模擬冰島中洋脊（白紙拉出實驗）",
    subtitle: "對應講義 P.172–173｜從 1 cm 桌縫向兩側拉出白紙，探索張裂性板塊邊界與海洋地殼年齡分布",

    mount(container, api) {
      const steps = ["1. 從桌縫向兩側拉出白紙", "2. 冰島中洋脊年齡核對"];
      const state = {
        step: 0,
        pull: 0, // 0..100 (0: 剛開始, 35: ①出現, 70: ②出現, 100: ③出現)
        reachedFull: false,
        qAge: "",    // younger
        qBound: "",  // divergent
        checked: false,
      };

      function checkDone() {
        const qOk = state.qAge === "younger" && state.qBound === "divergent";
        if (state.checked && state.reachedFull && qOk) api.markComplete();
      }

      function render() {
        if (state.pull >= 95) state.reachedFull = true;
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const p = state.pull; // 0..100
        const spread = (p / 100) * 188; // 每一側在桌面展出的長度
        const qOk = state.qAge === "younger" && state.qBound === "divergent";

        // 依拉出進度呈現對稱條帶 ①(最先出→最老，離中洋脊最遠)、②、③(最後出→最新，緊貼中洋脊)
        const bands = [
          { tag: "① 最老", color: "#5d7db8", start: 0, end: 62 },
          { tag: "② 次老", color: "#3cc6a3", start: 62, end: 124 },
          { tag: "③ 最新", color: "#f28c38", start: 124, end: 188 },
        ];

        const drawSideBands = (dir) => {
          // dir: -1 左側, +1 右側
          return bands.map((b) => {
            // b.start 是它從縫口開始冒出的拉出量；已暴露長度 = clamp(spread - b.start, 0, 62)
            // 因為越早拉出被推越遠，所以①的外緣在 spread 處！
            const outerDist = Math.max(0, spread - b.start);
            const innerDist = Math.max(0, spread - b.end);
            const width = outerDist - innerDist;
            if (width <= 1) return "";
            const x = dir === 1 ? 260 + innerDist : 260 - outerDist;
            return `
              <rect x="${x.toFixed(1)}" y="114" width="${width.toFixed(1)}" height="22" fill="${b.color}" stroke="#ffffff" stroke-width="1.2" />
              ${width > 34 ? `<text x="${(x + width / 2).toFixed(1)}" y="129" text-anchor="middle" fill="#fff" font-size="10" font-weight="900">${b.tag}</text>` : ""}
            `;
          }).join("");
        };

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 雙手向左右兩側等速拉出桌縫中的白紙</div>
              <h3>觀察「最先拉出的 ①」和「最後冒出的 ③」分別跑到哪裡？</h3>
              <div class="slider-group">
                <div class="slider-label"><span>白紙向兩側拉出進度</span><span>${p}%</span></div>
                <input type="range" id="pullSlider61" min="0" max="100" step="5" value="${p}" />
              </div>
              <div class="tool-btn-grid" style="margin-bottom:10px;">
                <button type="button" class="tool-btn orange-action" id="btnPullStep">↔️ 拉出下一階段（+35%）</button>
                <button type="button" class="tool-btn" id="btnPullReset">↺ 塞回桌縫重來</button>
              </div>
              <div class="insight-pill ${p >= 95 ? "success" : ""}">
                ${p < 30
                  ? "目前 V 字白紙藏在 1 cm 桌縫下（代表地函岩漿庫），請拖曳滑桿或點擊「拉出下一階段」向左右拉開！"
                  : p < 95
                    ? "看！最早拉出的 ①（藍）被一路推向外側，新冒出的岩層緊接著從中央紅線（中洋脊）湧出！"
                    : "✔ 拉出完成！發現了嗎？距離中洋脊越近的 ③ 越「年輕」，越遠的 ① 越「古老」，且左右兩側年齡完全對稱！"}
              </div>
              <button type="button" class="tool-btn teal-action" id="btnNext61" style="width:100%;margin-top:10px;" ${state.reachedFull ? "" : "disabled"}>
                ${state.reachedFull ? "前往冰島中洋脊核對 →" : "請將白紙拉至 100% 觀察完整 ①②③ 對稱條帶"}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.173 中洋脊與冰島討論核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 距離冰島中洋脊（桌縫）越「近」的海洋地殼岩石，年齡越老還是越年輕？
                  <select id="q61a" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="younger" ${state.qAge === "younger" ? "selected" : ""}>越年輕（岩漿剛湧出冷卻形成的新地殼）</option>
                    <option value="older" ${state.qAge === "older" ? "selected" : ""}>越古老</option>
                  </select>
                </label>
                <label>(2) 兩張白紙從中央向左右拉開，模擬的是哪一種類型的板塊邊界？
                  <select id="q61b" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="divergent" ${state.qBound === "divergent" ? "selected" : ""}>張裂性板塊邊界（板塊彼此分離、常有中洋脊與火山）</option>
                    <option value="convergent" ${state.qBound === "convergent" ? "selected" : ""}>聚合性板塊邊界（板塊互相碰撞隱沒）</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck61" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 6-1 模擬冰島中洋脊！張裂邊界不斷湧出岩漿，所以中洋脊兩側地殼年齡呈對稱分布！</div>`
                : `<div class="insight-pill warn">小提醒：中央縫口最後冒出的是最新地殼（越近越年輕），向兩側拉開是「張裂性」板塊邊界喔！</div>`
              ) : ""}
            </div>
          `;
        }

        const remainTail = Math.max(12, 110 - p * 0.92);

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">兩張課桌 1 cm 縫隙 · 中洋脊模型</span>
                  <span class="bench-premise">拉出進度：${p}%</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 280" xmlns="http://www.w3.org/2000/svg">
                  <!-- 左右兩張課桌 -->
                  <rect x="24" y="138" width="224" height="32" rx="4" fill="#8b6541" stroke="#d4b38c" stroke-width="2" />
                  <rect x="272" y="138" width="224" height="32" rx="4" fill="#8b6541" stroke="#d4b38c" stroke-width="2" />
                  <text x="136" y="158" text-anchor="middle" fill="#f7eedf" font-size="11" font-weight="800">← 左側板塊（桌面）</text>
                  <text x="384" y="158" text-anchor="middle" fill="#f7eedf" font-size="11" font-weight="800">右側板塊（桌面） →</text>

                  <!-- 地函岩漿熱對流箭頭 -->
                  <polygon points="260,152 246,196 274,196" fill="#e6533c" />
                  <text x="260" y="264" text-anchor="middle" fill="#ff9e8a" font-size="11" font-weight="900">🔥 桌縫 ＝ 冰島中洋脊（熱岩漿上升張裂處）</text>

                  <!-- 垂在桌縫下的未拉出紙張 -->
                  <rect x="252" y="136" width="6" height="${remainTail.toFixed(1)}" fill="#f3efe6" />
                  <rect x="262" y="136" width="6" height="${remainTail.toFixed(1)}" fill="#f3efe6" />

                  <!-- 拉出在桌面上的對稱條帶 -->
                  ${drawSideBands(-1)}
                  ${drawSideBands(1)}

                  <!-- 中央紅線中洋脊標記 -->
                  <line x1="260" y1="86" x2="260" y2="146" stroke="#ff5c5c" stroke-width="4" />
                  <text x="260" y="74" text-anchor="middle" fill="#ff7b72" font-size="12" font-weight="900">▼ 中洋脊（最新）</text>
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        const sl = container.querySelector("#pullSlider61");
        if (sl) sl.addEventListener("input", () => { state.pull = Number(sl.value); render(); });
        const bp = container.querySelector("#btnPullStep");
        if (bp) bp.addEventListener("click", () => { state.pull = Math.min(100, state.pull + 35); render(); });
        const br = container.querySelector("#btnPullReset");
        if (br) br.addEventListener("click", () => { state.pull = 0; render(); });
        const bn = container.querySelector("#btnNext61");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q61a");
        const q2 = container.querySelector("#q61b");
        if (q1) q1.addEventListener("change", () => { state.qAge = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qBound = q2.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck61");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
