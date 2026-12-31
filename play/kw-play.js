/* 課本關鍵字小互動：先動手看現象，再翻開關鍵字。
   學習公路的學習面板載入這個檔，GAMES 裡有的關鍵字會變成可以玩的卡片，
   沒有的照舊顯示文字。要加新的關鍵字，在 GAMES 加一筆 'g7_kXX-N'：
     q     卡片上的問題（15 字以內）
     start(k)  畫面和按鈕，完成時呼叫 k.win(訊息) 或 k.guess(題目)
   直接顯示的字都控制在 15 字以內。 */
(function(){
  'use strict';
  const W = 340, H = 196;
  const INK = '#3b2a1e', PAPER = '#fbf3e2', WATER = '#3d9be0', FONT = '"Huninn","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const css = `
.kwp-host{margin-bottom:10px}
.kwp-stage{display:block;width:100%;aspect-ratio:${W}/${H};border-radius:10px;background:${PAPER};box-shadow:0 2px 0 rgba(0,0,0,.35)}
.kwp-say{min-height:44px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:16px;font-weight:700;color:#fff;padding:6px 4px;line-height:1.45}
.kwp-say.ok{color:#8fe3b4}.kwp-say.no{color:#ffb199}
.kwp-ctl{display:flex;gap:8px;flex-wrap:wrap}
.kwp-ctl button,.kwp-next,.kwp-peek{appearance:none;cursor:pointer;min-height:48px;font-family:inherit;font-size:15px;font-weight:700;border-radius:10px}
.kwp-ctl button{flex:1 1 90px;padding:8px 6px;background:var(--gold);color:var(--gold-ink);border:0;box-shadow:0 3px 0 #b8952a}
.kwp-ctl button:active{transform:translateY(2px);box-shadow:0 1px 0 #b8952a}
.kwp-ctl button.on{background:#fff;box-shadow:0 3px 0 #9b9b9b}
.kwp-ctl button.off{background:#3a3a3a;color:#aaa;box-shadow:none}
.kwp-ctl button:disabled{opacity:.45;cursor:default}
.kwp-ctl button:focus-visible,.kwp-next:focus-visible,.kwp-peek:focus-visible{outline:3px solid #fff;outline-offset:2px}
.kwp-peek{min-height:44px;width:100%;margin-top:8px;background:transparent;border:0;color:var(--muted);font-size:13px;font-weight:400;text-decoration:underline;text-underline-offset:3px}
.kwp-next{width:100%;margin-top:12px;background:transparent;border:1px solid var(--line-hover);color:#fff}
.kwp .kw-note[hidden],.kwp [hidden]{display:none!important}
.kwp.locked .kw-left .hl,.kwp.locked .kw-page{display:none}
.kwp.locked .kw-term::before{content:'▶ ';color:var(--gold)}
.kwp.lit{border-color:var(--accent)}
@media (prefers-reduced-motion:no-preference){.kwp.lit .kw-term{animation:kwpPop .5s ease-out}}
@keyframes kwpPop{0%{transform:scale(.7);opacity:0}60%{transform:scale(1.12)}100%{transform:none;opacity:1}}
`;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));

  /* ---------- 畫圖小工具 ---------- */
  function dot(x, px, py, r, fill, stroke){
    x.beginPath(); x.arc(px, py, r, 0, 7); x.fillStyle = fill; x.fill();
    if(stroke){ x.strokeStyle = stroke; x.lineWidth = 1.5; x.stroke(); }
  }
  function rr(x, a, b, w, h, r){
    x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }
  function txt(x, s, px, py, size, color, align){
    x.font = '700 ' + (size || 13) + 'px ' + FONT; x.fillStyle = color || INK;
    x.textAlign = align || 'center'; x.textBaseline = 'middle'; x.fillText(s, px, py);
  }
  function arrow(x, x1, y1, x2, y2, w, color){
    const a = Math.atan2(y2 - y1, x2 - x1), hx = x2 - Math.cos(a) * w * 1.6, hy = y2 - Math.sin(a) * w * 1.6;
    x.strokeStyle = x.fillStyle = color; x.lineWidth = w; x.lineCap = 'butt';
    x.beginPath(); x.moveTo(x1, y1); x.lineTo(hx, hy); x.stroke();
    x.beginPath(); x.moveTo(x2, y2);
    x.lineTo(hx + Math.sin(a) * w * 1.3, hy - Math.cos(a) * w * 1.3);
    x.lineTo(hx - Math.sin(a) * w * 1.3, hy + Math.cos(a) * w * 1.3); x.fill();
  }
  // 粒子：直走一小段就換方向，看起來就是自己亂跑、慢慢散開
  function mote(px, py, v){ const a = rnd(0, 6.28); return { x: px, y: py, v, dx: Math.cos(a), dy: Math.sin(a) }; }
  function drift(p, dt){
    if(Math.random() < dt * 3.2){ const a = rnd(0, 6.28); p.dx = Math.cos(a); p.dy = Math.sin(a); }
    p.x += p.dx * p.v * dt; p.y += p.dy * p.v * dt;
  }
  function box(p, a, b, c, d){
    if(p.x < a){ p.x = a; p.dx = Math.abs(p.dx); } if(p.x > c){ p.x = c; p.dx = -Math.abs(p.dx); }
    if(p.y < b){ p.y = b; p.dy = Math.abs(p.dy); } if(p.y > d){ p.y = d; p.dy = -Math.abs(p.dy); }
  }
  function face(x, px, py, mood){
    dot(x, px, py, 15, '#ffe0bd', INK);
    x.fillStyle = INK; x.beginPath(); x.arc(px, py - 3, 15.5, Math.PI, 0); x.fill();
    x.fillStyle = '#ffe0bd'; x.fillRect(px - 11, py - 5, 22, 5);
    dot(x, px - 5, py + 1, 1.8, INK); dot(x, px + 5, py + 1, 1.8, INK);
    x.strokeStyle = INK; x.lineWidth = 1.8; x.beginPath();
    if(mood) x.arc(px, py + 5, 5, 0.1, 3.04); else { x.moveTo(px - 3, py + 8); x.lineTo(px + 3, py + 8); }
    x.stroke();
  }

  const GAMES = {
    /* 擴散作用：打開香水 */
    'g7_k23-1': { q: '打開香水，香味跑去哪？', start(k){
      const ps = Array.from({ length: 84 }, () => mote(rnd(27, 53), rnd(126, 158), 0));
      const kids = [128, 206, 284]; let open = 0, asked = false, happy = 0;
      k.say('香味都還在瓶子裡');
      k.buttons([['打開瓶蓋', () => {
        open = 0.001; ps.forEach(p => { p.v = rnd(130, 200); }); k.buttons([]); k.say('看紫色的香味分子');
      }]]);
      k.draw((x, dt) => {
        if(open) open += dt;
        x.fillStyle = '#e8d9bb'; x.fillRect(0, 172, W, 24);
        happy = 0;
        kids.forEach(kx => {
          const near = ps.filter(p => Math.abs(p.x - kx) < 34).length;
          x.fillStyle = '#8fb8d6'; rr(x, kx - 16, 142, 32, 30, 8); x.fill(); if(near > 8) happy++; face(x, kx, 130, near > 8);
          x.fillStyle = '#b98a5a'; x.fillRect(kx - 26, 158, 52, 8); x.fillRect(kx - 22, 166, 5, 18); x.fillRect(kx + 17, 166, 5, 18);
        });
        x.fillStyle = 'rgba(200,170,235,.45)'; rr(x, 20, 120, 40, 52, 8); x.fill(); x.strokeStyle = '#7d5aa8'; x.lineWidth = 2; x.stroke();
        x.fillStyle = PAPER; x.fillRect(32, 106, 16, 15); x.strokeRect(32, 106, 16, 15);
        if(open){ x.fillStyle = PAPER; x.fillRect(33, 104, 14, 5); }
        x.fillStyle = '#7d5aa8'; const lift = Math.min(open * 60, 26);
        rr(x, 28 - lift * .6, 95 - lift, 24, 13, 4); x.fill();
        ps.forEach((p, i) => {
          // 分批從瓶口跑出來
          if(open && !p.out && open > i * 0.035){ p.out = true; p.x = 40; p.y = 100; p.dy = -Math.abs(p.dy); }
          if(p.out){ drift(p, dt); box(p, 6, 6, W - 6, 168); }
          dot(x, p.x, p.y, 2.8, '#8e4fd0');
        });
        if((open > 6 && happy === 3 || open > 14) && !asked){ asked = true;
          k.guess('從多的地方往少的地方散開', '擴散作用', [['擴散作用'], ['滲透作用', '滲透是水通過細胞膜'], ['蒸散作用', '蒸散是葉子散失水氣']]);
        }
      });
    } },

    /* 物質通過細胞膜的方式：幫物質選路 */
    'g7_k23-2': { q: '誰能穿過細胞膜？', start(k){
      const L = [
        { n: '氧氣', f: 'O₂', r: 9, c: '#e8553d', ok: [0], hit: '小分子，直接穿過！', no: ['', '它很小，不用通道', '它很小，過得去'] },
        { n: '葡萄糖', f: '葡萄糖', r: 17, c: '#f0a030', ok: [1], hit: '通道蛋白質幫它過去！', no: ['它要有人幫忙才能過', '', '走對路就過得去'] },
        { n: '澱粉', f: '澱粉', r: 34, c: '#b98a5a', ok: [2], hit: '分子太大，要先分解', no: ['太大了，擠不過去', '太大了，通道也塞不下', ''] },
        { n: '水', f: 'H₂O', r: 10, c: WATER, ok: [0, 1], hit: '水走兩種方式都可以！', no: ['', '', '細胞每天都要喝水喔'] }
      ];
      let i = 0, t = 0, mode = -1, good = false, busy = false;
      const ask = () => { mode = -1; t = 0; busy = false; k.say(L[i].n + '要怎麼進細胞？（' + (i + 1) + '/4）'); };
      const go = m => {
        if(busy) return; busy = true; mode = m; t = 0; good = L[i].ok.includes(m);
        k.say(good ? L[i].hit : L[i].no[m], good ? 'ok' : 'no');
      };
      k.buttons([['直接穿過', () => go(0)], ['走通道', () => go(1)], ['過不去', () => go(2)]]); ask();
      k.draw((x, dt) => {
        x.fillStyle = '#dcefff'; x.fillRect(0, 0, 160, H); x.fillStyle = '#ffe9d6'; x.fillRect(184, 0, W - 184, H);
        txt(x, '細胞外', 34, 16, 13, '#33658c'); txt(x, '細胞內', W - 34, 16, 13, '#a35a2a');
        for(let y = 6; y < H; y += 13){ if(y > 116 && y < 172) continue;
          x.strokeStyle = '#c98b3a'; x.lineWidth = 2; x.beginPath(); x.moveTo(166, y); x.lineTo(178, y); x.stroke();
          dot(x, 163, y, 5, '#f2c14e', '#a8761c'); dot(x, 181, y, 5, '#f2c14e', '#a8761c'); }
        x.fillStyle = '#8f6bd0'; rr(x, 154, 114, 36, 13, 6); x.fill(); rr(x, 154, 161, 36, 13, 6); x.fill();
        txt(x, '通道', 210, 144, 13, '#5d3fa0');
        const o = L[i]; let px = 80, py = 98;
        if(mode >= 0){
          t += dt; const y = mode === 1 ? 144 : mode === 0 ? 62 : 98, u = clamp(t / 1.5, 0, 1);
          py = 98 + (y - 98) * clamp(u * 3, 0, 1);
          if(mode === 2 && good) px = 80 + Math.sin(clamp(t / 1.2, 0, 1) * Math.PI) * 38;
          else if(mode === 2) px = 80 + Math.sin(t * 22) * 4 * Math.max(0, 1 - t);
          else if(good) px = 80 + 185 * u; else { const reach = 152 - o.r - 80; px = 80 + reach * Math.sin(Math.min(t / 1.2, 1) * Math.PI); }
          if(t > (good ? 2.3 : 1.6)){
            if(!good){ mode = -1; busy = false; }
            else if(i < 3){ i++; ask(); return; }
            else if(!k.won){ k.win('細胞膜會挑選物質！'); }
          }
        }
        if(k.won) px = 265;
        if(o.r > 30){ // 澱粉：很多葡萄糖串成一長串
          for(let n = 0; n < 7; n++) dot(x, px - 36 + n * 12, py + Math.sin(n * 1.4) * 14, 9, '#f0a030', '#9a6212');
          txt(x, o.f, px, py + 36, 13);
        } else { dot(x, px, py, o.r, o.c, INK); txt(x, o.f, px, py + o.r + 11, 13); }
      });
    } },

    /* 滲透作用：在蘿蔔上撒鹽 */
    'g7_k23-3': { q: '蘿蔔撒鹽，為什麼變軟？', start(k){
      let salt = 0, asked = false, R = 62; const cx = 205, cy = 100;
      const ws = Array.from({ length: 74 }, () => { const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * 52, p = mote(cx + Math.cos(a) * r, cy + Math.sin(a) * r, rnd(45, 75)); p.in = true; return p; });
      for(let i = 0; i < 12; i++){ const p = mote(rnd(112, 134), rnd(20, 180), rnd(45, 75)); p.in = false; ws.push(p); }
      const gs = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.28; return { x: clamp(cx + Math.cos(a) * rnd(82, 108), 112, 330), y: clamp(cy + Math.sin(a) * rnd(80, 92), 34, 184), d: rnd(0, .8) }; });
      k.say('藍點是蘿蔔細胞裡的水');
      k.buttons([['🧂 撒鹽', () => { salt = 0.001; k.buttons([]); k.say('看藍點往哪邊跑'); }]]);
      k.draw((x, dt) => {
        if(salt) salt += dt;
        const soft = clamp((62 - R) / 20, 0, 1);
        // 左邊：整條蘿蔔慢慢彎下去
        x.fillStyle = '#efe2c6'; x.fillRect(0, 0, 100, H); txt(x, '蘿蔔', 50, 16, 13);
        x.fillStyle = '#c9a878'; x.fillRect(14, 136, 34, 44);
        x.lineCap = 'round'; x.strokeStyle = '#b9c9a8'; x.lineWidth = 21 - soft * 4; x.beginPath(); x.moveTo(22, 128); x.quadraticCurveTo(58, 126 - soft * 6, 86, 122 + soft * 46); x.stroke();
        x.strokeStyle = '#ffffff'; x.lineWidth = 17 - soft * 4; x.beginPath(); x.moveTo(22, 128); x.quadraticCurveTo(58, 126 - soft * 6, 86, 122 + soft * 46); x.stroke();
        txt(x, soft > .6 ? '變軟了' : '硬硬的', 50, 62, 14, soft > .6 ? '#c0492f' : INK);
        // 右邊：放大看一個細胞
        x.fillStyle = salt ? '#fff2d8' : '#f3f8fb'; x.fillRect(102, 0, W - 102, H); txt(x, '放大看細胞膜', 168, 16, 13);
        let inside = 0;
        ws.forEach(p => {
          drift(p, dt); box(p, 108, 26, 334, 188);
          const d = Math.hypot(p.x - cx, p.y - cy);
          if(p.in && d > R - 4){ if(Math.random() < (salt > 1 ? .6 : .06)){ p.in = false; push(p, R + 5); } else push(p, R - 5, true); }
          else if(!p.in && d < R + 4){ if(Math.random() < (salt > 1 ? .2 : .4)){ p.in = true; push(p, R - 5); } else push(p, R + 5, true); }
          if(p.in) inside++;
        });
        function push(p, r, bounce){ const a = Math.atan2(p.y - cy, p.x - cx); p.x = cx + Math.cos(a) * r; p.y = cy + Math.sin(a) * r;
          if(bounce){ const s = r < R ? -1 : 1, b = a + rnd(-1, 1); p.dx = Math.cos(b) * s; p.dy = Math.sin(b) * s; } }
        const target = salt ? 38 + 24 * clamp(inside / 72, 0, 1) : 62; R += (target - R) * Math.min(1, dt * 2.5);
        dot(x, cx, cy, R, 'rgba(180,220,160,.45)'); x.setLineDash([7, 4]); x.strokeStyle = '#4f8a3c'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); x.setLineDash([]);
        ws.forEach(p => dot(x, p.x, p.y, 3, WATER));
        if(salt) gs.forEach(g => { const u = clamp((salt - g.d) / .6, 0, 1); if(u <= 0) return; x.fillStyle = '#fff'; x.strokeStyle = '#8a7a5c'; x.lineWidth = 1.2; const y = g.y * u; x.fillRect(g.x - 3.5, y - 3.5, 7, 7); x.strokeRect(g.x - 3.5, y - 3.5, 7, 7); });
        if(salt > 8 && !asked){ asked = true;
          k.guess('水通過細胞膜，叫做什麼？', '滲透作用', [['消化作用', '消化是把食物分解變小'], ['滲透作用'], ['蒸散作用', '蒸散是葉子散失水氣']]);
        }
      });
    } },

    /* 不同濃度溶液對細胞的影響：換三種水，完成任務 */
    'g7_k23-4': { q: '細胞泡在不同的水會怎樣？', start(k){
      const T = ['讓紅血球脹破', '讓細胞膜離開細胞壁', '讓兩個細胞都不變形'], SOL = ['純水', '生理食鹽水', '濃食鹽水'];
      const AN = [1.42, 1, .68], PL = [1.05, 1, .7], WANT = [0, 2, 1];
      const HINT = [['', '進出一樣多，不會破', '水跑出去，縮小了'], ['有細胞壁，不會破', '進出一樣多，沒變形', ''], ['水跑進去，脹大了', '', '水跑出去，縮小了']];
      let sol = -1, t = 0, a = 1, p = 1, burst = 0, step = 0, judged = true;
      const task = () => k.say('任務 ' + (step + 1) + '/3：' + T[step]);
      const pick = i => { if(k.won || !judged) return; sol = i; t = 0; judged = false; if(burst || a > 1.2) a = 1; burst = 0; k.mark(i); };
      k.buttons(SOL.map((s, i) => [s, () => pick(i)])); task();
      k.draw((x, dt) => {
        t += dt; const bg = ['#e6f5ff', '#f1f1e4', '#ffe9c4'][sol] || '#f6f1e2';
        x.fillStyle = bg; x.fillRect(0, 0, W, H);
        if(sol > 0) for(let i = 0; i < (sol === 1 ? 10 : 42); i++){ x.fillStyle = '#fff'; x.strokeStyle = '#a8946c'; x.lineWidth = 1; const sx = (i * 73.7) % W, sy = 24 + (i * 41.3) % 166; x.fillRect(sx, sy, 5, 5); x.strokeRect(sx, sy, 5, 5); }
        if(sol >= 0){ a += (AN[sol] - a) * Math.min(1, dt * 1.6); p += (PL[sol] - p) * Math.min(1, dt * 1.6); }
        if(a > 1.36 && !burst) burst = .001; if(burst) burst += dt;
        // 紅血球
        const ax = 88, ay = 104, r = 42 * a;
        if(!burst){ dot(x, ax, ay, r, '#e2574c', '#8f2a22'); dot(x, ax, ay, r * .5, a < .85 ? '#a8322a' : '#ee7f74');
          if(a < .85){ x.strokeStyle = '#8f2a22'; x.lineWidth = 2; for(let i = 0; i < 9; i++){ const g = i / 9 * 6.28; x.beginPath(); x.moveTo(ax + Math.cos(g) * r * .7, ay + Math.sin(g) * r * .7); x.lineTo(ax + Math.cos(g) * r * 1.12, ay + Math.sin(g) * r * 1.12); x.stroke(); } } }
        else { const u = Math.min(burst * 1.5, 1); x.strokeStyle = '#8f2a22'; x.lineWidth = 4; for(let i = 0; i < 6; i++){ const g = i / 6 * 6.28 + .2; x.beginPath(); x.arc(ax + Math.cos(g) * u * 12, ay + Math.sin(g) * u * 12, 56, g, g + .75); x.stroke(); }
          for(let i = 0; i < 26; i++){ const g = i * 2.4; dot(x, ax + Math.cos(g) * u * (18 + i * 1.7), ay + Math.sin(g) * u * (18 + i * 1.7), 3, '#e2574c'); } }
        // 植物細胞：外面的細胞壁大小幾乎不變，裡面的膜會縮
        const ex = 252, ey = 104, sw = p > 1 ? (p - 1) * 50 : 0;
        x.fillStyle = '#fffdf2'; rr(x, ex - 54 - sw, ey - 42 - sw, 108 + sw * 2, 84 + sw * 2, 10); x.fill(); x.strokeStyle = '#6f8f3a'; x.lineWidth = 7; x.stroke();
        const m = Math.min(p, 1), mw = 100 * m + sw * 2, mh = 76 * m + sw * 2;
        x.fillStyle = '#bfe29a'; rr(x, ex - mw / 2, ey - mh / 2, mw, mh, 8 + (1 - m) * 60); x.fill(); x.strokeStyle = '#c98b3a'; x.lineWidth = 2.5; x.stroke();
        dot(x, ex - 14 * m, ey - (1 - m) * 30, 9, '#7a5aa8');
        if(p < .8){ txt(x, '細胞膜', ex, ey + 14, 12, '#7a4d10'); }
        txt(x, '紅血球', ax, 14, 13); txt(x, '植物細胞', ex, 14, 13);
        // 水進出的箭頭：粗細代表多少，等濃度時也還是有進有出
        if(sol >= 0 && !burst){ const wi = [9, 6, 3][sol], wo = [3, 6, 9][sol], wob = Math.sin(t * 5) * 3;
          [ax, ex].forEach(c => { arrow(x, c - 14, 190 + wob * .3, c - 14, 138 + wob, wi, WATER); arrow(x, c + 14, 138 - wob, c + 14, 190 - wob * .3, wo, '#1f5f96'); }); }
        if(!judged && t > (sol === 0 ? 2.4 : 2.2)){ judged = true;
          if(sol === WANT[step]){ step++;
            if(step === 3) k.win('水有進有出，一樣多！'); else { k.say('成功！', 'ok'); k.later(1100, task); } }
          else { k.say(HINT[step][sol], 'no'); k.later(1700, task); } }
      });
    } },

    /* 生理食鹽水：沖眼睛 */
    'g7_k23-5': { q: '眼睛進沙，用哪種水沖？', start(k){
      const N = ['清水', '生理食鹽水', '濃食鹽水'], C = ['#bfe3fb', '#d6ecd2', '#ffe2a8']; let s = -1, t = 0;
      const M = ['細胞吸水脹大，會刺痛', '', '細胞失水縮小，會刺痛'];
      k.say('選一瓶，幫阿豪沖眼睛');
      k.buttons(N.map((n, i) => [n, () => { if(k.won || (s >= 0 && t < 1.6)) return; s = i; t = 0; k.mark(i); k.say('沖水中…'); }]));
      let told = -1;
      k.draw((x, dt) => {
        t += dt; const pain = s === 0 || s === 2, u = s < 0 ? 0 : clamp((t - .5) / .9, 0, 1), hurt = pain ? u : 0;
        x.fillStyle = '#ffe0bd'; x.fillRect(0, 0, 220, H);
        if(pain && u > 0){ x.fillStyle = 'rgba(225,85,70,' + u * .28 + ')'; x.fillRect(0, 0, 220, H); }
        const open = s === 1 ? 34 : 30 - hurt * 20, ey = 104;
        x.save(); x.beginPath(); x.moveTo(30, ey); x.quadraticCurveTo(110, ey - open * 2, 190, ey); x.quadraticCurveTo(110, ey + open * 2, 30, ey); x.closePath();
        x.fillStyle = '#fff'; x.fill(); x.save(); x.clip(); dot(x, 110, ey, 27, '#6b4326'); dot(x, 110, ey, 12, '#1d120a'); dot(x, 101, ey - 9, 5, '#fff');
        x.strokeStyle = 'rgba(214,60,50,' + (s === 1 ? .15 : .35 + hurt * .5) + ')'; x.lineWidth = 1.6;
        [[38, -6], [44, 8], [176, -8], [180, 6]].forEach(([a, b]) => { x.beginPath(); x.moveTo(a, ey + b * .4); x.lineTo(a + (a < 110 ? 26 : -26), ey + b); x.stroke(); });
        if(!(s === 1 && u > .4)) [[74, 10], [82, -8], [146, 9]].forEach(([a, b]) => dot(x, a, ey + b, 2.6, '#a07a40'));
        x.restore(); x.strokeStyle = INK; x.lineWidth = 3; x.stroke(); x.restore();
        x.strokeStyle = INK; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(44, 46 + hurt * 4); x.quadraticCurveTo(110, 22 + hurt * 22, 180, 46 + hurt * 12); x.stroke();
        if(s >= 0 && t < 1.4){ x.fillStyle = C[s]; for(let i = 0; i < 16; i++){ const f = (t * 1.6 + i / 16) % 1; dot(x, 70 + i * 5.4 + Math.sin(i * 9) * 4, 8 + f * 140, 4.5, C[s], WATER); } }
        // 右邊：眼睛表面的一個細胞
        x.fillStyle = s < 0 ? '#f3efe2' : C[s]; x.fillRect(222, 0, W - 222, H); txt(x, '放大看細胞', 281, 16, 13);
        const sz = s === 0 ? 34 + 15 * u : s === 2 ? 34 - 12 * u : 34;
        dot(x, 281, 100, sz, '#f7b7a3', '#a8503c'); dot(x, 281, 100, 10, '#a8503c');
        txt(x, s < 0 || u < .5 ? '' : ['脹大', '剛剛好', '縮小'][s], 281, 168, 15);
        if(s >= 0 && t > 1.6 && told !== s){ told = s; if(s === 1) k.win('不痛！和體液濃度相近'); else k.say(M[s], 'no'); }
        if(t < 1) told = -1;
      });
    } },

    /* 分子與原子：拼分子 */
    'g7_k23-6': { q: '水分子是什麼拼成的？', start(k){
      const A = { H: ['#ffffff', 15, '氫'], O: ['#e8553d', 21, '氧'], C: ['#4a4a4a', 20, '碳'] };
      const LV = [{ n: '水 H₂O', w: 'HHO', at: { O: [[170, 92]], H: [[142, 122], [198, 122]] }, ok: '2 個氫＋1 個氧！' },
        { n: '二氧化碳 CO₂', w: 'COO', at: { C: [[170, 104]], O: [[130, 104], [210, 104]] }, ok: '1 個碳＋2 個氧！' }];
      let lv = 0, on = [], made = 0;
      const ask = () => { on = []; made = 0; k.say('拼出' + LV[lv].n); };
      const add = e => { if(made || k.won) return; if(on.length >= 3) return;
        on.push({ e, x: 40 + 'HOC'.indexOf(e) * 130, y: 210 });
        if(on.length < 3) return;
        if(on.map(o => o.e).sort().join('') === LV[lv].w){ made = .001; k.say(LV[lv].ok, 'ok'); }
        else { k.say('不對喔，看右下角的小數字', 'no'); k.later(1300, () => { if(!made){ on = []; } }); } };
      k.buttons([['＋氫 H', () => add('H')], ['＋氧 O', () => add('O')], ['＋碳 C', () => add('C')], ['清空', () => { if(!made) ask(); }]]); ask();
      k.draw((x, dt) => {
        txt(x, LV[lv].n, W / 2, 22, 18);
        const used = {};
        if(!made) for(let i = 0; i < 3; i++){ x.setLineDash([5, 5]); x.strokeStyle = '#b9a27c'; x.lineWidth = 2; x.beginPath(); x.arc(110 + i * 60, 104, 24, 0, 7); x.stroke(); x.setLineDash([]); }
        on.forEach((o, i) => { let to = [110 + i * 60, 104]; if(made){ used[o.e] = used[o.e] || 0; to = LV[lv].at[o.e][used[o.e]++]; }
          const s = Math.min(1, dt * 9); o.x += (to[0] - o.x) * s; o.y += (to[1] - o.y) * s; });
        on.slice().sort((a, b) => A[a.e][1] - A[b.e][1]).forEach(o => { dot(x, o.x, o.y, A[o.e][1], A[o.e][0], INK); txt(x, o.e, o.x, o.y, 17, o.e === 'H' ? INK : '#fff'); });
        txt(x, made ? '拼好了，這是 1 個分子' : '每一顆球是 1 個原子', W / 2, 172, 14, '#7a5a34');
        if(made){ made += dt; if(made > 2.2 && !k.won){ if(lv === 0){ lv = 1; ask(); } else k.win('分子由原子組成！'); } }
      });
    } }
  };

  /* ---------- 把一張關鍵字卡變成可以玩的 ---------- */
  function run(host, game, onWin){
    const cv = document.createElement('canvas'), say = document.createElement('div'), ctl = document.createElement('div');
    cv.className = 'kwp-stage'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', game.q);
    say.className = 'kwp-say'; say.setAttribute('aria-live', 'polite'); ctl.className = 'kwp-ctl';
    host.replaceChildren(cv, say, ctl);
    const x = cv.getContext('2d'); let paint = null, last = 0, stop = false; const timers = [];
    const k = {
      won: false,
      say(m, cls){ say.textContent = m; say.className = 'kwp-say' + (cls ? ' ' + cls : ''); },
      buttons(list){ ctl.replaceChildren(...list.map(([label, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => fn(b); return b; })); },
      mark(i){ [...ctl.children].forEach((b, n) => b.classList.toggle('on', n === i)); },
      later(ms, fn){ timers.push(setTimeout(() => { if(!stop && !k.won) fn(); }, ms)); },
      draw(fn){ paint = fn; },
      guess(q, ans, opts){ k.say(q); k.buttons(opts.map(([o, why]) => [o, b => { if(k.won) return; if(o === ans) k.win('答對了！'); else { b.classList.add('off'); b.disabled = true; k.say(why, 'no'); } }])); },
      win(m){ if(k.won) return; k.won = true; k.say(m, 'ok'); k.buttons([['↻ 再玩一次', () => { end(); run(host, game, onWin); }]]); onWin(); }
    };
    function end(){ stop = true; timers.forEach(clearTimeout); }
    function frame(now){
      if(stop || !cv.isConnected) return;
      requestAnimationFrame(frame);
      const b = cv.getBoundingClientRect(); // 沒打開或捲出畫面時不畫，省電
      if(!b.width || b.bottom < 0 || b.top > innerHeight || b.left >= innerWidth){ last = now; return; }
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(b.width * dpr);
      if(cv.width !== w){ cv.width = w; cv.height = Math.round(w * H / W); }
      const dt = Math.min((now - (last || now)) / 1000, .05); last = now;
      x.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0); x.clearRect(0, 0, W, H); x.lineCap = 'butt';
      if(paint) paint(x, dt);
    }
    game.start(k); requestAnimationFrame(frame);
  }

  window.KW_PLAY = {
    has: id => Object.prototype.hasOwnProperty.call(GAMES, id),
    // opt: solved 已經點亮、reveal 直接看說明（從搜尋進來）、onSolve 第一次點亮
    mount(card, kw, opt){
      const game = GAMES[kw.id], term = card.querySelector('.kw-term'), note = card.querySelector('.kw-note'), body = card.querySelector('.kw-body');
      const host = Object.assign(document.createElement('div'), { className: 'kwp-host' });
      const peek = Object.assign(document.createElement('button'), { className: 'kwp-peek', type: 'button', textContent: '先看說明' });
      const next = Object.assign(document.createElement('button'), { className: 'kwp-next', type: 'button', textContent: '下一個關鍵字 →' });
      body.prepend(host); body.append(peek, next); card.classList.add('kwp');
      let started = false;
      const show = () => { card.classList.remove('locked'); term.textContent = kw.term; note.hidden = false; peek.hidden = true; };
      const following = () => { let n = card.nextElementSibling; while(n && !n.classList.contains('kwp')) n = n.nextElementSibling; return n; };
      const solved = () => { card.classList.add('lit'); show(); next.hidden = !following(); };
      if(opt.solved) solved();
      else if(opt.reveal){ show(); next.hidden = true; }
      else { card.classList.add('locked'); term.textContent = game.q; note.hidden = true; next.hidden = true; }
      peek.onclick = show;
      next.onclick = () => { const n = following(); if(!n) return; if(!n.classList.contains('opened')) n.querySelector('.kw-btn').click(); n.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      card.kwpOpen = () => { if(started) return; started = true; run(host, game, () => { solved(); opt.onSolve(); }); };
      if(card.classList.contains('opened')) card.kwpOpen();
    }
  };
})();
