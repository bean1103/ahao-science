// 動手玩：四個小互動（純 Canvas／SVG，不需要 WebGL）
// 每個 demo(host, done) 把畫面畫進 host；學生完成主要操作時呼叫 done()；回傳 cleanup()。
import { esc } from './store.js';

const NS = 'http://www.w3.org/2000/svg';
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/* ========== 5-1 接尺測反應時間 ========== */
function ruler(host, done) {
  host.innerHTML = `
    <p>按「準備」後，尺會在 1～3 秒內<strong>突然</strong>掉下來。看到尺掉下來，就馬上按「接住！」（或按空白鍵、點畫面）。尺掉得愈短，反應愈快。</p>
    <div class="demo-stage"><canvas width="360" height="440" aria-label="接尺實驗畫面"></canvas></div>
    <div class="row-btns"><button class="btn primary bigbtn" id="r-go">準備</button></div>
    <p class="demo-out" aria-live="polite" id="r-out"></p>
    <table class="demo-table"><thead><tr><th>第幾次</th><th>掉落距離</th><th>反應時間</th></tr></thead><tbody id="r-body"><tr><td colspan="3" class="small">還沒有紀錄</td></tr></tbody></table>
    <p class="small">換算：尺從靜止開始自由落下，距離 d = ½ × g × t²（g 約 980 公分／秒²），所以 t = √(2d ÷ g)。例如掉 15 公分約 0.17 秒。</p>`;
  const cv = host.querySelector('canvas'), x = cv.getContext('2d'), go = host.querySelector('#r-go'), out = host.querySelector('#r-out');
  const PX = 10, G = 980;
  let phase = 'idle', t0 = 0, timer = 0, raf = 0, d = 0;
  const trials = [];
  function draw() {
    x.clearRect(0, 0, cv.width, cv.height);
    const FY = 360, bottom = FY + d * PX, top = bottom - 30 * PX;   // 尺的 0 公分在下端，一開始對準手指
    x.fillStyle = '#f5d36b'; x.strokeStyle = '#8a6d1f'; x.lineWidth = 2;
    x.fillRect(150, top, 60, 30 * PX); x.strokeRect(150, top, 60, 30 * PX);
    x.fillStyle = '#4a3a10'; x.font = '12px sans-serif'; x.textAlign = 'left';
    for (let c = 0; c <= 30; c++) {
      const yy = bottom - c * PX, w = c % 5 === 0 ? 18 : 9;
      x.fillRect(150, yy, w, 1.5);
      if (c % 5 === 0) x.fillText(String(c), 172, yy + 4);
    }
    // 上方是放手的同學，下方是準備接尺的手指（固定不動）
    x.fillStyle = '#c9e3f5'; x.fillRect(120, 6, 120, 18);
    if (phase === 'idle' || phase === 'wait') { x.fillStyle = '#f4c58f'; x.beginPath(); x.ellipse(180, top - 2, 34, 10, 0, 0, 6.28); x.fill(); }
    x.fillStyle = '#f4c58f'; x.strokeStyle = '#a0703a';
    x.beginPath(); x.ellipse(122, FY, 26, 13, 0, 0, 6.28); x.fill(); x.stroke();
    x.beginPath(); x.ellipse(238, FY, 26, 13, 0, 0, 6.28); x.fill(); x.stroke();
    if (phase === 'caught') { x.fillStyle = 'rgba(42,148,70,.9)'; x.fillRect(146, FY - 2, 68, 4); }
    x.fillStyle = css('--ink') || '#222'; x.font = 'bold 15px sans-serif'; x.textAlign = 'center';
    if (phase === 'wait') x.fillText('專心看……', 180, 20);
    if (phase === 'fall') x.fillText('掉了！', 180, 20);
    if (phase === 'caught') x.fillText(`接在 ${d.toFixed(1)} 公分`, 180, 20);
  }
  function setPhase(p) { phase = p; go.dataset.phase = p; go.textContent = p === 'idle' || p === 'caught' || p === 'miss' ? (trials.length ? '再試一次' : '準備') : '接住！'; }
  function start() {
    d = 0; out.textContent = ''; setPhase('wait'); draw();
    timer = setTimeout(() => { setPhase('fall'); t0 = performance.now(); loop(); }, 1000 + Math.random() * 2000);
  }
  function loop() {
    const t = (performance.now() - t0) / 1000;
    d = 0.5 * G * t * t;
    if (d >= 30) { d = 30; setPhase('miss'); out.textContent = '😵 尺掉光了，沒接住！再試一次。'; draw(); return; }
    draw(); raf = requestAnimationFrame(loop);
  }
  function catchIt() {
    if (phase === 'wait') { clearTimeout(timer); setPhase('idle'); out.textContent = '⚠️ 太早按了！要「看到」尺掉下來才按。'; return; }
    if (phase !== 'fall') { start(); return; }
    cancelAnimationFrame(raf);
    const t = Math.sqrt(2 * d / G);
    trials.push({ d, t }); setPhase('caught'); draw();
    out.textContent = `接住了！掉了 ${d.toFixed(1)} 公分，反應時間約 ${t.toFixed(2)} 秒。`;
    const avg = trials.reduce((a, b) => a + b.d, 0) / trials.length;
    host.querySelector('#r-body').innerHTML = trials.map((o, k) => `<tr><td>${k + 1}</td><td>${o.d.toFixed(1)} 公分</td><td>${o.t.toFixed(2)} 秒</td></tr>`).join('') +
      `<tr><th>平均</th><th>${avg.toFixed(1)} 公分</th><th>${Math.sqrt(2 * avg / G).toFixed(2)} 秒</th></tr>`;
    if (trials.length >= 3) { out.textContent += ' 已完成 3 次，可以比較看看是不是愈來愈快（練習會進步，因為接尺要經過大腦判斷）。'; done(); }
  }
  go.addEventListener('click', () => (phase === 'idle' || phase === 'caught' || phase === 'miss') ? start() : catchIt());
  cv.addEventListener('pointerdown', () => { if (phase === 'wait' || phase === 'fall') catchIt(); });
  const key = e => { if (e.code === 'Space' && (phase === 'wait' || phase === 'fall')) { e.preventDefault(); catchIt(); } };
  document.addEventListener('keydown', key);
  draw();
  return () => { clearTimeout(timer); cancelAnimationFrame(raf); document.removeEventListener('keydown', key); };
}

