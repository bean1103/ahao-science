// 動手玩：四個小實驗（純 Canvas，不需要 WebGL）
// 每個 demo(host, done) 把畫面畫進 host；學生完成全部任務時呼叫 done()；回傳 cleanup()。
import { esc, prefersReduced } from './store.js';

const TAU = Math.PI * 2;
const INK = '#1f2a33', DIM = '#5a6b78', BG = '#f4f9fd', LINE = '#33424e';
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

/* ========== 6-1 呼吸運動與呼出的氣體 ========== */
const BR_MISSIONS = [
  { t: '吸氣：調整肋骨和橫膈，讓胸腔變到最大', ok: s => s.vol > 0.9, say: '吸氣時肋骨上舉、橫膈下降，胸腔變大、壓力變小，空氣進入肺。' },
  { t: '呼氣：再讓胸腔變到最小', ok: s => s.wasBig && s.vol < 0.1, say: '呼氣時肋骨下降、橫膈上升，胸腔變小、壓力變大，空氣被擠出去。' },
  { t: '對著澄清石灰水呼氣', ok: s => s.lime, say: '石灰水變混濁，表示呼出的氣體含有二氧化碳。' },
  { t: '對著藍色氯化亞鈷試紙呼氣', ok: s => s.cobalt, say: '試紙由藍色變成粉紅色，表示呼出的氣體含有水。' },
  { t: '開始跑步，看二氧化碳和呼吸次數怎麼變', ok: s => s.run, say: '血液中的二氧化碳增加，刺激腦幹，呼吸就變快、變深。' }
];
function breathDemo(host, done) {
  host.innerHTML = `
    <p>拖動滑桿當一次「橫膈」和「肋骨」，讓空氣進出肺；再檢驗呼出的氣體。</p>${missionHtml(BR_MISSIONS)}
    <div class="demo-stage"><canvas id="br-cv" aria-label="胸腔、肋骨、橫膈與肺的示意圖"></canvas></div>
    <p class="demo-out" id="br-info"></p><p class="demo-out" aria-live="polite" id="br-out"></p>
    <div class="sliders"><label>肋骨 <b id="br-rv"></b><input type="range" id="br-r" min="0" max="100" value="50" aria-label="肋骨位置，往右是上舉"></label>
      <label>橫膈 <b id="br-dv"></b><input type="range" id="br-d" min="0" max="100" value="50" aria-label="橫膈位置，往右是下降"></label></div>
    <div class="row-btns"><button class="btn" id="br-lime">🧪 對石灰水呼氣</button><button class="btn" id="br-co">🟦 對氯化亞鈷試紙呼氣</button>
      <button class="btn primary" id="br-run" aria-pressed="false">🏃 開始跑步</button></div>`;
  const W = 380, H = 270, x = pen(host.querySelector('#br-cv'), W, H), $ = s => host.querySelector(s);
  const S = { r: 0.5, d: 0.5, flow: 0, wasBig: false, lime: false, cobalt: false, run: false, running: false };
  const kit = missionKit(host, BR_MISSIONS, '#br-out', done);
  const vol = () => (S.r + S.d) / 2;
  function draw(t) {
    clear(x, W, H);
    const v = vol(), cx = 118, hw = lerp(62, 80, S.r), top = 66, dy = lerp(176, 214, S.d);
    // 身體與胸腔
    rrect(x, cx - 100, 44, 200, 218, 46, '#fbe3d3', '#d9b49a', 2);
    x.fillStyle = '#fff6f0'; x.beginPath(); x.moveTo(cx - hw * 0.55, top); x.quadraticCurveTo(cx - hw - 6, 100, cx - hw, dy + 8); x.quadraticCurveTo(cx, dy - 26 + S.d * 18, cx + hw, dy + 8); x.quadraticCurveTo(cx + hw + 6, 100, cx + hw * 0.55, top); x.closePath(); x.fill();
    // 肺
    const lw = lerp(23, 32, v), lh = lerp(40, 58, v), ly = lerp(122, 136, v);
    [-1, 1].forEach(s => { x.fillStyle = '#ec8fa0'; x.beginPath(); x.ellipse(cx + s * lerp(30, 38, v), ly, lw, lh, s * 0.12, 0, TAU); x.fill(); x.strokeStyle = '#c4506e'; x.lineWidth = 2; x.stroke(); });
    // 氣管
    path(x, [[cx, 30], [cx, 92]], '#e9c7a0', 13); for (let k = 0; k < 7; k++) path(x, [[cx - 6, 36 + k * 8], [cx + 6, 36 + k * 8]], '#b98d5f', 1.5);
    path(x, [[cx, 92], [cx - 26, 112]], '#e9c7a0', 7); path(x, [[cx, 92], [cx + 26, 112]], '#e9c7a0', 7);
    // 肋骨：上舉時往外往上
    for (let k = 0; k < 5; k++) { const y = 84 + k * 22, up = lerp(12, -8, S.r); [-1, 1].forEach(s => { x.strokeStyle = 'rgba(120,130,140,.75)'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx + s * 8, y); x.quadraticCurveTo(cx + s * hw * 0.8, y - 10, cx + s * (hw + 3), y + up); x.stroke(); }); }
    // 橫膈
    x.strokeStyle = '#b5382c'; x.lineWidth = 7; x.beginPath(); x.moveTo(cx - hw, dy + 8); x.quadraticCurveTo(cx, dy - 26 + S.d * 18, cx + hw, dy + 8); x.stroke();
    text(x, '橫膈', cx, dy + 26, 13, '#8a2a20', 'center', true); text(x, '肋骨', cx - 84, 74, 13, DIM, 'center', true); text(x, '肺', cx + 38, ly + 6, 14, '#fff', 'center', true);
    // 空氣流動
    const dir = S.running ? Math.sign(Math.cos(t * 5)) : Math.sign(S.flow);
    if (dir && (S.running || Math.abs(S.flow) > 0.004)) for (let k = 0; k < 6; k++) { const u = (t * 1.4 + k / 6) % 1, yy = dir > 0 ? lerp(8, 90, u) : lerp(90, 8, u); disc(x, cx + (k % 2 ? 3 : -3), yy, 3, dir > 0 ? BLUE : '#7a6a9a'); }
    if (dir) text(x, dir > 0 ? '空氣進入 ↓' : '空氣排出 ↑', cx + 58, 22, 13, dir > 0 ? BLUE : '#6a5a8a', 'center', true);
    S.flow *= 0.96;
    // 右邊：石灰水、試紙、呼吸次數
    rrect(x, 250, 26, 40, 74, 8, S.lime ? '#e6e8e6' : '#d9effa', '#7aa2b8', 2); if (S.lime) for (let k = 0; k < 12; k++) disc(x, 256 + (k * 17) % 29, 44 + (k * 23) % 50, 2.5, '#fff');
    text(x, '石灰水', 270, 114, 12, DIM); text(x, S.lime ? '混濁' : '澄清', 270, 129, 12, INK, 'center', true);
    rrect(x, 324, 34, 26, 62, 3, S.cobalt ? '#f3a0b6' : '#3a78d0', '#5a6b78', 1.5); text(x, '試紙', 337, 114, 12, DIM); text(x, S.cobalt ? '粉紅色' : '藍色', 337, 129, 12, INK, 'center', true);
    rrect(x, 236, 146, 136, 108, 10, '#fff', '#c5d5e0', 1.5);
    text(x, '血液中的二氧化碳', 304, 162, 12, DIM); rrect(x, 248, 172, 112, 14, 7, '#e3ecf2'); rrect(x, 248, 172, S.running ? 98 : 44, 14, 7, S.running ? RED : OK);
    text(x, S.running ? '🧠 腦幹：快呼吸！' : '🧠 腦幹：維持就好', 304, 205, 13, INK, 'center', true);
    text(x, `每分鐘約 ${S.running ? 40 : 16} 次`, 304, 232, 16, S.running ? RED : OK, 'center', true);
    if (S.running && !prefersReduced()) { const b = (Math.sin(t * 5) + 1) / 2; S.r = S.d = b; }
  }
  function update() {
    const v = vol(); if (v > 0.9) S.wasBig = true;
    $('#br-rv').textContent = S.running ? '自動' : S.r > 0.6 ? '上舉' : S.r < 0.4 ? '下降' : '中間';
    $('#br-dv').textContent = S.running ? '自動' : S.d > 0.6 ? '下降（收縮）' : S.d < 0.4 ? '上升（舒張）' : '中間';
    $('#br-info').innerHTML = S.running ? '跑步中：細胞的呼吸作用加快，二氧化碳變多。' : `胸腔體積：<b>${v > 0.66 ? '大' : v < 0.34 ? '小' : '中等'}</b>　胸腔壓力：<b>${v > 0.66 ? '變小' : v < 0.34 ? '變大' : '普通'}</b>`;
    kit.check({ vol: S.running ? 0.5 : v, wasBig: S.wasBig, lime: S.lime, cobalt: S.cobalt, run: S.run }); L.kick();
  }
  const L = loop(draw);
  [['#br-r', 'r'], ['#br-d', 'd']].forEach(([s, k]) => $(s).addEventListener('input', e => { if (S.running) toggleRun(); const b = vol(); S[k] = e.target.value / 100; S.flow = clamp(S.flow + (vol() - b) * 4, -1, 1); update(); }));
  function toggleRun() {
    S.running = !S.running; if (S.running) S.run = true; else { S.r = $('#br-r').value / 100; S.d = $('#br-d').value / 100; }
    setOn($('#br-run'), S.running); $('#br-run').textContent = S.running ? '🧘 停下來休息' : '🏃 開始跑步';
  }
  $('#br-lime').addEventListener('click', () => { S.lime = true; S.flow = -1; update(); });
  $('#br-co').addEventListener('click', () => { S.cobalt = true; S.flow = -1; update(); });
  $('#br-run').addEventListener('click', () => { toggleRun(); update(); });
  update();
  return () => L.stop();
}

