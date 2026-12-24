// RPG：冒險者、經驗值、等級、島章、接關碼
import { state, save, emit, toast, islandDone } from './store.js';

export const LEVELS = [
  [0, '觀星新手'], [80, '望遠鏡學徒'], [180, '行星導遊'], [320, '四季觀測員'], [480, '月相解讀師'], [680, '宇宙大師']
];
export const AVATARS = ['🧑‍🚀', '🧑‍🔬', '👽', '🤖', '🐰', '🦊', '🐼', '🦉'];
export const REWARD = { visit: 5, ws: 20, demo: 20, badge: 30, card: 10, talk: 5, question: 5, center: 100 };

let C = null;
export function initRPG(content) {
  C = content;
  state.hero = state.hero || { name: '', av: 0 };
  state.exp = state.exp || 0;
  state.got = state.got || {};
  state.right = state.right || {};
}

export function levelOf(exp) {
  let i = 0; while (i + 1 < LEVELS.length && exp >= LEVELS[i + 1][0]) i++;
  const next = LEVELS[i + 1];
  return { lv: i + 1, title: LEVELS[i][1], floor: LEVELS[i][0], next: next ? next[0] : null };
}

function add(n, why) {
  const before = levelOf(state.exp).lv;
  state.exp += n; save();
  const L = levelOf(state.exp);
  if (L.lv > before) toast(`⬆️ 升級！Lv${L.lv} ${L.title}（+${n} EXP ${why}）`);
  else toast(`✨ +${n} EXP　${why}`);
  if (!state.hero.name && state.exp >= 20 && !state.got.nudge) { state.got.nudge = 1; save(); setTimeout(() => toast('按上方 🧭 建立你的冒險者，記錄等級和接關碼！'), 2800); }
  emit('progress');
}
// 一次性獎勵：key 沒拿過才給
export function grant(key, n, why) {
  if (state.got[key]) return false;
  state.got[key] = 1; add(n, why); return true;
}
let quizLv = 1;
export function quizStart() { quizLv = levelOf(state.exp).lv; }
export function answerRight(qid) {
  if (state.right[qid]) return false;
  state.right[qid] = 1; state.exp += REWARD.question; save(); return true;
}
export function flushQuiz(n) {
  if (!n) return;
  const L = levelOf(state.exp);
  toast(L.lv > quizLv ? `⬆️ 升級！Lv${L.lv} ${L.title}（新答對 ${n} 題 +${n * REWARD.question} EXP）` : `✨ 新答對 ${n} 題，+${n * REWARD.question} EXP`);
  emit('progress');
}

// 島章：一座島四項都完成
export function badges() { return C.islands.filter(i => islandDone(i.id)).map(i => i.id); }
export function checkBadges() {
  C.islands.forEach(i => { if (islandDone(i.id)) grant('badge:' + i.id, REWARD.badge, `拿到「${i.short}」島章 🏅`); });
}