/* ========== 5-2 反射弧路徑 ========== */
function reflex(host, done) {
  const N = {
    rec: { t: '受器', s: '皮膚／眼', x: 55, y: 262, c: '#e0673f' },
    sen: { t: '感覺神經元', s: '', x: 92, y: 168, c: '#4a90d9' },
    cord: { t: '脊髓', s: '', x: 190, y: 168, c: '#6a5acd' },
    brain: { t: '大腦', s: '', x: 190, y: 48, c: '#c2416b' },
    mot: { t: '運動神經元', s: '', x: 288, y: 168, c: '#2f8a52' },
    eff: { t: '動器', s: '肌肉', x: 325, y: 262, c: '#d9792f' }
  };
  const SC = [
    { id: 'hot', t: '🫖 手碰到熱茶壺，立刻縮回', path: ['rec', 'sen', 'cord', 'mot', 'eff'], note: '這是反射：由脊髓控制，不經大腦思考，路徑短、速度快。' },
    { id: 'ball', t: '⚾ 看到球飛過來，伸手接住', path: ['rec', 'sen', 'brain', 'cord', 'mot', 'eff'], note: '這是意識行為：眼睛的受器把訊息送到大腦判斷，再經脊髓、運動神經元傳到手部肌肉。' },
    { id: 'pain', t: '📌 被針刺到，覺得好痛', path: ['rec', 'sen', 'cord', 'brain'], note: '痛覺在大腦產生：訊息先到脊髓，再往上傳到大腦，所以縮手（反射）會比覺得痛還早。' }
  ];
  host.innerHTML = `
    <p>選一個情境，依照訊息傳遞的順序，<strong>一站一站點</strong>出路徑（也可以用 Tab 鍵選、Enter 確認）。</p>
    <div class="scen" role="group" aria-label="情境">${SC.map(s => `<button class="chip" data-sc="${s.id}">${s.t}</button>`).join('')}</div>
    <div class="demo-stage"><svg viewBox="0 0 380 300" role="group" aria-label="神經訊息路徑圖"></svg></div>
    <p class="demo-out" aria-live="polite" id="x-out">先選一個情境。</p>
    <p class="small" id="x-done"></p>`;
  const svg = host.querySelector('svg'), out = host.querySelector('#x-out');
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };
  // 人形輪廓與連線
  el('path', { d: 'M190 20 q30 0 30 28 q0 26-30 26 q-30 0-30-26 q0-28 30-28 z', fill: 'none', stroke: '#9aa', 'stroke-dasharray': '4 4' });
  el('line', { x1: 190, y1: 74, x2: 190, y2: 290, stroke: '#9aa', 'stroke-width': 8, 'stroke-linecap': 'round', opacity: .35 });
  const links = [['rec', 'sen'], ['sen', 'cord'], ['cord', 'brain'], ['cord', 'mot'], ['mot', 'eff'], ['sen', 'brain']];
  links.forEach(([a, b]) => el('line', { x1: N[a].x, y1: N[a].y, x2: N[b].x, y2: N[b].y, stroke: '#889', 'stroke-width': 3, opacity: .5 }));
  const trail = el('polyline', { points: '', fill: 'none', stroke: '#ffb400', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'pointer-events': 'none' });
  const nodes = {};
  Object.entries(N).forEach(([k, n]) => {
    const g = el('g', { class: 'node', tabindex: 0, role: 'button', 'aria-label': n.t + (n.s ? '（' + n.s + '）' : ''), 'data-k': k });
    el('rect', { x: n.x - 46, y: n.y - 20, width: 92, height: n.s ? 44 : 36, rx: 12, fill: n.c, stroke: '#fff', 'stroke-width': 2 }, g);
    const tx = el('text', { x: n.x, y: n.y + 2, 'text-anchor': 'middle', fill: '#fff', 'font-size': 14, 'font-weight': 700 }, g); tx.textContent = n.t;
    if (n.s) { const s2 = el('text', { x: n.x, y: n.y + 18, 'text-anchor': 'middle', fill: '#fff', 'font-size': 11 }, g); s2.textContent = n.s; }
    nodes[k] = g;
  });
  const dot = el('circle', { r: 8, fill: '#fff200', stroke: '#c80', 'stroke-width': 2, opacity: 0, 'pointer-events': 'none' });
  let sc = null, step = 0, raf = 0;
  const solved = new Set();
  function pick(id) {
    sc = SC.find(s => s.id === id); step = 0; trail.setAttribute('points', '');
    host.querySelectorAll('[data-sc]').forEach(b => b.classList.toggle('on', b.dataset.sc === id));
    out.textContent = `「${sc.t.slice(2)}」：第 1 站是哪裡？`;
    dot.setAttribute('opacity', 0);
  }
  function tap(k) {
    if (!sc) { out.textContent = '先選上面的一個情境。'; return; }
    if (step >= sc.path.length) return;
    if (sc.path[step] !== k) { out.textContent = `✘ 不是「${N[k].t}」，再想想第 ${step + 1} 站。`; return; }
    step++;
    trail.setAttribute('points', sc.path.slice(0, step).map(p => `${N[p].x},${N[p].y}`).join(' '));
    if (step < sc.path.length) { out.textContent = `✔ 對！第 ${step + 1} 站是？`; return; }
    out.textContent = `🎉 完成！共 ${sc.path.length} 站。${sc.note}`;
    solved.add(sc.id);
    host.querySelector('#x-done').textContent = `已完成 ${solved.size}/3 個情境。` + (solved.has('hot') && solved.has('ball') ? '比一比：反射 5 站、接球 6 站而且要經過大腦思考，所以反射比較快。' : '');
    animate(sc.path);
    if (solved.size >= 2) done();
  }
  function animate(path) {
    cancelAnimationFrame(raf);
    const t0 = performance.now(), dur = 380 * (path.length - 1);
    dot.setAttribute('cx', N[path[0]].x); dot.setAttribute('cy', N[path[0]].y);
    dot.setAttribute('opacity', 1);
    const f = now => {
      const k = Math.max(0, Math.min(1, (now - t0) / dur)) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(k)), u = k - i;
      const a = N[path[i]], b = N[path[i + 1]];
      dot.setAttribute('cx', a.x + (b.x - a.x) * u); dot.setAttribute('cy', a.y + (b.y - a.y) * u);
      if (k < path.length - 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
  }
  host.querySelectorAll('[data-sc]').forEach(b => b.addEventListener('click', () => pick(b.dataset.sc)));
  Object.entries(nodes).forEach(([k, g]) => {
    g.addEventListener('click', () => tap(k));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(k); } });
  });
  return () => cancelAnimationFrame(raf);
}

