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
const flame = (x, px, py, s, t, on = true) => { if (!on) return; [['#ff8b3d', 1], ['#ffd43b', 0.55]].forEach(([c, k]) => { const h = s * k * (1 + Math.sin(t * 9 + k * 4) * 0.12); x.fillStyle = c; x.beginPath(); x.moveTo(px - s * 0.42 * k, py); x.quadraticCurveTo(px - s * 0.4 * k, py - h * 0.7, px, py - h * 1.35); x.quadraticCurveTo(px + s * 0.4 * k, py - h * 0.7, px + s * 0.42 * k, py); x.closePath(); x.fill(); }); };
const ELC = { H: ['#eef2f8', INK], O: ['#d6402f', '#fff'], C: ['#3a3f4a', '#fff'], N: ['#2f6fd0', '#fff'] };
function atomBall(x, el, px, py, r) {      // 寫著元素符號的原子球
  const [c, f] = ELC[el]; disc(x, px, py, r, c); x.strokeStyle = 'rgba(30,45,60,.55)'; x.lineWidth = 1.4; x.beginPath(); x.arc(px, py, r, 0, TAU); x.stroke(); disc(x, px - r * 0.35, py - r * 0.4, r * 0.2, 'rgba(255,255,255,.55)'); if (r > 8) text(x, el, px, py + 0.5, r * 0.95, f, 'center', true);
}

