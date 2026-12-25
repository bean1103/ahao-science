// 介面：內容面板、文字清單、搜尋、測驗、學習單、動手玩、背包、居民對話與交易、證書、設定
import { state, save, on, emit, $, $$, esc, shuffle, toast, prefersReduced, passOf, quizNOf, setQuizN, islandSteps, islandDone, mark,
  bagCount, addItem, takeItem, giveCard, resetProgress } from './store.js';
import { DEMOS, runDemo } from './demos.js';
import { initRPG, levelOf, AVATARS, REWARD, grant, quizStart, answerRight, flushQuiz, badges, checkBadges, makeCode, readCode, scoreText } from './rpg.js';

const BG = { '晨光': '#e6e4f7', '暮光': '#43356b', '星夜': '#10142f' };
const AUTO_THEME = { day: '晨光', dusk: '暮光', night: '星夜' };
let C, A;
const byId = {};
let panelId = null, lastTod = 'day', curTheme = null, demoCleanup = null;

export function initUI(content, api) {
  C = content; A = api;
  C.islands.forEach(i => setQuizN(i.id, i.quiz.length));
  initRPG(C);
  C.islands.forEach(i => byId[i.id] = i);
  byId.center = C.center;
  $('#site-title').textContent = C.site.title;
  $('#site-tag').textContent = C.site.tagline;

  $('#panel-x').addEventListener('click', () => { closePanel(); A.home(); });
  $('#b-home').addEventListener('click', () => { closeAll(); A.home(); });
  $('#b-list').addEventListener('click', openList);
  $('#skip-link').addEventListener('click', e => { e.preventDefault(); openList(); });
  $('#list-x').addEventListener('click', closeList);
  $('#b-search').addEventListener('click', openSearch);
  $('#b-bag').addEventListener('click', openBag);
  $('#b-tour').addEventListener('click', () => { closeAll(); A.startTour(); });
  $('#b-walk').addEventListener('click', () => { closeAll(); A.toggleWalk(); });
  $('#modal-x').addEventListener('click', closeModal);
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  $('#b-set').addEventListener('click', () => toggleSettings());
  $('#b-hero').addEventListener('click', () => { closeAll(); openHero(); });

  $('#settings').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.theme) { state.theme = b.dataset.theme; save(); applyTheme(); }
    else if (b.dataset.time) { state.timeMode = b.dataset.time; save(); A.setTimeMode(); markSettings(); }
    else if (b.id === 's-motion') { state.reduced = !state.reduced; save(); applyMotion(); }
    else if (b.id === 's-reset') {
      openModal(`<h2 id="modal-title">清除進度？</h2><p>會清掉看過的島、學習單、測驗成績、背包和知識卡。</p>
        <div class="row-btns"><button class="btn accent" id="rs-yes">確定清除</button><button class="btn" id="rs-no">取消</button></div>`);
      $('#rs-yes').onclick = () => { resetProgress(); closeModal(); toast('進度已清除'); };
      $('#rs-no').onclick = closeModal;
    }
  });

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act]'); if (!t) return;
    const act = t.dataset.act, id = t.dataset.island;
    if (act === 'open') { closeList(); closeModal(); A.focus(id); }
    else if (act === 'quiz') openQuiz(id || 'center');
    else if (act === 'ws') openWorksheet(id);
    else if (act === 'demo') openDemo(id);
    else if (act === 'video') { const box = t.parentElement; box.innerHTML = `<div class="video-box"><iframe src="https://www.youtube-nocookie.com/embed/${esc(t.dataset.v)}?autoplay=1&rel=0" title="${esc(t.dataset.t)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`; }
    else if (act === 'trade') doTrade(t.dataset.res);
    else if (act === 'swap') doSwap(t.dataset.res);
    else if (act === 'cert') openCert();
    else if (act === 'bag') openBag();
    else if (act === 'hero') { closeModal(); openHero(); }
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('#bubble').hidden) { hideBubble(); return; }
    if (!$('#modal').hidden) { closeModal(); return; }
    if (!$('#settings').hidden) { toggleSettings(false); return; }
    if (!$('#list-view').hidden) { closeList(); return; }
    if (!$('#panel').hidden) { closePanel(); A.home(); return; }
    if (A.escape) A.escape();
  });
  document.addEventListener('pointerdown', e => {
    if (!$('#settings').hidden && !e.target.closest('#settings') && !e.target.closest('#b-set')) toggleSettings(false);
  });

  on('progress', () => { checkBadges(); renderHud(); if (panelId) renderPanel(); if (!$('#list-view').hidden) renderList(); if (A.refreshLabels) A.refreshLabels(); });
  markSettings(); applyMotion(); applyTheme(); renderHud();
  setTimeout(checkBadges, 1500);
  // 工具列換行時（平板），讓面板、提示跟著往下
  const bar = $('#bar'), fitBar = () => document.documentElement.style.setProperty('--bar-h', bar.offsetHeight + 'px');
  fitBar(); addEventListener('resize', fitBar); if (window.ResizeObserver) new ResizeObserver(fitBar).observe(bar);
}

