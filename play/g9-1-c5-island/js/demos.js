// 動手玩：四個小實驗（純 Canvas，不需要 WebGL）
// 每個 demo(host, done) 把畫面畫進 host；學生完成全部任務時呼叫 done()；回傳 cleanup()。
import { esc, prefersReduced } from './store.js';

const TAU = Math.PI * 2;
const INK = '#1f2a33', DIM = '#5a6b78', BG = '#fdf7ee', LINE = '#33424e';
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

/* ========== 5-1 找水工程師：水循環、井、超抽地下水 ========== */
const CYCLE = [['evap', '海水蒸發'], ['cloud', '凝結成雲'], ['rain', '降雨降雪'], ['soak', '滲入地下或流回海洋']];
const WA_MISSIONS = [
  { t: '從海水開始，依序點出水循環的 4 個步驟', ok: s => s.route === 4, say: '太陽的能量讓水蒸發，重力讓水落下、流動，水就這樣循環。' },
  { t: '把井挖到有水為止', ok: s => s.wet, say: '井要挖到地下水面以下，才會有水。井裡的水面和地下水面差不多高。' },
  { t: '乾季來了：把雨量調到最小，看地下水面怎麼變', ok: s => s.rain <= 5, say: '補充的水變少，地下水面下降，淺的井可能會乾掉。' },
  { t: '超抽：讓抽水量遠遠大於雨水補充', ok: s => s.over, say: '地下水面大幅下降，地層下陷，海水也入侵地下水，井水變鹹。' },
  { t: '超抽之後少抽一點、多下雨，看地面會不會恢復', ok: s => s.back, say: '地下水面會慢慢回升，但是壓扁的地層回不來，地面還是比原來低。' }
];
function waterDemo(host, done) {
  host.innerHTML = `
    <p>先排出水循環的順序，再當一次找水工程師：挖井、抽水、看地層怎麼變。</p>${missionHtml(WA_MISSIONS)}
    <div class="demo-stage"><canvas id="wa-cv" aria-label="海洋、雲、井與地層的剖面圖"></canvas></div>
    <p class="demo-out" id="wa-info"></p><p class="demo-out" aria-live="polite" id="wa-out"></p>
    <div class="scen" role="group" aria-label="水循環的步驟"><b style="align-self:center">水循環</b>${[2, 0, 3, 1].map(k => `<button class="chip" data-cy="${CYCLE[k][0]}">${CYCLE[k][1]}</button>`).join('')}</div>
    <div class="sliders"><label>井的深度 <b id="wa-dv"></b><input type="range" id="wa-d" min="5" max="100" value="10" aria-label="井的深度"></label>
      <label>雨水補充 <b id="wa-rv"></b><input type="range" id="wa-r" min="0" max="100" value="50" aria-label="雨水補充的量"></label>
      <label>抽水量 <b id="wa-pv"></b><input type="range" id="wa-p" min="0" max="100" value="20" aria-label="抽水量"></label></div>
    <p class="small">示意模型：數字沒有單位，只比較多和少。</p>`;
  const W = 380, H = 290, x = pen(host.querySelector('#wa-cv'), W, H), $ = s => host.querySelector(s);
  const S = { route: 0, depth: 10, rain: 50, pump: 20, wet: false, over: false, back: false, sink: 0, lv: 25, sk: 0 };
  const kit = missionKit(host, WA_MISSIONS, '#wa-out', done);
  const level = () => clamp(40 + (S.pump - S.rain) * 0.5, 12, 92);      // 地下水面的深度（0＝地表、100＝不透水層）
  const G0 = 118, ROCK = 250, SEA_X = 296;
  function draw(t) {
    const k0 = prefersReduced() ? 1 : 0.06; S.lv += (level() - S.lv) * k0; S.sk += (S.sink - S.sk) * k0;
    const g = G0 + S.sk * 16, wy = g + (ROCK - g) * S.lv / 100, seaY = 134;
    // 天空、太陽、雲
    x.fillStyle = '#dcedf7'; x.fillRect(0, 0, W, H);
    disc(x, 344, 24, 13, '#ffc93c');
    const wetSky = S.rain / 100, lit = k => S.route > k;
    x.fillStyle = wetSky > 0.55 ? '#8fa3b3' : '#ffffff'; [[96, 34, 16], [116, 28, 20], [138, 35, 15]].forEach(([cx, cy, r]) => { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); });
    if (S.rain > 5) for (let k = 0; k < Math.ceil(S.rain / 5); k++) { const u = (t * 0.9 + hash(k)) % 1, px = 84 + hash(k + 40) * 66, py = 52 + u * (g - 56); x.strokeStyle = BLUE; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 2, py + 7); x.stroke(); }
    // 地層：透水層（砂岩、礫岩）＋不透水層（頁岩）
    spill(x, [[0, g], [240, g], [SEA_X + 22, 200], [SEA_X + 22, ROCK], [0, ROCK]], '#ecd6a0');
    for (let k = 0; k < 130; k++) { const px = hash(k) * 270, py = g + 6 + hash(k + 200) * (ROCK - g - 10); disc(x, px, py, 1.4 + hash(k + 90) * 1.4, '#c9a765'); }
    // 飽含地下水的部分；超抽時海水入侵
    x.save(); x.beginPath(); x.moveTo(0, g); x.lineTo(240, g); x.lineTo(SEA_X + 22, 200); x.lineTo(SEA_X + 22, ROCK); x.lineTo(0, ROCK); x.closePath(); x.clip();
    x.fillStyle = 'rgba(47,130,208,.42)'; x.fillRect(0, wy, W, ROCK - wy);
    const salty = level() > 60; if (salty) spill(x, [[SEA_X + 30, 160], [150, ROCK], [SEA_X + 30, ROCK]], 'rgba(20,96,110,.55)');
    x.restore();
    x.strokeStyle = BLUE; x.lineWidth = 2; x.setLineDash([6, 4]); x.beginPath(); x.moveTo(0, wy); x.lineTo(Math.min(262, 240 + (wy - g) * 0.6), wy); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#8d8a86'; x.fillRect(0, ROCK, W, H - ROCK); x.strokeStyle = '#6f6c69'; x.lineWidth = 1.5; for (let r = 0; r < 3; r++) for (let k = 0; k < 13; k++) { x.beginPath(); x.moveTo(k * 32 + r * 12, ROCK + 8 + r * 12); x.lineTo(k * 32 + 16 + r * 12, ROCK + 8 + r * 12); x.stroke(); }
    // 海
    x.fillStyle = '#2f86a8'; x.beginPath(); x.moveTo(W, seaY); x.lineTo(258, seaY + 6 > g ? seaY : g); x.lineTo(SEA_X + 22, 200); x.lineTo(SEA_X + 22, ROCK); x.lineTo(W, ROCK); x.closePath(); x.fill();
    text(x, '海洋', 350, 196, 13, '#fff', 'center', true);
    for (let k = 0; k < 4; k++) { const u = (t * 0.25 + k / 4) % 1; x.globalAlpha = 1 - u; disc(x, 318 + k * 15, seaY - 6 - u * 60, 3, '#6fb5d6'); x.globalAlpha = 1; }
    // 房子（地層下陷時跟著往下）、原來的地面
    if (S.sk > 0.05) { x.strokeStyle = RED; x.lineWidth = 1.5; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(0, G0); x.lineTo(236, G0); x.stroke(); x.setLineDash([]); text(x, '原來的地面', 150, G0 - 9, 12, RED, 'right', true); }
    rrect(x, 18, g - 24, 30, 24, 2, '#f7efe2', '#8a6440', 1.5); spill(x, [[13, g - 24], [33, g - 40], [53, g - 24]], '#b8562a'); x.fillStyle = '#6b4a2f'; x.fillRect(29, g - 13, 8, 13);
    // 井
    const wd = g + (ROCK - g) * Math.min(98, S.depth) / 100, wx = 196;
    x.fillStyle = '#fffdf6'; x.fillRect(wx, g - 2, 20, wd - g + 2); if (wd > wy) { x.fillStyle = salty ? '#1c7f86' : '#4aa3e6'; x.fillRect(wx, wy, 20, wd - wy); }
    x.strokeStyle = '#6b4a2f'; x.lineWidth = 3; x.beginPath(); x.moveTo(wx, g - 12); x.lineTo(wx, wd); x.lineTo(wx + 20, wd); x.lineTo(wx + 20, g - 12); x.stroke();
    text(x, '井', wx + 10, g - 24, 13, INK, 'center', true);
    text(x, '地下水面', 8, clamp(wy - 9, g + 12, ROCK - 26), 12, '#1b57b0', 'left', true);
    text(x, '透水層（砂岩、礫岩）', 8, ROCK - 12, 12, '#2e2106', 'left', true); text(x, '不透水層（頁岩）', 8, H - 17, 13, '#fff', 'left', true);
    // 水循環的標示
    [['① 蒸發', 326, 74, 0], ['② 凝結成雲', 168, 14, 1], ['③ 降水', 60, 66, 2], ['④ 滲入、流動', 128, g + 14, 3]].forEach(([s, px, py, k]) => { if (lit(k)) { x.font = `700 12px ${FONT}`; const w = x.measureText(s).width + 12; rrect(x, px - w / 2, py - 10, w, 20, 10, GOLD); text(x, s, px, py, 12, INK, 'center', true); } });
  }
  function update() {
    const lv = level(), wet = S.depth > lv + 2;
    if (wet) S.wet = true;
    if (S.pump >= S.rain + 45) { S.over = true; S.sink = 1; }
    if (S.over && S.pump <= S.rain - 20) S.back = true;
    $('#wa-dv').textContent = S.depth; $('#wa-rv').textContent = S.rain; $('#wa-pv').textContent = S.pump;
    $('#wa-info').innerHTML = `井裡${wet ? (lv > 60 ? '<b>有水，但變鹹了</b>' : '<b>有水</b>') : '<b>沒有水</b>'}。抽水量${S.pump > S.rain ? '<b>大於</b>' : S.pump < S.rain ? '小於' : '等於'}補充量${S.sink ? '，地層已經下陷。' : '。'}`;
    host.querySelectorAll('[data-cy]').forEach(b => setOn(b, CYCLE.findIndex(r => r[0] === b.dataset.cy) < S.route));
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  [['#wa-d', 'depth'], ['#wa-r', 'rain'], ['#wa-p', 'pump']].forEach(([s, k]) => $(s).addEventListener('input', e => { S[k] = +e.target.value; update(); }));
  host.addEventListener('click', e => {
    const b = e.target.closest('[data-cy]'); if (!b) return;
    if (S.route === 4) S.route = 0;
    if (CYCLE[S.route][0] === b.dataset.cy) { S.route++; $('#wa-out').textContent = `✔ 第 ${S.route} 步：${CYCLE[S.route - 1][1]}`; }
    else $('#wa-out').textContent = `✘ 再想想，${S.route ? `「${CYCLE[S.route - 1][1]}」之後` : '海水要怎麼跑到天上？第一步'}是什麼？`;
    update();
  });
  update();
  return () => L.stop();
}

