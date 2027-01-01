/* 八上第五章、第六章的課本關鍵字小互動。共用工具和卡片外殼在 kw-play.js。
   圖片（kw-art/g8-5、g8-6）只有物品和場景；溫度、液面、曲線、原子都在這裡計算。 */
KW_PLAY.add(({ W, H, INK, clamp, dot, rr, txt, arrow, label, ring, rnd }) => {
  const HOT = '#d8483b', COLD = '#2f6fd0', ease = u => u * u * (3 - 2 * u), mixN = (a, b, u) => a + (b - a) * u;

  /* ---------- 共用畫法 ---------- */
  function ground(x, a, b){ const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a || '#f7f2e8'); g.addColorStop(1, b || '#e4dac8'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  // 去背的圖：以中心點和高度擺放
  function put(x, im, cx, cy, h, o){
    o = o || {}; const w = h * im.width / im.height; x.save(); x.translate(cx, cy); if(o.rot) x.rotate(o.rot); if(o.flip) x.scale(-1, 1);
    if(o.alpha != null) x.globalAlpha *= o.alpha; if(o.shadow !== false){ x.shadowColor = 'rgba(60,45,30,.3)'; x.shadowBlur = 7; x.shadowOffsetY = 4; }
    x.drawImage(im, -w / 2, -h / 2, w, h); x.restore();
  }
  function pill(x, s, px, py, color, size){ size = size || 13; txt(x, '', 0, 0, size); const w = x.measureText(s).width + 16; x.fillStyle = 'rgba(255,255,255,.94)'; rr(x, px - w / 2, py - 11, w, 22, 11); x.fill(); txt(x, s, px, py, size, color); }
  function glow(x, px, py, r, c, a){ if(a <= 0) return; const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(' + c + ',' + a + ')'); g.addColorStop(1, 'rgba(' + c + ',0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  // 把圖染上一層顏色；paint(c, w, h) 在圖的像素範圍裡畫
  function tinted(im, paint){ const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; paint(q, c.width, c.height); return c; }
  // 沒點火的酒精燈：把圖上面的火焰擦掉
  const OFF = new WeakMap(); function lampAt(x, im, cx, cy, h, lit, o){ if(!lit && !OFF.has(im)){ const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d'); q.drawImage(im, 0, 0); q.clearRect(0, 0, c.width, c.height * FLAME); OFF.set(im, c); } put(x, lit ? im : OFF.get(im), cx, cy, h, o); }
  const flat = (im, color) => tinted(im, (q, w, h) => { q.fillStyle = color; q.fillRect(0, 0, w, h); });
  // 有光澤的原子球
  function ball(x, px, py, r, color, name, dark){
    x.save(); x.shadowColor = 'rgba(50,40,30,.35)'; x.shadowBlur = r * .4; x.shadowOffsetY = r * .2; dot(x, px, py, r, color); x.restore();
    let g = x.createRadialGradient(px - r * .35, py - r * .4, r * .05, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.28, 'rgba(255,255,255,.3)'); g.addColorStop(.62, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.38)'); dot(x, px, py, r, g);
    if(name) txt(x, name, px, py + 1, Math.max(10, r * .95), dark ? INK : '#fff');
  }
  const ATOM = { H: ['#e9edf2', 1], O: ['#d8392f'], C: ['#3d4148'], N: ['#3566d6'], He: ['#4fb9cf'], Na: ['#8a5bc4'], Cl: ['#4ba547'] };
  const atom = (x, n, px, py, r) => ball(x, px, py, r, ATOM[n][0], n, ATOM[n][1]);
  const water = (x, px, py, r) => { atom(x, 'H', px - r * .95, py + r * .75, r * .68); atom(x, 'H', px + r * .95, py + r * .75, r * .68); atom(x, 'O', px, py, r); };
  function panel(x, a, b, w, h){ x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, a, b, w, h, 10); x.fill(); }
  function axes(x, a, b, w, h, sx, sy){ x.strokeStyle = INK; x.lineWidth = 1.6; x.beginPath(); x.moveTo(a, b - h); x.lineTo(a, b); x.lineTo(a + w, b); x.stroke(); txt(x, sy, a + 4, b - h - 8, 10, INK, 'left'); txt(x, sx, a + w, b + 10, 10, INK, 'right'); }
  function curve(x, ps, c){ x.strokeStyle = c; x.lineWidth = 2.6; x.lineJoin = 'round'; x.beginPath(); ps.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }
  function chip(x, s, px, py, c){ txt(x, '', 0, 0, 13); const w = Math.max(34, x.measureText(s).width + 18); x.save(); x.shadowColor = 'rgba(60,45,30,.35)'; x.shadowBlur = 5; x.shadowOffsetY = 3; x.fillStyle = c || '#fff'; rr(x, px - w / 2, py - 14, w, 28, 8); x.fill(); x.restore(); txt(x, s, px, py + .5, 13, c ? '#fff' : INK); }
  // 虛線框：可以放東西的地方
  function hole(x, a, b, w, h, on){ x.save(); x.setLineDash(on ? [] : [5, 4]); x.strokeStyle = on ? '#2f9e5f' : 'rgba(59,42,30,.55)'; x.lineWidth = 2; x.fillStyle = 'rgba(255,255,255,.45)'; rr(x, a, b, w, h, 9); x.fill(); x.stroke(); x.restore(); }

  /* ---------- 流程：用 await 一步一步往下走 ---------- */
  function flowOf(k){
    const f = {
      wait: ms => new Promise(r => k.later(ms, r)),
      say: (m, ms, cls) => { k.say(m, cls === undefined ? 'ok' : cls); k.buttons([]); return f.wait(ms || 2000); },
      ask: (q, ans, opts) => new Promise(r => k.pick(q, ans, opts, () => { k.buttons([]); r(); })),
      press: (m, b) => new Promise(r => { k.say(m); k.buttons([[b, () => { k.buttons([]); r(); }]]); }),
      until: fn => new Promise(r => { const t = () => fn() ? r() : k.later(80, t); t(); }),
      // 拖東西到對的位置。item：x,y,want；zone：id,x,y,w,h（中心和大小），at(i) 是放好以後的位置
      place: (items, zones, done) => new Promise(r => {
        let cur = null; items.forEach(i => { i.hx = i.tx = i.x; i.hy = i.ty = i.y; });
        k.pointer((px, py, d) => {
          if(d){ if(!cur){ let m = 36; items.forEach(i => { const q = Math.hypot(i.x - px, i.y - py); if(!i.ok && q < m){ m = q; cur = i; } }); } if(cur){ cur.held = true; cur.x = px; cur.y = clamp(py, 6, H - 6); } return; }
          const i = cur; cur = null; if(!i) return; i.held = false;
          const z = zones.find(q => Math.abs(i.x - q.x) < q.w / 2 + 8 && Math.abs(i.y - q.y) < q.h / 2 + 8 && !(q.one && q.full));
          if(!z) return; if(z.id !== i.want){ k.say((z.no && z.no(i)) || i.no || '不是這裡，再想想', 'no'); return; }
          const n = z.n = (z.n || 0) + 1, p = z.at ? z.at(n - 1, i) : [z.x, z.y]; z.full = true; i.ok = z; i.tx = p[0]; i.ty = p[1]; if(done) done(i, z); else if(i.say) k.say(i.say, 'ok');
          if(items.every(q => q.ok)){ k.pointer(null); k.later(900, r); }
        }, n => { // 示範：抓起一個往框的方向拖；有好幾個框時只到中間，不洩漏答案
          const L = items.filter(i => !i.ok && !i.held), Z = zones.filter(z => !(z.one && z.full)); if(!L.length || !Z.length) return null;
          const i = L[n % L.length], m = q => Z.reduce((a, z) => a + z[q], 0) / Z.length; return [[i.x, i.y], [clamp(m('x'), 16, W - 16), clamp(m('y'), 16, H - 24)]];
        });
      }),
    };
    return f;
  }
  const glide = (items, dt) => items.forEach(i => { if(!i.held && i.tx != null){ const q = Math.min(1, dt * 9); i.x += (i.tx - i.x) * q; i.y += (i.ty - i.y) * q; } });
  // 每個遊戲寫成 go(k, f)：先設定 k.draw，再用 await 走流程
  const game = (q, go) => ({ q, wide: true, start(k){ go(k, flowOf(k)); } });
  // 熱的小點：從 a 飄到 b
  function heat(x, t, a, b, n, spread){ for(let i = 0; i < n; i++){ const u = (t * .45 + i / n) % 1, o = Math.sin(i * 2.4) * (spread || 8); x.globalAlpha = Math.sin(u * Math.PI); dot(x, mixN(a[0], b[0], u) + o, mixN(a[1], b[1], u) + Math.cos(i * 1.7) * (spread || 8) * .6, 3, '#ff8a3c', '#fff'); } x.globalAlpha = 1; }
  // 三腳架、酒精燈、燒杯一組：cx 中心、by 桌面、s 比例（1 是 130 高）
  function stove(x, I, cx, by, s, cup, ch, lit){ put(x, I.tripod, cx, by - 38 * s, 76 * s); lampAt(x, I.lamp, cx, by - 27 * s, 54 * s, lit !== false, { shadow: false }); if(cup) put(x, cup, cx, by - 76 * s - ch / 2 + 3, ch); }

  /* 圖上固定的位置（佔整張圖的比例），換圖時只改這裡 */
  const TUBE = { x: .503, top: .02, mid: .3, w: .05 };    // 錐形瓶上的細玻璃管
  const BULB = { x: .5, top: .06, low: .86, w: .22 };    // 空白溫度計的細管
  const CLOTH = { x: .5, top: .16, low: .64, w: .1 };   // 包布溫度計露出來的細管
  const FLAME = .285;                                     // 酒精燈的火焰佔圖上方多少
  const WELL = [[.5, .21], [.815, .43], [.675, .785], [.327, .785], [.19, .43]]; // 梅花盤外圈五格
  // 在圖的細管裡畫液柱，u 是 0～1 的高度
  function column(x, im, cx, cy, h, G, u, color){ const w = h * im.width / im.height, a = cx + (G.x - .5) * w, y0 = cy - h / 2 + (G.low || G.mid) * h, y1 = cy - h / 2 + G.top * h, y = mixN(y0, y1, clamp(u, 0, 1)), q = Math.max(2.4, G.w * w); x.fillStyle = color || HOT; rr(x, a - q / 2, y, q, Math.max(q, y0 - y + 2), q / 2); x.fill(); return [a, y]; }

  /* 敲、通電、加熱的測試臺。O 是正在測的東西，回傳的函式做完一個動作才往下 */
  function bench(k, I, J, E, O){
    let act = '', u = 0, t = 0, hit = false; const LEN = 104;
    k.draw((x, dt) => {
      if(!k.ready(I) || !k.ready(J) || !k.ready(E)) return; t += dt; ground(x); if(act) u = Math.min(1, u + dt / (act === 'hit' ? 1.5 : 2.4));
      if(!act || act === 'hit'){ const blow = act ? Math.abs(Math.sin(clamp(u, 0, 1) * Math.PI * 3)) : 0; if(u > .5) hit = true; const q = hit ? O.broken : O.block; x.fillStyle = '#8d969f'; rr(x, 90, 150, 160, 16, 4); x.fill(); put(x, q[0][q[1]], 170, 152 - q[2] / 2, q[2]); if(act && u < 1) put(x, I.hammer, 214, 84 - blow * 44, 46, { rot: blow * .5 }); pill(x, O.name, 170, 180, INK, 13); return; }
      const rod = O.rod[0][O.rod[1]], rh = Math.min(24, LEN * rod.height / rod.width * 1.1) , on = act === 'power' && u > .25;
      if(act === 'power'){ const Y = 62; x.strokeStyle = '#39424d'; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); x.moveTo(120, 156); x.lineTo(30, 156); x.lineTo(30, Y); x.lineTo(68, Y); x.moveTo(160, Y); x.lineTo(310, Y); x.lineTo(310, 156); x.lineTo(220, 156); x.stroke();
        if(rod.width / rod.height > 2) x.drawImage(rod, 114 - LEN / 2, Y - rh / 2, LEN, rh); else { x.beginPath(); x.moveTo(60, Y); x.lineTo(168, Y); x.stroke(); put(x, rod, 114, Y, 50); } put(x, E.battery, 170, 156, 42); const lit = on && O.lit; if(lit) glow(x, 246, Y - 30, 60, '255,205,80', .9); put(x, E['bulb-off'], 246, Y - 22, 62); if(lit) put(x, E['bulb-on'], 246, Y - 22, 62, { shadow: false });
        if(lit) for(let i = 0; i < 9; i++){ const a = (t * .25 + i / 9) % 1, L = [[310, 156], [310, Y], [30, Y], [30, 156], [310, 156]], d = a * 748, p = d < 94 ? [310, 156 - d] : d < 374 ? [310 - (d - 94), Y] : d < 468 ? [30, Y + d - 374] : [30 + d - 468, 156]; if(!(p[1] === 156 && p[0] > 120 && p[0] < 220)) dot(x, p[0], p[1], 3.6, COLD, '#fff'); }
        pill(x, O.name, 114, Y + 38, INK, 13); return; }
      x.drawImage(rod, 70, 74, 220, 20); const g = x.createLinearGradient(70, 0, 70 + 260 * u, 0); g.addColorStop(0, 'rgba(255,60,10,.85)'); g.addColorStop(1, 'rgba(255,140,40,0)'); x.fillStyle = g; x.fillRect(70, 75, 220 * u, 18); put(x, J.lamp, 84, 130, 78); pill(x, Math.round(25 + 60 * u * u) + '℃', 270, 46, u > .6 ? HOT : INK, 14); pill(x, O.name, 180, 116, INK, 13);
    });
    const go = a => { act = a; u = 0; return new Promise(r => { const w = () => u === 1 ? r() : k.later(80, w); k.later(80, w); }); };
    go.reset = () => { act = 'power'; u = 0; O.wait = 1; }; return go;
  }
  // 原子：中間是質子（紅）和中子（灰），外圈是電子，第一圈 2 個、第二圈 8 個
  function shell(x, cx, cy, p, n, e, t, s){
    const all = []; for(let i = 0, a = p, b = n; a + b > 0; i++){ if(a && (!b || i % 2 === 0 || a > b + 1)){ all.push(1); a--; } else { all.push(0); b--; } }
    [34, 66].forEach((r, i) => { if(i && e < 3 && p < 3) return; x.strokeStyle = 'rgba(47,111,208,.4)'; x.lineWidth = 1.4; x.beginPath(); x.arc(cx, cy, (r + 12) * s, 0, 7); x.stroke(); });
    all.map((q, i) => ({ q, r: i ? 6.2 * Math.sqrt(i) : 0, a: i * 2.4 })).reverse().forEach(o => ball(x, cx + Math.cos(o.a) * o.r, cy + Math.sin(o.a) * o.r, 8, o.q ? '#d8483b' : '#a2a8b0', o.q ? '＋' : ''));
    for(let i = 0; i < e; i++){ const q = i < 2 ? 0 : 1, m = q ? Math.min(8, e - 2) : Math.min(2, e), a = t * (q ? .7 : 1.1) + (q ? i - 2 : i) * 2 * Math.PI / m, r = q ? 78 : 46; ball(x, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 6, '#2f6fd0', '－'); }
  }

  // 七上第一到四章（kw-play-g7.js）也用這套工具
  KW_PLAY.kit = { HOT, COLD, ease, mixN, ground, put, pill, glow, tinted, flat, ball, atom, water, panel, chip, hole, stove, glide, heat, game };

  return {
    /* ===== 5-1 溫度與溫度計 ===== */
    'g8_k51-1': game('同一盆水，兩手感覺一樣？', async (k, f) => {
      const I = k.images('g8-5', ['hand', 'basin']), Z = [{ id: 'c', x: 58, y: 142, w: 92, h: 70 }, { id: 'h', x: 282, y: 142, w: 92, h: 70 }];
      const L = { x: 130, y: 44, want: 'c', no: '左手先泡冷水', say: '左手變冷了' }, R = { x: 210, y: 44, want: 'h', no: '右手先泡熱水', say: '右手變熱了', flip: true }, hs = [L, R]; let cold, warm, t = 0, feel = 0;
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; ground(x); cold = cold || flat(I.hand, 'rgba(60,130,235,.34)'); warm = warm || flat(I.hand, 'rgba(235,70,40,.34)'); glide(hs, dt);
        [['冷水', 58, '90,160,240', COLD], ['常溫水', 170, '', INK], ['熱水', 282, '245,110,60', HOT]].forEach(([s, a, c, d]) => { put(x, I.basin, a, 148, 58); if(c) glow(x, a, 140, 40, c, .5); pill(x, s, a, 184, d, 12); });
        hs.forEach(h => { const was = h.ok || h.was; if(h.ok) h.was = h.ok; put(x, was ? h.flip ? warm : cold : I.hand, h.x, h.y - 14, 86, { flip: h.flip }); });
        if(feel){ pill(x, '好熱！', 118, 20, HOT); pill(x, '好冷！', 222, 20, COLD); }
      });
      k.say('左手泡冷水，右手泡熱水'); Z.forEach(z => { z.at = () => [z.x, 112]; });
      await f.place(hs, Z); await f.say('等一下，再一起換到中間', 900, ''); hs.forEach(h => { h.ok = null; }); L.no = R.no = '兩隻手都放中間'; L.want = R.want = 'm'; L.say = R.say = '另一隻手也放進來';
      await f.place(hs, [{ id: 'm', x: 170, y: 142, w: 92, h: 76, at: (n, i) => [i === L ? 150 : 190, 112] }]);
      await f.ask('左手剛泡冷水，現在覺得？', '比較熱', [['比較冷', '和剛剛的冷水比一比'], ['比較熱']]); feel = 1; await f.say('同一盆水，感覺卻相反！', 2200);
      await f.ask('想知道真正的冷熱，要靠？', '溫度計', [['用手摸', '手剛剛就被騙了'], ['溫度計']]); k.win('物體冷熱的程度，叫溫度');
    }),

    'g8_k51-2': game('紅色的水，為什麼會往上爬？', async (k, f) => {
      const I = k.images('g8-5', ['flask', 'basin']); let T = 25, show = 25, hide = false, thin = 0, t = 0; const u = v => (v - 5) / 62;
      const slide = () => k.slider(['冷水', '熱水'], 30, s => { T = 10 + s / 2; });
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; show += (T - show) * Math.min(1, dt * 2.2); ground(x); const cx = 120, cy = 102, h = 196;
        put(x, I.basin, cx, 146, 92); x.save(); x.beginPath(); x.rect(0, 0, W, 146); x.clip(); put(x, I.flask, cx, cy, h, { shadow: false }); x.restore(); // 瓶子泡在水裡：水面下只看得到淡淡的
        x.save(); x.beginPath(); x.ellipse(cx, 141, 50, 21, 0, 0, 7); x.rect(0, 146, W, 0); x.clip(); put(x, I.flask, cx, cy, h, { alpha: .35, shadow: false }); x.restore(); const p = column(x, I.flask, cx, cy, h, TUBE, u(show) * (1 + thin * .35), '#c8322b');
        glow(x, cx, 150, 46, T > 30 ? '245,110,60' : '90,160,240', Math.abs(T - 30) / 60);
        const y = v => cy - h / 2 + mixN(TUBE.mid, TUBE.top, u(v)) * h; if(hide) [[10, '10℃'], [60, '60℃']].forEach(([v, s]) => { x.strokeStyle = INK; x.lineWidth = 1.4; x.beginPath(); x.moveTo(p[0] - 10, y(v)); x.lineTo(p[0] + 22, y(v)); x.stroke(); txt(x, s, p[0] + 42, y(v), 12); });
        pill(x, hide ? '水溫：？' : '水溫 ' + Math.round(show) + '℃', 262, 60, T > 30 ? HOT : COLD, 15); if(!hide && Math.abs(show - 25) > 4) pill(x, '水變' + (show > 25 ? '胖，往上擠' : '瘦，往下縮'), 262, 96, INK, 13);
      });
      k.say('拉到熱水，看紅色液面'); slide(); await f.until(() => show > 52); k.say('受熱膨脹，液面上升', 'ok'); await f.wait(1700); k.say('換拉到冷水看看'); await f.until(() => show < 17);
      await f.say('遇冷收縮，液面下降'); T = 35; await f.say('放進一盆不知溫度的水', 2200, ''); hide = true;
      await f.ask('液面在中間，水溫大約是？', '35℃', [['5℃', '比 10℃ 的線還高喔'], ['35℃'], ['80℃', '沒有超過 60℃ 的線']]); await f.say('對照刻度，就能讀溫度');
      await f.ask('玻璃管換細一點，液面會？', '升得更高', [['升得更高'], ['變低', '水一樣多，管子變窄了']]); thin = 1; await f.wait(900); k.win('這就是溫度計的原理');
    }),

    'g8_k51-3': game('25℃ 和 77℉，誰比較熱？', async (k, f) => {
      const I = k.images('g8-5', ['thermo', 'b-mix', 'b-boil']); let c = 40, show = 40, near = 0; const hit = v => Math.abs(c - v) < 2.5;
      k.draw((x, dt) => {
        if(!k.ready(I)) return; show += (c - show) * Math.min(1, dt * 8); ground(x); const cx = 170, cy = 100, h = 184, G = BULB, y = v => cy - h / 2 + mixN(G.low, G.top, (v + 10) / 120) * h;
        put(x, I['b-mix'], 46, 134, 78, { alpha: hit(0) ? 1 : .35 }); put(x, I['b-boil'], 294, 134, 78, { alpha: hit(100) ? 1 : .35 }); pill(x, '冰水', 46, 84, COLD, 12); pill(x, '沸水', 294, 84, HOT, 12);
        put(x, I.thermo, cx, cy, h); column(x, I.thermo, cx, cy, h, G, (show + 10) / 120);
        for(let v = 0; v <= 100; v += 10){ const b = v % 50 ? 5 : 9; x.strokeStyle = INK; x.lineWidth = 1; x.beginPath(); x.moveTo(cx - 14, y(v)); x.lineTo(cx - 14 - b, y(v)); x.moveTo(cx + 14, y(v)); x.lineTo(cx + 14 + b, y(v)); x.stroke(); if(v % 50 === 0){ txt(x, String(v), cx - 36, y(v), 11, COLD); txt(x, String(v * 1.8 + 32), cx + 38, y(v), 11, HOT); } }
        pill(x, Math.round(c) + ' ℃', 62, 26, COLD, 17); pill(x, Math.round(c * 1.8 + 32) + ' ℉', 278, 26, HOT, 17); txt(x, '＝', 110, 27, 15);
      });
      const find = async (m, v) => { k.say(m); k.slider(['低', '高'], (c + 10) / 1.2, s => { c = -10 + s * 1.2; }); let n = 0; await f.until(() => (n = hit(v) ? n + 1 : 0) > 8); c = v; };
      await find('拉到水結冰的溫度', 0); await f.say('冰點：0℃＝32℉'); await find('再拉到水沸騰的溫度', 100); await f.say('沸點：100℃＝212℉');
      await find('拉到 25℃，看華氏多少', 25); await f.say('25℃＝77℉，一樣熱！', 2300);
      await f.ask('℃ 分 100 格，℉ 分幾格？', '180 格', [['100 格', '212 減 32 是多少？'], ['180 格']]); await f.ask('上升 10℃，等於升幾℉？', '18℉', [['18℉'], ['50℉', '算溫差，不用加 32']]); k.win('℉＝℃×9/5＋32');
    }),

    /* ===== 5-2 熱量 ===== */
    'g8_k52-1': game('熱茶放久變涼，熱去哪了？', async (k, f) => {
      const I = k.images('g8-5', ['hot-tea', 'ice-tea']); let t = 0, a = 0, b = 0, age = 0, run = false;
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; if(run) age = Math.min(1, age + dt / 4); ground(x); const d = 1 - ease(age);
        glow(x, 88, 104, 74, '255,120,50', .5 * d); glow(x, 252, 104, 74, '80,150,240', .4 * d); put(x, I['hot-tea'], 88, 112, 92); put(x, I['ice-tea'], 252, 108, 100);
        if(a && d > .03){ heat(x, t, [70, 92], [18, 46], 5); heat(x, t + .4, [104, 92], [150, 40], 5); } if(b && d > .03){ heat(x, t, [318, 40], [268, 100], 5); heat(x, t + .3, [190, 40], [236, 100], 5); }
        pill(x, Math.round(25 + 55 * d) + '℃', 88, 180, HOT, 15); pill(x, Math.round(25 - 20 * d) + '℃', 252, 180, COLD, 15); pill(x, '空氣 25℃', 170, 18, INK, 12);
      });
      await f.ask('熱茶的熱，往哪邊跑？', '跑到空氣', [['跑進茶裡', '茶越放越涼喔'], ['跑到空氣']]); a = 1; await f.say('熱從茶流向比較冷的空氣', 2200);
      await f.ask('冰茶呢？熱往哪邊跑？', '跑進冰茶', [['跑進冰茶'], ['跑到空氣', '空氣和冰茶，誰比較熱？']]); b = 1; await f.say('熱總是由高溫流向低溫', 2200);
      await f.press('放久一點，會怎樣？', '⏩ 過幾個小時'); run = true; await f.until(() => age === 1); await f.say('都變成 25℃，不再流動', 2200);
      await f.ask('所以「熱」是什麼？', '一種能量', [['一種物質', '它沒有質量，摸不到'], ['一種能量']]); k.win('流動的熱能多寡，叫熱量');
    }),

    'g8_k52-2': game('一樣的火，哪杯水比較燙？', async (k, f) => {
      const I = k.images('g8-5', ['tripod', 'lamp', 'b-water']); let n = 0, show = 0, fire = false;
      k.draw((x, dt) => {
        if(!k.ready(I)) return; const go = show < n; if(go) show = Math.min(n, show + dt / .8); fire = go; ground(x);
        stove(x, I, 62, 188, .95, I['b-water'], 58, fire); stove(x, I, 222, 188, .95, I['b-water'], 80, fire); if(fire){ glow(x, 62, 128, 30, '255,140,40', .5); glow(x, 222, 128, 30, '255,140,40', .5); }
        pill(x, '100 g', 62, 42, INK, 13); pill(x, '200 g', 222, 20, INK, 13); pill(x, '＋' + (5 * show).toFixed(1) + '℃', 124, 90, HOT, 13); pill(x, '＋' + (2.5 * show).toFixed(1) + '℃', 298, 90, HOT, 13); pill(x, n + ' 分鐘', 142, 180, INK, 12);
      });
      for(let i = 0; i < 4; i++){ await f.press(i ? '繼續，看誰升得快' : '兩杯水用同樣的火加熱', '🔥 加熱 1 分鐘'); n++; await f.until(() => show >= n); }
      await f.say('水少的，升溫多一倍'); await f.ask('誰得到的熱比較多？', '一樣多', [['100 g 那杯', '火和時間都一樣'], ['一樣多'], ['200 g 那杯', '火和時間都一樣']]);
      await f.say('1 g 水升 1℃，要 1 卡', 2200); await f.ask('100 g 水升 20℃，是幾卡？', '2000 卡', [['120 卡', '是相乘，不是相加'], ['2000 卡'], ['5 卡', '是相乘，不是相除']]);
      await f.ask('2000 卡等於幾大卡？', '2 大卡', [['2 大卡'], ['200 大卡', '1 大卡是 1000 卡']]); k.win('食物標示用的是大卡');
    }),

    'g8_k52-3': game('熱銅塊丟進冷水，會停在幾度？', async (k, f) => {
      const I = k.images('g8-5', ['copper', 'b-water']), C = { x: 42, y: 44, want: 'w', say: '熱從銅塊流向水' }, E = 37; let hot, t = 0, u = 0, go = false;
      const th = v => E + (80 - E) * Math.exp(-v * 4.5), tc = v => E - (E - 20) * Math.exp(-v * 4.5);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; if(go) u = Math.min(1, u + dt / 4.5); ground(x); glide([C], dt); hot = hot || flat(I.copper, 'rgba(255,70,20,.55)');
        put(x, I['b-water'], 100, 124, 112); const q = (th(u) - 20) / 60; glow(x, C.x, C.y, 44, '255,110,40', .8 * q); put(x, I.copper, C.x, C.y, 38); if(q > .3) put(x, hot, C.x, C.y, 38, { alpha: (q - .3) * 1.4, shadow: false });
        if(go && u < .6) for(let i = 0; i < 6; i++) heat(x, t + i * .2, [C.x, C.y], [C.x + Math.cos(i) * 44, C.y - 14 + Math.sin(i) * 26], 2, 3);
        pill(x, '銅 ' + Math.round(th(u)) + '℃', go ? 42 : C.x + 62, go ? 20 : C.y, HOT, 12); pill(x, '水 ' + Math.round(tc(u)) + '℃', go ? 128 : 100, go ? 20 : 184, COLD, 12);
        panel(x, 190, 14, 144, 170); axes(x, 206, 166, 116, 126, '時間', '溫度 ℃'); const X = v => 206 + v * 112, Y = v => 166 - v * 1.45; [20, 80].forEach(v => txt(x, String(v), 199, Y(v), 9));
        const a = [], b = []; for(let v = 0; v <= u + .001; v += .02){ a.push([X(v), Y(th(v))]); b.push([X(v), Y(tc(v))]); } curve(x, a, HOT); curve(x, b, COLD); dot(x, X(u), Y(th(u)), 4, HOT, '#fff'); dot(x, X(u), Y(tc(u)), 4, COLD, '#fff');
      });
      await f.ask('先猜，最後會停在幾度？', '37℃', [['10℃', '不會比水原來還冷'], ['37℃'], ['90℃', '不會比銅原來還熱']]); await f.say('一定在 20 和 80 中間', 1500); k.say('把銅塊拖進水裡，驗證看看');
      await f.place([C], [{ id: 'w', x: 100, y: 130, w: 84, h: 90, at: () => [100, 152] }]); go = true; await f.until(() => u === 1); await f.say('兩條線碰在一起了！', 1900);
      await f.ask('溫度相同後，還會變嗎？', '不再改變', [['不再改變'], ['水會更熱', '沒有溫度差，熱就不流了']]); await f.ask('沒有散失時，銅放的熱？', '等於水吸的', [['等於水吸的'], ['比水吸的多', '熱不會憑空消失']]); k.win('溫度相同，就是熱平衡');
    }),

    /* ===== 5-3 比熱 ===== */
    'g8_k53-1': game('水和甘油，誰先變熱？', async (k, f) => {
      const I = k.images('g8-5', ['tripod', 'lamp', 'b-water']); let n = 0, s = 0, oil;
      k.draw((x, dt) => {
        if(!k.ready(I)) return; const go = s < n; if(go) s = Math.min(n, s + dt / 1); ground(x); oil = oil || flat(I['b-water'], 'rgba(235,190,70,.22)');
        stove(x, I, 50, 188, .9, I['b-water'], 62, go); stove(x, I, 140, 188, .9, oil, 62, go); pill(x, '水 50 g', 50, 26, COLD, 12); pill(x, '甘油 50 g', 140, 26, '#b5740c', 12);
        panel(x, 192, 14, 142, 170); axes(x, 210, 164, 112, 122, '分鐘', '上升 ℃'); const X = v => 210 + v * 35, Y = v => 164 - v * 3.3; for(let i = 1; i < 4; i++) txt(x, String(i), X(i), 174, 9);
        [[6, COLD], [6 / .58, '#d08a12']].forEach(([r, c]) => { curve(x, [[X(0), Y(0)], [X(s), Y(r * s)]], c); dot(x, X(s), Y(r * s), 4.5, c, '#fff'); if(s) txt(x, '＋' + (r * s).toFixed(0), X(s) - 16, Y(r * s) - 9, 11, c); });
      });
      for(let i = 0; i < 3; i++){ await f.press(i ? '繼續，比兩條線' : '一樣重，一樣的火', '🔥 加熱 1 分鐘'); n++; await f.until(() => s >= n); }
      await f.ask('誰比較容易升溫？', '甘油', [['水', '看哪條線比較陡'], ['甘油']]); await f.ask('要升一樣多，誰要更多熱？', '水', [['水'], ['甘油', '甘油一下就熱了']]); await f.say('所以水的比熱比較大', 2000);
      await f.ask('水倒掉一半，比熱會？', '不變', [['變一半', '還是 1 g 水升 1℃ 的熱'], ['不變']]); k.win('1 g 升 1℃ 的熱，叫比熱');
    }),

    'g8_k53-2': game('要多少熱，能不能算出來？', async (k, f) => {
      const I = k.images('g8-5', ['b-water', 'aluminum', 'copper']); let m = 4, d = 3, stage = 0, held = 0, u = 0; const O = [66, 166], C = 17; // 一格是 1 卡
      k.draw((x, dt) => {
        if(!k.ready(I)) return; ground(x); if(!held) { /* 放手後停在整數格 */ m = Math.round(m); d = Math.round(d); }
        if(stage < 2){
          const a = Math.round(m), b = Math.round(d); for(let i = 0; i < 15; i++) for(let j = 0; j < 8; j++){ const on = i < a && j < b; x.fillStyle = on ? j % 2 === i % 2 ? '#f59a3c' : '#f2862a' : 'rgba(255,255,255,.55)'; rr(x, O[0] + i * C + 1, O[1] - (j + 1) * C + 1, C - 2, C - 2, 3); x.fill(); }
          const px = O[0] + m * C, py = O[1] - d * C; ring(x, px, py, performance.now() / 1000, 10); dot(x, px, py, 7, '#fff', HOT); txt(x, a + ' g', O[0] + a * C / 2, 180, 14); txt(x, '＋' + b + '℃', 36, O[1] - b * C / 2, 14);
          pill(x, a + ' × ' + b + ' ＝ ' + a * b + ' 卡', 204, 15, HOT, 15);
        } else {
          u = Math.min(1, u + dt / 1.6); [['b-water', '水', 1, COLD], ['aluminum', '鋁', .217, '#6b7480'], ['copper', '銅', .093, '#b5592a']].forEach(([n, s, r, c], i) => { const y = 42 + i * 52; put(x, I[n], 40, y, i ? 32 : 44); txt(x, s, 74, y, 14); x.fillStyle = c; rr(x, 92, y - 11, Math.max(12, 170 * r * ease(u)), 22, 6); x.fill(); txt(x, Math.round(1000 * r * ease(u)) + ' 卡', 100 + Math.max(12, 170 * r * ease(u)), y, 13, INK, 'left'); });
          pill(x, '各 100 g，都升 10℃', 200, 14, INK, 12);
        }
      });
      const grab = () => k.pointer((px, py, on) => { held = on; m = clamp((px - O[0]) / C, 1, 15); d = clamp((O[1] - py) / C, 1, 8); if(!on){ m = Math.round(m); d = Math.round(d); } }, () => { const p = [O[0] + m * C, O[1] - d * C]; return [p, [clamp(p[0] + 62, 90, 310), clamp(p[1] - 42, 44, 150)], p]; });
      const make = async (s, v) => { k.say(s); grab(); await f.until(() => !held && Math.round(m) * Math.round(d) === v); k.pointer(null); };
      await make('拉圓點，做出 50 卡', 50); await f.say('質量 × 溫度差 ＝ 熱量', 2200); await make('再拉出 24 卡', 24); await f.say('水的比熱是 1，直接相乘', 2300);
      stage = 2; await f.say('換成別的物質呢？', 2400, ''); await f.ask('為什麼銅要的熱最少？', '比熱最小', [['質量最小', '三個都是 100 g'], ['比熱最小']]); await f.ask('50 g 鋁升 20℃，幾卡？', '217 卡', [['1000 卡', '要再乘鋁的比熱 0.217'], ['217 卡']]); k.win('熱量＝質量×比熱×溫差');
    }),

    'g8_k53-3': game('同樣的太陽，為何沙灘比較燙？', async (k, f) => {
      const I = k.images('g8-5', ['beach-day', 'beach-night']); let h = 6, wind = false, t = 0;
      const day = v => clamp(v < 12 ? (v - 5) / 3 : (19.5 - v) / 3, 0, 1), heatOf = v => Math.cos((v - 13.5) / 24 * 2 * Math.PI);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; x.drawImage(I['beach-night'], 0, 0, W, H); x.globalAlpha = day(h); x.drawImage(I['beach-day'], 0, 0, W, H); x.globalAlpha = 1;
        if(h > 5.5 && h < 18.5){ const q = (h - 6) / 12, sx = 30 + 280 * q, sy = 56 - Math.sin(q * Math.PI) * 38; glow(x, sx, sy, 34, '255,225,120', .9); dot(x, sx, sy, 10, '#ffe57a', '#fff'); }
        const q = heatOf(h), sand = Math.round(27 + (q > 0 ? 24 : 6) * q), sea = Math.round(27 + 1.5 * q); pill(x, '海水 ' + sea + '℃', 76, 176, COLD, 14); pill(x, '沙灘 ' + sand + '℃', 262, 176, HOT, 14); pill(x, Math.floor(h % 24) + ' 點', 36, 16, INK, 14);
        if(wind){ const s = q > 0 ? 1 : -1; for(let i = 0; i < 3; i++){ const a = (t * .5 + i / 3) % 1, px = 170 + s * (a - .5) * 190; x.globalAlpha = Math.sin(a * Math.PI); arrow(x, px - s * 20, 92 + i * 14, px + s * 20, 92 + i * 14, 5, '#fff'); } x.globalAlpha = 1; }
      });
      const go = (m, a) => { k.say(m); k.slider(['早上', '半夜'], a, s => { h = 6 + s * .2; }); };
      go('把時間拉到中午', 0); await f.until(() => h > 12 && h < 15.5); await f.wait(700); h = 13; await f.say('沙灘燙腳，海水還涼涼的', 2300);
      await f.ask('白天的風，往哪邊吹？', '吹向陸地', [['吹向陸地'], ['吹向海洋', '陸地的熱空氣先往上升']]); wind = true; await f.say('這就是海風', 2300); wind = false; go('再拉到半夜', 35); await f.until(() => h > 23.5); await f.wait(700); h = 25;
      await f.say('換沙灘比較涼了！', 2000); await f.ask('晚上的風，往哪邊吹？', '吹向海洋', [['吹向陸地', '現在海面比較熱'], ['吹向海洋']]); wind = true; await f.say('這就是陸風', 2200);
      await f.ask('海水溫度為什麼很難變？', '比熱大', [['比熱大'], ['比熱小', '比熱小才容易變']]); k.win('水讓海邊的溫差比較小');
    }),

    /* ===== 5-4 熱對物質的影響 ===== */
    'g8_k54-1': game('凹掉的乒乓球，怎麼救？', async (k, f) => {
      const I = k.images('g8-5', ['pp-dent', 'pp-round', 'b-water', 'gap-wide', 'gap-narrow']), B = { x: 66, y: 60, want: 'w', say: '等一下，看球的變化' }; let u = 0, go = false, t = 0, scene = 0, g = 0;
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; glide([B], dt); if(go) u = Math.min(1, u + dt / 2.6);
        if(scene){ x.drawImage(I['gap-wide'], 0, 0, W, H); x.globalAlpha = g; x.drawImage(I['gap-narrow'], 0, 0, W, H); x.globalAlpha = 1; pill(x, Math.round(10 + 28 * g) + '℃', 170, 18, g > .5 ? HOT : COLD, 15); return; }
        ground(x); put(x, I['b-water'], 220, 112, 150); glow(x, 220, 130, 70, '255,130,60', .35); for(let i = 0; i < 4; i++){ const q = (t * .4 + i / 4) % 1; x.globalAlpha = (1 - q) * .5; dot(x, 190 + i * 20 + Math.sin(t * 2 + i) * 5, 40 - q * 30, 7 + q * 8, '#fff'); } x.globalAlpha = 1;
        const by = B.ok ? B.y + Math.sin(t * 2) * 2 : B.y; put(x, I['pp-dent'], B.x, by, 54); if(u) put(x, I['pp-round'], B.x, by, 54, { alpha: ease(u), shadow: false }); pill(x, '熱水', 220, 182, HOT, 13);
      });
      k.say('把球拖進熱水裡'); await f.place([B], [{ id: 'w', x: 220, y: 110, w: 110, h: 150, at: () => [220, 84] }]); go = true; await f.until(() => u === 1); await f.say('砰！球彈回來了', 1800);
      await f.ask('球裡的什麼變大，推開凹洞？', '空氣', [['空氣'], ['水', '水沒有跑進球裡']]); await f.say('氣體受熱，膨脹最明顯', 2200); scene = 1; k.say('橋面的縫，拉到夏天看看'); k.slider(['冬天', '夏天'], 0, s => { g = s / 100; }); await f.until(() => g > .92); await f.wait(600);
      await f.ask('夏天的縫為什麼變窄？', '橋面變長了', [['橋面變長了'], ['橋面縮短了', '縮短的話，縫會變寬']]); await f.ask('水從 4℃ 降到 0℃ 呢？', '體積變大', [['體積變小', '水在這段是例外'], ['體積變大']]); k.win('受熱膨脹，遇冷收縮');
    }),

    'g8_k54-2': game('一直加熱，溫度會一直升嗎？', async (k, f) => {
      const I = k.images('g8-5', ['b-ice', 'b-mix', 'b-water', 'b-boil', 'tripod', 'lamp']), P = [[0, -20], [.14, 0], [.4, 0], [.68, 100], [1, 100]]; let u = 0, to = 0; // 時間、溫度
      const T = v => { const i = Math.max(1, P.findIndex(p => v <= p[0])), a = P[i - 1], b = P[i]; return mixN(a[1], b[1], (v - a[0]) / (b[0] - a[0])); };
      k.draw((x, dt) => {
        if(!k.ready(I)) return; const go = u < to; if(go) u = Math.min(to, u + dt / 11); ground(x); stove(x, I, 84, 190, .95, null, 0, go);
        const A = [['b-ice', .14, .2], ['b-mix', .36, .42], ['b-water', .66, .7], ['b-boil', 2, 3]]; let below = null; // 前一張慢慢換成下一張
        for(let i = 0; i < 4; i++) if(u < A[i][2]){ put(x, I[A[i][0]], 84, 72, 96); if(u > A[i][1]) below = [A[i + 1][0], (u - A[i][1]) / (A[i][2] - A[i][1])]; break; } if(below) put(x, I[below[0]], 84, 72, 96, { alpha: below[1], shadow: false });
        pill(x, Math.round(T(u)) + '℃', 150, 24, HOT, 15); panel(x, 180, 40, 154, 146); axes(x, 204, 168, 120, 106, '加熱時間', '溫度 ℃'); const X = v => 204 + v * 116, Y = v => 148 - v * .8;
        [0, 100].forEach(v => { txt(x, String(v), 192, Y(v), 10); x.setLineDash([3, 4]); x.strokeStyle = 'rgba(59,42,30,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(204, Y(v)); x.lineTo(322, Y(v)); x.stroke(); x.setLineDash([]); });
        curve(x, [...P.filter(p => p[0] < u), [u, T(u)]].map(p => [X(p[0]), Y(p[1])]), HOT); dot(x, X(u), Y(T(u)), 4.5, HOT, '#fff');
      });
      await f.press('從 −20℃ 的冰開始', '🔥 開始加熱'); to = .3; k.say('冰還沒化完，看溫度'); await f.until(() => u >= .3); await f.ask('溫度怎麼停在 0℃？', '熱拿去熔化冰', [['火熄掉了', '火一直都在燒'], ['熱拿去熔化冰']]);
      await f.say('冰的熔點是 0℃', 1500); to = .84; k.say('冰化完了，又開始升溫'); await f.until(() => u >= .84); await f.ask('水滾了還加熱，溫度會？', '維持 100℃', [['超過 100℃', '看圖，線變平了'], ['維持 100℃']]); to = 1;
      await f.say('水的沸點是 100℃', 2000); await f.ask('鹽水也有固定的沸點嗎？', '沒有', [['有', '鹽水是混合物'], ['沒有']]); k.win('狀態改變時，溫度不變');
    }),

    'g8_k54-3': game('晒衣服的水，也要 100℃ 嗎？', async (k, f) => {
      const I = k.images('g8-5', ['shirt', 'b-boil']), N = ['任何溫度都行', '只在表面', '要到達沸點', '內部也冒泡'], C = [[88, 22, 'e'], [88, 54, 'e'], [252, 22, 'b'], [252, 54, 'b']]; let t = 0, on = false;
      const its = [2, 0, 3, 1].map((n, i) => ({ s: N[n], want: C[n][2], x: i % 2 ? 252 : 88, y: i < 2 ? 152 : 182, no: ['衣服不用滾，也會乾', '沸騰時，裡面也有泡', '衣服上沒有滾燙的水', '衣服上沒有冒泡'][n] }));
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; ground(x); glide(its, dt); put(x, I.shirt, 88, 78, 100); put(x, I['b-boil'], 252, 78, 100);
        for(let i = 0; i < 9; i++){ const q = (t * .22 + i * 4 / 9) % 1; x.globalAlpha = Math.sin(q * Math.PI) * .9; dot(x, 52 + i * 9 + Math.sin(t + i) * 4, 96 - q * 90, 2.6, '#5db4ea', '#fff'); const r = (t * .9 + i * 4 / 9) % 1; x.globalAlpha = Math.sin(r * Math.PI); dot(x, 218 + i * 8.5 + Math.sin(t * 3 + i) * 5, 46 - r * 46, 3.2, '#5db4ea', '#fff'); } x.globalAlpha = 1;
        if(on){ hole(x, 24, 4, 128, 128); hole(x, 188, 4, 128, 128); pill(x, '蒸發', 88, 120, COLD, 13); pill(x, '沸騰', 252, 120, HOT, 13); } if(on) its.forEach(i => chip(x, i.s, i.x, i.y));
      });
      await f.ask('兩邊的水，都變成了什麼？', '水蒸氣', [['水蒸氣'], ['不見了', '只是變成看不見的氣體']]); on = true; k.say('把卡片拖到對的那一邊'); const at = a => n => [a, 22 + n * 32];
      await f.place(its, [{ id: 'e', x: 88, y: 66, w: 136, h: 132, at: at(88) }, { id: 'b', x: 252, y: 66, w: 136, h: 132, at: at(252) }], () => k.say('對！下一張呢？', 'ok'));
      await f.ask('哪一種比較劇烈？', '沸騰', [['蒸發', '蒸發是慢慢的'], ['沸騰']]); k.win('都是汽化，快慢不同');
    }),

    'g8_k54-4': game('流汗吹風，為什麼會涼？', async (k, f) => {
      const I = k.images('g8-5', ['b-ice', 'b-water', 'b-boil']), X = [56, 170, 284], done = []; let cur = 0, t = 0, moved = 0;
      const Q = [[0, 1, '冰變成水，熱往哪跑？', '吸熱', '熔化'], [1, 2, '水變成水蒸氣呢？', '吸熱', '汽化'], [2, 1, '水蒸氣變回水呢？', '放熱', '凝結'], [1, 0, '水結成冰呢？', '放熱', '凝固']];
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; ground(x); [['b-ice', '固態'], ['b-water', '液態'], ['b-boil', '氣態']].forEach(([n, s], i) => { put(x, I[n], X[i], 98, 70); pill(x, s, X[i], 146, INK, 12); });
        for(let i = 0; i < 8; i++){ const q = (t * .3 + i * 3 / 8) % 1; x.globalAlpha = Math.sin(q * Math.PI); dot(x, 262 + i * 6.5 + Math.sin(t * 2 + i) * 5, 62 - q * 40, 2.8, '#5db4ea', '#fff'); } x.globalAlpha = 1;
        Q.forEach((q, i) => { if(i > cur && !done[i]) return; const up = i < 2, y = up ? 30 : 162, a = X[q[0]] + (q[1] > q[0] ? 20 : -20), b = X[q[1]] + (q[1] > q[0] ? -20 : 20), c = done[i] ? up ? HOT : COLD : '#9a8d7c'; arrow(x, a, y, b, y, 6, c); pill(x, q[4] + (done[i] ? '：' + q[3] : ''), (a + b) / 2, y + (up ? -16 : 20), c, 12); });
        if(cur < 4 && done[cur]){ const q = Q[cur], m = (X[q[0]] + X[q[1]]) / 2; if(cur < 2) heat(x, t, [m, 84], [X[q[0]] + (m - X[q[0]]) * .4, 100], 5, 10); else heat(x, t, [X[q[0]], 100], [m, 84], 5, 10); }
      });
      const WHY = ['要加熱，冰才會化', '要加熱，水才會乾', '把吸進去的還回來', '要放進冷凍庫喔'];
      for(const [i, q] of Q.entries()){ cur = i; await f.ask(q[2], q[3], [['吸熱', WHY[i]], ['放熱', WHY[i]]]); done[i] = true; await f.say(q[4] + '會' + q[3], 1600); }
      await f.ask('汗水蒸發時，皮膚會？', '變涼', [['變涼'], ['變熱', '汗水把熱帶走了']]); k.win('往氣態吸熱，往固態放熱');
    }),

    /* ===== 5-5 熱的傳播 ===== */
    'g8_k55-1': game('熱湯裡，哪支湯匙不燙手？', async (k, f) => {
      const I = k.images('g8-5', ['soup', 'spoon-steel', 'spoon-wood']), S = { x: 48, y: 70, want: 's', im: 'spoon-steel', v: .42, h: 0 }, D = { x: 292, y: 70, want: 's', im: 'spoon-wood', v: .035, h: 0, max: .28 }, its = [S, D]; let t = 0;
      const warm = {}; function hot(s){ const q = Math.round(s.h * 24), key = s.im + q; return warm[key] = warm[key] || tinted(I[s.im], (c, w, h) => { const g = c.createLinearGradient(0, h, 0, h * (1 - q / 24) - h * .15); g.addColorStop(0, 'rgba(240,60,20,.8)'); g.addColorStop(.75, 'rgba(255,130,40,.55)'); g.addColorStop(1, 'rgba(255,160,60,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }); }
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; ground(x); glide(its, dt); its.forEach(s => { if(s.ok) s.h = Math.min(s.max || 1, s.h + dt * s.v); put(x, s.h > .02 ? hot(s) : I[s.im], s.x, s.y, 122, { rot: s.ok ? s === S ? -.16 : .16 : 0 }); });
        x.save(); x.beginPath(); x.rect(0, its.some(s => s.ok) ? 128 : 0, W, H); x.clip(); put(x, I.soup, 170, 140, 92); x.restore(); if(!its.some(s => s.ok)) return;
        its.forEach(s => { if(s.ok) pill(x, '握柄 ' + Math.round(28 + 45 * clamp((s.h - .45) / .55, 0, 1)) + '℃', s === S ? 62 : 278, 30, s.h > .6 ? HOT : INK, 13); });
      });
      k.say('把兩支湯匙都放進熱湯'); await f.place(its, [{ id: 's', x: 170, y: 120, w: 150, h: 130, at: (n, i) => [i === S ? 140 : 200, 78] }], () => k.say('看紅色往上爬'));
      await f.until(() => S.h === 1); await f.ask('現在哪支可以放心拿？', '木湯匙', [['鐵湯匙', '握柄已經 73℃ 了'], ['木湯匙']]); await f.say('金屬傳熱快，木頭傳熱慢', 2200);
      await f.ask('湯匙的鐵，有跑上來嗎？', '沒有', [['有', '只有熱往上傳'], ['沒有']]); await f.ask('摸鐵椅比木椅涼，因為？', '手的熱被帶走', [['鐵的溫度較低', '同個房間，溫度一樣'], ['手的熱被帶走']]); k.win('熱沿著物體傳，叫傳導');
    }),

    'g8_k55-2': game('燒試管哪裡，整管水才會熱？', async (k, f) => {
      const I = k.images('g8-5', ['tube', 'lamp', 'aircon']); let at = 0, t = 0, u = 0, ac = 0; const TX = 120, bits = [...Array(18)].map((_, i) => ({ a: i / 18, r: .55 + (i * 7 % 10) / 22 })), seen = {};
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; ground(x);
        if(ac){ u = Math.min(1, u + dt / 1); const hi = ac === 2; x.fillStyle = '#efe7d8'; x.fillRect(0, 0, W, H); put(x, I.aircon, 92, hi ? 36 : 158, 46); for(let i = 0; i < 16; i++){ const q = (t * .22 + i / 16) % 1, a = q * 2 * Math.PI, px = 190 + Math.cos(a + Math.PI) * 110, py = hi ? 108 - Math.sin(a) * -58 : 172 + Math.sin(a * 2) * 9; dot(x, px, py, 4, hi && py < 90 && px > 150 ? '#e8743b' : '#4a94e8', '#fff'); } return; }
        if(at) u = Math.min(1, u + dt / 5); put(x, I.tube, TX, 84, 150); const low = at === 1, y0 = 59, y1 = low || !at ? 146 : 92, sp = at ? .3 + u * .25 : 0;
        bits.forEach((b, i) => { b.a = (b.a + dt * sp) % 1; let px, py; if(!at || (at === 2 && i % 2)){ px = TX - 8 + (i * 5 % 17); py = 142 - (i % 4) * 3; } else { const q = b.a * 2 * Math.PI, m = (y0 + y1) / 2; px = TX + Math.cos(q) * 9 * b.r; py = m - Math.sin(q) * (y1 - y0) / 2 * (.6 + b.r * .4); } dot(x, px, py, 2.4, ['#e0468a', '#f2a71b', '#3f9e5b'][i % 3]); });
        if(at) put(x, I.lamp, low ? TX : TX + 46, low ? 174 : 104, 44); const top = at ? 25 + 75 * Math.min(1, u * (low ? 1 : 2)) : 25, bot = at === 1 ? 25 + 75 * Math.min(1, u * 1.1) : 25 + 5 * u;
        pill(x, '上面 ' + Math.round(top) + '℃', 250, 50, top > 60 ? HOT : COLD, 14); pill(x, '底部 ' + Math.round(bot) + '℃', 250, 136, bot > 60 ? HOT : COLD, 14);
        if(at){ arrow(x, 62, low ? 130 : 80, 62, 46, 5, HOT); arrow(x, 78, 46, 78, low ? 130 : 80, 5, COLD); }
      });
      const go = async n => { at = n; u = 0; k.say(n === 1 ? '看彩色紙片怎麼繞' : '只有上面的水在動'); await f.until(() => u === 1); seen[n] = 1; };
      for(const r of [0, 1]){ k.say(r ? '換燒另一個地方' : '選一個地方加熱'); const n = await new Promise(y => k.buttons([['燒上面', 2], ['燒底部', 1]].filter(b => !seen[b[1]]).map(b => [b[0], () => { k.buttons([]); y(b[1]); }]))); await go(n); await f.say(n === 1 ? '整管水都熱了' : '上面滾了，底部還是冷的', 2000); }
      await f.ask('熱水為什麼會往上跑？', '密度變小', [['密度變小'], ['密度變大', '變大會往下沉']]); ac = 1; u = 0; await f.ask('冷氣裝低處，房間不涼。該裝？', '高處', [['高處'], ['地板上', '冷空氣一直留在下面']]); ac = 2; await f.say('冷空氣下降，繞一整圈', 2800);
      await f.ask('鐵塊裡面會有對流嗎？', '不會', [['會', '固體不能流動'], ['不會']]); k.win('流體循環傳熱，叫對流');
    }),

    'g8_k55-3': game('黑布和白布，誰比較會吸熱？', async (k, f) => {
      const I = k.images('g8-5', ['cloth-black', 'cloth-white', 'lamp']), S = k.images('g9-7', ['sun', 'earth']); let u = 0, go = false, t = 0, sp = 0;
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; if(go) u = Math.min(1, u + dt / 4.5);
        if(sp){ x.fillStyle = '#070b18'; x.fillRect(0, 0, W, H); for(let i = 0; i < 40; i++){ x.fillStyle = 'rgba(255,255,255,' + (.25 + (i * 37 % 50) / 100) + ')'; x.fillRect((i * 97.3) % W, (i * 61.7) % H, 1.2, 1.2); } glow(x, 20, 98, 110, '255,180,60', 1); if(k.ready(S)){ [[S.sun, 20, 44], [S.earth, 300, 16]].forEach(([m, a, q]) => { x.save(); x.beginPath(); x.arc(a, 98, q, 0, 7); x.clip(); x.drawImage(m, a - q, 98 - q, q * 2, q * 2); x.restore(); }); } for(let i = 0; i < 5; i++){ const q = (t * .35 + i / 5) % 1; x.globalAlpha = Math.sin(q * Math.PI); arrow(x, 76 + q * 170, 98, 104 + q * 170, 98, 5, '#ffcd5a'); } x.globalAlpha = 1; txt(x, '太陽', 84, 170, 12, '#fff'); txt(x, '地球', 300, 128, 12, '#fff'); txt(x, '真空', 185, 66, 13, '#fff'); return; }
        ground(x); const on = go && u < 1; glow(x, 170, 92, 80, '255,150,50', go ? .5 : .15); lampAt(x, I.lamp, 170, 126, 92, go);
        [[66, 'cloth-black', 17], [274, 'cloth-white', 7]].forEach(([a, n, d], i) => { put(x, I[n], a, 88, 158); column(x, I[n], a, 88, 158, CLOTH, .28 + d * u / 30); pill(x, (25 + d * u).toFixed(0) + '℃', a + (i ? 40 : -38), 30, HOT, 14); pill(x, i ? '白布' : '黑布', a, 182, INK, 12); if(on) heat(x, t, [170, 88], [a, 130], 6, 6); });
      });
      await f.press('兩支溫度計離火一樣遠', '🔥 點火 3 分鐘'); go = true; await f.until(() => u === 1); await f.ask('哪一支升溫比較快？', '黑布', [['黑布'], ['白布', '比一比兩邊的數字']]); await f.say('深色、粗糙，吸熱快', 2000);
      await f.ask('油罐車漆成淺色，為了？', '少吸熱', [['少吸熱'], ['多吸熱', '油太熱會很危險']]); sp = 1; await f.ask('太空沒空氣，熱到得了嗎？', '可以', [['不行', '想想晒太陽的感覺'], ['可以']]); k.win('不用介質傳熱，叫輻射');
    }),

    /* ===== 6-1 元素與化合物 ===== */
    'g8_k61-1': game('橘紅色粉末，可以拆成什麼？', async (k, f) => {
      const I = k.images('g8-6', ['hgo', 'hg']), J = k.images('g8-5', ['lamp']); let u = 0, go = false, again = 0, t = 0;
      k.draw((x, dt) => {
        if(!k.ready(I) || !k.ready(J)) return; t += dt; if(go) u = Math.min(1, u + dt / 4); if(again) again = Math.min(1, again + dt / 2.5); ground(x); const fire = go && u < 1 || again && again < 1;
        put(x, I.hgo, 110, 74, 130, { alpha: 1 - ease(u) }); if(u) put(x, I.hg, 110, 74, 130, { alpha: ease(u), shadow: false }); if(fire) glow(x, 110, 136, 34, '255,140,40', .6); lampAt(x, J.lamp, 110, 166, 54, fire, { shadow: false });
        if(u > .1) for(let i = 0; i < 6; i++){ const q = u < 1 ? (t * .3 + i / 6) % 1 : 1, px = u < 1 ? 110 + q * q * 130 : 226 + (i % 3) * 40, py = u < 1 ? 110 - q * 88 + q * q * 40 : 46 + Math.floor(i / 3) * 34 + Math.sin(t * 2 + i) * 3; x.globalAlpha = u < 1 ? Math.min(1, q * 3) * (1 - q * .3) : 1; atom(x, 'O', px - 6, py, 8); atom(x, 'O', px + 6, py, 8); } x.globalAlpha = 1;
        if(u === 1){ pill(x, '氧氣', 266, 112, HOT, 13); pill(x, '汞（水銀）', 196, 142, INK, 13); } else pill(x, '氧化汞', 196, 132, INK, 13);
      });
      await f.press('這是氧化汞，加熱看看', '🔥 加熱'); go = true; await f.until(() => u === 1); await f.ask('粉末變成了什麼？', '汞和氧氣', [['汞和氧氣'], ['什麼都沒變', '看試管底部和旁邊']]); await f.press('汞還能再拆嗎？試試看', '🔥 再加熱汞'); again = .01; await f.until(() => again === 1); await f.say('怎麼燒都還是汞', 1900);
      await f.ask('氧化汞拆得開，所以它是？', '化合物', [['元素', '元素是拆不開的'], ['化合物']]); k.guess('汞和氧氣拆不開，叫做？', '元素', [['混合物', '它們都只有一種成分'], ['元素']]);
    }),

    'g8_k61-2': game('鈉加氯，會變成什麼？', async (k, f) => {
      const I = k.images('g8-6', ['sodium', 'chlorine', 'salt']), A = { x: 56, y: 70, want: 'm', im: 'sodium', h: 56, say: '再把另一個拖進去' }, B = { x: 284, y: 70, want: 'm', im: 'chlorine', h: 92, say: '再把另一個拖進去' }, its = [A, B]; let u = 0, go = false, t = 0;
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; glide(its, dt); if(go) u = Math.min(1, u + dt / 2.4); ground(x); if(u < .5) hole(x, 116, 24, 108, 120, its.some(i => i.ok)); its.forEach(i => put(x, I[i.im], i.x, i.y, i.h, { alpha: 1 - clamp((u - .2) * 4, 0, 1) }));
        if(u > .4) put(x, I.salt, 170, 92, 84, { alpha: clamp((u - .4) * 3, 0, 1) }); glow(x, 170, 84, 130, '255,225,90', Math.sin(clamp(u / .8, 0, 1) * Math.PI));
        if(!A.ok) pill(x, '鈉：軟軟的金屬', 62, 182, INK, 11); if(!B.ok) pill(x, '氯：有毒的氣體', 278, 182, '#5d7a12', 11); if(u === 1) pill(x, '氯化鈉＝食鹽', 170, 160, INK, 14);
      });
      k.say('把鈉和氯拖到中間'); await f.place(its, [{ id: 'm', x: 170, y: 84, w: 108, h: 120, at: (n, i) => [i === A ? 148 : 192, 84] }]); go = true; await f.until(() => u === 1); await f.say('變成可以吃的食鹽！', 2000);
      await f.ask('食鹽和鈉、氯的性質？', '完全不同', [['差不多', '鈉和氯都不能吃喔'], ['完全不同']]); await f.ask('食鹽還能再分解嗎？', '可以', [['可以'], ['不行', '它是兩種元素組成的']]); await f.ask('空氣也是化合物嗎？', '是混合物', [['是化合物', '它只是混在一起'], ['是混合物']]); k.win('兩種以上元素，固定比例');
    }),

    'g8_k61-3': game('看名字，能猜出它是氣體嗎？', async (k, f) => {
      const I = k.images('g8-6', ['copper-flat', 'sulfur', 'bromine', 'chlorine']); const its = [['氯', 'chlorine', 'g', '「气」部是氣體', 44], ['銅', 'copper-flat', 's', '「金」部是固體', 21], ['溴', 'bromine', 'l', '「水」部是液體', 44], ['硫', 'sulfur', 's', '「石」部是固體', 36]].map(([s, im, want, why, h], i) => ({ s, im, want, h, no: '看部首，' + why, say: why, x: 44 + i * 84, y: 146 }));
      const Z = [['s', '固體', 60], ['l', '液體', 170], ['g', '氣體', 280]].map(([id, s, x]) => ({ id, s, x, y: 50, w: 98, h: 84, at: n => [id === 's' ? 38 + n * 46 : x, 52] })); let big = '';
      k.draw((x, dt) => { if(!k.ready(I)) return; glide(its, dt); ground(x); if(big){ txt(x, big, 170, 92, 72); return; } Z.forEach(z => { hole(x, z.x - 49, 8, 98, 84, z.n); pill(x, z.s, z.x, 102, INK, 12); }); its.forEach(i => { put(x, I[i.im], i.x, i.y - 10, i.h); chip(x, i.s, i.x, i.y + 24, '#4a5b6c'); }); });
      k.say('看部首，拖到常溫的狀態'); await f.place(its, Z); big = '鈷'; await f.ask('鈷的符號，哪個才對？', 'Co', [['CO', '這是一氧化碳'], ['Co']]); big = 'Co'; await f.say('大小寫不同，意思就不同', 2000); big = '鈣';
      await f.ask('鈣的符號怎麼寫？', 'Ca', [['CA', '第二個字母要小寫'], ['ca', '第一個字母要大寫'], ['Ca']]); big = 'Ca'; k.win('首字母大寫，次字母小寫');
    }),

    /* ===== 6-2 生活中常見的元素 ===== */
    'g8_k62-1': game('銅塊敲下去，會碎掉嗎？', async (k, f) => {
      const I = k.images('g8-6', ['hammer', 'copper-flat']), J = k.images('g8-5', ['copper', 'lamp']), E = k.images('g9-4', ['battery', 'bulb-off', 'bulb-on', 'copper']), B = bench(k, I, J, E, { name: '銅', block: [J, 'copper', 50], broken: [I, 'copper-flat', 46], rod: [E, 'copper'], lit: 1, heat: 1 });
      const todo = { hit: ['🔨 用力敲', '沒有碎，被敲成薄片！'], power: ['⚡ 接上電', '燈亮了，銅會導電'], warm: ['🔥 燒一端', '熱很快傳到另一端'] };
      for(let n = 0; n < 3; n++){ k.say(n ? '再做別的測試' : '選一個測試，試試銅'); const a = await new Promise(r => k.buttons(Object.keys(todo).map(q => [todo[q][0], () => { k.buttons([]); r(q); }]))); const m = todo[a][1]; delete todo[a]; await B(a); await f.say(m, 2000); }
      await f.ask('敲成薄片、拉成絲，叫？', '延展性', [['導電性', '那是能不能通電'], ['延展性']]); await f.ask('常溫下唯一的液態金屬？', '汞', [['汞'], ['鈉', '鈉很軟，但還是固體']]); k.win('有光澤、能延展、會導電');
    }),

    'g8_k62-2': game('硫磺敲下去，會怎麼樣？', async (k, f) => {
      const I = k.images('g8-6', ['hammer', 'sulfur', 'sulfur-bits', 'graphite']), J = k.images('g8-5', ['lamp']), E = k.images('g9-4', ['battery', 'bulb-off', 'bulb-on']), O = { name: '硫', block: [I, 'sulfur', 52], broken: [I, 'sulfur-bits', 42], rod: [I, 'sulfur'], lit: 0 }, B = bench(k, I, J, E, O);
      await f.press('先敲敲看硫塊', '🔨 用力敲'); await B('hit'); await f.say('碎掉了，沒有延展性', 2000); await f.press('再測硫會不會導電', '⚡ 接上電'); await B('power'); await f.say('燈不亮，硫不導電', 2000);
      O.name = '石墨'; O.rod = [I, 'graphite']; O.lit = 1; B.reset(); await f.press('石墨也是非金屬，猜猜看', '⚡ 換石墨接上電'); await B('power'); await f.say('燈亮了！石墨是例外', 2200);
      await f.ask('非金屬在常溫的狀態？', '三種都有', [['都是氣體', '硫和石墨是固體呀'], ['三種都有']]); k.win('多無光澤，易碎、不導電');
    }),

    'g8_k62-3': game('飛機、電線，各用哪種金屬？', async (k, f) => {
      const I = k.images('g8-6', ['can', 'hip', 'gold']), E = k.images('g9-4', ['cord']), C = [['cu', E, 'cord', '電線', 78], ['al', I, 'can', '鋁罐、飛機', 72], ['ti', I, 'hip', '人工關節', 72], ['au', I, 'gold', '飾品、晶片', 48]];
      const Z = C.map((c, i) => ({ id: c[0], x: 44 + i * 84, y: 70, w: 78, h: 120, at: () => [44 + i * 84, 118] })), its = [['ti', '鈦', '鈦輕又堅固，不易腐蝕'], ['cu', '銅', '銅容易導電又便宜'], ['au', '金', '金很安定，不會生鏽'], ['al', '鋁', '鋁很輕，適合做飛機']].map(([want, s, say], i) => ({ want, s, say, no: say, x: 44 + i * 84, y: 172 }));
      k.draw((x, dt) => { if(!k.ready(I) || !k.ready(E)) return; glide(its, dt); ground(x); Z.forEach((z, i) => { const c = C[i]; hole(x, z.x - 39, 8, 78, 128, z.n); let h = c[4]; const im = c[1][c[2]], w = h * im.width / im.height; if(w > 68) h *= 68 / w; put(x, im, z.x, z.n ? 65 : 56, h); txt(x, c[3], z.x, z.n ? 19 : 118, 11); }); its.forEach(i => chip(x, i.s, i.x, i.y, '#4a5b6c')); });
      k.say('把金屬拖到它的用途'); await f.place(its, Z); await f.ask('導電性最好的金屬是？', '銀', [['銅', '銅是第二名'], ['銀'], ['金', '金是延展性最好']]); await f.ask('鋁的表面生鏽後，會？', '保護裡面', [['保護裡面'], ['一直爛下去', '那是鐵鏽，很疏鬆']]); k.win('金屬特性不同，用途不同');
    }),

    'g8_k62-4': game('鑽石和鉛筆芯，是同一種元素？', async (k, f) => {
      const I = k.images('g8-6', ['diamond', 'graphite', 'wafer', 'sulfur']), C = [['c', 'diamond', '鑽石', 50], ['c', 'graphite', '鉛筆芯', 50], ['si', 'wafer', '電腦晶片', 62], ['s', 'sulfur', '溫泉、火藥', 50]]; let zoom = 0, t = 0;
      const Z = C.map((c, i) => ({ id: c[0], one: true, x: 44 + i * 84, y: 70, w: 78, h: 120, at: () => [44 + i * 84, 118] })), its = [['si', '矽', '矽是半導體，做晶片'], ['c', '碳', '對！這是碳'], ['s', '硫', '硫是黃色的，易碎'], ['c', '碳', '對！這也是碳']].map(([want, s, say], i) => ({ want, s, say, no: want === 'c' ? '碳有兩個地方喔' : say, x: 44 + i * 84, y: 172 }));
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; glide(its, dt); ground(x);
        if(zoom){ zoom = Math.min(1, zoom + dt / .6); x.globalAlpha = zoom; const line = (a, b) => { x.strokeStyle = '#8b8f97'; x.lineWidth = 3; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); };
          const V = [[92, 40], [44, 74], [92, 92], [140, 74], [68, 126], [116, 126], [92, 156], [30, 120], [154, 120]]; [[0, 1], [0, 3], [0, 2], [1, 7], [2, 4], [2, 5], [3, 8], [1, 4], [3, 5], [4, 6], [5, 6], [7, 4], [8, 5]].forEach(([a, b]) => line(V[a], V[b])); V.forEach(p => ball(x, p[0], p[1], 9, ATOM.C[0]));
          for(let r = 0; r < 3; r++){ const y = 46 + r * 50, s = Math.sin(t * 1.4 + r) * 4, P = [[196, 0], [220, -10], [244, 0], [268, -10], [292, 0], [316, -10], [208, 14], [232, 14], [256, 14], [280, 14], [304, 14]].map(p => [p[0] + s, y + p[1]]); for(let i = 0; i < 5; i++) line(P[i], P[i + 1]); [[0, 6], [2, 7], [2, 8], [4, 9], [4, 10]].forEach(([a, b]) => line(P[a], P[b])); P.forEach(p => ball(x, p[0], p[1], 6, ATOM.C[0])); }
          x.globalAlpha = 1; pill(x, '鑽石：立體排列', 92, 183, INK, 12); pill(x, '石墨：一層一層', 256, 183, INK, 12); return; }
        Z.forEach((z, i) => { const c = C[i], im = I[c[1]]; hole(x, z.x - 39, 8, 78, 128, z.full); let h = c[3]; const w = h * im.width / im.height; if(w > 66) h *= 66 / w; put(x, im, z.x, 58, h); txt(x, c[2], z.x, z.full ? 20 : 118, 11); }); its.forEach(i => chip(x, i.s, i.x, i.y, '#4a5b6c'));
      });
      k.say('把元素拖到對的東西上'); await f.place(its, Z); zoom = .01; await f.say('放大看，都是碳原子', 2600); await f.ask('同樣是碳，差別在哪裡？', '原子的排列', [['原子的排列'], ['原子的種類', '兩邊都是碳原子']]); await f.ask('哪一個可以導電？', '石墨', [['鑽石', '鉛筆芯可以讓燈亮'], ['石墨']]); k.win('排列不同，性質就不同');
    }),

    /* ===== 6-3 物質結構與原子 ===== */
    'g8_k63-1': game('碳燃燒後，原子去哪了？', async (k, f) => {
      const A = [{ n: 'C', x: 60, y: 148, want: 'C' }, { n: 'O', x: 246, y: 148, want: 'O' }, { n: 'O', x: 282, y: 148, want: 'O' }]; A.forEach(a => { a.no = a.n === 'C' ? '碳放在中間' : '氧放在兩旁'; }); const Z = [{ id: 'O', one: true, x: 118, y: 60, w: 50, h: 50 }, { id: 'C', one: true, x: 170, y: 60, w: 50, h: 50 }, { id: 'O', one: true, x: 222, y: 60, w: 50, h: 50 }]; let end = false;
      k.draw((x, dt) => { glide(A, dt); ground(x); if(!end){ txt(x, '＋', 158, 148, 20); txt(x, '碳', 60, 184, 13); txt(x, '氧氣', 264, 184, 13); } if(!end) Z.forEach(z => hole(x, z.x - 25, 35, 50, 50, z.full)); A.forEach(a => atom(x, a.n, a.x, a.y, 20)); if(end) pill(x, '二氧化碳 CO₂', 170, 106, INK, 14); });
      k.say('把原子拖上去，拼出新物質'); await f.place(A, Z, () => k.say('繼續拼', 'ok')); end = true; A[0].tx = 170; A[1].tx = A[1].x < 170 ? 138 : 202; A[2].tx = 340 - A[1].tx; await f.say('變成二氧化碳了！', 2000);
      await f.ask('反應後，原子少了幾個？', '0 個', [['0 個'], ['1 個', '數數看，還是 3 個']]); await f.ask('化學變化時，原子只是？', '重新排列', [['消失了', '三個原子都還在'], ['重新排列']]); await f.say('這是道耳頓的原子說', 2000); await f.ask('哪一句後來被推翻？', '原子不能再分', [['物質由原子組成', '這句到現在還是對的'], ['原子不能再分']]); k.win('1803 年，近代化學的開始');
    }),

    'g8_k63-2': game('原子裡面，是實心的嗎？', async (k, f) => {
      const ps = []; let stage = 0, fire = 0, t = 0, shot = 0, back = 0, due = 0; const N = [150, 196].flatMap(a => [-64, 0, 64].map(b => [a, 98 + b]));
      const C = { x: 128, y: 92 }, its = [{ n: '＋', c: '#d8483b', want: 'n', x: 268, y: 40, no: '質子在原子核裡', say: '質子帶正電，在核裡' }, { n: '', c: '#9aa0a8', want: 'n', x: 268, y: 92, no: '中子也在原子核裡', say: '中子不帶電，在核裡' }, { n: '－', c: '#2f6fd0', want: 'e', x: 268, y: 144, no: '電子在原子核外面', say: '電子帶負電，在核外' }];
      k.draw((x, dt) => {
        t += dt; ground(x);
        if(!stage){ x.fillStyle = 'rgba(240,190,60,.3)'; x.fillRect(118, 0, 110, H); N.forEach(p => { glow(x, p[0], p[1], 32, '240,180,40', .45); dot(x, p[0], p[1], 3, '#b5740c'); }); pill(x, '金箔（放大）', 173, 182, INK, 12); pill(x, '正電粒子', 46, 18, HOT, 12);
          if(fire){ due += dt * 11; while(due > 1 && shot < 60){ due--; shot++; const hit = shot % 12 === 6, r = N[shot % 3]; ps.push({ x: 0, y: hit ? r[1] : clamp(12 + (shot * 41) % 172, 6, 190), vx: 170, vy: 0, hit }); } }
          ps.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; if(p.hit && p.vx > 0 && p.x > 144){ p.vx = -150; p.vy = p.y < 90 ? -40 : 46; back++; } else if(!p.hit && p.x > 150 && !p.bent){ p.bent = 1; const d = Math.min(...N.slice(0, 3).map(n => Math.abs(n[1] - p.y))), s = N.slice(0, 3).find(n => Math.abs(n[1] - p.y) === d); if(d < 11) p.vy = (p.y > s[1] ? 1 : -1) * 34; } dot(x, p.x, p.y, 3.6, HOT, '#fff'); }); return; }
        glide(its, dt); x.strokeStyle = 'rgba(47,111,208,.5)'; x.lineWidth = 1.6; x.setLineDash([5, 4]); x.beginPath(); x.arc(C.x, C.y, 74, 0, 7); x.stroke(); x.setLineDash([]); if(!its[0].ok || !its[1].ok) hole(x, C.x - 26, C.y - 26, 52, 52, false); pill(x, '原子核', C.x, C.y + 42, INK, 11); pill(x, '核外', C.x, 180, COLD, 11);
        its.forEach(i => { let px = i.x, py = i.y; if(i.ok && i.want === 'e'){ i.a = (i.a || 0) + dt; px = C.x + Math.cos(i.a * 1.6) * 74; py = C.y + Math.sin(i.a * 1.6) * 74; } ball(x, px, py, i.want === 'e' ? 8 : 14, i.c, i.n); if(!i.ok && !i.held) txt(x, i.say.slice(0, 2), i.x + 36, i.y, 13); });
      });
      await f.press('拉塞福朝金箔發射粒子', '發射！'); fire = 1; await f.until(() => shot === 60 && ps.every(p => p.x > 345 || p.x < -5 || p.y < -5 || p.y > 205)); await f.say('大多穿過去，少數彈回來', 2200);
      await f.ask('大多能穿過，代表原子？', '裡面很空', [['是實心的', '實心的就穿不過去'], ['裡面很空']]); await f.say('中心有很小的原子核', 1900); stage = 1; k.say('把三種粒子放到對的位置');
      await f.place(its, [{ id: 'n', x: C.x, y: C.y, w: 50, h: 50, at: n => [C.x - 9 + n * 18, C.y] }, { id: 'e', x: C.x, y: C.y, w: 170, h: 176 }]); await f.ask('質量幾乎都集中在哪裡？', '原子核', [['原子核'], ['電子', '電子非常非常輕']]); await f.ask('誰發現了中子？', '查兌克', [['湯姆森', '湯姆森發現的是電子'], ['查兌克']]); k.win('電子負、質子正、中子中性');
    }),

    'g8_k63-3': game('多一顆質子，會變誰？', async (k, f) => {
      const E = [['', ''], ['H', '氫'], ['He', '氦'], ['Li', '鋰'], ['Be', '鈹'], ['B', '硼'], ['C', '碳'], ['N', '氮'], ['O', '氧']], NN = [0, 0, 2, 4, 5, 6, 6, 7, 8]; let z = 1, e = 0, pop = 0, t = 0; const seen = { 1: 1 };
      k.draw((x, dt) => { t += dt; pop = Math.max(0, pop - dt * 3); ground(x); shell(x, 112, 98, z, NN[z], z - e, t, 1); x.fillStyle = '#fff'; rr(x, 220, 36, 100, 116, 12); x.fill(); x.strokeStyle = HOT; x.lineWidth = 2.5; x.stroke(); txt(x, String(z), 236, 54, 16, HOT); txt(x, E[z][0], 270, 88, 38 + pop * 10); txt(x, E[z][1], 270, 130, 18); pill(x, '質子 ' + z + ' 顆', 270, 172, HOT, 13); });
      const play = goal => new Promise(r => { const b = () => k.buttons([['－1 質子', () => step(-1)], ['＋1 質子', () => step(1)]]), step = d => { const q = clamp(z + d, 1, 8); if(q === z){ k.say('最少要有 1 顆質子', 'no'); return; } z = q; pop = 1; k.say('變成' + E[z][1] + '了！', 'ok'); if(z === goal){ k.buttons([]); k.later(1300, r); } }; b(); });
      k.say('加質子，做出碳'); await play(6); await f.say('6 顆質子，一定是碳', 1900); k.say('再做出氧'); await play(8); await f.say('質子數就是原子序', 1900);
      await f.ask('拿走一顆電子，還是氧嗎？', '還是氧', [['變成氮', '要看質子，不是電子'], ['還是氧']]); e = 1; await f.say('質子沒變，就是同種元素', 2200); await f.ask('鈉的原子序 11，質子有？', '11 顆', [['11 顆'], ['23 顆', '23 是它的質量數']]); k.win('質子數決定元素的種類');
    }),

    'g8_k63-4': game('原子有多重，要數哪幾種？', async (k, f) => {
      let n = { p: 0, n: 0, e: 0 }, t = 0; const ok = () => n.p === 3 && n.n === 4 && n.e === 3;
      k.draw((x, dt) => { t += dt; ground(x); shell(x, 104, 98, n.p, n.n, n.e, t, 1); panel(x, 206, 12, 124, 84); txt(x, '目標', 228, 28, 12); txt(x, 'Li', 280, 58, 40); txt(x, '7', 246, 42, 18, HOT); txt(x, '3', 246, 78, 18, COLD); panel(x, 206, 104, 124, 82); txt(x, '質量數 ' + (n.p + n.n), 268, 122, 16, HOT); txt(x, '質子 ' + n.p + '＋中子 ' + n.n, 268, 146, 13); txt(x, '電子 ' + n.e, 268, 168, 13, COLD); });
      k.say('左上 7、左下 3，做出鋰'); await new Promise(r => { const add = q => () => { n[q]++; if(n.p > 3){ n.p = 3; k.say('左下是 3，質子 3 顆就好', 'no'); } else if(n.n > 4){ n.n = 4; k.say('3＋4 已經是 7 了', 'no'); } else if(n.e > 3){ n.e = 3; k.say('電子和質子一樣多', 'no'); } else k.say({ p: '質量數多 1', n: '質量數多 1', e: '加電子，質量數沒變' }[q], 'ok'); if(ok()){ k.buttons([]); k.later(1300, r); } }; k.buttons([['＋質子', add('p')], ['＋中子', add('n')], ['＋電子', add('e')]]); });
      await f.say('3 質子＋4 中子＝7', 2000); await f.ask('電子為什麼不算進去？', '太輕了', [['太輕了'], ['不在原子裡', '電子在核外，但還是一員']]); await f.ask('原子序11、質量數23，中子？', '12 顆', [['11 顆', '那是質子的數量'], ['12 顆'], ['34 顆', '是相減，不是相加']]); k.win('質量數＝質子數＋中子數');
    }),

    /* ===== 6-4 週期表 ===== */
    'g8_k64-1': game('這張元素卡，該放哪一格？', async (k, f) => {
      const T = { 1: 'H', 2: 'He', 3: 'Li', 4: 'Be', 5: 'B', 6: 'C', 7: 'N', 8: 'O', 9: 'F', 10: 'Ne', 11: 'Na', 12: 'Mg', 13: 'Al', 14: 'Si', 15: 'P', 16: 'S', 17: 'Cl', 18: 'Ar' }, cw = 39, chh = 42; let hi = 0, t = 0;
      const pos = z => { const r = z < 3 ? 0 : z < 11 ? 1 : 2, c = z === 1 ? 0 : z === 2 ? 7 : z - (r === 1 ? 3 : 11); return [14 + c * cw + cw / 2, 8 + r * chh + chh / 2]; }, col = z => z === 2 || z === 10 || z === 18 ? '#4a94c8' : [3, 4, 11, 12, 13].includes(z) ? '#d08a2a' : [5, 14].includes(z) ? '#7f8f5a' : '#4f9a6a';
      const card = (x, z, px, py, hot) => { x.save(); if(hot){ x.shadowColor = '#ffb000'; x.shadowBlur = 12; } x.fillStyle = col(z); rr(x, px - 17, py - 19, 34, 38, 5); x.fill(); x.restore(); txt(x, String(z), px - 8, py - 11, 10, '#fff'); txt(x, T[z], px + 1, py + 5, 17, '#fff'); };
      const Q = [11, 9, 18, 6], its = Q.map((z, i) => ({ z, want: z, x: 50 + i * 80, y: 168, no: '照編號 ' + z + ' 找位置', say: T[z] + ' 放對了' })), Z = Q.map(z => ({ id: z, x: pos(z)[0], y: pos(z)[1], w: 24, h: 28 }));
      k.draw((x, dt) => { t += dt; glide(its, dt); ground(x); for(let z = 1; z < 19; z++){ const p = pos(z); if(Q.includes(z)) hole(x, p[0] - 17, p[1] - 19, 34, 38, false); else card(x, z, p[0], p[1], hi === 1 && p[0] < 54 || hi === 2 && p[1] > 92); } its.forEach(i => card(x, i.z, i.x, i.y, i.held || i.ok && (hi === 1 && i.z === 11 || hi === 2 && i.y > 92))); if(hi === 1) arrow(x, 34, 140, 34, 166, 6, HOT); if(hi === 2) arrow(x, 40, 146, 300, 146, 6, COLD); if(hi) pill(x, hi === 1 ? '直的一行：族' : '橫的一列：週期', 190, 172, INK, 15); });
      k.say('照原子序，把卡片放回去'); await f.place(its, Z); hi = 1; await f.ask('鋰和鈉在同一行，性質？', '很相似', [['很相似'], ['完全不同', '同一族的就像一家人']]); await f.say('縱行叫族，共 18 族', 2000); hi = 2; await f.say('橫列叫週期，共 7 個', 2000);
      await f.ask('現在的週期表照什麼排？', '原子序', [['原子量', '那是門得列夫最早的排法'], ['原子序']]); k.win('直的是族，橫的是週期');
    }),

    'g8_k64-2': game('鈉為什麼要泡在油裡？', async (k, f) => {
      const I = k.images('g8-6', ['na-oil', 'sodium', 'fire']), J = k.images('g8-5', ['basin']), N = { x: 126, y: 140, want: 'w', say: '哇！鈉燒起來了' }; let t = 0, u = 0;
      k.draw((x, dt) => {
        if(!k.ready(I) || !k.ready(J)) return; t += dt; glide([N], dt); ground(x); put(x, I['na-oil'], 50, 92, 122); put(x, J.basin, 242, 130, 92); pill(x, '水', 242, 184, COLD, 13); pill(x, '礦物油', 50, 170, INK, 12);
        if(N.ok) u = Math.min(1, u + dt / 5); if(u && u < 1){ const px = 242 + Math.sin(t * 2.6) * 42, py = 96 + Math.cos(t * 3.7) * 5, s = 1 - u * .85; put(x, I.sodium, px, py, 20 * s + 3, { shadow: false }); glow(x, px, py - 10, 50 * s + 14, '255,190,60', .8); put(x, I.fire, px, py - 24 * s, 44 * s + Math.sin(t * 20) * 3, { shadow: false }); for(let i = 0; i < 7; i++){ const q = (t * .9 + i / 7) % 1; x.globalAlpha = 1 - q; dot(x, px + Math.sin(i * 2.3) * 22, py - q * 56, 3, '#fff'); } x.globalAlpha = 1; pill(x, 'H₂', Math.min(316, px + 40), 40, INK, 12); }
        else if(!N.ok) put(x, I.sodium, N.x, N.y, 30); if(u === 1) pill(x, '水變成鹼性', 242, 40, '#8a3fb0', 14);
      });
      k.say('把一小塊鈉拖進水裡'); await f.place([N], [{ id: 'w', x: 242, y: 112, w: 120, h: 90, at: () => [242, 96] }]); await f.until(() => u === 1); await f.ask('冒出來的是什麼氣體？', '氫氣', [['氧氣', '會燒起來的是它自己'], ['氫氣']]);
      await f.ask('鈉泡在油裡，是要隔開？', '水和空氣', [['水和空氣'], ['陽光', '剛剛碰到什麼才起火？']]); await f.ask('鉀和鈉同一族，碰到水？', '也會起火', [['沒有反應', '同族的性質很相似'], ['也會起火']]); await f.ask('氫在第 1 族，是鹼金屬嗎？', '不是', [['是', '氫是非金屬的氣體'], ['不是']]); k.win('軟又活潑，遇水生成氫氣');
    }),

    'g8_k64-3': game('滴一滴，誰會變成牛奶色？', async (k, f) => {
      const I = k.images('g8-6', ['palette', 'dropper']), S = [['氯化鎂', 1], ['氯化鈉', 0], ['氯化鈣', 1], ['氯化鉀', 0], ['氯化鋇', 1]], P = { x: 170, y: 100, h: 180 }, done = {}; let t = 0, drop = null;
      const at = i => { const w = P.h * (I.palette.width / I.palette.height); return [P.x + (WELL[i][0] - .5) * w, P.y + (WELL[i][1] - .5) * P.h]; }, L = [[250, 14], [290, 78], [272, 168], [68, 168], [50, 78]];
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; ground(x); put(x, I.palette, P.x, P.y, P.h);
        S.forEach(([s, y], i) => { const p = at(i); const wt = x.createRadialGradient(p[0], p[1], 6, p[0], p[1], 23); wt.addColorStop(0, 'rgba(86,152,188,.34)'); wt.addColorStop(.8, 'rgba(86,152,188,.28)'); wt.addColorStop(1, 'rgba(86,152,188,0)'); x.fillStyle = wt; x.beginPath(); x.arc(p[0], p[1], 23, 0, 7); x.fill(); if(done[i]){ done[i] = Math.min(1, done[i] + dt / 1.4); if(y) for(let j = 0; j < 9; j++){ const a = j * 2.4; glow(x, p[0] + Math.cos(a) * 11, p[1] + Math.sin(a) * 11, 14, '255,255,255', done[i] * .95); } if(y){ x.globalAlpha = done[i]; dot(x, p[0], p[1], 15, 'rgba(246,246,242,.85)'); x.globalAlpha = 1; } } else if(!drop) ring(x, p[0], p[1], t + i, 17); pill(x, s, L[i][0], L[i][1], done[i] && y ? HOT : INK, 12); });
        if(drop){ drop.u += dt / .8; const p = at(drop.i); put(x, I.dropper, p[0], p[1] - 58, 84); if(drop.u < 1) dot(x, p[0], p[1] - 16 + drop.u * 16, 3.5, '#8cc8ee', '#fff'); else { const i = drop.i; drop = null; done[i] = .01; k.say(S[i][1] ? S[i][0] + '：白色沉澱' : S[i][0] + '：沒有變化', S[i][1] ? 'ok' : ''); } }
      });
      k.say('點圓格，滴入碳酸鈉溶液'); k.tap((px, py) => { if(!I.ok || drop) return; const i = S.findIndex((_, j) => { const p = at(j); return Math.hypot(p[0] - px, p[1] - py) < 24; }); if(i >= 0 && !done[i]) drop = { i, u: 0 }; });
      await f.until(() => S.every((_, i) => done[i] === 1)); await f.wait(1300); await f.ask('會沉澱的是哪三種？', '鎂、鈣、鋇', [['鈉和鉀', '這兩格還是透明的'], ['鎂、鈣、鋇']]); await f.ask('它們都在週期表的？', '第 2 族', [['第 1 族', '鈉和鉀才是第 1 族'], ['第 2 族']]); await f.ask('滴管為什麼不能混用？', '會互相汙染', [['會互相汙染'], ['滴管會壞掉', '沾到別的溶液就不準了']]); k.win('同一族，化學性質相似');
    }),

    'g8_k64-4': game('哪些元素最懶得反應？', async (k, f) => {
      const I = k.images('g8-6', ['chlorine', 'bromine', 'iodine', 'balloon', 'neon']), its = [['balloon', '氦', 'n', 66, '氦很安定，不會燒'], ['chlorine', '氯', 'h', 54, '氯能殺菌，很活潑'], ['iodine', '碘', 'h', 54, '碘做的碘酒能殺菌'], ['neon', '氖', 'n', 9, '氖很安定，做成燈管'], ['bromine', '溴', 'h', 54, '溴有毒，也很活潑']].map(([im, s, want, h, say], i) => ({ im, s, want, h, say, no: say, x: 36 + i * 67, y: 144 }));
      const Z = [{ id: 'h', x: 86, y: 48, w: 156, h: 82, at: n => [36 + n * 50, 40] }, { id: 'n', x: 254, y: 48, w: 156, h: 82, at: (n, i) => i.im === 'neon' ? [284, 40] : [210, 40] }]; let on = 0, t = 0;
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; glide(its, dt); ground(x);
        if(on){ x.fillStyle = '#17141f'; x.fillRect(0, 0, W, H); const a = on > 1 ? .85 + Math.sin(t * 30) * .04 : 0; for(let i = 0; i < 7; i++) glow(x, 80 + i * 30, 92, 62, '255,70,40', a * .5); put(x, I.neon, 170, 92, 30, { shadow: false }); if(a) for(const w of [18, 9]){ x.fillStyle = w > 9 ? 'rgba(255,80,50,.75)' : 'rgba(255,215,190,.9)'; rr(x, 76, 92 - w / 2, 188, w, w / 2); x.fill(); } return; }
        Z.forEach((z, i) => { hole(x, z.x - 78, 7, 156, 84, z.n); pill(x, i ? '很安定' : '很活潑', z.x, 100, i ? COLD : HOT, 12); }); its.forEach(i => { put(x, I[i.im], i.x, i.y - (i.ok ? 4 : 8), i.h); chip(x, i.s, i.x, i.y + 34, '#4a5b6c'); });
      });
      k.say('分成活潑的和安定的'); await f.place(its, Z); await f.say('活潑的叫鹵素，第 17 族', 2100); await f.say('安定的是惰性氣體，18 族', 2100); await f.ask('氣球灌氦氣，不灌氫氣？', '怕氫氣爆炸', [['怕氫氣爆炸'], ['氫氣比較重', '氫氣其實最輕']]); on = 1; await f.press('把氖燈管接上電', '⚡ 通電'); on = 2; await f.say('氖氣發出紅光', 2600); k.win('鹵素活潑，惰性氣體安定');
    }),

    /* ===== 6-5 分子與化學式 ===== */
    'g8_k65-1': game('氧原子喜歡自己一個嗎？', async (k, f) => {
      const A = [[50, 60], [128, 124], [204, 60], [286, 124]].map(([x, y]) => ({ x, y })); let sel = -1, pairs = 0, stage = 0, t = 0;
      k.draw((x, dt) => {
        t += dt; ground(x);
        if(!stage){ glide(A, dt); A.forEach((a, i) => { const w = a.p ? 0 : Math.sin(t * 2 + i) * 3; if(i === sel) ring(x, a.x, a.y + w, t, 31); atom(x, 'O', a.x, a.y + w, 25); }); if(pairs) pill(x, '氧分子 ' + pairs + ' 個', 170, 180, INK, 13); return; }
        ['甲', '乙', '丙'].forEach((s, i) => { const a = 6 + i * 112; panel(x, a, 8, 104, 152); pill(x, s, a + 52, 176, INK, 13); const at = j => [a + 30 + (j % 2) * 46 + Math.sin(t * 1.3 + j * 2) * 3, 36 + Math.floor(j / 2) * 46 + Math.cos(t * 1.7 + j) * 3]; for(let j = 0; j < 6; j++){ const p = at(j), o = i === 0 || i === 2 && j % 3 === 0; if(i === 1) water(x, p[0], p[1] - 4, 10); else ['a', 'b'].forEach((_, q) => atom(x, o ? 'O' : 'N', p[0] - 8 + q * 16, p[1], 11)); } });
      });
      k.say('點兩顆氧原子，讓它們牽手'); await new Promise(r => k.tap((px, py) => { if(stage) return; const i = A.findIndex(a => !a.p && Math.hypot(a.x - px, a.y - py) < 32); if(i < 0) return; if(sel < 0 || sel === i){ sel = i; return; } const a = A[sel], b = A[i]; sel = -1; a.p = b.p = 1; const c = pairs ? 244 : 96; pairs++; a.tx = c - 19; b.tx = c + 19; a.ty = b.ty = 92; k.say(pairs < 2 ? '再配一對' : '兩個兩個結合，才穩定', 'ok'); if(pairs === 2) k.later(2000, r); }, () => stage ? [] : A.filter((a, i) => !a.p && i !== sel).map(a => [a.x, a.y])));
      stage = 1; const letters = a => a.map(s => [s, '數一數有幾種分子']); await f.ask('哪一格是混合物？', '丙', letters(['甲', '乙', '丙'])); await f.say('丙有兩種分子混在一起', 2000); await f.ask('哪一格是化合物？', '乙', [['甲', '甲只有一種原子'], ['乙']]); await f.ask('氦氣的分子有幾個原子？', '1 個', [['1 個'], ['2 個', '氦自己一個就很穩定']]); k.win('表現物質特性的最小單位');
    }),

    'g8_k65-2': game('水分子，怎麼用符號寫？', async (k, f) => {
      const A = [['H', 52, 150], ['O', 130, 150], ['H', 210, 150], ['C', 288, 150]].map(([n, x, y]) => ({ n, x, y, want: n, say: '對！繼續拼' })), Z = [{ id: 'O', one: true, x: 92, y: 42, w: 46, h: 46 }, { id: 'H', one: true, x: 62, y: 92, w: 40, h: 40 }, { id: 'H', one: true, x: 122, y: 92, w: 40, h: 40 }]; let f1 = '？', stage = 0, t = 0; A[3].no = '水裡面沒有碳';
      k.draw((x, dt) => {
        t += dt; ground(x); panel(x, 190, 22, 136, 84); txt(x, f1, 258, 66, f1.length > 3 ? 34 : 40);
        if(stage === 2){ atom(x, 'O', 58, 64, 22); atom(x, 'O', 126, 64, 22); atom(x, 'C', 92, 64, 22); pill(x, '二氧化碳', 92, 112, INK, 13); return; }
        glide(A, dt); if(!stage) Z.forEach(z => hole(x, z.x - z.w / 2, z.y - z.h / 2, z.w, z.h, z.full)); A.slice(0, stage ? 3 : 4).sort((a, b) => a.n < b.n ? -1 : 1).forEach(a => atom(x, a.n, a.x, a.y, a.n === 'H' ? 16 : 22)); if(stage) pill(x, '水', 92, 126, INK, 13);
      });
      k.say('拖原子，拼出水分子'); let n = 0; const P = f.place(A, Z, () => { n++; k.say(n < 3 ? '對！繼續拼' : '拼好了！', 'ok'); }); await Promise.race([P, f.until(() => n === 3)]); k.pointer(null); await f.wait(700); stage = 1; A.slice(0, 3).forEach(a => { if(a.n === 'O'){ a.tx = 92; a.ty = 52; } else { a.tx = a.x < 92 ? 68 : 116; a.ty = 76; } }); f1 = 'H？O';
      await f.ask('H 右下角要寫多少？', '2', [['1', '數數看有幾個氫'], ['2'], ['3', '氧不能算進去']]); f1 = 'H₂O'; await f.say('氧只有 1 個，1 不用寫', 2200); stage = 2; f1 = '？'; await f.ask('換這個分子，怎麼寫？', 'CO₂', [['C₂O', '2 要寫在氧的右下角'], ['CO₂'], ['CO2', '數字要小，放右下角']]); f1 = 'CO₂'; k.win('用符號和數字表示組成');
    }),

    'g8_k65-3': game('NaCl 還是 ClNa？', async (k, f) => {
      const R = [['氯化鈉', ['Cl', 'Na'], ['Na', 'Cl'], '金屬要寫在前面'], ['二氧化碳', ['O₂', 'C'], ['C', 'O₂'], '氧要寫在後面'], ['葡萄糖', ['O₆', 'C₆', 'H₁₂'], ['C₆', 'H₁₂', 'O₆'], '順序是碳、氫、氧'], ['氫氧化鈉', ['OH', 'Na'], ['Na', 'OH'], '原子團寫在後面']]; let r = 0, its = [], Z = [], done = 0; const C = { Na: '#8a5bc4', Cl: '#4ba547', 'O₂': '#d8392f', C: '#3d4148', 'O₆': '#d8392f', 'C₆': '#3d4148', 'H₁₂': '#6f8296', OH: '#c9622f' };
      const block = (x, s, px, py) => { x.save(); x.shadowColor = 'rgba(60,45,30,.4)'; x.shadowBlur = 7; x.shadowOffsetY = 4; x.fillStyle = C[s]; rr(x, px - 33, py - 25, 66, 50, 10); x.fill(); x.restore(); const g = x.createLinearGradient(0, py - 25, 0, py + 25); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); x.fillStyle = g; rr(x, px - 33, py - 25, 66, 50, 10); x.fill(); txt(x, s, px, py + 1, 26, '#fff'); };
      k.draw((x, dt) => { glide(its, dt); ground(x); pill(x, R[r][0], 170, 20, INK, 15); Z.forEach(z => hole(x, z.x - 36, z.y - 28, 72, 56, z.full)); its.forEach(i => block(x, i.s, i.x, i.y)); for(let i = 0; i < R.length; i++) dot(x, 146 + i * 16, 188, 4, i < done ? '#2f9e5f' : 'rgba(59,42,30,.25)'); });
      for(r = 0; r < R.length; r++){ const [, mix, right, why] = R[r], at = (i, n) => 170 + (i - (n - 1) / 2) * 86; its = mix.map((s, i) => ({ s, want: s, x: at(i, mix.length), y: 148, no: why })); Z = right.map((s, i) => ({ id: s, x: at(i, right.length), y: 76, w: 72, h: 56 })); k.say(r ? '換下一個，排排看' : '把符號拖到對的順序'); await f.place(its, Z, () => k.say('放對了', 'ok')); done++; await f.say(why, 1800); if(r === R.length - 1) break; }
      await f.ask('水只有 1 個氧，要寫 1 嗎？', '不用寫', [['要寫 H₂O₁', '1 可以省略'], ['不用寫']]); k.win('金屬在前，氧在後');
    }),

    'g8_k65-4': game('2H₂O，前面的 2 是什麼？', async (k, f) => {
      let n = 1, mode = 0, t = 0;
      k.draw((x, dt) => {
        t += dt; ground(x); if(mode){ panel(x, 12, 20, 150, 130); panel(x, 178, 20, 150, 130); atom(x, 'O', 56, 76, 24); atom(x, 'O', 118, 76, 24); atom(x, 'O', 236, 76, 24); atom(x, 'O', 270, 76, 24); txt(x, '2O', 87, 128, 26); txt(x, 'O₂', 253, 128, 26); return; }
        for(let i = 0; i < n; i++) water(x, 170 + (i - (n - 1) / 2) * 78, 52 + Math.sin(t * 2 + i) * 3, 21); panel(x, 92, 112, 156, 72); txt(x, n > 1 ? String(n) : '', 126, 148, 40, HOT); txt(x, 'H₂O', n > 1 ? 188 : 170, 148, 38);
      });
      const make = (m, goal) => new Promise(r => { k.say(m); const go = d => () => { const q = clamp(n + d, 1, 4); if(q === n){ k.say(d > 0 ? '太多了，放不下囉' : '至少要有 1 個', 'no'); return; } n = q; k.say('現在有 ' + n * 2 + ' 個氫原子', n === goal ? 'ok' : ''); if(n === goal){ k.buttons([]); k.later(1700, r); } }; k.buttons([['－1 個水分子', go(-1)], ['＋1 個水分子', go(1)]]); });
      await make('做出 6 個氫原子', 3); await f.say('3 個分子 × 2 ＝ 6 個', 2000); await f.ask('3H₂O 有幾個氧原子？', '3 個', [['1 個', '每個水分子都有一個氧'], ['3 個']]); await f.ask('前面的 3 代表什麼？', '3 個分子', [['3 個分子'], ['3 個原子', '原子數寫在右下角']]);
      mode = 1; await f.ask('哪個是一個氧分子？', 'O₂', [['2O', '兩個原子還沒牽手'], ['O₂']]); await f.ask('2CO₂ 共有幾個氧原子？', '4 個', [['2 個', '分子數要乘右下角的數'], ['4 個']]); k.win('前面是分子，右下是原子');
    }),
  };
});
