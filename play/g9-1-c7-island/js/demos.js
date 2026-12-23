// 動手玩：三個小互動（純 Canvas，不需要 WebGL）
// 每個 demo(host, done) 把畫面畫進 host；學生完成任務時呼叫 done()；回傳 cleanup()。
import { esc, shuffle, prefersReduced } from './store.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const INK = '#eef2ff', DIM = '#9aa6d6', GOLD = '#ffd45e';
const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';

// 高解析度畫布：座標用 w×h，實際像素 2 倍
function pen(cv, w, h) {
  cv.width = w * 2; cv.height = h * 2;
  const x = cv.getContext('2d'); x.scale(2, 2);
  return x;
}
function text(x, s, px, py, size = 13, col = INK, align = 'center', bold = false) {
  x.fillStyle = col; x.font = `${bold ? '700 ' : ''}${size}px ${FONT}`; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(s, px, py);
}
function sky(x, w, h, seed = 1) {
  x.fillStyle = '#0d1230'; x.fillRect(0, 0, w, h);
  let a = seed * 9301;
  x.fillStyle = 'rgba(255,255,255,.55)';
  for (let k = 0; k < 46; k++) { a = (a * 1103515245 + 12345) % 2147483648; const px = a % w; a = (a * 1103515245 + 12345) % 2147483648; x.fillRect(px, a % h, k % 5 ? 1 : 1.8, k % 5 ? 1 : 1.8); }
}
const disc = (x, px, py, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); };
function sunGlow(x, px, py, r) {
  const g = x.createRadialGradient(px, py, r * 0.4, px, py, r * 2.1);
  g.addColorStop(0, 'rgba(255,214,94,.9)'); g.addColorStop(1, 'rgba(255,170,40,0)');
  x.fillStyle = g; x.beginPath(); x.arc(px, py, r * 2.1, 0, TAU); x.fill(); disc(x, px, py, r, '#ffc83d');
}
function arrow(x, x1, y1, x2, y2, col) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  x.strokeStyle = x.fillStyle = col; x.lineWidth = 2;
  x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
  x.beginPath(); x.moveTo(x2, y2); x.lineTo(x2 - 8 * Math.cos(a - 0.45), y2 - 8 * Math.sin(a - 0.45)); x.lineTo(x2 - 8 * Math.cos(a + 0.45), y2 - 8 * Math.sin(a + 0.45)); x.fill();
}
const missionHtml = list => `<ul class="missions">${list.map((m, k) => `<li data-m="${k}"><span class="mk">○</span> ${m.t}</li>`).join('')}</ul>`;
function setMission(host, k) {
  const li = host.querySelector(`.missions [data-m="${k}"]`);
  if (li) { li.classList.add('ok'); li.querySelector('.mk').textContent = '✔'; }
}