/* ========== 5-3 血糖調節 ========== */
function sugar(host, done) {
  host.innerHTML = `
    <p>時間會一直往前走（1 秒＝ 10 分鐘）。按「吃一餐」看看血糖怎麼變，胰島素和升糖素怎麼把它拉回來。再勾選「胰島素分泌不足」比較看看。<span class="mark">數值為示意</span></p>
    <div class="demo-stage"><canvas width="640" height="320" aria-label="血糖變化圖"></canvas></div>
    <div class="row-btns">
      <button class="btn primary" id="s-eat">🍚 吃一餐</button>
      <button class="btn" id="s-run">🏃 運動 30 分鐘</button>
      <button class="btn" id="s-reset">↺ 重來</button>
    </div>
    <div class="sliders"><label><input type="checkbox" id="s-dm" style="width:24px;height:24px"> 胰島素分泌不足（像糖尿病）</label></div>
    <p class="demo-out" aria-live="polite" id="s-out"></p>`;
  const cv = host.querySelector('canvas'), x = cv.getContext('2d'), out = host.querySelector('#s-out');
  const TMAX = 360;     // 分鐘
  let t, G, I, Gn, gut, run, hist, last = 0, raf = 0, ate = false, msgT = 0;
  function reset() { t = 0; G = 90; I = 0; Gn = 0; gut = 0; run = 0; hist = [{ t: 0, G, I, Gn }]; ate = false; out.textContent = '血糖穩定在 90 左右。'; }
  function stepMin() {
    const dm = host.querySelector('#s-dm').checked;
    const absorb = gut * 0.035; gut -= absorb;
    const Itarget = Math.max(0, G - 92) * (dm ? 0.12 : 1);
    I += (Itarget - I) * 0.08;
    const GnTarget = Math.max(0, 88 - G) * 1.2;
    Gn += (GnTarget - Gn) * 0.1;
    const use = 0.012 * I + (run > 0 ? 0.9 : 0) + 0.004 * (G - 90);
    G += absorb - use + 0.05 * Gn;
    G = Math.max(45, Math.min(320, G));
    if (run > 0) run--;
    t++;
    hist.push({ t, G, I, Gn });
  }
  function draw() {
    const W = cv.width, H = cv.height, L = 46, R = 12, T = 14, B = 36;
    const ink = css('--ink') || '#222';
    x.clearRect(0, 0, W, H);
    const px = m => L + (m % TMAX) / TMAX * (W - L - R), py = g => T + (1 - (g - 40) / 260) * (H - T - B);
    x.fillStyle = 'rgba(63,179,107,.16)'; x.fillRect(L, py(140), W - L - R, py(70) - py(140));
    x.strokeStyle = 'rgba(128,128,128,.4)'; x.lineWidth = 1; x.fillStyle = ink; x.font = '12px sans-serif';
    for (let g = 50; g <= 300; g += 50) { x.beginPath(); x.moveTo(L, py(g)); x.lineTo(W - R, py(g)); x.stroke(); x.textAlign = 'right'; x.fillText(String(g), L - 6, py(g) + 4); }
    x.textAlign = 'center';
    for (let m = 0; m <= TMAX; m += 60) x.fillText(`${m / 60} 時`, px(m === TMAX ? TMAX - 0.01 : m), H - 14);
    x.save(); x.translate(12, H / 2); x.rotate(-Math.PI / 2); x.fillText('血糖', 0, 0); x.restore();
    x.fillStyle = '#2a9446'; x.textAlign = 'left'; x.fillText('正常範圍', L + 6, py(140) + 14);
    const seg = hist.filter(h => h.t >= Math.floor(t / TMAX) * TMAX);
    const line = (key, col, scale) => {
      x.strokeStyle = col; x.lineWidth = key === 'G' ? 3.5 : 2; x.beginPath();
      seg.forEach((h, k) => { const v = key === 'G' ? h.G : 60 + h[key] * scale; k ? x.lineTo(px(h.t), py(v)) : x.moveTo(px(h.t), py(v)); });
      x.stroke();
    };
    line('I', '#4a90d9', 2.2); line('Gn', '#d9792f', 4); line('G', '#c2416b', 1);
    // 圖例
    const lg = [['血糖', '#c2416b'], ['胰島素', '#4a90d9'], ['升糖素', '#d9792f']];
    lg.forEach(([n, c], k) => { x.fillStyle = c; x.fillRect(W - 210 + k * 68, T + 2, 14, 6); x.fillStyle = ink; x.fillText(n, W - 192 + k * 68, T + 9); });
    x.fillStyle = ink; x.font = 'bold 14px sans-serif'; x.fillText(`血糖 ${Math.round(G)}`, L + 6, T + 12);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!last) last = now;
    let n = Math.floor((now - last) / 100);   // 每 0.1 秒走 1 分鐘
    if (n <= 0) return;
    last += n * 100; n = Math.min(n, 30);
    while (n--) stepMin();
    if (hist.length > 1200) hist = hist.slice(-800);
    draw();
    if (now - msgT > 600) {
      msgT = now;
      const dm = host.querySelector('#s-dm').checked;
      out.textContent = G > 140 ? (dm ? '血糖一直偏高：胰島素不夠，葡萄糖很難進入細胞或變成肝糖儲存。' : '血糖升高 → 胰島分泌胰島素，讓葡萄糖進入細胞、合成肝糖，血糖慢慢下降。')
        : G < 80 ? '血糖偏低 → 胰島分泌升糖素，讓肝糖分解成葡萄糖，血糖回升。'
        : (ate ? '血糖回到正常範圍了：胰島素和升糖素合作，維持血糖恆定。' : '血糖穩定。按「吃一餐」試試看。');
      if (ate && t > 140 && !dm) done();
    }
  }
  host.querySelector('#s-eat').addEventListener('click', () => { gut += 140; ate = true; });
  host.querySelector('#s-run').addEventListener('click', () => { run = 30; });
  host.querySelector('#s-reset').addEventListener('click', () => { reset(); draw(); });
  reset(); draw(); raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}