export function closeAll() { hideBubble(); closeModal(); closeList(); closePanel(); toggleSettings(false); }

/* ---------- 頂端狀態 ---------- */
export function renderHud() {
  const n = C.islands.filter(i => state.visited[i.id]).length;
  $('#hud-progress').textContent = `🏝 ${n}/${C.islands.length}`;
  $('#hud-bag').textContent = `🎒 ${bagCount()}`;
  const L = levelOf(state.exp);
  $('#b-hero').innerHTML = `${AVATARS[state.hero.av] || '🧭'}<span>Lv${L.lv}</span>`;
  $('#b-hero').title = `冒險者：${state.hero.name || '還沒取名'}・Lv${L.lv} ${L.title}・${state.exp} EXP`;
}
export function labelInfo(id) {
  if (id === 'center') {
    const d = C.islands.filter(i => islandDone(i.id)).length;
    return { title: C.center.name + '・總複習', short: C.center.name, sub: `島章 ${d}/${C.islands.length}`, done: d === C.islands.length };
  }
  const i = byId[id], s = islandSteps(id), n = Object.values(s).filter(Boolean).length;
  return { title: i.name, short: i.short, sub: n === 4 ? '✔ 全部完成' : n ? `完成 ${n}/4 項` : '點我進島', done: n === 4, color: i.color };
}

/* ---------- 底色與天色 ---------- */
export function tick(hour, tod) {
  lastTod = tod;
  const hh = String(Math.floor(hour)).padStart(2, '0'), mm = String(Math.floor((hour % 1) * 60)).padStart(2, '0');
  $('#hud-clock').textContent = `${tod === 'day' ? '☀️ 白天' : tod === 'dusk' ? '🌇 黃昏' : '🌙 夜晚'} ${hh}:${mm}`;
  if (state.theme === 'auto' && effective() !== curTheme) applyTheme();
}
function effective() { return state.theme === 'auto' ? AUTO_THEME[lastTod] : state.theme; }
export function applyTheme() {
  const name = effective(); curTheme = name;
  const bg = BG[name] || BG['晨光'];
  const r = document.documentElement;
  r.style.setProperty('--bg', bg);
  const n = parseInt(bg.slice(1), 16), lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  r.dataset.mode = lum > 0.5 ? 'light' : 'dark';
  if (A && A.setBackground) A.setBackground(bg);
  markSettings();
}
function markSettings() {
  $$('#settings [data-theme]').forEach(b => b.classList.toggle('on', b.dataset.theme === state.theme));
  $$('#settings [data-time]').forEach(b => b.classList.toggle('on', b.dataset.time === state.timeMode));
  $('#s-motion').setAttribute('aria-pressed', String(state.reduced));
}
function applyMotion() {
  document.documentElement.dataset.motion = prefersReduced() ? 'off' : 'on';
  if (A && A.setReduced) A.setReduced(prefersReduced());
  markSettings();
}
function toggleSettings(force) {
  const s = $('#settings'), show = force === undefined ? s.hidden : force;
  s.hidden = !show; $('#b-set').setAttribute('aria-expanded', String(show));
}

/* ---------- 內容面板 ---------- */
export function openPanel(id) {
  panelId = id;
  if (id !== 'center') { mark('visited', id); grant('visit:' + id, REWARD.visit, `第一次登上「${byId[id].short}」`); }
  renderPanel();
  $('#panel').hidden = false; $('#panel').scrollTop = 0;
  document.body.classList.add('panel-open');
}
export function closePanel() { panelId = null; $('#panel').hidden = true; document.body.classList.remove('panel-open'); }
export function currentPanel() { return panelId; }

