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
// 座標圖的框：回傳把（t, v）換成畫面座標的函式。yMid＝縱軸 0 的位置
function axes(x, o) {
  const X = t => o.x + t / o.tMax * o.w, Y = v => o.y0 - v / o.vMax * o.h;
  x.lineWidth = 1; x.strokeStyle = '#d5dde6';
  for (let t = o.tStep; t <= o.tMax; t += o.tStep) { x.beginPath(); x.moveTo(X(t), Y(o.vMax)); x.lineTo(X(t), Y(o.vMin)); x.stroke(); }
  for (let v = o.vMin; v <= o.vMax; v += o.vStep) { x.beginPath(); x.moveTo(o.x, Y(v)); x.lineTo(X(o.tMax), Y(v)); x.stroke(); if (v) text(x, f1(v), o.x - 5, Y(v), 11, DIM, 'right'); }
  arrow(x, o.x, Y(o.vMin), o.x, Y(o.vMax) - 12, LINE, 1.6); arrow(x, o.x, o.y0, X(o.tMax) + 14, o.y0, LINE, 1.6);
  text(x, '0', o.x - 5, o.y0, 11, DIM, 'right'); text(x, o.label, o.x + 6, Y(o.vMax) - 11, 12, INK, 'left', true); text(x, 't(s)', X(o.tMax) + 14, o.y0 + 12, 11, INK, 'right');
  return [X, Y];
}
function flagMark(x, px, py, col) { x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py); x.lineTo(px, py - 26); x.stroke(); x.fillStyle = col; x.beginPath(); x.moveTo(px, py - 26); x.lineTo(px + 14, py - 20); x.lineTo(px, py - 14); x.closePath(); x.fill(); }

