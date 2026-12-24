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

/* ========== 1-1 上皿天平：歸零、放砝碼、稱量紙 ========== */
const WT = [50, 20, 20, 10, 5, 2, 2, 1, 0.5, 0.2, 0.2, 0.1];      // 公克
const wName = w => w >= 1 ? `${w} g` : `${w * 1000} mg`;
const OBJ = { none: ['空盤', 0], eraser: ['橡皮擦', 23.6], tape: ['立可帶', 17.3] };
const BA_MISSIONS = [
  { t: '兩盤都空的時候，調整校準螺絲，把天平歸零', ok: s => s.zero, say: '指針指在正中央，歸零完成！指針偏哪邊，就是哪邊比較重。' },
  { t: '秤出橡皮擦的質量', ok: s => s.done.eraser, say: '20＋2＋1 g，再加 500 mg＋100 mg，合起來是 23.6 g。' },
  { t: '秤出立可帶的質量', ok: s => s.done.tape, say: '10＋5＋2 g，再加 200 mg＋100 mg，合起來是 17.3 g。' },
  { t: '準備秤藥品：放上稱量紙，再歸零一次', ok: s => s.done.paper, say: '紙也有質量，所以放好紙以後要再歸零，這樣才不會算到紙。' },
  { t: '回答：為什麼要用砝碼夾拿砝碼？', ok: s => s.ans, say: '手上的汗和油會讓砝碼生鏽，質量就不準了。' }
];
function balanceDemo(host, done) {
  host.innerHTML = `
    <p>左盤放物體，右盤放砝碼。先把天平歸零，再點砝碼放上去或拿下來。</p>${missionHtml(BA_MISSIONS)}
    <div class="demo-stage"><canvas id="ba-cv" aria-label="上皿天平，指針會偏向比較重的一邊"></canvas></div>
    <p class="demo-out" id="ba-info"></p><p class="demo-out" aria-live="polite" id="ba-out"></p>
    <div class="scen" role="group" aria-label="校準螺絲"><b style="align-self:center">校準螺絲</b><button class="chip" data-z="0.2">左邊向外</button><button class="chip" data-z="-0.2">左邊向內</button><button class="chip" data-z="0.2" data-r="1">右邊向內</button><button class="chip" data-z="-0.2" data-r="1">右邊向外</button></div>
    <div class="scen" role="group" aria-label="左盤放什麼" style="margin-top:6px"><b style="align-self:center">左盤</b>${Object.entries(OBJ).map(([k, o]) => `<button class="chip" data-obj="${k}">${o[0]}</button>`).join('')}<button class="chip" id="ba-paper">稱量紙</button></div>
    <div class="scen" role="group" aria-label="右盤的砝碼" style="margin-top:6px"><b style="align-self:center">砝碼</b>${WT.map((w, k) => `<button class="chip" data-w="${k}">${wName(w)}</button>`).join('')}</div>
    <div class="row-btns"><button class="btn" id="ba-clear">砝碼全部拿下來</button></div>
    <p style="margin:10px 0 4px"><b>為什麼要用砝碼夾拿砝碼？</b></p>
    <div class="scen" role="group" aria-label="選原因"><button class="chip" data-a="heavy">砝碼太重</button><button class="chip" data-a="rust">避免砝碼生鏽</button><button class="chip" data-a="hot">砝碼很燙</button></div>`;
  const W = 380, H = 262, x = pen(host.querySelector('#ba-cv'), W, H), $ = s => host.querySelector(s);
  const S = { off: -0.6, obj: 'none', paper: false, on: WT.map(() => false), zero: false, done: {}, ans: false }; let th = 0;      // off：校準螺絲的影響（公克，正的＝左邊變重）
  const kit = missionKit(host, BA_MISSIONS, '#ba-out', done);
  const sumW = () => Math.round(WT.reduce((a, w, k) => a + (S.on[k] ? w : 0), 0) * 10) / 10;
  const diff = () => Math.round((OBJ[S.obj][1] + (S.paper ? 0.4 : 0) + S.off - sumW()) * 10) / 10;      // 正的＝左邊重
  function draw() {
    const d = diff(), goal = d ? Math.sign(d) * Math.min(0.17, 0.035 + Math.abs(d) * 0.012) : 0; th = prefersReduced() ? goal : th + (goal - th) * 0.09;
    clear(x, W, H); x.fillStyle = '#f1e3cd'; x.fillRect(0, 226, W, 36);
    rrect(x, 74, 204, 232, 26, 7, '#8a5a34'); rrect(x, 88, 196, 204, 10, 4, '#a9764a'); spill(x, [[182, 196], [198, 196], [194, 104], [186, 104]], '#d8a531');
    // 刻度盤
    x.fillStyle = '#fffdf2'; x.strokeStyle = '#8a5a34'; x.lineWidth = 2; x.beginPath(); x.moveTo(190, 116); x.arc(190, 116, 92, -Math.PI / 2 - 0.62, -Math.PI / 2 + 0.62); x.closePath(); x.fill(); x.stroke();
    for (let k = -10; k <= 10; k++) { const a = -Math.PI / 2 + k * 0.052, r1 = k % 5 ? 80 : 74; x.strokeStyle = k ? INK : RED; x.lineWidth = k ? 1.4 : 3; x.beginPath(); x.moveTo(190 + Math.cos(a) * 88, 116 + Math.sin(a) * 88); x.lineTo(190 + Math.cos(a) * r1, 116 + Math.sin(a) * r1); x.stroke(); }
    // 橫桿（左邊重，左邊往下；指針偏左）
    const L = 122, lx = 190 - Math.cos(th) * L, ly = 116 + Math.sin(th) * L, rx = 190 + Math.cos(th) * L, ry = 116 - Math.sin(th) * L;
    path(x, [[lx, ly], [rx, ry]], '#d8a531', 8); [[lx, ly, -1], [rx, ry, 1]].forEach(([px, py, s]) => { path(x, [[px, py], [px + s * 18, py - s * Math.sin(th) * 18]], '#b8862a', 4); const off = clamp(S.off, -1.6, 1.6) * 3; rrect(x, px + s * 9 - 4 + (s < 0 ? -off : -off) * 0.8, py - 7, 8, 14, 2, '#39424e'); });
    path(x, [[190, 116], [190 - Math.sin(th * 2.6) * 78, 116 - Math.cos(th * 2.6) * 78]], RED, 3); disc(x, 190, 116, 7, '#8a5a34');
    const pan = (px, py) => { path(x, [[px, py], [px, py - 14]], '#b8862a', 4); spill(x, [[px - 46, py - 24], [px + 46, py - 24], [px + 30, py - 13], [px - 30, py - 13]], '#cfd6dd'); path(x, [[px - 46, py - 24], [px + 46, py - 24]], '#8d99a6', 2); return py - 25; };
    const yl = pan(lx, ly), yr = pan(rx, ry);
    if (S.paper) { x.fillStyle = '#fff'; x.strokeStyle = '#b9c2cc'; x.lineWidth = 1; x.beginPath(); x.moveTo(lx - 36, yl - 5); x.lineTo(lx - 28, yl); x.lineTo(lx + 28, yl); x.lineTo(lx + 36, yl - 5); x.lineTo(lx + 28, yl - 2); x.lineTo(lx - 28, yl - 2); x.closePath(); x.fill(); x.stroke(); }
    if (S.obj === 'eraser') { rrect(x, lx - 26, yl - 22, 52, 21, 4, '#fff', '#8d99a6', 1.4); rrect(x, lx - 8, yl - 22, 34, 21, 3, '#2e86ab'); } else if (S.obj === 'tape') { rrect(x, lx - 25, yl - 27, 40, 26, 11, '#e88fb0', '#a34a70', 1.4); disc(x, lx - 6, yl - 14, 7, '#fff'); spill(x, [[lx + 13, yl - 9], [lx + 30, yl - 3], [lx + 13, yl - 2]], '#fff4d1'); }
    const on = WT.filter((w, k) => S.on[k]).sort((a, b) => b - a), tot = on.reduce((a, w) => a + (w >= 1 ? 7 + Math.cbrt(w) * 3.4 : 8), 0); let px = rx - tot / 2;
    on.forEach(w => { if (w >= 1) { const r = 7 + Math.cbrt(w) * 3.4, h = 10 + Math.cbrt(w) * 5.4; rrect(x, px + 0.6, yr - h, r - 1.2, h, 2, '#d8a531', '#8a6414', 1); rrect(x, px + r * 0.28, yr - h - 5, r * 0.44, 5, 2, '#d8a531', '#8a6414', 1); px += r; } else { spill(x, [[px + 1, yr], [px + 7, yr], [px + 7, yr - 5], [px + 4, yr - 7], [px + 1, yr - 5]], '#aab4bf'); px += 8; } });
    text(x, '左盤：物體', 58, 246, 13, INK, 'center', true); text(x, '右盤：砝碼', 322, 246, 13, INK, 'center', true);
    text(x, d ? `指針偏${d > 0 ? '左' : '右'}` : '平衡', 190, 14, 14, d ? RED : OK, 'center', true);
  }
  function update() {
    const d = diff(), empty = S.obj === 'none' && !sumW();
    if (empty && !d) { if (S.paper) S.done.paper = true; else S.zero = true; }
    const zeroNow = Math.abs(S.off + (S.paper ? 0.4 : 0)) < 0.05;
    if (S.obj !== 'none' && !d && zeroNow) S.done[S.obj] = true;
    const mg = WT.filter((w, k) => S.on[k] && w < 1).reduce((a, w) => a + w * 1000, 0), g = WT.filter((w, k) => S.on[k] && w >= 1).reduce((a, w) => a + w, 0);
    let m;
    if (empty) m = d ? `還沒放東西，指針就偏${d > 0 ? '左' : '右'}，表示<b>${d > 0 ? '左' : '右'}邊比較重</b>。請調整校準螺絲。` : `已經<b>歸零</b>${S.paper ? '（連同稱量紙）' : ''}，可以開始秤了。`;
    else if (!zeroNow) m = '⚠️ 這台天平<b>還沒歸零</b>，秤出來會不準。先把東西拿下來，調整校準螺絲。';
    else m = d ? (d > 0 ? '左邊比較重，<b>再加一點砝碼</b>。' : '右邊太重了，<b>換小一號的砝碼</b>。') : `平衡了！${S.obj === 'none' ? '' : OBJ[S.obj][0] + '的'}質量是 <b>${sumW().toFixed(1)} g</b>。`;
    $('#ba-info').innerHTML = `${m}<br>右盤砝碼：${g} g${mg ? `＋${Math.round(mg)} mg` : ''}＝<b>${sumW().toFixed(1)} g</b>`;
    host.querySelectorAll('[data-obj]').forEach(b => setOn(b, b.dataset.obj === S.obj)); host.querySelectorAll('[data-w]').forEach(b => setOn(b, S.on[+b.dataset.w])); setOn($('#ba-paper'), S.paper);
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.z) { if (S.obj !== 'none' || sumW()) { $('#ba-out').textContent = '✘ 盤子上有東西時不能歸零。先把物體和砝碼拿下來。'; return; } S.off = clamp(Math.round((S.off + +b.dataset.z) * 10) / 10, -1.6, 1.6); }
    else if (b.dataset.obj) S.obj = b.dataset.obj;
    else if (b.dataset.w) S.on[+b.dataset.w] = !S.on[+b.dataset.w];
    else if (b.id === 'ba-paper') S.paper = !S.paper;
    else if (b.id === 'ba-clear') S.on.fill(false);
    else return;
    update();
  });
  ask(host, '#ba-out', 'a', 'rust', () => { S.ans = true; }, '再想想：手上有汗和油，碰到金屬會發生什麼事？', update);
  update();
  return () => L.stop();
}

