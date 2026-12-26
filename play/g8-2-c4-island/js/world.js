// 3D 星空露營群島（Three.js r160）：樹樁小島、地標（大營火、雙氧水噴泉、三支大試管、密閉大水瓶、冰水熱水吊車）、原木拱橋、居民、動物、冒險者、雪山與巨大帳篷遠景、熱氣球與獨木舟、日夜燈光、運鏡、地面漫遊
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
  scene.background = new THREE.Color('#edf5ee');
  scene.fog = new THREE.Fog('#edf5ee', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#8fb0cf') }, hor: { value: new THREE.Color('#edf5ee') } };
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
  /* ---------- 露營小工具 ---------- */
  const V3 = (a, b, c) => new THREE.Vector3(a, b, c);
  const VOLC = new THREE.Vector3(-34, 0, -150);
  const FEST = ['#e2572b', '#f2b33d', '#3f8f6a', '#3a7fb8', '#c94f6d', '#f6e7c4'];      // 旗子、帳篷的顏色
  const FALL = ['#d9482b', '#e8792c', '#f0a72e', '#c9632a', '#e9c046'];      // 楓葉的顏色
  const DARK = M('#3b3f42'), GOLDM = M('#e8b93a', { roughness: 0.32, metalness: 0.25 }), STEEL = M('#c3ccd2', { metalness: 0.4, roughness: 0.35 }), WHITE = M('#fdfaf2'), STONE = M('#a9aaa4'), STONE2 = M('#8d908c'), WOODM = M('#8a5c38'), LOG = M('#6d472b'), CUT = M('#dcb27c'), LEAF = M('#2f6b46'), LEAF2 = M('#3f8255');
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
  // 松樹：三層樹冠合併成一個幾何體，重複使用
  const pineGeo = (() => { const pos = [], nor = []; [[0.62, 0.95, 0.75], [0.5, 0.85, 1.3], [0.36, 0.8, 1.85]].forEach(([r, h, y], k) => { const c = new THREE.ConeGeometry(r, h, 7).toNonIndexed(); c.rotateY(k * 0.45); c.translate(0, y, 0); pos.push(...c.attributes.position.array); nor.push(...c.attributes.normal.array); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; })();
  const pineTop = (s, col) => { const m = mesh(pineGeo, col || LEAF, 0, 0, 0); m.scale.setScalar(s); return m; };
  const flameM = [glowMat('#ff7a1f', 2.0, 0.95), glowMat('#ffb52e', 2.2, 1.1), glowMat('#ffe98a', 2.4, 1.3)];
  function fire(g, x, y, z, s) {      // 會搖動的火焰和火星
    const q = new THREE.Group(); q.position.set(x, y, z); g.add(q); const fl = [[0, 0, 0.42, 1.5, 0], [0.26, 0.1, 0.27, 1.0, 0], [-0.25, 0.08, 0.27, 1.05, 0], [0.05, -0.27, 0.27, 0.95, 0], [0, 0.12, 0.27, 1.05, 1], [0.12, 0.2, 0.17, 0.7, 1], [-0.04, 0.24, 0.13, 0.6, 2]].map(([a, b, r, h, m]) => { const c = mesh(new THREE.ConeGeometry(r * s, h * s, 7), flameM[m], a * s, h * s / 2, b * s, false); c.userData.h = h * s; q.add(c); return c; });
    anims.push(t => fl.forEach((c, k) => { const v = 1 + Math.sin(t * (6 + k) * motion + k * 2) * 0.13; c.scale.y = v; c.position.y = c.userData.h * v / 2; c.rotation.z = Math.sin(t * 4 * motion + k) * 0.07; })); sparks(q, 0, 0.8 * s, 0, { n: 16, h: 2.0 * s, r: 0.7 * s, col: '#ffb04a', size: 0.13 * s, spd: 0.5 }); return q;
  }
  const logBeam = (a, b, r, m = LOG) => { const c = beam(a, b, r, m); c.castShadow = true; return c; };
  function tent(q, w, h, d, col, col2) {      // A 字帳篷，開口朝 +z
    const tri = (z, m, open) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); if (open) { s.lineTo(w * 0.2, 0); s.lineTo(0, h * 0.72); s.lineTo(-w * 0.2, 0); } s.closePath(); return mesh(new THREE.ShapeGeometry(s), m, 0, 0, z); }, m = M(col, { side: THREE.DoubleSide, roughness: 0.8 }), m2 = M(col2, { side: THREE.DoubleSide, roughness: 0.8 });
    [-1, 1].forEach(sg => { const e = 1.05, a = [sg * w / 2 * e, h * (1 - e), -d / 2], b = [sg * w / 2 * e, h * (1 - e), d / 2], c = [0, h, d / 2], f = [0, h, -d / 2], s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, f].flat(), 3)); s.computeVertexNormals(); q.add(mesh(s, m, 0, 0, 0)); }); q.add(tri(d / 2, m2, true), tri(-d / 2, m2, false), logBeam(V3(0, h + 0.02 * h, -d / 2 - 0.1 * d), V3(0, h + 0.02 * h, d / 2 + 0.1 * d), 0.02 * w, WOODM)); const gl = mesh(new THREE.PlaneGeometry(w * 0.36, h * 0.6), glowMat('#ffd98a', 1.6, 0.12), 0, h * 0.28, d * 0.2, false); q.add(gl);
  }
  /* ---------- 遠景：雪山、巨大的帳篷和松樹、層層山丘 ---------- */
  const far = (x, z) => { const g = new THREE.Group(); g.position.set(x, SEA - 0.6, z); g.rotation.y = Math.atan2(-x, -z); return g; };
  const flat = g => { g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); scene.add(g); return g; };
  const ROCK = M('#7f8fa0'), SNOW = M('#f7fbff');
  function farMount(x, z, s) { const g = far(x, z); [[0, 0, 26, 44], [-20, 4, 19, 28], [21, 3, 20, 31]].forEach(([px, pz, r, h], k) => { const a = cone(r, h, 9, ROCK, px, h / 2, pz), c = cone(r * 0.4, h * 0.4, 9, SNOW, px, h * 0.802, pz); a.rotation.y = c.rotation.y = k; c.scale.set(1.06, 1, 1.06); g.add(a, c); }); g.scale.setScalar(s); return flat(g); }
  function farPines(x, z, s) { const g = far(x, z); g.add(cyl(13, 15, 3, 24, M('#6fa35c'), 0, 1, 0)); [[0, 0, 9.5], [-7, 3, 6.5], [7, 2, 7.4], [3, 7, 4.6]].forEach(([px, pz, k], j) => { const p = pineTop(k, j % 2 ? LEAF2 : LEAF); p.position.set(px, 2, pz); g.add(p, cyl(k * 0.09, k * 0.12, k * 0.5, 7, LOG, px, 2 + k * 0.2, pz)); }); g.scale.setScalar(s); return flat(g); }
  function farCamp(x, z, s) { const g = far(x, z); g.add(cyl(23, 25, 4, 32, M('#6fa35c'), 0, 1.5, 0)); const q = new THREE.Group(); q.position.y = 3.5; g.add(q); tent(q, 24, 17, 22, '#e2572b', '#f6e7c4'); [[-17, 5, 5.5], [17, 3, 6.5], [-15, -8, 7.5], [14, -10, 7]].forEach(([px, pz, k]) => { const p = pineTop(k); p.position.set(px, 3, pz); g.add(p); }); g.scale.setScalar(s); return flat(g); }
  farCamp(VOLC.x, VOLC.z, 1.2);
  hiOnly.push(farMount(72, -150, 1.25), farMount(-150, -92, 1.1), farPines(118, -40, 1.1), farPines(-124, 26, 1.0), farMount(14, -205, 1.3), farPines(-92, 100, 0.95), farCamp(112, 88, 0.75));
  const silMat = new THREE.MeshBasicMaterial({ color: '#9fc4a8', fog: false }), silMat2 = new THREE.MeshBasicMaterial({ color: '#c0d6dc', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes); silhouettes.userData.rim = silMat2;
  [[silMat2, 30, 262, 46, new THREE.ConeGeometry(1, 1, 5)], [silMat, 30, 238, 14, new THREE.SphereGeometry(1, 18, 10)]].forEach(([m, n, r, h0, geo], j) => { const im = new THREE.InstancedMesh(geo, m, n), o = new THREE.Object3D(); for (let k = 0; k < n; k++) { const a = (k + j * 0.5) / n * TAU, h = h0 * (0.6 + hash1(k + j * 90) * 0.7); o.position.set(Math.cos(a) * r, j ? SEA - 2 : SEA - 2 + h / 2, Math.sin(a) * r); o.rotation.y = faceOut(a); o.scale.set(TAU * r / n * (0.9 + hash1(k + 7) * 0.5), h, 9); o.updateMatrix(); im.setMatrixAt(k, o.matrix); } silhouettes.add(im); });
  hiOnly.push(silhouettes);
  /* ---------- 水面：山裡的湖，漂著落葉 ---------- */
  const seaTex = drawTex(512, 512, (x, w) => {
    x.fillStyle = '#3f97ab'; x.fillRect(0, 0, w, w); const r = rng(5), wrap = (px, py, f) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) f(px + i * w, py + j * w); };
    for (let k = 0; k < 60; k++) { const a = r() * w, b = r() * w, s = 26 + r() * 50, c = k % 3 ? 'rgba(110,190,200,.32)' : 'rgba(38,122,150,.35)'; wrap(a, b, (p, q) => { x.fillStyle = c; x.beginPath(); x.ellipse(p, q, s, s * 0.4, 0.15, 0, TAU); x.fill(); }); }
    for (let k = 0; k < 24; k++) { const a = r() * w, b = r() * w, s = 10 + r() * 26; wrap(a, b, (p, q) => { x.strokeStyle = 'rgba(225,246,248,.38)'; x.lineWidth = 2; x.beginPath(); x.ellipse(p, q, s, s * 0.5, 0, 0.3, 2.8); x.stroke(); }); }
    for (let k = 0; k < 14; k++) { const a = r() * w, b = r() * w, s = 3 + r() * 3, an = r() * 6; wrap(a, b, (p, q) => { x.fillStyle = FALL[k % 5]; x.beginPath(); x.ellipse(p, q, s, s * 0.55, an, 0, TAU); x.fill(); }); }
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

  /* ---------- 島的底座：巨大的樹樁切片。上面是草地，邊緣看得到年輪，圍著小松樹、石頭和小燈 ---------- */
  const barkTex = drawTex(1024, 128, (x, w, h) => { x.fillStyle = '#6d472b'; x.fillRect(0, 0, w, h); const r = rng(9); for (let k = 0; k < 260; k++) { x.fillStyle = ['rgba(60,36,20,.55)', 'rgba(150,104,66,.5)', 'rgba(96,62,36,.6)'][k % 3]; const px = r() * w, pw = 2 + r() * 8; x.beginPath(); x.moveTo(px, 0); x.quadraticCurveTo(px + (r() - 0.5) * 24, h / 2, px + (r() - 0.5) * 10, h); x.lineTo(px + pw, h); x.quadraticCurveTo(px + pw + (r() - 0.5) * 24, h / 2, px + pw, 0); x.fill(); } }); barkTex.wrapS = THREE.RepeatWrapping; barkTex.repeat.set(3, 1);
  const barkM = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.95 });
  function campTop(seed, x, w) {
    const c = w / 2, disk = (r, col) => { x.fillStyle = col; x.beginPath(); x.arc(0, 0, c * r, 0, TAU); x.fill(); }, rr = rng(seed);
    x.save(); x.translate(c, c); disk(1, '#e3bd88'); for (let k = 0; k < 9; k++) { x.strokeStyle = k % 2 ? 'rgba(150,98,54,.65)' : 'rgba(178,126,76,.55)'; x.lineWidth = w * 0.0028; x.beginPath(); x.arc(0, 0, c * (0.992 - k * 0.011), 0, TAU); x.stroke(); }
    disk(0.9, '#7fb765'); for (let k = 0; k < 1500; k++) { const a = rr() * TAU, d = Math.sqrt(rr()) * c * 0.89; x.fillStyle = k % 2 ? 'rgba(52,112,56,.17)' : 'rgba(206,226,130,.2)'; x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 2 + rr() * 9, 0, TAU); x.fill(); }
    for (let k = 0; k < 70; k++) { const a = rr() * TAU, d = c * (0.56 + rr() * 0.32); x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(rr() * 6); x.fillStyle = FALL[k % 5]; x.beginPath(); x.ellipse(0, 0, w * 0.0065, w * 0.0036, 0, 0, TAU); x.fill(); x.restore(); }
    disk(0.52, '#d9c39a'); for (let k = 0; k < 240; k++) { const a = rr() * TAU, d = Math.sqrt(rr()) * c * 0.51; x.fillStyle = k % 2 ? 'rgba(140,110,70,.22)' : 'rgba(255,246,220,.35)'; x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 2 + rr() * 6, 0, TAU); x.fill(); }
    const T = (str, px, py, sz, col) => { x.fillStyle = col; x.font = `900 ${c * sz}px ${TF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(str, px, py); };
    if (seed === 21) for (let k = 0; k < 10; k++) { const a = k * TAU / 10 + 0.3, px = Math.cos(a) * c * 0.72, py = Math.sin(a) * c * 0.72; x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(px, py, c * 0.06, 0, TAU); x.fill(); T('O₂', px, py + 2, 0.06, '#b0401f'); }
    if (seed === 22) for (let k = 0; k < 9; k++) { const a = k * TAU / 9, px = Math.cos(a) * c * 0.72, py = Math.sin(a) * c * 0.72, n = [1, 2, 4][k % 3], s = c * 0.12 / n; x.fillStyle = 'rgba(255,250,236,.8)'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) x.fillRect(px + (i - n / 2) * (s * 1.3), py + (j - n / 2) * (s * 1.3), s, s); }
    if (seed === 23) for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + 0.2; T('⇌', Math.cos(a) * c * 0.72, Math.sin(a) * c * 0.72, 0.15, 'rgba(255,255,255,.75)'); }
    if (seed === 24) [['rgba(90,170,220,.5)', Math.PI / 2], ['rgba(224,96,60,.45)', -Math.PI / 2]].forEach(([col, a]) => { x.strokeStyle = col; x.lineWidth = c * 0.09; x.beginPath(); x.arc(0, 0, c * 0.72, a + 0.08, a + Math.PI - 0.08); x.stroke(); });
    x.restore();
  }
  function buildIsland(R, seed, lushSide, facing, round) {
    const g = new THREE.Group(), r = rng(seed), RR = R * 1.04;
    const top = mesh(new THREE.CircleGeometry(RR, 64), new THREE.MeshStandardMaterial({ map: drawTex(1024, 1024, (x, w) => campTop(seed, x, w)), roughness: 0.9 }), 0, SURF, 0, false); top.rotation.x = -Math.PI / 2; g.add(top);
    const side = mesh(new THREE.CylinderGeometry(RR, RR * 0.98, SURF + 3, 56, 2, true), barkM, 0, (SURF - 3) / 2, 0); { const p = side.geometry.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < 1) { const a = Math.atan2(p.getZ(k), p.getX(k)), f = 1 + (Math.sin(a * 9 + seed) * 0.5 + 0.6) * 0.045; p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); } side.geometry.computeVertexNormals(); } g.add(side);
    // 島邊的小松樹和石頭；橋和碼頭的位置空出來
    const skip = round ? PLACE.slice(1).map(Q => Math.atan2(Q.pos[2], Q.pos[0])) : [facing, facing + Math.PI], n = Math.round(R * 3.1), P = [], S = [];
    for (let k = 0; k < n; k++) { const a = (k + 0.3) / n * TAU; if (skip.some(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * RR < 1.5)) continue; (k % 3 === 2 ? S : P).push(a); }
    const o = new THREE.Object3D(), im = new THREE.InstancedMesh(pineGeo, LEAF2, P.length), st = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.34, 0), STONE, S.length);
    P.forEach((a, k) => { const s = 0.42 + r() * 0.16, [x, z] = polar(a, RR * 0.94); o.position.set(x, SURF - s * 0.25, z); o.rotation.set(0, r() * 6, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(k, o.matrix); }); S.forEach((a, k) => { const [x, z] = polar(a, RR * 0.94); o.position.set(x, SURF + 0.1, z); o.rotation.set(r() * 3, r() * 6, 0); o.scale.set(1, 0.7, 0.9); o.updateMatrix(); st.setMatrixAt(k, o.matrix); }); im.castShadow = st.castShadow = true; im.raycast = st.raycast = () => {}; g.add(im, st);
    const foamM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }), f = mesh(new THREE.RingGeometry(RR * 0.99, RR * 1.09, 40), foamM, 0, SEA + 0.4, 0, false); f.rotation.x = -Math.PI / 2; g.add(f); foams.push({ m: f, ph: r() * 6 });
    for (let k = 0; k < 12; k++) { const [x, z] = polar(k * TAU / 12 + 0.13, R * 0.9), l = sph(0.085, glowMat('#ffd98a', 2.4, 0.15), x, SURF + 0.09, z, 7, 5); l.castShadow = false; g.add(l); }
    return { g, r };
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#e0b985'), s2 = M('#cc9f69');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = cyl(0.33, 0.33, 0.05, 16, k % 2 ? s1 : s2, x, SURF + 0.025, z); s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = box(0.5, 0.05, 0.5, s1, x, SURF + 0.03, z); s.rotation.y = -facing; s.castShadow = false; g.add(s); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#8a5c38'), n = 7, rr = R * 0.88;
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
  function grill(g, x, z, rot) {      // 烤肉架：切小塊的肉比較快熟
    const q = grp(x, z, rot); g.add(q); q.add(box(1.4, 0.32, 0.7, DARK, 0, 0.62, 0), box(1.26, 0.05, 0.58, glowMat('#ff6a2a', 2.0, 0.8), 0, 0.79, 0)); [[-0.6, 0.27], [0.6, 0.27], [-0.6, -0.27], [0.6, -0.27]].forEach(([a, b]) => q.add(cyl(0.04, 0.04, 0.5, 6, STEEL, a, 0.25, b))); for (let k = 0; k < 9; k++) q.add(box(0.025, 0.025, 0.72, STEEL, -0.6 + k * 0.15, 0.9, 0));
    [-0.4, 0, 0.4].forEach((px, k) => { const s = new THREE.Group(); s.position.set(px, 0.99, 0); q.add(s); const st = cyl(0.018, 0.018, 1.1, 5, CUT, 0, 0, 0.12); st.rotation.x = Math.PI / 2; s.add(st); ['#a8512c', '#3f8f56', '#a8512c', '#e2a13a', '#a8512c'].forEach((c, j) => s.add(box(0.15, 0.13, 0.12, M(c), 0, 0, -0.28 + j * 0.14))); anims.push(t => { s.rotation.z = Math.sin(t * 0.6 * motion + k) * 1.2; }); }); steam(q, 0, 1.1, 0, 0.5, 3, 1.4);
  }
  function bench(g, x, z, rot) {
    const q = grp(x, z, rot), w = M('#a5713f');
    q.add(box(1, 0.08, 0.36, w, 0, 0.38, 0)); q.add(box(1, 0.3, 0.06, w, 0, 0.6, -0.16));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {       // 劈好的柴堆
    const q = grp(x, z, x); g.add(q); [[-0.36, 0.16], [0, 0.16], [0.36, 0.16], [-0.18, 0.46], [0.18, 0.46], [0, 0.76]].forEach(([px, y]) => { const a = cyl(0.17, 0.17, 0.95, 9, LOG, px, y, 0), b = cyl(0.14, 0.14, 0.97, 9, CUT, px, y, 0); a.rotation.x = b.rotation.x = Math.PI / 2; q.add(a, b); });
  }
  function signpost(g, x, z, rot, col) {
    const q = grp(x, z, rot);
    q.add(cyl(0.05, 0.05, 1.2, 6, M('#6b4a2f'), 0, 0.6, 0));
    q.add(box(0.9, 0.36, 0.06, M(col), 0, 1.0, 0.04));
    g.add(q);
  }
  function lamp(g, x, z, withLight) {      // 掛在木桿上的露營燈
    const a = x * 3; g.add(cyl(0.05, 0.08, 2.2, 7, LOG, x, SURF + 1.1, z), logBeam(V3(x, SURF + 2.1, z), V3(x + Math.cos(a) * 0.42, SURF + 2.2, z + Math.sin(a) * 0.42), 0.04)); const px = x + Math.cos(a) * 0.4, pz = z + Math.sin(a) * 0.4; g.add(cyl(0.13, 0.13, 0.05, 10, DARK, px, SURF + 1.62, pz), sph(0.15, glowMat('#ffd98a', 2.6, 0.3), px, SURF + 1.8, pz, 10, 8), cone(0.17, 0.14, 10, DARK, px, SURF + 2.0, pz));
    if (withLight && pointLights.length < 4) { const pl = new THREE.PointLight('#ffc98a', 0, 16, 1.6); pl.position.set(x, SURF + 2.1, z); g.add(pl); pointLights.push(pl); }
  }
  function tree(g, x, z, s) {      // 松樹
    const q = grp(x, z, x * 3); q.scale.setScalar(s * 1.25); q.add(cyl(0.09, 0.13, 0.6, 7, LOG, 0, 0.25, 0), pineTop(1, LEAF)); g.add(q);
  }
  function maple(g, x, z, s) {      // 變紅的楓樹
    const q = grp(x, z, x); q.scale.setScalar(s); q.add(cyl(0.09, 0.16, 1.4, 7, LOG, 0, 0.7, 0)); [[0, 2.15, 0, 0.72, 0], [0.55, 1.75, 0.2, 0.5, 1], [-0.52, 1.8, -0.12, 0.52, 2], [0.12, 1.7, 0.55, 0.46, 1], [-0.1, 1.75, -0.55, 0.48, 3]].forEach(([a, b, c, r, k]) => q.add(ico(r, M(FALL[k]), a, b, c, 1))); g.add(q);
  }
  function gate(g, x, z, rot) {     // 營地大門
    const q = grp(x, z, rot); [-1.05, 1.05].forEach(px => q.add(cyl(0.13, 0.15, 2.5, 9, LOG, px, 1.25, 0), sph(0.13, glowMat('#ffd98a', 2.4, 0.2), px, 2.62, 0, 9, 7))); const b = cyl(0.12, 0.12, 2.9, 9, LOG, 0, 2.3, 0); b.rotation.z = Math.PI / 2; q.add(b, box(1.5, 0.5, 0.08, CUT, 0, 1.85, 0)); const tx = drawTex(300, 100, x2 => { x2.fillStyle = '#e9c591'; x2.fillRect(0, 0, 300, 100); x2.fillStyle = '#5a3418'; x2.font = `900 52px ${TF}`; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText('反應營地', 150, 54); }); plate(q, 1.44, 0.46, tx, 0, 1.85, 0.05); plate(q, 1.44, 0.46, tx, 0, 1.85, -0.05).rotation.y = Math.PI; g.add(q); return q;
  }
  function scope(g, x, z, rot) {      // 看星星的望遠鏡
    const q = grp(x, z, rot); g.add(q); [0, 1, 2].forEach(k => { const [a, b] = polar(k * TAU / 3, 0.5); q.add(logBeam(V3(0, 1.15, 0), V3(a, 0, b), 0.04, WOODM)); }); const t = new THREE.Group(); t.position.y = 1.25; q.add(t); const a = cyl(0.17, 0.17, 1.1, 14, M('#35557a'), 0, 0, 0.1), b = cyl(0.21, 0.21, 0.22, 14, GOLDM, 0, 0, 0.72), c = cyl(0.08, 0.08, 0.3, 10, DARK, 0, 0, -0.58); [a, b, c].forEach(m => { m.rotation.x = Math.PI / 2; t.add(m); }); t.rotation.x = -0.6; anims.push(s => { t.rotation.y = Math.sin(s * 0.2 * motion) * 0.6; });
  }
  function kettle(g, x, z) {      // 小營火，上面吊著水壺
    const q = grp(x, z, 0); g.add(q); for (let k = 0; k < 8; k++) { const [a, b] = polar(k * TAU / 8, 0.62); const s = ico(0.19, k % 2 ? STONE : STONE2, a, 0.08, b, 0); s.rotation.y = k; q.add(s); } [0, 1, 2].forEach(k => { const l = cyl(0.08, 0.08, 0.85, 7, LOG, 0, 0.14, 0); l.rotation.set(Math.PI / 2 - 0.15, 0, k * TAU / 6); q.add(l); }); fire(q, 0, 0.15, 0, 0.5); [-0.85, 0.85].forEach(px => q.add(cyl(0.05, 0.06, 1.75, 7, LOG, px, 0.87, 0))); q.add(logBeam(V3(-0.95, 1.7, 0), V3(0.95, 1.7, 0), 0.045), beam(V3(0, 1.7, 0), V3(0, 1.42, 0), 0.015, DARK)); const m = M('#3a7fb8', { roughness: 0.35 }); q.add(lathe([[0.001, 1.08], [0.24, 1.08], [0.29, 1.2], [0.2, 1.4], [0.001, 1.42]], m, 18), logBeam(V3(0.2, 1.2, 0), V3(0.42, 1.38, 0), 0.04, m)); steam(q, 0.45, 1.42, 0, 0.4, 3, 1.3);
  }
  function cottage(g, x, z, rot, wall, roofC) {     // 帳篷
    const q = grp(x, z, rot); q.add(box(2.1, 0.08, 2.0, CUT, 0, 0.04, 0)); const t = new THREE.Group(); t.position.y = 0.08; q.add(t); tent(t, 1.9, 1.5, 1.75, roofC, '#f6e7c4'); g.add(q); return q;
  }
  function bunting(g, x1, z1, x2, z2) {
    g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x1, SURF + 1.35, z1)); g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x2, SURF + 1.35, z2));
    const cols = FEST;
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
    const aw = box(1.6, 0.08, 1.0, M(k ? '#3f8f6a' : '#e2572b'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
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
    boat.add(box(0.8, 0.3, 1.8, M('#c8492b'), 0, 0, 0)); boat.add(box(0.66, 0.06, 1.6, M('#d9b58a'), 0, 0.16, 0));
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
  function bubbles(q, n, x, z, r, y0, y1, spd, size = 0.06) {      // 液體裡往上跑的氣泡；回傳的函式可以改變數量
    const b = Array.from({ length: n }, () => { const m = sph(size, WHITE, 0, 0, 0, 7, 5); m.castShadow = false; q.add(m); return m; }); return (t, on) => b.forEach((m, k) => { const v = (t * spd * (0.7 + hash1(k) * 0.6) * motion + hash1(k + 9)) % 1, a = k * 2.4; m.visible = k < on; m.position.set(x + Math.cos(a) * r * hash1(k + 4), lerp(y0, y1, v), z + Math.sin(a) * r * hash1(k + 4)); m.scale.setScalar(0.6 + v * 0.8); });
  }
  function landTower() {       // 中央：大營火，四面發光板代表四座島的島章
    const q = grp(0, 0, 0); q.add(cyl(2.85, 2.95, 0.36, 40, M('#8a5c38'), 0, 0.18, 0), cyl(2.7, 2.7, 0.08, 40, CUT, 0, 0.38, 0)); for (let k = 0; k < 18; k++) { const [a, b] = polar(k * TAU / 18, 1.55), s = ico(0.3, k % 2 ? STONE : STONE2, a, 0.52, b, 0); s.rotation.y = k; q.add(s); }
    C.islands.forEach(isl => {
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]), m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true }), f = new THREE.Group(); f.position.set(Math.cos(a) * 2.35, 1.35, Math.sin(a) * 2.35); f.rotation.y = faceOut(a); q.add(f); [-0.62, 0.62].forEach(px => f.add(cyl(0.08, 0.09, 2.2, 8, LOG, px, 0.05, -0.05))); f.add(box(1.26, 1.4, 0.16, GOLDM, 0, 0.2, 0), box(1.06, 1.2, 0.22, m, 0, 0.2, 0.02)); towerPanels[isl.id] = m;
    });
    for (let k = 0; k < 7; k++) { const [a, b] = polar(k * TAU / 7, 0.95); q.add(logBeam(V3(a, 0.42, b), V3(-a * 0.12, 2.0, -b * 0.12), 0.15)); } fire(q, 0, 0.55, 0, 1.55);
    for (let k = 0; k < 4; k++) { const [a, b] = polar(k * TAU / 4 + 0.0, 2.55); q.add(logBeam(V3(a, 0.4, b), V3(-a * 0.12, 6.5, -b * 0.12), 0.11)); }      // 四根長木搭成的高架
    q.add(cyl(0.3, 0.3, 0.32, 12, M('#c9a06a'), 0, 6.05, 0), beam(V3(0, 5.9, 0), V3(0, 4.85, 0), 0.025, DARK)); const pot = new THREE.Group(); pot.position.y = 3.95; q.add(pot); pot.add(lathe([[0.001, 0], [0.5, 0.05], [0.72, 0.35], [0.7, 0.75], [0.76, 0.8], [0.66, 0.82], [0.62, 0.68], [0.001, 0.66]], M('#33404a', { roughness: 0.4 }), 24)); const h = mesh(new THREE.TorusGeometry(0.62, 0.035, 6, 22, Math.PI), DARK, 0, 0.78, 0); pot.add(h); steam(q, 0, 4.7, 0, 0.7, 4, 1.8); anims.push(t => { pot.rotation.y = Math.sin(t * 0.5 * motion) * 0.25; });
    for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.26, [x, z] = polar(a, 2.75); for (let j = 1; j < 8; j++) { const u = j / 8, y = lerp(6.0, 2.3, u) - Math.sin(u * Math.PI) * 0.5; const l = sph(0.075, glowMat(['#ffe9a0', '#ffb86a', '#fff4d0'][j % 3], 2.6, 0.5), x * u, y, z * u, 6, 5); l.castShadow = false; q.add(l); } q.add(cyl(0.05, 0.06, 1.95, 7, LOG, x, 1.35, z)); }
    const top = sph(0.26, glowMat('#ffe27a', 2.4, 0.6), 0, 6.75, 0, 14, 10); q.add(top); return q;
  }
  function flaskG(q, x, z, liq) {      // 錐形瓶
    const b = new THREE.Group(); b.position.set(x, 0.37, z); q.add(b); const gl = lathe([[0.001, 0], [0.98, 0], [1.02, 0.1], [0.34, 1.6], [0.34, 2.1], [0.42, 2.14]], glassM('#d5ecfa', 0.5), 26), lq = cyl(0.62, 0.95, 0.8, 26, liq, 0, 0.45, 0); b.scale.setScalar(0.95); gl.castShadow = lq.castShadow = false; b.add(lq, gl); return b;
  }
  function landPaste() {       // 4-1 前半：雙氧水噴泉。一瓶沒有催化劑，一瓶加二氧化錳，最後的氧氣一樣多
    const q = grp(0, 0, 0); stage(q, 2.9, '#b0401f', '#fbeadf'); const lm = M('#7cc4e6', { transparent: true, opacity: 0.8, roughness: 0.2 }); flaskG(q, -1.02, 0, lm); const fb = flaskG(q, 1.02, 0, lm); for (let k = 0; k < 9; k++) { const [a, b] = polar(k * 2.4, 0.2 + (k % 4) * 0.17); fb.add(ico(0.1, DARK, a, 0.1, b, 0)); }
    const gauge = x => { const g = new THREE.Group(); g.position.set(x, 0.37, 0); q.add(g); const o = cyl(0.36, 0.36, 1, 20, M('#ff9a6a', { transparent: true, opacity: 0.75 }), 0, 0.5, 0), t = mesh(new THREE.CylinderGeometry(0.43, 0.43, 3.4, 22, 1, true), glassM('#eaf6ff', 0.3), 0, 1.7, 0, false); o.castShadow = false; g.add(o, t, cyl(0.52, 0.56, 0.14, 20, STEEL, 0, 0.07, 0), cyl(0.5, 0.5, 0.1, 20, STEEL, 0, 3.42, 0)); for (let k = 1; k < 7; k++) g.add(box(0.2, 0.025, 0.03, DARK, 0.34, k * 0.47, 0.3)); tag(g, '氧氣', 0, 3.8, 0, 0.8, '#7a3418'); return o; }, o1 = gauge(-2.36), o2 = gauge(2.36);
    const foam = Array.from({ length: MOBILE ? 22 : 34 }, (_, k) => { const s = sph(0.3, M(['#fff6ec', '#ffd9b8', '#ffb98a'][k % 3], { flatShading: false }), 0, 0, 0, 9, 7); q.add(s); return s; }), b1 = bubbles(q, 5, -1.02, 0, 0.5, 0.6, 1.2, 0.35), b2 = bubbles(q, 22, 1.02, 0, 0.55, 0.55, 1.25, 1.2); tag(q, '沒有催化劑', -1.02, 4.62, 0, 1.85, '#5a6b78'); tag(q, '加二氧化錳', 1.02, 4.95, 0, 1.85, '#3b3f42'); const tg = liveTag(q, 0, 5.85, 0, 3.4, '#b0401f');
    anims.push(t => { const T = motion ? t % 16 : 15, f1 = clamp(T / 14, 0, 1), f2 = 1 - Math.exp(-T * 0.75), v1 = 1 - (1 - f1) ** 1.6, v2 = clamp(f2 * 1.01, 0, 1), S = (o, v) => { const y = Math.max(0.01, v * 2.9); o.scale.y = y; o.position.y = 0.12 + y / 2; }; S(o1, v1); S(o2, v2); const pw = clamp(T / 0.8, 0, 1) * (1 - clamp((T - 4.5) / 3, 0, 1)); foam.forEach((s, k) => { const u = (t * 0.42 * motion + k / foam.length) % 1, a = k * 2.4, d = u < 0.45 ? 0.1 : 0.1 + (u - 0.45) * 1.5, y = 2.45 + (u < 0.45 ? u * 2.6 : 1.17 - (u - 0.45) ** 2 * 8); s.visible = pw > 0.03; s.position.set(1.02 + Math.cos(a) * d, y - 0.1, Math.sin(a) * d); s.scale.setScalar(pw * (0.55 + u * 0.6)); }); b1(t, T < 14 ? 5 : 0); b2(t, T < 6 ? 22 : T < 9 ? 6 : 0); tg(T < 8 ? '加催化劑：比較快' : T < 14 ? '沒有的那瓶還在追' : '最後的氧氣一樣多', T < 14 ? '#b0401f' : '#1d6b3a'); }); return q;
  }
  function landTubes() {        // 4-1 後半：三支大試管，同樣重的大理石，顆粒越小越快
    const q = grp(0, 0, 0); stage(q, 2.9, '#8a5a00', '#f8efd8'); [-2.65, 2.65].forEach(x => q.add(cyl(0.12, 0.14, 3.0, 9, LOG, x, 1.85, 0))); [1.35, 2.95].forEach(y => { [-0.52, 0.52].forEach(z => q.add(box(5.6, 0.12, 0.1, WOODM, 0, y, z))); }); const liq = M('#ffd77a', { transparent: true, opacity: 0.62, roughness: 0.2 }), sc = M('#efece4'), sc2 = M('#d9d4c8');
    const T3 = [-1.7, 0, 1.7].map((x, k) => { const g = new THREE.Group(); g.position.set(x, 0.42, 0); q.add(g); const gl = lathe([[0.001, 0], [0.3, 0.06], [0.52, 0.26], [0.58, 0.55], [0.58, 3.0], [0.66, 3.06]], glassM('#d5ecfa', 0.42), 24), lq = cyl(0.53, 0.5, 1.7, 22, liq, 0, 1.2, 0); gl.castShadow = lq.castShadow = false; g.add(lq, gl); const st = new THREE.Group(); st.position.y = 0.32; g.add(st);
      if (k === 0) st.add(ico(0.4, sc, 0, 0.22, 0, 1)); if (k === 1) for (let j = 0; j < 9; j++) { const [a, b] = polar(j * 2.4, 0.06 + (j % 4) * 0.09); st.add(ico(0.16, j % 2 ? sc : sc2, a, 0.08 + (j % 3) * 0.15, b, 0)); } if (k === 2) { const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 0), sc, 90), o = new THREE.Object3D(); for (let j = 0; j < 90; j++) { const d = Math.sqrt(hash1(j)) * 0.44, [a, b] = polar(j * 2.4, d); o.position.set(a, hash1(j + 40) * 0.3 * (1.1 - d), b); o.updateMatrix(); im.setMatrixAt(j, o.matrix); } st.add(im); }
      const bl = sph(0.62, M(['#3a7fb8', '#3f8f6a', '#d9482b'][k], { flatShading: false, roughness: 0.4 }), 0, 0, 0, 20, 14); g.add(bl, cyl(0.6, 0.6, 0.12, 20, M('#3b3f42'), 0, 3.06, 0)); tag(g, ['大塊', '碎塊', '粉末'][k], 0, 2.5, 0.72, 0.95, '#6b4700'); return { st, bl, x, b: bubbles(g, [6, 14, 26][k], 0, 0, 0.42, 0.5, 2.0, [0.5, 0.8, 1.2][k], 0.05), n: [6, 14, 26][k], r: [0.17, 0.42, 1.25][k] }; });
    const tg = liveTag(q, 0, 5.75, 0, 3.4, '#8a5a00'); anims.push(t => { const T = motion ? t % 18 : 17.5, end = clamp((T - 13) / 2, 0, 1); T3.forEach(e => { const v = Math.max(1 - Math.exp(-T * e.r), end); e.bl.scale.setScalar(0.3 + v * 0.75); e.bl.position.y = 3.12 + 0.6 * (0.3 + v * 0.75); e.st.scale.setScalar(Math.max(0.02, 1 - v)); e.b(t, Math.round(e.n * clamp((1 - v) * 2.2, 0, 1))); }); tg(T < 13 ? '顆粒越小，反應越快' : '氣體總量一樣多', T < 13 ? '#8a5a00' : '#1d6b3a'); }); return q;
  }
  function arrow3(g, x, z, up, col) {      // 直立的大箭頭；h 可以改變
    const a = new THREE.Group(); a.position.set(x, 0, z); g.add(a); const m = M(col), s = cyl(0.13, 0.13, 1, 12, m, 0, 0.5, 0), c = cone(0.32, 0.45, 14, m, 0, 0, 0); if (!up) c.rotation.x = Math.PI; a.add(s, c); return h => { a.visible = h > 0.03; s.scale.y = Math.max(0.01, h); s.position.y = h / 2; c.position.y = up ? h + 0.2 : -0.2; };
  }
  function landJar() {      // 4-2 前半：密閉的大水瓶。蒸發固定，凝結慢慢追上，最後一樣快
    const q = grp(0, 0, 0); stage(q, 2.9, '#1f5f8e', '#e3f0f8'); const wt = M('#3f9fd8', { transparent: true, opacity: 0.72, roughness: 0.15 }), w = cyl(1.78, 1.78, 1, 36, wt, 0, 1, 0), gl = lathe([[0.001, 0], [1.8, 0], [1.88, 0.12], [1.88, 3.2], [1.25, 3.75], [1.25, 4.05]], glassM('#d5ecfa', 0.36), 40); gl.position.y = 0.38; w.castShadow = gl.castShadow = false; q.add(w, gl); const lid = cyl(1.42, 1.42, 0.38, 32, WOODM, 0, 4.55, 0); q.add(lid, sph(0.2, GOLDM, 0, 4.85, 0, 12, 9));
    const N = 26, dots = Array.from({ length: N }, () => { const d = sph(0.085, M('#2f86c4'), 0, 0, 0, 9, 7); d.castShadow = false; q.add(d); return d; }), up = arrow3(q, -2.35, 0.6, true, '#d9582b'), dn = arrow3(q, 2.35, 0.6, false, '#2f6fc0'); tag(q, '蒸發', -2.35, 0.75, 1.0, 0.95, '#b0401f'); tag(q, '凝結', 2.35, 0.75, 1.0, 0.95, '#1f5f8e'); const tg = liveTag(q, 0, 5.75, 0, 3.4, '#1f5f8e');
    anims.push(t => { const T = motion ? t % 16 : 15, c = T < 0.6 ? 0 : 1 - Math.exp(-(T - 0.6) * 0.42), eq = c > 0.965, lv = 1.75 - 0.2 * c; w.scale.y = lv; w.position.y = 0.4 + lv / 2; up(1.5); dn(1.5 * (eq ? 1 : c)); dots.forEach((d, k) => { const a = k * 2.4 + Math.sin(t * 0.3 * motion + k) * 0.6, r = 1.5 * Math.sqrt(hash1(k)), y0 = 0.45 + lv; d.visible = k < 3 + (N - 3) * c; const u = (t * (0.16 + hash1(k + 3) * 0.12) * motion + hash1(k + 7)) % 1; d.position.set(Math.cos(a) * r, y0 + Math.sin(u * Math.PI) * (0.5 + hash1(k + 11) * 1.25), Math.sin(a) * r); }); tg(eq ? '動態平衡：一樣快' : '蒸發比凝結快', eq ? '#1d6b3a' : '#1f5f8e'); }); return q;
  }
  function landNo2() {       // 4-2 後半：二氧化氮瓶在冰水和熱水之間移動，顏色變淡、變深
    const q = grp(0, 0, 0); stage(q, 2.9, '#7a3b8f', '#f3e8f6'); [[-1.45, '#7cc4ea', '#3a7fb8'], [1.45, '#f0a06a', '#c04a2a']].forEach(([x, wc, c], k) => { const g = new THREE.Group(); g.position.set(x, 0.37, 0.1); q.add(g); g.add(lathe([[0.001, 0], [1.05, 0], [1.25, 1.15], [1.15, 1.15], [0.98, 0.12], [0.001, 0.12]], M(c), 30)); const w = cyl(1.12, 1.05, 0.06, 30, M(wc, { transparent: true, opacity: 0.8, roughness: 0.15 }), 0, 0.95, 0); w.castShadow = false; g.add(w); if (k) steam(g, 0, 1.1, 0, 1.0, 4, 1.6); else for (let j = 0; j < 9; j++) { const [a, b] = polar(j * 2.4, 0.72 + (j % 3) * 0.13), i = box(0.3, 0.3, 0.3, M('#e6f6ff', { transparent: true, opacity: 0.85 }), a, 1.0, b); i.rotation.set(j, j * 2, 0.4); i.castShadow = false; g.add(i); } tag(g, k ? '熱水' : '冰水', 0, 0.5, 1.35, 1.0, k ? '#a83a1c' : '#1f5f8e'); });
    [-2.7, 2.7].forEach(x => q.add(cyl(0.11, 0.13, 4.7, 9, LOG, x, 2.6, 0.1))); const bm = cyl(0.1, 0.1, 5.7, 9, LOG, 0, 4.75, 0.1); bm.rotation.z = Math.PI / 2; q.add(bm); const cart = new THREE.Group(); q.add(cart); cart.add(box(0.5, 0.26, 0.34, GOLDM, 0, 4.75, 0.1)); const rope = cyl(0.03, 0.03, 1, 6, DARK, 0, 4, 0.1), f = new THREE.Group(); cart.add(rope, f); f.position.z = 0.1;
    const gm = new THREE.MeshStandardMaterial({ color: '#b5552a', transparent: true, opacity: 0.5, roughness: 0.3, depthWrite: false }), gas = mesh(new THREE.SphereGeometry(0.86, 28, 20), gm, 0, 0, 0, false), gl = lathe([[0.001, -0.95], [0.5, -0.81], [0.82, -0.48], [0.95, 0], [0.82, 0.48], [0.5, 0.81], [0.25, 0.95], [0.25, 1.5], [0.33, 1.54]], glassM('#e2f0fa', 0.42), 28); gl.castShadow = false; f.add(gas, gl, cyl(0.27, 0.23, 0.26, 16, M('#5a3a26'), 0, 1.58, 0));
    const N = 6, cA2 = new THREE.Color('#a3401a'), cB = new THREE.Color('#efd9c4'), pr = Array.from({ length: N }, () => [0, 1].map(() => { const b = sph(0.12, M('#a3401a', { flatShading: false }), 0, 0, 0, 10, 8); b.castShadow = false; b.material = b.material.clone(); f.add(b); return b; })), tg = liveTag(q, 0, 5.75, 0, 3.4, '#7a3b8f'); let heat = 0.5, lt = 0;
    anims.push(t => { const T = motion ? (t % 18) / 18 : 0.75, sd = T < 0.5 ? -1 : 1, u = (T % 0.5) * 2, mv = u < 0.2 ? ease(u / 0.2) : 1, x = motion ? lerp(-sd, sd, mv) * 1.45 : 1.45, li = motion ? Math.sin(clamp(u / 0.2, 0, 1) * Math.PI) : 0, y = 2.0 + li * 0.9, tgt = u < 0.2 && motion ? heat : sd > 0 ? 1 : 0; heat += (tgt - heat) * (motion ? clamp((t - lt) * 0.7, 0, 1) : 1); lt = t; cart.position.x = x; f.position.y = y; const top = 4.65, b0 = y + 1.65; rope.scale.y = Math.max(0.01, top - b0); rope.position.y = (top + b0) / 2; gm.color.copy(cB).lerp(cA2, heat); gm.opacity = 0.22 + heat * 0.5;
      pr.forEach(([a, b], k) => { const j = clamp((heat * 7 - k - 0.2) * 2, 0, 1) * (k ? 1 : 0) || (k === N - 1 ? 0.0 : 0), open = k === 0 ? 0 : k === N - 1 ? 1 : j, an = k * 2.4 + t * 0.4 * motion, r = 0.45, cx = Math.cos(an) * r, cy = (hash1(k) - 0.5) * 0.9, cz = Math.sin(an) * r, d = 0.1 + open * 0.26, dx = Math.cos(k + t * 0.7 * motion) * d, dy = Math.sin(k + t * 0.7 * motion) * d; a.position.set(cx + dx, cy + dy, cz); b.position.set(cx - dx, cy - dy, cz); [a, b].forEach(m => m.material.color.copy(cB).lerp(cA2, open)); }); tg(heat > 0.5 ? '熱水：紅棕色變深' : '冰水：顏色變淡', heat > 0.5 ? '#a83a1c' : '#1f5f8e'); }); return q;
  }
  /* ---------- 擺放 ---------- */
  const PLACE = [
    { id: 'center', R: 8.6, pos: [0, 0, 0], seed: 11 },
    { id: 'island-01', R: 6.4, pos: [-21, 0, -9], seed: 21 },
    { id: 'island-02', R: 6.4, pos: [21, 0, -9], seed: 22 },
    { id: 'island-03', R: 6.4, pos: [-16, 0, 17], seed: 23 },
    { id: 'island-04', R: 6.4, pos: [16, 0, 17], seed: 24 }
  ];
  const LAND = { center: landTower, 'island-01': landPaste, 'island-02': landTubes, 'island-03': landJar, 'island-04': landNo2 };
  const LAND_ROT = { 'island-01': 0.585, 'island-02': -0.585, 'island-03': -0.6, 'island-04': 0.6 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 3.0, 'island-01': 2.95, 'island-02': 3.0, 'island-03': 2.95, 'island-04': 2.95 };
  const PICKS = { center: ['leaf'], 'island-01': ['leaf', 'mushroom'], 'island-02': ['leaf'], 'island-03': ['leaf', 'cola'], 'island-04': ['leaf'] };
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
      cottage(g, ...polar(back - 1.35, P.R * 0.72), faceOut(back - 0.3), '', isl.color); ob(back - 1.35, P.R * 0.72, 1.0);
    }
    if (isC) {
      [[1.25, 6.5], [1.9, 6.5]].forEach(([a, d], k) => { stall(g, ...polar(a, d), faceOut(a) + Math.PI, k); ob(a, d, 0.8); });
      gate(g, ...polar(-2.15, 6.9), faceOut(-2.15)); ob(-2.15, 6.9, 0.9);
      bunting(g, ...polar(1.17, 7.6), ...polar(1.97, 7.6));
      kettle(g, ...polar(2.95, 6.4)); ob(2.95, 6.4, 1.0);
      grill(g, ...polar(0.3, 6.5), faceOut(0.3) + Math.PI); ob(0.3, 6.5, 0.9);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.3, 6.6), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.85, 7.0), false);
      maple(g, ...polar(2.62, 7.2), 1.0); ob(2.62, 7.2, 0.5); tree(g, ...polar(5.5, 7.4), 0.95); tree(g, ...polar(0.62, 7.4), 0.85);
      cottage(g, ...polar(5.1, 6.7), faceOut(1.9), '', '#3a7fb8'); ob(5.1, 6.7, 1.1);
      crates(g, ...polar(4.6, 7.0));
    }
    if (P.id === 'island-01') { maple(g, ...polar(facing + 1.1, P.R * 0.74), 0.95); ob(facing + 1.1, P.R * 0.74, 0.5); kettle(g, ...polar(facing - 2.0, P.R * 0.72)); ob(facing - 2.0, P.R * 0.72, 1.0); }
    if (P.id === 'island-02') { grill(g, ...polar(facing + 1.15, P.R * 0.74), faceOut(facing + 1.15)); ob(facing + 1.15, P.R * 0.74, 0.9); maple(g, ...polar(facing - 2.0, P.R * 0.74), 0.95); ob(facing - 2.0, P.R * 0.74, 0.5); }
    if (P.id === 'island-03') { scope(g, ...polar(facing - 1.95, P.R * 0.74), faceOut(facing - 1.95)); ob(facing - 1.95, P.R * 0.74, 0.7); maple(g, ...polar(facing + 1.1, P.R * 0.76), 0.9); ob(facing + 1.1, P.R * 0.76, 0.5); }
    if (P.id === 'island-04') { bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); maple(g, ...polar(back + 1.2, P.R * 0.76), 0.85); ob(back + 1.2, P.R * 0.76, 0.5); kettle(g, ...polar(facing + 1.1, P.R * 0.76)); ob(facing + 1.1, P.R * 0.76, 1.0); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#1f7f9c', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#2f5d3a') : role === 'merchant' ? '#ff6f91' : col[1], role);
      Object.assign(p.userData, { resId: res.id, islandId: P.id });
      if (role === 'merchant') { const [x, z] = polar(1.57, 5.6); p.position.set(x, SURF, z); p.rotation.y = faceOut(1.57); walkers.push({ p, still: true, talk: 0, wave: 0 }); }
      else if (role === 'mentor' || role === 'keeper') {
        const a = isC ? Math.PI / 2 : facing, d = isC ? 3.6 : Math.max(LAND_R[P.id], 2.2) + 0.9;
        const [x, z] = polar(a + (isC ? 0 : 0.35), d); p.position.set(x, SURF, z); p.rotation.y = faceOut(a); p.scale.setScalar(1.12);
        const badge = emojiSprite(isC ? '🍁' : '🎓', 0.5); badge.position.set(0, 2.05, 0); p.add(badge);
        walkers.push({ p, still: true, talk: 0, wave: 0, mentor: true });
      } else {
        walkers.push({ p, rad: P.R * (isC ? 0.58 : 0.58), dirn: walkerK % 2 ? -1 : 1, ph: r() * 6.28, spd: 0.14 + r() * 0.06, talk: 0, wave: 0, rest: walkerK % 2 === 1 });
        walkerK++;
      }
      g.add(p); peopleGroups.push(p);
    });
    // 撿得到的東西（代幣在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.4) + k * 2.2, d = it === 'leaf' ? P.R * 0.86 : P.R * 0.45;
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

  /* ---------- 橋（原木拱橋，掛著小燈，可以走） ---------- */
  const bridges = [];
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const slats = Math.floor(len / 0.3), archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1, pts = (x, dy) => new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, k) => { const z = (k / 12 - 0.5) * len; return V3(x, archY(z) + dy, z); }));
    const sg = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.15, 1.8, 7), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true }), slats), o = new THREE.Object3D(), c = new THREE.Color(); for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats); o.position.set(0, archY(z) - 0.09, z); o.rotation.set(0, k, Math.PI / 2); o.updateMatrix(); sg.setMatrixAt(k, o.matrix); sg.setColorAt(k, c.set(['#b98a5a', '#a87a4c', '#c4976a'][k % 3])); } sg.castShadow = sg.receiveShadow = true; q.add(sg);
    [-0.88, 0.88].forEach(x => { [[0.66, 0.05], [0.34, 0.03], [-0.12, 0.09]].forEach(([dy, r]) => q.add(mesh(new THREE.TubeGeometry(pts(x, dy), 26, r, 6), dy === 0.34 ? CUT : LOG, 0, 0, 0))); const n = 6; for (let k = 0; k <= n; k++) { const z = (k / n - 0.5) * len, y = archY(z); q.add(cyl(0.07, 0.08, 0.9, 8, LOG, x, y + 0.32, z)); if (k % 2 === 0) q.add(cyl(0.1, 0.1, 0.05, 8, DARK, x, y + 0.98, z), sph(0.11, glowMat('#ffd98a', 2.4, 0.25), x, y + 0.86, z, 8, 6)); } });
    [-0.6, 0.6].forEach(x => q.add(cyl(0.13, 0.13, 2.6, 8, LOG, x, -0.4, 0)));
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
  function frog() {
    const g = new THREE.Group(), c = M('#5fb85a'), y = M('#eef2b8'), b = sph(0.36, c, 0, 0.34, 0, 14, 10); b.scale.set(1.1, 0.8, 1.1); const bl = sph(0.28, y, 0, 0.28, 0.16, 12, 8); bl.scale.set(1.05, 0.75, 0.95); g.add(b, bl); [-1, 1].forEach(sg => { const l = sph(0.18, c, sg * 0.36, 0.16, -0.12, 9, 7); l.scale.set(0.8, 0.75, 1.5); const f = sph(0.11, c, sg * 0.28, 0.05, 0.32, 8, 5); f.scale.set(1.1, 0.4, 1.4); g.add(l, f, sph(0.13, c, sg * 0.18, 0.66, 0.14, 10, 8), sph(0.1, WHITE, sg * 0.18, 0.68, 0.2, 9, 7)); eye(g, sg * 0.18, 0.68, 0.29, 0.05); g.add(sph(0.045, M('#ff9aa8'), sg * 0.27, 0.42, 0.3, 6, 4)); }); const m = mesh(new THREE.TorusGeometry(0.14, 0.018, 5, 14, Math.PI), DARK, 0, 0.45, 0.4); m.rotation.z = Math.PI; g.add(m); const v = sph(0.15, y, 0, 0.26, 0.36, 10, 7); g.add(v); g.userData.sac = v; hitBall(g, 0.75, 0.45); g.scale.setScalar(1.35); return g;
  }
  function hedgehog() {
    const g = new THREE.Group(), s = M('#7a5a44'), f = M('#f0d9b8'), b = sph(0.4, s, 0, 0.42, -0.1, 14, 10); b.scale.set(1, 0.92, 1.15); g.add(b); const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.2, 5), M('#5a4030'), 60), o = new THREE.Object3D(); let n = 0; spreadPos(110).forEach(([x, y, z]) => { if (y < -0.25 || z > 0.5 || n >= 60) return; o.position.set(x * 0.42, 0.42 + y * 0.39, -0.1 + z * 0.48); o.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(x, y, z - 0.35).normalize()); o.updateMatrix(); im.setMatrixAt(n++, o.matrix); }); im.count = n; g.add(im); const h = new THREE.Group(); h.position.set(0, 0.36, 0.34); g.add(h); const hd = sph(0.24, f, 0, 0, 0, 12, 9); hd.scale.z = 1.25; h.add(hd, sph(0.055, DARK, 0, 0.0, 0.32, 7, 5)); [-1, 1].forEach(sg => { eye(h, sg * 0.11, 0.08, 0.2, 0.038); h.add(sph(0.07, f, sg * 0.18, 0.18, -0.04, 7, 5)); const p = sph(0.08, f, sg * 0.2, 0.06, 0.2, 7, 5); g.add(p); }); g.userData.head = h; hitBall(g, 0.7, 0.45); g.scale.setScalar(1.3); return g;
  }
  function bear() {
    const g = new THREE.Group(), c = M('#7a4f33'), l = M('#d3a878'), b = sph(0.5, c, 0, 0.62, 0, 14, 10); b.scale.set(1, 1.12, 0.92); const bl = sph(0.36, l, 0, 0.56, 0.2, 12, 9); bl.scale.set(0.9, 1.05, 0.8); g.add(b, bl); [-1, 1].forEach(sg => { const f = sph(0.19, c, sg * 0.3, 0.14, 0.3, 10, 7); f.scale.set(0.9, 0.8, 1.3); g.add(f, sph(0.09, l, sg * 0.3, 0.16, 0.51, 8, 6)); }); const h = new THREE.Group(); h.position.set(0, 1.3, 0.08); g.add(h); const mz = sph(0.17, l, 0, -0.08, 0.3, 10, 8); mz.scale.set(1.1, 0.8, 1); h.add(sph(0.37, c, 0, 0, 0, 14, 10), mz, sph(0.06, DARK, 0, -0.02, 0.46, 7, 5)); [-1, 1].forEach(sg => { h.add(sph(0.12, c, sg * 0.27, 0.29, 0, 9, 7), sph(0.07, l, sg * 0.27, 0.29, 0.07, 7, 5)); eye(h, sg * 0.14, 0.07, 0.33, 0.045); }); g.userData.head = h;
    g.userData.arms = [-1, 1].map(sg => { const a = new THREE.Group(); a.position.set(sg * 0.42, 0.92, 0.08); const m = sph(0.14, c, 0, -0.24, 0.06, 9, 7); m.scale.set(0.9, 2.0, 0.9); a.add(m); a.rotation.z = sg * 0.35; g.add(a); return a; }); hitBall(g, 1.0, 0.85); g.scale.setScalar(1.05); return g;
  }
  function squirrel() {
    const g = new THREE.Group(), c = M('#b5642f'), l = M('#f6e2c0'), b = sph(0.27, c, 0, 0.36, 0, 12, 9); b.scale.set(0.9, 1.15, 1); g.add(b); const bl = sph(0.18, l, 0, 0.34, 0.13, 10, 8); bl.scale.y = 1.2; g.add(bl); [-1, 1].forEach(sg => { const f = sph(0.1, c, sg * 0.16, 0.06, 0.14, 8, 5); f.scale.z = 1.6; g.add(f, sph(0.07, c, sg * 0.11, 0.42, 0.26, 7, 5)); }); const nut = sph(0.09, M('#6d472b'), 0, 0.44, 0.33, 8, 6); g.add(nut); const cap = cyl(0.03, 0.1, 0.05, 8, M('#3b2a1c'), 0, 0.52, 0.33); g.add(cap); const h = new THREE.Group(); h.position.set(0, 0.78, 0.08); g.add(h); h.add(sph(0.23, c, 0, 0, 0, 12, 9), sph(0.1, l, 0, -0.07, 0.16, 8, 6), sph(0.03, DARK, 0, -0.03, 0.25, 6, 4)); [-1, 1].forEach(sg => { h.add(cone(0.07, 0.2, 7, c, sg * 0.13, 0.25, -0.02)); eye(h, sg * 0.11, 0.04, 0.19, 0.036); }); g.userData.head = h; const t = new THREE.Group(); t.position.set(0, 0.16, -0.2); g.add(t); [[0, 0.1, -0.12, 0.13], [0, 0.32, -0.24, 0.17], [0, 0.58, -0.26, 0.2], [0, 0.82, -0.14, 0.17]].forEach(([x, y, z, r]) => t.add(sph(r, c, x, y, z, 10, 8))); g.userData.tail = t; hitBall(g, 0.75, 0.55); g.scale.setScalar(1.3); return g;
  }
  function deer() {
    const g = new THREE.Group(), c = M('#c08a55'), l = M('#f6e8cf'), d = M('#5a3a22'), b = sph(0.38, c, 0, 0.92, -0.08, 14, 10); b.scale.set(0.8, 0.85, 1.4); g.add(b); legs4(g, 0.06, 0.62, c, d, [[-0.18, 0.28], [0.18, 0.28], [-0.18, -0.42], [0.18, -0.42]]); [[0.27, 1.05, -0.1], [-0.27, 1.08, -0.2], [0.25, 1.12, -0.35], [-0.24, 1.06, 0.1], [0.2, 1.17, 0.1]].forEach(([x, y, z]) => g.add(sph(0.045, l, x, y, z, 6, 4))); const tl = sph(0.09, l, 0, 1.05, -0.6, 7, 5); g.add(tl, logBeam(V3(0, 1.05, 0.32), V3(0, 1.5, 0.52), 0.13, c)); const h = new THREE.Group(); h.position.set(0, 1.6, 0.56); g.add(h); const sn = sph(0.12, c, 0, -0.06, 0.2, 9, 7); sn.scale.z = 1.4; h.add(sph(0.21, c, 0, 0, 0, 12, 9), sn, sph(0.045, DARK, 0, -0.04, 0.36, 6, 5)); [-1, 1].forEach(sg => { const e = sph(0.09, c, sg * 0.26, 0.1, -0.04, 8, 6); e.scale.set(1.5, 0.7, 0.5); h.add(e, logBeam(V3(sg * 0.08, 0.17, -0.04), V3(sg * 0.24, 0.56, -0.1), 0.028, d), logBeam(V3(sg * 0.17, 0.38, -0.07), V3(sg * 0.38, 0.5, 0.02), 0.022, d), logBeam(V3(sg * 0.21, 0.48, -0.09), V3(sg * 0.14, 0.7, -0.02), 0.02, d)); eye(h, sg * 0.13, 0.06, 0.15, 0.04); }); g.userData.head = h; hitBall(g, 1.0, 1.0); g.scale.setScalar(1.0); return g;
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
    ['snail', 'island-02', Math.PI - 0.12, 0.7], ['squirrel', 'island-02', 2.1, 0.74],
    ['bear', 'island-03', Math.PI - 0.1, 0.7], ['frog', 'island-03', 2.0, 0.74],
    ['deer', 'island-04', Math.PI + 0.1, 0.72], ['squirrel', 'island-04', 1.8, 0.74],
    ['duck', 'island-01', Math.PI - 0.5, 1.4], ['duck', 'island-04', Math.PI + 0.5, 1.4], ['duck', 'center', 1.57 - CF, 1.35], ['duck', 'island-02', 0.9, 1.45], ['duck', 'island-03', -1.0, 1.4]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    m = { rabbit, dog, frog, hedgehog, snail, bear, squirrel, deer, duck }[kind]();
    spec.zy = { rabbit: 1.6, dog: 1.5, bear: 2.1, deer: 2.4 }[kind] || 1.2;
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

  /* ---------- 天空：雲、熱氣球、落葉、獨木舟、螢火蟲 ---------- */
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
  // 熱氣球：繞著群島慢慢飄
  const planes = []; const hotTex = [['#e2572b', '#f6e7c4'], ['#3a7fb8', '#f2b33d'], ['#3f8f6a', '#f6e7c4']].map(([a, b]) => drawTex(256, 64, x => { for (let k = 0; k < 12; k++) { x.fillStyle = k % 2 ? a : b; x.fillRect(k * 256 / 12, 0, 22, 64); } x.fillStyle = a; x.fillRect(0, 26, 256, 9); })), hotM = hotTex.map(m => new THREE.MeshStandardMaterial({ map: m, roughness: 0.7, side: THREE.DoubleSide }));
  for (let k = 0; k < (MOBILE ? 5 : 8); k++) { const g = new THREE.Group(), e = lathe([[0.42, -1.5], [0.75, -1.1], [1.35, -0.3], [1.6, 0.5], [1.45, 1.2], [0.9, 1.75], [0.001, 1.95]], hotM[k % 3], 24); g.add(e, box(0.62, 0.45, 0.62, WOODM, 0, -2.5, 0), sph(0.2, flameM[1], 0, -1.75, 0, 8, 6)); [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]].forEach(([x, z]) => g.add(beam(V3(x, -2.3, z), V3(x * 1.4, -1.45, z * 1.4), 0.02, DARK))); g.traverse(o => { o.castShadow = false; o.raycast = () => {}; }); g.scale.setScalar(1.15); scene.add(g); planes.push({ g, rad: 56 + k * 6, y: 14 + (k * 3.7) % 9, ph: k * 1.35, spd: 0.03 - k * 0.0015, dir: k % 2 ? 1 : -1 }); }
  // 落葉：慢慢飄下來
  const RN = MOBILE ? 45 : 90, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(RN * 3), snowCol = new Float32Array(RN * 3), snowV = [];
  for (let k = 0; k < RN; k++) { snowArr.set([(Math.random() - 0.5) * 90, Math.random() * 16, (Math.random() - 0.5) * 90], k * 3); const c = new THREE.Color(['#d9482b', '#e8792c', '#f0a72e', '#c9632a', '#e9c046'][k % 5]); snowCol.set([c.r, c.g, c.b], k * 3); snowV.push(0.5 + Math.random() * 0.7); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3)); snowGeo.setAttribute('color', new THREE.BufferAttribute(snowCol, 3));
  const snowMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  // 掛著燈的獨木舟
  const boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(), hull = lathe([[0.001, 0], [0.45, 0.04], [0.72, 0.28], [0.8, 0.6], [0.72, 0.58], [0.6, 0.3], [0.001, 0.2]], M(['#c8492b', '#2f7f6a', '#d99a2f'][k]), 20); hull.scale.x = 2.9; g.add(hull, box(0.24, 0.07, 1.2, CUT, -0.9, 0.5, 0), box(0.24, 0.07, 1.2, CUT, 0.7, 0.5, 0), cyl(0.04, 0.04, 1.4, 6, LOG, -1.9, 1.1, 0), sph(0.17, glowMat('#ffd98a', 2.6, 0.4), -1.9, 1.85, 0, 9, 7)); const p = logBeam(V3(0.2, 0.3, 1.5), V3(-0.4, 1.0, -0.6), 0.04, WOODM); g.add(p, box(0.32, 0.05, 0.5, WOODM, 0.32, 0.18, 1.75)); g.traverse(o => { o.castShadow = false; }); scene.add(g); boats.push({ g, rad: 40 + k * 10, ph: k * 2.1, spd: 0.035 - k * 0.006 });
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
  let bgHex = '#edf5ee';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 1.35, n);
    hemi.color.set('#fdfcf2').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#aab0dc'), n);
    hemi.groundColor.set('#cfd2b4').lerp(new THREE.Color('#38426a'), n);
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
    sea.material.color.set('#ffffff').lerp(new THREE.Color('#ffc9a0'), w * 0.45).lerp(new THREE.Color('#7f92bc'), n); steamMat.opacity = lerp(0.6, 0.3, n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#0a1226'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#62b4e6').lerp(new THREE.Color('#d9845a'), w * 0.7).lerp(new THREE.Color('#0f1a48'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#6fae83'), 0.6).lerp(new THREE.Color('#22345a'), curN); silhouettes.userData.rim.color.copy(cA).lerp(new THREE.Color('#93b4cc'), 0.6).lerp(new THREE.Color('#34456f'), curN);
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
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過大帳篷與雲海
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
        case 'frog': { const hp = sleep ? 0 : Math.max(0, Math.sin(t * 2.2)) ** 3 * 0.55; m.position.set(a.cx, SURF + hp, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.6; m.userData.sac.scale.setScalar(sleep ? 0.8 : 1 + Math.max(0, Math.sin(t * 4.4 + 2)) * 0.5); break; }
        case 'hedgehog': { m.position.set(a.cx + (sleep ? 0 : Math.sin(t * 0.3) * 0.35), SURF, a.cz); m.rotation.y = 0.7 + Math.sin(t * 0.3) * 0.4; m.userData.head.position.z = sleep ? 0.2 : 0.34; m.userData.head.rotation.x = sleep ? 0.3 : Math.sin(t * 5) * 0.08; break; }
        case 'bear': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.25) * 0.4; m.userData.head.rotation.x = sleep ? 0.45 : Math.sin(t * 0.8) * 0.08; m.userData.arms[1].rotation.x = sleep ? 0 : -1.2 - Math.sin(t * 2.4) * 0.35; m.userData.arms[0].rotation.x = sleep ? 0 : -0.3; break; }
        case 'squirrel': { const hp = sleep ? 0 : Math.max(0, Math.sin(t * 2.6)) ** 2 * 0.2; m.position.set(a.cx + (sleep ? 0 : Math.sin(t * 0.45) * 0.4), SURF + hp, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.45) * 0.6; m.userData.tail.rotation.x = sleep ? 0.5 : Math.sin(t * 2.6) * 0.18; m.userData.head.rotation.x = sleep ? 0.4 : Math.sin(t * 6) * 0.06; break; }
        case 'deer': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.2) * 0.4; m.userData.head.rotation.x = sleep ? 0.5 : Math.max(0, Math.sin(t * 0.5)) * 0.5; m.userData.head.rotation.y = sleep ? 0 : Math.sin(t * 0.7) * 0.25; break; }
        case 'dog': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.4; m.userData.tail.rotation.z = sleep ? 0 : Math.sin(t * 16) * 0.5; m.userData.head.rotation.z = sleep ? 0.2 : Math.sin(t * 1.2) * 0.12; m.userData.tongue.scale.z = sleep ? 0.2 : 1 + Math.sin(t * 14) * 0.25; break; }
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

    // 天空、熱氣球、落葉、水面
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
