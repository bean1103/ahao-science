// 共用狀態：存在瀏覽器 localStorage（讀寫都包 try/catch，被封鎖時仍可正常使用）
// 以冒險者代號區分存檔：同一台電腦可以多人輪流玩；沒建立冒險者時用「訪客」存檔。
const KEY = 'ahao-g8-2-c2-island-v1';
const PREF_KEYS = ['theme', 'timeMode', 'reduced'];

function blank() {
  return {
    visited: {},      // { islandId: true } 登島（看過內容）
    ws: {},           // { islandId: { answers: [..], done: true } } 學習單
    demo: {},         // { islandId: true } 完成動手玩
    best: {},         // { islandId|'center'|'final': 最佳答對題數 }
    right: {},        // { 題目 id: 1 } 答對過的題目
    repeat: 0,        // 已答對過的題目又答對的次數（每次 +2 EXP）
    stamps: {},       // { islandId: true } 島章（課程導師挑戰過關）
    trades: {},       // { residentId: true } 和居民交換過
    cards: {},        // { cardId: true } 知識卡
    animals: {},      // { animalId: true } 圖鑑裡見過的動物
    bag: null,        // { itemId: 數量 }（null＝還沒發起始燈籠）
    taken: {},        // { pickupId: 撿起的時間 ms }
    cur: 'center',    // 冒險者目前所在的島
    hero: { name: '', av: 0 },
    cert: '',         // 證書上的名字
    got: {}           // 其他一次性紀錄（提示、最終關卡通過）
  };
}

function readRoot() {
  try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && typeof r === 'object') return r; } catch (e) { /* 忽略 */ }
  return {};
}
const root = Object.assign({ cur: '', profiles: {}, guest: null, prefs: {} }, readRoot());
root.profiles = root.profiles || {}; root.prefs = root.prefs || {};

export const state = {};
function load(data) {
  Object.keys(state).forEach(k => { if (!PREF_KEYS.includes(k)) delete state[k]; });
  Object.assign(state, blank(), data || {});
  state.hero = Object.assign({ name: '', av: 0 }, state.hero || {});
}
Object.assign(state, { theme: 'auto', timeMode: 'auto', reduced: false });
PREF_KEYS.forEach(k => { if (root.prefs[k] != null) state[k] = root.prefs[k]; });
load(root.cur && root.profiles[root.cur] ? root.profiles[root.cur] : root.guest);

export function save() {
  const s = {};
  Object.keys(state).forEach(k => { if (PREF_KEYS.includes(k)) root.prefs[k] = state[k]; else s[k] = state[k]; });
  if (root.cur) root.profiles[root.cur] = s; else root.guest = s;
  try { localStorage.setItem(KEY, JSON.stringify(root)); } catch (e) { /* 忽略 */ }
}
export function pref(k) { return root.prefs[k]; }
export function setPref(k, v) { root.prefs[k] = v; save(); }
export function profileNames() { return Object.keys(root.profiles); }
export function currentProfile() { return root.cur; }
export function saveData() { const s = {}; Object.keys(state).forEach(k => { if (!PREF_KEYS.includes(k)) s[k] = state[k]; }); return JSON.parse(JSON.stringify(s)); }
// 建立或切換冒險者：第一次建立時，把訪客時玩的進度帶過去
export function useProfile(name, av) {
  save();
  if (!root.profiles[name]) {
    const base = root.cur ? blank() : (root.guest || blank());
    root.profiles[name] = Object.assign({}, base, { hero: { name, av: av || 0 } });
    if (!root.cur) root.guest = null;
  }
  root.cur = name;
  load(root.profiles[name]);
  if (av != null) state.hero.av = av;
  state.hero.name = name;
  save(); emit('progress'); emit('profile');
}
export function leaveProfile() { save(); root.cur = ''; load(root.guest); save(); emit('progress'); emit('profile'); }
export function replaceSave(data) {     // 接關碼／JSON 檔匯入：寫進目前的存檔
  load(Object.assign(blank(), data));
  if (data.hero && data.hero.name && data.hero.name !== root.cur) {
    if (root.cur) delete root.profiles[root.cur];
    root.cur = data.hero.name;
  }
  save(); emit('progress'); emit('profile');
}
export function resetProgress() {
  const hero = Object.assign({}, state.hero);
  load(blank()); state.hero = hero; save(); emit('progress');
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
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}
export function prefersReduced() {
  return state.reduced || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/* ---------- 進度（課程群島：內容、學習單、動手玩、島章） ---------- */
export function islandSteps(id) {
  return {
    read: !!state.visited[id],
    ws: !!(state.ws[id] && state.ws[id].done),
    demo: !!state.demo[id],
    quiz: !!state.stamps[id]
  };
}
export function islandDone(id) { const s = islandSteps(id); return s.read && s.ws && s.demo && s.quiz; }
export function mark(kind, id, val) {
  if (kind === 'visited' || kind === 'demo') { if (state[kind][id]) return false; state[kind][id] = true; }
  else if (kind === 'best') { if (state.best[id] != null && state.best[id] >= val) return false; state.best[id] = val; }
  save(); emit('progress'); return true;
}

/* ---------- 背包 ---------- */
let START = {};
export function setStartBag(b) { START = b || {}; ensureBag(); }
export function ensureBag() { if (!state.bag) { state.bag = Object.assign({}, START); save(); } }
export function bagCount() { return Object.values(state.bag || {}).reduce((a, b) => a + b, 0); }
export function addItem(id, n = 1) { ensureBag(); state.bag[id] = (state.bag[id] || 0) + n; save(); emit('progress'); }
export function takeItem(id, n = 1) {
  ensureBag();
  if ((state.bag[id] || 0) < n) return false;
  state.bag[id] -= n; if (!state.bag[id]) delete state.bag[id];
  save(); emit('progress'); return true;
}
export function clearBag() { state.bag = {}; save(); emit('progress'); }
export function giveCard(id) { if (state.cards[id]) return false; state.cards[id] = true; save(); emit('progress'); return true; }
