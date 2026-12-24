// 動手玩：五個小實驗（純 Canvas，不需要 WebGL）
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
function thermo(x, px, top, bot, v, lo, hi, col = RED) {      // 直立溫度計：v 在 lo～hi 之間
  const y = lerp(bot, top, clamp((v - lo) / (hi - lo), 0, 1)); rrect(x, px - 6, top - 8, 12, bot - top + 14, 6, '#fff', '#7d8a96', 1.6); disc(x, px, bot + 10, 10, col); rrect(x, px - 3, y, 6, bot + 8 - y, 2, col); return y;
}
const heatCol = u => { const c = [[47, 111, 208], [176, 128, 204], [214, 64, 47]], k = clamp(u, 0, 1) * 2, i = Math.min(1, Math.floor(k)), f = k - i; return `rgb(${c[i].map((v, j) => Math.round(lerp(v, c[i + 1][j], f))).join(',')})`; };

/* ========== 5-1 自製溫度計：定刻度、讀溫度、細管、華氏 ========== */
const TH_MISSIONS = [
  { t: '把瓶子放進冰水（0℃），標出下刻度', ok: s => s.lo, say: '一大氣壓下，水的凝固點訂為 0℃，也就是 32℉。' },
  { t: '再放進沸水（100℃），標出上刻度', ok: s => s.hi, say: '沸點訂為 100℃，也就是 212℉。兩個刻度中間分成 100 等分，就是攝氏溫標。' },
  { t: '調整水溫，讓溫度計顯示 104℉', ok: s => s.f104, say: '104℉ 就是 40℃：（104－32）×5÷9＝40。' },
  { t: '換成細管，比較液面升高多少', ok: s => s.thin, say: '膨脹的體積一樣，管子越細，液面升得越高，更容易看出變化。' },
  { t: '回答：另一支溫度計 25℃ 高 3 cm、100℃ 高 8 cm。高 6 cm 是幾度？', ok: s => s.ans, say: '每 1 cm 是 15℃，25＋15×3＝70℃。' }
];
function thermoDemo(host, done) {
  host.innerHTML = `
    <p>瓶子裡裝紅色的油，上面插一根細玻璃管。改變水溫，看液面怎麼動。</p>${missionHtml(TH_MISSIONS)}
    <div class="demo-stage"><canvas id="th-cv" aria-label="泡在水裡的自製溫度計，旁邊有攝氏和華氏刻度"></canvas></div>
    <p class="demo-out" id="th-info"></p><p class="demo-out" aria-live="polite" id="th-out"></p>
    <div class="sliders"><label>水的溫度 <b id="th-tl"></b><input type="range" id="th-t" min="0" max="100" step="5" value="25" aria-label="水的溫度"></label></div>
    ${chips('tube', [['w', '粗管'], ['n', '細管']], '選玻璃管')}
    <div class="row-btns"><button class="btn primary" id="th-mark">✏️ 在液面做記號</button></div>
    <p style="margin:10px 0 4px"><b>另一支溫度計 25℃ 時液面高 3 cm，100℃ 時高 8 cm。高 6 cm 是幾度？</b></p>
    ${chips('a', [['60', '60℃'], ['70', '70℃'], ['75', '75℃']], '選溫度')}`;
  const W = 380, H = 330, x = pen(host.querySelector('#th-cv'), W, H), $ = s => host.querySelector(s);
  const S = { t: 25, tube: 'w', lo: false, hi: false, f104: false, thin: false, ans: false }, kit = missionKit(host, TH_MISSIONS, '#th-out', done); let shown = 25;
  const lvl = (T, tube) => 186 - T * (tube === 'n' ? 1.5 : 0.75);
  function draw(t) {
    shown = prefersReduced() ? S.t : lerp(shown, S.t, 0.09); clear(x, W, H); const cx = 130, n = S.tube === 'n', hw = n ? 4 : 7, ly = lvl(shown, S.tube);
    rrect(x, 40, 196, 180, 104, 10, `rgba(${shown > 60 ? '255,190,150' : '150,205,245'},.55)`, '#7d8a96', 2.4); if (S.t === 0) for (let k = 0; k < 7; k++) rrect(x, 52 + k * 23, 202 + (k % 2) * 8, 17, 15, 3, '#fff', '#a8cbe4', 1.2);
    if (shown > 92) for (let k = 0; k < 12; k++) { const u = (t * 0.8 + hash(k)) % 1; disc(x, 54 + hash(k + 9) * 152, 294 - u * 88, 3, 'rgba(255,255,255,.9)'); }
    // 瓶子和管子
    spill(x, [[114, 214], [146, 214], [184, 286], [76, 286]], RED); x.strokeStyle = '#51606d'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(114, 200); x.lineTo(114, 214); x.lineTo(74, 288); x.lineTo(186, 288); x.lineTo(146, 214); x.lineTo(146, 200); x.stroke(); rrect(x, 111, 192, 38, 18, 4, '#6b4a35');
    rrect(x, cx - hw, 26, hw * 2, 190, 2, 'rgba(255,255,255,.85)', '#51606d', 1.6); rrect(x, cx - hw + 1.5, ly, hw * 2 - 3, 214 - ly, 1, RED);
    [[S.lo, 0], [S.hi, 100]].forEach(([on, T]) => { if (!on) return; const y = lvl(T, S.tube); path(x, [[cx - 24, y], [cx + 24, y]], BLUE, 2.4); text(x, `${T}℃`, cx - 44, y, 13, BLUE, 'center', true); text(x, `${T ? 212 : 32}℉`, cx + 48, y, 13, '#b8430f', 'center', true); });
    if (S.lo && S.hi) for (let k = 1; k < 10; k++) { const y = lvl(k * 10, S.tube); path(x, [[cx - 14, y], [cx - hw - 1, y]], '#7f9fd0', 1.2); path(x, [[cx + hw + 1, y], [cx + 14, y]], '#d9996f', 1.2); }
    text(x, '水浴', 62, 316, 12.5, DIM); if (S.t === 0) text(x, '冰水', 130, 316, 13, BLUE, 'center', true); if (S.t === 100) text(x, '沸水', 130, 316, 13, RED, 'center', true);
    // 兩種溫標並排
    text(x, '℃', 272, 20, 14, BLUE, 'center', true); text(x, '℉', 338, 20, 14, '#b8430f', 'center', true); const y1 = thermo(x, 305, 42, 270, shown, 0, 100); for (let k = 0; k <= 10; k += 2) { const y = lerp(270, 42, k / 10); text(x, k * 10, 280, y, 12.5, INK, 'right'); text(x, k * 18 + 32, 331, y, 12.5, INK, 'left'); path(x, [[288, y], [296, y]], LINE, 1.2); path(x, [[314, y], [322, y]], LINE, 1.2); } path(x, [[294, y1], [316, y1]], INK, 2);
  }
  function update() {
    if (S.lo && S.hi && S.t === 40) S.f104 = true; if (S.tube === 'n' && S.t >= 50) S.thin = true; $('#th-tl').textContent = `${S.t}℃`;
    $('#th-info').innerHTML = `水溫 <b>${S.t}℃</b>＝${S.t}×9÷5＋32＝<b>${f1(S.t * 1.8 + 32)}℉</b>`; host.querySelectorAll('[data-tube]').forEach(b => setOn(b, b.dataset.tube === S.tube)); kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#th-t').addEventListener('input', e => { S.t = +e.target.value; update(); });
  $('#th-mark').addEventListener('click', () => { if (S.t === 0) S.lo = true; else if (S.t === 100) S.hi = true; else $('#th-out').textContent = '✘ 定刻度要用固定的溫度：先調到 0℃ 或 100℃，再做記號。'; update(); });
  host.addEventListener('click', e => { const b = e.target.closest('[data-tube]'); if (b) { S.tube = b.dataset.tube; update(); } });
  ask(host, '#th-out', 'a', '70', () => { S.ans = true; }, '再想想：液面上升 5 cm，溫度差 75℃。每 1 cm 是幾度？', update);
  update();
  return () => L.stop();
}

/* ========== 5-2 加熱兩杯水、冷熱水混合 ========== */
const MI_MISSIONS = [
  { t: '兩杯水加熱 3 分鐘，比較誰的溫度高', ok: s => s.h3, say: '吸收的熱量一樣是 3000 卡。水量 2 倍，上升的溫度只有一半。' },
  { t: '讓 200 公克的水也上升 30℃', ok: s => s.h6, say: '要加熱 6 分鐘，是 2 倍的時間。上升溫度相同時，時間和質量成正比。' },
  { t: '把一樣多的熱水和冷水混合', ok: s => s.eq, say: '末溫 50℃，剛好在 80℃ 和 20℃ 的中間。熱水放出的熱量＝冷水吸收的熱量。' },
  { t: '調整水量，混合出 60℃ 的溫水', ok: s => s.s60, say: '熱水是冷水的 2 倍，末溫就比較靠近熱水。' },
  { t: '回答：100 公克的水從 80℃ 降到 60℃，放出多少熱量？', ok: s => s.ans, say: '100×（80－60）＝2000 卡。' }
];
function mixDemo(host, done) {
  host.innerHTML = `
    <p>先比較兩杯水加熱，再切換到「冷熱水混合」。兩個實驗都假設沒有熱量散失。</p>${missionHtml(MI_MISSIONS)}
    ${chips('mode', [['heat', '🔥 加熱'], ['mix', '🫖 冷熱水混合']], '選實驗')}
    <div class="demo-stage"><canvas id="mi-cv" aria-label="兩杯水和它們的溫度計"></canvas></div>
    <p class="demo-out" id="mi-info"></p><p class="demo-out" aria-live="polite" id="mi-out"></p>
    <div class="sliders" id="mi-h"><label>加熱時間 <b id="mi-tl"></b><input type="range" id="mi-t" min="0" max="6" step="0.5" value="0" aria-label="加熱時間，分鐘"></label></div>
    <div id="mi-m" hidden><div class="sliders"><label>80℃ 熱水 <b id="mi-hl"></b><input type="range" id="mi-hot" min="50" max="300" step="50" value="50" aria-label="熱水的質量"></label><label>20℃ 冷水 <b id="mi-cl"></b><input type="range" id="mi-cold" min="50" max="300" step="50" value="150" aria-label="冷水的質量"></label></div><div class="row-btns"><button class="btn primary" id="mi-go">🫗 倒在一起</button></div></div>
    <p style="margin:10px 0 4px"><b>100 公克的水從 80℃ 降到 60℃，放出多少熱量？</b></p>
    ${chips('a', [['8000', '8000 卡'], ['6000', '6000 卡'], ['2000', '2000 卡']], '選熱量')}`;
  const W = 380, H = 300, x = pen(host.querySelector('#mi-cv'), W, H), $ = s => host.querySelector(s);
  const S = { mode: 'heat', t: 0, hot: 50, cold: 150, h3: false, h6: false, eq: false, s60: false, ans: false }, kit = missionKit(host, MI_MISSIONS, '#mi-out', done); let t0 = -1, now = 0;
  const end = () => (S.hot * 80 + S.cold * 20) / (S.hot + S.cold);
  const cup = (px, py, w, h, u, T, lb) => { x.globalAlpha = 0.72; rrect(x, px - w / 2 + 3, py - h * u, w - 6, h * u - 3, 6, heatCol(T / 100)); x.globalAlpha = 1; x.strokeStyle = '#51606d'; x.lineWidth = 3; x.beginPath(); x.moveTo(px - w / 2 - 4, py - h - 2); x.lineTo(px - w / 2, py - h + 4); x.lineTo(px - w / 2, py); x.lineTo(px + w / 2, py); x.lineTo(px + w / 2, py - h + 4); x.lineTo(px + w / 2 + 4, py - h - 2); x.stroke(); if (lb) text(x, lb, px, py + 17, 14, INK, 'center', true); };
  function draw(t) {
    now = t; clear(x, W, H);
    if (S.mode === 'heat') [[96, 100], [276, 200]].forEach(([px, m]) => { const T = 20 + S.t * 1000 / m; cup(px, 208, 96, 104, m / 260, T); thermo(x, px + 20, 60, 186, T, 0, 100); text(x, `${f1(T)}℃`, px - 24, 74, 19, RED, 'center', true); rrect(x, px - 56, 212, 112, 7, 3, '#8a97a3'); flame(x, px, 256, 26, t, S.t > 0); rrect(x, px - 18, 256, 36, 16, 5, '#4a5d8f'); text(x, `${m} 公克的水`, px, 288, 14, INK, 'center', true); });
    else {
      const u = t0 < 0 ? 0 : clamp((t - t0) / 2.4, 0, 1), E = end(), a = 1 - clamp(u * 2.5, 0, 1); if (u >= 1 && t0 >= 0) { if (S.hot === S.cold) S.eq = true; if (Math.abs(E - 60) < 0.1) S.s60 = true; kit.check(S); }
      if (a > 0) { x.save(); x.globalAlpha = a; cup(90, 208, 92, 116, S.hot / 320, 80); cup(290, 208, 92, 116, S.cold / 320, 20); x.restore(); text(x, '80℃', 90, 74, 19, heatCol(1), 'center', true); text(x, '20℃', 290, 74, 19, heatCol(0.05), 'center', true); text(x, `熱水 ${S.hot} 公克`, 90, 232, 14, INK, 'center', true); text(x, `冷水 ${S.cold} 公克`, 290, 232, 14, INK, 'center', true); arrow(x, 148, 150, 228, 150, '#e8772e', 5); text(x, '熱量', 188, 130, 14, '#b8430f', 'center', true); text(x, '混合後，熱從高溫流向低溫', 190, 270, 13, DIM); }
      else { const k = clamp((u - 0.4) / 0.6, 0, 1), th = lerp(80, E, k), tc = lerp(20, E, k); cup(120, 220, 150, 150, (S.hot + S.cold) / 660, E); thermo(x, 250, 56, 200, th, 0, 100, '#d6402f'); thermo(x, 316, 56, 200, tc, 0, 100, '#2f6fd0'); text(x, '原本的熱水', 250, 236, 12.5, INK); text(x, '原本的冷水', 322, 236, 12.5, INK); text(x, `${f1(th)}℃`, 250, 34, 15, RED, 'center', true); text(x, `${f1(tc)}℃`, 320, 34, 15, BLUE, 'center', true); if (k >= 1) text(x, `熱平衡：${f1(E)}℃`, 190, 274, 18, OK, 'center', true); }
    }
  }
  function update() {
    if (S.mode === 'heat') { if (S.t >= 3) S.h3 = true; if (S.t >= 6) S.h6 = true; }
    $('#mi-h').hidden = S.mode !== 'heat'; $('#mi-m').hidden = S.mode === 'heat'; $('#mi-tl').textContent = `${S.t} 分鐘`; $('#mi-hl').textContent = `${S.hot} 公克`; $('#mi-cl').textContent = `${S.cold} 公克`;
    const E = end(); $('#mi-info').innerHTML = S.mode === 'heat' ? `火每分鐘供應 1000 卡，兩杯都吸收 <b>${S.t * 1000} 卡</b><br>100 公克上升 <b>${f1(S.t * 10)}℃</b>，200 公克上升 <b>${f1(S.t * 5)}℃</b>` : t0 < 0 ? '先調整水量，再倒在一起。' : `熱水放出 ${S.hot}×（80－${f1(E)}）＝<b>${Math.round(S.hot * (80 - E))} 卡</b><br>冷水吸收 ${S.cold}×（${f1(E)}－20）＝<b>${Math.round(S.cold * (E - 20))} 卡</b>`;
    host.querySelectorAll('[data-mode]').forEach(b => setOn(b, b.dataset.mode === S.mode)); kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#mi-t').addEventListener('input', e => { S.t = +e.target.value; update(); });
  $('#mi-hot').addEventListener('input', e => { S.hot = +e.target.value; t0 = -1; update(); }); $('#mi-cold').addEventListener('input', e => { S.cold = +e.target.value; t0 = -1; update(); });
  $('#mi-go').addEventListener('click', () => { t0 = prefersReduced() ? -0.001 - 0 : now; if (prefersReduced()) { t0 = Math.max(0, now - 10); if (S.hot === S.cold) S.eq = true; if (Math.abs(end() - 60) < 0.1) S.s60 = true; } update(); });
  host.addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) { S.mode = b.dataset.mode; update(); } });
  ask(host, '#mi-out', 'a', '2000', () => { S.ans = true; }, '再想想：要用「下降了幾度」來乘，不是用最後的溫度。', update);
  update();
  return () => L.stop();
}

