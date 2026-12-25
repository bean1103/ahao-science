// 3D 魔法藥水群島（Three.js r160）：石頭圓陣小島、地標（魔法學院塔、反應大燒瓶、守恆大天平、莫耳展示台、反應式魔法書）、木板橋、居民、動物、冒險者、巨大釜與尖塔遠景、飛天掃帚與大釜船、日夜燈光、運鏡、地面漫遊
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
  scene.background = new THREE.Color('#f1eaff');
  scene.fog = new THREE.Fog('#f1eaff', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#8fb0cf') }, hor: { value: new THREE.Color('#f1eaff') } };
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
  /* ---------- 魔法藥水小工具 ---------- */
  const V3 = (a, b, c) => new THREE.Vector3(a, b, c);
  const VOLC = new THREE.Vector3(-34, 0, -150);
  const CANDY = ['#ff7a59', '#ffc94d', '#45c79a', '#6c8cff', '#ff7fc0', '#a874ff', '#ffffff'];
  const DARK = M('#3a3150'), GOLDM = M('#f0b93a', { roughness: 0.35, metalness: 0.3 }), STEEL = M('#cfd7df', { metalness: 0.35, roughness: 0.35 }), GREY = M('#b9b4c9'), WHITE = M('#fbfaff'), WOOD = M('#8a5a3a'), WOOD2 = M('#a87148');
  const EL = { H: '#f4f6fa', O: '#e2473a', C: '#3a3f4a', N: '#3d74e6', Ca: '#8fcf6a', Cl: '#5fd08a' };
  const ball = (r, col, x, y, z, seg = 18) => sph(r, M(col, { flatShading: false, roughness: 0.35 }), x, y, z, seg, Math.round(seg * 0.7));
  const lathe = (pts, mat, seg = 22) => { const m = mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), mat, 0, 0, 0); return m; };
  const noShadow = (...l) => l.forEach(m => { m.castShadow = false; });
  function molecule(g, atoms, bonds, x, y, z, s) {       // 球棒模型：atoms＝[元素, x, y, z]
    const q = new THREE.Group(); q.position.set(x, y, z); q.scale.setScalar(s); g.add(q); const R = { H: 0.3, O: 0.42, C: 0.45, N: 0.43 };
    atoms.forEach(([e, a, b, c]) => q.add(ball(R[e], EL[e], a, b, c))); bonds.forEach(([i, j]) => q.add(beam(V3(...atoms[i].slice(1)), V3(...atoms[j].slice(1)), 0.09, GREY))); return q;
  }
  const MOL = {
    H2O: [[['O', 0, 0.15, 0], ['H', -0.62, -0.33, 0], ['H', 0.62, -0.33, 0]], [[0, 1], [0, 2]]],
    CO2: [[['C', 0, 0, 0], ['O', -0.95, 0, 0], ['O', 0.95, 0, 0]], [[0, 1], [0, 2]]],
    C: [[['C', 0, 0, 0]], []]
  };
  const nucleusPos = (n, r) => Array.from({ length: n }, (_, k) => { const y = 1 - (k + 0.5) / n * 2, a = k * 2.39996, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q * r, y * r, Math.sin(a) * q * r]; });
  const steamMat = new THREE.SpriteMaterial({ map: haloTex('rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, opacity: 0.6 });
  const steamCol = {};
  function steam(g, x, y, z, s, n = 4, h = 3, col) {      // 往上飄的煙，可以指定顏色
    const mat = col ? (steamCol[col] = steamCol[col] || Object.assign(steamMat.clone(), { color: new THREE.Color(col) })) : steamMat;
    const a = []; for (let k = 0; k < (MOBILE ? Math.ceil(n / 2) : n); k++) { const p = new THREE.Sprite(mat); p.raycast = () => {}; g.add(p); a.push(p); }
    anims.push(t => a.forEach((p, k) => { const u = (t * 0.16 * motion + k / a.length) % 1, r = Math.sin(u * Math.PI) * s * (0.6 + u); p.visible = r > 0.02; p.scale.set(r, r, 1); p.position.set(x + Math.sin(u * 5 + k * 2) * s * 0.25, y + u * h, z + Math.cos(u * 4 + k) * s * 0.15); }));
  }
  const liquid = {};
  const potionM = col => liquid[col] = liquid[col] || glowMat(col, 1.5, 0.28);
  function bottle(g, x, y, z, s, col, kind = 0) {      // 藥水瓶：0 圓瓶、1 錐形瓶、2 長瓶；底面在 y
    const q = new THREE.Group(); q.position.set(x, y, z); q.scale.setScalar(s); g.add(q);
    const P = [[[0.01, 0], [0.32, 0.03], [0.5, 0.25], [0.54, 0.48], [0.45, 0.75], [0.2, 0.95], [0.17, 1.35], [0.23, 1.4]], [[0.01, 0], [0.56, 0.02], [0.58, 0.12], [0.2, 0.95], [0.17, 1.35], [0.23, 1.4]], [[0.01, 0], [0.3, 0.02], [0.33, 0.1], [0.33, 0.95], [0.17, 1.12], [0.16, 1.35], [0.22, 1.4]]][kind];
    const top = kind === 1 ? 0.55 : 0.68, L = [[0.01, 0.04]]; P.slice(1).forEach(([r, h], k) => { const [r0, h0] = P[k]; if (h <= top) L.push([Math.max(0.01, r - 0.05), Math.max(0.05, h)]); else if (h0 < top) L.push([lerp(r0, r, (top - h0) / (h - h0)) - 0.05, top]); }); L.push([0.001, top]);
    const lq = lathe(L, potionM(col), 18), gl = lathe(P, glassM('#f3ecff', 0.34), 18); noShadow(lq, gl); q.add(lq, gl, cyl(0.16, 0.13, 0.24, 10, WOOD2, 0, 1.42, 0)); return q;
  }
  function cauldron(g, x, y, z, s, col, bubbles = 5) {      // 冒泡的大釜
    const q = new THREE.Group(); q.position.set(x, y, z); q.scale.setScalar(s); g.add(q);
    q.add(lathe([[0.01, 0.12], [0.5, 0.16], [0.86, 0.45], [0.95, 0.85], [0.82, 1.2], [0.92, 1.3], [0.86, 1.36], [0.74, 1.22], [0.7, 1.1]], M('#4a4260', { roughness: 0.55, side: THREE.DoubleSide }), 24)); const lq = cyl(0.78, 0.78, 0.04, 24, potionM(col), 0, 1.16, 0); q.add(lq);
    [0, 1, 2].forEach(k => { const [a, b] = polar(k * TAU / 3 + 0.5, 0.55); q.add(cyl(0.08, 0.06, 0.3, 7, DARK, a, 0.14, b)); }); [-1, 1].forEach(sg => { const h = mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 14), DARK, sg * 0.98, 0.9, 0); q.add(h); });
    const bs = Array.from({ length: bubbles }, (_, k) => { const b = sph(0.1, potionM(col), 0, 0, 0, 9, 7); q.add(b); return b; }); anims.push(t => bs.forEach((b, k) => { const u = (t * 0.45 * motion + k * 0.37) % 1, [a, c] = polar(k * 2.4, 0.18 + (k % 3) * 0.17), r = Math.sin(u * Math.PI); b.scale.setScalar(0.3 + r * 1.2); b.position.set(a, 1.16 + u * 0.34, c); }));
    steam(q, 0, 1.4, 0, 0.9, 3, 1.8, col); return q;
  }
  const crysG = new THREE.CylinderGeometry(0.001, 1, 1.0, 6).translate(0, 1.45, 0), crysB = new THREE.CylinderGeometry(1, 0.75, 0.95, 6).translate(0, 0.475, 0);
  function crystal(g, x, y, z, s, col, tilt = 0, ry = 0) { const q = new THREE.Group(), m = glowMat(col, 1.6, 0.18); q.add(mesh(crysG, m), mesh(crysB, m)); q.position.set(x, y, z); q.scale.set(s, s * 1.5, s); q.rotation.set(0, ry, tilt); g.add(q); return q; }
  /* ---------- 遠景：巨大的大釜、藥水瓶、巫師塔、城堡天際線 ---------- */
  const far = (x, z) => { const g = new THREE.Group(); g.position.set(x, SEA - 0.6, z); g.rotation.y = Math.atan2(-x, -z); return g; };
  const flat = g => { g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); scene.add(g); return g; };
  function farCauldron(x, z) { const g = far(x, z); g.add(cyl(26, 30, 7, 9, M('#8c80a8'), 0, 3, 0), cyl(20, 25, 5, 9, M('#a096ba'), 0, 8, 0)); cauldron(g, 0, 10, 0, 19, '#4fd68f', 6); return flat(g); }
  function farBottle(x, z, s, col, kind) { const g = far(x, z); g.add(cyl(7 * s, 9 * s, 5, 8, M('#9a8fb8'), 0, 1.5, 0)); bottle(g, 0, 4, 0, 13 * s, col, kind); return flat(g); }
  function farTower(x, z, s, col) { const g = far(x, z), w = M('#cfc6e2'), r = M(col); g.scale.setScalar(s); g.add(cyl(9, 12, 6, 9, M('#9a8fb8'), 0, 2, 0), cyl(4, 5, 22, 12, w, 0, 15, 0), cyl(5.2, 4.2, 3, 12, w, 0, 27, 0), cone(6.4, 13, 12, r, 0, 35, 0), cyl(2, 2.4, 13, 10, w, 6.5, 12, 0), cone(3.2, 7, 10, r, 6.5, 22, 0)); [[0, 18, 4.5], [0, 27, 5.0], [6.5, 14, 2.2]].forEach(([a, b, c]) => g.add(box(1.4, 2.4, 0.5, glowMat('#ffe39a', 2, 0.2), a, b, c))); return flat(g); }
  farCauldron(VOLC.x, VOLC.z);
  hiOnly.push(farTower(74, -128, 1.25, '#7a4fd0'), farBottle(-126, -88, 1.5, '#ff7fc0', 0), farBottle(136, -48, 1.4, '#45c7e0', 1), farTower(-140, 26, 1.0, '#2f9a8a'), farBottle(24, -178, 2.0, '#ffb23d', 2), farTower(-98, 112, 0.9, '#d9588f'), farBottle(120, 84, 1.0, '#8f6bff', 0));
  const silMat = new THREE.MeshBasicMaterial({ color: '#c9b8ea', fog: false }), silMat2 = new THREE.MeshBasicMaterial({ color: '#dacdf4', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes); silhouettes.userData.rim = silMat2;
  [[silMat2, 64, 256, 24], [silMat, 52, 238, 13]].forEach(([m, n, r, h0], j) => {      // 山坡上的尖塔
    const bx = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.62, 1, 8), m, n), cn = new THREE.InstancedMesh(new THREE.ConeGeometry(0.72, 1, 8), m, n), o = new THREE.Object3D();
    for (let k = 0; k < n; k++) { const a = (k + j * 0.5) / n * TAU, v = hash1(k + j * 90), h = h0 + v * 26, w = (k % 3 ? 10 : 15) + v * 6; o.position.set(Math.cos(a) * r, SEA + h / 2, Math.sin(a) * r); o.scale.set(w, h, w); o.updateMatrix(); bx.setMatrixAt(k, o.matrix); o.position.y = SEA + h + w * 0.75; o.scale.set(w, w * 1.5, w); o.updateMatrix(); cn.setMatrixAt(k, o.matrix); }
    const hill = mesh(new THREE.CylinderGeometry(r + 4, r + 4, h0 * 1.1, 60, 1, true), m, 0, SEA + h0 * 0.5, 0, false); hill.material.side = THREE.DoubleSide; silhouettes.add(bx, cn, hill); });
  hiOnly.push(silhouettes);
  /* ---------- 海：一整片會流動的藥水 ---------- */
  const seaTex = drawTex(512, 512, (x, w) => {
    const d = x.createImageData(w, w), C2 = [[132, 114, 214], [142, 128, 222], [150, 146, 230], [142, 172, 234], [178, 180, 246]], F = TAU / w;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const u = i * F, v = j * F, a = Math.sin(u * 2 + Math.sin(v * 3) * 1.3 + Math.sin(u + v * 2)) + Math.sin(v * 3 + Math.sin(u * 2 + 1) * 1.6), e = Math.abs(Math.sin(a * 1.8 + Math.sin(u * 5 + v * 4) * 0.35)), t = clamp((a + 2) / 4, 0, 0.999) * 3, k = Math.floor(t), f = t - k, s = e < 0.09 ? (1 - e / 0.09) * 0.34 : 0; for (let c = 0; c < 3; c++) d.data[(j * w + i) * 4 + c] = lerp(lerp(C2[k][c], C2[k + 1][c], f), 232, s); d.data[(j * w + i) * 4 + 3] = 255; }
    x.putImageData(d, 0, 0);
  }); seaTex.wrapS = seaTex.wrapT = THREE.RepeatWrapping; seaTex.repeat.set(17, 17); anims.push(t => seaTex.offset.set(t * 0.004 * motion, Math.sin(t * 0.05 * motion) * 0.05));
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

  /* ---------- 島的底座：石頭平台，上面畫著發光的圓陣 ---------- */
  const GROUND = { 11: ['#b9a9dc', '#a998d2', '#fff6cf'], 21: ['#e8b48e', '#dea27a', '#fff1d8'], 22: ['#ead9a0', '#dfca86', '#fffbe6'], 23: ['#a5dcc6', '#8fd0b6', '#f1fff6'], 24: ['#eeb6dc', '#e4a2d0', '#fff2fb'] };
  const RUNES = { 11: ['H', 'O', 'C', 'N', 'S', 'Cu', 'Ca', 'Na'], 21: ['↑', '↓', 'CO₂', 'H₂O', '↑', '↓', 'CO₂', 'H₂O'], 22: ['＝', 'g', '＝', 'g', '＝', 'g', '＝', 'g'], 23: ['12', '18', '32', '44', '12', '18', '32', '44'], 24: ['→', '＋', '→', '＋', '→', '＋', '→', '＋'] };
  function buildIsland(R, seed, lushSide, facing, round) {
    const g = new THREE.Group(), r = rng(seed), RR = R * 1.03, [c1, c2, ln] = GROUND[seed], S = 1024;
    const top = mesh(new THREE.CircleGeometry(RR, 64), new THREE.MeshStandardMaterial({ map: drawTex(S, S, x => {
      x.fillStyle = c2; x.fillRect(0, 0, S, S); const n = Math.round(R * 3.2), st = S / n, tint = new THREE.Color();
      for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) { tint.set(c1).offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.07); x.fillStyle = '#' + tint.getHexString(); const a = (i + (j % 2 ? 0.5 : 0)) * st, w = st - 5, h = st - 5; x.beginPath(); x.roundRect ? x.roundRect(a + (r() - 0.5) * 4, j * st + (r() - 0.5) * 4, w, h, 12) : x.rect(a, j * st, w, h); x.fill(); }
      const m = S / 2; x.strokeStyle = ln; x.fillStyle = ln; x.globalAlpha = 0.9; [[0.95, 9], [0.79, 4], [0.5, 5]].forEach(([k, w]) => { x.lineWidth = w; x.beginPath(); x.arc(m, m, m * k, 0, TAU); x.stroke(); });
      x.lineWidth = 4; for (let k = 0; k < 8; k++) { const a = k * TAU / 8, b = a + TAU * 3 / 8; x.beginPath(); x.moveTo(m + Math.cos(a) * m * 0.79, m + Math.sin(a) * m * 0.79); x.lineTo(m + Math.cos(b) * m * 0.79, m + Math.sin(b) * m * 0.79); x.stroke(); }
      x.textAlign = 'center'; x.textBaseline = 'middle'; RUNES[seed].forEach((s, k) => { const a = (k + 0.5) * TAU / 8; x.save(); x.translate(m + Math.cos(a) * m * 0.87, m + Math.sin(a) * m * 0.87); x.rotate(a + Math.PI / 2); x.font = `800 ${s.length > 2 ? 42 : 54}px ${TF}`; x.fillText(s, 0, 0); x.restore(); });
    }), roughness: 0.85 }), 0, SURF, 0, false); top.rotation.x = -Math.PI / 2; g.add(top);
    g.add(cyl(RR, RR * 0.985, 0.34, 64, M(ln === '#fff6cf' ? '#efe6ff' : '#f7f2ff'), 0, SURF - 0.18, 0));
    const rock = new THREE.CylinderGeometry(RR * 0.98, RR * 0.72, 2.6, 26, 4), p = rock.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), a = Math.atan2(p.getZ(k), p.getX(k)), d = Math.hypot(p.getX(k), p.getZ(k)); if (d > 1 && y < 1.2) { const f = 1 + Math.sin(a * 7 + seed) * 0.03 + Math.sin(a * 13 + y * 3) * 0.035; p.setX(k, Math.cos(a) * d * f); p.setZ(k, Math.sin(a) * d * f); } } rock.computeVertexNormals(); g.add(mesh(rock, M('#8b7fae'), 0, SURF - 1.62, 0));
    const foamM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }), f = mesh(new THREE.RingGeometry(R * 0.96, R * 1.09, 48), foamM, 0, SEA + 0.4, 0, false); f.rotation.x = -Math.PI / 2; g.add(f); foams.push({ m: f, ph: r() * 6 });
    const cols = ['#b98cff', '#6fd6ff', '#ff9ad2', '#8af0b8']; for (let k = 0; k < 9; k++) { const a = k * TAU / 9 + r() * 0.4, [x, z] = polar(a, RR * 1.0), s = 0.24 + r() * 0.2; crystal(g, x, SURF - 1.15, z, s * 1.5, cols[k % 4], (r() - 0.5) * 0.5, r() * 6); if (k % 2) crystal(g, x + 0.4, SURF - 1.2, z + 0.2, s, cols[(k + 1) % 4], 0.4, r() * 6); }      // 岸邊的水晶
    for (let k = 0; k < 7; k++) { const [x, z] = polar(lushSide + (r() - 0.5) * 2, R * (0.7 + r() * 0.2)); mushroom(g, x, z, 0.35 + r() * 0.35, ['#e2473a', '#8f5be0', '#2f9a8a'][k % 3]); }
    for (let k = 0; k < 12; k++) { const [x, z] = polar(k * TAU / 12 + 0.13, R * 0.985), l = sph(0.09, glowMat(CANDY[k % 7], 2.2, 0.2), x, SURF + 0.09, z, 7, 5); l.castShadow = false; g.add(l); }
    return { g, r };
  }
  function mushroom(g, x, z, s, col) { const q = grp(x, z, x); q.scale.setScalar(s); const c = mesh(new THREE.SphereGeometry(0.5, 14, 8, 0, TAU, 0, Math.PI / 2), M(col), 0, 0.5, 0); c.scale.y = 0.8; q.add(cyl(0.14, 0.2, 0.55, 9, M('#fff3dd'), 0, 0.27, 0), c); [[0.2, 0.83, 0.2], [-0.25, 0.8, 0.1], [0.05, 0.82, -0.27]].forEach(([a, b, d]) => q.add(sph(0.08, WHITE, a, b, d, 7, 5))); g.add(q); return q; }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#fffaf0'), s2 = M('#c9b2f5');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = cyl(0.33, 0.33, 0.05, 16, k % 2 ? s1 : s2, x, SURF + 0.025, z); s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = box(0.5, 0.05, 0.5, s1, x, SURF + 0.03, z); s.rotation.y = -facing; s.castShadow = false; g.add(s); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#8a5a3a'), n = 7, rr = R * 0.88;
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
  function flask(g, x, z, rot, col = '#45c79a') {     // 放在石座上的大藥水瓶
    const q = grp(x, z, rot); q.add(cyl(0.6, 0.7, 0.4, 8, GREY, 0, 0.2, 0)); const b = bottle(q, 0, 0.4, 0, 1.15, col, Math.round(Math.abs(x * 3)) % 2); steam(q, 0, 2.0, 0, 0.6, 3, 1.4, col); anims.push(t => { b.rotation.y = t * 0.3 * motion; }); g.add(q);
  }
  function bench(g, x, z, rot) {
    const q = grp(x, z, rot), w = M('#8f6bd6');
    q.add(box(1, 0.08, 0.36, w, 0, 0.38, 0)); q.add(box(1, 0.3, 0.06, w, 0, 0.6, -0.16));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {       // 疊起來的魔法書，上面放一瓶藥水
    const q = grp(x, z, x * 2); [[0.95, 0.7, '#7a4fd0', 0], [0.85, 0.62, '#2f9a8a', 0.3], [0.74, 0.55, '#d9588f', -0.2]].forEach(([w, d, c, ry], k) => { const b = new THREE.Group(); b.position.y = 0.12 + k * 0.23; b.rotation.y = ry; b.add(box(w, 0.2, d, M(c), 0, 0, 0), box(w - 0.06, 0.14, d + 0.02, M('#fff6e0'), 0.05, 0, 0)); q.add(b); }); bottle(q, 0, 0.7, 0, 0.42, '#ffb23d', 1); g.add(q);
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
  function tree(g, x, z, s) {      // 紫色的尖樹
    const q = grp(x, z, x * 3); q.scale.setScalar(s); q.add(cyl(0.13, 0.2, 0.7, 7, WOOD, 0, 0.35, 0)); [[1.0, 1.1, 0.95, '#6b4fc4'], [0.8, 1.0, 1.6, '#7d5fd6'], [0.55, 0.9, 2.2, '#9276e6']].forEach(([r, h, y, c]) => { const k = cone(r, h, 9, M(c), 0, y, 0); k.rotation.y = y; q.add(k); }); q.add(sph(0.11, glowMat('#ffe58a', 2.4, 0.5), 0, 2.72, 0, 8, 6)); g.add(q);
  }
  function roundTree(g, x, z, s) {      // 會發光的圓樹
    const q = grp(x, z, x); q.scale.setScalar(s); q.add(cyl(0.14, 0.24, 1.2, 8, WOOD, 0, 0.6, 0)); [[0, 1.75, 0, 0.75], [0.55, 1.45, 0.2, 0.48], [-0.5, 1.5, -0.15, 0.52], [0.05, 1.45, -0.5, 0.45]].forEach(([a, b, c, r], k) => q.add(ico(r, M(k % 2 ? '#3fb89a' : '#52cbab'), a, b, c, 1))); for (let k = 0; k < 7; k++) { const [a, b, c] = nucleusPos(7, 0.85)[k]; q.add(sph(0.09, glowMat(CANDY[k % 6], 2.4, 0.35), a, 1.65 + b * 0.75, c, 7, 5)); } g.add(q);
  }
  function jars(g, x, z) {  // 擺著四瓶藥品的木架
    const q = grp(x, z, 0.3); [0.35, 1.25].forEach(y => q.add(box(2.4, 0.1, 0.55, WOOD2, 0, y, 0))); [-1.15, 1.15].forEach(a => q.add(box(0.1, 2.0, 0.55, WOOD, a, 1.0, 0))); [['#4d8dff', 0], ['#ffffff', 1], ['#ffb23d', 2]].forEach(([c, k]) => bottle(q, -0.7 + k * 0.7, 0.4, 0, 0.5, c, k)); [['#ff7fc0', 1], ['#45c79a', 2], ['#a874ff', 0]].forEach(([c, k], j) => bottle(q, -0.7 + j * 0.7, 1.3, 0, 0.5, c, k)); g.add(q);
  }
  function bowl(g, x, z, r) { const q = grp(x, z, r() * 6.28); q.add(cyl(0.85, 0.95, 0.16, 9, GREY, 0, 0.08, 0)); cauldron(q, 0, 0.12, 0, 0.72, '#b06bff', 4); g.add(q); }
  function cottage(g, x, z, rot, wall, roof) {     // 蘑菇屋
    const q = grp(x, z, rot); q.add(lathe([[0.85, 0], [0.78, 0.6], [0.66, 1.25], [0.01, 1.3]], M('#fff1da'), 14)); const c = mesh(new THREE.SphereGeometry(1.25, 18, 9, 0, TAU, 0, Math.PI / 2), M(roof), 0, 1.15, 0); c.scale.y = 0.85; q.add(c, cyl(1.22, 1.0, 0.1, 18, M('#ffe6c4'), 0, 1.13, 0)); for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3, h = k % 2 ? 0.45 : 0.85, d = Math.cos(h); q.add(sph(0.16, WHITE, Math.cos(a) * d * 1.2, 1.15 + Math.sin(h) * 1.05, Math.sin(a) * d * 1.2, 8, 6)); }
    const win = mesh(new THREE.CircleGeometry(0.17, 12), glowMat('#ffe39a', 2.2, 0.3), 0.42, 0.75, 0.68, false); win.rotation.y = 0.55; q.add(box(0.44, 0.75, 0.08, WOOD, -0.05, 0.38, 0.82), sph(0.04, GOLDM, 0.08, 0.38, 0.88, 6, 5), win, cyl(0.12, 0.14, 0.6, 8, GREY, 0.55, 2.1, -0.35)); steam(q, 0.55, 2.5, -0.35, 0.6, 3, 1.5); g.add(q); return q;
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
    const aw = box(1.6, 0.08, 1.0, M(k ? '#2f9a8a' : '#7a4fd0'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
    for (let j = 0; j < 4; j++) q.add(sph(0.08, glowMat(['#ff6f91', '#ffd84a', '#7ad0ff', '#9bff8a'][j], 2.2, 0.2), -0.55 + j * 0.37, 1.4, 0.38, 6, 5));
    for (let j = 0; j < 4; j++) q.add(j % 2 ? cyl(0.06, 0.06, 0.2, 8, M(['#c4413a', '#1f3b4d'][j >> 1]), -0.45 + j * 0.3, 0.85, 0.05) : sph(0.1, M(['#ffd84a', '#ff9a5a'][j >> 1]), -0.45 + j * 0.3, 0.82, 0.05, 6, 5));
    g.add(q);
  }
  function dock(g, R, a) {         // 碼頭＋小船
    const q = grp(...polar(a, R * 0.92), faceOut(a));
    q.position.y = SURF - 0.15;
    for (let k = 0; k < 7; k++) q.add(box(1.2, 0.08, 0.36, M(k % 2 ? '#a87148' : '#976240'), 0, 0, k * 0.4 + 0.2));
    [[-0.55, 0.4], [0.55, 0.4], [-0.55, 2.6], [0.55, 2.6]].forEach(([px, pz]) => q.add(cyl(0.07, 0.07, 1.8, 6, M('#5a3a22'), px, -0.6, pz)));
    const boat = new THREE.Group(); boat.position.set(1.3, SEA - SURF + 0.3, 2.0);
    boat.add(box(0.8, 0.3, 1.8, M('#7a4fd0'), 0, 0, 0)); boat.add(box(0.66, 0.06, 1.6, M('#d9b58a'), 0, 0.16, 0));
    q.add(boat);
    anims.push(t => { boat.rotation.z = Math.sin(t * 1.4 + a) * 0.06 * motion; boat.position.y = SEA - SURF + 0.3 + Math.sin(t * 1.1 + a) * 0.05 * motion; });
    g.add(q); return q;
  }

  /* ---------- 地標 ---------- */
  const towerPanels = {};
  function liveTag(g, x, y, z, s, col) {      // 文字會變的小牌子
    const c = document.createElement('canvas'); c.width = 384; c.height = 96; const k = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); p.scale.set(s, s * 0.25, 1); p.position.set(x, y, z); p.raycast = () => {}; g.add(p); let old = null;
    return (str, cl) => { const key = str + cl; if (key === old) return; old = key; k.clearRect(0, 0, 384, 96); k.fillStyle = cl || col; k.beginPath(); k.roundRect ? k.roundRect(4, 4, 376, 88, 30) : k.rect(4, 4, 376, 88); k.fill(); k.fillStyle = '#fff'; let fs = 46; k.textAlign = 'center'; k.textBaseline = 'middle'; do k.font = `700 ${fs}px ${TF}`; while (k.measureText(str).width > 344 && (fs -= 2) > 20); k.fillText(str, 192, 51); t.needsUpdate = true; };
  }
  function landTower() {       // 中央：魔法學院塔，塔頂的藥水會一直變色
    const q = grp(0, 0, 0); q.add(cyl(2.9, 3.0, 0.3, 32, WHITE, 0, 0.15, 0), cyl(2.1, 2.45, 3.4, 28, M('#d8cdef'), 0, 1.9, 0)); for (let k = 0; k < 30; k++) { const a = k * 2.4, y = 0.6 + (k * 0.37) % 2.8, rr = lerp(2.45, 2.1, y / 3.4) + 0.0, b = box(0.55, 0.26, 0.12, M(k % 2 ? '#c4b5e4' : '#e9e1f8'), Math.cos(a) * rr, y, Math.sin(a) * rr); b.rotation.y = faceOut(a); q.add(b); }
    C.islands.forEach(isl => {      // 四面發光面板：拿到島章會亮
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]), m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true }), f = new THREE.Group(); f.position.set(Math.cos(a) * 2.42, 1.65, Math.sin(a) * 2.42); f.rotation.y = faceOut(a); q.add(f); f.add(box(1.36, 2.1, 0.24, GOLDM, 0, 0, 0), box(1.12, 1.86, 0.3, m, 0, 0, 0.02)); towerPanels[isl.id] = m; });
    q.add(cyl(2.75, 2.2, 0.45, 28, M('#8f74d0'), 0, 3.8, 0)); for (let k = 0; k < 14; k++) { const a = k * TAU / 14, b = box(0.42, 0.4, 0.3, M('#a78ee0'), Math.cos(a) * 2.55, 4.2, Math.sin(a) * 2.55); b.rotation.y = faceOut(a); q.add(b); }
    q.add(cyl(1.25, 1.5, 1.5, 20, M('#e9e1f8'), 0, 4.75, 0)); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.3, w = box(0.36, 0.62, 0.1, glowMat('#ffe39a', 2.0, 0.25), Math.cos(a) * 1.4, 4.75, Math.sin(a) * 1.4); w.rotation.y = faceOut(a); q.add(w); } q.add(cyl(1.75, 1.3, 0.3, 20, GOLDM, 0, 5.6, 0));
    const lm = new THREE.MeshStandardMaterial({ color: '#a874ff', emissive: '#a874ff', emissiveIntensity: 0.4, roughness: 0.3 }), big = bottle(q, 0, 5.75, 0, 2.9, '#a874ff', 0); big.children[0].material = lm; const A = ['#a874ff', '#45c79a', '#ffb23d', '#ff7fc0', '#5aa8ff'].map(c => new THREE.Color(c)), col = new THREE.Color();
    [['#ffb23d', 0.2], ['#ff7fc0', 2.3], ['#5aa8ff', 4.4]].forEach(([c, a], k) => { const o = new THREE.Group(); q.add(o); const b = bottle(o, 3.2, 6.6 + k * 0.7, 0, 0.75, c, k); b.rotation.z = 0.25; anims.push(t => { o.rotation.y = a + t * 0.3 * motion; b.position.y = 6.4 + k * 0.7 + Math.sin(t * 1.2 * motion + a) * 0.25; }); });
    anims.push(t => { const u = t * 0.22 * motion, k = Math.floor(u) % 5; col.copy(A[k]).lerp(A[(k + 1) % 5], ease(clamp((u % 1 - 0.5) * 2, 0, 1))); lm.color.copy(col); lm.emissive.copy(col); lm.emissiveIntensity = 0.35 + curN * 0.9; }); steam(q, 0, 10, 0, 1.5, 4, 2.6, '#e6d6ff'); return q;
  }
  function spinner(g, x, z) {        // 水晶球裡的水分子
    const q = grp(x, z, 0); g.add(q); q.add(cyl(0.6, 0.85, 0.7, 8, M('#7a5fc0'), 0, 0.35, 0), cyl(0.75, 0.6, 0.2, 16, GOLDM, 0, 0.8, 0)); const s = sph(1.0, glassM('#e6dcff', 0.3), 0, 1.75, 0, 24, 16); s.castShadow = false; q.add(s); const m = molecule(q, ...MOL.H2O, 0, 1.75, 0, 0.8); anims.push(t => { m.rotation.y = t * 0.7 * motion; }); tag(q, 'H₂O', 0, 3.15, 0, 1.0, '#5b2e9e');
  }
  function landReact() {       // 1-1 大燒瓶輪流出現五種反應現象
    const q = grp(0, 0, 0); q.add(cyl(2.75, 2.85, 0.3, 30, M('#fff1e2'), 0, 0.15, 0), cyl(1.0, 1.15, 0.35, 16, DARK, 0, 0.45, 0)); [0, 1, 2].forEach(k => { const [a, b] = polar(k * TAU / 3 + 0.5, 1.75), [c, d] = polar(k * TAU / 3 + 0.5, 1.15); q.add(beam(V3(a, 0.3, b), V3(c, 1.9, d), 0.08, DARK)); }); const rg = mesh(new THREE.TorusGeometry(1.15, 0.09, 8, 30), DARK, 0, 1.9, 0); rg.rotation.x = Math.PI / 2; q.add(rg);
    const fl = [['#ff7a2a', 0.5, 1.15], ['#ffd34d', 0.28, 0.75]].map(([c, r, h]) => { const f = cone(r, h, 10, glowMat(c, 2.4, 1.0), 0, 0.62 + h / 2, 0); f.castShadow = false; q.add(f); return f; });
    const lm = new THREE.MeshStandardMaterial({ color: '#4d8dff', emissive: '#4d8dff', emissiveIntensity: 0.2, transparent: true, opacity: 0.85, roughness: 0.25 }), cy = 3.35, RB = 1.62;
    const lq = mesh(new THREE.SphereGeometry(RB - 0.1, 28, 14, 0, TAU, Math.PI * 0.44, Math.PI * 0.56), lm, 0, cy, 0), sf = cyl(1.47, 1.47, 0.03, 28, lm, 0, cy + 0.28, 0), gl = sph(RB, glassM('#f3f6ff', 0.24), 0, cy, 0, 30, 20), nk = cyl(0.48, 0.48, 1.3, 20, glassM('#f3f6ff', 0.36), 0, cy + 2.05, 0), lip = mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 22), WHITE, 0, cy + 2.7, 0); lip.rotation.x = Math.PI / 2; noShadow(lq, sf, gl, nk); q.add(lq, sf, gl, nk, lip);
    const bs = Array.from({ length: 16 }, () => { const b = sph(0.11, WHITE, 0, 0, 0, 8, 6); b.castShadow = false; q.add(b); return b; }), ps = Array.from({ length: 34 }, () => { const b = ico(0.12, WHITE, 0, 0, 0, 0); b.castShadow = false; q.add(b); return b; });
    q.add(cyl(0.2, 0.2, 3.0, 14, WHITE, 2.35, 2.0, 0.3), sph(0.32, M('#e2473a'), 2.35, 0.55, 0.3, 14, 10), beam(V3(2.35, 0.3, 0.3), V3(1.4, 0.3, 0.2), 0.05, DARK)); const mc = cyl(0.11, 0.11, 1, 10, M('#e2473a'), 2.35, 1, 0.42); q.add(mc);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex('rgba(255,236,150,0.95)', 'rgba(255,210,90,0)'), transparent: true, depthWrite: false })); halo.position.set(0, cy, 0); halo.raycast = () => {}; q.add(halo);
    const tg = liveTag(q, 0, 7.0, 0, 2.7, '#a8401a'), PH = [['顏色改變', '#2456b0'], ['產生氣體', '#0b6e63'], ['產生沉澱', '#5a5570'], ['溫度改變', '#b3261e'], ['發出光', '#8a6100']], c0 = new THREE.Color('#4d8dff'), c1 = new THREE.Color('#ff6fae'), c2 = new THREE.Color('#58c7a0');
    anims.push(t => { const T = motion ? t / 4.2 : 0.8, k = Math.floor(T) % 5, u = T % 1, e = ease(clamp(u * 1.6, 0, 1)), out = 1 - clamp((u - 0.9) / 0.1, 0, 1); tg(PH[k][0], PH[k][1]); if (k === 0) lm.color.copy(c0).lerp(c1, e); else if (k === 1) lm.color.copy(c1).lerp(c2, e); else if (k === 4) lm.color.copy(c2).lerp(c0, clamp((u - 0.8) / 0.2, 0, 1)); else lm.color.copy(c2); lm.emissive.copy(lm.color); lm.emissiveIntensity = k === 4 ? 0.3 + e * out * 1.2 : 0.2 + curN * 0.5;
      bs.forEach((b, j) => { b.visible = k === 1; if (k === 1) { const v = (t * 0.6 * motion + j / 16) % 1, [a, c] = polar(j * 2.4, (0.25 + (j % 4) * 0.2) * (1 - v * 0.6)); b.position.set(a, cy - 1.0 + v * 3.6, c); } });
      ps.forEach((b, j) => { b.visible = k === 2; if (k === 2) { const d = Math.sqrt((j + 0.5) / 34) * 0.95, [a, c] = polar(j * 2.4, d), y1 = cy - Math.sqrt(Math.max(0, 1.38 * 1.38 - d * d)), v = ease(clamp(u * 1.7 - (j % 7) * 0.08, 0, 1)); b.position.set(a, lerp(cy + 0.15, y1, v), c); } });
      const h = 0.7 + (k === 3 ? e * out * 1.7 : 0); mc.scale.y = h; mc.position.y = 0.6 + h / 2; halo.scale.setScalar(k === 4 ? 0.01 + e * out * 7.5 : 0.01); fl.forEach((f, j) => { f.scale.set(1, 1 + Math.sin(t * 9 * motion + j * 2) * 0.12, 1); }); }); return q;
  }
  function landBalance() {        // 1-2 大天平：蓋著，平衡；打開，氣體跑掉就變輕
    const q = grp(0, 0, 0); q.add(cyl(2.8, 2.95, 0.3, 30, M('#fff8dc'), 0, 0.15, 0), cyl(0.9, 1.3, 0.5, 18, M('#8a6a2a'), 0, 0.55, 0), cyl(0.2, 0.3, 4.1, 14, GOLDM, 0, 2.7, 0), sph(0.36, GOLDM, 0, 4.85, 0, 14, 10)); const bm = new THREE.Group(); bm.position.y = 4.55; q.add(bm); bm.add(box(4.6, 0.2, 0.22, GOLDM, 0, 0, 0)); [-1, 1].forEach(sg => bm.add(sph(0.18, GOLDM, sg * 2.25, 0, 0, 10, 8)));
    const pans = [-1, 1].map(sg => { const p = new THREE.Group(); q.add(p); [0, 1, 2].forEach(k => { const [a, b] = polar(k * TAU / 3 + 0.5, 0.95); p.add(beam(V3(0, 0, 0), V3(a, -1.75, b), 0.025, DARK)); }); p.add(lathe([[0.01, -1.95], [0.7, -1.92], [1.1, -1.72], [1.14, -1.66]], M('#e6c04d', { roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }), 26)); return p; });
    [[-0.35, 0.34, 0.85, '#8f7bd0'], [0.38, 0.28, 0.6, '#7a66bd'], [0.05, 0.2, 0.42, '#a593dd']].forEach(([x, r, h, c], k) => pans[1].add(cyl(r * 0.9, r, h, 14, M(c), x, -1.9 + h / 2, k === 2 ? 0.5 : -0.08), cyl(r * 0.35, r * 0.35, 0.14, 10, M(c), x, -1.9 + h + 0.06, k === 2 ? 0.5 : -0.08)));
    bottle(pans[0], 0, -1.92, 0, 1.1, '#5ad0c0', 1).children[2].visible = false; const cork = cyl(0.2, 0.15, 0.28, 12, WOOD2, 0, -0.32, 0); pans[0].add(cork); const gs = Array.from({ length: 12 }, () => { const b = sph(0.08, WHITE, 0, 0, 0, 8, 6); b.castShadow = false; pans[0].add(b); return b; }); const tg = liveTag(q, 0, 5.75, 0, 3.5, '#7a5a00');
    anims.push(t => { const T = motion ? (t / 10) % 1 : 0.3, open = T > 0.5, v = open ? ease(clamp((T - 0.56) / 0.2, 0, 1)) * (1 - ease(clamp((T - 0.95) / 0.05, 0, 1))) : 0, a = -v * 0.17 + Math.sin(t * 1.5 * motion) * 0.008; bm.rotation.z = a; pans.forEach((p, k) => { const s = k ? 1 : -1; p.position.set(Math.cos(a) * 2.25 * s, 4.55 + Math.sin(a) * 2.25 * s, 0); }); const o = open ? ease(clamp((T - 0.5) / 0.05, 0, 1)) * (1 - ease(clamp((T - 0.95) / 0.05, 0, 1))) : 0; cork.position.set(o * 0.75, -0.32 + Math.sin(o * Math.PI) * 0.5 - o * 1.45, 0.3 * o);
      gs.forEach((b, j) => { const w = (t * 0.45 * motion + j / 12) % 1, hi = open ? 2.6 : 0.95; b.visible = T > 0.04; const [x, z] = polar(j * 2.4, w * hi < 0.6 ? 0.3 * (1 - w * hi) : 0.09 + Math.max(0, w * hi - 1.1) * 0.35); b.position.set(x, -1.5 + w * hi, z); }); tg(open ? '打開：氣體跑掉，變輕' : '密閉：總質量不變', open ? '#b3261e' : '#1d7548'); }); return q;
  }
  function landMole() {      // 1-3 莫耳：三種物質各 1 莫耳，質量不同，數目相同
    const q = grp(0, 0, 0); q.add(cyl(2.75, 2.85, 0.3, 30, M('#eafff5'), 0, 0.15, 0)); const L = [['碳 12 公克', '#3a3f4a', 'C', '#3a3f4a', 0.5], ['水 18 公克', '#1f6fb5', 'H2O', '#5ab4ff', 0.75], ['二氧化碳 44 公克', '#a8401a', 'CO2', '#ffb27a', 1.25]].map(([n, c, k, liq, h], j) => {
      const x = (j - 1) * 1.75, z = j === 1 ? 0.55 : -0.1; q.add(cyl(0.78, 0.85, 0.5, 20, M(['#2f9a8a', '#3fb89a', '#2f9a8a'][j]), x, 0.55, z)); const o = new THREE.Group(); o.position.set(x, 0.8, z); q.add(o); const gl = cyl(0.6, 0.6, 1.6, 20, glassM('#f0fffa', 0.3), 0, 0.8, 0), lq = cyl(0.54, 0.54, h, 20, k === 'CO2' ? M(liq, { transparent: true, opacity: 0.75 }) : k === 'C' ? M(liq) : potionM(liq), 0, h / 2 + 0.03, 0); noShadow(gl, lq); o.add(gl, lq, cyl(0.64, 0.64, 0.16, 20, WOOD2, 0, 1.66, 0)); const m = molecule(q, ...MOL[k], x, 3.7, z, k === 'C' ? 1.1 : 0.85); return { n, c, m, o }; });
    const tg = liveTag(q, 0, 5.75, 0, 3.3, '#0b6e63'), tg2 = liveTag(q, 0, 4.98, 0, 2.9, '#5b2e9e'); tg2('都是 6×10²³ 個', '#5b2e9e'); anims.push(t => { const T = motion ? t / 3.6 : 1.4, k = Math.floor(T) % 3, u = T % 1, e = Math.sin(u * Math.PI); L.forEach((s, j) => { s.m.rotation.y = t * 0.6 * motion; const f = j === k ? Math.min(1, e * 1.8) : 0; s.o.position.y = 0.8 + f * 0.35; s.m.scale.setScalar((j ? 0.72 : 0.9) * (1 + f * 0.45)); s.m.position.y = 3.3 + f * 0.35; }); tg(`1 莫耳的${L[k].n}`, L[k].c); }); return q;
  }
  function landEquation() {       // 1-3 反應式：2H₂＋O₂ 重新排列成 2H₂O
    const q = grp(0, 0, 0); q.add(cyl(2.75, 2.85, 0.3, 30, M('#fff0fa'), 0, 0.15, 0)); const pg = (sg, s) => { const m = box(2.2, 0.12, 2.6, M('#fffaf0'), sg * 1.08, 1.25, 0.25); m.rotation.z = sg * 0.12; const l = mesh(new THREE.PlaneGeometry(2.0, 2.4), new THREE.MeshStandardMaterial({ map: drawTex(400, 480, x => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 400, 480); x.strokeStyle = '#d9b3cf'; x.lineWidth = 6; x.strokeRect(16, 16, 368, 448); x.fillStyle = '#7a1f6d'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 84px ${TF}`; x.fillText(s[0], 200, 130); x.font = `700 46px ${TF}`; x.fillText(s[1], 200, 260); x.fillText(s[2], 200, 340); }) }), sg * 1.08, 1.325, 0.25, false); l.rotation.set(-Math.PI / 2, -sg * 0.12, 0); q.add(m, l); };
    q.add(cyl(0.7, 1.0, 0.8, 14, M('#7a5fc0'), 0, 0.65, 0.2)); const cov = box(4.6, 0.12, 2.8, M('#8a2a80'), 0, 1.08, 0.25); q.add(cov); pg(-1, ['反應物', '氫 4 個', '氧 2 個']); pg(1, ['生成物', '氫 4 個', '氧 2 個']);
    const A = [['H', -1.75, 0.55], ['H', -1.05, 0.55], ['H', -1.75, -0.55], ['H', -1.05, -0.55], ['O', 0.85, 0], ['O', 1.75, 0]], B = [['H', -1.75, -0.42], ['H', -0.55, -0.42], ['H', 0.55, -0.42], ['H', 1.75, -0.42], ['O', -1.15, 0.05], ['O', 1.15, 0.05]], Y = 3.7; const at = A.map(([e]) => { const b = ball(e === 'H' ? 0.33 : 0.48, EL[e], 0, 0, 0); q.add(b); return b; });
    const bonds = (P, prs) => { const g2 = new THREE.Group(); prs.forEach(([i, j]) => g2.add(beam(V3(P[i][1], Y + P[i][2], 0), V3(P[j][1], Y + P[j][2], 0), 0.1, GREY))); q.add(g2); return g2; }; const b0 = bonds(A, [[0, 1], [2, 3], [4, 5]]), b1 = bonds(B, [[0, 4], [1, 4], [2, 5], [3, 5]]), tg = liveTag(q, 0, 5.45, 0, 3.0, '#8a2a80');
    anims.push(t => { const u = motion ? (t / 9) % 1 : 0.1, f = u < 0.35 ? 0 : u < 0.55 ? ease((u - 0.35) / 0.2) : u < 0.93 ? 1 : 1 - ease((u - 0.93) / 0.07), sw = Math.sin(f * Math.PI); at.forEach((b, k) => { b.position.set(lerp(A[k][1], B[k][1], f), Y + lerp(A[k][2], B[k][2], f) + sw * Math.sin(k * 2.1) * 0.7, sw * Math.cos(k * 1.7) * 1.1); }); b0.visible = f < 0.02; b1.visible = f > 0.98; tg(f < 0.02 ? '2H₂＋O₂' : f > 0.98 ? '2H₂O' : '原子重新排列', f < 0.02 ? '#2456b0' : f > 0.98 ? '#0b6e63' : '#8a2a80'); }); return q;
  }

  /* ---------- 擺放 ---------- */
  const PLACE = [
    { id: 'center', R: 8.6, pos: [0, 0, 0], seed: 11 },
    { id: 'island-01', R: 6.4, pos: [-21, 0, -9], seed: 21 },
    { id: 'island-02', R: 6.4, pos: [21, 0, -9], seed: 22 },
    { id: 'island-03', R: 6.4, pos: [-16, 0, 17], seed: 23 },
    { id: 'island-04', R: 6.4, pos: [16, 0, 17], seed: 24 }
  ];
  const LAND = { center: landTower, 'island-01': landReact, 'island-02': landBalance, 'island-03': landMole, 'island-04': landEquation };
  const LAND_ROT = { 'island-01': -0.95, 'island-02': 0.95, 'island-03': -0.6, 'island-04': 0.6 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 3.1, 'island-01': 2.95, 'island-02': 3.05, 'island-03': 2.95, 'island-04': 2.95 };
  const PICKS = { center: ['potion'], 'island-01': ['potion', 'herb'], 'island-02': ['potion'], 'island-03': ['potion', 'feather'], 'island-04': ['potion'] };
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
      { const [fx, fz] = polar(-1.57, 6.3); spinner(g, fx, fz); obstacles.push({ x: fx, z: fz, r: 1.1 }); }
      bunting(g, ...polar(1.17, 7.6), ...polar(1.97, 7.6));
      bowl(g, ...polar(3.05, 6.4), r); ob(3.05, 6.4, 1.0);
      flask(g, ...polar(0.2, 6.6), faceOut(0.2) + Math.PI, '#ff7fc0'); ob(0.2, 6.6, 0.8);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.3, 6.8), true); lamp(g, ...polar(0.45, 7.2), false); lamp(g, ...polar(2.75, 7.2), false);
      roundTree(g, ...polar(4.05, 7.2), 0.9); ob(4.05, 7.2, 0.6); tree(g, ...polar(5.35, 7.4), 0.8); tree(g, ...polar(2.62, 7.7), 0.65);
      bench(g, ...polar(5.0, 6.9), faceOut(5.0) + Math.PI);
      crates(g, ...polar(6.1, 6.6));
    }
    if (P.id === 'island-01') { roundTree(g, ...polar(facing + 1.1, P.R * 0.74), 0.9); ob(facing + 1.1, P.R * 0.74, 0.6); jars(g, ...polar(facing - 2.0, P.R * 0.74)); ob(facing - 2.0, P.R * 0.74, 1.0); }
    if (P.id === 'island-02') { bowl(g, ...polar(facing - 2.0, P.R * 0.72), r); ob(facing - 2.0, P.R * 0.72, 1.0); roundTree(g, ...polar(facing + 1.15, P.R * 0.76), 0.8); ob(facing + 1.15, P.R * 0.76, 0.6); }
    if (P.id === 'island-03') { flask(g, ...polar(facing - 2.0, P.R * 0.72), 0, '#ffb23d'); ob(facing - 2.0, P.R * 0.72, 0.8); bunting(g, ...polar(facing + 1.0, P.R * 0.84), ...polar(facing + 1.6, P.R * 0.84)); }
    if (P.id === 'island-04') { jars(g, ...polar(facing - 2.0, P.R * 0.74)); ob(facing - 2.0, P.R * 0.74, 1.0); flask(g, ...polar(facing + 1.15, P.R * 0.76), 0, '#5aa8ff'); ob(facing + 1.15, P.R * 0.76, 0.8); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#1f7f9c', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#5b2e9e') : role === 'merchant' ? '#ff6f91' : col[1], role);
      Object.assign(p.userData, { resId: res.id, islandId: P.id });
      if (role === 'merchant') { const [x, z] = polar(1.57, 5.6); p.position.set(x, SURF, z); p.rotation.y = faceOut(1.57); walkers.push({ p, still: true, talk: 0, wave: 0 }); }
      else if (role === 'mentor' || role === 'keeper') {
        const a = isC ? Math.PI / 2 : facing, d = isC ? 3.6 : Math.max(LAND_R[P.id], 2.2) + 0.9;
        const [x, z] = polar(a + (isC ? 0 : 0.35), d); p.position.set(x, SURF, z); p.rotation.y = faceOut(a); p.scale.setScalar(1.12);
        const badge = emojiSprite(isC ? '🔮' : '🎓', 0.5); badge.position.set(0, 2.05, 0); p.add(badge);
        walkers.push({ p, still: true, talk: 0, wave: 0, mentor: true });
      } else {
        walkers.push({ p, rad: P.R * (isC ? 0.58 : 0.58), dirn: walkerK % 2 ? -1 : 1, ph: r() * 6.28, spd: 0.14 + r() * 0.06, talk: 0, wave: 0, rest: walkerK % 2 === 1 });
        walkerK++;
      }
      g.add(p); peopleGroups.push(p);
    });
    // 撿得到的東西（代幣在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.4) + k * 2.2, d = it === 'potion' ? P.R * 0.86 : P.R * 0.45;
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

  /* ---------- 橋（木板拱橋，掛著小燈籠，可以走） ---------- */
  const bridges = [];
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const slats = Math.floor(len / 0.4), archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1;
    for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats); q.add(box(1.75, 0.13, len / slats - 0.05, M(k % 2 ? '#a87148' : '#976240'), 0, archY(z), z)); }
    [-0.85, 0.85].forEach(x => { const P = []; for (let k = 0; k <= 8; k++) { const z = -len / 2 + k * len / 8; P.push(V3(x, archY(z) + 0.72, z)); q.add(cyl(0.06, 0.07, 0.85, 7, M('#6a4fb0'), x, archY(z) + 0.36, z), sph(0.12, glowMat(CANDY[k % 6], 2.2, 0.3), x, archY(z) + 0.86, z, 8, 6)); } q.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 30, 0.035, 5), GOLDM, 0, 0, 0, false)); });
    q.add(cyl(0.5, 0.65, 2.2, 8, M('#8b7fae'), 0, -0.45, 0));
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
  function cat() {      // 戴巫師帽的黑貓
    const g = new THREE.Group(), c = M('#3a3448'), w = M('#8f86a8'), b = sph(0.42, c, 0, 0.5, 0, 12, 9); b.scale.set(0.85, 1.15, 1); g.add(b); [-0.16, 0.16].forEach(x => { g.add(cyl(0.08, 0.09, 0.5, 8, c, x, 0.25, 0.3)); const f = sph(0.1, WHITE, x, 0.06, 0.36, 8, 6); f.scale.z = 1.3; g.add(f); }); g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0.15, -0.35), V3(0.4, 0.1, -0.5), V3(0.65, 0.3, -0.3), V3(0.7, 0.75, -0.25)]), 16, 0.07, 7), c, 0, 0, 0));
    const head = new THREE.Group(); head.position.set(0, 1.12, 0.1); g.add(head); head.add(sph(0.33, c, 0, 0, 0, 13, 10), sph(0.1, w, -0.07, -0.09, 0.28, 8, 6), sph(0.1, w, 0.07, -0.09, 0.28, 8, 6), sph(0.035, M('#f08aa0'), 0, -0.03, 0.37, 5, 4)); [-1, 1].forEach(sg => { const e = cone(0.12, 0.24, 4, c, sg * 0.23, 0.28, 0); e.rotation.z = -sg * 0.35; const y = sph(0.075, M('#ffe14d'), sg * 0.13, 0.06, 0.27, 9, 7); head.add(e, y, sph(0.032, M('#1b1b1b'), sg * 0.13, 0.06, 0.34, 6, 5)); }); const hat = new THREE.Group(); hat.position.set(0, 0.3, -0.02); hat.rotation.x = -0.12; hat.add(cyl(0.38, 0.38, 0.04, 18, M('#7a4fd0'), 0, 0, 0), cone(0.22, 0.55, 14, M('#7a4fd0'), 0, 0.29, 0), cyl(0.225, 0.23, 0.08, 14, GOLDM, 0, 0.06, 0)); head.add(hat); hitBall(g, 0.85, 0.7); g.userData.head = head; g.scale.setScalar(1.25); return g;
  }
  function hen() {
    const g = new THREE.Group(), w = M('#fffaf0'), r = M('#e23b2e'), o = M('#ff9a2e'), b = sph(0.32, w, 0, 0.48, 0, 12, 9); b.scale.set(0.9, 0.9, 1.15); g.add(b); for (let k = -1; k < 2; k++) { const f = box(0.07, 0.36, 0.16, w, k * 0.09, 0.78, -0.36); f.rotation.x = -0.5; g.add(f); } [-1, 1].forEach(sg => { const p = sph(0.2, M('#f0e2c8'), sg * 0.27, 0.48, -0.03, 9, 7); p.scale.set(0.35, 0.75, 1.2); g.add(p, cyl(0.03, 0.03, 0.24, 6, o, sg * 0.11, 0.13, 0.02), box(0.14, 0.03, 0.18, o, sg * 0.11, 0.02, 0.07)); }); const h = new THREE.Group(); h.position.set(0, 0.86, 0.24); g.add(h); h.add(sph(0.17, w, 0, 0, 0, 10, 8), sph(0.06, r, 0, -0.14, 0.15, 6, 5)); const bk = cone(0.06, 0.15, 6, o, 0, -0.01, 0.22); bk.rotation.x = Math.PI / 2; h.add(bk); for (let k = 0; k < 3; k++) h.add(sph(0.06, r, 0, 0.18, 0.08 - k * 0.08, 6, 5)); [-1, 1].forEach(sg => eye(h, sg * 0.1, 0.05, 0.12, 0.028)); g.userData.head = h; const eg = sph(0.13, M('#f1eaff'), 0.55, 0.13, 0.15, 9, 7); eg.scale.y = 1.25; g.add(eg); hitBall(g, 0.7, 0.55); g.scale.setScalar(1.25); return g;
  }
  function cow() {
    const g = new THREE.Group(), w = M('#ffffff'), k = M('#2f333c'), p = M('#ffb9c4'), b = sph(0.55, w, 0, 0.98, -0.1, 14, 10); b.scale.set(0.82, 0.82, 1.35); g.add(b); [[0.38, 1.15, 0.05], [-0.4, 1.05, -0.4], [-0.3, 1.25, 0.25], [0.3, 1.2, -0.55]].forEach(([x, y, z]) => { const s = sph(0.2, k, x, y, z, 9, 7); s.scale.set(0.45, 0.9, 1.1); g.add(s); }); legs4(g, 0.11, 0.7, w, k, [[-0.26, 0.38], [0.26, 0.38], [-0.26, -0.55], [0.26, -0.55]]); const h = new THREE.Group(); h.position.set(0, 1.35, 0.68); g.add(h); const hd = sph(0.28, w, 0, 0, 0, 12, 9); hd.scale.z = 1.15; const mz = sph(0.2, p, 0, -0.1, 0.25, 10, 7); mz.scale.set(1.15, 0.8, 0.8); h.add(hd, mz); [-1, 1].forEach(sg => { h.add(sph(0.035, k, sg * 0.08, -0.07, 0.41, 5, 4)); eye(h, sg * 0.14, 0.09, 0.26, 0.038); const e = sph(0.12, k, sg * 0.33, 0.08, -0.03, 8, 6); e.scale.set(1.3, 0.6, 0.5); h.add(e); const n = cone(0.05, 0.18, 6, M('#e9d9b8'), sg * 0.15, 0.3, -0.02); h.add(n); }); g.userData.head = h; steam(g, 0, 1.4, 1.2, 0.5, 2, 0.9); hitBall(g, 1.0, 1.0); return g;
  }
  function sheep() {
    const g = new THREE.Group(), w = M('#fffdf6'), k = M('#4a4450'); for (let j = 0; j < 15; j++) { const [x, y, z] = nucleusPos(15, 1)[j]; g.add(sph(0.22, w, x * 0.32, 0.72 + y * 0.26, z * 0.42 - 0.05, 8, 6)); } g.add(sph(0.36, w, 0, 0.72, -0.05, 10, 8)); legs4(g, 0.07, 0.42, k, null, [[-0.18, 0.22], [0.18, 0.22], [-0.18, -0.32], [0.18, -0.32]]); const h = new THREE.Group(); h.position.set(0, 0.95, 0.52); g.add(h); const hd = sph(0.2, k, 0, 0, 0, 11, 8); hd.scale.set(0.85, 1.05, 1.1); h.add(hd, sph(0.17, w, 0, 0.17, -0.03, 8, 6)); [-1, 1].forEach(sg => { h.add(sph(0.045, w, sg * 0.09, 0.03, 0.17, 7, 5)); eye(h, sg * 0.09, 0.03, 0.205, 0.024); const e = sph(0.09, k, sg * 0.22, 0.05, -0.02, 7, 5); e.scale.set(1.4, 0.5, 0.6); h.add(e); }); g.userData.head = h; hitBall(g, 0.8, 0.7); g.scale.setScalar(1.2); return g;
  }
  function snail() {
    const g = new THREE.Group(), c = M('#f2cfa0'), b = sph(0.26, c, 0, 0.14, 0.05, 11, 7); b.scale.set(0.75, 0.5, 2.3); g.add(b); const pts = []; for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU * 2.1, r = 0.46 * (1 - k / 58); pts.push(V3(k / 48 * 0.12, 0.56 + Math.sin(a - 1.2) * r * 0.85, -0.1 + Math.cos(a - 1.2) * r * 0.85)); } g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.13, 8), M('#c9652f', { flatShading: false }), 0, 0, 0), sph(0.36, M('#e08a4a'), 0, 0.56, -0.1, 12, 9)); const h = new THREE.Group(); h.position.set(0, 0.3, 0.6); g.add(h); h.add(sph(0.17, c, 0, 0, 0, 10, 8)); [-1, 1].forEach(sg => { h.add(beam(V3(sg * 0.06, 0.1, 0.03), V3(sg * 0.14, 0.38, 0.1), 0.025, c)); h.add(sph(0.055, WHITE, sg * 0.14, 0.4, 0.1, 7, 5)); eye(h, sg * 0.14, 0.4, 0.14, 0.03); }); g.userData.head = h; hitBall(g, 0.75, 0.45); g.scale.setScalar(1.3); return g;
  }
  function owl() {
    const g = new THREE.Group(), c = M('#8a6a4a'), w = M('#f3e3c4'); g.add(cyl(0.55, 0.6, 0.5, 12, M('#4a5d8f'), 0, 0.25, 0)); const b = sph(0.36, c, 0, 0.92, 0, 12, 9); b.scale.set(0.95, 1.2, 0.9); const bl = sph(0.27, w, 0, 0.86, 0.14, 10, 8); bl.scale.y = 1.2; g.add(b, bl); [-1, 1].forEach(sg => { const f = sph(0.2, M('#6b4f36'), sg * 0.33, 0.9, -0.02, 8, 6); f.scale.set(0.4, 1.5, 0.9); g.add(f, box(0.12, 0.05, 0.16, M('#f2b134'), sg * 0.13, 0.52, 0.2)); });
    const head = new THREE.Group(); head.position.set(0, 1.42, 0.02); g.add(head); head.add(sph(0.31, c, 0, 0, 0, 12, 9)); [-1, 1].forEach(sg => { const e = cyl(0.13, 0.13, 0.05, 16, w, sg * 0.13, 0.03, 0.27), i = cyl(0.075, 0.075, 0.06, 12, M('#1b1b1b'), sg * 0.13, 0.03, 0.29), r = cone(0.08, 0.2, 5, c, sg * 0.18, 0.32, 0); e.rotation.x = i.rotation.x = Math.PI / 2; r.rotation.z = -sg * 0.3; head.add(e, i, r); }); const bk = cone(0.055, 0.14, 5, M('#f2b134'), 0, -0.07, 0.33); bk.rotation.x = Math.PI / 2 + 0.5; head.add(bk); hitBall(g, 0.85, 0.95); g.userData.head = head; return g;
  }
  function frog() {      // 青蛙：鳴囊會鼓起來
    const g = new THREE.Group(), c = M('#5ac04f'), l = M('#d9f2b0'), b = sph(0.3, c, 0, 0.24, 0, 12, 9); b.scale.set(1.05, 0.75, 1.1); g.add(b); [-1, 1].forEach(sg => { g.add(sph(0.11, c, sg * 0.16, 0.46, 0.14, 9, 7)); eye(g, sg * 0.17, 0.49, 0.22, 0.05); const h = sph(0.16, c, sg * 0.3, 0.13, -0.12, 9, 7); h.scale.set(0.7, 0.7, 1.4); g.add(h, sph(0.07, c, sg * 0.2, 0.05, 0.28, 7, 5)); }); const sac = sph(0.17, l, 0, 0.18, 0.27, 11, 9); g.add(sac); g.userData.sac = sac; hitBall(g, 0.55, 0.25); g.scale.setScalar(1.35); return g;
  }
  function bat() {
    const g = new THREE.Group(), k = M('#4a3f6b'), b = sph(0.13, k, 0, 0, 0, 9, 7); b.scale.z = 1.5; g.add(b, sph(0.11, k, 0, 0.05, 0.22, 9, 7)); [-1, 1].forEach(sg => { g.add(cone(0.05, 0.16, 4, M('#ff8fc7'), sg * 0.07, 0.18, 0.2)); eye(g, sg * 0.045, 0.08, 0.31, 0.022); });
    const wing = sg => { const w = new THREE.Group(), geo = new THREE.BufferGeometry(), P = [[0, 0, 0.14], [0.45, 0.04, 0.24], [0.85, 0, 0.0], [0.62, -0.02, -0.12], [0.4, 0, -0.06], [0.2, -0.02, -0.16], [0, 0, -0.12]], F = []; for (let i = 1; i < 6; i++) [0, i, i + 1].forEach(j => F.push(P[j][0] * sg, P[j][1], P[j][2])); geo.setAttribute('position', new THREE.Float32BufferAttribute(F, 3)); geo.computeVertexNormals(); w.add(mesh(geo, M('#6b5c9c', { side: THREE.DoubleSide }), 0, 0, 0)); g.add(w); return w; }; g.userData.wing = { pl: wing(-1), pr: wing(1) }; return g;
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
    ['cat', 'center', 0.42 - CF, 0.62], ['owl', 'center', 3.55 - CF, 0.8],
    ['frog', 'island-01', Math.PI - 0.12, 0.68], ['dog', 'island-01', 2.2, 0.72],
    ['cow', 'island-02', Math.PI + 0.1, 0.68], ['snail', 'island-02', 2.2, 0.72],
    ['hen', 'island-03', Math.PI + 0.02, 0.68], ['cat', 'island-03', 2.2, 0.72],
    ['sheep', 'island-04', Math.PI - 0.05, 0.68], ['owl', 'island-04', 2.2, 0.74],
    ['duck', 'island-01', Math.PI - 0.5, 1.45], ['duck', 'island-04', Math.PI + 0.5, 1.45], ['duck', 'center', 1.57 - CF, 1.35], ['duck', 'island-02', 0.9, 1.5]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    m = { cat, dog, owl, frog, hen, cow, sheep, snail, duck }[kind]();
    spec.zy = { cat: 2.0, owl: 2.0, dog: 1.5, cow: 2.0, sheep: 1.5 }[kind] || 1.2;
    if (kind === 'duck') { spec.rr = Math.hypot(cx, cz); spec.ang0 = Math.atan2(cz, cx); }
    m.position.set(cx, SURF, cz);
    addAnimal(kind, m, host, spec);
  });
  // 蝙蝠：三隻一組在天上飛，晚上也不休息
  const flocks = MOBILE ? 2 : 3;
  for (let f = 0; f < flocks; f++) {
    const g = new THREE.Group(), birds = [];
    for (let k = 0; k < 3; k++) { const b = bat(); b.scale.setScalar(1.9); const row = Math.ceil(k / 2), side = k === 0 ? 0 : (k % 2 ? -1 : 1); b.position.set(side * row * 2.4, k * 0.7, -row * 1.8); g.add(b); birds.push(b); }
    g.add(sph(1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, -0.8, 6, 4));
    addAnimal('bat', g, 'sky', { flock: true, birds, rad: 22 + f * 8, y: 9.5 + f * 1.8, spd: 0.07 + f * 0.015, dir: f % 2 ? 1 : -1, night: 'fly', ph: f * 2.1 });
  }

  /* ---------- 天空：雲、飛天掃帚、彩色光點、大釜船、螢火蟲 ---------- */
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
  // 飛天掃帚：載著藥水瓶，繞著群島飛
  const planes = [];
  for (let k = 0; k < (MOBILE ? 4 : 7); k++) { const g = new THREE.Group(), q = new THREE.Group(); g.add(q); const st = cyl(0.07, 0.07, 3.0, 8, WOOD, 0, 0, 0); st.rotation.x = Math.PI / 2; const br = cone(0.42, 1.3, 9, M('#e0a848'), 0, 0, -1.7); br.rotation.x = Math.PI / 2; const bd = cyl(0.2, 0.2, 0.16, 10, M(CANDY[k % 6]), 0, 0, -1.15); bd.rotation.x = Math.PI / 2; q.add(st, br, bd); bottle(q, 0, 0.05, 0.1, 0.9, CANDY[k % 6], k % 3); q.scale.setScalar(1.15); q.rotation.y = k % 2 ? 0 : Math.PI; g.traverse(o => { o.castShadow = false; o.raycast = () => {}; }); scene.add(g); const dir = k % 2 ? 1 : -1; planes.push({ g, rad: 33 + k * 6, y: 11 + (k * 3.7) % 9, ph: k * 1.35, spd: 0.07 - k * 0.004, dir, broom: true }); }
  // 彩色光點：慢慢飄下來
  const RN = MOBILE ? 45 : 90, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(RN * 3), snowCol = new Float32Array(RN * 3), snowV = [];
  for (let k = 0; k < RN; k++) { snowArr.set([(Math.random() - 0.5) * 90, Math.random() * 16, (Math.random() - 0.5) * 90], k * 3); const c = new THREE.Color(['#ffd966', '#c9a8ff', '#ffffff', '#8fe8cf', '#ff9ad2'][k % 5]); snowCol.set([c.r, c.g, c.b], k * 3); snowV.push(0.5 + Math.random() * 0.7); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3)); snowGeo.setAttribute('color', new THREE.BufferAttribute(snowCol, 3));
  const snowMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  // 大釜船
  const boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(), c = ['#ff7a59', '#45c79a', '#a874ff'][k]; cauldron(g, 0, -0.35, 0, 1.25, c, 4); g.add(cyl(0.05, 0.05, 2.6, 6, WOOD, 0, 2.1, 0)); const sl = plate(g, 1.4, 1.2, drawTex(128, 110, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 110); x.fillStyle = c; x.fillRect(0, 0, 128, 12); x.fillRect(0, 98, 128, 12); x.fillStyle = '#3a2160'; x.font = `800 44px ${TF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(['H₂', 'O₂', 'CO₂'][k], 64, 57); }), 0.75, 2.75, 0); sl.material.side = THREE.DoubleSide; g.traverse(o => { o.raycast = () => {}; }); scene.add(g); boats.push({ g, rad: 40 + k * 10, ph: k * 2.1, spd: 0.035 - k * 0.006 });
  }
  const FF = 90, ffGeo = new THREE.BufferGeometry(), ffPos = new Float32Array(FF * 3), ffSeed = [];
  const ffHosts = ['island-01', 'center', 'island-02', 'island-03', 'island-04', 'center'];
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
    const w = container.clientWidth, h = container.clientHeight, items = [], front = camera.position.z > 24;      // 從正面看時，中央島的牌子放在島的前緣，不擋後面的島
    PLACE.forEach(P => {
      const n = worldNodes[P.id], L = labels[P.id];
      tv.set(n.pos.x, (P.id !== 'center' ? 8.7 : front ? -1.5 : 12.8), n.pos.z + (P.id === 'center' && front ? 12.5 : 0)).project(camera);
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
  let bgHex = '#f1eaff';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 1.35, n);
    hemi.color.set('#fbf8ff').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#aab0dc'), n);
    hemi.groundColor.set('#cfc2e4').lerp(new THREE.Color('#3b2f66'), n);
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
    sea.material.color.set('#ffffff').lerp(new THREE.Color('#ffc0c8'), w * 0.5).lerp(new THREE.Color('#7f78a8'), n); [steamMat, ...Object.values(steamCol)].forEach(m => { m.opacity = lerp(0.6, 0.3, n); });
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#120a2a'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#8f86f0').lerp(new THREE.Color('#e0709a'), w * 0.7).lerp(new THREE.Color('#1c1450'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#a58fe0'), 0.55).lerp(new THREE.Color('#31286a'), curN); silhouettes.userData.rim.color.copy(cA).lerp(new THREE.Color('#bda9ec'), 0.4).lerp(new THREE.Color('#40357e'), curN);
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
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過巨大釜與雲海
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
        case 'dog': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.4; m.userData.tail.rotation.z = sleep ? 0 : Math.sin(t * 16) * 0.5; m.userData.head.rotation.z = sleep ? 0.2 : Math.sin(t * 1.2) * 0.12; m.userData.tongue.scale.z = sleep ? 0.2 : 1 + Math.sin(t * 14) * 0.25; break; }
        case 'cat': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.25) * 0.3; m.userData.head.rotation.set(sleep ? 0.4 : Math.sin(t * 0.9) * 0.1, 0, sleep ? 0.2 : Math.sin(t * 0.7) * 0.2); break; }
        case 'owl': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6; m.userData.head.rotation.y = sleep ? 0 : Math.sin(t * 0.6) * 1.1; break; }
        case 'frog': { m.position.set(a.cx, SURF + (sleep ? 0 : Math.max(0, Math.sin(t * 1.4) - 0.8) * 1.5), a.cz); m.rotation.y = 0.7; m.userData.sac.scale.setScalar(sleep ? 0.6 : 0.7 + Math.max(0, Math.sin(t * 4)) * 0.75); break; }
        case 'hen': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.7 + Math.sin(t * 0.35) * 0.6; m.userData.head.rotation.x = sleep ? 0.4 : Math.max(0, Math.sin(t * 2.4)) * 0.9; break; }
        case 'cow': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.2) * 0.35; m.userData.head.rotation.x = sleep ? 0.35 : Math.sin(t * 0.8) * 0.1; m.userData.head.rotation.z = sleep ? 0 : Math.sin(t * 2.2) * 0.05; break; }
        case 'sheep': { m.position.set(a.cx, SURF + (sleep ? 0 : Math.max(0, Math.sin(t * 2.6)) * 0.12), a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.5; m.userData.head.rotation.x = sleep ? 0.4 : Math.sin(t * 1.1) * 0.12; break; }
        case 'snail': { m.position.set(a.cx + (sleep ? 0 : Math.sin(t * 0.18) * 0.4), SURF, a.cz); m.rotation.y = 0.9; m.userData.head.rotation.y = sleep ? 0 : Math.sin(t * 0.7) * 0.4; break; }
        case 'duck': { const ang = a.ang0 + Math.sin(t * 0.22) * 0.2, dr = Math.cos(t * 0.22) >= 0 ? 1 : -1; m.position.set(Math.cos(ang) * a.rr, SEA + 0.1 + (sleep ? 0 : Math.sin(t * 2) * 0.08), Math.sin(ang) * a.rr); m.rotation.set(0, -ang + (dr > 0 ? 0 : Math.PI), sleep ? 0 : Math.sin(t * 2.4) * 0.06); break; }
        case 'bat': {
          const tt = tm * a.spd * a.dir + a.ph; m.position.set(Math.cos(tt) * a.rad, a.y + Math.sin(tt * 3) * 0.5, Math.sin(tt) * a.rad + 3);
          m.rotation.y = -tt + (a.dir > 0 ? Math.PI : 0);
          a.birds.forEach((b, k) => { const f = Math.sin(time * 11 * (motion ? 1 : 0) + k * 0.9) * -0.7; b.userData.wing.pl.rotation.z = f; b.userData.wing.pr.rotation.z = -f; });
          break;
        }
      }
    });

    // 撿得到的東西：上下浮動
    pickups.forEach(o => { if (o.s.visible) { o.s.position.y = o.base + Math.sin(tm * 2.4 + o.ph) * 0.12; o.ring.material.opacity = 0.5 + Math.sin(time * 3 + o.ph) * 0.3; } });
    if ((frames & 63) === 0) hooks.syncPickups && hooks.syncPickups();

    // 天空、飛天掃帚、彩色光點、海
    clouds.forEach(c => { c.a += c.v * dt * motion; c.g.position.x = Math.cos(c.a) * c.d; c.g.position.z = Math.sin(c.a) * c.d; c.g.rotation.y = -c.a; c.g.visible = cinema || camera.position.distanceTo(c.g.position) > 70; });
    boats.forEach(b => { const t = tm * b.spd + b.ph; b.g.position.set(Math.cos(t) * b.rad, SEA + 0.3 + Math.sin(tm * 1.5 + b.ph) * 0.15, Math.sin(t) * b.rad); b.g.rotation.y = -t; b.g.rotation.z = Math.sin(tm * 1.3 + b.ph) * 0.05; });
    foams.forEach(f => { const s = 1 + Math.sin(tm * 0.8 + f.ph) * 0.025; f.m.scale.set(s, s, 1); f.m.material.opacity = (0.28 + Math.sin(tm * 0.8 + f.ph) * 0.1) * (1 - curN * 0.6); });
    planes.forEach((b, k) => { const a = tm * b.spd * b.dir + b.ph; b.g.position.set(Math.cos(a) * b.rad, b.y + Math.sin(tm * 0.9 + k) * 1.2, Math.sin(a) * b.rad); b.g.rotation.set(0, -a + Math.sin(tm * 0.5 + k) * 0.12, Math.sin(tm * 1.1 + k) * 0.18); });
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
