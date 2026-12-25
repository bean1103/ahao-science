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
const ELC = { H: ['#eef2f8', INK], O: ['#d6402f', '#fff'], C: ['#3a3f4a', '#fff'], N: ['#2f6fd0', '#fff'], Hg: ['#aab4bf', INK] };
function atomBall(x, el, px, py, r) {      // 寫著元素符號的原子球
  const [c, f] = ELC[el]; disc(x, px, py, r, c); x.strokeStyle = 'rgba(30,45,60,.55)'; x.lineWidth = 1.4; x.beginPath(); x.arc(px, py, r, 0, TAU); x.stroke(); disc(x, px - r * 0.35, py - r * 0.4, r * 0.2, 'rgba(255,255,255,.55)'); if (r > 8) text(x, el, px, py + 0.5, r * 0.95, f, 'center', true);
}

/* ========== 6-1 拆拆看：電解水、加熱氧化汞、物質分類 ========== */
const KIND = { el: '元素', co: '化合物', mi: '混合物' };
const THINGS = [['銅 Cu', 'el', '只有一種原子，不能再分解。'], ['水 H₂O', 'co', '由氫和氧以固定比例組成，通電可以分解。'], ['空氣', 'mi', '氮氣、氧氣等很多種氣體混在一起。'], ['氧氣 O₂', 'el', '只有氧一種原子。'], ['食鹽水', 'mi', '蒸發後可以把鹽和水分開。'], ['氯化鈉 NaCl', 'co', '由鈉和氯組成，性質和鈉、氯都不同。'], ['黃銅', 'mi', '黃銅是銅和鋅的合金，比例可以改變。'], ['二氧化碳 CO₂', 'co', '由碳和氧以固定比例組成。']];
const SP_MISSIONS = [
  { t: '把水通電，拆成兩種氣體', ok: s => s.h2o, say: '負極得到氫氣，正極得到氧氣。水可以分解，所以是化合物。' },
  { t: '回答：氫氣和氧氣的體積比', ok: s => s.ans, say: '氫氣的體積是氧氣的 2 倍，和水分子裡 2 個氫、1 個氧一樣。' },
  { t: '加熱氧化汞，看它變成什麼', ok: s => s.hgo, say: '橘紅色的氧化汞分解成銀色的汞和氧氣，所以氧化汞也是化合物。' },
  { t: '把 8 張物質卡全部分類正確', ok: s => s.sort, say: '元素和化合物都是純物質；混合物裡有兩種以上的物質。' }
];
function splitDemo(host, done) {
  host.innerHTML = `
    <p>能被拆開的純物質是化合物，拆不開的是元素。動手拆拆看！</p>${missionHtml(SP_MISSIONS)}
    ${chips('mode', [['h2o', '⚡ 水通電'], ['hgo', '🔥 加熱氧化汞'], ['sort', '🗂️ 分類']], '選實驗')}
    <div id="sp-lab"><div class="demo-stage"><canvas id="sp-cv" aria-label="電解水或加熱氧化汞的實驗裝置"></canvas></div></div>
    <p class="demo-out" id="sp-info"></p><p class="demo-out" aria-live="polite" id="sp-out"></p>
    <div class="row-btns" id="sp-run"><button class="btn primary" id="sp-go"></button></div>
    <div id="sp-ask"><p style="margin:10px 0 4px"><b>電解水時，氫氣和氧氣的體積比是多少？</b></p>${chips('a', [['12', '1：2'], ['21', '2：1'], ['11', '1：1']], '選體積比')}</div>
    <div id="sp-sort" hidden><p style="font-size:22px;text-align:center;margin:8px 0"><b id="sp-card"></b></p>${chips('kind', Object.entries(KIND), '選分類')}</div>`;
  const W = 380, H = 300, x = pen(host.querySelector('#sp-cv'), W, H), $ = s => host.querySelector(s);
  const S = { mode: 'h2o', h2o: false, hgo: false, ans: false, sort: false, i: 0 }, kit = missionKit(host, SP_MISSIONS, '#sp-out', done), t0 = { h2o: -1, hgo: -1 }; let now = 0;
  const prog = t => t0[S.mode] < 0 ? 0 : clamp((t - t0[S.mode]) / 5, 0, 1);
  function draw(t) {
    now = t; clear(x, W, H); const u = prog(t), on = u > 0 && u < 1;
    if (S.mode === 'h2o') {
      rrect(x, 60, 150, 260, 96, 8, 'rgba(90,175,240,.35)', '#7d8a96', 2.4);
      [[130, 2, '氫氣 H₂', '負極', BLUE], [250, 1, '氧氣 O₂', '正極', RED]].forEach(([px, n, nm, pole, c]) => {
        const top = 44, bot = 214, h = 62 * n * u; rrect(x, px - 25, top, 50, bot - top, [22, 22, 0, 0], 'rgba(90,175,240,.4)'); if (h > 0) { x.save(); x.beginPath(); x.roundRect ? x.roundRect(px - 25, top, 50, bot - top, [22, 22, 0, 0]) : x.rect(px - 25, top, 50, bot - top); x.clip(); x.fillStyle = '#fff'; x.fillRect(px - 26, top, 52, h); for (let k = 0; k < 9 * n * u; k++) { const mx = px + (hash(k + n * 30) - 0.5) * 34, my = top + 10 + hash(k + 60) * Math.max(0, h - 20) + Math.sin(t * 3 + k) * 2; const e = n > 1 ? '#c3cddb' : '#e06a5c'; disc(x, mx - 3, my, 4, e); disc(x, mx + 3, my, 4, e); } x.restore(); path(x, [[px - 25, top + h], [px + 25, top + h]], '#4a90c8', 2); }
        x.strokeStyle = '#51606d'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(px - 25, bot); x.lineTo(px - 25, top + 22); x.arc(px, top + 25, 25, Math.PI, 0); x.lineTo(px + 25, bot); x.stroke(); rrect(x, px - 4, 176, 8, 64, 2, '#4a5560'); if (on) for (let k = 0; k < 7 * n; k++) { const v = (t * 0.8 + k / (7 * n)) % 1; disc(x, px + (hash(k) - 0.5) * 30, 206 - v * (206 - top - h), 2.8, 'rgba(255,255,255,.95)'); }
        path(x, [[px, 240], [px, 268], [190 + (px < 190 ? -34 : 34), 268]], c, 3); text(x, nm, px, 24, 15, c, 'center', true); text(x, pole, px + (px < 190 ? -46 : 46), 228, 13, INK, 'center', true); if (u >= 1) text(x, `${n * 10} mL`, px + (px < 190 ? -48 : 48), top + h - 6, 15, c, 'center', true);
      }); rrect(x, 156, 256, 44, 24, 4, '#3a4452'); rrect(x, 200, 256, 22, 24, 4, '#e8792c'); text(x, '－', 168, 268, 14, '#fff', 'center', true); text(x, '＋', 212, 268, 14, '#fff', 'center', true); text(x, '電池', 190, 291, 12.5, DIM);
    } else {
      x.save(); x.translate(130, 128); x.rotate(0.18); rrect(x, -74, -22, 168, 44, 20, 'rgba(225,240,250,.7)', '#51606d', 2.6); x.restore(); const mix = 1 - u; for (let k = 0; k < 40; k++) disc(x, 72 + hash(k) * 74, 134 + hash(k + 50) * 13 + hash(k) * 9, 5 * Math.sqrt(mix) + 0.01, k % 3 ? '#e2602a' : '#c94a1c'); for (let k = 0; k < 14; k++) { const r = 5.4 * u * (0.5 + hash(k + 7)); disc(x, 80 + hash(k + 20) * 100, 113 + hash(k + 90) * 7 + (hash(k + 20)) * 14, r, '#b8c2cc'); disc(x, 78 + hash(k + 20) * 100, 111 + hash(k + 90) * 7 + (hash(k + 20)) * 14, r * 0.3, '#fff'); }
      flame(x, 112, 236, 30, t, on); rrect(x, 94, 238, 36, 34, 5, '#4a5d8f'); path(x, [[220, 144], [266, 152], [266, 92]], '#7d8a96', 6); rrect(x, 246, 34, 44, 74, [16, 16, 0, 0], '#fff', '#51606d', 2.4); for (let k = 0; k < 10 * u; k++) { const mx = 252 + hash(k) * 32, my = 46 + hash(k + 40) * 52 + Math.sin(t * 3 + k) * 2; disc(x, mx - 3, my, 4, '#e06a5c'); disc(x, mx + 3, my, 4, '#e06a5c'); }
      text(x, u < 0.5 ? '氧化汞（橘紅色）' : '汞（銀色液體）', 112, 78, 14.5, u < 0.5 ? '#b8430f' : INK, 'center', true); text(x, '氧氣 O₂', 326, 66, 14.5, RED, 'center', true); if (u >= 1) { atomBall(x, 'Hg', 206, 226, 15); atomBall(x, 'O', 228, 226, 12); arrow(x, 248, 226, 280, 226, INK, 3); atomBall(x, 'Hg', 304, 212, 14); atomBall(x, 'O', 296, 248, 11); atomBall(x, 'O', 316, 248, 11); text(x, '氧化汞 → 汞＋氧氣', 272, 282, 13, INK, 'center', true); }
    }
    if (u >= 1 && !S[S.mode]) { S[S.mode] = true; update(); }
  }
  function update() {
    const so = S.mode === 'sort'; $('#sp-lab').hidden = $('#sp-run').hidden = so; $('#sp-sort').hidden = !so; $('#sp-ask').hidden = S.mode !== 'h2o'; $('#sp-go').textContent = S.mode === 'h2o' ? '⚡ 接上電池' : '🔥 開始加熱';
    const c = THINGS[S.i]; $('#sp-card').textContent = c ? c[0] : '分類完成！';
    $('#sp-info').innerHTML = so ? (c ? `第 <b>${S.i + 1}</b> 張，共 ${THINGS.length} 張。這是哪一類？` : Object.entries(KIND).map(([k, n]) => `<b>${n}</b>：${THINGS.filter(e => e[1] === k).map(e => e[0]).join('、')}`).join('<br>')) : S.mode === 'h2o' ? (S.h2o ? '水 → 氫氣＋氧氣（體積比 <b>2：1</b>）' : '純水不容易導電，實驗時會加入少量的氫氧化鈉幫助導電。') : (S.hgo ? '氧化汞 → 汞＋氧氣' : '汞有毒，這個實驗在螢幕上做就好！');
    host.querySelectorAll('[data-mode]').forEach(b => setOn(b, b.dataset.mode === S.mode)); kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#sp-go').addEventListener('click', () => { t0[S.mode] = prefersReduced() ? now - 99 : now; if (prefersReduced()) S[S.mode] = true; update(); if (prefersReduced()) t0[S.mode] = 0; });
  host.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { S.mode = b.dataset.mode; $('#sp-out').textContent = ''; update(); }));
  host.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => { const c = THINGS[S.i]; if (!c) return; if (b.dataset.kind === c[1]) { $('#sp-out').textContent = `✔ ${c[0]}：${c[2]}`; S.i++; if (S.i >= THINGS.length) S.sort = true; } else $('#sp-out').textContent = `✘ 再想想：${c[1] === 'mi' ? '裡面有幾種物質？成分的比例會不會變？' : '看看有幾種元素符號？'}`; update(); }));
  ask(host, '#sp-out', 'a', '21', () => { S.ans = true; }, '再看看兩支試管，哪一邊的氣體比較多？', update);
  update();
  return () => L.stop();
}

