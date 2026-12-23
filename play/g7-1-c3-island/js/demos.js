// 動手玩：四個小互動（純 Canvas，不需要 WebGL）
// 每個 demo(host, done) 把畫面畫進 host；學生完成主要操作時呼叫 done()；回傳 cleanup()。
import { esc } from './store.js';

const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const ink = () => css('--ink') || '#222';
// 手機上畫布會縮小，字要放大才看得清楚
const big = cv => (cv.clientWidth && cv.clientWidth < 480 ? 2 : 1);
const fs = (cv, px) => Math.round(px * big(cv));
const mix = (a, b, t) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join('');
};
function gradient(stops, t) {      // stops: [[0,'#hex'],[0.3,'#hex'],...]
  for (let k = 1; k < stops.length; k++) if (t <= stops[k][0]) {
    const [t0, c0] = stops[k - 1], [t1, c1] = stops[k];
    return mix(c0, c1, (t - t0) / (t1 - t0));
  }
  return stops[stops.length - 1][1];
}
function tube(x, cx, top, h, w, liquid, fill) {
  x.save();
  x.fillStyle = liquid;
  const ly = top + h * (1 - fill);
  x.beginPath(); x.moveTo(cx - w / 2, ly); x.lineTo(cx - w / 2, top + h - w / 2); x.arc(cx, top + h - w / 2, w / 2, Math.PI, 0, true); x.lineTo(cx + w / 2, ly); x.closePath(); x.fill();
  x.strokeStyle = ink(); x.lineWidth = 2.5;
  x.beginPath(); x.moveTo(cx - w / 2, top); x.lineTo(cx - w / 2, top + h - w / 2); x.arc(cx, top + h - w / 2, w / 2, Math.PI, 0, true); x.lineTo(cx + w / 2, top); x.stroke();
  x.beginPath(); x.moveTo(cx - w / 2 - 5, top); x.lineTo(cx + w / 2 + 5, top); x.stroke();
  x.restore();
}