/* ========== 7-1 太陽系拼圖：排軌道 → 分類 → 宇宙層級 ========== */
const PLANETS = [
  { n: '水星', c: '#b9b2a8', r: 4, rock: true, d: '密度 5.4 g/cm³、直徑約地球的 0.4 倍' },
  { n: '金星', c: '#e8c27a', r: 6, rock: true, d: '密度 5.2 g/cm³、直徑約地球的 0.95 倍' },
  { n: '地球', c: '#4f9be8', r: 6.5, rock: true, d: '密度 5.5 g/cm³、有液態水和生命' },
  { n: '火星', c: '#d8633f', r: 5, rock: true, d: '密度 3.9 g/cm³、直徑約地球的一半' },
  { n: '木星', c: '#d9a77a', r: 13, rock: false, d: '密度 1.3 g/cm³、直徑約地球的 11 倍' },
  { n: '土星', c: '#e6d09a', r: 11, rock: false, ring: true, d: '密度 0.7 g/cm³、直徑約地球的 9 倍' },
  { n: '天王星', c: '#8fd8de', r: 8.5, rock: false, d: '密度 1.3 g/cm³、直徑約地球的 4 倍' },
  { n: '海王星', c: '#4a6fe0', r: 8.5, rock: false, d: '密度 1.6 g/cm³、直徑約地球的 4 倍' }
];
const SCALE = [
  { n: '地球', d: '光繞赤道一圈只要約 0.13 秒' },
  { n: '太陽系', d: '光從太陽到海王星約 4 小時' },
  { n: '銀河系', d: '光橫越銀河系約 10 萬年' },
  { n: '宇宙', d: '裡面有非常多個星系' }
];
function planets(host, done) {
  host.innerHTML = `
    <p id="p-ask"></p>
    <div class="demo-stage"><canvas aria-label="太陽系軌道圖"></canvas></div>
    <div class="opts chips" id="p-opts"></div>
    <p class="demo-out" aria-live="polite" id="p-out"></p>
    <p class="small">軌道間距和行星大小沒有照實際比例。</p>`;
  const W = 640, H = 300, cv = host.querySelector('canvas'), x = pen(cv, W, H);
  const ask = host.querySelector('#p-ask'), opts = host.querySelector('#p-opts'), out = host.querySelector('#p-out');
  let stage = 0, placed = 0, idx = 0, scale = 0, raf = 0, miss = 0;
  const order = shuffle(PLANETS.map((_, k) => k)), sorted = shuffle(PLANETS.map((_, k) => k)), scaleOrder = shuffle([0, 1, 2, 3]), start = performance.now(), still = prefersReduced();

  function drawSystem(t) {
    sky(x, W, H, 3);
    const cx = 36, cy = H / 2, z = cv.clientWidth && cv.clientWidth < 480 ? 1.6 : 1;      // 手機上字放大
    PLANETS.forEach((p, k) => {
      const R = 72 + k * 69;
      x.strokeStyle = k < placed || stage > 0 ? 'rgba(160,175,255,.45)' : k === placed ? GOLD : 'rgba(160,175,255,.18)'; x.lineWidth = k === placed && stage === 0 ? 2 : 1;
      x.beginPath(); x.ellipse(cx, cy, R, R * 0.62, 0, 0, TAU); x.stroke();
      if (k < placed || stage > 0) {
        // 逆時針繞行，只畫右側看得見的一段，內圈較快；正在分類的那顆停在中間
        const hot = stage === 1 && sorted[idx] === k, lim = Math.min(1.2, Math.asin(Math.min(1, 165 / (R * 0.62))));
        const u = hot ? 0.5 : ((still ? 0 : t) * (0.32 / (1 + k * 0.45)) + 0.28 + (k * 0.37) % 0.45) % 1;
        const a = lim * (1 - 2 * u), px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R * 0.62;
        x.globalAlpha = Math.min(1, Math.min(u, 1 - u) * 10);
        if (hot) { x.strokeStyle = GOLD; x.lineWidth = 2.5; x.beginPath(); x.arc(px, py, p.r + 7, 0, TAU); x.stroke(); }
        disc(x, px, py, p.r, p.c);
        if (p.ring) { x.strokeStyle = '#cdb67c'; x.lineWidth = 3; x.beginPath(); x.ellipse(px, py, p.r * 1.8, p.r * 0.55, -0.25, 0, TAU); x.stroke(); }
        text(x, p.n, px, py + p.r + 13 * z, 14 * z, hot ? GOLD : INK, 'center', hot); x.globalAlpha = 1;
      } else if (k === placed) text(x, '?', cx + R, cy, 22, GOLD, 'center', true);
    });
    sunGlow(x, cx, cy, 24); text(x, '太陽', cx, cy + 40, 14 * z, GOLD, 'center', true);
  }
  function drawScale() {
    sky(x, W, H, 5);
    const S = [[70, '#4f9be8'], [180, '#ffc83d'], [330, '#b58cff'], [500, '#6fd0d8']];
    for (let k = 3; k >= 0; k--) {
      const r = [26, 62, 104, 143][k], on = k < scale;
      x.fillStyle = on ? S[k][1] + '33' : 'rgba(160,175,255,.05)'; x.strokeStyle = on ? S[k][1] : 'rgba(160,175,255,.35)'; x.lineWidth = 2;
      if (!on) x.setLineDash([5, 5]);
      x.beginPath(); x.arc(170, H / 2, r, 0, TAU); x.fill(); x.stroke(); x.setLineDash([]);
    }
    SCALE.forEach((s, k) => {
      const y = 48 + (3 - k) * 66, on = k < scale;
      disc(x, 350, y, 8, on ? S[k][1] : 'rgba(160,175,255,.3)');
      text(x, on ? s.n : '？', 368, y - 10, 17, on ? INK : DIM, 'left', true);
      if (on) text(x, s.d, 368, y + 12, 14, DIM, 'left');
    });
  }
  function loop(now) {
    if (stage < 2) drawSystem((now - start) / 1000);
    if (!still && stage < 2) raf = requestAnimationFrame(loop);
  }
  const redraw = () => { if (stage >= 2) drawScale(); else if (still) drawSystem(0); };
  function render() {
    if (stage === 0) {
      ask.innerHTML = `<strong>第 1 關　排軌道</strong>：從離太陽最近的開始，依序點選行星（第 ${placed + 1}/8 顆）。`;
      opts.innerHTML = order.filter(k => k >= placed).map(k => `<button class="btn" data-k="${k}">${PLANETS[k].n}</button>`).join('');
    } else if (stage === 1) {
      const p = PLANETS[sorted[idx]];
      ask.innerHTML = `<strong>第 2 關　分兩類</strong>（${idx + 1}/8）：<b>${p.n}</b>，${p.d}。它是哪一類？`;
      opts.innerHTML = '<button class="btn" data-r="1">🪨 類地行星</button><button class="btn" data-r="0">🎈 類木行星</button>';
    } else if (stage === 2) {
      ask.innerHTML = `<strong>第 3 關　宇宙層級</strong>：由小到大點選（第 ${scale + 1}/4 個）。`;
      opts.innerHTML = scaleOrder.filter(k => k >= scale).map(k => `<button class="btn" data-s="${k}">${SCALE[k].n}</button>`).join('');
    } else { ask.innerHTML = '<strong>三關都完成了！</strong>'; opts.innerHTML = '<button class="btn" data-again="1">↺ 再玩一次</button>'; }
    redraw();
  }
  opts.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.again) { cancelAnimationFrame(raf); stage = placed = idx = scale = miss = 0; out.textContent = ''; render(); raf = requestAnimationFrame(loop); return; }
    if (b.dataset.k) {
      const k = Number(b.dataset.k);
      if (k !== placed) { miss++; out.textContent = `✘ ${PLANETS[k].n}還要再外面一點。口訣：水金地火木土天海。`; return; }
      placed++; out.textContent = `✔ 第 ${placed} 顆是${PLANETS[k].n}。`;
      if (placed === 8) { stage = 1; out.textContent = '✔ 八大行星都就位了！注意看：越靠內圈，繞得越快。'; }
    } else if (b.dataset.r) {
      const p = PLANETS[sorted[idx]], ok = (b.dataset.r === '1') === p.rock;
      out.textContent = (ok ? '✔ 答對了！' : '✘ 再看一次資料：') + (p.rock ? `${p.n}體積小、密度大，由岩石和金屬組成，是類地行星。` : `${p.n}體積大、密度小，外圍是厚厚的氣體，是類木行星。`);
      idx++;
      if (idx === 8) { stage = 2; out.textContent += '　類地、類木各 4 顆！'; }
    } else if (b.dataset.s) {
      const k = Number(b.dataset.s);
      if (k !== scale) { out.textContent = `✘ 還有比「${SCALE[k].n}」更小的。`; return; }
      scale++; out.textContent = `✔ ${SCALE[k].n}：${SCALE[k].d}。`;
      if (scale === 4) { stage = 3; out.textContent = '🎉 完成！地球 ＜ 太陽系 ＜ 銀河系 ＜ 宇宙。太陽只是銀河系上千億顆恆星中的一顆。'; done(); }
    }
    render();
  });
  render(); raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}

