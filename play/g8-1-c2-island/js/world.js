// 3D 汽水甜點群島（Three.js r160）：蛋糕島、地標（三態粒子罐、製氧裝置、三杯糖水、漏斗與結晶盤）、威化餅乾橋、居民、動物、冒險者、冰淇淋汽水遠景、氣球與檸檬片船、日夜燈光、運鏡、地面漫遊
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
  scene.background = new THREE.Color('#fdf1e2');
  scene.fog = new THREE.Fog('#fdf1e2', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#8fb0cf') }, hor: { value: new THREE.Color('#fdf1e2') } };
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
  /* ---------- 遠景：冰淇淋汽水、馬卡龍塔、甜筒、冰棒、糖果山 ---------- */
  const VOLC = new THREE.Vector3(-34, 0, -175);
  const CANDY = ['#f2789f', '#ffd166', '#7ed6c1', '#8ec5f0', '#b79be8', '#ff9f68', '#fff1df'];
  const mist = haloTex('rgba(255,255,255,0.75)', 'rgba(255,255,255,0)');
  const steams = [];
  function steam(g, x, y, z, n, size, rise) {      // 小水滴形成的白煙：往上飄、慢慢變大變淡
    for (let k = 0; k < n; k++) {
      const m = new THREE.SpriteMaterial({ map: mist, transparent: true, depthWrite: false, opacity: 0.3 });
      const sp2 = new THREE.Sprite(m); sp2.raycast = () => {}; g.add(sp2);
      steams.push({ sp: sp2, m, x, y, z, t: k / n, size, rise, dx: (Math.random() - 0.5) * size, dz: (Math.random() - 0.5) * size });
    }
  }
  const poolMat = new THREE.MeshStandardMaterial({ color: '#ff8fb3', emissive: '#d9477a', emissiveIntensity: 0.2, roughness: 0.15, flatShading: true });
  glowMats.push({ m: poolMat, max: 0.5, base: 0.2 });
  const bubbleM = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, roughness: 0.1, depthWrite: false });
  function bubbles(g, n, f, spd) {      // 往上冒的氣泡：f(k) 給 [x, 底, 頂, z, 半徑]
    for (let k = 0; k < n; k++) { const [x, y0, y1, z, r] = f(k), b = sph(r, bubbleM, x, y0, z, 7, 5); b.castShadow = false; g.add(b); const p = (k * 0.618) % 1; anims.push(t => { const u = (t * spd * motion + p) % 1; b.position.set(x + Math.sin(u * 9 + k) * r * 0.8, lerp(y0, y1, u), z); }); }
  }
  function macaron(r, col) { const q = new THREE.Group(), c = M(col); const a = sph(r, c, 0, r * 0.62, 0, 18, 8), b = sph(r, c, 0, r * 0.38, 0, 18, 8); a.scale.y = b.scale.y = 0.42; q.add(a, b, cyl(r * 0.94, r * 0.94, r * 0.24, 18, M('#fffaf0'), 0, r * 0.5, 0)); return q; }
  function lollipop(h, r, c1, c2) { const q = new THREE.Group(); q.add(cyl(r * 0.09, r * 0.09, h, 7, M('#ffffff'), 0, h / 2, 0)); const d = new THREE.Group(); d.position.y = h + r * 0.75; q.add(d); const a = cyl(r, r, r * 0.34, 24, M(c1), 0, 0, 0); a.rotation.x = Math.PI / 2; d.add(a);
    const pts = []; for (let k = 0; k <= 46; k++) { const u = k / 46, b = u * TAU * 2.4; pts.push(new THREE.Vector3(Math.cos(b) * r * 0.9 * u, Math.sin(b) * r * 0.9 * u, 0)); } const cv = new THREE.CatmullRomCurve3(pts); [1, -1].forEach(z => { const m = mesh(new THREE.TubeGeometry(cv, 60, r * 0.075, 5), M(c2), 0, 0, z * r * 0.17, false); d.add(m); }); return q; }
  const far = (x, z) => { const g = new THREE.Group(); g.position.set(x, SEA - 0.6, z); g.rotation.y = Math.atan2(-x, -z); return g; };
  const flat = g => { g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); scene.add(g); return g; };
  function farFloat(x, z) {        // 遠方的大杯冰淇淋汽水：晚上會亮
    const g = far(x, z), drink = glowMat('#57d6a6', 0.75, 0.05), cr = M('#fff6e6'); g.add(cyl(12, 13, 1.6, 30, glassM('#ffffff', 0.55), 0, 0.8, 0), cyl(2, 3, 5, 14, glassM('#ffffff', 0.5), 0, 4, 0), cyl(14, 8, 30, 30, drink, 0, 21, 0), cyl(15, 8.6, 34, 30, glassM('#eafff6', 0.2), 0, 23, 0));
    g.add(sph(10.5, cr, -2, 40, 0, 20, 14), sph(4, cr, 7, 38, 6, 12, 9), sph(4.4, cr, -10, 38, 5, 12, 9), sph(3.4, cr, 1, 37.5, 11, 12, 9)); const ch = sph(3, M('#d8344f', { roughness: 0.3 }), -3, 52, 0, 14, 10); g.add(ch, beam(new THREE.Vector3(-3, 54, 0), new THREE.Vector3(1, 60, 0), 0.25, M('#5b7f3a')));
    for (let k = 0; k < 9; k++) { const y = 34 + k * 3.4, u = k * 3.4, c = cyl(1.4, 1.4, 3.4, 12, M(k % 2 ? '#ffffff' : '#f2789f'), 8 + u * 0.28, y, -3); c.rotation.z = -0.27; g.add(c); }
    if (!MOBILE) for (let k = 0; k < 9; k++) { const a = -1 + k * 0.25, b = sph(0.8 + (k % 3) * 0.3, bubbleM, Math.sin(a) * 12.6, 14, Math.cos(a) * 12.6, 7, 5); g.add(b); anims.push(t => { const u = (t * 0.09 * motion + k * 0.37) % 1; b.position.y = lerp(9, 35, u); const r = lerp(9.6, 14.2, u); b.position.x = Math.sin(a) * r; b.position.z = Math.cos(a) * r; }); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex('rgba(150,255,214,0.75)', 'rgba(110,230,190,0)'), transparent: true, depthWrite: false, fog: false })); halo.scale.set(74, 74, 1); halo.position.set(0, 24, 4); g.add(halo); anims.push(() => { halo.material.opacity = 0.06 + curN * 0.6; });
    return flat(g);
  }
  function farMacarons(x, z, n, seed) { const g = far(x, z), r = rng(seed); let y = 0; for (let k = 0; k < n; k++) { const q = 9 - k * 0.7, m = macaron(q, CANDY[Math.floor(r() * 6)]); m.position.set((r() - 0.5) * 2.4, y, (r() - 0.5) * 2); m.rotation.z = (r() - 0.5) * 0.1; g.add(m); y += q * 0.94; } return flat(g); }
  function farCone(x, z, c1, c2) { const g = far(x, z), w = cone(8, 24, 14, M('#e0a35a'), 0, 13, 0); w.rotation.x = Math.PI; g.add(w, cyl(8.6, 7.6, 2.4, 16, M('#c98a45'), 0, 25, 0), sph(8.6, M(c1), 0, 31, 0, 16, 12), sph(6.8, M(c2), 0.6, 41, 0, 16, 12), sph(1.7, M('#d8344f'), 0.8, 49, 0, 10, 8), cyl(11, 12, 4, 20, M('#fff1df'), 0, 1.4, 0)); return flat(g); }
  function farPops(x, z) { const g = far(x, z); [[-10, '#ff9f68', '#ffd166', -0.1], [2, '#f2789f', '#fff1df', 0.04], [13, '#7ed6c1', '#8ec5f0', 0.14]].forEach(([px, a, b, t], k) => { const q = new THREE.Group(); q.position.set(px, 0, k === 1 ? 4 : 0); q.rotation.z = -t; q.add(box(2, 12, 1.2, M('#f0d2a0'), 0, 6, 0), box(9, 9, 3.4, M(b), 0, 15, 0), box(9, 9, 3.4, M(a), 0, 24, 0)); const c = cyl(4.5, 4.5, 3.4, 20, M(a), 0, 28.5, 0); c.rotation.x = Math.PI / 2; q.add(c); g.add(q); }); return flat(g); }
  function farLollies(x, z, seed) { const g = far(x, z), r = rng(seed); [[-13, 24, 7], [0, 33, 8.5], [13, 21, 6.4]].forEach(([px, h, q], k) => { const i = Math.floor(r() * 5), l = lollipop(h, q, CANDY[i], k % 2 ? '#ffffff' : CANDY[(i + 2) % 6]); l.position.x = px; l.position.z = k * 2; g.add(l); }); return flat(g); }
  farFloat(VOLC.x, VOLC.z);
  farMacarons(22, -186, 6, 3);
  hiOnly.push(farCone(74, -176, '#f2789f', '#fff1df'), farPops(-96, -166), farLollies(128, -140, 5), farCone(-142, -120, '#7ed6c1', '#ffd166'), farMacarons(150, 30, 5, 12), farLollies(-156, 26, 9));
  // 更遠的棉花糖山剪影
  const silMat = new THREE.MeshBasicMaterial({ color: '#f0c9cf', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes);
  { const r = rng(17); for (let k = 0; k < 58; k++) { const a = (k / 58) * TAU, d = 238 + r() * 8; if (Math.abs(a - 4.5) < 0.12) continue; const w = 12 + r() * 9, m = sph(w, silMat, Math.cos(a) * d, SEA - 2, Math.sin(a) * d, 12, 8); m.scale.y = 0.9 + r() * 0.9; m.castShadow = false; m.receiveShadow = false; silhouettes.add(m); } }
  hiOnly.push(silhouettes);

  /* ---------- 海與浪花 ---------- */
  const seaGeo = new THREE.PlaneGeometry(560, 560, 64, 64);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#4cc9a0', flatShading: true, roughness: 0.25, metalness: 0.1 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = SEA; sea.receiveShadow = true;
  scene.add(sea);
  { const n = MOBILE ? 60 : 170, im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 8, 6), new THREE.MeshStandardMaterial({ color: '#eafff6', transparent: true, opacity: 0.6, roughness: 0.1, depthWrite: false }), n), r = rng(77), P = [], o = new THREE.Object3D(); im.raycast = () => {}; im.frustumCulled = false; scene.add(im);      // 汽水海面冒泡
    for (let k = 0; k < n; k++) { const a = r() * TAU, d = 8 + Math.sqrt(r()) * 62; P.push([Math.cos(a) * d, Math.sin(a) * d, r(), 0.5 + r()]); }
    anims.push(t => { P.forEach(([x, z, p, s0], k) => { const u = (t * 0.22 * motion + p) % 1, s1 = u < 0.92 ? s0 * (0.3 + u * 0.9) : s0 * (1 - u) * 12; o.position.set(x, SEA + 0.05 + u * 0.4, z); o.scale.setScalar(Math.max(0.01, s1)); o.updateMatrix(); im.setMatrixAt(k, o.matrix); }); im.instanceMatrix.needsUpdate = true; }); }
  const seaPos = seaGeo.attributes.position, seaBase = Float32Array.from(seaPos.array);
  let seaFrame = 0;
  function animateSea(t) {
    if (!motion || (seaFrame++ % (low ? 3 : 2))) return;
    const a = seaPos.array;
    for (let i = 0; i < a.length; i += 3) { const x = seaBase[i], y = seaBase[i + 1]; a[i + 2] = Math.sin(x * 0.08 + t * 0.9) * 0.22 + Math.cos(y * 0.1 + t * 1.1) * 0.2; }
    seaPos.needsUpdate = true;
  }
  const foams = [];

  /* ---------- 島的底座：四座小島是夾心蛋糕，中央島是一片大餅乾 ---------- */
  const CAKES = [['#ff9fc0', '#e8558a'], ['#97e3c9', '#2fa586'], ['#ffd071', '#ef8a2c'], ['#c4a8f8', '#8a63d8']];      // 糖霜、夾心
  const PIN = ['#f2789f', '#ffd166', '#8ec5f0', '#7ed6c1', '#b79be8'];
  function sprinkle(g, x, y, z, r, col) { const m = cyl(0.045, 0.045, 0.26, 5, M(col), x, y + 0.04, z); m.rotation.set(Math.PI / 2, 0, r); m.castShadow = false; g.add(m); }
  function dollop(g, x, y, z, s, berry) { const c = M('#fffaf2'); const a = sph(0.36 * s, c, x, y + 0.12 * s, z, 9, 6); a.scale.y = 0.6; g.add(a, cone(0.27 * s, 0.42 * s, 9, c, x, y + 0.42 * s, z)); if (berry) g.add(sph(0.17 * s, M('#d8344f', { roughness: 0.35 }), x, y + 0.66 * s, z, 9, 7)); }
  function buildIsland(R, seed, lushSide, facing, round) {
    const g = new THREE.Group(), r = rng(seed);
    const foamM = new THREE.MeshBasicMaterial({ color: '#f4fff9', transparent: true, opacity: 0.45, depthWrite: false });
    if (round) {       // 大餅乾：邊緣咬得凹凹凸凸，上面有巧克力豆
      g.add(cyl(R * 1.06, R * 1.1, 1.5, 40, M('#c98a45'), 0, -0.36, 0), cyl(R * 1.03, R * 1.1, 0.16, 40, M('#e6b06b'), 0, SURF - 0.09, 0), cyl(R * 1.0, R * 1.04, 0.9, 40, M('#fff1df'), 0, -1.4, 0), cyl(R * 1.08, R * 1.04, 1.6, 40, M('#a96f34'), 0, -2.5, 0));
      for (let k = 0; k < 46; k++) { const a = k * TAU / 46 + r() * 0.05, m = sph(0.5 + r() * 0.2, M('#d99c55'), Math.cos(a) * R * 1.055, SURF - 0.42, Math.sin(a) * R * 1.055, 8, 6); m.scale.y = 0.72; g.add(m); }
      for (let k = 0; k < 40; k++) { const [x, z] = polar(r() * TAU, R * (0.36 + r() * 0.64)), c = sph(0.17 + r() * 0.16, M('#5a3323'), x, SURF - 0.02, z, 7, 5); c.scale.y = 0.4; c.castShadow = false; g.add(c); }
    } else {
      const [ice, fill] = CAKES[(seed - 21) % 4], sponge = M('#f3d29b'), cream = M('#fff6e6'), I = M(ice);
      g.add(cyl(R * 1.05, R * 1.05, 1.15, 40, sponge, 0, -2.6, 0), cyl(R * 1.07, R * 1.07, 0.34, 40, M(fill), 0, -1.86, 0), cyl(R * 1.05, R * 1.05, 0.9, 40, sponge, 0, -1.24, 0), cyl(R * 1.065, R * 1.065, 0.26, 40, cream, 0, -0.68, 0), cyl(R * 1.05, R * 1.05, 0.6, 40, sponge, 0, -0.28, 0), cyl(R * 1.06, R * 1.08, 0.46, 44, I, 0, SURF - 0.25, 0));
      for (let k = 0; k < 34; k++) { const a = k * TAU / 34, h = 0.35 + r() * 0.85, x = Math.cos(a) * R * 1.055, z = Math.sin(a) * R * 1.055; g.add(cyl(0.3, 0.27, h, 8, I, x, SURF - 0.3 - h / 2, z), sph(0.275, I, x, SURF - 0.3 - h, z, 8, 6)); }      // 往下流的糖霜
      for (let k = 0; k < 26; k++) { const a = facing + (k + 0.5) * TAU / 26, da = Math.abs(((a - facing + Math.PI) % TAU + TAU) % TAU - Math.PI); if (da < 0.3 || da > 2.88) continue; dollop(g, Math.cos(a) * R * 0.985, SURF - 0.04, Math.sin(a) * R * 0.985, 0.8, k % 3 === 0); }
      for (let k = 0; k < 54; k++) { const [x, z] = polar(r() * TAU, R * (0.2 + r() * 0.7)); sprinkle(g, x, SURF - 0.02, z, r() * 3, PIN[k % 5]); }
    }
    const f = mesh(new THREE.RingGeometry(R * 1.1, R * 1.24, 44), foamM, 0, SEA + 0.4, 0, false); f.rotation.x = -Math.PI / 2; g.add(f); foams.push({ m: f, ph: r() * 6 });
    // 汽水的泡泡貼在岸邊
    for (let k = 0; k < (MOBILE ? 8 : 16); k++) { const a = r() * TAU, d = R * (1.14 + r() * 0.16), b = sph(0.1 + r() * 0.16, bubbleM, Math.cos(a) * d, SEA + 0.3, Math.sin(a) * d, 7, 5), p = r(); b.castShadow = false; g.add(b); anims.push(t => { const u = (t * 0.35 * motion + p) % 1; b.scale.setScalar(0.4 + u * 1.1); b.position.y = SEA + 0.15 + u * 0.35; b.visible = u < 0.94; }); }
    return { g, r };
  }
  function fountain(g, x, y, z, rad) {          // 草莓汽水噴泉
    g.add(cyl(rad * 1.1, rad * 0.9, 0.5, 18, M('#fffaf2'), x, y + 0.25, z), cyl(rad * 0.98, rad * 0.98, 0.1, 18, poolMat, x, y + 0.48, z), cyl(rad * 0.14, rad * 0.2, 0.9, 10, M('#fffaf2'), x, y + 0.8, z), cyl(rad * 0.5, rad * 0.2, 0.2, 14, M('#fffaf2'), x, y + 1.2, z));
    const drops = []; for (let k = 0; k < 8; k++) { const d = sph(0.08, M('#ff8fb3'), x, y + 1, z, 6, 5); d.castShadow = false; g.add(d); drops.push(d); }
    anims.push(t => drops.forEach((d, k) => { const u = (t * 0.6 * motion + k / 8) % 1, a = k * 2.4, w = u * rad * 0.85; d.position.set(x + Math.cos(a) * w, y + 1.3 + u * 1.3 - u * u * 2.1, z + Math.sin(a) * w); }));
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#fffaf0'), s2 = M('#8a5236');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = cyl(0.33, 0.35, 0.06, 14, k % 2 ? s1 : s2, x, SURF + 0.025, z); s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = cyl(0.3, 0.32, 0.06, 14, s1, x, SURF + 0.03, z); s.castShadow = false; g.add(s); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#e0a35a'), n = 7, rr = R * 0.86;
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
  function gummy(g, x, z, rot) {     // 兩隻軟糖熊，會一起搖
    const q = grp(x, z, rot); [['#e8485f', -0.5], ['#3fb596', 0.5]].forEach(([c, px], k) => { const b = new THREE.Group(), m = M(c, { roughness: 0.25, transparent: true, opacity: 0.9 }); b.position.x = px; b.add(sph(0.34, m, 0, 0.42, 0, 11, 8), sph(0.27, m, 0, 0.92, 0.02, 11, 8)); [-1, 1].forEach(s1 => b.add(sph(0.1, m, s1 * 0.18, 1.14, 0, 7, 5), sph(0.12, m, s1 * 0.32, 0.52, 0.16, 7, 5), sph(0.15, m, s1 * 0.19, 0.12, 0.2, 7, 5))); q.add(b); anims.push(t => { b.rotation.z = Math.sin(t * 2.2 * motion + k * 1.4) * 0.09; }); }); g.add(q);
  }
  function bench(g, x, z, rot) {
    const q = grp(x, z, rot), w = M('#6b3f2a');
    q.add(box(1, 0.08, 0.36, w, 0, 0.38, 0)); q.add(box(1, 0.3, 0.06, w, 0, 0.6, -0.16));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {       // 一堆方糖
    const w = 0.4; [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1], [0.3, 1, 0.2], [1.1, 1, 0.6], [0.6, 2, 0.4], [2.3, 0, 0.6]].forEach(([a, b, d], k) => { const m = box(w * 0.94, w * 0.94, w * 0.94, M(k % 4 === 3 ? '#e2b478' : '#ffffff'), x + (a - 0.5) * w, SURF + (b + 0.5) * w * 0.96, z + (d - 0.5) * w); m.rotation.y = b * 0.4 + k * 0.05; g.add(m); });
  }
  function signpost(g, x, z, rot, col) {
    const q = grp(x, z, rot);
    q.add(cyl(0.05, 0.05, 1.2, 6, M('#6b4a2f'), 0, 0.6, 0));
    q.add(box(0.9, 0.36, 0.06, M(col), 0, 1.0, 0.04));
    g.add(q);
  }
  function lamp(g, x, z, withLight) {
    g.add(cyl(0.05, 0.07, 1.9, 6, M('#ffffff'), x, SURF + 0.95, z));
    g.add(cone(0.22, 0.2, 6, M('#ffffff'), x, SURF + 2.15, z));
    g.add(sph(0.16, glowMat('#ffe9a0', 2.4, 0.2), x, SURF + 1.98, z, 8, 6));
    if (withLight && pointLights.length < 4) { const pl = new THREE.PointLight('#ffd98a', 0, 16, 1.6); pl.position.set(x, SURF + 2.1, z); g.add(pl); pointLights.push(pl); }
  }
  function tree(g, x, z, s) {      // 棒棒糖樹
    const q = grp(x, z, x * 3), i = Math.abs(Math.round(x * 7 + z * 3)) % 5; const a = lollipop(2.1 * s, 0.82 * s, PIN[i], '#ffffff'), b = lollipop(1.25 * s, 0.5 * s, PIN[(i + 2) % 5], '#fff1df'); b.position.set(0.72 * s, 0, 0.35 * s); b.rotation.y = 0.5; q.add(a, b); dollop(q, 0, 0, 0, 0.9 * s); g.add(q);
  }
  function plum(g, x, z, s) {      // 杯子蛋糕
    const q = grp(x, z, 0), c = M('#ffb3cb'); q.add(cyl(0.66 * s, 0.48 * s, 0.7 * s, 14, M('#8a5236'), 0, 0.35 * s, 0)); for (let k = 0; k < 14; k++) { const a = k * TAU / 14, m = box(0.05 * s, 0.7 * s, 0.05 * s, M('#a96a48'), Math.cos(a) * 0.58 * s, 0.35 * s, Math.sin(a) * 0.58 * s); m.castShadow = false; q.add(m); }
    [[0.68, 0.82], [0.52, 1.08], [0.34, 1.32]].forEach(([r, y]) => { const m = sph(r * s, c, 0, y * s, 0, 14, 8); m.scale.y = 0.42; q.add(m); }); q.add(sph(0.18 * s, M('#d8344f', { roughness: 0.3 }), 0, 1.58 * s, 0, 9, 7)); for (let k = 0; k < 10; k++) { const a = k * 2.4, d = 0.5 - (k % 3) * 0.12; sprinkle(q, Math.cos(a) * d * s, (1.0 + (k % 3) * 0.2) * s, Math.sin(a) * d * s, a, PIN[k % 5]); } g.add(q); return q;
  }
  function balls(g, x, z, n, r) {  // 一盤馬卡龍
    const q = grp(x, z, r() * 0.6); q.add(cyl(1.15, 0.95, 0.12, 22, M('#ffffff'), 0, 0.06, 0)); [[-0.5, 0.12, 0.2, 0], [0.45, 0.12, 0.3, 1], [0, 0.12, -0.5, 2], [0, 0.5, 0.02, 3]].forEach(([a, b, c, k]) => { const m = macaron(0.42, PIN[k]); m.position.set(a, b, c); q.add(m); }); g.add(q);
  }
  function caneArch(g, x, z, rot) {     // 拐杖糖拱門
    const q = grp(x, z, rot), N = 30; for (let k = 0; k < N; k++) { const f = u => u < 0.34 ? [-0.95, u / 0.34 * 1.9] : u > 0.66 ? [0.95, (1 - u) / 0.34 * 1.9] : [-Math.cos((u - 0.34) / 0.32 * Math.PI) * 0.95, 1.9 + Math.sin((u - 0.34) / 0.32 * Math.PI) * 0.95], [a, b] = f(k / N), [c, d] = f((k + 1) / N); const m = beam(new THREE.Vector3(a, b, 0), new THREE.Vector3(c, d, 0), 0.13, M(k % 2 ? '#ffffff' : '#e8485f')); m.scale.y = 1.08; q.add(m); } dollop(q, -0.95, 0, 0, 0.7); dollop(q, 0.95, 0, 0, 0.7); g.add(q); return q;
  }
  function popCup(g, x, z, r, rad) {      // 插著冰棒的杯子
    const q = grp(x, z, r() * 6.28); q.add(cyl(0.62, 0.48, 0.95, 14, M('#8ec5f0'), 0, 0.48, 0), cyl(0.65, 0.65, 0.1, 14, M('#ffffff'), 0, 0.92, 0)); [['#ff9f68', -0.24, 0.24], ['#7ed6c1', 0.05, -0.03], ['#f2789f', 0.28, -0.28]].forEach(([c, px, a], k) => { const p = new THREE.Group(); p.position.set(px, 0.5, k % 2 ? 0.2 : -0.12); p.rotation.z = a; p.add(box(0.09, 0.8, 0.05, M('#f0d2a0'), 0, 0.3, 0), box(0.4, 0.75, 0.17, M(c), 0, 0.98, 0)); const t = cyl(0.2, 0.2, 0.17, 12, M(c), 0, 1.35, 0); t.rotation.x = Math.PI / 2; p.add(t); q.add(p); }); g.add(q);
  }
  function cottage(g, x, z, rot, wall, roof) {     // 薑餅屋
    const q = grp(x, z, rot), w = M('#c07f42'); q.add(box(1.5, 1.0, 1.15, w, 0, 0.5, 0), box(0.42, 0.66, 0.06, M('#6b3f2a'), -0.25, 0.33, 0.59), box(0.36, 0.3, 0.06, glowMat('#ffe9a8', 2.0, 0.1), 0.4, 0.55, 0.59)); const gb = cyl(0.001, 0.86, 0.6, 4, w, 0, 1.28, 0); gb.rotation.y = Math.PI / 4; gb.scale.set(1.2, 1, 0.92); q.add(gb);
    [-1, 1].forEach(sg => { const p = box(1.16, 0.14, 1.5, M('#fffaf2'), sg * 0.46, 1.32, 0); p.rotation.z = -sg * 0.66; q.add(p); for (let k = 0; k < 6; k++) { const b = sph(0.1, M(PIN[(k * 2) % 5]), sg * (0.24 + (k % 2) * 0.42), 1.6 - (k % 2) * 0.33, -0.5 + (k >> 1) * 0.5, 7, 5); q.add(b); } }); q.add(sph(0.14, M(roof), 0, 1.72, 0, 8, 6)); g.add(q); return q;
  }
  function teacup(g, x, z, rot) {     // 熱可可，冒著小水滴形成的白煙
    const q = grp(x, z, rot), c = M('#e88fb0'); q.add(cyl(1.35, 1.2, 0.12, 24, M('#ffffff'), 0, 0.06, 0), cyl(0.92, 0.8, 1.35, 20, c, 0, 0.78, 0), cyl(0.82, 0.82, 0.04, 20, M('#8a5a34'), 0, 1.45, 0)); q.add(mesh(new THREE.TorusGeometry(0.42, 0.11, 8, 18), c, 1.02, 0.8, 0)); [[-0.2, 0.1], [0.25, -0.15], [0.05, 0.35]].forEach(([a, b]) => q.add(box(0.26, 0.2, 0.26, M('#ffffff'), a, 1.52, b))); steam(q, 0, 1.7, 0, MOBILE ? 1 : 3, 0.8, 1.7); g.add(q); return q;
  }
  function bunting(g, x1, z1, x2, z2) {
    g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x1, SURF + 1.35, z1)); g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x2, SURF + 1.35, z2));
    const cols = ['#f2789f', '#ffd166', '#8ec5f0', '#7ed6c1', '#b79be8'];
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
    const aw = box(1.6, 0.08, 1.0, M(k ? '#3fb596' : '#f2789f'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
    for (let j = 0; j < 4; j++) q.add(sph(0.08, glowMat(['#ff6f91', '#ffd84a', '#7ad0ff', '#9bff8a'][j], 2.2, 0.2), -0.55 + j * 0.37, 1.4, 0.38, 6, 5));
    for (let j = 0; j < 4; j++) q.add(j % 2 ? cyl(0.06, 0.06, 0.2, 8, M(['#c4413a', '#1f3b4d'][j >> 1]), -0.45 + j * 0.3, 0.85, 0.05) : sph(0.1, M(['#ffd84a', '#ff9a5a'][j >> 1]), -0.45 + j * 0.3, 0.82, 0.05, 6, 5));
    g.add(q);
  }
  function dock(g, R, a) {         // 碼頭＋小船
    const q = grp(...polar(a, R * 0.92), faceOut(a));
    q.position.y = SURF - 0.15;
    for (let k = 0; k < 7; k++) q.add(box(1.2, 0.08, 0.36, M(k % 2 ? '#7b4a31' : '#5f3725'), 0, 0, k * 0.4 + 0.2));
    [[-0.55, 0.4], [0.55, 0.4], [-0.55, 2.6], [0.55, 2.6]].forEach(([px, pz]) => q.add(cyl(0.07, 0.07, 1.8, 6, M('#5a3a22'), px, -0.6, pz)));
    const boat = new THREE.Group(); boat.position.set(1.3, SEA - SURF + 0.3, 2.0);
    boat.add(box(0.8, 0.3, 1.8, M('#f2789f'), 0, 0, 0)); boat.add(box(0.66, 0.06, 1.6, M('#fff1df'), 0, 0.16, 0));
    q.add(boat);
    anims.push(t => { boat.rotation.z = Math.sin(t * 1.4 + a) * 0.06 * motion; boat.position.y = SEA - SURF + 0.3 + Math.sin(t * 1.1 + a) * 0.05 * motion; });
    g.add(q); return q;
  }

  /* ---------- 地標 ---------- */
  const towerPanels = {};
  let clockHands = [];
  const V3 = (a, b, c) => new THREE.Vector3(a, b, c);
  const liquidM = (col, op) => new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: op, roughness: 0.12, depthWrite: false });
  function landTower() {       // 中央：巨大糖果機
    const q = grp(0, 0, 0), red = M('#e8485f', { roughness: 0.45 }), gold = M('#ffd166', { metalness: 0.2, roughness: 0.4 }), cr = M('#fffaf2');
    q.add(cyl(2.75, 2.85, 0.32, 32, cr, 0, 0.16, 0), cyl(2.2, 2.5, 0.5, 30, red, 0, 0.56, 0), cyl(1.62, 2.15, 4.2, 8, red, 0, 2.9, 0), cyl(2.1, 1.7, 0.5, 30, gold, 0, 5.2, 0));
    C.islands.forEach(isl => {      // 四面糖霜燈：拿到島章會亮
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]), p = new THREE.Group(); p.position.set(Math.cos(a) * 1.93, 2.95, Math.sin(a) * 1.93); p.rotation.y = faceOut(a); q.add(p);
      const m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true }); p.add(box(1.06, 2.5, 0.14, cr, 0, 0, 0), box(0.8, 2.24, 0.2, m, 0, 0, 0.02)); p.rotateX(-0.12);
      towerPanels[isl.id] = m;
    });
    const gl = sph(2.55, glassM('#eafaff', 0.2), 0, 7.65, 0, 30, 20); gl.castShadow = false; q.add(gl); q.add(cyl(1.1, 1.75, 0.5, 28, red, 0, 10.2, 0), cyl(0.5, 1.1, 0.4, 24, red, 0, 10.62, 0), sph(0.42, gold, 0, 11.05, 0, 14, 10));
    // 裡面的糖果球：下半部堆滿，幾顆一直跳
    const r = rng(4), n = MOBILE ? 60 : 110; for (let k = 0; k < n; k++) { const y = -2.0 + 2.3 * Math.pow(k / n, 0.8), w = Math.sqrt(Math.max(0, 2.2 * 2.2 - y * y)), a = k * 2.39996, d = w * Math.sqrt((k * 0.618) % 1 * 0.55 + 0.45), b = sph(0.32, M(CANDY[Math.floor(r() * 7)], { roughness: 0.35 }), Math.cos(a) * d, 7.65 + y, Math.sin(a) * d, 9, 7); b.castShadow = false; q.add(b); }
    for (let k = 0; k < 8; k++) { const b = sph(0.32, M(CANDY[k % 6], { roughness: 0.35 }), 0, 8, 0, 9, 7), a = k * 0.8, d = 0.5 + (k % 3) * 0.45; b.castShadow = false; q.add(b); anims.push(t => { const u = (t * 0.55 * motion + k * 0.29) % 1; b.position.set(Math.cos(a + u) * d, 8.15 + Math.sin(u * Math.PI) * 1.35, Math.sin(a + u) * d); }); }
    const kn = new THREE.Group(); kn.position.set(0, 1.35, 2.2); q.add(kn); const kc = cyl(0.42, 0.42, 0.2, 20, gold, 0, 0, 0); kc.rotation.x = Math.PI / 2; kn.add(kc, box(0.72, 0.16, 0.14, cr, 0, 0, 0.14)); anims.push(t => { kn.rotation.z = -Math.floor(t * motion / 4) * Math.PI / 2 - ease(clamp((t * motion / 4) % 1 * 3, 0, 1)) * Math.PI / 2; });
    return q;
  }
  function iceCart(g, x, z) {        // 冰淇淋攤車，陽傘慢慢轉
    const q = grp(x, z, faceOut(Math.atan2(z, x)) + Math.PI + 0.5); g.add(q); q.add(box(2.1, 1.0, 1.15, M('#fffaf2'), 0, 0.85, 0), box(2.2, 0.12, 1.25, M('#f2789f'), 0, 1.4, 0), box(2.12, 0.18, 1.17, M('#7ed6c1'), 0, 0.62, 0)); [-1, 1].forEach(sg => { const w = mesh(new THREE.TorusGeometry(0.4, 0.07, 7, 20), M('#6b3f2a'), -0.55, 0.42, sg * 0.64); q.add(w); [0, 1, 2].forEach(k => { const b = box(0.76, 0.05, 0.05, M('#6b3f2a'), -0.55, 0.42, sg * 0.64); b.rotation.z = k * Math.PI / 3; q.add(b); }); }); q.add(box(0.12, 0.42, 0.5, M('#6b3f2a'), 0.8, 0.2, 0));
    ['#ffb3cb', '#fff1df', '#a8764f'].forEach((c, k) => q.add(cyl(0.27, 0.27, 0.16, 14, M('#cfd6dd'), -0.62 + k * 0.62, 1.5, 0), sph(0.25, M(c), -0.62 + k * 0.62, 1.58, 0, 11, 8))); q.add(cyl(0.05, 0.05, 2.0, 7, M('#ffffff'), 0, 2.4, -0.4));
    const u = new THREE.Group(); u.position.set(0, 3.35, -0.4); q.add(u); for (let k = 0; k < 10; k++) u.add(mesh(new THREE.ConeGeometry(1.7, 0.75, 3, 1, true, k * TAU / 10, TAU / 10), M(k % 2 ? '#ffffff' : '#f2789f', { side: THREE.DoubleSide }), 0, 0, 0)); u.add(sph(0.1, M('#ffd166'), 0, 0.42, 0, 8, 6)); anims.push(t => { u.rotation.y = t * 0.3 * motion; });
    return q;
  }
  function landStates() {       // 2-1 三態粒子罐：同一種粒子，三種排列
    const q = grp(0, 0, 0), cr = M('#fffaf2'), JD = 1.42, JR = 0.9, JH = 2.6, y0 = 0.62, at = (j, d) => [Math.sin((j - 1) * TAU / 3) * d, Math.cos((j - 1) * TAU / 3) * d]; q.add(cyl(2.65, 2.75, 0.3, 36, cr, 0, 0.15, 0), cyl(2.5, 2.5, 0.26, 36, M('#8f2d5c'), 0, 0.43, 0));
    const jars = [['固態', '#8fb8f0'], ['液態', '#4a90e0'], ['氣態', '#ff8f6b']], n = MOBILE ? 18 : 27, r = 0.17;
    jars.forEach(([name, col], j) => {
      const g = new THREE.Group(), pm = M(col, { roughness: 0.35 }), ps = []; const [jx, jz] = at(j, JD); g.position.set(jx, y0, jz); q.add(g); const gl = cyl(JR, JR, JH, 26, glassM('#eafaff', 0.2), 0, JH / 2, 0); gl.castShadow = false; g.add(gl, cyl(JR * 1.06, JR * 1.06, 0.2, 26, M('#a8764f'), 0, JH + 0.1, 0), sph(0.16, M('#a8764f'), 0, JH + 0.3, 0, 9, 7)); [0.03, JH].forEach(y => { const t = mesh(new THREE.TorusGeometry(JR, 0.045, 6, 30), M('#cfe6f2'), 0, y, 0, false); t.rotation.x = Math.PI / 2; g.add(t); });
      if (j === 1) { const w = cyl(JR * 0.95, JR * 0.95, 0.98, 24, liquidM('#7cc0ff', 0.32), 0, 0.5, 0); w.castShadow = false; g.add(w); }
      const N = j === 2 ? 9 : n; for (let k = 0; k < N; k++) { const b = sph(r, pm, 0, 0, 0, 9, 7); b.castShadow = false; g.add(b); ps.push(b); }
      const h = k => { const v = Math.sin((k + 1) * 91.7) * 4375.5; return v - Math.floor(v); }, tri = u => { const v = ((u % 2) + 2) % 2; return v < 1 ? v : 2 - v; };
      anims.push(t => { const tm = t * motion; ps.forEach((b, k) => {
        if (j === 0) { const a = k % 3, c = Math.floor(k / 3) % 3, l = Math.floor(k / 9), e = 0.014; b.position.set((a - 1) * 0.36 + Math.sin(tm * 17 + k) * e, 0.2 + l * 0.36 + Math.cos(tm * 19 + k * 2) * e, (c - 1) * 0.36 + Math.sin(tm * 15 + k * 3) * e); }
        else if (j === 1) { const l = Math.floor(k / 9), i = k % 9, a = i * TAU / 8 + l * 0.4 + tm * (0.25 + l * 0.12) * (l % 2 ? -1 : 1), d = i === 8 ? 0.06 : 0.55 + Math.sin(tm * 1.3 + k * 1.9) * 0.06; b.position.set(Math.cos(a) * d, 0.2 + l * 0.31 + Math.sin(tm * 1.7 + k) * 0.05, Math.sin(a) * d); }
        else { const s1 = 0.4 + h(k) * 0.35, a = h(k + 20) * TAU + Math.floor(tm * 0.1), d = (tri(h(k + 40) * 2 + tm * s1) * 2 - 1) * (JR - r - 0.05); b.position.set(Math.cos(a) * d, 0.2 + tri(h(k + 60) * 2 + tm * s1 * 0.8) * (JH - 0.42), Math.sin(a) * d); }
      }); });
      tag(q, name, jx, y0 + JH + 0.95, jz, 1.5, ['#2f5fa8', '#1f6fb8', '#b5452a'][j]);
      { const ar = new THREE.Group(), a = (j - 0.5) * TAU / 3; ar.position.set(Math.sin(a) * 1.85, y0 + 0.14, Math.cos(a) * 1.85); ar.rotation.y = a; const c = cone(0.17, 0.3, 8, M('#ffd166'), 0.36, 0, 0), d = cone(0.17, 0.3, 8, M('#ffd166'), -0.36, 0, 0); c.rotation.z = -Math.PI / 2; d.rotation.z = Math.PI / 2; ar.add(box(0.5, 0.12, 0.12, M('#ffd166'), 0, 0, 0), c, d); q.add(ar); }      // 三態可以互相變化，箭頭都是雙向
    });
    return q;
  }
  function landGas() {        // 2-1 製氧裝置：薊頭漏斗、錐形瓶、排水集氣法、線香
    const q = grp(0, 0, 0), g1 = glassM('#e2f6ff', 0.3), rim = M('#bfe0ee'); q.add(box(6.0, 0.28, 2.5, M('#fffaf2'), 0, 0.14, 0)); const F = new THREE.Group(); F.position.set(-1.75, 0.28, 0); q.add(F);
    const body = cyl(0.36, 1.2, 2.2, 28, g1, 0, 1.1, 0), neck = cyl(0.36, 0.36, 0.6, 20, g1, 0, 2.5, 0); body.castShadow = neck.castShadow = false; F.add(cyl(0.9, 1.15, 0.72, 26, liquidM('#8ed0f0', 0.62), 0, 0.4, 0), body, neck, cyl(0.42, 0.38, 0.34, 16, M('#8a5236'), 0, 2.85, 0)); for (let k = 0; k < 22; k++) { const a = k * 2.4, d = Math.sqrt(k / 22) * 0.95; F.add(sph(0.09, M('#26262b'), Math.cos(a) * d, 0.09, Math.sin(a) * d, 5, 4)); }
    F.add(cyl(0.05, 0.05, 3.9, 8, M('#8fbfd8'), -0.14, 2.25, 0), cyl(0.36, 0.08, 0.5, 18, glassM('#cdeefa', 0.6), -0.14, 4.35, 0), sph(0.2, glassM('#cdeefa', 0.6), -0.14, 4.05, 0, 12, 9)); bubbles(F, MOBILE ? 6 : 12, k => { const a = k * 2.4, d = 0.2 + (k % 4) * 0.2; return [Math.cos(a) * d, 0.12, 0.8, Math.sin(a) * d, 0.05 + (k % 3) * 0.02]; }, 0.7);
    // 橡皮管到水槽
    const cv = new THREE.CatmullRomCurve3([[0.18, 2.9, 0], [0.18, 3.5, 0], [0.8, 3.75, 0], [1.6, 3.2, 0.1], [1.95, 2.2, 0.2], [2.15, 0.85, 0.2], [2.7, 0.5, 0.1], [3.35, 0.55, 0], [3.42, 0.85, 0]].map(p => V3(...p))); F.add(mesh(new THREE.TubeGeometry(cv, 60, 0.075, 7), M('#d9774a'), 0, 0, 0));
    const T = new THREE.Group(); T.position.set(1.65, 0.28, 0); q.add(T); const wt = box(2.4, 1.0, 1.9, liquidM('#6cc3ee', 0.45), 0, 0.55, 0), tk = box(2.5, 1.35, 2.0, glassM('#e2f6ff', 0.18), 0, 0.68, 0); wt.castShadow = tk.castShadow = false; T.add(wt, tk); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => T.add(box(0.07, 1.35, 0.07, rim, a * 1.25, 0.68, b))); [-1, 1].forEach(b => T.add(box(2.5, 0.07, 0.07, rim, 0, 1.35, b)));
    const J = new THREE.Group(); J.position.set(0.02, 0.85, 0); T.add(J); const jar = cyl(0.56, 0.56, 2.2, 24, glassM('#ffffff', 0.26), 0, 1.1, 0); jar.castShadow = false; J.add(jar, cyl(0.56, 0.56, 0.06, 24, rim, 0, 2.2, 0)); const jw = cyl(0.52, 0.52, 1, 22, liquidM('#6cc3ee', 0.6), 0, 0.5, 0); jw.castShadow = false; J.add(jw); anims.push(t => { const u = motion ? (t % 14) / 14 : 0.5, h = u < 0.85 ? lerp(2.1, 0.12, u / 0.85) : lerp(0.12, 2.1, ease((u - 0.85) / 0.15)); jw.scale.y = h; jw.position.y = h / 2; });
    bubbles(T, 6, k => [0.02 + (k % 3 - 1) * 0.1, 0.55, 2.0, 0.05, 0.07 + (k % 2) * 0.03], 0.55); tag(q, '氧氣 O₂', 1.67, 4.0, 0, 1.7, '#0b7285');
    // 集滿的一瓶氧氣，線香燒得特別亮
    const B = new THREE.Group(); B.position.set(0.02, 0.28, 0.85); q.add(B); const bj = cyl(0.36, 0.36, 0.95, 20, glassM('#ffffff', 0.3), 0, 0.48, 0); bj.castShadow = false; B.add(bj, beam(V3(0.05, 0.55, 0), V3(0.5, 1.9, 0), 0.035, M('#8a5236'))); const fl = cone(0.13, 0.42, 9, glowMat('#ffb03a', 3, 1.6), 0.05, 0.62, 0); B.add(fl); anims.push(t => { fl.scale.set(1 + Math.sin(t * 13) * 0.12 * motion, 1 + Math.sin(t * 9) * 0.18 * motion, 1); });
    return q;
  }
  function landSolution() {      // 2-2 三杯糖水：濃度越來越大，第三杯飽和
    const q = grp(0, 0, 0), JX = 1.95; q.add(box(6.1, 0.28, 2.3, M('#8a5236'), 0, 0.14, 0), box(5.8, 0.1, 2.1, M('#fff1df'), 0, 0.33, 0));
    [['20%', '#ffc45a', 0.6, '#c77a1c'], ['40%', '#f58a1f', 0.74, '#a8570a'], ['飽和', '#b8480c', 0.84, '#8a3a0a']].forEach(([n, col, op, tc], j) => {
      const g = new THREE.Group(); g.position.set((j - 1) * JX, 0.38, 0); q.add(g); const w = cyl(0.8, 0.64, 2.2, 26, liquidM(col, op), 0, 1.16, 0), gl = cyl(0.9, 0.66, 2.9, 26, glassM('#f2fbff', 0.22), 0, 1.45, 0); w.castShadow = gl.castShadow = false; g.add(w, gl); const rm = mesh(new THREE.TorusGeometry(0.9, 0.045, 6, 30), M('#ffffff'), 0, 2.9, 0, false); rm.rotation.x = Math.PI / 2; g.add(rm);
      for (let k = 0; k < 6; k++) { const a = 0.35 + k * 0.42, c = cyl(0.075, 0.075, 0.6, 8, M(k % 2 ? '#ffffff' : ['#3fb596', '#e8485f', '#9a78dc'][j]), 0.18 + k * 0.6 * Math.sin(0.2), a + k * 0.17, -0.3); c.position.y = 0.4 + k * 0.6 * Math.cos(0.2); c.rotation.z = -0.2; g.add(c); }
      // 糖的粒子
      const N = [7, 14, 22][j]; for (let k = 0; k < N; k++) { const a = k * 2.4, d = 0.2 + ((k * 0.37) % 1) * 0.42, y = 0.35 + ((k * 0.618) % 1) * 1.75, b = sph(0.06, M('#fffaf0'), 0, y, 0, 6, 5); b.castShadow = false; g.add(b); anims.push(t => { const m = t * motion; b.position.set(Math.cos(a + m * 0.2) * d, y + Math.sin(m * 0.9 + k) * 0.07, Math.sin(a + m * 0.2) * d); }); }
      if (j === 2) for (let k = 0; k < 11; k++) { const a = k * 2.4, d = Math.sqrt(k / 11) * 0.45, b = box(0.24, 0.24, 0.24, M('#ffffff'), Math.cos(a) * d, 0.2 + (k < 4 ? 0.2 : 0), Math.sin(a) * d); b.rotation.y = k; g.add(b); }
      // 方糖掉進杯子
      const cu = box(0.32, 0.32, 0.32, M('#ffffff'), 0, 4, 0); g.add(cu); anims.push(t => { const u = motion ? (t * 0.24 + j * 0.33) % 1 : 0.1; const fall = clamp(u / 0.3, 0, 1), sink = clamp((u - 0.3) / 0.55, 0, 1); cu.position.set(0.1, u < 0.3 ? lerp(4.3, 2.3, fall * fall) : lerp(2.3, j === 2 ? 0.62 : 0.9, sink), 0.15); cu.rotation.set(u * 5, u * 4, 0); cu.scale.setScalar(j === 2 ? (u > 0.95 ? (1 - u) * 20 : 1) : Math.max(0.01, 1 - sink)); });
      tag(q, n, (j - 1) * JX, 0.95, 1.12, 1.15, tc);
    });
    const lm = cyl(0.42, 0.42, 0.09, 20, M('#ffe066'), -JX - 0.75, 3.2, 0.1); lm.rotation.set(Math.PI / 2, 0, 0); q.add(lm); const l2 = cyl(0.35, 0.35, 0.1, 20, M('#fff6b8'), -JX - 0.75, 3.2, 0.1); l2.rotation.x = Math.PI / 2; q.add(l2);
    return q;
  }
  function landSeparate() {       // 2-3 大漏斗過濾、蒸發皿結晶、色層分析的紙
    const q = grp(0, 0, 0), wood = M('#8a5236'), sand = M('#cfa468'); q.add(box(6.0, 0.28, 2.5, M('#fffaf2'), 0, 0.14, 0)); const F = new THREE.Group(); F.position.set(-1.5, 0.28, 0); q.add(F);
    F.add(cyl(0.09, 0.09, 5.2, 9, wood, -1.25, 2.6, -0.3), beam(V3(-1.25, 3.5, -0.3), V3(-0.75, 3.5, 0), 0.07, wood)); const ring = mesh(new THREE.TorusGeometry(0.8, 0.06, 7, 26), wood, 0, 3.5, 0); ring.rotation.x = Math.PI / 2; F.add(ring);
    const fu = mesh(new THREE.CylinderGeometry(1.25, 0.14, 1.5, 28, 1, true), glassM('#dff4ff', 0.34), 0, 3.75, 0, false), pa = mesh(new THREE.CylinderGeometry(1.1, 0.12, 1.3, 28, 1, true), M('#fffdf6', { side: THREE.DoubleSide }), 0, 3.78, 0), st = cyl(0.13, 0.1, 1.7, 12, glassM('#cdeaf7', 0.6), 0, 2.2, 0); F.add(fu, pa, st, cyl(0.95, 0.5, 0.5, 24, liquidM('#c7a574', 0.85), 0, 3.95, 0)); for (let k = 0; k < 26; k++) { const a = k * 2.4, d = 0.3 + ((k * 0.618) % 1) * 0.6; F.add(sph(0.07, sand, Math.cos(a) * d, 4.2, Math.sin(a) * d, 5, 4)); }
    F.add(beam(V3(0.35, 4.0, 0.1), V3(1.15, 5.6, 0.2), 0.05, M('#a9d8ec')));      // 引流的玻璃棒
    const bk = cyl(0.85, 0.85, 1.75, 26, glassM('#e2f6ff', 0.24), 0.68, 0.9, 0), bw = cyl(0.8, 0.8, 0.9, 24, liquidM('#7ccbf0', 0.6), 0.68, 0.5, 0); bk.castShadow = bw.castShadow = false; F.add(bw, bk); const rm = mesh(new THREE.TorusGeometry(0.85, 0.045, 6, 28), M('#cfe6f2'), 0.68, 1.78, 0, false); rm.rotation.x = Math.PI / 2; F.add(rm);
    [0, 0.5].forEach(p => { const d = sph(0.08, M('#5ab4e0'), -0.02, 2, 0, 7, 6); F.add(d); anims.push(t => { const u = (t * 0.9 * motion + p) % 1; d.position.y = lerp(1.35, 0.95, u * u); }); });
    // 蒸發皿：水分蒸發，食鹽結晶
    const E = new THREE.Group(); E.position.set(1.15, 0.28, 0.35); q.add(E); [0, 1, 2].forEach(k => { const a = k * TAU / 3 + 0.5; E.add(beam(V3(Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75), V3(Math.cos(a) * 0.6, 1.35, Math.sin(a) * 0.6), 0.05, M('#5a5560'))); }); E.add(cyl(0.8, 0.8, 0.06, 22, M('#8b8794'), 0, 1.36, 0)); const dish = mesh(new THREE.SphereGeometry(0.88, 24, 9, 0, TAU, Math.PI * 0.62, Math.PI * 0.38), M('#ffffff', { side: THREE.DoubleSide }), 0, 2.3, 0); E.add(dish);
    E.add(cyl(0.24, 0.32, 0.4, 14, M('#9a78dc'), 0, 0.2, 0)); const fl = cone(0.2, 0.62, 10, glowMat('#ffa53a', 3, 1.4), 0, 0.75, 0); E.add(fl); anims.push(t => { fl.scale.set(1 + Math.sin(t * 11) * 0.1 * motion, 1 + Math.sin(t * 8) * 0.16 * motion, 1); });
    for (let k = 0; k < 15; k++) { const a = k * 2.4, d = Math.sqrt(k / 15) * 0.55, c = box(0.2, 0.2, 0.2, M('#ffffff', { roughness: 0.2 }), Math.cos(a) * d, 1.68 + d * 0.25, Math.sin(a) * d); c.rotation.set(k, k * 2, 0); E.add(c); anims.push(t => { const u = motion ? clamp(((t % 12) / 12 - k * 0.04) * 3, 0.05, 1) : 1; c.scale.setScalar(u * (0.8 + (k % 3) * 0.3)); }); } steam(E, 0, 2.0, 0, MOBILE ? 1 : 3, 0.8, 1.9);
    // 色層分析
    const P = new THREE.Group(); P.position.set(2.45, 0.28, -0.35); q.add(P); P.add(cyl(0.05, 0.05, 3.5, 7, wood, -0.6, 1.75, 0), cyl(0.05, 0.05, 3.5, 7, wood, 0.6, 1.75, 0), box(1.4, 0.09, 0.09, wood, 0, 3.45, 0), cyl(0.75, 0.68, 0.3, 22, glassM('#dff4ff', 0.5), 0, 0.15, 0)); P.add(box(0.9, 3.15, 0.04, M('#fffdf6'), 0, 1.8, 0)); [['#2f6fd0', 1.95], ['#d6402f', 1.25], ['#f0b51e', 0.6]].forEach(([c, h], k) => { const b = box(0.7, 0.26, 0.07, M(c), 0, 1, 0); P.add(b); anims.push(t => { const u = motion ? ease(clamp((t % 12) / 8, 0, 1)) : 1; b.position.y = 0.62 + h * u; b.scale.y = 0.5 + u * 0.6; }); });
    tag(q, '過濾', -1.5, 5.45, 0, 1.25, '#5f3dc4'); tag(q, '結晶', 1.05, 3.95, 0.35, 1.2, '#5f3dc4'); tag(q, '色層', 2.45, 4.35, -0.35, 1.2, '#5f3dc4');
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
  const LAND = { center: landTower, 'island-01': landStates, 'island-02': landGas, 'island-03': landSolution, 'island-04': landSeparate };
  const LAND_ROT = { 'island-01': -0.99, 'island-02': 1.2, 'island-03': -0.6, 'island-04': 0.6 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 2.9, 'island-01': 3.0, 'island-02': 3.0, 'island-03': 3.0, 'island-04': 3.0 };
  const PICKS = { center: ['candy'], 'island-01': ['candy', 'ice'], 'island-02': ['candy'], 'island-03': ['candy', 'soda'], 'island-04': ['candy'] };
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
      { const [fx, fz] = polar(-2.15, 5.4); iceCart(g, fx, fz); obstacles.push({ x: fx, z: fz, r: 1.7 }); }
      bunting(g, ...polar(1.05, 7.6), ...polar(2.1, 7.6));
      popCup(g, ...polar(3.0, 6.3), r, 1.0); ob(3.0, 6.3, 0.6);
      gummy(g, ...polar(0.3, 6.6), faceOut(0.3) + Math.PI);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.7, 4.4), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.6, 7.0), false);
      plum(g, ...polar(2.35, 7.3), 1.0); ob(2.35, 7.3, 0.5); tree(g, ...polar(5.8, 7.0), 0.9); tree(g, ...polar(0.45, 7.6), 0.75);
      bench(g, ...polar(5.2, 6.4), faceOut(5.2) + Math.PI); 
      crates(g, ...polar(2.15, 7.2));
    }
    if (P.id === 'island-01') { plum(g, ...polar(facing + 1.1, P.R * 0.74), 1.0); ob(facing + 1.1, P.R * 0.74, 0.5); popCup(g, ...polar(facing - 2.0, P.R * 0.66), r, 0.9); ob(facing - 2.0, P.R * 0.66, 0.6); }
    if (P.id === 'island-02') { caneArch(g, ...polar(facing + 1.15, P.R * 0.74), faceOut(facing + 1.15)); ob(facing + 1.15, P.R * 0.74, 0.8); gummy(g, ...polar(facing - 2.0, P.R * 0.74), faceOut(facing - 2) + Math.PI);
      const [hx, hz] = polar(back + 1.05, P.R * 0.7); fountain(g, hx, SURF, hz, 0.8); ob(back + 1.05, P.R * 0.7, 1.0); }
    if (P.id === 'island-03') { teacup(g, ...polar(facing + 1.2, P.R * 0.72), faceOut(facing + 1.2)); ob(facing + 1.2, P.R * 0.72, 1.3);
      const [hx, hz] = polar(facing - 1.95, P.R * 0.66); fountain(g, hx, SURF, hz, 1.0); ob(facing - 1.95, P.R * 0.66, 1.3);
      g.add(cyl(0.62, 0.62, 0.4, 18, M('#fffaf2'), hx + 1.45, SURF + 0.2, hz + 0.5), cyl(0.66, 0.66, 0.1, 18, M('#8a5236'), hx + 1.45, SURF + 0.36, hz + 0.5)); }
    if (P.id === 'island-04') { balls(g, ...polar(back + 0.1, P.R * 0.68), 9, r); ob(back + 0.1, P.R * 0.68, 0.9); bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); plum(g, ...polar(back + 1.2, P.R * 0.74), 0.85); ob(back + 1.2, P.R * 0.74, 0.5); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#1f7f9c', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#8f2d5c') : role === 'merchant' ? '#ff6f91' : col[1], role);
      Object.assign(p.userData, { resId: res.id, islandId: P.id });
      if (role === 'merchant') { const [x, z] = polar(1.57, 5.6); p.position.set(x, SURF, z); p.rotation.y = faceOut(1.57); walkers.push({ p, still: true, talk: 0, wave: 0 }); }
      else if (role === 'mentor' || role === 'keeper') {
        const a = isC ? Math.PI / 2 : facing, d = isC ? 3.6 : Math.max(LAND_R[P.id], 2.2) + 0.9;
        const [x, z] = polar(a + (isC ? 0 : 0.35), d); p.position.set(x, SURF, z); p.rotation.y = faceOut(a); p.scale.setScalar(1.12);
        const badge = emojiSprite(isC ? '🍬' : '🎓', 0.5); badge.position.set(0, 2.05, 0); p.add(badge);
        walkers.push({ p, still: true, talk: 0, wave: 0, mentor: true });
      } else {
        walkers.push({ p, rad: P.R * (isC ? 0.58 : 0.58), dirn: walkerK % 2 ? -1 : 1, ph: r() * 6.28, spd: 0.14 + r() * 0.06, talk: 0, wave: 0, rest: walkerK % 2 === 1 });
        walkerK++;
      }
      g.add(p); peopleGroups.push(p);
    });
    // 撿得到的東西（代幣在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.5) + k * 2.2, d = it === 'candy' ? P.R * 0.86 : P.R * 0.45;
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

  /* ---------- 橋（拱起來的威化餅乾，可以走） ---------- */
  const bridges = [];
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const w1 = M('#e9b872'), w2 = M('#dba25a'), slats = Math.floor(len / 0.5);
    const archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1;
    for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats); q.add(box(1.7, 0.12, len / slats + 0.02, k % 2 ? w1 : w2, 0, archY(z), z)); const cr = box(1.62, 0.09, len / slats + 0.02, M('#fff1df'), 0, archY(z) - 0.1, z), lo = box(1.7, 0.08, len / slats + 0.02, w2, 0, archY(z) - 0.18, z); q.add(cr, lo); [-0.42, 0, 0.42].forEach(gx => { const l = box(0.03, 0.02, len / slats, M('#c98a45'), gx, archY(z) + 0.065, z); l.castShadow = false; q.add(l); }); }
    [-0.85, 0.85].forEach(x => {
      for (let k = 0; k <= 8; k++) { const z = -len / 2 + k * len / 8; q.add(box(0.1, 0.6, 0.1, M(k % 2 ? '#ffffff' : '#e8485f'), x, archY(z) + 0.3, z)); if (k < 8) { const z2 = z + len / 16; const rl = box(0.06, 0.06, len / 8 + 0.05, M(k % 2 ? '#e8485f' : '#ffffff'), x, archY(z2) + 0.6, z2); rl.rotation.x = -Math.atan2(archY(z + len / 8) - archY(z), len / 8); q.add(rl); } }
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(-len / 2) + 0.75, -len / 2, 8, 6));
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(len / 2) + 0.75, len / 2, 8, 6));
    });
    q.add(cyl(0.18, 0.25, 2.2, 6, M('#fff1df'), 0, -0.5, 0));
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
  function penguin() {
    const g = new THREE.Group(), k = M('#2f3a4a'), w = M('#ffffff'), o = M('#ff9f45'); g.add(cyl(0.62, 0.72, 0.3, 7, M('#c9ecfb', { roughness: 0.2 }), 0, 0.15, 0)); const p = new THREE.Group(); p.position.y = 0.3; g.add(p); const b = sph(0.32, k, 0, 0.4, 0, 12, 9); b.scale.set(1, 1.25, 0.95); const bl = sph(0.26, w, 0, 0.37, 0.1, 11, 8); bl.scale.set(0.95, 1.25, 0.95); p.add(b, bl, sph(0.24, k, 0, 0.86, 0, 12, 9)); const f = sph(0.18, w, 0, 0.83, 0.09, 9, 7); p.add(f); const bk = cone(0.06, 0.16, 6, o, 0, 0.83, 0.3); bk.rotation.x = Math.PI / 2; p.add(bk);
    [-1, 1].forEach(sg => { eye(p, sg * 0.09, 0.91, 0.21, 0.03); const wg = sph(0.13, k, sg * 0.33, 0.44, 0, 8, 6); wg.scale.set(0.4, 1.9, 0.9); wg.rotation.z = sg * 0.3; p.add(wg); const ft = sph(0.1, o, sg * 0.13, 0.03, 0.14, 7, 5); ft.scale.set(1, 0.4, 1.4); p.add(ft); }); hitBall(g, 0.8, 0.7); g.userData.body = p; return g;
  }
  function crab() {
    const g = new THREE.Group(), c = M('#f0623f'), d = M('#d9482b'), b = sph(0.27, c, 0, 0.25, 0, 12, 8); b.scale.set(1.25, 0.62, 0.95); g.add(b); const legs = []; [-1, 1].forEach(sg => { eye(g, sg * 0.12, 0.5, 0.14, 0.045); g.add(cyl(0.02, 0.02, 0.14, 5, c, sg * 0.12, 0.42, 0.13)); [-0.14, 0, 0.14].forEach(z => { const l = beam(new THREE.Vector3(sg * 0.24, 0.2, z), new THREE.Vector3(sg * 0.5, 0.0, z * 1.8), 0.03, d); g.add(l); legs.push(l); }); g.add(beam(new THREE.Vector3(sg * 0.26, 0.26, 0.12), new THREE.Vector3(sg * 0.42, 0.36, 0.3), 0.045, d)); const cl = sph(0.14, c, sg * 0.45, 0.42, 0.36, 9, 7); cl.scale.set(0.8, 1.1, 0.8); g.add(cl); const t = cone(0.06, 0.18, 5, c, sg * 0.4, 0.56, 0.4); t.rotation.z = -sg * 0.3; g.add(t); }); hitBall(g, 0.55, 0.3); g.scale.setScalar(1.3); return g;
  }
  function mouse() {
    const g = new THREE.Group(), c = M('#a9b2bd'), p = M('#f4b6c2'), b = sph(0.2, c, 0, 0.19, 0, 10, 8); b.scale.set(0.85, 0.85, 1.4); g.add(b, sph(0.13, c, 0, 0.27, 0.27, 10, 8)); const n = cone(0.07, 0.14, 7, c, 0, 0.25, 0.41); n.rotation.x = Math.PI / 2; g.add(n, sph(0.025, p, 0, 0.25, 0.48, 5, 4)); [-0.1, 0.1].forEach(x => { const e = cyl(0.09, 0.09, 0.03, 12, c, x, 0.41, 0.22), i = cyl(0.06, 0.06, 0.035, 12, p, x, 0.41, 0.225); e.rotation.x = i.rotation.x = Math.PI / 2; g.add(e, i); eye(g, x * 0.6, 0.31, 0.38, 0.022); });
    const tail = new THREE.Group(); tail.position.set(0, 0.16, -0.26); tail.add(beam(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, 0.12, -0.45), 0.02, p)); g.add(tail); g.userData.tail = tail; hitBall(g, 0.5, 0.25); g.scale.setScalar(1.15); return g;
  }
  function antLine() {           // 螞蟻排隊搬砂糖
    const g = new THREE.Group(), kids = [], c = M('#5a2f22'); for (let k = 0; k < 5; k++) { const a = new THREE.Group(); a.add(sph(0.1, c, 0, 0.14, -0.15, 8, 6), sph(0.065, c, 0, 0.14, 0, 7, 5), sph(0.08, c, 0, 0.16, 0.13, 8, 6)); [-1, 1].forEach(sg => { [-0.06, 0, 0.06].forEach(z => a.add(beam(new THREE.Vector3(sg * 0.04, 0.13, z), new THREE.Vector3(sg * 0.17, 0.0, z * 2), 0.012, c))); a.add(beam(new THREE.Vector3(sg * 0.03, 0.2, 0.17), new THREE.Vector3(sg * 0.08, 0.3, 0.27), 0.01, c)); }); a.add(box(0.13, 0.13, 0.13, M('#ffffff'), 0, 0.33, 0)); a.scale.setScalar(1.35); g.add(a); kids.push(a); } g.userData.kids = kids; hitBall(g, 1.2, 0.1); return g;
  }
  function hen() {
    const g = new THREE.Group(), w = M('#fffaf0'), r1 = M('#e03a3a'), o = M('#ffa52e'), b = sph(0.36, w, 0, 0.46, 0, 12, 9); b.scale.set(0.9, 0.9, 1.2); g.add(b); const tl = cone(0.22, 0.5, 6, w, 0, 0.72, -0.4); tl.rotation.x = -0.7; g.add(tl); [-1, 1].forEach(sg => { const wg = sph(0.22, M('#f3e3c4'), sg * 0.3, 0.48, -0.03, 8, 6); wg.scale.set(0.35, 0.8, 1.3); g.add(wg, cyl(0.025, 0.025, 0.2, 5, o, sg * 0.12, 0.1, 0.03)); });
    const h = new THREE.Group(); h.position.set(0, 0.72, 0.26); g.add(h); h.add(cyl(0.12, 0.2, 0.3, 9, w, 0, 0.05, 0), sph(0.17, w, 0, 0.25, 0.03, 10, 8)); [-0.06, 0.02, 0.1].forEach((z, k) => h.add(sph(0.06 + (k === 1 ? 0.015 : 0), r1, 0, 0.43, 0.08 - z, 6, 5))); const bk = cone(0.05, 0.13, 5, o, 0, 0.24, 0.23); bk.rotation.x = Math.PI / 2; h.add(bk, sph(0.05, r1, 0, 0.12, 0.18, 6, 5)); eye(h, -0.09, 0.3, 0.15, 0.026); eye(h, 0.09, 0.3, 0.15, 0.026);
    [[0.62, 0.1], [0.78, -0.2], [0.5, -0.28]].forEach(([x, z], k) => { const e = sph(0.12, M(k ? '#ffffff' : '#f3d7b5'), x, 0.13, z, 9, 7); e.scale.y = 1.25; g.add(e); }); hitBall(g, 0.7, 0.5); g.userData.head = h; g.scale.setScalar(1.15); return g;
  }
  function polarbear() {
    const g = new THREE.Group(), c = M('#ffffff'), d = M('#e6eef4'), k = M('#2b2f38'); const b = sph(0.5, c, 0, 0.62, 0, 13, 10); b.scale.set(0.95, 1.12, 0.95); const bl = sph(0.36, d, 0, 0.56, 0.2, 11, 8); g.add(b, bl); [-1, 1].forEach(sg => { const l = sph(0.2, c, sg * 0.32, 0.15, 0.34, 9, 7); l.scale.z = 1.4; const a = sph(0.16, c, sg * 0.45, 0.72, 0.2, 8, 6); a.scale.y = 1.8; a.rotation.z = sg * 0.4; g.add(l, a, sph(0.09, d, sg * 0.32, 0.15, 0.6, 7, 5)); });
    const head = new THREE.Group(); head.position.set(0, 1.35, 0.1); g.add(head); head.add(sph(0.36, c, 0, 0, 0, 13, 10)); const mz = sph(0.17, d, 0, -0.08, 0.31, 9, 7); mz.scale.y = 0.8; head.add(mz, sph(0.06, k, 0, -0.02, 0.47, 7, 5)); [-1, 1].forEach(sg => { head.add(sph(0.11, c, sg * 0.26, 0.29, 0, 8, 6), sph(0.06, M('#ffd0dc'), sg * 0.26, 0.29, 0.07, 6, 5)); eye(head, sg * 0.13, 0.08, 0.31, 0.04); }); g.add(cyl(0.36, 0.38, 0.14, 14, M('#e8485f'), 0, 1.07, 0.04), box(0.14, 0.42, 0.06, M('#e8485f'), 0.2, 0.86, 0.5)); steam(g, 0.1, 1.35, 0.75, 1, 0.35, 0.6); hitBall(g, 0.9, 0.8); g.userData.head = head; g.scale.setScalar(1.15); return g;
  }
  function goldfish() {
    const g = new THREE.Group(), c = M('#ff7a2f'), l = M('#ffc071'); const b = sph(0.32, c, 0, 0, 0, 12, 9); b.scale.set(0.7, 0.9, 1.45); const bl = sph(0.26, l, 0, -0.08, 0.05, 10, 8); bl.scale.set(0.7, 0.8, 1.4); g.add(b, bl); [-1, 1].forEach(sg => { const t = cone(0.24, 0.6, 4, l, sg * 0.1, 0.06 * sg, -0.66); t.rotation.set(Math.PI / 2, 0, sg * 0.35); t.scale.z = 0.25; g.add(t); const f = cone(0.12, 0.3, 4, l, sg * 0.28, -0.1, 0.05); f.rotation.z = sg * 1.9; f.scale.z = 0.3; g.add(f, sph(0.075, M('#ffffff'), sg * 0.19, 0.08, 0.32, 8, 6), sph(0.04, M('#1b1b1b'), sg * 0.24, 0.09, 0.35, 6, 5)); }); const fin = cone(0.16, 0.36, 4, l, 0, 0.36, -0.08); fin.rotation.x = -0.6; fin.scale.x = 0.3; g.add(fin); hitBall(g, 0.8, 0); g.scale.setScalar(1.25); return g;
  }
  function snail() {                // 橡皮擦上的蝸牛
    const g = new THREE.Group(), c = M('#ffd8a8'); const b = sph(0.13, c, 0, 0.08, 0.04, 9, 6); b.scale.set(0.9, 0.6, 2.4); g.add(b); g.add(sph(0.1, c, 0, 0.2, 0.32, 8, 6));
    [0.24, 0.17, 0.1].forEach((r, k) => { const t = mesh(new THREE.TorusGeometry(r, 0.085, 7, 16), M(['#8d5fd3', '#f2b134', '#2e86ab'][k]), 0, 0.33, -0.06); t.rotation.y = Math.PI / 2; g.add(t); }); [-0.05, 0.05].forEach(x => { g.add(cyl(0.012, 0.012, 0.17, 4, c, x, 0.34, 0.37), sph(0.028, M('#222222'), x, 0.43, 0.38, 5, 4)); });
    hitBall(g, 0.5, 0.2); g.scale.setScalar(1.2); return g;
  }
  function frog() {
    const g = new THREE.Group(), c = M('#6cc24a'), l = M('#d9f2b4'), d = M('#4f9e33'); const b = sph(0.32, c, 0, 0.26, 0, 12, 8); b.scale.set(1.1, 0.8, 1.1); const bl = sph(0.26, l, 0, 0.21, 0.1, 10, 7); g.add(b, bl); [-1, 1].forEach(sg => { g.add(sph(0.12, c, sg * 0.16, 0.5, 0.14, 9, 7), sph(0.085, M('#ffffff'), sg * 0.17, 0.52, 0.2, 8, 6), sph(0.045, M('#1b1b1b'), sg * 0.17, 0.52, 0.27, 6, 5)); const lg = sph(0.17, d, sg * 0.34, 0.15, -0.1, 9, 7); lg.scale.set(0.7, 0.8, 1.5); const ft = sph(0.1, c, sg * 0.3, 0.05, 0.28, 7, 5); ft.scale.set(1.1, 0.4, 1.5); g.add(lg, ft); }); const mo = mesh(new THREE.TorusGeometry(0.13, 0.014, 5, 14, Math.PI), M('#35701f'), 0, 0.33, 0.385, false); mo.rotation.z = Math.PI; g.add(mo); hitBall(g, 0.55, 0.3); g.scale.setScalar(1.25); return g;
  }
  function bee() {
    const g = new THREE.Group(), y = M('#ffc93c'), k = M('#3a2e2a'); [[-0.2, 0.15, k], [-0.08, 0.2, y], [0.04, 0.215, k], [0.16, 0.2, y]].forEach(([z, r, m]) => { const s1 = sph(r, m, 0, 0, z, 10, 8); s1.scale.z = 0.62; g.add(s1); }); g.add(sph(0.15, k, 0, 0.03, 0.32, 9, 7)); [-1, 1].forEach(sg => { g.add(sph(0.05, M('#ffffff'), sg * 0.08, 0.07, 0.42, 6, 5), beam(new THREE.Vector3(sg * 0.04, 0.14, 0.36), new THREE.Vector3(sg * 0.12, 0.3, 0.46), 0.012, k)); });
    const wm = new THREE.MeshStandardMaterial({ color: '#eaf8ff', transparent: true, opacity: 0.72, side: THREE.DoubleSide, roughness: 0.2 }), wing = sg => { const w = new THREE.Group(); w.position.set(sg * 0.05, 0.17, 0); const a = cyl(0.2, 0.2, 0.012, 12, wm, sg * 0.26, 0, 0.02); a.scale.x = 1.5; w.add(a); g.add(w); return w; }; g.userData.wing = { pl: wing(-1), pr: wing(1) }; return g;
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
    ['penguin', 'island-01', -2.75, 0.68], ['penguin', 'center', 3.45 - CF, 0.76],
    ['mouse', 'island-04', -2.1, 0.66], ['mouse', 'center', 0.35 - CF, 0.6],
    ['frog', 'island-02', 2.0, 0.7], ['frog', 'island-03', Math.PI + 0.65, 0.66],
    ['ant', 'center', 1.57 - CF + 0.55, 0.46], ['ant', 'island-03', 2.15, 0.7],
    ['hen', 'island-02', Math.PI + 0.35, 0.7],
    ['polarbear', 'island-01', 1.95, 0.72],
    ['goldfish', 'island-01', Math.PI - 1.15, 1.32], ['goldfish', 'island-04', Math.PI + 0.5, 1.5], ['goldfish', 'center', 1.75 - CF, 1.3],
    ['snail', 'island-03', -1.95, 0.66],
    ['crab', 'island-04', Math.PI + 0.55, 0.7]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    if (kind === 'penguin') { m = penguin(); spec.zy = 1.7; }
    else if (kind === 'mouse') m = mouse();
    else if (kind === 'frog') m = frog();
    else if (kind === 'ant') m = antLine();
    else if (kind === 'hen') { m = hen(); spec.zy = 1.5; }
    else if (kind === 'polarbear') { m = polarbear(); spec.zy = 2.0; }
    else if (kind === 'goldfish') { m = goldfish(); spec.rr = Math.hypot(cx, cz); spec.ang0 = Math.atan2(cz, cx); }
    else if (kind === 'snail') { m = snail(); spec.cx = cx + 1.45; spec.cz = cz + 0.5; }
    else if (kind === 'crab') m = crab();
    spec.yaw = host === 'center' ? 0.3 : Math.atan2(cx, cz) * 0.55;      // 臉朝向鏡頭常在的方向
    m.position.set(cx, SURF, cz);
    addAnimal(kind, m, host, spec);
  });
  // 蜜蜂：幾隻一組在天上飛（夜晚隱藏）＋一隻停在碼頭樁上
  const flocks = MOBILE ? 2 : 3;
  for (let f = 0; f < flocks; f++) {
    const g = new THREE.Group(), birds = [];
    for (let k = 0; k < 3; k++) { const b = bee(); b.scale.setScalar(1.7); const row = Math.ceil(k / 2), side = k === 0 ? 0 : (k % 2 ? -1 : 1); b.position.set(side * row * 2.4, k * 0.7, -row * 1.8); g.add(b); birds.push(b); }
    g.add(sph(1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, -0.8, 6, 4));
    addAnimal('bee', g, 'sky', { flock: true, birds, rad: 22 + f * 8, y: 9 + f * 2.2, spd: 0.07 + f * 0.015, dir: f % 2 ? 1 : -1, night: 'hide', ph: f * 2.1 });
  }
  {
    const n = worldNodes['island-02'], a = n.facing + Math.PI, [x, z] = polar(a, n.R * 0.92);
    const g = bee(); g.scale.setScalar(1.6); g.position.set(x + Math.cos(a) * 2.6 + Math.cos(a + Math.PI / 2) * 0.55, SURF + 0.45, z + Math.sin(a) * 2.6 + Math.sin(a + Math.PI / 2) * 0.55);
    g.userData.wing.pl.rotation.z = -0.9; g.userData.wing.pr.rotation.z = 0.9; g.rotation.y = -a;
    g.add(sph(0.4, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, 0, 6, 4));
    addAnimal('bee', g, 'island-02', { perch: true, zy: 0.5 });
  }

  /* ---------- 天空：白雲、氣球、彩色糖粒、檸檬片船、螢火蟲 ---------- */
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
  // 氣球：繞著群島慢慢飄（填充的是比空氣輕的氦氣）
  const balloons = [];
  for (let k = 0; k < (MOBILE ? 4 : 7); k++) { const g = new THREE.Group(), c = M(CANDY[k % 6], { roughness: 0.3 }), b = sph(0.95, c, 0, 0, 0, 16, 12); b.scale.y = 1.18; const kn = cone(0.16, 0.2, 7, c, 0, -1.18, 0); g.add(b, kn, beam(new THREE.Vector3(0, -1.25, 0), new THREE.Vector3(0.15, -3.1, 0), 0.02, M('#ffffff')), sph(0.17, M('#ffffff'), -0.38, 0.5, 0.68, 7, 5)); g.traverse(o => { o.raycast = () => {}; }); g.scale.setScalar(1.25); scene.add(g); balloons.push({ g, rad: 33 + k * 5, y: 18 + (k * 3.7) % 9, ph: k * 0.95, spd: 0.05 - k * 0.003, dir: k % 2 ? 1 : -1 }); }
  // 彩色糖粒：慢慢飄下來
  const RN = MOBILE ? 45 : 90, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(RN * 3), snowCol = new Float32Array(RN * 3), snowV = [];
  for (let k = 0; k < RN; k++) { snowArr.set([(Math.random() - 0.5) * 90, Math.random() * 16, (Math.random() - 0.5) * 90], k * 3); const c = new THREE.Color(['#ff5c8a', '#ffc21a', '#339af0', '#51cf66', '#9775fa'][k % 5]); snowCol.set([c.r, c.g, c.b], k * 3); snowV.push(0.5 + Math.random() * 0.7); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3)); snowGeo.setAttribute('color', new THREE.BufferAttribute(snowCol, 3));
  const snowMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  // 檸檬片船，插著小旗子
  const boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(), c = ['#ffe066', '#ffb35c', '#a8dc6a'][k], y0 = 0.1; g.add(cyl(1.9, 1.9, 0.34, 26, M(c), 0, y0, 0), cyl(1.66, 1.66, 0.36, 26, M('#fffbe0'), 0, y0, 0)); for (let j = 0; j < 8; j++) { const a = j * TAU / 8, m = mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.38, 6, 1, false, j * TAU / 8 + 0.07, TAU / 8 - 0.14), M(c), 0, y0, 0); g.add(m); }
    g.add(cyl(0.05, 0.05, 2.2, 6, M('#ffffff'), 0, 1.3, 0), box(0.9, 0.55, 0.04, M(PIN[k]), 0.48, 2.05, 0), sph(0.13, glowMat('#ffd98a', 2.4, 0.1), 0, 2.45, 0, 7, 5)); scene.add(g); boats.push({ g, rad: 40 + k * 10, ph: k * 2.1, spd: 0.035 - k * 0.006 });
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
  let bgHex = '#fdf1e2';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 1.35, n);
    hemi.color.set('#f3faff').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#aab0dc'), n);
    hemi.groundColor.set('#ecc9b8').lerp(new THREE.Color('#3d3a72'), n);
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
    sea.material.color.set('#4cc9a0').lerp(new THREE.Color('#b9a6f0'), w * 0.8).lerp(new THREE.Color('#3a9c9a'), n * n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
    clockHands.forEach(c => { c.hp.rotation.z = -((h % 12) / 12) * TAU; c.mp.rotation.z = -((h % 1)) * TAU; });
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#170f26'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#86c5ea').lerp(new THREE.Color('#b06ac0'), w * 0.7).lerp(new THREE.Color('#241a55'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#e79ab0'), 0.38).lerp(new THREE.Color('#3a2660'), curN);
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
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過冰淇淋汽水與雲海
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

    // 動物（夜晚休息：停下來、冒 💤；飛行的蜜蜂躲起來）
    animals.forEach(a => {
      const m = a.m, sleep = night && !a.night;
      if (a.night === 'hide') { m.visible = !night; if (night) return; }
      a.zz.visible = sleep && !a.flock;
      const t = sleep ? 0 : tm * (a.spd || 0.5) + a.ph;
      if (sleep && a.slept) return;
      a.slept = sleep;
      switch (a.kind) {
        case 'penguin': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = a.yaw + Math.sin(t * 0.3) * 0.5; m.userData.body.rotation.z = sleep ? 0 : Math.sin(t * 4) * 0.1; break; }
        case 'mouse': { const run = Math.sin(t * 0.4 + 1) > -0.2; const ang = (run ? t : Math.floor(t)) * 0.8 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 1.1, SURF + (run && !sleep ? Math.abs(Math.sin(t * 9)) * 0.05 : 0), a.cz + Math.sin(ang) * 1.1); m.rotation.y = -ang; m.userData.tail.rotation.y = Math.sin(t * 5) * 0.4; break; }
        case 'frog': { const n = Math.floor(t * 0.5), u = clamp((t * 0.5 - n) * 2.4, 0, 1), ang = a.ang0 + (n + ease(u)) * 0.55; m.position.set(a.cx + Math.cos(ang) * 0.9, SURF + (sleep ? 0 : Math.sin(u * Math.PI) * 0.45), a.cz + Math.sin(ang) * 0.9); m.rotation.y = -ang; break; }
        case 'ant': { const ang = t * 0.35 + a.ang0; m.position.set(a.cx, SURF, a.cz); m.userData.kids.forEach((c, k) => { const b = ang - k * 0.5; c.position.set(Math.cos(b) * 0.95, 0, Math.sin(b) * 0.95); c.rotation.set(0, -b, sleep ? 0 : Math.sin(t * 9 + k) * 0.06); }); break; }
        case 'hen': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = a.yaw - 0.6 + Math.sin(t * 0.3) * 0.4; m.userData.head.rotation.x = sleep ? 0.5 : Math.max(0, Math.sin(t * 2.4)) * 0.75; break; }
        case 'polarbear': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = a.yaw + Math.sin(t * 0.25) * 0.3; m.userData.head.rotation.set(sleep ? 0.4 : Math.sin(t * 0.9) * 0.1, 0, sleep ? 0.2 : Math.sin(t * 0.7) * 0.15); break; }
        case 'goldfish': { const ang = a.ang0 + Math.sin(t * 0.22) * 0.2, dr = Math.cos(t * 0.22) >= 0 ? 1 : -1, u = (t * 0.55) % 1, up = Math.sin(u * Math.PI); m.position.set(Math.cos(ang) * a.rr, SEA - 0.1 + (sleep ? 0.2 : up * 1.35), Math.sin(ang) * a.rr); m.rotation.set(0, -ang + (dr > 0 ? 0 : Math.PI), 0); m.rotateX(sleep ? 0 : -Math.cos(u * Math.PI) * 0.8); break; }
        case 'snail': { m.position.set(a.cx, SURF + 0.42, a.cz); m.rotation.y = 0.7 + (Math.sin(t * 0.2) > 0.6 ? 0.25 : 0); break; }
        case 'crab': { const w = Math.sin(t * 0.8) * 0.9; m.position.set(a.cx + Math.cos(a.ang0) * w, SURF + (sleep ? 0 : Math.abs(Math.sin(t * 9)) * 0.03), a.cz + Math.sin(a.ang0) * w); m.rotation.y = -a.ang0; break; }
        case 'bee': {
          if (a.perch) { m.rotation.x = sleep ? 0.35 : 0; break; }
          const tt = tm * a.spd * a.dir + a.ph; m.position.set(Math.cos(tt) * a.rad, a.y + Math.sin(tt * 3) * 0.5, Math.sin(tt) * a.rad + 3);
          m.rotation.y = -tt + (a.dir > 0 ? Math.PI : 0);
          a.birds.forEach((b, k) => { const f = Math.sin(time * 34 * (motion ? 1 : 0) + k * 0.9) * -0.6; b.userData.wing.pl.rotation.z = f; b.userData.wing.pr.rotation.z = -f; });
          break;
        }
      }
    });

    // 撿得到的東西：上下浮動
    pickups.forEach(o => { if (o.s.visible) { o.s.position.y = o.base + Math.sin(tm * 2.4 + o.ph) * 0.12; o.ring.material.opacity = 0.5 + Math.sin(time * 3 + o.ph) * 0.3; } });
    if ((frames & 63) === 0) hooks.syncPickups && hooks.syncPickups();

    // 天空、氣球、彩色糖粒、白煙、海
    clouds.forEach(c => { c.a += c.v * dt * motion; c.g.position.x = Math.cos(c.a) * c.d; c.g.position.z = Math.sin(c.a) * c.d; c.g.rotation.y = -c.a; c.g.visible = cinema || camera.position.distanceTo(c.g.position) > 70; });
    boats.forEach(b => { const t = tm * b.spd + b.ph; b.g.position.set(Math.cos(t) * b.rad, SEA + 0.3 + Math.sin(tm * 1.5 + b.ph) * 0.15, Math.sin(t) * b.rad); b.g.rotation.y = -t; b.g.rotation.z = Math.sin(tm * 1.3 + b.ph) * 0.05; });
    foams.forEach(f => { const s = 1 + Math.sin(tm * 0.8 + f.ph) * 0.025; f.m.scale.set(s, s, 1); f.m.material.opacity = (0.28 + Math.sin(tm * 0.8 + f.ph) * 0.1) * (1 - curN * 0.6); });
    balloons.forEach((b, k) => { const a = tm * b.spd * b.dir + b.ph; b.g.position.set(Math.cos(a) * b.rad, b.y + Math.sin(tm * 0.5 + k) * 1.1, Math.sin(a) * b.rad * 0.55 - 12); b.g.rotation.z = Math.sin(tm * 0.8 + k) * 0.1; });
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
