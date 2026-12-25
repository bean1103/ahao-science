// 啟動與串接：載入內容 → 介面 → 3D 群島（失敗就改用文字清單）→ 時間、開場運鏡、導覽、漫遊、冒險者
import { state, save, $, $$, toast, prefersReduced, on, pref, setPref } from './store.js';
import { initUI, openPanel, closePanel, openList, closeAll, tick, labelInfo, showBubble, showAnimal, placeBubble, hideBubble,
  pickedItem, heroLook, setCur, maybeAskHero, ANIMALS } from './ui.js';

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
  return (17.6 + (performance.now() - T0) / 1000 / 6.25) % 24;   // 循環：2.5 分鐘走完一天，從傍晚開始
}
function todOf(h) {
  if (h >= 7 && h < 17) return 'day';
  if ((h >= 17 && h < 19.5) || (h >= 4.5 && h < 7)) return 'dusk';
  return 'night';
}
function clockTick() { const h = hourNow(); tick(h, todOf(h)); if (world) world.setHour(h); }

/* ---------- 自動導覽 ---------- */
const tour = { on: false, idx: 0, paused: false, t: 0, last: 0, raf: 0, stops: [] };
const STOP_MS = 5500;
const stopMs = () => prefersReduced() ? 8000 : STOP_MS;
function startTour() {
  if (!world) { toast('3D 畫面無法使用，請用「清單」瀏覽'); return; }
  if (world.walking) stopWalk();
  tour.stops = [...C.islands.map(i => i.id), 'center'];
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
  $('#tour-text').textContent = isC ? it.intro : `${it.intro} 重點：${it.points[0]}`;
  tour.t = 0;
  hideBubble(); closePanel();
  world.focus(id, { panel: false });
  setPauseBtn();
}
function tourLoop(now) {
  if (!tour.on) return;
  tour.raf = requestAnimationFrame(tourLoop);
  const dt = now - tour.last; tour.last = now;
  if (tour.paused || world.busy) { $('#tour-prog').style.width = (tour.t / stopMs() * 100) + '%'; return; }
  tour.t += dt;
  $('#tour-prog').style.width = Math.min(100, tour.t / stopMs() * 100) + '%';
  if (tour.t >= stopMs()) {
    if (tour.idx < tour.stops.length - 1) { tour.idx++; goStop(); }
    else { stopTour(true); toast('導覽結束，回到全景 🗺'); }
  }
}
function setPauseBtn() { const b = $('#tour-pause'); b.innerHTML = tour.paused ? '▶<span>繼續</span>' : '⏸<span>暫停</span>'; b.setAttribute('aria-label', tour.paused ? '繼續' : '暫停'); }
function stopTour(goHome = true) {
  if (!tour.on) return;
  tour.on = false; cancelAnimationFrame(tour.raf);
  $('#tourbar').hidden = true; $('#b-tour').classList.remove('on'); document.body.classList.remove('touring');
  if (goHome && world) world.home();
}
function pauseTour() { if (tour.on && !tour.paused) { tour.paused = true; setPauseBtn(); } }
$('#tour-prev').addEventListener('click', () => { if (tour.idx > 0) { tour.idx--; goStop(); } });
$('#tour-next').addEventListener('click', () => { if (tour.idx < tour.stops.length - 1) { tour.idx++; goStop(); } else { stopTour(true); } });
$('#tour-pause').addEventListener('click', () => { tour.paused = !tour.paused; setPauseBtn(); });
$('#tour-stop').addEventListener('click', () => stopTour(true));
$('#tour-open').addEventListener('click', () => { const id = tour.stops[tour.idx]; stopTour(false); goIsland(id); });

