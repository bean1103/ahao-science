// 共用狀態：存在瀏覽器 localStorage（讀寫都包 try/catch，被封鎖時仍可正常使用）
const KEY = 'ahao-g9c7-island-v1';

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
}

export const state = Object.assign({
  visited: {},      // { islandId: true } 看過內容
  ws: {},           // { islandId: { answers: [..], done: true } } 學習單
  demo: {},         // { islandId: true } 玩過動手玩
  quiz: {},         // { islandId|'center': 最佳答對題數 }
  bag: {},          // { itemId: 數量 }
  taken: {},        // { pickupId: 撿起的時間 ms }（一段時間後會再長出來）
  cards: {},        // { cardId: true } 已換到的知識卡
  cert: '',         // 證書上的名字
  hero: { name: '', av: 0 },  // 冒險者
  exp: 0,           // 經驗值
  got: {},          // 拿過的一次性獎勵
  right: {},        // 答對過的題目 id
  theme: 'auto',    // auto | 晨光 | 海霧 | 夜海
  timeMode: 'auto', // auto | realtime | day | dusk | night
  reduced: false
}, read());

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 忽略 */ }
}
export function resetProgress() {
  Object.assign(state, { visited: {}, ws: {}, demo: {}, quiz: {}, bag: {}, taken: {}, cards: {}, cert: '', hero: { name: '', av: 0 }, exp: 0, got: {}, right: {} });
  save(); emit('progress');
}

const subs = {};
export function on(name, fn) { (subs[name] = subs[name] || []).push(fn); }
export function emit(name, data) { (subs[name] || []).forEach(fn => { try { fn(data); } catch (e) { console.error(e); } }); }

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
let toastTimer;
export function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
export function prefersReduced() {
  return state.reduced || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/* ---------- 進度 ---------- */
const quizN = {};   // 每島測驗題數（最多 10 題），答對八成算通過
export const setQuizN = (id, n) => { quizN[id] = Math.min(10, n); };
export const quizNOf = id => quizN[id] || 10;
export const passOf = id => Math.ceil(quizNOf(id) * 0.8);
export function islandSteps(id) {
  return {
    read: !!state.visited[id],
    ws: !!(state.ws[id] && state.ws[id].done),
    demo: !!state.demo[id],
    quiz: (state.quiz[id] || 0) >= passOf(id)
  };
}
export function islandDone(id) { const s = islandSteps(id); return s.read && s.ws && s.demo && s.quiz; }
export function mark(kind, id, val) {
  if (kind === 'visited' || kind === 'demo') { if (state[kind][id]) return; state[kind][id] = true; }
  else if (kind === 'quiz') { if (state.quiz[id] != null && state.quiz[id] >= val) return; state.quiz[id] = val; }
  save(); emit('progress');
}

/* ---------- 背包與交易 ---------- */
export function bagCount() { return Object.values(state.bag).reduce((a, b) => a + b, 0); }
export function addItem(id, n = 1) { state.bag[id] = (state.bag[id] || 0) + n; save(); emit('progress'); }
export function takeItem(id, n = 1) {
  if ((state.bag[id] || 0) < n) return false;
  state.bag[id] -= n; if (!state.bag[id]) delete state.bag[id];
  save(); emit('progress'); return true;
}
export function giveCard(id) { if (state.cards[id]) return false; state.cards[id] = true; save(); emit('progress'); return true; }
