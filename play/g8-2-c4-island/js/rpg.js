// RPG：經驗值與等級（一律由作答紀錄推算）、島章、接關碼、JSON 匯出匯入
import { state, save, emit, toast, saveData, replaceSave } from './store.js';

let C = null, R = null;
export function initRPG(content) { C = content; R = C.rpgRules; }
export const rules = () => R;

/* ---------- 經驗值：不存總分，每次從紀錄算出來 ---------- */
export function expParts() {
  const n = o => Object.keys(o || {}).length;
  const islandIds = C.islands.map(i => i.id);
  const visits = islandIds.filter(id => state.visited[id]).length;
  const stamps = islandIds.filter(id => state.stamps[id]).length;
  return [
    { k: '第一次登島', n: visits, each: R.firstVisit },
    { k: '題目第一次答對', n: n(state.right), each: R.firstCorrect },
    { k: '答對過的題目再答對', n: state.repeat || 0, each: R.repeatCorrect },
    { k: '島嶼第一次過關（島章）', n: stamps, each: R.firstClear },
    { k: '和居民第一次交換', n: n(state.trades), each: R.trade }
  ];
}
export function exp() { return expParts().reduce((a, p) => a + p.n * p.each, 0); }
export function levelFloor(lv) {        // Lv1＝0、Lv2＝30…Lv5＝250，之後每級 +120
  const L = R.levels;
  return lv <= L.length ? L[lv - 1] : L[L.length - 1] + (lv - L.length) * R.levelStep;
}
export function levelOf(x = exp()) {
  let lv = 1; while (x >= levelFloor(lv + 1)) lv++;
  const t = R.titles, title = t[Math.min(lv, t.length) - 1] + (lv > t.length ? ` ${lv - t.length + 1}` : '');
  return { lv, title, floor: levelFloor(lv), next: levelFloor(lv + 1), exp: x };
}
// 包住一個會改變紀錄的動作：算出前後差多少 EXP，升級就跳出鼓勵
let onLevelUp = () => {};
export function setLevelUpHandler(fn) { onLevelUp = fn; }
export function track(fn, why) {
  const b = levelOf();
  const r = fn();
  const a = levelOf(), d = a.exp - b.exp;
  if (d > 0) {
    if (a.lv > b.lv) onLevelUp(a, d, why);
    else if (why) toast(`✨ +${d} EXP　${why}`);
  }
  emit('progress');
  return { gained: d, r };
}

/* ---------- 作答 ---------- */
// 回傳這一題得到的 EXP（作答紀錄只記：答對過哪些題、再答對幾次）
export function answer(qid, ok) {
  if (!ok) return 0;
  if (state.right[qid]) { state.repeat = (state.repeat || 0) + 1; save(); return R.repeatCorrect; }
  state.right[qid] = 1; save(); return R.firstCorrect;
}
export function stampCount() { return C.islands.filter(i => state.stamps[i.id]).length; }
export function finalUnlocked() { return stampCount() >= R.centerUnlockStamps; }
export function certReady() { return !!state.got.final; }

