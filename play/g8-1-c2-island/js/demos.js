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
const flame = (x, px, py, s, t) => { const w = prefersReduced() ? 0 : Math.sin(t * 9 + px) * s * 0.12; [['#f28c28', 1], ['#ffd84a', 0.58]].forEach(([c, k]) => { x.fillStyle = c; x.beginPath(); x.moveTo(px - s * 0.42 * k, py); x.quadraticCurveTo(px - s * 0.5 * k, py - s * 0.6 * k, px + w, py - s * 1.35 * k); x.quadraticCurveTo(px + s * 0.5 * k, py - s * 0.6 * k, px + s * 0.42 * k, py); x.closePath(); x.fill(); }); };

/* ========== 2-1 三態粒子罐：溫度、熔點、沸點、昇華、物理與化學變化 ========== */
const SUB = { water: ['水', 0, 100, '#3f8fd6'], alc: ['酒精', -117, 78, '#b06fd0'], dry: ['乾冰', -78, -78, '#6b8594'] };      // 熔點、沸點（乾冰在常壓下直接昇華）
const ST = { s: '固態', l: '液態', g: '氣態' };
const CHG = [['鐵釘生鏽', 'c', '鐵變成鐵鏽，是新物質'], ['冰塊熔化', 'p', '冰和水是同一種物質'], ['方糖溶於水', 'p', '水變甜了，糖還在'], ['木頭燃燒', 'c', '變成灰、二氧化碳和水蒸氣'], ['銅線拉長', 'p', '只有形狀改變'], ['生蛋煎熟', 'c', '蛋白質變了，回不去生的']];
const ST_MISSIONS = [
  { t: '選「水」，調整溫度，看到固態、液態、氣態三種樣子', ok: s => s.seen.water.size === 3, say: '粒子沒有變大也沒有變多，改變的是距離和活動的方式。' },
  { t: '選「酒精」，把溫度調到 0℃，看看它是什麼狀態', ok: s => s.alc0, say: '0℃ 在酒精的熔點 －117℃ 和沸點 78℃ 之間，所以是液態。' },
  { t: '選「乾冰」，從固態慢慢加熱，觀察它怎麼變成氣態', ok: s => s.sub, say: '乾冰沒有經過液態，直接從固態變成氣態，這叫昇華。' },
  { t: '把六個變化分成物理變化和化學變化，全部答對', ok: s => s.sort >= CHG.length, say: '產生新物質的是化學變化，沒有產生新物質的是物理變化。' },
  { t: '回答：煮開水時看到的白煙是什麼？', ok: s => s.ans, say: '白煙是液態的小水滴。水蒸氣是看不見的。' }
];
function statesDemo(host, done) {
  host.innerHTML = `
    <p>罐子裡裝著同一種粒子。拉動溫度，看粒子怎麼排列、怎麼移動。</p>${missionHtml(ST_MISSIONS)}
    <div class="demo-stage"><canvas id="st-cv" aria-label="玻璃罐裡的粒子和溫度線"></canvas></div>
    <p class="demo-out" id="st-info"></p><p class="demo-out" aria-live="polite" id="st-out"></p>
    <div class="scen" role="group" aria-label="選一種物質">${Object.entries(SUB).map(([k, o]) => `<button class="chip" data-s="${k}">${o[0]}</button>`).join('')}</div>
    <div class="sliders"><label>溫度 <b id="st-tl"></b><input type="range" id="st-t" min="-130" max="130" step="5" value="-20" aria-label="溫度"></label></div>
    <p style="margin:12px 0 4px"><b>這是哪一種變化？</b> <span id="st-card"></span></p>
    <div class="scen" role="group" aria-label="選變化的種類"><button class="chip" data-c="p">物理變化</button><button class="chip" data-c="c">化學變化</button></div>
    <p style="margin:12px 0 4px"><b>煮開水時看到的白煙是什麼？</b></p>
    <div class="scen" role="group" aria-label="選答案"><button class="chip" data-a="gas">水蒸氣</button><button class="chip" data-a="drop">小水滴</button><button class="chip" data-a="co2">二氧化碳</button></div>`;
  const W = 380, H = 290, x = pen(host.querySelector('#st-cv'), W, H), $ = s => host.querySelector(s), N = 36;
  const S = { s: 'water', t: -20, seen: { water: new Set(), alc: new Set(), dry: new Set() }, alc0: false, sub: false, sort: 0, ans: false }, kit = missionKit(host, ST_MISSIONS, '#st-out', done);
  const state = () => { const [, m, b] = SUB[S.s]; return S.t < m ? 's' : S.t < b ? 'l' : 'g'; };
  const P = Array.from({ length: N }, (_, k) => ({ x: 0, y: 0, ph: hash(k) * TAU, ph2: hash(k + 60) * TAU }));
  const BX = 28, BY = 28, BW = 200, BH = 190; let first = true;
  function goal(k, st, t) {
    const jig = prefersReduced() ? 0 : 1;
    if (st === 's') { const c = k % 6, r = Math.floor(k / 6); return [BX + 48 + c * 21 + Math.sin(t * 14 + P[k].ph) * 1.2 * jig, BY + BH - 14 - r * 21 + Math.cos(t * 13 + P[k].ph2) * 1.2 * jig]; }
    if (st === 'l') { const c = k % 9, r = Math.floor(k / 9); return [BX + 15 + c * 21.3 + Math.sin(t * 1.5 + P[k].ph) * 9 * (jig || 0.6), BY + BH - 13 - r * 21 + Math.cos(t * 1.9 + P[k].ph2) * 6 * (jig || 0.6)]; }
    const tri = (u, w) => { const v = ((u % 2) + 2) % 2; return (v < 1 ? v : 2 - v) * w; }, sp = 0.35 + hash(k + 5) * 0.5; return [BX + 11 + tri(hash(k + 11) * 2 + t * sp * jig, BW - 22), BY + 11 + tri(hash(k + 31) * 2 + t * sp * 0.83 * jig, BH - 22)];
  }
  function draw(t) {
    const st = state(), [, m, b, col] = SUB[S.s]; clear(x, W, H); x.fillStyle = '#f6e6d3'; x.fillRect(0, BY + BH + 6, W, 10);
    if (st === 'l') { x.fillStyle = col; x.globalAlpha = 0.16; x.fillRect(BX, BY + BH - 92, BW, 92); x.globalAlpha = 1; }
    P.forEach((p, k) => { const [gx, gy] = goal(k, st, t), e = first || prefersReduced() ? 1 : st === 'g' ? 0.09 : 0.14; p.x += (gx - p.x) * e; p.y += (gy - p.y) * e; disc(x, p.x, p.y, 9, col); disc(x, p.x - 3, p.y - 3, 2.6, 'rgba(255,255,255,.65)'); }); first = false;
    rrect(x, BX, BY, BW, BH, 10, null, '#6d8296', 3); rrect(x, BX + 18, BY - 23, BW - 36, 24, 5, '#b0305c');
    // 右邊：溫度線
    const X = 296, Y = v => 208 - (v + 130) / 260 * 176; x.lineCap = 'butt'; const seg = (a, z, c) => { x.strokeStyle = c; x.lineWidth = 12; x.beginPath(); x.moveTo(X, Y(a)); x.lineTo(X, Y(z)); x.stroke(); };
    seg(-130, m, '#8fb8de'); if (b > m) seg(m, b, '#7fd0b0'); seg(b, 130, '#f5b58a');
    const mid = (a, z, n) => { if (z - a > 24) text(x, n, X - 14, Y((a + z) / 2), 12, INK, 'right', true); }; mid(-130, m, '固態'); mid(m, b, '液態'); mid(b, 130, '氣態');
    const mark = (v, n, dy) => { x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(X - 9, Y(v)); x.lineTo(X + 9, Y(v)); x.stroke(); text(x, n, X + 13, Y(v) + dy, 11.5, INK, 'left'); };
    if (m === b) mark(m, '昇華 －78', 0); else { mark(m, `熔點 ${f1(m)}`, 0); mark(b, `沸點 ${b}`, 0); }
    disc(x, X, Y(S.t), 8, RED); disc(x, X, Y(S.t), 3, '#fff'); text(x, '℃', X, 16, 13, DIM, 'center', true);
    [['形狀', st === 's' ? '固定' : '不固定'], ['體積', st === 'g' ? '不固定' : '固定'], ['粒子距離', { s: '小', l: '中', g: '大' }[st]]].forEach(([a, v], k) => { const cx = 66 + k * 124; rrect(x, cx - 56, 246, 112, 32, 8, '#fff', '#d9c6b0', 1.5); text(x, `${a}：${v}`, cx, 262, 13.5, INK, 'center', true); });
    text(x, ST[st], 128, BY - 10, 15, '#fff', 'center', true);
  }
  let wasSolid = false;
  function update() {
    const st = state(), [n] = SUB[S.s]; S.seen[S.s].add(st); if (S.s === 'dry') { if (st === 's') wasSolid = true; else if (wasSolid) S.sub = true; } if (S.s === 'alc' && S.t === 0) S.alc0 = true;
    $('#st-tl').textContent = `${f1(S.t)}℃`; $('#st-info').innerHTML = `${f1(S.t)}℃ 的${S.s === 'dry' && st === 'g' ? '二氧化碳' : n}是 <b>${ST[st]}</b>。` + { s: '粒子排得很整齊，只在原地抖動。', l: '粒子靠在一起，但可以互相滑動。', g: '粒子離得很遠，到處亂飛，占滿整個罐子。' }[st];
    host.querySelectorAll('[data-s]').forEach(b => setOn(b, b.dataset.s === S.s)); $('#st-card').textContent = S.sort < CHG.length ? `（${S.sort + 1}／${CHG.length}）${CHG[S.sort][0]}` : '六個都分對了！'; host.querySelectorAll('[data-c]').forEach(b => { b.disabled = S.sort >= CHG.length; });
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#st-t').addEventListener('input', e => { S.t = +e.target.value; update(); });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s) { S.s = b.dataset.s; if (S.s === 'dry') { S.t = -110; $('#st-t').value = -110; } }
    else if (b.dataset.c) { const [n, a, why] = CHG[S.sort] || []; if (!n) return; if (a === b.dataset.c) { S.sort++; $('#st-out').textContent = `✔ ${n}：${why}，是${a === 'c' ? '化學' : '物理'}變化。`; } else { $('#st-out').textContent = `✘ 再想想「${n}」：前後是不是同一種物質？`; return; } }
    else return;
    update();
  });
  ask(host, '#st-out', 'a', 'drop', () => { S.ans = true; }, '再想想：水蒸氣和二氧化碳都是無色的氣體，看得見嗎？', update);
  update();
  return () => L.stop();
}

