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
const askRow = (q, list, label) => `<p style="margin:10px 0 4px"><b>${q}</b></p>${chips('a', list, label)}`;
const LASER = '#e0263f', D2R = Math.PI / 180;
function ray(x, pts, col, w = 3, t = 0, arrows = true) {      // 光線：實線＋沿途移動的亮點＋箭頭
  path(x, pts, col, w); if (arrows) for (let k = 1; k < pts.length; k++) { const [a, b] = [pts[k - 1], pts[k]], u = 0.55, px = lerp(a[0], b[0], u), py = lerp(a[1], b[1], u), an = Math.atan2(b[1] - a[1], b[0] - a[0]); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 24) spill(x, [[px + Math.cos(an) * 8, py + Math.sin(an) * 8], [px + Math.cos(an + 2.5) * 8, py + Math.sin(an + 2.5) * 8], [px + Math.cos(an - 2.5) * 8, py + Math.sin(an - 2.5) * 8]], col); }
  if (!prefersReduced()) { const [px, py] = along(pts, (t * 0.45) % 1); disc(x, px, py, w * 0.75 + 1.6, '#fff'); disc(x, px, py, w * 0.55 + 0.6, col); }
}
function dash(x, pts, col, w = 1.5) { x.setLineDash([6, 5]); path(x, pts, col, w); x.setLineDash([]); }
function ang(x, cx, cy, r, a0, a1, col, label) { x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, r, Math.min(a0, a1), Math.max(a0, a1)); x.stroke(); if (label) { const m = (a0 + a1) / 2; text(x, label, cx + Math.cos(m) * (r + 17), cy + Math.sin(m) * (r + 14), 13, col, 'center', true); } }

/* ========== 4-1 針孔成像：物距、像距、針孔大小 ========== */
const PH_MISSIONS = [
  { t: '把蠟燭移近針孔，讓像變得比蠟燭大', ok: s => s.moved && s.v > s.u, say: '物體靠近針孔，像就變大。' },
  { t: '調整距離，讓像剛好和蠟燭一樣大', ok: s => s.touched && s.v === s.u, say: '像距＝物距時，像和物體一樣大。' },
  { t: '讓像的長度變成蠟燭的 2 倍', ok: s => s.v === s.u * 2, say: '像長：物長＝像距：物距＝2：1。' },
  { t: '把針孔挖大，看看像怎麼變', ok: s => s.d >= 4, say: '針孔變大，像變亮，但是變模糊。' },
  { t: '回答：紙屏上的像和蠟燭比，方向怎麼樣？', ok: s => s.ans, say: '光走直線，穿過針孔後交叉，所以上下、左右都相反。' }
];
function candle(x, cx, cy, h, blur, a = 1) {      // 正面看的蠟燭，左邊有一面旗子；h 為負就是倒立（左右也相反）
  const s = Math.abs(h) / 40, n = blur ? 9 : 1; for (let k = 0; k < n; k++) { const an = k * TAU / 8, r = k ? blur : 0; x.save(); x.globalAlpha = a / (n > 1 ? 3.2 : 1); x.translate(cx + Math.cos(an) * r, cy + Math.sin(an) * r); x.scale(h < 0 ? -s : s, h < 0 ? -s : s); rrect(x, -6, -4, 12, 24, 2, '#f2c98d', '#b98a4a', 1); spill(x, [[-6, 4], [-22, 9], [-6, 14]], '#3f7fe0'); x.fillStyle = '#ff9a2e'; x.beginPath(); x.moveTo(0, -20); x.quadraticCurveTo(11, -7, 0, -4); x.quadraticCurveTo(-11, -7, 0, -20); x.fill(); x.fillStyle = '#fff0b0'; x.beginPath(); x.ellipse(0, -8, 2.6, 4, 0, 0, TAU); x.fill(); x.restore(); }
}
function pinholeDemo(host, done) {
  host.innerHTML = `
    <p>燭火的光穿過針孔，照在紙屏上。移動蠟燭和紙屏，看看像怎麼變。</p>${missionHtml(PH_MISSIONS)}
    <div class="demo-stage"><canvas id="ph-cv" aria-label="上面是側面圖：蠟燭、針孔、紙屏和兩條光線；下面是蠟燭和紙屏的正面圖"></canvas></div>
    <p class="demo-out" id="ph-info"></p><p class="demo-out" aria-live="polite" id="ph-out"></p>
    <div class="sliders"><label>蠟燭到針孔 <b id="ph-ul"></b><input type="range" id="ph-u" min="10" max="30" step="5" value="25" aria-label="蠟燭到針孔的距離"></label><label>紙屏到針孔 <b id="ph-vl"></b><input type="range" id="ph-v" min="5" max="30" step="5" value="10" aria-label="紙屏到針孔的距離"></label><label>針孔大小<input type="range" id="ph-d" min="1" max="5" step="1" value="1" aria-label="針孔大小"></label></div>
    ${askRow('紙屏上的像和蠟燭比，方向怎麼樣？', [['ud', '只有上下相反'], ['same', '完全相同'], ['both', '上下、左右都相反']], '選答案')}`;
  const W = 380, H = 330, x = pen(host.querySelector('#ph-cv'), W, H), $ = s => host.querySelector(s), S = { u: 25, v: 10, d: 1, moved: false, touched: false, ans: false }, kit = missionKit(host, PH_MISSIONS, '#ph-out', done), HX = 190, Y = 98, K = 5.4;
  function draw(t) {
    clear(x, W, H); const ux = HX - S.u * K, vx = HX + S.v * K, m = S.v / S.u, h = 34, bl = (S.d - 1) * 1.5; x.fillStyle = '#eef1fb'; x.fillRect(HX + 3, 14, vx - HX - 3, 168); path(x, [[14, 182], [366, 182]], '#c4c9da', 2);
    path(x, [[HX, 14], [HX, Y - 1 - S.d * 1.4]], INK, 6); path(x, [[HX, Y + 1 + S.d * 1.4], [HX, 182]], INK, 6); path(x, [[vx, 14], [vx, 182]], '#7a8296', 5);
    ray(x, [[ux, Y - h / 2], [HX, Y], [vx, Y + h * m / 2]], '#f08a1c', 2.4, t); ray(x, [[ux, Y + h / 2], [HX, Y], [vx, Y - h * m / 2]], '#3f7fe0', 2.4, t + 0.6); candle(x, ux, Y, h, 0); candle(x, vx, Y, -h * m, bl, 0.95); text(x, '針孔', HX, 194, 12.5, INK, 'center', true); text(x, '蠟燭', ux, 194, 12.5, INK, 'center', true); if (S.v >= 10) text(x, '紙屏', vx, 194, 12.5, INK, 'center', true);
    rrect(x, 26, 210, 150, 112, 10, '#fff', '#c4c9da', 1.5); rrect(x, 204, 210, 150, 112, 10, '#eef1fb', '#7a8296', 1.5); x.save(); x.beginPath(); x.rect(205, 211, 148, 110); x.clip(); candle(x, 279, 272, -24 * m, bl * 1.5, 1); x.restore(); candle(x, 101, 272, 24, 0); text(x, '蠟燭的正面', 101, 222, 12.5, DIM); text(x, '紙屏上的像', 279, 222, 12.5, DIM);
  }
  function update() { const L2 = 6 * S.v / S.u; $('#ph-ul').textContent = `${S.u} cm`; $('#ph-vl').textContent = `${S.v} cm`; $('#ph-info').innerHTML = `蠟燭長 6 cm，像長＝6×${S.v}÷${S.u}＝<b>${L2 % 1 ? L2.toFixed(1) : L2} cm</b>${S.d >= 3 ? '，像變亮但是<b>模糊</b>' : S.d === 1 ? '，像很清楚' : ''}`; kit.check(S); L.kick(); }
  const L = loop(draw);
  $('#ph-u').addEventListener('input', e => { S.moved = S.touched = true; S.u = +e.target.value; update(); }); $('#ph-v').addEventListener('input', e => { S.touched = true; S.v = +e.target.value; update(); }); $('#ph-d').addEventListener('input', e => { S.d = +e.target.value; update(); });
  ask(host, '#ph-out', 'a', 'both', () => { S.ans = true; }, '再看看下面兩張正面圖：藍色旗子跑到哪一邊了？', update);
  update(); return () => L.stop();
}

