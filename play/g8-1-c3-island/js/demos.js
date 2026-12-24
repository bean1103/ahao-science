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

/* ========== 3-1 繩波機：振幅、頻率、波長、紅點的運動方向 ========== */
const ROPE_V = 120;      // 這條繩子上的波速（公分／秒），換手抖的方式也不會變
const RO_MISSIONS = [
  { t: '讓手抖動的幅度變大，看看繩波哪裡變了', ok: s => s.big, say: '振幅變大，波帶的能量比較多。波長和波速都沒有變。' },
  { t: '改變抖動的快慢，讓波長變成 40 公分', ok: s => s.f === 3 && s.touched, say: '頻率變成 3 Hz，波長變短了。波速還是 120 公分／秒。' },
  { t: '用橫波，追蹤紅點走過的路線', ok: s => s.tr.t, say: '紅點只在原地上下振動，和波前進的方向垂直。' },
  { t: '換成縱波，再追蹤一次紅點', ok: s => s.tr.l, say: '紅點只在原地左右振動，和波前進的方向平行。介質沒有跟著波往前跑。' },
  { t: '回答：波長 60 公分、頻率 2 Hz，波速是多少？', ok: s => s.ans, say: '波速＝波長×頻率＝60×2＝120 公分／秒。' }
];
function ropeDemo(host, done) {
  host.innerHTML = `
    <p>左邊的手抖動繩子，波就往右邊傳。畫面放慢成 5 分之 1 的速度。</p>${missionHtml(RO_MISSIONS)}
    <div class="demo-stage"><canvas id="ro-cv" aria-label="往右傳的波，中間有一個紅點"></canvas></div>
    <p class="demo-out" id="ro-info"></p><p class="demo-out" aria-live="polite" id="ro-out"></p>
    ${chips('mode', [['t', '橫波（上下抖）'], ['l', '縱波（前後推拉）']], '選一種波')}
    <div class="sliders"><label>抖動的幅度<input type="range" id="ro-a" min="1" max="5" step="1" value="2" aria-label="抖動的幅度"></label><label>每秒抖動次數<input type="range" id="ro-f" min="1" max="4" step="1" value="2" aria-label="每秒抖動次數"></label></div>
    <div class="row-btns"><button class="btn primary" id="ro-tr">🔴 追蹤紅點</button></div>
    <p style="margin:10px 0 4px"><b>波長 60 公分、頻率 2 Hz，波速是多少？</b></p>
    ${chips('a', [['30', '30 cm/s'], ['62', '62 cm/s'], ['120', '120 cm/s']], '選波速')}`;
  const W = 380, H = 236, x = pen(host.querySelector('#ro-cv'), W, H), $ = s => host.querySelector(s);
  const S = { mode: 't', a: 2, f: 2, big: false, touched: false, tr: {}, ans: false }, kit = missionKit(host, RO_MISSIONS, '#ro-out', done);
  const X0 = 34, PX = 326 / 240, CY = 112, MID = 120;      // 畫面寬 240 公分
  let tr0 = -1, now = 0, ph = 0, last = 0;
  const lam = () => ROPE_V / S.f, k = () => TAU / (lam() * PX);
  function draw(t) {
    ph += clamp(t - last, 0, 0.1) * S.f * TAU / 5; last = now = t;
    clear(x, W, H); const K = k(), Y = px => -Math.sin(K * (px - X0) - ph), A = S.mode === 't' ? S.a * 11 : Math.min(S.a * 2.6, 0.78 / K), mx = X0 + MID * PX;
    x.setLineDash([4, 4]); x.strokeStyle = '#b6bfd0'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(X0, CY); x.lineTo(X0 + 240 * PX, CY); x.stroke(); x.setLineDash([]);
    for (let c = 0; c <= 240; c += 20) { const px = X0 + c * PX; x.strokeStyle = LINE; x.lineWidth = 1; x.beginPath(); x.moveTo(px, 196); x.lineTo(px, c % 60 ? 201 : 205); x.stroke(); if (c % 60 === 0) text(x, c, px, 214, 11.5, DIM); } path(x, [[X0, 196], [X0 + 240 * PX, 196]], LINE, 1.2); text(x, 'cm', 368, 228, 11, DIM);
    let rx = mx, ry = CY;
    if (S.mode === 't') {
      const pts = []; for (let px = X0; px <= X0 + 240 * PX; px += 2) pts.push([px, CY - Y(px) * A]); path(x, pts, BLUE, 4); ry = CY - Y(mx) * A; rrect(x, 8, CY - Y(X0) * A - 9, 26, 18, 7, '#f4c58f', '#a9764a', 1.4);
      const c0 = ((ph / K - (TAU / 4) / K) % (lam() * PX) + lam() * PX) % (lam() * PX) + X0, yy = 30; arrow(x, c0 + 8, yy, c0 + lam() * PX, yy, '#b0305c', 2); arrow(x, c0 + lam() * PX - 8, yy, c0, yy, '#b0305c', 2); [c0, c0 + lam() * PX].forEach(p => { x.strokeStyle = '#e3a7bd'; x.lineWidth = 1; x.beginPath(); x.moveTo(p, yy); x.lineTo(p, CY - A); x.stroke(); }); text(x, `波長 ${lam()} cm`, clamp(c0 + lam() * PX / 2, 60, 320), 15, 13, '#b0305c', 'center', true);
    } else {
      const n = 86; for (let j = 0; j <= n; j++) { const p0 = X0 + 240 * PX * j / n, p = p0 + Y(p0) * A; x.strokeStyle = BLUE; x.lineWidth = 2; x.beginPath(); x.moveTo(p, CY - 32); x.lineTo(p, CY + 32); x.stroke(); } rx = mx + Y(mx) * A; x.strokeStyle = RED; x.lineWidth = 3; x.beginPath(); x.moveTo(rx, CY - 34); x.lineTo(rx, CY + 34); x.stroke(); rrect(x, 6 + Y(X0) * A, CY - 14, 26, 28, 7, '#f4c58f', '#a9764a', 1.4);
      const L = lam() * PX, d0 = ((ph / K) % L + L) % L + X0; [0, 1].forEach(q => { const p = d0 + q * L; if (p < 356) text(x, '密', p, CY - 48, 13, '#b0305c', 'center', true); if (p - L / 2 > X0 + 8) text(x, '疏', p - L / 2, CY - 48, 13, DIM, 'center', true); }); if (d0 + L < 356) { arrow(x, d0 + 8, 30, d0 + L, 30, '#b0305c', 2); arrow(x, d0 + L - 8, 30, d0, 30, '#b0305c', 2); text(x, `波長 ${lam()} cm`, clamp(d0 + L / 2, 60, 320), 15, 13, '#b0305c', 'center', true); }
    }
    if (tr0 >= 0) { const u = clamp((t - tr0) / 2.6, 0, 1); if (S.mode === 't') { path(x, [[mx, CY - A], [mx, CY + A]], 'rgba(214,64,47,.35)', 7); text(x, '上下振動', mx - 48, 178, 13, RED, 'center', true); } else { path(x, [[mx - A, CY + 48], [mx + A, CY + 48]], 'rgba(214,64,47,.5)', 6); text(x, '左右振動', mx - 48, 178, 13, RED, 'center', true); } if (u >= 1 && !S.tr[S.mode]) { S.tr[S.mode] = true; kit.check(S); } }
    disc(x, rx, ry, 7, RED); disc(x, rx - 2, ry - 2, 2, '#fff'); arrow(x, 290, 178, 350, 178, OK, 3); text(x, '波前進的方向', 236, 178, 12.5, OK, 'center', true);
  }
  function update() {
    if (S.a >= 4) S.big = true; $('#ro-info').innerHTML = `頻率 <b>${S.f} Hz</b>，週期 ${f1(1 / S.f)} 秒，波長 <b>${lam()} cm</b><br>波速＝${lam()}×${S.f}＝<b>${ROPE_V} cm/s</b>`;
    host.querySelectorAll('[data-mode]').forEach(b => setOn(b, b.dataset.mode === S.mode)); kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#ro-a').addEventListener('input', e => { S.a = +e.target.value; update(); }); $('#ro-f').addEventListener('input', e => { S.f = +e.target.value; S.touched = true; update(); });
  host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.mode) { S.mode = b.dataset.mode; tr0 = -1; } else if (b.id === 'ro-tr') { tr0 = now; if (prefersReduced()) S.tr[S.mode] = true; } else return; update(); });
  ask(host, '#ro-out', 'a', '120', () => { S.ans = true; }, '再想想：每秒產生 2 個波，每個波長 60 公分，1 秒會前進多遠？', update);
  update();
  return () => L.stop();
}

