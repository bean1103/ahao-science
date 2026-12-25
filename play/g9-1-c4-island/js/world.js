// 3D 雷雨火山群島（Three.js r160）：島、地標、橋、居民、動物、冒險者、天空與海、閃電與熔岩、日夜燈光、運鏡、地面漫遊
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
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#fbefe3');
  scene.fog = new THREE.Fog('#fbefe3', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#8fb0cf') }, hor: { value: new THREE.Color('#fbefe3') } };
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(460, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.6 + 0.04, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, pow(h, 0.75)), 1.0); }'
  }));
  skyDome.renderOrder = -10; scene.add(skyDome);

  const hemi = new THREE.HemisphereLight('#e6f0ff', '#7a6a5e', 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 1.35);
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

  /* ---------- 遠景：大火山（冒煙、熔岩發光）與山的剪影 ---------- */
  const lavaMats = [];
  const lavaMat = (base) => { const m = new THREE.MeshStandardMaterial({ color: '#ff6a1f', emissive: '#ff4a10', emissiveIntensity: base, flatShading: true, roughness: 0.6 }); lavaMats.push({ m, base }); return m; };
  const VOLC = new THREE.Vector3(-34, 0, -175);
  const volcanoTop = [];
  function volcano(x, z, R, H, seed, smoke) {
    const g = new THREE.Group(), r = rng(seed); g.position.set(x, SEA - 1, z);
    const body = cyl(R * 0.16, R, H, 14, M('#4a3c38'), 0, H / 2, 0); body.castShadow = false; g.add(body);
    const band = cyl(R * 0.5, R * 0.78, H * 0.3, 14, M('#5e4c44'), 0, H * 0.28, 0); band.castShadow = false; g.add(band);
    const rim = cyl(R * 0.19, R * 0.17, H * 0.06, 14, M('#3a2e2c'), 0, H + H * 0.02, 0); rim.castShadow = false; g.add(rim);
    const crater = cyl(R * 0.15, R * 0.15, 0.4, 14, lavaMat(1.6), 0, H + H * 0.045, 0); crater.castShadow = false; g.add(crater);
    // 熔岩流：沿山坡往下的發光長條
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + r() * 0.6 + 0.4;
      const top = new THREE.Vector3(Math.cos(a) * R * 0.17, H, Math.sin(a) * R * 0.17);
      const len = 0.35 + r() * 0.45;
      const bot = new THREE.Vector3(Math.cos(a + (r() - 0.5) * 0.3) * R * (0.17 + 0.83 * len), H * (1 - len), Math.sin(a + (r() - 0.5) * 0.3) * R * (0.17 + 0.83 * len));
      const st = beam(top, bot, R * 0.025 + r() * R * 0.015, lavaMat(1.3)); g.add(st);
    }
    scene.add(g);
    volcanoTop.push({ g, x, z, y: SEA - 1 + H + 1, R, smoke });
    return g;
  }
  volcano(VOLC.x, VOLC.z, 52, 38, 91, true);
  hiOnly.push(volcano(130, -140, 30, 22, 92, false));
  // 遠方山脈剪影
  const silMat = new THREE.MeshBasicMaterial({ color: '#8a8094', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes);
  { const r = rng(17); for (let k = 0; k < 22; k++) { const a = (k / 22) * TAU + r() * 0.2, d = 190 + r() * 40; if (Math.abs(a - 4.5) < 0.35) continue; const h = 14 + r() * 26; const m = cone(10 + r() * 18, h, 5, silMat, Math.cos(a) * d, SEA + h / 2 - 1, Math.sin(a) * d); m.castShadow = false; m.receiveShadow = false; silhouettes.add(m); } }
  hiOnly.push(silhouettes);
  // 火山煙
  const smokeMat = new THREE.MeshStandardMaterial({ color: '#8b8582', flatShading: true, roughness: 1, transparent: true, opacity: 0.75, depthWrite: false });
  const puffs = [];
  for (let k = 0; k < 16; k++) { const p = ico(1, smokeMat, 0, 0, 0, 1); p.castShadow = false; p.receiveShadow = false; scene.add(p); puffs.push({ p, t: k / 16, v: volcanoTop[0], sx: (Math.random() - 0.5), sz: (Math.random() - 0.5) }); }

  /* ---------- 海與浪花 ---------- */
  const seaGeo = new THREE.PlaneGeometry(560, 560, 64, 64);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#2f6f7e', flatShading: true, roughness: 0.35, metalness: 0.1 }));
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

  /* ---------- 島的底座：黑色玄武岩海岸、黑沙灘、綠色島頂（三層） ---------- */
  const TOP = ['#6aa84f', '#7fbf5e', '#93cf6e'];
  function buildIsland(R, seed, lushSide) {
    const g = new THREE.Group(), r = rng(seed);
    // 不規則的玄武岩崖：一圈大小不一的柱狀岩
    g.add(cyl(R * 1.0, R * 1.12, 3.4, 13, M('#3a3336'), 0, -1.55, 0));
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU + r() * 0.3, d = R * (1.0 + r() * 0.08), h = 0.8 + r() * 0.7;
      const [x, z] = polar(a, d); const col = cyl(0.4 + r() * 0.3, 0.5 + r() * 0.3, h, 6, M(k % 3 ? '#3f383b' : '#2e282b'), x, SEA + h / 2 - 0.2, z); col.rotation.y = r() * 3; g.add(col);
    }
    for (let k = 0; k < 9; k++) { const [x, z] = polar(r() * 6.28, R * (1.1 + r() * 0.12)); const s = ico(0.5 + r() * 0.6, M(k % 2 ? '#4a4245' : '#332d30'), x, SEA + 0.15, z); s.rotation.set(r(), r(), r()); g.add(s); }
    g.add(cyl(R * 1.22, R * 1.26, 0.2, 20, M('#463f40'), 0, SEA + 0.04, 0, false));                       // 黑沙灘
    g.add(cyl(R, R * 1.02, 0.42, 28, M(TOP[0]), 0, 0.14, 0));
    g.add(cyl(R * 0.95, R * 0.99, 0.16, 28, M(TOP[1]), 0, 0.43, 0));
    g.add(cyl(R * 0.72, R * 0.74, 0.04, 26, M(TOP[2]), 0, SURF - 0.01, 0, false));
    for (let k = 0; k < 5; k++) {
      const a = lushSide + (r() - 0.5) * 1.1, [x, z] = polar(a, R * (0.68 + r() * 0.18));
      const p = cyl(0.9 + r() * 0.8, 1 + r() * 0.8, 0.05, 9, M(k % 2 ? '#5d9a45' : '#a6d67a'), x, SURF + 0.005, z, false); p.rotation.y = r() * 3; g.add(p);
    }
    // 邊緣草叢、小石頭、灌木
    for (let k = 0; k < 12; k++) { const [x, z] = polar(r() * 6.28, R * (0.86 + r() * 0.1)); const s = ico(0.1 + r() * 0.16, M(r() > 0.5 ? '#5a5356' : '#3e383b'), x, SURF + 0.05, z); s.rotation.set(r(), r(), r()); g.add(s); }
    for (let k = 0; k < 28; k++) {
      const [x, z] = polar(r() * 6.28, R * (0.8 + r() * 0.16));
      const t = cone(0.06 + r() * 0.05, 0.28 + r() * 0.25, 4, M(r() > 0.4 ? '#3f8a3a' : '#69b24f'), x, SURF + 0.14, z); t.rotation.z = (r() - 0.5) * 0.4; g.add(t);
    }
    for (let k = 0; k < 4; k++) { const [x, z] = polar(r() * 6.28, R * (0.84 + r() * 0.08)); const b = sph(0.36 + r() * 0.15, M(k % 2 ? '#4f8f3c' : '#5f9f48'), x, SURF + 0.25, z, 8, 6); b.scale.y = 0.75; g.add(b); }
    // 岸邊發光的熔岩石
    for (let k = 0; k < 2; k++) {
      const [x, z] = polar(lushSide + Math.PI + (k - 0.5) * 1.2 + r() * 0.3, R * 1.08);
      const q = new THREE.Group(); q.position.set(x, SEA + 0.3, z);
      q.add(ico(0.55, M('#2a2426'), 0, 0, 0)); const c = ico(0.42, lavaMat(1.1), 0.18, 0.12, 0.1); c.scale.set(1.1, 0.45, 0.6); q.add(c);
      g.add(q);
    }
    // 浪花圈
    const foam = mesh(new THREE.RingGeometry(R * 1.26, R * 1.42, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }), 0, SEA + 0.12, 0, false);
    foam.rotation.x = -Math.PI / 2; g.add(foam); foams.push({ m: foam, ph: r() * 6 });
    return { g, r };
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#b3aaa0'), s2 = M('#958d85');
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
      g.add(sph(0.08, M('#ffffff'), x, SURF + 0.58, z, 6, 4));
      if (prev) {
        const dx = x - prev.x, dz = z - prev.z, len = Math.hypot(dx, dz);
        for (const hh of [0.2, 0.42]) { const rail = box(len, 0.06, 0.05, wood, (x + prev.x) / 2, SURF + hh, (z + prev.z) / 2); rail.rotation.y = -Math.atan2(dz, dx); g.add(rail); }
      }
      prev = { x, z };
    }
  }
  function flowerBed(g, x, z, rot, r) {
    const q = grp(x, z, rot);
    q.add(box(1.7, 0.18, 0.85, M('#7b5a3a'), 0, 0.09, 0)); q.add(box(1.5, 0.06, 0.65, M('#4a3a2a'), 0, 0.19, 0));
    const cols = ['#ff6f91', '#ffd84a', '#ffffff', '#b58cff', '#ff9a5a'];
    for (let k = 0; k < 10; k++) {
      const fx = -0.6 + (k % 5) * 0.3, fz = -0.15 + Math.floor(k / 5) * 0.3;
      q.add(sph(0.1, M(cols[k % 5]), fx, 0.36 + r() * 0.06, fz, 6, 5)); q.add(cyl(0.015, 0.015, 0.16, 4, M('#3f8f4a'), fx, 0.26, fz));
    }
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
    q.add(box(0.9, 0.36, 0.06, M(col), 0, 1.0, 0.04)); q.add(box(0.92, 0.06, 0.1, M('#ffffff'), 0, 1.2, 0.04));
    g.add(q);
  }
  function lamp(g, x, z, withLight) {
    g.add(cyl(0.05, 0.07, 1.9, 6, M('#30323e'), x, SURF + 0.95, z));
    g.add(cone(0.22, 0.2, 6, M('#30323e'), x, SURF + 2.15, z));
    g.add(sph(0.16, glowMat('#ffe9a0', 2.4, 0.2), x, SURF + 1.98, z, 8, 6));
    if (withLight && pointLights.length < 4) { const pl = new THREE.PointLight('#ffd98a', 0, 16, 1.6); pl.position.set(x, SURF + 2.1, z); g.add(pl); pointLights.push(pl); }
  }
  function tree(g, x, z, s) {      // 圓樹（兩種綠）
    g.add(cyl(0.1 * s, 0.15 * s, 1.1 * s, 6, M('#6b4a32'), x, SURF + 0.55 * s, z));
    g.add(ico(0.8 * s, M('#3f8a3a'), x, SURF + 1.55 * s, z, 1));
    g.add(ico(0.55 * s, M('#5aa648'), x + 0.35 * s, SURF + 1.95 * s, z + 0.2 * s, 1));
    g.add(ico(0.45 * s, M('#4c9a3f'), x - 0.32 * s, SURF + 1.75 * s, z - 0.25 * s, 1));
  }
  function sakura(g, x, z, s) {    // 櫻花樹
    const q = grp(x, z, 0);
    q.add(cyl(0.1 * s, 0.16 * s, 1.2 * s, 6, M('#5e4034'), 0, 0.6 * s, 0));
    const br = cyl(0.05 * s, 0.07 * s, 0.7 * s, 5, M('#5e4034'), 0.25 * s, 1.25 * s, 0); br.rotation.z = -0.8; q.add(br);
    [[0, 1.7, 0, 0.75, '#f7b6cf'], [0.5, 1.6, 0.25, 0.55, '#f497b8'], [-0.4, 1.55, -0.2, 0.55, '#fbd0df'], [0.15, 2.1, -0.1, 0.5, '#f9c2d6']].forEach(([px, py, pz, r, c]) => q.add(ico(r * s, M(c), px * s, py * s, pz * s, 1)));
    for (let k = 0; k < 5; k++) { const p = box(0.08, 0.01, 0.08, M('#f7b6cf'), (Math.random() - 0.5) * 1.6 * s, 0.02, (Math.random() - 0.5) * 1.6 * s); p.castShadow = false; q.add(p); }
    g.add(q); return q;
  }
  function bamboo(g, x, z, n, r) {  // 竹林（熊貓的家）
    for (let k = 0; k < n; k++) {
      const dx = (r() - 0.5) * 1.4, dz = (r() - 0.5) * 1.4, h = 2.2 + r() * 1.4;
      g.add(cyl(0.06, 0.07, h, 6, M(k % 2 ? '#6fae4a' : '#88c25a'), x + dx, SURF + h / 2, z + dz));
      for (let j = 1; j < 4; j++) g.add(cyl(0.075, 0.075, 0.04, 6, M('#4e8a34'), x + dx, SURF + h * j / 4, z + dz));
      const lf = box(0.5, 0.02, 0.12, M('#5aa040'), x + dx + 0.2, SURF + h - 0.2, z + dz); lf.rotation.y = r() * 3; lf.rotation.z = -0.4; g.add(lf);
    }
  }
  function windmill(g, x, z, rot) {
    const q = grp(x, z, rot);
    q.add(cone(0.72, 2.8, 8, M('#efe4cf'), 0, 1.4, 0)); q.add(cone(0.9, 0.75, 8, M('#c45a2c'), 0, 3.0, 0));
    q.add(box(0.3, 0.45, 0.06, glowMat('#ffe9a0', 1.8), 0, 1.1, 0.62));
    const rotor = new THREE.Group(); rotor.position.set(0, 2.6, 0.72);
    for (let k = 0; k < 4; k++) { const pv = new THREE.Group(); pv.rotation.z = k * Math.PI / 2; pv.add(box(0.24, 1.7, 0.05, M('#ffffff'), 0, 0.9, 0)); rotor.add(pv); }
    rotor.add(sph(0.13, M('#4a4a56'), 0, 0, 0.05));
    q.add(rotor); g.add(q);
    anims.push((t, dt) => { rotor.rotation.z += dt * 1.1 * motion; });
    return q;
  }
  function flowerField(g, x, z, r, rad) {
    const cols = ['#ff6f91', '#ffd84a', '#ffffff', '#b58cff', '#ff9a5a', '#7ad0ff'];
    g.add(cyl(rad + 0.2, rad + 0.3, 0.05, 12, M('#8fc96a'), x, SURF + 0.01, z, false));
    for (let k = 0; k < 44; k++) {
      const [dx, dz] = polar(r() * 6.28, Math.sqrt(r()) * rad);
      g.add(cyl(0.012, 0.012, 0.22, 4, M('#3f8f4a'), x + dx, SURF + 0.11, z + dz, false));
      g.add(sph(0.075, M(cols[k % 6]), x + dx, SURF + 0.24, z + dz, 6, 5));
    }
  }
  function cottage(g, x, z, rot, wall, roof) {
    const q = grp(x, z, rot);
    q.add(box(1.5, 1.1, 1.2, M(wall), 0, 0.55, 0));
    const rf = cone(1.25, 0.8, 4, M(roof), 0, 1.5, 0); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.85); q.add(rf);
    q.add(box(0.35, 0.6, 0.05, M('#6b4a2f'), 0, 0.3, 0.61));
    q.add(box(0.32, 0.3, 0.05, glowMat('#ffd98a', 2.2, 0.08), -0.5, 0.65, 0.61)); q.add(box(0.32, 0.3, 0.05, glowMat('#ffd98a', 2.2, 0.08), 0.5, 0.65, 0.61));
    q.add(box(0.2, 0.5, 0.2, M('#7a5a4a'), 0.4, 1.7, -0.2));
    g.add(q); return q;
  }
  function treehouse(g, x, z, rot) {
    const q = grp(x, z, rot);
    q.add(cyl(0.3, 0.42, 3.0, 8, M('#6b4a32'), 0, 1.5, 0));
    q.add(ico(1.3, M('#3f8a3a'), 0, 3.9, 0, 1)); q.add(ico(0.9, M('#5aa648'), 0.7, 4.3, 0.4, 1));
    q.add(cyl(1.2, 1.2, 0.12, 8, M('#9a6b3f'), 0, 2.4, 0));
    const hut = box(1.1, 0.8, 0.9, M('#d9a066'), 0, 2.86, 0.1); q.add(hut);
    const rf = cone(0.95, 0.6, 4, M('#c45a2c'), 0, 3.56, 0.1); rf.rotation.y = Math.PI / 4; q.add(rf);
    q.add(box(0.26, 0.24, 0.04, glowMat('#ffd98a', 2.2, 0.08), 0, 2.9, 0.57));
    for (let k = 0; k < 6; k++) q.add(box(0.5, 0.05, 0.06, M('#8a6440'), 0, 0.3 + k * 0.38, 1.1));
    [-0.24, 0.24].forEach(px => { const s = box(0.05, 2.3, 0.06, M('#6b4a2f'), px, 1.2, 1.1); q.add(s); });
    g.add(q); return q;
  }
  function bunting(g, x1, z1, x2, z2) {
    g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x1, SURF + 1.35, z1)); g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x2, SURF + 1.35, z2));
    const cols = ['#c45a2c', '#ffd84a', '#2f8f83', '#ff6f91', '#7a5cd6'];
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
    const aw = box(1.6, 0.08, 1.0, M(k ? '#2f8f83' : '#c45a2c'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
    q.add(box(1.5, 0.05, 0.9, M('#ffffff'), 0, 1.6, -0.08));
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
    boat.add(box(0.8, 0.3, 1.8, M('#c45a2c'), 0, 0, 0)); boat.add(box(0.66, 0.06, 1.6, M('#d9b58a'), 0, 0.16, 0));
    q.add(boat);
    anims.push(t => { boat.rotation.z = Math.sin(t * 1.4 + a) * 0.06 * motion; boat.position.y = SEA - SURF + 0.3 + Math.sin(t * 1.1 + a) * 0.05 * motion; });
    g.add(q); return q;
  }

  /* ---------- 地標 ---------- */
  const towerPanels = {};
  let clockHands = [], wheelCabins = [], rodTop = null, sparkLight = null;
  function landTower() {       // 中央：電力鐘塔
    const q = grp(0, 0, 0);
    q.add(cyl(2.6, 2.9, 0.35, 8, M('#7d6f66'), 0, 0.17, 0));
    q.add(cyl(2.2, 2.4, 0.25, 8, M('#b5a89c'), 0, 0.45, 0));
    q.add(cyl(1.35, 1.6, 5.8, 8, M('#f1e6d6'), 0, 3.4, 0));
    q.add(cyl(1.7, 1.7, 0.3, 8, M('#c45a2c'), 0, 6.4, 0));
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
    q.add(box(2.2, 1.6, 2.2, M('#e8dccb'), 0, 7.4, 0));
    q.add(cone(1.9, 2.4, 8, M('#2f8f83'), 0, 9.4, 0));
    // 塔頂：發光的閃電標誌
    const bolt = new THREE.Group(); bolt.position.set(0, 11.2, 0);
    const gold = glowMat('#ffd45e', 2.2, 0.8);
    [[0.12, 0.3, -0.06, 0.4], [-0.1, -0.1, 0.06, -0.4]].forEach(([x, y, z, rz]) => { const b = box(0.22, 0.8, 0.12, gold, x, y, z); b.rotation.z = rz; bolt.add(b); });
    bolt.add(cyl(0.04, 0.04, 1.2, 5, M('#888'), 0, -0.6, 0));
    q.add(bolt);
    anims.push(t => { bolt.rotation.y = t * 0.8 * motion; });
    return q;
  }
  function ferrisWheel(g, x, z, rot) {     // 發電摩天輪
    const q = grp(x, z, rot);
    const steel = M('#e8e2da'), red = M('#c45a2c');
    [-0.7, 0.7].forEach(pz => { [-1, 1].forEach(sg => { const leg = beam(new THREE.Vector3(sg * 1.5, 0, pz), new THREE.Vector3(0, 3.7, pz * 0.4), 0.09, red); leg.castShadow = true; q.add(leg); }); });
    q.add(box(3.6, 0.2, 1.8, M('#7d6f66'), 0, 0.1, 0));
    const wheel = new THREE.Group(); wheel.position.y = 3.7; q.add(wheel);
    const rim = mesh(new THREE.TorusGeometry(2.7, 0.07, 6, 48), steel, 0, 0, 0); wheel.add(rim);
    const rim2 = mesh(new THREE.TorusGeometry(2.55, 0.04, 6, 48), steel, 0, 0, 0); wheel.add(rim2);
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8; wheel.add(beam(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * 2.7, Math.sin(a) * 2.7, 0), 0.03, steel)); }
    wheel.add(cyl(0.22, 0.22, 0.5, 10, red, 0, 0, 0)).rotation.x = Math.PI / 2;
    const cols = ['#c45a2c', '#2f8f83', '#f2b134', '#7a5cd6', '#ff6f91', '#4aa3df', '#6cc46c', '#d9792f'];
    wheelCabins = [];
    for (let k = 0; k < 8; k++) {
      const a = k * TAU / 8, cab = new THREE.Group(); cab.position.set(Math.cos(a) * 2.7, Math.sin(a) * 2.7, 0);
      cab.add(box(0.5, 0.42, 0.5, M(cols[k]), 0, -0.32, 0)); cab.add(box(0.42, 0.18, 0.52, glowMat('#fff1b0', 2.2, 0.05), 0, -0.26, 0));
      cab.add(cyl(0.02, 0.02, 0.2, 4, steel, 0, -0.05, 0));
      wheel.add(cab); wheelCabins.push(cab);
    }
    for (let k = 0; k < 16; k++) { const a = k * TAU / 16; wheel.add(sph(0.06, glowMat(k % 2 ? '#ffd45e' : '#ff8a5a', 2.6, 0.1), Math.cos(a) * 2.78, Math.sin(a) * 2.78, 0.05, 5, 4)); }
    anims.push((t, dt) => { wheel.rotation.z += dt * 0.18 * motion; wheelCabins.forEach(c => { c.rotation.z = -wheel.rotation.z; }); });
    g.add(q); return q;
  }
  function zigzag(from, to, n, jitter, r, mat) {     // 閃電／電火花
    const g = new THREE.Group(); let prev = from.clone();
    for (let k = 1; k <= n; k++) {
      const p = from.clone().lerp(to, k / n);
      if (k < n) { p.x += (Math.random() - 0.5) * jitter; p.z += (Math.random() - 0.5) * jitter; p.y += (Math.random() - 0.5) * jitter * 0.3; }
      g.add(beam(prev, p, r, mat)); prev = p;
    }
    return g;
  }
  function landStatic() {      // 4-1 靜電球塔＋驗電器
    const q = grp(0, 0, 0);
    q.add(cyl(1.6, 1.9, 0.4, 8, M('#7d6f66'), 0, 0.2, 0));
    q.add(cyl(0.55, 0.7, 3.4, 10, M('#efe6d2'), 0, 2.1, 0));
    for (let k = 0; k < 5; k++) q.add(cyl(0.78, 0.78, 0.08, 12, M('#d9792f'), 0, 0.8 + k * 0.6, 0));
    const ball = sph(1.35, M('#dfe4ea', { metalness: 0.75, roughness: 0.22 }), 0, 4.9, 0, 24, 16); q.add(ball);
    // 避雷針
    q.add(cyl(0.05, 0.07, 1.7, 6, M('#9aa0a8', { metalness: 0.6 }), 0, 6.9, 0)); q.add(sph(0.12, glowMat('#cfe6ff', 2, 0.4), 0, 7.75, 0, 8, 6));
    rodTop = new THREE.Object3D(); rodTop.position.set(0, 7.8, 0); q.add(rodTop);
    // 接地小球＋火花
    q.add(cyl(0.06, 0.06, 3.2, 6, M('#6b6f78'), 2.4, 1.6, 0.4)); const sb = sph(0.42, M('#dfe4ea', { metalness: 0.75, roughness: 0.22 }), 2.4, 3.4, 0.4, 16, 10); q.add(sb);
    const sparkM = new THREE.MeshBasicMaterial({ color: '#d8ecff' });
    let spark = null, nextSpark = 0;
    sparkLight = new THREE.PointLight('#bcdcff', 0, 9, 1.8); sparkLight.position.set(1.6, 4.2, 0.2); q.add(sparkLight); pointLights.push(sparkLight);
    anims.push(t => {
      if (!motion) { if (spark) { q.remove(spark); spark = null; } sparkLight.intensity = 0; return; }
      if (t > nextSpark) {
        if (spark) q.remove(spark);
        spark = zigzag(new THREE.Vector3(1.05, 4.5, 0.12), new THREE.Vector3(2.12, 3.6, 0.38), 5, 0.35, 0.03, sparkM);
        q.add(spark); nextSpark = t + 0.6 + Math.random() * 1.6; spark.userData.end = t + 0.18;
      }
      if (spark && t > spark.userData.end) { q.remove(spark); spark = null; }
      sparkLight.intensity = spark ? 6 : 0;
    });
    // 驗電器：玻璃瓶、金屬球、兩片金箔一開一合
    const es = new THREE.Group(); es.position.set(-2.4, 0, 1.4); q.add(es);
    es.add(cyl(0.5, 0.55, 0.15, 12, M('#6b4a2f'), 0, 0.08, 0));
    const jar = cyl(0.45, 0.45, 1.2, 14, new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.35, roughness: 0.1 }), 0, 0.75, 0); jar.castShadow = false; es.add(jar);
    es.add(cyl(0.04, 0.04, 1.1, 5, M('#c9a24a', { metalness: 0.6 }), 0, 1.05, 0)); es.add(sph(0.16, M('#d8b45a', { metalness: 0.6, roughness: 0.3 }), 0, 1.62, 0, 10, 8));
    const lv = [];
    [-1, 1].forEach(sg => { const p = new THREE.Group(); p.position.set(0, 0.62, 0); const leaf = box(0.06, 0.42, 0.01, glowMat('#f2c44a', 1, 0.25), 0, -0.21, 0); p.add(leaf); es.add(p); lv.push({ p, sg }); });
    anims.push(t => { const o = motion ? 0.15 + Math.max(0, Math.sin(t * 0.9)) * 0.45 : 0.4; lv.forEach(l => { l.p.rotation.z = l.sg * o; }); });
    return q;
  }
  function landCurrent() {     // 4-2 水道電流塔
    const q = grp(0, 0, 0);
    const ring = mesh(new THREE.TorusGeometry(2.3, 0.34, 6, 40), M('#8f877f'), 0, 0.32, 0); ring.rotation.x = Math.PI / 2; q.add(ring);
    const water = mesh(new THREE.TorusGeometry(2.3, 0.22, 6, 40), new THREE.MeshStandardMaterial({ color: '#4fb8e0', emissive: '#1f6f9a', emissiveIntensity: 0.25, roughness: 0.2, flatShading: true }), 0, 0.5, 0); water.rotation.x = Math.PI / 2; water.castShadow = false; q.add(water);
    const drops = [];
    for (let k = 0; k < 12; k++) { const d = sph(0.1, glowMat('#ffe36a', 2.2, 0.8), 0, 0.68, 0, 6, 5); q.add(d); drops.push(d); }
    anims.push(t => { drops.forEach((d, k) => { const a = k * TAU / 12 - t * 0.8 * motion; d.position.x = Math.cos(a) * 2.3; d.position.z = Math.sin(a) * 2.3; }); });
    // 中央塔與大電流計
    q.add(cyl(0.9, 1.1, 3.8, 8, M('#e8dccb'), 0, 1.9, 0)); q.add(cyl(1.15, 1.15, 0.2, 8, M('#2f8f83'), 0, 3.9, 0));
    const meter = new THREE.Group(); meter.position.set(0, 5.1, 0); q.add(meter);
    meter.add(box(2.4, 1.9, 0.5, M('#2f8f83'), 0, 0, 0));
    const faceC = document.createElement('canvas'); faceC.width = 256; faceC.height = 200; const fx = faceC.getContext('2d');
    fx.fillStyle = '#fffaf0'; fx.fillRect(0, 0, 256, 200); fx.strokeStyle = '#1f3b4d'; fx.lineWidth = 4;
    fx.beginPath(); fx.arc(128, 170, 120, Math.PI * 1.15, Math.PI * 1.85); fx.stroke();
    for (let k = 0; k <= 10; k++) { const a = Math.PI * (1.15 + 0.07 * k); fx.beginPath(); fx.moveTo(128 + Math.cos(a) * 120, 170 + Math.sin(a) * 120); fx.lineTo(128 + Math.cos(a) * (k % 5 ? 106 : 96), 170 + Math.sin(a) * (k % 5 ? 106 : 96)); fx.stroke(); }
    fx.fillStyle = '#c45a2c'; fx.font = 'bold 44px sans-serif'; fx.textAlign = 'center'; fx.fillText('A', 128, 150);
    const ft = new THREE.CanvasTexture(faceC); ft.colorSpace = THREE.SRGBColorSpace;
    [1, -1].forEach(sd => { const f = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.64), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.6 })); f.position.z = sd * 0.26; if (sd < 0) f.rotation.y = Math.PI; meter.add(f);
      const nd = new THREE.Group(); nd.position.set(0, -0.66, sd * 0.29); nd.add(box(0.04, 1.2, 0.02, M('#c4413a'), 0, 0.6, 0)); meter.add(nd);
      anims.push(t => { nd.rotation.z = (motion ? Math.sin(t * 0.7) * 0.5 : 0.2) * sd; }); });
    q.add(cyl(0.08, 0.08, 0.6, 6, M('#555'), 0, 4.2, 0));
    // 水車
    const ww = new THREE.Group(); ww.position.set(2.3, 0.9, 0); ww.rotation.y = Math.PI / 2; q.add(ww);
    [-0.2, 0.2].forEach(pz => { q.add(box(0.1, 1.3, 0.1, M('#6b4a2f'), 2.3 + 0, 0.65, pz * 3.5)); });
    const wheel = new THREE.Group(); ww.add(wheel);
    wheel.add(mesh(new THREE.TorusGeometry(0.75, 0.06, 5, 20), M('#8a6440'), 0, 0, 0));
    for (let k = 0; k < 8; k++) { const pv = new THREE.Group(); pv.rotation.z = k * TAU / 8; pv.add(box(0.12, 0.8, 0.4, M('#a8774a'), 0, 0.42, 0)); wheel.add(pv); }
    anims.push((t, dt) => { wheel.rotation.z -= dt * 1.2 * motion; });
    return q;
  }
  function landVoltage() {     // 4-3 巨型電池燈塔＋高低水塔
    const q = grp(0, 0, 0);
    q.add(cyl(1.6, 1.8, 0.35, 10, M('#7d6f66'), 0, 0.17, 0));
    q.add(cyl(1.1, 1.1, 3.6, 16, M('#c4413a'), 0, 2.15, 0));
    q.add(cyl(1.12, 1.12, 1.4, 16, M('#1f2326'), 0, 4.6, 0));
    const plus = new THREE.Group(); plus.position.set(0, 4.6, 1.13); plus.add(box(0.5, 0.12, 0.04, M('#ffffff'), 0, 0, 0)); plus.add(box(0.12, 0.5, 0.04, M('#ffffff'), 0, 0, 0)); q.add(plus);
    const minus = box(0.5, 0.12, 0.04, M('#ffffff'), 0, 1.0, 1.12); q.add(minus);
    q.add(cyl(0.45, 0.45, 0.35, 12, M('#c9ccd2', { metalness: 0.6, roughness: 0.3 }), 0, 5.47, 0));
    // 燈室
    q.add(cyl(0.85, 0.85, 0.12, 12, M('#2a2d30'), 0, 5.7, 0));
    const glass = cyl(0.6, 0.6, 1.0, 12, new THREE.MeshStandardMaterial({ color: '#fff6c8', transparent: true, opacity: 0.45, roughness: 0.1 }), 0, 6.26, 0); glass.castShadow = false; q.add(glass);
    q.add(sph(0.32, glowMat('#ffe27a', 3, 0.9), 0, 6.26, 0, 12, 8));
    q.add(cone(0.75, 0.7, 12, M('#c4413a'), 0, 7.1, 0));
    const beamG = new THREE.Group(); beamG.position.y = 6.26; q.add(beamG);
    const bm = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const bc = mesh(new THREE.ConeGeometry(0.9, 9, 12, 1, true), bm, 4.6, 0, 0, false); bc.rotation.z = Math.PI / 2; beamG.add(bc);
    q.userData.beamMat = bm;
    anims.push(t => { beamG.rotation.y = t * 0.7 * motion; });
    const pl = new THREE.PointLight('#ffe8a0', 0, 18, 1.5); pl.position.set(0, 6.3, 0); q.add(pl); if (pointLights.length < 4) pointLights.push(pl);
    // 高低兩座水塔，水管連著（水位差＝電壓的比喻）
    const tank = (x, z, h, col) => {
      [-0.4, 0.4].forEach(px => [-0.4, 0.4].forEach(pz => q.add(box(0.08, h, 0.08, M('#6b4a2f'), x + px, h / 2, z + pz))));
      q.add(cyl(0.65, 0.65, 0.9, 12, M(col), x, h + 0.45, z)); q.add(cone(0.72, 0.4, 12, M('#2f3d4a'), x, h + 1.1, z));
      const w = cyl(0.6, 0.6, 0.05, 12, M('#4fb8e0'), x, h + 0.75, z); q.add(w);
    };
    tank(2.6, 1.2, 2.6, '#e8dccb'); tank(-2.5, 1.4, 0.8, '#e8dccb');
    const pipe = M('#8f9aa6', { metalness: 0.4 });
    const p1 = new THREE.Vector3(2.6, 2.9, 1.2), p2 = new THREE.Vector3(2.6, 0.3, 1.2), p3 = new THREE.Vector3(-2.5, 0.3, 1.4), p4 = new THREE.Vector3(-2.5, 1.1, 1.4);
    q.add(beam(p1, p2, 0.08, pipe), beam(p2, p3, 0.08, pipe), beam(p3, p4, 0.08, pipe));
    const drops = []; for (let k = 0; k < 6; k++) { const d = sph(0.09, M('#4fb8e0'), 0, 0, 0, 6, 4); q.add(d); drops.push(d); }
    const pts = [p1, p2, p3, p4], segL = [p1.distanceTo(p2), p2.distanceTo(p3), p3.distanceTo(p4)], tot = segL[0] + segL[1] + segL[2];
    anims.push(t => { drops.forEach((d, k) => { let s = ((t * 1.2 * motion + k * tot / 6) % tot); let i = 0; while (i < 2 && s > segL[i]) { s -= segL[i]; i++; } d.position.lerpVectors(pts[i], pts[i + 1], s / segL[i]); }); });
    return q;
  }
  function landOhm() {         // 4-4 線圈工坊：色環電阻、線圈、滑線電阻＋燈泡
    const q = grp(0, 0, 0);
    // 工坊小屋
    const shop = new THREE.Group(); shop.position.set(-1.2, 0, -1.6); q.add(shop);
    shop.add(box(2.4, 1.7, 1.8, M('#e6d3b3'), 0, 0.85, 0));
    const rf = box(2.7, 0.14, 2.1, M('#7a5cd6'), 0, 1.85, 0); rf.rotation.x = 0.12; shop.add(rf);
    shop.add(box(0.5, 0.9, 0.05, M('#6b4a2f'), -0.5, 0.45, 0.91)); shop.add(box(0.6, 0.4, 0.05, glowMat('#ffd98a', 2.2, 0.08), 0.5, 1.0, 0.91));
    shop.add(cyl(0.16, 0.16, 0.9, 8, M('#5a4a4a'), 0.8, 2.3, -0.4));
    // 巨型色環電阻（橫躺）
    const res = new THREE.Group(); res.position.set(0.6, 1.25, 1.2); res.rotation.y = 0.35; q.add(res);
    const body = cyl(0.5, 0.5, 3.0, 16, M('#e8cf9c'), 0, 0, 0); body.rotation.z = Math.PI / 2; res.add(body);
    [-0.9, -0.45, 0, 0.75].forEach((x, k) => { const b = cyl(0.52, 0.52, 0.18, 16, M(['#8a4a1f', '#1f1f1f', '#c4413a', '#d8b45a'][k]), x, 0, 0); b.rotation.z = Math.PI / 2; res.add(b); });
    [-1, 1].forEach(sg => { const l = cyl(0.06, 0.06, 0.9, 6, M('#b8bcc4', { metalness: 0.6 }), sg * 1.95, 0, 0); l.rotation.z = Math.PI / 2; res.add(l); res.add(box(0.2, 1.3, 0.5, M('#6b4a2f'), sg * 1.1, -0.6, 0)); });
    // 線圈（螺旋銅線繞在柱上）
    const coil = new THREE.Group(); coil.position.set(2.3, 0, -1.0); q.add(coil);
    coil.add(cyl(0.35, 0.35, 3.0, 12, M('#4a4040'), 0, 1.5, 0));
    const helix = []; for (let k = 0; k <= 160; k++) { const a = k / 160 * TAU * 10; helix.push(new THREE.Vector3(Math.cos(a) * 0.48, 0.25 + k / 160 * 2.5, Math.sin(a) * 0.48)); }
    coil.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 320, 0.06, 5, false), M('#d9823a', { metalness: 0.5, roughness: 0.35 }), 0, 0, 0));
    coil.add(cyl(0.55, 0.55, 0.12, 12, M('#2f2f36'), 0, 3.05, 0));
    // 滑線電阻：滑片來回，燈泡亮度跟著變
    const rh = new THREE.Group(); rh.position.set(-1.6, 0, 1.6); rh.rotation.y = 0.5; q.add(rh);
    rh.add(box(2.4, 0.5, 0.5, M('#3d3f48'), 0, 0.4, 0));
    for (let k = 0; k < 20; k++) rh.add(cyl(0.27, 0.27, 0.04, 10, M('#c98a4a', { metalness: 0.4 }), -1.0 + k * 0.105, 0.4, 0)).rotation.z = Math.PI / 2;
    rh.add(box(2.4, 0.05, 0.05, M('#c9ccd2'), 0, 0.85, 0));
    const slider = box(0.3, 0.3, 0.6, M('#7a5cd6'), 0, 0.82, 0); rh.add(slider);
    rh.add(cyl(0.05, 0.05, 1.5, 6, M('#555'), 1.6, 0.75, 0));
    const bulbM = new THREE.MeshStandardMaterial({ color: '#fff3b0', emissive: '#ffcf4a', emissiveIntensity: 1, roughness: 0.3, flatShading: true });
    rh.add(sph(0.32, bulbM, 1.6, 1.75, 0, 12, 10)); rh.add(cyl(0.16, 0.16, 0.25, 8, M('#9aa0a8'), 1.6, 1.42, 0));
    anims.push(t => { const u = motion ? (Math.sin(t * 0.6) + 1) / 2 : 0.5; slider.position.x = -1.0 + u * 2.0; bulbM.emissiveIntensity = 0.3 + (1 - u) * 2.4; });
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
  const LAND = { center: landTower, 'island-01': landStatic, 'island-02': landCurrent, 'island-03': landVoltage, 'island-04': landOhm };
  const LAND_R = { center: 2.9, 'island-01': 2.0, 'island-02': 2.8, 'island-03': 1.9, 'island-04': 0 };
  const PICKS = { center: ['shell'], 'island-01': ['shell', 'balloon'], 'island-02': ['shell'], 'island-03': ['shell', 'battery'], 'island-04': ['shell'] };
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
    const land = LAND[P.id](); land.userData.landmark = P.id; g.add(land); landmarks[P.id] = land;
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
      { const [fx, fz] = polar(-2.2, 6.6); ferrisWheel(g, fx, fz, 0); obstacles.push({ x: fx - 1.5, z: fz, r: 0.6 }, { x: fx + 1.5, z: fz, r: 0.6 }); }
      bunting(g, ...polar(1.05, 7.6), ...polar(2.1, 7.6));
      flowerField(g, ...polar(3.0, 6.3), r, 1.1);
      flowerBed(g, ...polar(0.3, 6.6), faceOut(0.3) + Math.PI, r);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.7, 4.4), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.6, 7.0), false);
      sakura(g, ...polar(3.6, 6.6), 1.0); ob(3.6, 6.6, 0.5); tree(g, ...polar(5.8, 7.0), 0.9); tree(g, ...polar(0.45, 7.6), 0.75);
      bench(g, ...polar(5.2, 6.4), faceOut(5.2) + Math.PI); bench(g, ...polar(2.6, 6.8), faceOut(2.6) + Math.PI);
      crates(g, ...polar(2.15, 7.2));
    }
    if (P.id === 'island-01') { sakura(g, ...polar(facing + 1.1, P.R * 0.74), 1.0); sakura(g, ...polar(back + 1.3, P.R * 0.66), 0.8); flowerField(g, ...polar(facing - 2.0, P.R * 0.62), r, 1.1); ob(facing + 1.1, P.R * 0.74, 0.5); }
    if (P.id === 'island-02') { windmill(g, ...polar(facing + 1.15, P.R * 0.74), faceOut(facing + 1.15)); ob(facing + 1.15, P.R * 0.74, 0.8); flowerBed(g, ...polar(facing - 2.0, P.R * 0.7), faceOut(facing - 2) + Math.PI, r);
      const mud = cyl(0.9, 1.0, 0.04, 12, M('#6b4a32', { roughness: 0.4 }), ...[Math.cos(back + 1.0) * P.R * 0.58, SURF + 0.02, Math.sin(back + 1.0) * P.R * 0.58], false); g.add(mud); }
    if (P.id === 'island-03') { treehouse(g, ...polar(facing + 1.2, P.R * 0.72), faceOut(facing + 1.2)); ob(facing + 1.2, P.R * 0.72, 0.6); flowerBed(g, ...polar(facing - 1.9, P.R * 0.72), faceOut(facing - 1.9) + Math.PI, r); }
    if (P.id === 'island-04') { bamboo(g, ...polar(facing + 1.2, P.R * 0.74), 7, r); bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); sakura(g, ...polar(back + 1.2, P.R * 0.7), 0.85); ob(back + 1.2, P.R * 0.7, 0.5);
      obstacles.push({ x: P.pos[0] - 1.2, z: P.pos[2] - 1.6, r: 1.4 }, { x: P.pos[0] + 2.3, z: P.pos[2] - 1.0, r: 0.6 }, { x: P.pos[0] + 0.6, z: P.pos[2] + 1.2, r: 1.0 }, { x: P.pos[0] - 1.6, z: P.pos[2] + 1.6, r: 0.9 }); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#2f8f83', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#c45a2c') : role === 'merchant' ? '#ff6f91' : col[1], role);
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
    // 撿得到的東西（貝殼在海邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.5) + k * 2.2, d = it === 'shell' ? P.R * 0.86 : P.R * 0.45;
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
    else { g.add(cone(0.27, 0.42, 10, M(hatCol), 0, 1.42, 0)); g.add(sph(0.08, M('#ffffff'), 0, 1.66, 0, 6, 5)); g.add(cyl(0.27, 0.27, 0.08, 12, M('#ffffff'), 0, 1.24, 0)); }
    if (acc === 'bolt') { const b = box(0.12, 0.3, 0.04, glowMat('#ffd45e', 2, 0.8), 0, 0.55, 0.32); b.rotation.z = 0.4; g.add(b); }
    if (acc === 'bulb') { g.add(sph(0.12, glowMat('#ffe27a', 2.4, 1.0), 0, 1.75, 0, 8, 6)); }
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
    const p = person(k ? '#2f8f83' : '#3d7dd6', '#d64545', 'courier');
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
    hero = person(av.body || '#f2b134', av.hat || '#c45a2c', 'hero', av.acc);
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

  /* ---------- 動物（9 種）：會動、可以點、夜晚休息 ---------- */
  function rabbit() {
    const g = new THREE.Group(), w = M('#f4f4f4');
    const b = sph(0.22, w, 0, 0.2, 0, 10, 8); b.scale.set(0.9, 0.85, 1.2); g.add(b);
    g.add(sph(0.15, w, 0, 0.36, 0.22, 10, 8));
    [-0.06, 0.06].forEach(x => { const e = sph(0.05, w, x, 0.6, 0.18, 6, 5); e.scale.set(0.6, 2.6, 0.5); g.add(e); const i = sph(0.03, M('#ffb6c1'), x, 0.6, 0.2, 5, 4); i.scale.set(0.5, 2.2, 0.3); g.add(i); });
    g.add(sph(0.025, M('#222'), -0.07, 0.4, 0.34, 4, 3)); g.add(sph(0.025, M('#222'), 0.07, 0.4, 0.34, 4, 3)); g.add(sph(0.03, M('#ff8aa0'), 0, 0.35, 0.37, 4, 3));
    g.add(sph(0.08, M('#ffffff'), 0, 0.22, -0.27, 6, 5));
    return g;
  }
  function squirrel() {
    const g = new THREE.Group(), o = M('#b86a2f'), l = M('#e6b07a');
    const b = sph(0.16, o, 0, 0.2, 0, 8, 6); b.scale.set(0.9, 1.1, 1.2); g.add(b);
    g.add(sph(0.1, l, 0, 0.22, 0.12, 6, 5)); g.add(sph(0.12, o, 0, 0.38, 0.14, 8, 6));
    [-0.06, 0.06].forEach(x => g.add(cone(0.035, 0.1, 4, o, x, 0.5, 0.12)));
    g.add(sph(0.022, M('#222'), -0.05, 0.41, 0.24, 4, 3)); g.add(sph(0.022, M('#222'), 0.05, 0.41, 0.24, 4, 3));
    const tail = new THREE.Group(); tail.position.set(0, 0.22, -0.18);
    [[0, 0.05, -0.04, 0.11], [0, 0.2, -0.1, 0.13], [0, 0.36, -0.08, 0.13], [0, 0.48, 0.02, 0.11]].forEach(([x, y, z, r]) => tail.add(sph(r, o, x, y, z, 7, 5)));
    g.add(tail); g.userData.tail = tail;
    return g;
  }
  function duck() {
    const g = new THREE.Group();
    const b = sph(0.24, M('#f2f0e6'), 0, 0.12, 0, 10, 8); b.scale.set(0.85, 0.65, 1.25); g.add(b);
    const tl = cone(0.1, 0.2, 5, M('#f2f0e6'), 0, 0.22, -0.3); tl.rotation.x = -1.1; g.add(tl);
    g.add(sph(0.14, M('#2f8a52'), 0, 0.38, 0.22, 10, 8));
    g.add(cyl(0.12, 0.13, 0.04, 10, M('#ffffff'), 0, 0.27, 0.22));
    g.add(box(0.1, 0.04, 0.14, M('#ffb02e'), 0, 0.35, 0.38));
    g.add(sph(0.022, M('#111'), -0.08, 0.42, 0.3, 4, 3)); g.add(sph(0.022, M('#111'), 0.08, 0.42, 0.3, 4, 3));
    return g;
  }
  function butterfly(col) {
    const g = new THREE.Group();
    const bd = cyl(0.015, 0.015, 0.16, 4, M('#222'), 0, 0, 0); bd.rotation.x = Math.PI / 2; g.add(bd);
    const wm = M(col, { side: THREE.DoubleSide });
    const L = new THREE.Group(), R = new THREE.Group();
    L.add(box(0.18, 0.01, 0.2, wm, -0.1, 0, 0.02), box(0.13, 0.01, 0.12, wm, -0.08, 0, -0.1)); R.add(box(0.18, 0.01, 0.2, wm, 0.1, 0, 0.02), box(0.13, 0.01, 0.12, wm, 0.08, 0, -0.1));
    g.add(L, R); g.userData.w = { L, R };
    g.add(sph(0.35, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, 0, 6, 4));   // 比較好點
    g.traverse(o => { o.castShadow = false; });
    return g;
  }
  function chickLine() {           // 三隻小雞排隊走
    const g = new THREE.Group(), kids = [];
    for (let k = 0; k < 3; k++) {
      const c = new THREE.Group();
      const b = sph(0.13, M('#ffd84a'), 0, 0.13, 0, 8, 6); b.scale.z = 1.15; c.add(b);
      c.add(sph(0.09, M('#ffe06a'), 0, 0.27, 0.07, 8, 6)); c.add(cone(0.03, 0.07, 4, M('#ff8a2a'), 0, 0.26, 0.17)).rotation.x = Math.PI / 2;
      c.add(sph(0.016, M('#222'), -0.04, 0.3, 0.13, 4, 3)); c.add(sph(0.016, M('#222'), 0.04, 0.3, 0.13, 4, 3));
      g.add(c); kids.push(c);
    }
    g.userData.kids = kids; return g;
  }
  function pig() {
    const g = new THREE.Group(), p = M('#f4a9b8');
    const b = sph(0.3, p, 0, 0.3, 0, 10, 8); b.scale.set(0.95, 0.85, 1.25); g.add(b);
    g.add(sph(0.2, p, 0, 0.4, 0.32, 10, 8)); g.add(cyl(0.09, 0.09, 0.06, 10, M('#e98aa0'), 0, 0.38, 0.52)).rotation.x = Math.PI / 2;
    [-0.035, 0.035].forEach(x => g.add(sph(0.018, M('#9a4a5a'), x, 0.38, 0.555, 4, 3)));
    [-0.1, 0.1].forEach(x => { g.add(cone(0.06, 0.1, 4, p, x, 0.6, 0.3)); g.add(sph(0.02, M('#222'), x * 0.8, 0.47, 0.48, 4, 3)); });
    [[-0.14, 0.18], [0.14, 0.18], [-0.14, -0.18], [0.14, -0.18]].forEach(([x, z]) => g.add(cyl(0.05, 0.05, 0.16, 6, p, x, 0.08, z)));
    return g;
  }
  function panda() {
    const g = new THREE.Group(), w = M('#f6f6f2'), k = M('#222326');
    const b = sph(0.38, w, 0, 0.38, 0, 12, 10); b.scale.set(1, 1.05, 0.95); g.add(b);
    g.add(cyl(0.3, 0.3, 0.2, 10, k, 0, 0.55, 0));
    const head = new THREE.Group(); head.position.set(0, 0.92, 0.05); g.add(head);
    head.add(sph(0.27, w, 0, 0, 0, 12, 10));
    [-0.17, 0.17].forEach(x => { head.add(sph(0.09, k, x, 0.2, -0.02, 6, 5)); const e = sph(0.07, k, x * 0.55, 0.03, 0.22, 6, 5); e.scale.set(0.8, 1.1, 0.5); head.add(e); });
    head.add(sph(0.04, k, 0, -0.06, 0.26, 5, 4));
    [-0.3, 0.3].forEach(x => g.add(sph(0.12, k, x, 0.55, 0.15, 6, 5)));
    [-0.2, 0.2].forEach(x => g.add(sph(0.13, k, x, 0.12, 0.25, 6, 5)));
    const bam = cyl(0.025, 0.025, 0.5, 5, M('#7fb84a'), 0.18, 0.62, 0.3); bam.rotation.z = 0.6; g.add(bam);
    g.userData.head = head; return g;
  }
  function crab() {
    const g = new THREE.Group(), r = M('#d9482b');
    const b = sph(0.2, r, 0, 0.14, 0, 10, 6); b.scale.set(1.3, 0.55, 1); g.add(b);
    [-0.07, 0.07].forEach(x => { g.add(cyl(0.012, 0.012, 0.1, 4, r, x, 0.27, 0.1)); g.add(sph(0.03, M('#111'), x, 0.33, 0.1, 5, 4)); });
    [-1, 1].forEach(sg => { const cl = sph(0.08, r, sg * 0.3, 0.17, 0.12, 6, 5); cl.scale.set(1, 0.7, 1.2); g.add(cl); for (let k = 0; k < 3; k++) { const l = cyl(0.015, 0.015, 0.2, 4, r, sg * 0.25, 0.08, -0.08 + k * 0.08); l.rotation.z = sg * 1.0; g.add(l); } });
    g.add(sph(0.35, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.15, 0, 6, 4));
    return g;
  }
  function gull() {
    const g = new THREE.Group(), w = M('#f7f7f5');
    const b = sph(0.14, w, 0, 0, 0, 8, 6); b.scale.set(0.8, 0.8, 1.7); g.add(b);
    g.add(sph(0.09, w, 0, 0.08, 0.22, 8, 6)); g.add(cone(0.03, 0.12, 4, M('#f2b134'), 0, 0.06, 0.34)).rotation.x = Math.PI / 2;
    const pl = new THREE.Group(), pr = new THREE.Group();
    pl.add(box(0.55, 0.03, 0.18, w, -0.28, 0, 0), box(0.16, 0.035, 0.14, M('#555b66'), -0.6, 0, 0));
    pr.add(box(0.55, 0.03, 0.18, w, 0.28, 0, 0), box(0.16, 0.035, 0.14, M('#555b66'), 0.6, 0, 0));
    g.add(pl, pr); g.userData.wing = { pl, pr };
    return g;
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
  const ANIM_SPOTS = [
    ['rabbit', 'island-01', -2.0, 0.62], ['rabbit', 'center', 3.0 - worldNodes.center.facing, 0.73],
    ['squirrel', 'island-03', 1.2, 0.6], ['squirrel', 'center', 3.6 - worldNodes.center.facing, 0.66],
    ['butterfly', 'island-01', -2.0, 0.62], ['butterfly', 'center', 3.0 - worldNodes.center.facing, 0.73], ['butterfly', 'island-03', -1.9, 0.72], ['butterfly', 'island-02', -2.0, 0.7],
    ['duck', 'island-02', 2.2, 1.34], ['duck', 'island-03', -2.4, 1.34], ['duck', 'center', 0.9, 1.3],
    ['chick', 'center', 1.57 - worldNodes.center.facing + 0.5, 0.42], ['chick', 'island-04', Math.PI + 0.3, 0.42],
    ['pig', 'island-02', Math.PI + 1.0, 0.58],
    ['panda', 'island-04', 1.2, 0.56],
    ['crab', 'island-01', Math.PI - 0.6, 1.14], ['crab', 'island-04', Math.PI + 0.7, 1.14], ['crab', 'center', 2.2, 1.12]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    if (kind === 'rabbit') m = rabbit();
    else if (kind === 'squirrel') m = squirrel();
    else if (kind === 'butterfly') { m = butterfly(['#ff9a3c', '#7ad0ff', '#ffd84a', '#ff6f91'][k % 4]); spec.night = 'hide'; }
    else if (kind === 'duck') { m = duck(); spec.rr = Math.hypot(cx, cz); spec.ang0 = Math.atan2(cz, cx); }
    else if (kind === 'chick') m = chickLine();
    else if (kind === 'pig') m = pig();
    else if (kind === 'panda') { m = panda(); spec.zy = 1.5; }
    else if (kind === 'crab') { m = crab(); spec.rr = Math.hypot(cx, cz); spec.ang0 = Math.atan2(cz, cx); }
    m.position.set(cx, SURF, cz);
    addAnimal(kind, m, host, spec);
  });
  // 海鷗：V 字隊形飛行的鳥群（夜晚隱藏）＋一隻停在碼頭樁上
  const flocks = MOBILE ? 2 : 3;
  for (let f = 0; f < flocks; f++) {
    const g = new THREE.Group(), birds = [];
    for (let k = 0; k < 5; k++) { const b = gull(); const row = Math.ceil(k / 2), side = k === 0 ? 0 : (k % 2 ? -1 : 1); b.position.set(side * row * 0.9, 0, -row * 0.8); g.add(b); birds.push(b); }
    g.add(sph(1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, -0.8, 6, 4));
    addAnimal('seagull', g, 'sky', { flock: true, birds, rad: 24 + f * 9, y: 14 + f * 2.5, spd: 0.07 + f * 0.015, dir: f % 2 ? 1 : -1, night: 'hide', ph: f * 2.1 });
  }
  {
    const n = worldNodes['island-02'], a = n.facing + Math.PI, [x, z] = polar(a, n.R * 0.92);
    const g = gull(); g.position.set(x + Math.cos(a) * 2.6 + Math.cos(a + Math.PI / 2) * 0.55, SURF + 0.45, z + Math.sin(a) * 2.6 + Math.sin(a + Math.PI / 2) * 0.55);
    g.userData.wing.pl.rotation.z = -0.9; g.userData.wing.pr.rotation.z = 0.9; g.rotation.y = -a;
    g.add(sph(0.4, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, 0, 6, 4));
    addAnimal('seagull', g, 'island-02', { perch: true, zy: 0.5 });
  }

  /* ---------- 天空：烏雲、閃電、雨、帆船、螢火蟲 ---------- */
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#7d7f86', flatShading: true, roughness: 1, transparent: true, opacity: 0.9, depthWrite: false });
  const cloudMat2 = new THREE.MeshStandardMaterial({ color: '#a9abb1', flatShading: true, roughness: 1, transparent: true, opacity: 0.88, depthWrite: false });
  const clouds = [], cr = rng(7);
  function cloud(x, y, z, s, mat) {
    const g = new THREE.Group(), n = 6 + Math.floor(cr() * 3);
    for (let j = 0; j < n; j++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry((2.2 + cr() * 1.6) * s, 1), j % 3 ? cloudMat2 : cloudMat); c.position.set((j * 1.9 - n) * s, (j % 3 ? 0.6 : -0.3) * s + cr() * 0.6 * s, (cr() - 0.5) * 2.6 * s); c.scale.y = 0.5; g.add(c); }
    g.position.set(x, y, z); scene.add(g); return g;
  }
  for (let k = 0; k < (MOBILE ? 8 : 11); k++) { const a = (k / 11) * TAU + cr() * 0.4, d = 75 + cr() * 50; clouds.push({ g: cloud(Math.cos(a) * d, 30 + cr() * 10, Math.sin(a) * d, 1.0 + cr() * 0.7), a, d, v: 0.004 + cr() * 0.005 }); }
  const cineClouds = [];
  for (let k = 0; k < 12; k++) { const a = -Math.PI + (k / 12) * 1.4 - 0.2, d = 120 + cr() * 60; cineClouds.push(cloud(Math.sin(a) * d, 58 + cr() * 22, Math.cos(a) * d, 3.0)); }
  // 閃電
  const boltMat = new THREE.MeshBasicMaterial({ color: '#eaf3ff', fog: false, transparent: true, opacity: 1 });
  let bolt = null, flash = 0, nextBolt = 4;
  function strike(toRod) {
    if (bolt) { scene.remove(bolt); bolt = null; }
    let from, to;
    if (toRod && rodTop) { to = new THREE.Vector3(); rodTop.getWorldPosition(to); from = to.clone().add(new THREE.Vector3(8, 26, -6)); }
    else { const c = clouds[Math.floor(Math.random() * clouds.length)].g.position; from = c.clone(); to = new THREE.Vector3(c.x * 0.85, SEA, c.z * 0.85); }
    bolt = zigzag(from, to, 9, 3.5, toRod ? 0.09 : 0.22, boltMat);
    const br = zigzag(from.clone().lerp(to, 0.35), from.clone().lerp(to, 0.6).add(new THREE.Vector3(4, 0, 2)), 4, 2, toRod ? 0.05 : 0.12, boltMat); bolt.add(br);
    scene.add(bolt); flash = 1;
    bolt.userData.life = 0.32;
  }
  // 雨
  const RN = MOBILE ? 320 : 600, rainGeo = new THREE.BufferGeometry(), rainArr = new Float32Array(RN * 6), rainV = [];
  for (let k = 0; k < RN; k++) { const x = (Math.random() - 0.5) * 90, y = Math.random() * 34, z = (Math.random() - 0.5) * 90; rainArr.set([x, y, z, x + 0.12, y - 0.7, z + 0.05], k * 6); rainV.push(16 + Math.random() * 8); }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainArr, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: '#c9d8e6', transparent: true, opacity: 0.3, depthWrite: false });
  const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; scene.add(rain);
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
  const ffMat = new THREE.PointsMaterial({ color: '#fff08a', size: 0.24, transparent: true, opacity: 0, depthWrite: false });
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
      tv.set(n.pos.x, (P.id === 'center' ? 12.8 : 8.2), n.pos.z).project(camera);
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
  let bgHex = '#fbefe3';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.35, 0.75, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.0, 1.15, n);
    hemi.color.set('#e6f0ff').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#8e98d8'), n);
    hemi.groundColor.set('#7a6a5e').lerp(new THREE.Color('#4a3a4e'), n);
    const ang = clamp((h - 6) / 12, 0, 1) * Math.PI;
    const spv = new THREE.Vector3(Math.cos(ang) * -50, Math.max(Math.sin(ang) * 42 + 8, 20), 26);
    const hn = h < 6 ? h + 24 : h, ang2 = clamp((hn - 18) / 12, 0, 1) * Math.PI;
    const mpv = new THREE.Vector3(Math.cos(ang2) * -50, Math.max(Math.sin(ang2) * 42 + 8, 20), 26);
    sun.position.copy(n > 0.5 ? mpv : spv);
    sunBall.position.copy(spv).multiplyScalar(6.5); moonBall.position.copy(mpv).multiplyScalar(6.5);
    sunHalo.position.copy(sunBall.position); moonHalo.position.copy(moonBall.position);
    sunBall.visible = sunHalo.visible = n < 0.8 && h >= 5.5 && h <= 19; moonBall.visible = moonHalo.visible = n > 0.3;
    starMat.opacity = clamp((n - 0.3) * 1.4, 0, 0.9);
    cloudMat.color.set('#7d7f86').lerp(new THREE.Color('#8a6a66'), w * 0.5).lerp(new THREE.Color('#2e2f3c'), n);
    cloudMat2.color.set('#a9abb1').lerp(new THREE.Color('#c08a7a'), w * 0.5).lerp(new THREE.Color('#3e3f50'), n);
    smokeMat.color.set('#8b8582').lerp(new THREE.Color('#5a4040'), n);
    sea.material.color.set('#2f6f7e').lerp(new THREE.Color('#8a6070'), w * 0.45).lerp(new THREE.Color('#1c2a44'), n * n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    lavaMats.forEach(o => { o.m.emissiveIntensity = o.base * (1 + n * 0.8); });
    pointLights.forEach(p => { if (p !== sparkLight) p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    if (landmarks['island-03'].userData.beamMat) landmarks['island-03'].userData.beamMat.opacity = 0.14 * n;
    applyFog();
    clockHands.forEach(c => { c.hp.rotation.z = -((h % 12) / 12) * TAU; c.mp.rotation.z = -((h % 1)) * TAU; });
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#141020'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#7f9fc0').lerp(new THREE.Color('#b06a5a'), w * 0.7).lerp(new THREE.Color('#110c1c'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#5a4a52'), 0.62);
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
    cinema = { t: 0, dur: motion ? 5.6 * scale : 0.01, onEnd, bolts: [0.1, 0.55] };
  }
  function stepCinema(dt) {
    const c = cinema; c.t += dt;
    const k = clamp(c.t / c.dur, 0, 1);
    if (k > 0.18) container.classList.remove('dof');
    if (c.bolts.length && k > c.bolts[0] && motion) { c.bolts.shift(); strike(c.bolts.length === 0); }
    const o = overview(), fR = Math.hypot(o.pos.x, o.pos.z - 3), fH = o.pos.y;
    const th = -Math.PI * (1 - ease(k));
    let R, H;
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過火山與雷雨雲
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
    rainGeo.setDrawRange(0, (low ? Math.floor(RN / 3) : RN) * 2);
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

    // 動物（夜晚休息：停下來、冒 💤；蝴蝶和飛行的海鷗躲起來）
    animals.forEach(a => {
      const m = a.m, sleep = night && !a.night;
      if (a.night === 'hide') { m.visible = !night; if (night) return; }
      a.zz.visible = sleep && !a.flock;
      const t = sleep ? 0 : tm * (a.spd || 0.5) + a.ph;
      if (sleep && a.slept) return;
      a.slept = sleep;
      switch (a.kind) {
        case 'rabbit': { const ang = t * 0.5 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 1.0, SURF + (sleep ? 0 : Math.abs(Math.sin(t * 5)) * 0.25 * (motion ? 1 : 0)), a.cz + Math.sin(ang) * 1.0); m.rotation.y = -ang; break; }
        case 'squirrel': { const run = Math.sin(t * 0.7) > -0.2; const ang = (run ? t : Math.floor(t)) * 0.8 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 1.1, SURF + (run && !sleep ? Math.abs(Math.sin(t * 9)) * 0.08 : 0), a.cz + Math.sin(ang) * 1.1); m.rotation.y = -ang; m.userData.tail.rotation.x = Math.sin(t * 4) * 0.25; break; }
        case 'duck': { const ang = t * 0.12 + a.ang0; m.position.set(Math.cos(ang) * a.rr, SEA + 0.02 + Math.sin(t * 3) * 0.03, Math.sin(ang) * a.rr); m.rotation.y = -ang + Math.PI; break; }
        case 'butterfly': { m.position.set(a.cx + Math.cos(t * 0.9 + a.ang0) * 1.1, SURF + 0.9 + Math.sin(t * 2.1) * 0.35, a.cz + Math.sin(t * 0.7 + a.ang0) * 1.1); m.rotation.y = t * 0.9; const f = motion ? Math.sin(time * 18 + a.ph) * 0.9 : 0.3; m.userData.w.L.rotation.z = f; m.userData.w.R.rotation.z = -f; break; }
        case 'chick': { const ang = t * 0.4 + a.ang0; m.position.set(a.cx, SURF, a.cz); m.userData.kids.forEach((c, k) => { const b = ang - k * 0.55; c.position.set(Math.cos(b) * 0.9, sleep ? 0 : Math.abs(Math.sin(t * 8 + k)) * 0.05, Math.sin(b) * 0.9); c.rotation.y = -b; }); break; }
        case 'pig': { m.position.set(a.cx + Math.sin(t * 0.3) * 0.5, SURF, a.cz + Math.cos(t * 0.23) * 0.4); m.rotation.y = Math.sin(t * 0.3) * 1.5 + a.ang0; m.rotation.z = sleep ? 1.2 : Math.sin(t * 2) * 0.05; break; }
        case 'panda': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = a.ang0 + Math.sin(t * 0.15) * 0.6; m.userData.head.rotation.x = sleep ? 0.5 : Math.sin(t * 3) * 0.12; break; }
        case 'crab': { const ang = a.ang0 + Math.sin(t * 0.45) * 0.35; m.position.set(Math.cos(ang) * a.rr, SEA + 0.2, Math.sin(ang) * a.rr); m.rotation.y = -ang; break; }
        case 'seagull': {
          if (a.perch) { m.rotation.x = sleep ? 0.35 : 0; break; }
          const tt = tm * a.spd * a.dir + a.ph; m.position.set(Math.cos(tt) * a.rad, a.y + Math.sin(tt * 3) * 0.5, Math.sin(tt) * a.rad + 3);
          m.rotation.y = -tt + (a.dir > 0 ? Math.PI : 0);
          a.birds.forEach((b, k) => { const f = Math.sin(time * 7 * (motion ? 1 : 0) + k * 0.7) * 0.5; b.userData.wing.pl.rotation.z = f; b.userData.wing.pr.rotation.z = -f; });
          break;
        }
      }
    });

    // 撿得到的東西：上下浮動
    pickups.forEach(o => { if (o.s.visible) { o.s.position.y = o.base + Math.sin(tm * 2.4 + o.ph) * 0.12; o.ring.material.opacity = 0.5 + Math.sin(time * 3 + o.ph) * 0.3; } });
    if ((frames & 63) === 0) hooks.syncPickups && hooks.syncPickups();

    // 天空、閃電、雨、海
    clouds.forEach(c => { c.a += c.v * dt * motion; c.g.position.x = Math.cos(c.a) * c.d; c.g.position.z = Math.sin(c.a) * c.d; c.g.rotation.y = -c.a; c.g.visible = cinema || camera.position.distanceTo(c.g.position) > 70; });
    boats.forEach(b => { const t = tm * b.spd + b.ph; b.g.position.set(Math.cos(t) * b.rad, SEA + 0.3 + Math.sin(tm * 1.5 + b.ph) * 0.15, Math.sin(t) * b.rad); b.g.rotation.y = -t; b.g.rotation.z = Math.sin(tm * 1.3 + b.ph) * 0.05; });
    foams.forEach(f => { const s = 1 + Math.sin(tm * 0.8 + f.ph) * 0.025; f.m.scale.set(s, s, 1); f.m.material.opacity = (0.28 + Math.sin(tm * 0.8 + f.ph) * 0.1) * (1 - curN * 0.6); });
    puffs.forEach(p => {
      p.t += dt * 0.05 * (motion || 0);
      if (p.t > 1) p.t -= 1;
      const v = p.v, u = p.t;
      p.p.position.set(v.x + p.sx * 6 + u * 22, v.y + u * 38, v.z + p.sz * 6 - u * 4);
      p.p.scale.setScalar(4 + u * 12); p.p.visible = !low || (puffs.indexOf(p) % 2 === 0);
    });
    smokeMat.opacity = 0.7;
    if (motion && !cinema && time > nextBolt) { strike(Math.random() < 0.35); nextBolt = time + 7 + Math.random() * 8; }
    if (bolt) {
      bolt.userData.life -= dt; boltMat.opacity = Math.random() > 0.3 ? 1 : 0.2;
      if (bolt.userData.life <= 0) { scene.remove(bolt); bolt = null; }
    }
    if (flash > 0) { flash = Math.max(0, flash - dt * 3.2); }
    hemi.intensity = lerp(1.0, 1.15, curN) + (motion ? flash * (Math.sin(time * 60) > 0 ? 1.3 : 0.5) : 0);
    rain.visible = motion > 0;
    if (motion) {
      const a = rainGeo.attributes.position.array, n = low ? Math.floor(RN / 3) : RN;
      for (let k = 0; k < n; k++) { const i = k * 6, d = rainV[k] * dt; a[i + 1] -= d; a[i + 4] -= d; if (a[i + 4] < SEA) { a[i + 1] = 34; a[i + 4] = 33.3; } }
      rainGeo.attributes.position.needsUpdate = true;
      rain.position.set(camera.position.x * 0.6, 0, camera.position.z * 0.6);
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
    setReduced(b) { motion = b ? 0 : 1; if (b && bolt) { scene.remove(bolt); bolt = null; flash = 0; } },
    startCinema, skipCinema, skipAnim, enterWalk, exitWalk,
    setPad(dir, on) { walk.pad[dir] = on; },
    interactNear, strike,
    get heroOn() { return !!hero; },
    get heroIsland() { return heroIsland; },
    get walking() { return walking; },
    get busy() { return !!(cinema || camAnim); },
    get cinemaActive() { return !!cinema; },
    debug: { camera, scene, renderer, controls, worldNodes, peopleGroups, pickups, animals, walkable, hero: () => hero, heroMove, info: () => renderer.info, screenOf, screenOfPoint }
  };
}
