// 3D 繡球花園群島（Three.js r160）：花盆小島、地標（玻璃花房、離子大燒杯、石蕊噴水池、彩虹 pH 花廊、滴定高塔）、開花的拱橋、居民、動物、冒險者、大溫室與巨大繡球花遠景、肥皂泡泡與花船、日夜燈光、運鏡、地面漫遊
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
  scene.background = new THREE.Color('#eaf6f4');
  scene.fog = new THREE.Fog('#eaf6f4', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#8fb0cf') }, hor: { value: new THREE.Color('#eaf6f4') } };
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
  /* ---------- 花園小工具 ---------- */
  const V3 = (a, b, c) => new THREE.Vector3(a, b, c);
  const VOLC = new THREE.Vector3(-34, 0, -150);
  const HYD = ['#5b8def', '#e86fa6', '#8f6fe0', '#6fb8f0', '#f29ac2', '#b48cf0'];      // 繡球花的顏色
  const DARK = M('#3b4250'), GOLDM = M('#e8b93a', { roughness: 0.32, metalness: 0.25 }), STEEL = M('#c9d1d8', { metalness: 0.35, roughness: 0.35 }), WHITE = M('#fdfcf8'), STONE = M('#d9d5cc'), WOODM = M('#9a6b43'), LEAF = M('#3f8f56'), LEAF2 = M('#57a866');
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
  const steamMat = new THREE.SpriteMaterial({ map: haloTex('rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, opacity: 0.6 });
  function steam(g, x, y, z, s, n = 4, h = 3) {      // 往上飄的煙
    const a = []; for (let k = 0; k < (MOBILE ? Math.ceil(n / 2) : n); k++) { const p = new THREE.Sprite(steamMat); p.raycast = () => {}; g.add(p); a.push(p); }
    anims.push(t => a.forEach((p, k) => { const u = (t * 0.16 * motion + k / a.length) % 1, r = Math.sin(u * Math.PI) * s * (0.6 + u); p.visible = r > 0.02; p.scale.set(r, r, 1); p.position.set(x + Math.sin(u * 5 + k * 2) * s * 0.25, y + u * h, z + Math.cos(u * 4 + k) * s * 0.15); }));
  }
  // 一顆繡球花：很多四片花瓣的小花，合併成一個幾何體，重複使用
  const headGeo = (() => {
    const pos = [], nor = [], up = V3(0, 0, 1), n = MOBILE ? 28 : 42;
    const push = (g, q, p) => { const h = g.index ? g.toNonIndexed() : g, a = h.attributes.position, b = h.attributes.normal, v = V3(0, 0, 0); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (q) v.applyQuaternion(q).add(p); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(b, i); if (q) v.applyQuaternion(q); nor.push(v.x, v.y, v.z); } };
    push(new THREE.IcosahedronGeometry(0.86, 1), null);
    spreadPos(n).forEach(([x, y, z], k) => { const d = V3(x, y, z), q = new THREE.Quaternion().setFromUnitVectors(up, d), p = d.clone().multiplyScalar(0.93); for (let j = 0; j < 4; j++) { const c = new THREE.PlaneGeometry(0.2, 0.2), a = j * Math.PI / 2 + k; c.rotateX(0.35); c.rotateZ(0); c.translate(0, 0.12, 0.02); c.rotateZ(a); push(c, q, p); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
  })();
  const headMat = c => M(c, { roughness: 0.7, side: THREE.DoubleSide });
  function head(g, r, col, x, y, z) { const m = mesh(headGeo, typeof col === 'string' ? headMat(col) : col, x, y, z); m.scale.set(r, r * 0.86, r); m.rotation.y = x * 3 + z; g.add(m); return m; }
  function bush(g, x, z, s, cols, y0 = SURF) {      // 一叢繡球花
    const q = new THREE.Group(); q.position.set(x, y0, z); q.rotation.y = x * 2 + z; q.scale.setScalar(s); g.add(q); const b = ico(0.72, LEAF, 0, 0.3, 0, 1); b.scale.y = 0.62; q.add(b);
    [[0, 0.78, 0, 0.36], [0.5, 0.55, 0.2, 0.31], [-0.45, 0.58, 0.28, 0.32], [0.12, 0.5, -0.52, 0.31], [-0.35, 0.5, -0.4, 0.28], [0.1, 0.45, 0.6, 0.28]].forEach(([a, h, c, r], k) => head(q, r, cols[k % cols.length], a, h, c)); return q;
  }
  function greenhouse(g, r, h, n) {      // 玻璃圓頂和白色骨架
    const gm = glassM('#dff4ff', 0.22), dome = mesh(new THREE.SphereGeometry(r, 28, 12, 0, TAU, 0, Math.PI / 2), gm, 0, h, 0, false), wall = mesh(new THREE.CylinderGeometry(r, r, h, 28, 1, true), gm, 0, h / 2, 0, false); g.add(dome, wall);
    for (let k = 0; k < n; k++) { const a = k * TAU / n, pts = [V3(Math.cos(a) * r, 0, Math.sin(a) * r)]; for (let j = 0; j <= 8; j++) { const b = j / 8 * Math.PI / 2; pts.push(V3(Math.cos(a) * r * Math.cos(b), h + Math.sin(b) * r, Math.sin(a) * r * Math.cos(b))); } g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, r * 0.022, 5), WHITE, 0, 0, 0)); }
    [[0, h], [0.52, h + r * Math.sin(0.52)], [1.0, h + r * Math.sin(1.0)]].forEach(([b, y]) => { const t = mesh(new THREE.TorusGeometry(r * Math.cos(b), r * 0.02, 5, 40), WHITE, 0, y, 0); t.rotation.x = Math.PI / 2; g.add(t); });
  }
  /* ---------- 遠景：巨大的繡球花、大溫室、層層山丘 ---------- */
  const far = (x, z) => { const g = new THREE.Group(); g.position.set(x, SEA - 0.6, z); g.rotation.y = Math.atan2(-x, -z); return g; };
  const flat = g => { g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); scene.add(g); return g; };
  function farFlower(x, z, s, col) {      // 巨大的繡球花
    const g = far(x, z); g.add(beam(V3(0, 0, 0), V3(0, 11, 0), 1.0, LEAF)); const q = new THREE.Group(); q.position.y = 17; g.add(q); head(q, 11, col, 0, 0, 0); [[-1, 3], [1, 5], [-1, 7]].forEach(([sg, y]) => { const l = sph(5, sg > 0 ? LEAF : LEAF2, sg * 5.4, y, 0, 12, 8); l.scale.set(1.2, 0.16, 0.62); l.rotation.z = sg * 0.45; g.add(l); });
    g.scale.setScalar(s); anims.push(t => { q.rotation.z = Math.sin(t * 0.4 * motion + x) * 0.04; }); return flat(g);
  }
  function farHouse(x, z, s) { const g = far(x, z); g.add(cyl(19, 20, 4, 32, STONE, 0, 2, 0)); const q = new THREE.Group(); q.position.y = 4; g.add(q); greenhouse(q, 17, 9, 14); [[0, 7, 0, 7, 0], [8, 4, 4, 4.5, 1], [-8, 4, 3, 4.6, 2], [3, 4, -9, 4.2, 3], [-6, 4, -7, 4, 4]].forEach(([a, b, c, r, k]) => head(q, r, HYD[k], a, b, c)); g.add(cyl(0.4, 0.6, 5, 8, GOLDM, 0, 32, 0), ball(1.4, '#f2c64a', 0, 35, 0)); g.scale.setScalar(s); return flat(g); }
  farHouse(VOLC.x, VOLC.z, 1.25);
  hiOnly.push(farFlower(72, -122, 1.25, '#e86fa6'), farFlower(-108, -86, 1.1, '#5b8def'), farFlower(128, -46, 1.1, '#8f6fe0'), farFlower(-136, 22, 1.0, '#f29ac2'), farFlower(24, -165, 1.4, '#6fb8f0'), farFlower(-98, 104, 0.95, '#b48cf0'), farHouse(112, 88, 0.8));
  const silMat = new THREE.MeshBasicMaterial({ color: '#a8d0b8', fog: false }), silMat2 = new THREE.MeshBasicMaterial({ color: '#c4dfe0', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes); silhouettes.userData.rim = silMat2;
  [[silMat2, 26, 256, 30], [silMat, 30, 238, 15]].forEach(([m, n, r, h0], j) => { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 10), m, n), o = new THREE.Object3D(); for (let k = 0; k < n; k++) { const a = (k + j * 0.5) / n * TAU; o.position.set(Math.cos(a) * r, SEA - 2, Math.sin(a) * r); o.rotation.y = faceOut(a); o.scale.set(TAU * r / n * (0.9 + hash1(k + 7) * 0.5), h0 * (0.6 + hash1(k + j * 90) * 0.7), 9); o.updateMatrix(); im.setMatrixAt(k, o.matrix); } silhouettes.add(im); });
  hiOnly.push(silhouettes);
  /* ---------- 水面：淡藍色的池水，漂著花瓣 ---------- */
  const seaTex = drawTex(512, 512, (x, w) => {
    x.fillStyle = '#5fb2d6'; x.fillRect(0, 0, w, w); const r = rng(5), wrap = (px, py, f) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) f(px + i * w, py + j * w); };
    for (let k = 0; k < 60; k++) { const a = r() * w, b = r() * w, s = 26 + r() * 50, c = k % 3 ? 'rgba(140,208,230,.35)' : 'rgba(60,150,196,.35)'; wrap(a, b, (p, q) => { x.fillStyle = c; x.beginPath(); x.ellipse(p, q, s, s * 0.45, 0.2, 0, TAU); x.fill(); }); }
    for (let k = 0; k < 26; k++) { const a = r() * w, b = r() * w, s = 10 + r() * 26; wrap(a, b, (p, q) => { x.strokeStyle = 'rgba(235,250,255,.4)'; x.lineWidth = 2; [1, 0.6].forEach(e => { x.beginPath(); x.ellipse(p, q, s * e, s * e * 0.6, 0, 0, TAU); x.stroke(); }); }); }
    for (let k = 0; k < 34; k++) { const a = r() * w, b = r() * w, s = 3 + r() * 3, an = r() * 6; wrap(a, b, (p, q) => { x.fillStyle = HYD[k % 6]; x.beginPath(); x.ellipse(p, q, s, s * 0.6, an, 0, TAU); x.fill(); }); }
  }); seaTex.wrapS = seaTex.wrapT = THREE.RepeatWrapping; seaTex.repeat.set(34, 34); seaTex.anisotropy = 16;
  const seaGeo = new THREE.PlaneGeometry(700, 700, 64, 64);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', map: seaTex, roughness: 0.35 }));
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

  /* ---------- 島的底座：圓形大花盆。上面是草地和石板圖案，邊緣開滿繡球花 ---------- */
  const PH = ['#d7263d', '#e8453c', '#f0692f', '#f58f2a', '#f8b62c', '#f2d43a', '#c5d64a', '#5fb85a', '#3fae8a', '#3a9fb8', '#3f86d0', '#4a68cc', '#5a50c0', '#6a3fb0', '#5a2c94'];      // 廣用指示劑：pH 0～14
  const POT = { 11: ['#8a5ac0', ['#5b8def', '#e86fa6', '#8f6fe0']], 21: ['#3f74b8', ['#5b8def', '#6fb8f0', '#8f6fe0']], 22: ['#c4567f', ['#e86fa6', '#f29ac2', '#5b8def']], 23: ['#7a5cc0', ['#8f6fe0', '#e86fa6', '#6fb8f0', '#f2c64a']], 24: ['#3f9478', ['#f29ac2', '#e86fa6', '#fdfcf8']] };
  function gardenTop(seed, x, w) {
    const c = w / 2, ring = (r, lw, col) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.arc(c, c, r * c, 0, TAU); x.stroke(); };
    x.fillStyle = '#8fca7e'; x.fillRect(0, 0, w, w); const rr = rng(seed); for (let k = 0; k < 1500; k++) { x.fillStyle = k % 2 ? 'rgba(70,140,70,.16)' : 'rgba(210,240,160,.2)'; x.beginPath(); x.arc(rr() * w, rr() * w, 2 + rr() * 9, 0, TAU); x.fill(); }
    x.save(); x.translate(c, c); const plateau = (r, col) => { x.fillStyle = col; x.beginPath(); x.arc(0, 0, c * r, 0, TAU); x.fill(); };
    if (seed === 11) { plateau(0.52, '#efe9f6'); for (let k = 0; k < 16; k++) { x.save(); x.rotate(k * TAU / 16); x.fillStyle = HYD[k % 3]; x.globalAlpha = 0.55; x.beginPath(); x.ellipse(0, -c * 0.4, c * 0.055, c * 0.11, 0, 0, TAU); x.fill(); x.restore(); } x.globalAlpha = 1; }
    if (seed === 21) { plateau(0.52, '#dcebf8'); for (let k = 0; k < 14; k++) { const a = k * TAU / 14, px = Math.cos(a) * c * 0.75, py = Math.sin(a) * c * 0.75; x.fillStyle = k % 2 ? 'rgba(47,111,208,.75)' : 'rgba(214,64,47,.7)'; x.beginPath(); x.arc(px, py, c * 0.055, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.font = `900 ${c * 0.1}px ${TF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k % 2 ? '－' : '＋', px, py + 2); } }
    if (seed === 22) { [['#f6c2c9', Math.PI / 2], ['#bcd4f4', -Math.PI / 2]].forEach(([col, a]) => { x.fillStyle = col; x.beginPath(); x.arc(0, 0, c * 0.52, a, a + Math.PI); x.fill(); }); x.strokeStyle = '#fff'; x.lineWidth = w * 0.012; x.beginPath(); x.moveTo(0, -c * 0.52); x.lineTo(0, c * 0.52); x.stroke(); }
    if (seed === 23) { for (let k = 0; k < 15; k++) { x.save(); x.globalAlpha = 0.6; x.fillStyle = PH[k]; x.beginPath(); x.arc(0, 0, c * 0.86, k * TAU / 15, (k + 1) * TAU / 15); x.arc(0, 0, c * 0.7, (k + 1) * TAU / 15, k * TAU / 15, true); x.fill(); x.restore(); } plateau(0.52, '#ece7f6'); }
    if (seed === 24) { plateau(0.52, '#fdeaf1'); [0.42, 0.32, 0.2].forEach((r, k) => { x.strokeStyle = ['#f7c6d8', '#f19cbd', '#e86fa6'][k]; x.lineWidth = w * 0.012; x.beginPath(); x.arc(0, 0, c * r, 0, TAU); x.stroke(); }); for (let k = 0; k < 12; k++) { x.save(); x.rotate(k * TAU / 12); x.translate(0, -c * 0.76); x.fillStyle = 'rgba(232,111,166,.6)'; x.beginPath(); x.moveTo(0, -c * 0.06); x.quadraticCurveTo(c * 0.05, c * 0.02, 0, c * 0.04); x.quadraticCurveTo(-c * 0.05, c * 0.02, 0, -c * 0.06); x.fill(); x.restore(); } }
    x.restore(); ring(0.52, w * 0.008, '#ffffff'); ring(0.972, w * 0.055, '#f3efe6');
  }
  function buildIsland(R, seed, lushSide, facing, round) {
    const g = new THREE.Group(), r = rng(seed), RR = R * 1.04, [c1, cols] = POT[seed];
    const top = mesh(new THREE.CircleGeometry(RR, 64), new THREE.MeshStandardMaterial({ map: drawTex(1024, 1024, (x, w) => gardenTop(seed, x, w)), roughness: 0.85 }), 0, SURF, 0, false); top.rotation.x = -Math.PI / 2; g.add(top);
    const pm = M(c1, { roughness: 0.55, flatShading: false }); g.add(lathe([[RR * 0.8, -3], [RR * 0.97, -0.62], [RR * 1.0, -0.5]], pm, 64), lathe([[RR * 0.99, -0.62], [RR * 1.07, -0.6], [RR * 1.09, -0.45], [RR * 1.09, SURF - 0.06], [RR * 1.06, SURF + 0.05], [RR * 0.99, SURF + 0.03]], M('#f3efe6', { roughness: 0.6, flatShading: false }), 64));
    // 花盆邊緣的繡球花；橋和碼頭的位置空出來
    const skip = round ? PLACE.slice(1).map(Q => Math.atan2(Q.pos[2], Q.pos[0])) : [facing, facing + Math.PI], n = Math.round(R * 5.2), spots = [];
    for (let k = 0; k < n; k++) { const a = k / n * TAU; if (skip.some(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * RR < 1.35)) continue; spots.push(a); }
    const o = new THREE.Object3D(), c = new THREE.Color(), im = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, flatShading: true, side: THREE.DoubleSide }), spots.length), lf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.42, 1), LEAF, spots.length);
    spots.forEach((a, k) => { const s = 0.33 + r() * 0.13, [x, z] = polar(a, RR * 1.03); o.position.set(x, SURF + 0.12 + s * 0.45, z); o.rotation.set(0, r() * 6, 0); o.scale.set(s, s * 0.9, s); o.updateMatrix(); im.setMatrixAt(k, o.matrix); im.setColorAt(k, c.set(cols[Math.floor(r() * cols.length)])); o.position.y = SURF; o.scale.set(1, 0.6, 1); o.updateMatrix(); lf.setMatrixAt(k, o.matrix); }); lf.castShadow = true; im.raycast = lf.raycast = () => {}; g.add(im, lf);
    const foamM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }), f = mesh(new THREE.RingGeometry(RR * 0.99, RR * 1.08, 40), foamM, 0, SEA + 0.4, 0, false); f.rotation.x = -Math.PI / 2; g.add(f); foams.push({ m: f, ph: r() * 6 });
    for (let k = 0; k < 12; k++) { const [x, z] = polar(k * TAU / 12 + 0.13, R * 0.95), l = sph(0.09, glowMat(['#ffe9a0', '#ffd0e4', '#cfe4ff'][k % 3], 2.2, 0.15), x, SURF + 0.09, z, 7, 5); l.castShadow = false; g.add(l); }
    for (let k = 0; k < 16; k++) { const [x, z] = polar(lushSide + (r() - 0.5) * 2.2, R * (0.62 + r() * 0.26)), p = mesh(new THREE.CircleGeometry(0.09, 5), M(cols[k % cols.length]), x, SURF + 0.02, z, false); p.rotation.x = -Math.PI / 2; g.add(p); }      // 落花
    return { g, r };
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#f3efe6'), s2 = M('#e2dccf');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = cyl(0.33, 0.33, 0.05, 16, k % 2 ? s1 : s2, x, SURF + 0.025, z); s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = box(0.5, 0.05, 0.5, s1, x, SURF + 0.03, z); s.rotation.y = -facing; s.castShadow = false; g.add(s); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#fdfcf8'), n = 7, rr = R * 0.88;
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
  function wateringCan(g, x, z, rot) {     // 澆花器：一直滴水
    const q = grp(x, z, rot), m = M('#4f9fd0', { roughness: 0.35 }); g.add(q); bush(q, 0.95, 0, 0.62, ['#5b8def', '#8f6fe0'], 0); const c = new THREE.Group(); c.position.set(-0.45, 1.35, 0); c.rotation.z = -0.5; q.add(c); c.add(cyl(0.34, 0.38, 0.6, 18, m, 0, 0, 0), beam(V3(0.3, -0.12, 0), V3(0.85, 0.34, 0), 0.06, m), cyl(0.17, 0.08, 0.14, 12, m, 0.9, 0.38, 0)); const h = mesh(new THREE.TorusGeometry(0.28, 0.045, 7, 18, Math.PI * 1.15), m, -0.32, 0.05, 0); h.rotation.z = 1.4; c.add(h); q.add(cyl(0.06, 0.09, 1.1, 8, WOODM, -0.5, 0.55, 0)); const ds = Array.from({ length: 8 }, (_, k) => { const d = sph(0.045, M('#8fd4ff'), 0, 0, 0, 7, 5); d.castShadow = false; q.add(d); return d; }); anims.push(t => ds.forEach((d, k) => { const u = (t * 0.9 * motion + k / 8) % 1; d.position.set(0.52 + u * 0.4 + (k % 3) * 0.06, 1.25 - u * u * 0.75, ((k % 4) - 1.5) * 0.09); }));
  }
  function bench(g, x, z, rot) {
    const q = grp(x, z, rot), w = M('#6f9fd8');
    q.add(box(1, 0.08, 0.36, w, 0, 0.38, 0)); q.add(box(1, 0.3, 0.06, w, 0, 0.6, -0.16));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {       // 疊起來的花盆
    const pot = (dx, y, dz, s, c) => { const p = lathe([[0.001, 0], [0.26, 0], [0.36, 0.46], [0.42, 0.46], [0.42, 0.6], [0.34, 0.6], [0.32, 0.5], [0.001, 0.5]], M(c), 18); p.position.set(x + dx, SURF + y, z + dz); p.scale.setScalar(s); g.add(p); };
    pot(-0.42, 0, 0, 1, '#d0805a'); pot(0.42, 0, 0.08, 1, '#e8a07a'); pot(-0.42, 0.42, 0, 0.92, '#e8a07a'); head(g, 0.36, '#f29ac2', x + 0.42, SURF + 0.82, z + 0.08); head(g, 0.3, '#5b8def', x - 0.42, SURF + 1.12, z);
  }
  function signpost(g, x, z, rot, col) {
    const q = grp(x, z, rot);
    q.add(cyl(0.05, 0.05, 1.2, 6, M('#6b4a2f'), 0, 0.6, 0));
    q.add(box(0.9, 0.36, 0.06, M(col), 0, 1.0, 0.04));
    g.add(q);
  }
  function lamp(g, x, z, withLight) {      // 白色花園燈
    g.add(cyl(0.05, 0.08, 2.0, 8, WHITE, x, SURF + 1.0, z), cyl(0.12, 0.05, 0.12, 10, WHITE, x, SURF + 2.02, z), sph(0.21, glowMat('#ffe9b0', 2.4, 0.25), x, SURF + 2.24, z, 12, 9)); head(g, 0.2, HYD[Math.abs(Math.round(x * 3)) % 6], x, SURF + 1.45, z + 0.1);
    if (withLight && pointLights.length < 4) { const pl = new THREE.PointLight('#ffe0a8', 0, 16, 1.6); pl.position.set(x, SURF + 2.1, z); g.add(pl); pointLights.push(pl); }
  }
  function tree(g, x, z, s) {      // 修剪成球形的樹
    const q = grp(x, z, x * 3); q.scale.setScalar(s); q.add(cyl(0.08, 0.11, 1.9, 7, WOODM, 0, 0.95, 0), ico(0.62, LEAF, 0, 0.95, 0, 2), ico(0.46, LEAF2, 0, 1.75, 0, 2), ico(0.3, LEAF, 0, 2.35, 0, 1)); g.add(q);
  }
  function roundTree(g, x, z, s) {      // 開滿花的小樹
    const q = grp(x, z, x); q.scale.setScalar(s); q.add(cyl(0.1, 0.16, 1.2, 7, WOODM, 0, 0.6, 0), ico(0.72, LEAF2, 0, 1.75, 0, 1)); [[0, 2.35, 0, 0.42], [0.62, 1.9, 0.2, 0.38], [-0.6, 1.95, -0.1, 0.4], [0.15, 1.75, 0.66, 0.38], [-0.1, 1.8, -0.66, 0.38], [-0.5, 1.5, 0.45, 0.32], [0.52, 1.45, -0.4, 0.32]].forEach(([a, b, c, r], k) => head(q, r, k % 3 ? '#f29ac2' : '#e86fa6', a, b, c)); g.add(q);
  }
  function arch(g, x, z, rot) {     // 繡球花拱門
    const q = grp(x, z, rot); [-0.22, 0.22].forEach(dz => { const p = Array.from({ length: 13 }, (_, k) => { const a = k / 12 * Math.PI; return V3(Math.cos(a) * 1.05, 1.35 + Math.sin(a) * 1.0, dz); }); q.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(1.05, 0, dz), ...p, V3(-1.05, 0, dz)]), 34, 0.045, 6), WHITE, 0, 0, 0)); }); for (let k = 0; k < 13; k++) { const a = k / 12 * Math.PI; head(q, 0.25 + (k % 3) * 0.04, HYD[k % 6], Math.cos(a) * 1.08, 1.35 + Math.sin(a) * 1.03, (k % 2 - 0.5) * 0.2); } [0.35, 0.85].forEach((y, k) => [-1, 1].forEach(sg => head(q, 0.24, HYD[(k * 2 + (sg > 0 ? 1 : 0)) % 6], sg * 1.06, y, 0))); g.add(q); return q;
  }
  function tubes(g, x, z, rot) {      // 五支試管：紅、黃、綠、藍、紫
    const q = grp(x, z, rot); q.add(box(2.2, 0.1, 0.5, WOODM, 0, 0.05, 0), box(2.2, 0.08, 0.5, WOODM, 0, 0.72, 0)); [-1.05, 1.05].forEach(px => q.add(box(0.08, 0.75, 0.5, WOODM, px, 0.4, 0))); [PH[1], PH[5], PH[7], PH[10], PH[13]].forEach((c, k) => { const px = (k - 2) * 0.4, l = cyl(0.115, 0.115, 0.62, 12, M(c, { transparent: true, opacity: 0.88, roughness: 0.2 }), px, 0.5, 0), t = cyl(0.14, 0.14, 1.1, 12, glassM('#eaf6ff', 0.3), px, 0.7, 0); l.castShadow = t.castShadow = false; q.add(l, t); }); g.add(q);
  }
  function fountain(g, x, z) {      // 小噴泉
    const q = grp(x, z, 0); g.add(q); q.add(lathe([[0.85, 0], [0.95, 0.3], [0.88, 0.32], [0.8, 0.12], [0.001, 0.1]], STONE, 26), cyl(0.12, 0.2, 0.9, 12, STONE, 0, 0.5, 0), lathe([[0.001, 0.86], [0.42, 1.0], [0.44, 1.06], [0.001, 0.98]], STONE, 22)); const w = cyl(0.84, 0.84, 0.04, 26, M('#8fd4f4', { transparent: true, opacity: 0.8 }), 0, 0.24, 0); w.castShadow = false; q.add(w); sparks(q, 0, 1.0, 0, { n: 60, h: 0.7, r: 0.75, col: '#dff6ff', size: 0.16, spd: 0.8 });
  }
  function cottage(g, x, z, rot, wall, roofC) {     // 園丁小屋
    const q = grp(x, z, rot); q.add(box(1.5, 1.05, 1.3, WHITE, 0, 0.52, 0)); const rf = cyl(0.001, 1.28, 0.95, 4, M(roofC), 0, 1.5, 0); rf.rotation.y = Math.PI / 4; q.add(rf, box(0.42, 0.74, 0.06, M(roofC), -0.32, 0.37, 0.66), sph(0.035, GOLDM, -0.18, 0.38, 0.71, 6, 5), box(0.42, 0.4, 0.06, glowMat('#ffe9a8', 2.0, 0.12), 0.36, 0.66, 0.66), box(0.56, 0.14, 0.2, WOODM, 0.36, 0.38, 0.74)); [0.18, 0.36, 0.54].forEach((px, k) => head(q, 0.12, HYD[k], px, 0.52, 0.76)); [[-0.85, 0.5], [0.88, 0.4]].forEach(([px, pz], k) => bush(q, px, pz, 0.42, [HYD[k * 2], HYD[k * 2 + 1]], 0)); g.add(q); return q;
  }
  function bunting(g, x1, z1, x2, z2) {
    g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x1, SURF + 1.35, z1)); g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x2, SURF + 1.35, z2));
    const cols = HYD;
    for (let k = 1; k <= 11; k++) {
      const t = k / 12, x = lerp(x1, x2, t), z = lerp(z1, z2, t), y = SURF + 2.6 - Math.sin(t * Math.PI) * 0.5;
      const f = cone(0.13, 0.32, 3, M(cols[k % 6], { side: THREE.DoubleSide }), x, y - 0.15, z); f.rotation.x = Math.PI; g.add(f);
      if (k % 2) g.add(sph(0.06, glowMat('#fff2b0', 2.4, 0.15), x, y + 0.02, z, 6, 4));
    }
  }
  function stall(g, x, z, rot, k) {
    const q = grp(x, z, rot);
    q.add(box(1.4, 0.75, 0.65, M('#9a6b3f'), 0, 0.37, 0));
    [-0.65, 0.65].forEach(px => q.add(box(0.07, 1.5, 0.07, M('#6b4a2f'), px, 0.75, -0.28)));
    const aw = box(1.6, 0.08, 1.0, M(k ? '#5b8def' : '#e86fa6'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
    for (let j = 0; j < 4; j++) q.add(sph(0.08, glowMat(['#ff6f91', '#ffd84a', '#7ad0ff', '#9bff8a'][j], 2.2, 0.2), -0.55 + j * 0.37, 1.4, 0.38, 6, 5));
    for (let j = 0; j < 4; j++) q.add(j % 2 ? cyl(0.06, 0.06, 0.2, 8, M(['#c4413a', '#1f3b4d'][j >> 1]), -0.45 + j * 0.3, 0.85, 0.05) : sph(0.1, M(['#ffd84a', '#ff9a5a'][j >> 1]), -0.45 + j * 0.3, 0.82, 0.05, 6, 5));
    g.add(q);
  }
  function dock(g, R, a) {         // 碼頭＋小船
    const q = grp(...polar(a, R * 0.92), faceOut(a));
    q.position.y = SURF - 0.15;
    for (let k = 0; k < 7; k++) q.add(box(1.2, 0.08, 0.36, M(k % 2 ? '#e2c49c' : '#d6b488'), 0, 0, k * 0.4 + 0.2));
    [[-0.55, 0.4], [0.55, 0.4], [-0.55, 2.6], [0.55, 2.6]].forEach(([px, pz]) => q.add(cyl(0.07, 0.07, 1.8, 6, M('#5a3a22'), px, -0.6, pz)));
    const boat = new THREE.Group(); boat.position.set(1.3, SEA - SURF + 0.3, 2.0);
    boat.add(box(0.8, 0.3, 1.8, M('#8f6fe0'), 0, 0, 0)); boat.add(box(0.66, 0.06, 1.6, M('#d9b58a'), 0, 0.16, 0));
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
  function stage(q, r, c1, c2) { q.add(cyl(r, r + 0.1, 0.3, 40, M(c1), 0, 0.15, 0), cyl(r - 0.2, r - 0.2, 0.08, 40, M(c2), 0, 0.33, 0)); }
  const ionTex = {};
  function ion(g, s, plus, r) {      // 帶電的離子球，正面有＋或－
    const b = ball(r, plus ? '#e0503f' : '#2f7be0', 0, 0, 0, 16), k = s; ionTex[k] = ionTex[k] || new THREE.SpriteMaterial({ map: drawTex(128, 128, x => { x.clearRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.font = `900 ${s.length > 2 ? 52 : 62}px ${TF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 64, 68); }), transparent: true, depthWrite: false, depthTest: false }); const p = new THREE.Sprite(ionTex[k]); p.scale.set(r * 2, r * 2, 1); p.raycast = () => {}; b.add(p); g.add(b); return b;
  }
  function landTower() {       // 中央：玻璃花房
    const q = grp(0, 0, 0); q.add(cyl(2.8, 2.95, 0.4, 40, STONE, 0, 0.2, 0), cyl(2.3, 2.3, 2.2, 32, WHITE, 0, 1.4, 0), cyl(2.62, 2.62, 0.18, 36, STONE, 0, 2.58, 0));
    C.islands.forEach(isl => {      // 四面發光面板：拿到島章會亮
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]), m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true }), f = new THREE.Group(); f.position.set(Math.cos(a) * 2.32, 1.45, Math.sin(a) * 2.32); f.rotation.y = faceOut(a); q.add(f); f.add(box(1.36, 1.86, 0.2, GOLDM, 0, 0, 0), box(1.12, 1.62, 0.26, m, 0, 0, 0.02)); towerPanels[isl.id] = m;
    });
    const h = new THREE.Group(); h.position.y = 2.66; q.add(h); greenhouse(h, 2.35, 1.5, 12); const p = new THREE.Group(); h.add(p); p.add(cyl(0.5, 0.7, 0.7, 16, M('#d0805a'), 0, 0.35, 0), cyl(0.1, 0.14, 1.4, 8, LEAF, 0, 1.2, 0)); head(p, 1.15, '#8f6fe0', 0, 2.55, 0); [[1.25, 0.85, 0], [-1.2, 0.8, 0.3], [0.2, 0.7, 1.35], [0, 0.75, -1.35], [0.95, 0.6, 1.0], [-0.95, 0.6, -0.95]].forEach(([a, b, c], k) => head(p, 0.58, ['#5b8def', '#e86fa6', '#6fb8f0', '#f29ac2', '#e86fa6', '#5b8def'][k], a, b, c)); for (let k = 0; k < 10; k++) { const [a, c] = polar(k * TAU / 10, 1.6); p.add(ico(0.45, LEAF, a, 0.25, c, 1)); } anims.push(t => { p.rotation.y = t * 0.1 * motion; });
    q.add(cyl(0.07, 0.14, 0.9, 10, GOLDM, 0, 6.85, 0)); const top = sph(0.32, glowMat('#ffe27a', 2.4, 0.6), 0, 7.5, 0, 16, 12); q.add(top); for (let k = 0; k < 16; k++) { const [a, c] = polar(k * TAU / 16, 2.52); if (k % 2) head(q, 0.27, HYD[(k >> 1) % 6], a, 2.86, c); } return q;
  }
  function landIon() {       // 3-1 離子大燒杯：通電後陽離子往負極、陰離子往正極，燈泡發亮
    const q = grp(0, 0, 0); stage(q, 2.85, '#1f5f9e', '#e4eff9'); const wm = new THREE.MeshStandardMaterial({ color: '#7cc8f0', transparent: true, opacity: 0.32, roughness: 0.15, depthWrite: false }), w = cyl(1.92, 1.92, 2.3, 36, wm, 0, 1.6, 0), gl = mesh(new THREE.CylinderGeometry(2.0, 2.0, 3.0, 36, 1, true), glassM('#e6f6ff', 0.25), 0, 1.92, 0, false); w.castShadow = false; q.add(w, gl); [0.42, 3.42].forEach(y => { const t = mesh(new THREE.TorusGeometry(2.0, 0.05, 6, 44), WHITE, 0, y, 0); t.rotation.x = Math.PI / 2; q.add(t); });
    [-1.25, 1.25].forEach(x => q.add(cyl(0.15, 0.15, 3.1, 14, DARK, x, 2.5, 0))); const wire = (pts, col) => q.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), 26, 0.05, 6), M(col), 0, 0, 0)); wire([[-1.25, 4.0, 0], [-1.6, 4.6, 0], [-1.1, 5.0, 0], [-0.4, 4.85, 0]], '#2f7be0'); wire([[1.25, 4.0, 0], [1.7, 4.4, 0], [1.75, 4.8, 0], [1.6, 4.95, 0]], '#e0503f'); q.add(box(3.6, 0.1, 0.5, WOODM, 0, 4.3, -0.25));
    const bt = new THREE.Group(); bt.position.set(0.85, 4.62, -0.1); [[0.3, 0.9, '#3b4250', -0.1], [0.3, 0.42, '#e8792c', 0.5]].forEach(([r, l, c, x]) => { const m = cyl(r, r, l, 18, M(c), x, 0, 0); m.rotation.z = Math.PI / 2; bt.add(m); }); const nb = cyl(0.1, 0.1, 0.14, 10, STEEL, 0.76, 0, 0); nb.rotation.z = Math.PI / 2; bt.add(nb); q.add(bt); wire([[0.3, 4.62, -0.1], [0.05, 4.65, 0], [-0.15, 4.75, 0]], '#2f7be0');
    const bm = new THREE.MeshStandardMaterial({ color: '#fff6c8', emissive: '#ffd43b', emissiveIntensity: 0, transparent: true, opacity: 0.88, roughness: 0.2 }), hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: '#ffe27a', transparent: true, opacity: 0.6, depthWrite: false })); q.add(cyl(0.22, 0.26, 0.4, 14, STEEL, -0.3, 4.75, 0), mesh(new THREE.SphereGeometry(0.46, 20, 14), bm, -0.3, 5.32, 0)); hl.position.set(-0.3, 5.32, 0); hl.raycast = () => {}; q.add(hl);
    const ions = []; for (let k = 0; k < 14; k++) { const pl = k % 2 === 0; ions.push({ b: ion(q, pl ? 'Na⁺' : 'Cl⁻', pl, 0.235), pl, k }); } const bub = Array.from({ length: 12 }, () => { const b = sph(0.06, WHITE, 0, 0, 0, 7, 5); b.castShadow = false; q.add(b); return b; }); tag(q, '－', -1.95, 3.95, 0, 0.7, '#1f5fa8'); tag(q, '＋', 2.05, 3.95, 0, 0.7, '#b3261e'); const tg = liveTag(q, 0, 6.35, 0, 3.1, '#1f5f9e');
    anims.push(t => { const u = motion ? t % 14 : 9, on = u > 5, f = ease(clamp((u - 5) / 2.6, 0, 1)) * (1 - ease(clamp((u - 13) / 1, 0, 1))); ions.forEach(({ b, pl, k }) => { const a = k * 1.7 + Math.sin(t * 0.35 * motion + k) * 1.4, r = 0.45 + hash1(k) * 0.95, x0 = Math.cos(a) * r, z0 = Math.sin(a) * r * 0.95, y0 = 0.85 + hash1(k + 20) * 1.55 + Math.sin(t * 0.9 * motion + k * 2) * 0.12, j = k >> 1, a1 = (j / 7) * TAU, x1 = (pl ? -1.25 : 1.25) + Math.cos(a1) * 0.42, z1 = Math.sin(a1) * 0.42; b.position.set(lerp(x0, x1, f), lerp(y0, 0.8 + j * 0.25, f), lerp(z0, z1, f)); }); bub.forEach((b, k) => { const v = (t * 0.6 * motion + k / 12) % 1; b.visible = f > 0.6; b.position.set((k % 2 ? 1.25 : -1.25) + Math.cos(k * 2.4) * 0.24, 0.9 + v * 1.8, Math.sin(k * 2.4) * 0.24); }); bm.emissiveIntensity = 1.6 * f; hl.scale.setScalar(0.01 + 2.6 * f); tg(on ? '通電：燈泡亮了' : '還沒通電：自由移動', on ? '#8a6100' : '#1f5f9e'); }); return q;
  }
  function landLitmus() {        // 3-2 石蕊噴水池：酸讓藍色試紙變紅，鹼讓紅色試紙變藍
    const q = grp(0, 0, 0); stage(q, 2.9, '#b0305f', '#fbe9f0'); const RC = '#e2574c', BC = '#4a78d6'; q.add(box(0.16, 0.7, 2.2, STONE, 0, 0.7, 0.35)); [-1, 1].forEach(sg => { const p = new THREE.Group(); p.position.set(sg * 1.35, 0.37, 0.35); q.add(p); p.add(lathe([[1.02, 0], [1.14, 0.62], [1.04, 0.66], [0.94, 0.12], [0.001, 0.1]], STONE, 32)); const w = cyl(1.02, 0.98, 0.06, 32, M(sg < 0 ? '#ffe9b0' : '#d6e6ff', { transparent: true, opacity: 0.85, roughness: 0.15 }), 0, 0.5, 0); w.castShadow = false; p.add(w); });
    [-1, 1].forEach(sg => { const b = new THREE.Group(); b.position.set(sg * 1.35, 0.37, -1.45); q.add(b); const gl = lathe([[0.001, 0], [0.62, 0], [0.68, 0.12], [0.68, 1.5], [0.3, 1.95], [0.3, 2.35], [0.38, 2.42]], glassM('#eaf6ff', 0.4), 24), lq = cyl(0.6, 0.6, 1.15, 24, M(sg < 0 ? '#ffd36a' : '#8fb8ff', { transparent: true, opacity: 0.8, roughness: 0.2 }), 0, 0.65, 0); gl.castShadow = lq.castShadow = false; b.add(lq, gl, cyl(0.26, 0.3, 0.3, 16, DARK, 0, 2.5, 0)); const pl = plate(b, 0.95, 0.62, drawTex(190, 124, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 190, 124); x.fillStyle = sg < 0 ? '#b3261e' : '#1f5fa8'; x.fillRect(0, 0, 190, 12); x.fillRect(0, 112, 190, 12); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 46px ${TF}`; x.fillText(sg < 0 ? '鹽酸' : '氫氧化鈉', 95, 44, 176); x.font = `800 34px ${TF}`; x.fillText(sg < 0 ? 'HCl' : 'NaOH', 95, 88); }), 0, 0.85, 0.7); b.add(pl); const p2 = pl.clone(); p2.rotation.y = Math.PI; p2.position.z = -0.7; b.add(p2); });
    [-2.55, 2.55].forEach(x => q.add(cyl(0.08, 0.1, 4.1, 10, WOODM, x, 2.4, 0.35))); q.add(box(5.4, 0.14, 0.16, WOODM, 0, 4.45, 0.35)); const st = [-1, 1].map(sg => { const s = new THREE.Group(); s.position.set(sg * 1.35, 2.6, 0.35); q.add(s); const c0 = sg < 0 ? BC : RC, c1 = sg < 0 ? RC : BC, wet = box(0.76, 0.85, 0.075, M(c1), 0, -0.88, 0); s.add(box(0.74, 1.75, 0.06, M(c0), 0, 0.42, 0), box(0.74, 0.86, 0.06, M(c0), 0, -0.88, 0), wet, box(0.5, 0.16, 0.16, DARK, 0, 1.32, 0)); const ln = cyl(0.02, 0.02, 1, 5, WHITE, 0, 1, 0); q.add(ln); return { s, wet, ln, x: sg * 1.35 }; });
    sparks(q, 0, 1.0, 0.35, { n: 60, h: 1.7, r: 0.75, col: '#dff6ff', size: 0.18, spd: 0.7 }); const t1 = liveTag(q, -1.4, 5.0, 0.35, 2.45, '#b3261e'), t2 = liveTag(q, 1.4, 5.0, 0.35, 2.45, '#1f5fa8'); const tg = liveTag(q, 0, 5.75, 0.35, 2.7, '#b0305f');
    anims.push(t => { const u = motion ? (t % 9) / 9 : 0.75, dn = ease(clamp((u - 0.12) / 0.2, 0, 1)) * (1 - ease(clamp((u - 0.45) / 0.18, 0, 1))), w = clamp((u - 0.33) / 0.1, 0, 1) * (u > 0.97 ? 0 : 1); st.forEach(e => { e.s.position.y = 2.75 - dn * 0.95; e.wet.scale.y = Math.max(0.001, w); e.wet.position.y = -1.305 + 0.425 * w; const y0 = e.s.position.y + 1.4; e.ln.scale.y = Math.max(0.01, 4.4 - y0); e.ln.position.set(e.x, (4.4 + y0) / 2, 0.35); }); tg('石蕊試紙測酸鹼', '#b0305f'); t1(w > 0.9 ? '酸：藍色變紅色' : '藍色石蕊試紙', w > 0.9 ? '#b3261e' : '#2f58ae'); t2(w > 0.9 ? '鹼：紅色變藍色' : '紅色石蕊試紙', w > 0.9 ? '#1f5fa8' : '#b3403a'); }); return q;
  }
  function landPh() {      // 3-3 彩虹 pH 花廊：15 個花盆，中間的錐形瓶輪流裝不同的液體
    const q = grp(0, 0, 0); stage(q, 2.9, '#5b3f9e', '#efeaf8'); const pots = PH.map((c, k) => { const a = Math.PI * (1.06 - k / 14 * 1.12), x = Math.cos(a) * 2.42, z = 0.75 - Math.sin(a) * 1.85, h = 0.55 + Math.sin(clamp(k / 14, 0, 1) * Math.PI) * 1.5, p = new THREE.Group(); p.position.set(x, 0.35, z); q.add(p); p.add(cyl(0.23, 0.25, h, 14, WHITE, 0, h / 2, 0)); const pt = lathe([[0.001, 0], [0.17, 0], [0.24, 0.3], [0.27, 0.3], [0.27, 0.38], [0.001, 0.34]], M('#d0805a'), 16); pt.position.y = h; p.add(pt); const f = new THREE.Group(); f.position.y = h + 0.62; p.add(f); head(f, 0.34, c, 0, 0, 0); tag(p, String(k), 0, h - 0.14, 0.3, 0.42, '#3b2f63'); return f; });
    q.add(cyl(0.95, 1.05, 0.5, 28, M('#8f77cc'), 0, 0.6, 0.55)); const lm = new THREE.MeshStandardMaterial({ color: '#5fb85a', transparent: true, opacity: 0.9, roughness: 0.2, emissive: '#5fb85a', emissiveIntensity: 0.15 }), fl = new THREE.Group(); fl.position.set(0, 0.86, 0.55); q.add(fl); const lq = cyl(0.42, 0.78, 0.85, 28, lm, 0, 0.45, 0), gl = lathe([[0.001, 0], [0.86, 0], [0.88, 0.08], [0.3, 1.45], [0.3, 2.0], [0.38, 2.05]], glassM('#eaf6ff', 0.32), 28); lq.castShadow = gl.castShadow = false; fl.add(lq, gl);
    const L = [['檸檬汁', 2], ['可樂', 3], ['純水', 7], ['小蘇打水', 8], ['肥皂水', 10], ['氫氧化鈉溶液', 14]], tg = liveTag(q, 0, 4.55, 0.55, 3.0, '#5b3f9e'), c = new THREE.Color(PH[7]); anims.push(t => { const k = motion ? Math.floor(t / 2.6) % 6 : 2, [n, v] = L[k]; c.lerp(new THREE.Color(PH[v]), motion ? 0.08 : 1); lm.color.copy(c); lm.emissive.copy(c); pots.forEach((f, j) => { const on = j === v; f.scale.setScalar(lerp(f.scale.x, on ? 1.35 : 1, motion ? 0.12 : 1)); f.rotation.y = on ? t * 1.2 * motion : 0; }); tg(`${n}：pH 約 ${v}`, v < 7 ? '#b3261e' : v > 7 ? '#3a3f9e' : '#1d6b3a'); }); return q;
  }
  function landTitrate() {       // 3-4 滴定高塔：氫氧化鈉滴進鹽酸，酚酞變粉紅
    const q = grp(0, 0, 0); stage(q, 2.85, '#1d6b52', '#e6f4ee'); q.add(box(3.4, 0.22, 2.0, M('#3b4250'), -0.2, 0.48, -0.1), cyl(0.09, 0.09, 6.2, 12, STEEL, -1.6, 3.6, -0.4), beam(V3(-1.6, 5.1, -0.4), V3(0.1, 5.1, 0.1), 0.07, STEEL), beam(V3(-1.6, 3.5, -0.4), V3(0.1, 3.5, 0.1), 0.07, STEEL)); [5.1, 3.5].forEach(y => { const t = mesh(new THREE.TorusGeometry(0.33, 0.07, 7, 20), DARK, 0.2, y, 0.15); t.rotation.x = Math.PI / 2; q.add(t); });
    const bl = cyl(0.21, 0.21, 1, 16, M('#a8d4ff', { transparent: true, opacity: 0.85, roughness: 0.2 }), 0.2, 4.6, 0.15), bg = cyl(0.27, 0.27, 3.4, 18, glassM('#eaf6ff', 0.34), 0.2, 4.75, 0.15); bl.castShadow = bg.castShadow = false; q.add(bl, bg, cyl(0.09, 0.05, 0.5, 10, glassM('#eaf6ff', 0.5), 0.2, 2.8, 0.15), cyl(0.12, 0.12, 0.2, 12, STEEL, 0.2, 3.02, 0.15), box(0.62, 0.1, 0.12, M('#e0503f'), 0.2, 3.02, 0.28)); for (let k = 0; k < 11; k++) q.add(box(k % 5 ? 0.12 : 0.2, 0.02, 0.02, DARK, 0.2, 3.4 + k * 0.28, 0.43));
    const fm = new THREE.MeshStandardMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.8, roughness: 0.15 }), fl = new THREE.Group(); fl.position.set(0.2, 0.6, 0.15); q.add(fl); const lq = cyl(0.62, 1.02, 0.75, 30, fm, 0, 0.42, 0), gl = lathe([[0.001, 0], [1.1, 0], [1.13, 0.1], [0.36, 1.4], [0.36, 1.85], [0.44, 1.9]], glassM('#eaf6ff', 0.34), 30); lq.castShadow = gl.castShadow = false; fl.add(lq, gl); const dr = sph(0.075, M('#8fc8ff'), 0.2, 2.4, 0.15, 9, 7); dr.scale.y = 1.4; q.add(dr); const tg = liveTag(q, 0.1, 6.95, 0.1, 3.0, '#1d6b52'); [['酸', '#b3261e', -1.05], ['鹼', '#1f5fa8', 1.3]].forEach(([s, c, x], k) => liveTag(q, k ? 1.45 : -1.45, k ? 4.7 : 2.3, 0.6, 2.0, c)(k ? '氫氧化鈉' : '鹽酸＋酚酞', c));
    const c0 = new THREE.Color('#eaf6ff'), c1 = new THREE.Color('#f0559a'); anims.push(t => { const u = motion ? (t % 15) / 15 : 0.9, drip = u < 0.8, lv = lerp(2.9, 0.9, clamp(u / 0.8, 0, 1)); bl.scale.y = lv; bl.position.y = 3.1 + lv / 2; const v = (t * 1.5 * motion) % 1; dr.visible = drip; dr.position.y = lerp(2.5, 1.45, v * v); const p = u < 0.62 ? (v < 0.25 && drip ? 0.25 * clamp(u / 0.5, 0, 1) : 0) : clamp((u - 0.62) / 0.14, 0, 1); fm.color.copy(c0).lerp(c1, p); fl.rotation.z = drip ? Math.sin(t * 5 * motion) * 0.03 : 0; tg(u < 0.5 ? '氫離子比較多：酸性' : u < 0.64 ? '剛好中和：中性' : '氫氧根離子比較多：鹼性', u < 0.5 ? '#b3261e' : u < 0.64 ? '#1d6b52' : '#a8286a'); }); return q;
  }
  /* ---------- 擺放 ---------- */
  const PLACE = [
    { id: 'center', R: 8.6, pos: [0, 0, 0], seed: 11 },
    { id: 'island-01', R: 6.4, pos: [-21, 0, -9], seed: 21 },
    { id: 'island-02', R: 6.4, pos: [21, 0, -9], seed: 22 },
    { id: 'island-03', R: 6.4, pos: [-16, 0, 17], seed: 23 },
    { id: 'island-04', R: 6.4, pos: [16, 0, 17], seed: 24 }
  ];
  const LAND = { center: landTower, 'island-01': landIon, 'island-02': landLitmus, 'island-03': landPh, 'island-04': landTitrate };
  const LAND_ROT = { 'island-01': -0.95, 'island-02': 2.55, 'island-03': -0.6, 'island-04': 0.6 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 3.0, 'island-01': 2.95, 'island-02': 3.0, 'island-03': 2.95, 'island-04': 2.95 };
  const PICKS = { center: ['petal'], 'island-01': ['petal', 'bulb'], 'island-02': ['petal'], 'island-03': ['petal', 'shell'], 'island-04': ['petal'] };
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
      arch(g, ...polar(-2.15, 6.9), faceOut(-2.15)); ob(-2.15, 6.9, 0.9);
      bunting(g, ...polar(1.17, 7.6), ...polar(1.97, 7.6));
      fountain(g, ...polar(2.95, 6.4)); ob(2.95, 6.4, 1.1);
      wateringCan(g, ...polar(0.3, 6.6), faceOut(0.3) + Math.PI); ob(0.3, 6.6, 0.9);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.3, 6.6), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.85, 7.0), false);
      roundTree(g, ...polar(2.62, 7.3), 0.95); ob(2.62, 7.3, 0.6); tree(g, ...polar(5.5, 7.6), 0.85); tree(g, ...polar(0.62, 7.7), 0.7);
      bench(g, ...polar(5.2, 6.9), faceOut(5.2) + Math.PI);
      crates(g, ...polar(4.75, 7.1));
    }
    if (P.id === 'island-01') { roundTree(g, ...polar(facing + 1.1, P.R * 0.74), 0.95); ob(facing + 1.1, P.R * 0.74, 0.6); fountain(g, ...polar(facing - 2.0, P.R * 0.72)); ob(facing - 2.0, P.R * 0.72, 1.1); }
    if (P.id === 'island-02') { arch(g, ...polar(facing + 1.15, P.R * 0.76), faceOut(facing + 1.15)); ob(facing + 1.15, P.R * 0.76, 0.8); wateringCan(g, ...polar(facing - 2.0, P.R * 0.76), 0.4); ob(facing - 2.0, P.R * 0.76, 0.9); }
    if (P.id === 'island-03') { tubes(g, ...polar(facing - 1.95, P.R * 0.72), faceOut(facing - 1.95)); ob(facing - 1.95, P.R * 0.72, 1.0); roundTree(g, ...polar(facing + 1.1, P.R * 0.76), 0.9); ob(facing + 1.1, P.R * 0.76, 0.5); }
    if (P.id === 'island-04') { bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); roundTree(g, ...polar(back + 1.2, P.R * 0.76), 0.85); ob(back + 1.2, P.R * 0.76, 0.5); arch(g, ...polar(facing + 1.1, P.R * 0.78), faceOut(facing + 1.1)); ob(facing + 1.1, P.R * 0.78, 0.9); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#1f7f9c', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#6a3fa8') : role === 'merchant' ? '#ff6f91' : col[1], role);
      Object.assign(p.userData, { resId: res.id, islandId: P.id });
      if (role === 'merchant') { const [x, z] = polar(1.57, 5.6); p.position.set(x, SURF, z); p.rotation.y = faceOut(1.57); walkers.push({ p, still: true, talk: 0, wave: 0 }); }
      else if (role === 'mentor' || role === 'keeper') {
        const a = isC ? Math.PI / 2 : facing, d = isC ? 3.6 : Math.max(LAND_R[P.id], 2.2) + 0.9;
        const [x, z] = polar(a + (isC ? 0 : 0.35), d); p.position.set(x, SURF, z); p.rotation.y = faceOut(a); p.scale.setScalar(1.12);
        const badge = emojiSprite(isC ? '🌸' : '🎓', 0.5); badge.position.set(0, 2.05, 0); p.add(badge);
        walkers.push({ p, still: true, talk: 0, wave: 0, mentor: true });
      } else {
        walkers.push({ p, rad: P.R * (isC ? 0.58 : 0.58), dirn: walkerK % 2 ? -1 : 1, ph: r() * 6.28, spd: 0.14 + r() * 0.06, talk: 0, wave: 0, rest: walkerK % 2 === 1 });
        walkerK++;
      }
      g.add(p); peopleGroups.push(p);
    });
    // 撿得到的東西（代幣在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.4) + k * 2.2, d = it === 'petal' ? P.R * 0.86 : P.R * 0.45;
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

  /* ---------- 橋（白色木拱橋，欄杆開著繡球花，可以走） ---------- */
  const bridges = [];
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const slats = Math.floor(len / 0.32), archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1, pts = (x, dy) => new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, k) => { const z = (k / 12 - 0.5) * len; return V3(x, archY(z) + dy, z); }));
    for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats); q.add(box(1.7, 0.1, len / slats - 0.04, M(k % 2 ? '#e2c49c' : '#d6b488'), 0, archY(z), z)); }
    [-0.88, 0.88].forEach(x => { [[0.62, 0.05], [0.3, 0.03], [-0.1, 0.09]].forEach(([dy, r]) => q.add(mesh(new THREE.TubeGeometry(pts(x, dy), 26, r, 6), WHITE, 0, 0, 0))); const n = 6; for (let k = 0; k <= n; k++) { const z = (k / n - 0.5) * len, y = archY(z); q.add(cyl(0.06, 0.06, 0.8, 8, WHITE, x, y + 0.3, z)); if (k % 2) { q.add(ico(0.2, LEAF, x * 1.08, y + 0.5, z, 1)); head(q, 0.24, HYD[(k + (x > 0 ? 1 : 0)) % 6], x * 1.1, y + 0.66, z); } else q.add(sph(0.1, glowMat('#ffe9a0', 2.2, 0.15), x, y + 0.78, z, 8, 6)); } });
    [-0.6, 0.6].forEach(x => q.add(cyl(0.12, 0.12, 2.6, 8, WHITE, x, -0.4, 0)));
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
  function duck() {
    const g = new THREE.Group(), y = M('#ffd43b'), o = M('#ff8a2a'), b = sph(0.34, y, 0, 0.2, 0, 13, 9); b.scale.set(0.9, 0.75, 1.35); g.add(b, sph(0.23, y, 0, 0.68, 0.3, 11, 9), cyl(0.12, 0.17, 0.3, 10, y, 0, 0.46, 0.27)); const bk = sph(0.1, o, 0, 0.64, 0.53, 9, 6); bk.scale.set(1.1, 0.4, 1.3); const tl = cone(0.14, 0.3, 6, y, 0, 0.36, -0.46); tl.rotation.x = -0.9; g.add(bk, tl); [-1, 1].forEach(sg => { eye(g, sg * 0.12, 0.74, 0.45, 0.032); const w = sph(0.22, M('#ffc21a'), sg * 0.28, 0.27, -0.04, 9, 7); w.scale.set(0.35, 0.7, 1.35); g.add(w); }); hitBall(g, 0.8, 0.4); g.scale.setScalar(1.6); return g;
  }
  const legs4 = (g, r, h, mat, foot, P) => P.forEach(([x, z]) => { g.add(cyl(r, r, h, 8, mat, x, h / 2 + 0.03, z)); if (foot) g.add(cyl(r * 1.1, r * 1.1, 0.1, 8, foot, x, 0.05, z)); });
  function hen() {
    const g = new THREE.Group(), w = M('#fffaf0'), r = M('#e23b2e'), o = M('#ff9a2e'), b = sph(0.32, w, 0, 0.48, 0, 12, 9); b.scale.set(0.9, 0.9, 1.15); g.add(b); for (let k = -1; k < 2; k++) { const f = box(0.07, 0.36, 0.16, w, k * 0.09, 0.78, -0.36); f.rotation.x = -0.5; g.add(f); } [-1, 1].forEach(sg => { const p = sph(0.2, M('#f0e2c8'), sg * 0.27, 0.48, -0.03, 9, 7); p.scale.set(0.35, 0.75, 1.2); g.add(p, cyl(0.03, 0.03, 0.24, 6, o, sg * 0.11, 0.13, 0.02), box(0.14, 0.03, 0.18, o, sg * 0.11, 0.02, 0.07)); }); const h = new THREE.Group(); h.position.set(0, 0.86, 0.24); g.add(h); h.add(sph(0.17, w, 0, 0, 0, 10, 8), sph(0.06, r, 0, -0.14, 0.15, 6, 5)); const bk = cone(0.06, 0.15, 6, o, 0, -0.01, 0.22); bk.rotation.x = Math.PI / 2; h.add(bk); for (let k = 0; k < 3; k++) h.add(sph(0.06, r, 0, 0.18, 0.08 - k * 0.08, 6, 5)); [-1, 1].forEach(sg => eye(h, sg * 0.1, 0.05, 0.12, 0.028)); g.userData.head = h; const eg = sph(0.13, M('#eaf6f4'), 0.55, 0.13, 0.15, 9, 7); eg.scale.y = 1.25; g.add(eg); hitBall(g, 0.7, 0.55); g.scale.setScalar(1.25); return g;
  }
  function cow() {
    const g = new THREE.Group(), w = M('#ffffff'), k = M('#2f333c'), p = M('#ffb9c4'), b = sph(0.55, w, 0, 0.98, -0.1, 14, 10); b.scale.set(0.82, 0.82, 1.35); g.add(b); [[0.38, 1.15, 0.05], [-0.4, 1.05, -0.4], [-0.3, 1.25, 0.25], [0.3, 1.2, -0.55]].forEach(([x, y, z]) => { const s = sph(0.2, k, x, y, z, 9, 7); s.scale.set(0.45, 0.9, 1.1); g.add(s); }); legs4(g, 0.11, 0.7, w, k, [[-0.26, 0.38], [0.26, 0.38], [-0.26, -0.55], [0.26, -0.55]]); const h = new THREE.Group(); h.position.set(0, 1.35, 0.68); g.add(h); const hd = sph(0.28, w, 0, 0, 0, 12, 9); hd.scale.z = 1.15; const mz = sph(0.2, p, 0, -0.1, 0.25, 10, 7); mz.scale.set(1.15, 0.8, 0.8); h.add(hd, mz); [-1, 1].forEach(sg => { h.add(sph(0.035, k, sg * 0.08, -0.07, 0.41, 5, 4)); eye(h, sg * 0.14, 0.09, 0.26, 0.038); const e = sph(0.12, k, sg * 0.33, 0.08, -0.03, 8, 6); e.scale.set(1.3, 0.6, 0.5); h.add(e); const n = cone(0.05, 0.18, 6, M('#e9d9b8'), sg * 0.15, 0.3, -0.02); h.add(n); }); g.userData.head = h; steam(g, 0, 1.4, 1.2, 0.5, 2, 0.9); hitBall(g, 1.0, 1.0); return g;
  }
  function snail() {
    const g = new THREE.Group(), c = M('#f2cfa0'), b = sph(0.26, c, 0, 0.14, 0.05, 11, 7); b.scale.set(0.75, 0.5, 2.3); g.add(b); const pts = []; for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU * 2.1, r = 0.46 * (1 - k / 58); pts.push(V3(k / 48 * 0.12, 0.56 + Math.sin(a - 1.2) * r * 0.85, -0.1 + Math.cos(a - 1.2) * r * 0.85)); } g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.13, 8), M('#c9652f', { flatShading: false }), 0, 0, 0), sph(0.36, M('#e08a4a'), 0, 0.56, -0.1, 12, 9)); const h = new THREE.Group(); h.position.set(0, 0.3, 0.6); g.add(h); h.add(sph(0.17, c, 0, 0, 0, 10, 8)); [-1, 1].forEach(sg => { h.add(beam(V3(sg * 0.06, 0.1, 0.03), V3(sg * 0.14, 0.38, 0.1), 0.025, c)); h.add(sph(0.055, WHITE, sg * 0.14, 0.4, 0.1, 7, 5)); eye(h, sg * 0.14, 0.4, 0.14, 0.03); }); g.userData.head = h; hitBall(g, 0.75, 0.45); g.scale.setScalar(1.3); return g;
  }
  function bee() {
    const g = new THREE.Group(), y = M('#ffcf2e'), k = M('#2f2a26'), b = sph(0.24, y, 0, 0, 0, 11, 8); b.scale.z = 1.45; g.add(b); [-0.14, 0.03, 0.2].forEach(z => { const t = mesh(new THREE.TorusGeometry(Math.sqrt(Math.max(0.01, 1 - (z / 0.35) ** 2)) * 0.235, 0.035, 5, 16), k, 0, 0, -z); g.add(t); }); g.add(sph(0.17, y, 0, 0.03, 0.4, 10, 8)); [-1, 1].forEach(sg => { eye(g, sg * 0.08, 0.08, 0.53, 0.035); g.add(beam(V3(sg * 0.05, 0.16, 0.44), V3(sg * 0.12, 0.34, 0.55), 0.015, k), sph(0.03, k, sg * 0.12, 0.35, 0.56, 5, 4)); });
    const wing = sg => { const o = new THREE.Group(); o.position.set(sg * 0.08, 0.2, 0); const w = sph(0.26, glassM('#e9f6ff', 0.6), sg * 0.26, 0, -0.05, 10, 6); w.scale.set(1.2, 0.12, 0.7); w.castShadow = false; o.add(w); g.add(o); return o; }; g.userData.wing = { pl: wing(-1), pr: wing(1) }; return g;
  }
  function rabbit() {
    const g = new THREE.Group(), w = M('#ffffff'), p = M('#ffb3c4'), b = sph(0.32, w, 0, 0.36, -0.08, 12, 9); b.scale.z = 1.2; g.add(b, sph(0.12, w, 0, 0.4, -0.46, 8, 6)); [-1, 1].forEach(sg => { const f = sph(0.12, w, sg * 0.17, 0.08, 0.12, 8, 5); f.scale.z = 1.7; g.add(f); }); const h = new THREE.Group(); h.position.set(0, 0.78, 0.2); g.add(h); h.add(sph(0.25, w, 0, 0, 0, 12, 9), sph(0.035, p, 0, -0.02, 0.25, 6, 5)); g.userData.ears = [-1, 1].map(sg => { const e = new THREE.Group(); e.position.set(sg * 0.1, 0.2, -0.02); const a = sph(0.09, w, 0, 0.26, 0, 9, 7), i = sph(0.05, p, 0, 0.26, 0.05, 8, 6); a.scale.set(0.8, 3.0, 0.6); i.scale.set(0.8, 3.6, 0.5); e.add(a, i); e.rotation.z = -sg * 0.14; h.add(e); eye(h, sg * 0.11, 0.05, 0.215, 0.038); return e; }); g.userData.head = h; hitBall(g, 0.75, 0.6); g.scale.setScalar(1.25); return g;
  }
  function ant() {      // 紅螞蟻：身體裡有蟻酸
    const g = new THREE.Group(), c = M('#b5472e'), d = M('#7a2c1e'), ab = sph(0.3, c, 0, 0.42, -0.48, 12, 9); ab.scale.set(0.9, 0.85, 1.3); g.add(ab, sph(0.18, c, 0, 0.38, 0, 10, 8)); g.userData.legs = []; [-1, 1].forEach(sg => [-0.16, 0, 0.16].forEach((z, k) => { const l = new THREE.Group(); l.position.set(sg * 0.12, 0.36, z); l.add(beam(V3(0, 0, 0), V3(sg * 0.3, 0.14, (k - 1) * 0.16), 0.03, d), beam(V3(sg * 0.3, 0.14, (k - 1) * 0.16), V3(sg * 0.45, -0.34, (k - 1) * 0.28), 0.026, d)); g.add(l); g.userData.legs.push(l); })); const h = new THREE.Group(); h.position.set(0, 0.5, 0.36); g.add(h); h.add(sph(0.23, c, 0, 0, 0, 12, 9)); [-1, 1].forEach(sg => { eye(h, sg * 0.1, 0.05, 0.19, 0.04); h.add(beam(V3(sg * 0.07, 0.17, 0.08), V3(sg * 0.2, 0.42, 0.2), 0.018, d), sph(0.035, d, sg * 0.2, 0.43, 0.2, 6, 5), beam(V3(sg * 0.08, -0.1, 0.18), V3(sg * 0.02, -0.12, 0.3), 0.025, d)); }); g.userData.head = h; hitBall(g, 0.8, 0.45); g.scale.setScalar(1.35); return g;
  }
  function frog() {
    const g = new THREE.Group(), c = M('#5fb85a'), y = M('#eef2b8'), b = sph(0.36, c, 0, 0.34, 0, 14, 10); b.scale.set(1.1, 0.8, 1.1); const bl = sph(0.28, y, 0, 0.28, 0.16, 12, 8); bl.scale.set(1.05, 0.75, 0.95); g.add(b, bl); [-1, 1].forEach(sg => { const l = sph(0.18, c, sg * 0.36, 0.16, -0.12, 9, 7); l.scale.set(0.8, 0.75, 1.5); const f = sph(0.11, c, sg * 0.28, 0.05, 0.32, 8, 5); f.scale.set(1.1, 0.4, 1.4); g.add(l, f, sph(0.13, c, sg * 0.18, 0.66, 0.14, 10, 8), sph(0.1, WHITE, sg * 0.18, 0.68, 0.2, 9, 7)); eye(g, sg * 0.18, 0.68, 0.29, 0.05); g.add(sph(0.045, M('#ff9aa8'), sg * 0.27, 0.42, 0.3, 6, 4)); }); const m = mesh(new THREE.TorusGeometry(0.14, 0.018, 5, 14, Math.PI), DARK, 0, 0.45, 0.4); m.rotation.z = Math.PI; g.add(m); const v = sph(0.15, y, 0, 0.26, 0.36, 10, 7); g.add(v); g.userData.sac = v; hitBall(g, 0.75, 0.45); g.scale.setScalar(1.35); return g;
  }
  function hedgehog() {
    const g = new THREE.Group(), s = M('#7a5a44'), f = M('#f0d9b8'), b = sph(0.4, s, 0, 0.42, -0.1, 14, 10); b.scale.set(1, 0.92, 1.15); g.add(b); const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.2, 5), M('#5a4030'), 60), o = new THREE.Object3D(); let n = 0; spreadPos(110).forEach(([x, y, z]) => { if (y < -0.25 || z > 0.5 || n >= 60) return; o.position.set(x * 0.42, 0.42 + y * 0.39, -0.1 + z * 0.48); o.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(x, y, z - 0.35).normalize()); o.updateMatrix(); im.setMatrixAt(n++, o.matrix); }); im.count = n; g.add(im); const h = new THREE.Group(); h.position.set(0, 0.36, 0.34); g.add(h); const hd = sph(0.24, f, 0, 0, 0, 12, 9); hd.scale.z = 1.25; h.add(hd, sph(0.055, DARK, 0, 0.0, 0.32, 7, 5)); [-1, 1].forEach(sg => { eye(h, sg * 0.11, 0.08, 0.2, 0.038); h.add(sph(0.07, f, sg * 0.18, 0.18, -0.04, 7, 5)); const p = sph(0.08, f, sg * 0.2, 0.06, 0.2, 7, 5); g.add(p); }); g.userData.head = h; hitBall(g, 0.7, 0.45); g.scale.setScalar(1.3); return g;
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
    ['rabbit', 'center', 3.4 - CF, 0.78], ['dog', 'center', 0.05 - CF, 0.63],
    ['frog', 'island-01', Math.PI + 0.2, 0.8], ['hedgehog', 'island-01', 1.75, 0.76],
    ['snail', 'island-02', Math.PI - 0.12, 0.7], ['hen', 'island-02', 2.1, 0.74],
    ['ant', 'island-03', Math.PI - 0.1, 0.68], ['frog', 'island-03', 2.0, 0.74],
    ['cow', 'island-04', Math.PI + 0.1, 0.72], ['ant', 'island-04', 1.8, 0.74],
    ['duck', 'island-01', Math.PI - 0.5, 1.4], ['duck', 'island-04', Math.PI + 0.5, 1.4], ['duck', 'center', 1.57 - CF, 1.35], ['duck', 'island-02', 0.9, 1.45], ['duck', 'island-03', -1.0, 1.4]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    m = { rabbit, dog, frog, hedgehog, snail, hen, ant, cow, duck }[kind]();
    spec.zy = { rabbit: 1.6, dog: 1.5, cow: 2.0 }[kind] || 1.2;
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

  /* ---------- 天空：雲、肥皂泡泡、花瓣、花船、螢火蟲 ---------- */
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
  // 肥皂泡泡：繞著群島慢慢飄
  const planes = [], bubM = ['#bfe6ff', '#ffd0e6', '#dccfff'].map(c => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.34, roughness: 0.05, metalness: 0.1, depthWrite: false, flatShading: false }));
  for (let k = 0; k < (MOBILE ? 5 : 9); k++) { const g = new THREE.Group(); [[0, 0, 0, 1.0], [-1.7, -1.0, 0.6, 0.6], [1.5, 0.9, -0.8, 0.72], [0.6, -1.7, 0.4, 0.4]].forEach(([x, y, z, r], j) => { g.add(mesh(new THREE.SphereGeometry(r, 22, 16), bubM[(k + j) % 3], x, y, z, false)); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, transparent: true, opacity: 0.9, depthWrite: false })); s.scale.set(r * 0.5, r * 0.5, 1); s.position.set(x - r * 0.4, y + r * 0.5, z + r * 0.5); g.add(s); }); g.traverse(o => { o.castShadow = false; o.raycast = () => {}; }); scene.add(g); planes.push({ g, rad: 30 + k * 5.5, y: 9 + (k * 3.7) % 9, ph: k * 1.35, spd: 0.045 - k * 0.002, dir: k % 2 ? 1 : -1 }); }
  // 花瓣：慢慢飄下來
  const RN = MOBILE ? 45 : 90, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(RN * 3), snowCol = new Float32Array(RN * 3), snowV = [];
  for (let k = 0; k < RN; k++) { snowArr.set([(Math.random() - 0.5) * 90, Math.random() * 16, (Math.random() - 0.5) * 90], k * 3); const c = new THREE.Color(['#f29ac2', '#8fb4ff', '#ffffff', '#c9b0f5', '#e86fa6'][k % 5]); snowCol.set([c.r, c.g, c.b], k * 3); snowV.push(0.5 + Math.random() * 0.7); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3)); snowGeo.setAttribute('color', new THREE.BufferAttribute(snowCol, 3));
  const snowMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  // 載滿花的小船
  const boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(), c = ['#5b8def', '#e86fa6', '#8f6fe0'][k], hull = lathe([[0.001, 0], [0.75, 0.05], [1.0, 0.3], [1.12, 0.6], [1.0, 0.6], [0.001, 0.4]], WHITE, 22); hull.scale.x = 1.8; const rim = mesh(new THREE.TorusGeometry(1.06, 0.07, 6, 30), M(c), 0, 0.6, 0); rim.rotation.x = Math.PI / 2; rim.scale.x = 1.8; g.add(hull, rim); [[0, 0.95, 0, 0.55], [0.85, 0.8, 0.2, 0.45], [-0.85, 0.8, -0.1, 0.46], [0.4, 0.78, -0.5, 0.4], [-0.4, 0.78, 0.5, 0.4], [1.4, 0.72, -0.1, 0.33], [-1.4, 0.72, 0.1, 0.33]].forEach(([x, y, z, r], j) => head(g, r, HYD[(k * 2 + j) % 6], x, y, z)); g.traverse(o => { o.castShadow = false; }); scene.add(g); boats.push({ g, rad: 40 + k * 10, ph: k * 2.1, spd: 0.035 - k * 0.006 });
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
  let bgHex = '#eaf6f4';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 1.35, n);
    hemi.color.set('#fbfdf8').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#aab0dc'), n);
    hemi.groundColor.set('#c8d8c4').lerp(new THREE.Color('#3f3f6e'), n);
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
    sea.material.color.set('#ffffff').lerp(new THREE.Color('#ffc2c8'), w * 0.45).lerp(new THREE.Color('#9a9cc4'), n); steamMat.opacity = lerp(0.6, 0.3, n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#0c0e28'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#74bfee').lerp(new THREE.Color('#c77ab0'), w * 0.7).lerp(new THREE.Color('#171650'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#7fbf92'), 0.6).lerp(new THREE.Color('#2b3862'), curN); silhouettes.userData.rim.color.copy(cA).lerp(new THREE.Color('#9fc8d8'), 0.5).lerp(new THREE.Color('#3a4478'), curN);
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
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過大溫室與雲海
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
        case 'rabbit': { const hp = sleep ? 0 : Math.max(0, Math.sin(t * 3.2)) * 0.28; m.position.set(a.cx, SURF + hp, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.35) * 0.7; m.userData.ears.forEach((e, k) => { e.rotation.x = sleep ? -0.8 : -hp * 1.4 + Math.sin(t * 1.7 + k) * 0.08; }); break; }
        case 'ant': { const w = sleep ? 0 : 1; m.position.set(a.cx + Math.sin(t * 0.5) * 0.5 * w, SURF, a.cz + Math.cos(t * 0.5) * 0.3 * w); m.rotation.y = 0.6 + Math.sin(t * 0.5) * 0.5; m.userData.legs.forEach((l, k) => { l.rotation.y = w * Math.sin(t * 12 + k * Math.PI) * 0.25; }); m.userData.head.rotation.x = sleep ? 0.3 : Math.sin(t * 2) * 0.12; break; }
        case 'frog': { const hp = sleep ? 0 : Math.max(0, Math.sin(t * 2.2)) ** 3 * 0.55; m.position.set(a.cx, SURF + hp, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.6; m.userData.sac.scale.setScalar(sleep ? 0.8 : 1 + Math.max(0, Math.sin(t * 4.4 + 2)) * 0.5); break; }
        case 'hedgehog': { m.position.set(a.cx + (sleep ? 0 : Math.sin(t * 0.3) * 0.35), SURF, a.cz); m.rotation.y = 0.7 + Math.sin(t * 0.3) * 0.4; m.userData.head.position.z = sleep ? 0.2 : 0.34; m.userData.head.rotation.x = sleep ? 0.3 : Math.sin(t * 5) * 0.08; break; }
        case 'dog': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.4; m.userData.tail.rotation.z = sleep ? 0 : Math.sin(t * 16) * 0.5; m.userData.head.rotation.z = sleep ? 0.2 : Math.sin(t * 1.2) * 0.12; m.userData.tongue.scale.z = sleep ? 0.2 : 1 + Math.sin(t * 14) * 0.25; break; }
        case 'hen': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.7 + Math.sin(t * 0.35) * 0.6; m.userData.head.rotation.x = sleep ? 0.4 : Math.max(0, Math.sin(t * 2.4)) * 0.9; break; }
        case 'cow': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.2) * 0.35; m.userData.head.rotation.x = sleep ? 0.35 : Math.sin(t * 0.8) * 0.1; m.userData.head.rotation.z = sleep ? 0 : Math.sin(t * 2.2) * 0.05; break; }
        case 'snail': { m.position.set(a.cx + (sleep ? 0 : Math.sin(t * 0.18) * 0.4), SURF, a.cz); m.rotation.y = 0.9; m.userData.head.rotation.y = sleep ? 0 : Math.sin(t * 0.7) * 0.4; break; }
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

    // 天空、肥皂泡泡、花瓣、水面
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
