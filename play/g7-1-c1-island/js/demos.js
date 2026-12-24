// 動手玩：四個小實驗（純 Canvas，不需要 WebGL）
// 每個 demo(host, done) 把畫面畫進 host；學生完成全部任務時呼叫 done()；回傳 cleanup()。
import { esc, prefersReduced } from './store.js';

const TAU = Math.PI * 2;
const INK = '#1c2b21', DIM = '#52665a', BG = '#f3faf2';
const RED = '#d6402f', GOLD = '#e8a92c', OK = '#2a9446';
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
const setOn = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); };

/* ========== 1-1 生命現象偵探 ========== */
const SIGNS = [['meta', '⚡ 代謝'], ['grow', '🌱 生長與發育'], ['sense', '👋 感應與運動'], ['repro', '🥚 生殖']];
const THINGS = [
  { id: 'mimosa', icon: '', name: '含羞草', live: true, r: { meta: [1, '白天行光合作用製造養分'], grow: [1, '從小苗長成一大叢'], sense: [1, '一碰，葉子就閉合'], repro: [1, '開花、結種子'] } },
  { id: 'spray', icon: '🧴', name: '自動酒精噴霧器', live: false, r: { meta: [0, '只是用電，不會分解或合成物質'], grow: [0, '不會長大'], sense: [1, '感測到手就噴（類似感應）'], repro: [0, '不會產生下一臺'] } },
  { id: 'mush', icon: '🍄', name: '香菇', live: true, r: { meta: [1, '分解木頭裡的養分'], grow: [1, '從小菇蕾長大、張開'], sense: [1, '會隨溼度、溫度和光改變生長'], repro: [1, '產生孢子長出新的香菇'] } },
  { id: 'fire', icon: '🔥', name: '燃燒的火焰', live: false, r: { meta: [0, '是燃燒，不是生物體內的代謝'], grow: [0, '火會變大，但沒有發育'], sense: [0, '風吹會晃，不是自己的反應'], repro: [0, '會蔓延，但不是生出下一代'] } },
  { id: 'stone', icon: '🪨', name: '鐘乳石', live: false, r: { meta: [0, '沒有代謝'], grow: [0, '變長是礦物質堆積'], sense: [0, '沒有反應'], repro: [0, '不會產生下一代'] } },
  { id: 'robot', icon: '🤖', name: '掃地機器人', live: false, r: { meta: [0, '只是用電'], grow: [0, '不會長大'], sense: [1, '碰到牆會轉彎（類似感應）'], repro: [0, '不會生出小機器人'] } }
];
const LI_MISSIONS = [
  { t: '檢查含羞草的四種生命現象，再做判斷', ok: s => s.done.mimosa, say: '含羞草四種生命現象都有，是生物。' },
  { t: '檢查會「感應」的酒精噴霧器，再做判斷', ok: s => s.done.spray, say: '只有類似感應的一項，不能算生物。' },
  { t: '六樣東西全部判斷正確', ok: s => THINGS.every(t => s.done[t.id]), say: '生物要能表現出所有的生命現象。' }
];
function lifeDemo(host, done) {
  host.innerHTML = `
    <p>選一樣東西，做完四項檢查，再判斷它是不是生物。</p>${missionHtml(LI_MISSIONS)}
    <div class="scen" role="group" aria-label="選擇要檢查的東西">${THINGS.map(t => `<button class="chip" data-t="${t.id}">${t.icon || '🌿'} ${t.name}</button>`).join('')}</div>
    <div class="demo-stage"><canvas id="li-cv" aria-label="檢查結果"></canvas></div>
    <p class="demo-out" aria-live="polite" id="li-out"></p>
    <div class="scen" role="group" aria-label="檢查項目"><b style="align-self:center">檢查</b>${SIGNS.map(([k, t]) => `<button class="chip" data-s="${k}">${t}</button>`).join('')}</div>
    <div class="row-btns"><button class="btn primary" data-j="1">它是生物</button><button class="btn primary" data-j="0">它不是生物</button></div>`;
  const W = 380, H = 240, x = pen(host.querySelector('#li-cv'), W, H), $ = s => host.querySelector(s);
  const S = { cur: 'mimosa', seen: {}, done: {}, act: '', at: 0 };
  THINGS.forEach(t => S.seen[t.id] = {});
  const kit = missionKit(host, LI_MISSIONS, '#li-out', done);
  const cur = () => THINGS.find(t => t.id === S.cur);
  let clock = 0;
  function mimosa(cx, cy, fold) {
    path(x, [[cx, cy + 62], [cx, cy - 6]], '#7a9a4a', 5);
    [[-1, -4], [1, -4], [-1, 26], [1, 26]].forEach(([s, dy]) => {
      const ex = cx + s * 58, ey = cy + dy - 22 + fold * 26; path(x, [[cx, cy + dy], [ex, ey]], '#7a9a4a', 3);
      for (let k = 1; k <= 7; k++) { const u = k / 7.5, px = lerp(cx, ex, u), py = lerp(cy + dy, ey, u); [-1, 1].forEach(v => { x.save(); x.translate(px, py); x.rotate(Math.atan2(ey - cy - dy, ex - cx) + v * lerp(1.45, 0.22, fold)); x.fillStyle = '#3f9a52'; x.beginPath(); x.ellipse(8, 0, 9, 3.4, 0, 0, TAU); x.fill(); x.restore(); }); }
    });
    disc(x, cx, cy - 16, 11, '#e58ac0'); for (let k = 0; k < 12; k++) path(x, [[cx, cy - 16], [cx + Math.cos(k * TAU / 12) * 16, cy - 16 + Math.sin(k * TAU / 12) * 16]], '#e58ac0', 1.6);
  }
  function draw(t) {
    clock = t; clear(x, W, H);
    const c = cur(), seen = S.seen[c.id], since = t - S.at, on = S.act && since < 1.6;
    rrect(x, 8, 10, 164, 220, 16, '#e3f2df', '#b3d1ac', 1.5);
    if (c.id === 'mimosa') mimosa(90, 118, on && S.act === 'sense' ? clamp(since * 4, 0, 1) * (since > 1.2 ? (1.6 - since) / 0.4 : 1) : 0);
    else { x.font = '78px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = INK; x.fillText(c.icon, 90 + (on && c.r[S.act][0] ? Math.sin(since * 22) * 4 : 0), 112); }
    if (on) { const px = 90 + Math.sin(since * 4) * 46, py = 100 + Math.cos(since * 4) * 34; path(x, [[px + 16, py + 16], [px + 34, py + 34]], '#8a5a2a', 7); x.strokeStyle = GOLD; x.lineWidth = 5; x.beginPath(); x.arc(px, py, 22, 0, TAU); x.stroke(); x.fillStyle = 'rgba(255,255,255,.3)'; x.fill(); }
    text(x, c.name, 90, 212, 15, INK, 'center', true);
    SIGNS.forEach(([k, nm], j) => {
      const y = 10 + j * 56, r = seen[k] && c.r[k];
      rrect(x, 182, y, 190, 50, 10, r ? (r[0] ? '#dff3de' : '#f7e4df') : '#fff', r ? (r[0] ? OK : RED) : '#c8d6cb', 1.5);
      text(x, nm, 192, y + 16, 13, INK, 'left', true); text(x, r ? (r[0] ? '✔ 有' : '✘ 沒有') : '還沒檢查', 362, y + 16, 12, r ? (r[0] ? OK : RED) : DIM, 'right', true);
      if (r) text(x, r[1], 192, y + 36, 11.5, DIM, 'left');
    });
  }
  function update() {
    host.querySelectorAll('[data-t]').forEach(b => { setOn(b, b.dataset.t === S.cur); const t = THINGS.find(v => v.id === b.dataset.t); b.textContent = `${S.done[t.id] ? '✔' : t.icon || '🌿'} ${t.name}`; });
    host.querySelectorAll('[data-s]').forEach(b => setOn(b, !!S.seen[S.cur][b.dataset.s]));
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const c = cur(), out = $('#li-out');
    if (b.dataset.t) { S.cur = b.dataset.t; S.act = ''; out.textContent = `正在檢查：${cur().name}`; }
    else if (b.dataset.s) { const k = b.dataset.s; S.seen[c.id][k] = true; S.act = k; S.at = clock; out.textContent = `${c.r[k][0] ? '✔' : '✘'} ${c.r[k][1]}`; }
    else if (b.dataset.j) {
      const n = Object.keys(S.seen[c.id]).length;
      if (n < 4) { out.textContent = `先做完四項檢查，還差 ${4 - n} 項。有證據才能下判斷！`; return; }
      if ((b.dataset.j === '1') === c.live) { S.done[c.id] = true; out.textContent = c.live ? `✔ 對！${c.name}四種生命現象都有，是生物。` : `✔ 對！${c.name}不能表現出所有的生命現象，不是生物。`; }
      else out.textContent = '✘ 再看一次右邊的檢查結果：四項是不是都有？';
    } else return;
    update();
  });
  update();
  return () => L.stop();
}

