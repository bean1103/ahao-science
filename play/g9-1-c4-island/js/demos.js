// 動手玩：四個小實驗（純 Canvas，不需要 WebGL）
// 每個 demo(host, done) 把畫面畫進 host；學生完成全部任務時呼叫 done()；回傳 cleanup()。
import { esc, prefersReduced } from './store.js';

const TAU = Math.PI * 2;
const INK = '#2b2522', DIM = '#7a6d64', BG = '#fff8ef', LINE = '#3a3330';
const POS = '#d6402f', NEG = '#2563c9', GOLD = '#f2b134', OK = '#2a9446';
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
function sign(x, px, py, s, r = 6) {      // 畫 + 或 − 小圓
  disc(x, px, py, r, s > 0 ? POS : NEG);
  x.strokeStyle = '#fff'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(px - r * 0.55, py); x.lineTo(px + r * 0.55, py);
  if (s > 0) { x.moveTo(px, py - r * 0.55); x.lineTo(px, py + r * 0.55); }
  x.stroke();
}
function wire(x, pts, col = LINE, w = 3) { x.strokeStyle = col; x.lineWidth = w; x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, k) => k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }
function bulb(x, px, py, glow, broken) {
  if (glow > 0.02 && !broken) {
    const g = x.createRadialGradient(px, py, 3, px, py, 16 + glow * 26);
    g.addColorStop(0, `rgba(255,214,80,${0.55 + glow * 0.4})`); g.addColorStop(1, 'rgba(255,200,60,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, 16 + glow * 26, 0, TAU); x.fill();
  }
  disc(x, px, py, 11, broken ? '#cfc7bd' : glow > 0.02 ? `rgb(255,${Math.round(220 + glow * 30)},${Math.round(120 + glow * 60)})` : '#efe9df');
  x.strokeStyle = LINE; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 11, 0, TAU); x.stroke();
  x.strokeStyle = broken ? '#9a8f84' : '#8a5a1f'; x.lineWidth = 1.5; x.beginPath();
  if (broken) { x.moveTo(px - 6, py + 3); x.lineTo(px - 1, py - 3); x.moveTo(px + 1, py - 3); x.lineTo(px + 6, py + 3); }
  else { x.moveTo(px - 6, py + 3); x.lineTo(px - 3, py - 4); x.lineTo(px, py + 3); x.lineTo(px + 3, py - 4); x.lineTo(px + 6, py + 3); }
  x.stroke();
}
function meter(x, px, py, ch, val, unit, col) {
  disc(x, px, py, 15, '#fff'); x.strokeStyle = col || LINE; x.lineWidth = 2.5; x.beginPath(); x.arc(px, py, 15, 0, TAU); x.stroke();
  text(x, ch, px, py + 1, 15, col || INK, 'center', true);
  if (val != null) { rrect(x, px - 30, py + 18, 60, 19, 6, '#1f2a30'); text(x, val + ' ' + unit, px, py + 28, 12, '#9dffb0', 'center', true); }
}
function cell(x, px, py, vertical = true) {    // 電池符號：長線正極、短線負極
  x.strokeStyle = LINE; x.lineWidth = 3;
  if (vertical) { x.beginPath(); x.moveTo(px - 14, py - 4); x.lineTo(px + 14, py - 4); x.stroke(); x.lineWidth = 5; x.beginPath(); x.moveTo(px - 7, py + 4); x.lineTo(px + 7, py + 4); x.stroke(); text(x, '+', px + 20, py - 6, 13, POS, 'center', true); }
  else { x.beginPath(); x.moveTo(px - 4, py - 14); x.lineTo(px - 4, py + 14); x.stroke(); x.lineWidth = 5; x.beginPath(); x.moveTo(px + 4, py - 7); x.lineTo(px + 4, py + 7); x.stroke(); text(x, '+', px - 9, py - 18, 13, POS, 'center', true); }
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

/* ========== 4-1 摩擦起電與驗電器 ========== */
const ST_MISSIONS = [
  { t: '摩擦起電：讓棒子帶電', ok: s => s.Q !== 0, say: '摩擦時電子從一個物體跑到另一個物體，兩者帶等量的異性電。' },
  { t: '靜電感應：棒子靠近（不碰到）不帶電的驗電器，金屬箔張開', ok: s => s.induceOpen, say: '靠近時電子在驗電器裡移動：金屬球帶異性電、金屬箔帶同性電，所以張開。' },
  { t: '接觸起電：棒子碰到金屬球再拿開，金屬箔還是張開', ok: s => s.contactDone, say: '接觸時電荷直接跑到驗電器上，驗電器帶「同性電」。' },
  { t: '接地：用手指碰帶電的驗電器，讓金屬箔閉合', ok: s => s.groundClose, say: '人體和地球是導體，電荷經過手流走（或流進來），驗電器變回不帶電。' },
  { t: '感應起電：讓驗電器帶「和棒子相反」的電', ok: s => s.induced, say: '棒子靠近時接地、先放手再移開棒子：驗電器留下和棒子相反的電。' }
];
function staticDemo(host, done) {
  host.innerHTML = `
    <p>選一組材料，摩擦讓棒子帶電，再拖動滑桿讓棒子靠近驗電器。完成下面 5 個任務。</p>${missionHtml(ST_MISSIONS)}
    <div class="demo-stage"><canvas id="st-cv" aria-label="摩擦起電與驗電器示意圖"></canvas></div>
    <p class="demo-out" id="st-info"></p><p class="demo-out" aria-live="polite" id="st-out"></p>
    <div class="scen" id="st-mat" role="group" aria-label="材料">
      <button class="chip on" data-m="glass">玻璃棒＋絲綢</button><button class="chip" data-m="plastic">塑膠尺＋毛皮</button></div>
    <div class="row-btns"><button class="btn primary" id="st-rub">🧽 摩擦一下</button>
      <button class="btn" id="st-ground" aria-pressed="false">👆 手指碰金屬球（接地）</button>
      <button class="btn" id="st-reset">↺ 全部重來</button></div>
    <div class="sliders"><label>棒子位置 <b id="st-dv"></b><input type="range" id="st-d" min="0" max="100" value="100" aria-label="棒子和驗電器的距離"></label></div>`;
  const W = 360, H = 250, x = pen(host.querySelector('#st-cv'), W, H), $ = s => host.querySelector(s);
  const S = { mat: 'glass', Q: 0, qe: 0, d: 1, ground: false, touching: false, induceOpen: false, contactDone: false, groundClose: false, induced: false, contactSeen: false };
  const kit = missionKit(host, ST_MISSIONS, '#st-out', done);
  const rodSign = () => S.mat === 'glass' ? 1 : -1;
  const near = () => S.Q === 0 ? 0 : Math.max(0, 1 - S.d / 0.6);           // 越靠近感應越強
  const sOf = () => S.Q * near() * 0.8;                                   // 感應分開的電量（正負號同棒子）
  function physics() {
    const touch = S.d < 0.03 && S.Q !== 0;
    if (touch && !S.touching) {                                          // 剛碰到：電荷分一半給驗電器
      const give = S.Q / 2; S.qe += give; S.Q -= give; S.contactSeen = true;
    }
    S.touching = touch;
    if (S.ground) S.qe = S.touching ? 0 : -sOf();
    const s = S.touching ? 0 : sOf();
    S.leaves = S.ground ? 0 : S.qe * 0.6 + s;
    S.knob = S.ground ? -s : S.qe * 0.4 - s;
    S.induceOpen = S.induceOpen || (!S.touching && !S.ground && Math.abs(S.qe) < 0.01 && Math.abs(s) > 1.2);
    S.contactDone = S.contactDone || (S.contactSeen && S.d > 0.3 && !S.ground && Math.abs(S.qe) > 0.4 && Math.sign(S.qe) === rodSign());
    S.induced = S.induced || (!S.ground && S.d > 0.6 && Math.abs(S.qe) > 0.4 && Math.sign(S.qe) === -rodSign());
  }
  function draw(t) {
    clear(x, W, H);
    // 驗電器（右側）
    const kx = 262, ky = 62;
    rrect(x, 212, 104, 100, 112, 18, 'rgba(180,220,240,.35)', '#7aa9c2', 2);       // 玻璃瓶
    rrect(x, 240, 92, 44, 16, 4, '#8a6d4a', LINE, 1.5);                              // 瓶塞（絕緣）
    x.strokeStyle = '#b08a3a'; x.lineWidth = 4; x.beginPath(); x.moveTo(kx, ky); x.lineTo(kx, 150); x.stroke();
    disc(x, kx, ky, 15, '#d9b45a'); x.strokeStyle = '#8a6a2a'; x.lineWidth = 2; x.beginPath(); x.arc(kx, ky, 15, 0, TAU); x.stroke();
    const ang = Math.min(0.75, Math.abs(S.leaves) * 0.16);
    [-1, 1].forEach(sd => {
      x.save(); x.translate(kx, 150); x.rotate(sd * ang);
      x.fillStyle = '#e8c860'; x.beginPath(); x.moveTo(-2, 0); x.lineTo(2, 0); x.lineTo(4 * sd, 52); x.lineTo(-1 * sd, 52); x.closePath(); x.fill();
      const n = Math.round(Math.abs(S.leaves) / 1.2); for (let k = 0; k < Math.min(3, n); k++) sign(x, 1.5 * sd, 14 + k * 14, Math.sign(S.leaves), 5);
      x.restore();
    });
    const nk = Math.round(Math.abs(S.knob) / 1.1);
    for (let k = 0; k < Math.min(5, nk); k++) { const a = Math.PI + (k - (Math.min(5, nk) - 1) / 2) * 0.55; sign(x, kx + Math.cos(a) * 11, ky + Math.sin(a) * 11, Math.sign(S.knob), 5); }
    text(x, '驗電器', 262, 232, 13, DIM);
    // 接地的手
    if (S.ground) {
      text(x, '👆', kx + 6, ky - 30, 26);
      wire(x, [[kx + 22, ky - 26], [kx + 72, ky - 26], [kx + 72, 228]], '#9a8f84', 2);
      [0, 1, 2].forEach(k => { x.strokeStyle = '#6a625a'; x.lineWidth = 2; x.beginPath(); x.moveTo(kx + 72 - 12 + k * 4, 230 + k * 5); x.lineTo(kx + 72 + 12 - k * 4, 230 + k * 5); x.stroke(); });
      text(x, '接地', kx + 72, 214, 12, DIM, 'left');
    }
    // 棒子（從左邊伸過來）
    const tip = 70 + (1 - S.d) * (kx - 15 - 70), y = ky;
    const rodCol = S.mat === 'glass' ? 'rgba(200,235,250,.95)' : '#f2a640';
    rrect(x, tip - 140, y - 8, 140, 16, 8, rodCol, '#5a6a72', 1.5);
    rrect(x, tip - 150, y - 10, 34, 20, 6, '#6b4a2f');
    const nq = Math.round(Math.abs(S.Q));
    for (let k = 0; k < Math.min(6, nq); k++) sign(x, tip - 12 - k * 16, y, Math.sign(S.Q), 5.5);
    text(x, S.mat === 'glass' ? '玻璃棒' : '塑膠尺', Math.max(46, tip - 70), y + 22, 12, DIM);
    // 布
    const cq = -Math.round(S.rubbed || 0);
    rrect(x, 14, 160, 70, 46, 10, S.mat === 'glass' ? '#f3e1f0' : '#b98a5a', '#8a7a6a', 1);
    text(x, S.mat === 'glass' ? '絲綢' : '毛皮', 49, 220, 12, DIM);
    for (let k = 0; k < Math.min(4, Math.abs(cq)); k++) sign(x, 26 + k * 15, 183, rodSign() * -1, 5);
    // 火花：棒子剛碰到時
    if (S.spark > 0) { x.strokeStyle = `rgba(255,220,60,${S.spark})`; x.lineWidth = 2.5; x.beginPath(); x.moveTo(tip, y - 6); x.lineTo(tip + 6, y - 14); x.lineTo(tip + 3, y - 4); x.lineTo(tip + 12, y - 12); x.stroke(); S.spark -= 0.04; }
  }
  function update() {
    physics();
    $('#st-dv').textContent = S.d < 0.03 ? '碰到金屬球' : S.d < 0.6 ? '靠近' : '遠離';
    const nm = v => Math.abs(v) < 0.3 ? '不帶電' : v > 0 ? '帶正電' : '帶負電';
    $('#st-info').innerHTML = `${S.mat === 'glass' ? '玻璃棒' : '塑膠尺'}：<b>${nm(S.Q)}</b>　驗電器整體：<b>${nm(S.ground ? (S.touching ? 0 : -sOf()) : S.qe)}</b>　金屬箔：<b>${Math.abs(S.leaves) < 0.3 ? '閉合' : '張開'}</b>`;
    $('#st-ground').setAttribute('aria-pressed', String(S.ground)); $('#st-ground').classList.toggle('on', S.ground);
    kit.check({ Q: S.Q, induceOpen: S.induceOpen, contactDone: S.contactDone, groundClose: S.groundClose, induced: S.induced });
    L.kick();
  }
  const L = loop(draw);
  $('#st-mat').addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b || b.dataset.m === S.mat) return;
    S.mat = b.dataset.m; S.Q = 0; S.rubbed = 0; S.qe = 0;
    host.querySelectorAll('#st-mat .chip').forEach(c => c.classList.toggle('on', c === b));
    update();
  });
  $('#st-rub').addEventListener('click', () => {
    if (S.d < 0.5) { $('#st-out').textContent = '先把棒子拉遠一點，再摩擦。'; return; }
    S.Q = rodSign() * Math.min(6, Math.abs(S.Q) + 2); S.rubbed = Math.min(4, (S.rubbed || 0) + 1);
    $('#st-out').textContent = S.mat === 'glass' ? '玻璃棒的電子跑到絲綢上：玻璃棒帶正電、絲綢帶負電。' : '毛皮的電子跑到塑膠尺上：塑膠尺帶負電、毛皮帶正電。';
    update();
  });
  $('#st-ground').addEventListener('click', () => {
    const wasCharged = Math.abs(S.leaves) > 0.3 && S.d > 0.6;
    S.ground = !S.ground; physics();
    if (S.ground && wasCharged) S.groundClose = true;
    update();
  });
  $('#st-reset').addEventListener('click', () => { Object.assign(S, { Q: 0, qe: 0, d: 1, ground: false, touching: false, rubbed: 0, contactSeen: false }); $('#st-d').value = 100; update(); });
  $('#st-d').addEventListener('input', e => { const was = S.touching; S.d = Number(e.target.value) / 100; physics(); if (!was && S.touching) S.spark = 1; update(); });
  update();
  return () => L.stop();
}

