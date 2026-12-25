// 介面：內容面板（教材／學習單／隨堂測驗／動手玩）、課程導師、文字清單、搜尋與小嚮導、背包與收集圖鑑、
// 居民對話與交易、冒險者與接關碼、最終關卡與冒險證書、設定
import { state, save, on, emit, $, $$, esc, shuffle, toast, prefersReduced, islandSteps, islandDone, mark,
  bagCount, addItem, takeItem, giveCard, clearBag, setStartBag, resetProgress, pref, setPref,
  profileNames, currentProfile, useProfile, leaveProfile } from './store.js';
import { DEMOS, runDemo } from './demos.js';
import { initRPG, rules, expParts, levelOf, track, answer, stampCount, finalUnlocked, certReady, setLevelUpHandler,
  makeCode, readCode, exportJSON, importJSON, scoreText } from './rpg.js';

const BG = { '晨霧': '#dff1e6', '夕照': '#fbe6cf', '螢光': '#10262a' };
const AUTO_THEME = { day: '晨霧', dusk: '夕照', night: '螢光' };
export const ANIMALS = [
  { id: 'frog', icon: '🐸', name: '青蛙', say: '呱！我小時候是蝌蚪，長出四肢、尾巴消失，才變成現在的樣子。這就是生長與發育。' },
  { id: 'cat', icon: '🐈', name: '石虎', say: '別叫我小花豹，我是石虎！認我的方法：耳朵後面有白斑、額頭有兩條白線。我在臺灣數量很少，請好好保護淺山。' },
  { id: 'pangolin', icon: '🦔', name: '穿山甲', say: '我沒有牙齒，用長長的舌頭吃螞蟻和白蟻。遇到危險就捲成一顆球，這是我對刺激的反應。' },
  { id: 'ant', icon: '🐜', name: '螞蟻', say: '一隻接一隻，我們靠氣味找路。想研究我們走哪條路？記得一次只改變一個條件喔！' },
  { id: 'monkey', icon: '🐒', name: '台灣獼猴', say: '吱吱！看我吃東西很有趣，可是請不要餵食。安靜觀察、寫下紀錄，才是好的科學家。' },
  { id: 'bear', icon: '🐻', name: '台灣黑熊', say: '我胸前有 V 字形的白斑。研究員靠腳印、排遺和自動相機找我，這些都是觀察到的證據。' },
  { id: 'otter', icon: '🦦', name: '水獺', say: '我的毛又密又防水，腳趾間有蹼，很適合在水裡生活。在臺灣，現在主要在金門看得到我。' },
  { id: 'lizard', icon: '🦎', name: '攀木蜥蜴', say: '你找得到我嗎？我的顏色和樹皮、石頭很像，不容易被發現，這是保護色。' },
  { id: 'turtle', icon: '🐢', name: '烏龜', say: '我走得慢，可是我會代謝、會長大、會反應、也會下蛋，四種生命現象一樣都不少。' },
  { id: 'butterfly', icon: '🦋', name: '紫斑蝶', say: '冬天時，我們會成群飛到臺灣南部溫暖的山谷過冬，高雄茂林就是有名的地點。翅膀的紫色要從某些角度才看得到。' }
];
let C, A;
const byId = {}, resById = {};
let panelId = null, panelTab = 'learn', lastTod = 'day', curTheme = null, demoCleanup = null, storyIdx = {};

export function initUI(content, api) {
  C = content; A = api;
  initRPG(C); setStartBag(C.startBag);
  C.islands.forEach(i => { byId[i.id] = i; [i.mentor, ...i.residents].forEach(r => resById[r.id] = Object.assign(r, { island: i.id })); });
  byId.center = C.center;
  [C.center.mentor, ...C.center.residents, ...C.center.couriers].forEach(r => resById[r.id] = Object.assign(r, { island: 'center' }));
  $('#site-title').textContent = C.site.title;
  $('#site-tag').textContent = `${C.site.tagline}｜${C.site.subtitle}`;

  $('#panel-x').addEventListener('click', () => { closePanel(); A.home(); });
  $('#b-home').addEventListener('click', () => { closeAll(); A.home(); });
  $('#b-list').addEventListener('click', openList);
  $('#skip-link').addEventListener('click', e => { e.preventDefault(); openList(); });
  $('#list-x').addEventListener('click', closeList);
  $('#b-search').addEventListener('click', () => openFind('guide'));
  $('#b-book').addEventListener('click', () => openBook('bag'));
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
    else if (b.id === 's-low') { setPref('low', !pref('low')); A.setQuality(!!pref('low')); markSettings(); toast(pref('low') ? '已切到低畫質（關陰影、減少居民與動物）' : '已切回高畫質'); }
    else if (b.id === 's-intro') { toggleSettings(false); A.replayIntro(); }
    else if (b.id === 's-reset') {
      openModal(`<h2 id="modal-title">清除這位冒險者的進度？</h2><p>會清掉登島紀錄、學習單、動手玩、答題紀錄、島章、背包、知識卡和圖鑑。冒險者代號會保留。</p>
        <div class="row-btns"><button class="btn accent" id="rs-yes">確定清除</button><button class="btn" id="rs-no">取消</button></div>`);
      $('#rs-yes').onclick = () => { resetProgress(); setStartBag(C.startBag); closeModal(); toast('進度已清除'); };
      $('#rs-no').onclick = closeModal;
    }
  });

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act]'); if (!t) return;
    const act = t.dataset.act, id = t.dataset.island;
    if (act === 'open') { closeList(); closeModal(); hideBubble(); A.focus(id); }
    else if (act === 'quiz') { hideBubble(); openQuiz(t.dataset.mode, id); }
    else if (act === 'tab') { panelTab = t.dataset.tab; renderPanel(); $('#panel').scrollTop = 0; }
    else if (act === 'ws') { if (!$('#list-view').hidden || !panelId) openWorksheetModal(id); else { panelTab = 'ws'; renderPanel(); } }
    else if (act === 'demo') openDemo(id);
    else if (act === 'video') { const box = t.parentElement; box.innerHTML = `<div class="video-box"><iframe src="https://www.youtube-nocookie.com/embed/${esc(t.dataset.v)}?autoplay=1&rel=0" title="${esc(t.dataset.t)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`; }
    else if (act === 'trade') doTrade(t.dataset.res);
    else if (act === 'story' || act === 'hint') talkLine(t.dataset.res, act, t);
    else if (act === 'cert') openCert();
    else if (act === 'book') openBook(t.dataset.tab || 'bag');
    else if (act === 'hero') { closeModal(); openHero(); }
    else if (act === 'guide') openFind('guide');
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

  setLevelUpHandler((L, d, why) => {
    const box = $('#levelup');
    box.innerHTML = `<b>⬆️ 升級！Lv${L.lv}</b><span>${esc(L.title)}</span><small>+${d} EXP　${esc(why || '')}<br>${esc(CHEER[L.lv % CHEER.length])}</small>`;
    box.hidden = false; box.classList.remove('pop'); void box.offsetWidth; if (!prefersReduced()) box.classList.add('pop');
    clearTimeout(box._t); box._t = setTimeout(() => { box.hidden = true; }, 3200);
  });
  on('progress', () => { renderHud(); if (panelId) renderPanel(); if (!$('#list-view').hidden) renderList(); if (A.refreshLabels) A.refreshLabels(); });
  on('profile', () => { if (A.setHero) A.setHero(heroLook()); });
  markSettings(); applyMotion(); applyTheme(); renderHud();
  const bar = $('#bar'), fitBar = () => document.documentElement.style.setProperty('--bar-h', bar.offsetHeight + 'px');
  fitBar(); addEventListener('resize', fitBar); if (window.ResizeObserver) new ResizeObserver(fitBar).observe(bar);
}
const CHEER = ['觀察力大提升！', '你的假說被證實了！', '倍率加大，看得更清楚！', '像豆苗一樣長高了！', '實驗成功，繼續前進！', '整座群島都為你亮燈！'];

export function heroLook() {
  if (!currentProfile()) return null;
  const a = C.avatars[state.hero.av] || C.avatars[0];
  return { name: state.hero.name, av: a, cur: state.cur };
}
export function setCur(id) { if (state.cur !== id) { state.cur = id; save(); } }
export function closeAll() { hideBubble(); closeModal(); closeList(); closePanel(); toggleSettings(false); }