/* ========== 6-2 元素檢驗台：導電、敲擊、磨亮 ========== */
const SAMP = { al: ['鋁', '#c9d1d9', '#eef3f8', '銀白色', 1, 1], fe: ['鐵', '#8a5a48', '#b4bdc6', '銀灰色', 1, 1], cu: ['銅', '#7a4a34', '#e07a45', '紅色', 1, 1], gr: ['石墨', '#2f333c', '#4a505c', '黑色', 1, 0], su: ['硫', '#f0cf2a', '#ffe45c', '黃色', 0, 0] };
const EL_MISSIONS = [
  { t: '五種元素都接上電路試試看', ok: s => s.done.elec.size === 5, say: '鋁、鐵、銅、石墨都能讓燈泡發亮，只有硫不行。' },
  { t: '五種元素都用鐵鎚敲敲看', ok: s => s.done.hit.size === 5, say: '金屬有延展性，會被敲扁；石墨和硫一敲就碎。' },
  { t: '用砂紙磨一磨鐵和銅，看看原本的顏色', ok: s => s.done.rub.has('fe') && s.done.rub.has('cu'), say: '磨掉表面的氧化物，就露出金屬光澤。鐵是銀灰色，銅是紅色。' },
  { t: '回答：會導電，卻一敲就碎的是哪一個？', ok: s => s.ans, say: '石墨是非金屬，卻可以導電，所以能做乾電池的電極。' }
];
function elemDemo(host, done) {
  host.innerHTML = `
    <p>選一種元素，再選一種工具。檢驗結果會記在表格裡。</p>${missionHtml(EL_MISSIONS)}
    ${chips('smp', Object.entries(SAMP).map(([k, v]) => [k, v[0]]), '選元素')}
    <div class="demo-stage"><canvas id="el-cv" aria-label="元素檢驗台"></canvas></div>
    ${chips('tool', [['elec', '🔌 接電路'], ['hit', '🔨 敲一敲'], ['rub', '🧽 砂紙磨']], '選工具')}
    <p class="demo-out" aria-live="polite" id="el-out"></p><div id="el-tb" style="overflow-x:auto"></div>
    <p style="margin:10px 0 4px"><b>哪一種元素會導電，卻一敲就碎？</b></p>
    ${chips('a', [['cu', '銅'], ['su', '硫'], ['gr', '石墨']], '選元素')}`;
  const W = 380, H = 230, x = pen(host.querySelector('#el-cv'), W, H), $ = s => host.querySelector(s);
  const S = { smp: 'al', tool: '', done: { elec: new Set(), hit: new Set(), rub: new Set() }, ans: false }, kit = missionKit(host, EL_MISSIONS, '#el-out', done); let t0 = 0, now = 0;
  const bar = (px, py, w, h, col, hi) => { rrect(x, px - w / 2, py - h / 2, w, h, 7, col, '#33424e', 2); x.fillStyle = hi; x.globalAlpha = 0.75; x.fillRect(px - w / 2 + 8, py - h / 2 + 5, w - 16, h * 0.2); x.globalAlpha = 1; };
  function draw(t) {
    now = t; clear(x, W, H); const [n, dull, shiny, , con, duct] = SAMP[S.smp], u = clamp((t - t0) / 1.1, 0, 1), rub = S.done.rub.has(S.smp) && !(S.tool === 'rub' && u < 1), col = rub ? shiny : dull;
    if (S.tool === 'elec') {
      const on = con && u >= 1; path(x, [[70, 150], [40, 150], [40, 60], [150, 60]], BLUE, 3.4); path(x, [[230, 60], [340, 60], [340, 150], [310, 150]], RED, 3.4); rrect(x, 74, 44, 60, 32, 5, '#3a4452'); rrect(x, 134, 44, 24, 32, 5, '#e8792c'); text(x, '電池', 104, 60, 13, '#fff', 'center', true); if (on) { const g = x.createRadialGradient(230, 52, 8, 230, 52, 62); g.addColorStop(0, 'rgba(255,214,60,.85)'); g.addColorStop(1, 'rgba(255,214,60,0)'); x.fillStyle = g; x.fillRect(166, 0, 128, 116); } path(x, [[158, 60], [218, 60]], INK, 3); disc(x, 230, 50, 21, on ? '#ffe45c' : '#e8edf2'); x.strokeStyle = '#51606d'; x.lineWidth = 2; x.beginPath(); x.arc(230, 50, 21, 0, TAU); x.stroke(); rrect(x, 221, 68, 18, 13, 3, '#8a97a3'); bar(190, 150, 200 - 0, 40, col, '#fff'); [[86, BLUE], [294, RED]].forEach(([px, c]) => rrect(x, px - 9, 124, 18, 52, 5, c)); if (on) for (let k = 0; k < 6; k++) disc(x, 100 + ((t * 0.35 + k / 6) % 1) * 180, 150, 4, '#ffe45c'); text(x, u < 1 ? '接上電路…' : con ? '燈泡亮了：會導電' : '燈泡不亮：不導電', 190, 206, 16, u < 1 ? DIM : con ? OK : RED, 'center', true);
    } else if (S.tool === 'hit') {
      const f = u >= 0.5; rrect(x, 90, 176, 200, 20, 4, '#5a6675'); if (!f) bar(190, 158, 110, 36, col, '#fff'); else if (duct) bar(190, 167, 176, 17, col, '#fff'); else for (let k = 0; k < 16; k++) { const v = clamp((u - 0.5) * 2, 0, 1), px = 190 + (hash(k) - 0.5) * (90 + 120 * v), py = 168 - Math.sin(v * Math.PI) * 34 * hash(k + 9), r = 5 + hash(k + 3) * 9; spill(x, [[px - r, py + 6], [px - r * 0.4, py - r], [px + r, py - r * 0.4], [px + r * 0.7, py + 6]], k % 2 ? dull : shiny); }
      const ang = u < 0.5 ? -1.0 + ease2(u * 2) * 1.0 : -0.5 * clamp((u - 0.5) * 2, 0, 1); x.save(); x.translate(320, 128); x.rotate(-ang); rrect(x, -118, -7, 130, 14, 4, '#b5814d', '#6b4a2a', 1.6); rrect(x, -142, -26, 36, 50, 5, '#4a5560', '#2b333c', 2); x.restore(); text(x, !f ? '' : duct ? '變扁了：有延展性' : '碎掉了：沒有延展性', 190, 214, 16, duct ? OK : RED, 'center', true);
    } else {
      bar(190, 120, 190, 56, col, '#fff'); if (S.tool === 'rub' && u < 1) { const px = 190 + Math.sin(u * 22) * 70; rrect(x, px - 26, 78, 52, 34, 5, '#c79a63', '#8a6236', 2); } if (rub) [[120, 98], [246, 92], [270, 138]].forEach(([a, b], k) => { const r = 7 + Math.sin(t * 5 + k * 2) * 3; path(x, [[a - r, b], [a + r, b]], '#fff', 2.4); path(x, [[a, b - r], [a, b + r]], '#fff', 2.4); }); text(x, S.tool === 'rub' ? (u < 1 ? '磨一磨…' : duct ? `磨亮了：${SAMP[S.smp][3]}、有金屬光澤` : `${SAMP[S.smp][3]}，沒有金屬光澤`) : `${n}：選一個工具來檢驗`, 190, 186, 16, S.tool === 'rub' && u >= 1 ? OK : INK, 'center', true);
    }
    if (S.tool && u >= 1 && !S.done[S.tool].has(S.smp)) { S.done[S.tool].add(S.smp); update(); }
  }
  const ease2 = v => v * v;
  function update() {
    const c = (k, tl, a, b) => S.done[tl].has(k) ? (a ? `✔ ${b[0]}` : `✘ ${b[1]}`) : '？';
    $('#el-tb').innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:14px;text-align:center"><tr>${['元素', '導電', '敲擊', '磨亮後'].map(h => `<th style="padding:5px;border-bottom:2px solid var(--line)">${h}</th>`).join('')}</tr>${Object.entries(SAMP).map(([k, v]) => `<tr>${[v[0], c(k, 'elec', v[4], ['會', '不會']), c(k, 'hit', v[5], ['變扁', '碎掉']), S.done.rub.has(k) ? (v[5] ? `${v[3]}，有光澤` : `${v[3]}，無光澤`) : '？'].map(z => `<td style="padding:5px;border-bottom:1px solid var(--line)">${z}</td>`).join('')}</tr>`).join('')}</table>`;
    [['smp', S.smp], ['tool', S.tool]].forEach(([n, v]) => host.querySelectorAll(`[data-${n}]`).forEach(b => setOn(b, b.dataset[n] === v))); kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.querySelectorAll('[data-smp]').forEach(b => b.addEventListener('click', () => { S.smp = b.dataset.smp; S.tool = ''; t0 = now; update(); }));
  host.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => { S.tool = b.dataset.tool; t0 = now; if (prefersReduced()) { t0 = -9; S.done[S.tool].add(S.smp); } update(); }));
  ask(host, '#el-out', 'a', 'gr', () => { S.ans = true; }, '看看表格：哪一列是「會導電」又「碎掉」？', update);
  update();
  return () => L.stop();
}