function actButtons(i) {
  const s = islandSteps(i.id), best = state.quiz[i.id];
  return `<div class="acts">
    <button class="btn ${s.ws ? 'done' : ''}" data-act="ws" data-island="${i.id}">📝 學習單<small>${s.ws ? '✔ 已完成' : '3 題'}</small></button>
    <button class="btn ${s.demo ? 'done' : ''}" data-act="demo" data-island="${i.id}">🧪 動手玩<small>${s.demo ? '✔ 玩過了' : esc(DEMOS[i.demo].title)}</small></button>
    <button class="btn ${s.quiz ? 'done' : ''}" data-act="quiz" data-island="${i.id}">✅ 隨堂測驗<small>${best != null ? `最佳 ${Math.min(best, quizNOf(i.id))}/${quizNOf(i.id)}` : `抽 ${quizNOf(i.id)} 題（題庫 ${i.quiz.length} 題）`}</small></button></div>`;
}
function videoHtml(i) {
  if (!i.videos || !i.videos.length) return '';
  return `<div class="sec"><h3>🎬 講解影片</h3>${i.videos.map(v => `<div class="vid-item"><button class="video-btn" data-act="video" data-v="${esc(v.id)}" data-t="${esc(v.title)}"
    style="background-image:linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.35)),url(https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg)">▶ ${esc(v.title)}</button></div>`).join('')}</div>`;
}
function residentsHtml(list, islandId) {
  return list.map(r => residentCard(r, islandId)).join('');
}
function residentCard(r, islandId) {
  const item = C.items.find(x => x.id === r.wants), card = C.cards[r.gives], have = state.cards[r.gives];
  return `<div class="kcard"><b>🧑 ${esc(r.name)}</b>${esc(r.say[0])}
    <div class="small">想要：${item.icon} ${esc(item.name)} → 送你知識卡「${esc(card.t)}」</div>
    <button class="btn" style="margin-top:6px" data-act="trade" data-res="${r.id}" ${have ? 'disabled' : ''}>${have ? '已換到 ✔' : `用 ${item.icon} 交換`}</button>
    ${r.swap ? `<button class="btn" style="margin-top:6px" data-act="swap" data-res="${r.id}">${swapLabel(r)}</button>` : ''}</div>`;
}
function swapLabel(r) {
  const g = C.items.find(x => x.id === r.swap.give), o = C.items.find(x => x.id === r.swap.get);
  return `${r.swap.n} 個 ${g.icon} 換 1 個 ${o.icon}`;
}

function renderPanel() {
  const body = $('#panel-body');
  if (panelId === 'center') {
    const c = C.center;
    body.style.setProperty('--c', 'var(--accent)');
    const allDone = C.islands.every(i => islandDone(i.id));
    body.innerHTML = `
      <h2>${esc(c.name)}</h2><span class="tag" style="--c:var(--accent)">${esc(c.role)}・地標：${esc(c.landmark)}</span>
      <p>${esc(c.intro)}</p>
      <div class="sec"><h3>📊 三課學習進度</h3>
        <div class="badges">${C.islands.map(i => `<span class="badge ${islandDone(i.id) ? 'on' : ''}" style="--c:${i.color}" title="${esc(i.name)}">${islandDone(i.id) ? '🏅' : '🔒'} ${esc(i.short)}</span>`).join('')}</div>
        <table class="prog"><thead><tr><th>課</th><th>內容</th><th>學習單</th><th>動手玩</th><th>測驗</th></tr></thead><tbody>
        ${C.islands.map(i => { const s = islandSteps(i.id); return `<tr><td><button class="btn" data-act="open" data-island="${i.id}">${esc(i.short)}</button></td>
          <td>${s.read ? '✔' : '—'}</td><td>${s.ws ? '✔' : '—'}</td><td>${s.demo ? '✔' : '—'}</td><td>${state.quiz[i.id] != null ? (s.quiz ? '✔ ' : '') + Math.min(state.quiz[i.id], quizNOf(i.id)) + '/' + quizNOf(i.id) : '—'}</td></tr>`; }).join('')}
        </tbody></table><p class="small">測驗答對八成以上算通過。四項都完成，就拿到那座島的島章 🏅，鐘塔那一面也會亮起來。</p></div>
      <div class="sec"><h3>🔁 跨課總複習測驗</h3><p>從三課題庫輪流抽 12 題（含歷屆會考題）。集滿 ${C.islands.length} 枚島章、跨課測驗答對 10 題以上，就能領通關證書。${state.quiz.center != null ? `<br>目前最佳：${state.quiz.center}/12` : ''}</p>
        <button class="btn primary" data-act="quiz" data-island="center">開始跨課測驗</button>
        ${certReady() ? '<button class="btn accent" data-act="cert">🏅 領通關證書</button>' : ''}
        <button class="btn" data-act="hero">🧭 冒險者與接關碼</button></div>
      ${videoHtml(c)}
      <div class="sec"><h3>🗺 ${esc(C.site.chapter)}重點地圖</h3><ul>${c.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
        ${allDone ? '<p>🎉 三座島都完成了！鐘塔全亮。</p>' : ''}</div>
      <div class="sec"><h3>🧑 島上居民 <span class="mark">示意角色</span></h3>${residentsHtml(c.residents, 'center')}${residentCard(c.courier, 'center')}
        <button class="btn" data-act="bag">🎒 看背包與知識卡</button></div>
      <p class="small">內容來源：${esc(C.site.source)}。</p>`;
    return;
  }
  const i = byId[panelId]; if (!i) return;
  body.style.setProperty('--c', i.color);
  body.innerHTML = `
    <h2>${esc(i.name)}</h2><span class="tag" style="--c:${i.color}">地標：${esc(i.landmark)}</span>
    <p>${esc(i.intro)}</p>
    ${actButtons(i)}
    <div class="sec"><h3>📌 內容重點 <span class="mark">示意</span></h3><ul>${i.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
    <div class="sec"><h3>🎯 ${esc(C.extraLabel || '學習目標')} <span class="mark">示意</span></h3><ul class="goal">${i.goals.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
    ${videoHtml(i)}
    <div class="sec"><h3>🧑 島上居民 <span class="mark">示意角色</span></h3><p class="small">在 3D 島上點居民可以聊天；把撿到的東西交給他們，換知識卡。</p>${residentsHtml(i.residents, i.id)}</div>
    <div class="row-btns"><button class="btn" data-act="open" data-island="center">🏛 去總複習島</button></div>
    <p class="small">測驗題取自阿豪自然網站九上題庫（歷屆會考題，★ 表示會考通過率的難度）。內容重點、學習目標、學習單為示意，請老師確認。</p>`;
}