/* ========== 3-2 玻璃罩裡的鬧鐘、聲音賽跑、溫度和聲速 ========== */
const LANES = [['air', '空氣', '#4d7cff'], ['water', '水', '#1f9c86'], ['iron', '鐵', '#8a5a34']];
const JA_MISSIONS = [
  { t: '抽掉玻璃罩裡的空氣，直到幾乎聽不到鈴聲', ok: s => s.vac, say: '沒有介質，聲音就傳不出來。鬧鐘還看得見，因為光不需要介質。' },
  { t: '再把空氣放回去，聽聽看有什麼變化', ok: s => s.back, say: '有空氣當介質，又聽得到了。所以聲波是力學波。' },
  { t: '讓聲音在空氣、水、鐵裡跑 1 公里，看誰先到', ok: s => s.raced, say: '通常固體最快，液體第二，氣體最慢。' },
  { t: '調整氣溫，讓空氣中的聲速變成 346 公尺／秒', ok: s => s.temp === 25, say: '331＋0.6×25＝346 公尺／秒。氣溫越高，聲速越快。' },
  { t: '回答：喊得更大聲，聲音會跑得比較快嗎？', ok: s => s.ans, say: '聲速只看介質和它的狀態，和大聲、小聲、音調高低都沒有關係。' }
];
function jarDemo(host, done) {
  host.innerHTML = `
    <p>鬧鐘一直在響。抽掉空氣，看看聲音還傳不傳得出來。</p>${missionHtml(JA_MISSIONS)}
    <div class="demo-stage"><canvas id="ja-cv" aria-label="玻璃罩裡的鬧鐘，和三條聲音賽跑的跑道"></canvas></div>
    <p class="demo-out" id="ja-info"></p><p class="demo-out" aria-live="polite" id="ja-out"></p>
    <div class="sliders"><label>罩子裡的空氣<input type="range" id="ja-air" min="0" max="100" step="5" value="100" aria-label="罩子裡的空氣，百分比"></label><label>氣溫 <b id="ja-tl"></b><input type="range" id="ja-t" min="0" max="40" step="5" value="15" aria-label="氣溫"></label></div>
    <div class="row-btns"><button class="btn primary" id="ja-go">🏁 聲音賽跑 1 公里</button></div>
    <p style="margin:10px 0 4px"><b>喊得更大聲，聲音會跑得比較快嗎？</b></p>
    ${chips('a', [['fast', '會變快'], ['same', '一樣快'], ['slow', '會變慢']], '選答案')}`;
  const W = 380, H = 330, x = pen(host.querySelector('#ja-cv'), W, H), $ = s => host.querySelector(s);
  const S = { air: 100, temp: 15, vac: false, back: false, raced: false, ans: false }, kit = missionKit(host, JA_MISSIONS, '#ja-out', done); let t0 = -1, now = 0;
  const vAir = () => 331 + 0.6 * S.temp, V = k => k === 'air' ? vAir() : k === 'water' ? 1500 : 5000;
  function draw(t) {
    now = t; clear(x, W, H); const a = S.air / 100, cx = 112, cy = 92, wob = prefersReduced() ? 0 : Math.sin(t * 45) * 1.6;
    // 聲波：空氣越少越淡
    for (let k = 0; k < 4; k++) { const u = (t * 0.7 + k / 4) % 1; x.strokeStyle = '#e8772e'; x.globalAlpha = (1 - u) * a; x.lineWidth = 2.6; x.beginPath(); x.arc(cx, cy, 34 + u * 92, -0.75, 0.75); x.stroke(); } x.globalAlpha = 1;
    rrect(x, 38, 160, 148, 14, 4, '#4a5d8f'); x.strokeStyle = '#7d93ab'; x.lineWidth = 3; x.fillStyle = `rgba(120,170,255,${0.03 + a * 0.13})`; x.beginPath(); x.moveTo(54, 160); x.lineTo(54, 80); x.arc(cx, 80, 58, Math.PI, 0); x.lineTo(170, 160); x.closePath(); x.fill(); x.stroke(); disc(x, cx, 18, 5, '#7d93ab');
    for (let k = 0; k < 44; k++) if (k < 44 * a) { const px = 60 + hash(k) * 104, py = 40 + hash(k + 60) * 114; if (Math.hypot(px - cx, py - 80) < 54 || py > 80) disc(x, px + Math.sin(t * 2 + k) * 2, py + Math.cos(t * 1.7 + k) * 2, 2, '#6f92e8'); }
    disc(x, cx - 16 + wob, cy - 28, 10, '#d8a531'); disc(x, cx + 16 + wob, cy - 28, 10, '#d8a531'); path(x, [[cx - 14, cy + 24], [cx - 22, cy + 38]], '#b8862a', 5); path(x, [[cx + 14, cy + 24], [cx + 22, cy + 38]], '#b8862a', 5); disc(x, cx + wob, cy, 28, '#d6402f'); disc(x, cx + wob, cy, 22, '#fffdf2'); path(x, [[cx + wob, cy - 14], [cx + wob, cy], [cx + wob + 9, cy + 4]], INK, 3);
    // 耳朵和音量
    x.font = `44px ${FONT}`; x.textAlign = 'center'; x.fillStyle = INK; x.fillText('👂', 268, 88); text(x, S.air <= 5 ? '幾乎聽不到' : a < 0.6 ? '變小聲了' : '聽得很清楚', 268, 128, 14, S.air <= 5 ? RED : INK, 'center', true); for (let k = 0; k < 10; k++) rrect(x, 322, 122 - k * 11, 30, 8, 2, k < a * 10 ? (k > 6 ? '#e8772e' : '#f2b134') : '#e3e7ee'); text(x, '音量', 337, 140, 12, DIM);
    // 賽跑
    const T = t0 < 0 ? 0 : t - t0; text(x, `聲音跑 1 公里　${T ? Math.min(T, 1000 / vAir()).toFixed(1) : '0.0'} 秒`, 190, 196, 13, INK, 'center', true); path(x, [[352, 208], [352, 316]], RED, 2);
    LANES.forEach(([k, n, c], i) => { const y = 226 + i * 36, u = clamp(T * V(k) / 1000, 0, 1), px = 62 + u * 290; rrect(x, 62, y - 11, 290, 22, 6, '#eef1f6'); rrect(x, 62, y - 11, Math.max(1, px - 62), 22, 6, c + '44'); text(x, n, 34, y, 14, INK, 'center', true); disc(x, px, y, 9, c); for (let j = 1; j < 4; j++) { x.strokeStyle = c; x.globalAlpha = u > 0 && u < 1 ? 1 - j * 0.25 : 0; x.lineWidth = 2; x.beginPath(); x.arc(px - j * 9, y, 8, -0.8, 0.8); x.stroke(); } x.globalAlpha = 1; if (u >= 1) text(x, `${(1000 / V(k)).toFixed(1)} 秒`, 300, y, 13, INK, 'center', true); });
    if (t0 >= 0 && T * vAir() >= 1000 && !S.raced) { S.raced = true; kit.check(S); }
  }
  function update() {
    if (S.air <= 5) S.vac = true; if (S.vac && S.air >= 90) S.back = true; $('#ja-tl').textContent = `${S.temp}℃`;
    $('#ja-info').innerHTML = `罩子裡的空氣剩 <b>${S.air}%</b>${S.air <= 5 ? '，接近真空：看得到鬧鐘，<b>聽不到鈴聲</b>' : ''}<br>空氣中的聲速＝331＋0.6×${S.temp}＝<b>${Math.round(vAir())} 公尺／秒</b>`; kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#ja-air').addEventListener('input', e => { S.air = +e.target.value; update(); }); $('#ja-t').addEventListener('input', e => { S.temp = +e.target.value; t0 = -1; update(); });
  $('#ja-go').addEventListener('click', () => { t0 = now; if (prefersReduced()) { t0 = -100; S.raced = true; } update(); });
  ask(host, '#ja-out', 'a', 'same', () => { S.ans = true; }, '再想想：演唱會的大鼓很大聲，會比小聲的三角鐵更早傳到你耳朵嗎？', update);
  update();
  return () => L.stop();
}

/* ========== 3-3 示波器：響度、音調、音色（按播放才會發出聲音） ========== */
const TIM = { fork: ['音叉', [1]], flute: ['長笛', [1, 0.42, 0.12]], violin: ['小提琴', [1, 0.62, 0.5, 0.36, 0.26, 0.2]] }, NOTE = [[262, 'Do'], [330, 'Mi'], [392, 'Sol'], [524, '高音 Do']], SECRET = { f: 392, a: 3, m: 'violin' };
const waveAt = (m, p) => TIM[m][1].reduce((s, h, k) => s + h * Math.sin(p * (k + 1)), 0), PEAK = {}; Object.keys(TIM).forEach(m => { let v = 0; for (let k = 0; k < 400; k++) v = Math.max(v, Math.abs(waveAt(m, k / 400 * TAU))); PEAK[m] = v; });
const SC_MISSIONS = [
  { t: '不改音高，讓聲音變大聲', ok: s => s.loud, say: '振幅變大，響度就變大。波的疏密沒有變，所以音調一樣。' },
  { t: '把音調調到高音 Do', ok: s => s.f === 524, say: '頻率從 262 Hz 變成 524 Hz。同樣的時間裡，波的數目變成 2 倍。' },
  { t: '同一個音高，換三種樂器，比較波形', ok: s => s.same.size >= 3, say: '頻率一樣，波形不一樣，這就是音色不同。' },
  { t: '打開神祕聲音，把你的波形調到和虛線一樣', ok: s => s.hit, say: '找到了！神祕聲音是小提琴拉的 Sol，響度 3。' },
  { t: '回答：對瓶口吹氣，哪一瓶的音調最高？', ok: s => s.ans, say: '吹氣時是空氣柱在振動。水越多，空氣柱越短，音調越高。' }
];
let actx = null;
function playTone(f, a, m) {      // 播放約 1 秒
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
    const h = TIM[m][1], im = new Float32Array([0, ...h]), o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime; o.setPeriodicWave(actx.createPeriodicWave(new Float32Array(im.length), im)); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03 * a, t + 0.03); g.gain.setValueAtTime(0.03 * a, t + 0.8); g.gain.linearRampToValueAtTime(0, t + 1.1); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 1.15); return true;
  } catch (e) { return false; }
}
function scopeDemo(host, done) {
  host.innerHTML = `
    <p>調整聲音，看示波器上的波形。按「播放」可以聽聽看，記得先把音量轉小。</p>${missionHtml(SC_MISSIONS)}
    <div class="demo-stage"><canvas id="sc-cv" aria-label="示波器上的波形，下面有三個裝了不同水量的瓶子"></canvas></div>
    <p class="demo-out" id="sc-info"></p><p class="demo-out" aria-live="polite" id="sc-out"></p>
    <div class="sliders"><label>響度<input type="range" id="sc-a" min="1" max="5" step="1" value="2" aria-label="響度"></label></div>
    ${chips('f', NOTE.map(([f, n]) => [f, n]), '選音高')}<div style="height:6px"></div>${chips('tim', Object.entries(TIM).map(([k, v]) => [k, v[0]]), '選樂器')}
    <div class="row-btns"><button class="btn primary" id="sc-play">🔊 播放</button><button class="btn" id="sc-sec">❓ 神祕聲音</button></div>
    <p style="margin:10px 0 4px"><b>對三個瓶口吹氣，哪一瓶的音調最高？</b></p>
    ${chips('a', [['low', '水最少'], ['mid', '水一半'], ['high', '水最多']], '選瓶子')}`;
  const W = 380, H = 322, x = pen(host.querySelector('#sc-cv'), W, H), $ = s => host.querySelector(s);
  const S = { f: 262, a: 2, m: 'fork', loud: false, same: new Set(['fork']), hit: false, sec: false, ans: false }, kit = missionKit(host, SC_MISSIONS, '#sc-out', done), CY = 104;
  const line = (q, col, w, dash) => { x.setLineDash(dash ? [7, 6] : []); x.strokeStyle = col; x.lineWidth = w; x.lineJoin = 'round'; x.beginPath(); for (let px = 0; px <= 340; px++) { const y = CY - waveAt(q.m, px / 340 * 0.01 * q.f * TAU) / PEAK[q.m] * q.a * 15; px ? x.lineTo(20 + px, y) : x.moveTo(20, y); } x.stroke(); x.setLineDash([]); };      // 橫軸 0.01 秒
  function draw() {
    clear(x, W, H); rrect(x, 10, 10, 360, 188, 12, '#4b3f8f'); rrect(x, 20, 20, 340, 168, 6, '#17143a'); x.strokeStyle = '#37336a'; x.lineWidth = 1; for (let k = 1; k < 10; k++) { x.beginPath(); x.moveTo(20 + k * 34, 20); x.lineTo(20 + k * 34, 188); x.stroke(); } for (let k = -5; k <= 5; k++) { x.beginPath(); x.moveTo(20, CY + k * 15); x.lineTo(360, CY + k * 15); x.stroke(); } path(x, [[20, CY], [360, CY]], '#7a75c4', 1.4);
    if (S.sec) line(SECRET, '#ffd43b', 2.4, true); line(S, '#7af0e0', 3); text(x, '橫軸：時間，全長 0.01 秒', 190, 210, 12, DIM);
    [['水最少', 0.2], ['水一半', 0.5], ['水最多', 0.8]].forEach(([n, u], k) => { const cx = 84 + k * 106, b = 298, h = 62; rrect(x, cx - 19, b - h * u, 38, h * u, 4, '#7cc4e8'); x.strokeStyle = '#5a7f99'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(cx - 8, b - h - 14); x.lineTo(cx - 8, b - h - 4); x.lineTo(cx - 20, b - h + 6); x.lineTo(cx - 20, b); x.lineTo(cx + 20, b); x.lineTo(cx + 20, b - h + 6); x.lineTo(cx + 8, b - h - 4); x.lineTo(cx + 8, b - h - 14); x.stroke(); text(x, n, cx, 311, 12.5, INK, 'center', true); if (S.ans) { arrow(x, cx + 30, b - h * u - 2, cx + 30, b - h - 10, '#b0305c', 2); } }); if (S.ans) text(x, '空氣柱', 350, 248, 12, '#b0305c', 'center', true);
  }
  function update(ch) {
    if (S.a >= 4 && ch === 'a') S.loud = true; if (ch === 'm') S.same.add(S.m); else if (ch === 'f' || ch === 'a') S.same = new Set([S.m]); if (S.sec && S.f === SECRET.f && S.a === SECRET.a && S.m === SECRET.m) S.hit = true;
    const nm = NOTE.find(n => n[0] === S.f)[1]; $('#sc-info').innerHTML = `${TIM[S.m][0]}　<b>${nm}</b>，頻率 <b>${S.f} Hz</b>，響度 <b>${S.a}</b>`;
    [['f', String(S.f)], ['tim', S.m]].forEach(([n, v]) => host.querySelectorAll(`[data-${n}]`).forEach(b => setOn(b, b.dataset[n] === v))); setOn($('#sc-sec'), S.sec); kit.check(S); draw();
  }
  $('#sc-a').addEventListener('input', e => { S.a = +e.target.value; update('a'); });
  host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f) { S.f = +b.dataset.f; update('f'); } else if (b.dataset.tim) { S.m = b.dataset.tim; update('m'); } else if (b.id === 'sc-sec') { S.sec = !S.sec; update(); } else if (b.id === 'sc-play' && !playTone(S.f, S.a, S.m)) $('#sc-out').textContent = '這台裝置不能播放聲音，看波形也可以完成任務。'; });
  ask(host, '#sc-out', 'a', 'high', () => { S.ans = true; }, '再想想：吹氣時是瓶子裡的空氣在振動。哪一瓶的空氣柱最短？', () => update());
  update();
  return () => {};
}

