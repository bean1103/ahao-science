// 3D 營養果園群島（Three.js r160）：島、地標、橋、居民、動物、天空與海、日夜燈光、運鏡、地面漫遊
// 只負責畫面；Three.js 載入失敗或沒有 WebGL 時，main.js 會改用文字清單版。

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = k => k * k * (3 - 2 * k);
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
  const renderer = new THREE.WebGLRenderer({ antialias: true });   // 沒有 WebGL 會丟錯 → 文字清單版
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrow() ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f6f0e4');
  scene.fog = new THREE.Fog('#f6f0e4', 90, 260);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 900);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.enablePan = false; controls.minDistance = 9; controls.maxDistance = 150;
  controls.maxPolarAngle = 1.42; controls.rotateSpeed = 0.7;

  let motion = 1;
  const anims = [];
  const glowMats = [];      // 夜晚會亮的材質
  const pointLights = [];
  const matCache = new Map();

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

  /* ---------- 燈光 ---------- */
  const hemi = new THREE.HemisphereLight('#dcefff', '#8a8f99', 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 1.25);
  sun.castShadow = true;
  const ss = narrow() ? 1024 : 2048;
  sun.shadow.mapSize.set(ss, ss);
  const sc = sun.shadow.camera; sc.left = -42; sc.right = 42; sc.top = 42; sc.bottom = -42; sc.near = 5; sc.far = 160;
  sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  scene.add(sun); scene.add(sun.target);
  const sunBall = sph(3, new THREE.MeshBasicMaterial({ color: '#ffe8a0', fog: false }), 0, 0, 0, 16, 12); sunBall.castShadow = false; scene.add(sunBall);
  const moonBall = sph(2.4, new THREE.MeshBasicMaterial({ color: '#eef2ff', fog: false }), 0, 0, 0, 16, 12); moonBall.castShadow = false; scene.add(moonBall);
  // 星星
  const starGeo = new THREE.BufferGeometry(); const sp = [];
  const sr = rng(5); for (let k = 0; k < 500; k++) { const a = sr() * 6.28, e = 0.15 + sr() * 1.3, R = 380; sp.push(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R); }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  scene.add(new THREE.Points(starGeo, starMat));

  /* ---------- 海與浮冰 ---------- */
  const seaGeo = new THREE.PlaneGeometry(520, 520, 64, 64);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#2fa3b8', flatShading: true, roughness: 0.45, metalness: 0.1 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = SEA; sea.receiveShadow = true;
  scene.add(sea);
  const seaPos = seaGeo.attributes.position, seaBase = Float32Array.from(seaPos.array);
  let seaFrame = 0;
  function animateSea(t) {
    if (!motion || (seaFrame++ & 1)) return;
    const a = seaPos.array;
    for (let i = 0; i < a.length; i += 3) { const x = seaBase[i], y = seaBase[i + 1]; a[i + 2] = Math.sin(x * 0.08 + t * 0.9) * 0.22 + Math.cos(y * 0.1 + t * 1.1) * 0.2; }
    seaPos.needsUpdate = true;
  }
  const floes = [];
  const fr = rng(31);
  for (let k = 0; k < 22; k++) {
    const a = fr() * 6.28, d = 34 + fr() * 70;
    const f = cyl(1 + fr() * 2.2, 1.2 + fr() * 2.4, 0.4, 6 + Math.floor(fr() * 3), M(fr() > 0.5 ? '#4f9a4a' : '#6cb45a'), Math.cos(a) * d, SEA + 0.05, Math.sin(a) * d);
    f.rotation.y = fr() * 6; f.castShadow = false; scene.add(f); floes.push({ f, ph: fr() * 6.28, a, d });
  }

  /* ---------- 島的底座（三層雪色＋融雪草地＋冰崖） ---------- */
  const SNOW = ['#e8d3a0', '#7cbf63', '#8fcf74'];
  function buildIsland(R, seed, meltSide) {
    const g = new THREE.Group(), r = rng(seed);
    g.add(cyl(R * 1.02, R * 1.14, 3.4, 13, M('#9a7650'), 0, -1.55, 0));                           // 土崖
    for (let k = 0; k < 9; k++) { const [x, z] = polar(r() * 6.28, R * (1.02 + r() * 0.08)); const s = ico(0.6 + r() * 0.7, M(k % 2 ? '#a89a86' : '#7f7365'), x, SEA + 0.2, z); s.rotation.set(r(), r(), r()); g.add(s); }
    g.add(cyl(R * 1.2, R * 1.24, 0.2, 18, M('#f0dfb0'), 0, SEA + 0.02, 0, false));                  // 沙灘
    g.add(cyl(R, R * 1.02, 0.42, 28, M(SNOW[0]), 0, 0.14, 0));
    g.add(cyl(R * 0.95, R * 0.99, 0.16, 28, M(SNOW[1]), 0, 0.43, 0));
    g.add(cyl(R * 0.72, R * 0.74, 0.04, 26, M(SNOW[2]), 0, SURF - 0.01, 0, false));
    // 融雪草地：靠岸一側露出的綠地
    for (let k = 0; k < 5; k++) {
      const a = meltSide + (r() - 0.5) * 1.1, d = R * (0.68 + r() * 0.18);
      const [x, z] = polar(a, d);
      const p = cyl(0.9 + r() * 0.8, 1 + r() * 0.8, 0.05, 9, M(k % 2 ? '#5fa94e' : '#a7d98a'), x, SURF + 0.005, z, false); p.rotation.y = r() * 3; g.add(p);
    }
    // 雪堆與小石頭、草叢
    for (let k = 0; k < 10; k++) { const [x, z] = polar(r() * 6.28, R * (0.82 + r() * 0.12)); const s = sph(0.3 + r() * 0.35, M(k % 3 ? '#3f8f4a' : '#4f9f55'), x, SURF, z, 8, 6); s.scale.y = 0.7; g.add(s); }
    for (let k = 0; k < 12; k++) { const [x, z] = polar(r() * 6.28, R * (0.86 + r() * 0.1)); const s = ico(0.1 + r() * 0.14, M(r() > 0.5 ? '#9aa3ad' : '#7b838d'), x, SURF + 0.05, z); s.rotation.set(r(), r(), r()); g.add(s); }
    for (let k = 0; k < 26; k++) {
      const a = meltSide + (r() - 0.5) * 2.2, [x, z] = polar(a, R * (0.8 + r() * 0.16));
      const t = cone(0.06 + r() * 0.05, 0.28 + r() * 0.25, 4, M(r() > 0.4 ? '#4f9a4f' : '#6fb565'), x, SURF + 0.14, z); t.rotation.z = (r() - 0.5) * 0.4; g.add(t);
    }
    // 果樹叢（小灌木＋果子）
    for (let k = 0; k < 3; k++) {
      const [x, z] = polar(r() * 6.28, R * (0.84 + r() * 0.08));
      const bsh = sph(0.42, M('#357a3c'), x, SURF + 0.3, z, 8, 6); bsh.scale.y = 0.8; g.add(bsh);
      for (let j = 0; j < 4; j++) g.add(sph(0.08, M(['#ff4d4d', '#ffb02e', '#ff6f91'][k]), x + (r() - 0.5) * 0.6, SURF + 0.35 + r() * 0.25, z + (r() - 0.5) * 0.6, 6, 5));
    }
    return { g, r };
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing) {
    const s1 = M('#a9a39a'), s2 = M('#8f8a82');
    const n = 24;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * Math.PI * 2, R * 0.58); const s = cyl(0.36, 0.38, 0.06, 7, k % 2 ? s1 : s2, x, SURF + 0.03, z); s.rotation.y = k; g.add(s); }
    for (let d = R * 0.62; d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); g.add(cyl(0.34, 0.36, 0.06, 7, s1, x, SURF + 0.03, z)); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#8a6440'), n = 9, rr = R * 0.86;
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
    q.add(box(1, 0.05, 0.3, M('#ffffff'), 0, 0.44, 0.02));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {
    const w = M('#b98a4f');
    g.add(box(0.5, 0.5, 0.5, w, x, SURF + 0.25, z)); g.add(box(0.4, 0.4, 0.4, M('#9a6b3f'), x + 0.46, SURF + 0.2, z + 0.1));
    const c = box(0.34, 0.34, 0.34, w, x + 0.05, SURF + 0.67, z); c.rotation.y = 0.5; g.add(c);
    g.add(box(0.36, 0.06, 0.36, M('#ffffff'), x + 0.05, SURF + 0.86, z));
  }
  function signpost(g, x, z, rot, col) {
    const q = grp(x, z, rot);
    q.add(cyl(0.05, 0.05, 1.2, 6, M('#6b4a2f'), 0, 0.6, 0));
    q.add(box(0.9, 0.36, 0.06, M(col), 0, 1.0, 0.04)); q.add(box(0.92, 0.06, 0.1, M('#ffffff'), 0, 1.2, 0.04));
    g.add(q);
  }
  function snowman(g, x, z, rot) {   // 水果推車
    const q = grp(x, z, rot);
    q.add(box(1.1, 0.4, 0.6, M('#b98a4f'), 0, 0.55, 0));
    [-0.4, 0.4].forEach(px => { const w = cyl(0.22, 0.22, 0.08, 12, M('#4a4a56'), px, 0.25, 0.32); w.rotation.x = Math.PI / 2; q.add(w); });
    q.add(box(0.06, 0.6, 0.06, M('#6b4a2f'), 0.6, 0.85, 0)); 
    const cols = ['#e53935', '#ffb02e', '#ffd84a', '#7cb342', '#ff7043', '#8e24aa'];
    for (let k = 0; k < 9; k++) q.add(sph(0.11, M(cols[k % 6]), -0.38 + (k % 3) * 0.38, 0.85 + Math.floor(k / 3) * 0.04, -0.18 + Math.floor(k / 3) * 0.18, 6, 5));
    const aw = box(1.2, 0.05, 0.7, M('#ff6f91'), 0, 1.5, 0); q.add(aw);
    [-0.55, 0.55].forEach(px => q.add(cyl(0.03, 0.03, 0.75, 5, M('#ffffff'), px, 1.12, -0.25)));
    g.add(q);
  }
  function lamp(g, x, z, withLight) {
    g.add(cyl(0.05, 0.07, 1.9, 6, M('#30323e'), x, SURF + 0.95, z));
    g.add(cone(0.22, 0.2, 6, M('#30323e'), x, SURF + 2.15, z));
    g.add(sph(0.16, glowMat('#ffe9a0', 2.4), x, SURF + 1.98, z, 8, 6));
    if (withLight) { const pl = new THREE.PointLight('#ffd98a', 0, 16, 1.6); pl.position.set(x, SURF + 2.1, z); g.add(pl); pointLights.push(pl); }
  }
  function pine(g, x, z, s) {      // 果樹（椰子樹或蘋果樹）
    const palm = (Math.round(x * 7 + z * 3) & 1) === 0;
    if (palm) {
      for (let k = 0; k < 6; k++) { const seg = cyl(0.1 * s, 0.13 * s, 0.42 * s, 6, M(k % 2 ? '#8a6440' : '#a07850'), x + k * 0.04 * s, SURF + (0.21 + k * 0.4) * s, z); seg.rotation.z = -0.08; g.add(seg); }
      const top = new THREE.Vector3(x + 0.26 * s, SURF + 2.5 * s, z);
      for (let k = 0; k < 6; k++) { const f = box(1.3 * s, 0.04, 0.3 * s, M(k % 2 ? '#3f8f4a' : '#58a85a'), top.x + Math.cos(k * 1.05) * 0.55 * s, top.y - 0.15 * s, top.z + Math.sin(k * 1.05) * 0.55 * s); f.rotation.y = -k * 1.05; f.rotation.z = -0.35; g.add(f); }
      for (let k = 0; k < 3; k++) g.add(sph(0.12 * s, M('#7a5638'), top.x + Math.cos(k * 2.1) * 0.16 * s, top.y - 0.25 * s, top.z + Math.sin(k * 2.1) * 0.16 * s, 6, 5));
    } else {
      g.add(cyl(0.1 * s, 0.14 * s, 1.0 * s, 6, M('#7a5638'), x, SURF + 0.5 * s, z));
      g.add(ico(0.85 * s, M('#4a9a4f'), x, SURF + 1.55 * s, z, 1));
      g.add(ico(0.55 * s, M('#5cb05c'), x + 0.35 * s, SURF + 1.95 * s, z + 0.2 * s, 1));
      for (let k = 0; k < 6; k++) { const a = k * 1.05; g.add(sph(0.1 * s, M('#e53935'), x + Math.cos(a) * 0.78 * s, SURF + (1.4 + (k % 3) * 0.22) * s, z + Math.sin(a) * 0.78 * s, 6, 5)); }
    }
  }
  function windmill(g, x, z) {
    const q = grp(x, z, 0);
    q.add(cone(0.72, 2.8, 8, M('#efe4cf'), 0, 1.4, 0)); q.add(cone(0.9, 0.75, 8, M('#3d5a80'), 0, 3.0, 0)); q.add(cone(0.6, 0.35, 8, M('#ffffff'), 0, 3.25, 0));
    q.add(box(0.3, 0.45, 0.06, glowMat('#ffe9a0', 1.8), 0, 1.1, 0.62));
    const rot = new THREE.Group(); rot.position.set(0, 2.6, 0.72);
    for (let k = 0; k < 4; k++) { const pv = new THREE.Group(); pv.rotation.z = k * Math.PI / 2; pv.add(box(0.24, 1.7, 0.05, M('#ffffff'), 0, 0.9, 0)); rot.add(pv); }
    rot.add(sph(0.13, M('#4a4a56'), 0, 0, 0.05));
    q.add(rot); g.add(q);
    anims.push((t, dt) => { rot.rotation.z += dt * 1.1 * motion; });
    return q;
  }
  function flowerField(g, x, z, r, rad) {
    const cols = ['#ff6f91', '#ffd84a', '#ffffff', '#b58cff', '#ff9a5a', '#7ad0ff'];
    g.add(cyl(rad + 0.2, rad + 0.3, 0.05, 12, M('#7fbf6a'), x, SURF + 0.01, z, false));
    for (let k = 0; k < 44; k++) {
      const [dx, dz] = polar(r() * 6.28, Math.sqrt(r()) * rad);
      g.add(cyl(0.012, 0.012, 0.22, 4, M('#3f8f4a'), x + dx, SURF + 0.11, z + dz, false));
      g.add(sph(0.075, M(cols[k % 6]), x + dx, SURF + 0.24, z + dz, 6, 5));
    }
  }
  function hotspring(g, x, z) {
    g.add(cyl(1.2, 1.3, 0.3, 14, M('#8a8f99'), x, SURF + 0.15, z));
    g.add(cyl(1.0, 1.0, 0.1, 14, M('#6fd0d8', { transparent: true, opacity: 0.9 }), x, SURF + 0.31, z, false));
    for (let k = 0; k < 8; k++) { const [dx, dz] = polar(k * 0.8, 1.25); g.add(ico(0.2, M(k % 2 ? '#7b7f8a' : '#ffffff'), x + dx, SURF + 0.3, z + dz)); }
    const puffs = [];
    for (let k = 0; k < 5; k++) { const p = sph(0.2, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 }), x, SURF + 0.5, z, 6, 5); p.castShadow = false; g.add(p); puffs.push({ p, ph: k / 5 }); }
    anims.push(t => { puffs.forEach(o => { const q = ((t * 0.35 * motion) + o.ph) % 1; o.p.position.set(x + Math.sin(q * 6 + o.ph * 9) * 0.25, SURF + 0.5 + q * 1.6, z); o.p.scale.setScalar(0.6 + q); o.p.material.opacity = 0.5 * (1 - q); }); });
  }
  function cottage(g, x, z, rot, wall, roof) {
    const q = grp(x, z, rot);
    q.add(box(1.5, 1.1, 1.2, M(wall), 0, 0.55, 0));
    const rf = cone(1.25, 0.8, 4, M(roof), 0, 1.5, 0); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.85); q.add(rf);
    q.add(box(0.35, 0.6, 0.05, M('#6b4a2f'), 0, 0.3, 0.61));
    q.add(box(0.32, 0.3, 0.05, glowMat('#ffd98a', 2.2), -0.5, 0.65, 0.61)); q.add(box(0.32, 0.3, 0.05, glowMat('#ffd98a', 2.2), 0.5, 0.65, 0.61));
    q.add(box(0.2, 0.5, 0.2, M('#7a5a4a'), 0.4, 1.7, -0.2));
    g.add(q); return q;
  }

  /* ---------- 地標 ---------- */
  const towerPanels = {};
  function landTower() {       // 中央：營養中央鐘塔
    const q = grp(0, 0, 0);
    q.add(cyl(2.6, 2.9, 0.35, 6, M('#b8b2a8'), 0, 0.17, 0));
    q.add(cyl(2.2, 2.4, 0.25, 6, M('#d6d0c6'), 0, 0.45, 0));
    q.add(cyl(1.35, 1.6, 5.8, 8, M('#f3e2c0'), 0, 3.4, 0));
    q.add(cyl(1.7, 1.7, 0.3, 8, M('#fff7e6'), 0, 6.4, 0));
    // 四面的燈：各對著一座島
    C.islands.forEach((isl, k) => {
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]);
      const m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true });
      const pn = box(0.8, 2.6, 0.12, m, Math.cos(a) * 1.48, 3.3, Math.sin(a) * 1.48); pn.rotation.y = -a + Math.PI / 2; q.add(pn);
      towerPanels[isl.id] = m;
    });
    // 鐘面
    const clockHands = [];
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4, cx = Math.cos(a) * 1.72, cz = Math.sin(a) * 1.72;
      const face = new THREE.Group(); face.position.set(cx, 7.4, cz); face.rotation.y = -a + Math.PI / 2;
      const disc = cyl(0.62, 0.62, 0.08, 20, M('#fffaf0'), 0, 0, 0); disc.rotation.x = Math.PI / 2; face.add(disc);
      const hh = box(0.06, 0.34, 0.04, M('#222'), 0, 0.15, 0.06), mh = box(0.04, 0.5, 0.04, M('#222'), 0, 0.23, 0.08);
      const hp = new THREE.Group(), mp = new THREE.Group(); hp.position.z = 0.02; mp.position.z = 0.02; hp.add(hh); mp.add(mh); face.add(hp, mp);
      clockHands.push({ hp, mp }); q.add(face);
    }
    q.add(box(2.2, 1.6, 2.2, M('#e8c98f'), 0, 7.4, 0));
    const roof = cone(1.9, 2.4, 8, M('#d9572b'), 0, 9.4, 0); q.add(roof);
    const crystal = new THREE.Group(); crystal.position.set(0, 11.2, 0);
    crystal.add(sph(0.6, glowMat('#ff3b3b', 1.4, 0.35), 0, 0, 0, 16, 12));
    crystal.add(cyl(0.05, 0.05, 0.4, 5, M('#6b4a2f'), 0, 0.7, 0));
    const lf = sph(0.22, M('#3f9a4a'), 0.22, 0.75, 0, 8, 6); lf.scale.set(1.3, 0.35, 0.7); crystal.add(lf);
    q.add(crystal);
    anims.push((t) => { crystal.rotation.y = t * 0.8 * motion; crystal.position.y = 11.2 + Math.sin(t * 1.5) * 0.15 * motion; });
    q.userData.clockHands = clockHands;
    return q;
  }
  function landLab() {         // 3-1 試劑實驗台
    const q = grp(0, 0, 0);
    q.add(box(3.4, 0.22, 2.0, M('#f4efe6'), 0, 1.6, 0));
    q.add(box(3.5, 0.08, 2.1, M('#2f7a6b'), 0, 1.74, 0));
    [[-1.5, -0.8], [1.5, -0.8], [-1.5, 0.8], [1.5, 0.8]].forEach(([x, z]) => q.add(box(0.16, 1.6, 0.16, M('#8a8f99'), x, 0.8, z)));
    // 試管架與四支試管（碘液藍黑、本氏液磚紅、本氏液藍、碘液黃褐）
    q.add(box(1.8, 0.12, 0.5, M('#9a6b3f'), -0.5, 1.86, 0.3)); q.add(box(1.8, 0.12, 0.5, M('#9a6b3f'), -0.5, 2.4, 0.3));
    const glass = M('#e8f6fb', { transparent: true, opacity: 0.45, roughness: 0.1 });
    ['#1f2347', '#b8452a', '#3f7fd8', '#c79a3a'].forEach((c, k) => {
      const tx = -1.15 + k * 0.43;
      q.add(cyl(0.13, 0.13, 1.0, 10, glass, tx, 2.35, 0.3));
      q.add(cyl(0.11, 0.11, 0.5, 10, glowMat(c, 0.8, 0.15), tx, 2.08, 0.3));
    });
    // 梅花盤
    q.add(cyl(0.7, 0.75, 0.1, 18, M('#ffffff'), 0.95, 1.84, -0.35));
    for (let k = 0; k < 5; k++) { const [x, z] = polar(k * 1.2566, 0.42); q.add(cyl(0.14, 0.12, 0.04, 10, M(k % 2 ? '#1f2347' : '#c79a3a'), 0.95 + x, 1.9, -0.35 + z, false)); }
    // 大滴管
    const drop = new THREE.Group(); drop.position.set(0.95, 4.2, -0.35); drop.rotation.z = 0.15;
    drop.add(cyl(0.16, 0.05, 1.6, 10, glass, 0, 0, 0)); drop.add(cyl(0.12, 0.12, 0.9, 10, glowMat('#c79a3a', 0.6, 0.2), 0, 0.1, 0));
    drop.add(sph(0.32, M('#d64545', { flatShading: false }), 0, 1.0, 0, 14, 10));
    q.add(drop);
    const drip = sph(0.09, new THREE.MeshBasicMaterial({ color: '#c79a3a' }), 0.95, 3.3, -0.35, 8, 6); drip.castShadow = false; q.add(drip);
    anims.push(t => { const u = (t * 0.7 * (motion || 0)) % 1; drip.position.y = 3.3 - u * 1.35; drip.visible = !!motion; drop.children[2].scale.setScalar(1 - Math.max(0, Math.sin(t * 4.4)) * 0.12 * motion); });
    // 招牌
    const flag = box(1.0, 0.5, 0.04, M('#e0873f'), -1.4, 3.6, -0.8); q.add(cyl(0.04, 0.04, 2.0, 6, M('#444'), -1.9, 2.7, -0.8)); q.add(flag);
    anims.push(t => { flag.rotation.y = Math.sin(t * 3) * 0.2 * motion; });
    return q;
  }
  function gear(r, teeth, mat) {
    const g = new THREE.Group();
    const c = cyl(r, r, 0.3, 24, mat, 0, 0, 0); c.rotation.x = Math.PI / 2; g.add(c);
    const hub = cyl(r * 0.3, r * 0.3, 0.4, 12, M('#4a4a56'), 0, 0, 0); hub.rotation.x = Math.PI / 2; g.add(hub);
    for (let k = 0; k < teeth; k++) { const a = k / teeth * Math.PI * 2, t = box(0.34, 0.36, 0.3, mat, Math.cos(a) * (r + 0.14), Math.sin(a) * (r + 0.14), 0); t.rotation.z = a; g.add(t); }
    return g;
  }
  function landGear() {        // 3-2 鎖與鑰匙齒輪工坊
    const q = grp(0, 0, 0);
    q.add(box(3.6, 0.3, 1.0, M('#b8b2a8'), 0, 0.15, 0));
    q.add(box(0.3, 4.2, 0.4, M('#7a5638'), -1.6, 2.1, 0)); q.add(box(0.3, 4.2, 0.4, M('#7a5638'), 1.6, 2.1, 0)); q.add(box(3.6, 0.3, 0.4, M('#7a5638'), 0, 4.3, 0));
    const g1 = gear(1.0, 12, M('#d9572b')), g2 = gear(0.7, 8, M('#f2b33d'));
    g1.position.set(-0.55, 2.4, 0.3); g2.position.set(0.95, 3.0, 0.3); q.add(g1, g2);
    anims.push((t, dt) => { g1.rotation.z += dt * 0.6 * motion; g2.rotation.z -= dt * 0.6 * 12 / 8 * motion; });
    // 大鎖與鑰匙（專一性）
    const lock = new THREE.Group(); lock.position.set(-2.4, 0, 1.6);
    lock.add(box(1.0, 1.0, 0.45, M('#f2c14e'), 0, 0.7, 0));
    const sh = mesh(new THREE.TorusGeometry(0.34, 0.09, 8, 16, Math.PI), M('#9aa3ad'), 0, 1.2, 0); lock.add(sh);
    lock.add(box(0.12, 0.34, 0.05, M('#222'), 0, 0.68, 0.24)); lock.add(sph(0.1, M('#222'), 0, 0.85, 0.24, 6, 5));
    q.add(lock);
    const key = new THREE.Group(); key.position.set(-1.2, 0.95, 1.85);
    const bow = mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 14), M('#f2b33d'), 0.62, 0, 0); key.add(bow);
    const sft = cyl(0.06, 0.06, 0.8, 8, M('#f2b33d'), 0, 0, 0); sft.rotation.z = Math.PI / 2; key.add(sft);
    key.add(box(0.08, 0.18, 0.06, M('#f2b33d'), -0.3, -0.1, 0)); key.add(box(0.08, 0.12, 0.06, M('#f2b33d'), -0.15, -0.08, 0));
    q.add(key);
    anims.push(t => { const u = (Math.sin(t * 0.9) * 0.5 + 0.5); key.position.x = -1.2 - u * 0.5 * motion; key.rotation.x = u * 1.4 * motion; });
    // 鳳梨
    const pa = new THREE.Group(); pa.position.set(2.4, 0, 1.4);
    const body = sph(0.45, M('#e8b130'), 0, 0.55, 0, 10, 8); body.scale.y = 1.3; pa.add(body);
    for (let k = 0; k < 6; k++) { const l = cone(0.1, 0.7, 4, M('#3f8f4a'), Math.cos(k) * 0.1, 1.3, Math.sin(k) * 0.1); l.rotation.set(Math.cos(k) * 0.5, 0, Math.sin(k) * 0.5); pa.add(l); }
    q.add(pa);
    return q;
  }
  function landLeaf() {        // 3-3 巨葉光合溫室
    const q = grp(0, 0, 0);
    q.add(cyl(1.0, 1.2, 0.5, 10, M('#b5653a'), 0, 0.25, 0));
    q.add(cyl(0.12, 0.16, 2.6, 8, M('#3c8a3c'), 0, 1.6, 0));
    const lf = new THREE.Group(); lf.position.set(0, 3.0, 0); lf.rotation.set(-0.5, 0.3, 0.25);
    const blade = sph(1.6, glowMat('#4caf50', 0.7, 0.08), 0, 1.3, 0, 18, 12); blade.scale.set(0.95, 1.6, 0.18); lf.add(blade);
    lf.add(cyl(0.05, 0.06, 4.6, 6, M('#2e7d32'), 0, 1.3, 0.2));
    for (let k = 0; k < 4; k++) [-1, 1].forEach(s => { const v = cyl(0.03, 0.04, 1.1, 5, M('#2e7d32'), s * 0.45, 0.4 + k * 0.7, 0.2); v.rotation.z = -s * 0.9; lf.add(v); });
    q.add(lf);
    anims.push(t => { lf.rotation.z = 0.25 + Math.sin(t * 0.8) * 0.06 * motion; });
    // 小太陽
    const sunS = sph(0.5, glowMat('#ffd23a', 2.4, 1.4), 2.4, 6.4, -1.2, 14, 10); q.add(sunS);
    anims.push(t => { sunS.scale.setScalar(1 + Math.sin(t * 2) * 0.08 * motion); });
    // 氣體泡泡：藍＝二氧化碳進、白＝氧出
    const bub = [];
    for (let k = 0; k < 10; k++) { const o2 = k % 2 === 0; const b = sph(0.1, new THREE.MeshBasicMaterial({ color: o2 ? '#ffffff' : '#7ab8ff', transparent: true, opacity: 0.85 }), 0, 0, 0, 8, 6); b.castShadow = false; q.add(b); bub.push({ b, o2, ph: k / 10, a: k * 0.9 }); }
    anims.push(t => { bub.forEach(o => { const u = ((t * 0.18 * (motion || 0.0001)) + o.ph) % 1, r = 1.8 - (o.o2 ? -u : u) * 1.2; o.b.position.set(Math.cos(o.a + u) * Math.max(0.4, r), 2.4 + (o.o2 ? u * 3 : (1 - u) * 3), Math.sin(o.a + u) * Math.max(0.4, r)); o.b.material.opacity = 0.85 * Math.sin(u * Math.PI); }); });
    // 澱粉倉（小穀倉）
    const barn = cottage(q, 0, 0, 0, '#f3e6cf', '#3f9a4a'); barn.position.set(2.6, 0, 1.6); barn.scale.setScalar(0.55); barn.rotation.y = -0.7; barn.position.y = 0;
    return q;
  }
  function landSlide() {       // 3-4 消化滑水道
    const q = grp(0, 0, 0);
    // 塔與樓梯
    q.add(cyl(0.7, 0.8, 4.2, 8, M('#f3e6cf'), -1.8, 2.1, -1.0));
    q.add(cyl(1.0, 1.0, 0.2, 10, M('#c2416b'), -1.8, 4.3, -1.0));
    const tr = cone(1.0, 0.9, 8, M('#c2416b'), -1.8, 5.2, -1.0); q.add(tr);
    for (let y = 0.4; y < 4.2; y += 0.45) q.add(box(0.5, 0.06, 0.16, M('#7a5638'), -1.8 + 0.85, y, -1.0));
    // 滑水道：彎彎曲曲像小腸
    const pts = [];
    for (let k = 0; k <= 40; k++) { const u = k / 40, a = u * Math.PI * 3.2; pts.push(new THREE.Vector3(-1.8 + Math.cos(a) * (1.4 + u * 0.8), 4.3 - u * 4.0, -1.0 + Math.sin(a) * (1.4 + u * 0.8) + u * 2.2)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    q.add(mesh(new THREE.TubeGeometry(curve, 120, 0.34, 10), M('#f28fb0', { transparent: true, opacity: 0.8, roughness: 0.3 })));
    // 撐柱
    for (let k = 1; k < 8; k++) { const p = curve.getPointAt(k / 8); q.add(cyl(0.06, 0.06, p.y, 5, M('#ffffff'), p.x, p.y / 2, p.z)); }
    // 終點小池
    const end = curve.getPointAt(1);
    q.add(cyl(0.9, 0.95, 0.25, 14, M('#8a8f99'), end.x, 0.12, end.z));
    q.add(cyl(0.78, 0.78, 0.08, 14, M('#6fd0d8', { transparent: true, opacity: 0.9 }), end.x, 0.27, end.z, false));
    // 滑下來的食物
    const food = ['#e0a43a', '#ffffff', '#d9572b', '#c2a12a'].map((c, k) => { const s = sph(0.22, M(c), 0, 0, 0, 10, 8); s.castShadow = false; q.add(s); return { s, ph: k / 4 }; });
    anims.push(t => { food.forEach(o => { const u = ((t * 0.12 * (motion || 0.0001)) + o.ph) % 1; const p = curve.getPointAt(u); o.s.position.set(p.x, p.y + 0.12, p.z); o.s.scale.setScalar(1 - u * 0.55); }); });
    return q;
  }

  /* ---------- 擺放 ---------- */
  const PLACE = [
    { id: 'center', R: 8.2, pos: [0, 0, 0], seed: 11 },
    { id: 'island-01', R: 5.8, pos: [-20, 0, -9], seed: 21 },
    { id: 'island-02', R: 5.8, pos: [18, 0, -14], seed: 22 },
    { id: 'island-03', R: 5.8, pos: [18.5, 0, 14], seed: 23 },
    { id: 'island-04', R: 5.8, pos: [-18, 0, 15], seed: 24 }
  ];
  const LAND = { center: landTower, 'island-01': landLab, 'island-02': landGear, 'island-03': landLeaf, 'island-04': landSlide };
  const LAND_R = { center: 2.9, 'island-01': 1.9, 'island-02': 1.8, 'island-03': 1.4, 'island-04': 2.4 };
  const PICKS = {
    center: ['corn', 'corn', 'honey'], 'island-01': ['egg', 'corn', 'apple'], 'island-02': ['apple', 'honey', 'corn'],
    'island-03': ['bread', 'egg', 'corn'], 'island-04': ['apple', 'corn', 'bread']
  };
  const ICON = {}; (C.items || []).forEach(i => ICON[i.id] = i.icon);
  const worldNodes = {};
  const pickIslands = [], peopleGroups = [], walkers = [], pickups = [], animals = [], obstacles = [];
  const islandRoot = new THREE.Group(); scene.add(islandRoot);
  const resById = {};
  C.islands.forEach(i => i.residents.forEach(r => resById[r.id] = r));
  C.center.residents.forEach(r => resById[r.id] = r);

  let landmarks = {};
  PLACE.forEach((P, idx) => {
    const facing = Math.atan2(-P.pos[2], -P.pos[0]);                     // 面向群島中心（橋的方向）
    const isC = P.id === 'center';
    const melt = isC ? Math.PI * 0.75 : facing + Math.PI * 0.75;
    const { g, r } = buildIsland(P.R, P.seed, melt);
    if (isC) { PLACE.slice(1).forEach(Q => path(g, P.R, Math.atan2(Q.pos[2], Q.pos[0]))); }
    else path(g, P.R, facing);
    const land = LAND[P.id](); g.add(land); landmarks[P.id] = land;
    obstacles.push({ x: P.pos[0], z: P.pos[2], r: LAND_R[P.id] });
    const back = facing + Math.PI;
    if (!isC) {
      fence(g, P.R, back - 0.95, back + 0.95);
      bench(g, ...polar(facing - 1.25, P.R * 0.72), -(facing - 1.25) - Math.PI / 2);
      crates(g, ...polar(back + 1.75, P.R * 0.7));
      signpost(g, ...polar(facing + 0.18, P.R * 0.84), -facing + Math.PI / 2, (C.islands.find(i => i.id === P.id) || {}).color || '#2f7a6b');
      lamp(g, ...polar(facing + 0.42, P.R * 0.74), true);
      lamp(g, ...polar(facing - 0.42, P.R * 0.74), false);
      pine(g, ...polar(back + 0.65, P.R * 0.72), 1.1);
      pine(g, ...polar(back - 0.55, P.R * 0.76), 0.85);
      pine(g, ...polar(facing + 1.9, P.R * 0.8), 0.7);
      snowman(g, ...polar(facing - 2.1, P.R * 0.7), -(facing - 2.1) + Math.PI / 2);
      obstacles.push({ x: P.pos[0] + Math.cos(back + 0.65) * P.R * 0.72, z: P.pos[2] + Math.sin(back + 0.65) * P.R * 0.72, r: 0.7 });
    }
    if (isC) {
      // 市集、冰上溜冰場、旗幟、花圃
      const stalls = [[2.4, 4.4], [3.3, 4.0]];
      stalls.forEach(([a, d], k) => stall(g, ...polar(a, d), -a + Math.PI / 2, k));
      g.add(cyl(1.6, 1.6, 0.05, 20, M('#f6b8b8', { roughness: 0.9 }), ...[Math.cos(5.5) * 5.2, SURF + 0.01, Math.sin(5.5) * 5.2], false));
      bunting(g, ...polar(2.1, 5.6), ...polar(3.6, 5.6));
      flowerBed(g, ...polar(0.9, 5.4), -0.9 + Math.PI / 2, r);
      flowerField(g, ...polar(0.2, 5.9), r, 1.0);
      lamp(g, ...polar(1.3, 6.4), true); lamp(g, ...polar(4.4, 6.4), true); lamp(g, ...polar(5.9, 6.6), false);
      pine(g, ...polar(4.9, 6.6), 1.1); pine(g, ...polar(1.6, 6.9), 0.9); pine(g, ...polar(3.9, 7.0), 0.8);
      bench(g, ...polar(5.0, 4.6), -5.0 - Math.PI / 2); bench(g, ...polar(0.6, 4.4), -0.6 - Math.PI / 2);
      snowman(g, ...polar(4.2, 4.8), 1.2);
      crates(g, ...polar(2.85, 6.1));
      windmill(g, ...polar(3.0, 6.6));
    }
    if (P.id === 'island-01') { hotspring(g, ...polar(back + 0.2, P.R * 0.6)); flowerBed(g, ...polar(facing + 1.2, P.R * 0.72), -(facing + 1.2) + Math.PI / 2, r); cottage(g, ...polar(back - 1.4, P.R * 0.62), back - 1.4, '#f6d7c3', '#e0673f'); }
    if (P.id === 'island-02') { cottage(g, ...polar(back - 1.3, P.R * 0.66), back - 1.3, '#dcd6f7', '#6a5acd'); flowerBed(g, ...polar(facing + 1.25, P.R * 0.72), -(facing + 1.25) + Math.PI / 2, r); }
    if (P.id === 'island-03') { flowerBed(g, ...polar(facing + 1.25, P.R * 0.72), -(facing + 1.25) + Math.PI / 2, r); }
    if (P.id === 'island-04') { windmill(g, ...polar(back - 0.15, P.R * 0.66)); flowerField(g, ...polar(melt, P.R * 0.62), r, 1.3); flowerBed(g, ...polar(facing + 1.25, P.R * 0.72), -(facing + 1.25) + Math.PI / 2, r); obstacles.push({ x: P.pos[0] + Math.cos(back - 0.15) * P.R * 0.66, z: P.pos[2] + Math.sin(back - 0.15) * P.R * 0.66, r: 0.8 }); }

    // 居民
    const list = isC ? C.center.residents : (C.islands.find(i => i.id === P.id) || {}).residents || [];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a']];
    list.forEach((res, k) => {
      const merchant = res.role === 'merchant', keeper = res.role === 'keeper';
      const col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], keeper ? '#2f4f7a' : merchant ? '#ff6f91' : col[1], res.role);
      Object.assign(p.userData, { resId: res.id, islandId: P.id });
      if (merchant) { const [x, z] = polar(2.85, 4.9); p.position.set(x, SURF, z); p.rotation.y = -2.85 - Math.PI / 2; walkers.push({ p, still: true, talk: 0 }); }
      else if (keeper) { const [x, z] = polar(Math.PI / 2, 3.4); p.position.set(x, SURF, z); p.scale.setScalar(1.15); walkers.push({ p, still: true, talk: 0, face: Math.PI / 2 }); }
      else walkers.push({ p, rad: P.R * 0.58, dirn: k ? -1 : 1, ph: r() * 6.28, spd: 0.16 + r() * 0.06, talk: 0, pause: 0 });
      g.add(p); peopleGroups.push(p);
    });
    // 撿得到的東西
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 0.4 : facing + 0.9) + k * 2.1, d = P.R * (isC ? 0.5 + k * 0.08 : 0.38 + k * 0.12);
      const s = emojiSprite(ICON[it] || '🍎', 0.75);
      const [x, z] = polar(a, d);
      s.position.set(x, SURF + 0.65, z);
      const ring = mesh(new THREE.RingGeometry(0.28, 0.4, 18), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.8, side: THREE.DoubleSide }), x, SURF + 0.04, z, false);
      ring.rotation.x = -Math.PI / 2;
      const hit = sph(0.5, new THREE.MeshBasicMaterial({ visible: false }), x, SURF + 0.6, z, 6, 4);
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

  /* ---------- 居民模型 ---------- */
  function person(body, hatCol, role) {
    const g = new THREE.Group(), bodyM = M(body);
    g.add(cyl(0.22, 0.32, 0.8, 8, bodyM, 0, 0.48, 0));
    g.add(cyl(0.24, 0.24, 0.1, 10, M('#ffffff'), 0, 0.86, 0));                 // 圍巾
    g.add(sph(0.24, M('#f4c58f'), 0, 1.1, 0, 10, 8));
    g.add(sph(0.03, M('#222'), -0.08, 1.13, 0.21, 4, 4)); g.add(sph(0.03, M('#222'), 0.08, 1.13, 0.21, 4, 4));
    g.add(sph(0.045, M('#ff9a8a'), -0.14, 1.05, 0.18, 4, 4)); g.add(sph(0.045, M('#ff9a8a'), 0.14, 1.05, 0.18, 4, 4));
    g.add(cone(0.27, 0.42, 10, M(hatCol), 0, 1.42, 0)); g.add(sph(0.08, M('#ffffff'), 0, 1.66, 0, 6, 5)); g.add(cyl(0.27, 0.27, 0.08, 12, M('#ffffff'), 0, 1.24, 0));
    const armL = new THREE.Group(), armR = new THREE.Group();
    armL.position.set(-0.3, 0.82, 0); armR.position.set(0.3, 0.82, 0);
    armL.add(cyl(0.065, 0.065, 0.5, 6, bodyM, 0, -0.22, 0)); armR.add(cyl(0.065, 0.065, 0.5, 6, bodyM, 0, -0.22, 0));
    g.add(armL, armR);
    if (role === 'courier') { g.add(box(0.4, 0.34, 0.26, M('#c99a5b'), 0, 0.6, -0.34)); g.add(box(0.42, 0.04, 0.28, M('#d64545'), 0, 0.7, -0.34)); }
    g.userData.arms = { armL, armR };
    g.traverse(o => { o.castShadow = true; });
    return g;
  }
  function stall(g, x, z, rot, k) {
    const q = grp(x, z, rot);
    q.add(box(1.4, 0.75, 0.65, M('#9a6b3f'), 0, 0.37, 0));
    [-0.65, 0.65].forEach(px => q.add(box(0.07, 1.5, 0.07, M('#6b4a2f'), px, 0.75, -0.28)));
    const aw = box(1.6, 0.08, 1.0, M(k ? '#4aa3df' : '#ff6f91'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
    q.add(box(1.5, 0.05, 0.9, M('#ffffff'), 0, 1.6, -0.08));
    for (let j = 0; j < 4; j++) q.add(sph(0.08, glowMat(['#ff6f91', '#ffd84a', '#7ad0ff', '#9bff8a'][j], 2.2), -0.55 + j * 0.37, 1.4, 0.38, 6, 5));
    for (let j = 0; j < 4; j++) q.add(sph(0.1, M(['#ff9a5a', '#ffd84a', '#d64545', '#7fbf6a'][j]), -0.45 + j * 0.3, 0.82, 0.05, 6, 5));
    g.add(q);
  }
  function bunting(g, x1, z1, x2, z2) {
    g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x1, SURF + 1.35, z1)); g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x2, SURF + 1.35, z2));
    const cols = ['#ff6f91', '#ffd84a', '#4aa3df', '#6cc46c', '#b58cff'];
    for (let k = 1; k <= 11; k++) {
      const t = k / 12, x = lerp(x1, x2, t), z = lerp(z1, z2, t), y = SURF + 2.6 - Math.sin(t * Math.PI) * 0.5;
      const f = cone(0.13, 0.32, 3, M(cols[k % 5], { side: THREE.DoubleSide }), x, y - 0.15, z); f.rotation.x = Math.PI; g.add(f);
      if (k % 2) g.add(sph(0.06, glowMat('#fff2b0', 2.4), x, y + 0.02, z, 6, 4));
    }
  }

  /* ---------- 橋（拱形木橋，可以走） ---------- */
  const bridges = [];
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const w1 = M('#a8774a'), w2 = M('#8a6440'), slats = Math.floor(len / 0.5);
    const archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1;
    for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats); q.add(box(1.7, 0.12, 0.44, k % 2 ? w1 : w2, 0, archY(z), z)); if (k % 3 === 0) q.add(box(1.5, 0.04, 0.3, M('#ffffff'), (k % 2 - 0.5) * 0.4, archY(z) + 0.08, z)); }
    [-0.85, 0.85].forEach(x => {
      for (let k = 0; k <= 8; k++) { const z = -len / 2 + k * len / 8; q.add(box(0.08, 0.6, 0.08, M('#6b4a2f'), x, archY(z) + 0.3, z)); if (k < 8) { const z2 = z + len / 16; const rl = box(0.06, 0.06, len / 8 + 0.05, M('#6b4a2f'), x, archY(z2) + 0.6, z2); rl.rotation.x = -Math.atan2(archY(z + len / 8) - archY(z), len / 8); q.add(rl); } }
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2), x, archY(-len / 2) + 0.75, -len / 2, 8, 6));
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2), x, archY(len / 2) + 0.75, len / 2, 8, 6));
    });
    q.add(cyl(0.18, 0.25, 2.2, 6, M('#7d8fa3'), 0, -0.5, 0));
    scene.add(q);
    bridges.push({ a: va, b: vb, len, archY });
  }
  PLACE.slice(1).forEach(P => {
    const dir = new THREE.Vector3(P.pos[0], 0, P.pos[2]).normalize();
    const R0 = PLACE[0].R, d = Math.hypot(P.pos[0], P.pos[2]);
    bridge([dir.x * (R0 - 0.4), SURF, dir.z * (R0 - 0.4)], [dir.x * (d - P.R + 0.4), SURF, dir.z * (d - P.R + 0.4)]);
  });

  /* ---------- 送貨員：沿著橋把包裹送到各島 ---------- */
  const courierRes = C.center.courier;
  const courier = person('#3d7dd6', '#d64545', 'courier');
  courier.userData.resId = courierRes.id; courier.userData.islandId = 'center';
  scene.add(courier); peopleGroups.push(courier);
  resById[courierRes.id] = courierRes;
  const route = [];
  PLACE.slice(1).forEach(P => {
    const dir = new THREE.Vector3(P.pos[0], 0, P.pos[2]).normalize(), d = Math.hypot(P.pos[0], P.pos[2]);
    route.push(dir.clone().multiplyScalar(2.5 + 2.4), dir.clone().multiplyScalar(d - P.R * 0.55), dir.clone().multiplyScalar(2.5 + 2.4));
  });
  const courierW = { p: courier, courier: true, seg: 0, u: 0, talk: 0 };
  walkers.push(courierW);
  function groundY(x, z) {
    for (const b of bridges) {
      const ab = b.b.clone().sub(b.a), t = clamp(((x - b.a.x) * ab.x + (z - b.a.z) * ab.z) / ab.lengthSq(), 0, 1);
      const px = b.a.x + ab.x * t, pz = b.a.z + ab.z * t;
      if (Math.hypot(x - px, z - pz) < 0.95 && t > 0 && t < 1) return SURF + b.archY((t - 0.5) * b.len) + 0.06;
    }
    return SURF;
  }

  /* ---------- 動物 ---------- */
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
    g.add(sph(0.1, l, 0, 0.22, 0.12, 6, 5));
    g.add(sph(0.12, o, 0, 0.38, 0.14, 8, 6));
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
    const bk = box(0.1, 0.04, 0.14, M('#ffb02e'), 0, 0.35, 0.38); g.add(bk);
    g.add(sph(0.022, M('#111'), -0.08, 0.42, 0.3, 4, 3)); g.add(sph(0.022, M('#111'), 0.08, 0.42, 0.3, 4, 3));
    const w = sph(0.14, M('#8a6440'), 0.16, 0.16, -0.02, 6, 5); w.scale.set(0.3, 0.6, 1.2); g.add(w); const w2 = w.clone(); w2.position.x = -0.16; g.add(w2);
    return g;
  }
  function butterfly(col) {
    const g = new THREE.Group();
    const bd = cyl(0.015, 0.015, 0.16, 4, M('#222'), 0, 0, 0); bd.rotation.x = Math.PI / 2; g.add(bd);
    const wm = M(col, { side: THREE.DoubleSide });
    const L = new THREE.Group(), R = new THREE.Group();
    const wl = box(0.18, 0.01, 0.2, wm, -0.1, 0, 0.02), wr = box(0.18, 0.01, 0.2, wm, 0.1, 0, 0.02);
    const wl2 = box(0.13, 0.01, 0.12, wm, -0.08, 0, -0.1), wr2 = box(0.13, 0.01, 0.12, wm, 0.08, 0, -0.1);
    L.add(wl, wl2); R.add(wr, wr2); g.add(L, R); g.userData.w = { L, R };
    g.traverse(o => { o.castShadow = false; });
    return g;
  }
  const place = (id, a, d) => { const n = worldNodes[id]; return [Math.cos(a) * d, Math.sin(a) * d]; };
  const animalHosts = { squirrel: ['island-02', 'center'], rabbit: ['island-01', 'island-03'], duck: ['island-04', 'island-04', 'center', 'island-01'], butterfly: ['island-04', 'island-04', 'island-04', 'center', 'island-01'] };
  (C.animals || [{ id: 'squirrel' }, { id: 'rabbit' }, { id: 'duck' }, { id: 'butterfly' }]).forEach(an => {
    (animalHosts[an.id] || []).forEach((host, k) => {
      const n = worldNodes[host], r = rng(300 + k * 7 + an.id.length);
      let m;
      if (an.id === 'rabbit') m = rabbit(); else if (an.id === 'squirrel') m = squirrel(); else if (an.id === 'duck') m = duck(); else m = butterfly(['#ff9a3c', '#7ad0ff', '#ffd84a', '#ff6f91', '#b58cff'][k % 5]);
      n.group.add(m);
      const fieldA = host === 'center' ? 0.2 : host === 'island-04' ? (n.facing + Math.PI * 0.75) : (n.facing + 1.2);
      animals.push({ m, kind: an.id, R: n.R, ph: r() * 6.28, spd: 0.4 + r() * 0.3, a0: r() * 6.28, cx: Math.cos(fieldA) * n.R * (host === 'island-04' ? 0.62 : 0.6), cz: Math.sin(fieldA) * n.R * (host === 'island-04' ? 0.62 : 0.6), host });
    });
  });

  /* ---------- 天空：雲、鳥、帆船、雪花、螢火蟲 ---------- */
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 1, transparent: true, opacity: 0.94 });
  const clouds = [], cr = rng(7);
  function cloud(x, y, z, s) {
    const g = new THREE.Group(), n = 3 + Math.floor(cr() * 3);
    for (let j = 0; j < n; j++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry((1.4 + cr() * 1.2) * s, 0), cloudMat); c.position.set((j * 1.8 - n) * s, cr() * 0.6 * s, cr() * 1.2 * s); c.scale.y = 0.6; g.add(c); }
    g.position.set(x, y, z); scene.add(g); return g;
  }
  for (let k = 0; k < 14; k++) { const a = cr() * 6.28, d = 34 + cr() * 50; clouds.push({ g: cloud(Math.cos(a) * d, 17 + cr() * 8, Math.sin(a) * d, 0.7 + cr() * 0.5), a, d, v: 0.006 + cr() * 0.008 }); }
  const cineClouds = [];       // 開場要穿過的雲層
  for (let k = 0; k < 14; k++) { const a = -Math.PI + (k / 14) * 1.6 - 0.3, d = 120 + cr() * 60; cineClouds.push(cloud(Math.sin(a) * d, 52 + cr() * 22, Math.cos(a) * d, 3.2)); }
  const birds = [];
  for (let k = 0; k < 8; k++) {
    const g = new THREE.Group(), bm = M('#f4f6f8');
    const pl = new THREE.Group(), pr = new THREE.Group(); pl.add(box(0.6, 0.04, 0.2, bm, -0.3, 0, 0), box(0.2, 0.05, 0.16, M('#555b66'), -0.62, 0, 0)); pr.add(box(0.6, 0.04, 0.2, bm, 0.3, 0, 0), box(0.2, 0.05, 0.16, M('#555b66'), 0.62, 0, 0));
    g.add(pl, pr, sph(0.12, bm, 0, 0, 0.05, 6, 5));
    scene.add(g); birds.push({ g, pl, pr, rad: 18 + (k % 4) * 7, y: 13 + (k % 3) * 2.5, ph: k * 0.8, spd: 0.17 + (k % 3) * 0.04, dir: k % 2 ? 1 : -1 });
  }
  const boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group();
    g.add(box(2.6, 0.5, 1.0, M('#8a5a33'), 0, 0.1, 0)); g.add(box(2.2, 0.08, 0.8, M('#c99a5b'), 0, 0.38, 0)); g.add(box(0.1, 2.6, 0.1, M('#5a3a22'), 0, 1.5, 0));
    const sail = cone(1.0, 2.3, 3, M(k === 1 ? '#ffd8a8' : '#ffffff', { side: THREE.DoubleSide }), 0.1, 1.6, 0); sail.scale.z = 0.12; g.add(sail);
    g.add(box(0.2, 0.2, 0.2, glowMat('#ffd98a', 2.4), -1.1, 0.55, 0));
    scene.add(g); boats.push({ g, rad: 36 + k * 10, ph: k * 2.1, spd: 0.04 - k * 0.007 });
  }
  const SN = 260, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(SN * 3), snowV = [];
  for (let k = 0; k < SN; k++) { snowArr[k * 3] = (Math.random() - 0.5) * 90; snowArr[k * 3 + 1] = Math.random() * 30; snowArr[k * 3 + 2] = (Math.random() - 0.5) * 90; snowV.push(0.25 + Math.random() * 0.35); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3));
  const snowPts = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: '#ffc2d1', size: 0.14, transparent: true, opacity: 0.8, depthWrite: false }));
  snowPts.frustumCulled = false; scene.add(snowPts);
  const FF = 90, ffGeo = new THREE.BufferGeometry(), ffPos = new Float32Array(FF * 3), ffSeed = [];
  const ffHosts = ['island-04', 'center', 'island-01', 'island-04'];
  for (let k = 0; k < FF; k++) {
    const n = worldNodes[ffHosts[k % 4]], a = Math.random() * 6.28, d = Math.random() * n.R * 0.85;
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
      L.el.innerHTML = `${narrow() && info.short ? info.short : info.title}<small>${info.sub}</small>`;
      L.el.classList.toggle('done', !!info.done);
      L.w = L.el.offsetWidth || 120; L.h = L.el.offsetHeight || 38;
      if (P.id !== 'center' && towerPanels[P.id]) towerPanels[P.id].userData.done = !!info.done;
    });
  }
  const tv = new THREE.Vector3();
  let walking = false;
  function placeLabels() {
    const w = container.clientWidth, h = container.clientHeight, items = [];
    PLACE.forEach(P => {
      const n = worldNodes[P.id], L = labels[P.id];
      tv.set(n.pos.x, (P.id === 'center' ? 12.6 : 7.2), n.pos.z).project(camera);
      if (tv.z > 1 || tv.z < -1 || (walking && camera.position.distanceTo(n.pos) < n.R * 0.9)) { L.el.style.visibility = 'hidden'; return; }
      L.el.style.visibility = 'visible';
      items.push({ L, x: (tv.x * 0.5 + 0.5) * w, y: (-tv.y * 0.5 + 0.5) * h, z: tv.z });
    });
    items.sort((a, b) => a.y - b.y);
    for (let i = 0; i < items.length; i++) for (let j = 0; j < i; j++) {
      const A = items[j], B = items[i];
      if (Math.abs(A.x - B.x) < (A.L.w + B.L.w) / 2 + 4 && Math.abs(A.y - B.y) < (A.L.h + B.L.h) / 2 + 2) B.y = A.y + (A.L.h + B.L.h) / 2 + 4;
    }
    const barH = (document.getElementById('bar') || {}).offsetHeight || 0;
    items.forEach(o => { if (o.y - o.L.h < barH + 2) { o.L.el.style.visibility = 'hidden'; return; } o.L.el.style.transform = `translate(${Math.round(o.x - o.L.w / 2)}px, ${Math.round(o.y - o.L.h)}px)`; o.L.el.style.zIndex = String(Math.round((1 - o.z) * 1000)); });
  }

  /* ---------- 日夜 ---------- */
  let curN = 0, curHour = 12;
  const cA = new THREE.Color(), dusk = new THREE.Color('#ff9a5a'), nightC = new THREE.Color('#8fa8ff');
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.55, n);
    sun.color.set('#ffffff').lerp(dusk, w).lerp(nightC, n);
    hemi.intensity = lerp(0.9, 0.75, n);
    hemi.color.set('#dcefff').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#7a8ad0'), n);
    const ang = clamp((h - 6) / 12, 0, 1) * Math.PI;
    const spv = new THREE.Vector3(Math.cos(ang) * -50, Math.sin(ang) * 42 + 8, 22);
    const hn = h < 6 ? h + 24 : h, ang2 = clamp((hn - 18) / 12, 0, 1) * Math.PI;
    const mpv = new THREE.Vector3(Math.cos(ang2) * -50, Math.sin(ang2) * 42 + 8, 22);
    sun.position.copy(n > 0.5 ? mpv : spv);
    sunBall.position.copy(spv).multiplyScalar(4); moonBall.position.copy(mpv).multiplyScalar(4);
    sunBall.visible = n < 0.8 && h >= 5.5 && h <= 19; moonBall.visible = n > 0.3;
    starMat.opacity = clamp((n - 0.3) * 1.4, 0, 0.9);
    cloudMat.color.set('#ffffff').lerp(new THREE.Color('#ffc9a0'), w * 0.6).lerp(new THREE.Color('#5a6684'), n);
    sea.material.color.set('#3d8fb8').lerp(new THREE.Color('#e08a6a'), w * 0.22).lerp(new THREE.Color('#1d4664'), n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
    // 鐘面
    const hands = landmarks.center.userData.clockHands;
    hands.forEach(c => { c.hp.rotation.z = -((h % 12) / 12) * Math.PI * 2; c.mp.rotation.z = -((h % 1)) * Math.PI * 2; });
  }
  let bgHex = '#f6f0e4';
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#1a2a3c'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
  }
  function setBackground(hex) { bgHex = hex; applyFog(); }

  /* ---------- 相機：總覽、弧線飛近、電影史詩開場 ---------- */
  let camAnim = null, cinema = null;
  function overview() {
    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    const portrait = aspect < 0.9;
    const D = portrait ? 31 / (0.466 * aspect) : Math.max(56, 30 / (0.466 * Math.min(aspect, 1.9)));
    controls.maxDistance = Math.max(100, D * 1.4);
    return { pos: portrait ? new THREE.Vector3(0, D * 0.74, D * 0.67) : new THREE.Vector3(0, D * 0.55, D * 0.84), target: new THREE.Vector3(0, portrait ? -2 : 0.5, 0) };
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
    const out = id === 'center' ? Math.PI / 2 : Math.atan2(c.z, c.x);      // 島的正面：朝外
    const m = narrow() ? 2.3 : 1;
    const dist = (id === 'center' ? 22 : 15) * m, up = (id === 'center' ? 12 : 8.5) * m;
    const fp = camera.position.clone(), ft = controls.target.clone();
    let a0 = Math.atan2(fp.z - c.z, fp.x - c.x); const r0 = Math.hypot(fp.x - c.x, fp.z - c.z), h0 = fp.y;
    let da = out - a0; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    const tt = new THREE.Vector3(c.x, 1.8, c.z);
    if (opts.panel !== false) {
      if (narrow()) tt.y -= 12.5;                                                    // 手機：底部抽屜擋下半部
      else { const side = new THREE.Vector3(Math.sin(out), 0, -Math.cos(out)); tt.add(side.multiplyScalar(-3.6)); }   // 桌機：面板在右
    }
    const lift = Math.max(6, r0 * 0.25);
    startPath(e => {
      const a = a0 + da * e, r = lerp(r0, dist, e), h = lerp(h0, up, e) + Math.sin(Math.PI * Math.min(1, e * 1.3)) * lift;   // 先拉高、沿弧線繞到正面、再推近
      camera.position.set(c.x + Math.cos(a) * r, h, c.z + Math.sin(a) * r);
      controls.target.lerpVectors(ft, tt, e);
    }, 2.1, opts.done);
  }
  function home() {
    const o = overview(), fp = camera.position.clone(), ft = controls.target.clone();
    startPath(e => { camera.position.lerpVectors(fp, o.pos, e); camera.position.y += Math.sin(Math.PI * e) * 5; controls.target.lerpVectors(ft, o.target, e); }, 1.6);
  }
  function startCinema(onEnd) {
    controls.enabled = false;
    container.classList.add('dof');
    cinema = { t: 0, dur: motion ? 5.6 : 0.01, onEnd };
  }
  function stepCinema(dt) {
    const c = cinema; c.t += dt;
    const k = clamp(c.t / c.dur, 0, 1);
    if (k > 0.18) container.classList.remove('dof');
    const o = overview(), fR = Math.hypot(o.pos.x, o.pos.z), fH = o.pos.y;
    const th = -Math.PI * (1 - ease(k));                                // 環繞半圈
    let R, H;
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(230, 95, u); H = lerp(150, 40, u); }                 // 高空穿過雲層
    else if (k < 0.68) { const u = ease((k - 0.3) / 0.38); R = lerp(95, 26, u); H = lerp(40, 9, u); }    // 俯衝拉近
    else { const u = ease((k - 0.68) / 0.32); R = lerp(26, fR, u); H = lerp(9, fH, u); }                   // 拉遠成全景
    camera.position.set(Math.sin(th) * R, H, Math.cos(th) * R);
    controls.target.set(0, lerp(3, 0.5, k), 0);
    camera.lookAt(controls.target);
    if (k >= 1) {
      cinema = null; container.classList.remove('dof');
      cineClouds.forEach(g => scene.remove(g));
      camera.position.copy(o.pos); controls.target.copy(o.target); controls.enabled = true; controls.update();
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
  }
  function exitWalk() {
    walking = false; walk.keys = {}; walk.pad = {};
    camera.fov = 50; camera.updateProjectionMatrix();
    const o = overview(); camera.position.copy(o.pos); controls.target.copy(o.target); controls.enabled = true; controls.update();
  }
  function stepWalk(dt) {
    const k = walk.keys, p = walk.pad;
    const fwd = (k.KeyW || k.ArrowUp || p.f ? 1 : 0) - (k.KeyS || k.ArrowDown || p.b ? 1 : 0);
    const turn = (k.ArrowLeft || p.l ? 1 : 0) - (k.ArrowRight || p.r ? 1 : 0);
    const strafe = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
    walk.yaw += turn * dt * 1.8;
    const sp = 4.2 * dt;
    const dx = Math.sin(walk.yaw) * fwd * sp - Math.cos(walk.yaw) * strafe * sp, dz = Math.cos(walk.yaw) * fwd * sp + Math.sin(walk.yaw) * strafe * sp;
    const x = camera.position.x, z = camera.position.z;
    if (walkable(x + dx, z + dz)) { camera.position.x += dx; camera.position.z += dz; }
    else if (walkable(x + dx, z)) camera.position.x += dx;
    else if (walkable(x, z + dz)) camera.position.z += dz;
    const gy = groundY(camera.position.x, camera.position.z) + EYE + (fwd ? Math.sin(performance.now() / 140) * 0.03 * motion : 0);
    camera.position.y = lerp(camera.position.y, gy, 0.3);
    const look = new THREE.Vector3(Math.sin(walk.yaw) * Math.cos(walk.pitch), Math.sin(walk.pitch), Math.cos(walk.yaw) * Math.cos(walk.pitch));
    camera.lookAt(camera.position.clone().add(look));
  }
  const keyHandler = (e, down) => {
    if (!walking) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { walk.keys[e.code] = down; e.preventDefault(); }
    if (down && e.code === 'KeyE') interactNear();
  };
  addEventListener('keydown', e => keyHandler(e, true));
  addEventListener('keyup', e => keyHandler(e, false));
  addEventListener('blur', () => { walk.keys = {}; });
  function interactNear() {
    const wp = new THREE.Vector3();
    let best = null, bd = 3.2;
    peopleGroups.forEach(p => { p.getWorldPosition(wp); const d = Math.hypot(wp.x - camera.position.x, wp.z - camera.position.z); if (d < bd) { bd = d; best = { p }; } });
    pickups.forEach(o => { if (!o.s.visible) return; o.hit.getWorldPosition(wp); const d = Math.hypot(wp.x - camera.position.x, wp.z - camera.position.z); if (d < bd) { bd = d; best = { pick: o }; } });
    if (!best) { hooks.toast && hooks.toast('附近沒有可以互動的居民或東西'); return; }
    if (best.p) talkTo(best.p); else pick(best.pick);
  }

  /* ---------- 點擊：撿東西 → 居民 → 島 ---------- */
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
    if (walking) return;
    hit = ray.intersectObjects(pickIslands, true)[0];
    if (hit) { let o = hit.object; while (o && !(o.userData && o.userData.islandId)) o = o.parent; if (o) hooks.onPickIsland(o.userData.islandId); }
  });
  function pick(o) {
    if (!o || !o.s.visible) return;
    o.s.visible = false; o.ring.visible = false;
    hooks.onPick(o.id, o.item);
  }
  function syncPickups(taken) {
    const now = Date.now();
    pickups.forEach(o => { const t = taken[o.id]; const vis = !t || now - t > 45000; o.s.visible = vis; o.ring.visible = vis; });
  }
  const bubbleV = new THREE.Vector3();
  function screenOf(p) { p.getWorldPosition(bubbleV); bubbleV.y += 2.0; bubbleV.project(camera); const r = el.getBoundingClientRect(); return [r.left + (bubbleV.x * 0.5 + 0.5) * r.width, r.top + (-bubbleV.y * 0.5 + 0.5) * r.height, bubbleV.z]; }
  function talkTo(p) {
    const w = walkers.find(x => x.p === p); if (!w) return;
    if (talking) talking.talk = 0;
    talking = w; w.talk = 1;
    const [x, y] = screenOf(p);
    hooks.onPickResident(p.userData.resId, x, y);
  }
  function endTalk() { if (talking) { talking.talk = 0; talking = null; } }

  /* ---------- 主迴圈 ---------- */
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
    refreshLabels();
  }
  addEventListener('resize', resize);
  resize();
  { const o = overview(); camera.position.set(0, 150, -230); controls.target.copy(o.target); camera.lookAt(controls.target); }

  let last = performance.now(), time = 0, paused = false, frames = 0;
  const wv = new THREE.Vector3();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
    if (paused) return;
    time += dt; frames++;
    const tm = time * motion;
    if (cinema) stepCinema(dt); else if (walking) stepWalk(dt); else if (camAnim) stepAnim(dt); else controls.update();

    animateSea(time);
    anims.forEach(f => f(time, dt));
    // 五官瞭望台的大眼睛看著鏡頭
    const eye = landmarks['island-01'].userData.eye;
    if (eye) { eye.getWorldPosition(wv); const d = camera.position.clone().sub(wv); eye.rotation.y = Math.atan2(d.x, d.z); eye.rotation.x = -Math.atan2(d.y, Math.hypot(d.x, d.z)) * 0.6; }

    // 居民
    walkers.forEach(w => {
      const { armL, armR } = w.p.userData.arms;
      if (w.courier) {
        if (!w.talk && motion) {
          const a = route[w.seg], b = route[(w.seg + 1) % route.length], L = a.distanceTo(b);
          w.u += dt * 1.6 / Math.max(0.5, L);
          if (w.u >= 1) { w.u = 0; w.seg = (w.seg + 1) % route.length; }
          const x = lerp(a.x, b.x, w.u), z = lerp(a.z, b.z, w.u);
          w.p.position.set(x, groundY(x, z), z); w.p.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
          armL.rotation.x = Math.sin(tm * 6) * 0.6; armR.rotation.x = -Math.sin(tm * 6) * 0.6; armR.rotation.z = 0;
        } else if (w.talk) { armR.rotation.z = 2.6 + Math.sin(time * 10) * 0.4; w.p.rotation.y = Math.atan2(camera.position.x - w.p.position.x, camera.position.z - w.p.position.z); }
        if (!motion && w.u === 0 && w.seg === 0) { const a = route[0]; w.p.position.set(a.x, SURF, a.z); }
        return;
      }
      if (w.still) {
        w.p.position.y = SURF + (w.talk ? 0 : Math.abs(Math.sin(tm * 2)) * 0.1);
        armR.rotation.z = w.talk ? 2.6 + Math.sin(time * 10) * 0.4 : Math.sin(tm * 2) * 0.2;
        if (w.talk) { w.p.getWorldPosition(wv); w.p.rotation.y = Math.atan2(camera.position.x - wv.x, camera.position.z - wv.z); }
        return;
      }
      if (!w.talk) {
        w.ph += w.spd * w.dirn * dt * motion;
        const x = Math.cos(w.ph) * w.rad, z = Math.sin(w.ph) * w.rad;
        w.p.position.set(x, SURF, z); w.p.rotation.y = Math.atan2(-Math.sin(w.ph) * w.dirn, Math.cos(w.ph) * w.dirn);
        armL.rotation.x = Math.sin(tm * 5) * 0.6; armR.rotation.x = -Math.sin(tm * 5) * 0.6; armR.rotation.z = 0;
      } else {
        armL.rotation.x = 0; armR.rotation.x = 0; armR.rotation.z = 2.6 + Math.sin(time * 10) * 0.4;
        w.p.getWorldPosition(wv); w.p.rotation.y = Math.atan2(camera.position.x - wv.x, camera.position.z - wv.z);
      }
    });
    if (talking) { const [x, y, z] = screenOf(talking.p); if (z < 1) hooks.onBubbleMove(x, y); }

    // 動物
    animals.forEach(a => {
      const t = tm * a.spd + a.ph, m = a.m;
      if (a.kind === 'rabbit') { const ang = t * 0.5 + a.a0; m.position.set(a.cx + Math.cos(ang) * 1.3, SURF + Math.abs(Math.sin(t * 5)) * 0.25 * (motion ? 1 : 0), a.cz + Math.sin(ang) * 1.3); m.rotation.y = -ang; }
      else if (a.kind === 'squirrel') { const run = (Math.sin(t * 0.7) > -0.2); const ang = (run ? t : Math.floor(t)) * 0.8 + a.a0; m.position.set(a.cx + Math.cos(ang) * 1.6, SURF + (run ? Math.abs(Math.sin(t * 9)) * 0.08 : 0), a.cz + Math.sin(ang) * 1.6); m.rotation.y = -ang; m.userData.tail.rotation.x = Math.sin(t * 4) * 0.25; }
      else if (a.kind === 'duck') { const ang = t * 0.16 + a.a0; m.position.set(Math.cos(ang) * a.R * 1.12, SEA + 0.02 + Math.sin(t * 3) * 0.03, Math.sin(ang) * a.R * 1.12); m.rotation.y = -ang + Math.PI; }
      else if (a.kind === 'butterfly') { m.position.set(a.cx + Math.cos(t * 0.9 + a.a0) * 1.2, SURF + 0.9 + Math.sin(t * 2.1) * 0.35, a.cz + Math.sin(t * 0.7 + a.a0) * 1.2); m.rotation.y = t * 0.9; const f = motion ? Math.sin(time * 18 + a.ph) * 0.9 : 0.3; m.userData.w.L.rotation.z = f; m.userData.w.R.rotation.z = -f; m.visible = curN < 0.6; }
    });

    // 撿得到的東西：上下浮動
    pickups.forEach(o => { if (o.s.visible) { o.s.position.y = o.base + Math.sin(tm * 2.4 + o.ph) * 0.12; o.ring.material.opacity = 0.5 + Math.sin(time * 3 + o.ph) * 0.3; } });
    if ((frames & 63) === 0) hooks.syncPickups && hooks.syncPickups();

    // 天空與海
    clouds.forEach(c => { c.a += c.v * dt * motion; c.g.position.x = Math.cos(c.a) * c.d; c.g.position.z = Math.sin(c.a) * c.d; c.g.rotation.y = -c.a; });
    birds.forEach(b => { const t = tm * b.spd * b.dir + b.ph; b.g.position.set(Math.cos(t) * b.rad, b.y + Math.sin(t * 3) * 0.5, Math.sin(t) * b.rad); b.g.rotation.y = -t + (b.dir > 0 ? 0 : Math.PI); const f = Math.sin(time * 9 * motion + b.ph) * 0.6; b.pl.rotation.z = f; b.pr.rotation.z = -f; });
    boats.forEach(b => { const t = tm * b.spd + b.ph; b.g.position.set(Math.cos(t) * b.rad, SEA + 0.3 + Math.sin(tm * 1.5 + b.ph) * 0.15, Math.sin(t) * b.rad); b.g.rotation.y = -t; b.g.rotation.z = Math.sin(tm * 1.3 + b.ph) * 0.05; });
    floes.forEach(o => { o.f.position.y = SEA + 0.05 + Math.sin(tm * 0.8 + o.ph) * 0.06; });
    snowPts.visible = motion > 0;
    if (motion) {
      const a = snowGeo.attributes.position.array;
      for (let k = 0; k < SN; k++) { a[k * 3 + 1] -= snowV[k] * dt; a[k * 3] += Math.sin(time * 0.6 + k) * 0.004; if (a[k * 3 + 1] < SEA) a[k * 3 + 1] = 30; }
      snowGeo.attributes.position.needsUpdate = true;
      snowPts.position.set(camera.position.x * 0.5, 0, camera.position.z * 0.5);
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
    focus, home, setHour, setBackground, refreshLabels, endTalk, syncPickups,
    setPaused(b) { paused = !!b; labelHost.style.visibility = paused ? 'hidden' : ''; if (!paused) last = performance.now(); },
    setReduced(b) { motion = b ? 0 : 1; },
    startCinema, skipCinema, skipAnim, enterWalk, exitWalk,
    setPad(dir, on) { walk.pad[dir] = on; },
    interactNear,
    get walking() { return walking; },
    get busy() { return !!(cinema || camAnim); },
    get cinemaActive() { return !!cinema; },
    debug: { camera, scene, renderer, worldNodes, peopleGroups, pickups, walkable, info: () => renderer.info }
  };
}