/* ========== 6-3 組裝原子：質子、中子、電子 ========== */
const ELEM = ['', ...'氫 H,氦 He,鋰 Li,鈹 Be,硼 B,碳 C,氮 N,氧 O,氟 F,氖 Ne,鈉 Na,鎂 Mg,鋁 Al,矽 Si,磷 P,硫 S,氯 Cl,氬 Ar,鉀 K,鈣 Ca'.split(',')];
const AT_MISSIONS = [
  { t: '做出電中性的碳原子，質量數 12', ok: s => s.c12, say: '6 個質子、6 個中子、6 個電子。原子序 6，質量數 12。' },
  { t: '加 2 個中子，看看還是不是碳', ok: s => s.c14, say: '質子還是 6 個，所以還是碳，只是質量數變成 14。這叫做同位素。' },
  { t: '做出氧離子 O²⁻（中子不限）', ok: s => s.o2, say: '8 個質子、10 個電子。多了 2 個電子，帶 2 個負電。' },
  { t: '做出鈉離子 Na⁺，質量數 23', ok: s => s.na, say: '11 個質子、12 個中子、10 個電子。少了 1 個電子，帶 1 個正電。' },
  { t: '回答：哪一種粒子決定元素的種類？', ok: s => s.ans, say: '質子數就是原子序，決定它是哪一種元素。' }
];
function atomDemo(host, done) {
  const row = (k, n, c) => `<div style="display:flex;align-items:center;gap:8px;margin:6px 0"><span style="flex:1;font-weight:700"><span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${c};margin-right:6px"></span>${n} <span id="at-${k}">0</span> 個</span><button class="btn" data-d="${k}-5" aria-label="${n}減 5">−5</button><button class="btn" data-d="${k}-1" aria-label="${n}減 1">−1</button><button class="btn" data-d="${k}+1" aria-label="${n}加 1">＋1</button><button class="btn" data-d="${k}+5" aria-label="${n}加 5">＋5</button></div>`;
  host.innerHTML = `
    <p>放進質子、中子、電子，組裝你的原子。電子畫在圈圈上，只是示意。</p>${missionHtml(AT_MISSIONS)}
    <div class="demo-stage"><canvas id="at-cv" aria-label="原子模型：中間是原子核，外面是電子"></canvas></div>
    <p class="demo-out" id="at-info"></p><p class="demo-out" aria-live="polite" id="at-out"></p>
    ${row('p', '質子', RED)}${row('n', '中子', '#8a97a3')}${row('e', '電子', BLUE)}
    <p style="margin:10px 0 4px"><b>哪一種粒子的數目，決定它是哪一種元素？</b></p>
    ${chips('a', [['e', '電子'], ['p', '質子'], ['n', '中子']], '選粒子')}`;
  const W = 380, H = 300, x = pen(host.querySelector('#at-cv'), W, H), $ = s => host.querySelector(s), MAX = { p: 20, n: 24, e: 20 };
  const S = { p: 1, n: 0, e: 1, c12: false, c14: false, o2: false, na: false, ans: false }, kit = missionKit(host, AT_MISSIONS, '#at-out', done);
  const chg = () => S.p - S.e, chgT = q => q === 0 ? '' : (Math.abs(q) > 1 ? String(Math.abs(q)).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('') : '') + (q > 0 ? '⁺' : '⁻');
  function draw(t) {
    clear(x, W, H); const cx = 205, cy = 150, N = S.p + S.n, A = [], r = 9; for (let k = 0; k < N; k++) { const d = Math.sqrt(k + (N > 1 ? 0.35 : 0)) * 8.2, a = k * 2.39996; A.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]); }
    const cap = [2, 8, 8, 2]; let left = S.e; cap.forEach((c, i) => { const n = Math.min(left, c); left -= n; if (!n && i) return; const R = [66, 92, 116, 138][i]; x.strokeStyle = '#a9c4ea'; x.lineWidth = 1.5; x.setLineDash([5, 5]); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.stroke(); x.setLineDash([]); for (let k = 0; k < n; k++) { const a = k / n * TAU + t * (0.6 - i * 0.12) * (i % 2 ? -1 : 1); disc(x, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 7, BLUE); text(x, '−', cx + Math.cos(a) * R, cy + Math.sin(a) * R, 12, '#fff', 'center', true); } });
    let p = S.p, n = S.n; A.map((q, k) => { const isP = p > 0 && (n <= 0 || p / S.p >= n / S.n); isP ? p-- : n--; return [...q, isP]; }).reverse().forEach(([a, b, isP]) => { disc(x, a, b, r, isP ? RED : '#aab4bf'); x.strokeStyle = 'rgba(30,40,50,.35)'; x.lineWidth = 1; x.beginPath(); x.arc(a, b, r, 0, TAU); x.stroke(); if (isP) text(x, '+', a, b, 12, '#fff', 'center', true); });
    if (S.p) { const [nm, sy] = ELEM[S.p].split(' '); text(x, String(N), 34, 28, 17, INK, 'right', true); text(x, String(S.p), 34, 50, 17, INK, 'right', true); text(x, sy + chgT(chg()), 38, 38, 32, INK, 'left', true); text(x, nm, 24, 80, 16, DIM, 'left', true); text(x, '質量數', 8, 8, 11, DIM, 'left'); text(x, '原子序', 8, 64, 11, DIM, 'left'); }
  }
  function update() {
    const q = chg(), N = S.p + S.n; if (S.p === 6 && S.n === 6 && S.e === 6) S.c12 = true; if (S.c12 && S.p === 6 && S.n === 8) S.c14 = true; if (S.p === 8 && S.e === 10) S.o2 = true; if (S.p === 11 && S.n === 12 && S.e === 10) S.na = true;
    'pne'.split('').forEach(k => { $('#at-' + k).textContent = S[k]; }); $('#at-info').innerHTML = !S.p ? '沒有質子，就不是任何元素。先放 1 個質子吧！' : `<b>${ELEM[S.p].split(' ')[0]}</b>${q ? '離子' : '原子'}：原子序 <b>${S.p}</b>，質量數 ${S.p}＋${S.n}＝<b>${N}</b><br>${q === 0 ? '質子數＝電子數，是<b>電中性</b>' : q > 0 ? `電子比質子少 ${q} 個，帶 <b>${q} 個正電</b>` : `電子比質子多 ${-q} 個，帶 <b>${-q} 個負電</b>`}${S.p > 1 && !S.n ? '<br>（真正的原子還需要中子，才能讓原子核穩定）' : ''}`;
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.d[0]; S[k] = clamp(S[k] + Number(b.dataset.d.slice(1)), 0, MAX[k]); update(); }));
  ask(host, '#at-out', 'a', 'p', () => { S.ans = true; }, '再想想：加中子時還是碳，加質子時名字就變了。', update);
  update();
  return () => L.stop();
}

