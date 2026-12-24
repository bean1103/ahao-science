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

// 連續小題：答對才換下一題，答錯給提示；全部答對呼叫 fin()
function rounds(host, sel, list, opts, fin, onPick) {
  const box = host.querySelector(sel); let k = 0, msg = '';
  const show = () => {
    box.innerHTML = k >= list.length ? `<p class="demo-out">🎉 ${list.length} 題全部答對！${msg}</p>`
      : `<p style="margin:6px 0"><b>${k + 1}/${list.length}　${list[k].q}</b></p><div class="scen" role="group">${opts.map(o => `<button class="chip" data-r="${o}">${o}</button>`).join('')}</div><p class="demo-out" aria-live="polite">${msg}</p>`;
  };
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-r]'); if (!b || k >= list.length) return;
    const it = list[k], right = b.dataset.r === it.a;
    if (onPick) onPick(it, b.dataset.r, right);
    if (!right) { b.disabled = true; msg = ''; box.querySelector('.demo-out').textContent = '✘ ' + ((it.no && it.no[b.dataset.r]) || it.tip); return; }
    msg = '✔ ' + it.e; k++; show(); if (k >= list.length) fin();
  });
  show();
}
const setWait = () => prefersReduced() ? 1 : 0.07;

/* ========== 2-1 顯微鏡觀察室 ========== */
const SPEC = {
  cork: { n: '軟木栓', see: ['一格一格的小空格', '沒有細胞核', '只剩下細胞壁'] },
  onion: { n: '洋蔥表皮', see: ['像磚牆，排列整齊', '有細胞壁', '沒有葉綠體'] },
  leaf: { n: '葉的下表皮', see: ['半月形保衛細胞圍成氣孔', '周圍是表皮細胞', '保衛細胞有綠色小點'] },
  cheek: { n: '口腔皮膜', see: ['扁平、形狀不規則', '沒有細胞壁'] },
  rbc: { n: '紅血球', see: ['雙凹圓盤狀', '中央比較薄、顏色較淡'] },
  nerve: { n: '神經細胞', see: ['細長、有許多突起'] },
  muscle: { n: '肌肉細胞', see: ['細長的形狀'] }
};
const SC_MISSIONS = [
  { t: '觀察軟木栓，看看虎克看到了什麼', ok: s => s.seen.cork, say: '虎克看到的是死細胞留下的細胞壁，裡面是空的。' },
  { t: '洋蔥表皮在染色前、染色後各看一次', ok: s => s.on0 && s.on1, say: '染色後，細胞核的顏色變深，比較容易看清楚。' },
  { t: '找出葉的下表皮中，哪一種細胞有葉綠體', ok: s => s.guard, say: '保衛細胞有葉綠體；一般的表皮細胞沒有，是透明無色的。' },
  { t: '幫 5 種功能找到對的細胞', ok: s => s.match, say: '細胞的形態常和功能互相配合。' }
];
const SC_FIND = [
  { q: '運送氧氣', a: 'rbc', e: '紅血球的雙凹圓盤狀增加了表面積，適合運送氧氣。', tip: '找找看圓圓的、中間凹下去的細胞。' },
  { q: '把訊息傳到身體各處', a: 'nerve', e: '神經細胞細長、有許多突起，適合傳遞訊息。', tip: '傳訊息要拉得很長，找有許多突起的細胞。' },
  { q: '控制氣孔開閉', a: 'leaf', e: '兩個半月形的保衛細胞圍成氣孔，調節氣體進出。', tip: '氣孔在葉的表皮上。' },
  { q: '收縮產生運動', a: 'muscle', e: '肌肉細胞細長，能夠收縮，協助身體運動。', tip: '身體的哪個部分用力時會變短、變硬？' },
  { q: '保護口腔內部', a: 'cheek', e: '口腔皮膜細胞扁平，一片一片鋪在表面，能保護內部。', tip: '名字就藏著答案，它在嘴巴裡面。' }
];
function scopeDemo(host, done) {
  host.innerHTML = `
    <p>選一種玻片放到顯微鏡下，再按「滴染色液」比較前後的差別。</p>${missionHtml(SC_MISSIONS)}
    <div class="scen" role="group" aria-label="玻片標本">${Object.keys(SPEC).map(k => `<button class="chip" data-s="${k}">${SPEC[k].n}</button>`).join('')}</div>
    <div class="demo-stage" style="margin-top:8px"><canvas id="sc-cv" aria-label="顯微鏡視野裡的細胞"></canvas></div>
    <p class="demo-out" id="sc-info"></p><p class="demo-out" aria-live="polite" id="sc-out"></p>
    <div class="row-btns"><button class="btn primary" id="sc-dye" aria-pressed="false">💧 滴染色液</button></div>
    <div class="sec"><b>葉的下表皮裡，哪一種細胞有葉綠體？</b><div class="scen" id="sc-g" style="margin-top:6px"><button class="chip" data-g="ep">表皮細胞</button><button class="chip" data-g="gu">保衛細胞</button></div><p class="demo-out" aria-live="polite" id="sc-out3"></p></div>
    <div class="sec"><b>功能配對</b><p id="sc-q" style="margin:4px 0"></p><button class="btn" id="sc-it">🔬 就是現在顯微鏡下的這一種</button><p class="demo-out" aria-live="polite" id="sc-out2"></p></div>`;
  const W = 380, H = 260, x = pen(host.querySelector('#sc-cv'), W, H), $ = s => host.querySelector(s);
  const S = { s: null, dye: false, seen: {}, on0: false, on1: false, guard: false, match: false, k: 0, mix: 0 };
  const kit = missionKit(host, SC_MISSIONS, '#sc-out', done);
  const CX = 130, CY = 130, R = 118;
  const nuc = (px, py, r) => { x.globalAlpha = 0.18 + S.mix * 0.82; disc(x, px, py, r, S.mix > 0.4 ? '#27408f' : '#9fb0b8'); x.globalAlpha = 1; };
  const tint = (a, b) => S.mix > 0.4 ? b : a;
  const VIEW = {
    cork() {
      x.fillStyle = '#e9d3ac'; x.fillRect(0, 0, 260, 260);
      for (let r = -1; r < 9; r++) for (let c = -1; c < 9; c++) {
        const px = 14 + c * 33 + (r % 2 ? 16.5 : 0), py = 14 + r * 29;
        x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + Math.PI / 6; x.lineTo(px + Math.cos(a) * 18, py + Math.sin(a) * 18); } x.closePath();
        x.fillStyle = '#fbf1dc'; x.fill(); x.strokeStyle = '#94622f'; x.lineWidth = 4; x.stroke();
      }
    },
    onion() {
      x.fillStyle = tint('#f7f6ea', '#dfe6f6'); x.fillRect(0, 0, 260, 260);
      for (let r = 0; r < 7; r++) for (let c = -1; c < 4; c++) {
        const px = c * 92 + (r % 2 ? 46 : 0), py = r * 40 - 6;
        rrect(x, px + 1, py + 1, 90, 38, 5, tint('#fbfaf0', '#e9eefb'), tint('#b9b79c', '#5a6fae'), 3);
        nuc(px + 26 + (r * 17 + c * 23) % 40, py + 20, 7.5);
      }
    },
    leaf() {
      x.fillStyle = tint('#eef5e6', '#e0e8f4'); x.fillRect(0, 0, 260, 260);
      x.strokeStyle = tint('#a9bd96', '#6a7fb0'); x.lineWidth = 2.5;
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const px = c * 50 + (r % 2 ? 22 : -4), py = r * 48; x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + 18, py - 14, px + 32, py + 14, px + 50, py); x.bezierCurveTo(px + 62, py + 16, px + 38, py + 32, px + 50, py + 48); x.stroke(); nuc(px + 26, py + 26, 5); }
      [[92, 84, 0.3], [178, 150, -0.5], [84, 196, 1.1]].forEach(([px, py, a]) => {
        x.save(); x.translate(px, py); x.rotate(a);
        [-1, 1].forEach(s => {
          x.fillStyle = '#b9dd8e'; x.strokeStyle = '#4f7f35'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, -27); x.bezierCurveTo(s * 34, -28, s * 34, 28, 0, 27); x.bezierCurveTo(s * 10, 14, s * 10, -14, 0, -27); x.fill(); x.stroke();
          for (let k = 0; k < 6; k++) disc(x, s * (14 + (k % 2) * 5), -16 + k * 6.4, 3.1, '#2f8a35');
        });
        x.fillStyle = '#33473a'; x.beginPath(); x.ellipse(0, 0, 4.5, 15, 0, 0, TAU); x.fill(); x.restore();
      });
    },
    cheek() {
      x.fillStyle = tint('#f8f4ef', '#e8eef9'); x.fillRect(0, 0, 260, 260);
      [[78, 84, 40, 0.2], [166, 74, 36, 1.4], [128, 152, 42, 2.5], [204, 156, 34, 0.9], [66, 188, 33, 3.4], [160, 222, 35, 4.2]].forEach(([px, py, r, p]) => {
        x.beginPath(); for (let k = 0; k <= 9; k++) { const a = k * TAU / 9, rr = r * (0.86 + 0.16 * Math.sin(k % 9 * 2.3 + p)); x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr * 0.9); } x.closePath();
        x.fillStyle = tint('#f5e6da', '#c5d3f0'); x.fill(); x.strokeStyle = tint('#d8bfae', '#6d82bf'); x.lineWidth = 1.6; x.lineJoin = 'round'; x.stroke(); nuc(px + 2, py - 1, 8);
      });
    },
    rbc() {
      x.fillStyle = '#fdf0ea'; x.fillRect(0, 0, 260, 260);
      for (let k = 0; k < 17; k++) { const px = 34 + (k * 61) % 200, py = 30 + (k * 43 + Math.floor(k / 4) * 17) % 206; disc(x, px, py, 19, '#d6564c'); disc(x, px, py, 9.5, '#f0a79c'); }
    },
    nerve() {
      x.fillStyle = tint('#f7f3ea', '#e8edf8'); x.fillRect(0, 0, 260, 260);
      const c = tint('#d9b98a', '#7f8fcb'), cx = 82, cy = 78;
      for (let k = 0; k < 7; k++) { const a = 1.2 + k * 0.72, p1 = [cx + Math.cos(a) * 34, cy + Math.sin(a) * 34]; path(x, [[cx, cy], p1], c, 7); [-0.45, 0.4].forEach(d => path(x, [p1, [p1[0] + Math.cos(a + d) * 24, p1[1] + Math.sin(a + d) * 24]], c, 3)); }
      path(x, [[cx, cy], [122, 116], [146, 156], [188, 188], [206, 206]], c, 8); [[226, 196], [222, 222], [204, 228]].forEach(p => path(x, [[206, 206], p], c, 3.5));
      disc(x, cx, cy, 22, c); nuc(cx, cy, 9);
    },
    muscle() {
      x.fillStyle = tint('#fbeee8', '#efe9f6'); x.fillRect(0, 0, 260, 260);
      for (let k = 0; k < 9; k++) { const y = 8 + k * 29, o = (k % 2) * 40; for (let j = -1; j < 3; j++) { const px = j * 150 + o; x.fillStyle = tint('#e58f80', '#c78ab0'); x.beginPath(); x.moveTo(px, y); x.quadraticCurveTo(px + 72, y - 17, px + 144, y); x.quadraticCurveTo(px + 72, y + 17, px, y); x.fill(); x.strokeStyle = '#b05a50'; x.lineWidth = 1.4; x.stroke(); nuc(px + 72, y, 5); } }
    }
  };
  function draw() {
    S.mix += ((S.dye ? 1 : 0) - S.mix) * setWait();
    clear(x, W, H);
    x.save(); x.beginPath(); x.arc(CX, CY, R, 0, TAU); x.clip();
    if (S.s) VIEW[S.s](); else { x.fillStyle = '#eef6f6'; x.fillRect(0, 0, 260, 260); text(x, '請選一種玻片', CX, CY, 16, DIM, 'center', true); }
    x.restore(); x.strokeStyle = '#20333c'; x.lineWidth = 9; x.beginPath(); x.arc(CX, CY, R + 2, 0, TAU); x.stroke();
    if (!S.s) return;
    text(x, SPEC[S.s].n, 262, 54, 17, INK, 'left', true); text(x, S.dye ? '已染色' : '還沒染色', 262, 80, 13, S.dye ? '#27408f' : DIM, 'left', true);
    if (S.s === 'leaf') { text(x, '深色開口＝氣孔', 262, 110, 12, DIM, 'left'); text(x, '綠色小點＝', 262, 130, 12, DIM, 'left'); text(x, '葉綠體', 262, 147, 12, '#2f7a30', 'left', true); }
    if (S.dye && !['cork', 'rbc'].includes(S.s)) text(x, '深藍色＝細胞核', 262, S.s === 'leaf' ? 174 : 110, 12, '#27408f', 'left');
  }
  const say = t => { $('#sc-out').textContent = t; }, say2 = t => { $('#sc-out2').textContent = t; };
  function update() {
    host.querySelectorAll('[data-s]').forEach(b => setOn(b, b.dataset.s === S.s)); setOn($('#sc-dye'), S.dye); $('#sc-dye').textContent = S.dye ? '🧽 換一片沒染色的' : '💧 滴染色液';
    $('#sc-info').innerHTML = S.s ? `<b>${SPEC[S.s].n}</b>：${SPEC[S.s].see.join('、')}${S.dye && S.s === 'cork' ? '。死細胞裡面是空的，染色也看不到細胞核' : S.dye && S.s === 'rbc' ? '。人的成熟紅血球沒有細胞核' : ''}。<span class="small">（示意圖）</span>` : '';
    $('#sc-q').innerHTML = S.k < SC_FIND.length ? `第 ${S.k + 1}/${SC_FIND.length} 題：哪一種細胞的功能是「<b>${SC_FIND[S.k].q}</b>」？先把它放到顯微鏡下。` : '🎉 5 題全部答對！'; $('#sc-it').hidden = S.k >= SC_FIND.length;
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  const mark = () => { if (!S.s) return; S.seen[S.s] = true; if (S.s === 'onion') S[S.dye ? 'on1' : 'on0'] = true; };
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s) { S.s = b.dataset.s; say2(''); mark(); }
    else if (b.id === 'sc-dye') { if (!S.s) { say('先選一種玻片。'); return; } S.dye = !S.dye; mark(); }
    else if (b.dataset.g) { host.querySelectorAll('[data-g]').forEach(q => setOn(q, false)); if (b.dataset.g === 'gu') { setOn(b, true); S.guard = true; $('#sc-out3').textContent = '✔ 保衛細胞有葉綠體，看得到綠色小點。'; } else $('#sc-out3').textContent = ('✘ 看看「葉的下表皮」：綠色小點在哪一種細胞裡？'); }
    else if (b.id === 'sc-it') {
      const q = SC_FIND[S.k]; if (!q) return;
      if (!S.s) { say2('先在上面選一種玻片，再按這個按鈕。'); return; }
      if (S.s === q.a) { S.k++; say2('✔ ' + q.e); if (S.k === SC_FIND.length) S.match = true; } else say2('✘ ' + q.tip);
    } else return;
    update();
  });
  update();
  return () => L.stop();
}