/* ========== 3-1 養分檢測實驗（碘液、本氏液） ========== */
const FOODS = [
  { id: 'bun', n: '饅頭泥', icon: '🥟', starch: true, glu: false, base: '#f3ede0' },
  { id: 'glu', n: '葡萄糖液', icon: '🧪', starch: false, glu: true, base: '#f4f6f8' },
  { id: 'honey', n: '蜂蜜水', icon: '🍯', starch: false, glu: true, base: '#f6e7b8' },
  { id: 'egg', n: '蛋白液', icon: '🥚', starch: false, glu: false, base: '#f2f0e0' },
  { id: 'water', n: '開水', icon: '💧', starch: false, glu: false, base: '#eef6fb' }
];
const BENEDICT = [[0, '#3f7fd8'], [0.3, '#3fa46a'], [0.5, '#d8c43a'], [0.72, '#e08a2a'], [1, '#b8452a']];
function nutrient(host, done) {
  host.innerHTML = `
    <p>選一種食物、一種試劑，按「加進去」。本氏液記得要不要<strong>隔水加熱</strong>？把每種食物都用碘液和本氏液（有加熱）測過一次，表格填滿就完成。</p>
    <div class="scen" id="n-food" role="group" aria-label="選食物">${FOODS.map((f, k) => `<button class="chip ${k ? '' : 'on'}" data-f="${f.id}">${f.icon} ${f.n}</button>`).join('')}</div>
    <div class="scen" id="n-rea" role="group" aria-label="選試劑" style="margin-top:6px">
      <button class="chip on" data-r="iodine">🟤 碘液</button><button class="chip" data-r="ben">🔵 本氏液</button>
      <label class="chip" style="display:inline-flex;align-items:center;gap:6px"><input type="checkbox" id="n-heat" style="width:22px;height:22px"> 隔水加熱</label></div>
    <div class="demo-stage"><canvas width="640" height="300" aria-label="試管檢測畫面"></canvas></div>
    <div class="row-btns"><button class="btn primary bigbtn" id="n-go">💧 加進去</button></div>
    <p class="demo-out" aria-live="polite" id="n-out"></p>
    <table class="demo-table"><thead><tr><th>食物</th><th>＋碘液</th><th>＋本氏液（隔水加熱）</th><th>含有</th></tr></thead><tbody id="n-body"></tbody></table>`;
  const cv = host.querySelector('canvas'), x = cv.getContext('2d'), out = host.querySelector('#n-out');
  let food = FOODS[0], rea = 'iodine', anim = null, raf = 0;
  const res = {};      // res[food][iodine|ben] = '藍黑色' ...
  function liquid(f, r, heat, t) {
    if (r === 'iodine') return f.starch ? mix('#b98a3a', '#1f2347', t) : '#b98a3a';
    if (!heat) return '#3f7fd8';
    return f.glu ? gradient(BENEDICT, t) : '#3f7fd8';
  }
  function draw(t = 1) {
    const W = cv.width, H = cv.height;
    x.clearRect(0, 0, W, H);
    const heat = host.querySelector('#n-heat').checked, a = anim;
    // 燒杯（隔水加熱）
    if (rea === 'ben' && heat) {
      x.fillStyle = 'rgba(120,190,230,.35)'; x.fillRect(250, 120, 140, 140);
      x.strokeStyle = ink(); x.lineWidth = 2.5; x.strokeRect(250, 90, 140, 170);
      for (let k = 0; k < 7; k++) { const bx = 262 + ((k * 37 + (a ? a.t * 90 : 0)) % 118), by = 250 - ((k * 53 + (a ? a.t * 160 : 0)) % 120); x.beginPath(); x.arc(bx, by, 4, 0, 6.28); x.strokeStyle = 'rgba(255,255,255,.9)'; x.stroke(); }
      x.fillStyle = '#e8553a'; x.beginPath(); x.moveTo(300, 290); x.quadraticCurveTo(320, 262, 340, 290); x.fill();
      if (big(cv) === 1) { x.fillStyle = ink(); x.font = `${fs(cv, 13)}px sans-serif`; x.textAlign = 'left'; x.fillText('熱水', 396, 140); }
    }
    const col = a ? liquid(a.f, a.r, a.heat, a.t) : food.base;
    tube(x, 320, 50, 200, 44, col, 0.55);
    x.font = `${fs(cv, 42)}px sans-serif`; x.textAlign = 'center'; x.fillText(food.icon, 140, 150);
    x.fillStyle = ink(); x.font = `bold ${fs(cv, 16)}px sans-serif`; x.fillText(food.n, 140, 190);
    x.font = `${fs(cv, 15)}px sans-serif`;
    x.fillText(rea === 'iodine' ? '碘液（黃褐色）' : '本氏液（藍色）', 515, 160);
    x.fillStyle = rea === 'iodine' ? '#b98a3a' : '#3f7fd8'; x.beginPath(); x.arc(515, 110, 16, 0, 6.28); x.fill();
    if (a && a.t >= 1) { x.fillStyle = ink(); x.font = `bold ${fs(cv, 16)}px sans-serif`; x.fillText('結果：' + a.word, 320, fs(cv, 16) + 6); }
  }
  function word(f, r, heat) {
    if (r === 'iodine') return f.starch ? '藍黑色' : '黃褐色（不變）';
    if (!heat) return '藍色（沒加熱，不反應）';
    return f.glu ? '磚紅色' : '藍色（不變）';
  }
  function table() {
    host.querySelector('#n-body').innerHTML = FOODS.map(f => {
      const r = res[f.id] || {}, both = r.iodine && r.ben;
      const has = both ? [f.starch && '澱粉', f.glu && '葡萄糖'].filter(Boolean).join('、') || '都沒有' : '';
      return `<tr><td>${f.icon} ${f.n}</td><td>${r.iodine || '—'}</td><td>${r.ben || '—'}</td><td>${has || '?'}</td></tr>`;
    }).join('');
  }
  function go() {
    if (anim && anim.t < 1) return;
    const heat = host.querySelector('#n-heat').checked;
    anim = { f: food, r: rea, heat, t: 0, word: word(food, rea, heat) };
    const t0 = performance.now(), dur = rea === 'ben' && heat ? 2600 : 1200;
    out.textContent = rea === 'ben' && heat ? '隔水加熱中……' : '滴入試劑……';
    cancelAnimationFrame(raf);
    const step = now => {
      anim.t = Math.min(1, (now - t0) / dur); draw();
      if (anim.t < 1) { raf = requestAnimationFrame(step); return; }
      if (rea === 'iodine') {
        (res[food.id] = res[food.id] || {}).iodine = anim.word;
        out.textContent = food.starch ? `${food.n}遇碘液變成藍黑色 → 含有澱粉！` : `${food.n}遇碘液還是黃褐色 → 沒有澱粉。`;
      } else if (!heat) {
        out.textContent = '😮 本氏液還是藍色。本氏液要「隔水加熱」才會和葡萄糖反應，勾選「隔水加熱」再試一次。';
      } else {
        (res[food.id] = res[food.id] || {}).ben = anim.word;
        out.textContent = food.glu ? `${food.n}加本氏液隔水加熱，藍 → 綠 → 黃 → 橙 → 磚紅色 → 含有葡萄糖！` : `${food.n}加熱後本氏液還是藍色 → 沒有葡萄糖。`;
      }
      table();
      if (FOODS.every(f => res[f.id] && res[f.id].iodine && res[f.id].ben)) { out.textContent += '　🎉 表格填滿了！饅頭有澱粉；葡萄糖液和蜂蜜水有葡萄糖；蛋白液和開水兩種都沒有。'; done(); }
    };
    raf = requestAnimationFrame(step);
  }
  host.querySelector('#n-food').addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    food = FOODS.find(f => f.id === b.dataset.f); anim = null;
    host.querySelectorAll('#n-food .chip').forEach(c => c.classList.toggle('on', c === b)); draw();
  });
  host.querySelector('#n-rea').addEventListener('click', e => {
    const b = e.target.closest('[data-r]'); if (!b) return;
    rea = b.dataset.r; anim = null;
    host.querySelectorAll('#n-rea [data-r]').forEach(c => c.classList.toggle('on', c === b)); draw();
  });
  host.querySelector('#n-heat').addEventListener('change', () => { anim = null; draw(); });
  host.querySelector('#n-go').addEventListener('click', go);
  table(); draw();
  return () => cancelAnimationFrame(raf);
}

