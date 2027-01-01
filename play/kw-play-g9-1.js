/* 九上第一章的課本關鍵字小互動。畫法從 KW_PLAY.kit 來，要排在 kw-play-g7-3.js 後面載入。
   圖片在 kw-art/g9-1，只有物品和場景；位置、速度、落下的距離、圖線都在這裡計算。 */
KW_PLAY.add(({ W, H, INK, clamp, dot, rr, txt, arrow }) => {
  const { HOT, COLD, ease, mixN, put, pill, chip, hole, glide, game, scene, at, stage, choose } = KW_PLAY.kit;
  const D = 'g9-1', GREEN = '#2f9e5f', GOLD = '#d98a1a', VEL = '#2f6fd0', ACC = '#d8483b';

  /* 圖上固定的位置（佔整張圖的比例），換圖時只改這裡 */
  const TRACK = { cx: .498, cy: .506, rx: .388, ry: .339, s: .196, go: .194 };   // 跑道中線：中心、半寬、半高、直線段的半長、起跑線在全程的哪裡
  const DIAL = [.5, .5, .36];                                  // 時速表：指針中心、長度（佔高度）
  const FACE = [.5, .622, .26];                                 // 碼錶：指針中心、長度
  const TUBE = { top: .24, low: .9 };                          // 玻璃管裡面的上下

  // 有白邊的箭頭，畫力、速度、位移用
  function vec(x, x1, y1, x2, y2, c, s, w){ if(Math.hypot(x2 - x1, y2 - y1) < 5) return; w = w || 5; const a = Math.atan2(y2 - y1, x2 - x1); arrow(x, x1 - Math.cos(a) * 2, y1 - Math.sin(a) * 2, x2 + Math.cos(a) * 3, y2 + Math.sin(a) * 3, w + 3.5, '#fff'); arrow(x, x1, y1, x2, y2, w, c); if(s){ const v = Math.abs(Math.sin(a)) > .7; pill(x, s, clamp((v ? x2 : (x1 + x2) / 2) + (v ? 30 : 0), 30, W - 30), v ? (y1 + y2) / 2 : y1 - 17, c, 12); } }
  const card = (x, a, b, w, h) => { x.save(); x.shadowColor = 'rgba(60,45,30,.28)'; x.shadowBlur = 6; x.shadowOffsetY = 2; x.fillStyle = 'rgba(255,253,246,.96)'; rr(x, a, b, w, h, 10); x.fill(); x.restore(); };
  // 座標軸：原點在 (a,b)，往右 w、往上 h、往下 d
  function axes(x, a, b, w, h, sx, sy, d){ arrow(x, a, b + (d || 0), a, b - h, 1.8, INK); arrow(x, a, b, a + w, b, 1.8, INK); txt(x, sy, a + 6, b - h + 1, 12, INK, 'left'); txt(x, sx, a + w, b + 12, 12, INK, 'right'); }
  function line(x, P, c, w){ x.strokeStyle = c; x.lineWidth = w || 3; x.lineJoin = x.lineCap = 'round'; x.beginPath(); P.forEach(p => x.lineTo(p[0], p[1])); x.stroke(); x.lineCap = 'butt'; }
  const needle = (x, c, r, a) => { x.save(); x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 3; line(x, [c, [c[0] + Math.sin(a) * r, c[1] - Math.cos(a) * r]], '#d8392f', 2.6); x.restore(); dot(x, c[0], c[1], 4, '#3a3f47'); };
  // 像地圖上的路
  const road = (x, P, w) => { line(x, P, 'rgba(70,70,70,.55)', w + 4); line(x, P, '#f6f1e4', w); };
  const pathLen = P => P.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
  function onPath(P, u){ let d = clamp(u, 0, 1) * pathLen(P); for(let i = 1; i < P.length; i++){ const [a, b] = [P[i - 1], P[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if(d <= l || i === P.length - 1){ const q = l ? Math.min(1, d / l) : 0; return [mixN(a[0], b[0], q), mixN(a[1], b[1], q), Math.atan2(b[1] - a[1], b[0] - a[0])]; } d -= l; } }
  const smooth = (P, n) => { const R = []; for(let i = 0; i < P.length - 1; i++){ const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for(let j = 0; j < n; j++){ const t = j / n, g = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); R.push([g(0), g(1)]); } } R.push(P[P.length - 1]); return R; };
  // 遊樂園地上的數線：1 公尺 28 像素
  const px = m => 170 + m * 28;
  function ruler(x, o){ card(x, 6, 150, 328, 42); line(x, [[16, 164], [324, 164]], INK, 2); for(let m = -5; m <= 5; m++){ line(x, [[px(m), 160], [px(m), 168]], INK, 1.6); if(o != null){ const v = m - o; txt(x, (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v), px(m), 180, 12, v ? INK : HOT); } } }
  // 走路的人：leg 讓身體上下動一點；r 是跑步
  const walker = (x, I, a, y, h, dir, go, t, run) => put(x, run ? I['boy-run'] : I['boy-walk'], a, y - h / 2 - (go ? Math.abs(Math.sin(t * 9)) * 2.5 : 0), h, { flip: dir < 0 });
  const B = ['stall-soda', 'stall-tako', 'stall-info', 'stall-dart', 'strong', 'boy-walk', 'boy-run', 'fair'];

  Object.assign(KW_PLAY.kit, { vec, card, axes, line, needle, onPath, smooth, pathLen });

  return {
    /* ===== 1-1 位置、路徑長與位移 ===== */
    'g9_k11-1': game('攤位的位置，怎麼說才清楚？', async (k, f) => {
      const I = k.images(D, B), A = [['+5', 'r', '服務臺在右邊 5 m'], ['−3', 'l', '章魚丸子在左邊 3 m'], ['0', 'o', '彈珠汽水就是原點']].map(([s, want, say], i) => ({ s, want, say, no: '看往左還是往右', x: 110 + i * 60, y: 24 })); let o = 0, n = 0, org = null, so = 0;
      const Z = [['l', -3], ['o', 0], ['r', 5]].map(([id, m]) => ({ id, x: Math.min(px(m), 304), y: 100, w: 76, h: 110, one: true, at: () => [Math.min(px(m), 308), 50] }));
      stage(k, [I], (x, dt) => { scene(x, I.fair); so += ((org || 0) - so) * Math.min(1, dt * 5); ruler(x, org); [['stall-tako', -3], ['stall-soda', 0], ['stall-info', 5]].forEach(([s, m]) => put(x, I[s], Math.min(px(m), 304), 106, 78)); if(org != null){ pill(x, '原點', clamp(px(so), 26, 306), 142, HOT, 12); } if(n){ glide(A, dt); A.forEach(a => chip(x, a.s, a.x, a.y, a.ok ? GREEN : undefined)); } });
      await f.until(() => k.ready(I)); await f.ask('只說「在 3 m」，知道是哪裡嗎？', '不知道', [['知道', '從哪裡量？往哪邊？'], ['不知道']]); org = 0; await f.say('先選彈珠汽水當原點', 1800); await f.say('往右是正，往左是負', 1800); n = 1; k.say('把座標拖給攤位'); await f.place(A, Z); n = 0;
      await f.press('如果換一個原點呢？', '📍 改用服務臺'); org = 5; await f.say('每個攤位的座標都變了', 2200); await f.ask('彈珠汽水的座標變成？', '−5 m', [['−5 m'], ['+5 m', '它在服務臺的左邊']]); await f.ask('章魚丸子的座標變成？', '−8 m', [['−3 m', '從服務臺往左數'], ['−8 m']]); k.win('原點、方向、單位長度');
    }),

    'g9_k11-2': game('走了很遠，離起點多遠？', async (k, f) => {
      const I = k.images(D, B), P = [-5, 2, -3, 0], N = ['', '大力士', '章魚丸子', '彈珠汽水']; let leg = 0, u = 1; const pos = () => leg ? mixN(P[leg - 1], P[leg], ease(u)) : P[0];
      stage(k, [I], (x, dt, t) => { scene(x, I.fair); const go = u < 1; u = Math.min(1, u + dt / 1.9); [['stall-dart', -5, 74], ['stall-tako', -3, 62], ['stall-soda', 0, 62], ['strong', 2, 78]].forEach(([s, m, h]) => put(x, I[s], clamp(px(m), 30, 310), 132 - h / 2, h)); ruler(x, 0);
        const p = pos(); for(let i = 1; i <= leg; i++){ const a = P[i - 1], b = i < leg ? P[i] : p; line(x, [[px(a), 138 + i * 5], [px(b), 138 + i * 5]], GOLD, 4); } walker(x, I, clamp(px(p), 22, 318), 152, 62, leg && P[leg] < P[leg - 1] ? -1 : 1, go, t);
        if(leg){ const L = P.slice(1, leg).reduce((s, v, i) => s + Math.abs(v - P[i]), 0) + Math.abs(p - P[leg - 1]), d = p + 5; pill(x, '路徑長 ' + L.toFixed(0) + ' m', 86, 18, GOLD, 14); pill(x, '位移 ' + (d > .4 ? '+' : '') + d.toFixed(0) + ' m', 246, 18, VEL, 14); vec(x, px(-5), 44, px(p), 44, VEL, '', 4); } });
      await f.until(() => k.ready(I)); k.say('從射飛鏢出發'); for(let i = 1; i < 4; i++){ await f.press(i === 1 ? '從射飛鏢出發' : i === 2 ? '走了 7 m，再往回走' : '又走 5 m，再往右', '🚶 走到' + N[i]); leg = i; u = 0; k.say('看上面兩個數字'); await f.until(() => u === 1); }
      await f.ask('7＋5＋3，是哪一個？', '路徑長', [['位移', '這是走過的總長'], ['路徑長']]); await f.ask('從 −5 到 0，位移是？', '+5 m', [['+5 m'], ['15 m', '位移只看頭和尾']]); await f.ask('什麼時候兩個一樣大？', '直走不回頭', [['走得很快', '和快慢沒有關係'], ['直走不回頭']]); k.win('位移＝終點減起點');
    }),

    'g9_k11-3': game('只說「走 5 步」，找得到嗎？', async (k, f) => {
      const I = k.images(D, ['boy-walk', 'boy-run', 'chest', 'fair']); let p = 0, to = 0, open = 0, dir = 1, st = 0;
      const A = [['位移', 'v'], ['時間', 's'], ['速度', 'v'], ['路徑長', 's'], ['力', 'v'], ['質量', 's']].map(([s, want], i) => ({ s, want, say: want === 'v' ? s + '要說方向' : s + '只有大小', no: want === 'v' ? '它有沒有往哪邊？' : '它不會往左往右', x: 62 + i % 3 * 108, y: i < 3 ? 142 : 176 }));
      const Z = [{ id: 'v', x: 87, s: '有方向' }, { id: 's', x: 253, s: '只有大小' }].map(z => Object.assign(z, { y: 62, w: 152, h: 112, at: j => [z.x + (j === 2 ? 0 : j ? 36 : -36), j === 2 ? 92 : 56] }));
      stage(k, [I], (x, dt, t) => { if(st){ Z.forEach(z => { hole(x, z.x - z.w / 2, 8, z.w, 106); txt(x, z.s, z.x, 24, 14, z.id === 'v' ? VEL : GOLD); }); glide(A, dt); A.forEach(a => chip(x, a.s, a.x, a.y, a.ok ? GREEN : undefined)); return; }
        scene(x, I.fair); const go = Math.abs(to - p) > .02; p += Math.sign(to - p) * Math.min(Math.abs(to - p), dt * 3); if(open) put(x, I.chest, 302, 148, 52); walker(x, I, px(p) , 172, 92, dir, go, t); if(go || p) for(let i = 1; i <= Math.abs(Math.round(p)); i++) dot(x, px(Math.sign(p) * (i - .5)), 180, 3.4, '#fff', INK); });
      await f.until(() => k.ready(I)); const go = async (d, m) => { dir = d; to = d * 4; await f.until(() => Math.abs(to - p) < .02); await f.say(m, 1700, 'no'); dir = -d; to = 0; await f.until(() => Math.abs(p) < .02); };
      const g = await choose(k, '寶藏在 5 步外，往哪走？', [['⬅ 往左', -1], ['往右 ➡', 1]]); k.say('走走看'); if(g < 0) await go(-1, '沒有寶藏！'); else { dir = 1; to = 4; await f.until(() => Math.abs(to - p) < .02); open = 1; await f.say('這次只是猜中的', 2000); }
      if(!open) await f.ask('提示：往右 5 步', '往右 ➡', [['⬅ 往左', '提示說往右'], ['往右 ➡']]); dir = 1; to = 4; k.say('往右走'); await f.until(() => Math.abs(to - p) < .02); open = 1; await f.say('大小加方向，才找得到', 2200);
      st = 1; k.say('哪些要說方向？拖過去'); await f.place(A, Z); await f.ask('有大小也有方向，叫？', '向量', [['向量'], ['純量', '純量只有大小']]); k.win('向量有方向，純量沒有');
    }),

    'g9_k11-4': game('兩條路，哪條的位移大？', async (k, f) => {
      const I = k.images(D, ['hills', 'track', 'car-top', 'boy-run']), S = [44, 156], E = [296, 44], R = [smooth([S, [96, 168], [84, 108], [40, 74], [92, 40], [150, 66], [134, 120], [196, 128], [214, 74], [196, 30], [252, 20], E], 12), smooth([S, [120, 166], [214, 158], [284, 118], E], 16)], KM = [48, 27]; const done = [0, 0]; let r = -1, u = 0, st = 0, lap = 0, go = 0;
      const T = TRACK, oval = q => { const s = T.s * W, a = (T.rx - T.s) * W, b = T.ry * H, L = 2 * s, C = Math.PI * (a + b) / 2, tot = 2 * L + 2 * C, d = ((q % 1) + 1) % 1 * tot, cx = T.cx * W, cy = T.cy * H; if(d < L) return [cx - s + d, cy + b]; if(d < L + C){ const w = (d - L) / C * Math.PI; return [cx + s + Math.sin(w) * a, cy + Math.cos(w) * b]; } if(d < 2 * L + C) return [cx + s - (d - L - C), cy - b]; const w = (d - 2 * L - C) / C * Math.PI; return [cx - s - Math.sin(w) * a, cy - Math.cos(w) * b]; };
      stage(k, [I], (x, dt) => { if(!st){ scene(x, I.hills); R.forEach((P, i) => { road(x, P, 7); if(done[i]) line(x, P, GOLD, 3); }); if(r >= 0){ u = Math.min(1, u + dt / (r ? 2.2 : 3.6)); } if(done[0] && done[1]) vec(x, S[0], S[1], E[0] - 8, E[1] + 4, VEL, '', 5); [[S, '高鐵站'], [E, '學校']].forEach(([p, s], i) => { dot(x, p[0], p[1], 7, HOT, '#fff'); pill(x, s, p[0], p[1] + (i ? -20 : 21), INK, 13); }); if(r >= 0){ const p = onPath(R[r], u); put(x, I['car-top'], p[0], p[1], 15, { rot: p[2] }); } if(done[0]) pill(x, KM[0] + ' km', 74, 22, GOLD, 13); if(done[1]) pill(x, KM[1] + ' km', 262, 152, GOLD, 13); return; }
        scene(x, I.track, 1); if(go) lap = Math.min(1, lap + dt / 4); const s = oval(T.go), p = oval(T.go + lap); dot(x, s[0], s[1], 6, HOT, '#fff'); if(lap < .995) vec(x, s[0], s[1], p[0], p[1], VEL, '', 4); put(x, I['boy-run'], p[0], p[1] - 14, 36, { flip: lap > .153 && lap < .653 }); pill(x, '跑了 ' + Math.round(lap * 400) + ' m', 170, 88, GOLD, 15); });
      await f.until(() => k.ready(I)); while(!(done[0] && done[1])){ const c = await choose(k, done[0] || done[1] ? '換另一條路看看' : '從高鐵站開車到學校', [[done[0] ? '✓ 走過山路' : '🚗 走山路', 0], [done[1] ? '✓ 走過大路' : '🚗 走大路', 1]].filter(b => !done[b[1]])); r = c; u = 0; k.say('看看開了幾公里'); await f.until(() => u === 1); done[c] = 1; await f.say('這條路 ' + KM[c] + ' km', 1500); }
      r = -1; await f.ask('兩條路，什麼一樣？', '位移', [['路徑長', '48 和 27 不一樣'], ['位移']]); await f.say('起點終點一樣，位移就一樣', 2100); st = 1; await f.press('再去操場跑一圈', '🏃 跑 400 m'); go = 1; k.say('藍色箭頭是位移'); await f.until(() => lap === 1); await f.ask('跑一圈回到起點，位移？', '0', [['400 m', '藍色箭頭還在嗎？'], ['0']]); k.win('位移只看起點和終點');
    }),

    /* ===== 1-2 速率與速度 ===== */
    'g9_k12-1': game('跑回原點，平均速度多少？', async (k, f) => {
      const I = k.images(D, ['boy-run', 'boy-walk', 'fair', 'watch', 'dial', 'car-side', 'camera', 'road']); let u = 0, go = 0, st = 0, v = 36, s = 36;
      stage(k, [I], (x, dt, t) => { if(!st){ scene(x, I.fair); if(go) u = Math.min(1, u + dt / 4.5); const q = u < .5 ? u * 2 : 2 - u * 2, a = 44 + q * 250; line(x, [[44, 170], [294, 170]], '#fff', 4); [[44, '0 m'], [294, '60 m']].forEach(([p, n]) => { dot(x, p, 170, 5, HOT, '#fff'); pill(x, n, p, 184, INK, 12); }); put(x, I.watch, 170, 52, 92); needle(x, at(I.watch, 170, 52, 92, FACE), 92 * FACE[2], u * 50 / 60 * 6.283); walker(x, I, a, 166, 74, u < .5 ? 1 : -1, go && u < 1, t, true); pill(x, '跑了 ' + Math.round(u * 120) + ' m', 62, 20, GOLD, 13); pill(x, Math.round(u * 50) + ' 秒', 280, 20, INK, 13); return; }
        s += (v - s) * Math.min(1, dt * 5); scene(x, I.fair); put(x, I.camera, 306, 112, 120); put(x, I['car-side'], 222, 150, 58, { rot: Math.sin(t * 20) * .004 * s / 36 }); put(x, I.dial, 82, 76, 136); needle(x, at(I.dial, 82, 76, 136, DIAL), 136 * DIAL[2], (s / 120 - .5) * 4.2); pill(x, Math.round(s) + ' km/hr', 82, 162, HOT, 14); pill(x, '＝ ' + (s / 3.6).toFixed(0) + ' m/s', 214, 30, VEL, 16); });
      await f.press('跑到 60 m，再跑回來', '🏃 開始跑'); go = 1; k.say('看碼錶和距離'); await f.until(() => u === 1); await f.ask('平均速率＝120÷50？', '2.4 m/s', [['2.4 m/s'], ['0', '速率看跑了多長']]); await f.ask('回到原點，位移是？', '0', [['120 m', '位移看起點和終點'], ['0']]); await f.ask('所以平均速度是？', '0', [['0'], ['2.4 m/s', '速度＝位移÷時間']]);
      st = 1; await f.say('再看汽車的時速表', 1700, ''); k.say('拉到 72 km/hr 以上'); k.slider(['慢', '快'], 15, n => { v = 18 + n * .9; }); await f.until(() => s > 71); v = 72; await f.say('72 km/hr 就是 20 m/s', 2200); await f.ask('時速表指的是哪一種？', '瞬時速率', [['平均速率', '它只管現在多快'], ['瞬時速率']]); await f.ask('區間測速算的是？', '平均速率', [['平均速率'], ['瞬時速率', '它量一整段路的時間']]); k.win('速率看路徑，速度看位移');
    }),

    'g9_k12-2': game('走路也能畫成一條線？', async (k, f) => {
      const I = k.images(D, ['boy-walk', 'boy-run', 'fair']), P = [0, 2, 7, 7, 3]; let n = 0, u = 1, meet = 0; const gx = t => 40 + t * 42, gy = m => 118 - m * 12.5;
      stage(k, [I], (x, dt, t) => { scene(x, I.fair); card(x, 8, 6, 226, 132); axes(x, 40, 118, 184, 100, '時間', '位置'); const go = u < 1; u = Math.min(1, u + dt / 1.7); const p = n ? mixN(P[n - 1], P[n], u) : 0, L = P.slice(0, Math.max(1, n)).map((m, i) => [gx(i), gy(m)]); if(n) L.push([gx(n - 1 + u), gy(p)]); if(n) line(x, L, HOT, 4); dot(x, ...L[L.length - 1], 5, HOT, '#fff'); if(meet){ line(x, [[gx(0), gy(7.5)], [gx(4), gy(.5)]], VEL, 3); dot(x, gx(1.55), gy(4.79), 7, '#ffd23f', INK); }
        line(x, [[40, 170], [300, 170]], '#fff', 4); [0, 2, 4, 6, 8].forEach(m => { dot(x, 40 + m * 32, 170, 3.4, INK); pill(x, m + ' m', 40 + m * 32, 184, INK, 12); }); walker(x, I, 40 + p * 32, 166, 60, P[n] < P[n - 1] ? -1 : 1, go && P[n] !== P[n - 1], t, n === 2 && go); });
      await f.until(() => k.ready(I)); const step = async m => { n++; u = 0; k.say(m, 'ok'); await f.until(() => u === 1); };
      await f.ask('要讓線往右上斜，怎麼做？', '往前走', [['站著不動', '位置要變大才會往上'], ['往前走']]); await step('位置變大，線往上'); await f.ask('要讓線更陡呢？', '往前跑', [['往前跑'], ['走慢一點', '陡就是同時間走更遠']]); await step('越快，線越陡'); await f.ask('要讓線變水平呢？', '站著不動', [['往回走', '那樣位置會變小'], ['站著不動']]); await step('位置沒變，線是平的'); await f.ask('要讓線往右下斜呢？', '往回走', [['往回走'], ['往前跑', '位置要變小才會往下']]); await step('位置變小，線往下');
      meet = 1; await f.ask('兩條線相交，表示兩人？', '相遇', [['一樣快', '同一時間，同一位置'], ['相遇']]); k.win('越陡越快，水平是靜止');
    }),

    'g9_k12-3': game('速度圖的面積，是什麼？', async (k, f) => {
      const I = k.images(D, ['car-top', 'road']); let t8 = 0, go = 0, hi = -1; const gx = t => 46 + t * 27, gy = v => 128 - v * 13, V = t => t < 4 ? 2 : t < 6 ? 0 : -4, X = t => t < 4 ? 2 * t : t < 6 ? 8 : 8 - 4 * (t - 6);
      stage(k, [I], (x, dt) => { if(go) t8 = Math.min(8, t8 + dt * 1.7); x.save(); x.beginPath(); x.rect(0, 0, W, 64); x.clip(); x.drawImage(I.road, 0, I.road.height * .28, I.road.width, I.road.height * .44, 0, 0, W, 64); x.restore(); [0, 4, 8].forEach(m => { dot(x, 56 + m * 28, 53, 3.4, HOT, '#fff'); pill(x, m + ' m', 56 + m * 28 + 22, 54, INK, 12); }); put(x, I['car-top'], 56 + X(t8) * 28, 25, 25);
        [[0, 4, 2, GREEN, '+8 m'], [6, 8, -4, HOT, '−8 m']].forEach(([a, b, v, c, s], i) => { const e = clamp(t8, a, b); if(e > a){ x.fillStyle = c; x.globalAlpha = hi === i ? .75 : .38; x.fillRect(gx(a), Math.min(gy(0), gy(v)), gx(e) - gx(a), Math.abs(gy(v) - gy(0))); x.globalAlpha = 1; if(hi >= i) txt(x, s, (gx(a) + gx(b)) / 2, (gy(0) + gy(v)) / 2, 14); } });
        axes(x, 46, 128, 240, 46, '', '速度（m/s）', 62); txt(x, '秒', 304, 128, 13); [2, 4, 6, 8].forEach(t => txt(x, t, gx(t) + (t === 8 ? 5 : 0), 139, 12)); txt(x, '+2', 30, gy(2), 12); txt(x, '−4', 30, gy(-4), 12); const L = [[gx(0), gy(2)]]; if(t8 > 0) [[4, 2], [6, 0], [8, -4]].forEach(([e, v], i) => { const s = [0, 4, 6][i]; if(t8 > s){ L.push([gx(s), gy(v)], [gx(Math.min(e, t8)), gy(v)]); } }); line(x, L, VEL, 3.4); });
      await f.press('開車，看速度圖怎麼畫', '▶ 出發'); go = 1; k.say('車子動，面積也跟著長大'); await f.until(() => t8 === 8); hi = 0; await f.ask('0～4 秒，面積 2×4 是？', '前進 8 m', [['前進 8 m'], ['速度 8 m/s', '看車子走了多遠']]); hi = 1; await f.ask('6～8 秒，面積在下方？', '倒退 8 m', [['停著不動', '看車子往哪邊走'], ['倒退 8 m']]); await f.ask('8 秒的位移是多少？', '0 m', [['0 m'], ['16 m', '＋8 和 −8 相加']]); await f.ask('路徑長是多少？', '16 m', [['0 m', '路徑長沒有負的'], ['16 m']]); k.win('v-t 圖的面積就是位移');
    }),

    'g9_k12-4': game('哪一臺車的速度沒有變？', async (k, f) => {
      const I = k.images(D, ['car-top', 'road', 'hills']); let p = 0, st = 0; const C = [272, 78, 46];
      stage(k, [I], (x, dt, t) => { scene(x, I.hills); p = (t * .25) % 1; [['甲', 8, q => q], ['乙', 76, q => q * q]].forEach(([s, y, fn]) => { x.save(); rr(x, 6, y, 196, 60, 8); x.clip(); x.drawImage(I.road, 0, I.road.height * .28, I.road.width * .7, I.road.height * .44, 6, y, 196, 60); x.restore(); for(let i = 0; i <= 5; i++) if(i / 5 <= p) dot(x, 20 + fn(i / 5) * 170, y + 50, 4, '#ffd23f', INK); put(x, I['car-top'], 20 + fn(p) * 170, y + 22, 22); pill(x, s, 22, y + 46, INK, 13); });
        x.strokeStyle = 'rgba(70,70,70,.9)'; x.lineWidth = 26; x.beginPath(); x.arc(...C, 0, 7); x.stroke(); x.strokeStyle = '#f2ead2'; x.lineWidth = 1.6; x.setLineDash([7, 6]); x.beginPath(); x.arc(...C, 0, 7); x.stroke(); x.setLineDash([]); const a = p * 6.283, c = [C[0] + Math.cos(a) * C[2], C[1] + Math.sin(a) * C[2]]; put(x, I['car-top'], ...c, 20, { rot: a + Math.PI / 2 }); if(st) vec(x, c[0], c[1], c[0] - Math.sin(a) * 44, c[1] + Math.cos(a) * 44, VEL, '', 4); pill(x, '丙', ...C, INK, 13);
        pill(x, '黃點：每隔 1 秒的位置', 104, 158, INK, 12); if(st > 1){ card(x, 214, 134, 118, 58); axes(x, 226, 182, 96, 40, '', 'v'); line(x, [[228, 160], [312, 160]], HOT, 3.4); } });
      await f.say('三臺車一直開，看仔細', 2400, ''); await f.ask('乙的點越來越開，它在？', '變快', [['變快'], ['等速', '比比看點和點的距離']]); st = 1; await f.ask('丙一樣快，什麼一直變？', '方向', [['快慢', '它的快慢一樣'], ['方向']]); await f.ask('快慢、方向都不變的是？', '甲', [['甲'], ['丙', '轉彎時方向會變']]); st = 2; await f.ask('甲的 v-t 圖是什麼線？', '水平線', [['斜線', '速度沒有變大'], ['水平線']]); k.win('一直線，快慢都不變');
    }),

    /* ===== 1-3 加速度 ===== */
    'g9_k13-1': game('紙帶上的點，會說話？', async (k, f) => {
      const I = k.images(D, ['ticker', 'car-top', 'road']); const T = []; let st = 0, p = 0; const SP = { a: i => i * 19, b: i => 2.1 * i * (i + 1) * .92 };
      const tape = (x, y, fn, u, s) => { const len = 236 * u; x.save(); x.shadowColor = 'rgba(60,45,30,.35)'; x.shadowBlur = 5; x.shadowOffsetY = 3; x.fillStyle = '#fffdf4'; x.fillRect(96, y - 12, len, 24); x.restore(); for(let i = 0; i < 20; i++){ const q = fn(i); if(q < len - 8) dot(x, 96 + len - 8 - (fn.rev ? q : q), y, 3.2, '#30353c'); } pill(x, s, 290, y - 25, INK, 12); };
      stage(k, [I], (x, dt) => { if(st){ x.save(); x.beginPath(); x.rect(0, 30, W, 130); x.clip(); x.drawImage(I.road, 0, I.road.height * .17, I.road.width, I.road.height * .66, 0, 30, W, 130); x.restore(); p = Math.min(1, p + dt / 3); const X = q => 24 + 262 * (1 - (1 - q) * (1 - q)); for(let i = 0; i <= 8; i++) if(i / 8 < p) dot(x, X(i / 8), 92, 4.4, '#1c1713', 'rgba(255,255,255,.5)'); put(x, I['car-top'], X(p) + 12, 76, 34); return; }
        T.forEach((o, i) => { o.u = Math.min(1, o.u + dt / (i ? 1.3 : 2)); tape(x, 70 + i * 70, o.fn, o.u, o.s); }); put(x, I.ticker, 58, T.length > 1 ? 130 : 60, 46); });
      await f.until(() => k.ready(I)); await f.say('打點計時器固定時間打一點', 2200, ''); await f.press('用一樣的速度拉紙帶', '✋ 等速拉'); T.push({ u: 0, fn: SP.a, s: '等速拉' }); await f.until(() => T[0].u === 1); await f.say('點和點一樣寬', 1500); await f.press('再拉一條，越拉越快', '✋ 加速拉'); T.push({ u: 0, fn: i => 236 - 8 - 4 - (i < 11 ? 2.05 * (10 - i) * (11 - i) : 999), s: '越拉越快' }); await f.until(() => T[1].u === 1);
      await f.ask('點距變寬，表示速度？', '變快', [['變慢', '同樣時間走得更遠'], ['變快']]); await f.ask('相鄰兩點的時間一樣嗎？', '一樣', [['一樣'], ['越來越長', '它固定時間打一點']]); st = 1; k.say('這臺車一直漏油'); await f.until(() => p === 1); await f.ask('油滴越來越密，車子在？', '煞車', [['加速', '點越密，走得越近'], ['煞車']]); k.win('點越開，速度越快');
    }),

    'g9_k13-2': game('斜面上的球，每秒快多少？', async (k, f) => {
      const I = k.images(D, ['plank', 'steel', 'boy-walk']); let n = 0, u = 1, v = 0; const A = [34, 52], E = [318, 142], G = Math.atan2(E[1] - A[1], E[0] - A[0]), L = Math.hypot(E[0] - A[0], E[1] - A[1]), S = t => .2 * t * t / 3.4 * L, P = (d, h) => [A[0] + Math.cos(G) * d + Math.sin(G) * (h || 0), A[1] + Math.sin(G) * d - Math.cos(G) * (h || 0)];
      stage(k, [I], (x, dt) => { u = Math.min(1, u + dt / 1.1); const t = Math.max(0, n - 1 + u), c = P(L / 2 - 4, -8), w = L + 20; x.save(); x.translate(c[0], c[1]); x.rotate(G); x.shadowColor = 'rgba(60,45,30,.35)'; x.shadowBlur = 7; x.shadowOffsetY = 5; x.drawImage(I.plank, -w / 2, -8, w, 16); x.restore();
        for(let i = 0; i <= n; i++) if(i < n || u === 1){ const p = P(S(i), 11); x.globalAlpha = .4; put(x, I.steel, ...p, 20, { shadow: false }); x.globalAlpha = 1; line(x, [P(S(i), 24), P(S(i), 40)], INK, 1.6); if(i){ const q = P((S(i) + S(i - 1)) / 2, 36); pill(x, [.2, .6, '1.0', 1.4][i - 1] + (i < 2 ? '' : ' m'), q[0] + 2, q[1] - 10, v ? HOT : GOLD, 12); } } put(x, I.steel, ...P(S(t), 11), 20, { rot: t * 6 }); pill(x, '第 ' + n + ' 秒', 52, 178, INK, 14); if(v) pill(x, '每秒都多走 0.4 m', 186, 178, HOT, 14); });
      await f.until(() => k.ready(I)); for(let i = 1; i < 5; i++){ await f.press(i === 1 ? '放開鋼珠' : '再過 1 秒', i === 1 ? '▶ 放手' : '⏩ 下一秒'); n = i; u = 0; await f.until(() => u === 1); await f.say('這一秒走 ' + ['0.2', '0.6', '1.0', '1.4'][i - 1] + ' m', 1100); }
      await f.ask('每一秒都比前一秒多？', '0.4 m', [['0.2 m', '0.6 減 0.2 是多少？'], ['0.4 m']]); v = 1; await f.ask('所以速度每秒增加？', '0.4 m/s', [['0.4 m/s'], ['1.4 m/s', '看每秒多出來的']]); await f.ask('增加得一樣多，叫？', '等加速度運動', [['等速度運動', '速度明明在變快'], ['等加速度運動']]); k.win('加速度＝速度變化÷時間');
    }),

    'g9_k13-3': game('加速度是負的，會變慢嗎？', async (k, f) => {
      const I = k.images(D, ['train', 'fair']); let v = -3, a = 0, g = 0;
      stage(k, [I], (x, dt) => { v += a * dt; g += v * dt * 26; scene(x, I.fair); const q = ((-g % 340) + 340) % 340; x.fillStyle = '#8d8478'; x.fillRect(0, 150, W, 5); for(let i = -1; i < 18; i++){ x.fillStyle = '#6d4c33'; x.fillRect(((i * 22 - g % 22)), 155, 13, 7); } [q, q - 340].forEach(p => { x.fillStyle = '#4c5560'; x.fillRect(p + 60, 96, 4, 54); dot(x, p + 62, 92, 7, '#3fae5f', '#fff'); });
        put(x, I.train, 170, 118, 66, { flip: v < 0 }); vec(x, 170, 72, 170 + v * 22, 72, VEL, '速度 v', 6); if(a) vec(x, 170, 24, 170 + Math.sign(a) * 58, 24, ACC, '', 6); if(a) pill(x, '加速度 a', 170 - Math.sign(a) * 42, 24, ACC, 12); pill(x, '← 西（負）', 50, 182, INK, 12); pill(x, '東（正）→', 290, 182, INK, 12); pill(x, Math.abs(v * 10).toFixed(0) + ' m/s', 170, 182, INK, 14); });
      await f.until(() => k.ready(I)); const run = async (d, lim, m, c) => { a = d; k.say(m, c); await f.until(() => d < 0 ? v <= lim : v >= lim); a = 0; v = lim; };
      await f.say('火車向西開，速度是負的', 2000, ''); await f.ask('加速度往哪邊，會更快？', '向西', [['向東', '那是往後拉'], ['向西']]); await run(-1, -6, '同方向，越來越快', 'ok'); await f.ask('這時 a 是正還是負？', '負', [['負'], ['正', '向西是負的']]); await f.say('a 是負的，卻變快了！', 2000); await f.ask('要進站，a 該往哪邊？', '向東', [['向東'], ['向西', '那樣會更快']]); await run(1.6, -.01, '反方向，越來越慢', 'ok'); v = 0; await f.wait(500); v = 5; await f.ask('改向東開，a 向西，會？', '變慢', [['變快', 'v 和 a 方向相反'], ['變慢']]); await run(-1.4, 1, '異號，變慢', 'ok'); k.win('同號變快，異號變慢');
    }),

    'g9_k13-4': game('飛機起飛前，要跑多長？', async (k, f) => {
      const I = k.images(D, ['plane', 'fair']); let T = 0, s = 0, hi = 0; const gx = t => 46 + t * 7.4, gy = v => 132 - v * 1.45;
      stage(k, [I], (x, dt) => { s += (T - s) * Math.min(1, dt * 6); const v = 10 + 3 * s, S = 10 * s + 1.5 * s * s; scene(x, I.fair); x.fillStyle = '#71767d'; x.fillRect(0, 168, W, 28); for(let i = 0; i < 9; i++){ x.fillStyle = '#fff'; x.fillRect(i * 40 + 8, 181, 20, 3); } put(x, I.plane, 52 + S / 800 * 226, 158, 42); card(x, 8, 6, 214, 142); axes(x, 46, 132, 166, 116, '時間', '速度');
        x.globalAlpha = hi === 2 ? .25 : .75; x.fillStyle = '#7ab4ea'; x.fillRect(46, gy(10), gx(s) - 46, 132 - gy(10)); x.globalAlpha = hi === 1 ? .25 : .75; x.fillStyle = '#f5a25a'; x.beginPath(); x.moveTo(46, gy(10)); x.lineTo(gx(s), gy(v)); x.lineTo(gx(s), gy(10)); x.fill(); x.globalAlpha = 1; line(x, [[46, gy(10)], [gx(s), gy(v)]], HOT, 3); txt(x, '10', 32, gy(10), 12); if(s > 5) txt(x, '200', (46 + gx(s)) / 2, 125, 12); if(s > 12) txt(x, Math.round(1.5 * s * s), gx(s) - 32, gy(10) - 12, 12);
        pill(x, s.toFixed(0) + ' 秒', 280, 22, INK, 14); pill(x, v.toFixed(0) + ' m/s', 280, 52, VEL, 14); pill(x, '跑了 ' + S.toFixed(0) + ' m', 280, 82, GOLD, 13); pill(x, '每秒快 3 m/s', 284, 110, INK, 12); });
      await f.until(() => k.ready(I)); k.say('往右拉，讓飛機加速'); k.slider(['0 秒', '20 秒'], 0, n => { T = n / 5; }); await f.until(() => s > 19.6); T = s = 20; await f.ask('末速＝10＋3×20，是？', '70 m/s', [['60 m/s', '別忘了一開始的 10'], ['70 m/s']]); await f.say('v＝v₀＋at', 1900); hi = 1; await f.ask('藍色長方形是哪一段？', '原本速度走的', [['原本速度走的'], ['加速多走的', '它的高是一開始的 10']]); hi = 2; await f.ask('橘色三角形是哪一段？', '加速多走的', [['原本速度走的', '它是多出來的部分'], ['加速多走的']]); hi = 0; await f.say('200＋600＝800 m', 1900); k.win('S＝v₀t＋½at²');
    }),

    /* ===== 1-4 自由落體運動 ===== */
    'g9_k14-1': game('保齡球和羽毛，誰先落地？', async (k, f) => {
      const I = k.images(D, ['tube', 'bowling', 'feather']); let air = 1, a = 1, go = 0, b = 0, c = 0, vb = 0, vf = 0; const cx = 130, h = 186, Y = u => 98 + (mixN(TUBE.top, TUBE.low, u) - .5) * h;
      const reset = () => { go = b = c = vb = vf = 0; };
      stage(k, [I], (x, dt, t) => { a += ((air ? 1 : 0) - a) * Math.min(1, dt * 2); if(go){ vb += dt * .9; b = Math.min(1, b + vb * dt); if(air){ vf = Math.min(.2, vf + dt * .9); } else vf += dt * .9; c = Math.min(1, c + vf * dt); } const sw = air && go && c < 1 ? Math.sin(t * 4) * 8 : 0; if(a > .05) for(let i = 0; i < 26; i++) dot(x, 98 + (i * 37 % 64), 26 + (i * 53 + t * 6) % 144, 2, 'rgba(70,140,210,' + (.55 * a).toFixed(2) + ')'); put(x, I.feather, cx + 17 + sw, Y(c) - 13, 32, { rot: sw * .03 }); put(x, I.bowling, cx - 17, Y(b) - 14, 28, { shadow: false }); put(x, I.tube, cx, 98, h, { shadow: false }); pill(x, a > .5 ? '有空氣' : '真空', 262, 40, a > .5 ? VEL : HOT, 15); if(b === 1) pill(x, '保齡球到了', 262, 96, GREEN, 13); if(c === 1) pill(x, '羽毛到了', 262, 126, GREEN, 13); });
      await f.until(() => k.ready(I)); await f.ask('管子裡有空氣，誰先到？', '保齡球', [['保齡球'], ['羽毛', '想想平常看到的']]); await f.press('放手看看', '▶ 放手'); go = 1; k.say('羽毛飄呀飄'); await f.until(() => c === 1); await f.ask('羽毛為什麼比較慢？', '空氣擋住它', [['它比較輕', '等一下拿掉空氣看看'], ['空氣擋住它']]); await f.press('把空氣抽掉', '🌀 抽氣'); reset(); air = 0; await f.say('管子裡變成真空', 1800, ''); await choose(k, '這次誰先到？', [['保齡球', 1], ['一起到', 1]]); go = 1; k.say('注意看！'); await f.until(() => b === 1 && c === 1); await f.say('真空裡，同時落地！', 2200);
      await f.ask('現在只受到哪一種力？', '重力', [['空氣阻力', '空氣已經抽掉了'], ['重力']]); await f.ask('每秒都變快多少？', '9.8 m/s', [['9.8 m/s'], ['看誰比較重', '剛剛它們一起到']]); k.win('只受重力，一起落下');
    }),

    'g9_k14-2': game('往下掉，每秒一樣遠嗎？', async (k, f) => {
      const I = k.images(D, ['tower', 'bowling', 'fair']); let n = 0, u = 1; const y0 = 16, Y = t => y0 + t * t * 4.9 * 3.62;
      stage(k, [I], (x, dt) => { scene(x, I.fair); u = Math.min(1, u + dt / 1); put(x, I.tower, 66, 96, 178); const t = Math.max(0, n - 1 + u); line(x, [[128, y0], [128, Y(3)]], 'rgba(255,255,255,.8)', 2); for(let i = 0; i <= n; i++) if(i < n || u === 1){ x.globalAlpha = .45; put(x, I.bowling, 128, Y(i), 18, { shadow: false }); x.globalAlpha = 1; if(i){ const a = Y(i - 1) + 4, b = Y(i) - 4, c = [GREEN, GOLD, HOT][i - 1]; line(x, [[146, a], [146, b]], c, 4); pill(x, ['4.9 m', '14.7 m', '24.5 m'][i - 1], 184, (a + b) / 2, c, 13); pill(x, '第 ' + i + ' 秒末 ' + [9.8, 19.6, 29.4][i - 1] + ' m/s', 272, Y(i) + (i === 1 ? 6 : i === 3 ? -2 : 4), VEL, 12); } } put(x, I.bowling, 128, Y(t), 18); });
      await f.until(() => k.ready(I)); for(let i = 1; i < 4; i++){ await f.press(i === 1 ? '從高樓放開球' : '再過 1 秒', i === 1 ? '▶ 放手' : '⏩ 下一秒'); n = i; u = 0; await f.until(() => u === 1); await f.say('這一秒掉 ' + [4.9, 14.7, 24.5][i - 1] + ' m', 1400); }
      await f.ask('4.9：14.7：24.5 是？', '1：3：5', [['1：2：3', '4.9 乘 3 是多少？'], ['1：3：5']]); await f.ask('第 4 秒會掉幾份？', '7 份', [['7 份'], ['6 份', '1、3、5，接下來是？']]); await f.ask('速度每秒增加多少？', '9.8 m/s', [['4.9 m/s', '看藍色的數字'], ['9.8 m/s']]); k.win('每秒落下 1：3：5');
    }),

    'g9_k14-3': game('球到最高點，力氣用完了？', async (k, f) => {
      const I = k.images(D, ['boy-throw', 'basket', 'fair']); let t4 = 0, lim = 0; const gx = t => 196 + t * 30, gy = v => 96 - v * 3.3, V = t => 19.6 - 9.8 * t, y = t => 116 - (19.6 * t - 4.9 * t * t) * 5;
      stage(k, [I], (x, dt) => { t4 = Math.min(lim, t4 + dt * .95); scene(x, I.fair); put(x, I['boy-throw'], 66, 146, 84); const v = V(t4), b = y(t4); put(x, I.basket, 66, b, 22, { rot: t4 }); if(Math.abs(v) > .6) vec(x, 94, b, 94, b - v * 2, VEL, 'v', 5); else if(lim) pill(x, 'v＝0', 110, b, VEL, 13); if(lim) vec(x, 36, b - 4, 36, b + 30, ACC, '', 5); if(lim) txt(x, 'a', 20, b + 12, 15, ACC);
        card(x, 168, 6, 166, 178); axes(x, 196, 96, 128, 78, '時間', '速度', 78); line(x, [[gx(0), gy(19.6)], [gx(t4), gy(v)]], HOT, 3.6); dot(x, gx(t4), gy(v), 5, HOT, '#fff'); if(t4 >= 2) pill(x, '最高點', gx(2) + 20, gy(0) - 18, INK, 12); });
      await f.press('把球往上拋', '⬆ 拋球'); lim = 2; k.say('藍色 v 越來越短'); await f.until(() => t4 === 2); await f.ask('到最高點，速度是多少？', '0', [['9.8 m/s', '藍色箭頭不見了'], ['0']]); await f.ask('這時加速度是多少？', '向下 9.8 m/s²', [['向下 9.8 m/s²'], ['也是 0', '那球就會停在空中']]); await f.press('看紅色箭頭有沒有變', '⬇ 繼續'); lim = 4; k.say('往下越來越快'); await f.until(() => t4 === 4); await f.ask('整條 v-t 圖是什麼線？', '一條斜直線', [['先下再上的折線', '看看右邊的圖'], ['一條斜直線']]); k.win('全程加速度都向下');
    }),

    'g9_k14-4': game('坐自由落體，身體幾個 G？', async (k, f) => {
      const I = k.images(D, ['droptower', 'seats', 'coaster', 'fair']); let y = 0, v = 0, go = 0, st = 0, G = 1, s = 1;
      stage(k, [I], (x, dt, t) => { scene(x, I.fair); if(st){ s += (G - s) * Math.min(1, dt * 5); const q = Math.sin(t * 30) * Math.max(0, s - 1) * .7; put(x, I.coaster, 110 + q, 124, 72); card(x, 218, 12, 112, 170); for(let i = 0; i < 5; i++){ x.fillStyle = i < Math.round(s) ? ['#4cb573', '#a8c04a', '#f0b63a', '#ec8a32', '#d8392f'][i] : '#e6dfd0'; rr(x, 232, 138 - i * 28, 40, 23, 5); x.fill(); txt(x, (i + 1) + ' G', 300, 150 - i * 28, 13); } txt(x, (s * 9.8).toFixed(1) + ' m/s²', 274, 173, 13, HOT); return; }
        if(go){ if(y < .62) v += dt * 1.1; else v = Math.max(.1, v - dt * 1.9); y = Math.min(1, y + v * dt); } put(x, I.droptower, 110, 92, 176); put(x, I.seats, 110, mixN(40, 142, y), 46); if(go && y < .62) pill(x, '自由落下', 250, 70, HOT, 15); else if(go) pill(x, '磁力煞車', 250, 130, VEL, 15); });
      await f.until(() => k.ready(I)); await f.press('坐好了嗎？', '▶ 放下來'); go = 1; k.say('啊啊啊！'); await f.until(() => y >= 1); await f.ask('落下時的加速度約為？', '9.8 m/s²', [['0', '速度越來越快喔'], ['9.8 m/s²']]); await f.say('這就是 1 個 G', 1700); st = 1; await f.ask('19.6 m/s² 是幾個 G？', '2 G', [['2 G'], ['19.6 G', '除以 9.8 看看']]); k.say('拉到 5 G 看看'); k.slider(['1 G', '5 G'], 0, n => { G = 1 + n / 25; }); await f.until(() => s > 4.85); G = 5; await f.say('5 G：身體被壓得很緊', 2100, 'no');
      await f.ask('繞一圈回起點，位移是？', '0', [['軌道全長', '那是路徑長'], ['0']]); await f.ask('誰用斜面研究落體？', '伽利略', [['伽利略'], ['亞里斯多德', '他以為重的落得快']]); k.win('G 力＝加速度÷9.8');
    }),
  };
});