/* ========== 1-1 園遊會走走看：位置、路徑長、位移、換原點 ========== */
const STALLS = [[-5, '射飛鏢', '🎯'], [-3, '章魚燒', '🐙'], [0, '彈珠汽水', '🥤'], [2, '大力士', '🔨'], [5, '服務臺', '🎪']];
const TR_MISSIONS = [
  { t: '從彈珠汽水走到右邊的服務臺，中間不折返', ok: s => s.legs.length > 0 && s.start === 0 && s.at === 5 && s.len === 5, say: '沿直線、不折返，路徑長 5 m，位移 ＋5 m，兩者大小相等。' },
  { t: '折返走走看，讓路徑長大於位移大小', ok: s => s.at !== s.start && s.len > Math.abs(s.at - s.start), say: '只要折返，路徑長就會比位移大小長。' },
  { t: '回到出發的攤位，讓位移變成 0', ok: s => s.len > 0 && s.at === s.start, say: '起點和終點一樣，位移是 0，但是走過的路徑長還在。' },
  { t: '停在出發點的左邊，讓位移變成負的', ok: s => s.at < s.start, say: '向右為正，位移是負的，代表終點在起點的左邊。' },
  { t: '換一個攤位當原點，看座標怎麼變', ok: s => s.org !== 0, say: '座標全部跟著改變，但是路徑長和位移都沒有變。' }
];
function treasureDemo(host, done) {
  host.innerHTML = `
    <p>園遊會的攤位排成一直線，向右為正。點攤位走過去，看路徑長和位移有什麼不同。</p>${missionHtml(TR_MISSIONS)}
    <div class="demo-stage"><canvas id="tr-cv" aria-label="園遊會攤位的數線、走過的路線和位移箭頭"></canvas></div>
    <p class="demo-out" id="tr-info"></p><p class="demo-out" aria-live="polite" id="tr-out"></p>
    <div class="scen" role="group" aria-label="走到哪個攤位"><b style="align-self:center">走到</b>${STALLS.map(s => `<button class="chip" data-go="${s[0]}">${s[2]} ${s[1]}</button>`).join('')}</div>
    <div class="scen" role="group" aria-label="哪個攤位當原點" style="margin-top:6px"><b style="align-self:center">原點</b>${STALLS.map(s => `<button class="chip" data-org="${s[0]}">${s[1]}</button>`).join('')}</div>
    <div class="row-btns"><button class="btn" id="tr-new">從現在的位置重新出發</button></div>`;
  const W = 380, H = 250, x = pen(host.querySelector('#tr-cv'), W, H), $ = s => host.querySelector(s);
  const S = { start: 0, at: 0, len: 0, legs: [], org: 0 }; let show = 0;
  const kit = missionKit(host, TR_MISSIONS, '#tr-out', done), X = p => 190 + p * 33, G = 112;
  function draw() {
    show = prefersReduced() || Math.abs(S.at - show) < 0.05 ? S.at : show + Math.sign(S.at - show) * 0.09;
    x.fillStyle = '#dff1fb'; x.fillRect(0, 0, W, G); x.fillStyle = '#cfeec4'; x.fillRect(0, G, W, H - G);
    for (let k = 0; k < 13; k++) { x.fillStyle = ['#ff6b8b', '#ffd43b', '#4dabf7', '#69db7c'][k % 4]; x.beginPath(); x.moveTo(k * 31, 4); x.lineTo(k * 31 + 22, 4); x.lineTo(k * 31 + 11, 18); x.closePath(); x.fill(); }
    // 攤位
    STALLS.forEach(([p, n, ic], k) => { const px = X(p), col = ['#e64980', '#f08c00', '#1c7ed6', '#7048e8', '#2b8a3e'][k]; x.fillStyle = '#fffdf6'; x.fillRect(px - 17, 64, 34, 34); x.fillStyle = col; x.fillRect(px - 21, 52, 42, 13); x.fillStyle = 'rgba(255,255,255,.75)'; for (let j = 0; j < 3; j++) x.fillRect(px - 14 + j * 14, 52, 7, 13); text(x, ic, px, 82, 18); text(x, n, px, 40, 12, INK, 'center', true); });
    // 數線
    arrow(x, 8, G, 376, G, LINE, 2.4); for (let p = -5; p <= 5; p++) { x.strokeStyle = LINE; x.lineWidth = 2; x.beginPath(); x.moveTo(X(p), G - 5); x.lineTo(X(p), G + 5); x.stroke(); const v = p - S.org; text(x, v === 0 ? '0' : sg(v), X(p), G + 17, 12, v === 0 ? RED : INK, 'center', v === 0 || STALLS.some(s => s[0] === p)); }
    text(x, 'm', 370, G + 17, 12, INK);
    // 走過的路線：每折返一次往下一層
    let y = 146, prev = S.start; const n = S.legs.length, gap = Math.min(13, 52 / Math.max(1, n));
    S.legs.forEach((q, k) => { const last = k === n - 1, end = last ? show : q; x.strokeStyle = '#d6336c'; x.lineWidth = 2; if (k) { x.beginPath(); x.moveTo(X(prev), y - gap); x.lineTo(X(prev), y); x.stroke(); } if (Math.abs(end - prev) > 0.15) arrow(x, X(prev), y, X(end), y, '#d6336c', 2.6); prev = q; y += gap; });
    text(x, '路徑', 8, 146, 12, '#a61e4d', 'left', true);
    // 位移
    const dy = 222; x.setLineDash([3, 4]); x.strokeStyle = '#8a97a3'; x.lineWidth = 1; [S.start, show].forEach(p => { x.beginPath(); x.moveTo(X(p), 134); x.lineTo(X(p), dy + 6); x.stroke(); }); x.setLineDash([]);
    if (Math.abs(show - S.start) > 0.15) arrow(x, X(S.start), dy, X(show), dy, '#1864ab', 5); else disc(x, X(S.start), dy, 5, '#1864ab');
    text(x, '位移', 8, dy, 12, '#1864ab', 'left', true); text(x, '出發', X(S.start), 240, 12, INK);
    disc(x, X(show), G - 11, 8, '#ffb703'); disc(x, X(show) - 3, G - 13, 1.2, INK); disc(x, X(show) + 3, G - 13, 1.2, INK);
  }
  function update() {
    const d = S.at - S.start, me = S.at - S.org, st = S.start - S.org;
    $('#tr-info').innerHTML = `現在位置 <b>${me ? sg(me) : 0} m</b>｜路徑長 <b>${S.len} m</b>｜位移＝${me ? sg(me) : 0} － (${st ? sg(st) : 0})＝<b>${d ? sg(d) : 0} m</b>`;
    host.querySelectorAll('[data-go]').forEach(b => setOn(b, +b.dataset.go === S.at)); host.querySelectorAll('[data-org]').forEach(b => setOn(b, +b.dataset.org === S.org));
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) { const p = +b.dataset.go; if (p === S.at) return; const from = S.legs.length > 1 ? S.legs[S.legs.length - 2] : S.start, dirOld = Math.sign(S.at - from); S.len += Math.abs(p - S.at); if (S.legs.length && dirOld === Math.sign(p - S.at)) S.legs[S.legs.length - 1] = p; else S.legs.push(p); S.at = p; }
    else if (b.dataset.org) S.org = +b.dataset.org;
    else if (b.id === 'tr-new') { S.start = S.at; S.len = 0; S.legs = []; }
    else return;
    update();
  });
  update();
  return () => L.stop();
}