/* ========== 4-2 串聯、並聯與電流計 ========== */
const CU_MISSIONS = [
  { t: '串聯：A、B、C 三個電流計的讀數都一樣', ok: s => s.mode === 's' && s.IA > 0 && Math.abs(s.IA - s.IB) < 1e-6 && Math.abs(s.IB - s.IC) < 1e-6, say: '串聯只有一條路，電流處處相等。' },
  { t: '並聯：幹線 A 的讀數 ＝ 支路 B ＋ 支路 C', ok: s => s.mode === 'p' && s.IB > 0 && s.IC > 0, say: '並聯時電流分岔再匯合：I＝I₁＋I₂。' },
  { t: '串聯時讓一個燈泡燒壞，觀察另一個燈泡', ok: s => s.mode === 's' && (s.b1 || s.b2), say: '串聯一個燈泡斷路，整條路就沒有電流，全部都不亮。' },
  { t: '並聯時讓一個燈泡燒壞，觀察另一個燈泡', ok: s => s.mode === 'p' && (s.b1 !== s.b2), say: '並聯的支路各自獨立，一條斷了，另一條照樣亮。' },
  { t: '切換成「電子流方向」，看電子往哪裡跑', ok: s => s.elec, say: '電子從負極出發、繞外電路回到正極，和規定的電流方向相反。' },
  { t: '回答：安培計要怎麼接在電路裡？', ok: s => s.quizOk, say: '安培計要和待測元件串聯，讓電流整條穿過它。' }
];
function currentDemo(host, done) {
  host.innerHTML = `
    <p>切換串聯、並聯，觀察三個電流計 A、B、C 的讀數。每個燈泡的電阻都是 5 Ω，一顆電池 1.5 V。</p>${missionHtml(CU_MISSIONS)}
    <div class="demo-stage"><canvas id="cu-cv" aria-label="電路與電流計示意圖"></canvas></div>
    <p class="demo-out" id="cu-info"></p><p class="demo-out" aria-live="polite" id="cu-out"></p>
    <div class="scen" role="group" aria-label="接法"><button class="chip on" data-mode="s">串聯</button><button class="chip" data-mode="p">並聯</button>
      <button class="chip" data-n="1">1 顆電池</button><button class="chip on" data-n="2">2 顆電池</button></div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="燈泡與顯示">
      <button class="chip" data-b="1" aria-pressed="false">💥 燈泡 1 燒壞</button><button class="chip" data-b="2" aria-pressed="false">💥 燈泡 2 燒壞</button>
      <button class="chip" id="cu-dir" aria-pressed="false">顯示：電流方向</button></div>
    <div class="sec"><b>小測驗：安培計要怎麼接？</b><div class="opts chips" id="cu-q"><button class="btn" data-a="s">和燈泡串聯</button><button class="btn" data-a="p">和燈泡並聯</button><button class="btn" data-a="b">直接接在電池兩端</button></div></div>`;
  const W = 360, H = 260, x = pen(host.querySelector('#cu-cv'), W, H), $ = s => host.querySelector(s);
  const S = { mode: 's', n: 2, b1: false, b2: false, elec: false, quizOk: false };
  const kit = missionKit(host, CU_MISSIONS, '#cu-out', done);
  function calc() {
    const V = S.n * 1.5, R = 5;
    let IA, IB, IC;
    if (S.mode === 's') { IA = IB = IC = (S.b1 || S.b2) ? 0 : V / (2 * R); }
    else { IB = S.b1 ? 0 : V / R; IC = S.b2 ? 0 : V / R; IA = IB + IC; }
    return { V, IA, IB, IC };
  }
  // 路徑：每段 [點列, 電流]，電流方向從電池正極出發
  function paths(c) {
    const L = 40, T = 40, Rr = 320, B = 210;
    if (S.mode === 's') {
      return { segs: [[[[L, 110], [L, T], [Rr, T], [Rr, B], [L, B], [L, 140]], c.IA]],
        A: [130, T], B: [Rr, 125], C: [180, B], b1: [240, T], b2: [Rr - 0, 80], cellAt: [L, 125] };
    }
    return { segs: [[[[L, 110], [L, T], [200, T]], c.IA], [[[200, T], [250, T], [250, B], [200, B]], c.IB], [[[200, T], [Rr, T], [Rr, B], [200, B]], c.IC], [[[200, B], [L, B], [L, 140]], c.IA]],
      A: [110, T], B: [250, 160], C: [Rr, 160], b1: [250, 100], b2: [Rr, 100], cellAt: [L, 125] };
  }
  function along(pts, u) {      // 沿折線取點，u 是距離
    for (let k = 1; k < pts.length; k++) {
      const [x1, y1] = pts[k - 1], [x2, y2] = pts[k], d = Math.hypot(x2 - x1, y2 - y1);
      if (u <= d) return [x1 + (x2 - x1) * u / d, y1 + (y2 - y1) * u / d];
      u -= d;
    }
    return pts[pts.length - 1];
  }
  const plen = pts => pts.slice(1).reduce((a, p, k) => a + Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]), 0);
  function draw(t) {
    const c = calc(), P = paths(c);
    clear(x, W, H);
    P.segs.forEach(([pts]) => wire(x, pts));
    // 電池（左邊直立）
    x.fillStyle = BG; x.fillRect(P.cellAt[0] - 18, 100, 36, 50);
    for (let k = 0; k < S.n; k++) cell(x, P.cellAt[0], 112 + k * 18);
    text(x, `${c.V.toFixed(1)} V`, P.cellAt[0] + 34, 150, 12, DIM, 'left');
    // 電荷流動點
    P.segs.forEach(([pts, I]) => {
      if (I <= 0) return;
      const len = plen(pts), sp = 40 * I, gap = 22;
      for (let u0 = 0; u0 < len; u0 += gap) {
        let u = (u0 + t * sp) % len; if (S.elec) u = len - u;
        const [px, py] = along(pts, u);
        S.elec ? sign(x, px, py, -1, 3.5) : disc(x, px, py, 3, GOLD);
      }
    });
    const glow = I => Math.min(1, (I * I * 5) / 1.8);
    bulb(x, ...P.b1, glow(S.mode === 's' ? c.IA : c.IB), S.b1); text(x, '燈泡 1', P.b1[0], P.b1[1] - 22, 11, DIM);
    bulb(x, ...P.b2, glow(S.mode === 's' ? c.IA : c.IC), S.b2); text(x, '燈泡 2', P.b2[0] + (S.mode === 's' ? -32 : 0), P.b2[1] - 22, 11, DIM);
    const f = v => v.toFixed(2);
    meter(x, ...P.A, 'A', f(c.IA), 'A', '#c45a2c'); meter(x, ...P.B, 'B', f(c.IB), 'A', '#2f8f83'); meter(x, ...P.C, 'C', f(c.IC), 'A', '#7a5cd6');
    text(x, S.elec ? '● 電子：負極 → 外電路 → 正極' : '● 電流：正極 → 外電路 → 負極', 12, H - 12, 12, S.elec ? NEG : '#b07a10', 'left', true);
  }
  function update() {
    const c = calc();
    $('#cu-info').innerHTML = S.mode === 's'
      ? `串聯：I<sub>A</sub>＝I<sub>B</sub>＝I<sub>C</sub>＝<b>${c.IA.toFixed(2)} A</b>${S.b1 || S.b2 ? '（有燈泡燒壞 → 斷路）' : ''}`
      : `並聯：I<sub>A</sub>（<b>${c.IA.toFixed(2)}</b>）＝ I<sub>B</sub>（${c.IB.toFixed(2)}）＋ I<sub>C</sub>（${c.IC.toFixed(2)}） A`;
    host.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === S.mode));
    host.querySelectorAll('[data-n]').forEach(b => b.classList.toggle('on', Number(b.dataset.n) === S.n));
    host.querySelectorAll('[data-b]').forEach(b => { const on = S['b' + b.dataset.b]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    $('#cu-dir').textContent = S.elec ? '顯示：電子流方向' : '顯示：電流方向'; $('#cu-dir').setAttribute('aria-pressed', String(S.elec)); $('#cu-dir').classList.toggle('on', S.elec);
    kit.check({ ...S, ...c });
    L.kick();
  }
  const L = loop(draw);
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !host.contains(b)) return;
    if (b.dataset.mode) S.mode = b.dataset.mode;
    else if (b.dataset.n) S.n = Number(b.dataset.n);
    else if (b.dataset.b) S['b' + b.dataset.b] = !S['b' + b.dataset.b];
    else if (b.id === 'cu-dir') S.elec = !S.elec;
    else if (b.dataset.a) {
      host.querySelectorAll('#cu-q .btn').forEach(q => q.classList.remove('right', 'wrong'));
      if (b.dataset.a === 's') { b.classList.add('right'); S.quizOk = true; }
      else { b.classList.add('wrong'); $('#cu-out').textContent = b.dataset.a === 'b' ? '✘ 安培計的電阻非常小，直接接在電池兩端等於短路，電表會燒壞！' : '✘ 並聯時電流大多跑進安培計（它的電阻很小），量不到燈泡的電流，還可能燒壞電表。'; }
    } else return;
    update();
  });
  update();
  return () => L.stop();
}

