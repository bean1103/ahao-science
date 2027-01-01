/* 九上第五、六章的課本關鍵字小互動。畫法從 KW_PLAY.kit 來，要排在 kw-play-g9-1.js 後面載入。
   圖片在 kw-art/g9-5、g9-6；地下水面、斷層、褶皺、地震搖晃、地層的先後都在這裡計算。 */
KW_PLAY.add(({ W, H, INK, clamp, rnd, dot, rr, txt, arrow, ring }) => {
  const { HOT, COLD, ease, mixN, put, pill, glow, chip, hole, glide, game, scene, morph, board, drop, at, stage, choose, findParts, tags, vec, card, line, onPath, smooth, pathLen } = KW_PLAY.kit;
  const D = 'g9-5', E = 'g9-6', GREEN = '#2f9e5f', GOLD = '#d98a1a', SEA = '#2f6fd0', PUSH = '#d8483b';

  /* 圖上固定的位置（佔整張圖的比例），換圖時只改這裡 */
  const CYC = { 蒸發: [.84, .7], 凝結: [.8, .33], 降水: [.28, .38], 逕流: [.42, .74] };      // 水循環四個地方
  const AQ = { land: .6, top: .53, sky: .38, rock: .855 };                            // 地下水剖面：陸地右邊界、地面、天空的底、頁岩的頂端
  const RIVER = [[0, .31], [.1, .34], [.2, .26], [.3, .195], [.38, .24], [.415, .36], [.395, .48], [.37, .62], [.4, .77], [.5, .84], [.6, .8], [.68, .67], [.69, .5], [.715, .39], [.78, .32], [.87, .35], [1, .41]];   // 彎河中線
  const HOUSE = { in: [.53, .6], out: [.23, .72] };                                     // 內側、外側的房子
  const CORE = { 地殼: [.17, .2], 地函: [.62, .22], 地核: [.53, .46] };                  // 切開的地球
  const S4 = [.5, .5, .56];                                                          // 風景裁成小卡

  const M = L => L.map(([im, s, want, say, no, c]) => ({ im, s, want, say, no, c }));
  // 一塊地層：把圖畫進 (a,b,w,h)，可以平移、剪出斷層的一邊、彎成褶皺
  const BK = { a: 46, b: 46, w: 248, h: 104, x0: 150, x1: 202 };   // 斷層面：上端 x0、下端 x1，往右下斜
  function side(x, im, right, dx, dy){ const { a, b, w, h, x0, x1 } = BK; x.save(); x.translate(dx, dy); x.beginPath(); if(right){ x.moveTo(x0, b); x.lineTo(a + w, b); x.lineTo(a + w, b + h); x.lineTo(x1, b + h); } else { x.moveTo(a, b); x.lineTo(x0, b); x.lineTo(x1, b + h); x.lineTo(a, b + h); } x.closePath(); x.clip(); x.drawImage(im, a, b, w, h); x.restore(); }
  function fold(x, im, u, a, b, w, h, n){ const sq = 1 - u * .16, ww = w * sq, a0 = a + (w - ww) / 2; for(let i = 0; i < 180; i++){ const q = i / 180; x.drawImage(im, q * im.width, 0, im.width / 180 + 1, im.height, a0 + q * ww, b - Math.sin(q * 6.283 * (n || 1.5) - .4) * 15 * u, ww / 180 + .7, h); } }
  const star = (x, a, b, r) => { x.fillStyle = '#ffdb3a'; x.strokeStyle = PUSH; x.lineWidth = 2; x.beginPath(); for(let i = 0; i < 10; i++){ const q = i % 2 ? r * .45 : r, z = i * Math.PI / 5 - Math.PI / 2; x.lineTo(a + Math.cos(z) * q, b + Math.sin(z) * q); } x.closePath(); x.fill(); x.stroke(); };

  return {
    /* ===== 5-1 地球上的水 ===== */
    'g9_k51-1': game('100 滴水，幾滴是淡水？', async (k, f) => {
      const I = k.images(D, ['cycle']); let g = 30, show = 0, u = 0, st = 0; const A = ['凝結', '逕流', '蒸發', '降水'].map((s, i) => ({ s, want: s, say: { 蒸發: '海水受熱變成水氣', 凝結: '水氣變冷，變成雲', 降水: '雲裡的水掉下來', 逕流: '水沿著河流回海裡' }[s], no: { 蒸發: '海面的水往上跑', 凝結: '水氣變成雲的地方', 降水: '水從雲掉下來', 逕流: '水在地面上流' }[s], x: 48 + i * 82, y: 178 }));
      const Z = Object.entries(CYC).map(([id, p]) => ({ id, x: p[0] * W, y: p[1] * H, w: 76, h: 38, one: true }));
      stage(k, [I], (x, dt, t) => { if(st){ scene(x, I.cycle); const C = CYC, P = s => [C[s][0] * W, C[s][1] * H]; for(let i = 0; i < 4; i++){ const q = (t * .4 + i / 4) % 1; x.globalAlpha = Math.sin(q * 3.14) * .9; if(A[2].ok) drop(x, P('蒸發')[0] + (i - 1.5) * 15, P('蒸發')[1] + 26 - q * 52, 3.4); if(A[3].ok) drop(x, P('降水')[0] + (i - 1.5) * 15, P('降水')[1] - 20 + q * 52, 3.4); x.globalAlpha = 1; } Z.forEach(z => { if(!z.full) hole(x, z.x - 34, z.y - 16, 68, 32); }); glide(A, dt); A.forEach(a => chip(x, a.s, a.x, a.y, a.ok ? GREEN : undefined)); return; }
        u += (show - u) * Math.min(1, dt * 3); for(let i = 0; i < 100; i++){ const fresh = show ? i >= 97 : i >= 100 - g, a = 20 + i % 20 * 15.8, b = 28 + Math.floor(i / 20) * 27; if(fresh) glow(x, a, b, 12, '60,200,120', .7); x.globalAlpha = fresh ? 1 : .55; if(fresh) drop(x, a, b, 5.6); else { dot(x, a, b + 1.4, 5.6, '#4f74a8'); } x.globalAlpha = 1; } pill(x, show ? '鹹水 97 滴，淡水 3 滴' : '你猜淡水有 ' + g + ' 滴', 170, 174, show ? HOT : SEA, 15); });
      await f.until(() => k.ready(I)); await new Promise(r => { k.say('拉拉看，猜淡水有幾滴'); let m = 0; k.slider(['少', '多'], 30, n => { g = Math.max(1, Math.round(n * .6)); if(!m){ m = 1; k.later(3200, r); } }); }); await f.press('你猜 ' + g + ' 滴', '👀 看答案'); show = 1; await f.say('只有 3 滴是淡水！', 2200); await f.ask('這 3 滴，大部分在哪裡？', '冰川', [['河流和湖泊', '河湖的水其實最少'], ['冰川']]); await f.ask('第二多的淡水是？', '地下水', [['地下水'], ['河流', '它藏在地底下']]);
      st = 1; k.say('水怎麼繞一圈？拖過去'); await f.place(A, Z); await f.ask('海水的鹽從哪裡來？', '河流溶解岩石', [['雨水帶來的', '雨水是淡的'], ['河流溶解岩石']]); k.win('冰川＞地下水＞河湖');
    }),

    'g9_k51-2': game('一直抽地下水，會怎樣？', async (k, f) => {
      const I = k.images(D, ['aquifer']), J = k.images(E, ['house']); let n = 0, s = 0, run = 0; const L = AQ.land * W, T = AQ.top * H, R = AQ.rock * H;
      stage(k, [I, J], (x, dt, t) => { s += (n - s) * Math.min(1, dt * 1.6); const sink = s * 4.5, lv = T + 20 + s * 10, K = AQ.sky * H; scene(x, I.aquifer); { const im = I.aquifer, q = im.width / W, qh = im.height / H; if(sink > .2) for(let a = 0; a < W * .56; a += 3){ const d = sink * clamp((.56 - a / W) / .14, 0, 1); x.drawImage(im, a * q, 0, 3 * q + 1, K * qh, a, 0, 3.5, K + d + .5); x.drawImage(im, a * q, K * qh, 3 * q + 1, (R - K) * qh, a, K + d, 3.5, R - K - d + .5); } }
        x.fillStyle = 'rgba(20,120,90,.45)'; x.beginPath(); [[AQ.land, .63], [.66, .665], [.7, .7], [.85, .722], [1, .715], [1, .855], [AQ.land, .855]].forEach(p => x.lineTo(p[0] * W, p[1] * H)); x.fill();
        const g = x.createLinearGradient(0, lv, 0, R); g.addColorStop(0, 'rgba(50,140,225,.62)'); g.addColorStop(1, 'rgba(30,95,185,.72)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, lv); for(let a = 0; a <= L; a += 4) x.lineTo(a, lv + s * 3.4 * Math.exp(-Math.pow((a - 72) / 40, 2)) + Math.sin(a * .1 + t * 2) * .8); x.lineTo(L, R); x.lineTo(0, R); x.fill(); if(s > 1.2){ const w = (s - 1.2) * 34; x.fillStyle = 'rgba(20,120,90,.75)'; x.beginPath(); x.moveTo(L, lv); x.lineTo(L, R); x.lineTo(L - w * 1.6, R); x.quadraticCurveTo(L - w * .5, mixN(lv, R, .6), L, lv); x.fill(); } txt(x, '海水', 270, R - 12, 12, '#fff');
        x.fillStyle = '#9aa3ad'; x.fillRect(68, T - 22 + sink, 8, R - T + 8 - sink); x.fillStyle = '#6d757f'; rr(x, 58, T - 30 + sink, 28, 16, 4); x.fill(); if(run) for(let i = 0; i < 4; i++){ const q = (t * 1.1 + i / 4) % 1; drop(x, 90 + q * 18, T - 22 + sink + q * q * 22, 3.4); } put(x, J.house, 138, T - 21 + sink, 46, { rot: s * .025 }); if(s > .4){ x.setLineDash([5, 4]); line(x, [[96, T], [210, T]], HOT, 1.8); x.setLineDash([]); pill(x, '原來的地面', 250, T - 6, HOT, 12); } pill(x, '地下水面', 38, clamp(lv + 14, 0, R - 8), SEA, 12); });
      await f.until(() => k.ready(I)); for(let i = 1; i < 4; i++){ await f.press(['農田、工廠都要用水', '雨水還沒補回來', '還是一直抽'][i - 1], '🚰 抽水'); run = 1; n = i; k.say(['地下水面下降了', '地面開始往下沉', '海水也流進來了'][i - 1], i > 1 ? 'no' : 'ok'); await f.wait(2200); run = 0; }
      await f.ask('水面下降，淺的井會？', '抽不到水', [['水變多', '水面比井底還低了'], ['抽不到水']]); await f.ask('地面為什麼會下陷？', '孔隙的水少了', [['孔隙的水少了'], ['房子太重', '水原本撐著石頭的縫']]); await f.ask('哪種岩石能讓水流過去？', '砂岩', [['頁岩', '它的顆粒太細'], ['砂岩']]); k.win('抽的比補的多，叫超抽');
    }),

    /* ===== 5-2 地貌的改變 ===== */
    'g9_k52-1': game('石頭為什麼越走越圓？', async (k, f) => {
      const I = k.images(D, ['v-valley', 'u-valley', 'seacave', 'mushroom', 'delta', 'beach', 'dune', 'fall', 'rock1', 'rock2', 'rock3']); let v = 0, s = 0;
      stage(k, [I], (x, dt, t) => { s += (v - s) * Math.min(1, dt * 4); morph(x, I['v-valley'], I.delta, clamp((s - .35) / .35, 0, 1)); const h = mixN(104, 46, s), q = s * 2, b = 128 + Math.sin(t * 5) * (v !== s ? 1.5 : 0), rot = s * 9; card(x, 104, 66, 132, 124); const R = ['rock1', 'rock2', 'rock3'], i = Math.min(1, Math.floor(q)), z = ease(clamp((q - i) * 1.6 - .3, 0, 1)); if(z < 1) put(x, I[R[i]], 170, b, h, { alpha: 1 - z, rot }); if(z > 0) put(x, I[R[i + 1]], 170, b, h, { alpha: z, rot, shadow: z === 1 }); pill(x, s < .3 ? '上游' : s < .72 ? '中游' : '下游', 44, 22, SEA, 15); });
      await f.until(() => k.ready(I)); k.say('把石頭往下游帶'); k.slider(['上游', '下游'], 0, n => { v = n / 100; }); await f.until(() => s > .96); v = 1; await f.ask('到了下游，石頭變得？', '又小又圓', [['又大又尖', '一路上互相碰撞'], ['又小又圓']]); await f.ask('石頭留在原地碎掉，叫？', '風化', [['風化'], ['搬運', '它還沒有離開原地']]);
      const c = n => () => I[n]; k.say('這些是誰挖出來的？'); await board(k, f, [I], M([[c('u-valley'), 'U 型谷', 'i', '冰川挖出寬寬的谷', '谷底又寬又平', S4], [c('v-valley'), 'V 型谷', 'r', '河水往下切，變 V 型', '谷底有一條河', S4], [c('mushroom'), '蕈狀岩', 'w', '風沙磨細了下面', '它在沙漠裡', S4], [c('seacave'), '海蝕洞', 's', '海浪挖出洞', '它在海邊', S4]]), [['r', '河流'], ['i', '冰川'], ['s', '海浪'], ['w', '風']].map(([id, s]) => ({ id, s, one: true })));
      k.say('挖掉的，還是堆起來的？'); await board(k, f, [I], M([[c('dune'), '沙丘', 'd', '風把沙堆成沙丘', '沙是從別處吹來的', S4], [c('fall'), '瀑布', 'e', '河水侵蝕出落差', '水把石頭切掉了', S4], [c('delta'), '三角洲', 'd', '河口水慢，泥沙堆積', '泥沙停在河口', S4], [c('beach'), '沙灘', 'd', '海浪把沙堆在岸邊', '沙留在這裡', S4]]), [{ id: 'e', s: '侵蝕（挖掉）', size: 1, c: HOT }, { id: 'd', s: '沉積（堆起來）', size: 3, c: GREEN }]);
      k.win('風化→侵蝕→搬運→沉積');
    }),

    'g9_k52-2': game('房子該蓋在河的哪一邊？', async (k, f) => {
      const I = k.images(D, ['meander', 'coast-wide', 'coast-narrow']), J = k.images(E, ['house']); let st = 0, pick = '', u = 0, v = 0, s = 0; const P = smooth(RIVER.map(p => [p[0] * W, p[1] * H]), 12), N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), G = Math.round(P.length / 24), OUT = P.map((p, i) => { const a = P[Math.max(0, i - G)], b = P[Math.min(P.length - 1, i + G)]; return clamp(-((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) / 40, -1, 1); });   // 哪一側是外側：看河往哪邊彎
      stage(k, [I, J], (x, dt, t) => { if(st > 1){ s += (v - s) * Math.min(1, dt * 3); morph(x, I['coast-wide'], I['coast-narrow'], s); pill(x, '河流帶來的沙：' + (s < .3 ? '很多' : s < .7 ? '變少' : '很少'), 110, 22, s > .6 ? HOT : GREEN, 14); return; }
        scene(x, I.meander); [[8, .34], [-8, .16]].forEach(([o, sp], j) => { for(let i = 0; i < 7; i++){ const q = ((t * sp + i / 7) % 1) * (P.length - 1), n = Math.floor(q), p = P[n], w = N[n], b = P[Math.min(P.length - 1, n + 1)], e = o * OUT[n]; const z = [p[0] + w[0] * e, p[1] + w[1] * e], d = Math.atan2(b[1] - p[1], b[0] - p[0]), l = j ? 11 : 15; arrow(x, z[0] - Math.cos(d) * l, z[1] - Math.sin(d) * l, z[0], z[1], 3, j ? 'rgba(255,255,255,.8)' : '#ffe14a'); } });
        pill(x, '內側（凸岸）', 196, 34, GREEN, 13); pill(x, '外側（凹岸）', 64, 180, HOT, 13); if(pick){ const h = HOUSE[pick], bad = pick === 'out'; if(st) u = Math.min(1, u + dt / 2.4); const q = bad ? ease(u) : 0; put(x, J.house, h[0] * W + q * 20, h[1] * H - 22, 42 * (1 - q * .25), { rot: q * .9, alpha: 1 - Math.max(0, q - .6) * 2.2 }); if(st && !bad && u > .1){ x.fillStyle = 'rgba(226,196,128,' + (.85 * u) + ')'; x.beginPath(); x.ellipse(HOUSE.in[0] * W, (HOUSE.in[1] + .13) * H, 30, 8 * u, 0, 0, 7); x.fill(); } } });
      await f.until(() => k.ready(I)); await f.say('黃色箭頭的水流比較快', 2400, ''); const go = async p => { pick = p; st = 0; u = 0; await f.press('房子蓋好了', '⏩ 過幾年'); st = 1; k.say('河水一直流'); await f.until(() => u === 1); await f.say(p === 'out' ? '岸邊被挖空，倒了！' : '泥沙堆積，房子沒事', 2000, p === 'out' ? 'no' : 'ok'); };
      const c = await choose(k, '房子要蓋在哪裡？', [['外側', 'out'], ['內側', 'in']]); await go(c); await f.press('換另一邊試試', '🏠 換邊'); await go(c === 'out' ? 'in' : 'out'); await f.ask('水流快的外側，主要是？', '侵蝕', [['沉積', '房子剛剛怎麼了？'], ['侵蝕']]);
      st = 2; k.say('水庫把沙擋住，沙變少'); k.slider(['沙很多', '沙很少'], 0, n => { v = n / 100; }); await f.until(() => s > .95); v = 1; await f.ask('沉積比搬運少，海岸？', '往陸地後退', [['往陸地後退'], ['往海裡前進', '看看沙灘還剩多少']]); k.win('凸岸沉積，凹岸侵蝕');
    }),

    /* ===== 5-3 岩石與礦物 ===== */
    'g9_k53-1': game('這些石頭，是怎麼來的？', async (k, f) => {
      const I = k.images(D, ['basalt', 'granite', 'andesite', 'sandstone', 'conglom', 'limestone', 'marble', 'slate', 'gneiss']), c = n => () => I[n], Z = () => [['f', '岩漿冷卻', HOT], ['s', '一層層堆積', GOLD], ['m', '高溫高壓', SEA]].map(([id, s, q]) => ({ id, s, c: q, size: 2 }));
      k.say('先分這五塊'); await board(k, f, [I], M([[c('sandstone'), '砂岩', 's', '沙子壓緊變砂岩', '它是一粒一粒的沙'], [c('basalt'), '玄武岩', 'f', '小洞是氣體跑掉留下的', '它有很多小氣孔'], [c('marble'), '大理岩', 'm', '石灰岩受熱受壓變成的', '它是別的岩石變成的'], [c('conglom'), '礫岩', 's', '小石頭黏成礫岩', '裡面有圓圓的小石頭'], [c('granite'), '花岡岩', 'f', '岩漿在地底慢慢冷卻', '它有大顆的結晶']]), Z());
      k.say('再分這四塊'); await board(k, f, [I], M([[c('slate'), '板岩', 'm', '頁岩受壓變成板岩', '它被壓成一片一片'], [c('andesite'), '安山岩', 'f', '大屯火山有很多', '它來自火山'], [c('limestone'), '石灰岩', 's', '貝殼等堆積成的', '裡面有貝殼化石'], [c('gneiss'), '片麻岩', 'm', '花岡岩受壓變成的', '條紋是壓出來的']]), Z());
      await f.ask('岩漿冷得越慢，結晶？', '越大', [['越小', '花岡岩在地底慢慢冷'], ['越大']]); await f.ask('太魯閣峽谷是哪種岩石？', '大理岩', [['大理岩'], ['玄武岩', '那是澎湖的']]); k.win('火成、沉積、變質三大類');
    }),

    'g9_k53-2': game('長得很像，哪顆是石英？', async (k, f) => {
      const I = k.images(D, ['quartz', 'calcite', 'mica', 'feldspar']), J = k.images('g8-6', ['dropper']); let st = 0, u = 0, name = 0; const B = [];
      stage(k, [I, J], (x, dt) => { if(st === 4){ [['mica', 86], ['feldspar', 254]].forEach(([n, a], i) => { put(x, I[n], a, 88, 116); pill(x, ['甲', '乙'][i], a, 170, INK, 15); }); return; } if(st) u = Math.min(1, u + dt / 1.8); const a = st === 1 ? mixN(92, 170, Math.min(1, u * 2)) : 92, sw = st === 1 && u > .5 && u < 1 ? Math.sin(u * 40) * 12 : 0; const q = [st === 1 ? a + sw : 92, st === 1 ? 78 : 106]; put(x, I.calcite, 244, 112, 96); if(st > 1 || st === 1 && u > .6) [[-16, -14], [-4, -20], [8, -12]].forEach(([p, r], i) => line(x, [[244 + p, 112 + r], [244 + p + 20, 112 + r + 30]], 'rgba(90,70,60,.75)', 2)); put(x, I.quartz, q[0], q[1], 104, { rot: st === 1 ? .7 * Math.min(1, u * 2) : 0 });
        if(st === 2){ [92, 244].forEach((p, i) => { put(x, J.dropper, p + 4, 22, 56); if(u < .5) drop(x, p, 46 + u * 46, 4); }); if(u > .45){ if(Math.random() < .5) B.push({ x: 244 + rnd(-26, 26), y: 96 + rnd(-18, 8), r: rnd(2, 4.5), a: 1 }); } B.forEach(b => { b.y -= dt * 22; b.a -= dt * .8; if(b.a > 0) dot(x, b.x, b.y, b.r, 'rgba(255,255,255,' + b.a * .85 + ')', 'rgba(70,120,170,' + b.a + ')'); }); while(B.length && B[0].a <= 0) B.shift(); } pill(x, name ? '石英' : '甲', 92, 180, name ? GREEN : INK, 15); pill(x, name ? '方解石' : '乙', 244, 180, name ? GOLD : INK, 15); });
      await f.until(() => k.ready(I)); await f.say('兩顆都透明透明的', 1700, ''); await f.press('用甲去刻乙', '✏️ 互相刻'); st = 1; u = 0; k.say('刻刻刻'); await f.until(() => u === 1); await f.ask('乙被刮出痕跡，誰比較硬？', '甲', [['甲'], ['乙', '硬的刮得動軟的']]); await f.press('再滴稀鹽酸', '💧 滴下去'); st = 2; u = 0; k.say('誰有反應？'); await f.until(() => u === 1); await f.wait(900); await f.ask('誰會冒泡？', '乙', [['甲', '看看哪邊有泡泡'], ['乙']]); await f.ask('冒出來的氣體是？', '二氧化碳', [['二氧化碳'], ['氧氣', '它含有碳酸鈣']]); name = 1; await f.ask('所以硬又不冒泡的是？', '石英', [['方解石', '方解石會冒泡'], ['石英']]);
      st = 4; await f.ask('哪個是一片一片的雲母？', '甲', [['甲'], ['乙', '乙是肉紅色的長石']]); k.win('石英硬，方解石會冒泡');
    }),

    /* ===== 6-1 地球的構造與板塊 ===== */
    'g9_k61-1': game('地球切開，裡面有幾層？', async (k, f) => {
      const I = k.images(E, ['earthcut', 'crust']); let n = 0, st = 0; const P = ['地殼', '地函', '地核'], XYZ = s => at(I.earthcut, 112, 98, 184, CORE[s]);
      stage(k, [I], (x, dt, t) => { if(st){ scene(x, I.crust); [[.2, .36, .83, GOLD], [.85, .595, .69, SEA]].forEach(([a, b, c, q]) => { line(x, [[a * W, b * H], [a * W, c * H]], '#fff', 6); line(x, [[a * W, b * H], [a * W, c * H]], q, 3); [b, c].forEach(y => line(x, [[a * W - 7, y * H], [a * W + 7, y * H]], q, 3)); }); pill(x, '大陸地殼 35 km', 82, 24, GOLD, 13); pill(x, '海洋地殼 7 km', 262, 24, SEA, 13); if(st > 1) for(let i = 0; i < 3; i++){ const q = (t * .12 + i / 3) % 1; arrow(x, 60 + q * 200, 182, 84 + q * 200, 182, 5, 'rgba(255,240,200,.9)'); } return; } put(x, I.earthcut, 112, 98, 184); tags(x, P, n, XYZ); }, false);
      await f.until(() => k.ready(I)); await findParts(k, f, P, ['最外面，像蛋殼一樣薄', '最厚的一層', '最裡面，密度最大'], XYZ, v => { n = v; }); await f.ask('沒人挖到過，怎麼知道？', '看地震波的變化', [['用望遠鏡看', '地底看不到光'], ['看地震波的變化']]); st = 1; await f.ask('哪一種地殼比較厚？', '大陸地殼', [['大陸地殼'], ['海洋地殼', '比比看左邊和右邊']]); await f.ask('哪一種密度比較大？', '海洋地殼', [['大陸地殼', '海洋是玄武岩，比較重'], ['海洋地殼']]); st = 2; await f.ask('板塊下面的軟流圈是？', '會慢慢流的固體', [['液態的岩漿海', '它是固體，只是比較軟'], ['會慢慢流的固體']]); k.win('地殼、地函、地核');
    }),

    'g9_k61-2': game('板塊一拉一擠，會變怎樣？', async (k, f) => {
      const I = k.images(E, ['plate0', 'plate-div', 'plate-conv', 'plate-trans']); let a = 'plate0', b = 'plate0', u = 1, mv = 0; const done = {};
      stage(k, [I], (x, dt, t) => { u = Math.min(1, u + dt / 1.8); const h = 162; if(u < 1) put(x, I[b], 170, 90, h, { alpha: 1 }); put(x, I[a], 170, 90, h, { alpha: ease(u) || .01, shadow: u === 1 }); const q = 8 + Math.sin(t * 4) * 3; if(mv === 1){ vec(x, 60, 178, 60 - 24 - q, 178, PUSH, '', 6); vec(x, 280, 178, 280 + 24 + q, 178, PUSH, '', 6); } if(mv === 2){ vec(x, 20, 178, 50 + q, 178, PUSH, '', 6); vec(x, 320, 178, 290 - q, 178, PUSH, '', 6); } if(mv === 3){ vec(x, 112, 56, 92 - q, 70.4 + q * .72, PUSH, '', 6); vec(x, 222, 78, 242 + q, 63.6 - q * .72, PUSH, '', 6); } if(mv) pill(x, ['', '張裂', '聚合', '錯動'][mv], 170, 180, INK, 15); });
      await f.until(() => k.ready(I)); const L = [['⬅➡ 往兩邊拉', 1, 'plate-div', '中間裂開，岩漿湧出'], ['➡⬅ 往中間擠', 2, 'plate-conv', '擠出高山，一邊往下插'], ['🔀 水平錯開', 3, 'plate-trans', '路和河都斷開了']], Q = { 1: ['冰島在這種交界，會？', '長出新地殼', [['長出新地殼'], ['擠出高山', '岩漿從裂縫湧上來']]], 2: ['哪裡是擠出來的山？', '臺灣', [['冰島', '那裡是往兩邊拉'], ['臺灣']]], 3: ['這種交界火山多嗎？', '很少', [['很少'], ['很多', '岩漿沒有路可以上來']]] };
      for(let i = 0; i < 3; i++){ const c = await choose(k, i ? '換一種試試' : '選一種方式推板塊', L.filter(l => !done[l[1]]).map(l => [l[0], l])); done[c[1]] = 1; b = 'plate0'; a = c[2]; u = 0; mv = c[1]; k.say(c[3], 'ok'); await f.until(() => u === 1); await f.wait(1500); await f.ask(...Q[c[1]]); }
      k.win('張裂、聚合、錯動');
    }),

    /* ===== 6-2 岩層的變動與地震 ===== */
    'g9_k62-1': game('地層被擠斷，哪邊往上？', async (k, f) => {
      const I = k.images(E, ['layers', 'field']); let m = '', u = 0; const go = async (s, t) => { m = s; u = 0; k.say(t); await f.until(() => u === 1); await f.wait(500); };
      stage(k, [I], (x, dt) => { u = Math.min(1, u + dt / 1.8); const q = ease(u), im = I.layers, { a, b, w, h } = BK, L = Math.hypot(BK.x1 - BK.x0, h), ux = (BK.x1 - BK.x0) / L, uy = h / L;
        if(m === 'slip'){ x.save(); x.beginPath(); x.rect(0, 0, W, H / 2); x.clip(); x.drawImage(I.field, -38 + q * 34, -22, W + 76, H + 44); x.restore(); x.save(); x.beginPath(); x.rect(0, H / 2, W, H / 2); x.clip(); x.drawImage(I.field, -38 - q * 34, -22, W + 76, H + 44); x.restore(); line(x, [[0, H / 2], [W, H / 2]], 'rgba(40,25,15,.8)', 3); vec(x, 60, 66, 118, 66, PUSH, '', 6); vec(x, 280, 130, 222, 130, PUSH, '', 6); pill(x, '從天上往下看', 272, 20, INK, 12); return; }
        const s = m === 'rev' ? -30 * q : m === 'nor' ? 30 * q : 0; if(m === 'fold' || !m) fold(x, im, m ? q : 0, a, b, w, h); else { const ho = m === 'rev' ? 8 * q : -8 * q; side(x, im, 0, ho, 0); side(x, im, 1, ux * s + ho, uy * s); line(x, [[BK.x0 + ho - ux * 26, b - uy * 26 + 4], [BK.x1 + ho + ux * 16, b + h + uy * 16]], '#2a1c12', 2.6); pill(x, '上盤', 252 + ux * s, 98 + uy * s, INK, 13); }
        if(m === 'fold' || m === 'rev'){ vec(x, 4, 98, 36, 98, PUSH, '', 7); vec(x, 336, 98, 304, 98, PUSH, '', 7); } if(m === 'nor'){ vec(x, 34, 98, 6, 98, PUSH, '', 7); vec(x, 306, 98, 334, 98, PUSH, '', 7); } });
      await f.until(() => k.ready(I)); await f.press('從兩邊慢慢擠地層', '➡⬅ 慢慢擠'); await go('fold', '地層彎起來了'); await f.ask('彎曲的地層，叫？', '褶皺', [['斷層', '它還沒有斷掉'], ['褶皺']]); await f.press('再用力一點', '➡⬅ 用力擠'); await go('rev', '斷掉了！'); await f.ask('被擠斷，上盤往哪邊？', '往上', [['往上'], ['往下', '看看右邊那一塊']]); await f.say('這是逆斷層，臺灣很多', 2100); await f.press('改成往兩邊拉', '⬅➡ 往外拉'); await go('nor', '又斷了！'); await f.ask('被拉斷，上盤往哪邊？', '往下', [['往上', '看看右邊那一塊'], ['往下']]); await f.say('這是正斷層', 1700); await f.press('最後，水平錯開', '🔀 錯開'); await go('slip', '馬路斷成兩截了'); await f.say('這是平移斷層', 1900); k.win('拉出正斷層，擠出逆斷層');
    }),

    'g9_k62-2': game('同一次地震，搖得一樣嗎？', async (k, f) => {
      const I = k.images(E, ['layers', 'house', 'duck']); let T = 9, big = 0, st = 0; const X = [64, 172, 286], F = [70, 158], LV = [['5 級', '3 級', '1 級'], ['7 級', '5 級', '3 級']], amp = [5, 2, .5];
      stage(k, [I], (x, dt, t) => { if(st){ put(x, I.duck, 170, 98, 170); return; } T += dt; const on = T < 3.4; x.drawImage(I.layers, 0, I.layers.height * .1, I.layers.width, I.layers.height * .8, 0, 96, W, 100); x.fillStyle = '#6fae58'; x.fillRect(0, 92, W, 7); if(on) for(let i = 0; i < 4; i++){ const r = (T - i * .28) * 130; if(r > 4 && r < 300){ x.save(); x.beginPath(); x.rect(0, 92, W, H); x.clip(); x.strokeStyle = 'rgba(255,240,120,' + clamp(1 - r / 290, 0, .9) + ')'; x.lineWidth = 4; x.beginPath(); x.arc(...F, r, 0, 7); x.stroke(); x.restore(); } }
        X.forEach((a, i) => { const d = Math.hypot(a - F[0], 92 - F[1]) / 130, z = on && T > d ? Math.sin(t * 42 + i) * amp[i] * (big ? 1.9 : 1) * clamp((3.4 - T) / 1.2, 0, 1) : 0; put(x, I.house, a + z, 60, 62, { rot: z * .012 }); if(T > 2.2 && T < 900) pill(x, '震度 ' + LV[big][i], a, 15, [HOT, GOLD, GREEN][i], 13); }); star(x, ...F, 11); pill(x, '震源', F[0] + 38, F[1] + 8, INK, 12); if(T < 900) pill(x, '規模 ' + (big ? '7' : '5'), 290, 176, SEA, 14); });
      T = 999; const sh = async b => { big = b; T = 0; k.say('搖起來了！'); await f.until(() => T > 3.4); await f.wait(300); }; await f.until(() => k.ready(I)); await f.press('地底的岩層突然斷裂', '⚡ 地震'); await sh(0); await f.ask('三個地方，什麼不一樣？', '震度', [['規模', '規模只有一個數字'], ['震度']]); await f.ask('哪裡搖得最厲害？', '靠近震央', [['靠近震央'], ['離得最遠', '比比三棟房子']]); await f.press('能量更大的地震', '⚡ 規模 7'); await sh(1); await f.ask('規模變大，各地震度？', '都變大', [['都不變', '5、3、1 變成多少？'], ['都變大']]); await f.ask('臺灣的板塊交界在哪？', '花東縱谷', [['花東縱谷'], ['臺北盆地', '在中央山脈的東邊']]); st = 1; await f.ask('搖晃時，先做什麼？', '趴下、掩護、穩住', [['馬上衝出去', '跑動時容易被砸到'], ['趴下、掩護、穩住']]); k.win('規模一個，震度各地不同');
    }),

    /* ===== 6-3 地球的歷史 ===== */
    'g9_k63-1': game('石頭裡的事，誰先發生？', async (k, f) => {
      const I = k.images(E, ['layers']), J = k.images(D, ['basalt']); let s = 4, to = 4, play = 0; const N = ['下面沉積', '擠壓褶皺', '岩脈侵入', '侵蝕削平', '上面沉積'], A = [2, 4, 0, 3, 1].map((n, i) => ({ s: N[n], want: 'z' + n, say: ['先有地層，才能變形', '水平的地層被擠彎', '岩脈切過彎的地層', '岩脈上端也被削平了', '最後才蓋上新地層'][n], no: '看看誰切過誰', x: 36 + i * 67, y: 182 }));
      const Z = N.map((_, i) => ({ id: 'z' + i, x: 282, y: 18 + i * 32, w: 104, h: 30, one: true })), a = 8, b = 10, w = 208, h = 150;
      const pat = () => { const c = document.createElement('canvas'); c.width = c.height = 60; c.getContext('2d').drawImage(J.basalt, J.basalt.width * .25, J.basalt.height * .25, J.basalt.width * .5, J.basalt.height * .5, 0, 0, 60, 60); return c; }; let P;
      stage(k, [I, J], (x, dt) => { if(play) s = Math.min(to, s + dt * .75); P = P || pat(); x.save(); rr(x, a, b, w, h, 8); x.clip(); x.fillStyle = '#cfe8f4'; x.fillRect(a, b, w, h); const fo = ease(clamp(s, 0, 1)), er = clamp(s - 2, 0, 1), cut = b + 52; // s：0 沉積 1 褶皺 2 侵入 3 侵蝕 4 再沉積
        x.save(); x.beginPath(); x.rect(a, mixN(b, cut, er), w, h); x.clip(); fold(x, I.layers, fo * 1.25, a - 34, b + 30, w + 68, h + 14, 1.3); if(s > 1){ const q = clamp(s - 1, 0, 1), top = mixN(b + h, b + 20, q); x.beginPath(); x.moveTo(a + 128, b + h); x.lineTo(a + 128 - (b + h - top) * .22, top); x.lineTo(a + 148 - (b + h - top) * .22, top); x.lineTo(a + 150, b + h); x.closePath(); x.fillStyle = '#35312f'; x.fill(); x.save(); x.clip(); for(let i = 0; i < 3; i++) for(let j = 0; j < 4; j++) x.drawImage(P, a + 80 + i * 40, b + j * 40, 40, 40); x.restore(); } x.restore();
        if(s > 2.5) line(x, [[a, cut], [a + 40, cut + 2], [a + 90, cut - 2], [a + 150, cut + 2], [a + w, cut]], '#3a281a', 2.5); if(s > 3){ const q = clamp(s - 3, 0, 1), hh = 44 * q; x.drawImage(I.layers, 0, 0, I.layers.width, I.layers.height * .4, a, cut - hh, w, hh); } x.restore(); if(!play){ Z.forEach((z, i) => { hole(x, z.x - 46, z.y - 14, 92, 28, z.full); if(!z.full) txt(x, i + 1, z.x, z.y, 14, 'rgba(59,42,30,.55)'); }); glide(A, dt); A.forEach(c => { const o = c.ok; x.font = ''; chipS(x, c.s, c.x, c.y, o); }); } else pill(x, N[Math.min(4, Math.floor(s + .02) + (s < 4 && s % 1 > .02 ? 1 : 0))], 280, 84, HOT, 14); });
      function chipS(x, s, px, py, ok){ x.save(); x.shadowColor = 'rgba(60,45,30,.35)'; x.shadowBlur = 4; x.shadowOffsetY = 2; x.fillStyle = ok ? GREEN : '#fff'; rr(x, px - 31, py - 12, 62, 24, 7); x.fill(); x.restore(); txt(x, s, px, py + .5, 13, ok ? '#fff' : INK); }
      await f.until(() => k.ready(I)); k.say('從最早排到最晚，拖到右邊'); await f.place(A, Z); await f.press('來看看對不對', '▶ 從頭播放'); play = 1; s = 0; to = 4; k.say('從最早開始'); await f.until(() => s === 4); await f.ask('沒翻轉的地層，哪層最老？', '最下面', [['最上面', '先沉積的在哪裡？'], ['最下面']]); await f.ask('岩脈和被它切過的地層？', '岩脈比較晚', [['岩脈比較晚'], ['岩脈比較早', '要先有地層才能切']]); k.win('下老上新，切人者晚');
    }),

    'g9_k63-2': game('山上有珊瑚化石，代表？', async (k, f) => {
      const I = k.images(E, ['trilobite', 'ammonite', 'trex', 'elephant', 'human', 'coral', 'fishfossil', 'leaffossil']), c = n => () => I[n];
      k.say('牠們活在哪個年代？'); await board(k, f, [I], M([[c('trex'), '恐龍', 'm', '恐龍是中生代的霸主', '比哺乳類早，比三葉蟲晚'], [c('trilobite'), '三葉蟲', 'p', '三葉蟲是最古老的', '牠比恐龍還要早'], [c('elephant'), '古象', 'c', '哺乳類在新生代興盛', '牠是哺乳類'], [c('ammonite'), '菊石', 'm', '菊石和恐龍同年代', '牠和恐龍同一個年代'], [c('human'), '人類', 'c', '人類最晚才出現', '我們是哺乳類']]), [['p', '古生代', INK], ['m', '中生代', GREEN], ['c', '新生代', SEA]].map(([id, s, q]) => ({ id, s, c: q, size: 2 })));
      k.say('這裡以前是海還是陸地？'); await board(k, f, [I], M([[c('coral'), '珊瑚', 's', '有珊瑚，以前是海', '珊瑚住在哪裡？'], [c('leaffossil'), '樹葉', 'l', '有樹葉，以前是陸地', '樹長在哪裡？'], [c('fishfossil'), '海魚', 's', '有海魚，以前是海', '魚住在哪裡？']]), [{ id: 's', s: '以前是海', size: 2, c: SEA }, { id: 'l', s: '以前是陸地', size: 2, c: GREEN }]);
      await f.ask('澎湖海底有古象，表示？', '以前是陸地', [['象會游泳', '冰河期海平面比較低'], ['以前是陸地']]); k.win('標準化石告訴我們年代');
    }),
  };
});