/* ========== 1-2 賽車遙控台：三段速度，同時看 x-t 圖和 v-t 圖 ========== */
const GT = [0, 4, 6, 8];
const GR_MISSIONS = [
  { t: '三段都調成一樣的速度（不是 0），做出等速度運動', ok: s => s.v[0] !== 0 && s.v[0] === s.v[1] && s.v[1] === s.v[2], say: 'x－t 圖是一條斜直線，v－t 圖是一條水平線。' },
  { t: '第 2 段停下來，第 1、3 段都要動', ok: s => s.v[1] === 0 && s.v[0] !== 0 && s.v[2] !== 0, say: '停下來的時候，x－t 圖出現水平線，v－t 圖剛好落在時間軸上。' },
  { t: '讓車子有一段往負方向開', ok: s => s.v.some(v => v < 0), say: '速度是負的，x－t 圖往右下斜，v－t 圖跑到時間軸下方。' },
  { t: '讓車子動過之後，第 8 秒剛好回到出發點', ok: s => s.len > 0 && s.dx === 0, say: '位移 0，平均速度就是 0；但路徑長不是 0，平均速率也不是 0。' },
  { t: '回答：下面兩張圖，哪一張的水平線一定代表靜止？', ok: s => s.ans, say: 'x－t 圖的水平線代表位置不變，就是靜止。v－t 圖的水平線是等速度。' }
];
function graphDemo(host, done) {
  host.innerHTML = `
    <p>設定賽車在三段時間裡的速度（向右為正），按下「開車」，看兩張圖怎麼畫出來。</p>${missionHtml(GR_MISSIONS)}
    <div class="demo-stage"><canvas id="gr-cv" aria-label="賽車跑道、位置時間圖與速度時間圖"></canvas></div>
    <p class="demo-out" id="gr-info"></p><p class="demo-out" aria-live="polite" id="gr-out"></p>
    <div class="sliders">${[0, 1, 2].map(k => `<label>第 ${k + 1} 段（${GT[k]}～${GT[k + 1]} 秒）<b id="gr-l${k}"></b><input type="range" id="gr-${k}" min="-4" max="4" step="1" value="${[2, 3, 1][k]}" aria-label="第 ${k + 1} 段的速度"></label>`).join('')}</div>
    <div class="row-btns"><button class="btn primary" id="gr-go">🏎️ 開車</button></div>
    <p style="margin:10px 0 4px"><b>哪一張圖的水平線一定代表靜止？</b></p>
    <div class="scen" role="group" aria-label="選一張圖"><button class="chip" data-a="v">v－t 圖</button><button class="chip" data-a="x">x－t 圖</button></div>`;
  const W = 380, H = 330, x = pen(host.querySelector('#gr-cv'), W, H), $ = s => host.querySelector(s);
  const S = { v: [2, 3, 1], len: 0, dx: 0, ans: false }; let t0 = null, now = 0, run = 8;
  const kit = missionKit(host, GR_MISSIONS, '#gr-out', done);
  const pos = t => S.v.reduce((a, v, k) => a + v * (clamp(t, GT[k], GT[k + 1]) - GT[k]), 0);
  function car(px, py, dir) { x.save(); x.translate(px, py); if (dir < 0) x.scale(-1, 1); rrect(x, -14, -9, 28, 9, 4, '#e03131'); spill(x, [[-7, -9], [-3, -16], [5, -16], [9, -9]], '#ffc9c9'); disc(x, -8, 0, 4, '#212529'); disc(x, 8, 0, 4, '#212529'); x.restore(); }
  function draw(t) {
    now = t; if (t0 !== null) { run = clamp((t - t0) * 1.6, 0, 8); if (run >= 8) t0 = null; }
    clear(x, W, H);
    // 跑道：－32～＋32 m
    x.fillStyle = '#dff1fb'; x.fillRect(0, 0, W, 50); x.fillStyle = '#5c6470'; x.fillRect(0, 36, W, 20); x.strokeStyle = '#fff'; x.lineWidth = 2; x.setLineDash([12, 9]); x.beginPath(); x.moveTo(0, 46); x.lineTo(W, 46); x.stroke(); x.setLineDash([]);
    const TX = p => 190 + p * 5.5; flagMark(x, TX(0), 36, GOLD); text(x, '0', TX(0), 66, 12, INK, 'center', true); [-30, -20, -10, 10, 20, 30].forEach(p => text(x, sg(p), TX(p), 66, 12, INK)); text(x, '位置(m)', 4, 10, 12, INK, 'left', true);
    const seg = run < 4 ? 0 : run < 6 ? 1 : 2; car(TX(pos(run)), 44, S.v[seg] || 1);
    // x-t
    const [X1, Y1] = axes(x, { x: 44, y0: 144, w: 292, h: 46, tMax: 8, tStep: 1, vMin: -32, vMax: 32, vStep: 16, label: '位置 x(m)' });
    const pts = [[0, 0]]; GT.slice(1).forEach(g => { if (g < run) pts.push([g, pos(g)]); }); pts.push([run, pos(run)]);
    path(x, pts.map(([a, b]) => [X1(a), Y1(b)]), RED, 3); disc(x, X1(run), Y1(pos(run)), 4.5, RED);
    // v-t：面積＝位移
    const [X2, Y2] = axes(x, { x: 44, y0: 272, w: 292, h: 42, tMax: 8, tStep: 1, vMin: -4, vMax: 4, vStep: 2, label: '速度 v(m/s)，塗色面積＝位移' });
    S.v.forEach((v, k) => { const e = Math.min(run, GT[k + 1]); if (e <= GT[k]) return; x.fillStyle = v >= 0 ? 'rgba(47,111,208,.22)' : 'rgba(214,64,47,.2)'; x.fillRect(X2(GT[k]), Math.min(Y2(v), Y2(0)), X2(e) - X2(GT[k]), Math.abs(Y2(v) - Y2(0))); path(x, [[X2(GT[k]), Y2(v)], [X2(e), Y2(v)]], BLUE, 3.4); if (k && S.v[k - 1] !== v) { x.setLineDash([3, 3]); x.strokeStyle = BLUE; x.lineWidth = 1.4; x.beginPath(); x.moveTo(X2(GT[k]), Y2(S.v[k - 1])); x.lineTo(X2(GT[k]), Y2(v)); x.stroke(); x.setLineDash([]); } });
    [2, 4, 6, 8].forEach(g => text(x, g, X2(g), 323, 11, DIM));
  }
  function update() {
    S.dx = pos(8); S.len = S.v.reduce((a, v, k) => a + Math.abs(v) * (GT[k + 1] - GT[k]), 0);
    S.v.forEach((v, k) => { $(`#gr-l${k}`).textContent = `${v ? sg(v) : 0} m/s`; });
    $('#gr-info').innerHTML = `8 秒內：路徑長 <b>${S.len} m</b>，平均速率 <b>${f1(S.len / 8)} m/s</b>｜位移 <b>${S.dx ? sg(S.dx) : 0} m</b>，平均速度 <b>${S.dx ? sg(S.dx / 8) : 0} m/s</b>`;
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  [0, 1, 2].forEach(k => $(`#gr-${k}`).addEventListener('input', e => { S.v[k] = +e.target.value; t0 = null; run = 8; update(); }));
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'gr-go') { if (!prefersReduced()) { t0 = now; run = 0; } L.kick(); }
    else if (b.dataset.a) { if (b.dataset.a === 'x') { S.ans = true; setOn(b, true); } else $('#gr-out').textContent = '✘ 再想想：v－t 圖的水平線代表速度不變，可能一直在動。'; update(); }
  });
  update();
  return () => L.stop();
}

