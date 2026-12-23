// 啟動與串接：載入內容 → 介面 → 3D 群島（失敗就改用文字清單）→ 時間、開場運鏡、導覽、漫遊
import { state, save, $, $$, toast, prefersReduced, on } from './store.js';
import { initUI, openPanel, closePanel, openList, closeAll, tick, labelInfo, showBubble, placeBubble, hideBubble, pickedItem } from './ui.js';

let C = null, world = null;
const dbg = window.__isle = { ready: false, mode: 'boot', errors: [] };

/* ---------- 時間（循環／即時／白天／黃昏／夜晚） ---------- */
const T0 = performance.now();
function hourNow() {
  const m = state.timeMode;
  if (m === 'day') return 12;
  if (m === 'dusk') return 18;
  if (m === 'night') return 22;
  if (m === 'realtime') { const d = new Date(); return d.getHours() + d.getMinutes() / 60; }
  return (20 + (performance.now() - T0) / 1000 / 7.5) % 24;   // 循環：3 分鐘走完一天，從夜晚開始看星空
}
function todOf(h) {
  if (h >= 7 && h < 17) return 'day';
  if ((h >= 17 && h < 19.5) || (h >= 4.5 && h < 7)) return 'dusk';
  return 'night';
}
function clockTick() { const h = hourNow(); tick(h, todOf(h)); if (world) world.setHour(h); }

/* ---------- 自動導覽 ---------- */
const tour = { on: false, idx: 0, paused: false, t: 0, last: 0, raf: 0, stops: [] };
const STOP_MS = 9000;
function startTour() {
  if (!world) { toast('3D 畫面無法使用，請用「清單」瀏覽'); return; }
  if (world.walking) stopWalk();
  tour.stops = ['center', ...C.islands.map(i => i.id)];
  tour.on = true; tour.idx = 0; tour.paused = false;
  document.body.classList.add('touring');
  $('#tourbar').hidden = false; $('#b-tour').classList.add('on');
  goStop();
  tour.last = performance.now(); cancelAnimationFrame(tour.raf); tour.raf = requestAnimationFrame(tourLoop);
  $('#tour-pause').focus();
}
function goStop() {
  const id = tour.stops[tour.idx], isC = id === 'center';
  const it = isC ? C.center : C.islands.find(i => i.id === id);
  $('#tour-step').textContent = `第 ${tour.idx + 1}/${tour.stops.length} 站`;
  $('#tour-title').textContent = isC ? `🏛 ${it.name}・${it.role}（${it.landmark}）` : `🏝 ${it.name}（${it.landmark}）`;
  $('#tour-text').textContent = it.intro;
  tour.t = 0;
  hideBubble(); closePanel();
  world.focus(id, { panel: false });
  setPauseBtn();
}
function tourLoop(now) {
  if (!tour.on) return;
  tour.raf = requestAnimationFrame(tourLoop);
  const dt = now - tour.last; tour.last = now;
  if (tour.paused || world.busy) { $('#tour-prog').style.width = (tour.t / STOP_MS * 100) + '%'; return; }
  tour.t += dt;
  $('#tour-prog').style.width = Math.min(100, tour.t / STOP_MS * 100) + '%';
  if (tour.t >= STOP_MS) {
    if (tour.idx < tour.stops.length - 1) { tour.idx++; goStop(); }
    else { tour.paused = true; tour.t = STOP_MS; setPauseBtn(); $('#tour-text').textContent += '（導覽結束，可以按「進島」或「結束」）'; }
  }
}
function setPauseBtn() { const b = $('#tour-pause'); b.innerHTML = tour.paused ? '▶<span>繼續</span>' : '⏸<span>暫停</span>'; b.setAttribute('aria-label', tour.paused ? '繼續' : '暫停'); }
function stopTour(goHome = true) {
  if (!tour.on) return;
  tour.on = false; cancelAnimationFrame(tour.raf);
  $('#tourbar').hidden = true; $('#b-tour').classList.remove('on'); document.body.classList.remove('touring');
  if (goHome && world) world.home();
}
$('#tour-prev').addEventListener('click', () => { if (tour.idx > 0) { tour.idx--; goStop(); } });
$('#tour-next').addEventListener('click', () => { if (tour.idx < tour.stops.length - 1) { tour.idx++; goStop(); } });
$('#tour-pause').addEventListener('click', () => { tour.paused = !tour.paused; if (!tour.paused && tour.t >= STOP_MS) { tour.idx = 0; goStop(); } setPauseBtn(); });
$('#tour-stop').addEventListener('click', () => stopTour(true));
$('#tour-open').addEventListener('click', () => { const id = tour.stops[tour.idx]; stopTour(false); openPanel(id); world.focus(id); });