/* ========== 5-2 河流搬運站：流速、沉積、水庫與海岸線 ========== */
const RI_MISSIONS = [
  { t: '把流速調到最快，讓礫石、砂、泥都被帶走', ok: s => s.v >= 80, say: '流速快，侵蝕和搬運的能力強，連大石頭都推得動。上游常是這樣。' },
  { t: '慢慢調慢，找出哪一種顆粒最先停下來', ok: s => s.fast && s.v > 40 && s.v <= 70, say: '最大的礫石先沉積，砂和泥還能繼續被帶走。' },
  { t: '把流速調到最慢，讓全部顆粒都沉積', ok: s => s.fast && s.v <= 10, say: '流速很慢時，連細細的泥也沉下來。河口的三角洲就是這樣堆出來的。' },
  { t: '在中游蓋一座水庫，看海岸線怎麼變', ok: s => s.dam, say: '泥沙被水庫攔住，河口的沉積比海浪帶走的少，海岸線往陸地後退。' },
  { t: '把 4 個現象都分對', ok: s => s.sorted === 4, say: '在原地是風化，剝離原地是侵蝕，帶走是搬運，停下來是沉積。' }
];
const SORT = [['樹根把岩石撐裂', '風化'], ['河水把河床越切越深', '侵蝕'], ['風把沙子吹到遠方', '搬運'], ['泥沙在河口堆成三角洲', '沉積']];
const KINDS = ['風化', '侵蝕', '搬運', '沉積'];
function riverDemo(host, done) {
  host.innerHTML = `
    <p>調整河水的流速，看礫石、砂、泥誰被帶走、誰停下來；再蓋一座水庫試試看。</p>${missionHtml(RI_MISSIONS)}
    <div class="demo-stage"><canvas id="ri-cv" aria-label="河流從山上流到海裡的剖面圖"></canvas></div>
    <p class="demo-out" id="ri-info"></p><p class="demo-out" aria-live="polite" id="ri-out"></p>
    <div class="sliders"><label>流速 <b id="ri-vv"></b><input type="range" id="ri-v" min="0" max="100" value="60" aria-label="河水的流速"></label></div>
    <div class="row-btns"><button class="btn primary" id="ri-dam" aria-pressed="false">🧱 蓋水庫</button></div>
    <p style="margin:10px 0 4px"><b>這是哪一種作用？</b> <span id="ri-q"></span></p>
    <div class="scen" role="group" aria-label="四種作用">${KINDS.map(k => `<button class="chip" data-k="${k}">${k}</button>`).join('')}</div>`;
  const W = 380, H = 250, x = pen(host.querySelector('#ri-cv'), W, H), $ = s => host.querySelector(s);
  const S = { v: 60, fast: false, dam: false, sorted: 0, coast: 290 };
  const kit = missionKit(host, RI_MISSIONS, '#ri-out', done);
  const NEED = { 礫石: 70, 砂: 40, 泥: 10 }, moves = n => S.v > NEED[n];
  const bed = px => px < 60 ? lerp(70, 92, px / 60) : px < 150 ? lerp(92, 142, (px - 60) / 90) : px < 290 ? lerp(142, 166, (px - 150) / 140) : lerp(166, 214, clamp((px - 290) / 70, 0, 1));
  const ps = []; ['礫石', '砂', '泥'].forEach((n, j) => { for (let k = 0; k < 7; k++) ps.push({ n, p: 20 + hash(k + j * 9) * 230, sz: [6, 3.4, 1.9][j], off: k }); });
  let last = 0;
  function draw(t) {
    const dt = clamp(t - last, 0, 0.05); last = t;
    const goal = S.dam ? 262 : 298; S.coast += (goal - S.coast) * (prefersReduced() ? 1 : 0.03);
    x.fillStyle = '#dcedf7'; x.fillRect(0, 0, W, H);
    // 海
    x.fillStyle = '#2f86a8'; x.fillRect(240, 160, W - 240, 70);
    // 陸地（海岸線的位置會移動）
    const pts = [[0, H], [0, bed(0)]]; for (let px = 10; px <= S.coast - 20; px += 10) pts.push([px, Math.min(bed(px), 158)]); pts.push([S.coast, 160], [S.coast + 34, 214], [S.coast + 50, H]);
    spill(x, pts, '#c9824a');
    x.save(); x.beginPath(); pts.forEach((p, k) => k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.clip(); ['#b06a38', '#d99a5e', '#a65a30'].forEach((c, k) => { x.fillStyle = c; x.fillRect(0, 176 + k * 26, W, 12); }); x.restore();
    x.fillStyle = '#8b8175'; x.fillRect(0, 238, W, 12);
    // 河水
    const wat = [[0, bed(0) - 8]]; for (let px = 10; px <= S.coast; px += 10) wat.push([px, Math.min(bed(px), 158) - 8]); for (let px = Math.floor(S.coast / 10) * 10; px >= 0; px -= 10) wat.push([px, Math.min(bed(px), 158) + 2]); spill(x, wat, '#58b4d8');
    if (S.dam) { spill(x, [[70, bed(70) + 2], [70, 96], [140, 96], [140, bed(140) + 2]], '#58b4d8'); spill(x, [[138, 88], [147, 88], [154, 148], [138, 148]], '#6d7480'); text(x, '水庫', 106, 84, 13, INK, 'center', true); }
    // 顆粒
    ps.forEach(o => {
      if (moves(o.n) && !prefersReduced()) o.p += dt * (18 + S.v * 0.9) * (o.n === '礫石' ? 0.7 : 1);
      const stop = S.dam ? 130 - (o.off % 5) * 9 : S.coast + 8 + (o.off % 4) * 6;
      if (o.p > stop) { if (S.dam || !moves(o.n)) o.p = stop; else if (o.p > S.coast + 34) o.p = 6; }
      const y = o.p > S.coast ? 166 + (o.p - S.coast) * 1.1 : Math.min(bed(o.p), 158);
      const hop = moves(o.n) ? Math.abs(Math.sin(t * 6 + o.off)) * 4 : 0;
      const col = o.n === '礫石' ? '#6b5a4c' : o.n === '砂' ? '#f4d47c' : '#7a3f1c';
      if (o.n === '礫石' && o.p < 110) { x.save(); x.translate(o.p, y - 5 - hop); x.rotate(o.p * 0.08); x.fillStyle = col; x.fillRect(-6, -5, 12, 10); x.restore(); }   // 上游的石頭有稜角
      else { disc(x, o.p, y - o.sz * 0.8 - hop, o.n === '礫石' ? 5 : o.sz, col); }
    });
    if (S.dam) { x.strokeStyle = RED; x.lineWidth = 2; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(298, 128); x.lineTo(298, 172); x.stroke(); x.setLineDash([]); text(x, '原來的海岸線', 372, 120, 12, RED, 'right', true); }
    text(x, '上游', 22, 50, 13, INK, 'left', true); text(x, '下游', 214, 132, 13, INK, 'center', true); text(x, '海洋', 350, 188, 13, '#fff', 'center', true);
    [['礫石', '#6b5a4c'], ['砂', '#f4d47c'], ['泥', '#7a3f1c']].forEach(([n, c], k) => { rrect(x, 196 + k * 60, 12, 56, 38, 8, '#fff', moves(n) ? OK : RED, 2); disc(x, 208 + k * 60, 24, [6, 4, 2.5][k], c); text(x, n, 218 + k * 60, 24, 12, INK, 'left', true); text(x, moves(n) ? '被帶走' : '沉積', 224 + k * 60, 40, 12, moves(n) ? '#1d7a36' : RED, 'center', true); });
  }
  function update() {
    if (S.v >= 80) S.fast = true;
    $('#ri-vv').textContent = S.v >= 80 ? '很快' : S.v > 40 ? '中等' : S.v > 10 ? '慢' : '很慢';
    const mv = Object.keys(NEED).filter(moves);
    $('#ri-info').innerHTML = `被帶走：<b>${mv.join('、') || '沒有'}</b>；沉積：<b>${Object.keys(NEED).filter(n => !moves(n)).join('、') || '沒有'}</b>`;
    const q = SORT[S.sorted]; $('#ri-q').textContent = q ? `（${S.sorted + 1}/4）${q[0]}` : '全部分對了！';
    const d = $('#ri-dam'); setOn(d, S.dam); d.textContent = S.dam ? '↩ 拆掉水庫' : '🧱 蓋水庫';
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#ri-v').addEventListener('input', e => { S.v = +e.target.value; update(); });
  $('#ri-dam').addEventListener('click', () => { S.dam = !S.dam; ps.forEach(o => { o.p = Math.min(o.p, 120); }); update(); });
  host.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b || S.sorted >= 4) return;
    if (SORT[S.sorted][1] === b.dataset.k) { $('#ri-out').textContent = `✔ 「${SORT[S.sorted][0]}」是${b.dataset.k}作用。`; S.sorted++; }
    else $('#ri-out').textContent = '✘ 再想想：它有沒有離開原地？是被帶走，還是停下來了？';
    update();
  });
  update();
  return () => L.stop();
}