/* ---------- 地面漫遊 ---------- */
function startWalk(id) {
  if (!world) { toast('3D 畫面無法使用，請用「清單」瀏覽'); return; }
  stopTour(false); closeAll();
  world.enterWalk(id);
  document.body.classList.add('walking');
  $('#walkui').hidden = false; $('#b-walk').classList.add('on');
  const tip = $('#walk-tip');
  tip.textContent = innerWidth <= 700 ? '用右下方向鍵移動，拖曳畫面環顧。點居民聊天、點發亮的東西撿起來。' : '地面漫遊：WASD／方向鍵移動，拖曳畫面環顧。走到居民或發亮的東西旁按 E（或直接點）互動。Esc 回鳥瞰。';
  tip.classList.remove('fade'); void tip.offsetWidth; tip.classList.add('fade');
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

/* ---------- 去某座島：冒險者沿橋走過去，鏡頭弧線飛近，運鏡結束才打開面板 ---------- */
function goIsland(id) {
  stopTour(false); hideBubble();
  if (!world || world.walking) { openPanel(id); return; }
  if (world.heroOn) world.heroGo(id);
  closePanel();
  world.focus(id, { done: () => openPanel(id) });
}

/* ---------- 給介面用的動作 ---------- */
const api = {
  home() { stopTour(false); stopWalk(); if (world) world.home(); },
  focus: goIsland,
  startTour() { tour.on ? stopTour(true) : startTour(); },
  toggleWalk() { world && world.walking ? stopWalk() : startWalk(); },
  setTimeMode() { clockTick(); },
  setBackground(hex, name) { if (world) world.setBackground(hex, name); },
  setReduced(b) { if (world) world.setReduced(b); },
  setQuality(low) { if (world) world.setQuality(low); },
  replayIntro() { if (world) { closeAll(); playIntro(true); } },
  setHero(look) { if (world) world.setHero(look); },
  endTalk() { if (world) world.endTalk(); },
  wave(resId) { if (world) world.wave(resId); },
  setPaused(b) { if (world) world.setPaused(b); },
  refreshLabels() { if (world) world.refreshLabels(); },
  escape() { if (tour.on) stopTour(true); else if (world && world.walking) stopWalk(); }
};

const hooks = {
  labelInfo,
  onPickIsland(id) {
    if (world && world.cinemaActive) { world.skipCinema(); return; }
    goIsland(id);
  },
  onPickResident(resId, x, y) { pauseTour(); showBubble(resId, x, y); },
  onPickAnimal(kind, x, y) { pauseTour(); showAnimal(kind, x, y); },
  onBubbleMove(x, y) { placeBubble(x, y); },
  onPick(pid, item) { state.taken[pid] = Date.now(); save(); pickedItem(item); },
  syncPickups() { if (world) world.syncPickups(state.taken); },
  heroArrived(id) { setCur(id); },
  userMoved() { pauseTour(); },
  autoLow(fps) { setPref('low', true); const c = $('#s-low'); if (c) { c.setAttribute('aria-pressed', 'true'); c.classList.add('on'); } toast(`畫面有點慢（約 ${fps} FPS），已自動改成低畫質；可在設定切回。`); },
  toast
};

function withTimeout(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('載入逾時')), ms))]); }

function playIntro(force) {
  const intro = $('#intro');
  const short = !force && pref('introSeen');
  if (prefersReduced()) { world.startCinema(() => {}); world.skipCinema(); afterIntro(); return; }
  intro.hidden = false;
  world.startCinema(() => { intro.hidden = true; afterIntro(); }, short ? 0.45 : 1);
  setPref('introSeen', true);
}
let introBound = false;
function afterIntro() { setTimeout(maybeAskHero, 300); }

async function boot() {
  const res = await fetch('data/content.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('讀不到 data/content.json');
  C = await res.json();
  C.extraLabel = '學習目標';
  C.animals = ANIMALS;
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
    n.textContent = '3D 畫面目前無法使用（瀏覽器不支援 WebGL，或網路無法載入 3D 元件），已改成文字清單：所有內容、導師對話、學習單、動手玩、挑戰和測驗都可以使用。';
    n.classList.add('inline'); document.querySelector('.list-in').prepend(n);
    openList();
    setTimeout(maybeAskHero, 400);
  }
  if (world) {
    world.setReduced(prefersReduced());
    world.setQuality(!!pref('low'));
    applyBg();
    world.setHour(hourNow());
    world.syncPickups(state.taken);
    world.setHero(heroLook());
    on('progress', () => world.refreshLabels());
    if (!introBound) {
      introBound = true;
      const skip = () => { if (world.cinemaActive) world.skipCinema(); };
      $('#intro-skip').addEventListener('click', skip);
      $('#stage').addEventListener('pointerdown', skip);
      document.addEventListener('keydown', () => skip());
    }
    playIntro(false);
  }
  dbg.C = C; dbg.world = world; dbg.state = state; dbg.tour = tour; dbg.ready = true;
}
function applyBg() { const v = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); if (v && world) world.setBackground(v, document.documentElement.dataset.theme); }

boot().catch(err => {
  console.error(err);
  dbg.errors.push(String(err));
  const n = $('#fallback-note'); n.hidden = false; n.textContent = '網站載入失敗，請重新整理。如果是直接雙擊打開檔案，請改用網址開啟（例如 python -m http.server）。';
});
