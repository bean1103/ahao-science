/**
 * exp-5-3-a.js｜5-3 探究實作：辨別岩石（講義 P.162，彈性進行）
 * 透過放大鏡觀察 6 顆代表性岩石的紋理特徵（結晶嵌合、顆粒層理、變質條紋），分類至火成岩、沉積岩、變質岩
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const ROCKS = [
    { id: "granite", name: "花崗岩", type: "igneous", color: "#d6c8be", pattern: "speckle", clue: "岩漿在地下深處緩慢冷卻，可見黑白肉紅粗大礦物結晶緊密嵌合！" },
    { id: "basalt", name: "玄武岩", type: "igneous", color: "#3b4248", pattern: "pores", clue: "岩漿噴出地表快速冷卻，顏色深黑、質地細緻，常有火山氣孔（澎湖常見）！" },
    { id: "sandstone", name: "砂岩", type: "sedimentary", color: "#cfa876", pattern: "layers", clue: "由沙粒經沉積、壓密、膠結形成，摸起來有明顯顆粒感與層狀紋理！" },
    { id: "limestone", name: "石灰岩", type: "sedimentary", color: "#b7c0be", pattern: "fossil", clue: "常含珊瑚或貝類碎屑化石，主要成分為碳酸鈣（遇稀鹽酸會冒泡）！" },
    { id: "marble", name: "大理岩", type: "metamorphic", color: "#e5e3de", pattern: "wavy", clue: "石灰岩經高溫高壓「變質」再結晶形成，具波浪紋理與晶亮光澤（花蓮太魯閣常見）！" },
    { id: "slate", name: "板岩", type: "metamorphic", color: "#5c6670", pattern: "foliated", clue: "頁岩受高溫高壓變質形成，礦物重新平行排列呈片狀葉理，敲擊聲清脆（原住民石板屋建材）！" },
  ];

  const TYPES = [
    { id: "igneous", label: "火成岩", color: "#e67d28" },
    { id: "sedimentary", label: "沉積岩", color: "#3cc6a3" },
    { id: "metamorphic", label: "變質岩", color: "#9c7ee8" },
  ];

  SH.registerExperiment({
    id: "g9-1-exp-5-3-a",
    code: "CH5 · 5-3A",
    title: "探究實作｜辨別岩石（三大岩類放大鏡鑑定）",
    subtitle: "對應講義 P.162｜用放大鏡觀察 6 顆標本特徵，將它們正確分類至火成岩、沉積岩與變質岩",

    mount(container, api) {
      const steps = ["1. 放大鏡觀察並分類 6 顆岩石", "2. 三大岩類成因核對"];
      const state = {
        step: 0,
        rockIdx: 0,
        placed: {},
        feedback: "觀察放大鏡裡的岩石紋理與線索，點擊下方對應的岩類分類！",
        qFossil: "", // sed
        qMeta: "",   // marble
        checked: false,
      };

      function correctCount() {
        return ROCKS.filter((r) => state.placed[r.id] === r.type).length;
      }

      function checkDone() {
        const qOk = state.qFossil === "sed" && state.qMeta === "marble";
        if (state.checked && correctCount() >= 6 && qOk) api.markComplete();
      }

      function renderRockTexture(r) {
        if (r.pattern === "speckle") {
          return `<circle cx="130" cy="116" r="6" fill="#2b2b2b" /><circle cx="152" cy="130" r="7" fill="#e8b8a8" /><circle cx="176" cy="112" r="5" fill="#fff" /><circle cx="144" cy="150" r="6" fill="#3a3a3a" /><circle cx="170" cy="146" r="7" fill="#f0c8ba" /><circle cx="122" cy="138" r="5" fill="#fff" />`;
        }
        if (r.pattern === "pores") {
          return `<circle cx="132" cy="122" r="5" fill="#181c20" /><circle cx="164" cy="116" r="4" fill="#181c20" /><circle cx="150" cy="144" r="6" fill="#181c20" /><circle cx="176" cy="138" r="4" fill="#181c20" />`;
        }
        if (r.pattern === "layers") {
          return `<line x1="106" y1="115" x2="194" y2="115" stroke="#8a6234" stroke-width="4" /><line x1="102" y1="133" x2="198" y2="133" stroke="#a67a44" stroke-width="5" /><line x1="108" y1="151" x2="192" y2="151" stroke="#8a6234" stroke-width="4" />`;
        }
        if (r.pattern === "fossil") {
          return `<path d="M 138 142 C 138 118, 168 118, 168 136 C 168 148, 150 148, 150 136 C 150 129, 159 129, 159 135" fill="none" stroke="#5b6663" stroke-width="3.5" />`;
        }
        if (r.pattern === "wavy") {
          return `<path d="M 106 118 Q 135 104 156 120 T 194 118" fill="none" stroke="#8c949c" stroke-width="4" /><path d="M 104 140 Q 136 126 156 142 T 196 140" fill="none" stroke="#7c858e" stroke-width="4" />`;
        }
        return `<line x1="105" y1="114" x2="195" y2="122" stroke="#99a8b5" stroke-width="2.5" /><line x1="104" y1="130" x2="196" y2="138" stroke="#99a8b5" stroke-width="2.5" /><line x1="106" y1="146" x2="194" y2="154" stroke="#99a8b5" stroke-width="2.5" />`;
      }

      function render() {
        checkDone();
        api.setSteps(steps, state.step, (idx) => { state.step = idx; render(); });

        const doneCount = correctCount();
        const curRock = ROCKS[state.rockIdx] || ROCKS[0];
        const qOk = state.qFossil === "sed" && state.qMeta === "marble";

        let rightHtml = "";
        if (state.step === 0) {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 1 · 岩石標本鑑定分類（已完成 ${doneCount}/6）</div>
              <h3>${doneCount >= 6 ? "🎉 6 顆岩石全數辨別完成！" : `目前標本：🪨 ${curRock.name}`}</h3>
              <p class="panel-desc">${doneCount >= 6 ? "請前往下一步核對三大岩類關鍵特徵！" : curRock.clue}</p>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;">
                ${TYPES.map((t) => `
                  <button type="button" class="tool-btn" data-type="${t.id}" ${doneCount >= 6 ? "disabled" : ""}>${t.label}</button>
                `).join("")}
              </div>
              <div class="insight-pill ${state.feedback.startsWith("✔") ? "success" : state.feedback.startsWith("✖") ? "warn" : ""}">${state.feedback}</div>
              <button type="button" class="tool-btn teal-action" id="btnNext53a" style="width:100%;margin-top:10px;" ${doneCount >= 6 ? "" : "disabled"}>
                ${doneCount >= 6 ? "前往三大岩類核對 →" : `還差 ${6 - doneCount} 顆岩石`}
              </button>
            </div>
          `;
        } else {
          rightHtml = `
            <div class="panel-card">
              <div class="panel-kicker">步驟 2 · 講義 P.162 三大岩類成因核對</div>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:800;margin-bottom:10px;">
                <label>(1) 哪一類岩石最容易保存「古生物化石」與明顯的層理構造？
                  <select id="q53a1" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="ign" ${state.qFossil === "ign" ? "selected" : ""}>火成岩（高溫岩漿冷卻）</option>
                    <option value="sed" ${state.qFossil === "sed" ? "selected" : ""}>沉積岩（泥沙與遺骸經沉積膠結）</option>
                  </select>
                </label>
                <label>(2) 花蓮太魯閣著名的「大理岩」是由石灰岩經高溫高壓變質而成，屬於哪類岩石？
                  <select id="q53a2" style="margin-top:3px;width:100%;padding:5px;border-radius:7px;border:1.5px solid #172b3a;">
                    <option value="">請選擇</option>
                    <option value="marble" ${state.qMeta === "marble" ? "selected" : ""}>變質岩</option>
                    <option value="igneous" ${state.qMeta === "igneous" ? "selected" : ""}>火成岩</option>
                  </select>
                </label>
              </div>
              <button type="button" class="tool-btn teal-action" id="btnCheck53a" style="width:100%;">核對答案</button>
              ${state.checked ? (qOk
                ? `<div class="insight-pill success">★ 恭喜通關 5-3 辨別岩石！火成看結晶氣孔、沉積看顆粒化石、變質看葉理波紋！</div>`
                : `<div class="insight-pill warn">小提醒：化石只容易保存在沉積岩中（高溫岩漿會把生物燒毀），大理岩是變質岩喔！</div>`
              ) : ""}
            </div>
          `;
        }

        container.innerHTML = `
          <div class="lab-grid">
            <div>
              <div class="bench-box">
                <div class="bench-meta">
                  <span class="bench-round">岩石放大鏡鑑定台</span>
                  <span class="bench-premise">進度：${doneCount} / 6 顆</span>
                </div>
                <svg class="bench-svg" viewBox="0 0 520 285" xmlns="http://www.w3.org/2000/svg">
                  <!-- 左側放大鏡特寫 -->
                  <circle cx="150" cy="134" r="78" fill="rgba(10,24,34,0.8)" stroke="#ffd84a" stroke-width="5" />
                  <ellipse cx="150" cy="134" rx="54" ry="42" fill="${curRock.color}" stroke="#ffffff" stroke-width="2" />
                  ${renderRockTexture(curRock)}
                  <text x="150" y="238" text-anchor="middle" fill="#ffd84a" font-size="14" font-weight="900">🔎 ${curRock.name}</text>

                  <!-- 右側三岩類標本盒 -->
                  ${TYPES.map((t, idx) => {
                    const y = 26 + idx * 82;
                    const items = ROCKS.filter((r) => state.placed[r.id] === t.id);
                    return `
                      <rect x="266" y="${y}" width="232" height="70" rx="10" fill="rgba(10,24,34,0.75)" stroke="${t.color}" stroke-width="2.5" />
                      <rect x="266" y="${y}" width="78" height="70" rx="9" fill="${t.color}" />
                      <text x="305" y="${y + 40}" text-anchor="middle" fill="#0f2430" font-size="13" font-weight="900">${t.label}</text>
                      <text x="358" y="${y + 40}" fill="#fff" font-size="13" font-weight="800">${items.length ? items.map((x) => "🪨" + x.name).join("  ") : "待分類放入..."}</text>
                    `;
                  }).join("")}
                </svg>
              </div>
            </div>
            <div class="control-panel">${rightHtml}</div>
          </div>
        `;

        container.querySelectorAll("[data-type]").forEach((b) => {
          b.addEventListener("click", () => {
            const r = ROCKS[state.rockIdx];
            if (!r) return;
            if (b.dataset.type === r.type) {
              state.placed[r.id] = r.type;
              state.feedback = `✔ 正確！「${r.name}」屬於【${TYPES.find((t) => t.id === r.type).label}」！`;
              const next = ROCKS.findIndex((x) => state.placed[x.id] !== x.type);
              if (next >= 0) state.rockIdx = next;
            } else {
              state.feedback = `✖ 再看看線索：${r.clue}`;
            }
            render();
          });
        });
        const bn = container.querySelector("#btnNext53a");
        if (bn) bn.addEventListener("click", () => { state.step = 1; render(); });
        const q1 = container.querySelector("#q53a1");
        const q2 = container.querySelector("#q53a2");
        if (q1) q1.addEventListener("change", () => { state.qFossil = q1.value; state.checked = false; });
        if (q2) q2.addEventListener("change", () => { state.qMeta = q2.value; state.checked = false; });
        const bc = container.querySelector("#btnCheck53a");
        if (bc) bc.addEventListener("click", () => { state.checked = true; render(); });
      }

      render();
    },
  });
})(window);