/* ========== 5-3 比熱比賽、海風和陸風 ========== */
const MAT = { water: ['水', 1, '#2f6fd0'], oil: ['油', 0.5, '#c98a00'], al: ['鋁', 0.217, '#6b7a88'], fe: ['鐵', 0.113, '#8a4b2a'], cu: ['銅', 0.093, '#d6602f'] };
const CA_MISSIONS = [
  { t: '同時加熱水和油 4 分鐘，比較溫度', ok: s => s.wo, say: '吸收的熱量一樣，油的比熱小，溫度上升是水的 2 倍。' },
  { t: '找出五種物質裡升溫最快的一種', ok: s => s.cu, say: '銅的比熱最小（0.093），圖上的線最陡。' },
  { t: '切到「海邊」，看白天的風往哪裡吹', ok: s => s.day, say: '陸地的比熱小、升溫快，熱空氣上升，海上的空氣吹過來，這是海風。' },
  { t: '換成晚上，再看風的方向', ok: s => s.night, say: '陸地涼得快，海面比較溫暖，空氣從陸地吹向海洋，這是陸風。' },
  { t: '回答：100 公克的鋁上升 50℃，要多少熱量？', ok: s => s.ans, say: 'H＝100×0.217×50＝1085 卡。' }
];
function capDemo(host, done) {
  host.innerHTML = `
    <p>每一份都是 100 公克，每分鐘都吸收 200 卡。點物質可以加入或拿掉。</p>${missionHtml(CA_MISSIONS)}
    ${chips('mode', [['lab', '🔥 加熱比賽'], ['sea', '🏖️ 海邊']], '選場景')}
    <div class="demo-stage"><canvas id="ca-cv" aria-label="溫度和加熱時間的關係圖，或海邊的風向"></canvas></div>
    <p class="demo-out" id="ca-info"></p><p class="demo-out" aria-live="polite" id="ca-out"></p>
    <div id="ca-lab">${chips('mat', Object.entries(MAT).map(([k, v]) => [k, v[0]]), '選物質')}<div class="row-btns"><button class="btn primary" id="ca-go">🔥 開始加熱 4 分鐘</button></div></div>
    <div id="ca-sea" hidden>${chips('tod', [['day', '☀️ 白天'], ['night', '🌙 晚上']], '選時間')}</div>
    <p style="margin:10px 0 4px"><b>100 公克的鋁（比熱 0.217）上升 50℃，要多少熱量？</b></p>
    ${chips('a', [['217', '217 卡'], ['1085', '1085 卡'], ['5000', '5000 卡']], '選熱量')}`;
  const W = 380, H = 300, x = pen(host.querySelector('#ca-cv'), W, H), $ = s => host.querySelector(s);
  const S = { mode: 'lab', on: new Set(['water', 'oil']), tod: 'day', wo: false, cu: false, day: false, night: false, ans: false }, kit = missionKit(host, CA_MISSIONS, '#ca-out', done); let t0 = -1, now = 0, fin = false;
  const temp = (k, m) => 10 + 2 * m / MAT[k][1], X = m => 48 + m * 64, Y = T => 262 - T * 2.36;
  function finish() { if (fin) return; fin = true; if (S.on.has('water') && S.on.has('oil')) S.wo = true; if (S.on.has('cu') && S.on.size > 1) S.cu = true; update(); }
  function draw(t) {
    now = t; clear(x, W, H);
    if (S.mode === 'lab') {
      const m = t0 < 0 ? 0 : clamp((t - t0) / 1.1, 0, 4); for (let T = 0; T <= 100; T += 20) { path(x, [[48, Y(T)], [304, Y(T)]], '#dfe5ec', 1); text(x, T, 40, Y(T), 12, DIM, 'right'); } for (let k = 0; k <= 4; k++) text(x, k, X(k), 276, 12, DIM); path(x, [[48, 20], [48, 262], [308, 262]], LINE, 2); text(x, '溫度（℃）', 40, 10, 12, DIM); text(x, '加熱時間（分鐘）', 180, 292, 12, DIM);
      const ends = [...S.on].map(k => ({ k, y: Y(temp(k, m)) })).sort((a, b) => a.y - b.y); let py = -99; ends.forEach(e => { const [n, , c] = MAT[e.k]; path(x, [[X(0), Y(10)], [X(m), e.y]], c, 3.6); disc(x, X(m), e.y, 5, c); const ly = Math.max(e.y, py + 17); py = ly; text(x, `${n} ${Math.round(temp(e.k, m))}℃`, m > 0 ? X(m) + 11 : 70, m > 0 ? ly : Y(10) - 20 - 17 * ends.indexOf(e), 13.5, c, 'left', true); }); if (m >= 4) finish();
    } else {
      const d = S.tod === 'day', g = x.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, d ? '#8fd0f5' : '#1b2350'); g.addColorStop(1, d ? '#e6f6ff' : '#3a4684'); x.fillStyle = g; x.fillRect(0, 0, W, H); const ink = d ? INK : '#fff'; disc(x, 330, 36, 19, d ? '#ffc93d' : '#f2eec8'); if (!d) disc(x, 338, 31, 16, '#242c5e');
      x.fillStyle = d ? '#3f9ad8' : '#23508a'; x.fillRect(190, 206, 190, 94); spill(x, [[0, 190], [150, 194], [212, 212], [230, 300], [0, 300]], d ? '#f0d08e' : '#8f7f63'); for (let k = 0; k < 3; k++) { const wy = 226 + k * 22; path(x, Array.from({ length: 16 }, (_, j) => [236 + j * 9, wy + Math.sin(j * 0.9 + t * 2 + k) * 3]), 'rgba(255,255,255,.55)', 2); } path(x, [[62, 192], [66, 140]], '#8a5a34', 6); [-2.7, -2.1, -1.0, -0.4].forEach(a => path(x, [[66, 140], [66 + Math.cos(a) * 32, 140 + Math.sin(a) * 16 + 6]], '#3a9a50', 6));
      const TL = d ? 45 : 18, TS = d ? 27 : 25; thermo(x, 118, 120, 180, TL, 0, 50); thermo(x, 282, 134, 194, TS, 0, 50, '#2f6fd0'); text(x, `沙灘 ${TL}℃`, 118, 254, 15, INK, 'center', true); text(x, `海水 ${TS}℃`, 300, 284, 15, '#fff', 'center', true);
      const u = (t * 0.5) % 1, wind = (x1, y1, x2, y2, c) => { x.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin((u + 0.2) * Math.PI)); arrow(x, x1, y1, x2, y2, c, 6); x.globalAlpha = 1; }; const hot = '#ff7a3d', cool = d ? '#2f6fd0' : '#8fd0ff';
      if (d) { wind(94, 126, 94, 66, hot); wind(128, 52, 262, 52, '#8d99a6'); wind(306, 66, 306, 120, cool); wind(262, 152, 150, 152, cool); } else { wind(306, 126, 306, 72, hot); wind(262, 52, 128, 52, '#c5cbea'); wind(94, 66, 94, 120, cool); wind(146, 152, 258, 152, cool); } text(x, d ? '海風：從海上吹來' : '陸風：從陸地吹出去', 200, 104, 16, ink, 'center', true);
    }
  }
  function update() {
    $('#ca-lab').hidden = S.mode !== 'lab'; $('#ca-sea').hidden = S.mode === 'lab'; if (S.mode === 'sea') S[S.tod] = true;
    $('#ca-info').innerHTML = S.mode === 'sea' ? (S.tod === 'day' ? '白天：陸地比海水熱。溫度只是示意。' : '晚上：陸地比海水涼。溫度只是示意。') : fin ? `4 分鐘共吸收 <b>800 卡</b>。` + [...S.on].sort((a, b) => MAT[a][1] - MAT[b][1]).map(k => `${MAT[k][0]}上升 <b>${Math.round(temp(k, 4) - 10)}℃</b>`).join('、') : `已選：${[...S.on].map(k => `${MAT[k][0]}（比熱 ${MAT[k][1]}）`).join('、')}`;
    [['mode', S.mode], ['tod', S.tod]].forEach(([n, v]) => host.querySelectorAll(`[data-${n}]`).forEach(b => setOn(b, b.dataset[n] === v))); host.querySelectorAll('[data-mat]').forEach(b => setOn(b, S.on.has(b.dataset.mat))); kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#ca-go').addEventListener('click', () => { fin = false; if (prefersReduced()) { t0 = now - 100; if (t0 < 0) t0 = 0; finish(); } else t0 = now; update(); });
  host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.mat; if (b.dataset.mode) S.mode = b.dataset.mode; else if (b.dataset.tod) S.tod = b.dataset.tod; else if (k) { if (S.on.has(k)) { if (S.on.size > 1) S.on.delete(k); } else S.on.add(k); t0 = -1; fin = false; } else return; update(); });
  ask(host, '#ca-out', 'a', '1085', () => { S.ans = true; }, '再想想：熱量＝質量×比熱×溫度變化，三個都要乘。', update);
  update();
  return () => L.stop();
}