/* ========== 7-2 晝夜與四季 ========== */
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function dateOf(d) { let k = 0; while (d > DAYS[k]) { d -= DAYS[k]; k++; } return `${k + 1} 月 ${d} 日`; }
// 太陽直射緯度（簡化模型，二分二至對齊 3/21、6/22、9/23、12/22）
const KEY = [[-9, -23.5], [80, 0], [173, 23.5], [266, 0], [356, -23.5], [445, 0]];
function declOf(d) {
  for (let k = 1; k < KEY.length; k++) if (d <= KEY[k][0]) {
    const [d0, v0] = KEY[k - 1], [d1, v1] = KEY[k], u = (d - d0) / (d1 - d0);
    return v0 === 0 ? v1 * Math.sin(u * Math.PI / 2) : v0 * Math.cos(u * Math.PI / 2);
  }
  return 0;
}
function daylight(lat, dec) {
  const v = -Math.tan(lat * RAD) * Math.tan(dec * RAD);
  return v <= -0.9999 ? 24 : v >= 0.9999 ? 0 : Math.acos(v) * 24 / Math.PI;
}
const latName = v => v === 0 ? '赤道 0°' : `${v > 0 ? '北緯' : '南緯'} ${Math.abs(v)}°`;
const S_MISSIONS = [
  { t: '站在<strong>北回歸線</strong>上，找到正午<strong>沒有竿影</strong>的那天', ok: s => s.tilt && s.lat === 23.5 && Math.abs(s.alt - 90) < 0.25, say: '夏至（6/22 前後）太陽直射北回歸線，正午竿影長度是 0！' },
  { t: '在<strong>臺灣</strong>（北緯 23.5° 附近），找到正午<strong>竿影最長</strong>的那天', ok: s => s.tilt && Math.abs(s.lat - 23.5) <= 2 && s.dec < -23.4, say: '冬至（12/22 前後）太陽直射南回歸線，臺灣正午太陽最低、竿影最長，白天也最短。' },
  { t: '找到<strong>全球晝夜等長</strong>的一天', ok: s => s.tilt && Math.abs(s.dec) < 0.25, say: '春分、秋分太陽直射赤道，不管在哪個緯度，白天都是約 12 小時。' },
  { t: '讓某個地方出現<strong>永晝</strong>（白天 24 小時）', ok: s => s.tilt && s.hours >= 23.99, say: '北半球夏季時，北極圈（66.5°N）附近以北會出現永晝；換成冬季就是南極圈以南。' },
  { t: '關掉<strong>地軸傾斜</strong>，拖動日期看看四季還在不在', ok: s => !s.tilt && s.moved, say: '地軸不傾斜時，太陽永遠直射赤道，白天永遠 12 小時，就沒有四季變化了。' }
];
function seasons(host, done) {
  host.innerHTML = `
    <p>拖動日期和緯度，完成下面 5 個任務。</p>${missionHtml(S_MISSIONS)}
    <div class="demo-two"><div class="demo-stage"><canvas id="s-earth" aria-label="陽光照射地球示意圖"></canvas></div>
      <div class="demo-stage"><canvas id="s-pole" aria-label="公轉位置與正午竿影"></canvas></div></div>
    <p class="demo-out" id="s-info"></p><p class="demo-out" aria-live="polite" id="s-out"></p>
    <div class="scen" id="s-days" role="group" aria-label="節氣">${[['春分', 80], ['夏至', 173], ['秋分', 266], ['冬至', 356]].map(([n, d]) => `<button class="chip" data-d="${d}">${n}</button>`).join('')}</div>
    <div class="sliders"><label>日期 <b id="s-dv"></b><input type="range" id="s-d" min="1" max="365" value="110" aria-label="日期"></label>
      <label>緯度 <b id="s-lv"></b><input type="range" id="s-l" min="-90" max="90" step="0.5" value="23.5" aria-label="緯度"></label></div>
    <div class="scen" id="s-lats" role="group" aria-label="地點">${[['北緯 70°', 70], ['北回歸線', 23.5], ['赤道', 0], ['南緯 40°', -40]].map(([n, v]) => `<button class="chip" data-l="${v}">${n}</button>`).join('')}
      <label class="chip tick"><input type="checkbox" id="s-tilt" checked> 地軸傾斜 23.5°</label></div>
`;
  const W = 320, H = 300, x1 = pen(host.querySelector('#s-earth'), W, H), x2 = pen(host.querySelector('#s-pole'), W, H);
  const $ = s => host.querySelector(s), got = S_MISSIONS.map(() => false);
  let moved = false;
  function read() {
    const d = Number($('#s-d').value), lat = Number($('#s-l').value), tilt = $('#s-tilt').checked, dec = tilt ? declOf(d) : 0;
    return { d, lat, tilt, dec, alt: 90 - Math.abs(lat - dec), hours: daylight(lat, dec), moved };
  }
  function drawEarth(s) {
    const x = x1, cx = 186, cy = 150, R = 92;
    sky(x, W, H, 7);
    for (let k = 0; k < 5; k++) arrow(x, 12, cy - 80 + k * 40, 66, cy - 80 + k * 40, GOLD);
    text(x, '陽光', 38, cy - 104, 14, GOLD, 'center', true);
    x.save(); x.translate(cx, cy);
    x.save(); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.clip();
    x.fillStyle = '#4f9be8'; x.fillRect(-R, -R, R * 2, R * 2);
    x.save(); x.rotate(-s.dec * RAD);
    x.fillStyle = 'rgba(90,185,110,.75)';
    [[-38, -34, 30, 18, 0.3], [-10, 14, 22, 30, -0.2], [48, -20, 26, 20, 0.5], [30, 52, 18, 10, 0]].forEach(([a, b, c, d, e]) => { x.beginPath(); x.ellipse(a, b, c, d, e, 0, TAU); x.fill(); });
    x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(-R, -R, R * 2, R * 0.09); x.fillRect(-R, R * 0.91, R * 2, R * 0.09);
    const line = (lat, col, w, dash) => { const y = -R * Math.sin(lat * RAD), hw = R * Math.cos(lat * RAD); x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash || []); x.beginPath(); x.moveTo(-hw, y); x.lineTo(hw, y); x.stroke(); x.setLineDash([]); };
    line(0, 'rgba(255,255,255,.9)', 1.6); line(23.5, 'rgba(255,255,255,.7)', 1, [4, 4]); line(-23.5, 'rgba(255,255,255,.7)', 1, [4, 4]);
    line(s.lat, '#ff5470', 3);
    x.restore();
    x.fillStyle = 'rgba(8,10,36,.68)'; x.fillRect(0, -R, R, R * 2);
    x.restore();
    // 地軸
    x.save(); x.rotate(-s.dec * RAD); x.strokeStyle = INK; x.lineWidth = 2;
    x.beginPath(); x.moveTo(0, -R - 22); x.lineTo(0, -R); x.moveTo(0, R); x.lineTo(0, R + 22); x.stroke(); x.restore();
    const a = -s.dec * RAD, np = [Math.sin(-a) * -(R + 32), -Math.cos(a) * (R + 32)];
    text(x, 'N', np[0], np[1], 15, INK, 'center', true);
    // 正午的人：紅線在迎光面的一端
    const th = Math.PI + (s.lat - s.dec) * RAD;     // 從正左方（直射點）往北為順時針
    disc(x, Math.cos(th) * R, Math.sin(th) * R, 6, '#ff5470');
    x.strokeStyle = GOLD; x.lineWidth = 2; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(-R - 26, 0); x.lineTo(-R, 0); x.stroke(); x.setLineDash([]);
    disc(x, -R, 0, 4, GOLD);
    x.restore();
    text(x, `直射 ${Math.abs(s.dec) < 0.25 ? '赤道' : latName(Math.round(s.dec * 10) / 10)}`, 8, H - 14, 14, GOLD, 'left', true);
    text(x, '● 你的位置（正午）', W - 8, H - 14, 13, '#ff8fa3', 'right');
  }
  function drawPole(s) {
    const x = x2; sky(x, W, H, 11);
    // 上半：從北極上空看公轉
    const cx = 160, cy = 68, a = -(s.d - 80) / 365.25 * TAU;     // 逆時針；春分在右
    x.strokeStyle = 'rgba(160,175,255,.45)'; x.lineWidth = 1.4; x.beginPath(); x.ellipse(cx, cy, 96, 46, 0, 0, TAU); x.stroke();
    sunGlow(x, cx, cy, 11);
    [['春分', 0, 122, 0], ['夏至', 1, 42, -54], ['秋分', 2, -122, 0], ['冬至', 3, 42, 54]].forEach(([n, , dx, dy]) => text(x, n, cx + dx, cy + dy, 13, DIM));
    const ex = cx + Math.cos(a) * 96, ey = cy + Math.sin(a) * 46;
    disc(x, ex, ey, 9, '#4f9be8'); x.strokeStyle = INK; x.lineWidth = 1.5; x.beginPath(); x.arc(ex, ey, 9, 0, TAU); x.stroke();
    // 下半：正午竿影（左南右北）
    const gy = 262, px = 160, pole = 46;
    x.fillStyle = '#2d4a3a'; x.fillRect(0, gy, W, H - gy);
    text(x, '南', 14, gy + 20, 14, INK, 'center', true); text(x, '北', W - 14, gy + 20, 14, INK, 'center', true);
    text(x, '正午', 14, 146, 13, DIM, 'left');
    if (s.alt > 0.3) {
      const south = s.lat >= s.dec, ang = s.alt * RAD, dir = south ? -1 : 1, sR = 104;
      const sx = px + dir * Math.cos(ang) * sR, sy = gy - Math.sin(ang) * sR;
      x.strokeStyle = 'rgba(160,175,255,.35)'; x.setLineDash([3, 4]); x.beginPath(); x.arc(px, gy, sR, Math.PI, TAU); x.stroke(); x.setLineDash([]);
      sunGlow(x, sx, sy, 9);
      const L = pole / Math.tan(ang), end = px - dir * Math.min(L, 150);
      x.strokeStyle = 'rgba(0,0,0,.65)'; x.lineWidth = 7; x.beginPath(); x.moveTo(px, gy + 4); x.lineTo(end, gy + 4); x.stroke();
      x.strokeStyle = 'rgba(255,212,94,.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(sx, sy); x.lineTo(px, gy - pole); x.lineTo(Math.abs(L) > 150 ? px - dir * 150 : px - dir * L, gy); x.stroke();
    } else text(x, '太陽在地平線下（永夜）', px, 190, 15, DIM);
    x.strokeStyle = '#ff5470'; x.lineWidth = 5; x.beginPath(); x.moveTo(px, gy); x.lineTo(px, gy - pole); x.stroke();
  }
  function update() {
    const s = read();
    $('#s-dv').textContent = dateOf(s.d); $('#s-lv').textContent = s.lat === 23.5 ? '北回歸線 23.5°' : s.lat === -23.5 ? '南回歸線 23.5°' : latName(s.lat);
    drawEarth(s); drawPole(s);
    const hh = Math.floor(s.hours + 1e-6), mm = Math.round((s.hours - hh) * 60), L = s.alt > 0.3 ? 1 / Math.tan(s.alt * RAD) : null;
    const sh = L == null ? '太陽沒有升到地平線上' : L < 0.006 ? '1 公尺竿子沒有影子' : `1 公尺竿子的影子長 ${L > 20 ? '超過 20' : L.toFixed(2)} 公尺，朝${s.lat >= s.dec ? '北' : '南'}`;
    $('#s-info').innerHTML = `白天 <b>${hh === 24 ? '24 小時（永晝）' : s.hours < 0.01 ? '0 小時（永夜）' : `${mm === 60 ? hh + 1 : hh} 小時 ${mm === 60 ? 0 : mm} 分`}</b>　正午太陽仰角 <b>${Math.max(0, s.alt).toFixed(1)}°</b><br>${sh}`;
    host.querySelectorAll('#s-days .chip').forEach(c => c.classList.toggle('on', Number(c.dataset.d) === s.d));
    host.querySelectorAll('#s-lats [data-l]').forEach(c => c.classList.toggle('on', Number(c.dataset.l) === s.lat));
    S_MISSIONS.forEach((m, k) => {
      if (got[k] || !m.ok(s)) return;
      got[k] = true; setMission(host, k);
      $('#s-out').textContent = `✔ ${m.say}` + (got.every(Boolean) ? '　🎉 5 個任務全部完成！' : '');
      if (got.every(Boolean)) done();
    });
  }
  $('#s-d').addEventListener('input', () => { if (!$('#s-tilt').checked) moved = true; update(); });
  $('#s-l').addEventListener('input', update);
  $('#s-tilt').addEventListener('change', () => { moved = false; update(); });
  $('#s-days').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) { $('#s-d').value = b.dataset.d; if (!$('#s-tilt').checked) moved = true; update(); } });
  $('#s-lats').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { $('#s-l').value = b.dataset.l; update(); } });
  update();
  return () => {};
}