/* ========== 4-3 電池的串並聯與伏特計 ========== */
const VO_MISSIONS = [
  { t: '把 3 顆電池串聯，量到電源電壓 4.5 V', ok: s => s.conn === 's' && s.n === 3 && s.where === 'src' && s.vm === 'p', say: '電池串聯，電壓相加：1.5 × 3 ＝ 4.5 V，燈泡變得更亮。' },
  { t: '把 3 顆電池並聯，量到的電壓還是 1.5 V', ok: s => s.conn === 'p' && s.n === 3 && s.vm === 'p', say: '相同電池並聯，電壓不變；亮度和一顆一樣，但可以用 3 倍久。' },
  { t: '兩個燈泡串聯：分別量燈泡 1、燈泡 2 的電壓', ok: s => s.both, say: '串聯時各燈泡的電壓加起來等於電源電壓：V＝V₁＋V₂。' },
  { t: '試試看把伏特計「串聯」在電路裡會怎樣', ok: s => s.vm === 's', say: '伏特計的電阻非常大，串聯進去電路幾乎沒有電流，燈泡就不亮了。所以伏特計要並聯！' }
];
function voltageDemo(host, done) {
  host.innerHTML = `
    <p>改變電池的數量和接法，用伏特計量電壓。右邊的水塔高度代表電壓（電位差）。</p>${missionHtml(VO_MISSIONS)}
    <div class="demo-two"><div class="demo-stage"><canvas id="vo-cv" aria-label="電池、燈泡與伏特計電路圖"></canvas></div>
      <div class="demo-stage"><canvas id="vo-tank" aria-label="水塔比喻電壓"></canvas></div></div>
    <p class="demo-out" id="vo-info"></p><p class="demo-out" aria-live="polite" id="vo-out"></p>
    <div class="scen" role="group" aria-label="電池"><b style="align-self:center">電池</b>${[1, 2, 3].map(n => `<button class="chip" data-n="${n}">${n} 顆</button>`).join('')}
      <button class="chip" data-conn="s">串聯</button><button class="chip" data-conn="p">並聯</button></div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="燈泡"><b style="align-self:center">燈泡</b><button class="chip" data-k="1">1 個</button><button class="chip" data-k="2">2 個串聯</button></div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="伏特計"><b style="align-self:center">伏特計量</b><button class="chip" data-w="src">電池兩端</button><button class="chip" data-w="l1">燈泡 1</button><button class="chip" data-w="l2">燈泡 2</button></div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="伏特計接法"><b style="align-self:center">接法</b><button class="chip" data-vm="p">和燈泡並聯</button><button class="chip" data-vm="s">串聯在電路裡</button></div>`;
  const W = 300, H = 250, x = pen(host.querySelector('#vo-cv'), W, H), y2 = pen(host.querySelector('#vo-tank'), 200, H), $ = s => host.querySelector(s);
  const S = { n: 1, conn: 's', k: 1, where: 'src', vm: 'p', m1: false, m2: false, both: false };
  const kit = missionKit(host, VO_MISSIONS, '#vo-out', done);
  function calc() {
    const V = S.conn === 's' ? S.n * 1.5 : 1.5;
    const on = S.vm === 'p';
    const each = on ? V / S.k : 0;
    let read;
    if (S.vm === 's') read = V;                                    // 伏特計串聯：幾乎全部電壓在伏特計上
    else read = S.where === 'src' ? V : (S.where === 'l2' && S.k === 1 ? null : each);
    return { V, each, read, I: on ? V / (5 * S.k) : 0, life: S.conn === 'p' ? S.n : 1 };
  }
  function draw(t) {
    const c = calc();
    clear(x, W, H);
    const L = 36, T = 50, Rr = 264, B = 200;
    wire(x, [[L, 100], [L, T], [Rr, T], [Rr, B], [L, B], [L, 150]]);
    // 電池
    x.fillStyle = BG; x.fillRect(L - 30, 90, 60, 70);
    if (S.conn === 's') for (let k = 0; k < S.n; k++) cell(x, L, 104 + k * 18);
    else { for (let k = 0; k < S.n; k++) { const px = L - 16 + k * 16; wire(x, [[px, 96], [px, 100]], LINE, 2); wire(x, [[px, 112], [px, 116]], LINE, 2); x.strokeStyle = LINE; x.lineWidth = 2; x.beginPath(); x.moveTo(px - 6, 103); x.lineTo(px + 6, 103); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(px - 3, 109); x.lineTo(px + 3, 109); x.stroke(); }
      wire(x, [[L - 16, 96], [L - 16 + (S.n - 1) * 16, 96]], LINE, 2); wire(x, [[L - 16, 116], [L - 16 + (S.n - 1) * 16, 116]], LINE, 2); wire(x, [[L, 116], [L, 150]], LINE, 3); }
    text(x, `電源 ${c.V.toFixed(1)} V`, L + 8, 172, 12, DIM, 'left');
    // 燈泡
    const glow = Math.min(1, (c.I * c.I * 5) / 1.4);
    const lp = S.k === 1 ? [[150, T]] : [[120, T], [200, T]];
    lp.forEach(([px, py], k) => { bulb(x, px, py, glow, false); text(x, `燈泡 ${k + 1}`, px, py + 24, 11, DIM); });
    // 伏特計
    const vmPos = [150, 128];
    if (S.vm === 'p') {
      let a, b;
      if (S.where === 'src') { a = [L, T + 12]; b = [L, B - 12]; }
      else { const p = lp[S.where === 'l2' && S.k === 2 ? 1 : 0]; a = [p[0] - 16, T]; b = [p[0] + 16, T]; }
      wire(x, [a, [a[0], vmPos[1] - 26], [vmPos[0] - 15, vmPos[1]]], '#c4413a', 2);
      wire(x, [b, [b[0], vmPos[1] - 26], [vmPos[0] + 15, vmPos[1]]], '#1f3b4d', 2);
      if (S.where === 'l2' && S.k === 1) text(x, '（只有 1 個燈泡）', 150, 238, 11, DIM);
    } else {
      x.fillStyle = BG; x.fillRect(Rr - 6, 110, 12, 40); wire(x, [[Rr, 110], [Rr - 30, 110], [Rr - 30, 150], [Rr, 150]], '#c4413a', 2);
    }
    meter(x, S.vm === 'p' ? vmPos[0] : Rr - 30, S.vm === 'p' ? vmPos[1] : 130, 'V', c.read == null ? '—' : c.read.toFixed(2), 'V', '#c4413a');
    // 水塔
    const z = y2; z.fillStyle = BG; z.fillRect(0, 0, 200, H);
    const hgt = c.V / 4.5 * 150;
    rrect(z, 26, 214 - hgt, 60, hgt, 6, '#cbb79a', '#8a7a6a', 1.5);
    rrect(z, 18, 214 - hgt - 34, 76, 34, 8, '#8fc8e8', '#2f6d8a', 2);
    text(z, '高水位', 56, 214 - hgt - 17, 12, '#1f4a5a', 'center', true);
    rrect(z, 120, 194, 60, 20, 6, '#8fc8e8', '#2f6d8a', 2); text(z, '低水位', 150, 204, 11, '#1f4a5a', 'center', true);
    z.strokeStyle = '#2f6d8a'; z.lineWidth = 5; z.beginPath(); z.moveTo(94, 214 - hgt - 6); z.quadraticCurveTo(116, 214 - hgt - 6, 116, 196); z.stroke();
    if (c.I > 0) for (let k = 0; k < 4; k++) { const u = ((t * (0.4 + c.V * 0.25) + k / 4) % 1); disc(z, 94 + u * 22, 214 - hgt - 6 + u * u * (hgt - 10), 2.5, '#2f8fd8'); }
    z.strokeStyle = '#c4413a'; z.lineWidth = 1.5; z.setLineDash([4, 3]); z.beginPath(); z.moveTo(104, 214 - hgt - 17); z.lineTo(104, 204); z.stroke(); z.setLineDash([]);
    text(z, `水位差 ↔ ${c.V.toFixed(1)} V`, 100, 232, 12, '#c4413a', 'center', true);
    text(z, `可用時間 ×${c.life}`, 100, 18, 12, DIM);
  }
  function update() {
    const c = calc();
    if (S.vm === 'p' && S.k === 2 && S.where === 'l1') S.m1 = true;
    if (S.vm === 'p' && S.k === 2 && S.where === 'l2') S.m2 = true;
    S.both = S.both || (S.m1 && S.m2);
    $('#vo-info').innerHTML = S.vm === 's' ? '伏特計串聯：燈泡<b>不亮</b>，伏特計讀到的幾乎是整個電源電壓。'
      : `電源 <b>${c.V.toFixed(1)} V</b>${S.k === 2 ? `，每個燈泡分到 <b>${c.each.toFixed(2)} V</b>（${c.each.toFixed(2)} ＋ ${c.each.toFixed(2)} ＝ ${c.V.toFixed(1)}）` : ''}　電流 ${c.I.toFixed(2)} A`;
    host.querySelectorAll('[data-n]').forEach(b => b.classList.toggle('on', Number(b.dataset.n) === S.n));
    host.querySelectorAll('[data-conn]').forEach(b => b.classList.toggle('on', b.dataset.conn === S.conn));
    host.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', Number(b.dataset.k) === S.k));
    host.querySelectorAll('[data-w]').forEach(b => b.classList.toggle('on', b.dataset.w === S.where));
    host.querySelectorAll('[data-vm]').forEach(b => b.classList.toggle('on', b.dataset.vm === S.vm));
    kit.check({ ...S, ...c });
    Lp.kick();
  }
  const Lp = loop(draw);
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !host.contains(b)) return;
    if (b.dataset.n) S.n = Number(b.dataset.n);
    else if (b.dataset.conn) S.conn = b.dataset.conn;
    else if (b.dataset.k) { S.k = Number(b.dataset.k); if (S.k === 1 && S.where === 'l2') S.where = 'l1'; }
    else if (b.dataset.w) S.where = b.dataset.w;
    else if (b.dataset.vm) S.vm = b.dataset.vm;
    else return;
    update();
  });
  update();
  return () => Lp.stop();
}

