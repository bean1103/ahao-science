/* 七上第一章的課本關鍵字小互動。畫法從 kw-play-g8.js 和 kw-play-g7.js 的 KW_PLAY.kit 來，要排在它們後面載入。
   圖片在 kw-art/g7-1；發霉的比例、水面高度、倍率、模糊、影像方向都在這裡計算。 */
KW_PLAY.add(({ W, H, INK, clamp, dot, rr, txt, arrow, label, ring }) => {
  const { HOT, COLD, ease, mixN, ground, put, pill, glow, chip, hole, glide, game, scene, morph, pic, board, sugar, spark } = KW_PLAY.kit;
  const D = 'g7-1', GREEN = '#3f8f3a';

  /* 圖上固定的位置（佔整張圖的比例），換圖時只改這裡 */
  const SHELF = [.285, .78];                                // 冰箱裡放吐司的位置
  const CYL = { level: .455 };                            // 量筒的水面（凹面最低的地方）
  const FIRE = [.72, .42];                                // 翻倒的酒精燈，火的中心
  const SCOPE = { 目鏡: [.2, .05], 物鏡: [.64, .47], 載物臺: [.64, .58], 調節輪: [.18, .67], 細: [.37, .745] }; // 複式顯微鏡的零件

  const at = (im, cx, cy, h, p) => [cx + (p[0] - .5) * h * im.width / im.height, cy + (p[1] - .5) * h];
  // 顯微鏡裡看到的圓形視野；paint 在圓裡面畫
  function lens(x, cx, cy, r, paint){ x.save(); x.shadowColor = 'rgba(50,40,30,.45)'; x.shadowBlur = 10; x.shadowOffsetY = 4; dot(x, cx, cy, r + 5, '#3c444d'); x.restore(); x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.fillStyle = '#eef3f5'; x.fillRect(cx - r, cy - r, r * 2, r * 2); paint(); x.restore(); }
  // 把圖鋪滿圓，z 是放大幾倍，p 是放大後要對準的點
  const fill = (x, im, cx, cy, r, z, p) => { const h = r * 2.1 * z, w = h * im.width / im.height, q = Math.max(1, r * 2.1 / w); const m = p ? 1 - 1 / z : 0, a = p ? (p[0] - .5) * m : 0, b = p ? (p[1] - .5) * m : 0; x.drawImage(im, cx - w * q * (.5 + a), cy - h * q * (.5 + b), w * q, h * q); };
  // 照順序慢慢換圖：v 是 0 到 n-1
  function steps(x, ims, v, cx, cy, h){ const i = clamp(Math.floor(v), 0, ims.length - 1), u = v - i; put(x, ims[i], cx, cy, h); if(u > 0 && ims[i + 1]) put(x, ims[i + 1], cx, cy, h, { alpha: clamp(u, 0, 1), shadow: false }); }
  // 實驗桌：淺色石面
  const bench = (x, y) => { const g = x.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#eeeeec'); g.addColorStop(1, '#dcdcd8'); x.fillStyle = g; x.fillRect(0, y, W, H - y); x.fillStyle = 'rgba(90,80,70,.25)'; x.fillRect(0, y, W, 1); };
  // 倒扣的紙箱：用打開的紙箱圖上的紙板當材質，拼出正面和上面
  function carton(x, im, cx, by, w, h){
    const a = cx - w / 2, b = by - h, d = 20, T = [.2, .025, .6, .16].map((v, i) => v * (i % 2 ? im.height : im.width));
    x.save(); x.shadowColor = 'rgba(40,25,10,.45)'; x.shadowBlur = 10; x.shadowOffsetY = 5; x.fillStyle = '#b98a58'; x.fillRect(a, b, w, h); x.restore();
    x.drawImage(im, ...T, a, b, w, h); const g = x.createLinearGradient(a, b, a, by); g.addColorStop(0, 'rgba(255,235,205,.12)'); g.addColorStop(1, 'rgba(70,40,10,.28)'); x.fillStyle = g; x.fillRect(a, b, w, h);
    x.save(); x.beginPath(); x.moveTo(a, b); x.lineTo(a + 12, b - d); x.lineTo(a + w - 12, b - d); x.lineTo(a + w, b); x.clip(); x.drawImage(im, ...T, a, b - d, w, d); x.fillStyle = 'rgba(255,240,215,.3)'; x.fillRect(a, b - d, w, d); x.restore();
    x.fillStyle = 'rgba(235,215,175,.75)'; x.fillRect(cx - 9, b - d, 18, d + 26); x.strokeStyle = 'rgba(90,55,20,.45)'; x.lineWidth = 1; x.beginPath(); x.moveTo(a, b); x.lineTo(a + w, b); x.stroke();
  }
  const table = (x, y) => { const g = x.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#c99a67'); g.addColorStop(1, '#a87646'); x.fillStyle = g; x.fillRect(0, y, W, H - y); };
  const choose = (k, m, bs) => new Promise(r => { k.say(m); k.buttons(bs.map(([s, v]) => [s, () => { k.buttons([]); r(v); }])); });

  return {
    /* ===== 1-1 多采多姿的生命世界 ===== */
    'g7_k11-1': game('石頭玉是石頭，還是生物？', async (k, f) => {
      const I = k.images(D, ['squirrel', 'bean2', 'robot', 'lithops', 'stalactite']), J = k.images('g7-2', ['stone']);
      k.say('分分看，誰是生物？'); await board(k, f, [I, J], [[I, 'squirrel', '松鼠', 'y', '松鼠會吃、會長大', '牠會吃、會長大'], [J, 'stone', '石頭', 'n', '石頭不會長大', '它不會吃，也不會長大'], [I, 'lithops', '石頭玉', 'y', '它會長大，還會開花', '它是植物，會開花喔'], [I, 'robot', '機器人', 'n', '它不會代謝和生殖', '它會動，但不會長大'], [I, 'bean2', '豆苗', 'y', '豆苗會長高、結豆子', '植物也是生物'], [I, 'stalactite', '鐘乳石', 'n', '只是礦物質堆起來', '它沒有細胞喔']].map(([S, n, s, want, say, no]) => ({ im: () => S[n], s, want, say, no })),
        [{ id: 'y', s: '生物', c: GREEN }, { id: 'n', s: '非生物' }]);
      await f.ask('哪個是生物才會做的事？', '代謝和生殖', [['會移動', '機器人也會移動'], ['代謝和生殖']]); await f.ask('不會生寶寶的貓，是生物？', '是', [['不是', '牠還是會代謝、長大'], ['是']]); k.win('代謝、生長、感應、生殖');
    }),

    'g7_k11-2': game('吃下去的飯，變成什麼？', async (k, f) => {
      const I = k.images('g7-2', ['person', 'apple', 'muscle']), A = { x: 268, y: 92, want: 'm', no: '拖到嘴巴那裡' }; let st = 0, u = 0, t = 0; const B = [120, 98], S = [...Array(8)].map((_, i) => [Math.cos(i * .785), Math.sin(i * .785)]);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; if(st) u = Math.min(1, u + dt / 2.2); ground(x); glide([A], dt); put(x, I.person, 96, 98, 184);
        if(!st) put(x, I.apple, A.x, A.y, 62); const q = ease(u);
        if(st === 1){ put(x, I.apple, 230, 92, 84 * (1 - q * .9), { alpha: 1 - q }); S.forEach(([a, b]) => { x.globalAlpha = q; sugar(x, 230 + a * 54 * q, 92 + b * 54 * q, 8); }); x.globalAlpha = 1; pill(x, '養分', 230, 180, INK, 13); }
        if(st === 2) S.forEach(([a, b], i) => { if(i < 4){ const px = mixN(230 + a * 54, 180 + i * 34, q), py = mixN(92 + b * 54, 52, q); if(q < .6) sugar(x, px, py, 8); else spark(x, px, py + Math.sin(t * 6 + i) * 3, 11, 1); } else { const px = mixN(230 + a * 54, 190 + (i - 4) * 28, q), py = mixN(92 + b * 54, 134, q); x.globalAlpha = 1 - clamp((u - .7) / .3, 0, 1); sugar(x, px, py, 8); x.globalAlpha = 1; } });
        if(st === 2){ put(x, I.muscle, 232, 134, 30, { alpha: clamp((u - .7) / .3, 0, 1) }); if(u > .7){ pill(x, '能量', 232, 82, HOT, 13); pill(x, '肌肉', 232, 166, INK, 13); } }
      });
      k.say('把蘋果拖給他吃'); await f.place([A], [{ id: 'm', x: 96, y: 60, w: 110, h: 130, at: () => [96, 46] }]); await f.press('身體怎麼用這顆蘋果？', '分解它'); st = 1; u = 0; k.say('大東西變成小養分'); await f.until(() => u === 1); await f.wait(900);
      await f.press('小養分拿去做什麼？', '用掉養分'); st = 2; u = 0; k.say('產生能量，也合成肌肉', 'ok'); await f.until(() => u === 1); await f.wait(1800);
      await f.ask('把小養分組成肌肉，叫？', '合成', [['分解', '分解是把大的變小'], ['合成']]); await f.ask('植物行光合作用，算代謝嗎？', '算', [['算'], ['不算', '它在合成養分喔']]); k.win('分解和合成，都是代謝');
    }),

    'g7_k11-3': game('豆苗變高，鐘乳石也算生長？', async (k, f) => {
      const I = k.images(D, ['bean1', 'bean2', 'bean3', 'bean4', 'stalactite']); let v = 0, u = 0;
      k.draw((x, dt) => { if(!k.ready(I)) return; u += (v - u) * Math.min(1, dt * 5); ground(x); steps(x, [I.bean1, I.bean2, I.bean3, I.bean4], u * 3, 92, 92, 164); x.save(); x.beginPath(); x.rect(180, 14, 160, 170); x.clip(); put(x, I.stalactite, 256, 14 + (60 + u * 70) / 2, 60 + u * 70); x.restore(); x.fillStyle = '#8b7a66'; x.fillRect(190, 0, 132, 16); txt(x, '豆苗', 92, 184, 13); txt(x, '鐘乳石', 256, 184, 13); pill(x, u < .5 ? '剛開始' : '過了很久', 172, 26, INK, 12); });
      k.say('往右拉，讓時間過去'); k.slider(['現在', '很久以後'], 0, n => { v = n / 100; }); await f.until(() => u > .93); v = 1; await f.say('兩個都變長了', 1700);
      await f.ask('豆苗長高，是因為？', '細胞變多變大', [['泥土堆上去', '豆苗是由細胞組成的'], ['細胞變多變大']]); await f.ask('鐘乳石變長，是因為？', '礦物質堆積', [['礦物質堆積'], ['細胞變多', '石頭沒有細胞']]); await f.ask('長到會開花、結豆子，叫？', '發育', [['生長', '生長是體積變大'], ['發育']]); k.win('變大是生長，成熟是發育');
    }),

    'g7_k11-4': game('植物不會走，會動嗎？', async (k, f) => {
      const I = k.images('g7-5', ['mimosa', 'mimosa-shut', 'sprout', 'sprout-bent']); let st = 0, go = 0, u = 0, t = 0;
      k.draw((x, dt) => { if(!k.ready(I)) return; t += dt; if(go) u = Math.min(1, u + dt / (st ? 3 : 1)); if(!st){ morph(x, I.mimosa, I['mimosa-shut'], ease(u)); if(!go) ring(x, 215, 62, t, 12); } else { morph(x, I.sprout, I['sprout-bent'], ease(u)); if(go) glow(x, 335, 40, 150, '255,214,90', .75); } });
      await new Promise(r => { k.say('點一下含羞草的葉子'); k.tap((px) => { if(px < 110 || go) return; go = 1; k.tap(() => {}); r(); }, [[215, 62]]); }); await f.say('葉子合起來了！', 2200); st = 1; go = u = 0;
      await f.press('把燈放在豆苗的右邊', '💡 開燈'); go = 1; k.say('等幾天看看'); await f.until(() => u === 1); await f.say('豆苗彎向有光的地方', 2000);
      await f.ask('豆苗感應到什麼？', '光', [['聲音', '燈在右邊，它往右彎'], ['光']]); await f.ask('植物會感應環境嗎？', '會', [['會'], ['不會', '想想剛剛的含羞草']]); k.win('察覺變化，做出反應');
    }),

    'g7_k11-5': game('生物怎麼有下一代？', async (k, f) => {
      const I = k.images(D, ['nest-egg', 'nest-chick', 'bean1', 'bean4']); let v = 0, u = 0, t = 0, st = 0, go = 0;
      k.draw((x, dt) => { if(!k.ready(I)) return; t += dt; ground(x); if(!st){ u += (v - u) * Math.min(1, dt * 5); const s = clamp((u - .55) / .3, 0, 1), sh = u > .3 && s < 1 ? Math.sin(t * 30) * 1.6 : 0; put(x, I['nest-egg'], 170 + sh, 104, 150, { alpha: 1 - s * .999 }); if(s) put(x, I['nest-chick'], 170, 104, 150, { alpha: s, shadow: false }); pill(x, '第 ' + Math.round(u * 14) + ' 天', 292, 22, INK, 13); return; }
        if(go) go = Math.min(1, go + dt / 2.4); put(x, I.bean4, 96, 92, 168); txt(x, '上一代', 96, 186, 12); if(go){ const q = clamp(go * 2, 0, 1); x.globalAlpha = 1; arrow(x, 152, 110, 152 + 40 * q, 110, 4, HOT); if(go > .5){ put(x, I.bean1, 250, 92, 168, { alpha: (go - .5) * 2 }); txt(x, '新的豆苗', 250, 186, 12); } } });
      k.say('往右拉，讓鳥媽媽孵蛋'); k.slider(['第 1 天', '第 14 天'], 0, n => { v = n / 100; }); await f.until(() => u > .94); v = 1; await f.say('小鳥孵出來了！', 2000); st = 1;
      await f.press('豆莢裡的種子，種下去', '🌱 種下去'); go = .01; k.say('等它發芽'); await f.until(() => go === 1); await f.say('長出新的豆苗了', 1900);
      await f.ask('開花植物靠什麼生下一代？', '種子', [['葉子變大', '那是生長'], ['種子']]); await f.ask('生殖是什麼意思？', '產生新個體', [['產生新個體'], ['自己變大', '那是生長']]); k.win('生殖讓生命延續下去');
    }),

    'g7_k11-6': game('生物住得多高、多深？', async (k, f) => {
      const I = k.images(D, ['bio-peak', 'bio-forest', 'bio-reef', 'bio-trench']); let v = 0, u = 0; const S = [['bio-peak', 9000], ['bio-forest', 500], ['bio-reef', -20], ['bio-trench', -10000]];
      const km = q => q < .5 ? 10 - q * 20 : -(q - .5) * 20, name = h => h > 3 ? '高空' : h > .6 ? '山上' : h > 0 ? '陸地' : h > -1 ? '淺海' : '深海';
      k.draw((x, dt) => { if(!k.ready(I)) return; u += (v - u) * Math.min(1, dt * 5); const h = km(u); scene(x, I['bio-peak']); scene(x, I['bio-forest'], clamp((4 - h) / 2.5, 0, 1)); scene(x, I['bio-reef'], clamp((.3 - h) / .6, 0, 1)); scene(x, I['bio-trench'], clamp((-h - 2) / 5, 0, 1));
        x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, 8, 8, 58, 180, 9); x.fill(); const g = x.createLinearGradient(0, 20, 0, 176); g.addColorStop(0, '#a9dcf7'); g.addColorStop(.49, '#dff1fa'); g.addColorStop(.5, '#3f9ed0'); g.addColorStop(1, '#0c2344'); x.fillStyle = g; rr(x, 16, 20, 10, 156, 4); x.fill(); txt(x, '+10', 46, 22, 11); txt(x, '海面', 46, 98, 11); txt(x, '−10', 46, 174, 11); const y = 20 + u * 156; x.fillStyle = HOT; x.beginPath(); x.moveTo(28, y); x.lineTo(38, y - 6); x.lineTo(38, y + 6); x.fill(); pill(x, name(h) + ' ' + Math.abs(h).toFixed(0) + ' 公里', 278, 20, INK, 13); });
      k.say('往右拉，從高空到深海'); k.slider(['高空', '深海'], 0, n => { v = n / 100; }); await f.until(() => u > .95); v = 1; await f.say('這麼深，還有魚！', 2000);
      await f.ask('生物圈上下大約多厚？', '20 公里', [['20 公里'], ['2000 公里', '上 10 公里，下 10 公里']]); await f.ask('空氣和水，算生物圈嗎？', '算', [['不算', '生物要有環境才能活'], ['算']]); await f.ask('生物圈的範圍會變嗎？', '會', [['會'], ['不會', '找到新生物就會改']]); k.win('所有生物和生存環境');
    }),

    'g7_k11-7': game('枯葉蝶為什麼像枯葉？', async (k, f) => {
      const I = k.images(D, ['bear', 'cactus', 'deadleaf', 'treefrog', 'inchworm']);
      k.say('牠們的特徵，有什麼用？'); await board(k, f, [I], [['deadleaf', '枯葉蝶', 'h', '像枯葉，敵人找不到', '牠看起來像什麼？'], ['bear', '北極熊', 'c', '厚毛和厚脂肪，很保暖', '牠住在冰天雪地'], ['cactus', '仙人掌', 'w', '葉子變針，少失水', '它住在沙漠'], ['treefrog', '樹蛙', 'h', '綠色躲在葉子裡', '牠的顏色和葉子一樣']].map(([n, s, want, say, no]) => ({ im: () => I[n], s, want, say, no })),
        [{ id: 'c', s: '抵抗寒冷', size: 1 }, { id: 'w', s: '留住水分', size: 1 }, { id: 'h', s: '隱藏自己', size: 2 }]);
      k.draw(x => { if(!k.ready(I)) return; ground(x); put(x, I.inchworm, 170, 88, 150); txt(x, '尺蠖', 170, 182, 14); });
      await f.ask('牠的樣子像什麼？', '小樹枝', [['小石頭', '看牠細細長長的'], ['小樹枝']]); await f.ask('外形像別的東西，叫？', '擬態', [['擬態'], ['保護色', '保護色是顏色相近']]); await f.ask('深海沒有綠藻，因為缺少？', '陽光', [['水', '海裡都是水'], ['陽光']]); k.win('構造和體色，適應環境');
    }),

    /* ===== 1-2 探究自然的科學方法 ===== */
    'g7_k12-1': game('吐司發霉，科學家怎麼查？', async (k, f) => {
      const I = k.images(D, ['fridge', 'toast0', 'toast2']), N = ['觀察', '提出問題', '查資料', '形成假說', '做實驗', '分析結果', '提出結論']; let n = 0, note = '';
      k.draw(x => { if(!k.ready(I)) return; ground(x); put(x, I.fridge, 64, 60, 112); const p = at(I.fridge, 64, 60, 112, SHELF); put(x, I.toast0, p[0], p[1], 27, { shadow: false }); put(x, I.toast2, 166, 66, 74); txt(x, '冰箱 4℃', 64, 124, 11); txt(x, '室溫 25℃', 166, 124, 11); if(note){ x.fillStyle = 'rgba(255,255,255,.92)'; rr(x, 214, 26, 120, 70, 10); x.fill(); note.split('\n').forEach((s, i, a) => txt(x, s, 274, 61 + (i - (a.length - 1) / 2) * 20, 13)); }
        N.forEach((s, i) => { const r = i > 3, a = r ? 76 + (i - 4) * 94 : 44 + i * 84, b = r ? 181 : 151; x.globalAlpha = i < n ? 1 : .35; x.fillStyle = i < n ? '#2f9e5f' : '#8a8071'; rr(x, a - 39, b - 12, 78, 24, 12); x.fill(); txt(x, i < n ? (i + 1) + ' ' + s : String(i + 1), a, b, 12, '#fff'); x.globalAlpha = 1; }); });
      const Q = [['一開始，先做什麼？', '直接下結論', '還沒看清楚呢', '只有室溫的\n發霉了'], ['觀察完，接著？', '提出結論', '先問一個問題', '發霉和溫度\n有關嗎？'], ['有了問題，接著？', '分析結果', '還沒有結果呢', '書上說黴菌\n喜歡溫暖'], ['查完資料，接著？', '提出結論', '先有一個推測', '低溫可能\n不易發霉'], ['有了假說，接著？', '直接相信它', '假說要驗證', '兩種溫度\n各放 10 天'], ['實驗做完，接著？', '重新許願', '看看數據說什麼', '室溫的\n霉比較多'], ['最後一步是？', '再買吐司', '把答案說出來', '低溫能減慢\n吐司發霉']];
      for(let i = 0; i < 7; i++){ const [q, bad, why, s] = Q[i]; await f.ask(q, N[i], i % 2 ? [[N[i]], [bad, why]] : [[bad, why], [N[i]]]); n++; note = s; await f.say('對！第 ' + n + ' 步', 1700); } k.win('從觀察開始，一共七步');
    }),

    'g7_k12-2': game('哪句話可以用實驗查？', async (k, f) => {
      const L = [['低溫可能不易發霉', 'y', '放冰箱比比看就知道', '可以放冰箱比比看'], ['吐司今天心情不好', 'n', '心情沒辦法測量', '吐司的心情怎麼量？'], ['溼度可能影響發霉', 'y', '噴水比比看就知道', '可以噴水比比看'], ['發霉是命中注定', 'n', '命運沒辦法做實驗', '命運要怎麼做實驗？']], done = { y: [], n: [] }; let cur = null;
      const I = k.images(D, ['toast1']);
      k.draw((x, dt) => { if(!k.ready(I)) return; ground(x); put(x, I.toast1, 170, 40, 68); [['y', '可以驗證', 88, GREEN], ['n', '不能驗證', 252, INK]].forEach(([id, s, a, c]) => { hole(x, a - 78, 80, 156, 76, false); txt(x, s, a, 92, 13, c); done[id].forEach((q, i) => txt(x, q, a, 114 + i * 20, 13, '#2f7d4f')); }); if(cur){ glide([cur], dt); if(!cur.ok) chip(x, cur.s, cur.x, cur.y); } });
      for(const [s, want, say, no] of L){ cur = { s, x: 170, y: 176, want, say, no }; k.say('這句能用實驗查嗎？'); await f.place([cur], [{ id: 'y', x: 88, y: 118, w: 156, h: 76 }, { id: 'n', x: 252, y: 118, w: 156, h: 76 }], () => { done[want].push(s); }); await f.say(say, 1500); }
      await f.ask('假說要用哪種語氣？', '「可能」有關', [['「一定」有關', '還沒做實驗，不能說一定'], ['「可能」有關']]); await f.ask('假說是什麼？', '可以驗證的推測', [['可以驗證的推測'], ['已證實的答案', '假說還沒做實驗']]); k.win('合理，又能用實驗驗證');
    }),

    'g7_k12-3': game('怎麼知道是冰箱的功勞？', async (k, f) => {
      const I = k.images(D, ['fridge', 'toast0', 'toast1', 'toast2']), A = { x: 146, y: 166, want: 'a', no: '一片放冰箱，一片放外面' }, B = { x: 194, y: 166, want: 'a', no: '一片放冰箱，一片放外面' }; let go = 0, tag = 0;
      k.draw((x, dt) => { if(!k.ready(I)) return; if(go) go = Math.min(1, go + dt / 3.4); ground(x); put(x, I.fridge, 84, 78, 156); if(!B.ok || !A.ok) hole(x, 214, 40, 90, 92, false); glide([A, B], dt); [A, B].forEach(i => { const cold = i.ok && i.tx < 170, h = i.ok ? cold ? 37 : 84 : 50; if(go && !cold) steps(x, [I.toast0, I.toast1, I.toast2], ease(go) * 2, i.x, i.y, h); else put(x, I.toast0, i.x, i.y, h); }); txt(x, '冰箱 4℃', 84, 168, 12); txt(x, '室溫 25℃', 259, 146, 12); if(go) pill(x, '第 ' + Math.round(go * 10) + ' 天', 170, 20, INK, 13); if(tag){ pill(x, '實驗組', 84, 186, HOT, 13); pill(x, '對照組', 259, 168, COLD, 13); } });
      const p = () => at(I.fridge, 84, 78, 156, SHELF);
      k.say('兩片吐司，要怎麼放？'); await f.place([A, B], [{ id: 'a', one: true, x: 84, y: 82, w: 110, h: 140, at: p }, { id: 'a', one: true, x: 259, y: 86, w: 110, h: 110 }], () => k.say('另一片放別的地方', 'ok'));
      await f.press('其他條件都一樣', '⏩ 過 10 天'); go = .01; k.say('看哪一片會發霉'); await f.until(() => go === 1); await f.say('冰箱那片沒發霉', 2000); await f.ask('只放冰箱一片，可以嗎？', '不行，沒得比', [['可以', '怎麼知道差在哪裡？'], ['不行，沒得比']]); tag = 1;
      await f.ask('接受低溫處理的，叫？', '實驗組', [['實驗組'], ['對照組', '對照組維持平常的樣子']]); await f.ask('放室溫的用來做什麼？', '比較', [['拿來吃', '發霉了不能吃喔'], ['比較']]); k.win('有對照組，才能比較');
    }),

    'g7_k12-4': game('種子發芽，需要光嗎？', async (k, f) => {
      const I = k.images(D, ['dish0', 'dish1', 'carton']); let box = 0, want = 0, day = 0, go = false;
      k.draw((x, dt) => { if(!k.ready(I)) return; box += (want - box) * Math.min(1, dt * 4); if(go) day = Math.min(1, day + dt / 3.2); ground(x); table(x, 150); glow(x, 340, 0, 150, '255,220,120', .8); [[92], [250]].forEach(([a]) => { put(x, I.dish0, a, 122, 74, { alpha: 1 }); if(day) put(x, I.dish1, a, 122, 74, { alpha: ease(day), shadow: false }); }); if(box > .01){ x.globalAlpha = Math.min(1, box * 1.6); carton(x, I.carton, 92, mixN(20, 164, box), 138, 92); x.globalAlpha = 1; } txt(x, box > .5 || want ? '沒有光' : '第一盤', 92, 184, 13, '#fff'); txt(x, '有光', 250, 184, 13, '#fff'); if(go) pill(x, '第 ' + Math.round(day * 7) + ' 天', 170, 20, INK, 13); });
      await f.ask('兩盤要有幾個地方不同？', '1 個', [['1 個'], ['3 個', '那就不知道是誰造成的']]); await f.press('只改變「光」', '📦 蓋上紙箱'); want = 1; await f.say('水和溫度都一樣', 1700); await f.press('等種子發芽', '⏩ 過 7 天'); go = true; k.say('紙箱裡會發芽嗎？'); await f.until(() => day === 1); await f.press('打開看看', '📦 拿開紙箱'); want = 0; await f.wait(900); await f.say('兩盤都發芽了！', 2000);
      await f.ask('這次故意改變的是？', '光', [['水量', '兩盤的水一樣多'], ['光']]); await f.ask('綠豆發芽需要光嗎？', '不需要', [['需要', '沒有光的也發芽了'], ['不需要']]); k.win('故意改變的，只能有一個');
    }),

    'g7_k12-5': game('這個實驗，哪裡不公平？', async (k, f) => {
      const I = k.images(D, ['toast0', 'brown', 'spray']), P = [[262, 76, 40], [318, 60, 24], [262, 146, 26]], M = ['吐司換成同一種', '不要只有一邊噴水', '天數也要一樣']; const ok = new Set(); let t = 0;
      k.draw((x, dt) => { if(!k.ready(I)) return; t += dt; ground(x); x.strokeStyle = 'rgba(59,42,30,.3)'; x.lineWidth = 2; x.beginPath(); x.moveTo(170, 20); x.lineTo(170, 180); x.stroke(); put(x, I.toast0, 84, 76, 88); if(ok.has(0)) put(x, I.toast0, 254, 76, 88); else put(x, I.brown, 254, 76, 104); if(!ok.has(1)) put(x, I.spray, 318, 62, 66); pill(x, '放 10 天', 84, 146, INK, 14); pill(x, ok.has(2) ? '放 10 天' : '放 3 天', 254, 146, ok.has(2) ? GREEN : INK, 14); pill(x, '4℃', 84, 176, COLD, 14); pill(x, '25℃', 254, 176, HOT, 14); });
      await new Promise(r => { k.say('點出 3 個不公平的地方'); k.tap((px, py) => { if(ok.size > 2) return; if(py > 163){ k.say('點別的，溫度是故意改的', 'no'); return; } const i = P.findIndex((p, j) => !ok.has(j) && Math.hypot(px - p[0], py - p[1]) < p[2]); if(i < 0) return; ok.add(i); k.say('點對了！' + M[i], 'ok'); if(ok.size > 2){ k.tap(() => {}); r(); } }, () => [...P.map((p, j) => j === 2 ? [284, 146] : p).filter((_, j) => !ok.has(j)), [278, 176], [118, 146], [84, 76]]); });
      await f.wait(1900); await f.ask('現在兩邊只差什麼？', '溫度', [['溫度'], ['吐司的大小', '已經換成一樣的了']]); await f.ask('保持相同的條件，叫？', '控制變因', [['操作變因', '操作變因是故意改的'], ['控制變因']]); await f.ask('為什麼要保持相同？', '才能公平比較', [['才能公平比較'], ['比較好看', '想想剛剛哪裡不公平']]); k.win('其他條件，全部都一樣');
    }),

    'g7_k12-6': game('要量什麼，才知道結果？', async (k, f) => {
      const I = k.images(D, ['toast0', 'toast1', 'toast2']); let v = 0, u = 0;
      k.draw((x, dt) => { if(!k.ready(I)) return; u += (v - u) * Math.min(1, dt * 5); ground(x); put(x, I.toast0, 62, 84, 104); steps(x, [I.toast0, I.toast1, I.toast2], ease(u) * 2, 172, 84, 104); txt(x, '4℃', 62, 152, 14, COLD); txt(x, '25℃', 172, 152, 14, HOT); pill(x, '第 ' + Math.round(u * 10) + ' 天', 117, 180, INK, 13);
        x.fillStyle = 'rgba(255,255,255,.92)'; rr(x, 236, 10, 98, 176, 10); x.fill(); txt(x, '發霉比例', 285, 26, 13); x.fillStyle = INK; x.fillRect(246, 156, 78, 2); const q = ease(u) < .5 ? ease(u) * 50 : 25 + (ease(u) - .5) * 110, p = Math.round(q); x.fillStyle = HOT; rr(x, 291, 156 - p * 1.15, 24, Math.max(1, p * 1.15), 3); x.fill(); txt(x, '0%', 266, 146, 13, COLD); txt(x, p + '%', 303, 146 - p * 1.15, 13, HOT); txt(x, '4℃', 266, 170, 12); txt(x, '25℃', 303, 170, 12); });
      k.say('往右拉，看 10 天的變化'); k.slider(['第 0 天', '第 10 天'], 0, n => { v = n / 100; }); await f.until(() => u > .95); v = 1; await f.say('室溫的霉越來越多', 2000);
      await f.ask('這個實驗最後量什麼？', '發霉的比例', [['冰箱的大小', '看右邊的圖在量什麼'], ['發霉的比例']]); await f.ask('溫度是哪一種變因？', '操作變因', [['操作變因'], ['應變變因', '溫度是我們故意改的']]); await f.ask('量出來的結果，叫？', '應變變因', [['控制變因', '控制變因是保持相同的'], ['應變變因']]); k.win('故意改、保持同、量結果');
    }),

    'g7_k12-7': game('看一次，就能下結論嗎？', async (k, f) => {
      const I = k.images('g7-2', ['onion-stain', 'stoma-open', 'cheek', 'muscle-tissue']), T = [['onion-stain', '洋蔥'], ['stoma-open', '葉子'], ['cheek', '人的口腔'], ['muscle-tissue', '動物的肌肉']]; let n = 0, r = 1;
      k.draw((x, dt) => { if(!k.ready(I)) return; r = Math.min(1, r + dt * 2.5); ground(x); lens(x, 104, 98, 82, () => { if(n){ x.globalAlpha = r; fill(x, I[T[n - 1][0]], 104, 98, 82, T[n - 1][0] === 'cheek' ? .8 : 1.15); x.globalAlpha = 1; } }); T.forEach((q, i) => { const on = i < n; x.fillStyle = on ? '#2f9e5f' : 'rgba(255,255,255,.7)'; rr(x, 212, 18 + i * 42, 116, 32, 9); x.fill(); txt(x, on ? '✓ ' + q[1] : '？', 270, 34 + i * 42, 14, on ? '#fff' : INK); }); });
      await f.press('用顯微鏡看看洋蔥', '🔬 看洋蔥'); n = 1; r = 0; await f.say('洋蔥有細胞', 1700); await f.ask('所以全部的生物都有細胞？', '還不能確定', [['確定', '只看了一種生物喔'], ['還不能確定']]);
      for(const [m, b, s] of [['換別的生物看看', '🔬 看葉子', '葉子也有細胞'], ['再換一種', '🔬 看人的口腔', '人也有細胞'], ['再換一種', '🔬 看動物肌肉', '動物也有細胞']]){ await f.press(m, b); n++; r = 0; await f.say(s, 1600); }
      await f.ask('很多人重複驗證都一樣？', '假說變成學說', [['假說變成學說'], ['不用再研究', '科學會一直檢查']]); await f.ask('以後找到新證據呢？', '學說會修正', [['學說永遠不變', '有新證據就要檢查'], ['學說會修正']]); k.win('多次驗證，才成為學說');
    }),

    /* ===== 1-3 進入實驗室 ===== */
    'g7_k13-1': game('酒精燈翻倒了，怎麼辦？', async (k, f) => {
      const I = k.images(D, ['spill', 'rag', 'cap', 'goggles']), J = k.images('g8-5', ['lamp']); let st = 0, u = 0, go = false, t = 0; const S = [['rag', '溼抹布'], ['cap', '燈罩'], ['goggles', '護目鏡']];
      k.draw((x, dt) => { if(!k.ready(I) || !k.ready(J)) return; t += dt; if(go) u = Math.min(1, u + dt / .8); ground(x); bench(x, 96); const q = ease(u);
        if(!st){ put(x, I.spill, 104, 112, 112); if(u < .9){ const p = at(I.spill, 104, 112, 112, FIRE); glow(x, p[0], p[1], 66 + Math.sin(t * 9) * 8, '255,140,40', .55 * (1 - q)); } } else { const on = u < .8; if(on){ glow(x, 104, 46, 50, '255,190,80', .6); put(x, J.lamp, 104, 104, 134); } else { x.save(); x.beginPath(); x.rect(0, 74, 200, 120); x.clip(); put(x, J.lamp, 104, 104, 134); x.restore(); } }
        S.forEach(([n, s], i) => { const use = go && i === st, a = use ? mixN(276, 104, q) : 276, b = use ? mixN(34 + i * 58, st ? 62 : 104, q) : 34 + i * 58; put(x, I[n], a, b, use ? mixN(40, st ? 54 : 96, q) : 40); if(!use) txt(x, s, 276, 60 + i * 58, 12); }); });
      const tap = (m, ok, no) => new Promise(r => { k.say(m); k.tap((px, py) => { if(px < 210 || go) return; const i = clamp(Math.floor((py - 6) / 58), 0, 2); if(i === ok){ go = true; k.tap(() => {}); r(); } else k.say('點別的，' + no[i], 'no'); }, [[276, 34], [276, 92], [276, 150]]); });
      await tap('點一樣東西，把火滅掉', 0, { 1: '燈罩太小了', 2: '它保護眼睛' }); await f.say('溼抹布蓋住，火熄了', 2200); st = 1; u = 0; go = false; await tap('點一樣東西，把燈熄掉', 1, { 0: '燈沒有翻倒', 2: '它保護眼睛' }); await f.say('平常熄燈，用燈罩蓋', 2200);
      await f.ask('手被燙到，第一步？', '沖冷水', [['擦牙膏', '先沖、再脫泡蓋送'], ['沖冷水']]); await f.ask('長頭髮做實驗要？', '綁起來', [['綁起來'], ['放下來', '頭髮可能會燒到']]); await f.ask('實驗室可以喝飲料嗎？', '不可以', [['可以', '可能會喝到藥品'], ['不可以']]); k.win('先安全，再做實驗');
    }),

    'g7_k13-2': game('量筒的水，眼睛要怎麼看？', async (k, f) => {
      const I = k.images(D, ['cylinder', 'mortar', 'tweezers']), J = k.images('g8-6', ['dropper']);
      k.say('把器材拖到它的工作'); await board(k, f, [I, J], [[J, 'dropper', '滴管', 'd', '一滴一滴加液體', '它的紅頭可以捏'], [I, 'mortar', '研缽和杵', 'm', '把東西磨成粉', '它又重又厚'], [I, 'cylinder', '量筒', 'v', '看刻度量體積', '它上面有刻度'], [I, 'tweezers', '鑷子', 't', '夾小東西', '它有兩隻腳']].map(([S, n, s, want, say, no]) => ({ im: () => S[n], s, want, say, no })), [['v', '量體積'], ['d', '滴液體'], ['m', '磨碎'], ['t', '夾東西']].map(([id, s]) => ({ id, s, one: true })));
      let v = 0, e = 20; const lv = () => at(I.cylinder, 96, 98, 184, [.5, CYL.level]);
      k.draw((x, dt) => { if(!k.ready(I)) return; const [cx, y] = lv(); e += (mixN(18, 182, v) - e) * Math.min(1, dt * 6); ground(x); put(x, I.cylinder, 96, 98, 184); const ok = Math.abs(e - y) < 5; x.strokeStyle = ok ? '#2f9e5f' : HOT; x.lineWidth = 2.4; x.setLineDash([6, 4]); x.beginPath(); x.moveTo(262, e); x.lineTo(cx, y); x.stroke(); x.setLineDash([]); dot(x, cx, y, 4, ok ? '#2f9e5f' : HOT, '#fff');
        x.save(); x.shadowColor = 'rgba(60,45,30,.35)'; x.shadowBlur = 6; x.shadowOffsetY = 3; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(258, e); x.quadraticCurveTo(284, e - 24, 312, e); x.quadraticCurveTo(284, e + 24, 258, e); x.fill(); x.restore(); ball2(x, 280, e); pill(x, ok ? '一樣高' : e < y ? '太高了' : '太低了', 284, clamp(e + 32, 30, 184) > 180 ? e - 30 : e + 32, ok ? GREEN : HOT, 13); });
      const ball2 = (x, a, b) => { const g = x.createRadialGradient(a - 3, b - 3, 1, a, b, 11); g.addColorStop(0, '#9a6a44'); g.addColorStop(1, '#4a2c18'); dot(x, a, b, 11, g); dot(x, a - 2, b, 5, '#15100c'); dot(x, a - 5, b - 4, 2.4, '#fff'); };
      k.say('拉一拉，讓眼睛看對高度'); k.slider(['高', '低'], 0, n => { v = n / 100; }); let n = 0; await f.until(() => (n = Math.abs(e - lv()[1]) < 5 ? n + 1 : 0) > 3); v = (lv()[1] - 18) / 164; await f.say('視線要和水面中央等高', 2200);
      await f.ask('量筒可以加熱嗎？', '不可以', [['可以', '量筒受熱會不準'], ['不可以']]); await f.ask('滴管可以倒過來拿嗎？', '不可以', [['不可以'], ['可以', '液體會流進紅色橡皮頭']]); await f.ask('蓋玻片要怎麼放？', '斜 45 度慢慢蓋', [['平平丟下去', '會有很多氣泡'], ['斜 45 度慢慢蓋']]); k.win('用對器材，實驗才準確');
    }),

    'g7_k13-3': game('顯微鏡的零件，找得到嗎？', async (k, f) => {
      const I = k.images(D, ['scope']); const P = ['目鏡', '物鏡', '載物臺', '調節輪'], S = ['眼睛從這裡看', '靠近標本的鏡頭', '標本放在這上面', '轉它，讓影像清楚'], h = 186, c = [112, 98]; let n = 0, t = 0; const xy = s => at(I.scope, c[0], c[1], h, SCOPE[s]);
      k.draw((x, dt) => { if(!k.ready(I)) return; t += dt; ground(x); put(x, I.scope, c[0], c[1], h); P.forEach((s, i) => { const on = i < n; x.fillStyle = on ? '#2f9e5f' : 'rgba(255,255,255,.75)'; rr(x, 232, 16 + i * 43, 98, 32, 9); x.fill(); txt(x, s, 281, 32 + i * 43, 14, on ? '#fff' : INK); if(on){ const p = xy(s); x.strokeStyle = 'rgba(47,158,95,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(232, 32 + i * 43); x.lineTo(p[0], p[1]); x.stroke(); dot(x, p[0], p[1], 5, '#2f9e5f', '#fff'); } }); });
      await f.until(() => k.ready(I));
      for(const [i, s] of P.entries()) { await new Promise(r => { k.say('點出' + s); let bad = 0; k.tap((px, py) => { const p = xy(s); if(px > 226) return; if(Math.hypot(px - p[0], py - p[1]) < 24){ n++; k.tap(() => {}); r(); } else if(++bad) k.say('點別的地方找' + s, 'no'); }, P.map(xy)); }); await f.say(S[i], 1700); }
      await f.ask('它適合看什麼？', '薄又透明的標本', [['薄又透明的標本'], ['整隻甲蟲', '光線穿不過去']]); await f.ask('鏡頭髒了，用什麼擦？', '拭鏡紙', [['衛生紙', '會刮傷鏡頭'], ['拭鏡紙']]); await f.ask('用完要換回哪支物鏡？', '低倍', [['低倍'], ['高倍', '高倍比較長，會碰到玻片']]); k.win('複式顯微鏡，看玻片標本');
    }),

    'g7_k13-4': game('整隻甲蟲，用哪臺看？', async (k, f) => {
      const I = k.images(D, ['scope', 'stereo', 'slide']), J = k.images('g7-2', ['lily', 'cheek']), K = k.images('g7-6', ['n-beetle']);
      k.draw(x => { if(!k.ready(I)) return; ground(x); put(x, I.scope, 88, 88, 160); put(x, I.stereo, 252, 88, 160); txt(x, '左邊', 88, 184, 14); txt(x, '右邊', 252, 184, 14); });
      await f.ask('哪一臺有兩個目鏡？', '右邊', [['左邊', '數數看上面的鏡筒'], ['右邊']]); await f.say('右邊是解剖顯微鏡', 1800); await f.say('兩眼一起看，有立體感', 1900);
      k.say('這些東西，用哪臺看？'); await board(k, f, [I, J, K], [[K, 'n-beetle', '甲蟲', 's', '立體的，看表面', '甲蟲又厚又不透光', [.5, .5, .8]], [I, 'slide', '洋蔥玻片', 'c', '薄又透明，光能穿過', '玻片標本薄又透明'], [J, 'lily', '花朵', 's', '立體的，看表面', '花又厚又立體'], [J, 'cheek', '口腔細胞', 'c', '細胞很小，要放大多倍', '細胞要放大幾百倍']].map(([S, n, s, want, say, no, c]) => ({ im: () => S[n], s, want, say, no, c })), [{ id: 'c', s: '複式顯微鏡', size: 2 }, { id: 's', s: '解剖顯微鏡', size: 2, c: HOT }]);
      await f.ask('哪一臺放大比較多倍？', '複式顯微鏡', [['複式顯微鏡'], ['解剖顯微鏡', '它最多大約 60 倍']]); await f.ask('眼距調整器在哪一臺？', '解剖顯微鏡', [['複式顯微鏡', '要有兩個目鏡才要調'], ['解剖顯微鏡']]); k.win('立體的，用解剖顯微鏡');
    }),

    'g7_k13-5': game('哪支物鏡，放大最多倍？', async (k, f) => {
      const I = k.images(D, ['obj4', 'obj10', 'obj40', 'eye10', 'eye15']), J = k.images('g7-2', ['onion-stain']), O = [['obj4', 4, 72], ['obj10', 10, 96], ['obj40', 40, 115]], seen = new Set(); let on = -1, z = 1, st = 0;
      k.draw((x, dt) => { if(!k.ready(I) || !k.ready(J)) return; ground(x); if(st){ put(x, I.eye10, 110, 88, 128); put(x, I.eye15, 230, 88 + 20, 88); txt(x, '10×', 110, 176, 16); txt(x, '15×', 230, 176, 16); return; }
        O.forEach(([n, m, h], i) => { const a = 34 + i * 54; if(i === on){ x.fillStyle = 'rgba(47,158,95,.2)'; rr(x, a - 25, 8, 50, 164, 9); x.fill(); } put(x, I[n], a, 20 + h / 2, h); txt(x, m + '×', a, 158, 15, i === on ? GREEN : INK); }); txt(x, '物鏡', 88, 184, 13); z += ((on < 0 ? 1 : [1, 2.5, 10][on]) - z) * Math.min(1, dt * 4); lens(x, 254, 92, 74, () => { if(on >= 0) fill(x, J['onion-stain'], 254, 92, 74, z, [.546, .24]); }); if(on >= 0) pill(x, '10 × ' + O[on][1] + '＝' + O[on][1] * 10 + ' 倍', 254, 182, HOT, 13); else txt(x, '換上物鏡', 254, 92, 14); });
      while(seen.size < 3){ const i = await choose(k, seen.size ? '再換一支比比看' : '目鏡是 10×，換上物鏡', [0, 1, 2].filter(i => !seen.has(i)).map(i => [O[i][1] + '× 物鏡', i])); on = i; seen.add(i); await f.say(['看到很多小細胞', '細胞變大了', '只看得到一兩個細胞'][i], 2000); }
      await f.ask('10×目鏡配 40×物鏡？', '400 倍', [['50 倍', '是相乘，不是相加'], ['400 倍']]); await f.ask('放大越多，看到的範圍？', '越小', [['越小'], ['越大', '剛剛 40×看到幾個細胞？']]); await f.ask('物鏡越長，倍率？', '越高', [['越低', '比比 4×和 40×的長度'], ['越高']]); st = 1; await f.ask('目鏡越長，倍率？', '越低', [['越低'], ['越高', '看圖，10×比較長']]); k.win('總倍率＝目鏡×物鏡');
    }),

    'g7_k13-6': game('影像糊糊的，轉哪個輪？', async (k, f) => {
      const I = k.images(D, ['scope']), J = k.images('g7-2', ['onion-stain']); let c = 0, fi = 0, cs = 0, fs = 0, st = 0, dark = 0; const lv = [];
      const err = () => st ? Math.min(.14, Math.abs(fs - .7) * .2) : Math.max(.14, Math.abs(cs - .6) * 1.6);
      // 模糊：先縮小再放大，越小越糊
      const blur = im => { [1, 6, 14, 30, 60, 110].forEach(b => { const q = document.createElement('canvas'); q.width = Math.max(6, im.width / b); q.height = Math.max(4, im.height / b); const g = q.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, q.width, q.height); lv.push(q); }); };
      k.draw((x, dt) => { if(!k.ready(I) || !k.ready(J)) return; if(!lv.length) blur(J['onion-stain']); cs += (c - cs) * Math.min(1, dt * 6); fs += (fi - fs) * Math.min(1, dt * 6); ground(x); put(x, I.scope, 74, 96, 170); const p = at(I.scope, 74, 96, 170, SCOPE[st ? '細' : '調節輪']); ring(x, p[0], p[1], performance.now() / 1000, 15);
        lens(x, 248, 92, 80, () => { const e = clamp(err() * 5, 0, 5), i = Math.floor(e); x.imageSmoothingEnabled = true; fill(x, lv[i], 248, 92, 80, 1.4); if(lv[i + 1]){ x.globalAlpha = e - i; fill(x, lv[i + 1], 248, 92, 80, 1.4); x.globalAlpha = 1; } }); pill(x, st ? '細調節輪' : '粗調節輪', 74, 186, st ? GREEN : HOT, 13); });
      k.say('先轉粗調節輪，找到影像'); k.slider(['降', '升'], 0, n => { c = n / 100; }); let n = 0; await f.until(() => (n = Math.abs(cs - .6) < .07 ? n + 1 : 0) > 3); c = .6; await f.say('看到了！還有一點糊', 1900); st = 1; n = 0;
      k.say('再轉細調節輪，調清楚'); k.slider(['－', '＋'], 0, n => { fi = n / 100; }); await f.until(() => (n = Math.abs(fs - .7) < .08 ? n + 1 : 0) > 3); fi = .7; await f.say('好清楚！', 1900);
      await f.ask('換高倍以後，轉哪個輪？', '細調節輪', [['粗調節輪', '鏡頭會壓破玻片'], ['細調節輪']]); await f.ask('影像太暗，要調哪裡？', '光圈', [['光圈'], ['調節輪', '調節輪只管清不清楚']]); k.win('粗調找影像，細調變清楚');
    }),

    'g7_k13-7': game('玻片往右推，影像往哪跑？', async (k, f) => {
      let a = 0, b = 0, wa = 0, wb = 0, show = 0, flip = 1;
      k.draw((x, dt) => { a += (wa - a) * Math.min(1, dt * 3); b += (wb - b) * Math.min(1, dt * 3); ground(x); txt(x, '玻片', 84, 18, 13); txt(x, flip > 0 ? '複式顯微鏡裡' : '解剖顯微鏡裡', 250, 14, 13);
        x.fillStyle = '#444d57'; rr(x, 14, 40, 140, 120, 10); x.fill(); dot(x, 84, 100, 16, '#fff6cf'); const px = 84 + a * 22, py = 100 - b * 22; x.save(); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 6; x.shadowOffsetY = 3; x.fillStyle = 'rgba(214,236,246,.9)'; rr(x, px - 46, py - 17, 92, 34, 4); x.fill(); x.restore(); txt(x, 'b', px, py, 22);
        lens(x, 250, 106, 76, () => { if(!show) return; x.save(); x.translate(250 - a * 44 * flip, 106 + b * 44 * flip); if(flip > 0) x.rotate(Math.PI); txt(x, 'b', 0, 0, 84); x.restore(); }); if(!show) txt(x, '？', 250, 106, 40); });
      await f.ask('放上字母 b，會看到？', 'q', [['b', '影像會上下左右顛倒'], ['q']]); show = 1; await f.say('b 轉半圈，變成 q', 2000);
      await f.press('推推看玻片', '➡️ 往右推'); wa = 1; await f.say('影像往左邊跑！', 2200); wa = 0; await f.press('再試另一個方向', '⬆️ 往上推'); wb = 1; await f.say('影像往下面跑！', 2200); wa = -1; wb = 1; await f.wait(1200);
      for(let ok = false; !ok;){ const q = await choose(k, '影像在右下，玻片往哪推？', [['↘️ 右下', 1], ['↖️ 左上', 0]]); if(q){ wa = wb = 0; ok = true; await f.say('回到中央了！', 2000); } else { wa = -1.5; wb = 1.5; k.say('跑更遠了，換個方向', 'no'); await f.wait(1800); wa = -1; wb = 1; await f.wait(600); } }
      flip = -1; await f.say('換解剖顯微鏡看看', 1700); await f.press('再推一次', '➡️ 往右推'); wa = 1; await f.wait(1200); await f.ask('這次影像往哪跑？', '一樣往右', [['一樣往右'], ['還是往左', '看圓圈裡的字母']]); k.win('複式顛倒，解剖同方向');
    }),
  };
});
