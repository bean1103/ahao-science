// 3D 疾風樂園群島（Three.js r160）：島、地標（迷宮、賽車場、雲霄飛車、自由落體塔）、橋、居民、動物、冒險者、天空與海、摩天輪、彩紙與煙火、日夜燈光、運鏡、地面漫遊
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
  scene.background = new THREE.Color('#e3f3fc');
  scene.fog = new THREE.Fog('#e3f3fc', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#8fb0cf') }, hor: { value: new THREE.Color('#e3f3fc') } };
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

  /* ---------- 遠景：巨大摩天輪、圓圓的山丘 ---------- */
  const VOLC = new THREE.Vector3(-34, 0, -175);
  const CANDY = ['#ff8fab', '#fff3f6', '#8ed6f5', '#ffe08a', '#c5b0f7', '#a6e6b8', '#ffb98a'];
  const mist = haloTex('rgba(255,255,255,0.75)', 'rgba(255,255,255,0)');
  const steams = [];
  function steam(g, x, y, z, n, size, rise) {      // 小火車的煙、噴泉水霧：往上飄、慢慢變大變淡
    for (let k = 0; k < n; k++) {
      const m = new THREE.SpriteMaterial({ map: mist, transparent: true, depthWrite: false, opacity: 0.3 });
      const sp2 = new THREE.Sprite(m); sp2.raycast = () => {}; g.add(sp2);
      steams.push({ sp: sp2, m, x, y, z, t: k / n, size, rise, dx: (Math.random() - 0.5) * size, dz: (Math.random() - 0.5) * size });
    }
  }
  const poolMat = new THREE.MeshStandardMaterial({ color: '#4cc3ee', emissive: '#1f86b8', emissiveIntensity: 0.2, roughness: 0.15, flatShading: true });
  glowMats.push({ m: poolMat, max: 0.5, base: 0.2 });
  function hill(x, z, r0, H, col) {
    const g = new THREE.Group(); g.position.set(x, SEA - 1.5, z);
    [[0, 0, 1, 1, col], [r0 * 0.75, r0 * 0.2, 0.66, 0.62, '#8fd07a'], [-r0 * 0.8, r0 * 0.1, 0.6, 0.5, '#6fbd72']].forEach(([px, pz, k, h, c]) => { const m = sph(r0 * k, M(c), px, 0, pz, 18, 10); m.scale.y = H / r0 * h / k; m.castShadow = false; m.receiveShadow = false; g.add(m); });
    const t = M('#3f9a63'); for (let k = 0; k < 9; k++) { const a = k * 2.4, d = r0 * (0.35 + (k % 4) * 0.13), y = H * Math.sqrt(Math.max(0, 1 - (d / r0) ** 2)); const c = cone(r0 * 0.05, r0 * 0.2, 6, t, Math.cos(a) * d, y + r0 * 0.07, Math.sin(a) * d); c.castShadow = false; g.add(c); }
    scene.add(g); return g;
  }
  function bigWheel(x, z, rad) {        // 遠方的大摩天輪
    const g = new THREE.Group(), wh = M('#ffffff'); g.position.set(x, SEA, z); g.rotation.y = Math.atan2(-x, -z);
    const cy = rad + 9, rotor = new THREE.Group(); rotor.position.y = cy; g.add(rotor);
    [-1, 1].forEach(sg => { [-1, 1].forEach(sx => g.add(beam(new THREE.Vector3(sx * rad * 0.62, 0, sg * 3.4), new THREE.Vector3(0, cy, sg * 2.2), 0.9, wh))); const rim = mesh(new THREE.TorusGeometry(rad, 0.45, 6, 48), glowMat('#ff6f9c', 1.7, 0.1), 0, 0, sg * 1.7, false); rotor.add(rim); const r2 = mesh(new THREE.TorusGeometry(rad * 0.6, 0.28, 5, 36), glowMat('#ffd43b', 1.7, 0.1), 0, 0, sg * 1.7, false); rotor.add(r2); });
    const cabs = [], N = 16; for (let k = 0; k < N; k++) { const a = k * TAU / N; rotor.add(beam(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, 0), 0.22, wh)); const c = new THREE.Group(); c.add(box(3.4, 2.8, 3.0, glowMat(CANDY[k % 7], 0.9, 0.05), 0, -2.4, 0)); c.add(cone(2.6, 1.3, 6, M('#ffffff'), 0, -0.4, 0)); c.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 0); rotor.add(c); cabs.push(c); }
    const hub = cyl(2.2, 2.2, 5, 14, glowMat('#ff4f87', 1.4, 0.15), 0, 0, 0); hub.rotation.x = Math.PI / 2; rotor.add(hub);
    g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); scene.add(g);
    anims.push(t => { rotor.rotation.z = t * 0.09 * motion; cabs.forEach(c => { c.rotation.z = -rotor.rotation.z; }); });
    return g;
  }
  bigWheel(VOLC.x, VOLC.z, 27);
  hill(20, -190, 34, 17, '#7cc97a');
  hiOnly.push(hill(118, -150, 40, 24, '#86cf84'), hill(64, -215, 48, 30, '#79c58c'), hill(-130, -140, 42, 26, '#83cc7e'), hill(-78, -205, 40, 20, '#90d488'));
  // 遠方山丘剪影
  const silMat = new THREE.MeshBasicMaterial({ color: '#a9d3dd', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes);
  { const r = rng(17); for (let k = 0; k < 22; k++) { const a = (k / 22) * TAU + r() * 0.2, d = 200 + r() * 40; if (Math.abs(a - 4.5) < 0.35) continue; const h = 10 + r() * 18, w = 18 + r() * 20; const m = sph(w, silMat, Math.cos(a) * d, SEA - 1, Math.sin(a) * d, 14, 8); m.scale.y = h / w; m.castShadow = false; m.receiveShadow = false; silhouettes.add(m); } }
  hiOnly.push(silhouettes);
  /* ---------- 海與浪花 ---------- */
  const seaGeo = new THREE.PlaneGeometry(560, 560, 64, 64);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#3aa5d8', flatShading: true, roughness: 0.3, metalness: 0.1 }));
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

  /* ---------- 島的底座：像蛋糕一樣一層一層的彩色圓臺，上面是草地 ---------- */
  function buildIsland(R, seed, lushSide) {
    const g = new THREE.Group(), r = rng(seed), off = Math.floor(r() * 7);
    for (let k = 0; k < 6; k++) { const w = R * (1.1 - k * 0.016); g.add(cyl(w, w * 1.01, 0.62, 30, M(k % 2 ? '#fff6ee' : CANDY[(off + k) % 7 === 1 ? 2 : (off + k) % 7]), 0, -3.42 + k * 0.6, 0)); }
    g.add(cyl(R * 1.22, R * 1.34, 0.9, 26, M('#ffe6b3'), 0, SEA + 0.02, 0, false));    // 沙灘
    // 岸邊的彩色圓球燈和救生圈
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU + 0.1, [x, z] = polar(a, R * 1.13);
      g.add(cyl(0.07, 0.09, 0.7, 6, M('#ffffff'), x, SEA + 0.75, z)); g.add(sph(0.17, k % 2 ? M(CANDY[k % 7]) : glowMat(CANDY[(k + 3) % 7], 1.8, 0.1), x, SEA + 1.2, z, 9, 7));
    }
    for (let k = 0; k < 3; k++) { const [x, z] = polar(r() * 6.28, R * 1.19), t = mesh(new THREE.TorusGeometry(0.26, 0.1, 7, 16), M(k % 2 ? '#ff6f6f' : '#ffffff'), x, SEA + 0.56, z); t.rotation.x = -Math.PI / 2 + 0.2; g.add(t); }
    g.add(cyl(R, R * 1.03, 0.42, 34, M('#7cc95e'), 0, 0.14, 0));
    g.add(cyl(R * 0.97, R * 1.0, 0.16, 34, M('#95dc72'), 0, 0.43, 0));
    g.add(cyl(R * 0.8, R * 0.83, 0.04, 32, M('#a9e685'), 0, SURF - 0.01, 0, false));
    // 花圃
    for (let k = 0; k < 5; k++) {
      const [x, z] = polar(lushSide + (r() - 0.5) * 1.3, R * (0.66 + r() * 0.2));
      const p = cyl(0.6 + r() * 0.6, 0.7 + r() * 0.6, 0.05, 12, M(k % 2 ? '#7fce66' : '#bff09a'), x, SURF + 0.005 + k * 0.007, z, false); g.add(p);
    }
    const fl = ['#ff7fa8', '#ffd43b', '#ffffff', '#b197fc', '#ff9d5c'];
    for (let k = 0; k < 26; k++) { const [x, z] = polar(r() * 6.28, R * (0.82 + r() * 0.14)), h = 0.16 + r() * 0.14; g.add(cyl(0.015, 0.018, h, 4, M('#4f9e4a'), x, SURF + h / 2, z, false)); g.add(ico(0.07 + r() * 0.04, M(fl[k % 5]), x, SURF + h + 0.03, z)); }
    for (let k = 0; k < 8; k++) { const [x, z] = polar(r() * 6.28, R * (0.88 + r() * 0.06)); const b = ico(0.2 + r() * 0.13, M(k % 2 ? '#5fb85a' : '#79c964'), x, SURF + 0.12, z, 1); g.add(b); }
    const foam = mesh(new THREE.RingGeometry(R * 1.25, R * 1.4, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }), 0, SEA + 0.4, 0, false);
    foam.rotation.x = -Math.PI / 2; g.add(foam); foams.push({ m: foam, ph: r() * 6 });
    return { g, r };
  }
  function spring(g, x, y, z, rad) {          // 噴水池
    g.add(cyl(rad * 1.18, rad * 1.25, 0.28, 20, M('#fff6ee'), x, y + 0.14, z)); g.add(cyl(rad, rad, 0.06, 20, poolMat, x, y + 0.28, z, false));
    g.add(cyl(0.09, 0.14, 0.7, 8, M('#ff8fab'), x, y + 0.5, z)); g.add(cyl(rad * 0.45, 0.1, 0.16, 14, M('#ffffff'), x, y + 0.85, z));
    const drops = []; for (let k = 0; k < 8; k++) { const d = sph(0.055, M('#d6f3ff'), x, y + 1, z, 6, 5); d.castShadow = false; g.add(d); drops.push(d); }
    anims.push(t => drops.forEach((d, k) => { const u = (t * 0.8 * motion + k / 8) % 1, a = k * 2.4, w = u * rad * 0.8; d.position.set(x + Math.cos(a) * w, y + 0.95 + u * 1.5 - u * u * 2.1, z + Math.sin(a) * w); }));
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#ffe3a6'), s2 = M('#ffc9a3');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = cyl(0.36, 0.38, 0.06, 7, k % 2 ? s1 : s2, x, SURF + 0.03, z); s.rotation.y = k; s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = cyl(0.34, 0.36, 0.06, 7, s1, x, SURF + 0.03, z); s.castShadow = false; g.add(s); }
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
  function miniTrain(g, x, z, rot) {     // 遊園小火車
    const q = grp(x, z, rot), dk = M('#4a4f63'), gold = M('#ffd43b'); [-0.24, 0.24].forEach(pz => q.add(box(2.6, 0.05, 0.06, dk, 0, 0.05, pz))); for (let k = 0; k < 7; k++) q.add(box(0.1, 0.04, 0.8, M('#b98a5a'), -1.1 + k * 0.37, 0.02, 0));
    const b = cyl(0.26, 0.26, 0.75, 12, M('#e03131'), 0.62, 0.52, 0); b.rotation.z = Math.PI / 2; q.add(b); q.add(box(0.42, 0.72, 0.58, M('#1c7ed6'), 0.08, 0.62, 0), box(0.54, 0.06, 0.7, gold, 0.08, 1.0, 0), cyl(0.09, 0.07, 0.34, 8, gold, 0.8, 0.9, 0), sph(0.1, glowMat('#fff2b0', 2.4, 0.2), 1.03, 0.56, 0, 8, 6));
    q.add(box(0.85, 0.36, 0.56, M('#40c057'), -0.75, 0.42, 0)); [[-0.95, '#ffb703'], [-0.55, '#ff8fab']].forEach(([px, c]) => q.add(sph(0.14, M(c), px, 0.72, 0, 9, 7)));
    [-1.0, -0.5, 0.1, 0.5, 0.85].forEach(px => [-0.28, 0.28].forEach(pz => { const w = cyl(0.13, 0.13, 0.06, 12, dk, px, 0.18, pz); w.rotation.x = Math.PI / 2; q.add(w); }));
    steam(q, 0.8, 1.15, 0, MOBILE ? 1 : 3, 0.5, 1.1); g.add(q);
  }
  function bench(g, x, z, rot) {
    const q = grp(x, z, rot), w = M('#ff9fb8');
    q.add(box(1, 0.08, 0.36, w, 0, 0.38, 0)); q.add(box(1, 0.3, 0.06, w, 0, 0.6, -0.16));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {       // 禮物盒
    [[0, 0.25, 0, 0.5, '#ff6f91', '#ffffff', 0], [0.46, 0.2, 0.1, 0.4, '#4dabf7', '#ffd43b', 0.2], [0.05, 0.67, 0, 0.34, '#ffd43b', '#e03131', 0.5]].forEach(([dx, y, dz, w, c, rb, ro]) => { const q = new THREE.Group(); q.position.set(x + dx, SURF + y, z + dz); q.rotation.y = ro; q.add(box(w, w, w, M(c), 0, 0, 0), box(w * 1.03, w * 1.03, w * 0.2, M(rb), 0, 0, 0), box(w * 0.2, w * 1.03, w * 1.03, M(rb), 0, 0, 0)); g.add(q); });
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
  function tree(g, x, z, s) {      // 修成圓球的樹
    const q = grp(x, z, x * 3);
    q.add(cyl(0.09 * s, 0.12 * s, 0.9 * s, 7, M('#a9764a'), 0, 0.45 * s, 0)); q.add(ico(0.72 * s, M('#4fb35c'), 0, 1.35 * s, 0, 1)); q.add(ico(0.48 * s, M('#69c86c'), 0, 2.15 * s, 0, 1)); q.add(ico(0.28 * s, M('#86d97c'), 0, 2.72 * s, 0, 1));
    for (let k = 0; k < 6; k++) q.add(sph(0.06 * s, glowMat(['#ff8fab', '#ffe066', '#74c0fc'][k % 3], 2, 0.1), Math.cos(k * 1.05) * 0.7 * s, (1.25 + (k % 3) * 0.16) * s, Math.sin(k * 1.05) * 0.7 * s, 6, 5));
    g.add(q);
  }
  function plum(g, x, z, s) {      // 棉花糖樹
    const q = grp(x, z, 0);
    q.add(cyl(0.09 * s, 0.15 * s, 1.4 * s, 7, M('#fff1e0'), 0, 0.7 * s, 0));
    [[0, 2.0, 0, 0.72, '#ffb3cd'], [0.6, 1.72, 0.12, 0.48, '#ffd0e0'], [-0.58, 1.75, 0.1, 0.5, '#c8e7ff'], [0.1, 2.55, -0.08, 0.46, '#ffe3ee']].forEach(([px, py, pz, r, c]) => q.add(ico(r * s, M(c), px * s, py * s, pz * s, 1)));
    g.add(q); return q;
  }
  function balls(g, x, z, n, r) {  // 一堆大大小小的實驗球
    const cs = ['#ff6b6b', '#ffd43b', '#4dabf7', '#ffffff', '#845ef7', '#51cf66'];
    for (let k = 0; k < n; k++) { const w = 0.2 + r() * 0.22, a = k * 2.4, d = 0.25 + Math.sqrt(k) * 0.3; g.add(sph(w, M(cs[k % 6]), x + Math.cos(a) * d, SURF + w * 0.95, z + Math.sin(a) * d, 12, 9)); }
  }
  function startGate(g, x, z, rot) {     // 終點拱門：黑白格旗與倒數燈
    const q = grp(x, z, rot), dk = M('#2b3040'), wh = M('#ffffff');
    [-1, 1].forEach(sg => { q.add(cyl(0.1, 0.13, 2.6, 8, M('#e03131'), sg * 1.05, 1.3, 0)); q.add(sph(0.16, M('#ffd43b'), sg * 1.05, 2.7, 0, 9, 7)); });
    for (let r = 0; r < 2; r++) for (let c = 0; c < 9; c++) q.add(box(0.234, 0.234, 0.1, (r + c) % 2 ? dk : wh, -0.94 + c * 0.235, 2.1 + r * 0.234, 0));
    const lights = ['#ff5a5a', '#ffd43b', '#51cf66'].map((c, k) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.2 }); q.add(sph(0.13, m, -0.4 + k * 0.4, 1.86, 0.06, 9, 7)); return m; });
    anims.push(t => { const on = Math.floor(t * 0.9 * motion) % 4; lights.forEach((m, k) => { m.emissiveIntensity = on === k || on === 3 && k === 2 ? 1.8 : 0.12; }); });
    for (let c = 0; c < 8; c++) for (let r = 0; r < 2; r++) q.add(box(0.24, 0.02, 0.24, (r + c) % 2 ? dk : wh, -0.84 + c * 0.24, 0.02, -0.12 + r * 0.24));
    g.add(q); return q;
  }
  function balloonCart(g, x, z, r, rad) {      // 氣球車
    const q = grp(x, z, r() * 6.28); g.add(q); q.add(box(0.9, 0.5, 0.55, M('#ffffff'), 0, 0.55, 0), box(0.94, 0.12, 0.6, M('#ff6f91'), 0, 0.78, 0));
    [-0.3, 0.3].forEach(px => [-0.3, 0.3].forEach(pz => { const w = cyl(0.17, 0.17, 0.05, 12, M('#4a4f63'), px, 0.18, pz); w.rotation.x = Math.PI / 2; q.add(w); }));
    const top = new THREE.Group(); q.add(top); for (let k = 0; k < 9; k++) { const a = k * 2.4, d = 0.16 + Math.sqrt(k) * 0.17, px = Math.cos(a) * d, pz = Math.sin(a) * d, y = 2.35 - d * 0.7 + (k % 2) * 0.18; const b = sph(0.23, glowMat(CANDY[k % 7 === 1 ? 0 : k % 7], 0.7, 0.05), px, y, pz, 10, 8); b.scale.y = 1.2; top.add(b, beam(new THREE.Vector3(0, 0.8, 0), new THREE.Vector3(px, y - 0.25, pz), 0.01, M('#ffffff'))); }
    anims.push(t => { top.rotation.z = Math.sin(t * 1.1 + x) * 0.05 * motion; });
  }
  function cottage(g, x, z, rot, wall, roof) {     // 條紋屋頂的售票亭
    const q = grp(x, z, rot); q.add(cyl(0.85, 0.9, 1.3, 8, M('#fff8ef'), 0, 0.65, 0)); q.add(cyl(0.93, 0.93, 0.14, 8, M(roof), 0, 0.07, 0));
    for (let k = 0; k < 8; k++) { const w = mesh(new THREE.ConeGeometry(1.2, 0.95, 2, 1, false, k * TAU / 8, TAU / 8), M(k % 2 ? '#ffffff' : roof, { side: THREE.DoubleSide }), 0, 1.75, 0); q.add(w); q.add(sph(0.1, k % 2 ? M(roof) : M('#ffffff'), Math.sin((k + 0.5) * TAU / 8) * 1.1, 1.28, Math.cos((k + 0.5) * TAU / 8) * 1.1, 7, 5)); }
    q.add(sph(0.13, glowMat('#ffd43b', 2.2, 0.2), 0, 2.3, 0, 9, 7)); q.add(box(0.75, 0.45, 0.06, glowMat('#ffe9a8', 2.0, 0.1), 0, 0.85, 0.82), box(0.95, 0.08, 0.3, M(roof), 0, 0.58, 0.9));
    g.add(q); return q;
  }
  function circus(g, x, z, rot) {     // 馬戲團帳篷
    const q = grp(x, z, rot);
    for (let k = 0; k < 12; k++) { const m = M(k % 2 ? '#ffffff' : '#7c4dff', { side: THREE.DoubleSide }); q.add(mesh(new THREE.CylinderGeometry(1.15, 1.2, 1.0, 2, 1, true, k * TAU / 12, TAU / 12), m, 0, 0.5, 0)); q.add(mesh(new THREE.ConeGeometry(1.4, 1.15, 2, 1, true, k * TAU / 12, TAU / 12), m, 0, 1.55, 0)); }
    q.add(cyl(0.03, 0.03, 0.7, 5, M('#ffffff'), 0, 2.4, 0)); const f = box(0.42, 0.24, 0.03, M('#ff5c8a'), 0.23, 2.6, 0); q.add(f); q.add(box(0.6, 0.75, 0.05, glowMat('#ffdf8a', 1.8, 0.1), 0, 0.38, 1.17));
    g.add(q); return q;
  }
  function bunting(g, x1, z1, x2, z2) {
    g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x1, SURF + 1.35, z1)); g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x2, SURF + 1.35, z2));
    const cols = ['#ff5c5c', '#ffd43b', '#4dabf7', '#ff8fab', '#845ef7'];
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
    const aw = box(1.6, 0.08, 1.0, M(k ? '#4dabf7' : '#ff6f91'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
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
  function turret(q, x, z, r, h, col) { q.add(cyl(r, r * 1.08, h, 10, M('#fff8f2'), x, h / 2, z)); q.add(cyl(r * 1.22, r, 0.22, 10, M('#ffd9e4'), x, h, z)); q.add(cone(r * 1.3, r * 3, 10, M(col), x, h + r * 1.55, z)); q.add(sph(0.08, glowMat('#ffd43b', 2.2, 0.2), x, h + r * 3.1, z, 7, 5)); q.add(box(0.16, 0.34, 0.06, glowMat('#ffe9a8', 2.0, 0.08), x, h * 0.72, z + r * 1.02)); }
  function landTower() {       // 中央：疾風城堡鐘塔
    const q = grp(0, 0, 0), wh = M('#fff8f2');
    q.add(cyl(2.75, 2.95, 0.35, 16, M('#ffd9e4'), 0, 0.17, 0)); q.add(cyl(2.45, 2.55, 0.25, 16, wh, 0, 0.45, 0));
    q.add(cyl(1.45, 1.6, 5.8, 12, wh, 0, 3.4, 0)); [1.0, 2.0, 4.9, 5.9].forEach((y, k) => q.add(cyl(1.6, 1.62, 0.2, 12, M(k % 2 ? '#8ed6f5' : '#ff8fab'), 0, y, 0)));
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4 * 1.0; turret(q, Math.cos(a) * 2.05, Math.sin(a) * 2.05, 0.42, 3.4 + (k % 2) * 0.7, k % 2 ? '#5b7fe0' : '#ff6f9c'); }
    q.add(cyl(1.85, 1.55, 0.3, 12, M('#ffd9e4'), 0, 6.45, 0)); for (let k = 0; k < 12; k++) { const a = k * TAU / 12; q.add(box(0.26, 0.26, 0.2, wh, Math.cos(a) * 1.72, 6.72, Math.sin(a) * 1.72)); }
    C.islands.forEach(isl => {
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]);
      const m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true });
      const fr = box(0.92, 2.5, 0.1, M('#ffe08a'), Math.cos(a) * 1.56, 3.45, Math.sin(a) * 1.56); fr.rotation.y = faceOut(a); q.add(fr);
      const pn = box(0.7, 2.3, 0.12, m, Math.cos(a) * 1.62, 3.45, Math.sin(a) * 1.62); pn.rotation.y = faceOut(a); q.add(pn);
      towerPanels[isl.id] = m;
    });
    q.add(box(2.1, 1.7, 2.1, wh, 0, 7.45, 0));
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, cx = Math.cos(a) * 1.07, cz = Math.sin(a) * 1.07;
      const face = new THREE.Group(); face.position.set(cx, 7.45, cz); face.rotation.y = faceOut(a);
      const rim = cyl(0.74, 0.74, 0.06, 20, M('#ffd43b'), 0, 0, -0.01); rim.rotation.x = Math.PI / 2; const disc = cyl(0.63, 0.63, 0.08, 20, glowMat('#fffbe8', 0.7, 0), 0, 0, 0); disc.rotation.x = Math.PI / 2; face.add(rim, disc);
      const hh = box(0.06, 0.34, 0.04, M('#222'), 0, 0.15, 0.06), mh = box(0.04, 0.5, 0.04, M('#222'), 0, 0.23, 0.08);
      const hp = new THREE.Group(), mp = new THREE.Group(); hp.position.z = 0.02; mp.position.z = 0.02; hp.add(hh); mp.add(mh); face.add(hp, mp);
      clockHands.push({ hp, mp }); q.add(face);
    }
    const roof = cone(1.85, 2.6, 4, M('#5b7fe0'), 0, 9.6, 0); roof.rotation.y = Math.PI / 4; q.add(roof); q.add(cyl(0.04, 0.04, 1.1, 6, M('#ffffff'), 0, 11.3, 0));
    // 塔頂的風速旗：隨風擺動
    const flag = new THREE.Group(); flag.position.set(0, 11.6, 0); q.add(flag); for (let k = 0; k < 5; k++) flag.add(box(0.24, 0.42 - k * 0.05, 0.04, M(k % 2 ? '#ffffff' : '#ff4f87'), 0.14 + k * 0.24, 0, 0));
    anims.push(t => { flag.rotation.y = 0.4 + Math.sin(t * 0.7) * 0.25 * motion; flag.children.forEach((c, k) => { c.position.z = Math.sin(t * 5 * motion - k * 0.9) * 0.05 * k; }); });
    return q;
  }
  function carousel(g, x, z, rot) {        // 旋轉木馬：路徑長很長，位移是 0
    const q = grp(x, z, rot); g.add(q); q.add(cyl(1.85, 1.95, 0.22, 24, M('#ffd9e4'), 0, 0.11, 0)); q.add(cyl(1.75, 1.75, 0.06, 24, M('#fff8ef'), 0, 0.25, 0));
    const rot2 = new THREE.Group(); q.add(rot2); rot2.add(cyl(0.34, 0.42, 2.2, 12, glowMat('#ffd98a', 0.9, 0.1), 0, 1.35, 0));
    for (let k = 0; k < 12; k++) { rot2.add(mesh(new THREE.ConeGeometry(2.05, 0.95, 2, 1, false, k * TAU / 12, TAU / 12), M(k % 2 ? '#ffffff' : '#ff6f9c', { side: THREE.DoubleSide }), 0, 2.95, 0)); const a = (k + 0.5) * TAU / 12; rot2.add(sph(0.09, glowMat('#ffe066', 2.4, 0.25), Math.sin(a) * 1.95, 2.48, Math.cos(a) * 1.95, 7, 5)); }
    rot2.add(sph(0.18, M('#ffd43b'), 0, 3.5, 0, 9, 7)); const hs = [];
    for (let k = 0; k < 6; k++) { const a = k * TAU / 6, h = new THREE.Group(), c = M(['#ffffff', '#c8e7ff', '#ffe3a6', '#ffd0e0', '#d8c9ff', '#c9f2d0'][k]), px = Math.cos(a) * 1.3, pz = Math.sin(a) * 1.3; rot2.add(cyl(0.025, 0.025, 2.2, 5, M('#ffd43b'), px, 1.35, pz)); h.position.set(px, 0.9, pz); h.rotation.y = -a;
      const b = sph(0.2, c, 0, 0, 0, 9, 7); b.scale.set(0.75, 0.8, 1.5); h.add(b); h.add(beam(new THREE.Vector3(0, 0.05, 0.2), new THREE.Vector3(0, 0.34, 0.36), 0.075, c)); const hd = sph(0.1, c, 0, 0.36, 0.44, 8, 6); hd.scale.z = 1.5; h.add(hd); h.add(box(0.05, 0.3, 0.16, M('#ff8fab'), 0, 0.26, 0.24), box(0.26, 0.07, 0.2, M('#5b7fe0'), 0, 0.17, -0.03)); [[-0.08, 0.2], [0.08, 0.2], [-0.08, -0.2], [0.08, -0.2]].forEach(([lx, lz]) => h.add(cyl(0.03, 0.03, 0.28, 5, c, lx, -0.2, lz))); rot2.add(h); hs.push(h); }
    anims.push(t => { rot2.rotation.y = -t * 0.45 * motion; hs.forEach((h, k) => { h.position.y = 0.92 + Math.sin(t * 2 * motion + k * 2.1) * 0.16; }); });
    return q;
  }
  function landMaze() {       // 1-1 樹籬藏寶迷宮：紅腳印是路徑長，金箭頭是位移
    const q = grp(0, 0, 0), N = 5, cs = 0.88, half = N * cs / 2, C2 = (c, r) => [(c + 0.5) * cs - half, (r + 0.5) * cs - half];
    q.add(box(N * cs + 0.6, 0.3, N * cs + 0.6, M('#fff6ee'), 0, 0.15, 0)); q.add(box(N * cs + 0.36, 0.08, N * cs + 0.36, M('#ffe6b3'), 0, 0.32, 0)); const F = 0.36;
    const way = [[0, 4], [1, 4], [2, 4], [2, 3], [1, 3], [0, 3], [0, 2], [1, 2], [1, 1], [0, 1], [0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [3, 2], [3, 3], [4, 3], [4, 2], [4, 1], [4, 0]];
    const open = new Set(); way.forEach((w, k) => { if (k) { open.add([way[k - 1], w].map(String).join('|')); open.add([w, way[k - 1]].map(String).join('|')); } });
    const hd = [M('#3f9e54'), M('#4bb060')]; let hk = 0;
    const wall = (x, z, along) => { const b = box(along ? cs + 0.16 : 0.18, 0.4, along ? 0.18 : cs + 0.16, hd[hk++ % 2], x, F + 0.2, z); q.add(b); if (hk % 5 === 0) q.add(ico(0.07, M(hk % 2 ? '#ff8fab' : '#ffffff'), x, F + 0.44, z)); };
    for (let c = 0; c < N; c++) for (let r = 0; r < N; r++) { const [x, z] = C2(c, r); if (c < N - 1 && !open.has([[c, r], [c + 1, r]].map(String).join('|'))) wall(x + cs / 2, z, false); if (r < N - 1 && !open.has([[c, r], [c, r + 1]].map(String).join('|'))) wall(x, z + cs / 2, true); if (c === 0) wall(x - cs / 2, z, false); if (c === N - 1) wall(x + cs / 2, z, false); if (r === 0) wall(x, z - cs / 2, true); if (r === N - 1 && c !== 0) wall(x, z + cs / 2, true); }
    const pts = [[C2(0, 4)[0], half + 0.35], ...way.map(w => C2(...w))].map(([x, z]) => new THREE.Vector3(x, F + 0.03, z)), cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + pts[k].distanceTo(pts[k - 1])); const Lw = cum[cum.length - 1];
    const at = d => { let k = 1; while (k < pts.length - 1 && cum[k] < d) k++; return pts[k - 1].clone().lerp(pts[k], clamp((d - cum[k - 1]) / (cum[k] - cum[k - 1]), 0, 1)); };
    for (let d = 0.2; d < Lw - 0.3; d += 0.3) { const p = at(d), f = cyl(0.07, 0.07, 0.03, 8, glowMat('#ff4f6d', 1.6, 0.25), p.x, F + 0.03, p.z); f.castShadow = false; q.add(f); }
    // 寶箱與入口旗
    const [ex, ez] = C2(4, 0), [sx] = C2(0, 4), sz = half + 0.35; const ch = new THREE.Group(); ch.position.set(ex, F, ez); ch.rotation.y = -0.6; q.add(ch); ch.add(box(0.56, 0.32, 0.4, M('#a35c2a'), 0, 0.18, 0), box(0.6, 0.06, 0.44, M('#ffd43b'), 0, 0.35, 0)); const lid = box(0.56, 0.1, 0.4, M('#8a4a20'), 0, 0.52, -0.2); lid.rotation.x = -0.9; ch.add(lid); for (let k = 0; k < 6; k++) ch.add(sph(0.08, glowMat('#ffd43b', 1.6, 0.35), -0.18 + (k % 3) * 0.18, 0.42, -0.06 + (k >> 1) * 0.06, 7, 5));
    q.add(cyl(0.04, 0.04, 1.5, 6, M('#ffffff'), sx - 0.38, 1.0, sz)); q.add(box(0.5, 0.3, 0.03, M('#ff4f6d'), sx - 0.12, 1.6, sz));
    // 位移：金色大箭頭，從入口直直指向寶箱
    const a = new THREE.Vector3(sx, 2.15, sz), b = new THREE.Vector3(ex, 2.15, ez), gold = glowMat('#ffc21a', 1.3, 0.35), dir = b.clone().sub(a).normalize(), tip = b.clone().addScaledVector(dir, -0.55); q.add(beam(a, tip, 0.13, gold)); const hd2 = cone(0.36, 0.75, 10, gold, 0, 0, 0); hd2.position.copy(b).addScaledVector(dir, -0.3); hd2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); q.add(hd2); [a, b].forEach(p => q.add(beam(new THREE.Vector3(p.x, F, p.z), new THREE.Vector3(p.x, 2.1, p.z), 0.03, M('#ffffff'))));
    // 寶箱上方的定位大頭針
    const pin = new THREE.Group(); q.add(pin); pin.add(sph(0.52, M('#ff4f6d'), 0, 0.75, 0, 16, 12)); const pc = cone(0.42, 0.95, 14, M('#ff4f6d'), 0, 0.02, 0); pc.rotation.x = Math.PI; pin.add(pc); pin.add(sph(0.24, glowMat('#ffffff', 1.4, 0.1), 0, 0.78, 0.36, 10, 8));
    const kid = new THREE.Group(); kid.add(cyl(0.1, 0.14, 0.3, 8, M('#1c7ed6'), 0, 0.15, 0), sph(0.13, M('#f4c58f'), 0, 0.42, 0, 9, 7), cone(0.16, 0.18, 8, M('#ffd43b'), 0, 0.6, 0)); q.add(kid);
    anims.push(t => { const tm = t * motion, d = Math.min(Lw, (tm * 1.0) % (Lw + 2.5)), p = at(d), p2 = at(Math.min(Lw, d + 0.1)); kid.position.set(p.x, F + Math.abs(Math.sin(tm * 8)) * 0.05, p.z); if (p2.distanceTo(p) > 0.01) kid.rotation.y = Math.atan2(p2.x - p.x, p2.z - p.z); pin.position.set(ex, 3.55 + Math.sin(tm * 1.8) * 0.16, ez); pin.rotation.y = tm * 0.8; });
    return q;
  }
  function raceCar(col, s) { const c = new THREE.Group(), dk = M('#22252e'); c.add(box(0.3, 0.12, 0.72, M(col), 0, 0.14, 0), box(0.2, 0.12, 0.26, M('#ffffff'), 0, 0.25, -0.03), box(0.42, 0.04, 0.12, M(col), 0, 0.34, -0.34), box(0.06, 0.12, 0.05, dk, 0, 0.27, -0.33)); [[-0.18, 0.22], [0.18, 0.22], [-0.18, -0.22], [0.18, -0.22]].forEach(([x, z]) => { const w = cyl(0.1, 0.1, 0.08, 10, dk, x, 0.1, z); w.rotation.z = Math.PI / 2; c.add(w); }); c.scale.setScalar(s); return c; }
  function landRace() {        // 1-2 疾風賽車場：環形跑道、直線道、速度儀表板
    const q = grp(0, 0, 0), dk = M('#4a5060'), wh = M('#ffffff'), EZ = 0.86;
    const oval = (r, h, mat, y) => { const c = cyl(r, r * 1.02, h, 36, mat, 0, y, -0.25); c.scale.z = EZ; q.add(c); return c; };
    oval(2.75, 0.35, wh, 0.17); oval(2.62, 0.08, dk, 0.38); oval(1.62, 0.12, M('#8fdc72'), 0.4);
    for (let k = 0; k < 40; k++) { const a = k * TAU / 40, m = M(k % 2 ? '#ffffff' : '#f03e3e'); [[2.66, 0.42], [1.62, 0.26]].forEach(([r, w]) => { const b = box(w, 0.08, 0.12, m, Math.cos(a) * r, 0.44, Math.sin(a) * r * EZ - 0.25); b.rotation.y = -a + Math.PI / 2; b.castShadow = false; q.add(b); }); if (k % 2) { const d = box(0.2, 0.02, 0.05, wh, Math.cos(a) * 2.13, 0.43, Math.sin(a) * 2.13 * EZ - 0.25); d.rotation.y = -a + Math.PI / 2; d.castShadow = false; q.add(d); } }
    // 直線道（藍車來回）
    q.add(box(5.0, 0.12, 0.62, dk, 0, 0.12, 2.72)); for (let k = 0; k < 11; k++) q.add(box(0.05, 0.03, k % 5 ? 0.22 : 0.56, wh, -2.3 + k * 0.46, 0.19, 2.72));
    // 起跑線與拱門
    for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) q.add(box(0.16, 0.02, 0.23, (r + c) % 2 ? M('#22252e') : wh, -0.08 + r * 0.16, 0.435, 1.27 + c * 0.23));
    // 儀表板
    const dial = new THREE.Group(); dial.position.set(0, 3.75, -0.55); q.add(dial); q.add(cyl(0.2, 0.32, 2.2, 10, wh, 0, 1.5, -0.75)); const cs = (r, z, m) => { const c = cyl(r, r, 0.22, 32, m, 0, 0, z); c.rotation.x = Math.PI / 2; dial.add(c); }; cs(1.85, -0.08, M('#f03e3e')); cs(1.66, 0.0, glowMat('#fdfdff', 0.45, 0.05));
    for (let k = 0; k <= 10; k++) { const a = Math.PI * 1.22 - k * Math.PI * 1.44 / 10, r = 1.36, b = box(k % 5 ? 0.2 : 0.34, 0.09, 0.05, glowMat(k < 5 ? '#37b24d' : k < 8 ? '#f59f00' : '#f03e3e', 1.6, 0.2), Math.cos(a) * r, Math.sin(a) * r, 0.14); b.rotation.z = a; dial.add(b); }
    const nd = new THREE.Group(); nd.position.z = 0.2; nd.add(box(1.15, 0.12, 0.06, M('#22252e'), 0.42, 0, 0)); dial.add(nd); const hb = cyl(0.2, 0.2, 0.16, 14, M('#f03e3e'), 0, 0, 0.22); hb.rotation.x = Math.PI / 2; dial.add(hb);
    const red = raceCar('#f03e3e', 1.05), yel = raceCar('#ffd43b', 1.0), blue = raceCar('#1c7ed6', 1.0); q.add(red, yel, blue);
    anims.push(t => { const tm = t * motion; [[red, tm * 0.95, 2.36], [yel, tm * 0.7 + 2.2, 1.95]].forEach(([c, a, r]) => { c.position.set(Math.cos(a) * r, 0.42, -Math.sin(a) * r * EZ - 0.25); c.rotation.y = a + 0; c.rotation.y = Math.atan2(-Math.sin(a), -Math.cos(a) * EZ); });
      const u = (tm * 0.16) % 2, x = u < 1 ? u : 2 - u; blue.position.set(-2.05 + x * 4.1, 0.18, 2.72); blue.rotation.y = u < 1 ? Math.PI / 2 : -Math.PI / 2;
      nd.rotation.z = Math.PI * 1.22 - Math.PI * 1.44 * (0.55 + Math.sin(tm * 0.8) * 0.33 + Math.sin(tm * 2.3) * 0.05); });
    return q;
  }
  function landCoaster() {       // 1-3 雲霄飛車大迴圈：依高度算速度，越低越快
    const q = grp(0, 0, 0), wh = M('#ffffff'), vi = M('#7c4dff'); q.add(cyl(2.85, 2.95, 0.24, 24, M('#efe7ff'), 0, 0.12, 0));
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z), LC = [0.1, 1.95, 1.3];
    const ctl = [V3(-2.35, 0.75, 1.0), V3(-2.5, 1.35, -0.2), V3(-2.05, 3.2, -1.4), V3(-0.8, 5.2, -2.05), V3(0.7, 5.5, -2.1), V3(1.95, 4.3, -1.5), V3(2.5, 1.9, -0.3), V3(1.9, 0.75, 0.8), V3(0.95, 0.62, 1.05),
      V3(LC[0], 0.68, 1.12), V3(LC[0] - 1.27, LC[1], 1.2), V3(LC[0], 3.22, 1.3), V3(LC[0] + 1.27, LC[1], 1.42), V3(LC[0], 0.68, 1.55), V3(-1.2, 0.66, 1.6)];
    const cv = new THREE.CatmullRomCurve3(ctl, true, 'centripetal'), N = 260, P = cv.getSpacedPoints(N), LEN = cv.getLength(), T = P.map((p, k) => P[(k + 1) % N].clone().sub(P[(k - 1 + N) % N]).normalize()), S2 = [];
    for (let k = 0; k <= N; k++) { const h = Math.hypot(T[k].x, T[k].z); let v = h > 0.25 ? V3(T[k].z / h, 0, -T[k].x / h) : S2[k - 1].clone(); if (k && v.dot(S2[k - 1]) < 0) v.negate(); S2.push(v); }
    const rail = sgn => { const pts = []; for (let k = 0; k < N; k += 2) pts.push(P[k].clone().addScaledVector(S2[k], sgn * 0.17)); return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 220, 0.05, 5, true), glowMat('#ff4f87', 0.55, 0.05), 0, 0, 0); }; q.add(rail(1), rail(-1));
    for (let k = 0; k < N; k += 5) { q.add(beam(P[k].clone().addScaledVector(S2[k], 0.19), P[k].clone().addScaledVector(S2[k], -0.19), 0.028, wh)); }
    for (let k = 4; k < N; k += 11) { const p = P[k], inLoop = p.z > 0.95; if (inLoop || p.y < 0.9) continue; q.add(beam(V3(p.x, 0.2, p.z), V3(p.x, p.y - 0.05, p.z), 0.055, k % 2 ? wh : vi)); if (p.y > 3) q.add(beam(V3(p.x * 0.62, 0.2, p.z * 0.35), V3(p.x, p.y * 0.8, p.z), 0.04, wh)); }
    [-1, 1].forEach(sg => q.add(beam(V3(LC[0] + sg * 1.75, 0.2, 1.32), V3(LC[0] + sg * 1.32, LC[1], 1.32), 0.06, vi)));
    // 車站
    q.add(box(1.0, 0.08, 0.5, M('#ffd43b'), -1.35, 1.6, 2.15), box(1.0, 0.25, 0.4, wh, -1.35, 0.36, 2.15)); [-0.42, 0.42].forEach(x => q.add(cyl(0.04, 0.04, 1.2, 6, wh, -1.35 + x, 1.0, 2.15)));
    const at = d => { const u = ((d / LEN) % 1 + 1) % 1 * N, k = Math.floor(u), f = u - k, n = (k + 1) % N; return { p: P[k].clone().lerp(P[n], f), t: T[k].clone().lerp(T[n], f).normalize(), s: S2[k] }; };
    // 速度：上坡由鏈條慢慢拉，過了最高點以後照高度變快
    let top = 0; P.forEach((p, k) => { if (p.y > P[top].y) top = k; }); const vAt = d => { const u = ((d / LEN) % 1 + 1) % 1 * N, y = P[Math.floor(u)].y; return u < top ? 1.15 : Math.sqrt(1.1 + 2 * 2.1 * Math.max(0, P[top].y - y)); };
    for (let d = top / N * LEN, n = 0; d < LEN && n < 60; n++) { const o = at(d), up = o.s.clone().cross(o.t); if (up.y < 0 && o.p.z < 0.95) up.negate(); const m = sph(0.065, glowMat('#ffe066', 2.2, 0.5), o.p.x, o.p.y - 0.17, o.p.z, 7, 5); m.castShadow = false; q.add(m); d += vAt(d) * 0.14; }
    const cars = [0, 1, 2].map(k => { const c = new THREE.Group(); c.add(box(0.36, 0.2, 0.46, M(['#ffb703', '#1c7ed6', '#40c057'][k]), 0, 0.17, 0), box(0.3, 0.18, 0.08, wh, 0, 0.32, -0.17)); [-0.09, 0.09].forEach(x => c.add(sph(0.075, M('#f4c58f'), x, 0.38, 0, 7, 5))); q.add(c); return c; });
    let D = top / N * LEN * 0.6; const mt = new THREE.Matrix4();
    anims.push((t, dt) => { D = (D + vAt(D) * dt * motion) % LEN; cars.forEach((c, k) => { const o = at(D - k * 0.52), up = o.t.clone().cross(o.s); const right = o.s.clone(); if (up.y < 0 && !(o.p.z > 0.95 && o.p.y > 1.7)) { up.negate(); right.negate(); } mt.makeBasis(right, up, o.t); c.position.copy(o.p); c.quaternion.setFromRotationMatrix(mt); }); });
    return q;
  }
  function landDrop() {       // 1-4 自由落體塔與真空管
    const q = grp(0, 0, 0), wh = M('#ffffff'), cy = M('#22b8cf'); q.add(cyl(2.6, 2.75, 0.3, 20, M('#d9f5fa'), 0, 0.15, 0)); const X = -0.75, H = 6.3;
    [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]].forEach(([x, z]) => q.add(box(0.12, H, 0.12, wh, X + x, 0.3 + H / 2, z))); for (let k = 0; k < 10; k++) { const y = 0.6 + k * 0.62; [[0, 0.32, 0], [0, -0.32, 0], [0.32, 0, 1], [-0.32, 0, 1]].forEach(([x, z, r], j) => { const b = box(0.8, 0.07, 0.07, cy, X + x, y, z); b.rotation.set(0, r ? Math.PI / 2 : 0, 0); b.rotateZ((k + j) % 2 ? 0.65 : -0.65); b.castShadow = false; q.add(b); }); }
    q.add(cyl(0.75, 0.6, 0.35, 12, M('#ff4f87'), X, H + 0.45, 0)); const star = new THREE.Group(); star.position.set(X, H + 1.05, 0); for (let k = 0; k < 5; k++) { const c = cone(0.17, 0.5, 4, glowMat('#ffd43b', 2.2, 0.35), 0, 0.26, 0), pv = new THREE.Group(); pv.rotation.z = k * TAU / 5; pv.add(c); star.add(pv); } q.add(star);
    // 座艙
    const gon = new THREE.Group(); q.add(gon); const ring = mesh(new THREE.TorusGeometry(0.82, 0.15, 8, 24), M('#ff4f87'), 0, 0, 0); ring.rotation.x = Math.PI / 2; gon.add(ring); for (let k = 0; k < 8; k++) { const a = k * TAU / 8, s1 = new THREE.Group(); s1.position.set(Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0); s1.rotation.y = faceOut(a); s1.add(box(0.32, 0.4, 0.1, M('#ffd43b'), 0, 0.1, -0.08), box(0.32, 0.08, 0.28, M('#ffd43b'), 0, -0.1, 0.08), cyl(0.08, 0.1, 0.24, 7, M(CANDY[k % 7 === 1 ? 2 : k % 7]), 0, 0.06, 0.07), sph(0.09, M('#f4c58f'), 0, 0.27, 0.07, 7, 6)); gon.add(s1); }
    // 真空管：羽毛和保齡球一起落下
    const TX = 1.45, TH = 5.6; q.add(cyl(0.78, 0.85, 0.3, 18, M('#4a5568'), TX, 0.45, 0.15)); q.add(cyl(0.78, 0.72, 0.28, 18, M('#4a5568'), TX, 0.6 + TH + 0.1, 0.15)); const gl = cyl(0.68, 0.68, TH, 20, new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }), TX, 0.6 + TH / 2, 0.15); gl.castShadow = false; q.add(gl);
    const yT = 0.6 + TH - 0.45, yB = 0.95, h = yT - yB; [0, 1, 2, 3].forEach(k => { const r = mesh(new THREE.TorusGeometry(0.71, 0.04, 6, 24), glowMat('#ffd43b', 1.8, 0.3), TX, yT - h * k * k / 9, 0.15); r.rotation.x = Math.PI / 2; q.add(r); });   // 1：4：9 的刻度
    const ball = sph(0.23, M('#3b5bdb', { roughness: 0.3 }), TX - 0.27, yT, 0.15, 14, 10), fe = new THREE.Group(); const f1 = sph(0.13, M('#ffffff'), 0, 0, 0, 10, 8); f1.scale.set(0.9, 2.3, 0.25); fe.add(f1, cyl(0.018, 0.018, 0.8, 5, M('#e8590c'), 0, -0.1, 0.03)); fe.rotation.z = 0.35; q.add(ball, fe);
    const fall = (tm, per, up, hold, drop) => { const u = tm % per; if (u < up) return ease(u / up); if (u < up + hold) return 1; const f = (u - up - hold) / drop; return f < 1 ? 1 - f * f : 0; };
    anims.push(t => { const tm = t * motion, a = motion ? fall(tm, 9, 4.2, 1.1, 1.25) : 0.7, b = motion ? fall(tm + 4, 7, 2.6, 0.9, 1.5) : 0.6; gon.position.set(X, 0.95 + a * (H - 1.5), 0); gon.rotation.y = 0.2; ball.position.y = yB + b * h; fe.position.set(TX + 0.28, yB + b * h, 0.2); star.rotation.y = tm; });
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
  const LAND = { center: landTower, 'island-01': landMaze, 'island-02': landRace, 'island-03': landCoaster, 'island-04': landDrop };
  const LAND_ROT = { 'island-01': -0.95, 'island-02': 0.95, 'island-03': -0.6, 'island-04': 0.6 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 2.9, 'island-01': 2.9, 'island-02': 3.0, 'island-03': 2.9, 'island-04': 2.7 };
  const PICKS = { center: ['coin'], 'island-01': ['coin', 'ticket'], 'island-02': ['coin'], 'island-03': ['coin', 'watch'], 'island-04': ['coin'] };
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
      { const [fx, fz] = polar(-2.15, 5.4); carousel(g, fx, fz, 0); obstacles.push({ x: fx, z: fz, r: 2.1 }); }
      bunting(g, ...polar(1.05, 7.6), ...polar(2.1, 7.6));
      balloonCart(g, ...polar(3.0, 6.3), r, 1.0); ob(3.0, 6.3, 0.6);
      miniTrain(g, ...polar(0.3, 6.6), faceOut(0.3) + Math.PI);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.7, 4.4), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.6, 7.0), false);
      plum(g, ...polar(2.35, 7.3), 1.0); ob(2.35, 7.3, 0.5); tree(g, ...polar(5.8, 7.0), 0.9); tree(g, ...polar(0.45, 7.6), 0.75);
      bench(g, ...polar(5.2, 6.4), faceOut(5.2) + Math.PI); 
      crates(g, ...polar(2.15, 7.2));
    }
    if (P.id === 'island-01') { plum(g, ...polar(facing + 1.1, P.R * 0.74), 1.0); ob(facing + 1.1, P.R * 0.74, 0.5); balloonCart(g, ...polar(facing - 2.0, P.R * 0.66), r, 0.9); ob(facing - 2.0, P.R * 0.66, 0.6); }
    if (P.id === 'island-02') { startGate(g, ...polar(facing + 1.15, P.R * 0.74), faceOut(facing + 1.15)); ob(facing + 1.15, P.R * 0.74, 0.8); miniTrain(g, ...polar(facing - 2.0, P.R * 0.74), faceOut(facing - 2) + Math.PI);
      const [hx, hz] = polar(back + 1.05, P.R * 0.7); spring(g, hx, SURF, hz, 0.8, r); ob(back + 1.05, P.R * 0.7, 1.0); }
    if (P.id === 'island-03') { circus(g, ...polar(facing + 1.2, P.R * 0.72), faceOut(facing + 1.2)); ob(facing + 1.2, P.R * 0.72, 1.3);
      const [hx, hz] = polar(facing - 1.95, P.R * 0.66); spring(g, hx, SURF, hz, 1.0, r); ob(facing - 1.95, P.R * 0.66, 1.3);
      const rk = ico(0.55, M('#b9c4d6'), hx + 1.45, SURF + 0.12, hz + 0.5); rk.scale.y = 0.6; g.add(rk); }
    if (P.id === 'island-04') { balls(g, ...polar(back + 0.1, P.R * 0.68), 9, r); ob(back + 0.1, P.R * 0.68, 0.9); bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); plum(g, ...polar(back + 1.2, P.R * 0.74), 0.85); ob(back + 1.2, P.R * 0.74, 0.5); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#1f7f9c', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#c2255c') : role === 'merchant' ? '#ff6f91' : col[1], role);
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
    // 撿得到的東西（代幣在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.5) + k * 2.2, d = it === 'coin' ? P.R * 0.86 : P.R * 0.45;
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

  /* ---------- 橋（拱形木橋，可以走） ---------- */
  const bridges = [];
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const w1 = M('#ffc2d4'), w2 = M('#fff4ea'), slats = Math.floor(len / 0.5);
    const archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1;
    for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats); q.add(box(1.7, 0.12, 0.44, k % 2 ? w1 : w2, 0, archY(z), z)); }
    [-0.85, 0.85].forEach(x => {
      for (let k = 0; k <= 8; k++) { const z = -len / 2 + k * len / 8; q.add(box(0.08, 0.6, 0.08, M('#ffffff'), x, archY(z) + 0.3, z)); if (k < 8) { const z2 = z + len / 16; const rl = box(0.06, 0.06, len / 8 + 0.05, M('#ffffff'), x, archY(z2) + 0.6, z2); rl.rotation.x = -Math.atan2(archY(z + len / 8) - archY(z), len / 8); q.add(rl); } }
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(-len / 2) + 0.75, -len / 2, 8, 6));
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(len / 2) + 0.75, len / 2, 8, 6));
    });
    q.add(cyl(0.18, 0.25, 2.2, 6, M('#8fb6cc'), 0, -0.5, 0));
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
    const g = new THREE.Group(), w = M('#d8b48c');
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
  function cheetah() {
    const g = new THREE.Group(), o = M('#f2b84b'), w = M('#fff3da'), k = M('#33251a');
    const b = sph(0.2, o, 0, 0.42, 0, 10, 8); b.scale.set(0.8, 0.9, 2.0); g.add(b); for (let j = 0; j < 14; j++) { const a = j * 2.4, z = -0.32 + (j / 13) * 0.62; g.add(sph(0.028, k, Math.cos(a) * 0.155, 0.45 + Math.abs(Math.sin(a)) * 0.13, z, 5, 4)); }
    const h = new THREE.Group(); h.position.set(0, 0.62, 0.42); g.add(h); h.add(sph(0.14, o, 0, 0, 0, 10, 8), sph(0.075, w, 0, -0.04, 0.11, 7, 6), sph(0.026, k, 0, -0.01, 0.18, 5, 4)); [-0.08, 0.08].forEach(x => { h.add(sph(0.045, o, x, 0.13, -0.01, 6, 5), sph(0.02, k, x * 0.75, 0.04, 0.12, 4, 3), box(0.014, 0.08, 0.01, k, x * 0.55, -0.02, 0.135)); });
    [[-0.1, 0.26], [0.1, 0.26], [-0.1, -0.28], [0.1, -0.28]].forEach(([x, z]) => g.add(cyl(0.035, 0.03, 0.36, 5, o, x, 0.18, z)));
    const tail = new THREE.Group(); tail.position.set(0, 0.48, -0.38); tail.add(beam(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.1, -0.5), 0.035, o), sph(0.05, k, 0, 0.11, -0.53, 6, 5)); g.add(tail); g.userData.tail = tail; g.add(sph(0.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.4, 0, 6, 4)); return g;
  }
  function duckLine() {           // 鴨子媽媽帶著小鴨排隊走
    const g = new THREE.Group(), kids = [];
    for (let k = 0; k < 4; k++) {
      const c = new THREE.Group(), d = M(k ? '#ffe14d' : '#ffffff'), or = M('#ff922b'), s = k ? 0.6 : 1.05;
      const b = sph(0.22, d, 0, 0.26, 0, 10, 8); b.scale.set(0.9, 0.85, 1.3); c.add(b); c.add(sph(0.13, d, 0, 0.52, 0.17, 9, 7)); const bk = box(0.11, 0.035, 0.13, or, 0, 0.49, 0.32); c.add(bk); const t = cone(0.08, 0.2, 5, d, 0, 0.36, -0.3); t.rotation.x = -0.9; c.add(t);
      [-0.06, 0.06].forEach(x => { c.add(sph(0.018, M('#111111'), x, 0.56, 0.27, 4, 3)); c.add(cyl(0.018, 0.018, 0.14, 4, or, x, 0.06, 0)); }); c.scale.setScalar(s); g.add(c); kids.push(c);
    }
    g.userData.kids = kids; g.add(sph(1.2, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.1, 0, 6, 4)); return g;
  }
  function ostrich() {
    const g = new THREE.Group(), dk = M('#3a3440'), sk = M('#f3c3ac'), w = M('#ffffff');
    const b = sph(0.34, dk, 0, 0.98, 0, 11, 8); b.scale.set(0.95, 0.85, 1.25); g.add(b); [-1, 1].forEach(sg => { const f = sph(0.2, w, sg * 0.28, 0.96, -0.12, 8, 6); f.scale.set(0.5, 0.8, 1.3); g.add(f); g.add(cyl(0.04, 0.035, 0.75, 6, sk, sg * 0.13, 0.38, 0), box(0.1, 0.05, 0.22, sk, sg * 0.13, 0.03, 0.05)); }); [0, 1, 2].forEach(k => g.add(ico(0.14, w, (k - 1) * 0.12, 1.06, -0.42, 1)));
    const head = new THREE.Group(); head.position.set(0, 1.1, 0.34); g.add(head); head.add(beam(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.75, 0.14), 0.055, sk), sph(0.11, sk, 0, 0.8, 0.17, 9, 7)); const bk = cone(0.05, 0.16, 5, M('#ff922b'), 0, 0.78, 0.31); bk.rotation.x = Math.PI / 2; head.add(bk); [-0.07, 0.07].forEach(x => head.add(sph(0.026, M('#111111'), x, 0.83, 0.24, 5, 4)));
    g.add(sph(0.85, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.9, 0.1, 6, 4)); g.userData.head = head; return g;
  }
  function giraffe() {
    const g = new THREE.Group(), c = M('#ffd166'), d = M('#b8692e'), k = M('#2a1f18');
    const b = sph(0.36, c, 0, 1.12, 0, 11, 8); b.scale.set(0.85, 0.85, 1.35); g.add(b); [[-0.17, 0.3], [0.17, 0.3], [-0.17, -0.32], [0.17, -0.32]].forEach(([x, z]) => { g.add(cyl(0.065, 0.055, 0.95, 6, c, x, 0.47, z)); g.add(cyl(0.07, 0.08, 0.08, 7, d, x, 0.04, z)); });
    const head = new THREE.Group(); head.position.set(0, 1.25, 0.4); g.add(head); head.add(beam(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.25, 0.3), 0.115, c)); const h = sph(0.15, c, 0, 1.36, 0.4, 9, 7); h.scale.set(0.85, 0.9, 1.5); head.add(h, sph(0.09, M('#ffe8b0'), 0, 1.31, 0.58, 7, 6)); [-0.07, 0.07].forEach(x => head.add(cyl(0.018, 0.018, 0.18, 5, d, x, 1.55, 0.32), sph(0.035, d, x, 1.65, 0.32, 6, 5), sph(0.024, k, x * 1.6, 1.4, 0.48, 4, 3)));
    [[0.27, 1.2, 0.2], [-0.27, 1.15, 0.05], [0.28, 1.1, -0.2], [-0.27, 1.2, -0.28], [0, 1.4, -0.1], [0.12, 1.38, 0.2]].forEach(([x, y, z]) => g.add(ico(0.09, d, x, y, z, 1))); [0.3, 0.6, 0.9].forEach((y, j) => head.add(ico(0.06, d, j % 2 ? 0.09 : -0.09, y, y * 0.24 + 0.06, 1)));
    g.add(sph(0.95, new THREE.MeshBasicMaterial({ visible: false }), 0, 1.0, 0.1, 6, 4)); g.userData.head = head; return g;
  }
  function dolphin() {
    const g = new THREE.Group(), c = M('#5b9bd8'), w = M('#eaf5ff');
    const b = sph(0.3, c, 0, 0, 0, 12, 9); b.scale.set(0.8, 0.85, 2.1); g.add(b); const bl = sph(0.25, w, 0, -0.08, 0.08, 10, 8); bl.scale.set(0.78, 0.75, 1.9); g.add(bl); const n = cone(0.1, 0.34, 7, c, 0, -0.02, 0.72); n.rotation.x = Math.PI / 2; g.add(n);
    const fin = cone(0.12, 0.34, 4, c, 0, 0.32, -0.1); fin.rotation.x = -0.5; g.add(fin); [-1, 1].forEach(sg => { const p = box(0.32, 0.04, 0.16, c, sg * 0.32, -0.1, 0.18); p.rotation.z = sg * -0.5; g.add(p); const t = box(0.3, 0.05, 0.18, c, sg * 0.15, 0, -0.72); t.rotation.y = sg * 0.5; g.add(t); g.add(sph(0.03, M('#111111'), sg * 0.19, 0.07, 0.42, 5, 4)); });
    g.add(sph(0.8, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, 0, 6, 4)); return g;
  }
  function snail() {                // 石頭上的蝸牛
    const g = new THREE.Group(), c = M('#ffd8a8'); const b = sph(0.13, c, 0, 0.08, 0.04, 9, 6); b.scale.set(0.9, 0.6, 2.4); g.add(b); g.add(sph(0.1, c, 0, 0.2, 0.32, 8, 6));
    [0.24, 0.17, 0.1].forEach((r, k) => { const t = mesh(new THREE.TorusGeometry(r, 0.085, 7, 16), M(['#ff8fab', '#ffd43b', '#4dabf7'][k]), 0, 0.33, -0.06); t.rotation.y = Math.PI / 2; g.add(t); }); [-0.05, 0.05].forEach(x => { g.add(cyl(0.012, 0.012, 0.17, 4, c, x, 0.34, 0.37), sph(0.028, M('#222222'), x, 0.43, 0.38, 5, 4)); });
    g.add(sph(0.5, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.2, 0, 6, 4)); g.scale.setScalar(1.2); return g;
  }
  function turtle() {
    const g = new THREE.Group(), c = M('#8ccf6a');
    const sh = mesh(new THREE.SphereGeometry(0.32, 10, 6, 0, TAU, 0, Math.PI / 2), M('#3f9e54'), 0, 0.12, 0); sh.scale.set(1, 0.8, 1.2); g.add(sh); g.add(cyl(0.33, 0.33, 0.06, 10, M('#ffe08a'), 0, 0.11, 0)); g.add(sph(0.11, c, 0, 0.2, 0.44, 8, 6)); [-0.05, 0.05].forEach(x => g.add(sph(0.018, M('#111111'), x, 0.24, 0.53, 4, 3)));
    [[-0.27, 0.22], [0.27, 0.22], [-0.27, -0.22], [0.27, -0.22]].forEach(([x, z]) => g.add(sph(0.09, c, x, 0.07, z, 6, 5))); return g;
  }
  function falcon() {
    const g = new THREE.Group(), w = M('#54657e'), wh = M('#fbf6ec');
    const b = sph(0.17, w, 0, 0, 0, 8, 6); b.scale.set(0.8, 0.8, 1.8); g.add(b);
    g.add(sph(0.11, wh, 0, 0.08, 0.28, 8, 6)); g.add(cone(0.04, 0.14, 4, M('#f2b134'), 0, 0.05, 0.42)).children.at(-1).rotation.x = Math.PI / 2; g.add(box(0.2, 0.03, 0.26, wh, 0, 0, -0.38));
    const pl = new THREE.Group(), pr = new THREE.Group();
    pl.add(box(0.75, 0.03, 0.26, w, -0.4, 0, 0), box(0.32, 0.035, 0.2, M('#2f3b4f'), -0.9, 0, -0.03)); pr.add(box(0.75, 0.03, 0.26, w, 0.4, 0, 0), box(0.32, 0.035, 0.2, M('#2f3b4f'), 0.9, 0, -0.03));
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
    ['cheetah', 'island-02', -2.1, 0.62], ['cheetah', 'center', 0.35 - CF, 0.6],
    ['squirrel', 'island-03', Math.PI + 0.35, 0.68], ['squirrel', 'island-01', Math.PI + 0.65, 0.62],
    ['duck', 'center', 1.57 - CF + 0.55, 0.46], ['duck', 'island-04', Math.PI + 0.55, 0.68],
    ['ostrich', 'island-02', Math.PI + 0.35, 0.68],
    ['giraffe', 'island-04', 1.25, 0.68],
    ['dolphin', 'island-01', Math.PI - 0.6, 1.36], ['dolphin', 'island-04', Math.PI + 0.7, 1.36], ['dolphin', 'center', 1.75 - CF, 1.3],
    ['snail', 'island-03', -1.95, 0.66],
    ['turtle', 'island-03', 2.15, 0.7]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    if (kind === 'rabbit') m = rabbit();
    else if (kind === 'cheetah') m = cheetah();
    else if (kind === 'squirrel') m = squirrel();
    else if (kind === 'duck') m = duckLine();
    else if (kind === 'ostrich') { m = ostrich(); spec.zy = 2.2; }
    else if (kind === 'giraffe') { m = giraffe(); spec.zy = 3.1; }
    else if (kind === 'dolphin') { m = dolphin(); spec.rr = Math.hypot(cx, cz); spec.ang0 = Math.atan2(cz, cx); }
    else if (kind === 'snail') { m = snail(); spec.cx = cx + 1.45; spec.cz = cz + 0.5; }
    else if (kind === 'turtle') m = turtle();
    m.position.set(cx, SURF, cz);
    addAnimal(kind, m, host, spec);
  });
  // 遊隼：兩隻一組在天上盤旋（夜晚隱藏）＋一隻停在碼頭樁上
  const flocks = MOBILE ? 2 : 3;
  for (let f = 0; f < flocks; f++) {
    const g = new THREE.Group(), birds = [];
    for (let k = 0; k < 2; k++) { const b = falcon(); b.scale.setScalar(1.5); const row = Math.ceil(k / 2), side = k === 0 ? 0 : (k % 2 ? -1 : 1); b.position.set(side * row * 2.4, k * 0.7, -row * 1.8); g.add(b); birds.push(b); }
    g.add(sph(1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, -0.8, 6, 4));
    addAnimal('falcon', g, 'sky', { flock: true, birds, rad: 24 + f * 9, y: 14 + f * 2.5, spd: 0.07 + f * 0.015, dir: f % 2 ? 1 : -1, night: 'hide', ph: f * 2.1 });
  }
  {
    const n = worldNodes['island-02'], a = n.facing + Math.PI, [x, z] = polar(a, n.R * 0.92);
    const g = falcon(); g.position.set(x + Math.cos(a) * 2.6 + Math.cos(a + Math.PI / 2) * 0.55, SURF + 0.45, z + Math.sin(a) * 2.6 + Math.sin(a + Math.PI / 2) * 0.55);
    g.userData.wing.pl.rotation.z = -0.9; g.userData.wing.pr.rotation.z = 0.9; g.rotation.y = -a;
    g.add(sph(0.4, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, 0, 6, 4));
    addAnimal('falcon', g, 'island-02', { perch: true, zy: 0.5 });
  }

  /* ---------- 天空：白雲、熱氣球、彩紙、煙火、帆船、螢火蟲 ---------- */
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
  // 熱氣球：在群島後方慢慢飄，晚上會發光
  const balloons = [];
  [[-38, 16, -30, '#ff6f91', '#ffffff', 1.0], [32, 19, -42, '#4dabf7', '#fff3bf', 1.15], [14, 27, -62, '#845ef7', '#ffd0e0', 1.25], [-66, 22, -58, '#ffd43b', '#ff922b', 1.25], [62, 17, -66, '#51cf66', '#ffffff', 1.2]].slice(0, MOBILE ? 3 : 5).forEach(([x, y, z, c1, c2, s], k) => {
    const g = new THREE.Group(), pts = []; for (let j = 0; j <= 10; j++) { const u = j / 10; pts.push(new THREE.Vector2(u < 0.45 ? lerp(0.5, 2.4, Math.sin(u / 0.45 * Math.PI / 2)) : 2.4 * Math.cos((u - 0.45) / 0.55 * Math.PI / 2) + 0.001, u * 5.2)); }
    const n = 8; for (let j = 0; j < n; j++) { const e = new THREE.Mesh(new THREE.LatheGeometry(pts, 2, j * TAU / n, TAU / n), glowMat(j % 2 ? c1 : c2, 0.75, 0.05)); e.material.side = THREE.DoubleSide; g.add(e); }
    g.add(box(0.9, 0.6, 0.9, M('#9a6b3f'), 0, -1.5, 0)); [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].forEach(([px, pz]) => g.add(beam(new THREE.Vector3(px, -1.2, pz), new THREE.Vector3(px * 1.1, 0.1, pz * 1.1), 0.03, M('#6b4a2f')))); g.add(sph(0.22, glowMat('#ffb347', 2.6, 0.9), 0, -0.4, 0, 7, 5));
    g.scale.setScalar(s); g.traverse(o => { o.raycast = () => {}; o.castShadow = false; }); g.position.set(x, y, z); scene.add(g); balloons.push({ g, x, y, z, ph: k * 1.7 });
  });
  // 彩紙：慢慢飄下來
  const RN = MOBILE ? 90 : 200, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(RN * 3), snowCol = new Float32Array(RN * 3), snowV = [];
  for (let k = 0; k < RN; k++) { snowArr.set([(Math.random() - 0.5) * 90, Math.random() * 16, (Math.random() - 0.5) * 90], k * 3); const c = new THREE.Color(['#ff5c8a', '#ffc21a', '#339af0', '#51cf66', '#9775fa'][k % 5]); snowCol.set([c.r, c.g, c.b], k * 3); snowV.push(0.5 + Math.random() * 0.7); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3)); snowGeo.setAttribute('color', new THREE.BufferAttribute(snowCol, 3));
  const snowMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  // 煙火：只在晚上出現
  const FWN = 90, fw = [0, 1, 2, 3].map(k => {
    const geo = new THREE.BufferGeometry(), dirs = []; for (let j = 0; j < FWN; j++) { const u = 1 - 2 * (j + 0.5) / FWN, a = j * 2.39996, q = Math.sqrt(1 - u * u); dirs.push([q * Math.cos(a), u, q * Math.sin(a)]); }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FWN * 3), 3)); const mat = new THREE.PointsMaterial({ color: ['#ff6f9c', '#ffd43b', '#66d9ff', '#b69cff'][k], map: haloTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), size: 1.5, transparent: true, opacity: 0, depthWrite: false, fog: false });
    const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.visible = false; scene.add(p); return { p, geo, mat, dirs, ph: k * 1.15, n: -1 };
  });
  anims.push(t => fw.forEach((f, k) => {
    f.p.visible = curN > 0.6 && motion > 0 && !low; if (!f.p.visible) return;
    const c = (t + f.ph) / 4.6, n = Math.floor(c), u = c - n; if (n !== f.n) { f.n = n; const r = rng(n * 7 + k * 31 + 3); f.p.position.set((r() - 0.5) * 110, 30 + r() * 16, -62 - r() * 30); }
    const e = Math.min(1, u / 0.55), rad = 12 * (1 - (1 - e) ** 3), a = f.geo.attributes.position.array; f.dirs.forEach((d, j) => { a[j * 3] = d[0] * rad; a[j * 3 + 1] = d[1] * rad - u * u * 7; a[j * 3 + 2] = d[2] * rad; }); f.geo.attributes.position.needsUpdate = true; f.mat.opacity = clamp((0.75 - u) * 2.2, 0, 1);
  }));
  // 帆船
  const boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group();
    g.add(box(2.6, 0.5, 1.0, M('#ff6f6f'), 0, 0.1, 0)); g.add(box(2.2, 0.08, 0.8, M('#c99a5b'), 0, 0.38, 0)); g.add(box(0.1, 2.6, 0.1, M('#5a3a22'), 0, 1.5, 0));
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
  let bgHex = '#e3f3fc';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 0.95, n);
    hemi.color.set('#f3faff').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#8e98d8'), n);
    hemi.groundColor.set('#a3c98a').lerp(new THREE.Color('#3d3a72'), n);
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
    sea.material.color.set('#3aa5d8').lerp(new THREE.Color('#c98aa8'), w * 0.4).lerp(new THREE.Color('#2a4a86'), n * n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
    clockHands.forEach(c => { c.hp.rotation.z = -((h % 12) / 12) * TAU; c.mp.rotation.z = -((h % 1)) * TAU; });
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#100e30'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#4a9fe8').lerp(new THREE.Color('#b06ac0'), w * 0.7).lerp(new THREE.Color('#0e0d33'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#6fae9c'), 0.6);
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
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過摩天輪與雲海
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

    // 動物（夜晚休息：停下來、冒 💤；飛行的遊隼躲起來）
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
        case 'cheetah': { const run = Math.sin(t * 0.4 + 1) > -0.2; const ang = (run ? t : Math.floor(t)) * 0.8 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 1.1, SURF + (run && !sleep ? Math.abs(Math.sin(t * 9)) * 0.08 : 0), a.cz + Math.sin(ang) * 1.1); m.rotation.y = -ang; m.userData.tail.rotation.x = Math.sin(t * 4) * 0.25; break; }
        case 'duck': { const ang = t * 0.35 + a.ang0; m.position.set(a.cx, SURF, a.cz); m.userData.kids.forEach((c, k) => { const b = ang - k * 0.6; c.position.set(Math.cos(b) * 0.95, 0, Math.sin(b) * 0.95); c.rotation.set(0, -b, sleep ? 0 : Math.sin(t * 7 + k) * 0.14); }); break; }
        case 'ostrich': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.9 + Math.sin(t * 0.3) * 0.5; m.userData.head.rotation.x = sleep ? 0.5 : Math.sin(t * 0.9) * 0.12; break; }
        case 'giraffe': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.25) * 0.6; m.userData.head.rotation.x = sleep ? 0.5 : Math.sin(t * 1.5) * 0.1; break; }
        case 'dolphin': { const ang = a.ang0 + Math.sin(t * 0.22) * 0.3, dr = Math.cos(t * 0.22) >= 0 ? 1 : -1, u = (t * 0.55) % 1, up = Math.sin(u * Math.PI); m.position.set(Math.cos(ang) * a.rr, SEA - 0.15 + (sleep ? 0.2 : up * 1.35), Math.sin(ang) * a.rr); m.rotation.set(0, -ang + (dr > 0 ? Math.PI : 0), 0); m.rotateX(sleep ? 0 : -Math.cos(u * Math.PI) * 0.9); break; }
        case 'snail': { m.position.set(a.cx, SURF + 0.42, a.cz); m.rotation.y = 0.7 + (Math.sin(t * 0.2) > 0.6 ? 0.25 : 0); break; }
        case 'turtle': { const ang = t * 0.06 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 0.6, SURF, a.cz + Math.sin(ang) * 0.6); m.rotation.y = -ang; break; }
        case 'falcon': {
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

    // 天空、熱氣球、彩紙、小火車的煙、海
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
