// 3D 熱帶雨林群島（Three.js r160）：島、地標、橋、居民、動物、冒險者、天空與海、落葉與彩虹、瀑布水霧、夜晚螢光、日夜燈光、運鏡、地面漫遊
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
  scene.background = new THREE.Color('#dff1e6');
  scene.fog = new THREE.Fog('#dff1e6', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#7cc4d8') }, hor: { value: new THREE.Color('#dff1e6') } };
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

  /* ---------- 遠景：雲霧繚繞、有大瀑布的雨林高山 ---------- */
  const VOLC = new THREE.Vector3(-34, 0, -175);
  const steamHaze = haloTex('rgba(255,255,255,0.75)', 'rgba(255,255,255,0)');
  const steams = [];
  function steam(g, x, y, z, n, size, rise) {      // 瀑布水霧：往上飄、慢慢變大變淡
    for (let k = 0; k < n; k++) {
      const m = new THREE.SpriteMaterial({ map: steamHaze, transparent: true, depthWrite: false, opacity: 0.3 });
      const sp2 = new THREE.Sprite(m); sp2.raycast = () => {}; g.add(sp2);
      steams.push({ sp: sp2, m, x, y, z, t: k / n, size, rise, dx: (Math.random() - 0.5) * size, dz: (Math.random() - 0.5) * size });
    }
  }
  const poolMat = new THREE.MeshStandardMaterial({ color: '#35bfae', emissive: '#12806f', emissiveIntensity: 0.18, roughness: 0.15, flatShading: true });
  glowMats.push({ m: poolMat, max: 0.9, base: 0.18 });
  function mountain(x, z, r0, H, seed) {
    const g = new THREE.Group(), r = rng(seed); g.position.set(x, SEA - 1, z);
    const geo = new THREE.CylinderGeometry(r0 * 0.12, r0, H, 18, 7), a = geo.attributes.position, col = [];
    const rock = new THREE.Color('#2f6b48'), snow = new THREE.Color('#79b86a'), c = new THREE.Color();
    for (let k = 0; k < a.count; k++) {
      const u = a.getY(k) / H + 0.5, j = 1 + Math.sin(k * 12.9) * 0.05;
      a.setX(k, a.getX(k) * (0.55 + 0.45 * (1 - u) + 0.0) * j); a.setZ(k, a.getZ(k) * (0.55 + 0.45 * (1 - u)) * j);
      c.copy(rock).lerp(snow, clamp((u - 0.32 + Math.sin(k * 7.3) * 0.12) * 4, 0.12, 1)); col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 })); m.position.y = H / 2; g.add(m);
    scene.add(g); return g;
  }
  const fallMat = new THREE.MeshBasicMaterial({ color: '#e6fbff', transparent: true, opacity: 0.9 });
  { const mt = mountain(VOLC.x, VOLC.z, 62, 44, 91); steam(mt, 6, 3, 52, 6, 14, 10); steam(mt, 0, 38, 6, 5, 16, 8);
    const w1 = box(6, 25, 1, fallMat, 6, 26, 25); w1.rotation.x = -0.62; w1.castShadow = false; mt.add(w1);
    const w2 = box(9, 17, 1, fallMat, 6, 9, 42); w2.rotation.x = -0.72; w2.castShadow = false; mt.add(w2); }
  hiOnly.push(mountain(130, -140, 40, 27, 92), mountain(52, -205, 44, 32, 93));
  // 遠方山脈剪影
  const silMat = new THREE.MeshBasicMaterial({ color: '#8fbf9f', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes);
  { const r = rng(17); for (let k = 0; k < 22; k++) { const a = (k / 22) * TAU + r() * 0.2, d = 190 + r() * 40; if (Math.abs(a - 4.5) < 0.35) continue; const h = 14 + r() * 26; const m = cone(10 + r() * 18, h, 5, silMat, Math.cos(a) * d, SEA + h / 2 - 1, Math.sin(a) * d); m.castShadow = false; m.receiveShadow = false; silhouettes.add(m); } }
  hiOnly.push(silhouettes);
  /* ---------- 海與浪花 ---------- */
  const seaGeo = new THREE.PlaneGeometry(560, 560, 64, 64);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#2fa89f', flatShading: true, roughness: 0.3, metalness: 0.1 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = SEA; sea.receiveShadow = true;
  scene.add(sea);
  const seaPos = seaGeo.attributes.position, seaBase = Float32Array.from(seaPos.array);
  let seaFrame = 0;
  function animateSea(t) {
    if (!motion || (seaFrame++ % (low ? 3 : 2))) return;
    const a = seaPos.array;
    for (let i = 0; i < a.length; i += 3) { const x = seaBase[i], y = seaBase[i + 1]; a[i + 2] = Math.sin(x * 0.08 + t * 0.9) * 0.22 + Math.cos(y * 0.1 + t * 1.1) * 0.2; }
    seaPos.needsUpdate = true;
  }
  const foams = [];

  /* ---------- 島的底座：岩石、沙灘、草地（三層） ---------- */
  const TOP = ['#8a6a45', '#5aa650', '#76c062'];
  function buildIsland(R, seed, lushSide) {
    const g = new THREE.Group(), r = rng(seed);
    g.add(cyl(R * 1.0, R * 1.1, 3.4, 13, M('#7d6048'), 0, -1.55, 0));
    // 岸邊的岩石，長著青苔
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU + r() * 0.3, d = R * (1.0 + r() * 0.08), h = 0.7 + r() * 0.7;
      const [x, z] = polar(a, d); const c = cyl(0.35 + r() * 0.3, 0.55 + r() * 0.3, h, 6, M(k % 3 ? '#8b7558' : '#6d7a68'), x, SEA + h / 2 - 0.2, z); c.rotation.y = r() * 3; g.add(c);
      if (k % 2) g.add(cyl(0.34 + r() * 0.2, 0.42 + r() * 0.2, 0.12, 6, M('#4f9a4c'), x, SEA + h - 0.18, z));
    }
    g.add(cyl(R * 1.2, R * 1.3, 0.8, 18, M('#efdca8'), 0, SEA + 0.06, 0));    // 沙灘（比浪高，不會被海面切掉）
    for (let k = 0; k < 6; k++) {            // 水面上的大蓮葉
      const [x, z] = polar(r() * 6.28, R * (1.42 + r() * 0.2)), q = 0.42 + r() * 0.42;
      const f = mesh(new THREE.CylinderGeometry(q, q * 0.92, 0.08, 14, 1, false, 0, TAU * 0.92), M('#3f9a58'), x, SEA + 0.36, z); f.rotation.y = r() * 6; g.add(f);
      if (k % 3 === 0) { g.add(cone(0.16, 0.26, 6, M('#ff8fb8'), x, SEA + 0.52, z)); g.add(sph(0.07, M('#ffe27a'), x, SEA + 0.64, z, 6, 4)); }
    }
    g.add(cyl(R, R * 1.02, 0.42, 28, M(TOP[0]), 0, 0.14, 0));
    g.add(cyl(R * 0.96, R * 1.0, 0.16, 28, M(TOP[1]), 0, 0.43, 0));
    g.add(cyl(R * 0.74, R * 0.76, 0.04, 26, M(TOP[2]), 0, SURF - 0.01, 0, false));
    // 垂到海面的藤蔓
    for (let k = 0; k < 14; k++) { const [x, z] = polar(r() * 6.28, R * 1.02), h = 0.5 + r() * 0.8; g.add(cyl(0.05, 0.02, h, 4, M(k % 2 ? '#3f8a45' : '#57a552'), x, 0.36 - h / 2, z)); }
    for (let k = 0; k < 4; k++) {
      const [x, z] = polar(lushSide + (r() - 0.5) * 1.1, R * (0.68 + r() * 0.18));
      const p = cyl(0.8 + r() * 0.7, 0.9 + r() * 0.7, 0.05, 9, M(k % 2 ? '#4b9648' : '#93cf73'), x, SURF + 0.005, z, false); p.rotation.y = r() * 3; g.add(p);
    }
    // 邊緣灌木、小石頭、蕨類
    for (let k = 0; k < 14; k++) { const [x, z] = polar(r() * 6.28, R * (0.87 + r() * 0.08)); const b = ico(0.28 + r() * 0.3, M(['#2f7d46', '#3f9150', '#58a84f'][k % 3]), x, SURF + 0.08, z, 1); b.scale.y = 0.75; g.add(b); }
    for (let k = 0; k < 7; k++) { const [x, z] = polar(r() * 6.28, R * (0.86 + r() * 0.1)); const c = ico(0.1 + r() * 0.16, M(r() > 0.5 ? '#8c8a78' : '#746c5c'), x, SURF + 0.05, z); c.rotation.set(r(), r(), r()); g.add(c); }
    for (let k = 0; k < 9; k++) { const [x, z] = polar(r() * 6.28, R * (0.8 + r() * 0.14)); fern(g, x, z, 0.5 + r() * 0.35, r); }
    { const [x, z] = polar(lushSide + Math.PI + 0.3, R * 1.1); hotPool(g, x, SEA + 0.46, z, 0.62, r, 1); }
    const foam = mesh(new THREE.RingGeometry(R * 1.27, R * 1.42, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }), 0, SEA + 0.4, 0, false);
    foam.rotation.x = -Math.PI / 2; g.add(foam); foams.push({ m: foam, ph: r() * 6 });
    return { g, r };
  }
  const leafGeo = new THREE.ConeGeometry(0.09, 0.8, 4);
  function fern(g, x, z, s, r) {       // 蕨類：一圈往外彎的葉子
    const q = grp(x, z, r() * 6);
    for (let k = 0; k < 7; k++) { const p = new THREE.Group(); p.rotation.y = (k / 7) * TAU; const l = mesh(leafGeo, M(k % 2 ? '#3a944a' : '#62b455'), 0, 0.3, 0.26, false); l.rotation.x = 0.85; l.scale.set(1.3, 1, 0.5); p.add(l); q.add(p); }
    q.scale.setScalar(s); g.add(q);
  }
  function hotPool(g, x, y, z, rad, r, n) {          // 石頭圍起來的水池＋薄薄的水霧
    g.add(cyl(rad, rad, 0.08, 18, poolMat, x, y + 0.06, z));
    const c = Math.max(7, Math.round(rad * 9));
    for (let k = 0; k < c; k++) { const [dx, dz] = polar((k / c) * TAU, rad * 1.08); const st = ico(0.2 + r() * 0.12 + rad * 0.05, M(k % 3 ? '#80796a' : '#5f8a58'), x + dx, y + 0.08, z + dz); st.rotation.set(r() * 3, r() * 3, 0); st.scale.y = 0.75; g.add(st); }
    if (rad > 1) { const rk = ico(0.62, M('#7d7564'), x, y + 0.06, z); rk.scale.y = 0.55; g.add(rk); const ms = ico(0.42, M('#5a9a50'), x, y + 0.27, z); ms.scale.y = 0.3; g.add(ms); }
    steam(g, x, y + 0.2, z, MOBILE ? Math.ceil(n / 2) : n, 0.8 + rad * 0.4, 1.2 + rad * 0.3);
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#c9b48a'), s2 = M('#b39c72');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = cyl(0.36, 0.38, 0.06, 7, k % 2 ? s1 : s2, x, SURF + 0.03, z); s.rotation.y = k; s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = cyl(0.34, 0.36, 0.06, 7, s1, x, SURF + 0.03, z); s.castShadow = false; g.add(s); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#8a6440'), n = 7, rr = R * 0.88;
    let prev = null;
    for (let k = 0; k <= n; k++) {
      const [x, z] = polar(lerp(a0, a1, k / n), rr);
      g.add(box(0.1, 0.55, 0.1, wood, x, SURF + 0.27, z));
      g.add(sph(0.09, M(k % 2 ? '#ff8f5a' : '#ffd45e'), x, SURF + 0.58, z, 6, 4));
      if (prev) {
        const dx = x - prev.x, dz = z - prev.z, len = Math.hypot(dx, dz);
        for (const hh of [0.2, 0.42]) { const rail = box(len, 0.06, 0.05, wood, (x + prev.x) / 2, SURF + hh, (z + prev.z) / 2); rail.rotation.y = -Math.atan2(dz, dx); g.add(rail); }
      }
      prev = { x, z };
    }
  }
  function lanternRow(g, x, z, rot) {     // 竹燈籠
    const q = grp(x, z, rot);
    q.add(box(1.9, 0.12, 0.7, M('#8a6440'), 0, 0.06, 0));
    [-0.65, 0, 0.65].forEach((px, k) => { q.add(cyl(0.2, 0.2, 0.46, 8, M('#b9c86a'), px, 0.34, 0)); q.add(cyl(0.21, 0.21, 0.2, 8, glowMat(['#ffcf6a', '#fff0a0', '#ffb070'][k], 2.6, 0.5), px, 0.34, 0)); q.add(cyl(0.23, 0.23, 0.05, 8, M('#7d8f3f'), px, 0.59, 0)); });
    g.add(q);
  }
  function bench(g, x, z, rot) {
    const q = grp(x, z, rot), w = M('#9a6b3f');
    q.add(box(1, 0.08, 0.36, w, 0, 0.38, 0)); q.add(box(1, 0.3, 0.06, w, 0, 0.6, -0.16));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {
    const w = M('#b98a4f');
    g.add(box(0.5, 0.5, 0.5, w, x, SURF + 0.25, z)); g.add(box(0.4, 0.4, 0.4, M('#9a6b3f'), x + 0.46, SURF + 0.2, z + 0.1));
    const c = box(0.34, 0.34, 0.34, w, x + 0.05, SURF + 0.67, z); c.rotation.y = 0.5; g.add(c);
  }
  function signpost(g, x, z, rot, col) {
    const q = grp(x, z, rot);
    q.add(cyl(0.05, 0.05, 1.2, 6, M('#6b4a2f'), 0, 0.6, 0));
    q.add(box(0.9, 0.36, 0.06, M(col), 0, 1.0, 0.04)); q.add(box(0.92, 0.06, 0.1, M('#58a84f'), 0, 1.2, 0.04));
    g.add(q);
  }
  function lamp(g, x, z, withLight) {
    g.add(cyl(0.05, 0.07, 1.9, 6, M('#30323e'), x, SURF + 0.95, z));
    g.add(cone(0.22, 0.2, 6, M('#30323e'), x, SURF + 2.15, z));
    g.add(sph(0.16, glowMat('#ffe9a0', 2.4, 0.2), x, SURF + 1.98, z, 8, 6));
    if (withLight && pointLights.length < 4) { const pl = new THREE.PointLight('#ffd98a', 0, 16, 1.6); pl.position.set(x, SURF + 2.1, z); g.add(pl); pointLights.push(pl); }
  }
  function tree(g, x, z, s) {      // 棕櫚樹：彎彎的樹幹＋垂下的大葉子
    const q = grp(x, z, x * 1.7 + z), bark = M('#9a7650');
    let px = 0, py = 0;
    for (let k = 0; k < 6; k++) { const c = cyl((0.15 - k * 0.012) * s, (0.18 - k * 0.012) * s, 0.58 * s, 7, k % 2 ? bark : M('#87643f'), px, py + 0.28 * s, 0); c.rotation.z = -k * 0.045; q.add(c); px += k * 0.03 * s; py += 0.53 * s; }
    const top = new THREE.Group(); top.position.set(px, py, 0); q.add(top);
    for (let k = 0; k < 9; k++) {
      const p = new THREE.Group(); p.rotation.y = (k / 9) * TAU; top.add(p); const c = M(k % 2 ? '#2f8a48' : '#4fa850');
      const a = box(0.42 * s, 0.045, 0.95 * s, c, 0, 0.1 * s, 0.48 * s); a.rotation.x = -0.1; p.add(a);
      const b = cone(0.21 * s, 0.85 * s, 4, c, 0, -0.14 * s, 1.22 * s); b.rotation.x = Math.PI / 2 + 0.62; b.scale.z = 0.25; p.add(b);
    }
    [0, 2.1, 4.2].forEach(a => top.add(sph(0.13 * s, M('#a8622e'), Math.cos(a) * 0.17 * s, -0.08 * s, Math.sin(a) * 0.17 * s, 7, 5)));
    g.add(q); return q;
  }
  function plum(g, x, z, s) {      // 鳳凰木：傘狀樹冠、火紅的花
    const q = grp(x, z, 0);
    q.add(cyl(0.11 * s, 0.19 * s, 1.5 * s, 6, M('#7a5a40'), 0, 0.75 * s, 0));
    [[0.4, 1.6, 0, -0.9], [-0.4, 1.6, 0.1, 0.9], [0.05, 1.75, -0.3, 0.1]].forEach(([bx, by, bz, rz]) => { const b = cyl(0.04 * s, 0.07 * s, 0.9 * s, 5, M('#7a5a40'), bx * s, by * s, bz * s); b.rotation.z = rz; q.add(b); });
    [[0, 2.15, 0, 0.75, '#4a9a4a'], [0.7, 1.95, 0.15, 0.55, '#5cab50'], [-0.7, 1.95, 0.1, 0.55, '#3f8d46'], [0.1, 1.98, -0.65, 0.5, '#4a9a4a'], [0.05, 1.98, 0.62, 0.5, '#5cab50']].forEach(([px, py, pz, r, c]) => { const f = ico(r * s, M(c), px * s, py * s, pz * s, 1); f.scale.y = 0.5; q.add(f); const fl = ico(r * 0.82 * s, M('#ee4b2b'), px * s, (py + r * 0.24) * s, pz * s, 1); fl.scale.y = 0.42; q.add(fl); });
    g.add(q); return q;
  }
  function bamboo(g, x, z, n, r) {       // 竹叢（台灣黑熊旁邊）
    for (let k = 0; k < n; k++) {
      const h = 1.8 + r() * 1.6, bx = x + (r() - 0.5) * 1.3, bz = z + (r() - 0.5) * 1.3, q = grp(bx, bz, r() * 3), c = M(k % 2 ? '#7fb24a' : '#94c25a');
      q.rotation.z = (r() - 0.5) * 0.16; q.add(cyl(0.06, 0.075, h, 6, c, 0, h / 2, 0));
      for (let j = 1; j < 5; j++) q.add(cyl(0.085, 0.085, 0.04, 6, M('#5d8c36'), 0, h * j / 5, 0));
      for (let j = 0; j < 4; j++) { const l = cone(0.08, 0.6, 4, M('#4f9a45'), Math.cos(j * 1.7) * 0.24, h * (0.72 + j * 0.08), Math.sin(j * 1.7) * 0.24); l.rotation.set(Math.sin(j * 1.7) * 1.9, 0, -Math.cos(j * 1.7) * 1.9); q.add(l); }
      g.add(q);
    }
  }
  function shrooms(g, x, z, rot) {      // 會發光的大香菇
    const q = grp(x, z, rot), cols = ['#5fe0c8', '#9a8cff', '#7ff0a0', '#ff9ad0'];
    [[0, 0, 1.0], [0.75, 0.25, 0.62], [-0.65, 0.3, 0.7], [0.2, -0.7, 0.5], [-0.4, -0.55, 0.4]].forEach(([px, pz, k], j) => {
      q.add(cyl(0.13 * k, 0.2 * k, 1.5 * k, 8, M('#f2ead4'), px, 0.75 * k, pz));
      const c = mesh(new THREE.SphereGeometry(0.72 * k, 14, 7, 0, TAU, 0, Math.PI / 2), glowMat(cols[j % 4], 1.5, 0.12), px, 1.4 * k, pz); c.scale.y = 0.75; q.add(c);
      q.add(cyl(0.7 * k, 0.5 * k, 0.07, 14, M('#fff3da'), px, 1.38 * k, pz));
      for (let d = 0; d < 5; d++) { const a = d * 1.26 + j; q.add(sph(0.08 * k, M('#ffffff'), px + Math.cos(a) * 0.45 * k, 1.4 * k + 0.41 * k, pz + Math.sin(a) * 0.45 * k, 6, 4)); }
    });
    g.add(q); return q;
  }
  function flowerBed(g, x, z, r, rad) {      // 花圃＋觀察用的相機腳架
    const q = grp(x, z, r() * 6.28); g.add(q);
    q.add(cyl(rad + 0.2, rad + 0.35, 0.06, 12, M('#8a6a45'), 0, 0.02, 0, false));
    [0, 2.1, 4.2].forEach(a => q.add(beam(new THREE.Vector3(0, 1.05, 0), new THREE.Vector3(Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.4), 0.03, M('#4a4a44'))));
    q.add(box(0.4, 0.28, 0.24, M('#2f3a36'), 0, 1.2, 0)); const ln = cyl(0.1, 0.12, 0.2, 10, M('#8fb8c8', { roughness: 0.2 }), 0, 1.2, 0.2); ln.rotation.x = Math.PI / 2; q.add(ln); q.add(box(0.12, 0.08, 0.1, M('#c2452d'), 0.08, 1.38, 0));
    const cols = ['#ff7f9f', '#ffc93c', '#ffffff', '#b77be0', '#ff8a4a'];
    for (let k = 0; k < 16; k++) { const [dx, dz] = polar(r() * 6.28, 0.5 + r() * (rad - 0.4)), h = 0.18 + r() * 0.2; q.add(cyl(0.015, 0.015, h, 4, M('#4f9a4c'), dx, h / 2, dz)); q.add(ico(0.09, M(cols[k % 5]), dx, h + 0.03, dz)); }
  }
  function cottage(g, x, z, rot, wall, roof) {      // 茅草高腳屋
    const q = grp(x, z, rot), w = M('#8a6440');
    [[-0.62, -0.45], [0.62, -0.45], [-0.62, 0.45], [0.62, 0.45]].forEach(([px, pz]) => q.add(cyl(0.07, 0.08, 0.6, 6, w, px, 0.3, pz)));
    q.add(box(1.7, 0.1, 1.5, w, 0, 0.6, 0.08)); q.add(box(1.4, 0.95, 1.05, M(wall), 0, 1.1, 0));
    [[1.3, 0.75, 1.9], [0.95, 0.6, 2.3]].forEach(([rr, h, y], k) => { const rf = cone(rr, h, 4, M(k ? '#d9b45e' : '#c49a45'), 0, y, 0); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.9; q.add(rf); });
    q.add(box(1.42, 0.1, 0.04, M(roof), 0, 1.5, 0.54));
    q.add(box(0.34, 0.6, 0.05, M('#6b4a2f'), 0, 0.95, 0.54));
    [-0.47, 0.47].forEach(px => q.add(box(0.28, 0.28, 0.05, glowMat('#ffd98a', 2.2, 0.08), px, 1.12, 0.54)));
    const ld = box(0.4, 0.05, 0.85, w, 0, 0.3, 1.1); ld.rotation.x = 0.8; q.add(ld);
    g.add(q); return q;
  }
  function tent(g, x, z, rot) {        // 研究員的帳篷
    const q = grp(x, z, rot), c = M('#e08a3a', { side: THREE.DoubleSide }), c2 = M('#c96f28');
    const t = cyl(1.35, 1.35, 2.1, 3, c, 0, 0.62, 0); t.rotation.set(Math.PI / 2, Math.PI, 0); t.scale.set(1, 1, 0.92); q.add(t);
    const dr = cyl(0.8, 0.8, 0.05, 3, glowMat('#ffd98a', 1.8, 0.25), 0, 0.42, 1.06); dr.rotation.set(Math.PI / 2, Math.PI, 0); dr.scale.set(0.75, 1, 1); q.add(dr);
    q.add(box(0.06, 0.06, 2.3, c2, 0, 1.86, 0)); q.add(box(2.7, 0.05, 2.4, M('#5f7f4a'), 0, 0.03, 0));
    g.add(q); return q;
  }
  function bunting(g, x1, z1, x2, z2) {
    g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x1, SURF + 1.35, z1)); g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x2, SURF + 1.35, z2));
    const cols = ['#c2452d', '#ffd84a', '#1f7f9c', '#ff6f91', '#5a4fb0'];
    for (let k = 1; k <= 11; k++) {
      const t = k / 12, x = lerp(x1, x2, t), z = lerp(z1, z2, t), y = SURF + 2.6 - Math.sin(t * Math.PI) * 0.5;
      const f = cone(0.13, 0.32, 3, M(cols[k % 5], { side: THREE.DoubleSide }), x, y - 0.15, z); f.rotation.x = Math.PI; g.add(f);
      if (k % 2) g.add(sph(0.06, glowMat('#fff2b0', 2.4, 0.15), x, y + 0.02, z, 6, 4));
    }
  }
  function stall(g, x, z, rot, k) {
    const q = grp(x, z, rot);
    q.add(box(1.4, 0.75, 0.65, M('#9a6b3f'), 0, 0.37, 0));
    [-0.65, 0.65].forEach(px => q.add(box(0.07, 1.5, 0.07, M('#6b4a2f'), px, 0.75, -0.28)));
    const aw = box(1.6, 0.08, 1.0, M(k ? '#1f7f9c' : '#c2452d'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
    for (let j = 0; j < 5; j++) { const lf = box(0.3, 0.05, 1.12, M(j % 2 ? '#4fa850' : '#2f8a48'), -0.64 + j * 0.32, 1.59, -0.05); lf.rotation.x = -0.2; q.add(lf); }
    for (let j = 0; j < 4; j++) q.add(sph(0.08, glowMat(['#ff6f91', '#ffd84a', '#7ad0ff', '#9bff8a'][j], 2.2, 0.2), -0.55 + j * 0.37, 1.4, 0.38, 6, 5));
    for (let j = 0; j < 4; j++) q.add(j % 2 ? cyl(0.06, 0.06, 0.2, 8, M(['#c4413a', '#1f3b4d'][j >> 1]), -0.45 + j * 0.3, 0.85, 0.05) : sph(0.1, M(['#ffd84a', '#ff9a5a'][j >> 1]), -0.45 + j * 0.3, 0.82, 0.05, 6, 5));
    g.add(q);
  }
  function dock(g, R, a) {         // 碼頭＋小船
    const q = grp(...polar(a, R * 0.92), faceOut(a));
    q.position.y = SURF - 0.15;
    for (let k = 0; k < 7; k++) q.add(box(1.2, 0.08, 0.36, M(k % 2 ? '#a8774a' : '#8a6440'), 0, 0, k * 0.4 + 0.2));
    [[-0.55, 0.4], [0.55, 0.4], [-0.55, 2.6], [0.55, 2.6]].forEach(([px, pz]) => q.add(cyl(0.07, 0.07, 1.8, 6, M('#5a3a22'), px, -0.6, pz)));
    const boat = new THREE.Group(); boat.position.set(1.3, SEA - SURF + 0.3, 2.0);
    boat.add(box(0.8, 0.3, 1.8, M('#c2452d'), 0, 0, 0)); boat.add(box(0.66, 0.06, 1.6, M('#d9b58a'), 0, 0.16, 0));
    q.add(boat);
    anims.push(t => { boat.rotation.z = Math.sin(t * 1.4 + a) * 0.06 * motion; boat.position.y = SEA - SURF + 0.3 + Math.sin(t * 1.1 + a) * 0.05 * motion; });
    g.add(q); return q;
  }

  /* ---------- 地標 ---------- */
  const towerPanels = {};
  let clockHands = [];
  function landTower() {       // 中央：巨樹研究站
    const q = grp(0, 0, 0);
    q.add(cyl(2.6, 2.9, 0.35, 10, M('#8b7558'), 0, 0.17, 0));
    q.add(cyl(2.2, 2.4, 0.25, 10, M('#5aa650'), 0, 0.45, 0));
    q.add(cyl(1.35, 1.6, 5.8, 8, M('#8a6543'), 0, 3.4, 0));
    q.add(cyl(2.0, 1.8, 0.24, 10, M('#a8774a'), 0, 6.4, 0));
    C.islands.forEach(isl => {
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]);
      const m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true });
      const pn = box(0.7, 2.6, 0.12, m, Math.cos(a) * 1.48, 3.3, Math.sin(a) * 1.48); pn.rotation.y = faceOut(a); q.add(pn);
      towerPanels[isl.id] = m;
    });
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4 + Math.PI / 4, cx = Math.cos(a) * 1.12, cz = Math.sin(a) * 1.12;
      const face = new THREE.Group(); face.position.set(cx, 7.4, cz); face.rotation.y = faceOut(a);
      const disc = cyl(0.62, 0.62, 0.08, 20, M('#fffaf0'), 0, 0, 0); disc.rotation.x = Math.PI / 2; face.add(disc);
      const hh = box(0.06, 0.34, 0.04, M('#222'), 0, 0.15, 0.06), mh = box(0.04, 0.5, 0.04, M('#222'), 0, 0.23, 0.08);
      const hp = new THREE.Group(), mp = new THREE.Group(); hp.position.z = 0.02; mp.position.z = 0.02; hp.add(hh); mp.add(mh); face.add(hp, mp);
      clockHands.push({ hp, mp }); q.add(face);
    }
    q.add(box(2.2, 1.6, 2.2, M('#c99a5b'), 0, 7.4, 0));
    q.add(cone(1.95, 1.2, 8, M('#c49a45'), 0, 8.75, 0));
    // 巨樹的樹冠與樹根
    [[-2.1, 8.9, 0.3, 1.45], [2.1, 8.8, -0.3, 1.45], [0.2, 9.1, -2.0, 1.5], [-0.2, 8.6, 2.1, 1.15], [1.4, 9.9, 0.9, 1.2], [-1.3, 9.9, -0.8, 1.3], [0, 10.3, 0, 1.25]].forEach(([x, y, z, r], k) => { const f = ico(r, M(['#2f8a48', '#3f9c4e', '#5bb055'][k % 3]), x, y, z, 1); f.scale.y = 0.72; q.add(f); });
    for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.5; q.add(beam(new THREE.Vector3(Math.cos(a) * 1.2, 1.7, Math.sin(a) * 1.2), new THREE.Vector3(Math.cos(a) * 2.5, 0.45, Math.sin(a) * 2.5), 0.24, M('#7d5a3a'))); }
    for (let k = 0; k < 9; k++) { const a = k * 0.7, h = 1.2 + (k % 3) * 0.7; q.add(cyl(0.035, 0.02, h, 4, M('#4fa850'), Math.cos(a) * 2.3, 8.3 - h / 2, Math.sin(a) * 2.3)); }
    // 樹頂：大放大鏡，慢慢轉著觀察整片雨林
    const gold = M('#e8b84a', { metalness: 0.5, roughness: 0.35 }), mag = new THREE.Group(); mag.position.y = 12.35; q.add(mag);
    q.add(cyl(0.12, 0.16, 1.0, 8, gold, 0, 11.3, 0));
    const lensG = new THREE.Group(); mag.add(lensG);
    lensG.add(mesh(new THREE.TorusGeometry(1.15, 0.14, 8, 32), gold, 0, 0.3, 0));
    const gl = cyl(1.08, 1.08, 0.06, 28, new THREE.MeshStandardMaterial({ color: '#c8f4ff', emissive: '#7fd8f0', emissiveIntensity: 0.2, transparent: true, opacity: 0.45, roughness: 0.1 }), 0, 0.3, 0); gl.rotation.x = Math.PI / 2; gl.castShadow = false; lensG.add(gl); glowMats.push({ m: gl.material, max: 0.9, base: 0.2 });
    const hd = cyl(0.13, 0.17, 1.5, 8, M('#8a4a24'), 1.45, -0.98, 0); hd.rotation.z = Math.PI / 4 + 0.02; lensG.add(hd);
    anims.push(t => { mag.rotation.y = t * 0.35 * motion; lensG.rotation.x = Math.sin(t * 0.6) * 0.18 * motion; });
    return q;
  }
  function onsen(g, x, z, rot, r) {        // 小瀑布與水池
    const q = grp(x, z, rot); g.add(q);
    hotPool(q, 0, 0, 0, 1.75, r, 5);
    [[-1.0, 0.9, -2.1, 1.05], [0.95, 1.0, -2.15, 1.1], [0, 1.5, -2.35, 1.15], [-0.75, 2.15, -2.4, 0.8], [0.8, 2.2, -2.4, 0.8]].forEach(([px, py, pz, rr], k) => { const c = ico(rr, M(k % 2 ? '#80796a' : '#6d6a5a'), px, py - 0.35, pz); c.rotation.y = k; q.add(c); });
    [[-0.85, 2.72, -2.4], [0.85, 2.8, -2.4], [0, 2.5, -2.8], [-1.5, 1.35, -2.0], [1.55, 1.45, -2.0]].forEach(([px, py, pz], k) => { const b = ico(0.5, M(k % 2 ? '#3f9150' : '#58a84f'), px, py, pz, 1); b.scale.y = 0.55; q.add(b); });
    const w = box(0.95, 2.3, 0.14, fallMat, 0, 1.25, -1.28); w.rotation.x = -0.06; w.castShadow = false; q.add(w);
    const drops = []; for (let k = 0; k < 8; k++) { const d = sph(0.09, fallMat, 0, 0, 0, 6, 4); d.castShadow = false; q.add(d); drops.push(d); }
    anims.push(t => drops.forEach((d, k) => { const u = ((motion ? t * 0.9 : 0) + k / 8) % 1; d.position.set(-0.4 + (k * 0.37) % 0.85, 2.35 - u * u * 2.2, -1.16 + u * 0.12); }));
    return q;
  }
  function landBean() {       // 1-1 會長大的巨豆苗：種子 → 幼苗 → 開花 → 結果，再重來
    const q = grp(0, 0, 0), stemM = M('#5fae4a'), leafM = M('#3f9a48'), leaf2 = M('#62b955');
    q.add(cyl(1.7, 1.95, 0.4, 12, M('#8b7558'), 0, 0.2, 0)); q.add(cyl(1.55, 1.6, 0.14, 12, M('#5f4028'), 0, 0.44, 0));
    const seed = sph(0.55, M('#c98a4a', { roughness: 0.5 }), 0, 0.72, 0, 14, 10); seed.scale.set(1.25, 0.8, 0.85); q.add(seed);
    // 沿著彎曲的莖往上長：每一節依照成長進度出現
    const N = 16, at = u => new THREE.Vector3(Math.sin(u * 5.5) * 0.42 * u, 0.7 + u * 5.6, Math.cos(u * 4.5) * 0.3 * u);
    const seg = []; for (let k = 0; k < N; k++) { const b = beam(at(k / N), at((k + 1.15) / N), 0.17 - k * 0.006, stemM); b.castShadow = true; q.add(b); seg.push(b); }
    const leaves = [2, 4, 6, 8, 10, 12, 14].map((k, j) => { const p = new THREE.Group(); p.position.copy(at(k / N)); p.rotation.y = j * 2.3; const st = beam(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.25, 0.5), 0.045, stemM); p.add(st);
      [-1, 0, 1].forEach(sg => { const l = sph(0.42, sg ? leafM : leaf2, sg * 0.42, 0.28 - Math.abs(sg) * 0.06, 0.62 + (sg ? 0 : 0.42), 10, 6); l.scale.set(0.85, 0.13, 1.25); l.rotation.y = sg * 0.7; p.add(l); }); q.add(p); return { p, u: k / N, s: 1.25 - j * 0.07 }; });
    const top = new THREE.Group(); top.position.copy(at(1)); q.add(top);
    const fl = new THREE.Group(); top.add(fl); for (let k = 0; k < 7; k++) { const a = k * TAU / 7, pt = sph(0.36, M(k % 2 ? '#ff8fc0' : '#ffb0d4'), Math.cos(a) * 0.48, 0.12, Math.sin(a) * 0.48, 8, 6); pt.scale.set(1.15, 0.35, 1.15); fl.add(pt); } fl.add(sph(0.3, glowMat('#ffd84a', 1.8, 0.35), 0, 0.2, 0, 10, 8));
    const pods = [0.55, 0.72, 0.88].map((u, k) => { const p = new THREE.Group(); p.position.copy(at(u)); p.rotation.y = k * 2.1 + 1; const b = mesh(new THREE.CapsuleGeometry(0.13, 0.95, 4, 8), M('#8fcf5a'), 0, -0.5, 0.38); b.rotation.x = 0.16; p.add(b); [-0.32, 0, 0.32].forEach(dy => p.add(sph(0.16, M('#a6dd6c'), 0, -0.5 + dy, 0.42, 8, 6))); q.add(p); return p; });
    const show = (o, v) => { o.visible = v > 0.02; if (o.visible) o.scale.setScalar(v); };
    anims.push(t => {
      const c = motion ? (t + 9) % 22 : 13, grow = ease(clamp(c / 8, 0, 1)) * (1 - ease(clamp((c - 20) / 2, 0, 1)));
      seg.forEach((b, k) => { b.visible = grow * N > k; }); leaves.forEach(l => show(l.p, l.s * clamp((grow - l.u) * 5, 0, 1)));
      top.visible = grow > 0.96; show(fl, clamp((c - 8) / 1.5, 0, 1) * clamp((16 - c) / 1.5, 0, 1) * 1.25); pods.forEach(p => show(p, clamp((c - 13.5) / 2, 0, 1) * clamp((20.5 - c) / 1, 0, 1)));
    });
    // 四塊石碑：四種生命現象
    ['⚡', '🌱', '👋', '🥚'].forEach((e, k) => { const a = k * TAU / 4 + 0.785, x = Math.cos(a) * 1.75, z = Math.sin(a) * 1.75; q.add(cyl(0.26, 0.32, 0.8, 7, M('#a59a80'), x, 0.5, z)); const sp3 = emojiSprite(e, 0.62); sp3.position.set(x, 1.25, z); q.add(sp3); });
    return q;
  }
  function landGlobe() {      // 1-1 生物圈地球儀：外面薄薄一層綠光就是生物圈
    const q = grp(0, 0, 0), brass = M('#c9973f', { metalness: 0.5, roughness: 0.4 });
    q.add(cyl(1.7, 2.0, 0.4, 12, M('#8b7558'), 0, 0.2, 0)); q.add(cyl(0.9, 1.4, 0.5, 12, brass, 0, 0.62, 0)); q.add(cyl(0.16, 0.22, 1.0, 10, brass, 0, 1.3, 0));
    const tilt = new THREE.Group(); tilt.position.y = 4.1; tilt.rotation.z = -0.41; q.add(tilt);
    const arc = mesh(new THREE.TorusGeometry(2.45, 0.1, 8, 40, Math.PI * 1.02), brass, 0, 0, 0); arc.rotation.z = -Math.PI / 2; tilt.add(arc); [-1, 1].forEach(f => tilt.add(cyl(0.08, 0.08, 0.7, 8, brass, 0, f * 2.2, 0)));
    const e = new THREE.Group(); tilt.add(e); e.add(sph(1.85, M('#2f7fc0', { roughness: 0.45, flatShading: false }), 0, 0, 0, 32, 20));
    // 陸地：貼在球面上的扁圓塊
    [[0.4, 0.5, 0.75], [0.25, 0.95, 0.6], [-0.35, 0.7, 0.5], [0.75, 2.4, 0.95], [0.55, 3.0, 0.8], [0.2, 2.75, 0.55], [-0.45, 3.9, 0.5], [0.55, 4.6, 0.7], [0.05, 4.9, 0.5], [-0.35, 5.2, 0.55]].forEach(([la, lo, r], k) => { const p = ico(r, M(k % 3 ? '#56a84f' : '#c9a95e'), Math.cos(la) * Math.cos(lo) * 1.68, Math.sin(la) * 1.68, Math.cos(la) * Math.sin(lo) * 1.68, 1); p.lookAt(0, 0, 0); p.scale.set(1, 0.85, 0.32); e.add(p); });
    [1, -1].forEach(f => { const c = sph(0.75, M('#f7fbff'), 0, f * 1.5, 0, 14, 8); c.scale.y = 0.52; e.add(c); });
    const shell = sph(2.08, new THREE.MeshStandardMaterial({ color: '#8dffae', emissive: '#4fe08a', emissiveIntensity: 0.45, transparent: true, opacity: 0.2, depthWrite: false, roughness: 0.3 }), 0, 0, 0, 28, 18); shell.castShadow = false; tilt.add(shell); glowMats.push({ m: shell.material, max: 1.4, base: 0.45 });
    // 繞著飛、游的生物
    const life = ['🦅', '🐋', '🐻‍❄️', '🌵', '🐟'].map((m, k) => { const sp3 = emojiSprite(m, 0.72); q.add(sp3); return { sp3, a: k * TAU / 5, y: [1.1, -0.9, 1.5, 0.1, -0.35][k] }; });
    anims.push(t => { e.rotation.y = t * 0.25 * motion; life.forEach(o => { const a = o.a + t * 0.18 * motion, rr = Math.sqrt(2.75 * 2.75 - o.y * o.y); o.sp3.position.set(Math.cos(a) * rr, 4.1 + o.y, Math.sin(a) * rr); }); });
    return q;
  }
  function landLab() {      // 1-2 對照實驗溫室：兩間只差一個條件（有沒有照光）
    const q = grp(0, 0, 0), glass = M('#d8f6ff', { transparent: true, opacity: 0.24, roughness: 0.1 }), fr = M('#f4f1e4'), pot = M('#c4693a');
    q.add(box(5.2, 0.3, 3.0, M('#8b7558'), 0, 0.15, 0)); q.add(box(4.9, 0.12, 2.7, M('#d9c49a'), 0, 0.34, 0));
    [-1, 1].forEach(sg => {
      const h = new THREE.Group(); h.position.set(sg * 1.25, 0.4, 0); q.add(h); const lit = sg > 0;
      const gl = box(2.1, 2.7, 2.1, glass, 0, 1.35, 0); gl.castShadow = false; h.add(gl); const rf = cone(1.52, 0.9, 4, glass, 0, 3.15, 0); rf.rotation.y = Math.PI / 4; rf.castShadow = false; h.add(rf);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => { h.add(box(0.09, 2.7, 0.09, fr, x * 1.05, 1.35, z * 1.05)); h.add(beam(new THREE.Vector3(x * 1.05, 2.7, z * 1.05), new THREE.Vector3(0, 3.6, 0), 0.045, fr)); });
      [0.05, 2.7].forEach(y => { [-1, 1].forEach(z => { h.add(box(2.15, 0.09, 0.09, fr, 0, y, z * 1.05)); h.add(box(0.09, 0.09, 2.15, fr, z * 1.05, y, 0)); }); });
      h.add(cyl(0.48, 0.34, 0.6, 12, pot, 0, 0.36, 0)); h.add(cyl(0.43, 0.43, 0.06, 12, M('#4f3825'), 0, 0.67, 0));
      const pl = new THREE.Group(); pl.position.y = 0.68; h.add(pl); const c1 = M(lit ? '#3f9a48' : '#c5cf7a'), H = lit ? 1.55 : 0.75;
      pl.add(cyl(0.05, 0.07, H, 6, M(lit ? '#62a84a' : '#d8dc9a'), 0, H / 2, 0)); for (let k = 0; k < (lit ? 7 : 3); k++) { const a = k * 2.2, l = sph(lit ? 0.34 : 0.2, c1, Math.cos(a) * (lit ? 0.34 : 0.2), H * (0.35 + k * (lit ? 0.1 : 0.25)), Math.sin(a) * (lit ? 0.34 : 0.2), 8, 6); l.scale.set(1.2, 0.3, 0.8); l.rotation.y = -a; pl.add(l); }
      if (lit) pl.add(ico(0.24, M('#ffd45e'), 0, H + 0.12, 0, 1));
      anims.push(t => pl.scale.setScalar(motion ? (lit ? 0.72 + 0.28 * Math.sin(Math.min(1, (t % 14) / 9) * Math.PI / 2) : 0.94) * (lit ? 1.2 : 1) : 1));
      const lp = sph(0.2, lit ? glowMat('#fff0a0', 3, 1.6) : M('#59605a'), 0, 2.55, 0, 10, 8); h.add(lp); if (lit) { const cn = cone(0.85, 1.9, 16, new THREE.MeshBasicMaterial({ color: '#fff3a8', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }), 0, 1.6, 0); cn.castShadow = false; h.add(cn); }
      [-1, 1].forEach(f => { const n = numberSprite(lit ? '照光' : '不照光', lit ? '#a3530f' : '#4a5560'); n.position.set(0, 0.1, f * 1.4); h.add(n); });
    });
    // 上方：問號 ↔ 燈泡
    const a = emojiSprite('❓', 1.25), b = emojiSprite('💡', 1.25); q.add(a, b);
    anims.push(t => { const on = motion && Math.floor(t / 5) % 2 === 1, y = 5.3 + Math.sin(t * 1.6) * 0.15 * motion; a.visible = !on; b.visible = on; a.position.set(0, y, 0); b.position.set(0, y, 0); });
    return q;
  }
  function numberSprite(txt, bg = '#1f7a42') {
    const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
    x.fillStyle = bg; x.beginPath(); x.roundRect ? x.roundRect(4, 4, 248, 88, 30) : x.rect(4, 4, 248, 88); x.fill(); x.fillStyle = '#fff'; x.font = '800 62px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 52);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sp3 = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); sp3.scale.set(1.3, 0.49, 1); return sp3;
  }
  function landScope() {        // 1-3 巨型複式顯微鏡：旋轉盤會換物鏡，光從下面照上來
    const q = grp(0, 0, 0), wh = M('#f3f1ea', { roughness: 0.45 }), dk = M('#3a4048', { roughness: 0.4 }), met = M('#c7ccd2', { metalness: 0.6, roughness: 0.3 });
    q.add(cyl(2.4, 2.6, 0.3, 12, M('#8b7558'), 0, 0.15, 0));
    q.add(box(2.5, 0.55, 3.3, dk, 0, 0.57, 0)); q.add(box(0.75, 4.4, 0.7, wh, 0, 2.9, -1.25)); q.add(box(0.75, 0.75, 1.7, wh, 0, 4.85, -0.55));
    [-1, 1].forEach(sg => { const k1 = cyl(0.44, 0.44, 0.24, 16, dk, sg * 0.5, 1.9, -1.25), k2 = cyl(0.26, 0.26, 0.2, 14, met, sg * 0.72, 1.9, -1.25); k1.rotation.z = k2.rotation.z = Math.PI / 2; q.add(k1, k2); });
    // 載物臺、玻片、光源
    q.add(box(2.1, 0.16, 1.9, dk, 0, 2.55, 0.25)); q.add(box(1.5, 0.05, 0.55, M('#cdeef8', { transparent: true, opacity: 0.8, roughness: 0.1 }), 0, 2.67, 0.35)); q.add(cyl(0.17, 0.17, 0.05, 12, glowMat('#7fe07a', 1.6, 0.6), 0, 2.71, 0.35));
    [-0.55, 0.55].forEach(px => q.add(box(0.08, 0.05, 0.9, met, px, 2.72, 0.05))); q.add(cyl(0.45, 0.45, 0.16, 16, met, 0, 2.38, 0.35)); q.add(cyl(0.38, 0.48, 0.3, 16, glowMat('#fff2b0', 2.6, 1.1), 0, 1.0, 0.35));
    const ray2 = cyl(0.13, 0.4, 1.25, 16, new THREE.MeshBasicMaterial({ color: '#fff6b8', transparent: true, opacity: 0.35, depthWrite: false }), 0, 1.75, 0.35); ray2.castShadow = false; q.add(ray2);
    // 旋轉盤與長短不同的物鏡
    q.add(cyl(0.62, 0.62, 0.3, 16, met, 0, 4.42, 0.12)); const nose = new THREE.Group(); nose.position.set(0, 4.25, 0.12); nose.rotation.x = -0.35; q.add(nose); const spin = new THREE.Group(); nose.add(spin); spin.add(cyl(0.5, 0.42, 0.22, 16, dk, 0, 0, 0));
    [[0.5, '#d6402f'], [0.72, '#f2c13c'], [1.0, '#2f7fd0']].forEach(([L, c], k) => { const p = new THREE.Group(); p.rotation.y = k * TAU / 3; const o = new THREE.Group(); o.position.z = 0.26; o.rotation.x = -0.35; p.add(o); o.add(cyl(0.17, 0.17, L, 12, met, 0, -L / 2, 0)); o.add(cyl(0.18, 0.18, 0.09, 12, M(c), 0, -L * 0.55, 0)); o.add(cyl(0.16, 0.09, 0.14, 12, dk, 0, -L - 0.05, 0)); spin.add(p); });
    // 鏡筒與目鏡（往前斜）
    const tb = new THREE.Group(); tb.position.set(0, 5.1, 0.0); tb.rotation.x = 0.5; q.add(tb); tb.add(cyl(0.42, 0.5, 1.5, 16, wh, 0, 0.75, 0)); tb.add(cyl(0.33, 0.33, 0.8, 16, dk, 0, 1.8, 0)); tb.add(cyl(0.42, 0.36, 0.22, 16, dk, 0, 2.25, 0)); const ey = cyl(0.28, 0.28, 0.04, 16, glowMat('#aef0ff', 2, 0.6), 0, 2.38, 0); tb.add(ey);
    anims.push(t => { const c = t / 4, k = Math.floor(c), u = ease(clamp((c - k - 0.75) * 4, 0, 1)); spin.rotation.y = motion ? (k + u) * TAU / 3 : 0; });
    return q;
  }
  /* ---------- 擺放 ---------- */
  const PLACE = [
    { id: 'center', R: 8.6, pos: [0, 0, 0], seed: 11 },
    { id: 'island-01', R: 6.4, pos: [-21, 0, -9], seed: 21 },
    { id: 'island-02', R: 6.4, pos: [21, 0, -9], seed: 22 },
    { id: 'island-03', R: 6.4, pos: [-16, 0, 17], seed: 23 },
    { id: 'island-04', R: 6.4, pos: [16, 0, 17], seed: 24 }
  ];
  const LAND = { center: landTower, 'island-01': landBean, 'island-02': landGlobe, 'island-03': landLab, 'island-04': landScope };
  const LAND_ROT = { 'island-01': -0.95, 'island-02': 0.95, 'island-03': -0.6, 'island-04': 0.6 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 2.9, 'island-01': 2.2, 'island-02': 2.2, 'island-03': 2.9, 'island-04': 2.5 };
  const PICKS = { center: ['leaf'], 'island-01': ['leaf', 'seed'], 'island-02': ['leaf'], 'island-03': ['leaf', 'thermo'], 'island-04': ['leaf'] };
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
    const { g, r } = buildIsland(P.R, P.seed, lush);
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
      tree(g, ...polar(back + 0.65, P.R * 0.76), 1.0); ob(back + 0.65, P.R * 0.76, 0.5);
      tree(g, ...polar(back - 0.6, P.R * 0.78), 0.8);
      cottage(g, ...polar(back - 1.35, P.R * 0.72), faceOut(back - 1.35) + Math.PI, '#f1e2c8', isl.color); ob(back - 1.35, P.R * 0.72, 1.0);
    }
    if (isC) {
      [[1.25, 6.5], [1.9, 6.5]].forEach(([a, d], k) => { stall(g, ...polar(a, d), faceOut(a) + Math.PI, k); ob(a, d, 0.8); });
      { const [fx, fz] = polar(-2.15, 5.4); onsen(g, fx, fz, 0, r); obstacles.push({ x: fx, z: fz, r: 2.2 }, { x: fx, z: fz - 2, r: 1.7 }); }
      bunting(g, ...polar(1.05, 7.6), ...polar(2.1, 7.6));
      flowerBed(g, ...polar(3.0, 6.3), r, 1.0); ob(3.0, 6.3, 0.6);
      lanternRow(g, ...polar(0.3, 6.6), faceOut(0.3) + Math.PI);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.7, 4.4), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.6, 7.0), false);
      plum(g, ...polar(2.35, 7.3), 1.0); ob(2.35, 7.3, 0.5); tree(g, ...polar(5.8, 7.0), 0.9); tree(g, ...polar(0.45, 7.6), 0.75);
      bench(g, ...polar(5.2, 6.4), faceOut(5.2) + Math.PI); 
      crates(g, ...polar(2.15, 7.2));
    }
    if (P.id === 'island-01') { plum(g, ...polar(facing + 1.1, P.R * 0.74), 1.0); ob(facing + 1.1, P.R * 0.74, 0.5); flowerBed(g, ...polar(facing - 2.0, P.R * 0.66), r, 0.9); ob(facing - 2.0, P.R * 0.66, 0.6); }
    if (P.id === 'island-02') { shrooms(g, ...polar(facing + 1.15, P.R * 0.74), faceOut(facing + 1.15)); ob(facing + 1.15, P.R * 0.74, 0.8); lanternRow(g, ...polar(facing - 2.0, P.R * 0.74), faceOut(facing - 2) + Math.PI);
      const [hx, hz] = polar(back + 1.05, P.R * 0.7); hotPool(g, hx, SURF, hz, 0.85, r, 3); ob(back + 1.05, P.R * 0.7, 1.0); }
    if (P.id === 'island-03') { tent(g, ...polar(facing + 1.2, P.R * 0.72), faceOut(facing + 1.2) + Math.PI); ob(facing + 1.2, P.R * 0.72, 1.3);
      const [hx, hz] = polar(facing - 1.95, P.R * 0.66); hotPool(g, hx, SURF, hz, 1.15, r, 5); ob(facing - 1.95, P.R * 0.66, 1.3);
      const rk = ico(0.55, M('#8c8474'), hx + 1.45, SURF + 0.12, hz + 0.5); rk.scale.y = 0.6; g.add(rk); }
    if (P.id === 'island-04') { bamboo(g, ...polar(facing + 1.2, P.R * 0.78), 8, r); bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); plum(g, ...polar(back + 1.2, P.R * 0.74), 0.85); ob(back + 1.2, P.R * 0.74, 0.5); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#1f7f9c', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#c2452d') : role === 'merchant' ? '#ff6f91' : col[1], role);
      Object.assign(p.userData, { resId: res.id, islandId: P.id });
      if (role === 'merchant') { const [x, z] = polar(1.57, 5.6); p.position.set(x, SURF, z); p.rotation.y = faceOut(1.57); walkers.push({ p, still: true, talk: 0, wave: 0 }); }
      else if (role === 'mentor' || role === 'keeper') {
        const a = isC ? Math.PI / 2 : facing, d = isC ? 3.6 : Math.max(LAND_R[P.id], 2.2) + 0.9;
        const [x, z] = polar(a + (isC ? 0 : 0.35), d); p.position.set(x, SURF, z); p.rotation.y = faceOut(a); p.scale.setScalar(1.12);
        const badge = emojiSprite(isC ? '🏛️' : '🎓', 0.5); badge.position.set(0, 2.05, 0); p.add(badge);
        walkers.push({ p, still: true, talk: 0, wave: 0, mentor: true });
      } else {
        walkers.push({ p, rad: P.R * (isC ? 0.58 : 0.58), dirn: walkerK % 2 ? -1 : 1, ph: r() * 6.28, spd: 0.14 + r() * 0.06, talk: 0, wave: 0, rest: walkerK % 2 === 1 });
        walkerK++;
      }
      g.add(p); peopleGroups.push(p);
    });
    // 撿得到的東西（葉子在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.5) + k * 2.2, d = it === 'leaf' ? P.R * 0.86 : P.R * 0.45;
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
    else { g.add(cyl(0.4, 0.42, 0.04, 14, M('#d9b96e'), 0, 1.25, 0)); const c = sph(0.26, M('#d9b96e'), 0, 1.26, 0, 12, 8); c.scale.y = 0.85; g.add(c); g.add(cyl(0.265, 0.265, 0.07, 12, M(hatCol), 0, 1.3, 0)); }      // 探險帽
    // 領巾
    if (role !== 'merchant') { const sc2 = M(acc === 'scarf' ? '#ffd45e' : hatCol); g.add(cyl(0.27, 0.29, 0.09, 10, sc2, 0, 0.87, 0)); const tri = cone(0.13, 0.2, 3, sc2, 0, 0.74, 0.26); tri.rotation.x = Math.PI; g.add(tri); }
    if (acc === 'lamp') { g.add(sph(0.12, glowMat('#7fffd8', 2.4, 1.0), 0, 1.75, 0, 8, 6)); }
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

  /* ---------- 橋（拱形木橋，可以走） ---------- */
  const bridges = [];
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const w1 = M('#a8774a'), w2 = M('#8a6440'), slats = Math.floor(len / 0.5);
    const archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1;
    for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats); q.add(box(1.7, 0.12, 0.44, k % 2 ? w1 : w2, 0, archY(z), z)); }
    [-0.85, 0.85].forEach(x => {
      for (let k = 0; k <= 8; k++) { const z = -len / 2 + k * len / 8; q.add(box(0.08, 0.6, 0.08, M('#6b4a2f'), x, archY(z) + 0.3, z)); if (k < 8) { const z2 = z + len / 16; const rl = box(0.06, 0.06, len / 8 + 0.05, M('#6b4a2f'), x, archY(z2) + 0.6, z2); rl.rotation.x = -Math.atan2(archY(z + len / 8) - archY(z), len / 8); q.add(rl); } }
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(-len / 2) + 0.75, -len / 2, 8, 6));
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(len / 2) + 0.75, len / 2, 8, 6));
    });
    q.add(cyl(0.18, 0.25, 2.2, 6, M('#5a5054'), 0, -0.5, 0));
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
  function frog() {
    const g = new THREE.Group(), c = M('#4fae3f'), l = M('#e6f2b0');
    const b = sph(0.24, c, 0, 0.18, 0, 10, 8); b.scale.set(1.05, 0.75, 1.2); g.add(b); const w = sph(0.2, l, 0, 0.14, 0.08, 8, 6); w.scale.set(1, 0.65, 1.15); g.add(w);
    [-0.12, 0.12].forEach(x => { g.add(sph(0.085, c, x, 0.36, 0.13, 8, 6)); g.add(sph(0.055, M('#ffd84a'), x, 0.38, 0.19, 7, 5)); g.add(sph(0.03, M('#111'), x, 0.385, 0.235, 5, 4)); });
    [-1, 1].forEach(sg => { const t = sph(0.13, c, sg * 0.24, 0.13, -0.12, 7, 5); t.scale.set(0.8, 0.8, 1.5); g.add(t); g.add(box(0.12, 0.03, 0.2, M('#3f9535'), sg * 0.28, 0.02, 0.06)); g.add(cyl(0.035, 0.04, 0.18, 5, c, sg * 0.17, 0.09, 0.2)); });
    g.add(sph(0.45, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.2, 0, 6, 4)); return g;
  }
  function pangolin() {            // 穿山甲：背上一排排鱗片
    const g = new THREE.Group(), c = M('#8a6a48'), d = M('#6f5238'), f = M('#d9b795');
    const b = sph(0.24, c, 0, 0.26, 0, 10, 8); b.scale.set(0.9, 0.9, 1.6); g.add(b);
    for (let j = 0; j < 5; j++) for (let k = -2; k <= 2; k++) { const a = k * 0.5, z = 0.24 - j * 0.13, rr = 0.225 * Math.sqrt(Math.max(0.2, 1 - (z / 0.42) ** 2)); const s1 = cone(0.075, 0.15, 4, (j + k) & 1 ? c : d, Math.sin(a) * rr, 0.26 + Math.cos(a) * rr, z); s1.rotation.x = -1.9; g.add(s1); }
    const h = cone(0.13, 0.4, 8, f, 0, 0.24, 0.52); h.rotation.x = Math.PI / 2 + 0.15; g.add(h); [-0.07, 0.07].forEach(x => g.add(sph(0.022, M('#111'), x, 0.3, 0.52, 4, 3)));
    [[-0.13, 0.2], [0.13, 0.2], [-0.13, -0.2], [0.13, -0.2]].forEach(([x, z]) => g.add(cyl(0.05, 0.045, 0.18, 6, f, x, 0.08, z)));
    const tail = new THREE.Group(); tail.position.set(0, 0.24, -0.34); const t = cone(0.17, 0.75, 7, c, 0, -0.04, -0.32); t.rotation.x = -Math.PI / 2 - 0.12; tail.add(t); g.add(tail); g.userData.tail = tail;
    g.add(sph(0.5, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.25, 0, 6, 4)); return g;
  }
  function leopardCat() {          // 石虎：耳後白斑、額頭白線、身上斑點
    const g = new THREE.Group(), o = M('#c9a063'), w = M('#fff8ea'), k = M('#4a3524');
    const b = sph(0.2, o, 0, 0.32, 0, 10, 8); b.scale.set(0.85, 0.9, 1.6); g.add(b);
    for (let j = 0; j < 12; j++) { const a = (j % 3 - 1) * 0.85, z = -0.22 + Math.floor(j / 3) * 0.15; g.add(sph(0.035, k, Math.sin(a) * 0.17, 0.32 + Math.cos(a) * 0.172, z, 5, 4)); }
    const h = new THREE.Group(); h.position.set(0, 0.5, 0.36); g.add(h); h.add(sph(0.16, o, 0, 0, 0, 10, 8)); h.add(sph(0.07, w, 0, -0.05, 0.12, 7, 5)); h.add(sph(0.022, M('#c0605a'), 0, -0.02, 0.185, 4, 3));
    [-0.035, 0.035].forEach(x => { const l = box(0.018, 0.11, 0.02, w, x, 0.1, 0.13); l.rotation.x = -0.5; h.add(l); });
    [-0.09, 0.09].forEach(x => { h.add(sph(0.06, o, x, 0.14, -0.01, 6, 5)); h.add(sph(0.032, w, x, 0.15, -0.055, 5, 4)); h.add(sph(0.026, M('#1d1a14'), x * 0.75, 0.02, 0.145, 5, 4)); });
    [[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.2], [0.09, -0.2]].forEach(([x, z]) => g.add(cyl(0.04, 0.036, 0.24, 6, o, x, 0.12, z)));
    const tail = new THREE.Group(); tail.position.set(0, 0.36, -0.3); for (let j = 0; j < 5; j++) tail.add(sph(0.06, j % 2 ? k : o, 0, j * 0.035, -0.07 - j * 0.08, 6, 5)); g.add(tail); g.userData.tail = tail;
    g.add(sph(0.5, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.3, 0, 6, 4)); return g;
  }
  function antLine() {           // 五隻螞蟻排隊搬食物
    const g = new THREE.Group(), kids = [];
    for (let k = 0; k < 5; k++) {
      const c = new THREE.Group(), d = M('#5a2f1c');
      [[0, 0.13, 0.17, 0.085], [0, 0.13, 0, 0.065], [0, 0.15, -0.2, 0.12]].forEach(([x, y, z, r]) => c.add(sph(r, d, x, y, z, 8, 6)));
      [-1, 1].forEach(sg => { [-0.08, 0.02, 0.12].forEach((z, j) => { const l = cyl(0.012, 0.012, 0.24, 4, d, sg * 0.12, 0.07, z + (j - 1) * 0.05); l.rotation.z = sg * 1.0; c.add(l); }); c.add(beam(new THREE.Vector3(sg * 0.03, 0.2, 0.23), new THREE.Vector3(sg * 0.09, 0.3, 0.33), 0.01, d)); });
      const fd = ico(0.13, M(['#f2d98a', '#ff9a6a', '#8fcf5a', '#ffd84a', '#f0a0c0'][k]), 0, 0.36, 0.08); c.add(fd); c.scale.setScalar(1.35); g.add(c); kids.push(c);
    }
    g.add(sph(1.15, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.1, 0, 8, 5)).children.at(-1).scale.y = 0.35;
    g.userData.kids = kids; return g;
  }
  function monkey() {                // 坐在水池大石頭上的台灣獼猴
    const g = new THREE.Group(), f = M('#a08a72'), r = M('#e2806e');
    const b = sph(0.32, f, 0, 0.12, 0, 10, 8); b.scale.set(1.05, 1, 0.9); g.add(b);
    const head = new THREE.Group(); head.position.set(0, 0.56, 0.03); g.add(head); head.add(sph(0.25, f, 0, 0, 0, 12, 10)); const fc = sph(0.18, r, 0, -0.02, 0.12, 10, 8); fc.scale.set(1, 0.95, 0.7); head.add(fc);
    [-0.07, 0.07].forEach(x => head.add(sph(0.022, M('#222222'), x, 0.03, 0.245, 4, 3))); [-0.25, 0.25].forEach(x => head.add(sph(0.06, r, x, 0, 0, 6, 5)));
    const bn = mesh(new THREE.TorusGeometry(0.13, 0.04, 6, 10, 2.4), M('#ffd84a'), 0.24, 0.24, 0.24); g.add(bn); g.userData.head = head; return g;
  }
  function bear() {                  // 台灣黑熊：胸前的 V 字白斑
    const g = new THREE.Group(), w = M('#2b2a2c'), t = M('#a5825c'), k = M('#0c0c0c'), v = M('#f7efd2');
    const b = sph(0.44, w, 0, 0.42, 0, 12, 10); b.scale.set(1, 1.1, 0.95); g.add(b);
    const head = new THREE.Group(); head.position.set(0, 1.0, 0.08); g.add(head); head.add(sph(0.29, w, 0, 0, 0, 12, 10)); head.add(sph(0.14, t, 0, -0.07, 0.24, 8, 6)); head.add(sph(0.05, k, 0, -0.03, 0.37, 6, 5));
    [-0.2, 0.2].forEach(x => { head.add(sph(0.1, w, x, 0.23, -0.02, 7, 5)); head.add(sph(0.045, M('#ffffff'), x * 0.52, 0.06, 0.245, 6, 4)); head.add(sph(0.026, k, x * 0.52, 0.06, 0.282, 4, 3)); });
    [-1, 1].forEach(sg => { const l = box(0.08, 0.3, 0.05, v, sg * 0.1, 0.62, 0.385); l.rotation.set(-0.35, 0, sg * -0.6); g.add(l); });
    [-0.36, 0.36].forEach(x => { const a = sph(0.14, w, x, 0.56, 0.16, 7, 6); a.scale.y = 1.4; g.add(a); }); [-0.22, 0.22].forEach(x => { g.add(sph(0.16, w, x, 0.13, 0.3, 7, 6)); g.add(sph(0.07, t, x, 0.12, 0.43, 5, 4)); });
    g.userData.head = head; return g;
  }
  function otter() {
    const g = new THREE.Group(), c = M('#7a5638');
    const b = sph(0.3, c, 0, 0.2, 0, 10, 8); b.scale.set(0.9, 0.75, 1.8); g.add(b); g.add(sph(0.21, c, 0, 0.44, 0.44, 10, 8)); g.add(sph(0.11, M('#e9d8bd'), 0, 0.39, 0.6, 8, 6)); g.add(sph(0.035, M('#222222'), 0, 0.43, 0.7, 5, 4));
    [-0.08, 0.08].forEach(x => g.add(sph(0.028, M('#111111'), x, 0.51, 0.6, 5, 4))); [-1, 1].forEach(sg => { const f = sph(0.14, c, sg * 0.3, 0.1, 0.18, 6, 5); f.scale.set(1.3, 0.3, 0.7); g.add(f); const t = sph(0.13, c, sg * 0.1, 0.16, -0.58, 6, 5); t.scale.set(0.8, 0.3, 1.4); t.rotation.y = sg * -0.4; g.add(t); });
    g.add(sph(0.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.2, 0, 6, 4)); return g;
  }
  function lizard() {                // 趴在石頭上的攀木蜥蜴，身體兩側有黃色縱帶
    const g = new THREE.Group(), c = M('#8a7a4e');
    [-1, 1].forEach(sg => g.add(box(0.03, 0.05, 0.46, M('#f0e04a'), sg * 0.118, 0.15, 0)));
    const b = sph(0.14, c, 0, 0.12, 0, 8, 6); b.scale.set(0.9, 0.6, 2.0); g.add(b); const h = sph(0.12, c, 0, 0.17, 0.34, 8, 6); h.scale.z = 1.3; g.add(h); [-0.07, 0.07].forEach(x => g.add(sph(0.03, M('#ffd45e'), x, 0.24, 0.38, 5, 4)));
    const t = cone(0.08, 0.6, 6, c, 0, 0.1, -0.52); t.rotation.x = -Math.PI / 2; g.add(t);
    [[-1, 0.18], [1, 0.18], [-1, -0.18], [1, -0.18]].forEach(([sg, z]) => { const l = cyl(0.03, 0.03, 0.22, 5, c, sg * 0.17, 0.07, z); l.rotation.z = sg * 1.1; g.add(l); });
    g.add(sph(0.5, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.15, 0, 6, 4)); g.scale.setScalar(1.35); return g;
  }
  function turtle() {
    const g = new THREE.Group(), c = M('#8aa860');
    const sh = mesh(new THREE.SphereGeometry(0.32, 10, 6, 0, TAU, 0, Math.PI / 2), M('#4f7a4a'), 0, 0.12, 0); sh.scale.set(1, 0.8, 1.2); g.add(sh); g.add(cyl(0.33, 0.33, 0.06, 10, M('#c9b878'), 0, 0.11, 0)); g.add(sph(0.11, c, 0, 0.2, 0.44, 8, 6)); [-0.05, 0.05].forEach(x => g.add(sph(0.018, M('#111111'), x, 0.24, 0.53, 4, 3)));
    [[-0.27, 0.22], [0.27, 0.22], [-0.27, -0.22], [0.27, -0.22]].forEach(([x, z]) => g.add(sph(0.09, c, x, 0.07, z, 6, 5))); return g;
  }
  const wingShape = new THREE.Shape(); wingShape.moveTo(0, -0.05); wingShape.bezierCurveTo(0.15, 0.4, 0.62, 0.42, 0.6, 0.12); wingShape.bezierCurveTo(0.58, -0.02, 0.4, -0.06, 0.36, -0.08); wingShape.bezierCurveTo(0.5, -0.3, 0.2, -0.46, 0, -0.05);
  const wingGeo = new THREE.ShapeGeometry(wingShape, 5); wingGeo.rotateX(-Math.PI / 2);
  function gull() {                  // 紫斑蝶
    const g = new THREE.Group(), w = glowMat('#5a3fd0', 0.9, 0.25); w.side = THREE.DoubleSide;
    const b = sph(0.05, M('#241a30'), 0, 0, 0, 6, 5); b.scale.set(1, 1, 4.5); g.add(b);
    const pl = new THREE.Group(), pr = new THREE.Group(); const a = new THREE.Mesh(wingGeo, w), c = new THREE.Mesh(wingGeo, w); a.scale.x = -1; pl.add(a); pr.add(c);
    [[0.42, -0.22], [0.5, -0.12], [0.28, 0.2]].forEach(([x, z]) => { pr.add(sph(0.03, M('#e6ecff'), x, 0.01, z, 5, 3)); pl.add(sph(0.03, M('#e6ecff'), -x, 0.01, z, 5, 3)); });
    g.add(pl, pr); g.userData.wing = { pl, pr }; g.scale.setScalar(1.5); return g;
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
    ['frog', 'island-01', -2.75, 0.62], ['frog', 'center', 3.45 - CF, 0.76],
    ['cat', 'island-02', -2.1, 0.55], ['cat', 'center', 0.35 - CF, 0.6],
    ['pangolin', 'island-03', Math.PI + 0.35, 0.62], ['pangolin', 'island-01', Math.PI + 0.65, 0.55],
    ['ant', 'center', 1.57 - CF + 0.55, 0.46], ['ant', 'island-04', Math.PI + 0.3, 0.6],
    ['monkey', 'center', -2.15 - CF, 5.4 / 8.6], ['monkey', 'island-03', -1.95, 0.66],
    ['bear', 'island-04', 1.2, 0.6],
    ['otter', 'island-01', Math.PI - 0.6, 1.36], ['otter', 'island-04', Math.PI + 0.7, 1.36], ['otter', 'center', 1.75 - CF, 1.34],
    ['lizard', 'island-03', -1.95, 0.66],
    ['turtle', 'island-02', Math.PI + 0.35, 0.62]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    if (kind === 'frog') m = frog();
    else if (kind === 'cat') m = leopardCat();
    else if (kind === 'pangolin') m = pangolin();
    else if (kind === 'ant') m = antLine();
    else if (kind === 'monkey') { m = monkey(); spec.zy = 1.2; }
    else if (kind === 'bear') { m = bear(); spec.zy = 1.6; }
    else if (kind === 'otter') { m = otter(); spec.rr = Math.hypot(cx, cz); spec.ang0 = Math.atan2(cz, cx); }
    else if (kind === 'lizard') { m = lizard(); spec.cx = cx + 1.45; spec.cz = cz + 0.5; }
    else if (kind === 'turtle') m = turtle();
    m.position.set(cx, SURF, cz);
    addAnimal(kind, m, host, spec);
  });
  // 紫斑蝶：成群飛過島嶼（夜晚隱藏）＋一隻停在碼頭邊
  const flocks = MOBILE ? 2 : 3;
  for (let f = 0; f < flocks; f++) {
    const g = new THREE.Group(), birds = [];
    for (let k = 0; k < 5; k++) { const b = gull(); const row = Math.ceil(k / 2), side = k === 0 ? 0 : (k % 2 ? -1 : 1); b.position.set(side * row * 1.0, Math.sin(k * 2.4) * 0.6, -row * 0.9); g.add(b); birds.push(b); }
    g.add(sph(1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, -0.8, 6, 4));
    addAnimal('butterfly', g, 'sky', { flock: true, birds, rad: 11 + f * 8, y: 8.5 + f * 1.6, spd: 0.09 + f * 0.015, dir: f % 2 ? 1 : -1, night: 'hide', ph: f * 2.1 });
  }
  {
    const n = worldNodes['island-02'], a = n.facing + Math.PI, [x, z] = polar(a, n.R * 0.92);
    const g = gull(); g.position.set(x + Math.cos(a) * 2.6 + Math.cos(a + Math.PI / 2) * 0.55, SURF + 0.45, z + Math.sin(a) * 2.6 + Math.sin(a + Math.PI / 2) * 0.55);
    g.userData.wing.pl.rotation.z = -0.9; g.userData.wing.pr.rotation.z = 0.9; g.rotation.y = -a;
    g.add(sph(0.4, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, 0, 6, 4));
    addAnimal('butterfly', g, 'island-02', { perch: true, zy: 0.5 });
  }

  /* ---------- 天空：雲、彩虹、落葉、帆船、螢火蟲 ---------- */
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#dfe9f2', flatShading: true, roughness: 1, transparent: true, opacity: 0.9, depthWrite: false });
  const cloudMat2 = new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 1, transparent: true, opacity: 0.88, depthWrite: false });
  const clouds = [], cr = rng(7);
  function cloud(x, y, z, s, mat) {
    const g = new THREE.Group(), n = 6 + Math.floor(cr() * 3);
    for (let j = 0; j < n; j++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry((2.2 + cr() * 1.6) * s, 1), j % 3 ? cloudMat2 : cloudMat); c.position.set((j * 1.9 - n) * s, (j % 3 ? 0.6 : -0.3) * s + cr() * 0.6 * s, (cr() - 0.5) * 2.6 * s); c.scale.y = 0.5; g.add(c); }
    g.position.set(x, y, z); scene.add(g); return g;
  }
  for (let k = 0; k < (MOBILE ? 8 : 11); k++) { const a = (k / 11) * TAU + cr() * 0.4, d = 75 + cr() * 50; clouds.push({ g: cloud(Math.cos(a) * d, 30 + cr() * 10, Math.sin(a) * d, 1.0 + cr() * 0.7), a, d, v: 0.004 + cr() * 0.005 }); }
  const cineClouds = [];
  for (let k = 0; k < 12; k++) { const a = -Math.PI + (k / 12) * 1.4 - 0.2, d = 120 + cr() * 60; cineClouds.push(cloud(Math.sin(a) * d, 58 + cr() * 22, Math.cos(a) * d, 3.0)); }
  // 彩虹：白天出現在瀑布高山前面
  const rainbowU = { o: { value: 0 } };
  { const m = new THREE.Mesh(new THREE.RingGeometry(82, 100, 72, 1, 0, Math.PI), new THREE.ShaderMaterial({ uniforms: rainbowU, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float o; varying vec3 vP; vec3 hsv(float h){ return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); } void main(){ float u = (length(vP.xy) - 82.0) / 18.0; float a = smoothstep(0.0, 0.18, u) * smoothstep(1.0, 0.82, u) * smoothstep(0.0, 26.0, vP.y); gl_FragColor = vec4(mix(vec3(1.0), hsv((1.0 - u) * 0.76), 0.75), a * o); }' }));
    m.position.set(26, SEA, -150); m.renderOrder = -5; m.raycast = () => {}; scene.add(m); }
  // 飄落的葉子與花瓣
  const RN = MOBILE ? 150 : 320, leafColF = new Float32Array(RN * 3), leafCols = ['#8fd05a', '#f2c13c', '#ff8a5a', '#5fb850', '#ffb0cc'].map(c => new THREE.Color(c)), leafGeoF = new THREE.BufferGeometry(), leafArrF = new Float32Array(RN * 3), leafVF = [];
  for (let k = 0; k < RN; k++) { leafArrF.set([(Math.random() - 0.5) * 90, Math.random() * 34, (Math.random() - 0.5) * 90], k * 3); leafVF.push(0.5 + Math.random() * 0.8); const c = leafCols[k % 5]; leafColF.set([c.r, c.g, c.b], k * 3); }
  leafGeoF.setAttribute('position', new THREE.BufferAttribute(leafArrF, 3)); leafGeoF.setAttribute('color', new THREE.BufferAttribute(leafColF, 3));
  const petal = document.createElement('canvas'); petal.width = petal.height = 32; { const c = petal.getContext('2d'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(4, 28); c.quadraticCurveTo(2, 6, 28, 4); c.quadraticCurveTo(26, 28, 4, 28); c.fill(); }
  const leafMatF = new THREE.PointsMaterial({ vertexColors: true, map: new THREE.CanvasTexture(petal), size: 0.36, transparent: true, opacity: 0.95, alphaTest: 0.3, depthWrite: false });
  const leafFall = new THREE.Points(leafGeoF, leafMatF); leafFall.frustumCulled = false; scene.add(leafFall);
  // 帆船
  const boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group();
    g.add(box(2.6, 0.5, 1.0, M('#8a5a33'), 0, 0.1, 0)); g.add(box(2.2, 0.08, 0.8, M('#c99a5b'), 0, 0.38, 0)); g.add(box(0.1, 2.6, 0.1, M('#5a3a22'), 0, 1.5, 0));
    const sail = cone(1.0, 2.3, 3, M(k === 1 ? '#f2b134' : '#ffffff', { side: THREE.DoubleSide }), 0.1, 1.6, 0); sail.scale.z = 0.12; g.add(sail);
    g.add(box(0.2, 0.2, 0.2, glowMat('#ffd98a', 2.4, 0.1), -1.1, 0.55, 0));
    scene.add(g); boats.push({ g, rad: 40 + k * 10, ph: k * 2.1, spd: 0.035 - k * 0.006 });
  }
  const FF = 90, ffGeo = new THREE.BufferGeometry(), ffPos = new Float32Array(FF * 3), ffSeed = [];
  const ffHosts = ['island-01', 'center', 'island-02', 'island-03', 'island-04'];
  for (let k = 0; k < FF; k++) {
    const n = worldNodes[ffHosts[k % 5]], a = Math.random() * 6.28, d = Math.random() * n.R * 0.85;
    ffSeed.push({ x: n.pos.x + Math.cos(a) * d, y: 1 + Math.random() * 2.4, z: n.pos.z + Math.sin(a) * d, ph: Math.random() * 6.28 });
  }
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({ color: '#d8ff7a', size: 0.24, transparent: true, opacity: 0, depthWrite: false });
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
    const w = container.clientWidth, h = container.clientHeight, items = [];
    PLACE.forEach(P => {
      const n = worldNodes[P.id], L = labels[P.id];
      tv.set(n.pos.x, (P.id === 'center' ? 14.6 : 8.4), n.pos.z).project(camera);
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
  let bgHex = '#dff1e6';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 0.95, n);
    hemi.color.set('#f2fbe8').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#8e98d8'), n);
    hemi.groundColor.set('#7d9a68').lerp(new THREE.Color('#2f4a58'), n);
    const ang = clamp((h - 6) / 12, 0, 1) * Math.PI;
    const spv = new THREE.Vector3(Math.cos(ang) * -50, Math.max(Math.sin(ang) * 42 + 8, 20), 26);
    const hn = h < 6 ? h + 24 : h, ang2 = clamp((hn - 18) / 12, 0, 1) * Math.PI;
    const mpv = new THREE.Vector3(Math.cos(ang2) * -50, Math.max(Math.sin(ang2) * 42 + 8, 20), 26);
    sun.position.copy(n > 0.5 ? mpv : spv);
    sunBall.position.copy(spv).multiplyScalar(6.5); moonBall.position.copy(mpv).multiplyScalar(6.5);
    sunHalo.position.copy(sunBall.position); moonHalo.position.copy(moonBall.position);
    sunBall.visible = sunHalo.visible = n < 0.8 && h >= 5.5 && h <= 19; moonBall.visible = moonHalo.visible = n > 0.3;
    starMat.opacity = clamp((n - 0.3) * 1.4, 0, 0.9);
    cloudMat.color.set('#e4f0ea').lerp(new THREE.Color('#f0b8a0'), w * 0.6).lerp(new THREE.Color('#33405e'), n);
    cloudMat2.color.set('#ffffff').lerp(new THREE.Color('#ffd9c0'), w * 0.6).lerp(new THREE.Color('#455374'), n);
    rainbowU.o.value = clamp(1 - n * 2, 0, 1) * (1 - w * 0.6) * 0.55; fallMat.color.set('#e6fbff').lerp(new THREE.Color('#5f8fb0'), n);
    sea.material.color.set('#2fa89f').lerp(new THREE.Color('#5f8fc0'), w * 0.6).lerp(new THREE.Color('#1c5668'), n * n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
    clockHands.forEach(c => { c.hp.rotation.z = -((h % 12) / 12) * TAU; c.mp.rotation.z = -((h % 1)) * TAU; });
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#081a20'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#6cc0dc').lerp(new THREE.Color('#d08a6a'), w * 0.7).lerp(new THREE.Color('#071824'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#4f8f6a'), 0.8).lerp(new THREE.Color('#0c2a2c'), curN * 0.6);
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
    return { pos: portrait ? new THREE.Vector3(0, D * 0.74, D * 0.67 + 3) : new THREE.Vector3(0, D * 0.5, D * 0.86 + 4), target: new THREE.Vector3(0, portrait ? -2 : -1, portrait ? 3 : 0) };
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
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過高山與雲海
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
    leafGeoF.setDrawRange(0, low ? Math.floor(RN / 3) : RN);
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

    // 動物（夜晚休息：停下來、冒 💤；飛行的蝴蝶躲起來）
    animals.forEach(a => {
      const m = a.m, sleep = night && !a.night;
      if (a.night === 'hide') { m.visible = !night; if (night) return; }
      a.zz.visible = sleep && !a.flock;
      const t = sleep ? 0 : tm * (a.spd || 0.5) + a.ph;
      if (sleep && a.slept) return;
      a.slept = sleep;
      switch (a.kind) {
        case 'frog': { const ang = t * 0.5 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 1.0, SURF + (sleep ? 0 : Math.max(0, Math.sin(t * 5)) * 0.4 * (motion ? 1 : 0)), a.cz + Math.sin(ang) * 1.0); m.rotation.y = -ang; break; }
        case 'pangolin': { const run = Math.sin(t * 0.7) > -0.2; const ang = (run ? t : Math.floor(t)) * 0.8 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 1.1, SURF + (run && !sleep ? Math.abs(Math.sin(t * 9)) * 0.08 : 0), a.cz + Math.sin(ang) * 1.1); m.rotation.y = -ang; m.userData.tail.rotation.x = Math.sin(t * 4) * 0.25; break; }
        case 'cat': { const run = Math.sin(t * 0.4 + 1) > -0.2; const ang = (run ? t : Math.floor(t)) * 0.8 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 1.1, SURF + (run && !sleep ? Math.abs(Math.sin(t * 9)) * 0.08 : 0), a.cz + Math.sin(ang) * 1.1); m.rotation.y = -ang; m.userData.tail.rotation.x = Math.sin(t * 4) * 0.25; break; }
        case 'ant': { const ang = t * 0.35 + a.ang0; m.position.set(a.cx, SURF, a.cz); m.userData.kids.forEach((c, k) => { const b = ang - k * 0.62; c.position.set(Math.cos(b) * 0.95, 0, Math.sin(b) * 0.95); c.rotation.set(0, -b, sleep ? 0 : Math.sin(t * 9 + k) * 0.06); }); break; }
        case 'monkey': { m.position.set(a.cx, SURF + 0.36, a.cz); m.rotation.y = Math.PI / 2 - CF + Math.sin(t * 0.3) * 0.5; m.userData.head.rotation.x = sleep ? 0.4 : Math.sin(t * 0.8) * 0.08; break; }
        case 'bear': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.25) * 0.6; m.userData.head.rotation.x = sleep ? 0.5 : Math.sin(t * 1.5) * 0.1; break; }
        case 'otter': { const ang = a.ang0 + Math.sin(t * 0.25) * 0.16; m.position.set(Math.cos(ang) * a.rr, SEA + 0.2 + Math.sin(t) * 0.06, Math.sin(ang) * a.rr); m.rotation.y = -ang + Math.PI / 2 + Math.sin(t * 0.5) * 0.3; break; }
        case 'lizard': { m.position.set(a.cx, SURF + 0.42, a.cz); m.rotation.y = 0.7 + (Math.sin(t * 0.2) > 0.6 ? 0.25 : 0); break; }
        case 'turtle': { const ang = t * 0.06 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 0.6, SURF, a.cz + Math.sin(ang) * 0.6); m.rotation.y = -ang; break; }
        case 'butterfly': {
          if (a.perch) { m.rotation.x = sleep ? 0.35 : 0; break; }
          const tt = tm * a.spd * a.dir + a.ph; m.position.set(Math.cos(tt) * a.rad, a.y + Math.sin(tt * 3) * 0.5, Math.sin(tt) * a.rad + 3);
          m.rotation.y = -tt + (a.dir > 0 ? Math.PI : 0);
          a.birds.forEach((b, k) => { const f = 0.25 + Math.sin(time * 9 * (motion ? 1 : 0) + k * 0.9) * 0.75; b.userData.wing.pl.rotation.z = -f; b.userData.wing.pr.rotation.z = f; });
          break;
        }
      }
    });

    // 撿得到的東西：上下浮動
    pickups.forEach(o => { if (o.s.visible) { o.s.position.y = o.base + Math.sin(tm * 2.4 + o.ph) * 0.12; o.ring.material.opacity = 0.5 + Math.sin(time * 3 + o.ph) * 0.3; } });
    if ((frames & 63) === 0) hooks.syncPickups && hooks.syncPickups();

    // 天空、落葉、水霧、海
    clouds.forEach(c => { c.a += c.v * dt * motion; c.g.position.x = Math.cos(c.a) * c.d; c.g.position.z = Math.sin(c.a) * c.d; c.g.rotation.y = -c.a; c.g.visible = cinema || camera.position.distanceTo(c.g.position) > 70; });
    boats.forEach(b => { const t = tm * b.spd + b.ph; b.g.position.set(Math.cos(t) * b.rad, SEA + 0.3 + Math.sin(tm * 1.5 + b.ph) * 0.15, Math.sin(t) * b.rad); b.g.rotation.y = -t; b.g.rotation.z = Math.sin(tm * 1.3 + b.ph) * 0.05; });
    foams.forEach(f => { const s = 1 + Math.sin(tm * 0.8 + f.ph) * 0.025; f.m.scale.set(s, s, 1); f.m.material.opacity = (0.28 + Math.sin(tm * 0.8 + f.ph) * 0.1) * (1 - curN * 0.6); });
    steams.forEach((o, k) => {
      o.t += dt * 0.16 * motion; if (o.t > 1) o.t -= 1;
      const u = o.t; o.sp.visible = !low || k % 2 === 0;
      o.sp.position.set(o.x + o.dx * 0.6 + u * o.size * 0.5, o.y + u * o.rise, o.z + o.dz * 0.6); o.sp.scale.setScalar(o.size * (0.6 + u * 1.3));
      o.m.opacity = Math.sin(Math.PI * Math.min(1, u * 1.15)) * lerp(0.6, 0.34, curN);
    });
    leafFall.visible = motion > 0;
    if (motion) {
      const a = leafGeoF.attributes.position.array, n = low ? Math.floor(RN / 3) : RN;
      for (let k = 0; k < n; k++) { const i = k * 3; a[i + 1] -= leafVF[k] * dt; a[i] += Math.sin(time * 1.1 + k) * dt * 1.3; a[i + 2] += Math.cos(time * 0.9 + k * 2) * dt * 0.8; if (a[i + 1] < SEA) a[i + 1] = 34; }
      leafGeoF.attributes.position.needsUpdate = true;
      leafFall.position.set(camera.position.x * 0.6, 0, camera.position.z * 0.6);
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
