/* 七上第二章的課本關鍵字小互動（第五、六章在 kw-play.js）。
   共用的畫法和流程從 kw-play-g8.js 的 KW_PLAY.kit 來，所以要排在它後面載入。
   圖片（kw-art/g7-2）只有物品和場景；水分進出、墨水、染色、尺度都在這裡計算。 */
KW_PLAY.add(({ W, H, PX, INK, clamp, rnd, dot, rr, txt, arrow, label, ring }) => {
  const { HOT, COLD, ease, mixN, ground, put, pill, glow, tinted, flat, ball, atom, water, chip, hole, stove, glide, game } = KW_PLAY.kit;
  const D = 'g7-2', GREEN = '#3f8f3a';

  /* ---------- 這一章的畫法 ---------- */
  const scene = (x, im, a) => { if(a <= 0) return; x.globalAlpha = a == null ? 1 : Math.min(1, a); x.drawImage(im, 0, 0, W, H); x.globalAlpha = 1; };
  // 兩張同角度的圖：u 從 0 到 1，慢慢從 a 變成 b
  const morph = (x, a, b, u) => { scene(x, a); scene(x, b, u); };
  // 把東西放進 w×h 的框裡。c 是要裁的範圍（佔原圖的比例：中心 x、中心 y、寬、高），有 c 就裁成圓角小卡
  function pic(x, im, cx, cy, w, h, c, alpha){
    if(!c){ const q = Math.min(h, w * im.height / im.width); put(x, im, cx, cy, q, { alpha }); return; }
    const s = Math.min(w, h), sw = c[2] * im.width, sh = sw, sx = c[0] * im.width - sw / 2, sy = c[1] * im.height - sh / 2;
    x.save(); if(alpha != null) x.globalAlpha *= alpha; x.shadowColor = 'rgba(60,45,30,.3)'; x.shadowBlur = 6; x.shadowOffsetY = 3; x.fillStyle = '#fff'; rr(x, cx - s / 2, cy - s / 2, s, s, 8); x.fill(); x.shadowColor = 'transparent'; rr(x, cx - s / 2 + 1.5, cy - s / 2 + 1.5, s - 3, s - 3, 7); x.clip(); x.drawImage(im, sx, sy, sw, sh, cx - s / 2, cy - s / 2, s, s); x.restore();
  }
  // 水滴：水分子的進出用它表示
  function drop(x, px, py, r){ x.fillStyle = '#fff'; const d = q => { x.beginPath(); x.moveTo(px, py - q * 1.7); x.quadraticCurveTo(px + q * 1.15, py - q * .2, px + q, py + q * .25); x.arc(px, py + q * .25, q, 0, Math.PI); x.quadraticCurveTo(px - q * 1.15, py - q * .2, px, py - q * 1.7); x.fill(); }; d(r + 1.2); x.fillStyle = '#2f8fe0'; d(r); dot(x, px - r * .3, py + r * .1, r * .25, 'rgba(255,255,255,.85)'); }
  // n 顆水滴往中心 (cx,cy) 進去，m 顆出來；r0 是細胞邊緣，r1 是外面
  function flowDrops(x, t, cx, cy, n, m, r0, r1){ for(let i = 0; i < n + m; i++){ const out = i >= n, a = i / (n + m) * 6.283 + (out ? .2 : 0), u = (t * .55 + i * .37) % 1, r = out ? mixN(r0 - 14, r1, u) : mixN(r1, r0 - 14, u); x.globalAlpha = Math.sin(u * Math.PI); drop(x, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.4); } x.globalAlpha = 1; }
  // 葡萄糖：立體的六角形
  function sugar(x, px, py, r){ x.save(); x.shadowColor = 'rgba(60,40,10,.35)'; x.shadowBlur = 4; x.shadowOffsetY = 2; const g = x.createLinearGradient(px, py - r, px, py + r); g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#e08e14'); x.fillStyle = g; x.beginPath(); for(let i = 0; i < 6; i++) x.lineTo(px + r * Math.cos(i * Math.PI / 3), py + r * Math.sin(i * Math.PI / 3)); x.closePath(); x.fill(); x.shadowColor = 'transparent'; x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.3; x.stroke(); x.restore(); }
  const o2 = (x, px, py, r) => { atom(x, 'O', px - r * .8, py, r); atom(x, 'O', px + r * .8, py, r); };
  function spark(x, px, py, r, a){ glow(x, px, py, r * 2.2, '255,205,60', a == null ? .9 : a); x.globalAlpha = a == null ? 1 : a; x.fillStyle = '#fff6c8'; x.beginPath(); for(let i = 0; i < 8; i++){ const q = i % 2 ? r * .36 : r, b = i * Math.PI / 4; x.lineTo(px + Math.cos(b) * q, py + Math.sin(b) * q); } x.fill(); x.globalAlpha = 1; }

  /* 拖卡片的題目。items：{ im, c(裁切), s(名字), want, no, say }；zones：{ id, s(標題), one }
     多的框是分類，one 的框是配對或排順序。整個畫面都由它畫。 */
  function board(k, f, sets, items, zones, o){
    o = o || {}; const n = zones.length, zw = W / n, one = zones[0].one, top = 54, m = items.length, iw = W / m, big = Math.min(one ? zw - 14 : 48, 62), small = Math.min(iw - 6, 58);
    zones.forEach((z, i) => { z.x = zw * (i + .5); z.y = top; z.w = zw - 8; z.h = 96; z.at = j => one ? [z.x, 58] : [z.x + (j - ((z.size || 3) - 1) / 2) * 50, 58]; });
    (o.mix || items.map((_, i) => i)).forEach((j, i) => { const it = items[j]; it.x = iw * (i + .5); it.y = 142; it.q = small; });
    k.draw((x, dt) => {
      if(!sets.every(s => k.ready(s))) return; ground(x); glide(items, dt);
      zones.forEach((z, i) => { hole(x, z.x - z.w / 2, 5, z.w, 100, z.full && one); txt(x, z.s, z.x, 17, 13, z.c || INK); if(z.art) z.art(x, z); if(o.order && i) arrow(x, zw * i - 7, 58, zw * i + 7, 58, 3, HOT); });
      const draw = i => { i.q += ((i.ok ? big : small) - i.q) * Math.min(1, dt * 8); pic(x, i.im(), i.x, i.y, i.q, i.q, i.c); txt(x, i.s, i.x, i.y + i.q / 2 + 9, i.ok ? 11 : 12); };
      items.filter(i => !i.held).forEach(draw); items.filter(i => i.held).forEach(draw);
    });
    return f.place(items, zones);
  }

  /* 圖上固定的位置（佔整張圖的比例），換圖時只改這裡 */
  const STOMA = { x: .503, y: .511, rx: .137, ry: .265 }; // 兩個保衛細胞合起來的範圍
  const GUARD = [.503, .511, .34];     // 裁小卡：兩個保衛細胞
  const ONION = [.5, .5, .42];                            // 裁小卡：洋蔥表皮
  const CHAN = .497, MEM = [.28, .74];                   // 細胞膜通道的 x，膜的上下緣
  const SAND = [[.385, .59], [.425, .645], [.625, .62]];       // 沙子在眼睛上的位置
  const PLANT = { all: [.5, .5, .56], vac: [.465, .485], nuc: [.583, .425], mito: [.655, .565], chl: [.39, .63] }; // g7-6/cell 的構造

  const NUC = [0, -.06, .34]    ;                        // 動物細胞圖上放細胞核的位置和大小（細胞高度的幾倍）

  // 沒有細胞核的動物細胞，加上細胞核
  const animal = (x, I, cx, cy, h, n) => { put(x, I.animal, cx, cy, h); if(n !== 0) put(x, I.nucleus, cx + NUC[0] * h, cy + NUC[1] * h, h * NUC[2], { shadow: false }); };
  // 植物細胞：外面是細胞壁，裡面 s 倍大
  const walled = (x, J, cx, cy, h, s) => { put(x, J.wall, cx, cy, h); put(x, J.body, cx, cy, h * s, { shadow: false }); };

  // 第一、三、四章也用這幾個畫法
  Object.assign(KW_PLAY.kit, { scene, morph, pic, board, drop, sugar, spark });

  return {
    /* ===== 2-1 細胞的發現、形態與功能 ===== */
    'g7_k21-1': game('把軟木栓放大，會看到什麼？', async (k, f) => {
      const I = k.images(D, ['cork', 'cork-cells']); let want = 0, z = 0;
      k.draw((x, dt) => {
        if(!k.ready(I)) return; z += (want - z) * Math.min(1, dt * 4); ground(x); const a = clamp((z - .5) / .3, 0, 1);
        if(a < 1) put(x, I.cork, 170, 98, 104 * Math.pow(9, z));
        if(a){ const s = mixN(.5, 1, clamp((z - .5) / .5, 0, 1)); x.globalAlpha = a; x.drawImage(I['cork-cells'], (.5 - .5 * s / 1) * 0, 0, I['cork-cells'].width, I['cork-cells'].height, 170 - 170 * (2 - s), 98 - 98 * (2 - s), W * (2 - s), H * (2 - s)); x.globalAlpha = 1; }
        pill(x, z > .6 ? '顯微鏡下的軟木栓' : '軟木栓', 170, 180, INK, 13);
      });
      k.say('往右拉，把軟木栓放大'); k.slider(['原來', '放大'], 0, v => { want = v / 100; }); await f.until(() => z > .93); want = 1; await f.say('好多小格子，像蜂窩！', 2000);
      await f.ask('小格子裡面有什麼？', '空空的', [['細胞核', '再看一次，裡面沒東西'], ['空空的']]); await f.ask('虎克叫這些小格子什麼？', '細胞', [['細胞'], ['氣孔', '氣孔在葉子的表面']]);
      await f.ask('軟木栓是死的，只剩下？', '細胞壁', [['細胞膜', '薄薄的膜早就不見了'], ['細胞壁']]); k.win('虎克看到死細胞的細胞壁');
    }),

    'g7_k21-2': game('什麼東西是細胞組成的？', async (k, f) => {
      const I = k.images(D, ['stone', 'apple', 'muscle-tissue', 'stoma-open']), J = k.images('g7-6', ['leaf']), K = k.images('g7-5', ['dog']), L = k.images('osmosis', ['tissue']);
      const T = [['小狗', () => K.dog, [.48, .36, .3], () => I['muscle-tissue'], null, '小狗的肌肉，有細胞'], ['葉子', () => J.leaf, [.52, .5, .52], () => I['stoma-open'], [.5, .5, .5], '葉子的表皮，有細胞'], ['蘋果', () => I.apple, null, () => L.tissue, [.45, .5, .55], '蘋果的果肉，有細胞'], ['石頭', () => I.stone, null, () => I.stone, [.5, .5, .2], '石頭只有顆粒，沒細胞']];
      const seen = new Set(); let on = -1, t = 0, r = 0;
      k.draw((x, dt) => {
        if(![I, J, K, L].every(s => k.ready(s))) return; t += dt; r = Math.min(1, r + dt * 3); ground(x);
        T.forEach((q, i) => { const a = 48 + (i % 2) * 84, b = 46 + (i >> 1) * 92; pic(x, q[1](), a, b, 66, 62, q[2]); txt(x, q[0], a, b + 42, 12); if(!seen.has(i)) ring(x, a + 26, b - 24, t + i, 7); });
        const R = 84, cx = 250, cy = 98; x.save(); x.shadowColor = 'rgba(50,40,30,.45)'; x.shadowBlur = 10; x.shadowOffsetY = 4; dot(x, cx, cy, R + 5, '#3c444d'); x.restore(); dot(x, cx, cy, R, '#f3f0e8');
        if(on < 0) txt(x, '放大鏡', cx, cy, 15, '#8a8071'); else { const q = T[on], im = q[3](), s = R * 2 * mixN(.6, 1, ease(r)); x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip(); if(q[4]){ const w = q[4][2] * im.width; x.drawImage(im, q[4][0] * im.width - w / 2, q[4][1] * im.height - w / 2, w, w, cx - s / 2, cy - s / 2, s, s); } else { const h = s * 1.1, w = h * im.width / im.height, z = Math.max(1, s * 1.1 / w); x.drawImage(im, cx - w * z / 2, cy - h * z / 2, w * z, h * z); } x.restore(); }
      });
      k.say('點點看，四樣都放大看'); k.tap((px, py) => { if(seen.size > 3 || px > 160) return; on = (px > 90 ? 1 : 0) + (py > 94 ? 2 : 0); r = 0; seen.add(on); k.say(T[on][5], on === 3 ? 'no' : 'ok'); });
      await f.until(() => seen.size > 3); await f.wait(2200); await f.ask('誰沒有細胞？', '石頭', [['蘋果', '蘋果的果肉也有細胞'], ['石頭']]); await f.ask('生物體的基本單位是？', '細胞', [['細胞'], ['原子', '原子是物質的單位']]);
      await f.ask('新的細胞從哪裡來？', '原有的細胞', [['原有的細胞'], ['空氣裡長出來', '細胞只能由細胞產生']]); k.win('這就是細胞學說');
    }),

    'g7_k21-3': game('葉子的小洞，誰在開關？', async (k, f) => {
      const I = k.images(D, ['stoma-open', 'stoma-closed']); let want = 0, u = 0, t = 0, step = 0, free = false; const in2 = (px, py) => Math.hypot((px / W - STOMA.x) / STOMA.rx, (py / H - STOMA.y) / STOMA.ry) < 1;
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; u += (want - u) * Math.min(1, dt * 4); morph(x, I['stoma-open'], I['stoma-closed'], u);
        if(step > 0) label(x, '保衛細胞', 48, 24, (STOMA.x - STOMA.rx * .6) * W, STOMA.y * H); if(step > 1) label(x, '表皮細胞', 292, 24, .84 * W, .36 * H);
        if(free && u < .5) [['O₂', 1], ['CO₂', -1]].forEach(([s, d], j) => { for(let i = 0; i < 2; i++){ const q = (t * .35 + i / 2 + j * .25) % 1, a = i * Math.PI + (j ? .5 : -.5), r = d > 0 ? q * 84 : (1 - q) * 84; x.globalAlpha = Math.sin(q * Math.PI); chip(x, s, 170 + Math.cos(a) * r * 1.5, 98 + Math.sin(a) * r, j ? '#6b6460' : '#2f7de0'); } x.globalAlpha = 1; });
      });
      const find = (m, ok, no) => new Promise(r => { k.say(m); k.tap((px, py) => { if(in2(px, py) === ok){ step++; k.tap(() => {}); r(); } else k.say(no, 'no'); }, [[(STOMA.x - STOMA.rx * .72) * W, STOMA.y * H], [.84 * W, .36 * H]]); });
      await find('點出綠色的保衛細胞', true, '找綠色、半月形的'); await f.say('半月形，兩個一組', 1700); await find('點出透明的表皮細胞', false, '這是綠色的保衛細胞'); await f.say('扁平又緊密，保護葉片', 1800);
      free = true; k.say('往右拉，把氣孔關起來'); k.slider(['打開', '關上'], 0, v => { want = v / 100; }); await f.until(() => u > .9); k.say('關上了，氣體出不來', 'ok'); await f.wait(1400); k.say('再打開看看'); await f.until(() => u < .12); want = 0; await f.say('打開了，氣體可以進出', 1900);
      await f.ask('誰在控制氣孔開關？', '保衛細胞', [['表皮細胞', '表皮細胞負責保護'], ['保衛細胞']]); await f.ask('這兩種細胞，誰有葉綠體？', '保衛細胞', [['保衛細胞'], ['表皮細胞', '表皮細胞是透明的']]); k.win('形狀不同，功能也不同');
    }),

    'g7_k21-4': game('細胞的形狀，和工作有關？', async (k, f) => {
      const I = k.images(D, ['rbc', 'muscle', 'cheek']), J = k.images('g7-5', ['neuron']);
      await (k.say('把細胞拖到它的工作'), board(k, f, [I, J], [
        { im: () => J.neuron, c: [.5, .5, .56], s: '神經細胞', want: 'n', no: '它有很長的突起喔', say: '細長有突起，能傳很遠' }, { im: () => I.cheek, s: '口腔皮膜', want: 'c', no: '它扁扁的，像磁磚', say: '扁平，鋪在口腔表面' },
        { im: () => I.rbc, s: '紅血球', want: 'r', no: '它在血液裡跑來跑去', say: '雙凹圓盤，運送氧氣' }, { im: () => I.muscle, s: '肌肉細胞', want: 'm', no: '它細細長長，會縮短', say: '細長，收縮讓身體動' }],
        [{ id: 'r', s: '運送氧氣', one: true }, { id: 'n', s: '傳遞訊息', one: true }, { id: 'm', s: '收縮運動', one: true }, { id: 'c', s: '保護表面', one: true }]));
      await f.ask('中間凹凹的，是哪種細胞？', '紅血球', [['肌肉細胞', '肌肉細胞細細長長'], ['紅血球']]); await f.ask('細胞的形狀會配合什麼？', '功能', [['功能'], ['年紀', '想想剛剛配對的工作']]); k.win('形態會配合功能');
    }),

    'g7_k21-5': game('細胞透明看不清楚，怎麼辦？', async (k, f) => {
      const I = k.images(D, ['onion-raw', 'onion-stain']); let stage = 0, a = 0, go = '', u = 0, dye = 0, t = 0;
      const bub = [...Array(9)].map((_, i) => [30 + i * 73 % 280, 24 + i * 47 % 150, 7 + i * 5 % 9]);
      const glass = (x, px, py, w, h, c) => { const g = x.createLinearGradient(0, py, 0, py + h); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.35, c); g.addColorStop(1, 'rgba(110,150,175,.75)'); x.fillStyle = g; rr(x, px, py, w, h, 2); x.fill(); x.strokeStyle = 'rgba(80,120,145,.7)'; x.lineWidth = 1; x.stroke(); };
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; ground(x);
        if(!stage){
          if(go) u = Math.min(1, u + dt / 1.5); const q = ease(u), ang = go === 'flat' ? 0 : -.785 * (1 - q), lift = go === 'flat' ? 62 * (1 - q) : 0; x.save(); x.shadowColor = 'rgba(60,45,30,.35)'; x.shadowBlur = 10; x.shadowOffsetY = 6; glass(x, 50, 142, 240, 12, 'rgba(190,220,235,.85)'); x.restore();
          const w = mixN(38, 70, q), h = mixN(20, 5, q); x.fillStyle = 'rgba(80,165,225,.55)'; x.beginPath(); x.ellipse(170, 142, w, h, 0, Math.PI, 0); x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(154, 142 - h * .55, 9, h * .16, -.3, 0, 7); x.fill();
          if(go === 'flat' && u > .8) [-46, -18, 14, 40].forEach((d, i) => { x.beginPath(); x.arc(170 + d, 139.5, 2.6 + i % 2, 0, 7); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#5b8aa5'; x.stroke(); });
          x.save(); x.translate(98, 136 - lift); x.rotate(ang); glass(x, 0, -4, 144, 5, 'rgba(205,232,245,.9)'); x.restore(); txt(x, '玻片', 76, 168, 13); txt(x, '水和洋蔥表皮', 176, 168, 13); txt(x, '蓋玻片', go === 'flat' ? 288 : 272, go ? mixN(go === 'flat' ? 74 : 40, 126, q) : 40, 13); return;
        }
        if(dye) dye = Math.min(1.3, dye + dt / 2.6); scene(x, I['onion-raw']);
        if(dye){ const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'), e = W - dye * W; q.drawImage(I['onion-stain'], 0, 0, W, H); q.globalCompositeOperation = 'destination-in'; const g = q.createLinearGradient(e - 60, 0, e + 40, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); q.fillStyle = g; q.fillRect(0, 0, W, H); if(dye >= 1.29) scene(x, I['onion-stain']); else x.drawImage(c, 0, 0); }
        if(a) bub.forEach(b => { const g = x.createRadialGradient(b[0] - b[2] * .3, b[1] - b[2] * .3, 1, b[0], b[1], b[2] * 1.5); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.6, 'rgba(255,255,255,.35)'); g.addColorStop(.72, 'rgba(20,20,25,.85)'); g.addColorStop(1, 'rgba(20,20,25,.6)'); dot(x, b[0], b[1], b[2] * 1.5, g); });
      });
      for(let ok = false; !ok;){
        const how = await new Promise(r => { k.say('蓋玻片要怎麼放？'); k.buttons([['平平蓋下', () => r('flat')], ['斜斜蓋下', () => r('tilt')]]); }); k.buttons([]); go = how; u = 0; k.say('看看會怎樣'); await f.until(() => u === 1); await f.wait(700); ok = how === 'tilt'; stage = 1; a = ok ? 0 : 1;
        if(!ok){ k.say('都是氣泡，看不清楚！', 'no'); await f.wait(2300); stage = 0; go = ''; u = 0; }
      }
      await f.say('沒有氣泡，但好透明', 1900); await f.press('滴染色液，從旁邊流進去', '💧 染色'); dye = .01; k.say('看染色液流過去'); await f.until(() => dye >= 1.3);
      await f.ask('染色後，什麼變清楚了？', '細胞核', [['細胞核'], ['葉綠體', '洋蔥表皮沒有葉綠體']]); await f.ask('染色後的細胞還活著嗎？', '會死掉', [['活得更好', '染劑會傷害細胞'], ['會死掉']]); await f.ask('刮口腔細胞，用牙籤哪端？', '鈍的那端', [['尖的那端', '會刺傷嘴巴喔'], ['鈍的那端']]); k.win('染色讓細胞核更清楚');
    }),

    /* ===== 2-2 細胞的構造 ===== */
    'g7_k22-1': game('拿走細胞核，細胞會怎樣？', async (k, f) => {
      const I = k.images(D, ['animal', 'nucleus']), N = { x: 124, y: 88, want: 'o' }; let go = false, u = 0, grey, t = 0;
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; if(go) u = Math.min(1, u + dt / 4); ground(x); glide([N], dt); grey = grey || flat(I.animal, 'rgba(120,112,104,.72)'); const h = mixN(168, 118, ease(u)) * (1 + Math.sin(t * 2) * .008 * (1 - u));
        put(x, I.animal, 124, 98, h); put(x, grey, 124, 98, h, { alpha: u, shadow: false }); if(!N.ok && !go) hole(x, 236, 62, 84, 76, false); put(x, I.nucleus, N.x, N.y, 57, { shadow: !!(N.held || N.ok) }); txt(x, '細胞核', N.x, N.y + 40, 12); if(go) pill(x, '過了 ' + Math.round(u * 5) + ' 天', 278, 24, INK, 13);
      });
      k.say('把紫色的細胞核拖出來'); await f.place([N], [{ id: 'o', x: 278, y: 98, w: 110, h: 150, at: () => [278, 98] }]); await f.ask('沒有細胞核，細胞會？', '慢慢死掉', [['活得很好', '少了指揮，還能工作嗎？'], ['慢慢死掉']]); go = true; k.say('等幾天看看'); await f.until(() => u === 1); await f.say('沒有指揮，撐不下去了', 2000);
      await f.ask('細胞核裡面藏著什麼？', '遺傳物質', [['遺傳物質'], ['水和養分', '那是液胞存的東西']]); k.win('細胞核是生命中樞');
    }),

    'g7_k22-2': game('細胞裡面，泡著哪些東西？', async (k, f) => {
      const I = k.images('g7-6', ['cell']), Q = [['vac', '液胞', '點出最大的液胞', [54, 26]], ['mito', '粒線體', '點出橘色的粒線體', [290, 168]], ['chl', '葉綠體', '點出綠色的葉綠體', [52, 168]]]; let step = 0, t = 0, wash = 0;
      const MANY = { mito: [[.655, .565], [.43, .29], [.64, .31], [.345, .47], [.47, .7]], chl: [[.39, .63], [.37, .36], [.55, .27], [.66, .44], [.6, .64]] };
      const near = (px, py) => { let b = null, m = 26; Q.forEach(([id]) => (MANY[id] || [PLANT[id]]).forEach(p => { const d = Math.hypot(p[0] * W - px, p[1] * H - py); if(d < m){ m = d; b = id; } })); return b; };
      k.draw((x, dt) => { if(!k.ready(I)) return; t += dt; scene(x, I.cell); if(wash){ wash = Math.min(1, wash + dt); x.strokeStyle = 'rgba(224,109,71,' + wash * (.6 + .3 * Math.sin(t * 4)) + ')'; x.lineWidth = 5; x.beginPath(); x.ellipse(.5 * W, .49 * H, 58, 50, 0, 0, 7); x.stroke(); label(x, '細胞質', 290, 26, .6 * W, .22 * H); } Q.slice(0, step).forEach(([id, s, , a]) => label(x, s, a[0], a[1], PLANT[id][0] * W, PLANT[id][1] * H)); });
      for(const [id, s, m] of Q){ await new Promise(r => { k.say(m); k.tap((px, py) => { const g = near(px, py); if(g === id){ k.tap(() => {}); step++; r(); } else if(g) k.say('那是' + Q.find(q => q[0] === g)[1] + '，再找找', 'no'); }, Q.map(([q]) => [PLANT[q][0] * W, PLANT[q][1] * H])); }); await f.say('對！這是' + s, 1200); }
      wash = .01; await f.say('它們都泡在細胞質裡', 2000); await f.ask('這些小構造，合起來叫？', '胞器', [['器官', '器官是由組織組成的'], ['胞器']]); await f.ask('細胞質負責什麼？', '進行代謝', [['進行代謝'], ['控制代謝', '控制代謝的是細胞核']]); k.win('核負責控制，質負責進行');
    }),

    'g7_k22-3': game('細胞的能量，從哪裡來？', async (k, f) => {
      const I = k.images(D, ['mito', 'muscle']); let t = 0, n = 0, E = .25, show = .25, out = 9; const its = () => [{ n: 's', x: 40, y: 50, want: 'm' }, { n: 'o', x: 40, y: 120, want: 'm' }]; let A = its();
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; out += dt; show += (E - show) * Math.min(1, dt * 1.5); ground(x); glide(A, dt); const shake = out < 1.6 ? Math.sin(t * 40) * 1.2 : 0; if(out < 1.6) glow(x, 158, 92, 90, '255,190,60', .6); put(x, I.mito, 158 + shake, 92, 104);
        A.forEach(a => { if(a.ok && Math.abs(a.x - a.tx) < 3) a.gone = 1; if(a.gone) return; if(a.n === 's') sugar(x, a.x, a.y, 14); else o2(x, a.x, a.y, 12); txt(x, a.n === 's' ? '葡萄糖' : '氧氣', a.x, a.y + 26, 12); });
        if(out < 2.2) for(let i = 0; i < 6; i++){ const q = clamp(out / 1.5 - i * .1, 0, 1); if(q > 0 && q < 1) spark(x, mixN(176, 288, q), mixN(92, 74, q) + Math.sin(q * 6 + i) * 14, 8, Math.sin(q * Math.PI)); }
        const w = 1 - .22 * show * Math.abs(Math.sin(t * 3)); x.save(); x.translate(290, 66); x.scale(show > .9 ? w : 1, 1); pic(x, I.muscle, 0, 0, 84, 60); x.restore(); txt(x, '肌肉細胞', 290, 104, 12); x.fillStyle = '#fff'; rr(x, 250, 122, 80, 14, 7); x.fill(); x.fillStyle = show > .9 ? '#2f9e5f' : '#f0a01e'; rr(x, 252, 124, Math.max(8, 76 * show), 10, 5); x.fill(); txt(x, '能量', 290, 150, 12); txt(x, '粒線體', 158, 160, 13);
      });
      for(n = 0; n < 3; n++){ k.say(n ? '還不夠，再送一次' : '把葡萄糖和氧氣拖進去'); if(n) A = its(); await f.place(A, [{ id: 'm', x: 158, y: 92, w: 150, h: 110, at: () => [158, 92] }], i => k.say(i.n === 's' ? '葡萄糖進去了' : '氧氣進去了', 'ok')); out = 0; E = [.5, .75, 1][n]; k.say('產生能量了！', 'ok'); await f.wait(1900); }
      await f.say('能量夠了，肌肉動起來', 2000); await f.ask('粒線體做的是什麼作用？', '呼吸作用', [['光合作用', '光合作用在葉綠體'], ['呼吸作用']]); await f.ask('哪種細胞的粒線體多？', '肌肉細胞', [['肌肉細胞'], ['口腔皮膜細胞', '誰整天都在動？']]); await f.ask('植物細胞有粒線體嗎？', '有', [['有'], ['沒有', '植物也需要能量']]); k.win('粒線體是細胞發電廠');
    }),

    'g7_k22-4': game('盆栽垂頭了，水去哪裡補？', async (k, f) => {
      const I = k.images(D, ['pot-wilt', 'pot-fresh']), J = k.images('osmosis', ['wall', 'body']); let goal = 0, u = 0, t = 0;
      k.draw((x, dt) => {
        if(!k.ready(I) || !k.ready(J)) return; t += dt; u += clamp(goal - u, -dt * .4, dt * .4); ground(x); put(x, I['pot-wilt'], 91, 100, 152, { alpha: 1 - clamp(u * 1.6 - .5, 0, 1) }); put(x, I['pot-fresh'], 84, 96, 160, { alpha: clamp(u * 1.6 - .2, 0, 1) });
        const moving = goal - u > .01; if(moving) for(let i = 0; i < 7; i++){ const q = (t * 1.3 + i / 7) % 1; x.globalAlpha = 1 - q; drop(x, 52 + i * 11, 84 + q * 46, 3.4); } x.globalAlpha = 1;
        walled(x, J, 250, 92, 148, mixN(.68, .98, ease(u))); if(moving) flowDrops(x, t, 250, 92, 8, 0, 60, 92); label(x, '液胞', 250, 92, 264, 112); txt(x, '放大一個葉子的細胞', 250, 182, 12);
      });
      for(let i = 0; i < 3; i++){ await f.press(['幫它澆水吧', '好一點了，再澆一次', '快站起來了'][i], '💧 澆水'); goal = (i + 1) / 3; k.say('看細胞裡面的變化'); await f.until(() => u >= goal - .005); }
      await f.say('葉子站起來了！', 1700); await f.ask('水跑到細胞的哪裡？', '液胞', [['細胞核', '細胞核放遺傳物質'], ['液胞']]); await f.ask('液胞還能存什麼？', '養分和廢物', [['養分和廢物'], ['遺傳物質', '那是在細胞核裡']]); await f.ask('動物細胞的液胞？', '比較小', [['比較大', '大液胞是植物的特徵'], ['比較小']]); k.win('液胞是細胞的儲藏室');
    }),

    'g7_k22-5': game('煮紫高麗菜，水為何變紫？', async (k, f) => {
      const I = k.images('g8-5', ['b-water', 'tripod', 'lamp']), J = k.images(D, ['cabbage']); let go = false, u = 0, t = 0, dyed;
      k.draw((x, dt) => {
        if(!k.ready(I) || !k.ready(J)) return; t += dt; if(go) u = Math.min(1, u + dt / 5); ground(x); dyed = dyed || tinted(I['b-water'], (q, w, h) => { const g = q.createLinearGradient(0, h * .31, 0, h * .36); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#8a2fa8'); q.globalCompositeOperation = 'source-in'; q.fillStyle = g; q.fillRect(0, 0, w, h); });
        const cup = (cx, cy, h, v) => { put(x, I['b-water'], cx, cy, h); pic(x, J.cabbage, cx, cy + h * .17, h * .52, h * .42); if(v) put(x, dyed, cx, cy, h, { alpha: .62 * v, shadow: false }); };
        cup(88, 116, 128, 0); pill(x, '冷水', 88, 32, COLD, 13); stove(x, I, 250, 190, .9, null, 0, go); cup(250, 190 - 76 * .9 - 50 + 3, 100, ease(u)); pill(x, '熱水', 318, 32, HOT, 13);
        if(go && u < .9) for(let i = 0; i < 12; i++){ const q = (t * .5 + i / 12) % 1, a = i * 2.4; x.globalAlpha = .7 * (1 - q); dot(x, 250 + Math.cos(a) * q * 34, 92 + Math.sin(a) * q * 22, 3, '#8a2fa8'); } x.globalAlpha = 1;
      });
      await f.press('右邊的杯子加熱看看', '🔥 加熱'); go = true; k.say('看兩杯水的顏色'); await f.until(() => u === 1); await f.ask('紫色的汁本來在哪裡？', '細胞裡面', [['水裡面', '冷水那杯還是透明的'], ['細胞裡面']]); await f.ask('高溫破壞了誰，汁才漏出？', '細胞膜', [['細胞膜'], ['細胞核', '誰包住整個細胞？']]);
      await f.ask('細胞膜平常負責什麼？', '控制物質進出', [['控制物質進出'], ['產生能量', '那是粒線體']]); k.win('細胞膜是細胞的門戶');
    }),

    'g7_k22-6': game('一直吸水，細胞會不會破？', async (k, f) => {
      const J = k.images('osmosis', ['wall', 'body']), C = [128, 98], S = { x: 272, y: 98, want: 'c' }; let t = 0, go = false, s = .74, dead = 0, wall = false, full = 0;
      k.draw((x, dt) => {
        if(!k.ready(J)) return; t += dt; ground(x, '#eaf5fb', '#c3dff0'); glide([S], dt); const cap = wall ? .98 : 1.32; if(go && !dead){ s = Math.min(cap, s + dt * .16); if(s === cap){ if(wall) full += dt; else dead = .001; } } if(dead) dead += dt;
        if(wall || S.held || stage) put(x, J.wall, S.x, S.y, S.ok || S.held ? 150 : 110); if(go && !dead) flowDrops(x, t, C[0], C[1], 9, full > 0 ? 9 : 2, 60 * s, 104);
        if(!dead) put(x, J.body, C[0], C[1], 150 * s + (go && s > 1.15 ? Math.sin(t * 50) * 1.5 : 0), { shadow: !wall }); else if(dead < 1.2) for(let i = 0; i < 26; i++){ const a = i * 2.4, r = 40 + dead * (60 + i * 37 % 90); x.globalAlpha = clamp(1.2 - dead, 0, 1); dot(x, C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, 3 + i % 4, i % 3 ? '#8fc4e6' : '#d8b48e'); } x.globalAlpha = 1;
        if(!stage) pill(x, '沒有細胞壁', 272, 98, HOT, 13); else if(!wall) txt(x, '細胞壁', 272, 166, 13); else pill(x, '有細胞壁', 272, 40, GREEN, 13); pill(x, '純水', 32, 18, COLD, 12);
      });
      let stage = 0; await f.press('細胞泡進純水裡', '💧 開始吸水'); go = true; k.say('水一直跑進來'); await f.until(() => dead > 1.3); await f.say('砰！脹破了', 1800); stage = 1; go = false; dead = 0; s = .74;
      k.say('拖細胞壁，套在細胞外面'); await f.place([S], [{ id: 'c', x: C[0], y: C[1], w: 130, h: 150, at: () => C }]); wall = true; await f.press('再泡一次純水', '💧 開始吸水'); go = true; k.say('這次會破嗎？'); await f.until(() => full > 2.2); await f.say('被細胞壁擋住，沒有破！', 2000);
      await f.ask('細胞壁是什麼做的？', '纖維素', [['纖維素'], ['蛋白質', '蔬菜的纖維就是它']]); await f.ask('誰沒有細胞壁？', '動物細胞', [['植物細胞', '植物靠它撐住形狀'], ['動物細胞']]); k.win('細胞壁保護並維持形狀');
    }),

    'g7_k22-7': game('植物細胞，全都是綠的嗎？', async (k, f) => {
      const I = k.images(D, ['stoma-open', 'onion-stain', 'cheek', 'chloro']), J = k.images('g7-6', ['cell']);
      k.say('誰有葉綠體？拖進對的框'); await board(k, f, [I, J], [{ im: () => I['onion-stain'], c: ONION, s: '洋蔥表皮', want: 'n', no: '找找看，有綠色嗎？', say: '洋蔥長在土裡，沒有' }, { im: () => J.cell, c: PLANT.all, s: '葉肉細胞', want: 'y', no: '它有綠色的小顆粒', say: '葉肉細胞有很多' }, { im: () => I.cheek, s: '口腔皮膜', want: 'n', no: '這是動物細胞', say: '動物細胞都沒有' }, { im: () => I['stoma-open'], c: GUARD, s: '保衛細胞', want: 'y', no: '半月形的細胞是綠的', say: '保衛細胞也有' }],
        [{ id: 'y', s: '有葉綠體', c: GREEN, size: 2 }, { id: 'n', s: '沒有葉綠體', size: 2 }]);
      let L = 0, lv = 0, t = 0, n = 0, w = 0; const S = [];
      k.draw((x, dt) => { if(!k.ready(I)) return; t += dt; lv += (L - lv) * Math.min(1, dt * 4); ground(x, lv > .5 ? '#fff6d6' : '#d9d6d2', lv > .5 ? '#efe2b4' : '#b9b3ab'); glow(x, 46, 26, 90, '255,215,70', lv); dot(x, 46, 26, 15, lv > .1 ? '#ffd84a' : '#a09a90', '#fff'); for(let i = 0; i < 4; i++) if(lv > .1){ const q = (t * .8 + i / 4) % 1; x.globalAlpha = lv * Math.sin(q * Math.PI); spark(x, mixN(62, 120, q) + i * 6, mixN(38, 76, q) - i * 5, 5, lv * .8); } x.globalAlpha = 1;
        put(x, I.chloro, 160, 100, 104); if(n < 6) w += dt * lv; if(w > .7 && n < 6){ w = 0; S.push({ x: 180, y: 100, tx: 262 + (n % 3) * 26, ty: 92 + (n / 3 | 0) * 26 }); n++; } glide(S, dt); S.forEach(s => sugar(x, s.x, s.y, 10)); txt(x, '葡萄糖', 288, 150, 12); txt(x, '葉綠體', 160, 172, 13); });
      await f.wait(100); k.say('往右拉，讓太陽照進來'); k.slider(['🌙 暗', '亮 ☀️'], 0, v => { L = v / 100; }); await f.until(() => n === 6); await f.say('有光，就能製造葡萄糖', 2100); await f.ask('這叫做什麼作用？', '光合作用', [['光合作用'], ['呼吸作用', '那是粒線體的工作']]); await f.ask('所有植物細胞都有葉綠體？', '不是', [['是', '想想洋蔥表皮'], ['不是']]); k.win('有些植物細胞才有葉綠體');
    }),

    'g7_k22-8': game('動物、植物細胞差在哪？', async (k, f) => {
      const I = k.images(D, ['animal', 'nucleus']), J = k.images('g7-6', ['cell']), Q = [['細胞核', 'b', '動物細胞也有喔'], ['細胞壁', 'p', '動物細胞外面只有薄膜'], ['粒線體', 'b', '都需要能量喔'], ['葉綠體', 'p', '動物細胞沒有綠色的'], ['細胞膜', 'b', '兩種都要有門戶'], ['大型液胞', 'p', '動物的液胞很小']]; let cur = null; const done = { b: [], p: [] };
      k.draw((x, dt) => {
        if(!k.ready(I) || !k.ready(J)) return; ground(x); animal(x, I, 50, 54, 72); pic(x, J.cell, 142, 52, 84, 84, PLANT.all); pic(x, J.cell, 272, 52, 84, 84, PLANT.all); txt(x, '動物', 52, 104, 12); txt(x, '植物', 142, 104, 12); txt(x, '植物', 272, 104, 12);
        hole(x, 4, 114, 188, 46, false); hole(x, 200, 114, 136, 46, false); [['b', 98, '兩種都有', 60], ['p', 268, '只有植物有', 44]].forEach(([id, cx, s, g]) => { if(!done[id].length) txt(x, s, cx, 137, 13); done[id].forEach((n, i) => { const w = id === 'b' ? 60 : 43; txt(x, n === '大型液胞' ? '大液胞' : n, cx + (i - 1) * w, 146, id === 'b' ? 13 : 12, GREEN); }); if(done[id].length) txt(x, s, cx, 126, 10, '#7a6c5c'); });
        if(cur){ glide([cur], dt); chip(x, cur.s, cur.x, cur.y); }
      });
      for(const [s, want, no] of Q){ cur = { s, want, no, x: 170, y: 178 }; k.say('「' + s + '」要放哪一邊？'); await new Promise(r => f.place([cur], [{ id: 'b', x: 98, y: 110, w: 176, h: 100, at: () => [98, 137] }, { id: 'p', x: 268, y: 110, w: 124, h: 100, at: () => [268, 137] }], () => { done[want].push(s); cur = null; k.say('對！', 'ok'); }).then(r)); }
      await f.ask('保衛細胞和洋蔥表皮差在？', '葉綠體', [['細胞壁', '兩個都是植物細胞'], ['葉綠體']]); k.win('壁、葉綠體、大液胞是關鍵');
    }),

    /* ===== 2-3 物質進出細胞 ===== */
    'g7_k23-1': game('墨水滴進水裡，會跑去哪？', async (k, f) => {
      const I = k.images('g8-5', ['b-water']), J = k.images('g8-6', ['dropper']), R = { a: 117, b: 237, c: 66, d: 181 }, ps = []; let t = 0, on = 0; const blob = document.createElement('canvas'); blob.width = blob.height = 48; { const q = blob.getContext('2d'), g = q.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, 'rgba(205,24,40,.18)'); g.addColorStop(1, 'rgba(200,24,40,0)'); q.fillStyle = g; q.fillRect(0, 0, 48, 48); }
      k.draw((x, dt) => {
        if(!k.ready(I) || !k.ready(J)) return; t += dt; ground(x); put(x, I['b-water'], 172, 98, 188); if(on) on += dt;
        if(on > .5 && !ps.length) for(let i = 0; i < 200; i++) ps.push({ x: 170 + rnd(-7, 7), y: 70 + rnd(-3, 9), a: rnd(0, 6.28), s: rnd(20, 38) });
        if(on < .5 && on) dot(x, 170, mixN(44, 70, on / .5), 4, '#c81828'); x.save(); x.beginPath(); x.rect(R.a, R.c - 2, R.b - R.a, R.d - R.c + 4); x.clip(); ps.forEach(p => { p.a += rnd(-9, 9) * dt * 3; const sink = on < 2 ? 14 : 0; p.x += Math.cos(p.a) * p.s * dt; p.y += (Math.sin(p.a) * p.s + sink) * dt; if(p.x < R.a + 3 || p.x > R.b - 3) p.a = Math.PI - p.a; if(p.y < R.c + 3 || p.y > R.d - 3) p.a = -p.a; p.x = clamp(p.x, R.a + 3, R.b - 3); p.y = clamp(p.y, R.c + 3, R.d - 3); x.drawImage(blob, p.x - 19, p.y - 19, 38, 38); }); x.restore();
        if(!on || on < 1) put(x, J.dropper, 170, 4, 86); if(on > 6){ const l = ps.filter(p => p.x < 170).length; pill(x, '左 ' + l + ' 粒', 46, 110, HOT, 12); pill(x, '右 ' + (ps.length - l) + ' 粒', 296, 110, HOT, 12); }
      });
      await f.press('滴一滴紅墨水，不要攪拌', '💧 滴下去'); on = .01; k.say('看墨水自己怎麼跑'); await f.until(() => on > 11); await f.say('沒有人攪拌，也散開了', 2000); await f.ask('墨水是怎麼移動的？', '從濃到淡', [['從濃到淡'], ['從淡到濃', '一開始哪裡最紅？']]); await f.ask('散開後，粒子還會動嗎？', '還會動', [['停住了', '仔細看，還在跑'], ['還會動']]); k.win('這叫擴散作用，香味也是');
    }),

    'g7_k23-2': game('誰能穿過細胞膜？', async (k, f) => {
      const I = k.images(D, ['membrane']), cx = CHAN * W, y0 = MEM[0] * H, y1 = MEM[1] * H, home = [84, 28]; let cur = null, path = null, u = 0, t = 0; const done = [];
      const mol = (x, n, a, b) => { if(n === '氧氣') o2(x, a, b, 8); else if(n === '水') water(x, a, b, 7); else if(n === '葡萄糖') sugar(x, a, b, 9); else for(let i = 0; i < 9; i++) sugar(x, a + (i - 4) * 14, b + Math.sin(i * 1.3) * 6, 8.5); };
      k.draw((x, dt) => { if(!k.ready(I)) return; t += dt; scene(x, I.membrane); pill(x, '細胞外', 306, 16, INK, 12); pill(x, '細胞內', 306, 180, INK, 12); done.forEach(([n, a]) => mol(x, n, a, 168 + Math.sin(t * 2 + a) * 2)); if(cur){ let p = home; if(path){ u = Math.min(1, u + dt / 1.8); const q = u * (path.length - 1), i = Math.min(path.length - 2, q | 0); p = [mixN(path[i][0], path[i + 1][0], q - i), mixN(path[i][1], path[i + 1][1], q - i)]; } mol(x, cur, p[0], p[1] + Math.sin(t * 3) * 2); if(!path) pill(x, cur, 196, 28, INK, 14); } });
      const D1 = a => [home, [84, y0], [84, y1], [a, 168]], D2 = a => [home, [cx, y0 - 14], [cx, y1 + 10], [a, 168]], NO = [home, [84, y0 - 10], [84, y0 - 24], [112, y0 - 10], [84, 28]], N = { 直接穿過: 0, 走通道: 1, 過不去: 2 };
      const go = async (p, m, n, a) => { path = p; u = 0; k.say(m, 'ok'); k.buttons([]); await f.until(() => u === 1); if(a) done.push([n, a]); cur = path = null; await f.wait(500); };
      const Q = [['氧氣', 90, '直接穿過', '小小的氣體直接過', { 走通道: '它很小，不用走通道', 過不去: '細胞要靠它呼吸喔' }], ['葡萄糖', 130, '走通道', '要靠特殊的蛋白質', { 直接穿過: '它太大，穿不過去', 過不去: '細胞要靠它產生能量' }], ['澱粉', 0, '過不去', '太大了，進不去！', { 直接穿過: '它是一長串葡萄糖', 走通道: '通道太窄，擠不進去' }]];
      for(const [n, a, ans, m, why] of Q){ cur = n; await f.ask(n + '要怎麼進細胞？', ans, Object.keys(N).map(s => [s, why[s]])); await go([D1, D2, () => NO][N[ans]](a), m, n, a); }
      cur = '水'; await new Promise(r => { k.say('水呢？選一種試試'); k.buttons(['直接穿過', '走通道'].map(s => [s, () => r(s)])); }).then(async s => { const other = s === '走通道'; await go(other ? D2(180) : D1(180), '可以！', '水', 180); cur = '水'; await f.press('另一種方法也試試', other ? '直接穿過' : '走通道'); await go(other ? D1(210) : D2(210), '也可以！', '水', 210); });
      await f.ask('澱粉想進細胞，要先？', '分解成葡萄糖', [['分解成葡萄糖'], ['把膜弄破', '細胞膜破了就會死']]); k.win('細胞膜會挑選物質');
    }),

    'g7_k23-4': game('泡在不同的水，細胞會變？', async (k, f) => {
      const I = k.images(D, ['rbc', 'rbc-shrink', 'rbc-swell']), J = k.images('osmosis', ['wall', 'body']); let w = 0, v = 0, t = 0, pop = 0, name = ''; const BG = { '濃食鹽水': ['#f3efe2', '#d9cfae'], '生理食鹽水': ['#eef4f2', '#cfe0dc'], '純水': ['#eaf5fb', '#bfdff2'] };
      k.draw((x, dt) => {
        if(!k.ready(I) || !k.ready(J)) return; t += dt; v += clamp(w - v, -dt * .45, dt * .45); ground(x, ...(BG[name] || [])); if(w > 0 && v === 1) pop += dt; const A = [88, 92], B = [250, 92];
        if(name){ const [n, m] = w < 0 ? [2, 9] : w > 0 ? [9, 2] : [6, 6]; if(!pop || pop < .6) flowDrops(x, t, A[0], A[1], n, m, 46, 82); flowDrops(x, t + .3, B[0], B[1], n, v === 1 ? n : m, 62, 90); if(name === '濃食鹽水') for(let i = 0; i < 26; i++){ x.fillStyle = 'rgba(255,255,255,.95)'; x.strokeStyle = 'rgba(120,110,80,.5)'; x.lineWidth = .8; const a = 8 + i * 67 % 326, b = 10 + i * 41 % 150 + Math.sin(t + i) * 2; if(Math.hypot(a - A[0], b - A[1]) > 52 && Math.hypot(a - B[0], b - B[1]) > 76){ x.fillRect(a, b, 5, 5); x.strokeRect(a, b, 5, 5); } } }
        if(pop < .6){ const q = Math.abs(v), im = v < 0 ? I['rbc-shrink'] : I['rbc-swell'], h = v < 0 ? mixN(78, 62, q) : mixN(78, 100, q); put(x, I.rbc, A[0], A[1], h, { alpha: 1 - q * q }); if(q) put(x, im, A[0], A[1], h, { alpha: Math.min(1, q * 1.4), shadow: false }); } else if(pop < 2.2) for(let i = 0; i < 30; i++){ const a = i * 2.4, r = 30 + (pop - .6) * (20 + i * 31 % 50); x.globalAlpha = clamp((2.2 - pop) / 1.6, 0, 1) * .8; dot(x, A[0] + Math.cos(a) * r, A[1] + Math.sin(a) * r, 3 + i % 5, '#d23b34'); } x.globalAlpha = 1;
        walled(x, J, B[0], B[1], 124, v < 0 ? mixN(.92, .68, -v) : mixN(.92, .99, v)); txt(x, '紅血球', A[0], 180, 13); txt(x, '植物細胞', B[0], 180, 13); if(name) pill(x, name, 170, 14, INK, 12);
      });
      const T = { '濃食鹽水': [-1, '都縮小了，水跑出去', ''], '生理食鹽水': [0, '沒變，進出的水一樣多'], '純水': [1, '紅血球破了，植物沒事'] }, seen = new Set();
      while(seen.size < 3){ const s = await new Promise(r => { k.say(seen.size ? '換一種水試試' : '選一種水，把細胞泡進去'); k.buttons(Object.keys(T).filter(s => !seen.has(s)).map(s => [s, () => r(s)])); }); k.buttons([]); seen.add(s); name = s; w = v = pop = 0; w = T[s][0]; k.say('看水往哪邊跑'); await f.wait(w > 0 ? 4300 : 3000); await f.say(T[s][1], 2300); }
      await f.ask('在濃食鹽水裡，植物細胞？', '膜和壁分開', [['膜和壁分開'], ['脹破', '水是往外跑的']]); await f.ask('在生理食鹽水，水會進出嗎？', '會，一樣多', [['不會動', '只是進出的量一樣'], ['會，一樣多']]); await f.ask('在純水裡，植物為何不破？', '有細胞壁', [['有細胞壁'], ['有葉綠體', '誰在外面擋住它？']]); k.win('水往濃度高的那邊跑');
    }),

    'g7_k23-5': game('眼睛進沙，該用哪種水沖？', async (k, f) => {
      const I = k.images(D, ['eye-ok', 'eye-sting']); let s = 0, want = 0, pour = 0, sand = 1, t = 0;
      k.draw((x, dt) => { if(!k.ready(I)) return; t += dt; s += clamp(want - s, -dt * 1.6, dt * 1.6); morph(x, I['eye-ok'], I['eye-sting'], s); if(pour > 0){ pour -= dt; if(want === 0) sand = Math.max(0, sand - dt * .6); for(let i = 0; i < 22; i++){ const q = (t * 1.5 + i * .137) % 1; x.globalAlpha = .85 * Math.sin(q * Math.PI); drop(x, 70 + i * 61 % 200 + q * 12, q * 200 - 4, 3.6); } x.globalAlpha = 1; } SAND.forEach((p, i) => { if(!sand) return; x.globalAlpha = sand * (1 - s * .8); dot(x, p[0] * W, p[1] * H + (1 - sand) * 50, 2.6 + i % 2, '#8a6a3a', '#5c4420'); x.globalAlpha = 1; }); });
      const choose = m => new Promise(r => { k.say(m); k.buttons([['🚰 自來水', () => r(1)], ['生理食鹽水', () => r(0)]]); }); let tried = false;
      for(let ok = false; !ok;){ const bad = await choose(tried ? '換另一種水沖沖看' : '選一種水，幫忙沖眼睛'); k.buttons([]); want = bad; pour = 2.4; tried = true; if(bad){ k.say('好刺！水跑進細胞裡了', 'no'); await f.wait(2900); } else { k.say('沙子沖掉了，不會刺', 'ok'); await f.wait(2700); ok = true; } } want = 0;
      await f.ask('自來水為什麼會刺？', '水進入細胞，脹大', [['水進入細胞，脹大'], ['水太冰了', '和溫度沒關係']]); await f.ask('生理食鹽水的濃度？', '和體液差不多', [['比體液濃很多', '太濃，細胞會縮小'], ['和體液差不多']]); await f.ask('流眼淚會刺痛嗎？', '不會', [['會', '眼淚的濃度也差不多'], ['不會']]); k.win('洗傷口也用生理食鹽水');
    }),

    'g7_k23-6': game('水一直切，最後剩下什麼？', async (k, f) => {
      const I = k.images('g8-5', ['b-water']); let z = 0, want = 0, t = 0, build = false, name = ''; const M = [...Array(9)].map((_, i) => [44 + (i % 3) * 126 + (i / 3 | 0) % 2 * 24 - 12, 36 + (i / 3 | 0) * 62, i]);
      let A = [], Z = [];
      k.draw((x, dt) => { if(!k.ready(I)) return; t += dt; z += (want - z) * Math.min(1, dt * 4); ground(x, z > .5 ? '#eaf5fb' : undefined, z > .5 ? '#c3dff0' : undefined);
        if(build){ glide(A, dt); Z.forEach(q => hole(x, q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, q.full)); A.forEach(a => atom(x, a.n, a.x, a.y, a.n === 'H' ? 15 : 21)); if(name) pill(x, name, 170, 20, INK, 15); return; }
        const a = clamp((z - .45) / .3, 0, 1); if(a < 1) put(x, I['b-water'], 170, 98 + z * 40, 170 * Math.pow(7, z), { alpha: 1 - a }); if(a){ x.globalAlpha = a; M.forEach(([p, q, i]) => { x.save(); x.translate(p + Math.sin(t * 1.3 + i) * 5, q + Math.cos(t * 1.1 + i * 2) * 5); x.rotate(Math.sin(t * .6 + i) * .6); water(x, 0, 0, 9 + 6 * z); x.restore(); }); x.globalAlpha = 1; } });
      k.say('往右拉，把水放到最大'); k.slider(['原來', '放大'], 0, v => { want = v / 100; }); await f.until(() => z > .94); want = 1; await f.say('水是很多水分子組成的', 2200);
      const make = async (m, list, ids, done) => { build = true; name = ''; A = list; Z = ids; k.say(m); await f.place(A, Z, () => k.say('繼續拼', 'ok')); name = done; await f.say('拼好了！' + done.split(' ')[0], 1900); }; const q = (id, x, y) => ({ id, one: true, x, y, w: 48, h: 48 });
      await make('拖原子，拼出一個水分子', [{ n: 'H', x: 70, y: 168, want: 'H', no: '氫放在兩旁' }, { n: 'O', x: 170, y: 168, want: 'O', no: '氧放在中間' }, { n: 'H', x: 270, y: 168, want: 'H', no: '氫放在兩旁' }], [q('H', 124, 92), q('O', 170, 64), q('H', 216, 92)], '水分子 H₂O'); await f.ask('1 個水分子有幾個原子？', '3 個', [['1 個', '數數看剛剛拖了幾顆'], ['3 個']]);
      await make('再拼出一個二氧化碳', [{ n: 'O', x: 70, y: 168, want: 'O', no: '氧放在兩旁' }, { n: 'C', x: 170, y: 168, want: 'C', no: '碳放在中間' }, { n: 'O', x: 270, y: 168, want: 'O', no: '氧放在兩旁' }], [q('O', 120, 74), q('C', 170, 74), q('O', 220, 74)], '二氧化碳 CO₂');
      await f.ask('構成物質的最小單位是？', '原子', [['原子'], ['細胞', '水沒有細胞喔']]); await f.ask('構成生命的最小單位是？', '細胞', [['原子', '原子沒有生命'], ['細胞']]); k.win('原子組成分子，再成細胞');
    }),

    /* ===== 2-4 生物體的組成層次 ===== */
    'g7_k24-1': game('只有一個細胞，能自己活嗎？', async (k, f) => {
      const I = k.images(D, ['paramecium', 'amoeba', 'euglena', 'rbc', 'cheek', 'muscle']);
      k.say('放進池水，誰能自己活？'); await board(k, f, [I], [['paramecium', '草履蟲', 'y', '用纖毛游泳，自己活', '牠一個細胞就是一隻'], ['rbc', '紅血球', 'n', '離開血液就活不久', '它是人體的一部分'], ['amoeba', '變形蟲', 'y', '用偽足爬，自己活', '牠一個細胞就是一隻'], ['cheek', '口腔皮膜', 'n', '它只會保護口腔', '它是人體的一部分'], ['euglena', '眼蟲', 'y', '有葉綠體，自己活', '牠一個細胞就是一隻'], ['muscle', '肌肉細胞', 'n', '它只會收縮', '它是人體的一部分']].map(([n, s, want, say, no]) => ({ im: () => I[n], s, want, say, no })),
        [{ id: 'y', s: '自己就能活', c: GREEN }, { id: 'n', s: '離開身體會死' }]);
      await f.ask('一隻草履蟲有幾個細胞？', '1 個', [['1 個'], ['很多個', '牠是單細胞生物']]); await f.ask('人的細胞為何不能獨立？', '分工，功能專一', [['分工，功能專一'], ['因為太小', '草履蟲也很小']]); await f.ask('誰的單一細胞功能比較多？', '單細胞生物', [['多細胞生物', '它們的細胞只做一件事'], ['單細胞生物']]); k.win('單細胞全能，多細胞分工');
    }),

    'g7_k24-2': game('一個細胞，怎麼變成一個人？', async (k, f) => {
      const I = k.images(D, ['muscle', 'muscle-tissue', 'stomach', 'digestive', 'person']);
      k.say('由小到大，拖進格子排好'); await board(k, f, [I], [['muscle', '肌肉細胞', 'a', '最小的，只有一個'], ['muscle-tissue', '肌肉組織', 'b', '很多相似細胞在一起'], ['stomach', '胃', 'c', '由不同組織組成'], ['digestive', '消化系統', 'd', '很多器官一起工作'], ['person', '人', 'e', '全部合起來']].map(([n, s, want, no]) => ({ im: () => I[n], s, want, no, say: '對！' + no })),
        [['a', '細胞'], ['b', '組織'], ['c', '器官'], ['d', '器官系統'], ['e', '個體']].map(([id, s]) => ({ id, s, one: true })), { order: true, mix: [2, 4, 0, 3, 1] });
      await f.ask('血液是哪一個層次？', '組織', [['組織'], ['器官', '血液是相似細胞的集合']]); await f.ask('皮膚是哪一個層次？', '器官', [['組織', '皮膚有好幾種組織'], ['器官']]); await f.ask('心臟和胃，同一個系統嗎？', '不同系統', [['不同系統'], ['同一系統', '心臟負責循環']]); k.win('動物有五個層次');
    }),

    'g7_k24-3': game('植物的層次，和人一樣多嗎？', async (k, f) => {
      const I = k.images(D, ['stoma-open', 'guard', 'pot-fresh']), J = k.images('g7-6', ['leaf']);
      k.say('由小到大，拖進格子排好'); await board(k, f, [I, J], [{ im: () => I.guard, s: '保衛細胞', want: 'a', no: '最小的，只看一個', say: '對！最小的是細胞' }, { im: () => I['stoma-open'], c: [.5, .5, .57], s: '表皮組織', want: 'b', no: '很多細胞排在一起', say: '對！相似細胞在一起' }, { im: () => J.leaf, c: [.52, .5, .54], s: '葉', want: 'c', no: '由不同組織組成', say: '對！葉是器官' }, { im: () => I['pot-fresh'], s: '整棵植物', want: 'd', no: '全部合起來', say: '對！這就是個體' }],
        [['a', '細胞'], ['b', '組織'], ['c', '器官'], ['d', '個體']].map(([id, s]) => ({ id, s, one: true })), { order: true, mix: [2, 0, 3, 1] });
      await f.ask('和動物比，少了哪一層？', '器官系統', [['器官', '葉就是器官'], ['器官系統']]); await f.ask('葉的表皮是哪一層？', '組織', [['組織'], ['器官', '皮膚是器官，葉表皮不是']]); await f.ask('維管束是哪一層？', '組織', [['器官', '它是輸導組織'], ['組織']]); k.win('動物五層，植物四層');
    }),

    'g7_k24-4': game('地瓜和花生，是一樣的器官？', async (k, f) => {
      const I = k.images(D, ['sweet', 'cane', 'kale', 'lily', 'apple', 'peanut']);
      k.say('分分看，是哪一種器官？'); await board(k, f, [I], [['sweet', '地瓜', 'n', '地瓜是根', '它長在土裡，吸收養分'], ['apple', '蘋果', 'r', '蘋果是果實', '裡面包著種子喔'], ['cane', '甘蔗', 'n', '甘蔗是莖', '它負責支撐和運輸'], ['peanut', '花生米', 'r', '花生米是種子', '它種下去會發芽'], ['kale', '高麗菜', 'n', '高麗菜是葉', '它一片一片，是什麼？'], ['lily', '金針花', 'r', '金針花是花', '看名字就知道喔']].map(([n, s, want, say, no]) => ({ im: () => I[n], s, want, say, no })),
        [{ id: 'n', s: '營養器官 根莖葉', c: GREEN }, { id: 'r', s: '生殖器官 花果種', c: HOT }]);
      await f.ask('一粒米是哪種器官？', '生殖器官', [['營養器官', '米是稻子的種子'], ['生殖器官']]); await f.ask('馬鈴薯是植物的哪裡？', '莖', [['莖'], ['根', '地瓜才是根']]); await f.ask('生殖器官負責什麼？', '繁殖後代', [['繁殖後代'], ['製造養分', '那是葉的工作']]); k.win('根莖葉營養，花果種生殖');
    }),

    'g7_k24-5': game('細胞、細菌、病毒，誰最小？', async (k, f) => {
      const I = k.images(D, ['person', 'cheek', 'bacteria', 'virus']); let v = 0, show = 0, t = 0; // 視野寬度：3 公尺 → 0.2 奈米
      const wide = u => 3 * Math.pow(10, -10.2 * u), T = [['person', 1.6, '人', '1.6 m'], ['hair', 7e-5, '頭髮的寬度', '70 μm'], ['cheek', 5e-5, '口腔皮膜細胞', '50 μm'], ['bacteria', 2e-6, '細菌', '2 μm'], ['virus', 1e-7, '病毒', '100 nm'], ['atom', 1e-10, '原子', '0.1 nm']];
      const unit = m => m >= 1 ? +m.toPrecision(1) + ' m' : m >= .01 ? Math.round(m * 100) + ' cm' : m >= .001 ? Math.round(m * 1e3) + ' mm' : m >= 1e-6 ? Math.round(m * 1e6) + ' μm' : m >= 1e-9 ? Math.round(m * 1e9) + ' nm' : +(m * 1e9).toFixed(1) + ' nm';
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; show += (v - show) * Math.min(1, dt * 5); const w = wide(show); ground(x, '#f4f1ea', '#d8d6dc');
        const near = T.map(q => [q, q[1] / w]).filter(q => q[1] > .012 && q[1] < 2.2);
        near.forEach(([q, r]) => { const s = r * W, a = clamp(r < .05 ? (r - .012) / .03 : (2.2 - r) / 1.2, 0, 1), cx = q[0] === 'hair' ? 76 : q[0] === 'cheek' ? 236 : 170, cy = 84; if(a <= 0) return; x.globalAlpha = a;
          if(q[0] === 'hair'){ const g = x.createLinearGradient(cx - s / 2, 0, cx + s / 2, 0); g.addColorStop(0, '#2a1c14'); g.addColorStop(.35, '#8a6046'); g.addColorStop(1, '#20140e'); x.fillStyle = g; x.fillRect(cx - s / 2, 0, s, 150); } else if(q[0] === 'atom') ball(x, cx, cy, s / 2, '#d8392f'); else if(q[0] === 'person') put(x, I.person, cx, cy, Math.min(s, 400), { alpha: 1 }); else { const im = I[q[0]], h = s * im.height / im.width; put(x, im, cx, cy, h); } x.globalAlpha = 1; if(s > 26 && s < 330) pill(x, q[2], cx, 140, INK, 12); });
        let b = Math.pow(10, Math.floor(Math.log10(w * .45))); [5, 2].some(m => m * b <= w * .45 && (b *= m, true)); const L = b / w * W; x.fillStyle = 'rgba(255,255,255,.92)'; rr(x, 110, 158, 222, 34, 9); x.fill(); x.fillStyle = INK; x.fillRect(320 - L, 180, L, 3); x.fillRect(320 - L, 175, 1.5, 8); x.fillRect(318.5, 175, 1.5, 8); txt(x, unit(b), 320 - L / 2, 169, 13); txt(x, '比例尺', 122, 175, 11, INK, 'left');
      });
      const find = async (m, lo, hi) => { k.say(m); k.slider(['大', '小'], v * 100, s => { v = s / 100; }); let n = 0; await f.until(() => { const r = T[lo][1] / wide(show); return (n = r > .2 && r < hi ? n + 1 : 0) > 7; }); };
      await find('往右拉，找到頭髮和細胞', 2, 1); await f.say('細胞和頭髮差不多寬', 2100); await find('再縮小，找到細菌', 3, .9); await f.say('細菌大約 2 微米', 1900); await find('繼續縮小，找到病毒', 4, .9); await f.say('病毒只有 100 奈米', 1900); await find('最後找到原子', 5, .9); await f.say('原子比 1 奈米還小', 1900);
      await f.ask('細菌和病毒，誰比較小？', '病毒', [['細菌', '細菌用微米，病毒用奈米'], ['病毒']]); await f.ask('要量細胞，用什麼單位？', '微米 μm', [['公分 cm', '細胞肉眼看不到'], ['微米 μm']]); await f.ask('1 公尺等於幾微米？', '100 萬', [['1000', '1000 是毫米'], ['100 萬']]); k.win('微觀用微米和奈米');
    }),

    'g7_k24-6': game('照片裡的草履蟲，多長？', async (k, f) => {
      const I = k.images(D, ['paramecium', 'lotus', 'burr', 'gecko', 'velcro']); let n = 0, t = 0; const N = 5, LEN = 250, S = LEN / N, x0 = 45;
      k.draw((x, dt) => { if(!k.ready(I)) return; t += dt; ground(x, '#eaf3f0', '#c9ddd6'); const im = I.paramecium, h = LEN * im.height / im.width; put(x, im, 170, 76, h); for(let i = 0; i < n; i++){ x.fillStyle = i % 2 ? '#f0a01e' : HOT; x.fillRect(x0 + i * S, 138, S - 1, 7); txt(x, String(i + 1), x0 + (i + .5) * S, 154, 12); } x.strokeStyle = 'rgba(59,42,30,.5)'; x.setLineDash([3, 3]); x.lineWidth = 1; [x0, x0 + LEN].forEach(a => { x.beginPath(); x.moveTo(a, 76); x.lineTo(a, 146); x.stroke(); }); x.setLineDash([]); x.fillStyle = '#fff'; rr(x, 232, 164, 100, 28, 8); x.fill(); x.fillStyle = INK; x.fillRect(240, 180, S, 4); txt(x, '30 μm', 312, 180, 12); });
      k.say('用右下的比例尺量一量'); await new Promise(r => { const b = () => k.buttons([['＋ 再放一段', () => { n++; if(n === N){ k.buttons([]); r(); } else k.say('放了 ' + n + ' 段'); }]]); b(); }); await f.say('剛好 5 段！', 1500); await f.ask('1 段是 30 μm，全長是？', '150 μm', [['35 μm', '要用乘的，5 段 × 30'], ['150 μm']]); await f.say('這就是比例尺的用法', 1800);
      k.say('發明模仿了誰？拖過去'); await board(k, f, [I], [{ im: () => I.burr, s: '鬼針草', want: 'v', no: '它有小小的倒鉤', say: '倒鉤，變成魔鬼氈' }, { im: () => I.gecko, s: '壁虎的腳', want: 't', no: '牠可以黏在牆上', say: '剛毛，變成壁虎膠帶' }, { im: () => I.lotus, s: '蓮葉', want: 'p', no: '水珠會在上面滾', say: '奈米顆粒，做防水塗料' }], [{ id: 'p', s: '防水塗料', one: true }, { id: 'v', s: '魔鬼氈', one: true, art: (x, z) => { if(!z.full) pic(x, I.velcro, z.x, 62, 62, 60); } }, { id: 't', s: '壁虎膠帶', one: true }]);
      await f.ask('模仿生物的發明，叫什麼？', '仿生科技', [['仿生科技'], ['基因改造', '這沒有改變基因喔']]); k.win('看巨觀現象，找微觀原因');
    }),
  };
});