/* ========== 2-2 組裝細胞 ========== */
const PART = {
  mem: { n: '細胞膜' }, cyt: { n: '細胞質' }, nuc: { n: '細胞核' }, mit: { n: '粒線體' },
  sv: { n: '小液胞' }, bv: { n: '大液胞' }, wall: { n: '細胞壁' }, chl: { n: '葉綠體' }
};
const CELLS = {
  ani: { n: '口腔皮膜細胞', need: ['mem', 'cyt', 'nuc', 'mit', 'sv'], no: { wall: '動物細胞沒有細胞壁', chl: '動物細胞沒有葉綠體', bv: '動物細胞的液胞比較小' } },
  oni: { n: '洋蔥表皮細胞', need: ['mem', 'cyt', 'nuc', 'mit', 'bv', 'wall'], no: { chl: '洋蔥表皮細胞沒有葉綠體', sv: '成熟植物細胞的液胞很大' } },
  leaf: { n: '葉肉細胞', need: ['mem', 'cyt', 'nuc', 'mit', 'bv', 'wall', 'chl'], no: { sv: '成熟植物細胞的液胞很大' } }
};
const CE_MISSIONS = [
  { t: '組裝口腔皮膜細胞（動物細胞）', ok: s => s.ok.ani, say: '動物細胞沒有細胞壁和葉綠體，液胞比較小。' },
  { t: '組裝洋蔥表皮細胞', ok: s => s.ok.oni, say: '洋蔥表皮細胞有細胞壁和大液胞，但是沒有葉綠體。' },
  { t: '組裝葉肉細胞', ok: s => s.ok.leaf, say: '葉肉細胞有葉綠體，也有粒線體，兩種都需要。' },
  { t: '找出 6 個構造的工作', ok: s => s.jobs, say: '每個構造都有自己的工作，合起來細胞才能活著。' }
];
const JOBS = [
  { q: '細胞的發電廠：分解養分、產生能量', a: '粒線體', e: '粒線體進行呼吸作用，產生細胞需要的能量。', tip: '動物和植物的活細胞都需要能量，所以都有它。' },
  { q: '生命中樞：含有遺傳物質', a: '細胞核', e: '細胞核含遺傳物質，控制細胞的代謝作用。', tip: '染色以後最明顯的那一個。' },
  { q: '大門：控制物質進出細胞', a: '細胞膜', e: '細胞膜區隔細胞內外，控制物質進出。', tip: '動物細胞也有這個構造，不是細胞壁喔！', no: { '細胞壁': '細胞壁負責保護和維持形狀，不負責管進出。' } },
  { q: '用光製造養分', a: '葉綠體', e: '葉綠體進行光合作用。', tip: '它是綠色的。', no: { '粒線體': '粒線體是分解養分、產生能量，不是製造養分。' } },
  { q: '倉庫：儲存水分、養分或廢物', a: '液胞', e: '成熟植物細胞的液胞很大，裝滿水分。', tip: '在成熟的植物細胞裡，它占的空間最大。' },
  { q: '由纖維素組成，保護並維持細胞形狀', a: '細胞壁', e: '細胞壁在細胞膜的外側，動物細胞沒有。', tip: '動物細胞沒有這個構造。', no: { '細胞膜': '細胞膜很薄，負責控制進出；堅韌的外牆是另一個構造。' } }
];
function cellDemo(host, done) {
  host.innerHTML = `
    <p>選一種細胞，把它需要的構造放進去，再按「檢查」。</p>${missionHtml(CE_MISSIONS)}
    <div class="scen" role="group" aria-label="要組裝的細胞">${Object.keys(CELLS).map(k => `<button class="chip" data-c="${k}">${CELLS[k].n}</button>`).join('')}</div>
    <div class="demo-stage" style="margin-top:8px"><canvas id="ce-cv" aria-label="組裝中的細胞"></canvas></div>
    <p class="demo-out" id="ce-info"></p><p class="demo-out" aria-live="polite" id="ce-out"></p>
    <div class="scen" role="group" aria-label="細胞的構造">${Object.keys(PART).map(k => `<button class="chip" data-p="${k}">${PART[k].n}</button>`).join('')}</div>
    <div class="row-btns"><button class="btn primary" id="ce-ck">✅ 檢查</button><button class="btn" id="ce-clr">↺ 清空</button></div>
    <div class="sec"><b>這是誰的工作？</b><div id="ce-q"></div></div>`;
  const W = 380, H = 260, x = pen(host.querySelector('#ce-cv'), W, H), $ = s => host.querySelector(s);
  const S = { c: 'ani', on: new Set(), ok: {}, jobs: false };
  const kit = missionKit(host, CE_MISSIONS, '#ce-out', done);
  const say = t => { $('#ce-out').textContent = t; };
  const label = (s, px, py, tx, ty, al) => { x.strokeStyle = '#5a6b78'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(px, py); x.lineTo(tx, ty); x.stroke(); disc(x, px, py, 2.4, '#33424e'); text(x, s, tx + (al === 'left' ? 4 : -4), ty, 13, INK, al, true); };
  function draw(t) {
    clear(x, W, H);
    const h = k => S.on.has(k), w = h('wall'), wob = k => prefersReduced() ? 0 : Math.sin(t * 0.8 + k) * 2.5;
    if (!S.on.size) { x.setLineDash([7, 7]); x.strokeStyle = '#a5b6c0'; x.lineWidth = 2; x.beginPath(); x.ellipse(190, 130, 104, 92, 0, 0, TAU); x.stroke(); x.setLineDash([]); text(x, `把構造放進「${CELLS[S.c].n}」`, 190, 130, 15, DIM, 'center', true); return; }
    const body = (g, fill, st, lw) => { if (w) rrect(x, 86 + g, 26 + g, 208 - g * 2, 208 - g * 2, 22, fill, st, lw); else { x.beginPath(); x.ellipse(190, 130, 104 - g, 92 - g, 0, 0, TAU); if (fill) { x.fillStyle = fill; x.fill(); } if (st) { x.strokeStyle = st; x.lineWidth = lw; x.stroke(); } } };
    if (w) body(0, '#fff', '#5d9a45', 11);
    if (h('cyt')) body(w ? 8 : 3, w ? '#e9f6dc' : '#fbe9df');
    if (h('mem')) body(w ? 9 : 1, null, '#d9843a', 3.5);
    if (h('bv')) { x.fillStyle = '#b9dff2'; x.strokeStyle = '#5ba3c8'; x.lineWidth = 2; x.beginPath(); x.ellipse(206, 140, 60, 58, 0, 0, TAU); x.fill(); x.stroke(); }
    if (h('sv')) [[228, 96, 11], [150, 176, 9]].forEach(([a, b, r], k) => { disc(x, a, b + wob(k), r, '#b9dff2'); x.strokeStyle = '#5ba3c8'; x.lineWidth = 1.6; x.beginPath(); x.arc(a, b + wob(k), r, 0, TAU); x.stroke(); });
    if (h('nuc')) { const [a, b] = w ? [124, 80] : [184, 128]; disc(x, a, b, 24, '#8a6fc4'); disc(x, a - 4, b + 3, 9, '#5f459c'); }
    if (h('mit')) (w ? [[118, 134, 0.4], [150, 212, 0], [252, 74, -0.4]] : [[128, 96, 0.5], [236, 160, -0.6], [196, 192, 0]]).forEach(([a, b, r], k) => { x.save(); x.translate(a, b + wob(k + 3)); x.rotate(r); x.fillStyle = '#e8773a'; x.beginPath(); x.ellipse(0, 0, 16, 8.5, 0, 0, TAU); x.fill(); x.strokeStyle = '#fff1d8'; x.lineWidth = 2; x.beginPath(); for (let j = -10; j <= 10; j += 5) x.lineTo(j, (j / 5) % 2 ? -4 : 4); x.stroke(); x.restore(); });
    if (h('chl')) (w ? [[116, 176, 0.3], [272, 122, 1.4], [226, 212, -0.2], [198, 58, 0]] : [[136, 150, 0.3], [212, 72, -0.2]]).forEach(([a, b, r], k) => { x.save(); x.translate(a, b + wob(k + 7)); x.rotate(r); x.fillStyle = '#3f9e46'; x.beginPath(); x.ellipse(0, 0, 17, 10, 0, 0, TAU); x.fill(); x.fillStyle = '#1f6f2c'; [-8, 0, 8].forEach(j => x.fillRect(j - 2.5, -4.5, 5, 9)); x.restore(); });
    if (w) label('細胞壁', 88, 200, 74, 214, 'right');
    if (h('mem')) label('細胞膜', w ? 95 : 90, w ? 104 : 112, 74, w ? 100 : 92, 'right');
    if (h('nuc')) w ? label('細胞核', 108, 70, 74, 56, 'right') : label('細胞核', 200, 118, 306, 66, 'left');
    if (h('mit')) w ? label('粒線體', 264, 72, 306, 58, 'left') : label('粒線體', 248, 162, 306, 178, 'left');
    if (h('bv')) label('大液胞', 250, 156, 306, 168, 'left');
    if (h('sv')) label('小液胞', 234, 94, 306, 112, 'left');
    if (h('chl')) w ? label('葉綠體', 274, 122, 306, 112, 'left') : label('葉綠體', 124, 152, 74, 172, 'right');
    if (h('cyt')) w ? label('細胞質', 272, 196, 306, 216, 'left') : label('細胞質', 160, 208, 74, 224, 'right');
  }
  function update() {
    host.querySelectorAll('[data-c]').forEach(b => setOn(b, b.dataset.c === S.c)); host.querySelectorAll('[data-p]').forEach(b => setOn(b, S.on.has(b.dataset.p)));
    $('#ce-info').innerHTML = `正在組裝：<b>${CELLS[S.c].n}</b>　已放入 ${S.on.size} 種構造${S.ok[S.c] ? '　✔ 完成過' : ''}<span class="small">（示意圖）</span>`; kit.check(S); L.kick();
  }
  const L = loop(draw);
  rounds(host, '#ce-q', JOBS, ['細胞核', '細胞膜', '細胞壁', '粒線體', '葉綠體', '液胞'], () => { S.jobs = true; update(); });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) { S.c = b.dataset.c; S.on.clear(); say(''); }
    else if (b.dataset.p) { const k = b.dataset.p; S.on.has(k) ? S.on.delete(k) : S.on.add(k); if (k === 'sv') S.on.delete('bv'); if (k === 'bv') S.on.delete('sv'); }
    else if (b.id === 'ce-clr') { S.on.clear(); say(''); }
    else if (b.id === 'ce-ck') {
      const c = CELLS[S.c], bad = [...S.on].find(k => !c.need.includes(k)), miss = c.need.filter(k => !S.on.has(k));
      if (bad) say(`✘ ${c.no[bad]}，拿掉「${PART[bad].n}」試試。`);
      else if (miss.length) say(`✘ 還少 ${miss.length} 種構造。${miss.includes('mit') ? '活細胞要有能量，想想誰負責發電。' : miss.includes('mem') ? '少了控制進出的大門。' : miss.includes('wall') ? '植物細胞的外面還有一道牆。' : miss.includes('chl') ? '葉肉細胞要用光製造養分。' : '再檢查每個細胞都有的構造。'}`);
      else { S.ok[S.c] = true; say(`✔ ${c.n}組裝成功！`); }
    } else return;
    update();
  });
  update();
  return () => L.stop();
}