/* ========== 7-3 月相、日月食與潮汐 ========== */
const MONTH = 29.53;
const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const lunar = d => d <= 10 ? '初' + CN[d] : d < 20 ? '十' + CN[d - 10] : d === 20 ? '二十' : d < 30 ? '廿' + CN[d - 20] : '三十';
function phaseName(d) {
  if (d === 1 || d >= 30) return '新月（朔）';
  if (d <= 6) return '眉月'; if (d <= 8) return '上弦月'; if (d <= 14) return '盈凸月';
  if (d <= 16) return '滿月（望）'; if (d <= 21) return '虧凸月'; if (d <= 23) return '下弦月'; return '殘月';
}
const clock = h => { h = ((h % 24) + 24) % 24; let m = Math.round(h * 2) / 2; if (m === 24) m = 0; return `${Math.floor(m)}:${m % 1 ? '30' : '00'}`; };
const M_MISSIONS = [
  { t: '轉到<strong>上弦月</strong>，看看哪一邊亮', ok: s => s.d === 7 || s.d === 8, say: '上弦月（初七、八）西邊亮，傍晚時高掛在南方天空。這時日、地、月呈直角，是小潮。' },
  { t: '讓<strong>月食</strong>發生', ok: s => s.plane && (s.d === 15 || s.d === 16), say: '月食：日、地、月排成一直線，地球的影子落在月球上，只發生在滿月。' },
  { t: '轉到<strong>下弦月</strong>', ok: s => s.d === 22 || s.d === 23, say: '下弦月（廿二、廿三）東邊亮，約半夜才升起，清晨時高掛天空。' },
  { t: '讓<strong>日食</strong>發生', ok: s => s.plane && (s.d === 1 || s.d === 30), say: '日食：日、月、地排成一直線，月球的影子落在地球上，只發生在新月。' },
  { t: '關掉「剛好排成一直線」，回到滿月，看月食還會不會發生', ok: s => !s.plane && s.toggled && (s.d === 15 || s.d === 16), say: '月球軌道面傾斜約 5 度，滿月時常從地球影子的上方或下方經過，所以不是每個月都有月食。' }
];
function moonDisc(x, cx, cy, r, e, lit = '#f4efd8', dark = '#262c50') {      // e：月球與太陽的夾角（弧度），0 新月、π 滿月
  disc(x, cx, cy, r, dark);
  const wax = Math.sin(e) >= 0, s = wax ? 1 : -1, c = Math.cos(e);
  x.fillStyle = lit; x.beginPath();
  for (let k = 0; k <= 40; k++) { const t = -Math.PI / 2 + k / 40 * Math.PI; x.lineTo(cx + s * Math.cos(t) * r, cy + Math.sin(t) * r); }
  for (let k = 40; k >= 0; k--) { const t = -Math.PI / 2 + k / 40 * Math.PI; x.lineTo(cx + s * c * Math.cos(t) * r, cy + Math.sin(t) * r); }
  x.fill();
}
function moon(host, done) {
  host.innerHTML = `
    <p>拖動月球（或用滑桿）改變農曆日期，完成 5 個任務。</p>${missionHtml(M_MISSIONS)}
    <div class="demo-two"><div class="demo-stage"><canvas id="m-orbit" style="touch-action:none;cursor:grab" aria-label="從北極上空看月球公轉"></canvas></div>
      <div class="demo-stage"><canvas id="m-look" aria-label="看到的月相與潮汐"></canvas></div></div>
    <p class="demo-out" id="m-info"></p><p class="demo-out" aria-live="polite" id="m-out"></p>
    <div class="sliders"><label>農曆 <b id="m-dv"></b><input type="range" id="m-d" min="1" max="30" value="4" aria-label="農曆日期"></label></div>
    <div class="scen"><button class="chip" id="m-prev">◀ 前一天</button><button class="chip" id="m-next">後一天 ▶</button>
      <label class="chip tick"><input type="checkbox" id="m-plane"> 日、地、月剛好排成一直線</label></div>
    <p class="small">從北極上空往下看；大小和距離沒有照比例，月亮升落時間是大約值，潮汐高低為示意。</p>`;
  const $ = s => host.querySelector(s), W = 320, H = 300, cvO = $('#m-orbit'), x1 = pen(cvO, W, H), x2 = pen($('#m-look'), W, H);
  const got = M_MISSIONS.map(() => false), CX = 140, CY = 150, OR = 98;
  let toggled = false;
  const angOf = d => (d - 1) / MONTH * TAU;       // 逆時針；太陽在右
  function read() { const d = Number($('#m-d').value); return { d, e: angOf(d), plane: $('#m-plane').checked, toggled }; }
  function drawOrbit(s) {
    const x = x1; sky(x, W, H, 13);
    for (let k = 0; k < 5; k++) arrow(x, W - 6, 50 + k * 50, W - 46, 50 + k * 50, GOLD);
    text(x, '陽光', W - 26, 22, 14, GOLD, 'center', true);
    x.strokeStyle = 'rgba(160,175,255,.4)'; x.lineWidth = 1.4; x.setLineDash([4, 4]); x.beginPath(); x.arc(CX, CY, OR, 0, TAU); x.stroke(); x.setLineDash([]);
    if (s.plane) {                                                     // 影子
      x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.moveTo(CX, CY - 27); x.lineTo(CX - OR - 30, CY - 14); x.lineTo(CX - OR - 30, CY + 14); x.lineTo(CX, CY + 27); x.fill();
    }
    // 海水隆起（朝向月球與背向月球）
    const spring = Math.cos(2 * s.e), mx = CX + Math.cos(s.e) * OR, my = CY - Math.sin(s.e) * OR;
    x.save(); x.translate(CX, CY); x.rotate(-s.e); x.fillStyle = 'rgba(90,190,235,.5)'; x.beginPath(); x.ellipse(0, 0, 39 + spring * 5, 31 - spring * 1.5, 0, 0, TAU); x.fill(); x.restore();
    disc(x, CX, CY, 27, '#4f9be8'); x.fillStyle = 'rgba(8,10,36,.7)'; x.beginPath(); x.arc(CX, CY, 27, Math.PI / 2, Math.PI * 1.5); x.fill();
    text(x, '地球', CX, CY, 13, INK, 'center', true);
    x.strokeStyle = INK; x.lineWidth = 1.5; x.beginPath(); x.arc(CX, CY, 46, -0.9, -2.1, true); x.stroke();
    { const a = -2.1, px = CX + Math.cos(a) * 46, py = CY + Math.sin(a) * 46; x.fillStyle = INK; x.beginPath(); x.moveTo(px - 7, py + 4); x.lineTo(px + 4, py - 5); x.lineTo(px + 3, py + 6); x.fill(); }
    // 月球：永遠是朝太陽（右邊）的一半亮
    const solar = s.plane && (s.d === 1 || s.d === 30), lunarE = s.plane && (s.d === 15 || s.d === 16);
    if (solar) { x.fillStyle = 'rgba(0,0,0,.5)'; x.beginPath(); x.moveTo(mx, my - 13); x.lineTo(CX + 26, CY - 4); x.lineTo(CX + 26, CY + 4); x.lineTo(mx, my + 13); x.fill(); disc(x, CX + 26, CY, 4, '#000'); }
    disc(x, mx, my, 14, '#262c50'); x.fillStyle = lunarE ? '#b5532f' : '#f4efd8'; x.beginPath(); x.arc(mx, my, 14, -Math.PI / 2, Math.PI / 2); x.fill();
    x.strokeStyle = GOLD; x.lineWidth = 2; x.beginPath(); x.arc(mx, my, 17, 0, TAU); x.stroke();
    text(x, '月球', mx, my + (my > CY + 60 ? -27 : 27), 13, INK);
  }
  function drawLook(s) {
    const x = x2, solar = s.plane && (s.d === 1 || s.d === 30), lunarE = s.plane && (s.d === 15 || s.d === 16);
    sky(x, W, H, 17);
    text(x, '臺灣看到的樣子（面向南方）', 160, 16, 14, DIM);
    const cx = 160, cy = 88, r = 50;
    if (solar) { sunGlow(x, cx, cy, 44); disc(x, cx, cy, 43, '#0a0d24'); }
    else if (lunarE) disc(x, cx, cy, r, '#a94a2b');
    else moonDisc(x, cx, cy, r, s.e);
    text(x, '東', 40, cy, 15, INK, 'center', true); text(x, '西', 280, cy, 15, INK, 'center', true);
    text(x, solar ? '日全食' : lunarE ? '月全食' : phaseName(s.d), cx, 156, 17, GOLD, 'center', true);
    // 潮汐曲線
    const spring = Math.cos(2 * s.e), A = 27 + spring * 13, y0 = 232, L = 26, w = 270, hi = 12 + s.e / TAU * 24;
    x.strokeStyle = 'rgba(160,175,255,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(L, y0); x.lineTo(L + w, y0); x.stroke();
    x.fillStyle = 'rgba(90,190,235,.25)'; x.fillRect(L, y0 - A, w, A * 2);
    x.strokeStyle = '#6fd0f5'; x.lineWidth = 2.6; x.beginPath();
    for (let k = 0; k <= 96; k++) { const h = k / 4, y = y0 - A * Math.cos((h - hi) / 12.42 * TAU); k ? x.lineTo(L + h / 24 * w, y) : x.moveTo(L, y); }
    x.stroke();
    [0, 6, 12, 18, 24].forEach(h => text(x, `${h}時`, L + h / 24 * w, 286, 12, DIM));
    text(x, spring > 0.75 ? '大潮：潮差大' : spring < -0.75 ? '小潮：潮差小' : '一天的潮汐', 160, 180, 14, '#9fe3ff', 'center', true);
  }
  function update() {
    const s = read(), up = 6 + s.e / TAU * 24, spring = Math.cos(2 * s.e), nw = s.d === 1 || s.d === 30;
    $('#m-dv').textContent = lunar(s.d);
    drawOrbit(s); drawLook(s);
    $('#m-info').innerHTML = `<b>${lunar(s.d)}・${phaseName(s.d)}</b>　${nw ? '月亮和太陽一起升落，整晚看不到。' : `約 ${clock(up)} 升起、${clock(up + 6)} 最高、${clock(up + 12)} 落下。`}<br>` +
      (spring > 0.75 ? '日、地、月接近一直線，是大潮。' : spring < -0.75 ? '日、地、月接近直角，是小潮。' : '潮差介於大潮和小潮之間。');
    M_MISSIONS.forEach((m, k) => {
      if (got[k] || !m.ok(s)) return;
      got[k] = true; setMission(host, k);
      $('#m-out').textContent = `✔ ${m.say}` + (got.every(Boolean) ? '　🎉 5 個任務全部完成！' : '');
      if (got.every(Boolean)) done();
    });
  }
  const step = n => { let d = Number($('#m-d').value) + n; if (d > 30) d = 1; if (d < 1) d = 30; $('#m-d').value = d; update(); };
  $('#m-d').addEventListener('input', update);
  $('#m-prev').addEventListener('click', () => step(-1)); $('#m-next').addEventListener('click', () => step(1));
  $('#m-plane').addEventListener('change', () => { if (!$('#m-plane').checked) toggled = true; update(); });
  let drag = false;
  const move = e => {
    const r = cvO.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W - CX, py = CY - (e.clientY - r.top) / r.height * H;
    let a = Math.atan2(py, px); if (a < 0) a += TAU;
    $('#m-d').value = Math.min(30, Math.round(a / TAU * MONTH) + 1); update();
  };
  cvO.addEventListener('pointerdown', e => { drag = true; cvO.setPointerCapture(e.pointerId); move(e); });
  cvO.addEventListener('pointermove', e => { if (drag) move(e); });
  ['pointerup', 'pointercancel'].forEach(n => cvO.addEventListener(n, () => { drag = false; }));
  update();
  return () => {};
}

export const DEMOS = {
  planets: { title: '太陽系拼圖', fn: planets },
  seasons: { title: '四季與竿影實驗', fn: seasons },
  moon: { title: '月相與潮汐轉盤', fn: moon }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