/* ========== 4-2 反射：平面鏡打靶、凹面鏡、凸面鏡、鏡中時鐘 ========== */
const MI_MISSIONS = [
  { t: '調整入射角，讓反射光打中星星', ok: s => s.star, say: '入射角 50°，反射角也是 50°。' },
  { t: '讓光沿原路反射回去', ok: s => s.zero, say: '入射角 0°，也就是垂直射向鏡面，光就原路返回。' },
  { t: '換成凹面鏡，看平行光往哪裡跑', ok: s => s.seen.concave, say: '凹面鏡讓平行光會聚在焦點 F。太陽爐就是這樣用的。' },
  { t: '換成凸面鏡，再看一次', ok: s => s.seen.convex, say: '凸面鏡讓平行光散開。反射光往後延伸，好像從鏡後的一點發出來。' },
  { t: '回答：鏡中時鐘看起來是 3 點 35 分，真正的時間是？', ok: s => s.ans, say: '11 時 60 分－3 時 35 分＝8 時 25 分。' }
];
function clockFace(x, cx, cy, r, h, m) { disc(x, cx, cy, r + 3, '#5b6cf0'); disc(x, cx, cy, r, '#fffdf4'); for (let k = 0; k < 12; k++) { const a = k * TAU / 12; path(x, [[cx + Math.sin(a) * r * 0.86, cy - Math.cos(a) * r * 0.86], [cx + Math.sin(a) * r * 0.72, cy - Math.cos(a) * r * 0.72]], INK, k % 3 ? 1.5 : 3); } const a = (h % 12 + m / 60) * TAU / 12, b = m / 60 * TAU; path(x, [[cx, cy], [cx + Math.sin(a) * r * 0.45, cy - Math.cos(a) * r * 0.45]], INK, 4.5); path(x, [[cx, cy], [cx + Math.sin(b) * r * 0.68, cy - Math.cos(b) * r * 0.68]], RED, 3); }
function mirrorDemo(host, done) {
  host.innerHTML = `
    <p>轉動雷射筆，看光怎麼彈回來。再換兩種彎彎的鏡子試試看。</p>${missionHtml(MI_MISSIONS)}
    <div class="demo-stage"><canvas id="mi-cv" aria-label="雷射光射向鏡子再反射"></canvas></div>
    <p class="demo-out" id="mi-info"></p><p class="demo-out" aria-live="polite" id="mi-out"></p>
    ${chips('mode', [['plane', '平面鏡'], ['concave', '凹面鏡'], ['convex', '凸面鏡']], '選鏡子')}
    <div class="sliders"><label>入射角 <b id="mi-al"></b><input type="range" id="mi-a" min="0" max="75" step="5" value="25" aria-label="入射角"></label></div>
    <canvas id="mi-ck" style="width:100%;max-width:300px;display:block;margin:10px auto 0" aria-label="鏡子裡的時鐘，指著三點三十五分"></canvas>
    ${askRow('鏡中時鐘看起來是 3 點 35 分，真正的時間是？', [['335', '3 點 35 分'], ['825', '8 點 25 分'], ['925', '9 點 25 分']], '選時間')}`;
  const W = 380, H = 262, x = pen(host.querySelector('#mi-cv'), W, H), c = pen(host.querySelector('#mi-ck'), 300, 118), $ = s => host.querySelector(s), S = { mode: 'plane', a: 25, star: false, zero: false, seen: {}, ans: false }, kit = missionKit(host, MI_MISSIONS, '#mi-out', done), O = [190, 214], R = 172;
  function draw(t) {
    clear(x, W, H);
    if (S.mode === 'plane') {
      const a = S.a * D2R, P = [O[0] - Math.sin(a) * R, O[1] - Math.cos(a) * R], Q = [O[0] + Math.sin(a) * R, O[1] - Math.cos(a) * R], st = [O[0] + Math.sin(50 * D2R) * R, O[1] - Math.cos(50 * D2R) * R]; rrect(x, 40, 215, 300, 12, 2, '#9fc4e8', '#5b86b8', 1.5); for (let k = 0; k < 20; k++) path(x, [[44 + k * 15, 239], [54 + k * 15, 228]], '#b6c2d4', 1.4);
      dash(x, [[O[0], 24], O], '#5a6b86', 2); text(x, '法線', O[0], 13, 13, '#4a5a74', 'center', true); x.font = `30px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(S.star && S.a === 50 ? '🌟' : '⭐', st[0], st[1]); ray(x, [P, O, Q], LASER, 3.2, t); x.save(); x.translate(P[0], P[1]); x.rotate(-a); rrect(x, -7, -24, 14, 30, 4, '#33305a'); x.restore();
      if (S.a >= 10) { ang(x, O[0], O[1], 46, -Math.PI / 2 - a, -Math.PI / 2, '#b0305c', `${S.a}°`); ang(x, O[0], O[1], 46, -Math.PI / 2, -Math.PI / 2 + a, '#1f66ad', `${S.a}°`); } text(x, '平面鏡', 190, 251, 13, DIM);
    } else {
      const cv = S.mode === 'concave', f = 88, vx = cv ? 60 : 118, sg = cv ? 1 : -1, px = y => vx + sg * y * y / (4 * f), cy = 128, pts = []; for (let y = -100; y <= 100; y += 4) pts.push([px(y), cy + y]); path(x, pts.map(([a, b]) => [a - 5, b]), '#5b86b8', 8); path(x, pts, '#bfe0fa', 3); const F = [vx + sg * f, cy]; dash(x, [[10, cy], [370, cy]], '#b6bfd0', 1.2);
      [-76, -38, 0, 38, 76].forEach((y, k) => { const p = [px(y), cy + y]; if (cv) { const dx = F[0] - p[0], dy = F[1] - p[1], q = y ? 1.7 : 1.9; ray(x, [[366, cy + y], p, [p[0] + dx * q, p[1] + dy * q]], CR[k], 2.4, t + k * 0.1); } else { const dx = p[0] - F[0], dy = p[1] - F[1], q = y ? 190 / dx : 1.6; dash(x, [F, p], '#c9a0b4', 1.3); ray(x, [[366, cy + y], p, [p[0] + dx * q, p[1] + dy * q]], CR[k], 2.4, t + k * 0.1); } });
      disc(x, F[0], F[1], 5.5, RED); text(x, cv ? '焦點 F' : 'F（虛）', F[0] + (cv ? 4 : -2), F[1] + 21, 13, RED, 'center', true); text(x, cv ? '平行光 → 會聚' : '平行光 → 發散', 280, 250, 14, INK, 'center', true);
    }
  }
  function ck() { clear(c, 300, 118); rrect(c, 88, 4, 124, 110, 12, '#d6e8f8', '#5b86b8', 4); clockFace(c, 150, 59, 44, 3, 35); path(c, [[98, 38], [118, 16]], '#fff', 4); text(c, '鏡子裡', 44, 59, 14, DIM, 'center', true); }
  function update() {
    if (S.mode === 'plane') { if (S.a === 50) S.star = true; if (S.a === 0) S.zero = true; } else S.seen[S.mode] = true; $('#mi-al').textContent = `${S.a}°`; $('#mi-a').disabled = S.mode !== 'plane';
    $('#mi-info').innerHTML = S.mode === 'plane' ? `入射角 <b>${S.a}°</b>，反射角 <b>${S.a}°</b>，反射光和鏡面夾 ${90 - S.a}°` : S.mode === 'concave' ? '用途：<b>太陽爐、手電筒、車前燈、化妝鏡</b>' : '用途：<b>路口轉角鏡、汽車外側後視鏡</b>，看得到的範圍比較大'; host.querySelectorAll('[data-mode]').forEach(b => setOn(b, b.dataset.mode === S.mode)); kit.check(S); L.kick();
  }
  const CR = ['#e0263f', '#f08a1c', '#2a9446', '#2f6fd0', '#7a3fb0'], L = loop(draw);
  $('#mi-a').addEventListener('input', e => { S.a = +e.target.value; update(); }); host.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { S.mode = b.dataset.mode; update(); }));
  ask(host, '#mi-out', 'a', '825', () => { S.ans = true; }, '再想想：鏡子裡的時間加上真正的時間，剛好是 12 小時。', update);
  ck(); update(); return () => L.stop();
}

/* ========== 4-3 折射：偏向或偏離法線、碗裡的硬幣、叉魚 ========== */
const V0 = { air: ['空氣', 30], water: ['水', 22.5], glass: ['玻璃', 20] }, RF = { aw: ['air', 'water'], ag: ['air', 'glass'], wa: ['water', 'air'] };
const RF_MISSIONS = [
  { t: '光從空氣進到水，入射角調到 40° 以上', ok: s => s.done.aw, say: '光變慢，偏向法線，折射角比入射角小。' },
  { t: '一樣的角度，把水換成玻璃', ok: s => s.done.ag, say: '光在玻璃裡更慢，折射角更小，偏折得更多。' },
  { t: '換成從水進到空氣，入射角 30° 以上', ok: s => s.done.wa, say: '光變快，偏離法線，折射角比入射角大。' },
  { t: '讓光垂直射入，看會不會偏折', ok: s => s.done.zero, say: '入射角 0°，方向不變，只有速率改變。' },
  { t: '往碗裡加水，直到看得到硬幣', ok: s => s.coin, say: '光離開水面時偏離法線，越過碗邊進到眼睛。硬幣沒有動。' },
  { t: '回答：叉魚要瞄準看到的魚的哪裡？', ok: s => s.ans, say: '看到的是比較淺的虛像，真正的魚在下面。' }
];
function refractDemo(host, done) {
  host.innerHTML = `
    <p>光進到不同的物質，速率會改變，方向也跟著改變。</p>${missionHtml(RF_MISSIONS)}
    <div class="demo-stage"><canvas id="rf-cv" aria-label="光線在兩種物質的界面偏折"></canvas></div>
    <p class="demo-out" id="rf-info"></p><p class="demo-out" aria-live="polite" id="rf-out"></p>
    ${chips('mode', [['aw', '空氣 → 水'], ['ag', '空氣 → 玻璃'], ['wa', '水 → 空氣']], '選光的路線')}
    <div class="sliders"><label>入射角 <b id="rf-al"></b><input type="range" id="rf-a" min="0" max="75" step="5" value="20" aria-label="入射角"></label></div>
    <canvas id="rf-cup" style="width:100%;max-width:420px;display:block;margin:12px auto 0" aria-label="碗底有一枚硬幣，眼睛在右上方"></canvas>
    <div class="sliders"><label>碗裡的水 <b id="rf-wl"></b><input type="range" id="rf-w" min="0" max="100" step="5" value="0" aria-label="碗裡的水量"></label></div>
    ${askRow('叉魚時，要瞄準「看到的魚」的哪裡？', [['up', '上方'], ['on', '正好對準'], ['down', '下方']], '選位置')}`;
  const W = 380, H = 256, x = pen(host.querySelector('#rf-cv'), W, H), c = pen(host.querySelector('#rf-cup'), 380, 190), $ = s => host.querySelector(s), S = { mode: 'aw', a: 20, w: 0, done: {}, coin: false, ans: false }, kit = missionKit(host, RF_MISSIONS, '#rf-out', done), O = [190, 128], FILL = { air: '#f7fbff', water: '#bfe3f7', glass: '#d5ddf0' };
  const rA = () => Math.asin(clamp(Math.sin(S.a * D2R) * V0[RF[S.mode][1]][1] / V0[RF[S.mode][0]][1], -1, 1));
  function draw(t) {
    const [m1, m2] = RF[S.mode], a = S.a * D2R, b = rA(), L1 = 118, P = [O[0] - Math.sin(a) * L1, O[1] - Math.cos(a) * L1], Q = [O[0] + Math.sin(b) * L1, O[1] + Math.cos(b) * L1]; clear(x, W, H); x.fillStyle = FILL[m1]; x.fillRect(0, 0, W, 128); x.fillStyle = FILL[m2]; x.fillRect(0, 128, W, 128); path(x, [[0, 128], [380, 128]], '#5b86b8', 2.5);
    dash(x, [[190, 8], [190, 248]], '#5a6b86', 1.8); text(x, '法線', 212, 15, 12.5, '#4a5a74', 'center', true); if (S.a) dash(x, [O, [O[0] + Math.sin(a) * L1, O[1] + Math.cos(a) * L1]], '#a9b3c6', 1.5); [[m1, 22], [m2, 240]].forEach(([m, y]) => { text(x, V0[m][0], 10, y, 15, INK, 'left', true); text(x, `光速約每秒 ${V0[m][1]} 萬公里`, m === 'glass' ? 46 : 46, y, 11.5, DIM, 'left'); });
    if (S.a) { x.globalAlpha = 0.35; path(x, [O, [O[0] + Math.sin(a) * 90, O[1] - Math.cos(a) * 90]], LASER, 2); x.globalAlpha = 1; } ray(x, [P, O, Q], LASER, 3.4, t); if (S.a >= 10) { ang(x, O[0], O[1], 42, -Math.PI / 2 - a, -Math.PI / 2, '#b0305c', `${S.a}°`); ang(x, O[0], O[1], 42, Math.PI / 2 - b, Math.PI / 2, '#1f66ad', `${Math.round(b / D2R)}°`); }
  }
  // 碗和硬幣：真的用折射算路線
  const CO = [142, 158], EYE2 = [352, 26], RIM = [250, 74], BOT = 162; let coinSeen = false;
  function cup() {
    clear(c, 380, 190); const sy = lerp(BOT, RIM[1] + 6, S.w / 100); let lo = CO[0], hi = 340, sx = CO[0]; for (let k = 0; k < 40; k++) { sx = (lo + hi) / 2; const s1 = (sx - CO[0]) / Math.hypot(sx - CO[0], sy - CO[1]), s2 = (EYE2[0] - sx) / Math.hypot(EYE2[0] - sx, EYE2[1] - sy); if (s1 * 1.333 < s2) lo = sx; else hi = sx; } const has = S.w > 4, p = has ? [sx, sy] : CO, yR = lerp(p[1], EYE2[1], (RIM[0] - p[0]) / (EYE2[0] - p[0])), vis = yR < RIM[1] - 1 && (!has || sx < RIM[0] - 3); coinSeen = vis;
    if (has) { c.fillStyle = '#bfe3f7'; const k = (BOT - sy) / (BOT - RIM[1]) * 14; spill(c, [[112 - k, sy], [236 + k, sy], [236, BOT], [112, BOT]], '#bfe3f7'); path(c, [[112 - k, sy], [236 + k, sy]], '#5b9fd0', 2); } path(c, [[98, RIM[1]], [112, BOT + 3], [236, BOT + 3], RIM], '#8a5cc9', 7); path(c, [[20, 170], [360, 170]], '#c4c9da', 3);
    c.fillStyle = '#e2a92f'; c.beginPath(); c.ellipse(CO[0], CO[1], 15, 4, 0, 0, TAU); c.fill(); c.strokeStyle = '#9a6a10'; c.lineWidth = 1.4; c.stroke(); c.font = `32px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('👁️', EYE2[0], EYE2[1]);
    if (vis) { ray(c, has ? [CO, p, [EYE2[0] - 16, EYE2[1] + 8]] : [CO, EYE2], LASER, 2.6, 0); const dx = EYE2[0] - p[0], dy = EYE2[1] - p[1], u = (CO[0] - 4 - p[0]) / dx, g = [p[0] + dx * u, p[1] + dy * u]; dash(c, [p, g], '#c98a98', 1.6); c.globalAlpha = 0.5; c.fillStyle = '#e2a92f'; c.beginPath(); c.ellipse(g[0], g[1], 15, 4, 0, 0, TAU); c.fill(); c.globalAlpha = 1; text(c, '看到的位置', 58, clamp(g[1], 100, 150), 12.5, '#b0305c', 'center', true); }
    else { const u = (RIM[0] - CO[0]) / (EYE2[0] - CO[0]); path(c, [CO, [RIM[0] - 4, lerp(CO[1], EYE2[1], u) + 2]], '#d99aa5', 2.4); text(c, '✘ 被碗邊擋住', 300, 100, 13, RED, 'center', true); } text(c, '硬幣', CO[0], 181, 12.5, INK, 'center', true);
  }
  function update() {
    if (S.mode === 'wa' && S.a > 45) { S.a = 45; } const sl = $('#rf-a'); sl.max = S.mode === 'wa' ? 45 : 75; sl.value = S.a; if (S.a === 0) S.done.zero = true; if (S.mode === 'aw' && S.a >= 40) S.done.aw = true; if (S.mode === 'ag' && S.a >= 40) S.done.ag = true; if (S.mode === 'wa' && S.a >= 30) S.done.wa = true;
    const b = Math.round(rA() / D2R); $('#rf-al').textContent = `${S.a}°`; $('#rf-info').innerHTML = S.a ? `入射角 <b>${S.a}°</b>，折射角約 <b>${b}°</b>：${b < S.a ? '偏<b>向</b>法線' : '偏<b>離</b>法線'}` : '入射角 <b>0°</b>：垂直射入，<b>不偏折</b>'; $('#rf-wl').textContent = `${S.w}%`; host.querySelectorAll('[data-mode]').forEach(q => setOn(q, q.dataset.mode === S.mode)); cup(); if (coinSeen) S.coin = true; kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#rf-a').addEventListener('input', e => { S.a = +e.target.value; update(); }); $('#rf-w').addEventListener('input', e => { S.w = +e.target.value; update(); }); host.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { S.mode = b.dataset.mode; update(); }));
  ask(host, '#rf-out', 'a', 'down', () => { S.ans = true; }, '再看看上面的碗：看到的硬幣，比真正的硬幣高還是低？', update);
  update(); return () => L.stop();
}

/* ========== 4-4 透鏡成像：移動物體，看像的位置和性質 ========== */
const LF = 10;
const LE_MISSIONS = [
  { t: '讓凸透鏡成「倒立縮小」的實像', ok: s => s.got.small, say: '物體在 2 倍焦距外。照相機和眼睛就是這種情形。' },
  { t: '讓像和物體一樣大', ok: s => s.got.same, say: '物體剛好在 2 倍焦距（20 公分）上，像也在 2 倍焦距上。' },
  { t: '讓凸透鏡成「倒立放大」的實像', ok: s => s.got.big, say: '物體在 1 到 2 倍焦距之間。投影機就是這種情形。' },
  { t: '把凸透鏡當放大鏡，看到「正立放大」的虛像', ok: s => s.got.mag, say: '物體在焦點以內。虛像不能投在紙屏上，要用眼睛從另一側看。' },
  { t: '換成凹透鏡，移動物體看看', ok: s => s.got.cave, say: '凹透鏡不管物體在哪裡，都是正立縮小的虛像。' },
  { t: '回答：近視的人要戴哪一種鏡片？', ok: s => s.ans, say: '近視時像落在視網膜前方。凹透鏡先讓光散開一點，像就能往後移。' }
];
function lensDemo(host, done) {
  host.innerHTML = `
    <p>焦距是 10 公分。移動蠟燭，看像跑到哪裡、變成什麼樣子。</p>${missionHtml(LE_MISSIONS)}
    <div class="demo-stage"><canvas id="le-cv" aria-label="透鏡成像的光路圖"></canvas></div>
    <p class="demo-out" id="le-info"></p><p class="demo-out" aria-live="polite" id="le-out"></p>
    ${chips('mode', [['vex', '凸透鏡'], ['cave', '凹透鏡']], '選透鏡')}
    <div class="sliders"><label>蠟燭到透鏡 <b id="le-ul"></b><input type="range" id="le-u" min="4" max="32" step="1" value="13" aria-label="蠟燭到透鏡的距離"></label></div>
    ${askRow('近視的人要戴哪一種鏡片？', [['vex', '凸透鏡'], ['flat', '平面玻璃'], ['cave', '凹透鏡']], '選鏡片')}`;
  const W = 380, H = 276, x = pen(host.querySelector('#le-cv'), W, H), $ = s => host.querySelector(s), S = { mode: 'vex', u: 13, got: {}, ans: false, moved: false }, kit = missionKit(host, LE_MISSIONS, '#le-out', done), CX = 152, CY = 132, K = 4.5, HO = 34;
  const im = () => { const f = S.mode === 'vex' ? LF : -LF; if (S.u === f) return null; const v = S.u * f / (S.u - f); return { v, m: -v / S.u }; };
  function obj(px, h, a) { x.save(); x.globalAlpha = a; const s = Math.sign(h), H2 = Math.abs(h); x.translate(px, CY); x.scale(H2 / 34, s * H2 / 34); rrect(x, -5, -18, 10, 18, 1, '#f2c98d', '#b98a4a', 1); x.fillStyle = '#ff8a1e'; x.beginPath(); x.moveTo(0, -35); x.quadraticCurveTo(9, -22, 0, -18); x.quadraticCurveTo(-9, -22, 0, -35); x.fill(); x.restore(); }
  function draw(t) {
    clear(x, W, H); const vex = S.mode === 'vex', I = im(), ox = CX - S.u * K, A = [ox, CY - HO]; path(x, [[6, CY], [374, CY]], '#b6bfd0', 1.4);
    x.fillStyle = 'rgba(120,190,245,.38)'; x.strokeStyle = '#5b86b8'; x.lineWidth = 2; x.beginPath(); if (vex) { x.moveTo(CX, 22); x.quadraticCurveTo(CX + 26, CY, CX, 242); x.quadraticCurveTo(CX - 26, CY, CX, 22); } else { x.moveTo(CX - 13, 22); x.lineTo(CX + 13, 22); x.quadraticCurveTo(CX - 5, CY, CX + 13, 242); x.lineTo(CX - 13, 242); x.quadraticCurveTo(CX + 5, CY, CX - 13, 22); } x.closePath(); x.fill(); x.stroke();
    [[-1, 'F'], [1, 'F'], [-2, '2F'], [2, '2F']].forEach(([k, n]) => { const p = CX + k * LF * K; disc(x, p, CY, 4, n === 'F' ? RED : '#7a3fb0'); text(x, n, p, CY + 17, 12.5, n === 'F' ? RED : '#7a3fb0', 'center', true); });
    x.save(); x.beginPath(); x.rect(0, 0, W, 254); x.clip(); const B = [CX, CY - HO], end = 384, thr = (p, q, X) => [X, lerp(p[1], q[1], (X - p[0]) / (q[0] - p[0]))];
    if (vex) { ray(x, [A, B, thr(B, [CX + LF * K, CY], end)], '#f08a1c', 2.2, t); ray(x, [A, thr(A, [CX, CY], end)], '#2f6fd0', 2.2, t + 0.5); } else { const F1 = [CX - LF * K, CY]; ray(x, [A, B, thr(F1, B, end)], '#f08a1c', 2.2, t); dash(x, [F1, B], '#e6b98a', 1.5); ray(x, [A, thr(A, [CX, CY], end)], '#2f6fd0', 2.2, t + 0.5); }
    if (I) { const ix = CX + I.v * K, tip = [ix, CY - HO * I.m]; if (I.v < 0 && vex) { dash(x, [B, tip], '#e6b98a', 1.5); dash(x, [A, tip], '#9ab8e6', 1.5); } obj(ix, HO * I.m, I.v > 0 ? 0.95 : 0.5); if (I.v > 0 && ix < 372) { x.globalAlpha = 0.5; path(x, [[ix + 1, 30], [ix + 1, 236]], '#7a8296', 3); x.globalAlpha = 1; } } obj(ox, HO, 1); x.restore();
    text(x, '蠟燭', ox, CY + 36, 12.5, INK, 'center', true); if (I) { const ix = CX + I.v * K; if (ix > 372) text(x, '像在畫面外 →', 324, 264, 12.5, '#b0305c', 'center', true); else if (I.v > 0) text(x, '紙屏上的像', clamp(ix, 60, 340), 264, 12.5, '#b0305c', 'center', true); else text(x, '虛像', clamp(ix, 22, 360), 264, 12.5, '#b0305c', 'center', true); } else text(x, '光線平行射出，不成像', 280, 264, 12.5, '#b0305c', 'center', true);
  }
  function update() {
    const I = im(), vex = S.mode === 'vex'; if (vex && S.moved) { if (S.u > 20) S.got.small = true; else if (S.u === 20) S.got.same = true; else if (S.u > 10) S.got.big = true; else if (S.u < 10) S.got.mag = true; } if (!vex && S.moved && S.caveMoved) S.got.cave = true; $('#le-ul').textContent = `${S.u} cm`; const sz = I ? Math.abs(Math.abs(I.m) - 1) < 0.01 ? '大小相等' : Math.abs(I.m) > 1 ? '放大' : '縮小' : '';
    $('#le-info').innerHTML = I ? `像距 <b>${Math.abs(I.v) % 1 ? Math.abs(I.v).toFixed(1) : Math.abs(I.v)} cm</b>，和蠟燭在透鏡的${I.v > 0 ? '不同側' : '同一側'}<br><b>${I.m < 0 ? '倒立' : '正立'}、${sz}、${I.v > 0 ? '實像' : '虛像'}</b>` : '蠟燭在焦點上：<b>不成像</b>'; host.querySelectorAll('.scen [data-mode]').forEach(b => setOn(b, b.dataset.mode === S.mode)); kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#le-u').addEventListener('input', e => { S.u = +e.target.value; S.moved = true; if (S.mode === 'cave') S.caveMoved = true; update(); }); host.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { S.mode = b.dataset.mode; update(); }));
  ask(host, '#le-out', 'a', 'cave', () => { S.ans = true; }, '再想想：近視時像落在視網膜前方，要先讓光散開一點。哪一種透鏡會發散光？', update);
  update(); return () => L.stop();
}

/* ========== 4-5 色光混合、在不同色光下看物體 ========== */
const MIX = { '000': ['沒有光', '#17143a'], '100': ['紅色', '#ff3b3b'], '010': ['綠色', '#2fd35a'], '001': ['藍色', '#3f6cff'], '110': ['黃色', '#ffe23b'], '101': ['洋紅色', '#ff4fe0'], '011': ['青色', '#3fe6f0'], '111': ['白色', '#ffffff'] };
const THINGS = [['白紙', [1, 1, 1]], ['紅花', [1, 0, 0]], ['綠葉', [0, 1, 0]], ['藍球', [0, 0, 1]], ['黑貓', [0, 0, 0]]];
const CO_MISSIONS = [
  { t: '用兩盞燈調出黃色光', ok: s => s.key === '110', say: '紅光＋綠光＝黃色光。' },
  { t: '調出白光', ok: s => s.key === '111', say: '紅、綠、藍三種光一起，就是白光。' },
  { t: '讓紅花看起來是黑色', ok: s => s.on.R === 0 && s.key !== '000', say: '沒有紅光，紅花就沒有光可以反射，看起來是黑的。' },
  { t: '讓白紙和綠葉看起來一樣顏色', ok: s => s.key === '010', say: '只有綠光時，白紙和綠葉都反射綠光，看起來都是綠色。' },
  { t: '回答：紅色和綠色玻璃紙疊在一起，看日光燈會怎樣？', ok: s => s.ans, say: '紅玻璃紙只讓紅光通過，紅光又被綠玻璃紙吸收，所以幾乎一片黑。' }
];
function colorDemo(host, done) {
  host.innerHTML = `
    <p>開關三盞燈，混合色光，再看看下面的東西變成什麼顏色。</p>${missionHtml(CO_MISSIONS)}
    <div class="demo-stage"><canvas id="co-cv" aria-label="三盞色光燈重疊，下面有白紙、紅花、綠葉、藍球、黑貓"></canvas></div>
    <p class="demo-out" id="co-info"></p><p class="demo-out" aria-live="polite" id="co-out"></p>
    <div class="scen" role="group" aria-label="開關燈"><button class="chip" data-lamp="R">🔴 紅燈</button><button class="chip" data-lamp="G">🟢 綠燈</button><button class="chip" data-lamp="B">🔵 藍燈</button></div>
    ${askRow('紅色和綠色玻璃紙疊在一起，看日光燈會怎樣？', [['yellow', '變成黃色'], ['white', '變成白色'], ['black', '幾乎一片黑']], '選答案')}`;
  const W = 380, H = 336, x = pen(host.querySelector('#co-cv'), W, H), S = { on: { R: 1, G: 0, B: 0 }, key: '100', ans: false }, kit = missionKit(host, CO_MISSIONS, '#co-out', done), $ = s => host.querySelector(s), keyOf = a => a.map(v => v ? 1 : 0).join('');
  const seen = r => { const k = keyOf([S.on.R * r[0], S.on.G * r[1], S.on.B * r[2]]); return k === '000' ? ['黑色', '#0b0a16'] : MIX[k]; };
  function thing(k, cx, cy, col) {
    x.fillStyle = col; x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.4; const go = () => { x.fill(); x.stroke(); };
    if (k === 0) { x.beginPath(); x.rect(cx - 20, cy - 25, 40, 50); go(); } else if (k === 1) { for (let j = 0; j < 6; j++) { const a = j * TAU / 6; x.beginPath(); x.arc(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 12, 0, TAU); go(); } x.beginPath(); x.arc(cx, cy, 9, 0, TAU); go(); } else if (k === 2) { x.beginPath(); x.moveTo(cx, cy - 27); x.quadraticCurveTo(cx + 30, cy, cx, cy + 27); x.quadraticCurveTo(cx - 30, cy, cx, cy - 27); go(); path(x, [[cx, cy - 20], [cx, cy + 27]], 'rgba(255,255,255,.35)', 1.4); } else if (k === 3) { x.beginPath(); x.arc(cx, cy, 24, 0, TAU); go(); } else { x.beginPath(); x.moveTo(cx - 20, cy - 26); x.lineTo(cx - 8, cy - 15); x.lineTo(cx + 8, cy - 15); x.lineTo(cx + 20, cy - 26); x.quadraticCurveTo(cx + 27, cy + 22, cx, cy + 22); x.quadraticCurveTo(cx - 27, cy + 22, cx - 20, cy - 26); go(); }
  }
  function draw() {
    x.globalCompositeOperation = 'source-over'; x.fillStyle = '#17143a'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; [['R', '#ff0000', 190, 72], ['G', '#00ff00', 152, 128], ['B', '#0000ff', 228, 128]].forEach(([k, c, a, b]) => { if (S.on[k]) disc(x, a, b, 62, c); }); x.globalCompositeOperation = 'source-over';
    [['R', 190, 72, '紅'], ['G', 152, 128, '綠'], ['B', 228, 128, '藍']].forEach(([k, a, b, n]) => { if (!S.on[k]) { x.strokeStyle = '#5a5590'; x.lineWidth = 1.5; x.setLineDash([5, 5]); x.beginPath(); x.arc(a, b, 62, 0, TAU); x.stroke(); x.setLineDash([]); } text(x, n, a + (k === 'G' ? -84 : k === 'B' ? 84 : 84), b, 15, '#fff', 'center', true); });
    const L2 = S.key === '000' ? '#17143a' : MIX[S.key][1]; x.globalAlpha = 0.2; x.fillStyle = L2; x.fillRect(0, 206, W, 130); x.globalAlpha = 1; path(x, [[0, 206], [380, 206]], '#5a5590', 1.5); THINGS.forEach(([n, r], k) => { const cx = 40 + k * 75, [nm, col] = seen(r); thing(k, cx, 250, col); text(x, n, cx, 294, 13, '#fff', 'center', true); text(x, nm, cx, 315, 13, '#ffe9a8', 'center', true); });
  }
  function update() { S.key = keyOf([S.on.R, S.on.G, S.on.B]); $('#co-info').innerHTML = `三個圓都重疊的地方：<b>${MIX[S.key][0]}</b>${S.key === '000' ? '，什麼都看不見' : ''}`; host.querySelectorAll('[data-lamp]').forEach(b => setOn(b, !!S.on[b.dataset.lamp])); kit.check(S); draw(); }
  host.querySelectorAll('[data-lamp]').forEach(b => b.addEventListener('click', () => { S.on[b.dataset.lamp] = S.on[b.dataset.lamp] ? 0 : 1; update(); }));
  ask(host, '#co-out', 'a', 'black', () => { S.ans = true; }, '再想想：通過紅玻璃紙以後只剩下紅光。綠玻璃紙會讓紅光通過嗎？', update);
  update(); return () => {};
}

export const DEMOS = {
  pinhole: { title: '針孔成像箱', fn: pinholeDemo },
  mirror: { title: '鏡子實驗台', fn: mirrorDemo },
  refract: { title: '折射水槽', fn: refractDemo },
  lens: { title: '透鏡成像台', fn: lensDemo },
  color: { title: '色光調色盤', fn: colorDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