/* ========== 3-2 酵素與溫度（梅花盤碘液檢測） ========== */
function activity(T, boiled) {
  if (boiled || T >= 70) return 0;
  const a = Math.exp(-((T - 37) ** 2) / (2 * 11 ** 2));
  return T > 50 ? a * Math.max(0, (70 - T) / 20) : a;
}
function enzyme(host, done) {
  host.innerHTML = `
    <p>試管裡是澱粉液，加入唾液（含澱粉酶）後，每 1 分鐘取一滴滴到梅花盤的碘液裡。<strong>藍黑色</strong>表示還有澱粉，變回<strong>黃褐色</strong>表示澱粉被分解完了。試試不同溫度，至少做 3 種，其中一種要 60℃ 以上。<span class="mark">數值為示意</span></p>
    <div class="sliders"><label>溫度 <b id="e-tv">37</b>℃ <input type="range" id="e-t" min="0" max="90" step="1" value="37" aria-label="溫度"></label>
      <label><input type="checkbox" id="e-boil" style="width:22px;height:22px"> 唾液先煮沸，再冷卻到這個溫度</label></div>
    <div class="demo-stage"><canvas width="640" height="300" aria-label="梅花盤與活性圖"></canvas></div>
    <div class="row-btns"><button class="btn primary bigbtn" id="e-go">🧪 加入唾液，開始計時</button></div>
    <p class="demo-out" aria-live="polite" id="e-out"></p>
    <table class="demo-table"><thead><tr><th>溫度</th><th>處理</th><th>澱粉分解完的時間</th></tr></thead><tbody id="e-body"><tr><td colspan="3" class="small">還沒有紀錄</td></tr></tbody></table>`;
  const cv = host.querySelector('canvas'), x = cv.getContext('2d'), out = host.querySelector('#e-out');
  const sl = host.querySelector('#e-t'), boilBox = host.querySelector('#e-boil');
  let wells = [], timer = 0, running = false;
  const runs = [];
  function drawPlate() {
    const W = cv.width, H = cv.height;
    x.clearRect(0, 0, W, H);
    x.fillStyle = '#f7f7f2'; x.strokeStyle = ink(); x.lineWidth = 2;
    x.beginPath(); x.roundRect ? x.roundRect(16, 40, 330, 150, 18) : x.rect(16, 40, 330, 150); x.fill(); x.stroke();
    for (let k = 0; k < 10; k++) {
      const cx = 50 + (k % 5) * 64, cy = 82 + Math.floor(k / 5) * 66;
      x.fillStyle = '#e4e2d8'; x.beginPath(); x.arc(cx, cy, 24, 0, 6.28); x.fill();
      if (wells[k] != null) { x.fillStyle = mix('#c79a3a', '#1f2347', wells[k]); x.beginPath(); x.arc(cx, cy, 19, 0, 6.28); x.fill(); }
      x.fillStyle = ink(); x.font = `${fs(cv, 12)}px sans-serif`; x.textAlign = 'center'; x.fillText(`${k + 1}分`, cx, cy + 38);
    }
    x.font = `bold ${fs(cv, 15)}px sans-serif`; x.textAlign = 'left'; x.fillText('梅花盤（每格先滴碘液）', 20, 26);
    // 右邊：活性與溫度
    const L = 390, R = 620, T = 40, B = 230;
    x.strokeStyle = 'rgba(128,128,128,.5)'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(L, T); x.lineTo(L, B); x.lineTo(R, B); x.stroke();
    x.fillStyle = ink(); x.font = `${fs(cv, 12)}px sans-serif`; x.textAlign = 'center';
    for (let t = 0; t <= 90; t += 30) x.fillText(`${t}℃`, L + t / 90 * (R - L), B + 16);
    x.fillText('酵素活性', (L + R) / 2, T - 8);
    runs.forEach(r => {
      const px = L + r.T / 90 * (R - L), py = B - activity(r.T, r.boil) * (B - T - 10);
      x.fillStyle = r.boil ? '#888' : '#d9572b'; x.beginPath(); x.arc(px, py, 6, 0, 6.28); x.fill();
    });
    if (runs.filter(r => !r.boil).length >= 3) {
      x.strokeStyle = 'rgba(217,87,43,.5)'; x.setLineDash([5, 4]); x.beginPath();
      for (let t = 0; t <= 90; t++) { const px = L + t / 90 * (R - L), py = B - activity(t) * (B - T - 10); t ? x.lineTo(px, py) : x.moveTo(px, py); }
      x.stroke(); x.setLineDash([]);
    }
    x.fillStyle = ink(); x.font = `bold ${fs(cv, 14)}px sans-serif`; x.textAlign = 'left';
    x.fillText(`溫度 ${sl.value}℃${boilBox.checked ? '（唾液煮沸過）' : ''}`, 20, 230);
  }
  function go() {
    if (running) return;
    const T = Number(sl.value), boil = boilBox.checked, a = activity(T, boil);
    wells = []; running = true; let S = 1, m = 0, gone = 0;
    out.textContent = '反應中……每 1 分鐘取一滴到碘液裡。';
    const tick = () => {
      S = Math.max(0, S - a * 0.34);
      wells[m] = S; m++;
      if (!gone && S <= 0.02) gone = m;
      drawPlate();
      if (m < 10 && !(gone && m >= gone + 1)) { timer = setTimeout(tick, 450); return; }
      running = false;
      runs.push({ T, boil, gone });
      host.querySelector('#e-body').innerHTML = runs.map(r => `<tr><td>${r.T}℃</td><td>${r.boil ? '煮沸過' : '—'}</td><td>${r.gone ? `第 ${r.gone} 分鐘` : '10 分鐘後還有澱粉'}</td></tr>`).join('');
      out.textContent = boil ? '唾液煮沸過，酵素已被高溫破壞，冷卻後也不能恢復，澱粉一直沒被分解。'
        : T >= 60 ? `${T}℃ 太熱了，酵素被破壞，澱粉幾乎沒被分解。`
        : T <= 15 ? `${T}℃ 太冷，酵素活性很低，分解得很慢；回到 37℃ 活性就會恢復。`
        : gone ? `${T}℃ 時第 ${gone} 分鐘澱粉就分解完了${Math.abs(T - 37) <= 5 ? '，接近體溫 37℃ 最快！' : '。'}` : `${T}℃ 時分解得比較慢。`;
      drawPlate();
      const temps = new Set(runs.map(r => r.T + (r.boil ? 'b' : '')));
      if (temps.size >= 3 && runs.some(r => r.T >= 60 || r.boil)) { out.textContent += '　🎉 完成！溫度太高會破壞酵素，人體酵素在 37℃ 左右最活躍。'; done(); }
    };
    timer = setTimeout(tick, 300);
  }
  sl.addEventListener('input', () => { host.querySelector('#e-tv').textContent = sl.value; if (!running) { wells = []; drawPlate(); } });
  boilBox.addEventListener('change', () => { if (!running) { wells = []; drawPlate(); } });
  host.querySelector('#e-go').addEventListener('click', go);
  drawPlate();
  return () => clearTimeout(timer);
}