/* ========== 3-4 聲納與回聲：來回要除以 2；聽覺範圍；吸音 ========== */
const TGT = { sea: ['海底', 4, 1500, 3000, 'm'], fish: ['魚群', 0.6, 1500, 450, 'm'], hill: ['山壁', 3, 340, 510, 'm'] };
const EARS = [['人', 20, 20000], ['大象', 16, 12000], ['兔子', 360, 42000], ['蝙蝠', 2000, 110000]];
const SO_MISSIONS = [
  { t: '用聲納測海底的深度', ok: s => s.done.sea, say: '1500×4÷2＝3000 公尺。4 秒是來回的時間，所以要除以 2。' },
  { t: '測魚群離船多遠', ok: s => s.done.fish, say: '1500×0.6÷2＝450 公尺。' },
  { t: '改在空氣中，對山壁大喊，算出距離', ok: s => s.done.hill, say: '340×3÷2＝510 公尺。空氣中的聲速比水裡慢很多。' },
  { t: '調整頻率，找出人聽不到、兔子聽得到的聲音', ok: s => s.hz, say: '超過 20000 Hz 就是超聲波，人的耳朵聽不到。' },
  { t: '回答：音樂廳要減少回聲，牆面應該用什麼？', ok: s => s.ans, say: '柔軟、多孔的表面會吸收聲音，比較不容易反射。' }
];
function sonarDemo(host, done) {
  const fq = v => { const f = Math.pow(10, 1 + v / 100 * 4.05); return f >= 1000 ? Math.round(f / 100) * 100 : Math.round(f); };
  host.innerHTML = `
    <p>選一個目標，發射聲波，等回聲回來。看碼錶的時間，算出距離。</p>${missionHtml(SO_MISSIONS)}
    <div class="demo-stage"><canvas id="so-cv" aria-label="船向下發射聲波，或人對山壁大喊"></canvas></div>
    <p class="demo-out" id="so-info"></p><p class="demo-out" aria-live="polite" id="so-out"></p>
    ${chips('t', Object.entries(TGT).map(([k, v]) => [k, v[0]]), '選目標')}
    <form class="row-btns" id="so-f"><button type="button" class="btn primary" id="so-go">📡 發射聲波</button><label style="display:flex;gap:6px;align-items:center;flex:1 1 200px;white-space:nowrap">距離 <input class="search-in" id="so-in" inputmode="decimal" autocomplete="off" style="flex:1;min-width:70px;margin:0" aria-label="距離，單位公尺"> 公尺</label><button class="btn">送出</button></form>
    <p style="margin:12px 0 4px"><b>誰聽得到這個頻率？</b></p><canvas id="so-ear" style="width:100%;max-width:420px;display:block;margin:0 auto" aria-label="人、大象、兔子、蝙蝠的聽覺範圍"></canvas>
    <div class="sliders"><label>頻率 <b id="so-hl"></b><input type="range" id="so-h" min="0" max="100" step="1" value="40" aria-label="頻率"></label></div><p class="demo-out" id="so-hear"></p>
    <p style="margin:10px 0 4px"><b>音樂廳要減少回聲，牆面應該用什麼？</b></p>
    ${chips('a', [['tile', '光滑的磁磚'], ['cloth', '布幔和多孔木板'], ['steel', '堅硬的鋼板']], '選牆面')}`;
  const W = 380, H = 280, x = pen(host.querySelector('#so-cv'), W, H), y2 = pen(host.querySelector('#so-ear'), 380, 146), $ = s => host.querySelector(s);
  const S = { t: 'sea', done: {}, hz: false, ans: false }, kit = missionKit(host, SO_MISSIONS, '#so-out', done); let t0 = -1, now = 0, shown = 0, hv = 40;
  const DUR = 3;      // 動畫長度（秒），碼錶照真實時間顯示
  const arcs = (cx, cy, r, a0, a1, col, al) => { for (let k = 0; k < 3; k++) { const q = r - k * 8; if (q < 4) continue; x.globalAlpha = al * (1 - k * 0.28); x.strokeStyle = col; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, q, a0, a1); x.stroke(); } x.globalAlpha = 1; };
  function draw(t) {
    now = t; clear(x, W, H); const g = TGT[S.t], u = t0 < 0 ? 0 : clamp((t - t0) / DUR, 0, 1), go = u > 0 && u < 0.5, bk = u >= 0.5 && u < 1; shown = u * g[1]; const bob = prefersReduced() ? 0 : Math.sin(t * 1.6) * 2;
    if (S.t === 'hill') {
      x.fillStyle = '#d6ecfa'; x.fillRect(0, 0, W, 226); x.fillStyle = '#9ccf7c'; x.fillRect(0, 226, W, 54); spill(x, [[318, 226], [302, 180], [312, 120], [300, 70], [330, 26], [380, 12], [380, 226]], '#8d7f74'); spill(x, [[340, 226], [326, 150], [344, 60], [380, 30], [380, 226]], '#a89a8c');
      disc(x, 44, 158, 13, '#f4c58f'); rrect(x, 32, 172, 24, 36, 8, '#4d7cff'); path(x, [[38, 208], [38, 226]], '#33424e', 6); path(x, [[50, 208], [50, 226]], '#33424e', 6); path(x, [[54, 180], [62, 166]], '#f4c58f', 6); disc(x, 53, 162, 3.4, '#a33'); const d = 238; if (go) arcs(58, 160, u * 2 * d, -0.34, 0.34, '#e8772e', 1); if (bk) { const p = (u - 0.5) * 2; arcs(300, 160, p * d, Math.PI - 0.34, Math.PI + 0.34, '#7a3fb0', 0.8); }
    } else {
      x.fillStyle = '#e4f3fc'; x.fillRect(0, 0, W, 54); x.fillStyle = '#5aaee0'; x.fillRect(0, 54, W, 226); x.fillStyle = 'rgba(18,60,120,.35)'; x.fillRect(0, 150, W, 130); spill(x, [[0, 256], [60, 246], [130, 254], [210, 248], [290, 256], [380, 244], [380, 280], [0, 280]], '#c9a878'); const fy = 104, cx = 190, tgt = S.t === 'fish' ? fy : 246;
      spill(x, [[138, 42 + bob], [242, 42 + bob], [224, 66 + bob], [156, 66 + bob]], '#d6402f'); rrect(x, 164, 22 + bob, 44, 20, 3, '#fff', '#8d99a6', 1.4); path(x, [[196, 22 + bob], [196, 8 + bob]], '#33424e', 2.5);
      for (let k = 0; k < 5; k++) { const px = 166 + k * 16 + Math.sin(t + k) * 3, py = (S.t === 'fish' ? 112 : 150) + (k % 2) * 13; x.globalAlpha = S.t === 'fish' ? 1 : 0; x.fillStyle = '#ffb52e'; x.beginPath(); x.ellipse(px, py, 9, 5, 0, 0, TAU); x.fill(); spill(x, [[px - 8, py], [px - 15, py - 5], [px - 15, py + 5]], '#ffb52e'); x.globalAlpha = 1; }
      const d = tgt - 68; if (go) arcs(cx, 68, u * 2 * d, Math.PI / 2 - 0.5, Math.PI / 2 + 0.5, '#ffe066', 1); if (bk) arcs(cx, tgt, (u - 0.5) * 2 * d, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5, '#b8ffce', 0.95);
    }
    rrect(x, 10, 10, 112, 46, 9, '#25243f'); text(x, '來回的時間', 66, 23, 11.5, '#cfcdf0'); text(x, `${shown.toFixed(1)} 秒`, 66, 42, 19, u >= 1 ? '#7dff9b' : '#fff', 'center', true); if (go || bk) text(x, go ? '發射出去' : '反射回來', 190, 268, 14, INK, 'center', true);
  }
  function ears() {
    clear(y2, 380, 146); const X = f => 62 + (Math.log10(f) - 1) / 4.05 * 304, f = fq(hv); EARS.forEach(([n, a, b], k) => { const y = 16 + k * 27, on = f >= a && f <= b; text(y2, n, 32, y, 13, INK, 'center', true); rrect(y2, 62, y - 8, 304, 16, 5, '#e6e9f2'); rrect(y2, X(a), y - 8, X(b) - X(a), 16, 5, on ? '#3fae5a' : '#a9b0c6'); }); [10, 100, 1000, 10000, 100000].forEach(v => text(y2, v >= 10000 ? `${v / 10000} 萬` : v, X(v), 122, 11.5, DIM)); text(y2, '頻率（Hz）', 190, 138, 11.5, DIM); path(y2, [[X(f), 4], [X(f), 112]], RED, 2.4); $('#so-hl').textContent = `${f} Hz`; const who = EARS.filter(([, a, b]) => f >= a && f <= b).map(e => e[0]); $('#so-hear').innerHTML = (who.length ? `聽得到：<b>${who.join('、')}</b>` : '這四種都聽不到') + (f > 20000 ? '。這是<b>超聲波</b>。' : f < 20 ? '。頻率太低，人聽不到。' : '。'); S.hz = S.hz || (f > 20000 && f <= 42000);
  }
  function update() { const g = TGT[S.t]; $('#so-info').innerHTML = `目標：<b>${g[0]}</b>　${S.t === 'hill' ? '空氣' : '海水'}中的聲速 <b>${g[2]} 公尺／秒</b>`; host.querySelectorAll('[data-t]').forEach(b => setOn(b, b.dataset.t === S.t)); kit.check(S); L.kick(); }
  const L = loop(draw), say = s => { $('#so-out').textContent = s; };
  $('#so-go').addEventListener('click', () => { t0 = prefersReduced() ? -100 : now; say(''); L.kick(); });
  $('#so-f').addEventListener('submit', e => {
    e.preventDefault(); const raw = $('#so-in').value.trim().replace(/[０-９．]/g, c => c === '．' ? '.' : String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/,/g, '').replace(/\s*(m|公尺)$/, ''), g = TGT[S.t];
    if (t0 < 0 || shown < g[1] - 0.01) { say('✘ 先發射聲波，等回聲回來，看碼錶的時間。'); return; } if (!/^\d+(\.\d+)?$/.test(raw)) { say('✘ 請輸入數字，例如 750。'); return; }
    const v = +raw; if (Math.abs(v - g[3]) < 1) { S.done[S.t] = true; $('#so-in').value = ''; say(`✔ 答對了，${g[0]}距離 ${g[3]} 公尺。`); update(); } else say(Math.abs(v - g[3] * 2) < 1 ? '✘ 這是聲波來回的總距離。單程要再除以 2。' : `✘ 再算一次：距離＝聲速×時間÷2。聲速是 ${g[2]}，時間是 ${g[1]} 秒。`);
  });
  $('#so-h').addEventListener('input', e => { hv = +e.target.value; ears(); kit.check(S); });
  host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !b.dataset.t || !b.closest('.scen')) return; S.t = b.dataset.t; t0 = -1; $('#so-in').value = ''; update(); });
  ask(host, '#so-out', 'a', 'cloth', () => { S.ans = true; }, '再想想：堅硬光滑的表面，會讓聲音反射還是吸收？', update);
  ears(); update();
  return () => L.stop();
}

export const DEMOS = {
  rope: { title: '繩波機', fn: ropeDemo },
  jar: { title: '玻璃罩裡的鬧鐘', fn: jarDemo },
  scope: { title: '聲音示波器', fn: scopeDemo },
  sonar: { title: '聲納與回聲', fn: sonarDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