/* ========== 5-3 岩石循環爐 ========== */
const ROCKS = {
  magma: { n: '岩漿', g: '熔化的岩石', say: '選擇冷卻的快慢，看會變成哪一種火成岩。' },
  granite: { n: '花岡岩', g: '火成岩', say: '在地底慢慢冷卻，礦物顆粒大，看得到石英、長石和雲母。', meta: 'gneiss' },
  basalt: { n: '玄武岩', g: '火成岩', say: '在地表快速冷卻，礦物顆粒很細，有時有氣孔。', meta: 'schist' },
  sand: { n: '砂', g: '沉積物', say: '鬆鬆的砂粒，還不是岩石。', press: 'sandstone' },
  mud: { n: '泥', g: '沉積物', say: '細細的泥，還不是岩石。', press: 'shale' },
  shell: { n: '貝殼碎屑', g: '沉積物', say: '生物的遺骸，成分是碳酸鈣。', press: 'lime' },
  sandstone: { n: '砂岩', g: '沉積岩', say: '砂粒經過壓密、膠結形成。', meta: 'quartzite' },
  shale: { n: '頁岩', g: '沉積岩', say: '泥經過壓密、膠結形成，顆粒最細。', meta: 'slate' },
  lime: { n: '石灰岩', g: '沉積岩', say: '主要成分是碳酸鈣，滴鹽酸會冒泡。', meta: 'marble' },
  gneiss: { n: '片麻岩', g: '變質岩', say: '花岡岩變質而成，礦物排成一條一條。' },
  schist: { n: '片岩', g: '變質岩', say: '玄武岩受高溫高壓後，可能變成片岩。' },
  quartzite: { n: '石英岩', g: '變質岩', say: '砂岩變質而成，非常堅硬。' },
  slate: { n: '板岩', g: '變質岩', say: '頁岩變質而成，可以剝成一片一片的石板。' },
  marble: { n: '大理岩', g: '變質岩', say: '石灰岩變質而成，成分還是碳酸鈣。' }
};
const RO_MISSIONS = [
  { t: '讓岩漿慢慢冷卻，做出花岡岩', ok: s => s.seen.granite, say: '冷得慢，礦物有時間長大，所以顆粒大。' },
  { t: '讓岩漿快速冷卻，做出玄武岩', ok: s => s.seen.basalt, say: '冷得快，礦物來不及長大，所以顆粒小。' },
  { t: '把岩石風化成碎屑，再做出一種沉積岩', ok: s => s.seen.sandstone || s.seen.shale || s.seen.lime, say: '沉積物經過壓密和膠結，就變成沉積岩。' },
  { t: '做出板岩或大理岩', ok: s => s.seen.slate || s.seen.marble, say: '頁岩變板岩、石灰岩變大理岩，都是高溫高壓的變質作用。' },
  { t: '把變質岩熔化，回到岩漿', ok: s => s.loop, say: '岩石循環完成一圈！三大類岩石可以互相轉變。' }
];
const PROC = [['slow', '🐢 慢慢冷卻'], ['quick', '💨 快速冷卻'], ['weather', '🌧️ 風化、侵蝕'], ['press', '🧱 壓密膠結'], ['heat', '🔥 高溫高壓'], ['melt', '🌋 熔化']];
function rockDemo(host, done) {
  host.innerHTML = `
    <p>選一種作用，讓手上的材料變身。放大鏡會顯示它的樣子。</p>${missionHtml(RO_MISSIONS)}
    <div class="demo-stage"><canvas id="ro-cv" aria-label="岩石放大圖與岩石循環圖"></canvas></div>
    <p class="demo-out" id="ro-info"></p><p class="demo-out" aria-live="polite" id="ro-out"></p>
    <div class="scen" role="group" aria-label="地質作用"><b style="align-self:center">作用</b>${PROC.map(([k, t]) => `<button class="chip" data-p="${k}">${t}</button>`).join('')}</div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="沉積物種類"><b style="align-self:center">換沉積物</b><button class="chip" data-s="sand">砂</button><button class="chip" data-s="mud">泥</button><button class="chip" data-s="shell">貝殼碎屑</button></div>`;
  const W = 380, H = 250, x = pen(host.querySelector('#ro-cv'), W, H), $ = s => host.querySelector(s);
  const S = { cur: 'magma', seen: {}, loop: false, pop: 1 };
  const kit = missionKit(host, RO_MISSIONS, '#ro-out', done);
  function texture(id, t) {        // 圓形放大鏡裡的樣子
    const R = 84, cx = 94, cy = 122;
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.clip(); x.translate(cx, cy);
    const fill = c => { x.fillStyle = c; x.fillRect(-R, -R, R * 2, R * 2); };
    const grains = (n, r0, r1, cols, sharp) => { for (let k = 0; k < n; k++) { const px = (hash(k) * 2 - 1) * R, py = (hash(k + 300) * 2 - 1) * R, r = lerp(r0, r1, hash(k + 600)); x.fillStyle = cols[k % cols.length]; x.beginPath(); if (sharp) { const m = 5 + (k % 3); for (let j = 0; j < m; j++) { const a = j / m * TAU + hash(k) * 3; x[j ? 'lineTo' : 'moveTo'](px + Math.cos(a) * r, py + Math.sin(a) * r); } x.closePath(); } else x.arc(px, py, r, 0, TAU); x.fill(); } };
    const bands = (cols, amp, w) => { for (let k = -8; k < 9; k++) { x.strokeStyle = cols[(k + 80) % cols.length]; x.lineWidth = w; x.beginPath(); for (let px = -R; px <= R; px += 6) x.lineTo(px, k * w + Math.sin(px * 0.05 + k * 0.25) * amp); x.stroke(); } };
    if (id === 'magma') { fill('#d9421a'); for (let k = 0; k < 14; k++) disc(x, (hash(k) * 2 - 1) * R + Math.sin(t + k) * 8, (hash(k + 50) * 2 - 1) * R + Math.cos(t * 0.8 + k) * 8, 10 + hash(k + 9) * 16, k % 2 ? '#ff9a2e' : '#ffcf4a'); }
    else if (id === 'granite') { fill('#e9e2da'); grains(150, 10, 19, ['#f6f3ee', '#e6a994', '#cfcfd2', '#2f2d2e', '#efd9cd'], true); }
    else if (id === 'basalt') { fill('#3d4046'); grains(420, 1, 2.6, ['#565a62', '#2b2d32', '#6b7078'], true); for (let k = 0; k < 9; k++) disc(x, (hash(k + 3) * 2 - 1) * 70, (hash(k + 70) * 2 - 1) * 70, 3 + hash(k) * 4, '#1d1e22'); }
    else if (id === 'sand') { fill('#fff3d8'); grains(120, 5, 8, ['#e8b95a', '#f2cf80', '#d79f45']); }
    else if (id === 'mud') { fill('#c79a72'); grains(500, 1, 2, ['#a5764e', '#8d6240']); }
    else if (id === 'shell') { fill('#eaf3f4'); for (let k = 0; k < 40; k++) { x.save(); x.translate((hash(k) * 2 - 1) * R, (hash(k + 40) * 2 - 1) * R); x.rotate(hash(k) * 6); x.fillStyle = k % 2 ? '#f7d9c4' : '#fffaf2'; x.strokeStyle = '#c79a86'; x.lineWidth = 1.2; x.beginPath(); x.arc(0, 0, 11, Math.PI, 0); x.closePath(); x.fill(); x.stroke(); x.restore(); } }
    else if (id === 'sandstone') { bands(['#e0aa5c', '#d29748', '#eac07c'], 0, 14); grains(260, 3, 5, ['#e8b95a', '#c98f3e', '#f0cd84']); }
    else if (id === 'shale') { bands(['#7d7f86', '#6b6d74', '#8f9198'], 0, 7); }
    else if (id === 'lime') { fill('#d9d5c8'); bands(['#dedacd', '#cfcaba'], 0, 16); for (let k = 0; k < 14; k++) { x.save(); x.translate((hash(k) * 2 - 1) * 74, (hash(k + 40) * 2 - 1) * 74); x.rotate(hash(k) * 6); x.strokeStyle = '#8f8871'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 9, Math.PI, 0); x.closePath(); x.stroke(); x.restore(); } }
    else if (id === 'gneiss') { bands(['#efe6df', '#4a4648', '#d9a594', '#8a8688'], 9, 11); }
    else if (id === 'schist') { bands(['#5d7a68', '#3f5a4b', '#7c9686'], 7, 6); }
    else if (id === 'quartzite') { fill('#efe3d2'); grains(130, 9, 14, ['#f7eee2', '#e6d3bb', '#f0dfcc'], true); }
    else if (id === 'slate') { bands(['#4b5360', '#3a414c', '#5b6472'], 3, 5); }
    else if (id === 'marble') { fill('#f6f4f0'); bands(['rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(130,140,150,.45)'], 16, 8); }
    x.restore(); x.strokeStyle = '#5a3a22'; x.lineWidth = 6; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.stroke();
  }
  function draw(t) {
    clear(x, W, H);
    const r = ROCKS[S.cur]; texture(S.cur, prefersReduced() ? 0 : t);
    text(x, r.n, 94, 20, 18, INK, 'center', true); text(x, r.g, 94, 226, 14, DIM, 'center', true);
    // 右邊：岩石循環圖
    const N = { '熔化的岩石': [282, 32, '岩漿', '#d9421a'], '火成岩': [334, 104, '火成岩', '#565a62'], '沉積物': [306, 200, '沉積物', '#b07a1f'], '沉積岩': [224, 184, '沉積岩', '#a8682c'], '變質岩': [222, 92, '變質岩', '#4f6f9a'] };
    const arrow = (a, b, c) => { const [x1, y1] = N[a], [x2, y2] = N[b], d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d, s = 5 + 1 / Math.hypot(ux / 31, uy / 16), ex = x2 - ux * s, ey = y2 - uy * s; path(x, [[x1 + ux * s, y1 + uy * s], [ex, ey]], c, 2.5); spill(x, [[ex + ux * 5, ey + uy * 5], [ex - ux * 5 - uy * 5, ey - uy * 5 + ux * 5], [ex - ux * 5 + uy * 5, ey - uy * 5 - ux * 5]], c); };
    [['熔化的岩石', '火成岩'], ['火成岩', '沉積物'], ['沉積物', '沉積岩'], ['沉積岩', '變質岩'], ['變質岩', '熔化的岩石'], ['火成岩', '變質岩']].forEach(([a, b]) => arrow(a, b, '#a9977f'));
    Object.entries(N).forEach(([k, [px, py, s, c]]) => { const on = k === r.g; rrect(x, px - 30, py - 15, 60, 30, 15, on ? c : '#fff', c, on ? 4 : 2); text(x, s, px, py, 13, on ? '#fff' : c, 'center', true); });
  }
  function go(id, msg) { S.cur = id; S.seen[id] = true; $('#ro-out').textContent = msg; }
  function act(p) {
    const r = ROCKS[S.cur], rock = /岩$/.test(r.g) && S.cur !== 'magma', no = m => { $('#ro-out').textContent = '✘ ' + m; };
    if (p === 'slow' || p === 'quick') return S.cur !== 'magma' ? no('只有岩漿可以冷卻成火成岩，先把岩石熔化。') : go(p === 'slow' ? 'granite' : 'basalt', p === 'slow' ? '在地底慢慢冷卻……變成花岡岩！' : '噴出地表快速冷卻……變成玄武岩！');
    if (p === 'weather') return !rock ? no(S.cur === 'magma' ? '岩漿要先冷卻變成岩石，才會被風化。' : '它已經是碎屑了，試試「壓密膠結」。') : go('sand', '岩石風化、侵蝕成碎屑，被河水帶到海邊。下面可以換成別種沉積物。');
    if (p === 'press') return !r.press ? no('壓密膠結的材料是沉積物。先把岩石風化成碎屑。') : go(r.press, `${r.n}壓密、膠結……變成${ROCKS[r.press].n}！`);
    if (p === 'heat') return !rock ? no('先做出岩石，再放進高溫高壓的地底。') : !r.meta ? no('它已經是變質岩了。想回到岩漿，就選「熔化」。') : go(r.meta, `${r.n}受到高溫、高壓，沒有熔化就改變了結構……變成${ROCKS[r.meta].n}！`);
    if (p === 'melt') { if (S.cur === 'magma') return no('它已經是岩漿了。'); if (!rock) return no('先把沉積物做成岩石，再熔化看看。'); if (r.g === '變質岩') S.loop = true; return go('magma', `${r.n}熔化，又變回岩漿了！`); }
  }
  function update() {
    const r = ROCKS[S.cur]; $('#ro-info').innerHTML = `手上的材料：<b>${r.n}</b>（${r.g}）。${r.say}`;
    host.querySelectorAll('[data-s]').forEach(b => { b.disabled = r.g !== '沉積物'; setOn(b, b.dataset.s === S.cur); });
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) act(b.dataset.p); else if (b.dataset.s) go(b.dataset.s, `換成${ROCKS[b.dataset.s].n}，試試「壓密膠結」。`); else return; update(); });
  update();
  return () => L.stop();
}