/* ========== 2-1 製造氣體：薊頭漏斗、排水集氣法、線香與石灰水 ========== */
const GAS = { o2: ['氧氣', '雙氧水', '二氧化錳'], co2: ['二氧化碳', '稀鹽酸', '大理石'] };
const GA_MISSIONS = [
  { t: '做氧氣：把薊頭漏斗的末端放對位置，讓氣體不會跑掉', ok: s => s.seal, say: '末端泡在液面下，氣體就不會從漏斗跑掉。' },
  { t: '等混著空氣的氣體冒完，再放上集氣瓶，收集一瓶純的氧氣', ok: s => s.pure.o2, say: '前 30 秒冒出來的混著空氣，先不要收集。' },
  { t: '用點燃的線香檢驗氧氣', ok: s => s.t.o2i, say: '線香燒得更旺，表示氧氣有助燃性。' },
  { t: '改做二氧化碳，收集一瓶，倒入澄清石灰水檢驗', ok: s => s.t.co2l, say: '石灰水變混濁，產生白色的碳酸鈣。這是檢驗二氧化碳最可靠的方法。' },
  { t: '回答：為什麼氧氣可以用排水集氣法收集？', ok: s => s.ans, say: '因為氧氣難溶於水，不會跑到水裡不見。' }
];
function gasDemo(host, done) {
  host.innerHTML = `
    <p>選藥品、放好漏斗、開始反應。按「等 10 秒」讓時間前進，再決定什麼時候放上集氣瓶。</p>${missionHtml(GA_MISSIONS)}
    <div class="demo-stage"><canvas id="ga-cv" aria-label="製造氣體的裝置、水槽和集氣瓶"></canvas></div>
    <p class="demo-out" id="ga-info"></p><p class="demo-out" aria-live="polite" id="ga-out"></p>
    <div class="scen" role="group" aria-label="選藥品"><b style="align-self:center">藥品</b><button class="chip" data-g="o2">雙氧水＋二氧化錳</button><button class="chip" data-g="co2">稀鹽酸＋大理石</button></div>
    <div class="scen" role="group" aria-label="漏斗末端的位置" style="margin-top:6px"><b style="align-self:center">漏斗末端</b><button class="chip" data-d="0">在液面上</button><button class="chip" data-d="1">在液面下</button></div>
    <div class="row-btns"><button class="btn primary" id="ga-go">▶ 開始反應</button><button class="btn" id="ga-wait">⏱ 等 10 秒</button><button class="btn" id="ga-put">🫙 放上集氣瓶</button><button class="btn" id="ga-re">重新來</button></div>
    <div class="row-btns"><button class="btn" id="ga-inc">🔥 用線香檢驗</button><button class="btn" id="ga-lime">💧 加入澄清石灰水</button></div>
    <p style="margin:12px 0 4px"><b>為什麼氧氣可以用排水集氣法收集？</b></p>
    <div class="scen" role="group" aria-label="選原因"><button class="chip" data-a="heavy">密度比空氣大</button><button class="chip" data-a="burn">有助燃性</button><button class="chip" data-a="sol">難溶於水</button></div>`;
  const W = 380, H = 280, x = pen(host.querySelector('#ga-cv'), W, H), $ = s => host.querySelector(s);
  const S = { g: 'o2', deep: 0, on: false, sec: 0, put: false, vol: 0, air: 0, test: '', seal: false, pure: {}, t: {}, ans: false }, kit = missionKit(host, GA_MISSIONS, '#ga-out', done); let show = 0;
  const reset = () => { S.on = false; S.sec = 0; S.put = false; S.vol = 0; S.air = 0; S.test = ''; show = 0; };
  const full = () => S.vol >= 3, say = s => { $('#ga-out').textContent = s; };
  function draw(t) {
    if (prefersReduced()) t = 1; show = prefersReduced() ? S.vol : show + (S.vol - show) * 0.06; const run = S.on && S.deep; clear(x, W, H); x.fillStyle = '#f6e6d3'; x.fillRect(0, 250, W, 30);
    // 錐形瓶
    const fl = [[74, 108], [74, 142], [30, 236], [38, 246], [138, 246], [146, 236], [102, 142], [102, 108]]; x.fillStyle = 'rgba(220,240,250,.5)'; x.beginPath(); fl.forEach((p, k) => k ? x.lineTo(...p) : x.moveTo(...p)); x.fill();
    if (S.on) spill(x, [[45, 204], [131, 204], [146, 236], [138, 246], [38, 246], [30, 236]], S.g === 'o2' ? 'rgba(120,190,230,.6)' : 'rgba(170,215,200,.6)');
    if (S.g === 'o2') for (let k = 0; k < 26; k++) disc(x, 46 + hash(k) * 84, 238 + hash(k + 40) * 6, 2.4, '#2b2b2b'); else [[56, 238, 9], [78, 236, 11], [102, 239, 9], [122, 238, 8]].forEach(([a, b, r]) => { spill(x, [[a - r, b + r * 0.8], [a - r * 0.7, b - r * 0.7], [a + r * 0.4, b - r * 0.9], [a + r, b + r * 0.2], [a + r * 0.7, b + r * 0.8]], '#c9cdd2'); });
    x.strokeStyle = '#6d8296'; x.lineWidth = 3; x.beginPath(); fl.forEach((p, k) => k ? x.lineTo(...p) : x.moveTo(...p)); x.stroke();
    if (S.on) for (let k = 0; k < 16; k++) { const u = prefersReduced() ? hash(k) : (t * (0.7 + hash(k) * 0.5) + hash(k + 9)) % 1; x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 1.5; x.beginPath(); x.arc(52 + hash(k + 3) * 72, 236 - u * 30, 2 + hash(k) * 2.4, 0, TAU); x.stroke(); }
    // 薊頭漏斗
    const fx = 80, end = S.deep ? 226 : 170; x.strokeStyle = '#4b6a86'; x.lineWidth = 5; x.lineCap = 'butt'; x.beginPath(); x.moveTo(fx, 62); x.lineTo(fx, end); x.stroke(); x.strokeStyle = '#dff0fa'; x.lineWidth = 2; x.beginPath(); x.moveTo(fx, 62); x.lineTo(fx, end); x.stroke(); spill(x, [[fx - 15, 36], [fx + 15, 36], [fx + 10, 54], [fx + 3, 64], [fx - 3, 64], [fx - 10, 54]], '#a9cfe6'); text(x, '薊頭漏斗', fx - 18, 24, 12, INK, 'center', true);
    if (S.on && !S.deep) for (let k = 0; k < 6; k++) { const u = prefersReduced() ? k / 6 : (t * 0.6 + k / 6) % 1; x.globalAlpha = 1 - u; disc(x, fx + Math.sin(k * 2 + u * 5) * 10, 36 - u * 26, 3 + u * 4, '#e58a5a'); x.globalAlpha = 1; }
    rrect(x, 70, 102, 36, 15, 3, '#8a5a34');
    // 水槽、橡皮管、集氣瓶
    x.fillStyle = 'rgba(58,150,214,.4)'; x.fillRect(206, 172, 164, 76); x.strokeStyle = '#6d8296'; x.lineWidth = 3; x.beginPath(); x.moveTo(205, 150); x.lineTo(205, 249); x.lineTo(371, 249); x.lineTo(371, 150); x.stroke();
    x.strokeStyle = '#c46a3f'; x.lineWidth = 6; x.lineJoin = 'round'; x.beginPath(); x.moveTo(96, 112); x.lineTo(96, 88); x.quadraticCurveTo(96, 80, 104, 80); x.lineTo(176, 80); x.quadraticCurveTo(188, 80, 190, 92); x.lineTo(192, 126); x.quadraticCurveTo(196, 236, 236, 238); x.lineTo(278, 238); x.quadraticCurveTo(288, 238, 288, 228); x.stroke();
    if (S.put && !S.test) { const bh = 116, by = 92, gh = Math.min(1, show / 3) * (bh - 6); x.fillStyle = 'rgba(58,150,214,.4)'; x.fillRect(260, by + 4 + gh, 56, bh - gh); x.strokeStyle = '#4b6a86'; x.lineWidth = 3; x.beginPath(); x.moveTo(266, 220); x.lineTo(266, 206); x.lineTo(258, 198); x.lineTo(258, by + 8); x.quadraticCurveTo(258, by, 266, by); x.lineTo(310, by); x.quadraticCurveTo(318, by, 318, by + 8); x.lineTo(318, 198); x.lineTo(310, 206); x.lineTo(310, 220); x.stroke(); text(x, full() ? '收滿了' : `${S.vol}／3`, 288, by - 13, 13, full() ? OK : INK, 'center', true); if (gh > 34) { text(x, S.air ? '混著空氣' : GAS[S.g][0], 288, by + 22, 12, INK, 'center', true); } }
    if (run && !S.test) for (let k = 0; k < 7; k++) { const u = prefersReduced() ? k / 7 : (t * 0.8 + k / 7) % 1, top = S.put ? Math.max(172, 0) : 172; x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 1.6; x.beginPath(); x.arc(288 + Math.sin(k * 2.2 + u * 6) * 5, lerp(224, top + 4, u), 3 + hash(k) * 2, 0, TAU); x.stroke(); }
    // 檢驗
    if (S.test) { const bx = 258, by = 104, c = S.test === 'lime'; x.fillStyle = '#fff'; x.fillRect(214, 84, 150, 162); rrect(x, 212, 82, 154, 164, 8, null, '#d9c6b0', 1.5); rrect(x, bx, by + 14, 60, 92, 8, 'rgba(220,240,250,.5)', '#4b6a86', 3); const milky = c && S.g === 'co2'; if (c) { rrect(x, bx + 3, by + 66, 54, 37, 5, milky ? '#eef0ee' : 'rgba(120,190,230,.5)'); if (milky) for (let k = 0; k < 14; k++) disc(x, bx + 8 + hash(k) * 44, by + 70 + hash(k + 7) * 28, 2, '#c4cac6'); }
      else { path(x, [[330, 92], [288, 150]], '#8a5a34', 4); const s = S.g === 'o2' ? (S.air ? 9 : 24) : 0; if (s) flame(x, 287, 154, s, t); else { disc(x, 288, 150, 3, '#444'); [0, 1, 2].forEach(k => { x.globalAlpha = 0.4; disc(x, 286 + Math.sin(k * 2) * 6, 138 - k * 11, 4 + k * 2, '#9aa3aa'); x.globalAlpha = 1; }); } }
      text(x, c ? (milky ? '變混濁' : '沒有變化') : S.g === 'o2' ? (S.air ? '只亮一點點' : '燒得更旺！') : '熄滅了', 289, 229, 14, INK, 'center', true); }
    rrect(x, 292, 8, 80, 28, 6, '#2b3640'); text(x, `${S.sec} 秒`, 332, 22, 15, '#d9f2c4', 'center', true);
  }
  function update() {
    if (S.on && S.deep && S.g === 'o2') S.seal = true; if (full() && !S.air) S.pure[S.g] = true;
    const [n, liq, sol] = GAS[S.g]; let m;
    if (!S.on) m = `從漏斗加入<b>${liq}</b>，瓶底放<b>${sol}</b>，可以做出${n}。先檢查漏斗末端的位置。`;
    else if (!S.deep) m = '⚠️ 漏斗末端在液面上，氣體都<b>從漏斗跑掉了</b>。把末端放到液面下。';
    else if (S.test) m = '想做另一種氣體，就換藥品；想再做一次，就按「重新來」。';
    else if (full()) m = S.air ? '這瓶<b>混著空氣</b>，不夠純。按「重新來」，等 30 秒以後再收集。' : `收集到一瓶${n}，可以開始檢驗了。`;
    else if (S.put) m = `正在收集，水被${n}往下排出去。每等 10 秒多一格。`;
    else m = S.sec < 30 ? '現在冒出來的是瓶子和管子裡原本的<b>空氣</b>，再等一下。' : `空氣差不多冒完了，現在冒出來的是<b>${n}</b>。`;
    $('#ga-info').innerHTML = m; host.querySelectorAll('[data-g]').forEach(b => setOn(b, b.dataset.g === S.g)); host.querySelectorAll('[data-d]').forEach(b => setOn(b, +b.dataset.d === S.deep));
    $('#ga-go').disabled = S.on; $('#ga-wait').disabled = !S.on || !!S.test; $('#ga-put').disabled = S.put || !!S.test; kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.g) { S.g = b.dataset.g; reset(); }
    else if (b.dataset.d) S.deep = +b.dataset.d;
    else if (b.id === 'ga-go') S.on = true;
    else if (b.id === 'ga-wait') { if (S.deep) { if (S.put && !full()) { S.vol++; if (S.sec < 30) S.air++; } S.sec += 10; } else { say('✘ 氣體都從漏斗跑掉了，等再久也收不到。'); return; } }
    else if (b.id === 'ga-put') { if (!S.on) { say('✘ 還沒開始反應，先按「開始反應」。'); return; } S.put = true; }
    else if (b.id === 'ga-re') reset();
    else if (b.id === 'ga-inc' || b.id === 'ga-lime') { if (!full()) { say('✘ 還沒收集滿一瓶氣體。'); return; } S.test = b.id === 'ga-inc' ? 'inc' : 'lime'; if (S.air) { say('✘ 這瓶混著空氣，結果不明顯。重新收集一瓶純的再試。'); update(); return; } S.t[S.g + (S.test === 'inc' ? 'i' : 'l')] = true; if (S.g === 'co2' && S.test === 'inc') say('線香熄滅，只能知道這種氣體不助燃，氮氣也會這樣。要確定是二氧化碳，請用澄清石灰水。'); if (S.g === 'o2' && S.test === 'lime') say('石灰水沒有變化，所以不是二氧化碳。要檢驗氧氣，請用點燃的線香。'); }
    else return;
    update();
  });
  ask(host, '#ga-out', 'a', 'sol', () => { S.ans = true; }, '再想想：氣體從水裡冒上來時，如果會溶在水裡，會發生什麼事？', update);
  update();
  return () => L.stop();
}