/* ========== 6-2 腎臟淨水廠 ========== */
const KI_MISSIONS = [
  { t: '依照順序點出尿液的旅程（4 個構造）', ok: s => s.route === 4, say: '腎臟 → 輸尿管 → 膀胱 → 尿道。' },
  { t: '吃高蛋白大餐，看氨在哪裡變成尿素', ok: s => s.protein, say: '蛋白質分解產生氨，肝臟把氨變成毒性較小的尿素，再由腎臟排出。' },
  { t: '喝很多水，看尿量和顏色', ok: s => s.drink, say: '水太多，腎臟排出較多尿液，顏色變淡。' },
  { t: '打球流很多汗，看尿量和顏色', ok: s => s.sweat, say: '身體缺水，腦產生口渴的感覺，腎臟減少尿量，顏色變深。' },
  { t: '讓腎臟停工，再用洗腎機把尿素降下來', ok: s => s.dialysis, say: '腎臟不能過濾時尿素會堆積，洗腎機代替腎臟過濾血液。' }
];
const ROUTE = [['kid', '腎臟'], ['uret', '輸尿管'], ['blad', '膀胱'], ['urth', '尿道']];
function kidneyDemo(host, done) {
  host.innerHTML = `
    <p>先點出尿液的旅程，再試試不同情況，看血液、尿量和尿的顏色怎麼變。</p>${missionHtml(KI_MISSIONS)}
    <div class="demo-stage"><canvas id="ki-cv" aria-label="肝臟、腎臟、輸尿管、膀胱與尿道示意圖"></canvas></div>
    <p class="demo-out" id="ki-info"></p><p class="demo-out" aria-live="polite" id="ki-out"></p>
    <div class="scen" role="group" aria-label="尿液的旅程"><b style="align-self:center">尿液的旅程</b>${[2, 0, 3, 1].map(k => `<button class="chip" data-org="${ROUTE[k][0]}">${ROUTE[k][1]}</button>`).join('')}</div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="情況"><b style="align-self:center">情況</b><button class="chip on" data-c="normal">平常</button><button class="chip" data-c="protein">🍖 高蛋白大餐</button><button class="chip" data-c="drink">🥤 喝很多水</button><button class="chip" data-c="sweat">🏀 流很多汗</button><button class="chip" data-c="fail">🛑 腎臟停工</button><button class="chip" data-c="dialysis">🏥 洗腎</button></div>`;
  const W = 380, H = 280, x = pen(host.querySelector('#ki-cv'), W, H), $ = s => host.querySelector(s);
  const CASE = {
    normal: { urea: 40, vol: 0.45, col: '#f0d65a', water: '剛好', say: '進出的水差不多，尿量普通、淡黃色。' },
    protein: { urea: 70, vol: 0.5, col: '#e8c23e', water: '剛好', say: '肝臟把氨變成尿素，尿液排出的尿素變多。' },
    drink: { urea: 35, vol: 0.92, col: '#f8f0b4', water: '太多', say: '尿量增加、顏色很淡。' },
    sweat: { urea: 45, vol: 0.15, col: '#d0891e', water: '太少', say: '口渴！尿量減少、顏色變深。' },
    fail: { urea: 98, vol: 0.02, col: '#d0891e', water: '太多', say: '血液過濾不了，尿素一直堆積。' },
    dialysis: { urea: 42, vol: 0.02, col: '#d0891e', water: '剛好', say: '機器代替腎臟，把血液中的尿素過濾掉。' }
  };
  const S = { c: 'normal', route: 0, protein: false, drink: false, sweat: false, failed: false, dialysis: false, vol: 0.45, urea: 40 };
  const kit = missionKit(host, KI_MISSIONS, '#ki-out', done);
  function draw(t) {
    const c = CASE[S.c], k0 = prefersReduced() ? 1 : 0.06; S.vol += (c.vol - S.vol) * k0; S.urea += (c.urea - S.urea) * k0;
    clear(x, W, H);
    const lit = k => S.route > k, dead = S.c === 'fail' || S.c === 'dialysis';
    // 血管（從正面看：主動脈在圖的右邊、大靜脈在左邊）
    path(x, [[126, 8], [126, 160]], '#c43a32', 10); path(x, [[104, 8], [104, 160]], '#3a62b0', 10);
    path(x, [[126, 90], [72, 90]], '#c43a32', 6); path(x, [[126, 90], [160, 90]], '#c43a32', 6); path(x, [[104, 106], [72, 106]], '#3a62b0', 6); path(x, [[104, 106], [160, 106]], '#3a62b0', 6);
    // 肝臟
    x.fillStyle = S.c === 'protein' ? '#a8443a' : '#94463e'; x.beginPath(); x.moveTo(8, 20); x.quadraticCurveTo(50, 2, 96, 18); x.quadraticCurveTo(80, 48, 30, 52); x.quadraticCurveTo(4, 48, 8, 20); x.fill();
    text(x, '肝臟', 44, 31, 13, '#fff', 'center', true);
    if (S.c === 'protein') { const u = (t * 0.4) % 1; const a = u < 0.5; const px = a ? lerp(178, 60, u * 2) : lerp(60, 104, (u - 0.5) * 2), py = a ? 60 : lerp(56, 84, (u - 0.5) * 2); disc(x, px, py, 11, a ? '#7a3fa0' : GOLD); text(x, a ? '氨' : '尿素', px, py, a ? 12 : 9, '#fff', 'center', true); text(x, '蛋白質 → 氨', 186, 40, 12, '#7a3fa0', 'left', true); }
    // 腎臟
    [[52, 1], [178, -1]].forEach(([kx, s]) => { x.save(); x.translate(kx, 100); x.scale(s, 1); x.fillStyle = dead ? '#9a9a9a' : lit(0) ? '#e0694f' : '#b5544a'; x.beginPath(); x.moveTo(16, -10); x.bezierCurveTo(18, -44, -28, -42, -26, 0); x.bezierCurveTo(-28, 42, 18, 44, 16, 10); x.quadraticCurveTo(4, 0, 16, -10); x.fill(); if (lit(0)) { x.strokeStyle = GOLD; x.lineWidth = 3; x.stroke(); } x.restore(); });
    text(x, '腎臟', 46, 100, 12, '#fff', 'center', true); text(x, '腎臟', 184, 100, 12, '#fff', 'center', true);
    // 輸尿管
    const L1 = [[66, 118], [78, 160], [98, 196]], L2 = [[164, 118], [152, 160], [132, 196]];
    [L1, L2].forEach(p => { path(x, p, lit(1) ? GOLD : '#d9c8a4', 7); if (!dead) for (let k = 0; k < 3; k++) { const [px, py] = along(p, (t * (0.15 + S.vol * 0.7) + k / 3) % 1); disc(x, px, py, 3, '#b07a10'); } });
    text(x, '輸尿管', 44, 166, 12, DIM);
    // 膀胱、尿道
    path(x, [[115, 238], [115, 274]], lit(3) ? GOLD : '#d9c8a4', 9); text(x, '尿道', 142, 266, 12, DIM);
    x.save(); x.beginPath(); x.ellipse(115, 214, 42, 28, 0, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.clip(); x.fillStyle = c.col; const hh = 56 * S.vol; x.fillRect(70, 242 - hh, 90, hh); x.restore();
    x.strokeStyle = lit(2) ? GOLD : '#b58a7a'; x.lineWidth = lit(2) ? 5 : 3; x.beginPath(); x.ellipse(115, 214, 42, 28, 0, 0, TAU); x.stroke(); text(x, '膀胱', 115, 214, 13, INK, 'center', true);
    if (S.c === 'dialysis') { rrect(x, 146, 122, 82, 34, 8, '#2f8f9c'); text(x, '洗腎機', 187, 139, 13, '#fff', 'center', true); path(x, [[126, 139], [146, 139]], '#c43a32', 4); }
    // 儀表
    rrect(x, 240, 20, 130, 240, 12, '#fff', '#c5d5e0', 1.5);
    text(x, '血液中的尿素', 305, 38, 12, DIM); rrect(x, 252, 48, 106, 14, 7, '#e3ecf2'); rrect(x, 252, 48, Math.max(14, 1.06 * S.urea), 14, 7, S.urea > 80 ? RED : OK); text(x, S.urea > 80 ? '太高！' : '正常範圍', 305, 76, 13, S.urea > 80 ? RED : OK, 'center', true);
    text(x, '體內水分', 305, 102, 12, DIM); text(x, c.water, 305, 121, 16, c.water === '剛好' ? OK : RED, 'center', true);
    text(x, '尿液', 305, 150, 12, DIM); rrect(x, 284, 162, 42, 70, 6, '#f2f6f9', '#8aa0ae', 2); x.fillStyle = c.col; const g = 64 * S.vol; x.fillRect(287, 229 - g, 36, g);
    text(x, dead ? '幾乎沒有' : S.vol > 0.7 ? '多、顏色淡' : S.vol < 0.3 ? '少、顏色深' : '普通', 305, 246, 13, INK, 'center', true);
  }
  function update() {
    $('#ki-info').innerHTML = `<b>${host.querySelector(`[data-c="${S.c}"]`).textContent}</b>：${CASE[S.c].say}`;
    host.querySelectorAll('[data-c]').forEach(b => setOn(b, b.dataset.c === S.c));
    host.querySelectorAll('[data-org]').forEach(b => setOn(b, ROUTE.findIndex(r => r[0] === b.dataset.org) < S.route));
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.org) {
      if (S.route === 4) S.route = 0;
      if (ROUTE[S.route][0] === b.dataset.org) { S.route++; $('#ki-out').textContent = `✔ 第 ${S.route} 站：${ROUTE[S.route - 1][1]}`; }
      else { $('#ki-out').textContent = `✘ 再想想，尿液${S.route ? `離開${ROUTE[S.route - 1][1]}之後` : '一開始'}是在哪裡？`; }
    } else if (b.dataset.c) {
      if (b.dataset.c === 'dialysis' && S.c !== 'fail') { $('#ki-out').textContent = '腎臟正常工作時不需要洗腎。先按「🛑 腎臟停工」看看尿素怎麼變。'; return; }
      S.c = b.dataset.c; if (S.c in S) S[S.c] = true;
    } else return;
    update();
  });
  update();
  return () => L.stop();
}

