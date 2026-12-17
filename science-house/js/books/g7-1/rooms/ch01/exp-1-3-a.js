/**
 * exp-1-3-a.js｜1-3 顯微鏡的使用與探究（任務 1～3）
 * 任務 1：複式＆解剖顯微鏡構造指認
 * 任務 2：物鏡（4X/10X/40X）與目鏡（10X/15X）長度與倍率比較
 * 任務 3：正確顯微鏡操作準備 6 步驟（含反光鏡平面／凹面辨識）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  SH.registerExperiment({
    id: "g7-1-exp-1-3-a",
    code: "CH1 · 任務 1–3",
    title: "顯微鏡的使用與探究（上）：構造、鏡頭長度與標準準備",
    subtitle: "對應講義 P.20–21 任務 1～3｜認識構造、比較鏡頭長短，並依序操作顯微鏡準備步驟",

    mount(container, api) {
      const steps = ["任務 1：構造位置指認", "任務 2：鏡頭長度比較", "任務 3：操作準備步驟"];

      // 任務 1 構造熱點（複式與解剖顯微鏡代表構造）
      const parts = [
        { id: "eyepiece", name: "目鏡", desc: "眼睛觀看處，放大倍率通常為 10X 或 15X。", x: 148, y: 54 },
        { id: "nosepiece", name: "旋轉盤", desc: "可旋轉切換不同倍率物鏡（不可直接扳物鏡！）。", x: 148, y: 120 },
        { id: "objective", name: "物鏡", desc: "靠近標本的鏡頭，常見 4X、10X、40X。", x: 148, y: 152 },
        { id: "stage", name: "載物台與玻片夾", desc: "放置並固定載玻片的平台。", x: 148, y: 196 },
        { id: "aperture", name: "光圈", desc: "調整進入視野的光線量大小。", x: 148, y: 222 },
        { id: "mirror", name: "反光鏡／光源", desc: "反光鏡一面平面、一面凹面；或以附光源旋鈕調亮度。", x: 148, y: 262 },
        { id: "coarse", name: "粗調節輪", desc: "大幅升降載物台，低倍鏡找影像用。", x: 222, y: 162 },
        { id: "fine", name: "細調節輪", desc: "微調焦距讓影像更清晰，高倍鏡專用。", x: 222, y: 202 },
        { id: "arm", name: "鏡臂與鏡座", desc: "拿取顯微鏡時：一手握鏡臂、一手托鏡座。", x: 244, y: 256 },
        { id: "interpupillary", name: "眼距／眼焦調整器（解剖鏡）", desc: "雙眼無法同時看調「眼距」；單眼不清楚調「眼焦」。", x: 396, y: 84 },
      ];

      const quizOrder = ["eyepiece", "nosepiece", "objective", "stage", "aperture", "coarse", "fine", "interpupillary"];

      const state = {
        step: 0,
        // 任務 1
        quizIdx: 0,
        foundIds: [],
        lastPick: null,
        wrongFlash: false,
        // 任務 2
        objCmp1: "", // 4X _ 10X
        objCmp2: "", // 10X _ 40X
        eyeCmp: "",  // 10X _ 15X
        t2Checked: false,
        // 任務 3（對應講義 P.21 步驟 1~6）
        prepDone: [false, false, false, false, false, false],
        mirrorSide: "flat", // flat | concave
        armWord: "",
        baseWord: "",
        t3Complete: false,
      };

      const prepSteps = [
        { label: "1. 拿起顯微鏡（一手握鏡臂、一手托鏡座）", btn: "🙌 雙手正確取鏡" },
        { label: "2. 以旋轉盤先切最高倍，再調回最低倍物鏡（4X）", btn: "🔄 轉動旋轉盤回 4X" },
        { label: "3. 以玻片夾確實夾住示範玻片", btn: "📎 夾好示範玻片" },
        { label: "4. 將光圈調整至最大光圈", btn: "☀️ 調至最大光圈" },
        { label: "5. 將物鏡與載物台距離調整至最近（預備對焦）", btn: "⚙️ 調近載物台距離" },
        { label: "6. 觸摸／翻轉反光鏡，辨識平面與凹面（或確認光源旋鈕）", btn: "🪞 翻轉檢查反光鏡" },
      ];

      function checkAllComplete() {
        const t1Ok = state.foundIds.length >= quizOrder.length;
        const t2Ok = state.objCmp1 === "<" && state.objCmp2 === "<" && state.eyeCmp === ">";
        const t3Ok = state.prepDone.every(Boolean);
        state.t3Complete = t3Ok;
        if (t1Ok && t2Ok && t3Ok) {
          api.markComplete();
        }
      }

      function render() {
        checkAllComplete();
        api.setSteps(steps, state.step, (idx) => {
          state.step = idx;
          render();
        });

        let leftSvg = "";
        let subcardHtml = "";
        let rightHtml = "";

        if (state.step === 0) {
          const targetId = quizOrder[state.quizIdx];
          const targetPart = parts.find((p) => p.id === targetId);
          const allFound = state.foundIds.length >= quizOrder.length;

          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">任務 1 · 兩鏡構造指認（${state.foundIds.length} / ${quizOrder.length}）</span>
              <span class="bench-premise">對照課本 P.22–23 點出正確位置</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 315" xmlns="http://www.w3.org/2000/svg">
              <!-- 左：複式顯微鏡簡圖 -->
              <text x="165" y="24" text-anchor="middle" fill="#7ee3bd" font-size="12" font-weight="800">複式顯微鏡</text>
              <!-- 鏡座與鏡臂 -->
              <rect x="92" y="276" width="154" height="16" rx="6" fill="#637b8a" />
              <path d="M 218 276 L 218 118 Q 218 96 196 96 L 160 96" fill="none" stroke="#8aa3b3" stroke-width="18" stroke-linecap="round" />
              <!-- 鏡筒與目鏡 -->
              <rect x="136" y="42" width="24" height="24" rx="4" fill="#3cc6a3" />
              <rect x="139" y="64" width="18" height="48" fill="#b4c8d4" />
              <!-- 旋轉盤與三支物鏡 -->
              <ellipse cx="148" cy="118" rx="28" ry="8" fill="#7b93a3" />
              <rect x="128" y="122" width="10" height="20" rx="2" fill="#9bd8c8" />
              <rect x="143" y="122" width="10" height="32" rx="2" fill="#f28c38" />
              <rect x="158" y="122" width="10" height="42" rx="2" fill="#d96b43" />
              <!-- 載物台、玻片夾、光圈、反光鏡 -->
              <rect x="102" y="192" width="96" height="9" rx="3" fill="#445c6b" />
              <rect x="128" y="187" width="42" height="5" rx="2" fill="#e6f5ff" />
              <ellipse cx="148" cy="222" rx="18" ry="6" fill="#ffd84a" opacity="0.85" />
              <ellipse cx="148" cy="260" rx="22" ry="7" fill="#c7e6f5" stroke="#ffffff" stroke-width="1.5" />
              <!-- 粗細調節輪 -->
              <circle cx="222" cy="162" r="14" fill="#e6eef2" stroke="#2c4454" stroke-width="3" />
              <circle cx="222" cy="202" r="9" fill="#ffd84a" stroke="#2c4454" stroke-width="2.5" />

              <!-- 右：解剖顯微鏡簡圖 -->
              <line x1="295" y1="30" x2="295" y2="295" stroke="rgba(255,255,255,0.16)" stroke-dasharray="5 5" />
              <text x="405" y="24" text-anchor="middle" fill="#ffbc7d" font-size="12" font-weight="800">解剖顯微鏡</text>
              <rect x="336" y="268" width="136" height="22" rx="6" fill="#637b8a" />
              <rect x="438" y="112" width="14" height="158" rx="4" fill="#8aa3b3" />
              <rect x="366" y="102" width="84" height="42" rx="10" fill="#7b93a3" />
              <!-- 雙目鏡與眼距/眼焦 -->
              <rect x="372" y="54" width="18" height="48" rx="4" transform="rotate(-12 381 78)" fill="#f28c38" />
              <rect x="404" y="54" width="18" height="48" rx="4" transform="rotate(12 413 78)" fill="#f28c38" />
              <rect x="380" y="144" width="34" height="28" rx="5" fill="#b4c8d4" />
              <!-- 載物板 -->
              <ellipse cx="397" cy="268" rx="34" ry="8" fill="#d9e8f0" />

              <!-- 可點擊熱點圓鈕 -->
              ${parts.map((p) => {
                const isDone = state.foundIds.includes(p.id);
                return `
                  <g class="hotspot-node" data-part="${p.id}" style="cursor:pointer;">
                    <circle cx="${p.x}" cy="${p.y}" r="13" fill="${isDone ? "#3cc6a3" : "rgba(255,216,74,0.28)"}" stroke="${isDone ? "#ffffff" : "#ffd84a"}" stroke-width="2" />
                    <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" fill="${isDone ? "#0e2922" : "#fff"}" font-size="11" font-weight="900">${isDone ? "✓" : "?"}</text>
                  </g>
                `;
              }).join("")}
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>點擊圖上黃色「?」圓點來指認構造</span><span>進度 ${state.foundIds.length}/${quizOrder.length}</span></div>
            <div class="legend-row">
              <span>${state.lastPick ? `<strong>${state.lastPick.name}：</strong>${state.lastPick.desc}` : "提示：跟著右側「老師點名」的構造名稱，點擊顯微鏡對應位置！"}</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">任務 1 · 老師點名指認遊戲</div>
              <h3>${allFound ? "🎉 8 個重要構造全部指認完成！" : `請在左圖點出：「${targetPart.name}」`}</h3>
              <p class="panel-desc">${allFound ? "你已經熟悉複式顯微鏡與解剖顯微鏡的主要構造位置了，接著去比較鏡頭長短吧！" : "如同課堂小組輪流用手指指出構造位置，請點擊左圖對應的黃色圓點。"}</p>
              ${state.wrongFlash ? `<div class="insight-pill warn">差一點喔！剛點到的是「${state.lastPick.name}」，再找找「${targetPart ? targetPart.name : ""}」在哪裡？</div>` : ""}
              ${allFound ? `
                <button type="button" class="tool-btn teal-action" id="btnGoT2" style="width:100%;">前往任務 2：比較物鏡與目鏡長短 →</button>
              ` : ""}
            </div>
            <div class="panel-card">
              <div class="panel-kicker">已解鎖構造筆記</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${parts.map((p) => {
                  const ok = state.foundIds.includes(p.id);
                  return `<span style="font-size:12px;padding:3px 8px;border-radius:6px;background:${ok ? "#dff6ee" : "#f0ece2"};color:${ok ? "#145c47" : "#8b8374"};font-weight:700;">${ok ? "✓ " : ""}${p.name}</span>`;
                }).join("")}
              </div>
            </div>
          `;
        } else if (state.step === 1) {
          const t2Correct = state.objCmp1 === "<" && state.objCmp2 === "<" && state.eyeCmp === ">";
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">任務 2 · 鏡頭倍率 vs. 長度同尺度刻度比較</span>
              <span class="bench-premise">物鏡 4X / 10X / 40X · 目鏡 10X / 15X</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 310" xmlns="http://www.w3.org/2000/svg">
              <!-- 同尺度刻度尺（左側） -->
              <line x1="42" y1="54" x2="42" y2="254" stroke="#8db2c7" stroke-width="1.5" />
              ${[0, 1, 2, 3, 4, 5].map((cm) => {
                const y = 54 + cm * 40;
                return `<line x1="34" y1="${y}" x2="48" y2="${y}" stroke="#8db2c7" stroke-width="1.5" />
                        <text x="28" y="${y + 4}" text-anchor="end" fill="#a8cadc" font-size="10">${cm}cm</text>`;
              }).join("")}

              <!-- 上基準對齊線 -->
              <line x1="42" y1="54" x2="495" y2="54" stroke="rgba(255,255,255,0.28)" stroke-dasharray="5 4" />

              <!-- 物鏡區（青色標籤：低短高長） -->
              <text x="175" y="34" text-anchor="middle" fill="#7ee3bd" font-size="13" font-weight="900">複式顯微鏡：物鏡（下端越長倍率越高）</text>
              ${[
                { label: "4X 物鏡", x: 82, h: 72, band: "#e16259" },
                { label: "10X 物鏡", x: 158, h: 118, band: "#ffd84a" },
                { label: "40X 物鏡", x: 234, h: 176, band: "#4ea8de" },
              ].map((o) => `
                <g>
                  <rect x="${o.x}" y="54" width="44" height="14" rx="3" fill="#c7d5de" />
                  <rect x="${o.x + 5}" y="68" width="34" height="${o.h - 14}" rx="4" fill="#e5edf2" stroke="#365061" stroke-width="2" />
                  <rect x="${o.x + 5}" y="${68 + o.h - 42}" width="34" height="10" fill="${o.band}" />
                  <line x1="${o.x}" y1="${54 + o.h}" x2="42" y2="${54 + o.h}" stroke="rgba(60,198,163,0.45)" stroke-dasharray="3 3" />
                  <text x="${o.x + 22}" y="275" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">${o.label}</text>
                </g>
              `).join("")}

              <!-- 分隔線 -->
              <line x1="312" y1="30" x2="312" y2="288" stroke="rgba(255,255,255,0.18)" stroke-dasharray="5 5" />

              <!-- 目鏡區（暖橘標籤：高短低長） -->
              <text x="412" y="34" text-anchor="middle" fill="#ffbc7d" font-size="13" font-weight="900">目鏡（反過來！）</text>
              ${[
                { label: "10X 目鏡", x: 344, h: 156 },
                { label: "15X 目鏡", x: 432, h: 102 },
              ].map((e) => `
                <g>
                  <rect x="${e.x}" y="54" width="46" height="16" rx="4" fill="#2c3a45" />
                  <rect x="${e.x + 6}" y="70" width="34" height="${e.h - 16}" rx="4" fill="#3a4c59" stroke="#f28c38" stroke-width="2" />
                  <text x="${e.x + 23}" y="112" text-anchor="middle" fill="#fff" font-size="11" font-weight="900">${e.label.split(" ")[0]}</text>
                  <text x="${e.x + 23}" y="275" text-anchor="middle" fill="#ffbc7d" font-size="11" font-weight="800">${e.label}</text>
                </g>
              `).join("")}
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>口訣統整（對應講義 P.22）</span><span>物鏡與目鏡相反</span></div>
            <div class="legend-row">
              <span><i class="dot teal"></i>物鏡：低短高長（倍率越高鏡頭越長）</span>
              <span><i class="dot orange"></i>目鏡：高短低長（倍率越高鏡頭越短）</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">任務 2 · 講義 P.20 實測填空</div>
              <h3>觀察左側刻度尺，填入 ＞、＝、＜</h3>

              <p class="panel-desc" style="margin-bottom:6px;"><strong>1. 物鏡鏡頭長度比較：</strong></p>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:12px;font-size:13px;font-weight:800;">
                <span>4倍物鏡</span>
                <select id="selObj1" style="padding:5px 8px;border-radius:8px;border:1.5px solid #172b3a;font-weight:800;">
                  <option value="">請選</option><option value=">" ${state.objCmp1 === ">" ? "selected" : ""}>＞</option><option value="=" ${state.objCmp1 === "=" ? "selected" : ""}>＝</option><option value="<" ${state.objCmp1 === "<" ? "selected" : ""}>＜</option>
                </select>
                <span>10倍物鏡</span>
                <select id="selObj2" style="padding:5px 8px;border-radius:8px;border:1.5px solid #172b3a;font-weight:800;">
                  <option value="">請選</option><option value=">" ${state.objCmp2 === ">" ? "selected" : ""}>＞</option><option value="=" ${state.objCmp2 === "=" ? "selected" : ""}>＝</option><option value="<" ${state.objCmp2 === "<" ? "selected" : ""}>＜</option>
                </select>
                <span>40倍物鏡</span>
              </div>

              <p class="panel-desc" style="margin-bottom:6px;"><strong>2. 目鏡鏡頭長度比較：</strong></p>
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;font-size:13px;font-weight:800;">
                <span>10倍目鏡</span>
                <select id="selEye" style="padding:5px 8px;border-radius:8px;border:1.5px solid #172b3a;font-weight:800;">
                  <option value="">請選</option><option value=">" ${state.eyeCmp === ">" ? "selected" : ""}>＞</option><option value="=" ${state.eyeCmp === "=" ? "selected" : ""}>＝</option><option value="<" ${state.eyeCmp === "<" ? "selected" : ""}>＜</option>
                </select>
                <span>15倍目鏡</span>
              </div>

              <button type="button" class="tool-btn teal-action" id="btnCheckT2" style="width:100%;">核對長度比較答案</button>

              ${state.t2Checked ? (t2Correct
                ? `<div class="insight-pill success">完全正確！物鏡「4X ＜ 10X ＜ 40X（低短高長）」；目鏡「10X ＞ 15X（高短低長）」！</div>
                   <button type="button" class="tool-btn orange-action" id="btnGoT3" style="width:100%;margin-top:8px;">前往任務 3：操作準備 6 步驟 →</button>`
                : `<div class="insight-pill warn">有選項不對喔！對照左邊刻度尺，40X 物鏡最長、10X 目鏡比 15X 目鏡長！</div>`
              ) : ""}
            </div>
          `;
        } else {
          const doneCount = state.prepDone.filter(Boolean).length;
          leftSvg = `
            <div class="bench-meta">
              <span class="bench-round">任務 3 · 顯微鏡準備動作實操（${doneCount} / 6）</span>
              <span class="bench-premise">依講義 P.21 步驟 1～6 逐項完成</span>
            </div>
            <svg class="bench-svg" viewBox="0 0 520 310" xmlns="http://www.w3.org/2000/svg">
              <!-- 左：顯微鏡即時準備狀態 -->
              <rect x="86" y="266" width="160" height="16" rx="6" fill="${state.prepDone[0] ? "#3cc6a3" : "#637b8a"}" />
              <path d="M 216 266 L 216 106 Q 216 84 192 84 L 154 84" fill="none" stroke="${state.prepDone[0] ? "#3cc6a3" : "#8aa3b3"}" stroke-width="18" stroke-linecap="round" />
              <rect x="134" y="34" width="22" height="58" rx="4" fill="#c7d8e2" />
              <!-- 旋轉盤與物鏡 -->
              <ellipse cx="145" cy="96" rx="28" ry="8" fill="#7b93a3" />
              <rect x="139" y="100" width="12" height="${state.prepDone[1] ? 24 : 46}" rx="3" fill="${state.prepDone[1] ? "#3cc6a3" : "#f28c38"}" />
              <text x="108" y="120" text-anchor="end" fill="#ffd84a" font-size="11" font-weight="800">${state.prepDone[1] ? "最低倍 4X" : "未歸位"}</text>

              <!-- 載物台（步驟5調至最近） -->
              <rect x="96" y="${state.prepDone[4] ? 142 : 186}" width="100" height="10" rx="3" fill="#445c6b" />
              ${state.prepDone[2] ? `<rect x="120" y="${state.prepDone[4] ? 136 : 180}" width="52" height="6" rx="2" fill="#dff5ff" stroke="#3cc6a3" stroke-width="1.5" />` : ""}

              <!-- 光圈 -->
              <circle cx="145" cy="212" r="${state.prepDone[3] ? 15 : 6}" fill="#ffd84a" opacity="0.88" />
              <text x="106" y="216" text-anchor="end" fill="#ffd84a" font-size="10">${state.prepDone[3] ? "最大光圈" : "小光圈"}</text>

              <!-- 右側：反光鏡平面 vs 凹面特寫 -->
              <rect x="300" y="34" width="196" height="246" rx="14" fill="rgba(10,22,30,0.55)" stroke="#3b5e73" stroke-width="1.5" />
              <text x="398" y="58" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">步驟 6：反光鏡兩面構造</text>
              ${state.mirrorSide === "flat" ? `
                <!-- 平面鏡 -->
                <line x1="340" y1="158" x2="456" y2="158" stroke="#9fe4ff" stroke-width="6" stroke-linecap="round" />
                <path d="M 355 96 L 355 154 M 398 96 L 398 154 M 441 96 L 441 154" stroke="#ffd84a" stroke-width="2" stroke-dasharray="4 3" />
                <text x="398" y="192" text-anchor="middle" fill="#7ee3bd" font-size="14" font-weight="900">目前：平 面 鏡</text>
                <text x="398" y="214" text-anchor="middle" fill="#b7d3e3" font-size="11">光線充足時使用（平行反射）</text>
              ` : `
                <!-- 凹面鏡 -->
                <path d="M 340 144 Q 398 176 456 144" fill="none" stroke="#ffbc7d" stroke-width="6" stroke-linecap="round" />
                <path d="M 355 92 L 355 150 L 398 112 M 441 92 L 441 150 L 398 112" stroke="#ffd84a" stroke-width="2" stroke-dasharray="4 3" fill="none" />
                <circle cx="398" cy="112" r="5" fill="#ffd84a" />
                <text x="398" y="192" text-anchor="middle" fill="#ffbc7d" font-size="14" font-weight="900">目前：凹 面 鏡</text>
                <text x="398" y="214" text-anchor="middle" fill="#b7d3e3" font-size="11">光線較暗時可「聚光」增亮！</text>
              `}
              <text x="398" y="254" text-anchor="middle" fill="#9bc0d6" font-size="10">（若用附光源顯微鏡則改調亮度旋鈕）</text>
            </svg>
          `;

          subcardHtml = `
            <div class="subcard-title"><span>正確取鏡口訣（講義 P.21）</span><span>進度 ${doneCount}/6</span></div>
            <div class="legend-row">
              <span><i class="dot teal"></i>一手握「鏡臂」、一手托「鏡座」</span>
              <span><i class="dot orange"></i>反光鏡一面「平」面、一面「凹」面</span>
            </div>
          `;

          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">任務 3 · 依序點擊操作 6 項標準動作</div>
              <h3>完成顯微鏡上台前準備！</h3>
              <div class="choice-list">
                ${prepSteps.map((ps, i) => `
                  <button type="button" class="choice-btn ${state.prepDone[i] ? "correct" : ""}" data-prep="${i}">
                    ${state.prepDone[i] ? "✓ " : "○ "}${ps.label}
                  </button>
                `).join("")}
              </div>
              <div class="tool-btn-grid" style="margin-top:10px;">
                <button type="button" class="tool-btn ${state.mirrorSide === "flat" ? "active" : ""}" data-mside="flat">🪞 翻到平面鏡</button>
                <button type="button" class="tool-btn ${state.mirrorSide === "concave" ? "active" : ""}" data-mside="concave">🪞 翻到凹面鏡</button>
              </div>
              ${state.t3Complete ? `<div class="insight-pill success">${api.isComplete() ? "★ 任務 1～3 全部通關！可以去中間「任務 4–6 雙複式顯微鏡對照台」囉！" : "任務 3 完成！記得確認任務 1 與任務 2 也都答對就能點亮星星喔！"}</div>` : ""}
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
        container.querySelectorAll("[data-part]").forEach((el) => {
          el.addEventListener("click", () => {
            const pid = el.getAttribute("data-part");
            const part = parts.find((p) => p.id === pid);
            state.lastPick = part;
            const targetId = quizOrder[state.quizIdx];
            if (pid === targetId) {
              if (!state.foundIds.includes(pid)) state.foundIds.push(pid);
              state.wrongFlash = false;
              if (state.quizIdx < quizOrder.length - 1) state.quizIdx += 1;
            } else if (state.foundIds.length < quizOrder.length) {
              state.wrongFlash = true;
            }
            render();
          });
        });

        const btnGoT2 = container.querySelector("#btnGoT2");
        if (btnGoT2) btnGoT2.addEventListener("click", () => { state.step = 1; render(); });

        const s1 = container.querySelector("#selObj1");
        const s2 = container.querySelector("#selObj2");
        const se = container.querySelector("#selEye");
        if (s1) s1.addEventListener("change", () => { state.objCmp1 = s1.value; state.t2Checked = false; });
        if (s2) s2.addEventListener("change", () => { state.objCmp2 = s2.value; state.t2Checked = false; });
        if (se) se.addEventListener("change", () => { state.eyeCmp = se.value; state.t2Checked = false; });

        const btnCheckT2 = container.querySelector("#btnCheckT2");
        if (btnCheckT2) btnCheckT2.addEventListener("click", () => { state.t2Checked = true; render(); });

        const btnGoT3 = container.querySelector("#btnGoT3");
        if (btnGoT3) btnGoT3.addEventListener("click", () => { state.step = 2; render(); });

        container.querySelectorAll("[data-prep]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.getAttribute("data-prep"));
            state.prepDone[idx] = true;
            if (idx === 5) state.mirrorSide = state.mirrorSide === "flat" ? "concave" : "flat";
            render();
          });
        });

        container.querySelectorAll("[data-mside]").forEach((btn) => {
          btn.addEventListener("click", () => {
            state.mirrorSide = btn.getAttribute("data-mside");
            state.prepDone[5] = true;
            render();
          });
        });
      }

      render();
    },
  });
})(window);