/* ========== 1-2 量鐵釘：最小刻度、準確值、估計值、平均值 ========== */
const NAIL = 6.37, DATA5 = [19.13, 19.15, 19.17, 29.00, 19.18];
const RU_MISSIONS = [
  { t: '用甲尺（最小刻度 1 公分）量鐵釘，輸入讀數', ok: s => s.done.a, say: '準確值是 6，再估一位。你估的和別人差一點點，都很正常。' },
  { t: '用乙尺（最小刻度 0.1 公分）量鐵釘，輸入讀數', ok: s => s.done.b, say: '準確值是 6.3，再估一位。最小刻度越小，結果越準確。' },
  { t: '換成斷掉的尺，從 2 公分開始量，算出鐵釘的長度', ok: s => s.done.c, say: '長度＝末端讀數－起點讀數，不是從 0 開始也量得出來。' },
  { t: '五次測量中，找出明顯有錯的數據，把它刪掉', ok: s => s.cut === 3, say: '29.00 差太多，先刪掉。剩下四個的平均是 19.16 公分。' },
  { t: '回答：量得 1.862 公尺，這把尺的最小刻度是多少？', ok: s => s.ans, say: '倒數第二位的 6 在 0.01 公尺的位置，也就是 1 公分。' }
];
function rulerDemo(host, done) {
  host.innerHTML = `
    <p>拖動紅線對齊鐵釘的尖端，讀出刻度，再估一位，把鐵釘的長度填進來。</p>${missionHtml(RU_MISSIONS)}
    <div class="demo-stage"><canvas id="ru-cv" aria-label="鐵釘、直尺和放大鏡"></canvas></div>
    <p class="demo-out" aria-live="polite" id="ru-out"></p>
    <div class="scen" role="group" aria-label="選一把尺"><button class="chip" data-r="a">甲尺 1 公分</button><button class="chip" data-r="b">乙尺 0.1 公分</button><button class="chip" data-r="c">斷掉的乙尺</button></div>
    <div class="sliders"><label>紅線的位置<input type="range" id="ru-x" min="0" max="10" step="0.01" value="4.5" aria-label="移動紅線"></label></div>
    <form class="row-btns" id="ru-f"><label style="display:flex;gap:6px;align-items:center;flex:1">鐵釘長 <input class="search-in" id="ru-in" inputmode="decimal" autocomplete="off" style="flex:1;min-width:80px;margin:0" aria-label="鐵釘的長度，單位公分"> 公分</label><button class="btn primary">送出讀數</button></form>
    <p style="margin:12px 0 4px"><b>五個人量課本寬度，哪一個數據要先刪掉？</b></p>
    <div class="scen" role="group" aria-label="點要刪掉的數據">${DATA5.map((v, k) => `<button class="chip" data-cut="${k}">${v.toFixed(2)}</button>`).join('')}</div><p class="demo-out" id="ru-avg"></p>
    <p style="margin:10px 0 4px"><b>量得 1.862 公尺，尺的最小刻度是多少？</b></p>
    <div class="scen" role="group" aria-label="選最小刻度">${[['m', '1 公尺'], ['cm', '1 公分'], ['mm', '1 毫米']].map(([v, n]) => `<button class="chip" data-a="${v}">${n}</button>`).join('')}</div>`;
  const W = 380, H = 250, x = pen(host.querySelector('#ru-cv'), W, H), $ = s => host.querySelector(s);
  const S = { r: 'a', p: 4.5, done: {}, cut: -1, ans: false }, kit = missionKit(host, RU_MISSIONS, '#ru-out', done);
  const X0 = 24, U = 33.2, st = () => S.r === 'c' ? 2 : 0, X = v => X0 + v * U;
  function scale(cx, fx, top, h, k, fine, nums) {      // fx：把公分換成畫面座標
    for (let v = 0; v <= 100; v++) { const c = v / 10; if ((!fine && v % 10) || (S.r === 'c' && v < 17)) continue; const px = fx(c); x.strokeStyle = INK; x.lineWidth = (v % 10 ? 1 : 1.8) * k; x.beginPath(); x.moveTo(px, top); x.lineTo(px, top + h * (v % 10 ? (v % 5 ? 0.45 : 0.66) : 1)); x.stroke(); if (nums && v % 10 === 0) text(x, c, px, top + h + 10 * k, 13 * k, INK, 'center', true); }
  }
  function nail(x0, x1, y, k) { x.fillStyle = '#7b8794'; x.fillRect(x0 + 4 * k, y - 4 * k, x1 - x0 - 16 * k, 8 * k); spill(x, [[x1 - 12 * k, y - 4 * k], [x1, y], [x1 - 12 * k, y + 4 * k]], '#7b8794'); rrect(x, x0, y - 11 * k, 5 * k, 22 * k, 1.5 * k, '#56616d'); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(x0 + 6 * k, y - 2.6 * k, x1 - x0 - 20 * k, 1.8 * k); }
  function draw() {
    clear(x, W, H); const a = st(), fine = S.r !== 'a', yR = 186;
    if (S.r === 'c') { spill(x, [[X(1.72), yR], [X(1.9), yR + 12], [X(1.68), yR + 26], [X(1.86), yR + 46], [W - 12, yR + 46], [W - 12, yR]], '#ffdf85'); } else rrect(x, 8, yR, W - 16, 46, 5, '#ffdf85', '#c99a2e', 1.5);
    scale(0, X, yR, 18, 1, fine, true); text(x, 'cm', W - 18, yR + 38, 11, DIM); nail(X(a), X(a + NAIL), yR - 13, 1);
    x.strokeStyle = RED; x.lineWidth = 1.6; x.beginPath(); x.moveTo(X(S.p), yR - 34); x.lineTo(X(S.p), yR + 46); x.stroke();
    if (a) { x.setLineDash([3, 3]); x.strokeStyle = BLUE; x.beginPath(); x.moveTo(X(a), yR - 34); x.lineTo(X(a), yR + 20); x.stroke(); x.setLineDash([]); }
    // 放大鏡：紅線附近放大
    const cx = 190, cy = 74, R = 68, z = fine ? 8 : 1.7, fx = v => cx + (v - S.p) * U * z; x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.clip(); x.fillStyle = '#eef8ff'; x.fillRect(cx - R, cy - R, R * 2, R * 2); x.fillStyle = '#ffdf85'; x.fillRect(cx - R, cy + 4, R * 2, R); scale(0, fx, cy + 4, 34, 1.5, fine, !fine);
    if (fine) for (let v = 0; v <= 100; v++) { const px = fx(v / 10); if (Math.abs(px - cx) < R) text(x, (v / 10).toFixed(1), px, cy + 50, 10.5, v % 10 ? DIM : INK, 'center', !(v % 10)); }
    const tip = fx(a + NAIL); if (tip > cx - R - 60) { spill(x, [[tip - 40, cy - 28], [tip, cy - 12], [tip - 40, cy + 2]], '#7b8794'); x.fillStyle = '#7b8794'; x.fillRect(fx(a), cy - 28, Math.max(0, tip - 40 - fx(a)), 30); }
    x.strokeStyle = RED; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy - R); x.lineTo(cx, cy + R); x.stroke(); x.restore(); x.strokeStyle = '#39424e'; x.lineWidth = 6; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.stroke(); path(x, [[cx + 50, cy + 50], [cx + 74, cy + 72]], '#8a5a34', 9);
    text(x, '放大鏡', 312, 30, 13, INK, 'center', true); text(x, '跟著紅線走', 312, 48, 12, DIM); text(x, S.r === 'a' ? '最小刻度 1 公分' : '最小刻度 0.1 公分', 58, 30, 12.5, INK, 'center', true); if (a) text(x, `起點在 ${a}.00`, 58, 48, 12, BLUE, 'center', true);
  }
  const say = s => { $('#ru-out').textContent = s; };
  function update() {
    host.querySelectorAll('[data-r]').forEach(b => setOn(b, b.dataset.r === S.r)); host.querySelectorAll('[data-cut]').forEach(b => { const on = +b.dataset.cut === S.cut; setOn(b, on); b.style.textDecoration = on ? 'line-through' : ''; });
    const left = DATA5.filter((v, k) => k !== S.cut), av = left.reduce((a, v) => a + v, 0) / left.length; $('#ru-avg').innerHTML = S.cut < 0 ? `五個直接平均：<b>${av.toFixed(2)} 公分</b>。合理嗎？` : `刪掉 ${DATA5[S.cut].toFixed(2)} 之後，平均是 <b>${av.toFixed(2)} 公分</b>。${S.cut === 3 ? '' : '看看剩下的數據，還有沒有差很多的？'}`;
    kit.check(S); draw();
  }
  $('#ru-x').addEventListener('input', e => { S.p = +e.target.value; draw(); });
  $('#ru-f').addEventListener('submit', e => {
    e.preventDefault(); const raw = $('#ru-in').value.trim().replace(/[０-９．]/g, c => c === '．' ? '.' : String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/\s*(cm|公分)$/, ''); if (!/^\d+(\.\d+)?$/.test(raw)) { say('✘ 請輸入數字，例如 5.2。'); return; }
    const need = S.r === 'a' ? 1 : 2, dg = (raw.split('.')[1] || '').length, v = +raw, tol = S.r === 'a' ? 0.25 : 0.035;
    if (S.r === 'c' && Math.abs(v - 8.37) <= tol) { say('✘ 這是末端的讀數。鐵釘從 2.00 公分開始，要再減掉 2.00。'); return; }
    if (dg < need) { say(`✘ 少了估計值。最小刻度是 ${S.r === 'a' ? '1' : '0.1'} 公分，要再往下估一位，寫到小數第 ${need === 1 ? '一' : '二'}位。`); return; }
    if (dg > need) { say(`✘ 估計值只能有一位。這把尺只能寫到小數第 ${need === 1 ? '一' : '二'}位。`); return; }
    if (Math.abs(v - NAIL) > tol) { say('✘ 差太多了。把紅線移到鐵釘的尖端，用放大鏡再看一次。'); return; }
    S.done[S.r] = true; say(`✔ ${raw} 公分：準確值 ${need === 1 ? Math.floor(v) : (Math.floor(v * 10 + 1e-6) / 10).toFixed(1)}，估計值是最後一位 ${raw.slice(-1)}。`); $('#ru-in').value = ''; update();
  });
  host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.r) { S.r = b.dataset.r; $('#ru-in').value = ''; } else if (b.dataset.cut) S.cut = S.cut === +b.dataset.cut ? -1 : +b.dataset.cut; else return; update(); });
  ask(host, '#ru-out', 'a', 'cm', () => { S.ans = true; }, '再想想：最後一位 2 是估計值，倒數第二位的 6 在哪一個單位？', update);
  update();
  return () => {};
}