/* ========== 1-1 生物圈升降機 ========== */
const SP_MISSIONS = [
  { t: '往上升，找到飛得最高的兀鷲', ok: s => s.top, say: '黑白兀鷲曾在約 11000 公尺的高空被發現。' },
  { t: '往下潛，到光線不足、沒有綠色藻類的深海', ok: s => s.dark, say: '深海沒有陽光，藻類沒辦法行光合作用。' },
  { t: '潛到約 1 萬公尺深的海溝，看看有沒有生物', ok: s => s.deep, say: '很深的海溝裡還是有動物。生物圈大約是海平面上、下各 1 萬公尺。' },
  { t: '幫三種生物找到適合的家', ok: s => s.homes >= 3, say: '生物的構造會適應牠生活的環境。' },
  { t: '排出地球大氣演變的順序', ok: s => s.air >= 3, say: '會行光合作用的生物出現後，大氣才慢慢變成以氮、氧為主。' }
];
const HOMES = [
  { n: '🌵 仙人掌', a: 'desert', why: '針狀葉減少水分散失，肥厚的莖儲存水分，適應沙漠。' },
  { n: '🐻‍❄️ 北極熊', a: 'ice', why: '厚厚的毛和皮下脂肪防止體熱散失，適應極地。' },
  { n: '🌿 水筆仔', a: 'mud', why: '種子在母樹上先發芽，掉下來插進河口的泥灘，不容易被沖走。' }
];
const PLACES = [['ice', '❄️ 極地'], ['mud', '🌊 河口泥灘'], ['desert', '🏜️ 沙漠']];
const AIR = [['new', '氮、氧'], ['old', '氫、氦、甲烷、氨'], ['mid', '水氣、二氧化碳、氮']], AIR_ORDER = ['old', 'mid', 'new'];
function sphereDemo(host, done) {
  host.innerHTML = `
    <p>拖動升降機，從高空到海溝找找看哪裡有生物。</p>${missionHtml(SP_MISSIONS)}
    <div class="demo-stage"><canvas id="sp-cv" aria-label="從高空到海溝的剖面圖"></canvas></div>
    <p class="demo-out" id="sp-info"></p>
    <div class="sliders"><label>高度 <b id="sp-v"></b><input type="range" id="sp-h" min="-11000" max="13000" step="100" value="0" aria-label="升降機高度，單位公尺"></label></div>
    <div class="sec"><b id="sp-hq"></b><div class="scen" style="margin-top:6px" role="group" aria-label="選擇環境">${PLACES.map(([k, t]) => `<button class="chip" data-p="${k}">${t}</button>`).join('')}</div></div>
    <div class="sec"><b>大氣演變：依照從早到晚的順序點選 <span id="sp-as"></span></b><div class="scen" style="margin-top:6px" role="group" aria-label="大氣成分">${AIR.map(([k, t]) => `<button class="chip" data-air="${k}">${t}</button>`).join('')}</div></div>
    <p class="demo-out" aria-live="polite" id="sp-out"></p>`;
  const W = 380, H = 330, x = pen(host.querySelector('#sp-cv'), W, H), $ = s => host.querySelector(s);
  const S = { h: 0, y: 0, top: false, dark: false, deep: false, homes: 0, air: 0 };
  const kit = missionKit(host, SP_MISSIONS, '#sp-out', done);
  const Y = m => lerp(12, H - 14, (13000 - m) / 24000);
  const emo = (s, px, py, r) => { x.font = `${r}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = INK; x.fillText(s, px, py); };
  function draw(t) {
    S.y += (S.h - S.y) * (prefersReduced() ? 1 : 0.15);
    const sea = Y(0);
    let g = x.createLinearGradient(0, 0, 0, sea); g.addColorStop(0, '#3f6fae'); g.addColorStop(1, '#cfeafa'); x.fillStyle = g; x.fillRect(0, 0, W, sea);
    g = x.createLinearGradient(0, sea, 0, H); g.addColorStop(0, '#3fb0c4'); g.addColorStop(0.12, '#1c6f98'); g.addColorStop(0.4, '#0c3054'); g.addColorStop(1, '#050d1c'); x.fillStyle = g; x.fillRect(0, sea, W, H - sea);
    // 陸地與海溝
    x.fillStyle = '#8a7a5a'; x.beginPath(); x.moveTo(236, sea); x.lineTo(282, Y(3000)); x.lineTo(306, Y(5200)); x.lineTo(324, Y(8800)); x.lineTo(346, Y(4300)); x.lineTo(W, Y(2600)); x.lineTo(W, H); x.lineTo(236, H); x.quadraticCurveTo(262, Y(-6000), 236, sea); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(316, Y(7000)); x.lineTo(324, Y(8800)); x.lineTo(332, Y(6900)); x.fill();
    x.fillStyle = '#4c9a56'; x.beginPath(); x.moveTo(236, sea); x.lineTo(268, Y(2000)); x.lineTo(W, Y(1500)); x.lineTo(W, sea + 4); x.fill();
    // 生物圈
    x.fillStyle = 'rgba(120,255,150,.16)'; x.fillRect(0, Y(10000), W, Y(-10000) - Y(10000));
    x.setLineDash([6, 5]); [10000, -10000].forEach(m => path(x, [[0, Y(m)], [W, Y(m)]], '#8dff9c', 2)); x.setLineDash([]);
    text(x, '＋10000 m', W - 6, Y(10000) - 9, 11, '#fff', 'right', true); text(x, '－10000 m', W - 6, Y(-10000) - 9, 11, '#fff', 'right', true);
    text(x, '海平面', 40, sea - 8, 11, INK, 'center', true); text(x, '聖母峰', 306, Y(8300), 11, '#fff', 'right', true); text(x, '生物圈', 322, sea + 26, 14, '#d9ffde', 'center', true);
    // 生物
    const dx = prefersReduced() ? 0 : Math.sin(t) * 8;
    emo('🦅', 190 + dx, Y(11000), 22); emo('🌳', 300, sea - 12, 17); emo('🐟', 60 + dx, Y(-900), 15); emo('🌿', 160, Y(-350), 12); emo('🐋', 170 - dx, Y(-1900), 24); emo('🦑', 60 - dx, Y(-4300), 18); emo('🦐', 172 + dx, Y(-9900), 17);
    // 升降機
    const y = Y(S.y); path(x, [[112, 0], [112, y]], '#5a6b60', 2); if (S.y < -200) { x.fillStyle = 'rgba(255,240,170,.25)'; x.beginPath(); x.moveTo(126, y); x.lineTo(222, y - 26); x.lineTo(222, y + 26); x.fill(); }
    rrect(x, 97, y - 13, 30, 26, 8, '#f2b134', '#7a4a10', 2); disc(x, 112, y, 7, '#dff6ff');
  }
  function update() {
    const h = S.h;
    $('#sp-v').textContent = `${h > 0 ? '海拔 ' : h < 0 ? '水深 ' : ''}${Math.abs(h)} 公尺`;
    $('#sp-info').innerHTML = h > 11600 ? '這麼高的地方，空氣很稀薄又很冷，幾乎找不到生物。' : h >= 10400 ? '🦅 找到了！黑白兀鷲曾在約 11000 公尺高空被飛機撞上。<b>生物圈的範圍會跟著新發現調整。</b>' : h > 3000 ? '越往高處，空氣越稀薄、溫度越低，生物越來越少。' : h >= -200 ? '有陽光、空氣、水和養分，生物最多。' : h > -1000 ? '超過約 200 公尺深，光線已經不夠讓藻類行光合作用。' : h > -9500 ? '一片漆黑，沒有綠色藻類。這裡的動物很多靠上方掉下來的食物碎屑生活。' : '🦐 海溝裡還有小型的甲殼動物！這裡又暗又冷，水壓很大。';
    if (h >= 10400 && h <= 11600) S.top = true; if (h <= -1000) S.dark = true; if (h <= -9500) S.deep = true;
    $('#sp-hq').textContent = S.homes < 3 ? `${HOMES[S.homes].n} 的家在哪裡？` : '✔ 三種生物都回到家了';
    $('#sp-as').textContent = S.air ? '：' + AIR_ORDER.slice(0, S.air).map(k => AIR.find(a => a[0] === k)[1]).join(' → ') : '';
    host.querySelectorAll('[data-air]').forEach(b => setOn(b, AIR_ORDER.indexOf(b.dataset.air) < S.air));
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  $('#sp-h').addEventListener('input', e => { S.h = Number(e.target.value); update(); });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const out = $('#sp-out');
    if (b.dataset.p) { if (S.homes >= 3) return; const q = HOMES[S.homes]; if (q.a === b.dataset.p) { S.homes++; out.textContent = `✔ ${q.why}`; } else out.textContent = '✘ 想想看，牠的身體構造適合這種環境嗎？'; }
    else if (b.dataset.air) { if (S.air >= 3) S.air = 0; if (AIR_ORDER[S.air] === b.dataset.air) { S.air++; out.textContent = `✔ 第 ${S.air} 階段：${b.textContent}`; } else out.textContent = S.air ? '✘ 再想想，下一個階段是什麼？提示：火山先噴出氣體，氧氣最後才變多。' : '✘ 最早的大氣裡，沒有水氣和氧氣喔。'; }
    else return;
    update();
  });
  update();
  return () => L.stop();
}

/* ========== 1-2 種子發芽實驗室 ========== */
const VARS = { light: ['光', ['黑暗', '照光']], water: ['水', ['不澆水', '澆水']], temp: ['溫度', ['5 °C', '30 °C']] };
const ME_MISSIONS = [
  { t: '設計一個公平的實驗，研究「水」對發芽的影響', ok: s => s.fair.water, say: '兩組只差有沒有澆水，所以發芽數不同是水造成的。' },
  { t: '再設計實驗，研究「光」對這種種子發芽的影響', ok: s => s.fair.light, say: '照不照光，發芽數都一樣，光不是這種種子發芽的關鍵。' },
  { t: '故意同時改變兩個條件，看看會發生什麼問題', ok: s => s.unfair, say: '兩個條件都不一樣，就不知道結果是誰造成的。' },
  { t: '找出「研究水的影響」這個實驗的三種變因', ok: s => s.vq >= 3, say: '操作變因：水。控制變因：光、溫度、種子數等。應變變因：發芽數。' }
];
const VQ = [['操作變因（故意改變的）是？', 'water'], ['控制變因（保持相同的）是？', 'temp'], ['應變變因（要測量的）是？', 'count']];
const VOPT = [['temp', '光和溫度'], ['count', '發芽的種子數'], ['water', '有沒有澆水']];
function methodDemo(host, done) {
  const sel = (g, k) => `<div class="scen" style="margin-top:4px" role="group" aria-label="${g === 'a' ? '甲組' : '乙組'}的${VARS[k][0]}"><b style="align-self:center;min-width:2.4em">${VARS[k][0]}</b>${VARS[k][1].map((t, v) => `<button class="chip" data-g="${g}" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`;
  host.innerHTML = `
    <p>每一組都有 50 顆同樣的種子。調整甲、乙兩組的條件，種 7 天看看發芽了幾顆。</p>${missionHtml(ME_MISSIONS)}
    <div class="demo-stage stick"><canvas id="me-cv" aria-label="甲、乙兩組種子的發芽情形"></canvas></div>
    <p class="demo-out" id="me-info"></p><p class="demo-out" aria-live="polite" id="me-out"></p>
    <div class="demo-two"><div><b>甲組</b>${Object.keys(VARS).map(k => sel('a', k)).join('')}</div><div><b>乙組</b>${Object.keys(VARS).map(k => sel('b', k)).join('')}</div></div>
    <div class="row-btns"><button class="btn primary" id="me-run">▶ 種 7 天</button></div>
    <div class="sec"><b id="me-vq"></b><div class="scen" style="margin-top:6px" role="group" aria-label="變因">${VOPT.map(([k, t]) => `<button class="chip" data-q="${k}">${t}</button>`).join('')}</div></div>`;
  const W = 380, H = 230, x = pen(host.querySelector('#me-cv'), W, H), $ = s => host.querySelector(s);
  const S = { a: { light: 1, water: 1, temp: 1 }, b: { light: 1, water: 1, temp: 1 }, ran: false, at: -99, fair: {}, unfair: false, vq: 0 };
  const kit = missionKit(host, ME_MISSIONS, '#me-out', done);
  const sprout = c => !c.water ? 0 : c.temp ? 44 : 2;       // 光不影響（44／50＝88%）
  const diff = () => Object.keys(VARS).filter(k => S.a[k] !== S.b[k]);
  let clock = 0;
  function pot(c, ox, name, u) {
    rrect(x, ox, 8, 178, 214, 14, c.light ? '#fff8dc' : '#3b4454', '#b9c9bd', 1.5);
    const ink = c.light ? INK : '#fff';
    text(x, name, ox + 22, 26, 15, ink, 'center', true); text(x, `${c.light ? '☀️' : '🌙'} ${c.temp ? '🌡️30°C' : '❄️5°C'} ${c.water ? '💧' : '無水'}`, ox + 108, 26, 12, ink);
    rrect(x, ox + 14, 150, 150, 40, 8, c.water ? '#6a4a30' : '#b7946a', '#4f3825', 1.5);
    const n = S.ran ? Math.round(sprout(c) * clamp((u - 0.25) / 0.6, 0, 1)) : 0;
    for (let k = 0; k < 50; k++) {
      const px = ox + 24 + (k % 10) * 14.4, py = 158 + Math.floor(k / 10) * 6.5;
      x.fillStyle = '#e8d08a'; x.beginPath(); x.ellipse(px, py, 3.2, 2.2, 0, 0, TAU); x.fill();
      if ((k * 7) % 50 < n) { const h = (c.light ? 34 : 52) * clamp((u - 0.25) / 0.75, 0, 1) * (0.8 + (k % 5) * 0.08); path(x, [[px, py], [px + Math.sin(k) * 3, py - h]], c.light ? '#4fa34f' : '#d6d58a', 1.6); [-1, 1].forEach(s => { x.fillStyle = c.light ? '#3f9a48' : '#e4dc8c'; x.beginPath(); x.ellipse(px + Math.sin(k) * 3 + s * 3.4, py - h, 3.6, 1.9, s * -0.4, 0, TAU); x.fill(); }); }
    }
    text(x, S.ran ? `發芽 ${n} / 50 顆` : '還沒開始', ox + 89, 206, 14, ink, 'center', true);
  }
  function draw(t) {
    clock = t; clear(x, W, H); const u = prefersReduced() ? 1 : clamp((t - S.at) / 2, 0, 1);
    pot(S.a, 6, '甲組', u); pot(S.b, 196, '乙組', u);
    if (S.ran && u < 1) { rrect(x, 150, 92, 80, 30, 10, '#fff', '#4a5f52', 1.5); text(x, `第 ${Math.max(1, Math.ceil(u * 7))} 天`, 190, 107, 14, INK, 'center', true); }
  }
  function update() {
    const d = diff();
    host.querySelectorAll('[data-g]').forEach(b => setOn(b, S[b.dataset.g][b.dataset.k] === Number(b.dataset.v)));
    $('#me-info').innerHTML = d.length === 0 ? '兩組條件完全一樣，沒有操作變因。' : d.length === 1 ? `兩組只有「<b>${VARS[d[0]][0]}</b>」不同，它就是操作變因。這是公平的比較 ✔` : `兩組有 <b>${d.length}</b> 個條件不同：${d.map(k => VARS[k][0]).join('、')}。`;
    $('#me-vq').textContent = S.vq < 3 ? `研究「水對發芽的影響」：${VQ[S.vq][0]}` : '✔ 三種變因都找到了';
    kit.check(S); L.kick();
  }
  const L = loop(draw);
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const out = $('#me-out');
    if (b.dataset.g) { S[b.dataset.g][b.dataset.k] = Number(b.dataset.v); S.ran = false; }
    else if (b.id === 'me-run') {
      const d = diff(), na = sprout(S.a), nb = sprout(S.b); S.ran = true; S.at = clock;
      if (!d.length) out.textContent = '兩組條件一樣，結果也一樣，看不出什麼因素有影響。改變其中一個條件試試。';
      else if (d.length > 1) { S.unfair = true; out.textContent = `結果是甲 ${na} 顆、乙 ${nb} 顆，但有 ${d.length} 個條件不同，沒辦法知道是誰造成的！`; }
      else if (d[0] === 'light' && !S.a.water) out.textContent = '兩組都沒有水，都不會發芽，看不出光的影響。先讓兩組都有水。';
      else if (d[0] === 'light' && !S.a.temp) out.textContent = '兩組都太冷，發芽的很少，看不清楚光的影響。先把兩組調到 30 °C。';
      else if (d[0] === 'water' && !S.a.temp) out.textContent = '兩組都太冷，差別很小。先把兩組調到 30 °C 再試一次。';
      else if (d[0] === 'temp' && !S.a.water) out.textContent = '兩組都沒有水，都不會發芽，看不出溫度的影響。';
      else { S.fair[d[0]] = true; out.textContent = `甲 ${na} 顆、乙 ${nb} 顆。${na === nb ? `「${VARS[d[0]][0]}」沒有造成差別。` : `「${VARS[d[0]][0]}」會影響發芽。`}`; }
    } else if (b.dataset.q) { if (S.vq >= 3) return; if (VQ[S.vq][1] === b.dataset.q) { S.vq++; out.textContent = '✔ 答對了！'; } else out.textContent = '✘ 再想想：故意改的是操作，保持一樣的是控制，最後測量的是應變。'; }
    else return;
    update();
  });
  update();
  return () => L.stop();
}

/* ========== 1-3 顯微鏡操作室 ========== */
const SC_MISSIONS = [
  { t: '用低倍（4X 物鏡）對焦，把「p」移到視野中央', ok: s => s.low, say: '複式顯微鏡的影像和玻片移動方向相反：影像在哪邊，玻片就往哪邊移。' },
  { t: '換成高倍（40X 物鏡），用細調節輪和光圈看清楚', ok: s => s.high, say: '高倍的視野範圍小、比較暗，要把光圈調大。' },
  { t: '回答：在複式顯微鏡下，「p」看起來像哪個字？', ok: s => s.letter, say: '影像上下顛倒、左右相反，p 看起來像 d。' },
  { t: '換成解剖顯微鏡，看看影像方向', ok: s => s.diss, say: '解剖顯微鏡的影像方向和實物相同，適合看立體的東西。' }
];
function scopeDemo(host, done) {
  host.innerHTML = `
    <p>玻片上寫了一個很小的字母「p」，旁邊是植物的表皮細胞。操作顯微鏡把它找出來。</p>${missionHtml(SC_MISSIONS)}
    <div class="demo-stage stick"><canvas id="sc-cv" aria-label="顯微鏡的視野和載物臺"></canvas></div>
    <p class="demo-out" id="sc-info"></p><p class="demo-out" aria-live="polite" id="sc-out"></p>
    <div class="scen" role="group" aria-label="顯微鏡種類"><b style="align-self:center">種類</b><button class="chip" data-type="c">複式顯微鏡</button><button class="chip" data-type="d">解剖顯微鏡</button></div>
    <div id="sc-lens"><div class="scen" style="margin-top:6px" role="group" aria-label="目鏡"><b style="align-self:center">目鏡</b><button class="chip" data-eye="10">10X</button><button class="chip" data-eye="15">15X</button></div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="物鏡"><b style="align-self:center">物鏡</b><button class="chip" data-obj="4">4X</button><button class="chip" data-obj="10">10X</button><button class="chip" data-obj="40">40X</button></div></div>
    <div class="scen" style="margin-top:6px" role="group" aria-label="移動玻片"><b style="align-self:center">移動玻片</b><button class="chip" data-mv="-1,0" aria-label="玻片往左">←</button><button class="chip" data-mv="1,0" aria-label="玻片往右">→</button><button class="chip" data-mv="0,1" aria-label="玻片往上">↑</button><button class="chip" data-mv="0,-1" aria-label="玻片往下">↓</button></div>
    <div class="sliders"><label><span id="sc-fl"></span> <b id="sc-fv"></b><input type="range" id="sc-f" min="0" max="100" value="20" aria-label="調節輪"></label>
      <label>光圈 <b id="sc-av"></b><input type="range" id="sc-a" min="5" max="100" value="45" aria-label="光圈大小"></label></div>
    <div class="sec"><b>在複式顯微鏡下，「p」看起來像哪個字？</b><div class="opts chips" id="sc-q">${['b', 'd', 'p', 'q'].map(k => `<button class="btn" data-l="${k}" style="font-size:22px">${k}</button>`).join('')}</div></div>`;
  const W = 380, H = 270, x = pen(host.querySelector('#sc-cv'), W, H), $ = s => host.querySelector(s);
  // 玻片座標：x 向右、y 向上；tx、ty 是字母相對於光軸的位置
  const S = { type: 'c', eye: 10, obj: 4, tx: 54, ty: 38, f: 20, ap: 45, low: false, high: false, letter: false, diss: false };
  const kit = missionKit(host, SC_MISSIONS, '#sc-out', done);
  const R = 116, CX = 128, CY = 132;
  const mag = () => S.type === 'd' ? 30 : S.eye * S.obj;
  const ideal = () => S.type === 'd' ? 50 : { 4: 50, 10: 56, 40: 64 }[S.obj];
  const blur = () => { const d = Math.abs(S.f - ideal()), tol = S.type === 'd' ? 8 : { 4: 7, 10: 5, 40: 3 }[S.obj]; return clamp((d - tol) * (S.obj === 40 && S.type === 'c' ? 1 : 0.6), 0, 14); };
  const bright = () => S.type === 'd' ? 0.95 : clamp(Math.sqrt(S.ap / 100) * Math.pow(40 / mag(), 0.2) * 1.15, 0.1, 1);
  const scale = () => mag() / 40 * 1.05;
  const ring = () => S.type === 'c' && S.obj === 4 ? 11 : 26;      // 「中央」的範圍：低倍時要對準一點，換高倍才找得到
  const off = document.createElement('canvas'); off.width = off.height = R * 4; const o = off.getContext('2d');
  function specimen() {
    const k = scale(), dir = S.type === 'c' ? -1 : 1;      // 複式：旋轉 180 度
    o.setTransform(2, 0, 0, 2, R * 2, R * 2); o.fillStyle = S.type === 'c' ? '#eaf6e4' : '#f7f3e8'; o.fillRect(-R, -R, R * 2, R * 2);
    o.save(); o.scale(dir * k, dir * k); o.translate(S.tx, -S.ty);
    const need = R / k + 4, x0 = Math.floor((-S.tx - need) / 13) - 1, x1 = Math.ceil((-S.tx + need) / 13) + 1, y0 = Math.floor((S.ty - need) / 9) - 1, y1 = Math.ceil((S.ty + need) / 9) + 1;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const px = i * 13 + (((j % 2) + 2) % 2) * 6.5, py = j * 9;
      if (Math.abs(px) > 92 || Math.abs(py) > 74) continue;
      o.fillStyle = (i * 7 + j * 3) % 5 ? '#cfe8bf' : '#bfe0b0'; o.strokeStyle = '#6f9f63'; o.lineWidth = 0.7;
      o.beginPath(); o.roundRect ? o.roundRect(px - 6.2, py - 4.2, 12.4, 8.4, 2) : o.rect(px - 6.2, py - 4.2, 12.4, 8.4); o.fill(); o.stroke();
      o.fillStyle = '#7a5aa8'; o.beginPath(); o.arc(px + 2.6, py + 0.8, 1.1, 0, TAU); o.fill();
    }
    // 自己畫字母 p，任何裝置都一樣
    o.strokeStyle = '#b3261e'; o.lineWidth = 2.6; o.lineCap = 'butt'; o.beginPath(); o.moveTo(-3, -6); o.lineTo(-3, 9); o.stroke(); o.beginPath(); o.arc(0.6, -1.6, 3.8, 0, TAU); o.stroke();
    o.restore();
  }
  function draw() {
    clear(x, W, H); specimen();
    const b = blur(), n = b > 0.3 ? 9 : 1;
    x.save(); x.beginPath(); x.arc(CX, CY, R, 0, TAU); x.clip();
    for (let k = 0; k < n; k++) { x.globalAlpha = 1 / (k + 1); const a = k * 2.4, d = n > 1 ? b * Math.sqrt(k / n) : 0; x.drawImage(off, CX - R + Math.cos(a) * d, CY - R + Math.sin(a) * d, R * 2, R * 2); }
    x.globalAlpha = 1; x.fillStyle = `rgba(0,0,0,${(1 - bright()) * 0.92})`; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(40,60,50,.55)'; x.lineWidth = 1.2; x.beginPath(); x.arc(CX, CY, ring(), 0, TAU); x.stroke(); x.restore();
    x.strokeStyle = '#26332b'; x.lineWidth = 8; x.beginPath(); x.arc(CX, CY, R + 3, 0, TAU); x.stroke();
    // 右側：從上方看載物臺（實物方向）
    text(x, '載物臺（實際的樣子）', 314, 20, 12, DIM, 'center', true); rrect(x, 258, 32, 112, 88, 8, '#3c4a42'); x.save(); x.beginPath(); x.rect(258, 32, 112, 88); x.clip();
    const sx = 314 + S.tx * 0.45, sy = 76 - S.ty * 0.45; rrect(x, sx - 40, sy - 18, 80, 36, 3, 'rgba(215,240,250,.9)', '#8fb0bb', 1); x.strokeStyle = '#b3261e'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(sx - 3, sy - 5); x.lineTo(sx - 3, sy + 8); x.stroke(); x.beginPath(); x.arc(sx + 0.4, sy - 1.4, 3.4, 0, TAU); x.stroke(); x.restore();
    x.strokeStyle = GOLD; x.lineWidth = 2; x.beginPath(); x.arc(314, 76, 9, 0, TAU); x.stroke(); text(x, '黃圈＝鏡頭正下方', 314, 131, 11, DIM);
    // 物鏡長短
    if (S.type === 'c') { text(x, '物鏡', 314, 156, 12, DIM, 'center', true); [4, 10, 40].forEach((m, k) => { const px = 280 + k * 34, h = [22, 36, 54][k], on = S.obj === m; rrect(x, px - 11, 166, 22, 8, 2, on ? GOLD : '#a9b8ae'); rrect(x, px - 8, 174, 16, h, 2, on ? '#f6d98a' : '#d3ddd6', on ? '#8a5a10' : '#93a399', 1.2); text(x, `${m}X`, px, 174 + h + 13, 12, on ? INK : DIM, 'center', on); }); }
    else { text(x, '兩眼觀察', 314, 176, 14, INK, 'center', true); text(x, '影像方向和', 314, 198, 13, DIM); text(x, '實物相同', 314, 216, 13, DIM); }
  }
  const centered = () => Math.hypot(S.tx, S.ty) * scale() < ring();
  const inView = () => Math.hypot(S.tx, S.ty) * scale() < R;
  function update() {
    const c = S.type === 'c', sharp = blur() < 0.5, br = bright(), lit = br > 0.55;
    host.querySelectorAll('[data-type]').forEach(b => setOn(b, b.dataset.type === S.type));
    host.querySelectorAll('[data-eye]').forEach(b => setOn(b, Number(b.dataset.eye) === S.eye));
    host.querySelectorAll('[data-obj]').forEach(b => setOn(b, Number(b.dataset.obj) === S.obj));
    $('#sc-lens').style.display = c ? '' : 'none'; $('#sc-a').disabled = !c;
    $('#sc-fl').textContent = c ? (S.obj === 4 ? '粗調節輪' : '細調節輪') : '調節輪'; $('#sc-fv').textContent = sharp ? '清楚' : '模糊'; $('#sc-av').textContent = !c ? '不需要' : br > 0.92 ? '很亮' : lit ? '剛好' : '太暗';
    const cells = Math.max(1, Math.round(Math.PI * R * R / (117 * scale() * scale())));
    $('#sc-info').innerHTML = c ? `放大倍率 ${S.eye} × ${S.obj} ＝ <b>${S.eye * S.obj} 倍</b>　視野中約 <b>${cells}</b> 個細胞　「p」${centered() ? '在中央 ✔' : inView() ? '還沒到中央' : '不在視野裡'}` : `解剖顯微鏡約 30 倍　「p」${centered() ? '在中央' : inView() ? '還沒到中央' : '不在視野裡'}`;
    if (c && S.obj === 4 && sharp && lit && centered()) S.low = true;
    if (c && S.obj === 40 && sharp && lit && centered() && S.low) S.high = true;
    if (!c && sharp && inView()) S.diss = true;
    kit.check(S); draw();
  }
  $('#sc-f').addEventListener('input', e => { S.f = Number(e.target.value); update(); });
  $('#sc-a').addEventListener('input', e => { S.ap = Number(e.target.value); update(); });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const out = $('#sc-out'), d = b.dataset;
    if (d.type) { S.type = d.type; out.textContent = d.type === 'd' ? '解剖顯微鏡：轉調節輪對焦，看看「p」的方向。' : '複式顯微鏡：先用 4X 物鏡找到目標。'; }
    else if (d.eye) S.eye = Number(d.eye);
    else if (d.obj) { S.obj = Number(d.obj); out.textContent = S.obj === 40 && !S.low ? '先用低倍把目標移到中央，再換高倍，不然很難找到。' : S.obj === 40 ? '視野變小、變暗了。用細調節輪對焦，再把光圈調大。' : ''; }
    else if (d.mv) { const [mx, my] = d.mv.split(',').map(Number), st = S.type === 'd' ? 8 : { 4: 8, 10: 4, 40: 1.5 }[S.obj]; S.tx = clamp(S.tx + mx * st, -70, 70); S.ty = clamp(S.ty + my * st, -56, 56); out.textContent = S.type === 'c' ? `玻片往${b.textContent}，影像卻往反方向移動。` : `標本往${b.textContent}，影像也往同方向移動。`; }
    else if (d.l) { host.querySelectorAll('#sc-q .btn').forEach(q => q.classList.remove('right', 'wrong')); if (d.l === 'd') { b.classList.add('right'); S.letter = true; } else { b.classList.add('wrong'); out.textContent = '✘ 用複式顯微鏡放大「p」看看：上下和左右都反過來。'; } }
    else return;
    update();
  });
  update();
  return () => {};
}

export const DEMOS = {
  life: { title: '生命現象偵探', fn: lifeDemo },
  sphere: { title: '生物圈升降機', fn: sphereDemo },
  method: { title: '種子發芽實驗室', fn: methodDemo },
  scope: { title: '顯微鏡操作室', fn: scopeDemo }
};
export function runDemo(name, host, done) { return DEMOS[name].fn(host, done); }
export { esc };
