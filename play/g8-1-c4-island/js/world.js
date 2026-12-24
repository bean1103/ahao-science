// 3D 彩虹水晶群島（Three.js r160）：水晶島、地標（針孔成像箱、雷射反射台、折射水槽、凸透鏡、三稜鏡）、彩虹橋、居民、動物、冒險者、大三稜鏡與放大鏡遠景、泡泡與燈籠船、日夜燈光、運鏡、地面漫遊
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
  scene.background = new THREE.Color('#f1effc');
  scene.fog = new THREE.Fog('#f1effc', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#8fb0cf') }, hor: { value: new THREE.Color('#f1effc') } };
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
  const glassM = (col, op) => new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: op, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  /* ---------- 遠景：大三稜鏡與彩虹、放大鏡、水晶山剪影 ---------- */
  const V3 = (a, b, c) => new THREE.Vector3(a, b, c);
  const VOLC = new THREE.Vector3(-34, 0, -175);
  const CANDY = ['#ff5a5f', '#ff9f43', '#ffd43b', '#4cc96f', '#3fa7f5', '#5b6cf0', '#a55eea'];      // 紅橙黃綠藍靛紫
  const DARK = M('#33305a'), GOLDM = M('#e2a92f', { metalness: 0.4, roughness: 0.35 }), STEEL = M('#cdd5e0', { metalness: 0.45, roughness: 0.35 }), WOOD = M('#b06f3a'), WHITE = M('#ffffff');
  const poolMat = new THREE.MeshStandardMaterial({ color: '#46b7e8', emissive: '#1f7fb0', emissiveIntensity: 0.2, roughness: 0.12, flatShading: true });
  glowMats.push({ m: poolMat, max: 0.5, base: 0.2 });
  const rayM = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: op < 1, opacity: op, depthWrite: op >= 1 });
  const UP = V3(0, 1, 0);
  function ray3(g, col, r, op) {         // 可以每一格重新指定兩端的光線
    const m = mesh(new THREE.CylinderGeometry(r, r, 1, 6), rayM(col, op == null ? 0.95 : op), 0, 0, 0, false), d = V3(0, 0, 0); m.receiveShadow = false; m.raycast = () => {}; g.add(m);
    return { m, set(a, b) { d.copy(b).sub(a); const L = d.length() || 0.001; m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / L)); } };
  }
  const cryM = {};
  const cryMat = col => cryM[col] || (cryM[col] = (() => { const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.12, flatShading: true, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.92 }); glowMats.push({ m, max: 0.75, base: 0.12 }); return m; })());
  function crystal(h, r, col) { const q = new THREE.Group(), m = cryMat(col); q.add(cyl(r, r * 0.8, h * 0.7, 6, m, 0, h * 0.35, 0), cone(r, h * 0.3, 6, m, 0, h * 0.85, 0)); return q; }      // 底在 y＝0
  const far = (x, z) => { const g = new THREE.Group(); g.position.set(x, SEA - 0.6, z); g.rotation.y = Math.atan2(-x, -z); return g; };
  const flat = g => { g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); scene.add(g); return g; };
  function band(g, pts, col, op) {      // 一片平的光帶（四個點）
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => pts[i]), 3)); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, fog: false })); m.raycast = () => {}; g.add(m); return m;
  }
  function farPrism(x, z) {        // 遠方的大三稜鏡：白光進去，彩虹出來
    const g = far(x, z); g.add(cyl(24, 27, 5, 6, M('#6a5fc0'), 0, 2.5, 0), cyl(20, 22, 4, 6, M('#8f84e0'), 0, 7, 0)); const p = mesh(new THREE.CylinderGeometry(21, 21, 15, 3), new THREE.MeshStandardMaterial({ color: '#dff1ff', emissive: '#a9c8ff', emissiveIntensity: 0.25, transparent: true, opacity: 0.8, roughness: 0.05, flatShading: true }), 0, 20, 0); p.rotation.set(Math.PI / 2, Math.PI, 0, 'YXZ'); g.add(p); glowMats.push({ m: p.material, max: 0.9, base: 0.25 });
    band(g, [[-90, 12, 8], [-90, 15.5, 8], [-9, 24.5, 8], [-9, 21, 8]], '#ffffff', 0.85); CANDY.forEach((c, k) => { const a = t => 26 - k * t; band(g, [[8, 24.5 - k * 0.55, 8], [8, 24 - k * 0.55, 8], [100, a(4.6) - 2 - 4.6, 8], [100, a(4.6) - 2, 8]], c, 0.8); }); return flat(g);
  }
  function farLens(x, z, s, col) {       // 立在海上的大放大鏡
    const g = far(x, z), m = M(col); g.scale.setScalar(s); g.add(cyl(2, 2.6, 26, 12, m, 0, 11, 0), mesh(new THREE.TorusGeometry(15, 1.7, 10, 40), GOLDM, 0, 38, 0)); const l = sph(14.6, glassM('#dff3ff', 0.42), 0, 38, 0, 28, 18); l.scale.z = 0.2; g.add(l); const h = band(g, [[-8, 41, 3.2], [-5, 47, 3.2], [-2, 48, 3.2], [-6, 40, 3.2]], '#ffffff', 0.7); h.renderOrder = 2; g.rotation.z = 0.06; return flat(g);
  }
  function farCluster(x, z, seed) { const g = far(x, z), r = rng(seed); for (let k = 0; k < 7; k++) { const c = crystal(16 + r() * 26, 4 + r() * 3, CANDY[Math.floor(r() * 7)]); c.position.set((r() - 0.5) * 30, 0, (r() - 0.5) * 16); c.rotation.set((r() - 0.5) * 0.4, r() * 6, (r() - 0.5) * 0.6); g.add(c); } return flat(g); }
  farPrism(VOLC.x, VOLC.z);
  hiOnly.push(farLens(82, -160, 0.95, '#7a3fb0'), farCluster(-118, -132, 5), farCluster(140, -84, 12), farLens(-150, 6, 0.8, '#1f8f9a'), farCluster(150, 30, 21), farCluster(-150, 70, 30));
  const silMat = new THREE.MeshBasicMaterial({ color: '#c9c3ea', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes);
  { const r = rng(17); for (let k = 0; k < 78; k++) { const a = (k / 78) * TAU, d = 234 + r() * 12; if (Math.abs(a - 4.5) < 0.14) continue; const h = 18 + r() * 30, m = cone(7 + r() * 6, h, 5, silMat, Math.cos(a) * d, SEA + h / 2 - 2, Math.sin(a) * d); m.rotation.set((r() - 0.5) * 0.25, r() * 6, (r() - 0.5) * 0.25); m.castShadow = false; m.receiveShadow = false; silhouettes.add(m); } }
  hiOnly.push(silhouettes);
  /* ---------- 海與浪花 ---------- */
  const seaGeo = new THREE.PlaneGeometry(560, 560, 64, 64);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#6f7be0', flatShading: true, roughness: 0.22, metalness: 0.1 }));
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

  /* ---------- 島的底座：一圈水晶撐起來的彩色玻璃地板 ---------- */
  const GLASS = { 21: ['#ffe9c9', '#ffdcae', '#fff3dd', '#ffd1a1'], 22: ['#d8ebff', '#c2dfff', '#ebf5ff', '#b0d3fb'], 23: ['#d3f3ee', '#bbe9e4', '#e8faf6', '#a5dfd9'], 24: ['#eadcfb', '#dcc7f7', '#f5edfe', '#cfb5f2'], 25: ['#ffdfe8', '#ffd9ad', '#fff3b8', '#d5f3cf', '#cfe8ff', '#d9d6ff', '#efd3fb'] };
  const EDGE = { 21: ['#ff9f43', '#ffd43b', '#ff7a59'], 22: ['#3fa7f5', '#5b6cf0', '#8fd0ff'], 23: ['#2ec4b6', '#4cc96f', '#8fe6dc'], 24: ['#a55eea', '#7b6cf0', '#d9a6ff'], 25: CANDY, 11: CANDY };
  const paneTex = (cols, seed, deep) => drawTex(1024, 1024, (x, w) => {
    const r = rng(seed), rs = [0, 0.2, 0.42, 0.66, 0.86, 1.02], n = [6, 12, 18, 24, 30]; x.fillStyle = cols[0]; x.fillRect(0, 0, w, w); x.strokeStyle = deep ? '#4a437f' : '#ffffff'; x.lineWidth = deep ? 6 : 8;
    for (let k = 0; k < 5; k++) for (let j = 0; j < n[k]; j++) { const a0 = j / n[k] * TAU + k * 0.13, a1 = (j + 1) / n[k] * TAU + k * 0.13; x.beginPath(); x.arc(512, 512, rs[k + 1] * 512, a0, a1); x.arc(512, 512, rs[k] * 512, a1, a0, true); x.closePath(); x.fillStyle = cols[deep || cols.length > 4 ? (j + k * 2) % cols.length : Math.floor(r() * cols.length)]; x.fill(); x.stroke(); }
  });
  function shard(g, x, y, z, s, rot, col) { const p = cyl(0.26 * s, 0.3 * s, 0.07, 3 + Math.floor(rot * 7) % 3, M(col, { roughness: 0.15 }), x, y, z); p.rotation.y = rot; p.castShadow = false; g.add(p); }
  function buildIsland(R, seed, lushSide, facing, round) {
    const g = new THREE.Group(), r = rng(seed), E = EDGE[seed];
    const foamM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false });
    const top = mesh(new THREE.CircleGeometry(R * 1.04, 56), new THREE.MeshStandardMaterial({ map: paneTex(round ? ['#8d83d9', '#a79ee8', '#7a78d6', '#b9a4ec', '#8fa4ea', '#c9a6e6'] : GLASS[seed], seed, round), roughness: 0.55 }), 0, SURF - 0.02, 0, false); top.rotation.x = -Math.PI / 2; g.add(top);
    g.add(cyl(R * 1.05, R * 1.05, 0.26, 56, round ? GOLDM : WHITE, 0, SURF - 0.16, 0), cyl(R * 1.0, R * 0.9, 3, 18, M(round ? '#6a5fc0' : E[0], { roughness: 0.25 }), 0, -1.1, 0));
    const N = round ? 40 : 30; for (let k = 0; k < N; k++) {       // 水晶裙邊：往外斜斜長出來，頂端不高過地面
      const a = k * TAU / N + r() * 0.08, dA = Math.atan2(Math.sin(a - facing), Math.cos(a - facing)); const c = crystal(1.5 + r() * 0.75, 0.42 + r() * 0.3, E[k % E.length]), [x, z] = polar(a, R * (1.0 + r() * 0.04)); c.position.set(x, SEA - 0.75, z); c.rotation.set(0, faceOut(a), 0); c.rotateX(0.42 + r() * 0.25); if (!round && Math.abs(dA) > 2.95) c.scale.setScalar(0.7); g.add(c);
    }
    const f = mesh(new THREE.RingGeometry(R * 1.17, R * 1.28, 48), foamM, 0, SEA + 0.4, 0, false); f.rotation.x = -Math.PI / 2; g.add(f); foams.push({ m: f, ph: r() * 6 });
    for (let k = 0; k < 9; k++) { const [x, z] = polar(lushSide + (r() - 0.5) * 2, R * (0.64 + r() * 0.26)); shard(g, x, SURF + 0.03, z, 0.8 + r() * 0.5, r() * 6, CANDY[k % 7]); }
    for (let k = 0; k < 12; k++) { const [x, z] = polar(k * TAU / 12 + 0.13, R * 0.955), l = sph(0.09, glowMat(CANDY[k % 7], 2.2, 0.15), x, SURF + 0.05, z, 7, 5); l.castShadow = false; g.add(l); }
    return { g, r };
  }
  function mirrorPool(g, x, y, z, rad) {          // 倒影池：水面像鏡子，水晶倒映在水裡
    g.add(cyl(rad * 1.05, rad * 0.9, 0.42, 26, WHITE, x, y + 0.21, z), cyl(rad * 0.95, rad * 0.95, 0.06, 26, poolMat, x, y + 0.42, z));
    for (let k = 0; k < 3; k++) { const c = crystal(0.7 + k * 0.25, 0.14, CANDY[k * 2 + 1]), [a, b] = polar(3.6 + k * 0.55, rad * 0.98); c.position.set(x + a, y + 0.3, z + b); g.add(c); }
    const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false }), o = mesh(new THREE.TorusGeometry(1, 0.02, 5, 30), m, x, y + 0.47, z, false); o.rotation.x = Math.PI / 2; g.add(o); anims.push(t => { const u = (t * motion * 0.25) % 1, k = Math.max(0.02, u * rad * 0.9); o.scale.set(k, k, 1); m.opacity = (1 - u) * 0.7; });
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#ffffff'), s2 = M('#fff0b3');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = cyl(0.34, 0.34, 0.05, 6, k % 2 ? s1 : s2, x, SURF + 0.025, z); s.rotation.y = k * 0.7; s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = box(0.5, 0.05, 0.5, s1, x, SURF + 0.03, z); s.rotation.y = -facing; s.castShadow = false; g.add(s); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#8f84e0'), n = 7, rr = R * 0.88;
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
  function flashlight(g, x, z, rot) {     // 架在小台子上的手電筒，晚上光束更明顯
    const q = grp(x, z, rot); q.add(box(0.5, 0.5, 0.5, M('#6a5fc0'), 0, 0.25, 0)); const h = new THREE.Group(); h.position.set(0, 0.75, 0); h.rotation.x = -0.12; q.add(h); const add = (a, b, l, m, z2) => { const o = cyl(a, b, l, 14, m, 0, 0, z2); o.rotation.x = Math.PI / 2; h.add(o); };
    add(0.2, 0.2, 1.0, M('#ff7a59'), -0.25); add(0.36, 0.22, 0.4, DARK, 0.42); add(0.32, 0.32, 0.03, glowMat('#fff3b0', 2.4, 0.6), 0.63); h.add(box(0.12, 0.08, 0.2, WHITE, 0, 0.21, -0.1)); const m = new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }), c = mesh(new THREE.CylinderGeometry(0.75, 0.32, 1.9, 18, 1, true), m, 0, 0, 1.6, false); c.rotation.x = Math.PI / 2; c.raycast = () => {}; h.add(c); anims.push(() => { m.opacity = 0.14 + curN * 0.25; }); g.add(q);
  }
  function bench(g, x, z, rot) {
    const q = grp(x, z, rot), w = M('#ffcf70');
    q.add(box(1, 0.08, 0.36, w, 0, 0.38, 0)); q.add(box(1, 0.3, 0.06, w, 0, 0.6, -0.16));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {       // 透明色塊積木
    [[0, 0, 0, 0], [0.62, 0, 0.1, 2], [0.28, 0, 0.62, 4], [0.3, 1, 0.22, 3], [-0.62, 0, 0.45, 6]].forEach(([a, b, d, c]) => { const m = box(0.56, 0.56, 0.56, M(CANDY[c], { transparent: true, opacity: 0.8, roughness: 0.1 }), x + a, SURF + 0.28 + b * 0.56, z + d); m.rotation.y = a * 0.4; g.add(m); });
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
  function tree(g, x, z, s) {      // 水晶叢
    const q = grp(x, z, x * 3), o = Math.abs(Math.round(x * 7)); [[0, 0, 2.5, 0.36, 0, 0], [0.45, 0.1, 1.6, 0.27, 0, -0.32], [-0.42, 0.16, 1.8, 0.28, 0.05, 0.3], [0.05, 0.45, 1.2, 0.24, 0.42, 0], [-0.1, -0.42, 1.35, 0.24, -0.36, 0.1]].forEach(([a, b, h, r, rx, rz], k) => { const c = crystal(h * s, r * s, CANDY[(o + k * 2) % 7]); c.position.set(a * s, -0.05, b * s); c.rotation.set(rx, 0, rz); q.add(c); }); g.add(q);
  }
  function plum(g, x, z, s) {      // 七彩風車盆栽
    const q = grp(x, z, 0); q.add(cyl(0.6 * s, 0.44 * s, 0.7 * s, 12, M('#5b6cf0'), 0, 0.35 * s, 0), cyl(0.65 * s, 0.63 * s, 0.14 * s, 12, M('#4552c4'), 0, 0.72 * s, 0), cyl(0.55 * s, 0.55 * s, 0.05 * s, 12, M('#6b4a35'), 0, 0.8 * s, 0));
    [[0, 0, 2.1, 0.62, 0], [-0.32, 0.15, 1.5, 0.45, 2], [0.34, 0.12, 1.65, 0.48, 4]].forEach(([px, pz, h, r, c]) => { q.add(cyl(0.04 * s, 0.04 * s, h * s, 6, WHITE, px * s, (0.75 + h / 2) * s, pz * s)); const w = new THREE.Group(); w.position.set(px * s, (0.75 + h) * s, (pz + 0.1) * s); q.add(w); for (let k = 0; k < 6; k++) { const b = new THREE.Group(); b.rotation.z = k * TAU / 6; const l = cone(0.2 * s, r * s, 3, M(CANDY[(c + k) % 7]), 0, r * s * 0.55, 0); l.scale.z = 0.25; l.rotation.x = 0.15; b.add(l); w.add(b); } w.add(sph(0.09 * s, GOLDM, 0, 0, 0.05, 8, 6)); anims.push(t => { w.rotation.z = -t * (1.2 + c * 0.2) * motion; }); }); g.add(q); return q;
  }
  function rgbBoard(g, x, z, rot) {  // 三原色光：三盞燈照在同一面白板上
    const q = grp(x, z, rot); q.add(box(2.7, 2.3, 0.12, DARK, 0, 1.75, -0.5)); [-1.1, 1.1].forEach(a => q.add(box(0.12, 0.7, 0.12, STEEL, a, 0.35, -0.5))); const tex = drawTex(512, 432, (c, w, h) => { c.fillStyle = '#17143a'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'lighter'; [['#ff0000', 256, 150], ['#00ff00', 190, 265], ['#0000ff', 322, 265]].forEach(([k, a, b]) => { c.fillStyle = k; c.beginPath(); c.arc(a, b, 122, 0, TAU); c.fill(); }); }); plate(q, 2.5, 2.1, tex, 0, 1.75, -0.43, true);
    [['#ff5a5f', -0.75], ['#4cc96f', 0], ['#3f6cf5', 0.75]].forEach(([c, a]) => { const h = new THREE.Group(); h.position.set(a, 0.32, 0.75); h.rotation.x = 0.7; const o = cyl(0.16, 0.24, 0.4, 12, M(c), 0, 0, 0); o.rotation.x = Math.PI / 2; const l = cyl(0.2, 0.2, 0.04, 12, glowMat(c, 2.4, 0.6), 0, 0, -0.21); l.rotation.x = Math.PI / 2; h.add(o, l); q.add(h, box(0.3, 0.16, 0.3, DARK, a, 0.08, 0.75)); }); g.add(q);
  }
  function rainbowArch(g, x, z, rot) {     // 彩虹拱門
    const q = grp(x, z, rot); CANDY.forEach((c, k) => { const o = mesh(new THREE.TorusGeometry(1.75 - k * 0.12, 0.065, 7, 30, Math.PI), glowMat(c, 0.8, 0.1), 0, 0.15, 0); q.add(o); }); [-1.4, 1.4].forEach(a => { const c = sph(0.42, WHITE, a, 0.2, 0, 10, 8), d = sph(0.32, WHITE, a + 0.35, 0.16, 0.1, 9, 7); q.add(c, d); }); g.add(q); return q;
  }
  function scope(g, x, z, r) {      // 三腳架望遠鏡
    const q = grp(x, z, r() * 6.28); [0, 1, 2].forEach(k => { const [a, b] = polar(k * TAU / 3, 0.6); q.add(beam(V3(0, 1.25, 0), V3(a, 0.02, b), 0.05, WOOD)); }); const h = new THREE.Group(); h.position.y = 1.45; h.rotation.x = -0.45; q.add(h); [[0.24, 0.24, 1.1, '#7a3fb0', 0.35], [0.17, 0.17, 0.8, '#a55eea', -0.5], [0.28, 0.28, 0.12, '#ffcf70', 0.9], [0.2, 0.2, 0.1, '#ffcf70', -0.1], [0.14, 0.1, 0.12, '#33305a', -0.95]].forEach(([a, b, l, c, z2]) => { const o = cyl(a, b, l, 16, M(c), 0, 0, z2); o.rotation.x = Math.PI / 2; h.add(o); }); g.add(q); anims.push(t => { h.rotation.y = Math.sin(t * 0.4 * motion) * 0.35; });
  }
  function cottage(g, x, z, rot, wall, roof) {     // 照相機小屋
    const q = grp(x, z, rot); q.add(box(1.9, 1.15, 0.95, M(roof), 0, 0.58, 0), box(1.92, 0.22, 0.97, DARK, 0, 1.0, 0), box(0.7, 0.26, 0.6, DARK, 0, 1.26, 0), cyl(0.12, 0.12, 0.14, 12, M('#ff5a5f'), -0.65, 1.2, 0), box(0.34, 0.24, 0.1, glowMat('#fff3b0', 2.4, 0.4), 0.66, 1.02, 0.47)); [[0.5, 0.26, DARK, 0.55], [0.42, 0.3, STEEL, 0.6], [0.34, 0.34, glowMat('#8fd0ff', 1.2, 0.15), 0.62]].forEach(([r, l, m, z2]) => { const o = cyl(r, r, l, 22, m, -0.1, 0.55, z2); o.rotation.x = Math.PI / 2; q.add(o); }); g.add(q); return q;
  }
  function glasses(g, x, z, rot) {     // 巨大的眼鏡
    const q = grp(x, z, rot), f = M('#ff7a59', { roughness: 0.3 }); [-1, 1].forEach(sg => { q.add(mesh(new THREE.TorusGeometry(0.72, 0.09, 9, 28), f, sg * 0.92, 0.82, 0)); const l = cyl(0.68, 0.68, 0.04, 26, glassM('#bfe6ff', 0.45), sg * 0.92, 0.82, 0); l.rotation.x = Math.PI / 2; q.add(l, beam(V3(sg * 1.62, 0.95, 0), V3(sg * 1.62, 0.95, -1.3), 0.06, f), beam(V3(sg * 1.62, 0.95, -1.3), V3(sg * 1.62, 0.1, -1.7), 0.06, f)); const b = box(0.1, 0.75, 0.02, rayM('#ffffff', 0.55), sg * 0.92 - 0.2, 0.95, 0.05); b.rotation.z = -0.5; b.castShadow = false; q.add(b); }); q.add(beam(V3(-0.24, 1.0, 0), V3(0.24, 1.0, 0), 0.07, f)); g.add(q); return q;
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
    const aw = box(1.6, 0.08, 1.0, M(k ? '#3fa7f5' : '#ff5a5f'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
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
    boat.add(box(0.8, 0.3, 1.8, M('#5b6cf0'), 0, 0, 0)); boat.add(box(0.66, 0.06, 1.6, M('#d9b58a'), 0, 0.16, 0));
    q.add(boat);
    anims.push(t => { boat.rotation.z = Math.sin(t * 1.4 + a) * 0.06 * motion; boat.position.y = SEA - SURF + 0.3 + Math.sin(t * 1.1 + a) * 0.05 * motion; });
    g.add(q); return q;
  }

  /* ---------- 地標 ---------- */
  const towerPanels = {};
  function landTower() {       // 中央：彩虹燈塔，光束轉動
    const q = grp(0, 0, 0); q.add(cyl(2.75, 2.9, 0.3, 10, GOLDM, 0, 0.15, 0), cyl(2.3, 2.5, 0.35, 10, WHITE, 0, 0.45, 0));
    const N = 10; for (let k = 0; k < N; k++) { const r0 = 1.75 - k * 0.07, y = 0.62 + k * 0.72; q.add(cyl(r0 - 0.07, r0, 0.72, 10, k % 2 ? cryMat(CANDY[(k >> 1) % 7]) : WHITE, 0, y + 0.36, 0)); }
    C.islands.forEach(isl => {      // 五面水晶板：拿到島章會亮
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]);
      const m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true, roughness: 0.2 }), f = new THREE.Group(); f.position.set(Math.cos(a) * 1.85, 0.6, Math.sin(a) * 1.85); f.rotation.y = faceOut(a); q.add(f);
      f.add(box(1.0, 3.4, 0.12, GOLDM, 0, 1.7, 0), box(0.76, 2.7, 0.2, m, 0, 1.6, 0.02)); const d = mesh(new THREE.OctahedronGeometry(0.36), m, 0, 3.75, 0); d.scale.y = 1.4; f.add(d); towerPanels[isl.id] = m;
    });
    const top = 7.85; q.add(cyl(1.6, 1.3, 0.25, 10, GOLDM, 0, top, 0), cyl(0.85, 0.85, 1.3, 10, glassM('#eaf6ff', 0.35), 0, top + 0.78, 0), cone(1.25, 1.1, 10, M('#ff5a5f'), 0, top + 1.98, 0), sph(0.16, GOLDM, 0, top + 2.62, 0, 9, 7)); for (let k = 0; k < 10; k++) { const [x, z] = polar(k * TAU / 10, 1.45); q.add(cyl(0.035, 0.035, 0.5, 5, WHITE, x, top + 0.35, z)); }
    const l = new THREE.Group(); l.position.y = top + 0.78; q.add(l); l.add(sph(0.42, glowMat('#fff3b0', 2.6, 0.9), 0, 0, 0, 14, 10)); [0, Math.PI].forEach((ry, j) => { const m = new THREE.MeshBasicMaterial({ color: j ? '#ffd9f0' : '#fff6c4', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }), p = new THREE.Group(); p.rotation.y = ry; const c = mesh(new THREE.CylinderGeometry(1.9, 0.35, 15, 20, 1, true), m, 0, 0, 7.8, false); c.receiveShadow = false; c.rotation.x = Math.PI / 2; c.raycast = () => {}; p.add(c); l.add(p); anims.push(() => { m.opacity = 0.13 + curN * 0.2; }); }); anims.push(t => { l.rotation.y = t * 0.5 * motion + 0.6; });
    return q;
  }
  function sundial(g, x, z) {        // 日晷：影子跟著時間轉
    const q = grp(x, z, 0); g.add(q); q.add(cyl(1.5, 1.6, 0.18, 24, WHITE, 0, 0.09, 0), cyl(0.5, 0.7, 0.7, 12, M('#8f84e0'), 0, 0.5, 0), cyl(1.35, 1.35, 0.14, 28, M('#ffe9c9'), 0, 0.92, 0)); const tx = drawTex(512, 512, (c, w) => { c.fillStyle = '#fff3dd'; c.fillRect(0, 0, w, w); c.strokeStyle = '#8a5a20'; c.fillStyle = '#6b3f10'; c.lineWidth = 5; c.font = `700 46px ${TF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let h = 6; h <= 18; h += 1) { const a = Math.PI + (h - 6) / 12 * Math.PI, X = 256 + Math.cos(a) * 1, k = h % 3 ? 0.84 : 0.76; c.beginPath(); c.moveTo(X + Math.cos(a) * 240, 256 + Math.sin(a) * 240); c.lineTo(X + Math.cos(a) * 256 * k, 256 + Math.sin(a) * 256 * k); c.stroke(); if (h % 3 === 0) c.fillText(h, 256 + Math.cos(a) * 160, 256 + Math.sin(a) * 160); } }); const f = mesh(new THREE.CircleGeometry(1.33, 28), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 }), 0, 1.0, 0, false); f.rotation.x = -Math.PI / 2; q.add(f, cone(0.12, 1.2, 6, GOLDM, 0, 1.6, 0));
    const sh = new THREE.Group(); sh.position.y = 1.02; sh.add(box(1.1, 0.01, 0.1, rayM('#3a2a50', 0.6), 0.55, 0, 0)); sh.children[0].castShadow = false; q.add(sh); anims.push(() => { sh.visible = curHour >= 6 && curHour <= 18; const u = clamp((curHour - 6) / 12, 0, 1); sh.rotation.y = -(Math.PI + u * Math.PI); sh.scale.x = 0.55 + Math.abs(u - 0.5) * 1.1; }); return q;
  }
  function flame(g, x, y, z, s) { const f = new THREE.Group(); f.position.set(x, y, z); const a = sph(0.3 * s, glowMat('#ffb13d', 2.2, 1.0), 0, 0.3 * s, 0, 10, 8), b = cone(0.25 * s, 0.75 * s, 10, a.material, 0, 0.75 * s, 0), c = sph(0.15 * s, glowMat('#fff6c4', 2.4, 1.2), 0, 0.25 * s, 0.2 * s, 8, 6); a.castShadow = b.castShadow = false; f.add(a, b, c); g.add(f); return f; }
  function landPinhole() {       // 4-1 針孔成像箱：蠟燭、小孔、會前後移動的紙屏
    const q = grp(0, 0, 0), Y = 2.35, h = 0.95, X0 = -2.3, XH = -0.35; q.add(box(6.0, 0.3, 2.4, M('#8a5cc9'), 0, 0.15, 0), box(6.02, 0.1, 2.42, GOLDM, 0, 0.3, 0), box(5.4, 0.08, 0.3, STEEL, 0, 0.38, 0));
    q.add(cyl(0.6, 0.7, 0.3, 16, GOLDM, X0, 0.5, 0), cyl(0.33, 0.35, 1.0, 14, M('#fff3dd'), X0, 1.1, 0)); const fl = flame(q, X0, 1.6, 0, 1.25);      // 蠟燭頂到火焰頂，大約在 Y±h
    const bd = M('#33305a', { side: THREE.DoubleSide }), sh = new THREE.Shape(); sh.moveTo(-1.15, -1.95); sh.lineTo(1.15, -1.95); sh.lineTo(1.15, 1.75); sh.lineTo(-1.15, 1.75); sh.closePath(); const hl = new THREE.Path(); hl.absarc(0, 0, 0.13, 0, TAU); sh.holes.push(hl); const p = mesh(new THREE.ShapeGeometry(sh, 18), bd, XH, Y, 0); p.rotation.y = Math.PI / 2; q.add(p); const rg = mesh(new THREE.TorusGeometry(0.17, 0.05, 7, 18), glowMat('#ffd43b', 1.6, 0.5), XH, Y, 0); rg.rotation.y = Math.PI / 2; q.add(rg);
    const sc2 = new THREE.Group(); q.add(sc2); const pane = box(0.05, 3.7, 2.3, new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.62, roughness: 0.9, side: THREE.DoubleSide, depthWrite: false }), 0, Y - 0.1, 0); pane.castShadow = false; sc2.add(pane, box(0.12, 0.12, 2.4, WOOD, 0, Y + 1.75, 0), box(0.12, 0.12, 2.4, WOOD, 0, Y - 1.95, 0));
    const im = new THREE.Group(); im.position.y = Y; sc2.add(im); const im1 = new THREE.MeshBasicMaterial({ color: '#ff9a2e' }), im2 = new THREE.MeshBasicMaterial({ color: '#fff0b0' }), im3 = new THREE.MeshBasicMaterial({ color: '#e8c79a' }); const e = sph(0.36, im1, 0, -0.32, 0, 12, 9), t2 = cone(0.3, 0.62, 12, im1, 0, -0.72, 0), w = sph(0.18, im2, 0.03, -0.25, 0, 9, 7), bdy = cyl(0.36, 0.36, 0.75, 14, im3, 0, 0.5, 0); t2.rotation.x = Math.PI; [e, t2, w, bdy].forEach(o => { o.scale.x = 0.14; o.castShadow = false; im.add(o); }); bdy.scale.x = 0.1;
    const r1 = ray3(q, '#ffb000', 0.028), r2 = ray3(q, '#ff5a5f', 0.028), A = V3(X0, Y + h, 0), B = V3(X0, Y - h, 0), C1 = V3(0, 0, 0), C2 = V3(0, 0, 0); tag(q, '針孔', XH, Y + 2.1, 0, 0.9, '#33305a'); const tg = tag(sc2, '倒立實像', 0, Y + 2.15, 0, 1.25, '#a84c08');
    anims.push(t => { const T = t * motion, x = 1.55 + Math.sin(T * 0.7) * 0.75, k = (x - XH) / (XH - X0); sc2.position.x = x; im.scale.set(1, k, k); C1.set(x, Y - h * k, 0); C2.set(x, Y + h * k, 0); r1.set(A, C1); r2.set(B, C2); fl.scale.set(1 + Math.sin(T * 9) * 0.06, 1 + Math.sin(T * 7) * 0.05, 1); }); return q;
  }
  function landMirror() {      // 4-2 雷射反射台：入射角＝反射角
    const q = grp(0, 0, 0), Y = 0.66, L = 3.0; q.add(cyl(2.85, 2.95, 0.24, 32, M('#5b86d6'), 0, 0.12, 0), box(4.6, 0.3, 1.5, STEEL, 0, 0.42, 0), box(4.3, 0.06, 1.25, new THREE.MeshStandardMaterial({ color: '#dff1ff', metalness: 0.75, roughness: 0.08 }), 0, 0.6, 0));
    const tx = drawTex(1024, 512, (c, w, h) => { c.fillStyle = 'rgba(255,255,255,.93)'; c.beginPath(); c.arc(512, 512, 505, Math.PI, 0); c.fill(); c.strokeStyle = '#1f3f78'; c.fillStyle = '#1f3f78'; c.font = `700 42px ${TF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let k = -90; k <= 90; k += 5) { const a = -Math.PI / 2 + k * Math.PI / 180, r = k % 15 ? 470 : 445; c.lineWidth = k % 15 ? 3 : 6; c.beginPath(); c.moveTo(512 + Math.cos(a) * 500, 512 + Math.sin(a) * 500); c.lineTo(512 + Math.cos(a) * r, 512 + Math.sin(a) * r); c.stroke(); if (k % 30 === 0 && Math.abs(k) < 90) c.fillText(Math.abs(k), 512 + Math.cos(a) * 400, 512 + Math.sin(a) * 400); } });
    const pl = plate(q, 5.0, 2.5, tx, 0, Y + 1.25, -0.3); pl.material.side = THREE.DoubleSide; for (let k = 0; k < 9; k++) { const d = box(0.05, 0.2, 0.05, M('#6b7694'), 0, Y + 0.15 + k * 0.36, 0); d.castShadow = false; q.add(d); }
    const O = V3(0, Y, 0), P = V3(0, 0, 0), Q = V3(0, 0, 0), a1 = ray3(q, '#ff3355', 0.045), a2 = ray3(q, '#ff8a3d', 0.045), ls = new THREE.Group(); q.add(ls); const bd = cyl(0.17, 0.17, 0.9, 12, DARK, 0, 0.45, 0); ls.add(bd, cyl(0.19, 0.19, 0.14, 12, M('#ff5a5f'), 0, 0.05, 0)); const dots = [0, 1, 2, 3].map(() => { const d = sph(0.09, rayM('#ffffff', 1), 0, 0, 0, 8, 6); d.castShadow = false; q.add(d); return d; });
    tag(q, '法線', 0, Y + 3.55, 0, 0.9, '#4a5578'); const t1 = tag(q, '入射光', 0, 0, 0, 1.1, '#c22443'), t2 = tag(q, '反射光', 0, 0, 0, 1.1, '#b85a10');
    // 旁邊的路口凸面鏡
    q.add(cyl(0.07, 0.07, 3.0, 8, M('#ff7a2e'), 2.35, 1.6, -1.35)); const cv = new THREE.Group(); cv.position.set(2.35, 3.2, -1.25); cv.rotation.set(0.15, -0.35, 0); q.add(cv); const cm = mesh(new THREE.SphereGeometry(1.1, 24, 10, 0, TAU, 0, 0.75), new THREE.MeshStandardMaterial({ color: '#cfe6ff', metalness: 0.7, roughness: 0.1 }), 0, 0, -0.8); cm.rotation.x = Math.PI / 2; cv.add(cm, mesh(new THREE.TorusGeometry(0.76, 0.09, 8, 28), M('#ff7a2e'), 0, 0, 0));
    anims.push(t => { const T = t * motion, a = 0.78 + Math.sin(T * 0.6) * 0.42; P.set(-Math.sin(a) * L, Y + Math.cos(a) * L, 0); Q.set(Math.sin(a) * L, Y + Math.cos(a) * L, 0); a1.set(P, O); a2.set(O, Q); ls.position.copy(P); ls.rotation.z = a; t1.position.set(P.x * 0.62 - 0.55, Y + (P.y - Y) * 0.62 + 0.3, 0.3); t2.position.set(Q.x * 0.62 + 0.55, Y + (Q.y - Y) * 0.62 + 0.3, 0.3); dots.forEach((d, k) => { const u = (T * 0.5 + k / 4) % 1; if (u < 0.5) d.position.lerpVectors(P, O, u * 2); else d.position.lerpVectors(O, Q, u * 2 - 1); }); }); return q;
  }
  function landRefract() {       // 4-3 折射水槽：雷射光在水面轉彎，鉛筆看起來斷了
    const q = grp(0, 0, 0), W = 5.0, H = 2.9, D = 2.0, y0 = 0.3, S = y0 + 2.2; q.add(box(5.6, 0.28, 2.8, M('#3f8f98'), 0, 0.14, 0)); const wt = box(W * 0.98, S - y0, D * 0.96, new THREE.MeshStandardMaterial({ color: '#39a7d8', transparent: true, opacity: 0.38, roughness: 0.1, depthWrite: false }), 0, (S + y0) / 2, 0), gl = box(W, H, D, glassM('#e6f6ff', 0.12), 0, y0 + H / 2, 0); wt.castShadow = gl.castShadow = false; wt.raycast = () => {}; q.add(wt, gl); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => q.add(box(0.1, H, 0.1, STEEL, a * W / 2, y0 + H / 2, b * D / 2))); [-1, 1].forEach(b => q.add(box(W, 0.1, 0.1, STEEL, 0, y0 + H, b * D / 2)));
    const r = rng(6); for (let k = 0; k < 12; k++) { const m = ico(0.24 + r() * 0.12, M(k % 2 ? '#e8cfa0' : '#cdb07a'), -2.2 + k * 0.4, y0 + 0.08, (r() - 0.5) * 1.2, 1); m.scale.y = 0.6; q.add(m); } [[-2.1, 0], [2.2, 4]].forEach(([x, c]) => { const k = crystal(0.9, 0.16, CANDY[c]); k.position.set(x, y0, -0.5); q.add(k); });
    const X = -0.75, O = V3(X, S, 0.35), P = V3(0, 0, 0.35), Q = V3(0, 0, 0.35), R2 = V3(0, 0, 0.35), a1 = ray3(q, '#22e07a', 0.05), a2 = ray3(q, '#22e07a', 0.05), a3 = ray3(q, '#22e07a', 0.022, 0.5), ls = new THREE.Group(); ls.add(cyl(0.17, 0.17, 0.9, 12, DARK, 0, 0.45, 0), cyl(0.19, 0.19, 0.14, 12, M('#4cc96f'), 0, 0.05, 0)); q.add(ls); for (let k = 0; k < 10; k++) { const d = box(0.04, 0.2, 0.04, WHITE, X, S - 1.65 + k * 0.36, 0.35); d.castShadow = false; q.add(d); }
    // 鉛筆：水面以下的部分，看起來往上折
    const pc = M('#ffc23d'), pts = [V3(2.35, S + 2.0, 0.3), V3(1.35, S, 0.3), V3(0.72, S - 0.86, 0.3)]; q.add(beam(pts[0], pts[1], 0.15, pc), beam(V3(1.28, S - 0.02, 0.3), pts[2], 0.15, pc)); const er = sph(0.19, M('#ff8fa8'), pts[0].x, pts[0].y, 0.3, 9, 7), tp = cone(0.15, 0.36, 7, M('#f3d3a2'), 0.6, S - 1.02, 0.3); tp.quaternion.setFromUnitVectors(UP, pts[2].clone().sub(V3(1.28, S, 0.3)).normalize()); q.add(er, tp);
    tag(q, '空氣（快）', -2.3, S + 1.0, 0.9, 1.35, '#5a6b8a'); tag(q, '水（慢）', -2.2, S - 1.35, 1.15, 1.25, '#0b6a80');
    anims.push(t => { const T = t * motion, a = 0.72 + Math.sin(T * 0.6) * 0.42, b = Math.asin(Math.sin(a) / 1.33), L = 2.3, d = 1.95; P.set(X - Math.sin(a) * L, S + Math.cos(a) * L, 0.35); Q.set(X + Math.tan(b) * d, S - d, 0.35); R2.set(X + Math.sin(a) * 1.5, S + Math.cos(a) * 1.5, 0.35); a1.set(P, O); a2.set(O, Q); a3.set(O, R2); ls.position.copy(P); ls.rotation.z = a; }); return q;
  }
  function landLens() {       // 4-4 凸透鏡：小花前後移動，倒立的像跟著變
    const q = grp(0, 0, 0), Y = 2.3, F = 0.85, hh = 0.8; q.add(box(6.0, 0.26, 1.9, M('#6a4fb8'), 0, 0.13, 0), box(6.02, 0.09, 1.92, GOLDM, 0, 0.27, 0), box(5.6, 0.08, 0.28, STEEL, 0, 0.36, 0), box(0.5, 0.5, 0.8, WOOD, 0, 0.55, 0));
    const ls = sph(1.5, new THREE.MeshStandardMaterial({ color: '#bfe3ff', transparent: true, opacity: 0.42, roughness: 0.03, metalness: 0.1, depthWrite: false }), 0, Y, 0, 30, 20); ls.scale.x = 0.24; ls.castShadow = false; const rg = mesh(new THREE.TorusGeometry(1.52, 0.09, 9, 40), GOLDM, 0, Y, 0); rg.rotation.y = Math.PI / 2; q.add(ls, rg);
    const ax = ray3(q, '#8a84b8', 0.012, 0.8); ax.set(V3(-2.95, Y, 0), V3(2.95, Y, 0)); [-F, F].forEach(x => { q.add(sph(0.08, M('#ff3b52'), x, Y, 0, 9, 7)); tag(q, 'F', x, Y - 0.32, 0.2, 0.62, '#c22443'); });
    const flower = op => { const g = new THREE.Group(), mk = c => op < 1 ? new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op }) : M(c), P2 = mk('#ff6fa5'), Y2 = mk('#ffd43b'), G2 = mk('#3fae5a'); g.add(cyl(0.05, 0.05, 0.62, 7, G2, 0, 0.3, 0)); for (let k = 0; k < 6; k++) { const a = k * TAU / 6, p = sph(0.13, P2, Math.cos(a) * 0.17, 0.62 + Math.sin(a) * 0.17, 0, 9, 7); p.scale.z = 0.5; g.add(p); } g.add(sph(0.12, Y2, 0, 0.62, 0.04, 9, 7)); const l = sph(0.12, G2, 0.13, 0.2, 0, 8, 6); l.scale.set(1.5, 0.45, 0.5); g.add(l); g.rotation.y = 0.5; return g; };
    const ob = new THREE.Group(), of = flower(1), im = new THREE.Group(), jf = flower(0.92); ob.add(of, cyl(0.05, 0.05, Y - 0.4, 6, STEEL, 0, -(Y - 0.4) / 2, 0)); im.add(jf); q.add(ob, im); const pn = box(0.04, 2.5, 1.7, new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0); pn.castShadow = false; q.add(pn);
    const a = [ray3(q, '#ff9f43', 0.022), ray3(q, '#ff9f43', 0.022), ray3(q, '#3fa7f5', 0.022)], A = V3(0, Y + hh, 0), B = V3(0, Y + hh, 0), E = V3(0, 0, 0), to = tag(q, '物體', 0, 0, 0, 0.85, '#7a3fb0'), ti = tag(q, '', 0, 0, 0, 0.1), tt = ['倒立縮小', '倒立放大'].map((n, k) => tag(q, n, 0, 0, 0, 1.25, k ? '#b85a10' : '#1f66ad')); ti.visible = false;
    anims.push(t => { const T = t * motion, u = 1.92 + Math.sin(T * 0.6) * 0.62, v = u * F / (u - F), m = v / u; ob.position.set(-u, Y, 0); im.position.set(v, Y, 0); jf.scale.set(m, -m, m); pn.position.set(v + 0.05, Y - 0.35, 0); A.set(-u, Y + hh, 0); E.set(v, Y - hh * m, 0); a[0].set(A, B); a[1].set(B, E); a[2].set(A, E); to.position.set(-u, Y + 1.25, 0); tt.forEach((o, k) => { o.visible = (m > 1) === (k === 1); o.position.set(v, Y + 1.15, 0); }); }); return q;
  }
  function landPrism() {       // 4-5 三稜鏡：白光進去，七色出來；後面是牛頓轉盤
    const q = grp(0, 0, 0), Y = 2.3; q.add(cyl(2.85, 2.95, 0.24, 8, M('#d8789a'), 0, 0.12, 0), cyl(0.95, 1.15, 0.85, 6, WHITE, 0, 0.62, 0.5), cyl(1.05, 1.0, 0.14, 6, GOLDM, 0, 1.1, 0.5)); const p = mesh(new THREE.CylinderGeometry(1.35, 1.35, 1.5, 3), new THREE.MeshStandardMaterial({ color: '#e8f5ff', emissive: '#9cc4ff', emissiveIntensity: 0.15, transparent: true, opacity: 0.62, roughness: 0.03, flatShading: true, depthWrite: false }), 0, 1.85, 0.5); p.rotation.set(Math.PI / 2, Math.PI, 0, 'YXZ'); glowMats.push({ m: p.material, max: 0.7, base: 0.15 }); q.add(p); q.add(new THREE.LineSegments(new THREE.EdgesGeometry(p.geometry), new THREE.LineBasicMaterial({ color: '#7fa8e0' }))); const ln = q.children.at(-1); ln.position.copy(p.position); ln.rotation.copy(p.rotation);
    const z = 0.5, a = ray3(q, '#ffffff', 0.09); a.set(V3(-2.9, 1.35, z), V3(-0.55, 1.98, z)); CANDY.forEach((c, k) => { const i = ray3(q, c, 0.03, 0.8), o = ray3(q, c, 0.07); const x1 = 0.58, y1 = 2.02 - k * 0.035; i.set(V3(-0.55, 1.98, z), V3(x1, y1, z)); o.set(V3(x1, y1, z), V3(2.75, 2.15 - k * 0.27, z)); }); q.add(cyl(0.2, 0.2, 0.5, 12, DARK, -2.95, 1.33, z)); q.children.at(-1).rotation.z = -Math.PI / 2 + 0.26; q.add(box(0.14, 2.6, 1.3, WHITE, 2.85, 1.3, z), cyl(0.07, 0.09, 1.1, 7, STEEL, -2.95, 0.75, z));
    // 牛頓轉盤：轉快時顏色混在一起
    const wt = drawTex(512, 512, c => { CANDY.forEach((k, j) => { c.fillStyle = k; c.beginPath(); c.moveTo(256, 256); c.arc(256, 256, 256, j * TAU / 7, (j + 1) * TAU / 7); c.fill(); }); }), wm = new THREE.MeshBasicMaterial({ map: wt }), bl = new THREE.MeshBasicMaterial({ color: '#f4f0ea', transparent: true, opacity: 0, depthWrite: false }), d = new THREE.Group(); d.position.set(0, 3.95, -1.1); q.add(d); const c1 = mesh(new THREE.CircleGeometry(1.35, 40), wm, 0, 0, 0.04, false), c2 = mesh(new THREE.CircleGeometry(1.36, 40), bl, 0, 0, 0.06, false), bk = cyl(1.42, 1.42, 0.06, 40, DARK, 0, 0, 0); bk.rotation.x = Math.PI / 2; d.add(c1, c2, bk, sph(0.13, GOLDM, 0, 0, 0.1, 10, 8), mesh(new THREE.TorusGeometry(1.42, 0.07, 8, 40), GOLDM, 0, 0, 0)); [-1, 1].forEach(sg => q.add(beam(V3(sg * 0.7, 0.2, -1.4), V3(0, 3.95, -1.25), 0.07, STEEL)));
    let ang = 0; anims.push((t, dt) => { const v = (Math.sin(t * 0.5) + 1) / 2 * motion; ang -= v * v * 22 * (dt || 0.016); c1.rotation.z = ang; bl.opacity = clamp((v - 0.55) * 2.6, 0, 0.9); }); return q;
  }

  /* ---------- 擺放 ---------- */
  const PLACE = [
    { id: 'center', R: 8.6, pos: [0, 0, 0], seed: 11 },
    { id: 'island-01', R: 6.4, pos: [-22.5, 0, -11], seed: 21 },
    { id: 'island-02', R: 6.4, pos: [22.5, 0, -11], seed: 22 },
    { id: 'island-03', R: 6.4, pos: [-21, 0, 11], seed: 23 },
    { id: 'island-04', R: 6.4, pos: [21, 0, 11], seed: 24 },
    { id: 'island-05', R: 6.4, pos: [0, 0, 24], seed: 25 }
  ];
  const LAND = { center: landTower, 'island-01': landPinhole, 'island-02': landMirror, 'island-03': landRefract, 'island-04': landLens, 'island-05': landPrism };
  const LAND_ROT = { 'island-01': -0.95, 'island-02': 0.95, 'island-03': -0.6, 'island-04': 0.6, 'island-05': 0 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 2.9, 'island-01': 3.0, 'island-02': 3.0, 'island-03': 2.9, 'island-04': 2.9, 'island-05': 2.95 };
  const PICKS = { center: ['spark'], 'island-01': ['spark', 'candle'], 'island-02': ['spark'], 'island-03': ['spark', 'torch'], 'island-04': ['spark'], 'island-05': ['spark'] };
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
      tree(g, ...polar(back + 0.65, P.R * 0.76), 1.0); ob(back + 0.65, P.R * 0.76, 0.5);
      tree(g, ...polar(back - 0.6, P.R * 0.78), 0.8);
      cottage(g, ...polar(back - 1.35, P.R * 0.72), faceOut(back - 1.35) + Math.PI, '#f1e2c8', isl.color); ob(back - 1.35, P.R * 0.72, 1.0);
    }
    if (isC) {
      [[1.25, 6.5], [1.9, 6.5]].forEach(([a, d], k) => { stall(g, ...polar(a, d), faceOut(a) + Math.PI, k); ob(a, d, 0.8); });
      { const [fx, fz] = polar(-2.15, 5.4); sundial(g, fx, fz); obstacles.push({ x: fx, z: fz, r: 1.7 }); }
      bunting(g, ...polar(1.05, 7.6), ...polar(2.1, 7.6));
      scope(g, ...polar(3.0, 6.3), r, 1.0); ob(3.0, 6.3, 0.6);
      flashlight(g, ...polar(0.3, 6.6), faceOut(0.3) + Math.PI);
      lamp(g, ...polar(2.7, 6.6), true); lamp(g, ...polar(4.7, 4.4), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.6, 7.0), false);
      plum(g, ...polar(2.35, 7.3), 1.0); ob(2.35, 7.3, 0.5); tree(g, ...polar(5.8, 7.0), 0.9); tree(g, ...polar(0.45, 7.6), 0.75);
      bench(g, ...polar(5.2, 6.4), faceOut(5.2) + Math.PI); 
      crates(g, ...polar(2.15, 7.2));
    }
    if (P.id === 'island-01') { plum(g, ...polar(facing + 1.1, P.R * 0.74), 1.0); ob(facing + 1.1, P.R * 0.74, 0.5); scope(g, ...polar(facing - 2.0, P.R * 0.66), r, 0.9); ob(facing - 2.0, P.R * 0.66, 0.6); }
    if (P.id === 'island-02') { rainbowArch(g, ...polar(facing + 1.15, P.R * 0.74), faceOut(facing + 1.15)); ob(facing + 1.15, P.R * 0.74, 0.8); flashlight(g, ...polar(facing - 2.0, P.R * 0.74), faceOut(facing - 2) + Math.PI);
      const [hx, hz] = polar(back + 1.05, P.R * 0.7); mirrorPool(g, hx, SURF, hz, 0.8); ob(back + 1.05, P.R * 0.7, 1.0); }
    if (P.id === 'island-03') { glasses(g, ...polar(facing + 1.2, P.R * 0.72), faceOut(facing + 1.2)); ob(facing + 1.2, P.R * 0.72, 1.3);
      const [hx, hz] = polar(facing - 1.95, P.R * 0.66); mirrorPool(g, hx, SURF, hz, 1.0); ob(facing - 1.95, P.R * 0.66, 1.3);
    }
    if (P.id === 'island-05') { rgbBoard(g, ...polar(facing + 1.15, P.R * 0.72), 0.35); ob(facing + 1.15, P.R * 0.72, 1.3); rainbowArch(g, ...polar(facing - 1.95, P.R * 0.74), faceOut(facing - 1.95)); ob(facing - 1.95, P.R * 0.74, 0.9); plum(g, ...polar(back + 1.2, P.R * 0.76), 0.85); ob(back + 1.2, P.R * 0.76, 0.5); }
    if (P.id === 'island-04') { scope(g, ...polar(back + 0.1, P.R * 0.7), r); ob(back + 0.1, P.R * 0.7, 0.6); bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); plum(g, ...polar(back + 1.2, P.R * 0.74), 0.85); ob(back + 1.2, P.R * 0.74, 0.5); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#1f7f9c', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#5a3fb0') : role === 'merchant' ? '#ff6f91' : col[1], role);
      Object.assign(p.userData, { resId: res.id, islandId: P.id });
      if (role === 'merchant') { const [x, z] = polar(1.98, 5.3); p.position.set(x, SURF, z); p.rotation.y = faceOut(1.57); walkers.push({ p, still: true, talk: 0, wave: 0 }); }
      else if (role === 'mentor' || role === 'keeper') {
        const a = isC ? Math.PI / 2 : facing, d = isC ? 3.6 : Math.max(LAND_R[P.id], 2.2) + 0.9;
        const [x, z] = polar(a + (isC ? 0 : 0.35), d); p.position.set(x, SURF, z); p.rotation.y = faceOut(a); p.scale.setScalar(1.12);
        const badge = emojiSprite(isC ? '🌈' : '🎓', 0.5); badge.position.set(0, 2.05, 0); p.add(badge);
        walkers.push({ p, still: true, talk: 0, wave: 0, mentor: true });
      } else {
        walkers.push({ p, rad: P.R * (isC ? 0.58 : 0.58), dirn: walkerK % 2 ? -1 : 1, ph: r() * 6.28, spd: 0.14 + r() * 0.06, talk: 0, wave: 0, rest: walkerK % 2 === 1 });
        walkerK++;
      }
      g.add(p); peopleGroups.push(p);
    });
    // 撿得到的東西（代幣在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.5) + k * 2.2, d = it === 'spark' ? P.R * 0.86 : P.R * 0.45;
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

  /* ---------- 橋（拱起來的彩虹，可以走） ---------- */
  const bridges = [], rainM = new THREE.MeshStandardMaterial({ map: drawTex(448, 16, (c, w, h) => CANDY.forEach((k, j) => { c.fillStyle = k; c.fillRect(j * w / 7, 0, w / 7 + 1, h); })), roughness: 0.5 });
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const slats = Math.floor(len / 0.5);
    const archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1;
    for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats); q.add(box(1.7, 0.12, len / slats + 0.02, rainM, 0, archY(z), z)); }
    [-0.85, 0.85].forEach(x => {
      for (let k = 0; k <= 8; k++) { const z = -len / 2 + k * len / 8; q.add(box(0.08, 0.6, 0.08, M('#ffffff'), x, archY(z) + 0.3, z)); if (k < 8) { const z2 = z + len / 16; const rl = box(0.06, 0.06, len / 8 + 0.05, M('#ffffff'), x, archY(z2) + 0.6, z2); rl.rotation.x = -Math.atan2(archY(z + len / 8) - archY(z), len / 8); q.add(rl); } }
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(-len / 2) + 0.75, -len / 2, 8, 6));
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(len / 2) + 0.75, len / 2, 8, 6));
    });
    q.add(cyl(0.18, 0.25, 2.2, 6, M('#8f84e0'), 0, -0.5, 0));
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
  const eye = (g, x, y, z, r = 0.025) => g.add(sph(r, M('#1b1b1b'), x, y, z, 5, 4), sph(r * 0.4, M('#ffffff'), x + r * 0.4, y + r * 0.5, z + r * 0.8, 4, 3));
  const hitBall = (g, r, y) => g.add(sph(r, new THREE.MeshBasicMaterial({ visible: false }), 0, y, 0, 6, 4));
  function owl() {
    const g = new THREE.Group(), c = M('#8a6a4a'), w = M('#f3e3c4'); g.add(cyl(0.55, 0.6, 0.5, 12, M('#4a5d8f'), 0, 0.25, 0)); const b = sph(0.36, c, 0, 0.92, 0, 12, 9); b.scale.set(0.95, 1.2, 0.9); const bl = sph(0.27, w, 0, 0.86, 0.14, 10, 8); bl.scale.y = 1.2; g.add(b, bl); [-1, 1].forEach(sg => { const f = sph(0.2, M('#6b4f36'), sg * 0.33, 0.9, -0.02, 8, 6); f.scale.set(0.4, 1.5, 0.9); g.add(f, box(0.12, 0.05, 0.16, M('#f2b134'), sg * 0.13, 0.52, 0.2)); });
    const head = new THREE.Group(); head.position.set(0, 1.42, 0.02); g.add(head); head.add(sph(0.31, c, 0, 0, 0, 12, 9)); [-1, 1].forEach(sg => { const e = cyl(0.13, 0.13, 0.05, 16, w, sg * 0.13, 0.03, 0.27), i = cyl(0.075, 0.075, 0.06, 12, M('#1b1b1b'), sg * 0.13, 0.03, 0.29), r = cone(0.08, 0.2, 5, c, sg * 0.18, 0.32, 0); e.rotation.x = i.rotation.x = Math.PI / 2; r.rotation.z = -sg * 0.3; head.add(e, i, r); }); const bk = cone(0.055, 0.14, 5, M('#f2b134'), 0, -0.07, 0.33); bk.rotation.x = Math.PI / 2 + 0.5; head.add(bk); hitBall(g, 0.85, 0.95); g.userData.head = head; return g;
  }
  function cat() {
    const g = new THREE.Group(), c = M('#f0a04b'), w = M('#fff3df'), d = M('#c9772c'); const b = sph(0.42, c, 0, 0.5, 0, 12, 9); b.scale.set(0.85, 1.15, 1); const bl = sph(0.3, w, 0, 0.5, 0.2, 10, 8); bl.scale.y = 1.2; g.add(b, bl); [-0.16, 0.16].forEach(x => { g.add(cyl(0.08, 0.09, 0.5, 8, c, x, 0.25, 0.3)); const f = sph(0.1, w, x, 0.06, 0.36, 8, 6); f.scale.z = 1.3; g.add(f); }); [0.35, 0.55, 0.75].forEach(y => g.add(box(0.5, 0.05, 0.05, d, 0, y, -0.4)));
    const tail = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.15, -0.35], [0.4, 0.1, -0.5], [0.65, 0.3, -0.3], [0.7, 0.65, -0.25]].map(p => new THREE.Vector3(...p))), 16, 0.07, 7), c, 0, 0, 0); g.add(tail);
    const head = new THREE.Group(); head.position.set(0, 1.12, 0.1); g.add(head); head.add(sph(0.33, c, 0, 0, 0, 13, 10), sph(0.1, w, -0.07, -0.09, 0.28, 8, 6), sph(0.1, w, 0.07, -0.09, 0.28, 8, 6), sph(0.035, M('#f08aa0'), 0, -0.03, 0.37, 5, 4)); [-1, 1].forEach(sg => { const e = cone(0.12, 0.24, 4, c, sg * 0.2, 0.32, 0); e.rotation.z = -sg * 0.2; head.add(e); eye(head, sg * 0.13, 0.06, 0.29, 0.042); [-0.02, 0.04].forEach(y => head.add(beam(new THREE.Vector3(sg * 0.12, -0.08, 0.34), new THREE.Vector3(sg * 0.42, -0.1 + y * 3, 0.3), 0.007, M('#ffffff')))); }); hitBall(g, 0.85, 0.7); g.userData.head = head; g.scale.setScalar(1.25); return g;
  }
  function butterfly(c1 = '#ff8c42', c2 = '#ffd166') {
    const g = new THREE.Group(), k = M('#3a2e2a'), b = sph(0.07, k, 0, 0, 0, 8, 6); b.scale.z = 3.4; g.add(b); [-1, 1].forEach(sg => g.add(beam(new THREE.Vector3(0, 0.04, 0.2), new THREE.Vector3(sg * 0.12, 0.2, 0.36), 0.01, k)));
    const wing = sg => { const w = new THREE.Group(), a = cyl(0.36, 0.36, 0.02, 12, M(c1), sg * 0.36, 0, 0.14), d = cyl(0.27, 0.27, 0.02, 12, M(c2), sg * 0.28, 0, -0.24); a.scale.z = 0.8; w.add(a, d, cyl(0.1, 0.1, 0.03, 9, M('#ffffff'), sg * 0.44, 0, 0.18)); g.add(w); return w; }; g.userData.wing = { pl: wing(-1), pr: wing(1) }; return g;
  }
  function chameleon() {      // 變色龍：身體的顏色會慢慢改變
    const g = new THREE.Group(), c = new THREE.MeshStandardMaterial({ color: '#4cc96f', flatShading: true, roughness: 0.6 }), b = sph(0.3, c, 0, 0.42, 0, 12, 9); b.scale.set(0.7, 0.9, 1.5); g.add(b); const h = sph(0.2, c, 0, 0.55, 0.52, 11, 8); h.scale.set(0.8, 0.9, 1.2); g.add(h, cone(0.13, 0.26, 4, c, 0, 0.78, 0.4)); [-1, 1].forEach(sg => { const e = sph(0.09, c, sg * 0.15, 0.62, 0.6, 9, 7); g.add(e); eye(g, sg * 0.22, 0.62, 0.63, 0.04); [0.25, -0.25].forEach(z => g.add(beam(V3(sg * 0.12, 0.35, z), V3(sg * 0.3, 0.03, z + 0.08), 0.045, c))); });
    const tl = []; for (let k = 0; k <= 22; k++) { const u = k / 22, a = u * 7.5, r = 0.24 * (1 - u * 0.8); tl.push(V3(0, 0.36 + Math.sin(a) * r * 0.9 + 0.06, -0.45 - 0.22 * Math.min(1, u * 3) + Math.cos(a) * r - 0.2)); } g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tl), 40, 0.05, 6), c, 0, 0, 0)); g.userData.c = c; hitBall(g, 0.75, 0.45); g.scale.setScalar(1.4); return g;
  }
  function peacock() {
    const g = new THREE.Group(), c = M('#1f6fd6'), t = M('#14a08a'), b = sph(0.3, c, 0, 0.55, 0, 12, 9); b.scale.set(0.8, 0.9, 1.2); g.add(b, beam(V3(0, 0.65, 0.2), V3(0, 1.2, 0.34), 0.1, c), sph(0.15, c, 0, 1.28, 0.38, 10, 8)); const bk = cone(0.045, 0.16, 5, GOLDM, 0, 1.26, 0.56); bk.rotation.x = Math.PI / 2; g.add(bk); [-1, 0, 1].forEach(k => g.add(beam(V3(0, 1.4, 0.36), V3(k * 0.09, 1.62, 0.32), 0.012, t), sph(0.035, c, k * 0.09, 1.63, 0.32, 6, 5))); [-1, 1].forEach(sg => { eye(g, sg * 0.09, 1.31, 0.49, 0.03); g.add(beam(V3(sg * 0.1, 0.32, 0), V3(sg * 0.1, 0.0, 0.05), 0.03, GOLDM)); });
    const f = new THREE.Group(); f.position.set(0, 0.55, -0.25); f.rotation.x = -0.18; g.add(f); for (let k = 0; k < 13; k++) { const a = -1.35 + k * 2.7 / 12, L = 1.35, w = new THREE.Group(); w.rotation.z = -a; w.add(beam(V3(0, 0, 0), V3(0, L, 0), 0.02, t)); const e1 = cyl(0.17, 0.17, 0.03, 12, M('#2fbf71'), 0, L, 0), e2 = cyl(0.11, 0.11, 0.05, 12, M('#ffb52e'), 0, L, 0), e3 = cyl(0.065, 0.065, 0.07, 10, M('#2b3fc9'), 0, L, 0); [e1, e2, e3].forEach(o => { o.rotation.x = Math.PI / 2; w.add(o); }); f.add(w); } g.userData.fan = f; hitBall(g, 1.0, 0.95); g.scale.setScalar(1.1); return g;
  }
  function bear() {      // 北極熊
    const g = new THREE.Group(), c = M('#fbfaf4'), k = M('#2b2430'), b = sph(0.5, c, 0, 0.72, -0.12, 13, 10); b.scale.set(0.85, 0.85, 1.3); g.add(b); [[-0.25, 0.28], [0.25, 0.28], [-0.25, -0.5], [0.25, -0.5]].forEach(([x, z]) => g.add(cyl(0.15, 0.17, 0.5, 10, c, x, 0.25, z))); const h = new THREE.Group(); h.position.set(0, 1.02, 0.62); g.add(h); h.add(sph(0.29, c, 0, 0, 0, 12, 9)); const m = sph(0.15, c, 0, -0.07, 0.27, 10, 8); m.scale.z = 1.2; h.add(m, sph(0.06, k, 0, -0.03, 0.45, 8, 6)); [-1, 1].forEach(sg => { h.add(sph(0.09, c, sg * 0.2, 0.23, -0.04, 8, 6)); eye(h, sg * 0.11, 0.06, 0.25, 0.035); }); hitBall(g, 0.9, 0.8); g.userData.head = h; return g;
  }
  function beetle() {      // 吉丁蟲：翅鞘閃著金屬光澤
    const g = new THREE.Group(), c = new THREE.MeshStandardMaterial({ color: '#1fae6a', metalness: 0.55, roughness: 0.2, flatShading: true }), k = M('#2b2430'), b = sph(0.28, c, 0, 0.22, -0.05, 12, 9); b.scale.set(0.75, 0.62, 1.4); g.add(b, sph(0.16, c, 0, 0.23, 0.38, 10, 8), box(0.012, 0.02, 0.7, k, 0, 0.395, -0.08)); [-1, 1].forEach(sg => { const l = box(0.05, 0.02, 0.66, M('#ff5a5f', { metalness: 0.5, roughness: 0.2 }), sg * 0.1, 0.375, -0.06); l.rotation.z = -sg * 0.25; g.add(l); eye(g, sg * 0.1, 0.28, 0.48, 0.035); [-0.25, 0, 0.25].forEach(z => g.add(beam(V3(sg * 0.15, 0.18, z), V3(sg * 0.4, 0.01, z * 1.4), 0.02, k))); g.add(beam(V3(sg * 0.05, 0.28, 0.48), V3(sg * 0.18, 0.4, 0.74), 0.01, k)); }); g.userData.c = c; hitBall(g, 0.6, 0.25); g.scale.setScalar(1.35); return g;
  }
  function archer() {      // 射水魚：待在倒影池裡，對著空中噴水
    const g = new THREE.Group(), c = M('#e9e2b8'), k = M('#33305a'), b = sph(0.2, c, 0, 0, 0, 11, 8); b.scale.set(0.45, 0.85, 1.35); g.add(b); [-0.12, 0.02, 0.15].forEach(z => { const s1 = box(0.19, 0.16, 0.05, k, 0, 0.09, z); g.add(s1); }); const t = cone(0.13, 0.22, 4, c, 0, 0, -0.34); t.rotation.x = Math.PI / 2; t.scale.x = 0.3; g.add(t); [-1, 1].forEach(sg => eye(g, sg * 0.08, 0.05, 0.17, 0.035)); const w = []; for (let j = 0; j < 6; j++) { const d = sph(0.045, M('#bfe9ff'), 0, 0, 0, 6, 5); d.castShadow = false; g.add(d); w.push(d); } g.userData.w = w; hitBall(g, 0.55, 0.1); g.scale.setScalar(1.35); return g;
  }
  function jelly() {      // 發光水母
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#d9a6ff', emissive: '#a55eea', emissiveIntensity: 0.35, transparent: true, opacity: 0.8, side: THREE.DoubleSide, flatShading: true }); glowMats.push({ m, max: 1.6, base: 0.35 }); const b = mesh(new THREE.SphereGeometry(0.55, 16, 9, 0, TAU, 0, Math.PI / 2), m, 0, 0, 0); g.add(b, mesh(new THREE.TorusGeometry(0.53, 0.05, 6, 22), m, 0, 0, 0)); g.children[1].rotation.x = Math.PI / 2; const T2 = []; for (let k = 0; k < 7; k++) { const a = k * TAU / 7, t = new THREE.Group(); t.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34); t.add(cyl(0.035, 0.012, 1.0, 5, m, 0, -0.5, 0)); g.add(t); T2.push(t); } [-1, 1].forEach(sg => eye(g, sg * 0.16, 0.2, 0.5, 0.05)); g.userData.t = T2; g.userData.b = b; hitBall(g, 0.95, 0); return g;
  }
  function firefly() {
    const g = new THREE.Group(), k = M('#3a2e2a'), b = sph(0.12, k, 0, 0, 0.1, 9, 7); b.scale.z = 1.5; g.add(b, sph(0.09, M('#ff7a59'), 0, 0.02, 0.32, 8, 6), sph(0.15, glowMat('#d9ff5a', 3, 0.9), 0, -0.02, -0.18, 10, 8)); const wing = sg => { const w = new THREE.Group(), f = sph(0.22, new THREE.MeshStandardMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.7 }), sg * 0.22, 0.02, 0, 8, 6); f.scale.set(1.1, 0.1, 0.6); w.position.y = 0.1; w.add(f); g.add(w); return w; }; g.userData.wing = { pl: wing(-1), pr: wing(1) }; return g;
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
    ['cat', 'island-02', Math.PI + 0.35, 0.68], ['cat', 'center', 0.35 - CF, 0.62],
    ['owl', 'island-01', Math.PI + 0.3, 0.7],
    ['beetle', 'island-01', -2.75, 0.68], ['beetle', 'island-05', 2.55, 0.7],
    ['butterfly', 'center', 3.45 - CF, 0.76], ['butterfly', 'island-04', Math.PI + 0.55, 0.68],
    ['bear', 'island-04', 1.25, 0.7],
    ['peacock', 'island-05', Math.PI - 0.5, 0.62],
    ['chameleon', 'island-03', 2.15, 0.7],
    ['jelly', 'island-01', Math.PI - 0.5, 1.55], ['jelly', 'island-04', Math.PI + 0.5, 1.55], ['jelly', 'island-03', Math.PI - 0.6, 1.5],
    ['archer', 'island-03', -1.95, 0.66]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    if (kind === 'cat') { m = cat(); spec.zy = 1.7; }
    else if (kind === 'owl') { m = owl(); spec.zy = 2.0; }
    else if (kind === 'beetle') m = beetle();
    else if (kind === 'butterfly') { m = butterfly('#1f7bff', '#5bc0ff'); m.scale.setScalar(1.5); hitBall(m, 0.6, 0); }
    else if (kind === 'bear') { m = bear(); spec.zy = 1.8; }
    else if (kind === 'peacock') { m = peacock(); spec.zy = 2.4; }
    else if (kind === 'chameleon') m = chameleon();
    else if (kind === 'jelly') { m = jelly(); spec.rr = Math.hypot(cx, cz); spec.ang0 = Math.atan2(cz, cx); }
    else if (kind === 'archer') m = archer();
    m.position.set(cx, SURF, cz);
    addAnimal(kind, m, host, spec);
  });
  // 螢火蟲：幾隻一組在天上飛，晚上特別亮
  const flocks = MOBILE ? 2 : 3;
  for (let f = 0; f < flocks; f++) {
    const g = new THREE.Group(), birds = [];
    for (let k = 0; k < 3; k++) { const b = firefly(); b.scale.setScalar(1.9); const row = Math.ceil(k / 2), side = k === 0 ? 0 : (k % 2 ? -1 : 1); b.position.set(side * row * 2.4, k * 0.7, -row * 1.8); g.add(b); birds.push(b); }
    g.add(sph(1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, -0.8, 6, 4));
    addAnimal('firefly', g, 'sky', { flock: true, birds, rad: 22 + f * 8, y: 9 + f * 2.2, spd: 0.07 + f * 0.015, dir: f % 2 ? 1 : -1, night: 'fly', ph: f * 2.1 });
  }

  /* ---------- 天空：白雲、泡泡、小光點、燈籠船、螢火蟲 ---------- */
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
  // 肥皂泡泡：繞著群島慢慢飄，表面有彩虹色
  const planes = [], bubT = drawTex(512, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); CANDY.concat(CANDY).forEach((k, j) => gr.addColorStop(j / 13, k)); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(0, 0, w, h); });
  const bubM = new THREE.MeshStandardMaterial({ map: bubT, transparent: true, opacity: 0.42, roughness: 0.05, depthWrite: false });
  for (let k = 0; k < (MOBILE ? 6 : 12); k++) { const g = new THREE.Group(), r = 0.7 + (k * 0.37) % 0.9; g.add(sph(r, bubM, 0, 0, 0, 18, 12), sph(r * 0.13, rayM('#ffffff', 0.9), -r * 0.45, r * 0.55, r * 0.55, 7, 5)); g.traverse(o => { o.castShadow = false; o.receiveShadow = false; o.raycast = () => {}; }); scene.add(g); planes.push({ g, rad: 17 + k * 3.6, y: 7 + (k * 3.7) % 10, ph: k * 1.35, spd: 0.06 - k * 0.002, dir: k % 2 ? 1 : -1 }); }
  // 彩色小光點：慢慢飄下來
  const RN = MOBILE ? 45 : 90, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(RN * 3), snowCol = new Float32Array(RN * 3), snowV = [];
  for (let k = 0; k < RN; k++) { snowArr.set([(Math.random() - 0.5) * 90, Math.random() * 16, (Math.random() - 0.5) * 90], k * 3); const c = new THREE.Color(['#ff5c8a', '#ffc21a', '#339af0', '#51cf66', '#9775fa'][k % 5]); snowCol.set([c.r, c.g, c.b], k * 3); snowV.push(0.5 + Math.random() * 0.7); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3)); snowGeo.setAttribute('color', new THREE.BufferAttribute(snowCol, 3));
  const snowMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  // 燈籠船
  const boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(), c = CANDY[[0, 2, 5][k]], h = mesh(new THREE.CylinderGeometry(1.5, 1.0, 0.7, 6), M('#8a5cc9'), 0, 0.2, 0); h.scale.x = 1.35; g.add(h, cyl(1.35, 1.35, 0.08, 6, M('#ffcf70'), 0, 0.56, 0)); const l = sph(0.75, glowMat(c, 1.8, 0.35), 0, 1.45, 0, 12, 9); l.scale.y = 1.15; g.add(l, cyl(0.35, 0.35, 0.14, 12, GOLDM, 0, 2.28, 0), cyl(0.35, 0.35, 0.14, 12, GOLDM, 0, 0.66, 0)); scene.add(g); boats.push({ g, rad: 42 + k * 9, ph: k * 2.1, spd: 0.035 - k * 0.006 });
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
    const w = container.clientWidth, h = container.clientHeight, items = [];
    PLACE.forEach(P => {
      const n = worldNodes[P.id], L = labels[P.id];
      tv.set(n.pos.x, (P.id === 'center' ? 12.8 : P.pos[2] > 20 ? 6.2 : P.pos[2] > 0 ? 6.6 : 8.2), n.pos.z).project(camera);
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
  let bgHex = '#f1effc';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 1.35, n);
    hemi.color.set('#f3faff').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#aab0dc'), n);
    hemi.groundColor.set('#d6cbea').lerp(new THREE.Color('#3d3a72'), n);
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
    sea.material.color.set('#6f7be0').lerp(new THREE.Color('#e08ab0'), w * 0.4).lerp(new THREE.Color('#2b2670'), n * n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#120c30'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#5aa9e0').lerp(new THREE.Color('#b06ac0'), w * 0.7).lerp(new THREE.Color('#1c1256'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#a498dc'), 0.45).lerp(new THREE.Color('#3f3590'), curN);
  }
  function setBackground(hex) { bgHex = hex || bgHex; applyFog(); }

  /* ---------- 相機：總覽、弧線飛近、電影史詩開場 ---------- */
  let camAnim = null, cinema = null;
  const OV_T = new THREE.Vector3(0, 0.5, 3);
  function overview() {
    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    const portrait = aspect < 0.9;
    const D = portrait ? 31 / (0.466 * aspect) : Math.max(66, 34 / (0.466 * Math.min(aspect, 1.9)));
    controls.maxDistance = Math.max(110, D * 1.4);
    return { pos: portrait ? new THREE.Vector3(0, D * 0.74, D * 0.67 + 3) : new THREE.Vector3(0, D * 0.5, D * 0.86 + 4), target: new THREE.Vector3(0, portrait ? -2 : -1, portrait ? 5 : 3) };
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
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過大三稜鏡與雲海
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

    // 動物（夜晚休息：停下來、冒 💤；螢火蟲照樣飛）
    animals.forEach(a => {
      const m = a.m, sleep = night && !a.night;
      a.zz.visible = sleep && !a.flock;
      const t = sleep ? 0 : tm * (a.spd || 0.5) + a.ph;
      if (sleep && a.slept) return;
      a.slept = sleep;
      switch (a.kind) {
        case 'cat': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.25) * 0.3; m.userData.head.rotation.set(sleep ? 0.4 : Math.sin(t * 0.9) * 0.1, 0, sleep ? 0.2 : Math.sin(t * 0.7) * 0.2); break; }
        case 'owl': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6; m.userData.head.rotation.y = sleep ? 0 : Math.sin(t * 0.6) * 1.1; break; }
        case 'beetle': { const ang = t * 0.25 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 0.6, SURF, a.cz + Math.sin(ang) * 0.6); m.rotation.y = -ang; m.userData.c.color.setHSL(0.36 + Math.sin(ang) * 0.12, 0.7, 0.4); break; }
        case 'butterfly': { const ang = t * 0.7 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 0.8, SURF + (sleep ? 0.1 : 1.1 + Math.sin(t * 2.3) * 0.3), a.cz + Math.sin(ang) * 0.8); m.rotation.y = -ang; const f = sleep ? -1.1 : Math.sin(time * 9 * (motion ? 1 : 0)) * -0.8; m.userData.wing.pl.rotation.z = f; m.userData.wing.pr.rotation.z = -f; break; }
        case 'bear': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.25) * 0.25; m.userData.head.rotation.x = sleep ? 0.35 : Math.sin(t * 0.9) * 0.12; break; }
        case 'peacock': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.2 + Math.sin(t * 0.3) * 0.4; const k = sleep ? 0.15 : 0.55 + Math.sin(t * 0.6) * 0.45; m.userData.fan.children.forEach((w, j) => { w.rotation.z = -(-1.35 + j * 2.7 / 12) * k; }); break; }
        case 'chameleon': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.9 + Math.sin(t * 0.4) * 0.2; if (!sleep) m.userData.c.color.setHSL((t * 0.05) % 1, 0.62, 0.5); break; }
        case 'jelly': { const ang = a.ang0 + Math.sin(t * 0.22) * 0.2, u = Math.sin(t * 1.3); m.position.set(Math.cos(ang) * a.rr, SEA + 0.55 + (sleep ? 0 : u * 0.35), Math.sin(ang) * a.rr); m.rotation.y = -ang + Math.PI / 2; m.userData.b.scale.set(1 + u * 0.08, 1 - u * 0.12, 1 + u * 0.08); m.userData.t.forEach((o, k) => { o.rotation.x = Math.sin(t * 1.3 + k) * 0.25; }); break; }
        case 'archer': { const ang = Math.sin(t * 0.4) * 0.6 + 0.6, u = (t * 0.7) % 3; m.position.set(a.cx, SURF + 0.56, a.cz); m.rotation.y = ang; m.userData.w.forEach((d, k) => { const v = u - k * 0.06; d.visible = !sleep && v > 0 && v < 1; d.position.set(0, 0.05 + v * 1.7 - v * v * 1.1, 0.28 + v * 0.8); }); break; }
        case 'firefly': {
          const tt = tm * a.spd * a.dir + a.ph; m.position.set(Math.cos(tt) * a.rad, a.y + Math.sin(tt * 3) * 0.5, Math.sin(tt) * a.rad + 3);
          m.rotation.y = -tt + (a.dir > 0 ? Math.PI : 0);
          a.birds.forEach((b, k) => { const f = Math.sin(time * 16 * (motion ? 1 : 0) + k * 0.9) * -0.6; b.userData.wing.pl.rotation.z = f; b.userData.wing.pr.rotation.z = -f; });
          break;
        }
      }
    });

    // 撿得到的東西：上下浮動
    pickups.forEach(o => { if (o.s.visible) { o.s.position.y = o.base + Math.sin(tm * 2.4 + o.ph) * 0.12; o.ring.material.opacity = 0.5 + Math.sin(time * 3 + o.ph) * 0.3; } });
    if ((frames & 63) === 0) hooks.syncPickups && hooks.syncPickups();

    // 天空、泡泡、小光點、海
    clouds.forEach(c => { c.a += c.v * dt * motion; c.g.position.x = Math.cos(c.a) * c.d; c.g.position.z = Math.sin(c.a) * c.d; c.g.rotation.y = -c.a; c.g.visible = cinema || camera.position.distanceTo(c.g.position) > 70; });
    boats.forEach(b => { const t = tm * b.spd + b.ph; b.g.position.set(Math.cos(t) * b.rad, SEA + 0.3 + Math.sin(tm * 1.5 + b.ph) * 0.15, Math.sin(t) * b.rad); b.g.rotation.y = -t; b.g.rotation.z = Math.sin(tm * 1.3 + b.ph) * 0.05; });
    foams.forEach(f => { const s = 1 + Math.sin(tm * 0.8 + f.ph) * 0.025; f.m.scale.set(s, s, 1); f.m.material.opacity = (0.28 + Math.sin(tm * 0.8 + f.ph) * 0.1) * (1 - curN * 0.6); });
    planes.forEach((b, k) => { const a = tm * b.spd * b.dir + b.ph; b.g.position.set(Math.cos(a) * b.rad, b.y + Math.sin(tm * 0.7 + k) * 1.3, Math.sin(a) * b.rad); const w = Math.sin(tm * 2 + k) * 0.04; b.g.scale.set(1 + w, 1 - w, 1 + w); });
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
