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
const mix = (a, b, u) => { const p = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, k) => Math.round(lerp(v, B[k], u))).join(',')})`; };
const flaskPath = (x, cx, top, bot, neck, half) => { x.beginPath(); x.moveTo(cx - neck, top); x.lineTo(cx - neck, top + 34); x.lineTo(cx - half, bot - 14); x.quadraticCurveTo(cx - half - 3, bot, cx - half + 12, bot); x.lineTo(cx + half - 12, bot); x.quadraticCurveTo(cx + half + 3, bot, cx + half, bot - 14); x.lineTo(cx + neck, top + 34); x.lineTo(cx + neck, top); };
const bub = (x, px, py, r) => { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fillStyle = 'rgba(255,255,255,.92)'; x.fill(); x.strokeStyle = 'rgba(60,90,120,.55)'; x.lineWidth = 1; x.stroke(); };

/* ========== 4-1 催化劑擂臺：誰讓氧氣出來得更快 ========== */
// k：每秒的反應快慢（示意）；60 秒內的體積＝100×(1－e^(－kt))
const CATS = {
  none: { n: '什麼都不加', k: 0.0003, col: '#7a8692', why: '雙氧水會自己分解，可是非常慢' },
  mno2: { n: '二氧化錳', k: 0.11, col: '#3b3f42', why: '二氧化錳是催化劑，提供另一條比較容易走的路' },
  mush: { n: '切碎的金針菇', k: 0.045, col: '#c98a1e', why: '金針菇裡有酵素，酵素也是催化劑' },
  salt: { n: '食鹽', k: 0.0003, col: '#2f6fd0', why: '催化劑有專一性，食鹽對這個反應沒有作用' }
};
const catV = (k, t) => 100 * (1 - Math.exp(-CATS[k].k * t));
const CA_MISSIONS = [
  { t: '四種都加進雙氧水試試看', ok: s => s.seen.size === 4, say: '二氧化錳和金針菇能加快反應，食鹽不行。催化劑有專一性。' },
  { t: '看看「放很久以後」的氧氣量', ok: s => s.end, say: '最後四瓶的氧氣一樣多。催化劑只改變快慢，不會讓產物變多。' },
  { t: '回答：反應前放 1 g 二氧化錳，反應後還有多少？', ok: s => s.mass, say: '還是 1 g。催化劑反應前後的質量和性質都不變。' },
  { t: '回答：粒子碰在一起，要怎樣才會反應？', ok: s => s.hit, say: '能量足夠，方向也正確，才是有效碰撞。' }
];
function catDemo(host, done) {
  host.innerHTML = `
    <p>瓶子裡是一樣多的雙氧水。選一種東西加進去，記錄 60 秒內收集到的氧氣。</p>${missionHtml(CA_MISSIONS)}
    ${chips('ca', Object.entries(CATS).map(([k, v]) => [k, v.n]), '選要加的東西')}
    <div class="demo-stage"><canvas id="ca-cv" aria-label="雙氧水製氧和氧氣體積曲線"></canvas></div>
    <div class="row-btns"><button class="btn primary" id="ca-go">⏱ 開始計時 60 秒</button><button class="btn" id="ca-end" disabled>📅 放很久以後</button></div>
    <p class="demo-out" id="ca-info"></p><p class="demo-out" aria-live="polite" id="ca-out"></p><div id="ca-tb" style="overflow-x:auto"></div>
    <p style="margin:10px 0 4px"><b>反應前放 1 g 二氧化錳，反應後還有多少？</b></p>${chips('a', [['0', '0 g，用完了'], ['1', '1 g，沒有變'], ['2', '2 g，變多了']], '選質量')}
    <p style="margin:10px 0 4px"><b>粒子碰在一起，要怎樣才會反應？</b></p>${chips('b', [['any', '只要碰到就會'], ['both', '能量足夠，方向也正確'], ['color', '顏色要一樣']], '選條件')}`;
  const W = 380, H = 270, x = pen(host.querySelector('#ca-cv'), W, H), $ = s => host.querySelector(s);
  const S = { k: 'none', seen: new Set(), end: false, showEnd: false, mass: false, hit: false }, kit = missionKit(host, CA_MISSIONS, '#ca-out', done); let t0 = 0, now = 0, run = false;
  function draw(t) {
    now = t; clear(x, W, H); const T = run ? clamp((t - t0) * 10, 0, 60) : S.seen.has(S.k) ? 60 : 0, D = CATS[S.k], cx = 78, rate = D.k * Math.exp(-D.k * T);
    // 左邊：錐形瓶
    flaskPath(x, cx, 78, 232, 15, 58); x.save(); x.clip(); x.fillStyle = 'rgba(235,245,252,.8)'; x.fillRect(0, 70, 160, 170); x.fillStyle = 'rgba(140,205,235,.45)'; x.fillRect(0, 172, 160, 70);
    const n = run ? Math.round(clamp(rate * 330, 1, 30)) : 0; for (let k = 0; k < n; k++) { const v = (t * (0.6 + hash(k) * 0.6) + hash(k + 5)) % 1; bub(x, cx + (hash(k + 9) - 0.5) * 84, 226 - v * 54, 1.6 + hash(k + 3) * 2.6); } x.restore();
    if (T > 0 || S.seen.has(S.k)) for (let k = 0; k < 12 && S.k !== 'none'; k++) { const px = cx + (hash(k + 20) - 0.5) * 80, py = 227 - (k % 3) * 4; if (S.k === 'mush') path(x, [[px - 7, py], [px + 6, py - 4 + (k % 2) * 5]], '#f3e3b4', 4), disc(x, px + 6, py - 4 + (k % 2) * 5, 3, '#e2c070'); else if (S.k === 'mno2') disc(x, px, py, 3.2, D.col); else rrect(x, px, py - 2, 5, 5, 1, '#fff', '#8b98a5', 1); }
    flaskPath(x, cx, 78, 232, 15, 58); x.strokeStyle = '#51606d'; x.lineWidth = 3; x.stroke(); path(x, [[cx, 78], [cx, 58], [cx + 58, 58]], '#51606d', 4); text(x, '雙氧水', cx, 250, 14, INK, 'center', true); text(x, D.n, cx, 24, 16, D.col, 'center', true); text(x, run ? `${Math.round(T)} 秒` : S.seen.has(S.k) ? '60 秒' : '0 秒', cx, 44, 13, DIM);
    // 右邊：體積和時間的曲線
    const gx = 184, gy = 226, gw = 176, gh = 170; path(x, [[gx, gy - gh - 12], [gx, gy], [gx + gw + 8, gy]], LINE, 2); text(x, '氧氣（mL）', gx + 24, gy - gh - 24, 12.5, INK, 'center', true); text(x, S.showEnd ? '放很久以後' : '時間（秒）', gx + gw / 2, gy + 34, 12.5, INK, 'center', true); [0, 50, 100].forEach(v => { text(x, String(v), gx - 14, gy - v / 100 * gh, 11.5, DIM); if (v) path(x, [[gx, gy - v / 100 * gh], [gx + gw, gy - v / 100 * gh]], '#e2e8ee', 1); });
    if (S.showEnd) Object.keys(CATS).forEach((k, j) => { const px = gx + 24 + j * 42; rrect(x, px - 14, gy - gh, 28, gh, 3, CATS[k].col); text(x, ['不加', '二氧化錳', '金針菇', '食鹽'][j], px, gy + 14, 10.5, INK, 'center', true); text(x, '100', px, gy - gh - 9, 11.5, INK, 'center', true); });
    else { [0, 20, 40, 60].forEach(v => text(x, String(v), gx + v / 60 * gw, gy + 14, 11.5, DIM)); Object.keys(CATS).forEach(k => { const lim = k === S.k ? T : S.seen.has(k) ? 60 : 0; if (!lim) return; const pts = []; for (let s = 0; s <= lim + 0.01; s += 1) pts.push([gx + s / 60 * gw, gy - catV(k, s) / 100 * gh - (k === 'salt' ? 3 : 0)]); if (pts.length > 1) path(x, pts, CATS[k].col, k === S.k ? 4 : 2.5); if (lim === 60) text(x, { none: '不加', mno2: '二氧化錳', mush: '金針菇', salt: '食鹽' }[k], gx + (k === 'none' ? 60 : 134), k === 'mno2' ? gy - gh - 10 : gy - catV(k, 48) / 100 * gh - (k === 'mush' ? -20 : 15), 12, CATS[k].col, 'center', true); }); }
    if (run && T >= 60) { run = false; S.seen.add(S.k); update(); }
  }
  function update() {
    const D = CATS[S.k]; $('#ca-go').disabled = run; $('#ca-end').disabled = S.seen.size < 4; $('#ca-info').innerHTML = S.showEnd ? '放很久以後，四瓶都收集到 100 mL 氧氣。' : run ? '計時中…' : S.seen.has(S.k) ? `<b>${D.n}</b>：60 秒收集到約 ${Math.round(catV(S.k, 60))} mL。${D.why}。` : `準備好了，按「開始計時」。`;
    $('#ca-tb').innerHTML = table(['加的東西', '60 秒的氧氣', '是催化劑嗎'], Object.entries(CATS).map(([k, v]) => [v.n, S.seen.has(k) ? `約 ${Math.round(catV(k, 60))} mL` : '？', S.seen.has(k) ? (k === 'mno2' || k === 'mush' ? '是' : k === 'salt' ? '不是' : '－') : '？'])) + '<p class="small">數字是示意，不是實測值。</p>'; mark(host, [['ca', S.k]]); kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.querySelectorAll('[data-ca]').forEach(b => b.addEventListener('click', () => { S.k = b.dataset.ca; run = false; S.showEnd = false; update(); }));
  $('#ca-go').addEventListener('click', () => { S.showEnd = false; S.seen.delete(S.k); if (prefersReduced()) S.seen.add(S.k); else { t0 = now; run = true; } update(); });
  $('#ca-end').addEventListener('click', () => { S.showEnd = true; S.end = true; update(); });
  ask(host, '#ca-out', 'a', '1', () => { S.mass = true; }, '催化劑不是反應物，也不是生成物。', update);
  ask(host, '#ca-out', 'b', 'both', () => { S.hit = true; }, '大部分的碰撞都是無效碰撞。要同時符合兩個條件。', update);
  update(); return () => L.stop();
}

/* ========== 4-1 冒泡大賽：一次只改變一個變因 ========== */
const RV = { c: { n: '鹽酸濃度', o: { lo: ['0.5 M', 1], hi: ['1 M', 2] } }, s: { n: '大理石', o: { lo: ['大塊', 1], hi: ['粉末', 4] } }, h: { n: '溫度', o: { lo: ['20 ℃', 1], hi: ['40 ℃', 4] } } };
const RA_MISSIONS = [
  { t: '只改變「濃度」，比一場', ok: s => s.won.has('c'), say: '濃度越大，氫離子越多，碰撞的機會增加，反應越快。' },
  { t: '只改變「顆粒大小」，比一場', ok: s => s.won.has('s'), say: '顆粒越小，總表面積越大，碰撞的機會增加，反應越快。' },
  { t: '只改變「溫度」，比一場', ok: s => s.won.has('h'), say: '溫度越高，能量足夠的粒子越多，碰撞次數也增加，反應越快。' },
  { t: '回答：為什麼一次只能改變一個條件？', ok: s => s.why, say: '其他條件都一樣，才知道結果是哪一個條件造成的。' }
];
function raceDemo(host, done) {
  const lane = L => `<div style="flex:1 1 150px;border:1px solid var(--line);border-radius:12px;padding:8px"><b>${L} 試管</b>${Object.entries(RV).map(([k, v]) => `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-top:4px"><span class="small">${v.n}</span>${chips(`${L.toLowerCase()}${k}`, Object.entries(v.o).map(([o, z]) => [o, z[0]]), `${L} 試管的${v.n}`)}</div>`).join('')}</div>`;
  host.innerHTML = `
    <p>兩支試管都放一樣重的大理石和一樣多的鹽酸。設定條件，看誰冒泡比較快。</p>${missionHtml(RA_MISSIONS)}
    <div style="display:flex;gap:8px;flex-wrap:wrap">${lane('A')}${lane('B')}</div>
    <div class="row-btns"><button class="btn primary" id="ra-go">🏁 開始比賽</button></div>
    <div class="demo-stage"><canvas id="ra-cv" aria-label="兩支試管冒泡比賽"></canvas></div>
    <p class="demo-out" id="ra-info"></p><p class="demo-out" aria-live="polite" id="ra-out"></p>
    <p style="margin:10px 0 4px"><b>為什麼一次只能改變一個條件？</b></p>${chips('q', [['save', '這樣比較省藥品'], ['fair', '才知道是哪一個條件造成的'], ['fast', '這樣反應才會快']], '選原因')}`;
  const W = 380, H = 250, x = pen(host.querySelector('#ra-cv'), W, H), $ = s => host.querySelector(s);
  const S = { a: { c: 'lo', s: 'lo', h: 'lo' }, b: { c: 'hi', s: 'lo', h: 'lo' }, won: new Set(), why: false, res: '' }, kit = missionKit(host, RA_MISSIONS, '#ra-out', done); let t0 = 0, now = 0, st = 0;      // st：0 還沒開始、1 進行中、2 結束
  const rate = z => ['c', 's', 'h'].reduce((r, k) => r * RV[k].o[z[k]][1], 1), diff = () => ['c', 's', 'h'].filter(k => S.a[k] !== S.b[k]);
  function draw(t) {
    now = t; clear(x, W, H); const T = st === 1 ? clamp((t - t0) / 5, 0, 1) : st === 2 ? 1 : 0, mx = Math.max(rate(S.a), rate(S.b));
    ['a', 'b'].forEach((n, j) => {
      const z = S[n], r = rate(z), ox = j * 190, cx = ox + 58, g = clamp(1 - Math.exp(-r / mx * T * 2.6), 0, 1), left = 1 - g * 0.75; rrect(x, ox + 6, 6, 178, 238, 12, j ? '#f3f8ff' : '#fff8ef');
      text(x, n.toUpperCase(), ox + 24, 26, 20, j ? BLUE : RED, 'center', true); text(x, `${RV.c.o[z.c][0]}・${RV.s.o[z.s][0]}・${RV.h.o[z.h][0]}`, ox + 104, 26, 13, INK, 'center', true);
      const hot = z.h === 'hi'; if (hot) for (let k = 0; k < 3; k++) path(x, Array.from({ length: 6 }, (_, i) => [cx - 14 + k * 14 + Math.sin(i * 1.6 + t * 3) * 2.5, 238 - i * 2.4]), '#e8792c', 2);
      rrect(x, cx - 25, 112, 50, 110, [0, 0, 25, 25], z.c === 'hi' ? 'rgba(244,180,60,.62)' : 'rgba(250,215,140,.42)'); if (z.s === 'lo') { x.fillStyle = '#e8e4da'; x.strokeStyle = '#8f887a'; x.lineWidth = 1.5; x.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, q = 15 * Math.sqrt(left) * (0.85 + hash(k) * 0.3); x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, 204 + Math.sin(a) * q); } x.closePath(); x.fill(); x.stroke(); } else for (let k = 0; k < 46 * left; k++) disc(x, cx + (hash(k) - 0.5) * 30, 217 - hash(k + 50) * 14, 1.9, k % 2 ? '#d8d2c4' : '#b9b2a2');
      if (st === 1) { const m = Math.round(clamp(r * 2.6 * Math.exp(-r / mx * T * 1.4), 2, 34)); for (let k = 0; k < m; k++) { const v = (t * (0.8 + hash(k) * 0.7) + hash(k + 4)) % 1; bub(x, cx + (hash(k + 9) - 0.5) * 38, 200 - v * 86, 1.6 + hash(k + 2) * 2.4); } }
      path(x, [[cx - 27, 74], [cx - 27, 197]], '#51606d', 3); x.beginPath(); x.arc(cx, 197, 27, Math.PI, 0, true); x.strokeStyle = '#51606d'; x.lineWidth = 3; x.stroke(); path(x, [[cx + 27, 197], [cx + 27, 74]], '#51606d', 3);
      rrect(x, ox + 122, 66, 34, 156, 6, '#fff', '#51606d', 2); if (g > 0.01) rrect(x, ox + 124, 220 - 150 * g, 30, 150 * g, 4, j ? '#8fb8ea' : '#f0a58f'); text(x, 'CO₂', ox + 139, 52, 13.5, INK, 'center', true);
    });
    if (st === 1 && T >= 1) finish();
  }
  function finish() { st = 2; const d = diff(), ra = rate(S.a), rb = rate(S.b); if (d.length === 1) { S.won.add(d[0]); S.res = `<b>${ra > rb ? 'A' : 'B'} 比較快</b>，速率大約是另一支的 ${Math.max(ra, rb) / Math.min(ra, rb)} 倍（示意）。只有「${RV[d[0]].n}」不同，所以是它造成的。`; } else S.res = d.length ? `${ra === rb ? '兩支差不多快' : `${ra > rb ? 'A' : 'B'} 比較快`}，但是同時改了 ${d.length} 個條件，不知道是誰的功勞。改成只差一個再試一次。` : '兩支條件一樣，所以一樣快。改變其中一個條件試試看。'; update(); }
  function update() { mark(host, ['a', 'b'].flatMap(n => ['c', 's', 'h'].map(k => [n + k, S[n][k]]))); $('#ra-go').disabled = st === 1; $('#ra-info').innerHTML = st === 2 ? S.res : st === 1 ? '比賽中…' : `現在不同的條件：${diff().map(k => RV[k].n).join('、') || '沒有'}`; kit.check(S); L.kick(); }
  const L = loop(draw);
  ['a', 'b'].forEach(n => ['c', 's', 'h'].forEach(k => host.querySelectorAll(`[data-${n}${k}]`).forEach(b => b.addEventListener('click', () => { S[n][k] = b.dataset[n + k]; st = 0; update(); }))));
  $('#ra-go').addEventListener('click', () => { if (prefersReduced()) return finish(); t0 = now; st = 1; update(); });
  ask(host, '#ra-out', 'q', 'fair', () => { S.why = true; }, '如果同時改了濃度和溫度，B 贏了，你知道是哪一個造成的嗎？', update);
  update(); return () => L.stop();
}

/* ========== 4-2 蓋子的祕密：蒸發和凝結 ========== */
const WA_MISSIONS = [
  { t: '蓋上蓋子，等到蒸發和凝結一樣快', ok: s => s.eq, say: '蒸發和凝結的速率相等，水位不再改變，這就是動態平衡。' },
  { t: '打開蓋子，看水位掉到一半以下', ok: s => s.low, say: '水蒸氣跑到外面，凝結一直比蒸發慢，水越來越少，不會達到平衡。' },
  { t: '回答：達到平衡時，水分子在做什麼？', ok: s => s.q1, say: '蒸發和凝結都還在進行，只是一樣快，所以看起來沒有變化。' },
  { t: '回答：哪一種情形可以達到平衡？', ok: s => s.q2, say: '沒打開的汽水是密閉系統。打開後二氧化碳跑掉，平衡就被破壞了。' }
];
function waterDemo(host, done) {
  host.innerHTML = `
    <p>紅色箭頭是蒸發，藍色箭頭是凝結。蓋上或打開蓋子，看兩個箭頭會不會一樣長。</p>${missionHtml(WA_MISSIONS)}
    <div class="demo-stage"><canvas id="wa-cv" aria-label="水的蒸發與凝結"></canvas></div>
    <div class="row-btns"><button class="btn primary" id="wa-lid">🫙 蓋上蓋子</button><button class="btn" id="wa-re">重新開始</button></div>
    <p class="demo-out" id="wa-info"></p><p class="demo-out" aria-live="polite" id="wa-out"></p>
    <p style="margin:10px 0 4px"><b>達到平衡時，水分子在做什麼？</b></p>${chips('a', [['stop', '全部停下來了'], ['only', '只有蒸發，沒有凝結'], ['both', '蒸發和凝結都在進行，一樣快']], '選水分子的狀態')}
    <p style="margin:10px 0 4px"><b>哪一種情形可以達到平衡？</b></p>${chips('b', [['open', '打開瓶蓋的汽水'], ['close', '沒打開的汽水'], ['wet', '晒在太陽下的溼衣服']], '選可以達到平衡的情形')}`;
  const W = 380, H = 280, x = pen(host.querySelector('#wa-cv'), W, H), $ = s => host.querySelector(s);
  const S = { lid: false, v: 0.05, lv: 1, eq: false, low: false, q1: false, q2: false }, kit = missionKit(host, WA_MISSIONS, '#wa-out', done); let pt = 0, T = 0, hist = [], lidY = 0;
  const cond = () => S.lid ? S.v : Math.min(S.v, 0.25);
  const step = dt => { T += dt; if (S.lid) { S.v += (1 - S.v) * dt * 0.55; if (S.v > 0.97) S.v = 1; } else { S.v += (0.2 - S.v) * dt * 1.2; S.lv = Math.max(0.12, S.lv - dt * 0.06); } const e = S.lv <= 0.12 && !S.lid ? 0 : 1; if (!hist.length || T - hist[hist.length - 1][0] > 0.12) { hist.push([T, e, cond()]); if (hist.length > 130) hist.shift(); } };
  function draw(t) {
    let dt = clamp(t - pt, 0, 0.1); pt = t; const e0 = S.eq, l0 = S.low; if (!prefersReduced()) step(dt); if (S.lid && S.v === 1) S.eq = true; if (S.lv < 0.5) S.low = true; if (e0 !== S.eq || l0 !== S.low) update(); lidY += ((S.lid ? 0 : 1) - lidY) * (prefersReduced() ? 1 : 0.12);
    clear(x, W, H); const L0 = 34, R0 = 176, B0 = 252, top = 84, wy = B0 - 104 * S.lv; rrect(x, L0, wy, R0 - L0, B0 - wy, [0, 0, 14, 14], 'rgba(95,175,225,.55)'); path(x, [[L0, wy], [R0, wy]], '#2f86c4', 2); path(x, [[R0 + 5, B0 - 104], [R0 + 12, B0 - 104]], RED, 2.5); text(x, '原來', R0 + 25, B0 - 110, 11, RED); text(x, '水位', R0 + 25, B0 - 97, 11, RED);
    const n = Math.round(4 + 20 * (S.lid ? S.v : 0.25)); for (let k = 0; k < n; k++) { const u = (t * (0.1 + hash(k) * 0.08) + hash(k + 3)) % 1, h = S.lid || k > 6 ? (wy - top - 14) * (0.35 + hash(k + 8) * 0.6) * Math.sin(u * Math.PI) : (wy - top + 60) * u; disc(x, L0 + 14 + hash(k + 5) * (R0 - L0 - 28) + Math.sin(t + k) * 5, wy - 5 - h, 3.6, '#2f86c4'); }
    if (S.lid && S.v > 0.4) for (let k = 0; k < 12 * S.v; k++) { const d = (t * 0.12 + hash(k)) % 1; disc(x, k % 2 ? L0 + 4 : R0 - 4, top + 12 + d * (wy - top - 20), 2.8, 'rgba(80,160,215,.75)'); }
    path(x, [[L0 - 2, top - 6], [L0 - 2, B0 - 10], [L0 + 10, B0 + 2], [R0 - 10, B0 + 2], [R0 + 2, B0 - 10], [R0 + 2, top - 6]], '#51606d', 3); x.save(); x.translate(lerp(0, 26, lidY), lerp(0, -40, lidY)); x.rotate(lidY * 0.12); rrect(x, L0 - 10, top - 18, R0 - L0 + 20, 12, 4, 'rgba(160,205,225,.9)', '#51606d', 2); x.restore();
    const e = S.lv <= 0.12 && !S.lid ? 0 : 1, c = cond(); arrow(x, 78, wy + 6, 78, wy + 6 - 54 * e - 8, RED, 5); if (c > 0.04) arrow(x, 132, wy - 54, 132, wy - 54 + 54 * c + 8, BLUE, 5);
    const gx = 216, gy = 222, gw = 146, gh = 120; path(x, [[gx, gy - gh - 12], [gx, gy], [gx + gw + 6, gy]], LINE, 2); text(x, '速率', gx + 4, gy - gh - 24, 13, INK, 'center', true); text(x, '時間', gx + gw / 2, gy + 16, 13, INK, 'center', true); if (hist.length > 1) { const a = hist[0][0], sc = gw / Math.max(12, hist[hist.length - 1][0] - a), P = i => hist.map(h => [gx + (h[0] - a) * sc, gy - h[i] * gh * 0.85 + (i === 2 && h[2] > 0.99 ? 4 : 0)]); path(x, P(1), RED, 3.5); path(x, P(2), BLUE, 3.5); }
    text(x, '— 蒸發', 262, 256, 13, RED, 'center', true); text(x, '— 凝結', 326, 256, 13, BLUE, 'center', true); text(x, S.lid && S.v === 1 ? '動態平衡' : e ? '蒸發比較快' : '水快乾了', 290, 44, 17, S.lid && S.v === 1 ? OK : INK, 'center', true);
  }
  function update() { $('#wa-lid').textContent = S.lid ? '👐 打開蓋子' : '🫙 蓋上蓋子'; $('#wa-info').innerHTML = S.lid ? (S.v === 1 ? '<b>蒸發速率＝凝結速率</b>。水位不變，可是兩個變化都還在進行。' : '杯子裡的水蒸氣越來越多，凝結也越來越快。') : '蓋子打開，水蒸氣跑到空氣中，水位一直下降。'; kit.check(S); L.kick(); }
  const fast = () => { if (prefersReduced()) for (let k = 0; k < 120; k++) step(0.1); };      // 減少動態時直接看結果
  const L = loop(draw); $('#wa-lid').addEventListener('click', () => { S.lid = !S.lid; fast(); if (S.lid && S.v === 1) S.eq = true; if (S.lv < 0.5) S.low = true; update(); });
  $('#wa-re').addEventListener('click', () => { Object.assign(S, { lid: false, v: 0.05, lv: 1 }); hist = []; update(); });
  ask(host, '#wa-out', 'a', 'both', () => { S.q1 = true; }, '看看平衡時的兩個箭頭，有消失嗎？', update);
  ask(host, '#wa-out', 'b', 'close', () => { S.q2 = true; }, '要在密閉系統裡，東西沒有跑掉，才能達到平衡。', update);
  update(); return () => L.stop();
}

/* ========== 4-2 平衡翹翹板：濃度和溫度 ========== */
const CRN = [[10, 1], [8, 2], [6, 3], [4, 4], [2, 5]], NON = { ice: [4, 6], room: [8, 4], hot: [14, 1] };      // [黃色鉻酸根, 橘紅色二鉻酸根]、[NO₂, N₂O₄]；鉻一直是 12 個，氮一直是 16 個
const SH_MISSIONS = [
  { t: '在鉻酸鉀溶液加酸，變成橘紅色', ok: s => s.org, say: 'H⁺ 變多，平衡往右移，橘紅色的二鉻酸根離子增加。' },
  { t: '再加鹼，變回黃色', ok: s => s.yel, say: '鹼和 H⁺ 中和，H⁺ 變少，平衡往左移，黃色的鉻酸根離子增加。' },
  { t: '把二氧化氮瓶放進冰水，再放進熱水', ok: s => s.t.has('ice') && s.t.has('hot'), say: '冰水：往左移，顏色變淡。熱水：往右移，紅棕色變深。' },
  { t: '回答：放在冰水裡，為什麼不會完全無色？', ok: s => s.q1, say: '達到新的平衡時，NO₂ 和 N₂O₄ 都還在瓶子裡，所以還有淡淡的顏色。' },
  { t: '回答：已經平衡了，再加催化劑會怎樣？', ok: s => s.q2, say: '催化劑讓正、逆反應一起變快，平衡不會移動。' }
];
function shiftDemo(host, done) {
  host.innerHTML = `
    <p>選一個可逆反應，改變它的條件，看平衡往左還是往右移動。</p>${missionHtml(SH_MISSIONS)}
    ${chips('sy', [['cr', '鉻酸鉀：改變濃度'], ['no', '二氧化氮：改變溫度']], '選反應')}
    <div class="demo-stage"><canvas id="sh-cv" aria-label="平衡移動"></canvas></div>
    <div class="row-btns" id="sh-cr"><button class="btn primary" id="sh-acid">＋ 加酸</button><button class="btn" id="sh-base">＋ 加鹼</button></div>
    <div id="sh-no">${chips('te', [['ice', '🧊 冰水'], ['room', '室溫'], ['hot', '♨️ 熱水']], '選溫度')}</div>
    <p class="demo-out" id="sh-info"></p><p class="demo-out" aria-live="polite" id="sh-out"></p>
    <p style="margin:10px 0 4px"><b>放在冰水裡，為什麼不會完全無色？</b></p>${chips('a', [['mix', '兩種分子都還在瓶子裡'], ['dirty', '瓶子沒洗乾淨'], ['new', '產生了新的氣體']], '選原因')}
    <p style="margin:10px 0 4px"><b>已經平衡了，再加催化劑會怎樣？</b></p>${chips('b', [['r', '平衡往右移'], ['l', '平衡往左移'], ['no', '平衡不移動']], '選結果')}`;
  const W = 380, H = 270, x = pen(host.querySelector('#sh-cv'), W, H), $ = s => host.querySelector(s);
  const S = { sy: 'cr', lv: 1, te: 'room', t: new Set(), org: false, yel: false, q1: false, q2: false, dir: 0 }, kit = missionKit(host, SH_MISSIONS, '#sh-out', done); let u = 0.25, tilt = 0;
  function draw(t) {
    clear(x, W, H); const cr = S.sy === 'cr', [a, b] = cr ? CRN[S.lv] : NON[S.te], tg = cr ? S.lv / 4 : { ice: 0, room: 0.4, hot: 1 }[S.te], sp = prefersReduced() ? 1 : 0.05; u += (tg - u) * sp; tilt += ((cr ? (b - a) / 8 : (a - b) / 13) * 0.34 - tilt) * sp;
    // 反應式：左右和文字說明一致
    if (cr) { text(x, '2CrO₄²⁻＋2H⁺', 96, 22, 17, '#8a6a00', 'center', true); text(x, '⇌', 184, 22, 22, INK, 'center', true); text(x, 'Cr₂O₇²⁻＋H₂O', 274, 22, 17, '#c2410c', 'center', true); text(x, '（黃色）', 96, 42, 12.5, '#8a6a00'); text(x, '（橘紅色）', 250, 42, 12.5, '#c2410c'); }
    else { text(x, 'N₂O₄＋熱量', 104, 22, 17, INK, 'center', true); text(x, '⇌', 184, 22, 22, INK, 'center', true); text(x, '2NO₂', 252, 22, 17, '#9a3a14', 'center', true); text(x, '（無色）', 90, 42, 12.5, DIM); text(x, '（紅棕色）', 252, 42, 12.5, '#9a3a14'); }
    if (S.dir) { arrow(x, S.dir > 0 ? 152 : 216, 60, S.dir > 0 ? 216 : 152, 60, OK, 5); text(x, S.dir > 0 ? '平衡往右移' : '平衡往左移', 184, 78, 13.5, OK, 'center', true); }
    // 容器
    const cx = 100, seat = (k, n) => { const j = (k * 7) % n, r = Math.sqrt((j + 0.5) / n), an = j * 2.4 + t * 0.12; return [Math.cos(an) * r, Math.sin(an) * r]; }, N = a + b;
    if (cr) { rrect(x, 32, 122, 136, 122, [0, 0, 16, 16], mix('#ffe14d', '#f0691e', u)); path(x, [[30, 100], [30, 234], [42, 246], [158, 246], [170, 234], [170, 100]], '#51606d', 3); }
    else { const tc = S.te === 'ice' ? 'rgba(140,205,240,.5)' : S.te === 'hot' ? 'rgba(245,165,110,.5)' : 'rgba(225,232,238,.5)'; rrect(x, 14, 184, 172, 74, [0, 0, 12, 12], tc, '#8b98a5', 2); if (S.te === 'ice') [[24, 190], [160, 192], [30, 222], [156, 226]].forEach(([p, q]) => rrect(x, p, q, 20, 20, 4, '#fff', '#9fc4dc', 1.5)); if (S.te === 'hot') for (let k = 0; k < 4; k++) path(x, Array.from({ length: 7 }, (_, i) => [k < 2 ? 22 + k * 12 : 154 + k * 12 - 24, 178 - i * 5].map((v, q) => q ? v : v + Math.sin(i * 1.1 + t * 3 + k) * 3)), '#e08a5a', 2); disc(x, cx, 176, 66, '#fff'); disc(x, cx, 176, 66, mix('#f7ead9', '#b04a1e', u)); x.strokeStyle = '#51606d'; x.lineWidth = 3; x.beginPath(); x.arc(cx, 176, 66, 0, TAU); x.stroke(); rrect(x, cx - 15, 90, 30, 24, 3, '#6b4a2f'); }
    for (let k = 0; k < N; k++) { const [p, q] = seat(k, N), px = cx + p * (cr ? 54 : 50), py = (cr ? 184 : 178) + q * (cr ? 48 : 50); if (cr) { if (k < a) { disc(x, px, py, 6.5, '#fff3a8'); x.strokeStyle = '#8a6a00'; x.lineWidth = 1.5; x.stroke(); } else { rrect(x, px - 11, py - 6.5, 22, 13, 6.5, '#c2410c', '#fff', 1.5); } } else if (k < a) { disc(x, px, py, 6, '#8a2f0e'); x.strokeStyle = '#fff'; x.lineWidth = 1.3; x.stroke(); } else { disc(x, px - 5, py, 6, '#f6f3ee'); x.strokeStyle = '#7d8a96'; x.lineWidth = 1.3; x.stroke(); disc(x, px + 5, py, 6, '#f6f3ee'); x.stroke(); } }
    // 翹翹板：多的那一邊往下
    const bx = 284, by = 178, dx = Math.cos(tilt) * 76, dy = Math.sin(tilt) * 76, lft = cr ? a : b, rgt = cr ? b : a; spill(x, [[bx - 16, by + 46], [bx + 16, by + 46], [bx, by]], '#8a5c38'); path(x, [[bx - dx, by - dy], [bx + dx, by + dy]], '#6d472b', 6); [[-1, lft, cr ? 'CrO₄²⁻' : 'N₂O₄', cr ? '#8a6a00' : '#5a6b78'], [1, rgt, cr ? 'Cr₂O₇²⁻' : 'NO₂', cr ? '#c2410c' : '#9a3a14']].forEach(([s, n, m, c]) => { const px = bx + s * dx * 0.82, py = by + s * dy * 0.82; rrect(x, px - 31, py - 50, 62, 45, 8, '#fff', c, 2.5); text(x, m, px, py - 38, 13, c, 'center', true); text(x, `${n} 個`, px, py - 18, 15.5, INK, 'center', true); }); text(x, '（個數是示意）', bx, 246, 11.5, DIM);
  }
  function update() {
    const cr = S.sy === 'cr'; if (cr && S.lv >= 3) S.org = true; if (S.org && S.lv <= 1) S.yel = true; mark(host, [['sy', S.sy], ['te', S.te]]); $('#sh-cr').style.display = cr ? '' : 'none'; $('#sh-no').style.display = cr ? 'none' : ''; $('#sh-acid').disabled = S.lv >= 4; $('#sh-base').disabled = S.lv <= 0;
    $('#sh-info').innerHTML = cr ? `溶液是<b>${S.lv >= 3 ? '橘紅色' : S.lv === 2 ? '橙黃色' : '黃色'}</b>。黃色 ${CRN[S.lv][0]} 個，橘紅色 ${CRN[S.lv][1]} 個，兩種都還在。` : `${{ ice: '冰水：顏色<b>變淡</b>', room: '室溫：中等的紅棕色', hot: '熱水：紅棕色<b>變深</b>' }[S.te]}。NO₂ 有 ${NON[S.te][0]} 個，N₂O₄ 有 ${NON[S.te][1]} 個。`; kit.check(S); L.kick();
  }
  const L = loop(draw), TE = { ice: 0, room: 1, hot: 2 };
  host.querySelectorAll('[data-sy]').forEach(b => b.addEventListener('click', () => { S.sy = b.dataset.sy; S.dir = 0; update(); }));
  $('#sh-acid').addEventListener('click', () => { S.lv = Math.min(4, S.lv + 1); S.dir = 1; update(); }); $('#sh-base').addEventListener('click', () => { S.lv = Math.max(0, S.lv - 1); S.dir = -1; update(); });
  host.querySelectorAll('[data-te]').forEach(b => b.addEventListener('click', () => { S.dir = Math.sign(TE[b.dataset.te] - TE[S.te]); S.te = b.dataset.te; S.t.add(S.te); update(); }));
  ask(host, '#sh-out', 'a', 'mix', () => { S.q1 = true; }, '看看冰水裡的個數，NO₂ 有變成 0 嗎？', update);
  ask(host, '#sh-out', 'b', 'no', () => { S.q2 = true; }, '催化劑會讓正反應和逆反應「一起」變快。', update);
  update(); return () => L.stop();
}

export const DEMOS = {
  cat: { title: '催化劑擂臺', fn: catDemo },
  race: { title: '冒泡大賽', fn: raceDemo },
  water: { title: '蓋子的祕密', fn: waterDemo },
  shift: { title: '平衡翹翹板', fn: shiftDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