/* ========== 1-1 藥水反應室：變色、氣體、沉澱、溫度、分類 ========== */
const RX = {
  cu: ['🔵 硫酸銅', '藍色的硫酸銅晶體，加熱以後會變成什麼樣子？'], gas: ['🫧 大理石', '大理石加鹽酸，把產生的氣體通入澄清石灰水。'],
  ppt: ['⚪ 混合溶液', '兩杯都是透明的：碳酸鈉溶液和氯化鈣溶液。倒在一起會怎樣？'], heat: ['🌡️ 氧化鈣', '把氧化鈣（生石灰）放進水裡，看溫度計。'], sort: ['🗂️ 分類', '']
};
const CHG = { p: '物理變化', c: '化學變化' };
const CASES = [['冰塊熔化成水', 'p', '還是 H₂O，只是狀態改變。'], ['鐵釘生鏽', 'c', '鐵變成了鐵鏽，是新的物質。'], ['打開汽水冒泡', 'p', '二氧化碳本來就溶在汽水裡。'], ['蛋殼泡醋冒泡', 'c', '碳酸鈣和醋反應，產生二氧化碳。'], ['水彩顏料加水變淡', 'p', '只是把顏料稀釋，沒有新物質。'], ['蘋果切開後變褐色', 'c', '果肉的成分和氧反應，產生褐色的物質。'], ['紙張撕成碎片', 'p', '只改變形狀和大小，還是紙。'], ['紙張燒成灰', 'c', '燃燒產生二氧化碳、水和灰燼。']];
const RE_MISSIONS = [
  { t: '加熱硫酸銅晶體，再滴水讓它變回來', ok: s => s.cu, say: '加熱：藍色變白色，吸熱。加水：白色變藍色，放熱。' },
  { t: '讓澄清石灰水變混濁', ok: s => s.gas, say: '大理石和鹽酸產生二氧化碳，二氧化碳使石灰水變混濁。' },
  { t: '混合兩杯透明的溶液，做出沉澱', ok: s => s.ppt, say: '白色固體是碳酸鈣，難溶於水，慢慢沉到杯底。' },
  { t: '不用火，讓水溫上升', ok: s => s.heat, say: '氧化鈣＋水→氫氧化鈣，放出熱量。自熱食品就是用這個方法。' },
  { t: '把 8 張變化卡全部分類正確', ok: s => s.sort, say: '判斷的關鍵：有沒有產生新的物質。' }
];
function beaker(x, px, py, w, h, level, col) {      // 燒杯：px 中心、py 底部
  if (level > 0) rrect(x, px - w / 2 + 2, py - level, w - 4, level, [0, 0, 7, 7], col);
  x.strokeStyle = '#51606d'; x.lineWidth = 2.6; x.lineJoin = 'round'; x.beginPath(); x.moveTo(px - w / 2 - 5, py - h); x.lineTo(px - w / 2, py - h + 6); x.lineTo(px - w / 2, py - 6); x.quadraticCurveTo(px - w / 2, py, px - w / 2 + 7, py); x.lineTo(px + w / 2 - 7, py); x.quadraticCurveTo(px + w / 2, py, px + w / 2, py - 6); x.lineTo(px + w / 2, py - h); x.stroke();
}
const mixCol = (a, b, u) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), [A, B] = [p(a), p(b)]; return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], u))).join(',')})`; };
function reactDemo(host, done) {
  host.innerHTML = `
    <p>做實驗，找出化學反應的線索。實驗在螢幕上做，不用怕燙到！</p>${missionHtml(RE_MISSIONS)}
    ${chips('mode', Object.entries(RX).map(([k, v]) => [k, v[0]]), '選實驗')}
    <div id="re-lab"><div class="demo-stage"><canvas id="re-cv" aria-label="化學反應實驗裝置"></canvas></div></div>
    <p class="demo-out" id="re-info"></p><p class="demo-out" aria-live="polite" id="re-out"></p>
    <div class="row-btns" id="re-run"><button class="btn primary" id="re-go"></button></div>
    <div id="re-sort" hidden><p style="font-size:22px;text-align:center;margin:8px 0"><b id="re-card"></b></p>${chips('kind', Object.entries(CHG), '選分類')}</div>`;
  const W = 380, H = 280, x = pen(host.querySelector('#re-cv'), W, H), $ = s => host.querySelector(s);
  const S = { mode: 'cu', step: 0, busy: false, cu: false, gas: false, ppt: false, heat: false, sort: false, i: 0 }, kit = missionKit(host, RE_MISSIONS, '#re-out', done), DUR = { cu: 3, gas: 5, ppt: 3.4, heat: 4 };
  const t0 = { cu: null, gas: null, ppt: null, heat: null }; let now = 0;
  const prog = t => t0[S.mode] === null ? 0 : clamp((t - t0[S.mode]) / DUR[S.mode], 0, 1);
  function thermo(px, py, h, deg) { rrect(x, px - 6, py - h, 12, h, 6, '#fff', '#51606d', 2); const k = clamp((deg - 10) / 70, 0, 1); x.fillStyle = RED; x.fillRect(px - 2.5, py - 6 - (h - 16) * k, 5, (h - 16) * k + 6); disc(x, px, py + 4, 10, RED); }
  function draw(t) {
    now = t; clear(x, W, H); const u = prog(t), on = u > 0 && u < 1;
    if (S.mode === 'cu') {
      const w = S.step === 0 ? 0 : S.step === 1 ? u : 1 - u, col = mixCol('#1f6fd6', '#f1f4f7', w);
      rrect(x, 70, 176, 170, 9, 4, '#8a97a3'); [[88, 240], [222, 240]].forEach(([a, b]) => path(x, [[a, 184], [a, b]], '#8a97a3', 5));
      x.save(); x.beginPath(); x.moveTo(98, 142); x.quadraticCurveTo(104, 175, 155, 175); x.quadraticCurveTo(206, 175, 212, 142); x.closePath(); x.fillStyle = 'rgba(225,240,250,.7)'; x.fill(); x.strokeStyle = '#51606d'; x.lineWidth = 2.6; x.stroke(); x.restore();
      for (let k = 0; k < 46; k++) { const a = 114 + hash(k) * 82, b = 168 - hash(k + 50) * 26 * (1 - Math.abs(a - 155) / 60), r = 4 + hash(k + 9) * 4; spill(x, [[a - r, b], [a, b - r], [a + r, b], [a, b + r * 0.8]], col); path(x, [[a - r, b], [a, b - r], [a + r, b]], 'rgba(30,60,120,.35)', 1); }
      if (S.step === 1 && on) { flame(x, 155, 232, 34, t); for (let k = 0; k < 8; k++) { const v = (t * 0.5 + k / 8) % 1; disc(x, 130 + hash(k) * 50 + Math.sin(t * 2 + k) * 5, 132 - v * 90, 5 + v * 7, `rgba(150,170,190,${0.45 * (1 - v)})`); } } rrect(x, 137, 234, 36, 32, 5, '#4a5d8f');
      if (S.step === 2 && on) for (let k = 0; k < 3; k++) { const v = (t * 1.3 + k / 3) % 1; disc(x, 155, 62 + v * 76, 5, '#4aa3e8'); } if (S.step === 2) { rrect(x, 146, 6, 18, 28, 8, '#e06a5c'); rrect(x, 150, 34, 10, 22, 3, 'rgba(225,240,250,.9)', '#51606d', 2); }
      text(x, S.step === 0 ? '藍色晶體' : S.step === 1 ? (u < 1 ? '加熱中…' : '白色粉末') : (u < 1 ? '滴水中…' : '變回藍色'), 298, 118, 18, INK, 'center', true); if (S.step && u >= 1) { text(x, S.step === 1 ? '吸收熱量' : '放出熱量', 298, 146, 16, S.step === 1 ? BLUE : RED, 'center', true); text(x, S.step === 1 ? '水蒸氣跑掉了' : '再和水結合', 298, 170, 14, DIM); }
    } else if (S.mode === 'gas') {
      beaker(x, 292, 246, 92, 100, 66, mixCol('#d8ecf8', '#f4f4ee', clamp(u * 1.5 - 0.5, 0, 1))); const m = clamp(u * 1.5 - 0.5, 0, 1); for (let k = 0; k < 60 * m; k++) disc(x, 252 + hash(k) * 80, 186 + hash(k + 40) * 56, 2.4, '#b9bcae');
      x.beginPath(); x.moveTo(94, 118); x.lineTo(94, 150); x.lineTo(52, 236); x.quadraticCurveTo(50, 246, 60, 246); x.lineTo(156, 246); x.quadraticCurveTo(166, 246, 164, 236); x.lineTo(122, 150); x.lineTo(122, 118); x.closePath(); x.fillStyle = 'rgba(225,240,250,.55)'; x.fill();
      spill(x, [[68, 206], [148, 206], [162, 240], [156, 245], [60, 245], [54, 240]], 'rgba(160,205,240,.75)'); [[82, 238, 11], [104, 236, 13], [126, 239, 10], [94, 226, 8]].forEach(([a, b, r], k) => { const q = r * (1 - 0.35 * u); spill(x, [[a - q, b + 5], [a - q * 0.7, b - q * 0.7], [a + q * 0.4, b - q], [a + q, b + 3]], k % 2 ? '#c9c4ba' : '#ddd8cd'); });
      x.strokeStyle = '#51606d'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(94, 118); x.lineTo(94, 150); x.lineTo(52, 236); x.quadraticCurveTo(50, 246, 60, 246); x.lineTo(156, 246); x.quadraticCurveTo(166, 246, 164, 236); x.lineTo(122, 150); x.lineTo(122, 118); x.stroke(); rrect(x, 90, 106, 36, 18, 4, '#a87148');
      const P = [[108, 130], [108, 70], [292, 70], [292, 228]]; path(x, P, '#8a97a3', 8); path(x, P, '#e9f2f8', 4); if (on) { for (let k = 0; k < 9; k++) { const v = (t * 0.35 + k / 9) % 1, q = along(P, v); disc(x, q[0], q[1], 3.2, '#7a8794'); } for (let k = 0; k < 14; k++) { const v = (t * 1.1 + k / 14) % 1; disc(x, 74 + hash(k) * 66, 236 - v * 30, 2.8, 'rgba(255,255,255,.95)'); } for (let k = 0; k < 5; k++) { const v = (t * 1.2 + k / 5) % 1; disc(x, 292 + (hash(k) - 0.5) * 30 * v, 226 - v * 44, 4, 'rgba(255,255,255,.95)'); } }
      text(x, '大理石＋鹽酸', 108, 264, 14.5, INK, 'center', true); text(x, '石灰水', 292, 264, 14.5, INK, 'center', true); text(x, u >= 1 ? '變混濁了！' : on ? '二氧化碳 CO₂' : '澄清透明', 200, on ? 50 : 118, 15.5, u >= 1 ? RED : DIM, 'center', true);
    } else if (S.mode === 'ppt') {
      const p = clamp(u * 2.5, 0, 1), f = clamp(u * 1.8 - 0.5, 0, 1), s = clamp(u * 1.8 - 0.8, 0, 1); beaker(x, 170, 246, 130, 120, 48 + 34 * p, 'rgba(190,222,244,.7)');
      if (f > 0) for (let k = 0; k < 150 * f; k++) { const y0 = 170 + hash(k + 70) * 70, y1 = 243 - hash(k + 20) * 13; disc(x, 110 + hash(k) * 120, lerp(y0, y1, s), 3, k % 3 ? '#ffffff' : '#dfe6ec'); disc(x, 110 + hash(k) * 120, lerp(y0, y1, s), 1, '#b7c3cd'); }
      x.save(); x.translate(lerp(288, 262, p), lerp(120, 96, p)); x.rotate(-1.15 * Math.min(1, p * 3)); beaker(x, 0, 40, 66, 74, 40 * (1 - p) + 0.01, 'rgba(190,222,244,.85)'); x.restore(); if (p > 0.15 && p < 1) path(x, [[222, 116], [212, 132], [208, 196]], 'rgba(150,200,236,.9)', 7);
      text(x, u >= 1 ? '混合後的溶液' : '碳酸鈉溶液', 170, 264, 14.5, INK, 'center', true); if (!u) text(x, '氯化鈣溶液', 290, 182, 14.5, INK, 'center', true); if (u >= 1) { path(x, [[232, 238], [262, 226]], RED, 2); text(x, '白色沉澱', 306, 218, 16, RED, 'center', true); text(x, '碳酸鈣 CaCO₃', 306, 240, 13.5, DIM); }
    } else if (S.mode === 'heat') {
      const deg = 25 + 40 * u; beaker(x, 150, 246, 140, 120, 80, 'rgba(170,212,242,.7)'); if (t0.heat !== null) for (let k = 0; k < 26; k++) { const a = 92 + hash(k) * 110, b = 242 - hash(k + 5) * 14, r = 4 + hash(k + 8) * 4; spill(x, [[a - r, b + 3], [a - r * 0.4, b - r], [a + r, b - r * 0.3], [a + r * 0.6, b + 3]], k % 2 ? '#fff' : '#e4e7ea'); path(x, [[a - r * 0.4, b - r], [a + r, b - r * 0.3]], '#b7c3cd', 1); }
      if (u > 0.35) for (let k = 0; k < 9; k++) { const v = (t * 0.4 + k / 9) % 1; disc(x, 100 + hash(k) * 100 + Math.sin(t * 2 + k) * 6, 158 - v * 100, 6 + v * 9, `rgba(170,185,200,${0.4 * (1 - v) * u})`); }
      thermo(196, 226, 170, deg); text(x, `${Math.round(deg)}°C`, 296, 116, 34, u > 0.5 ? RED : INK, 'center', true); text(x, u >= 1 ? '放熱反應' : on ? '溫度上升中…' : '室溫的水', 296, 150, 16, u >= 1 ? RED : DIM, 'center', true); if (!u) { rrect(x, 262, 186, 68, 46, 6, '#fff', '#51606d', 2); text(x, '氧化鈣', 296, 204, 14, INK, 'center', true); text(x, 'CaO', 296, 221, 12.5, DIM); }
    }
    if (u >= 1 && S.busy) { S.busy = false; if (S.mode !== 'cu') S[S.mode] = true; else if (S.step === 2) S.cu = true; update(); }
  }
  const btnText = () => ({ cu: S.step === 1 ? '💧 滴水' : '🔥 加熱', gas: '🫗 加入鹽酸', ppt: '🫗 倒在一起', heat: '⚪ 放入氧化鈣' }[S.mode]);
  function update() {
    const so = S.mode === 'sort'; $('#re-lab').hidden = $('#re-run').hidden = so; $('#re-sort').hidden = !so; $('#re-go').textContent = btnText(); $('#re-go').disabled = S.busy;
    const c = CASES[S.i]; $('#re-card').textContent = c ? c[0] : '分類完成！';
    $('#re-info').innerHTML = so ? (c ? `第 <b>${S.i + 1}</b> 張，共 ${CASES.length} 張。這是哪一種變化？` : Object.entries(CHG).map(([k, n]) => `<b>${n}</b>：${CASES.filter(e => e[1] === k).map(e => e[0]).join('、')}`).join('<br>'))
      : S[S.mode] || (S.mode === 'cu' && S.step === 1 && !S.busy) ? { cu: S.step === 1 ? '藍色變成白色。現在滴水看看！' : '硫酸銅晶體 ⇄ 白色硫酸銅＋水', gas: 'CaCO₃＋2HCl→CaCl₂＋H₂O＋<b>CO₂</b>', ppt: 'Na₂CO₃＋CaCl₂→2NaCl＋<b>CaCO₃</b>（沉澱）', heat: 'CaO＋H₂O→<b>Ca(OH)₂</b>，放出熱量' }[S.mode] : S.mode === 'cu' && S.step === 2 ? '在白色粉末上滴水，看看顏色怎麼變。' : RX[S.mode][1];
    host.querySelectorAll('[data-mode]').forEach(b => setOn(b, b.dataset.mode === S.mode)); kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#re-go').addEventListener('click', () => { if (S.mode === 'cu') S.step = S.step === 1 ? 2 : 1; t0[S.mode] = prefersReduced() ? -99 : now; S.busy = true; $('#re-out').textContent = ''; update(); });
  host.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { if (S.busy) { S.busy = false; t0[S.mode] = null; if (S.mode === 'cu') S.step = 0; } S.mode = b.dataset.mode; $('#re-out').textContent = ''; update(); }));
  host.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => { const c = CASES[S.i]; if (!c) return; if (b.dataset.kind === c[1]) { $('#re-out').textContent = `✔ ${c[0]}：${c[2]}`; S.i++; if (S.i >= CASES.length) S.sort = true; } else $('#re-out').textContent = '✘ 再想想：有沒有產生新的物質？'; update(); }));
  update();
  return () => L.stop();
}

/* ========== 1-2 守恆天平：蓋上或打開蓋子 ========== */
const MA = {      // 名稱、反應式、打開時的質量變化（公克）、打開時的說明
  ppt: ['碳酸鈉＋氯化鈣', '產生白色沉澱', 0, '沉澱留在瓶子裡，沒有氣體進出，讀數不變。'],
  gas: ['大理石＋鹽酸', '產生二氧化碳', -2.2, '二氧化碳跑到空氣中，讀數變小。'],
  steel: ['燃燒鋼絲絨', '鐵和氧結合', 1.6, '空氣中的氧和鐵結合，讀數變大。']
};
const MS_MISSIONS = [
  { t: '不蓋蓋子做沉澱反應，看讀數', ok: s => s.log.ppt0, say: '沒有氣體進出，所以不蓋蓋子讀數也不變。' },
  { t: '大理石＋鹽酸：蓋上、打開各做一次', ok: s => s.log.gas0 && s.log.gas1, say: '蓋上時讀數不變；打開時二氧化碳跑掉，讀數變小。' },
  { t: '找出讓讀數「變大」的方法', ok: s => s.log.steel0, say: '打開蓋子燃燒鋼絲絨。鐵和空氣中的氧結合，固體變重了。' },
  { t: '回答：16 公克的硫燃燒，需要多少氧？', ok: s => s.ans, say: '生成物的總質量＝反應物的總質量，32－16＝16 公克。' }
];
function massDemo(host, done) {
  host.innerHTML = `
    <p>選一個反應，決定要不要蓋蓋子，再看天平的讀數。</p>${missionHtml(MS_MISSIONS)}
    ${chips('rx', Object.entries(MA).map(([k, v]) => [k, v[0]]), '選反應')}
    ${chips('lid', [['1', '🔒 蓋上蓋子'], ['0', '🔓 打開蓋子']], '選蓋子')}
    <div class="demo-stage"><canvas id="ms-cv" aria-label="放在電子天平上的瓶子"></canvas></div>
    <div class="row-btns"><button class="btn primary" id="ms-go">▶ 開始反應</button></div>
    <p class="demo-out" aria-live="polite" id="ms-out"></p><div id="ms-tb" style="overflow-x:auto"></div>
    <p style="margin:10px 0 4px"><b>16 公克的硫完全燃燒，生成 32 公克的二氧化硫。用掉多少公克的氧氣？</b></p>
    ${chips('a', [['48', '48 公克'], ['16', '16 公克'], ['32', '32 公克']], '選氧氣的質量')}`;
  const W = 380, H = 290, x = pen(host.querySelector('#ms-cv'), W, H), $ = s => host.querySelector(s), M0 = 200;
  const S = { rx: 'ppt', lid: '1', log: {}, ans: false, busy: false }, kit = missionKit(host, MS_MISSIONS, '#ms-out', done); let t0 = null, now = 0;
  const jar = () => { x.beginPath(); x.moveTo(152, 62); x.lineTo(152, 86); x.quadraticCurveTo(116, 96, 116, 124); x.lineTo(116, 200); x.quadraticCurveTo(116, 212, 128, 212); x.lineTo(252, 212); x.quadraticCurveTo(264, 212, 264, 200); x.lineTo(264, 124); x.quadraticCurveTo(264, 96, 228, 86); x.lineTo(228, 62); };
  function draw(t) {
    now = t; clear(x, W, H); const u = t0 === null ? 0 : clamp((t - t0) / 3.6, 0, 1), on = u > 0 && u < 1, open = S.lid === '0', m = M0 + (open ? MA[S.rx][2] * u : 0);
    rrect(x, 90, 212, 200, 12, 4, '#8a97a3'); rrect(x, 70, 224, 240, 58, 10, '#4a5d8f'); rrect(x, 122, 234, 136, 38, 6, '#d8f2d0', '#2b3a5c', 2); text(x, `${m.toFixed(1)} g`, 190, 254, 25, '#1d3b1a', 'center', true);
    jar(); x.closePath(); x.fillStyle = 'rgba(225,240,250,.45)'; x.fill();
    if (S.rx === 'steel') {
      const hot = on ? 1 : 0; for (let k = 0; k < 26; k++) { const a = hash(k) * TAU, r = 14 + hash(k + 30) * 24, cx = 190 + Math.cos(a) * r * 0.9, cy = 172 + Math.sin(a) * r * 0.7; x.strokeStyle = hot && (k + Math.floor(t * 6)) % 3 === 0 ? '#ff9b2f' : mixCol('#8b959e', '#5a3f38', u); x.lineWidth = 2.6; x.beginPath(); x.arc(cx, cy, 10 + hash(k + 60) * 12, a, a + 2.6); x.stroke(); }
      if (on) { const g = x.createRadialGradient(190, 170, 6, 190, 170, 62); g.addColorStop(0, 'rgba(255,190,60,.75)'); g.addColorStop(1, 'rgba(255,190,60,0)'); x.fillStyle = g; x.fillRect(120, 104, 140, 106); }
      for (let k = 0; k < 7; k++) { const free = k < 5 * (1 - u) + 2 || !open; if (open) { if (on) { const v = (t * 0.6 + k / 7) % 1, a = lerp(190 + (hash(k) - 0.5) * 180, 190, v), b = lerp(14, 160, v); atomBall(x, 'O', a - 6, b, 7); atomBall(x, 'O', a + 6, b, 7); } } else if (free && hash(k + 3) > 0.75 * u) { const a = 132 + hash(k) * 112, b = 108 + hash(k + 11) * 32 + Math.sin(t * 2 + k) * 4; atomBall(x, 'O', a - 5, b, 6); atomBall(x, 'O', a + 5, b, 6); } }
    } else {
      rrect(x, 118, 156, 144, 54, [0, 0, 11, 11], S.rx === 'ppt' ? 'rgba(190,222,244,.85)' : 'rgba(160,205,240,.8)');
      if (S.rx === 'ppt') { if (u) for (let k = 0; k < 130 * Math.min(1, u * 2); k++) { const s = clamp(u * 2 - 1, 0, 1), q = lerp(162 + hash(k + 40) * 44, 207 - hash(k + 20) * 9, s); disc(x, 126 + hash(k) * 128, q, 2.8, k % 3 ? '#fff' : '#dde5eb'); disc(x, 126 + hash(k) * 128, q, 0.9, '#a9b7c2'); } }
      else {
        [[160, 11], [186, 13], [214, 11], [234, 8]].forEach(([a, r], k) => { const q = r * (1 - 0.35 * u); spill(x, [[a - q, 208], [a - q * 0.7, 206 - q], [a + q * 0.4, 204 - q * 1.2], [a + q, 208]], k % 2 ? '#c9c4ba' : '#e2ddd2'); }); if (on) for (let k = 0; k < 16; k++) { const v = (t + k / 16) % 1; disc(x, 146 + hash(k) * 100, 200 - v * 42, 2.8, '#fff'); }
        const co2 = (a, b) => { atomBall(x, 'O', a - 10, b, 6); atomBall(x, 'O', a + 10, b, 6); atomBall(x, 'C', a, b, 7); }; if (u) for (let k = 0; k < 6; k++) { if (open) { if (on) { const v = (t * 0.45 + k / 6) % 1; co2(190 + Math.sin(k * 2 + t) * 14 + (hash(k) - 0.5) * 150 * Math.max(0, v - 0.5) * 2, 150 - v * 140); } } else if (k < 6 * u) co2(142 + (k % 3) * 46 + Math.sin(t + k) * 4, 112 + Math.floor(k / 3) * 24 + Math.cos(t * 1.3 + k) * 4); }
      }
    }
    jar(); x.strokeStyle = '#51606d'; x.lineWidth = 3; x.stroke(); path(x, [[146, 62], [234, 62]], open ? 'rgba(0,0,0,0)' : '#51606d', 3); if (open) { path(x, [[148, 62], [156, 62]], '#51606d', 4); path(x, [[224, 62], [232, 62]], '#51606d', 4); x.save(); x.translate(56, 200); rrect(x, -30, -6, 60, 18, 5, '#a87148', '#6b4a2a', 2); x.restore(); } else rrect(x, 144, 44, 92, 22, 5, '#a87148', '#6b4a2a', 2);
    text(x, open ? '開放' : '密閉', 322, 150, 17, open ? RED : BLUE, 'center', true); text(x, u >= 1 ? '反應後' : on ? '反應中…' : '反應前', 322, 174, 14.5, DIM); if (u >= 1) text(x, !open || !MA[S.rx][2] ? '讀數不變' : MA[S.rx][2] > 0 ? '變大了' : '變小了', 322, 200, 16, INK, 'center', true);
    if (u >= 1 && S.busy) { S.busy = false; S.log[S.rx + S.lid] = true; $('#ms-out').textContent = '✔ ' + (open ? MA[S.rx][3] : '蓋子蓋緊了，沒有物質進出，讀數不變。'); update(); }
  }
  function update() {
    $('#ms-go').disabled = S.busy; const c = (k, l) => S.log[k + l] ? (M0 + (l === '0' ? MA[k][2] : 0)).toFixed(1) + ' g' : '？';
    $('#ms-tb').innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:14px;text-align:center"><tr>${['反應', '反應前', '蓋上，反應後', '打開，反應後'].map(h => `<th style="padding:5px;border-bottom:2px solid var(--line)">${h}</th>`).join('')}</tr>${Object.entries(MA).map(([k, v]) => `<tr>${[v[0], '200.0 g', c(k, '1'), c(k, '0')].map(z => `<td style="padding:5px;border-bottom:1px solid var(--line)">${z}</td>`).join('')}</tr>`).join('')}</table>`;
    [['rx', S.rx], ['lid', S.lid]].forEach(([n, v]) => host.querySelectorAll(`[data-${n}]`).forEach(b => setOn(b, b.dataset[n] === v))); kit.check(S); L.kick();
  }
  const L = loop(draw);
  ['rx', 'lid'].forEach(n => host.querySelectorAll(`[data-${n}]`).forEach(b => b.addEventListener('click', () => { S[n] = b.dataset[n]; S.busy = false; t0 = null; $('#ms-out').textContent = `${MA[S.rx][0]}：${MA[S.rx][1]}。${S.lid === '1' ? '蓋子蓋緊了。' : '蓋子打開了。'}`; update(); })));
  $('#ms-go').addEventListener('click', () => { t0 = prefersReduced() ? -99 : now; S.busy = true; $('#ms-out').textContent = ''; update(); });
  ask(host, '#ms-out', 'a', '16', () => { S.ans = true; }, '硫的質量＋氧的質量＝二氧化硫的質量。', update);
  update();
  return () => L.stop();
}