/* ========== 1-3 打點計時器：初速、加速度與紙帶 ========== */
const TP_MISSIONS = [
  { t: '把加速度調成 0，讓車子等速度前進', ok: s => s.a === 0 && s.v0 !== 0, say: '點和點的距離都一樣，v－t 圖是水平線。' },
  { t: '讓車子向右，而且越來越快', ok: s => s.v0 >= 0 && s.a > 0, say: '速度和加速度都向右，點距越來越大。' },
  { t: '讓車子向右，而且越來越慢', ok: s => s.v0 > 0 && s.a < 0 && s.v0 + s.a * 4 >= 0, say: '加速度和速度方向相反，點距越來越小，這就是煞車。' },
  { t: '加速度是負的，車子卻越來越快', ok: s => s.v0 <= 0 && s.a < 0, say: '速度也是負的，和加速度同方向，所以向左越跑越快。負的加速度不一定是減速。' },
  { t: '回答：頻率 50 Hz 的打點計時器，相鄰兩點相隔幾秒？', ok: s => s.ans, say: '每秒打 50 點，1÷50＝0.02 秒。' }
];
function tapeDemo(host, done) {
  host.innerHTML = `
    <p>滑車每隔 0.5 秒在地上滴一個點，和打點計時器的道理一樣。調整初速和加速度，看點距怎麼變。</p>${missionHtml(TP_MISSIONS)}
    <div class="demo-stage"><canvas id="tp-cv" aria-label="滑車、滴下的點和速度時間圖"></canvas></div>
    <p class="demo-out" id="tp-info"></p><p class="demo-out" aria-live="polite" id="tp-out"></p>
    <div class="sliders"><label>初速 <b id="tp-vv"></b><input type="range" id="tp-v" min="-8" max="8" step="1" value="3" aria-label="初速"></label>
      <label>加速度 <b id="tp-av"></b><input type="range" id="tp-a" min="-3" max="3" step="0.5" value="0.5" aria-label="加速度"></label></div>
    <div class="row-btns"><button class="btn primary" id="tp-go">▶ 再跑一次</button></div>
    <p style="margin:10px 0 4px"><b>50 Hz 的打點計時器，相鄰兩點相隔幾秒？</b></p>
    <div class="scen" role="group" aria-label="選時間間隔">${['0.5', '0.02', '50'].map(v => `<button class="chip" data-a="${v}">${v} 秒</button>`).join('')}</div>`;
  const W = 380, H = 300, x = pen(host.querySelector('#tp-cv'), W, H), $ = s => host.querySelector(s);
  const S = { v0: 3, a: 0.5, ans: false }; let t0 = 0, now = 0, run = 0, fresh = true;
  const kit = missionKit(host, TP_MISSIONS, '#tp-out', done), P = t => S.v0 * t + S.a * t * t / 2, V = t => S.v0 + S.a * t;
  function state() {
    const v1 = V(4); if (!S.v0 && !S.a) return ['靜止', '沒有動'];
    if (!S.a) return ['等速度運動', '點距相等'];
    if (S.v0 * S.a >= 0) return [`向${S.a > 0 ? '右' : '左'}，越來越快`, '速度和加速度同方向，點距越來越大'];
    if (S.v0 * v1 >= 0) return [`向${S.v0 > 0 ? '右' : '左'}，越來越慢`, '速度和加速度反方向，點距越來越小'];
    return ['先變慢，停一下，再反方向加速', '中途折返'];
  }
  function draw(t) {
    now = t; if (fresh) { t0 = t; fresh = false; } run = prefersReduced() ? 4 : Math.min(4, (t - t0) * 1.3);
    clear(x, W, H); x.fillStyle = '#efe7fd'; x.fillRect(0, 0, W, 78);
    // 這次的範圍自動縮放
    let lo = 0, hi = 0; for (let k = 0; k <= 40; k++) { const p = P(k / 10); lo = Math.min(lo, p); hi = Math.max(hi, p); }
    const sc = Math.min(300 / Math.max(8, hi - lo), 14), mid = 190 - (lo + hi) / 2 * sc, X = p => mid + p * sc;
    x.fillStyle = '#fff8d6'; x.fillRect(0, 78, W, 30); x.strokeStyle = '#d9c77a'; x.lineWidth = 1.5; x.strokeRect(-2, 78, W + 4, 30);
    flagMark(x, X(0), 78, GOLD); text(x, '起點', X(0), 40, 12, INK, 'center', true);
    for (let k = 0; k <= 8 && k * 0.5 <= run + 1e-6; k++) { disc(x, X(P(k * 0.5)), 93, 3.6, RED); }
    text(x, '← 左（負）', 6, 118, 12, DIM, 'left'); text(x, '右（正）→', 374, 118, 12, DIM, 'right');
    const cx = X(P(run)), v = V(run); rrect(x, cx - 16, 58, 32, 12, 4, '#7c3aed'); disc(x, cx - 9, 73, 4, INK); disc(x, cx + 9, 73, 4, INK);
    if (Math.abs(v) > 0.2) arrow(x, cx, 52, cx + clamp(v * 5, -56, 56), 52, BLUE, 3); if (S.a) arrow(x, cx, 28, cx + S.a * 14, 28, '#c2410c', 3);
    text(x, '速度', 6, 14, 12, BLUE, 'left', true); text(x, '加速度', 40, 14, 12, '#c2410c', 'left', true); text(x, `t＝${run.toFixed(1)} 秒　v＝${v.toFixed(1).replace('-', '－')} m/s`, 374, 14, 12, INK, 'right', true);
    const [X2, Y2] = axes(x, { x: 44, y0: 216, w: 292, h: 70, tMax: 4, tStep: 0.5, vMin: -20, vMax: 20, vStep: 10, label: '速度 v(m/s)' });
    path(x, [[X2(0), Y2(V(0))], [X2(run), Y2(v)]], BLUE, 3.2); disc(x, X2(run), Y2(v), 4.5, BLUE); [1, 2, 3, 4].forEach(g => text(x, g, X2(g), 294, 11, DIM));
  }
  function update() {
    const [a, b] = state(); $('#tp-vv').textContent = `${S.v0 ? sg(S.v0) : 0} m/s`; $('#tp-av').textContent = `${S.a ? sg(S.a) : 0} m/s²`;
    $('#tp-info').innerHTML = `<b>${a}</b>：${b}。4 秒末速度 ${f1(V(4))} m/s。`; kit.check(S); L.kick();
  }
  const L = loop(draw);
  [['#tp-v', 'v0'], ['#tp-a', 'a']].forEach(([s, k]) => $(s).addEventListener('input', e => { S[k] = +e.target.value; fresh = true; update(); }));
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'tp-go') { fresh = true; L.kick(); }
    else if (b.dataset.a) { if (b.dataset.a === '0.02') { S.ans = true; setOn(b, true); } else $('#tp-out').textContent = '✘ 再想想：50 Hz 是每秒打 50 點，1 秒平分成 50 份。'; update(); }
  });
  update();
  return () => L.stop();
}

