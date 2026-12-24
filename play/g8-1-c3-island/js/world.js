// 3D 海上音樂祭群島（Three.js r160）：大鼓島、地標（繩波機、音叉與玻璃罩、鐵琴與示波器、聲納水槽）、琴鍵橋、居民、動物、冒險者、音箱牆與大吉他遠景、飄浮音符與烏克麗麗船、日夜燈光、運鏡、地面漫遊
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
  scene.background = new THREE.Color('#eef0fb');
  scene.fog = new THREE.Fog('#eef0fb', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#8fb0cf') }, hor: { value: new THREE.Color('#eef0fb') } };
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
  /* ---------- 遠景：音箱牆舞台、大吉他、節拍器、等化器剪影 ---------- */
  const V3 = (a, b, c) => new THREE.Vector3(a, b, c);
  const VOLC = new THREE.Vector3(-34, 0, -175);
  const CANDY = ['#ff5d73', '#ffb52e', '#2ec4b6', '#4d7cff', '#a55eea', '#ff8fc7', '#5ad06b'];
  const DARK = M('#2b2945'), GOLDM = M('#e2a92f', { metalness: 0.4, roughness: 0.35 }), STEEL = M('#cdd5e0', { metalness: 0.45, roughness: 0.35 }), WOOD = M('#b06f3a');
  const beat = t => Math.pow(Math.max(0, Math.sin(t * 4.2)), 6);      // 整座群島共用的節拍
  const poolMat = new THREE.MeshStandardMaterial({ color: '#46b7e8', emissive: '#1f7fb0', emissiveIntensity: 0.2, roughness: 0.15, flatShading: true });
  glowMats.push({ m: poolMat, max: 0.5, base: 0.2 });
  function speaker(w, h, d, cone1, col) {      // 音箱：底在 y＝0，正面朝 +z；振膜跟著節拍前後動
    const q = new THREE.Group(); q.add(box(w, h, d, M(col || '#34325a'), 0, h / 2, 0), box(w * 0.92, h * 0.94, d * 0.06, M('#211f3a'), 0, h / 2, d / 2));
    const c = new THREE.Group(), r = Math.min(w * 0.4, h * 0.3); c.position.set(0, h * 0.34, d * 0.53); q.add(c);
    const add = (g2, rr, y) => { const a = cyl(rr, rr, d * 0.05, 24, M(cone1), 0, y, 0), b = cyl(rr * 0.8, rr * 0.8, d * 0.06, 24, M('#4b4870'), 0, y, d * 0.02), e = sph(rr * 0.3, M(cone1), 0, y, d * 0.04, 10, 8); [a, b].forEach(o => { o.rotation.x = Math.PI / 2; }); g2.add(a, b, e); };
    add(c, r, 0); const c2 = new THREE.Group(); c2.position.set(0, h * 0.76, d * 0.53); q.add(c2); add(c2, r * 0.5, 0);
    const ph = Math.random() * 0.4; anims.push(t => { const u = beat(t * motion + ph) * d * 0.07; c.position.z = d * 0.53 + u; c2.position.z = d * 0.53 + u * 0.6; }); return q;
  }
  const far = (x, z) => { const g = new THREE.Group(); g.position.set(x, SEA - 0.6, z); g.rotation.y = Math.atan2(-x, -z); return g; };
  const flat = g => { g.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); scene.add(g); return g; };
  function farStage(x, z) {        // 遠方的主舞台：音箱牆、發光螢幕、探照燈
    const g = far(x, z); g.add(box(74, 5, 26, DARK, 0, 2.5, 0), box(74.6, 0.9, 26.6, glowMat('#ff8fc7', 1.6, 0.35), 0, 4.7, 0));
    [-1, 1].forEach(sd => { [0, 1].forEach(k => { const a = speaker(13, 17, 9, CANDY[k + (sd > 0 ? 2 : 0)]); a.position.set(sd * (28 - k * 1.5), 5 + k * 17, 0); g.add(a); }); g.add(box(2, 46, 2, STEEL, sd * 18.6, 28, -4)); });
    g.add(box(42, 2.4, 3, STEEL, 0, 51, -4)); const scr = plate(g, 35, 21, drawTex(1024, 614, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3a2f8f'); gr.addColorStop(1, '#c0408f'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.lineWidth = 16; [['#ffe066', 130, 2], ['#7af0e0', 80, 4]].forEach(([col, A, n]) => { c.strokeStyle = col; c.beginPath(); for (let k = 0; k <= w; k += 6) { const y = h / 2 + Math.sin(k / w * TAU * n) * A; k ? c.lineTo(k, y) : c.moveTo(k, y); } c.stroke(); }); }), 0, 34, -3.6, true); scr.material.fog = false;
    for (let k = 0; k < 4; k++) { const m = new THREE.MeshBasicMaterial({ color: CANDY[k], transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, fog: false }), p = new THREE.Group(); p.position.set(-15 + k * 10, 50, -2); const b = mesh(new THREE.ConeGeometry(9, 70, 20, 1, true), m, 0, 35, 0, false); b.rotation.x = Math.PI; p.add(b); g.add(p); anims.push(t => { p.rotation.z = Math.sin(t * 0.5 * motion + k * 1.4) * 0.5; m.opacity = 0.03 + curN * 0.2; }); }
    return flat(g);
  }
  function farGuitar(x, z, s, col) {       // 站在海上的大吉他
    const g = far(x, z), c = M(col); g.scale.setScalar(s); const disc3 = (r, px, py, m, d, pz) => { const o = cyl(r, r, d, 30, m, px, py, pz || 0); o.rotation.x = Math.PI / 2; g.add(o); };
    disc3(12, 0, 12, c, 5); disc3(9, 0, 27, c, 5); g.add(box(14, 11, 5, c, 0, 20, 0)); disc3(4.6, 0, 22, M('#2b2130'), 0.4, 2.6); disc3(5.2, 0, 22, GOLDM, 0.3, 2.5); g.add(box(3.4, 34, 1.6, M('#4a2f22'), 0, 50, 2.4), box(5.6, 9, 1.8, M('#4a2f22'), 0, 71, 2.2), box(9, 1.6, 1.2, M('#4a2f22'), 0, 11, 3));
    for (let k = 0; k < 6; k++) { g.add(box(0.12, 60, 0.12, STEEL, -1.25 + k * 0.5, 41, 3.5)); g.add(sph(0.7, STEEL, (k % 2 ? 1 : -1) * 3.6, 68 + (k >> 1) * 2.6, 2.2, 8, 6)); } g.rotation.z = -0.1; return flat(g);
  }
  function farMetro(x, z) {         // 大節拍器
    const g = far(x, z); const b = mesh(new THREE.CylinderGeometry(4.5, 12, 34, 4), WOOD, 0, 17, 0); b.rotation.y = Math.PI / 4; g.add(b, box(19, 3, 19, M('#7a4a26'), 0, 1.5, 0)); const p = new THREE.Group(); p.position.set(0, 6, 8.6); p.rotation.x = -0.2; const q = new THREE.Group(); p.add(q); q.add(box(0.6, 32, 0.4, STEEL, 0, 16, 0), box(3.6, 3, 1, GOLDM, 0, 22, 0.2)); g.add(p); anims.push(t => { q.rotation.z = Math.sin(t * 2.1 * motion) * 0.42; }); return flat(g);
  }
  farStage(VOLC.x, VOLC.z);
  hiOnly.push(farGuitar(74, -168, 0.72, '#e8793a'), farMetro(-112, -140), farGuitar(-150, 10, 0.6, '#2ea8a0'), farMetro(146, -60));
  // 更遠的等化器剪影：跟著節拍高高低低
  const silMat = new THREE.MeshBasicMaterial({ color: '#bcc2e6', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes);
  { const bars = []; for (let k = 0; k < 72; k++) { const a = (k / 72) * TAU, d = 238; if (Math.abs(a - 4.5) < 0.14) continue; const m = box(15, 1, 5, silMat, Math.cos(a) * d, SEA, Math.sin(a) * d); m.rotation.y = faceOut(a); m.castShadow = false; m.receiveShadow = false; silhouettes.add(m); bars.push([m, k]); } anims.push(t => { if (!silhouettes.visible) return; const T = t * motion; bars.forEach(([m, k]) => { const h = 18 + Math.sin(T * 1.1 + k * 0.8) * 7 + Math.sin(T * 1.9 + k * 2.1) * 5; m.scale.y = h; m.position.y = SEA + h / 2 - 1; }); }); }
  hiOnly.push(silhouettes);
  /* ---------- 海與浪花 ---------- */
  const seaGeo = new THREE.PlaneGeometry(560, 560, 64, 64);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#3f86d8', flatShading: true, roughness: 0.3, metalness: 0.1 }));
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

  /* ---------- 島的底座：四座小島是大鼓，中央島是一張轉盤上的黑膠唱片 ---------- */
  const headTex = (c1, c2) => drawTex(1024, 1024, (x, w) => {      // 鼓皮：一圈一圈的波紋
    x.fillStyle = c1; x.fillRect(0, 0, w, w); for (let k = 0; k < 13; k++) { x.strokeStyle = c2; x.globalAlpha = 0.75 - k * 0.045; x.lineWidth = 13; x.beginPath(); x.arc(512, 512, 40 + k * 36, 0, TAU); x.stroke(); } x.globalAlpha = 1; x.strokeStyle = '#ffffff'; x.lineWidth = 22; x.beginPath(); x.arc(512, 512, 496, 0, TAU); x.stroke();
  });
  const vinylTex = drawTex(1024, 1024, (x, w) => {
    x.fillStyle = '#37345c'; x.fillRect(0, 0, w, w); for (let k = 0; k < 62; k++) { x.strokeStyle = k % 9 ? 'rgba(255,255,255,.09)' : 'rgba(180,190,255,.36)'; x.lineWidth = k % 9 ? 2 : 4; x.beginPath(); x.arc(512, 512, 200 + k * 5, 0, TAU); x.stroke(); }
    x.fillStyle = '#ffb52e'; x.beginPath(); x.arc(512, 512, 196, 0, TAU); x.fill(); x.strokeStyle = '#ff5d73'; x.lineWidth = 20; x.beginPath(); x.arc(512, 512, 176, 0, TAU); x.stroke();
  });
  const SHELL = { 21: ['#2f7fc4', '#cfe6f7', '#9cc9ea'], 22: ['#d8436b', '#fbdce4', '#f3b1c3'], 23: ['#8350c4', '#e6daf7', '#c9b0ea'], 24: ['#158f9a', '#cdeeec', '#98d8d6'] };
  function pickChip(g, x, y, z, s, rot, col) { const p = cyl(0.26 * s, 0.26 * s, 0.05, 3, M(col), x, y, z); p.scale.z = 1.25; p.rotation.y = rot; p.castShadow = false; g.add(p); }
  function buildIsland(R, seed, lushSide, facing, round) {
    const g = new THREE.Group(), r = rng(seed);
    const foamM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false });
    const top = mesh(new THREE.CircleGeometry(R * 1.04, 56), new THREE.MeshStandardMaterial({ map: round ? vinylTex : headTex(SHELL[seed][1], SHELL[seed][2]), roughness: 0.9 }), 0, SURF - 0.02, 0, false); top.rotation.x = -Math.PI / 2; g.add(top);
    if (round) {       // 轉盤＋唱片
      g.add(cyl(R * 1.05, R * 1.05, 0.3, 56, M('#2c294c'), 0, SURF - 0.18, 0), cyl(R * 1.09, R * 1.12, 3.2, 56, M('#f3efff'), 0, -1.4, 0), cyl(R * 1.1, R * 1.1, 0.3, 56, GOLDM, 0, 0.12, 0));
      for (let k = 0; k < 40; k++) { const [x, z] = polar(k * TAU / 40, R * 1.105); const l = sph(0.13, glowMat(CANDY[k % 7], 2.2, 0.25), x, -0.3, z, 7, 5); l.castShadow = false; g.add(l); }
    } else {           // 大鼓：亮面鼓身、金屬鼓框、一圈調音螺絲
      const c = M(SHELL[seed][0], { roughness: 0.35 }); g.add(cyl(R * 1.0, R * 1.0, 3.6, 48, c, 0, -1.5, 0), cyl(R * 1.05, R * 1.05, 0.62, 48, STEEL, 0, SURF - 0.35, 0), cyl(R * 1.045, R * 1.045, 0.3, 48, STEEL, 0, -0.72, 0));
      for (let k = 0; k < 16; k++) { const a = k * TAU / 16, [x, z] = polar(a, R * 1.05); g.add(cyl(0.05, 0.05, 1.2, 6, GOLDM, x, -0.25, z), box(0.24, 0.34, 0.24, GOLDM, x, -0.5, z)); }
    }
    const f = mesh(new THREE.RingGeometry(R * 1.14, R * 1.25, 48), foamM, 0, SEA + 0.4, 0, false); f.rotation.x = -Math.PI / 2; g.add(f); foams.push({ m: f, ph: r() * 6 });
    for (let k = 0; k < 9; k++) { const [x, z] = polar(lushSide + (r() - 0.5) * 2, R * (0.64 + r() * 0.26)); pickChip(g, x, SURF + 0.025, z, 0.8 + r() * 0.5, r() * 6, CANDY[k % 7]); }
    for (let k = 0; k < 12; k++) { const [x, z] = polar(k * TAU / 12 + 0.13, R * 0.955), l = sph(0.09, glowMat(CANDY[k % 7], 2.2, 0.15), x, SURF + 0.05, z, 7, 5); l.castShadow = false; g.add(l); }
    return { g, r };
  }
  function ripplePool(g, x, y, z, rad) {          // 水波盆：水滴落下，圓形水波往外傳，葉子只在原地上下動
    g.add(cyl(rad * 1.05, rad * 0.9, 0.42, 26, M('#f3efff'), x, y + 0.21, z), cyl(rad * 0.95, rad * 0.95, 0.06, 26, poolMat, x, y + 0.42, z));
    const rings = []; for (let k = 0; k < 3; k++) { const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false }), o = mesh(new THREE.TorusGeometry(1, 0.025, 5, 30), m, x, y + 0.47, z, false); o.rotation.x = Math.PI / 2; g.add(o); rings.push([o, m]); }
    const d = sph(0.08, M('#8fdcff'), x, y, z, 7, 6), leaf = sph(0.15, M('#5ad06b'), x + rad * 0.55, y + 0.5, z, 8, 5); leaf.scale.set(1.3, 0.25, 0.7); g.add(d, leaf);
    anims.push(t => { const T = t * motion * 0.55; rings.forEach(([o, m], k) => { const u = (T + k / 3) % 1; o.scale.set(Math.max(0.02, u * rad * 0.9), Math.max(0.02, u * rad * 0.9), 1); m.opacity = (1 - u) * 0.8; }); const v = (T * 3) % 1; d.position.y = y + 0.45 + (1 - v * v) * 1.3; leaf.position.y = y + 0.5 + Math.sin(T * 3 * TAU) * 0.05; });
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#ffffff'), s2 = M('#ffd873');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = cyl(0.33, 0.33, 0.05, 16, k % 2 ? s1 : s2, x, SURF + 0.025, z); s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = box(0.5, 0.05, 0.5, s1, x, SURF + 0.03, z); s.rotation.y = -facing; s.castShadow = false; g.add(s); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#8a6be0'), n = 7, rr = R * 0.88;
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
  function hihat(g, x, z, rot) {     // 腳踏鈸：一開一合
    const q = grp(x, z, rot); q.add(cyl(0.05, 0.05, 1.9, 7, STEEL, 0, 0.95, 0)); [0, 1, 2].forEach(k => { const [a, b] = polar(k * TAU / 3, 0.55); q.add(beam(V3(0, 0.55, 0), V3(a, 0.02, b), 0.035, STEEL)); });
    const mk = (y, f) => { const c = mesh(new THREE.ConeGeometry(0.85, 0.16, 26, 1), GOLDM, 0, y, 0); if (f) c.rotation.x = Math.PI; q.add(c); return c; }; mk(1.36, true); const up = mk(1.62); anims.push(t => { up.position.y = 1.54 + (1 - beat(t * motion)) * 0.17; }); g.add(q);
  }
  function bench(g, x, z, rot) {
    const q = grp(x, z, rot), w = M('#ffcf70');
    q.add(box(1, 0.08, 0.36, w, 0, 0.38, 0)); q.add(box(1, 0.3, 0.06, w, 0, 0.6, -0.16));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {       // 樂器箱
    [[0, 0, 0, 1.0, 0.5, 0.66, '#34325a'], [0.05, 0.5, 0, 0.8, 0.42, 0.56, '#5a4aa8'], [0.95, 0, 0.35, 0.6, 0.6, 0.6, '#c0408f']].forEach(([a, b, c, w, h, d, col]) => { g.add(box(w, h, d, M(col), x + a, SURF + b + h / 2, z + c), box(w * 1.02, 0.05, d * 1.02, STEEL, x + a, SURF + b + h * 0.62, z + c), box(0.14, 0.12, 0.04, GOLDM, x + a, SURF + b + h * 0.62, z + c + d / 2 + 0.02)); });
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
  function tree(g, x, z, s) {      // 立式麥克風
    const q = grp(x, z, x * 3); q.add(cyl(0.52 * s, 0.6 * s, 0.12 * s, 18, DARK, 0, 0.06 * s, 0), cyl(0.05 * s, 0.05 * s, 2.3 * s, 8, STEEL, 0, 1.2 * s, 0), cyl(0.09 * s, 0.09 * s, 0.3 * s, 8, DARK, 0, 1.6 * s, 0)); const h = new THREE.Group(); h.position.y = 2.35 * s; h.rotation.x = 0.45; h.add(cyl(0.2 * s, 0.12 * s, 0.7 * s, 12, DARK, 0, 0.2 * s, 0), cyl(0.225 * s, 0.225 * s, 0.09 * s, 14, GOLDM, 0, 0.55 * s, 0), ico(0.31 * s, STEEL, 0, 0.78 * s, 0, 2)); q.add(h); g.add(q);
  }
  function plum(g, x, z, s) {      // 小喇叭花盆：開出來的花是小號
    const q = grp(x, z, 0); q.add(cyl(0.6 * s, 0.44 * s, 0.72 * s, 12, M('#4d7cff'), 0, 0.36 * s, 0), cyl(0.65 * s, 0.63 * s, 0.14 * s, 12, M('#3558c9'), 0, 0.74 * s, 0), cyl(0.55 * s, 0.55 * s, 0.05 * s, 12, M('#6b4a35'), 0, 0.82 * s, 0));
    [[0, 0.1, 1.5, '#ffb52e'], [2.1, 0.55, 1.1, '#ff8fc7'], [4.2, 0.55, 0.95, '#ff5d73']].forEach(([a, tilt, h, c]) => { const f = new THREE.Group(); f.position.y = 0.8 * s; f.rotation.set(0, a, 0); const b = new THREE.Group(); b.rotation.x = tilt; f.add(b); b.add(cyl(0.05 * s, 0.05 * s, h * s, 6, M('#3fae5a'), 0, h * s / 2, 0), mesh(new THREE.CylinderGeometry(0.36 * s, 0.06 * s, 0.6 * s, 14, 1, true), M(c, { side: THREE.DoubleSide }), 0, (h + 0.28) * s, 0)); const lf = sph(0.17 * s, M('#5ad06b'), 0.15 * s, h * 0.45 * s, 0, 8, 5); lf.scale.set(1.4, 0.3, 0.7); b.add(lf); q.add(f); }); g.add(q); return q;
  }
  function bottles(g, x, z) {  // 裝了不同水量的瓶子：對瓶口吹氣，水越多，音調越高
    const q = grp(x, z, 0.3); q.add(box(3.0, 0.2, 0.9, WOOD, 0, 0.1, 0)); [0.3, 0.55, 0.8, 1.05].forEach((h, k) => { const px = -1.05 + k * 0.7, w = cyl(0.23, 0.23, h, 14, M(CANDY[k + 1], { transparent: true, opacity: 0.8, roughness: 0.2 }), px, 0.22 + h / 2, 0), b = cyl(0.27, 0.27, 1.25, 14, glassM('#e6f6ff', 0.3), px, 0.84, 0), n = cyl(0.11, 0.25, 0.4, 12, glassM('#e6f6ff', 0.3), px, 1.66, 0); w.castShadow = b.castShadow = n.castShadow = false; q.add(w, b, n); }); g.add(q);
  }
  function triArch(g, x, z, rot) {     // 三角鐵拱門，敲棒會輕輕敲
    const q = grp(x, z, rot), A = V3(-1.2, 0.2, 0), B = V3(1.2, 0.2, 0), T = V3(0, 2.6, 0); q.add(cyl(0.3, 0.36, 0.2, 12, DARK, -1.2, 0.1, 0), cyl(0.3, 0.36, 0.2, 12, DARK, 1.2, 0.1, 0), beam(A, T, 0.09, STEEL), beam(T, B, 0.09, STEEL), beam(A, V3(0.75, 0.2, 0), 0.09, STEEL), sph(0.1, STEEL, 0, 2.6, 0, 8, 6)); const s = new THREE.Group(); s.position.set(1.5, 1.9, 0.15); s.add(beam(V3(0, 0, 0), V3(-0.75, -0.55, 0), 0.05, GOLDM)); q.add(s); anims.push(t => { s.rotation.z = beat(t * motion * 0.5) * 0.35; }); g.add(q); return q;
  }
  function drumSticks(g, x, z, r, rad) {      // 小鼓和鼓棒
    const q = grp(x, z, r() * 6.28); q.add(cyl(0.7, 0.7, 0.62, 20, M('#ff5d73', { roughness: 0.35 }), 0, 0.36, 0), cyl(0.74, 0.74, 0.1, 20, STEEL, 0, 0.66, 0), cyl(0.74, 0.74, 0.1, 20, STEEL, 0, 0.08, 0), cyl(0.68, 0.68, 0.03, 20, M('#fbf6ea'), 0, 0.72, 0)); [-1, 1].forEach(sg => { const p = new THREE.Group(); p.position.set(sg * 0.8, 1.25, 0.5); p.add(beam(V3(0, 0, 0), V3(-sg * 0.62, -0.46, -0.42), 0.035, M('#f3d3a2')), sph(0.065, M('#f3d3a2'), -sg * 0.62, -0.46, -0.42, 7, 5)); q.add(p); anims.push(t => { p.rotation.x = Math.max(0, Math.sin(t * 7 * motion + (sg > 0 ? Math.PI : 0))) * -0.3; }); }); g.add(q);
  }
  function cottage(g, x, z, rot, wall, roof) {     // 吉他音箱小屋
    const q = grp(x, z, rot); q.add(box(1.7, 1.35, 1.1, M(roof), 0, 0.68, 0), box(1.5, 0.92, 0.05, M('#f1e2c8'), 0, 0.55, 0.56), box(1.5, 0.22, 0.05, DARK, 0, 1.16, 0.56), box(0.7, 0.08, 0.14, DARK, 0, 1.44, 0), box(0.42, 0.68, 0.06, M('#7a4a26'), -0.38, 0.34, 0.59), box(0.4, 0.34, 0.06, glowMat('#ffe9a8', 2.0, 0.1), 0.38, 0.58, 0.59));
    for (let k = 0; k < 4; k++) { const n = cyl(0.06, 0.06, 0.06, 10, GOLDM, -0.52 + k * 0.35, 1.16, 0.61); n.rotation.x = Math.PI / 2; q.add(n); } g.add(q); return q;
  }
  function cello(g, x, z, rot) {     // 大提琴，琴弓來回拉
    const q = grp(x, z, rot), c = M('#c4622d', { roughness: 0.35 }), dk = M('#4a2a1c'), b = new THREE.Group(); b.position.y = 0.35; b.rotation.x = -0.14; q.add(b); q.add(cyl(0.04, 0.03, 0.5, 6, STEEL, 0, 0.2, 0.05));
    [[0.78, 0.7], [0.6, 1.75]].forEach(([r, y]) => { const o = cyl(r, r, 0.42, 26, c, 0, y, 0); o.rotation.x = Math.PI / 2; b.add(o); }); b.add(box(0.72, 0.9, 0.42, c, 0, 1.25, 0), box(0.18, 2.1, 0.12, dk, 0, 2.6, 0.24), sph(0.17, c, 0, 3.72, 0.2, 10, 8), box(0.46, 0.1, 0.16, M('#f3d3a2'), 0, 0.95, 0.28)); [-0.06, -0.02, 0.02, 0.06].forEach(px => b.add(box(0.012, 3.0, 0.012, STEEL, px, 2.1, 0.36))); [-1, 1].forEach(sg => b.add(box(0.05, 0.5, 0.02, dk, sg * 0.3, 1.1, 0.22), box(0.34, 0.05, 0.05, dk, sg * 0.18, 3.45, 0.2)));
    const bow = new THREE.Group(); bow.position.set(0, 1.55, 0.44); bow.add(box(2.4, 0.05, 0.05, WOOD, 0, 0.04, 0.05), box(2.3, 0.015, 0.03, M('#ffffff'), 0, -0.02, 0)); b.add(bow); anims.push(t => { bow.position.x = Math.sin(t * 1.4 * motion) * 0.55; }); g.add(q); return q;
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
    const aw = box(1.6, 0.08, 1.0, M(k ? '#4d7cff' : '#ff5d73'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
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
    boat.add(box(0.8, 0.3, 1.8, M('#ff5d73'), 0, 0, 0)); boat.add(box(0.66, 0.06, 1.6, M('#d9b58a'), 0, 0.16, 0));
    q.add(boat);
    anims.push(t => { boat.rotation.z = Math.sin(t * 1.4 + a) * 0.06 * motion; boat.position.y = SEA - SURF + 0.3 + Math.sin(t * 1.1 + a) * 0.05 * motion; });
    g.add(q); return q;
  }

  /* ---------- 地標 ---------- */
  const towerPanels = {};
  function landTower() {       // 中央：音箱塔上的大留聲機
    const q = grp(0, 0, 0); q.add(cyl(2.7, 2.85, 0.3, 32, GOLDM, 0, 0.15, 0));
    [[3.3, 4.9, 0.3], [2.5, 1.5, 5.2]].forEach(([w, h, y], k) => { q.add(box(w, h, w, M(k ? '#5a4aa8' : '#34325a'), 0, y + h / 2, 0), box(w * 1.04, 0.14, w * 1.04, GOLDM, 0, y + h, 0)); });
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 2, f = new THREE.Group(); f.position.set(Math.cos(a) * 1.27, 5.95, Math.sin(a) * 1.27); f.rotation.y = faceOut(a); q.add(f); [[0.56, CANDY[k]], [0.42, '#4b4870'], [0.17, CANDY[k]]].forEach(([r, c], j) => { const o = cyl(r, r, 0.08, 22, M(c), 0, 0, j * 0.03); o.rotation.x = Math.PI / 2; f.add(o); }); anims.push(t => f.scale.setScalar(1 + beat(t * motion) * 0.1)); }
    C.islands.forEach(isl => {      // 四面發光面板：拿到島章會亮
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]);
      const m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true });
      const ex = 1.72 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const fr = box(0.98, 3.1, 0.1, GOLDM, Math.cos(a) * ex, 2.8, Math.sin(a) * ex); fr.rotation.y = faceOut(a); q.add(fr);
      const pn = box(0.74, 2.86, 0.14, m, Math.cos(a) * (ex + 0.05), 2.8, Math.sin(a) * (ex + 0.05)); pn.rotation.y = faceOut(a); q.add(pn);
      towerPanels[isl.id] = m;
    });
    // 留聲機：唱片會轉，喇叭跟著節拍
    const gm = new THREE.Group(); gm.position.y = 6.8; q.add(gm); gm.add(box(2.0, 0.7, 2.0, WOOD, 0, 0.35, 0), box(2.12, 0.1, 2.12, M('#7a4a26'), 0, 0.7, 0)); const disc3 = new THREE.Group(); disc3.position.y = 0.8; disc3.add(cyl(0.88, 0.88, 0.06, 30, DARK, 0, 0, 0), cyl(0.3, 0.3, 0.07, 18, M('#ff5d73'), 0, 0.01, 0), box(0.1, 0.02, 0.5, M('#ffffff'), 0.5, 0.04, 0)); gm.add(disc3);
    const hp = [V3(-0.9, 0.7, -0.9), V3(-0.95, 1.5, -0.95), V3(-0.6, 2.1, -0.5), V3(-0.1, 2.35, 0.1)]; gm.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 20, 0.12, 8), GOLDM, 0, 0, 0)); const horn = new THREE.Group(); horn.position.copy(hp[3]); horn.lookAt(3.2, 9.0, 6.5); const pts = []; for (let k = 0; k <= 10; k++) pts.push(new THREE.Vector2(0.14 + Math.pow(k / 10, 2.4) * 1.45, k * 0.21)); const bell = mesh(new THREE.LatheGeometry(pts, 12), new THREE.MeshStandardMaterial({ color: '#f0b93a', metalness: 0.4, roughness: 0.3, side: THREE.DoubleSide, flatShading: true }), 0, 0, 0); bell.rotation.x = Math.PI / 2; horn.add(bell); gm.add(horn); gm.add(beam(V3(0.85, 0.85, 0.6), V3(0.35, 0.95, 0.1), 0.05, STEEL));
    anims.push(t => { disc3.rotation.y = -t * 1.6 * motion; horn.scale.setScalar(1 + beat(t * motion) * 0.05); });
    // 從喇叭飄出來的音符
    const ns = []; for (let k = 0; k < (MOBILE ? 3 : 5); k++) { const n = noteMesh(CANDY[k], 0.55); q.add(n); ns.push(n); } anims.push(t => ns.forEach((n, k) => { const u = (t * 0.14 * motion + k / ns.length) % 1; n.position.set(1.0 + u * 2.6 + Math.sin(u * 9 + k) * 0.35, 9.7 + u * 3.2, 1.3 + u * 2.6); n.scale.setScalar(Math.sin(Math.min(1, u * 1.1) * Math.PI) * 0.75 + 0.01); n.rotation.y = Math.sin(t * motion + k) * 0.5; }));
    return q;
  }
  function noteMesh(col, s, two) {       // 立體音符，中心在原點附近
    const g = new THREE.Group(), c = M(col, { roughness: 0.4 }), hd = x => { const h = sph(0.42 * s, c, x, -0.7 * s, 0, 12, 9); h.scale.set(1.2, 0.85, 0.7); h.rotation.z = 0.35; g.add(h, box(0.12 * s, 1.7 * s, 0.12 * s, c, x + 0.42 * s, 0.1 * s, 0)); };
    if (two) { hd(-0.7 * s); hd(0.7 * s); const b = box(1.52 * s, 0.32 * s, 0.14 * s, c, 0.42 * s, 0.85 * s, 0); g.add(b); } else { hd(0); const f = box(0.6 * s, 0.24 * s, 0.12 * s, c, 0.68 * s, 0.72 * s, 0); f.rotation.z = -0.6; g.add(f); }
    g.traverse(o => { o.raycast = () => {}; }); return g;
  }
  function metronome(g, x, z) {        // 節拍器：每次擺動花的時間都一樣
    const q = grp(x, z, 0.3); g.add(q); q.add(cyl(1.5, 1.6, 0.18, 24, M('#f3efff'), 0, 0.09, 0)); const b = mesh(new THREE.CylinderGeometry(0.45, 1.3, 3.2, 4), WOOD, 0, 1.75, 0); b.rotation.y = Math.PI / 4; q.add(b, box(2.0, 0.24, 2.0, M('#7a4a26'), 0, 0.26, 0)); const f = new THREE.Group(); f.position.set(0, 0.7, 0.92); f.rotation.x = -0.19; q.add(f); f.add(box(0.9, 2.2, 0.04, M('#fbf6ea'), 0, 1.1, -0.02)); for (let k = 0; k < 8; k++) f.add(box(k % 2 ? 0.3 : 0.5, 0.035, 0.02, DARK, 0, 0.35 + k * 0.24, 0.02)); const p = new THREE.Group(); p.position.z = 0.1; p.add(box(0.07, 3.0, 0.05, STEEL, 0, 1.5, 0), box(0.42, 0.32, 0.12, GOLDM, 0, 2.1, 0.02)); f.add(p); anims.push(t => { p.rotation.z = Math.sin(t * 2.1 * motion) * 0.5; }); return q;
  }
  function landRope() {       // 3-1 繩波機：上面橫波、下面縱波，紅色那一顆只在原地振動
    const q = grp(0, 0, 0), L = 2.35, c1 = M('#4d7cff', { roughness: 0.4 }), red = M('#ff3b52', { roughness: 0.4 }), n = MOBILE ? 25 : 35, mid = n >> 1; q.add(box(5.7, 0.3, 2.5, M('#34325a'), 0, 0.15, 0), box(5.72, 0.1, 2.52, GOLDM, 0, 0.3, 0)); [-2.65, 2.65].forEach(x => q.add(box(0.26, 5.3, 0.5, STEEL, x, 2.9, 0), sph(0.24, GOLDM, x, 5.65, 0, 12, 9))); q.add(box(5.3, 0.16, 0.3, STEEL, 0, 5.4, 0));
    const beads = []; for (let k = 0; k < n; k++) { const x = -2.35 + 4.7 * k / (n - 1), b = sph(k === mid ? 0.17 : 0.115, k === mid ? red : c1, x, 3.6, 0, 9, 7); q.add(b); beads.push([b, x]); } q.add(box(0.04, 1.9, 0.04, M('#ffb3bd'), 0, 3.6, -0.2));
    // 波長的箭頭跟著相鄰兩個波峰跑
    const ar = new THREE.Group(), am = M('#ffb52e'); ar.position.y = 4.75; q.add(ar); ar.add(beam(V3(0.12, 0, 0), V3(L - 0.12, 0, 0), 0.04, am)); [[0.1, Math.PI / 2], [L - 0.1, -Math.PI / 2]].forEach(([x, r]) => { const c = cone(0.11, 0.24, 8, am, x, 0, 0); c.rotation.z = r; ar.add(c); }); tag(ar, '波長 λ', L / 2, 0.36, 0.1, 1.15, '#b8430f');
    const N2 = MOBILE ? 28 : 40, rings = [], rm = M('#2ec4b6', { roughness: 0.35 }), geo = new THREE.TorusGeometry(0.55, 0.035, 6, 20); for (let k = 0; k < N2; k++) { const rd = k === (N2 >> 1), o = mesh(rd ? new THREE.TorusGeometry(0.57, 0.06, 7, 20) : geo, rd ? red : rm, 0, 1.3, 0); o.rotation.y = Math.PI / 2; q.add(o); rings.push([o, -2.3 + 4.6 * k / (N2 - 1)]); }
    tag(q, '橫波', -2.0, 2.45, 0.7, 0.95, '#2f55c9'); tag(q, '縱波', -2.0, 0.62, 1.0, 0.95, '#0b7285');
    anims.push(t => { const T = motion ? t * 0.85 : 0.6, c = -2.35 + T % L, k = TAU / L; beads.forEach(([b, x]) => { b.position.y = 3.6 + 0.72 * Math.cos(k * (x - c)); }); ar.position.x = c; rings.forEach(([o, x]) => { o.position.x = x - 0.2 * Math.sin(k * (x - c)); }); });
    return q;
  }
  function landFork() {        // 3-2 大音叉，和正在抽氣的玻璃罩鬧鐘
    const q = grp(0, 0, 0), ring = (x, y, col, base, n, spd) => { const a = []; for (let k = 0; k < n; k++) { const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, depthWrite: false }), o = mesh(new THREE.TorusGeometry(1, 0.03, 6, 40), m, x, y, 0, false); q.add(o); a.push([o, m]); } return (t, amp) => a.forEach(([o, m], k) => { const u = (t * spd + k / n) % 1; o.scale.setScalar(base + u * 1.25); m.opacity = (1 - u) * 0.75 * amp; }); };
    q.add(cyl(2.85, 2.95, 0.22, 32, M('#fbdce4'), 0, 0.11, 0)); q.add(box(1.9, 0.95, 1.4, WOOD, -1.45, 0.7, 0)); const hole = cyl(0.3, 0.3, 0.06, 18, DARK, -1.45, 0.7, 0.7); hole.rotation.x = Math.PI / 2; q.add(hole, cyl(0.14, 0.14, 1.0, 10, STEEL, -1.45, 1.65, 0)); const u = mesh(new THREE.TorusGeometry(0.42, 0.14, 9, 18, Math.PI), STEEL, -1.45, 2.55, 0); u.rotation.z = Math.PI; q.add(u); const pr = [-1, 1].map(sg => { const p = new THREE.Group(); p.position.set(-1.45 + sg * 0.42, 2.5, 0); p.add(box(0.28, 3.2, 0.28, STEEL, 0, 1.6, 0)); q.add(p); return [p, sg]; }); const w1 = ring(-1.45, 4.7, '#ff5d73', 0.55, 3, 0.55);
    // 玻璃罩
    q.add(cyl(1.32, 1.42, 0.3, 28, DARK, 1.45, 0.35, 0), cyl(1.18, 1.18, 0.06, 28, M('#8a6be0'), 1.45, 0.53, 0)); const gl = cyl(1.12, 1.12, 1.9, 30, glassM('#e6f6ff', 0.22), 1.45, 1.5, 0), dm = mesh(new THREE.SphereGeometry(1.12, 26, 10, 0, TAU, 0, Math.PI / 2), glassM('#e6f6ff', 0.22), 1.45, 2.45, 0, false); gl.castShadow = false; q.add(gl, dm, sph(0.13, STEEL, 1.45, 3.62, 0, 9, 7));
    const ck = new THREE.Group(); ck.position.set(1.45, 1.45, 0); q.add(ck); const rd = M('#ff3b52'); const bd = cyl(0.55, 0.55, 0.36, 26, rd, 0, 0, 0), fc = cyl(0.45, 0.45, 0.38, 26, M('#fffdf2'), 0, 0, 0.01); bd.rotation.x = fc.rotation.x = Math.PI / 2; ck.add(bd, fc, box(0.05, 0.32, 0.03, DARK, 0, 0.13, 0.22), box(0.24, 0.05, 0.03, DARK, 0.1, 0, 0.22)); [-1, 1].forEach(sg => { const b = mesh(new THREE.SphereGeometry(0.24, 12, 7, 0, TAU, 0, Math.PI / 2), GOLDM, sg * 0.32, 0.52, 0); b.rotation.z = -sg * 0.4; ck.add(b, beam(V3(sg * 0.25, -0.45, 0), V3(sg * 0.42, -0.78, 0), 0.05, GOLDM)); });
    const air = []; const am = new THREE.MeshStandardMaterial({ color: '#4d7cff', transparent: true, opacity: 0.8 }), rr = rng(4); for (let k = 0; k < 16; k++) { const a = rr() * TAU, d = 0.72 + rr() * 0.28, o = mesh(new THREE.SphereGeometry(0.055, 7, 5), am, 1.45 + Math.cos(a) * d, 0.8 + rr() * 2.0, Math.sin(a) * d, false); q.add(o); air.push([o, o.position.clone()]); }
    q.add(box(0.7, 0.5, 0.6, M('#4d7cff'), 1.45, 0.47, 1.75), cyl(0.07, 0.07, 0.7, 7, STEEL, 1.45, 0.4, 1.4)); const wl = q.children.at(-1); wl.rotation.x = Math.PI / 2; const w2 = ring(1.45, 1.5, '#ffb52e', 0.6, 3, 0.55), yes = tag(q, '有空氣', 1.45, 4.15, 0, 1.3, '#2a7d3f'), no = tag(q, '近真空', 1.45, 4.15, 0, 1.3, '#8a2038');
    anims.push(t => { const T = t * motion, v = Math.sin(T * 46) * 0.018; pr.forEach(([p, sg]) => { p.rotation.z = sg * v; }); w1(T, 1); const u2 = motion ? (t % 12) / 12 : 0, a = u2 < 0.25 ? 1 : u2 < 0.5 ? 1 - ease((u2 - 0.25) / 0.25) : u2 < 0.8 ? 0 : ease((u2 - 0.8) / 0.2); w2(T, a); ck.rotation.z = Math.sin(T * 40) * 0.035; yes.visible = a > 0.35; no.visible = !yes.visible; air.forEach(([o, p0], k) => { o.visible = k / 16 < a * 0.94 + 0.07; o.position.set(p0.x + Math.sin(T * 1.6 + k) * 0.05, p0.y + Math.cos(T * 1.3 + k * 2) * 0.07, p0.z); }); });
    return q;
  }
  function landXylo() {      // 3-3 大鐵琴：琴鍵越短，音調越高；上面的示波器跟著變
    const q = grp(0, 0, 0), HZ = [262, 294, 330, 349, 392, 440, 494, 524], NM = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do'], C8 = ['#ff5d73', '#ff8b3d', '#ffc93d', '#5ad06b', '#2ec4b6', '#4d7cff', '#8a5ef0', '#ff8fc7']; q.add(box(5.4, 0.24, 2.9, M('#34325a'), 0, 0.12, 0.3)); const fr = new THREE.Group(); fr.position.set(0, 0.95, 0.45); fr.rotation.x = 0.22; q.add(fr);
    [-1, 1].forEach(sg => { const b = beam(V3(-2.6, 0, sg * 0.95), V3(2.6, 0, sg * 0.5), 0.11, WOOD); fr.add(b); }); [[-2.5, 1.2], [2.5, 0.7], [-2.5, -0.5], [2.5, -0.1]].forEach(([x, z]) => q.add(cyl(0.08, 0.08, 0.9, 7, STEEL, x, 0.6, z)));
    const bars = HZ.map((h, k) => { const len = 2.65 - k * 0.2, m = new THREE.MeshStandardMaterial({ color: C8[k], emissive: C8[k], emissiveIntensity: 0, roughness: 0.35, flatShading: true }), b = box(0.52, 0.14, len, m, -2.2 + k * 0.63, 0.2, 0); fr.add(b); [-1, 1].forEach(sg => b.add(sph(0.055, STEEL, 0, 0.08, sg * len * 0.36, 7, 5))); return [b, m]; });
    const ml = new THREE.Group(); fr.add(ml); ml.add(sph(0.2, M('#ffffff'), 0, 0, 0, 12, 9), beam(V3(0, 0, 0), V3(0.5, 1.1, 1.3), 0.045, WOOD));
    // 示波器
    [-1.9, 1.9].forEach(x => q.add(cyl(0.08, 0.1, 3.3, 8, STEEL, x, 1.85, -1.15))); q.add(box(4.7, 2.3, 0.3, M('#4b3f8f'), 0, 4.3, -1.15), box(4.4, 2.0, 0.04, M('#17143a'), 0, 4.3, -0.99)); for (let k = -3; k <= 3; k++) q.add(box(0.015, 2.0, 0.01, M('#3c3870'), k * 0.62, 4.3, -0.965)); q.add(box(4.4, 0.02, 0.01, M('#6f6ab8'), 0, 4.3, -0.965)); const N = MOBILE ? 70 : 110, im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 5), glowMat('#7af0e0', 2, 0.9), N), mx = new THREE.Matrix4(); im.frustumCulled = false; im.castShadow = false; q.add(im);
    const tags = NM.map((nm, k) => { const g3 = tag(q, nm, 0, 5.85, -1.0, 1.0, '#5b2f8f'); g3.visible = k === 0; return g3; });
    const seq = [0, 2, 4, 7, 4, 2, 1, 3, 5, 6, 5, 3]; anims.push(t => { const T = motion ? t * 1.15 : 0.5, i2 = Math.floor(T) % seq.length, u = T % 1, k = seq[i2], nx = seq[(i2 + 1) % seq.length], a = Math.exp(-u * 2.2), e = ease(clamp((u - 0.35) / 0.65, 0, 1)); ml.position.set(lerp(-2.2 + k * 0.63, -2.2 + nx * 0.63, e), 0.46 + Math.sin(Math.min(1, u) * Math.PI) * 0.75, 0.1); bars.forEach(([b, m], j) => { m.emissiveIntensity = j === k ? a * 0.9 : 0; b.position.y = 0.2 + (j === k ? Math.sin(t * 60) * 0.02 * a * motion : 0); }); tags.forEach((o, j) => { o.visible = j === k; });
      for (let j = 0; j < N; j++) { const x = -2.1 + 4.2 * j / (N - 1); mx.setPosition(x, 4.3 + Math.sin(x * HZ[k] / 262 * 3.6 + t * 5 * motion) * (0.25 + a * 0.55), -0.93); im.setMatrixAt(j, mx); } im.instanceMatrix.needsUpdate = true; });
    return q;
  }
  function landSonar() {       // 3-4 聲納水槽：聲波往下，碰到海底反射回來
    const q = grp(0, 0, 0), W = 4.9, H = 4.0, D = 2.2, y0 = 0.3; q.add(box(5.5, 0.28, 3.0, M('#34325a'), 0, 0.14, 0)); const wt = box(W * 0.98, 3.3, D * 0.96, new THREE.MeshStandardMaterial({ color: '#2f8fd0', transparent: true, opacity: 0.4, roughness: 0.1, depthWrite: false }), 0, y0 + 1.65, 0), gl = box(W, H, D, glassM('#e6f6ff', 0.13), 0, y0 + H / 2, 0); wt.castShadow = gl.castShadow = false; q.add(wt, gl); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => q.add(box(0.1, H, 0.1, STEEL, a * W / 2, y0 + H / 2, b * D / 2))); [-1, 1].forEach(b => q.add(box(W, 0.1, 0.1, STEEL, 0, y0 + H, b * D / 2)));
    const r = rng(6); for (let k = 0; k < 13; k++) { const x = -2.1 + k * 0.35, h = 0.3 + (x > 0.6 ? (x - 0.6) * 0.45 : 0) + r() * 0.15, m = ico(0.36, M(k % 2 ? '#c9a878' : '#b08f62'), x, y0 + h * 0.5, (r() - 0.5) * 1.1, 1); m.scale.set(1, h / 0.42, 1.7); q.add(m); } [[-1.7, '#ff8fc7'], [1.95, '#5ad06b']].forEach(([x, c]) => { for (let j = 0; j < 3; j++) q.add(cone(0.07, 0.7, 5, M(c), x + (j - 1) * 0.14, y0 + (x > 0 ? 1.35 : 0.75), 0.5)); });
    const top = y0 + 3.3, bt = new THREE.Group(); q.add(bt); const hull = mesh(new THREE.CylinderGeometry(0.72, 0.5, 0.5, 6), M('#ff5d73'), 0, 0.16, 0); hull.scale.x = 1.6; bt.add(hull, box(0.9, 0.5, 0.66, M('#ffffff'), -0.15, 0.62, 0), box(0.24, 0.2, 0.68, M('#4d7cff'), 0.1, 0.66, 0), cyl(0.04, 0.04, 0.9, 6, STEEL, -0.3, 1.2, 0), cyl(0.13, 0.16, 0.16, 10, GOLDM, 0, -0.14, 0));
    const mk = (col, flip) => [0, 1, 2].map(k => { const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false }), o = mesh(new THREE.TorusGeometry(1, 0.045, 6, 26, 1.5), m, 0, 0, 0.1, false); o.rotation.z = flip ? Math.PI / 2 - 0.75 : -Math.PI / 2 - 0.75; q.add(o); return [o, m]; }), dn = mk('#ffd43b', false), up = mk('#7dff9b', true), tg = tag(q, '發射', 1.35, 2.6, 0.6, 1.0, '#9a5b00'), tu = tag(q, '回聲', 1.35, 2.6, 0.6, 1.0, '#1f7a3d');
    const fish = [0, 1, 2].map(k => { const f = new THREE.Group(), c = M(['#ffb52e', '#ff8fc7', '#5ad06b'][k]), b = sph(0.15, c, 0, 0, 0, 9, 7); b.scale.set(1.5, 0.9, 0.5); const tl = cone(0.12, 0.2, 4, c, -0.26, 0, 0); tl.rotation.z = -Math.PI / 2; f.add(b, tl); q.add(f); return f; });
    anims.push(t => { const T = t * motion, u = motion ? (t % 5) / 5 : 0.3, go = u < 0.5, p = go ? u * 2 : (u - 0.5) * 2, dep = 2.55; bt.position.set(0, top - 0.02 + Math.sin(T * 1.4) * 0.05, 0); bt.rotation.z = Math.sin(T * 1.1) * 0.05; [dn, up].forEach((A, w) => A.forEach(([o, m], k) => { const v = p * 1.2 - k * 0.1; o.visible = (w === 0) === go && v > 0 && v < 1; const s2 = 0.3 + v * 0.75; o.scale.setScalar(s2); o.position.y = w ? top - 0.2 - dep + v * dep - s2 : top - 0.2 - v * dep + s2; m.opacity = (w ? 0.75 : 1) * (1 - k * 0.25); })); tg.visible = go; tu.visible = !go; fish.forEach((f, k) => { const a = T * (0.35 + k * 0.08) + k * 2; f.position.set(Math.sin(a) * 1.9, y0 + 1.5 + k * 0.45, 0.65 - k * 0.6); f.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI; }); });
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
  const LAND = { center: landTower, 'island-01': landRope, 'island-02': landFork, 'island-03': landXylo, 'island-04': landSonar };
  const LAND_ROT = { 'island-01': -0.95, 'island-02': 0.95, 'island-03': -0.6, 'island-04': 0.6 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 2.9, 'island-01': 2.9, 'island-02': 3.0, 'island-03': 2.9, 'island-04': 2.7 };
  const PICKS = { center: ['tone'], 'island-01': ['tone', 'ticket'], 'island-02': ['tone'], 'island-03': ['tone', 'earmuff'], 'island-04': ['tone'] };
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
      { const [fx, fz] = polar(-2.15, 5.4); metronome(g, fx, fz); obstacles.push({ x: fx, z: fz, r: 1.7 }); }
      bunting(g, ...polar(1.05, 7.6), ...polar(2.1, 7.6));
      drumSticks(g, ...polar(3.0, 6.3), r, 1.0); ob(3.0, 6.3, 0.6);
      hihat(g, ...polar(0.3, 6.6), faceOut(0.3) + Math.PI);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.7, 4.4), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.6, 7.0), false);
      plum(g, ...polar(2.35, 7.3), 1.0); ob(2.35, 7.3, 0.5); tree(g, ...polar(5.8, 7.0), 0.9); tree(g, ...polar(0.45, 7.6), 0.75);
      bench(g, ...polar(5.2, 6.4), faceOut(5.2) + Math.PI); 
      crates(g, ...polar(2.15, 7.2));
    }
    if (P.id === 'island-01') { plum(g, ...polar(facing + 1.1, P.R * 0.74), 1.0); ob(facing + 1.1, P.R * 0.74, 0.5); drumSticks(g, ...polar(facing - 2.0, P.R * 0.66), r, 0.9); ob(facing - 2.0, P.R * 0.66, 0.6); }
    if (P.id === 'island-02') { triArch(g, ...polar(facing + 1.15, P.R * 0.74), faceOut(facing + 1.15)); ob(facing + 1.15, P.R * 0.74, 0.8); hihat(g, ...polar(facing - 2.0, P.R * 0.74), faceOut(facing - 2) + Math.PI);
      const [hx, hz] = polar(back + 1.05, P.R * 0.7); ripplePool(g, hx, SURF, hz, 0.8); ob(back + 1.05, P.R * 0.7, 1.0); }
    if (P.id === 'island-03') { cello(g, ...polar(facing + 1.2, P.R * 0.72), faceOut(facing + 1.2)); ob(facing + 1.2, P.R * 0.72, 1.3);
      const [hx, hz] = polar(facing - 1.95, P.R * 0.66); ripplePool(g, hx, SURF, hz, 1.0); ob(facing - 1.95, P.R * 0.66, 1.3);
    }
    if (P.id === 'island-04') { bottles(g, ...polar(back + 0.1, P.R * 0.7)); ob(back + 0.1, P.R * 0.68, 0.9); bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); plum(g, ...polar(back + 1.2, P.R * 0.74), 0.85); ob(back + 1.2, P.R * 0.74, 0.5); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#1f7f9c', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#3b3fa8') : role === 'merchant' ? '#ff6f91' : col[1], role);
      Object.assign(p.userData, { resId: res.id, islandId: P.id });
      if (role === 'merchant') { const [x, z] = polar(1.57, 5.6); p.position.set(x, SURF, z); p.rotation.y = faceOut(1.57); walkers.push({ p, still: true, talk: 0, wave: 0 }); }
      else if (role === 'mentor' || role === 'keeper') {
        const a = isC ? Math.PI / 2 : facing, d = isC ? 3.6 : Math.max(LAND_R[P.id], 2.2) + 0.9;
        const [x, z] = polar(a + (isC ? 0 : 0.35), d); p.position.set(x, SURF, z); p.rotation.y = faceOut(a); p.scale.setScalar(1.12);
        const badge = emojiSprite(isC ? '🎤' : '🎓', 0.5); badge.position.set(0, 2.05, 0); p.add(badge);
        walkers.push({ p, still: true, talk: 0, wave: 0, mentor: true });
      } else {
        walkers.push({ p, rad: P.R * (isC ? 0.58 : 0.58), dirn: walkerK % 2 ? -1 : 1, ph: r() * 6.28, spd: 0.14 + r() * 0.06, talk: 0, wave: 0, rest: walkerK % 2 === 1 });
        walkerK++;
      }
      g.add(p); peopleGroups.push(p);
    });
    // 撿得到的東西（代幣在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.5) + k * 2.2, d = it === 'tone' ? P.R * 0.86 : P.R * 0.45;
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

  /* ---------- 橋（拱起來的琴鍵，可以走） ---------- */
  const bridges = [];
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const w1 = M('#ffffff'), w2 = M('#2b2945'), slats = Math.floor(len / 0.5);
    const archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1;
    for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats); q.add(box(1.7, 0.12, len / slats - 0.035, w1, 0, archY(z), z)); if ([0, 1, 3, 4, 5].includes(k % 7) && k < slats - 1) { const zb = z + len / slats / 2, bk = box(0.95, 0.1, 0.24, w2, 0.36, archY(zb) + 0.09, zb); q.add(bk); } }
    [-0.85, 0.85].forEach(x => {
      for (let k = 0; k <= 8; k++) { const z = -len / 2 + k * len / 8; q.add(box(0.08, 0.6, 0.08, M('#e2a92f'), x, archY(z) + 0.3, z)); if (k < 8) { const z2 = z + len / 16; const rl = box(0.06, 0.06, len / 8 + 0.05, M('#e2a92f'), x, archY(z2) + 0.6, z2); rl.rotation.x = -Math.atan2(archY(z + len / 8) - archY(z), len / 8); q.add(rl); } }
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(-len / 2) + 0.75, -len / 2, 8, 6));
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(len / 2) + 0.75, len / 2, 8, 6));
    });
    q.add(cyl(0.18, 0.25, 2.2, 6, M('#8a6be0'), 0, -0.5, 0));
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
    const g = new THREE.Group(), c = M('#8a6a4a'), w = M('#f3e3c4'); g.add(cyl(0.55, 0.6, 0.5, 12, M('#5a4aa8'), 0, 0.25, 0)); const b = sph(0.36, c, 0, 0.92, 0, 12, 9); b.scale.set(0.95, 1.2, 0.9); const bl = sph(0.27, w, 0, 0.86, 0.14, 10, 8); bl.scale.y = 1.2; g.add(b, bl); [-1, 1].forEach(sg => { const f = sph(0.2, M('#6b4f36'), sg * 0.33, 0.9, -0.02, 8, 6); f.scale.set(0.4, 1.5, 0.9); g.add(f, box(0.12, 0.05, 0.16, M('#f2b134'), sg * 0.13, 0.52, 0.2)); });
    const head = new THREE.Group(); head.position.set(0, 1.42, 0.02); g.add(head); head.add(sph(0.31, c, 0, 0, 0, 12, 9)); [-1, 1].forEach(sg => { const e = cyl(0.13, 0.13, 0.05, 16, w, sg * 0.13, 0.03, 0.27), i = cyl(0.075, 0.075, 0.06, 12, M('#1b1b1b'), sg * 0.13, 0.03, 0.29), r = cone(0.08, 0.2, 5, c, sg * 0.18, 0.32, 0); e.rotation.x = i.rotation.x = Math.PI / 2; r.rotation.z = -sg * 0.3; head.add(e, i, r); }); const bk = cone(0.055, 0.14, 5, M('#f2b134'), 0, -0.07, 0.33); bk.rotation.x = Math.PI / 2 + 0.5; head.add(bk); hitBall(g, 0.85, 0.95); g.userData.head = head; return g;
  }
  function rabbit() {
    const g = new THREE.Group(), c = M('#f4efe8'), p = M('#ffb3c7'), b = sph(0.28, c, 0, 0.28, 0, 11, 9); b.scale.set(0.9, 0.95, 1.15); g.add(b, sph(0.2, c, 0, 0.6, 0.2, 11, 9), sph(0.09, M('#ffffff'), 0, 0.3, -0.33, 7, 6), sph(0.03, p, 0, 0.58, 0.4, 5, 4)); const ears = [-1, 1].map(sg => { const e = new THREE.Group(); e.position.set(sg * 0.09, 0.74, 0.16); const o = sph(0.085, c, 0, 0.24, 0, 8, 6), i = sph(0.05, p, 0, 0.24, 0.05, 8, 6); o.scale.set(0.9, 3.0, 0.55); i.scale.set(0.9, 3.8, 0.4); e.add(o, i); g.add(e); eye(g, sg * 0.1, 0.65, 0.36, 0.03); return e; }); [-0.12, 0.12].forEach(x => { const f = sph(0.08, c, x, 0.05, 0.22, 7, 5); f.scale.z = 1.6; g.add(f); }); g.userData.ears = ears; hitBall(g, 0.6, 0.45); g.scale.setScalar(1.15); return g;
  }
  function dog() {
    const g = new THREE.Group(), c = M('#c98a4b'), w = M('#fff3df'), d = M('#7a4a26'), b = sph(0.32, c, 0, 0.52, -0.08, 12, 9); b.scale.set(0.85, 0.85, 1.35); g.add(b); [[-0.16, 0.2], [0.16, 0.2], [-0.16, -0.32], [0.16, -0.32]].forEach(([x, z]) => g.add(cyl(0.075, 0.07, 0.42, 8, w, x, 0.21, z))); const tail = new THREE.Group(); tail.position.set(0, 0.66, -0.48); tail.add(beam(V3(0, 0, 0), V3(0, 0.34, -0.16), 0.05, c)); g.add(tail);
    const head = new THREE.Group(); head.position.set(0, 0.92, 0.38); g.add(head); head.add(sph(0.26, c, 0, 0, 0, 12, 9), sph(0.05, M('#22202e'), 0, 0.0, 0.42, 7, 5)); const mz = sph(0.14, w, 0, -0.07, 0.25, 10, 8); mz.scale.z = 1.25; head.add(mz); [-1, 1].forEach(sg => { const e = sph(0.11, d, sg * 0.25, 0.04, -0.02, 8, 6); e.scale.set(0.5, 1.6, 0.9); e.rotation.z = sg * 0.25; head.add(e); eye(head, sg * 0.1, 0.07, 0.22, 0.035); }); g.add(cyl(0.2, 0.22, 0.08, 12, M('#4d7cff'), 0, 0.74, 0.26)); hitBall(g, 0.75, 0.6); g.userData.head = head; g.userData.tail = tail; g.scale.setScalar(1.2); return g;
  }
  function elephant() {
    const g = new THREE.Group(), c = M('#9aa6c4'), p = M('#f3b8cc'), b = sph(0.62, c, 0, 0.95, -0.15, 14, 10); b.scale.set(0.9, 0.9, 1.2); g.add(b); [[-0.3, 0.25], [0.3, 0.25], [-0.3, -0.55], [0.3, -0.55]].forEach(([x, z]) => g.add(cyl(0.17, 0.19, 0.6, 10, c, x, 0.3, z))); const head = new THREE.Group(); head.position.set(0, 1.25, 0.62); g.add(head); head.add(sph(0.4, c, 0, 0, 0, 13, 10)); const ears = [-1, 1].map(sg => { const e = new THREE.Group(); e.position.set(sg * 0.32, 0.08, -0.06); const o = sph(0.36, c, sg * 0.24, 0, 0, 12, 9), i = sph(0.27, p, sg * 0.25, 0, 0.05, 12, 9); o.scale.set(0.85, 1.05, 0.22); i.scale.set(0.85, 1.05, 0.2); e.add(o, i); head.add(e); eye(head, sg * 0.17, 0.1, 0.34, 0.045); head.add(beam(V3(sg * 0.15, -0.2, 0.3), V3(sg * 0.2, -0.36, 0.55), 0.04, M('#fffdf2'))); return e; });
    head.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, -0.05, 0.34), V3(0, -0.4, 0.55), V3(0, -0.75, 0.58), V3(0, -0.85, 0.78)]), 14, 0.1, 8), c, 0, 0, 0)); hitBall(g, 1.0, 1.0); g.userData.head = head; g.userData.ears = ears; g.scale.setScalar(0.95); return g;
  }
  function frog() {      // 青蛙：鳴囊會鼓起來
    const g = new THREE.Group(), c = M('#5ac04f'), l = M('#d9f2b0'), b = sph(0.3, c, 0, 0.24, 0, 12, 9); b.scale.set(1.05, 0.75, 1.1); g.add(b); [-1, 1].forEach(sg => { g.add(sph(0.11, c, sg * 0.16, 0.46, 0.14, 9, 7)); eye(g, sg * 0.17, 0.49, 0.22, 0.05); const h = sph(0.16, c, sg * 0.3, 0.13, -0.12, 9, 7); h.scale.set(0.7, 0.7, 1.4); g.add(h, sph(0.07, c, sg * 0.2, 0.05, 0.28, 7, 5)); }); const sac = sph(0.17, l, 0, 0.18, 0.27, 11, 9); g.add(sac); g.userData.sac = sac; hitBall(g, 0.55, 0.25); g.scale.setScalar(1.35); return g;
  }
  function cricket() {      // 蟋蟀：摩擦翅膀發聲
    const g = new THREE.Group(), c = M('#6b4226'), d = M('#3f2818'), b = sph(0.13, c, 0, 0.18, 0, 10, 7); b.scale.set(0.9, 0.85, 2.1); g.add(b, sph(0.12, d, 0, 0.22, 0.28, 9, 7)); const w = [-1, 1].map(sg => { const o = new THREE.Group(); o.position.set(0, 0.29, 0.12); const f = box(0.13, 0.02, 0.5, M('#c08a4a'), sg * 0.06, 0, -0.24); o.add(f); g.add(o); g.add(beam(V3(sg * 0.1, 0.2, -0.1), V3(sg * 0.3, 0.44, -0.22), 0.03, c), beam(V3(sg * 0.3, 0.44, -0.22), V3(sg * 0.32, 0.01, -0.4), 0.018, c), beam(V3(sg * 0.08, 0.14, 0.12), V3(sg * 0.24, 0.01, 0.24), 0.016, c), beam(V3(sg * 0.04, 0.3, 0.36), V3(sg * 0.22, 0.52, 0.72), 0.009, d)); eye(g, sg * 0.07, 0.27, 0.36, 0.025); return o; }); g.userData.w = w; hitBall(g, 0.55, 0.25); g.scale.setScalar(1.45); return g;
  }
  function bee() {
    const g = new THREE.Group(), y = M('#ffc93d'), k = M('#2b2430'), b = sph(0.2, y, 0, 0, 0, 12, 9); b.scale.z = 1.4; g.add(b); [-0.1, 0.05].forEach(z => { const r = mesh(new THREE.TorusGeometry(0.185, 0.03, 6, 18), k, 0, 0, z); g.add(r); }); g.add(sph(0.14, k, 0, 0.02, 0.28, 10, 8)); [-1, 1].forEach(sg => { eye(g, sg * 0.06, 0.06, 0.39, 0.03); g.add(beam(V3(sg * 0.04, 0.12, 0.34), V3(sg * 0.1, 0.27, 0.45), 0.01, k)); }); const w = [-1, 1].map(sg => { const o = new THREE.Group(); o.position.set(sg * 0.06, 0.17, 0.02); const f = sph(0.17, new THREE.MeshStandardMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.75 }), sg * 0.17, 0.03, 0, 8, 6); f.scale.set(1.1, 0.12, 0.75); o.add(f); g.add(o); return o; }); g.userData.w = w; hitBall(g, 0.6, 0); g.scale.setScalar(1.3); return g;
  }
  function strider() {      // 水黽：腳一點，水面就有水波
    const g = new THREE.Group(), c = M('#4a3a30'), b = sph(0.07, c, 0, 0.14, 0, 8, 6); b.scale.z = 3.0; g.add(b); [-1, 1].forEach(sg => { [[0.16, 0.3, 0.42], [0.0, 0.52, 0.1], [-0.08, 0.46, -0.44]].forEach(([z, x, z2]) => g.add(beam(V3(sg * 0.04, 0.14, z), V3(sg * x * 0.6, 0.24, (z + z2) / 2), 0.012, c), beam(V3(sg * x * 0.6, 0.24, (z + z2) / 2), V3(sg * x, 0.0, z2), 0.012, c))); eye(g, sg * 0.05, 0.18, 0.19, 0.022); }); hitBall(g, 0.6, 0.15); g.scale.setScalar(1.1); return g;
  }
  function dolphin() {
    const g = new THREE.Group(), c = M('#5b8fc7'), l = M('#e3f0fb'), b = sph(0.34, c, 0, 0, 0, 14, 10); b.scale.set(0.8, 0.85, 2.1); const bl = sph(0.28, l, 0, -0.09, 0.08, 12, 9); bl.scale.set(0.8, 0.75, 2.0); g.add(b, bl); const sn = cyl(0.06, 0.1, 0.34, 9, c, 0, -0.05, 0.8); sn.rotation.x = Math.PI / 2; g.add(sn); const fin = cone(0.14, 0.4, 4, c, 0, 0.38, -0.1); fin.rotation.x = -0.55; fin.scale.x = 0.35; g.add(fin); [-1, 1].forEach(sg => { const f = cone(0.1, 0.4, 4, c, sg * 0.33, -0.14, 0.2); f.rotation.z = sg * 2.0; f.scale.z = 0.4; const t = cone(0.14, 0.42, 4, c, sg * 0.2, 0, -0.82); t.rotation.z = sg * 1.9; t.scale.z = 0.4; g.add(f, t); eye(g, sg * 0.2, 0.06, 0.5, 0.035); }); hitBall(g, 0.95, 0); g.scale.setScalar(1.35); return g;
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
    ['rabbit', 'island-01', -2.75, 0.68], ['rabbit', 'center', 3.45 - CF, 0.76],
    ['dog', 'center', 0.35 - CF, 0.6], ['dog', 'island-02', Math.PI - 0.12, 0.62],
    ['cricket', 'island-01', Math.PI - 0.32, 0.6], ['cricket', 'island-03', 2.15, 0.7],
    ['bee', 'center', 1.57 - CF + 0.55, 0.52], ['bee', 'island-04', Math.PI + 0.55, 0.68],
    ['owl', 'island-02', Math.PI + 0.35, 0.68],
    ['elephant', 'island-04', 1.25, 0.68],
    ['dolphin', 'island-01', Math.PI - 0.5, 1.55], ['dolphin', 'island-04', Math.PI + 0.5, 1.55], ['dolphin', 'center', 1.75 - CF, 1.35],
    ['frog', 'island-03', -1.95, 0.66],
    ['strider', 'island-02', Math.PI + 1.05, 0.7]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    if (kind === 'rabbit') m = rabbit();
    else if (kind === 'dog') { m = dog(); spec.zy = 1.5; }
    else if (kind === 'cricket') m = cricket();
    else if (kind === 'bee') m = bee();
    else if (kind === 'owl') { m = owl(); spec.zy = 2.0; }
    else if (kind === 'elephant') { m = elephant(); spec.zy = 2.2; }
    else if (kind === 'dolphin') { m = dolphin(); spec.rr = Math.hypot(cx, cz); spec.ang0 = Math.atan2(cz, cx); }
    else if (kind === 'frog') { m = frog(); spec.cx = cx + 1.45; spec.cz = cz + 0.5; }
    else if (kind === 'strider') m = strider();
    m.position.set(cx, SURF, cz);
    addAnimal(kind, m, host, spec);
  });
  // 蝙蝠：幾隻一組在天上飛，晚上也出來活動
  const flocks = MOBILE ? 2 : 3;
  for (let f = 0; f < flocks; f++) {
    const g = new THREE.Group(), birds = [];
    for (let k = 0; k < 3; k++) { const b = bat(); b.scale.setScalar(1.8); const row = Math.ceil(k / 2), side = k === 0 ? 0 : (k % 2 ? -1 : 1); b.position.set(side * row * 2.4, k * 0.7, -row * 1.8); g.add(b); birds.push(b); }
    g.add(sph(1.6, new THREE.MeshBasicMaterial({ visible: false }), 0, 0, -0.8, 6, 4));
    addAnimal('bat', g, 'sky', { flock: true, birds, rad: 22 + f * 8, y: 9 + f * 2.2, spd: 0.07 + f * 0.015, dir: f % 2 ? 1 : -1, night: 'fly', ph: f * 2.1 });
  }

  /* ---------- 天空：白雲、音符、彩紙、烏克麗麗船、螢火蟲 ---------- */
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
  // 音符：繞著群島慢慢飄
  const planes = [];
  for (let k = 0; k < (MOBILE ? 4 : 8); k++) { const g = noteMesh(CANDY[k % 7], 1.15, k % 2); g.traverse(o => { o.castShadow = false; }); scene.add(g); planes.push({ g, rad: 22 + k * 5, y: 8 + (k * 3.7) % 9, ph: k * 1.35, spd: 0.07 - k * 0.004, dir: k % 2 ? 1 : -1 }); }
  // 彩紙：慢慢飄下來
  const RN = MOBILE ? 45 : 90, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(RN * 3), snowCol = new Float32Array(RN * 3), snowV = [];
  for (let k = 0; k < RN; k++) { snowArr.set([(Math.random() - 0.5) * 90, Math.random() * 16, (Math.random() - 0.5) * 90], k * 3); const c = new THREE.Color(['#ff5c8a', '#ffc21a', '#339af0', '#51cf66', '#9775fa'][k % 5]); snowCol.set([c.r, c.g, c.b], k * 3); snowV.push(0.5 + Math.random() * 0.7); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3)); snowGeo.setAttribute('color', new THREE.BufferAttribute(snowCol, 3));
  const snowMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  // 烏克麗麗船
  const boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(), c = M(['#ff8b3d', '#4d7cff', '#ff8fc7'][k], { roughness: 0.4 }); g.add(cyl(1.0, 0.85, 0.55, 22, c, -0.9, 0.1, 0), cyl(0.78, 0.65, 0.55, 20, c, 0.35, 0.1, 0), cyl(0.34, 0.34, 0.04, 18, M('#2b2130'), 0.05, 0.39, 0), box(2.3, 0.16, 0.34, M('#4a2f22'), 1.75, 0.42, 0), box(0.6, 0.18, 0.55, M('#4a2f22'), 3.05, 0.44, 0), box(0.14, 0.1, 0.7, M('#4a2f22'), -1.1, 0.42, 0)); [-0.09, -0.03, 0.03, 0.09].forEach(z => g.add(box(3.9, 0.015, 0.015, STEEL, 0.85, 0.52, z))); g.add(cyl(0.04, 0.04, 1.4, 6, STEEL, -1.4, 1.0, 0), sph(0.15, glowMat('#ffd98a', 2.4, 0.1), -1.4, 1.75, 0, 7, 5)); scene.add(g); boats.push({ g, rad: 40 + k * 10, ph: k * 2.1, spd: 0.035 - k * 0.006 });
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
  let bgHex = '#eef0fb';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#ffffff').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 1.35, n);
    hemi.color.set('#f3faff').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#aab0dc'), n);
    hemi.groundColor.set('#cfc4e2').lerp(new THREE.Color('#3d3a72'), n);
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
    sea.material.color.set('#3f86d8').lerp(new THREE.Color('#c97fa8'), w * 0.4).lerp(new THREE.Color('#2a2f7a'), n * n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.4) * 1.6, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#100c2a'), curN * 0.35);
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#5aa9e0').lerp(new THREE.Color('#b06ac0'), w * 0.7).lerp(new THREE.Color('#191250'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#8f97cf'), 0.45).lerp(new THREE.Color('#3a2f78'), curN);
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
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 越過主舞台與雲海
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

    // 動物（夜晚休息：停下來、冒 💤；蝙蝠照樣飛）
    animals.forEach(a => {
      const m = a.m, sleep = night && !a.night;
      a.zz.visible = sleep && !a.flock;
      const t = sleep ? 0 : tm * (a.spd || 0.5) + a.ph;
      if (sleep && a.slept) return;
      a.slept = sleep;
      switch (a.kind) {
        case 'rabbit': { const ang = t * 0.5 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 1.0, SURF + (sleep ? 0 : Math.abs(Math.sin(t * 5)) * 0.24 * (motion ? 1 : 0)), a.cz + Math.sin(ang) * 1.0); m.rotation.y = -ang; m.userData.ears.forEach((e, k) => { e.rotation.x = sleep ? -0.9 : Math.sin(t * 3 + k) * 0.14; }); break; }
        case 'dog': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.4; m.userData.tail.rotation.z = sleep ? 0 : Math.sin(t * 16) * 0.5; m.userData.head.rotation.z = sleep ? 0.2 : Math.sin(t * 1.2) * 0.22; break; }
        case 'cricket': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = a.ang0; m.userData.w.forEach((o, k) => { o.rotation.y = sleep ? 0 : (k ? 1 : -1) * (0.14 + Math.sin(t * 40) * 0.12); }); break; }
        case 'bee': { const ang = t * 1.1 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 0.9, SURF + (sleep ? 0.3 : 1.1 + Math.sin(t * 3) * 0.2), a.cz + Math.sin(ang * 2) * 0.6); m.rotation.y = Math.atan2(-Math.sin(ang) * 0.9, Math.cos(ang * 2) * 1.2); m.userData.w.forEach((o, k) => { o.rotation.z = sleep ? 0 : (k ? 1 : -1) * Math.sin(time * 70) * 0.6 * (motion ? 1 : 0); }); break; }
        case 'owl': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.6; m.userData.head.rotation.y = sleep ? 0 : Math.sin(t * 0.6) * 1.1; break; }
        case 'elephant': { m.position.set(a.cx, SURF, a.cz); m.rotation.y = 0.5 + Math.sin(t * 0.25) * 0.25; m.userData.head.rotation.x = sleep ? 0.2 : Math.sin(t * 0.9) * 0.08; m.userData.ears.forEach((e, k) => { e.rotation.y = (k ? 1 : -1) * (sleep ? -0.2 : Math.sin(t * 2) * 0.35 - 0.15); }); break; }
        case 'dolphin': { const ang = a.ang0 + Math.sin(t * 0.22) * 0.2, dr = Math.cos(t * 0.22) >= 0 ? 1 : -1, u = (t * 0.45) % 1, up = Math.sin(u * Math.PI); m.position.set(Math.cos(ang) * a.rr, SEA - 0.2 + (sleep ? 0.25 : up * 1.8), Math.sin(ang) * a.rr); m.rotation.set(0, -ang + (dr > 0 ? 0 : Math.PI), 0); m.rotateX(sleep ? 0 : -Math.cos(u * Math.PI) * 0.8); break; }
        case 'frog': { m.position.set(a.cx, SURF + (sleep ? 0 : Math.max(0, Math.sin(t * 1.4) - 0.8) * 1.5), a.cz); m.rotation.y = 0.7; m.userData.sac.scale.setScalar(sleep ? 0.6 : 0.7 + Math.max(0, Math.sin(t * 4)) * 0.75); break; }
        case 'strider': { const k = Math.floor(t * 0.8), u = ease(clamp((t * 0.8 - k) * 2.5, 0, 1)), a0 = a.ang0 + k * 1.9, a1 = a0 + 1.9; m.position.set(a.cx + lerp(Math.cos(a0), Math.cos(a1), u) * 0.38, SURF + 0.47, a.cz + lerp(Math.sin(a0), Math.sin(a1), u) * 0.38); m.rotation.y = -a1; break; }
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

    // 天空、音符、彩紙、海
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
