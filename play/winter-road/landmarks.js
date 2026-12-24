/* 八下冬季紙藝公路｜20 個站點的紙模型，加上雪人、小木屋、冰湖和雪山的布景。
   引擎（index.html）建好公路後會呼叫 WINTER_LANDMARKS.stations(api) 和 .scenery(api)。 */
(function(){
  'use strict';
  const SUN = 0xffd84a, RED = 0xdd4b3e, BLUE = 0x3d8fd6, ICE = 0x9fdcf2, WHITE = 0xfdfcf8, SNOW = 0xf4f9fd, WOOD = 0xa9713f,
        DARK = 0x4a3426, GREEN = 0x3f9a63, PINK = 0xf58fb0, PURPLE = 0x8f79d6, ORANGE = 0xf59a3c, GREY = 0x9aa7b0;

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
      liquid: (c) => new T.MeshStandardMaterial({ color: lin(c), emissive: lin(c), emissiveIntensity: 0.22, roughness: 0.5 }),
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

  // 每個函式：g 是站點底座群組（底座頂面約 y=0.56，鏡頭從 -z 方向看過來，所以 +x 在畫面左邊）；回傳 (dt, 累計秒數) 動畫
  const flask = (g, k, x, y, c, s) => { // 錐形瓶，回傳瓶中的液體
    const f = k.group(g, x, y, 0); f.scale.setScalar(s || 1);
    const liq = k.cyl(f, 0.5, 0.82, 0.8, 0, 0, 0.45, 0, { mat: k.liquid(c), seg: 18, flat: 1 });
    k.cyl(f, 0.26, 0.92, 1.6, 0, 0, 0.82, 0, { mat: k.glass(0x6fb4dc, 0.3), seg: 18, flat: 1 });
    k.cyl(f, 0.26, 0.26, 0.6, 0, 0, 1.9, 0, { mat: k.glass(0x6fb4dc, 0.42), seg: 14, flat: 1 }); k.ring(f, 0.28, 0.05, WHITE, 0, 2.2, 0, { r: [Math.PI / 2, 0, 0] });
    return liq;
  };
  const bubbles = (g, k, n, c) => Array.from({ length: n }, () => k.ball(g, 0.12, c, 0, 1, 0, { flat: 1 }));
  const fade = (m) => { m.material.transparent = true; m.userData.noEdge = true; return m; };

  const BUILD = {
    'g8-ch1': [
      (g, k) => { // 變色又冒泡的錐形瓶
        const liq = flask(g, k, 0, 0.56, 0x3d8fd6, 1.25), b = bubbles(g, k, 7, WHITE), A = new k.T.Color(0x3d8fd6).convertSRGBToLinear(), B = new k.T.Color(0xe85a9a).convertSRGBToLinear();
        for(const x of [-1.7, 1.7]){ k.cyl(g, 0.24, 0.24, 1.5, 0, x, 1.35, 0, { mat: k.liquid(x > 0 ? 0xffc928 : 0x35b06e), seg: 12, flat: 1 }); k.cyl(g, 0.4, 0.45, 0.2, WOOD, x, 0.66, 0); k.ring(g, 0.26, 0.04, WHITE, x, 2.1, 0, { r: [Math.PI / 2, 0, 0] }); }
        return (dt, t) => { liq.material.color.copy(A).lerp(B, Math.max(0, Math.min(1, 0.5 + 1.4 * Math.sin(t * 0.9)))); b.forEach((m, i) => { const u = (t * 0.45 + i / 7) % 1; m.position.set(Math.sin(i * 2.3 + t) * 0.32 * (1 - u * 0.5), 1 + u * 3.1, Math.cos(i * 1.7) * 0.25); m.scale.setScalar(0.6 + u * 0.9); }); };
      },
      (g, k) => { // 天平：反應前後一樣重
        k.cyl(g, 0.75, 0.95, 0.25, WOOD, 0, 0.7, 0); k.cyl(g, 0.12, 0.16, 2.5, WOOD, 0, 1.95, 0.3); k.ball(g, 0.2, SUN, 0, 3.35, 0.3);
        const beam = k.group(g, 0, 3.2, 0.3); k.box(beam, 3.8, 0.14, 0.2, SUN, 0, 0, 0);
        const pans = [1.65, -1.65].map((x, i) => { const p = k.group(g, x, 1.5, 0); for(const s of [-1, 1]) k.box(p, 0.05, 1.8, 0.05, DARK, s * 0.36, 0.85, 0.3, { r: [0, 0, s * 0.4] }); k.cyl(p, 0.85, 0.7, 0.14, RED, 0, 0, 0, { seg: 16 }); flask(p, k, 0, 0.08, i ? 0xf58fb0 : 0x3d8fd6, 0.62); return p; });
        return (dt, t) => { const a = Math.sin(t * 1.3) * 0.05; beam.rotation.z = a; pans[0].position.y = 1.5 + Math.sin(a) * 1.65; pans[1].position.y = 1.5 - Math.sin(a) * 1.65; };
      },
      (g, k) => { // 2H₂＋O₂→2H₂O：原子重新排列
        const O = [0, 1].map(() => k.ball(g, 0.46, RED, 0, 2, 0)), H = [0, 1, 2, 3].map(() => k.ball(g, 0.29, WHITE, 0, 2, 0));
        const o0 = [[0.42, 1.5], [-0.42, 1.5]], o1 = [[1.2, 2.3], [-1.2, 2.3]], h0 = [[1.65, 3.1], [1.15, 3.1], [-1.15, 3.1], [-1.65, 3.1]], h1 = [[1.75, 1.95], [0.65, 1.95], [-0.65, 1.95], [-1.75, 1.95]];
        k.box(g, 4.5, 3.1, 0.14, 0x2f5f8c, 0, 2.2, 0.75); k.box(g, 4.7, 0.16, 0.5, SUN, 0, 0.66, 0.7);
        return (dt, t) => { const u = Math.max(0, Math.min(1, 0.5 + 1.1 * Math.sin(t * 0.9))), e = u * u * (3 - 2 * u), z = Math.sin(e * Math.PI) * -0.5; O.forEach((m, i) => m.position.set(o0[i][0] + (o1[i][0] - o0[i][0]) * e, o0[i][1] + (o1[i][1] - o0[i][1]) * e, z)); H.forEach((m, i) => m.position.set(h0[i][0] + (h1[i][0] - h0[i][0]) * e, h0[i][1] + (h1[i][1] - h0[i][1]) * e, -z)); };
      }],
    'g8-ch2': [
      (g, k) => { // 仙女棒（鎂的白光）
        k.cyl(g, 0.5, 0.7, 0.5, RED, 0, 0.8, 0); k.cyl(g, 0.06, 0.06, 2.3, GREY, 0, 2, 0); const c = k.ball(g, 0.34, 0xffffff, 0, 3.2, 0, k.glow(0xffffff));
        const s = Array.from({ length: 16 }, (_, i) => { const r = k.box(g, 0.06, 0.55, 0.06, i % 2 ? SUN : WHITE, 0, 3.2, 0, k.glow(i % 2 ? 0xffd84a : 0xffffff)); r.userData.noEdge = true; return [r, i * 0.3927, (i * 7 % 16) / 16]; });
        return (dt, t) => { c.scale.setScalar(1 + Math.sin(t * 19) * 0.16); s.forEach(([m, a, p]) => { const u = (t * 1.5 + p) % 1, d = 0.4 + u * 1.25; m.position.set(Math.cos(a) * d, 3.2 + Math.sin(a) * d, -0.1); m.rotation.z = a - Math.PI / 2; m.scale.setScalar(1.15 - u); }); };
      },
      (g, k) => { // 搶氧：鎂和碳拔河
        k.box(g, 1.25, 1.25, 1.1, 0xc9d3da, 1.55, 1.3, 0); k.box(g, 1.05, 1.05, 1.05, 0x3a3f45, -1.6, 1.2, 0);
        for(const [x, c] of [[1.55, DARK], [-1.6, WHITE]]) for(const e of [-0.22, 0.22]) k.ball(g, 0.09, c, x + e, 1.45, -0.56, { flat: 1 });
        const o = k.ball(g, 0.42, RED, 0, 2.2, 0), a = [0.7, -0.7].map(x => k.box(g, 0.7, 0.14, 0.14, x > 0 ? 0xc9d3da : 0x3a3f45, x, 2, 0)); k.cyl(g, 0.5, 0.7, 0.3, SUN, 0, 0.7, 0);
        return (dt, t) => { const u = Math.sin(t * 1.2), x = 0.35 + u * 0.75; o.position.set(x, 2.25 + Math.abs(Math.cos(t * 2.4)) * 0.2, 0); a[0].position.set((x + 1.55) / 2 + 0.1, 2, 0); a[1].position.set((x - 1.6) / 2 - 0.1, 1.95, 0); a[0].scale.x = Math.max(0.2, (1.4 - x) / 0.7); a[1].scale.x = Math.max(0.2, (x + 1.35) / 0.7); };
      },
      (g, k) => { // 高爐煉鐵
        [[1.3, 1.45, 0.7, 0], [1.05, 1.3, 0.9, 0.8], [0.75, 1.05, 0.9, 1.7], [0.62, 0.75, 0.7, 2.5]].forEach(([a, b, h, y], i) => k.cyl(g, a, b, h, i % 2 ? 0xb5523c : 0x8d98a1, 0, 0.56 + y + h / 2, 0.3, { seg: 14 }));
        k.box(g, 0.62, 0.55, 0.2, 0xff7a1a, 0, 0.95, -1.05, k.glow(0xff6a00)); const flow = k.box(g, 0.34, 0.07, 1.3, 0xffa31a, 0, 0.62, -1.7, k.glow(0xff7a00)); k.box(g, 0.9, 0.3, 0.5, DARK, 0, 0.7, -2.3);
        const sm = [0, 1, 2, 3].map(i => fade(k.ball(g, 0.34, 0xdfe6ea, 0, 4, 0.3, { flat: 1 })));
        return (dt, t) => { flow.material.emissiveIntensity = 0.6 + Math.sin(t * 5) * 0.25; sm.forEach((m, i) => { const u = (t * 0.28 + i / 4) % 1; m.position.set(Math.sin(u * 4 + i) * 0.25, 3.8 + u * 1.5, 0.3); m.scale.setScalar(0.5 + u); m.material.opacity = 0.9 - u * 0.8; }); };
      }],
    'g8-ch3': [
      (g, k) => { // 通電的電解質溶液
        k.box(g, 2.9, 1.5, 1.4, 0, 0, 1.4, 0, { mat: k.glass(0x7fd0ee, 0.55), flat: 1 }); k.box(g, 3.05, 0.1, 1.55, WHITE, 0, 0.62, 0);
        for(const x of [-0.95, 0.95]){ k.cyl(g, 0.13, 0.13, 1.9, DARK, x, 1.95, 0); k.box(g, 0.08, 1, 0.08, x > 0 ? RED : BLUE, x, 3.2, 0.1); k.box(g, 0.75, 0.08, 0.08, x > 0 ? RED : BLUE, x * 0.62, 3.7, 0.1); }
        const b = k.ball(g, 0.46, 0xfff3a8, 0, 3.95, 0, k.glow(0xffd000)); k.cyl(g, 0.22, 0.2, 0.34, GREY, 0, 3.5, 0);
        const ions = Array.from({ length: 8 }, (_, i) => k.ball(g, 0.15, i % 2 ? RED : BLUE, 0, 1.4, 0, { flat: 1 }));
        return (dt, t) => { ions.forEach((m, i) => { const u = (t * 0.28 + (i >> 1) / 4) % 1, s = i % 2 ? -1 : 1; m.position.set(s * (-0.8 + u * 1.6), 0.95 + (i % 4) * 0.3, -0.35 + (i % 3) * 0.3); }); b.material.emissiveIntensity = 0.65 + Math.sin(t * 3) * 0.3; };
      },
      (g, k) => { // 酸與鹼：石蕊試紙
        [[1.15, 0xf2654c, RED], [-1.15, 0x4b8fe6, BLUE]].forEach(([x, liq, cap]) => { k.cyl(g, 0.72, 0.72, 1.1, 0, x, 1.15, 0, { mat: k.liquid(liq), seg: 16, flat: 1 }); k.cyl(g, 0.8, 0.8, 1.7, 0, x, 1.42, 0, { mat: k.glass(0x6fb4dc, 0.3), seg: 16, flat: 1 }); k.cyl(g, 0.88, 0.88, 0.14, cap, x, 0.64, 0, { seg: 16 }); });
        const p = [[1.15, 0xdd4b3e, 0x5b8fd8], [-1.15, 0x3d6fd6, 0xe88a86]].map(([x, wet, dry]) => { const s = k.group(g, x, 3, 0); k.box(s, 0.36, 1.1, 0.06, dry, 0, 0.55, 0); k.box(s, 0.36, 0.6, 0.06, wet, 0, -0.3, 0); return s; });
        return (dt, t) => p.forEach((s, i) => { s.position.y = 2.65 + Math.sin(t * 1.4 + i * Math.PI) * 0.7; });
      },
      (g, k) => { // pH 彩色階梯
        const c = [0xe8453c, 0xf58a2c, 0xffd84a, 0x4fb862, 0x3d9be0, 0x3b56b8, 0x8a5cc7], b = c.map((q, i) => k.box(g, 0.56, 1, 0.9, q, 1.74 - i * 0.58, 1, 0));
        b.forEach((m, i) => { const h = 0.7 + Math.abs(i - 3) * 0.5; m.scale.y = h; m.position.y = 0.56 + h / 2; });
        const p = k.group(g, 0, 3, 0); k.cone(p, 0.3, 0.6, DARK, 0, 0, 0, { r: [Math.PI, 0, 0] }); k.ball(p, 0.2, SUN, 0, 0.42, 0);
        return (dt, t) => { const q = 3 + Math.sin(t * 0.7) * 3; p.position.set(1.74 - q * 0.58, 1.75 + Math.abs(q - 3) * 0.5 + Math.abs(Math.sin(t * 3)) * 0.15, 0); };
      },
      (g, k) => { // 滴定：無色變粉紅
        k.box(g, 0.14, 4.1, 0.14, WOOD, 1.35, 2.5, 0.2); k.box(g, 1.4, 0.12, 0.14, WOOD, 0.7, 3.7, 0.2); k.box(g, 1.9, 0.14, 1.2, WOOD, 0.6, 0.62, 0.2);
        k.cyl(g, 0.15, 0.15, 1.7, 0, 0, 3.85, 0, { mat: k.glass(0x2f94d4, 0.75), flat: 1 }); k.cyl(g, 0.05, 0.08, 0.4, GREY, 0, 2.85, 0); k.box(g, 0.4, 0.1, 0.1, RED, 0, 2.98, -0.1);
        const liq = flask(g, k, 0, 0.6, 0xf4f8fb, 0.85), d = k.ball(g, 0.09, BLUE, 0, 2.5, 0, { flat: 1 }), A = new k.T.Color(0xf4f8fb).convertSRGBToLinear(), B = new k.T.Color(0xf0569a).convertSRGBToLinear();
        return (dt, t) => { const u = (t * 1.3) % 1; d.position.y = 2.6 - u * u * 1.4; const c = (t * 0.16) % 1; liq.material.color.copy(A).lerp(B, c > 0.55 ? Math.min(1, (c - 0.55) * 6) : 0); };
      }],
    'g8-ch4': [
      (g, k) => { // 塊狀和粉末：誰冒泡快
        const set = [[1.2, 3, 0.35], [-1.2, 9, 1.05]].map(([x, n, v]) => { k.cyl(g, 0.68, 0.68, 1.7, 0, x, 1.5, 0, { mat: k.glass(0x1f8fd0, 0.62), seg: 16, flat: 1 }); k.cyl(g, 0.76, 0.76, 2.7, 0, x, 1.95, 0, { mat: k.glass(0x6fb4dc, 0.28), seg: 16, flat: 1 }); return [bubbles(g, k, n, WHITE), x, v]; });
        k.box(g, 0.62, 0.5, 0.55, GREY, 1.2, 0.95, 0); for(let i = 0; i < 12; i++) k.ball(g, 0.1, GREY, -1.2 + Math.cos(i * 2.4) * 0.42, 0.72 + (i % 3) * 0.1, Math.sin(i * 2.4) * 0.42, { flat: 1 });
        return (dt, t) => set.forEach(([b, x, v]) => b.forEach((m, i) => { const u = (t * v + i / b.length) % 1; m.position.set(x + Math.sin(i * 2.1 + t) * 0.34, 1 + u * 1.9, Math.cos(i * 1.9) * 0.34); m.scale.setScalar(0.7 + u * 0.6); }));
      },
      (g, k) => { // 雪花水晶球：密閉系統的動態平衡
        k.cyl(g, 1.35, 1.6, 0.6, WOOD, 0, 0.86, 0, { seg: 16 }); k.ring(g, 1.38, 0.1, SUN, 0, 1.18, 0, { r: [Math.PI / 2, 0, 0] });
        const dome = new k.T.Mesh(new k.T.SphereGeometry(1.75, 24, 16), k.glass(0x6fbbe6, 0.3)); dome.position.y = 2.6; dome.userData.noEdge = true; g.add(dome);
        k.cyl(g, 1.1, 1.2, 0.2, SNOW, 0, 1.35, 0, { seg: 16 }); [0.75, 0.58, 0.4].forEach((r, i) => k.cone(g, r, 0.75, GREEN, 0.3, 1.8 + i * 0.42, 0, { seg: 8 })); k.box(g, 0.55, 0.45, 0.5, RED, -0.6, 1.66, -0.1); k.cone(g, 0.5, 0.4, SNOW, -0.6, 2.05, -0.1, { seg: 4, r: [0, 0.78, 0] });
        const s = Array.from({ length: 18 }, (_, i) => [k.ball(g, 0.07, i % 2 ? WHITE : ICE, 0, 2, 0, { flat: 1 }), i]);
        return (dt, t) => s.forEach(([m, i]) => { const u = (t * 0.16 + i / 18) % 1, y = i % 2 ? 1 - u : u, w = Math.sqrt(Math.max(0.05, 1 - Math.pow(y * 2 - 1, 2))); m.position.set(Math.cos(i * 2.4 + t * 0.3) * 1.35 * w, 1.55 + y * 2.3, Math.sin(i * 2.4 + t * 0.3) * 1.35 * w); });
      }],
    'g8-ch5': [
      (g, k) => { // 烤成木炭的竹筷
        for(let i = 0; i < 8; i++) k.ball(g, 0.25, GREY, Math.cos(i * 0.785) * 1.25, 0.7, Math.sin(i * 0.785) * 1.25);
        const f = [[0.5, 1.1, RED], [0.36, 0.85, ORANGE], [0.2, 0.55, SUN]].map(([r, h, c], i) => k.cone(g, r, h, c, 0, 0.62 + h / 2, -i * 0.18, k.glow(c)));
        for(const x of [-1.6, 1.6]) k.box(g, 0.14, 1.9, 0.14, WOOD, x, 1.5, 0); k.box(g, 3.6, 0.12, 0.3, GREY, 0, 2.4, 0);
        for(let i = 0; i < 5; i++){ const z = -0.02, x = -1 + i * 0.5; k.cyl(g, 0.09, 0.09, 1.1, 0x2f2c2b, x, 2.75, z, { r: [0, 0, 0.12] }); k.cyl(g, 0.09, 0.09, 0.6, 0xe0b878, x - 0.1, 3.58, z, { r: [0, 0, 0.12] }); }
        const sm = [0, 1, 2].map(() => fade(k.ball(g, 0.28, 0xe6ebee, 0, 4, 0, { flat: 1 })));
        return (dt, t) => { f.forEach((m, i) => { m.scale.y = 1 + Math.sin(t * 8 + i * 1.7) * 0.18; }); sm.forEach((m, i) => { const u = (t * 0.3 + i / 3) % 1; m.position.set(-0.8 + i * 0.8 + Math.sin(u * 5) * 0.15, 3.9 + u * 1.1, 0); m.scale.setScalar(0.5 + u * 0.8); m.material.opacity = 0.85 - u * 0.8; }); };
      },
      (g, k) => { // 酒精燈和乙醇分子
        k.cyl(g, 0.7, 0.95, 0.9, 0, 1, 1.05, 0, { mat: k.glass(0xb58cf0, 0.75), seg: 16, flat: 1 }); k.cyl(g, 0.3, 0.42, 0.35, WHITE, 1, 1.65, 0); const f = [[0.3, 1, ORANGE], [0.17, 0.6, SUN]].map(([r, h, c], i) => k.cone(g, r, h, c, 1, 1.82 + h / 2, -i * 0.16, k.glow(c)));
        const m = k.group(g, -0.95, 2.3, 0); [[0.38, 0], [-0.38, 0.12]].forEach(([x, y]) => k.ball(m, 0.38, DARK, x, y, 0)); k.ball(m, 0.36, RED, -0.95, -0.25, 0); [[-1.3, -0.5, 0], [0.85, 0.32, 0], [0.55, -0.5, 0.2], [0.5, -0.1, -0.5], [-0.35, 0.68, 0.15], [-0.45, 0.15, -0.55]].forEach(p => k.ball(m, 0.21, WHITE, ...p)); m.scale.setScalar(0.95);
        return (dt, t) => { m.rotation.y = Math.sin(t * 0.8) * 0.7; m.position.y = 2.35 + Math.sin(t * 1.5) * 0.12; f.forEach((q, i) => { q.scale.y = 1 + Math.sin(t * 8 + i * 2) * 0.18; }); };
      },
      (g, k) => { // 毛線球和圍巾
        const y = k.group(g, 0.75, 1.65, 0); k.ball(y, 1.05, RED, 0, 0, 0, { flat: 1 }).userData.noEdge = true; [[0, 0, 0], [1.1, 0.4, 0], [0.5, 1.2, 0], [1.7, 0.9, 0.4], [0.8, 0, 1]].forEach(r => k.ring(y, 1.06, 0.06, 0xf08a7c, 0, 0, 0, { r, flat: 1 }));
        k.cyl(g, 0.07, 0.07, 3, 0xe7c48f, 0.7, 2.6, 0.2, { r: [0, 0, 0.7] }); k.cyl(g, 0.07, 0.07, 3, 0xe7c48f, 0.8, 2.6, -0.1, { r: [0, 0, -0.7] });
        const sc = Array.from({ length: 9 }, (_, i) => k.box(g, 0.8, 0.12, 0.36, [RED, WHITE, GREEN][i % 3], -1.35, 0.66, -1.25 + i * 0.34)); for(const x of [-1.6, -1.35, -1.1]) k.box(g, 0.08, 0.05, 0.35, RED, x, 0.64, -1.55, { flat: 1 });
        return (dt, t) => { y.rotation.z = Math.sin(t * 0.9) * 0.5; y.position.x = 0.75 - Math.sin(t * 0.9) * 0.3; sc.forEach((m, i) => { m.position.y = 0.7 + Math.max(0, Math.sin(t * 2 - i * 0.6)) * 0.16; }); };
      },
      (g, k) => { // 肥皂和泡泡
        k.cyl(g, 1.75, 1.35, 0.5, ICE, 0, 0.85, 0, { seg: 18 }); k.box(g, 1.7, 0.6, 1, 0xffd7a8, 0, 1.35, 0); k.box(g, 1.1, 0.06, 0.5, WHITE, 0, 1.67, 0);
        const b = Array.from({ length: 9 }, (_, i) => { const m = new k.T.Mesh(new k.T.SphereGeometry(0.32 + (i % 3) * 0.1, 14, 10), k.glass([0x4fb4ea, 0xf27fb4, 0x9a7ff0][i % 3], 0.5)); m.userData.noEdge = true; g.add(m); return m; });
        for(let i = 0; i < 7; i++) k.ball(g, 0.24, WHITE, Math.cos(i * 0.9) * 1.25, 1.18, Math.sin(i * 0.9) * 1.05, { flat: 1 });
        return (dt, t) => b.forEach((m, i) => { const u = (t * 0.17 + i / 9) % 1; m.position.set(Math.sin(i * 2.2 + t * 0.5) * (0.5 + u * 1.1), 1.6 + u * 2.9, Math.cos(i * 1.8) * 0.6); m.scale.setScalar(Math.min(1, u * 5) * (u > 0.94 ? 0.01 : 1)); });
      }],
    'g8-ch6': [
      (g, k) => { // 兩個彈簧秤拉鋼圈
        const r = k.group(g, 0, 2.2, 0); k.ring(r, 0.45, 0.1, GREY, 0, 0, 0); k.box(g, 0.3, 1.2, 0.3, WOOD, 0, 1.1, 0.2); k.box(g, 0.08, 0.5, 0.05, RED, 0, 2.2, 0.25, { flat: 1 });
        const s = [1, -1].map(d => { const a = k.group(g, d * 1.6, 2.2, 0); k.box(a, 1, 0.5, 0.34, d > 0 ? BLUE : ORANGE, 0, 0, 0); k.box(a, 0.7, 0.16, 0.04, WHITE, 0, 0, -0.2, { flat: 1 }); const c = Array.from({ length: 6 }, () => k.ring(g, 0.14, 0.035, DARK, 0, 2.2, 0, { r: [0, Math.PI / 2, 0], flat: 1 })); return [a, c, d]; });
        return (dt, t) => { const e = 0.16 + Math.sin(t * 1.5) * 0.16; s.forEach(([a, c, d]) => { a.position.x = d * (1.6 + e); c.forEach((m, i) => { m.position.x = d * (0.58 + (i + 0.5) * (0.52 + e) / 6); }); }); };
      },
      (g, k) => { // 雪橇
        const slope = k.box(g, 4.4, 0.35, 1.9, SNOW, 0, 1.25, 0, { r: [0, 0, 0.3] }); k.box(g, 0.4, 1.3, 1.5, SNOW, 1.6, 1.15, 0); k.cyl(g, 0.1, 0.1, 1.5, WOOD, 1.7, 2.6, 0.6); k.box(g, 0.6, 0.35, 0.05, RED, 1.4, 3.15, 0.6);
        const s = k.group(g, 0, 2, 0); s.rotation.z = 0.3; for(const z of [-0.36, 0.36]){ k.box(s, 1.7, 0.09, 0.1, SUN, 0, 0, z); k.box(s, 0.35, 0.09, 0.1, SUN, -0.95, 0.13, z, { r: [0, 0, -0.9] }); for(const x of [-0.5, 0.5]) k.box(s, 0.09, 0.3, 0.09, DARK, x, 0.17, z); }
        k.box(s, 1.5, 0.12, 0.95, RED, 0, 0.36, 0); k.box(s, 0.6, 0.55, 0.6, GREEN, 0.3, 0.7, 0); k.box(s, 0.62, 0.12, 0.62, SUN, 0.3, 0.72, 0); k.box(s, 0.45, 0.4, 0.5, BLUE, -0.35, 0.62, 0);
        return (dt, t) => { const u = (t * 0.35) % 1, x = u < 0.5 ? 1.05 - 4.2 * u * u * 2 : u < 0.62 ? -1.05 : -1.05 + (u - 0.62) / 0.38 * 2.1; s.position.set(x, 1.52 + x * 0.309, 0); };
      },
      (g, k) => { // 帕斯卡：小活塞推起大活塞
        k.box(g, 3.9, 0.5, 1.2, 0, 0, 0.85, 0, { mat: k.liquid(0x2f94d4), flat: 1 }); const L = [[1.5, 0.36, SUN], [-0.85, 1.02, RED]].map(([x, r, c]) => { const w = k.cyl(g, r - 0.04, r - 0.04, 1, 0, x, 1.5, 0, { mat: k.liquid(0x2f94d4), seg: 16, flat: 1 }); k.cyl(g, r, r, 2, 0, x, 2.05, 0, { mat: k.glass(0x6fb4dc, 0.28), seg: 16, flat: 1 }); return [w, k.cyl(g, r - 0.02, r - 0.02, 0.2, c, x, 2, 0, { seg: 16 })]; });
        const w = k.box(g, 0.34, 0.34, 0.34, DARK, 1.5, 3, 0), car = k.group(g, -0.85, 3, 0); k.box(car, 1.5, 0.4, 0.8, BLUE, 0, 0.32, 0); k.box(car, 0.8, 0.36, 0.7, WHITE, 0, 0.68, 0); for(const x of [-0.45, 0.45]) for(const z of [-0.4, 0.4]) k.cyl(car, 0.18, 0.18, 0.12, DARK, x, 0.16, z, { r: [Math.PI / 2, 0, 0] });
        return (dt, t) => { const u = 0.5 + 0.5 * Math.sin(t * 1.1), h = [1.5 - u * 0.95, 0.65 + u * 0.24]; L.forEach(([q, p], i) => { q.scale.y = h[i]; q.position.y = 1.1 + h[i] / 2; p.position.y = 1.1 + h[i] + 0.1; }); w.position.y = L[0][1].position.y + 0.27; car.position.y = L[1][1].position.y + 0.12; };
      },
      (g, k) => { // 冰山和小船
        k.box(g, 4.4, 1.4, 2.4, 0, 0, 1.25, 0, { mat: k.glass(0x2f94d4, 0.55), flat: 1 });
        const ice = k.group(g, 0.85, 1.9, 0.1); k.cone(ice, 0.85, 1.2, SNOW, 0, 0.62, 0, { seg: 6 }); k.cone(ice, 0.5, 0.8, ICE, 0.5, 0.4, 0.1, { seg: 5 }); k.cone(ice, 1.05, 1.25, 0xbfe9f8, 0.1, -0.6, 0, { seg: 6, r: [Math.PI, 0, 0] });
        const b = k.group(g, -1.15, 2, -0.3); k.box(b, 1.4, 0.4, 0.7, RED, 0, 0, 0); k.box(b, 1.55, 0.12, 0.8, WHITE, 0, 0.24, 0); k.box(b, 0.6, 0.4, 0.5, WHITE, 0.15, 0.5, 0); k.cyl(b, 0.13, 0.13, 0.5, SUN, 0.2, 0.92, 0);
        return (dt, t) => { ice.position.y = 1.92 + Math.sin(t * 1.3) * 0.08; ice.rotation.z = Math.sin(t * 0.9) * 0.05; b.position.y = 2.02 + Math.sin(t * 1.7 + 1) * 0.1; b.rotation.z = Math.sin(t * 1.5) * 0.09; };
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

  /* ---------- 布景：雪人、小木屋、路燈、熱飲攤、冰湖和雪山 ---------- */
  function snowman(k, c, s){
    const g = new k.T.Group(); k.ball(g, 0.95, SNOW, 0, 0.8, 0); k.ball(g, 0.68, SNOW, 0, 2.05, 0); k.ball(g, 0.48, SNOW, 0, 2.98, 0);
    k.ring(g, 0.46, 0.13, c, 0, 2.6, 0, { r: [Math.PI / 2, 0, 0] }); k.box(g, 0.24, 0.75, 0.1, c, 0.28, 2.25, -0.62, { r: [0.2, 0, 0.1] });
    k.cone(g, 0.1, 0.5, ORANGE, 0, 2.98, -0.66, { r: [-Math.PI / 2, 0, 0] }); for(const x of [-0.18, 0.18]) k.ball(g, 0.065, DARK, x, 3.14, -0.44, { flat: 1 }); for(const y of [1.8, 2.12]) k.ball(g, 0.075, DARK, 0, y, -0.68, { flat: 1 });
    k.cyl(g, 0.58, 0.58, 0.08, DARK, 0, 3.36, 0); k.cyl(g, 0.38, 0.4, 0.55, DARK, 0, 3.66, 0); k.cyl(g, 0.41, 0.41, 0.12, c, 0, 3.46, 0);
    for(const x of [-1, 1]) k.box(g, 1.1, 0.08, 0.08, WOOD, x * 1.05, 2.25, 0, { r: [0, 0, x * 0.5] }); g.scale.setScalar(s || 1); return g;
  }
  function cabin(k, c, s){
    const g = new k.T.Group(); for(let i = 0; i < 6; i++) k.box(g, 3.6, 0.42, 3, i % 2 ? 0xa56b3a : 0xb87b46, 0, 0.25 + i * 0.42, 0);
    k.box(g, 0.85, 1.5, 0.1, c, 0, 0.8, -1.55); k.ball(g, 0.07, SUN, -0.25, 0.8, -1.63, { flat: 1 }); for(const x of [-1.15, 1.15]){ k.box(g, 0.75, 0.75, 0.1, 0xffe49a, x, 1.5, -1.52, k.glow(0xffc24a)); k.box(g, 0.9, 0.1, 0.18, WHITE, x, 1.08, -1.58); }
    for(const d of [-1, 1]){ k.box(g, 2.7, 0.2, 3.7, c, d * 1.05, 3.3, 0, { r: [0, 0, -d * 0.7] }); k.box(g, 2.75, 0.22, 3.8, SNOW, d * 1.1, 3.5, 0, { r: [0, 0, -d * 0.7] }); } k.box(g, 1.9, 1, 2.7, 0xb87b46, 0, 3, 0); k.box(g, 0.55, 1.5, 0.55, 0x9a5146, 1.1, 4, 0.7); k.box(g, 0.7, 0.18, 0.7, SNOW, 1.1, 4.8, 0.7);
    g.scale.setScalar(s || 1); return g;
  }
  function lightArch(k, w){ // 燈串拱門
    const g = new k.T.Group(), f = u => 5.4 - (1 - u * u) * 0.8, n = 9, C = [RED, SUN, 0x57c98a, 0x5aa9f0]; for(const s of [-1, 1]){ k.cyl(g, 0.15, 0.2, 5.6, WHITE, s * w, 2.8, 0); for(let i = 0; i < 4; i++) k.cyl(g, 0.2, 0.21, 0.35, RED, s * w, 0.7 + i * 1.35, 0); k.ball(g, 0.32, SNOW, s * w, 5.7, 0); }
    for(let i = 0; i < n; i++){ const a = i / n * 2 - 1, b = (i + 1) / n * 2 - 1; k.ray(g, [a * w, f(a), 0], [b * w, f(b), 0], 0.05, DARK); if(i) k.ball(g, 0.23, C[i % 4], a * w, f(a) - 0.26, 0, k.glow(C[i % 4])); } return g;
  }
  function lamp(k){
    const g = new k.T.Group(); k.cyl(g, 0.28, 0.36, 0.3, DARK, 0, 0.15, 0); k.cyl(g, 0.09, 0.12, 3.2, DARK, 0, 1.8, 0); k.box(g, 0.55, 0.7, 0.55, 0xffe49a, 0, 3.6, 0, k.glow(0xffc24a)); k.cone(g, 0.55, 0.4, SNOW, 0, 4.15, 0, { seg: 4, r: [0, 0.785, 0] }); return g;
  }
  function pine(k, s, lit){
    const g = new k.T.Group(); k.cyl(g, 0.25, 0.32, 1, WOOD, 0, 0.5, 0); [[1.7, 1.6, 1.5], [1.35, 1.5, 2.5], [1, 1.4, 3.45], [0.6, 1.1, 4.3]].forEach(([r, h, y], i) => { k.cone(g, r, h, i % 2 ? 0x3f8f63 : 0x2f7d57, 0, y, 0, { seg: 8 }); k.cone(g, r * 0.62, h * 0.55, SNOW, 0, y + h * 0.24, 0, { seg: 8 }); });
    if(lit){ const C = [RED, SUN, 0x5aa9f0, PINK]; for(let i = 0; i < 26; i++){ const u = i / 26, r = 1.65 * (1 - u * 0.78); k.ball(g, 0.12, C[i % 4], Math.cos(i * 1.1) * r, 1 + u * 3.6, Math.sin(i * 1.1) * r, k.glow(C[i % 4])); } k.ball(g, 0.34, SUN, 0, 5.05, 0, k.glow(0xffd000)); }
    g.scale.setScalar(s || 1); return g;
  }
  function stall(k, c, item){
    const g = new k.T.Group(); k.box(g, 3, 1, 1.3, WOOD, 0, 0.5, 0); k.box(g, 3.1, 0.3, 0.08, WHITE, 0, 0.75, -0.68); for(const x of [-1.4, 1.4]) for(const z of [-0.6, 0.6]) k.box(g, 0.12, 2.8, 0.12, DARK, x, 1.4, z);
    for(let i = 0; i < 7; i++) k.box(g, 0.48, 0.12, 2, i % 2 ? WHITE : c, -1.44 + i * 0.48, 2.85, -0.1, { r: [-0.22, 0, 0] }); k.box(g, 3.3, 0.16, 1.5, SNOW, 0, 3.02, 0.15, { r: [-0.22, 0, 0] });
    for(let i = 0; i < 4; i++) item(g, -1.05 + i * 0.7, i); return g;
  }
  function igloo(k){
    const g = new k.T.Group(), T = k.T, d = new T.Mesh(new T.SphereGeometry(2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), k.mat(SNOW)); d.castShadow = true; g.add(d); k.cyl(g, 0.85, 0.85, 1.2, SNOW, 0, 0.3, -2, { r: [Math.PI / 2, 0, 0], seg: 12 }); k.cyl(g, 0.6, 0.6, 0.06, 0x2f4d68, 0, 0.3, -2.62, { r: [Math.PI / 2, 0, 0], seg: 12, flat: 1 }); return g;
  }

  function scenery(api){
    const k = kit(api), add = (o, x, z, yaw, d) => { api.addPaperCutEdges(o, 25); api.scene.add(api.mountPopUp(o, x, z, yaw || 0, d || 26, -1)); };
    const at = z => { let lo = 0, hi = 1; for(let i = 0; i < 24; i++){ const m = (lo + hi) / 2; if(api.mainCurve.getPoint(m).z > z) lo = m; else hi = m; } return api.mainCurve.getPoint(lo); };
    const Z = api.bridgeZ, E = api.endZ;
    // 主幹道上的燈串拱門和路燈
    [4, -26.5, -56, -138.5, -178.5, -219].forEach(z => add(lightArch(k, 4.6), at(z).x, z, 0, 34));
    [[-5, -8], [5, -37], [-5, -68], [5, -119], [-5, -150], [5, -190]].forEach(([x, z]) => add(lamp(k), at(z).x + x, z, 0, 28));
    // 冰河木橋邊的冬日市集
    add(stall(k, RED, (g, x) => { k.cyl(g, 0.2, 0.16, 0.36, WHITE, x, 1.18, -0.2); k.cyl(g, 0.17, 0.17, 0.04, 0x6b3d22, x, 1.37, -0.2, { flat: 1 }); k.ball(g, 0.09, WHITE, x, 1.42, -0.2, { flat: 1 }); }), 9, Z - 9, -0.45);
    add(stall(k, GREEN, (g, x, i) => { k.ring(g, 0.2, 0.09, [RED, SUN, BLUE, PINK][i], x, 1.12, -0.2, { r: [Math.PI / 2, 0, 0] }); }), 11.5, Z - 18, -0.6);
    add(snowman(k, RED), 7.2, Z + 5.4, 0.2); add(snowman(k, BLUE, 0.8), -7.8, Z + 6.2, -0.3); add(pine(k, 1.1), 15, Z - 11, 0); add(pine(k, 0.9), 14.5, Z + 6, 0); add(lamp(k), 6.3, Z - 14, 0);
    // 路邊點綴（避開各章支線那一側）
    add(cabin(k, RED), -12.5, -13, 0.7); add(snowman(k, GREEN), -7.6, -19, 0.3); add(cabin(k, BLUE), 12.5, -41, -0.7); add(snowman(k, ORANGE), 7.8, -47, -0.3); add(igloo(k), -11, -74, 0.6); add(snowman(k, PURPLE), -7.6, -82, 0.3);
    add(cabin(k, GREEN), 12.5, -127, -0.7); add(igloo(k), -11.5, -156, 0.6); add(snowman(k, RED), -7.6, -165, 0.3); add(cabin(k, ORANGE), 12.5, -197, -0.7); add(snowman(k, BLUE), 7.8, -206, -0.3);
    // 終點：結冰的湖、點燈的大樹、小鎮和雪山
    const T = k.T, lake = new T.Mesh(new T.PlaneGeometry(240, 46), new T.MeshStandardMaterial({ color: 0xffffff, map: api.iceTex, roughness: 0.25 })); lake.rotation.x = -Math.PI / 2; lake.position.set(0, 0.03, E - 17 - 23); api.scene.add(lake);
    add(lightArch(k, 5), 0, E + 5, 0, 36); add(pine(k, 1.75, true), 0, E - 11.5, 0, 60); add(cabin(k, RED, 1.05), 9.5, E - 7, -0.5, 44); add(cabin(k, BLUE, 1.05), -9.5, E - 7, 0.5, 44); add(cabin(k, GREEN, 0.95), 16.5, E - 3, -0.9, 44); add(igloo(k), -16, E - 2.5, 0.8, 44);
    add(snowman(k, GREEN), 4.6, E - 6.5, -0.2, 40); add(snowman(k, RED, 0.85), -4.4, E - 6.5, 0.3, 40); add(lamp(k), 5, E + 0.5, 0, 36); add(lamp(k), -5, E + 0.5, 0, 36);
    const mt = new T.Group(); [[-62, 26, 34], [-36, 34, 42], [-10, 27, 30], [16, 38, 46], [44, 30, 38], [70, 36, 42]].forEach(([x, h, r], i) => { k.cone(mt, r * 0.62, h, i % 2 ? 0x7fa3c4 : 0x93b4d1, x, h / 2 - 1, (i % 2) * -7, { seg: 5, flat: 1, r: [0, i, 0] }); k.cone(mt, r * 0.62 * 0.45, h * 0.45, SNOW, x, h * 0.775 - 0.7, (i % 2) * -7, { seg: 5, flat: 1, r: [0, i, 0] }); }); mt.position.set(0, 0, E - 66); api.scene.add(mt);
    const sk = [0, 1, 2].map(i => { const s = k.group(api.scene, i * 6 - 6, 0.03, E - 27); k.cyl(s, 0.28, 0.42, 1, [RED, BLUE, SUN][i], 0, 0.8, 0); k.ball(s, 0.3, 0xffd9b0, 0, 1.55, 0); k.cone(s, 0.31, 0.45, [SUN, RED, GREEN][i], 0, 1.92, 0); for(const x of [-0.16, 0.16]) k.box(s, 0.12, 0.35, 0.35, DARK, x, 0.2, 0); return s; });
    let t = 0; api.animated.push(dt => { const c = api.car(); if(c && c.z > E + 60) return; t += dt; sk.forEach((s, i) => { const a = t * (0.5 + i * 0.12) + i * 2.1; s.position.set(Math.cos(a) * (9 + i * 2), 0.03, E - 27 + Math.sin(a) * 4.5); s.rotation.y = -a; s.rotation.z = 0.12; }); });
  }
  window.WINTER_LANDMARKS = { stations, scenery };
})();