/* ========== 5-4 冰的加熱曲線：熔化和沸騰時溫度不變 ========== */
// 每公克的水吸收的熱量（卡）：冰升溫 10、熔化 80、水升溫 100、沸騰 540（圖上縮短成 150）、水蒸氣升溫 10
const CU_Q = [0, 10, 90, 190, 340, 350], CU_T = [-20, 0, 0, 100, 100, 120];
const CU_MISSIONS = [
  { t: '開火加熱，等到冰開始熔化', ok: s => s.melt, say: '冰在 0℃ 開始熔化。冰和水同時存在，溫度停在 0℃。' },
  { t: '繼續加熱，直到冰全部變成水、溫度又上升', ok: s => s.water, say: '全部熔化以後，吸收的熱量才會讓水溫上升。' },
  { t: '加熱到水沸騰', ok: s => s.boil, say: '水在 100℃ 沸騰，水和水蒸氣同時存在，溫度停在 100℃。' },
  { t: '改成冷卻，讓水重新結冰', ok: s => s.freeze, say: '凝固也在 0℃ 發生，不過是放出熱量。' },
  { t: '回答：沸騰時火一直開著，溫度為什麼不變？', ok: s => s.ans, say: '熱量用來把液態的水變成水蒸氣，沒有用來升溫。' }
];
function curveDemo(host, done) {
  host.innerHTML = `
    <p>鍋子裡是 －20℃ 的冰。開火以後，看溫度怎麼變。</p>${missionHtml(CU_MISSIONS)}
    <div class="demo-stage"><canvas id="cu-cv" aria-label="冰、水、水蒸氣的狀態圖和加熱曲線"></canvas></div>
    <p class="demo-out" id="cu-info" aria-live="off"></p><p class="demo-out" aria-live="polite" id="cu-out"></p>
    ${chips('go', [['1', '🔥 加熱'], ['0', '⏸ 暫停'], ['-1', '❄️ 冷卻']], '加熱或冷卻')}
    <div class="sliders"><label>直接拉到某個時間點<input type="range" id="cu-q" min="0" max="350" step="5" value="0" aria-label="吸收的熱量"></label></div>
    <p style="margin:10px 0 4px"><b>沸騰時火一直開著，溫度為什麼不變？</b></p>
    ${chips('a', [['off', '火不夠大'], ['state', '熱量用來改變狀態'], ['no', '水不再吸熱']], '選原因')}`;
  const W = 380, H = 330, x = pen(host.querySelector('#cu-cv'), W, H), $ = s => host.querySelector(s);
  const S = { q: 0, go: 0, melt: false, water: false, boil: false, freeze: false, ans: false, been: false }, kit = missionKit(host, CU_MISSIONS, '#cu-out', done); let last = 0;
  const seg = q => { let k = 0; while (k < 4 && q > CU_Q[k + 1]) k++; return k; }, T = q => { const k = seg(q); return lerp(CU_T[k], CU_T[k + 1], (q - CU_Q[k]) / (CU_Q[k + 1] - CU_Q[k])); };
  const X = q => 44 + q / 350 * 320, Y = t => 288 - (t + 20) * 0.92, NM = ['冰（固態）', '冰和水共存', '水（液態）', '水和水蒸氣共存', '水蒸氣（氣態）'], CN = [[5, '固'], [50, '熔化'], [140, '液'], [265, '沸騰'], [345, '氣']];
  function track() { const q = S.q, k = seg(q); if (k === 1 && q > 12) S.melt = true; if (k >= 2 && q > 100) { S.water = true; S.been = true; } if (k >= 3 && q > 195) S.boil = true; if (S.been && q < 80 && k <= 1) S.freeze = true; kit.check(S); }
  function draw(t) {
    const dt = clamp(t - last, 0, 0.1); last = t; if (S.go) { S.q = clamp(S.q + S.go * dt * 26, 0, 350); if (S.q <= 0 || S.q >= 350) { S.go = 0; marks(); } $('#cu-q').value = S.q; track(); info(); }
    clear(x, W, H); const q = S.q, k = seg(q), u = (q - CU_Q[k]) / (CU_Q[k + 1] - CU_Q[k]), ice = k === 0 ? 1 : k === 1 ? 1 - u : 0, gas = k === 3 ? u : k === 4 ? 1 : 0, liq = 1 - ice - gas;
    // 鍋子（玻璃）
    rrect(x, 40, 38, 118, 82, 8, 'rgba(230,244,255,.6)', '#51606d', 2.6); const lh = 56 * (1 - gas) * (k === 0 ? 0 : k === 1 ? 0.25 + 0.75 * u : 1); if (lh > 1) rrect(x, 43, 118 - lh, 112, lh, 5, 'rgba(70,150,225,.6)');
    for (let j = 0; j < 8; j++) { const s = 23 * Math.sqrt(ice), px = 56 + (j % 4) * 28, py = 104 - (j >> 2) * 25 - (k === 1 ? lh * 0.18 : 0); if (s > 2) rrect(x, px - s / 2, py - s / 2, s, s, 4, '#e4f5ff', '#7fb4d8', 1.6); }
    if (k === 3) for (let j = 0; j < 12; j++) { const v = (t * 1.2 + hash(j)) % 1; if (v * 56 < lh) disc(x, 50 + hash(j + 20) * 98, 116 - v * 56, 2.5 + v * 2, 'rgba(255,255,255,.9)'); } if (gas > 0) for (let j = 0; j < 9; j++) { const v = (t * 0.35 + j / 9) % 1; x.globalAlpha = (1 - v) * 0.5; disc(x, 60 + hash(j + 3) * 80 + Math.sin(t + j) * 5, 60 - v * 50, 6 + v * 7, '#b9c9d8'); x.globalAlpha = 1; }
    rrect(x, 34, 121, 130, 6, 3, '#8a97a3'); flame(x, 99, 150, 17, t, S.go > 0); if (S.go < 0) text(x, '❄️ 冷卻中', 99, 140, 13, BLUE, 'center', true);
    // 粒子
    text(x, '粒子的樣子', 266, 14, 12.5, DIM); rrect(x, 206, 24, 120, 100, 10, '#fff', '#c3ccd6', 1.6); for (let j = 0; j < 25; j++) { const gx = 226 + (j % 5) * 20, gy = 42 + Math.floor(j / 5) * 16, jig = 0.7 + clamp(T(q) + 20, 0, 140) / 70, st = j / 25 < gas ? 2 : (j + 0.5) / 25 < gas + liq ? 1 : 0; let px = gx, py = gy + 4; if (st === 0) { px += Math.sin(t * 14 + j) * jig * 0.8; py += Math.cos(t * 13 + j * 2) * jig * 0.8; } else if (st === 1) { px = 218 + hash(j) * 96 + Math.sin(t * 1.4 + j * 2) * 5; py = 74 + hash(j + 40) * 40 + Math.cos(t * 1.7 + j) * 4; } else { px = 266 + Math.sin(t * (1 + hash(j)) * 1.5 + j * 2) * 50; py = 74 + Math.cos(t * (1 + hash(j + 7)) * 1.4 + j) * 40; } disc(x, px, py, 4.6, st === 0 ? '#5b9fd8' : st === 1 ? '#2f6fd0' : '#e8772e'); }
    // 曲線
    [0, 100].forEach(v => { x.setLineDash([4, 4]); path(x, [[44, Y(v)], [364, Y(v)]], '#cbd4de', 1.2); x.setLineDash([]); text(x, v, 38, Y(v), 12, DIM, 'right'); }); text(x, '－20', 38, Y(-20), 12, DIM, 'right'); path(x, [[44, 156], [44, 296], [368, 296]], LINE, 2); path(x, CU_Q.map((v, j) => [X(v), Y(CU_T[j])]), '#d5dce4', 3); const pts = CU_Q.map((v, j) => [v, CU_T[j]]).filter(p => p[0] < q).concat([[q, T(q)]]).map(p => [X(p[0]), Y(p[1])]); path(x, pts, RED, 4); disc(x, X(q), Y(T(q)), 7, RED);
    CN.forEach(([v, n], j) => { if (j === 1 || j === 3) text(x, n, X(v), Y(CU_T[j]) + (j === 1 ? -13 : 15), 13, j === k ? RED : DIM, 'center', true); }); text(x, '水升溫', X(140) + 34, Y(50) + 8, 12.5, k === 2 ? RED : DIM, 'center', true); text(x, '加熱時間（沸騰那一段比較長，圖上縮短了）', 205, 314, 12, DIM);
  }
  const info = () => { const k = seg(S.q); $('#cu-info').innerHTML = `溫度 <b>${f1(Math.round(T(S.q)))}℃</b>　狀態：<b>${NM[k]}</b>${k === 1 || k === 3 ? '<br>正在改變狀態，溫度不變' : ''}`; }, marks = () => host.querySelectorAll('[data-go]').forEach(b => setOn(b, +b.dataset.go === S.go));
  function update() { track(); info(); marks(); L.kick(); }
  const L = loop(draw);
  $('#cu-q').addEventListener('input', e => { S.go = 0; S.q = +e.target.value; update(); });
  host.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; S.go = +b.dataset.go; if (prefersReduced()) { S.q = S.go > 0 ? [50, 150, 260, 350].find(v => v > S.q) || 350 : S.go < 0 ? [260, 150, 50, 0].find(v => v < S.q) || 0 : S.q; S.go = 0; } update(); });
  ask(host, '#cu-out', 'a', 'state', () => { S.ans = true; }, '再想想：火還在供應熱量。水正在變成什麼？', update);
  update();
  return () => L.stop();
}