/* ---------- 接關碼：存檔 → JSON → base64，加前綴與校驗碼 ---------- */
const PRE = () => (C.site.code || 'ISLE') + 'ISLE1';
function b64(s) { return btoa(unescape(encodeURIComponent(s))); }
function unb64(s) { return decodeURIComponent(escape(atob(s))); }
function sum(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36).slice(-4).toUpperCase().padStart(4, '0'); }
function pack() {
  const d = saveData();
  const ids = C.islands.map(i => i.id), on = o => ids.map((id, k) => o && o[id] ? k : -1).filter(k => k >= 0);
  return {
    v: 1, n: d.hero.name || '', a: d.hero.av || 0, c: d.cur,
    vi: on(d.visited), st: on(d.stamps), de: on(d.demo),
    ws: on(Object.fromEntries(Object.entries(d.ws || {}).map(([k, v]) => [k, v && v.done]))),
    b: d.best, r: Object.keys(d.right).map(Number), rp: d.repeat || 0,
    t: Object.keys(d.trades), k: Object.keys(d.cards), an: Object.keys(d.animals), bag: d.bag || {}, f: d.got.final ? 1 : 0, ce: d.cert || ''
  };
}
function unpack(p) {
  const ids = C.islands.map(i => i.id), set = arr => Object.fromEntries((arr || []).filter(k => ids[k]).map(k => [ids[k], true]));
  const ws = {}; (p.ws || []).forEach(k => { if (ids[k]) ws[ids[k]] = { answers: (state.ws[ids[k]] || {}).answers || [], done: true }; });
  const okKey = (arr, src) => (arr || []).filter(k => src[k]);
  return {
    hero: { name: String(p.n || '').slice(0, 12), av: Math.max(0, Math.min(2, p.a | 0)) },
    cur: ids.includes(p.c) ? p.c : 'center',
    visited: set(p.vi), stamps: set(p.st), demo: set(p.de), ws,
    best: Object.fromEntries(Object.entries(p.b || {}).filter(([k, v]) => (ids.includes(k) || k === 'center' || k === 'final') && Number.isFinite(v)).map(([k, v]) => [k, Math.max(0, Math.min(20, v | 0))])),
    right: Object.fromEntries((p.r || []).filter(Number.isFinite).map(q => [q, 1])),
    repeat: Math.max(0, p.rp | 0),
    trades: Object.fromEntries(okKey(p.t, residentMap()).map(k => [k, true])),
    cards: Object.fromEntries(okKey(p.k, C.cards).map(k => [k, true])),
    animals: Object.fromEntries((p.an || []).filter(a => /^[a-z]+$/.test(a)).map(a => [a, true])),
    bag: Object.fromEntries(Object.entries(p.bag || {}).filter(([k, v]) => C.items.some(i => i.id === k) && v > 0).map(([k, v]) => [k, Math.min(99, v | 0)])),
    got: p.f ? { final: 1 } : {}, cert: String(p.ce || '').slice(0, 20), taken: {}
  };
}
function residentMap() {
  const m = {};
  [C.center.mentor, ...C.center.residents, ...C.center.couriers, ...C.islands.flatMap(i => [i.mentor, ...i.residents])].forEach(r => m[r.id] = r);
  return m;
}
export function makeCode() { const body = b64(JSON.stringify(pack())); return `${PRE()}.${sum(body)}.${body}`; }
export function readCode(code) {
  const s = String(code || '').replace(/\s+/g, '');
  if (!s) return '請先貼上接關碼';
  const parts = s.split('.');
  if (parts[0] !== PRE()) return `接關碼要以「${PRE()}.」開頭，可能是別的網站的代碼`;
  if (parts.length !== 3 || !parts[2]) return '接關碼不完整，請確認整串都有複製到';
  if (sum(parts[2]) !== parts[1]) return '接關碼有字打錯或少了一段，請重新複製';
  let p;
  try { p = JSON.parse(unb64(parts[2])); } catch (e) { return '接關碼的內容讀不出來，請重新複製'; }
  if (!p || p.v !== 1) return '這個接關碼的版本不對';
  replaceSave(unpack(p));
  return '';
}
export function exportJSON() { return JSON.stringify({ site: C.site.code, v: 1, save: pack() }, null, 1); }
export function importJSON(text) {
  let o; try { o = JSON.parse(text); } catch (e) { return '這個檔案不是正確的存檔（JSON 格式錯誤）'; }
  if (!o || o.site !== C.site.code || !o.save || o.save.v !== 1) return '這個檔案不是這座島的存檔';
  try { replaceSave(unpack(o.save)); } catch (e) { return '存檔內容有問題，無法讀取'; }
  return '';
}

export function scoreText() {
  const L = levelOf(), ids = C.islands;
  return [
    `【${C.site.title}】冒險者：${state.hero.name || '（訪客）'}`,
    `等級：Lv${L.lv} ${L.title}（${L.exp} EXP）`,
    `島章：${stampCount()}/${ids.length}`,
    ...ids.map(i => `${i.short}：挑戰 ${state.stamps[i.id] ? '過關 🏅' : '未過關'}・練習最佳 ${state.best[i.id] != null ? state.best[i.id] + ' 題' : '未練習'}`),
    `最終關卡：${state.got.final ? '通過 🎉' : '未通過'}`,
    `跨課總複習：${state.best.center != null ? state.best.center + '/12' : '未測'}`
  ].join('\n');
}