/* ========== 6-3 體溫控制室 ========== */
const TE_MISSIONS = [
  { t: '寒流來了：環境 5 °C，把體溫維持在 36～37.5 °C', ok: s => s.env <= 5 && s.ok, say: '天冷時血管收縮減少散熱、肌肉顫抖增加產熱。' },
  { t: '熱浪來了：環境 40 °C，把體溫維持在 36～37.5 °C', ok: s => s.env >= 40 && s.ok, say: '天熱時血管擴張、流汗，幫助散熱。' },
  { t: '記錄人和蜥蜴在 3 種不同環境溫度的體溫', ok: s => s.rec >= 3, say: '人的線接近水平，蜥蜴的體溫跟著環境改變。' },
  { t: '回答：蜥蜴是哪一種動物？', ok: s => s.quizOk, say: '蜥蜴的體熱主要來自環境，是外溫動物。' }
];
function tempDemo(host, done) {
  host.innerHTML = `
    <p>你是腦裡的體溫調節中樞。環境溫度改變時，選出正確的反應，讓體溫回到綠色範圍。</p>${missionHtml(TE_MISSIONS)}
    <div class="demo-two"><div class="demo-stage"><canvas id="te-cv" aria-label="人和蜥蜴的體溫"></canvas></div>
      <div class="demo-stage"><canvas id="te-g" aria-label="環境溫度與體溫關係圖"></canvas></div></div>
    <p class="demo-out" id="te-info"></p><p class="demo-out" aria-live="polite" id="te-out"></p>
    <div class="sliders"><label>環境溫度 <b id="te-ev"></b><input type="range" id="te-e" min="0" max="45" step="5" value="25" aria-label="環境溫度"></label></div>
    <div class="scen" role="group" aria-label="身體的反應"><button class="chip" data-r="shrink">血管收縮</button><button class="chip" data-r="shiver">肌肉顫抖</button><button class="chip" data-r="widen">血管擴張</button><button class="chip" data-r="sweat">流汗</button></div>
    <div class="row-btns"><button class="btn primary" id="te-rec">📍 記錄體溫</button><button class="btn" id="te-clr">清除圖表</button></div>
    <div class="sec"><b>小測驗：蜥蜴是哪一種動物？</b><div class="opts chips" id="te-q"><button class="btn" data-a="in">內溫動物</button><button class="btn" data-a="out">外溫動物</button></div></div>`;
  const W = 300, H = 250, x = pen(host.querySelector('#te-cv'), W, H), g = pen(host.querySelector('#te-g'), W, H), $ = s => host.querySelector(s);
  const S = { env: 25, shrink: false, shiver: false, widen: false, sweat: false, pts: [], quizOk: false, T: 37, L: 26 };
  const kit = missionKit(host, TE_MISSIONS, '#te-out', done);
  const body = () => 36.8 + (S.env - 25) * 0.09 + (S.shrink ? 0.7 : 0) + (S.shiver ? 1 : 0) - (S.widen ? 0.7 : 0) - (S.sweat ? 1 : 0);
  const liz = () => S.env + 1;
  const inRange = T => T >= 36 && T <= 37.5;
  function draw(t) {
    const k0 = prefersReduced() ? 1 : 0.08; S.T += (body() - S.T) * k0; S.L += (liz() - S.L) * k0;
    const cold = clamp((20 - S.env) / 20, 0, 1), hot = clamp((S.env - 28) / 15, 0, 1);
    x.fillStyle = `rgb(${Math.round(lerp(244, 205, cold))},${Math.round(lerp(249, 226, cold) - hot * 32)},${Math.round(253 - hot * 78)})`; x.fillRect(0, 0, W, H);
    if (S.env <= 10) for (let k = 0; k < 24; k++) disc(x, (k * 53 + Math.sin(t + k) * 8) % W, (k * 37 + t * 24) % H, 2, '#fff');
    // 人
    const jx = S.shiver && !prefersReduced() ? Math.sin(t * 50) * 1.8 : 0, px = 78 + jx, skin = S.widen ? '#f29a86' : S.shrink ? '#f3e3da' : '#f6c9a8';
    rrect(x, px - 26, 104, 52, 74, 16, '#3d8fc4'); path(x, [[px - 28, 116], [px - 42, 158]], skin, 12); path(x, [[px + 28, 116], [px + 42, 158]], skin, 12); path(x, [[px - 12, 178], [px - 12, 222]], '#33506a', 15); path(x, [[px + 12, 178], [px + 12, 222]], '#33506a', 15);
    disc(x, px, 76, 27, skin); disc(x, px - 9, 74, 2.8, INK); disc(x, px + 9, 74, 2.8, INK); x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); inRange(S.T) ? x.arc(px, 82, 8, 0.2, Math.PI - 0.2) : x.arc(px, 94, 7, Math.PI + 0.3, -0.3); x.stroke();
    if (S.sweat) for (let k = 0; k < 5; k++) { const u = (t * 0.7 + k / 5) % 1; disc(x, px + (k % 2 ? 1 : -1) * (24 + k), 60 + u * 60, 3, '#4aa3df'); }
    if (S.widen || S.shrink) [-1, 1].forEach(s => path(x, [[px + s * 30, 120], [px + s * 41, 154]], RED, S.widen ? 5 : 1.2));
    text(x, `${S.T.toFixed(1)} °C`, 78, 30, 20, inRange(S.T) ? OK : RED, 'center', true); text(x, S.T > 37.5 ? '太熱了' : S.T < 36 ? '太冷了' : '恆定範圍', 78, 240, 13, inRange(S.T) ? OK : RED, 'center', true);
    // 蜥蜴
    x.fillStyle = '#9aa7b0'; x.beginPath(); x.ellipse(216, 208, 62, 20, 0, 0, TAU); x.fill();
    const lc = `rgb(${Math.round(lerp(90, 160, S.L / 46))},${Math.round(lerp(130, 150, S.L / 46))},${Math.round(lerp(150, 50, S.L / 46))})`;
    path(x, [[176, 184], [160, 176], [146, 188]], lc, 7); x.fillStyle = lc; x.beginPath(); x.ellipse(206, 182, 34, 12, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(246, 174, 15, 10, -0.2, 0, TAU); x.fill(); disc(x, 251, 171, 2.4, '#fff'); disc(x, 251, 171, 1.4, INK);
    [[186, 1], [222, 1]].forEach(([a]) => path(x, [[a, 188], [a - 6, 200]], lc, 5));
    text(x, `蜥蜴 ${S.L.toFixed(0)} °C`, 214, 142, 16, INK, 'center', true); text(x, '（體溫跟著環境）', 214, 240, 12, DIM);
    // 圖：橫軸環境、縱軸體溫
    const gx = 40, gy = 212, gw = 240, gh = 180, X = v => gx + v / 45 * gw, Y = v => gy - v / 50 * gh;
    g.fillStyle = BG; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(42,148,70,.18)'; g.fillRect(gx, Y(37.5), gw, Y(36) - Y(37.5));
    g.strokeStyle = '#d5e2ea'; g.lineWidth = 1; for (let k = 10; k <= 50; k += 10) { g.beginPath(); g.moveTo(gx, Y(k)); g.lineTo(gx + gw, Y(k)); g.stroke(); text(g, String(k), gx - 8, Y(k), 11, DIM, 'right'); }
    for (let k = 0; k <= 40; k += 10) text(g, String(k), X(k), gy + 12, 11, DIM);
    path(g, [[gx, 24], [gx, gy], [gx + gw + 6, gy]], LINE, 2); text(g, '體溫（°C）', 8, 14, 12, DIM, 'left'); text(g, '環境溫度（°C）', gx + gw, gy + 28, 12, DIM, 'right');
    const P = S.pts.slice().sort((a, b) => a.e - b.e); [['h', RED], ['l', '#4a8a3a']].forEach(([k, c]) => { if (P.length > 1) path(g, P.map(p => [X(p.e), Y(p[k])]), c, 2.5); P.forEach(p => disc(g, X(p.e), Y(p[k]), 4.5, c)); });
    disc(g, gx + 150, 14, 4.5, RED); text(g, '人', gx + 160, 14, 12, INK, 'left'); disc(g, gx + 188, 14, 4.5, '#4a8a3a'); text(g, '蜥蜴', gx + 198, 14, 12, INK, 'left');
  }
  function update() {
    const T = body();
    $('#te-ev').textContent = `${S.env} °C`;
    $('#te-info').innerHTML = `環境 <b>${S.env} °C</b>　人的體溫 <b>${T.toFixed(1)} °C</b>　${inRange(T) ? '✔ 在恆定範圍' : T > 37.5 ? '太熱了，要增加散熱' : '太冷了，要保溫和產熱'}　<span class="small">（示意模型）</span>`;
    host.querySelectorAll('[data-r]').forEach(b => setOn(b, S[b.dataset.r]));
    kit.check({ env: S.env, ok: inRange(T), rec: S.pts.length, quizOk: S.quizOk }); L.kick();
  }
  const L = loop(draw);
  $('#te-e').addEventListener('input', e => { S.env = Number(e.target.value); update(); });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.r) { const r = b.dataset.r; S[r] = !S[r]; if (S[r] && r === 'shrink') S.widen = false; if (S[r] && r === 'widen') S.shrink = false; }
    else if (b.id === 'te-rec') {
      if (!inRange(body())) { $('#te-out').textContent = '先把人的體溫調回綠色範圍，再記錄。'; return; }
      S.pts = S.pts.filter(p => p.e !== S.env).concat({ e: S.env, h: body(), l: liz() }); $('#te-out').textContent = `記錄：環境 ${S.env} °C，人 ${body().toFixed(1)} °C、蜥蜴 ${liz()} °C`;
    } else if (b.id === 'te-clr') S.pts = [];
    else if (b.dataset.a) {
      host.querySelectorAll('#te-q .btn').forEach(q => q.classList.remove('right', 'wrong'));
      if (b.dataset.a === 'out') { b.classList.add('right'); S.quizOk = true; } else { b.classList.add('wrong'); $('#te-out').textContent = '✘ 看看圖上綠色的線：蜥蜴的體溫有沒有跟著環境改變？'; }
    } else return;
    update();
  });
  update();
  return () => L.stop();
}

