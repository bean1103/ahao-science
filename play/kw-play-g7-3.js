/* 七上第三章的課本關鍵字小互動。畫法從 KW_PLAY.kit 來，要排在 kw-play-g8.js、kw-play-g7.js 後面載入。
   圖片在 kw-art/g7-3；試劑的顏色、酵素活性、氣泡數量、分子的移動都在這裡計算。 */
KW_PLAY.add(({ W, H, INK, clamp, rnd, dot, rr, txt, arrow, ring }) => {
  const { HOT, COLD, ease, mixN, ground, put, pill, glow, tinted, chip, hole, glide, game, scene, morph, pic, board, drop, sugar, spark, atom, water, flat } = KW_PLAY.kit;
  const D = 'g7-3', GREEN = '#3f8f3a', OK = '#2f9e5f';

  /* 圖上固定的位置（佔整張圖的比例），換圖時只改這裡 */
  const SLOT = { x: .502, y: .285, h: .215 };                 // 酵素凹槽：放進去的積木中心和高度
  const LEAF = { 表皮: [.5, .24], 葉肉: [.46, .4], 葉脈: [.2, .575], 氣孔: [.5, .82] };
  const TRACT = { 口腔: [.32, .196], 食道: [.517, .374], 胃: [.7, .557], 小腸: [.513, .755], 大腸: [.925, .74] };
  const COLON = [[.385, .73], [.35, .45], [.36, .24], [.51, .17], [.665, .22], [.67, .45], [.655, .62], [.52, .68], [.5, .88]];
  const LIQ = .3;                                         // 試管的液面（從上面算）

  const at = (im, cx, cy, h, p) => [cx + (p[0] - .5) * h * im.width / im.height, cy + (p[1] - .5) * h];
  // 每格都要先等圖好、鋪底：paint(x, dt, t)
  function stage(k, sets, paint, bare){ let t = 0; k.draw((x, dt) => { if(!sets.every(s => k.ready(s))) return; t += dt; if(!bare) ground(x); paint(x, dt, t); }); }
  const choose = (k, m, bs) => new Promise(r => { k.say(m); k.buttons(bs.map(([s, v]) => [s, () => { k.buttons([]); r(v); }])); });
  // 一段顏色的漸變：u 從 0 到 1
  const ramp = (cs, u) => { const q = clamp(u, 0, 1) * (cs.length - 1), i = Math.min(cs.length - 2, Math.floor(q)), f = q - i; return 'rgba(' + [0, 1, 2].map(j => Math.round(mixN(cs[i][j], cs[i + 1][j], f))).join(',') + ',' + mixN(cs[i][3], cs[i + 1][3], f).toFixed(2) + ')'; };
  const BENE = [[70, 150, 235, .5], [60, 170, 90, .6], [235, 200, 40, .7], [240, 130, 30, .8], [205, 50, 30, .85]], benedict = u => ramp(BENE, u);
  // 試管：把液面以下染色。顏色一樣就不重畫
  const TB = new Map(); function tubeAt(x, im, cx, cy, h, color){ put(x, im, cx, cy, h); if(!color) return; let c = TB.get(color); if(!c){ if(TB.size > 90) TB.clear(); c = tinted(im, (q, w, e) => { q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, w, e); q.clearRect(0, 0, w, e * LIQ); }); TB.set(color, c); } put(x, c, cx, cy, h, { shadow: false }); }
  // 一個畫面上點出一個一個構造
  async function findParts(k, f, names, notes, xy, n){
    for(const [i, s] of names.entries()){
      await new Promise(r => { k.say('點出' + s); k.tap((px, py) => { const p = xy(s); if(px > 232) return; if(Math.hypot(px - p[0], py - p[1]) < 25){ n(i + 1); k.tap(() => {}); r(); } else k.say('點別的地方找' + s, 'no'); }, names.map(xy)); }); await f.say(notes[i], 1700);
    }
  }
  function tags(x, names, n, xy){ const s = Math.min(43, 176 / names.length); names.forEach((m, i) => { const y = 32 + i * s, on = i < n; if(on){ const p = xy(m); x.strokeStyle = 'rgba(47,158,95,.85)'; x.lineWidth = 2; x.beginPath(); x.moveTo(242, y); x.lineTo(p[0], p[1]); x.stroke(); dot(x, p[0], p[1], 5, OK, '#fff'); } x.fillStyle = on ? OK : 'rgba(255,255,255,.85)'; rr(x, 242, y - 15, 90, 30, 9); x.fill(); txt(x, m, 287, y, 14, on ? '#fff' : INK); }); }
  // 酵素：gap 是兩半分開的距離，lift 是積木離凹槽多遠；b 為 0 就不畫積木
  function enzyme(x, I, cx, cy, h, lift, gap, b){
    put(x, I.enzyme, cx, cy, h); if(!b) return; const p = at(I.enzyme, cx, cy, h, [SLOT.x, SLOT.y]), im = I.block, bh = h * SLOT.h, bw = bh * im.width / im.height, y = p[1] - lift;
    if(gap < .5){ put(x, im, p[0], y, bh); return; }
    x.save(); x.globalAlpha = b; x.shadowColor = 'rgba(60,45,30,.3)'; x.shadowBlur = 6; x.shadowOffsetY = 3; x.drawImage(im, 0, 0, im.width / 2, im.height, p[0] - bw / 2 - gap, y - bh / 2, bw / 2, bh); x.drawImage(im, im.width / 2, 0, im.width / 2, im.height, p[0] + gap, y - bh / 2, bw / 2, bh); x.restore();
  }

  Object.assign(KW_PLAY.kit, { at, stage, choose, findParts, tags, ramp });

  return {
    /* ===== 3-1 食物中的養分 ===== */
    'g7_k31-1': game('哪些食物給你熱量？', async (k, f) => {
      const I = k.images(D, ['rice', 'egg', 'oil', 'bread', 'fish', 'butter']);
      k.say('分分看，主要是哪種養分？'); await board(k, f, [I], [['rice', '白飯', 'c', '白飯有很多澱粉', '它是主食，很多澱粉'], ['egg', '蛋', 'p', '蛋有很多蛋白質', '它能幫忙長肌肉'], ['oil', '橄欖油', 'f', '油就是脂質', '它滑滑油油的'], ['bread', '吐司', 'c', '吐司有很多澱粉', '它是麵粉做的'], ['fish', '魚排', 'p', '魚肉有很多蛋白質', '魚排是魚的肌肉'], ['butter', '奶油', 'f', '奶油主要是脂質', '它加熱會變成油']].map(([n, s, want, say, no]) => ({ im: () => I[n], s, want, say, no })),
        [{ id: 'c', s: '醣類', size: 2, c: HOT }, { id: 'p', s: '蛋白質', size: 2, c: GREEN }, { id: 'f', s: '脂質', size: 2, c: COLD }]);
      await f.ask('喝水可以得到熱量嗎？', '不可以', [['可以', '水沒有熱量'], ['不可以']]); await f.ask('皮膚下面的脂質有什麼用？', '保溫', [['保溫'], ['讓人變高', '想想北極熊的厚脂肪']]); k.win('醣類、蛋白質、脂質有熱量');
    }),

    'g7_k31-2': game('水手牙齦流血，缺什麼？', async (k, f) => {
      const I = k.images(D, ['lemon', 'rice', 'butter', 'carrot', 'milk']), J = k.images('g7-2', ['person']); let eat = '', u = 0;
      stage(k, [I, J], (x, dt) => { u = Math.min(1, u + dt * 2); put(x, J.person, 110, 98, 180); if(eat) put(x, I[eat], mixN(290, 214, ease(u)), 92, 84); pill(x, eat === 'lemon' ? '好多了！' : '牙齦流血', 240, 24, eat === 'lemon' ? GREEN : HOT, 14); });
      await f.say('幾個月沒吃新鮮蔬果', 2000, ''); for(let ok = false; !ok;){ eat = await choose(k, '給水手吃什麼？', [['白飯', 'rice'], ['檸檬', 'lemon'], ['奶油', 'butter']].filter(q => q[1] !== eat)); u = 0; ok = eat === 'lemon'; await f.say(ok ? '維生素 C 治好壞血病' : '牙齦還是一直流血', 2000, ok ? 'ok' : 'no'); }
      k.say('少了它會怎樣？拖過去補'); await board(k, f, [I], [['milk', '牛奶', 'b', '鈣讓骨頭和牙齒變硬', '牛奶有很多鈣'], ['lemon', '檸檬', 's', '維生素 C 在蔬果裡', '剛剛水手吃了它'], ['carrot', '紅蘿蔔', 'e', '維生素 A 保護眼睛', '它對眼睛很好']].map(([n, s, want, say, no]) => ({ im: () => I[n], s, want, say, no })), [['e', '晚上看不清'], ['s', '牙齦流血'], ['b', '骨頭不夠硬']].map(([id, s]) => ({ id, s, one: true })));
      await f.ask('維生素有熱量嗎？', '沒有', [['有', '它不能產生能量'], ['沒有']]); await f.ask('身體裡最多的是什麼？', '水', [['水'], ['礦物質', '大約占 70%']]); k.win('水、礦物質、維生素沒熱量');
    }),

    'g7_k31-3': game('滴碘液，誰會變藍黑色？', async (k, f) => {
      const I = k.images(D, ['potato', 'rice']), J = k.images('g8-5', ['b-water']), K = k.images('g8-6', ['dropper']), T = [['馬鈴薯', () => I.potato, 1, .47, .43, .3], ['清水', () => J['b-water'], 0, .5, .75], ['白飯', () => I.rice, 1, .5, .27, .21], ['葡萄糖水', () => J['b-water'], 0, .5, .75]], on = {}, col = {}; let cur = -1, u = 0;
      const paint = (i, s) => tinted(T[i][1](), (q, w, h) => { const g = q.createRadialGradient(w * T[i][3], h * T[i][4], 1, w * T[i][3], h * T[i][4], w * (T[i][5] || .36)); const c = s ? '22,24,58' : '176,108,24'; g.addColorStop(0, 'rgba(' + c + ',.95)'); g.addColorStop(.6, 'rgba(' + c + (s ? ',.85)' : ',.6)')); g.addColorStop(1, 'rgba(' + c + ',0)'); if(s){ q.fillStyle = g; q.fillRect(0, 0, w, h); } else { q.fillStyle = 'rgba(' + c + ',.42)'; q.fillRect(0, h * .36, w, h); } });
      stage(k, [I, J, K], (x, dt, t) => { u = Math.min(1, u + dt / 1.6); T.forEach((q, i) => { const a = 44 + i * 84; put(x, q[1](), a, 118, 66); if(on[i]){ col[i] = col[i] || paint(i, q[2]); put(x, col[i], a, 118, 66, { alpha: i === cur ? clamp((u - .3) / .5, 0, 1) : 1, shadow: false }); } else ring(x, a, 74, t + i, 8); txt(x, q[0], a, 172, 13); }); if(cur >= 0 && u < .75){ const a = 44 + cur * 84; put(x, K.dropper, a, 38, 72); if(u > .15) dot(x, a, mixN(76, 112, clamp((u - .15) / .2, 0, 1)), 3, '#9a5a12'); } });
      await new Promise(r => { k.say('點點看，四樣都滴碘液'); k.tap(px => { const i = clamp(Math.floor(px / 85), 0, 3); if(on[i] || (cur >= 0 && u < .8)) return; cur = i; u = 0; on[i] = 1; k.say('點下一個。' + (T[i][2] ? '這個變藍黑了！' : '這個還是黃褐色'), T[i][2] ? 'ok' : ''); if(Object.keys(on).length > 3){ k.tap(() => {}); r(); } }); }); await f.wait(2600);
      await f.ask('變藍黑色的，有什麼？', '澱粉', [['葡萄糖', '葡萄糖水沒有變色'], ['澱粉']]); await f.ask('為什麼清水也要滴？', '用來比較', [['用來比較'], ['讓水變好喝', '想想對照組']]); await f.ask('碘液測澱粉，要加熱嗎？', '不用', [['要', '剛剛有加熱嗎？'], ['不用']]); k.win('碘液遇到澱粉變藍黑色');
    }),

    'g7_k31-4': game('甜不甜，看顏色就知道？', async (k, f) => {
      const J = k.images('g8-5', ['tube', 'b-water']), N = ['清水', '澱粉水', '蘋果汁']; let st = 0, u = 0, v = 0, s = 0;
      stage(k, [J], (x, dt) => { if(st === 2) u = Math.min(1, u + dt / 4); s += (v - s) * Math.min(1, dt * 5);
        if(st < 3){ if(st === 2) put(x, J['b-water'], 170, 104, 176, { alpha: .9 }); N.forEach((n, i) => { const a = st === 2 ? 128 + i * 42 : 76 + i * 94; tubeAt(x, J.tube, a, st === 2 ? 100 : 90, st === 2 ? 130 : 150, st ? benedict(i === 2 ? u * .86 : 0) : i === 2 ? 'rgba(235,205,110,.45)' : null); if(st < 2) txt(x, n, a, 180, 14); }); if(st === 2){ N.forEach((n, i) => txt(x, n, [46, 46, 296][i], [78, 104, 92][i], 12)); [[70, 78, 122, 78], [74, 104, 164, 104], [270, 92, 218, 92]].forEach(q => arrow(x, ...q, 1.6, INK)); pill(x, '熱水', 170, 186, HOT, 12); } return; }
        tubeAt(x, J.tube, 92, 92, 164, benedict(s)); ['藍', '綠', '黃', '橘', '紅'].forEach((n, i) => { const a = 178 + i * 32, on = Math.round(s * 4) === i; x.save(); if(on){ x.shadowColor = 'rgba(40,30,20,.5)'; x.shadowBlur = 8; } dot(x, a, 86, on ? 16 : 12, benedict(i / 4).replace(/[\d.]+\)$/, '1)')); x.restore(); txt(x, n, a, 118, on ? 16 : 13); }); txt(x, '糖少', 178, 144, 12); txt(x, '糖多', 306, 144, 12); });
      await f.press('三支都加本氏液', '💧 加本氏液'); st = 1; await f.say('都是淡藍色', 1600, ''); await f.press('還看不出來，接著要？', '🔥 隔水加熱'); st = 2; k.say('看誰會變色'); await f.until(() => u === 1); await f.say('只有蘋果汁變色', 1900); st = 3;
      k.say('往右拉，糖加多一點'); k.slider(['沒有糖', '很多糖'], 0, n => { v = n / 100; }); await f.until(() => s > .96); v = 1; await f.say('糖最多，變成紅色', 1800); await f.ask('變成綠色，糖多還是少？', '少', [['少'], ['多', '綠色靠近藍色那邊']]); await f.ask('沒有加熱會變色嗎？', '不會', [['會', '剛剛加熱前是淡藍色'], ['不會']]); k.win('藍綠黃橘紅，糖越來越多');
    }),

    'g7_k31-5': game('餅乾和泡麵，誰比較鹹？', async (k, f) => {
      const I = k.images(D, ['cookie', 'noodle']); let n = 0, bar = 0;
      const lab = (x, a, rows) => { x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 1.2; rr(x, a - 52, 96, 104, 88, 4); x.fill(); x.stroke(); txt(x, '營養標示', a, 107, 11); rows.forEach((r, i) => { const y = 124 + i * 17; x.fillStyle = 'rgba(59,42,30,.25)'; x.fillRect(a - 48, y - 9, 96, .8); txt(x, r[0], a - 47, y, 11, INK, 'left'); txt(x, r[1], a + 47, y, 11, i === 3 ? HOT : INK, 'right'); }); };
      stage(k, [I], (x, dt) => { if(!n){ put(x, I.cookie, 92, 50, 62); put(x, I.noodle, 248, 50, 82); lab(x, 92, [['熱量', '150 大卡'], ['蛋白質', '2 公克'], ['脂肪', '7 公克'], ['鈉', '120 毫克']]); lab(x, 248, [['熱量', '450 大卡'], ['蛋白質', '9 公克'], ['脂肪', '20 公克'], ['鈉', '1800 毫克']]); return; }
        bar += (n * 1800 - bar) * Math.min(1, dt * 4); for(let i = 0; i < n; i++) put(x, I.noodle, 120 + i * 100, 52, 84); x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, 20, 118, 300, 30, 8); x.fill(); x.fillStyle = bar > 2400 ? HOT : '#e9a13c'; rr(x, 20, 118, bar / 4000 * 300, 30, 8); x.fill(); x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(200, 108); x.lineTo(200, 156); x.stroke(); txt(x, '一天上限 2400', 200, 168, 13); txt(x, '鈉 ' + Math.round(bar / 10) * 10 + ' 毫克', 80, 133, 13); });
      await f.ask('哪一個的鈉比較多？', '泡麵', [['餅乾', '看最下面那一行'], ['泡麵']]); await f.ask('1800 毫克是多少？', '1.8 公克', [['1.8 公克'], ['18 公克', '1000 毫克是 1 公克']]); n = 1; await f.say('一碗就快到上限了', 2000); await f.press('如果一天吃兩碗呢？', '🍜 再吃一碗'); n = 2; await f.say('超過上限了！', 2100, 'no');
      await f.ask('鈉吃太多，容易怎樣？', '血壓升高', [['長高', '鹽吃太多對血管不好'], ['血壓升高']]); await f.ask('鈉有熱量嗎？', '沒有', [['沒有'], ['有', '它是礦物質']]); k.win('看標示，算熱量也看鈉');
    }),

    'g7_k31-6': game('隔著一層膜，誰過得去？', async (k, f) => {
      const J = k.images('g8-5', ['b-water']), R = { a: 114, b: 237, c: 84, d: 170, m: 176 }; let run = 0, tint = ''; const T = {}; const S = [...Array(14)].map(() => ({ x: rnd(118, 168), y: rnd(90, 164), a: rnd(0, 6.3) })), L = [...Array(4)].map((_, i) => ({ x: 202 + (i % 2) * 12, y: 94 + i * 20, a: rnd(0, 6.3) }));
      stage(k, [J], (x, dt, t) => { put(x, J['b-water'], 172, 98, 188); if(run) run += dt;
        if(tint){ const im = J['b-water']; T[tint] = T[tint] || tinted(im, (q, w, h) => { const m = w / 2 + (R.m - 172) * h / 188, g = (c, a, b) => { q.fillStyle = c; q.fillRect(a, h * .36, b, h); }; if(tint === 'i'){ g('rgba(176,108,24,.4)', 0, m); g('rgba(22,24,58,.66)', m, w); } else g('rgba(240,120,30,.5)', 0, w); }); put(x, T[tint], 172, 98, 188, { shadow: false }); }
        x.strokeStyle = '#a9743a'; x.lineWidth = 3; x.setLineDash([7, 5]); x.beginPath(); x.moveTo(R.m, 62); x.lineTo(R.m, 180); x.stroke(); x.setLineDash([]); pill(x, '半透膜', R.m, 50, INK, 12);
        S.forEach(p => { p.a += rnd(-6, 6) * dt; if(run){ p.x += Math.cos(p.a) * 46 * dt; p.y += Math.sin(p.a) * 46 * dt; } if(p.x < R.a + 4 || p.x > R.b - 4) p.a = Math.PI - p.a; if(p.y < R.c || p.y > R.d) p.a = -p.a; p.x = clamp(p.x, R.a + 4, R.b - 4); p.y = clamp(p.y, R.c, R.d); sugar(x, p.x, p.y, 5); });
        L.forEach((p, i) => { const q = run ? Math.sin(t * 1.3 + i * 2) * 8 : 0, hit = q < -6 ? 1 : 0; for(let j = 0; j < 5; j++) sugar(x, p.x + q + j * 7 - 14 + hit, p.y + Math.sin(j * 1.4 + t) * 4, 5); });
        pill(x, '葡萄糖', 48, 96, INK, 13); pill(x, '澱粉', 292, 96, INK, 13); });
      await f.press('左邊葡萄糖，右邊澱粉', '⏩ 等一下'); run = .01; k.say('看誰穿過中間的膜'); await f.until(() => run > 8); await f.say('葡萄糖過去了，澱粉沒有', 2200);
      await f.ask('兩邊滴碘液，哪邊變藍黑？', '只有右邊', [['兩邊都會', '左邊有澱粉嗎？'], ['只有右邊']]); tint = 'i'; await f.say('右邊才有澱粉', 1900); await f.ask('兩邊用本氏液加熱呢？', '兩邊都變色', [['兩邊都變色'], ['只有左邊', '葡萄糖跑到哪裡了？']]); tint = 'b'; await f.say('兩邊都有葡萄糖', 1900); k.win('小分子能過，大分子過不去');
    }),

    /* ===== 3-2 酵素 ===== */
    'g7_k32-1': game('大東西怎麼變成小東西？', async (k, f) => {
      const I = k.images(D, ['enzyme', 'block']), B = { x: 282, y: 60, want: 'e', no: '放進上面的凹槽' }; let u = 0, go = 0;
      stage(k, [I], (x, dt) => { if(go) u = clamp(u + go * dt / 1.8, 0, 1); glide([B], dt); if(!go && !B.ok || B.ok && !go && u === 0){ enzyme(x, I, 150, 110, 150, 0, 0, 0); put(x, I.block, B.x, B.y, 32); } else enzyme(x, I, 150, 110, 150, Math.sin(Math.min(1, u) * 1.57) * 34, u * 52, 1); pill(x, '酵素', 150, 180, INK, 13); if(u > .9) pill(x, '兩個小分子', 276, 50, INK, 13); });
      k.say('把橘色積木放進酵素'); await f.place([B], [{ id: 'e', x: 150, y: 90, w: 130, h: 130, at: () => at(I.enzyme, 150, 110, 150, [SLOT.x, SLOT.y]) }]); go = 1; k.say('一塊變成兩塊了！', 'ok'); await f.until(() => u === 1); await f.wait(900); await f.ask('大分子變小分子，叫？', '分解', [['合成', '合成是小的變大'], ['分解']]);
      await f.press('反過來，把它接回去', '🧩 接起來'); go = -1; k.say('兩塊變回一塊', 'ok'); await f.until(() => u === 0); await f.wait(900); await f.ask('小分子變大分子，叫？', '合成', [['合成'], ['分解', '分解是大的變小']]); await f.ask('反應完，酵素變了嗎？', '沒有變', [['變小了', '看看紫色的球'], ['沒有變']]); k.win('酵素能加快代謝反應');
    }),

    'g7_k32-2': game('吃鳳梨，為什麼會咬舌頭？', async (k, f) => {
      const I = k.images(D, ['pineapple', 'jelly', 'jelly-melt', 'agar', 'enzyme', 'block', 'wedge']); let st = 0, u = 0;
      stage(k, [I], (x, dt) => { if(st === 1) u = Math.min(1, u + dt / 3.4);
        if(st < 2){ put(x, I.jelly, 92, 116, 78, { alpha: 1 - clamp((u - .3) * 1.8, 0, 1) }); if(u > .3) put(x, I['jelly-melt'], 92, 122, 66, { alpha: clamp((u - .3) * 1.8, 0, 1), shadow: false }); put(x, I.agar, 248, 116, 78); if(st){ const q = ease(clamp(u * 4, 0, 1)); put(x, I.pineapple, 92, mixN(20, 66, q) + u * 22, 50); put(x, I.pineapple, 248, mixN(20, 66, q), 50); } else put(x, I.pineapple, 170, 42, 58); txt(x, '吉利丁凍（蛋白質）', 92, 176, 13); txt(x, '洋菜凍（醣類）', 248, 176, 13); return; }
        enzyme(x, I, 104, 106, 150, 0, 0, st === 3 ? 1 : 0); if(st === 2){ put(x, I.block, 222, 100, 32); txt(x, '橘色', 222, 136, 13); } put(x, I.wedge, 294, 94, 46); txt(x, '綠色', 294, 136, 13); pill(x, '酵素', 104, 182, INK, 13); });
      await f.press('兩種凍都放鳳梨', '🍍 放上去'); st = 1; k.say('看看誰會融化'); await f.until(() => u === 1); await f.say('只有吉利丁凍融化了', 2200); await f.ask('鳳梨的酵素分解誰？', '蛋白質', [['醣類', '洋菜凍沒有變'], ['蛋白質']]); await f.ask('那舌頭為什麼會刺痛？', '表面蛋白質被分解', [['表面蛋白質被分解'], ['鳳梨有刺', '果肉沒有刺喔']]);
      st = 2; await f.ask('哪一塊放得進酵素？', '橘色', [['綠色', '形狀和凹槽不合'], ['橘色']]); st = 3; await f.say('形狀剛好才有作用', 1900); await f.ask('一種酵素只配一種，叫？', '專一性', [['專一性'], ['多樣性', '它只認得一種']]); k.win('被酵素作用的，叫受質');
    }),

    'g7_k32-3': game('一個酵素，能用幾次？', async (k, f) => {
      const I = k.images(D, ['enzyme', 'block']); let n = 0, u = 0, go = false, same = false;
      stage(k, [I], (x, dt) => { if(go) u = Math.min(1, u + dt / 1.9); const d = clamp(u * 2.2, 0, 1), s = clamp((u - .5) * 2, 0, 1); enzyme(x, I, 118, 108, 148, go ? s ? Math.sin(s * 1.57) * 44 : 80 * (1 - ease(d)) : 0, s * 56, go ? 1 - clamp((s - .7) * 3.3, 0, 1) * .99 : 0); const c = go && u < 1 ? n - 1 : n, bw = 30 * I.block.width / I.block.height; for(let i = 0; i < c * 2; i++){ const a = 224 + (i % 2) * 54 + (i % 2 ? 4 : 0), b = 46 + (i >> 1) * 42; x.drawImage(I.block, i % 2 ? I.block.width / 2 : 0, 0, I.block.width / 2, I.block.height, a, b - 15, bw / 2, 30); } txt(x, '分解了 ' + c + ' 塊', 268, 180, 14); pill(x, same ? '還是原來的酵素' : '酵素', 118, 182, INK, 13); });
      for(const m of ['放一塊進去', '同一個酵素，再放一塊', '還可以再用嗎？']){ await f.press(m, '🟧 放一塊'); n++; u = 0; go = true; k.say('分解中'); await f.until(() => u === 1); go = false; await f.say(['分成兩半了', '又分成兩半了', '還是可以用！'][n - 1], 1300); } same = true;
      await f.ask('酵素被用掉了嗎？', '沒有', [['用掉了', '看看紫色的球，還在'], ['沒有']]); await f.ask('身體需要很多酵素嗎？', '少量就夠', [['少量就夠'], ['越多越好', '它可以一直重複用']]); k.win('酵素不變，可以重複使用');
    }),

    'g7_k32-4': game('煎熟的蛋，能變回生蛋嗎？', async (k, f) => {
      const I = k.images(D, ['egg-raw', 'egg-fried']); let st = 0, u = 0, c = 0;
      stage(k, [I], (x, dt, t) => { if(st) u = Math.min(1, u + dt / 2.4); if(st > 1) c = Math.min(1, c + dt); if(st === 1 && u < 1) glow(x, 118, 104, 150, '255,120,40', .4 + Math.sin(t * 8) * .06); put(x, I['egg-raw'], 170, 94, 168); if(u) put(x, I['egg-fried'], 170, 94, 168, { alpha: ease(u), shadow: false }); if(c){ x.fillStyle = 'rgba(120,180,235,' + .26 * c + ')'; x.fillRect(0, 0, W, H); } pill(x, st > 1 ? '4℃' : u > .5 ? '很燙' : '生蛋', 300, 24, st > 1 ? COLD : u > .5 ? HOT : INK, 14); });
      await f.press('開火煎蛋', '🔥 開火'); st = 1; k.say('看蛋白的變化'); await f.until(() => u === 1); await f.say('蛋白變白、變硬了', 1900); await f.press('拿去冰，會變回來嗎？', '❄️ 放冰箱'); st = 2; await f.say('還是熟的，變不回來', 2200);
      await f.ask('蛋白主要是什麼養分？', '蛋白質', [['醣類', '想想它的名字'], ['蛋白質']]); await f.ask('酵素的主要成分是？', '蛋白質', [['蛋白質'], ['脂質', '和蛋白一樣喔']]); await f.ask('把酵素煮沸，會怎樣？', '永遠失去作用', [['變得更強', '想想煎熟的蛋'], ['永遠失去作用']]); k.win('酵素是蛋白質，怕高溫');
    }),

    'g7_k32-5': game('口水煮過，還能分解澱粉嗎？', async (k, f) => {
      const J = k.images('g8-5', ['b-ice', 'b-water', 'b-boil', 'tube']); let v = 0, T = 0; const act = c => c <= 37 ? .06 + .94 * Math.pow(c / 37, 1.7) : Math.max(0, 1 - Math.pow((c - 37) / 24, 1.4)), px = c => 176 + c * 1.46, py = a => 150 - a * 104;
      stage(k, [J], (x, dt) => { T += (v * 100 - T) * Math.min(1, dt * 5); const b = T < 12 ? 'b-ice' : T > 88 ? 'b-boil' : 'b-water'; put(x, J[b], 82, 104, 150); tubeAt(x, J.tube, 82, 84, 132, benedict(act(T) * .9)); pill(x, Math.round(T) + '℃', 82, 186, T > 60 ? HOT : T < 20 ? COLD : GREEN, 14);
        x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, 164, 12, 170, 172, 10); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.6; x.beginPath(); x.moveTo(176, 36); x.lineTo(176, 150); x.lineTo(326, 150); x.stroke(); txt(x, '酵素活性', 180, 26, 12, INK, 'left'); txt(x, '溫度', 318, 176, 12); [0, 37, 100].forEach(c => txt(x, c + '', px(c), 162, 11)); x.strokeStyle = HOT; x.lineWidth = 2.6; x.beginPath(); for(let c = 0; c <= 100; c += 2) x.lineTo(px(c), py(act(c))); x.stroke(); dot(x, px(T), py(act(T)), 6, HOT, '#fff'); });
      k.say('拉一拉，哪裡分解最快？'); k.slider(['冰水', '沸水'], 0, n => { v = n / 100; }); let n = 0; await f.until(() => (n = Math.abs(T - 37) < 5 ? n + 1 : 0) > 3); v = .37; await f.say('37℃ 最快，就是體溫', 2200); k.say('再拉到最燙看看'); k.slider(['冰水', '沸水'], 37, n => { v = n / 100; }); await f.until(() => T > 92); v = 1; await f.say('還是藍色，完全沒作用', 2200);
      await f.ask('煮沸後放涼，會恢復嗎？', '不會', [['會', '蛋白質已經變質了'], ['不會']]); await f.ask('冰過再回溫，會恢復嗎？', '會', [['會'], ['不會', '低溫只是變慢']]); await f.ask('罐頭鳳梨會咬舌頭嗎？', '不會', [['會', '罐頭用高溫殺菌過'], ['不會']]); k.win('太冷變慢，太燙就壞掉');
    }),

    'g7_k32-6': game('口水吞進胃，還有用嗎？', async (k, f) => {
      const I = k.images('g7-2', ['stomach']), A = [{ s: '唾液', x: 70, y: 166, want: 'n', say: '口腔接近中性', no: '口腔不酸也不鹼' }, { s: '胃液', x: 170, y: 166, want: 'a', say: '胃裡面很酸', no: '胃裡有鹽酸' }, { s: '胰液', x: 270, y: 166, want: 'b', say: '小腸裡是鹼性', no: '它流進小腸，偏鹼' }], Z = [['a', '酸性', 62], ['n', '中性', 170], ['b', '鹼性', 278]].map(([id, s, x]) => ({ id, s, x, y: 86, w: 92, h: 56, at: () => [x, 86] })); let st = 0, u = 0;
      stage(k, [I], (x, dt) => { if(!st){ const g = x.createLinearGradient(16, 0, 324, 0); g.addColorStop(0, '#e2543e'); g.addColorStop(.5, '#7cc06a'); g.addColorStop(1, '#4a67c8'); x.fillStyle = g; rr(x, 16, 20, 308, 20, 10); x.fill(); Z.forEach(z => { txt(x, z.s, z.x, 30, 14, '#fff'); hole(x, z.x - z.w / 2, z.y - z.h / 2, z.w, z.h, z.full); }); glide(A, dt); A.forEach(a => chip(x, a.s, a.x, a.y, a.ok ? OK : undefined)); return; }
        u = Math.min(1, u + dt / 2.4); put(x, I.stomach, 190, 98, 178); const q = ease(u), a = mixN(60, 196, q), b = mixN(20, 104, q); chip(x, '唾液', a, b, u > .7 ? '#9a9088' : OK); if(u > .8) pill(x, '失去作用', 196, 140, HOT, 13); });
      k.say('它們在哪種環境工作？'); await f.place(A, Z); await f.press('把口水吞下去', '👄 吞下去'); st = 1; k.say('唾液進到胃裡'); await f.until(() => u === 1); await f.say('太酸了，唾液沒用了', 2100);
      await f.ask('胃的酵素喜歡什麼環境？', '酸性', [['酸性'], ['鹼性', '胃裡有鹽酸']]); await f.ask('小腸的酵素呢？', '鹼性', [['酸性', '那是胃'], ['鹼性']]); k.win('酵素各有適合的酸鹼性');
    }),

    /* ===== 3-3 植物如何製造養分 ===== */
    'g7_k33-1': game('葉子裡面，誰在做養分？', async (k, f) => {
      const I = k.images(D, ['leafcut']), P = ['表皮', '葉肉', '葉脈', '氣孔']; let n = 0; const xy = s => [LEAF[s][0] * W, LEAF[s][1] * H];
      stage(k, [I], x => { scene(x, I.leafcut); tags(x, P, n, xy); }, true); await f.until(() => k.ready(I)); await findParts(k, f, P, ['透明又緊密，保護葉片', '葉綠體最多，製造養分', '運送水分和養分', '氣體進出的門'], xy, v => { n = v; });
      await f.ask('誰沒有葉綠體？', '表皮細胞', [['葉肉細胞', '它是綠色的'], ['表皮細胞']]); await f.ask('最上面的角質層做什麼？', '減少水分散失', [['減少水分散失'], ['製造養分', '它是一層蠟']]); await f.ask('誰控制氣孔開關？', '保衛細胞', [['葉脈', '葉脈負責運送'], ['保衛細胞']]); k.win('葉肉是製造養分的主場');
    }),

    'g7_k33-2': game('植物用什麼做出糖？', async (k, f) => {
      const I = k.images(D, ['leafcut']); let st = 0, u = 0; const A = [{ n: '水', x: 60, y: 164, want: 'l' }, { n: 'CO₂', x: 170, y: 164, want: 'l' }, { n: '陽光', x: 280, y: 164, want: 'l' }]; A.forEach(a => { a.no = '拖到綠色的葉肉'; a.say = { 水: '水從根部送上來', 'CO₂': '二氧化碳從氣孔進來', 陽光: '葉綠素吸收光能' }[a.n]; });
      const one = (x, a) => { if(a.n === '水') water(x, a.x, a.y - 4, 10); else if(a.n === 'CO₂'){ atom(x, 'O', a.x - 15, a.y - 2, 9); atom(x, 'O', a.x + 15, a.y - 2, 9); atom(x, 'C', a.x, a.y - 2, 9); } else spark(x, a.x, a.y - 2, 15); };
      stage(k, [I], (x, dt) => { scene(x, I.leafcut); if(st) u = Math.min(1, u + dt / 2.4); if(!st){ hole(x, 98, 50, 206, 58, false); txt(x, '葉綠體', 200, 60, 12); } glide(A, dt); if(!st || u < .4) A.forEach(a => { if(!a.ok && !st){ x.fillStyle = 'rgba(255,255,255,.88)'; rr(x, a.x - 36, a.y - 24, 72, 50, 10); x.fill(); txt(x, a.n, a.x, a.y + 18, 12); } x.globalAlpha = st ? 1 - u * 2.5 : 1; one(x, a); x.globalAlpha = 1; });
        if(st && u > .35){ const q = ease((u - .35) / .65); for(let i = 0; i < 3; i++) sugar(x, mixN(170, 140 + i * 30, q), mixN(84, 82, q), 13); for(let i = 0; i < 2; i++){ const a = mixN(170, 160 + i * 34, q), b = mixN(84, 176, q); atom(x, 'O', a - 7, b, 8); atom(x, 'O', a + 7, b, 8); } if(q > .8){ pill(x, '葡萄糖', 170, 110, INK, 13); pill(x, '氧氣', 244, 176, INK, 13); } } }, true);
      k.say('把三樣材料拖進葉肉'); await f.place(A, [{ id: 'l', x: 170, y: 84, w: 220, h: 72, at: i => [136 + i * 64, 88] }]); await f.press('材料到齊了', '☀️ 開始做'); st = 1; k.say('變成葡萄糖和氧氣！', 'ok'); await f.until(() => u === 1); await f.wait(1700);
      await f.ask('氧氣從哪裡離開？', '氣孔', [['葉脈', '葉脈送水和養分'], ['氣孔']]); await f.ask('水是誰吸進來的？', '根', [['根'], ['氣孔', '氣孔進來的是氣體']]); await f.ask('光能變成了什麼？', '化學能，存在糖裡', [['聲音', '想想葡萄糖能做什麼'], ['化學能，存在糖裡']]); k.win('水＋CO₂＋光，做出糖和氧');
    }),

    'g7_k33-3': game('葉子蓋住，還會有澱粉嗎？', async (k, f) => {
      const I = k.images(D, ['foil', 'pale', 'iodine']), J = k.images('g8-5', ['b-boil']); let st = 0, u = 0, green;
      stage(k, [I, J], (x, dt) => { u = Math.min(1, u + dt / 2); green = green || tinted(J['b-boil'], (q, w, h) => { q.fillStyle = 'rgba(50,140,50,.5)'; q.fillRect(0, h * .34, w, h); });
        if(st === 1) glow(x, 300, 10, 190, '255,214,90', .9 * u); if(st < 2) put(x, I.foil, 170, 98, 160); else if(st === 2){ put(x, J['b-boil'], 170, 98, 180); txt(x, '沸水，把葉子煮軟', 170, 186, 12); } else if(st === 3){ put(x, J['b-boil'], 92, 98, 150); put(x, green, 92, 98, 150, { alpha: u, shadow: false }); put(x, I.pale, 246, 98, 104, { alpha: u }); txt(x, '酒精變綠', 92, 184, 13); txt(x, '葉子變白', 246, 184, 13); } else { put(x, I.pale, 170, 98, 160); if(st > 4) put(x, I.iodine, 170, 98, 160, { alpha: ease(u), shadow: false }); } });
      const go = s => { st = s; u = 0; };
      await f.ask('為什麼包一條鋁箔？', '擋住光', [['擋住光'], ['讓葉子涼快', '鋁箔不透光']]); await f.press('其他條件都一樣', '☀️ 曬一天'); go(1); await f.say('只有中間照不到光', 2000); await f.press('拿掉鋁箔，先煮軟', '♨️ 放進沸水'); go(2); await f.say('葉子變軟了', 1900);
      await f.ask('酒精怎麼加熱才安全？', '隔水加熱', [['直接用火燒', '酒精很容易著火'], ['隔水加熱']]); go(3); await f.say('葉綠素溶到酒精裡了', 2300); go(4); await f.press('用熱水洗一洗，再來？', '💧 滴碘液'); go(5); k.say('看哪裡變藍黑色'); await f.wait(2600);
      await f.ask('哪裡有澱粉？', '照到光的地方', [['包鋁箔的地方', '那裡還是黃褐色'], ['照到光的地方']]); await f.ask('這個實驗證明需要什麼？', '光', [['光'], ['鋁箔', '兩個地方差在哪裡？']]); k.win('有光，才能做出養分');
    }),

    'g7_k33-4': game('光越強，水草越會冒泡？', async (k, f) => {
      const I = k.images(D, ['elodea']); let v = 0, s = 0, acc = 0; const B = [], rate = q => Math.round(40 * (1 - Math.exp(-2.6 * q)) / (1 - Math.exp(-2.6)));
      stage(k, [I], (x, dt) => { s += (v - s) * Math.min(1, dt * 5); x.fillStyle = 'rgba(30,26,50,' + .42 * (1 - s) + ')'; x.fillRect(0, 0, W, H); glow(x, 20, 30, 190, '255,220,110', s * .95); put(x, I.elodea, 112, 100, 180); acc += rate(s) * dt * .28; while(acc > 1){ acc--; const q = Math.random(); B.push({ x: mixN(80, 146, q), y: mixN(156, 74, q), r: rnd(1.6, 3.4) }); } for(let i = B.length; i--;){ const b = B[i]; b.y -= 42 * dt; if(b.y < 66){ B.splice(i, 1); continue; } dot(x, b.x + Math.sin(b.y / 7) * 2, b.y, b.r, 'rgba(255,255,255,.85)', '#6aa9c8'); }
        x.fillStyle = 'rgba(255,255,255,.92)'; rr(x, 206, 14, 126, 168, 10); x.fill(); txt(x, '每分鐘氣泡', 269, 28, 12); x.strokeStyle = INK; x.lineWidth = 1.5; x.beginPath(); x.moveTo(220, 42); x.lineTo(220, 150); x.lineTo(322, 150); x.stroke(); txt(x, '光的強度', 290, 166, 12); x.strokeStyle = HOT; x.lineWidth = 2.6; x.beginPath(); for(let q = 0; q <= s; q += .02) x.lineTo(222 + q * 96, 150 - rate(q) * 2.4); x.stroke(); dot(x, 222 + s * 96, 150 - rate(s) * 2.4, 5, HOT, '#fff'); txt(x, rate(s) + ' 個', clamp(222 + s * 96, 240, 306), 150 - rate(s) * 2.4 - 13, 13, HOT); });
      k.say('往右拉，把燈調亮'); k.slider(['🌙 暗', '亮 ☀️'], 0, n => { v = n / 100; }); await f.until(() => s > .95); v = 1; await f.say('光越強，氣泡越多', 2100); await f.ask('這些氣泡是什麼？', '氧氣', [['二氧化碳', '它是光合作用的材料'], ['氧氣']]);
      await f.ask('把葉子的氣孔都堵住？', '不能做出養分', [['不能做出養分'], ['做得更快', '二氧化碳進不去了']]); await f.ask('太熱也會變慢，因為？', '酵素壞掉', [['光變少了', '想想煎熟的蛋'], ['酵素壞掉']]); k.win('光、CO₂、水和溫度都重要');
    }),

    'g7_k33-5': game('大樹變重，是吃土嗎？', async (k, f) => {
      const I = k.images(D, ['willow0', 'willow1', 'jar0', 'jar1']); let st = 0, v = 0, u = 0, m = 0;
      stage(k, [I], (x, dt) => { u += (v - u) * Math.min(1, dt * 5); if(st > 1) m = Math.min(1, m + dt); if(!st){ put(x, I.willow0, 106, 142, 95, { alpha: 1 - ease(u) * .999 }); if(u > .01) put(x, I.willow1, 106, 98, 182, { alpha: ease(u), shadow: false }); pill(x, '第 ' + Math.round(u * 5) + ' 年', 262, 28, INK, 14); x.fillStyle = 'rgba(255,255,255,.92)'; rr(x, 200, 56, 124, 88, 10); x.fill(); txt(x, '樹變重', 262, 72, 13); txt(x, '＋' + Math.round(u * 76) + ' 公斤', 262, 90, 16, GREEN); txt(x, '土變少', 262, 112, 13); txt(x, '－' + (u * .1).toFixed(1) + ' 公斤', 262, 130, 16, HOT); return; }
        put(x, I.jar0, 170, 98, 180, { alpha: 1 - m * .999 }); if(m) put(x, I.jar1, 170, 98, 180, { alpha: m, shadow: false }); });
      await f.say('把小柳樹種在桶子裡', 1700, ''); k.say('往右拉，只澆水過 5 年'); k.slider(['第 0 年', '第 5 年'], 0, n => { v = n / 100; }); await f.until(() => u > .96); v = 1; await f.say('樹重很多，土幾乎沒少', 2300); await f.ask('樹變重，是因為吃土嗎？', '不是', [['是', '土只少了 0.1 公斤'], ['不是']]);
      st = 1; await f.press('罩子裡的老鼠快沒氣了', '🌿 放進薄荷'); st = 2; await f.say('老鼠又有精神了！', 2100); await f.ask('薄荷放出了什麼？', '氧氣', [['氧氣'], ['食物', '老鼠需要呼吸']]); await f.ask('把罩子放在暗暗的地方？', '老鼠一樣會沒氣', [['老鼠一樣有精神', '植物需要光才行'], ['老鼠一樣會沒氣']]); k.win('科學家接力，找出光合作用');
    }),

    /* ===== 3-4 人體如何獲得養分 ===== */
    'g7_k34-1': game('麵包、魚、油，誰先被消化？', async (k, f) => {
      const I = k.images(D, ['bread', 'fish', 'oil']); let v = 0, u = 0; const sm = (q, a, b) => ease(clamp((q - a) / (b - a), 0, 1)), L = [['bread', '澱粉', q => 1 - sm(q, .02, .2) * .35 - sm(q, .68, .96) * .65], ['fish', '蛋白質', q => 1 - sm(q, .4, .6) * .45 - sm(q, .68, .96) * .55], ['oil', '脂質', q => 1 - sm(q, .68, .96)]], P = ['口腔', '食道', '胃', '小腸'];
      stage(k, [I], (x, dt) => { u += (v - u) * Math.min(1, dt * 5); const i = Math.min(3, u < .22 ? 0 : u < .4 ? 1 : u < .66 ? 2 : 3); P.forEach((s, j) => { const a = 46 + j * 83; x.fillStyle = i === j ? OK : 'rgba(255,255,255,.8)'; rr(x, a - 37, 8, 74, 26, 13); x.fill(); txt(x, s, a, 21, 14, i === j ? '#fff' : INK); if(j < 3) arrow(x, a + 38, 21, a + 45, 21, 2, INK); });
        L.forEach(([n, s, fn], j) => { const y = 68 + j * 46, q = fn(u); put(x, I[n], 32, y, { oil: 44, fish: 28 }[n] || 36); txt(x, s, 84, y, 13); x.fillStyle = 'rgba(255,255,255,.85)'; rr(x, 112, y - 10, 170, 20, 10); x.fill(); if(q > .01){ x.fillStyle = [HOT, GREEN, '#e0a020'][j]; rr(x, 112, y - 10, Math.max(8, 170 * q), 20, 8); x.fill(); } txt(x, Math.round(q * 100) + '%', 310, y, 13); }); });
      k.say('往右拉，跟著食物往下走'); k.slider(['口腔', '小腸'], 0, n => { v = n / 100; }); await f.until(() => u > .97); v = 1; await f.say('到了小腸，全部分解完', 2000);
      await f.ask('澱粉從哪裡開始分解？', '口腔', [['胃', '往回拉想想，它最先變少'], ['口腔']]); await f.ask('蛋白質從哪裡開始？', '胃', [['胃'], ['小腸', '它在小腸前就變少了']]); await f.ask('脂質從哪裡開始？', '小腸', [['口腔', '油一直到最後才變少'], ['小腸']]); await f.ask('蛋白質最後變成？', '胺基酸', [['胺基酸'], ['葡萄糖', '那是澱粉變的']]); k.win('大分子變小，才能吸收');
    }),

    'g7_k34-2': game('食物吞下去，走哪條路？', async (k, f) => {
      const I = k.images(D, ['tract']), P = ['口腔', '食道', '胃', '小腸', '大腸']; let n = 0, b = null; const xy = s => at(I.tract, 112, 98, 190, TRACT[s]);
      stage(k, [I], (x, dt) => { put(x, I.tract, 112, 98, 190); tags(x, P, n, xy); if(n){ const p = xy(P[n - 1]); b = b || p; b = [b[0] + (p[0] - b[0]) * Math.min(1, dt * 4), b[1] + (p[1] - b[1]) * Math.min(1, dt * 4)]; dot(x, b[0], b[1], 8, '#c98a3c', '#fff'); } }); await f.until(() => k.ready(I));
      await findParts(k, f, P, ['牙齒磨碎，舌頭攪拌', '肌肉一縮一縮往下推', '像袋子，攪成粥狀', '最長，消化又吸收', '吸收剩下的水分'], xy, v => { n = v; });
      await f.ask('管壁推食物的運動，叫？', '蠕動', [['抖動', '像蟲子爬的樣子'], ['蠕動']]); await f.ask('食物會經過肝臟嗎？', '不會', [['不會'], ['會', '肝臟只送消化液進來']]); k.win('口、食道、胃、小腸、大腸');
    }),

    'g7_k34-3': game('哪種消化液最厲害？', async (k, f) => {
      const I = k.images(D, ['glands', 'rice', 'fish', 'oil']), L = [['唾液', [1, 0, 0], '只能分解澱粉'], ['胃液', [0, 1, 0], '只能分解蛋白質'], ['膽汁', [0, 0, 2], '只把油打散成小油滴'], ['腸液', [1, 1, 0], '分解醣類和蛋白質'], ['胰液', [1, 1, 1], '三種都能分解！']], F = ['rice', 'fish', 'oil'], N = ['澱粉', '蛋白質', '脂質']; const seen = []; let show = 0;
      stage(k, [I], x => { if(show){ put(x, I.glands, 170, 98, 184); return; } x.fillStyle = 'rgba(255,255,255,.85)'; rr(x, 8, 6, 324, 184, 10); x.fill(); F.forEach((n, i) => { put(x, I[n], 128 + i * 76, 28, n === 'oil' ? 38 : 30); txt(x, N[i], 128 + i * 76, 56, 12); }); L.forEach(([s, q], j) => { const y = 78 + j * 23, on = seen.includes(j); x.fillStyle = 'rgba(59,42,30,.15)'; x.fillRect(16, y - 12, 308, 1); txt(x, s, 46, y, 14, on ? INK : 'rgba(59,42,30,.35)'); if(on) q.forEach((v, i) => { const a = 128 + i * 76; if(v === 1){ dot(x, a, y, 8, OK); txt(x, '✓', a, y, 12, '#fff'); } else if(v === 2) txt(x, '打散', a, y, 13, '#b5761c'); else txt(x, '－', a, y, 13, '#b8ada0'); }); }); });
      while(seen.length < 5){ const i = await choose(k, seen.length ? '再試一種' : '選一種消化液試試', L.map((q, i) => [q[0], i]).filter(q => !seen.includes(q[1])).slice(0, 3)); seen.push(i); await f.say(L[i][2], 1700, ''); }
      await f.ask('哪一種能分解三種？', '胰液', [['膽汁', '它只有打散脂質'], ['胰液']]); show = 1; await f.ask('膽汁是誰製造的？', '肝臟', [['肝臟'], ['綠色的膽囊', '膽囊只是存放它']]); await f.ask('膽汁有酵素嗎？', '沒有', [['有', '它只把油打散'], ['沒有']]); k.win('胰液最厲害，三種都行');
    }),

    'g7_k34-4': game('小腸裡面，為什麼毛毛的？', async (k, f) => {
      const I = k.images(D, ['flat', 'villi']); let mode = '', t0 = 0, n = 0; const res = {}, P = [];
      stage(k, [I], (x, dt, t) => { scene(x, mode === 'villi' ? I.villi : I.flat); if(mode && t0 > 0){ t0 -= dt; if(P.length < 46) P.push({ x: rnd(10, 330), y: rnd(-20, 30), w: rnd(0, 6) }); P.forEach(p => { if(p.in != null){ p.in += dt; } else { p.y += 44 * dt; p.x += 26 * dt; const top = mode === 'villi' ? 64 + 58 * Math.abs(Math.sin((p.x - 19) * Math.PI / 51)) : 118, good = mode === 'villi' ? .8 : .022; if(p.y > top){ if(Math.random() < good * dt * 9){ p.in = 0; n++; } else p.y = top; } if(p.x > 346){ p.x = -6; } } }); res[mode] = n; }
        P.forEach(p => { if(p.in != null){ if(t0 <= 0) p.in += dt; x.globalAlpha = Math.max(0, 1 - p.in * 1.5); } sugar(x, p.x, p.y + (p.in ? p.in * 30 : 0), 5); x.globalAlpha = 1; }); [['flat', '平平的', 64], ['villi', '有絨毛', 276]].forEach(([m, s, a]) => { if(res[m] != null) pill(x, s + ' ' + res[m] + ' 個', a, 18, m === 'villi' ? GREEN : INK, 13); }); }, true);
      const run = async (m, s) => { await f.press(s, '🍚 食物流過'); mode = m; n = 0; P.length = 0; t0 = 5; k.say('數數看，吸收了幾個糖'); await f.until(() => t0 <= 0); }; await run('flat', '如果內壁是平的'); await f.say('只吸收了一點點', 1600, ''); mode = ''; P.length = 0; await f.wait(300); await run('villi', '換成有絨毛的小腸'); await f.say('吸收得多很多！', 2000);
      await f.ask('絨毛增加了什麼？', '吸收的面積', [['食物的味道', '比比平的和凸的'], ['吸收的面積']]); await f.ask('養分進到絨毛的哪裡？', '微血管', [['微血管'], ['骨頭', '看看裡面紅紅的線']]); k.win('小腸絨毛讓吸收更多');
    }),

    'g7_k34-5': game('便便為什麼是一條一條的？', async (k, f) => {
      const I = k.images('g7-6', ['o-colon']); let v = 0, u = 0;
      stage(k, [I], (x, dt, t) => { scene(x, I['o-colon']); u += (v - u) * Math.min(1, dt * 5); const q = u * (COLON.length - 1), i = Math.min(COLON.length - 2, Math.floor(q)), a = mixN(COLON[i][0], COLON[i + 1][0], q - i) * W, b = mixN(COLON[i][1], COLON[i + 1][1], q - i) * H; if(u < .97) for(let j = 0; j < 6; j++){ const r = (t * .7 + j / 6) % 1, g = j * 1.05; x.globalAlpha = (1 - r) * (1 - u * .8); drop(x, a + Math.cos(g) * (12 + r * 26), b + Math.sin(g) * (12 + r * 26), 3); } x.globalAlpha = 1; x.save(); x.shadowColor = 'rgba(50,30,10,.4)'; x.shadowBlur = 5; x.shadowOffsetY = 3; const r = mixN(13, 9, u); dot(x, a, b, r, ramp([[214, 176, 96, .9], [150, 96, 44, 1], [110, 66, 28, 1]], u), 'rgba(255,255,255,.7)'); x.restore(); dot(x, a - r * .3, b - r * .3, r * .25, 'rgba(255,255,255,.5)'); pill(x, '水分 ' + Math.round(mixN(90, 70, u)) + '%', 292, 22, COLD, 13); }, true);
      k.say('往右拉，讓殘渣走過大腸'); k.slider(['剛進來', '要出去'], 0, n => { v = n / 100; }); await f.until(() => u > .96); v = 1; await f.say('水被吸走，變成固體', 2100);
      await f.ask('大腸主要吸收什麼？', '剩下的水分', [['剩下的水分'], ['全部的養分', '小腸已經吸收養分了']]); await f.ask('水分吸收太少，會？', '拉肚子', [['便秘', '水太多會怎樣？'], ['拉肚子']]); await f.ask('把糞便排出來，叫？', '排遺', [['排遺'], ['排泄', '排泄是排出代謝廢物']]); k.win('大腸吸水，形成糞便');
    }),

    'g7_k34-6': game('喝牛奶會拉肚子，怎麼辦？', async (k, f) => {
      const I = k.images(D, ['milk', 'yogurt', 'hpylori']), J = k.images('g7-2', ['person', 'stomach']); let st = 0, d = '', u = 0, kill = 0;
      stage(k, [I, J], (x, dt, t) => { u = Math.min(1, u + dt * 1.6); if(!st){ put(x, J.person, 110, 98, 182); if(d) put(x, I[d], mixN(292, 218, ease(u)), 96, 104); if(d && u > .9){ const bad = d === 'milk'; pill(x, bad ? '肚子咕嚕咕嚕' : '很舒服', 226, 24, bad ? HOT : GREEN, 14); if(bad) for(let i = 0; i < 2; i++) ring(x, 110, 92, t + i * .4, 14); } return; }
        put(x, J.stomach, 170, 98, 180); if(kill) kill = Math.min(1, kill + dt / 1.8); const s = at(J.stomach, 170, 98, 180, [.62, .7]); glow(x, s[0], s[1], 40, '220,40,30', .6 * (1 - kill)); for(let i = 0; i < 5; i++){ const a = s[0] + Math.cos(i * 1.3) * 32 + Math.sin(t * 2 + i) * 4, b = s[1] + Math.sin(i * 1.3) * 22; put(x, I.hpylori, a, b, 26, { rot: Math.sin(t + i) * .4, alpha: 1 - kill }); } });
      d = await choose(k, '他缺少分解乳糖的酵素', [['🥛 喝牛奶', 'milk']]); u = 0; await f.say('乳糖沒分解，肚子不舒服', 2300, 'no'); d = await choose(k, '換成什麼比較好？', [['🥤 喝優酪乳', 'yogurt']]); u = 0; await f.say('好多了！', 1800); await f.ask('優酪乳的乳糖去哪了？', '被乳酸菌分解', [['倒掉了', '優酪乳是發酵做的'], ['被乳酸菌分解']]);
      st = 1; await f.ask('胃潰瘍，常常是誰害的？', '細菌', [['細菌'], ['喝太多水', '看看胃裡面有誰']]); await f.press('幽門螺旋桿菌在破壞胃', '💊 吃殺菌藥'); kill = .01; await f.say('細菌不見了，胃會好', 2400); await f.ask('馬歇爾怎麼證明的？', '自己喝下細菌', [['問別人', '他用自己做實驗'], ['自己喝下細菌']]); k.win('找出原因，才能治好');
    }),
  };
});
