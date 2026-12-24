// 3D 熱呼呼火鍋群島（Three.js r160）：火鍋料小島、地標（銅火鍋、溫度計、加熱台、沙灘海水、冰塊鍋、營火）、筷子橋、居民、動物、冒險者、鍋壁與大溫度計遠景、熱氣球與湯匙船、日夜燈光、運鏡、地面漫遊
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
  scene.background = new THREE.Color('#fff3e0');
  scene.fog = new THREE.Fog('#fff3e0', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#8fb0cf') }, hor: { value: new THREE.Color('#fff3e0') } };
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
  /* ---------- 遠景：銅鍋的鍋壁、大溫度計、湯勺、浮在湯裡的火鍋料 ---------- */
  const V3 = (a, b, c) => new THREE.Vector3(a, b, c);
  const VOLC = new THREE.Vector3(-34, 0, -150);
  const CANDY = ['#ff6b4a', '#ffc93d', '#7cc24a', '#ff9fb6', '#ff9a3d', '#4fb3a5', '#fff3d6'];
  const DARK = M('#4a2c22'), GOLDM = M('#eda04a', { metalness: 0.15, roughness: 0.35 }), STEEL = M('#d3dae0', { metalness: 0.45, roughness: 0.35 }), WOOD = M('#c08a52'), BAMB = M('#e3bf82'), REDL = M('#d63a2a', { roughness: 0.3 });
  const poolMat = new THREE.MeshStandardMaterial({ color: '#ff8a3d', emissive: '#c4401a', emissiveIntensity: 0.2, roughness: 0.2, flatShading: true });
  glowMats.push({ m: poolMat, max: 0.6, base: 0.2 });
  const steamMat = new THREE.SpriteMaterial({ map: haloTex('rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, opacity: 0.6 });
  function steam(g, x, y, z, s, n = 4, h = 3) {      // 往上飄的熱氣
    const a = []; for (let k = 0; k < (MOBILE ? Math.ceil(n / 2) : n); k++) { const p = new THREE.Sprite(steamMat); p.raycast = () => {}; g.add(p); a.push(p); }
    const o = { on: 1 }; anims.push(t => a.forEach((p, k) => { const u = (t * 0.16 * motion + k / a.length) % 1, r = Math.sin(u * Math.PI) * s * (0.6 + u) * o.on; p.visible = r > 0.02; p.scale.set(r, r, 1); p.position.set(x + Math.sin(u * 5 + k * 2) * s * 0.25, y + u * h, z + Math.cos(u * 4 + k) * s * 0.15); })); return o;
  }
  function fire(g, x, y, z, s) {      // 會晃動的火焰
    const q = new THREE.Group(); q.position.set(x, y, z); g.add(q); [['#ff5a26', 0.42, 1.2, 0], ['#ff9a2e', 0.3, 0.95, 0.06], ['#ffe066', 0.17, 0.62, 0.12]].forEach(([c, r, h, d], k) => { const m = cone(r * s, h * s, 7, glowMat(c, 2.2, 0.9), 0, h * s / 2, d * s); m.castShadow = false; q.add(m); anims.push(t => { const v = 1 + Math.sin(t * 9 * motion + k * 2 + x) * 0.13; m.scale.set(1, v, 1); m.position.y = h * s / 2 * v; m.rotation.z = Math.sin(t * 6 * motion + k) * 0.07; }); }); return q;
  }
  const lathe = (pts, seg, mat, x, y, z) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), mat, x, y, z);
  const far = (x, z) => { const g = new THREE.Group(); g.position.set(x, SEA - 0.6, z); g.rotation.y = Math.atan2(-x, -z); return g; };
  const flat = g => { g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); scene.add(g); return g; };
  function farThermo(x, z) {        // 遠方的大溫度計，紅色液柱慢慢升降
    const g = far(x, z); g.add(cyl(9, 10, 6, 32, M('#f6ead2'), 0, 2, 0), box(17, 58, 3, M('#fffaf0'), 0, 34, -1.5), box(18.4, 2, 4, GOLDM, 0, 63, -1.5), sph(6.4, glowMat('#ff4a30', 0.9, 0.35), 0, 9, 2.5, 20, 14), cyl(3.1, 3.1, 48, 18, glassM('#dff1ff', 0.45), 0, 37, 1.5)); const c = cyl(1.9, 1.9, 1, 14, glowMat('#ff4a30', 0.9, 0.35), 0, 12, 1.5); g.add(c);
    for (let k = 0; k <= 20; k++) g.add(box(k % 5 ? 2.2 : 3.8, 0.4, 0.3, DARK, k % 5 ? 5.4 : 6, 18 + k * 2, 0.2)); anims.push(t => { const h = 14 + (0.5 + 0.5 * Math.sin(t * 0.35 * motion)) * 34; c.scale.y = h; c.position.y = 12 + h / 2; }); return flat(g);
  }
  function farBall(x, z, r, col, col2) { const g = far(x, z), b = sph(r, M(col), 0, r * 0.35, 0, 18, 13); g.add(b); if (col2) for (let k = 0; k < 9; k++) { const a = k * 2.4, e = 0.4 + (k % 3) * 0.35; g.add(sph(r * 0.12, M(col2), Math.cos(a) * Math.cos(e) * r * 0.95, r * 0.35 + Math.sin(e) * r * 0.95, Math.sin(a) * Math.cos(e) * r * 0.95, 6, 5)); } anims.push(t => { b.position.y = r * 0.35 + Math.sin(t * 0.8 * motion + x) * 0.4; }); return flat(g); }
  function farTofu(x, z, s) { const g = far(x, z); g.rotation.y += 0.6; g.add(box(12 * s, 9 * s, 12 * s, M('#fff6e0'), 0, 2.5 * s, 0), box(12.3 * s, 0.8 * s, 12.3 * s, M('#e6b566'), 0, 7.2 * s, 0)); return flat(g); }
  function farMush(x, z, s) { const g = far(x, z); g.scale.setScalar(s); g.add(cyl(3, 3.8, 12, 16, M('#fff1d8'), 0, 5, 0)); const c = mesh(new THREE.SphereGeometry(9, 24, 10, 0, TAU, 0, Math.PI / 2), M('#a8683c'), 0, 10, 0); c.scale.y = 0.75; g.add(c, cyl(8.8, 8.2, 0.8, 24, M('#f3dcb8'), 0, 10, 0)); for (let k = 0; k < 6; k++) { const [a, b] = polar(k * TAU / 6, 5); g.add(sph(1.1, M('#f8e6c6'), a, 15.2, b, 7, 5)); } return flat(g); }
  function farLadle(x, z) { const g = far(x, z); g.add(mesh(new THREE.SphereGeometry(11, 24, 10, 0, TAU, Math.PI / 2, Math.PI / 2), M('#d3dae0', { metalness: 0.45, roughness: 0.35, side: THREE.DoubleSide }), 0, 8, 0), beam(V3(0, 8, -10), V3(6, 62, -46), 1.3, STEEL)); return flat(g); }
  farThermo(VOLC.x, VOLC.z);
  hiOnly.push(farMush(70, -128, 1.5), farTofu(-118, -96, 1.5), farBall(132, -52, 11, '#b98a68'), farBall(112, -68, 8, '#c79a78'), farBall(-138, 22, 11, '#ffb199', '#ff7a5c'), farLadle(24, -170), farMush(-96, 112, 1.2), farTofu(118, 84, 1.3));
  // 鍋壁：整片海就在一個大銅鍋裡
  const silMat = new THREE.MeshBasicMaterial({ color: '#d9a07a', fog: false, side: THREE.DoubleSide });
  const silhouettes = new THREE.Group(); scene.add(silhouettes);
  { const w = mesh(new THREE.CylinderGeometry(232, 222, 38, 72, 1, true), silMat, 0, SEA + 9, 0, false), r = mesh(new THREE.TorusGeometry(233, 4, 8, 72), new THREE.MeshBasicMaterial({ color: '#c47a45', fog: false }), 0, SEA + 28, 0, false); r.rotation.x = Math.PI / 2; w.receiveShadow = r.receiveShadow = false; silhouettes.add(w, r); silhouettes.userData.rim = r.material; }
  hiOnly.push(silhouettes);
  /* ---------- 海與浪花 ---------- */
  const brothTex = drawTex(2048, 2048, (x, w) => {
    const c = w / 2, R = c * 0.995, S = () => { x.beginPath(); x.moveTo(c, c - R); x.bezierCurveTo(c + R * 0.62, c - R * 0.62, c + R * 0.2, c - R * 0.12, c, c); x.bezierCurveTo(c - R * 0.2, c + R * 0.12, c - R * 0.62, c + R * 0.62, c, c + R); };
    x.beginPath(); x.arc(c, c, R, 0, TAU); x.clip(); x.fillStyle = '#ffe4a6'; x.fillRect(0, 0, w, w); S(); x.arc(c, c, R, Math.PI / 2, -Math.PI / 2, true); x.closePath(); x.fillStyle = '#d9512e'; x.fill();
    for (let k = 0; k < 1500; k++) { const a = hash1(k) * TAU, r = Math.sqrt(hash1(k + 2000)) * R, px = c + Math.cos(a) * r, py = c + Math.sin(a) * r, q = 1.5 + hash1(k + 4000) * 6; x.fillStyle = x.isPointInPath(px, py) ? (k % 3 ? 'rgba(255,150,60,.5)' : 'rgba(178,52,24,.4)') : (k % 3 ? 'rgba(255,250,232,.65)' : 'rgba(240,196,110,.55)'); const pth = new Path2D(); pth.arc(px, py, q, 0, TAU); x.fill(pth); }
    S(); x.strokeStyle = '#a85a30'; x.lineWidth = 26; x.stroke(); S(); x.strokeStyle = '#e8a878'; x.lineWidth = 12; x.stroke();
  });
  const seaGeo = new THREE.PlaneGeometry(448, 448, 64, 64);
  const table = new THREE.Mesh(new THREE.CircleGeometry(450, 48), new THREE.MeshStandardMaterial({ color: '#b98052', roughness: 0.9 })); table.rotation.x = -Math.PI / 2; table.position.y = -12; scene.add(table);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', map: brothTex, emissive: '#ffffff', emissiveMap: brothTex, emissiveIntensity: 0.16, alphaTest: 0.5, flatShading: true, roughness: 0.35 }));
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

  /* ---------- 島的底座：五座小島是火鍋料切片，中央島是大蒸籠 ---------- */
  const ringArc = (x, r, w, col, a0 = 0, a1 = TAU) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(512, 512, r, a0, a1); x.stroke(); };
  const TOPS = {
    21: x => {       // 玉米：一圈一圈的玉米粒
      x.fillStyle = '#f6d98a'; x.fillRect(0, 0, 1024, 1024); for (let j = 0; j < 7; j++) { const r = 150 + j * 54, n = Math.round(r * TAU / 62); for (let k = 0; k < n; k++) { const a = (k + (j % 2) * 0.5) / n * TAU; x.save(); x.translate(512 + Math.cos(a) * r, 512 + Math.sin(a) * r); x.rotate(a); x.fillStyle = (k * 7 + j * 3) % 5 ? '#ffe79a' : '#ffeeb8'; x.strokeStyle = '#efc65a'; x.lineWidth = 4; x.beginPath(); x.roundRect ? x.roundRect(-22, -26, 44, 52, 16) : x.rect(-22, -26, 44, 52); x.fill(); x.stroke(); x.restore(); } } x.fillStyle = '#fff4d4'; x.beginPath(); x.arc(512, 512, 118, 0, TAU); x.fill(); },
    22: x => {       // 蓮藕：一圈圓孔
      x.fillStyle = '#fbf0e2'; x.fillRect(0, 0, 1024, 1024); ringArc(x, 488, 46, '#e3c3a4'); for (let k = 0; k < 9; k++) { const a = k * TAU / 9, px = 512 + Math.cos(a) * 325, py = 512 + Math.sin(a) * 325; x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = '#dcb99a'; x.beginPath(); x.ellipse(0, 0, 92, 62, 0, 0, TAU); x.fill(); x.fillStyle = '#e9cdb2'; x.beginPath(); x.ellipse(8, 6, 76, 48, 0, 0, TAU); x.fill(); x.restore(); } x.strokeStyle = 'rgba(214,180,148,.55)'; x.lineWidth = 3; for (let k = 0; k < 40; k++) { const a = k * TAU / 40; x.beginPath(); x.moveTo(512 + Math.cos(a) * 415, 512 + Math.sin(a) * 415); x.lineTo(512 + Math.cos(a) * 462, 512 + Math.sin(a) * 462); x.stroke(); } },
    23: x => {       // 香菇：切了星形刻花
      const g = x.createRadialGradient(512, 512, 60, 512, 512, 512); g.addColorStop(0, '#d8ab7c'); g.addColorStop(1, '#bd8758'); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024); x.fillStyle = '#fff0da'; for (let k = 0; k < 3; k++) { x.save(); x.translate(512, 512); x.rotate(k * Math.PI / 3); x.beginPath(); x.moveTo(-440, 0); x.quadraticCurveTo(0, -78, 440, 0); x.quadraticCurveTo(0, 78, -440, 0); x.fill(); x.restore(); } ringArc(x, 498, 20, '#a87148'); },
    24: x => {       // 魚板：粉紅漩渦
      x.fillStyle = '#fffaf5'; x.fillRect(0, 0, 1024, 1024); x.strokeStyle = '#ff9fbe'; x.lineWidth = 58; x.lineCap = 'round'; x.beginPath(); for (let k = 0; k <= 260; k++) { const u = k / 260, a = u * TAU * 2.4, r = 40 + u * 370; const px = 512 + Math.cos(a) * r, py = 512 + Math.sin(a) * r; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); ringArc(x, 496, 30, '#ffd3e0'); },
    25: x => {       // 紅蘿蔔：放射紋和淺色的心
      const g = x.createRadialGradient(512, 512, 40, 512, 512, 512); g.addColorStop(0, '#ffdca0'); g.addColorStop(0.34, '#ffc274'); g.addColorStop(0.36, '#ffa95c'); g.addColorStop(1, '#ffb676'); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024); x.strokeStyle = 'rgba(255,226,176,.75)'; x.lineWidth = 7; for (let k = 0; k < 30; k++) { const a = k * TAU / 30; x.beginPath(); x.moveTo(512 + Math.cos(a) * 200, 512 + Math.sin(a) * 200); x.lineTo(512 + Math.cos(a) * (k % 2 ? 380 : 450), 512 + Math.sin(a) * (k % 2 ? 380 : 450)); x.stroke(); } ringArc(x, 182, 10, '#ff9440'); ringArc(x, 498, 20, '#f58a35'); }
  };
  const steamerTex = drawTex(1024, 1024, x => {      // 蒸籠：竹片和蒸籠紙
    x.fillStyle = '#e9c88e'; x.fillRect(0, 0, 1024, 1024); for (let k = 0; k < 22; k++) { x.fillStyle = k % 2 ? '#f0d5a2' : '#e3bf82'; x.fillRect(0, k * 47, 1024, 40); } x.fillStyle = '#fff8e8'; x.beginPath(); x.arc(512, 512, 330, 0, TAU); x.fill(); x.fillStyle = '#ecd2a0'; for (let j = 0; j < 3; j++) for (let k = 0; k < 10 + j * 8; k++) { const a = k * TAU / (10 + j * 8), r = 165 + j * 62; x.beginPath(); x.arc(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 11, 0, TAU); x.fill(); } ringArc(x, 330, 7, '#d9b071'); ringArc(x, 494, 36, '#cf9f5e');
  });
  const SIDE = { 21: ['#f5c23a', '#ffd95e'], 22: ['#ecd3b8', '#d7b08c'], 23: ['#a86d42', '#f4dfbf'], 24: ['#fff4ee', '#ffb6cc'], 25: ['#f5822e', '#ff9d4d'] };
  function buildIsland(R, seed, lushSide, facing, round) {
    const g = new THREE.Group(), r = rng(seed);
    const foamM = new THREE.MeshBasicMaterial({ color: '#fff6e6', transparent: true, opacity: 0.35, depthWrite: false });
    const top = mesh(new THREE.CircleGeometry(R * 1.04, 56), new THREE.MeshStandardMaterial({ map: round ? steamerTex : drawTex(1024, 1024, TOPS[seed]), roughness: 0.9 }), 0, SURF - 0.02, 0, false); top.rotation.x = -Math.PI / 2; g.add(top);
    if (round) {       // 竹蒸籠：兩條箍、一圈竹釘
      g.add(cyl(R * 1.06, R * 1.06, 3.4, 56, M('#e3bf82'), 0, -1.2, 0), cyl(R * 1.09, R * 1.09, 0.42, 56, M('#b57f43'), 0, 0.26, 0), cyl(R * 1.09, R * 1.09, 0.3, 56, M('#b57f43'), 0, -0.62, 0));
      for (let k = 0; k < 40; k++) { const [x, z] = polar(k * TAU / 40, R * 1.07); const l = k % 2 ? box(0.14, 0.5, 0.14, M('#c8955a'), x, -0.18, z) : sph(0.12, glowMat(CANDY[k % 7], 2.2, 0.25), x, -0.18, z, 7, 5); l.castShadow = false; g.add(l); }
    } else {
      const [c1, c2] = SIDE[seed], m = M(c1); g.add(cyl(R * 1.04, seed === 23 ? R * 0.72 : R * 0.98, 3.0, 48, m, 0, SURF - 1.55, 0));
      if (seed === 21) { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.44, 8, 6), M(c2), 96), mx = new THREE.Matrix4(); for (let k = 0; k < 96; k++) { const a = (k % 48) / 48 * TAU + (k > 47 ? 0.065 : 0); mx.setPosition(Math.cos(a) * R * 1.0, k > 47 ? -0.72 : 0.02, Math.sin(a) * R * 1.0); im.setMatrixAt(k, mx); } g.add(im); }
      if (seed === 23) g.add(cyl(R * 1.05, R * 1.05, 0.34, 48, M('#8f5a35'), 0, 0.28, 0), cyl(R * 0.42, R * 0.5, 1.6, 24, M(c2), 0, -1.6, 0));
      if (seed === 24) for (let k = 0; k < 28; k++) { const [x, z] = polar(k * TAU / 28, R * 0.99); g.add(cyl(0.5, 0.5, 2.0, 10, k % 2 ? M(c1) : M(c2), x, -0.52, z)); }
      if (seed === 22 || seed === 25) g.add(cyl(R * 1.052, R * 1.052, 0.26, 48, M(c2), 0, -0.1, 0));
    }
    const f = mesh(new THREE.RingGeometry(R * 1.1, R * 1.22, 48), foamM, 0, SEA + 0.4, 0, false); f.rotation.x = -Math.PI / 2; g.add(f); foams.push({ m: f, ph: r() * 6 });
    for (let k = 0; k < 10; k++) { const [x, z] = polar(lushSide + (r() - 0.5) * 2, R * (0.64 + r() * 0.26)), o = mesh(new THREE.TorusGeometry(0.15 + r() * 0.06, 0.045, 5, 12), M(k % 2 ? '#5fae3e' : '#8fd05a'), x, SURF + 0.03, z, false); o.rotation.x = Math.PI / 2; g.add(o); }      // 蔥花
    for (let k = 0; k < 12; k++) { const [x, z] = polar(k * TAU / 12 + 0.13, R * 0.965), l = sph(0.09, glowMat(CANDY[k % 7], 2.2, 0.15), x, SURF + 0.05, z, 7, 5); l.castShadow = false; g.add(l); }
    return { g, r };
  }
  function ripplePool(g, x, y, z, rad) {          // 冒泡的熱湯池：熱湯從中間上升，往外流再下沉（對流）
    g.add(cyl(rad * 1.05, rad * 0.9, 0.42, 26, M('#8a4b2a'), x, y + 0.21, z), cyl(rad * 0.95, rad * 0.95, 0.06, 26, poolMat, x, y + 0.42, z));
    const bs = []; for (let k = 0; k < 9; k++) { const b = sph(0.1, M(k % 3 ? '#ffd08a' : '#fff3dc'), x, y, z, 8, 6); b.castShadow = false; g.add(b); bs.push(b); }
    anims.push(t => bs.forEach((b, k) => { const u = (t * 0.35 * motion + k / 9) % 1, a = k * 2.4, d = u * rad * 0.85; b.position.set(x + Math.cos(a) * d, y + 0.46, z + Math.sin(a) * d); b.scale.setScalar(Math.sin(u * Math.PI) * 1.2 + 0.05); })); steam(g, x, y + 0.6, z, rad * 1.1, 3, 2);
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#fffaf0'), s2 = M('#e8553a');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = cyl(0.33, 0.33, 0.05, 16, k % 2 ? s1 : s2, x, SURF + 0.025, z); s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = box(0.5, 0.05, 0.5, s1, x, SURF + 0.03, z); s.rotation.y = -facing; s.castShadow = false; g.add(s); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#c98a4b'), n = 7, rr = R * 0.88;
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
  function hihat(g, x, z, rot) {     // 小火爐上的小湯鍋
    const q = grp(x, z, rot); q.add(cyl(0.5, 0.62, 0.5, 14, M('#5c6470'), 0, 0.25, 0)); fire(q, 0, 0.5, 0, 0.42); [0, 1, 2].forEach(k => { const [a, b] = polar(k * TAU / 3, 0.45); q.add(box(0.07, 0.4, 0.07, DARK, a, 0.65, b)); }); q.add(lathe([[0.01, 0], [0.55, 0], [0.72, 0.5], [0.78, 0.52]], 20, M('#d3dae0', { metalness: 0.4, roughness: 0.4, side: THREE.DoubleSide }), 0, 0.85, 0), cyl(0.66, 0.66, 0.05, 20, poolMat, 0, 1.22, 0), box(0.24, 0.07, 0.3, DARK, -0.88, 1.25, 0), box(0.24, 0.07, 0.3, DARK, 0.88, 1.25, 0)); steam(q, 0, 1.4, 0, 0.8, 3, 1.6); g.add(q);
  }
  function bench(g, x, z, rot) {
    const q = grp(x, z, rot), w = M('#e3a35c');
    q.add(box(1, 0.08, 0.36, w, 0, 0.38, 0)); q.add(box(1, 0.3, 0.06, w, 0, 0.6, -0.16));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {       // 疊起來的小蒸籠
    [[0, 0, 0, 0.52, 3], [1.05, 0, 0.3, 0.42, 2]].forEach(([a, , c, r, n]) => { for (let k = 0; k < n; k++) g.add(cyl(r, r, 0.3, 18, BAMB, x + a, SURF + 0.17 + k * 0.34, z + c), cyl(r * 1.05, r * 1.05, 0.07, 18, M('#b57f43'), x + a, SURF + 0.32 + k * 0.34, z + c)); g.add(cone(r * 1.05, 0.22, 18, BAMB, x + a, SURF + 0.12 + n * 0.34 + 0.1, z + c), sph(0.07, M('#b57f43'), x + a, SURF + n * 0.34 + 0.32, z + c, 7, 5)); });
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
  function tree(g, x, z, s) {      // 金針菇和青蔥
    const q = grp(x, z, x * 3), rr = rng(Math.round(Math.abs(x * 97 + z * 31)) + 3), st = M('#fff1d8'), cp = M('#ffe2ae'), gr = M('#5fae3e'), wh = M('#f3f8e6'); for (let k = 0; k < 11; k++) { const [a, b] = polar(k * 2.4, 0.09 * Math.sqrt(k) * s * 1.6), h = (1.1 + rr() * 1.0) * s, t = V3(a * 2.1, h, b * 2.1); q.add(beam(V3(a, 0, b), t, 0.055 * s, st)); const c = mesh(new THREE.SphereGeometry(0.17 * s, 10, 6, 0, TAU, 0, Math.PI / 2), cp, t.x, t.y - 0.02, t.z); q.add(c); }
    [[0.5, 0.2, 2.3], [0.62, -0.12, 1.8]].forEach(([a, b, h]) => q.add(beam(V3(a * s, 0, b * s), V3(a * 1.05 * s, h * 0.4 * s, b * s), 0.085 * s, wh), beam(V3(a * 1.05 * s, h * 0.4 * s, b * s), V3(a * 1.35 * s, h * s, b * 1.4 * s), 0.075 * s, gr))); q.add(cyl(0.42 * s, 0.5 * s, 0.24 * s, 14, M('#d63a2a'), 0, 0.12 * s, 0)); g.add(q);
  }
  function plum(g, x, z, s) {      // 花椰菜樹
    const q = grp(x, z, x), t = M('#b9d98a'), l = [M('#4f9a3e'), M('#63b04c')]; q.add(cyl(0.2 * s, 0.3 * s, 1.1 * s, 9, t, 0, 0.55 * s, 0)); [[0, 1.75, 0, 0.55], [0.45, 1.35, 0.1, 0.42], [-0.42, 1.4, 0.15, 0.42], [0.05, 1.35, -0.42, 0.42], [0.05, 1.3, 0.45, 0.38]].forEach(([a, b, c, r], k) => { q.add(beam(V3(0, 0.8 * s, 0), V3(a * s, b * s, c * s), 0.1 * s, t), ico(r * s, l[k % 2], a * s, b * s + 0.1, c * s, 1)); }); g.add(q); return q;
  }
  function bottles(g, x, z) {  // 熱到冷的四杯飲料
    const q = grp(x, z, 0.3); q.add(box(3.0, 0.2, 0.9, WOOD, 0, 0.1, 0)); ['#e8452e', '#ff9a3d', '#7cc9e8', '#3f86d8'].forEach((c, k) => { const px = -1.05 + k * 0.7, w = cyl(0.23, 0.19, 0.62, 14, M(c, { transparent: true, opacity: 0.85, roughness: 0.2 }), px, 0.54, 0), b = cyl(0.27, 0.22, 0.85, 14, glassM('#e6f6ff', 0.3), px, 0.64, 0); w.castShadow = b.castShadow = false; q.add(w, b); if (k < 2) steam(q, px, 1.1, 0, 0.55, 3, 1.3); else [[0.06, 0.05], [-0.08, -0.04]].forEach(([a, e]) => { const i2 = box(0.15, 0.15, 0.15, M('#ffffff'), px + a, 0.87, e); i2.rotation.y = a * 9; q.add(i2); }); }); g.add(q);
  }
  function triArch(g, x, z, rot) {     // 蝦子拱門
    const q = grp(x, z, rot), n = 9; for (let k = 0; k <= n; k++) { const a = Math.PI * (0.02 + 0.96 * k / n), r = 0.42 - k * 0.022, o = sph(r, M(k % 2 ? '#ff9a7a' : '#ff7a5c'), Math.cos(a) * 1.3, 0.35 + Math.sin(a) * 1.9, 0, 12, 9); o.scale.z = 0.95; q.add(o); } [-1, 1].forEach(sg => { eye(q, 1.42, 0.62, sg * 0.36, 0.06); q.add(beam(V3(1.6, 0.6, sg * 0.15), V3(2.15, 1.6, sg * 0.5), 0.02, M('#ff7a5c')), box(0.5, 0.06, 0.26, M('#ff6b4a'), -1.5, 0.12, sg * 0.18)); }); g.add(q); return q;
  }
  function drumSticks(g, x, z, r, rad) {      // 醬料碟
    const q = grp(x, z, r() * 6.28); q.add(lathe([[0.01, 0.05], [0.5, 0.05], [0.85, 0.32], [0.9, 0.32]], 24, M('#f7fbff', { side: THREE.DoubleSide, roughness: 0.4 }), 0, 0, 0), cyl(0.72, 0.6, 0.05, 24, M('#6b2f1a', { roughness: 0.3 }), 0, 0.24, 0)); for (let k = 0; k < 8; k++) { const [a, b] = polar(k * 2.4, 0.18 + (k % 3) * 0.17), o = mesh(new THREE.TorusGeometry(0.07, 0.025, 5, 9), M(k % 3 ? '#7cc24a' : '#ff5a3a'), a, 0.28, b, false); o.rotation.x = Math.PI / 2; q.add(o); } g.add(q);
  }
  function cottage(g, x, z, rot, wall, roof) {     // 砂鍋小屋
    const q = grp(x, z, rot); q.add(cyl(0.95, 0.75, 1.1, 20, M('#c98a5b'), 0, 0.55, 0), cyl(1.0, 1.0, 0.16, 20, M(roof), 0, 1.12, 0)); const d = mesh(new THREE.SphereGeometry(0.98, 20, 8, 0, TAU, 0, Math.PI / 2), M(roof), 0, 1.18, 0); d.scale.y = 0.55; q.add(d, sph(0.16, M('#c98a5b'), 0, 1.82, 0, 9, 7), box(0.4, 0.66, 0.1, M('#7a4a26'), -0.28, 0.36, 0.82), sph(0.04, GOLDM, -0.15, 0.36, 0.89, 6, 5)); const w = cyl(0.19, 0.19, 0.08, 16, glowMat('#ffe9a8', 2.0, 0.1), 0.38, 0.66, 0.8); w.rotation.x = Math.PI / 2; q.add(w); [-1, 1].forEach(sg => q.add(sph(0.2, M('#a86d42'), sg * 1.0, 0.85, 0, 8, 6))); steam(q, 0.35, 1.7, 0, 0.7, 3, 1.8); g.add(q); return q;
  }
  function cello(g, x, z, rot) {     // 大湯勺和漏勺
    const q = grp(x, z, rot); q.add(cyl(0.95, 1.05, 0.5, 18, WOOD, 0, 0.25, 0), cyl(1.0, 1.0, 0.12, 18, M('#8a5a30'), 0, 0.5, 0)); [[-0.4, 0.14, false], [0.42, -0.16, true]].forEach(([px, tl, hole]) => { const s = new THREE.Group(); s.position.set(px, 0.4, 0); s.rotation.z = tl; const m = M('#d3dae0', { metalness: 0.4, roughness: 0.35, side: THREE.DoubleSide }); s.add(cyl(0.06, 0.06, 2.9, 8, STEEL, 0, 1.45, 0)); const b = mesh(new THREE.SphereGeometry(0.52, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2), m, 0, 3.2, 0.1); b.rotation.x = 1.1; s.add(b); if (hole) for (let k = 0; k < 5; k++) { const [a, c] = polar(k * TAU / 5, 0.22); s.add(sph(0.05, DARK, a, 3.2 + c, 0.52, 6, 4)); } q.add(s); anims.push(t => { s.rotation.z = tl + Math.sin(t * 1.2 * motion + px * 5) * 0.03; }); }); g.add(q); return q;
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
    const aw = box(1.6, 0.08, 1.0, M(k ? '#3f9a5a' : '#e8553a'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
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
    boat.add(box(0.8, 0.3, 1.8, M('#e8553a'), 0, 0, 0)); boat.add(box(0.66, 0.06, 1.6, M('#d9b58a'), 0, 0.16, 0));
    q.add(boat);
    anims.push(t => { boat.rotation.z = Math.sin(t * 1.4 + a) * 0.06 * motion; boat.position.y = SEA - SURF + 0.3 + Math.sin(t * 1.1 + a) * 0.05 * motion; });
    g.add(q); return q;
  }

  /* ---------- 地標 ---------- */
  const towerPanels = {};
  function liveTag(g, x, y, z, s, col) {      // 文字會變的小牌子
    const c = document.createElement('canvas'); c.width = 320; c.height = 96; const k = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); p.scale.set(s, s * 0.3, 1); p.position.set(x, y, z); p.raycast = () => {}; g.add(p); let old = null;
    return (str, cl) => { const key = str + cl; if (key === old) return; old = key; k.clearRect(0, 0, 320, 96); k.fillStyle = cl || col; k.beginPath(); k.roundRect ? k.roundRect(4, 4, 312, 88, 30) : k.rect(4, 4, 312, 88); k.fill(); k.fillStyle = '#fff'; k.font = `700 48px ${TF}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(str, 160, 51); t.needsUpdate = true; };
  }
  function column(g, x, y, z, h, r, col) {      // 溫度柱：u＝0～1
    g.add(sph(r * 2.1, glowMat(col, 0.9, 0.25), x, y, z, 14, 10)); const gl = cyl(r * 1.5, r * 1.5, h, 12, glassM('#eaf6ff', 0.4), x, y + h / 2, z); gl.castShadow = false; const c = cyl(r, r, 1, 10, glowMat(col, 0.9, 0.25), x, y, z); g.add(gl, c, sph(r * 1.5, glassM('#eaf6ff', 0.4), x, y + h, z, 10, 7)); return u => { const v = Math.max(0.05, u * h); c.scale.y = v; c.position.y = y + v / 2; };
  }
  const bubblesIn = (q, n, col) => { const a = []; for (let k = 0; k < n; k++) { const b = sph(0.07, M(col || '#ffffff'), 0, 0, 0, 7, 5); b.castShadow = false; q.add(b); a.push(b); } return a; };
  function landTower() {       // 中央：炭火銅火鍋
    const q = grp(0, 0, 0), cu = M('#e89050', { metalness: 0.12, roughness: 0.35, side: THREE.DoubleSide }); q.add(cyl(2.8, 2.9, 0.3, 36, WOOD, 0, 0.15, 0), cyl(1.95, 2.35, 2.5, 30, cu, 0, 1.5, 0), cyl(2.42, 2.42, 0.2, 30, GOLDM, 0, 0.42, 0));
    C.islands.forEach(isl => {      // 五面發光面板：拿到島章會亮
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]), m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true }), f = new THREE.Group(); f.position.set(Math.cos(a) * 2.2, 1.55, Math.sin(a) * 2.2); f.rotation.y = faceOut(a); q.add(f); const a1 = box(1.3, 1.95, 0.2, GOLDM, 0, 0, 0), a2 = box(1.08, 1.72, 0.24, m, 0, 0, 0.05); a1.rotation.x = a2.rotation.x = -0.16; f.add(a1, a2); towerPanels[isl.id] = m;
    });
    q.add(lathe([[1.6, 2.7], [2.5, 3.0], [3.15, 3.9], [3.3, 4.9], [3.5, 5.0], [3.5, 5.12], [3.2, 5.1], [3.0, 4.2]], 36, cu, 0, 0, 0)); const br = mesh(new THREE.RingGeometry(1.0, 3.2, 40), new THREE.MeshStandardMaterial({ map: drawTex(512, 512, (x, w) => { x.fillStyle = '#e2542c'; x.fillRect(0, 0, w, w); x.fillStyle = '#fbe6bd'; x.beginPath(); x.arc(256, 256, 256, Math.PI / 2, -Math.PI / 2); x.fill(); for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(255,176,60,.6)'; x.beginPath(); x.arc(270 + hash1(k) * 230, hash1(k + 50) * 512, 5 + hash1(k + 9) * 9, 0, TAU); x.fill(); } }), roughness: 0.25 }), 0, 4.72, 0, false); br.rotation.x = -Math.PI / 2; q.add(br, box(0.14, 0.7, 2.3, cu, 0, 4.7, 2.05), box(0.14, 0.7, 2.3, cu, 0, 4.7, -2.05));
    [-1, 1].forEach(sg => { const h = mesh(new THREE.TorusGeometry(0.55, 0.11, 7, 18), GOLDM, sg * 3.55, 4.4, 0); h.rotation.y = 0.3 * sg; q.add(h); });
    q.add(lathe([[1.15, 4.5], [0.95, 5.6], [0.62, 7.4], [0.78, 7.9], [0.9, 7.95]], 24, cu, 0, 0, 0), cyl(0.62, 0.62, 0.1, 18, glowMat('#ff5a26', 2.4, 1.0), 0, 7.6, 0)); fire(q, 0, 7.5, 0, 1.15);
    // 湯裡的火鍋料會跟著對流轉圈圈
    const bits = new THREE.Group(); bits.position.y = 4.78; q.add(bits); [['b', '#c79a78'], ['t', '#fff6e0'], ['c', '#ffd452'], ['b', '#ffb199'], ['m', '#a8683c'], ['t', '#fff6e0'], ['c', '#ff9a3d'], ['b', '#c79a78'], ['m', '#a8683c'], ['c', '#8fd05a']].forEach(([k, col], j) => { const [x, z] = polar(j * TAU / 10, 2.0 + (j % 2) * 0.45), o = k === 'b' ? sph(0.3, M(col), x, 0.06, z, 11, 8) : k === 't' ? box(0.5, 0.36, 0.5, M(col), x, 0.06, z) : k === 'm' ? mesh(new THREE.SphereGeometry(0.36, 12, 6, 0, TAU, 0, Math.PI / 2), M(col), x, 0, z) : cyl(0.32, 0.32, 0.2, 14, M(col), x, 0.06, z); o.rotation.y = j; bits.add(o); anims.push(t => { o.position.y = 0.06 + Math.sin(t * 3 * motion + j) * 0.06; }); }); anims.push(t => { bits.rotation.y = t * 0.12 * motion; });
    steam(q, -1.6, 5.2, 0.6, 2.6, 4, 4); steam(q, 1.6, 5.2, -0.4, 2.6, 4, 4); steam(q, 0, 5.2, 1.8, 2.2, 3, 3.5); return q;
  }
  function metronome(g, x, z) {        // 大茶壺：水滾了，壺嘴冒出熱氣
    const q = grp(x, z, 2.4), c = M('#2f8f7f', { roughness: 0.35 }); g.add(q); q.add(cyl(1.0, 1.1, 0.35, 20, M('#5c6470'), 0, 0.18, 0)); fire(q, 0, 0.3, 0.75, 0.4); q.add(lathe([[0.01, 0.5], [0.85, 0.5], [1.05, 1.1], [0.85, 1.75], [0.45, 2.0], [0.01, 2.05]], 22, c, 0, 0, 0), sph(0.15, GOLDM, 0, 2.18, 0, 9, 7), beam(V3(0.85, 1.1, 0), V3(1.55, 1.95, 0), 0.15, c)); const h = mesh(new THREE.TorusGeometry(0.85, 0.09, 7, 22, Math.PI), M('#7a4a26'), 0, 1.75, 0); q.add(h); steam(q, 1.7, 2.0, 0, 1.2, 4, 2.4); return q;
  }
  function landThermo() {       // 5-1 大溫度計，和一下泡熱水、一下泡冰水的自製溫度計
    const q = grp(0, 0, 0); q.add(box(5.6, 0.28, 2.7, WOOD, 0, 0.14, 0), box(5.62, 0.09, 2.72, GOLDM, 0, 0.29, 0));
    const tex = drawTex(512, 1024, (x, w, h) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h); x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = `800 64px ${TF}`; x.fillStyle = '#2f6fd0'; x.fillText('℃', 90, 62); x.fillStyle = '#c4420f'; x.fillText('℉', 422, 62); for (let k = 0; k <= 20; k++) { const y = 920 - k * 38.5, b = k % 4 === 0; x.fillStyle = '#5a3a2a'; x.fillRect(b ? 160 : 180, y - 3, b ? 40 : 20, 6); x.fillRect(312, y - 3, b ? 40 : 20, 6); if (b) { x.font = `700 48px ${TF}`; x.fillStyle = '#2f6fd0'; x.fillText(k * 5, 90, y); x.fillStyle = '#c4420f'; x.fillText(k * 9 + 32, 428, y); } } });
    q.add(box(2.7, 5.5, 0.22, M('#f0dcb8'), -1.3, 3.15, -0.05)); plate(q, 2.5, 5.2, tex, -1.3, 3.15, 0.08); const bk = plate(q, 2.5, 5.2, tex, -1.3, 3.15, -0.18); bk.rotation.y = Math.PI; const y0 = 0.55 + (1024 - 920) / 1024 * 5.2, H = 770 / 1024 * 5.2; const c1 = column(q, -1.3, y0 - 0.32, 0.3, H + 0.45, 0.13, '#ff3b30');
    // 右邊：水槽、錐形瓶、細管
    const wm = new THREE.MeshStandardMaterial({ color: '#7cc9e8', transparent: true, opacity: 0.55, roughness: 0.15, depthWrite: false }), wt = cyl(1.12, 1.12, 1.1, 24, wm, 1.5, 0.95, 0), gl = cyl(1.2, 1.2, 1.45, 24, glassM('#e6f6ff', 0.25), 1.5, 1.05, 0); wt.castShadow = gl.castShadow = false; q.add(wt, gl, cyl(0.2, 0.72, 1.0, 20, M('#ff5a4a', { roughness: 0.3 }), 1.5, 0.95, 0), cyl(0.24, 0.2, 0.26, 14, M('#6b4a35'), 1.5, 1.58, 0)); const c2 = column(q, 1.5, 1.6, 0, 3.6, 0.07, '#ff3b30'), ice = [0, 1, 2, 3].map(k => { const [a, b] = polar(k * 1.6 + 0.4, 0.88), o = box(0.32, 0.32, 0.32, M('#f4fbff'), 1.5 + a, 1.5, b); o.rotation.y = k; q.add(o); return o; }), st = steam(q, 1.5, 1.7, 0.5, 1.2, 4, 1.8), tg = liveTag(q, 1.5, 5.75, 0, 1.75, '#b3261e'), cc = new THREE.Color('#ff9a6a'), cb = new THREE.Color('#7cc9e8');
    anims.push(t => { const u = motion ? (t % 14) / 14 : 0.3, k = u < 0.25 ? ease(u / 0.25) : u < 0.5 ? 1 : u < 0.75 ? 1 - ease((u - 0.5) / 0.25) : 0; c1((k * H + 0.32) / (H + 0.45)); c2(0.1 + k * 0.82); wm.color.copy(cb).lerp(cc, k); ice.forEach((o, j) => { o.visible = k < 0.45 - j * 0.06; o.position.y = 1.5 + Math.sin(t * 1.5 * motion + j) * 0.04; }); st.on = clamp(k * 1.6 - 0.6, 0, 1); tg(k > 0.55 ? '熱水：上升' : '冰水：下降', k > 0.55 ? '#b3261e' : '#1f5fa8'); }); return q;
  }
  function landMix() {        // 5-2 一樣的火，100 公克和 200 公克的水
    const q = grp(0, 0, 0); q.add(cyl(2.9, 3.0, 0.26, 32, M('#f3dcc0'), 0, 0.13, 0)); const S = [[-1.4, 100, 1.0], [1.4, 200, 2.0]].map(([x, m, h]) => {
      [[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.5], [0.7, 0.5]].forEach(([a, b]) => q.add(cyl(0.05, 0.05, 1.3, 6, STEEL, x + a, 0.9, b))); q.add(box(1.75, 0.09, 1.35, STEEL, x, 1.55, 0), cyl(0.3, 0.36, 0.45, 14, M('#3f86d8'), x, 0.48, 0)); fire(q, x, 0.7, 0, 0.68); const wm = new THREE.MeshStandardMaterial({ color: '#4db4ff', transparent: true, opacity: 0.75, roughness: 0.15, depthWrite: false }), w = cyl(0.8, 0.8, h, 24, wm, x, 1.66 + h / 2, 0), gl = cyl(0.86, 0.86, 2.6, 24, glassM('#e6f6ff', 0.25), x, 2.9, 0); w.castShadow = gl.castShadow = false; q.add(w, gl); tag(q, `${m} 公克`, x, 5.12, 0, 1.45, '#5a2a14'); const c = column(q, x, 2.1, 0, 3.0, 0.1, '#ff3b30'), tg = liveTag(q, x, 5.75, 0, 1.6, '#b3261e'), bs = bubblesIn(q, 6); return { x, m, h, wm, c, tg, bs }; });
    const cA2 = new THREE.Color('#4db4ff'), cB2 = new THREE.Color('#ff9a5a'); anims.push(t => { const u = motion ? Math.min(1, (t % 11) / 8.5) : 0.7; S.forEach(s => { const T = 20 + u * 60 * 100 / s.m; s.c(T / 100); s.wm.color.copy(cA2).lerp(cB2, (T - 20) / 60); s.tg(`${Math.round(T)}℃`); s.bs.forEach((b, k) => { const v = (t * 0.5 * motion + k / 6) % 1; b.visible = T > 45; b.position.set(s.x + Math.cos(k * 2.4) * 0.5, 1.75 + v * s.h * 0.9, Math.sin(k * 2.4) * 0.5); }); }); }); return q;
  }
  function landBeach() {      // 5-3 沙灘和海水：白天吹海風，晚上吹陸風
    const q = grp(0, 0, 0); q.add(box(5.7, 0.3, 2.9, WOOD, 0, 0.15, 0)); const sand = mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.62, 5), M('#f2d18a'), -1.45, 0.58, 0); sand.scale.set(1, 1, 0.98); const sea2 = box(2.75, 0.5, 2.7, new THREE.MeshStandardMaterial({ color: '#2f8fd8', roughness: 0.2, flatShading: true }), 1.4, 0.55, 0); q.add(box(2.85, 0.5, 2.7, M('#f2d18a'), -1.4, 0.55, 0), sand, sea2);
    q.add(beam(V3(-2.4, 0.8, -0.6), V3(-2.1, 2.7, -0.6), 0.1, M('#9a6a3f'))); for (let k = 0; k < 6; k++) { const a = k * TAU / 6, l = box(0.95, 0.05, 0.26, M(k % 2 ? '#4fa844' : '#6bc257'), -2.1 + Math.cos(a) * 0.45, 2.68, -0.6 + Math.sin(a) * 0.45); l.rotation.set(0, -a, 0); l.rotateZ(-0.35); q.add(l); } const um = cone(0.7, 0.36, 10, REDL, -1.9, 1.75, 0.8); q.add(um, cyl(0.03, 0.03, 1.1, 6, STEEL, -1.9, 1.2, 0.8)); const ws = [0, 1, 2].map(k => { const w = box(0.09, 0.05, 2.4, M('#9fd8ff'), 0, 0.82, 0); w.castShadow = false; q.add(w); return w; });
    const cS = column(q, -0.75, 1.0, 0.75, 2.6, 0.12, '#ff3b30'), cW = column(q, 0.75, 1.0, 0.75, 2.6, 0.12, '#2f7fe8'); tag(q, '沙灘', -1.5, 0.55, 1.75, 1.05, '#8a4b10'); tag(q, '海水', 1.5, 0.55, 1.75, 1.05, '#1f5fa8'); const sn = sph(0.42, glowMat('#ffd43b', 1.6, 1.0), 0, 0, 0, 14, 10), mn = sph(0.34, glowMat('#f2eec8', 1.4, 0.7), 0, 0, 0, 14, 10); q.add(sn, mn); const tg = liveTag(q, 0, 4.35, 0, 1.6, '#b3261e');
    const am = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#8fd0ff', emissiveIntensity: 0.35, transparent: true, opacity: 0.95 }), ar = [0, 1, 2].map(k => { const g3 = new THREE.Group(), h = cone(0.17, 0.36, 8, am, 0.36, 0, 0); h.rotation.z = -Math.PI / 2; g3.add(box(0.5, 0.11, 0.11, am, 0, 0, 0), h); q.add(g3); return g3; });
    anims.push(t => { const u = motion ? (t % 16) / 16 : 0.25, a = u * TAU, d = u < 0.5; sn.position.set(-Math.cos(a) * 2.7, 1.6 + Math.sin(a) * 4.0, -0.7); mn.position.set(Math.cos(a) * 2.7, 1.6 - Math.sin(a) * 4.0, -0.7); sn.visible = d; mn.visible = !d; const w = Math.sin(a); cS(0.5 + w * 0.42); cW(0.5 + w * 0.07); tg(d ? '海風' : '陸風', d ? '#c4420f' : '#2a3a8a'); ar.forEach((o, k) => { const v = (t * 0.32 * motion + k / 3) % 1; o.position.set((d ? 1 : -1) * (1.9 - v * 3.8), 3.25 + Math.sin(v * Math.PI) * 0.15 - (k % 2) * 0.25, 0.1); o.rotation.y = d ? Math.PI : 0; o.scale.setScalar(Math.sin(v * Math.PI) + 0.01); }); ws.forEach((o, k) => { o.position.x = 0.3 + ((t * 0.12 * motion + k / 3) % 1) * 2.3; }); }); return q;
  }
  function landIce() {       // 5-4 冰塊加熱：熔化和沸騰時溫度停住
    const q = grp(0, 0, 0); q.add(cyl(2.6, 2.7, 0.26, 32, M('#ffd3e0'), 0, 0.13, 0)); [[-1.0, -0.8], [1.0, -0.8], [-1.0, 0.8], [1.0, 0.8]].forEach(([a, b]) => q.add(cyl(0.07, 0.07, 1.4, 6, STEEL, a - 0.45, 0.95, b))); q.add(cyl(1.5, 1.5, 0.1, 26, STEEL, -0.45, 1.66, 0), cyl(0.45, 0.55, 0.4, 16, M('#5c6470'), -0.45, 0.46, 0)); const fr = fire(q, -0.45, 0.65, 0, 0.85); const wm = new THREE.MeshStandardMaterial({ color: '#4aa3e8', transparent: true, opacity: 0.6, roughness: 0.12, depthWrite: false }), w = cyl(1.28, 1.28, 1, 28, wm, -0.45, 2, 0), gl = cyl(1.36, 1.36, 2.4, 28, glassM('#e6f6ff', 0.24), -0.45, 2.92, 0); w.castShadow = gl.castShadow = false; q.add(w, gl);
    const cubes = []; for (let k = 0; k < 9; k++) { const [a, b] = k < 5 ? polar(k * TAU / 5, 0.72) : k < 8 ? polar(k * TAU / 3, 0.5) : [0, 0], o = box(0.62, 0.62, 0.62, M('#e8f7ff', { roughness: 0.2 }), -0.45 + a, 2.05 + (k < 5 ? 0 : k < 8 ? 0.62 : 1.2), b); o.rotation.y = k; q.add(o); cubes.push([o, o.position.y]); }
    const c = column(q, 1.75, 0.65, 0.3, 4.2, 0.14, '#ff3b30'); q.add(box(0.75, 4.7, 0.1, M('#fffaf0'), 1.75, 2.85, 0.02)); [[0, '0℃'], [100, '100℃']].forEach(([T, s]) => { const y = 0.65 + 4.2 * (T + 20) / 140; q.add(box(0.5, 0.05, 0.05, DARK, 2.05, y, 0.3)); tag(q, s, 2.75, y, 0.3, 0.95, T ? '#b3261e' : '#1f5fa8'); }); const tg = liveTag(q, -0.45, 5.7, 0, 2.3, '#b3261e'), bs = bubblesIn(q, 9), st = steam(q, -0.45, 3.9, 0, 2.2, 5, 2.4);
    anims.push(t => { const u = motion ? (t % 22) / 22 : 0.3, P = [[0, 0.1, -20, 0], [0.1, 0.35, 0, 0], [0.35, 0.6, 0, 100], [0.6, 0.94, 100, 100], [0.94, 1, 100, 100]], k = P.findIndex(p => u <= p[1]), p = P[k], v = (u - p[0]) / (p[1] - p[0]), T = lerp(p[2], p[3], v), m = k < 1 ? 0 : k === 1 ? v : 1; c((T + 20) / 140); cubes.forEach(([o, y], j) => { const s = clamp(1.25 - m * 1.3 - j * 0.02, 0.01, 1); o.visible = m < 0.97; o.scale.setScalar(s); o.position.y = y - m * (y - 2.05) * 0.8; }); const lv = k < 1 ? 0.02 : k === 1 ? 0.1 + v * 1.4 : k === 2 ? 1.5 : k === 3 ? 1.5 - v * 1.1 : 0.4; w.scale.y = lv; w.position.y = 1.72 + lv / 2; w.visible = lv > 0.05; st.on = k >= 3 ? 1 : k === 2 ? v * 0.35 : 0; bs.forEach((b, j) => { const z = (t * 1.1 * motion + j / 9) % 1; b.visible = k === 3; b.position.set(-0.45 + Math.cos(j * 2.4) * 0.85, 1.8 + z * lv * 0.9, Math.sin(j * 2.4) * 0.85); b.scale.setScalar(0.6 + z * 0.9); });
      tg(k === 0 ? `冰 ${String(Math.round(T)).replace('-', '－')}℃` : k === 1 ? '熔化中 0℃' : k === 2 ? `水 ${Math.round(T)}℃` : '沸騰中 100℃', k === 1 ? '#1f5fa8' : '#b3261e'); }); return q;
  }
  function landCamp() {       // 5-5 營火：傳導、對流、輻射
    const q = grp(0, 0, 0); q.add(cyl(2.85, 2.95, 0.22, 32, M('#e9cfa2'), 0, 0.11, 0)); for (let k = 0; k < 10; k++) { const [a, b] = polar(k * TAU / 10, 1.0); q.add(ico(0.25, M(k % 2 ? '#9a948c' : '#b8b1a6'), a, 0.32, b, 1)); } for (let k = 0; k < 4; k++) { const [a, b] = polar(k * TAU / 4 + 0.4, 0.75); q.add(beam(V3(a, 0.28, b), V3(-a * 0.25, 0.75, -b * 0.25), 0.13, M('#7a4a26'))); } fire(q, 0, 0.4, 0, 1.35); fire(q, 0.3, 0.35, 0.25, 0.8); fire(q, -0.3, 0.35, 0.2, 0.8);
    // 對流：上面的玻璃湯鍋
    [-1, 1].forEach(sg => q.add(beam(V3(sg * 1.55, 0.2, -0.75), V3(0, 5.2, 0), 0.07, M('#8a5a30')))); q.add(beam(V3(0, 0.2, 1.75), V3(0, 5.2, 0), 0.07, M('#8a5a30')), beam(V3(0, 5.1, 0), V3(0, 4.35, 0), 0.03, STEEL)); const wm = new THREE.MeshStandardMaterial({ color: '#ffb066', transparent: true, opacity: 0.55, roughness: 0.15, depthWrite: false }), w = cyl(0.92, 0.82, 1.15, 24, wm, 0, 2.95, 0), gl = cyl(1.0, 0.88, 1.45, 24, glassM('#e6f6ff', 0.25), 0, 3.05, 0); w.castShadow = gl.castShadow = false; const hd = mesh(new THREE.TorusGeometry(1.0, 0.05, 6, 24, Math.PI), STEEL, 0, 3.7, 0); hd.scale.y = 0.65; q.add(w, gl, hd); const hot = M('#ff3b30'), cold = M('#2f7fe8'), ps = []; for (let k = 0; k < 14; k++) { const b = sph(0.09, hot, 0, 0, 0, 7, 5); b.castShadow = false; q.add(b); ps.push(b); }
    // 傳導：鐵叉一節一節變熱
    const rod = []; for (let k = 0; k < 9; k++) { const m = new THREE.MeshStandardMaterial({ color: '#aab4bd', emissive: '#ff3b10', emissiveIntensity: 0, roughness: 0.4, flatShading: true }), o = cyl(0.09, 0.09, 0.32, 8, m, -0.55 - k * 0.29, 1.15 + k * 0.1, 0.15); o.rotation.z = Math.PI / 2 - 0.33; q.add(o); rod.push(m); } q.add(cyl(0.06, 0.06, 1.85, 7, WOOD, -2.35, 1.0, 0.15)); const hw = cyl(0.14, 0.14, 0.4, 9, M('#7a4a26'), -3.1, 2.03, 0.15); hw.rotation.z = Math.PI / 2 - 0.33; q.add(hw);
    // 輻射：黑球和白球
    [['#2b2b33', 0.55], ['#fbfbfb', -0.65]].forEach(([c, z]) => q.add(cyl(0.07, 0.12, 1.2, 8, WOOD, 2.25, 0.8, z), sph(0.36, M(c, { roughness: 0.6 }), 2.25, 1.65, z, 16, 12))); const cB = column(q, 2.62, 1.75, 0.55, 1.4, 0.06, '#ff3b30'), cW = column(q, 2.62, 1.75, -0.65, 1.4, 0.06, '#ff3b30'), arcs = [0, 1, 2].map(k => { const m = new THREE.MeshBasicMaterial({ color: '#ff8a3d', transparent: true, opacity: 0.6, depthWrite: false }), o = mesh(new THREE.TorusGeometry(1, 0.04, 6, 18, 1.1), m, 0.2, 1.3, 0, false); o.rotation.z = -0.5; q.add(o); return [o, m]; });
    tag(q, '傳導', -2.2, 2.75, 0.2, 1.1, '#8a4b10'); tag(q, '對流', 0, 5.75, 0, 1.1, '#1f5fa8'); tag(q, '輻射', 2.1, 3.75, 0, 1.1, '#b3261e');
    anims.push(t => { const T = t * motion, u = motion ? (t % 10) / 10 : 0.7; ps.forEach((b, k) => { const v = (T * 0.22 + k / 14) % 1, s = k % 2 ? 1 : -1; let r, y; if (v < 0.4) { r = 0.1; y = 2.5 + v / 0.4 * 0.9; } else if (v < 0.5) { r = 0.1 + (v - 0.4) / 0.1 * 0.6; y = 3.4; } else if (v < 0.9) { r = 0.7; y = 3.4 - (v - 0.5) / 0.4 * 0.9; } else { r = 0.7 - (v - 0.9) / 0.1 * 0.6; y = 2.5; } b.position.set(s * r, y, (k % 3 - 1) * 0.3); b.material = v < 0.5 ? hot : cold; }); rod.forEach((m, k) => { m.emissiveIntensity = clamp(u * 13 - k, 0, 1.4) * (u > 0.92 ? (1 - u) / 0.08 : 1); }); const h = clamp(u * 1.4, 0, 1); cB(0.15 + h * 0.75); cW(0.15 + h * 0.3); arcs.forEach(([o, m], k) => { const v = (T * 0.5 + k / 3) % 1; o.scale.setScalar(0.75 + v * 1.05); m.opacity = (1 - v) * 0.75; }); }); return q;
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
  const LAND = { center: landTower, 'island-01': landThermo, 'island-02': landMix, 'island-03': landBeach, 'island-04': landIce, 'island-05': landCamp };
  const LAND_ROT = { 'island-01': -0.95, 'island-02': 0, 'island-03': 0.95, 'island-04': 0.6, 'island-05': -0.6 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 3.0, 'island-01': 2.9, 'island-02': 3.0, 'island-03': 2.9, 'island-04': 2.8, 'island-05': 2.95 };
  const PICKS = { center: ['flame'], 'island-01': ['flame', 'ticket'], 'island-02': ['flame'], 'island-03': ['flame', 'sand'], 'island-04': ['flame'], 'island-05': ['flame'] };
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
      { const [fx, fz] = polar(-2.15, 6.9); metronome(g, fx, fz); obstacles.push({ x: fx, z: fz, r: 1.1 }); }
      bunting(g, ...polar(1.17, 7.6), ...polar(1.97, 7.6));
      drumSticks(g, ...polar(2.95, 6.4), r, 1.0); ob(2.95, 6.4, 0.9);
      hihat(g, ...polar(0.3, 6.6), faceOut(0.3) + Math.PI); ob(0.3, 6.6, 0.7);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.3, 6.6), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.85, 7.0), false);
      plum(g, ...polar(2.62, 7.3), 1.0); ob(2.62, 7.3, 0.5); tree(g, ...polar(5.5, 7.6), 0.9); tree(g, ...polar(0.5, 7.7), 0.75);
      bench(g, ...polar(5.2, 6.9), faceOut(5.2) + Math.PI);
      crates(g, ...polar(5.62, 6.3));
    }
    if (P.id === 'island-01') { plum(g, ...polar(facing + 1.1, P.R * 0.74), 1.0); ob(facing + 1.1, P.R * 0.74, 0.5); drumSticks(g, ...polar(facing - 2.0, P.R * 0.68), r, 0.9); ob(facing - 2.0, P.R * 0.68, 0.9); }
    if (P.id === 'island-02') { triArch(g, ...polar(facing + 1.15, P.R * 0.74), faceOut(facing + 1.15)); ob(facing + 1.15, P.R * 0.74, 0.8); hihat(g, ...polar(facing - 2.0, P.R * 0.74), faceOut(facing - 2) + Math.PI); ob(facing - 2.0, P.R * 0.74, 0.7); }
    if (P.id === 'island-03') { const [hx, hz] = polar(facing - 1.95, P.R * 0.68); ripplePool(g, hx, SURF, hz, 1.0); ob(facing - 1.95, P.R * 0.68, 1.2); }
    if (P.id === 'island-04') { bottles(g, ...polar(back + 0.1, P.R * 0.7)); ob(back + 0.1, P.R * 0.68, 0.9); bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); plum(g, ...polar(back + 1.2, P.R * 0.74), 0.85); ob(back + 1.2, P.R * 0.74, 0.5); }
    if (P.id === 'island-05') { cello(g, ...polar(facing + 1.2, P.R * 0.74), faceOut(facing + 1.2)); ob(facing + 1.2, P.R * 0.74, 1.1); hihat(g, ...polar(facing - 2.0, P.R * 0.74), faceOut(facing - 2) + Math.PI); ob(facing - 2.0, P.R * 0.74, 0.7); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#1f7f9c', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#a33a12') : role === 'merchant' ? '#ff6f91' : col[1], role);
      Object.assign(p.userData, { resId: res.id, islandId: P.id });
      if (role === 'merchant') { const [x, z] = polar(1.57, 5.6); p.position.set(x, SURF, z); p.rotation.y = faceOut(1.57); walkers.push({ p, still: true, talk: 0, wave: 0 }); }
      else if (role === 'mentor' || role === 'keeper') {
        const a = isC ? Math.PI / 2 : facing, d = isC ? 3.6 : Math.max(LAND_R[P.id], 2.2) + 0.9;
        const [x, z] = polar(a + (isC ? 0 : 0.35), d); p.position.set(x, SURF, z); p.rotation.y = faceOut(a); p.scale.setScalar(1.12);
        const badge = emojiSprite(isC ? '🍲' : '🎓', 0.5); badge.position.set(0, 2.05, 0); p.add(badge);
        walkers.push({ p, still: true, talk: 0, wave: 0, mentor: true });
      } else {
        walkers.push({ p, rad: P.R * (isC ? 0.58 : 0.58), dirn: walkerK % 2 ? -1 : 1, ph: r() * 6.28, spd: 0.14 + r() * 0.06, talk: 0, wave: 0, rest: walkerK % 2 === 1 });
        walkerK++;
      }
      g.add(p); peopleGroups.push(p);
    });
    // 撿得到的東西（代幣在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.5) + k * 2.2, d = it === 'flame' ? P.R * 0.86 : P.R * 0.45;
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

  /* ---------- 橋（筷子搭的拱橋，可以走） ---------- */
  const bridges = [];
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const w1 = M('#f0d5a2'), w2 = M('#d9ae6c'), slats = Math.floor(len / 0.36);
    const archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1;
    for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats); q.add(box(1.7, 0.12, len / slats - 0.04, k % 2 ? w1 : w2, 0, archY(z), z)); }
    [-0.88, 0.88].forEach(x => {      // 兩側的欄杆是紅筷子
      for (let k = 0; k <= 8; k++) { const z = -len / 2 + k * len / 8; q.add(box(0.08, 0.6, 0.08, M('#8a2a1c'), x, archY(z) + 0.3, z)); if (k < 8) { const z2 = z + len / 16; const rl = box(0.11, 0.11, len / 8 + 0.05, k === 0 || k === 7 ? GOLDM : REDL, x, archY(z2) + 0.6, z2); rl.rotation.x = -Math.atan2(archY(z + len / 8) - archY(z), len / 8); q.add(rl); } }
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(-len / 2) + 0.75, -len / 2, 8, 6));
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(len / 2) + 0.75, len / 2, 8, 6));
    });
    q.add(cyl(0.3, 0.4, 2.2, 10, M('#fff1d8'), 0, -0.5, 0));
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
    const g = new THREE.Group(), y = M('#fff6e0'), o = M('#ff9a2e'), b = sph(0.34, y, 0, 0.2, 0, 13, 9); b.scale.set(0.9, 0.75, 1.35); g.add(b, sph(0.21, M('#3f9a5a'), 0, 0.68, 0.3, 11, 9), cyl(0.12, 0.17, 0.3, 10, y, 0, 0.46, 0.27)); const bk = sph(0.1, o, 0, 0.64, 0.53, 9, 6); bk.scale.set(1.1, 0.4, 1.3); const tl = cone(0.14, 0.3, 6, y, 0, 0.36, -0.46); tl.rotation.x = -0.9; g.add(bk, tl); [-1, 1].forEach(sg => { eye(g, sg * 0.12, 0.74, 0.45, 0.032); const w = sph(0.22, M('#d9c7a2'), sg * 0.28, 0.27, -0.04, 9, 7); w.scale.set(0.35, 0.7, 1.35); g.add(w); }); hitBall(g, 0.8, 0.4); g.scale.setScalar(1.6); return g;
  }
  function penguin() {
    const g = new THREE.Group(), k = M('#2b3550'), w = M('#ffffff'), o = M('#ff9a2e'), b = sph(0.36, k, 0, 0.55, 0, 13, 10); b.scale.set(0.95, 1.3, 0.9); const bl = sph(0.3, w, 0, 0.5, 0.11, 12, 9); bl.scale.set(0.92, 1.25, 0.85); g.add(b, bl, sph(0.25, k, 0, 1.12, 0.02, 12, 9)); [-1, 1].forEach(sg => { const f = sph(0.12, w, sg * 0.09, 1.1, 0.16, 8, 6); g.add(f); eye(g, sg * 0.1, 1.15, 0.25, 0.032); const ft = sph(0.12, o, sg * 0.15, 0.05, 0.15, 8, 5); ft.scale.set(1, 0.4, 1.4); g.add(ft); }); const bk = cone(0.06, 0.18, 6, o, 0, 1.06, 0.32); bk.rotation.x = Math.PI / 2; g.add(bk); g.userData.w = [-1, 1].map(sg => { const p = new THREE.Group(); p.position.set(sg * 0.32, 0.85, 0); const f = sph(0.12, k, sg * 0.04, -0.25, 0, 8, 6); f.scale.set(0.4, 2.2, 1); p.add(f); g.add(p); return p; }); hitBall(g, 0.75, 0.65); return g;
  }
  function bear() {
    const g = new THREE.Group(), c = M('#fdf8ee'), b = sph(0.6, c, 0, 0.8, -0.1, 14, 10); b.scale.set(0.85, 0.85, 1.3); g.add(b); [[-0.28, 0.35], [0.28, 0.35], [-0.28, -0.5], [0.28, -0.5]].forEach(([x, z]) => g.add(cyl(0.17, 0.2, 0.55, 10, c, x, 0.28, z))); const h = new THREE.Group(); h.position.set(0, 1.12, 0.72); g.add(h); h.add(sph(0.34, c, 0, 0, 0, 13, 10)); const mz = sph(0.18, c, 0, -0.08, 0.3, 10, 8); mz.scale.z = 1.3; h.add(mz, sph(0.07, M('#22202e'), 0, -0.03, 0.53, 7, 5)); [-1, 1].forEach(sg => { h.add(sph(0.1, c, sg * 0.24, 0.27, -0.05, 8, 6)); eye(h, sg * 0.13, 0.08, 0.29, 0.038); }); g.userData.head = h; hitBall(g, 0.95, 0.85); return g;
  }
  function fox() {
    const g = new THREE.Group(), c = M('#f2c48a'), w = M('#fff6e6'), p = M('#ffb7a0'), b = sph(0.27, c, 0, 0.42, -0.06, 11, 9); b.scale.set(0.85, 0.85, 1.35); g.add(b); [[-0.13, 0.17], [0.13, 0.17], [-0.13, -0.26], [0.13, -0.26]].forEach(([x, z]) => g.add(cyl(0.055, 0.05, 0.34, 7, c, x, 0.17, z))); const tl = sph(0.16, c, 0, 0.5, -0.58, 10, 7); tl.scale.set(0.9, 0.9, 1.9); g.add(tl, sph(0.1, M('#7a4a26'), 0, 0.54, -0.86, 7, 5)); const h = new THREE.Group(); h.position.set(0, 0.76, 0.32); g.add(h); h.add(sph(0.22, c, 0, 0, 0, 12, 9)); const mz = cone(0.11, 0.26, 8, w, 0, -0.06, 0.25); mz.rotation.x = Math.PI / 2; h.add(mz, sph(0.035, M('#22202e'), 0, -0.05, 0.39, 6, 5)); g.userData.ears = [-1, 1].map(sg => { const e = new THREE.Group(); e.position.set(sg * 0.13, 0.14, 0); e.rotation.z = -sg * 0.42; const a = cone(0.17, 0.55, 8, c, 0, 0.26, 0), i = cone(0.11, 0.42, 8, p, 0, 0.24, 0.05); a.scale.z = i.scale.z = 0.5; e.add(a, i); h.add(e); eye(h, sg * 0.09, 0.04, 0.19, 0.032); return e; }); hitBall(g, 0.7, 0.55); g.scale.setScalar(1.3); return g;
  }
  function camel() {
    const g = new THREE.Group(), c = M('#d9a464'), d = M('#b57f43'), b = sph(0.55, c, 0, 1.2, -0.1, 14, 10); b.scale.set(0.8, 0.8, 1.35); const hp = sph(0.34, d, 0, 1.68, -0.12, 11, 8); hp.scale.y = 1.15; g.add(b, hp); [[-0.24, 0.4], [0.24, 0.4], [-0.24, -0.58], [0.24, -0.58]].forEach(([x, z]) => g.add(cyl(0.1, 0.085, 0.95, 8, c, x, 0.48, z), sph(0.12, d, x, 0.07, z, 8, 5))); const h = new THREE.Group(); h.position.set(0, 1.25, 0.55); g.add(h); h.add(beam(V3(0, 0, 0), V3(0, 0.25, 0.4), 0.16, c), beam(V3(0, 0.25, 0.4), V3(0, 0.95, 0.5), 0.13, c)); const hd = sph(0.2, c, 0, 1.02, 0.62, 11, 8); hd.scale.z = 1.5; h.add(hd, sph(0.05, M('#6b4a35'), 0, 1.0, 0.92, 6, 5)); [-1, 1].forEach(sg => { eye(h, sg * 0.15, 1.1, 0.68, 0.035); h.add(cone(0.06, 0.14, 5, d, sg * 0.14, 1.23, 0.48)); }); g.userData.head = h; hitBall(g, 1.1, 1.15); g.scale.setScalar(0.92); return g;
  }
  function snake() {
    const g = new THREE.Group(), c = M('#c9a24a'), d = M('#7a5a26'), pts = []; for (let k = 0; k <= 40; k++) { const u = k / 40, a = u * TAU * 2.2, r = 0.55 - u * 0.4; pts.push(V3(Math.cos(a) * r, 0.1 + u * 0.35, Math.sin(a) * r)); } pts.push(V3(0.05, 0.75, 0.15), V3(0.02, 1.0, 0.3)); g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.105, 7), c, 0, 0, 0)); for (let k = 2; k < 38; k += 3) { const p = pts[k]; g.add(sph(0.075, d, p.x, p.y + 0.07, p.z, 6, 4)); } const h = new THREE.Group(); h.position.set(0.02, 1.05, 0.36); g.add(h); const hd = sph(0.15, c, 0, 0, 0, 11, 8); hd.scale.set(1, 0.7, 1.35); h.add(hd); [-1, 1].forEach(sg => { eye(h, sg * 0.1, 0.06, 0.1, 0.03); h.add(sph(0.018, M('#c4320f'), sg * 0.06, 0.01, 0.19, 5, 4)); }); const tg = box(0.03, 0.01, 0.2, M('#ff4a5c'), 0, -0.03, 0.27); h.add(tg); const rt = new THREE.Group(); rt.position.copy(pts[0]); for (let k = 0; k < 4; k++) rt.add(sph(0.09 - k * 0.013, M('#f3e3c4'), 0.05 + k * 0.03, 0.1 + k * 0.11, 0.05, 7, 5)); g.add(rt); Object.assign(g.userData, { head: h, tongue: tg, rattle: rt }); hitBall(g, 0.8, 0.5); g.scale.setScalar(1.15); return g;
  }
  function lizard() {
    const g = new THREE.Group(), c = M('#5fb86a'), d = M('#e8d06a'); const rk = ico(0.75, M('#b8a690'), 0, 0.18, 0, 1); rk.scale.set(1.2, 0.5, 1.0); g.add(rk); const q = new THREE.Group(); q.position.y = 0.62; g.add(q); const b = sph(0.17, c, 0, 0, 0, 11, 8); b.scale.set(0.9, 0.6, 2.0); const tl = cone(0.11, 0.85, 7, c, 0, 0, -0.7); tl.rotation.x = -Math.PI / 2; q.add(b, tl); const h = sph(0.15, c, 0, 0.06, 0.42, 10, 8); h.scale.set(0.9, 0.7, 1.25); q.add(h); for (let k = 0; k < 4; k++) q.add(sph(0.045, d, 0, 0.1, 0.2 - k * 0.15, 6, 4)); [-1, 1].forEach(sg => { eye(q, sg * 0.1, 0.13, 0.48, 0.03); [0.2, -0.2].forEach(z => q.add(beam(V3(sg * 0.1, 0, z), V3(sg * 0.32, -0.12, z + 0.1), 0.035, c))); }); g.userData.body = q; hitBall(g, 0.8, 0.45); g.scale.setScalar(1.15); return g;
  }
  function eagle() {
    const g = new THREE.Group(), k = M('#6b4526'), w = M('#fff6e6'), b = sph(0.16, k, 0, 0, 0, 10, 7); b.scale.z = 2.0; const tl = box(0.24, 0.03, 0.26, w, 0, 0, -0.38), bk = cone(0.05, 0.14, 5, M('#ffb52e'), 0, 0.03, 0.5); bk.rotation.x = Math.PI / 2 + 0.4; g.add(b, sph(0.12, w, 0, 0.05, 0.34, 9, 7), tl, bk); [-1, 1].forEach(sg => eye(g, sg * 0.07, 0.09, 0.42, 0.022));
    const wing = sg => { const o = new THREE.Group(), geo = new THREE.BufferGeometry(), P = [[0, 0, 0.18], [0.6, 0.06, 0.26], [1.15, 0.1, 0.1], [1.25, 0.1, -0.08], [0.95, 0.06, -0.14], [0.5, 0.03, -0.2], [0, 0, -0.18]], F = []; for (let i = 1; i < 6; i++) [0, i, i + 1].forEach(j => F.push(P[j][0] * sg, P[j][1], P[j][2])); geo.setAttribute('position', new THREE.Float32BufferAttribute(F, 3)); geo.computeVertexNormals(); o.add(mesh(geo, M('#7d5230', { side: THREE.DoubleSide }), 0, 0, 0)); g.add(o); return o; }; g.userData.wing = { pl: wing(-1), pr: wing(1) }; return g;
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
    ['elephant', 'island-01', -2.75, 0.7], ['fox', 'center', 3.35 - CF, 0.8],
    ['dog', 'center', 0.05 - CF, 0.63], ['dog', 'island-02', Math.PI - 0.12, 0.64],
    ['penguin', 'island-04', Math.PI - 0.32, 0.68], ['penguin', 'island-02', 2.15, 0.7],
    ['bear', 'island-04', 1.2, 0.72], ['fox', 'island-03', Math.PI - 0.15, 0.66],
    ['camel', 'island-03', 1.25, 0.72], ['lizard', 'island-03', 2.2, 0.7],
    ['snake', 'island-05', 2.2, 0.7], ['lizard', 'island-05', Math.PI + 0.1, 0.68],
    ['duck', 'island-01', Math.PI - 0.5, 1.45], ['duck', 'island-04', Math.PI + 0.5, 1.45], ['duck', 'center', 1.57 - CF, 1.35], ['duck', 'island-02', 0.9, 1.5]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    m = { elephant, fox, dog, penguin, bear, camel, lizard, snake, duck }[kind]();
    spec.zy = { elephant: 2.2, dog: 1.5, penguin: 1.6, bear: 1.8, camel: 2.4, snake: 1.5 }[kind] || 1.2;
    if (kind === 'duck') { spec.rr = Math.hypot(cx, cz); spec.ang0 = Math.atan2(cz, cx); }
    m.position.set(cx, SURF, cz);
    addAnimal(kind, m, host, spec);
  });
  // 老鷹：搭著上升的熱空氣盤旋
  const flocks = MOBILE ? 2 : 3;
  for (let f = 0; f < flocks; f++) {
    const g = new THREE.Group(), birds = [];
    for (let k = 0; k < 3; k++) { const b = eagle(); b.scale.setScalar(1.6); const row = Math.ceil(k / 2), side = k === 0 ? 0 : (k % 2 ? -1 : 1); b.position.set(side * row * 2.4, k * 0.7, -row * 1.8); g.add(b); birds.push(b); }
    g.add(sph(1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, -0.8, 6, 4));
    addAnimal('eagle', g, 'sky', { flock: true, birds, rad: 22 + f * 8, y: 11 + f * 2.2, spd: 0.07 + f * 0.015, dir: f % 2 ? 1 : -1, night: 'fly', ph: f * 2.1 });
  }

  /* ---------- 天空：熱氣雲、熱氣球、蔥花、湯匙船、螢火蟲 ---------- */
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
  const planes = [];
  function balloon(c1, c2) { const g = new THREE.Group(), tx = drawTex(256, 64, x => { for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? c1 : c2; x.fillRect(k * 32, 0, 32, 64); } }), b = mesh(new THREE.SphereGeometry(1.15, 20, 14), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6, emissive: '#ff8a3d', emissiveIntensity: 0 }), 0, 0.7, 0); glowMats.push({ m: b.material, max: 0.35, base: 0 }); g.add(b, mesh(new THREE.CylinderGeometry(0.72, 0.3, 0.75, 14, 1, true), M(c1, { side: THREE.DoubleSide }), 0, -0.35, 0), box(0.5, 0.38, 0.5, WOOD, 0, -1.35, 0), sph(0.12, glowMat('#ff9a2e', 2.4, 1.2), 0, -0.75, 0, 7, 5)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => g.add(beam(V3(a * 0.22, -1.2, c * 0.22), V3(a * 0.24, -0.65, c * 0.24), 0.015, DARK))); g.traverse(o => { o.raycast = () => {}; }); return g; }
  for (let k = 0; k < (MOBILE ? 4 : 7); k++) { const g = balloon(['#e8553a', '#ffb52e', '#3f9a5a', '#ff8fb0'][k % 4], '#fff6e0'); g.traverse(o => { o.castShadow = false; }); scene.add(g); planes.push({ g, rad: 34 + k * 6, y: 11 + (k * 3.7) % 9, ph: k * 1.35, spd: 0.05 - k * 0.003, dir: k % 2 ? 1 : -1 }); }
  // 蔥花：慢慢飄下來
  const RN = MOBILE ? 45 : 90, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(RN * 3), snowCol = new Float32Array(RN * 3), snowV = [];
  for (let k = 0; k < RN; k++) { snowArr.set([(Math.random() - 0.5) * 90, Math.random() * 16, (Math.random() - 0.5) * 90], k * 3); const c = new THREE.Color(['#5fae3e', '#8fd05a', '#ffffff', '#7cc24a', '#ff8a4a'][k % 5]); snowCol.set([c.r, c.g, c.b], k * 3); snowV.push(0.5 + Math.random() * 0.7); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3)); snowGeo.setAttribute('color', new THREE.BufferAttribute(snowCol, 3));
  const snowMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  // 瓷湯匙船
  const boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(), c = M(['#ffffff', '#cfe9ff', '#ffe0ea'][k], { roughness: 0.3, side: THREE.DoubleSide }), b = mesh(new THREE.SphereGeometry(1.15, 20, 8, 0, TAU, Math.PI / 2, Math.PI / 2), c, 0, 0.45, 0); b.scale.set(1.35, 0.62, 1); g.add(b); const h = box(2.0, 0.16, 0.5, c, 2.2, 0.75, 0); h.rotation.z = 0.32; g.add(h, sph(0.42, M(['#c79a78', '#ffb199', '#fff6e0'][k]), -0.45, 0.42, 0.1, 12, 9), sph(0.36, M('#c79a78'), 0.4, 0.38, -0.15, 12, 9), cyl(0.3, 0.3, 0.12, 14, M('#ff9a3d'), 0.1, 0.62, 0.45), cyl(0.04, 0.04, 1.4, 6, WOOD, -1.1, 1.0, 0), sph(0.15, glowMat('#ffd98a', 2.4, 0.1), -1.1, 1.75, 0, 7, 5)); steam(g, 0, 0.8, 0, 1.0, 3, 1.8); scene.add(g); boats.push({ g, rad: 40 + k * 10, ph: k * 2.1, spd: 0.035 - k * 0.006 });
  }
  for (let k = 0; k < (MOBILE ? 5 : 10); k++) { const [x, z] = polar(k * 2.4, 13 + (k % 4) * 11); steam(scene, x, SEA, z, 4.2, 3, 6); }      // 湯面的熱氣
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
      tv.set(n.pos.x, (P.id !== 'center' ? 8.0 : front ? -1.5 : 12.8), n.pos.z + (P.id === 'center' && front ? 12.5 : 0)).project(camera);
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
  let bgHex = '#fff3e0';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 1.35, n);
    hemi.color.set('#fffaf0').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#aab0dc'), n);
    hemi.groundColor.set('#e8cdb0').lerp(new THREE.Color('#5a3a4a'), n);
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
    sea.material.color.set('#ffffff').lerp(new THREE.Color('#ffc9a0'), w * 0.5).lerp(new THREE.Color('#b792a4'), n); sea.material.emissiveIntensity = lerp(0.16, 0.1, n); steamMat.opacity = lerp(0.6, 0.3, n); table.material.color.set('#b98052').lerp(new THREE.Color('#3a2430'), n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#1a0c14'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#7cc0e6').lerp(new THREE.Color('#e07a6a'), w * 0.7).lerp(new THREE.Color('#2a1640'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#d08a58'), 0.6).lerp(new THREE.Color('#5a2f30'), curN); silhouettes.userData.rim.color.set('#c47a45').lerp(new THREE.Color('#7a3f34'), curN);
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
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過大溫度計與雲海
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
        case 'fox': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.7 + Math.sin(t * 0.4) * 0.5; m.userData.ears.forEach((e, k) => { e.rotation.x = sleep ? -0.5 : Math.sin(t * 3 + k * 1.3) * 0.16; }); break; }
        case 'dog': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.4; m.userData.tail.rotation.z = sleep ? 0 : Math.sin(t * 16) * 0.5; m.userData.head.rotation.z = sleep ? 0.2 : Math.sin(t * 1.2) * 0.12; m.userData.tongue.scale.z = sleep ? 0.2 : 1 + Math.sin(t * 14) * 0.25; break; }
        case 'elephant': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.25) * 0.25; m.userData.head.rotation.x = sleep ? 0.2 : Math.sin(t * 0.9) * 0.08; m.userData.ears.forEach((e, k) => { e.rotation.y = (k ? 1 : -1) * (sleep ? -0.2 : Math.sin(t * 4) * 0.45 - 0.15); }); break; }
        case 'penguin': { m.position.set(a.cx + (sleep ? 0 : Math.sin(t * 0.5) * 0.5), SURF, a.cz); m.rotation.y = 0.5 + Math.cos(t * 0.5) * 0.5; m.rotation.z = sleep ? 0 : Math.sin(t * 5) * 0.09; m.userData.w.forEach((o, k) => { o.rotation.z = (k ? 1 : -1) * (sleep ? 0.05 : 0.3 + Math.sin(t * 5) * 0.2); }); break; }
        case 'bear': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.25) * 0.4; m.userData.head.rotation.x = sleep ? 0.35 : Math.sin(t * 0.8) * 0.12; break; }
        case 'camel': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.2) * 0.35; m.userData.head.rotation.x = sleep ? 0.3 : Math.sin(t * 0.9) * 0.09; break; }
        case 'snake': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6; const u = m.userData; u.head.rotation.y = sleep ? 0 : Math.sin(t * 1.1) * 0.5; u.tongue.visible = !sleep && Math.sin(t * 5) > 0.2; u.rattle.rotation.z = sleep ? 0 : Math.sin(t * 40) * 0.12; break; }
        case 'lizard': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.8; m.userData.body.position.y = 0.62 + (sleep ? 0 : Math.max(0, Math.sin(t * 5)) * 0.06); break; }
        case 'duck': { const ang = a.ang0 + Math.sin(t * 0.22) * 0.2, dr = Math.cos(t * 0.22) >= 0 ? 1 : -1; m.position.set(Math.cos(ang) * a.rr, SEA + 0.1 + (sleep ? 0 : Math.sin(t * 2) * 0.08), Math.sin(ang) * a.rr); m.rotation.set(0, -ang + (dr > 0 ? 0 : Math.PI), sleep ? 0 : Math.sin(t * 2.4) * 0.06); break; }
        case 'eagle': {
          const tt = tm * a.spd * a.dir + a.ph; m.position.set(Math.cos(tt) * a.rad, a.y + Math.sin(tt * 3) * 1.1, Math.sin(tt) * a.rad + 3);
          m.rotation.y = -tt + (a.dir > 0 ? Math.PI : 0);
          a.birds.forEach((b, k) => { const f = Math.sin(time * 2.2 * (motion ? 1 : 0) + k * 0.9) * -0.22; b.userData.wing.pl.rotation.z = f; b.userData.wing.pr.rotation.z = -f; });
          break;
        }
      }
    });

    // 撿得到的東西：上下浮動
    pickups.forEach(o => { if (o.s.visible) { o.s.position.y = o.base + Math.sin(tm * 2.4 + o.ph) * 0.12; o.ring.material.opacity = 0.5 + Math.sin(time * 3 + o.ph) * 0.3; } });
    if ((frames & 63) === 0) hooks.syncPickups && hooks.syncPickups();

    // 天空、熱氣球、蔥花、海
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
