/**
 * room3d/textures.js｜寫實材質：磚、夯土、木頭、石板、泥地
 * 全部用程式算出來（顏色圖＋凹凸圖），不下載圖片，也沒有版權問題。
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const T = global.THREE;
  const N = 512;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // 可以無縫重複的雜訊；fx、fy 是橫向與直向的粗細
  function noise(fx, fy, oct) {
    const out = new Float32Array(N * N);
    let amp = 1;
    let sum = 0;
    for (let o = 0; o < oct; o += 1) {
      const gx = fx << o;
      const gy = fy << o;
      if (gx > N || gy > N) break;
      const g = Float32Array.from({ length: gx * gy }, rnd);
      const xs = Array.from({ length: N }, (_, x) => { const f = (x / N) * gx; const i = Math.floor(f); const t = f - i; return [i, (i + 1) % gx, t * t * (3 - 2 * t)]; });
      for (let y = 0; y < N; y += 1) {
        const f = (y / N) * gy;
        const j = Math.floor(f);
        let v = f - j;
        v = v * v * (3 - 2 * v);
        const a = j * gx;
        const b = ((j + 1) % gy) * gx;
        for (let x = 0; x < N; x += 1) {
          const [i, k, u] = xs[x];
          const p = g[a + i] + (g[a + k] - g[a + i]) * u;
          const q = g[b + i] + (g[b + k] - g[b + i]) * u;
          out[y * N + x] += (p + (q - p) * v) * amp;
        }
      }
      sum += amp;
      amp *= 0.55;
    }
    for (let i = 0; i < out.length; i += 1) out[i] /= sum;
    return out;
  }
  const canvasTex = (data, srgb) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = N;
    cv.getContext("2d").putImageData(new ImageData(data, N, N), 0, 0);
    const t = new T.CanvasTexture(cv);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  /** pixel(i, x, y) 回傳 [r, g, b, 高度]（0–1） */
  function bake(pixel, bump) {
    const col = new Uint8ClampedArray(N * N * 4);
    const h = new Float32Array(N * N);
    for (let y = 0, i = 0; y < N; y += 1) for (let x = 0; x < N; x += 1, i += 1) {
      const p = pixel(i, x, y);
      col[i * 4] = p[0] * 255; col[i * 4 + 1] = p[1] * 255; col[i * 4 + 2] = p[2] * 255; col[i * 4 + 3] = 255;
      h[i] = p[3];
    }
    const nor = new Uint8ClampedArray(N * N * 4);
    for (let y = 0, i = 0; y < N; y += 1) for (let x = 0; x < N; x += 1, i += 1) {
      const dx = (h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)]) * bump;
      const dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * bump;
      const l = 1 / Math.hypot(dx, dy, 1);
      nor[i * 4] = (0.5 - dx * l * 0.5) * 255; nor[i * 4 + 1] = (0.5 + dy * l * 0.5) * 255; nor[i * 4 + 2] = (0.5 + l * 0.5) * 255; nor[i * 4 + 3] = 255;
    }
    return { map: canvasTex(col, true), normalMap: canvasTex(nor, false) };
  }
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // 一格一格的磚或石板：回傳離縫的距離與這一塊的亂數
  function blocks(cols, rows, shift, gap, wob) {
    const tone = Float32Array.from({ length: cols * rows }, rnd);
    return (x, y, i) => {
      const w = (wob[i] - 0.5) * 9;
      const fy = (((y + w + N) % N) / N) * rows;
      const r = Math.floor(fy) % rows;
      const fx = ((((x + w + N) % N) / N) * cols + (r % 2) * shift) % cols;
      const c = Math.floor(fx);
      const ex = Math.min(fx - c, 1 - fx + c) * (N / cols);
      const ey = Math.min(fy - Math.floor(fy), 1 - fy + Math.floor(fy)) * (N / rows);
      return [step(gap * 0.4, gap * 1.6, Math.min(ex, ey)), tone[r * cols + c]];
    };
  }

  SH.makeTextures = function () {
    const soft = noise(4, 4, 6);
    const fine = noise(32, 32, 4);
    const streak = noise(16, 3, 5);
    const grain = noise(3, 48, 4);
    const ring = noise(2, 10, 5);
    const band = noise(3, 14, 5);
    const crackA = noise(5, 6, 5);

    const brickAt = blocks(4, 12, 0.5, 2.6, soft);
    const brick = bake((i, x, y) => {
      const [b, t] = brickAt(x, y, i);
      let c = mix([0.5, 0.45, 0.36], [0.7, 0.61, 0.47], t * 0.65 + fine[i] * 0.45);
      c = mix(c, [0.36, 0.33, 0.27], step(0.52, 0.75, streak[i]) * 0.55);
      c = mix([0.33, 0.29, 0.23], c, b);
      return [c[0], c[1], c[2], b * 0.75 + fine[i] * 0.3 + t * 0.08];
    }, 3.2);

    const earth = bake((i, x, y) => {
      const crack = (1 - step(0.001, 0.007, Math.abs(crackA[i] - 0.5))) * step(0.5, 0.62, soft[i]);
      const seam = 1 - step(0.02, 0.09, Math.abs((((y / N) * 12 + (soft[i] - 0.5) * 1.1 + 12) % 1) - 0.5));
      const lay = step(0.35, 0.65, band[i]);
      let c = mix([0.66, 0.47, 0.29], [0.86, 0.67, 0.43], lay * 0.7 + soft[i] * 0.4);
      c = mix(c, [0.45, 0.31, 0.19], step(0.5, 0.78, streak[i]) * 0.5 + fine[i] * 0.12);
      c = mix(c, [0.42, 0.28, 0.17], Math.max(crack * 0.55, seam * 0.4));
      return [c[0], c[1], c[2], lay * 0.35 + soft[i] * 0.5 + fine[i] * 0.3 - crack * 0.25 - seam * 0.3];
    }, 3);

    const wood = bake((i) => {
      const g = grain[i];
      const line = step(0.44, 0.5, Math.abs(((ring[i] * 9) % 1) - 0.5));
      const v = 0.62 + g * 0.42 - line * 0.2 - step(0.62, 0.8, fine[i]) * 0.12;
      return [v, v * 0.95, v * 0.88, g * 0.8 - line * 0.35 + fine[i] * 0.1];
    }, 2);

    const slabAt = blocks(3, 4, 0.5, 3.2, soft);
    const stone = bake((i, x, y) => {
      const [b, t] = slabAt(x, y, i);
      let c = mix([0.5, 0.47, 0.41], [0.68, 0.63, 0.54], t * 0.6 + soft[i] * 0.5);
      c = mix(c, [0.42, 0.37, 0.28], step(0.5, 0.75, crackA[i]) * 0.5 + fine[i] * 0.15);
      c = mix([0.3, 0.26, 0.19], c, b);
      return [c[0], c[1], c[2], b * 0.6 + soft[i] * 0.35 + fine[i] * 0.25];
    }, 2.6);

    const dirt = bake((i) => {
      const peb = step(0.62, 0.72, fine[i]);
      let c = mix([0.44, 0.35, 0.23], [0.65, 0.54, 0.37], soft[i] * 1.1);
      c = mix(c, [0.4, 0.43, 0.2], step(0.52, 0.68, crackA[i]) * 0.65);
      c = mix(c, [0.7, 0.64, 0.52], peb * 0.35);
      return [c[0], c[1], c[2], soft[i] * 0.5 + peb * 0.5];
    }, 2.6);

    const plain = bake((i) => { const v = 0.88 + fine[i] * 0.12 - step(0.55, 0.8, soft[i]) * 0.08; return [v, v, v, fine[i] * 0.4 + soft[i] * 0.2]; }, 0.9);
    return { brick, earth, wood, stone, dirt, plain };
  };
})(window);
