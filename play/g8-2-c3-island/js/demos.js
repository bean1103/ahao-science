// 動手玩：四個小實驗（純 Canvas，不需要 WebGL）
// 每個 demo(host, done) 把畫面畫進 host；學生完成全部任務時呼叫 done()；回傳 cleanup()。
import { esc, prefersReduced } from './store.js';

const TAU = Math.PI * 2;
const INK = '#1f2a33', DIM = '#5a6b78', BG = '#fbfdff', LINE = '#33424e';
const RED = '#d6402f', BLUE = '#2f6fd0', GOLD = '#e8a92c', OK = '#2a9446';
const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';

function pen(cv, w, h) {
  cv.width = w * 2; cv.height = h * 2;
  const x = cv.getContext('2d'); x.scale(2, 2);
  return x;
}
function text(x, s, px, py, size = 13, col = INK, align = 'center', bold = false) {
  x.fillStyle = col; x.font = `${bold ? '700 ' : ''}${size}px ${FONT}`; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(s, px, py);
}
function clear(x, w, h) { x.fillStyle = BG; x.fillRect(0, 0, w, h); }
const disc = (x, px, py, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); };
function rrect(x, px, py, w, h, r, fill, stroke, lw = 2) {
  x.beginPath(); x.roundRect ? x.roundRect(px, py, w, h, r) : x.rect(px, py, w, h);
  if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); }
}
const missionHtml = list => `<ul class="missions">${list.map((m, k) => `<li data-m="${k}"><span class="mk">○</span> ${m.t}</li>`).join('')}</ul>`;
function missionKit(host, list, outSel, done) {
  const got = list.map(() => false);
  return {
    got,
    check(s) {
      list.forEach((m, k) => {
        if (got[k] || !m.ok(s)) return;
        got[k] = true;
        const li = host.querySelector(`.missions [data-m="${k}"]`); if (li) { li.classList.add('ok'); li.querySelector('.mk').textContent = '✔'; }
        const all = got.every(Boolean);
        host.querySelector(outSel).textContent = `✔ ${m.say}` + (all ? `　🎉 ${list.length} 個任務全部完成！` : '');
        if (all) done();
      });
    }
  };
}
// 動畫迴圈（減少動態時只畫靜態畫面）
function loop(draw) {
  let raf = 0, alive = true, t0 = performance.now();
  const f = now => { if (!alive) return; draw((now - t0) / 1000); if (!prefersReduced()) raf = requestAnimationFrame(f); };
  raf = requestAnimationFrame(f);
  return { kick() { if (prefersReduced()) draw((performance.now() - t0) / 1000); }, stop() { alive = false; cancelAnimationFrame(raf); } };
}

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function path(x, pts, col, w) { x.strokeStyle = col; x.lineWidth = w; x.lineJoin = x.lineCap = 'round'; x.beginPath(); pts.forEach((p, k) => k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }
function along(pts, u) {      // 沿折線取點，u＝0～1
  const L = pts.slice(1).map((p, k) => Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]));
  let d = u * L.reduce((a, b) => a + b, 0);
  for (let k = 0; k < L.length; k++) { if (d <= L[k]) return [lerp(pts[k][0], pts[k + 1][0], d / L[k]), lerp(pts[k][1], pts[k + 1][1], d / L[k])]; d -= L[k]; }
  return pts[pts.length - 1];
}
const setOn = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); };

const spill = (x, pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach((p, k) => k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); };
function hash(k) { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); }   // 固定的亂數，畫顆粒用

const f1 = v => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? '0' : String(r).replace('-', '－'); };
const sg = v => (v > 0 ? '＋' : '') + f1(v);
function arrow(x, x1, y1, x2, y2, col, w = 3) {
  const a = Math.atan2(y2 - y1, x2 - x1), h = 5 + w * 1.6;
  x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'butt'; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2 - Math.cos(a) * h * 0.8, y2 - Math.sin(a) * h * 0.8); x.stroke();
  x.fillStyle = col; x.beginPath(); x.moveTo(x2, y2); x.lineTo(x2 - Math.cos(a - 0.45) * h, y2 - Math.sin(a - 0.45) * h); x.lineTo(x2 - Math.cos(a + 0.45) * h, y2 - Math.sin(a + 0.45) * h); x.closePath(); x.fill();
}
const ask = (host, out, name, right, okFn, hint, update) => {      // 小問題：答對才算完成，答錯給提示
  host.querySelectorAll(`[data-${name}]`).forEach(b => b.addEventListener('click', () => { if (b.dataset[name] === right) { okFn(); setOn(b, true); } else host.querySelector(out).textContent = '✘ ' + hint; update(); }));
};


