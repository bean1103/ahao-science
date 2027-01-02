/* 九上第四章、第七章的課本關鍵字小互動。共用工具和卡片外殼在 kw-play.js。
   圖片（kw-art/g9-4、g9-7）只有物品和星球；電子、指針、晝夜、月相、影子都在這裡計算。 */
KW_PLAY.add(({ W, H, PX, INK, clamp, dot, rr, txt, arrow, label, ring, along }) => {
  const MEADOW = .441; // 草地圓盤中心在圖上的高度比例
  const NEG = '#2f6fd0', POS = '#d8483b', RAD = Math.PI / 180;
  const ease = u => u * u * (3 - 2 * u);

  /* ---------- 共用畫法 ---------- */
  function ground(x, a, b){ const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a || '#f7f2e8'); g.addColorStop(1, b || '#e4dac8'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  // 去背的圖：以中心點和寬度擺放，回傳高度
  function put(x, im, cx, cy, w, o){
    o = o || {}; const h = w * im.height / im.width; x.save(); x.translate(cx, cy); if(o.rot) x.rotate(o.rot); if(o.flip) x.scale(-1, 1);
    if(o.alpha != null) x.globalAlpha *= o.alpha; if(o.shadow !== false){ x.shadowColor = 'rgba(60,45,30,.3)'; x.shadowBlur = 7; x.shadowOffsetY = 4; }
    x.drawImage(im, -w / 2, -h / 2, w, h); x.restore(); return h;
  }
  function sign(x, px, py, plus, r){
    r = r || 5.5; dot(x, px, py, r, plus ? POS : NEG); x.strokeStyle = '#fff'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(px - r * .55, py); x.lineTo(px + r * .55, py);
    if(plus){ x.moveTo(px, py - r * .55); x.lineTo(px, py + r * .55); } x.stroke();
  }
  function pill(x, s, px, py, color, size){ size = size || 13; x.font = '700 ' + size + 'px sans-serif'; const w = x.measureText(s).width + 16; x.fillStyle = 'rgba(255,255,255,.94)'; rr(x, px - w / 2, py - 11, w, 22, 11); x.fill(); txt(x, s, px, py, size, color); }
  // 有光澤的電線，ps 是畫面座標
  function cable(x, ps, color){
    const go = () => { x.beginPath(); ps.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); };
    x.save(); x.lineJoin = x.lineCap = 'round'; x.shadowColor = 'rgba(60,45,30,.35)'; x.shadowBlur = 5; x.shadowOffsetY = 3; x.strokeStyle = color || '#39424d'; x.lineWidth = 6; go();
    x.shadowColor = 'transparent'; x.translate(0, -1.2); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.6; go(); x.restore();
  }
  // 沿線跑的電子；u 是 0～1 的進度
  function flow(x, ps, u, n){ const q = ps.map(p => [p[0], p[1]]); for(let i = 0; i < n; i++){ const p = along(q, (u + i / n) % 1); sign(x, p[0], p[1], false, 4.2); } }
  // 電表：刻度、數字、指針由程式畫在空白視窗裡。指針的軸在視窗下方（圖寬 .5、圖高 .74 的地方）
  const TERM = [[-.33, .34], [.32, .34]]; // 黑、紅接線柱離中心多遠（以圖寬計）
  function meter(x, im, cx, cy, w, v, max, unit, nums){
    put(x, im, cx, cy, w); const py = cy + w * .24, at = q => (-123 + 66 * q) * RAD, on = (q, l) => [cx + Math.cos(at(q)) * w * l, py + Math.sin(at(q)) * w * l];
    x.strokeStyle = INK; x.lineWidth = 1; for(let i = 0; i <= 10; i++){ const a = on(i / 10, .59), b = on(i / 10, i % 5 ? .56 : .54); x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); }
    nums.forEach((s, i) => txt(x, s, ...on(i / (nums.length - 1), .48), 10)); txt(x, unit, cx, py - w * .33, 13);
    const q = clamp(v / max, -.11, 1.05); x.strokeStyle = POS; x.lineWidth = 2; x.beginPath(); x.moveTo(...on(q, .27)); x.lineTo(...on(q, .57)); x.stroke();
  }
  // 燈泡：wy 是電線的高度，燈座的接線柱剛好在線上
  function bulb(x, I, cx, wy, w, lit){
    const cy = wy - w * .37, gy = wy - w * .72;
    if(lit > 0){ const g = x.createRadialGradient(cx, gy, 0, cx, gy, w * 1.1); g.addColorStop(0, 'rgba(255,205,80,' + .85 * lit + ')'); g.addColorStop(1, 'rgba(255,205,80,0)'); x.fillStyle = g; x.fillRect(cx - w * 1.2, gy - w * 1.2, w * 2.4, w * 2.4); }
    put(x, I['bulb-off'], cx, cy, w); if(lit > 0) put(x, I['bulb-on'], cx, cy, w, { alpha: Math.min(1, lit * 1.3), shadow: false });
  }

  /* ---------- 天文共用 ---------- */
  function space(x, a, b, w, h){
    x.fillStyle = '#070b18'; x.fillRect(a, b, w, h);
    for(let i = 0; i < 40; i++){ x.fillStyle = 'rgba(255,255,255,' + (.25 + (i * 37 % 50) / 100) + ')'; const s = i % 7 ? .8 : 1.5; x.fillRect(a + (i * 97.3) % w, b + (i * 61.7) % h, s, s); }
  }
  // 圓形星球：圖已經去背成剛好一顆球
  function globe(x, im, cx, cy, r, rot){ x.save(); x.translate(cx, cy); x.rotate(rot || 0); x.beginPath(); x.arc(0, 0, r, 0, 7); x.clip(); x.drawImage(im, -r, -r, r * 2, r * 2); x.restore(); }
  // 太陽在左邊時的黑夜面
  function night(x, cx, cy, r){ const g = x.createLinearGradient(cx - r * .12, 0, cx + r * .12, 0); g.addColorStop(0, 'rgba(3,6,20,0)'); g.addColorStop(1, 'rgba(3,6,20,.82)'); x.save(); x.beginPath(); x.arc(cx, cy, r + .5, 0, 7); x.clip(); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2 + 1, r * 2 + 1); x.restore(); }
  function sunGlow(x, cx, cy, r){ const g = x.createRadialGradient(cx, cy, r * .3, cx, cy, r * 2.2); g.addColorStop(0, 'rgba(255,220,120,1)'); g.addColorStop(.35, 'rgba(255,170,50,.7)'); g.addColorStop(1, 'rgba(255,140,30,0)'); x.fillStyle = g; x.fillRect(cx - r * 2.2, cy - r * 2.2, r * 4.4, r * 4.4); }
  // 從地球（北半球）看到的月相；a 是月球離太陽的角度，0 新月、90 上弦、180 滿月
  function phase(x, im, cx, cy, r, a){
    globe(x, im, cx, cy, r); const wax = a < Math.PI, c = Math.cos(a) * r * (wax ? 1 : -1);
    x.beginPath(); x.arc(cx, cy, r + .6, -Math.PI / 2, Math.PI / 2, wax); // 暗的那一側
    x.ellipse(cx, cy, Math.abs(c), r + .6, 0, Math.PI / 2, -Math.PI / 2, c > 0); x.closePath(); x.fillStyle = 'rgba(6,9,22,.9)'; x.fill();
  }

  return {
    /* 4-1 三種起電：摩擦 → 接觸 → 感應 */
    'g9_k41-1': { q: '東西怎麼會帶電？', wide: true, start(k){
      const I = k.images('g9-4', ['rod', 'fur', 'ball', 'finger']);
      const B = { x: 235, y: 50, r: 22 }; // 金屬球在畫面上的位置
      let stage = 'rub', rub = 0, fx = 200, t = 0, rod = 0, near = 0, fin = 0, touched = false, lost = 0, cut = false, gone = false;
      const spot = i => [86 + i * 21, 112 + (i % 2 ? 5 : -5)];
      k.say('拿毛皮來回摩擦塑膠棒');
      k.pointer((px, py, d) => { if(stage !== 'rub' || !I.ok || !d) return; const n = clamp(px, 168, 300); rub += Math.min(40, Math.abs(n - fx)) / 600; fx = n;
        if(rub >= 1){ stage = 'ask'; k.pointer(null); k.pick('藍色的電子跑去哪裡？', '塑膠棒', [['毛皮', '看藍點停在哪裡'], ['塑膠棒']], () => {
          k.say('得到電子，塑膠棒帶負電', 'ok'); k.buttons([]); k.later(2200, () => { stage = 'touch'; t = 0; k.say('再來，用棒子碰金屬球'); k.buttons([['碰一下金屬球', () => { touched = true; k.buttons([]); k.later(1900, () => k.pick('碰過以後，球帶什麼電？', '負電', [['負電'], ['正電', '電子跑到球上了']], () => { k.say('接觸起電，帶同性電', 'ok'); k.buttons([]); k.later(2200, induce); })); }]]); }); }); } }, () => [[fx + 30, 100], [292, 100], [190, 100], [292, 100], [190, 100]]);
      function induce(){
        stage = 'induce'; touched = false; rod = lost = 0; k.say('這次只靠近，不碰到球');
        k.later(1800, () => { let n = 0; const ASK = ['電子被推開了，先做什麼？', '電子跑進手指，再來呢？', '最後一步是什麼？'];
          const step = (i, b, why) => { if(i < n) return; if(i !== n){ k.say(why, 'no'); k.later(1700, () => { if(n < 3) k.say(ASK[n]); }); return; }
            b.disabled = true; n++; if(i === 0) touched = true; if(i === 1) cut = true; if(i === 2) gone = true;
            if(n < 3) k.later(900, () => k.say(ASK[n])); else { k.buttons([]); k.later(1400, () => k.pick('球少了電子，帶什麼電？', '正電', [['負電', '電子已經跑走了'], ['正電']], () => k.win('接觸帶同性，感應帶異性'))); } };
          k.say(ASK[0]); k.buttons([['棒子移走', b => step(2, b, n ? '手還在，電子會跑回來' : '電子會回到原位')], ['手指碰球', b => step(0, b, '')], ['手指移開', b => step(1, b, '手指還沒碰到球')]]); });
      }
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; ground(x);
        if(stage === 'rub' || stage === 'ask'){
          put(x, I.rod, 190, 112, 240); if(stage === 'ask') fx += (338 - fx) * Math.min(1, dt * 4);
          put(x, I.fur, fx + 57, 106, 230); const n = Math.floor(clamp(rub, 0, 1) * 8);
          for(let i = 0; i < 8; i++){ const s = spot(i); if(i < n) sign(x, s[0], s[1], false); else sign(x, fx - 36 + (i % 4) * 14, 82 + (i > 3 ? 14 : 0), false); }
          if(stage === 'ask'){ pill(x, '負電', 160, 146, NEG); pill(x, '正電', 256, 52, POS); }
          return;
        }
        const ind = stage === 'induce'; rod += ((gone ? -1 : ind ? .82 : touched ? 1 : .55) - rod) * Math.min(1, dt * 3.4); near += ((ind && !gone ? 1 : 0) - near) * Math.min(1, dt * 3);
        fin += ((ind && touched && !cut ? 1 : 0) - fin) * Math.min(1, dt * 4);
        const hb = B.r / .141; put(x, I.ball, B.x, B.y - B.r + hb / 2, hb * I.ball.width / I.ball.height); // 球的半徑是整張圖高的 0.141
        const end = 213 * rod - (ind ? 6 : 0); put(x, I.rod, end - 90, B.y, 180); if(fin > .02) put(x, I.finger, B.x + B.r + 60 + (1 - fin) * 110, B.y + 12, 130);
        if(ind){ if(touched) lost = Math.min(1, lost + dt / 1.2); } else if(touched && rod > .96) lost = Math.min(1, lost + dt / 1.2);
        const e = ease(lost), on = ind ? 0 : Math.round(e * 4);
        for(let i = 0; i < 8 - on; i++) sign(x, end - 24 - i * 18, B.y + (i % 2 ? 4 : -4), false);
        if(!ind) for(let i = 0; i < on; i++){ const a = i * 1.57 + .8; sign(x, B.x + Math.cos(a) * 14, B.y + Math.sin(a) * 14, false); }
        else {
          for(let i = 0; i < 4; i++){ const a = (i - 1.5) * .5, o = i * 1.57 + .8; // 正電不會動，電子被推到右邊再流進手指
            const spread = gone ? 1 - near : 0; sign(x, B.x - (Math.cos(a) * 17) * (1 - spread) + Math.cos(o) * 15 * spread, B.y + Math.sin(a) * 17 * (1 - spread) + Math.sin(o) * 15 * spread, true);
            const go = clamp(e * 2 - i * .3, 0, 1), sx = B.x + Math.cos(o) * 9 * (1 - near) + Math.cos(a) * 17 * near, sy = B.y + Math.sin(o) * 9 * (1 - near) + Math.sin(a) * 17 * near;
            if(go < 1) sign(x, sx + go * 70, sy + go * 4, false); }
        }
        if(!ind && lost === 1) pill(x, '負電', B.x + 58, 30, NEG); if(gone && near < .15) pill(x, '正電', B.x + 58, 30, POS);
      });
    } },

    /* 4-1 庫侖定律：兩顆吊著的帶電小球 */
    'g9_k41-2': { q: '帶電的球，會吸還是推？', wide: true, start(k){
      const I = k.images('g9-4', ['foil', 'rod', 'paper']), TOP = 6, LEN = 104, R = 17;
      let gap = 190, want = 190, d = 0, v = 0, same = true, F = 0, stage = 0, t = 0, jump = 0, held = 0;
      const slide = () => k.slider(['遠', '近'], 0, s => { want = 190 - s * 1.1; });
      const papers = [...Array(9)].map((_, i) => ({ x: 105 + i * 16, y: 168 + (i * 7 % 10), a: i * 1.3, s: 13 + i % 3 * 3 }));
      k.say('兩球都帶負電，把球拉近'); slide();
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; ground(x);
        if(stage === 3){
          if(jump) jump += dt; const y = 52 + 42 * ease(clamp(t / 1.2, 0, 1)); put(x, I.rod, 170, y, 210); for(let i = 0; i < 9; i++) sign(x, 90 + i * 20, y + (i % 2 ? 4 : -4), false);
          papers.forEach((p, i) => { const u = jump ? ease(clamp((jump - i * .09) / .45, 0, 1)) : 0; put(x, I.paper, p.x, p.y + (y + 16 - p.y) * u, p.s, { rot: p.a + u * 1.5 }); });
          return;
        }
        gap += (want - gap) * Math.min(1, dt * 5);
        const r = Math.max(gap + 2 * d, R * 2 + 6); F = 45000 / (r * r) * (same ? 1 : -1); // 力和距離平方成反比
        v += (F * 22 - d * 26 - v * 5) * dt; d += v * dt; d = clamp(d, -(gap - R * 2 - 6) / 2, 60);
        [-1, 1].forEach(s => { const px = W / 2 + s * gap / 2, bx = W / 2 + s * (gap / 2 + d), by = TOP + Math.sqrt(LEN * LEN - d * d);
          x.strokeStyle = '#7b6a58'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(px, TOP); x.lineTo(bx, by - R); x.stroke(); put(x, I.foil, bx, by, R * 2);
          const plus = s > 0 && !same; [[-6, -4], [6, -3], [0, 7]].forEach(q => sign(x, bx + q[0], by + q[1], plus));
          const l = clamp(Math.abs(F) * 6.5, 7, F > 0 ? 62 : r / 2 - 4), out = s * (F > 0 ? 1 : -1); arrow(x, bx, by + 32, bx + out * l, by + 32, 5, '#e06d47'); });
        x.fillStyle = '#b89b75'; x.fillRect(0, 0, W, TOP);
        pill(x, F > 0 ? '互相推開' : '互相吸引', W / 2, 180);
        held = want < 100 ? held + dt : 0;
        if(stage === 0 && held > .9){ stage = 1; k.say('越靠近，推力越大', 'ok'); k.later(1900, () => { want = 190; k.say('把右邊的球換成正電'); k.buttons([['換成正電', () => { same = false; d = v = 0; stage = 2; held = 0; k.say('再把兩球拉近看看'); slide(); }]]); }); }
        if(stage === 2 && held > .9){ stage = 2.5; k.say('異性電，互相吸引', 'ok'); k.later(1900, () => k.pick('兩球受的力，誰比較大？', '一樣大', [['左球', '看箭頭，一樣長'], ['右球', '看箭頭，一樣長'], ['一樣大']], () => { k.say('大小相等，方向相反', 'ok'); k.buttons([]);
          k.later(2000, () => { stage = 3; t = 0; k.pick('紙片不帶電，會被吸嗎？', '會', [['會'], ['不會', '試過用尺吸紙片嗎？']], () => { jump = .001; k.buttons([]); k.say('吸起來了！', 'ok'); k.later(1900, () => k.win('近的一端是異性電，相吸')); }); }); })); }
      });
    } },

    /* 4-2 電流與電子流 */
    'g9_k42-1': { q: '開關一按，誰在跑？', wide: true, start(k){
      const I = k.images('g9-4', ['battery', 'bulb-off', 'bulb-on', 'switch-open', 'switch-shut']);
      const Y = 74, A = [[125, 160], [36, 160], [36, Y], [74, Y]], Z = [[136, Y], [304, Y], [304, 160], [215, 160]], LOOP = [...A, [89, Y], [89, Y - 9], [121, Y - 9], [121, Y], ...Z]; let on = false, u = 0, lit = 0, cur = 0;
      k.say('按開關，看藍色的電子'); k.buttons([['閉合開關', () => { on = true; k.say('燈亮了！看電子往哪跑'); k.buttons([]);
        k.later(3200, () => k.pick('電子從電池哪一端出來？', '負極', [['正極', '看電池左邊的藍點'], ['負極']], () => { cur = 1; k.say('紅色箭頭是電流方向', 'ok'); k.buttons([]);
          k.later(2400, () => k.pick('電流和電子，方向一樣嗎？', '相反', [['一樣', '比一比箭頭和藍點'], ['相反']], () => { k.say('電流從正極流向負極', 'ok'); k.buttons([]);
            k.later(2200, () => k.pick('3 秒流過 6 庫侖，電流是？', '2 安培', [['18 安培', '是電量除以時間'], ['2 安培'], ['0.5 安培', '反了，6 除以 3']], () => k.win('對！電流是每秒的電量'))); })); })); }]]);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; ground(x); lit += ((on ? 1 : 0) - lit) * Math.min(1, dt * 6); if(on) u = (u + dt * .09) % 1;
        cable(x, A); cable(x, Z); const sw = on ? I['switch-shut'] : I['switch-open']; put(x, sw, 105, Y + 15 - 40 * sw.height / sw.width, 80);
        if(on) flow(x, LOOP, u, 22); else { flow(x, A, 0, 8); flow(x, Z, .05, 13); }
        bulb(x, I, 222, Y, 66, lit); put(x, I.battery, 170, 160, 100);
        pill(x, '負極', 100, 184, NEG, 12); pill(x, '正極', 240, 184, POS, 12);
        if(cur){ arrow(x, 324, 148, 324, 88, 6, POS); arrow(x, 16, 88, 16, 148, 6, POS); }
      });
    } },

    /* 4-2 安培計：量兩條支路，再猜總電流 */
    'g9_k42-2': { q: '兩條路的電流，會相加嗎？', wide: true, start(k){
      const I = k.images('g9-4', ['battery', 'bulb-off', 'bulb-on', 'meter']), P = [[168, 48, .3], [168, 108, .5], [168, 168, .8]];
      let at = -1, seen = {}, n = 0, open = 2, t = 0, u = 0, back = false;
      k.say('點圈圈，把安培計串進去');
      k.tap((px, py) => { const i = P.findIndex(p => Math.hypot(p[0] - px, p[1] - py) < 24); if(i < 0 || i > open) return; if(i === 2 && !seen.ask){ k.say('先量上面兩條支路', 'no'); return; }
        at = i; if(i < 2 && !seen.ask){ seen[i] = 1; k.say(i ? '這條是 0.5 A' : '這條是 0.3 A', 'ok'); if(seen[0] && seen[1]){ seen.ask = 1; open = -1; k.later(1500, () => k.pick('總電流會是多少？', '0.8 A', [['0.5 A', '兩條路的都要算'], ['0.2 A', '不是相減'], ['0.8 A']], () => { k.buttons([]); k.say('點最下面的圈圈，量量看'); open = 2; })); } }
        else if(i === 2 && !seen.all){ seen.all = 1; open = -1; k.say('0.3＋0.5＝0.8 A', 'ok'); k.later(2200, () => k.pick('正負極接反，指針會怎樣？', '往左偏', [['往左偏'], ['不會動', '電流還是有流過']], () => { back = true; k.say('要立刻斷電，對調接線', 'ok'); k.buttons([]); k.later(2300, () => k.win('並聯相加，串聯處處相等')); })); } });
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; u = (u + dt * .16) % 1; ground(x);
        n += ((at < 0 ? 0 : back ? -.12 : P[at][2]) - n) * Math.min(1, dt * 6);
        const M = [[60, 168], [20, 168], [20, 108]], N = [[200, 108], [200, 168], [130, 168]];
        cable(x, [[20, 108], [20, 48], [200, 48], [200, 108]]); cable(x, [...M, ...N]);
        flow(x, [[20, 108], [20, 48], [200, 48], [200, 108]], u, 3); flow(x, [[20, 108], [200, 108]], u, 5); flow(x, M, u, 8); flow(x, N, u, 8);
        bulb(x, I, 90, 108, 42, 1); bulb(x, I, 90, 48, 42, .6); put(x, I.battery, 95, 168, 76);
        P.forEach((p, i) => { if(i === at){ dot(x, p[0], p[1], 13, '#fff', INK); txt(x, 'A', p[0], p[1], 14); } else if(i <= open){ dot(x, p[0], p[1], 11, 'rgba(255,255,255,.75)'); ring(x, p[0], p[1], t + i, 11); } });
        meter(x, I.meter, 272, 84, 124, n, 1, 'A', ['0', '0.5', '1']); if(at >= 0 && !back) pill(x, P[at][2] + ' A', 272, 168, POS, 14);
      });
    } },

    /* 4-3 伏特計：先量電池，再比串聯和並聯 */
    'g9_k43-1': { q: '燈泡分到幾伏特？', wide: true, start(k){
      const I = k.images('g9-4', ['battery', 'bulb-off', 'bulb-on', 'meter']);
      let stage = 0, red = false, black = false, n = 0, par = false, sel = -1, off = false, t = 0, u = 0; const seen = {};
      const spots = () => par ? [[101, 48], [101, 108]] : [[60, 78], [142, 78]]; // 燈泡的位置，y 是電線高度
      const kinds = () => k.buttons([['串聯', () => kind(false)], ['並聯', () => kind(true)]]);
      const kind = p => { par = p; sel = -1; k.mark(p ? 1 : 0); k.say('點一顆燈泡，量它的電壓'); };
      k.say('紅線接正極，點電池哪端？');
      k.tap((px, py) => {
        if(!I.ok) return;
        if(stage === 0){ if(Math.abs(py - 100) > 40 || px > 205) return; const right = px > 105;
          if(!red){ if(right){ red = true; k.say('對！再點另一端接黑線'); } else k.say('凸起來的那端才是正極', 'no'); }
          else if(!black && !right){ black = true; k.say('一顆電池大約 1.5 V', 'ok'); k.later(2200, () => { stage = 1; k.say('兩顆電池共 3 V，接燈泡'); kinds(); kind(false); }); } return; }
        if(stage !== 1) return; const i = spots().findIndex(p => Math.hypot(p[0] - px, p[1] - 14 - py) < 38); if(i < 0) return;
        sel = i; seen[par] = 1; k.say(par ? '並聯，每顆都是 3 V' : '串聯，每顆只分到 1.5 V', 'ok');
        if(seen[true] && seen[false]){ stage = 2; k.buttons([]); k.later(2200, () => { sel = -1; pull(false); }); } else k.later(1900, () => { if(stage === 1) k.say(par ? '再按「串聯」比較' : '再按「並聯」比較'); });
      });
      function pull(p){ // 先串聯、再並聯，各拔掉一顆
        par = p; off = false; k.say(p ? '換並聯，也拔掉一顆' : '串聯時，拔掉一顆會怎樣？');
        k.buttons([['拔掉一顆燈泡', () => { off = true; k.buttons([]); k.say(p ? '另一顆還是亮的！' : '兩顆都熄了！', 'ok');
          k.later(2200, () => { if(!p) return pull(true); k.pick('家裡的電器，怎麼接？', '並聯', [['串聯', '關一個，全部都會停'], ['並聯']], () => k.win('並聯電壓相同，互不影響')); }); }]]);
      }
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; ground(x); const v = stage === 0 ? (red && black ? 1.5 : 0) : sel < 0 ? 0 : par ? 3 : 1.5; n += (v - n) * Math.min(1, dt * 6);
        const mx = 272, my = 78, mw = 118, probe = (a, b, c, n) => { const e = mx + TERM[n][0] * mw, f = my + TERM[n][1] * mw; x.save(); x.lineWidth = 3; x.lineCap = 'round'; x.strokeStyle = c; x.beginPath(); x.moveTo(a, b); x.bezierCurveTo(a, 190, e, 205, e, f); x.stroke(); x.restore(); dot(x, a, b, 4.5, c, '#fff'); dot(x, e, f, 4, c, '#fff'); };
        meter(x, I.meter, mx, my, mw, n, 3, 'V', ['0', '1.5', '3']);
        if(stage === 0){
          put(x, I.battery, 105, 100, 150); pill(x, '負極', 40, 66, NEG, 12); pill(x, '正極', 170, 66, POS, 12); if(!red) ring(x, 180, 100, t); if(!black) ring(x, 30, 100, t + 1);
        } else {
          u = (u + dt * (par ? .16 : .08)) % 1; const live = !(off && !par);
          if(par){ const up = [[14, 108], [14, 48], [188, 48], [188, 108]], m = off ? 5 : 10;
            if(off){ cable(x, [[14, 108], [14, 48], [84, 48]]); cable(x, [[118, 48], [188, 48], [188, 108]]); } else { cable(x, up); flow(x, up, u, 5); }
            cable(x, [[60, 168], [14, 168], [14, 108], [188, 108], [188, 168], [140, 168]]); flow(x, [[14, 108], [188, 108]], u, 5); flow(x, [[60, 168], [14, 168], [14, 108]], u, m); flow(x, [[188, 108], [188, 168], [140, 168]], u, m); }
          else { const L = [[60, 168], [14, 168], [14, 78], [188, 78], [188, 168], [140, 168]]; if(off){ cable(x, [...L.slice(0, 3), [125, 78]]); cable(x, [[159, 78], ...L.slice(3)]); } else { cable(x, L); flow(x, L, u, 12); } }
          [1, 0].forEach(i => { const p = spots()[i], out = off && (par ? i === 0 : i === 1); if(out) return; bulb(x, I, p[0], p[1], 44, live ? par ? 1 : .4 : 0); if(stage === 1 && i !== sel) ring(x, p[0], p[1] - 18, t + i, 28); });
          put(x, I.battery, 64, 168, 74); put(x, I.battery, 137, 168, 74); pill(x, par ? '並聯' : '串聯', 178, 18, INK, 13);
        }
        if(stage === 0){ if(black) probe(30, 100, '#222', 0); if(red) probe(180, 100, POS, 1); }
        else if(sel >= 0){ const p = spots()[sel]; probe(p[0] - 16, p[1], '#222', 0); probe(p[0] + 16, p[1], POS, 1); }
        if(v) pill(x, v + ' V', mx, 184, POS, 14);
      });
    } },

    /* 4-4 歐姆定律：加電池，在圖上點出直線 */
    'g9_k44-1': { q: '電壓變大，電流怎麼變？', wide: true, start(k){
      const I = k.images('g9-4', ['battery', 'coil', 'led']), O = [206, 162], S = [18, 230]; // 每 1 V 18 px、每 1 A 230 px
      const X = v => O[0] + v * S[0], Y = a => O[1] - a * S[1]; let n = 0, line = 0, led = 0, go = false, u = 0, t = 0;
      k.say('加一顆電池，看電流多大');
      const add = () => { n++; k.say(1.5 * n + ' V，電流 ' + (n / 10).toFixed(1) + ' A', 'ok'); if(n < 4) return; k.buttons([]);
        k.later(1500, () => k.pick('四個點，連起來像什麼？', '直線', [['曲線', '拿尺比比看'], ['直線']], () => { line = .001; k.say('過原點的直線，就是正比', 'ok'); k.buttons([]);
          k.later(2300, () => k.pick('4.5V 配 0.3A，電阻？', '15 歐姆', [['1.35 歐姆', '是相除，不是相乘'], ['15 歐姆']], () => { k.say('電壓÷電流，每點都是 15', 'ok'); k.buttons([]);
            k.later(2300, () => { go = true; t = 0; k.say('換成 LED，線就彎了'); k.later(2800, () => k.pick('誰才符合歐姆定律？', '電阻線圈', [['LED', '它的線是彎的'], ['電阻線圈']], () => k.win('對！電壓＝電流×電阻'))); }); })); })); };
      k.buttons([['＋ 加一顆電池', add]]);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; ground(x); t += dt; u = (u + dt * .06 * n) % 1; if(line) line = Math.min(1, line + dt / .8); if(go) led = Math.min(1, led + dt / 1.8);
        const ty = go ? 108 : 52, la = go ? 79 : 44, lb = go ? 95 : 130, L = [[22, 150], [14, 150], [14, ty], [160, ty], [160, 150], [152, 150]]; cable(x, [...L.slice(0, 3), [la, ty], ...(go ? [[la, 96]] : [])]); if(go) cable(x, [[84, 150], [160, 150]]); cable(x, [[lb, ty], ...L.slice(3)]);
        if(go){ const g = x.createRadialGradient(87, 34, 0, 87, 34, 44); g.addColorStop(0, 'rgba(255,60,40,.55)'); g.addColorStop(1, 'rgba(255,60,40,0)'); x.fillStyle = g; x.fillRect(40, 0, 94, 80); put(x, I.led, 87, 58, 37, { flip: true }); } // 長腳接正極
        else put(x, I.coil, 87, 49, 96); if(n && !go) flow(x, L, u, 12);
        for(let i = 0; i < 4; i++) if(!go || i < 2) put(x, I.battery, 36 + i * 34, 150, 34, i < n ? {} : { alpha: .18, shadow: false });
        if(n && !go) pill(x, 1.5 * n + ' V', 87, 178, INK);
        x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, 172, 8, 162, 180, 10); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.6; x.beginPath(); x.moveTo(O[0], 34); x.lineTo(O[0], O[1]); x.lineTo(326, O[1]); x.stroke();
        txt(x, '電流 A', 212, 22, 11); txt(x, '電壓 V', 250, 181, 11);
        for(let i = 1; i < 5; i++){ x.strokeStyle = 'rgba(59,42,30,.13)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X(1.5 * i), O[1]); x.lineTo(X(1.5 * i), 40); x.moveTo(O[0], Y(i / 10)); x.lineTo(320, Y(i / 10)); x.stroke(); txt(x, '0.' + i, 191, Y(i / 10), 10); if(i < 4) txt(x, String(1.5 * i), X(1.5 * i), 170, 10); }
        if(line){ x.strokeStyle = NEG; x.lineWidth = 2.5; x.beginPath(); x.moveTo(O[0], O[1]); x.lineTo(X(6 * line), Y(.4 * line)); x.stroke(); }
        for(let i = 1; i <= n; i++) dot(x, X(1.5 * i), Y(i / 10), 5, NEG, '#fff');
        if(led){ x.strokeStyle = POS; x.lineWidth = 2.5; x.beginPath(); for(let q = 0; q <= led; q += .02){ const v = q * 3.1, a = Math.min(.47, .0006 * Math.exp(v * 2.15) - .0006); q ? x.lineTo(X(v), Y(a)) : x.moveTo(X(v), Y(a)); } x.stroke(); }
      });
    } },

    /* 4-4 影響電阻的因素：長度、粗細、材料 */
    'g9_k44-2': { q: '怎麼換電線，燈才最亮？', wide: true, start(k){
      const I = k.images('g9-4', ['copper', 'nichrome', 'bulb-off', 'bulb-on', 'battery', 'heater', 'cord']), C = { long: true, thin: true, ni: true };
      let u = 0, len = 200, th = 7, cur = 0, done = false, end = false, mix = 0; const names = () => [['長度：' + (C.long ? '長' : '短'), 'long'], ['粗細：' + (C.thin ? '細' : '粗'), 'thin'], ['材料：' + (C.ni ? '鎳鉻' : '銅'), 'ni']];
      const amp = () => 1 / ((C.long ? 2 : 1) * (C.thin ? 3 : 1) * (C.ni ? 4 : 1)); // 電阻和長度成正比、和截面積成反比；鎳鉻合金的電阻大得多
      const SAY = { long: ['變長，電阻變大', '變短，電流變大'], thin: ['變細，電阻變大', '變粗，電流變大'], ni: ['鎳鉻絲，電阻大', '銅線，電阻小'] };
      const show = () => k.buttons(names().map(([s, key]) => [s, () => { C[key] = !C[key]; show(); k.say(SAY[key][C[key] ? 0 : 1], C[key] ? 'no' : 'ok');
        if(amp() === 1 && !done){ done = true; k.buttons([]); k.later(700, () => k.say('最亮了！短、粗、銅線', 'ok')); k.later(2800, () => k.pick('電暖器要發熱，用哪種線？', '鎳鉻絲', [['銅線', '電阻太小，不太會熱'], ['鎳鉻絲']], () => { end = true; k.buttons([]); k.say('電線用銅，電暖器用鎳鉻', 'ok'); k.later(2600, () => k.win('越長越細，電阻越大')); })); } }]));
      k.say('換電線，讓燈泡最亮'); show();
      k.draw((x, dt) => {
        if(!k.ready(I)) return; ground(x); const q = Math.min(1, dt * 5); len += ((C.long ? 200 : 100) - len) * q; th += ((C.thin ? 8 : 24) - th) * q; cur += (amp() - cur) * q; if(end) mix = Math.min(1, mix + dt / .6);
        u = (u + dt * (.02 + .28 * cur)) % 1; const cy = 42, by = 158, a = W / 2 - len / 2, b = W / 2 + len / 2, L = [[70, by], [24, by], [24, cy], [a, cy]], M = [[b, cy], [316, cy], [316, by], [166, by]];
        cable(x, [[70, by], [24, by], [24, cy], [a + 4, cy]]); cable(x, [[b - 4, cy], [316, cy], [316, by], [150, by]]); flow(x, L, u, 7); flow(x, M, u, 7);
        x.save(); x.shadowColor = 'rgba(60,45,30,.35)'; x.shadowBlur = 6; x.shadowOffsetY = 4; x.drawImage(C.ni ? I.nichrome : I.copper, a, cy - th / 2, len, th); x.restore();
        [a, b].forEach(p => { x.fillStyle = '#4d5560'; rr(x, p - 5, cy - 16, 10, 32, 3); x.fill(); });
        for(let i = 0; i < 7; i++) sign(x, a + 8 + (len - 16) * ((u + i / 7) % 1), cy + (C.thin ? 0 : (i % 3 - 1) * 7), false, C.thin ? 3 : 3.6);
        put(x, I.battery, 110, by, 92); bulb(x, I, 240, by, 74, cur < .1 ? .06 : Math.pow(cur, .7));
        txt(x, '電流', 62, 98, 13); x.fillStyle = '#d9ccb6'; rr(x, 82, 92, 90, 12, 6); x.fill(); x.fillStyle = '#e06d47'; rr(x, 82, 92, Math.max(12, 90 * cur), 12, 6); x.fill();
        if(mix){ x.save(); x.globalAlpha = mix; ground(x); put(x, I.cord, 92, 92, 128); put(x, I.heater, 250, 88, 112); pill(x, '銅線', 92, 176); pill(x, '鎳鉻絲', 250, 176); x.restore(); }
      });
    } },

    /* 7-1 類地行星、類木行星：排順序，再分兩類 */
    'g9_k71-1': { q: '八顆行星，誰離太陽最近？', wide: true, start(k){
      const EN = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'], NAME = ['水星', '金星', '地球', '火星', '木星', '土星', '天王星', '海王星'];
      const R = [9, 13, 14, 11, 21, 15, 13, 13], I = k.images('g9-7', ['sun', ...EN]), MIX = [4, 1, 7, 2, 0, 5, 3, 6];
      const P = EN.map((_, i) => { const m = MIX.indexOf(i); return { x: 75 + (m % 4) * 70, y: m < 4 ? 104 : 158, u: 0 }; }), slot = [57, 86, 118, 148, 186, 238, 284, 321];
      let n = 0, stage = 'order', got = {}, t = 0;
      k.say('照順序點，從最靠近太陽的');
      k.tap((px, py) => {
        if(!I.ok) return; const at = i => P[i].u > .5 ? stage === 'order' ? null : [slot[i], P[i].fy || 40] : [P[i].x, P[i].y]; let b = -1, m = 30;
        EN.forEach((_, i) => { const p = at(i); if(p){ const d = Math.hypot(p[0] - px, p[1] - py); if(d < m){ m = d; b = i; } } }); if(b < 0) return;
        if(stage === 'order'){ if(b < n) return; if(b !== n){ k.say('那是' + NAME[b] + '，還沒輪到它', 'no'); return; } P[b].u = .001; n++; k.say(NAME[b] + (n < 8 ? '！下一顆呢？' : '！排好了'), 'ok');
          if(n === 8) k.later(1600, () => { stage = 'sort'; k.say('點出 4 顆岩石做的行星'); }); }
        else if(stage === 'sort'){ if(b > 3){ k.say(NAME[b] + '是氣體和冰', 'no'); return; } got[b] = 1; const c = Object.keys(got).length; k.say(NAME[b] + '，有堅硬的外殼', 'ok');
          if(c === 4){ stage = 'ask'; k.later(1500, () => k.pick('哪一類的平均密度比較大？', '類地行星', [['類木行星', '氣體和冰比較輕'], ['類地行星']], () => { k.say('岩石和金屬，密度大', 'ok'); k.buttons([]); k.later(2000, () => k.pick('哪一類全都有行星環？', '類木行星', [['類木行星'], ['類地行星', '地球有環嗎？']], () => k.win('內 4 類地，外 4 類木'))); })); } }
      }, () => stage === 'order' ? P.filter(p => !p.u).map(p => [p.x, p.y]) : stage === 'sort' ? P.map((p, i) => [slot[i], p.fy || 40]).filter((_, i) => !got[i]) : []);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; space(x, 0, 0, W, H); const down = stage === 'ask' ? 1 : 0;
        sunGlow(x, 0, 40, 26); globe(x, I.sun, 0, 40, 30); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 1; x.beginPath(); x.moveTo(34, 40); x.lineTo(W, 40); x.stroke();
        EN.forEach((e, i) => {
          const p = P[i]; if(p.u) p.u = Math.min(1, p.u + dt / .6); const q = ease(p.u), fy = p.fy = (p.fy || 40) + ((down || got[i] ? (i < 4 ? 92 : 120) : 40) - (p.fy || 40)) * Math.min(1, dt * 4), px = p.x + (slot[i] - p.x) * q, py = p.y + (fy - p.y) * q, r = R[i];
          if(e === 'saturn'){ const w = r * 4.7, h = w * I[e].height / I[e].width; x.globalCompositeOperation = 'lighter'; x.drawImage(I[e], px - w / 2, py - h / 2, w, h); x.globalCompositeOperation = 'source-over'; } else globe(x, I[e], px, py, r);
          if(p.u === 1) txt(x, NAME[i], px, py + 28, 11, '#fff'); else if(!p.u && stage === 'order') { x.strokeStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.arc(px, py, 25, 0, 7); x.stroke(); }
          if(i >= n) dot(x, slot[i], 40, 2, 'rgba(255,255,255,.4)');
        });
        if(down){ pill(x, '類地行星', 102, 162); pill(x, '類木行星', 255, 180); }
      });
    } },

    /* 7-1 光年、銀河系、小天體 */
    'g9_k71-2': { q: '陽光到地球，要多久？', wide: true, start(k){
      const I = k.images('g9-7', ['sun', 'earth', 'galaxy', 'comet', 'asteroid', 'meteor']); let stage = 'light', u = -1, t = 0, home = 0; const ok = {};
      const HOME = [294, 397], CORE = [493, 289]; // 銀河系圖上的位置（1000 寬）
      let ask = '彗星', T = ['comet', 'asteroid', 'meteor'];
      k.say('讓一道光從太陽出發'); k.buttons([['光，出發！', () => { u = 0; k.buttons([]); k.say('光是世界上跑最快的'); }]]);
      function arrive(){ k.say('大約 8 分鐘才到地球', 'ok'); k.later(2200, () => k.pick('到最近的另一顆恆星呢？', '約 4 年', [['約 4 小時', '遠得多了'], ['約 4 年']], () => { k.say('所以說它離我們 4 光年', 'ok'); k.buttons([]);
        k.later(2400, () => k.pick('光年是什麼的單位？', '距離', [['時間', '是光走一年的距離'], ['距離']], () => { k.buttons([]); stage = 'galaxy'; t = 0; k.say('這是銀河系，太陽在哪裡？'); })); })); }
      k.tap((px, py) => {
        if(stage === 'galaxy' && !home){ const a = Math.hypot(px - HOME[0] * PX, py - HOME[1] * PX), b = Math.hypot(px - CORE[0] * PX, py - CORE[1] * PX); if(Math.min(a, b) > 34) return;
          if(b < a){ k.say('正中心不是我們的家', 'no'); return; } home = 1; k.say('太陽系在旋臂上', 'ok'); k.later(2300, () => { stage = 'small'; k.say('哪一個是彗星？'); }); }
        else if(stage === 'small'){ const i = clamp(Math.floor(px / (W / 3)), 0, 2); if(ok[i]) return; const want = ask === '彗星' ? 0 : 2;
          if(i !== want){ k.say(['這是彗星，冰做的', '這是小行星，沒有尾巴', '這是流星，在大氣層裡'][i], 'no'); return; } ok[i] = 1;
          if(ask === '彗星'){ ask = '流星'; k.say('冰做的，長尾巴背著太陽', 'ok'); k.later(2300, () => k.say('哪一個是流星？')); } else { ok[1] = 1; k.say('掉進大氣層，燒得發亮', 'ok'); k.later(2300, () => k.pick('流星沒燒完，掉到地面叫？', '隕石', [['隕石'], ['彗星', '彗星還在太空中']], () => k.win('對！光年量的是距離'))); } }
      }, () => stage === 'small' ? [0, 1, 2].filter(i => !ok[i]).map(i => [(i + .5) * W / 3, 98]) : null);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt;
        if(stage === 'light'){ space(x, 0, 0, W, H); sunGlow(x, 44, 98, 34); globe(x, I.sun, 44, 98, 34); globe(x, I.earth, 306, 98, 11); night(x, 306, 98, 11);
          x.setLineDash([3, 5]); x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 1; x.beginPath(); x.moveTo(82, 98); x.lineTo(292, 98); x.stroke(); x.setLineDash([]);
          if(u >= 0){ const was = u; u = Math.min(1, u + dt / 4.5); const px = 80 + 214 * u; for(let i = 0; i < 12; i++) dot(x, px - i * 4 * Math.min(1, u * 8), 98, 4 - i * .3, 'rgba(255,240,170,' + (1 - i / 12) + ')'); pill(x, (8.3 * u).toFixed(1) + ' 分鐘', W / 2, 40, INK, 14); if(u === 1 && was < 1) arrive(); }
          txt(x, '太陽', 44, 150, 12, '#fff'); txt(x, '地球', 306, 124, 12, '#fff'); }
        else if(stage === 'galaxy'){ x.drawImage(I.galaxy, 0, 0, W, H); if(!home) [HOME, CORE].forEach((p, i) => ring(x, p[0] * PX, p[1] * PX, t + i)); else { dot(x, HOME[0] * PX, HOME[1] * PX, 4, '#ffe15a', '#fff'); label(x, '太陽系', 52, 176, HOME[0] * PX, HOME[1] * PX); } }
        else { space(x, 0, 0, W, H); T.forEach((n, i) => { const im = I[n], cw = W / 3, s = Math.max(cw / im.width, H / im.height), fit = i < 2; x.save(); x.beginPath(); x.rect(i * cw + 1, 0, cw - 2, H); x.clip();
            if(fit){ const w = cw * .92, h = w * im.height / im.width; x.globalCompositeOperation = 'lighter'; x.drawImage(im, i * cw + (cw - w) / 2, (H - h) / 2, w, h); } else x.drawImage(im, i * cw + (cw - im.width * s) / 2, 0, im.width * s, im.height * s); x.restore();
            if(ok[i]) pill(x, ['彗星', '小行星', '流星'][i], (i + .5) * cw, 176); if(i){ x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(i * cw - .5, 0, 1, H); } }); }
      });
    } },

    /* 7-2 四季：左邊是太空看地球，右邊是嘉義看太陽 */
    'g9_k72-1': { q: '為什麼夏天的影子比較短？', wide: true, start(k){
      const I = k.images('g9-7', ['earth', 'meadow', 'pole']), PHI = 23.5 * RAD, G = { x: 243, y: 136, r: 74 }; // 草地圓盤的中心和半徑
      const AZ = 20 * RAD, EL = 23 * RAD; let v = 0, stage = 0, hold = 0;
      // 從西南西邊的斜上方看：右邊是南、左邊是北、遠的是東
      const pr = (e, n, z) => { const rx = -n * Math.cos(AZ) + e * Math.sin(AZ), dp = e * Math.cos(AZ) + n * Math.sin(AZ); return [G.x + rx * G.r, G.y - (dp * Math.sin(EL) + z * Math.cos(EL)) * G.r]; };
      const sky = (d, h) => [-Math.cos(d) * Math.sin(h), Math.sin(d) * Math.cos(PHI) - Math.cos(d) * Math.cos(h) * Math.sin(PHI), Math.sin(d) * Math.sin(PHI) + Math.cos(d) * Math.cos(h) * Math.cos(PHI)];
      const slide = at => k.slider(['春分', '隔年春分'], at, s => { v = s / 100; });
      k.say('往右拉，找到夏至'); slide(0);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; const d = 23.5 * RAD * Math.sin(v * 2 * Math.PI), deg = d / RAD; ground(x, '#cfe6f3', '#f4efe2'); space(x, 0, 0, 142, H);
        // 太空：太陽光從左邊來，地軸傾斜
        const ex = 88, ey = 98, r = 42; for(let i = -2; i < 3; i++) arrow(x, 4, ey + i * 19, 34 + Math.abs(i) * 4, ey + i * 19, i ? 2.4 : 4, i ? 'rgba(255,205,90,.7)' : '#ffcd5a');
        globe(x, I.earth, ex, ey, r, -d); night(x, ex, ey, r); x.save(); x.translate(ex, ey); x.rotate(-d); x.strokeStyle = '#fff'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, -r - 13); x.lineTo(0, -r); x.moveTo(0, r); x.lineTo(0, r + 13); x.stroke();
        [[0, '#fff'], [23.5, '#ff9c6b'], [-23.5, '#ff9c6b']].forEach(([l, c]) => { const y = -Math.sin(l * RAD) * r, w = Math.cos(l * RAD) * r; x.strokeStyle = c; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-w, y); x.lineTo(w, y); x.stroke(); }); x.restore();
        pill(x, Math.abs(deg) < 3 ? '直射赤道' : deg > 21.5 ? '直射北回歸線' : deg < -21.5 ? '直射南回歸線' : deg > 0 ? '直射北半球' : '直射南半球', 71, 178, INK, 12);
        // 地面：太陽一天的路徑和正午的竿影
        const w = G.r * 2.04, h = w * I.meadow.height / I.meadow.width; x.drawImage(I.meadow, G.x - w / 2, G.y - h * MEADOW, w, h);
        const h0 = Math.acos(clamp(-Math.tan(PHI) * Math.tan(d), -1, 1)); x.setLineDash([4, 4]); x.strokeStyle = '#e08a1e'; x.lineWidth = 2; x.beginPath(); for(let i = 0; i <= 40; i++){ const p = pr(...sky(d, -h0 + h0 * 2 * i / 40)); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.stroke(); x.setLineDash([]);
        const s = sky(d, 0), pole = .34, tip = pr(-s[0] / s[2] * pole, -s[1] / s[2] * pole, 0), base = pr(0, 0, 0), top = pr(0, 0, pole), sun = pr(...s);
        x.lineCap = 'round'; x.strokeStyle = 'rgba(25,35,20,.65)'; x.lineWidth = 5; x.beginPath(); x.moveTo(base[0], base[1]); x.lineTo(tip[0], tip[1]); x.stroke(); x.lineCap = 'butt'; x.drawImage(I.pole, base[0] - 2.2, top[1], 4.4, base[1] - top[1]);
        sunGlow(x, sun[0], sun[1], 10); dot(x, sun[0], sun[1], 8, '#ffd84d', '#f0a020');
        [['北', 0, 1.12], ['南', 0, -1.12], ['東', 1.25, 0], ['西', -1.25, 0]].forEach(([n, e, m]) => { const p = pr(e, m, 0); dot(x, p[0], p[1], 8, 'rgba(255,255,255,.9)'); txt(x, n, p[0], p[1] + .5, 12); });
        pill(x, '嘉義正午', 310, 14, INK, 11);
        const near = (a, b) => Math.abs(v - a) < b; hold = (stage === 0 && near(.25, .045)) || (stage === 1 && near(.75, .045)) ? hold + dt : 0;
        if(hold > .7){ hold = 0; const st = stage; stage = 9; v = st ? .75 : .25; k.buttons([]); k.say(st ? '冬至：太陽低，影子最長' : '夏至：太陽在頭頂', 'ok');
          k.later(2000, () => st ? k.pick('這時臺灣的白天怎麼樣？', '最短', [['最長', '太陽走的路很短'], ['最短']], () => { k.say('冬至晝短夜長', 'ok'); k.buttons([]); k.later(1900, () => k.pick('四季變化，是因為什麼？', '地軸傾斜', [['離太陽遠近', '不是，冬天還比較近'], ['地軸傾斜']], () => k.win('對！直射的地方一直在變'))); })
            : k.pick('夏至正午，竿子的影子呢？', '幾乎沒有', [['最長', '看竿子的底部'], ['幾乎沒有']], () => { stage = 1; k.say('再往右拉，找到冬至', 'ok'); slide(25); })); }
      });
    } },

    /* 7-3 月相、日食、潮汐：拖著月球繞地球 */
    'g9_k73-1': { q: '月亮為什麼會變形？', wide: true, start(k){
      const I = k.images('g9-7', ['earth-top', 'moon', 'tide-high', 'tide-low']), E = { x: 92, y: 98, o: 66 };
      let a = .7, stage = 0, t = 0, tide = false, spin = 0; const deg = () => a / RAD, near = d => { const q = Math.abs(((deg() - d) % 360 + 540) % 360 - 180); return q < 13; };
      const NAMES = [[0, '新月 初一'], [90, '上弦月 初七、八'], [180, '滿月 十五'], [270, '下弦月 廿二、三']];
      const ASK = ['拖動月球，做出滿月', '再做出上弦月']; k.say(ASK[0]);
      const drag = fn => k.pointer((px, py, d) => { if(!I.ok) return; if(d){ if(px < 190) a = (Math.atan2(py - E.y, -(px - E.x)) + 2 * Math.PI) % (2 * Math.PI); } else fn(); }, () => [0, .2, .4, .6, .8, 1].map(u => [E.x - Math.cos(a + u) * E.o, E.y + Math.sin(a + u) * E.o]));
      const snap = d => { a = d * RAD; k.pointer(null); };
      const first = () => drag(() => { if(near(180)){ snap(180); k.say('滿月，整面都被照亮', 'ok'); stage = 1; k.later(1900, () => { k.say(ASK[1]); second(); }); } });
      const second = () => drag(() => { if(near(270)) k.say('左邊亮是下弦月，換邊', 'no'); else if(near(90)){ snap(90); k.say('右半邊亮，是上弦月', 'ok'); k.later(2100, () => k.pick('日食可能在哪一天？', '初一', [['十五', '月球要在中間才擋得到'], ['初一']], () => { snap(0); k.say('月球擋住太陽，才有日食', 'ok'); k.buttons([]); k.later(2500, () => { tide = true; a = 90 * RAD; k.say('上弦月，海水升降很小'); k.later(2600, () => { k.say('拖到潮差最大的日子'); third(); }); }); })); } });
      const third = () => drag(() => { if(near(0) || near(180)){ snap(near(0) ? 0 : 180); k.say('日、地、月一直線，大潮', 'ok'); k.later(3000, () => k.pick('去潮間帶看招潮蟹，選？', '乾潮', [['滿潮', '石頭都被水蓋住了'], ['乾潮']], () => k.win('看日地月的相對位置'))); } });
      first();
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; spin += dt * 1.6; space(x, 0, 0, W, H);
        for(let i = -3; i < 4; i++) arrow(x, 0, E.y + i * 26, 14, E.y + i * 26, 2.4, 'rgba(255,205,90,.75)'); txt(x, '陽光', 18, 12, 11, '#ffcd5a');
        x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 1; x.beginPath(); x.arc(E.x, E.y, E.o, 0, 7); x.stroke();
        globe(x, I['earth-top'], E.x, E.y, 24, -spin * .15); night(x, E.x, E.y, 24);
        const mx = E.x - Math.cos(a) * E.o, my = E.y + Math.sin(a) * E.o; globe(x, I.moon, mx, my, 11); night(x, mx, my, 11); if(!k.won) ring(x, mx, my, t, 15);
        const n = NAMES.find(q => near(q[0]));
        if(!tide){ phase(x, I.moon, 262, 86, 56, a); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1; x.beginPath(); x.arc(262, 86, 56.5, 0, 7); x.stroke(); }
        else { // 直線時潮差大，直角時潮差小
          const range = .22 + .78 * Math.abs(Math.cos(a)), hi = .5 + .5 * range * Math.sin(spin); x.save(); rr(x, 178, 30, 156, 90, 8); x.clip(); x.drawImage(I['tide-low'], 178, 30, 156, 90); x.globalAlpha = hi; x.drawImage(I['tide-high'], 178, 30, 156, 90); x.restore();
          txt(x, '潮差', 196, 138, 12, '#fff'); x.fillStyle = 'rgba(255,255,255,.2)'; rr(x, 216, 133, 112, 10, 5); x.fill(); x.fillStyle = '#5ab4ee'; rr(x, 216, 133, 112 * range, 10, 5); x.fill(); }
        txt(x, tide ? '同一個海邊' : '從地球看月亮', 262, tide ? 18 : 16, 12, '#fff'); pill(x, n ? n[1] : a < Math.PI ? '月亮慢慢變圓' : '月亮慢慢變缺', 258, 172, INK, 13);
      });
    } },
  };
});