/* ========== 5-3 礦物鑑定所 ========== */
const MINS = [
  { id: 'cal', n: '方解石', acid: 1, glass: 0, nail: 0, peel: 0, col: '#f7ead8', edge: '#c9a676' },
  { id: 'mic', n: '雲母', acid: 0, glass: 0, nail: 0, peel: 1, col: '#4a4038', edge: '#241d18' },
  { id: 'qua', n: '石英', acid: 0, glass: 1, nail: 0, peel: 0, col: '#eaf4fb', edge: '#8fb4c9' },
  { id: 'tal', n: '滑石', acid: 0, glass: 0, nail: 1, peel: 0, col: '#dfe9dc', edge: '#96ad94' }
];
const TESTS = {
  acid: ['🧪 滴稀鹽酸', '冒出氣泡！氣體是二氧化碳，表示含有碳酸鈣。', '沒有反應。'],
  glass: ['🪟 刻劃玻璃', '玻璃上留下刻痕！它比玻璃（約 5.5）硬。', '玻璃沒有刻痕，它比玻璃軟。'],
  nail: ['💅 用指甲刻它', '被指甲刻傷了！它比指甲（約 2.5）軟，摸起來滑滑的。', '指甲很難刻傷它。'],
  peel: ['📄 剝剝看', '剝下一片透明的薄片！', '剝不開，不會變成薄片。']
};
const MI_MISSIONS = [
  { t: '找出滴稀鹽酸會冒泡的標本', ok: s => s.hit.acid, say: '方解石的成分是碳酸鈣，和鹽酸反應產生二氧化碳。' },
  { t: '找出能刻傷玻璃的標本', ok: s => s.hit.glass, say: '石英的硬度是 7，比玻璃的 5.5 大。' },
  { t: '找出可以剝成薄片的標本', ok: s => s.hit.peel, say: '雲母有很好的解理，可以剝成薄片。' },
  { t: '四塊標本都貼上正確的名字', ok: s => Object.keys(s.named).length === 4, say: '你利用硬度、鹽酸反應和外形，完成了礦物鑑定！' }
];
function mineralDemo(host, done) {
  host.innerHTML = `
    <p>桌上有四塊沒有名字的礦物。選一塊，做測試，再貼上名字。</p>${missionHtml(MI_MISSIONS)}
    <div class="demo-stage"><canvas id="mi-cv" aria-label="四塊礦物標本與測試結果"></canvas></div>
    <p class="demo-out" id="mi-info"></p><p class="demo-out" aria-live="polite" id="mi-out"></p>
    <div class="scen" role="group" aria-label="選標本"><b style="align-self:center">標本</b>${['甲', '乙', '丙', '丁'].map((t, k) => `<button class="chip" data-m-i="${k}">${t}</button>`).join('')}</div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="測試"><b style="align-self:center">測試</b>${Object.entries(TESTS).map(([k, v]) => `<button class="chip" data-t="${k}">${v[0]}</button>`).join('')}</div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="貼上名字"><b style="align-self:center">它是</b>${['石英', '方解石', '滑石', '雲母'].map(n => `<button class="chip" data-n="${n}">${n}</button>`).join('')}</div>
    <p class="small">真正做實驗時要戴護目鏡和手套，鹽酸不可以碰到皮膚。</p>`;
  const W = 380, H = 250, x = pen(host.querySelector('#mi-cv'), W, H), $ = s => host.querySelector(s);
  const S = { i: 0, hit: {}, named: {}, log: [{}, {}, {}, {}], test: null, t0: 0 };
  const kit = missionKit(host, MI_MISSIONS, '#mi-out', done);
  let now = 0;
  function gem(m, cx, cy, s) {
    x.save(); x.translate(cx, cy); x.scale(s, s); x.lineWidth = 2; x.strokeStyle = m.edge; x.fillStyle = m.col;
    const poly = p => { x.beginPath(); p.forEach((q, k) => k ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.fill(); x.stroke(); };
    if (m.id === 'cal') { poly([[-26, 14], [-12, -16], [28, -16], [14, 14]]); poly([[-26, 14], [14, 14], [14, 24], [-26, 24]]); poly([[14, 14], [28, -16], [28, -6], [14, 24]]); }
    else if (m.id === 'qua') { poly([[-12, 24], [-12, -10], [0, -28], [12, -10], [12, 24]]); poly([[12, 24], [12, 0], [20, -10], [27, 0], [27, 24]]); poly([[-26, 24], [-26, 6], [-19, -4], [-12, 6], [-12, 24]]); x.beginPath(); x.moveTo(0, -28); x.lineTo(0, 24); x.stroke(); }
    else if (m.id === 'mic') { for (let k = 0; k < 5; k++) { x.fillStyle = k % 2 ? '#6a5c50' : '#4a4038'; poly([[-26 + k, 20 - k * 7], [-14 + k, 10 - k * 7], [26 + k, 10 - k * 7], [16 + k, 20 - k * 7]]); } }
    else { poly([[-26, 20], [-28, 2], [-14, -14], [8, -18], [26, -6], [28, 14], [12, 24]]); x.beginPath(); x.moveTo(-14, -14); x.lineTo(-4, 6); x.lineTo(28, 14); x.moveTo(-4, 6); x.lineTo(-26, 20); x.stroke(); }
    x.restore();
  }
  function draw(t) {
    now = t; clear(x, W, H);
    rrect(x, 8, 10, 172, 230, 12, '#efe0c8', '#b98a55', 2);
    MINS.forEach((m, k) => { const cx = 52 + (k % 2) * 84, cy = 60 + (k >> 1) * 112; rrect(x, cx - 39, cy - 42, 78, 104, 10, k === S.i ? '#fff' : 'rgba(255,255,255,.55)', k === S.i ? GOLD : '#d9c3a0', k === S.i ? 4 : 1.5); gem(m, cx, cy, 1); text(x, S.named[k] ? `${'甲乙丙丁'[k]} ${m.n}` : `${'甲乙丙丁'[k]} ？`, cx, cy + 48, 13, S.named[k] ? '#1d7a36' : INK, 'center', true); });
    // 右邊：測試畫面
    const m = MINS[S.i]; rrect(x, 190, 10, 182, 134, 12, '#fff', '#d9c3a0', 2);
    const el = prefersReduced() ? 2 : t - S.t0, yes = S.test && m[S.test];
    if (S.test === 'glass') { rrect(x, 206, 96, 150, 26, 3, '#cfeaf2', '#7fb6c6', 2); if (yes) { x.strokeStyle = '#3f6f80'; x.lineWidth = 2; x.beginPath(); x.moveTo(222, 109); x.lineTo(222 + Math.min(1, el) * 116, 107); x.stroke(); } gem(m, 226 + Math.min(1, el) * 110, 66, 1.0); }
    else { gem(m, 281, 78, 1.5); }
    if (S.test === 'acid') { if (el < 0.7) { x.fillStyle = '#5fb8d8'; x.beginPath(); x.arc(281, 20 + el * 46, 5, 0, TAU); x.fill(); } else if (yes) for (let k = 0; k < 16; k++) { const u = (el * 0.9 + hash(k)) % 1; x.strokeStyle = '#3f9ab8'; x.lineWidth = 1.6; x.beginPath(); x.arc(256 + hash(k + 20) * 52, 74 - u * 46, 2 + hash(k + 5) * 4, 0, TAU); x.stroke(); } }
    if (S.test === 'nail' && yes) { x.strokeStyle = '#5b7a58'; x.lineWidth = 3; x.beginPath(); x.moveTo(256, 92); x.lineTo(256 + Math.min(1, el) * 44, 82); x.stroke(); }
    if (S.test === 'peel' && yes) { const u = Math.min(1, el); x.globalAlpha = 0.6; spill(x, [[244 + u * 10, 58 - u * 24], [264 + u * 10, 44 - u * 24], [326 + u * 10, 44 - u * 24], [310 + u * 10, 58 - u * 24]], '#a08c78'); x.globalAlpha = 1; }
    text(x, S.test ? TESTS[S.test][0].replace(/^\S+ /, '') : '選一種測試', 281, 132, 13, DIM, 'center', true);
    // 紀錄表
    text(x, `標本 ${'甲乙丙丁'[S.i]} 的紀錄`, 194, 160, 13, INK, 'left', true);
    [['acid', '滴鹽酸冒泡'], ['glass', '能刻傷玻璃'], ['nail', '被指甲刻傷'], ['peel', '剝成薄片']].forEach(([k, s], j) => { const v = S.log[S.i][k], py = 180 + j * 18; text(x, s, 194, py, 13, INK, 'left'); text(x, v === undefined ? '還沒測' : v ? '○ 會' : '✕ 不會', 366, py, 13, v === undefined ? '#8a7f72' : v ? '#1d7a36' : RED, 'right', true); });
  }
  function update() {
    const m = MINS[S.i], t = S.test;
    $('#mi-info').innerHTML = `標本<b>${'甲乙丙丁'[S.i]}</b>${S.named[S.i] ? `是<b>${m.n}</b>` : ''}：${t ? TESTS[t][m[t] ? 1 : 2] : '選一種測試試試看。'}`;
    host.querySelectorAll('[data-m-i]').forEach(b => setOn(b, +b.dataset.mI === S.i)); host.querySelectorAll('[data-t]').forEach(b => setOn(b, b.dataset.t === t));
    host.querySelectorAll('[data-n]').forEach(b => setOn(b, !!S.named[S.i] && m.n === b.dataset.n));
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const out = $('#mi-out');
    if (b.dataset.mI) { S.i = +b.dataset.mI; S.test = null; }
    else if (b.dataset.t) { S.test = b.dataset.t; S.t0 = prefersReduced() ? -9 : now; const v = MINS[S.i][S.test]; S.log[S.i][S.test] = v; if (v) S.hit[S.test] = true; }
    else if (b.dataset.n) {
      const n = Object.keys(S.log[S.i]).length;
      if (S.named[S.i]) out.textContent = '這塊已經鑑定完成了，換下一塊。';
      else if (!n) out.textContent = '先做一次測試，有證據再貼名字。';
      else if (b.dataset.n === MINS[S.i].n) { S.named[S.i] = true; out.textContent = `✔ 標本${'甲乙丙丁'[S.i]}是${MINS[S.i].n}！`; }
      else out.textContent = '✘ 和測試結果不合。看看紀錄表，或多做幾種測試。';
    } else return;
    update();
  });
  update();
  return () => L.stop();
}

export const DEMOS = {
  water: { title: '找水工程師', fn: waterDemo },
  river: { title: '河流搬運站', fn: riverDemo },
  rock: { title: '岩石循環爐', fn: rockDemo },
  mineral: { title: '礦物鑑定所', fn: mineralDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