/* ========== 1-3 量筒：視線、排水法、重錘法、飽和溶液法 ========== */
const V0 = 40, VO = { none: ['不放', 0], stone: ['小石頭', 18], ball: ['乒乓球', 33], salt: ['食鹽 10 g', 4.6] }, SINK = 10;
const VO_MISSIONS = [
  { t: '調整眼睛的高度，讓視線和液面中央的最低點一樣高', ok: s => s.done.eye, say: '平視才準。從上往下看會偏大，從下往上看會偏小。' },
  { t: '用排水法量出小石頭的體積', ok: s => s.done.stone, say: '58.0－40.0＝18.0 cm³，石頭要完全沉在水裡。' },
  { t: '乒乓球會浮起來！想辦法量出它的體積', ok: s => s.done.ball, say: '用重物把它拉到水裡：83.0－50.0＝33.0 cm³。要扣掉重物的那一次。' },
  { t: '食鹽會溶在水裡！換一種液體，量出它的體積', ok: s => s.done.salt, say: '飽和食鹽水溶不下更多食鹽，所以食鹽保持固體，量得出 4.6 cm³。' },
  { t: '回答：1.5 公升是多少立方公分？', ok: s => s.ans, say: '1 公升＝1000 毫升＝1000 立方公分。' }
];
function volumeDemo(host, done) {
  host.innerHTML = `
    <p>量筒裡先裝了 40.0 mL 的液體。放東西進去，看液面升高多少。</p>${missionHtml(VO_MISSIONS)}
    <div class="demo-stage"><canvas id="vo-cv" aria-label="量筒、液面和觀察者的眼睛"></canvas></div>
    <p class="demo-out" id="vo-info"></p><p class="demo-out" aria-live="polite" id="vo-out"></p>
    <div class="sliders"><label>眼睛的高度<input type="range" id="vo-eye" min="-3" max="3" step="1" value="2" aria-label="眼睛的高度"></label></div>
    <div class="scen" role="group" aria-label="量筒裡的液體"><b style="align-self:center">液體</b><button class="chip" data-l="0">水</button><button class="chip" data-l="1">飽和食鹽水</button></div>
    <div class="scen" role="group" aria-label="放進去的東西" style="margin-top:6px"><b style="align-self:center">放入</b>${Object.entries(VO).map(([k, o]) => `<button class="chip" data-o="${k}">${o[0]}</button>`).join('')}<button class="chip" id="vo-sink">綁上重物</button></div>
    <p style="margin:10px 0 4px"><b>1.5 公升是多少立方公分？</b></p>
    <div class="scen" role="group" aria-label="選答案">${['15', '150', '1500'].map(v => `<button class="chip" data-a="${v}">${v} cm³</button>`).join('')}</div>`;
  const W = 380, H = 330, x = pen(host.querySelector('#vo-cv'), W, H), $ = s => host.querySelector(s);
  const S = { eye: 2, sat: 0, o: 'none', sink: false, done: {}, ans: false }, kit = missionKit(host, VO_MISSIONS, '#vo-out', done); let lv = V0;
  const level = () => V0 + (S.sink ? SINK : 0) + (S.o === 'stone' ? 18 : S.o === 'ball' ? (S.sink ? 33 : S.sat ? 2.3 : 2.7) : S.o === 'salt' ? (S.sat ? 4.6 : 1.8) : 0);
  const Y = v => 300 - v * 2.7;
  function draw(t) {
    const goal = level(); lv = prefersReduced() || Math.abs(goal - lv) < 0.05 ? goal : lv + (goal - lv) * 0.08; const y = Y(lv), cx = 118, hw = 34;
    clear(x, W, H); x.fillStyle = '#f1e3cd'; x.fillRect(0, 312, W, 18); rrect(x, cx - 56, 300, 112, 13, 5, '#4a5d8f');
    x.fillStyle = S.sat ? 'rgba(120,175,205,.6)' : 'rgba(58,167,214,.5)'; x.beginPath(); x.moveTo(cx - hw, y - 6); x.quadraticCurveTo(cx, y + 6, cx + hw, y - 6); x.lineTo(cx + hw, 300); x.lineTo(cx - hw, 300); x.closePath(); x.fill(); x.strokeStyle = '#1b6f9c'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - hw, y - 6); x.quadraticCurveTo(cx, y + 6, cx + hw, y - 6); x.stroke();
    // 裡面的東西
    const bob = prefersReduced() ? 0 : Math.sin(t * 2) * 1.5;
    if (S.sink) { rrect(x, cx + 4, 276, 22, 22, 3, '#d8a531', '#8a6414', 1.4); if (S.o === 'ball') path(x, [[cx + 15, 276], [cx, 262]], '#7b5a2a', 1.6); }
    if (S.o === 'stone') { spill(x, [[cx - 28, 298], [cx - 30, 280], [cx - 18, 262], [cx - 2, 264], [cx + 3, 282], [cx - 2, 298]], '#7f868f'); spill(x, [[cx - 24, 282], [cx - 16, 267], [cx - 5, 270], [cx - 12, 282]], '#a4abb4'); }
    if (S.o === 'ball') { const by = S.sink ? 246 : y - 14 + bob; disc(x, cx - 2, by, 17, '#fff'); x.strokeStyle = '#e07a1f'; x.lineWidth = 1.6; x.beginPath(); x.arc(cx - 2, by, 17, 0, TAU); x.stroke(); }
    if (S.o === 'salt') { if (S.sat) { spill(x, [[cx - 30, 299], [cx - 12, 288], [cx + (S.sink ? 0 : 8), 287], [cx + (S.sink ? 3 : 30), 299]], '#fff'); for (let k = 0; k < 14; k++) disc(x, cx - 24 + hash(k) * (S.sink ? 24 : 46), 291 + hash(k + 9) * 7, 1.2, '#b9c6d2'); } else for (let k = 0; k < 16; k++) { x.globalAlpha = 0.5; disc(x, cx - 28 + hash(k) * 56, y + 14 + hash(k + 40) * (280 - y), 1.6, '#fff'); x.globalAlpha = 1; } }
    // 量筒與刻度
    x.strokeStyle = '#6d8296'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - hw - 6, 18); x.lineTo(cx - hw, 24); x.lineTo(cx - hw, 300); x.lineTo(cx + hw, 300); x.lineTo(cx + hw, 24); x.lineTo(cx + hw + 4, 20); x.stroke();
    for (let v = 5; v <= 100; v++) { const yy = Y(v), l = v % 10 ? (v % 5 ? 8 : 13) : 20; x.strokeStyle = '#33424e'; x.lineWidth = v % 10 ? 0.8 : 1.6; x.beginPath(); x.moveTo(cx + hw, yy); x.lineTo(cx + hw - l, yy); x.stroke(); if (v % 10 === 0) text(x, v, cx - hw - 8, yy, 12, INK, 'right', true); } text(x, 'mL', cx - hw - 10, 12, 12, DIM, 'right');
    // 眼睛與視線
    const ex = 300, ey = y - S.eye * 26, err = S.eye * 1.2, yr = Y(lv + err), ok = S.eye === 0; x.setLineDash([6, 4]); x.strokeStyle = ok ? OK : RED; x.lineWidth = 2; x.beginPath(); x.moveTo(ex - 16, ey); x.lineTo(cx, y); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(ex - 18, ey); x.quadraticCurveTo(ex, ey - 17, ex + 18, ey); x.quadraticCurveTo(ex, ey + 17, ex - 18, ey); x.closePath(); x.fill(); x.stroke(); disc(x, ex - 6, ey, 6.5, '#2563a8'); disc(x, ex - 7, ey, 3, '#111');
    if (!ok) { x.strokeStyle = RED; x.lineWidth = 2.4; x.beginPath(); x.moveTo(cx + hw - 6, yr); x.lineTo(cx + hw + 12, yr); x.stroke(); }
    text(x, ok ? '平視：正確' : S.eye > 0 ? '俯視：讀數偏大' : '仰視：讀數偏小', 296, clamp(ey + (S.eye > 0 ? -30 : 34), 14, 318), 13, ok ? OK : RED, 'center', true);
  }
  function update() {
    const v = level(), read = v + S.eye * 1.2, ok = S.eye === 0; if (ok) S.done.eye = true;
    let m = `讀到的刻度：<b>${read.toFixed(1)} mL</b>`; 
    if (!ok) m += '。視線沒有對齊液面，先把眼睛的高度調好。';
    else if (S.o === 'none') m += S.sink ? '。這是<b>液體＋重物</b>的刻度，先記下來。' : '。這是原本的刻度。';
    else if (S.o === 'stone') { m += `。${S.sink ? '石頭＋重物都在裡面，要扣掉「液體＋重物」的 50.0。' : ''}石頭的體積＝${v.toFixed(1)}－${(V0 + (S.sink ? SINK : 0)).toFixed(1)}＝<b>18.0 cm³</b>`; S.done.stone = true; }
    else if (S.o === 'ball') { if (S.sink) { m += '。乒乓球的體積＝83.0－50.0＝<b>33.0 cm³</b>'; S.done.ball = true; } else m += '。乒乓球<b>浮在液面</b>，只有一小部分泡在裡面，這樣量不到真正的體積。'; }
    else if (S.sat) { m += `。食鹽的體積＝${v.toFixed(1)}－${(V0 + (S.sink ? SINK : 0)).toFixed(1)}＝<b>4.6 cm³</b>`; S.done.salt = true; } else m += '。食鹽<b>溶掉了</b>，量不到它原本的體積。';
    $('#vo-info').innerHTML = m; host.querySelectorAll('[data-o]').forEach(b => setOn(b, b.dataset.o === S.o)); host.querySelectorAll('[data-l]').forEach(b => setOn(b, +b.dataset.l === S.sat)); setOn($('#vo-sink'), S.sink);
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#vo-eye').addEventListener('input', e => { S.eye = +e.target.value; update(); });
  host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.o) S.o = b.dataset.o; else if (b.dataset.l) S.sat = +b.dataset.l; else if (b.id === 'vo-sink') S.sink = !S.sink; else return; update(); });
  ask(host, '#vo-out', 'a', '1500', () => { S.ans = true; }, '再想想：1 公升就是 1000 毫升，1 毫升等於 1 立方公分。', update);
  update();
  return () => L.stop();
}

