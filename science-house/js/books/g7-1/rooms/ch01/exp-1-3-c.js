/**
 * exp-1-3-c.js｜1-3 顯微鏡的使用與探究（任務 7 ＋ 講義 P.23 問題 3 實作驗證）
 * 任務 7：同種玻片並排放入「複式顯微鏡」與「解剖顯微鏡」，同步推動玻片比較成像與移動方向
 * 任務 8（實戰應用）：紅豆（複式鏡影像 d）與麻糬（解剖鏡影像 b）移回中央＋推測原字母
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-1-3-c",
    code: "CH1 · 任務 7 & 應用",
    title: "顯微鏡的使用與探究（下）：複式 vs. 解剖顯微鏡成像方向",
    subtitle: "對應講義 P.22 任務 7、P.23 問題 3｜同步推動兩台顯微鏡玻片，驗證上下左右成像差異",

    mount(container, api) {
      const steps = ["任務 7：雙鏡同步推玻片", "實戰 1：紅豆的複式鏡挑戰", "實戰 2：麻糬的解剖鏡挑戰"];
      const state = {
        step: 0,
        // 任務 7：雙鏡共用同一張玻片位置
        letter: "b",
        slideX: 0,
        slideY: 0,
        lastDir: "尚未移動玻片",
        ansCompoundUp: "",  // down (下)
        ansDissectUp: "",   // up (上)
        t7Checked: false,
        // 實戰 1：紅豆（講義 P.23 第3-4題：複式視野下方看到 d -> 原字母為 p，玻片往下推回中央）
        p1SlideY: -54, // 複式鏡中 vy = -slideY = +54（在下方）
        p1Centered: false,
        p1OrigLetter: "",
        // 實戰 2：麻糬（講義 P.23 第5-6題：解剖視野下方看到 b -> 原字母為 b，玻片往上推回中央）
        p2SlideY: 54,  // 解剖鏡中 vy = +slideY = +54（在下方）
        p2Centered: false,
        p2OrigLetter: "",
      };

      function checkAllDone() {
        const ok7 = state.ansCompoundUp === "down" && state.ansDissectUp === "up";
        const okP1 = state.p1Centered && state.p1OrigLetter === "p";
        const okP2 = state.p2Centered && state.p2OrigLetter === "b";
        if (ok7 && okP1 && okP2) {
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
          const ok7 = state.ansCompoundUp === "down" && state.ansDissectUp === "up";
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">任務 7 · 複式 vs. 解剖顯微鏡同步觀察</span>
              <span class="bench-premise">同種玻片（實物：「${state.letter}」） · 最低倍率</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <clipPath id="clipC7"><circle cx="140" cy="144" r="98" /></clipPath>
                <clipPath id="clipD7"><circle cx="380" cy="144" r="98" /></clipPath>
              </defs>

              <!-- 左：複式顯微鏡（上下左右相反） -->
              <circle cx="140" cy="144" r="103" fill="#0d1b24" stroke="#f28c38" stroke-width="3" />
              <circle cx="140" cy="144" r="98" fill="#f3f9fc" />
              <g clip-path="url(#clipC7)">
                <line x1="42" y1="144" x2="238" y2="144" stroke="rgba(23,43,58,0.18)" stroke-dasharray="4 4" />
                <line x1="140" y1="46" x2="140" y2="242" stroke="rgba(23,43,58,0.18)" stroke-dasharray="4 4" />
                <g transform="translate(${140 - state.slideX}, ${144 - state.slideY}) rotate(180)">
                  <text x="0" y="22" text-anchor="middle" fill="#172b3a" font-size="64" font-weight="900" font-family="Georgia, 'Noto Sans TC', serif">${state.letter}</text>
                </g>
              </g>
              <rect x="64" y="262" width="152" height="24" rx="7" fill="#f28c38" />
              <text x="140" y="278" text-anchor="middle" fill="#291505" font-size="12" font-weight="900">複式顯微鏡（相反）</text>

              <!-- 右：解剖顯微鏡（上下左右正常） -->
              <circle cx="380" cy="144" r="103" fill="#0d1b24" stroke="#3cc6a3" stroke-width="3" />
              <circle cx="380" cy="144" r="98" fill="#f3f9fc" />
              <g clip-path="url(#clipD7)">
                <line x1="282" y1="144" x2="478" y2="144" stroke="rgba(23,43,58,0.18)" stroke-dasharray="4 4" />
                <line x1="380" y1="46" x2="380" y2="242" stroke="rgba(23,43,58,0.18)" stroke-dasharray="4 4" />
                <g transform="translate(${380 + state.slideX}, ${144 + state.slideY})">
                  <text x="0" y="22" text-anchor="middle" fill="#172b3a" font-size="64" font-weight="900" font-family="Georgia, 'Noto Sans TC', serif">${state.letter}</text>
                </g>
              </g>
              <rect x="304" y="262" width="152" height="24" rx="7" fill="#3cc6a3" />
              <text x="380" y="278" text-anchor="middle" fill="#0d261f" font-size="12" font-weight="900">解剖顯微鏡（正常）</text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>同步操作狀態</span><span>${state.lastDir}</span></div>
            <div class="legend-row">
              <span><i class="dot orange"></i>複式顯微鏡：上下左右相反（玻片上推 → 影像往下）</span>
              <span><i class="dot teal"></i>解剖顯微鏡：上下左右正常（玻片上推 → 影像往上）</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">任務 7 · 同步操作兩台顯微鏡的載玻片</div>
              <div style="display:flex;gap:5px;margin-bottom:8px;">
                ${["b", "d", "p", "上"].map((ch) => `
                  <button type="button" class="tool-btn ${state.letter === ch ? "active" : ""}" style="flex:1;padding:6px 4px;font-size:12px;" data-ch7="${ch}">玻片 ${ch}</button>
                `).join("")}
                <button type="button" class="tool-btn" style="padding:6px 8px;font-size:12px;" id="btnReset7">歸中</button>
              </div>
              <div class="scope-pad">
                <div></div>
                <button type="button" data-mv7="up">↑</button>
                <div></div>
                <button type="button" data-mv7="left">←</button>
                <div class="center-label">推玻片</div>
                <button type="button" data-mv7="right">→</button>
                <div></div>
                <button type="button" data-mv7="down">↓</button>
                <div></div>
              </div>
            </div>
            <div class="panel-card">
              <div class="panel-kicker">講義 P.22 任務 7 實測紀錄</div>
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;font-size:12px;font-weight:800;">
                <span>1. 複式鏡玻片「往上」移，影像向</span>
                <select id="selCUp" style="padding:4px 7px;border-radius:7px;border:1.5px solid #172b3a;font-weight:800;">
                  <option value="">請選</option><option value="up" ${state.ansCompoundUp === "up" ? "selected" : ""}>上</option><option value="down" ${state.ansCompoundUp === "down" ? "selected" : ""}>下</option>
                </select>
                <span>移動</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:10px;font-size:12px;font-weight:800;">
                <span>2. 解剖鏡玻片「往上」移，影像向</span>
                <select id="selDUp" style="padding:4px 7px;border-radius:7px;border:1.5px solid #172b3a;font-weight:800;">
                  <option value="">請選</option><option value="up" ${state.ansDissectUp === "up" ? "selected" : ""}>上</option><option value="down" ${state.ansDissectUp === "down" ? "selected" : ""}>下</option>
                </select>
                <span>移動</span>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck7" style="width:100%;">核對任務 7 答案</button>
              ${state.t7Checked ? (ok7
                ? `<div class="insight-pill success">完全正確！接著來挑戰講義 P.23 紅豆與麻糬的實戰會考題！</div>
                   <button type="button" class="tool-btn orange-action" id="btnGoP1" style="width:100%;margin-top:8px;">挑戰實戰 1：紅豆的複式顯微鏡 →</button>`
                : `<div class="insight-pill warn">請按一下上面的「↑」鈕，盯著左邊複式鏡與右邊解剖鏡的字母分別往哪跑！</div>`
              ) : ""}
            </div>
          `;
        } else if (state.step === 1) {
          // 講義 P.23 問題3 (3-4)：紅豆以複式顯微鏡看到下方切到一半的 d
          const vy = -state.p1SlideY;
          const centered = Math.abs(vy) <= 12;
          if (centered) state.p1Centered = true;

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">實戰 1 · 紅豆的複式顯微鏡（講義 P.23 題 3–4）</span>
              <span class="bench-premise">影像在視野最下方切到一半</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
              <defs><clipPath id="clipP1"><circle cx="260" cy="152" r="114" /></clipPath></defs>
              <circle cx="260" cy="152" r="119" fill="#0d1b24" stroke="${centered ? "#3cc6a3" : "#f28c38"}" stroke-width="3.5" />
              <circle cx="260" cy="152" r="114" fill="#f3f9fc" />
              <g clip-path="url(#clipP1)">
                <line x1="146" y1="152" x2="374" y2="152" stroke="${centered ? "#22a87f" : "rgba(23,43,58,0.2)"}" stroke-dasharray="4 4" />
                <line x1="260" y1="38" x2="260" y2="266" stroke="${centered ? "#22a87f" : "rgba(23,43,58,0.2)"}" stroke-dasharray="4 4" />
                <!-- 實物是 p，經複式顯微鏡旋轉180度後看起來像 d -->
                <g transform="translate(260, ${152 + vy}) rotate(180)">
                  <text x="0" y="22" text-anchor="middle" fill="#172b3a" font-size="78" font-weight="900" font-family="Georgia, serif">p</text>
                </g>
              </g>
              <text x="260" y="294" text-anchor="middle" fill="${centered ? "#7ee3bd" : "#ffbc7d"}" font-size="12" font-weight="800">
                ${centered ? "✔ 完整英文字母已移至中央！（複式視野中看到 d）" : "請推動載玻片，把切到一半的字母移進正中央！"}
              </text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>複式顯微鏡口訣</span><span>像偏哪裡、玻片就往哪推</span></div>
            <div class="legend-row"><span>視野中字母偏在「下方」，所以要把玻片往「下方」推！</span></div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">講義 P.23 第 3 題 · 動手推玻片</div>
              <h3>紅豆應將玻片往哪推，才能看到完整字母？</h3>
              <div class="tool-btn-grid" style="margin-bottom:8px;">
                <button type="button" class="tool-btn" id="p1Up">↑ 將玻片往上推</button>
                <button type="button" class="tool-btn orange-action" id="p1Down">↓ 將玻片往下推</button>
              </div>
              ${state.p1Centered ? `<div class="insight-pill success">✔ 成功移到中央！視野中清楚看到小寫「d」。</div>` : `<div class="insight-pill">試試看按「上」或「下」，看字母往哪跑！</div>`}
            </div>
            <div class="panel-card">
              <div class="panel-kicker">講義 P.23 第 4 題 · 還原實物字母</div>
              <h3>複式視野中看到「d」，紅豆在載玻片上寫下的原本是？</h3>
              <div class="tool-btn-grid" style="grid-template-columns: repeat(4, 1fr);">
                ${["b", "d", "p", "q"].map((ch) => `
                  <button type="button" class="choice-btn ${state.p1OrigLetter === ch ? (ch === "p" ? "correct" : "wrong") : ""}" style="text-align:center;" data-p1ans="${ch}">${ch}</button>
                `).join("")}
              </div>
              ${state.p1OrigLetter === "p" ? `
                <div class="insight-pill success">答對了！「p」上下顛倒左右相反（旋轉 180°）就是「d」！</div>
                <button type="button" class="tool-btn teal-action" id="btnGoP2" style="width:100%;margin-top:8px;">挑戰實戰 2：麻糬的解剖顯微鏡 →</button>
              ` : state.p1OrigLetter ? `<div class="insight-pill warn">把手機或紙倒轉 180° 看看哪個字母轉完會變成 d 喔！</div>` : ""}
            </div>
          `;
        } else {
          // 講義 P.23 問題3 (5-6)：麻糬以解剖顯微鏡看到下方切到一半的 b
          const vy = state.p2SlideY;
          const centered = Math.abs(vy) <= 12;
          if (centered) state.p2Centered = true;

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">實戰 2 · 麻糬的解剖顯微鏡（講義 P.23 題 5–6）</span>
              <span class="bench-premise">影像在視野最下方切到一半</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 305" xmlns="http://www.w3.org/2000/svg">
              <defs><clipPath id="clipP2"><circle cx="260" cy="152" r="114" /></clipPath></defs>
              <circle cx="260" cy="152" r="119" fill="#0d1b24" stroke="${centered ? "#3cc6a3" : "#ffd84a"}" stroke-width="3.5" />
              <circle cx="260" cy="152" r="114" fill="#f3f9fc" />
              <g clip-path="url(#clipP2)">
                <line x1="146" y1="152" x2="374" y2="152" stroke="${centered ? "#22a87f" : "rgba(23,43,58,0.2)"}" stroke-dasharray="4 4" />
                <line x1="260" y1="38" x2="260" y2="266" stroke="${centered ? "#22a87f" : "rgba(23,43,58,0.2)"}" stroke-dasharray="4 4" />
                <!-- 解剖顯微鏡正立不翻轉 -->
                <g transform="translate(260, ${152 + vy})">
                  <text x="0" y="22" text-anchor="middle" fill="#172b3a" font-size="78" font-weight="900" font-family="Georgia, serif">b</text>
                </g>
              </g>
              <text x="260" y="294" text-anchor="middle" fill="${centered ? "#7ee3bd" : "#ffd84a"}" font-size="12" font-weight="800">
                ${centered ? "✔ 完整英文字母已移至中央！（解剖視野中看到 b）" : "請推動載玻片，把切到一半的字母移進正中央！"}
              </text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>解剖顯微鏡口訣</span><span>與肉眼同向</span></div>
            <div class="legend-row"><span>視野中字母在下方，想把它往上移回中央，就把玻片「往上」推！</span></div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">講義 P.23 第 5 題 · 動手推玻片</div>
              <h3>麻糬應將玻片往哪推，才能看到完整字母？</h3>
              <div class="tool-btn-grid" style="margin-bottom:8px;">
                <button type="button" class="tool-btn teal-action" id="p2Up">↑ 將玻片往上推</button>
                <button type="button" class="tool-btn" id="p2Down">↓ 將玻片往下推</button>
              </div>
              ${state.p2Centered ? `<div class="insight-pill success">✔ 成功移到中央！解剖顯微鏡方向正常，視野中清楚看到「b」。</div>` : `<div class="insight-pill">注意這次是「解剖顯微鏡」喔！試試推往上或往下。</div>`}
            </div>
            <div class="panel-card">
              <div class="panel-kicker">講義 P.23 第 6 題 · 還原實物字母</div>
              <h3>解剖視野中看到「b」，麻糬在載玻片上寫下的原本是？</h3>
              <div class="tool-btn-grid" style="grid-template-columns: repeat(4, 1fr);">
                ${["b", "d", "p", "q"].map((ch) => `
                  <button type="button" class="choice-btn ${state.p2OrigLetter === ch ? (ch === "b" ? "correct" : "wrong") : ""}" style="text-align:center;" data-p2ans="${ch}">${ch}</button>
                `).join("")}
              </div>
              ${state.p2OrigLetter === "b" ? `<div class="insight-pill success">${api.isComplete() ? "★ 太棒了！任務 7 與紅豆／麻糬實戰全部通關，已點亮第 1 章顯微鏡星星！" : "答對了！記得回「任務 7」把兩格下拉填空也完成就能點亮星星喔！"}</div>` : state.p2OrigLetter ? `<div class="insight-pill warn">解剖顯微鏡成像「不會顛倒也不會左右相反」喔！</div>` : ""}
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
        container.querySelectorAll("[data-ch7]").forEach((btn) => {
          btn.addEventListener("click", () => { state.letter = btn.getAttribute("data-ch7"); render(); });
        });
        const r7 = container.querySelector("#btnReset7");
        if (r7) r7.addEventListener("click", () => { state.slideX = 0; state.slideY = 0; state.lastDir = "已歸回正中央"; render(); });

        container.querySelectorAll("[data-mv7]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const d = btn.getAttribute("data-mv7");
            if (d === "up") { state.slideY = Math.max(-54, state.slideY - 18); state.lastDir = "玻片往上推 → 複式向下、解剖向上"; }
            if (d === "down") { state.slideY = Math.min(54, state.slideY + 18); state.lastDir = "玻片往下推 → 複式向上、解剖向下"; }
            if (d === "left") { state.slideX = Math.max(-54, state.slideX - 18); state.lastDir = "玻片往左推 → 複式向右、解剖向左"; }
            if (d === "right") { state.slideX = Math.min(54, state.slideX + 18); state.lastDir = "玻片往右推 → 複式向左、解剖向右"; }
            render();
          });
        });

        const scu = container.querySelector("#selCUp");
        const sdu = container.querySelector("#selDUp");
        if (scu) scu.addEventListener("change", () => { state.ansCompoundUp = scu.value; state.t7Checked = false; });
        if (sdu) sdu.addEventListener("change", () => { state.ansDissectUp = sdu.value; state.t7Checked = false; });
        const b7 = container.querySelector("#btnCheck7");
        if (b7) b7.addEventListener("click", () => { state.t7Checked = true; render(); });
        const goP1 = container.querySelector("#btnGoP1");
        if (goP1) goP1.addEventListener("click", () => { state.step = 1; render(); });

        const p1Up = container.querySelector("#p1Up");
        const p1Down = container.querySelector("#p1Down");
        if (p1Up) p1Up.addEventListener("click", () => { state.p1SlideY = Math.max(-84, state.p1SlideY - 18); render(); });
        if (p1Down) p1Down.addEventListener("click", () => { state.p1SlideY = Math.min(20, state.p1SlideY + 18); render(); });
        container.querySelectorAll("[data-p1ans]").forEach((btn) => {
          btn.addEventListener("click", () => { state.p1OrigLetter = btn.getAttribute("data-p1ans"); render(); });
        });
        const goP2 = container.querySelector("#btnGoP2");
        if (goP2) goP2.addEventListener("click", () => { state.step = 2; render(); });

        const p2Up = container.querySelector("#p2Up");
        const p2Down = container.querySelector("#p2Down");
        if (p2Up) p2Up.addEventListener("click", () => { state.p2SlideY = Math.max(-20, state.p2SlideY - 18); render(); });
        if (p2Down) p2Down.addEventListener("click", () => { state.p2SlideY = Math.min(84, state.p2SlideY + 18); render(); });
        container.querySelectorAll("[data-p2ans]").forEach((btn) => {
          btn.addEventListener("click", () => { state.p2OrigLetter = btn.getAttribute("data-p2ans"); render(); });
        });
      }

      render();
    },
  });
})(window);