/* ---------- 接關碼 ---------- */
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
function residents() {
  return [...C.center.residents, C.center.courier, ...C.islands.flatMap(i => i.residents)].map(r => r.id);
}
function fields() {
  const ids = C.islands.map(i => i.id), cards = Object.keys(C.cards), res = residents();
  return [
    ...ids.map(id => [1, () => +!!state.visited[id], v => { if (v) state.visited[id] = true; }]),
    ...ids.map(id => [1, () => +!!(state.ws[id] && state.ws[id].done), v => { if (v) state.ws[id] = Object.assign({ answers: [] }, state.ws[id], { done: true }); }]),
    ...ids.map(id => [1, () => +!!state.demo[id], v => { if (v) state.demo[id] = true; }]),
    ...ids.map(id => [4, () => Math.min(15, state.quiz[id] || 0), v => { if (v && (state.quiz[id] || 0) < v) state.quiz[id] = v; }]),
    [4, () => Math.min(15, state.quiz.center || 0), v => { if (v && (state.quiz.center || 0) < v) state.quiz.center = v; }],
    ...cards.map(k => [1, () => +!!state.cards[k], v => { if (v) state.cards[k] = true; }]),
    ...res.map(r => [1, () => +!!state.got['talk:' + r], v => { if (v) state.got['talk:' + r] = 1; }]),
    [3, () => state.hero.av & 7, v => { state.hero.av = v; }],
    [14, () => Math.min(16383, state.exp), v => { if (v > state.exp) state.exp = v; }]
  ];
}
function crc8(n) { let c = 0x5a; for (let k = 0; k < 12; k++) { c ^= Number((n >> BigInt(k * 8)) & 255n); for (let j = 0; j < 8; j++) c = c & 128 ? ((c << 1) ^ 0x07) & 255 : (c << 1) & 255; } return c; }
export function makeCode() {
  let n = 0n, bits = 0;
  fields().forEach(([w, get]) => { n |= BigInt(get()) << BigInt(bits); bits += w; });
  n |= BigInt(crc8(n)) << BigInt(bits); bits += 8;
  let s = '';
  for (let k = 0; k < Math.ceil(bits / 5); k++) s += ABC[Number((n >> BigInt(k * 5)) & 31n)];
  return (C.site.code || 'C7') + '-' + s.match(/.{1,4}/g).join('-');
}
export function readCode(code) {
  const pre = C.site.code || 'C7';
  let s = String(code || '').toUpperCase().replace(/[\s\-－—]/g, '');
  if (!s.startsWith(pre)) return '接關碼要以「' + pre + '-」開頭';
  s = s.slice(pre.length);
  const F = fields(), bits = F.reduce((a, f) => a + f[0], 0);
  if (s.length !== Math.ceil((bits + 8) / 5)) return '接關碼長度不對，再檢查一次';
  let n = 0n;
  for (let k = 0; k < s.length; k++) { const v = ABC.indexOf(s[k]); if (v < 0) return `看不懂的字：${s[k]}`; n |= BigInt(v) << BigInt(k * 5); }
  const body = n & ((1n << BigInt(bits)) - 1n), sum = Number((n >> BigInt(bits)) & 255n);
  if (crc8(body) !== sum) return '接關碼有打錯的地方，再檢查一次';
  let b = 0;
  F.forEach(([w, , set]) => { set(Number((body >> BigInt(b)) & ((1n << BigInt(w)) - 1n))); b += w; });
  // 重建一次性獎勵紀錄，避免重複加經驗值
  C.islands.forEach(i => {
    if (state.visited[i.id]) state.got['visit:' + i.id] = 1;
    if (state.ws[i.id] && state.ws[i.id].done) state.got['ws:' + i.id] = 1;
    if (state.demo[i.id]) state.got['demo:' + i.id] = 1;
    if (islandDone(i.id)) state.got['badge:' + i.id] = 1;
  });
  Object.keys(state.cards).forEach(k => state.got['card:' + k] = 1);
  if ((state.quiz.center || 0) >= 10) state.got.center = 1;
  save(); emit('progress');
  return '';
}

export function scoreText() {
  const L = levelOf(state.exp), b = badges().length;
  const lines = [
    `【${C.site.short}】${state.hero.name || '（未命名冒險者）'}`,
    `等級：Lv${L.lv} ${L.title}（${state.exp} EXP）`,
    `島章：${b}/${C.islands.length}`,
    ...C.islands.map(i => `${i.short}：測驗最佳 ${state.quiz[i.id] != null ? state.quiz[i.id] + '/' + Math.min(10, i.quiz.length) : '未測'}${islandDone(i.id) ? ' 🏅' : ''}`),
    `跨課總複習：${state.quiz.center != null ? state.quiz.center + '/12' : '未測'}`,
    `接關碼：${makeCode()}`
  ];
  return lines.join('\n');
}
