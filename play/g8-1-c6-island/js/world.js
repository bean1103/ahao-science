// 3D 積木原子群島（Three.js r160）：積木底板小島、地標（原子積木塔、電解水裝置、元素檢驗台、碳原子、積木週期表、分子拼裝台）、積木橋、居民、動物、冒險者、巨大原子與積木城市遠景、氦氣球與積木船、日夜燈光、運鏡、地面漫遊
// 只負責畫面；Three.js 載入失敗或沒有 WebGL 時，main.js 會改用文字清單版。

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = k => k * k * (3 - 2 * k);
const TAU = Math.PI * 2;
const SURF = 0.53;      // 島面高度
const SEA = -0.9;       // 海面高度
const EYE = 1.55;       // 漫遊時眼睛高度

export function nightFactor(h) {
  if (h >= 7 && h < 17) return 0;
  if (h >= 17 && h < 19.5) return (h - 17) / 2.5;
  if (h >= 19.5 || h < 4.5) return 1;
  return 1 - (h - 4.5) / 2.5;
}
function warmFactor(h) { return Math.max(0, 1 - Math.min(Math.abs(h - 18), Math.abs(h - 6)) / 1.8); }

export async function createWorld(container, C, hooks) {
  const THREE = await import('three');
  const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');

  const narrow = () => innerWidth <= 700;
  const MOBILE = narrow();
  const renderer = new THREE.WebGLRenderer({ antialias: true });   // 沒有 WebGL 會丟錯 → 文字清單版
  const hiDPR = Math.min(window.devicePixelRatio || 1, MOBILE ? 1.5 : 2);
  renderer.setPixelRatio(hiDPR);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e6f3ff');
  scene.fog = new THREE.Fog('#e6f3ff', 150, 520);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 1000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.enablePan = false; controls.minDistance = 9; controls.maxDistance = 150;
  controls.maxPolarAngle = 1.42; controls.rotateSpeed = 0.7;
  controls.addEventListener('start', () => { if (!cinema && !camAnim) hooks.userMoved && hooks.userMoved(); });

  let motion = 1, low = false;
  const anims = [];
  const glowMats = [];      // 夜晚會更亮的材質
  const pointLights = [];   // 夜燈（最多 4 盞）
  const matCache = new Map();
  const hiOnly = [];        // 低畫質時藏起來的裝飾

  /* ---------- 小工具 ---------- */
  const M = (hex, o) => {
    const k = hex + (o ? JSON.stringify(o) : '');
    if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial(Object.assign({ color: hex, flatShading: true, roughness: 0.85, metalness: 0 }, o || {})));
    return matCache.get(k);
  };
  const glowMat = (hex, max, base) => {
    const m = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: base || 0, flatShading: true, roughness: 0.5 });
    glowMats.push({ m, max: max || 2, base: base || 0 });
    return m;
  };
  const mesh = (geo, mat, x, y, z, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = cast; m.receiveShadow = true;
    return m;
  };
  const cyl = (rt, rb, h, seg, mat, x, y, z) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat, x, y, z);
  const cone = (r, h, seg, mat, x, y, z) => mesh(new THREE.ConeGeometry(r, h, seg || 8), mat, x, y, z);
  const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const sph = (r, mat, x, y, z, ws = 10, hs = 8) => mesh(new THREE.SphereGeometry(r, ws, hs), mat, x, y, z);
  const ico = (r, mat, x, y, z, d = 0) => mesh(new THREE.IcosahedronGeometry(r, d), mat, x, y, z);
  const grp = (x, z, rot) => { const g = new THREE.Group(); g.position.set(x || 0, SURF, z || 0); g.rotation.y = rot || 0; return g; };
  const polar = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];
  const faceOut = a => -a + Math.PI / 2;      // 讓物件的 +z 面朝 a 方向
  function beam(p1, p2, r, mat) {             // 兩點之間的細圓柱
    const d = p2.clone().sub(p1), L = d.length();
    const m = mesh(new THREE.CylinderGeometry(r, r, L, 5), mat, 0, 0, 0, false);
    m.position.copy(p1).add(p2).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  }

  const emojiTex = {};
  function emojiSprite(ch, size) {
    if (!emojiTex[ch]) {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const x = c.getContext('2d');
      x.font = '92px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 64, 72);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      emojiTex[ch] = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false });
    }
    const s = new THREE.Sprite(emojiTex[ch]);
    s.scale.set(size, size, 1);
    return s;
  }
  function haloTex(inner, outer) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, inner); g.addColorStop(1, outer);
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  /* ---------- 天空穹頂（漸層）、日月光暈、星星 ---------- */
  const skyU = { top: { value: new THREE.Color('#8fb0cf') }, hor: { value: new THREE.Color('#e6f3ff') } };
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(460, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.6 + 0.04, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, pow(h, 0.75)), 1.0); }'
  }));
  skyDome.renderOrder = -10; scene.add(skyDome);

  const hemi = new THREE.HemisphereLight('#e6f0ff', '#7a6a5e', 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 1.25);
  sun.castShadow = true;
  const ss = MOBILE ? 1024 : 2048;
  sun.shadow.mapSize.set(ss, ss);
  const sc = sun.shadow.camera; sc.left = -42; sc.right = 42; sc.top = 42; sc.bottom = -42; sc.near = 5; sc.far = 170;
  sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  scene.add(sun); scene.add(sun.target);
  const sunBall = sph(9, new THREE.MeshBasicMaterial({ color: '#ffe8a0', fog: false }), 0, 0, 0, 16, 12); sunBall.castShadow = false; scene.add(sunBall);
  const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex('rgba(255,230,160,0.85)', 'rgba(255,200,120,0)'), transparent: true, depthWrite: false, fog: false })); sunHalo.scale.set(70, 70, 1); scene.add(sunHalo);
  const moonBall = sph(7, new THREE.MeshBasicMaterial({ color: '#eef2ff', fog: false }), 0, 0, 0, 16, 12); moonBall.castShadow = false; scene.add(moonBall);
  const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex('rgba(210,220,255,0.6)', 'rgba(160,170,255,0)'), transparent: true, depthWrite: false, fog: false })); moonHalo.scale.set(50, 50, 1); scene.add(moonHalo);
  const starGeo = new THREE.BufferGeometry(); const sp = [];
  const sr = rng(5); for (let k = 0; k < 1300; k++) { const a = sr() * 6.28, e = 0.05 + sr() * 1.45, R = 420; sp.push(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R); }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  scene.add(new THREE.Points(starGeo, starMat));

  /* ---------- 畫字用的貼圖 ---------- */
  function drawTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const TF = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  function plate(g, w, h, tex, x, y, z, basic) {     // 貼著圖的薄板，正面朝 +z
    const m = basic ? new THREE.MeshBasicMaterial({ map: tex, transparent: true }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, transparent: true });
    const p = mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, false); g.add(p); return p;
  }
  function tag(g, str, x, y, z, s, col) {     // 永遠面向鏡頭的小牌子
    const t = drawTex(256, 96, c => { c.fillStyle = col || '#22313f'; c.beginPath(); c.roundRect ? c.roundRect(4, 4, 248, 88, 30) : c.rect(4, 4, 248, 88); c.fill(); c.fillStyle = '#fff'; c.font = `700 50px ${TF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(str, 128, 52); });
    const sp3 = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp3.scale.set(s, s * 0.375, 1); sp3.position.set(x, y, z); sp3.raycast = () => {}; g.add(sp3); return sp3;
  }
  const hash1 = k => { const v = Math.sin(k * 127.1) * 43758.5453; return v - Math.floor(v); };
  const eye = (g, x, y, z, r = 0.025) => g.add(sph(r, M('#1b1b1b'), x, y, z, 5, 4), sph(r * 0.4, M('#ffffff'), x + r * 0.4, y + r * 0.5, z + r * 0.8, 4, 3));
  const glassM = (col, op) => new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: op, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  /* ---------- 積木小工具 ---------- */
  const V3 = (a, b, c) => new THREE.Vector3(a, b, c);
  const VOLC = new THREE.Vector3(-34, 0, -150);
  const CANDY = ['#e23b2e', '#ffc928', '#2fa24f', '#2f7be0', '#ff8a2a', '#9a5fd0', '#ffffff'];
  const DARK = M('#333b49'), GOLDM = M('#f2b81c', { roughness: 0.35 }), STEEL = M('#cfd7df', { metalness: 0.35, roughness: 0.35 }), GREY = M('#c3ccd6'), WHITE = M('#fbfcff'), REDL = M('#e23b2e', { roughness: 0.4 });
  const EL = { H: '#f4f6fa', O: '#e23b2e', C: '#3a3f4a', N: '#2f6fe0', S: '#ffd02e', He: '#ffd9a0' };
  const ball = (r, col, x, y, z, seg = 18) => sph(r, M(col, { flatShading: false, roughness: 0.35 }), x, y, z, seg, Math.round(seg * 0.7));
  const U = 0.4;       // 一個凸點的間距
  function mergeGeo(list) {
    const P = [], N = []; list.forEach(g => { const h = g.toNonIndexed(); P.push(...h.attributes.position.array); N.push(...h.attributes.normal.array); });
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return o;
  }
  const brickGeos = {};
  function brickGeo(nx, nz, h) {      // 上面有凸點的積木，底面在 y＝0
    const k = `${nx},${nz},${h}`; if (brickGeos[k]) return brickGeos[k];
    const L = [new THREE.BoxGeometry(nx * U - 0.02, h, nz * U - 0.02).translate(0, h / 2, 0)];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) L.push(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 8).translate((i - (nx - 1) / 2) * U, h + 0.045, (j - (nz - 1) / 2) * U));
    return brickGeos[k] = mergeGeo(L);
  }
  function brick(g, nx, nz, h, col, x, y, z, ry = 0) { const m = mesh(brickGeo(nx, nz, h), typeof col === 'string' ? M(col, { roughness: 0.45 }) : col, x, y, z); m.rotation.y = ry; g.add(m); return m; }
  function ringBricks(g, R, y, h, n, cols, depth = 0.5, off = 0) {      // 一圈積木
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(TAU * R / n * 0.985, h * 0.97, depth), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 0.45 }), n), o = new THREE.Object3D(), c = new THREE.Color();
    for (let k = 0; k < n; k++) { const a = (k + off) / n * TAU; o.position.set(Math.cos(a) * (R - depth / 2), y + h / 2, Math.sin(a) * (R - depth / 2)); o.rotation.y = faceOut(a); o.updateMatrix(); im.setMatrixAt(k, o.matrix); im.setColorAt(k, c.set(cols[k % cols.length])); }
    im.castShadow = im.receiveShadow = true; g.add(im); return im;
  }
  function molecule(g, atoms, bonds, x, y, z, s) {       // 球棒模型：atoms＝[元素, x, y, z]
    const q = new THREE.Group(); q.position.set(x, y, z); q.scale.setScalar(s); g.add(q); const R = { H: 0.3, O: 0.42, C: 0.45, N: 0.43, He: 0.4 };
    q.userData.atoms = atoms.map(([e, a, b, c]) => { const m = ball(R[e], EL[e], a, b, c); q.add(m); return m; });
    q.userData.bonds = bonds.map(([i, j]) => { const m = beam(V3(...atoms[i].slice(1)), V3(...atoms[j].slice(1)), 0.09, GREY); q.add(m); return m; }); return q;
  }
  const MOL = {
    H2O: [[['O', 0, 0.15, 0], ['H', -0.62, -0.33, 0], ['H', 0.62, -0.33, 0]], [[0, 1], [0, 2]]],
    CO2: [[['C', 0, 0, 0], ['O', -0.95, 0, 0], ['O', 0.95, 0, 0]], [[0, 1], [0, 2]]],
    O2: [[['O', -0.38, 0, 0], ['O', 0.38, 0, 0]], [[0, 1]]],
    NH3: [[['N', 0, 0.2, 0], ['H', 0.68, -0.2, 0], ['H', -0.34, -0.2, 0.59], ['H', -0.34, -0.2, -0.59]], [[0, 1], [0, 2], [0, 3]]],
    CH4: [[['C', 0, 0, 0], ['H', 0, 0.8, 0], ['H', 0.75, -0.27, 0], ['H', -0.38, -0.27, 0.65], ['H', -0.38, -0.27, -0.65]], [[0, 1], [0, 2], [0, 3], [0, 4]]]
  };
  const nucleusPos = (n, r) => Array.from({ length: n }, (_, k) => { const y = 1 - (k + 0.5) / n * 2, a = k * 2.39996, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q * r, y * r, Math.sin(a) * q * r]; });
  function orbit(g, r, n, spd, tx, tz, er, wire) {       // 一圈電子軌道
    const q = new THREE.Group(); q.rotation.set(tx, 0, tz); g.add(q); const t = mesh(new THREE.TorusGeometry(r, wire, 6, 56), glowMat('#8fc4ff', 1.0, 0.25), 0, 0, 0, false); t.rotation.x = Math.PI / 2; q.add(t);
    const e = Array.from({ length: n }, () => { const b = sph(er, glowMat('#2f7be0', 1.6, 0.45), 0, 0, 0, 14, 10); q.add(b); return b; }); anims.push(tm => e.forEach((b, k) => { const a = tm * spd * motion + k / n * TAU; b.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); })); return q;
  }
  const steamMat = new THREE.SpriteMaterial({ map: haloTex('rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, opacity: 0.6 });
  function steam(g, x, y, z, s, n = 4, h = 3) {      // 往上飄的煙
    const a = []; for (let k = 0; k < (MOBILE ? Math.ceil(n / 2) : n); k++) { const p = new THREE.Sprite(steamMat); p.raycast = () => {}; g.add(p); a.push(p); }
    anims.push(t => a.forEach((p, k) => { const u = (t * 0.16 * motion + k / a.length) % 1, r = Math.sin(u * Math.PI) * s * (0.6 + u); p.visible = r > 0.02; p.scale.set(r, r, 1); p.position.set(x + Math.sin(u * 5 + k * 2) * s * 0.25, y + u * h, z + Math.cos(u * 4 + k) * s * 0.15); }));
  }
  /* ---------- 遠景：巨大的原子、積木塔、橡皮小鴨、積木城市天際線 ---------- */
  const far = (x, z) => { const g = new THREE.Group(); g.position.set(x, SEA - 0.6, z); g.rotation.y = Math.atan2(-x, -z); return g; };
  const flat = g => { g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); scene.add(g); return g; };
  function farAtom(x, z) {
    const g = far(x, z); [[10, 5, '#e23b2e'], [8, 4, '#ffc928'], [6, 3, '#2f7be0']].forEach(([n, d, c], k) => { const b = brick(g, n, d, 1, c, 0, k * 4, 0); b.scale.set(4, 4, 4); }); const q = new THREE.Group(); q.position.y = 38; g.add(q);
    nucleusPos(14, 5.4).forEach((p, k) => q.add(ball(4.2, k % 2 ? '#e23b2e' : '#c3ccd6', ...p))); orbit(q, 17, 2, 0.5, 0.5, 0.2, 2.1, 0.35); orbit(q, 23, 3, -0.38, -0.55, 0.5, 2.1, 0.35); orbit(q, 29, 3, 0.3, 0.2, -0.75, 2.1, 0.35); anims.push(t => { q.rotation.y = t * 0.08 * motion; }); return flat(g);
  }
  function farStack(x, z, s, cols) { const g = far(x, z); g.rotation.y += 0.5; cols.forEach((c, k) => { const b = brick(g, 6 - (k % 3), 3, 1.0, c, (k % 2) * 2 * s, k * 3 * s, 0, k % 2 ? 0.25 : 0); b.scale.setScalar(3 * s); }); return flat(g); }
  function farDuck(x, z, s) { const g = far(x, z), y = '#ffd43b'; const b = ball(6, y, 0, 3.6, 0, 24); b.scale.set(1, 0.8, 1.3); const t = cone(3, 6, 10, M(y), 0, 6, -7); t.rotation.x = -0.9; const k = ball(1.7, '#ff8a2a', 0, 11, 6.4); k.scale.set(1.4, 0.5, 1.2); g.add(b, t, ball(4, y, 0, 11.4, 3.2, 22), k, ball(0.6, '#1b1b1b', -1.8, 12.6, 6.3, 8), ball(0.6, '#1b1b1b', 1.8, 12.6, 6.3, 8)); g.scale.setScalar(s); anims.push(tm => { g.rotation.z = Math.sin(tm * 0.8 * motion + x) * 0.05; }); return flat(g); }
  farAtom(VOLC.x, VOLC.z);
  hiOnly.push(farStack(74, -128, 1.5, ['#2fa24f', '#ffc928', '#e23b2e', '#2f7be0']), farStack(-126, -88, 1.3, ['#ff8a2a', '#ffffff', '#9a5fd0']), farDuck(136, -48, 1.5), farStack(-140, 26, 1.2, ['#2f7be0', '#ffc928']), farStack(26, -176, 1.8, ['#e23b2e', '#ffffff', '#2fa24f', '#ffc928', '#2f7be0']), farDuck(-98, 112, 1.1), farStack(120, 84, 1.1, ['#9a5fd0', '#2fa24f']));
  const silMat = new THREE.MeshBasicMaterial({ color: '#a9c8ea', fog: false }), silMat2 = new THREE.MeshBasicMaterial({ color: '#c2d9f2', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes); silhouettes.userData.rim = silMat2;
  [[silMat2, 72, 256, 26], [silMat, 60, 238, 15]].forEach(([m, n, r, h0], j) => { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, n * 2), o = new THREE.Object3D(); for (let k = 0; k < n; k++) { const a = (k + j * 0.5) / n * TAU, h = (h0 + Math.floor(hash1(k + j * 90) * 5) * 6), w = TAU * r / n * 1.02; for (let i = 0; i < 2; i++) { o.position.set(Math.cos(a) * r, SEA + (i ? h + 1.6 : h / 2), Math.sin(a) * r); o.rotation.y = faceOut(a); o.scale.set(i ? w * 0.42 : w, i ? 3.2 : h, i ? 6 : 10); o.updateMatrix(); im.setMatrixAt(k * 2 + i, o.matrix); } } silhouettes.add(im); });
  hiOnly.push(silhouettes);
  /* ---------- 海：藍色的積木底板 ---------- */
  const SEAN = 350, seaTex = drawTex(SEAN, SEAN, (x, w) => {      // 一格＝一個凸點，深淺不同的藍色排成波浪
    const C2 = ['#2f86e0', '#3a92ea', '#54a6f2', '#8cc8fb']; for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) { const v = Math.sin(i * 0.21 + Math.sin(j * 0.13) * 2.2) + Math.sin(j * 0.34 + Math.sin(i * 0.09) * 2.6) * 0.8 + hash1(i * 7 + j * 131) * 0.5; x.fillStyle = C2[v > 1.72 ? 3 : v > 1.0 ? 2 : v > -0.1 ? 1 : 0]; x.fillRect(i, j, 1, 1); }
  }); seaTex.magFilter = THREE.NearestFilter;
  const studTile = fn => { const n = 64, t = drawTex(n, n, x => { const d = x.createImageData(n, n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) d.data.set(fn((i + 0.5) / n - 0.5, 0.5 - (j + 0.5) / n), (j * n + i) * 4); x.putImageData(d, 0, 0); }); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(SEAN, SEAN); t.anisotropy = 8; return t; };
  const seaN = studTile((x, y) => { const r = Math.hypot(x, y), s = Math.max(0, 1 - Math.abs(r - 0.3) / 0.05) * 0.8; return [128 + x / (r || 1) * s * 127, 128 + y / (r || 1) * s * 127, 128 + Math.sqrt(1 - s * s) * 127, 255]; });
  const seaAO = studTile((x, y) => { const r = Math.hypot(x, y), v = 255 - 150 * Math.max(0, 1 - Math.abs(r - 0.345) / 0.05); return [v, v, v, 255]; });
  const seaGeo = new THREE.PlaneGeometry(SEAN * 2, SEAN * 2, 64, 64);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', map: seaTex, normalMap: seaN, aoMap: seaAO, aoMapIntensity: 1, roughness: 0.4 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = SEA; sea.receiveShadow = true;
  scene.add(sea);
  const seaPos = seaGeo.attributes.position, seaBase = Float32Array.from(seaPos.array);
  let seaFrame = 0;
  function animateSea(t) {
    if (!motion || (seaFrame++ % (low ? 3 : 2))) return;
    const a = seaPos.array;
    for (let i = 0; i < a.length; i += 3) { const x = seaBase[i], y = seaBase[i + 1]; a[i + 2] = Math.sin(x * 0.08 + t * 0.9) * 0.16 + Math.cos(y * 0.1 + t * 1.1) * 0.14; }
    seaPos.needsUpdate = true;
  }
  const foams = [];

  /* ---------- 島的底座：圓形積木底板，上面用凸點拼出圖案 ---------- */
  const mosaic = {        // (i, j)＝離中心幾格，r＝離中心的距離（0～1）
    11: (i, j, r) => r > 0.93 ? CANDY[Math.floor((Math.atan2(j, i) + Math.PI) / TAU * 24) % 6] : r > 0.86 ? '#ffffff' : (i + j) % 2 ? '#e3ebf4' : '#eef3f9',
    21: (i, j, r) => { const d = Math.hypot(i, j + 4) / 9, drop = j < -4 ? Math.abs(i) < (j + 15) * 0.62 && j > -15 : Math.hypot(i, j + 1) < 7.6; return r > 0.93 ? '#1f6fb5' : drop ? (i < 0 ? '#ffffff' : '#ff9d90') : (i * 3 + j * 5) % 7 ? '#a8dcfb' : '#bfe6fd'; },
    22: (i, j, r) => { const a = (Math.atan2(j, i) + Math.PI) / TAU * 16; return r > 0.93 ? '#b98312' : Math.floor(a) % 2 ? '#ffd966' : '#ffe799'; },
    23: (i, j, r) => { const d = Math.hypot(i, j); return r > 0.93 ? '#b3261e' : Math.abs(d - 6) < 0.6 || Math.abs(d - 11) < 0.6 ? '#e8776c' : '#ffd8d2'; },
    24: (i, j, r) => r > 0.93 ? '#7a3fa0' : i < -9 ? '#ffb3a7' : i < -6 ? '#ffd79a' : i > 9 ? '#c9a9ee' : i > 6 ? '#a7e3b4' : (i + j) % 2 ? '#e9dcf7' : '#f1e8fb',
    25: (i, j, r) => { const y = Math.round(j / 5), ox = (y & 1) ? 3 : 0, x = i - Math.round((i - ox) / 6) * 6 - ox, d = Math.hypot(x, j - y * 5); return r > 0.93 ? '#1d7548' : d < 1.3 ? '#4fb878' : d < 2.6 ? '#d9f5e2' : '#a9e3bd'; }
  };
  const SIDE = { 11: ['#e23b2e', '#ffc928', '#2fa24f', '#2f7be0', '#ff8a2a', '#9a5fd0'], 21: ['#2f7be0', '#8cc8fb', '#ffffff'], 22: ['#f2b81c', '#c99212', '#ffe07a'], 23: ['#e23b2e', '#ffffff', '#ff8a7d'], 24: ['#9a5fd0', '#ffc928', '#c9a9ee', '#2fa24f'], 25: ['#2fa24f', '#8fdaa8', '#ffffff'] };
  const studGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.045, 8);
  function buildIsland(R, seed, lushSide, facing, round) {
    const g = new THREE.Group(), r = rng(seed), RR = R * 1.04, N = Math.round(RR / 0.21), cell = RR * 2 / N, fn = mosaic[seed], px = 1024 / N, cells = [];
    const top = mesh(new THREE.CircleGeometry(RR, 56), new THREE.MeshStandardMaterial({ map: drawTex(1024, 1024, x => {
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = i - (N - 1) / 2, b = j - (N - 1) / 2, d = Math.hypot(a, b) / (N / 2); if (d > 1.06) continue; const c = fn(Math.round(a), Math.round(b), d); x.fillStyle = c; x.fillRect(i * px, j * px, px + 1, px + 1); x.fillStyle = 'rgba(40,60,90,.16)'; x.beginPath(); x.arc((i + 0.55) * px, (j + 0.56) * px, px * 0.33, 0, TAU); x.fill(); x.fillStyle = c; x.beginPath(); x.arc((i + 0.5) * px, (j + 0.5) * px, px * 0.3, 0, TAU); x.fill(); if (d < 0.97) cells.push([a * cell, b * cell, c]); }
    }), roughness: 0.6 }), 0, SURF - 0.02, 0, false); top.rotation.x = -Math.PI / 2; g.add(top);
    if (!MOBILE) { const im = new THREE.InstancedMesh(studGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45, flatShading: true }), cells.length), m4 = new THREE.Matrix4(), c = new THREE.Color(); cells.forEach(([x, z, col], k) => { m4.setPosition(x, SURF, z); im.setMatrixAt(k, m4); im.setColorAt(k, c.set(col)); }); im.receiveShadow = true; im.raycast = () => {}; g.add(im); hiOnly.push(im); }
    g.add(cyl(R * 1.0, R * 1.0, 3.0, 48, M(SIDE[seed][0]), 0, SURF - 1.56, 0)); const n = Math.round(R * 4);
    ringBricks(g, RR, SURF - 0.2, 0.18, n, [SIDE[seed][0]], 0.5); for (let k = 0; k < 3; k++) ringBricks(g, RR, SURF - 0.72 - k * 0.52, 0.52, n, SIDE[seed], 0.5, k % 2 ? 0.5 : 0);
    const foamM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }), f = mesh(new THREE.RingGeometry(R * 1.1, R * 1.2, 24), foamM, 0, SEA + 0.4, 0, false); f.rotation.x = -Math.PI / 2; g.add(f); foams.push({ m: f, ph: r() * 6 });
    for (let k = 0; k < 9; k++) { const [x, z] = polar(lushSide + (r() - 0.5) * 2, R * (0.64 + r() * 0.26)); brick(g, 1 + (k % 2), 1, 0.16, CANDY[k % 7], x, SURF + 0.03, z, r() * 6); }      // 散落的小積木
    for (let k = 0; k < 12; k++) { const [x, z] = polar(k * TAU / 12 + 0.13, R * 0.965), l = sph(0.09, glowMat(CANDY[k % 7], 2.2, 0.15), x, SURF + 0.09, z, 7, 5); l.castShadow = false; g.add(l); }
    return { g, r };
  }
  function ballPool(g, x, y, z, rad) {          // 球池：一顆顆原子球在裡面滾
    const q = new THREE.Group(); q.position.set(x, y, z); g.add(q); ringBricks(q, rad * 1.1, 0, 0.3, 16, ['#e23b2e', '#ffffff'], 0.22); ringBricks(q, rad * 1.1, 0.3, 0.3, 16, ['#ffffff', '#e23b2e'], 0.22, 0.5);
    const bs = []; for (let k = 0; k < 34; k++) { const d = Math.sqrt((k + 0.5) / 34) * rad * 0.8, a = k * 2.4, b = ball(0.19, Object.values(EL)[k % 5], Math.cos(a) * d, 0.42 + (k % 3) * 0.07, Math.sin(a) * d, 10); q.add(b); bs.push([b, b.position.y]); } anims.push(t => bs.forEach(([b, h], k) => { b.position.y = h + Math.max(0, Math.sin(t * 2.2 * motion + k * 1.7)) * 0.14; }));
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#ffffff'), s2 = M('#ffc928');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = cyl(0.33, 0.33, 0.05, 16, k % 2 ? s1 : s2, x, SURF + 0.025, z); s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = box(0.5, 0.05, 0.5, s1, x, SURF + 0.03, z); s.rotation.y = -facing; s.castShadow = false; g.add(s); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#ffffff'), n = 7, rr = R * 0.88;
    let prev = null;
    for (let k = 0; k <= n; k++) {
      const [x, z] = polar(lerp(a0, a1, k / n), rr);
      g.add(box(0.1, 0.55, 0.1, wood, x, SURF + 0.27, z));
      if (prev) {
        const dx = x - prev.x, dz = z - prev.z, len = Math.hypot(dx, dz);
        for (const hh of [0.2, 0.42]) { const rail = box(len, 0.06, 0.05, wood, (x + prev.x) / 2, SURF + hh, (z + prev.z) / 2); rail.rotation.y = -Math.atan2(dz, dx); g.add(rail); }
      }
      prev = { x, z };
    }
  }
  function flask(g, x, z, rot, col = '#3fbf5a') {     // 冒泡的錐形瓶
    const q = grp(x, z, rot); brick(q, 3, 3, 0.4, '#c3ccd6', 0, 0, 0); const lq = cyl(0.36, 0.52, 0.45, 18, M(col, { transparent: true, opacity: 0.85, roughness: 0.2 }), 0, 0.74, 0), gl = cyl(0.16, 0.58, 1.0, 18, glassM('#eaf6ff', 0.32), 0, 1.0, 0), nk = cyl(0.16, 0.16, 0.4, 14, glassM('#eaf6ff', 0.32), 0, 1.68, 0); [lq, gl, nk].forEach(m => { m.castShadow = false; }); q.add(lq, gl, nk); const bs = [0, 1, 2, 3].map(() => { const b = sph(0.06, WHITE, 0, 0, 0, 7, 5); b.castShadow = false; q.add(b); return b; }); anims.push(t => bs.forEach((b, k) => { const u = (t * 0.5 * motion + k / 4) % 1; b.position.set(Math.cos(k * 2.4) * 0.2 * (1 - u), 0.6 + u * 1.2, Math.sin(k * 2.4) * 0.2 * (1 - u)); })); steam(q, 0, 1.9, 0, 0.6, 3, 1.4); g.add(q);
  }
  function bench(g, x, z, rot) {
    const q = grp(x, z, rot), w = M('#2f7be0');
    q.add(box(1, 0.08, 0.36, w, 0, 0.38, 0)); q.add(box(1, 0.3, 0.06, w, 0, 0.6, -0.16));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {       // 疊起來的積木堆
    [[4, 2, '#e23b2e', 0, 0, 0, 0], [2, 2, '#ffc928', 1.15, 0, 0.35, 0.4], [3, 2, '#2f7be0', 0.1, 1, 0, 0.15], [2, 2, '#2fa24f', -0.05, 2, 0.05, -0.2]].forEach(([a, b, c, dx, k, dz, ry]) => brick(g, a, b, 0.4, c, x + dx, SURF + k * 0.4, z + dz, ry));
  }
  function signpost(g, x, z, rot, col) {
    const q = grp(x, z, rot);
    q.add(cyl(0.05, 0.05, 1.2, 6, M('#6b4a2f'), 0, 0.6, 0));
    q.add(box(0.9, 0.36, 0.06, M(col), 0, 1.0, 0.04));
    g.add(q);
  }
  function lamp(g, x, z, withLight) {
    g.add(cyl(0.05, 0.07, 1.9, 6, M('#30323e'), x, SURF + 0.95, z));
    g.add(cone(0.22, 0.2, 6, M('#30323e'), x, SURF + 2.15, z));
    g.add(sph(0.16, glowMat('#ffe9a0', 2.4, 0.2), x, SURF + 1.98, z, 8, 6));
    if (withLight && pointLights.length < 4) { const pl = new THREE.PointLight('#ffd98a', 0, 16, 1.6); pl.position.set(x, SURF + 2.1, z); g.add(pl); pointLights.push(pl); }
  }
  function tree(g, x, z, s) {      // 積木松樹
    const q = grp(x, z, x * 3); q.scale.setScalar(s); brick(q, 1, 1, 0.5, '#8a5a34', 0, 0, 0); [[5, 0], [4, 1], [3, 2], [2, 3], [1, 4]].forEach(([n, k]) => brick(q, n, n, 0.4, k % 2 ? '#37b35c' : '#2a9449', 0, 0.5 + k * 0.4, 0, k * 0.18)); g.add(q);
  }
  function roundTree(g, x, z, s) {      // 開花的積木樹
    const q = grp(x, z, x); q.scale.setScalar(s); brick(q, 1, 1, 1.0, '#8a5a34', 0, 0, 0); [[4, 4, 0, 0.95, 0, '#4fbf5f'], [5, 3, 0.05, 1.4, 0, '#63cc70'], [3, 4, 0, 1.85, 0.05, '#4fbf5f'], [2, 2, 0, 2.3, 0, '#63cc70']].forEach(([a, b, px, y, pz, c]) => brick(q, a, b, 0.45, c, px, y, pz)); [[0.75, 1.5, 0.62], [-0.7, 1.95, 0.75], [0.3, 1.1, 0.85], [-0.8, 1.2, -0.5], [0.62, 2.0, -0.7]].forEach(([a, b, c], k) => q.add(ball(0.15, k % 2 ? '#ffffff' : '#ff7fb0', a, b, c, 9))); g.add(q);
  }
  function jars(g, x, z) {  // 四罐元素：碳、硫、銅、溴
    const q = grp(x, z, 0.3); brick(q, 8, 2, 0.2, '#ffffff', 0, 0, 0); [['C', '#2f333c'], ['S', '#ffd02e'], ['Cu', '#c9652f'], ['Br', '#8f2a1a']].forEach(([n, c], k) => { const px = -1.15 + k * 0.77, a = cyl(0.24, 0.24, 0.42, 14, M(c), px, 0.45, 0), b = cyl(0.29, 0.29, 0.72, 14, glassM('#eaf6ff', 0.3), px, 0.6, 0); a.castShadow = b.castShadow = false; q.add(a, b, cyl(0.3, 0.3, 0.12, 14, M(CANDY[k]), px, 1.02, 0)); tag(q, n, px, 1.4, 0, 0.62, '#22313f'); }); g.add(q);
  }
  function arch(g, x, z, rot) {     // 彩虹積木拱門
    const q = grp(x, z, rot); [['#e23b2e', 1.6], ['#ffc928', 1.32], ['#2fa24f', 1.04], ['#2f7be0', 0.76]].forEach(([c, r]) => { const n = Math.round(r * 9); for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI, m = box(r * Math.PI / n * 0.97, 0.27, 0.6, M(c, { roughness: 0.45 }), Math.cos(a) * r, 0.35 + Math.sin(a) * r, 0); m.rotation.z = a - Math.PI / 2; q.add(m); } [-1, 1].forEach(sg => q.add(box(0.27, 0.36, 0.6, M(c, { roughness: 0.45 }), sg * r, 0.18, 0))); }); g.add(q); return q;
  }
  function bowl(g, x, z, r) {      // 裝滿原子球的盤子
    const q = grp(x, z, r() * 6.28); brick(q, 5, 5, 0.18, '#ffffff', 0, 0, 0); for (let k = 0; k < 10; k++) { const [a, b] = polar(k * 2.4, 0.2 + (k % 3) * 0.24); q.add(ball(0.2, Object.values(EL)[k % 5], a, 0.42 + (k < 3 ? 0.26 : 0), b, 12)); } g.add(q);
  }
  function cottage(g, x, z, rot, wall, roof) {     // 積木小屋
    const q = grp(x, z, rot); for (let k = 0; k < 3; k++) brick(q, 4, 4, 0.4, k % 2 ? '#fff3d0' : '#ffffff', 0, k * 0.4, 0); [[5, 5], [4, 5], [3, 5], [1, 5]].forEach(([a, b], k) => brick(q, a, b, 0.26, roof, 0, 1.2 + k * 0.26, 0)); q.add(box(0.42, 0.74, 0.06, M('#8a5a34'), -0.3, 0.37, 0.81), sph(0.04, GOLDM, -0.16, 0.36, 0.86, 6, 5), box(0.4, 0.4, 0.06, glowMat('#ffe9a8', 2.0, 0.1), 0.36, 0.72, 0.81)); brick(q, 1, 1, 0.5, '#c3ccd6', 0.62, 1.9, -0.5); steam(q, 0.62, 2.5, -0.5, 0.6, 3, 1.5); g.add(q); return q;
  }
  function crane(g, x, z, rot) {     // 積木吊車：吊著一顆氧原子
    const q = grp(x, z, rot); brick(q, 5, 5, 0.3, '#333b49', 0, 0, 0); for (let k = 0; k < 6; k++) brick(q, 2, 2, 0.5, k % 2 ? '#ffc928' : '#333b49', 0, 0.3 + k * 0.5, 0); const a = new THREE.Group(); a.position.y = 3.4; q.add(a); for (let k = 0; k < 4; k++) brick(a, 2, 1, 0.3, k % 2 ? '#333b49' : '#ffc928', -0.6 + k * 0.8, 0, 0); a.add(beam(V3(1.8, 0, 0), V3(1.8, -1.3, 0), 0.03, DARK), ball(0.36, EL.O, 1.8, -1.6, 0)); anims.push(t => { a.rotation.y = Math.sin(t * 0.5 * motion) * 0.9; }); g.add(q); return q;
  }
  function bunting(g, x1, z1, x2, z2) {
    g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x1, SURF + 1.35, z1)); g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x2, SURF + 1.35, z2));
    const cols = CANDY;
    for (let k = 1; k <= 11; k++) {
      const t = k / 12, x = lerp(x1, x2, t), z = lerp(z1, z2, t), y = SURF + 2.6 - Math.sin(t * Math.PI) * 0.5;
      const f = cone(0.13, 0.32, 3, M(cols[k % 7], { side: THREE.DoubleSide }), x, y - 0.15, z); f.rotation.x = Math.PI; g.add(f);
      if (k % 2) g.add(sph(0.06, glowMat('#fff2b0', 2.4, 0.15), x, y + 0.02, z, 6, 4));
    }
  }
  function stall(g, x, z, rot, k) {
    const q = grp(x, z, rot);
    q.add(box(1.4, 0.75, 0.65, M('#9a6b3f'), 0, 0.37, 0));
    [-0.65, 0.65].forEach(px => q.add(box(0.07, 1.5, 0.07, M('#6b4a2f'), px, 0.75, -0.28)));
    const aw = box(1.6, 0.08, 1.0, M(k ? '#2fa24f' : '#e23b2e'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
    for (let j = 0; j < 4; j++) q.add(sph(0.08, glowMat(['#ff6f91', '#ffd84a', '#7ad0ff', '#9bff8a'][j], 2.2, 0.2), -0.55 + j * 0.37, 1.4, 0.38, 6, 5));
    for (let j = 0; j < 4; j++) q.add(j % 2 ? cyl(0.06, 0.06, 0.2, 8, M(['#c4413a', '#1f3b4d'][j >> 1]), -0.45 + j * 0.3, 0.85, 0.05) : sph(0.1, M(['#ffd84a', '#ff9a5a'][j >> 1]), -0.45 + j * 0.3, 0.82, 0.05, 6, 5));
    g.add(q);
  }
  function dock(g, R, a) {         // 碼頭＋小船
    const q = grp(...polar(a, R * 0.92), faceOut(a));
    q.position.y = SURF - 0.15;
    for (let k = 0; k < 7; k++) q.add(box(1.2, 0.08, 0.36, M(k % 2 ? '#ffc928' : '#f2b81c'), 0, 0, k * 0.4 + 0.2));
    [[-0.55, 0.4], [0.55, 0.4], [-0.55, 2.6], [0.55, 2.6]].forEach(([px, pz]) => q.add(cyl(0.07, 0.07, 1.8, 6, M('#5a3a22'), px, -0.6, pz)));
    const boat = new THREE.Group(); boat.position.set(1.3, SEA - SURF + 0.3, 2.0);
    boat.add(box(0.8, 0.3, 1.8, M('#e23b2e'), 0, 0, 0)); boat.add(box(0.66, 0.06, 1.6, M('#d9b58a'), 0, 0.16, 0));
    q.add(boat);
    anims.push(t => { boat.rotation.z = Math.sin(t * 1.4 + a) * 0.06 * motion; boat.position.y = SEA - SURF + 0.3 + Math.sin(t * 1.1 + a) * 0.05 * motion; });
    g.add(q); return q;
  }

  /* ---------- 地標 ---------- */
  const towerPanels = {};
  function liveTag(g, x, y, z, s, col) {      // 文字會變的小牌子
    const c = document.createElement('canvas'); c.width = 384; c.height = 96; const k = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); p.scale.set(s, s * 0.25, 1); p.position.set(x, y, z); p.raycast = () => {}; g.add(p); let old = null;
    return (str, cl) => { const key = str + cl; if (key === old) return; old = key; k.clearRect(0, 0, 384, 96); k.fillStyle = cl || col; k.beginPath(); k.roundRect ? k.roundRect(4, 4, 376, 88, 30) : k.rect(4, 4, 376, 88); k.fill(); k.fillStyle = '#fff'; k.font = `700 46px ${TF}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(str, 192, 51); t.needsUpdate = true; };
  }
  function battery(g, x, y, z, s) { const q = new THREE.Group(); q.position.set(x, y, z); q.scale.setScalar(s); const a = cyl(0.3, 0.3, 0.9, 18, M('#333b49'), 0.1, 0, 0), b = cyl(0.3, 0.3, 0.45, 18, M('#e8792c'), 0.77, 0, 0), c = cyl(0.1, 0.1, 0.14, 10, STEEL, 1.05, 0, 0); [a, b, c].forEach(m => { m.rotation.z = Math.PI / 2; }); q.add(a, b, c); g.add(q); return q; }
  const wire = (g, pts, col) => g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), 24, 0.045, 6), M(col), 0, 0, 0, false));
  function landTower() {       // 中央：積木塔，塔頂是轉動的原子
    const q = grp(0, 0, 0); for (let k = 0; k < 6; k++) ringBricks(q, 2.55, k * 0.5, 0.5, 14, k % 2 ? ['#ffffff', '#dbe6f2'] : ['#2f7be0', '#4f93ec'], 0.7, k % 2 ? 0.5 : 0); q.add(cyl(2.4, 2.4, 3.0, 28, M('#2f7be0'), 0, 1.5, 0));
    C.islands.forEach(isl => {      // 五面發光面板：拿到島章會亮
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]), m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true }), f = new THREE.Group(); f.position.set(Math.cos(a) * 2.6, 1.5, Math.sin(a) * 2.6); f.rotation.y = faceOut(a); q.add(f); f.add(box(1.36, 2.1, 0.2, GOLDM, 0, 0, 0), box(1.12, 1.86, 0.26, m, 0, 0, 0.02)); towerPanels[isl.id] = m;
    });
    const disc2 = (r, y, h, col) => q.add(cyl(r, r, h, 32, M(col, { roughness: 0.45 }), 0, y + h / 2, 0)), studs = (r, y, n, col) => { for (let k = 0; k < n; k++) { const [x, z] = polar(k * TAU / n, r); q.add(cyl(0.15, 0.15, 0.12, 10, M(col), x, y, z)); } };
    disc2(2.95, 3.0, 0.24, '#ffc928'); studs(2.62, 3.3, 20, '#ffc928'); for (let k = 0; k < 4; k++) ringBricks(q, 1.95, 3.24 + k * 0.5, 0.5, 11, k % 2 ? ['#ffc928', '#ffffff'] : ['#e23b2e', '#ff6a5c'], 0.6, k % 2 ? 0.5 : 0); q.add(cyl(1.8, 1.8, 2.0, 24, M('#e23b2e'), 0, 4.24, 0)); for (let k = 0; k < 6; k++) { const [x, z] = polar(k * TAU / 6 + 0.3, 1.93), w = box(0.5, 0.7, 0.12, glowMat('#ffe9a8', 2.0, 0.15), x, 4.25, z); w.rotation.y = faceOut(k * TAU / 6 + 0.3); q.add(w); }
    disc2(2.25, 5.24, 0.22, '#2fa24f'); studs(1.95, 5.52, 15, '#2fa24f'); q.add(cyl(0.3, 0.7, 1.0, 14, M('#ffffff'), 0, 5.9, 0)); const at = new THREE.Group(); at.position.y = 7.9; q.add(at); nucleusPos(12, 0.68).forEach((p, k) => at.add(ball(0.5, k % 2 ? '#e23b2e' : '#c3ccd6', ...p))); orbit(at, 1.75, 2, 1.3, 0.35, 0.1, 0.24, 0.035); orbit(at, 2.35, 3, -1.0, -0.6, 0.35, 0.24, 0.035); orbit(at, 2.9, 3, 0.8, 0.25, -0.65, 0.24, 0.035); anims.push(t => { at.rotation.y = t * 0.25 * motion; }); return q;
  }
  function spinner(g, x, z) {        // 會轉的水分子
    const q = grp(x, z, 0); g.add(q); brick(q, 4, 4, 0.4, '#2fa24f', 0, 0, 0); brick(q, 2, 2, 0.9, '#ffffff', 0, 0.4, 0); const m = molecule(q, ...MOL.H2O, 0, 2.3, 0, 1.25); anims.push(t => { m.rotation.y = t * 0.7 * motion; m.position.y = 2.3 + Math.sin(t * 1.3 * motion) * 0.08; }); tag(q, 'H₂O', 0, 3.6, 0, 1.0, '#1f6fb5'); return q;
  }
  function landElectro() {       // 6-1 電解水：氫氣和氧氣的體積是 2：1
    const q = grp(0, 0, 0); brick(q, 14, 7, 0.3, '#ffffff', 0, 0, 0); const wm = new THREE.MeshStandardMaterial({ color: '#4db4ff', transparent: true, opacity: 0.5, roughness: 0.15, depthWrite: false }), w = box(4.2, 1.1, 2.0, wm, 0, 0.92, -0.2), gl = box(4.3, 1.5, 2.1, glassM('#e6f6ff', 0.22), 0, 1.1, -0.2); w.castShadow = gl.castShadow = false; q.add(w, gl);
    const H = 3.5, tubes = [[-1.05, 2, '#dff0ff', '氫氣'], [1.05, 1, '#ffc9c2', '氧氣']].map(([x, n, gc, name]) => {
      const t = cyl(0.62, 0.62, H, 22, glassM('#e6f6ff', 0.34), x, 0.95 + H / 2, -0.2), dm = mesh(new THREE.SphereGeometry(0.62, 18, 8, 0, TAU, 0, Math.PI / 2), glassM('#e6f6ff', 0.4), x, 0.95 + H, -0.2), wc = cyl(0.54, 0.54, 1, 20, wm, x, 1, -0.2), gs = cyl(0.55, 0.55, 1, 20, M(gc, { transparent: true, opacity: 0.6, depthWrite: false }), x, 1, -0.2); [t, dm, wc, gs].forEach(m => { m.castShadow = false; }); q.add(t, dm, wc, gs, cyl(0.07, 0.07, 0.8, 8, DARK, x, 1.0, -0.2));
      const bs = Array.from({ length: n * 5 }, () => { const b = sph(0.07, WHITE, 0, 0, 0, 7, 5); b.castShadow = false; q.add(b); return b; }); tag(q, name, x, 5.55, -0.2, 1.25, n > 1 ? '#1f5fa8' : '#b3261e'); return { x, n, wc, gs, bs }; });
    battery(q, -0.32, 0.72, 1.35, 0.95); wire(q, [[-0.75, 0.72, 1.35], [-1.5, 0.75, 1.3], [-2.4, 1.2, 0.8], [-1.5, 0.45, 0.2], [-1.05, 0.6, -0.2]], '#2f7be0'); wire(q, [[0.75, 0.72, 1.35], [1.5, 0.75, 1.3], [2.4, 1.2, 0.8], [1.5, 0.45, 0.2], [1.05, 0.6, -0.2]], '#e23b2e'); tag(q, '－', -1.35, 1.2, 1.4, 0.6, '#1f5fa8'); tag(q, '＋', 1.35, 1.2, 1.4, 0.6, '#b3261e'); const tg = liveTag(q, 0, 6.25, -0.2, 2.3, '#22313f');
    anims.push(t => { const u = motion ? Math.min(1, (t % 16) / 13) : 0.8; tubes.forEach(s => { const top = 0.95 + H, h = Math.max(0.02, s.n * 1.45 * u), wh = H - h; s.gs.scale.y = h; s.gs.position.y = top - h / 2; s.wc.scale.y = wh; s.wc.position.y = 0.95 + wh / 2; s.bs.forEach((b, k) => { const v = (t * 0.55 * motion + k / s.bs.length) % 1; b.visible = u < 1; b.position.set(s.x + Math.cos(k * 2.4) * 0.3, 1.2 + v * (wh - 0.4), -0.2 + Math.sin(k * 2.4) * 0.3); }); }); tg(u < 1 ? '通電中' : '體積比 2：1', u < 1 ? '#22313f' : '#1d7548'); }); return q;
  }
  function landTest() {        // 6-2 五種元素輪流接上電路
    const q = grp(0, 0, 0); q.add(cyl(2.85, 2.95, 0.3, 36, M('#fff3d0'), 0, 0.15, 0)); const ct = new THREE.Group(); ct.position.y = 0.3; q.add(ct); ct.add(cyl(2.45, 2.45, 0.2, 32, M('#f2b81c'), 0, 0.1, 0)); const SM = [['鋁', '#d5dce3', 1], ['鐵', '#8f98a3', 1], ['銅', '#d9703a', 1], ['石墨', '#2b2f38', 1], ['硫', '#ffd92e', 0]];
    SM.forEach(([n, c, on], k) => { const a = k * TAU / 5, s = new THREE.Group(); s.position.set(Math.sin(a) * 1.75, 0.2, Math.cos(a) * 1.75); s.rotation.y = a; ct.add(s); brick(s, 3, 2, 0.5, CANDY[k], 0, 0, 0); if (on) { const r = cyl(0.17, 0.17, 1.3, 14, M(c, { metalness: k < 3 ? 0.45 : 0.1, roughness: 0.3, flatShading: false }), 0, 0.82, 0); r.rotation.z = Math.PI / 2; s.add(r); } else s.add(ico(0.36, M(c), -0.25, 0.8, 0, 0), ico(0.32, M('#ffe45c'), 0.25, 0.76, 0.05, 0), ico(0.24, M(c), 0.05, 1.1, 0, 0)); });
    [0, 1, 2, 3, 4].forEach(k => brick(q, 2, 2, 0.5, k % 2 ? '#ffffff' : '#c3ccd6', 0, 0.5 + k * 0.5, 0)); const bm = new THREE.MeshStandardMaterial({ color: '#fff6c8', emissive: '#ffd43b', emissiveIntensity: 0, transparent: true, opacity: 0.85, roughness: 0.2 }), blb = mesh(new THREE.SphereGeometry(0.85, 22, 16), bm, 0, 4.35, 0); q.add(cyl(0.42, 0.5, 0.6, 16, STEEL, 0, 3.3, 0), blb, cyl(0.7, 0.42, 0.35, 18, bm, 0, 3.68, 0)); const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex('rgba(255,225,110,0.9)', 'rgba(255,210,80,0)'), transparent: true, depthWrite: false })); halo.position.set(0, 4.35, 0); halo.raycast = () => {}; q.add(halo);
    const cl = [-1, 1].map(sg => { const c = new THREE.Group(); c.position.set(sg * 0.62, 1.32, 1.75); q.add(c); c.add(box(0.12, 0.5, 0.36, M(sg < 0 ? '#2f7be0' : '#e23b2e'), 0, 0.12, 0)); wire(q, [[sg * 0.62, 1.95, 1.75], [sg * 0.95, 2.9, 1.2], [sg * 0.4, 3.3, 0.3]], sg < 0 ? '#2f7be0' : '#e23b2e'); return c; }); const tg = liveTag(q, 0, 5.75, 0, 2.5, '#22313f');
    anims.push(t => { const T = motion ? t / 3.6 : 2.6, k = Math.floor(T) % 5, u = T % 1, mv = ease(clamp(u / 0.28, 0, 1)), p = (k + 4) % 5; let d = k - (k === 0 ? p - 5 : p); ct.rotation.y = -((k - d) + d * mv) * TAU / 5; const on = u > 0.42 && u < 0.95, li = on && SM[k][2]; cl.forEach(c => { c.position.y = 1.32 + (u < 0.32 || u > 0.95 ? 0.6 : lerp(0.6, 0, clamp((u - 0.32) / 0.1, 0, 1))); }); bm.emissiveIntensity = li ? 1.5 : 0.02; halo.scale.setScalar(li ? 4.2 + Math.sin(t * 6) * 0.12 : 0.01); tg(on ? `${SM[k][0]}：${li ? '燈亮了' : '不導電'}` : SM[k][0], !on ? '#22313f' : li ? '#8a6100' : '#b3261e'); }); return q;
  }
  function landAtom() {      // 6-3 碳原子：6 個質子、6 個中子、6 個電子
    const q = grp(0, 0, 0); brick(q, 9, 9, 0.3, '#ffffff', 0, 0, 0); brick(q, 6, 6, 0.4, '#e23b2e', 0, 0.3, 0); brick(q, 3, 3, 0.5, '#ffc928', 0, 0.7, 0); q.add(cyl(0.12, 0.3, 1.2, 12, GREY, 0, 1.8, 0)); const at = new THREE.Group(); at.position.y = 3.7; q.add(at); const nu = new THREE.Group(); at.add(nu); nucleusPos(12, 0.62).forEach((p, k) => nu.add(ball(0.42, k % 2 ? '#e23b2e' : '#b9c2cc', ...p)));
    orbit(at, 1.65, 2, 1.1, 0.5, 0.15, 0.2, 0.03); orbit(at, 2.75, 4, -0.7, 0.32, -0.28, 0.2, 0.03); anims.push(t => { nu.rotation.y = t * 0.3 * motion; }); tag(q, '碳 C', 0, 6.35, 0, 1.4, '#22313f'); [['質子 6 個', '#b3261e', -1.75], ['中子 6 個', '#5a6675', 0], ['電子 6 個', '#1f5fa8', 1.75]].forEach(([s, c, x]) => liveTag(q, x, 0.85, 1.9, 1.7, c)(s, c)); return q;
  }
  const SYM = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba * Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra * Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
  function landTable() {       // 6-4 積木週期表：四大家族輪流往前跑
    const cells = []; let z = 0; SYM.forEach((s, k) => { z = s === '*' ? (z === 56 ? 71 : 103) : z + 1; const row = k < 2 ? 1 : k < 10 ? 2 : k < 18 ? 3 : k < 36 ? 4 : k < 54 ? 5 : k < 72 ? 6 : 7, i = k - [0, 0, 2, 10, 18, 36, 54, 72][row], col = row === 1 ? (i ? 18 : 1) : row < 4 ? (i < 2 ? i + 1 : i + 11) : i + 1; cells.push({ s: s === '*' ? (row === 6 ? '57~71' : '89~103') : s, z: s === '*' ? '' : z, row, col }); });
    const FAM = { 1: '#ff8a7d', 2: '#ffbf66', 17: '#6fd08a', 18: '#b48cf0' }, NM = new Set('H C N O P S Se'.split(' ')), tex = drawTex(18 * 72, 7 * 96, x => { x.textAlign = 'center'; x.textBaseline = 'middle'; cells.forEach(c => { const px = (c.col - 1) * 72, py = (c.row - 1) * 96; x.fillStyle = '#ffffff'; x.fillRect(px, py, 72, 96); x.fillStyle = c.s === 'H' ? '#a9dcf7' : FAM[c.col] || (NM.has(c.s) ? '#a9dcf7' : '#d3dce6'); x.fillRect(px + 2, py + 2, 68, 92); x.fillStyle = '#1b2433'; if (c.z) { x.font = `800 36px ${TF}`; x.fillText(c.s, px + 36, py + 58); x.font = `600 20px ${TF}`; x.fillText(c.z, px + 36, py + 20); } else { x.font = `600 18px ${TF}`; x.fillText(c.s, px + 36, py + 48); } }); });
    const q = grp(0, 0, 0), cw = 0.325, ch = 0.52, fm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }), cols = {}; brick(q, 15, 5, 0.3, '#7a3fa0', 0, 0, 0); brick(q, 14, 3, 0.35, '#ffffff', 0, 0.3, 0);
    for (let c = 1; c <= 18; c++) { const L = cells.filter(e => e.col === c), r0 = Math.min(...L.map(e => e.row)), n = 8 - r0, g = new THREE.Group(); g.position.set((c - 9.5) * cw, 0.75 + n * ch / 2, 0); q.add(g); cols[c] = g; g.add(box(cw * 0.97, n * ch, 0.5, M(FAM[c] || '#aab6c4'), 0, 0, 0)); [1, -1].forEach(sd => { const geo = new THREE.PlaneGeometry(cw, n * ch), uv = geo.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, (c - 1 + (k % 2)) / 18, k < 2 ? 1 - (r0 - 1) / 7 : 0); const p = mesh(geo, fm, 0, 0, 0.256 * sd, false); if (sd < 0) p.rotation.y = Math.PI; g.add(p); }); g.add(cyl(0.11, 0.11, 0.1, 10, M(FAM[c] || '#aab6c4'), 0, n * ch / 2 + 0.05, 0)); }
    const tg = liveTag(q, 0, 5.35, 0, 3.1, '#7a3fa0'), F = [[1, '第 1 族 鹼金屬', '#b3261e'], [2, '第 2 族 鹼土金屬', '#8a5200'], [17, '第 17 族 鹵素', '#1d7548'], [18, '第 18 族 惰性氣體', '#6a3aa8']]; anims.push(t => { const T = motion ? t / 4 : 0.5, k = Math.floor(T) % 4, u = T % 1, a = Math.sin(clamp(u, 0, 1) * Math.PI); F.forEach(([c], j) => { cols[c].position.z = j === k ? Math.min(1, a * 1.8) * 0.75 : 0; }); tg(F[k][1], F[k][2]); }); return q;
  }
  function landBuild() {       // 6-5 分子拼裝台：原子飛進來，拼成分子
    const q = grp(0, 0, 0); q.add(cyl(2.8, 2.9, 0.28, 36, M('#ffffff'), 0, 0.14, 0)); brick(q, 6, 6, 0.4, '#2fa24f', 0, 0.28, 0); brick(q, 3, 3, 0.5, '#ffc928', 0, 0.68, 0); const L = [['H2O', '水 H₂O', '#1f6fb5'], ['CO2', '二氧化碳 CO₂', '#3a3f4a'], ['NH3', '氨 NH₃', '#2456b0'], ['CH4', '甲烷 CH₄', '#8a5200']].map(([k, n, c]) => { const m = molecule(q, ...MOL[k], 0, 3.2, 0, 1.75); m.userData.home = m.userData.atoms.map(a => a.position.clone()); return { m, n, c }; });
    const tg = liveTag(q, 0, 5.75, 0, 2.7, '#1d7548'); [[2.0, 1.2, 'O2', 'O₂'], [-2.0, 1.2, null, 'He']].forEach(([x, z, k, n]) => { brick(q, 2, 2, 0.8, '#e23b2e', x, 0.28, z); if (k) molecule(q, ...MOL[k], x, 1.55, z, 0.85); else q.add(ball(0.4, EL.He, x, 1.55, z)); tag(q, n, x, 2.35, z, 0.8, '#22313f'); });
    anims.push(t => { const T = motion ? t / 5.5 : 0.5, k = Math.floor(T) % 4, u = T % 1; L.forEach((o, j) => { o.m.visible = j === k; if (j !== k) return; const f = u < 0.3 ? 1 - ease(u / 0.3) : u > 0.92 ? ease((u - 0.92) / 0.08) : 0; o.m.rotation.y = t * 0.5 * motion; o.m.userData.atoms.forEach((a, i) => { const h = o.m.userData.home[i], g = i * 2.1 + 0.5; a.position.set(h.x + Math.cos(g) * f * 2.0, h.y + (0.4 + i * 0.15) * f, h.z + Math.sin(g) * f * 2.0); }); o.m.userData.bonds.forEach(b => { b.visible = f < 0.03; }); }); tg(u < 0.3 ? '拼裝中' : L[k].n, u < 0.3 ? '#1d7548' : L[k].c); }); return q;
  }

  /* ---------- 擺放 ---------- */
  const PLACE = [
    { id: 'center', R: 8.6, pos: [0, 0, 0], seed: 11 },
    { id: 'island-01', R: 6.4, pos: [-21.9, 0, -7], seed: 21 },
    { id: 'island-02', R: 6.4, pos: [0, 0, -23.5], seed: 22 },
    { id: 'island-03', R: 6.4, pos: [21.9, 0, -7], seed: 23 },
    { id: 'island-04', R: 6.4, pos: [13.5, 0, 18.6], seed: 24 },
    { id: 'island-05', R: 6.4, pos: [-13.5, 0, 18.6], seed: 25 }
  ];
  const LAND = { center: landTower, 'island-01': landElectro, 'island-02': landTest, 'island-03': landAtom, 'island-04': landTable, 'island-05': landBuild };
  const LAND_ROT = { 'island-01': -0.95, 'island-02': 0, 'island-03': 0.95, 'island-04': 0.6, 'island-05': -0.6 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 3.0, 'island-01': 2.9, 'island-02': 3.0, 'island-03': 2.7, 'island-04': 3.0, 'island-05': 2.95 };
  const PICKS = { center: ['brick'], 'island-01': ['brick', 'ticket'], 'island-02': ['brick'], 'island-03': ['brick', 'pencil'], 'island-04': ['brick'], 'island-05': ['brick'] };
  const ICON = {}; (C.items || []).forEach(i => ICON[i.id] = i.icon);
  const worldNodes = {};
  const pickIslands = [], peopleGroups = [], walkers = [], pickups = [], animals = [], animalMeshes = [], obstacles = [];
  const islandRoot = new THREE.Group(); scene.add(islandRoot);
  const landmarks = {};
  const nodeOf = id => worldNodes[id];

  PLACE.forEach((P, idx) => {
    const facing = Math.atan2(-P.pos[2], -P.pos[0]);                     // 面向群島中心（橋的方向）
    const isC = P.id === 'center';
    const lush = isC ? Math.PI * 0.75 : facing + Math.PI * 0.75;
    const { g, r } = buildIsland(P.R, P.seed, lush, isC ? 0 : facing, isC);
    if (isC) { PLACE.slice(1).forEach(Q => path(g, P.R, Math.atan2(Q.pos[2], Q.pos[0]))); }
    else path(g, P.R, facing);
    const land = LAND[P.id](); land.userData.landmark = P.id; land.rotation.y = LAND_ROT[P.id] || 0; g.add(land); landmarks[P.id] = land;
    if (LAND_R[P.id]) obstacles.push({ x: P.pos[0], z: P.pos[2], r: LAND_R[P.id] });
    const back = facing + Math.PI;
    const ob = (a, d, rr) => obstacles.push({ x: P.pos[0] + Math.cos(a) * d, z: P.pos[2] + Math.sin(a) * d, r: rr });
    const isl = C.islands.find(i => i.id === P.id);
    if (!isC) {
      dock(g, P.R, back);
      fence(g, P.R, facing + 1.55, facing + 2.35);
      bench(g, ...polar(facing - 1.25, P.R * 0.74), faceOut(facing - 1.25) + Math.PI);
      crates(g, ...polar(back + 1.75, P.R * 0.74));
      signpost(g, ...polar(facing + 0.2, P.R * 0.84), faceOut(facing), isl.color);
      lamp(g, ...polar(facing + 0.42, P.R * 0.74), false);
      lamp(g, ...polar(facing - 0.42, P.R * 0.74), false);
      tree(g, ...polar(back + 0.98, P.R * 0.78), 0.9); ob(back + 0.98, P.R * 0.78, 0.5);
      tree(g, ...polar(back - 0.6, P.R * 0.78), 0.8);
      cottage(g, ...polar(back - 1.35, P.R * 0.72), faceOut(back - 1.35) + Math.PI, '#f1e2c8', isl.color); ob(back - 1.35, P.R * 0.72, 1.0);
    }
    if (isC) {
      [[1.25, 6.5], [1.9, 6.5]].forEach(([a, d], k) => { stall(g, ...polar(a, d), faceOut(a) + Math.PI, k); ob(a, d, 0.8); });
      { const [fx, fz] = polar(-2.15, 6.9); spinner(g, fx, fz); obstacles.push({ x: fx, z: fz, r: 1.1 }); }
      bunting(g, ...polar(1.17, 7.6), ...polar(1.97, 7.6));
      bowl(g, ...polar(2.95, 6.4), r); ob(2.95, 6.4, 0.9);
      flask(g, ...polar(0.3, 6.6), faceOut(0.3) + Math.PI); ob(0.3, 6.6, 0.7);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.3, 6.6), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.85, 7.0), false);
      roundTree(g, ...polar(2.62, 7.3), 0.9); ob(2.62, 7.3, 0.6); tree(g, ...polar(5.5, 7.6), 0.8); tree(g, ...polar(0.5, 7.7), 0.65);
      bench(g, ...polar(5.2, 6.9), faceOut(5.2) + Math.PI);
      crates(g, ...polar(5.62, 6.3));
    }
    if (P.id === 'island-01') { roundTree(g, ...polar(facing + 1.1, P.R * 0.74), 0.9); ob(facing + 1.1, P.R * 0.74, 0.6); flask(g, ...polar(facing - 2.0, P.R * 0.7), 0, '#4db4ff'); ob(facing - 2.0, P.R * 0.7, 0.7); }
    if (P.id === 'island-02') { arch(g, ...polar(facing + 1.15, P.R * 0.76), faceOut(facing + 1.15)); ob(facing + 1.15, P.R * 0.76, 0.8); jars(g, ...polar(facing - 2.0, P.R * 0.74)); ob(facing - 2.0, P.R * 0.74, 0.9); }
    if (P.id === 'island-03') { const [hx, hz] = polar(facing - 1.95, P.R * 0.68); ballPool(g, hx, SURF, hz, 1.1); ob(facing - 1.95, P.R * 0.68, 1.3); }
    if (P.id === 'island-04') { bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); roundTree(g, ...polar(back + 1.2, P.R * 0.76), 0.8); ob(back + 1.2, P.R * 0.76, 0.5); bowl(g, ...polar(back + 0.1, P.R * 0.74), r); ob(back + 0.1, P.R * 0.74, 0.9); }
    if (P.id === 'island-05') { crane(g, ...polar(facing + 1.2, P.R * 0.74), faceOut(facing + 1.2)); ob(facing + 1.2, P.R * 0.74, 1.1); flask(g, ...polar(facing - 2.0, P.R * 0.74), 0, '#ff8a2a'); ob(facing - 2.0, P.R * 0.74, 0.7); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#1f7f9c', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#1c57a8') : role === 'merchant' ? '#ff6f91' : col[1], role);
      Object.assign(p.userData, { resId: res.id, islandId: P.id });
      if (role === 'merchant') { const [x, z] = polar(1.57, 5.6); p.position.set(x, SURF, z); p.rotation.y = faceOut(1.57); walkers.push({ p, still: true, talk: 0, wave: 0 }); }
      else if (role === 'mentor' || role === 'keeper') {
        const a = isC ? Math.PI / 2 : facing, d = isC ? 3.6 : Math.max(LAND_R[P.id], 2.2) + 0.9;
        const [x, z] = polar(a + (isC ? 0 : 0.35), d); p.position.set(x, SURF, z); p.rotation.y = faceOut(a); p.scale.setScalar(1.12);
        const badge = emojiSprite(isC ? '🧱' : '🎓', 0.5); badge.position.set(0, 2.05, 0); p.add(badge);
        walkers.push({ p, still: true, talk: 0, wave: 0, mentor: true });
      } else {
        walkers.push({ p, rad: P.R * (isC ? 0.58 : 0.58), dirn: walkerK % 2 ? -1 : 1, ph: r() * 6.28, spd: 0.14 + r() * 0.06, talk: 0, wave: 0, rest: walkerK % 2 === 1 });
        walkerK++;
      }
      g.add(p); peopleGroups.push(p);
    });
    // 撿得到的東西（代幣在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.4) + k * 2.2, d = it === 'brick' ? P.R * 0.86 : P.R * 0.45;
      const s = emojiSprite(ICON[it] || '⭐', 0.8);
      const [x, z] = polar(a, d);
      s.position.set(x, SURF + 0.65, z);
      const ring = mesh(new THREE.RingGeometry(0.3, 0.44, 18), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.8, side: THREE.DoubleSide }), x, SURF + 0.05, z, false);
      ring.rotation.x = -Math.PI / 2;
      const hit = sph(0.6, new THREE.MeshBasicMaterial({ visible: false }), x, SURF + 0.6, z, 6, 4);
      const pid = `${P.id}-p${k}`;
      hit.userData.pickId = pid;
      g.add(s, ring, hit);
      pickups.push({ id: pid, item: it, s, ring, hit, base: SURF + 0.65, ph: r() * 6 });
    });
    g.position.set(...P.pos);
    g.userData.islandId = P.id;
    islandRoot.add(g); pickIslands.push(g);
    worldNodes[P.id] = { group: g, R: P.R, facing, pos: new THREE.Vector3(...P.pos) };
  });

  /* ---------- 人物模型 ---------- */
  function person(body, hatCol, role, acc) {
    const g = new THREE.Group(), bodyM = M(body);
    g.add(cyl(0.22, 0.32, 0.8, 8, bodyM, 0, 0.48, 0));
    g.add(cyl(0.24, 0.24, 0.1, 10, M('#ffffff'), 0, 0.86, 0));
    g.add(sph(0.24, M('#f4c58f'), 0, 1.1, 0, 10, 8));
    g.add(sph(0.03, M('#222'), -0.08, 1.13, 0.21, 4, 4)); g.add(sph(0.03, M('#222'), 0.08, 1.13, 0.21, 4, 4));
    g.add(sph(0.045, M('#ff9a8a'), -0.14, 1.05, 0.18, 4, 4)); g.add(sph(0.045, M('#ff9a8a'), 0.14, 1.05, 0.18, 4, 4));
    if (role === 'keeper' || role === 'mentor') { g.add(cyl(0.3, 0.3, 0.05, 12, M(hatCol), 0, 1.3, 0)); g.add(cyl(0.18, 0.2, 0.3, 10, M(hatCol), 0, 1.45, 0)); }
    else if (acc === 'cap') { const c = sph(0.26, M(hatCol), 0, 1.22, 0, 10, 6); c.scale.y = 0.6; g.add(c); g.add(box(0.3, 0.04, 0.22, M(hatCol), 0, 1.2, 0.22)); }
    else { g.add(cyl(0.42, 0.42, 0.04, 14, M(hatCol), 0, 1.27, 0)); g.add(cyl(0.19, 0.24, 0.24, 10, M(hatCol), 0, 1.4, 0)); g.add(cyl(0.245, 0.25, 0.06, 10, M('#40281a'), 0, 1.32, 0)); }
    // 領巾
    if (role !== 'merchant') { const sc2 = M(acc === 'scarf' ? '#ffd45e' : hatCol); g.add(cyl(0.29, 0.31, 0.13, 10, sc2, 0, 0.86, 0)); g.add(box(0.12, 0.34, 0.05, sc2, 0.13, 0.68, 0.28)); }
    if (acc === 'lamp') { g.add(sph(0.12, glowMat('#ffe08a', 2.4, 1.0), 0, 1.6, 0, 8, 6)); }
    const armL = new THREE.Group(), armR = new THREE.Group();
    armL.position.set(-0.3, 0.82, 0); armR.position.set(0.3, 0.82, 0);
    armL.add(cyl(0.065, 0.065, 0.5, 6, bodyM, 0, -0.22, 0)); armR.add(cyl(0.065, 0.065, 0.5, 6, bodyM, 0, -0.22, 0));
    g.add(armL, armR);
    if (role === 'courier') { g.add(box(0.4, 0.34, 0.26, M('#c99a5b'), 0, 0.6, -0.34)); g.add(box(0.42, 0.04, 0.28, M('#d64545'), 0, 0.7, -0.34)); }
    if (role === 'merchant') { g.add(box(0.5, 0.5, 0.04, M('#fff7e6'), 0, 0.5, 0.3)); }
    g.userData.arms = { armL, armR };
    g.traverse(o => { o.castShadow = true; });
    return g;
  }

  /* ---------- 橋（彩色積木拱橋，可以走） ---------- */
  const bridges = [];
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const slats = Math.floor(len / 0.4), archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1;
    for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats), c = CANDY[Math.floor(k / 2) % 6]; q.add(box(1.7, 0.14, len / slats - 0.03, M(c, { roughness: 0.45 }), 0, archY(z), z)); if (k % 2) [-0.85, 0.85].forEach((x, s) => brick(q, 1, 1, 0.4, (k >> 1) % 2 ? '#ffffff' : c, x, archY(z), z)); }
    [-0.85, 0.85].forEach(x => [-1, 1].forEach(e => q.add(sph(0.16, glowMat('#ffe9a0', 2.2, 0.15), x, archY(e * len / 2) + 0.65, e * len / 2, 8, 6))));
    q.add(cyl(0.45, 0.45, 2.2, 14, M('#ffffff'), 0, -0.5, 0), cyl(0.5, 0.5, 0.3, 14, M('#e23b2e'), 0, 0.35, 0));
    scene.add(q);
    bridges.push({ a: va, b: vb, len, archY });
  }
  const R0 = PLACE[0].R;
  const bridgeEnds = {};
  PLACE.slice(1).forEach(P => {
    const dir = new THREE.Vector3(P.pos[0], 0, P.pos[2]).normalize();
    const d = Math.hypot(P.pos[0], P.pos[2]);
    const a = dir.clone().multiplyScalar(R0 - 0.4), b = dir.clone().multiplyScalar(d - P.R + 0.4);
    bridge([a.x, SURF, a.z], [b.x, SURF, b.z]);
    bridgeEnds[P.id] = { inner: a, outer: b, dir, ang: Math.atan2(dir.z, dir.x) };
  });
  function groundY(x, z) {
    for (const b of bridges) {
      const ab = b.b.clone().sub(b.a), t = clamp(((x - b.a.x) * ab.x + (z - b.a.z) * ab.z) / ab.lengthSq(), 0, 1);
      const px = b.a.x + ab.x * t, pz = b.a.z + ab.z * t;
      if (Math.hypot(x - px, z - pz) < 0.95 && t > 0 && t < 1) return SURF + b.archY((t - 0.5) * b.len) + 0.06;
    }
    return SURF;
  }

  /* ---------- 送貨員：兩位沿著橋把包裹送到各島 ---------- */
  const route = [];
  PLACE.slice(1).forEach(P => {
    const e = bridgeEnds[P.id], dd = Math.hypot(P.pos[0], P.pos[2]);
    route.push(e.dir.clone().multiplyScalar(4.9), e.dir.clone().multiplyScalar(dd - P.R * 0.58), e.dir.clone().multiplyScalar(4.9));
  });
  (C.center.couriers || []).forEach((cr, k) => {
    const p = person(k ? '#1f9c86' : '#3d7dd6', '#d64545', 'courier');
    p.userData.resId = cr.id; p.userData.islandId = 'center';
    scene.add(p); peopleGroups.push(p);
    walkers.push({ p, courier: true, seg: k * 6, u: 0, talk: 0, wave: 0, rest: k === 1 });
  });

  /* ---------- 冒險者（玩家角色） ---------- */
  let hero = null, heroLookV = null, heroIsland = 'center';
  const heroMove = { route: null, i: 0, target: null, dest: null, keys: {} };
  function heroSpot(id) {
    if (id === 'center') return new THREE.Vector3(1.6, SURF, 4.6);
    const n = worldNodes[id]; const [x, z] = polar(n.facing - 0.5, n.R * 0.58);
    return new THREE.Vector3(n.pos.x + x, SURF, n.pos.z + z);
  }
  function setHero(look) {
    if (hero) { scene.remove(hero); hero = null; }
    heroLookV = look;
    if (!look) return;
    const av = look.av || {};
    hero = person(av.body || '#f2b134', av.hat || '#c2452d', 'hero', av.acc);
    const tag = emojiSprite(av.icon || '⭐', 0.55); tag.position.set(0, 2.1, 0); hero.add(tag);
    const ring = mesh(new THREE.RingGeometry(0.38, 0.5, 20), new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }), 0, 0.04, 0, false);
    ring.rotation.x = -Math.PI / 2; hero.add(ring);
    hero.scale.setScalar(1.08);
    heroIsland = look.cur && worldNodes[look.cur] ? look.cur : 'center';
    hero.position.copy(heroSpot(heroIsland));
    hero.rotation.y = Math.atan2(-hero.position.x, -hero.position.z);
    scene.add(hero);
    heroMove.route = null;
  }
  function islandAt(x, z) {
    for (const P of PLACE) if (Math.hypot(x - P.pos[0], z - P.pos[2]) < P.R * 0.95) return P.id;
    return null;
  }
  function arcPoints(a0, a1, r) {
    let d = a1 - a0; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    const n = Math.max(1, Math.ceil(Math.abs(d) * r / 1.2)), out = [];
    for (let k = 1; k <= n; k++) { const a = a0 + d * k / n; out.push(new THREE.Vector3(Math.cos(a) * r, SURF, Math.sin(a) * r)); }
    return out;
  }
  function heroGo(id) {
    if (!hero || !worldNodes[id]) return;
    const from = islandAt(hero.position.x, hero.position.z) || heroIsland;
    const pts = [];
    const ringR = 5.0;
    if (from === id) { pts.push(heroSpot(id)); }
    else {
      let ang;
      if (from !== 'center') { const e = bridgeEnds[from]; pts.push(e.outer.clone().addScaledVector(e.dir, 0.9), e.outer.clone(), e.inner.clone(), e.dir.clone().multiplyScalar(ringR)); ang = e.ang; }
      else { const p = hero.position; ang = Math.atan2(p.z, p.x); pts.push(new THREE.Vector3(Math.cos(ang) * ringR, SURF, Math.sin(ang) * ringR)); }
      if (id !== 'center') { const e = bridgeEnds[id]; pts.push(...arcPoints(ang, e.ang, ringR), e.inner.clone(), e.outer.clone(), heroSpot(id)); }
      else pts.push(...arcPoints(ang, Math.atan2(4.6, 1.6), ringR), heroSpot('center'));
    }
    heroMove.route = pts; heroMove.i = 0; heroMove.dest = id;
    if (!motion) { hero.position.copy(pts[pts.length - 1]); heroMove.route = null; arrive(id); }
  }
  function arrive(id) { if (heroIsland !== id || true) { heroIsland = id; hooks.heroArrived && hooks.heroArrived(id); } }
  function stepHero(dt, tm) {
    if (!hero) return;
    const { armL, armR } = hero.userData.arms;
    let moving = false;
    const k = heroMove.keys;
    const kx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), kz = (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0);
    if ((kx || kz) && !walking && !cinema) {
      heroMove.route = null;
      const fwd = new THREE.Vector3(controls.target.x - camera.position.x, 0, controls.target.z - camera.position.z).normalize();
      const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
      const v = fwd.multiplyScalar(-kz).add(right.multiplyScalar(kx)).normalize().multiplyScalar(5.5 * dt);
      const nx = hero.position.x + v.x, nz = hero.position.z + v.z;
      if (walkable(nx, nz)) { hero.position.x = nx; hero.position.z = nz; }
      else if (walkable(nx, hero.position.z)) hero.position.x = nx;
      else if (walkable(hero.position.x, nz)) hero.position.z = nz;
      hero.rotation.y = Math.atan2(v.x, v.z); moving = true;
      // 鏡頭跟著冒險者慢慢移動
      const tgt = new THREE.Vector3(hero.position.x, controls.target.y, hero.position.z);
      const delta = tgt.sub(controls.target).multiplyScalar(Math.min(1, dt * 2.5));
      controls.target.add(delta); camera.position.add(delta);
      const id = islandAt(hero.position.x, hero.position.z);
      if (id && id !== heroIsland) arrive(id);
    } else if (heroMove.route) {
      const tgt = heroMove.route[heroMove.i];
      const dx = tgt.x - hero.position.x, dz = tgt.z - hero.position.z, d = Math.hypot(dx, dz), stepL = 6.5 * dt;
      if (d <= stepL) { hero.position.x = tgt.x; hero.position.z = tgt.z; heroMove.i++; if (heroMove.i >= heroMove.route.length) { const dest = heroMove.dest; heroMove.route = null; if (dest) arrive(dest); } }
      else { hero.position.x += dx / d * stepL; hero.position.z += dz / d * stepL; hero.rotation.y = Math.atan2(dx, dz); }
      moving = true;
    }
    hero.position.y = groundY(hero.position.x, hero.position.z) + (moving ? Math.abs(Math.sin(tm * 9)) * 0.08 : 0);
    armL.rotation.x = moving ? Math.sin(tm * 9) * 0.7 : 0; armR.rotation.x = moving ? -Math.sin(tm * 9) * 0.7 : 0;
  }
  function heroWalkTo(x, z) {
    if (!hero) return;
    const p = new THREE.Vector3(x, SURF, z);
    if (!walkable(x, z)) return;
    heroMove.route = [p]; heroMove.i = 0; heroMove.dest = null;
    if (!motion) { hero.position.copy(p); heroMove.route = null; }
  }

  /* ---------- 動物（10 種）：會動、可以點、夜晚休息 ---------- */
  const hitBall = (g, r, y) => g.add(sph(r, new THREE.MeshBasicMaterial({ visible: false }), 0, y, 0, 6, 4));
  function dog() {
    const g = new THREE.Group(), c = M('#c98a4b'), w = M('#fff3df'), d = M('#7a4a26'), b = sph(0.32, c, 0, 0.52, -0.08, 12, 9); b.scale.set(0.85, 0.85, 1.35); g.add(b); [[-0.16, 0.2], [0.16, 0.2], [-0.16, -0.32], [0.16, -0.32]].forEach(([x, z]) => g.add(cyl(0.075, 0.07, 0.42, 8, w, x, 0.21, z))); const tail = new THREE.Group(); tail.position.set(0, 0.66, -0.48); tail.add(beam(V3(0, 0, 0), V3(0, 0.34, -0.16), 0.05, c)); g.add(tail);
    const head = new THREE.Group(); head.position.set(0, 0.92, 0.38); g.add(head); head.add(sph(0.26, c, 0, 0, 0, 12, 9), sph(0.05, M('#22202e'), 0, 0.0, 0.42, 7, 5)); const mz = sph(0.14, w, 0, -0.07, 0.25, 10, 8); mz.scale.z = 1.25; head.add(mz); [-1, 1].forEach(sg => { const e = sph(0.11, d, sg * 0.25, 0.04, -0.02, 8, 6); e.scale.set(0.5, 1.6, 0.9); e.rotation.z = sg * 0.25; head.add(e); eye(head, sg * 0.1, 0.07, 0.22, 0.035); }); g.add(cyl(0.2, 0.22, 0.08, 12, M('#e8553a'), 0, 0.74, 0.26)); hitBall(g, 0.75, 0.6); const tongue = box(0.09, 0.02, 0.2, M('#ff6b81'), 0, -0.17, 0.42); tongue.rotation.x = 0.5; head.add(tongue); g.userData.tongue = tongue; g.userData.head = head; g.userData.tail = tail; g.scale.setScalar(1.2); return g;
  }
  function elephant() {
    const g = new THREE.Group(), c = M('#9aa6c4'), p = M('#f3b8cc'), b = sph(0.62, c, 0, 0.95, -0.15, 14, 10); b.scale.set(0.9, 0.9, 1.2); g.add(b); [[-0.3, 0.25], [0.3, 0.25], [-0.3, -0.55], [0.3, -0.55]].forEach(([x, z]) => g.add(cyl(0.17, 0.19, 0.6, 10, c, x, 0.3, z))); const head = new THREE.Group(); head.position.set(0, 1.25, 0.62); g.add(head); head.add(sph(0.4, c, 0, 0, 0, 13, 10)); const ears = [-1, 1].map(sg => { const e = new THREE.Group(); e.position.set(sg * 0.32, 0.08, -0.06); const o = sph(0.36, c, sg * 0.24, 0, 0, 12, 9), i = sph(0.27, p, sg * 0.25, 0, 0.05, 12, 9); o.scale.set(0.85, 1.05, 0.22); i.scale.set(0.85, 1.05, 0.2); e.add(o, i); head.add(e); eye(head, sg * 0.17, 0.1, 0.34, 0.045); head.add(beam(V3(sg * 0.15, -0.2, 0.3), V3(sg * 0.2, -0.36, 0.55), 0.04, M('#fffdf2'))); return e; });
    head.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, -0.05, 0.34), V3(0, -0.4, 0.55), V3(0, -0.75, 0.58), V3(0, -0.85, 0.78)]), 14, 0.1, 8), c, 0, 0, 0)); hitBall(g, 1.0, 1.0); g.userData.head = head; g.userData.ears = ears; g.scale.setScalar(0.95); return g;
  }
  function duck() {
    const g = new THREE.Group(), y = M('#ffd43b'), o = M('#ff8a2a'), b = sph(0.34, y, 0, 0.2, 0, 13, 9); b.scale.set(0.9, 0.75, 1.35); g.add(b, sph(0.23, y, 0, 0.68, 0.3, 11, 9), cyl(0.12, 0.17, 0.3, 10, y, 0, 0.46, 0.27)); const bk = sph(0.1, o, 0, 0.64, 0.53, 9, 6); bk.scale.set(1.1, 0.4, 1.3); const tl = cone(0.14, 0.3, 6, y, 0, 0.36, -0.46); tl.rotation.x = -0.9; g.add(bk, tl); [-1, 1].forEach(sg => { eye(g, sg * 0.12, 0.74, 0.45, 0.032); const w = sph(0.22, M('#ffc21a'), sg * 0.28, 0.27, -0.04, 9, 7); w.scale.set(0.35, 0.7, 1.35); g.add(w); }); hitBall(g, 0.8, 0.4); g.scale.setScalar(1.6); return g;
  }
  const legs4 = (g, r, h, mat, foot, P) => P.forEach(([x, z]) => { g.add(cyl(r, r, h, 8, mat, x, h / 2 + 0.03, z)); if (foot) g.add(cyl(r * 1.1, r * 1.1, 0.1, 8, foot, x, 0.05, z)); });
  function beaver() {
    const g = new THREE.Group(), c = M('#9a6236'), d = M('#5a3a26'), b = sph(0.38, c, 0, 0.42, -0.05, 12, 9); b.scale.set(0.95, 0.95, 1.25); const bl = sph(0.28, M('#c99463'), 0, 0.38, 0.2, 10, 8); const t = box(0.42, 0.07, 0.62, d, 0, 0.12, -0.75); g.add(b, bl); g.userData.tail = new THREE.Group(); g.userData.tail.add(t); g.add(g.userData.tail); [-1, 1].forEach(sg => { const f = sph(0.11, d, sg * 0.2, 0.06, 0.26, 8, 5); f.scale.set(1, 0.5, 1.4); g.add(f, sph(0.08, c, sg * 0.24, 0.5, 0.35, 7, 5)); }); const h = new THREE.Group(); h.position.set(0, 0.88, 0.25); g.add(h); h.add(sph(0.28, c, 0, 0, 0, 12, 9)); const mz = sph(0.15, M('#c99463'), 0, -0.07, 0.22, 9, 7); h.add(mz, sph(0.05, d, 0, 0.0, 0.37, 6, 5), box(0.15, 0.15, 0.04, M('#ff8a2a'), 0, -0.21, 0.32)); [-1, 1].forEach(sg => { eye(h, sg * 0.12, 0.08, 0.24, 0.035); h.add(sph(0.08, d, sg * 0.21, 0.22, -0.02, 7, 5)); }); g.userData.head = h; hitBall(g, 0.75, 0.6); g.scale.setScalar(1.25); return g;
  }
  function hen() {
    const g = new THREE.Group(), w = M('#fffaf0'), r = M('#e23b2e'), o = M('#ff9a2e'), b = sph(0.32, w, 0, 0.48, 0, 12, 9); b.scale.set(0.9, 0.9, 1.15); g.add(b); for (let k = -1; k < 2; k++) { const f = box(0.07, 0.36, 0.16, w, k * 0.09, 0.78, -0.36); f.rotation.x = -0.5; g.add(f); } [-1, 1].forEach(sg => { const p = sph(0.2, M('#f0e2c8'), sg * 0.27, 0.48, -0.03, 9, 7); p.scale.set(0.35, 0.75, 1.2); g.add(p, cyl(0.03, 0.03, 0.24, 6, o, sg * 0.11, 0.13, 0.02), box(0.14, 0.03, 0.18, o, sg * 0.11, 0.02, 0.07)); }); const h = new THREE.Group(); h.position.set(0, 0.86, 0.24); g.add(h); h.add(sph(0.17, w, 0, 0, 0, 10, 8), sph(0.06, r, 0, -0.14, 0.15, 6, 5)); const bk = cone(0.06, 0.15, 6, o, 0, -0.01, 0.22); bk.rotation.x = Math.PI / 2; h.add(bk); for (let k = 0; k < 3; k++) h.add(sph(0.06, r, 0, 0.18, 0.08 - k * 0.08, 6, 5)); [-1, 1].forEach(sg => eye(h, sg * 0.1, 0.05, 0.12, 0.028)); g.userData.head = h; const eg = sph(0.13, M('#e6f3ff'), 0.55, 0.13, 0.15, 9, 7); eg.scale.y = 1.25; g.add(eg); hitBall(g, 0.7, 0.55); g.scale.setScalar(1.25); return g;
  }
  function cow() {
    const g = new THREE.Group(), w = M('#ffffff'), k = M('#2f333c'), p = M('#ffb9c4'), b = sph(0.55, w, 0, 0.98, -0.1, 14, 10); b.scale.set(0.82, 0.82, 1.35); g.add(b); [[0.38, 1.15, 0.05], [-0.4, 1.05, -0.4], [-0.3, 1.25, 0.25], [0.3, 1.2, -0.55]].forEach(([x, y, z]) => { const s = sph(0.2, k, x, y, z, 9, 7); s.scale.set(0.45, 0.9, 1.1); g.add(s); }); legs4(g, 0.11, 0.7, w, k, [[-0.26, 0.38], [0.26, 0.38], [-0.26, -0.55], [0.26, -0.55]]); const h = new THREE.Group(); h.position.set(0, 1.35, 0.68); g.add(h); const hd = sph(0.28, w, 0, 0, 0, 12, 9); hd.scale.z = 1.15; const mz = sph(0.2, p, 0, -0.1, 0.25, 10, 7); mz.scale.set(1.15, 0.8, 0.8); h.add(hd, mz); [-1, 1].forEach(sg => { h.add(sph(0.035, k, sg * 0.08, -0.07, 0.41, 5, 4)); eye(h, sg * 0.14, 0.09, 0.26, 0.038); const e = sph(0.12, k, sg * 0.33, 0.08, -0.03, 8, 6); e.scale.set(1.3, 0.6, 0.5); h.add(e); const n = cone(0.05, 0.18, 6, M('#e9d9b8'), sg * 0.15, 0.3, -0.02); h.add(n); }); g.userData.head = h; steam(g, 0, 1.4, 1.2, 0.5, 2, 0.9); hitBall(g, 1.0, 1.0); return g;
  }
  function sheep() {
    const g = new THREE.Group(), w = M('#fffdf6'), k = M('#4a4450'); for (let j = 0; j < 15; j++) { const [x, y, z] = nucleusPos(15, 1)[j]; g.add(sph(0.22, w, x * 0.32, 0.72 + y * 0.26, z * 0.42 - 0.05, 8, 6)); } g.add(sph(0.36, w, 0, 0.72, -0.05, 10, 8)); legs4(g, 0.07, 0.42, k, null, [[-0.18, 0.22], [0.18, 0.22], [-0.18, -0.32], [0.18, -0.32]]); const h = new THREE.Group(); h.position.set(0, 0.95, 0.52); g.add(h); const hd = sph(0.2, k, 0, 0, 0, 11, 8); hd.scale.set(0.85, 1.05, 1.1); h.add(hd, sph(0.17, w, 0, 0.17, -0.03, 8, 6)); [-1, 1].forEach(sg => { h.add(sph(0.045, w, sg * 0.09, 0.03, 0.17, 7, 5)); eye(h, sg * 0.09, 0.03, 0.205, 0.024); const e = sph(0.09, k, sg * 0.22, 0.05, -0.02, 7, 5); e.scale.set(1.4, 0.5, 0.6); h.add(e); }); g.userData.head = h; hitBall(g, 0.8, 0.7); g.scale.setScalar(1.2); return g;
  }
  function snail() {
    const g = new THREE.Group(), c = M('#f2cfa0'), b = sph(0.26, c, 0, 0.14, 0.05, 11, 7); b.scale.set(0.75, 0.5, 2.3); g.add(b); const pts = []; for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU * 2.1, r = 0.46 * (1 - k / 58); pts.push(V3(k / 48 * 0.12, 0.56 + Math.sin(a - 1.2) * r * 0.85, -0.1 + Math.cos(a - 1.2) * r * 0.85)); } g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.13, 8), M('#c9652f', { flatShading: false }), 0, 0, 0), sph(0.36, M('#e08a4a'), 0, 0.56, -0.1, 12, 9)); const h = new THREE.Group(); h.position.set(0, 0.3, 0.6); g.add(h); h.add(sph(0.17, c, 0, 0, 0, 10, 8)); [-1, 1].forEach(sg => { h.add(beam(V3(sg * 0.06, 0.1, 0.03), V3(sg * 0.14, 0.38, 0.1), 0.025, c)); h.add(sph(0.055, WHITE, sg * 0.14, 0.4, 0.1, 7, 5)); eye(h, sg * 0.14, 0.4, 0.14, 0.03); }); g.userData.head = h; hitBall(g, 0.75, 0.45); g.scale.setScalar(1.3); return g;
  }
  function crab() {
    const g = new THREE.Group(), c = M('#e8552e'), b = sph(0.36, c, 0, 0.32, 0, 12, 8); b.scale.set(1.3, 0.65, 0.9); g.add(b); g.userData.claws = [-1, 1].map(sg => { const p = new THREE.Group(); p.position.set(sg * 0.45, 0.36, 0.2); p.add(beam(V3(0, 0, 0), V3(sg * 0.2, 0.18, 0.18), 0.06, c)); const a = sph(0.17, c, sg * 0.24, 0.3, 0.24, 9, 7); a.scale.set(0.8, 1.1, 0.6); p.add(a, cone(0.07, 0.24, 6, c, sg * 0.16, 0.5, 0.24), cone(0.06, 0.2, 6, c, sg * 0.33, 0.48, 0.24)); g.add(p); for (let k = 0; k < 3; k++) g.add(beam(V3(sg * 0.36, 0.28, 0.12 - k * 0.17), V3(sg * 0.72, 0.03, 0.2 - k * 0.24), 0.04, c)); g.add(beam(V3(sg * 0.12, 0.45, 0.22), V3(sg * 0.14, 0.64, 0.28), 0.03, c), sph(0.07, WHITE, sg * 0.14, 0.67, 0.28, 7, 5)); eye(g, sg * 0.14, 0.67, 0.33, 0.035); return p; }); hitBall(g, 0.75, 0.4); g.scale.setScalar(1.25); return g;
  }
  function bee() {
    const g = new THREE.Group(), y = M('#ffcf2e'), k = M('#2f2a26'), b = sph(0.24, y, 0, 0, 0, 11, 8); b.scale.z = 1.45; g.add(b); [-0.14, 0.03, 0.2].forEach(z => { const t = mesh(new THREE.TorusGeometry(Math.sqrt(Math.max(0.01, 1 - (z / 0.35) ** 2)) * 0.235, 0.035, 5, 16), k, 0, 0, -z); g.add(t); }); g.add(sph(0.17, y, 0, 0.03, 0.4, 10, 8)); [-1, 1].forEach(sg => { eye(g, sg * 0.08, 0.08, 0.53, 0.035); g.add(beam(V3(sg * 0.05, 0.16, 0.44), V3(sg * 0.12, 0.34, 0.55), 0.015, k), sph(0.03, k, sg * 0.12, 0.35, 0.56, 5, 4)); });
    const wing = sg => { const o = new THREE.Group(); o.position.set(sg * 0.08, 0.2, 0); const w = sph(0.26, glassM('#e9f6ff', 0.6), sg * 0.26, 0, -0.05, 10, 6); w.scale.set(1.2, 0.12, 0.7); w.castShadow = false; o.add(w); g.add(o); return o; }; g.userData.wing = { pl: wing(-1), pr: wing(1) }; return g;
  }
  const zzzMat = emojiSprite('💤', 0.5).material;
  function addAnimal(kind, m, host, spec) {
    const n = worldNodes[host];
    if (host === 'sky') scene.add(m); else n.group.add(m);
    m.traverse(o => { o.userData.animal = kind; });
    const zz = new THREE.Sprite(zzzMat); zz.scale.set(0.45, 0.45, 1); zz.position.y = spec.zy || 0.8; zz.visible = false; m.add(zz);
    const a = Object.assign({ m, kind, host, R: n ? n.R : 0, ph: Math.random() * 6.28, zz }, spec);
    animals.push(a); animalMeshes.push(m);
    return a;
  }
  const spot = (host, a, d) => { const n = worldNodes[host]; const ang = n.facing + a; return [Math.cos(ang) * n.R * d, Math.sin(ang) * n.R * d]; };
  const CF = worldNodes.center.facing;
  const ANIM_SPOTS = [
    ['elephant', 'island-01', Math.PI - 0.02, 0.6], ['hen', 'center', 3.35 - CF, 0.8],
    ['dog', 'center', 0.05 - CF, 0.63], ['dog', 'island-04', 2.2, 0.72],
    ['sheep', 'island-02', Math.PI - 0.12, 0.66], ['beaver', 'island-02', 2.15, 0.72],
    ['snail', 'island-03', Math.PI - 0.15, 0.66], ['crab', 'island-03', 1.25, 0.72],
    ['cow', 'island-05', Math.PI + 0.1, 0.7], ['hen', 'island-05', 2.2, 0.72],
    ['crab', 'island-04', Math.PI + 0.04, 0.66], ['sheep', 'island-03', 2.2, 0.72],
    ['duck', 'island-01', Math.PI - 0.5, 1.45], ['duck', 'island-04', Math.PI + 0.5, 1.45], ['duck', 'center', 1.57 - CF, 1.35], ['duck', 'island-02', 0.9, 1.5]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    m = { elephant, dog, beaver, hen, cow, sheep, snail, crab, duck }[kind]();
    spec.zy = { elephant: 2.2, dog: 1.5, beaver: 1.4, cow: 2.0, sheep: 1.5 }[kind] || 1.2;
    if (kind === 'duck') { spec.rr = Math.hypot(cx, cz); spec.ang0 = Math.atan2(cz, cx); }
    m.position.set(cx, SURF, cz);
    addAnimal(kind, m, host, spec);
  });
  // 蜜蜂：三隻一組在天上飛
  const flocks = MOBILE ? 2 : 3;
  for (let f = 0; f < flocks; f++) {
    const g = new THREE.Group(), birds = [];
    for (let k = 0; k < 3; k++) { const b = bee(); b.scale.setScalar(1.5); const row = Math.ceil(k / 2), side = k === 0 ? 0 : (k % 2 ? -1 : 1); b.position.set(side * row * 2.4, k * 0.7, -row * 1.8); g.add(b); birds.push(b); }
    g.add(sph(1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, -0.8, 6, 4));
    addAnimal('bee', g, 'sky', { flock: true, birds, rad: 22 + f * 8, y: 9.5 + f * 1.8, spd: 0.07 + f * 0.015, dir: f % 2 ? 1 : -1, night: 'fly', ph: f * 2.1 });
  }

  /* ---------- 天空：雲、氦氣球、彩色碎片、積木船、螢火蟲 ---------- */
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#eaf4ff', flatShading: true, roughness: 1, transparent: true, opacity: 0.9, depthWrite: false });
  const cloudMat2 = new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 1, transparent: true, opacity: 0.88, depthWrite: false });
  const clouds = [], cr = rng(7);
  function cloud(x, y, z, s, mat) {
    const g = new THREE.Group(), n = 6 + Math.floor(cr() * 3);
    for (let j = 0; j < n; j++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry((2.2 + cr() * 1.6) * s, 1), j % 3 ? cloudMat2 : cloudMat); c.position.set((j * 1.9 - n) * s, (j % 3 ? 0.6 : -0.3) * s + cr() * 0.6 * s, (cr() - 0.5) * 2.6 * s); c.scale.y = 0.5; g.add(c); }
    g.position.set(x, y, z); scene.add(g); return g;
  }
  for (let k = 0; k < (MOBILE ? 6 : 9); k++) { const a = (k / 11) * TAU + cr() * 0.4, d = 75 + cr() * 50; clouds.push({ g: cloud(Math.cos(a) * d, 30 + cr() * 10, Math.sin(a) * d, 1.0 + cr() * 0.7), a, d, v: 0.004 + cr() * 0.005 }); }
  const cineClouds = [];
  for (let k = 0; k < 12; k++) { const a = -Math.PI + (k / 12) * 1.4 - 0.2, d = 120 + cr() * 60; cineClouds.push(cloud(Math.sin(a) * d, 58 + cr() * 22, Math.cos(a) * d, 3.0)); }
  // 氦氣球：三顆一束，繞著群島慢慢飄
  const planes = [], heTex = c => new THREE.MeshStandardMaterial({ roughness: 0.3, map: drawTex(512, 256, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = `800 84px ${TF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('He', 128, 128); x.fillText('He', 384, 128); }) }), heMats = ['#e23b2e', '#2f7be0', '#2fa24f', '#9a5fd0'].map(heTex);
  for (let k = 0; k < (MOBILE ? 4 : 7); k++) { const g = new THREE.Group(); [[0, 1.0, 0], [-0.75, 0.35, 0.3], [0.75, 0.4, -0.2]].forEach(([x, y, z], j) => { const b = mesh(new THREE.SphereGeometry(0.72, 18, 13), heMats[(k + j) % 4], x, y, z); b.scale.y = 1.15; g.add(b, beam(V3(x, y - 0.8, z), V3(0, -2.0, 0), 0.015, WHITE)); }); brick(g, 2, 2, 0.35, CANDY[k % 6], 0, -2.4, 0); g.traverse(o => { o.castShadow = false; o.raycast = () => {}; }); scene.add(g); planes.push({ g, rad: 34 + k * 6, y: 11 + (k * 3.7) % 9, ph: k * 1.35, spd: 0.05 - k * 0.003, dir: k % 2 ? 1 : -1 }); }
  // 彩色碎片：慢慢飄下來
  const RN = MOBILE ? 45 : 90, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(RN * 3), snowCol = new Float32Array(RN * 3), snowV = [];
  for (let k = 0; k < RN; k++) { snowArr.set([(Math.random() - 0.5) * 90, Math.random() * 16, (Math.random() - 0.5) * 90], k * 3); const c = new THREE.Color(['#e23b2e', '#ffc928', '#ffffff', '#2fa24f', '#9a5fd0'][k % 5]); snowCol.set([c.r, c.g, c.b], k * 3); snowV.push(0.5 + Math.random() * 0.7); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3)); snowGeo.setAttribute('color', new THREE.BufferAttribute(snowCol, 3));
  const snowMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  // 積木船
  const boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(), c = ['#e23b2e', '#ffc928', '#2fa24f'][k]; brick(g, 7, 3, 0.4, c, 0, 0, 0); brick(g, 5, 3, 0.4, '#ffffff', -0.2, 0.4, 0); brick(g, 2, 2, 0.5, '#2f7be0', -0.6, 0.8, 0); g.add(cyl(0.05, 0.05, 2.4, 6, DARK, 0.35, 1.9, 0)); const sl = plate(g, 1.4, 1.4, drawTex(128, 128, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.fillStyle = c; x.fillRect(0, 0, 128, 14); x.fillRect(0, 114, 128, 14); x.fillStyle = '#22313f'; x.font = `800 70px ${TF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(['H', 'O', 'C'][k], 64, 68); }), 1.08, 2.25, 0); sl.material.side = THREE.DoubleSide; scene.add(g); boats.push({ g, rad: 40 + k * 10, ph: k * 2.1, spd: 0.035 - k * 0.006 });
  }
  const FF = 90, ffGeo = new THREE.BufferGeometry(), ffPos = new Float32Array(FF * 3), ffSeed = [];
  const ffHosts = ['island-01', 'center', 'island-02', 'island-03', 'island-04', 'island-05'];
  for (let k = 0; k < FF; k++) {
    const n = worldNodes[ffHosts[k % 6]], a = Math.random() * 6.28, d = Math.random() * n.R * 0.85;
    ffSeed.push({ x: n.pos.x + Math.cos(a) * d, y: 1 + Math.random() * 2.4, z: n.pos.z + Math.sin(a) * d, ph: Math.random() * 6.28 });
  }
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({ color: '#ffe38a', size: 0.22, transparent: true, opacity: 0, depthWrite: false });
  const fireflies = new THREE.Points(ffGeo, ffMat); fireflies.frustumCulled = false; scene.add(fireflies);

  /* ---------- 島名標籤 ---------- */
  const labelHost = document.getElementById('labels');
  const labels = {};
  PLACE.forEach(P => {
    const el = document.createElement('div');
    el.className = 'lbl' + (P.id === 'center' ? ' center' : '');
    const isl = C.islands.find(i => i.id === P.id); if (isl) el.style.setProperty('--c', isl.color);
    el.addEventListener('click', () => hooks.onPickIsland(P.id));
    labelHost.appendChild(el);
    labels[P.id] = { el, w: 120, h: 38 };
  });
  function refreshLabels() {
    PLACE.forEach(P => {
      const info = hooks.labelInfo(P.id), L = labels[P.id];
      L.el.innerHTML = `${info.stamp ? '🏅 ' : ''}${narrow() && info.short ? info.short : info.title}<small>${info.sub}</small>`;
      L.el.classList.toggle('done', !!info.done);
      L.w = L.el.offsetWidth || 120; L.h = L.el.offsetHeight || 38;
      if (towerPanels[P.id]) towerPanels[P.id].userData.done = !!info.done;
    });
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + curN * 0.25; });
  }
  const tv = new THREE.Vector3();
  let walking = false;
  function placeLabels() {
    const w = container.clientWidth, h = container.clientHeight, items = [], front = camera.position.z > 24;      // 從正面看時，中央島的牌子放在島的前緣，不擋後面的 5-2
    PLACE.forEach(P => {
      const n = worldNodes[P.id], L = labels[P.id];
      tv.set(n.pos.x, (P.id !== 'center' ? 8.4 : front ? -1.5 : 12.8), n.pos.z + (P.id === 'center' && front ? 12.5 : 0)).project(camera);
      if (tv.z > 1 || tv.z < -1 || cinema || (walking && camera.position.distanceTo(n.pos) < n.R * 0.9)) { L.el.style.visibility = 'hidden'; return; }
      L.el.style.visibility = 'visible';
      items.push({ L, x: (tv.x * 0.5 + 0.5) * w, y: (-tv.y * 0.5 + 0.5) * h, z: tv.z });
    });
    items.sort((a, b) => a.y - b.y);
    for (let i = 0; i < items.length; i++) for (let j = 0; j < i; j++) {
      const A = items[j], B = items[i];
      if (Math.abs(A.x - B.x) < (A.L.w + B.L.w) / 2 + 4 && Math.abs(A.y - B.y) < (A.L.h + B.L.h) / 2 + 2) B.y = A.y + (A.L.h + B.L.h) / 2 + 4;
    }
    const barH = (document.getElementById('bar') || {}).offsetHeight || 0;
    items.forEach(o => {
      o.x = clamp(o.x, o.L.w / 2 + 4, w - o.L.w / 2 - 4);
      if (o.y - o.L.h < barH + 2) { o.L.el.style.visibility = 'hidden'; return; }
      o.L.el.style.transform = `translate(${Math.round(o.x - o.L.w / 2)}px, ${Math.round(o.y - o.L.h)}px)`; o.L.el.style.zIndex = String(Math.round((1 - o.z) * 1000));
    });
  }

  /* ---------- 日夜與底色 ---------- */
  let curN = 0, curHour = 12;
  const cA = new THREE.Color(), duskC = new THREE.Color('#ff9a5a'), nightC = new THREE.Color('#b8c2ff');
  let bgHex = '#e6f3ff';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 1.35, n);
    hemi.color.set('#f7fbff').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#aab0dc'), n);
    hemi.groundColor.set('#c3d3e4').lerp(new THREE.Color('#38406a'), n);
    const ang = clamp((h - 6) / 12, 0, 1) * Math.PI;
    const spv = new THREE.Vector3(Math.cos(ang) * -50, Math.max(Math.sin(ang) * 42 + 8, 20), 26);
    const hn = h < 6 ? h + 24 : h, ang2 = clamp((hn - 18) / 12, 0, 1) * Math.PI;
    const mpv = new THREE.Vector3(Math.cos(ang2) * -50, Math.max(Math.sin(ang2) * 42 + 8, 20), 26);
    sun.position.copy(n > 0.5 ? mpv : spv);
    sunBall.position.copy(spv).multiplyScalar(6.5); moonBall.position.copy(mpv).multiplyScalar(6.5);
    sunHalo.position.copy(sunBall.position); moonHalo.position.copy(moonBall.position);
    sunBall.visible = sunHalo.visible = n < 0.8 && h >= 5.5 && h <= 19; moonBall.visible = moonHalo.visible = n > 0.3;
    starMat.opacity = clamp((n - 0.3) * 1.4, 0, 0.9);
    cloudMat.color.set('#eaf4ff').lerp(new THREE.Color('#f0b8a0'), w * 0.6).lerp(new THREE.Color('#33405e'), n);
    cloudMat2.color.set('#ffffff').lerp(new THREE.Color('#ffd9c0'), w * 0.6).lerp(new THREE.Color('#455374'), n);
    sea.material.color.set('#ffffff').lerp(new THREE.Color('#ffc4b0'), w * 0.5).lerp(new THREE.Color('#7d86a0'), n); steamMat.opacity = lerp(0.6, 0.3, n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#0b1024'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#5fb0f0').lerp(new THREE.Color('#d9788a'), w * 0.7).lerp(new THREE.Color('#141a4a'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#6fa8e0'), 0.55).lerp(new THREE.Color('#2a3466'), curN); silhouettes.userData.rim.color.copy(cA).lerp(new THREE.Color('#8fbdea'), 0.4).lerp(new THREE.Color('#36417a'), curN);
  }
  function setBackground(hex) { bgHex = hex || bgHex; applyFog(); }

  /* ---------- 相機：總覽、弧線飛近、電影史詩開場 ---------- */
  let camAnim = null, cinema = null;
  const OV_T = new THREE.Vector3(0, 0.5, 3);
  function overview() {
    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    const portrait = aspect < 0.9;
    const D = portrait ? 30 / (0.466 * aspect) : Math.max(60, 33 / (0.466 * Math.min(aspect, 1.9)));
    controls.maxDistance = Math.max(110, D * 1.4);
    return { pos: portrait ? new THREE.Vector3(0, D * 0.74, D * 0.67 + 3) : new THREE.Vector3(0, D * 0.62, D * 0.79 + 4), target: new THREE.Vector3(0, portrait ? -2 : -1, portrait ? 3 : 0) };
  }
  function startPath(fn, dur, done) {
    controls.enabled = false;
    camAnim = { t: 0, dur: motion ? dur : 0.01, fn, done };
  }
  function stepAnim(dt) {
    const a = camAnim; a.t += dt;
    const k = clamp(a.t / a.dur, 0, 1);
    a.fn(ease(k));
    camera.lookAt(controls.target);
    if (k >= 1) { camAnim = null; controls.enabled = !walking; if (!walking) controls.update(); if (a.done) a.done(); }
  }
  function focus(id, opts = {}) {
    const n = worldNodes[id]; if (!n) return;
    const c = n.pos;
    const out = id === 'center' ? Math.PI / 2 : Math.atan2(c.z, c.x);
    const m = narrow() ? 2.3 : 1;
    const dist = (id === 'center' ? 22 : 15) * m, up = (id === 'center' ? 12 : 8.5) * m;
    const fp = camera.position.clone(), ft = controls.target.clone();
    const a0 = Math.atan2(fp.z - c.z, fp.x - c.x); const r0 = Math.hypot(fp.x - c.x, fp.z - c.z), h0 = fp.y;
    let da = out - a0; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
    const tt = new THREE.Vector3(c.x, 1.8, c.z);
    if (opts.panel !== false) {
      if (narrow()) tt.y -= 12.5;
      else { const side = new THREE.Vector3(Math.sin(out), 0, -Math.cos(out)); tt.add(side.multiplyScalar(-3.6)); }
    }
    const lift = Math.max(6, r0 * 0.25);
    startPath(e => {
      const a = a0 + da * e, r = lerp(r0, dist, e), h = lerp(h0, up, e) + Math.sin(Math.PI * Math.min(1, e * 1.3)) * lift;
      camera.position.set(c.x + Math.cos(a) * r, h, c.z + Math.sin(a) * r);
      controls.target.lerpVectors(ft, tt, e);
    }, 2.1, opts.done);
  }
  function home() {
    const o = overview(), fp = camera.position.clone(), ft = controls.target.clone();
    startPath(e => { camera.position.lerpVectors(fp, o.pos, e); camera.position.y += Math.sin(Math.PI * e) * 5; controls.target.lerpVectors(ft, o.target, e); }, 1.6);
  }
  const VOLC_TOP = new THREE.Vector3(VOLC.x, 34, VOLC.z);
  function startCinema(onEnd, scale = 1) {
    controls.enabled = false;
    container.classList.add('dof');
    cineClouds.forEach(g => { if (!g.parent) scene.add(g); });
    cinema = { t: 0, dur: motion ? 5.6 * scale : 0.01, onEnd };
  }
  function stepCinema(dt) {
    const c = cinema; c.t += dt;
    const k = clamp(c.t / c.dur, 0, 1);
    if (k > 0.18) container.classList.remove('dof');
    const o = overview(), fR = Math.hypot(o.pos.x, o.pos.z - 3), fH = o.pos.y;
    const th = -Math.PI * (1 - ease(k));
    let R, H;
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過巨大原子與雲海
    else if (k < 0.68) { const u = ease((k - 0.3) / 0.38); R = lerp(95, 26, u); H = lerp(40, 9, u); }   // 俯衝拉近
    else { const u = ease((k - 0.68) / 0.32); R = lerp(26, fR, u); H = lerp(9, fH, u); }               // 拉遠成全景
    camera.position.set(Math.sin(th) * R, H, Math.cos(th) * R + 3 * clamp((k - 0.68) / 0.32, 0, 1));
    const tk = ease(clamp(k / 0.4, 0, 1));
    controls.target.lerpVectors(VOLC_TOP, new THREE.Vector3(0, lerp(3, o.target.y, k), 3 * k), tk);
    camera.lookAt(controls.target);
    if (k >= 1) {
      cinema = null; container.classList.remove('dof');
      cineClouds.forEach(g => scene.remove(g));
      camera.position.copy(o.pos); controls.target.copy(o.target); controls.enabled = true; controls.update();
      fpsWatch = { t: 0, n: 0 };
      if (c.onEnd) c.onEnd();
    }
  }
  function skipCinema() { if (cinema) cinema.t = cinema.dur; }
  function skipAnim() { if (camAnim) camAnim.t = camAnim.dur; }

  /* ---------- 地面漫遊（第一人稱） ---------- */
  const walk = { yaw: 0, pitch: -0.05, keys: {}, pad: {}, drag: null };
  function walkable(x, z) {
    for (const P of PLACE) if (Math.hypot(x - P.pos[0], z - P.pos[2]) < P.R * 0.93) {
      for (const o of obstacles) if (Math.hypot(x - o.x, z - o.z) < o.r) return false;
      return true;
    }
    for (const b of bridges) {
      const ab = b.b.clone().sub(b.a), t = ((x - b.a.x) * ab.x + (z - b.a.z) * ab.z) / ab.lengthSq();
      if (t < -0.05 || t > 1.05) continue;
      if (Math.hypot(x - (b.a.x + ab.x * t), z - (b.a.z + ab.z * t)) < 0.7) return true;
    }
    return false;
  }
  function enterWalk(id) {
    const n = worldNodes[id || 'center'];
    walking = true; controls.enabled = false; camAnim = null;
    const toward = worldNodes['island-04'].pos.clone().setY(0).normalize();
    const start = id && id !== 'center' ? n.pos.clone().add(new THREE.Vector3(Math.cos(n.facing), 0, Math.sin(n.facing)).multiplyScalar(n.R * 0.78)) : toward.clone().multiplyScalar(4.6);
    const lookAt = id && id !== 'center' ? n.pos : worldNodes['island-04'].pos;
    walk.yaw = Math.atan2(lookAt.x - start.x, lookAt.z - start.z); walk.pitch = 0.05;
    camera.position.set(start.x, groundY(start.x, start.z) + EYE, start.z);
    camera.fov = 65; camera.updateProjectionMatrix();
    if (hero) hero.visible = false;
  }
  function exitWalk() {
    walking = false; walk.keys = {}; walk.pad = {};
    camera.fov = 50; camera.updateProjectionMatrix();
    const o = overview(); camera.position.copy(o.pos); controls.target.copy(o.target); controls.enabled = true; controls.update();
    if (hero) hero.visible = true;
  }
  function stepWalk(dt) {
    const k = walk.keys, p = walk.pad;
    const fwd = (k.KeyW || k.ArrowUp || p.f ? 1 : 0) - (k.KeyS || k.ArrowDown || p.b ? 1 : 0);
    const turn = (k.ArrowLeft || p.l ? 1 : 0) - (k.ArrowRight || p.r ? 1 : 0);
    const strafe = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
    walk.yaw += turn * dt * 1.8;
    const spd = 4.2 * dt;
    const dx = Math.sin(walk.yaw) * fwd * spd - Math.cos(walk.yaw) * strafe * spd, dz = Math.cos(walk.yaw) * fwd * spd + Math.sin(walk.yaw) * strafe * spd;
    const x = camera.position.x, z = camera.position.z;
    if (walkable(x + dx, z + dz)) { camera.position.x += dx; camera.position.z += dz; }
    else if (walkable(x + dx, z)) camera.position.x += dx;
    else if (walkable(x, z + dz)) camera.position.z += dz;
    const gy = groundY(camera.position.x, camera.position.z) + EYE + (fwd ? Math.sin(performance.now() / 140) * 0.03 * motion : 0);
    camera.position.y = lerp(camera.position.y, gy, 0.3);
    const look = new THREE.Vector3(Math.sin(walk.yaw) * Math.cos(walk.pitch), Math.sin(walk.pitch), Math.cos(walk.yaw) * Math.cos(walk.pitch));
    camera.lookAt(camera.position.clone().add(look));
  }
  const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  const uiOpen = () => ['modal', 'panel', 'list-view', 'settings'].some(id => { const e = document.getElementById(id); return e && !e.hidden; });
  const keyHandler = (e, down) => {
    const tg = e.target;
    if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
    if (!MOVE_KEYS.includes(e.code) && e.code !== 'KeyE') return;
    if (walking) {
      if (MOVE_KEYS.includes(e.code)) { walk.keys[e.code] = down; e.preventDefault(); }
      if (down && e.code === 'KeyE') interactNear();
      return;
    }
    if (!hero || cinema) return;
    if (down && (uiOpen() || (tg && tg.closest && tg.closest('button, a, [role="dialog"]') && tg !== document.body))) return;
    if (MOVE_KEYS.includes(e.code)) { heroMove.keys[e.code] = down; if (down) e.preventDefault(); }
  };
  addEventListener('keydown', e => keyHandler(e, true));
  addEventListener('keyup', e => keyHandler(e, false));
  addEventListener('blur', () => { walk.keys = {}; heroMove.keys = {}; });
  function interactNear() {
    const wp = new THREE.Vector3();
    let best = null, bd = 3.2;
    peopleGroups.forEach(p => { p.getWorldPosition(wp); const d = Math.hypot(wp.x - camera.position.x, wp.z - camera.position.z); if (d < bd) { bd = d; best = { p }; } });
    pickups.forEach(o => { if (!o.s.visible) return; o.hit.getWorldPosition(wp); const d = Math.hypot(wp.x - camera.position.x, wp.z - camera.position.z); if (d < bd) { bd = d; best = { pick: o }; } });
    if (!best) { hooks.toast && hooks.toast('附近沒有可以互動的居民或東西'); return; }
    if (best.p) talkTo(best.p); else pick(best.pick);
  }

  /* ---------- 點擊：撿東西 → 居民 → 動物 → 地面（冒險者走過去）→ 島 ---------- */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let down = null, talking = null;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, t: performance.now(), moving: !!(camAnim || cinema) };
    if (camAnim && !cinema) skipAnim();
    if (walking) { walk.drag = { x: e.clientX, y: e.clientY, yaw: walk.yaw, pitch: walk.pitch }; el.setPointerCapture && el.setPointerCapture(e.pointerId); }
  });
  el.addEventListener('pointermove', e => {
    if (!walking || !walk.drag) return;
    walk.yaw = walk.drag.yaw - (e.clientX - walk.drag.x) * 0.005;
    walk.pitch = clamp(walk.drag.pitch - (e.clientY - walk.drag.y) * 0.004, -0.9, 0.7);
  });
  el.addEventListener('wheel', () => { if (!cinema && !camAnim) hooks.userMoved && hooks.userMoved(); }, { passive: true });
  el.addEventListener('pointerup', e => {
    walk.drag = null;
    if (!down) return;
    const down0 = down, moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
    if (moved > 7 || dt > 700 || cinema || down0.moving) return;
    const rect = el.getBoundingClientRect();
    ptr.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    let hit = ray.intersectObjects(pickups.filter(o => o.s.visible).map(o => o.hit), false)[0];
    if (hit) { pick(pickups.find(o => o.hit === hit.object)); return; }
    hit = ray.intersectObjects(peopleGroups, true)[0];
    if (hit) { let o = hit.object; while (o && !(o.userData && o.userData.resId)) o = o.parent; if (o) { talkTo(o); return; } }
    hit = ray.intersectObjects(animalMeshes.filter(m => m.visible), true)[0];
    if (hit && hit.object.userData.animal) { const [x, y] = screenOfPoint(hit.point); hooks.onPickAnimal && hooks.onPickAnimal(hit.object.userData.animal, x, y); return; }
    if (walking) return;
    hit = ray.intersectObjects(pickIslands, true)[0];
    if (hit) {
      let o = hit.object, land = false; while (o && !(o.userData && o.userData.islandId)) { if (o.userData && o.userData.landmark) land = true; o = o.parent; }
      if (!o) return;
      const id = o.userData.islandId;
      if (hero && !land && id === islandAt(hero.position.x, hero.position.z) && hit.point.y < SURF + 0.6) { heroWalkTo(hit.point.x, hit.point.z); return; }
      hooks.onPickIsland(id);
    }
  });
  function pick(o) {
    if (!o || !o.s.visible) return;
    o.s.visible = false; o.ring.visible = false;
    hooks.onPick(o.id, o.item);
  }
  function syncPickups(taken) {
    const now = Date.now();
    pickups.forEach(o => { const t = taken && taken[o.id]; const vis = !t || now - t > 20000; o.s.visible = vis; o.ring.visible = vis; });
  }
  const bubbleV = new THREE.Vector3();
  function screenOfPoint(v) { bubbleV.copy(v); bubbleV.y += 1.0; bubbleV.project(camera); const r = el.getBoundingClientRect(); return [r.left + (bubbleV.x * 0.5 + 0.5) * r.width, r.top + (-bubbleV.y * 0.5 + 0.5) * r.height, bubbleV.z]; }
  function screenOf(p) { p.getWorldPosition(bubbleV); bubbleV.y += 2.0; bubbleV.project(camera); const r = el.getBoundingClientRect(); return [r.left + (bubbleV.x * 0.5 + 0.5) * r.width, r.top + (-bubbleV.y * 0.5 + 0.5) * r.height, bubbleV.z]; }
  function talkTo(p) {
    const w = walkers.find(x => x.p === p); if (!w) return;
    if (talking) talking.talk = 0;
    talking = w; w.talk = 1;
    const [x, y] = screenOf(p);
    hooks.onPickResident(p.userData.resId, x, y);
  }
  function endTalk() { if (talking) { talking.talk = 0; talking = null; } }
  function wave(resId) { const w = walkers.find(x => x.p.userData.resId === resId); if (w) w.wave = 1.6; }

  /* ---------- 畫質 ---------- */
  function setQuality(isLow) {
    low = !!isLow;
    renderer.setPixelRatio(low ? 1 : hiDPR);
    renderer.shadowMap.enabled = !low; sun.castShadow = !low;
    scene.traverse(o => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
    hiOnly.forEach(o => { o.visible = !low; });
    snowGeo.setDrawRange(0, low ? Math.floor(RN / 3) : RN);
    resize();
  }
  let fpsWatch = null, autoDone = new URLSearchParams(location.search).has('noauto');

  /* ---------- 主迴圈 ---------- */
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
    refreshLabels();
  }
  addEventListener('resize', resize);
  resize();
  { camera.position.set(0, 140, -240); controls.target.copy(VOLC_TOP); camera.lookAt(controls.target); }

  let last = performance.now(), time = 0, paused = false, frames = 0;
  const wv = new THREE.Vector3();
  function frame(now) {
    requestAnimationFrame(frame);
    const dtr = (now - last) / 1000;
    const dt = clamp(dtr, 0, 0.05); last = now;
    if (paused || document.hidden) return;
    time += dt; frames++;
    if (fpsWatch && !autoDone && !low) {
      fpsWatch.t += dtr; fpsWatch.n++;
      if (fpsWatch.t > 4) { const fps = fpsWatch.n / fpsWatch.t; fpsWatch = null; autoDone = true; if (fps < 24) { setQuality(true); hooks.autoLow && hooks.autoLow(Math.round(fps)); } }
    }
    const tm = time * motion;
    if (cinema) stepCinema(dt); else if (walking) stepWalk(dt); else if (camAnim) stepAnim(dt); else controls.update();
    stepHero(dt, time);

    animateSea(time);
    anims.forEach(f => f(time, dt));
    const night = curN > 0.6;
    // 居民
    walkers.forEach(w => {
      const { armL, armR } = w.p.userData.arms;
      if (w.wave > 0) w.wave -= dt;
      const waving = w.talk || w.wave > 0;
      if (w.courier) {
        const resting = night && w.rest;
        if (!waving && motion && !resting) {
          const a = route[w.seg], b = route[(w.seg + 1) % route.length], L = a.distanceTo(b);
          w.u += dt * 1.6 / Math.max(0.5, L);
          if (w.u >= 1) { w.u = 0; w.seg = (w.seg + 1) % route.length; }
          const x = lerp(a.x, b.x, w.u), z = lerp(a.z, b.z, w.u);
          w.p.position.set(x, groundY(x, z), z); w.p.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
          armL.rotation.x = Math.sin(tm * 6) * 0.6; armR.rotation.x = -Math.sin(tm * 6) * 0.6; armR.rotation.z = 0;
        } else if (waving) { armR.rotation.z = 2.6 + Math.sin(time * 10) * 0.4; w.p.rotation.y = Math.atan2(camera.position.x - w.p.position.x, camera.position.z - w.p.position.z); }
        else { armL.rotation.x = armR.rotation.x = 0; armR.rotation.z = 0; }
        if (w.u === 0 && !w.p.position.lengthSq()) { const a = route[w.seg]; w.p.position.set(a.x, SURF, a.z); }
        return;
      }
      if (w.still) {
        w.p.position.y = SURF + (waving ? 0 : Math.abs(Math.sin(tm * 2)) * 0.06);
        armR.rotation.z = waving ? 2.6 + Math.sin(time * 10) * 0.4 : (w.mentor ? 0.4 + Math.sin(tm * 1.6) * 0.3 : Math.sin(tm * 2) * 0.2);
        if (waving) { w.p.getWorldPosition(wv); w.p.rotation.y = Math.atan2(camera.position.x - wv.x, camera.position.z - wv.z); }
        return;
      }
      if (!waving && !(night && w.rest)) {
        w.ph += w.spd * w.dirn * dt * motion;
        const x = Math.cos(w.ph) * w.rad, z = Math.sin(w.ph) * w.rad;
        w.p.position.set(x, SURF, z); w.p.rotation.y = Math.atan2(-Math.sin(w.ph) * w.dirn, Math.cos(w.ph) * w.dirn);
        armL.rotation.x = Math.sin(tm * 5) * 0.6; armR.rotation.x = -Math.sin(tm * 5) * 0.6; armR.rotation.z = 0;
      } else if (waving) {
        armL.rotation.x = 0; armR.rotation.x = 0; armR.rotation.z = 2.6 + Math.sin(time * 10) * 0.4;
        w.p.getWorldPosition(wv); w.p.rotation.y = Math.atan2(camera.position.x - wv.x, camera.position.z - wv.z);
      } else { armL.rotation.x = armR.rotation.x = armR.rotation.z = 0; if (!w.p.position.lengthSq()) w.p.position.set(Math.cos(w.ph) * w.rad, SURF, Math.sin(w.ph) * w.rad); }
    });
    if (talking) { const [x, y, z] = screenOf(talking.p); if (z < 1) hooks.onBubbleMove(x, y); }

    // 動物（夜晚休息：停下來、冒 💤）
    animals.forEach(a => {
      const m = a.m, sleep = night && !a.night;
      a.zz.visible = sleep && !a.flock;
      const t = sleep ? 0 : tm * (a.spd || 0.5) + a.ph;
      if (sleep && a.slept) return;
      a.slept = sleep;
      switch (a.kind) {
        case 'dog': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.4; m.userData.tail.rotation.z = sleep ? 0 : Math.sin(t * 16) * 0.5; m.userData.head.rotation.z = sleep ? 0.2 : Math.sin(t * 1.2) * 0.12; m.userData.tongue.scale.z = sleep ? 0.2 : 1 + Math.sin(t * 14) * 0.25; break; }
        case 'elephant': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.25) * 0.25; m.userData.head.rotation.x = sleep ? 0.2 : Math.sin(t * 0.9) * 0.08; m.userData.ears.forEach((e, k) => { e.rotation.y = (k ? 1 : -1) * (sleep ? -0.2 : Math.sin(t * 2) * 0.35 - 0.15); }); break; }
        case 'beaver': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.4; m.userData.tail.rotation.x = sleep ? 0 : Math.max(0, Math.sin(t * 6)) * 0.35; m.userData.head.rotation.x = sleep ? 0.3 : Math.sin(t * 5) * 0.08; break; }
        case 'hen': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.7 + Math.sin(t * 0.35) * 0.6; m.userData.head.rotation.x = sleep ? 0.4 : Math.max(0, Math.sin(t * 2.4)) * 0.9; break; }
        case 'cow': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.2) * 0.35; m.userData.head.rotation.x = sleep ? 0.35 : Math.sin(t * 0.8) * 0.1; m.userData.head.rotation.z = sleep ? 0 : Math.sin(t * 2.2) * 0.05; break; }
        case 'sheep': { m.position.set(a.cx, SURF + (sleep ? 0 : Math.max(0, Math.sin(t * 2.6)) * 0.12), a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.5; m.userData.head.rotation.x = sleep ? 0.4 : Math.sin(t * 1.1) * 0.12; break; }
        case 'snail': { m.position.set(a.cx + (sleep ? 0 : Math.sin(t * 0.18) * 0.4), SURF, a.cz); m.rotation.y = 0.9; m.userData.head.rotation.y = sleep ? 0 : Math.sin(t * 0.7) * 0.4; break; }
        case 'crab': { m.position.set(a.cx + (sleep ? 0 : Math.sin(t * 0.9) * 0.45), SURF, a.cz); m.rotation.y = 0.4; m.userData.claws.forEach((c, k) => { c.rotation.z = (k ? 1 : -1) * (sleep ? 0 : Math.max(0, Math.sin(t * 3 + k * 1.5)) * 0.4); }); break; }
        case 'duck': { const ang = a.ang0 + Math.sin(t * 0.22) * 0.2, dr = Math.cos(t * 0.22) >= 0 ? 1 : -1; m.position.set(Math.cos(ang) * a.rr, SEA + 0.1 + (sleep ? 0 : Math.sin(t * 2) * 0.08), Math.sin(ang) * a.rr); m.rotation.set(0, -ang + (dr > 0 ? 0 : Math.PI), sleep ? 0 : Math.sin(t * 2.4) * 0.06); break; }
        case 'bee': {
          const tt = tm * a.spd * a.dir + a.ph; m.position.set(Math.cos(tt) * a.rad, a.y + Math.sin(tt * 3) * 1.1, Math.sin(tt) * a.rad + 3);
          m.rotation.y = -tt + (a.dir > 0 ? Math.PI : 0);
          a.birds.forEach((b, k) => { const f = Math.sin(time * 34 * (motion ? 1 : 0) + k) * 0.5; b.userData.wing.pl.rotation.z = f; b.userData.wing.pr.rotation.z = -f; });
          break;
        }
      }
    });

    // 撿得到的東西：上下浮動
    pickups.forEach(o => { if (o.s.visible) { o.s.position.y = o.base + Math.sin(tm * 2.4 + o.ph) * 0.12; o.ring.material.opacity = 0.5 + Math.sin(time * 3 + o.ph) * 0.3; } });
    if ((frames & 63) === 0) hooks.syncPickups && hooks.syncPickups();

    // 天空、氦氣球、彩色碎片、海
    clouds.forEach(c => { c.a += c.v * dt * motion; c.g.position.x = Math.cos(c.a) * c.d; c.g.position.z = Math.sin(c.a) * c.d; c.g.rotation.y = -c.a; c.g.visible = cinema || camera.position.distanceTo(c.g.position) > 70; });
    boats.forEach(b => { const t = tm * b.spd + b.ph; b.g.position.set(Math.cos(t) * b.rad, SEA + 0.3 + Math.sin(tm * 1.5 + b.ph) * 0.15, Math.sin(t) * b.rad); b.g.rotation.y = -t; b.g.rotation.z = Math.sin(tm * 1.3 + b.ph) * 0.05; });
    foams.forEach(f => { const s = 1 + Math.sin(tm * 0.8 + f.ph) * 0.025; f.m.scale.set(s, s, 1); f.m.material.opacity = (0.28 + Math.sin(tm * 0.8 + f.ph) * 0.1) * (1 - curN * 0.6); });
    planes.forEach((b, k) => { const a = tm * b.spd * b.dir + b.ph; b.g.position.set(Math.cos(a) * b.rad, b.y + Math.sin(tm * 0.9 + k) * 1.2, Math.sin(a) * b.rad); b.g.rotation.set(0, Math.sin(tm * 0.5 + k) * 0.5, Math.sin(tm * 1.1 + k) * 0.18); });
    snow.visible = motion > 0;
    if (motion) {
      const a = snowGeo.attributes.position.array, n = low ? Math.floor(RN / 3) : RN;
      for (let k = 0; k < n; k++) { const i = k * 3; a[i] += Math.sin(time * 1.1 + k) * dt * 0.7; a[i + 1] -= snowV[k] * dt; if (a[i + 1] < SEA) { a[i + 1] = 16; a[i] = ((k * 37.7) % 90) - 45; } }
      snowGeo.attributes.position.needsUpdate = true;
      snow.position.set(camera.position.x * 0.6, 0, camera.position.z * 0.6);
    }
    if (ffMat.opacity > 0.01) {
      const arr = ffGeo.attributes.position.array;
      for (let k = 0; k < FF; k++) { const s = ffSeed[k]; arr[k * 3] = s.x + Math.sin(tm * 0.6 + s.ph) * 0.8; arr[k * 3 + 1] = s.y + Math.sin(tm * 0.9 + s.ph * 2) * 0.5; arr[k * 3 + 2] = s.z + Math.cos(tm * 0.5 + s.ph) * 0.8; }
      ffGeo.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
    placeLabels();
  }
  requestAnimationFrame(frame);
  refreshLabels();

  return {
    focus, home, setHour, setBackground, refreshLabels, endTalk, syncPickups, setQuality, setHero, heroGo, wave,
    setPaused(b) { paused = !!b; labelHost.style.visibility = paused ? 'hidden' : ''; if (!paused) last = performance.now(); },
    setReduced(b) { motion = b ? 0 : 1; },
    startCinema, skipCinema, skipAnim, enterWalk, exitWalk,
    setPad(dir, on) { walk.pad[dir] = on; },
    interactNear,
    get heroOn() { return !!hero; },
    get heroIsland() { return heroIsland; },
    get walking() { return walking; },
    get busy() { return !!(cinema || camAnim); },
    get cinemaActive() { return !!cinema; },
    debug: { camera, scene, renderer, controls, worldNodes, peopleGroups, pickups, animals, walkable, hero: () => hero, heroMove, info: () => renderer.info, screenOf, screenOfPoint }
  };
}
