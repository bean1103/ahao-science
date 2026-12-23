// 3D 紅岩峽谷群島（Three.js r160）：島、地標、橋、居民、動物、冒險者、天空與海、熱氣球與風沙、瀑布水霧、日夜燈光、運鏡、地面漫遊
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
  scene.background = new THREE.Color('#f8ead6');
  scene.fog = new THREE.Fog('#f8ead6', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#8fb0cf') }, hor: { value: new THREE.Color('#f8ead6') } };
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

  /* ---------- 遠景：一層一層的平頂紅岩台地 ---------- */
  const VOLC = new THREE.Vector3(-34, 0, -175);
  const STRATA = ['#a8472a', '#d07a44', '#e9b173', '#b9562f', '#efc78f', '#c4683a', '#8f3b25'];
  const mist = haloTex('rgba(255,255,255,0.75)', 'rgba(255,255,255,0)');
  const steams = [];
  function steam(g, x, y, z, n, size, rise) {      // 瀑布的水霧：往上飄、慢慢變大變淡
    for (let k = 0; k < n; k++) {
      const m = new THREE.SpriteMaterial({ map: mist, transparent: true, depthWrite: false, opacity: 0.3 });
      const sp2 = new THREE.Sprite(m); sp2.raycast = () => {}; g.add(sp2);
      steams.push({ sp: sp2, m, x, y, z, t: k / n, size, rise, dx: (Math.random() - 0.5) * size, dz: (Math.random() - 0.5) * size });
    }
  }
  const poolMat = new THREE.MeshStandardMaterial({ color: '#38b3bd', emissive: '#1a7f8c', emissiveIntensity: 0.2, roughness: 0.15, flatShading: true });
  glowMats.push({ m: poolMat, max: 0.5, base: 0.2 });
  const fallMat = new THREE.MeshStandardMaterial({ color: '#8fdcec', emissive: '#3fa9c4', emissiveIntensity: 0.25, roughness: 0.25, transparent: true, opacity: 0.86, flatShading: true });
  glowMats.push({ m: fallMat, max: 0.55, base: 0.25 });
  function mesa(x, z, r0, H, seed) {
    const g = new THREE.Group(), r = rng(seed), off = Math.floor(r() * 7); g.position.set(x, SEA - 1, z);
    const N = 9, jag = []; for (let j = 0; j <= 14; j++) jag.push(0.84 + r() * 0.3); jag[14] = jag[0];
    let y = 0;
    for (let k = 0; k < N; k++) {
      const u = k / N, h = H / N * (k % 2 ? 0.8 : 1.2), slope = u < 0.34 ? lerp(1.5, 1.02, u / 0.34) : lerp(1.0, 0.9, u), nx = u + 1 / N, s2 = nx < 0.34 ? lerp(1.5, 1.02, nx / 0.34) : lerp(1.0, 0.9, nx);
      const geo = new THREE.CylinderGeometry(r0 * s2 * (k % 2 ? 0.97 : 1), r0 * slope, h, 14, 1), a = geo.attributes.position;
      for (let i = 0; i < a.count; i++) { const an = Math.atan2(a.getZ(i), a.getX(i)), j = jag[Math.round((an + Math.PI) / TAU * 14)]; a.setX(i, a.getX(i) * j); a.setZ(i, a.getZ(i) * j); }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, M(STRATA[(k + off) % 7])); m.position.y = y + h / 2; m.receiveShadow = false; g.add(m); y += h;
    }
    scene.add(g); return g;
  }
  mesa(VOLC.x, VOLC.z, 40, 42, 91);
  mesa(24, -190, 17, 34, 96);
  hiOnly.push(mesa(118, -150, 26, 28, 92), mesa(66, -215, 34, 36, 93), mesa(-130, -140, 26, 30, 94));
  // 遠方台地剪影
  const silMat = new THREE.MeshBasicMaterial({ color: '#d9a27e', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes);
  { const r = rng(17); for (let k = 0; k < 22; k++) { const a = (k / 22) * TAU + r() * 0.2, d = 195 + r() * 40; if (Math.abs(a - 4.5) < 0.35) continue; const h = 9 + r() * 22, w = 8 + r() * 16; const m = cyl(w, w * 1.35, h, 7, silMat, Math.cos(a) * d, SEA + h / 2 - 1, Math.sin(a) * d); m.castShadow = false; m.receiveShadow = false; silhouettes.add(m); } }
  hiOnly.push(silhouettes);
  /* ---------- 海與浪花 ---------- */
  const seaGeo = new THREE.PlaneGeometry(560, 560, 64, 64);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#2f9aa3', flatShading: true, roughness: 0.3, metalness: 0.1 }));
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

  /* ---------- 島的底座：一層一層的紅岩，上面是沙地和草 ---------- */
  function buildIsland(R, seed, lushSide) {
    const g = new THREE.Group(), r = rng(seed), off = Math.floor(r() * 7);
    // 峽谷岩壁：每一層顏色和寬度都不同（差異侵蝕）
    for (let k = 0; k < 6; k++) { const w = R * (1.1 - k * 0.018 + (k % 2 ? 0.035 : -0.02)); const c = cyl(w, w * 1.015, 0.62, 15, M(STRATA[(k + off) % 7]), 0, -3.0 + k * 0.6, 0); c.rotation.y = k * 0.4; g.add(c); }
    // 岸邊的石柱與石塊
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * TAU + r() * 0.3, d = R * (1.1 + r() * 0.08), h = 0.7 + r() * 0.9, [x, z] = polar(a, d);
      const c = cyl(0.3 + r() * 0.3, 0.5 + r() * 0.35, h, 6, M(STRATA[k % 7]), x, SEA + h / 2 - 0.2, z); c.rotation.y = r() * 3; g.add(c);
      if (k % 2) { const t = cyl(0.36 + r() * 0.2, 0.32 + r() * 0.2, 0.16, 6, M(STRATA[(k + 2) % 7]), x, SEA + h - 0.14, z); g.add(t); }
    }
    g.add(cyl(R * 1.22, R * 1.34, 0.9, 22, M('#efd3a0'), 0, SEA + 0.02, 0, false));    // 沙灘
    for (let k = 0; k < 12; k++) { const [x, z] = polar(r() * 6.28, R * (1.17 + r() * 0.08)); const p = ico(0.1 + r() * 0.14, M(['#b8a38c', '#8d7a68', '#d9c4a8'][k % 3]), x, SEA + 0.5, z, 1); p.scale.y = 0.6; g.add(p); }   // 鵝卵石
    g.add(cyl(R, R * 1.03, 0.42, 28, M('#cf7f49'), 0, 0.14, 0));
    g.add(cyl(R * 0.97, R * 1.0, 0.16, 28, M('#e3a668'), 0, 0.43, 0));
    g.add(cyl(R * 0.8, R * 0.83, 0.04, 26, M('#eebf84'), 0, SURF - 0.01, 0, false));
    // 水邊長出來的草地
    for (let k = 0; k < 5; k++) {
      const [x, z] = polar(lushSide + (r() - 0.5) * 1.3, R * (0.66 + r() * 0.2));
      const p = cyl(0.8 + r() * 0.8, 0.9 + r() * 0.8, 0.05, 9, M(k % 2 ? '#8fae55' : '#a9bd68'), x, SURF + 0.005, z, false); p.rotation.y = r() * 3; g.add(p);
    }
    // 小石頭、乾草叢
    for (let k = 0; k < 16; k++) { const [x, z] = polar(r() * 6.28, R * (0.84 + r() * 0.12)); const c = ico(0.1 + r() * 0.2, M(STRATA[Math.floor(r() * 7)]), x, SURF + 0.05, z); c.rotation.set(r(), r(), r()); g.add(c); }
    for (let k = 0; k < 13; k++) {
      const [x, z] = polar(r() * 6.28, R * (0.8 + r() * 0.16)), col = M(r() > 0.45 ? '#d3b04f' : '#8fa04a');
      for (let j = 0; j < 4; j++) { const t = cone(0.035, 0.3 + r() * 0.22, 4, col, x + (j - 1.5) * 0.05, SURF + 0.15, z + (r() - 0.5) * 0.1); t.rotation.z = (j - 1.5) * -0.28; g.add(t); }
    }
    const foam = mesh(new THREE.RingGeometry(R * 1.25, R * 1.4, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }), 0, SEA + 0.4, 0, false);
    foam.rotation.x = -Math.PI / 2; g.add(foam); foams.push({ m: foam, ph: r() * 6 });
    return { g, r };
  }
  function spring(g, x, y, z, rad, r) {          // 石頭圍起來的湧泉，旁邊長蘆葦
    g.add(cyl(rad, rad, 0.08, 18, poolMat, x, y + 0.06, z, false));
    const c = Math.max(7, Math.round(rad * 9));
    for (let k = 0; k < c; k++) { const [dx, dz] = polar((k / c) * TAU, rad * 1.08); const st = ico(0.18 + r() * 0.12 + rad * 0.05, M(STRATA[k % 7]), x + dx, y + 0.08, z + dz); st.rotation.set(r() * 3, r() * 3, 0); st.scale.y = 0.7; g.add(st); }
    for (let k = 0; k < 6; k++) { const [dx, dz] = polar(0.4 + k * 0.16, rad * (1.2 + (k % 2) * 0.12)); const h = 0.6 + r() * 0.4; g.add(cyl(0.02, 0.025, h, 4, M('#6f8f3c'), x + dx, y + h / 2, z + dz)); g.add(cyl(0.05, 0.05, 0.2, 6, M('#8a5a33'), x + dx, y + h, z + dz)); }
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#c9a27a'), s2 = M('#b3835a');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = cyl(0.36, 0.38, 0.06, 7, k % 2 ? s1 : s2, x, SURF + 0.03, z); s.rotation.y = k; s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = cyl(0.34, 0.36, 0.06, 7, s1, x, SURF + 0.03, z); s.castShadow = false; g.add(s); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#8f5f38'), n = 7, rr = R * 0.88;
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
  function mineCart(g, x, z, rot) {     // 裝滿礦石的礦車
    const q = grp(x, z, rot), iron = M('#5a5a62');
    [-0.28, 0.28].forEach(pz => q.add(box(2.4, 0.06, 0.07, iron, 0, 0.05, pz))); for (let k = 0; k < 6; k++) q.add(box(0.12, 0.04, 0.9, M('#7a5230'), -1 + k * 0.4, 0.02, 0));
    [[-0.38, 0.32], [0.38, 0.32], [-0.38, -0.32], [0.38, -0.32]].forEach(([px, pz]) => { const w = cyl(0.14, 0.14, 0.07, 10, iron, px, 0.2, pz); w.rotation.x = Math.PI / 2; q.add(w); });
    q.add(box(1.15, 0.5, 0.62, M('#8a4a2c'), 0, 0.55, 0)); q.add(box(1.25, 0.07, 0.72, iron, 0, 0.8, 0));
    [['#9a6ad0', -0.32, 0.05], ['#e9b173', 0, -0.08], ['#4aa7c4', 0.3, 0.06], ['#d8d4cc', 0.1, 0.16]].forEach(([c, px, pz], k) => { const o = ico(0.2, k % 2 ? M(c) : glowMat(c, 1.2, 0.12), px, 0.9, pz); o.rotation.set(k, k * 2, 0); q.add(o); });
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
    q.add(box(0.9, 0.36, 0.06, M(col), 0, 1.0, 0.04));
    g.add(q);
  }
  function lamp(g, x, z, withLight) {
    g.add(cyl(0.05, 0.07, 1.9, 6, M('#30323e'), x, SURF + 0.95, z));
    g.add(cone(0.22, 0.2, 6, M('#30323e'), x, SURF + 2.15, z));
    g.add(sph(0.16, glowMat('#ffe9a0', 2.4, 0.2), x, SURF + 1.98, z, 8, 6));
    if (withLight && pointLights.length < 4) { const pl = new THREE.PointLight('#ffd98a', 0, 16, 1.6); pl.position.set(x, SURF + 2.1, z); g.add(pl); pointLights.push(pl); }
  }
  function tree(g, x, z, s) {      // 巨人柱仙人掌
    const q = grp(x, z, x * 3), c = M('#5f8f4a'), d = M('#4c7a3c');
    const pil = (px, y0, h, r) => { q.add(cyl(r * s, r * 1.05 * s, h * s, 9, c, px * s, (y0 + h / 2) * s, 0)); q.add(sph(r * s, c, px * s, (y0 + h) * s, 0, 9, 6)); };
    pil(0, 0, 2.3, 0.26);
    [[-1, 0.95, 0.75], [1, 1.25, 0.6]].forEach(([sg, y, h]) => { const b = cyl(0.15 * s, 0.15 * s, 0.5 * s, 8, d, sg * 0.36 * s, y * s, 0); b.rotation.z = Math.PI / 2; q.add(b); q.add(sph(0.16 * s, c, sg * 0.6 * s, y * s, 0, 8, 6)); pil(sg * 0.6, y, h, 0.16); });
    [[0, 2.6], [-0.6, 1.9], [0.6, 2.05]].forEach(([px, y], k) => q.add(ico(0.1 * s, M(k ? '#f7a6c0' : '#ff6f7a'), px * s, y * s, 0, 1)));
    g.add(q);
  }
  function plum(g, x, z, s) {      // 河邊的金黃色三角楊
    const q = grp(x, z, 0), w = M('#8f7a62');
    q.add(cyl(0.1 * s, 0.17 * s, 1.4 * s, 6, w, 0, 0.7 * s, 0));
    [[0.35, 1.35, 0, -0.8], [-0.32, 1.4, 0.1, 0.7]].forEach(([bx, by, bz, rz]) => { const b = cyl(0.04 * s, 0.07 * s, 0.9 * s, 5, w, bx * s, by * s, bz * s); b.rotation.z = rz; q.add(b); });
    [[0, 2.0, 0, 0.66, '#eab73a'], [0.65, 1.7, 0.15, 0.48, '#f2cb57'], [-0.6, 1.75, 0.1, 0.5, '#dca22c'], [0.1, 2.5, -0.1, 0.46, '#f6d873']].forEach(([px, py, pz, r, c]) => q.add(ico(r * s, M(c), px * s, py * s, pz * s, 1)));
    g.add(q); return q;
  }
  function crystals(g, x, z, n, r) {  // 露出地面的紫水晶叢
    for (let k = 0; k < n; k++) { const h = 0.7 + r() * 1.5, w = 0.13 + r() * 0.13, q = new THREE.Group(), m = [M('#a77be0', { roughness: 0.15 }), glowMat('#c79cf5', 1.1, 0.15), M('#e6d6fb', { roughness: 0.15 })][k % 3]; q.add(cyl(w, w, h, 6, m, 0, h / 2, 0)); q.add(cone(w, w * 2, 6, m, 0, h + w, 0)); q.position.set(x + (r() - 0.5) * 1.3, SURF - 0.1, z + (r() - 0.5) * 1.3); q.rotation.set((r() - 0.5) * 0.7, r() * 3, (r() - 0.5) * 0.7); g.add(q); }
  }
  function windmill(g, x, z, rot) {     // 風力抽水機：把地下水抽上來
    const q = grp(x, z, rot), st = M('#6b6f78');
    [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(([px, pz]) => q.add(beam(new THREE.Vector3(px, 0, pz), new THREE.Vector3(px * 0.2, 3.3, pz * 0.2), 0.045, st)));
    [0.9, 1.8, 2.6].forEach(y => { const w = lerp(1.0, 0.2, y / 3.3) + 0.06; q.add(box(w, 0.05, 0.05, st, 0, y, w / 2), box(w, 0.05, 0.05, st, 0, y, -w / 2), box(0.05, 0.05, w, st, w / 2, y, 0), box(0.05, 0.05, w, st, -w / 2, y, 0)); });
    q.add(box(0.05, 0.5, 0.9, M('#c9502c'), 0, 3.4, -0.75)); q.add(box(0.06, 0.06, 1.0, st, 0, 3.4, -0.2));
    const rotor = new THREE.Group(); rotor.position.set(0, 3.4, 0.35);
    for (let k = 0; k < 12; k++) { const pv = new THREE.Group(); pv.rotation.z = k * TAU / 12; const b = box(0.22, 0.62, 0.03, M(k % 2 ? '#f1ead9' : '#dcd2ba'), 0, 0.55, 0); b.rotation.y = 0.5; pv.add(b); rotor.add(pv); }
    rotor.add(sph(0.13, st, 0, 0, 0.05)); q.add(rotor);
    q.add(cyl(0.04, 0.04, 3.2, 5, st, 0, 1.6, 0)); q.add(cyl(0.6, 0.65, 0.5, 12, M('#9a6b3f'), 1.1, 0.25, 0.3)); q.add(cyl(0.54, 0.54, 0.04, 12, poolMat, 1.1, 0.5, 0.3)); q.add(box(0.9, 0.08, 0.08, st, 0.5, 0.75, 0.15));
    g.add(q);
    anims.push((t, dt) => { rotor.rotation.z += dt * 1.6 * motion; });
    return q;
  }
  function rockGarden(g, x, z, r, rad) {      // 疊石頭＋沙漠小花
    const q = grp(x, z, r() * 6.28); g.add(q);
    q.add(cyl(rad + 0.2, rad + 0.3, 0.05, 12, M('#f3d3a0'), 0, 0.02, 0, false));
    [[0.5, 0.2, '#a8472a'], [0.4, 0.52, '#e9b173'], [0.31, 0.79, '#8d7a68'], [0.23, 1.01, '#d07a44'], [0.15, 1.18, '#efe0c8']].forEach(([w, y, c], k) => { const st = sph(w, M(c), Math.sin(k * 2) * 0.05, y, 0, 9, 6); st.scale.y = 0.45; q.add(st); });
    const cols = ['#ff7f5c', '#f2c13c', '#ffffff', '#d86ab0'];
    for (let k = 0; k < 14; k++) { const [dx, dz] = polar(r() * 6.28, 0.65 + r() * (rad - 0.5)); q.add(cyl(0.012, 0.012, 0.16, 4, M('#6f8f3c'), dx, 0.1, dz, false)); q.add(cone(0.07, 0.1, 5, M(cols[k % 4]), dx, 0.21, dz)); }
  }
  function cottage(g, x, z, rot, wall, roof) {     // 平屋頂土磚屋
    const q = grp(x, z, rot), w = M('#d99a62'), w2 = M('#c98450');
    q.add(box(1.6, 1.15, 1.25, w, 0, 0.57, 0)); q.add(box(1.0, 0.75, 0.95, w2, -0.25, 1.5, -0.1)); q.add(box(1.7, 0.12, 1.35, w2, 0, 1.18, 0)); q.add(box(1.1, 0.1, 1.05, w, -0.25, 1.9, -0.1));
    for (let k = 0; k < 4; k++) { const b = cyl(0.045, 0.045, 0.3, 6, M('#6b4a2f'), -0.6 + k * 0.4, 1.0, 0.7); b.rotation.x = Math.PI / 2; q.add(b); }
    q.add(box(0.36, 0.65, 0.05, M(roof), 0, 0.32, 0.63));
    q.add(box(0.3, 0.3, 0.05, glowMat('#ffd98a', 2.2, 0.08), -0.5, 0.65, 0.63)); q.add(box(0.3, 0.3, 0.05, glowMat('#ffd98a', 2.2, 0.08), 0.5, 0.65, 0.63)); q.add(box(0.26, 0.26, 0.05, glowMat('#ffd98a', 2.2, 0.08), -0.25, 1.5, 0.38));
    q.add(beam(new THREE.Vector3(0.45, 0, 0.95), new THREE.Vector3(0.45, 1.35, 0.72), 0.03, M('#6b4a2f')), beam(new THREE.Vector3(0.72, 0, 0.95), new THREE.Vector3(0.72, 1.35, 0.72), 0.03, M('#6b4a2f')));
    g.add(q); return q;
  }
  function camp(g, x, z, rot) {     // 地質調查隊的帳篷
    const q = grp(x, z, rot), cv = M('#e8dcc0', { side: THREE.DoubleSide }), or = M('#d9682f', { side: THREE.DoubleSide });
    [-1, 1].forEach(sg => { const p = box(1.35, 0.05, 2.2, sg > 0 ? or : cv, sg * 0.46, 0.62, 0); p.rotation.z = sg * -0.95; q.add(p); });
    q.add(cyl(0.035, 0.035, 1.25, 5, M('#6b4a2f'), 0, 0.62, 1.05)); q.add(cyl(0.035, 0.035, 1.25, 5, M('#6b4a2f'), 0, 0.62, -1.05)); q.add(box(0.5, 0.5, 0.03, glowMat('#ffcf8a', 1.6, 0.1), 0, 0.3, -1.0));
    // 桌上的岩石標本
    q.add(box(0.9, 0.06, 0.5, M('#9a6b3f'), 1.35, 0.5, 0.9)); [[1.05, 0.75], [1.65, 0.75], [1.05, 1.05], [1.65, 1.05]].forEach(([px, pz]) => q.add(box(0.05, 0.5, 0.05, M('#6b4a2f'), px, 0.25, pz)));
    ['#3d4046', '#e9b173', '#f3f0ea'].forEach((c, k) => q.add(ico(0.12, M(c), 1.08 + k * 0.27, 0.62, 0.9)));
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
    const aw = box(1.6, 0.08, 1.0, M(k ? '#1f8f8a' : '#c9502c'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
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
  function landTower() {       // 中央：地層鐘塔，塔頂是轉動的地球
    const q = grp(0, 0, 0);
    q.add(cyl(2.6, 2.9, 0.35, 10, M('#8f3b25'), 0, 0.17, 0)); q.add(cyl(2.2, 2.4, 0.25, 10, M('#d07a44'), 0, 0.45, 0));
    for (let k = 0; k < 9; k++) { const w = 1.52 - k * 0.022 + (k % 2 ? 0.07 : -0.03); const c = cyl(w, w + 0.04, 0.66, 10, M(STRATA[k % 7]), 0, 0.88 + k * 0.64, 0); c.rotation.y = k * 0.17; q.add(c); }
    q.add(cyl(1.75, 1.6, 0.28, 10, M('#8f3b25'), 0, 6.5, 0));
    C.islands.forEach(isl => {
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]);
      const m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true });
      const fr = box(0.9, 2.8, 0.1, M('#fbead0'), Math.cos(a) * 1.58, 3.4, Math.sin(a) * 1.58); fr.rotation.y = faceOut(a); q.add(fr);
      const pn = box(0.7, 2.6, 0.12, m, Math.cos(a) * 1.64, 3.4, Math.sin(a) * 1.64); pn.rotation.y = faceOut(a); q.add(pn);
      towerPanels[isl.id] = m;
    });
    q.add(box(2.2, 1.6, 2.2, M('#e3a668'), 0, 7.4, 0));
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, cx = Math.cos(a) * 1.12, cz = Math.sin(a) * 1.12;
      const face = new THREE.Group(); face.position.set(cx, 7.4, cz); face.rotation.y = faceOut(a);
      const disc = cyl(0.62, 0.62, 0.08, 20, M('#fffaf0'), 0, 0, 0); disc.rotation.x = Math.PI / 2; face.add(disc);
      const hh = box(0.06, 0.34, 0.04, M('#222'), 0, 0.15, 0.06), mh = box(0.04, 0.5, 0.04, M('#222'), 0, 0.23, 0.08);
      const hp = new THREE.Group(), mp = new THREE.Group(); hp.position.z = 0.02; mp.position.z = 0.02; hp.add(hh); mp.add(mh); face.add(hp, mp);
      clockHands.push({ hp, mp }); q.add(face);
    }
    q.add(cyl(1.35, 1.75, 0.35, 4, M('#8f3b25'), 0, 8.35, 0)).children.at(-1).rotation.y = Math.PI / 4;
    // 塔頂的地球：斜斜地轉
    const tilt = new THREE.Group(); tilt.position.y = 10.1; tilt.rotation.z = -0.41; q.add(tilt); q.add(cyl(0.12, 0.3, 0.7, 8, M('#e8b84a', { metalness: 0.5, roughness: 0.35 }), 0, 8.75, 0));
    const globe = new THREE.Group(); tilt.add(globe); globe.add(sph(1.15, glowMat('#2f8fd0', 0.7, 0.12), 0, 0, 0, 20, 14));
    const gr = rng(8), land = M('#6fa84a'), dry = M('#d9a65a');
    for (let k = 0; k < 26; k++) { const a = Math.floor(k / 5) * 1.15 + gr() * 0.75, e = (gr() - 0.45) * 1.5; const b = sph(0.2 + gr() * 0.16, k % 4 ? land : dry, Math.cos(a) * Math.cos(e) * 1.05, Math.sin(e) * 1.05, Math.sin(a) * Math.cos(e) * 1.05, 7, 5); globe.add(b); }
    [-1, 1].forEach(sg => { const p = sph(0.42, M('#ffffff'), 0, sg * 0.92, 0, 10, 6); p.scale.y = 0.62; globe.add(p); });
    const gold = M('#e8b84a', { metalness: 0.5, roughness: 0.35 }); tilt.add(cyl(0.04, 0.04, 3.0, 6, gold, 0, 0, 0)); const ring = mesh(new THREE.TorusGeometry(1.45, 0.05, 6, 36), gold, 0, 0, 0); tilt.add(ring);
    anims.push(t => { globe.rotation.y = t * 0.45 * motion; });
    return q;
  }
  function waterfall(q, x, yTop, z, w, h) {        // 會往下流的瀑布
    q.add(box(w, h, 0.12, fallMat, x, yTop - h / 2, z)); const bits = [];
    for (let k = 0; k < 7; k++) { const b = box(0.07 + (k % 3) * 0.04, 0.65, 0.05, M('#f4fdff', { transparent: true, opacity: 0.9 }), x + (k / 6 - 0.5) * w * 0.82, yTop, z + 0.08); b.castShadow = false; q.add(b); bits.push(b); }
    anims.push(t => bits.forEach((b, k) => { b.position.y = yTop - 0.3 - ((t * (1.5 + (k % 3) * 0.25) * motion + k * 0.83) % (h - 0.6)); }));
  }
  function oasis(g, x, z, rot, r) {        // 瀑布綠洲：岩壁、水潭、棕櫚樹
    const q = grp(x, z, rot); g.add(q); spring(q, 0, 0, 0, 1.75, r);
    for (let k = 0; k < 5; k++) q.add(box(3.6 - k * 0.22 + (k % 2) * 0.2, 0.62, 1.3 - k * 0.08, M(STRATA[(k + 2) % 7]), 0, 0.31 + k * 0.6, -2.2));
    waterfall(q, 0, 3.05, -1.5, 0.9, 3.0); q.add(box(0.95, 0.1, 1.3, poolMat, 0, 3.07, -2.15)); steam(q, 0, 0.25, -1.0, MOBILE ? 2 : 4, 1.2, 1.4);
    [[1.95, 0.2, 1.0], [-2.0, -0.4, 0.85]].forEach(([px, pz, s]) => { let y = 0; for (let k = 0; k < 6; k++) { q.add(cyl(0.09 * s, 0.12 * s, 0.42 * s, 6, M(k % 2 ? '#9a7650' : '#86643f'), px + k * k * 0.012, y + 0.2 * s, pz)); y += 0.38 * s; } for (let k = 0; k < 8; k++) { const a = k * TAU / 8, l = sph(0.6 * s, M(k % 2 ? '#5f9a45' : '#79ad4f'), px + 0.36 + Math.cos(a) * 0.5 * s, y - 0.08, pz + Math.sin(a) * 0.5 * s, 7, 4); l.scale.set(1, 0.12, 0.3); l.rotation.set(0, -a, -0.35, 'YXZ'); q.add(l); } });
    return q;
  }
  function landWater() {       // 5-1 水循環山：海水蒸發 → 雲飄到山上 → 下雨 → 流回海裡
    const q = grp(0, 0, 0);
    // 底座切開的地層：透水層含水、下面是不透水層
    q.add(cyl(2.5, 2.6, 0.3, 14, M('#6b6660'), 0, 0.15, 0)); q.add(cyl(2.45, 2.5, 0.34, 14, M('#3f8fc0'), 0, 0.46, 0)); q.add(cyl(2.4, 2.45, 0.26, 14, M('#e3bf82'), 0, 0.76, 0));
    [[1.35, 2.5, 0.0, '#8a6a4a'], [1.0, 1.9, 0.75, '#a07c52']].forEach(([rr, h, dx, c]) => q.add(cone(rr, h, 7, M(c), -0.95 + dx * 0.9, 0.88 + h / 2, -0.35 + dx * 0.5))); q.add(cone(0.52, 0.95, 7, M('#ffffff'), -0.95, 2.95, -0.35)); q.add(cone(0.9, 0.7, 7, M('#6f9a4a'), -1.35, 1.2, 0.75));
    const sea2 = cyl(1.05, 1.05, 0.14, 18, poolMat, 1.15, 0.9, 0.35, false); q.add(sea2);
    q.add(beam(new THREE.Vector3(-0.75, 1.85, 0.4), new THREE.Vector3(-0.3, 1.0, 0.75), 0.09, fallMat), beam(new THREE.Vector3(-0.3, 1.0, 0.75), new THREE.Vector3(0.4, 0.93, 0.6), 0.1, fallMat));
    // 大圓環箭頭：水循環
    const wheel = new THREE.Group(); wheel.position.set(0, 3.9, -0.6); q.add(wheel); const bl = glowMat('#49b8e6', 1.5, 0.3);
    for (let k = 0; k < 3; k++) { const a0 = k * TAU / 3, arc = mesh(new THREE.TorusGeometry(2.45, 0.13, 7, 22, TAU / 3 - 0.42), bl, 0, 0, 0); arc.rotation.z = a0; wheel.add(arc); const a = a0 + TAU / 3 - 0.36, c = cone(0.34, 0.62, 8, bl, Math.cos(a) * 2.45, Math.sin(a) * 2.45, 0); c.rotation.z = a; wheel.add(c); }
    // 雲、雨、水氣
    const cl = new THREE.Group(), cm = M('#ffffff'); cl.position.set(0, 4.5, 0.1); q.add(cl); [[0, 0, 0.62], [-0.65, -0.12, 0.46], [0.66, -0.1, 0.48], [0.25, 0.3, 0.44]].forEach(([x, y, r]) => { const b = ico(r, cm, x, y, 0, 1); b.scale.y = 0.75; cl.add(b); });
    const drops = [], vap = []; for (let k = 0; k < 9; k++) { const d = cone(0.06, 0.26, 5, M('#3f9fe0'), 0, 0, 0); d.castShadow = false; q.add(d); drops.push(d); } for (let k = 0; k < 6; k++) { const d = sph(0.09, glowMat('#c9f0ff', 1.2, 0.4), 0, 0, 0, 6, 5); d.castShadow = false; q.add(d); vap.push(d); }
    anims.push(t => { const tm = t * motion, u = Math.cos(tm * 0.5); cl.position.x = u * 1.05; const rain = u < 0.1 || !motion; wheel.rotation.z = tm * 0.35;
      drops.forEach((d, k) => { d.visible = rain; const v = (tm * 1.1 + k * 0.37) % 1; d.position.set(cl.position.x + ((k % 3) - 1) * 0.42, 4.1 - v * 2.2, 0.1 + (Math.floor(k / 3) - 1) * 0.3); });
      vap.forEach((d, k) => { const v = (tm * 0.3 + k / 6) % 1; d.position.set(1.15 + Math.sin(k * 2.2 + v * 4) * 0.45, 1.0 + v * 3.2, 0.35 + Math.cos(k * 1.7) * 0.4); d.scale.setScalar(1.2 - v * 0.8); }); });
    return q;
  }
  function landArch() {        // 5-2 拱門大瀑布：石頭從上游滾到下游，越來越圓、越來越小
    const q = grp(0, 0, 0);
    for (let k = 0; k < 8; k++) { const w = 4.3 - k * 0.16 + (k % 2 ? 0.22 : -0.1); const b = box(w, 0.64, 1.7 - k * 0.07 + (k % 2) * 0.14, M(STRATA[(k + 1) % 7]), 0, 0.32 + k * 0.62, -1.55); q.add(b); }
    q.add(box(1.3, 0.1, 1.5, poolMat, 0, 5.3, -1.5)); waterfall(q, 0, 5.3, -0.62, 1.25, 5.1);
    // 天然拱門（一層一層的岩石）
    [-1, 1].forEach(sg => { for (let k = 0; k < 5; k++) { const b = box(1.0 - k * 0.06 + (k % 2) * 0.12, 0.62, 1.0, M(STRATA[(k + 4) % 7]), sg * (2.25 - k * 0.03), 0.31 + k * 0.6, 0.75); b.rotation.y = sg * k * 0.06; q.add(b); } });
    [0, 1, 2].forEach(j => { const t = mesh(new THREE.TorusGeometry(2.02 + j * 0.3, 0.24, 5, 16, Math.PI), M(STRATA[(j * 2 + 3) % 7]), 0, 3.05, 0.75, true); t.scale.set(1, 0.82, 2.0); q.add(t); });
    q.add(cyl(1.35, 1.45, 0.12, 16, poolMat, 0, 0.06, 0.55, false)); q.add(box(1.1, 0.07, 1.6, poolMat, 0, 0.04, 2.0)); steam(q, 0, 0.3, -0.1, MOBILE ? 2 : 5, 1.5, 1.7);
    // 上游大石頭 → 下游小石子
    const st = []; for (let k = 0; k < 7; k++) { const o = new THREE.Group(), a = box(0.46, 0.4, 0.42, M(['#7a4a34', '#a8948a', '#5f5a58'][k % 3]), 0, 0, 0), b = sph(0.25, M(['#7a4a34', '#a8948a', '#5f5a58'][k % 3]), 0, 0, 0, 9, 7); o.add(a, b); q.add(o); st.push({ o, a, b }); }
    anims.push(t => st.forEach((e, k) => { const u = ((motion ? t * 0.12 : 0.05) + k / 7) % 1; e.o.position.set(Math.sin(k * 2.4) * 0.34, 0.28 - u * 0.1, 0.0 + u * 2.7); e.o.scale.setScalar(1.15 - u * 0.8); e.a.visible = u < 0.42; e.o.rotation.x = t * 1.8 * motion + k; }));
    return q;
  }
  function landRocks() {       // 5-3 三色岩柱：玄武岩、沉積岩、變質岩圍著岩漿爐
    const q = grp(0, 0, 0); q.add(cyl(2.7, 2.85, 0.3, 12, M('#7a3a26'), 0, 0.15, 0)); const r = rng(4);
    // 玄武岩柱（火成岩）
    [[0, 0, 5.2], [0.52, 0.05, 4.5], [-0.5, 0.12, 4.1], [0.26, 0.47, 3.6], [-0.26, 0.5, 3.0], [0.24, -0.46, 4.8], [-0.28, -0.44, 4.4], [0.78, 0.5, 2.4], [-0.78, 0.55, 2.1]].forEach(([x, z, h], k) => q.add(cyl(0.29, 0.29, h, 6, M(['#4b4e55', '#3d4046', '#5a5e66'][k % 3]), -1.65 + x, 0.3 + h / 2, -0.2 + z)));
    // 沉積岩（一層一層＋化石）
    let y = 0.3; ['#d9a55c', '#8a8d93', '#efd29a', '#b98048', '#cfd0cc', '#e0b06a', '#7f8288', '#efd29a'].forEach((c, k) => { const h = 0.42 + r() * 0.26, b = box(1.5 - k * 0.04 + r() * 0.16, h, 1.35 - k * 0.03, M(c), 1.7, y + h / 2, -0.2); b.rotation.y = (r() - 0.5) * 0.08; q.add(b); if (k % 3 === 0) { const f = mesh(new THREE.TorusGeometry(0.13, 0.045, 5, 12, 5), M('#fff8ea'), 1.6 + r() * 0.3, y + h / 2, 0.53); q.add(f); } y += h; });
    // 變質岩（彎彎曲曲的條紋）
    for (let k = 0; k < 9; k++) { const t = mesh(new THREE.TorusGeometry(0.34 + k * 0.17, 0.095, 5, 18, Math.PI), M(['#f4f2ee', '#8f9aa8', '#d8dde2'][k % 3]), 0, 3.4, -1.55); t.scale.set(0.72, 1.25, 4.2); q.add(t); } q.add(box(2.4, 3.1, 0.85, M('#e9e7e2'), 0, 1.85, -1.55)); for (let k = 0; k < 6; k++) { const b = box(2.46, 0.09, 0.9, M('#8f9aa8'), 0, 0.7 + k * 0.48, -1.55); b.rotation.z = Math.sin(k) * 0.08; q.add(b); }
    // 岩漿爐
    const lava = glowMat('#ff7a2a', 2.2, 1.1); q.add(cyl(0.72, 0.95, 1.1, 10, M('#3a2a26'), 0, 0.85, 0.85)); const top = cyl(0.6, 0.6, 0.1, 14, lava, 0, 1.42, 0.85); q.add(top); [0, 1, 2, 3, 4].forEach(k => { const a = k * TAU / 5; const c = box(0.08, 0.7, 0.06, lava, Math.cos(a) * 0.86, 0.85, 0.85 + Math.sin(a) * 0.86); c.rotation.y = -a; q.add(c); });
    const bub = []; for (let k = 0; k < 5; k++) { const b = sph(0.12, lava, 0, 0, 0, 7, 5); b.castShadow = false; q.add(b); bub.push(b); }
    // 岩石循環：三種岩石繞著圈
    const cyc = new THREE.Group(); cyc.position.set(0, 6.1, -0.2); q.add(cyc); const gold = glowMat('#ffcf5a', 1.6, 0.4);
    ['#4b4e55', '#d9a55c', '#f4f2ee'].forEach((c, k) => { const a0 = k * TAU / 3, arc = mesh(new THREE.TorusGeometry(1.25, 0.06, 6, 16, TAU / 3 - 0.85), gold, 0, 0, 0); arc.rotation.x = Math.PI / 2; arc.rotation.z = a0 + 0.42; cyc.add(arc); const p = ico(0.34, M(c), Math.cos(a0) * 1.25, 0, Math.sin(a0) * 1.25); cyc.add(p); });
    anims.push(t => { const tm = t * motion; cyc.rotation.y = tm * 0.5; cyc.position.y = 6.1 + Math.sin(tm) * 0.12; bub.forEach((b, k) => { const u = (tm * 0.5 + k / 5) % 1; b.position.set(Math.sin(k * 2.1) * 0.35, 1.45 + Math.sin(u * Math.PI) * 0.55, 0.85 + Math.cos(k * 2.7) * 0.35); b.scale.setScalar(1.1 - u * 0.6); }); });
    return q;
  }
  function landGeode() {       // 5-3 巨型水晶晶洞：外面是灰石頭，裡面長滿紫水晶
    const q = grp(0, 0, 0), r = rng(12);
    q.add(cyl(2.3, 2.6, 0.35, 12, M('#8a4a2c'), 0, 0.17, 0)); [[-1.5, 0.6], [1.5, 0.6], [0, -1.3], [-0.9, -1.0], [1.0, -1.0]].forEach(([x, z], k) => q.add(ico(0.7, M(STRATA[k % 7]), x, 0.55, z)));
    const ball = new THREE.Group(); ball.position.set(0, 3.1, 0); ball.rotation.x = -0.12; q.add(ball);
    const half = (rad, mat) => { const m = mesh(new THREE.SphereGeometry(rad, 20, 14, 0, TAU, 0, Math.PI * 0.56), mat, 0, 0, 0); m.rotation.x = -Math.PI / 2; return m; };
    const out = half(2.55, M('#8b8078', { side: THREE.DoubleSide })); { const a = out.geometry.attributes.position; for (let k = 0; k < a.count; k++) { const j = 1 + Math.sin(a.getX(k) * 5.1 + a.getY(k) * 3.7) * Math.cos(a.getZ(k) * 4.3) * 0.045; a.setXYZ(k, a.getX(k) * j, a.getY(k) * j, a.getZ(k) * j); } out.geometry.computeVertexNormals(); } ball.add(out);
    ball.add(half(2.36, M('#f1e4f7', { side: THREE.DoubleSide }))); ball.add(half(2.2, glowMat('#7d49b8', 0.9, 0.3)));
    ball.children.at(-1).material.side = THREE.DoubleSide;
    const rim = mesh(new THREE.TorusGeometry(2.38, 0.17, 7, 34), M('#fbf5ff'), 0, 0, 0.42); ball.add(rim);
    const mats = [M('#a46be0', { roughness: 0.12 }), glowMat('#c08cf7', 1.4, 0.3), M('#e5d2fb', { roughness: 0.12 }), M('#8750c4', { roughness: 0.15 })];
    for (let k = 0; k < 46; k++) { const th = Math.acos(1 - r() * 0.98), a = k * 2.4, dir = new THREE.Vector3(Math.sin(th) * Math.cos(a), Math.sin(th) * Math.sin(a), -Math.cos(th)), h = 0.55 + r() * 0.75, w = 0.12 + r() * 0.1, c = new THREE.Group(), m = mats[k % 4]; c.add(cyl(w, w * 1.05, h, 6, m, 0, h / 2, 0)); c.add(cone(w, w * 1.9, 6, m, 0, h + w * 0.95, 0)); c.position.copy(dir).multiplyScalar(2.15); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate()); ball.add(c); }
    const tw = []; for (let k = 0; k < 7; k++) { const s2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex('rgba(255,255,255,1)', 'rgba(220,180,255,0)'), transparent: true, depthWrite: false })); s2.raycast = () => {}; s2.position.set((r() - 0.5) * 3, (r() - 0.5) * 3, 0.3 + r() * 0.4); ball.add(s2); tw.push(s2); }
    anims.push(t => tw.forEach((s2, k) => { const v = motion ? Math.max(0, Math.sin(t * 1.7 + k * 1.9)) : 0.5; s2.scale.setScalar(0.1 + v * 0.55); s2.material.opacity = v; }));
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
  const LAND = { center: landTower, 'island-01': landWater, 'island-02': landArch, 'island-03': landRocks, 'island-04': landGeode };
  const LAND_ROT = { 'island-01': -0.95, 'island-02': 0.95, 'island-03': -0.6, 'island-04': 0.6 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 2.9, 'island-01': 2.7, 'island-02': 2.9, 'island-03': 2.9, 'island-04': 2.7 };
  const PICKS = { center: ['pebble'], 'island-01': ['pebble', 'bottle'], 'island-02': ['pebble'], 'island-03': ['pebble', 'hammer'], 'island-04': ['pebble'] };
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
      { const [fx, fz] = polar(-2.15, 5.4); oasis(g, fx, fz, 0, r); obstacles.push({ x: fx, z: fz, r: 2.2 }, { x: fx, z: fz - 2, r: 1.7 }); }
      bunting(g, ...polar(1.05, 7.6), ...polar(2.1, 7.6));
      rockGarden(g, ...polar(3.0, 6.3), r, 1.0); ob(3.0, 6.3, 0.6);
      mineCart(g, ...polar(0.3, 6.6), faceOut(0.3) + Math.PI);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.7, 4.4), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.6, 7.0), false);
      plum(g, ...polar(2.35, 7.3), 1.0); ob(2.35, 7.3, 0.5); tree(g, ...polar(5.8, 7.0), 0.9); tree(g, ...polar(0.45, 7.6), 0.75);
      bench(g, ...polar(5.2, 6.4), faceOut(5.2) + Math.PI); 
      crates(g, ...polar(2.15, 7.2));
    }
    if (P.id === 'island-01') { plum(g, ...polar(facing + 1.1, P.R * 0.74), 1.0); ob(facing + 1.1, P.R * 0.74, 0.5); rockGarden(g, ...polar(facing - 2.0, P.R * 0.66), r, 0.9); ob(facing - 2.0, P.R * 0.66, 0.6); }
    if (P.id === 'island-02') { windmill(g, ...polar(facing + 1.15, P.R * 0.74), faceOut(facing + 1.15)); ob(facing + 1.15, P.R * 0.74, 0.8); mineCart(g, ...polar(facing - 2.0, P.R * 0.74), faceOut(facing - 2) + Math.PI);
      const [hx, hz] = polar(back + 1.05, P.R * 0.7); spring(g, hx, SURF, hz, 0.8, r); ob(back + 1.05, P.R * 0.7, 1.0); }
    if (P.id === 'island-03') { camp(g, ...polar(facing + 1.2, P.R * 0.72), faceOut(facing + 1.2) + Math.PI); ob(facing + 1.2, P.R * 0.72, 1.3);
      const [hx, hz] = polar(facing - 1.95, P.R * 0.66); spring(g, hx, SURF, hz, 1.0, r); ob(facing - 1.95, P.R * 0.66, 1.3);
      const rk = ico(0.55, M('#c4683a'), hx + 1.45, SURF + 0.12, hz + 0.5); rk.scale.y = 0.6; g.add(rk); }
    if (P.id === 'island-04') { crystals(g, ...polar(back + 0.1, P.R * 0.68), 9, r); ob(back + 0.1, P.R * 0.68, 0.9); bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); plum(g, ...polar(back + 1.2, P.R * 0.74), 0.85); ob(back + 1.2, P.R * 0.74, 0.5); }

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
    // 撿得到的東西（鵝卵石在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.5) + k * 2.2, d = it === 'pebble' ? P.R * 0.86 : P.R * 0.45;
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
    // 領巾：擋風沙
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
  function rabbit() {
    const g = new THREE.Group(), w = M('#c9a27c');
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
  function fox() {
    const g = new THREE.Group(), o = M('#d9722e'), w = M('#fff6ec'), k = M('#3a2a22');
    const b = sph(0.2, o, 0, 0.3, 0, 10, 8); b.scale.set(0.8, 0.85, 1.5); g.add(b);
    const h = new THREE.Group(); h.position.set(0, 0.48, 0.32); g.add(h); h.add(sph(0.15, o, 0, 0, 0, 10, 8)); const sn = cone(0.08, 0.2, 6, w, 0, -0.03, 0.17); sn.rotation.x = Math.PI / 2; h.add(sn); h.add(sph(0.028, k, 0, -0.03, 0.27, 5, 4));
    [-0.08, 0.08].forEach(x => { h.add(cone(0.055, 0.15, 4, o, x, 0.16, 0)); h.add(sph(0.02, k, x * 0.8, 0.04, 0.13, 4, 3)); });
    [[-0.09, 0.18], [0.09, 0.18], [-0.09, -0.18], [0.09, -0.18]].forEach(([x, z]) => g.add(cyl(0.035, 0.03, 0.22, 5, k, x, 0.11, z)));
    const tail = new THREE.Group(); tail.position.set(0, 0.34, -0.28); const t1 = sph(0.12, o, 0, 0.04, -0.16, 8, 6); t1.scale.z = 1.7; tail.add(t1); tail.add(sph(0.09, w, 0, 0.08, -0.36, 7, 5)); g.add(tail); g.userData.tail = tail; return g;
  }
  function quailLine() {           // 鵪鶉媽媽帶著小鵪鶉排隊走
    const g = new THREE.Group(), kids = [];
    for (let k = 0; k < 4; k++) {
      const c = new THREE.Group(), d = M(k ? '#b98a5a' : '#7f6a5c'), s = k ? 0.6 : 1.05;
      const b = sph(0.22, d, 0, 0.26, 0, 10, 8); b.scale.set(0.9, 0.95, 1.2); c.add(b); const w = sph(0.17, M('#efe0c4'), 0, 0.22, 0.1, 8, 6); c.add(w);
      c.add(sph(0.12, M(k ? '#d9b184' : '#5a4a42'), 0, 0.5, 0.14, 9, 7)); const bk = cone(0.035, 0.1, 5, M('#3a2a22'), 0, 0.49, 0.28); bk.rotation.x = Math.PI / 2; c.add(bk);
      const pl = beam(new THREE.Vector3(0, 0.6, 0.14), new THREE.Vector3(0, 0.76, 0.24), 0.018, M('#2a2320')); c.add(pl, sph(0.045, M('#2a2320'), 0, 0.77, 0.25, 6, 5));
      [-0.06, 0.06].forEach(x => { c.add(sph(0.018, M('#111111'), x, 0.53, 0.23, 4, 3)); c.add(cyl(0.015, 0.015, 0.14, 4, M('#d9a04a'), x, 0.06, 0)); }); const t = cone(0.09, 0.2, 5, d, 0, 0.3, -0.3); t.rotation.x = -1.2; c.add(t);
      c.scale.setScalar(s); g.add(c); kids.push(c);
    }
    g.userData.kids = kids; g.add(sph(1.2, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.1, 0, 6, 4)); return g;
  }
  function goat() {                // 站在岩石上的大角羊
    const g = new THREE.Group(), f = M('#a57c52'), w = M('#efe2cf'), hn = M('#d9bf94');
    const rk = ico(0.75, M('#b9562f'), 0, 0.1, 0); rk.scale.set(1.1, 0.75, 1.1); g.add(rk); const a = new THREE.Group(); a.position.y = 0.55; g.add(a);
    const b = sph(0.27, f, 0, 0.45, 0, 10, 8); b.scale.set(0.9, 0.95, 1.5); a.add(b); a.add(sph(0.15, w, 0, 0.42, -0.36, 7, 6));
    [[-0.13, 0.24], [0.13, 0.24], [-0.13, -0.24], [0.13, -0.24]].forEach(([x, z]) => { a.add(cyl(0.05, 0.04, 0.36, 5, f, x, 0.18, z)); a.add(cyl(0.045, 0.045, 0.07, 5, M('#3a2a22'), x, 0.02, z)); });
    const head = new THREE.Group(); head.position.set(0, 0.78, 0.42); a.add(head); const h = sph(0.17, f, 0, 0, 0, 9, 7); h.scale.set(0.85, 0.95, 1.2); head.add(h); head.add(sph(0.1, w, 0, -0.05, 0.17, 7, 6));
    [-1, 1].forEach(sg => { const c = mesh(new THREE.TorusGeometry(0.17, 0.055, 6, 14, 4.6), hn, sg * 0.2, 0.04, -0.06); c.rotation.set(0, Math.PI / 2, 0.9); head.add(c); head.add(sph(0.024, M('#111111'), sg * 0.1, 0.05, 0.14, 4, 3)); });
    g.userData.head = head; return g;
  }
  function camel() {
    const g = new THREE.Group(), c = M('#d3a065'), d = M('#b9854c'), k = M('#2a1f18');
    const b = sph(0.42, c, 0, 0.98, 0, 11, 8); b.scale.set(0.85, 0.85, 1.45); g.add(b); const hump = sph(0.28, d, 0, 1.38, -0.05, 9, 7); hump.scale.y = 1.15; g.add(hump);
    g.add(box(0.72, 0.05, 0.5, M('#c9502c'), 0, 1.3, 0.28)); [-1, 1].forEach(sg => g.add(box(0.05, 0.4, 0.5, M('#c9502c'), sg * 0.37, 1.1, 0.28)));
    [[-0.2, 0.36], [0.2, 0.36], [-0.2, -0.36], [0.2, -0.36]].forEach(([x, z]) => { g.add(cyl(0.08, 0.06, 0.8, 6, c, x, 0.4, z)); g.add(cyl(0.09, 0.1, 0.07, 7, d, x, 0.035, z)); });
    g.add(beam(new THREE.Vector3(0, 1.0, 0.5), new THREE.Vector3(0, 1.62, 0.86), 0.12, c)); const head = new THREE.Group(); head.position.set(0, 1.7, 0.92); g.add(head);
    const h = sph(0.17, c, 0, 0, 0.05, 9, 7); h.scale.set(0.85, 0.9, 1.5); head.add(h); head.add(sph(0.1, M('#e8c08c'), 0, -0.05, 0.25, 7, 6)); [-0.1, 0.1].forEach(x => { head.add(sph(0.026, k, x, 0.07, 0.14, 4, 3)); head.add(cone(0.04, 0.12, 4, d, x, 0.18, -0.08)); });
    const tl = beam(new THREE.Vector3(0, 1.05, -0.58), new THREE.Vector3(0, 0.65, -0.72), 0.03, d); g.add(tl); g.add(sph(0.95, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.9, 0.1, 6, 4)); g.userData.head = head; return g;
  }
  function otter() {
    const g = new THREE.Group(), c = M('#7a5236');
    const b = sph(0.3, c, 0, 0.2, 0, 10, 8); b.scale.set(0.9, 0.75, 1.8); g.add(b); g.add(sph(0.21, c, 0, 0.44, 0.44, 10, 8)); g.add(sph(0.11, M('#e3c9a8'), 0, 0.39, 0.6, 8, 6)); g.add(sph(0.035, M('#222222'), 0, 0.43, 0.7, 5, 4));
    [-0.08, 0.08].forEach(x => g.add(sph(0.028, M('#111111'), x, 0.51, 0.6, 5, 4))); [-1, 1].forEach(sg => { const f = sph(0.14, c, sg * 0.3, 0.1, 0.18, 6, 5); f.scale.set(1.3, 0.3, 0.7); g.add(f); const t = sph(0.13, c, sg * 0.1, 0.16, -0.58, 6, 5); t.scale.set(0.8, 0.3, 1.4); t.rotation.y = sg * -0.4; g.add(t); });
    g.add(sph(0.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.2, 0, 6, 4)); return g;
  }
  function lizard() {                // 趴在熱石頭上的蜥蜴
    const g = new THREE.Group(), c = M('#6a9a3c');
    const b = sph(0.14, c, 0, 0.12, 0, 8, 6); b.scale.set(0.9, 0.6, 2.0); g.add(b); const h = sph(0.12, c, 0, 0.17, 0.34, 8, 6); h.scale.z = 1.3; g.add(h); [-0.07, 0.07].forEach(x => g.add(sph(0.03, M('#ffd45e'), x, 0.24, 0.38, 5, 4)));
    const t = cone(0.08, 0.6, 6, c, 0, 0.1, -0.52); t.rotation.x = -Math.PI / 2; g.add(t);
    [[-1, 0.18], [1, 0.18], [-1, -0.18], [1, -0.18]].forEach(([sg, z]) => { const l = cyl(0.03, 0.03, 0.22, 5, c, sg * 0.17, 0.07, z); l.rotation.z = sg * 1.1; g.add(l); });
    g.add(sph(0.5, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.15, 0, 6, 4)); g.scale.setScalar(1.35); return g;
  }
  function turtle() {
    const g = new THREE.Group(), c = M('#b39a62');
    const sh = mesh(new THREE.SphereGeometry(0.32, 10, 6, 0, TAU, 0, Math.PI / 2), M('#8a6236'), 0, 0.12, 0); sh.scale.set(1, 0.8, 1.2); g.add(sh); g.add(cyl(0.33, 0.33, 0.06, 10, M('#c9b878'), 0, 0.11, 0)); g.add(sph(0.11, c, 0, 0.2, 0.44, 8, 6)); [-0.05, 0.05].forEach(x => g.add(sph(0.018, M('#111111'), x, 0.24, 0.53, 4, 3)));
    [[-0.27, 0.22], [0.27, 0.22], [-0.27, -0.22], [0.27, -0.22]].forEach(([x, z]) => g.add(sph(0.09, c, x, 0.07, z, 6, 5))); return g;
  }
  function eagle() {
    const g = new THREE.Group(), w = M('#5f412b'), wh = M('#fbf6ec');
    const b = sph(0.17, w, 0, 0, 0, 8, 6); b.scale.set(0.8, 0.8, 1.8); g.add(b);
    g.add(sph(0.11, wh, 0, 0.08, 0.28, 8, 6)); g.add(cone(0.04, 0.14, 4, M('#f2b134'), 0, 0.05, 0.42)).children.at(-1).rotation.x = Math.PI / 2; g.add(box(0.2, 0.03, 0.26, wh, 0, 0, -0.38));
    const pl = new THREE.Group(), pr = new THREE.Group();
    pl.add(box(0.75, 0.03, 0.26, w, -0.4, 0, 0), box(0.32, 0.035, 0.2, M('#3a271a'), -0.9, 0, -0.03)); pr.add(box(0.75, 0.03, 0.26, w, 0.4, 0, 0), box(0.32, 0.035, 0.2, M('#3a271a'), 0.9, 0, -0.03));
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
  const CF = worldNodes.center.facing;
  const ANIM_SPOTS = [
    ['rabbit', 'island-01', -2.75, 0.68], ['rabbit', 'center', 3.45 - CF, 0.76],
    ['fox', 'island-02', -2.1, 0.62], ['fox', 'center', 0.35 - CF, 0.6],
    ['squirrel', 'island-03', Math.PI + 0.35, 0.68], ['squirrel', 'island-01', Math.PI + 0.65, 0.62],
    ['quail', 'center', 1.57 - CF + 0.55, 0.46], ['quail', 'island-04', Math.PI + 0.55, 0.68],
    ['goat', 'island-02', Math.PI + 0.35, 0.68],
    ['camel', 'island-04', 1.25, 0.68],
    ['otter', 'island-01', Math.PI - 0.6, 1.2], ['otter', 'island-04', Math.PI + 0.7, 1.2], ['otter', 'center', 1.75 - CF, 1.18],
    ['lizard', 'island-03', -1.95, 0.66],
    ['turtle', 'island-03', 2.15, 0.7]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    if (kind === 'rabbit') m = rabbit();
    else if (kind === 'fox') m = fox();
    else if (kind === 'squirrel') m = squirrel();
    else if (kind === 'quail') m = quailLine();
    else if (kind === 'goat') { m = goat(); spec.zy = 1.9; }
    else if (kind === 'camel') { m = camel(); spec.zy = 2.2; }
    else if (kind === 'otter') { m = otter(); spec.rr = Math.hypot(cx, cz); spec.ang0 = Math.atan2(cz, cx); }
    else if (kind === 'lizard') { m = lizard(); spec.cx = cx + 1.45; spec.cz = cz + 0.5; }
    else if (kind === 'turtle') m = turtle();
    m.position.set(cx, SURF, cz);
    addAnimal(kind, m, host, spec);
  });
  // 老鷹：兩隻一組在天上盤旋（夜晚隱藏）＋一隻停在碼頭樁上
  const flocks = MOBILE ? 2 : 3;
  for (let f = 0; f < flocks; f++) {
    const g = new THREE.Group(), birds = [];
    for (let k = 0; k < 2; k++) { const b = eagle(); b.scale.setScalar(1.5); const row = Math.ceil(k / 2), side = k === 0 ? 0 : (k % 2 ? -1 : 1); b.position.set(side * row * 2.4, k * 0.7, -row * 1.8); g.add(b); birds.push(b); }
    g.add(sph(1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, -0.8, 6, 4));
    addAnimal('eagle', g, 'sky', { flock: true, birds, rad: 24 + f * 9, y: 14 + f * 2.5, spd: 0.07 + f * 0.015, dir: f % 2 ? 1 : -1, night: 'hide', ph: f * 2.1 });
  }
  {
    const n = worldNodes['island-02'], a = n.facing + Math.PI, [x, z] = polar(a, n.R * 0.92);
    const g = eagle(); g.position.set(x + Math.cos(a) * 2.6 + Math.cos(a + Math.PI / 2) * 0.55, SURF + 0.45, z + Math.sin(a) * 2.6 + Math.sin(a + Math.PI / 2) * 0.55);
    g.userData.wing.pl.rotation.z = -0.9; g.userData.wing.pr.rotation.z = 0.9; g.rotation.y = -a;
    g.add(sph(0.4, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, 0, 6, 4));
    addAnimal('eagle', g, 'island-02', { perch: true, zy: 0.5 });
  }

  /* ---------- 天空：白雲、熱氣球、風沙、帆船、螢火蟲 ---------- */
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#fdeedd', flatShading: true, roughness: 1, transparent: true, opacity: 0.9, depthWrite: false });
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
  // 熱氣球：在群島後方慢慢飄，晚上會發光
  const balloons = [];
  [[-34, 15, -34, '#d9502c', '#ffe08a', 1.0], [30, 19, -42, '#1f8f8a', '#fff1d0', 1.15], [2, 25, -60, '#7a4fb0', '#ffb8d0', 1.3], [-58, 24, -62, '#e8a92c', '#fff7e2', 1.3], [60, 17, -66, '#c23f5e', '#ffe9c0', 1.2]].slice(0, MOBILE ? 3 : 5).forEach(([x, y, z, c1, c2, s], k) => {
    const g = new THREE.Group(), pts = []; for (let j = 0; j <= 10; j++) { const u = j / 10; pts.push(new THREE.Vector2(u < 0.45 ? lerp(0.5, 2.4, Math.sin(u / 0.45 * Math.PI / 2)) : 2.4 * Math.cos((u - 0.45) / 0.55 * Math.PI / 2) + 0.001, u * 5.2)); }
    const n = 8; for (let j = 0; j < n; j++) { const e = new THREE.Mesh(new THREE.LatheGeometry(pts, 2, j * TAU / n, TAU / n), glowMat(j % 2 ? c1 : c2, 0.75, 0.05)); e.material.side = THREE.DoubleSide; g.add(e); }
    g.add(box(0.9, 0.6, 0.9, M('#9a6b3f'), 0, -1.5, 0)); [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].forEach(([px, pz]) => g.add(beam(new THREE.Vector3(px, -1.2, pz), new THREE.Vector3(px * 1.1, 0.1, pz * 1.1), 0.03, M('#6b4a2f')))); g.add(sph(0.22, glowMat('#ffb347', 2.6, 0.9), 0, -0.4, 0, 7, 5));
    g.scale.setScalar(s); g.traverse(o => { o.raycast = () => {}; o.castShadow = false; }); g.position.set(x, y, z); scene.add(g); balloons.push({ g, x, y, z, ph: k * 1.7 });
  });
  // 風沙：被風帶著走的細沙
  const RN = MOBILE ? 160 : 340, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(RN * 3), snowV = [];
  for (let k = 0; k < RN; k++) { snowArr.set([(Math.random() - 0.5) * 90, Math.random() * 12, (Math.random() - 0.5) * 90], k * 3); snowV.push(2.0 + Math.random() * 3); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3));
  const snowMat = new THREE.PointsMaterial({ color: '#d99a5a', map: haloTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), size: 0.24, transparent: true, opacity: 0.75, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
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
  let bgHex = '#f8ead6';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 0.95, n);
    hemi.color.set('#fff3e2').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#8e98d8'), n);
    hemi.groundColor.set('#c08a5e').lerp(new THREE.Color('#4a3a5e'), n);
    const ang = clamp((h - 6) / 12, 0, 1) * Math.PI;
    const spv = new THREE.Vector3(Math.cos(ang) * -50, Math.max(Math.sin(ang) * 42 + 8, 20), 26);
    const hn = h < 6 ? h + 24 : h, ang2 = clamp((hn - 18) / 12, 0, 1) * Math.PI;
    const mpv = new THREE.Vector3(Math.cos(ang2) * -50, Math.max(Math.sin(ang2) * 42 + 8, 20), 26);
    sun.position.copy(n > 0.5 ? mpv : spv);
    sunBall.position.copy(spv).multiplyScalar(6.5); moonBall.position.copy(mpv).multiplyScalar(6.5);
    sunHalo.position.copy(sunBall.position); moonHalo.position.copy(moonBall.position);
    sunBall.visible = sunHalo.visible = n < 0.8 && h >= 5.5 && h <= 19; moonBall.visible = moonHalo.visible = n > 0.3;
    starMat.opacity = clamp((n - 0.3) * 1.4, 0, 0.9);
    cloudMat.color.set('#fdeedd').lerp(new THREE.Color('#f0b8a0'), w * 0.6).lerp(new THREE.Color('#33405e'), n);
    cloudMat2.color.set('#ffffff').lerp(new THREE.Color('#ffd9c0'), w * 0.6).lerp(new THREE.Color('#455374'), n);
    sea.material.color.set('#2f9aa3').lerp(new THREE.Color('#b4775a'), w * 0.4).lerp(new THREE.Color('#2a5278'), n * n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
    clockHands.forEach(c => { c.hp.rotation.z = -((h % 12) / 12) * TAU; c.mp.rotation.z = -((h % 1)) * TAU; });
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#150c24'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#5fb0e2').lerp(new THREE.Color('#c9647a'), w * 0.7).lerp(new THREE.Color('#140d2c'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#b5714e'), 0.5);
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
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過紅岩台地與雲海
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

    // 動物（夜晚休息：停下來、冒 💤；飛行的老鷹躲起來）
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
        case 'fox': { const run = Math.sin(t * 0.4 + 1) > -0.2; const ang = (run ? t : Math.floor(t)) * 0.8 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 1.1, SURF + (run && !sleep ? Math.abs(Math.sin(t * 9)) * 0.08 : 0), a.cz + Math.sin(ang) * 1.1); m.rotation.y = -ang; m.userData.tail.rotation.x = Math.sin(t * 4) * 0.25; break; }
        case 'quail': { const ang = t * 0.35 + a.ang0; m.position.set(a.cx, SURF, a.cz); m.userData.kids.forEach((c, k) => { const b = ang - k * 0.6; c.position.set(Math.cos(b) * 0.95, 0, Math.sin(b) * 0.95); c.rotation.set(0, -b, sleep ? 0 : Math.sin(t * 7 + k) * 0.14); }); break; }
        case 'goat': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.9 + Math.sin(t * 0.3) * 0.5; m.userData.head.rotation.x = sleep ? 0.5 : Math.sin(t * 0.9) * 0.12; break; }
        case 'camel': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.25) * 0.6; m.userData.head.rotation.x = sleep ? 0.5 : Math.sin(t * 1.5) * 0.1; break; }
        case 'otter': { const ang = a.ang0 + Math.sin(t * 0.25) * 0.16; m.position.set(Math.cos(ang) * a.rr, SEA + 0.14, Math.sin(ang) * a.rr); m.rotation.y = -ang + Math.PI / 2 + Math.sin(t * 0.5) * 0.3; break; }
        case 'lizard': { m.position.set(a.cx, SURF + 0.42, a.cz); m.rotation.y = 0.7 + (Math.sin(t * 0.2) > 0.6 ? 0.25 : 0); break; }
        case 'turtle': { const ang = t * 0.06 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 0.6, SURF, a.cz + Math.sin(ang) * 0.6); m.rotation.y = -ang; break; }
        case 'eagle': {
          if (a.perch) { m.rotation.x = sleep ? 0.35 : 0; break; }
          const tt = tm * a.spd * a.dir + a.ph; m.position.set(Math.cos(tt) * a.rad, a.y + Math.sin(tt * 3) * 0.5, Math.sin(tt) * a.rad + 3);
          m.rotation.y = -tt + (a.dir > 0 ? Math.PI : 0);
          a.birds.forEach((b, k) => { const f = (Math.sin(time * 0.6 + k) > 0.3 ? Math.sin(time * 5 * (motion ? 1 : 0) + k * 0.7) * 0.4 : 0.1) * -1; b.userData.wing.pl.rotation.z = f; b.userData.wing.pr.rotation.z = -f; });
          break;
        }
      }
    });

    // 撿得到的東西：上下浮動
    pickups.forEach(o => { if (o.s.visible) { o.s.position.y = o.base + Math.sin(tm * 2.4 + o.ph) * 0.12; o.ring.material.opacity = 0.5 + Math.sin(time * 3 + o.ph) * 0.3; } });
    if ((frames & 63) === 0) hooks.syncPickups && hooks.syncPickups();

    // 天空、熱氣球、風沙、水霧、海
    clouds.forEach(c => { c.a += c.v * dt * motion; c.g.position.x = Math.cos(c.a) * c.d; c.g.position.z = Math.sin(c.a) * c.d; c.g.rotation.y = -c.a; c.g.visible = cinema || camera.position.distanceTo(c.g.position) > 70; });
    boats.forEach(b => { const t = tm * b.spd + b.ph; b.g.position.set(Math.cos(t) * b.rad, SEA + 0.3 + Math.sin(tm * 1.5 + b.ph) * 0.15, Math.sin(t) * b.rad); b.g.rotation.y = -t; b.g.rotation.z = Math.sin(tm * 1.3 + b.ph) * 0.05; });
    foams.forEach(f => { const s = 1 + Math.sin(tm * 0.8 + f.ph) * 0.025; f.m.scale.set(s, s, 1); f.m.material.opacity = (0.28 + Math.sin(tm * 0.8 + f.ph) * 0.1) * (1 - curN * 0.6); });
    balloons.forEach(b => { b.g.position.set(b.x + Math.sin(tm * 0.06 + b.ph) * 7, b.y + Math.sin(tm * 0.35 + b.ph) * 1.2, b.z + Math.cos(tm * 0.05 + b.ph) * 4); b.g.rotation.y = tm * 0.08 + b.ph; });
    steams.forEach((o, k) => {
      o.t += dt * 0.16 * motion; if (o.t > 1) o.t -= 1;
      const u = o.t; o.sp.visible = !low || k % 2 === 0;
      o.sp.position.set(o.x + o.dx * 0.6 + u * o.size * 0.5, o.y + u * o.rise, o.z + o.dz * 0.6); o.sp.scale.setScalar(o.size * (0.6 + u * 1.3));
      o.m.opacity = Math.sin(Math.PI * Math.min(1, u * 1.15)) * lerp(0.6, 0.34, curN);
    });
    snow.visible = motion > 0;
    if (motion) {
      const a = snowGeo.attributes.position.array, n = low ? Math.floor(RN / 3) : RN;
      for (let k = 0; k < n; k++) { const i = k * 3; a[i] += snowV[k] * dt; a[i + 1] += Math.sin(time * 1.3 + k) * dt * 0.5; if (a[i] > 45) { a[i] = -45; a[i + 1] = SURF + ((k * 7.3) % 12); } }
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
