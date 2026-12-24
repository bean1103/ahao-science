// 3D 巨人的書桌群島（Three.js r160）：書本疊成的島、地標（上皿天平、直尺與放大鏡、大量筒、密度水槽）、直尺橋、居民、動物、冒險者、檯燈與筆筒遠景、紙飛機與紙船、日夜燈光、運鏡、地面漫遊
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
  scene.background = new THREE.Color('#eaf5f1');
  scene.fog = new THREE.Fog('#eaf5f1', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#8fb0cf') }, hor: { value: new THREE.Color('#eaf5f1') } };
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
  /* ---------- 遠景：巨人的檯燈、馬克杯、地球儀、筆筒、書牆 ---------- */
  const VOLC = new THREE.Vector3(-34, 0, -175);
  const CANDY = ['#e4572e', '#2e86ab', '#f2b134', '#3d9970', '#8d5fd3', '#e88fb0', '#4a5d8f'];
  const mist = haloTex('rgba(255,255,255,0.75)', 'rgba(255,255,255,0)');
  const steams = [];
  function steam(g, x, y, z, n, size, rise) {      // 茶杯的熱氣：往上飄、慢慢變大變淡
    for (let k = 0; k < n; k++) {
      const m = new THREE.SpriteMaterial({ map: mist, transparent: true, depthWrite: false, opacity: 0.3 });
      const sp2 = new THREE.Sprite(m); sp2.raycast = () => {}; g.add(sp2);
      steams.push({ sp: sp2, m, x, y, z, t: k / n, size, rise, dx: (Math.random() - 0.5) * size, dz: (Math.random() - 0.5) * size });
    }
  }
  const poolMat = new THREE.MeshStandardMaterial({ color: '#3aa7d6', emissive: '#1f7fb0', emissiveIntensity: 0.2, roughness: 0.15, flatShading: true });
  glowMats.push({ m: poolMat, max: 0.5, base: 0.2 });
  function pencil(len, r, col) {       // 立著的六角鉛筆，筆尖朝上，底在 y＝0
    const q = new THREE.Group(), tip = r * 2.6; q.add(cyl(r, r, r * 1.1, 6, M('#f29db4'), 0, r * 0.55, 0), cyl(r * 1.05, r * 1.05, r * 0.7, 6, M('#cfd6dd'), 0, r * 1.45, 0), cyl(r, r, len - tip - r * 1.8, 6, M(col), 0, r * 1.8 + (len - tip - r * 1.8) / 2, 0), cone(r, tip, 6, M('#f3d3a2'), 0, len - tip / 2, 0), cone(r * 0.34, tip * 0.34, 6, M('#3a3f4a'), 0, len - tip * 0.17, 0)); return q;
  }
  const far = (x, z) => { const g = new THREE.Group(); g.position.set(x, SEA - 0.6, z); g.rotation.y = Math.atan2(-x, -z); return g; };
  const flat = g => { g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); scene.add(g); return g; };
  function deskLamp(x, z) {        // 遠方的大檯燈：晚上會亮
    const g = far(x, z), c = M('#e4572e'), d = M('#39424e'); g.add(cyl(13, 14.5, 3.4, 28, c, 0, 1.7, 0), cyl(3, 3.6, 3, 16, d, 0, 4.6, 0));
    const A = new THREE.Vector3(0, 5, 0), B = new THREE.Vector3(-15, 30, 0), D = new THREE.Vector3(4, 51, 3); g.add(beam(A, B, 1.1, d), beam(B, D, 1.0, d), sph(2.1, c, B.x, B.y, B.z, 14, 10), sph(1.9, c, D.x, D.y, D.z, 14, 10));
    const hd = new THREE.Group(); hd.position.set(10, 47, 5); hd.rotation.set(0.35, 0, 0.45); g.add(hd); hd.add(mesh(new THREE.CylinderGeometry(3.4, 12, 13, 26, 1, true), M('#e4572e', { side: THREE.DoubleSide }), 0, 0, 0), cyl(3.4, 3.4, 1.4, 20, d, 0, 7, 0)); const bulb = sph(4.6, glowMat('#ffe9a8', 2.6, 0.55), 0, -4.2, 0, 16, 12); hd.add(bulb);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex('rgba(255,236,170,0.8)', 'rgba(255,214,120,0)'), transparent: true, depthWrite: false, fog: false })); halo.scale.set(58, 58, 1); halo.position.set(11, 41, 7); g.add(halo); anims.push(() => { halo.material.opacity = 0.18 + curN * 0.72; });
    return flat(g);
  }
  function farMug(x, z) { const g = far(x, z), c = M('#2e86ab'); g.add(cyl(11, 10, 22, 28, c, 0, 11, 0), cyl(9.8, 9.8, 0.6, 24, M('#6b3f22'), 0, 22, 0, false)); const h = mesh(new THREE.TorusGeometry(6, 1.5, 9, 22), c, 13, 11, 0); g.add(h); for (let k = 0; k < 3; k++) g.add(box(0.6, 4 + k * 2, 0.6, M('#ffffff'), -4 + k * 4, 11, 10.6)); return flat(g); }
  function farGlobe(x, z) { const g = far(x, z), wood = M('#a9764a'); g.add(cyl(9, 10, 2.4, 24, wood, 0, 1.2, 0), cyl(1.1, 1.4, 8, 10, wood, 0, 6, 0)); const b = new THREE.Group(); b.position.set(0, 23, 0); b.rotation.z = 0.41; g.add(b); const e = sph(13, M('#4aa3df'), 0, 0, 0, 26, 18); b.add(e); const r = rng(9); for (let k = 0; k < 16; k++) { const a = r() * TAU, y = (r() - 0.5) * 1.5, q = Math.sqrt(1 - y * y * 0.9), m = ico(3 + r() * 2.8, M(k % 3 ? '#7cc06b' : '#e8cf8c'), Math.cos(a) * q * 11.2, y * 11, Math.sin(a) * q * 11.2, 1); b.add(m); } const ar = mesh(new THREE.TorusGeometry(14.6, 0.7, 8, 40), M('#d8a531'), 0, 0, 0); b.add(ar); anims.push(t => { e.parent.rotation.y = t * 0.05 * motion; ar.rotation.y = -t * 0.05 * motion; }); return flat(g); }
  function farCup(x, z) { const g = far(x, z); g.add(cyl(10, 9, 18, 8, M('#4a5d8f'), 0, 9, 0), cyl(10.4, 10.4, 1.4, 8, M('#f2b134'), 0, 17.6, 0)); [[-4, 34, 1.9, '#f2b134', 0.14], [2, 39, 1.8, '#3d9970', -0.05], [5.5, 31, 1.7, '#e4572e', -0.2], [-1, 30, 1.7, '#8d5fd3', 0.05]].forEach(([px, l, r, c, a], k) => { const p = pencil(l, r, c); p.position.set(px, 2, k % 2 ? 2 : -2); p.rotation.z = a; g.add(p); }); return flat(g); }
  function farBooks(x, z, n, seed) { const g = far(x, z), r = rng(seed); let px = -n * 2.6; for (let k = 0; k < n; k++) { const w = 4 + r() * 3, h = 22 + r() * 14, c = CANDY[Math.floor(r() * 7)]; g.add(box(w, h, 16, M(c), px + w / 2, h / 2, 0), box(w * 0.7, 1.2, 0.4, M('#f7eccf'), px + w / 2, h * 0.8, 8.1), box(w * 0.7, 1.2, 0.4, M('#f7eccf'), px + w / 2, h * 0.24, 8.1)); px += w + 0.25; } return flat(g); }
  deskLamp(VOLC.x, VOLC.z);
  farMug(24, -186);
  hiOnly.push(farGlobe(74, -176), farCup(-92, -166), farBooks(128, -140, 9, 4), farBooks(-142, -120, 8, 8), farBooks(150, 30, 9, 15), farBooks(-156, 26, 8, 23));
  // 更遠的書牆剪影
  const silMat = new THREE.MeshBasicMaterial({ color: '#b9d3cd', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes);
  { const r = rng(17); for (let k = 0; k < 64; k++) { const a = (k / 64) * TAU, d = 236 + r() * 8; if (Math.abs(a - 4.5) < 0.12) continue; const h = 16 + r() * 22, m = box(18 + r() * 5, h, 6, silMat, Math.cos(a) * d, SEA + h / 2 - 1, Math.sin(a) * d); m.rotation.y = faceOut(a); m.castShadow = false; m.receiveShadow = false; silhouettes.add(m); } }
  hiOnly.push(silhouettes);
  /* ---------- 海與浪花 ---------- */
  const seaGeo = new THREE.PlaneGeometry(560, 560, 64, 64);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#3d8fd0', flatShading: true, roughness: 0.3, metalness: 0.1 }));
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

  /* ---------- 島的底座：四座小島是疊起來的大書，中央島是一捲大捲尺；上面鋪著切割墊 ---------- */
  const matTex = round => drawTex(1024, 1024, (x, w) => {
    x.fillStyle = round ? '#2f8f7a' : '#3a9a72'; x.fillRect(0, 0, w, w); const N = 20, c = w / N;
    for (let k = 0; k <= N; k++) { x.strokeStyle = k % 5 ? 'rgba(255,255,255,.22)' : 'rgba(255,250,214,.62)'; x.lineWidth = k % 5 ? 1.6 : 4; x.beginPath(); x.moveTo(k * c, 0); x.lineTo(k * c, w); x.moveTo(0, k * c); x.lineTo(w, k * c); x.stroke(); }
    x.strokeStyle = 'rgba(255,250,214,.4)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, w); x.moveTo(w, 0); x.lineTo(0, w); x.stroke();
    if (!round) { x.fillStyle = '#fff6cf'; x.font = `700 26px ${TF}`; x.textAlign = 'center'; for (let k = 1; k < N; k++) { x.fillText(k, k * c, 24); x.fillText(k, k * c, w - 8); } }
  });
  const matSq = new THREE.MeshStandardMaterial({ map: matTex(false), roughness: 0.95 }), matRd = new THREE.MeshStandardMaterial({ map: matTex(true), roughness: 0.95 });
  const PIN = ['#e4572e', '#f2b134', '#2e86ab', '#e88fb0', '#8d5fd3'];
  function pushpin(g, x, y, z, s, col) { g.add(cyl(0.2 * s, 0.26 * s, 0.1 * s, 12, M(col), x, y + 0.05 * s, z), cyl(0.12 * s, 0.17 * s, 0.34 * s, 10, M(col), x, y + 0.26 * s, z), cyl(0.24 * s, 0.2 * s, 0.1 * s, 12, M(col), x, y + 0.46 * s, z)); }
  function paperclip(g, x, y, z, s, rot, col) { const pts = [[0, 0.5], [0, -0.4], [0.12, -0.52], [0.24, -0.4], [0.24, 0.36], [0.06, 0.62], [-0.12, 0.36], [-0.12, -0.24]].map(([a, b]) => new THREE.Vector3(a * s, 0, b * s)); const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.03 * s, 5), M(col, { metalness: 0.3 }), x, y, z, false); m.rotation.y = rot; g.add(m); }
  function buildIsland(R, seed, lushSide, facing, round) {
    const g = new THREE.Group(), r = rng(seed), off = Math.floor(r() * 5), cream = M('#fbf3dc');
    const q = new THREE.Group(); q.rotation.y = -facing; g.add(q);            // 局部 +x 朝向橋
    const foamM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false });
    if (round) {       // 大捲尺：黃色外殼＋一圈刻度
      g.add(cyl(R * 1.05, R * 1.07, 3.6, 48, M('#f2b134'), 0, -1.4, 0), cyl(R * 1.08, R * 1.08, 0.5, 48, M('#39424e'), 0, 0.12, 0), cyl(R * 1.075, R * 1.075, 1.3, 48, cream, 0, -0.95 + 0.25, 0));
      for (let k = 0; k < 120; k++) { const a = k * TAU / 120, h = k % 10 ? (k % 5 ? 0.34 : 0.55) : 0.95, m = box(0.05, h, 0.05, M(k % 10 ? '#39424e' : '#d1332e'), Math.cos(a) * R * 1.078, -0.06 - h / 2, Math.sin(a) * R * 1.078); m.castShadow = false; g.add(m); }
      const top = mesh(new THREE.CircleGeometry(R * 1.05, 48), matRd, 0, SURF - 0.02, 0, false); top.rotation.x = -Math.PI / 2; g.add(cyl(R * 1.05, R * 1.05, 0.2, 48, M('#2f8f7a'), 0, SURF - 0.13, 0), top);
      const f = mesh(new THREE.RingGeometry(R * 1.09, R * 1.2, 48), foamM, 0, SEA + 0.4, 0, false); f.rotation.x = -Math.PI / 2; g.add(f); foams.push({ m: f, ph: r() * 6 });
    } else {
      const S2 = R * 2.08;
      for (let k = 0; k < 3; k++) {       // 三本疊起來的書
        const b = new THREE.Group(), c = M(PIN[(off + k) % 5]), y = -3.45 + k * 1.3, w = S2 * (1.05 - k * 0.02); b.position.y = y; b.rotation.y = k === 2 ? 0 : (k ? 0.045 : -0.07); q.add(b);
        b.add(box(w, 0.16, w, c, 0, 0.08, 0), box(w * 0.965, 0.98, w * 0.965, cream, 0, 0.65, 0.05), box(w, 0.16, w, c, 0, 1.22, 0), box(w, 1.3, 0.22, c, 0, 0.65, -w / 2 + 0.05));
        for (let j = 0; j < 3; j++) { const l = M('#e5d8b4'), yy = 0.35 + j * 0.3; [-1, 1].forEach(sd => { const e = box(0.02, 0.03, w * 0.95, l, sd * w * 0.4835, yy, 0.05); e.castShadow = false; b.add(e); }); const e = box(w * 0.95, 0.03, 0.02, l, 0, yy, w * 0.4835 + 0.05); e.castShadow = false; b.add(e); }
        [-0.3, 0.3].forEach(px => b.add(box(0.5, 1.32, 0.05, M('#ffe9a8'), px * w, 0.65, -w / 2 - 0.06)));
      }
      const top = mesh(new THREE.PlaneGeometry(S2 * 0.975, S2 * 0.975), matSq, 0, SURF - 0.02, 0, false); top.rotation.x = -Math.PI / 2; q.add(box(S2 * 0.975, 0.1, S2 * 0.975, M('#2c7a5a'), 0, SURF - 0.075, 0), top);
      // 四個角落：圖釘、迴紋針、小方塊
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz], k) => { const cx = sx * R * 0.9, cz = sz * R * 0.9; if (k % 2) { pushpin(q, cx, SURF - 0.02, cz, 1.5, PIN[(off + k) % 5]); pushpin(q, cx - sx * 0.75, SURF - 0.02, cz + sz * 0.05, 1.1, PIN[(off + k + 2) % 5]); } else { paperclip(q, cx, SURF + 0.03, cz, 1.3, r() * 3, '#8d99a6'); paperclip(q, cx - sx * 0.6, SURF + 0.03, cz - sz * 0.3, 1.0, r() * 3, PIN[(off + k) % 5]); } });
      const f = mesh(new THREE.RingGeometry(R * 1.49, R * 1.62, 4, 1, Math.PI / 4), foamM, 0, SEA + 0.4, 0, false); f.rotation.x = -Math.PI / 2; q.add(f); foams.push({ m: f, ph: r() * 6 });
    }
    // 散落的便利貼和小圖釘
    for (let k = 0; k < 6; k++) { const [x, z] = polar(lushSide + (r() - 0.5) * 1.5, R * (0.66 + r() * 0.24)), w = 0.55 + r() * 0.3, n = box(w, 0.02, w, M(['#ffe066', '#ffb3c7', '#a5e3f0', '#c9f0a8'][k % 4]), x, SURF + 0.005 + k * 0.004, z); n.rotation.y = r() * 3; n.castShadow = false; g.add(n); }
    for (let k = 0; k < 8; k++) { const [x, z] = polar(r() * 6.28, R * (0.89 + r() * 0.05)); pushpin(g, x, SURF, z, 0.5 + r() * 0.25, PIN[k % 5]); }
    return { g, r };
  }
  function inkBottle(g, x, y, z, rad) {          // 墨水瓶：蓋子開著，墨水滴會跳起來
    g.add(cyl(rad * 0.95, rad * 1.05, 0.75, 8, glassM('#cfe6ff', 0.4), x, y + 0.38, z), cyl(rad * 0.86, rad * 0.95, 0.5, 8, poolMat, x, y + 0.28, z), cyl(rad * 0.5, rad * 0.55, 0.22, 14, M('#39424e'), x, y + 0.85, z));
    const drops = []; for (let k = 0; k < 6; k++) { const d = sph(0.07, M('#2b7fc4'), x, y + 1, z, 6, 5); d.castShadow = false; g.add(d); drops.push(d); }
    anims.push(t => drops.forEach((d, k) => { const u = (t * 0.6 * motion + k / 6) % 1, a = k * 2.4, w = u * rad * 0.5; d.position.set(x + Math.cos(a) * w, y + 0.85 + u * 1.7 - u * u * 1.75, z + Math.sin(a) * w); }));
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#ffe58a'), s2 = M('#ffc2d1');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = box(0.58, 0.05, 0.58, k % 2 ? s1 : s2, x, SURF + 0.025, z); s.rotation.y = k * 0.7; s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = box(0.5, 0.05, 0.5, s1, x, SURF + 0.03, z); s.rotation.y = -facing; s.castShadow = false; g.add(s); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#f3d3a2'), n = 7, rr = R * 0.88;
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
  function stapler(g, x, z, rot) {     // 訂書機
    const q = grp(x, z, rot), c = M('#d1332e'), d = M('#39424e'); q.add(box(2.4, 0.14, 0.56, d, 0, 0.09, 0), box(2.1, 0.2, 0.4, M('#cfd6dd'), -0.05, 0.36, 0)); const up = new THREE.Group(); up.position.set(-1.05, 0.5, 0); q.add(up); up.add(box(2.3, 0.26, 0.5, c, 1.1, 0.12, 0), cyl(0.2, 0.2, 0.52, 12, c, 0, 0, 0)); up.children[1].rotation.x = Math.PI / 2; anims.push(t => { up.rotation.z = 0.1 + Math.max(0, Math.sin(t * 1.3 * motion)) * 0.14; }); g.add(q);
  }
  function bench(g, x, z, rot) {
    const q = grp(x, z, rot), w = M('#f3d3a2');
    q.add(box(1, 0.08, 0.36, w, 0, 0.38, 0)); q.add(box(1, 0.3, 0.06, w, 0, 0.6, -0.16));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {       // 1 立方公分的小方塊，疊成一堆
    const c = ['#e4572e', '#f2b134', '#2e86ab', '#3d9970', '#8d5fd3', '#e88fb0'], w = 0.36; let k = 0;
    [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1], [0, 1, 0], [1, 1, 0], [0, 2, 0], [2.2, 0, 0.6]].forEach(([a, b, d]) => { g.add(box(w * 0.96, w * 0.96, w * 0.96, M(c[k++ % 6]), x + (a - 0.5) * w, SURF + (b + 0.5) * w, z + (d - 0.5) * w)); });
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
  function tree(g, x, z, s) {      // 插在黏土裡的三枝鉛筆
    const q = grp(x, z, x * 3); q.add(cyl(0.42 * s, 0.55 * s, 0.34 * s, 9, M('#8fc7b8'), 0, 0.17 * s, 0));
    [['#f2b134', 3.0, 0, 0.05, 0], ['#e4572e', 2.35, 0.2, -0.2, 0.12], ['#2e86ab', 2.1, -0.2, 0.22, -0.1]].forEach(([c, l, px, rz, rx]) => { const p = pencil(l * s, 0.14 * s, c); p.position.set(px * s, 0.12 * s, 0); p.rotation.set(rx, 0, rz); q.add(p); }); g.add(q);
  }
  function plum(g, x, z, s) {      // 小盆栽：多肉植物
    const q = grp(x, z, 0); q.add(cyl(0.62 * s, 0.46 * s, 0.75 * s, 10, M('#d9764a'), 0, 0.38 * s, 0), cyl(0.68 * s, 0.66 * s, 0.16 * s, 10, M('#c2603a'), 0, 0.78 * s, 0), cyl(0.58 * s, 0.58 * s, 0.05 * s, 10, M('#6b4a35'), 0, 0.87 * s, 0));
    [[0, 9, 0.62, 0.95, '#6fbf73'], [1, 7, 0.42, 0.72, '#86d08a'], [2, 5, 0.22, 0.5, '#a8e0a0']].forEach(([lv, n, d, tilt, c]) => { for (let k = 0; k < n; k++) { const a = k * TAU / n + lv * 0.4, lf = sph(0.2 * s, M(c), Math.cos(a) * d * s, (1.02 + lv * 0.2) * s, Math.sin(a) * d * s, 7, 6); lf.scale.set(0.62, 0.42, 1.7); lf.rotation.y = faceOut(a); lf.rotateX(-0.5 - lv * 0.3); q.add(lf); } }); q.add(ico(0.16 * s, M('#ffb3c7'), 0, 1.62 * s, 0, 1)); g.add(q); return q;
  }
  function brass(q, x, y, z, s) { const b = M('#d8a531', { metalness: 0.35, roughness: 0.4 }); q.add(cyl(0.3 * s, 0.3 * s, 0.62 * s, 16, b, x, y + 0.31 * s, z), cyl(0.1 * s, 0.14 * s, 0.14 * s, 10, b, x, y + 0.69 * s, z), cyl(0.2 * s, 0.17 * s, 0.13 * s, 14, b, x, y + 0.82 * s, z)); }
  function balls(g, x, z, n, r) {  // 一盒大大小小的砝碼
    const q = grp(x, z, r() * 0.6); q.add(box(2.1, 0.22, 1.1, M('#8a5a34'), 0, 0.11, 0)); [[-0.72, 1.15], [-0.1, 0.95], [0.4, 0.75], [0.78, 0.55]].forEach(([px, s]) => brass(q, px, 0.2, 0, s)); g.add(q);
  }
  function compassArch(g, x, z, rot) {     // 圓規拱門，地上畫了一個圓
    const q = grp(x, z, rot), m = M('#cfd6dd', { metalness: 0.4, roughness: 0.4 }), V3 = (a, b, c) => new THREE.Vector3(a, b, c); q.add(beam(V3(0, 3.0, 0), V3(-0.95, 0.05, 0), 0.09, m), beam(V3(0, 3.0, 0), V3(0.95, 0.5, 0), 0.09, m), sph(0.24, M('#2e86ab'), 0, 3.02, 0, 12, 9), cyl(0.07, 0.07, 0.6, 8, M('#39424e'), 0, 3.45, 0)); const p = pencil(1.1, 0.1, '#f2b134'); p.rotation.z = Math.PI + 0.33; p.position.set(0.68, 1.12, 0); q.add(p);
    const c = mesh(new THREE.TorusGeometry(1.0, 0.03, 5, 40, 5.2), M('#fff6cf'), -0.1, 0.03, 0, false); c.rotation.x = -Math.PI / 2; q.add(c); g.add(q); return q;
  }
  function penCup(g, x, z, r, rad) {      // 筆筒
    const q = grp(x, z, r() * 6.28); q.add(cyl(0.55, 0.48, 1.05, 8, M('#4a5d8f'), 0, 0.52, 0), cyl(0.58, 0.58, 0.1, 8, M('#f2b134'), 0, 1.02, 0)); [['#f2b134', 2.5, -0.2, 0.14], ['#3d9970', 2.8, 0.05, -0.04], ['#e4572e', 2.3, 0.26, -0.2]].forEach(([c, l, px, a], k) => { const p = pencil(l, 0.1, c); p.position.set(px, 0.1, k % 2 ? 0.15 : -0.12); p.rotation.z = a; q.add(p); }); g.add(q);
  }
  function cottage(g, x, z, rot, wall, roof) {     // 橡皮擦小屋，屋頂是翻開的書
    const q = grp(x, z, rot); q.add(box(1.5, 0.62, 1.15, M('#ffffff'), 0, 0.31, 0), box(1.52, 0.5, 1.17, M(roof), 0, 0.86, 0), box(0.42, 0.66, 0.06, M('#8a5a34'), -0.25, 0.33, 0.59), box(0.36, 0.3, 0.06, glowMat('#ffe9a8', 2.0, 0.1), 0.4, 0.5, 0.59));
    [-1, 1].forEach(sg => { const p = box(1.12, 0.07, 1.5, M('#e4572e'), sg * 0.46, 1.42, 0), w = box(1.06, 0.1, 1.42, M('#fbf3dc'), sg * 0.45, 1.34, 0); p.rotation.z = w.rotation.z = -sg * 0.62; q.add(p, w); }); g.add(q); return q;
  }
  function teacup(g, x, z, rot) {     // 冒著熱氣的馬克杯
    const q = grp(x, z, rot), c = M('#e88fb0'); q.add(cyl(1.35, 1.2, 0.12, 24, M('#ffffff'), 0, 0.06, 0), cyl(0.92, 0.8, 1.35, 20, c, 0, 0.78, 0), cyl(0.82, 0.82, 0.04, 20, M('#8a5a34'), 0, 1.45, 0)); q.add(mesh(new THREE.TorusGeometry(0.42, 0.11, 8, 18), c, 1.02, 0.8, 0)); q.add(box(0.5, 0.42, 0.03, M('#ffffff'), 0, 0.8, 0.88)); steam(q, 0, 1.7, 0, MOBILE ? 1 : 3, 0.8, 1.7); g.add(q); return q;
  }
  function bunting(g, x1, z1, x2, z2) {
    g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x1, SURF + 1.35, z1)); g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x2, SURF + 1.35, z2));
    const cols = ['#e4572e', '#f2b134', '#2e86ab', '#e88fb0', '#3d9970'];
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
    const aw = box(1.6, 0.08, 1.0, M(k ? '#2e86ab' : '#e4572e'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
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
  const SCALE = (n, big, col, horizontal) => drawTex(horizontal ? 1408 : 256, horizontal ? 256 : 1280, (x, w, h) => {      // 刻度：n 大格、每格 10 小格
    if (horizontal) { x.fillStyle = '#ffdf85'; x.fillRect(0, 0, w, h); } x.fillStyle = x.strokeStyle = col; x.font = `700 ${big}px ${TF}`; x.textBaseline = 'middle';
    const L = horizontal ? w : h, m = 44, st = (L - m * 2) / (n * 10);
    for (let k = 0; k <= n * 10; k++) { const p = m + k * st, l = k % 10 ? (k % 5 ? 50 : 76) : 108; x.lineWidth = k % 10 ? 4 : 8; x.beginPath(); if (horizontal) { x.moveTo(p, 0); x.lineTo(p, l); } else { x.moveTo(0, h - p); x.lineTo(l, h - p); } x.stroke(); if (k % 10 === 0) { if (horizontal) { x.textAlign = 'center'; x.fillText(k / 10, p, 168); } else if (k) { x.textAlign = 'left'; x.fillText(k, 122, h - p); } } }
  });
  function landTower() {       // 中央：巨人鬧鐘，站在一疊書上
    const q = grp(0, 0, 0), cream = M('#fbf3dc'), red = M('#e4572e'), gold = M('#f2b134', { metalness: 0.3, roughness: 0.4 });
    q.add(cyl(2.7, 2.85, 0.3, 28, M('#8a5a34'), 0, 0.15, 0));
    for (let k = 0; k < 7; k++) { const w = 3.3 - k * 0.09, y = 0.3 + k * 0.82, b = new THREE.Group(), c = M(CANDY[(k * 3 + 1) % 7]); b.position.y = y; b.rotation.y = [0.1, -0.16, 0.2, 0, 0, -0.1, 0.12][k]; b.add(box(w, 0.1, w, c, 0, 0.05, 0), box(w * 0.94, 0.62, w * 0.94, cream, 0, 0.41, 0.04), box(w, 0.1, w, c, 0, 0.77, 0), box(w, 0.82, 0.14, c, 0, 0.41, -w / 2 + 0.05)); q.add(b); }
    C.islands.forEach(isl => {      // 四面書籤燈：拿到島章會亮
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]);
      const m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true });
      const ex = 1.72 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const fr = box(0.98, 2.7, 0.1, gold, Math.cos(a) * ex, 3.4, Math.sin(a) * ex); fr.rotation.y = faceOut(a); q.add(fr);
      const pn = box(0.74, 2.46, 0.14, m, Math.cos(a) * (ex + 0.05), 3.4, Math.sin(a) * (ex + 0.05)); pn.rotation.y = faceOut(a); q.add(pn);
      towerPanels[isl.id] = m;
    });
    const ck = new THREE.Group(); ck.position.y = 7.95; q.add(ck); [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]].forEach(([x, z]) => ck.add(beam(new THREE.Vector3(x * 0.6, -1.0, z * 0.6), new THREE.Vector3(x, -1.9, z), 0.13, gold)));
    ck.add(box(2.7, 2.7, 2.7, red, 0, 0.1, 0));
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, face = new THREE.Group(); face.position.set(Math.cos(a) * 1.37, 0.1, Math.sin(a) * 1.37); face.rotation.y = faceOut(a); ck.add(face);
      const rim = cyl(1.26, 1.26, 0.1, 30, gold, 0, 0, 0); rim.rotation.x = Math.PI / 2; const disc = cyl(1.1, 1.1, 0.1, 30, glowMat('#fffdf2', 0.7, 0), 0, 0, 0.02); disc.rotation.x = Math.PI / 2; face.add(rim, disc);
      for (let j = 0; j < 12; j++) { const b = j * TAU / 12, tk = box(0.05, j % 3 ? 0.12 : 0.24, 0.02, M(j % 3 ? '#39424e' : '#d1332e'), Math.sin(b) * 0.92, Math.cos(b) * 0.92, 0.08); tk.rotation.z = -b; tk.castShadow = false; face.add(tk); }
      const hp = new THREE.Group(), mp = new THREE.Group(); hp.position.z = 0.1; mp.position.z = 0.13; hp.add(box(0.1, 0.58, 0.03, M('#22313f'), 0, 0.26, 0)); mp.add(box(0.07, 0.86, 0.03, M('#22313f'), 0, 0.4, 0)); face.add(hp, mp); clockHands.push({ hp, mp });
    }
    const top = new THREE.Group(); ck.add(top); [-0.75, 0.75].forEach(x => { const b = mesh(new THREE.SphereGeometry(0.66, 18, 9, 0, TAU, 0, Math.PI / 2), M('#f2b134', { metalness: 0.3, roughness: 0.4, side: THREE.DoubleSide }), x, 1.7, 0); b.rotation.z = -x * 0.35; top.add(b, cyl(0.07, 0.07, 0.4, 6, gold, x, 1.6, 0)); }); const ham = new THREE.Group(); ham.position.y = 1.5; top.add(ham); ham.add(cyl(0.05, 0.05, 0.95, 6, gold, 0, 0.45, 0), sph(0.17, red, 0, 0.95, 0, 9, 7)); top.add(mesh(new THREE.TorusGeometry(0.5, 0.07, 7, 20, Math.PI), gold, 0, 2.3, 0));
    anims.push(t => { const on = motion && (t % 9) < 1.4; ham.rotation.z = on ? Math.sin(t * 34) * 0.32 : 0; ck.rotation.z = on ? Math.sin(t * 30) * 0.012 : 0; });
    return q;
  }
  function hourglass(g, x, z) {        // 大沙漏：每 12 秒翻一次
    const q = grp(x, z, 0.3), wood = M('#8a5a34'), sand = M('#f0c35a'); g.add(q); q.add(cyl(1.5, 1.6, 0.18, 20, M('#fbf3dc'), 0, 0.09, 0)); const h = new THREE.Group(); h.position.y = 1.95; q.add(h);
    [-1.5, 1.5].forEach(y => h.add(cyl(1.15, 1.15, 0.2, 18, wood, 0, y, 0))); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; h.add(cyl(0.07, 0.07, 2.9, 7, wood, Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0)); }
    [1, -1].forEach(sg => { const c = mesh(new THREE.CylinderGeometry(sg > 0 ? 0.86 : 0.08, sg > 0 ? 0.08 : 0.86, 1.4, 18, 1, true), glassM('#dff4ff', 0.32), 0, sg * 0.7, 0, false); h.add(c); });
    const up = cone(0.76, 1.2, 16, sand, 0, 0.7, 0), dn = cone(0.76, 1.0, 16, sand, 0, -0.9, 0), st = cyl(0.03, 0.03, 1.3, 5, sand, 0, -0.65, 0); up.rotation.x = Math.PI; h.add(up, dn, st);
    anims.push(t => { const u = motion ? (t % 12) / 12 : 0.4, f = clamp((u - 0.08) / 0.9, 0, 1), a = Math.cbrt(Math.max(0.001, 1 - f)), b = Math.cbrt(Math.max(0.001, f)); up.scale.setScalar(a); up.position.y = 0.06 + 0.6 * a; dn.scale.set(1, Math.max(0.02, b), 1); dn.position.y = -1.4 + 0.5 * b; st.visible = f > 0 && f < 1; h.rotation.z = u < 0.08 ? Math.PI * (1 - ease(u / 0.08)) : 0; });
    return q;
  }
  function landBalance() {       // 1-1 巨大上皿天平：左盤放橡皮擦，右盤放砝碼
    const q = grp(0, 0, 0), V3 = (a, b, c) => new THREE.Vector3(a, b, c), wood = M('#8a5a34'), br = M('#d8a531', { metalness: 0.35, roughness: 0.4 }), pan = M('#e9eef3', { metalness: 0.3, roughness: 0.35 });
    q.add(box(4.7, 0.42, 1.9, wood, 0, 0.21, 0), box(4.3, 0.16, 1.6, M('#a9764a'), 0, 0.5, 0), cyl(0.2, 0.34, 2.5, 12, br, 0, 1.75, 0));
    // 刻度盤與指針
    const face = plate(q, 1.7, 1.05, drawTex(512, 316, x => { x.fillStyle = '#fffdf2'; x.beginPath(); x.moveTo(256, 420); x.arc(256, 420, 400, Math.PI * 1.27, Math.PI * 1.73); x.fill(); x.strokeStyle = '#22313f'; for (let k = -10; k <= 10; k++) { const a = -Math.PI / 2 + k * 0.066; x.lineWidth = k ? 5 : 11; x.strokeStyle = k ? '#22313f' : '#d1332e'; x.beginPath(); x.moveTo(256 + Math.cos(a) * 385, 420 + Math.sin(a) * 385); x.lineTo(256 + Math.cos(a) * (k % 5 ? 345 : 315), 420 + Math.sin(a) * (k % 5 ? 345 : 315)); x.stroke(); } }), 0, 4.72, -0.1); face.material.side = THREE.DoubleSide; q.add(box(0.12, 1.4, 0.06, br, 0, 3.7, -0.2));
    const bm = new THREE.Group(); bm.position.y = 3.05; q.add(bm); bm.add(box(4.5, 0.2, 0.26, br, 0, 0, 0), beam(V3(0, 0, 0.12), V3(0, 1.95, 0.12), 0.045, M('#d1332e')), sph(0.24, br, 0, 0, 0, 12, 9)); [-1, 1].forEach(sg => { const c = cyl(0.15, 0.15, 0.2, 10, M('#39424e'), sg * 2.5, 0, 0); c.rotation.z = Math.PI / 2; const c2 = cyl(0.06, 0.06, 0.55, 8, br, sg * 2.5, 0, 0); c2.rotation.z = Math.PI / 2; bm.add(c, c2); });
    const side = sg => { const p = new THREE.Group(); p.position.x = sg * 1.95; p.add(cyl(0.07, 0.07, 0.75, 8, br, 0, 0.35, 0), cyl(1.05, 0.72, 0.2, 24, pan, 0, 0.8, 0), cyl(0.95, 0.95, 0.03, 24, M('#cfd6dd'), 0, 0.9, 0)); q.add(p); return p; }, PL = side(-1), PR = side(1);
    const er = new THREE.Group(); er.position.set(0, 1.22, 0); er.rotation.y = 0.35; er.add(box(1.25, 0.6, 0.66, M('#ffffff'), 0, 0, 0), box(0.78, 0.63, 0.69, M('#2e86ab'), 0.24, 0, 0)); PL.add(er); brass(PR, -0.35, 0.91, 0.1, 1.05); brass(PR, 0.3, 0.91, 0.28, 0.75);
    // 砝碼夾夾著最後一個小砝碼，放上去就平衡
    const pk = new THREE.Group(); q.add(pk); brass(pk, 0, 0, 0, 0.62); [-1, 1].forEach(sg => pk.add(beam(V3(sg * 0.2, 0.44, 0), V3(sg * 0.07, 2.1, 0), 0.045, M('#cfd6dd', { metalness: 0.4 })))); pk.add(sph(0.1, M('#cfd6dd'), 0, 2.1, 0, 8, 6));
    let th = 0; anims.push((t, dt) => { const u = motion ? (t % 10) / 10 : 0.7, h = u < 0.15 ? 1 - ease(u / 0.15) : u < 0.75 ? 0 : ease((u - 0.75) / 0.25), goal = h > 0.04 ? 0.13 : Math.sin(t * 2.2) * 0.05 * Math.max(0, 0.45 - u) * 2; th += (goal - th) * Math.min(1, dt * 2.6 || 1); bm.rotation.z = th; const dy = Math.sin(th) * 1.95; PL.position.y = 3.05 - dy; PR.position.y = 3.05 + dy; pk.position.set(1.95 + 0.38, 3.05 + (h > 0.04 ? 0 : dy) + 0.91 + h * 1.35, -0.4); });
    return q;
  }
  function landRuler() {        // 1-2 大直尺、大鉛筆、放大鏡：7.36 公分，最後一位是估計值
    const q = grp(0, 0, 0), U = 5.8 / 8.55, X0 = -2.9 + U * 0.275; [-1.9, 1.9].forEach(x => q.add(box(1.0, 0.75, 1.5, M('#ffffff'), x, 0.38, -0.1), box(1.02, 0.4, 1.52, M(x < 0 ? '#e4572e' : '#3d9970'), x, 0.42, -0.1)));
    const rl = new THREE.Group(); rl.position.set(0, 1.45, 0); rl.rotation.x = -0.22; q.add(rl); rl.add(box(5.86, 1.32, 0.16, M('#e8b84a'), 0, 0, 0)); plate(rl, 5.8, 1.26, SCALE(8, 74, '#22313f', true), 0, 0, 0.09);
    const len = 7.36 * U, pc = pencil(len, 0.3, '#2e86ab'); pc.rotation.z = -Math.PI / 2; pc.position.set(X0, 1.0, 0.12); rl.add(pc); [X0, X0 + len].forEach(x => { const l = box(0.025, 1.5, 0.02, M('#d1332e'), x, 0.85, 0.44); l.castShadow = false; rl.add(l); });
    // 放大鏡：鏡片裡看得到 7.3 和 7.4 的刻度，筆尖落在中間
    const mg = new THREE.Group(); q.add(mg); const rim = mesh(new THREE.TorusGeometry(1.05, 0.13, 9, 32), M('#39424e'), 0, 0, 0); mg.add(rim, beam(new THREE.Vector3(0.78, -0.78, 0), new THREE.Vector3(1.75, -1.75, 0), 0.16, M('#8a5a34')));
    plate(mg, 2.0, 2.0, drawTex(512, 512, x => { x.beginPath(); x.arc(256, 256, 254, 0, TAU); x.clip(); x.fillStyle = '#eef8ff'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#ffdf85'; x.fillRect(0, 250, 512, 262); x.fillStyle = '#22313f'; [[96, '7.3'], [416, '7.4']].forEach(([p, n]) => { x.fillRect(p - 7, 250, 14, 120); x.font = `700 68px ${TF}`; x.textAlign = 'center'; x.fillText(n, p + (p < 200 ? 24 : -24), 440); }); x.fillStyle = '#2e86ab'; x.fillRect(0, 90, 130, 110); x.fillStyle = '#f3d3a2'; x.beginPath(); x.moveTo(130, 90); x.lineTo(288, 145); x.lineTo(130, 200); x.fill(); x.fillStyle = '#d1332e'; x.fillRect(284, 60, 9, 250); }), 0, 0, 0.02);
    const sg1 = plate(q, 3.4, 0.85, drawTex(816, 204, x => { x.fillStyle = '#fffdf2'; x.beginPath(); x.roundRect ? x.roundRect(4, 4, 808, 196, 50) : x.rect(4, 4, 808, 196); x.fill(); x.lineWidth = 8; x.strokeStyle = '#2563a8'; x.stroke(); x.font = `700 124px ${TF}`; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#22313f'; x.fillText('7.3', 170, 108); const w = x.measureText('7.3').width; x.fillStyle = '#d1332e'; x.fillText('6', 170 + w, 108); x.fillStyle = '#22313f'; x.fillText(' cm', 170 + w + x.measureText('6').width, 108); }), -1.1, 4.35, -0.35); sg1.material.side = THREE.DoubleSide; [-2.4, 0.2].forEach(x => q.add(cyl(0.05, 0.05, 2.9, 6, M('#8a5a34'), x, 2.5, -0.45)));
    anims.push(t => { const u = motion ? 0.5 + 0.5 * Math.cos(t * 0.5) : 1, e = ease(clamp(u * 1.6 - 0.1, 0, 1)); mg.position.set(X0 + len * e, 2.75 + Math.sin(t * 1.4) * 0.06 * motion, 1.25); });
    return q;
  }
  function landCylinder() {      // 1-3 體積：大量筒，石頭放進去，水面就上升
    const q = grp(0, 0, 0), base = M('#4a5d8f'), V3 = (a, b, c) => new THREE.Vector3(a, b, c); q.add(cyl(2.6, 2.75, 0.26, 28, M('#d8eef2'), 0, 0.13, 0));
    const mk = (x, z, rad, H) => { const c = new THREE.Group(); c.position.set(x, 0.26, z); q.add(c); c.add(cyl(rad * 1.35, rad * 1.5, 0.28, 8, base, 0, 0.14, 0)); const gl = cyl(rad, rad, H, 28, glassM('#dff4ff', 0.26), 0, 0.28 + H / 2, 0); gl.castShadow = false; c.add(gl, mesh(new THREE.TorusGeometry(rad, 0.05, 7, 28), M('#eaf6fb'), 0, 0.28 + H, 0)); c.children.at(-1).rotation.x = Math.PI / 2; const w = cyl(rad * 0.94, rad * 0.94, 1, 26, new THREE.MeshStandardMaterial({ color: '#3aa7d6', transparent: true, opacity: 0.62, roughness: 0.1, depthWrite: false }), 0, 0.5, 0); w.castShadow = false; c.add(w);
      const sc = mesh(new THREE.CylinderGeometry(rad * 1.012, rad * 1.012, H * 0.92, 20, 1, true, -0.42, 1.0), new THREE.MeshBasicMaterial({ map: SCALE(10, 66, '#17324d', false), transparent: true, depthWrite: false }), 0, 0.28 + H * 0.49, 0, false); sc.renderOrder = 3; c.add(sc); return { c, w, H, set(h) { w.scale.y = h; w.position.y = 0.3 + h / 2; } }; };
    const A = mk(-0.55, 0, 1.0, 5.0), B = mk(1.65, 0.55, 0.52, 3.3);
    const st = new THREE.Group(); const rk = ico(0.62, M('#8b8f98'), 0, 0, 0, 1); rk.scale.set(1, 0.85, 0.9); st.add(rk, ico(0.3, M('#a4a8b0'), 0.32, 0.22, 0.2, 1), cyl(0.02, 0.02, 7, 5, M('#fff6cf'), 0, 4.0, 0)); A.c.add(st);
    // 吊石頭的小吊臂
    q.add(cyl(0.1, 0.14, 7.6, 8, M('#e4572e'), -2.15, 4.0, -0.5), beam(V3(-2.15, 7.6, -0.5), V3(-0.55, 7.9, 0), 0.09, M('#e4572e')), beam(V3(-2.15, 6.4, -0.5), V3(-1.2, 7.75, -0.2), 0.06, M('#e4572e'))); const hang = q.children.at(-1); hang.castShadow = false;
    // 小量筒：乒乓球綁著重物沉到水裡
    B.set(2.35); B.c.add(cyl(0.2, 0.24, 0.3, 10, M('#d8a531'), 0, 0.5, 0), cyl(0.015, 0.015, 0.5, 4, M('#fff6cf'), 0, 0.9, 0)); const pp = sph(0.33, M('#ffffff'), 0, 1.4, 0, 14, 10); B.c.add(pp);
    const mark = mesh(new THREE.TorusGeometry(1.06, 0.045, 6, 30), glowMat('#ffd43b', 2, 0.4), 0, 0, 0); mark.rotation.x = Math.PI / 2; A.c.add(mark);
    anims.push(t => { const u = motion ? (t % 11) / 11 : 0.5, y = u < 0.3 ? lerp(5.9, 1.05, ease(u / 0.3)) : u < 0.7 ? 1.05 : lerp(1.05, 5.9, ease((u - 0.7) / 0.3)), h0 = 2.3, dip = clamp((0.3 + h0 + 0.75 - y) / 1.25, 0, 1), h = h0 + dip * 0.72; st.position.y = y; const line = st.children[2], top = 7.55 - y; line.scale.y = top / 7; line.position.y = top / 2 + 0.3; A.set(h); mark.position.y = 0.3 + h; pp.position.y = 1.4 + Math.sin(t * 1.7) * 0.03 * motion; });
    return q;
  }
  function landTank() {       // 1-3 密度：同樣大小的方塊，有的浮、有的沉；後面是分層液體
    const q = grp(0, 0, 0); q.add(box(5.3, 0.26, 3.1, M('#8a5a34'), 0, 0.13, 0.35)); const W = 4.7, H = 2.5, D = 1.9, z0 = 0.75;
    const wt = box(W * 0.97, 1.85, D * 0.95, new THREE.MeshStandardMaterial({ color: '#3aa7d6', transparent: true, opacity: 0.42, roughness: 0.1, depthWrite: false }), 0, 0.3 + 0.93, z0), gl = box(W, H, D, glassM('#dff4ff', 0.16), 0, 0.28 + H / 2, z0); wt.castShadow = gl.castShadow = false; q.add(wt, gl);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => q.add(box(0.09, H, 0.09, M('#39424e'), a * W / 2, 0.28 + H / 2, z0 + b * D / 2))); [-1, 1].forEach(b => q.add(box(W, 0.09, 0.09, M('#39424e'), 0, 0.28 + H, z0 + b * D / 2)));
    const top = 0.3 + 1.85, cu = 0.8, ice = new THREE.Group(), wood = new THREE.Group(); ice.add(box(cu, cu, cu, new THREE.MeshStandardMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.85, roughness: 0.15 }), 0, 0, 0)); wood.add(box(cu, cu, cu, M('#c98f4e'), 0, 0, 0)); q.add(ice, wood);
    q.add(box(cu, cu, cu, M('#b9c2cc', { metalness: 0.4, roughness: 0.4 }), 0.45, 0.3 + cu / 2, z0), box(cu, cu, cu, M('#f0b51e', { metalness: 0.45, roughness: 0.3 }), 1.65, 0.3 + cu / 2, z0));
    [['木 0.6', -1.65, 2.95], ['冰 0.92', -0.6, 2.95], ['鋁 2.7', 0.45, 1.42], ['金 19.3', 1.65, 1.42]].forEach(([n, x, y]) => tag(q, n, x, y, z0 + 1.0, 1.05, '#5b2f8f'));
    // 分層量筒：糖漿、水、油，各停著一顆球
    const X = 0, Z = -1.15, rad = 0.72; q.add(cyl(1.0, 1.1, 0.3, 8, M('#4a5d8f'), X, 0.42, Z)); [['#c98a2b', 0.57, 1.5], ['#3aa7d6', 2.07, 1.5], ['#ffe066', 3.57, 1.4]].forEach(([c, y, h]) => { const l = cyl(rad * 0.95, rad * 0.95, h, 24, new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.78, roughness: 0.15 }), X, y + h / 2, Z); l.castShadow = false; q.add(l); }); const g2 = cyl(rad, rad, 5.0, 26, glassM('#dff4ff', 0.2), X, 3.05, Z); g2.castShadow = false; q.add(g2);
    const bs = [['#8b8f98', 0.86], ['#e4572e', 2.07], ['#8d5fd3', 3.57], ['#f3d3a2', 4.97]].map(([c, y]) => { const b = sph(0.3, M(c), X, y, Z + 0.45, 14, 10); q.add(b); return [b, y]; });
    [['油', 4.4], ['水', 2.9], ['糖漿', 1.35]].forEach(([n, y]) => tag(q, n, X + 1.3, y, Z, 0.95, '#22313f'));
    anims.push(t => { const tm = t * motion; ice.position.set(-0.6, top + cu * 0.5 - cu * 0.92 + Math.sin(tm * 1.5) * 0.03, z0); wood.position.set(-1.65, top + cu * 0.5 - cu * 0.6 + Math.sin(tm * 1.7 + 1) * 0.04, z0); ice.rotation.z = Math.sin(tm * 1.1) * 0.03; wood.rotation.z = Math.sin(tm * 1.3 + 2) * 0.05; bs.forEach(([b, y], k) => { b.position.y = y + Math.sin(tm * 1.2 + k * 1.6) * (k ? 0.05 : 0); }); });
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
  const LAND = { center: landTower, 'island-01': landBalance, 'island-02': landRuler, 'island-03': landCylinder, 'island-04': landTank };
  const LAND_ROT = { 'island-01': -0.95, 'island-02': 0.95, 'island-03': -0.6, 'island-04': 0.6 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 2.9, 'island-01': 2.9, 'island-02': 3.0, 'island-03': 2.9, 'island-04': 2.7 };
  const PICKS = { center: ['clip'], 'island-01': ['clip', 'note'], 'island-02': ['clip'], 'island-03': ['clip', 'dropper'], 'island-04': ['clip'] };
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
      { const [fx, fz] = polar(-2.15, 5.4); hourglass(g, fx, fz); obstacles.push({ x: fx, z: fz, r: 1.7 }); }
      bunting(g, ...polar(1.05, 7.6), ...polar(2.1, 7.6));
      penCup(g, ...polar(3.0, 6.3), r, 1.0); ob(3.0, 6.3, 0.6);
      stapler(g, ...polar(0.3, 6.6), faceOut(0.3) + Math.PI);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.7, 4.4), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.6, 7.0), false);
      plum(g, ...polar(2.35, 7.3), 1.0); ob(2.35, 7.3, 0.5); tree(g, ...polar(5.8, 7.0), 0.9); tree(g, ...polar(0.45, 7.6), 0.75);
      bench(g, ...polar(5.2, 6.4), faceOut(5.2) + Math.PI); 
      crates(g, ...polar(2.15, 7.2));
    }
    if (P.id === 'island-01') { plum(g, ...polar(facing + 1.1, P.R * 0.74), 1.0); ob(facing + 1.1, P.R * 0.74, 0.5); penCup(g, ...polar(facing - 2.0, P.R * 0.66), r, 0.9); ob(facing - 2.0, P.R * 0.66, 0.6); }
    if (P.id === 'island-02') { compassArch(g, ...polar(facing + 1.15, P.R * 0.74), faceOut(facing + 1.15)); ob(facing + 1.15, P.R * 0.74, 0.8); stapler(g, ...polar(facing - 2.0, P.R * 0.74), faceOut(facing - 2) + Math.PI);
      const [hx, hz] = polar(back + 1.05, P.R * 0.7); inkBottle(g, hx, SURF, hz, 0.8); ob(back + 1.05, P.R * 0.7, 1.0); }
    if (P.id === 'island-03') { teacup(g, ...polar(facing + 1.2, P.R * 0.72), faceOut(facing + 1.2)); ob(facing + 1.2, P.R * 0.72, 1.3);
      const [hx, hz] = polar(facing - 1.95, P.R * 0.66); inkBottle(g, hx, SURF, hz, 1.0); ob(facing - 1.95, P.R * 0.66, 1.3);
      g.add(box(1.1, 0.4, 0.7, M('#ffffff'), hx + 1.45, SURF + 0.2, hz + 0.5), box(0.6, 0.42, 0.72, M('#e88fb0'), hx + 1.65, SURF + 0.2, hz + 0.5)); }
    if (P.id === 'island-04') { balls(g, ...polar(back + 0.1, P.R * 0.68), 9, r); ob(back + 0.1, P.R * 0.68, 0.9); bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); plum(g, ...polar(back + 1.2, P.R * 0.74), 0.85); ob(back + 1.2, P.R * 0.74, 0.5); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#1f7f9c', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#0b6b5d') : role === 'merchant' ? '#ff6f91' : col[1], role);
      Object.assign(p.userData, { resId: res.id, islandId: P.id });
      if (role === 'merchant') { const [x, z] = polar(1.57, 5.6); p.position.set(x, SURF, z); p.rotation.y = faceOut(1.57); walkers.push({ p, still: true, talk: 0, wave: 0 }); }
      else if (role === 'mentor' || role === 'keeper') {
        const a = isC ? Math.PI / 2 : facing, d = isC ? 3.6 : Math.max(LAND_R[P.id], 2.2) + 0.9;
        const [x, z] = polar(a + (isC ? 0 : 0.35), d); p.position.set(x, SURF, z); p.rotation.y = faceOut(a); p.scale.setScalar(1.12);
        const badge = emojiSprite(isC ? '⏰' : '🎓', 0.5); badge.position.set(0, 2.05, 0); p.add(badge);
        walkers.push({ p, still: true, talk: 0, wave: 0, mentor: true });
      } else {
        walkers.push({ p, rad: P.R * (isC ? 0.58 : 0.58), dirn: walkerK % 2 ? -1 : 1, ph: r() * 6.28, spd: 0.14 + r() * 0.06, talk: 0, wave: 0, rest: walkerK % 2 === 1 });
        walkerK++;
      }
      g.add(p); peopleGroups.push(p);
    });
    // 撿得到的東西（代幣在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.5) + k * 2.2, d = it === 'clip' ? P.R * 0.86 : P.R * 0.45;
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

  /* ---------- 橋（拱起來的大直尺，可以走） ---------- */
  const bridges = [];
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const w1 = M('#ffd873'), w2 = M('#ffe9ad'), slats = Math.floor(len / 0.5);
    const archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1;
    for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats); q.add(box(1.7, 0.12, len / slats + 0.02, k % 2 ? w1 : w2, 0, archY(z), z)); const L2 = k % 5 ? 0.42 : 0.8, tk = box(L2, 0.02, 0.05, M(k % 5 ? '#39424e' : '#d1332e'), 0.83 - L2 / 2, archY(z) + 0.075, z); tk.castShadow = false; q.add(tk); }
    [-0.85, 0.85].forEach(x => {
      for (let k = 0; k <= 8; k++) { const z = -len / 2 + k * len / 8; q.add(box(0.08, 0.6, 0.08, M('#c98f4e'), x, archY(z) + 0.3, z)); if (k < 8) { const z2 = z + len / 16; const rl = box(0.06, 0.06, len / 8 + 0.05, M('#c98f4e'), x, archY(z2) + 0.6, z2); rl.rotation.x = -Math.atan2(archY(z + len / 8) - archY(z), len / 8); q.add(rl); } }
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(-len / 2) + 0.75, -len / 2, 8, 6));
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(len / 2) + 0.75, len / 2, 8, 6));
    });
    q.add(cyl(0.18, 0.25, 2.2, 6, M('#a9764a'), 0, -0.5, 0));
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
  function hamster() {
    const g = new THREE.Group(), o = M('#d9a066'), w = M('#fff3df'), b = sph(0.27, o, 0, 0.26, 0, 11, 9); b.scale.set(0.95, 0.9, 1.2); g.add(b); const bl = sph(0.22, w, 0, 0.2, 0.1, 9, 7); g.add(bl, sph(0.19, o, 0, 0.44, 0.24, 11, 9), sph(0.09, w, -0.09, 0.38, 0.36, 7, 6), sph(0.09, w, 0.09, 0.38, 0.36, 7, 6), sph(0.028, M('#f08aa0'), 0, 0.42, 0.44, 5, 4)); [-0.12, 0.12].forEach(x => { g.add(sph(0.06, o, x, 0.6, 0.2, 7, 5)); eye(g, x * 0.72, 0.49, 0.4); }); hitBall(g, 0.5, 0.3); return g;
  }
  function inchworm() {      // 尺蠖：一拱一拱地量長度
    const g = new THREE.Group(), seg = []; for (let k = 0; k < 9; k++) { const m = sph(0.085, M(k % 2 ? '#7bc043' : '#95d65a'), 0, 0.09, 0, 8, 6); g.add(m); seg.push(m); } const h = seg[8]; h.scale.setScalar(1.25); const f = new THREE.Group(); h.add(f); eye(f, -0.045, 0.04, 0.07, 0.022); eye(f, 0.045, 0.04, 0.07, 0.022); hitBall(g, 0.6, 0.25); g.userData.seg = seg; g.scale.setScalar(1.35); return g;
  }
  function mouse() {
    const g = new THREE.Group(), c = M('#a9b2bd'), p = M('#f4b6c2'), b = sph(0.2, c, 0, 0.19, 0, 10, 8); b.scale.set(0.85, 0.85, 1.4); g.add(b, sph(0.13, c, 0, 0.27, 0.27, 10, 8)); const n = cone(0.07, 0.14, 7, c, 0, 0.25, 0.41); n.rotation.x = Math.PI / 2; g.add(n, sph(0.025, p, 0, 0.25, 0.48, 5, 4)); [-0.1, 0.1].forEach(x => { const e = cyl(0.09, 0.09, 0.03, 12, c, x, 0.41, 0.22), i = cyl(0.06, 0.06, 0.035, 12, p, x, 0.41, 0.225); e.rotation.x = i.rotation.x = Math.PI / 2; g.add(e, i); eye(g, x * 0.6, 0.31, 0.38, 0.022); });
    const tail = new THREE.Group(); tail.position.set(0, 0.16, -0.26); tail.add(beam(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, 0.12, -0.45), 0.02, p)); g.add(tail); g.userData.tail = tail; hitBall(g, 0.5, 0.25); g.scale.setScalar(1.15); return g;
  }
  function antLine() {           // 螞蟻排隊搬砂糖
    const g = new THREE.Group(), kids = [], c = M('#5a2f22'); for (let k = 0; k < 5; k++) { const a = new THREE.Group(); a.add(sph(0.1, c, 0, 0.14, -0.15, 8, 6), sph(0.065, c, 0, 0.14, 0, 7, 5), sph(0.08, c, 0, 0.16, 0.13, 8, 6)); [-1, 1].forEach(sg => { [-0.06, 0, 0.06].forEach(z => a.add(beam(new THREE.Vector3(sg * 0.04, 0.13, z), new THREE.Vector3(sg * 0.17, 0.0, z * 2), 0.012, c))); a.add(beam(new THREE.Vector3(sg * 0.03, 0.2, 0.17), new THREE.Vector3(sg * 0.08, 0.3, 0.27), 0.01, c)); }); a.add(box(0.13, 0.13, 0.13, M('#ffffff'), 0, 0.33, 0)); a.scale.setScalar(1.35); g.add(a); kids.push(a); } g.userData.kids = kids; hitBall(g, 1.2, 0.1); return g;
  }
  function owl() {
    const g = new THREE.Group(), c = M('#8a6a4a'), w = M('#f3e3c4'); g.add(cyl(0.55, 0.6, 0.5, 12, M('#4a5d8f'), 0, 0.25, 0)); const b = sph(0.36, c, 0, 0.92, 0, 12, 9); b.scale.set(0.95, 1.2, 0.9); const bl = sph(0.27, w, 0, 0.86, 0.14, 10, 8); bl.scale.y = 1.2; g.add(b, bl); [-1, 1].forEach(sg => { const f = sph(0.2, M('#6b4f36'), sg * 0.33, 0.9, -0.02, 8, 6); f.scale.set(0.4, 1.5, 0.9); g.add(f, box(0.12, 0.05, 0.16, M('#f2b134'), sg * 0.13, 0.52, 0.2)); });
    const head = new THREE.Group(); head.position.set(0, 1.42, 0.02); g.add(head); head.add(sph(0.31, c, 0, 0, 0, 12, 9)); [-1, 1].forEach(sg => { const e = cyl(0.13, 0.13, 0.05, 16, w, sg * 0.13, 0.03, 0.27), i = cyl(0.075, 0.075, 0.06, 12, M('#1b1b1b'), sg * 0.13, 0.03, 0.29), r = cone(0.08, 0.2, 5, c, sg * 0.18, 0.32, 0); e.rotation.x = i.rotation.x = Math.PI / 2; r.rotation.z = -sg * 0.3; head.add(e, i, r); }); const bk = cone(0.055, 0.14, 5, M('#f2b134'), 0, -0.07, 0.33); bk.rotation.x = Math.PI / 2 + 0.5; head.add(bk); hitBall(g, 0.85, 0.95); g.userData.head = head; return g;
  }
  function cat() {
    const g = new THREE.Group(), c = M('#f0a04b'), w = M('#fff3df'), d = M('#c9772c'); const b = sph(0.42, c, 0, 0.5, 0, 12, 9); b.scale.set(0.85, 1.15, 1); const bl = sph(0.3, w, 0, 0.5, 0.2, 10, 8); bl.scale.y = 1.2; g.add(b, bl); [-0.16, 0.16].forEach(x => { g.add(cyl(0.08, 0.09, 0.5, 8, c, x, 0.25, 0.3)); const f = sph(0.1, w, x, 0.06, 0.36, 8, 6); f.scale.z = 1.3; g.add(f); }); [0.35, 0.55, 0.75].forEach(y => g.add(box(0.5, 0.05, 0.05, d, 0, y, -0.4)));
    const tail = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.15, -0.35], [0.4, 0.1, -0.5], [0.65, 0.3, -0.3], [0.7, 0.65, -0.25]].map(p => new THREE.Vector3(...p))), 16, 0.07, 7), c, 0, 0, 0); g.add(tail);
    const head = new THREE.Group(); head.position.set(0, 1.12, 0.1); g.add(head); head.add(sph(0.33, c, 0, 0, 0, 13, 10), sph(0.1, w, -0.07, -0.09, 0.28, 8, 6), sph(0.1, w, 0.07, -0.09, 0.28, 8, 6), sph(0.035, M('#f08aa0'), 0, -0.03, 0.37, 5, 4)); [-1, 1].forEach(sg => { const e = cone(0.12, 0.24, 4, c, sg * 0.2, 0.32, 0); e.rotation.z = -sg * 0.2; head.add(e); eye(head, sg * 0.13, 0.06, 0.29, 0.042); [-0.02, 0.04].forEach(y => head.add(beam(new THREE.Vector3(sg * 0.12, -0.08, 0.34), new THREE.Vector3(sg * 0.42, -0.1 + y * 3, 0.3), 0.007, M('#ffffff')))); }); hitBall(g, 0.85, 0.7); g.userData.head = head; g.scale.setScalar(1.25); return g;
  }
  function goldfish() {
    const g = new THREE.Group(), c = M('#ff7a2f'), l = M('#ffc071'); const b = sph(0.32, c, 0, 0, 0, 12, 9); b.scale.set(0.7, 0.9, 1.45); const bl = sph(0.26, l, 0, -0.08, 0.05, 10, 8); bl.scale.set(0.7, 0.8, 1.4); g.add(b, bl); [-1, 1].forEach(sg => { const t = cone(0.24, 0.6, 4, l, sg * 0.1, 0.06 * sg, -0.66); t.rotation.set(Math.PI / 2, 0, sg * 0.35); t.scale.z = 0.25; g.add(t); const f = cone(0.12, 0.3, 4, l, sg * 0.28, -0.1, 0.05); f.rotation.z = sg * 1.9; f.scale.z = 0.3; g.add(f, sph(0.075, M('#ffffff'), sg * 0.19, 0.08, 0.32, 8, 6), sph(0.04, M('#1b1b1b'), sg * 0.24, 0.09, 0.35, 6, 5)); }); const fin = cone(0.16, 0.36, 4, l, 0, 0.36, -0.08); fin.rotation.x = -0.6; fin.scale.x = 0.3; g.add(fin); hitBall(g, 0.8, 0); g.scale.setScalar(1.25); return g;
  }
  function snail() {                // 橡皮擦上的蝸牛
    const g = new THREE.Group(), c = M('#ffd8a8'); const b = sph(0.13, c, 0, 0.08, 0.04, 9, 6); b.scale.set(0.9, 0.6, 2.4); g.add(b); g.add(sph(0.1, c, 0, 0.2, 0.32, 8, 6));
    [0.24, 0.17, 0.1].forEach((r, k) => { const t = mesh(new THREE.TorusGeometry(r, 0.085, 7, 16), M(['#8d5fd3', '#f2b134', '#2e86ab'][k]), 0, 0.33, -0.06); t.rotation.y = Math.PI / 2; g.add(t); }); [-0.05, 0.05].forEach(x => { g.add(cyl(0.012, 0.012, 0.17, 4, c, x, 0.34, 0.37), sph(0.028, M('#222222'), x, 0.43, 0.38, 5, 4)); });
    hitBall(g, 0.5, 0.2); g.scale.setScalar(1.2); return g;
  }
  function ladybug() {
    const g = new THREE.Group(), k = M('#22252e'); const sh = mesh(new THREE.SphereGeometry(0.32, 14, 8, 0, TAU, 0, Math.PI / 2), M('#e03131', { roughness: 0.3 }), 0, 0.08, 0); sh.scale.set(1, 0.85, 1.15); g.add(sh, sph(0.15, k, 0, 0.14, 0.36, 9, 7), box(0.02, 0.02, 0.6, k, 0, 0.35, -0.02)); [[0.15, 0.14], [0.2, -0.1], [0.1, -0.26], [0, 0.24]].forEach(([x, z]) => (x ? [-x, x] : [0]).forEach(px => { const y = 0.08 + 0.272 * Math.sqrt(Math.max(0, 1 - (px / 0.32) ** 2 - (z / 0.368) ** 2)); const d = sph(0.055, k, px, y, z, 7, 5); g.add(d); })); [-0.07, 0.07].forEach(x => { g.add(sph(0.035, M('#ffffff'), x, 0.2, 0.46, 6, 5), beam(new THREE.Vector3(x, 0.26, 0.4), new THREE.Vector3(x * 2.2, 0.4, 0.5), 0.01, k)); }); hitBall(g, 0.5, 0.2); g.scale.setScalar(1.2); return g;
  }
  function butterfly(c1 = '#ff8c42', c2 = '#ffd166') {
    const g = new THREE.Group(), k = M('#3a2e2a'), b = sph(0.07, k, 0, 0, 0, 8, 6); b.scale.z = 3.4; g.add(b); [-1, 1].forEach(sg => g.add(beam(new THREE.Vector3(0, 0.04, 0.2), new THREE.Vector3(sg * 0.12, 0.2, 0.36), 0.01, k)));
    const wing = sg => { const w = new THREE.Group(), a = cyl(0.36, 0.36, 0.02, 12, M(c1), sg * 0.36, 0, 0.14), d = cyl(0.27, 0.27, 0.02, 12, M(c2), sg * 0.28, 0, -0.24); a.scale.z = 0.8; w.add(a, d, cyl(0.1, 0.1, 0.03, 9, M('#ffffff'), sg * 0.44, 0, 0.18)); g.add(w); return w; }; g.userData.wing = { pl: wing(-1), pr: wing(1) }; return g;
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
    ['hamster', 'island-01', -2.75, 0.68], ['hamster', 'center', 3.45 - CF, 0.76],
    ['mouse', 'island-02', -2.1, 0.62], ['mouse', 'center', 0.35 - CF, 0.6],
    ['inchworm', 'island-02', 2.0, 0.68], ['inchworm', 'island-01', Math.PI + 0.65, 0.62],
    ['ant', 'center', 1.57 - CF + 0.55, 0.46], ['ant', 'island-04', Math.PI + 0.55, 0.68],
    ['owl', 'island-02', Math.PI + 0.35, 0.68],
    ['cat', 'island-04', 1.25, 0.68],
    ['goldfish', 'island-01', Math.PI - 0.5, 1.5], ['goldfish', 'island-04', Math.PI + 0.5, 1.5], ['goldfish', 'center', 1.75 - CF, 1.3],
    ['snail', 'island-03', -1.95, 0.66],
    ['ladybug', 'island-03', 2.15, 0.7]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    if (kind === 'hamster') m = hamster();
    else if (kind === 'mouse') m = mouse();
    else if (kind === 'inchworm') { m = inchworm(); spec.ang0 = 0.6; }
    else if (kind === 'ant') m = antLine();
    else if (kind === 'owl') { m = owl(); spec.zy = 2.0; }
    else if (kind === 'cat') { m = cat(); spec.zy = 1.7; }
    else if (kind === 'goldfish') { m = goldfish(); spec.rr = Math.hypot(cx, cz); spec.ang0 = Math.atan2(cz, cx); }
    else if (kind === 'snail') { m = snail(); spec.cx = cx + 1.45; spec.cz = cz + 0.5; }
    else if (kind === 'ladybug') m = ladybug();
    m.position.set(cx, SURF, cz);
    addAnimal(kind, m, host, spec);
  });
  // 蝴蝶：幾隻一組在天上飛（夜晚隱藏）＋一隻停在碼頭樁上
  const flocks = MOBILE ? 2 : 3;
  for (let f = 0; f < flocks; f++) {
    const g = new THREE.Group(), birds = [];
    for (let k = 0; k < 3; k++) { const b = butterfly(...[['#ff8c42', '#ffd166'], ['#5b8def', '#bcd4ff'], ['#e88fb0', '#ffe0ea']][(k + f) % 3]); b.scale.setScalar(1.7); const row = Math.ceil(k / 2), side = k === 0 ? 0 : (k % 2 ? -1 : 1); b.position.set(side * row * 2.4, k * 0.7, -row * 1.8); g.add(b); birds.push(b); }
    g.add(sph(1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, -0.8, 6, 4));
    addAnimal('butterfly', g, 'sky', { flock: true, birds, rad: 22 + f * 8, y: 9 + f * 2.2, spd: 0.07 + f * 0.015, dir: f % 2 ? 1 : -1, night: 'hide', ph: f * 2.1 });
  }
  {
    const n = worldNodes['island-02'], a = n.facing + Math.PI, [x, z] = polar(a, n.R * 0.92);
    const g = butterfly(); g.scale.setScalar(1.3); g.position.set(x + Math.cos(a) * 2.6 + Math.cos(a + Math.PI / 2) * 0.55, SURF + 0.45, z + Math.sin(a) * 2.6 + Math.sin(a + Math.PI / 2) * 0.55);
    g.userData.wing.pl.rotation.z = -0.9; g.userData.wing.pr.rotation.z = 0.9; g.rotation.y = -a;
    g.add(sph(0.4, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, 0, 6, 4));
    addAnimal('butterfly', g, 'island-02', { perch: true, zy: 0.5 });
  }

  /* ---------- 天空：白雲、紙飛機、小紙片、紙船、螢火蟲 ---------- */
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
  // 紙飛機：繞著群島慢慢滑翔
  const planes = [];
  for (let k = 0; k < (MOBILE ? 3 : 5); k++) {
    const V = [[0, 0, 1.6], [-1.3, 0.25, -1.2], [-0.16, 0.15, -1.2], [0, -0.5, -1.1], [0.16, 0.15, -1.2], [1.3, 0.25, -1.2]], geo = new THREE.BufferGeometry(), P = []; [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]].forEach(f => f.forEach(i => P.push(...V[i]))); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.computeVertexNormals();
    const g = new THREE.Mesh(geo, M(['#ffffff', '#ffe58a', '#ffd0dc', '#cfeaf7', '#d9f2c4'][k], { side: THREE.DoubleSide })); g.scale.setScalar(1.25); g.raycast = () => {}; scene.add(g); planes.push({ g, rad: 25 + k * 7, y: 10 + (k * 3.7) % 9, ph: k * 1.35, spd: 0.13 - k * 0.012, dir: k % 2 ? 1 : -1 });
  }
  // 小紙片：慢慢飄下來
  const RN = MOBILE ? 45 : 90, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(RN * 3), snowCol = new Float32Array(RN * 3), snowV = [];
  for (let k = 0; k < RN; k++) { snowArr.set([(Math.random() - 0.5) * 90, Math.random() * 16, (Math.random() - 0.5) * 90], k * 3); const c = new THREE.Color(['#ff5c8a', '#ffc21a', '#339af0', '#51cf66', '#9775fa'][k % 5]); snowCol.set([c.r, c.g, c.b], k * 3); snowV.push(0.5 + Math.random() * 0.7); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3)); snowGeo.setAttribute('color', new THREE.BufferAttribute(snowCol, 3));
  const snowMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  // 紙船
  const boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(), P = [], V = { a: [-1.9, 0.75, 0], b: [1.9, 0.75, 0], c: [0, 0.55, 0.85], d: [0, 0.55, -0.85], e: [-0.8, -0.35, 0], f: [0.8, -0.35, 0], t: [0, 1.75, 0], l: [-0.95, 0.35, 0], r: [0.95, 0.35, 0] };
    ['aec', 'efc', 'fbc', 'ade', 'edf', 'fdb', 'tlc', 'tcr', 'tdl', 'trd'].forEach(f => [...f].forEach(i => P.push(...V[i]))); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.computeVertexNormals();
    g.add(mesh(geo, M(['#ffffff', '#ffe58a', '#cfeaf7'][k], { side: THREE.DoubleSide }), 0, 0, 0), sph(0.12, glowMat('#ffd98a', 2.4, 0.1), 0, 1.85, 0, 7, 5)); scene.add(g); boats.push({ g, rad: 40 + k * 10, ph: k * 2.1, spd: 0.035 - k * 0.006 });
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
  let bgHex = '#eaf5f1';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 1.35, n);
    hemi.color.set('#f3faff').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#aab0dc'), n);
    hemi.groundColor.set('#d8c9a8').lerp(new THREE.Color('#3d3a72'), n);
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
    sea.material.color.set('#3d8fd0').lerp(new THREE.Color('#c08a9a'), w * 0.4).lerp(new THREE.Color('#1f3f78'), n * n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
    clockHands.forEach(c => { c.hp.rotation.z = -((h % 12) / 12) * TAU; c.mp.rotation.z = -((h % 1)) * TAU; });
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#0d1626'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#5aa9e0').lerp(new THREE.Color('#b06ac0'), w * 0.7).lerp(new THREE.Color('#141d4a'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#8fb0a8'), 0.45).lerp(new THREE.Color('#1c2750'), curN);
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
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過大檯燈與雲海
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

    // 動物（夜晚休息：停下來、冒 💤；飛行的蝴蝶躲起來）
    animals.forEach(a => {
      const m = a.m, sleep = night && !a.night;
      if (a.night === 'hide') { m.visible = !night; if (night) return; }
      a.zz.visible = sleep && !a.flock;
      const t = sleep ? 0 : tm * (a.spd || 0.5) + a.ph;
      if (sleep && a.slept) return;
      a.slept = sleep;
      switch (a.kind) {
        case 'hamster': { const ang = t * 0.5 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 1.0, SURF + (sleep ? 0 : Math.abs(Math.sin(t * 5)) * 0.1 * (motion ? 1 : 0)), a.cz + Math.sin(ang) * 1.0); m.rotation.y = -ang; break; }
        case 'mouse': { const run = Math.sin(t * 0.4 + 1) > -0.2; const ang = (run ? t : Math.floor(t)) * 0.8 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 1.1, SURF + (run && !sleep ? Math.abs(Math.sin(t * 9)) * 0.05 : 0), a.cz + Math.sin(ang) * 1.1); m.rotation.y = -ang; m.userData.tail.rotation.y = Math.sin(t * 5) * 0.4; break; }
        case 'inchworm': {      // 尾巴往前拱，再把頭伸出去：一步一步量
          const n = Math.floor(t * 0.9), u = t * 0.9 - n, arch = sleep ? 0 : Math.sin(u * Math.PI), step = 0.42, ang = a.ang0 + n * 0.42, near = u < 0.5 ? u * 2 : 1, farU = u < 0.5 ? 0 : (u - 0.5) * 2, z0 = near * step, z1 = 0.9 + farU * step;
          const k = sleep ? 0 : 1, px = Math.cos(ang) * 1.0, pz = Math.sin(ang) * 1.0; m.position.set(a.cx + px, SURF, a.cz + pz); m.rotation.y = -ang; m.userData.seg.forEach((o, j) => { const v = j / 8; o.position.set(0, 0.09 + Math.sin(v * Math.PI) * arch * 0.42, lerp(z0 * k, z1, v) - 0.6); }); break; }
        case 'ant': { const ang = t * 0.35 + a.ang0; m.position.set(a.cx, SURF, a.cz); m.userData.kids.forEach((c, k) => { const b = ang - k * 0.5; c.position.set(Math.cos(b) * 0.95, 0, Math.sin(b) * 0.95); c.rotation.set(0, -b, sleep ? 0 : Math.sin(t * 9 + k) * 0.06); }); break; }
        case 'owl': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6; m.userData.head.rotation.y = sleep ? 0 : Math.sin(t * 0.6) * 1.1; break; }
        case 'cat': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.25) * 0.3; m.userData.head.rotation.set(sleep ? 0.4 : Math.sin(t * 0.9) * 0.1, 0, sleep ? 0.2 : Math.sin(t * 0.7) * 0.2); break; }
        case 'goldfish': { const ang = a.ang0 + Math.sin(t * 0.22) * 0.2, dr = Math.cos(t * 0.22) >= 0 ? 1 : -1, u = (t * 0.55) % 1, up = Math.sin(u * Math.PI); m.position.set(Math.cos(ang) * a.rr, SEA - 0.1 + (sleep ? 0.2 : up * 1.35), Math.sin(ang) * a.rr); m.rotation.set(0, -ang + (dr > 0 ? 0 : Math.PI), 0); m.rotateX(sleep ? 0 : -Math.cos(u * Math.PI) * 0.8); break; }
        case 'snail': { m.position.set(a.cx, SURF + 0.42, a.cz); m.rotation.y = 0.7 + (Math.sin(t * 0.2) > 0.6 ? 0.25 : 0); break; }
        case 'ladybug': { const ang = t * 0.12 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 0.6, SURF, a.cz + Math.sin(ang) * 0.6); m.rotation.y = -ang; break; }
        case 'butterfly': {
          if (a.perch) { m.rotation.x = sleep ? 0.35 : 0; break; }
          const tt = tm * a.spd * a.dir + a.ph; m.position.set(Math.cos(tt) * a.rad, a.y + Math.sin(tt * 3) * 0.5, Math.sin(tt) * a.rad + 3);
          m.rotation.y = -tt + (a.dir > 0 ? Math.PI : 0);
          a.birds.forEach((b, k) => { const f = Math.sin(time * 8 * (motion ? 1 : 0) + k * 0.9) * -0.75; b.userData.wing.pl.rotation.z = f; b.userData.wing.pr.rotation.z = -f; });
          break;
        }
      }
    });

    // 撿得到的東西：上下浮動
    pickups.forEach(o => { if (o.s.visible) { o.s.position.y = o.base + Math.sin(tm * 2.4 + o.ph) * 0.12; o.ring.material.opacity = 0.5 + Math.sin(time * 3 + o.ph) * 0.3; } });
    if ((frames & 63) === 0) hooks.syncPickups && hooks.syncPickups();

    // 天空、紙飛機、小紙片、茶杯熱氣、海
    clouds.forEach(c => { c.a += c.v * dt * motion; c.g.position.x = Math.cos(c.a) * c.d; c.g.position.z = Math.sin(c.a) * c.d; c.g.rotation.y = -c.a; c.g.visible = cinema || camera.position.distanceTo(c.g.position) > 70; });
    boats.forEach(b => { const t = tm * b.spd + b.ph; b.g.position.set(Math.cos(t) * b.rad, SEA + 0.3 + Math.sin(tm * 1.5 + b.ph) * 0.15, Math.sin(t) * b.rad); b.g.rotation.y = -t; b.g.rotation.z = Math.sin(tm * 1.3 + b.ph) * 0.05; });
    foams.forEach(f => { const s = 1 + Math.sin(tm * 0.8 + f.ph) * 0.025; f.m.scale.set(s, s, 1); f.m.material.opacity = (0.28 + Math.sin(tm * 0.8 + f.ph) * 0.1) * (1 - curN * 0.6); });
    planes.forEach(b => { const a = tm * b.spd * b.dir + b.ph; b.g.position.set(Math.cos(a) * b.rad, b.y + Math.sin(a * 3) * 1.6, Math.sin(a) * b.rad); b.g.rotation.set(0, -a + (b.dir > 0 ? 0 : Math.PI), 0); b.g.rotateZ(b.dir * 0.28); b.g.rotateX(-Math.cos(a * 3) * 0.16); });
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
