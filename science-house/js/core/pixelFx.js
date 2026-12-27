/**
 * pixelFx.js｜平面大廳的像素燈光：招牌跑馬燈泡。全部用程式畫，沒有外部素材。
 * 只畫在 2D 畫布上，不影響點擊。裝置設定「減少動態效果」時，燈直接亮著不閃。
 * （通關煙火用的是 ../play/battle-fx/fx.js，由 labModal.js 呼叫）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const calm = global.matchMedia ? global.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  const U = 1.5; // 一格像素的邊長（世界座標）

  /** 以 (x, y) 為中心，畫 w×h 格的像素方塊 */
  function block(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x - (w * U) / 2, y - (h * U) / 2, w * U, h * U);
  }

  /** 剛走進來時的開燈順序：閃兩下才穩定亮起（t = 這盞燈通電後的秒數） */
  function power(t) {
    if (calm.matches) return 1;
    if (t < 0) return 0;
    return t < 0.12 || (t >= 0.3 && t < 0.42) || t >= 0.6 ? 1 : 0.15;
  }

  /** 沿著招牌邊框排一圈燈泡，每三顆一組輪流亮。t = 進入畫面後的秒數 */
  function marquee(ctx, r, t, colors) {
    const on = power(t);
    const loop = 2 * (r.w + r.h);
    const n = Math.round(loop / 14 / 3) * 3; // 3 的倍數，接縫處才不會連亮兩顆
    const step = calm.matches ? -1 : Math.floor(t * 2.2);
    for (let i = 0; i < n; i++) {
      let d = (i / n) * loop;
      let x;
      let y;
      if (d < r.w) { x = r.x + d; y = r.y; }
      else if ((d -= r.w) < r.h) { x = r.x + r.w; y = r.y + d; }
      else if ((d -= r.h) < r.w) { x = r.x + r.w - d; y = r.y + r.h; }
      else { x = r.x; y = r.y + r.h - (d - r.w); }
      const lit = on === 1 && (step < 0 || (i - (step % 3) + 3) % 3 === 0);
      const color = colors[i % colors.length];
      if (lit) {
        ctx.globalAlpha = 0.6;
        block(ctx, color, x, y, 8, 4);
        block(ctx, color, x, y, 4, 8);
        block(ctx, color, x, y, 6, 6);
        ctx.globalAlpha = 1;
      }
      const rim = lit ? color : "#3a2c1c";
      block(ctx, rim, x, y, 4, 2);
      block(ctx, rim, x, y, 2, 4);
      block(ctx, lit ? "#fffbe0" : "#a87a2c", x, y, 2, 2);
    }
  }

  SH.PixelFx = { marquee };
})(window);