/* ========== 1-3 莫耳秤：質量、莫耳數、粒子數 ========== */
const SUB = { C: ['碳', 'C', 12, '原子'], H2O: ['水', 'H₂O', 18, '分子'], O2: ['氧氣', 'O₂', 32, '分子'], CO2: ['二氧化碳', 'CO₂', 44, '分子'] };
const SHAPE = {      // 分子的樣子：[元素, x, y]，單位＝半徑
  C: [['C', 0, 0]], H2: [['H', -0.6, 0], ['H', 0.6, 0]], O2: [['O', -0.75, 0], ['O', 0.75, 0]], N2: [['N', -0.75, 0], ['N', 0.75, 0]], H2O: [['H', -0.95, 0.6], ['H', 0.95, 0.6], ['O', 0, -0.15]], CO2: [['O', -1.4, 0], ['O', 1.4, 0], ['C', 0, 0]],
  NH3: [['H', -1.05, 0.35], ['H', 1.05, 0.35], ['H', 0, 1.05], ['N', 0, -0.15]], CH4: [['H', 0, -1.15], ['H', -1.1, 0.35], ['H', 1.1, 0.35], ['H', 0, 1.15], ['C', 0, 0]]
};
const molecule = (x, f, px, py, r) => SHAPE[f].forEach(([e, a, b]) => atomBall(x, e, px + a * r, py + b * r, r * (e === 'H' ? 0.62 : 0.88)));
const sci = m => { const v = m * 6; return v >= 10 ? `${f1(v / 10)}×10²⁴` : `${f1(v)}×10²³`; };
const ML_MISSIONS = [
  { t: '秤出 1 莫耳的水', ok: s => s.a, say: '水的分子量是 18，所以 1 莫耳的水是 18 公克。' },
  { t: '秤出 88 公克的二氧化碳', ok: s => s.b, say: '88÷44＝2，所以是 2 莫耳。' },
  { t: '放入 3×10²³ 個氧分子', ok: s => s.c, say: '3×10²³ 個是 0.5 莫耳，質量是 0.5×32＝16 公克。' },
  { t: '回答：36 公克的水和 88 公克的二氧化碳，什麼一樣多？', ok: s => s.ans, say: '36÷18＝2，88÷44＝2。都是 2 莫耳，分子數一樣多。' }
];
function molesDemo(host, done) {
  host.innerHTML = `
    <p>選一種物質，拉動滑桿改變莫耳數，再看秤上的公克數。</p>${missionHtml(ML_MISSIONS)}
    ${chips('sub', Object.entries(SUB).map(([k, v]) => [k, `${v[0]} ${v[1]}`]), '選物質')}
    <div class="demo-stage"><canvas id="ml-cv" aria-label="秤上的物質和粒子數"></canvas></div>
    <div class="sliders"><label>莫耳數 <b id="ml-nl"></b><input type="range" id="ml-n" min="0" max="3" step="0.5" value="0" aria-label="莫耳數"></label></div>
    <p class="demo-out" id="ml-info"></p><p class="demo-out" aria-live="polite" id="ml-out"></p>
    <p style="margin:10px 0 4px"><b>36 公克的水和 88 公克的二氧化碳，什麼一樣多？</b></p>
    ${chips('a', [['m', '質量'], ['atom', '原子總數'], ['mol', '分子數']], '選答案')}`;
  const W = 380, H = 270, x = pen(host.querySelector('#ml-cv'), W, H), $ = s => host.querySelector(s);
  const S = { sub: 'H2O', n: 0, a: false, b: false, c: false, ans: false }, kit = missionKit(host, ML_MISSIONS, '#ml-out', done); let sh = 0, last = 0;
  function draw(t) {
    const v = SUB[S.sub], dt = Math.min(0.1, t - last); last = t; sh = prefersReduced() ? S.n : lerp(sh, S.n, 1 - Math.exp(-dt * 8)); clear(x, W, H);
    rrect(x, 46, 184, 176, 12, 4, '#8a97a3'); rrect(x, 34, 196, 200, 60, 10, '#0b6e63'); rrect(x, 66, 207, 136, 38, 6, '#d8f2d0', '#0a3f39', 2); text(x, `${f1(S.n * v[2])} g`, 134, 227, 25, '#1d3b1a', 'center', true);
    const cnt = Math.round(sh * 10), r = S.sub === 'CO2' ? 5.8 : 7.2, cols = S.sub === 'CO2' ? 5 : S.sub === 'C' ? 9 : 7, gx = 148 / cols, gy = S.sub === 'C' ? 15 : 22; x.save(); x.beginPath(); x.rect(54, 0, 160, 184); x.clip(); for (let k = 0; k < cnt; k++) { const row = Math.floor(k / cols), c = k % cols; molecule(x, S.sub, 60 + gx * (c + 0.5), 172 - row * gy + Math.sin(t * 2 + k) * 0.8, r); } x.restore();
    x.strokeStyle = '#51606d'; x.lineWidth = 3; x.beginPath(); x.moveTo(50, 20); x.lineTo(54, 176); x.quadraticCurveTo(54, 184, 64, 184); x.lineTo(204, 184); x.quadraticCurveTo(214, 184, 214, 176); x.lineTo(218, 20); x.stroke();
    text(x, `${v[0]} ${v[1]}`, 304, 34, 18, INK, 'center', true); text(x, `${S.sub === 'C' ? '原子量' : '分子量'} ${v[2]}`, 304, 58, 14.5, DIM);
    [['莫耳數', f1(S.n), BLUE], ['個數', S.n ? sci(S.n) : '0', RED]].forEach(([n, z, c], k) => { rrect(x, 240, 80 + k * 66, 128, 56, 8, '#fff', c, 2); text(x, n, 304, 94 + k * 66, 13, DIM); text(x, z, 304, 117 + k * 66, 20, c, 'center', true); });
    text(x, '1 個圖案代表', 304, 226, 13, DIM); text(x, '6×10²² 個粒子', 304, 244, 13, DIM);
  }
  function update() {
    const v = SUB[S.sub]; if (S.sub === 'H2O' && S.n === 1) S.a = true; if (S.sub === 'CO2' && S.n === 2) S.b = true; if (S.sub === 'O2' && S.n === 0.5) S.c = true;
    $('#ml-nl').textContent = `${f1(S.n)} 莫耳`; $('#ml-info').innerHTML = S.n ? `質量＝莫耳數×${S.sub === 'C' ? '原子量' : '分子量'}＝${f1(S.n)}×${v[2]}＝<b>${f1(S.n * v[2])} 公克</b><br>${v[3]}數＝${f1(S.n)}×6×10²³＝<b>${sci(S.n)} 個</b>` : '提示：1 莫耳＝6×10²³ 個。';
    host.querySelectorAll('[data-sub]').forEach(b => setOn(b, b.dataset.sub === S.sub)); kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.querySelectorAll('[data-sub]').forEach(b => b.addEventListener('click', () => { S.sub = b.dataset.sub; update(); }));
  $('#ml-n').addEventListener('input', e => { S.n = +e.target.value; update(); });
  ask(host, '#ml-out', 'a', 'mol', () => { S.ans = true; }, '先把公克換成莫耳數：36÷18、88÷44。', update);
  update();
  return () => L.stop();
}

/* ========== 1-3 平衡反應式 ========== */
const SUBN = '₀₁₂₃₄₅₆₇₈₉', FM = f => f.replace(/\d/g, d => SUBN[d]);
const EQS = {
  h2o: ['生成水', ['H2', 'O2'], ['H2O'], [2, 1, 2]], nh3: ['製造氨', ['N2', 'H2'], ['NH3'], [1, 3, 2]], ch4: ['燃燒甲烷', ['CH4', 'O2'], ['CO2', 'H2O'], [1, 2, 1, 2]]
};
const EQ_MISSIONS = [
  { t: '平衡 H₂＋O₂→H₂O', ok: s => s.ok.h2o, say: '2H₂＋O₂→2H₂O。兩邊都是 4 個氫、2 個氧。' },
  { t: '平衡 N₂＋H₂→NH₃', ok: s => s.ok.nh3, say: 'N₂＋3H₂→2NH₃。兩邊都是 2 個氮、6 個氫。' },
  { t: '平衡 CH₄＋O₂→CO₂＋H₂O', ok: s => s.ok.ch4, say: 'CH₄＋2O₂→CO₂＋2H₂O。先看碳和氫，最後再看氧。' },
  { t: '回答：做出 4 莫耳的氨，需要多少氮氣？', ok: s => s.q1, say: 'N₂：NH₃＝1：2，所以需要 2 莫耳的氮氣。' },
  { t: '回答：4 莫耳氫氣＋3 莫耳氧氣，誰剩下？', ok: s => s.q2, say: '4 莫耳氫氣只用掉 2 莫耳氧氣，所以氧氣剩 1 莫耳。' }
];
function equationDemo(host, done) {
  host.innerHTML = `
    <p>按＋和－改變係數，讓兩邊每一種原子都一樣多。</p>${missionHtml(EQ_MISSIONS)}
    ${chips('eq', Object.entries(EQS).map(([k, v]) => [k, v[0]]), '選反應')}
    <div class="demo-stage"><canvas id="eq-cv" aria-label="反應物和生成物的分子圖"></canvas></div>
    <div id="eq-row" style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;margin:8px 0"></div>
    <p class="demo-out" id="eq-info"></p><p class="demo-out" aria-live="polite" id="eq-out"></p>
    <p style="margin:10px 0 4px"><b>N₂＋3H₂→2NH₃。要做出 4 莫耳的氨，需要多少莫耳的氮氣？</b></p>
    ${chips('a', [['1', '1 莫耳'], ['4', '4 莫耳'], ['2', '2 莫耳']], '選氮氣的莫耳數')}
    <p style="margin:10px 0 4px"><b>2H₂＋O₂→2H₂O。4 莫耳氫氣和 3 莫耳氧氣反應，剩下什麼？</b></p>
    ${chips('b', [['h', '氫氣 1 莫耳'], ['o', '氧氣 1 莫耳'], ['n', '都用完']], '選剩下的物質')}`;
  const W = 380, H = 250, x = pen(host.querySelector('#eq-cv'), W, H), $ = s => host.querySelector(s);
  const S = { eq: 'h2o', c: { h2o: [1, 1, 1], nh3: [1, 1, 1], ch4: [1, 1, 1, 1] }, ok: {}, q1: false, q2: false }, kit = missionKit(host, EQ_MISSIONS, '#eq-out', done);
  const parts = () => { const [, l, r] = EQS[S.eq], c = S.c[S.eq]; return { l: l.map((f, k) => [f, c[k]]), r: r.map((f, k) => [f, c[l.length + k]]) }; };
  const count = list => list.reduce((o, [f, n]) => { SHAPE[f].forEach(([e]) => { o[e] = (o[e] || 0) + n; }); return o; }, {});
  function draw(t) {
    clear(x, W, H); const P = parts(), L0 = count(P.l), R0 = count(P.r), els = Object.keys(L0), same = els.every(e => L0[e] === R0[e]);
    [['l', 8, '反應物'], ['r', 212, '生成物']].forEach(([s, px, n]) => { rrect(x, px, 26, 160, 150, 10, same ? '#eefaf0' : '#fff', same ? OK : '#a9b7c2', 2); text(x, n, px + 80, 13, 14.5, INK, 'center', true); const g = P[s], w = 160 / g.length; g.forEach(([f, m], k) => { const cols = m > 3 ? 2 : 1, wide = f === 'CO2', r = cols > 1 ? (wide ? 8 : 9.5) : 11.5, rows = Math.ceil(m / cols), gap = Math.min(44, 132 / rows); for (let i = 0; i < m; i++) molecule(x, f, px + w * k + w / 2 + (cols > 1 ? (i % 2 - 0.5) * w * 0.48 : 0), 101 + (Math.floor(i / cols) - (rows - 1) / 2) * gap + Math.sin(t * 1.6 + i + k) * 1.2, Math.min(r, gap * 0.36)); }); });
    arrow(x, 172, 101, 208, 101, same ? OK : INK, 5);
    els.forEach((e, k) => { const cx = 190 + (k - (els.length - 1) / 2) * 118, ok = L0[e] === R0[e]; rrect(x, cx - 54, 192, 108, 44, 8, ok ? '#e4f6e8' : '#fdeceb', ok ? OK : RED, 2); atomBall(x, e, cx - 34, 214, 12); text(x, `${L0[e]}`, cx - 6, 215, 20, INK, 'center', true); text(x, ok ? '＝' : '≠', cx + 15, 215, 17, ok ? OK : RED, 'center', true); text(x, `${R0[e]}`, cx + 37, 215, 20, INK, 'center', true); });
  }
  function rowHtml() {
    const [, l, r] = EQS[S.eq], all = [...l, ...r]; $('#eq-row').innerHTML = all.map((f, k) => `${k === l.length ? '<b style="font-size:22px">→</b>' : k ? '<b>＋</b>' : ''}<span style="display:inline-flex;align-items:center;gap:4px"><button class="btn" data-c="${k}-" aria-label="${FM(f)} 的係數減 1" style="min-width:44px;padding:6px">－</button><b style="font-size:20px;white-space:nowrap"><span id="eq-c${k}" style="color:var(--accent)"></span>${FM(f)}</b><button class="btn" data-c="${k}+" aria-label="${FM(f)} 的係數加 1" style="min-width:44px;padding:6px">＋</button></span>`).join('');
    host.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => { const k = parseInt(b.dataset.c, 10), c = S.c[S.eq]; c[k] = clamp(c[k] + (b.dataset.c.endsWith('+') ? 1 : -1), 1, 6); $('#eq-out').textContent = ''; update(); }));
  }
  function update() {
    const c = S.c[S.eq], best = EQS[S.eq][3], P = parts(), A = count(P.l), B = count(P.r), same = Object.keys(A).every(e => A[e] === B[e]), least = c.every((v, k) => v === best[k]); c.forEach((v, k) => { $(`#eq-c${k}`).textContent = v; });
    if (least) S.ok[S.eq] = true; $('#eq-info').innerHTML = least ? '✔ <b>平衡了！</b>係數 1 平常可以省略不寫。' : same ? '兩邊原子一樣多了。再把係數約成<b>最簡單的整數比</b>。' : '還沒平衡：看紅色框，哪一種原子兩邊不一樣多？';
    host.querySelectorAll('[data-eq]').forEach(b => setOn(b, b.dataset.eq === S.eq)); kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.querySelectorAll('[data-eq]').forEach(b => b.addEventListener('click', () => { S.eq = b.dataset.eq; $('#eq-out').textContent = ''; rowHtml(); update(); }));
  ask(host, '#eq-out', 'a', '2', () => { S.q1 = true; }, '看係數比：N₂：NH₃＝1：2。氨是 4 莫耳，氮氣是一半。', update);
  ask(host, '#eq-out', 'b', 'o', () => { S.q2 = true; }, 'H₂：O₂＝2：1。4 莫耳氫氣要用掉幾莫耳氧氣？', update);
  rowHtml(); update();
  return () => L.stop();
}

export const DEMOS = {
  react: { title: '藥水反應室', fn: reactDemo },
  mass: { title: '守恆天平', fn: massDemo },
  moles: { title: '莫耳秤', fn: molesDemo },
  equation: { title: '平衡反應式', fn: equationDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
