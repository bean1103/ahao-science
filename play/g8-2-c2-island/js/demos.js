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
function flame(x, px, py, s, t, c1 = '#ff8b3d', c2 = '#ffd43b') { [[c1, 1], [c2, 0.55]].forEach(([c, k]) => { const h = s * k * (1 + Math.sin(t * 9 + k * 4) * 0.12); x.fillStyle = c; x.beginPath(); x.moveTo(px - s * 0.42 * k, py); x.quadraticCurveTo(px - s * 0.4 * k, py - h * 0.7, px, py - h * 1.35); x.quadraticCurveTo(px + s * 0.4 * k, py - h * 0.7, px + s * 0.42 * k, py); x.closePath(); x.fill(); }); }
function glow(x, px, py, r, rgb, a) { const g = x.createRadialGradient(px, py, 2, px, py, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
const ELC = { Mg: ['#dfe5ec', INK], C: ['#3a3f4a', '#fff'], Fe: ['#8d97a5', '#fff'], Cu: ['#d9743c', '#fff'], O: ['#d6402f', '#fff'] };
function atomBall(x, el, px, py, r) {      // 寫著元素符號的原子球
  const [c, f] = ELC[el]; disc(x, px, py, r, c); x.strokeStyle = 'rgba(30,45,60,.55)'; x.lineWidth = 1.4; x.beginPath(); x.arc(px, py, r, 0, TAU); x.stroke(); disc(x, px - r * 0.35, py - r * 0.4, r * 0.2, 'rgba(255,255,255,.55)'); text(x, el, px, py + 0.5, r * 0.95, f, 'center', true);
}
const powder = (x, px, py, w, n, cols, r = 3) => { for (let k = 0; k < n; k++) disc(x, px + (hash(k) - 0.5) * w * (1 - hash(k + 9) * 0.5), py - hash(k + 9) * w * 0.22, r, cols[k % cols.length]); };
const table = (heads, rows) => `<table style="width:100%;border-collapse:collapse;font-size:14px;text-align:center"><tr>${heads.map(h => `<th style="padding:5px;border-bottom:2px solid var(--line)">${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(z => `<td style="padding:5px;border-bottom:1px solid var(--line)">${z}</td>`).join('')}</tr>`).join('')}</table>`;
const mark = (host, list) => list.forEach(([n, v]) => host.querySelectorAll(`[data-${n}]`).forEach(b => setOn(b, b.dataset[n] === v)));

/* ========== 2-1 燃燒：點火、加水、測酸鹼 ========== */
// 顏色：固體、火焰外、火焰內、光暈；ph：1 鹼性、-1 酸性、0 不溶於水
const FUEL = {
  na: { n: '鈉', raw: '#cfd5db', f1: '#ffb400', f2: '#ffe45c', rgb: '255,200,40', fire: '黃色火焰', out: '白色粉末', ox: '氧化鈉', ph: 1, eq: '4Na＋O₂→2Na₂O' },
  mg: { n: '鎂', raw: '#b9c2cb', f1: '#ffffff', f2: '#ffffff', rgb: '255,255,235', fire: '白色強光', out: '白色粉末', ox: '氧化鎂', ph: 1, eq: '2Mg＋O₂→2MgO' },
  zn: { n: '鋅', raw: '#8f9aa5', f1: '#a8d84a', f2: '#e9f5a0', rgb: '190,230,90', fire: '黃綠色火焰', out: '白色粉末', ox: '氧化鋅', ph: 1, wet: '弱鹼性', eq: '2Zn＋O₂→2ZnO' },
  cu: { n: '銅', raw: '#d9743c', fire: '不容易燃燒', out: '表面變黑', ox: '氧化銅', ph: 0, wet: '中性（不溶於水）', eq: '2Cu＋O₂→2CuO' },
  c: { n: '碳', raw: '#33383f', f1: '#ff6a2a', f2: '#ffb45a', rgb: '255,110,40', fire: '發出橘紅色光', out: '無色氣體', ox: '二氧化碳', ph: -1, eq: 'C＋O₂→CO₂' },
  s: { n: '硫', raw: '#f0cf2a', f1: '#5a4be0', f2: '#9a8cff', rgb: '110,90,255', fire: '藍紫色火焰', out: '有臭味的氣體', ox: '二氧化硫', ph: -1, eq: 'S＋O₂→SO₂' }
};
const BU_MISSIONS = [
  { t: '六種元素都點火，放進氧氣瓶', ok: s => s.burn.size === 6, say: '鈉、鎂、鋅、碳、硫會燃燒。銅不容易燃燒，只有表面變黑。六種都和氧結合，都是氧化反應。' },
  { t: '六種產物都加水，用石蕊試紙測試', ok: s => s.wet.size === 6, say: '金屬氧化物溶於水是鹼性，非金屬氧化物溶於水是酸性。氧化鋅難溶於水，只有弱鹼性。氧化銅不溶於水，試紙不變色，是中性。' },
  { t: '回答：磷是非金屬，它的氧化物溶於水是什麼性質？', ok: s => s.ans, say: '非金屬氧化物溶於水，大多是酸性，會讓藍色石蕊試紙變紅。' }
];
function burnDemo(host, done) {
  host.innerHTML = `
    <p>先選一種元素，點火放進氧氣瓶。燒完再加水，用石蕊試紙測試。</p>${missionHtml(BU_MISSIONS)}
    ${chips('fu', Object.entries(FUEL).map(([k, v]) => [k, v.n]), '選元素')}
    <div class="demo-stage"><canvas id="bu-cv" aria-label="在氧氣瓶中燃燒元素"></canvas></div>
    <div class="row-btns"><button class="btn primary" id="bu-go">🔥 點火</button><button class="btn" id="bu-wet">💧 加水測試</button></div>
    <p class="demo-out" id="bu-info"></p><p class="demo-out" aria-live="polite" id="bu-out"></p><div id="bu-tb" style="overflow-x:auto"></div>
    <p style="margin:10px 0 4px"><b>磷是非金屬。磷燃燒後的產物溶於水，水溶液是什麼性質？</b></p>${chips('a', [['base', '鹼性'], ['neu', '中性'], ['acid', '酸性']], '選性質')}`;
  const W = 380, H = 280, x = pen(host.querySelector('#bu-cv'), W, H), $ = s => host.querySelector(s);
  const S = { k: 'na', act: '', burn: new Set(), wet: new Set(), ans: false }, kit = missionKit(host, BU_MISSIONS, '#bu-out', done); let t0 = 0, now = 0;
  function draw(t) {
    now = t; clear(x, W, H); const F = FUEL[S.k], T = t - t0, burned = S.burn.has(S.k), wet = S.wet.has(S.k);
    const u = S.act === 'burn' ? clamp(T / 3.6, 0, 1) : burned ? 1 : 0, w = S.act === 'wet' ? clamp(T / 2.6, 0, 1) : wet ? 1 : 0;
    const shake = S.act === 'wet' && w > 0.25 && w < 0.6 ? Math.sin(t * 34) * 4 : 0, on = u > 0.12 && u < 0.92, cx = 140 + shake;
    if (on && F.f1) glow(x, cx, 150, S.k === 'mg' ? 150 : 100, F.rgb, S.k === 'mg' ? 0.95 : 0.6);
    rrect(x, cx - 72, 66, 144, 190, 18, 'rgba(190,225,245,.28)', '#51606d', 2.6); rrect(x, cx - 44, 48, 88, 22, 5, 'rgba(190,225,245,.35)', '#51606d', 2.4);
    if (w > 0.1) { const h = 48 * clamp((w - 0.1) / 0.15, 0, 1); rrect(x, cx - 70, 254 - h, 140, h, [0, 0, 16, 16], 'rgba(70,150,230,.35)'); }
    if (u >= 1 && w < 0.5) { if (F.ph === 1) powder(x, cx, 248, 100, 44, ['#ffffff', '#eef1f5', '#d9dfe6']); if (F.ph < 0) for (let k = 0; k < 12; k++) disc(x, cx + (hash(k) - 0.5) * 110, 110 + hash(k + 40) * 120 + Math.sin(t * 2 + k) * 3, 9, S.k === 's' ? 'rgba(190,185,150,.28)' : 'rgba(170,185,200,.25)'); }
    if (w >= 0.5 && (S.k === 'zn' || S.k === 'cu')) powder(x, cx, 250, 100, 30, S.k === 'cu' ? ['#26282c', '#3a3d42'] : ['#ffffff', '#eef1f5', '#d9dfe6']);      // 難溶或不溶於水，沉在瓶底
    if (w === 0 && !(F.ph === 1 && u >= 1)) {
      const y = lerp(20, 170, clamp(u * 5, 0, 1)) - (u === 0 ? -20 : 0); path(x, [[cx + 60, y - 100], [cx + 36, y], [cx + 20, y + 4]], '#7d8a96', 4); x.fillStyle = '#7d8a96'; x.beginPath(); x.arc(cx, y, 24, 0, Math.PI); x.fill(); if (!(F.ph < 0 && u >= 1)) { if (S.k === 'cu') rrect(x, cx - 19, y - 8, 38, 9, 2, u > 0.5 ? '#26282c' : F.raw, '#4a3a30', 1.2); else powder(x, cx, y, 40, 16, [F.raw], 4); }
      if (on) { if (F.f1) { if (S.k === 'mg') { for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + t * 2, r = 26 + Math.sin(t * 20 + k * 3) * 14; path(x, [[cx, y - 10], [cx + Math.cos(a) * r, y - 10 + Math.sin(a) * r]], '#e8a92c', 1.6); } disc(x, cx, y - 10, 17, '#fff'); } else flame(x, cx, y - 2, S.k === 'c' ? 24 : 38, t, F.f1, F.f2); } else text(x, '沒有火焰', cx, y - 30, 14, DIM, 'center', true); }
    }
    if (w > 0) {        // 兩張石蕊試紙
      const v = clamp((w - 0.65) / 0.3, 0, 1), R = '#e2574c', B = '#4a78d6'; [[262, R, F.ph === 1 ? B : R, '紅色試紙'], [326, B, F.ph === -1 ? R : B, '藍色試紙']].forEach(([px, c0, c1, n]) => { rrect(x, px - 15, 84, 30, 100, 3, c0, '#51606d', 1.4); if (v > 0) { const h = 60 * v; rrect(x, px - 15, 184 - h, 30, h, 3, c1); } text(x, n, px, 202, 13, INK, 'center', true); if (w >= 1) text(x, c0 === c1 ? '不變色' : c1 === B ? '變藍' : '變紅', px, 222, 14, c0 === c1 ? DIM : OK, 'center', true); });
      if (w >= 1) text(x, F.wet || (F.ph === 1 ? '鹼性' : '酸性'), 294, 58, F.ph ? 18 : 16, F.ph === 1 ? BLUE : F.ph === -1 ? RED : INK, 'center', true);
    } else { text(x, F.n, 294, 76, 26, INK, 'center', true); text(x, u === 0 ? '還沒點火' : u < 1 ? (S.k === 'cu' ? '加熱中…' : F.fire) : `產物：${F.ox}`, 294, 112, 15, u >= 1 ? OK : DIM, 'center', true); if (u >= 1) { text(x, F.out, 294, 138, 14, INK); text(x, F.eq, 294, 164, 13.5, INK, 'center', true); } }
    if (S.act === 'burn' && u >= 1) { S.act = ''; S.burn.add(S.k); update(); } if (S.act === 'wet' && w >= 1) { S.act = ''; S.wet.add(S.k); update(); }
  }
  function update() {
    const F = FUEL[S.k], b = S.burn.has(S.k); $('#bu-wet').disabled = !b || !!S.act; $('#bu-go').disabled = !!S.act;
    $('#bu-info').innerHTML = b ? `${F.n}＋氧 → <b>${F.ox}</b>（${F.fire}，${F.out}）` : `按「點火」，看看${F.n}在氧氣裡會怎樣。`;
    $('#bu-tb').innerHTML = table(['元素', '燃燒現象', '產物', '水溶液'], Object.entries(FUEL).map(([k, v]) => [v.n, S.burn.has(k) ? v.fire : '？', S.burn.has(k) ? v.ox : '？', S.wet.has(k) ? v.wet || (v.ph === 1 ? '鹼性' : '酸性') : '？']));
    mark(host, [['fu', S.k]]); kit.check(S); L.kick();
  }
  const L = loop(draw), start = a => { S.act = a; t0 = now; if (prefersReduced()) t0 = -99; update(); };
  host.querySelectorAll('[data-fu]').forEach(b => b.addEventListener('click', () => { S.k = b.dataset.fu; S.act = ''; update(); }));
  $('#bu-go').addEventListener('click', () => { S.wet.has(S.k) && S.wet.delete(S.k); start('burn'); }); $('#bu-wet').addEventListener('click', () => start('wet'));
  ask(host, '#bu-out', 'a', 'acid', () => { S.ans = true; }, '看看表格：同樣是非金屬的碳和硫，水溶液是什麼性質？', update);
  update(); return () => L.stop();
}

/* ========== 2-1 活性：一起加熱，排出順序 ========== */
const RK = [['zn', '鋅', '#aab4be', 4.2, '#d8f0d0', '#ffffff', '過一陣子才燃燒，產生白色的氧化鋅'], ['cu', '銅', '#d9743c', 0, '', '', '沒有燃燒，只有表面變黑'], ['na', '鈉', '#cfd5db', 1.0, '#ffb400', '#ffe45c', '很快就燃燒，黃色火焰'], ['mg', '鎂', '#b9c2cb', 2.4, '#ffffff', '#ffffff', '接著燃燒，發出白色強光']];
const RK_ORDER = ['na', 'mg', 'zn', 'cu'], RKN = Object.fromEntries(RK.map(r => [r[0], r[1]]));
const RK_MISSIONS = [
  { t: '把四種金屬一起加熱，看誰先燃燒', ok: s => s.heat, say: '越容易燃燒，表示對氧的活性越大。' },
  { t: '依照活性由大到小，點選四種金屬', ok: s => s.sorted, say: '鈉＞鎂＞鋅＞銅。' },
  { t: '回答：金加熱後完全沒有變化，要排在哪裡？', ok: s => s.gold, say: '金的活性比銅還小，所以排在最後面。' },
  { t: '回答：哪一種金屬要泡在礦物油裡保存？', ok: s => s.oil, say: '鈉的活性很大，會和空氣、水反應，要用礦物油隔絕。' }
];
function rankDemo(host, done) {
  host.innerHTML = `
    <p>四種金屬顆粒大小一樣，同時加熱。誰最快和氧結合？</p>${missionHtml(RK_MISSIONS)}
    <div class="demo-stage"><canvas id="rk-cv" aria-label="四種金屬同時加熱"></canvas></div>
    <div class="row-btns"><button class="btn primary" id="rk-go">🔥 同時加熱</button></div>
    <p class="demo-out" id="rk-info"></p><p class="demo-out" aria-live="polite" id="rk-out"></p>
    <p style="margin:10px 0 4px"><b>由活性最大的開始點：</b><span id="rk-seq"></span></p>${chips('rk', RK.map(r => [r[0], r[1]]), '排活性順序')}
    <p style="margin:10px 0 4px"><b>金加熱後完全沒有變化。它要排在哪裡？</b></p>${chips('a', [['first', '鈉的前面'], ['mid', '鎂和鋅中間'], ['last', '銅的後面']], '選位置')}
    <p style="margin:10px 0 4px"><b>哪一種金屬要泡在礦物油裡保存？</b></p>${chips('o', RK.map(r => [r[0], r[1]]), '選金屬')}`;
  const W = 380, H = 230, x = pen(host.querySelector('#rk-cv'), W, H), $ = s => host.querySelector(s);
  const S = { heat: false, sorted: false, gold: false, oil: false, seq: [] }, kit = missionKit(host, RK_MISSIONS, '#rk-out', done); let t0 = -1, now = 0;
  function draw(t) {
    now = t; clear(x, W, H); const T = t0 === -1 ? 0 : S.heat && t - t0 > 6.6 ? 6.6 : t - t0, on = T > 0;
    RK.forEach(([k, n, raw, at, f1, f2], i) => {
      const px = 52 + i * 92, y = 118, fire = at && T > at && T < at + 2.2, burnt = at ? T >= at + 2.2 : T > 4.6;
      if (fire) glow(x, px, y - 24, k === 'mg' ? 62 : 46, k === 'mg' ? '255,240,180' : k === 'na' ? '255,200,40' : '170,220,160', 0.8);
      if (on && T < 6.5) flame(x, px, 176, 20, t + i, '#4a7fe0', '#9cc4ff'); rrect(x, px - 14, 178, 28, 28, 4, '#4a5d8f'); path(x, [[px - 34, y + 8], [px - 34, 206]], '#7d8a96', 3); path(x, [[px + 34, y + 8], [px + 34, 206]], '#7d8a96', 3); x.fillStyle = '#e6ebf0'; x.strokeStyle = '#7d8a96'; x.lineWidth = 2; x.beginPath(); x.ellipse(px, y + 4, 36, 10, 0, 0, TAU); x.fill(); x.stroke();
      powder(x, px, y + 6, 46, 20, burnt ? (at ? ['#fff', '#e3e8ee', '#cfd6de'] : ['#26282c', '#3a3d42']) : [raw], 4.4);
      if (fire) { if (k === 'mg') { for (let j = 0; j < 12; j++) { const a = j / 12 * TAU + t * 2, r = 22 + Math.sin(t * 20 + j * 3) * 10; path(x, [[px, y - 8], [px + Math.cos(a) * r, y - 8 + Math.sin(a) * r]], '#e8a92c', 1.5); } disc(x, px, y - 8, 13, '#fff'); } else flame(x, px, y, 30, t, f1 === '#d8f0d0' ? '#8fcf8a' : f1, f2); }
      text(x, n, px, 26, 19, INK, 'center', true); text(x, !on ? '' : fire ? '燃燒！' : burnt ? (at ? '變白色粉末' : '表面變黑') : '加熱中', px, 50, 13, fire ? RED : DIM, 'center', true); text(x, at && T > at ? `${f1n(at)} 分` : '', px, 219, 12.5, DIM);
    });
    if (on && T >= 6.6 && !S.heat) { S.heat = true; update(); }
  }
  const f1n = v => v.toFixed(1);
  function update() {
    $('#rk-go').textContent = S.heat ? '🔥 再加熱一次' : '🔥 同時加熱'; $('#rk-info').innerHTML = S.heat ? RK_ORDER.map(k => { const r = RK.find(e => e[0] === k); return `<b>${r[1]}</b>：${r[6]}`; }).join('<br>') : '下面的時間是模擬的，只用來比較快慢。';
    $('#rk-seq').textContent = S.seq.map(k => RKN[k]).join(' ＞ '); host.querySelectorAll('[data-rk]').forEach(b => { setOn(b, S.seq.includes(b.dataset.rk)); }); kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#rk-go').addEventListener('click', () => { if (t0 !== -1 && now - t0 < 6.6) return; t0 = prefersReduced() ? now - 99 : now; if (prefersReduced()) S.heat = true; update(); });
  host.querySelectorAll('[data-rk]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.rk; if (!S.heat) { $('#rk-out').textContent = '✘ 先按「同時加熱」，看完再排。'; return; } if (S.sorted || S.seq.includes(k)) return; if (RK_ORDER[S.seq.length] === k) { S.seq.push(k); $('#rk-out').textContent = `✔ 第 ${S.seq.length} 名：${RKN[k]}`; if (S.seq.length === 4) S.sorted = true; } else $('#rk-out').textContent = `✘ ${RKN[k]}還不是下一名。剩下的裡面，誰最快燃燒？`; update(); }));
  ask(host, '#rk-out', 'a', 'last', () => { S.gold = true; }, '越不容易和氧結合，活性越小，排越後面。', update);
  ask(host, '#rk-out', 'o', 'na', () => { S.oil = true; }, '要泡在油裡，是因為它太容易和空氣、水反應。', update);
  update(); return () => L.stop();
}

/* ========== 2-2 搶氧擂台：誰能搶走誰的氧 ========== */
const GR_L = { Mg: ['鎂 Mg', 4], C: ['碳 C', 3], Fe: ['鐵 Fe', 2], Cu: ['銅 Cu', 1] };
const GR_R = { MgO: ['氧化鎂 MgO', 4, 'Mg'], CO2: ['二氧化碳 CO₂', 3, 'C'], Fe2O3: ['氧化鐵 Fe₂O₃', 2, 'Fe'], CuO: ['氧化銅 CuO', 1, 'Cu'] };
// 反應式、左邊原子數、右邊原子數、氧原子數、左邊的氧化物、右邊的元素
const GR_EQ = {
  'Mg+CO2': ['2Mg＋CO₂→2MgO＋C', 2, 1, 2, '氧化鎂（白色）', '碳（黑色）'], 'Mg+Fe2O3': ['3Mg＋Fe₂O₃→3MgO＋2Fe', 3, 2, 3, '氧化鎂（白色）', '鐵'], 'Mg+CuO': ['Mg＋CuO→MgO＋Cu', 1, 1, 1, '氧化鎂（白色）', '銅（紅色）'],
  'C+Fe2O3': ['3C＋2Fe₂O₃→3CO₂＋4Fe', 3, 4, 6, '二氧化碳', '鐵'], 'C+CuO': ['C＋2CuO→CO₂＋2Cu', 1, 2, 2, '二氧化碳', '銅（紅色）'], 'Fe+CuO': ['2Fe＋3CuO→Fe₂O₃＋3Cu', 2, 3, 3, '氧化鐵', '銅（紅色）']
};
const GR_MISSIONS = [
  { t: '讓鎂在二氧化碳中燃燒', ok: s => s.seen.has('Mg+CO2'), say: '鎂搶走二氧化碳的氧。鎂被氧化，二氧化碳被還原，留下黑色的碳。' },
  { t: '用碳把氧化銅變回銅', ok: s => s.seen.has('C+CuO'), say: '黑色的氧化銅失去氧，變成紅色的銅。' },
  { t: '找出兩組「不會反應」的組合', ok: s => s.no.size >= 2, say: '活性小的元素，搶不走活性大的元素的氧。' },
  { t: '回答：碳和氧化銅反應時，還原劑是哪一個？', ok: s => s.ans, say: '碳得到氧，自己被氧化，同時讓氧化銅還原，所以碳是還原劑。' }
];
function grabDemo(host, done) {
  host.innerHTML = `
    <p>左邊選一種元素，右邊選一種氧化物，加熱看看氧會不會搬家。</p>${missionHtml(GR_MISSIONS)}
    <p style="margin:8px 0 2px"><b>搶氧的人</b></p>${chips('l', Object.entries(GR_L).map(([k, v]) => [k, v[0]]), '選元素')}
    <p style="margin:8px 0 2px"><b>帶著氧的人</b></p>${chips('r', Object.entries(GR_R).map(([k, v]) => [k, v[0]]), '選氧化物')}
    <div class="demo-stage"><canvas id="gr-cv" aria-label="搶氧擂台"></canvas></div>
    <div class="row-btns"><button class="btn primary" id="gr-go">🔥 加熱</button></div>
    <p class="demo-out" id="gr-info"></p><p class="demo-out" aria-live="polite" id="gr-out"></p>
    <p style="margin:10px 0 4px"><b>C＋2CuO→CO₂＋2Cu，還原劑是哪一個？</b></p>${chips('a', [['cuo', '氧化銅 CuO'], ['c', '碳 C'], ['cu', '銅 Cu']], '選還原劑')}`;
  const W = 380, H = 250, x = pen(host.querySelector('#gr-cv'), W, H), $ = s => host.querySelector(s);
  const S = { l: 'Mg', r: 'CO2', seen: new Set(), no: new Set(), ans: false, run: false, end: false }, kit = missionKit(host, GR_MISSIONS, '#gr-out', done); let t0 = 0, now = 0;
  const key = () => S.l + '+' + S.r, same = () => GR_R[S.r][2] === S.l;
  const spread = (n, cx, r) => Array.from({ length: n }, (_, k) => { const c = n > 3 ? 2 : 1, row = Math.floor(k / c); return [cx + (c > 1 ? (k % 2 - 0.5) * r * 2.5 : 0), 122 + (row - (Math.ceil(n / c) - 1) / 2) * r * 2.5]; });
  function draw(t) {
    now = t; clear(x, W, H); const e = GR_EQ[key()], u = S.end ? 1 : S.run ? clamp((t - t0) / 3.2, 0, 1) : 0, rEl = GR_R[S.r][2];
    const nL = e ? e[1] : 2, nR = e ? e[2] : S.r === 'Fe2O3' ? 2 : 1, nO = e ? e[3] : { MgO: 1, CO2: 2, Fe2O3: 3, CuO: 1 }[S.r], r = nR > 3 || nL > 2 ? 19 : 23, A = spread(nL, 92, r), B = spread(nR, 288, r), mv = e ? clamp((u - 0.3) / 0.5, 0, 1) : 0, ez = mv * mv * (3 - 2 * mv);
    rrect(x, 10, 30, 164, 186, 16, mv >= 1 ? '#fff0e8' : '#f2f6fa', '#c8d2dc', 1.6); rrect(x, 206, 30, 164, 186, 16, mv >= 1 ? '#eaf6ee' : '#f2f6fa', '#c8d2dc', 1.6); if (u > 0 && u < 1) { glow(x, 190, 140, 90, '255,150,50', 0.55); flame(x, 190, 214, 34, t); }
    const wob = S.run && !S.end && !e ? Math.sin(t * 22) * 4 : 0; A.forEach(([a, b]) => atomBall(x, S.l, a + wob, b, r)); B.forEach(([a, b]) => atomBall(x, rEl, a, b, r));
    for (let k = 0; k < nO; k++) { const [a, b] = A[k % nL], [c, d] = B[k % nR], j = Math.floor(k / nR), i = Math.floor(k / nL), side = q => q % 2 ? -1 : 1, x0 = c + side(j) * r * 0.95, y0 = d - r * 0.72 * (j > 1 ? -1 : 1), x1 = a + side(i) * r * 0.95, y1 = b - r * 0.72 * (i > 1 ? -1 : 1); atomBall(x, 'O', lerp(x0, x1, ez), lerp(y0, y1, ez) - Math.sin(ez * Math.PI) * 46, r * 0.56); }
    text(x, mv >= 1 ? e[4] : GR_L[S.l][0], 92, 16, 15, INK, 'center', true); text(x, mv >= 1 ? e[5] : GR_R[S.r][0], 288, 16, 15, INK, 'center', true);
    if (mv >= 1) { text(x, '得到氧：被氧化', 92, 234, 15, RED, 'center', true); text(x, '失去氧：被還原', 288, 234, 15, BLUE, 'center', true); } else if (u >= 1) text(x, '沒有反應，氧沒有搬家', 190, 234, 16, DIM, 'center', true); else text(x, u > 0 ? '加熱中…' : '', 190, 234, 14, DIM);
    if (S.run && u >= 1) finish();
  }
  function finish() { S.run = false; S.end = true; if (GR_EQ[key()]) S.seen.add(key()); else S.no.add(key()); update(); }
  function update() {
    const e = GR_EQ[key()], a = GR_L[S.l][0].split(' ')[0], b = GR_R[S.r][0].split(' ')[0], c = GR_L[GR_R[S.r][2]][0].split(' ')[0];
    $('#gr-go').disabled = S.run || same(); $('#gr-info').innerHTML = same() ? '同一種元素，不用比賽。換一個試試看。' : !S.end ? `活性：鎂＞碳＞鐵＞銅。${a}搶得走${b}的氧嗎？` : e ? `<b>${e[0]}</b><br>還原劑：${a}（自己被氧化）　氧化劑：${b}（自己被還原）` : `${a}的活性比${c}小，搶不走氧。`;
    mark(host, [['l', S.l], ['r', S.r]]); kit.check(S); L.kick();
  }
  const L = loop(draw);
  [['l', 'l'], ['r', 'r']].forEach(([n]) => host.querySelectorAll(`[data-${n}]`).forEach(b => b.addEventListener('click', () => { S[n] = b.dataset[n]; S.run = S.end = false; $('#gr-out').textContent = ''; update(); })));
  $('#gr-go').addEventListener('click', () => { if (same()) return; S.end = false; S.run = true; t0 = now; if (prefersReduced()) finish(); else update(); });
  ask(host, '#gr-out', 'a', 'c', () => { S.ans = true; }, '還原劑是「自己被氧化」的物質。誰得到了氧？', update);
  update(); return () => L.stop();
}

/* ========== 2-3 高爐、碘液、氧化劑和還原劑 ========== */
const MAT = { ore: ['鐵礦', '#a8452c', '提供鐵'], coke: ['煤焦', '#30343b', '燃燒放熱，把氧搶走'], lime: ['灰石', '#d9d4c4', '除去砂石雜質'] };
const LIQ = { c: ['維生素 C 溶液', '#f6f3d8', 1], tea: ['綠茶', '#dfe3a0', 1], w: ['水', '#dceefa', 0] };
const AGENT = [['漂白水', 'ox', '次氯酸鈉把有色物質氧化成無色。'], ['維生素 C', 're', '它很容易被氧化，能保護其他成分。'], ['雙氧水', 'ox', '它能氧化色素，也常用來漂白。'], ['二氧化硫', 're', '它能把色素還原成無色。'], ['煉鐵用的煤焦', 're', '它把氧化鐵裡的氧搶走。'], ['胡蘿蔔素', 're', '它和維生素 C 一樣，是抗氧化劑。']];
const FU_MISSIONS = [
  { t: '放進三種原料，吹熱空氣，煉出鐵水', ok: s => s.iron, say: '煤焦搶走氧化鐵裡的氧，鐵就被還原出來了。' },
  { t: '把碘液滴進三種液體，看褐色會不會消失', ok: s => s.drop.size === 3, say: '維生素 C 和綠茶裡有還原劑，把碘還原成無色的碘離子。水裡沒有，所以還是褐色。' },
  { t: '替六張物質卡分類：氧化劑或還原劑', ok: s => s.sort, say: '氧化劑讓別人氧化，還原劑讓別人還原。' }
];
function furnaceDemo(host, done) {
  host.innerHTML = `
    <p>煉鐵、漂白、保存果汁，背後都是氧化還原。</p>${missionHtml(FU_MISSIONS)}
    ${chips('mode', [['fe', '🏭 煉鐵'], ['io', '🍋 碘液實驗'], ['so', '🗂️ 分類']], '選活動')}
    <div id="fu-lab"><div class="demo-stage"><canvas id="fu-cv" aria-label="高爐或碘液實驗"></canvas></div></div>
    <div id="fu-fe">${chips('mat', Object.entries(MAT).map(([k, v]) => [k, '加入' + v[0]]), '加入原料')}<div class="row-btns"><button class="btn primary" id="fu-go">💨 吹入熱空氣</button><button class="btn" id="fu-re">清空高爐</button></div></div>
    <div id="fu-io">${chips('liq', Object.entries(LIQ).map(([k, v]) => [k, '滴進' + v[0]]), '選液體')}</div>
    <div id="fu-so"><p style="font-size:22px;text-align:center;margin:8px 0"><b id="fu-card"></b></p>${chips('ag', [['ox', '氧化劑'], ['re', '還原劑']], '選分類')}</div>
    <p class="demo-out" id="fu-info"></p><p class="demo-out" aria-live="polite" id="fu-out"></p>`;
  const W = 380, H = 290, x = pen(host.querySelector('#fu-cv'), W, H), $ = s => host.querySelector(s);
  const S = { mode: 'fe', mat: [], run: false, end: false, iron: false, drop: new Set(), dt: {}, i: 0, sort: false }, kit = missionKit(host, FU_MISSIONS, '#fu-out', done); let t0 = 0, now = 0;
  const mix = (a, b, u) => { const p = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, k) => Math.round(lerp(v, B[k], u))).join(',')})`; };
  function draw(t) {
    now = t; clear(x, W, H);
    if (S.mode === 'fe') {
      const u = S.end ? 1 : S.run ? clamp((t - t0) / 5, 0, 1) : 0, hot = S.run || S.end; const shell = () => { x.beginPath(); x.moveTo(92, 34); x.lineTo(148, 34); x.lineTo(172, 150); x.lineTo(160, 236); x.lineTo(80, 236); x.lineTo(68, 150); x.closePath(); };
      shell(); x.fillStyle = '#e9edf1'; x.fill(); x.save(); shell(); x.clip();
      if (hot) { const g = x.createLinearGradient(0, 60, 0, 236); g.addColorStop(0, 'rgba(255,170,60,.12)'); g.addColorStop(1, `rgba(255,96,20,${0.35 + 0.5 * u})`); x.fillStyle = g; x.fillRect(60, 30, 120, 210); }
      S.mat.forEach((m, k) => { const y0 = 222 - k * 42 - (hot ? 26 : 0), n = hot ? Math.round(26 * (1 - u * 0.75)) : 26; for (let j = 0; j < n; j++) { const yy = y0 - hash(j + k * 40) * 34 + (hot ? ((t * 5 + j * 3) % 6) : 0); x.save(); x.translate(84 + hash(j * 3 + k) * 72, yy); x.rotate(j); x.fillStyle = hot && m === 'coke' ? mix('#30343b', '#ff6a2a', 0.4 + 0.4 * Math.sin(t * 3 + j)) : MAT[m][1]; x.fillRect(-6, -5, 12, 10); x.restore(); } });
      if (u > 0.3) { const h = 20 * clamp((u - 0.3) / 0.6, 0, 1); x.fillStyle = '#ff7a1a'; x.fillRect(60, 236 - h, 120, h); x.fillStyle = '#b9a98a'; x.fillRect(60, 236 - h - 8 * u, 120, 8 * u); } x.restore();
      shell(); x.strokeStyle = '#51606d'; x.lineWidth = 4; x.stroke(); rrect(x, 74, 236, 92, 18, 3, '#6b7682'); if (hot && u < 1) { for (let k = 0; k < 3; k++) { const v = (t * 0.7 + k / 3) % 1; disc(x, 108 + k * 12 + Math.sin(t * 2 + k) * 4, 30 - v * 28, 5 + v * 7, `rgba(150,160,170,${0.4 * (1 - v)})`); } [[24, 78], [216, 162]].forEach(([a, b]) => arrow(x, a, 202, b, 202, RED, 4)); }
      path(x, [[166, 230], [214, 248]], '#6b7682', 6); if (u > 0.45) { path(x, [[166, 228], [214, 246]], '#ff7a1a', 5); path(x, [[214, 246], [216, 262]], '#ff7a1a', 5); } rrect(x, 194, 254, 56, 26, 4, '#4a5560'); if (u > 0.5) rrect(x, 199, 256, 46, 8 + 10 * (u - 0.5) * 2 * 0.6, 3, '#ff7a1a');
      text(x, '熱空氣', 40, 186, 13, RED, 'center', true); ['ore', 'coke', 'lime'].forEach((m, k) => { const has = S.mat.includes(m); rrect(x, 232, 24 + k * 50, 138, 42, 8, has ? '#eaf6ee' : '#f4f6f8', has ? OK : '#c8d2dc', 1.6); rrect(x, 240, 34 + k * 50, 20, 20, 4, MAT[m][1]); text(x, MAT[m][0], 268, 36 + k * 50, 14, INK, 'left', true); text(x, MAT[m][2], 268, 54 + k * 50, 10.5, DIM, 'left'); });
      if (u > 0.5) text(x, '鐵水', 268, 268, 15, '#c24a08', 'left', true); if (u > 0.7) { text(x, '爐渣浮在上面', 262, 214, 13, DIM, 'left'); path(x, [[258, 214], [164, 214]], '#9aa5b0', 1.2); } if (S.run && u >= 1) { S.run = false; S.end = S.iron = true; update(); }
    } else if (S.mode === 'io') {
      Object.entries(LIQ).forEach(([k, [n, c, red]], i) => {
        const px = 70 + i * 120, d = S.dt[k], T = d === undefined ? -1 : S.drop.has(k) && prefersReduced() ? 9 : t - d, v = clamp((T - 0.7) / 0.6, 0, 1), f = red ? clamp((T - 1.6) / 1.4, 0, 1) : 0, col = v ? mix(c, '#a8571c', v * (1 - f) * 0.9) : c;
        rrect(x, px - 26, 90, 52, 140, [4, 4, 26, 26], 'rgba(225,240,250,.5)'); x.save(); x.beginPath(); x.roundRect ? x.roundRect(px - 24, 130, 48, 98, [0, 0, 24, 24]) : x.rect(px - 24, 130, 48, 98); x.fillStyle = col; x.fill(); x.restore(); rrect(x, px - 26, 90, 52, 140, [4, 4, 26, 26], null, '#51606d', 2.4);
        if (T >= 0 && T < 1.2) { rrect(x, px - 5, 34, 10, 34, 4, '#a8571c', '#51606d', 1.2); disc(x, px, 22, 10, '#4a5560'); for (let j = 0; j < 3; j++) { const q = clamp(T * 1.6 - j * 0.3, 0, 1); if (q > 0 && q < 1) disc(x, px, 72 + q * 58, 4, '#a8571c'); } }
        text(x, n, px, 248, 14, INK, 'center', true); if (T > 3) text(x, red ? '褐色消失' : '還是褐色', px, 270, 14.5, red ? OK : '#9a4a10', 'center', true); if (T > 3 && !S.drop.has(k)) { S.drop.add(k); update(); }
      });
    }
  }
  function update() {
    ['fe', 'io', 'so'].forEach(m => { $('#fu-' + m).hidden = S.mode !== m; }); $('#fu-lab').hidden = S.mode === 'so'; $('#fu-go').disabled = S.run; $('#fu-re').disabled = S.run; host.querySelectorAll('[data-mat]').forEach(b => { b.disabled = S.run || S.end; setOn(b, S.mat.includes(b.dataset.mat)); });
    const c = AGENT[S.i]; $('#fu-card').textContent = c ? c[0] : '分類完成！';
    $('#fu-info').innerHTML = S.mode === 'fe' ? (S.end ? '<b>Fe₂O₃＋3CO→2Fe＋3CO₂</b><br>氧化鐵失去氧，被還原。煤焦燃燒產生的一氧化碳是還原劑。' : `已加入：${S.mat.map(m => MAT[m][0]).join('、') || '還沒有'}`) : S.mode === 'io' ? '碘液是褐色的。遇到還原劑，會變成無色的碘離子。' : c ? `第 <b>${S.i + 1}</b> 張，共 ${AGENT.length} 張` : [['ox', '氧化劑'], ['re', '還原劑']].map(([k, n]) => `<b>${n}</b>：${AGENT.filter(e => e[1] === k).map(e => e[0]).join('、')}`).join('<br>');
    mark(host, [['mode', S.mode]]); kit.check(S); L.kick();
  }
  const L = loop(draw), say = s => { $('#fu-out').textContent = s; };
  host.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { S.mode = b.dataset.mode; say(''); update(); }));
  host.querySelectorAll('[data-mat]').forEach(b => b.addEventListener('click', () => { const m = b.dataset.mat; if (!S.mat.includes(m)) S.mat.push(m); update(); }));
  $('#fu-go').addEventListener('click', () => { if (S.end) { say('鐵水已經流出來了。想再煉一次，先按「清空高爐」。'); return; } const miss = Object.keys(MAT).filter(m => !S.mat.includes(m)); if (miss.length) { say(`✘ 還少了${miss.map(m => MAT[m][0]).join('、')}。`); return; } S.run = true; t0 = now; say(''); if (prefersReduced()) { S.run = false; S.end = S.iron = true; } update(); });
  $('#fu-re').addEventListener('click', () => { S.mat = []; S.end = false; update(); });
  host.querySelectorAll('[data-liq]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.liq; S.dt[k] = now; if (prefersReduced()) S.drop.add(k); update(); }));
  host.querySelectorAll('[data-ag]').forEach(b => b.addEventListener('click', () => { const c = AGENT[S.i]; if (!c) return; if (b.dataset.ag === c[1]) { say(`✔ ${c[0]}：${c[2]}`); S.i++; if (S.i >= AGENT.length) S.sort = true; } else say('✘ 再想想：它是讓別人氧化，還是自己容易被氧化？'); update(); }));
  update(); return () => L.stop();
}

export const DEMOS = {
  burn: { title: '燃燒和酸鹼測試', fn: burnDemo },
  rank: { title: '活性大賽', fn: rankDemo },
  grab: { title: '搶氧擂台', fn: grabDemo },
  furnace: { title: '煉鐵和還原劑', fn: furnaceDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