const chips = (name, list, label) => `<div class="scen" role="group" aria-label="${label}">${list.map(([v, n]) => `<button class="chip" data-${name}="${v}">${n}</button>`).join('')}</div>`;
function glow(x, px, py, r, rgb, a) { const g = x.createRadialGradient(px, py, 2, px, py, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
const table = (heads, rows) => `<table style="width:100%;border-collapse:collapse;font-size:14px;text-align:center"><tr>${heads.map(h => `<th style="padding:5px;border-bottom:2px solid var(--line)">${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(z => `<td style="padding:5px;border-bottom:1px solid var(--line)">${z}</td>`).join('')}</tr>`).join('')}</table>`;
const mark = (host, list) => list.forEach(([n, v]) => host.querySelectorAll(`[data-${n}]`).forEach(b => setOn(b, b.dataset[n] === v)));
const IONC = { 'H⁺': '#d6402f', 'Na⁺': '#8a5ac0', 'Cl⁻': '#2a9446', 'OH⁻': '#2f6fd0', 'CH₃COO⁻': '#b07a1e' };
function ionBall(x, s, px, py, r = 13) {      // 寫著離子符號的小球
  disc(x, px, py, r, IONC[s] || '#7d8a96'); x.strokeStyle = 'rgba(30,45,60,.45)'; x.lineWidth = 1.2; x.beginPath(); x.arc(px, py, r, 0, TAU); x.stroke(); text(x, s, px, py + 0.5, s.length > 4 ? r * 0.52 : s.length > 2 ? r * 0.82 : r, '#fff', 'center', true);
}
// 廣用指示劑的顏色：pH 0～14
const PHC = ['#d7263d', '#e8453c', '#f0692f', '#f58f2a', '#f8b62c', '#f2d43a', '#c5d64a', '#5fb85a', '#3fae8a', '#3a9fb8', '#3f86d0', '#4a68cc', '#5a50c0', '#6a3fb0', '#5a2c94'];
const mix = (a, b, u) => { const p = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, k) => Math.round(lerp(v, B[k], u))).join(',')})`; };
const phColor = v => { const k = clamp(Math.floor(v), 0, 13); return mix(PHC[k], PHC[k + 1], clamp(v - k, 0, 1)); };

/* ========== 3-1 導電測試：燈泡會不會亮 ========== */
// lit：亮度；cat／ani：離子；mol：不會解離的分子
const SUB = {
  water: { n: '純水', lit: 0, why: '水只解離一點點，離子太少，燈泡不會亮', kind: '－' },
  sugar: { n: '糖水', lit: 0, mol: '糖', why: '糖溶在水裡還是分子，沒有離子', kind: '非電解質' },
  solid: { n: '食鹽固體', lit: 0, solid: true, why: '離子緊密結合，不能自由移動', kind: '（溶於水才測得出來）' },
  salt: { n: '食鹽水', lit: 1, cat: 'Na⁺', ani: 'Cl⁻', cnt: 5, why: 'NaCl→Na⁺＋Cl⁻，離子可以自由移動', kind: '電解質（強）' },
  hcl: { n: '鹽酸', lit: 1, cat: 'H⁺', ani: 'Cl⁻', cnt: 5, why: 'HCl 幾乎完全解離，離子很多', kind: '電解質（強）' },
  vin: { n: '醋酸', lit: 0.32, cat: 'H⁺', ani: 'CH₃COO⁻', cnt: 1, mol: '醋酸', why: '只有部分解離，離子比較少，燈泡比較暗', kind: '電解質（弱）' }
};
const IO_MISSIONS = [
  { t: '六種東西都接上電路測試', ok: s => s.seen.size === 6, say: '食鹽水、鹽酸、醋酸會導電。溶在水裡會解離出離子的化合物，就是電解質。' },
  { t: '回答：通電後，陽離子往哪一極移動？', ok: s => s.pole, say: '陽離子帶正電，被負極吸引。陰離子則往正極移動。' },
  { t: '回答：為什麼醋酸的燈泡比鹽酸暗？（濃度相同）', ok: s => s.dim, say: '醋酸是弱電解質，只有部分解離，離子濃度比較小。' },
  { t: '回答：CaCl₂ 解離出 100 個 Ca²⁺，會有幾個 Cl⁻？', ok: s => s.cnt, say: '一個 Ca²⁺ 帶 2 個正電，要 2 個 Cl⁻ 才會電中性，所以是 200 個。' }
];
function ionDemo(host, done) {
  host.innerHTML = `
    <p>選一種東西放進燒杯，打開開關，看燈泡會不會亮。杯子裡的離子往哪裡跑？</p>${missionHtml(IO_MISSIONS)}
    ${chips('su', Object.entries(SUB).map(([k, v]) => [k, v.n]), '選測試的東西')}
    <div class="demo-stage"><canvas id="io-cv" aria-label="導電測試裝置"></canvas></div>
    <div class="row-btns"><button class="btn primary" id="io-go">🔌 打開開關</button></div>
    <p class="demo-out" id="io-info"></p><p class="demo-out" aria-live="polite" id="io-out"></p><div id="io-tb" style="overflow-x:auto"></div>
    <p style="margin:10px 0 4px"><b>通電後，陽離子往哪一極移動？</b></p>${chips('a', [['pos', '正極'], ['neg', '負極'], ['no', '不移動']], '選電極')}
    <p style="margin:10px 0 4px"><b>相同濃度的醋酸和鹽酸，為什麼醋酸的燈泡比較暗？</b></p>${chips('b', [['col', '醋酸的顏色比較淡'], ['ion', '醋酸的離子比較少'], ['org', '醋酸不是電解質']], '選原因')}
    <p style="margin:10px 0 4px"><b>CaCl₂ 解離出 100 個 Ca²⁺，會有幾個 Cl⁻？</b></p>${chips('c', [['50', '50 個'], ['100', '100 個'], ['200', '200 個']], '選個數')}`;
  const W = 380, H = 300, x = pen(host.querySelector('#io-cv'), W, H), $ = s => host.querySelector(s);
  const S = { k: 'water', on: false, seen: new Set(), pole: false, dim: false, cnt: false }, kit = missionKit(host, IO_MISSIONS, '#io-out', done); let t0 = 0, now = 0;
  function draw(t) {
    now = t; clear(x, W, H); const D = SUB[S.k], u = S.on ? (prefersReduced() ? 1 : clamp((t - t0) / 2.2, 0, 1)) : 0, f = u * u * (3 - 2 * u), lit = D.lit * f;
    // 電路：電池、燈泡、開關
    path(x, [[120, 96], [120, 40], [152, 40]], BLUE, 3); path(x, [[196, 40], [226, 40]], '#5a6b78', 3); path(x, [[262, 40], [300, 40], [300, 62], [260, 62], [260, 96]], RED, 3);
    rrect(x, 152, 30, 32, 20, 3, '#3b4250'); rrect(x, 180, 30, 12, 20, 3, '#e8792c'); rrect(x, 192, 36, 5, 8, 1, '#8b98a5'); text(x, '－', 144, 24, 15, BLUE, 'center', true); text(x, '＋', 204, 24, 15, RED, 'center', true);
    if (lit > 0) glow(x, 244, 30, 34 + 40 * lit, '255,214,70', 0.35 + 0.6 * lit); disc(x, 244, 32, 17, lit ? mix('#eef2f5', '#ffe066', lit) : '#eef2f5'); x.strokeStyle = '#51606d'; x.lineWidth = 2; x.beginPath(); x.arc(244, 32, 17, 0, TAU); x.stroke(); path(x, [[237, 40], [240, 30], [244, 36], [248, 30], [251, 40]], lit ? '#c47a00' : '#8b98a5', 1.6); rrect(x, 236, 47, 16, 9, 2, '#8b98a5');
    path(x, S.on ? [[300, 40], [300, 62]] : [[300, 40], [318, 58]], RED, 3); disc(x, 300, 40, 3.5, RED); disc(x, 300, 62, 3.5, RED);
    // 燒杯
    if (D.solid) { for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) ionBall(x, (r + c) % 2 ? 'Cl⁻' : 'Na⁺', 94 + c * 24, 262 - r * 24, 11.5); } else rrect(x, 62, 132, 256, 152, [0, 0, 16, 16], 'rgba(110,190,235,.28)');
    path(x, [[60, 106], [60, 276], [72, 288], [308, 288], [320, 276], [320, 106]], '#51606d', 3); [[120, '－'], [260, '＋']].forEach(([px, s]) => { rrect(x, px - 6, 92, 12, D.solid ? 92 : 168, 3, '#3b4250'); text(x, s === '－' ? '負極' : '正極', px + (s === '－' ? -34 : 34), 102, 13, s === '－' ? BLUE : RED, 'center', true); });
    if (!D.solid) {
      const wob = (k, a, b) => [82 + a * 216 + Math.sin(t * 0.9 + k * 2.1) * 9, 150 + b * 118 + Math.cos(t * 0.8 + k * 1.3) * 7];
      if (D.mol) for (let k = 0; k < 7; k++) { const [a, b] = wob(k + 30, hash(k + 3), hash(k + 61)); rrect(x, a - 15, b - 9, 30, 18, 9, '#fff', '#8b98a5', 1.4); text(x, D.mol, a, b + 0.5, 11, INK, 'center', true); }
      if (D.cat) for (let k = 0; k < D.cnt * 2; k++) { const pl = k % 2 === 0, j = k >> 1, [a, b] = wob(k, hash(k + 11), hash(k + 47)), side = j % 2 ? 1 : -1, tx = (pl ? 120 : 260) + side * 21, ty = 152 + j * 26; ionBall(x, pl ? D.cat : D.ani, lerp(a, tx, f), lerp(b, ty, f), D.ani === 'CH₃COO⁻' && !pl ? 17 : 13); }
      if (lit > 0.05) for (let k = 0; k < 10; k++) { const v = (t * 0.6 + k / 10) % 1; disc(x, (k % 2 ? 266 : 114) + Math.sin(k * 3) * 6, 254 - v * 118, 2.4, 'rgba(255,255,255,.95)'); }
      if (S.k === 'water') text(x, 'H₂O', 190, 214, 20, '#3f7ea8', 'center', true);
    }
    if (S.on && u >= 1 && !S.seen.has(S.k)) { S.seen.add(S.k); update(); }
  }
  function update() {
    const D = SUB[S.k]; $('#io-go').textContent = S.on ? '⏻ 關掉開關' : '🔌 打開開關'; $('#io-info').innerHTML = S.seen.has(S.k) ? `<b>${D.n}</b>：${D.lit === 1 ? '燈泡很亮' : D.lit ? '燈泡微微發亮' : '燈泡不亮'}。${D.why}。` : `放好${D.n}了，打開開關試試看。`;
    $('#io-tb').innerHTML = table(['測試的東西', '燈泡', '分類'], Object.entries(SUB).map(([k, v]) => [v.n, S.seen.has(k) ? (v.lit === 1 ? '很亮' : v.lit ? '微亮' : '不亮') : '？', S.seen.has(k) ? v.kind : '？'])); mark(host, [['su', S.k]]); kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.querySelectorAll('[data-su]').forEach(b => b.addEventListener('click', () => { S.k = b.dataset.su; S.on = false; update(); }));
  $('#io-go').addEventListener('click', () => { S.on = !S.on; t0 = now; if (S.on && prefersReduced()) S.seen.add(S.k); update(); });
  ask(host, '#io-out', 'a', 'neg', () => { S.pole = true; }, '陽離子帶正電，會被帶哪一種電的電極吸引？', update);
  ask(host, '#io-out', 'b', 'ion', () => { S.dim = true; }, '看看燒杯裡，誰的離子比較多？', update);
  ask(host, '#io-out', 'c', '200', () => { S.cnt = true; }, 'Ca²⁺ 帶 2 個正電，Cl⁻ 帶 1 個負電。總電量要相等。', update);
  update(); return () => L.stop();
}

/* ========== 3-2 酸鹼偵探：四種溶液、四種測試 ========== */
const SOL = { hcl: { n: '鹽酸', acid: true, s: 1, ph: 1 }, vin: { n: '醋酸', acid: true, s: 0.45, ph: 3 }, nh3: { n: '氨水', acid: false, s: 0.45, ph: 11 }, naoh: { n: '氫氧化鈉溶液', acid: false, s: 1, ph: 13 } };
const TST = { lit: '石蕊試紙', mg: '鎂帶', ca: '大理石', oil: '沙拉油' };
const acRes = (s, t) => { const a = SOL[s].acid; return t === 'lit' ? (a ? '藍色變紅色' : '紅色變藍色') : t === 'mg' ? (a ? '冒出氫氣' : '沒有反應') : t === 'ca' ? (a ? '冒出二氧化碳' : '沒有反應') : (a ? '油浮在上面' : '油散開來'); };
const AC_MISSIONS = [
  { t: '用石蕊試紙測完四種溶液', ok: s => Object.keys(SOL).every(k => s.seen.has(k + 'lit')), say: '鹽酸、醋酸是酸，藍色變紅色。氨水、氫氧化鈉溶液是鹼，紅色變藍色。' },
  { t: '找出會讓鎂帶和大理石都冒泡的溶液', ok: s => ['hcl', 'vin'].every(k => s.seen.has(k + 'mg') && s.seen.has(k + 'ca')), say: '酸和鎂產生氫氣，和大理石產生二氧化碳。強酸冒泡比較快。' },
  { t: '找出能讓沙拉油散開的溶液', ok: s => ['nh3', 'naoh'].every(k => s.seen.has(k + 'oil')), say: '鹼可以溶解油脂，所以能做清潔劑，摸起來滑滑的。' },
  { t: '回答：稀釋濃硫酸，要怎麼做才安全？', ok: s => s.ans, say: '把濃硫酸沿玻璃棒慢慢倒入大量水中，邊倒邊攪拌，讓熱散開。' }
];
function acidDemo(host, done) {
  host.innerHTML = `
    <p>桌上有四種溶液。選一種溶液，再選一種測試，找出酸和鹼的共同性質。</p>${missionHtml(AC_MISSIONS)}
    <p style="margin:8px 0 2px"><b>溶液</b></p>${chips('so', Object.entries(SOL).map(([k, v]) => [k, v.n]), '選溶液')}
    <p style="margin:8px 0 2px"><b>測試</b></p>${chips('te', Object.entries(TST), '選測試')}
    <div class="demo-stage"><canvas id="ac-cv" aria-label="酸鹼測試"></canvas></div>
    <p class="demo-out" id="ac-info"></p><p class="demo-out" aria-live="polite" id="ac-out"></p><div id="ac-tb" style="overflow-x:auto"></div>
    <p style="margin:10px 0 4px"><b>要稀釋濃硫酸，哪一種做法才安全？</b></p>${chips('a', [['w2a', '把水倒進濃硫酸'], ['a2w', '把濃硫酸慢慢倒進大量水'], ['ice', '把冰塊丟進濃硫酸']], '選做法')}`;
  const W = 380, H = 260, x = pen(host.querySelector('#ac-cv'), W, H), $ = s => host.querySelector(s);
  const S = { s: 'hcl', t: 'lit', seen: new Set(), ans: false }, kit = missionKit(host, AC_MISSIONS, '#ac-out', done); let t0 = 0, now = 0, run = false;
  const BX = 96, BY = 118;      // 燒杯左上角
  function draw(t) {
    now = t; clear(x, W, H); const D = SOL[S.s], T = run ? (prefersReduced() ? 9 : t - t0) : S.seen.has(S.s + S.t) ? 9 : 0, u = clamp(T / 2.4, 0, 1), a = D.acid, spd = D.s;
    const liq = a ? 'rgba(255,214,120,.42)' : 'rgba(140,185,255,.42)'; rrect(x, BX, BY + 22, 188, 110, [0, 0, 16, 16], liq); path(x, [[BX - 2, BY - 8], [BX - 2, BY + 122], [BX + 10, BY + 134], [BX + 178, BY + 134], [BX + 190, BY + 122], [BX + 190, BY - 8]], '#51606d', 3); rrect(x, BX + 48, BY + 82, 92, 26, 5, '#fff', '#8b98a5', 1.4); text(x, D.n, BX + 94, BY + 95.5, D.n.length > 4 ? 13 : 16, INK, 'center', true);
    if (S.t === 'lit') [['#e2574c', '#4a78d6', !a, 142, '紅色試紙'], ['#4a78d6', '#e2574c', a, 238, '藍色試紙']].forEach(([c0, c1, ch, px, n]) => { const y = lerp(14, 44, clamp(u * 3, 0, 1)); rrect(x, px - 14, y, 28, 118, 3, c0, '#51606d', 1.3); const w = 26 * clamp((u - 0.35) / 0.4, 0, 1); if (ch && w > 0) rrect(x, px - 14, y + 118 - w - 14, 28, w + 14, [0, 0, 3, 3], c1); text(x, n, px + (px < 190 ? -58 : 58), 58, 13, INK, 'center', true); if (u >= 1) text(x, ch ? (a ? '變紅' : '變藍') : '不變色', px + (px < 190 ? -58 : 58), 78, 14, ch ? OK : DIM, 'center', true); });
    if (S.t === 'mg' || S.t === 'ca') {
      const mg = S.t === 'mg', y = lerp(30, BY + 74, clamp(u * 3, 0, 1)), left = a ? 1 - 0.55 * u : 1; if (mg) { path(x, Array.from({ length: 9 }, (_, k) => [190 - 34 * left + k * 8.5 * left, y + (k % 2 ? 4 : -4)]), '#8f9aa5', 5); } else [[-24, 0, 12], [0, -4, 14], [24, 1, 11], [-10, -16, 9], [12, -17, 9]].forEach(([p, q, r], k) => { x.fillStyle = k % 2 ? '#e8e4da' : '#d8d2c4'; x.strokeStyle = '#9a9384'; x.lineWidth = 1.2; x.beginPath(); for (let j = 0; j < 6; j++) { const an = j / 6 * TAU + k, rr = r * left * (0.85 + hash(j + k * 7) * 0.3); x[j ? 'lineTo' : 'moveTo'](190 + p * left + Math.cos(an) * rr, y + q * left + Math.sin(an) * rr); } x.closePath(); x.fill(); x.stroke(); });
      if (a && u > 0.3) { const n = Math.round(34 * spd); for (let k = 0; k < n; k++) { const v = (t * (0.5 + spd * 0.5) + hash(k)) % 1; x.strokeStyle = 'rgba(60,90,120,.55)'; x.lineWidth = 1; x.beginPath(); x.arc(190 + (hash(k + 9) - 0.5) * 92, y - v * (y - BY - 24), 2 + hash(k + 3) * 2.6, 0, TAU); x.fillStyle = 'rgba(255,255,255,.9)'; x.fill(); x.stroke(); } }
      if (u >= 1) { if (a) { text(x, mg ? '氫氣 H₂' : '二氧化碳 CO₂', 190, 24, 18, mg ? RED : BLUE, 'center', true); text(x, mg ? '用火柴點火：有爆鳴聲' : '點燃的火柴靠近：熄滅', 190, 48, 14, INK); rrect(x, 308, 78, 6, 48, 1, '#c99a62'); if (mg) { glow(x, 311, 70, 26, '110,160,255', 0.9); disc(x, 311, 70, 8, '#8fb4ff'); } else { disc(x, 311, 76, 4, '#3b4250'); for (let k = 0; k < 3; k++) disc(x, 311 + Math.sin(t * 2 + k) * 4, 66 - k * 9, 4 + k, 'rgba(120,130,140,.35)'); } } else text(x, '沒有氣泡', 190, 36, 17, DIM, 'center', true); }
    }
    if (S.t === 'oil') {
      const y = BY + 22; if (a || u < 0.4) { const h = 16 * clamp(u * 3, 0, 1); rrect(x, BX, y - h, 188, h, 0, 'rgba(244,196,48,.85)'); if (u < 0.3) path(x, [[190, 20], [190, y]], '#f0c030', 5); } else for (let k = 0; k < 60; k++) { const f = clamp((u - 0.4) / 0.6, 0, 1); disc(x, BX + 8 + hash(k) * 172 + Math.sin(t * 1.4 + k) * 3, y - 6 + hash(k + 70) * 104 * f + Math.cos(t * 1.1 + k) * 2, lerp(7, 3.2, f), 'rgba(238,190,50,.75)'); }
      if (u >= 1) text(x, a ? '油和溶液分成兩層' : '油變成小油滴，散開來', 190, 60, 16, a ? DIM : OK, 'center', true);
    }
    if (run && u >= 1) { run = false; S.seen.add(S.s + S.t); update(); }
  }
  function update() {
    const k = S.s + S.t; $('#ac-info').innerHTML = S.seen.has(k) ? `${SOL[S.s].n}＋${TST[S.t]}：<b>${acRes(S.s, S.t)}</b>` : `${SOL[S.s].n}＋${TST[S.t]}：觀察中…`;
    $('#ac-tb').innerHTML = table(['', ...Object.values(TST)], Object.entries(SOL).map(([s, v]) => [`<b>${v.n}</b>`, ...Object.keys(TST).map(t => S.seen.has(s + t) ? acRes(s, t) : '？')])); mark(host, [['so', S.s], ['te', S.t]]); kit.check(S); L.kick();
  }
  const L = loop(draw), start = () => { t0 = now; run = !S.seen.has(S.s + S.t); if (prefersReduced()) { run = false; S.seen.add(S.s + S.t); } update(); };
  host.querySelectorAll('[data-so]').forEach(b => b.addEventListener('click', () => { S.s = b.dataset.so; start(); }));
  host.querySelectorAll('[data-te]').forEach(b => b.addEventListener('click', () => { S.t = b.dataset.te; start(); }));
  ask(host, '#ac-out', 'a', 'a2w', () => { S.ans = true; }, '少量的水碰到很多濃硫酸，會突然沸騰，把硫酸噴出來。', update);
  update(); return () => L.stop();
}

/* ========== 3-3 pH 花園：加水稀釋、排順序 ========== */
const LIQS = { soap: ['肥皂水', 10], lemon: ['檸檬汁', 2], soda: ['小蘇打水', 8], cola: ['可樂', 3], water: ['純水', 7] }, LIQ_ORDER = ['lemon', 'cola', 'water', 'soda', 'soap'];
const PH_MISSIONS = [
  { t: '把鹽酸一直加水，加到 pH 大於 6.5', ok: s => s.acid, say: 'pH 越來越接近 7，但是永遠不會超過 7，不會變成鹼性。' },
  { t: '把氫氧化鈉溶液一直加水，加到 pH 小於 7.5', ok: s => s.base, say: '鹼性變弱，pH 接近 7，但是不會變成酸性。' },
  { t: '依照 pH 值由小到大，點選五種液體', ok: s => s.sorted, say: '檸檬汁、可樂、純水、小蘇打水、肥皂水。數字越小越酸。' },
  { t: '回答：[H⁺]＝10⁻⁴ M，pH 值是多少？', ok: s => s.ans, say: '[H⁺]＝10⁻ⁿ M，pH 就是 n，所以是 4，是酸性。' }
];
function phDemo(host, done) {
  host.innerHTML = `
    <p>瓶子裡加了廣用指示劑。每按一次加水，體積變成 10 倍，看看顏色和 pH 值怎麼變。</p>${missionHtml(PH_MISSIONS)}
    ${chips('st', [['acid', '0.1 M 鹽酸'], ['base', '0.1 M 氫氧化鈉溶液']], '選溶液')}
    <div class="demo-stage"><canvas id="ph-cv" aria-label="pH 值和離子濃度"></canvas></div>
    <div class="row-btns"><button class="btn primary" id="ph-go">💧 加水到 10 倍</button><button class="btn" id="ph-re">重新配一瓶</button></div>
    <p class="demo-out" id="ph-info"></p><p class="demo-out" aria-live="polite" id="ph-out"></p>
    <p style="margin:10px 0 4px"><b>由 pH 值最小的開始點：</b><span id="ph-seq"></span></p>${chips('li', Object.entries(LIQS).map(([k, v]) => [k, v[0]]), '排 pH 順序')}
    <p style="margin:10px 0 4px"><b>[H⁺]＝10⁻⁴ M，pH 值是多少？</b></p>${chips('a', [['m4', '－4'], ['4', '4'], ['10', '10']], '選 pH 值')}`;
  const W = 380, H = 270, x = pen(host.querySelector('#ph-cv'), W, H), $ = s => host.querySelector(s);
  const S = { st: 'acid', n: 0, acid: false, base: false, sorted: false, ans: false, seq: [] }, kit = missionKit(host, PH_MISSIONS, '#ph-out', done); let cur = 1;
  const val = () => { const c = 0.1 / 10 ** S.n, h = (c + Math.sqrt(c * c + 4e-14)) / 2, p = -Math.log10(h); return S.st === 'acid' ? p : 14 - p; };      // 把水的解離也算進去，所以不會跨過 7
  const show = v => { const r = Math.round(v * 10) / 10; return Math.abs(v - 7) < 0.05 ? (v < 7 ? '6.9…' : '7.0…') : String(r); };
  function draw(t) {
    clear(x, W, H); const v = val(); cur = prefersReduced() ? v : cur + (v - cur) * 0.12; const col = phColor(cur);
    for (let k = 0; k <= 14; k++) { const px = 22 + k * 24; rrect(x, px - 11, 20, 22, 24, 4, PHC[k]); text(x, String(k), px, 56, 13, INK, 'center', true); } const mx = 22 + cur * 24; spill(x, [[mx - 7, 6], [mx + 7, 6], [mx, 18]], INK); text(x, '酸性', 34, 76, 13, RED, 'center', true); text(x, '中性', 190, 76, 13, OK, 'center', true); text(x, '鹼性', 346, 76, 13, BLUE, 'center', true);
    const fx = 88, top = 104; x.beginPath(); x.moveTo(fx - 14, top); x.lineTo(fx - 14, top + 38); x.lineTo(fx - 62, top + 134); x.quadraticCurveTo(fx - 64, top + 146, fx - 50, top + 146); x.lineTo(fx + 50, top + 146); x.quadraticCurveTo(fx + 64, top + 146, fx + 62, top + 134); x.lineTo(fx + 14, top + 38); x.lineTo(fx + 14, top); x.save(); x.clip(); x.fillStyle = 'rgba(225,240,250,.6)'; x.fillRect(0, top, 180, 150); x.fillStyle = col; x.fillRect(0, top + 62 + Math.sin(t * 2) * 1.2, 180, 100); x.restore(); x.strokeStyle = '#51606d'; x.lineWidth = 3; x.stroke(); text(x, `pH ${show(v)}`, fx, top + 112, 20, v > 9 || v < 3 ? '#fff' : INK, 'center', true);
    const h = 10 ** -cur, bar = (y, n, c, e) => { text(x, n, 178, y, 15, c, 'left', true); rrect(x, 228, y - 10, 132, 20, 5, '#eef2f6', '#c8d2dc', 1.2); const w = clamp((e + 14) / 14, 0.02, 1) * 132; rrect(x, 228, y - 10, w, 20, 5, c); }; bar(128, '[H⁺]', RED, Math.log10(h)); bar(162, '[OH⁻]', BLUE, -14 - Math.log10(h));
    const m = v < 6.95 ? ['[H⁺]＞[OH⁻]，酸性', RED] : v > 7.05 ? ['[H⁺]＜[OH⁻]，鹼性', BLUE] : [v < 7 ? '還是有一點點酸' : '還是有一點點鹼', OK]; text(x, m[0], 272, 198, 15.5, m[1], 'center', true); text(x, `已經稀釋 10${['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸'][S.n]} 倍`, 272, 224, 13.5, DIM); text(x, '（長條每一格差很多倍，只比較大小）', 272, 246, 11, DIM);
  }
  function update() {
    const v = val(); if (S.st === 'acid' && v > 6.5) S.acid = true; if (S.st === 'base' && v < 7.5) S.base = true; $('#ph-go').disabled = S.n >= 8; $('#ph-info').innerHTML = `${S.st === 'acid' ? '鹽酸' : '氫氧化鈉溶液'}，pH 大約 <b>${show(v)}</b>。${S.n >= 8 ? '已經很稀了，還是沒有跨過 7。' : ''}`;
    $('#ph-seq').textContent = S.seq.map(k => LIQS[k][0]).join(' ＜ '); host.querySelectorAll('[data-li]').forEach(b => setOn(b, S.seq.includes(b.dataset.li))); mark(host, [['st', S.st]]); kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.querySelectorAll('[data-st]').forEach(b => b.addEventListener('click', () => { S.st = b.dataset.st; S.n = 0; update(); }));
  $('#ph-go').addEventListener('click', () => { S.n = Math.min(8, S.n + 1); update(); }); $('#ph-re').addEventListener('click', () => { S.n = 0; update(); });
  host.querySelectorAll('[data-li]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.li; if (S.sorted || S.seq.includes(k)) return; if (LIQ_ORDER[S.seq.length] === k) { S.seq.push(k); $('#ph-out').textContent = `✔ ${LIQS[k][0]}：pH 大約 ${LIQS[k][1]}`; if (S.seq.length === 5) S.sorted = true; } else $('#ph-out').textContent = `✘ 還有比${LIQS[k][0]}更酸的。越酸，pH 越小。`; update(); }));
  ask(host, '#ph-out', 'a', '4', () => { S.ans = true; }, '10 的右上角是 －4，pH 只要看後面的數字 4。', update);
  update(); return () => L.stop();
}

/* ========== 3-4 滴定：一滴一滴數離子 ========== */
const TI_MISSIONS = [
  { t: '滴到剛好完全中和', ok: s => s.neu, say: '3 個 H⁺ 遇到 3 個 OH⁻，全部變成水。溶液是中性，酚酞還是無色。' },
  { t: '再滴一滴，讓溶液變成粉紅色', ok: s => s.pink, say: 'OH⁻ 比 H⁺ 多，溶液是鹼性，酚酞變紅色。' },
  { t: '回答：從頭到尾，哪一種離子的個數都不變？', ok: s => s.ion, say: 'Cl⁻ 沒有參加反應，也沒有再加進去，一直是 3 個。' },
  { t: '回答：剛好中和時蒸乾，會留下什麼？', ok: s => s.dry, say: 'HCl＋NaOH→NaCl＋H₂O。水跑掉了，留下白色的食鹽。' }
];
const TI_STEP = ['還沒滴：酸性', '酸性，H⁺ 變少', '酸性，H⁺ 更少', '剛好中和：中性', '鹼性，酚酞變紅', '鹼性更強'];
function titrateDemo(host, done) {
  host.innerHTML = `
    <p>錐形瓶裡是鹽酸和酚酞。每滴一滴氫氧化鈉，就加進 1 個 Na⁺ 和 1 個 OH⁻。數數看離子的變化。</p>${missionHtml(TI_MISSIONS)}
    <div class="demo-stage"><canvas id="ti-cv" aria-label="氫氧化鈉滴入鹽酸"></canvas></div>
    <div class="row-btns"><button class="btn primary" id="ti-go">💧 滴一滴 NaOH</button><button class="btn" id="ti-re">重新開始</button></div>
    <p class="demo-out" id="ti-info"></p><p class="demo-out" aria-live="polite" id="ti-out"></p><div id="ti-tb" style="overflow-x:auto"></div>
    <p style="margin:10px 0 4px"><b>從頭到尾，哪一種離子的個數都不變？</b></p>${chips('a', [['h', 'H⁺'], ['na', 'Na⁺'], ['cl', 'Cl⁻'], ['oh', 'OH⁻']], '選離子')}
    <p style="margin:10px 0 4px"><b>剛好中和時，把溶液蒸乾，會留下什麼？</b></p>${chips('b', [['no', '什麼都沒有'], ['nacl', '氯化鈉 NaCl'], ['naoh', '氫氧化鈉 NaOH']], '選固體')}`;
  const W = 380, H = 330, x = pen(host.querySelector('#ti-cv'), W, H), $ = s => host.querySelector(s);
  const S = { n: 0, max: 0, neu: false, pink: false, ion: false, dry: false }, kit = missionKit(host, TI_MISSIONS, '#ti-out', done); let t0 = -99, now = 0;
  const cnt = n => [3, Math.max(0, 3 - n), n, Math.max(0, n - 3), Math.min(3, n)];      // Cl、H、Na、OH、H2O
  const FX = 128, spot = k => { const p = [[-47, 0], [-14, 3], [18, -1], [49, 2], [-64, 30], [-32, 32], [0, 30], [32, 32], [-32, -26], [0, -28], [32, -26], [64, 30], [8, -52]][k]; return [FX + p[0], 268 + p[1]]; };
  const H2O = (px, py) => { rrect(x, px - 17, py - 10, 34, 20, 10, '#9fd4ee', '#4f8fb0', 1.2); text(x, 'H₂O', px, py + 0.5, 11.5, INK, 'center', true); };
  function draw(t) {
    now = t; clear(x, W, H); const T = prefersReduced() ? 9 : t - t0, drop = clamp(T / 0.7, 0, 1), re = clamp((T - 0.7) / 0.9, 0, 1), n = S.n, pink = n > 3 ? (n === 4 ? re : 1) : 0;
    rrect(x, FX - 11, 8, 22, 88, 3, 'rgba(225,240,250,.7)', '#51606d', 2); rrect(x, FX - 9, 20 + n * 9, 18, 74 - n * 9, 2, 'rgba(120,175,250,.65)'); for (let k = 0; k < 7; k++) path(x, [[FX - 11, 18 + k * 11], [FX - 4, 18 + k * 11]], '#51606d', 1); path(x, [[FX, 96], [FX, 116]], '#51606d', 6); rrect(x, FX - 16, 101, 32, 6, 3, RED); text(x, 'NaOH', FX + 40, 40, 13, BLUE, 'center', true);
    const fl = () => { x.beginPath(); x.moveTo(FX - 20, 152); x.lineTo(FX - 20, 196); x.lineTo(FX - 88, 300); x.quadraticCurveTo(FX - 92, 314, FX - 76, 314); x.lineTo(FX + 76, 314); x.quadraticCurveTo(FX + 92, 314, FX + 88, 300); x.lineTo(FX + 20, 196); x.lineTo(FX + 20, 152); }; fl(); x.save(); x.clip(); x.fillStyle = 'rgba(225,240,250,.5)'; x.fillRect(0, 150, 260, 170); x.fillStyle = pink ? `rgba(240,85,154,${0.12 + 0.3 * pink * (n > 4 ? 1.25 : 1)})` : 'rgba(150,205,235,.3)'; x.fillRect(0, 232 - n * 5, 260, 110); x.restore(); fl(); x.strokeStyle = '#51606d'; x.lineWidth = 3; x.stroke();
    // 上一滴之前的狀態，加上正在發生的變化
    const wb = k => { const [a, b] = spot(k); return [a + Math.sin(t * 1.1 + k * 2) * 2.5, b + Math.cos(t * 0.9 + k * 1.7) * 2.5]; }, moving = n > 0 && T < 1.6, m = moving ? n - 1 : n, [cl, h, na, oh, w] = cnt(m); let i = 0; const HP = []; for (let k = 0; k < cl; k++) ionBall(x, 'Cl⁻', ...wb(i++), 12); for (let k = 0; k < na; k++) ionBall(x, 'Na⁺', ...wb(i++), 12); for (let k = 0; k < w; k++) H2O(...wb(i++)); for (let k = 0; k < oh; k++) ionBall(x, 'OH⁻', ...wb(i++), 12); for (let k = 0; k < h; k++) HP.push(wb(i++));
    HP.forEach((p, k) => { if (!(moving && k === 0 && re > 0.6)) ionBall(x, 'H⁺', ...p, 12); });
    if (moving) { const y = lerp(118, 214, drop * drop); if (drop < 1) { ionBall(x, 'Na⁺', FX - 11, y, 10); ionBall(x, 'OH⁻', FX + 11, y, 10); } else { const tg = HP[0] || [FX + 40, 240], a = Math.min(1, re / 0.6); ionBall(x, 'Na⁺', lerp(FX - 11, FX - 30, re), lerp(214, 238, re), 12); if (HP[0] && re > 0.6) { glow(x, ...tg, 30, '255,190,60', 0.7 * (1 - re) * 2.5); H2O(...tg); } else ionBall(x, 'OH⁻', lerp(FX + 11, tg[0], a), lerp(214, tg[1], a), 12); } }
    // 右邊：個數長條圖
    const c = cnt(n), R = [['Cl⁻', c[0]], ['H⁺', c[1]], ['Na⁺', c[2]], ['OH⁻', c[3]]]; text(x, '離子個數', 300, 20, 14, INK, 'center', true); R.forEach(([s, v], k) => { const px = 248 + k * 35, hgt = v * 21; path(x, [[232, 150], [370, 150]], '#8b98a5', 1.4); rrect(x, px - 12, 150 - hgt, 24, Math.max(1, hgt), 3, IONC[s]); text(x, String(v), px, 141 - hgt, 14, INK, 'center', true); text(x, s, px, 164, 13, INK, 'center', true); });
    text(x, TI_STEP[n], 300, 196, 14.5, n < 3 ? RED : n === 3 ? OK : '#b0286a', 'center', true); const tp = 25 + Math.min(3, n) * 2; rrect(x, 270, 216, 12, 74, 6, '#fff', '#51606d', 1.6); rrect(x, 273, 284 - (tp - 22) * 6, 6, (tp - 22) * 6, 3, RED); disc(x, 276, 294, 10, RED); text(x, `約 ${tp} ℃`, 326, 252, 14, INK, 'center', true); text(x, '（示意）', 326, 270, 11.5, DIM);
  }
  function update() {
    const c = cnt(S.n); S.max = Math.max(S.max, S.n); if (S.n === 3) S.neu = true; if (S.n >= 4) S.pink = true; $('#ti-go').disabled = S.n >= 5; $('#ti-info').innerHTML = `已經滴了 <b>${S.n}</b> 滴。${TI_STEP[S.n]}。${S.n > 0 && S.n < 4 ? 'H⁺＋OH⁻→H₂O，會放熱。' : ''}`;
    $('#ti-tb').innerHTML = table(['滴數', 'Cl⁻', 'H⁺', 'Na⁺', 'OH⁻', '性質'], Array.from({ length: S.max + 1 }, (_, n) => { const k = cnt(n); return [n === S.n ? `<b>${n}</b>` : n, k[0], k[1], k[2], k[3], n < 3 ? '酸性' : n === 3 ? '中性' : '鹼性']; })); kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#ti-go').addEventListener('click', () => { if (S.n >= 5 || (!prefersReduced() && now - t0 < 1.6 && t0 > 0)) return; S.n++; t0 = now; update(); });
  $('#ti-re').addEventListener('click', () => { S.n = 0; t0 = -99; update(); });
  ask(host, '#ti-out', 'a', 'cl', () => { S.ion = true; }, '看看表格，哪一欄的數字都一樣？', update);
  ask(host, '#ti-out', 'b', 'nacl', () => { S.dry = true; }, '水蒸發以後，瓶子裡還剩下哪兩種離子？', update);
  update(); return () => L.stop();
}

export const DEMOS = {
  ion: { title: '導電測試', fn: ionDemo },
  acid: { title: '酸鹼偵探', fn: acidDemo },
  ph: { title: 'pH 花園', fn: phDemo },
  titrate: { title: '滴定數離子', fn: titrateDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