/* ---------- 頂端狀態 ---------- */
export function renderHud() {
  const n = stampCount();
  $('#hud-progress').textContent = `🏅 ${n}/${C.islands.length}`;
  $('#hud-bag').textContent = `🎒 ${bagCount()}`;
  const L = levelOf(), av = C.avatars[state.hero.av] || C.avatars[0];
  $('#b-hero').innerHTML = `${currentProfile() ? av.icon : '🧭'}<span>Lv${L.lv}</span>`;
  $('#b-hero').title = `冒險者：${currentProfile() || '訪客（還沒建立冒險者）'}・Lv${L.lv} ${L.title}・${L.exp} EXP`;
}
export function labelInfo(id) {
  if (id === 'center') {
    const d = stampCount();
    return { title: C.center.name + '・總複習', short: C.site.short, sub: state.got.final ? '🎉 最終關卡通過' : finalUnlocked() ? '⚔️ 最終關卡開放' : `島章 ${d}/${C.islands.length}`, done: !!state.got.final };
  }
  const i = byId[id], s = islandSteps(id), n = Object.values(s).filter(Boolean).length;
  return { title: i.name, short: i.short, sub: s.quiz ? (n === 4 ? '🏅 全部完成' : `🏅 島章・${n}/4 項`) : n ? `完成 ${n}/4 項` : '點我登島', done: s.quiz, color: i.color, stamp: s.quiz };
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
  const bg = BG[name] || BG['晨霧'];
  const r = document.documentElement;
  r.style.setProperty('--bg', bg);
  r.dataset.theme = name;
  const n = parseInt(bg.slice(1), 16), lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  r.dataset.mode = lum > 0.5 ? 'light' : 'dark';
  if (A && A.setBackground) A.setBackground(bg, name);
  markSettings();
}
function markSettings() {
  $$('#settings [data-theme]').forEach(b => { const on = b.dataset.theme === state.theme; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  $$('#settings [data-time]').forEach(b => { const on = b.dataset.time === state.timeMode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  $('#s-motion').setAttribute('aria-pressed', String(!!state.reduced));
  $('#s-low').setAttribute('aria-pressed', String(!!pref('low')));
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
  if (panelId !== id) panelTab = 'learn';
  panelId = id;
  if (id !== 'center') { const i = byId[id]; track(() => mark('visited', id), `第一次登上「${i.short}」`); }
  setCur(id);
  renderPanel();
  $('#panel').hidden = false; $('#panel').scrollTop = 0;
  document.body.classList.add('panel-open');
}
export function closePanel() { panelId = null; $('#panel').hidden = true; document.body.classList.remove('panel-open'); }
export function currentPanel() { return panelId; }

function stepChips(i) {
  const s = islandSteps(i.id);
  const c = (ok, t) => `<span class="step ${ok ? 'ok' : ''}">${ok ? '✔' : '○'} ${t}</span>`;
  return `<div class="steps">${c(s.read, '看內容')}${c(s.ws, '學習單')}${c(s.demo, '動手玩')}${c(s.quiz, '島章')}</div>`;
}
function videoHtml(i) {
  if (!i.videos || !i.videos.length) return '';
  return `<div class="sec"><h3>🎬 講解影片</h3>${i.videos.map(v => `<div class="vid-item"><button class="video-btn" data-act="video" data-v="${esc(v.id)}" data-t="${esc(v.title)}"
    style="background-image:linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.35)),url(https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg)">▶ ${esc(v.title)}</button></div>`).join('')}</div>`;
}
function item(id) { return C.items.find(x => x.id === id); }
function tradeLabel(r) {
  const t = r.trade, g = item(t.give), o = item(t.get);
  return `${t.n > 1 ? t.n + ' 個' : ''}${g.icon} 換 ${t.m > 1 ? t.m + ' 個' : ''}${o.icon}`;
}
function tradeBtn(r) {
  if (!r.trade) return '';
  const t = r.trade, have = (state.bag && state.bag[t.give]) || 0, ok = have >= t.n;
  return `<button class="btn trade-btn" data-act="trade" data-res="${r.id}" ${ok ? '' : 'aria-disabled="true"'} title="${ok ? '' : `需要 ${t.n} 個${item(t.give).name}，你有 ${have} 個`}">🔁 ${tradeLabel(r)}${state.trades[r.id] ? ' ✔' : ''}</button>`;
}
function residentCard(r) {
  const card = r.trade && r.trade.card ? C.cards[r.trade.card] : null;
  return `<div class="kcard"><b>🧑 ${esc(r.name)}</b>${r.say.map(s => `<div>「${esc(s)}」</div>`).join('')}
    ${card ? `<div class="small">第一次交換還會送你知識卡「${esc(card.t)}」${state.cards[r.trade.card] ? ' ✔' : ''}</div>` : ''}
    <div class="row-btns" style="margin-top:6px">${tradeBtn(r)}</div></div>`;
}
function mentorCard(m, isC) {
  const k = storyIdx[m.id] || 0;
  const i = isC ? null : byId[m.island];
  return `<div class="mentor" style="--c:${i ? i.color : 'var(--accent)'}">
    <div class="mentor-h"><span class="mentor-av" aria-hidden="true">🧑‍🏫</span><div><b>${esc(m.name)}</b><small>${isC ? '島主嚮導' : '課程導師'} <span class="mark">示意角色</span></small></div></div>
    <p class="mentor-say" id="say-${m.id}" aria-live="polite">${esc(m.story[k % m.story.length])}</p>
    <div class="mentor-btns">
      <button class="btn" data-act="story" data-res="${m.id}">📖 聽故事</button>
      <button class="btn" data-act="hint" data-res="${m.id}">💡 給提示</button>
      ${isC ? (finalUnlocked() ? `<button class="btn primary" data-act="quiz" data-mode="final" data-island="center">⚔️ 最終關卡</button>` : `<button class="btn" disabled title="集滿 ${rules().centerUnlockStamps} 枚島章才開放">🔒 最終關卡</button>`)
        : `<button class="btn primary" data-act="quiz" data-mode="challenge" data-island="${i.id}">⚔️ 接受挑戰</button>`}
      ${tradeBtn(m)}</div></div>`;
}
function talkLine(resId, kind, btn) {
  const r = resById[resId]; if (!r) return;
  const key = resId + kind, list = kind === 'story' ? r.story : r.hint;
  const n = storyIdx[key] = (storyIdx[key] == null ? (kind === 'story' ? 1 : 0) : storyIdx[key] + 1);
  const line = (kind === 'hint' ? '💡 ' : '') + list[n % list.length];
  $$(`#say-${resId}`).forEach(p => p.textContent = line);
  if (!$('#bubble').hidden && lastBubble.res === resId) { const p = $('#bubble .say'); if (p) p.textContent = line; }
}

function renderPanel() {
  const body = $('#panel-body');
  if (panelId === 'center') { body.style.setProperty('--c', 'var(--accent)'); body.innerHTML = centerHtml(); return; }
  const i = byId[panelId]; if (!i) return;
  body.style.setProperty('--c', i.color);
  const tabs = [['learn', '📖 教材'], ['ws', '📝 學習單'], ['quiz', '✅ 隨堂測驗'], ['demo', '🧪 動手玩']];
  body.innerHTML = `
    <h2>${esc(i.name)}</h2><span class="tag" style="--c:${i.color}">地標：${esc(i.landmark)}</span>
    <p>${esc(i.intro)}</p>${stepChips(i)}
    ${mentorCard(i.mentor)}
    <div class="tabs" role="tablist">${tabs.map(([k, t]) => `<button class="tab ${panelTab === k ? 'on' : ''}" role="tab" aria-selected="${panelTab === k}" data-act="tab" data-tab="${k}">${t}</button>`).join('')}</div>
    <div class="tabbody">${panelTab === 'ws' ? worksheetHtml(i) : panelTab === 'quiz' ? quizTabHtml(i) : panelTab === 'demo' ? demoTabHtml(i) : learnHtml(i)}</div>
    <div class="row-btns"><button class="btn" data-act="open" data-island="center">🏛 去總複習島</button></div>
    <p class="small">測驗題取自阿豪自然網站七上題庫（學思達講義、歷屆會考題，★ 越多表示全國通過率越低）；標「自編練習題」的是依內容重點補寫的。內容重點、學習目標、學習單、角色台詞為示意，請老師確認。</p>`;
  if (panelTab === 'ws') bindWorksheet(i, body);
}
function learnHtml(i) {
  return `<div class="sec"><h3>📌 內容重點 <span class="mark">示意</span></h3><ul>${i.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
    <div class="sec"><h3>🎯 ${esc(C.extraLabel || '學習目標')} <span class="mark">示意</span></h3><ul class="goal">${i.goals.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
    ${videoHtml(i)}
    <div class="sec"><h3>🧑 島上居民 <span class="mark">示意角色</span></h3><p class="small">在 3D 島上點居民可以聊天；把撿到的東西交給他們，換新東西和知識卡。</p>${i.residents.map(residentCard).join('')}</div>`;
}
function quizTabHtml(i) {
  const R = rules(), s = state.stamps[i.id];
  return `<div class="sec"><h3>⚔️ 課程導師的挑戰</h3><p>隨堂三題，題目只出自這一課的內容重點；${R.challengeN} 題答對 ${R.challengePass} 題就過關，拿到島章 🏅。可以重玩，島章不會重複蓋。</p>
      <p>${s ? '🏅 已經拿到這座島的島章' : '還沒過關'}</p>
      <button class="btn primary" data-act="quiz" data-mode="challenge" data-island="${i.id}">⚔️ 接受挑戰（${R.challengeN} 題）</button></div>
    <div class="sec"><h3>✏️ 題庫練習</h3><p>從這座島的題庫（${i.quiz.length} 題）抽 ${Math.min(10, i.quiz.length)} 題，答對沒答對過的題目 +${R.firstCorrect} EXP，再答對 +${R.repeatCorrect} EXP。${state.best[i.id] != null ? `<br>最佳：${Math.min(state.best[i.id], i.quiz.length)}/${Math.min(10, i.quiz.length)}` : ''}</p>
      <button class="btn" data-act="quiz" data-mode="practice" data-island="${i.id}">開始練習 ${Math.min(10, i.quiz.length)} 題</button></div>`;
}
function demoTabHtml(i) {
  const d = DEMOS[i.demo];
  return `<div class="sec"><h3>🧪 ${esc(d.title)}</h3><p>${esc(DEMO_INTRO[i.demo])}</p><p>${state.demo[i.id] ? '✔ 已經完成全部任務' : '完成畫面上的全部任務就算完成。'}</p>
    <button class="btn primary" data-act="demo" data-island="${i.id}">開始動手玩</button></div>`;
}
const DEMO_INTRO = {
  life: '當一次偵探：檢查含羞草、酒精噴霧器、香菇、火焰、鐘乳石、機器人的四種生命現象，判斷誰是生物。',
  sphere: '搭升降機從一萬多公尺的高空降到海溝，找出生物圈的範圍；再幫生物找家、排出大氣演變的順序。',
  method: '調整兩組種子的光、水、溫度，種 7 天看結果。想一想，怎樣比較才公平？',
  scope: '換目鏡和物鏡、轉調節輪、調光圈、移動玻片，找出玻片上的小字母，並比較複式和解剖顯微鏡。'
};

function centerHtml() {
  const c = C.center, R = rules(), n = stampCount();
  return `
    <h2>${esc(c.name)}</h2><span class="tag" style="--c:var(--accent)">${esc(c.role)}・地標：${esc(c.landmark)}</span>
    <p>${esc(c.intro)}</p>
    ${mentorCard(c.mentor, true)}
    <div class="sec"><h3>🏅 島章護照 ${n}/${C.islands.length}</h3>
      <div class="passport">${C.islands.map(i => `<button class="stamp ${state.stamps[i.id] ? 'on' : ''}" style="--c:${i.color}" data-act="open" data-island="${i.id}"><span>${state.stamps[i.id] ? '🏅' : '⚪'}</span>${esc(i.short)}</button>`).join('')}</div>
      <table class="prog"><thead><tr><th>課</th><th>內容</th><th>學習單</th><th>動手玩</th><th>島章</th></tr></thead><tbody>
      ${C.islands.map(i => { const s = islandSteps(i.id); return `<tr><td><button class="btn" data-act="open" data-island="${i.id}">${esc(i.short)}</button></td>
        <td>${s.read ? '✔' : '—'}</td><td>${s.ws ? '✔' : '—'}</td><td>${s.demo ? '✔' : '—'}</td><td>${s.quiz ? '🏅' : '—'}</td></tr>`; }).join('')}
      </tbody></table></div>
    <div class="sec"><h3>⚔️ 最終關卡</h3>
      <p>集滿 ${R.centerUnlockStamps} 枚島章開放。從已經過關的島抽 ${R.finalN} 題，答對 ${R.finalPass} 題就通過，可以領冒險證書。${state.best.final != null ? `<br>最佳：${state.best.final}/${R.finalN}` : ''}</p>
      ${finalUnlocked() ? `<button class="btn primary" data-act="quiz" data-mode="final" data-island="center">⚔️ 挑戰最終關卡</button>` : `<button class="btn" disabled>🔒 還差 ${R.centerUnlockStamps - n} 枚島章</button>`}
      ${certReady() ? '<button class="btn accent" data-act="cert">📜 領冒險證書</button>' : ''}</div>
    <div class="sec"><h3>🔁 跨課總複習</h3><p>從四座島的題庫輪流抽 12 題（含歷屆會考題），不限次數。${state.best.center != null ? `<br>最佳：${state.best.center}/12` : ''}</p>
      <button class="btn" data-act="quiz" data-mode="review" data-island="center">開始跨課總複習</button>
      <button class="btn" data-act="hero">🧭 冒險者與接關碼</button><button class="btn" data-act="guide">💬 問小嚮導</button></div>
    ${videoHtml(c)}
    <div class="sec"><h3>🗺 ${esc(C.site.chapter)}重點地圖</h3><ul>${c.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
    <div class="sec"><h3>🧑 島上居民 <span class="mark">示意角色</span></h3>${c.residents.map(residentCard).join('')}${c.couriers.map(residentCard).join('')}
      <button class="btn" data-act="book" data-tab="cards">📒 收集圖鑑</button></div>
    <p class="small">內容來源：${esc(C.site.source)}。</p>`;
}

/* ---------- 學習單（面板分頁，也能在清單版開彈窗） ---------- */
function worksheetHtml(i) {
  const saved = (state.ws[i.id] && state.ws[i.id].answers) || [], done = state.ws[i.id] && state.ws[i.id].done;
  return `<div class="sec"><h3>📝 學習單 <span class="mark">示意</span></h3>
    <p class="small no-print">邊寫邊自動存草稿（存在這台裝置的瀏覽器）。寫完按「交出」就能看參考答案，也可以匯出成 Markdown 或列印。</p>
    <p class="print-only small">姓名：＿＿＿＿＿＿　座號：＿＿＿</p>
    ${i.worksheet.map((w, k) => `<div class="ws-q"><label for="ws-${i.id}-${k}">${k + 1}. ${esc(w.q)}</label>
      <textarea id="ws-${i.id}-${k}" data-k="${k}">${esc(saved[k] || '')}</textarea>
      <div class="ws-ans" ${done ? '' : 'hidden'}>參考答案：${esc(w.a)}</div></div>`).join('')}
    <div class="row-btns no-print"><button class="btn primary" data-ws="submit">${done ? '✔ 已交出（再交一次）' : '交出學習單'}</button>
      <button class="btn" data-ws="md">⬇ 匯出 Markdown</button><button class="btn" data-ws="print">🖨 列印</button></div>
    <p class="small" data-ws="msg" aria-live="polite"></p></div>`;
}
function bindWorksheet(i, root) {
  const answers = () => $$('textarea', root).map(t => t.value.trim());
  $$('textarea', root).forEach(t => t.addEventListener('input', () => { state.ws[i.id] = Object.assign({}, state.ws[i.id], { answers: answers() }); save(); const m = $('[data-ws="msg"]', root); if (m) m.textContent = '草稿已存 ✔'; }));
  $('[data-ws="submit"]', root).onclick = () => {
    const a = answers();
    if (a.some(x => !x)) { toast('還有題目沒寫喔'); return; }
    state.ws[i.id] = { answers: a, done: true }; save();
    $$('.ws-ans', root).forEach(x => x.hidden = false);
    toast('學習單已交出 ✔ 對照參考答案看看'); emit('progress');
  };
  $('[data-ws="md"]', root).onclick = () => {
    const a = answers(), md = `# ${i.name}・學習單\n\n冒險者：${state.hero.name || '＿＿＿＿'}\n\n` + i.worksheet.map((w, k) => `## ${k + 1}. ${w.q}\n\n${a[k] || '（未作答）'}\n`).join('\n');
    download(`${C.site.short}_${i.short.replace(/\s+/g, '')}_學習單.md`, md, 'text/markdown');
  };
  $('[data-ws="print"]', root).onclick = () => { openWorksheetModal(i.id); setTimeout(() => window.print(), 50); };
}
function openWorksheetModal(id) {
  const i = byId[id];
  openModal(`<h2 id="modal-title">${esc(i.name)}</h2>${worksheetHtml(i)}`);
  bindWorksheet(i, $('#modal-body'));
}
function download(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ---------- 文字清單 ---------- */
export function openList() { renderList(); if (A.setPaused) A.setPaused(true); $('#list-view').hidden = false; $('#list-view').scrollTop = 0; $('#list-x').focus(); }
export function closeList() { if (!$('#list-view').hidden && A.setPaused) A.setPaused(false); $('#list-view').hidden = true; }
function mentorListHtml(m, isC) {
  return `<div class="kcard"><b>🧑‍🏫 ${esc(m.name)}（${isC ? '島主嚮導' : '課程導師'}）</b>
    <div class="small">📖 聽故事</div><ul>${m.story.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    <div class="small">💡 給提示</div><ul>${m.hint.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>`;
}
function renderList() {
  const c = C.center;
  $('#list-body').innerHTML = `<p class="small">不用 3D 也能讀完全部內容、和導師對話、做學習單、動手玩、接受挑戰和測驗。</p>
    <article class="list-item" style="--c:var(--accent)"><h3>🏛 ${esc(c.name)}（${esc(c.role)}）</h3><p>${esc(c.intro)}</p>
      <ul>${c.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
      ${mentorListHtml(c.mentor, true)}
      ${finalUnlocked() ? '<button class="btn primary" data-act="quiz" data-mode="final" data-island="center">⚔️ 最終關卡</button>' : `<button class="btn" disabled>🔒 最終關卡（島章 ${stampCount()}/${rules().centerUnlockStamps}）</button>`}
      <button class="btn" data-act="quiz" data-mode="review" data-island="center">🔁 跨課總複習</button>
      ${certReady() ? '<button class="btn accent" data-act="cert">📜 冒險證書</button>' : ''}
      <button class="btn" data-act="hero">🧭 冒險者與接關碼</button>
      <button class="btn" data-act="book" data-tab="bag">🎒 背包與圖鑑</button>
      <details><summary>居民名單與對話</summary>${[...c.residents, ...c.couriers].map(residentCard).join('')}</details></article>` +
    C.islands.map(i => `<article class="list-item" style="--c:${i.color}">
      <h3>${esc(i.name)}${state.stamps[i.id] ? ' 🏅' : ''}</h3><p>${esc(i.intro)}</p>
      <div class="sec"><h3>📌 內容重點 <span class="mark">示意</span></h3><ul>${i.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
      <div class="sec"><h3>🎯 學習目標 <span class="mark">示意</span></h3><ul class="goal">${i.goals.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
      ${(i.videos || []).map(v => `<p>🎬 講解影片：<a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">${esc(v.title)} ↗</a></p>`).join('')}
      ${mentorListHtml(i.mentor)}
      <button class="btn primary" data-act="quiz" data-mode="challenge" data-island="${i.id}">⚔️ 接受挑戰（3 題）</button>
      <button class="btn" data-act="ws" data-island="${i.id}">📝 學習單</button>
      <button class="btn" data-act="demo" data-island="${i.id}">🧪 ${esc(DEMOS[i.demo].title)}</button>
      <button class="btn" data-act="quiz" data-mode="practice" data-island="${i.id}">✏️ 題庫練習</button>
      <button class="btn" data-act="open" data-island="${i.id}">🏝 到 3D 島上看看</button>
      <details><summary>居民名單與對話</summary>${i.residents.map(residentCard).join('')}</details></article>`).join('');
}

/* ---------- 彈窗 ---------- */
let modalFrom = null;
export function openModal(html, wide) {
  if ($('#modal').hidden) modalFrom = document.activeElement;
  if (demoCleanup) { demoCleanup(); demoCleanup = null; }
  $('#modal-body').innerHTML = html;
  $('.modal-in').classList.toggle('wide', !!wide);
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

/* ---------- 測驗：挑戰 3 題／練習 10 題／跨課 12 題／最終關卡 5 題 ---------- */
function roundRobin(units, n) {
  const pools = units.map(u => shuffle(C.centerPool[u]));
  const out = []; for (let k = 0; out.length < n && k < 400; k++) { const j = k % units.length; const q = pools[j].pop(); if (q) out.push({ ...q, u: units[j] }); }
  return out;
}
function openQuiz(mode, id) {
  const R = rules(), unitOf = iid => byId[iid].unit;
  let qs, title, pass;
  if (mode === 'final') {
    if (!finalUnlocked()) { toast(`集滿 ${R.centerUnlockStamps} 枚島章才能挑戰最終關卡（目前 ${stampCount()} 枚）`); return; }
    const units = C.islands.filter(i => state.stamps[i.id]).map(i => unitOf(i.id));
    qs = roundRobin(units, R.finalN); title = '⚔️ 最終關卡'; pass = Math.min(R.finalPass, qs.length);
  } else if (mode === 'review') { qs = roundRobin(Object.keys(C.centerPool), 12); title = '🔁 跨課總複習'; pass = 10; }
  else {
    const i = byId[id], n = mode === 'challenge' ? R.challengeN : 10;
    qs = shuffle(i.quiz).slice(0, n).map(q => ({ ...q, u: i.short }));
    title = (mode === 'challenge' ? `⚔️ ${i.mentor.name}的挑戰` : '✏️ 題庫練習') + `・${i.short}`; pass = mode === 'challenge' ? R.challengePass : Math.ceil(qs.length * 0.8);
  }
  // 有附圖或解析提到 (A)(B) 的題目，選項保持原順序；其他打亂，判分一律看選項編號
  qs = qs.map(q => ({ ...q, order: q.img || /[(（][A-D][)）]/.test(q.e) ? q.o.map((_, k) => k) : shuffle(q.o.map((_, k) => k)) }));
  let idx = 0, score = 0, expGot = 0;
  const log = [];
  function finish() {
    const ok = score >= pass;
    let extra = '';
    if (mode === 'challenge' && ok) {
      const i = byId[id];
      if (!state.stamps[id]) { const r = track(() => { state.stamps[id] = true; save(); }, `拿到「${i.short}」島章 🏅`); expGot += r.gained; extra = `<p class="big-stamp" style="--c:${i.color}">🏅 拿到「${esc(i.short)}」島章！</p>`; }
      else extra = '<p>這座島的島章已經拿過了（重玩不會重複蓋章）。</p>';
      if (finalUnlocked() && !state.got.unlockSeen) { state.got.unlockSeen = 1; save(); extra += '<p>⚔️ 島章已經集滿 2 枚，中央島的最終關卡開放了！</p>'; }
    }
    if (mode === 'final' && ok && !state.got.final) { state.got.final = 1; save(); emit('progress'); }
    if (mode === 'practice') mark('best', id, score);
    if (mode === 'review') mark('best', 'center', score);
    if (mode === 'final') mark('best', 'final', score);
    const msg = ok ? (mode === 'final' ? '🎉 最終關卡通過！可以領冒險證書了。' : mode === 'challenge' ? '過關！' : '很棒！') : `再加油！答對 ${pass} 題以上就${mode === 'challenge' || mode === 'final' ? '過關' : '通過'}。`;
    $('#modal-body').innerHTML = `<h2 id="modal-title">${esc(title)}・結果</h2><p style="font-size:22px;font-weight:800">${score} / ${qs.length} 題答對 ${ok ? '🎉' : ''}</p>
      <p>${msg}　這一輪共得到 <b>${expGot}</b> EXP。</p>${extra}
      <div class="sec"><h3>每一題的解析</h3><ol class="review">${log.map(l => `<li class="${l.ok ? 'r-ok' : 'r-no'}">${l.ok ? '✔' : '✘'} ${esc(l.q.q)}<br><span class="small">你的答案：${esc(l.q.o[l.pick])}　正確答案：<b>${esc(l.q.o[l.q.a])}</b></span><br><span class="small">${esc(l.q.e)}</span></li>`).join('')}</ol></div>
      <div class="row-btns"><button class="btn primary" id="qz-again">再玩一次</button>${mode === 'final' && certReady() ? '<button class="btn accent" data-act="cert">📜 領冒險證書</button>' : ''}<button class="btn" id="qz-close">關閉</button></div>`;
    $('#qz-again').onclick = () => openQuiz(mode, id); $('#qz-close').onclick = closeModal;
    $('#qz-again').focus();
  }
  function show() {
    if (idx >= qs.length) { finish(); return; }
    const q = qs[idx];
    $('#modal-body').innerHTML = `<h2 id="modal-title">${esc(title)}</h2><p class="small">第 ${idx + 1}/${qs.length} 題・${esc(q.u)}・目前答對 ${score} 題・答對 ${pass} 題${mode === 'challenge' || mode === 'final' ? '過關' : '通過'}</p>
      <p class="qsrc">${q.s ? `<span class="src">${esc(q.s)}</span>` : ''}${q.lv ? `<span class="lv" title="依全國通過率">${'★'.repeat(q.lv)}${'☆'.repeat(3 - q.lv)}</span>` : ''}${state.right[q.id] ? '<span class="src">答對過</span>' : ''}</p>
      <p style="font-size:18px;font-weight:700;white-space:pre-line">${esc(q.q)}</p>
      ${q.img ? `<a class="qimg" href="${esc(q.img)}" target="_blank" rel="noopener" title="點圖放大"><img src="${esc(q.img)}" alt="題目附圖" loading="lazy"></a>` : ''}
      <div class="opts">${q.order.map((o, k) => `<button class="btn" data-o="${o}">${'ABCD'[k]}. ${esc(q.o[o])}</button>`).join('')}</div>
      <div class="fb" aria-live="polite"></div><button class="btn primary" id="qz-next" hidden>${idx + 1 === qs.length ? '看結果' : '下一題'}</button>`;
    $$('#modal-body .opts .btn').forEach(b => b.addEventListener('click', () => {
      const pick = Number(b.dataset.o), ok = pick === q.a;
      $$('#modal-body .opts .btn').forEach(x => { x.disabled = true; if (Number(x.dataset.o) === q.a) x.classList.add('right'); });
      let g = 0;
      if (!ok) b.classList.add('wrong'); else { score++; const was = !!state.right[q.id]; g = track(() => answer(q.id, true), was ? '答對過的題目再答對' : '第一次答對').gained; expGot += g; }
      log.push({ q, pick, ok });
      $('#modal-body .fb').innerHTML = `<b>${ok ? `✔ 答對了！${g ? `（+${g} EXP）` : ''}` : '✘ 答錯了。'}</b> ${esc(q.e)}`;
      const nx = $('#qz-next'); nx.hidden = false; nx.focus();
      nx.onclick = () => { idx++; show(); };
    }));
    const first = $('#modal-body .opts .btn'); if (first) first.focus();
  }
  openModal(''); show();
}

/* ---------- 動手玩 ---------- */
function openDemo(id) {
  const i = byId[id], d = DEMOS[i.demo];
  openModal(`<h2 id="modal-title">🧪 ${esc(i.short)}・${esc(d.title)}</h2><div id="demo-host"></div>`, true);
  demoCleanup = runDemo(i.demo, $('#demo-host'), () => { if (mark('demo', id)) toast(`動手玩「${d.title}」完成 ✔`); });
}

/* ---------- 搜尋與小嚮導問答 ---------- */
function corpus() {
  const out = [];
  const add = (id, where, t) => out.push({ id, where, t });
  add('center', '總複習島', C.center.intro); C.center.points.forEach(p => add('center', '總複習島・重點地圖', p));
  C.center.mentor.story.concat(C.center.mentor.hint).forEach(s => add('center', '總複習島・' + C.center.mentor.name, s));
  Object.entries(C.cards).forEach(([k, c]) => { const r = Object.values(resById).find(x => x.trade && x.trade.card === k); add(r ? r.island : 'center', `知識卡「${c.t}」`, c.x); });
  C.islands.forEach(i => {
    add(i.id, i.name, i.intro + '　地標：' + i.landmark);
    i.points.forEach(p => add(i.id, i.name + '・內容重點', p));
    i.goals.forEach(p => add(i.id, i.name + '・學習目標', p));
    i.mentor.story.concat(i.mentor.hint).forEach(s => add(i.id, i.name + '・' + i.mentor.name, s));
    i.residents.forEach(r => r.say.forEach(s => add(i.id, i.name + '・' + r.name, s)));
  });
  return out;
}
// 小嚮導用的詞庫：問題裡出現這些詞，就到內容裡找
const TERMS = ['生命現象', '代謝', '生長與發育', '生長', '感應與運動', '感應', '生殖', '非生物', '生物圈', '生物', '含羞草', '機器人', '火焰', '鐘乳石', '種子',
  '原始大氣', '大氣', '氧氣', '甲烷', '蘋果', '適應', '仙人掌', '針狀葉', '北極熊', '皮下脂肪', '保護色', '水筆仔', '捕蟲植物', '深海', '兀鷲', '陽光', '水分',
  '科學方法', '觀察', '提出問題', '假說', '設計實驗', '結論', '操作變因', '控制變因', '應變變因', '變因', '實驗組', '對照組', '學說', '重現', '數據', '推論',
  '酒精燈', '溼抹布', '燈蓋', '複式顯微鏡', '解剖顯微鏡', '顯微鏡', '目鏡', '物鏡', '倍率', '低倍', '高倍', '視野', '光圈', '細調節輪', '粗調節輪', '調節輪', '玻片', '眼距', '眼焦', '鏡臂', '鏡座', '上下顛倒'];
const SYN = { '活的': '生物', '會動': '感應與運動', '長大': '生長與發育', '繁殖': '生殖', '生小孩': '生殖', '新陳代謝': '代謝', '假設': '假說', '猜測': '假說', '操縱變因': '操作變因', '不變的': '控制變因', '測量的': '應變變因', '接目鏡': '目鏡', '接物鏡': '物鏡', '太暗': '光圈', '模糊': '細調節輪', '濕抹布': '溼抹布', '著火': '酒精燈', '熄火': '燈蓋', '顛倒': '上下顛倒', '空氣': '大氣', '放大': '倍率', '沙漠': '仙人掌', '偽裝': '保護色' };
function guideAnswer(q) {
  q = q.trim(); if (!q) return [];
  let words = [];
  TERMS.forEach(t => { if (q.includes(t)) words.push(t); });
  Object.entries(SYN).forEach(([k, v]) => { if (q.includes(k)) words.push(v); });
  words = [...new Set(words)];
  // 比較長的詞先算，避免「安培」和「安培計」重複加分
  words = words.filter(w => !words.some(o => o !== w && o.includes(w) && TERMS.includes(o)));
  const clean = q.replace(/[？?！!，,。.\s]|什麼|怎麼|為什麼|如何|是不是|可以|會不會|嗎|呢|的|了|要|在|是/g, '');
  const grams = []; for (let k = 0; k + 2 <= clean.length; k++) grams.push(clean.slice(k, k + 2));
  return corpus().map(x => {
    let s = 0;
    words.forEach(w => { if (x.t.includes(w)) s += 3 + (x.where.includes('內容重點') ? 1 : 0); });
    grams.forEach(g => { if (x.t.includes(g)) s += 0.5; });
    return { ...x, s };
  }).filter(x => x.s >= (words.length ? 3 : 1.5)).sort((a, b) => b.s - a.s).slice(0, 3).map(x => ({ ...x, words }));
}
function openFind(tab) {
  closeAll();
  const isG = tab === 'guide';
  openModal(`<h2 id="modal-title">${isG ? '💬 小嚮導問答' : '🔍 搜尋'}</h2>
    <div class="tabs" role="tablist"><button class="tab ${isG ? 'on' : ''}" role="tab" aria-selected="${isG}" id="f-g">💬 小嚮導問答</button><button class="tab ${isG ? '' : 'on'}" role="tab" aria-selected="${!isG}" id="f-s">🔍 關鍵字搜尋</button></div>
    ${isG ? `<p class="small">用一句話問我第 1 章的問題，我會從網站內容找出最相關的段落，並告訴你出自哪座島。我不會幫你寫測驗答案喔！</p>
      <form id="gq-f" class="row-btns" style="margin-top:4px"><input class="search-in" id="gq" placeholder="例如：視野太暗怎麼辦？" aria-label="輸入問題" autocomplete="off" style="flex:1;min-width:200px"><button class="btn primary">問小嚮導</button></form>
      <div class="scen" style="margin-top:8px">${['四種生命現象是什麼？', '生物圈的範圍有多大？', '什麼是操作變因？', '假說和學說差在哪？', '視野太暗怎麼辦？', '酒精燈著火怎麼處理？'].map(k => `<button class="chip" data-k="${k}">${k}</button>`).join('')}</div>
      <div id="gres" aria-live="polite"></div>`
    : `<input class="search-in" id="sq" type="search" placeholder="輸入關鍵字，例如：代謝、變因、物鏡" aria-label="搜尋關鍵字" autocomplete="off">
      <div class="scen" style="margin-top:8px">${['代謝', '生物圈', '仙人掌', '假說', '控制變因', '酒精燈', '物鏡', '光圈'].map(k => `<button class="chip" data-k="${k}">${k}</button>`).join('')}</div>
      <div id="sres" aria-live="polite"></div>`}`);
  $('#f-g').onclick = () => openFind('guide'); $('#f-s').onclick = () => openFind('search');
  const hl = (s, words) => { let h = esc(s); words.forEach(w => { if (w.length > 0) h = h.split(esc(w)).join(`<mark>${esc(w)}</mark>`); }); return h; };
  if (isG) {
    const ask = q => {
      const hits = guideAnswer(q);
      $('#gres').innerHTML = `<div class="guide-q">🙋 ${esc(q)}</div>` + (hits.length
        ? `<div class="guide-a">🧚 我在網站裡找到 ${hits.length} 段最相關的內容：</div>` + hits.map(h => `<div class="kcard guide-hit"><div>${hl(h.t, h.words)}</div><div class="row-btns"><button class="btn" data-act="open" data-island="${h.id}">📍 出自：${esc(h.where)} →</button></div></div>`).join('')
        : `<div class="guide-a">🧚 我在網站內容裡找不到答案。換個說法試試，或用這些關鍵字：${['生命現象', '生物圈', '適應', '假說', '操作變因', '對照組', '顯微鏡', '酒精燈'].join('、')}。</div>`);
    };
    $('#gq-f').addEventListener('submit', e => { e.preventDefault(); ask($('#gq').value); });
    $$('#modal-body [data-k]').forEach(b => b.addEventListener('click', () => { $('#gq').value = b.dataset.k; ask(b.dataset.k); }));
    $('#gq').focus();
  } else {
    const all = corpus();
    const run = q => {
      q = q.trim(); if (!q) { $('#sres').innerHTML = ''; return; }
      const words = q.split(/\s+/).filter(Boolean);
      const hits = all.filter(x => words.every(w => x.t.includes(w) || x.where.includes(w))).slice(0, 30);
      $('#sres').innerHTML = hits.length ? `<p class="small">找到 ${hits.length} 筆${hits.length === 30 ? '（只列前 30 筆）' : ''}</p>` +
        hits.map(h => `<button class="sr" data-act="open" data-island="${h.id}"><b>${esc(h.where)}</b>${hl(h.t, words)}</button>`).join('')
        : '<p>找不到，換個關鍵字試試，例如「代謝」「假說」「光圈」。</p>';
    };
    $('#sq').addEventListener('input', e => run(e.target.value));
    $$('#modal-body [data-k]').forEach(b => b.addEventListener('click', () => { $('#sq').value = b.dataset.k; run(b.dataset.k); }));
    $('#sq').focus();
  }
}

/* ---------- 背包與收集圖鑑 ---------- */
function allTraders() { return Object.values(resById).filter(r => r.trade); }
function openBook(tab) {
  closeAll();
  const cards = Object.keys(C.cards), haveC = cards.filter(k => state.cards[k]).length;
  const haveA = ANIMALS.filter(a => state.animals[a.id]).length, haveS = stampCount();
  const tabs = [['bag', `🎒 背包 ${bagCount()}`], ['cards', `🃏 知識卡 ${haveC}/${cards.length}`], ['stamps', `🏅 島章 ${haveS}/${C.islands.length}`], ['animals', `🐾 動物 ${haveA}/${ANIMALS.length}`], ['trades', '🔁 交換表']];
  let body = '';
  if (tab === 'bag') {
    const items = C.items.filter(x => state.bag && state.bag[x.id]);
    body = `<div class="bag-items">${items.length ? items.map(x => `<span>${x.icon} ${esc(x.name)} × ${state.bag[x.id]}</span>`).join('') : '<p>背包是空的。</p>'}</div>
      <p class="small">一開始有 3 片 🍃 葉子。每座島的岸邊有一片會發亮的葉子，點一下就能撿，20 秒後會再出現。拿東西去跟居民交換，最後可以換到稀有的「📮 島主的明信片」。</p>
      <p class="small">這只是島上的小遊戲，不是真的錢，也不連到任何付款。</p>
      <div class="row-btns"><button class="btn" data-book="trades">🔁 看交換表</button><button class="btn" id="bag-clear">🗑 清空背包</button></div>`;
  } else if (tab === 'cards') {
    body = `<p class="small">和居民第一次交換時會送你知識卡。還沒拿到的卡會顯示剪影和取得方式。</p><div class="cardgrid">${cards.map(k => {
      const c = C.cards[k], r = allTraders().find(x => x.trade.card === k), where = r ? `${r.island === 'center' ? '中央島' : byId[r.island].short}的${r.name}（${tradeLabel(r)}）` : '';
      return state.cards[k] ? `<div class="kcard"><b>🃏 ${esc(c.t)}</b>${esc(c.x)}</div>` : `<div class="kcard lock"><b>❔ ${esc(c.t)}</b><span class="small">還沒拿到。取得方式：和${esc(where)}交換</span></div>`;
    }).join('')}</div>`;
  } else if (tab === 'stamps') {
    body = `<div class="passport big">${C.islands.map(i => `<button class="stamp ${state.stamps[i.id] ? 'on' : ''}" style="--c:${i.color}" data-act="open" data-island="${i.id}"><span>${state.stamps[i.id] ? '🏅' : '⚪'}</span>${esc(i.name)}<small>${state.stamps[i.id] ? '已蓋章' : `找${esc(i.mentor.name)}接受挑戰`}</small></button>`).join('')}</div>
      <p class="small">島章達 ${rules().centerUnlockStamps} 枚就能挑戰中央島的最終關卡。${state.cards['k-c1'] ? '' : ''}${state.bag && state.bag.postcard ? '你也拿到了稀有的 📮 島主的明信片！' : ''}</p>`;
  } else if (tab === 'animals') {
    body = `<p class="small">在 3D 島上點一下動物，牠會跟你打招呼，也會記錄到圖鑑裡。</p><div class="cardgrid">${ANIMALS.map(a => state.animals[a.id] ? `<div class="kcard"><b>${a.icon} ${esc(a.name)}</b>${esc(a.say)}</div>` : `<div class="kcard lock"><b><span class="silh">${a.icon}</span> ？？？</b><span class="small">還沒遇到。到島上找找看！</span></div>`).join('')}</div>`;
  } else {
    body = `<table class="prog"><thead><tr><th>居民</th><th>在哪裡</th><th>交換</th><th></th></tr></thead><tbody>${allTraders().map(r => `<tr><td>${esc(r.name)}</td><td>${r.island === 'center' ? '中央島' : esc(byId[r.island].short)}</td><td>${tradeLabel(r)}${r.trade.card ? ' ＋🃏' : ''}</td><td>${state.trades[r.id] ? '✔' : ''}</td></tr>`).join('')}</tbody></table>`;
  }
  openModal(`<h2 id="modal-title">📒 背包與收集圖鑑</h2>
    <div class="tabs" role="tablist">${tabs.map(([k, t]) => `<button class="tab ${tab === k ? 'on' : ''}" role="tab" aria-selected="${tab === k}" data-book="${k}">${t}</button>`).join('')}</div>
    <div class="tabbody">${body}</div>`);
  $$('#modal-body [data-book]').forEach(b => b.addEventListener('click', () => openBook(b.dataset.book)));
  const bc = $('#bag-clear');
  if (bc) bc.onclick = () => { if (bc.dataset.sure) { clearBag(); toast('背包清空了'); openBook('bag'); } else { bc.dataset.sure = 1; bc.textContent = '再按一次確定清空'; } };
}
function doTrade(resId) {
  const r = resById[resId]; if (!r || !r.trade) return;
  const t = r.trade, g = item(t.give), o = item(t.get), have = (state.bag && state.bag[t.give]) || 0;
  if (have < t.n) {
    toast(`需要 ${t.n} 個 ${g.icon}${g.name}（你有 ${have} 個）。${g.where}`);
    return;
  }
  const first = !state.trades[resId];
  track(() => {
    takeItem(t.give, t.n); addItem(t.get, t.m || 1);
    state.trades[resId] = true;
    if (t.card) giveCard(t.card);
    save();
  }, first ? `第一次和${r.name}交換` : '');
  const card = t.card && first ? C.cards[t.card] : null;
  const msg = `謝謝你的${g.name}！這${t.m > 1 ? ` ${t.m} 個` : '個'}${o.icon}${o.name}給你${card ? `，還有知識卡「${card.t}」：${card.x}` : '。'}`;
  toast(`🔁 換到 ${o.icon} ${o.name}${card ? `＋知識卡「${card.t}」` : ''}`);
  const bag = $('#hud-bag'); bag.classList.remove('bump'); void bag.offsetWidth; bag.classList.add('bump');
  if (o.rare) toast('📮 你換到了稀有的「島主的明信片」！交換鏈完成 🎉');
  if (!$('#bubble').hidden && lastBubble.res === resId) showBubbleFor(r, lastBubble.x, lastBubble.y, msg);
  if (A.wave) A.wave(resId);
}

/* ---------- 對話泡泡：居民、課程導師、動物 ---------- */
let lastBubble = { x: 0, y: 0, res: null }, talkCount = {};
export function showBubble(resId, x, y) { const r = resById[resId]; if (r) showBubbleFor(r, x, y); }
function showBubbleFor(r, x, y, override) {
  const b = $('#bubble'), mentor = r.role === 'mentor' || r.role === 'keeper';
  const lines = mentor ? r.story.concat(r.say || []) : r.say;
  const n = talkCount[r.id] = (talkCount[r.id] || 0) + (override ? 0 : 1);
  const line = override || lines[(n - 1) % lines.length];
  const where = r.island === 'center' ? C.center.name : byId[r.island].name;
  const roleName = { mentor: '課程導師', keeper: '島主嚮導', merchant: '市集商人', courier: '送貨員', walker: '島民' }[r.role] || '島民';
  b.innerHTML = `<button class="x" aria-label="關閉對話">✕</button><b>👋 ${esc(r.name)}<small>${roleName}・${esc(where)}</small></b><p class="say" style="margin:2px 0 4px">${esc(line)}</p>
    <div class="bb">${mentor ? `<button class="btn" data-act="story" data-res="${r.id}">📖 聽故事</button><button class="btn" data-act="hint" data-res="${r.id}">💡 給提示</button>
      ${r.island === 'center' ? (finalUnlocked() ? '<button class="btn" data-act="quiz" data-mode="final" data-island="center">⚔️ 最終關卡</button>' : '<button class="btn" data-act="open" data-island="center">🏅 看島章</button>') : `<button class="btn" data-act="quiz" data-mode="challenge" data-island="${r.island}">⚔️ 接受挑戰</button>`}`
      : '<button class="btn" id="bb-more">💬 再聊聊</button>'}${tradeBtn(r)}</div>`;
  b.hidden = false;
  lastBubble = { x, y, res: r.id };
  placeBubble(x, y);
  b.querySelector('.x').addEventListener('click', hideBubble);
  const more = b.querySelector('#bb-more'); if (more) more.addEventListener('click', () => showBubbleFor(r, lastBubble.x, lastBubble.y));
}
export function showAnimal(kind, x, y) {
  const a = ANIMALS.find(z => z.id === kind); if (!a) return;
  const first = !state.animals[kind];
  if (first) { state.animals[kind] = true; save(); emit('progress'); }
  const b = $('#bubble');
  b.innerHTML = `<button class="x" aria-label="關閉對話">✕</button><b>${a.icon} ${esc(a.name)}</b><p style="margin:2px 0 4px">${esc(a.say)}</p>${first ? '<p class="small" style="color:#6a4a1a">📒 已記錄到收集圖鑑！</p>' : ''}`;
  b.hidden = false; lastBubble = { x, y, res: null };
  placeBubble(x, y);
  b.querySelector('.x').addEventListener('click', hideBubble);
}
export function placeBubble(x, y) {
  const b = $('#bubble'); if (b.hidden) return;
  lastBubble.x = x; lastBubble.y = y;
  const w = b.offsetWidth || 300, h = b.offsetHeight || 140;
  const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 64) + 6;
  b.style.left = Math.max(w / 2 + 6, Math.min(innerWidth - w / 2 - 6, x)) + 'px';
  b.style.top = Math.max(h + top, Math.min(innerHeight - 10, y)) + 'px';
}
export function hideBubble() { if ($('#bubble').hidden) return; $('#bubble').hidden = true; lastBubble.res = null; A.endTalk && A.endTalk(); }

/* ---------- 撿東西 ---------- */
export function pickedItem(itemId) {
  const it = item(itemId);
  addItem(itemId);
  toast(`撿到 ${it.icon} ${it.name}！（背包 ${bagCount()} 樣）`);
  const bag = $('#hud-bag'); bag.classList.remove('bump'); void bag.offsetWidth; bag.classList.add('bump');
}

/* ---------- 冒險證書（Canvas 產生，可下載 PNG、可列印） ---------- */
function certCanvas(name) {
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 850;
  const x = cv.getContext('2d'), L = levelOf(), d = new Date();
  const F = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  x.fillStyle = '#f7fbf0'; x.fillRect(0, 0, 1200, 850);
  x.strokeStyle = '#2a7d45'; x.lineWidth = 16; x.strokeRect(24, 24, 1152, 802);
  x.strokeStyle = '#c98a2a'; x.lineWidth = 4; x.strokeRect(52, 52, 1096, 746);
  // 葉子角飾
  [[100, 100, 0.8], [1100, 100, 2.35]].forEach(([px, py, r]) => { [-0.7, 0, 0.7].forEach((d, k) => { x.save(); x.translate(px, py); x.rotate(r + d); x.fillStyle = k === 1 ? '#4fa850' : '#2a7d45'; x.beginPath(); x.moveTo(-14, 0); x.quadraticCurveTo(22, -24, 58, 0); x.quadraticCurveTo(22, 24, -14, 0); x.fill(); x.strokeStyle = '#d8f0cc'; x.lineWidth = 2; x.beginPath(); x.moveTo(-10, 0); x.lineTo(50, 0); x.stroke(); x.restore(); }); });
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#6a4a1a'; x.font = `700 34px ${F}`; x.fillText(C.site.title, 600, 140);
  x.fillStyle = '#2a7d45'; x.font = `800 84px ${F}`; x.fillText('冒險證書', 600, 240);
  x.fillStyle = '#1e3326'; x.font = `400 30px ${F}`; x.fillText('恭喜冒險者', 600, 330);
  x.font = `800 64px ${F}`; x.fillText(name || '＿＿＿＿', 600, 410);
  x.strokeStyle = '#2a7d45'; x.lineWidth = 3; x.beginPath(); x.moveTo(380, 452); x.lineTo(820, 452); x.stroke();
  x.font = `400 30px ${F}`;
  x.fillText(`完成「${C.site.subtitle.replace('　', ' ')}」${C.site.world}冒險，通過最終關卡`, 600, 512);
  x.fillText(`冒險等級 Lv${L.lv} ${L.title}（${L.exp} EXP）　島章 ${stampCount()} / ${C.islands.length} 枚`, 600, 566);
  C.islands.forEach((i, k) => { const px = 420 + k * 120; x.fillStyle = state.stamps[i.id] ? i.color : '#cfdccb'; x.beginPath(); x.arc(px, 650, 40, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff'; x.font = `700 22px ${F}`; x.fillText(i.short.split(' ')[1], px, 650); });
  x.fillStyle = '#1e3326'; x.font = `400 26px ${F}`; x.textAlign = 'left';
  x.fillText(`阿豪自然　${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`, 90, 760);
  x.textAlign = 'right'; x.fillStyle = '#7a6a5a'; x.font = `400 20px ${F}`; x.fillText('本證書為學習紀錄，非官方認證', 1110, 770);
  return cv;
}
function openCert() {
  if (!certReady()) { toast(`集滿 ${rules().centerUnlockStamps} 枚島章，通過中央島的最終關卡，才能領證書`); return; }
  if (!state.cert && state.hero.name) { state.cert = state.hero.name; save(); }
  openModal(`<h2 id="modal-title" class="no-print">📜 冒險證書</h2>
    <p class="no-print"><label>要印在證書上的名字：<input class="cert-name" id="cn" value="${esc(state.cert)}" maxlength="20"></label></p>
    <img id="cert-img" class="cert-img" alt="冒險證書">
    <p class="small no-print">本證書為學習紀錄，非官方認證。</p>
    <div class="row-btns no-print"><a class="btn primary" id="c-dl" download="${esc(C.site.short)}_冒險證書.png">⬇ 下載 PNG</a><button class="btn" id="c-print">🖨 列印</button></div>`, true);
  const draw = () => { const url = certCanvas(state.cert).toDataURL('image/png'); $('#cert-img').src = url; $('#c-dl').href = url; };
  draw();
  $('#cn').addEventListener('input', e => { state.cert = e.target.value.trim(); save(); draw(); });
  $('#c-print').onclick = () => window.print();
}

/* ---------- 冒險者：建立、切換、等級、接關碼 ---------- */
export function maybeAskHero() {
  if (currentProfile() || pref('skipHero')) return;
  openCreateHero(true);
}
function openCreateHero(first) {
  let av = 0;
  openModal(`<h2 id="modal-title">🧭 ${first ? `歡迎來到${C.site.world}！` : '建立新的冒險者'}</h2>
    <p>建立冒險者，就能在島上走動、找課程導師挑戰、蓋島章、升等級。代號不用寫真實姓名。</p>
    <label class="small" for="hc-name">冒險者代號（2～12 個字）</label>
    <input class="search-in" id="hc-name" maxlength="12" autocomplete="off" placeholder="例如：雨林小豪">
    <p class="small" id="hc-msg" aria-live="polite"></p>
    <div class="avpick" role="radiogroup" aria-label="選擇造型">${C.avatars.map(a => `<button class="avcard ${a.id === 0 ? 'on' : ''}" role="radio" aria-checked="${a.id === 0}" data-av="${a.id}" style="--b:${a.body};--h:${a.hat}"><span class="avbig">${a.icon}</span><i></i>${esc(a.name)}</button>`).join('')}</div>
    <div class="row-btns"><button class="btn primary" id="hc-go">⚔️ 開始冒險</button><button class="btn" id="hc-skip">${first ? '先逛逛，不玩' : '取消'}</button></div>
    ${profileNames().length ? `<p class="small">這台裝置上已有冒險者：${profileNames().map(n => `<button class="chip" data-use="${esc(n)}">${esc(n)}</button>`).join(' ')}</p>` : ''}`);
  $$('#modal-body [data-av]').forEach(b => b.addEventListener('click', () => { av = Number(b.dataset.av); $$('#modal-body [data-av]').forEach(c => { c.classList.toggle('on', c === b); c.setAttribute('aria-checked', String(c === b)); }); }));
  $$('#modal-body [data-use]').forEach(b => b.addEventListener('click', () => { useProfile(b.dataset.use); closeModal(); toast(`歡迎回來，${b.dataset.use}！`); }));
  const go = () => {
    const n = $('#hc-name').value.trim();
    if (n.length < 2 || n.length > 12) { $('#hc-msg').textContent = '代號要 2～12 個字喔'; $('#hc-name').focus(); return; }
    const existed = profileNames().includes(n);
    useProfile(n, existed ? undefined : av); setPref('skipHero', false); closeModal();
    toast(existed ? `歡迎回來，${n}！` : `冒險者「${n}」出發！點任何一座島，就會沿著橋走過去。`);
  };
  $('#hc-go').onclick = go;
  $('#hc-name').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  $('#hc-skip').onclick = () => { if (first) { setPref('skipHero', true); toast('隨時可以按左上的 🧭 建立冒險者'); } closeModal(); };
  setTimeout(() => { const n = $('#hc-name'); if (n) n.focus(); }, 30);   // 視窗可能已經被關掉
}
function openHero() {
  if (!currentProfile()) { openCreateHero(false); return; }
  const L = levelOf(), pct = Math.round((L.exp - L.floor) / (L.next - L.floor) * 100), av = C.avatars[state.hero.av] || C.avatars[0];
  const others = profileNames().filter(n => n !== currentProfile());
  openModal(`<h2 id="modal-title">🧭 冒險者</h2>
    <div class="hero-row"><span class="hero-av" style="--b:${av.body}">${av.icon}</span>
      <div><b style="font-size:20px">${esc(state.hero.name)}</b><div class="small">${esc(av.name)}・目前在 ${esc(state.cur === 'center' ? C.center.name : byId[state.cur] ? byId[state.cur].short : '')}</div></div></div>
    <div class="avpick small-pick" role="radiogroup" aria-label="換造型">${C.avatars.map(a => `<button class="avcard ${a.id === state.hero.av ? 'on' : ''}" role="radio" aria-checked="${a.id === state.hero.av}" data-av="${a.id}" style="--b:${a.body};--h:${a.hat}"><span class="avbig">${a.icon}</span>${esc(a.name)}</button>`).join('')}</div>
    <div class="sec"><h3>⭐ Lv${L.lv} ${esc(L.title)}</h3>
      <div class="xpbar"><i style="width:${pct}%"></i></div>
      <p class="small">${L.exp} EXP，再 ${L.next - L.exp} EXP 升到 Lv${L.lv + 1}。經驗值由作答紀錄算出來：</p>
      <table class="prog"><tbody>${expParts().map(p => `<tr><td>${esc(p.k)}</td><td>${p.n} 次 × ${p.each}</td><td><b>${p.n * p.each}</b></td></tr>`).join('')}</tbody></table></div>
    <div class="sec"><h3>🏅 島章護照 ${stampCount()}/${C.islands.length}</h3>
      <div class="passport">${C.islands.map(i => `<button class="stamp ${state.stamps[i.id] ? 'on' : ''}" style="--c:${i.color}" data-act="open" data-island="${i.id}"><span>${state.stamps[i.id] ? '🏅' : '⚪'}</span>${esc(i.short)}</button>`).join('')}</div></div>
    <div class="sec"><h3>🔑 接關碼</h3>
      <p class="small">換電腦或手機時，把接關碼貼到新裝置就能接著玩。接關碼只是方便換裝置，<b>不是防作弊</b>；清除瀏覽器資料會刪掉這台裝置上的存檔，記得先複製接關碼。</p>
      <p class="code-box" id="h-code">${esc(makeCode())}</p>
      <div class="row-btns"><button class="btn" id="h-copy">📋 複製接關碼</button><button class="btn" id="h-score">📊 複製我的成績</button><button class="btn" id="h-exp">⬇ 匯出存檔（JSON）</button>
        <label class="btn" for="h-file">⬆ 匯入存檔<input type="file" id="h-file" accept=".json,application/json" hidden></label></div>
      <label class="small" for="h-in">貼上接關碼：</label>
      <div class="row-btns"><input class="search-in" id="h-in" placeholder="${esc(C.site.code)}ISLE1.xxxx.xxxxxxxx" autocomplete="off" style="flex:1;min-width:200px"><button class="btn primary" id="h-load">讀取</button></div>
      <p class="demo-out" id="h-msg" aria-live="polite"></p></div>
    <div class="sec"><h3>👥 換人玩</h3><p class="small">同一台電腦可以有好幾位冒險者，各自的存檔互不影響。</p>
      <div class="row-btns">${others.map(n => `<button class="btn" data-use="${esc(n)}">切換到「${esc(n)}」</button>`).join('')}<button class="btn" id="h-new">＋ 新冒險者</button><button class="btn" id="h-guest">改用訪客</button></div></div>`);
  $$('#modal-body [data-av]').forEach(b => b.addEventListener('click', () => { state.hero.av = Number(b.dataset.av); save(); emit('profile'); renderHud(); openHero(); }));
  $$('#modal-body [data-use]').forEach(b => b.addEventListener('click', () => { useProfile(b.dataset.use); toast(`切換到「${b.dataset.use}」`); openHero(); }));
  $('#h-new').onclick = () => openCreateHero(false);
  $('#h-guest').onclick = () => { leaveProfile(); closeModal(); toast('已改用訪客模式（冒險者的存檔還在）'); };
  const copy = (txt, ok) => {
    const done = () => toast(ok);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => fallbackCopy(txt, done));
    else fallbackCopy(txt, done);
  };
  $('#h-copy').onclick = () => copy(makeCode(), '接關碼已複製 ✔');
  $('#h-score').onclick = () => copy(scoreText(), '成績已複製，可以貼給老師 ✔');
  $('#h-exp').onclick = () => download(`${C.site.short}_${state.hero.name || '存檔'}.json`, exportJSON(), 'application/json');
  $('#h-file').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { const err = importJSON(t); if (err) $('#h-msg').textContent = '✘ ' + err; else { toast('存檔匯入成功 🎉'); openHero(); } });
  });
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
