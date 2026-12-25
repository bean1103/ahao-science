// 3D 煙火祭典群島（Three.js r160）：大鼓小島、地標（煙火高塔、燃燒展示台、活性階梯、搶氧擂台、煉鐵高爐）、紅木拱橋、居民、動物、冒險者、雪山與寶塔遠景、煙火、天燈與屋形船、日夜燈光、運鏡、地面漫遊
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
  scene.background = new THREE.Color('#fff1e2');
  scene.fog = new THREE.Fog('#fff1e2', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#8fb0cf') }, hor: { value: new THREE.Color('#fff1e2') } };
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
  /* ---------- 祭典小工具 ---------- */
  const V3 = (a, b, c) => new THREE.Vector3(a, b, c);
  const VOLC = new THREE.Vector3(-34, 0, -150);
  const CANDY = ['#d8343f', '#f0a52a', '#2f8f6b', '#3b5fb8', '#e8622c', '#8a4fb0', '#fff3dc'];
  const DARK = M('#3a2a30'), GOLDM = M('#e5b13a', { roughness: 0.32, metalness: 0.25 }), STEEL = M('#c9d1d8', { metalness: 0.35, roughness: 0.35 }), GREY = M('#b9b2b4'), WHITE = M('#fffaf0'), RED = M('#c62f3a', { roughness: 0.45 }), STONE = M('#a79f9d'), WOODM = M('#7a4a2e');
  const ball = (r, col, x, y, z, seg = 18) => sph(r, M(col, { flatShading: false, roughness: 0.35 }), x, y, z, seg, Math.round(seg * 0.7));
  const lathe = (pts, mat, seg = 32) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), mat, 0, 0, 0);
  const spreadPos = n => Array.from({ length: n }, (_, k) => { const y = 1 - (k + 0.5) / n * 2, a = k * 2.39996, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q, y, Math.sin(a) * q]; });
  const dotTex = haloTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  function sparks(g, x, y, z, { n = 40, h = 2, r = 1, col = '#ffd98a', size = 0.22, spd = 0.7 } = {}) {      // 往上噴的火花
    if (MOBILE) n = Math.ceil(n / 2);
    const geo = new THREE.BufferGeometry(), a = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.PointsMaterial({ map: dotTex, color: col, size, transparent: true, depthWrite: false }), p = new THREE.Points(geo, m); p.position.set(x, y, z); p.frustumCulled = false; p.raycast = () => {}; g.add(p);
    anims.push(t => { if (!p.visible) return; for (let k = 0; k < n; k++) { const u = (t * spd * motion + hash1(k)) % 1, d = r * u * (0.35 + hash1(k + 50) * 0.65), an = k * 2.4; a[k * 3] = Math.cos(an) * d; a[k * 3 + 1] = h * (hash1(k + 9) * 0.4 + 0.6) * (2.6 * u - 2.4 * u * u); a[k * 3 + 2] = Math.sin(an) * d; } geo.attributes.position.needsUpdate = true; });
    return p;
  }
  function flame(g, x, y, z, s, col = '#ff9a2e') {      // 火焰：顏色可以換
    const q = new THREE.Group(); q.position.set(x, y, z); g.add(q); const mk = (r, h, o, c) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }), f = lathe([[0, 0], [r * 0.75, h * 0.12], [r, h * 0.3], [r * 0.62, h * 0.62], [0, h]], m, 14); f.castShadow = f.receiveShadow = false; q.add(f); return m; };
    const a = mk(0.42, 1.5, 0.55, col), b = mk(0.24, 0.9, 0.9, '#fffbe6'), hm = new THREE.SpriteMaterial({ map: dotTex, color: col, transparent: true, opacity: 0.55, depthWrite: false }), hl = new THREE.Sprite(hm); hl.position.y = 0.6; hl.scale.set(2.8, 2.8, 1); hl.raycast = () => {}; q.add(hl);
    anims.push(t => { q.scale.set(s * (1 + Math.sin(t * 9 * motion + x) * 0.06), s * (1 + Math.sin(t * 13 * motion + z) * 0.12), s); });
    return { q, set(c) { a.color.set(c); hm.color.set(c); } };
  }
  const lanternCache = {};
  function lanternTex(ch, c) { const k = ch + c; return lanternCache[k] = lanternCache[k] || drawTex(256, 128, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(80,20,10,.18)'; for (let j = 0; j < h; j += 16) x.fillRect(0, j, w, 3); x.fillStyle = c === '#fff3dc' ? '#c62f3a' : '#fff6e0'; x.font = `900 62px ${TF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (ch) { x.fillText(ch, 64, 66); x.fillText(ch, 192, 66); } }); }
  function lantern(g, x, y, z, s, ch = '', c = '#d8343f') {      // 紙燈籠，晚上會亮
    const q = new THREE.Group(); q.position.set(x, y, z); q.scale.setScalar(s); const k = 'L' + ch + c; if (!lanternCache[k]) { const t = lanternTex(ch, c), m = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.12, roughness: 0.7 }); glowMats.push({ m, max: 1.15, base: 0.12 }); lanternCache[k] = m; }
    const b = mesh(new THREE.SphereGeometry(0.5, 16, 12), lanternCache[k], 0, 0, 0); b.scale.y = 1.05; b.castShadow = false; q.add(b, cyl(0.24, 0.24, 0.12, 12, DARK, 0, 0.52, 0), cyl(0.24, 0.24, 0.12, 12, DARK, 0, -0.52, 0), cyl(0.015, 0.05, 0.4, 5, M('#f0a52a'), 0, -0.76, 0)); g.add(q); return q;
  }
  const steamMat = new THREE.SpriteMaterial({ map: haloTex('rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, opacity: 0.6 });
  function steam(g, x, y, z, s, n = 4, h = 3) {      // 往上飄的煙
    const a = []; for (let k = 0; k < (MOBILE ? Math.ceil(n / 2) : n); k++) { const p = new THREE.Sprite(steamMat); p.raycast = () => {}; g.add(p); a.push(p); }
    anims.push(t => a.forEach((p, k) => { const u = (t * 0.16 * motion + k / a.length) % 1, r = Math.sin(u * Math.PI) * s * (0.6 + u); p.visible = r > 0.02; p.scale.set(r, r, 1); p.position.set(x + Math.sin(u * 5 + k * 2) * s * 0.25, y + u * h, z + Math.cos(u * 4 + k) * s * 0.15); }));
  }
  function roof(g, r, h, y, mat, n = 8) {      // 翹起來的屋簷
    const m = lathe([[r * 1.06, 0.16], [r, 0], [r * 0.72, h * 0.28], [r * 0.4, h * 0.68], [0.001, h]], mat, n); m.position.y = y; m.rotation.y = Math.PI / n; g.add(m); return m;
  }
  /* ---------- 遠景：雪山、寶塔、巨大燈籠、層層山影 ---------- */
  const far = (x, z) => { const g = new THREE.Group(); g.position.set(x, SEA - 0.6, z); g.rotation.y = Math.atan2(-x, -z); return g; };
  const flat = g => { g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); scene.add(g); return g; };
  function farPeak(x, z, s) { const g = far(x, z); g.add(lathe([[46, 0], [30, 9], [17, 24], [9, 37], [6, 42]], M('#6f7fae'), 26)); const sn = lathe([[17.4, 23.5], [14, 27], [13.6, 30], [9.1, 37.2], [6.1, 42.2], [0, 41]], M('#fbf6f4'), 26); g.add(sn); g.scale.setScalar(s); return flat(g); }
  function farPagoda(x, z, s) { const g = far(x, z); g.add(cyl(7, 8, 3, 8, STONE, 0, 1.5, 0)); for (let k = 0; k < 5; k++) { const r = 5 - k * 0.65; g.add(cyl(r * 0.72, r * 0.72, 4, 8, glowMat('#b8323c', 0.35, 0), 0, 5 + k * 5, 0)); roof(g, r * 1.55, 2.6, 6.6 + k * 5, M('#40344a')); } g.add(cyl(0.3, 0.5, 7, 8, GOLDM, 0, 31, 0)); g.scale.setScalar(s); return flat(g); }
  function farLantern(x, z, s, ch, c) { const g = far(x, z); lantern(g, 0, 14, 0, 16, ch, c); g.add(cyl(5, 6, 3, 10, STONE, 0, 1.5, 0), cyl(0.7, 0.9, 5, 8, DARK, 0, 4, 0)); g.scale.setScalar(s); anims.push(t => { g.rotation.z = Math.sin(t * 0.5 * motion + x) * 0.03; }); return flat(g); }
  farPeak(VOLC.x, VOLC.z, 1.05);
  hiOnly.push(farPagoda(72, -122, 1.25), farLantern(-108, -86, 1.15, '火', '#d8343f'), farLantern(128, -46, 1.2, '氧', '#f0a52a'), farPagoda(-136, 22, 1.0), farLantern(22, -165, 1.4, '祭', '#e8622c'), farLantern(-98, 104, 1.0, '光', '#f0a52a'), farPagoda(112, 88, 0.9));
  const silMat = new THREE.MeshBasicMaterial({ color: '#d9a9b0', fog: false }), silMat2 = new THREE.MeshBasicMaterial({ color: '#ecc6bf', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes); silhouettes.userData.rim = silMat2;
  [[silMat2, 34, 256, 34], [silMat, 30, 238, 19]].forEach(([m, n, r, h0], j) => { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 8), m, n), o = new THREE.Object3D(); for (let k = 0; k < n; k++) { const a = (k + j * 0.5) / n * TAU; o.position.set(Math.cos(a) * r, SEA - 2, Math.sin(a) * r); o.rotation.y = faceOut(a); o.scale.set(TAU * r / n * (0.8 + hash1(k + 7) * 0.5), h0 * (0.6 + hash1(k + j * 90) * 0.8), 9); o.updateMatrix(); im.setMatrixAt(k, o.matrix); } silhouettes.add(im); });
  hiOnly.push(silhouettes);
  /* ---------- 海：青海波（一層層的半圓波浪） ---------- */
  const seaTex = drawTex(256, 256, (x, w) => {
    x.fillStyle = '#1f5f86'; x.fillRect(0, 0, w, w); const R = 64, RG = [[1, '#6fb2c8'], [0.94, '#1f6c92'], [0.72, '#5aa3bd'], [0.66, '#25779c'], [0.45, '#66aec5'], [0.39, '#2a82a6'], [0.18, '#7fbfd0']];
    for (let j = -1; j <= 9; j++) for (let i = -1; i <= 3; i++) { const cx = i * 128 + (j & 1 ? 64 : 0), cy = j * 32 + 32; RG.forEach(([q, c]) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, R * q, 0, TAU); x.fill(); }); }
  }); seaTex.wrapS = seaTex.wrapT = THREE.RepeatWrapping; seaTex.repeat.set(90, 90); seaTex.anisotropy = 16;
  const seaGeo = new THREE.PlaneGeometry(700, 700, 64, 64);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', map: seaTex, roughness: 0.5 }));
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

  /* ---------- 島的底座：祭典大鼓。鼓皮畫著花紋，鼓身是漆木，邊緣一圈金色鼓釘 ---------- */
  const DRUM = { 11: ['#b8323c', '#e2873a', '#fff0d6'], 21: ['#c2452a', '#ef8f3c', '#ffeed2'], 22: ['#b27a18', '#dba638', '#fff3d2'], 23: ['#7a3478', '#b173b4', '#fbeaf2'], 24: ['#1f6a72', '#5aa5a6', '#eaf5ec'] };
  function drumTop(seed, x, w) {
    const [c1, c2, bg] = DRUM[seed], c = w / 2, ring = (r, lw, col) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.arc(c, c, r * c, 0, TAU); x.stroke(); };
    x.fillStyle = bg; x.fillRect(0, 0, w, w); const rr = rng(seed); for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(150,100,60,${0.02 + rr() * 0.04})`; x.beginPath(); x.arc(rr() * w, rr() * w, 4 + rr() * 26, 0, TAU); x.fill(); }
    x.save(); x.translate(c, c); x.globalAlpha = 0.5;
    if (seed === 11 || seed === 23) { const n = seed === 11 ? 4 : 2; for (let k = 0; k < n; k++) { x.save(); x.rotate(k * TAU / n); x.fillStyle = k % 2 ? c1 : c2; x.beginPath(); x.arc(0, -c * 0.52, c * 0.17, 0, TAU); x.fill(); x.beginPath(); x.arc(0, 0, c * 0.69, -Math.PI / 2, -Math.PI / 2 + (n === 4 ? 1.15 : 2.5)); x.quadraticCurveTo(c * 0.3, c * 0.1, 0, -c * 0.35); x.fill(); x.restore(); } }
    if (seed === 21) for (let k = 0; k < 14; k++) { x.save(); x.rotate(k * TAU / 14); x.fillStyle = k % 2 ? c1 : c2; x.beginPath(); x.moveTo(-c * 0.13, -c * 0.44); x.quadraticCurveTo(-c * 0.16, -c * 0.64, 0, -c * 0.8); x.quadraticCurveTo(-c * 0.02, -c * 0.66, c * 0.11, -c * 0.6); x.quadraticCurveTo(c * 0.16, -c * 0.5, c * 0.11, -c * 0.44); x.fill(); x.restore(); }
    if (seed === 22) for (let k = 0; k < 24; k++) { x.save(); x.rotate(k * TAU / 24); x.fillStyle = k % 2 ? c1 : c2; x.beginPath(); x.moveTo(-c * 0.05, -c * 0.4); x.lineTo(0, -c * (k % 2 ? 0.8 : 0.66)); x.lineTo(c * 0.05, -c * 0.4); x.fill(); x.restore(); }
    if (seed === 24) for (let j = 0; j < 4; j++) for (let k = 0; k < 18; k++) { const a = (k + (j & 1) / 2) / 18 * TAU, r = c * (0.8 - j * 0.1); [[1, c1], [0.72, bg], [0.45, c2]].forEach(([q, col]) => { x.fillStyle = col; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, c * 0.075 * q, 0, TAU); x.fill(); }); }
    x.restore(); ring(0.845, w * 0.012, c1); ring(0.875, w * 0.006, c2); ring(0.975, w * 0.05, c1);
  }
  const studGeo = new THREE.SphereGeometry(0.13, 9, 6);
  function buildIsland(R, seed, lushSide, facing, round) {
    const g = new THREE.Group(), r = rng(seed), RR = R * 1.04, [c1, c2] = DRUM[seed];
    const top = mesh(new THREE.CircleGeometry(RR, 64), new THREE.MeshStandardMaterial({ map: drawTex(1024, 1024, (x, w) => drumTop(seed, x, w)), roughness: 0.75 }), 0, SURF, 0, false); top.rotation.x = -Math.PI / 2; g.add(top);
    g.add(lathe([[RR * 0.94, -3], [RR * 1.05, -2], [RR * 1.075, -1.1], [RR * 1.05, -0.3], [RR, SURF]], M(c1, { roughness: 0.4, flatShading: false }), 64), lathe([[RR * 1.018, 0.12], [RR * 1.03, 0.2], [RR * 1.012, 0.44], [RR * 1.0, 0.5]], M('#fff0d6'), 64));
    const n = Math.round(R * 6), im = new THREE.InstancedMesh(studGeo, GOLDM, n), o = new THREE.Object3D(); for (let k = 0; k < n; k++) { const [x, z] = polar(k / n * TAU, RR * 1.025); o.position.set(x, 0.32, z); o.updateMatrix(); im.setMatrixAt(k, o.matrix); } g.add(im);
    for (let k = 0; k < 4; k++) { const a = facing + Math.PI / 4 + k * Math.PI / 2, [x, z] = polar(a, RR * 1.06), t = mesh(new THREE.TorusGeometry(0.38, 0.08, 8, 20), GOLDM, x, -0.45, z); t.rotation.y = faceOut(a); g.add(t); }      // 鼓環
    const foamM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }), f = mesh(new THREE.RingGeometry(RR * 1.09, RR * 1.17, 40), foamM, 0, SEA + 0.4, 0, false); f.rotation.x = -Math.PI / 2; g.add(f); foams.push({ m: f, ph: r() * 6 });
    for (let k = 0; k < 12; k++) { const [x, z] = polar(k * TAU / 12 + 0.13, R * 0.955), l = sph(0.1, glowMat(['#ffb347', '#ff7a5a', '#ffe08a'][k % 3], 2.2, 0.15), x, SURF + 0.09, z, 7, 5); l.castShadow = false; g.add(l); }
    for (let k = 0; k < 14; k++) { const [x, z] = polar(lushSide + (r() - 0.5) * 2.2, R * (0.62 + r() * 0.26)), p = mesh(new THREE.CircleGeometry(0.09, 5), M(k % 2 ? '#ffb7c5' : '#ffd9e0'), x, SURF + 0.02, z, false); p.rotation.x = -Math.PI / 2; g.add(p); }      // 落花
    return { g, r };
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#c9bfb8'), s2 = M('#ddd4cb');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = cyl(0.33, 0.33, 0.05, 16, k % 2 ? s1 : s2, x, SURF + 0.025, z); s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = box(0.5, 0.05, 0.5, s1, x, SURF + 0.03, z); s.rotation.y = -facing; s.castShadow = false; g.add(s); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#c62f3a'), n = 7, rr = R * 0.88;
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
  function mortar(g, x, z, rot, cols = ['#ffd23e', '#7de0a0', '#ff7a8a']) {     // 噴小火花的煙火筒
    const q = grp(x, z, rot); q.add(box(1.5, 0.22, 0.6, WOODM, 0, 0.11, 0)); cols.forEach((c, k) => { const px = (k - 1) * 0.45; q.add(cyl(0.17, 0.17, 0.75 + (k === 1 ? 0.25 : 0), 14, M(CANDY[(k * 2) % 6]), px, 0.55, 0), cyl(0.18, 0.18, 0.08, 14, GOLDM, px, 0.7, 0)); sparks(q, px, 1.0, 0, { n: 14, h: 1.3, r: 0.55, col: c, size: 0.17, spd: 0.5 + k * 0.1 }); }); g.add(q);
  }
  function bench(g, x, z, rot) {
    const q = grp(x, z, rot), w = M('#c62f3a');
    q.add(box(1, 0.08, 0.36, w, 0, 0.38, 0)); q.add(box(1, 0.3, 0.06, w, 0, 0.6, -0.16));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {       // 疊起來的酒桶形木桶
    [[-0.45, 0, 0], [0.45, 0, 0.05], [0, 1, 0]].forEach(([dx, k, dz], i) => { const y = SURF + 0.36 + k * 0.7; g.add(cyl(0.4, 0.4, 0.68, 16, M(['#fff3dc', '#f7e3c0', '#fff3dc'][i]), x + dx, y, z + dz), cyl(0.415, 0.415, 0.07, 16, RED, x + dx, y + 0.22, z + dz), cyl(0.415, 0.415, 0.07, 16, RED, x + dx, y - 0.22, z + dz)); });
  }
  function signpost(g, x, z, rot, col) {
    const q = grp(x, z, rot);
    q.add(cyl(0.05, 0.05, 1.2, 6, M('#6b4a2f'), 0, 0.6, 0));
    q.add(box(0.9, 0.36, 0.06, M(col), 0, 1.0, 0.04));
    g.add(q);
  }
  function lamp(g, x, z, withLight) {      // 燈籠柱
    g.add(cyl(0.05, 0.07, 2.2, 6, M('#4a2f34'), x, SURF + 1.1, z)); const q = grp(x, z, faceOut(Math.atan2(z, x))); q.add(box(0.7, 0.07, 0.07, M('#4a2f34'), 0, 2.15, 0)); [-1, 1].forEach(k => lantern(q, k * 0.32, 1.8, 0, 0.42, '', k > 0 ? '#d8343f' : '#f0a52a')); g.add(q);
    if (withLight && pointLights.length < 4) { const pl = new THREE.PointLight('#ffc27a', 0, 16, 1.6); pl.position.set(x, SURF + 2.1, z); g.add(pl); pointLights.push(pl); }
  }
  function tree(g, x, z, s) {      // 一朵朵的松樹
    const q = grp(x, z, x * 3); q.scale.setScalar(s); q.add(beam(V3(0, 0, 0), V3(0.15, 0.9, 0), 0.11, WOODM), beam(V3(0.15, 0.9, 0), V3(-0.1, 1.9, 0.05), 0.08, WOODM)); [[0.55, 0.95, 0.1, 0.62], [-0.45, 1.35, 0, 0.6], [0.3, 1.75, -0.1, 0.55], [-0.12, 2.15, 0.05, 0.5]].forEach(([a, b, c, r], k) => { const l = ico(r, M(k % 2 ? '#3f8a5c' : '#2f7550'), a, b, c, 1); l.scale.y = 0.42; q.add(l); }); g.add(q);
  }
  function roundTree(g, x, z, s) {      // 櫻花樹
    const q = grp(x, z, x); q.scale.setScalar(s); q.add(cyl(0.1, 0.17, 1.1, 7, WOODM, 0, 0.55, 0), beam(V3(0, 0.9, 0), V3(0.5, 1.5, 0.2), 0.06, WOODM), beam(V3(0, 0.9, 0), V3(-0.5, 1.45, -0.1), 0.06, WOODM)); [[0, 2.0, 0, 0.72], [0.62, 1.65, 0.2, 0.52], [-0.6, 1.6, -0.1, 0.55], [0.1, 1.55, 0.5, 0.45], [0, 1.6, -0.55, 0.48]].forEach(([a, b, c, r], k) => q.add(ico(r, M(k % 2 ? '#ffb7c8' : '#ff9db5'), a, b, c, 1))); g.add(q);
  }
  function taiko(g, x, z, rot) {     // 架在木架上的太鼓：鼓棒會敲
    const q = grp(x, z, rot); [-1, 1].forEach(sg => q.add(beam(V3(sg * 0.75, 0, 0.35), V3(sg * 0.6, 1.0, 0), 0.07, WOODM), beam(V3(sg * 0.75, 0, -0.35), V3(sg * 0.6, 1.0, 0), 0.07, WOODM))); q.add(box(1.5, 0.1, 0.1, WOODM, 0, 0.2, 0));
    const d = new THREE.Group(); d.position.y = 1.05; d.rotation.x = Math.PI / 2; q.add(d); d.add(lathe([[0.55, -0.45], [0.68, -0.2], [0.7, 0], [0.68, 0.2], [0.55, 0.45]], RED, 24), cyl(0.56, 0.56, 0.04, 24, WHITE, 0, 0.46, 0), cyl(0.56, 0.56, 0.04, 24, WHITE, 0, -0.46, 0)); for (let k = 0; k < 14; k++) { const [a, b] = polar(k * TAU / 14, 0.6); d.add(sph(0.045, GOLDM, a, 0.38, b, 6, 4)); }
    const st = [-1, 1].map(sg => { const p = new THREE.Group(); p.position.set(sg * 0.35, 1.5, 1.0); p.add(beam(V3(0, 0, 0), V3(-sg * 0.12, -0.35, -0.42), 0.035, M('#e9c793'))); q.add(p); return p; }); anims.push(t => st.forEach((p, k) => { p.rotation.x = Math.max(0, Math.sin(t * 5 * motion + k * Math.PI)) * -0.7; })); g.add(q); return q;
  }
  function gate(g, x, z, rot) {     // 掛燈籠的木門
    const q = grp(x, z, rot); [-1, 1].forEach(sg => q.add(cyl(0.12, 0.15, 2.5, 12, RED, sg * 1.05, 1.25, 0), cyl(0.2, 0.22, 0.2, 12, STONE, sg * 1.05, 0.1, 0))); q.add(box(2.9, 0.2, 0.32, RED, 0, 2.55, 0), box(3.1, 0.1, 0.42, DARK, 0, 2.7, 0), box(2.3, 0.14, 0.2, RED, 0, 2.1, 0)); ['祭', '火', '典'].forEach((c, k) => lantern(q, (k - 1) * 0.68, 1.62, 0, 0.5, c, k === 1 ? '#f0a52a' : '#d8343f')); g.add(q); return q;
  }
  function pinwheels(g, x, z) {      // 一排會轉的風車
    const q = grp(x, z, 0.3); for (let k = 0; k < 4; k++) { const px = (k - 1.5) * 0.5, h = 1.0 + (k % 2) * 0.35, w = new THREE.Group(); q.add(cyl(0.025, 0.025, h, 5, WHITE, px, h / 2, 0)); w.position.set(px, h, 0.06); for (let j = 0; j < 4; j++) { const b = new THREE.Group(), c = cone(0.12, 0.32, 3, M(CANDY[(j + k) % 6]), 0, 0.17, 0); c.scale.z = 0.25; b.add(c); b.rotation.z = j * Math.PI / 2; w.add(b); } w.add(sph(0.05, GOLDM, 0, 0, 0.04, 7, 5)); q.add(w); anims.push(t => { w.rotation.z = t * (1.6 + k * 0.4) * motion; }); } q.add(box(2.2, 0.1, 0.24, WOODM, 0, 0.05, 0)); g.add(q);
  }
  function cottage(g, x, z, rot, wall, roofC) {     // 茶屋
    const q = grp(x, z, rot); q.add(box(1.7, 0.16, 1.6, WOODM, 0, 0.08, 0), box(1.35, 1.0, 1.2, M('#fff3dc'), 0, 0.66, 0)); [-1, 1].forEach(sx => [-1, 1].forEach(sz => q.add(cyl(0.06, 0.06, 1.1, 6, WOODM, sx * 0.68, 0.62, sz * 0.6)))); const rf = lathe([[1.42, 0.12], [1.34, 0], [0.9, 0.24], [0.42, 0.62], [0.001, 0.78]], M(roofC), 4); rf.position.y = 1.14; rf.rotation.y = Math.PI / 4; q.add(rf, sph(0.1, GOLDM, 0, 1.95, 0, 8, 6), box(0.5, 0.78, 0.05, glowMat('#ffe2a0', 1.8, 0.15), 0, 0.55, 0.61), box(0.6, 0.24, 0.05, M(roofC), 0, 0.98, 0.65)); lantern(q, 0.95, 0.95, 0.72, 0.36); lantern(q, -0.95, 0.95, 0.72, 0.36); g.add(q); return q;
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
    const aw = box(1.6, 0.08, 1.0, M(k ? '#f0a52a' : '#d8343f'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
    for (let j = 0; j < 4; j++) q.add(sph(0.08, glowMat(['#ff6f91', '#ffd84a', '#7ad0ff', '#9bff8a'][j], 2.2, 0.2), -0.55 + j * 0.37, 1.4, 0.38, 6, 5));
    for (let j = 0; j < 4; j++) q.add(j % 2 ? cyl(0.06, 0.06, 0.2, 8, M(['#c4413a', '#1f3b4d'][j >> 1]), -0.45 + j * 0.3, 0.85, 0.05) : sph(0.1, M(['#ffd84a', '#ff9a5a'][j >> 1]), -0.45 + j * 0.3, 0.82, 0.05, 6, 5));
    g.add(q);
  }
  function dock(g, R, a) {         // 碼頭＋小船
    const q = grp(...polar(a, R * 0.92), faceOut(a));
    q.position.y = SURF - 0.15;
    for (let k = 0; k < 7; k++) q.add(box(1.2, 0.08, 0.36, M(k % 2 ? '#b97848' : '#a76a3e'), 0, 0, k * 0.4 + 0.2));
    [[-0.55, 0.4], [0.55, 0.4], [-0.55, 2.6], [0.55, 2.6]].forEach(([px, pz]) => q.add(cyl(0.07, 0.07, 1.8, 6, M('#5a3a22'), px, -0.6, pz)));
    const boat = new THREE.Group(); boat.position.set(1.3, SEA - SURF + 0.3, 2.0);
    boat.add(box(0.8, 0.3, 1.8, M('#c62f3a'), 0, 0, 0)); boat.add(box(0.66, 0.06, 1.6, M('#d9b58a'), 0, 0.16, 0));
    q.add(boat);
    anims.push(t => { boat.rotation.z = Math.sin(t * 1.4 + a) * 0.06 * motion; boat.position.y = SEA - SURF + 0.3 + Math.sin(t * 1.1 + a) * 0.05 * motion; });
    g.add(q); return q;
  }

  /* ---------- 地標 ---------- */
  const towerPanels = {};
  function liveTag(g, x, y, z, s, col) {      // 文字會變的小牌子
    const c = document.createElement('canvas'); c.width = 448; c.height = 96; const k = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); p.scale.set(s, s * 96 / 448, 1); p.position.set(x, y, z); p.raycast = () => {}; g.add(p); let old = null;
    return (str, cl) => { const key = str + cl; if (key === old) return; old = key; k.clearRect(0, 0, 448, 96); k.fillStyle = cl || col; k.beginPath(); k.roundRect ? k.roundRect(4, 4, 440, 88, 30) : k.rect(4, 4, 440, 88); k.fill(); k.fillStyle = '#fff'; k.font = `700 ${str.length > 9 ? 40 : 46}px ${TF}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(str, 224, 51); t.needsUpdate = true; };
  }
  function stage(q, r, c1, c2) { q.add(cyl(r, r + 0.1, 0.3, 40, M(c1), 0, 0.15, 0), cyl(r - 0.2, r - 0.2, 0.08, 40, M(c2), 0, 0.33, 0)); for (let k = 0; k < 20; k++) { const [x, z] = polar(k * TAU / 20, r - 0.1); q.add(sph(0.07, GOLDM, x, 0.33, z, 7, 5)); } }
  function landTower() {       // 中央：煙火高塔，塔頂噴火花
    const q = grp(0, 0, 0); q.add(cyl(2.75, 2.95, 0.4, 8, STONE, 0, 0.2, 0)); const mat = M('#4a2f45'), T = [[2.25, 2.3, 0.4], [1.75, 1.7, 3.3], [1.3, 1.5, 5.45]];
    T.forEach(([r, h, y], k) => { q.add(cyl(r, r, h, 8, RED, 0, y + h / 2, 0)); for (let j = 0; j < 8; j++) { const a = j * TAU / 8, [x, z] = polar(a, r); q.add(cyl(0.09, 0.09, h, 8, GOLDM, x, y + h / 2, z)); if (k) { const b = a + TAU / 16, [wx, wz] = polar(b, r * 0.935), w = box(r * 0.42, h * 0.5, 0.08, glowMat('#ffe2a0', 2.0, 0.2), wx, y + h * 0.55, wz); w.rotation.y = faceOut(b); q.add(w); } } roof(q, r * 1.5, 0.95, y + h - 0.05, mat); for (let j = 0; j < 8; j++) { const [x, z] = polar(j * TAU / 8 + TAU / 16, r * 1.5); lantern(q, x, y + h - 0.38, z, 0.42 - k * 0.05, '', j % 2 ? '#f0a52a' : '#d8343f'); } });
    C.islands.forEach(isl => {      // 四面發光面板：拿到島章會亮
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]), m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true }), f = new THREE.Group(); f.position.set(Math.cos(a) * 2.3, 1.5, Math.sin(a) * 2.3); f.rotation.y = faceOut(a); q.add(f); f.add(box(1.3, 1.9, 0.2, GOLDM, 0, 0, 0), box(1.06, 1.66, 0.26, m, 0, 0, 0.02)); towerPanels[isl.id] = m;
    });
    q.add(cyl(0.09, 0.16, 1.5, 10, GOLDM, 0, 8.4, 0)); [7.95, 8.3, 8.65].forEach((y, k) => q.add(cyl(0.34 - k * 0.07, 0.34 - k * 0.07, 0.07, 14, GOLDM, 0, y, 0))); const top = ball(0.3, '#ffd23e', 0, 9.3, 0); top.material = glowMat('#ffd23e', 2.4, 0.7); q.add(top); sparks(q, 0, 9.4, 0, { n: 90, h: 2.2, r: 2.6, col: '#ffc24a', size: 0.32, spd: 0.45 }); sparks(q, 0, 9.4, 0, { n: 50, h: 1.5, r: 1.8, col: '#ff8a9a', size: 0.26, spd: 0.55 }); return q;
  }
  function landBurn() {       // 2-1 燃燒：四種元素輪流放進氧氣瓶裡燒
    const q = grp(0, 0, 0); stage(q, 2.85, '#b3341e', '#ffe9cc'); const E = [['鈉', '黃色火焰', '#ffcf2e', '#d9dde2'], ['鎂', '刺眼的白光', '#ffffff', '#c3cad0'], ['碳', '橘紅色火光', '#ff6a2a', '#2f2c30'], ['硫', '藍紫色火焰', '#7a6bff', '#ffd92e']];
    q.add(cyl(1.3, 1.4, 0.35, 28, WOODM, 0, 0.52, 0)); const jar = lathe([[1.05, 0], [1.1, 0.1], [1.1, 2.5], [0.85, 2.95], [0.72, 3.05], [0.72, 3.4], [0.8, 3.45]], glassM('#e6f6ff', 0.3), 30); jar.position.y = 0.7; jar.castShadow = false; q.add(jar, cyl(0.76, 0.76, 0.2, 24, M('#c98a4b'), 0, 4.2, 0), cyl(0.05, 0.05, 3.0, 8, STEEL, 0, 3.4, 0), lathe([[0.001, 1.72], [0.3, 1.76], [0.42, 1.95], [0.36, 1.95], [0.24, 1.84], [0.001, 1.8]], STEEL, 20)); tag(q, 'O₂', 0, 3.35, 1.15, 0.8, '#a3263c');
    const lump = ico(0.22, new THREE.MeshStandardMaterial({ color: '#fff', flatShading: true }), 0, 1.98, 0), fl = flame(q, 0, 2.0, 0, 0.95), sp3 = sparks(q, 0, 2.3, 0, { n: 34, h: 0.9, r: 0.8, col: '#ffffff', size: 0.2, spd: 0.9 }); q.add(lump); const rings = E.map(([n, , c, s], k) => { const a = Math.PI / 2 + (k - 1.5) * 0.62, [x, z] = polar(a, 2.25), sx = -x; q.add(cyl(0.34, 0.4, 0.5, 16, WHITE, sx, 0.6, z)); q.add(k === 1 ? box(0.14, 0.5, 0.05, M(s), sx, 1.05, z) : ico(0.24, M(s), sx, 1.02, z)); const r = cyl(0.42, 0.42, 0.06, 18, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.1 }), sx, 0.42, z); q.add(r); tag(q, n, sx, 1.62, z, 0.72, '#33202a'); return r; });
    const tg = liveTag(q, 0, 5.2, 0, 2.9, '#a3263c'), CT = ['#8a5a00', '#4d5866', '#a8380f', '#4a3fae']; anims.push(t => { const T = motion ? t / 4 : 0.5, k = Math.floor(T) % 4, u = T % 1, on = u > 0.16 && u < 0.92; lump.material.color.set(E[k][3]); fl.q.visible = on; if (on) fl.set(E[k][2]); sp3.visible = on && k === 1; rings.forEach((r, j) => { r.material.emissiveIntensity = j === k ? 1.2 : 0.08; }); tg(on ? `${E[k][0]}：${E[k][1]}` : `放入${E[k][0]}`, CT[k]); }); return q;
  }
  function landRank() {        // 2-1 活性階梯：愈高的元素愈容易和氧反應
    const q = grp(0, 0, 0); q.add(box(6.0, 0.3, 2.3, WOODM, 0, 0.15, 0)); const L = [['K', '鉀'], ['Na', '鈉'], ['Ca', '鈣'], ['Mg', '鎂'], ['Al', '鋁'], ['C', '碳'], ['Zn', '鋅'], ['Fe', '鐵'], ['Pb', '鉛'], ['Cu', '銅'], ['Ag', '銀'], ['Au', '金']], MC = ['#cfd3da', '#d9dde2', '#cbbfa8', '#c3cad0', '#dfe5ea', '#2f2c30', '#a9b6c2', '#8d8f96', '#6f7682', '#d9703a', '#f0f3f6', '#f2bf2e'];
    const bs = L.map(([s, n], k) => { const h = 3.9 - k * 0.31, x = -2.61 + k * 0.475, a = 1 - k / 11, c = new THREE.Color('#e5b13a').lerp(new THREE.Color('#c62f3a'), a), m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.05, flatShading: true, roughness: 0.5 }); q.add(box(0.46, h, 1.5, m, x, 0.3 + h / 2, 0)); [1, -1].forEach(sd => { const p = plate(q, 0.44, 0.72, drawTex(110, 180, c2 => { c2.fillStyle = '#fff6e2'; c2.fillRect(4, 4, 102, 172); c2.fillStyle = '#33202a'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.font = `900 62px ${TF}`; c2.fillText(n, 55, 55); c2.font = `800 50px ${TF}`; c2.fillText(s, 55, 132); }), x, h + 0.3 - 0.45, 0.76 * sd); if (sd < 0) p.rotation.y = Math.PI; }); const b = ball(0.19, MC[k], x, h + 0.5, 0, 14); q.add(b); return { m, b, y: h + 0.5, x }; });
    const fl = flame(q, 0, 0, 0, 0.6, '#ffb02e'), tg = liveTag(q, 0, 5.75, 0, 2.9, '#8a5a00'); anims.push(t => { const k = motion ? Math.floor(t / 0.9) % 14 : 0, i = Math.min(k, 11), o = bs[i], a = 1 - i / 11; bs.forEach((e, j) => { e.m.emissiveIntensity = j === i ? 0.75 : 0.05; e.b.position.y = e.y + (j === i ? Math.abs(Math.sin(t * 7 * motion)) * 0.16 : 0); }); fl.q.position.set(o.x, o.y + 0.1, 0); fl.q.visible = a > 0.22; if (fl.q.visible) { fl.q.scale.multiplyScalar(0.35 + a * 0.85); } tg(i === 0 ? '鉀：活性最大' : i === 11 ? '金：幾乎不反應' : `輪到${L[i][1]}`, i < 6 ? '#a3263c' : '#8a5a00'); }); return q;
  }
  function landGrab() {      // 2-2 搶氧擂台：鎂把二氧化碳的氧搶走
    const q = grp(0, 0, 0); q.add(box(5.2, 0.5, 4.0, M('#7a3478'), 0, 0.25, 0), box(4.9, 0.08, 3.7, M('#fbeaf2'), 0, 0.53, 0)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], k) => { q.add(cyl(0.12, 0.12, 1.7, 12, GOLDM, a * 2.42, 1.1, b * 1.82)); lantern(q, a * 2.42, 2.25, b * 1.82, 0.5, '', k % 2 ? '#f0a52a' : '#d8343f'); }); [0.95, 1.4].forEach((y, k) => { const m = M(k ? '#ffffff' : '#d8343f'); q.add(beam(V3(-2.42, y, -1.82), V3(2.42, y, -1.82), 0.04, m), beam(V3(-2.42, y, -1.82), V3(-2.42, y, 1.82), 0.04, m), beam(V3(2.42, y, -1.82), V3(2.42, y, 1.82), 0.04, m)); });
    const face = (b, r) => { [-1, 1].forEach(s => eye(b, s * r * 0.34, r * 0.2, r * 0.9, r * 0.13)); }, mg = [-1, 1].map(s => { const b = ball(0.62, '#c3cdd6', -1.35, 1.9 + s * 0.78, 0.1 * s, 22); face(b, 0.62); q.add(b); return b; }), c = ball(0.58, '#37333a', 1.25, 1.95, 0, 22); face(c, 0.58); q.add(c); const o = [-1, 1].map(s => { const b = ball(0.45, '#e23b2e', 1.25, 1.95 + s * 0.85, 0, 20); face(b, 0.45); q.add(b); return b; });
    const t1 = liveTag(q, -1.35, 3.75, 0, 2.25, '#a3263c'), t2 = liveTag(q, 1.35, 3.75, 0, 2.25, '#1f5f8a'), tg = liveTag(q, 0, 4.6, 0, 3.0, '#5e2a5c'), fl = flame(q, -1.35, 2.2, -0.5, 1.5, '#ffffff'); tag(q, 'Mg', -1.35, 0.85, 1.95, 0.75, '#5a6675'); tag(q, 'CO₂', 1.35, 0.85, 1.95, 0.85, '#37333a');
    anims.push(t => { const u = motion ? (t % 8) / 8 : 0.8, f = ease(clamp((u - 0.3) / 0.22, 0, 1)) * (1 - ease(clamp((u - 0.95) / 0.05, 0, 1))); o.forEach((b, k) => { const s = k ? 1 : -1; b.position.set(lerp(1.25, -0.42, f), 1.95 + s * 0.85 + Math.sin(f * Math.PI) * 0.5, Math.sin(f * Math.PI) * 0.6); }); const sh = u > 0.18 && u < 0.32 ? Math.sin(t * 40) * 0.05 * motion : 0; c.position.x = 1.25 + sh; mg.forEach((b, k) => { b.position.x = -1.35 + (u < 0.3 ? Math.sin(t * 5 * motion + k) * 0.05 : 0); }); fl.q.visible = u > 0.28 && u < 0.6; tg(f < 0.5 ? '鎂要搶二氧化碳的氧' : '變成氧化鎂和碳', '#5e2a5c'); t1(f < 0.5 ? '鎂：活性大' : '鎂被氧化', '#a3263c'); t2(f < 0.5 ? '碳：活性較小' : '二氧化碳被還原', '#1f5f8a'); }); return q;
  }
  function landFurnace() {       // 2-3 煉鐵高爐：流出鐵水和爐渣
    const q = grp(0, 0, 0); stage(q, 2.85, '#1f6a72', '#e3efe6'); const B = M('#a6503a'), D = M('#5a4b52'); const fb = lathe([[1.45, 0.3], [1.45, 1.3], [1.75, 1.9], [1.25, 3.9], [0.95, 4.5], [0.95, 4.8]], B, 28); q.add(fb); [[1.5, 0.95], [1.75, 1.95], [1.52, 2.8], [1.28, 3.8], [1.0, 4.7]].forEach(([r, y]) => q.add(cyl(r + 0.03, r + 0.05, 0.16, 28, D, 0, y, 0)));
    for (let k = 0; k < 9; k++) { const a = k * TAU / 9 + Math.PI / 2, [x, z] = polar(a, 1.62), w = mesh(new THREE.SphereGeometry(0.17, 10, 7), glowMat('#ff9a2e', 2.4, 1.0), x, 2.35, z, false); q.add(w); } flame(q, 0, 4.75, 0, 0.9, '#ff8a2a'); steam(q, 0.2, 5.4, 0, 1.5, 6, 3.2);
    const hot = new THREE.MeshStandardMaterial({ color: '#ff7a1a', emissive: '#ff5a0a', emissiveIntensity: 1.2, roughness: 0.4 }), slag = new THREE.MeshStandardMaterial({ color: '#e8b25a', emissive: '#c0701a', emissiveIntensity: 0.6, roughness: 0.6 }), flow = (pts, m, r) => q.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), 20, r, 7), m, 0, 0, 0, false)); flow([[-0.45, 0.75, 1.3], [-0.65, 0.72, 1.75], [-0.85, 0.62, 2.1], [-0.92, 0.45, 2.25]], hot, 0.13); flow([[0.55, 1.2, 1.35], [0.85, 1.15, 1.75], [1.15, 0.9, 2.05], [1.2, 0.5, 2.1]], slag, 0.11); [[-0.95, 2.3, hot], [1.22, 2.12, slag]].forEach(([x, z, m]) => q.add(lathe([[0.36, 0], [0.5, 0.45], [0.44, 0.45], [0.36, 0.38], [0, 0.38]], D, 20).translateX(x).translateY(0.36).translateZ(z), cyl(0.42, 0.42, 0.05, 20, m, x, 0.76, z)));
    sparks(q, -0.92, 0.8, 2.3, { n: 30, h: 0.9, r: 0.6, col: '#ffb347', size: 0.18, spd: 0.9 }); q.add(beam(V3(2.55, 0.3, -0.6), V3(0.75, 4.9, -0.2), 0.08, D), beam(V3(2.55, 0.3, -1.0), V3(0.75, 4.9, -0.6), 0.08, D)); const MT = [['鐵礦', '#a4452e'], ['煤焦', '#34303a'], ['灰石', '#e6e0d4']], cars = MT.map(([n, c]) => { const k = new THREE.Group(); k.add(box(0.55, 0.36, 0.6, STEEL, 0, 0, 0), ico(0.24, M(c), -0.08, 0.26, 0.05), ico(0.2, M(c), 0.12, 0.25, -0.1)); q.add(k); return k; });
    const tm3 = liveTag(q, 0, 6.6, 0, 3.0, '#1f6a72'); liveTag(q, -1.05, 1.5, 2.45, 1.35, '#a8380f')('鐵水', '#a8380f'); liveTag(q, 1.3, 1.5, 2.25, 1.35, '#7a5a1e')('爐渣', '#7a5a1e'); anims.push(t => { cars.forEach((k, j) => { const u = ((motion ? t * 0.12 : 0.4) + j / 3) % 1; k.position.set(lerp(2.55, 0.75, u), lerp(0.55, 5.1, u), lerp(-0.8, -0.4, u)); k.visible = u < 0.97; }); const j = motion ? Math.floor(t / 3) % 3 : 0; tm3(['鐵礦：提供氧化鐵', '煤焦：搶走氧', '灰石：變成爐渣'][j], '#1f6a72'); hot.emissiveIntensity = 1.2 + Math.sin(t * 4 * motion) * 0.25; }); return q;
  }

  /* ---------- 擺放 ---------- */
  const PLACE = [
    { id: 'center', R: 8.6, pos: [0, 0, 0], seed: 11 },
    { id: 'island-01', R: 6.4, pos: [-21, 0, -9], seed: 21 },
    { id: 'island-02', R: 6.4, pos: [21, 0, -9], seed: 22 },
    { id: 'island-03', R: 6.4, pos: [-16, 0, 17], seed: 23 },
    { id: 'island-04', R: 6.4, pos: [16, 0, 17], seed: 24 }
  ];
  const LAND = { center: landTower, 'island-01': landBurn, 'island-02': landRank, 'island-03': landGrab, 'island-04': landFurnace };
  const LAND_ROT = { 'island-01': -0.95, 'island-02': -0.59, 'island-03': -0.6, 'island-04': 0.6 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 3.0, 'island-01': 2.95, 'island-02': 3.0, 'island-03': 2.95, 'island-04': 2.95 };
  const PICKS = { center: ['lantern'], 'island-01': ['lantern', 'sparkler'], 'island-02': ['lantern'], 'island-03': ['lantern', 'coal'], 'island-04': ['lantern'] };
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
      gate(g, ...polar(-2.15, 6.9), faceOut(-2.15)); ob(-2.15, 6.9, 0.9);
      bunting(g, ...polar(1.17, 7.6), ...polar(1.97, 7.6));
      taiko(g, ...polar(2.95, 6.4), faceOut(2.95)); ob(2.95, 6.4, 0.9);
      mortar(g, ...polar(0.3, 6.6), faceOut(0.3) + Math.PI); ob(0.3, 6.6, 0.8);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.3, 6.6), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.85, 7.0), false);
      roundTree(g, ...polar(2.62, 7.3), 0.95); ob(2.62, 7.3, 0.6); tree(g, ...polar(5.5, 7.6), 0.85); tree(g, ...polar(0.55, 7.7), 0.7);
      bench(g, ...polar(5.2, 6.9), faceOut(5.2) + Math.PI);
      crates(g, ...polar(4.75, 7.1));
    }
    if (P.id === 'island-01') { roundTree(g, ...polar(facing + 1.1, P.R * 0.74), 0.95); ob(facing + 1.1, P.R * 0.74, 0.6); mortar(g, ...polar(facing - 2.0, P.R * 0.72), 0); ob(facing - 2.0, P.R * 0.72, 0.8); }
    if (P.id === 'island-02') { gate(g, ...polar(facing + 1.15, P.R * 0.76), faceOut(facing + 1.15)); ob(facing + 1.15, P.R * 0.76, 0.8); pinwheels(g, ...polar(facing - 2.0, P.R * 0.76)); ob(facing - 2.0, P.R * 0.76, 0.9); }
    if (P.id === 'island-03') { taiko(g, ...polar(facing - 1.95, P.R * 0.7), faceOut(facing - 1.95)); ob(facing - 1.95, P.R * 0.7, 0.9); roundTree(g, ...polar(facing + 1.1, P.R * 0.76), 0.9); ob(facing + 1.1, P.R * 0.76, 0.5); }
    if (P.id === 'island-04') { bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); roundTree(g, ...polar(back + 1.2, P.R * 0.76), 0.85); ob(back + 1.2, P.R * 0.76, 0.5); pinwheels(g, ...polar(facing + 1.1, P.R * 0.78)); ob(facing + 1.1, P.R * 0.78, 0.9); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#1f7f9c', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#a3263c') : role === 'merchant' ? '#ff6f91' : col[1], role);
      Object.assign(p.userData, { resId: res.id, islandId: P.id });
      if (role === 'merchant') { const [x, z] = polar(1.57, 5.6); p.position.set(x, SURF, z); p.rotation.y = faceOut(1.57); walkers.push({ p, still: true, talk: 0, wave: 0 }); }
      else if (role === 'mentor' || role === 'keeper') {
        const a = isC ? Math.PI / 2 : facing, d = isC ? 3.6 : Math.max(LAND_R[P.id], 2.2) + 0.9;
        const [x, z] = polar(a + (isC ? 0 : 0.35), d); p.position.set(x, SURF, z); p.rotation.y = faceOut(a); p.scale.setScalar(1.12);
        const badge = emojiSprite(isC ? '🎆' : '🎓', 0.5); badge.position.set(0, 2.05, 0); p.add(badge);
        walkers.push({ p, still: true, talk: 0, wave: 0, mentor: true });
      } else {
        walkers.push({ p, rad: P.R * (isC ? 0.58 : 0.58), dirn: walkerK % 2 ? -1 : 1, ph: r() * 6.28, spd: 0.14 + r() * 0.06, talk: 0, wave: 0, rest: walkerK % 2 === 1 });
        walkerK++;
      }
      g.add(p); peopleGroups.push(p);
    });
    // 撿得到的東西（代幣在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.4) + k * 2.2, d = it === 'lantern' ? P.R * 0.86 : P.R * 0.45;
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

  /* ---------- 橋（紅色木拱橋，掛著燈籠，可以走） ---------- */
  const bridges = [];
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const slats = Math.floor(len / 0.32), archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1, pts = (x, dy) => new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, k) => { const z = (k / 12 - 0.5) * len; return V3(x, archY(z) + dy, z); }));
    for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats), m = box(1.7, 0.1, len / slats - 0.04, M(k % 2 ? '#c98a5a' : '#b97848'), 0, archY(z), z); q.add(m); }
    [-0.88, 0.88].forEach(x => { q.add(mesh(new THREE.TubeGeometry(pts(x, 0.62), 26, 0.06, 7), RED, 0, 0, 0), mesh(new THREE.TubeGeometry(pts(x, 0.3), 26, 0.035, 6), RED, 0, 0, 0), mesh(new THREE.TubeGeometry(pts(x, -0.1), 26, 0.09, 7), RED, 0, 0, 0)); const n = 6; for (let k = 0; k <= n; k++) { const z = (k / n - 0.5) * len, y = archY(z); q.add(cyl(0.07, 0.07, 0.85, 8, RED, x, y + 0.32, z), sph(0.1, GOLDM, x, y + 0.8, z, 8, 6)); if (k % 2) lantern(q, x * 1.16, y + 0.32, z, 0.34, '', k % 4 === 1 ? '#d8343f' : '#f0a52a'); } });
    [-0.6, 0.6].forEach(x => q.add(cyl(0.12, 0.12, 2.6, 8, RED, x, -0.4, 0)));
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
  const legs4 = (g, r, h, mat, foot, P) => P.forEach(([x, z]) => { g.add(cyl(r, r, h, 8, mat, x, h / 2 + 0.03, z)); if (foot) g.add(cyl(r * 1.1, r * 1.1, 0.1, 8, foot, x, 0.05, z)); });
  function lion() {      // 舞獅：大頭、金色流蘇
    const g = new THREE.Group(), c = M('#d8343f'), y = M('#ffc93e'), w = WHITE; const b = sph(0.5, c, 0, 0.78, -0.35, 14, 10); b.scale.set(0.95, 0.85, 1.55); g.add(b); for (let k = 0; k < 4; k++) { const t = mesh(new THREE.TorusGeometry(0.47 - Math.abs(k - 1.5) * 0.05, 0.06, 6, 20), k % 2 ? w : y, 0, 0.78, 0.15 - k * 0.34, false); t.scale.y = 0.88; g.add(t); } legs4(g, 0.13, 0.55, y, w, [[-0.28, 0.2], [0.28, 0.2], [-0.28, -0.85], [0.28, -0.85]]); const tl = sph(0.18, y, 0, 1.15, -1.1, 8, 6); tl.scale.y = 1.5; g.add(tl);
    const h = new THREE.Group(); h.position.set(0, 1.3, 0.55); g.add(h); const hd = sph(0.48, c, 0, 0, 0, 16, 12); hd.scale.set(1.12, 0.95, 0.95); h.add(hd); for (let k = 0; k < 13; k++) { const a = k / 13 * TAU, p = sph(0.14, k % 2 ? w : y, Math.cos(a) * 0.54, Math.sin(a) * 0.48, -0.12, 7, 5); h.add(p); } [-1, 1].forEach(sg => { h.add(sph(0.16, w, sg * 0.23, 0.14, 0.38, 10, 8)); eye(h, sg * 0.23, 0.14, 0.52, 0.07); const br = box(0.26, 0.08, 0.1, y, sg * 0.23, 0.34, 0.4); br.rotation.z = sg * 0.3; h.add(br); }); h.add(sph(0.1, y, 0, -0.02, 0.5, 8, 6), cone(0.09, 0.3, 8, y, 0, 0.56, 0.1)); const jaw = new THREE.Group(); jaw.position.set(0, -0.2, 0.2); const jm = box(0.56, 0.1, 0.4, w, 0, -0.08, 0.14); jaw.add(jm, box(0.4, 0.04, 0.3, c, 0, -0.02, 0.14)); h.add(jaw); g.userData.head = h; g.userData.jaw = jaw; hitBall(g, 1.1, 0.95); return g;
  }
  function cat() {      // 招財貓：一隻手一直招
    const g = new THREE.Group(), w = M('#fffaf0'), o = M('#f09a3e'), r = M('#d8343f'), b = sph(0.42, w, 0, 0.45, 0, 14, 10); b.scale.set(1, 1.1, 0.9); g.add(b, sph(0.14, w, -0.2, 0.08, 0.28, 8, 6), sph(0.14, w, 0.2, 0.08, 0.28, 8, 6)); const h = new THREE.Group(); h.position.set(0, 1.08, 0.04); g.add(h); const hd = sph(0.36, w, 0, 0, 0, 14, 10); hd.scale.x = 1.12; h.add(hd, sph(0.035, r, 0, -0.03, 0.36, 6, 5)); [-1, 1].forEach(sg => { const e = cone(0.13, 0.24, 4, sg > 0 ? o : w, sg * 0.23, 0.36, 0); e.rotation.z = -sg * 0.25; h.add(e); eye(h, sg * 0.14, 0.05, 0.31, 0.045); for (let k = 0; k < 2; k++) h.add(beam(V3(sg * 0.18, -0.05 - k * 0.05, 0.31), V3(sg * 0.44, -0.02 - k * 0.09, 0.26), 0.01, DARK)); }); g.add(cyl(0.3, 0.32, 0.09, 16, r, 0, 0.8, 0.02), sph(0.07, GOLDM, 0, 0.74, 0.32, 8, 6)); const cn = cyl(0.19, 0.19, 0.06, 16, GOLDM, 0.08, 0.42, 0.42); cn.rotation.x = Math.PI / 2; g.add(cn, sph(0.11, w, 0.32, 0.45, 0.28, 8, 6)); const p = new THREE.Group(); p.position.set(-0.36, 0.72, 0.08); p.add(cyl(0.1, 0.12, 0.55, 9, w, 0, 0.27, 0), sph(0.13, w, 0, 0.58, 0.02, 9, 7)); g.add(p); g.userData.paw = p; g.userData.head = h; hitBall(g, 0.8, 0.75); g.scale.setScalar(1.2); return g;
  }
  function rabbit() {
    const g = new THREE.Group(), w = M('#ffffff'), p = M('#ffb3c4'), b = sph(0.32, w, 0, 0.36, -0.08, 12, 9); b.scale.z = 1.2; g.add(b, sph(0.12, w, 0, 0.4, -0.46, 8, 6)); [-1, 1].forEach(sg => { const f = sph(0.12, w, sg * 0.17, 0.08, 0.12, 8, 5); f.scale.z = 1.7; g.add(f); }); const h = new THREE.Group(); h.position.set(0, 0.78, 0.2); g.add(h); h.add(sph(0.25, w, 0, 0, 0, 12, 9), sph(0.035, p, 0, -0.02, 0.25, 6, 5)); g.userData.ears = [-1, 1].map(sg => { const e = new THREE.Group(); e.position.set(sg * 0.1, 0.2, -0.02); const a = sph(0.09, w, 0, 0.26, 0, 9, 7), i = sph(0.05, p, 0, 0.26, 0.05, 8, 6); a.scale.set(0.8, 3.0, 0.6); i.scale.set(0.8, 3.6, 0.5); e.add(a, i); e.rotation.z = -sg * 0.14; h.add(e); eye(h, sg * 0.11, 0.05, 0.215, 0.038); return e; }); g.userData.head = h; hitBall(g, 0.75, 0.6); g.scale.setScalar(1.25); return g;
  }
  function koi() {
    const g = new THREE.Group(), w = M('#fff6ee', { roughness: 0.35 }), r = M('#e8502e', { roughness: 0.35 }), b = sph(0.34, w, 0, 0, 0, 14, 10); b.scale.set(0.78, 0.72, 1.75); g.add(b); [[0, 0.17, 0.3, 0.2], [0.08, 0.17, -0.18, 0.17]].forEach(([x, y, z, s]) => { const p = sph(s, r, x, y, z, 10, 7); p.scale.set(0.95, 0.5, 1.2); g.add(p); }); [-1, 1].forEach(sg => { eye(g, sg * 0.17, 0.08, 0.44, 0.045); const f = sph(0.16, r, sg * 0.32, -0.06, 0.18, 8, 5); f.scale.set(1.2, 0.18, 0.7); f.rotation.y = sg * 0.5; g.add(f); }); const t = new THREE.Group(); t.position.z = -0.55; [-1, 1].forEach(sg => { const f = sph(0.2, r, 0, sg * 0.12, -0.2, 8, 5); f.scale.set(0.2, 0.7, 1.2); f.rotation.x = sg * 0.55; t.add(f); }); g.add(t); g.userData.tail = t; const d = sph(0.17, r, 0, 0.27, -0.05, 8, 5); d.scale.set(0.2, 0.7, 1.3); g.add(d); hitBall(g, 0.85, 0); g.scale.setScalar(1.35); return g;
  }
  function turtle() {
    const g = new THREE.Group(), c = M('#8fbf72'), s = M('#3f7a5a'), sh = sph(0.46, s, 0, 0.24, 0, 16, 10); sh.scale.set(1, 0.78, 1.15); g.add(sh, cyl(0.5, 0.48, 0.1, 18, M('#e3cf94'), 0, 0.2, 0)); spreadPos(18).slice(0, 8).forEach(([x, y, z]) => { const h = cyl(0.1, 0.12, 0.05, 6, M('#69a878'), x * 0.45, 0.24 + y * 0.355, z * 0.51); h.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(x, y, z).normalize()); g.add(h); }); g.userData.fins = [[-0.42, 0.32], [0.42, 0.32], [-0.38, -0.36], [0.38, -0.36]].map(([x, z]) => { const f = sph(0.14, c, x, 0.1, z, 8, 6); f.scale.set(1.2, 0.6, 1.3); g.add(f); return f; }); const h = new THREE.Group(); h.position.set(0, 0.36, 0.62); g.add(h); h.add(sph(0.19, c, 0, 0, 0, 11, 8), sph(0.1, c, 0, -0.1, -0.12, 8, 6)); [-1, 1].forEach(sg => eye(h, sg * 0.1, 0.05, 0.15, 0.032)); g.userData.head = h; hitBall(g, 0.8, 0.4); g.scale.setScalar(1.3); return g;
  }
  function firefly() {
    const g = new THREE.Group(), k = M('#3a3140'), b = sph(0.17, k, 0, 0, 0.05, 10, 8); b.scale.z = 1.5; g.add(b, sph(0.13, M('#e0533e'), 0, 0.02, 0.32, 9, 7)); const tl = mesh(new THREE.SphereGeometry(0.2, 12, 9), glowMat('#e6ff6a', 2.6, 1.0), 0, -0.03, -0.27, false); tl.scale.z = 1.25; const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: '#e6ff7a', transparent: true, opacity: 0.6, depthWrite: false })); hl.position.z = -0.3; hl.scale.set(1.3, 1.3, 1); hl.raycast = () => {}; g.add(tl, hl); [-1, 1].forEach(sg => { eye(g, sg * 0.07, 0.07, 0.42, 0.035); g.add(beam(V3(sg * 0.04, 0.12, 0.36), V3(sg * 0.14, 0.3, 0.5), 0.012, k)); });
    const wing = sg => { const o = new THREE.Group(); o.position.set(sg * 0.07, 0.14, 0.05); const w = sph(0.24, glassM('#fff6e0', 0.6), sg * 0.24, 0, -0.08, 10, 6); w.scale.set(1.2, 0.12, 0.7); w.castShadow = false; o.add(w); g.add(o); return o; }; g.userData.wing = { pl: wing(-1), pr: wing(1) }; g.userData.halo = hl; return g;
  }
  function cow() {
    const g = new THREE.Group(), w = M('#ffffff'), k = M('#2f333c'), p = M('#ffb9c4'), b = sph(0.55, w, 0, 0.98, -0.1, 14, 10); b.scale.set(0.82, 0.82, 1.35); g.add(b); [[0.38, 1.15, 0.05], [-0.4, 1.05, -0.4], [-0.3, 1.25, 0.25], [0.3, 1.2, -0.55]].forEach(([x, y, z]) => { const s = sph(0.2, k, x, y, z, 9, 7); s.scale.set(0.45, 0.9, 1.1); g.add(s); }); legs4(g, 0.11, 0.7, w, k, [[-0.26, 0.38], [0.26, 0.38], [-0.26, -0.55], [0.26, -0.55]]); const h = new THREE.Group(); h.position.set(0, 1.35, 0.68); g.add(h); const hd = sph(0.28, w, 0, 0, 0, 12, 9); hd.scale.z = 1.15; const mz = sph(0.2, p, 0, -0.1, 0.25, 10, 7); mz.scale.set(1.15, 0.8, 0.8); h.add(hd, mz); [-1, 1].forEach(sg => { h.add(sph(0.035, k, sg * 0.08, -0.07, 0.41, 5, 4)); eye(h, sg * 0.14, 0.09, 0.26, 0.038); const e = sph(0.12, k, sg * 0.33, 0.08, -0.03, 8, 6); e.scale.set(1.3, 0.6, 0.5); h.add(e); const n = cone(0.05, 0.18, 6, M('#e9d9b8'), sg * 0.15, 0.3, -0.02); h.add(n); }); g.userData.head = h; steam(g, 0, 1.4, 1.2, 0.5, 2, 0.9); hitBall(g, 1.0, 1.0); return g;
  }
  function sheep() {
    const g = new THREE.Group(), w = M('#fffdf6'), k = M('#4a4450'); for (let j = 0; j < 15; j++) { const [x, y, z] = spreadPos(15)[j]; g.add(sph(0.22, w, x * 0.32, 0.72 + y * 0.26, z * 0.42 - 0.05, 8, 6)); } g.add(sph(0.36, w, 0, 0.72, -0.05, 10, 8)); legs4(g, 0.07, 0.42, k, null, [[-0.18, 0.22], [0.18, 0.22], [-0.18, -0.32], [0.18, -0.32]]); const h = new THREE.Group(); h.position.set(0, 0.95, 0.52); g.add(h); const hd = sph(0.2, k, 0, 0, 0, 11, 8); hd.scale.set(0.85, 1.05, 1.1); h.add(hd, sph(0.17, w, 0, 0.17, -0.03, 8, 6)); [-1, 1].forEach(sg => { h.add(sph(0.045, w, sg * 0.09, 0.03, 0.17, 7, 5)); eye(h, sg * 0.09, 0.03, 0.205, 0.024); const e = sph(0.09, k, sg * 0.22, 0.05, -0.02, 7, 5); e.scale.set(1.4, 0.5, 0.6); h.add(e); }); g.userData.head = h; hitBall(g, 0.8, 0.7); g.scale.setScalar(1.2); return g;
  }
  function crab() {
    const g = new THREE.Group(), c = M('#e8552e'), b = sph(0.36, c, 0, 0.32, 0, 12, 8); b.scale.set(1.3, 0.65, 0.9); g.add(b); g.userData.claws = [-1, 1].map(sg => { const p = new THREE.Group(); p.position.set(sg * 0.45, 0.36, 0.2); p.add(beam(V3(0, 0, 0), V3(sg * 0.2, 0.18, 0.18), 0.06, c)); const a = sph(0.17, c, sg * 0.24, 0.3, 0.24, 9, 7); a.scale.set(0.8, 1.1, 0.6); p.add(a, cone(0.07, 0.24, 6, c, sg * 0.16, 0.5, 0.24), cone(0.06, 0.2, 6, c, sg * 0.33, 0.48, 0.24)); g.add(p); for (let k = 0; k < 3; k++) g.add(beam(V3(sg * 0.36, 0.28, 0.12 - k * 0.17), V3(sg * 0.72, 0.03, 0.2 - k * 0.24), 0.04, c)); g.add(beam(V3(sg * 0.12, 0.45, 0.22), V3(sg * 0.14, 0.64, 0.28), 0.03, c), sph(0.07, WHITE, sg * 0.14, 0.67, 0.28, 7, 5)); eye(g, sg * 0.14, 0.67, 0.33, 0.035); return p; }); hitBall(g, 0.75, 0.4); g.scale.setScalar(1.25); return g;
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
    ['lion', 'center', 3.4 - CF, 0.78], ['dog', 'center', 0.05 - CF, 0.63],
    ['rabbit', 'island-01', Math.PI + 0.2, 0.8], ['turtle', 'island-01', 1.75, 0.76],
    ['cat', 'island-02', Math.PI - 0.12, 0.68], ['crab', 'island-02', 2.1, 0.74],
    ['sheep', 'island-03', Math.PI - 0.1, 0.68], ['cat', 'island-03', 2.0, 0.74],
    ['cow', 'island-04', Math.PI + 0.1, 0.72], ['rabbit', 'island-04', 1.8, 0.74],
    ['koi', 'island-01', Math.PI - 0.5, 1.4], ['koi', 'island-04', Math.PI + 0.5, 1.4], ['koi', 'center', 1.57 - CF, 1.35], ['koi', 'island-02', 0.9, 1.45], ['koi', 'island-03', -1.0, 1.4]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    m = { lion, dog, cat, rabbit, cow, sheep, turtle, crab, koi }[kind]();
    spec.zy = { lion: 2.1, dog: 1.5, cat: 1.7, rabbit: 1.6, cow: 2.0, sheep: 1.5 }[kind] || 1.2;
    if (kind === 'koi') { spec.rr = Math.hypot(cx, cz); spec.ang0 = Math.atan2(cz, cx); }
    m.position.set(cx, SURF, cz);
    addAnimal(kind, m, host, spec);
  });
  // 螢火蟲：三隻一組在天上飛
  const flocks = MOBILE ? 2 : 3;
  for (let f = 0; f < flocks; f++) {
    const g = new THREE.Group(), birds = [];
    for (let k = 0; k < 3; k++) { const b = firefly(); b.scale.setScalar(1.6); const row = Math.ceil(k / 2), side = k === 0 ? 0 : (k % 2 ? -1 : 1); b.position.set(side * row * 2.4, k * 0.7, -row * 1.8); g.add(b); birds.push(b); }
    g.add(sph(1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, -0.8, 6, 4));
    addAnimal('firefly', g, 'sky', { flock: true, birds, rad: 22 + f * 8, y: 9.5 + f * 1.8, spd: 0.07 + f * 0.015, dir: f % 2 ? 1 : -1, night: 'fly', ph: f * 2.1 });
  }

  /* ---------- 天空：雲、天燈、煙火、火星、屋形船、螢火蟲 ---------- */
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
  // 天燈：繞著群島慢慢飄
  const planes = [];
  for (let k = 0; k < (MOBILE ? 5 : 9); k++) { const g = new THREE.Group(); [[0, 0, 0], [-1.7, -1.2, 0.6], [1.5, 1.0, -0.8]].slice(0, k % 3 + 1).forEach(([x, y, z], j) => { const m = glowMat(['#ffb24a', '#ff8f4a', '#ffd06a'][(k + j) % 3], 0.85, 0.4), b = lathe([[0.42, -0.75], [0.62, 0.1], [0.58, 0.55], [0.001, 0.8]], m, 12); b.position.set(x, y, z); g.add(b, cyl(0.43, 0.43, 0.06, 12, DARK, x, y - 0.76, z)); }); g.traverse(o => { o.castShadow = false; o.raycast = () => {}; }); scene.add(g); planes.push({ g, rad: 30 + k * 5.5, y: 10 + (k * 3.7) % 9, ph: k * 1.35, spd: 0.045 - k * 0.002, dir: k % 2 ? 1 : -1 }); }
  // 煙火：顏色來自不同的金屬。晚上最亮，關掉動畫時停在盛開的樣子
  const FWN = MOBILE ? 70 : 130, FWC = ['#ffb800', '#1fd46a', '#ff2f48', '#ffffff', '#8f55ff', '#ff7a1a'], fwDir = spreadPos(FWN);
  for (let k = 0; k < (MOBILE ? 4 : 7); k++) {
    const geo = new THREE.BufferGeometry(), arr = new Float32Array(FWN * 3); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const m = new THREE.PointsMaterial({ map: dotTex, size: 1.4, transparent: true, depthWrite: false, fog: false, toneMapped: false }), p = new THREE.Points(geo, m); p.frustumCulled = false; p.raycast = () => {}; scene.add(p); let shot = -1;
    anims.push(t => {
      const T = motion ? t / 3.4 + k * 0.37 : k + 0.45, n = Math.floor(T), u = T % 1; if (n !== shot) { shot = n; const a = -Math.PI / 2 + (hash1(n * 7 + k) - 0.5) * 3.6, d = 36 + hash1(n * 3 + k * 5) * 26; p.position.set(Math.cos(a) * d, 9 + hash1(n + k * 11) * 14, Math.sin(a) * d); m.color.set(FWC[(n + k) % 6]); p.userData.R = 7 + hash1(n * 5 + k) * 5; }
      const up = u < 0.18, v = up ? 0 : (u - 0.18) / 0.82, R = p.userData.R * (1 - Math.exp(-4 * v)), Y0 = p.position.y;
      for (let i = 0; i < FWN; i++) { const q = up ? 0 : R * (i % 3 ? 1 : 0.6); arr[i * 3] = fwDir[i][0] * q; arr[i * 3 + 1] = up ? -(1 - u / 0.18) * (Y0 + 2) - (i % 12) * 0.12 : fwDir[i][1] * q - v * v * 3.2; arr[i * 3 + 2] = fwDir[i][2] * q; }
      geo.attributes.position.needsUpdate = true; m.opacity = (up ? 0.7 : Math.pow(1 - v, 0.8)) * lerp(0.6, 1, curN); m.size = up ? 0.5 : (1.5 - v * 0.5) * clamp(v * 7, 0.2, 1); m.blending = curN > 0.4 ? THREE.AdditiveBlending : THREE.NormalBlending;
    });
  }
  // 火星：慢慢飄下來
  const RN = MOBILE ? 45 : 90, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(RN * 3), snowCol = new Float32Array(RN * 3), snowV = [];
  for (let k = 0; k < RN; k++) { snowArr.set([(Math.random() - 0.5) * 90, Math.random() * 16, (Math.random() - 0.5) * 90], k * 3); const c = new THREE.Color(['#ff8a4a', '#ffd23e', '#ffb7c8', '#fff3dc', '#ff6a5a'][k % 5]); snowCol.set([c.r, c.g, c.b], k * 3); snowV.push(0.5 + Math.random() * 0.7); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3)); snowGeo.setAttribute('color', new THREE.BufferAttribute(snowCol, 3));
  const snowMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  // 屋形船
  const boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(), c = ['#c62f3a', '#1f6a72', '#8a4fb0'][k], hull = lathe([[0.001, 0], [0.9, 0.05], [1.15, 0.3], [1.3, 0.62], [1.2, 0.62], [0.001, 0.4]], M('#6b3f2a'), 20); hull.scale.x = 1.9; g.add(hull, box(2.6, 0.8, 1.3, glowMat('#ffe2a0', 1.2, 0.12), 0, 0.95, 0), box(3.1, 0.14, 1.8, M(c), 0, 1.42, 0), box(2.3, 0.14, 1.2, M(c), 0, 1.56, 0)); for (let j = 0; j < 5; j++) [-0.92, 0.92].forEach(z => lantern(g, -1.3 + j * 0.65, 1.12, z, 0.3, '', j % 2 ? '#f0a52a' : '#d8343f')); g.traverse(o => { o.castShadow = false; }); scene.add(g); boats.push({ g, rad: 40 + k * 10, ph: k * 2.1, spd: 0.035 - k * 0.006 });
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
    const w = container.clientWidth, h = container.clientHeight, items = [], front = camera.position.z > 24;      // 從正面看時，中央島的牌子放在島的前緣，不擋地標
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
  let bgHex = '#fff1e2';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 1.35, n);
    hemi.color.set('#fffaf2').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#aab0dc'), n);
    hemi.groundColor.set('#dfcabb').lerp(new THREE.Color('#4a3a68'), n);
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
    sea.material.color.set('#ffffff').lerp(new THREE.Color('#ffb8a8'), w * 0.45).lerp(new THREE.Color('#6f6fa6'), n); steamMat.opacity = lerp(0.6, 0.3, n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#0e0a26'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#7fb8e6').lerp(new THREE.Color('#a85a96'), w * 0.75).lerp(new THREE.Color('#1a1146'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#9a86b8'), 0.5).lerp(new THREE.Color('#33265e'), curN); silhouettes.userData.rim.color.copy(cA).lerp(new THREE.Color('#c79ab4'), 0.4).lerp(new THREE.Color('#43326f'), curN);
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
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過雪山與雲海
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
        case 'lion': { m.position.set(a.cx, SURF + (sleep ? 0 : Math.abs(Math.sin(t * 2.4)) * 0.1), a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.4) * 0.5; m.userData.head.rotation.z = sleep ? 0.15 : Math.sin(t * 2.4) * 0.18; m.userData.head.rotation.x = sleep ? 0.35 : Math.sin(t * 4.8) * 0.12; m.userData.jaw.rotation.x = sleep ? 0 : Math.max(0, Math.sin(t * 4.8)) * 0.45; break; }
        case 'cat': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5; m.userData.paw.rotation.x = sleep ? 0.2 : 0.35 + Math.sin(t * 3) * 0.45; m.userData.head.rotation.z = sleep ? 0.2 : Math.sin(t * 1.1) * 0.07; break; }
        case 'rabbit': { const hp = sleep ? 0 : Math.max(0, Math.sin(t * 3.2)) * 0.28; m.position.set(a.cx, SURF + hp, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.35) * 0.7; m.userData.ears.forEach((e, k) => { e.rotation.x = sleep ? -0.8 : -hp * 1.4 + Math.sin(t * 1.7 + k) * 0.08; }); break; }
        case 'dog': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.4; m.userData.tail.rotation.z = sleep ? 0 : Math.sin(t * 16) * 0.5; m.userData.head.rotation.z = sleep ? 0.2 : Math.sin(t * 1.2) * 0.12; m.userData.tongue.scale.z = sleep ? 0.2 : 1 + Math.sin(t * 14) * 0.25; break; }
        case 'cow': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.2) * 0.35; m.userData.head.rotation.x = sleep ? 0.35 : Math.sin(t * 0.8) * 0.1; m.userData.head.rotation.z = sleep ? 0 : Math.sin(t * 2.2) * 0.05; break; }
        case 'sheep': { m.position.set(a.cx, SURF + (sleep ? 0 : Math.max(0, Math.sin(t * 2.6)) * 0.12), a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.5; m.userData.head.rotation.x = sleep ? 0.4 : Math.sin(t * 1.1) * 0.12; break; }
        case 'turtle': { m.position.set(a.cx + (sleep ? 0 : Math.sin(t * 0.15) * 0.4), SURF, a.cz); m.rotation.y = 0.8; m.userData.head.position.z = sleep ? 0.45 : 0.62 + Math.sin(t * 0.6) * 0.05; m.userData.head.rotation.y = sleep ? 0 : Math.sin(t * 0.7) * 0.4; break; }
        case 'crab': { m.position.set(a.cx + (sleep ? 0 : Math.sin(t * 0.9) * 0.45), SURF, a.cz); m.rotation.y = 0.4; m.userData.claws.forEach((c, k) => { c.rotation.z = (k ? 1 : -1) * (sleep ? 0 : Math.max(0, Math.sin(t * 3 + k * 1.5)) * 0.4); }); break; }
        case 'koi': { const ang = a.ang0 + Math.sin(t * 0.22) * 0.25, dr = Math.cos(t * 0.22) >= 0 ? 1 : -1; m.position.set(Math.cos(ang) * a.rr, SEA + 0.3 + (sleep ? 0 : Math.max(0, Math.sin(t * 0.9)) * 0.5), Math.sin(ang) * a.rr); m.rotation.set(sleep ? 0 : Math.cos(t * 0.9) * -0.35, -ang + (dr > 0 ? Math.PI : 0) , 0, 'YXZ'); m.userData.tail.rotation.y = Math.sin(t * 5) * 0.45; break; }
        case 'firefly': {
          const tt = tm * a.spd * a.dir + a.ph; m.position.set(Math.cos(tt) * a.rad, a.y + Math.sin(tt * 3) * 1.1, Math.sin(tt) * a.rad + 3);
          m.rotation.y = -tt + (a.dir > 0 ? Math.PI : 0);
          a.birds.forEach((b, k) => { const f = Math.sin(time * 34 * (motion ? 1 : 0) + k) * 0.5; b.userData.wing.pl.rotation.z = f; b.userData.wing.pr.rotation.z = -f; b.userData.halo.material.opacity = 0.35 + Math.sin(t * 2.2 + k * 1.4) * 0.3; });
          break;
        }
      }
    });

    // 撿得到的東西：上下浮動
    pickups.forEach(o => { if (o.s.visible) { o.s.position.y = o.base + Math.sin(tm * 2.4 + o.ph) * 0.12; o.ring.material.opacity = 0.5 + Math.sin(time * 3 + o.ph) * 0.3; } });
    if ((frames & 63) === 0) hooks.syncPickups && hooks.syncPickups();

    // 天空、天燈、火星、海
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
