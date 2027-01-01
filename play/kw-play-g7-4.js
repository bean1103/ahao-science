/* 七上第四章的課本關鍵字小互動。畫法從 KW_PLAY.kit 來，要排在 kw-play-g7-3.js 後面載入。
   圖片在 kw-art/g7-4；水流、血流、心跳、免疫曲線都在這裡計算。 */
KW_PLAY.add(({ W, H, INK, clamp, rnd, dot, rr, txt, arrow, ring }) => {
  const { HOT, COLD, ease, mixN, put, pill, glow, tinted, chip, hole, glide, game, scene, pic, board, drop, sugar, at, stage, choose, findParts, tags, ramp } = KW_PLAY.kit;
  const D = 'g7-4', GREEN = '#3f8f3a', OK = '#2f9e5f', XY = '#3f78c8', PH = '#d9792a', RED = '#d8392f', BLUE = '#4a5fb8';

  /* 圖上固定的位置（佔整張圖的比例），換圖時只改這裡 */
  const BUN = { x: .2, c: .52, p: .77 };                                    // 維管束：木質部、形成層、韌皮部
  const LOG = { c: [.5, .5], r: [.112, .19, .28, .354, .432] };                   // 年輪：中心、五圈的半徑（佔高度）
  const TRUNK = [[.5, .92], [.5, .53]];                                      // 樹幹的下端和上端
  const HEART = { 右心房: [.24, .51], 右心室: [.46, .74], 左心房: [.72, .45], 左心室: [.77, .72] };
  const FIN = { 小動脈: [.17, .36], 微血管: [.46, .5], 小靜脈: [.84, .6] };
  const TIS = { cap: [[.0, .17], [.3, .14], [.5, .17], [.72, .21], [1, .15]], mid: .5, lym: [[.58, .81], [.66, .84], [.82, .87], [1, .83]] };   // 微血管、組織間隙、淋巴管
  const ROOT = [[.5, .24], [.5, .44], [.5, .64]];                           // 根毛吸水後進到根裡的位置

  const LX = (a, b, u) => [mixN(a[0], b[0], u), mixN(a[1], b[1], u)];
  const along = (P, u) => { const q = clamp(u, 0, .9999) * (P.length - 1), i = Math.floor(q); return LX(P[i], P[i + 1], q - i); };
  const sc = p => [p[0] * W, p[1] * H];
  // 小細胞：有立體感的圓球
  function cell(x, a, b, r, c){ x.save(); x.shadowColor = 'rgba(50,35,20,.35)'; x.shadowBlur = 4; x.shadowOffsetY = 2; dot(x, a, b, r, c, 'rgba(255,255,255,.55)'); x.restore(); dot(x, a - r * .3, b - r * .35, r * .3, 'rgba(255,255,255,.55)'); }
  // 抗體：小小的 Y
  function anti(x, a, b, rot){ x.save(); x.translate(a, b); x.rotate(rot); x.lineCap = 'round'; [['#fff', 6.5], ['#2f8fb0', 4]].forEach(([c, w]) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(0, 9); x.lineTo(0, 0); x.lineTo(-6, -8); x.moveTo(0, 0); x.lineTo(6, -8); x.stroke(); }); x.restore(); }

  return {
    /* ===== 4-1 植物的運輸構造 ===== */
    'g7_k41-1': game('植物的水管和糖管在哪裡？', async (k, f) => {
      const I = k.images(D, ['bundle']), A = [{ n: '水', x: 290, y: 62, want: 'x', say: '木質部運送水分', no: '水走藍色的管子' }, { n: '養分', x: 290, y: 138, want: 'p', say: '韌皮部運送養分', no: '養分走橘色的管子' }]; let on = false;
      const cx = 122, h = 176, X = q => at(I.bundle, cx, 98, h, [q, .5])[0];
      stage(k, [I], (x, dt, t) => { put(x, I.bundle, cx, 98, h); if(on) for(let i = 0; i < 6; i++){ const q = (t * .3 + i / 6) % 1; drop(x, X(BUN.x), 176 - q * 156, 6); sugar(x, X(BUN.p), 20 + q * 156, 7); } glide(A, dt); A.forEach(a => { if(on) return; if(!a.ok){ x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, a.x - 32, a.y - 30, 64, 60, 12); x.fill(); txt(x, a.n, a.x, a.y + 19, 13); } (a.n === '水' ? drop : sugar)(x, a.x, a.y - 5, 12); }); if(A[0].ok) pill(x, '木質部', on ? 284 : X(BUN.x), on ? 60 : 184, XY, 13); if(A[1].ok) pill(x, '韌皮部', on ? 284 : X(BUN.p), on ? 110 : 184, PH, 13); });
      await f.until(() => k.ready(I)); k.say('把它們拖進對的管子'); await f.place(A, [['x', BUN.x], ['p', BUN.p]].map(([id, q]) => ({ id, x: X(q), y: 98, w: 64, h: 170, at: () => [X(q), 98] }))); on = true; await f.say('兩種管子合起來叫維管束', 2400);
      await f.ask('莖裡面，誰在內側？', '木質部', [['木質部'], ['韌皮部', '口訣：木內、韌外']]); await f.ask('葉脈裡，誰靠近上表皮？', '木質部', [['韌皮部', '口訣：木內上水'], ['木質部']]); k.win('木內上水，韌外下養');
    }),

    'g7_k41-2': game('玉米和向日葵，莖哪裡不同？', async (k, f) => {
      const I = k.images(D, ['mono', 'dico']), A = [['玉米', 'm', '玉米是單子葉'], ['向日葵', 'd', '向日葵是雙子葉'], ['竹子', 'm', '竹子是單子葉'], ['榕樹', 'd', '榕樹是雙子葉']].map(([s, want, say], i) => ({ s, want, say, no: want === 'm' ? '葉脈平行，是單子葉' : '葉脈像網子，是雙子葉', x: 44 + i * 84, y: 176 }));
      const Z = [['m', 92], ['d', 248]].map(([id, x]) => ({ id, x, y: 82, w: 150, h: 160, size: 2, at: j => [x - 34 + j * 68, 142] })); let named = 0;
      stage(k, [I], (x, dt) => { put(x, I.mono, 92, 66, 112); put(x, I.dico, 248, 66, 112); if(named){ pill(x, '散生', 92, 176, GREEN, 15); pill(x, '環狀', 248, 176, GREEN, 15); } glide(A, dt); A.forEach(a => chip(x, a.s, a.x, a.y, a.ok ? OK : undefined)); });
      await f.ask('哪一邊排成一圈？', '右邊', [['左邊', '左邊的點散在各處'], ['右邊']]); await f.say('左邊單子葉，右邊雙子葉', 1900, ''); k.say('這些植物是哪一種莖？'); await f.place(A, Z); named = 1; await f.say('單子葉散生，雙子葉環狀', 2000);
      await f.ask('誰有形成層，會變粗？', '雙子葉', [['單子葉', '竹子長高後就不變粗'], ['雙子葉']]); k.win('單子葉散生，雙子葉環狀');
    }),

    'g7_k41-3': game('樹幹怎麼越長越粗？', async (k, f) => {
      const I = k.images(D, ['bundle', 'log']); let n = 0, u = 0, v = 0, s = 0, st = 0; const cx = 120, h = 170, X = q => at(I.bundle, cx, 98, h, [q, .5])[0], C = [];
      stage(k, [I], (x, dt, t) => { if(!st){ put(x, I.bundle, cx, 98, h); glow(x, X(BUN.c), 98, 46, '110,220,90', .5 + .2 * Math.sin(t * 5)); C.forEach(c => { c.u = Math.min(1, c.u + dt * 1.2); const q = ease(c.u); cell(x, mixN(X(BUN.c), c.x, q), c.y, 7, c.w ? '#6ea4e4' : '#f0a055'); }); pill(x, '形成層', X(BUN.c), 186, GREEN, 13); txt(x, '← 內側', 30, 20, 12); txt(x, '外側 →', 214, 20, 12); pill(x, '新木質部 ' + C.filter(c => c.w).length, 286, 70, XY, 13); pill(x, '新韌皮部 ' + C.filter(c => !c.w).length, 286, 106, PH, 13); return; }
        s += (v - s) * Math.min(1, dt * 5); { const R = LOG.r, q = s * 4, i = Math.min(3, Math.floor(q)), r = mixN(R[i], R[i + 1], q - i), c = at(I.log, 170, 98, 178, LOG.c); put(x, I.log, 170, 98, 178 * r / R[4]); x.save(); x.beginPath(); x.arc(c[0], c[1], r * 178, 0, 6.3); x.clip(); put(x, I.log, 170, 98, 178, { shadow: false }); x.restore(); } pill(x, '第 ' + Math.round(1 + s * 4) + ' 年', 300, 24, INK, 14); });
      const add = () => { for(let i = 0; i < 4; i++) C.push({ u: 0, w: 1, x: X(BUN.c) - 15 - n * 14, y: 38 + i * 38 + rnd(-4, 4) }); C.push({ u: 0, w: 0, x: X(BUN.c) + 15 + n * 14, y: 60 + n * 34 }); n++; };
      await f.until(() => k.ready(I)); for(const m of ['綠色那層細胞會分裂', '再分裂一次', '再一次']){ await f.press(m, '✨ 分裂'); add(); await f.say('往內多，往外少', 1200, ''); }
      await f.ask('往內側長出的是？', '木質部', [['木質部'], ['韌皮部', '看看藍色那一邊']]); await f.ask('哪裡的細胞最年輕？', '靠近形成層', [['樹幹最中央', '新細胞從哪裡生出來？'], ['靠近形成層']]); st = 1; k.say('往右拉，過五年'); k.slider(['第 1 年', '第 5 年'], 0, q => { v = q / 100; }); await f.until(() => s > .96); v = 1; k.win('形成層分裂，莖就變粗');
    }),

    'g7_k41-4': game('樹皮被剝一圈，樹會怎樣？', async (k, f) => {
      const I = k.images(D, ['tree-ok', 'tree-ring', 'tree-dead', 'tree-hollow']); let a = 'tree-ok', b = '', u = 1; const to = n => { b = a; a = n; u = 0; };
      stage(k, [I], (x, dt, t) => { u = Math.min(1, u + dt / 1.4); const T = (n, al) => put(x, I[n], n === 'tree-dead' ? 168 : 170, n === 'tree-dead' ? 102 : 98, n === 'tree-dead' ? 176 : 184, { alpha: al }); if(u < 1 && b) T(b, 1 - u); T(a, u || .001); if(a === 'tree-ok' || a === 'tree-ring') for(let i = 0; i < 4; i++){ const q = (t * .25 + i / 4) % 1, c = a === 'tree-ok' ? 1 : .5; if(q < c){ const p = LX(TRUNK[1], TRUNK[0], q), z = at(I[a], 170, 98, 184, p); sugar(x, z[0] + 9, z[1], 5); } } if(a !== 'tree-hollow' && a !== 'tree-dead') pill(x, '養分往下送', 284, 110, PH, 13); });
      await f.press('養分走樹皮往下送到根', '🔪 剝掉一圈'); to('tree-ring'); await f.say('養分被擋在上面了', 2200, 'no'); await f.ask('哪裡最先餓死？', '根', [['葉子', '葉子自己會做養分'], ['根']]); await f.press('根死了，就不能吸水', '⏩ 過幾個月'); to('tree-dead'); await f.say('葉子枯了，整棵樹死掉', 2400, 'no');
      to('tree-hollow'); await f.ask('樹幹中間空了，會死嗎？', '還能活', [['還能活'], ['會死', '外圍的管子還在']]); await f.ask('木材主要是哪一部分？', '木質部', [['韌皮部', '韌皮部在樹皮裡'], ['木質部']]); k.win('剝皮：根先死，葉後枯');
    }),

    'g7_k41-5': game('怎麼看出一棵樹幾歲？', async (k, f) => {
      const I = k.images(D, ['log']); let n = 0, hi = ''; const cx = 120, h = 184, lab = (x, s, r, y, c) => { const p = at(I.log, cx, 98, h, LOG.c); x.strokeStyle = INK; x.lineWidth = 1.4; x.beginPath(); x.moveTo(246, y); x.lineTo(p[0] + Math.sqrt(Math.max(0, r * r - (y - p[1]) * (y - p[1]))), y); x.stroke(); pill(x, s, 286, y, c, 13); };
      stage(k, [I], x => { put(x, I.log, cx, 98, h); const p = at(I.log, cx, 98, h, LOG.c); for(let i = 0; i < n; i++){ x.strokeStyle = 'rgba(47,158,95,.95)'; x.lineWidth = 2.6; x.beginPath(); x.arc(p[0], p[1], LOG.r[i] * h, 0, 6.3); x.stroke(); } if(!hi) pill(x, n + ' 圈', 286, 98, n ? GREEN : INK, 17); else { lab(x, '淺：春夏', (LOG.r[3] + LOG.r[4]) / 2 * h, 72, HOT); lab(x, '深：秋冬', LOG.r[3] * h, 124, COLD); } });
      await new Promise(r => { k.say('點年輪，一圈一圈數'); k.tap(px => { if(px > 232) return; n++; k.say(n < 5 ? '點下一圈。現在 ' + n + ' 圈' : '一共 5 圈', 'ok'); if(n > 4){ k.tap(() => {}); r(); } }, () => { const p = at(I.log, cx, 98, h, LOG.c); return [[p[0], p[1] - LOG.r[Math.min(n, 4)] * h]]; }); }); await f.wait(1300);
      await f.ask('這棵樹大約幾歲？', '5 歲', [['10 歲', '一淺加一深才是一年'], ['5 歲']]); n = 0; hi = 1; await f.ask('哪個季節長得快？', '春夏', [['春夏'], ['秋冬', '寒冷又少雨']]); await f.ask('長得快的木材，顏色？', '比較淺', [['比較深', '細胞大，顏色就淺'], ['比較淺']]); await f.ask('熱帶的樹，年輪明顯嗎？', '不明顯', [['不明顯'], ['很明顯', '那裡四季都差不多']]); k.win('一淺一深，就是一年');
    }),

    /* ===== 4-2 植物的運輸作用 ===== */
    'g7_k42-1': game('水和養分，走同一個方向嗎？', async (k, f) => {
      const I = k.images(D, ['tree-ok']); let w = 0, s = 0; const P = (q, d) => { const z = at(I['tree-ok'], 170, 98, 186, LX(TRUNK[0], [.5, .3], q)); return [z[0] + d, z[1]]; };
      stage(k, [I], (x, dt, t) => { put(x, I['tree-ok'], 170, 98, 186); for(let i = 0; i < 4; i++){ const q = (t * .3 + i / 4) % 1; if(w) drop(x, ...P(q, -9), 5); if(s && (s > 1 ? i % 2 : true)) sugar(x, ...P(1 - q, 9), 5); if(s > 1 && i % 2 === 0) sugar(x, ...P(q, 9), 5); } if(w){ pill(x, '水', 40, 116, XY, 15); arrow(x, 74, 138, 74, 96, 4, XY); } if(s){ pill(x, '養分', 302, 116, PH, 15); arrow(x, 262, 96, 262, 138, 4, PH); if(s > 1) arrow(x, 274, 138, 274, 96, 4, PH); } });
      await f.ask('根吸到的水，往哪走？', '往上', [['往下', '葉子需要水'], ['往上']]); w = 1; await f.say('水在木質部只往上', 1900); await f.ask('葉子做的糖，怎麼送到根？', '往下', [['往下'], ['往上', '根在葉子的下面']]); s = 1; await f.say('養分走韌皮部', 1700);
      await f.ask('樹頂的嫩芽也要養分呢？', '也往上送', [['不理它', '嫩芽也要長大'], ['也往上送']]); s = 2; await f.say('誰需要就送給誰', 1900); await f.ask('哪一種是單向的？', '水', [['水'], ['養分', '養分可以上也可以下']]); k.win('水單向往上，養分雙向');
    }),

    'g7_k42-2': game('根上的細毛有什麼用？', async (k, f) => {
      const I = k.images('g7-3', ['roothair']); const A = [0, 1, 2].map(i => ({ x: 304, y: 44 + i * 52, want: 'r', i, say: ['根毛把水吸進去了', '再吸一滴', '水進到根裡面'][i], no: '拖到根毛上' })); let n = 0, st = 0;
      stage(k, [I], (x, dt, t) => { scene(x, I.roothair); glide(A, dt); A.forEach(a => { if(!a.ok) ring(x, a.x, a.y, t + a.i, 16); drop(x, a.x, a.y, 9); }); if(st){ x.fillStyle = 'rgba(255,255,255,.92)'; rr(x, 208, 12, 126, 74, 10); x.fill(); [['沒有根毛', 24, INK], ['有根毛', 128, GREEN]].forEach(([s, w, c], i) => { txt(x, s, 214, 32 + i * 32, 12, INK, 'left'); x.fillStyle = c; rr(x, 266, 24 + i * 32, w * .48, 16, 5); x.fill(); }); } }, true);
      k.say('把水滴拖到中間的根'); await f.place(A, [{ id: 'r', x: 160, y: 98, w: 190, h: 190, size: 3, at: i => sc(ROOT[i]) }]); st = 1; await f.say('有根毛，吸水面積大很多', 2200); await f.ask('它和誰的設計很像？', '小腸絨毛', [['小腸絨毛'], ['頭髮', '想想誰也要增加面積']]); await f.ask('搬樹時，根旁的土要留嗎？', '要留', [['洗乾淨', '根毛很容易斷掉'], ['要留']]); await f.ask('肥料加太濃，會怎樣？', '根反而失水', [['長得更快', '想想蘿蔔撒鹽'], ['根反而失水']]); k.win('根毛增加吸水的面積');
    }),

    'g7_k42-3': game('花垂頭了，怎麼救？', async (k, f) => {
      const I = k.images(D, ['flower-up', 'flower-down']); let up = 1, g = 1, gap = 0;
      stage(k, [I], (x, dt, t) => { g += (up - g) * Math.min(1, dt * 2); if(g > .01) put(x, I['flower-up'], 108, 98, 186, { alpha: g }); if(g < .99) put(x, I['flower-down'], 122, 117, 147, { alpha: 1 - g }); if(up) for(let i = 0; i < 6; i++){ const q = (t * .35 + i / 6) % 1; x.globalAlpha = 1 - q; drop(x, 116 + Math.sin(i * 2.4) * 34, 70 - q * 60, 3.4); x.globalAlpha = 1; }
        txt(x, '莖裡的水管', 262, 16, 13); const G = x.createLinearGradient(238, 0, 286, 0); G.addColorStop(0, '#c9dfb2'); G.addColorStop(.3, '#f4fbea'); G.addColorStop(1, '#a8c48c'); x.fillStyle = G; rr(x, 238, 28, 48, 156, 14); x.fill(); const wat = (a, b) => { const c = x.createLinearGradient(248, 0, 276, 0); c.addColorStop(0, '#5a9fe0'); c.addColorStop(.35, '#bfe0fa'); c.addColorStop(1, '#3f80c4'); x.fillStyle = c; rr(x, 248, a, 28, b - a, 8); x.fill(); }; if(gap){ wat(34, 88); wat(128, 178); txt(x, '氣泡', 262, 108, 12, HOT); } else { wat(34, 178); if(up) for(let i = 0; i < 4; i++){ const y = 172 - ((t * 26 + i * 36) % 134); arrow(x, 262, y + 6, 262, y - 6, 2.2, '#fff'); } } });
      await f.say('水從葉和花散出去', 2100, ''); await f.ask('水散失，會把下面的水？', '往上拉', [['往上拉'], ['往下推', '像用吸管喝水']]); await f.press('剪下來，放在桌上一陣子', '✂️ 剪下來'); gap = 1; up = 0; await f.say('空氣跑進去，水柱斷了', 2400, 'no');
      for(let ok = false; !ok;){ ok = await choose(k, '怎麼救它？', [['在水裡再剪一次', true], ['多曬太陽', false]]); if(!ok) await f.say('水散得更快，更垂了', 1700, 'no'); } gap = 0; up = 1; await f.say('水柱接起來，花挺起來了', 2400); await f.ask('水變水蒸氣散出去，叫？', '蒸散作用', [['光合作用', '那是製造養分'], ['蒸散作用']]); k.win('蒸散作用把水往上拉');
    }),

    'g7_k42-4': game('有葉子，水會少得比較快嗎？', async (k, f) => {
      const I = k.images(D, ['celery-leaf', 'celery-bare']); let v = 0, s = 0, st = 0;
      const bars = (x, L) => L.forEach(([n, q, c], i) => { const y = 54 + i * 50; txt(x, n, 24, y, 14, INK, 'left'); x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, 128, y - 13, 188, 26, 8); x.fill(); x.fillStyle = c; rr(x, 128, y - 13, 188 * q * s + 4, 26, 8); x.fill(); });
      stage(k, [I], (x, dt, t) => { s += (v - s) * Math.min(1, dt * 4); if(st){ bars(x, [['塗上表皮', .8, COLD], ['塗下表皮', .22, HOT], ['都不塗', 1, GREEN]]); txt(x, '液面下降多少', 222, 24, 13); return; } [['celery-leaf', 88, 10, '有葉子'], ['celery-bare', 252, 2, '沒葉子']].forEach(([n, a, m, l], j) => { j ? put(x, I[n], a - 2, 106, 119) : put(x, I[n], a + 17, 88, 156); if(!j && s > .05) for(let i = 0; i < 5; i++){ const q = (t * .4 + i / 5) % 1; x.globalAlpha = (1 - q) * s; drop(x, a + 30 + Math.sin(i * 2.4) * 32, 46 - q * 38, 3.4); x.globalAlpha = 1; } pill(x, l + '，少 ' + (m * s).toFixed(0) + ' mL', a, 182, j ? INK : GREEN, 12); }); });
      k.say('往右拉，過一天看看'); k.slider(['剛開始', '一天後'], 0, n => { v = n / 100; }); await f.until(() => s > .96); v = 1; await f.say('有葉子的，水少得多', 2000); await f.ask('水從葉子的哪裡散出去？', '氣孔', [['葉脈', '那是送水的管子'], ['氣孔']]); await f.ask('芹菜切開，哪裡被染紅？', '木質部', [['木質部'], ['韌皮部', '紅色溶液跟著水走']]);
      st = 1; s = 0; await f.say('換成在葉片塗白膠', 2200, ''); await f.ask('塗哪一面，水少最少？', '下表皮', [['上表皮', '比比看長條的長短'], ['下表皮']]); await f.ask('所以氣孔多在哪一面？', '下表皮', [['下表皮'], ['上表皮', '堵住它，水就散不掉']]); k.win('葉子的氣孔讓水散出去');
    }),

    /* ===== 4-3 人體的血液循環 ===== */
    'g7_k43-1': game('心臟有幾個房間？', async (k, f) => {
      const I = k.images(D, ['heartcut']), P = ['右心房', '右心室', '左心房', '左心室'], XYZ = s => at(I.heartcut, 112, 98, 184, HEART[s]); let n = 0, beat = 0, ph = 0;
      stage(k, [I], (x, dt, t) => { const q = beat ? (t * 1.1) % 1 : 0, z = beat ? 1 - .05 * Math.max(0, Math.sin((q - .45) * 6.28 * .9)) : 1; put(x, I.heartcut, 112, 98, 184 * z); tags(x, P, n, XYZ); if(beat) [['右心房', '右心室', BLUE], ['左心房', '左心室', RED]].forEach(([a, b, c]) => { const A = XYZ(a), B = XYZ(b); for(let i = 0; i < 3; i++){ const w = clamp(q * 2.2 - i * .12, 0, 1), y = q > .55 ? (q - .55) * 190 : 0, m = LX(A, B, ease(w)); x.globalAlpha = q > .55 ? Math.max(0, 1 - (q - .55) * 2.4) : 1; cell(x, m[0] + (i - 1) * 8, m[1] - y, 4.5, c); } x.globalAlpha = 1; }); });
      await f.until(() => k.ready(I)); await f.say('看圖時，左右相反', 1700, ''); await findParts(k, f, P, ['全身回來的血先到這', '把血送去肺', '肺回來的血先到這', '肌肉最厚，送血到全身'], XYZ, v => { n = v; }); beat = 1; await f.say('上面心房，下面心室', 2400);
      await f.ask('血為什麼不會倒流？', '有瓣膜', [['有瓣膜'], ['血很重', '房間中間有小門']]); await f.ask('為什麼左心室最厚？', '要送血到全身', [['它在左邊', '想想它送血送多遠'], ['要送血到全身']]); k.win('兩心房、兩心室，有瓣膜');
    }),

    'g7_k43-2': game('血管都長得一樣嗎？', async (k, f) => {
      const I = k.images(D, ['artery', 'capillary', 'vein']), J = k.images('g7-2', ['rbc']), L = [['動脈', 'artery', 118, 25, 8, '#c9443a', '#f08a7c'], ['微血管', 'capillary', 20, 15, 1.5, '#e59a8e', '#fbd9d0'], ['靜脈', 'vein', 62, 27, 3, '#7c3346', '#b8687a']];
      k.say('這三條血管做什麼？'); await board(k, f, [I], [['vein', '靜脈', 'b', '血慢慢流回心臟', '它的管壁比較薄'], ['artery', '動脈', 'o', '管壁厚，有彈性', '管壁最厚的受得了壓力'], ['capillary', '微血管', 'x', '管壁只有一層細胞', '它最細最薄']].map(([n, s, want, say, no]) => ({ im: () => I[n], s, want, say, no })), [['o', '離開心臟'], ['x', '交換物質'], ['b', '流回心臟']].map(([id, s]) => ({ id, s, one: true })));
      const X = [0, 0, 0]; stage(k, [I, J], (x, dt) => L.forEach(([s, n, v, hh, wall, c1, c2], i) => { const y = 36 + i * 62; X[i] = (X[i] + v * dt) % 70; txt(x, s, 34, y, 14); const tube = (q, a, b) => { const g = x.createLinearGradient(0, y - q, 0, y + q); g.addColorStop(0, a); g.addColorStop(.32, b); g.addColorStop(1, a); x.fillStyle = g; x.beginPath(); rr(x, 66, y - q, 264, q * 2, 8); x.fill(); }; x.save(); x.shadowColor = 'rgba(60,30,20,.35)'; x.shadowBlur = 6; x.shadowOffsetY = 3; tube(hh, c1, c2); x.restore(); tube(hh - wall, i > 1 ? '#5f2030' : '#8e2420', i > 1 ? '#8f4254' : '#cf6a5e'); x.save(); x.beginPath(); rr(x, 66, y - hh + wall, 264, (hh - wall) * 2, 8); x.clip(); for(let j = -1; j < 5; j++) put(x, J.rbc, 66 + j * 70 + X[i], y, 24, { shadow: false }); x.restore(); }));
      await f.ask('哪裡的血流最快？', '動脈', [['靜脈', '再比比紅血球的速度'], ['動脈']]); await f.ask('哪裡的血流最慢？', '微血管', [['微血管'], ['靜脈', '看中間那一條']]); await f.ask('流得慢有什麼好處？', '來得及交換', [['比較省力', '氧氣和養分要送出去'], ['來得及交換']]); await f.ask('血壓最低的是？', '靜脈', [['微血管', '離心室最遠的才最低'], ['靜脈']]); k.win('動脈厚，微血管薄又慢');
    }),

    'g7_k43-3': game('血的黃色部分有什麼用？', async (k, f) => {
      const I = k.images(D, ['tube']), A = [['葡萄糖', 'p', '養分溶在血漿裡'], ['氧氣', 'r', '紅血球負責載氧氣'], ['尿素', 'p', '廢物也由血漿運送'], ['抗體', 'p', '抗體在血漿裡']].map(([s, want, say], i) => ({ s, want, say, no: want === 'r' ? '氧氣要搭紅血球' : '它溶在黃色液體裡', x: 276, y: 30 + i * 46 })); let st = 0;
      const Z = [{ id: 'p', x: 160, y: 56, w: 110, h: 92, size: 3, at: j => [180, 26 + j * 30] }, { id: 'r', x: 160, y: 148, w: 110, h: 70, at: () => [180, 148] }];
      stage(k, [I], (x, dt) => { put(x, I.tube, 56, 98, 186); if(!st){ pill(x, '黃色：血漿', 150, 84, '#b5761c', 14); pill(x, '紅色：血球', 150, 146, HOT, 14); return; } Z.forEach((z, i) => { hole(x, z.x - z.w / 2, z.y - z.h / 2, z.w, z.h, z.full); txt(x, i ? '紅血球' : '血漿', 128, z.y, 13, i ? HOT : '#a5690f'); }); glide(A, dt); A.forEach(a => chip(x, a.s, a.x, a.y, a.ok ? OK : undefined)); });
      await f.say('血放一陣子，會分成兩層', 2000, ''); await f.ask('上層的血漿主要是什麼？', '水', [['水'], ['油', '它可以溶解很多東西']]); st = 1; k.say('這些東西由誰載？'); await f.place(A, Z); await f.ask('二氧化碳大部分由誰載？', '血漿', [['紅血球', '紅血球主要載氧氣'], ['血漿']]); await f.ask('胃液走血漿運送嗎？', '不走', [['不走'], ['走', '胃液直接流進胃裡']]); k.win('血漿運送養分和廢物');
    }),

    'g7_k43-4': game('血裡面住著哪三種細胞？', async (k, f) => {
      const I = k.images(D, ['wbc', 'platelet']), J = k.images('g7-2', ['rbc']);
      k.say('誰負責什麼工作？'); await board(k, f, [I, J], [{ im: () => I.platelet, s: '血小板', want: 's', say: '血小板幫忙止血', no: '它是小碎片，會堵傷口' }, { im: () => J.rbc, s: '紅血球', want: 'o', say: '紅血球載氧氣', no: '紅色的是血紅素' }, { im: () => I.wbc, s: '白血球', want: 'e', say: '白血球會變形吃病菌', no: '它最大，還會變形' }], [['o', '載氧氣'], ['e', '吃病菌'], ['s', '止血']].map(([id, s]) => ({ id, s, one: true })));
      await f.ask('哪一種數量最多？', '紅血球', [['白血球', '血是什麼顏色？'], ['紅血球']]); await f.ask('哪一種有細胞核？', '白血球', [['白血球'], ['血小板', '它只是小碎片']]); await f.ask('哪一種最小？', '血小板', [['紅血球', '還有更小的碎片'], ['血小板']]); await f.ask('發炎時，誰會變多？', '白血球', [['白血球'], ['紅血球', '誰負責打病菌？']]); k.win('紅載氧、白殺菌、小板止血');
    }),

    'g7_k43-5': game('跑完步，心跳會變快嗎？', async (k, f) => {
      const I = k.images(D, ['heart', 'pulse']); let v = 0, s = 0, p = 0; const E = [];
      stage(k, [I], (x, dt) => { s += (v - s) * Math.min(1, dt * 4); const b = 72 + s * 78; p += dt * b / 60; const q = p % 1, z = q < .25 ? Math.sin(q * 12.57) : 0; E.push(z); if(E.length > 128) E.shift(); put(x, I.heart, 82, 72, 112 * (1 - .09 * z)); put(x, I.pulse, 244, 72, 112); ring(x, 232, 66, p, 9); x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, 14, 136, 200, 48, 8); x.fill(); x.strokeStyle = HOT; x.lineWidth = 2; x.beginPath(); E.forEach((e, i) => x.lineTo(20 + i * 1.48, 174 - e * 28)); x.stroke(); pill(x, '每分鐘 ' + Math.round(b) + ' 下', 276, 160, s > .5 ? HOT : INK, 13); });
      await f.say('休息時大約 72 下', 2200, ''); await f.ask('脈搏和心跳，次數一樣嗎？', '一樣', [['不一樣', '心跳一下，血管鼓一下'], ['一樣']]); k.say('往右拉，開始跑步'); k.slider(['休息', '跑步'], 0, n => { v = n / 100; }); await f.until(() => s > .95); v = 1; await f.say('心跳和脈搏一起變快', 2200);
      await f.ask('為什麼要變快？', '肌肉需要更多氧', [['肌肉需要更多氧'], ['天氣太熱', '肌肉正在用力']]); await f.ask('撲通聲是誰發出來的？', '瓣膜關閉', [['骨頭', '心臟裡的小門'], ['瓣膜關閉']]); await f.ask('脈搏要摸哪種血管？', '動脈', [['動脈'], ['靜脈', '會跳動的那種']]); k.win('心跳幾下，脈搏就幾下');
    }),

    'g7_k43-6': game('在小魚尾巴上看血怎麼流？', async (k, f) => {
      const I = k.images(D, ['fishwet', 'fin']); let st = 0, n = 0, fl = 0; const P = ['小動脈', '微血管', '小靜脈'], XYZ = s => sc(FIN[s]);
      stage(k, [I], (x, dt, t) => { if(!st){ put(x, I.fishwet, 170, 98, 176); return; } scene(x, I.fin); if(!fl) P.slice(0, n).forEach(m => { const [a, b] = XYZ(m), g = clamp(a, 42, 298); dot(x, a, b, 5, OK, '#fff'); pill(x, m, g, b + 24, OK, 14); }); else { arrow(x, 120, 100, 220, 100, 9, '#fff'); arrow(x, 120, 100, 218, 100, 5, HOT); pill(x, '顯微鏡裡：往右', 170, 130, HOT, 14); if(fl > 1){ arrow(x, 220, 52, 120, 52, 9, '#fff'); arrow(x, 220, 52, 122, 52, 5, GREEN); pill(x, '真正的魚：往左', 170, 24, GREEN, 14); } } });
      await f.ask('為什麼用溼棉花蓋著魚？', '讓鰓保持溼潤', [['讓鰓保持溼潤'], ['怕魚看到', '魚靠鰓呼吸']]); await f.press('把尾鰭放到顯微鏡下', '🔬 看看'); st = 1; for(const [i, m] of P.entries()){ await new Promise(r => { k.say('點出' + m); k.tap((x, y) => { const z = x < 84 ? 0 : x < 244 ? 1 : 2; if(z !== i){ k.say('點別的地方找' + m, 'no'); return; } n = i + 1; k.tap(() => {}); r(); }, [[42, 98], [164, 98], [292, 98]]); }); await f.say(['血越分越細', '最細，血球排隊通過', '血匯合，越來越粗'][i], 1700); }
      await f.ask('血球流過的順序是？', '動脈→微血管→靜脈', [['靜脈→微血管→動脈', '先分開，再匯合'], ['動脈→微血管→靜脈']]); fl = 1; await f.ask('其實血往哪裡流？', '往左', [['往右', '顯微鏡的像左右相反'], ['往左']]); fl = 2; await f.say('像是上下左右都相反', 2100); k.win('小動脈→微血管→小靜脈');
    }),

    /* ===== 4-4 人體的循環系統 ===== */
    'g7_k44-1': game('一滴血要繞幾圈才回家？', async (k, f) => {
      const I = k.images(D, ['lungs', 'heartcut']), J = k.images('g7-2', ['person']); let leg = 0, u = 1; const c = 170, LEG = [[[c, 170], [60, 160], [52, 108], [c - 16, 92]], [[c - 16, 92], [c - 16, 108], [70, 76], [84, 34], [c, 34]], [[c, 34], [256, 34], [270, 76], [c + 16, 92]], [[c + 16, 92], [c + 16, 110], [288, 116], [280, 160], [c, 170]]], col = q => q < 2 ? BLUE : RED;
      stage(k, [I, J], (x, dt) => { u = Math.min(1, u + dt / 2.2); LEG.forEach((L, i) => { x.strokeStyle = '#fff'; x.lineJoin = 'round'; [['rgba(255,255,255,.9)', 9], [col(i), i < leg ? 5 : 2.5]].forEach(([a, w]) => { x.strokeStyle = a; x.lineWidth = w; x.globalAlpha = i < leg ? 1 : .45; x.beginPath(); L.forEach(p => x.lineTo(...p)); x.stroke(); }); x.globalAlpha = 1; }); put(x, I.lungs, c, 32, 62); put(x, I.heartcut, c, 100, 66); put(x, J.person, c, 166, 60); txt(x, '肺', c + 50, 14, 13); txt(x, '全身', c + 42, 186, 13); txt(x, '右心', 116, 122, 13, BLUE); txt(x, '左心', 226, 129, 13, RED); const i = Math.max(0, leg - 1), p = leg ? along(LEG[i], u) : LEG[0][0]; cell(x, p[0], p[1], 9, col(leg === 2 && u > .96 || leg > 2 && !(leg === 4 && u > .96) ? 3 : 0)); });
      const go = async m => { leg++; u = 0; await f.until(() => u === 1); await f.say(m, 1700); };
      await f.press('血在全身給出氧氣，變暗紅', '▶ 回心臟'); await go('先回到右心房'); await f.ask('右心室把血送去哪裡？', '肺', [['全身', '這滴血缺少氧氣'], ['肺']]); await go('在肺裡換到氧氣，變鮮紅'); await f.press('帶著氧氣', '▶ 回心臟'); await go('回到左心房'); await f.ask('左心室把血送去哪裡？', '全身', [['全身'], ['肺', '它剛從肺回來']]); await go('送出氧氣，又變暗紅');
      await f.ask('心臟到肺再回來，叫？', '肺循環', [['體循環', '那是繞全身'], ['肺循環']]); await f.ask('肺靜脈裡的血，氧氣？', '很多', [['很多'], ['很少', '它剛從肺出來']]); k.win('肺循環換氣，體循環送氧');
    }),

    'g7_k44-2': game('昆蟲的血，流在血管裡嗎？', async (k, f) => {
      const I = k.images('g7-6', ['n-beetle', 'x-worm', 'n-fish', 'n-frog']), c = [.5, .5, .56];
      k.say('誰有微血管？'); await board(k, f, [I], [['n-fish', '魚', 'b', '魚的血都在血管裡', '剛剛看過魚的尾鰭'], ['n-beetle', '甲蟲', 'a', '血直接流到身體裡', '昆蟲沒有微血管'], ['x-worm', '蚯蚓', 'b', '蚯蚓也有微血管', '牠很小，但有微血管'], ['n-frog', '青蛙', 'b', '青蛙有微血管', '有脊椎的都有微血管']].map(([n, s, want, say, no]) => ({ im: () => I[n], s, want, say, no, c })), [{ id: 'a', s: '沒有微血管', size: 1, c: HOT }, { id: 'b', s: '有微血管', size: 3, c: GREEN }]);
      await f.ask('血一直在血管裡，叫？', '閉鎖式', [['開放式', '血沒有跑到外面'], ['閉鎖式']]); await f.ask('蝦子和蜘蛛是哪一種？', '開放式', [['開放式'], ['閉鎖式', '牠們和昆蟲很像']]); await f.ask('人是哪一種？', '閉鎖式', [['開放式', '我們有微血管'], ['閉鎖式']]); k.win('有微血管，就是閉鎖式');
    }),

    'g7_k44-3': game('漏出血管的水，去哪裡了？', async (k, f) => {
      const I = k.images(D, ['tissue']); let st = 0; const S = [...Array(9)].map((_, i) => ({ i, p: i / 9, u: 0, w: 0 }));
      stage(k, [I], (x, dt, t) => { scene(x, I.tissue); S.forEach(s => { const c = sc(along(TIS.cap, (s.p + t * .08) % 1)); if(!st){ drop(x, c[0], c[1], 6); return; } if(!s.c) s.c = c; s.u = Math.min(1, s.u + dt * (.5 + s.i % 3 * .2)); const m = [s.c[0] + Math.sin(s.i * 3) * 14, TIS.mid * H + Math.sin(t * 2 + s.i) * 4], a = LX(s.c, m, ease(s.u)); if(st < 2){ drop(x, a[0], a[1], 6); return; } s.w = s.w + dt * .32; if(s.w - s.i * .11 > 2) s.w -= 1; const z = s.w - s.i * .11, l = sc(along(TIS.lym, clamp(z - 1, 0, 1))), b = z < 1 ? LX(a, sc(TIS.lym[0]), ease(clamp(z, 0, 1))) : l; if(z < 2) drop(x, b[0], b[1], 6); }); pill(x, ['血漿', '組織液', '淋巴'][st], 52, 20, [HOT, COLD, GREEN][st], 15); }, true);
      await f.press('微血管的壁很薄', '💧 滲出來'); st = 1; await f.say('滲到細胞間，叫組織液', 2500); await f.ask('一直漏不回收，會怎樣？', '水腫', [['水腫'], ['變瘦', '水都積在細胞之間']]); await f.press('旁邊有綠色的管子', '🟢 收進去'); st = 2; await f.say('進到淋巴管，叫淋巴', 3200);
      await f.ask('淋巴最後送回哪裡？', '靜脈', [['胃', '要還給血液'], ['靜脈']]); await f.ask('淋巴裡有紅血球嗎？', '沒有', [['沒有'], ['有', '紅血球留在血管裡']]); await f.ask('感冒時脖子腫，是誰？', '淋巴結', [['骨頭', '它負責過濾病菌'], ['淋巴結']]); k.win('淋巴把組織液送回靜脈');
    }),

    'g7_k44-4': game('病菌要闖過幾道關卡？', async (k, f) => {
      const I = k.images(D, ['skin-ok', 'skin-cut', 'wbc']), J = k.images('g7-2', ['bacteria']); let st = 0, t0 = 0; const B = [...Array(4)].map((_, i) => ({ x: 60 + i * 72, y: 20, i })), E = [0, 1, 2].map(i => ({ x: [134, 161, 141][i], y: [64, 62, 95][i], a: 1 })), w = { x: 236, y: 146, r: 0 }; let eat = 0;
      stage(k, [I, J], (x, dt, t) => { t0 += dt; if(st < 2){ scene(x, I['skin-ok']); B.forEach(b => put(x, J.bacteria, b.x, 16 + Math.abs(Math.sin(t * 1.8 + b.i)) * (st ? 34 : 14), 17, { rot: Math.sin(t + b.i) })); return; } scene(x, I['skin-cut']); if(st === 2){ if(w.go){ const a = w.go.x - w.x, b = w.go.y - w.y, l = Math.hypot(a, b), m = Math.min(l, dt * 170); if(l < 4){ w.go = null; eat++; k.say(eat < 3 ? '點下一隻。吃掉 ' + eat + ' 隻' : '全部吃掉了！', 'ok'); } else { w.x += a / l * m; w.y += b / l * m; } } glow(x, 145, 84, 80, '230,50,30', .45); E.forEach((b, i) => { if(i >= eat) put(x, J.bacteria, b.x, b.y + Math.sin(t * 3 + i) * 2, 11, { rot: [.6, -.5, -1.1][i] }); }); put(x, I.wbc, w.x, w.y, 62 + eat * 4); return; }
        E.forEach((b, i) => { const q = ease(clamp(t0 - .3 - i * .3, 0, 1)); put(x, J.bacteria, b.x, b.y, 11, { rot: [.6, -.5, -1.1][i], alpha: clamp(1 - (t0 - 2.4 - i * .2), .001, 1) }); if(t0 < 3) for(let j = 0; j < 3; j++){ const g = j * 2.1 + i; anti(x, mixN(236, b.x + Math.cos(g) * 20, q), mixN(146, b.y + Math.sin(g) * 18, q), g - 1.57); } }); }, true);
      await f.press('病菌想進到身體裡', '🦠 闖進去'); st = 1; await f.say('皮膚把它們擋在外面', 2300); await f.ask('眼淚和胃酸也算第一道嗎？', '算', [['算'], ['不算', '它們也在門口擋病菌']]); await f.press('不小心跌倒了', '🩹 有傷口'); st = 2;
      await f.until(() => k.ready(I)); await new Promise(r => { k.say('點病菌，派白血球去吃'); k.tap((x, y) => { if(w.go) return; const i = E.findIndex((e, j) => j >= eat && Math.hypot(x - e.x, y - e.y) < 30); if(i < 0) return; [E[eat], E[i]] = [E[i], E[eat]]; w.go = E[eat]; }, () => w.go ? [] : E.slice(eat).map(e => [e.x, e.y])); f.until(() => eat === 3).then(() => { k.tap(() => {}); r(); }); });
      await f.wait(900); await f.ask('傷口發炎會怎樣？', '紅、熱、腫、痛', [['變冷變白', '血流會變多'], ['紅、熱、腫、痛']]); eat = 0; await f.press('又來更多，派特別的兵', '🛡️ 放出抗體'); st = 3; t0 = 0; await f.say('抗體黏住，消滅它', 3600); await f.ask('哪一道會記住敵人？', '第三道', [['第一道', '皮膚不認得誰是誰'], ['第三道']]); k.win('皮膚、白血球、淋巴球');
    }),

    'g7_k44-5': game('打疫苗，身體學到什麼？', async (k, f) => {
      const I = k.images(D, ['syringe']), J = k.images('g7-2', ['virus']); let n = 0, u = 0, v = 0; const X = q => 34 + q * 280, hump = (q, a, r, h, w) => q < a ? 0 : h * Math.pow((q - a) / r, 2) * Math.exp(2 * (1 - (q - a) / r)) * w + 0, C = q => hump(q, .08, .13, 26, 1) + hump(q, .55, .07, 104, 1) + (q > .6 ? 18 * Math.min(1, (q - .6) * 5) : 0);
      stage(k, [I, J], (x, dt) => { if(n) u = Math.min(1, u + dt / 2.4); if(n > 1) v = Math.min(1, v + dt / 2.4); const m = n ? .08 + u * .44 + v * .46 : 0; x.fillStyle = 'rgba(255,255,255,.88)'; rr(x, 8, 6, 324, 184, 10); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.6; x.beginPath(); x.moveTo(34, 24); x.lineTo(34, 156); x.lineTo(322, 156); x.stroke(); txt(x, '抗體的量', 40, 20, 12, INK, 'left'); txt(x, '時間', 306, 170, 12); x.strokeStyle = HOT; x.lineWidth = 3; x.beginPath(); for(let q = 0; q <= m; q += .005) x.lineTo(X(q), 154 - C(q)); x.stroke(); if(n){ put(x, I.syringe, X(.08), 168, 34); txt(x, '打疫苗', X(.08) + 62, 178, 12); } else put(x, I.syringe, 178, 90, 90); if(n > 1){ put(x, J.virus, X(.55), 170, 30); txt(x, '真病毒', X(.55) + 40, 178, 12); } });
      await f.press('疫苗很像病原體，但不致病', '💉 打疫苗'); n = 1; k.say('身體慢慢做出抗體'); await f.until(() => u === 1); await f.say('第一次比較慢、比較少', 1900, ''); await f.press('過了很久，真的來了', '🦠 病毒入侵'); n = 2; k.say('這次會怎樣？'); await f.until(() => v === 1); await f.say('又快又多！', 1900);
      await f.ask('為什麼第二次這麼快？', '身體記得它', [['病毒變弱了', '淋巴球有特別的能力'], ['身體記得它']]); await f.ask('疫苗用到第幾道防線？', '第三道', [['第三道'], ['第一道', '會記憶的是哪一道？']]); await f.ask('把花粉當敵人，叫？', '過敏', [['感冒', '花粉本來沒有害'], ['過敏']]); k.win('疫苗讓身體先記住敵人');
    }),

    'g7_k44-6': game('心臟自己也需要血嗎？', async (k, f) => {
      const I = k.images(D, ['heart', 'clear', 'clog']), J = k.images('g7-2', ['rbc']); let st = 0, c = 0, d = 0;
      stage(k, [I, J], (x, dt, t) => { c += ((st > 0 ? 1 : 0) - c) * Math.min(1, dt * 1.6); d += ((st > 1 ? 1 : 0) - d) * Math.min(1, dt * 1.6); const b = 1 - .05 * Math.max(0, Math.sin(t * (st === 1 ? 4 : 7))); put(x, I.heart, 88, 92, 150 * b); if(c > .3 && d < .6) glow(x, 100, 120, 50, '90,40,120', .6 * c * (1 - d)); const h = 104 * (1 + d * .22); dot(x, 252, 78, h * .24, '#9c2420'); put(x, I.clear, 252, 78, h, { alpha: clamp(1 - c, .001, 1) }); if(c > .01) put(x, I.clog, 252, 78, h, { alpha: c, shadow: c > .5 }); const fl = mixN(1, .3, c) + d * .45; x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, 186, 158, 134, 24, 12); x.fill(); x.fillStyle = fl < .5 ? HOT : OK; rr(x, 186, 158, 134 * Math.min(1, fl), 24, 12); x.fill(); txt(x, '血流量', 253, 170, 13, INK); });
      await f.say('心臟表面有冠狀動脈', 2000, ''); await f.ask('它負責什麼？', '送血給心臟肌肉', [['送血給腦', '看它包在誰的外面'], ['送血給心臟肌肉']]); await f.press('血管裡堆了很多油脂', '⏩ 過很多年'); st = 1; await f.say('血流變少，心肌缺氧', 2500, 'no'); await f.ask('這時候會有什麼感覺？', '胸口痛', [['胸口痛'], ['肚子餓', '缺氧的是心臟']]);
      await f.press('含一顆硝化甘油', '💊 變成一氧化氮'); st = 2; await f.say('血管放鬆變寬，血流變多', 2600); await f.ask('一氧化氮讓血管怎樣？', '擴張', [['收縮', '看看血管變大還是變小'], ['擴張']]); await f.ask('油脂不見了嗎？', '還在', [['不見了', '只是血管變寬了'], ['還在']]); k.win('冠狀動脈養活心臟自己');
    }),
  };
});