/* ========== 1-4 自由落體實驗塔：空氣、真空、輕重、每秒落下多少 ========== */
const DR_H = { 1: '4.9', 2: '19.6', 3: '44.1' };
const DR_MISSIONS = [
  { t: '在空氣中，讓保齡球和羽毛一起落下', ok: s => s.done.air, say: '羽毛受空氣阻力的影響比較明顯，落後一大截。' },
  { t: '把空氣抽掉，再讓保齡球和羽毛落下一次', ok: s => s.done.vac, say: '沒有空氣阻力，兩個同時落地！' },
  { t: '在真空中，換成 1 公斤和 10 公斤的鉛球', ok: s => s.done.lead, say: '質量差 10 倍，還是同時落地。重力加速度和質量無關。' },
  { t: '在真空中，從 44.1 公尺高放下，看每一秒的位置', ok: s => s.done.high, say: '第 1、2、3 秒內各落下 4.9、14.7、24.5 公尺，比例是 1：3：5。' },
  { t: '回答：自由落體第 2 秒末的速度是多少？', ok: s => s.ans, say: '每秒增加 9.8 m/s，9.8×2＝19.6 m/s。' }
];
function dropDemo(host, done) {
  host.innerHTML = `
    <p>選好空氣、物體和高度，按「放手」。畫面右邊會留下每一秒的位置和速度。</p>${missionHtml(DR_MISSIONS)}
    <div class="demo-stage"><canvas id="dr-cv" aria-label="自由落體實驗塔，兩個物體從同一高度落下"></canvas></div>
    <p class="demo-out" id="dr-info"></p><p class="demo-out" aria-live="polite" id="dr-out"></p>
    <div class="scen" role="group" aria-label="管子裡有沒有空氣"><button class="chip" data-g="vac" data-v="0">💨 有空氣</button><button class="chip" data-g="vac" data-v="1">🫙 抽成真空</button></div>
    <div class="scen" role="group" aria-label="落下的物體" style="margin-top:6px"><button class="chip" data-g="lead" data-v="0">保齡球＋羽毛</button><button class="chip" data-g="lead" data-v="1">1 kg＋10 kg 鉛球</button></div>
    <div class="scen" role="group" aria-label="高度" style="margin-top:6px">${[1, 2, 3].map(k => `<button class="chip" data-g="n" data-v="${k}">${DR_H[k]} 公尺</button>`).join('')}</div>
    <div class="row-btns"><button class="btn primary" id="dr-go">✋ 放手</button></div>
    <p style="margin:10px 0 4px"><b>自由落體第 2 秒末的速度是多少？</b></p>
    <div class="scen" role="group" aria-label="選速度">${['9.8', '19.6', '4.9'].map(v => `<button class="chip" data-a="${v}">${v} m/s</button>`).join('')}</div>`;
  const W = 380, H = 330, x = pen(host.querySelector('#dr-cv'), W, H), $ = s => host.querySelector(s);
  const S = { vac: 0, lead: 0, n: 2, done: {}, ans: false }; let t0 = null, now = 0, tt = 0, landed = false;
  const kit = missionKit(host, DR_MISSIONS, '#dr-out', done), TOP = 44, BOT = 294, HH = () => 4.9 * S.n * S.n;
  const VT = 4, k2 = VT * VT / 9.8, feather = t => k2 * Math.log(Math.cosh(t * 9.8 / VT));   // 羽毛：很快就到達終端速度（示意 4 m/s）
  function draw(t) {
    now = t; if (t0 !== null) { tt = t - t0; if (!landed && tt >= S.n) land(); }
    const h = HH(), Y = s => TOP + Math.min(1, s / h) * (BOT - TOP), tb = Math.min(tt, S.n);
    clear(x, W, H);
    // 真空管
    rrect(x, 62, 20, 128, 286, 18, S.vac ? '#1e2a44' : '#dff1fb', '#8fa3b8', 4); text(x, S.vac ? '真空' : '有空氣', 126, 32, 13, S.vac ? '#fff' : INK, 'center', true);
    if (!S.vac) for (let k = 0; k < 16; k++) { x.strokeStyle = 'rgba(60,130,180,.4)'; x.lineWidth = 2; const px = 76 + hash(k) * 90, py = 50 + hash(k + 50) * 230; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 5, py - 5, px + 11, py); x.stroke(); }
    x.fillStyle = '#8d99a6'; x.fillRect(56, BOT + 12, 140, 10);
    // 刻度
    for (let k = 0; k <= S.n; k++) { const d = 4.9 * k * k, y = Y(d); x.strokeStyle = '#8a97a3'; x.lineWidth = 1.2; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(52, y); x.lineTo(200, y); x.stroke(); x.setLineDash([]); if (k === 0 || tb >= k - 1e-6) { text(x, `${f1(d)} m`, 48, y, 12, INK, 'right', true); rrect(x, 206, y - 12, 164, 24, 8, '#fff4d1', '#e8a92c', 1.4); text(x, `${k} 秒末　${f1(9.8 * k)} m/s`, 288, y, 13, INK, 'center', true); } }
    for (let k = 1; k <= S.n; k++) if (tb >= k - 1e-6 && Y(4.9 * k * k) - Y(4.9 * (k - 1) ** 2) > 44) text(x, `這 1 秒落下 ${f1(4.9 * (2 * k - 1))} m`, 288, (Y(4.9 * k * k) + Y(4.9 * (k - 1) ** 2)) / 2, 12, '#a33a12', 'center', true);
    // 留影
    for (let k = 0; k <= S.n; k++) if (k < tb) { x.globalAlpha = 0.3; ball(94, Y(4.9 * k * k), S.lead ? 7 : 11, S.lead ? '#adb5bd' : '#4c6ef5'); x.globalAlpha = 1; }
    const s1 = 4.9 * tb * tb, s2 = S.vac || S.lead ? s1 : Math.min(h, feather(tt)), light = S.vac ? '#ced4da' : null;
    ball(94, Y(s1), S.lead ? 7 : 11, S.lead ? '#adb5bd' : '#4c6ef5', light);
    if (S.lead) ball(158, Y(S.vac ? s1 : s1), 14, '#868e96', light); else plume(158 + (S.vac || t0 === null || s2 >= h ? 0 : Math.sin(t * 5) * 7), Y(s2), S.vac ? 0 : Math.sin(t * 5) * 0.5);
    text(x, S.lead ? '1 kg' : '保齡球', 94, 316, 12, INK, 'center', true); text(x, S.lead ? '10 kg' : '羽毛', 158, 316, 12, INK, 'center', true);
    text(x, `t＝${Math.min(tt, S.n).toFixed(1)} 秒`, 288, 14, 13, INK, 'center', true);
  }
  function ball(px, py, r, col, ring) { disc(x, px, py - 0, r, col); disc(x, px - r * 0.3, py - r * 0.35, r * 0.28, 'rgba(255,255,255,.75)'); if (ring) { x.strokeStyle = ring; x.lineWidth = 1.5; x.beginPath(); x.arc(px, py, r, 0, TAU); x.stroke(); } }
  function plume(px, py, a) { x.save(); x.translate(px, py); x.rotate(a + 0.5); x.fillStyle = '#ffd8a8'; x.beginPath(); x.ellipse(0, 0, 5, 14, 0, 0, TAU); x.fill(); x.strokeStyle = '#c2410c'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, -13); x.lineTo(0, 19); x.stroke(); x.restore(); }
  function land() {
    landed = true;
    if (S.vac && S.lead) S.done.lead = true; else if (S.vac) S.done.vac = true; else if (!S.lead) S.done.air = true;
    if (S.vac && S.n === 3) S.done.high = true;
    $('#dr-info').innerHTML = S.vac ? '<b>同時落地！</b>兩個物體每一刻的速度都一樣。' : S.lead ? '兩顆鉛球幾乎同時落地：空氣阻力對又重又小的鉛球影響很小。' : '<b>保齡球先落地</b>，羽毛還在飄。';
    update();
  }
  function update() { host.querySelectorAll('[data-g]').forEach(b => setOn(b, S[b.dataset.g] === +b.dataset.v)); kit.check(S); L.kick(); }
  const L = loop(draw);
  const reset = () => { t0 = null; tt = 0; landed = false; $('#dr-info').innerHTML = `高度 <b>${DR_H[S.n]} 公尺</b>，${S.vac ? '管子裡是<b>真空</b>' : '管子裡<b>有空氣</b>'}。按「放手」開始。`; };
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.g) { S[b.dataset.g] = +b.dataset.v; reset(); update(); }
    else if (b.id === 'dr-go') { reset(); $('#dr-info').textContent = '落下中……'; if (prefersReduced()) { tt = S.n; land(); } else t0 = now; }
    else if (b.dataset.a) { if (b.dataset.a === '19.6') { S.ans = true; setOn(b, true); } else $('#dr-out').textContent = '✘ 再想想：從 0 開始，每過 1 秒就增加 9.8 m/s，過了 2 秒。'; update(); }
  });
  reset(); update();
  return () => L.stop();
}

export const DEMOS = {
  treasure: { title: '園遊會走走看', fn: treasureDemo },
  graph: { title: '賽車遙控台', fn: graphDemo },
  tape: { title: '打點滑車', fn: tapeDemo },
  drop: { title: '自由落體實驗塔', fn: dropDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