/* ========== 2-3 滲透與物質進出 ========== */
const SOL = {
  salt: { n: '濃食鹽水', a: '萎縮', dir: -1, dots: 40, rs: '失去水分，萎縮變小', ps: '細胞膜和細胞壁分離', tip: '外面的鹽比較濃、水比較少，水會往哪邊跑得多？' },
  iso: { n: '生理食鹽水', a: '不變', dir: 0, dots: 16, rs: '形狀不變', ps: '形狀不變', tip: '裡外的濃度差不多，進出的水一樣多。' },
  pure: { n: '純水', a: '膨脹', dir: 1, dots: 0, rs: '一直進水，最後脹破', ps: '略微膨脹，沒有破', tip: '外面沒有鹽，細胞裡比較濃，水會往哪邊跑得多？' }
};
const OS_MISSIONS = [
  { t: '濃食鹽水：先預測，再看結果', ok: s => s.done.salt, say: '水出去的比較多，細胞萎縮；植物細胞的細胞膜和細胞壁分離。' },
  { t: '生理食鹽水：先預測，再看結果', ok: s => s.done.iso, say: '水有進有出，但是一樣多，所以形狀不變。' },
  { t: '純水：先預測，再看結果', ok: s => s.done.pure, say: '水進來的比較多，紅血球會脹破，植物細胞不會。' },
  { t: '說出植物細胞在純水中不會破的原因', ok: s => s.wall, say: '植物細胞的外面有細胞壁保護。' },
  { t: '幫 6 種物質選對進細胞的路', ok: s => s.gate, say: '小分子的氧和二氧化碳直接過，葡萄糖和胺基酸找特殊蛋白質，澱粉和蛋白質過不去。' }
];
const ROAD = ['直接通過', '靠特殊蛋白質', '不能直接通過'];
const GATE = [
  { q: '氧', a: ROAD[0], k: 'o', e: '氧可以直接通過細胞膜。', tip: '它是很小的氣體分子。' },
  { q: '葡萄糖', a: ROAD[1], k: 'g', e: '葡萄糖要靠膜上的特殊蛋白質協助。', tip: '它是小分子，但是不能自己穿過去。' },
  { q: '澱粉', a: ROAD[2], k: 's', e: '澱粉分子太大，要先分解成葡萄糖。', tip: '它由很多葡萄糖接在一起，非常大。' },
  { q: '二氧化碳', a: ROAD[0], k: 'o', e: '二氧化碳可以直接通過細胞膜。', tip: '它和氧一樣是小小的氣體分子。' },
  { q: '胺基酸', a: ROAD[1], k: 'g', e: '胺基酸和葡萄糖一樣，要靠特殊蛋白質協助。', tip: '它走的路和葡萄糖一樣。' },
  { q: '蛋白質', a: ROAD[2], k: 's', e: '蛋白質是大分子，要先分解成胺基酸。', tip: '它由很多胺基酸接在一起，非常大。' }
];
function osmosisDemo(host, done) {
  host.innerHTML = `
    <p>把紅血球和植物細胞放進同一種溶液。先預測紅血球會怎麼變，再看結果。</p>${missionHtml(OS_MISSIONS)}
    <div class="scen" role="group" aria-label="溶液"><b style="align-self:center">溶液</b>${Object.keys(SOL).map(k => `<button class="chip" data-l="${k}">${SOL[k].n}</button>`).join('')}</div>
    <div class="demo-stage" style="margin-top:8px"><canvas id="os-cv" aria-label="溶液中的紅血球和植物細胞"></canvas></div>
    <div class="scen" role="group" aria-label="預測紅血球的變化"><b style="align-self:center">我預測紅血球會</b>${['萎縮', '不變', '膨脹'].map(k => `<button class="chip" data-g="${k}">${k}</button>`).join('')}</div>
    <p class="demo-out" id="os-info"></p><p class="demo-out" aria-live="polite" id="os-out"></p>
    <div class="sec"><b>放在純水裡，植物細胞為什麼不會破？</b><div class="scen" style="margin-top:6px" id="os-w"><button class="chip" data-w="0">因為有細胞核</button><button class="chip" data-w="1">因為有細胞壁</button><button class="chip" data-w="0">因為有粒線體</button></div><p class="demo-out" aria-live="polite" id="os-out2"></p></div>
    <div class="sec"><b>細胞膜大門：這種物質怎麼進細胞？</b><div class="demo-stage" style="margin-top:6px"><canvas id="os-g" aria-label="細胞膜與通道"></canvas></div><div id="os-q"></div></div>`;
  const W = 380, H = 230, GH = 130, x = pen(host.querySelector('#os-cv'), W, H), g = pen(host.querySelector('#os-g'), W, GH), $ = s => host.querySelector(s);
  const S = { l: 'iso', run: false, v: 0, done: {}, wall: false, gate: false, mv: null };
  const kit = missionKit(host, OS_MISSIONS, '#os-out', done);
  const say = t => { $('#os-out').textContent = t; };
  let clock = 0;
  const arrow = (c, x1, y1, x2, y2, w, col) => { path(c, [[x1, y1], [x2, y2]], col, w); const a = Math.atan2(y2 - y1, x2 - x1), r = 5 + w; c.fillStyle = col; c.beginPath(); c.moveTo(x2 + Math.cos(a) * r, y2 + Math.sin(a) * r); c.lineTo(x2 + Math.cos(a + 2.3) * r, y2 + Math.sin(a + 2.3) * r); c.lineTo(x2 + Math.cos(a - 2.3) * r, y2 + Math.sin(a - 2.3) * r); c.closePath(); c.fill(); };
  function draw(t) {
    clock = t; const o = SOL[S.l], goal = S.run ? o.dir : 0; S.v += (goal - S.v) * (prefersReduced() ? 1 : 0.02);
    const v = S.v; x.fillStyle = '#d8effa'; x.fillRect(0, 0, W, H);
    for (let k = 0; k < o.dots; k++) disc(x, Math.abs(Math.sin(k * 12.9898 + 4) * 43758.5 % 1) * W, 26 + Math.abs(Math.sin(k * 78.233 + 1) * 12543.7 % 1) * (H - 34), 2.6, '#7d8c98');
    text(x, `${o.n}（灰點＝鹽）`, 8, 14, 12, DIM, 'left', true);
    // 紅血球
    const burst = v > 0.9, rc = 104, cy = 118;
    if (burst) { x.strokeStyle = '#c4423a'; x.lineWidth = 5; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(rc, cy, 58, k * TAU / 6, k * TAU / 6 + 0.55); x.stroke(); } for (let k = 0; k < 16; k++) disc(x, rc + Math.cos(k * 2.4) * (14 + k * 3), cy + Math.sin(k * 2.4) * (14 + k * 3), 4, '#e58a80'); text(x, '破了！', rc, cy, 17, '#a02a22', 'center', true); }
    else {
      const r = 44 * (1 + v * 0.3); x.fillStyle = '#d6564c'; x.beginPath();
      for (let k = 0; k <= 48; k++) { const a = k * TAU / 48, rr = r * (1 + Math.max(0, -v) * 0.13 * Math.cos(a * 9)); x.lineTo(rc + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      x.closePath(); x.fill(); disc(x, rc, cy, r * lerp(0.46, 0.2, clamp(v, 0, 1)), '#ec968c');
    }
    // 植物細胞：細胞壁固定，細胞膜跟著縮
    const m = v < 0 ? 5 + -v * 24 : 5 - v * 2; rrect(x, 212, 56, 136, 124, 14, '#f4fbec', '#5d9a45', 8); rrect(x, 212 + m, 56 + m, 136 - m * 2, 124 - m * 2, 14 + Math.max(0, -v) * 22, '#d8ecbf', '#d9843a', 3); rrect(x, 230 + m * 0.9, 88 + m * 0.7, 100 - m * 1.8, 74 - m * 1.4, 20, '#a9d8ef', '#5ba3c8', 1.5); disc(x, 232 + m, 78 + m * 0.8, 9, '#8a6fc4');
    text(x, '紅血球', rc, 210, 14, INK, 'center', true); text(x, '植物細胞', 280, 210, 14, INK, 'center', true);
    // 水的進出（藍箭頭粗細＝多少）
    if (S.run && !burst) [[rc, 48], [280, 68]].forEach(([cx, r]) => { const inn = o.dir > 0 ? 6 : o.dir < 0 ? 2 : 4, out = o.dir < 0 ? 6 : o.dir > 0 ? 2 : 4, d = prefersReduced() ? 0 : Math.sin(t * 3) * 3; arrow(x, cx - 16, cy - r - 24 + d, cx - 16, cy - r + 8 + d, inn, BLUE); arrow(x, cx + 16, cy - r + 12 - d, cx + 16, cy - r - 18 - d, out, '#5aa9e0'); });
    // 細胞膜大門
    g.fillStyle = '#eef7fb'; g.fillRect(0, 0, W, GH); text(g, '細胞外', 8, 14, 12, DIM, 'left', true); text(g, '細胞內', 8, GH - 12, 12, DIM, 'left', true);
    for (let k = 0; k < 24; k++) { const px = 8 + k * 16; if (px > 252 && px < 300) continue; path(g, [[px, 56], [px, 78]], '#e3b36a', 3); disc(g, px, 53, 6, '#d9843a'); disc(g, px, 81, 6, '#d9843a'); }
    rrect(g, 252, 42, 17, 50, 8, '#7a5fc0'); rrect(g, 283, 42, 17, 50, 8, '#7a5fc0'); text(g, '特殊蛋白質', 276, 106, 12, '#5f459c', 'center', true);
    if (S.mv) {
      const u = prefersReduced() ? 1 : clamp((t - S.mv.t) / 1.6, 0, 1), way = ROAD.indexOf(S.mv.way), px = way === 1 ? 276 : 120; let py = lerp(16, 116, u);
      if (!S.mv.right || way === 2) py = u < 0.4 ? lerp(16, 38, u / 0.4) : lerp(38, 20, (u - 0.4) / 0.6);
      const kd = S.mv.it.k; if (kd === 'o') { disc(g, px - 4, py, 5, RED); disc(g, px + 4, py, 5, RED); } else if (kd === 'g') { g.fillStyle = GOLD; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(px + Math.cos(k * TAU / 6) * 7, py + Math.sin(k * TAU / 6) * 7); g.fill(); } else for (let k = 0; k < 7; k++) { g.fillStyle = GOLD; g.beginPath(); for (let j = 0; j < 6; j++) g.lineTo(px - 42 + k * 14 + Math.cos(j * TAU / 6) * 8, py + (k % 2) * 7 + Math.sin(j * TAU / 6) * 8); g.fill(); }
      text(g, S.mv.it.q, 186, 24, 14, INK, 'center', true);
    }
  }
  function update() {
    host.querySelectorAll('[data-l]').forEach(b => setOn(b, b.dataset.l === S.l));
    const o = SOL[S.l]; $('#os-info').innerHTML = S.run ? `<b>${o.n}</b>：紅血球${o.rs}；植物細胞${o.ps}。<span class="small">（箭頭越粗，移動的水越多）</span>` : `目前是<b>${o.n}</b>，請先預測。`;
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  rounds(host, '#os-q', GATE, ROAD, () => { S.gate = true; update(); }, (it, way, right) => { S.mv = { it, way, right, t: clock }; L.kick(); });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.l) { S.l = b.dataset.l; S.run = false; S.v = 0; host.querySelectorAll('[data-g]').forEach(q => setOn(q, false)); say(''); }
    else if (b.dataset.g) {
      const o = SOL[S.l]; host.querySelectorAll('[data-g]').forEach(q => setOn(q, q === b)); S.v = 0; S.run = true;
      if (b.dataset.g === o.a) { S.done[S.l] = true; say(`✔ 預測正確！紅血球${o.rs}。`); } else say(`✘ 看看結果：紅血球${o.rs}。${o.tip}想一想，再預測一次。`);
    } else if (b.dataset.w) { host.querySelectorAll('[data-w]').forEach(q => setOn(q, false)); if (b.dataset.w === '1') { setOn(b, true); S.wall = true; $('#os-out2').textContent = '✔ 細胞壁很堅韌，能撐住細胞。'; } else $('#os-out2').textContent = ('✘ 紅血球沒有的構造是哪一個？想想誰能像一道牆撐住細胞。'); }
    else return;
    update();
  });
  update();
  return () => L.stop();
}