/* ========== 6-3 血糖銀行 ========== */
const SU_MISSIONS = [
  { t: '吃一碗飯，再用激素讓血糖回到正常範圍', ok: s => s.fixHigh, say: '血糖太高 → 胰島素：葡萄糖合成肝糖存起來，血糖下降。' },
  { t: '餓一整晚，再用激素讓血糖回到正常範圍', ok: s => s.fixLow, say: '血糖太低 → 升糖素：肝糖分解成葡萄糖，血糖上升。' },
  { t: '遇到緊急狀況：分泌腎上腺素', ok: s => s.adr, say: '腎上腺素讓肝糖分解，血糖上升，身體有能量應付危險。' },
  { t: '切換成「胰島素不足」，吃一碗飯看看', ok: s => s.dm, say: '缺少胰島素，血糖一直降不下來，這就是糖尿病的情形。' }
];
function sugarDemo(host, done) {
  host.innerHTML = `
    <p>你是胰臟裡的胰島。血糖太高或太低時，選對激素，讓血糖回到綠色範圍（示意 70～110 mg/dL）。</p>${missionHtml(SU_MISSIONS)}
    <div class="demo-two"><div class="demo-stage"><canvas id="su-cv" aria-label="血管裡的葡萄糖與肝臟裡的肝糖"></canvas></div>
      <div class="demo-stage"><canvas id="su-g" aria-label="血糖變化圖"></canvas></div></div>
    <p class="demo-out" id="su-info"></p><p class="demo-out" aria-live="polite" id="su-out"></p>
    <div class="scen" role="group" aria-label="發生什麼事"><b style="align-self:center">事件</b><button class="chip" data-ev="eat">🍚 吃一碗飯</button><button class="chip" data-ev="fast">🌙 餓一整晚</button></div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="分泌激素"><b style="align-self:center">激素</b><button class="chip" data-h="ins">胰島素</button><button class="chip" data-h="glu">升糖素</button><button class="chip" data-h="adr">腎上腺素</button></div>
    <div class="row-btns"><button class="btn" id="su-dm" aria-pressed="false">🩺 胰島素不足</button><button class="btn" id="su-clr">↺ 重新開始</button></div>`;
  const W = 300, H = 250, x = pen(host.querySelector('#su-cv'), W, H), g = pen(host.querySelector('#su-g'), W, H), $ = s => host.querySelector(s);
  const S = { b: 90, store: 5, hist: [90], dm: false, high: false, low: false, fixHigh: false, fixLow: false, adr: false, dmSeen: false, move: 0, mt: 0 };
  const kit = missionKit(host, SU_MISSIONS, '#su-out', done);
  const ok = b => b >= 70 && b <= 110;
  const hex = (px, py, r, col) => { x.fillStyle = col; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; k ? x.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r) : x.moveTo(px + r, py); } x.closePath(); x.fill(); };
  function draw(t) {
    clear(x, W, H);
    rrect(x, 8, 26, 284, 74, 30, '#f7c4c0', '#c4423a', 3); text(x, '血管（血糖）', 150, 14, 13, '#a03028', 'center', true);
    const n = Math.round(S.b / 10); for (let k = 0; k < n; k++) hex(28 + ((k * 47 + t * 22) % 246), 42 + (k * 19) % 46, 6.5, GOLD);
    x.fillStyle = '#94463e'; x.beginPath(); x.moveTo(24, 170); x.quadraticCurveTo(90, 126, 272, 150); x.quadraticCurveTo(286, 206, 190, 224); x.quadraticCurveTo(40, 250, 24, 170); x.fill();
    text(x, '肝臟（肝糖銀行）', 150, 238, 13, '#7a3028', 'center', true);
    for (let k = 0; k < S.store; k++) { const px = 70 + (k % 5) * 38, py = 168 + Math.floor(k / 5) * 26; [0, 1, 2].forEach(j => hex(px + j * 9, py + (j % 2) * 5, 6, '#ffd98a')); }
    if (S.move && t - S.mt < 1.6) for (let k = 0; k < 4; k++) { const u = clamp((t - S.mt) / 1.2 - k * 0.12, 0, 1), y = S.move > 0 ? lerp(160, 84, u) : lerp(84, 160, u); hex(110 + k * 26, y, 7, '#fff2b0'); }
    if (S.move) text(x, S.move > 0 ? '肝糖 → 葡萄糖 ↑' : '葡萄糖 → 肝糖 ↓', 150, 118, 14, S.move > 0 ? '#c4682a' : BLUE, 'center', true);
    const gx = 42, gy = 214, gw = 244, gh = 176, Y = v => gy - clamp(v, 30, 210) / 210 * gh, m = S.hist.slice(-12);
    g.fillStyle = BG; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(42,148,70,.18)'; g.fillRect(gx, Y(110), gw, Y(70) - Y(110));
    [50, 100, 150, 200].forEach(v => { g.strokeStyle = '#d5e2ea'; g.lineWidth = 1; g.beginPath(); g.moveTo(gx, Y(v)); g.lineTo(gx + gw, Y(v)); g.stroke(); text(g, String(v), gx - 6, Y(v), 11, DIM, 'right'); });
    path(g, [[gx, 28], [gx, gy], [gx + gw, gy]], LINE, 2); text(g, '血糖（mg/dL）', 6, 14, 12, DIM, 'left'); text(g, '時間 →', gx + gw, gy + 16, 12, DIM, 'right'); text(g, '正常範圍', gx + gw - 4, Y(90), 11, OK, 'right');
    const P = m.map((v, k) => [gx + 8 + k * 20, Y(v)]); if (P.length > 1) path(g, P, RED, 3); P.forEach((p, k) => disc(g, p[0], p[1], 4.5, ok(m[k]) ? OK : RED));
  }
  function update() {
    $('#su-info').innerHTML = `血糖 <b style="color:${ok(S.b) ? OK : RED}">${S.b}</b> mg/dL（${S.b > 110 ? '太高' : S.b < 70 ? '太低' : '正常'}）　肝糖存量：<b>${S.store}</b> 份${S.dm ? '　🩺 胰島素不足' : ''}`;
    setOn($('#su-dm'), S.dm); kit.check({ fixHigh: S.fixHigh, fixLow: S.fixLow, adr: S.adr, dm: S.dmSeen }); L.kick();
  }
  const push = v => { S.b = clamp(v, 40, 200); S.hist.push(S.b); };
  const say = t => { $('#su-out').textContent = t; };
  const anim = d => { S.move = d; S.mt = now(); };
  let clock = 0; const now = () => clock;
  const L = loop(t => { clock = t; draw(t); });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const ev = b.dataset.ev, h = b.dataset.h;
    if (ev === 'eat') {
      S.move = 0; push(S.b + 75); if (S.b > 110) S.high = true;
      if (S.dm) { push(S.b + 10); push(S.b - 5); S.dmSeen = true; say('血糖衝高後，一直降不下來。'); } else say('澱粉消化成葡萄糖，血糖上升了！要派哪一種激素？');
    } else if (ev === 'fast') { S.move = 0; push(S.b - 40); if (S.b < 70) S.low = true; say(S.b < 70 ? '細胞一直用掉葡萄糖，血糖太低了！要派哪一種激素？' : '細胞用掉一些葡萄糖，血糖下降了。'); }
    else if (h === 'ins') {
      if (S.dm) say('胰島素不足，沒辦法把葡萄糖存起來。');
      else if (S.b <= 80) say('✘ 血糖已經不高了，再分泌胰島素會更低。');
      else { const was = S.b > 110; push(was ? Math.max(95, S.b - 45) : S.b - 15); S.store = Math.min(10, S.store + 1); anim(-1); say('胰島素：把葡萄糖合成肝糖存進肝臟。'); if (was && ok(S.b) && S.high) S.fixHigh = true; }
    } else if (h) {
      if (h === 'glu' && S.b > 110) say('✘ 血糖已經太高了，升糖素會讓它更高。');
      else if (!S.store) say('肝糖用完了，要吃東西補充！');
      else { const was = S.b < 70; push(was ? Math.min(100, Math.max(75, S.b + 30)) : S.b + (h === 'adr' ? 40 : 20)); S.store--; anim(1); say(h === 'adr' ? '腎上腺素：快把肝糖分解，準備逃跑或應戰！' : '升糖素：把肝糖分解成葡萄糖，放回血液。'); if (h === 'adr') S.adr = true; else if (was && ok(S.b) && S.low) S.fixLow = true; if (S.b > 110) S.high = true; }
    } else if (b.id === 'su-dm') { S.dm = !S.dm; say(S.dm ? '現在胰島素不足。吃一碗飯看看血糖怎麼變。' : '胰島素恢復正常了。'); }
    else if (b.id === 'su-clr') { Object.assign(S, { b: 90, store: 5, hist: [90], dm: false, high: false, low: false, move: 0 }); say('重新開始。'); }
    else return;
    update();
  });
  update();
  return () => L.stop();
}

export const DEMOS = {
  breath: { title: '呼吸運動與呼出的氣體', fn: breathDemo },
  kidney: { title: '腎臟淨水廠', fn: kidneyDemo },
  temp: { title: '體溫控制室', fn: tempDemo },
  sugar: { title: '血糖銀行', fn: sugarDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
