/* 九上第二、三章的課本關鍵字小互動。畫法從 KW_PLAY.kit 來，要排在 kw-play-g9-1.js 後面載入。
   圖片在 kw-art/g9-2、g9-3，只有物品；力、力矩、功、能量、運動都在這裡計算。 */
KW_PLAY.add(({ W, H, INK, clamp, rnd, dot, rr, txt, arrow }) => {
  const { HOT, COLD, ease, mixN, put, pill, glow, game, scene, board, drop, at, stage, choose, vec, card, line, onPath, smooth } = KW_PLAY.kit;
  const A1 = 'g9-1', D = 'g9-2', E = 'g9-3', GREEN = '#2f9e5f', GOLD = '#d98a1a', VEL = '#2f6fd0', FORCE = '#d8483b';

  /* 圖上固定的位置（佔整張圖的比例），換圖時只改這裡 */
  const FLAME = .97;                                           // 火箭噴嘴的高度
  const STRING = { rest: .03, full: .01 };                      // 弓弦的位置（沒拉、拉滿，佔寬度）
  const SAND = .38;                                            // 沙盒裡沙面的高度
  const JOULE = { l: [.07, .8], r: [.93, .8], t: [.5, .74] };   // 焦耳實驗：左右重錘、水的中間

  const strip = (x, im, y, h, a, w) => { x.save(); x.shadowColor = 'rgba(60,45,30,.3)'; x.shadowBlur = 6; x.shadowOffsetY = 3; x.drawImage(im, a == null ? 10 : a, y, w || 320, h); x.restore(); };
  // 星球的圖有背景，只畫圓形的部分
  const planet = (x, im, cx, cy, r) => { x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.drawImage(im, cx - r, cy - r, r * 2, r * 2); const g = x.createRadialGradient(cx - r * .3, cy - r * .5, r * .3, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.4)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore(); };
  const sky = x => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d1430'); g.addColorStop(1, '#25345f'); x.fillStyle = g; x.fillRect(0, 0, W, H); for(let i = 0; i < 46; i++) dot(x, (i * 73.7) % W, (i * 41.3) % H, .5 + i % 3 * .4, 'rgba(255,255,255,' + (.35 + i % 5 * .12) + ')'); };
  const hills2 = h => smooth([[-10, 40], [34, 40], [76, 96], [120, 150], [170, 166], [214, 130], [246, h], [278, 130], [318, 160], [350, 162]], 14);

  return {
    /* ===== 2-1 牛頓第一運動定律 ===== */
    'g9_k21-1': game('沒有人推，球會自己停嗎？', async (k, f) => {
      const I = k.images(D, ['towel', 'wood', 'ice']), J = k.images(A1, ['steel']); const S = [['towel', '毛巾', 84], ['wood', '木板', 176], ['ice', '冰塊', 268]]; let n = -1, u = 1, ideal = 0, g = 0; const best = [0, 0, 0];
      stage(k, [I, J], (x, dt, t) => { if(ideal){ g += dt * 130; for(let i = -1; i < 3; i++) x.drawImage(I.ice, I.ice.width * .1, 0, I.ice.width * .8, I.ice.height, i * 260 - g % 260, 114, 261, 40); put(x, J.steel, 150, 103, 30, { rot: g / 15 }); vec(x, 172, 70, 232, 70, VEL, '速度不變'); txt(x, '完全沒有摩擦', 170, 176, 15, VEL); return; }
        u = Math.min(1, u + dt / 2); const s = S[Math.max(0, n)]; strip(x, I[s[0]], s[0] === 'wood' ? 118 : 114, 40); const q = n < 0 ? 0 : 1 - (1 - u) * (1 - u), a = 30 + q * s[2]; put(x, J.steel, a, 103, 30, { rot: q * s[2] / 15 }); if(n >= 0 && u < 1) vec(x, a + 18, 72, a + 18 + 46 * (1 - u), 72, VEL, ''); if(n >= 0 && u < 1) vec(x, a, 128, a - [34, 20, 10][n], 128, FORCE, '', 4); best.forEach((b, i) => { if(b){ const y = 166 + i * 11; line(x, [[30, y], [30 + b, y]], [GOLD, GREEN, VEL][i], 5); txt(x, S[i][1], 30 + b + 20, y, 12); } }); if(n >= 0) pill(x, s[1], 40, 24, INK, 14); });
      await f.until(() => k.ready(I)); for(let i = 0; i < 3; i++){ await f.press(['輕輕推一下鋼珠', '換滑一點的木板', '再換更滑的冰塊'][i], '👉 在' + S[i][1] + '上推'); n = i; u = 0; await f.until(() => u === 1); best[i] = S[i][2]; await f.say(['一下就停了', '滾得比較遠', '滾得更遠了'][i], 1400); }
      await f.ask('是什麼讓球停下來？', '摩擦力', [['球沒有力了', '越滑的地面滾得越遠'], ['摩擦力']]); await f.ask('完全沒有摩擦，球會？', '一直滾下去', [['還是會停', '誰來讓它停？'], ['一直滾下去']]); ideal = 1; await f.say('保持原來的運動：慣性', 2600); await f.ask('慣性是一種力嗎？', '不是', [['不是'], ['是', '它是物體本來的性質']]); k.win('合力為零，就維持原狀');
    }),

    'g9_k21-2': game('一樣用力推，誰先跑遠？', async (k, f) => {
      const I = k.images(D, ['cart-empty', 'cart-full', 'push']); let T = 0, go = 0;
      stage(k, [I], (x, dt) => { if(go) T = Math.min(1.5, T + dt); [['cart-empty', 1, 52, '空車'], ['cart-full', .25, 140, '滿車']].forEach(([s, a, y, n]) => { x.fillStyle = 'rgba(120,100,80,.28)'; x.fillRect(0, y + 36, W, 6); const d = 66 * a * T * T; put(x, I[s], 96 + d, y, 74); if(!go || T < .35) put(x, I.push, 44 + d, y - 24, 44); if(go) vec(x, 138 + d, y - 24, 138 + d + 34, y - 24, FORCE, '', 4); pill(x, n, 312, y + 20, INK, 13); }); });
      await f.press('兩隻手的力一樣大', '👉 一起推'); go = 1; k.say('看誰動得快'); await f.until(() => T >= 1.5); await f.ask('誰比較難推動？', '滿車', [['空車', '誰還留在後面？'], ['滿車']]); await f.ask('動起來後，誰比較難停？', '滿車', [['滿車'], ['空車', '難推的也難停']]); await f.ask('大卡車為什麼要離遠點？', '不容易停', [['不容易停'], ['它比較長', '想想它的質量']]); await f.ask('慣性的大小，只看？', '質量', [['速度', '和快慢沒有關係'], ['質量']]); k.win('質量越大，慣性越大');
    }),

    /* ===== 2-2 牛頓第二運動定律 ===== */
    'g9_k22-1': game('推力變兩倍，會怎樣？', async (k, f) => {
      const I = k.images(D, ['trolley', 'weight', 'push']); const L = [[10, 5, 1], [20, 5, 1], [10, 10, 2]]; let n = 0; const T = [0, 0, 0];
      stage(k, [I], (x, dt) => { for(let i = 0; i < n; i++){ const [F, m, w] = L[i], a = F / m, y = 42 + i * 62; T[i] = Math.min(1, T[i] + dt / 1.5); const d = a * 30 * T[i] * T[i]; x.fillStyle = 'rgba(120,100,80,.28)'; x.fillRect(0, y + 17, W, 4); for(let j = 0; j < w; j++) put(x, I.weight, 92 + d + (j - (w - 1) / 2) * 22, y - 16, 24); put(x, I.trolley, 92 + d, y + 4, 27); put(x, I.push, 36 + d, y + 3, 36); pill(x, F + ' N', 30, y - 26, FORCE, 12); pill(x, m + ' kg', 92, y - 36 + (i ? 0 : 6), INK, 12); if(T[i] === 1) pill(x, 'a＝' + a + ' m/s²', 292, y - 22, VEL, 13); } });
      await f.until(() => k.ready(I)); const go = async (m, b) => { await f.press(m, b); n++; k.say('看車子加速得多快'); await f.until(() => T[n - 1] === 1); await f.wait(700); };
      await go('小車質量 5 kg', '👉 用 10 N 推'); await go('力變成兩倍', '👉 用 20 N 推'); await f.ask('力變兩倍，加速度？', '變兩倍', [['不變', '比比看前兩臺車'], ['變兩倍']]); await go('改成質量兩倍', '👉 用 10 N 推'); await f.ask('質量變兩倍，加速度？', '變一半', [['變一半'], ['變兩倍', '2 變成 1 了']]); await f.ask('3 kg 要 a＝4，用多少力？', '12 N', [['7 N', '質量乘以加速度'], ['12 N']]); k.win('F＝ma');
    }),

    'g9_k22-2': game('球往右滾，力也往右嗎？', async (k, f) => {
      const I = k.images(A1, ['bowling']), J = k.images(D, ['push', 'wood']); let st = 0, v = 0, p = 62, g = 0;
      stage(k, [I, J], (x, dt) => { const a = st === 1 ? 70 : st === 3 ? -26 : 0; v = Math.max(0, v + a * dt); p += v * dt; if(p > 170){ g += p - 170; p = 170; } for(let i = -1; i < 3; i++) strip(x, J.wood, 142, 26, i * 200 - g % 200, 202); put(x, I.bowling, p, 116, 52, { rot: (p + g) / 26 }); if(st < 2) put(x, J.push, p - 46, 112, 56); if(v > 2) vec(x, p, 52, p + 14 + v * .8, 52, VEL, '速度 v', 6); if(st === 1) vec(x, p + 30, 116, p + 82, 116, FORCE, '', 6); if(st === 3 && v > 0) vec(x, p - 10, 148, p - 62, 148, FORCE, '', 6); if(st === 3) pill(x, '合力（摩擦力）', 88, 180, FORCE, 13); if(st === 1) pill(x, '合力', p + 102, 92, FORCE, 13); });
      await f.press('用手推保齡球', '👉 推'); st = 1; k.say('力往右，越來越快', 'ok'); await f.until(() => v > 92); st = 2; await f.ask('放手後，合力往哪邊？', '往左', [['往右', '手已經放開了'], ['往左']]); st = 3; k.say('摩擦力往左，越來越慢', 'ok'); await f.until(() => v === 0); await f.ask('合力往左，加速度往？', '左', [['左'], ['右', '加速度跟著合力走']]); await f.ask('往右滾又減速，合力？', '往左', [['往右', '那樣會更快'], ['往左']]); await f.ask('合力是 0，速度會？', '不變', [['不變'], ['馬上變 0', '想想滑冰的球']]); k.win('加速度和合力同方向');
    }),

    /* ===== 2-3 牛頓第三運動定律 ===== */
    'g9_k23-1': game('花瓶受兩個力，會抵消嗎？', async (k, f) => {
      const I = k.images(D, ['vase', 'table']), J = k.images('g9-7', ['earth']); let n = 0, fall = 0, y = 0, v = 0;
      stage(k, [I, J], (x, dt) => { if(fall){ v += dt * 160; y = Math.min(66, y + v * dt); } planet(x, J.earth, 120, 424, 264); if(!fall) put(x, I.table, 120, 131, 70); put(x, I.vase, 120, 70 + y, 66); if(n > 0) vec(x, 120, 66 + y, 120, 116 + y, FORCE, '', 6); if(n > 1 && !fall) vec(x, 120, 62, 120, 12, VEL, '', 6); if(n > 0) pill(x, '地球吸花瓶', 262, 84, FORCE, 14); if(n > 1 && !fall) pill(x, '桌子撐花瓶', 262, 44, VEL, 14); if(n > 2){ vec(x, 70, 188, 70, 150, GOLD, '', 6); pill(x, '花瓶吸地球', 262, 170, GOLD, 14); } });
      await f.until(() => k.ready(I)); await f.press('地球用重力吸住花瓶', '⬇ 畫出來'); n = 1; await f.ask('花瓶沒掉，是誰撐住？', '桌子', [['桌子'], ['地球', '地球在往下拉']]); n = 2; await f.ask('紅和藍，作用在哪裡？', '都在花瓶上', [['不同物體', '被吸和被撐的是誰？'], ['都在花瓶上']]); await f.say('同一物體，可以抵消', 2000); await f.ask('地球吸花瓶，花瓶也會？', '吸地球', [['吸地球'], ['推地球', '力是互相的，方向相反']]); n = 3; await f.ask('紅和黃，能抵消嗎？', '不能', [['能', '一個在花瓶，一個在地球'], ['不能']]); await f.say('這對是作用力與反作用力', 2200); await f.press('把桌子拿走', '✋ 拿走'); fall = 1; await f.ask('重力還在嗎？', '還在', [['還在'], ['不見了', '不然花瓶怎麼會掉']]); k.win('同一個物體，才能抵消');
    }),

    'g9_k23-2': game('太空沒有空氣，怎麼前進？', async (k, f) => {
      const I = k.images(D, ['rocket', 'squid', 'boat', 'spring']); let st = 0, go = 0, y = 0, p = 0, s = 0, F = 0; const P = [];
      stage(k, [I], (x, dt, t) => {
        if(st === 2){ s += (F - s) * Math.min(1, dt * 5); const w = 140 + s * 2.6, o = s * 1.3; [1, -1].forEach(d => { x.save(); x.translate(170, 92); x.scale(d, 1); x.drawImage(I.spring, 5 - w, -12, w, 24); x.restore(); }); pill(x, '甲 ' + s.toFixed(0) + ' N', 92 - o, 52, FORCE, 15); pill(x, '乙 ' + s.toFixed(0) + ' N', 248 + o, 52, VEL, 15); return; }
        if(st === 0) sky(x); else { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8fd3ea'); g.addColorStop(1, '#1f6f9c'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
        const h = 104, c = st ? [110 + p, 98] : [110, 96 - y]; if(go){ if(st) p = Math.min(150, p + dt * 70); else y = Math.min(40, y + dt * 22); for(let i = 0; i < 2; i++) P.push(st ? { x: c[0] - 62, y: c[1] + rnd(-5, 5), vx: -rnd(90, 150), vy: rnd(-10, 10), a: 1 } : { x: c[0] + rnd(-5, 5), y: c[1] + (FLAME - .5) * h, vx: rnd(-16, 16), vy: rnd(90, 150), a: 1 }); }
        P.forEach(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.a -= dt * 1.5; }); while(P.length && P[0].a <= 0) P.shift(); P.forEach(q => { if(q.a <= 0) return; if(st) dot(x, q.x, q.y, 3, 'rgba(255,255,255,' + q.a + ')'); else glow(x, q.x, q.y, 11, '255,' + Math.round(120 + q.a * 110) + ',60', q.a * .8); }); if(st) put(x, I.squid, c[0], c[1], 54); else put(x, I.rocket, c[0], c[1], h);
        if(go && !st){ vec(x, 176, 110, 176, 52, VEL, '', 6); vec(x, 212, 110, 212, 168, FORCE, '', 6); pill(x, '氣體推火箭', 276, 62, VEL, 13); pill(x, '火箭推氣體', 276, 152, FORCE, 13); } });
      await f.until(() => k.ready(I)); await f.press('火箭在外太空', '🔥 往後噴氣'); go = 1; await f.say('火箭往前走了', 2200); await f.ask('火箭是推什麼前進的？', '噴出去的氣體', [['後面的空氣', '外太空沒有空氣'], ['噴出去的氣體']]); st = 1; go = 0; P.length = 0; await f.ask('烏賊往後噴水，身體會？', '往前', [['往前'], ['往後', '和噴水的方向相反']]); go = 1; await f.say('水也推著烏賊往前', 2400);
      st = 2; F = 2; k.say('兩支彈簧秤互拉，用力拉'); k.slider(['輕輕拉', '用力拉'], 20, n => { F = n / 10; }); await f.until(() => s > 9); F = 8; await f.ask('甲是 8 N，乙是多少？', '8 N', [['4 N', '看看兩邊的數字'], ['8 N']]); k.win('力是互相的，一樣大');
    }),

    /* ===== 2-4 圓周運動與萬有引力 ===== */
    'g9_k24-1': game('繩子斷掉，球往哪裡飛？', async (k, f) => {
      const I = k.images(A1, ['steel']), J = k.images(E, ['drum']); let a = 0, st = 0, cut = 0, hit = [0, 0], far = 0, sp = 0; const c = [150, 98], R = 62, P = [];
      stage(k, [I, J], (x, dt, t) => { if(st){ sp += dt * 7; put(x, J.drum, 120, 98, 150, { rot: sp }); if(Math.random() < .7){ const q = rnd(0, 6.28); P.push({ x: 120 + Math.cos(q) * 76, y: 98 + Math.sin(q) * 76, vx: -Math.sin(q) * 120, vy: Math.cos(q) * 120, a: 1 }); } P.forEach(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.a -= dt * 1.1; }); while(P.length && P[0].a <= 0) P.shift(); P.forEach(q => { x.globalAlpha = Math.max(0, q.a); drop(x, q.x, q.y, 3); x.globalAlpha = 1; }); pill(x, '洗衣機脫水', 282, 30, INK, 13); return; }
        x.strokeStyle = 'rgba(59,42,30,.25)'; x.lineWidth = 2; x.setLineDash([5, 5]); x.beginPath(); x.arc(...c, R, 0, 7); x.stroke(); x.setLineDash([]); dot(x, ...c, 6, INK); if(cut < 2){ a += dt * 2.2; if(cut === 1 && Math.cos(a) > .995){ cut = 2; a = 0; } } let p = [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R]; if(cut === 2){ far += dt * 62; p = [c[0] + R, c[1] + far]; line(x, [[c[0] + R, 8], [c[0] + R, 188]], 'rgba(47,111,208,.35)', 2); } else { line(x, [c, p], '#7a5a3a', 2.4); vec(x, p[0], p[1], mixN(p[0], c[0], .55), mixN(p[1], c[1], .55), FORCE, '', 5); vec(x, p[0], p[1], p[0] - Math.sin(a) * 42, p[1] + Math.cos(a) * 42, VEL, '', 5); } put(x, I.steel, p[0], p[1], 24); pill(x, '紅：拉力', 284, 40, FORCE, 13); pill(x, '藍：速度', 284, 70, VEL, 13); });
      await f.say('繩子拉著球，一直轉圈', 2300, ''); await f.ask('拉力指向哪裡？', '圓心', [['圓心'], ['外面', '看看紅色箭頭']]); await f.ask('兩個箭頭的夾角是？', '90 度', [['0 度', '一個向內，一個往前'], ['90 度']]); await choose(k, '猜猜看，剪斷繩子會？', [['往外飛', 1], ['沿切線飛', 1]]); cut = 1; k.say('喀嚓！'); await f.until(() => far > 104); await f.say('沿著切線直直飛出去', 2100); st = 1; await f.ask('水滴從小孔怎麼飛？', '沿切線飛', [['往圓心飛', '水滴沒有人拉著了'], ['沿切線飛']]); await f.ask('汽車轉彎，誰當向心力？', '輪胎的摩擦力', [['輪胎的摩擦力'], ['引擎的聲音', '是地面抓住輪胎']]); k.win('向心力永遠指向圓心');
    }),

    'g9_k24-2': game('到了月球，你會變輕嗎？', async (k, f) => {
      const I = k.images(D, ['astro', 'scale']), J = k.images('g9-7', ['earth', 'moon']); let m = 0, u = 0, w = 60;
      stage(k, [I, J], (x, dt) => { sky(x); u += (m - u) * Math.min(1, dt * 2.4); w += ((m ? 10 : 60) - w) * Math.min(1, dt * 2.4); planet(x, J.earth, 116 - u * 340, 280, 111); planet(x, J.moon, 456 - u * 340, 280, 111); put(x, I.scale, 116, 152, 44); put(x, I.astro, 116, 88, 130); vec(x, 180, 82, 180, 82 + w * 1.1 + 6, FORCE, '', 6); card(x, 212, 24, 118, 104); txt(x, '重量', 271, 42, 13); txt(x, Math.round(w) + ' kgw', 271, 63, 19, FORCE); txt(x, '質量', 271, 90, 13); txt(x, '60 kg', 271, 111, 19, VEL); pill(x, m ? '月球' : '地球', 40, 24, INK, 14); });
      await f.until(() => k.ready(I)); await f.press('在地球站上體重計', '🚀 飛到月球'); m = 1; k.say('看哪個數字變了'); await f.until(() => w < 10.6); await f.ask('哪一個變了？', '重量', [['質量', '看藍色的數字'], ['重量']]); await f.ask('為什麼質量不變？', '身體沒有變少', [['身體沒有變少'], ['太空衣很重', '想想你有沒有少一塊']]); m = 0; await f.ask('爬到玉山頂，重量會？', '輕一點點', [['重一點點', '離地心更遠了'], ['輕一點點']]); await f.ask('地球吸你，你吸地球？', '一樣大', [['地球比較大', '力是互相的'], ['一樣大']]); k.win('重量會變，質量不變');
    }),

    /* ===== 2-5 槓桿與靜力平衡 ===== */
    'g9_k25-1': game('魚越重，秤錘要往哪移？', async (k, f) => {
      const I = k.images(E, ['fish', 'hammer']), J = k.images(A1, ['plank']); let big = 0, arm = 40, s = 40, th = 0, lock = 0; const P = [104, 56], FA = 44, need = () => big ? 176 : 88;
      stage(k, [I, J], (x, dt) => { s += (arm - s) * Math.min(1, dt * 8); const tg = lock ? 0 : clamp((s - need()) * .0035, -.2, .2); th += (tg - th) * Math.min(1, dt * 6); const pt = d => [P[0] + Math.cos(th) * d, P[1] + Math.sin(th) * d]; line(x, [[P[0], 0], P], '#7a5a3a', 3); const c = pt(76); x.save(); x.translate(...c); x.rotate(th); x.shadowColor = 'rgba(60,45,30,.35)'; x.shadowBlur = 5; x.shadowOffsetY = 3; x.drawImage(J.plank, -142, -5, 284, 10); x.restore(); dot(x, ...P, 5, '#4a4f57', '#fff'); const a = pt(-FA), b = pt(s), fh = big ? 96 : 66; put(x, I.fish, a[0], a[1] + fh / 2, fh); put(x, I.hammer, b[0], b[1] + 17, 34);
        line(x, [[P[0], 176], [P[0] - FA, 176]], FORCE, 4); line(x, [[P[0], 176], [P[0] + s, 176]], VEL, 4); dot(x, P[0], 176, 4, INK); pill(x, big ? '魚 2 kgw' : '魚 1 kgw', 46, 188, FORCE, 12); pill(x, '秤錘 0.5 kgw', P[0] + Math.max(64, s / 2), 188, VEL, 12); pill(x, '提紐', P[0] + 28, 20, INK, 12); if(lock) pill(x, '平衡了！', 284, 24, GREEN, 15); });
      await f.until(() => k.ready(I)); const go = async () => { lock = 0; k.say('移動秤錘，讓秤桿變平'); k.slider(['靠近', '遠離'], arm === 40 ? 8 : 40, n => { arm = 24 + n * 1.9; }); await f.until(() => Math.abs(s - need()) < 7); lock = 1; arm = s = need(); await f.wait(200); await f.say('秤桿平了', 1500); };
      await go(); await f.press('換一條兩倍重的魚', '🐟 換大魚'); big = 1; await go(); await f.ask('魚變重，秤錘要？', '離提紐更遠', [['離提紐更近', '剛剛你往哪邊移？'], ['離提紐更遠']]); await f.ask('力臂乘以力，叫做？', '力矩', [['力矩'], ['功', '它讓秤桿轉動']]); await f.ask('力臂是支點到哪裡？', '力的作用線', [['秤桿的尾端', '而且要垂直'], ['力的作用線']]); k.win('兩邊的力臂×力相等');
    }),

    'g9_k25-2': game('怎麼推，只轉動不移動？', async (k, f) => {
      const I = k.images(D, ['wheel']); let L = 0, R = 0, u = 1, r = 0, y = 0, m = '';
      const go = async (l, q, s) => { L = l; R = q; u = 0; m = s; r = y = 0; k.say('看方向盤怎麼動'); await f.until(() => u === 1); await f.wait(700); };
      stage(k, [I], (x, dt) => { u = Math.min(1, u + dt / 1.7); const q = ease(u); r = (L - R) * .8 * q; y = -(L + R) * 20 * q; const cy = (L + R ? 116 : 98) + y, rr2 = 56; put(x, I.wheel, 130, cy, 118, { rot: r }); [[L, -1], [R, 1]].forEach(([v, s]) => { if(v) vec(x, 130 + s * rr2, cy, 130 + s * rr2, cy - v * 50, s < 0 ? FORCE : VEL, '', 6); }); if(m){ card(x, 228, 50, 104, 92); txt(x, '合力', 280, 68, 13); txt(x, L + R ? '不是 0' : '0', 280, 86, 15, FORCE); txt(x, '合力矩', 280, 108, 13); txt(x, L - R ? '不是 0' : '0', 280, 126, 15, VEL); } });
      await f.until(() => k.ready(I)); await f.ask('只要轉動，不要移動？', '一手上、一手下', [['兩手都往上', '那樣整個往上跑'], ['一手上、一手下']]); await go(1, -1, 1); await f.ask('這時合力是多少？', '0', [['0'], ['兩倍', '一上一下互相抵消']]); await f.ask('只要移動，不要轉動？', '兩手都往上', [['兩手都往上'], ['只用右手', '只推一邊會轉']]); await go(1, 1, 1); await f.ask('又要移動，又要轉動？', '只推一邊', [['兩手都不推', '沒有力就不會動'], ['只推一邊']]); await go(1, 0, 1); await f.ask('兩個都是 0，會怎樣？', '保持靜止', [['保持靜止'], ['慢慢轉動', '沒有東西讓它轉']]); k.win('合力管移動，力矩管轉動');
    }),

    /* ===== 3-1 功與功率 ===== */
    'g9_k31-1': game('提水桶走很遠，有作功嗎？', async (k, f) => {
      const I = k.images(E, ['crate', 'boy-bucket']), J = k.images(D, ['push']), B = k.images(A1, ['fair']); let st = 0, u = 0, go = 0;
      stage(k, [I, J, B], (x, dt, t) => { scene(x, B.fair); if(go) u = Math.min(1, u + dt / 2.2); const q = st === 2 ? 1 - (1 - u) * (1 - u) : u, a = 84 + q * 150; x.fillStyle = 'rgba(90,70,50,.3)'; x.fillRect(0, 164, W, 4); if(st === 1){ put(x, I['boy-bucket'], a, 110 - (go && u < 1 ? Math.abs(Math.sin(t * 9)) * 2 : 0), 108); vec(x, a - 36, 124, a - 36, 74, FORCE, '', 6); } else { put(x, I.crate, a, 136, 56); if(!st && u < 1) put(x, J.push, a - 45, 126, 50); if(!st) vec(x, a + 32, 132, a + 78, 132, FORCE, '', 6); else if(u < 1) vec(x, a - 30, 156, a - 74, 156, FORCE, '', 6); }
        if(u > .04) vec(x, 84, 180, a, 180, VEL, '', 5); pill(x, ['推力', '提力', '摩擦力'][st], 46, 24, FORCE, 14); pill(x, '移動的方向', 282, 24, VEL, 13); if(u === 1) pill(x, ['作正功', '不作功', '作負功'][st], 170, 48, [GREEN, INK, FORCE][st], 17); });
      const run = async (s, m, b) => { st = s; u = go = 0; await f.press(m, b); go = 1; k.say('比比看紅和藍的方向'); await f.until(() => u === 1); await f.wait(900); };
      await run(0, '用 10 N 推 3 公尺', '👉 推箱子'); await f.ask('W＝F×S，作了多少功？', '30 J', [['13 J', '力乘以位移'], ['30 J']]); await run(1, '提著水桶往前走', '🚶 走過去'); await f.ask('提力往上，移動往右？', '互相垂直', [['方向相同', '紅色往上，藍色往右'], ['互相垂直']]); await f.ask('提力作的功是多少？', '0', [['0'], ['很多', '力的方向沒有移動']]); await run(2, '箱子滑出去，地面很粗', '👋 放手滑'); await f.ask('摩擦力讓箱子的能量？', '變少', [['變多', '箱子越滑越慢'], ['變少']]); k.win('力的方向有移動才有功');
    }),

    'g9_k31-2': game('兩臺電梯，誰比較厲害？', async (k, f) => {
      const I = k.images(E, ['lift']); let T = 0, go = 0;
      stage(k, [I], (x, dt) => { if(go) T = Math.min(20, T + dt * 5); [[70, 10, '甲'], [180, 20, '乙']].forEach(([a, s, n]) => { const g = x.createLinearGradient(a - 38, 0, a + 38, 0); g.addColorStop(0, '#8d949c'); g.addColorStop(.5, '#c9ced3'); g.addColorStop(1, '#878e96'); x.fillStyle = g; rr(x, a - 38, 4, 76, 188, 6); x.fill(); for(let i = 1; i < 5; i++){ x.fillStyle = 'rgba(60,66,74,.45)'; x.fillRect(a - 38, 192 - i * 37.6, 76, 2.5); } const u = Math.min(1, T / s), y = mixN(163, 33, u); line(x, [[a + 9, 4], [a + 9, y - 22]], '#3d434b', 2); put(x, I.lift, a + 9, y, 50); pill(x, n, a - 24, 182, INK, 12); if(u === 1) pill(x, s + ' 秒', a + 9, 74, GREEN, 14); }); pill(x, T.toFixed(0) + ' 秒', 282, 34, INK, 18); txt(x, '一樣重的人', 282, 92, 13); txt(x, '都到 5 樓', 282, 112, 13); });
      await f.press('兩臺都載一樣的人', '▶ 一起上樓'); go = 1; k.say('看誰先到 5 樓'); await f.until(() => T === 20); await f.ask('誰作的功比較多？', '一樣多', [['甲', '一樣重，一樣高'], ['一樣多']]); await f.ask('甲只花一半時間，功率？', '是乙的 2 倍', [['是乙的 2 倍'], ['是乙的一半', '同樣的功，做得更快']]); await f.ask('100 W 是每秒作功？', '100 J', [['1 J', '瓦特就是每秒幾焦耳'], ['100 J']]); k.win('功率＝功÷時間');
    }),

    /* ===== 3-2 動能與位能 ===== */
    'g9_k32-1': game('車速兩倍，煞車要多遠？', async (k, f) => {
      const I = k.images(A1, ['car-top', 'road']); let n = 0; const U = [0, 0];
      stage(k, [I], (x, dt) => { [[30, 60, 48], [60, 240, 144]].forEach(([v, d, y], i) => { x.save(); x.beginPath(); x.rect(0, y - 40, W, 80); x.clip(); x.drawImage(I.road, 0, I.road.height * .28, I.road.width, I.road.height * .44, 0, y - 40, W, 80); x.restore(); if(n <= i) { put(x, I['car-top'], 40, y + 16, 30); } else { U[i] = Math.min(1, U[i] + dt / (i ? 1.9 : .95)); const q = 1 - (1 - U[i]) * (1 - U[i]), a = 40 + d * q; x.fillStyle = 'rgba(25,22,20,.6)'; x.fillRect(40, y + 6, d * q, 4); x.fillRect(40, y + 22, d * q, 4); put(x, I['car-top'], a, y + 16, 30); if(U[i] === 1){ vec(x, 46, y - 16, a, y - 16, GOLD, '', 4); pill(x, i ? '20 m' : '5 m', i ? 160 : 74, y - 16, GOLD, 14); } } pill(x, v + ' km/hr', 296, y - 26, VEL, 13); }); });
      await f.until(() => k.ready(I)); await f.press('時速 30，看到人了！', '🛑 煞車'); n = 1; await f.until(() => U[0] === 1); await f.say('滑了 5 m 才停', 1600); await choose(k, '時速 60，會滑多遠？', [['10 m', 1], ['20 m', 1]]); n = 2; k.say('吱——'); await f.until(() => U[1] === 1); await f.say('滑了 20 m！', 1900, 'no'); await f.ask('速度 2 倍，動能是？', '4 倍', [['2 倍', '5 m 變成 20 m'], ['4 倍']]); await f.ask('煞車時，摩擦力作？', '負功', [['負功'], ['正功', '動能變少了']]); await f.ask('一樣快，誰的動能大？', '卡車', [['卡車'], ['機車', '質量越大，動能越大']]); k.win('Ek＝½mv²');
    }),

    'g9_k32-2': game('拉開的弓，藏著什麼？', async (k, f) => {
      const I = k.images(E, ['bow0', 'bow1', 'arrow', 'sand']), J = k.images(A1, ['steel', 'bowling']); let st = 0, pull = 0, fly = 0, n = -1, y = 0, v = 0; const L = [[62, 74, 'steel', 20, 9, '低'], [170, 30, 'steel', 20, 20, '高'], [278, 30, 'bowling', 32, 34, '高又重']], Y = L.map(l => l[1]), V = [0, 0, 0], rest = l => 126 - l[3] / 2 + l[4];
      stage(k, [I, J], (x, dt) => { if(!st){ if(fly) fly += dt * 420; const im = pull ? I.bow1 : I.bow0, h = 168, bw = h * im.width / im.height, bx = 145 - bw / 2, sx = bx - bw / 2 + bw * (pull ? STRING.full : STRING.rest); put(x, im, bx, 98, h); if(fly < 420){ const aw = 120, ax = (fly ? 108 : sx) + fly; x.drawImage(I.arrow, ax, 98 - aw * I.arrow.height / I.arrow.width / 2, aw, aw * I.arrow.height / I.arrow.width); } pill(x, pull ? '彈力位能' : fly ? '變成箭的動能' : '還沒有能量', 268, 40, pull ? FORCE : fly ? VEL : INK, 14); return; }
        L.forEach((l, i) => { const sw = 100, sh = sw * I.sand.height / I.sand.width; if(n >= i && Y[i] < rest(l)){ V[i] += dt * 420; Y[i] = Math.min(rest(l), Y[i] + V[i] * dt); } const top = 126 - sh * SAND; if(n < i || Y[i] < 110) put(x, J[l[2]], l[0], Y[i], l[3]); put(x, I.sand, l[0], top + sh / 2, sh); if(n >= i && Y[i] >= 110) { x.save(); x.beginPath(); x.rect(l[0] - 40, 0, 80, 200); x.clip(); put(x, J[l[2]], l[0], Y[i], l[3], { alpha: .85, shadow: false }); x.restore(); } pill(x, l[5], l[0], 180, INK, 13); }); });
      await f.until(() => k.ready(I)); await f.press('把弓弦往後拉', '🏹 拉弓'); pull = 1; await f.say('弓變形，存了彈力位能', 1900); await f.press('放開弓弦', '🎯 放箭'); pull = 0; fly = 1; await f.say('位能變成箭的動能', 2000); st = 1; await f.press('把鋼珠丟進沙子', '⬇ 從低處放'); n = 0; await f.wait(1100); await f.press('換高一點', '⬇ 從高處放'); n = 1; await f.wait(1100); await f.ask('誰陷得比較深？', '高處的', [['低處的', '看看兩顆球的位置'], ['高處的']]); await f.press('同樣高，換保齡球', '⬇ 放保齡球'); n = 2; await f.wait(1300); await f.ask('重力位能和什麼有關？', '高度和質量', [['高度和質量'], ['顏色和形狀', '想想剛才換了什麼']]); await f.ask('水庫放水，位能變成？', '動能', [['動能'], ['彈力位能', '水往下衝得很快']]); k.win('越高越重，位能越大');
    }),

    /* ===== 3-3 能量守恆與能源 ===== */
    'g9_k33-1': game('第二座山，可以蓋更高嗎？', async (k, f) => {
      const I = k.images(A1, ['coaster', 'fair']), J = k.images(E, ['joule']); let st = 0, hi = 74, tr = hills2(74), go = 0, p = 34, v = 0, heat = 0, done = '', u = 0; const yAt = a => { let i = 1; while(i < tr.length - 1 && tr[i][0] < a) i++; const q = clamp((a - tr[i - 1][0]) / (tr[i][0] - tr[i - 1][0]), 0, 1); return [mixN(tr[i - 1][1], tr[i][1], q), Math.atan2(tr[i][1] - tr[i - 1][1], tr[i][0] - tr[i - 1][0])]; };
      const set = h => { hi = h; tr = hills2(h); go = 0; p = 34; v = 0; heat = 0; done = ''; };
      stage(k, [I, J], (x, dt) => { if(st){ if(go) u = Math.min(1, u + dt / 3.4); put(x, J.joule, 116, 98, 176); [JOULE.l, JOULE.r].forEach(c => { const a = at(J.joule, 116, 98, 176, c); vec(x, a[0], a[1], a[0], a[1] + 32, FORCE, '', 5); }); if(u) glow(x, ...at(J.joule, 116, 98, 176, JOULE.t), 46, '255,110,50', u * .6); [['重錘位能', 1 - u, VEL], ['水的熱能', u, FORCE]].forEach(([s, q, c], i) => { txt(x, s, 278, 52 + i * 62, 14); x.fillStyle = '#fff'; rr(x, 230, 64 + i * 62, 96, 18, 6); x.fill(); x.fillStyle = c; x.fillRect(233, 67 + i * 62, 90 * q, 12); }); return; }
        scene(x, I.fair); x.strokeStyle = 'rgba(120,128,138,.8)'; x.lineWidth = 2.5; for(let a = 20; a < 340; a += 20){ x.beginPath(); x.moveTo(a, yAt(a)[0]); x.lineTo(a, 190); x.stroke(); } line(x, tr, '#8a2f24', 7); line(x, tr, '#e8553f', 3.5); line(x, [[34, 40], [330, 40]], 'rgba(47,111,208,.45)', 1.5);
        if(go && !done) for(let i = 0; i < 4; i++){ const [y, a] = yAt(p), d = dt / 4; v += (Math.sin(a) * 260 - Math.sign(v) * 9) * d; if(Math.abs(v) < 3 && p < 60) v = 14; heat += Math.abs(v) * 9 * d / 260; p += Math.cos(a) * v * d; if(v < -1 && p > 180) done = 'back'; if(p > 300) done = 'ok'; } const [y, a] = yAt(p); put(x, I.coaster, p + Math.sin(a) * 13, y - Math.cos(a) * 14, 26, { rot: a });
        const pe = clamp((166 - y) / 126, 0, 1), ht = clamp(heat / 126, 0, 1), ke = clamp(1 - pe - ht, 0, 1); card(x, 96, 4, 148, 32); let q = 102; [[pe, VEL, '位'], [ke, GREEN, '動'], [ht, FORCE, '熱']].forEach(([w, c, s]) => { const z = w * 136; if(z < 1) return; x.fillStyle = c; x.fillRect(q, 10, z, 20); if(z > 15) txt(x, s, q + z / 2, 20.5, 12, '#fff'); q += z; }); });
      await f.until(() => k.ready(I)); const g = await choose(k, '第一座在虛線，第二座？', [['蓋更高', 26], ['蓋矮一點', 82]]); for(const h of g < 40 ? [26, 82] : [82, 26]){ set(h); await f.press(h < 40 ? '第二座比較高' : '第二座比較矮', '🎢 出發'); go = 1; k.say('看位能和動能互換'); await f.until(() => done); await f.say(h < 40 ? '衝不過去，倒退了！' : '順利通過', 1800, h < 40 ? 'no' : 'ok'); }
      await f.ask('為什麼爬不回原來的高？', '有摩擦，變成熱', [['能量消失了', '看看紅色那一塊'], ['有摩擦，變成熱']]); await f.ask('沒有摩擦，動能加位能？', '一直不變', [['一直不變'], ['越來越少', '沒有跑去變成熱']]); st = 1; go = 0; await f.press('重錘落下，葉片攪拌水', '⬇ 放下重錘'); go = 1; k.say('水的溫度慢慢上升'); await f.until(() => u === 1); await f.ask('1 卡的熱等於？', '4.2 焦耳', [['4.2 焦耳'], ['1 焦耳', '焦耳算出來是 4.2']]); k.win('能量會轉換，總量不變');
    }),

    'g9_k33-2': game('哪些能源用了就沒有了？', async (k, f) => {
      const I = k.images(E, ['wind', 'solar', 'dam', 'coal', 'oil', 'gas', 'nuclear', 'biomass', 'geo']); const Z = () => [{ id: 'n', s: '會用完', size: 3, c: HOT }, { id: 'r', s: '很快能補充', size: 3, c: GREEN }], M = L => L.map(([n, s, want, say, no]) => ({ im: () => I[n], s, want, say, no }));
      k.say('把能源分兩邊'); await board(k, f, [I], M([['coal', '煤', 'n', '煤要幾億年才形成', '它是從地下挖出來的'], ['wind', '風力', 'r', '風會一直吹', '風會用完嗎？'], ['oil', '石油', 'n', '石油也會挖完', '它藏在地底下'], ['solar', '太陽能', 'r', '太陽每天都出來', '明天還有太陽嗎？']]), Z());
      k.say('再分這五種'); await board(k, f, [I], M([['gas', '天然氣', 'n', '天然氣是化石燃料', '它和石油一起挖出來'], ['dam', '水力', 'r', '下雨會補充', '下雨就有水'], ['nuclear', '核能', 'n', '鈾礦也會挖完', '它要用鈾礦'], ['biomass', '生質能', 'r', '植物可以再種', '玉米可以再種'], ['geo', '地熱', 'r', '地底一直有熱', '地底的熱一直都在']]), Z());
      await f.ask('燒煤會多出哪種氣體？', '二氧化碳', [['氧氣', '燃燒會用掉氧氣'], ['二氧化碳']]); await f.ask('太陽能的缺點是？', '看天氣', [['看天氣'], ['會有核廢料', '晚上和陰天怎麼辦？']]); k.win('再生能源能很快補充');
    }),

    /* ===== 3-4 簡單機械 ===== */
    'g9_k34-1': game('這些工具，是哪種機械？', async (k, f) => {
      const I = k.images(E, ['opener', 'chopsticks', 'pulley', 'driver', 'knob', 'screw', 'ramp']); const Z = () => [['l', '槓桿'], ['p', '滑輪'], ['w', '輪軸'], ['i', '斜面']].map(([id, s]) => ({ id, s, one: true })), M = L => L.map(([n, s, want, say, no]) => ({ im: () => I[n], s, want, say, no }));
      k.say('把工具拖到它的種類'); await board(k, f, [I], M([['knob', '門把', 'w', '大輪帶動小軸', '它轉動時是一個圓'], ['ramp', '坡道', 'i', '坡道就是斜面', '它斜斜的'], ['opener', '開瓶器', 'l', '開瓶器有支點', '它用支點撬開瓶蓋'], ['pulley', '升旗滑輪', 'p', '繩子繞過輪子', '它有繩子']]), Z());
      k.say('這三個呢？'); await board(k, f, [I], M([['screw', '螺絲釘', 'i', '螺紋是捲起來的斜面', '把螺紋攤開來看'], ['driver', '螺絲起子', 'w', '握把是輪，鐵桿是軸', '握把粗，鐵桿細'], ['chopsticks', '筷子', 'l', '筷子也是槓桿', '手指附近有支點']]), Z().filter(z => z.id !== 'p'));
      await f.ask('筷子是省力還是省時？', '省時、費力', [['省力、費時', '手指動一點，尖端動很多'], ['省時、費力']]); await f.ask('升旗的定滑輪，有什麼用？', '改變用力方向', [['省一半的力', '那是動滑輪'], ['改變用力方向']]); await f.ask('把手越大，轉起來？', '越省力', [['越省力'], ['越費力', '想想大的方向盤']]); k.win('槓桿、滑輪、輪軸、斜面');
    }),

    'g9_k34-2': game('走緩坡省力，也省功嗎？', async (k, f) => {
      const I = k.images(E, ['crate']), J = k.images(A1, ['plank']); const R = [[100, 3], [50, 6], [25, 12]], N = ['直直抬', '走陡坡', '走緩坡'], done = [0, 0, 0]; let n = -1, u = 0; const S = 23;
      stage(k, [I, J], (x, dt) => { if(n >= 0) u = Math.min(1, u + dt / [1.2, 1.8, 2.8][n]); const q = Math.max(0, n), [F, Ln] = R[q], h = 3 * S, L = Ln * S, b = Math.sqrt(Math.max(0, L * L - h * h)), ex = 318, y0 = 180, a = Math.atan2(h, b || .001), X = ex - b, P = d => [X + Math.cos(a) * d, y0 - Math.sin(a) * d]; x.fillStyle = 'rgba(120,100,80,.3)'; x.fillRect(0, y0, W, 5); if(n > 0){ const c = P(L / 2); x.save(); x.translate(...c); x.rotate(-a); x.shadowColor = 'rgba(60,45,30,.35)'; x.shadowBlur = 5; x.shadowOffsetY = 3; x.drawImage(J.plank, -L / 2, 0, L, 9); x.restore(); }
        line(x, [[330, y0], [330, y0 - h]], GREEN, 3); txt(x, '3 m', 322, y0 - h - 10, 12, GREEN); if(n >= 0){ const c = P(u * L), d = n ? [-Math.sin(a) * 14, -Math.cos(a) * 14] : [-20, -14]; const o = [c[0] + d[0], c[1] + d[1]]; put(x, I.crate, ...o, 28, { rot: n ? -a : 0 }); if(u < 1) vec(x, o[0], o[1], o[0] + Math.cos(a) * (12 + F * .5), o[1] - Math.sin(a) * (12 + F * .5), FORCE, '', 5); } else put(x, I.crate, 290, y0 - 14, 28);
        card(x, 8, 6, 226, 76); ['', '用力', '距離', '功'].forEach((s, i) => txt(x, s, 42 + i * 52, 17, 12)); N.forEach((s, i) => { const y = 35 + i * 17; txt(x, s, 40, y, 12); if(done[i]) [R[i][0] + ' N', R[i][1] + ' m', '300 J'].forEach((z, j) => txt(x, z, 94 + j * 52, y, 12, [FORCE, VEL, GREEN][j])); }); });
      await f.until(() => k.ready(I)); for(let i = 0; i < 3; i++){ await f.press(['箱子重 100 N，抬高 3 m', '改成走陡坡', '再走更緩的坡'][i], ['⬆ ', '↗ ', '➡ '][i] + N[i]); n = i; u = 0; k.say('紅色箭頭是用的力'); await f.until(() => u === 1); done[i] = 1; await f.wait(900); }
      await f.ask('哪一次最省力？', '緩坡', [['直直抬', '看看用力那一排'], ['緩坡']]); await f.ask('緩坡要走比較？', '遠', [['遠'], ['近', '看看距離那一排']]); await f.ask('三次作的功？', '都一樣', [['緩坡最少', '看看最右邊那一排'], ['都一樣']]); await f.ask('真的坡道有摩擦，功會？', '更多一點', [['更多一點'], ['更少', '還要對抗摩擦力']]); k.win('省力就費距離，不省功');
    }),
  };
});