/* ========== 2-4 層次疊疊樂 ========== */
const LEVELS = ['細胞', '組織', '器官', '器官系統', '個體'];
const STACK = {
  ani: { n: '動物', eg: ['肌肉細胞', '肌肉組織', '胃', '消化系統', '人'], order: [0, 1, 2, 3, 4], mix: [2, 4, 0, 3, 1] },
  pla: { n: '植物', eg: ['表皮細胞', '表皮組織', '葉', '', '一株植物'], order: [0, 1, 2, 4], mix: [4, 1, 3, 0, 2] }
};
const LV_MISSIONS = [
  { t: '由小到大疊出動物的 5 個層次', ok: s => s.ani, say: '動物：細胞 → 組織 → 器官 → 器官系統 → 個體。' },
  { t: '由小到大疊出植物的層次（小心多出來的那一塊）', ok: s => s.pla, say: '植物：細胞 → 組織 → 器官 → 個體，沒有器官系統。' },
  { t: '判斷 8 個例子是哪一個層次', ok: s => s.sort, say: '皮膚是器官，葉的表皮是組織，變形蟲一個細胞就是個體。' },
  { t: '分辨營養器官和生殖器官', ok: s => s.org, say: '根、莖、葉是營養器官；花、果實、種子是生殖器官。' }
];
const LV_SORT = [
  { q: '白血球', a: '細胞', e: '白血球是單一個細胞。', tip: '它只有一個，不是一群。' },
  { q: '血液', a: '組織', e: '血液由血球和血漿組成，屬於組織。', tip: '裡面有很多血球一起工作，但還不到器官。' },
  { q: '皮膚', a: '器官', e: '動物的皮膚由多種組織組成，是器官。', tip: '它由好幾種組織一起組成。' },
  { q: '葉的表皮', a: '組織', e: '葉的表皮由表皮細胞和保衛細胞組成，是組織。', tip: '它只是「葉」這個器官的一部分。' },
  { q: '變形蟲', a: '個體', e: '變形蟲是單細胞生物，能獨立生活，就是一個個體。', tip: '牠可以自己活得好好的。', no: { '細胞': '牠只有一個細胞，但是能獨立表現所有生命現象，所以算是更高的層次。' } },
  { q: '小腸', a: '器官', e: '小腸由皮膜組織、肌肉組織等組成，是器官。', tip: '它和胃、大腸合起來才是消化系統。' },
  { q: '植物的維管束', a: '組織', e: '維管束是植物的輸導組織。', tip: '它在根、莖、葉裡面負責運輸。' },
  { q: '胃、小腸、大腸等一起負責消化', a: '器官系統', e: '功能相關的器官合起來，就是消化系統。', tip: '好幾個器官合作，是哪一層？' }
];
const LV_ORG = [
  { q: '甘藷（地瓜）', a: '營養器官', e: '甘藷是根，屬於營養器官。', tip: '它長在土裡，是根。' },
  { q: '金針花', a: '生殖器官', e: '金針是花，屬於生殖器官。', tip: '名字裡就有答案。' },
  { q: '甘蔗', a: '營養器官', e: '甘蔗吃的是莖，屬於營養器官。', tip: '我們啃的是一節一節的莖。' },
  { q: '花生米', a: '生殖器官', e: '花生米是種子，屬於生殖器官。', tip: '種下去會發芽。' },
  { q: '高麗菜', a: '營養器官', e: '高麗菜吃的是葉，屬於營養器官。', tip: '一片一片的是葉子。' },
  { q: '蘋果', a: '生殖器官', e: '蘋果是果實，屬於生殖器官。', tip: '它裡面有種子，是果實。' }
];
function levelsDemo(host, done) {
  host.innerHTML = `
    <p>由小到大，一塊一塊點，把層次疊起來。</p>${missionHtml(LV_MISSIONS)}
    <div class="scen" role="group" aria-label="動物或植物"><button class="chip" data-k="ani">🐠 動物</button><button class="chip" data-k="pla">🌿 植物</button></div>
    <div class="demo-stage" style="margin-top:8px"><canvas id="lv-cv" aria-label="組成層次階梯"></canvas></div>
    <p class="demo-out" aria-live="polite" id="lv-out"></p>
    <div class="scen" id="lv-b" role="group" aria-label="層次積木"></div>
    <div class="row-btns"><button class="btn" id="lv-end" hidden>✅ 疊好了</button><button class="btn" id="lv-clr">↺ 重新疊</button></div>
    <div class="sec"><b>這是哪一個層次？</b><div id="lv-q"></div></div>
    <div class="sec"><b>植物的器官：營養還是生殖？</b><div id="lv-o"></div></div>`;
  const W = 380, H = 240, x = pen(host.querySelector('#lv-cv'), W, H), $ = s => host.querySelector(s);
  const S = { k: 'ani', got: [], ani: false, pla: false, sort: false, org: false };
  const kit = missionKit(host, LV_MISSIONS, '#lv-out', done);
  const say = t => { $('#lv-out').textContent = t; };
  const COL = ['#e4644f', '#e8a92c', '#3f9e6a', '#2f7fb8', '#7a5fc0'];
  // 每一階上面的小圖
  const pic = {
    ani: [
      (a, b) => { x.fillStyle = '#e58f80'; x.beginPath(); x.ellipse(a, b, 20, 7, 0, 0, TAU); x.fill(); disc(x, a, b, 3.5, '#6f2f3a'); },
      (a, b) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const px = a - 13 + c * 26 + (r % 2) * 6 - 3, py = b - 9 + r * 9; x.fillStyle = '#e58f80'; x.beginPath(); x.ellipse(px, py, 14, 4.5, 0, 0, TAU); x.fill(); disc(x, px, py, 2, '#6f2f3a'); } },
      (a, b) => { x.fillStyle = '#e88a7a'; x.beginPath(); x.moveTo(a - 5, b - 20); x.bezierCurveTo(a - 8, b - 4, a + 24, b - 26, a + 20, b); x.bezierCurveTo(a + 16, b + 18, a - 8, b + 14, a - 20, b + 8); x.bezierCurveTo(a - 6, b + 6, a - 10, b - 4, a - 13, b - 20); x.fill(); },
      (a, b) => { path(x, [[a, b - 24], [a, b - 12]], '#c9705f', 5); x.fillStyle = '#e88a7a'; x.beginPath(); x.ellipse(a + 5, b - 7, 12, 7, 0.4, 0, TAU); x.fill(); x.strokeStyle = '#d98a5a'; x.lineWidth = 4; x.strokeRect(a - 16, b + 3, 32, 18); path(x, [[a - 9, b + 8], [a + 9, b + 8], [a + 9, b + 12], [a - 9, b + 12], [a - 9, b + 16], [a + 9, b + 16]], '#f0b090', 3); },
      (a, b) => { disc(x, a, b - 20, 9, '#f4c58f'); rrect(x, a - 10, b - 10, 20, 20, 6, '#2f7fb8'); path(x, [[a - 5, b + 10], [a - 5, b + 22]], '#33506a', 6); path(x, [[a + 5, b + 10], [a + 5, b + 22]], '#33506a', 6); path(x, [[a - 12, b - 6], [a - 18, b + 6]], '#f4c58f', 5); path(x, [[a + 12, b - 6], [a + 18, b + 6]], '#f4c58f', 5); }],
    pla: [
      (a, b) => { rrect(x, a - 18, b - 9, 36, 18, 4, '#e6f4d4', '#6aa04f', 2.5); disc(x, a - 6, b, 3.5, '#6a559c'); },
      (a, b) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const px = a - 27 + c * 26 + (r % 2) * 7, py = b - 17 + r * 11; rrect(x, px, py, 25, 10, 2, '#e6f4d4', '#6aa04f', 1.6); disc(x, px + 9, py + 5, 1.8, '#6a559c'); } },
      (a, b) => { x.fillStyle = '#4fa855'; x.beginPath(); x.moveTo(a - 24, b + 10); x.quadraticCurveTo(a - 12, b - 24, a + 24, b - 16); x.quadraticCurveTo(a + 16, b + 18, a - 24, b + 10); x.fill(); path(x, [[a - 26, b + 12], [a + 16, b - 12]], '#2c7336', 2); },
      () => {},
      (a, b) => { path(x, [[a, b + 22], [a, b - 14]], '#4f8a3f', 4); [[-1, -2], [1, -8], [-1, 8], [1, 4]].forEach(([s, d]) => { x.fillStyle = '#4fa855'; x.beginPath(); x.ellipse(a + s * 11, b + d, 11, 5, s * -0.5, 0, TAU); x.fill(); }); for (let k = 0; k < 5; k++) disc(x, a + Math.cos(k * TAU / 5) * 6, b - 20 + Math.sin(k * TAU / 5) * 6, 4.5, '#f08aa0'); disc(x, a, b - 20, 4, '#f2c13c'); }]
  };
  function draw() {
    clear(x, W, H); const o = STACK[S.k], n = o.order.length, sw = 356 / n;
    for (let i = 0; i < n; i++) {
      const on = i < S.got.length, lv = on ? S.got[i] : -1, h = 26 + i * 24, px = 12 + i * sw, y = H - 8 - h;
      rrect(x, px + 2, y, sw - 4, h, 7, on ? COL[lv] : '#dfe8ee', on ? null : '#b4c4ce', 1.5);
      if (!on) { text(x, '?', px + sw / 2, y + h / 2, 16, '#7d8f9b', 'center', true); continue; }
      text(x, LEVELS[lv], px + sw / 2, y + 13, 14, '#fff', 'center', true); pic[S.k][lv](px + sw / 2, y - 32);
      if (h > 44) text(x, o.eg[lv], px + sw / 2, y + 33, 12, '#fff'); else text(x, o.eg[lv], px + sw / 2, y - 66, 12, DIM);
    }
  }
  const full = () => S.got.length === STACK[S.k].order.length;
  function update() {
    const o = STACK[S.k];
    host.querySelectorAll('[data-k]').forEach(b => setOn(b, b.dataset.k === S.k));
    $('#lv-b').innerHTML = o.mix.filter(i => !S.got.includes(i)).map(i => `<button class="chip" data-lv="${i}">${LEVELS[i]}</button>`).join('');
    $('#lv-end').hidden = !(S.k === 'pla' && full() && !S.pla);
    if (S.k === 'ani' && full()) S.ani = true;
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  rounds(host, '#lv-q', LV_SORT, LEVELS, () => { S.sort = true; update(); });
  rounds(host, '#lv-o', LV_ORG, ['營養器官', '生殖器官'], () => { S.org = true; update(); });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { S.k = b.dataset.k; S.got = []; say(''); }
    else if (b.dataset.lv) {
      const i = Number(b.dataset.lv), o = STACK[S.k], next = o.order[S.got.length];
      if (i === next) { S.got.push(i); say(`✔ 第 ${S.got.length} 階：${LEVELS[i]}（例如${o.eg[i]}）`); if (S.k === 'pla' && full()) say('還剩一塊「器官系統」，要放上去嗎？想好了就按「疊好了」。'); }
      else if (S.k === 'pla' && i === 3) say('✘ 植物沒有「器官系統」這個層次。');
      else say(S.got.length ? `✘ 比「${LEVELS[S.got[S.got.length - 1]]}」再大一階的是哪一個？` : '✘ 最小的層次是哪一個？');
    } else if (b.id === 'lv-end') S.pla = true;
    else if (b.id === 'lv-clr') { S.got = []; say(''); }
    else return;
    update();
  });
  update();
  return () => L.stop();
}

export const DEMOS = {
  scope: { title: '顯微鏡觀察室', fn: scopeDemo },
  cell: { title: '組裝細胞', fn: cellDemo },
  osmosis: { title: '滲透與細胞膜大門', fn: osmosisDemo },
  levels: { title: '層次疊疊樂', fn: levelsDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