/* ========== 1-3 密度：M－V 圖、連同量筒一起秤、沉浮 ========== */
const MAT = { al: ['鋁塊', 2.7, '#8d99a6'], fe: ['鐵塊', 7.9, '#4f5b66'], ice: ['冰塊', 0.92, '#7cc4e8'], liq: ['甲液體＋量筒', 0.8, '#d18a1c'] }, CUP = 22;
const DE_MISSIONS = [
  { t: '選鋁塊，量三種不同的體積，看點排成什麼樣子', ok: s => s.pts.al.size >= 3, say: '三個點和原點連成一條直線：質量÷體積都是 2.7 g/cm³。' },
  { t: '換成鐵塊，也量三種體積，和鋁塊比一比', ok: s => s.pts.fe.size >= 3 && s.pts.al.size >= 3, say: '鐵塊的線比較陡，密度比較大。同樣的體積，鐵塊的質量比較大。' },
  { t: '把固體丟進水裡，找出會浮起來的那一種', ok: s => s.float, say: '冰塊的密度 0.92，比水的 1.0 小，所以浮在水面，大約九成泡在水裡。' },
  { t: '甲液體連同量筒一起秤，量三種體積', ok: s => s.pts.liq.size >= 3, say: '這條線沒有通過原點，因為總質量裡多了一個量筒。' },
  { t: '回答：甲液體的密度是多少？', ok: s => s.ans, say: '體積每多 10 cm³，質量多 8 g，8÷10＝0.8 g/cm³。空量筒是 22 g。' }
];
function densityDemo(host, done) {
  host.innerHTML = `
    <p>選一種物質，調整體積，按「秤質量」把結果點在圖上。同一種物質多點幾次，看看有什麼規律。</p>${missionHtml(DE_MISSIONS)}
    <div class="demo-stage"><canvas id="de-cv" aria-label="水槽、電子天平和質量體積關係圖"></canvas></div>
    <p class="demo-out" id="de-info"></p><p class="demo-out" aria-live="polite" id="de-out"></p>
    <div class="scen" role="group" aria-label="選一種物質">${Object.entries(MAT).map(([k, m]) => `<button class="chip" data-m="${k}">${m[0]}</button>`).join('')}</div>
    <div class="sliders"><label>體積 <b id="de-vl"></b><input type="range" id="de-v" min="10" max="50" step="10" value="20" aria-label="體積"></label></div>
    <div class="row-btns"><button class="btn primary" id="de-go">⚖️ 秤質量</button><button class="btn" id="de-drop">💧 丟進水裡</button><button class="btn" id="de-clr">清除圖上的點</button></div>
    <p style="margin:10px 0 4px"><b>看圖上的點，甲液體的密度是多少？</b></p>
    <div class="scen" role="group" aria-label="選密度">${['0.8', '1.9', '3.0'].map(v => `<button class="chip" data-a="${v}">${v} g/cm³</button>`).join('')}</div>`;
  const W = 380, H = 336, x = pen(host.querySelector('#de-cv'), W, H), $ = s => host.querySelector(s);
  const S = { m: 'al', v: 20, pts: { al: new Set(), fe: new Set(), ice: new Set(), liq: new Set() }, float: false, ans: false }; let wet = false, t0 = 0, now = 0, weighed = false;
  const kit = missionKit(host, DE_MISSIONS, '#de-out', done), mass = (m, v) => Math.round((MAT[m][1] * v + (m === 'liq' ? CUP : 0)) * 10) / 10;
  function draw(t) {
    now = t; clear(x, W, H); const liq = S.m === 'liq', col = MAT[S.m][2], a = Math.cbrt(S.v) * 13;
    // 左邊：電子天平
    x.fillStyle = '#f1e3cd'; x.fillRect(0, 104, W, 8); rrect(x, 22, 78, 122, 28, 6, '#4a5d8f'); rrect(x, 32, 70, 102, 8, 3, '#cfd6dd'); rrect(x, 46, 83, 74, 18, 3, '#d9f2c4'); text(x, !wet && weighed ? `${mass(S.m, S.v).toFixed(1)} g` : '0.0 g', 83, 92, 13, '#1d3b1d', 'center', true);
    const bx = wet ? 262 : 83;
    if (liq) { const h = 10 + S.v * 0.8; rrect(x, 70, 14, 26, 56, 3, 'rgba(223,244,255,.6)', '#6d8296', 2); x.fillStyle = 'rgba(224,160,50,.75)'; x.fillRect(72, 69 - h, 22, h); }
    // 右邊：水槽
    x.fillStyle = 'rgba(58,167,214,.45)'; x.fillRect(198, 44, 160, 60); x.strokeStyle = '#6d8296'; x.lineWidth = 3; x.beginPath(); x.moveTo(197, 16); x.lineTo(197, 104); x.lineTo(359, 104); x.lineTo(359, 16); x.stroke(); text(x, '水 1.0 g/cm³', 278, 30, 12, INK, 'center', true);
    if (!liq) { const d = MAT[S.m][1], s = wet ? Math.min(a, 44) : a, endY = d < 1 ? 44 + s * d - s : 104 - s - 1, u = prefersReduced() ? 1 : clamp((t - t0) * 1.6, 0, 1), y = wet ? lerp(2, endY, u * u) + (d < 1 && u >= 1 && !prefersReduced() ? Math.sin(t * 2.4) * 1.2 : 0) : 70 - s; rrect(x, bx - s / 2, y, s, s, 3, col, '#2b3640', 1.4); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(bx - s / 2 + 3, y + 3, s - 6, 4); }
    // 下面：M－V 圖
    const vM = liq ? 80 : 400, x0 = 52, y0 = 304, w = 292, h = 162, X = v => x0 + v / 50 * w, Y = m => y0 - m / vM * h;
    x.lineWidth = 1; x.strokeStyle = '#d5dde6'; for (let v = 10; v <= 50; v += 10) { x.beginPath(); x.moveTo(X(v), y0); x.lineTo(X(v), y0 - h); x.stroke(); text(x, v, X(v), y0 + 12, 12, INK); } for (let k = 1; k <= 4; k++) { const m = vM / 4 * k; x.beginPath(); x.moveTo(x0, Y(m)); x.lineTo(x0 + w, Y(m)); x.stroke(); text(x, m, x0 - 6, Y(m), 12, INK, 'right'); }
    arrow(x, x0, y0, x0, y0 - h - 14, LINE, 1.8); arrow(x, x0, y0, x0 + w + 14, y0, LINE, 1.8); text(x, '0', x0 - 6, y0 + 8, 12, INK, 'right'); text(x, liq ? '總質量 M(g)' : '質量 M(g)', x0 + 8, y0 - h - 12, 12.5, INK, 'left', true); text(x, '體積 V(cm³)', W - 6, y0 + 23, 12.5, INK, 'right', true);
    (liq ? ['liq'] : ['al', 'fe', 'ice']).forEach(k => { const P = [...S.pts[k]].sort((p, q) => p - q), c = MAT[k][2]; if (P.length >= 2) { const m0 = k === 'liq' ? CUP : 0; x.setLineDash([5, 4]); path(x, [[X(0), Y(m0)], [X(P[0]), Y(mass(k, P[0]))]], c, 1.8); x.setLineDash([]); path(x, [[X(P[0]), Y(mass(k, P[0]))], [X(P.at(-1)), Y(mass(k, P.at(-1)))]], c, 2.8); const e = P.at(-1); text(x, k === 'liq' ? '甲液體＋量筒' : MAT[k][0], X(e) - 8, Y(mass(k, e)) - 13, 12, INK, 'right', true); } P.forEach(v => { disc(x, X(v), Y(mass(k, v)), 5, c); x.strokeStyle = '#fff'; x.lineWidth = 1.4; x.stroke(); }); });
    if (liq && S.pts.liq.size >= 2) text(x, '22', x0 + 5, Y(CUP) - 9, 12, RED, 'left', true);
  }
  function info() {
    const [n, d] = MAT[S.m], M = mass(S.m, S.v); let m;
    if (wet) m = d < 1 ? `${n}的密度 ${d} g/cm³，比水小，<b>浮在水面</b>。` : `${n}的密度 ${d} g/cm³，比水大，<b>沉到水底</b>。`;
    else if (!weighed) m = `準備秤 <b>${S.v} cm³</b> 的${n}。`;
    else m = S.m === 'liq' ? `甲液體 ${S.v} cm³，連同量筒的總質量是 <b>${M} g</b>。直接用 ${M}÷${S.v} 會把量筒也算進去喔！` : `質量÷體積＝${M}÷${S.v}＝<b>${d} g/cm³</b>`;
    $('#de-info').innerHTML = m;
  }
  function update() { $('#de-vl').textContent = `${S.v} cm³`; host.querySelectorAll('.scen [data-m]').forEach(b => setOn(b, b.dataset.m === S.m)); info(); kit.check(S); L.kick(); }
  const L = loop(draw);
  $('#de-v').addEventListener('input', e => { S.v = +e.target.value; wet = weighed = false; update(); });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m) { S.m = b.dataset.m; wet = weighed = false; }
    else if (b.id === 'de-go') { wet = false; weighed = true; S.pts[S.m].add(S.v); }
    else if (b.id === 'de-drop') { if (S.m === 'liq') { $('#de-out').textContent = '✘ 甲液體裝在量筒裡，請改選固體。'; return; } wet = true; weighed = false; t0 = now; if (MAT[S.m][1] < 1) S.float = true; }
    else if (b.id === 'de-clr') { Object.values(S.pts).forEach(p => p.clear()); weighed = false; }
    else return;
    update();
  });
  ask(host, '#de-out', 'a', '0.8', () => { S.ans = true; }, '再想想：先扣掉量筒的質量，或用「增加的質量÷增加的體積」。', update);
  update();
  return () => L.stop();
}

export const DEMOS = {
  balance: { title: '巨人的天平', fn: balanceDemo },
  ruler: { title: '量鐵釘', fn: rulerDemo },
  volume: { title: '量筒觀察站', fn: volumeDemo },
  density: { title: '密度實驗臺', fn: densityDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