/* ========== 2-2 調配溶液：重量百分濃度、溶解度曲線、飽和與析出 ========== */
const SOL = [13.3, 22, 31.6, 45.6, 63.9, 85.2, 110];      // 硝酸鉀，0～60℃，g／100 g 水（八上講義的表）
const SO_MISSIONS = [
  { t: '用 100 g 的水，調出重量百分濃度 20% 的溶液', ok: s => s.p20, say: '25÷(100＋25)＝20%。分母是整杯溶液，所以要加 25 g，不是 20 g。' },
  { t: '在 20℃、100 g 水中一直加硝酸鉀，加到杯底出現沉澱', ok: s => s.sat20, say: '20℃ 時 100 g 水最多溶 31.6 g，多出來的沉在杯底，溶液已經飽和。' },
  { t: '不改變藥品和水，讓沉澱全部溶解', ok: s => s.warm, say: '溫度升高，硝酸鉀的溶解度變大，就全部溶掉了。' },
  { t: '再把溶液降溫，讓晶體析出來', ok: s => s.cool, say: '溫度降低，溶解度變小，溶不下的硝酸鉀結晶出來。這就是降溫結晶。' },
  { t: '回答：把 20% 的溶液倒掉半杯，剩下的濃度是多少？', ok: s => s.ans, say: '溶質和溶液都變成一半，比例沒變，還是 20%。' }
];
function solutionDemo(host, done) {
  host.innerHTML = `
    <p>調整硝酸鉀、水和溫度。左邊看杯子，右邊看溶解度曲線，紅點就是你的溶液。</p>${missionHtml(SO_MISSIONS)}
    <div class="demo-stage"><canvas id="so-cv" aria-label="燒杯和硝酸鉀的溶解度曲線"></canvas></div>
    <p class="demo-out" id="so-info"></p><p class="demo-out" aria-live="polite" id="so-out"></p>
    <div class="sliders"><label>硝酸鉀 <b id="so-ml"></b><input type="range" id="so-m" min="0" max="110" step="5" value="10" aria-label="硝酸鉀的質量"></label>
    <label>溫度 <b id="so-tl"></b><input type="range" id="so-t" min="0" max="60" step="10" value="20" aria-label="溫度"></label></div>
    <div class="scen" role="group" aria-label="水的質量"><b style="align-self:center">水</b>${[50, 100, 200].map(v => `<button class="chip" data-w="${v}">${v} g</button>`).join('')}</div>
    <p style="margin:12px 0 4px"><b>把 20% 的溶液倒掉半杯，剩下的濃度是多少？</b></p>
    <div class="scen" role="group" aria-label="選濃度">${['10', '20', '40'].map(v => `<button class="chip" data-a="${v}">${v}%</button>`).join('')}</div>`;
  const W = 380, H = 270, x = pen(host.querySelector('#so-cv'), W, H), $ = s => host.querySelector(s);
  const S = { m: 10, w: 100, t: 20, p20: false, sat20: false, warm: false, cool: false, ans: false }, kit = missionKit(host, SO_MISSIONS, '#so-out', done); let hadSolid = null, clearHot = null, ss = 0;
  const cap = () => SOL[S.t / 10] * S.w / 100, dis = () => Math.min(S.m, cap()), rest = () => Math.max(0, S.m - cap());
  function draw(t) {
    const r = rest(), d = dis(); ss = prefersReduced() ? r : ss + (r - ss) * 0.09; clear(x, W, H); x.fillStyle = '#f6e6d3'; x.fillRect(0, 232, 176, 12);
    if (S.t >= 40) { [54, 86, 118].forEach(px => flame(x, px, 250 + 8, 12 + (S.t - 40) * 0.12, t)); } if (S.t <= 10) [40, 70, 100, 130].forEach((px, k) => rrect(x, px - 8, 236, 18, 14, 3, '#d3edfb', '#8fbcd6', 1.2));
    const top = 214 - (S.w === 50 ? 62 : S.w === 100 ? 100 : 158); x.fillStyle = 'rgba(120,190,230,.38)'; x.fillRect(32, top, 108, 230 - top); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(32, top, 108, 2);
    const n = Math.round(d * 0.8); for (let k = 0; k < n; k++) { const u = prefersReduced() ? 0 : t, px = 40 + hash(k) * 92 + Math.sin(u * 0.8 + k) * 4, py = top + 10 + hash(k + 70) * (204 - top) + Math.cos(u * 0.7 + k * 1.7) * 4; disc(x, px, py, 2.6, '#a8480a'); }
    if (ss > 0.4) { const h = Math.min(46, 6 + Math.sqrt(ss) * 4.6); x.fillStyle = '#fff'; x.strokeStyle = '#a99683'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(36, 230); x.quadraticCurveTo(86, 230 - h * 1.7, 136, 230); x.closePath(); x.fill(); x.stroke(); for (let k = 0; k < 16; k++) disc(x, 52 + hash(k) * 68, 228 - hash(k + 5) * h * 0.42, 1.4, '#a99683'); text(x, '沉澱', 86, 222, 12, INK, 'center', true); }
    path(x, [[24, 44], [31, 50], [31, 231], [141, 231], [141, 50], [148, 44]], '#6d8296', 3);
    text(x, r > 0.05 ? '飽和（有沉澱）' : Math.abs(S.m - cap()) < 0.05 ? '剛好飽和' : '未飽和', 86, 22, 14.5, r > 0.05 ? RED : OK, 'center', true);
    // 右邊：溶解度曲線
    const x0 = 214, y0 = 226, w = 148, h = 180, X = v => x0 + v / 60 * w, Y = v => y0 - v / 120 * h; x.strokeStyle = '#eadfce'; x.lineWidth = 1; for (let k = 0; k <= 6; k++) { x.beginPath(); x.moveTo(X(k * 10), y0); x.lineTo(X(k * 10), y0 - h); x.stroke(); text(x, k * 10, X(k * 10), y0 + 12, 11.5, INK); } for (let v = 20; v <= 120; v += 20) { x.beginPath(); x.moveTo(x0, Y(v)); x.lineTo(x0 + w, Y(v)); x.stroke(); text(x, v, x0 - 5, Y(v), 11.5, INK, 'right'); }
    arrow(x, x0, y0, x0, y0 - h - 10, LINE, 1.6); arrow(x, x0, y0, x0 + w + 12, y0, LINE, 1.6); text(x, '每 100 g 水的硝酸鉀(g)', x0 - 20, 22, 12, INK, 'left', true); text(x, '溫度(℃)', W - 6, y0 + 30, 12, INK, 'right', true);
    path(x, SOL.map((v, k) => [X(k * 10), Y(v)]), '#0b7285', 3); text(x, '溶解度', X(38), Y(82), 12.5, '#0b7285', 'center', true);
    const c = Math.min(120, S.m / S.w * 100), cx = X(S.t); disc(x, cx, Y(c), 6.5, RED); x.strokeStyle = '#fff'; x.lineWidth = 1.6; x.stroke(); if (r > 0.05) { x.setLineDash([4, 3]); path(x, [[cx, Y(c) + 7], [cx, Y(SOL[S.t / 10])]], RED, 1.8); x.setLineDash([]); disc(x, cx, Y(SOL[S.t / 10]), 4.5, '#0b7285'); }
  }
  function update() {
    const r = rest(), d = dis(), p = d / (S.w + d) * 100; $('#so-ml').textContent = `${S.m} g`; $('#so-tl').textContent = `${S.t}℃`;
    if (S.w === 100 && S.m === 25 && r < 0.05) S.p20 = true;
    const key = S.m + '/' + S.w; if (r > 0.05) { if (S.w === 100 && S.t === 20) S.sat20 = true; if (clearHot && clearHot.key === key && S.t < clearHot.t) S.cool = true; hadSolid = { key, t: S.t }; } else if (S.m) { if (S.sat20 && hadSolid && hadSolid.key === key && S.t > hadSolid.t) S.warm = true; clearHot = S.warm ? { key, t: S.t } : null; }
    $('#so-info').innerHTML = `溶解 <b>${f1(d)} g</b>${r > 0.05 ? `，沉澱 <b>${f1(r)} g</b>` : ''}。重量百分濃度＝${f1(d)}÷(${S.w}＋${f1(d)})×100%＝<b>${p.toFixed(1).replace(/\.0$/, '')}%</b><br>${S.t}℃ 時，${S.w} g 的水最多溶解 ${f1(cap())} g。`;
    host.querySelectorAll('[data-w]').forEach(b => setOn(b, +b.dataset.w === S.w)); kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#so-m').addEventListener('input', e => { S.m = +e.target.value; update(); }); $('#so-t').addEventListener('input', e => { S.t = +e.target.value; update(); });
  host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !b.dataset.w) return; S.w = +b.dataset.w; update(); });
  ask(host, '#so-out', 'a', '20', () => { S.ans = true; }, '再想想：一杯奶茶倒掉一半，剩下的會變淡嗎？', update);
  update();
  return () => L.stop();
}

