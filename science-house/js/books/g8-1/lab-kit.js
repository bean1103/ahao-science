/**
 * lab-kit.js｜G8 上實驗台共用框架
 * 每座實驗台只要描述「步驟、工作台圖、操作面板、核對題」，框架負責：
 *   1. 畫面更新（只改有變動的地方，拖滑桿時不會中斷）
 *   2. 按鈕、滑桿、分類卡片與核對題的事件
 *   3. 任務清單與通關判定（全部任務完成＋核對題全對才點亮星星）
 *
 * SH.G8Lab.define({
 *   id, code, title, subtitle,
 *   state: () => ({...}),              // 初始狀態
 *   steps: [{ name, kicker, title,
 *     round, premise(s),               // 工作台左上、右上標籤
 *     svg(s), sub(s), panel(s),        // 工作台圖（520x300）、數據卡、操作面板
 *     tasks(s) => [[文字, 是否完成]],
 *     anim(s) => 是否需要動畫 }],
 *   tick(s, dt),                       // 動畫中每格呼叫（秒）；回傳 true 會連面板一起更新
 *   acts: { 名稱(s, 值) {...} },       // data-act 按鈕
 *   onInput(s, key),                   // 滑桿改變後
 *   sorters: { key: { items, groups } },
 *   quiz: [{ q, opts, a, why, hint }],
 *   win: "通關後的一句話",
 * })
 *
 * 看圖動手版（show: true）：大圖、一個問題、一句說明，直接在圖上拖拉。
 * 工作台圖改為 520x440（元件在 bench-art.js），每個步驟多了這些欄位：
 *   ask(s)     圖上方的一個問題
 *   say(s)     圖下方的一句話，跟著操作改變
 *   guess      { opts, right, why, say }：先猜才能動手，選項放在問題和圖的中間（say 是還沒猜時圖下方那句話），任務完成後和結果對照
 *   drags      { 名稱: { move(s, x, y), end(s) } }：圖裡加上 data-drag="名稱" 就能拖
 *   hand(s)    [x, y, 位移x, 位移y]：手指提示，學生一動手就消失
 *   watch      （寫在最外層）[動作名稱]：按了以後要看圖的動作，矮手機會自動把圖捲回來
 * 圖裡也能放 data-act，點圖就等於按按鈕。
 * 核對題也放在圖的上方，一次只出一題，點了馬上知道對不對；題目可加 at 指定要看哪一步的圖。
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  /* ---------- 只更新有變動的節點 ---------- */
  function morph(from, to) {
    if (from.nodeType !== to.nodeType || from.nodeName !== to.nodeName) {
      from.replaceWith(to);
      return;
    }
    if (from.nodeType !== 1) {
      if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue;
      return;
    }
    Array.from(from.attributes).forEach((a) => {
      if (!to.hasAttribute(a.name)) from.removeAttribute(a.name);
    });
    Array.from(to.attributes).forEach((a) => {
      if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
    });
    if (from.nodeName === "INPUT" && from.value !== to.getAttribute("value")) from.value = to.getAttribute("value");
    morphChildren(from, to);
  }
  function morphChildren(from, to) {
    const next = Array.from(to.childNodes);
    const cur = Array.from(from.childNodes);
    next.forEach((n, i) => {
      if (cur[i]) morph(cur[i], n);
      else from.appendChild(n);
    });
    for (let i = next.length; i < cur.length; i += 1) cur[i].remove();
  }
  function update(el, html) {
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    morphChildren(el, tpl.content);
  }

  /* ---------- 聲音（按按鈕後才會啟動） ---------- */
  let audio = null;
  const playing = new Set();
  function tone(opt) {
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      audio = audio || new AC();
      if (audio.state === "suspended") audio.resume();
      const o = Object.assign({ f: 440, vol: 0.2, dur: 1, type: "sine", decay: true }, opt);
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const t0 = audio.currentTime;
      osc.type = o.type;
      osc.frequency.value = o.f;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol), t0 + 0.02);
      if (!o.decay) gain.gain.setValueAtTime(Math.max(0.0002, o.vol), t0 + Math.max(0.03, o.dur - 0.05));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      osc.connect(gain).connect(audio.destination);
      osc.start(t0);
      osc.stop(t0 + o.dur + 0.02);
      playing.add(osc);
      osc.onended = () => playing.delete(osc);
    } catch (_) {
      // 裝置不支援聲音時，仍可看圖完成實驗
    }
  }
  function hush() {
    playing.forEach((osc) => { try { osc.stop(); } catch (_) { /* 已停止 */ } });
    playing.clear();
  }

  /* ---------- 面板元件 ---------- */
  const H = {
    btn(label, act, v, o) {
      const opt = o || {};
      const cls = ["tool-btn", opt.active ? "active" : "", opt.kind ? `${opt.kind}-action` : ""].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" data-act="${act}"${v !== undefined && v !== null ? ` data-v="${v}"` : ""}${opt.k ? ` data-k="${opt.k}"` : ""}${opt.disabled ? " disabled" : ""}${opt.active !== undefined ? ` aria-pressed="${Boolean(opt.active)}"` : ""}>${label}</button>`;
    },
    /** 一組單選按鈕：直接寫入 s[key] */
    pick(s, key, list) {
      return `<div class="tool-btn-grid kit-gap">${list.map(([v, label]) => H.btn(label, "set", v, { k: key, active: String(s[key]) === String(v) })).join("")}</div>`;
    },
    row(...btns) {
      return `<div class="tool-btn-grid kit-gap">${btns.join("")}</div>`;
    },
    slider(s, key, label, min, max, step, unit) {
      return `<div class="slider-group"><div class="slider-label"><span>${label}</span><span>${s[key]}${unit || ""}</span></div><input type="range" data-bind="${key}" aria-label="${label}" min="${min}" max="${max}" step="${step}" value="${s[key]}"></div>`;
    },
    pill(text, kind) {
      return `<div class="insight-pill ${kind || ""}">${text}</div>`;
    },
    desc(text) {
      return `<p class="panel-desc">${text}</p>`;
    },
    table(head, rows) {
      return `<table class="mini-table"><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
    },
    card(title, right, body) {
      return `<div class="subcard-title"><span>${title}</span><span>${right || ""}</span></div>${body}`;
    },
    legend(items) {
      return `<div class="legend-row">${items.map(([c, t]) => `<span><i class="dot" style="background:${c}"></i>${t}</span>`).join("")}</div>`;
    },
  };

  /* ---------- 工作台繪圖元件（SVG 字串） ---------- */
  const n1 = (v) => Math.round(v * 10) / 10;
  const D = {
    n1,
    /** 固定的亂數 0~1：同一個 i、k 每次都一樣，粒子不會亂跳 */
    rnd(i, k) {
      const v = Math.sin((i + 1) * 12.9898 + (k + 1) * 78.233) * 43758.5453;
      return v - Math.floor(v);
    },
    text(x, y, str, o) {
      const p = Object.assign({ size: 15, fill: "#eaf4f9", a: "middle", w: 800 }, o);
      return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${p.a}" fill="${p.fill}" font-size="${p.size}" font-weight="${p.w}">${str}</text>`;
    },
    line(x1, y1, x2, y2, c, w, extra) {
      return `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="${c}" stroke-width="${w || 2}" stroke-linecap="round" ${extra || ""}/>`;
    },
    rect(x, y, w, h, fill, o) {
      const p = Object.assign({ r: 6, s: "none", sw: 2, extra: "" }, o);
      return `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(Math.max(0, w))}" height="${n1(Math.max(0, h))}" rx="${p.r}" fill="${fill}" stroke="${p.s}" stroke-width="${p.sw}" ${p.extra}/>`;
    },
    circle(x, y, r, fill, o) {
      const p = Object.assign({ s: "none", sw: 2, extra: "" }, o);
      return `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${fill}" stroke="${p.s}" stroke-width="${p.sw}" ${p.extra}/>`;
    },
    path(d, stroke, w, o) {
      const p = Object.assign({ fill: "none", extra: "" }, o);
      return `<path d="${d}" fill="${p.fill}" stroke="${stroke}" stroke-width="${w || 2}" stroke-linecap="round" stroke-linejoin="round" ${p.extra}/>`;
    },
    arrow(x1, y1, x2, y2, c, w) {
      const a = Math.atan2(y2 - y1, x2 - x1);
      const L = 9;
      const p = (d) => `${n1(x2 - L * Math.cos(a + d))} ${n1(y2 - L * Math.sin(a + d))}`;
      return D.line(x1, y1, x2, y2, c, w || 2.5) + `<path d="M ${p(0.5)} L ${n1(x2)} ${n1(y2)} L ${p(-0.5)}" fill="none" stroke="${c}" stroke-width="${w || 2.5}" stroke-linecap="round" stroke-linejoin="round"/>`;
    },
    /** 手指提示：指尖在 x, y，往 (dx, dy) 移動 */
    hand(x, y, dx, dy) {
      return `<g class="show-hand" style="--dx:${dx}px;--dy:${dy}px"><g transform="translate(${n1(x)} ${n1(y)})"><circle r="15" fill="#fff" opacity=".45"/><path d="M -7 4 Q -7 -4 0 -4 Q 7 -4 7 4 L 7 27 Q 13 24 17 28 Q 23 26 27 31 Q 33 31 34 38 L 34 54 Q 33 70 18 72 L 5 72 Q -5 70 -10 60 L -20 43 Q -20 35 -12 37 L -7 42 Z" fill="#ffe3c2" stroke="#0d2230" stroke-width="3.5" stroke-linejoin="round"/><path d="M 17 29 V 41 M 27 32 V 42" stroke="#0d2230" stroke-width="2.5" stroke-linecap="round"/></g></g>`;
    },
    /** 燒杯：level 0~1 */
    beaker(x, y, w, h, level, color) {
      const lh = (h - 6) * level;
      return D.rect(x + 3, y + h - 3 - lh, w - 6, lh, color, { r: 5 }) +
        D.path(`M ${x - 5} ${y} L ${x} ${y + 6} L ${x} ${y + h - 6} Q ${x} ${y + h} ${x + 6} ${y + h} L ${x + w - 6} ${y + h} Q ${x + w} ${y + h} ${x + w} ${y + h - 6} L ${x + w} ${y + 6} L ${x + w + 5} ${y}`, "#cfe6f0", 3);
    },
    flame(x, y, t, k) {
      const s = (k || 1) * (1 + 0.08 * Math.sin((t || 0) * 9));
      return `<g transform="translate(${n1(x)} ${n1(y)}) scale(${k || 1} ${n1(s * 100) / 100})"><path d="M 0 0 C -14 -8 -10 -24 0 -38 C 10 -24 14 -8 0 0 Z" fill="#f28c38"/><path d="M 0 -2 C -7 -8 -5 -16 0 -24 C 5 -16 7 -8 0 -2 Z" fill="#ffe08a"/></g>`;
    },
    /** 酒精燈（燈芯頂端在 x, y） */
    burner(x, y, on, t) {
      return (on ? D.flame(x, y, t) : "") + D.rect(x - 5, y, 10, 10, "#d8c9a8", { r: 2 }) +
        D.path(`M ${x - 9} ${y + 10} L ${x + 9} ${y + 10} Q ${x + 30} ${y + 18} ${x + 26} ${y + 38} L ${x - 26} ${y + 38} Q ${x - 30} ${y + 18} ${x - 9} ${y + 10} Z`, "#cfe6f0", 2, { fill: "rgba(140,170,230,.45)" });
    },
    /** 溫度計：y 為頂端，h 為管長，k 為液柱比例 0~1 */
    thermo(x, y, h, k, color) {
      const c = color || "#ff6b5e";
      const len = (h - 10) * Math.max(0.03, Math.min(1, k));
      return D.rect(x - 5, y, 10, h, "#f5fbff", { r: 5, s: "#9fc0d0", sw: 1.5 }) + D.rect(x - 2, y + h - len, 4, len, c, { r: 2 }) + D.circle(x, y + h + 4, 8, c, { s: "#9fc0d0", sw: 1.5 });
    },
    /** 折線圖 */
    plot(o) {
      const p = Object.assign({ x: 60, y: 30, w: 400, h: 200, x0: 0, y0: 0 }, o);
      const X = (v) => p.x + ((v - p.x0) / (p.xmax - p.x0)) * p.w;
      const Y = (v) => p.y + p.h - ((v - p.y0) / (p.ymax - p.y0)) * p.h;
      let g = D.rect(p.x, p.y, p.w, p.h, "rgba(255,255,255,.05)", { r: 0 });
      p.xt.forEach((v) => { g += D.line(X(v), p.y, X(v), p.y + p.h, "rgba(255,255,255,.13)", 1) + D.text(X(v), p.y + p.h + 17, v, { size: 13, w: 600 }); });
      p.yt.forEach((v) => { g += D.line(p.x, Y(v), p.x + p.w, Y(v), "rgba(255,255,255,.13)", 1) + D.text(p.x - 6, Y(v) + 5, v, { size: 13, a: "end", w: 600 }); });
      g += D.path(`M ${p.x} ${p.y} L ${p.x} ${p.y + p.h} L ${p.x + p.w} ${p.y + p.h}`, "#dcebf5", 2);
      g += D.text(p.x + p.w, p.y + p.h + 35, p.xl, { size: 14, a: "end" }) + D.text(p.x - 34, p.y - 11, p.yl, { size: 14, a: "start" });
      p.series.forEach((sr) => {
        if (sr.line !== false && sr.pts.length > 1) g += D.path("M " + sr.pts.map(([a, b]) => `${n1(X(a))} ${n1(Y(b))}`).join(" L "), sr.color, 3, { extra: sr.dash ? 'stroke-dasharray="6 6"' : "" });
        if (sr.dots) sr.pts.forEach(([a, b]) => { g += D.circle(X(a), Y(b), 5.5, sr.color, { s: "#fff", sw: 1.5 }); });
      });
      return g;
    },
  };

  /* ---------- 實驗台定義 ---------- */
  function define(def) {
    SH.registerExperiment({
      id: def.id,
      code: def.code,
      title: def.title,
      subtitle: def.subtitle,
      mount(container, api) {
        const show = Boolean(def.show);
        const s = Object.assign({ step: 0, t: 0, ans: {}, checked: false, qi: 0, guessed: {}, touched: {} }, def.state ? def.state() : {});
        const sorters = def.sorters || {};
        Object.keys(sorters).forEach((k) => {
          s[`sort_${k}`] = { queue: sorters[k].items.map((_, i) => i), done: {}, msg: "", ok: true };
        });

        const root = document.createElement("div");
        root.className = "lab-grid kit-lab" + (show ? " kit-show" : "");
        root.innerHTML = show
          ? '<div><h3 class="show-ask"></h3><div class="show-top"></div><div class="bench-box"><svg class="bench-svg" viewBox="0 0 520 440" xmlns="http://www.w3.org/2000/svg"></svg><p class="show-say" role="status"></p></div><div class="data-subcard"></div></div><div class="control-panel"></div>'
          : '<div><div class="bench-box"><div class="bench-meta"></div><svg class="bench-svg" viewBox="0 0 520 300" xmlns="http://www.w3.org/2000/svg"></svg></div><div class="data-subcard"></div></div><div class="control-panel"></div>';
        container.innerHTML = "";
        container.appendChild(root);
        const metaEl = root.querySelector(".bench-meta");
        const askEl = root.querySelector(".show-ask");
        const topEl = root.querySelector(".show-top");
        const sayEl = root.querySelector(".show-say");
        const svgBox = root.querySelector(".bench-svg");
        const subEl = root.querySelector(".data-subcard");
        const panelEl = root.querySelector(".control-panel");

        const names = def.steps.map((x, i) => `${i + 1}. ${x.name}`).concat(`${def.steps.length + 1}. 核對結論`);
        const quizIdx = def.steps.length;
        const tasksOf = (st) => (st.tasks ? st.tasks(s) : []);
        const stepDone = (st) => tasksOf(st).every((x) => x[1]);
        const quizOk = () => (show || s.checked) && def.quiz.every((q, i) => s.ans[i] === q.a);
        const benchStep = () => {
          if (s.step < quizIdx) return def.steps[s.step];
          const at = show ? def.quiz[s.qi].at : undefined;
          return def.steps[at === undefined ? quizIdx - 1 : at];
        };
        const locked = (st) => Boolean(st.guess) && s.guessed[s.step] === undefined;
        let finished = false;
        let raf = 0;
        let last = 0;
        let shownStep = -1;

        function quizPanel() {
          const left = def.steps.filter((x) => !stepDone(x)).map((x) => x.name);
          const answered = def.quiz.every((_, i) => s.ans[i] !== undefined);
          const body = def.quiz.map((q, i) => `
            <div class="kit-q"><div class="kit-q-title">(${i + 1}) ${q.q}</div>
            <div class="choice-list">${q.opts.map((o, j) => {
              const on = s.ans[i] === j;
              const mark = s.checked && on ? (j === q.a ? "correct" : "wrong") : on ? "selected" : "";
              return `<button type="button" class="choice-btn ${mark}" data-act="ans" data-k="${i}" data-v="${j}" aria-pressed="${on}">${o}</button>`;
            }).join("")}</div>
            ${s.checked ? `<div class="kit-why ${s.ans[i] === q.a ? "ok" : "no"}">${s.ans[i] === q.a ? "✔ " + q.why : "再想想：" + q.hint}</div>` : ""}</div>`).join("");
          return `<div class="panel-card"><div class="panel-kicker">最後一步 · 用實驗結果回答</div><h3>核對結論</h3>${body}
            ${H.btn(answered ? "核對答案" : "每一題都選好後再核對", "check", null, { kind: "teal", disabled: !answered })}
            ${quizOk() ? (left.length
              ? H.pill(`答案全對！還差這些實驗任務就能點亮星星：${left.join("、")}（點上方步驟回去完成）`)
              : H.pill("★ 恭喜通關！" + (def.win || ""), "success")) : ""}</div>`;
        }

        function stepPanel(st) {
          const tasks = tasksOf(st);
          const ok = stepDone(st);
          const nextName = names[s.step + 1].replace(/^\d+\. /, "");
          return `<div class="panel-card"><div class="panel-kicker">${st.kicker}</div><h3>${st.title}</h3>${st.panel(s)}
            <ul class="kit-tasks">${tasks.map(([label, done]) => `<li class="${done ? "done" : ""}">${done ? "✓" : "○"} ${label}</li>`).join("")}</ul>
            ${H.btn(ok ? `下一步：${nextName} →` : "完成上面的任務就能前往下一步", "next", null, { kind: ok ? "teal" : "", disabled: !ok })}</div>`;
        }

        /* ----- 看圖動手版：先選答案 → 動手 → 對照；核對題一次一題 ----- */
        const pickBtn = (label, act, v, o) => `<button type="button" class="choice-btn ${o.mark || ""}" data-act="${act}"${o.k === undefined ? "" : ` data-k="${o.k}"`} data-v="${v}"${o.on === undefined ? "" : ` aria-pressed="${o.on}"`}>${label}</button>`;

        /** 圖的上方：還沒猜時放選項，核對題放選項和對錯說明 */
        function showTop(st) {
          if (s.step < quizIdx) {
            if (!locked(st)) return "";
            return `<div class="show-tag">先選一個答案</div><div class="show-opts">${st.guess.opts.map((o, i) => pickBtn(o, "guess", i, {})).join("")}</div>`;
          }
          const q = def.quiz[s.qi];
          const mine = s.ans[s.qi];
          const right = mine === q.a;
          const left = def.steps.filter((x) => !stepDone(x)).map((x) => x.name);
          const lastQ = s.qi === def.quiz.length - 1;
          return `<div class="show-tag">第 ${s.qi + 1} / ${def.quiz.length} 題</div>
            <div class="show-opts">${q.opts.map((o, j) => pickBtn(o, "ans", j, { k: s.qi, on: mine === j, mark: mine === j ? (right ? "correct" : "wrong") : "" })).join("")}</div>
            ${mine === undefined ? "" : `<div class="kit-why ${right ? "ok" : "no"}">${right ? "✔ " + q.why : "再想想：" + q.hint}</div>`}
            ${right && !lastQ ? H.btn("下一題 →", "nextq", null, { kind: "teal" }) : ""}
            ${quizOk() ? (left.length ? H.pill(`答案全對！還差這些步驟就能點亮星星：${left.join("、")}`) : H.pill("★ 恭喜通關！" + (def.win || ""), "success")) : ""}`;
        }

        /** 操作面板：還不能動手時只留一句話（手機上整塊收起來） */
        function showPanel(st) {
          if (s.step === quizIdx) {
            return `<div class="panel-card"><div class="show-tag">核對結論</div><ul class="show-tasks">${def.quiz.map((q, i) => `<li class="${s.ans[i] === q.a ? "done" : ""}">${s.ans[i] === q.a ? "✓" : "○"} 第 ${i + 1} 題</li>`).join("")}</ul></div>`;
          }
          const g = st.guess;
          if (locked(st)) return '<div class="panel-card"><p class="panel-desc">選好答案，這裡就會出現操作按鈕。</p></div>';
          const ok = stepDone(st);
          const mine = s.guessed[s.step];
          return `<div class="panel-card">${g ? `<div class="show-guess ${ok ? (mine === g.right ? "hit" : "miss") : ""}">你猜：<b>${g.opts[mine]}</b>${ok ? `<br>${mine === g.right ? "猜對了！" : "結果不一樣："}${g.why}` : ""}</div>` : ""}${st.panel(s)}
            <ul class="show-tasks">${tasksOf(st).map(([label, done]) => `<li class="${done ? "done" : ""}">${done ? "✓" : "○"} ${label}</li>`).join("")}</ul>
            ${ok ? H.btn(`下一步：${names[s.step + 1].replace(/^\d+\. /, "")} →`, "next", null, { kind: "teal" }) : ""}</div>`;
        }

        function drawBench() {
          const st = benchStep();
          const val = (x) => (typeof x === "function" ? x(s) : x || "");
          if (show) {
            update(askEl, s.step === quizIdx ? def.quiz[s.qi].q : val(st.ask));
            update(sayEl, `<span>${s.step < quizIdx && locked(st) ? st.guess.say || "先選上面的答案，再動手試" : val(st.say)}</span>`);
            root.classList.toggle("is-locked", s.step === quizIdx || locked(st));
          } else update(metaEl, `<span class="bench-round">${val(st.round)}</span><span class="bench-premise">${val(st.premise)}</span>`);
          // 用同一個 svg 命名空間解析，才能正確更新圖形
          const tpl = document.createElement("template");
          tpl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${st.svg(s)}${show && st.hand && s.step < quizIdx && !s.touched[s.step] ? D.hand(...st.hand(s)) : ""}</svg>`;
          morphChildren(svgBox, tpl.content.firstChild);
        }

        function render() {
          const done = def.steps.every(stepDone) && quizOk();
          if (done && !finished) {
            finished = true;
            api.markComplete();
          }
          if (shownStep !== s.step) {
            shownStep = s.step;
            svgBox.textContent = "";
            panelEl.textContent = "";
            if (show) topEl.textContent = "";
            api.setSteps(names, s.step, (idx) => go(idx));
          }
          const st = benchStep();
          drawBench();
          const sub = st.sub ? st.sub(s) : "";
          subEl.style.display = sub ? "" : "none";
          update(subEl, sub);
          update(panelEl, show ? showPanel(st) : s.step === quizIdx ? quizPanel() : stepPanel(st));
          if (show) {
            const top = showTop(st);
            topEl.style.display = top ? "" : "none";
            update(topEl, top);
          }
          schedule();
        }

        function go(idx) {
          s.step = idx;
          if (def.onStep) def.onStep(s);
          hush();
          render();
        }

        function animating() {
          const st = benchStep();
          return Boolean(st.anim && (typeof st.anim === "function" ? st.anim(s) : true));
        }
        function schedule() {
          if (!raf && root.isConnected && animating()) {
            last = 0;
            raf = global.requestAnimationFrame(frame);
          }
        }
        function frame(now) {
          raf = 0;
          if (!root.isConnected || !animating()) return;
          // 約 30 格／秒，手機也順
          if (last && now - last < 30) {
            raf = global.requestAnimationFrame(frame);
            return;
          }
          const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
          last = now;
          s.t += dt;
          const full = def.tick ? def.tick(s, dt) : false;
          raf = global.requestAnimationFrame(frame);
          if (full) render();
          else drawBench();
        }

        const builtIn = {
          next() { go(Math.min(quizIdx, s.step + 1)); },
          set(v, k) { s[k] = v !== "" && !Number.isNaN(Number(v)) ? Number(v) : v; if (def.onInput) def.onInput(s, k); },
          guess(v) { s.guessed[s.step] = Number(v); },
          nextq() { s.qi = Math.min(def.quiz.length - 1, s.qi + 1); },
          ans(v, k) { s.ans[k] = Number(v); s.checked = false; },
          check() { s.checked = true; },
          sort(v, k) { H.sortTo(s, k, sorters[k], v); },
        };
        root.addEventListener("click", (e) => {
          const el = e.target.closest("[data-act]");
          if (!el || !root.contains(el) || el.disabled) return;
          if (show && el.closest(".bench-svg") && root.classList.contains("is-locked")) return;
          const act = el.getAttribute("data-act");
          if (act !== "guess") s.touched[s.step] = true;
          const v = el.getAttribute("data-v");
          const k = el.getAttribute("data-k");
          if (builtIn[act]) builtIn[act](v, k);
          else if (def.acts && def.acts[act]) def.acts[act](s, v !== null && v !== "" && !Number.isNaN(Number(v)) ? Number(v) : v, render);
          else return;
          render();
          // 要看圖的動作：矮螢幕上把圖捲回來，不然只看得到按鈕
          if (show && (act === "guess" || act === "nextq" || act === "next" || (def.watch || []).includes(act))) container.scrollTo({ top: 0, behavior: "smooth" });
        });
        /* ----- 直接在圖上拖（滑鼠、手指共用） ----- */
        if (show) {
          let drag = null;
          const lensTouch = (e) => e.pointerType !== "mouse" && Boolean(root.closest(".lens-on")); // 手指正在移動放大鏡
          const point = (e) => {
            const m = svgBox.getScreenCTM().inverse(); // 圖等比例置中時也算得準
            return [m.a * e.clientX + m.e, m.d * e.clientY + m.f];
          };
          const handle = (e) => (root.classList.contains("is-locked") ? null : e.target.closest("[data-drag]"));
          svgBox.addEventListener("touchstart", (e) => {
            if (handle(e) && !root.closest(".lens-on")) e.preventDefault(); // 拖東西時頁面不要跟著捲
          }, { passive: false });
          svgBox.addEventListener("pointerdown", (e) => {
            const el = handle(e);
            if (!el || !e.isPrimary || lensTouch(e)) return;
            const d = (benchStep().drags || {})[el.getAttribute("data-drag")];
            if (!d) return;
            drag = { d, id: e.pointerId };
            s.touched[s.step] = true;
            svgBox.setPointerCapture(e.pointerId);
            root.classList.add("is-dragging");
            if (d.start) d.start(s, ...point(e));
            render();
          });
          svgBox.addEventListener("pointermove", (e) => {
            if (!drag || e.pointerId !== drag.id) return;
            drag.d.move(s, ...point(e));
            render();
          });
          const drop = (e) => {
            if (!drag || e.pointerId !== drag.id) return;
            const d = drag.d;
            drag = null;
            root.classList.remove("is-dragging");
            if (d.end) d.end(s);
            render();
          };
          svgBox.addEventListener("pointerup", drop);
          svgBox.addEventListener("pointercancel", drop);
        }
        root.addEventListener("input", (e) => {
          const k = e.target.getAttribute("data-bind");
          if (!k) return;
          s[k] = Number(e.target.value);
          if (def.onInput) def.onInput(s, k);
          render();
        });

        render();
        return () => {
          if (raf) global.cancelAnimationFrame(raf);
          raf = 0;
          hush();
          root.remove();
        };
      },
    });
  }

  /** 分類卡片：一次一張，答錯的會再出現 */
  H.sorter = function (s, key, cfg) {
    const st = s[`sort_${key}`];
    const total = cfg.items.length;
    const n = Object.keys(st.done).length;
    const cur = st.queue.length ? cfg.items[st.queue[0]] : null;
    return `<div class="kit-sort"><div class="kit-sort-card">${cur ? `<small>第 ${n + 1} / ${total} 張</small>${cur.name}${cur.note ? `<small class="kit-note">${cur.note}</small>` : ""}` : `<small>${total} / ${total}</small>全部分類完成！`}</div>
      <div class="tool-btn-grid">${cfg.groups.map(([g, label]) => H.btn(label, "sort", g, { k: key, disabled: !cur })).join("")}</div>
      ${st.msg ? H.pill(st.msg, st.ok ? "success" : "warn") : ""}</div>`;
  };
  /** 把目前這張卡放進 g 這一類 */
  H.sortTo = function (s, key, cfg, g) {
    const st = s[`sort_${key}`];
    if (!st.queue.length) return;
    const i = st.queue.shift();
    const it = cfg.items[i];
    const label = cfg.groups.find((x) => x[0] === it.g)[1];
    st.ok = it.g === g;
    st.last = it;
    if (st.ok) {
      st.done[i] = true;
      st.msg = `✔ ${it.name}：${label}。${it.why || ""}`;
    } else {
      st.queue.push(i);
      st.msg = `${it.name} 不是這一類。${it.why || "再想一次"}（這張卡稍後會再出現）`;
    }
  };
  H.sorted = (s, key) => s[`sort_${key}`].queue.length === 0;

  SH.G8Lab = { define, H, D, tone, hush };
})(window);