/* ---------- 地面漫遊 ---------- */
function startWalk(id) {
  if (!world) { toast('3D 畫面無法使用，請用「清單」瀏覽'); return; }
  stopTour(false); closeAll();
  world.enterWalk(id);
  document.body.classList.add('walking');
  $('#walkui').hidden = false; $('#b-walk').classList.add('on');
  $('#walk-tip').textContent = innerWidth <= 700 ? '用右下方向鍵移動，拖曳畫面環顧。點居民聊天、點發亮的東西撿起來。' : '地面漫遊：WASD／方向鍵移動，拖曳畫面環顧。走到居民或發亮的東西旁按 E（或直接點）互動。Esc 離開。';
  toast('進入地面漫遊 🚶');
}
function stopWalk() {
  if (!world || !world.walking) return;
  world.exitWalk(); hideBubble();
  document.body.classList.remove('walking');
  $('#walkui').hidden = true; $('#b-walk').classList.remove('on');
}
$('#walk-exit').addEventListener('click', stopWalk);
$$('.dpad .btn').forEach(b => {
  const d = b.dataset.dir;
  const on1 = e => { e.preventDefault(); if (world) world.setPad(d, true); b.classList.add('on'); };
  const off = () => { if (world) world.setPad(d, false); b.classList.remove('on'); };
  b.addEventListener('pointerdown', on1); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
  b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') on1(e); });
  b.addEventListener('keyup', off);
  b.addEventListener('contextmenu', e => e.preventDefault());
});

/* ---------- 給介面用的動作 ---------- */
const api = {
  home() { stopTour(false); stopWalk(); if (world) world.home(); },
  focus(id) {
    stopTour(false);
    openPanel(id);
    if (world && !world.walking) world.focus(id);
  },
  startTour() { tour.on ? stopTour(true) : startTour(); },
  toggleWalk() { world && world.walking ? stopWalk() : startWalk(); },
  setTimeMode() { clockTick(); },
  setBackground(hex) { if (world) world.setBackground(hex); },
  setReduced(b) { if (world) world.setReduced(b); },
  endTalk() { if (world) world.endTalk(); },
  setPaused(b) { if (world) world.setPaused(b); },
  refreshLabels() { if (world) world.refreshLabels(); },
  escape() { if (tour.on) stopTour(true); else if (world && world.walking) stopWalk(); }
};

const hooks = {
  labelInfo,
  onPickIsland(id) {
    if (world && world.cinemaActive) { world.skipCinema(); return; }
    if (tour.on) stopTour(false);
    hideBubble();
    openPanel(id);
    if (!world.walking) world.focus(id);
  },
  onPickResident(resId, x, y) { showBubble(resId, x, y); },
  onBubbleMove(x, y) { placeBubble(x, y); },
  onPick(pid, item) { state.taken[pid] = Date.now(); save(); pickedItem(item); },
  syncPickups() { if (world) world.syncPickups(state.taken); },
  toast
};

function withTimeout(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('載入逾時')), ms))]); }

async function boot() {
  const res = await fetch('data/content.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('讀不到 data/content.json');
  C = await res.json();
  C.extraLabel = '學習目標';
  C.animals = [{ id: 'squirrel' }, { id: 'rabbit' }, { id: 'duck' }, { id: 'butterfly' }];
  document.title = C.site.title;
  initUI(C, api);
  clockTick(); setInterval(clockTick, 250);

  try {
    const { createWorld } = await withTimeout(import('./world.js'), 15000);
    world = await withTimeout(createWorld($('#stage'), C, hooks), 15000);
    dbg.mode = '3d';
  } catch (err) {
    console.warn('3D 無法使用，改用文字清單：', err && err.message);
    world = null; dbg.mode = 'list';
    document.body.classList.add('nogl');
    const n = $('#fallback-note'); n.hidden = false;
    n.textContent = '3D 畫面目前無法使用（瀏覽器不支援 WebGL，或網路無法載入 3D 元件），已改成文字清單，所有內容、學習單、動手玩和測驗都可以使用。';
    n.classList.add('inline'); document.querySelector('.list-in').prepend(n);
    openList();
  }
  if (world) {
    world.setReduced(prefersReduced());
    applyBg();
    world.setHour(hourNow());
    world.syncPickups(state.taken);
    on('progress', () => world.refreshLabels());
    const intro = $('#intro');
    if (!prefersReduced()) {
      intro.hidden = false;
      world.startCinema(() => { intro.hidden = true; });
      const skip = () => world.skipCinema();
      $('#intro-skip').addEventListener('click', skip);
      $('#stage').addEventListener('pointerdown', skip);
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && world.cinemaActive) skip(); });
    } else { world.startCinema(() => {}); world.skipCinema(); }
  }
  dbg.C = C; dbg.world = world; dbg.state = state; dbg.tour = tour; dbg.ready = true;
}
function applyBg() { const v = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); if (v && world) world.setBackground(v); }

boot().catch(err => {
  console.error(err);
  dbg.errors.push(String(err));
  const n = $('#fallback-note'); n.hidden = false; n.textContent = '網站載入失敗，請重新整理。如果是直接雙擊打開檔案，請改用網址開啟（例如 python -m http.server）。';
});