/* ========== 3-3 葉片遮光實驗（排步驟） ========== */
const LEAF_STEPS = [
  { id: 'dark', t: '🌑 把盆栽放在暗處一天', why: '讓葉片原本的澱粉被用掉，之後測到的澱粉才是新做出來的。' },
  { id: 'foil', t: '🧻 用鋁箔紙遮住葉片的一部分', why: '遮住的部分照不到光，可以和照光的部分比較（對照）。' },
  { id: 'sun', t: '☀️ 照光數小時', why: '照到光的部分進行光合作用，做出葡萄糖，再變成澱粉存起來。' },
  { id: 'alc', t: '🔥 摘下葉片，放進酒精隔水加熱', why: '酒精能溶出葉綠素，葉片變白，顏色才看得清楚；酒精易燃，所以要隔水加熱。' },
  { id: 'iod', t: '💧 用清水沖洗後，滴加碘液', why: '照光的部分有澱粉，變成藍黑色；遮光的部分沒有澱粉，維持黃褐色。' }
];
function leaf(host, done) {
  host.innerHTML = `
    <p>阿豪老師把實驗步驟打亂了！依照正確順序點按步驟，看看葉片怎麼變化。</p>
    <div class="demo-stage"><canvas width="640" height="280" aria-label="葉片實驗畫面"></canvas></div>
    <div class="opts" id="l-steps"></div>
    <p class="demo-out" aria-live="polite" id="l-out"></p>
    <div class="row-btns"><button class="btn" id="l-reset">↺ 重來</button><button class="btn" id="l-skip" hidden>🤔 如果沒有先放暗處呢？</button></div>`;
  const cv = host.querySelector('canvas'), x = cv.getContext('2d'), out = host.querySelector('#l-out');
  let doneIds = [], skipDark = false;
  function leafPath(cx, cy, s) {
    x.beginPath(); x.moveTo(cx - 120 * s, cy);
    x.bezierCurveTo(cx - 60 * s, cy - 90 * s, cx + 80 * s, cy - 80 * s, cx + 130 * s, cy);
    x.bezierCurveTo(cx + 80 * s, cy + 80 * s, cx - 60 * s, cy + 90 * s, cx - 120 * s, cy); x.closePath();
  }
  function draw() {
    const W = cv.width, H = cv.height, has = id => doneIds.includes(id);
    x.clearRect(0, 0, W, H);
    const cx = 300, cy = 145;
    const pale = has('alc'), iod = has('iod');
    const lightCol = iod ? (has('sun') ? '#1f2347' : '#c79a3a') : pale ? '#f1f0d6' : (has('dark') && !has('sun') ? '#4f8a4a' : '#4caf50');
    const shadeCol = iod ? (skipDark ? '#1f2347' : '#c79a3a') : pale ? '#f1f0d6' : '#4caf50';
    if (iod && skipDark) { /* 沒去澱粉：整片都有澱粉 */ }
    x.save(); leafPath(cx, cy, 1); x.clip();
    x.fillStyle = iod && skipDark ? '#1f2347' : lightCol; x.fillRect(0, 0, W, H);
    if (has('foil')) { x.fillStyle = shadeCol; x.fillRect(cx - 10, 0, 70, H); }
    x.restore();
    x.strokeStyle = ink(); x.lineWidth = 2.5; leafPath(cx, cy, 1); x.stroke();
    x.beginPath(); x.moveTo(cx - 120, cy); x.lineTo(cx + 125, cy); x.strokeStyle = 'rgba(0,0,0,.25)'; x.stroke();
    if (has('foil') && !pale) { x.fillStyle = 'rgba(200,205,215,.92)'; x.fillRect(cx - 10, cy - 78, 70, 156); x.strokeStyle = '#8a8f99'; x.strokeRect(cx - 10, cy - 78, 70, 156); x.fillStyle = '#555'; x.font = `${fs(cv, 13)}px sans-serif`; x.textAlign = 'center'; x.fillText('鋁箔', cx + 25, cy + 4); }
    if (has('sun') && !pale) { x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(560, 50, 28, 0, 6.28); x.fill(); x.strokeStyle = '#ffb000'; for (let k = 0; k < 8; k++) { const a = k * 0.785; x.beginPath(); x.moveTo(560 + Math.cos(a) * 34, 50 + Math.sin(a) * 34); x.lineTo(560 + Math.cos(a) * 46, 50 + Math.sin(a) * 46); x.stroke(); } }
    if (has('dark') && !has('sun')) { x.fillStyle = ink(); x.font = `${fs(cv, 26)}px sans-serif`; x.textAlign = 'center'; x.fillText('🌑', 560, 60); }
    if (iod) {
      x.fillStyle = ink(); x.font = `bold ${fs(cv, 15)}px sans-serif`; x.textAlign = 'left';
      x.fillText('藍黑色＝有澱粉', 46, 258); x.fillText('黃褐色＝沒有澱粉', 356, 258);
      x.fillStyle = '#1f2347'; x.fillRect(20, 238, 20, 20); x.fillStyle = '#c79a3a'; x.fillRect(330, 238, 20, 20);
    }
  }
  function render() {
    const left = LEAF_STEPS.filter(s => !doneIds.includes(s.id));
    const order = [3, 0, 4, 2, 1].map(i => LEAF_STEPS[i]).filter(s => left.includes(s));
    host.querySelector('#l-steps').innerHTML = order.map(s => `<button class="btn" data-s="${s.id}">${s.t}</button>`).join('') +
      (doneIds.length ? `<ol class="small" style="grid-column:1/-1;margin:4px 0 0">${doneIds.map(id => `<li>${LEAF_STEPS.find(s => s.id === id).t}</li>`).join('')}</ol>` : '');
    draw();
  }
  host.querySelector('#l-steps').addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    const want = LEAF_STEPS[doneIds.length];
    if (b.dataset.s !== want.id) {
      const pick = LEAF_STEPS.find(s => s.id === b.dataset.s);
      out.textContent = `✘ 還不是「${pick.t.slice(2)}」的時候。想一想：${doneIds.length === 0 ? '實驗開始前，葉子裡原本就有澱粉嗎？' : doneIds.length === 1 ? '要比較有光和沒光，得先做什麼？' : doneIds.length === 2 ? '遮好以後，要給葉子什麼？' : doneIds.length === 3 ? '綠色的葉子滴碘液，看得出顏色嗎？' : '最後用什麼檢測澱粉？'}`;
      return;
    }
    doneIds.push(want.id);
    out.textContent = `✔ ${want.t.slice(2)}：${want.why}`;
    render();
    if (doneIds.length === LEAF_STEPS.length) {
      out.textContent += '　🎉 結論：光合作用需要光，並且會產生澱粉。';
      host.querySelector('#l-skip').hidden = false; done();
    }
  });
  host.querySelector('#l-reset').addEventListener('click', () => { doneIds = []; skipDark = false; out.textContent = ''; host.querySelector('#l-skip').hidden = true; render(); });
  host.querySelector('#l-skip').addEventListener('click', () => {
    skipDark = !skipDark; draw();
    out.textContent = skipDark ? '如果沒先放暗處，葉片原本就有澱粉，連鋁箔遮住的地方也變藍黑色，就分不出澱粉是不是照光才做出來的。所以「放暗處一天」不能省！' : '回到正確做法的結果：只有照光的部分變藍黑色。';
  });
  render();
  return () => {};
}