/* ========== 2-3 分離混合物：磁鐵、溶解、過濾、蒸發、色層分析 ========== */
const INKS = { black: ['黑色筆', [['#2f6fd0', 0.92, '藍'], ['#d6402f', 0.66, '紅'], ['#e8b21c', 0.4, '黃']]], red: ['紅色筆', [['#d8509a', 0.78, '桃紅'], ['#f08a24', 0.45, '橘']]] };      // 顏色和高度是示意
const SE_MISSIONS = [
  { t: '桌上是鐵粉＋細砂＋食鹽。先把鐵粉分出來', ok: s => s.fe, say: '鐵粉會被磁鐵吸住，利用的是磁性不同。' },
  { t: '把細砂分出來，留在濾紙上', ok: s => s.sand, say: '食鹽溶在水裡，通過濾紙；細砂不溶於水，被濾紙擋住。' },
  { t: '從濾液中得到乾淨的食鹽', ok: s => s.salt, say: '水先蒸發跑掉，食鹽結晶留在蒸發皿上。' },
  { t: '用色層分析，把黑色筆的墨水分開', ok: s => s.chroma, say: '黑色分成好幾種顏色，所以黑色墨水是混合物。' },
  { t: '回答：跑得最高的顏料，對濾紙的附著能力如何？', ok: s => s.ans, say: '附著能力小，就容易被水帶著往上跑。' }
];
function separateDemo(host, done) {
  host.innerHTML = `
    <p>想一想每種東西的性質哪裡不同，選工具把它們一個一個分開。順序很重要！</p>${missionHtml(SE_MISSIONS)}
    <div class="demo-stage"><canvas id="se-cv" aria-label="分離混合物的實驗桌"></canvas></div>
    <p class="demo-out" id="se-info"></p><p class="demo-out" aria-live="polite" id="se-out"></p>
    <div class="scen" role="group" aria-label="選工具"><button class="chip" data-k="mag">🧲 磁鐵</button><button class="chip" data-k="wat">💧 加水攪拌</button><button class="chip" data-k="fil">🔻 過濾</button><button class="chip" data-k="eva">🔥 加熱蒸發</button></div>
    <div class="row-btns"><button class="btn" id="se-re">重新來</button></div>
    <p style="margin:12px 0 4px"><b>濾紙色層分析：</b>選一枝筆，再把濾紙底部泡進水裡。</p>
    <div class="scen" role="group" aria-label="選彩色筆">${Object.entries(INKS).map(([k, o]) => `<button class="chip" data-i="${k}">${o[0]}</button>`).join('')}</div>
    <div class="sliders"><label>畫線的高度 <b id="se-hl"></b><input type="range" id="se-h" min="0" max="2" step="0.5" value="0.5" aria-label="畫線的高度，單位公分"></label></div>
    <div class="row-btns"><button class="btn primary" id="se-dip">💧 泡進水裡（水深 1 公分）</button></div>
    <p style="margin:12px 0 4px"><b>跑得最高的顏料，對濾紙的附著能力如何？</b></p>
    <div class="scen" role="group" aria-label="選答案"><button class="chip" data-a="big">比較大</button><button class="chip" data-a="small">比較小</button><button class="chip" data-a="same">都一樣</button></div>`;
  const W = 380, H = 270, x = pen(host.querySelector('#se-cv'), W, H), $ = s => host.querySelector(s);
  const S = { stage: 'mix', iron: true, ink: 'black', h: 0.5, dip: false, fe: false, sand: false, salt: false, chroma: false, ans: false }, kit = missionKit(host, SE_MISSIONS, '#se-out', done); let run = 0, last = 0, t0 = 0, now = 0;
  const say = s => { $('#se-out').textContent = s; }, dots = (n, f, c, r) => { for (let k = 0; k < n; k++) { const [a, b] = f(k); disc(x, a, b, r, c); } };
  const pile = (cx, by, w, h) => k => { const u = hash(k) * 2 - 1, v = hash(k + 33); return [cx + u * w, by - v * h * (1 - Math.abs(u))]; };
  const beaker = (bx, by, w, h, fill, lv) => { if (fill) { x.fillStyle = fill; x.fillRect(bx, by + h - lv, w, lv); } path(x, [[bx - 5, by - 4], [bx, by], [bx, by + h], [bx + w, by + h], [bx + w, by], [bx + w + 5, by - 4]], '#6d8296', 3); };
  function draw(t) {
    now = t; if (prefersReduced()) { if (S.dip) run = 1; } else if (S.dip) run = Math.min(1, run + (t - last) * 0.3); last = t; const a = prefersReduced() ? 1 : clamp((t - t0) * 0.8, 0, 1);
    clear(x, W, H); x.fillStyle = '#f6e6d3'; x.fillRect(0, 226, W, 44); x.strokeStyle = '#d9c6b0'; x.lineWidth = 1.5; x.setLineDash([5, 5]); x.beginPath(); x.moveTo(234, 14); x.lineTo(234, 256); x.stroke(); x.setLineDash([]);
    const st = S.stage;
    if (st === 'mix') { spill(x, [[42, 214], [178, 214], [164, 226], [56, 226]], '#cfd6dd'); dots(80, pile(110, 214, 58, 50), '#d8b37a', 2.6); dots(56, pile(110, 214, 56, 48), '#ffffff', 2.6); if (S.iron) dots(60, k => pile(110, 214, 56, 50)(k + 100), '#3b4048', 2.3); }
    if (st === 'wet') { beaker(58, 108, 104, 118, 'rgba(120,190,230,.45)', 84); dots(60, pile(110, 224, 46, 22), '#d8b37a', 2.6); if (S.iron) dots(40, k => pile(110, 224, 46, 20)(k + 100), '#3b4048', 2.3); }
    if (st === 'filtered' || st === 'dry') {
      const dy = st === 'dry' ? -30 : 0, bx = st === 'dry' ? 66 : 110; x.save(); if (st === 'dry') { x.translate(18, 34); x.scale(0.62, 0.62); }
      x.strokeStyle = '#8a5a34'; x.lineWidth = 5; x.beginPath(); x.moveTo(186, 226); x.lineTo(186, 40); x.moveTo(186, 74); x.lineTo(140, 74); x.stroke(); spill(x, [[62, 46], [158, 46], [116, 108], [116, 146], [104, 146], [104, 108]], 'rgba(190,220,240,.7)'); spill(x, [[70, 50], [150, 50], [110, 104]], '#fffaf0'); path(x, [[70, 50], [110, 104], [150, 50]], '#c9b79c', 1.6); dots(44, k => { const u = hash(k) * 2 - 1, v = hash(k + 20); return [110 + u * 18 * (1 - v * 0.4), 96 - v * 22 - Math.abs(u) * 8]; }, '#d8b37a', 2.6); if (S.iron) dots(24, k => [96 + hash(k) * 28, 74 + hash(k + 4) * 14], '#3b4048', 2.3); text(x, S.iron ? '細砂＋鐵粉' : '細砂', 34, 66, 13, INK, 'center', true);
      beaker(103, 160, 68, 66, 'rgba(120,190,230,.45)', st === 'dry' ? 0 : 12 + 30 * a); if (st === 'filtered' && a < 1) disc(x, 107, 162 + ((t * 2) % 1) * 22, 3, '#5aa7d6'); if (st === 'filtered') text(x, '濾液', 137, 211, 13, INK, 'center', true); x.restore();
      if (st === 'dry') { const cx = 176; path(x, [[cx - 40, 174], [cx - 46, 226]], '#6d6258', 3); path(x, [[cx + 40, 174], [cx + 46, 226]], '#6d6258', 3); path(x, [[cx - 46, 174], [cx + 46, 174]], '#6d6258', 3); if (a < 1) flame(x, cx, 224, 24, t); rrect(x, cx - 12, 218, 24, 8, 3, '#7b5a8f'); x.fillStyle = '#fff'; x.strokeStyle = '#8d99a6'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 40, 150); x.quadraticCurveTo(cx, 192, cx + 40, 150); x.closePath(); x.fill(); x.stroke(); if (a < 1) { x.fillStyle = 'rgba(120,190,230,.5)'; x.beginPath(); x.ellipse(cx, 152, 36 * (1 - a * 0.5), 6 * (1 - a), 0, 0, TAU); x.fill(); for (let k = 0; k < 4; k++) { const u = (t * 0.7 + k / 4) % 1; x.globalAlpha = 0.5 * (1 - u); disc(x, cx - 20 + k * 13 + Math.sin(u * 5 + k) * 5, 138 - u * 60, 6 + u * 7, '#b9cbd6'); x.globalAlpha = 1; } } dots(Math.round(40 * a), k => { const u = hash(k) * 2 - 1; return [cx + u * 26, 160 - (1 - Math.abs(u)) * hash(k + 8) * 14 + 4]; }, '#ffffff', 3.4); x.strokeStyle = '#aab4bf'; x.lineWidth = 0.8; for (let k = 0; k < 40 * a; k++) { const u = hash(k) * 2 - 1; x.strokeRect(cx + u * 26 - 2.4, 160 - (1 - Math.abs(u)) * hash(k + 8) * 14 + 1.6, 4.8, 4.8); } text(x, a < 1 ? '水蒸發中' : '食鹽結晶', cx, 118, 13, INK, 'center', true); }
    }
    if (S.fe && !(st === 'mix' && S.iron)) { rrect(x, 14, 16, 34, 13, 3, '#d6402f'); rrect(x, 48, 16, 34, 13, 3, '#2f6fd0'); dots(22, k => [20 + hash(k) * 56, 31 + hash(k + 3) * 8], '#3b4048', 2.3); text(x, '鐵粉', 48, 50, 12, INK, 'center', true); }
    text(x, { mix: S.iron ? '鐵粉＋細砂＋食鹽' : '細砂＋食鹽', wet: S.iron ? '食鹽水＋細砂＋鐵粉' : '食鹽水＋細砂', filtered: '過濾', dry: '分離完成' }[st], 122, 250, 14, INK, 'center', true);
    // 右邊：色層分析，1 公分＝16
    const px = 280, pw = 60, by = 218, cm = 16, wy = by - cm, lineY = by - S.h * cm, bad = S.h < 1.01, topY = 56, wet = S.dip ? lerp(wy, topY, run) : by; rrect(x, px, 40, pw, by - 40, 2, '#fffdf8', '#c9b79c', 1.5); if (S.dip) { x.fillStyle = 'rgba(120,190,230,.22)'; x.fillRect(px + 1, wet, pw - 2, by - wet); }
    if (!S.dip) { x.fillStyle = S.ink === 'black' ? '#26282c' : '#cf3030'; x.fillRect(px + 8, lineY - 2, pw - 16, 4); }
    else if (!bad) INKS[S.ink][1].forEach(([c, u, n]) => { const y = lerp(lineY, lerp(lineY, topY, u), run); x.globalAlpha = 0.85; rrect(x, px + 8, y - 6, pw - 16, 12, 5, c); x.globalAlpha = 1; if (run > 0.85) text(x, n, px - 6, y, 12, INK, 'right', true); });
    if (S.dip) { x.fillStyle = bad ? 'rgba(90,90,130,.5)' : 'rgba(58,150,214,.45)'; x.fillRect(250, wy, 120, cm + 2); } else { x.setLineDash([4, 3]); path(x, [[250, wy], [370, wy]], '#3a96d6', 1.6); x.setLineDash([]); text(x, '水面', 368, wy - 9, 11, DIM, 'right'); } path(x, [[249, 196], [249, 221], [371, 221], [371, 196]], '#6d8296', 3); text(x, '色層分析', 310, 24, 14, INK, 'center', true);
  }
  function update() {
    $('#se-hl').textContent = `${S.h} 公分`; $('#se-info').innerHTML = { mix: S.iron ? '三種固體混在一起。<b>誰會被磁鐵吸？誰會溶在水裡？</b>' : '鐵粉拿走了，剩下細砂和食鹽。<b>哪一個會溶在水裡？</b>', wet: '食鹽溶在水裡看不見了，細砂沉在杯底。', filtered: S.iron ? '細砂和鐵粉<b>一起</b>留在濾紙上，還是沒有分開。按「重新來」，先趁乾的時候吸出鐵粉。' : '細砂留在濾紙上。食鹽在哪裡？<b>在濾液裡</b>。', dry: S.iron ? '得到食鹽了，但是鐵粉和細砂還混在一起。' : '鐵粉、細砂、食鹽都分開了！' }[S.stage];
    host.querySelectorAll('[data-i]').forEach(b => setOn(b, b.dataset.i === S.ink)); $('#se-dip').textContent = S.dip ? '換一張濾紙' : '💧 泡進水裡（水深 1 公分）'; kit.check(S); L.kick();
  }
  const L = loop(draw), go = s => { S.stage = s; t0 = now; };
  $('#se-h').addEventListener('input', e => { S.h = +e.target.value; S.dip = false; run = 0; update(); });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, st = S.stage;
    if (k === 'mag') { if (!S.iron) { say('鐵粉已經拿走了，磁鐵吸不到細砂和食鹽。'); return; } if (st !== 'mix') { say('✘ 鐵粉弄溼了，混在砂子裡不好吸。按「重新來」，先用磁鐵。'); return; } S.iron = false; S.fe = true; }
    else if (k === 'wat') { if (st !== 'mix') { say('✘ 已經加過水了，看看下一步要做什麼。'); return; } go('wet'); }
    else if (k === 'fil') { if (st === 'mix') { say('✘ 都是乾的固體，倒上去會全部留在濾紙上。先讓其中一種溶掉。'); return; } if (st !== 'wet') { say('✘ 已經過濾過了。食鹽溶在水裡，再濾幾次都會通過濾紙。'); return; } go('filtered'); if (!S.iron) S.sand = true; }
    else if (k === 'eva') { if (st === 'mix') { say('✘ 裡面沒有水，加熱也分不開。'); return; } if (st === 'wet') { say('✘ 細砂還在裡面，蒸乾以後砂子和食鹽又會混在一起。先過濾。'); return; } if (st === 'dry') { say('水已經蒸乾了。'); return; } go('dry'); if (!S.iron) S.salt = true; }
    else if (b.id === 'se-re') { S.stage = 'mix'; S.iron = true; }
    else if (b.dataset.i) { S.ink = b.dataset.i; S.dip = false; run = 0; }
    else if (b.id === 'se-dip') { S.dip = !S.dip; run = 0; last = now; if (S.dip) { if (S.h < 1.01) { say('✘ 畫線的位置沒有比水面高，顏料直接溶到水裡了。把線畫高一點。'); update(); return; } if (S.ink === 'black') S.chroma = true; else say('紅色筆也分成好幾種顏色。它是純物質還是混合物？'); } }
    else return;
    update();
  });
  ask(host, '#se-out', 'a', 'small', () => { S.ans = true; }, '再想想：緊緊黏在濾紙上的顏料，會被水帶走嗎？', update);
  update();
  return () => L.stop();
}

export const DEMOS = {
  states: { title: '三態粒子罐', fn: statesDemo },
  gas: { title: '氣體製造所', fn: gasDemo },
  solution: { title: '溶液調配臺', fn: solutionDemo },
  separate: { title: '分離高手', fn: separateDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
