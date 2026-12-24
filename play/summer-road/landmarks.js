/* 八上夏季紙藝公路｜25 個站點的紙模型，加上海邊與夏日祭典的布景。
   引擎（index.html）建好公路後會呼叫 SUMMER_LANDMARKS.stations(api) 和 .scenery(api)。 */
(function(){
  'use strict';
  const SUN = 0xffd84a, RED = 0xe8553d, BLUE = 0x3d9be0, SEA = 0x4fc3d9, WHITE = 0xfffaf0, WOOD = 0xa9713f,
        DARK = 0x4a3426, GREEN = 0x4fae62, PINK = 0xf58fb0, PURPLE = 0x8f79d6, ORANGE = 0xf59a3c, GREY = 0x9aa7b0;

  function kit(api){
    const T = api.THREE, mat = api.paperMat;
    const lin = c => new T.Color(c).convertSRGBToLinear();
    const put = (g, geo, color, x, y, z, opt) => {
      opt = opt || {};
      const m = new T.Mesh(geo, opt.mat || mat(color, opt.m));
      m.position.set(x || 0, y || 0, z || 0);
      if(opt.r) m.rotation.set(opt.r[0], opt.r[1], opt.r[2]);
      if(opt.s) m.scale.set(opt.s[0], opt.s[1], opt.s[2]);
      m.castShadow = !opt.flat; g.add(m); return m;
    };
    return {
      T, mat,
      box: (g, w, h, d, c, x, y, z, o) => put(g, new T.BoxGeometry(w, h, d), c, x, y, z, o),
      cyl: (g, a, b, h, c, x, y, z, o) => put(g, new T.CylinderGeometry(a, b, h, (o && o.seg) || 10), c, x, y, z, o),
      ball: (g, r, c, x, y, z, o) => put(g, new T.IcosahedronGeometry(r, 1), c, x, y, z, o),
      cone: (g, r, h, c, x, y, z, o) => put(g, new T.ConeGeometry(r, h, (o && o.seg) || 6), c, x, y, z, o),
      ring: (g, r, t, c, x, y, z, o) => put(g, new T.TorusGeometry(r, t, 6, 28, (o && o.arc) || Math.PI * 2), c, x, y, z, o),
      group: (g, x, y, z) => { const n = new T.Group(); n.position.set(x || 0, y || 0, z || 0); g.add(n); return n; },
      glass: (c, a) => new T.MeshStandardMaterial({ color: lin(c), transparent: true, opacity: a || 0.35, roughness: 0.25, side: T.DoubleSide, depthWrite: false }),
      glow: (c) => ({ m: { emissive: lin(c), emissiveIntensity: 0.55 }, flat: true }),
      // 兩點之間的光線／桿子
      ray: (g, a, b, w, c) => {
        const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A);
        const m = new T.Mesh(new T.BoxGeometry(w, w, d.length()), new T.MeshBasicMaterial({ color: lin(c) }));
        m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d.normalize());
        m.userData.noEdge = true; g.add(m); return m;
      }
    };
  }

  // 每個函式：g 是站點底座群組（底座頂面約 y=0.56，鏡頭從 -z 方向看過來）；回傳 (dt, 累計秒數) 動畫
  const BUILD = {
    'g8-ch1': [
      (g, k) => { // 天平
        k.cyl(g, 0.75, 0.95, 0.25, WOOD, 0, 0.7, 0); k.cyl(g, 0.12, 0.16, 2.3, WOOD, 0, 1.9, 0); k.ball(g, 0.2, SUN, 0, 3.15, 0);
        const beam = k.group(g, 0, 3, 0); k.box(beam, 3.6, 0.14, 0.2, SUN, 0, 0, 0);
        const pans = [-1.6, 1.6].map(x => { const p = k.group(g, x, 2, 0); k.box(p, 0.05, 1, 0.05, DARK, 0, 0.5, 0); k.cyl(p, 0.7, 0.55, 0.14, BLUE, 0, 0, 0); return p; });
        k.box(pans[0], 0.55, 0.5, 0.5, RED, 0, 0.32, 0); k.cyl(pans[1], 0.24, 0.28, 0.5, GREY, 0, 0.32, 0);
        return (dt, t) => { const a = Math.sin(t * 1.4) * 0.13; beam.rotation.z = a; pans[0].position.y = 2 - Math.sin(a) * 1.6; pans[1].position.y = 2 + Math.sin(a) * 1.6; };
      },
      (g, k) => { // 直尺與放大鏡
        k.box(g, 4, 1, 0.16, SUN, 0, 1.25, 0.25);
        for(let i = 0; i <= 20; i++) k.box(g, 0.05, i % 5 ? 0.28 : 0.5, 0.04, DARK, -1.9 + i * 0.19, 1.74 - (i % 5 ? 0.14 : 0.25), 0.14, { flat: 1 });
        const m = k.group(g, 0, 1.9, -0.35); k.ring(m, 0.68, 0.11, RED, 0, 0, 0); k.cyl(m, 0.64, 0.64, 0.04, 0, 0, 0, 0, { mat: k.glass(0xbfeaff, 0.45), r: [Math.PI / 2, 0, 0], seg: 24, flat: 1 });
        k.box(m, 0.2, 1, 0.2, WOOD, 0.75, -0.85, 0, { r: [0, 0, 0.72] });
        return (dt, t) => { m.position.x = Math.sin(t * 0.8) * 1.25; };
      },
      (g, k) => { // 量筒排水法
        k.cyl(g, 1.1, 1.2, 0.18, WHITE, 0, 0.68, 0); const w = k.cyl(g, 0.72, 0.72, 1, SEA, 0, 0.8, 0, { mat: k.glass(0x35b4e6, 0.8), seg: 18, flat: 1 });
        k.cyl(g, 0.8, 0.8, 3, 0, 0, 2.25, 0, { mat: k.glass(0xe8f8ff, 0.28), seg: 18, flat: 1 });
        for(let i = 0; i < 8; i++) k.box(g, i % 2 ? 0.3 : 0.5, 0.05, 0.05, DARK, 0, 1.1 + i * 0.32, -0.8, { flat: 1 });
        const s = k.ball(g, 0.42, GREY, 0, 3, 0); k.box(s, 0.04, 2, 0.04, WHITE, 0, 1.2, 0, { flat: 1 });
        return (dt, t) => { const u = 0.5 + 0.5 * Math.sin(t * 1.1); s.position.y = 1.35 + u * 2.6; const h = 1.35 + (s.position.y < 2.4 ? 0.4 : Math.max(0, 0.4 - (s.position.y - 2.4) * 0.6)); w.scale.y = h; w.position.y = 0.78 + h / 2; };
      }],
    'g8-ch2': [
      (g, k) => { // 三態粒子
        const all = [];
        [[1.5, 0x8fd3f5, 0], [0, BLUE, 1], [-1.5, PINK, 2]].forEach(([x, c, kind]) => {
          k.cyl(g, 0.62, 0.62, 1.9, 0, x, 1.55, 0, { mat: k.glass(0xe8f8ff, 0.25), seg: 16, flat: 1 }); k.cyl(g, 0.68, 0.68, 0.12, WHITE, x, 0.62, 0);
          for(let i = 0; i < 9; i++){ const n = kind === 2 ? i % 5 : i; const b = k.ball(g, 0.16, c, x + ((n % 3) - 1) * 0.32, 0.9 + Math.floor(n / 3) * (kind === 2 ? 0.7 : 0.33), ((n * 7) % 3 - 1) * 0.12); all.push([b, b.position.clone(), kind, i, x]); }
        });
        return (dt, t) => all.forEach(([b, p, kd, i, x]) => { const a = [0.02, 0.1, 0.34][kd], f = [9, 3, 2.2][kd]; b.position.set(x + Math.max(-0.42, Math.min(0.42, p.x - x + Math.sin(t * f + i * 2) * a)), p.y + Math.abs(Math.cos(t * f * 0.8 + i)) * a, p.z); });
      },
      (g, k) => { // 果汁與方糖
        k.cyl(g, 1, 0.75, 2.1, ORANGE, 0, 1.7, 0, { seg: 18 }); k.cyl(g, 1.12, 0.8, 2.6, 0, 0, 1.92, 0, { mat: k.glass(0xf2fbff, 0.16), seg: 18, flat: 1 });
        k.cyl(g, 0.09, 0.09, 3.1, RED, 0.35, 2.7, 0, { r: [0, 0, -0.22] }); k.cyl(g, 0.62, 0.62, 0.12, SUN, -1.02, 3.05, -0.1, { r: [Math.PI / 2, 0, 0], seg: 16 });
        const cubes = [0, 1, 2].map(i => k.box(g, 0.34, 0.34, 0.34, WHITE, -0.2 + i * 0.25, 3, 0));
        return (dt, t) => cubes.forEach((c, i) => { const u = (t * 0.35 + i / 3) % 1; c.position.y = 4.3 - u * 2.6; c.scale.setScalar(u < 0.55 ? 1 : Math.max(0.05, 1 - (u - 0.55) * 2.2)); c.rotation.set(t + i, t * 0.7, 0); });
      },
      (g, k) => { // 過濾
        k.box(g, 0.14, 3.4, 0.14, WOOD, 1.35, 2.2, 0); k.box(g, 1.5, 0.12, 0.14, WOOD, 0.7, 2.75, 0);
        k.cone(g, 0.95, 1.15, WHITE, 0, 3, 0, { r: [Math.PI, 0, 0], seg: 14 }); k.cyl(g, 0.85, 0.85, 0.08, 0xc9a26a, 0, 3.52, 0, { seg: 14 }); k.cyl(g, 0.09, 0.09, 0.6, WHITE, 0, 2.2, 0);
        k.cyl(g, 0.8, 0.8, 1.2, 0, 0, 1.18, 0, { mat: k.glass(0xe8f8ff, 0.3), seg: 16, flat: 1 }); k.cyl(g, 0.74, 0.74, 0.6, 0, 0, 0.9, 0, { mat: k.glass(0x6fd0ee, 0.85), seg: 16, flat: 1 });
        const d = k.ball(g, 0.11, SEA, 0, 2, 0, { flat: 1 });
        return (dt, t) => { const u = (t * 1.1) % 1; d.position.y = 1.9 - u * u * 0.75; };
      }],
    'g8-ch3': [
      (g, k) => { // 高低波
        const b = []; for(let i = 0; i < 13; i++) b.push(k.ball(g, 0.2, i % 4 ? BLUE : SUN, -2.1 + i * 0.35, 2, 0));
        k.box(g, 4.6, 0.12, 0.9, SEA, 0, 0.75, 0); const leaf = k.box(g, 0.6, 0.06, 0.32, GREEN, 0, 2.5, 0);
        return (dt, t) => { b.forEach((m, i) => { m.position.y = 2 + Math.sin(t * 3 + i * 0.75) * 0.62; }); leaf.position.y = b[6].position.y + 0.26; leaf.rotation.z = Math.cos(t * 3 + 4.5) * 0.35; };
      },
      (g, k) => { // 祭典大鼓
        for(const x of [-1, 1]) k.box(g, 0.24, 1.5, 1.2, DARK, x, 1.25, 0, { r: [0, 0, x * -0.3] });
        k.cyl(g, 1.35, 1.35, 1.5, 0xc23b2a, 0, 2.35, 0, { r: [Math.PI / 2, 0, 0], seg: 18 }); const skin = k.cyl(g, 1.26, 1.26, 0.1, 0xfff1d6, 0, 2.35, -0.8, { r: [Math.PI / 2, 0, 0], seg: 20 });
        for(let i = 0; i < 12; i++) k.ball(g, 0.08, SUN, Math.cos(i * 0.5236) * 1.32, 2.35 + Math.sin(i * 0.5236) * 1.32, -0.72);
        k.ring(g, 0.5, 0.06, 0xc23b2a, 0, 2.35, -0.87);
        const st = [-1, 1].map(x => { const s = k.group(g, x * 1.5, 3.1, -1.2); k.cyl(s, 0.09, 0.09, 1.3, 0xe7c48f, -x * 0.5, 0, 0, { r: [0, 0, Math.PI / 2] }); return s; });
        const waves = [0, 1].map(() => { const r = k.ring(g, 1, 0.05, SUN, 0, 2.35, -1.1, { flat: 1 }); r.material.transparent = true; r.userData.noEdge = true; return r; });
        return (dt, t) => { const a = Math.sin(t * 6); st[0].rotation.y = Math.max(0, a) * 0.6; st[1].rotation.y = -Math.max(0, -a) * 0.6; skin.scale.setScalar(1 + Math.abs(a) * 0.03); waves.forEach((w, i) => { const u = (t * 0.8 + i / 2) % 1; w.scale.setScalar(0.5 + u * 1.3); w.position.z = -1 - u * 0.7; w.material.opacity = 1 - u; }); };
      },
      (g, k) => { // 木琴
        const col = [RED, ORANGE, SUN, GREEN, BLUE, PURPLE, PINK], bars = col.map((c, i) => k.box(g, 0.48, 0.16, 2.3 - i * 0.2, c, 1.62 - i * 0.54, 1.5, 0));
        k.box(g, 4, 0.2, 0.16, WOOD, 0, 1.25, -0.6); k.box(g, 4, 0.2, 0.16, WOOD, 0, 1.25, 0.6); for(const x of [-1.8, 1.8]) for(const z of [-0.6, 0.6]) k.box(g, 0.16, 0.7, 0.16, WOOD, x, 0.9, z);
        const m = k.group(g, 0, 2, 0); k.ball(m, 0.24, WHITE, 0, 0, 0); k.cyl(m, 0.06, 0.06, 1.5, WOOD, 0, 0.45, -0.6, { r: [-0.95, 0, 0] });
        return (dt, t) => { const n = t * 1.8, i = Math.floor(n) % 7, u = n % 1, j = (i + 1) % 7; m.position.x = bars[i].position.x + (bars[j].position.x - bars[i].position.x) * u; m.position.y = 1.8 + Math.sin(u * Math.PI) * 1.1; bars.forEach((b, q) => { b.position.y = 1.5 - (q === i ? Math.max(0, 0.2 - u) * 0.6 : 0); }); };
      },
      (g, k) => { // 海豚與回聲
        k.box(g, 4.4, 0.35, 1.8, 0, 0, 0.8, 0, { mat: k.glass(0x35b4e6, 0.85), flat: 1 });
        const d = k.group(g, 1.2, 2.1, 0); k.ball(d, 0.62, 0x5b8fc4, 0, 0, 0, { s: [1.5, 0.8, 0.75] }); k.cone(d, 0.2, 0.6, 0x5b8fc4, -1.05, -0.05, 0, { r: [0, 0, Math.PI / 2] }); k.cone(d, 0.24, 0.55, 0x4777ab, 0.1, 0.6, 0); k.box(d, 0.5, 0.1, 0.9, 0x4777ab, 1.1, 0.15, 0, { r: [0, 0, 0.5] }); k.ball(d, 0.07, DARK, -0.55, 0.12, -0.42);
        k.box(g, 0.4, 2.3, 1.6, GREY, -2, 1.7, 0);
        const w = [0, 1, 2].map(i => { const r = k.ring(g, 0.45, 0.06, i ? SUN : ORANGE, 0, 2, 0, { r: [0, Math.PI / 2, 0], flat: 1 }); r.material.transparent = true; r.userData.noEdge = true; return r; });
        return (dt, t) => { d.position.y = 2.1 + Math.sin(t * 2) * 0.18; w.forEach((r, i) => { const u = (t * 0.45 + i / 3) % 1, out = u < 0.5; r.position.x = out ? 0 - u * 3.4 : -1.7 + (u - 0.5) * 3.4; r.scale.setScalar(out ? 0.5 + u * 1.4 : 1.2 - (u - 0.5)); r.material.opacity = out ? 1 : 0.55; }); };
      }],
    'g8-ch4': [
      (g, k) => { // 燈塔
        k.cyl(g, 1.3, 1.6, 0.5, GREY, 0, 0.8, 0); for(let i = 0; i < 4; i++) k.cyl(g, 0.86 - i * 0.12, 0.98 - i * 0.12, 0.72, i % 2 ? RED : WHITE, 0, 1.4 + i * 0.72, 0, { seg: 14 });
        k.cyl(g, 0.72, 0.72, 0.12, DARK, 0, 3.98, 0, { seg: 14 }); k.cyl(g, 0.4, 0.4, 0.6, 0xfff3a8, 0, 4.3, 0, k.glow(0xffd84a)); k.cone(g, 0.62, 0.6, RED, 0, 4.9, 0, { seg: 12 });
        const b = k.group(g, 0, 4.3, 0); [0, Math.PI].forEach(a => { const c = k.cone(b, 0.75, 3.6, 0, Math.cos(a) * 2.1, 0, 0, { mat: k.glass(0xfff0a0, 0.4), r: [0, 0, a ? -Math.PI / 2 : Math.PI / 2], seg: 14, flat: 1 }); c.userData.noEdge = true; });
        return (dt) => { b.rotation.y += dt * 0.9; };
      },
      (g, k) => { // 反射
        k.box(g, 4, 0.18, 1.8, 0x9ad8f0, 0, 0.75, 0); k.box(g, 4.2, 0.1, 2, SUN, 0, 0.63, 0);
        k.ray(g, [2, 3.1, 0], [0, 0.86, 0], 0.13, 0xff5b3d); const out = k.group(g, 0, 0, 0); k.ray(out, [0, 0.86, 0], [-2, 3.1, 0], 0.13, 0xffb02e);
        for(let i = 0; i < 6; i++) k.box(g, 0.07, 0.26, 0.07, WHITE, 0, 1.1 + i * 0.42, 0, { flat: 1 });
        k.box(g, 0.7, 0.42, 0.42, DARK, 2.2, 3.3, 0, { r: [0, 0, 0.84] }); const p = k.ball(g, 0.2, SUN, 0, 1, 0, k.glow(0xffd84a));
        return (dt, t) => { const u = (t * 0.6) % 1, s = u < 0.5 ? 1 - u * 2 : -(u - 0.5) * 2; p.position.set(s * 2, 0.86 + Math.abs(s) * 2.24, 0); };
      },
      (g, k) => { // 水杯裡的筷子
        k.cyl(g, 1.15, 1.05, 1.5, 0, 0, 1.4, 0, { mat: k.glass(0x4fc3ea, 0.6), seg: 20, flat: 1 }); k.cyl(g, 1.25, 1.1, 2.3, 0, 0, 1.78, 0, { mat: k.glass(0xf2fbff, 0.25), seg: 20, flat: 1 });
        k.cyl(g, 0.09, 0.09, 2.3, RED, 0.72, 3.1, 0, { r: [0, 0, -0.5] }); k.cyl(g, 0.09, 0.09, 1.35, RED, -0.02, 1.55, 0, { r: [0, 0, -0.95] });
        const f = k.group(g, 0, 1.2, -0.3); k.ball(f, 0.2, ORANGE, 0, 0, 0, { s: [1.5, 1, 0.7] }); k.cone(f, 0.17, 0.3, ORANGE, 0.36, 0, 0, { r: [0, 0, Math.PI / 2] });
        return (dt, t) => { f.position.x = Math.sin(t) * 0.45; f.rotation.y = Math.cos(t) > 0 ? Math.PI : 0; };
      },
      (g, k) => { // 凸透鏡聚光
        k.ball(g, 1.05, 0x9fdcf5, 0, 2.2, 0, { mat: k.glass(0x8fd6f5, 0.62), s: [0.32, 1.25, 1], flat: 1 }); k.box(g, 0.3, 0.7, 0.3, WOOD, 0, 0.85, 0); k.box(g, 4.2, 0.1, 0.24, WOOD, 0, 0.62, 0);
        [-0.75, 0, 0.75].forEach((y, i) => { const c = [0xff5b3d, 0xffd84a, 0x45c46a][i]; k.ray(g, [2.2, 2.2 + y, 0], [0, 2.2 + y, 0], 0.08, c); k.ray(g, [0, 2.2 + y, 0], [-1.5, 2.2, 0], 0.08, c); });
        const f = k.ball(g, 0.2, SUN, -1.5, 2.2, 0, k.glow(0xffd84a));
        return (dt, t) => { f.scale.setScalar(1 + Math.sin(t * 5) * 0.25); };
      },
      (g, k) => { // 彩虹
        [0xe8453c, 0xf58a2c, 0xffd84a, 0x4fb862, 0x3d9be0, 0x3b56b8, 0x8a5cc7].forEach((c, i) => k.ring(g, 2.2 - i * 0.2, 0.11, c, 0, 0.75, 0.3, { arc: Math.PI }));
        const cl = [-1, 1].map(x => { const c = k.group(g, x * 1.7, 0.95, -0.1); k.ball(c, 0.5, WHITE, 0, 0, 0); k.ball(c, 0.38, WHITE, 0.45, -0.08, 0); k.ball(c, 0.38, WHITE, -0.45, -0.08, 0); return c; });
        const p = k.cyl(g, 0.55, 0.55, 0.8, 0, 0, 1.3, -0.6, { mat: k.glass(0xd8f4ff, 0.7), r: [Math.PI / 2, 0, 0], seg: 3, flat: 1 });
        return (dt, t) => { cl.forEach((c, i) => { c.position.y = 0.95 + Math.sin(t * 1.5 + i * 2) * 0.08; }); p.rotation.y = Math.sin(t) * 0.5; };
      }],
    'g8-ch5': [
      (g, k) => { // 大溫度計
        k.box(g, 1.7, 3.9, 0.3, WHITE, 0, 2.6, 0.3); k.ball(g, 0.5, RED, 0, 1.15, -0.05); k.cyl(g, 0.2, 0.2, 2.7, 0, 0, 2.8, -0.02, { mat: k.glass(0xbfe3f5, 0.3), flat: 1 });
        for(let i = 0; i < 9; i++) k.box(g, i % 2 ? 0.25 : 0.42, 0.05, 0.05, DARK, -0.52, 1.75 + i * 0.27, 0.12, { flat: 1 });
        const m = k.cyl(g, 0.17, 0.17, 1, RED, 0, 1.9, -0.1);
        return (dt, t) => { const h = 1.2 + Math.sin(t * 0.9) * 0.85; m.scale.y = h; m.position.y = 1.5 + h / 2; };
      },
      (g, k) => { // 鴛鴦鍋
        for(const x of [-0.8, 0.8]) k.box(g, 0.2, 0.7, 0.9, DARK, x, 0.9, 0); k.cyl(g, 1.55, 1.3, 0.8, GREY, 0, 1.75, 0, { seg: 20 });
        const T = k.T; [[0, 0xe0452c], [Math.PI, 0xfff0cf]].forEach(([a, c]) => { const m = new T.Mesh(new T.CylinderGeometry(1.42, 1.42, 0.06, 16, 1, false, a, Math.PI), k.mat(c)); m.position.y = 2.15; g.add(m); });
        const fl = [-0.35, 0, 0.35].map(x => k.cone(g, 0.18, 0.55, ORANGE, x, 0.95, 0, k.glow(0xff7a1a))), st = [0, 1, 2, 3].map(i => k.ball(g, 0.2, WHITE, -0.8 + i * 0.5, 2.5, 0, { flat: 1 }));
        return (dt, t) => { fl.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.3; }); st.forEach((s, i) => { const u = (t * 0.45 + i / 4) % 1; s.position.y = 2.3 + u * 1.7; s.scale.setScalar(0.4 + Math.sin(u * Math.PI)); }); };
      },
      (g, k) => { // 沙灘與海水
        k.box(g, 2.2, 0.3, 2.6, 0xf3d79a, 1.1, 0.75, 0); k.box(g, 2.2, 0.24, 2.6, 0, -1.1, 0.72, 0, { mat: k.glass(0x35b4e6, 0.9), flat: 1 });
        k.cyl(g, 0.07, 0.07, 2.4, WHITE, 1.2, 2, 0.2); k.cone(g, 1.25, 0.7, RED, 1.2, 3.2, 0.2, { seg: 8 }); k.cone(g, 0.68, 0.4, WHITE, 1.2, 3.42, 0.2, { seg: 8 });
        const s = k.ball(g, 0.5, SUN, -1.2, 3.4, 0.4, k.glow(0xffb400)), b = k.ball(g, 0.34, PINK, -1, 1.05, -0.4);
        return (dt, t) => { s.rotation.y += dt; s.scale.setScalar(1 + Math.sin(t * 2) * 0.07); b.position.y = 1.02 + Math.sin(t * 2.4) * 0.12; b.rotation.z += dt * 0.6; };
      },
      (g, k) => { // 剉冰攤
        k.box(g, 3.4, 1, 1.1, WOOD, 0, 1.1, 0.4); for(const x of [-1.6, 1.6]) k.box(g, 0.14, 3, 0.14, WHITE, x, 2.1, 0.7);
        for(let i = 0; i < 6; i++) k.box(g, 0.6, 0.14, 1.9, i % 2 ? WHITE : BLUE, -1.5 + i * 0.6, 3.7, 0.4, { r: [-0.25, 0, 0] });
        k.cyl(g, 0.75, 0.42, 0.45, SEA, 0, 1.85, 0, { seg: 14 }); const ice = k.group(g, 0, 2.08, 0); k.cone(ice, 0.72, 1.05, WHITE, 0, 0.5, 0, { seg: 10 }); k.cone(ice, 0.46, 0.6, 0xe84d5b, 0, 0.78, 0, { seg: 10 }); k.ball(ice, 0.16, RED, 0, 1.12, 0);
        const d = k.ball(g, 0.1, SEA, 0.55, 1.6, -0.35, { flat: 1 });
        return (dt, t) => { const u = (t * 0.12) % 1; ice.scale.set(1, 1 - u * 0.45, 1); d.position.y = 1.65 - ((t * 0.9) % 1) * 0.9; };
      },
      (g, k) => { // 營火
        for(let i = 0; i < 8; i++) k.ball(g, 0.24, GREY, Math.cos(i * 0.785) * 1.2, 0.7, Math.sin(i * 0.785) * 1.2); [0.5, -0.5, 1.6].forEach(a => k.cyl(g, 0.16, 0.16, 1.9, WOOD, 0, 0.85, 0, { r: [Math.PI / 2, 0, a] }));
        const f = [[0.62, 2, RED], [0.45, 1.5, ORANGE], [0.26, 0.95, SUN]].map(([r, h, c], i) => k.cone(g, r, h, c, 0, 0.95 + h / 2, -i * 0.22, k.glow(c)));
        const w = [0, 1, 2].map(() => { const r = k.ring(g, 1, 0.05, ORANGE, 0, 1.4, 0, { r: [Math.PI / 2, 0, 0], flat: 1 }); r.material.transparent = true; r.userData.noEdge = true; return r; });
        return (dt, t) => { f.forEach((m, i) => { m.scale.y = 1 + Math.sin(t * 8 + i * 1.7) * 0.16; m.rotation.y += dt * 1.5; }); w.forEach((r, i) => { const u = (t * 0.4 + i / 3) % 1; r.scale.setScalar(0.8 + u * 1.5); r.position.y = 1.2 + u * 0.8; r.material.opacity = 1 - u; }); };
      }],
    'g8-ch6': [
      (g, k) => { // 水分解成氫和氧
        const o = k.ball(g, 0.75, RED, 0, 2.2, 0), h = [-1, 1].map(x => k.ball(g, 0.45, WHITE, x, 1.6, 0)); const bonds = [-1, 1].map(x => k.box(g, 1, 0.16, 0.16, GREY, x * 0.55, 1.9, 0));
        return (dt, t) => { const u = Math.max(0, Math.sin(t * 1.1)); h.forEach((m, i) => { const s = i ? 1 : -1; m.position.set(s * (0.85 + u * 0.95), 1.65 - u * 0.2, 0); bonds[i].visible = u < 0.12; }); o.position.y = 2.2 + u * 0.7; };
      },
      (g, k) => { // 金屬導電：金塊與燈泡
        [[-0.55, 0.78], [0.55, 0.78], [0, 1.18]].forEach(([x, y]) => k.box(g, 1, 0.36, 0.6, SUN, x, y, -0.7, { m: { metalness: 0.3, roughness: 0.4 } }));
        const b = k.ball(g, 0.62, 0xfff3a8, 0, 3.2, 0.3, k.glow(0xffd000)); k.cyl(g, 0.32, 0.26, 0.5, GREY, 0, 2.45, 0.3); k.box(g, 1, 0.3, 0.8, WOOD, 0, 2.1, 0.3);
        for(const x of [-1, 1]){ k.box(g, 0.09, 1.4, 0.09, 0xc9682e, x * 1.5, 1.45, 0.3); k.box(g, 1.05, 0.09, 0.09, 0xc9682e, x, 2.12, 0.3); } k.cyl(g, 0.3, 0.3, 2.2, GREEN, 0, 0.9, 0.3, { r: [0, 0, Math.PI / 2] });
        return (dt, t) => { b.material.emissiveIntensity = 0.35 + 0.6 * (Math.sin(t * 2.4) > -0.3 ? 1 : 0); };
      },
      (g, k) => { // 原子模型
        const n = k.group(g, 0, 2.5, 0); for(let i = 0; i < 8; i++) k.ball(n, 0.24, i % 2 ? RED : 0x8c98a3, Math.cos(i * 2.4) * 0.28, (i / 7 - 0.5) * 0.6, Math.sin(i * 2.4) * 0.28);
        const e = [0, 1, 2].map(i => { const r = k.group(g, 0, 2.5, 0); r.rotation.set(1.2, 0, i * 1.05); const o = k.ring(r, 1.75, 0.035, SUN, 0, 0, 0, { flat: 1 }); o.userData.noEdge = true; return [k.ball(r, 0.18, BLUE, 1.75, 0, 0), i]; });
        k.cyl(g, 0.1, 0.14, 1.4, WOOD, 0, 1.2, 0);
        return (dt, t) => { n.rotation.y += dt * 0.5; e.forEach(([m, i]) => { const a = t * 2.2 + i * 2.1; m.position.set(Math.cos(a) * 1.75, Math.sin(a) * 1.75, 0); }); };
      },
      (g, k) => { // 週期表牆
        const c = [PINK, ORANGE, SEA, SEA, SEA, GREEN, GREEN, SUN, PURPLE], cells = [];
        k.box(g, 4.5, 2.9, 0.16, WHITE, 0, 2.1, 0.3); for(let r = 0; r < 5; r++) for(let q = 0; q < 9; q++){ if((r === 0 && q > 0 && q < 8) || (r === 1 && q > 1 && q < 5)) continue; cells.push([k.box(g, 0.42, 0.44, 0.2, c[q], 1.92 - q * 0.48, 3.1 - r * 0.5, 0.12), q]); }
        return (dt, t) => cells.forEach(([m, q]) => { m.position.z = 0.12 - Math.max(0, Math.sin(t * 1.6 - q * 0.6) - 0.6) * 0.8; });
      },
      (g, k) => { // CO2、H2O、CH4 分子
        const a = k.group(g, 0, 3.5, 0); k.ball(a, 0.42, DARK, 0, 0, 0); k.ball(a, 0.38, RED, 0.75, 0, 0); k.ball(a, 0.38, RED, -0.75, 0, 0);
        const b = k.group(g, 1.25, 1.75, 0); k.ball(b, 0.48, RED, 0, 0, 0); k.ball(b, 0.28, WHITE, 0.5, -0.36, 0); k.ball(b, 0.28, WHITE, -0.5, -0.36, 0);
        const c = k.group(g, -1.25, 1.75, 0); k.ball(c, 0.45, DARK, 0, 0, 0); [[0, 0.62, 0], [0.55, -0.25, 0.2], [-0.55, -0.25, 0.2], [0, -0.25, -0.6]].forEach(p => k.ball(c, 0.27, WHITE, ...p));
        return (dt, t) => { [a, b, c].forEach((m, i) => { m.rotation.y += dt * (0.7 + i * 0.2); m.position.y = (i ? 1.75 : 3.4) + Math.sin(t * 1.5 + i * 2) * 0.12; }); };
      }]
  };

  function stations(api){
    const k = kit(api);
    Object.keys(BUILD).forEach(chId => BUILD[chId].forEach((fn, idx) => {
      const g = api.addStationBase(chId, idx);
      const step = fn(g, k);
      g.traverse(o => { if(o.isMesh){ o.userData.chId = chId; o.userData.stationIdx = idx; } });
      let t = idx; step(0, t);
      const a = api.stationAnchors[chId][idx], car = api.car;
      api.animated.push(dt => { // 離小車太遠就不動，手機比較省電
        const c = car(); if(c && Math.hypot(c.x - a.roadPos.x, c.z - a.roadPos.z) > 34) return;
        t += dt; step(dt, t);
      });
    }));
  }

  /* ---------- 布景：棕櫚樹、祭典燈籠、攤位、沙灘和海 ---------- */
  function palm(k, s){
    const g = new k.T.Group(); let x = 0;
    for(let i = 0; i < 5; i++){ k.cyl(g, 0.17 - i * 0.012, 0.22 - i * 0.012, 0.85, i % 2 ? 0xb98552 : 0xa87343, x, 0.42 + i * 0.8, 0, { r: [0, 0, -0.07 * i] }); x += 0.055 * (i + 1); }
    for(let i = 0; i < 7; i++){ const a = i * 0.898, l = k.group(g, x, 4.25, 0); l.rotation.y = a; k.box(l, 1.5, 0.07, 0.5, i % 2 ? 0x3f9f58 : 0x5cbf6b, 0.75, 0.1, 0, { r: [0, 0, -0.16] }); k.box(l, 1.1, 0.06, 0.34, 0x4caf60, 1.85, -0.32, 0, { r: [0, 0, -0.62] }); }
    k.ball(g, 0.19, 0x7a4a28, x + 0.2, 4, 0.12); k.ball(g, 0.19, 0x7a4a28, x - 0.18, 4, -0.1); g.scale.setScalar(s || 1); return g;
  }
  function stall(k, c, item){
    const g = new k.T.Group(); k.box(g, 3, 1, 1.3, WOOD, 0, 0.5, 0); k.box(g, 3.1, 0.35, 0.08, WHITE, 0, 0.75, -0.68);
    for(const x of [-1.4, 1.4]) for(const z of [-0.6, 0.6]) k.box(g, 0.12, 2.8, 0.12, DARK, x, 1.4, z);
    for(let i = 0; i < 7; i++) k.box(g, 0.48, 0.12, 2, i % 2 ? WHITE : c, -1.44 + i * 0.48, 2.85, -0.1, { r: [-0.22, 0, 0] });
    for(let i = 0; i < 4; i++) item(g, -1.05 + i * 0.7, i); return g;
  }
  function lanternArch(k, w){
    const g = new k.T.Group(); for(const s of [-1, 1]){ k.cyl(g, 0.15, 0.2, 5.6, 0xc23b2a, s * w, 2.8, 0); k.ball(g, 0.26, SUN, s * w, 5.7, 0); }
    const n = 8; for(let i = 1; i < n; i++){ const u = i / n * 2 - 1, y = 5.35 - (1 - u * u) * 0.75; k.cyl(g, 0.27, 0.27, 0.52, [RED, SUN, WHITE, ORANGE][i % 4], u * w, y - 0.3, 0, { m: { emissive: new k.T.Color([RED, SUN, 0x8a7a50, ORANGE][i % 4]).convertSRGBToLinear(), emissiveIntensity: 0.35 } }); }
    for(let i = 0; i < n; i++){ const a = i / n * 2 - 1, b = (i + 1) / n * 2 - 1, f = u => 5.35 - (1 - u * u) * 0.75; k.ray(g, [a * w, f(a), 0], [b * w, f(b), 0], 0.05, DARK); }
    return g;
  }
  function umbrella(k, c){
    const g = new k.T.Group(); k.cyl(g, 0.06, 0.06, 2.6, WHITE, 0, 1.3, 0); k.cone(g, 1.5, 0.8, c, 0, 2.7, 0, { seg: 8 }); k.cone(g, 0.8, 0.45, WHITE, 0, 2.95, 0, { seg: 8 });
    k.box(g, 0.8, 0.08, 1.9, SEA, 1.2, 0.06, 0.2, { flat: 1 }); k.ball(g, 0.3, RED, -0.9, 0.3, -0.5); return g;
  }
  function castle(k){
    const g = new k.T.Group(), S = 0xecc985; k.box(g, 1.8, 0.8, 1.6, S, 0, 0.4, 0); [[-0.9, -0.8], [0.9, -0.8], [-0.9, 0.8], [0.9, 0.8]].forEach(([x, z]) => { k.cyl(g, 0.34, 0.4, 1.3, S, x, 0.65, z); k.cone(g, 0.42, 0.5, 0xd9ae62, x, 1.52, z); });
    k.cyl(g, 0.45, 0.5, 1.8, S, 0, 0.9, 0); k.cone(g, 0.55, 0.65, 0xd9ae62, 0, 2.1, 0); k.box(g, 0.5, 0.28, 0.04, RED, 0.25, 2.65, 0); return g;
  }
  function boat(k, c){
    const g = new k.T.Group(); k.box(g, 2.6, 0.6, 1, c, 0, 0.35, 0); k.box(g, 2.9, 0.16, 1.15, WHITE, 0, 0.7, 0); k.cyl(g, 0.06, 0.06, 3, WOOD, 0, 2.1, 0);
    const T = k.T, sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(1.4, 0); sh.lineTo(0, 2.4); const m = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshStandardMaterial({ color: WHITE, side: T.DoubleSide, roughness: 1 })); m.position.set(0.1, 0.95, 0); g.add(m); return g;
  }

  function scenery(api){
    const k = kit(api), add = (o, x, z, yaw, d) => { api.addPaperCutEdges(o, 25); api.scene.add(api.mountPopUp(o, x, z, yaw || 0, d || 26, -1)); };
    const at = z => { let lo = 0, hi = 1; for(let i = 0; i < 24; i++){ const m = (lo + hi) / 2; if(api.mainCurve.getPoint(m).z > z) lo = m; else hi = m; } return api.mainCurve.getPoint(lo); };
    // 主幹道上的祭典燈籠拱門
    [4, -26.5, -56, -154, -200, -246].forEach(z => add(lanternArch(k, 4.6), at(z).x, z, 0, 34));
    // 橋邊的夏日祭典攤位（九宮格的右側沒有支線）
    const Z = api.bridgeZ;
    add(stall(k, RED, (g, x) => { k.cone(g, 0.22, 0.45, WHITE, x, 1.35, -0.2); k.cone(g, 0.14, 0.25, 0xff6f91, x, 1.46, -0.2); }), 9, Z - 9, -0.45);
    add(stall(k, BLUE, (g, x, i) => { k.ball(g, 0.24, [RED, SUN, SEA, PINK][i], x, 1.25, -0.2); }), 11.5, Z - 18, -0.6);
    add(stall(k, GREEN, (g, x) => { k.cyl(g, 0.24, 0.24, 0.4, GREEN, x, 1.2, -0.2); k.cyl(g, 0.2, 0.2, 0.04, RED, x, 1.42, -0.2); }), 9.5, Z - 27, -0.5);
    add(palm(k, 1), 6.4, Z - 5.5, 0.4); add(palm(k, 1.15), 15, Z - 12, 2); add(palm(k, 0.95), 13.5, Z - 24, 1); add(palm(k, 1), 7, Z - 33, 0.2);
    add(umbrella(k, ORANGE), 13.5, Z + 4.6, 0.3); add(palm(k, 1.05), -7.5, Z + 6.5, 2.6);
    // 路邊點綴（避開各章支線那一側）
    [[-10, -12, 1], [10, -40, 1.1], [-11, -74, 1], [10.5, -134, 1.05], [-10.5, -176, 1.1], [10.5, -222, 1]].forEach(([x, z, s]) => add(palm(k, s), x, z, z % 6));
    add(umbrella(k, RED), -11, -16.5, 0.4); add(umbrella(k, BLUE), 12, -46, -0.4); add(castle(k), -11.5, -80, 0.5); add(umbrella(k, PINK), -12, -182, 0.4); add(castle(k), 12, -227, -0.4);
    // 終點沙灘與大海
    const E = api.endZ, T = k.T, sea = new T.Mesh(new T.PlaneGeometry(240, 90), new T.MeshStandardMaterial({ color: 0xffffff, map: api.seaTex, roughness: 0.45 }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.03, E - 17 - 45); api.scene.add(sea);
    const foam = [0, 1, 2].map(i => { const f = new T.Mesh(new T.PlaneGeometry(240, 0.7 - i * 0.15), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 - i * 0.2 })); f.rotation.x = -Math.PI / 2; f.position.set(0, 0.06, E - 17 - i * 2.6); api.scene.add(f); return f; });
    api.animated.push(dt => { api.seaTex.offset.y -= dt * 0.03; foam.t = (foam.t || 0) + dt; foam.forEach((f, i) => { f.position.z = E - 17 - i * 2.6 + Math.sin(foam.t * 0.8 + i) * 0.6; }); });
    add(lanternArch(k, 5), 0, E + 5, 0, 36); add(umbrella(k, RED), 7, E - 6, -0.3, 34); add(umbrella(k, SUN), -7.5, E - 7.5, 0.4, 34); add(castle(k), -3.8, E - 11, 0.3, 34);
    add(palm(k, 1.2), 11.5, E - 3, 0, 34); add(palm(k, 1.1), -12, E - 2, 2, 34); add(palm(k, 1), 15, E - 10, 1, 34);
    const bs = [[-9, E - 27, RED], [6, E - 33, BLUE], [15, E - 25, GREEN]].map(([x, z, c]) => { const b = boat(k, c); b.position.set(x, 0, z); api.addPaperCutEdges(b, 25); api.scene.add(b); return b; });
    let t = 0; api.animated.push(dt => { t += dt; bs.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.2 + i * 2) * 0.06; b.position.y = Math.sin(t * 1.5 + i) * 0.08; }); });
  }
  window.SUMMER_LANDMARKS = { stations, scenery };
})();