/* ---------- 文字清單 ---------- */
export function openList() { renderList(); if (A.setPaused) A.setPaused(true); $('#list-view').hidden = false; $('#list-view').scrollTop = 0; $('#list-x').focus(); }
export function closeList() { if (!$('#list-view').hidden && A.setPaused) A.setPaused(false); $('#list-view').hidden = true; }
function renderList() {
  const c = C.center;
  $('#list-body').innerHTML = `<p class="small">不用 3D 也能讀完全部內容、做學習單、動手玩和測驗。</p>
    <article class="list-item" style="--c:var(--accent)"><h3>🏛 ${esc(c.name)}（${esc(c.role)}）</h3><p>${esc(c.intro)}</p>
      <ul>${c.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
      <button class="btn primary" data-act="quiz" data-island="center">🔁 跨課總複習測驗</button>
      ${certReady() ? '<button class="btn accent" data-act="cert">🏅 領通關證書</button>' : ''}
      <button class="btn" data-act="hero">🧭 冒險者與接關碼</button>
      <button class="btn" data-act="bag">🎒 背包與知識卡</button></article>` +
    C.islands.map(i => `<article class="list-item" style="--c:${i.color}">
      <h3>${esc(i.name)}</h3><p>${esc(i.intro)}</p>
      <div class="sec"><h3>📌 內容重點 <span class="mark">示意</span></h3><ul>${i.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
      <div class="sec"><h3>🎯 學習目標 <span class="mark">示意</span></h3><ul class="goal">${i.goals.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
      ${(i.videos || []).map(v => `<p>🎬 講解影片：<a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">${esc(v.title)} ↗</a></p>`).join('')}
      ${actButtons(i)}
      <button class="btn" data-act="open" data-island="${i.id}">🏝 到 3D 島上看看</button></article>`).join('');
}

/* ---------- 彈窗 ---------- */
let modalFrom = null;
export function openModal(html) {
  if ($('#modal').hidden) modalFrom = document.activeElement;
  if (demoCleanup) { demoCleanup(); demoCleanup = null; }
  $('#modal-body').innerHTML = html;
  $('#modal').hidden = false;
  $('#modal-x').focus();
}
export function closeModal() {
  if (demoCleanup) { demoCleanup(); demoCleanup = null; }
  if (!$('#modal').hidden) {
    $('#modal').hidden = true; $('#modal-body').innerHTML = '';
    if (modalFrom && modalFrom.focus && document.contains(modalFrom)) { try { modalFrom.focus(); } catch (e) { /* 忽略 */ } }
  }
}

/* ---------- 隨堂測驗／跨課測驗 ---------- */
function openQuiz(id) {
  let qs, title;
  if (id === 'center') {
    const units = Object.keys(C.centerPool), pools = units.map(u => shuffle(C.centerPool[u]));
    qs = []; for (let k = 0; qs.length < 12; k++) { const u = k % units.length; const q = pools[u].pop(); if (q) qs.push({ ...q, u: units[u] }); }
    title = '跨課總複習測驗';
  } else { qs = shuffle(byId[id].quiz).slice(0, 10).map(q => ({ ...q, u: byId[id].short })); title = byId[id].name + '・隨堂測驗'; }
  // 有圖或解析提到 (A)(B) 的題目，選項保持原順序
  qs = qs.map(q => ({ ...q, order: q.img || /[(（][A-D][)）]/.test(q.e) ? q.o.map((_, k) => k) : shuffle(q.o.map((_, k) => k)) }));
  let idx = 0, score = 0, fresh = 0;
  quizStart();
  const wrong = [];
  function show() {
    if (idx >= qs.length) {
      mark('quiz', id, score);
      flushQuiz(fresh);
      if (id === 'center' && score >= 10) grant('center', REWARD.center, '跨課總複習通過 🎉');
      const pass = id === 'center' ? score >= 10 : score >= passOf(id);
      $('#modal-body').innerHTML = `<h2 id="modal-title">測驗完成！</h2><p style="font-size:22px;font-weight:800">${score} / ${qs.length} 題答對 ${pass ? '🎉' : ''}</p>
        <p>${pass ? (id === 'center' ? (certReady() ? '太厲害了，可以領通關證書！' : `太厲害了！再集滿島章（目前 ${badges().length}/${C.islands.length}）就能領證書。`) : '通過！這座島的測驗完成了。') : `再加油！${id === 'center' ? '答對 10 題' : `答對 ${passOf(id)} 題`}以上就通過。`}</p>
        ${wrong.length ? `<div class="sec"><h3>答錯的題目</h3><ul>${wrong.map(w => `<li>${esc(w.q)}<br><b>答案：${esc(w.o[w.a])}</b>　<span class="small">${esc(w.e)}</span></li>`).join('')}</ul></div>` : ''}
        <div class="row-btns"><button class="btn primary" id="qz-again">再測一次</button>${id === 'center' && certReady() ? '<button class="btn accent" data-act="cert">🏅 領證書</button>' : ''}<button class="btn" id="qz-close">關閉</button></div>`;
      $('#qz-again').onclick = () => openQuiz(id); $('#qz-close').onclick = closeModal; return;
    }
    const q = qs[idx];
    $('#modal-body').innerHTML = `<h2 id="modal-title">✅ ${esc(title)}</h2><p class="small">第 ${idx + 1}/${qs.length} 題・${esc(q.u)}・目前答對 ${score} 題</p>
      <p class="qsrc">${q.s ? `<span class="src">${esc(q.s)}</span>` : ''}${q.lv ? `<span class="lv" title="依全國通過率">${'★'.repeat(q.lv)}${'☆'.repeat(3 - q.lv)}</span>` : ''}${state.right[q.id] ? '<span class="src">答對過</span>' : ''}</p>
      <p style="font-size:18px;font-weight:700;white-space:pre-line">${esc(q.q)}</p>
      ${q.img ? `<a class="qimg" href="${esc(q.img)}" target="_blank" rel="noopener" title="點圖放大"><img src="${esc(q.img)}" alt="題目附圖" loading="lazy"></a>` : ''}
      <div class="opts">${q.order.map((o, k) => `<button class="btn" data-o="${o}">${'ABCD'[k]}. ${esc(q.o[o])}</button>`).join('')}</div>
      <div class="fb" aria-live="polite"></div><button class="btn primary" id="qz-next" hidden>${idx + 1 === qs.length ? '看結果' : '下一題'}</button>`;
    $$('#modal-body .opts .btn').forEach(b => b.addEventListener('click', () => {
      const ok = Number(b.dataset.o) === q.a;
      $$('#modal-body .opts .btn').forEach(x => { x.disabled = true; if (Number(x.dataset.o) === q.a) x.classList.add('right'); });
      if (!ok) { b.classList.add('wrong'); wrong.push(q); } else { score++; if (answerRight(q.id)) fresh++; }
      $('#modal-body .fb').textContent = (ok ? '✔ 答對了！' : '✘ 答錯了。') + q.e;
      const nx = $('#qz-next'); nx.hidden = false; nx.focus();
      nx.onclick = () => { idx++; show(); };
    }));
    const first = $('#modal-body .opts .btn'); if (first) first.focus();
  }
  openModal(''); show();
}

/* ---------- 學習單 ---------- */
function openWorksheet(id) {
  const i = byId[id], saved = (state.ws[id] && state.ws[id].answers) || [];
  openModal(`<h2 id="modal-title">📝 ${esc(i.name)}・學習單 <span class="mark">示意</span></h2>
    <p class="small no-print">寫完按「交出學習單」會存在這台裝置的瀏覽器裡，也可以列印。</p>
    <p class="print-only small">姓名：＿＿＿＿＿＿　座號：＿＿＿</p>
    ${i.worksheet.map((w, k) => `<div class="ws-q"><label for="ws-${k}">${k + 1}. ${esc(w.q)}</label>
      <textarea id="ws-${k}" data-k="${k}">${esc(saved[k] || '')}</textarea>
      <div class="ws-ans" hidden>參考答案：${esc(w.a)}</div></div>`).join('')}
    <div class="row-btns no-print"><button class="btn primary" id="ws-submit">交出學習單</button><button class="btn" id="ws-ans">看參考答案</button><button class="btn" id="ws-print">🖨 列印</button></div>`);
  const answers = () => $$('#modal-body textarea').map(t => t.value.trim());
  $$('#modal-body textarea').forEach(t => t.addEventListener('input', () => { state.ws[id] = Object.assign({}, state.ws[id], { answers: answers() }); save(); }));
  $('#ws-submit').onclick = () => {
    const a = answers();
    if (a.some(x => !x)) { toast('還有題目沒寫喔'); return; }
    state.ws[id] = { answers: a, done: true }; save(); emit('progress');
    grant('ws:' + id, REWARD.ws, '交出學習單');
    $$('#modal-body .ws-ans').forEach(x => x.hidden = false);
    toast('學習單已交出 ✔ 對照參考答案看看');
  };
  $('#ws-ans').onclick = () => {
    if (!(state.ws[id] && state.ws[id].done)) { toast('先寫完並交出，再看參考答案'); return; }
    $$('#modal-body .ws-ans').forEach(x => x.hidden = !x.hidden);
  };
  $('#ws-print').onclick = () => window.print();
}

/* ---------- 動手玩 ---------- */
function openDemo(id) {
  const i = byId[id], d = DEMOS[i.demo];
  openModal(`<h2 id="modal-title">🧪 ${esc(i.name)}・${esc(d.title)}</h2><div id="demo-host"></div>`);
  demoCleanup = runDemo(i.demo, $('#demo-host'), () => { if (!state.demo[id]) { mark('demo', id); toast('動手玩完成 ✔'); } grant('demo:' + id, REWARD.demo, `完成動手玩「${d.title}」`); });
}

/* ---------- 搜尋 ---------- */
function corpus() {
  const out = [];
  const add = (id, where, t) => out.push({ id, where, t });
  add('center', '總複習島', C.center.intro); C.center.points.forEach(p => add('center', '總複習島・重點', p));
  C.islands.forEach(i => {
    add(i.id, i.name, i.name + '　' + i.intro + '　地標：' + i.landmark);
    i.points.forEach(p => add(i.id, i.name + '・內容重點', p));
    i.goals.forEach(p => add(i.id, i.name + '・學習目標', p));
    i.worksheet.forEach(w => add(i.id, i.name + '・學習單', w.q));
    i.quiz.forEach(q => add(i.id, i.name + '・測驗', q.q + ' 答案：' + q.o[q.a]));
    i.residents.forEach(r => r.say.forEach(s => add(i.id, i.name + '・' + r.name, s)));
  });
  return out;
}
function openSearch() {
  closeAll();
  openModal(`<h2 id="modal-title">🔍 搜尋</h2>
    <input class="search-in" id="sq" type="search" placeholder="輸入關鍵字，例如：光年、夏至、上弦月" aria-label="搜尋關鍵字" autocomplete="off">
    <div class="scen" style="margin-top:8px">${['光年', '類木行星', '恆星', '夏至', '竿影', '上弦月', '月食', '大潮'].map(k => `<button class="chip" data-k="${k}">${k}</button>`).join('')}</div>
    <div id="sres" aria-live="polite"></div>`);
  const all = corpus();
  const run = q => {
    q = q.trim();
    if (!q) { $('#sres').innerHTML = ''; return; }
    const words = q.split(/\s+/).filter(Boolean);
    const hits = all.filter(x => words.every(w => x.t.includes(w) || x.where.includes(w))).slice(0, 30);
    const hl = s => { let h = esc(s); words.forEach(w => { h = h.split(esc(w)).join(`<mark>${esc(w)}</mark>`); }); return h; };
    $('#sres').innerHTML = hits.length ? `<p class="small">找到 ${hits.length} 筆${hits.length === 30 ? '（只列前 30 筆）' : ''}</p>` +
      hits.map(h => `<button class="sr" data-act="open" data-island="${h.id}"><b>${esc(h.where)}</b>${hl(h.t)}</button>`).join('')
      : '<p>找不到，換個關鍵字試試，例如「行星」「直射」「潮汐」。</p>';
  };
  $('#sq').addEventListener('input', e => run(e.target.value));
  $$('#modal-body [data-k]').forEach(b => b.addEventListener('click', () => { $('#sq').value = b.dataset.k; run(b.dataset.k); }));
  $('#sq').focus();
}

/* ---------- 背包與知識卡 ---------- */
function openBag() {
  closeAll();
  const items = C.items.filter(x => state.bag[x.id]);
  const total = Object.keys(C.cards).length, have = Object.keys(state.cards).filter(k => C.cards[k]).length;
  openModal(`<h2 id="modal-title">🎒 背包與知識卡</h2>
    <div class="sec"><h3>撿到的東西</h3>${items.length ? `<div class="bag-items">${items.map(x => `<span>${x.icon} ${esc(x.name)} × ${state.bag[x.id]}</span>`).join('')}</div>` : `<p>背包是空的。島上地面有發亮的小東西（${C.items.map(x => x.icon).join(' ')}），點一下就能撿起來，過一陣子還會再長出來。</p>`}</div>
    <div class="sec"><h3>知識卡 ${have}/${total}</h3><p class="small">把東西交給居民就能換到知識卡（每位居民想要的東西不一樣，點居民或看各島面板）。</p>
      <div class="cardgrid">${Object.entries(C.cards).map(([k, c]) => state.cards[k] ? `<div class="kcard"><b>🃏 ${esc(c.t)}</b>${esc(c.x)}</div>` : `<div class="kcard lock"><b>🔒 ${esc(c.t)}</b><span class="small">還沒換到</span></div>`).join('')}</div></div>`);
}
function findRes(id) {
  for (const r of C.center.residents) if (r.id === id) return r;
  if (C.center.courier.id === id) return C.center.courier;
  for (const i of C.islands) for (const r of i.residents) if (r.id === id) return r;
  return null;
}
function doTrade(resId) {
  const r = findRes(resId); if (!r) return;
  const item = C.items.find(x => x.id === r.wants), card = C.cards[r.gives];
  if (state.cards[r.gives]) { toast('這張知識卡已經換過了'); return; }
  if (!takeItem(r.wants)) { toast(`背包裡沒有 ${item.icon} ${item.name}，去島上找找看`); return; }
  giveCard(r.gives);
  toast(`交換成功！得到知識卡「${card.t}」🃏`);
  setTimeout(() => grant('card:' + r.gives, REWARD.card, `知識卡「${card.t}」`), 1800);
  if (!$('#bubble').hidden) showBubbleFor(r, lastBubble.x, lastBubble.y, `謝謝你的${item.name}！這張「${card.t}」送你：${card.x}`);
}
function doSwap(resId) {
  const r = findRes(resId); if (!r || !r.swap) return;
  const g = C.items.find(x => x.id === r.swap.give), o = C.items.find(x => x.id === r.swap.get);
  if ((state.bag[g.id] || 0) < r.swap.n) { toast(`需要 ${r.swap.n} 個 ${g.icon}，你有 ${state.bag[g.id] || 0} 個`); return; }
  takeItem(g.id, r.swap.n); addItem(o.id, 1);
  toast(`換到 1 個 ${o.icon} ${o.name}！`);
}

/* ---------- 居民對話泡泡 ---------- */
let lastBubble = { x: 0, y: 0 }, talkCount = {};
export function showBubble(resId, x, y) { const r = findRes(resId); if (r) showBubbleFor(r, x, y); }
function showBubbleFor(r, x, y, override) {
  const b = $('#bubble');
  const n = talkCount[r.id] = (talkCount[r.id] || 0) + (override ? 0 : 1);
  const line = override || r.say[(n - 1) % r.say.length];
  if (!override) grant('talk:' + r.id, REWARD.talk, `認識了${r.name}`);
  const item = C.items.find(i => i.id === r.wants), have = state.cards[r.gives];
  b.innerHTML = `<button class="x" aria-label="關閉對話">✕</button><b>👋 ${esc(r.name)}</b><p style="margin:2px 0 4px">${esc(line)}</p>
    <div class="bb"><button class="btn" data-act="trade" data-res="${r.id}" ${have ? 'disabled' : ''}>${have ? '已換到知識卡 ✔' : `給 ${item.icon} ${esc(item.name)} 換知識卡`}</button>
    ${r.swap ? `<button class="btn" data-act="swap" data-res="${r.id}">${swapLabel(r)}</button>` : ''}</div>`;
  b.hidden = false;
  lastBubble = { x, y };
  placeBubble(x, y);
  b.querySelector('.x').addEventListener('click', hideBubble);
}
export function placeBubble(x, y) {
  const b = $('#bubble'); if (b.hidden) return;
  lastBubble = { x, y };
  const w = b.offsetWidth || 300, h = b.offsetHeight || 140;
  b.style.left = Math.max(w / 2 + 6, Math.min(innerWidth - w / 2 - 6, x)) + 'px';
  b.style.top = Math.max(h + 8, Math.min(innerHeight - 10, y)) + 'px';
}
export function hideBubble() { if ($('#bubble').hidden) return; $('#bubble').hidden = true; A.endTalk && A.endTalk(); }

/* ---------- 撿東西 ---------- */
export function pickedItem(itemId) {
  const it = C.items.find(x => x.id === itemId);
  addItem(itemId);
  toast(`撿到 ${it.icon} ${it.name}！（背包 ${bagCount()} 樣）`);
}

/* ---------- 通關證書 ---------- */
function openCert() {
  if (!certReady()) { toast(`集滿 ${C.islands.length} 枚島章（目前 ${badges().length}/${C.islands.length}），跨課測驗答對 10 題以上才能領證書`); return; }
  if (!state.cert && state.hero.name) { state.cert = state.hero.name; save(); }
  const L = levelOf(state.exp);
  const d = new Date(), ds = `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
  openModal(`<h2 id="modal-title" class="no-print">🏅 通關證書</h2>
    <p class="no-print"><label>寫上你的名字：<input class="cert-name" id="cn" value="${esc(state.cert)}" maxlength="20"></label></p>
    <div class="cert"><h2>🪐 ${esc(C.site.chapter)}通關證書</h2><p>恭喜</p><div class="nm" id="cnm">${esc(state.cert) || '＿＿＿＿＿＿'}</div>
      <p>集滿 ${C.islands.length} 枚島章，完成「${esc(C.site.short)}：${esc(C.site.tagline.replace(/^.*?　/, ''))}」跨課總複習測驗<br>成績 ${state.quiz.center} / 12　冒險等級 Lv${L.lv} ${esc(L.title)}</p><p class="small" style="color:#6a5a3a">阿豪自然　${ds}</p></div>
    <div class="row-btns no-print"><button class="btn primary" id="c-print">🖨 列印／存成 PDF</button></div>`);
  $('#cn').addEventListener('input', e => { state.cert = e.target.value.trim(); save(); $('#cnm').textContent = state.cert || '＿＿＿＿＿＿'; });
  $('#c-print').onclick = () => window.print();
}

function certReady() { return badges().length === C.islands.length && (state.quiz.center || 0) >= 10; }

/* ---------- 冒險者與接關碼 ---------- */
function openHero() {
  const L = levelOf(state.exp), pct = L.next ? Math.round((state.exp - L.floor) / (L.next - L.floor) * 100) : 100;
  const got = badges();
  openModal(`<h2 id="modal-title">🧭 冒險者</h2>
    <div class="hero-row"><span class="hero-av">${AVATARS[state.hero.av]}</span>
      <div><label>名字：<input class="cert-name" id="h-name" maxlength="12" value="${esc(state.hero.name)}" placeholder="寫上你的名字"></label>
      <div class="small">名字只存在這台裝置，不會放進接關碼。</div></div></div>
    <div class="scen" id="h-av" role="group" aria-label="選頭像">${AVATARS.map((a, k) => `<button class="chip ${k === state.hero.av ? 'on' : ''}" data-av="${k}" aria-label="頭像 ${a}">${a}</button>`).join('')}</div>
    <div class="sec"><h3>⭐ Lv${L.lv} ${esc(L.title)}</h3>
      <div class="xpbar"><i style="width:${pct}%"></i></div>
      <p class="small">${state.exp} EXP${L.next ? `，再 ${L.next - state.exp} EXP 升到 Lv${L.lv + 1}` : '，已經是最高等級！'}。
      經驗值：第一次登島 +${REWARD.visit}、學習單 +${REWARD.ws}、動手玩 +${REWARD.demo}、島章 +${REWARD.badge}、新答對 1 題 +${REWARD.question}、跟居民聊天 +${REWARD.talk}、知識卡 +${REWARD.card}、跨課總複習通過 +${REWARD.center}。</p></div>
    <div class="sec"><h3>🏅 島章 ${got.length}/${C.islands.length}</h3>
      <div class="badges">${C.islands.map(i => `<button class="badge ${got.includes(i.id) ? 'on' : ''}" style="--c:${i.color}" data-act="open" data-island="${i.id}">${got.includes(i.id) ? '🏅' : '🔒'} ${esc(i.short)}</button>`).join('')}</div>
      <p class="small">一座島的內容、學習單、動手玩、測驗（10 題對 8 題）都完成，就拿到島章。</p></div>
    <div class="sec"><h3>🔑 接關碼</h3>
      <p class="small">換電腦、換平板或清掉瀏覽器資料時，輸入接關碼就能接著玩（會記住看過的島、學習單和動手玩完成、測驗最佳成績、知識卡、經驗值）。</p>
      <p class="code-box" id="h-code">${makeCode()}</p>
      <div class="row-btns"><button class="btn" id="h-copy">📋 複製接關碼</button><button class="btn" id="h-score">📊 複製我的成績</button></div>
      <label class="small" for="h-in">輸入接關碼：</label>
      <div class="row-btns"><input class="search-in" id="h-in" placeholder="${esc(C.site.code)}-XXXX-XXXX-XXXX-XXXX" autocomplete="off" style="flex:1;min-width:200px"><button class="btn primary" id="h-load">讀取</button></div>
      <p class="demo-out" id="h-msg" aria-live="polite"></p></div>`);
  $('#h-name').addEventListener('input', e => { state.hero.name = e.target.value.trim(); save(); renderHud(); });
  $('#h-av').addEventListener('click', e => { const b = e.target.closest('[data-av]'); if (!b) return; state.hero.av = Number(b.dataset.av); save(); renderHud(); openHero(); });
  const copy = (txt, ok) => {
    const done = () => toast(ok);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => fallbackCopy(txt, done));
    else fallbackCopy(txt, done);
  };
  $('#h-copy').onclick = () => copy(makeCode(), '接關碼已複製 ✔');
  $('#h-score').onclick = () => copy(scoreText(), '成績已複製，可以貼給老師 ✔');
  $('#h-load').onclick = () => {
    const err = readCode($('#h-in').value);
    if (err) { $('#h-msg').textContent = '✘ ' + err; return; }
    toast('接關成功！歡迎回來 🎉'); openHero();
  };
}
function fallbackCopy(txt, done) {
  const t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0';
  document.body.appendChild(t); t.select();
  try { document.execCommand('copy'); done(); } catch (e) { toast('無法自動複製，請手動選取'); }
  t.remove();
}