/* ========== 6-4 週期表：找家族、放進水裡 ========== */
const PT = { H: [1, 1, 1, '氫', '氣態非金屬'], He: [2, 1, 18, '氦', '氣態非金屬'], Li: [3, 2, 1, '鋰', '固態金屬'], Be: [4, 2, 2, '鈹', '固態金屬'], B: [5, 2, 13, '硼', '固態類金屬'], C: [6, 2, 14, '碳', '固態非金屬'], N: [7, 2, 15, '氮', '氣態非金屬'], O: [8, 2, 16, '氧', '氣態非金屬'], F: [9, 2, 17, '氟', '氣態非金屬'], Ne: [10, 2, 18, '氖', '氣態非金屬'], Na: [11, 3, 1, '鈉', '固態金屬'], Mg: [12, 3, 2, '鎂', '固態金屬'], Al: [13, 3, 13, '鋁', '固態金屬'], Si: [14, 3, 14, '矽', '固態類金屬'], P: [15, 3, 15, '磷', '固態非金屬'], S: [16, 3, 16, '硫', '固態非金屬'], Cl: [17, 3, 17, '氯', '氣態非金屬'], Ar: [18, 3, 18, '氬', '氣態非金屬'], K: [19, 4, 1, '鉀', '固態金屬'], Ca: [20, 4, 2, '鈣', '固態金屬'], Ga: [31, 4, 13, '鎵', '固態金屬'], Ge: [32, 4, 14, '鍺', '固態類金屬'], As: [33, 4, 15, '砷', '固態類金屬'], Se: [34, 4, 16, '硒', '固態非金屬'], Br: [35, 4, 17, '溴', '液態非金屬'], Kr: [36, 4, 18, '氪', '氣態非金屬'] };
const FAMN = { 1: ['鹼金屬', '#ffc9c2'], 2: ['鹼土金屬', '#ffe0b0'], 17: ['鹵素', '#c4ecd0'], 18: ['惰性氣體', '#dccbf7'] };
const TA_MISSIONS = [
  { t: '找出原子序 11 的元素，把它放進水裡', ok: s => s.na, say: '鈉浮在水上到處跑，產生氫氣和鹼性溶液，還會放熱起火。' },
  { t: '找一個和鈉「同一族」的金屬，也放進水裡', ok: s => s.fam, say: '同一族的化學性質相似，都會和水反應！' },
  { t: '找一個和鈉「同一週期」、第 18 族的元素，放進水裡', ok: s => s.ar, say: '氬是惰性氣體，只冒出氣泡，不會和水反應。' },
  { t: '點出 3 種鹵素', ok: s => s.hal.size >= 3, say: '氟、氯、溴都在第 17 族，是活潑又有毒的非金屬。' },
  { t: '回答：直的一行叫做什麼？', ok: s => s.ans, say: '直行是族，橫列是週期。同族的化學性質相似。' }
];
function tableDemo(host, done) {
  const G = [1, 2, 13, 14, 15, 16, 17, 18], at = {}; Object.entries(PT).forEach(([k, v]) => { at[`${v[1]}-${v[2]}`] = k; });
  host.innerHTML = `
    <p>這是前 4 週期的主族元素（中間的第 3～12 族先省略）。點一個元素看看。</p>${missionHtml(TA_MISSIONS)}
    <div class="pt" role="group" aria-label="週期表" style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px;max-width:460px;margin:0 auto">
      ${G.map(g => `<span style="text-align:center;font-size:12px;font-weight:700;color:var(--muted)">${g}</span>`).join('')}
      ${[1, 2, 3, 4].map(p => G.map(g => { const k = at[`${p}-${g}`]; return k ? `<button data-el="${k}" aria-label="${PT[k][3]}，原子序 ${PT[k][0]}" style="min-height:46px;padding:2px 0;border:2px solid transparent;border-radius:8px;cursor:pointer;color:#1f2a33;background:${k === 'H' ? '#cfeafc' : (FAMN[g] || [0, '#e3e9f0'])[1]};font:700 16px/1.05 inherit"><small style="display:block;font-size:11px;font-weight:600">${PT[k][0]}</small>${k}</button>` : '<span></span>'; }).join('')).join('')}
    </div>
    <p class="demo-out" id="ta-info"></p>
    <div class="demo-stage"><canvas id="ta-cv" aria-label="裝水的燒杯"></canvas></div>
    <p class="demo-out" aria-live="polite" id="ta-out"></p>
    <div class="row-btns"><button class="btn primary" id="ta-go">💧 放進水裡</button></div>
    <p style="margin:10px 0 4px"><b>週期表裡，直的一行叫做什麼？</b></p>
    ${chips('a', [['per', '週期'], ['fam', '族'], ['row', '列']], '選名稱')}`;
  const W = 380, H = 210, x = pen(host.querySelector('#ta-cv'), W, H), $ = s => host.querySelector(s);
  const S = { el: 'H', w: null, na: false, fam: false, ar: false, hal: new Set(), ans: false }, kit = missionKit(host, TA_MISSIONS, '#ta-out', done); let t0 = -1, now = 0;
  const VIG = { Li: 1, Na: 2, K: 3, Ca: 1 };
  const say = k => VIG[k] ? `${PT[k][3]}和水反應，產生氫氣，水變成鹼性${k === 'K' ? '。反應很激烈，馬上起火！' : k === 'Na' ? '，還會放熱。' : '。'}` : k === 'Mg' ? '鎂和冷水幾乎不反應，和熱水才會慢慢反應。' : PT[k][2] === 18 ? `${PT[k][3]}氣只冒出氣泡，不和水反應。` : ['F', 'Cl', 'Br'].includes(k) ? `${PT[k][3]}有毒，會和水反應，這裡只看示意，不可以自己做！` : `${PT[k][3]}放進室溫的水裡，看不到明顯的反應。`;
  function draw(t) {
    now = t; clear(x, W, H); const k = S.w, v = k ? VIG[k] || 0 : 0, T = t0 < 0 ? 0 : t - t0, u = clamp(T / 4, 0, 1), gas = k && /氣態/.test(PT[k][4]), pink = v ? clamp(T / 3, 0, 1) : 0;
    rrect(x, 70, 90, 240, 104, 8, `rgb(${Math.round(lerp(196, 244, pink))},${Math.round(lerp(228, 158, pink))},${Math.round(lerp(248, 200, pink))})`); path(x, [[62, 44], [70, 52], [70, 194], [310, 194], [310, 52], [318, 44]], '#51606d', 3); if (v) text(x, '加了酚酞的水：變紅＝鹼性', 190, 178, 13, INK, 'center', true); else text(x, '加了酚酞的水', 190, 178, 13, DIM);
    if (k && T > 0) {
      if (gas) for (let j = 0; j < 12; j++) { const w = (t * 0.7 + j / 12) % 1; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(150 + hash(j) * 80, 164 - w * 72, 4 + hash(j + 4) * 3, 0, TAU); x.stroke(); }
      else { const drop = clamp(T / 0.5, 0, 1), fl = v && k !== 'Ca', px = 190 + (fl ? Math.sin(T * 1.7 * v) * 84 : 0), sz = v ? 13 * (1 - u * 0.85) : 13, py = lerp(20, fl ? 86 : 158, drop); if (v && u < 1 && drop >= 1) { for (let j = 0; j < 8 * v; j++) { const w = (t * 1.3 + hash(j)) % 1; disc(x, px + (hash(j + 5) - 0.5) * 44, py - w * 40, 2.4 + w * 3, 'rgba(150,175,195,.5)'); } if (v >= 2) { flame(x, px, py - 6, 13 * v, t); if (v === 3) flame(x, px + 6, py - 6, 26, t * 1.2); } } if (u < 1 || !v) { disc(x, px, py, sz, k === 'Br' ? '#8a2a1a' : k === 'S' ? '#f0cf2a' : k === 'C' ? '#2f333c' : k === 'P' ? '#d86a5a' : '#c3ccd6'); x.strokeStyle = '#51606d'; x.lineWidth = 1.5; x.beginPath(); x.arc(px, py, sz, 0, TAU); x.stroke(); if (sz > 8) text(x, k, px, py, 12, k === 'C' || k === 'Br' ? '#fff' : INK, 'center', true); } }
      if (v) text(x, '冒出氫氣 H₂', 190, 24, 15, RED, 'center', true); else if (u > 0.2) text(x, gas ? '只有氣泡' : '沒有明顯反應', 190, 24, 15, DIM, 'center', true); if (['F', 'Cl', 'Br'].includes(k)) { x.fillStyle = BG; x.fillRect(100, 8, 180, 30); text(x, '有毒！不可以自己做', 190, 24, 15, RED, 'center', true); }
    } else text(x, '選好元素，再按「放進水裡」', 190, 130, 15, INK, 'center', true);
  }
  function update() {
    const [z, p, g, n, st] = PT[S.el]; $('#ta-info').innerHTML = `<b>${n} ${S.el}</b>：原子序 ${z}，第 <b>${p}</b> 週期、第 <b>${g}</b> 族${FAMN[g] && S.el !== 'H' ? `（${FAMN[g][0]}）` : ''}，${st}`;
    host.querySelectorAll('[data-el]').forEach(b => { const e = PT[b.dataset.el], on = b.dataset.el === S.el; b.setAttribute('aria-pressed', String(on)); b.style.borderColor = on ? '#b3261e' : e[2] === g ? '#5a7fb5' : 'transparent'; }); kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.querySelectorAll('[data-el]').forEach(b => b.addEventListener('click', () => { S.el = b.dataset.el; S.w = null; t0 = -1; if (PT[S.el][2] === 17) S.hal.add(S.el); update(); }));
  $('#ta-go').addEventListener('click', () => { S.w = S.el; t0 = prefersReduced() ? now - 2 : now; $('#ta-out').textContent = say(S.w); if (S.w === 'Na') S.na = true; if (S.na && (S.w === 'K' || S.w === 'Li')) S.fam = true; if (S.w === 'Ar') S.ar = true; update(); });
  ask(host, '#ta-out', 'a', 'fam', () => { S.ans = true; }, '再想想：同一直行的元素，像一家人一樣個性相似。', update);
  update();
  return () => L.stop();
}

/* ========== 6-5 拼分子、寫化學式 ========== */
const RECIPE = {      // 原子座標（單位＝半徑），第一個是中心
  O2: ['氧氣', 'O₂', '元素', [['O', -0.8, 0], ['O', 0.8, 0]]], O3: ['臭氧', 'O₃', '元素', [['O', 0, -0.5], ['O', -1.3, 0.5], ['O', 1.3, 0.5]]], H2: ['氫氣', 'H₂', '元素', [['H', -0.65, 0], ['H', 0.65, 0]]], N2: ['氮氣', 'N₂', '元素', [['N', -0.8, 0], ['N', 0.8, 0]]],
  H2O: ['水', 'H₂O', '化合物', [['O', 0, -0.2], ['H', -1.05, 0.65], ['H', 1.05, 0.65]]], H2O2: ['過氧化氫', 'H₂O₂', '化合物', [['O', -0.75, 0], ['O', 0.75, 0], ['H', -1.6, 0.85], ['H', 1.6, -0.85]]], CO: ['一氧化碳', 'CO', '化合物', [['C', -0.8, 0], ['O', 0.8, 0]]], CO2: ['二氧化碳', 'CO₂', '化合物', [['C', 0, 0], ['O', -1.55, 0], ['O', 1.55, 0]]], NH3: ['氨', 'NH₃', '化合物', [['N', 0, -0.2], ['H', -1.2, 0.35], ['H', 1.2, 0.35], ['H', 0, 1.1]]], CH4: ['甲烷', 'CH₄', '化合物', [['C', 0, 0], ['H', 0, -1.3], ['H', -1.25, 0.35], ['H', 1.25, 0.35], ['H', 0, 1.3]]]
};
const keyOf = c => ['C', 'N', 'H', 'O'].map(e => c[e] ? e + (c[e] > 1 ? c[e] : '') : '').join('');
const MO_MISSIONS = [
  { t: '拼出氧氣 O₂，再多放 1 個氧變成臭氧', ok: s => s.o2 && s.o3, say: 'O₂ 和 O₃ 都只有氧原子，都是元素，性質卻不同。' },
  { t: '拼出一個水分子', ok: s => s.h2o, say: '2 個氫、1 個氧，寫成 H₂O。氧只有 1 個，1 不用寫。' },
  { t: '拼出二氧化碳，把分子數調成 3 個', ok: s => s.co2, say: '寫成 3CO₂：3 個分子，共有 3 個碳原子、6 個氧原子。' },
  { t: '拼出甲烷或氨', ok: s => s.big, say: '右下角的數字，就是這種原子在一個分子裡的個數。' },
  { t: '回答：氯化鈉的化學式，哪一個寫對了？', ok: s => s.ans, say: '金屬 Na 寫前面，非金屬 Cl 寫後面，大小寫也要對。' }
];
function moleDemo(host, done) {
  host.innerHTML = `
    <p>點原子把它放上拼裝台，拼對了就會出現名稱和化學式。</p>${missionHtml(MO_MISSIONS)}
    <div class="demo-stage"><canvas id="mo-cv" aria-label="分子拼裝台"></canvas></div>
    <p class="demo-out" id="mo-info"></p><p class="demo-out" aria-live="polite" id="mo-out"></p>
    ${chips('add', [['H', '＋ H 氫'], ['C', '＋ C 碳'], ['N', '＋ N 氮'], ['O', '＋ O 氧']], '放原子')}
    <div class="row-btns"><button class="btn" id="mo-clr">🗑️ 清空重拼</button></div>
    <div class="sliders"><label>分子的數量 <b id="mo-nl"></b><input type="range" id="mo-n" min="1" max="4" step="1" value="1" aria-label="分子的數量"></label></div>
    <p style="margin:10px 0 4px"><b>氯化鈉的化學式，哪一個寫對了？</b></p>
    ${chips('a', [['ClNa', 'ClNa'], ['NACL', 'NACL'], ['NaCl', 'NaCl']], '選化學式')}`;
  const W = 380, H = 250, x = pen(host.querySelector('#mo-cv'), W, H), $ = s => host.querySelector(s);
  const S = { c: {}, n: 1, o2: false, o3: false, h2o: false, co2: false, big: false, ans: false }, kit = missionKit(host, MO_MISSIONS, '#mo-out', done); let t0 = 0, now = 0;
  const rec = () => RECIPE[keyOf(S.c)], total = () => Object.values(S.c).reduce((a, b) => a + b, 0);
  function draw(t) {
    now = t; clear(x, W, H); rrect(x, 24, 214, 332, 14, 6, '#2a9446'); for (let k = 0; k < 16; k++) rrect(x, 34 + k * 20, 208, 12, 7, 2, '#3fb45c'); const R = rec();
    if (R) { const cols = S.n > 1 ? 2 : 1, rows = S.n > 2 ? 2 : 1, s = S.n === 1 ? 34 : 21, u = clamp((t - t0) / 0.5, 0, 1); for (let m = 0; m < S.n; m++) { const cx = cols === 1 ? 190 : (m === 2 && S.n === 3 ? 190 : 105 + (m % 2) * 170), cy = rows === 1 ? 108 : 58 + Math.floor(m / 2) * 96, A = R[3].map(([e, a, b], k) => [e, cx + a * s * (1 + (1 - u) * 1.4), cy + b * s * (1 + (1 - u) * 1.4) + Math.sin(t * 1.6 + m) * 2.5]); const link = k => R[1] === 'H₂O₂' ? [[0, 1], [0, 2], [1, 3]][k - 1] : [0, k]; for (let k = 1; k < A.length; k++) { const [i, j] = link(k); path(x, [A[i].slice(1), A[j].slice(1)], '#8a97a3', s * 0.24); } A.slice().reverse().forEach(([e, a, b]) => atomBall(x, e, a, b, s * (e === 'H' ? 0.56 : 0.78))); } }
    else { const L = Object.entries(S.c).flatMap(([e, n]) => Array(n).fill(e)); if (!L.length) text(x, '拼裝台是空的，先放一個原子吧！', 190, 110, 16, DIM, 'center', true); L.forEach((e, k) => atomBall(x, e, 190 + (k - (L.length - 1) / 2) * Math.min(46, 320 / L.length), 176 + Math.sin(t * 2 + k) * 2, 20)); if (L.length) text(x, L.length === 1 ? '只有一個原子，再放幾個看看' : '這樣還不是常見的分子，繼續拼或清空重來', 190, 60, 14.5, DIM, 'center', true); }
  }
  function update() {
    const k = keyOf(S.c), R = rec(); if (k === 'O2') S.o2 = true; if (k === 'O3') S.o3 = true; if (k === 'H2O') S.h2o = true; if (k === 'CO2' && S.n === 3) S.co2 = true; if (k === 'CH4' || k === 'NH3') S.big = true; $('#mo-nl').textContent = `${S.n} 個`;
    $('#mo-info').innerHTML = R ? `<b style="font-size:22px">${S.n > 1 ? S.n : ''}${R[1]}</b>　${R[0]}（${R[2]}）<br>${S.n} 個分子，共有 ${Object.entries(S.c).map(([e, n]) => `${{ H: '氫', C: '碳', N: '氮', O: '氧' }[e]}原子 <b>${n * S.n}</b> 個`).join('、')}` : total() ? `已放上：${Object.entries(S.c).map(([e, n]) => `${e} × ${n}`).join('、')}` : '提示：水＝2 個氫＋1 個氧。'; kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => { if (total() >= 6) { $('#mo-out').textContent = '✘ 拼裝台滿了，按「清空重拼」再試一次。'; return; } const e = b.dataset.add; S.c[e] = (S.c[e] || 0) + 1; t0 = prefersReduced() ? -9 : now; update(); }));
  $('#mo-clr').addEventListener('click', () => { S.c = {}; $('#mo-out').textContent = ''; update(); });
  $('#mo-n').addEventListener('input', e => { S.n = +e.target.value; update(); });
  ask(host, '#mo-out', 'a', 'NaCl', () => { S.ans = true; }, '再想想：金屬寫前面。符號的第二個字母要小寫。', update);
  update();
  return () => L.stop();
}

export const DEMOS = {
  split: { title: '物質拆拆看', fn: splitDemo },
  elem: { title: '元素檢驗台', fn: elemDemo },
  atom: { title: '組裝原子', fn: atomDemo },
  table: { title: '週期表找家族', fn: tableDemo },
  mole: { title: '拼分子、寫化學式', fn: moleDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
