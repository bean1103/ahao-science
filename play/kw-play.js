/* 課本關鍵字小互動：先動手看現象，再翻開關鍵字。
   學習公路的學習面板載入這個檔，GAMES 裡有的關鍵字會變成可以玩的卡片，
   沒有的照舊顯示文字。要加新的關鍵字，在 GAMES 加一筆 'g7_kXX-N'：
     q     卡片上的問題（15 字以內）
     start(k)  畫面和按鈕，完成時呼叫 k.win(訊息) 或 k.guess(題目)
   等學生動手時，要操作的地方會有閃動的圈圈和示範的手：按鈕、拉桿自動有；
   k.tap(fn, 位置) 的手會輪流點那些位置，沒給就用 ring() 畫的圈；k.pointer(fn, 路線) 的手會沿路線拖。
   直接顯示的字都控制在 15 字以內。 */
(function(){
  'use strict';
  const W = 340, H = 196;
  const INK = '#3b2a1e', PAPER = '#fbf3e2', WATER = '#3d9be0', FONT = '"Huninn","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const ART = new URL('kw-art/', document.currentScript.src).href;

  const css = `
.kwp-host{margin-bottom:10px}
.kwp-stage{display:block;width:100%;aspect-ratio:${W}/${H};border-radius:10px;background:${PAPER};box-shadow:0 2px 0 rgba(0,0,0,.35)}
.kwp-stage.wide{width:calc(100% + 28px);margin:-12px -14px 4px;border-radius:0;box-shadow:none}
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
.kwp-range{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;font-size:15px;font-weight:700;color:#fff;white-space:nowrap}
.kwp-range input{flex:1;min-width:0;height:48px;margin:0;accent-color:var(--gold);cursor:pointer}
.kwp-ctl{position:relative}.kwp-range{position:relative}
.kwp-tip{position:absolute;left:0;top:50%;width:0;height:0;pointer-events:none;z-index:2}
.kwp-tip i{position:absolute;left:-16px;top:-16px;width:32px;height:32px;box-sizing:border-box;border-radius:50%;border:3px solid #ff7a3c;box-shadow:0 0 0 1.5px #fff}
.kwp-tip svg{position:absolute;left:-14px;top:-2px;width:38px;height:44px;overflow:visible;filter:drop-shadow(0 2px 2px rgba(0,0,0,.4))}
.kwp-ctl.hint button:not(:disabled){outline:3px solid #ff7a3c;outline-offset:1px}
.kwp-ctl .kwp-tip{opacity:0;transition:opacity .25s}.kwp-ctl.hint .kwp-tip{opacity:1}
@media (prefers-reduced-motion:no-preference){
.kwp-tip i{animation:kwpRing 1.3s ease-out infinite}
.kwp-ctl.hint button:not(:disabled){animation:kwpGlow 1.3s ease-in-out infinite}
.kwp-tip.press svg{animation:kwpPress 1.3s ease-in-out infinite}
.kwp-tip.slide{animation:kwpSlide 2.4s ease-in-out infinite}}
@keyframes kwpRing{0%{transform:scale(.6);opacity:1}100%{transform:scale(1.7);opacity:0}}
@keyframes kwpGlow{0%,100%{outline-color:rgba(255,122,60,0)}45%{outline-color:#ff7a3c}}
@keyframes kwpPress{0%,20%,75%,100%{transform:translate(5px,9px)}42%,55%{transform:scale(.93)}}
@keyframes kwpSlide{0%,12%{transform:none}65%,80%{transform:translateX(var(--go))}100%{transform:none}}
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

  // 有白底的標籤，加一條指示線
  function label(x, s, lx, ly, tx, ty){
    x.strokeStyle = 'rgba(59,42,30,.75)'; x.lineWidth = 1; x.beginPath(); x.moveTo(lx, ly); x.lineTo(tx, ty); x.stroke(); dot(x, tx, ty, 1.8, INK);
    x.font = '700 13px ' + FONT; const w = x.measureText(s).width + 14;
    x.fillStyle = 'rgba(255,255,255,.94)'; rr(x, lx - w / 2, ly - 10, w, 20, 10); x.fill(); txt(x, s, lx, ly, 13);
  }
  // ring 畫過的位置記在 RINGS，示範的手就知道要點哪裡
  let RINGS = [];
  function ring(x, px, py, t, r){ const m = x.getTransform(), c = x.canvas.width / W; RINGS.push([(m.a * px + m.e) / c, (m.d * py + m.f) / c]); x.beginPath(); x.arc(px, py, (r || 13) + Math.sin(t * 5) * 1.6, 0, 7); x.lineWidth = 3; x.strokeStyle = '#e06d47'; x.stroke(); x.lineWidth = 1; x.strokeStyle = '#fff'; x.stroke(); }
  // 沿著折線走到 u（0～1）的位置；spark 是發光的訊息
  function along(ps, u){ const l = ps.slice(1).map((p, i) => Math.hypot(p[0] - ps[i][0], p[1] - ps[i][1])); let d = clamp(u, 0, 1) * l.reduce((a, b) => a + b, 0), i = 0; while(i < l.length - 1 && d > l[i]) d -= l[i++]; const q = Math.min(1, d / l[i]); return [ps[i][0] + (ps[i + 1][0] - ps[i][0]) * q, ps[i][1] + (ps[i + 1][1] - ps[i][1]) * q]; }
  function spark(x, p){ const a = p[0] * PX, b = p[1] * PX, g = x.createRadialGradient(a, b, 0, a, b, 9); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#ffe15a'); g.addColorStop(.6, 'rgba(255,150,30,.55)'); g.addColorStop(1, 'rgba(255,150,30,0)'); x.fillStyle = g; x.fillRect(a - 9, b - 9, 18, 18); }
  // 示範的手：食指尖在 (0, 0)
  const HAND = 'M-4 4.2A4 4 0 0 1 4 4.2V13.5C4.4 10.6 10 10.8 10 14.2C10.5 11.9 15.6 12.3 15.6 15.6C16.2 13.9 20.8 14.5 20.8 18.2V25C20.8 32.5 16.4 37 9.6 37H6C1 37 -2.6 34.6 -5.4 30.6L-11.6 21.6C-13.8 18.2 -9.6 15.4 -7 18.2L-4 21.6Z', FOLD = 'M4 13.5V19.5M10 14.2V19.8M15.6 15.6V20.4';
  const hand2d = new Path2D(HAND), fold2d = new Path2D(FOLD), SVG = '<i></i><svg viewBox="-14 -2 38 44" aria-hidden="true"><path d="' + HAND + '" fill="#ffe3c4" stroke="#3b2a1e" stroke-width="2.2" stroke-linejoin="round"/><path d="' + FOLD + '" fill="none" stroke="#3b2a1e" stroke-width="1.5" stroke-linecap="round"/></svg>';
  function hand(x, px, py, up, a){ // up：手指離開畫面多遠（0 是按著）。靠右邊、下面時把手轉開，才不會跑出畫面
    x.save(); x.globalAlpha = a; x.translate(px + up * 5, py + up * 8); if(px > W - 34) x.scale(-1, 1); x.rotate(py > H - 42 ? -1.9 : -.3); const s = .92 + up * .06; x.scale(s, s);
    x.shadowColor = 'rgba(40,25,10,.45)'; x.shadowBlur = 5 + up * 4; x.shadowOffsetY = 2 + up * 3; x.fillStyle = '#ffe3c4'; x.fill(hand2d); x.shadowColor = 'transparent';
    x.lineJoin = x.lineCap = 'round'; x.strokeStyle = INK; x.lineWidth = 2.1; x.stroke(hand2d); x.lineWidth = 1.5; x.stroke(fold2d); x.restore();
  }
  const tag = n => [n[1] + (n[1] > W / 2 ? 1 : -1) * (n[0].length * 6.5 + 5), n[2]]; // 標籤的外側，圈圈才不會蓋住字
  const CALM = matchMedia('(prefers-reduced-motion:reduce)');
  const halo = (x, p, r, a) => { x.globalAlpha = clamp(a, 0, 1); x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.strokeStyle = '#fff'; x.lineWidth = 5; x.stroke(); x.strokeStyle = '#ff7a3c'; x.lineWidth = 3; x.stroke(); x.globalAlpha = 1; };
  const step01 = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  // s 是提示出現了幾秒，n 是從第幾個位置開始
  function showTap(x, spots, s, n){
    if(CALM.matches){ spots.forEach(p => halo(x, p, 15, 1)); hand(x, ...spots[0], 0, 1); return; }
    spots.forEach((p, i) => { const u = (s / 1.1 + i * .17) % 1; halo(x, p, 8 + u * 15, (1 - u) * 1.3); });
    const L = 1.5, i = Math.floor(s / L), u = s / L - i, a = spots[(n + i) % spots.length], b = i ? spots[(n + i - 1) % spots.length] : a, q = step01(u / .4), d = step01((u - .42) / .13) * (1 - step01((u - .72) / .18));
    hand(x, b[0] + (a[0] - b[0]) * q, b[1] + (a[1] - b[1]) * q, 1 - d, Math.min(1, s * 4));
  }
  function showDrag(x, path, s){
    if(CALM.matches){ halo(x, path[0], 15, 1); hand(x, ...path[0], 0, 1); return; }
    const u = s / 2.5 % 1, at = v => along(path, v), q = step01((u - .18) / .5), p = at(q), a = Math.min(1, u * 12, (1 - u) * 8), d = step01((u - .06) / .08) * (1 - step01((u - .78) / .1)), r = s / 1.1 % 1;
    halo(x, path[0], 10 + r * 15, (1 - r) * 1.3); for(let i = 1; i < 9; i++){ const v = q - i * .07; if(v > 0){ const z = at(v); x.globalAlpha = a * (1 - i / 9); dot(x, z[0], z[1], 3.4 - i * .25, '#ff7a3c', '#fff'); } } x.globalAlpha = 1;
    if(d > .5) halo(x, p, 11, a * .9); hand(x, ...p, 1 - d, a);
  }
  const PX = W / 1000; // 底圖一律 1000 寬，乘上去就是畫面座標
  // 葡萄糖（六角形）、小圓珠、氣體；p 是底圖座標
  function sugar(x, p, a){ const hx = r => { x.beginPath(); for(let i = 0; i < 6; i++) x.lineTo(p[0] * PX + r * Math.cos(i * Math.PI / 3), p[1] * PX + r * Math.sin(i * Math.PI / 3)); x.fill(); }; x.save(); x.globalAlpha *= clamp(a ?? 1, 0, 1); x.fillStyle = '#fff'; hx(6); x.fillStyle = '#f2a71b'; hx(4.6); x.restore(); }
  function bead(x, p, c, r, a){ x.save(); x.globalAlpha *= clamp(a ?? 1, 0, 1); dot(x, p[0] * PX, p[1] * PX, (r || 3.5) + 1.1, '#fff'); dot(x, p[0] * PX, p[1] * PX, r || 3.5, c); x.restore(); }
  function gas(x, p, s, a){ x.save(); x.globalAlpha *= clamp(a ?? 1, 0, 1); const o = s === 'O₂', w = o ? 22 : 28; x.fillStyle = o ? '#2f7de0' : '#6b6460'; rr(x, p[0] * PX - w / 2, p[1] * PX - 7.5, w, 15, 7.5); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 1.2; x.stroke(); txt(x, s, p[0] * PX, p[1] * PX + .5, 10.5, '#fff'); x.restore(); }


  const GAMES = {
    /* 刺激、受器與動器：被蚊子叮 */
    'g7_k51-1': { q: '蚊子叮你，身體怎麼反應？', wide: true, start(k){
      const I = k.images('g7-5', ['bite', 'slap']), P = [[519, 327], [436, 423], [426, 180]];
      const ASK = ['點出「刺激」：發生什麼事？', '點出「受器」：誰感覺到了？', '點出「動器」：誰來反應？'];
      const TAG = ['刺激：蚊子叮', '受器：皮膚', '動器：手臂肌肉'], AT = [[262, 92], [62, 172], [62, 26]];
      const NO = [['', '皮膚是感覺到的地方', '手還沒開始動'], ['蚊子是外來的刺激', '', '不是這隻手被叮'], ['蚊子是外來的刺激', '皮膚只負責感覺', '']];
      let step = 0, t = 0, hit = 0;
      k.say(ASK[0]);
      k.tap((px, py) => {
        if(step > 2 || !I.ok) return;
        const d = P.map(p => Math.hypot(p[0] * PX - px, p[1] * PX - py)), i = d.indexOf(Math.min(...d)); if(d[i] > 34) return;
        if(i < step) return;
        if(i !== step){ k.say(NO[step][i], 'no'); k.later(1500, () => { if(step < 3) k.say(ASK[step]); }); return; }
        step++; if(step < 3) k.say(ASK[step]);
        else { hit = .001; k.say('啪！手臂肌肉收縮，拍下去', 'ok');
          k.later(2600, () => k.pick('聞到香味流口水，動器是誰？', '唾腺', [['鼻子', '鼻子是受器，負責聞'], ['唾腺'], ['食物', '食物的香味是刺激']], () => k.win('對！腺體也是動器'))); }
      });
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; if(hit) hit += dt;
        const u = clamp((hit - .05) / .12, 0, 1), shake = hit > .12 && hit < .45 ? Math.sin(hit * 70) * (0.45 - hit) * 8 : 0;
        x.save(); x.translate(shake, 0); const z = 1 + (shake ? .02 : 0); x.translate(W / 2, H / 2); x.scale(z, z); x.translate(-W / 2, -H / 2);
        x.drawImage(I.bite, 0, 0, W, H); if(u > 0){ x.globalAlpha = u; x.drawImage(I.slap, 0, 0, W, H); x.globalAlpha = 1; } x.restore();
        if(step < 3) P.forEach((p, i) => { if(i >= step) ring(x, p[0] * PX, p[1] * PX, t + i); });
        for(let i = 0; i < Math.min(step, 3); i++){ if(hit && i === 0) continue; const q = hit && i === 2 ? [476, 246] : P[i]; label(x, TAG[i], AT[i][0], AT[i][1], q[0] * PX, q[1] * PX); }
      });
    } },

    /* 感覺疲勞：兩手泡冰水、熱水，再一起放進溫水 */
    'g7_k51-2': { q: '同一盆水，兩手感覺會不同？', wide: true, start(k){
      const I = k.images('g7-5', ['bowls', 'bowls-apart', 'bowls-mid']);
      let to = 'bowls', from = 'bowls', mix = 1, t = 0, step = 0;
      const go = n => { from = to; to = n; mix = 0; t = 0; };
      k.say('左邊冰水、右邊熱水、中間溫水');
      k.buttons([['🖐 兩手分開泡', () => { step = 1; go('bowls-apart'); k.buttons([]); k.say('泡久一點，看感覺有沒有變'); }]]);
      // 感覺的強弱：泡越久越弱
      const meter = (x, cxp, s, v, c) => { x.fillStyle = 'rgba(255,255,255,.94)'; rr(x, cxp - 40, 6, 80, 32, 9); x.fill(); txt(x, s, cxp, 16, 12); x.fillStyle = '#e6dccb'; rr(x, cxp - 32, 26, 64, 6, 3); x.fill(); x.fillStyle = c; rr(x, cxp - 32, 26, Math.max(6, 64 * v), 6, 3); x.fill(); };
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; mix = Math.min(1, mix + dt / .7);
        x.drawImage(I[from], 0, 0, W, H); if(mix < 1) x.globalAlpha = mix; x.drawImage(I[to], 0, 0, W, H); x.globalAlpha = 1;
        if(step === 0) [['冰水', 177], ['溫水', 501], ['熱水', 823]].forEach(([s, a]) => label(x, s, a * PX, 172, a * PX, 160));
        if(step >= 1 && step < 3 && mix === 1){
          const v = step === 1 ? 1 - .8 * clamp((t - .7) / 5, 0, 1) : .2;
          meter(x, 118, v > .5 ? '好冰！' : '沒那麼冰', v, '#3d9be0'); meter(x, 222, v > .5 ? '好熱！' : '沒那麼熱', v, '#e2574c');
          if(step === 1 && t > 6.2){ step = 2; k.say('感覺變遲鈍了，換到中間那盆'); k.buttons([['🖐🖐 一起放進溫水', () => { step = 3; go('bowls-mid'); k.buttons([]);
            k.later(1100, () => k.pick('泡過冰水的手，覺得溫水…', '變熱', [['變熱'], ['變冰', '它剛才習慣了冰']], () => { step = 4; k.say('同一盆水，兩手感覺相反', 'ok'); k.buttons([]);
              k.later(2600, () => k.pick('所以有沒有發燒，要靠什麼？', '體溫計', [['用手摸', '手的感覺會被騙'], ['體溫計']], () => k.win('對！感覺會疲勞，不準確'))); })); }]]); }
        }
        if(step === 4){ label(x, '覺得熱', 82, 60, 427 * PX, 215 * PX); label(x, '覺得冷', 258, 60, 574 * PX, 215 * PX); }
      });
    } },

    /* 後像：真的盯著紅蘋果，再看白色畫面 */
    'g7_k51-3': { q: '盯著紅蘋果，會看到什麼？', wide: true, start(k){
      const I = k.images('g7-5', ['apple', 'apple-after']), SEC = 20; let mode = 'idle', t = 0;
      const begin = () => { mode = 'stare'; t = 0; k.buttons([]); k.say('盯著黑點 20 秒，不要移開'); };
      const ask = () => k.pick('白色畫面上，出現什麼蘋果？', '青綠色', [['青綠色'], ['紅色', ''], ['沒看到', '']], () => {
        mode = 'show'; t = 0; k.say('青綠色！這是負片後像', 'ok'); k.buttons([]);
        k.later(2800, () => k.pick('看電影覺得連續，是哪一種？', '正片後像', [['正片後像'], ['負片後像', '電影的顏色沒有變']], () => k.win('對！顏色相同是正片後像'))); });
      k.say('準備好，等一下眼睛不要動'); k.buttons([['開始盯著看', begin]]);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
        const fx = W / 2, fy = 100;
        if(mode === 'idle' || mode === 'stare') x.drawImage(I.apple, 0, 0, W, H);
        if(mode === 'show'){ x.globalAlpha = clamp(t / .8, 0, 1) * .75; x.drawImage(I['apple-after'], 0, 0, W, H); x.globalAlpha = 1; }
        if(mode !== 'show') dot(x, fx, fy, 3, '#111', '#fff');
        if(mode === 'stare'){
          x.fillStyle = '#ece4d6'; rr(x, 90, 184, 160, 5, 2.5); x.fill(); x.fillStyle = '#c8a200'; rr(x, 90, 184, Math.max(5, 160 * t / SEC), 5, 2.5); x.fill();
          if(t >= SEC){ mode = 'white'; t = 0; k.say('繼續看黑點，眨眨眼'); k.later(2600, () => { ask(); k.retry(['紅色', '沒看到'], '再盯一次，眼睛不要動', begin); }); }
        }
      });
    } },

    /* 瞳孔調節：調燈光看貓眼 */
    'g7_k51-4': { q: '貓的眼睛為什麼會變？', wide: true, start(k){
      const I = k.images('g7-5', ['cat-light', 'cat-dark']), EYE = [[394, 297], [606, 297]], PU = [[396, 296], [603, 296]], HI = [[416, 283], [619, 281]];
      let want = 0, d = 0, step = 0;
      k.say('往左拉，把燈關暗');
      k.slider(['🌙 暗', '亮 ☀️'], 100, v => { want = 1 - v / 100; });
      k.draw((x, dt) => {
        if(!k.ready(I)) return; d += (want - d) * Math.min(1, dt * 3.2); if(Math.abs(want - d) < .004) d = want;
        const eyes = () => { EYE.forEach(e => { x.moveTo((e[0] + 45) * PX, e[1] * PX); x.ellipse(e[0] * PX, e[1] * PX, 45 * PX, 39 * PX, 0, 0, 7); }); };
        x.drawImage(I['cat-light'], 0, 0, W, H);
        x.save(); x.beginPath(); x.rect(0, 0, W, H); eyes(); x.clip('evenodd'); x.globalAlpha = d; x.drawImage(I['cat-dark'], 0, 0, W, H); x.restore();
        if(d > .01){ // 中間的大小由程式畫，兩端用原圖
          x.save(); x.beginPath(); eyes(); x.clip(); x.fillStyle = 'rgba(30,18,4,' + d * .22 + ')'; x.fillRect(0, 0, W, H);
          PU.forEach((p, i) => { x.beginPath(); x.ellipse(p[0] * PX, p[1] * PX, (10.5 + 20 * d) * PX, (27 + 6 * d) * PX, 0, 0, 7); x.shadowColor = '#0b0d10'; x.shadowBlur = 3; x.fillStyle = '#0b0d10'; x.fill(); x.shadowBlur = 0;
            const h = HI[i], g = x.createRadialGradient(h[0] * PX, h[1] * PX, 0, h[0] * PX, h[1] * PX, 8 * PX); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.5, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect((h[0] - 9) * PX, (h[1] - 9) * PX, 18 * PX, 18 * PX); });
          if(d > .9){ x.globalAlpha = (d - .9) / .1; x.drawImage(I['cat-dark'], 0, 0, W, H); }
          x.restore(); x.globalAlpha = 1;
        }
        if(step === 0 && d > .93){ step = 1; k.say('瞳孔放大，多收一點光', 'ok'); k.later(2000, () => { if(step === 1) k.say('再往右拉，把燈調亮'); }); }
        else if(step === 1 && d < .06){ step = 2; k.say('瞳孔縮小，保護眼睛', 'ok');
          k.later(2000, () => k.pick('不用想就會變，誰在控制？', '腦幹', [['大腦', '大腦負責思考，這不用想'], ['腦幹'], ['小腦', '小腦負責平衡']], () => k.win('對！瞳孔由腦幹控制'))); }
      });
    } },

    /* 神經元與神經：找出兩個部分，再送出訊息 */
    'g7_k52-1': { q: '神經細胞長什麼樣子？', wide: true, start(k){
      const I = k.images('g7-5', ['neuron']), P = [[278, 290], [580, 291]], ASK = ['點出細胞本體，裡面有細胞核', '點出長長的神經纖維'];
      const MAIN = [[278, 290], [366, 303], [432, 314], [509, 312], [580, 291], [653, 273], [729, 275], [778, 283]], B1 = [[778, 283], [835, 258], [908, 268]], B2 = [[778, 283], [819, 321], [863, 332], [911, 325]]; let step = 0, t = 0, go = 0;
      k.say(ASK[0]);
      k.tap((px, py) => {
        if(step > 1) return; const x = px / PX, y = py / PX, i = x < 385 && y > 190 && y < 370 && x > 200 ? 0 : x > 385 && x < 800 && y > 230 && y < 350 ? 1 : -1;
        if(i < 0 || i < step) return;
        if(i !== step){ k.say('那是神經纖維，找有細胞核的', 'no'); k.later(1600, () => { if(!step) k.say(ASK[0]); }); return; }
        step++; if(step === 1) k.say(ASK[1]); else { k.say('兩部分都找到了！', 'ok'); k.buttons([['⚡ 傳送訊息', () => { go = .001; k.buttons([]); k.say('看訊息沿著神經纖維跑');
          k.later(4200, () => k.pick('很多神經纖維集合成一束叫？', '神經', [['神經元', '神經元是一個細胞'], ['神經'], ['脊髓', '脊髓是中樞，不是一束纖維']], () => k.win('對！一束纖維就是神經'))); }]]); }
      });
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; if(go) go += dt; x.drawImage(I.neuron, 0, 0, W, H);
        if(step < 2) P.forEach((p, i) => { if(i >= step) ring(x, p[0] * PX, p[1] * PX, t + i); });
        if(step > 0) label(x, '細胞本體', 50, 20, P[0][0] * PX, P[0][1] * PX);
        if(step > 1) label(x, '神經纖維', 210, 60, P[1][0] * PX, P[1][1] * PX - 6);
        if(go) for(let i = 0; i < 3; i++){ const u = (go / 2.2 + i / 3) % 1; if(go / 2.2 + i / 3 < 1 && i) continue;
          if(u < .75) spark(x, along(MAIN, u / .75)); else { spark(x, along(B1, (u - .75) / .25)); spark(x, along(B2, (u - .75) / .25)); } }
      });
    } },

    /* 四大中樞：看情境，點出是誰在管 */
    'g7_k52-2': { q: '腦的每個部分，各管什麼？', wide: true, start(k){
      const I = k.images('g7-5', ['brain']), N = ['大腦', '小腦', '腦幹', '脊髓'], P = [[512, 149], [610, 318], [529, 348], [560, 452]];
      const AT = [[62, 40], [292, 92], [62, 118], [292, 152]], JOB = ['大腦負責思考、感覺', '小腦負責平衡', '腦幹負責心跳、呼吸', '脊髓負責頸部以下的反射'];
      const Q = [['算數學題，靠哪裡思考？', 0], ['走平衡木不跌倒，靠哪裡？', 1], ['睡著時心跳不停，靠哪裡？', 2], ['手燙到立刻縮回，靠哪裡？', 3]];
      let step = 0, t = 0, busy = false; const lit = []; const ask = () => { busy = false; k.say(Q[step][0]); }; ask();
      k.tap((px, py) => {
        if(busy || step > 3) return; const d = P.map(p => Math.hypot(p[0] * PX - px, p[1] * PX - py)); d[0] = Math.max(0, d[0] - 34); const i = d.indexOf(Math.min(...d)); if(d[i] > 30) return;
        busy = true; if(i !== Q[step][1]){ k.say(JOB[i], 'no'); k.later(1700, ask); return; }
        lit.push(i); step++; k.say('對！' + JOB[i], 'ok');
        k.later(1700, () => { if(step < 4) ask(); else k.win('四個中樞都找到了！'); });
      });
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; x.drawImage(I.brain, 0, 0, W, H);
        P.forEach((p, i) => { if(!lit.includes(i)) ring(x, p[0] * PX, p[1] * PX, t + i, 8); });
        lit.forEach(i => label(x, N[i], AT[i][0], AT[i][1], P[i][0] * PX, P[i][1] * PX));
      });
    } },

    /* 意識行為：真的接一次尺，再看訊息經過大腦 */
    'g7_k52-4': { q: '你的反應有多快？來接尺', wide: true, start(k){
      const I = k.images('g7-5', ['hand-open', 'hand-pinch', 'path']), THUMB = { 'hand-open': [[370, 356], [371, 339], [380, 325], [399, 316], [399, 388], [380, 374], [372, 364]], 'hand-pinch': [[351, 325], [353, 312], [360, 299], [375, 290], [399, 286], [399, 366], [375, 356], [358, 343]] };
      const EYE = [[388, 146], [352, 128], [311, 108]], OUT = [[311, 108], [308, 156], [296, 193], [285, 266], [303, 258], [344, 287], [392, 307], [449, 336], [523, 344], [604, 336], [661, 311], [743, 287], [800, 262]], CM = 4.6, FY = 106; // 夾尺的高度；尺用慢動作掉，0.5 秒掉完 30 公分
      let mode = 'idle', from = 0, wait = 0, fall = 0, t = 0; const log = [];
      const ready = () => { mode = 'wait'; fall = 0; from = performance.now(); wait = rnd(1300, 3200); k.say('尺一掉就夾住！'); k.buttons([['✋ 夾住！', grab, true]]); };
      const again = m => { mode = 'idle'; k.say(m, 'no'); k.buttons([['再試一次', ready]]); };
      function grab(){
        if(mode === 'wait') return again('太早了，等尺掉下來'); if(mode !== 'drop') return;
        const sec = (performance.now() - from) / 1000; mode = 'held'; log.push(sec); k.say('反應時間 ' + sec.toFixed(2) + ' 秒', 'ok');
        if(log.length < 3) k.buttons([['再接一次（' + log.length + '/3）', ready]]);
        else { k.buttons([]); k.later(2000, () => k.pick('接尺前，要先用大腦判斷嗎？', '要', [['要'], ['不用', '要先看到，再決定夾住']], () => {
          mode = 'path'; t = 0; k.say('眼睛→大腦→脊髓→手'); k.buttons([]);
          k.later(6500, () => k.pick('多練習，反應會變快嗎？', '會', [['會'], ['不會', '打球練習久了會變快']], () => k.win('對！意識行為可以練習'))); })); }
      }
      k.say('尺掉下來時，馬上夾住'); k.buttons([['開始', ready]]);
      k.down(() => { if(mode === 'wait' || mode === 'drop') grab(); });
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; const now = performance.now();
        if(mode === 'path'){ x.drawImage(I.path, 0, 0, W, H); const a = t % 6;
          if(a < 1.4) spark(x, along(EYE, a / 1.4)); else if(a < 5) spark(x, along(OUT, (a - 1.4) / 3.6));
          label(x, '眼睛看到', 252, 22, EYE[0][0] * PX, EYE[0][1] * PX); label(x, '大腦判斷', 52, 26, 306 * PX, 100 * PX); label(x, '脊髓', 44, 96, 282 * PX, 265 * PX); label(x, '手部肌肉', 270, 136, 798 * PX, 262 * PX); return; }
        if(mode === 'wait' && now - from > wait){ mode = 'drop'; from = now; }
        if(mode === 'drop'){ const s = (now - from) / 1000; fall = 120 * s * s; if(s > .56) again('掉下去了，再專心一點'); }
        const im = mode === 'held' ? 'hand-pinch' : 'hand-open'; x.drawImage(I[im], 0, 0, W, H);
        // 尺：0 在下面；掉了幾公分，手指就夾在幾公分
        const rx = 425 * .8147 * PX - 8, rw = 24, by = FY + 4 + fall * CM, top = by - 31 * CM; 
        x.save(); x.shadowColor = 'rgba(60,40,20,.3)'; x.shadowBlur = 5; x.shadowOffsetX = 2; const g = x.createLinearGradient(rx, 0, rx + rw, 0); g.addColorStop(0, '#f6d98a'); g.addColorStop(.5, '#ffeeb8'); g.addColorStop(1, '#e8c36a'); x.fillStyle = g; rr(x, rx, top, rw, 31 * CM, 2); x.fill(); x.restore();
        x.strokeStyle = '#6b4a14'; for(let i = 0; i <= 30; i++){ const y = by - 4 - i * CM; if(y < -4 || y > H + 4) continue; x.lineWidth = i % 5 ? .7 : 1.1; x.beginPath(); x.moveTo(rx, y); x.lineTo(rx + (i % 5 ? 6 : 10), y); x.stroke(); if(i % 5 === 0) txt(x, i, rx + 17, y, 8, '#6b4a14'); }
        x.save(); x.beginPath(); THUMB[im].forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] * PX, p[1] * PX)); x.closePath(); x.clip(); x.drawImage(I[im], 0, 0, W, H); x.restore();
        log.forEach((s, i) => { x.fillStyle = 'rgba(255,255,255,.94)'; rr(x, 8, 10 + i * 24, 84, 20, 10); x.fill(); txt(x, '第 ' + (i + 1) + ' 次 ' + s.toFixed(2), 50, 20 + i * 24, 12); });
      });
    } },

    /* 反射作用：碰熱水壺，比較脊髓和大腦哪個快 */
    'g7_k52-5': { q: '碰到熱壺，手為什麼縮好快？', wide: true, start(k){
      const I = k.images('g7-5', ['kettle-touch', 'kettle-away', 'path']), IN = [[800, 262], [743, 287], [661, 311], [604, 336], [523, 344], [449, 336], [392, 307], [344, 287], [303, 258], [285, 266]], UP = [[285, 266], [296, 193], [308, 156], [311, 108]], BACK = [[285, 266], [303, 258], [344, 287], [392, 307], [449, 336], [515, 317]];
      let mode = 'near', t = 0; k.say('摸摸看熱水壺');
      const touch = () => { if(mode !== 'near') return; mode = 'away'; t = 0; k.buttons([]); k.say('還沒想，手就縮回來了！', 'ok'); k.later(2000, () => k.buttons([['🔍 看訊息怎麼走', () => { mode = 'path'; t = 0; k.buttons([]); k.say('看誰先到：手，還是大腦？');
        k.later(7500, () => k.pick('讓手縮回來的命令，誰發的？', '脊髓', [['大腦', '大腦比較晚才知道'], ['脊髓']], () => { k.say('對！脊髓直接下命令', 'ok'); k.buttons([]);
          k.later(1800, () => k.pick('反射可以靠練習變快嗎？', '不行', [['可以', '反射不用想，練習沒有用'], ['不行']], () => k.win('對！反射天生就這麼快'))); })); }]])); };
      k.buttons([['伸手摸', touch]]); k.tap(touch);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt;
        if(mode === 'path'){ x.drawImage(I.path, 0, 0, W, H); const a = t % 7.5;
          if(a < 2) spark(x, along(IN, a / 2)); else { if(a < 3.4) spark(x, along(BACK, (a - 2) / 1.4)); if(a < 4.8) spark(x, along(UP, (a - 2) / 2.8)); }
          label(x, '皮膚受器', 296, 46, IN[0][0] * PX, IN[0][1] * PX); label(x, '脊髓', 44, 104, 290 * PX, 268 * PX);
          if(a > 3.4) label(x, '① 肌肉收縮，縮手', 254, 168, BACK[BACK.length - 1][0] * PX, BACK[BACK.length - 1][1] * PX);
          if(a > 4.8) label(x, '② 大腦覺得痛', 56, 14, 306 * PX, 100 * PX); return; }
        x.drawImage(I['kettle-touch'], 0, 0, W, H); const u = mode === 'away' ? clamp(t / .1, 0, 1) : 0; if(u){ x.globalAlpha = u; x.drawImage(I['kettle-away'], 0, 0, W, H); x.globalAlpha = 1; }
        if(mode === 'near') ring(x, 466 * PX, 312 * PX, t); else if(t < 1.2) txt(x, '燙！', 222, 40, 26, '#d8402c');
      });
    } },

    /* 制約反應：搖鈴、給食物，再只搖鈴 */
    'g7_k52-6': { q: '狗聽到鈴聲會流口水嗎？', wide: true, start(k){
      const I = k.images('g7-5', ['dog', 'dog-food', 'dog-bell']), BELL = [246, 474], MOUTH = [537, 226];
      let pic = 'dog', prev = 'dog', fade = 1, ringT = 9, n = 0, t = 0;
      const show = p => { if(p !== pic){ prev = pic; pic = p; fade = 0; } }, bell = () => { ringT = 0; };
      const pair = () => { k.buttons([]); bell(); k.say('搖鈴，馬上給食物'); k.later(700, () => show('dog-food')); k.later(2100, () => { show('dog'); n++; 
        if(n < 3){ k.say('已經一起出現 ' + n + ' 次'); k.buttons([['🔔＋🍖 再一次（' + n + '/3）', pair]]); }
        else { k.say('這次只搖鈴，會怎樣？'); k.buttons([['🔔 只搖鈴', () => { k.buttons([]); bell(); k.later(700, () => { show('dog-bell'); k.say('沒有食物，也流口水了！', 'ok'); });
          k.later(3000, () => k.pick('聽鈴聲流口水，是天生的嗎？', '學來的', [['天生的', '第一次搖鈴時沒流口水'], ['學來的']], () => { k.say('對！這叫制約反應', 'ok'); k.buttons([]);
            k.later(1800, () => k.pick('哪個也是學來的？', '望梅止渴', [['吃到飯流口水', '食物進嘴巴，是天生反射'], ['望梅止渴']], () => k.win('對！吃過酸梅才會這樣'))); })); }]]); } }); };
      k.say('先搖搖看鈴鐺'); const first = () => { if(ringT < 9 || n || pic !== 'dog') return; k.buttons([]); bell(); k.later(900, () => k.say('只有鈴聲，沒有流口水'));
        k.later(2300, () => k.buttons([['🍖 給食物', () => { k.buttons([]); show('dog-food'); k.say('看到食物，流口水了', 'ok'); k.later(2300, () => { show('dog'); k.say('如果每次都一起出現呢？'); k.buttons([['🔔＋🍖 一起給', pair]]); }); }]])); };
      let started = false; const go = () => { if(!started){ started = true; first(); } }; k.buttons([['🔔 搖鈴', go]]);
      k.tap((x, y) => { if(Math.hypot(x - BELL[0] * PX, y - BELL[1] * PX) < 45) go(); });
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; ringT += dt; fade = Math.min(1, fade + dt * 4);
        x.drawImage(I[prev], 0, 0, W, H); x.globalAlpha = fade; x.drawImage(I[pic], 0, 0, W, H); x.globalAlpha = 1;
        const bx = BELL[0] * PX, by = BELL[1] * PX;
        if(!started) ring(x, bx, by, t, 16);
        if(ringT < 1.3){ x.strokeStyle = '#d99a1c'; x.lineWidth = 2.4; x.lineCap = 'round';
          for(let i = 0; i < 3; i++){ const r = 24 + i * 8 + Math.sin(ringT * 30) * 1.5; x.globalAlpha = clamp(1.3 - ringT, 0, 1) * (1 - i * .25); for(const s of [0, Math.PI]){ x.beginPath(); x.arc(bx, by, r, s - .5, s + .5); x.stroke(); } } x.globalAlpha = 1; txt(x, '叮鈴！', bx, by - 72, 17, '#a86a00'); }
        if(pic !== 'dog' && fade === 1) label(x, '流口水', 262, 52, MOUTH[0] * PX, MOUTH[1] * PX);
      });
    } },

    /* 激素：隨血液走，只有目標細胞接得到 */
    'g7_k53-1': { q: '激素送到全身，誰會收到？', wide: true, start(k){
      const I = k.images('g7-5', ['vessel']), CX = [93, 194, 297, 398, 500, 602, 703, 804, 906], IN = [164, 195], END = 836, TOP = 387, NUC = 442, hit = i => i % 3 === 1;
      let go = false, t = 0, seen = -1;
      const tri = (x, px, py, r, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(px, py + r); x.lineTo(px - r, py - r * .8); x.lineTo(px + r, py - r * .8); x.closePath(); x.fill(); };
      k.say('▼ 激素來了，點會收到的細胞');
      k.tap((px, py) => {
        if(go || py < TOP * PX - 14) return; let i = 0; CX.forEach((c, j) => { if(Math.abs(c * PX - px) < Math.abs(CX[i] * PX - px)) i = j; }); seen = i;
        if(!hit(i)) return k.say('接口形狀不合，再找找', 'no');
        go = true; t = 0; k.say('對！看激素怎麼走', 'ok');
        k.later(3800, () => k.say('只有目標細胞有反應', 'ok'));
        k.later(6200, () => k.pick('激素靠什麼送到全身？', '血液', [['血液'], ['導管', '內分泌腺沒有導管']], () => { k.say('對！隨血液流到全身', 'ok'); k.buttons([]);
          k.later(1700, () => k.pick('需要很多激素才有用嗎？', '一點點就夠', [['要很多', '剛剛只有幾顆就有反應'], ['一點點就夠']], () => k.win('對！量很少，作用很大'))); }));
      }, () => go ? [] : CX.map(c => [c * PX, NUC * PX]));
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; x.drawImage(I.vessel, 0, 0, W, H);
        const top = TOP * PX, y0 = IN[1] * PX;
        CX.forEach((c, i) => { const px = c * PX, on = go && hit(i) ? clamp((t - 2.6 - i * .12) * 2, 0, 1) : 0;
          if(on){ const r = 21 + Math.sin(t * 5) * 1.5, g = x.createRadialGradient(px, NUC * PX, 2, px, NUC * PX, r); g.addColorStop(0, 'rgba(255,190,40,' + .85 * on + ')'); g.addColorStop(1, 'rgba(255,170,30,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, NUC * PX, r, 0, 7); x.fill(); }
          // 細胞表面的接口：缺口是 ▼ 或 ●
          x.fillStyle = hit(i) ? '#6d4bb8' : '#5d8f8a'; rr(x, px - 8, top - 5, 16, 12, 3); x.fill(); x.save(); x.beginPath(); x.rect(px - 9, top - 6, 18, 14); x.clip();
          if(hit(i)) tri(x, px, top - 1, 5.5, '#f8ead6'); else { x.fillStyle = '#f8ead6'; x.beginPath(); x.arc(px, top - 4, 5, 0, 7); x.fill(); } x.restore();
          if(!go && seen === i && !hit(i)) { x.strokeStyle = '#d8402c'; x.lineWidth = 2; x.beginPath(); x.arc(px, NUC * PX, 18, 0, 7); x.stroke(); } });
        const drop = (px, py, a = 1) => { x.globalAlpha = clamp(a, 0, 1); tri(x, px, py, 6.4, '#fff'); tri(x, px, py, 5, '#7a3fe0'); x.globalAlpha = 1; };
        if(!go) for(let i = 0; i < 3; i++) drop((IN[0] + 40 + i * 60) * PX, y0 + Math.sin(t * 2 + i * 2) * 5);
        else CX.forEach((c, i) => { const px = c * PX, x0 = (IN[0] + 40 + i % 3 * 60) * PX, d = i * .12, stop = clamp(px, (IN[0] + 20) * PX, (END - 20) * PX), a = clamp((t - d) / 1.5, 0, 1), b = clamp((t - d - 1.5) / 1.1, 0, 1);
          if(hit(i)) drop(b ? stop + (px - stop) * b : x0 + (stop - x0) * a, y0 + (top - 1 - y0) * b); 
          else if(i % 3 === 0){ const u = (t * .32 + i / 9) % 1; drop((IN[0] + (END - IN[0]) * u) * PX, y0 + Math.sin(t * 2 + i) * 8, Math.min(u, 1 - u) * 8); } });
        label(x, '血管', 34, 18, 60, 48 ); if(go && t > 3.2) label(x, '目標細胞', 292, 184, CX[7] * PX, NUC * PX);
      });
    } },

    /* 內分泌腺：看症狀找腺體 */
    'g7_k53-2': { q: '身體怪怪的，是哪個腺體？', wide: true, start(k){
      const I = k.images('g7-5', ['glands', 'parathyroid']);
      const G = [['腦垂腺', 262, 26, 500, 119], ['甲狀腺', 72, 62, 484, 240], ['副甲狀腺', 270, 84, 516, 240], ['腎上腺', 62, 150, 456, 490], ['胰島', 276, 140, 545, 452]];
      const Q = [['長得特別高大，誰分泌太多？', 0, '生長激素太多，叫巨人症'], ['心跳快又變瘦，誰太活躍？', 1, '甲狀腺素太多，代謝太快'], ['血鈣太低一直抽筋，誰太少？', 2, '它有四顆，負責調節血鈣'], ['尿裡有糖，誰出了問題？', 4, '胰島素不足，就是糖尿病'], ['遇到危險心跳加快，是誰？', 3, '腎上腺在腎臟的上面']];
      let step = 0, zoom = 0, on = -1, t = 0, bad = -1, last = 0; const ask = () => k.say(Q[step][0]); ask();
      k.tap((px, py) => {
        if(on >= 0 || step >= Q.length) return; let hit = -1, best = 30;
        G.forEach((g, i) => { const d = Math.min(Math.hypot(Math.max(0, Math.abs(px - g[1]) - 30), py - g[2]), i === 1 || i === 2 ? 99 : Math.hypot(px - g[3] * PX, py - g[4] * PX)); if(d < best){ best = d; hit = i; } });
        if(hit < 0) return; const s = step;
        if(hit !== Q[s][1]){ bad = hit; k.say('不是' + G[hit][0] + '，再想想', 'no'); k.later(1500, () => { if(step === s && on < 0){ bad = -1; ask(); } }); return; }
        bad = -1; on = hit; k.say(Q[s][2], 'ok');
        k.later(3000, () => { on = -1; step++; if(step < Q.length) return ask();
          k.pick('長鬍子、變聲，是誰管的？', '性腺', [['性腺'], ['腦垂腺', '它是主宰，但不直接管這個']], () => k.win('對！六大腺體都找到了')); });
      }, () => on < 0 && step < Q.length && zoom === 0 ? G.map(tag) : []);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; zoom = clamp(zoom + (on >= 0 ? dt : -dt) * 2.2, 0, 1); const e = zoom * zoom * (3 - 2 * zoom), g = G[on >= 0 ? on : last]; if(on >= 0) last = on;
        const z = 1 + 1.9 * e, cx = W / 2 + (g[3] * PX - W / 2) * e, cy = H / 2 + (g[4] * PX - H / 2) * e, tx = clamp(W / 2 - cx * z, W - W * z, 0), ty = clamp(H / 2 - cy * z, H - H * z, 0);
        x.save(); x.translate(tx, ty); x.scale(z, z); x.drawImage(I.glands, 0, 0, W, H); x.restore();
        if(last === 2 && e > .5){ x.globalAlpha = (e - .5) * 2; x.drawImage(I.parathyroid, 0, 0, W, H); x.globalAlpha = 1; if(e === 1){ [[375, 239], [617, 238], [396, 384], [598, 384]].forEach(p => ring(x, p[0] * PX, p[1] * PX, t, 11)); label(x, '副甲狀腺', 52, 30, 375 * PX, 239 * PX); } }
        else if(e === 1){ const px = g[3] * PX * z + tx, py = g[4] * PX * z + ty; ring(x, px, py, t, 18); label(x, g[0], px > W / 2 + 20 ? 60 : 280, 30, px, py); }
        if(zoom === 0) G.forEach((q, i) => { label(x, q[0], q[1], q[2], q[3] * PX, q[4] * PX); if(i === bad){ x.strokeStyle = '#d8402c'; x.lineWidth = 2; rr(x, q[1] - 34, q[2] - 13, 68, 26, 13); x.stroke(); } });
      });
    } },

    /* 神經和激素：嚇一跳時同時出發，比快慢和長短 */
    'g7_k53-4': { q: '嚇一跳！神經和激素誰快？', wide: true, start(k){
      const I = k.images('g7-5', ['nerves', 'glands']), MID = W / 2, LIMB = [[[499, 60], [499, 120], [456, 140], [433, 218], [407, 303]], [[499, 60], [499, 120], [542, 140], [565, 218], [591, 303]]];
      let go = false, t = 0; const R = [...Array(26)].map(() => { const a = rnd(-1, 1), up = Math.random() < .55; return [500 + a * (up ? 110 : 150), up ? rnd(60, 330) : rnd(330, 540), rnd(0, 1), Math.random() < .5 ? 456 : 545]; });
      k.say('衝出一隻松鼠！'); k.buttons([['🐿️ 嚇一跳！', () => { if(go) return; go = true; t = 0; k.buttons([]); k.say('看左右兩邊，誰先到？');
        k.later(3000, () => k.say('激素還在全身作用'));
        k.later(6500, () => k.pick('馬上踩煞車，靠誰？', '神經', [['激素', '激素走血液，比較慢'], ['神經']], () => k.pick('心跳一直很快，是誰的作用？', '激素', [['激素'], ['神經', '神經很快就結束了']], () => k.win('對！神經快，激素久')))); }]]);
      const half = (x, im, left, cx) => { x.save(); x.beginPath(); x.rect(left, 0, MID, H); x.clip(); x.translate(left + MID / 2 - cx * PX, 0); x.drawImage(im, 0, 0, W, H); };
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt;
        half(x, I.nerves, 0, 499); if(go && t < .7) LIMB.forEach(L => spark(x, along(L, t / .7))); 
        if(go && t >= .7 && t < 1.5) LIMB.forEach(L => ring(x, L[4][0] * PX, L[4][1] * PX, t, 10)); x.restore();
        half(x, I.glands, MID, 500); if(!go) ring(x, 456 * PX, 490 * PX, t, 8);
        if(go) R.forEach(([ex, ey, d, sx]) => { const u = clamp((t - .3 - d * 1.2) / 2.2, 0, 1); if(!u) return; const e = u * (2 - u), px = (sx + (ex - sx) * e) * PX + (u === 1 ? Math.sin(t * 2 + d * 9) * 2 : 0), py = (490 + (ey - 490) * e) * PX; x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, 3.6, 0, 7); x.fill(); x.fillStyle = '#7a3fe0'; x.beginPath(); x.arc(px, py, 2.7, 0, 7); x.fill(); }); x.restore();
        x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(MID - 1, 0, 2, H);
        [['神經', 0, go && t >= .7 ? (t < 1.5 ? '到了！' : '結束了') : ''], ['激素', MID, go && t > 3 ? '還在作用' : '']].forEach(([n, l, s]) => { [n, s].forEach((v, r) => { if(!v) return; const w = 16 + v.length * 13; x.fillStyle = 'rgba(255,255,255,.95)'; rr(x, l + 6, 7 + r * 25, w, 21, 10); x.fill(); txt(x, v, l + 6 + w / 2, 18 + r * 25, 12.5, r ? '#c0392b' : undefined); }); });
        if(!go) label(x, '腎上腺', MID + 32, 120, MID + MID / 2 + (456 - 500) * PX, 490 * PX);
      });
    } },

    /* 褪黑激素：把手機調暗，看分泌量變化 */
    'g7_k53-5': { q: '睡前滑手機，為什麼睡不著？', wide: true, start(k){
      const I = k.images('g7-5', ['phone', 'sleep']); let v = 0, amt = .08, asleep = false, f = 0, t = 0, seen = 0; const P = [];
      k.say('把手機光關掉看看'); k.slider(['📱 亮', '關 🌙'], 0, n => { v = n / 100; });
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; amt += (Math.max(.08, v) - amt) * Math.min(1, dt * 1.3);
        if(!asleep){ const s = v > .97 ? 3 : v > .4 ? 2 : v > .1 ? 1 : 0; if(s !== seen){ seen = s; k.say(['把手機光關掉看看', '光變弱，激素變多了', '再暗一點', '全黑了，分泌愈來愈多'][s]); }
          if(amt > .93){ asleep = true; k.buttons([]); k.say('睡著了！這是褪黑激素', 'ok');
            k.later(2800, () => k.pick('眼睛照到光，褪黑激素會？', '變少', [['變多', '剛剛手機愈亮，它愈少'], ['變少']], () => k.pick('什麼時候分泌最多？', '半夜', [['半夜'], ['中午', '中午很亮，分泌很少']], () => k.win('對！關燈，睡前不滑手機')))); } }
        f = clamp(f + (asleep ? dt : 0) * 1.4, 0, 1);
        x.drawImage(I.phone, 0, 0, W, H);
        const L = 1 - v; if(L > 0){ const g = x.createRadialGradient(505 * PX, 230 * PX, 3, 440 * PX, 240 * PX, 85); g.addColorStop(0, 'rgba(205,228,255,' + .62 * L + ')'); g.addColorStop(1, 'rgba(160,200,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
        x.fillStyle = 'rgba(6,12,30,' + .42 * v + ')'; x.fillRect(0, 0, W, H);
        if(f){ x.globalAlpha = f; x.drawImage(I.sleep, 0, 0, W, H); x.globalAlpha = 1; }
        // 從腦部分泌出來的褪黑激素
        if(Math.random() < dt * amt * 16) P.push([rnd(230, 330) * PX, rnd(165, 215) * PX, 0, rnd(-5, 5)]);
        for(let i = P.length; i--;){ const p = P[i]; p[2] += dt / 2.4; if(p[2] > 1){ P.splice(i, 1); continue; } const a = Math.sin(p[2] * Math.PI); x.fillStyle = 'rgba(186,160,255,' + .3 * a + ')'; x.beginPath(); x.arc(p[0] + p[3] * p[2] * 3, p[1] - p[2] * 42, 6, 0, 7); x.fill(); x.fillStyle = 'rgba(240,230,255,' + a + ')'; x.beginPath(); x.arc(p[0] + p[3] * p[2] * 3, p[1] - p[2] * 42, 2.4, 0, 7); x.fill(); }
        // 分泌量
        x.fillStyle = 'rgba(8,14,34,.72)'; rr(x, 254, 8, 78, 40, 9); x.fill(); txt(x, '褪黑激素', 293, 20, 12.5, '#fff'); x.fillStyle = 'rgba(255,255,255,.2)'; rr(x, 262, 32, 62, 8, 4); x.fill(); x.fillStyle = '#b79bff'; rr(x, 262, 32, Math.max(8, 62 * amt), 8, 4); x.fill();
        if(asleep && f === 1) for(let i = 0; i < 3; i++){ const u = (t * .35 + i / 3) % 1; x.globalAlpha = Math.sin(u * Math.PI); txt(x, 'Z', 176 + u * 34, 78 - u * 46, 11 + u * 8, '#fff'); x.globalAlpha = 1; }
      });
    } },

    /* 血糖：高了放胰島素，低了放升糖素 */
    'g7_k53-3': { q: '血糖忽高忽低，誰來調？', wide: true, start(k){
      const I = k.images('g7-5', ['sugar']), LV = [[235, 190], [330, 275], [330, 420]], PN = [[620, 240], [690, 290], [690, 420]], S = [], M = []; let t = 0, out = 9, col = '#2f7de0', from = PN;
      const spot = () => [rnd(265, 750), rnd(414, 462)], count = () => S.filter(s => s.m === 0).length;
      const add = () => S.push({ p: spot(), m: 0, u: 0, d: rnd(0, 6) }); for(let i = 0; i < 9; i++) add();
      const hex = (x, px, py, a) => { x.globalAlpha = clamp(a, 0, 1); x.fillStyle = '#fff'; x.beginPath(); for(let i = 0; i < 6; i++) x.lineTo(px + 6 * Math.cos(i * Math.PI / 3), py + 6 * Math.sin(i * Math.PI / 3)); x.fill(); x.fillStyle = '#f2a71b'; x.beginPath(); for(let i = 0; i < 6; i++) x.lineTo(px + 4.6 * Math.cos(i * Math.PI / 3), py + 4.6 * Math.sin(i * Math.PI / 3)); x.fill(); x.globalAlpha = 1; };
      const send = (c, path) => { col = c; from = path; for(let i = 0; i < 9; i++) M.push({ u: -i * .12, y: rnd(-18, 18) }); };
      const up = n => { for(let i = 0; i < n; i++) k.later(i * 170, () => S.push({ p: spot(), m: 2, u: 0, d: rnd(0, 6) })); }, down = n => { let c = 0; S.forEach(s => { if(s.m === 0 && c < n){ const w = c++ * 170; k.later(w, () => { s.m = 1; s.u = 0; }); } }); };
      const one = () => { k.buttons([]); k.say('吃飽了，血糖升高'); for(let i = 0; i < 9; i++) k.later(i * 110, add);
        k.later(2200, () => k.pick('血糖太高，放出哪個激素？', '胰島素', [['升糖素', '它會讓血糖更高'], ['胰島素']], () => { k.buttons([]); send('#2f7de0', PN); k.say('糖存進肝臟，血糖下降', 'ok'); k.later(2300, () => down(9)); k.later(6200, two); })); };
      const two = () => { k.say('好久沒吃東西了'); k.later(500, () => { let c = 0; S.forEach(s => { if(s.m === 0 && c < 6){ c++; s.m = 3; s.u = 0; } }); });
        k.later(2400, () => k.pick('血糖太低，放出哪個激素？', '升糖素', [['胰島素', '它會讓血糖更低'], ['升糖素']], () => { k.buttons([]); send('#1f9d63', PN); k.say('肝臟放出糖，血糖回升', 'ok'); k.later(2300, () => up(6)); k.later(6000, three); })); };
      const three = () => k.pick('有狗追你！哪個激素幫忙？', '腎上腺素', [['腎上腺素'], ['胰島素', '逃跑要用糖，不能降']], () => { k.buttons([]); send('#d9428a', [[130, 438], [200, 438], [260, 438]]); k.say('肝臟快放糖，有力氣跑', 'ok'); k.later(1800, () => up(7)); k.later(5000, () => k.win('對！一個降，兩個升')); });
      k.say('現在血糖剛剛好'); k.buttons([['🍚 吃一碗飯', one]]);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; x.drawImage(I.sugar, 0, 0, W, H);
        for(let i = S.length; i--;){ const s = S[i]; if(s.m){ s.u += dt / 1.5; if(s.u >= 1){ if(s.m === 2){ s.m = 0; s.u = 0; } else { S.splice(i, 1); continue; } } }
          let p = s.p, a = 1; const bob = [Math.sin(t * 1.4 + s.d) * 5, Math.cos(t * 1.7 + s.d) * 3];
          if(s.m === 1) { p = along([s.p, LV[2], LV[1], LV[0]], s.u); a = (1 - s.u) * 5; } else if(s.m === 2){ p = along([...LV, s.p], s.u); a = s.u * 5; } else if(s.m === 3){ p = [s.p[0] + s.u * 30, s.p[1]]; a = 1 - s.u; } else p = [p[0] + bob[0], p[1] + bob[1]];
          hex(x, p[0] * PX, p[1] * PX, a); }
        for(let i = M.length; i--;){ const m = M[i]; m.u += dt / 2.2; if(m.u >= 1){ M.splice(i, 1); continue; } if(m.u < 0) continue; const p = along([...from, [330, 438], [330, 330], [280, 230]], m.u), a = clamp(Math.min(m.u, 1 - m.u) * 8, 0, 1), py = (p[1] + (p[1] > 415 ? m.y : 0)) * PX; x.globalAlpha = a; x.fillStyle = '#fff'; x.beginPath(); x.arc(p[0] * PX, py, 4.6, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(p[0] * PX, py, 3.5, 0, 7); x.fill(); x.globalAlpha = 1; }
        label(x, '肝臟', 26, 18, 180 * PX, 150 * PX); label(x, '胰臟', 312, 24, 800 * PX, 165 * PX);
        // 血糖高低
        out += (count() - out) * Math.min(1, dt * 4); const c = clamp(out / 20, .03, 1), ok = out > 6 && out < 13; x.fillStyle = 'rgba(255,255,255,.95)'; rr(x, 70, 172, 200, 20, 10); x.fill(); txt(x, '血糖', 90, 182.5, 12.5); const bx = 110, bw = 112;
        x.fillStyle = '#e4ddd0'; rr(x, bx, 178, bw, 8, 4); x.fill(); x.fillStyle = 'rgba(60,170,100,.4)'; x.fillRect(bx + bw * .3, 176, bw * .35, 12); x.fillStyle = ok ? '#2f9d5c' : '#d8402c'; x.beginPath(); x.arc(bx + bw * c, 182, 6, 0, 7); x.fill(); txt(x, ok ? '正常' : out >= 13 ? '太高' : '太低', 246, 182.5, 12.5, ok ? '#2f7d4c' : '#c0392b');
      });
    } },

    /* 向性：選光從哪邊來，看豆苗彎 */
    'g7_k54-3': { q: '豆苗會往哪邊彎？', wide: true, start(k){
      const I = k.images('g7-5', ['sprout', 'sprout-bent']); let side = 0, b = 0, t = 0, zoom = 0, look = false;
      const STEM = [[499, 290], [504, 240], [525, 194], [550, 168]], pad = document.createElement('canvas'); pad.width = 1000; pad.height = 576;
      const light = s => { if(side) return; side = s; t = 0; k.buttons([]); k.say('等幾天看看');
        k.later(4300, () => k.say('莖彎向有光的那邊', 'ok')); k.later(6200, () => { look = true; k.say('紫點是生長素，看在哪邊'); });
        k.later(8600, () => k.pick('哪一側長得比較快？', '背光側', [['向光側', '生長素多的那側長得快'], ['背光側']], () => { k.say('對！背光側長得快就彎了', 'ok'); k.buttons([]); k.later(1900, () => { look = false; 
          k.pick('彎掉的莖，能馬上變直嗎？', '不能', [['能', '它是長出來的，不能馬上變'], ['不能']], () => k.pick('根會朝哪裡長？', '向下', [['向下'], ['向上', '根要往土裡吸水']], () => k.win('對！根向地，莖背地'))); }); })); };
      k.say('要從哪一邊照光？'); k.buttons([['← 左邊照光', () => light(-1)], ['右邊照光 →', () => light(1)]]); k.tap(px => light(px < W / 2 ? -1 : 1));
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; if(side) b = clamp((t - .4) / 3.4, 0, 1); zoom = clamp(zoom + (look ? dt : -dt) * 1.6, 0, 1);
        const e = zoom * zoom * (3 - 2 * zoom), z = 1 + 1.5 * e, fx = (500 + side * 22) * PX, fy = 215 * PX; x.save(); x.translate(W / 2 * e, H / 2 * e); x.scale(z, z); x.translate(-fx * e, -fy * e); 
        x.drawImage(I.sprout, 0, 0, W, H);
        if(b > 0){ // 莖慢慢彎：上面的每一列往旁邊推，最後換成真的彎莖
          const c = pad.getContext('2d'), s = b * b * (3 - 2 * b); c.clearRect(0, 0, 1000, 300); for(let y = 0; y < 296; y += 2){ const h = clamp((292 - y) / 145, 0, 1.6), d = Math.round(side * s * 58 * h * h); c.drawImage(I.sprout, 0, y, 1000, 2, d, y, 1000, 2); if(d > 0) c.drawImage(I.sprout, 0, y, 1, 2, 0, y, d, 2); if(d < 0) c.drawImage(I.sprout, 999, y, 1, 2, 1000 + d, y, -d, 2); }
          x.save(); x.beginPath(); x.rect(0, 0, W, 296 * PX); x.clip(); x.drawImage(pad, 0, 0, W, H);
          const f = clamp((b - .72) / .28, 0, 1); if(f){ x.globalAlpha = f; if(side < 0){ x.translate(W, 0); x.scale(-1, 1); } x.drawImage(I['sprout-bent'], 0, 0, W, H); x.globalAlpha = 1; } x.restore(); }
        if(side < 0 && zoom > 0){ x.save(); x.globalAlpha = Math.min(1, zoom * 3); x.translate(W, 0); x.scale(-1, 1); x.drawImage(I['sprout-bent'], 0, 0, W, H); x.restore(); }
        if(zoom > .5) for(let i = 0; i < 22; i++){ const far = i % 11 < 8, p = along(STEM, .08 + (i * .618 % 1) * .84), q = [p[0] + (far ? -5.5 : 3.5) + (i % 3) * 1.4, p[1] + (far ? -2 : 2)], px = (side < 0 ? 1000 - q[0] : q[0]) * PX; x.globalAlpha = (zoom - .5) * 2; x.fillStyle = '#7a3fe0'; x.beginPath(); x.arc(px, q[1] * PX, 1.25, 0, 7); x.fill(); x.globalAlpha = 1; }
        x.restore();
        if(side){ const g = x.createRadialGradient(side < 0 ? 0 : W, 30, 4, side < 0 ? 0 : W, 30, 230), a = clamp(t * 3, 0, 1) * (1 - .35 * e); g.addColorStop(0, 'rgba(255,244,190,' + .95 * a + ')'); g.addColorStop(.25, 'rgba(255,226,130,' + .55 * a + ')'); g.addColorStop(1, 'rgba(255,220,120,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
          const sh = x.createLinearGradient(side < 0 ? W : 0, 0, W / 2, 0); sh.addColorStop(0, 'rgba(40,34,30,' + .3 * a + ')'); sh.addColorStop(1, 'rgba(40,34,30,0)'); x.fillStyle = sh; x.fillRect(0, 0, W, H);
          if(!look && zoom === 0 && t < 6.2) { x.fillStyle = 'rgba(255,255,255,.95)'; const lx = side < 0 ? 262 : 14; rr(x, lx, 10, 64, 22, 11); x.fill(); txt(x, '第 ' + (1 + Math.floor(b * 3.99)) + ' 天', lx + 32, 21.5, 13); }
          if(zoom === 1) { const p = [500 + side * -1 * 7, 235], X = (p[0] * PX - fx) * z + W / 2, Y = (p[1] * PX - fy) * z + H / 2; label(x, '背光側', side > 0 ? 62 : 278, 96, X, Y); label(x, '向光側', side > 0 ? 282 : 58, 130, X + side * 16, Y - 3); } }
      });
    } },

    /* 趨性：開燈看飛蛾和蟑螂往哪走 */
    'g7_k54-2': { q: '開燈後，牠們會往哪裡跑？', wide: true, start(k){
      const I = k.images('g7-5', ['corner', 'moth', 'roach']), LAMP = [104, 60], BOX = [[572, 372], [700, 345], [890, 368], [890, 520], [800, 541], [572, 503]];
      const moth = { x: 232, y: 56, a: .3 }, roach = { x: 120, y: 176, a: 1.2 }; let on = 0, lit = false, t = 0, t0 = 0;
      const light = () => { if(lit) return; lit = true; t0 = t; k.buttons([]); k.say('開燈了！'); k.later(3400, () => k.say('一個撲向光，一個躲起來', 'ok'));
        k.later(5400, () => k.pick('蟑螂躲光，是哪一種？', '負趨光性', [['正趨光性', '正，是朝著光過去'], ['負趨光性']], () => { k.say('對！飛蛾是正趨光性', 'ok'); k.buttons([]);
          k.later(1900, () => k.pick('豆苗向光彎，也叫趨性嗎？', '不是，叫向性', [['是', '豆苗不會走動，只是彎曲'], ['不是，叫向性']], () => k.win('對！動物趨性，植物向性'))); })); };
      const ask = () => { k.say('點壁燈，看對不對'); k.buttons([['💡 打開壁燈', light]]); k.tap(light, () => lit ? [] : [LAMP]); };
      k.say('猜猜看，誰會飛向光？'); k.buttons([['飛蛾', ask], ['蟑螂', ask]]);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; on = clamp(on + (lit ? dt * 5 : 0), 0, 1); const s = t - t0;
        x.drawImage(I.corner, 0, 0, W, H); x.fillStyle = 'rgba(4,8,26,' + (.34 - .22 * on) + ')'; x.fillRect(0, 0, W, H);
        if(on){ const fl = on * (.96 + Math.sin(t * 17) * .02); x.save(); x.globalCompositeOperation = 'lighter'; let g = x.createRadialGradient(...LAMP, 4, ...LAMP, 170); g.addColorStop(0, 'rgba(255,214,130,' + .8 * fl + ')'); g.addColorStop(.3, 'rgba(255,186,96,' + .36 * fl + ')'); g.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); g = x.createRadialGradient(LAMP[0], 56, 1, LAMP[0], 56, 18); g.addColorStop(0, 'rgba(255,250,220,' + fl + ')'); g.addColorStop(1, 'rgba(255,230,160,0)'); x.fillStyle = g; x.fillRect(80, 36, 48, 44); x.restore(); }
        // 蟑螂：燈一亮就鑽到木箱後面
        let rx = roach.x + (lit ? 0 : Math.sin(t * .7) * 14), ry = roach.y + (lit ? 0 : Math.cos(t * .9) * 4), ra = Math.cos(t * .7) > 0 ? 1.45 : -1.45;
        if(lit){ const u = clamp((s - .35) / 1.5, 0, 1); rx = roach.x + (226 - roach.x) * u; ry = roach.y + (163 - roach.y) * u; ra = 1.42; }
        x.save(); x.beginPath(); x.rect(0, 0, W, H); BOX.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] * PX, p[1] * PX)); x.closePath(); x.clip('evenodd');
        const run = lit && s > .35 && s < 1.9 ? Math.sin(t * 50) * .07 : 0; x.translate(rx, ry); x.scale(1, .55); x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(1, 4, 21, 8, 0, 0, 7); x.fill(); x.rotate(ra + run); x.drawImage(I.roach, -15.5, -21, 31, 42); x.restore();
        // 飛蛾：停在牆上，燈亮了繞著燈飛
        let mx = moth.x, my = moth.y, ma = moth.a, flap = .92 + Math.sin(t * 1.6) * .05;
        if(lit && s > .5){ const u = clamp((s - .5) / 1.7, 0, 1), e = u * u * (3 - 2 * u), w = s * 2.6, ox = LAMP[0] + Math.cos(w) * 34, oy = LAMP[1] + 12 + Math.sin(w * 1.3) * 19; mx += (ox - mx) * e; my += (oy - my) * e - Math.sin(e * Math.PI) * 16; ma = u < 1 ? -1.2 : Math.sin(w) * .8; flap = .62 + .38 * Math.sin(t * 38); }
        x.save(); x.translate(mx, my); x.rotate(ma); x.scale(flap, 1); x.drawImage(I.moth, -24, -13.5, 48, 27); x.restore();
        if(!lit){ label(x, '飛蛾', 292, 24, moth.x + 8, moth.y - 4); label(x, '蟑螂', 34, 134, rx - 14, ry); }
        else if(s > 3.4){ label(x, '飛蛾', 200, 20, mx, my); label(x, '躲在這裡', 290, 98, 230, 150); }
      });
    } },

    /* 快速感應：碰含羞草 */
    'g7_k54-4': { q: '碰含羞草，會怎樣？', wide: true, start(k){
      const I = k.images('g7-5', ['mimosa', 'mimosa-shut']); let shut = false, f = 0, t = 0, n = 0, busy = false, cap = '', hit = null, ht = 9;
      const touch = (px, py) => { if(busy) return; if(px < 95) return k.say('點葉子，不是莖', 'no'); busy = true; shut = true; n++; hit = [px, py]; ht = 0; k.buttons([]); k.say('一下子就合起來了！', 'ok');
        k.later(2300, () => { cap = '過了十幾分鐘'; k.say('等等看，會打開嗎？'); }); k.later(4300, () => { shut = false; cap = ''; k.say('又張開了，可以恢復', 'ok'); });
        k.later(6300, () => { if(n < 2){ busy = false; k.say('再碰一次看看'); k.buttons([['👆 碰葉子', () => touch(200, 85)]]); return; }
          k.pick('為什麼能動這麼快？', '細胞水分改變', [['細胞長大', '長大很慢，也變不回來'], ['細胞水分改變']], () => k.pick('誰也是這種快速感應？', '捕蠅草夾蟲', [['捕蠅草夾蟲'], ['豆苗向光彎', '那是慢慢長出來的']], () => k.win('對！反應快，又能恢復'))); }); };
      k.say('用手指碰碰葉子'); k.tap(touch);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; ht += dt; f = clamp(f + (shut ? dt / .32 : -dt / .9), 0, 1); const e = f * f * (3 - 2 * f);
        // 沒閉合前先整片往下轉一點，看起來是葉子在動
        x.drawImage(I['mimosa-shut'], 0, 0, W, H); if(e < 1){ const hx = 290 * PX, hy = 385 * PX; x.globalAlpha = 1 - e; x.drawImage(I.mimosa, 0, 0, W, H); x.globalAlpha = 1; if(e > 0){ x.save(); x.beginPath(); x.rect(hx, 0, W, H); x.clip(); x.translate(hx, hy); x.rotate(e * .3); x.translate(-hx, -hy); x.globalAlpha = (1 - e) * .5; x.drawImage(I.mimosa, 0, 0, W, H); x.restore(); } }
        if(!busy) ring(x, 200, 85, t, 15); if(ht < .6 && hit){ x.strokeStyle = 'rgba(216,64,44,' + (1 - ht / .6) + ')'; x.lineWidth = 2.5; x.beginPath(); x.arc(hit[0], hit[1], 6 + ht * 50, 0, 7); x.stroke(); }
        if(cap){ x.fillStyle = 'rgba(255,255,255,.95)'; rr(x, 206, 12, 118, 24, 12); x.fill(); txt(x, cap, 265, 24.5, 13); }
      });
    } },

    /* 本能和學習：六種行為分兩邊 */
    'g7_k54-1': { q: '這是天生的，還是學來的？', wide: true, start(k){
      const D = [['b-dolphin', '海豚跳圈表演', 1, '要人訓練才會表演'], ['b-spider', '蜘蛛結網', 0, '沒人教，牠也會結網'], ['b-guide', '導盲犬帶路', 1, '要受訓很久才會帶路'], ['b-butterfly', '蝴蝶成群遷徙', 0, '生下來就會跟著遷徙'], ['b-parrot', '鸚鵡學說話', 1, '聽人說很多次才會'], ['b-peacock', '孔雀開屏求偶', 0, '沒人教，牠也會開屏']];
      const I = k.images('g7-5', D.map(d => d[0])), put = [[], []]; let i = 0, u = 1, fly = -1, t = 0, done = false;
      const ask = () => { k.say(D[i][1]); k.buttons([['天生就會', b => pick(0, b)], ['學來的', b => pick(1, b)]]); };
      const pick = (side, b) => { if(fly >= 0) return; const d = D[i]; if(side !== d[2]){ b.classList.add('off'); b.disabled = true; return k.say(d[3], 'no'); }
        fly = i; u = 0; k.buttons([]); k.say(side ? '對！這是學習行為' : '對！這是本能行為', 'ok');
        k.later(1300, () => { put[side].push(i); fly = -1; i++; t = 0; if(i < D.length) return ask(); done = true;
          k.pick('哪種動物通常比較會學？', '大腦發達的', [['大腦發達的'], ['身體大的', '和身體大小沒有關係']], () => k.win('對！本能天生，學習靠經驗')); }); };
      ask(); const card = (x, im, cx, cy, w, a = 1) => { const h = w * 540 / 640; x.save(); x.globalAlpha = a; x.shadowColor = 'rgba(70,45,20,.28)'; x.shadowBlur = 6; x.shadowOffsetY = 2; x.fillStyle = '#fff'; rr(x, cx - w / 2 - 2, cy - h / 2 - 2, w + 4, h + 4, 7); x.fill(); x.shadowColor = 'transparent'; rr(x, cx - w / 2, cy - h / 2, w, h, 5); x.clip(); x.drawImage(im, cx - w / 2, cy - h / 2, w, h); x.restore(); };
      const slot = (side, n) => done ? [side ? 256 : 84, 52 + n * 56] : [side ? 308 : 32, 46 + n * 52];
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; u = Math.min(1, u + dt / .9); x.fillStyle = '#efe6d6'; x.fillRect(0, 0, W, H);
        [[0, '本能', '#2f7d6a'], [1, '學習', '#b4622a']].forEach(([s, n, c]) => { const cx = done ? (s ? 256 : 84) : (s ? 308 : 32), w = done ? 150 : 60; x.fillStyle = s ? 'rgba(216,140,80,.2)' : 'rgba(70,150,125,.18)'; rr(x, cx - w / 2, 3, w, H - 6, 9); x.fill(); txt(x, n, cx, 13, 13, c); put[s].forEach((j, r) => { const [px, py] = slot(s, r); card(x, I[D[j][0]], done ? px - 38 : px, py, done ? 58 : 50); if(done) txt(x, ['海豚表演', '蜘蛛結網', '導盲犬', '蝴蝶遷徙', '鸚鵡說話', '孔雀開屏'][j], px + 32, py, 11.5, c); }); });
        if(i < D.length){ const im = I[D[i][0]]; if(fly < 0) card(x, im, W / 2, H / 2 + Math.sin(t * 1.6) * 1.2, 208 * (.94 + .06 * clamp(t * 5, 0, 1)), clamp(t * 5, 0, 1));
          else { const v = clamp((u - .35) / .65, 0, 1), e = v * v * (3 - 2 * v), [sx, sy] = slot(D[i][2], put[D[i][2]].length); card(x, im, W / 2 + (sx - W / 2) * e, H / 2 + (sy - H / 2) * e, 208 + (50 - 208) * e); } }
      });
    } },

    /* 恆定性：兩種激素輪流調，把血糖留在綠色區；再看負回饋 */
    'g7_k61-1': { q: '你能讓血糖保持穩定嗎？', wide: true, start(k){
      const I = k.images('g7-5', ['sugar', 'glands']), PN = [[620, 240], [690, 290], [690, 420], [330, 438], [330, 330], [280, 230]], M = [], S = [...Array(20)].map(() => [rnd(262, 752), rnd(414, 462), rnd(0, 6)]);
      let mode = 'keep', v = .72, tr = .05, next = 2, held = 0, st = '', t = 0, a2 = 0; const GOAL = 8;
      const push = (d, c) => { if(mode !== 'keep') return; v = clamp(v + d, .02, .98); for(let i = 0; i < 4; i++) M.push({ u: -i * .1, c, y: rnd(-14, 14) }); };
      k.say('讓紅點留在綠色區'); k.buttons([['⬇ 胰島素', () => push(-.13, '#2f7de0')], ['⬆ 升糖素', () => push(.13, '#1f9d63')]]);
      const feed = () => { mode = 'feed'; t = 0; k.buttons([]); k.say('腦垂腺會催甲狀腺工作'); k.later(3600, () => k.pick('甲狀腺素太多了，腦垂腺會？', '少催一點', [['繼續催', '那會愈來愈多，不穩定'], ['少催一點']], () => { mode = 'stop'; a2 = t; k.buttons([]); k.say('對！太多就自己減少', 'ok'); k.later(2600, () => k.win('對！這就是體內的恆定性')); })); };
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt;
        if(mode === 'keep' || mode === 'done'){ x.drawImage(I.sugar, 0, 0, W, H);
          if(mode === 'keep' && t > .8){ next -= dt; if(next < 0){ next = rnd(1.4, 2.6); tr = (Math.random() < .5 ? -1 : 1) * rnd(.05, .13); } v = clamp(v + tr * dt, .02, .98); }
          const ok = v > .34 && v < .66; if(mode === 'keep'){ if(ok) held += dt; const s = ok ? 'ok' : v >= .66 ? 'hi' : 'lo'; if(s !== st && t > .8){ st = s; k.say(s === 'ok' ? '很好，穩住！' : s === 'hi' ? '太高了，要降下來' : '太低了，要升上去', s === 'ok' ? 'ok' : 'no'); }
            if(held >= GOAL){ mode = 'done'; k.buttons([]); k.say('穩住了！一升一降，互相牽制', 'ok'); k.later(2400, feed); } }
          S.forEach((s, i) => { const n = v * 20; if(i < n + 1) sugar(x, [s[0] + Math.sin(t * 1.3 + s[2]) * 6, s[1] + Math.cos(t * 1.6 + s[2]) * 4], n + 1 - i); });
          for(let i = M.length; i--;){ const m = M[i]; m.u += dt / 1.5; if(m.u >= 1){ M.splice(i, 1); continue; } if(m.u < 0) continue; const p = along(PN, m.u); bead(x, [p[0], p[1] + (p[1] > 415 ? m.y : 0)], m.c, 3.4, Math.min(m.u, 1 - m.u) * 8); }
          x.fillStyle = 'rgba(255,255,255,.95)'; rr(x, 40, 170, 260, 22, 11); x.fill(); txt(x, '低', 54, 181.5, 12.5); txt(x, '高', 286, 181.5, 12.5); x.fillStyle = '#e4ddd0'; rr(x, 66, 177, 208, 9, 4.5); x.fill(); x.fillStyle = 'rgba(60,170,100,.5)'; x.fillRect(66 + 208 * .34, 175, 208 * .32, 13); dot(x, 66 + 208 * v, 181.5, 7, '#fff'); dot(x, 66 + 208 * v, 181.5, 5.6, ok ? '#2f9d5c' : '#d8402c');
          const left = Math.max(0, Math.ceil(GOAL - held)); x.fillStyle = 'rgba(255,255,255,.95)'; rr(x, 8, 8, 82, 21, 10.5); x.fill(); txt(x, left ? '再撐 ' + left + ' 秒' : '成功！', 49, 19, 12.5, ok ? '#2f7d4c' : INK); return; }
        // 負回饋：腦垂腺（綠）催甲狀腺，甲狀腺素（紫）多了，就回頭叫腦垂腺少做一點
        const z = 2.3, cx = 500, cy = 185, less = mode === 'stop' ? clamp((t - a2) / 1.2, 0, 1) : 0, to = p => [((p[0] - cx) * PX * z + W / 2) / PX, ((p[1] - cy) * PX * z + H / 2) / PX];
        x.save(); x.translate(W / 2 - cx * PX * z, H / 2 - cy * PX * z); x.scale(z, z); x.drawImage(I.glands, 0, 0, W, H); x.restore();
        for(let i = 0; i < 6; i++){ const u = (t / 1.8 + i / 6) % 1; if(i / 6 >= 1 - less * .7) continue; bead(x, to([500 + Math.sin(i * 2) * 5, 130 + 98 * u]), '#1f9d63', 3.8, Math.min(u, 1 - u) * 6); }
        for(let i = 0; i < 14; i++){ const n = clamp(t * 4, 0, 14) * (1 - less * .55), an = i * 2.4 + t * .5, r = 34 + i % 5 * 9; if(i < n) bead(x, to([500 + Math.cos(an) * r * 1.25, 245 + Math.sin(an) * r * .55]), '#7a3fe0', 3.8); }
        label(x, '腦垂腺', 60, 36, ...to([500, 119]).map(q => q * PX)); label(x, '甲狀腺', 282, 104, ...to([516, 240]).map(q => q * PX));
        if(less > .5){ const A = to([575, 235]), B = to([575, 125]); arrow(x, A[0] * PX, A[1] * PX, B[0] * PX, B[1] * PX, 5, '#d8402c'); x.fillStyle = 'rgba(255,255,255,.95)'; rr(x, 240, 52, 62, 21, 10); x.fill(); txt(x, '夠了！', 271, 63, 13, '#c0392b'); }
      });
    } },

    /* 呼吸作用和光合作用：找地方，再切換白天晚上 */
    'g7_k61-2': { q: '植物晚上也會呼吸嗎？', wide: true, start(k){
      const I = k.images('g7-6', ['cell']), CH = [[556, 151], [345, 232], [405, 365], [640, 318]], MT = [[449, 141], [643, 192], [342, 306], [574, 388]]; let step = 0, day = true, n = 1, t = 0, t0 = 0;
      const near = (L, p) => L.some(c => Math.hypot(c[0] - p[0], c[1] - p[1]) < 62), dist = (L, p) => Math.min(...L.map(c => Math.hypot(c[0] - p[0], c[1] - p[1])));
      const light = () => { k.buttons([[day ? '🌙 變成晚上' : '☀️ 變成白天', () => { day = !day; if(!day && step === 2){ step = 3; k.say('晚上只剩誰在工作？'); k.buttons([]); k.later(3200, () => k.pick('晚上，植物做哪個作用？', '只有呼吸', [['只有呼吸'], ['只有光合', '沒有光，葉綠體停工了']], () => k.pick('白天，植物會呼吸嗎？', '會', [['不會', '粒線體整天都在工作'], ['會']], () => { day = true; k.win('對！呼吸整天都在做'); }))); } }]]); };
      k.say('光合作用在哪裡做？點點看'); k.tap((px, py) => { if(step > 1) return; const p = [px / PX, py / PX], c = dist(CH, p), m = dist(MT, p); if(Math.min(c, m) > 75) return k.say('不是這裡，找綠色或橘色的', 'no'); const g = c < m;
        if(step === 0){ if(!g) return k.say('這是粒線體，不是這個', 'no'); step = 1; t0 = t; k.say('對！葉綠體吸光做養分', 'ok'); k.later(2300, () => k.say('呼吸作用在哪裡做？')); }
        else { if(g) return k.say('這是葉綠體，再找找', 'no'); step = 2; t0 = t; k.say('對！粒線體分解養分', 'ok'); k.later(2300, () => { k.say('把燈關掉看看'); light(); }); } });
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; n = clamp(n + (day ? dt : -dt) * 1.6, 0, 1); x.drawImage(I.cell, 0, 0, W, H); x.fillStyle = 'rgba(8,16,48,' + .56 * (1 - n) + ')'; x.fillRect(0, 0, W, H);
        if(n > 0){ const g = x.createRadialGradient(0, 0, 5, 0, 0, 200); g.addColorStop(0, 'rgba(255,240,170,' + .85 * n + ')'); g.addColorStop(1, 'rgba(255,235,150,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
        if(step === 0) CH.forEach((c, i) => ring(x, c[0] * PX, c[1] * PX, t + i, 14)); if(step < 2) MT.forEach((c, i) => ring(x, c[0] * PX, c[1] * PX, t + i + 2, 11)); if(step === 1) CH.forEach((c, i) => ring(x, c[0] * PX, c[1] * PX, t + i, 14));
        const flow = (from, to, s, d, a) => { const u = (t / 2.6 + d) % 1; gas(x, along([from, to], u), s, Math.min(u, 1 - u) * 6 * a); };
        if(step >= 1 && n > .05){ flow([60, 200], [345, 232], 'CO₂', 0, n); flow([345, 232], [70, 330], 'O₂', .45, n); flow([700, 40], [556, 151], 'CO₂', .3, n); flow([556, 151], [860, 90], 'O₂', .75, n); }
        if(step >= 2){ flow([930, 190], [643, 192], 'O₂', .1, 1); flow([643, 192], [930, 300], 'CO₂', .6, 1); flow([830, 500], [574, 388], 'O₂', .4, 1); flow([574, 388], [560, 555], 'CO₂', .9, 1); }
        if(step >= 1) label(x, '葉綠體', 44, 164, 405 * PX, 365 * PX); if(step >= 2) label(x, '粒線體', 290, 128, 574 * PX, 388 * PX);
      });
    } },

    /* 呼吸系統：照順序走到肺，再看肺泡換氣 */
    'g7_k61-4': { q: '空氣從鼻子怎麼走到肺？', wide: true, start(k){
      const I = k.images('g7-6', ['airway', 'alveoli']), N = [['鼻腔', 62, 40, 428, 155], ['咽', 284, 62, 494, 205], ['喉', 62, 88, 488, 268], ['氣管', 284, 110, 499, 335], ['支氣管', 58, 136, 462, 402], ['肺', 284, 158, 575, 455]], PATH = [[330, 170], ...N.map(n => [n[3], n[4]])];
      let at = -1, bad = -1, u = 1, t = 0, mode = 'path', f = 0; k.say('空氣先到哪裡？照順序點');
      k.tap((px, py) => { if(mode !== 'path' || at >= 5) return; let h = -1, b = 26; N.forEach((n, i) => { const d = Math.min(Math.hypot(Math.max(0, Math.abs(px - n[1]) - 24), py - n[2]), Math.hypot(px - n[3] * PX, py - n[4] * PX) + 6); if(d < b){ b = d; h = i; } }); if(h < 0 || h <= at) return;
        if(h !== at + 1){ bad = h; k.say('還沒到' + N[h][0] + '，看看前一站', 'no'); return; } at = h; bad = -1; u = 0; if(at < 5) return k.say('對，' + N[at][0] + '！下一站呢？', 'ok');
        k.say('到肺了！放大看肺泡', 'ok'); k.later(2300, () => { mode = 'sac'; t = 0; k.say('氧氣進血液，二氧化碳出來'); k.later(4800, () => k.pick('氣體靠什麼穿過肺泡壁？', '擴散作用', [['擴散作用'], ['肌肉推過去', '肺泡沒有肌肉']], () => k.pick('肺泡壁有幾層細胞？', '一層', [['很多層', '太厚，氣體就很難通過'], ['一層']], () => k.win('對！壁很薄，換氣才快')))); }); }, () => mode === 'path' && at < 5 ? N.slice(at + 1).map(tag) : []);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; u = Math.min(1, u + dt / .7); f = clamp(f + (mode === 'sac' ? dt * 2 : 0), 0, 1); x.drawImage(I.airway, 0, 0, W, H);
        if(at >= 0){ const p = along([PATH[at], PATH[at + 1]], u); [0, .06, .12].forEach(d => spark(x, along([PATH[at], PATH[at + 1]], u - d))); if(u === 1) ring(x, p[0] * PX, p[1] * PX, t, 6); } else spark(x, [330 + (t * 60 % 90), 165]);
        N.forEach((n, i) => { label(x, i <= at ? (i + 1) + ' ' + n[0] : n[0], n[1], n[2], n[3] * PX, n[4] * PX); if(i === bad || i <= at){ x.strokeStyle = i === bad ? '#d8402c' : '#2f9d5c'; x.lineWidth = 2; rr(x, n[1] - 32, n[2] - 12, 64, 24, 12); x.stroke(); } });
        if(f){ x.globalAlpha = f; const z = 1.75, ox = W / 2 - 560 * PX * z, oy = H / 2 - 385 * PX * z; x.save(); x.translate(ox, clamp(oy, H - H * z, 0)); x.scale(z, z); x.drawImage(I.alveoli, 0, 0, W, H);
          x.scale(.72, .72); const s = p => [p[0] / .72, p[1] / .72]; [[[540, 340], [662, 330]], [[560, 420], [655, 470]], [[520, 380], [446, 300]]].forEach(([a, b], i) => { const w = (t / 2.6 + i / 3) % 1; gas(x, s(along([a, b], w)), 'O₂', Math.min(w, 1 - w) * 6); }); [[[440, 385], [520, 440]], [[668, 400], [585, 380]], [[470, 480], [540, 455]]].forEach(([a, b], i) => { const w = (t / 2.6 + i / 3 + .5) % 1; gas(x, s(along([a, b], w)), 'CO₂', Math.min(w, 1 - w) * 6); });
          x.restore(); if(f === 1){ label(x, '肺泡', 292, 30, 200, 80); label(x, '微血管', 296, 160, 224, 120); } x.globalAlpha = 1; }
      });
    } },

    /* 泌尿系統：照順序點，再看腎臟濾出尿素 */
    'g7_k62-3': { q: '尿是從哪裡來的？', wide: true, start(k){
      const I = k.images('g7-6', ['urinary']), N = [['腎臟', 62, 50, 375, 170], ['輸尿管', 62, 116, 430, 310], ['膀胱', 284, 136, 520, 445], ['尿道', 284, 176, 501, 518]], AR = [[518, 60], [518, 160], [440, 165], [395, 175]], VE = [[395, 185], [445, 178], [480, 165], [480, 62]], UR = [[395, 175], [420, 200], [436, 250], [430, 330], [437, 405], [470, 440], [500, 455]];
      let at = -1, bad = -1, mode = 'order', t = 0, B = 0; k.say('尿先在哪裡做？照順序點');
      k.tap((px, py) => { if(mode !== 'order') return; let h = -1, b = 28; N.forEach((n, i) => { const d = Math.min(Math.hypot(Math.max(0, Math.abs(px - n[1]) - 24), py - n[2]), Math.hypot(px - n[3] * PX, py - n[4] * PX)); if(d < b){ b = d; h = i; } }); if(px > 188 && px < 232 && py < 95 && py > 20) h = 0; if(h < 0 || h <= at) return;
        if(h !== at + 1){ bad = h; return k.say('還沒到' + N[h][0], 'no'); } at = h; bad = -1; if(at < 3) return k.say(['對，腎臟！再往哪裡流？', '對，輸尿管！再來呢？', '對，膀胱存尿！從哪排出？'][at], 'ok');
        mode = 'wait'; k.say('答對了！再看腎臟在忙什麼', 'ok'); k.later(2000, () => { mode = 'filter'; t = 0; k.say('黃點是尿素，看它去哪裡'); k.later(6500, () => k.pick('哪條血管的尿素比較少？', '腎靜脈', [['腎動脈', '它是還沒過濾的血'], ['腎靜脈']], () => { k.say('對！腎臟把尿素濾掉了', 'ok'); k.buttons([]); k.later(1800, () => k.pick('腎臟壞掉了，靠什麼幫忙？', '洗腎', [['洗腎'], ['多喝水', '水也要靠腎臟排出去']], () => k.win('對！機器代替腎臟過濾'))); })); }); }, () => mode === 'order' ? N.slice(at + 1).map(tag) : []);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; x.drawImage(I.urinary, 0, 0, W, H);
        if(mode === 'order' || mode === 'wait'){ if(at < 0) ring(x, 375 * PX, 170 * PX, t, 15); N.forEach((n, i) => { label(x, i <= at ? (i + 1) + ' ' + n[0] : n[0], n[1], n[2], n[3] * PX, n[4] * PX); if(i === bad || i <= at){ x.strokeStyle = i === bad ? '#d8402c' : '#2f9d5c'; x.lineWidth = 2; rr(x, n[1] - 32, n[2] - 12, 64, 24, 12); x.stroke(); } }); return; }
        const Y = '#ffd21f', cyc = 14; for(let i = 0; i < 10; i++){ const u = t / 2.4 - i * .16; if(u < 0) continue; const w = u % 1.6; if(w < 1) bead(x, along(AR, w).map((q, j) => q + (j ? 0 : Math.sin(i * 3) * 7)), Y, 3.1, Math.min(w, 1 - w) * 8); }
        for(let i = 0; i < 2; i++){ const u = (t - 2.6) / 2.4 - i * .8; if(u < 0) continue; const w = u % 1.6; if(w < 1) bead(x, along(VE, w), Y, 3.1, Math.min(w, 1 - w) * 8); }
        for(let i = 0; i < 8; i++){ const u = (t - 2.6) / 3.2 - i * .16; if(u < 0) continue; const w = u % 1.28; if(w < 1) bead(x, along(UR, w), Y, 3.1, Math.min(w, 1 - w) * 8); }
        label(x, '腎靜脈', 54, 84, 446 * PX, 177 * PX); label(x, '腎動脈', 286, 24, 548 * PX, 150 * PX); label(x, '尿液', 54, 130, 432 * PX, 350 * PX);
      });
    } },

    /* 肝臟銀行：存糖、領糖 */
    'g7_k63-3': { q: '多的血糖，存到哪裡去？', wide: true, start(k){
      const I = k.images('g7-5', ['sugar']), LV = [[235, 190], [330, 275], [330, 420]], S = []; let bank = 4, t = 0, coin = 0;
      const spot = () => [rnd(265, 750), rnd(414, 462)], add = m => S.push({ p: spot(), m, u: 0, d: rnd(0, 6) }), free = () => S.filter(s => !s.m); for(let i = 0; i < 6; i++) add(0);
      const move = (m, n) => free().slice(0, n).forEach((s, i) => k.later(i * 180, () => { s.m = m; s.u = 0; })), take = n => { for(let i = 0; i < n; i++) k.later(i * 180, () => { bank--; add(2); }); };
      const eat = () => { k.buttons([]); k.say('糖從小腸進到血液'); for(let i = 0; i < 9; i++) k.later(i * 130, () => add(4)); k.later(2800, () => k.pick('血糖太多了，怎麼辦？', '存進肝臟', [['存進肝臟'], ['全部用掉', '現在用不到那麼多']], () => { k.buttons([]); k.say('存錢！糖變成肝糖', 'ok'); move(1, 9); k.later(4000, () => { k.say('下課去跑步'); k.buttons([['🏃 跑步花掉糖', run]]); }); })); };
      const run = () => { k.buttons([]); k.say('細胞用掉糖，產生能量'); move(3, 5); k.later(2600, () => k.pick('血糖不夠了，去哪裡拿？', '肝臟', [['肝臟'], ['腎臟', '腎臟負責製造尿液']], () => { k.buttons([]); k.say('領錢！肝糖變回血糖', 'ok'); take(5); k.later(3400, () => k.pick('糖還能存在哪裡？', '肌肉', [['骨頭', '骨頭存的是鈣'], ['肌肉']], () => k.win('對！肝臟像血糖的銀行'))); })); };
      k.say('血液是錢包，肝臟是銀行'); k.buttons([['🍚 吃飯賺糖', eat]]);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; x.drawImage(I.sugar, 0, 0, W, H);
        for(let i = 0; i < bank; i++) sugar(x, [205 + (i % 4) * 34 + (i % 8 > 3 ? 15 : 0), 140 + Math.floor(i / 4) * 30], .92);
        for(let i = S.length; i--;){ const s = S[i]; let p = s.p, a = 1; if(s.m){ s.u += dt / 1.4; if(s.u >= 1){ if(s.m === 1) bank++; if(s.m === 2 || s.m === 4){ s.m = 0; } else { S.splice(i, 1); continue; } } }
          if(s.m === 1){ p = along([s.p, LV[2], LV[1], LV[0]], s.u); } else if(s.m === 2) p = along([...LV, s.p], s.u); else if(s.m === 3){ p = [s.p[0] + s.u * 40, s.p[1] + s.u * 90]; a = 1 - s.u; } else if(s.m === 4){ p = along([[130, 438], s.p], s.u); a = s.u * 4; } else p = [p[0] + Math.sin(t * 1.4 + s.d) * 5, p[1] + Math.cos(t * 1.7 + s.d) * 3];
          sugar(x, p, a); }
        [['🏦 肝糖 ' + bank, 6, 6, 82], ['👛 血糖 ' + free().length, 252, 172, 82]].forEach(([s, a, b, w]) => { x.fillStyle = 'rgba(255,255,255,.95)'; rr(x, a, b, w, 21, 10.5); x.fill(); txt(x, s, a + w / 2, b + 11, 12.5); });
      });
    } },

    /* 血糖曲線：曲線走到關鍵處停下來，選激素 */
    'g7_k63-4': { q: '看血糖曲線，誰在幫忙？', wide: true, start(k){
      const P = [[0, 90], [.1, 91], [.2, 150], [.26, 158], [.36, 112], [.46, 92], [.56, 72], [.6, 68], [.7, 90], [.77, 91], [.82, 84], [.88, 122], [.94, 128], [1, 100]], Y = v => 172 - (v - 50) * 1.18, X = u => 44 + u * 284;
      const SL = P.map((p, i) => { if(!i || i === P.length - 1) return 0; const a = (p[1] - P[i - 1][1]) / (p[0] - P[i - 1][0]), b = (P[i + 1][1] - p[1]) / (P[i + 1][0] - p[0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }); // 圓滑、不會多彎的曲線
      const val = u => { let i = 0; while(i < P.length - 2 && u > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], m = clamp((u - P[i][0]) / h, 0, 1), q = m * m * m, w = m * m; return (2 * q - 3 * w + 1) * P[i][1] + (q - 2 * w + m) * h * SL[i] + (3 * w - 2 * q) * P[i + 1][1] + (q - w) * h * SL[i + 1]; };
      const STOP = [[.25, '🍚', '吃完飯，誰把血糖降下來？', '胰島素', [['升糖素', '它會讓血糖更高'], ['胰島素']]], [.59, '😫', '肚子餓，誰把血糖升上來？', '升糖素', [['升糖素'], ['胰島素', '它會讓血糖更低']]], [.82, '🏃', '上體育課，誰快速升血糖？', '腎上腺素', [['胰島素', '運動要用糖，不能降'], ['腎上腺素']]]], DONE = [];
      let u = 0, go = true, s = 0, t = 0, sick = 0; k.say('看紅點往哪裡走');
      const last = () => k.later(900, () => { sick = .001; k.say('橘線一直降不下來'); k.later(2600, () => k.pick('這個人缺少哪種激素？', '胰島素', [['胰島素'], ['升糖素', '少了它，血糖會太低']], () => k.win('對！這就是糖尿病'))); });
      k.draw((x, dt) => {
        t += dt; if(go){ u = Math.min(1, u + dt * .115); if(s < 3 && u >= STOP[s][0]){ go = false; u = STOP[s][0]; const q = STOP[s]; k.pick(q[2], q[3], q[4], () => { DONE.push([q[0], q[1], q[3]]); s++; go = true; k.buttons([]); k.say('對！' + q[3] + '出動', 'ok'); }); } else if(u === 1){ go = false; last(); } }
        if(sick) sick = Math.min(1, sick + dt * .6);
        const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fdfaf2'); g.addColorStop(1, '#f1e8d8'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(60,170,100,.17)'; x.fillRect(X(0), Y(110), 284, Y(75) - Y(110)); txt(x, '正常', 311, Y(80), 11.5, '#2f7d4c');
        x.strokeStyle = 'rgba(59,42,30,.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X(0), 14); x.lineTo(X(0), 178); x.lineTo(334, 178); x.stroke(); txt(x, '血糖', 20, 22, 12.5); txt(x, '高', 20, 48, 12); txt(x, '低', 20, 164, 12); txt(x, '時間 →', 306, 188, 11.5);
        const line = (f, to, c, w) => { x.beginPath(); for(let i = 0; i <= 120; i++){ const q = i / 120 * to; x[i ? 'lineTo' : 'moveTo'](X(q), Y(f(q))); } x.strokeStyle = c; x.lineWidth = w; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); };
        if(sick) { x.setLineDash([6, 5]); line(q => q < .1 ? 118 : 118 + 58 * (1 - Math.exp(-(q - .1) * 9)) - 12 * q, sick, '#e07a1f', 3); x.setLineDash([]); }
        x.save(); x.shadowColor = 'rgba(190,40,30,.35)'; x.shadowBlur = 5; x.shadowOffsetY = 2; line(val, u, '#d8402c', 3.4); x.restore();
        STOP.forEach((q, i) => { if(u >= q[0] - .14 || i < s) { x.font = '17px sans-serif'; x.textAlign = 'center'; x.fillText(q[1], X([.14, .54, .79][i]), [Y(62), Y(118), Y(62)][i]); } });
        DONE.forEach(([q, , n], i) => { const px = X([.32, .64, .9][i]), py = [Y(146), Y(61), Y(140)][i], w = n.length * 12.5 + 12, c = ['#2f7de0', '#1f9d63', '#d9428a'][i], a = clamp(px + (i ? 0 : 18), w / 2 + 4, W - w / 2 - 4); x.fillStyle = c; rr(x, a - w / 2, py - 10, w, 20, 10); x.fill(); txt(x, n, a, py + .5, 12.5, '#fff'); });
        const px = X(u), py = Y(val(u)); if(!go && s < 3) ring(x, px, py, t, 11); dot(x, px, py, 6.5, '#fff'); dot(x, px, py, 5, '#d8402c');
      });
    } },

    /* 呼吸運動：自己控制吸氣、呼氣 */
    'g7_k61-5': { q: '肺沒有肌肉，怎麼吸氣？', wide: true, start(k){
      const I = k.images('g7-6', ['breathe-out', 'breathe-in']), AIR = [...Array(16)].map((_, i) => [rnd(-34, 34), rnd(0, 1), i % 2]); let v = 0, want = 0, n = 0, t = 0, busy = false, did = false;
      const go = d => { if(busy) return; busy = true; want = d; did = true; n++; k.buttons([]); k.say(d ? '肋骨往上，橫膈下降' : '肋骨往下，橫膈上升', 'ok');
        k.later(2100, () => k.say(d ? '胸腔變大，空氣進來' : '胸腔變小，空氣出去', 'ok')); k.later(4000, () => { busy = false; if(n < 2) return ask(); quiz(); }); };
      const ask = () => { k.say(want ? '換呼氣看看' : '先吸一口氣'); k.buttons([want ? ['💨 呼氣', () => go(0)] : ['🌬️ 吸氣', () => go(1)]]); };
      const quiz = () => k.pick('吸氣時，橫膈往哪裡動？', '往下', [['往上', '往上推，胸腔會變小'], ['往下']], () => k.pick('打噴嚏是哪一種？', '呼氣', [['吸氣', '噴嚏是把空氣噴出去'], ['呼氣']], () => k.pick('睡著了，誰在控制呼吸？', '腦幹', [['大腦', '大腦睡了，呼吸也不會停'], ['腦幹']], () => k.win('對！胸腔變大就吸氣'))));
      ask();
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; v = clamp(v + (want ? dt : -dt) / .9, 0, 1); const e = v * v * (3 - 2 * v), moving = v > 0 && v < 1;
        x.drawImage(I['breathe-out'], 0, 0, W, H); x.globalAlpha = e; x.drawImage(I['breathe-in'], 0, 0, W, H); x.globalAlpha = 1;
        if(busy) AIR.forEach(([dx, d]) => { const u = (t / 1.5 + d) % 1, w = want ? u : 1 - u, p = along([[500 + dx * 2.2, -20], [500 + dx * .4, 70], [500, 190], [500 + dx * 2.4, 290]], w); bead(x, p, '#59a9e8', 2.6, Math.min(u, 1 - u) * 5); });
        if(busy || did){ const up = want === 1, s = Math.sin(t * 6) * 1.5, c = '#e06d47'; [[352, 1], [648, 1]].forEach(([a]) => arrow(x, a * PX, (up ? 290 : 220) * PX - s, a * PX, (up ? 220 : 290) * PX + s, 5, c)); arrow(x, 500 * PX, (up ? 425 : 480) * PX + s, 500 * PX, (up ? 490 : 415) * PX - s, 5, c); }
        label(x, '肋骨', 54, 96, 384 * PX, 262 * PX); label(x, '橫膈', 286, 150, 560 * PX, (385 + e * 12) * PX); label(x, '肺', 292, 70, 600 * PX, 235 * PX);
      });
    } },

    /* 石灰水：發芽綠豆呼出的氣體 */
    'g7_k61-6': { q: '發芽的綠豆，會呼出什麼？', wide: true, start(k){
      const I = k.images('g7-6', ['lime-clear', 'lime-cloudy']), TUBE = [[387, 450], [387, 160], [392, 90], [425, 63], [620, 63], [650, 95], [650, 430]]; let on = false, f = 0, t = 0, t0 = 0, strip = 0, s2 = 0; const B = [...Array(9)].map(() => [rnd(-14, 14), rnd(0, 1), rnd(1.2, 2.4)]);
      const start = () => { if(on) return; on = true; t0 = t; k.buttons([]); k.say('綠豆的氣體跑進石灰水'); k.later(5200, () => k.say('石灰水變白、變混濁了！', 'ok')); k.later(7200, () => k.pick('變混濁，代表有什麼氣體？', '二氧化碳', [['氧氣', '氧氣不會讓石灰水變濁'], ['二氧化碳']], () => k.pick('換成乾的綠豆，會怎樣？', '幾乎不變', [['一樣混濁', '乾綠豆呼吸很微弱'], ['幾乎不變']], () => {
        strip = 1; k.say('再來一張藍色氯化亞鈷試紙'); k.buttons([['💧 滴一滴水', () => { if(strip > 1) return; strip = 2; k.buttons([]); k.say('變粉紅色了！', 'ok'); k.later(2300, () => k.pick('這張試紙用來測什麼？', '水', [['水'], ['二氧化碳', '測二氧化碳要用石灰水']], () => k.win('對！呼吸產生二氧化碳和水'))); }]]); }))); };
      k.say('試管裡是澄清石灰水'); k.buttons([['🫧 讓氣體通過去', start]]); k.tap(start);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; const s = t - t0; if(on) f = clamp((s - 2) / 3.2, 0, 1);
        x.drawImage(I['lime-clear'], 0, 0, W, H); x.globalAlpha = f; x.drawImage(I['lime-cloudy'], 0, 0, W, H); x.globalAlpha = 1;
        if(on && !strip) { for(let i = 0; i < 5; i++){ const u = (s / 3 - i * .2); if(u > 0){ const w = u % 1; gas(x, along(TUBE, w), 'CO₂', Math.min(w * 5, (1 - w) * 8)); } }
          if(s > 2.6) B.forEach(([dx, d, r]) => { const u = (t / 1.1 + d) % 1; x.globalAlpha = 1 - u * .7; x.strokeStyle = '#fff'; x.lineWidth = 1; x.beginPath(); x.arc((650 + dx) * PX, (430 - u * 150) * PX, r, 0, 7); x.stroke(); x.strokeStyle = 'rgba(80,110,130,.5)'; x.lineWidth = .5; x.stroke(); x.globalAlpha = 1; }); }
        label(x, '發芽綠豆', 50, 150, 330 * PX, 470 * PX); label(x, '石灰水', 292, 78, 672 * PX, 300 * PX);
        if(strip){ s2 = clamp(s2 + (strip > 1 ? dt * .8 : 0), 0, 1); const a = 12, b = 16; x.save(); x.shadowColor = 'rgba(60,40,20,.35)'; x.shadowBlur = 6; x.shadowOffsetY = 2; x.fillStyle = '#fff'; rr(x, a, b, 76, 86, 9); x.fill(); x.restore(); const g = x.createLinearGradient(0, b + 8, 0, b + 58); g.addColorStop(0, '#4f86d6'); g.addColorStop(1, '#3a6fc0'); x.fillStyle = g; x.fillRect(a + 27, b + 7, 22, 56); x.save(); x.beginPath(); x.rect(a + 27, b + 7, 22, 56); x.clip(); x.globalAlpha = Math.min(1, s2 * 2); dot(x, a + 38, b + 35, 4 + s2 * 34, '#f19ab4'); x.restore(); if(strip > 1 && s2 < .25) dot(x, a + 38, b + 14 + s2 * 80, 3.5, 'rgba(90,170,230,.9)'); txt(x, '氯化亞鈷', a + 38, b + 75, 12.5); }
      });
    } },

    /* 氣體交換構造：點出氣體進出的地方 */
    'g7_k61-3': { q: '沒有鼻子，要怎麼呼吸？', wide: true, start(k){
      const D = [['x-fish', '魚從哪裡換氣？', '魚用鰓', [[.593, .55]], .17, '找紅色、一片一片的'], ['x-worm', '蚯蚓從哪裡換氣？', '蚯蚓用溼潤的皮膚', [[.205, .64], [.31, .67], [.418, .63], [.5, .59], [.59, .565], [.7, .57], [.796, .56], [.84, .47], [.796, .4], [.68, .375], [.56, .376], [.47, .34]], .08, '點牠的身體看看'], ['x-frog', '青蛙從哪裡換氣？', '青蛙用皮膚，也用肺', [[.62, .5]], .33, '點牠的身體看看'], ['x-bird', '麻雀從哪裡換氣？', '鳥類用肺', [[.64, .5]], .19, '不是這裡，在胸口裡面'], ['x-stoma', '葉子從哪裡換氣？', '葉子用氣孔', [[.505, .51]], .1, '找中間的小開口'], ['x-bark', '樹枝從哪裡換氣？', '樹枝用皮孔', [[.465, .492], [.62, .53], [.36, .633], [.75, .397]], .085, '找樹皮上的小裂口']];
      const I = k.images('g7-6', D.map(d => d[0])), CW = 640 / 540 * H, OX = (W - CW) / 2; let i = 0, prev = 0, f = 1, ok = -1, t = 0, miss = null; const ask = () => k.say(D[i][1]); ask();
      k.tap((px, py) => { if(ok >= 0 || i >= 6) return; const u = (px - OX) / CW, v = py / H, hit = D[i][3].findIndex(p => Math.hypot(p[0] - u, (p[1] - v) * .84) < D[i][4]); if(hit < 0){ miss = [px, py, t]; return k.say(D[i][5], 'no'); } ok = hit; t = 0; miss = null; k.say('對！' + D[i][2], 'ok');
        k.later(2800, () => { if(i === 5) return k.pick('這些構造有什麼共同點？', '溼潤、面積大', [['乾燥、很厚', '乾又厚，氣體很難通過'], ['溼潤、面積大']], () => k.pick('花盆底下為什麼要有洞？', '讓根能呼吸', [['讓根能呼吸'], ['讓蟲跑出去', '積水會讓根缺氧']], () => k.win('對！都靠擴散作用換氣'))); prev = i; i++; f = 0; ok = -1; ask(); }); }, () => ok >= 0 ? [] : [[108, 62], [170, 104], [232, 140], [226, 58], [112, 144]]);
      const pic = (x, im) => { x.drawImage(im, 0, 0, 3, 540, 0, 0, OX + 1, H); x.drawImage(im, 637, 0, 3, 540, OX + CW - 1, 0, OX + 1, H); x.drawImage(im, OX, 0, CW, H); };
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; f = Math.min(1, f + dt * 3); pic(x, I[D[prev][0]]); x.globalAlpha = f; pic(x, I[D[i][0]]); x.globalAlpha = 1;
        if(miss && t - miss[2] < .8){ x.strokeStyle = 'rgba(216,64,44,' + (1 - (t - miss[2]) / .8) + ')'; x.lineWidth = 2.5; x.beginPath(); x.arc(miss[0], miss[1], 12, 0, 7); x.stroke(); }
        if(ok >= 0){ const P = i === 1 || i === 5 ? D[i][3].filter((_, j) => i === 5 ? j > 1 : j % 4 === 0) : D[i][3]; P.forEach((p, j) => { const px = OX + p[0] * CW, py = p[1] * H; ring(x, px, py, t, i === 5 || i === 4 ? 11 : 15); const s = j % 2 ? 1 : -1; [[s, 0], [s, .5]].forEach(([d, o]) => { const w = (t / 1.8 + o + j * .2) % 1, a = Math.min(w, 1 - w) * 6; gas(x, [(px + d * 78 * (1 - w)) / PX, (py - 46 * (1 - w)) / PX], 'O₂', a); gas(x, [(px - d * 78 * w) / PX, (py + 40 * w) / PX], 'CO₂', a); }); }); }
        x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, 8, 8, 36, 19, 9.5); x.fill(); txt(x, (i + 1) + '/6', 26, 18, 12);
      });
    } },

    /* 排泄和排遺：找出排代謝廢物的三個器官 */
    'g7_k62-1': { q: '上大號，也算排泄嗎？', wide: true, start(k){
      const D = [['o-lung', '肺', '呼出二氧化碳和水氣', [[500, 100], [500, 30]], ['CO₂', '水', 'CO₂']], ['o-kidney', '腎臟', '排出水和尿素', [[443, 300], [443, 560]], ['尿素', '水', '尿素']], ['o-skin', '皮膚', '流汗排出水和尿素', [[427, 185], [427, 50]], ['水', '尿素', '水']], ['o-colon', '大腸', '糞便是食物殘渣，叫排遺', [[498, 500], [498, 640]], []]];
      const I = k.images('g7-6', D.map(d => d[0])), got = new Set(); let z = 0, on = -1, last = 0, t = 0, end = false; const left = () => k.say('找出排泄廢物的器官（' + [...got].filter(i => i < 3).length + '/3）'); left();
      const go = i => { if(on >= 0 || end || got.has(i)) return; on = last = i; t = 0; got.add(i); k.say(i < 3 ? D[i][1] + D[i][2] : D[i][2], i < 3 ? 'ok' : 'no');
        k.later(3300, () => { on = -1; if([0, 1, 2].every(j => got.has(j))){ end = true; k.later(600, () => k.pick('糞便為什麼不算排泄？', '不是細胞的廢物', [['不是細胞的廢物'], ['因為太臭了', '和味道沒有關係']], () => k.win('對！排泄排的是代謝廢物'))); } else left(); }); };
      k.tap((px, py) => go((px > W / 2 ? 1 : 0) + (py > H / 2 ? 2 : 0)), () => on < 0 && !end ? [0, 1, 2, 3].filter(i => !got.has(i)).map(i => [W * (i % 2 ? .75 : .25), H * (i > 1 ? .76 : .26)]) : []);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; z = clamp(z + (on >= 0 ? dt : -dt) * 2.8, 0, 1); const e = z * z * (3 - 2 * z), cell = i => [i % 2 * (W / 2 + 1), Math.floor(i / 2) * (H / 2 + 1), W / 2 - 1, H / 2 - 1];
        x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
        D.forEach((d, i) => { const [a, b, w, h] = cell(i); x.drawImage(I[d[0]], a, b, w, h); const g = got.has(i), c = i < 3 ? '#2f9d5c' : '#d8402c'; x.fillStyle = g ? c : 'rgba(255,255,255,.92)'; const s = g ? (i < 3 ? '✓ ' : '✗ ') + d[1] : d[1], sw = s.length * 11 + 16; rr(x, a + 6, b + 6, sw, 19, 9.5); x.fill(); txt(x, s, a + 6 + sw / 2, b + 16, 12.5, g ? '#fff' : INK); });
        if(e > 0){ const d = D[last], [a, b, w, h] = cell(last), l = a * (1 - e), tp = b * (1 - e), ww = w + (W - w) * e, hh = h + (H - h) * e; x.drawImage(I[d[0]], l, tp, ww, hh);
          if(z === 1){ const P = d[3]; for(let i = 0; i < 6; i++){ const w2 = (t / 1.9 + i / 6) % 1, p = along(P, w2), sx = (i % 3 - 1) * [270, 60, 190, 0][last] * w2; if(d[4].length){ const s = d[4][i % 3], q = [p[0] + sx + (last === 1 && i % 2 ? 114 - sx * 2 : 0), p[1]], a2 = Math.min(w2, 1 - w2) * 6; if(s === 'CO₂') gas(x, q, s, a2); else { x.globalAlpha = clamp(a2, 0, 1); const c = s === '水' ? '#2f7de0' : '#c98a00', bw = s.length * 12 + 12; x.fillStyle = c; rr(x, q[0] * PX - bw / 2, q[1] * PX - 8, bw, 16, 8); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 1.2; x.stroke(); txt(x, s, q[0] * PX, q[1] * PX + .5, 11, '#fff'); x.globalAlpha = 1; } } }
            const s = last < 3 ? '排泄' : '排遺', c = last < 3 ? '#2f9d5c' : '#d8402c'; x.fillStyle = c; rr(x, 10, 10, 56, 26, 13); x.fill(); txt(x, s, 38, 23.5, 15, '#fff'); } }
      });
    } },

    /* 含氮廢物：六種動物排哪一種 */
    'g7_k62-2': { q: '雞為什麼不用尿尿？', wide: true, start(k){
      const K = ['氨', '尿素', '尿酸'], C = ['#2468c4', '#95650a', '#6f5a92'], D = [['n-fish', '吳郭魚排出什麼？', 0, '水裡水多，直接排就好', '對！魚用大量的水沖淡'], ['n-pig', '豬排出什麼？', 1, '哺乳類都排同一種', '對！哺乳類排尿素'], ['n-hen', '雞排出什麼？', 2, '牠要省水，排得很濃', '對！鳥糞白白的就是尿酸'], ['n-whale', '鯨魚排出什麼？', 1, '鯨魚是哺乳類，不是魚', '對！牠住海裡也是哺乳類'], ['n-beetle', '獨角仙排出什麼？', 2, '昆蟲也很省水', '對！昆蟲也排尿酸'], ['n-frog', '長大的青蛙排出什麼？', 1, '成蛙和哺乳類一樣', '對！成蛙排尿素']];
      const I = k.images('g7-6', D.map(d => d[0])), put = [[], [], []]; let i = 0, fly = false, u = 0, t = 0;
      const ask = () => { k.say(D[i][1]); k.buttons(K.map((n, j) => [n, b => { if(fly) return; const d = D[i]; if(j !== d[2]){ b.classList.add('off'); b.disabled = true; return k.say(d[3], 'no'); } fly = true; u = 0; k.buttons([]); k.say(d[4], 'ok');
        k.later(2300, () => { put[j].push(i); fly = false; i++; t = 0; if(i < 6) return ask(); k.pick('哪一種的毒性最強？', '氨', [['氨'], ['尿酸', '尿酸的毒性最小']], () => k.pick('哪一種最省水？', '尿酸', [['氨', '氨要用很多水沖淡'], ['尿酸']], () => k.win('對！毒性愈小，愈省水'))); }); }])); }; ask();
      const card = (x, im, cx, cy, w) => { const h = w * 540 / 640; x.save(); x.shadowColor = 'rgba(70,45,20,.28)'; x.shadowBlur = 5; x.shadowOffsetY = 2; x.fillStyle = '#fff'; const m = w > 60 ? 2 : 1; rr(x, cx - w / 2 - m, cy - h / 2 - m, w + 2 * m, h + 2 * m, 5); x.fill(); x.shadowColor = 'transparent'; rr(x, cx - w / 2, cy - h / 2, w, h, 4); x.clip(); x.drawImage(im, cx - w / 2, cy - h / 2, w, h); x.restore(); };
      const slot = (j, n) => i < 6 ? [236 + n * 40, 48 + j * 63] : [158 + n * 66, 36 + j * 63];
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; u += dt; x.fillStyle = '#efe6d6'; x.fillRect(0, 0, W, H); const end = i > 5;
        K.forEach((n, j) => { const y = 5 + j * 63, l = end ? 6 : 212; x.save(); x.globalAlpha = .16; x.fillStyle = C[j]; rr(x, l, y, W - l - 6, 59, 8); x.fill(); x.restore(); if(end){ txt(x, n, 62, y + (k.won ? 20 : 30), 17, C[j]); if(k.won) txt(x, ['毒性大・很耗水', '毒性中・用水中', '毒性小・最省水'][j], 62, y + 44, 11.5, C[j]); } else txt(x, n, 220, y + 10, 12.5, C[j], 'left'); put[j].forEach((q, r) => card(x, I[D[q][0]], ...slot(j, r), end ? 58 : 36)); });
        if(!end){ const im = I[D[i][0]]; let e = 0; if(fly){ const v = clamp((u - 1.5) / .7, 0, 1); e = v * v * (3 - 2 * v); } const j = D[i][2], [sx, sy] = slot(j, put[j].length); card(x, im, 105 + (sx - 105) * e, H / 2 + (sy - H / 2) * e, 194 + (36 - 194) * e);
          if(fly && e < .1){ x.fillStyle = C[j]; rr(x, 14, 20, 58, 27, 13.5); x.fill(); txt(x, K[j], 43, 34, 16, '#fff'); const n = [9, 5, 1][j]; for(let q = 0; q < n; q++){ const w = (u * .9 + q / n) % 1, dx = 26 + (q % 9) * 19.5, dy = 128 + w * 38; x.globalAlpha = Math.min(w, 1 - w) * 5 > 1 ? 1 : Math.min(w, 1 - w) * 5; x.fillStyle = '#4aa3ea'; x.beginPath(); x.moveTo(dx, dy - 7); x.quadraticCurveTo(dx + 6, dy + 1, dx, dy + 4); x.quadraticCurveTo(dx - 6, dy + 1, dx, dy - 7); x.fill(); x.globalAlpha = 1; } } }
      });
    } },

    /* 水分恆定：喝水、流汗，看尿量和顏色 */
    'g7_k62-4': { q: '尿的顏色，為什麼會變深？', wide: true, start(k){
      const I = k.images('g7-6', ['drink', 'sweat']); let f = 0, sweat = false, w = .5, tw = .5, pee = .45, tp = .45, dark = .4, td = .4, t = 0, brain = 0; const S = [...Array(9)].map(() => [rnd(410, 620), rnd(0, 1), rnd(.7, 1.3)]);
      const drink = () => { k.buttons([]); tw = .92; k.say('血液裡的水變多了'); k.later(2300, () => k.pick('這時候，尿會怎麼樣？', '變多變淡', [['變多變淡'], ['變少變濃', '水太多，要排出去']], () => { brain = 1; tp = .95; td = .05; tw = .55; k.buttons([]); k.say('對！腦叫腎臟多排一點水', 'ok'); k.later(3600, () => { brain = 0; k.say('接著去跑操場'); k.buttons([['🏃 跑步流汗', run]]); }); })); };
      const run = () => { k.buttons([]); sweat = true; tw = .12; k.say('流好多汗，血液的水變少'); k.later(2700, () => k.pick('這時候，尿會怎麼樣？', '變少變濃', [['變多變淡', '身體缺水，要省著用'], ['變少變濃']], () => { brain = 1; tp = .16; td = 1; k.buttons([]); k.say('對！還會口渴，想喝水', 'ok');
        k.later(3400, () => { brain = 0; k.pick('誰在偵測血液的水分？', '腦', [['腦'], ['膀胱', '膀胱只負責存尿']], () => k.pick('冬天很少流汗，尿會？', '變多', [['變少', '不流汗，水就從尿排出'], ['變多']], () => k.win('對！喝多排多，缺水就省'))); }); })); };
      k.say('喝下一大瓶水'); k.buttons([['🥤 大口喝水', drink]]);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; const m = Math.min(1, dt * 1.7); f = clamp(f + (sweat ? dt : -dt) * 1.8, 0, 1); w += (tw - w) * m; pee += (tp - pee) * m; dark += (td - dark) * m;
        x.drawImage(I.drink, 0, 0, W, H); x.globalAlpha = f; x.drawImage(I.sweat, 0, 0, W, H); x.globalAlpha = 1;
        if(f === 1) S.forEach(([a, d, v]) => { const u = (t * .5 * v + d) % 1, px = a * PX, py = 52 + u * 110; x.globalAlpha = Math.min(u, 1 - u) * 4 > .85 ? .85 : Math.min(u, 1 - u) * 4; x.fillStyle = '#bfe4fb'; x.strokeStyle = '#5ba7d8'; x.lineWidth = .7; x.beginPath(); x.moveTo(px, py - 5); x.quadraticCurveTo(px + 4, py + 1, px, py + 3); x.quadraticCurveTo(px - 4, py + 1, px, py - 5); x.fill(); x.stroke(); x.globalAlpha = 1; });
        // 右邊：血液水分和尿杯
        x.fillStyle = 'rgba(255,255,255,.93)'; rr(x, 258, 8, 76, 180, 10); x.fill(); txt(x, '血液水分', 296, 20, 12.5); x.fillStyle = '#e4ddd0'; rr(x, 267, 30, 58, 9, 4.5); x.fill(); x.fillStyle = 'rgba(60,170,100,.4)'; x.fillRect(267 + 58 * .34, 28, 58 * .34, 13); const ok = w > .32 && w < .7; dot(x, 270 + 52 * w, 34.5, 5.5, ok ? '#2f9d5c' : '#d8402c', '#fff'); txt(x, w >= .7 ? '太多' : ok ? '剛好' : '太少', 296, 52, 12.5, ok ? '#2f7d4c' : '#c0392b');
        txt(x, '尿', 296, 74, 12.5); const c = [255 - 55 * dark, 238 - 98 * dark, 160 - 130 * dark].map(Math.round), top = 170 - 78 * pee; x.save(); x.beginPath(); x.moveTo(272, 86); x.lineTo(320, 86); x.lineTo(314, 172); x.lineTo(278, 172); x.closePath(); x.save(); x.clip(); const g = x.createLinearGradient(272, 0, 320, 0), rgb = q => 'rgb(' + c.map(v => clamp(Math.round(v * q), 0, 255)) + ')'; g.addColorStop(0, rgb(.93)); g.addColorStop(.35, rgb(1.06)); g.addColorStop(1, rgb(.86)); x.fillStyle = g; x.fillRect(268, top, 56, 90); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(268, top, 56, 2.5); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(281, 88, 4, 82); x.restore(); x.strokeStyle = 'rgba(90,110,120,.7)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(271, 85); x.lineTo(278, 172); x.lineTo(314, 172); x.lineTo(321, 85); x.stroke(); x.restore();
        if(brain) { const p = [(f > .5 ? 545 : 560) * PX, 22]; ring(x, p[0], p[1] + 14, t, 13); label(x, '腦下命令', 60, 24, p[0], p[1] + 14); }
      });
    } },

    /* 泌液和防水：找水珠從哪裡冒出來 */
    'g7_k62-5': { q: '早上葉緣的水珠，哪來的？', wide: true, start(k){
      const I = k.images('g7-6', ['leaf', 'leaf-drops', 'n-frog', 'n-beetle']), TIP = [[326,140],[383,105],[444,87],[511,84],[578,94],[639,116],[697,148],[748,193],[790,242],[814,295],[827,340],[817,371],[792,399],[757,429],[711,459],[658,482],[599,500],[534,511],[471,507],[411,490],[357,468],[307,435],[270,393]], B = TIP.map(([a, b], i) => { const mx = Math.max(290, a - 210); return { p: [[185, 312], [256, 299], [mx, 299 + (mx - 256) * .072], [a, b]], d: i * .37 % 1 }; });
      let on = false, f = 0, t = 0, t0 = 0, cards = 0, picked = -1; const hint = () => k.say('晚上水太多，會從哪裡出來？'); hint();
      k.tap((px, py) => { if(cards === 1){ const h = px < W / 2 ? 0 : 1; if(h) { picked = 1; return k.say('獨角仙有外骨骼，能防水', 'no'); } cards = 2; picked = 0; k.say('對！青蛙要住在潮溼的地方', 'ok'); return k.later(2400, () => k.win('角質層、外骨骼、鱗片能防水')); }
        if(on) return; const p = [px / PX, py / PX], d = Math.min(...TIP.map(q => Math.hypot(q[0] - p[0], q[1] - p[1]))); if(d > 78) return k.say(p[0] > 270 && p[0] < 800 && p[1] > 90 && p[1] < 500 ? '不是中間，點葉子邊緣' : '點在葉子上', 'no');
        on = true; t0 = t; k.say('水沿著葉脈跑到葉緣', 'ok'); k.later(4800, () => k.pick('這些水珠是什麼？', '液態的水', [['水蒸氣', '水蒸氣看不見，從氣孔跑掉'], ['液態的水']], () => { cards = 1; k.buttons([]); k.say('誰的皮膚不能防水？點牠'); })); }, () => cards === 1 ? [[86, 92], [254, 92]] : null);
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; const s = t - t0; if(on) f = clamp((s - 1.9) / 1.8, 0, 1);
        if(cards){ x.fillStyle = '#efe6d6'; x.fillRect(0, 0, W, H); [['n-frog', '青蛙'], ['n-beetle', '獨角仙']].forEach(([n, m], i) => { const cx = i ? 254 : 86, w = 156, h = w * 540 / 640; x.save(); x.shadowColor = 'rgba(70,45,20,.3)'; x.shadowBlur = 6; x.shadowOffsetY = 2; x.fillStyle = picked === i ? (i ? '#d8402c' : '#2f9d5c') : '#fff'; rr(x, cx - w / 2 - 3, 22, w + 6, h + 6, 8); x.fill(); x.shadowColor = 'transparent'; rr(x, cx - w / 2, 25, w, h, 6); x.clip(); x.drawImage(I[n], cx - w / 2, 25, w, h); x.restore(); txt(x, m, cx, 176, 15); }); return; }
        x.drawImage(I.leaf, 0, 0, W, H); x.globalAlpha = f; x.drawImage(I['leaf-drops'], 0, 0, W, H); x.globalAlpha = 1;
        if(!on) [[520, 205], [697, 150], [560, 455]].forEach((p, i) => ring(x, p[0] * PX, p[1] * PX, t + i, 13)); else if(s < 6) B.forEach(b => { for(let j = 0; j < 2; j++){ const u = (s / 2.2 + b.d + j / 2); if(u < b.d + .02) continue; const w = u % 1; if(s / 2.2 + j / 2 < w && s < 1) continue; bead(x, along(b.p, w), '#35a3ef', 2, Math.min(w, 1 - w) * 6); } });
        if(on && s > 3){ label(x, '葉脈', 60, 40, 390 * PX, 306 * PX); label(x, '葉緣水珠', 292, 34, 729 * PX, 205 * PX); }
      });
    } },

    /* 體溫恆定：調氣溫，看皮膚怎麼變 */
    'g7_k63-2': { q: '天冷為什麼會起雞皮疙瘩？', wide: true, start(k){
      const I = k.images('g7-6', ['skin-hot', 'skin-cold']); let v = .5, s = .5, seen = '', hot = false, cold = false, t = 0, done = false;
      const again = () => { k.say(!hot ? '往右拉，把天氣變熱' : '往左拉，把天氣變冷'); };
      again(); k.slider(['❄️ 冷', '熱 ☀️'], 50, n => { v = n / 100; if(done) return;
        if(v > .9 && !hot){ hot = true; k.say('血管變粗、流汗，幫忙散熱', 'ok'); k.later(2800, () => { if(!cold) again(); else quiz(); }); }
        if(v < .1 && !cold){ cold = true; k.say('血管變細、毛站起來，保溫', 'ok'); k.later(2800, () => { if(!hot) again(); else quiz(); }); } });
      const quiz = () => { if(done) return; done = true; k.pick('天熱時血管變粗，是為了？', '散熱', [['散熱'], ['保溫', '血多流到皮膚，熱才散得掉']], () => k.pick('天冷會發抖，是為了？', '產生熱', [['產生熱'], ['排出水', '肌肉抖動會產生熱']], () => k.pick('誰在控制體溫？', '腦', [['皮膚', '皮膚只是聽命令'], ['腦']], () => k.win('對！體溫維持在 37℃ 左右')))); };
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; s += (v - s) * Math.min(1, dt * 6); const e = clamp((s - .15) / .7, 0, 1);
        x.drawImage(I['skin-cold'], 0, 0, W, H); x.globalAlpha = e; x.drawImage(I['skin-hot'], 0, 0, W, H); x.globalAlpha = 1; x.fillStyle = s > .5 ? 'rgba(255,120,40,' + (s - .5) * .22 + ')' : 'rgba(60,130,230,' + (.5 - s) * .26 + ')'; x.fillRect(0, 0, W, H);
        if(e > .55) for(let i = 0; i < 5; i++){ const u = (t / 1.6 + i / 5) % 1, px = (380 + i * 62) * PX, py = (175 - u * 130) * PX; x.globalAlpha = Math.min(u, 1 - u) * 3 * (e - .55) * 2; x.strokeStyle = '#ef5a24'; x.lineWidth = 2.4; x.lineCap = 'round'; x.beginPath(); for(let j = 0; j <= 8; j++) x.lineTo(px + Math.sin(j * .9 + t * 4) * 2.4, py - j * 2.2); x.stroke(); x.globalAlpha = 1; }
        const T = Math.round(5 + s * 32); [['氣溫 ' + T + '℃', 8, s > .5 ? '#c4461c' : '#2468c4'], ['體溫 37℃', 34, '#2f7d4c']].forEach(([a, y, c]) => { x.fillStyle = 'rgba(255,255,255,.95)'; rr(x, 8, y, 82, 22, 11); x.fill(); txt(x, a, 49, y + 11.5, 12.5, c); });
        if(e > .8){ label(x, '血管變粗', 46, 150, 287 * PX, 384 * PX); label(x, '汗腺流汗', 294, 150, 476 * PX, 413 * PX); } else if(e < .2){ label(x, '血管變細', 46, 150, 287 * PX, 386 * PX); label(x, '毛豎立', 296, 40, 530 * PX, 100 * PX); label(x, '立毛肌收縮', 290, 150, 407 * PX, 339 * PX); }
      });
    } },

    /* 內溫和外溫：改變氣溫，畫出體溫線 */
    'g7_k63-1': { q: '天氣變冷，誰的體溫會變？', wide: true, start(k){
      const I = k.images('g7-6', ['fox-lizard']); let v = .5, s = .5, lo = .5, hi = .5, done = false, t = 0; k.say('左右拉，看牠們的體溫'); 
      k.slider(['❄️ 冷', '熱 ☀️'], 50, n => { v = n / 100; });
      const quiz = () => { done = true; k.say('看圖上的兩條線', 'ok'); k.later(1700, () => k.pick('哪一條是狐狸的體溫？', '水平的線', [['水平的線'], ['往上斜的線', '那條跟著氣溫跑，是蜥蜴']], () => k.pick('狐狸的熱從哪裡來？', '自己產生', [['曬太陽', '那是蜥蜴的方法'], ['自己產生']], () => k.pick('還有誰也是內溫動物？', '麻雀', [['麻雀'], ['青蛙', '只有鳥類和哺乳類是內溫']], () => k.win('對！內溫靠自己，外溫靠環境'))))); };
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; s += (v - s) * Math.min(1, dt * 5); lo = Math.min(lo, s); hi = Math.max(hi, s); if(!done && lo < .1 && hi > .9) quiz(); const T = q => 8 + q * 30, fox = 38;
        x.drawImage(I['fox-lizard'], 0, 0, W, H); x.fillStyle = s > .5 ? 'rgba(255,130,40,' + (s - .5) * .24 + ')' : 'rgba(60,130,230,' + (.5 - s) * .3 + ')'; x.fillRect(0, 0, W, H);
        const gx = 198, gy = 10, gw = 134, gh = 82, X = q => gx + 24 + q * (gw - 34), Y = c => gy + gh - 16 - (c - 5) / 38 * (gh - 26); x.save(); x.shadowColor = 'rgba(70,45,20,.25)'; x.shadowBlur = 6; x.fillStyle = 'rgba(255,255,255,.95)'; rr(x, gx, gy, gw, gh, 8); x.fill(); x.restore();
        x.strokeStyle = 'rgba(59,42,30,.7)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(X(0) - 3, gy + 8); x.lineTo(X(0) - 3, gy + gh - 14); x.lineTo(gx + gw - 6, gy + gh - 14); x.stroke(); txt(x, '體', gx + 11, gy + 24, 11); txt(x, '溫', gx + 11, gy + 37, 11); txt(x, '氣溫 →', gx + gw - 28, gy + gh - 6.5, 10.5);
        x.lineWidth = 2.6; x.lineCap = 'round'; x.strokeStyle = '#d9641c'; x.beginPath(); x.moveTo(X(lo), Y(fox)); x.lineTo(X(hi), Y(fox)); x.stroke(); x.strokeStyle = '#4f8a35'; x.beginPath(); x.moveTo(X(lo), Y(T(lo))); x.lineTo(X(hi), Y(T(hi))); x.stroke(); dot(x, X(s), Y(fox), 3.8, '#d9641c', '#fff'); dot(x, X(s), Y(T(s)), 3.8, '#4f8a35', '#fff');
        [['狐狸 38℃', 40, 24, '#b34c0f'], ['蜥蜴 ' + Math.round(T(s)) + '℃', 252, 150, '#3b6d26']].forEach(([a, px, py, c]) => { x.fillStyle = 'rgba(255,255,255,.95)'; rr(x, px - 34, py - 11, 72, 22, 11); x.fill(); txt(x, a, px + 2, py + .5, 12.5, c); }); x.fillStyle = 'rgba(255,255,255,.95)'; rr(x, 134, 170, 72, 21, 10.5); x.fill(); txt(x, '氣溫 ' + Math.round(T(s)) + '℃', 170, 181, 12.5);
      });
    } },

    /* 登山：遇到狀況，拿對裝備 */
    'g7_k63-6': { q: '爬高山，背包要帶什麼？', wide: true, start(k){
      const I = k.images('g7-6', ['gear']), G = [['糖果', 199, 160], ['溫水', 335, 165], ['羽絨衣', 239, 397], ['防風外套', 515, 299], ['排汗衣', 765, 193], ['頭燈', 769, 425]], B = ['水分', '血糖', '體溫', '氣體'];
      const Q = [['要流汗了，貼身穿哪一件？', 4, '排汗衣讓汗快點乾', -1], ['口渴了，拿哪一個？', 1, '少量多次喝，維持水分', 0], ['走到沒有力氣，拿哪一個？', 0, '糖果補充血糖', 1], ['突然下雨又颳風，穿哪件？', 3, '擋風擋雨，才不會失溫', -1], ['晚上好冷，再加哪一件？', 2, '羽絨衣保暖，維持體溫', 2]];
      let step = 0, ok = -1, miss = -1, t = 0; const lit = new Set(), used = new Set(), ask = () => k.say(Q[step][0]); ask();
      k.tap((px, py) => { if(ok >= 0 || step >= Q.length) return; let h = 0, b = 1e9; G.forEach((g, i) => { const d = Math.hypot(g[1] * PX - px, (g[2] * PX - py) * .8); if(d < b){ b = d; h = i; } }); if(b > 52) return; const q = Q[step];
        if(h !== q[1]){ miss = h; return k.say('這是' + G[h][0] + '，再找找', 'no'); } miss = -1; ok = h; used.add(h); if(q[3] >= 0) lit.add(q[3]); k.say(q[2], 'ok');
        k.later(2300, () => { ok = -1; step++; if(step < Q.length) return ask(); k.pick('空氣變薄好喘，怎麼辦？', '放慢、深呼吸', [['放慢、深呼吸'], ['跑快一點', '那會更喘、更缺氧']], () => { lit.add(3); k.pick('故意深呼吸，是誰控制的？', '大腦', [['大腦'], ['腦幹', '自動變喘才是腦幹管的']], () => k.win('對！登山要守住四種恆定')); }); }); }, () => ok >= 0 || step >= Q.length ? [] : G.map(g => [g[1] * PX, g[2] * PX]));
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; x.drawImage(I.gear, 0, 0, W, H);
        G.forEach((g, i) => { const px = g[1] * PX, py = g[2] * PX; if(i === ok) ring(x, px, py, t, 26); if(i === miss){ x.strokeStyle = '#d8402c'; x.lineWidth = 3; x.beginPath(); x.arc(px, py, 24, 0, 7); x.stroke(); } if(used.has(i)){ dot(x, px + 16, py - 16, 8, '#2f9d5c', '#fff'); x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(px + 12, py - 16); x.lineTo(px + 15, py - 12.5); x.lineTo(px + 20, py - 19.5); x.stroke(); } if(i === ok || i === miss || used.has(i)) { const w = g[0].length * 13 + 12; x.fillStyle = 'rgba(255,255,255,.95)'; rr(x, px - w / 2, py + 14, w, 19, 9.5); x.fill(); txt(x, g[0], px, py + 24, 12.5); } });
        B.forEach((n, i) => { const g = lit.has(i), px = 6 + i * 0, py = 32 + i * 25; x.fillStyle = g ? '#2f9d5c' : 'rgba(255,255,255,.85)'; rr(x, px, py, 38, 20, 10); x.fill(); txt(x, n, px + 19, py + 10.5, 12, g ? '#fff' : '#8a7a68'); });
      });
    } },

    /* 五大系統：一站一站接力 */
    'g7_k63-5': { q: '吃一口飯，全身誰在忙？', wide: true, start(k){
      const I = k.images('g7-6', ['body']), HT = [510, 262], N = [['消化系統', 56, 150, 500, 440, '#a86a00'], ['呼吸系統', 56, 62, 452, 250, '#c0506a'], ['心血管系統', 282, 74, 512, 268, '#c0302a'], ['泌尿系統', 284, 136, 541, 385, '#3f7a52'], ['協調系統', 284, 22, 510, 58, '#6b52a8']];
      const LIMB = [[HT, [540, 200], [612, 250], [640, 420], [668, 500]], [HT, [470, 200], [388, 250], [360, 420], [332, 500]], [HT, [500, 150], [500, 60]], [HT, [500, 380], [440, 470], [440, 570]], [HT, [500, 380], [560, 470], [560, 570]]], back = L => [...L].reverse();
      const Q = [['飯裡的養分，誰吸收？', 0, '小腸把養分送進血液', [[[[500, 440], [500, 350], HT], '#f2a71b']]], ['細胞還要氧氣，誰負責？', 1, '肺把氧氣送進血液', [[[[500, 100], [500, 190], [455, 250], HT], '#2f7de0'], [[[500, 100], [500, 190], [548, 250], HT], '#2f7de0']]], ['誰把它們送到全身？', 2, '心臟把血液送到全身', LIMB.flatMap(L => [[L, '#f2a71b'], [L, '#2f7de0', .5]])], ['細胞的二氧化碳，誰排出？', 1, '血液送到肺，再呼出去', LIMB.slice(0, 2).map(L => [[...back(L), [455, 250], [500, 190], [500, 100], [500, 90]], '#6b6460'])], ['尿素和多的水，誰排出？', 3, '腎臟濾出來，變成尿', [[[HT, [500, 330], [458, 385], [478, 420], [500, 483]], '#ffd21f'], [[HT, [505, 330], [541, 385], [522, 420], [500, 483]], '#ffd21f']]], ['誰在指揮大家合作？', 4, '腦和激素一起協調', null]];
      let step = 0, on = false, bad = -1, t = 0; const done = new Set(), ask = () => k.say(Q[step][0]); ask();
      k.tap((px, py) => { if(on || step >= 6) return; let h = -1, b = 26; N.forEach((n, i) => { const d = Math.min(Math.hypot(Math.max(0, Math.abs(px - n[1]) - 34), py - n[2]), Math.hypot(px - n[3] * PX, py - n[4] * PX) + 4); if(d < b){ b = d; h = i; } }); if(h < 0) return;
        if(h !== Q[step][1]){ bad = h; return k.say('不是' + N[h][0] + '，再想想', 'no'); } bad = -1; on = true; t = 0; done.add(h); k.say(Q[step][2], 'ok');
        k.later(3600, () => { step++; on = false; if(step < 6) return ask(); k.pick('細胞在哪裡用養分產生能量？', '粒線體', [['粒線體'], ['細胞核', '細胞核存放遺傳物質']], () => k.win('對！五大系統一起合作')); }); }, () => on || step >= 6 ? [] : N.map(tag));
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; x.drawImage(I.body, 0, 0, W, H);
        if(on){ const n = N[Q[step][1]]; ring(x, n[3] * PX, n[4] * PX, t, 14); const F = Q[step][3]; if(F) F.forEach(([L, c, o]) => { for(let i = 0; i < 4; i++){ const u = t / 1.9 + (o || 0) * .25 - i * .25; if(u < 0) continue; const w = u % 1; bead(x, along(L, w), c, 3, Math.min(w, 1 - w) * 7); } }); else [[452, 250], [512, 268], [500, 440], [458, 385], [541, 385]].forEach((p, i) => spark(x, along([[500, 58], [500, 190], p], (t / 1.3 + i * .2) % 1))); }
        N.forEach((n, i) => { label(x, n[0], n[1], n[2], n[3] * PX, n[4] * PX); const c = i === bad ? '#d8402c' : done.has(i) ? '#2f9d5c' : ''; if(c){ const w = n[0].length * 13 + 20; x.strokeStyle = c; x.lineWidth = 2; rr(x, n[1] - w / 2, n[2] - 12, w, 24, 12); x.stroke(); } });
        x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, 8, 8, 36, 19, 9.5); x.fill(); txt(x, Math.min(6, step + 1) + '/6', 26, 18, 12);
      });
    } },

    /* 周圍神經系統：分出中樞和周圍，再看訊息怎麼跑 */
    'g7_k52-3': { q: '身體的訊息，怎麼傳到腦？', wide: true, start(k){
      const I = k.images('g7-5', ['nerves']), CN = [499, 160], PN = [574, 234], ARM = [[407, 303], [433, 218], [456, 140], [499, 120], [499, 79], [499, 50]]; let step = 0, t = 0;
      const ASK = ['點出中樞神經：腦或脊髓', '點出周圍神經：藍色的神經']; k.say(ASK[0]);
      k.tap((px, py) => {
        if(step > 1) return; const x = px / PX, y = py / PX, dx = Math.abs(x - CN[0]); if(dx > 130 || y < 20 || y > 540) return;
        const mid = (y < 90 && dx < 34) || (y >= 90 && y < 220 && dx < 13);
        if(step === 0){ if(mid){ step = 1; k.say(ASK[1]); } else { k.say('那是周圍神經，再往中間找', 'no'); k.later(1600, () => { if(!step) k.say(ASK[0]); }); } }
        else if(!mid){ step = 2; t = 0; k.say('看手的訊息，一路傳到腦', 'ok');
          k.later(4500, () => k.pick('周圍神經負責做什麼？', '傳遞訊息', [['發出命令', '發命令的是腦和脊髓'], ['傳遞訊息']], () => { k.say('對！它像身體的電線', 'ok'); k.buttons([]);
            k.later(1700, () => k.pick('從腦發出的神經有幾對？', '12 對', [['12 對'], ['31 對', '31 對是脊髓發出的脊神經']], () => k.win('對！腦 12 對，脊髓 31 對'))); })); }
      });
      k.draw((x, dt) => {
        if(!k.ready(I)) return; t += dt; const z = 1.18; x.save(); x.translate(W / 2 - CN[0] * PX * z, 0); x.scale(z, z); x.drawImage(I.nerves, 0, 0, W, H);
        if(step >= 2) for(let i = 0; i < 3; i++){ const u = t / 2.6 - i / 3; if(u > 0) spark(x, along(ARM, u % 1)); } x.restore();
        const at = p => [W / 2 + (p[0] - CN[0]) * PX * z, p[1] * PX * z];
        if(step < 1) ring(x, ...at(CN), t, 9); if(step < 2) ring(x, ...at(PN), t + 1, 9);
        if(step > 0) label(x, '中樞神經', 62, 46, ...at(CN)); if(step > 1) label(x, '周圍神經', 280, 70, ...at(PN));
      });
    } },

    /* 滲透作用：在蘿蔔上撒鹽。底圖在 kw-art/osmosis/（bean 用 Antigravity 畫的），鹽、水和變形由程式做 */
    'g7_k23-3': { q: '蘿蔔撒鹽，為什麼變軟？', wide: true, start(k){
      const I = k.images('osmosis', ['before', 'after', 'tissue', 'wall', 'body']);
      const U = W / 1000, X = v => (v - 100) * U, Y = v => (v - 57) * U; // 圖上座標（1200 寬）換成畫面座標
      const NEED = 80, sag = v => 46 * Math.max(0, 1 - Math.pow((v - 600) / 352, 2));
      let stage = 'salt', t = 0, melt = 0, finger = null, auto = 0, due = 0; const grains = [];
      const cx = 170, cy = 98, S = 74 / 267; // 細胞在畫面上的大小
      let size = 1, asked = false; const drops = [], cubes = [];
      const rim = (a, r) => { const q = Math.PI / 4; let m = ((a + q / 2) % q + q) % q - q / 2; return r / Math.cos(m); }; // 八角形邊界

      k.say('用手指在蘿蔔上撒鹽');
      k.buttons([['🧂 幫我撒', () => { auto = 1; }]]);
      k.pointer((px, py, down) => { finger = stage === 'salt' && down ? { x: px, y: py } : null; }, () => stage === 'salt' ? [[X(370), Y(262)], [X(830), Y(262)], [X(370), Y(262)]] : null);
      function sprinkle(px, py){
        const gx = px / U + 100 + rnd(-34, 34), on = gx > 262 && gx < 938;
        const gy = on ? rnd(248, 292) : rnd(410, 455);
        if(gx < 200 || gx > 1000) return;
        grains.push({ x: gx, y: Math.min(py / U + 57 - 60, gy - 90), to: gy, on, v: 0, r: rnd(3.4, 6.2), a: rnd(0, 1.5) });
      }
      function cube(x, px, py, r, a, al, soft){
        x.save(); x.globalAlpha = al; x.translate(px, py); x.rotate(a);
        if(!soft){ x.fillStyle = 'rgba(90,75,50,.28)'; x.fillRect(-r + r * .35, -r + r * .55, r * 2, r * 2); }
        x.fillStyle = '#ffffff'; x.fillRect(-r, -r, r * 2, r * 2);
        x.fillStyle = '#dfe6e8'; x.fillRect(-r, r * .25, r * 2, r * .75); x.fillStyle = '#c9d3d6'; x.fillRect(r * .4, -r, r * .6, r * 2);
        x.restore();
      }
      function drop(x, px, py, r){
        const g = x.createRadialGradient(px - r * .35, py - r * .4, r * .1, px, py, r);
        g.addColorStop(0, '#e9f8ff'); g.addColorStop(.35, '#5db4ea'); g.addColorStop(1, '#1a6fb0');
        x.beginPath(); x.arc(px, py, r, 0, 7); x.fillStyle = g; x.fill();
      }
      // 把蘿蔔那一帶往下彎：盤子不動，只移動中間一條
      const pad = document.createElement('canvas'), pc = pad.getContext('2d');
      function bent(x, im, off, alpha){
        const f = im.width / 1000, st = 5, h = im.height / im.width * W; // 圖的 1200 個像素對應 1000 個座標單位，5 單位剛好是 6 像素
        if(Math.abs(off) < .01){ x.globalAlpha = alpha; x.drawImage(im, 0, 0, W, h); x.globalAlpha = 1; return; }
        if(pad.width !== im.width){ pad.width = im.width; pad.height = im.height; }
        pc.drawImage(im, 0, 0);
        for(let v = 240; v < 965; v += st){
          const d = off * sag(v + st / 2); if(Math.abs(d) < .2) continue;
          const up = off < 0 ? sag(v + st / 2) : 0; // 第 2 張圖本來就彎了，要從彎的位置拉回來
          const seg = (y1, y2, d1, d2) => pc.drawImage(im, (v - 100) * f, (y1 - 57) * f, st * f, (y2 - y1) * f, (v - 100) * f, (y1 + d1 - 57) * f, st * f, (y2 + d2 - y1 - d1) * f + 1);
          seg(180, 236 + up, 0, d); seg(236 + up, 376 + up, d, d); seg(376 + up, 500, d, 0);
        }
        x.globalAlpha = alpha; x.drawImage(pad, 0, 0, W, h); x.globalAlpha = 1;
      }
      function dish(x, dt){
        if(stage === 'salt'){
          due += dt * 34;
          const at = finger || (auto ? { x: X(290 + (auto += dt * 420) % 640), y: 60 } : null);
          while(due > 1){ due--; if(at) sprinkle(at.x, at.y); }
          if(grains.filter(g => g.on && g.y >= g.to).length >= NEED){ stage = 'melt'; finger = null; k.pointer(null); k.buttons([]); k.say('等一下，看蘿蔔的變化'); }
        }
        if(stage === 'melt'){ melt = Math.min(1, melt + dt / 5);
          if(melt === 1){ stage = 'ready'; k.say('蘿蔔軟了，還跑出水來！'); k.buttons([['🔍 放大看細胞', () => { stage = 'zoom'; t = 0; k.buttons([]); k.say('蘿蔔裡面有很多細胞'); }]]); } }
        const u = melt * melt * (3 - 2 * melt), mix = clamp((melt - .15) / .7, 0, 1);
        bent(x, I.before, u, 1); if(mix > 0) bent(x, I.after, u - 1, mix);
        grains.forEach(g => {
          if(g.y < g.to){ g.v += 1500 * dt; g.y = Math.min(g.to, g.y + g.v * dt); }
          const al = g.on ? 1 - clamp((melt - .35) / .5, 0, 1) : 1 - clamp((melt - .1) / .5, 0, 1);
          if(al > 0) cube(x, X(g.x), Y(g.y + (g.on && g.y >= g.to ? u * sag(g.x) : 0)), g.r * U, g.a, al);
        });
      }
      function cell(x, dt){
        t += dt;
        const alone = clamp((t - 2) / 1.2, 0, 1), salty = t > 4;
        const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f0f5f4'); g.addColorStop(1, '#cfe0e3');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        if(alone < 1){ x.globalAlpha = 1 - alone; x.drawImage(I.tissue, 0, 0, W, W * I.tissue.height / I.tissue.width); x.globalAlpha = 1; }
        if(!drops.length){
          for(let i = 0; i < 46; i++){ const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * 52, p = mote(cx + Math.cos(a) * r, cy + Math.sin(a) * r, rnd(26, 44)); p.in = true; drops.push(p); }
          for(let i = 0; i < 6; i++){ const p = mote(i % 2 ? rnd(8, 80) : rnd(262, 332), rnd(10, 186), rnd(26, 44)); p.in = false; drops.push(p); }
          for(let i = 0; i < 30; i++){ const left = i % 2; cubes.push({ x: left ? rnd(8, 84) : rnd(256, 332), y: 10 + (i * 37 % 176), r: rnd(2.6, 3.8), a: rnd(0, 1.5), d: rnd(0, .9), w: rnd(0, 6) }); }
        }
        if(alone > 0){
          const d = 560 * S; x.globalAlpha = alone;
          x.save(); x.shadowColor = 'rgba(70,80,70,.35)'; x.shadowBlur = 18; x.shadowOffsetY = 8; x.drawImage(I.wall, cx - 281 * S, cy - 281 * S, d, d); x.restore();
          let n = 0; drops.forEach(p => { if(p.in) n++; });
          const goal = salty ? .72 + .28 * clamp((n - 14) / 32, 0, 1) : 1; size += (goal - size) * Math.min(1, dt * 1.6);
          x.save(); x.translate(cx, cy); x.scale(size, size * (1 + Math.sin(t * 1.7) * .006)); x.shadowColor = 'rgba(60,60,50,' + (1 - size) * 1.6 + ')'; x.shadowBlur = 8;
          x.drawImage(I.body, -281 * S, -281 * S, d, d); x.restore(); x.globalAlpha = 1;
          const edge = 66 * size;
          drops.forEach(p => {
            drift(p, dt); box(p, 6, 6, W - 6, H - 6);
            const a = Math.atan2(p.y - cy, p.x - cx), r = Math.hypot(p.x - cx, p.y - cy), e = rim(a, edge);
            const put = (q, out, turn) => { p.x = cx + Math.cos(a) * q; p.y = cy + Math.sin(a) * q; if(turn){ const b = a + rnd(-1, 1) + (out ? 0 : Math.PI); p.dx = Math.cos(b); p.dy = Math.sin(b); } };
            // 水兩個方向都能過，鹽多的那邊拿走得比較多
            if(p.in && r > e - 3){ if(Math.random() < (salty ? .8 : .1)){ p.in = false; put(e + 4, 1); } else put(e - 4, 0, 1); }
            else if(!p.in && r < e + 3){ if(Math.random() < (salty ? .22 : .5)){ p.in = true; put(e - 4, 0); } else put(e + 4, 1, 1); }
          });
          x.globalAlpha = alone; drops.forEach(p => drop(x, p.x, p.y, 3.1)); x.globalAlpha = 1;
          if(salty) cubes.forEach(c => { const q = clamp((t - 4 - c.d) / .8, 0, 1); if(q > 0) cube(x, c.x + Math.sin(t + c.w) * 1.5, c.y * (1 - Math.pow(1 - q, 3)) + Math.cos(t * .8 + c.w) * 1.5, c.r, c.a + t * .1, q, true); });
          if(alone === 1){
            label(x, '細胞壁', 36, 22, cx - 70, cy - 26);
            label(x, '細胞膜', 304, 22, cx + 65 * size, cy - 24 * size);
            label(x, '液胞', 304, 160, cx + 38 * size, cy + 26 * size);
          }
        }
        if(t > 2.2 && t - dt <= 2.2) k.say('拿一個細胞來看，藍點是水');
        if(t > 4 && t - dt <= 4) k.say('外面變鹹了，水往哪邊跑？');
        if(t > 10 && !asked){ asked = true; k.pick('水往哪邊跑得比較多？', '往細胞外', [['往細胞外'], ['往細胞裡', '再看一次，細胞變小了']], () => {
          k.say('水往鹽多的地方跑！', 'ok'); k.buttons([]);
          k.later(1800, () => k.guess('水通過細胞膜，叫做什麼？', '滲透作用', [['消化作用', '消化是把食物分解變小'], ['滲透作用'], ['蒸散作用', '蒸散是葉子散失水氣']]));
        }); }
      }
      k.draw((x, dt) => {
        if(!k.ready(I)) return;
        if(stage === 'zoom'){ // 鏡頭往蘿蔔裡面推進去
          t += dt; const q = clamp(t / 1.1, 0, 1), z = 1 + q * q * 7;
          x.save(); x.translate(X(600), Y(330)); x.scale(z, z); x.translate(-X(600), -Y(330)); dish(x, 0); x.restore();
          x.globalAlpha = clamp((q - .45) / .55, 0, 1); x.drawImage(I.tissue, 0, 0, W, W * I.tissue.height / I.tissue.width); x.globalAlpha = 1;
          if(q === 1){ stage = 'cell'; t = 0; }
        } else if(stage === 'cell') cell(x, dt); else dish(x, dt);
      });
    } },

  };

  /* ---------- 把一張關鍵字卡變成可以玩的 ---------- */
  function run(host, game, onWin){
    const cv = document.createElement('canvas'), say = document.createElement('div'), ctl = document.createElement('div');
    cv.className = 'kwp-stage' + (game.wide ? ' wide' : ''); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', game.q);
    say.className = 'kwp-say'; say.setAttribute('aria-live', 'polite'); ctl.className = 'kwp-ctl';
    host.replaceChildren(cv, say, ctl);
    const x = cv.getContext('2d'); let paint = null, last = 0, stop = false; const timers = [];
    // 提示：hint 是點的位置或拖的路線；手一碰就收起來，wake 之後沒人動才再出現
    let hint = null, wake = 0, shown = 0, from = 0, round = 0, still = false; const rest = ms => { wake = performance.now() + ms; };
    cv.addEventListener('pointerdown', () => { still = true; }); ['pointerup', 'pointercancel'].forEach(e => cv.addEventListener(e, () => { still = false; rest(2600); })); ['input', 'click'].forEach(e => ctl.addEventListener(e, () => rest(3200)));
    const k = {
      won: false,
      say(m, cls){ say.textContent = m; say.className = 'kwp-say' + (cls ? ' ' + cls : ''); },
      buttons(list){ ctl.replaceChildren(...list.map(([label, fn, press]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = e => { if(!press || !e.detail) fn(b); }; if(press) b.onpointerdown = () => fn(b); return b; })); if(list.length && !list.some(q => q[2])) tip(ctl, 'press'); rest(1100); },
      mark(i){ [...ctl.children].forEach((b, n) => b.classList.toggle('on', n === i)); },
      later(ms, fn){ timers.push(setTimeout(() => { if(!stop && !k.won) fn(); }, ms)); },
      draw(fn){ paint = fn; },
      pick(q, ans, opts, right){ k.say(q); k.buttons(opts.map(([o, why]) => [o, b => { if(k.won) return; if(o === ans) right(); else { b.classList.add('off'); b.disabled = true; k.say(why, 'no'); } }])); },
      guess(q, ans, opts){ k.pick(q, ans, opts, () => k.win('答對了！')); },
      // 選到這些答案不算錯，而是重做一次
      retry(names, why, again){ [...ctl.children].forEach(b => { if(names.includes(b.textContent)) b.onclick = () => { k.say(why, 'no'); k.buttons([]); k.later(1600, again); }; }); },
      // 載入 kw-art/<資料夾>/ 裡的圖；全部好了 ok 才是 true
      images(dir, names){
        const set = { ok: false }; let left = names.length;
        names.forEach(n => { const im = new Image(); im.onload = () => { if(!--left) set.ok = true; }; im.onerror = () => { set.bad = true; }; im.src = ART + dir + '/' + n + '.webp'; set[n] = im; });
        return set;
      },
      ready(set){ if(!set.ok) txt(x, set.bad ? '圖片載入失敗，請重新整理' : '圖片載入中…', W / 2, H / 2, 15); return set.ok; },
      down(fn){ cv.onpointerdown = () => { if(!k.won) fn(); }; }, // 一按就算，用在計時
      // spots：可以點的位置（陣列，或每次回傳陣列的函式），沒給就用 ring 畫的圈
      tap(fn, spots){ const off = String(fn).replace(/\s/g, '') === '()=>{}'; hint = off ? null : { tap: spots || (() => RINGS) }; rest(1100); cv.style.cursor = 'pointer'; cv.onclick = e => { const b = cv.getBoundingClientRect(); if(!k.won) fn((e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H); }; },
      slider(ends, value, fn){
        const w = document.createElement('label'), a = document.createElement('span'), b = document.createElement('span'), i = document.createElement('input');
        w.className = 'kwp-range'; a.textContent = ends[0]; b.textContent = ends[1]; i.type = 'range'; i.min = 0; i.max = 100; i.value = value; i.setAttribute('aria-label', ends.join('到')); i.oninput = () => fn(+i.value);
        w.append(a, i, b); ctl.replaceChildren(w); tip(w, 'slide'); rest(700);
      },
      // 手指或滑鼠在圖上滑動；傳 null 就把滑動還給頁面捲動
      // path：示範拖動的路線（函式，傳入第幾次示範，回傳折線）
      pointer(fn, path){
        hint = fn && path ? { drag: path } : null; rest(900);
        cv.style.touchAction = fn ? 'none' : ''; cv.style.cursor = fn ? 'pointer' : '';
        let on = false; const at = (e, d) => { const b = cv.getBoundingClientRect(); fn((e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H, d); };
        cv.onpointerdown = fn && (e => { on = true; cv.setPointerCapture(e.pointerId); at(e, true); });
        cv.onpointermove = fn && (e => { if(on) at(e, true); });
        cv.onpointerup = cv.onpointercancel = fn && (e => { on = false; at(e, false); });
      },
      win(m){ if(k.won) return; k.won = true; k.say(m, 'ok'); k.buttons([['↻ 再玩一次', () => { end(); run(host, game, onWin); }]]); onWin(); }
    };
    function tip(host, kind){ const t = document.createElement('span'); t.className = 'kwp-tip ' + kind; t.innerHTML = SVG; host.append(t); }
    // 按鈕、拉桿的手是網頁元素：只有一個按鈕時手點它，很多個時只讓按鈕閃
    function tipShow(on, busy){
      const t = ctl.querySelector('.kwp-tip'), i = ctl.querySelector('input'), b = [...ctl.querySelectorAll('button')].filter(q => !q.disabled); on = on && !!t && (!!i || b.length > 0);
      if(on && !ctl.classList.contains('hint')){
        if(i){ const r = i.offsetWidth - 16, v = i.value / 100; t.style.left = i.offsetLeft + 8 + r * v + 'px'; t.style.setProperty('--go', (v < .5 ? 1 : -1) * r * .42 + 'px'); }
        else { t.hidden = busy || b.length > 1; t.style.left = b[0].offsetLeft + b[0].offsetWidth * .8 + 'px'; t.style.top = b[0].offsetTop + b[0].offsetHeight * .5 + 'px'; }
      }
      ctl.classList.toggle('hint', on);
    }
    function guide(now){
      const on = now > wake && !still && !k.won; let p = null;
      if(hint && hint.tap){ p = typeof hint.tap === 'function' ? hint.tap() || RINGS : hint.tap; if(!p.length) p = null; } else if(hint) p = hint.drag(round);
      tipShow(on, !!p); if(!on || !p){ shown = 0; return; }
      if(!shown){ shown = now; from = Math.floor(rnd(0, 99)); }
      const s = (now - shown) / 1000; x.lineCap = 'butt'; if(hint.tap) showTap(x, p, s, from); else { const n = Math.floor(s / 2.5); if(n !== round){ round = n; p = hint.drag(n) || p; } showDrag(x, p, s); }
    }
    function end(){ stop = true; timers.forEach(clearTimeout); }
    function frame(now){
      if(stop || !cv.isConnected) return;
      requestAnimationFrame(frame);
      const b = cv.getBoundingClientRect(); // 沒打開或捲出畫面時不畫，省電
      if(!b.width || b.bottom < 0 || b.top > innerHeight || b.left >= innerWidth){ last = now; return; }
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(b.width * dpr);
      if(cv.width !== w){ cv.width = w; cv.height = Math.round(w * H / W); }
      const dt = Math.min((now - (last || now)) / 1000, .05); last = now;
      x.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0); x.clearRect(0, 0, W, H); x.lineCap = 'butt'; RINGS = [];
      if(paint) paint(x, dt); guide(now);
    }
    game.start(k); requestAnimationFrame(frame);
  }

  window.KW_PLAY = {
    // 其他檔案的關鍵字從這裡加進來（九上：kw-play-g9.js），make 會拿到畫圖小工具
    add: make => Object.assign(GAMES, make({ W, H, PX, INK, clamp, rnd, dot, rr, txt, arrow, label, ring, along })),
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