/* ========== 5-5 傳導、對流、輻射 ========== */
const RODS = [['銀', 1, '#c3ccd6'], ['銅', 0.93, '#d6803f'], ['鐵', 0.42, '#7d8a96'], ['玻璃', 0.05, '#a9dbe8']];
const FL_MISSIONS = [
  { t: '傳導：加熱四根棒子，看誰的蠟球先掉', ok: s => s.cond, say: '銀最快，銅第二。金屬是熱的良導體，玻璃很不容易導熱。' },
  { t: '對流：從試管底部加熱', ok: s => s.bot, say: '熱水密度變小往上升，冷水往下沉，整管水一起變熱。' },
  { t: '對流：改從試管上方加熱', ok: s => s.top, say: '熱水留在上面，不容易對流，下面的水還是冷的。' },
  { t: '輻射：用燈照黑罐和白罐 5 分鐘', ok: s => s.rad, say: '黑色罐子升溫比較多。深色容易吸收輻射熱，也容易放出輻射熱。' },
  { t: '回答：保溫瓶內壁鍍銀，主要減少哪一種？', ok: s => s.ans, say: '鍍銀像鏡子，會反射輻射熱。真空夾層則是減少傳導和對流。' }
];
function flowDemo(host, done) {
  host.innerHTML = `
    <p>熱有三種傳播方式，三個實驗都試試看。</p>${missionHtml(FL_MISSIONS)}
    ${chips('mode', [['cond', '傳導'], ['conv', '對流'], ['rad', '輻射']], '選實驗')}
    <div class="demo-stage"><canvas id="fl-cv" aria-label="熱的傳播實驗畫面"></canvas></div>
    <p class="demo-out" id="fl-info"></p><p class="demo-out" aria-live="polite" id="fl-out"></p>
    <div id="fl-conv" hidden>${chips('pos', [['bot', '加熱底部'], ['top', '加熱上方']], '選加熱的位置')}</div>
    <div class="row-btns"><button class="btn primary" id="fl-go">🔥 開始</button></div>
    <p style="margin:10px 0 4px"><b>保溫瓶的內壁鍍銀，主要減少哪一種熱傳播？</b></p>
    ${chips('a', [['cond', '傳導'], ['conv', '對流'], ['rad', '輻射']], '選答案')}`;
  const W = 380, H = 300, x = pen(host.querySelector('#fl-cv'), W, H), $ = s => host.querySelector(s);
  const S = { mode: 'cond', pos: 'bot', cond: false, bot: false, top: false, rad: false, ans: false }, kit = missionKit(host, FL_MISSIONS, '#fl-out', done), DUR = { cond: 6, conv: 6, rad: 5 }; let t0 = -1, now = 0, fin = false;
  function finish() { if (fin) return; fin = true; S[S.mode === 'conv' ? S.pos : S.mode] = true; update(); }
  function draw(t) {
    now = t; clear(x, W, H); const T = t0 < 0 ? 0 : Math.min(t - t0, DUR[S.mode]);
    if (S.mode === 'cond') RODS.forEach(([n, c, col], k) => {
      const y = 38 + k * 66, reach = Math.min(1, T / 5 * Math.sqrt(c) * 1.25); text(x, n, 26, y, 15, INK, 'center', true); flame(x, 62, y + 32, 16, t + k, T > 0); const g = x.createLinearGradient(56, 0, 350, 0); g.addColorStop(0, T > 0 ? '#e8432e' : col); if (T > 0) { g.addColorStop(Math.max(0.02, reach * 0.55), '#f2a03d'); g.addColorStop(Math.min(1, reach * 0.95 + 0.04), col); } g.addColorStop(1, col); rrect(x, 54, y - 6, 300, 12, 5, g, '#51606d', 1.4);
      for (let j = 0; j < 5; j++) { const px = 122 + j * 52, need = (j + 1) / 5.3, tf = need / (Math.sqrt(c) * 1.25) * 5, d = T > tf ? T - tf : 0, dy = Math.min(26, d * d * 90); disc(x, px, y + 12 + dy, 6.5, dy ? '#e6b84a' : '#ffd873'); } path(x, [[96, y + 46], [354, y + 46]], '#dfe5ec', 1.4);
    });
    else if (S.mode === 'conv') {
      const bot = S.pos === 'bot', cx = 190, y1 = 34, y2 = 236, hw = 52; const g = x.createLinearGradient(0, y1, 0, y2), u = T / 6; if (bot) { const c = heatCol(0.08 + u * 0.8); g.addColorStop(0, c); g.addColorStop(1, c); } else { g.addColorStop(0, heatCol(0.08 + u * 0.9)); g.addColorStop(0.32, heatCol(0.08 + u * 0.6)); g.addColorStop(0.5, heatCol(0.08 + u * 0.08)); g.addColorStop(1, heatCol(0.06)); }
      x.globalAlpha = 0.5; rrect(x, cx - hw, y1, hw * 2, y2 - y1, 30, g); x.globalAlpha = 1; x.strokeStyle = '#51606d'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - hw, 16); x.lineTo(cx - hw, y2 - 34); x.quadraticCurveTo(cx - hw, y2, cx, y2); x.quadraticCurveTo(cx + hw, y2, cx + hw, y2 - 34); x.lineTo(cx + hw, 16); x.stroke();
      for (let j = 0; j < 22; j++) { const s = j % 2 ? 1 : -1, run = T > 0 ? 1 : 0; const top = y1 + 14, bt = bot ? y2 - 22 : y1 + 66, ph = (t * 0.28 * run + j / 22) % 1; if (!bot && j % 3 === 0) { disc(x, cx - 36 + hash(j) * 72, 128 + hash(j + 5) * 84 + Math.sin(t + j) * 1.5, 3.6, '#2f6fd0'); continue; } let px, py; if (ph < 0.4) { px = cx + s * 8; py = lerp(bt, top, ph / 0.4); } else if (ph < 0.5) { px = cx + s * lerp(8, 38, (ph - 0.4) / 0.1); py = top; } else if (ph < 0.9) { px = cx + s * 38; py = lerp(top, bt, (ph - 0.5) / 0.4); } else { px = cx + s * lerp(38, 8, (ph - 0.9) / 0.1); py = bt; } disc(x, px, py, 3.6, ph < 0.5 && run ? '#d6402f' : '#2f6fd0'); }
      if (bot) flame(x, cx, 280, 24, t, T > 0); else flame(x, cx - hw - 20, 100, 22, t, T > 0); if (T > 0 && bot) { arrow(x, 282, 190, 282, 90, RED, 4); text(x, '熱水上升', 324, 140, 14, RED, 'center', true); arrow(x, 98, 90, 98, 190, BLUE, 4); text(x, '冷水下沉', 52, 140, 14, BLUE, 'center', true); } text(x, `上方 ${Math.round(20 + (bot ? 55 : 72) * u)}℃`, 310, 40, 14.5, INK, 'center', true); text(x, `下方 ${Math.round(20 + (bot ? 58 : 4) * u)}℃`, 310, 222, 14.5, INK, 'center', true);
    } else {
      const b = 25 + 23 * (1 - Math.exp(-T / 2.2)), w = 25 + 9 * (1 - Math.exp(-T / 2.2)); rrect(x, 172, 0, 36, 22, 4, '#4a5d8f'); disc(x, 190, 34, 17, T > 0 ? '#ffd43b' : '#dfe5ec'); if (T > 0) for (let k = 0; k < 3; k++) { const u = (t * 0.7 + k / 3) % 1; x.strokeStyle = '#f2a03d'; x.lineWidth = 3; x.globalAlpha = 1 - u; [-1, 1].forEach(s => { x.beginPath(); x.arc(190, 34, 26 + u * 90, s > 0 ? 0.45 : Math.PI - 1.25, s > 0 ? 1.25 : Math.PI - 0.45); x.stroke(); }); x.globalAlpha = 1; }
      [[100, '#2b2b33', '黑罐', b], [280, '#fbfbfb', '白罐', w]].forEach(([px, c, n, v]) => { thermo(x, px, 76, 150, v, 15, 55); rrect(x, px - 38, 150, 76, 96, 10, c, '#51606d', 2.4); text(x, n, px, 200, 16, c === '#fbfbfb' ? INK : '#fff', 'center', true); text(x, `${f1(Math.round(v * 10) / 10)}℃`, px, 266, 18, RED, 'center', true); }); text(x, `照光 ${T.toFixed(1)} 分鐘`, 190, 288, 13, DIM);
    }
    if (t0 >= 0 && T >= DUR[S.mode]) finish();
  }
  function update() {
    $('#fl-conv').hidden = S.mode !== 'conv'; $('#fl-go').textContent = S.mode === 'rad' ? '💡 開燈' : '🔥 開始加熱';
    $('#fl-info').innerHTML = { cond: '蠟球碰到夠熱的棒子就會融化掉下來。金屬棒粗細相同，熱從左邊往右傳。', conv: '紅點是比較熱的水，藍點是比較冷的水。', rad: '燈沒有碰到罐子，熱用輻射傳過去。' }[S.mode] + '（數字是示意）';
    [['mode', S.mode], ['pos', S.pos]].forEach(([n, v]) => host.querySelectorAll(`[data-${n}]`).forEach(b => setOn(b, b.dataset[n] === v))); kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#fl-go').addEventListener('click', () => { fin = false; if (prefersReduced()) { t0 = -100; finish(); t0 = 0; now = 99; L.kick(); } else t0 = now; update(); });
  host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.mode) S.mode = b.dataset.mode; else if (b.dataset.pos) S.pos = b.dataset.pos; else return; t0 = -1; fin = false; update(); });
  ask(host, '#fl-out', 'a', 'rad', () => { S.ans = true; }, '再想想：亮亮的鏡面會反射什麼？', update);
  update();
  return () => L.stop();
}

export const DEMOS = {
  thermo: { title: '自製溫度計', fn: thermoDemo },
  mix: { title: '加熱與混合', fn: mixDemo },
  cap: { title: '比熱比賽', fn: capDemo },
  curve: { title: '冰的加熱曲線', fn: curveDemo },
  flow: { title: '熱的三種傳播', fn: flowDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