/* ========== 5-4 向光性小實驗（加碰一碰含羞草） ========== */
function plant(host, done) {
  host.innerHTML = `
    <p>先選燈的位置或把盆栽橫放，再按「⏩ 過 3 天」看看幼苗怎麼長。右邊的含羞草可以點一點，比較兩種感應的快慢。</p>
    <div class="scen" role="group" aria-label="燈的位置">
      <button class="chip" data-l="left">💡 燈在左邊</button><button class="chip" data-l="top">💡 燈在上面</button>
      <button class="chip" data-l="right">💡 燈在右邊</button><button class="chip" data-l="none">🌑 關燈（黑暗）</button>
      <button class="chip" id="p-tilt" aria-pressed="false">🔄 盆栽橫放</button></div>
    <div class="demo-stage"><svg viewBox="0 0 420 300" aria-label="幼苗與含羞草"></svg></div>
    <div class="row-btns"><button class="btn primary" id="p-grow">⏩ 過 3 天</button><button class="btn" id="p-new">🌱 換一株新幼苗</button></div>
    <p class="demo-out" aria-live="polite" id="p-out">現在燈在上面，幼苗直直往上長。</p>
    <p class="small" id="p-done"></p>`;
  const svg = host.querySelector('svg'), out = host.querySelector('#p-out');
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };
  let light = 'top', tilt = false, grown = 0, anim = 0, cur = 0;
  const tried = new Set();
  const pot = el('g', {}); const stemG = el('g', {}); const lamp = el('g', {});
  el('rect', { x: 0, y: 270, width: 300, height: 30, fill: '#cfdde8' });
  // 含羞草
  const mim = el('g', { class: 'node', tabindex: 0, role: 'button', 'aria-label': '含羞草，點一下碰碰看', transform: 'translate(360 200)' });
  el('rect', { x: -26, y: 40, width: 52, height: 40, rx: 6, fill: '#a0663a' }, mim);
  el('line', { x1: 0, y1: 40, x2: 0, y2: -40, stroke: '#3c8a3c', 'stroke-width': 4 }, mim);
  const leaves = [];
  for (let k = 0; k < 5; k++) {
    const y = -30 + k * 15;
    leaves.push(el('ellipse', { cx: -14, cy: y, rx: 13, ry: 5, fill: '#5bbf5b' }, mim), el('ellipse', { cx: 14, cy: y, rx: 13, ry: 5, fill: '#5bbf5b' }, mim));
  }
  const mt = el('text', { x: 0, y: 96, 'text-anchor': 'middle', 'font-size': 12, fill: '#567' }, mim); mt.textContent = '含羞草（點我）';
  let mimT = 0;
  function touchMimosa() {
    leaves.forEach((l, k) => { l.setAttribute('rx', 4); l.setAttribute('cx', k % 2 ? 5 : -5); });
    out.textContent = '含羞草一碰葉片馬上閉合（觸發運動）：反應快，過一會兒還會打開，可以恢復原狀。向性就不一樣，要好幾天，而且彎了就回不去。';
    tried.add('mimosa'); check();
    clearTimeout(mimT); mimT = setTimeout(() => leaves.forEach((l, k) => { l.setAttribute('rx', 13); l.setAttribute('cx', k % 2 ? 14 : -14); }), 3000);
  }
  mim.addEventListener('click', touchMimosa);
  mim.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); touchMimosa(); } });

  const BASE = { x: 150, y: 250 };
  function lampPos() { return light === 'left' ? [30, 120] : light === 'right' ? [270, 120] : light === 'top' ? [150, 22] : null; }
  function drawAll(p) {
    pot.innerHTML = ''; stemG.innerHTML = ''; lamp.innerHTML = '';
    const lp = lampPos();
    if (lp) {
      el('circle', { cx: lp[0], cy: lp[1], r: 16, fill: '#ffe27a', stroke: '#c9a000', 'stroke-width': 2 }, lamp);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; el('line', { x1: lp[0] + Math.cos(a) * 20, y1: lp[1] + Math.sin(a) * 20, x2: lp[0] + Math.cos(a) * 28, y2: lp[1] + Math.sin(a) * 28, stroke: '#e0b400', 'stroke-width': 3 }, lamp); }
    } else el('rect', { x: 0, y: 0, width: 300, height: 270, fill: 'rgba(20,30,50,.55)' }, lamp);
    // 盆栽（橫放時轉 90 度，開口朝右）
    const ang = tilt ? Math.PI / 2 : 0;
    const potG = el('g', { transform: `rotate(${tilt ? 90 : 0} ${BASE.x} ${BASE.y + 16})` }, pot);
    el('path', { d: `M${BASE.x - 30} ${BASE.y} h60 l-8 36 h-44 z`, fill: '#b5653a', stroke: '#7a3f1f', 'stroke-width': 2 }, potG);
    el('rect', { x: BASE.x - 32, y: BASE.y - 4, width: 64, height: 8, rx: 3, fill: '#5a3a22' }, potG);
    // 莖：從盆口出發，一段一段轉向目標方向
    const start = tilt ? { x: BASE.x + 16, y: BASE.y + 16 } : { x: BASE.x, y: BASE.y - 4 };
    let dir = -Math.PI / 2 + ang;                                  // 盆口的方向
    let target = -Math.PI / 2;                                      // 沒有光：背地性，往上
    if (lp) target = Math.atan2(lp[1] - start.y, lp[0] - start.x);
    const dark = !lp, len = (60 + p * 70) * (dark ? 1.25 : 1), n = 24;
    let px = start.x, py = start.y; const pts = [[px, py]];
    for (let k = 0; k < n; k++) {
      const u = k / n, bend = p * Math.min(1, u * 1.6);
      let diff = target - dir; while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI;
      const d = (-Math.PI / 2 + ang) + diff * bend * (1 - (1 - u) * 0.15);
      px += Math.cos(d) * len / n; py += Math.sin(d) * len / n; pts.push([px, py]);
    }
    const col = dark ? '#d8d27a' : '#3c8a3c';
    el('polyline', { points: pts.map(q => q.join(',')).join(' '), fill: 'none', stroke: col, 'stroke-width': dark ? 4 : 6, 'stroke-linecap': 'round' }, stemG);
    const tip = pts[pts.length - 1], tip2 = pts[pts.length - 3];
    const ta = Math.atan2(tip[1] - tip2[1], tip[0] - tip2[0]);
    [-0.9, 0.9].forEach(s => el('ellipse', { cx: tip[0] + Math.cos(ta + s) * 12, cy: tip[1] + Math.sin(ta + s) * 12, rx: 12, ry: 6, fill: dark ? '#e6e09a' : '#5bbf5b', transform: `rotate(${(ta + s) * 57.3} ${tip[0] + Math.cos(ta + s) * 12} ${tip[1] + Math.sin(ta + s) * 12})` }, stemG));
  }
  function explain() {
    const k = (tilt ? 'tilt-' : '') + light;
    tried.add(k);
    const msg = !lampPos() ? (tilt ? '黑暗中把盆栽橫放：莖往上彎，這是背地性。' : '黑暗中：莖還是往上長（背地性），但長得細長、偏黃白，因為缺光無法形成足夠的葉綠素。')
      : light === 'top' ? (tilt ? '盆栽橫放、燈在上面：向光和背地都讓莖往上彎。' : '燈在上面：莖直直往上長。')
      : (tilt ? `盆栽橫放、燈在${light === 'left' ? '左' : '右'}邊：莖會彎向光源，向光的效應比背地更明顯。` : `燈在${light === 'left' ? '左' : '右'}邊：幼苗慢慢彎向光源，這是莖的向光性。根則向地生長。`);
    out.textContent = msg + '（向性是生長現象，要好幾天，而且彎了不會恢復。）';
    check();
  }
  function check() {
    const exp = [...tried].filter(k => k !== 'mimosa').length;
    host.querySelector('#p-done').textContent = `已做 ${exp} 種實驗${tried.has('mimosa') ? '，也碰過含羞草' : ''}。`;
    if (exp >= 2) done();
  }
  function grow() {
    cancelAnimationFrame(anim);
    const from = cur, t0 = performance.now(), reduced = document.documentElement.dataset.motion === 'off';
    const f = now => {
      const k = reduced ? 1 : Math.min(1, (now - t0) / 1600);
      cur = from + (1 - from) * k; drawAll(cur);
      if (k < 1) anim = requestAnimationFrame(f); else { grown++; explain(); }
    };
    anim = requestAnimationFrame(f);
  }
  function fresh() { cancelAnimationFrame(anim); cur = 0; drawAll(0); out.textContent = '換了一株新幼苗。選好條件後按「過 3 天」。'; }
  host.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => {
    light = b.dataset.l; host.querySelectorAll('[data-l]').forEach(x => x.classList.toggle('on', x === b));
    fresh();
  }));
  host.querySelector('#p-tilt').addEventListener('click', e => { tilt = !tilt; e.currentTarget.setAttribute('aria-pressed', String(tilt)); fresh(); });
  host.querySelector('#p-grow').addEventListener('click', grow);
  host.querySelector('#p-new').addEventListener('click', fresh);
  host.querySelector('[data-l="top"]').classList.add('on');
  drawAll(0);
  return () => { cancelAnimationFrame(anim); clearTimeout(mimT); };
}

export const DEMOS = {
  ruler: { title: '接尺測反應時間', fn: ruler },
  reflex: { title: '點出反射弧路徑', fn: reflex },
  sugar: { title: '血糖調節模擬', fn: sugar },
  plant: { title: '向光性小實驗', fn: plant }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