/* ========== 4-4 歐姆定律與電阻 ========== */
const OH_MISSIONS = [
  { t: '同一條電阻線記錄 4 個不同電壓的點，看到通過原點的直線', ok: s => s.line4, say: '電壓和電流成正比，V－I 圖是通過原點的直線：這條線符合歐姆定律。' },
  { t: '長度變 2 倍（其他不變），比較兩條線', ok: s => s.lenPair, say: '長度變 2 倍，電阻也變 2 倍：同樣電壓下電流只剩一半，線更陡。' },
  { t: '截面積變 2 倍（其他不變），比較兩條線', ok: s => s.areaPair, say: '截面積變 2 倍，電阻變一半：電流變 2 倍，線比較平。' },
  { t: '換一種材質（其他不變），比較兩條線', ok: s => s.matPair, say: '鎳鉻絲的電阻比鐵絲大很多，所以電熱器裡用鎳鉻絲。' },
  { t: '換成小燈泡記錄 3 個點，看看是不是直線', ok: s => s.bulb3, say: '燈泡越亮鎢絲越熱、電阻越大，V－I 圖是彎的：非歐姆式導體。' }
];
const MATS = { ni: { n: '鎳鉻絲', rho: 6 }, fe: { n: '鐵絲', rho: 2 } };
function ohmDemo(host, done) {
  host.innerHTML = `
    <p>調整電壓和電阻線，按「📍 記錄這一點」把電壓、電流畫到右邊的 V－I 圖上。</p>${missionHtml(OH_MISSIONS)}
    <div class="demo-two"><div class="demo-stage"><canvas id="oh-cv" aria-label="歐姆定律電路"></canvas></div>
      <div class="demo-stage"><canvas id="oh-g" aria-label="電壓－電流關係圖"></canvas></div></div>
    <p class="demo-out" id="oh-info"></p><p class="demo-out" aria-live="polite" id="oh-out"></p>
    <div class="sliders"><label>電壓 <b id="oh-vv"></b><input type="range" id="oh-v" min="0" max="6" step="0.5" value="3" aria-label="電壓"></label></div>
    <div class="scen" role="group" aria-label="導體"><b style="align-self:center">導體</b><button class="chip" data-t="wire">電阻線</button><button class="chip" data-t="bulb">小燈泡</button></div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="材質"><b style="align-self:center">材質</b>${Object.entries(MATS).map(([k, m]) => `<button class="chip" data-mat="${k}">${m.n}</button>`).join('')}</div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="長度"><b style="align-self:center">長度</b><button class="chip" data-l="1">L</button><button class="chip" data-l="2">2L</button></div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="截面積"><b style="align-self:center">截面積</b><button class="chip" data-a="1">A</button><button class="chip" data-a="2">2A</button></div>
    <div class="row-btns"><button class="btn primary" id="oh-rec">📍 記錄這一點</button><button class="btn" id="oh-clr">清除圖表</button></div>`;
  const W = 300, H = 250, x = pen(host.querySelector('#oh-cv'), W, H), g = pen(host.querySelector('#oh-g'), W, H), $ = s => host.querySelector(s);
  const S = { V: 3, t: 'wire', mat: 'ni', l: 1, a: 1, pts: {} };
  const kit = missionKit(host, OH_MISSIONS, '#oh-out', done);
  const key = () => S.t === 'bulb' ? 'bulb' : `${S.mat}-${S.l}-${S.a}`;
  const Rof = (k, V) => { if (k === 'bulb') return 2 + 1.4 * V; const [m, l, a] = k.split('-'); return MATS[m].rho * Number(l) / Number(a); };
  const label = k => k === 'bulb' ? '小燈泡' : (([m, l, a]) => `${MATS[m].n} ${l === '1' ? 'L' : '2L'}・${a === '1' ? 'A' : '2A'}`)(k.split('-'));
  const COLS = ['#c45a2c', '#2f8f83', '#7a5cd6', '#c4413a', '#2563c9', '#a07818', '#3a7d2c', '#8a3a7a', '#e07a20'];
  const colOf = k => COLS[Object.keys(S.pts).indexOf(k) % COLS.length];
  function draw(t) {
    const k = key(), R = Rof(k, S.V), I = S.V / R;
    clear(x, W, H);
    const L = 40, T = 46, Rr = 262, B = 196;
    wire(x, [[L, 110], [L, T], [Rr, T], [Rr, B], [L, B], [L, 140]]);
    x.fillStyle = BG; x.fillRect(L - 16, 104, 32, 42); cell(x, L, 118); cell(x, L, 134);
    text(x, `${S.V.toFixed(1)} V`, L + 22, 158, 12, DIM, 'left');
    if (k === 'bulb') bulb(x, 150, T, Math.min(1, I * S.V / 3), false);
    else {    // 畫電阻線：越長越寬，越粗越厚
      const len = 60 * S.l, th = 4 * S.a + 2;
      x.fillStyle = BG; x.fillRect(150 - len / 2 - 2, T - 14, len + 4, 28);
      x.strokeStyle = S.mat === 'ni' ? '#8a8f99' : '#6b5a4a'; x.lineWidth = th; x.beginPath();
      for (let u = 0; u <= len; u += 2) { const px = 150 - len / 2 + u, py = T + Math.sin(u / 4) * 7; u ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
      text(x, label(k), 150, T + 24, 12, DIM);
    }
    meter(x, 150, 120, 'V', S.V.toFixed(1), 'V', '#c4413a'); wire(x, [[150 - 15, 120], [100, 120], [100, T]], '#c4413a', 1.5); wire(x, [[150 + 15, 120], [200, 120], [200, T]], '#c4413a', 1.5);
    meter(x, Rr, 150, 'A', I.toFixed(2), 'A', '#2f8f83');
    if (I > 0) for (let u0 = 0; u0 < 1; u0 += 0.1) { const u = (u0 + t * I * 0.15) % 1; const per = 2 * (Rr - L) + 2 * (B - T); let d = u * per, px, py; if (d < Rr - L) { px = L + d; py = T; } else if ((d -= Rr - L) < B - T) { px = Rr; py = T + d; } else if ((d -= B - T) < Rr - L) { px = Rr - d; py = B; } else { d -= Rr - L; px = L; py = B - d; } disc(x, px, py, 2.6, GOLD); }
    // V－I 圖（縱軸 V、橫軸 I）
    const gx = 40, gy = 210, gw = 240, gh = 180, Imax = 3, Vmax = 6;
    g.fillStyle = BG; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#e3d8c8'; g.lineWidth = 1;
    for (let k2 = 1; k2 <= 6; k2++) { g.beginPath(); g.moveTo(gx, gy - k2 / Vmax * gh); g.lineTo(gx + gw, gy - k2 / Vmax * gh); g.stroke(); }
    for (let k2 = 1; k2 <= 6; k2++) { g.beginPath(); g.moveTo(gx + k2 / 6 * gw, gy); g.lineTo(gx + k2 / 6 * gw, gy - gh); g.stroke(); }
    g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.moveTo(gx, gy - gh - 6); g.lineTo(gx, gy); g.lineTo(gx + gw + 6, gy); g.stroke();
    text(g, '電壓 V（伏特）', gx + 4, 14, 11, DIM, 'left'); text(g, '電流 I（安培）', gx + gw, gy + 22, 11, DIM, 'right');
    for (let k2 = 0; k2 <= 6; k2 += 2) text(g, String(k2), gx - 8, gy - k2 / Vmax * gh, 10, DIM, 'right');
    for (let k2 = 0; k2 <= 3; k2++) text(g, String(k2), gx + k2 / Imax * gw, gy + 10, 10, DIM);
    Object.entries(S.pts).forEach(([k2, arr]) => {
      const c = colOf(k2), sorted = arr.slice().sort((p, q) => p.V - q.V);
      if (sorted.length >= 2) { g.strokeStyle = c; g.lineWidth = 2; g.setLineDash(k2 === 'bulb' ? [] : [5, 4]); g.beginPath(); g.moveTo(gx, gy); sorted.forEach(p => g.lineTo(gx + Math.min(p.I, Imax) / Imax * gw, gy - p.V / Vmax * gh)); g.stroke(); g.setLineDash([]); }
      sorted.forEach(p => disc(g, gx + Math.min(p.I, Imax) / Imax * gw, gy - p.V / Vmax * gh, 4, c));
    });
    let ly = 30; Object.keys(S.pts).slice(-4).forEach(k2 => { disc(g, gx + 14, ly, 4, colOf(k2)); text(g, label(k2), gx + 22, ly, 11, INK, 'left'); ly += 15; });
  }
  function update() {
    const k = key(), R = Rof(k, S.V), I = S.V / R;
    $('#oh-vv').textContent = `${S.V.toFixed(1)} V`;
    $('#oh-info').innerHTML = `電壓 <b>${S.V.toFixed(1)} V</b> ÷ 電流 <b>${I.toFixed(2)} A</b> ＝ 電阻 <b>${R.toFixed(1)} Ω</b>${k === 'bulb' ? '（燈泡越亮越熱，電阻會變大）' : ''}`;
    host.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === S.t));
    host.querySelectorAll('[data-mat]').forEach(b => { b.classList.toggle('on', b.dataset.mat === S.mat); b.disabled = S.t === 'bulb'; });
    host.querySelectorAll('[data-l]').forEach(b => { b.classList.toggle('on', Number(b.dataset.l) === S.l); b.disabled = S.t === 'bulb'; });
    host.querySelectorAll('[data-a]').forEach(b => { b.classList.toggle('on', Number(b.dataset.a) === S.a); b.disabled = S.t === 'bulb'; });
    // 任務判斷：看已經記錄的線
    const has = k2 => (S.pts[k2] || []).length >= 2;
    const wires = Object.keys(S.pts).filter(k2 => k2 !== 'bulb' && has(k2)).map(k2 => k2.split('-'));
    const pair = (i) => wires.some(a => wires.some(b => a !== b && a.every((v, j) => j === i ? v !== b[j] : v === b[j])));
    kit.check({
      line4: Object.entries(S.pts).some(([k2, arr]) => k2 !== 'bulb' && new Set(arr.filter(p => p.V > 0).map(p => p.V)).size >= 4),
      matPair: pair(0), lenPair: pair(1), areaPair: pair(2),
      bulb3: new Set((S.pts.bulb || []).filter(p => p.V > 0).map(p => p.V)).size >= 3
    });
    Lp.kick();
  }
  const Lp = loop(draw);
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !host.contains(b) || b.disabled) return;
    if (b.dataset.t) S.t = b.dataset.t;
    else if (b.dataset.mat) S.mat = b.dataset.mat;
    else if (b.dataset.l) S.l = Number(b.dataset.l);
    else if (b.dataset.a) S.a = Number(b.dataset.a);
    else if (b.id === 'oh-rec') {
      const k = key(), R = Rof(k, S.V), arr = S.pts[k] = S.pts[k] || [];
      if (S.V === 0) { $('#oh-out').textContent = '電壓是 0 時電流也是 0（原點）。調高電壓再記錄。'; return; }
      if (!arr.some(p => p.V === S.V)) arr.push({ V: S.V, I: S.V / R });
      $('#oh-out').textContent = `記錄：${label(k)}　${S.V.toFixed(1)} V、${(S.V / R).toFixed(2)} A`;
    } else if (b.id === 'oh-clr') { S.pts = {}; }
    else return;
    update();
  });
  $('#oh-v').addEventListener('input', e => { S.V = Number(e.target.value); update(); });
  update();
  return () => Lp.stop();
}

export const DEMOS = {
  static: { title: '摩擦起電與驗電器', fn: staticDemo },
  current: { title: '串聯、並聯與電流計', fn: currentDemo },
  voltage: { title: '電池串並聯與伏特計', fn: voltageDemo },
  ohm: { title: '歐姆定律實驗室', fn: ohmDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