/* ========== 3-4 消化道旅程 ========== */
const STATIONS = ['口腔', '食道', '胃', '小腸', '大腸'];
const MEALS = [
  { id: 'rice', n: '白飯', icon: '🍚', what: '澱粉', end: '葡萄糖', col: '#e0a43a', steps: [
    [true, 8, '牙齒把飯咬碎，唾液中的澱粉酶開始把一部分澱粉分解。'],
    [false, 8, '食道靠蠕動把食物往下送，不進行消化。'],
    [false, 8, '胃液的酵素分解蛋白質，對澱粉沒有作用。'],
    [true, 1, '胰液和腸液的酵素把澱粉分解成葡萄糖，由小腸絨毛吸收進血液。'],
    [false, 1, '大腸主要吸收水分，沒被消化的殘渣變成糞便。']] },
  { id: 'egg', n: '荷包蛋', icon: '🍳', what: '蛋白質', end: '胺基酸', col: '#d9572b', steps: [
    [false, 14, '牙齒咬碎蛋，但唾液不能分解蛋白質。'],
    [false, 14, '食道靠蠕動把食物往下送，不進行消化。'],
    [true, 6, '胃液含蛋白酶和鹽酸，蛋白質在胃開始被分解。'],
    [true, 1, '胰液和腸液繼續把蛋白質分解成胺基酸，由小腸吸收。'],
    [false, 1, '大腸主要吸收水分，沒被消化的殘渣變成糞便。']] },
  { id: 'fat', n: '肥肉', icon: '🥓', what: '脂質', end: '脂肪酸＋甘油', col: '#c2a12a', steps: [
    [false, 14, '牙齒咬碎肥肉，唾液不能分解脂質。'],
    [false, 14, '食道靠蠕動把食物往下送，不進行消化。'],
    [false, 14, '胃液不能分解脂質，油還是大大一塊。'],
    [true, 1, '膽汁（不含酵素）先把油乳化成小油滴，胰液和腸液的酵素再把脂質分解成脂肪酸和甘油，由小腸吸收。'],
    [false, 1, '大腸主要吸收水分，沒被消化的殘渣變成糞便。']] }
];
function digest(host, done) {
  host.innerHTML = `
    <p>選一樣食物，跟著它從口腔滑到大腸。每到一站先猜：<strong>這個養分會在這裡被分解嗎？</strong>三樣食物都走完就完成。</p>
    <div class="scen" id="d-meal" role="group" aria-label="選食物">${MEALS.map(m => `<button class="chip" data-m="${m.id}">${m.icon} ${m.n}（${m.what}）</button>`).join('')}</div>
    <div class="demo-stage"><canvas width="640" height="320" aria-label="消化道旅程畫面"></canvas></div>
    <div class="row-btns" id="d-ask"></div>
    <p class="demo-out" aria-live="polite" id="d-out">先選一樣食物。</p>`;
  const cv = host.querySelector('canvas'), x = cv.getContext('2d'), out = host.querySelector('#d-out'), ask = host.querySelector('#d-ask');
  let meal = null, st = -1, len = 0, finished = {};
  const SX = [70, 180, 300, 430, 560];
  function draw() {
    const W = cv.width, H = cv.height;
    x.clearRect(0, 0, W, H);
    // 消化道
    x.strokeStyle = 'rgba(194,65,107,.35)'; x.lineWidth = 26; x.lineCap = 'round';
    x.beginPath(); x.moveTo(SX[0], 80); SX.forEach(sx => x.lineTo(sx, 80)); x.stroke();
    x.lineCap = 'butt';
    const rr = 26 * big(cv), narrowCv = big(cv) > 1;
    STATIONS.forEach((n, k) => {
      x.fillStyle = k === st ? '#c2416b' : k < st ? '#e7a3b8' : '#f4d9e2';
      x.beginPath(); x.arc(SX[k], 80, rr, 0, 6.28); x.fill();
      x.fillStyle = k === st ? '#fff' : '#5a2236'; x.font = `bold ${fs(cv, 15)}px sans-serif`; x.textAlign = 'center'; x.fillText(n, SX[k], 80 + fs(cv, 5));
    });
    x.fillStyle = ink(); x.font = `${fs(cv, 13)}px sans-serif`; x.textAlign = 'center';
    const gy = 80 + rr + fs(cv, 18);
    x.fillText('唾腺', SX[0], gy); x.fillText('胃腺', SX[2], gy); x.fillText(narrowCv ? '肝、胰、腸腺' : '肝臟（膽汁）、胰臟、腸腺', SX[3], gy);
    if (!meal) return;
    if (st >= 0) { x.font = `${fs(cv, 30)}px sans-serif`; x.fillText(meal.icon, SX[st], 80 - rr - 4); }
    // 分子珠子
    x.textAlign = 'left'; x.font = `bold ${fs(cv, 14)}px sans-serif`; x.fillStyle = ink();
    const ty = gy + fs(cv, 26);
    x.fillText(`${meal.what}的樣子：`, 20, ty);
    const beads = 14, per = Math.max(1, len);
    let bx = 30, by = ty + fs(cv, 20);
    for (let k = 0; k < beads; k++) {
      x.fillStyle = meal.col; x.beginPath(); x.arc(bx, by, 9, 0, 6.28); x.fill();
      if ((k + 1) % per === 0 && k < beads - 1) bx += 22; else if (k < beads - 1) { x.strokeStyle = meal.col; x.lineWidth = 4; x.beginPath(); x.moveTo(bx + 9, by); x.lineTo(bx + 13, by); x.stroke(); }
      bx += 22;
    }
    x.fillStyle = ink(); x.font = `${fs(cv, 14)}px sans-serif`;
    x.fillText(len <= 1 ? `已經分解成小分子：${meal.end} ✔ 可以被吸收` : len >= 14 ? '還是一大串（大分子）' : '被切成比較短的片段', 20, by + fs(cv, 26));
  }
  function station() {
    if (st >= STATIONS.length) {
      finished[meal.id] = true;
      ask.innerHTML = '';
      out.textContent = `🎉 ${meal.n}的旅程結束！${meal.what}最後變成${meal.end}，在小腸被吸收。` + (MEALS.every(m => finished[m.id]) ? '　三樣都走完了，完成！' : '　再選另一樣食物試試。');
      if (MEALS.every(m => finished[m.id])) done();
      host.querySelectorAll('#d-meal .chip').forEach(c => c.classList.toggle('done', !!finished[c.dataset.m]));
      draw(); return;
    }
    ask.innerHTML = `<span style="align-self:center;font-weight:700">到了${STATIONS[st]}：${meal.what}會在這裡被分解嗎？</span><button class="btn" data-y="1">會</button><button class="btn" data-y="0">不會</button>`;
    draw();
  }
  ask.addEventListener('click', e => {
    const b = e.target.closest('[data-y],[data-next]'); if (!b) return;
    if (b.dataset.next) { st++; station(); return; }
    const [yes, l, msg] = meal.steps[st], ok = (b.dataset.y === '1') === yes;
    len = l;
    out.textContent = (ok ? '✔ 答對了！' : `✘ 其實${yes ? '會' : '不會'}。`) + msg;
    ask.innerHTML = `<button class="btn primary" data-next="1">${st === STATIONS.length - 1 ? '結束旅程' : '➡ 下一站'}</button>`;
    draw();
  });
  host.querySelector('#d-meal').addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    meal = MEALS.find(m => m.id === b.dataset.m); st = 0; len = 14;
    host.querySelectorAll('#d-meal .chip').forEach(c => c.classList.toggle('on', c === b));
    out.textContent = `${meal.icon} ${meal.n}主要含${meal.what}，出發！`;
    station();
  });
  draw();
  return () => {};
}

export const DEMOS = {
  nutrient: { title: '養分檢測實驗', fn: nutrient },
  enzyme: { title: '酵素與溫度實驗', fn: enzyme },
  leaf: { title: '葉片遮光實驗', fn: leaf },
  digest: { title: '消化道旅程', fn: digest }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
