// 3D 海底珊瑚礁群島（Three.js r160）：礁島、地標、橋、居民、海洋動物、冒險者、海底沙地與光束、氣泡、日夜燈光、運鏡、地面漫遊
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
  scene.background = new THREE.Color('#e3f4f3');
  scene.fog = new THREE.Fog('#e3f4f3', 150, 520);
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
  const skyU = { top: { value: new THREE.Color('#d8fbf6') }, hor: { value: new THREE.Color('#e3f4f3') } };
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(460, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.6 + 0.04, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, pow(h, 0.75)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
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

  /* ---------- 遠景：冒著氣泡的海底山 ---------- */
  const VOLC = new THREE.Vector3(-34, 0, -175);
  function bubbleTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = 'rgba(220,250,255,0.22)'; x.beginPath(); x.arc(32, 32, 27, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 3; x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.95)'; x.beginPath(); x.ellipse(22, 21, 7, 4, -0.7, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const bubTex = bubbleTex();
  const steams = [];
  function bubbles(g, x, y, z, n, size, rise) {      // 往上冒的氣泡
    if (MOBILE) n = Math.ceil(n / 2);
    for (let k = 0; k < n; k++) {
      const m = new THREE.SpriteMaterial({ map: bubTex, transparent: true, depthWrite: false, opacity: 0.8 });
      const sp2 = new THREE.Sprite(m); sp2.raycast = () => {}; g.add(sp2);
      steams.push({ sp: sp2, m, x, y, z, t: k / n, size: size * (0.5 + Math.random() * 0.7), rise, dx: (Math.random() - 0.5) * size * 2, dz: (Math.random() - 0.5) * size * 2 });
    }
  }

  function mountain(x, z, r0, H, seed) {
    const g = new THREE.Group(), r = rng(seed); g.position.set(x, SEA - 1, z);
    const geo = new THREE.CylinderGeometry(r0 * 0.12, r0, H, 18, 7), a = geo.attributes.position, col = [];
    const rock = new THREE.Color('#2d6473'), snow = new THREE.Color('#7fc0b4'), c = new THREE.Color();
    for (let k = 0; k < a.count; k++) {
      const u = a.getY(k) / H + 0.5, j = 1 + Math.sin(k * 12.9) * 0.05;
      a.setX(k, a.getX(k) * (0.55 + 0.45 * (1 - u) + 0.0) * j); a.setZ(k, a.getZ(k) * (0.55 + 0.45 * (1 - u)) * j);
      c.copy(rock).lerp(snow, clamp((u - 0.32 + Math.sin(k * 7.3) * 0.12) * 4, 0.12, 1)); col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 })); m.position.y = H / 2; g.add(m);
    scene.add(g); return g;
  }
  bubbles(mountain(VOLC.x, VOLC.z, 62, 44, 91), 0, 44, 0, 14, 4, 46);
  hiOnly.push(mountain(130, -140, 40, 27, 92), mountain(52, -205, 44, 32, 93));
  // 遠方山脈剪影
  const silMat = new THREE.MeshBasicMaterial({ color: '#9fb4c8', fog: false });
  const silhouettes = new THREE.Group(); scene.add(silhouettes);
  { const r = rng(17); for (let k = 0; k < 22; k++) { const a = (k / 22) * TAU + r() * 0.2, d = 190 + r() * 40; if (Math.abs(a - 4.5) < 0.35) continue; const h = 14 + r() * 26; const m = cone(10 + r() * 18, h, 5, silMat, Math.cos(a) * d, SEA + h / 2 - 1, Math.sin(a) * d); m.castShadow = false; m.receiveShadow = false; silhouettes.add(m); } }
  hiOnly.push(silhouettes);
  /* ---------- 海底沙地與水波光紋 ---------- */
  const seaGeo = new THREE.PlaneGeometry(560, 560, 80, 80);
  { const a = seaGeo.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), far = clamp((Math.hypot(x, y) - 45) / 80, 0, 1); a.setZ(i, (Math.sin(x * 0.11 + y * 0.05) + Math.cos(y * 0.13 - x * 0.04)) * (0.1 + far * 1.9)); } seaGeo.computeVertexNormals(); }
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#9cc4b4', flatShading: true, roughness: 1 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = SEA; sea.receiveShadow = true;
  scene.add(sea);
  // 光紋：畫一次的貼圖，慢慢移動
  function causticTex() {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), r = rng(33), P = [];
    for (let k = 0; k < 26; k++) P.push([r() * N, r() * N]);
    const im = x.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      let a = 1e9, b = 1e9;
      for (const p of P) { let dx = Math.abs(i - p[0]), dy = Math.abs(j - p[1]); if (dx > N / 2) dx = N - dx; if (dy > N / 2) dy = N - dy; const d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      const v = Math.pow(clamp(1 - (b - a) / 9, 0, 1), 2.4) * 255, q = (j * N + i) * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = 255; im.data[q + 3] = v;
    }
    x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  const cTex = causticTex(), cTex2 = cTex.clone(); cTex.repeat.set(24, 24); cTex2.repeat.set(2.6, 2.6);
  const cMat = new THREE.MeshBasicMaterial({ map: cTex, color: '#d8fff4', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending });
  const cMat2 = new THREE.MeshBasicMaterial({ map: cTex2, color: '#fff6d8', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
  const caustic = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), cMat); caustic.rotation.x = -Math.PI / 2; caustic.position.y = SEA + 0.42; caustic.raycast = () => {}; scene.add(caustic); hiOnly.push(caustic);
  /* ---------- 島的底座：礁岩、珊瑚邊、白沙（三層） ---------- */
  const TOP = ['#b8a27c', '#d8c79c', '#e9dcb6'];
  const CORAL = ['#ff6f61', '#ff9f43', '#f368a0', '#b06be0', '#ffd45e', '#4fd0b0'];
  function buildIsland(R, seed, lushSide) {
    const g = new THREE.Group(), r = rng(seed);
    g.add(cyl(R * 1.0, R * 1.14, 3.4, 13, M('#5a6f78'), 0, -1.55, 0));
    // 礁岩邊緣：石頭、腦珊瑚、管狀海綿
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * TAU + r() * 0.25, d = R * (1.03 + r() * 0.12), [x, z] = polar(a, d);
      if (k % 4 === 0) { for (let j = 0; j < 3; j++) { const h = 0.7 + r() * 0.8; g.add(cyl(0.17, 0.12, h, 7, M(CORAL[(k + j) % 6]), x + (r() - 0.5) * 0.6, SEA + h / 2, z + (r() - 0.5) * 0.6)); } }
      else { const b = ico(0.4 + r() * 0.35, M(k % 2 ? CORAL[Math.floor(r() * 6)] : '#6f8790'), x, SEA + 0.35, z, 1); b.scale.y = 0.8; b.rotation.y = r() * 3; g.add(b); }
    }
    for (let k = 0; k < 6; k++) { const [x, z] = polar(r() * 6.28, R * (1.3 + r() * 0.25)); const b = ico(0.25 + r() * 0.4, M(r() > 0.5 ? '#6f8790' : CORAL[k]), x, SEA + 0.2, z, 0); b.rotation.set(r(), r(), r()); g.add(b); }
    g.add(cyl(R, R * 1.02, 0.42, 28, M(TOP[0]), 0, 0.14, 0));
    g.add(cyl(R * 0.96, R * 1.0, 0.16, 28, M(TOP[1]), 0, 0.43, 0));
    g.add(cyl(R * 0.74, R * 0.76, 0.04, 26, M(TOP[2]), 0, SURF - 0.01, 0, false));
    const lightDisc = mesh(new THREE.CircleGeometry(R * 0.94, 28), cMat2, 0, SURF + 0.045, 0, false); lightDisc.rotation.x = -Math.PI / 2; lightDisc.raycast = () => {}; lightDisc.receiveShadow = false; g.add(lightDisc);
    // 海草、小珊瑚、貝殼、小石頭
    for (let k = 0; k < 24; k++) {
      const side = k < 12, [x, z] = polar(side ? lushSide + (r() - 0.5) * 1.5 : r() * 6.28, R * (0.8 + r() * 0.14)), h = 0.35 + r() * 0.55;
      const t = cone(0.05 + r() * 0.04, h, 4, M(['#3f9e6a', '#57b87a', '#2f8a7a'][k % 3]), x, SURF + h / 2, z); t.rotation.z = (r() - 0.5) * 0.45; g.add(t);
    }
    for (let k = 0; k < 12; k++) { const [x, z] = polar(r() * 6.28, R * (0.86 + r() * 0.09)); const b = ico(0.16 + r() * 0.22, M(CORAL[k % 6]), x, SURF + 0.08, z, 1); b.scale.y = 0.7; g.add(b); }
    for (let k = 0; k < 8; k++) { const [x, z] = polar(r() * 6.28, R * (0.84 + r() * 0.1)); const c = cone(0.1, 0.22, 7, M(k % 2 ? '#fff4e4' : '#ffc9b8'), x, SURF + 0.07, z); c.rotation.set(1.3, r() * 6, 0); g.add(c); }
    { const [x, z] = polar(lushSide + Math.PI + 0.3, R * 1.14); vent(g, x, SEA + 0.2, z, 0.5, r, 4); }
    return { g, r };
  }
  function vent(g, x, y, z, rad, r, n) {          // 冒氣泡的石圈
    g.add(cyl(rad, rad, 0.08, 14, glowMat('#59d6d0', 1.4, 0.35), x, y + 0.05, z, false));
    const c = Math.max(6, Math.round(rad * 9));
    for (let k = 0; k < c; k++) { const [dx, dz] = polar((k / c) * TAU, rad * 1.08); const st = ico(0.18 + r() * 0.12 + rad * 0.05, M(k % 3 ? '#6f8790' : '#8aa3aa'), x + dx, y + 0.08, z + dz); st.rotation.set(r() * 3, r() * 3, 0); g.add(st); }
    bubbles(g, x, y + 0.2, z, n, 0.32, 4.5);
  }

  /* ---------- 共用道具 ---------- */
  function path(g, R, facing, d0 = 0.58) {
    const s1 = M('#d9b98c'), s2 = M('#c9a273');
    const n = 26;
    for (let k = 0; k < n; k++) { const [x, z] = polar((k / n) * TAU, R * d0); const s = cyl(0.36, 0.38, 0.06, 7, k % 2 ? s1 : s2, x, SURF + 0.03, z); s.rotation.y = k; s.castShadow = false; g.add(s); }
    for (let d = R * (d0 + 0.05); d < R * 0.98; d += 0.52) { const [x, z] = polar(facing, d); const s = cyl(0.34, 0.36, 0.06, 7, s1, x, SURF + 0.03, z); s.castShadow = false; g.add(s); }
  }
  function fence(g, R, a0, a1) {
    const wood = M('#8a6440'), n = 7, rr = R * 0.88;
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
  function lanternRow(g, x, z, rot) {     // 會發光的海葵花台
    const q = grp(x, z, rot); q.add(box(1.9, 0.14, 0.7, M('#8aa3aa'), 0, 0.07, 0));
    [-0.65, 0, 0.65].forEach((px, k) => { q.add(cyl(0.16, 0.2, 0.3, 8, M('#7a5a8a'), px, 0.28, 0)); for (let j = 0; j < 7; j++) { const a = j * TAU / 7, t = cone(0.05, 0.36, 5, glowMat(['#ff8ab0', '#ffd45e', '#7fe8d8'][k], 1.8, 0.3), px + Math.cos(a) * 0.12, 0.58, Math.sin(a) * 0.12); t.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45); q.add(t); } });
    g.add(q);
  }
  function bench(g, x, z, rot) {
    const q = grp(x, z, rot), w = M('#9a6b3f');
    q.add(box(1, 0.08, 0.36, w, 0, 0.38, 0)); q.add(box(1, 0.3, 0.06, w, 0, 0.6, -0.16));
    q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), -0.42, 0.18, 0)); q.add(box(0.07, 0.36, 0.3, M('#4a4a56'), 0.42, 0.18, 0));
    g.add(q);
  }
  function crates(g, x, z) {
    const w = M('#b98a4f');
    g.add(box(0.5, 0.5, 0.5, w, x, SURF + 0.25, z)); g.add(box(0.4, 0.4, 0.4, M('#9a6b3f'), x + 0.46, SURF + 0.2, z + 0.1));
    const c = box(0.34, 0.34, 0.34, w, x + 0.05, SURF + 0.67, z); c.rotation.y = 0.5; g.add(c);
  }
  function signpost(g, x, z, rot, col) {
    const q = grp(x, z, rot);
    q.add(cyl(0.05, 0.05, 1.2, 6, M('#6b4a2f'), 0, 0.6, 0));
    q.add(box(0.9, 0.36, 0.06, M(col), 0, 1.0, 0.04)); q.add(sph(0.08, M('#fff4e4'), 0, 1.24, 0.04, 6, 5));
    g.add(q);
  }
  function lamp(g, x, z, withLight) {
    g.add(cyl(0.05, 0.07, 1.9, 6, M('#30323e'), x, SURF + 0.95, z));
    g.add(cone(0.22, 0.2, 6, M('#30323e'), x, SURF + 2.15, z));
    g.add(sph(0.16, glowMat('#ffe9a0', 2.4, 0.2), x, SURF + 1.98, z, 8, 6));
    if (withLight && pointLights.length < 4) { const pl = new THREE.PointLight('#ffd98a', 0, 16, 1.6); pl.position.set(x, SURF + 2.1, z); g.add(pl); pointLights.push(pl); }
  }
  function tree(g, x, z, s) {      // 樹枝狀珊瑚
    const q = grp(x, z, x * 1.7), col = M(CORAL[Math.abs(Math.round(x * 3 + z * 5)) % 4]), tip = M('#ffe9dc');
    const br = (p, dx, dz, len, w, d) => { const e = new THREE.Vector3(p.x + dx * len, p.y + len * 0.85, p.z + dz * len); q.add(beam(p, e, w, col)); if (!d) { q.add(sph(w * 1.35, tip, e.x, e.y, e.z, 6, 5)); return; } [-1, 1].forEach(k => br(e, dx * 0.6 + k * 0.42 * (d % 2 ? 1 : 0.2), dz * 0.6 + k * 0.42 * (d % 2 ? 0.2 : 1), len * 0.68, w * 0.72, d - 1)); };
    [0, 1, 2].forEach(k => { const a = k * TAU / 3; br(new THREE.Vector3(0, 0, 0), Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.85 * s, 0.12 * s, 2); });
    g.add(q);
  }
  function plum(g, x, z, s) {      // 扇形珊瑚：順著水流輕輕擺
    const q = grp(x, z, z), c = M('#e0569a'), c2 = M('#f490c0'); q.add(cyl(0.08 * s, 0.13 * s, 0.6 * s, 6, c, 0, 0.3 * s, 0));
    const fan = new THREE.Group(); fan.position.y = 0.5 * s; q.add(fan);
    for (let k = -4; k <= 4; k++) { const a = k * 0.28, L = (1.75 - Math.abs(k) * 0.09) * s; fan.add(beam(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.sin(a) * L, Math.cos(a) * L, 0), 0.045 * s, c)); }
    [0.65, 1.05, 1.45].forEach(r => { const t = mesh(new THREE.TorusGeometry(r * s, 0.035 * s, 4, 18, 2.24), c2, 0, 0, 0); t.rotation.z = Math.PI / 2 - 1.12; fan.add(t); });
    anims.push(t => { fan.rotation.x = Math.sin(t * 0.9 + x) * 0.1 * motion; });
    g.add(q); return q;
  }
  function sponges(g, x, z, n, r) {  // 管狀海綿叢
    for (let k = 0; k < n; k++) { const h = 0.8 + r() * 1.5, px = x + (r() - 0.5) * 1.6, pz = z + (r() - 0.5) * 1.6, w = 0.17 + r() * 0.1; g.add(cyl(w, w * 0.75, h, 9, M(['#ffb545', '#b06be0', '#ff8f6a'][k % 3]), px, SURF + h / 2, pz)); g.add(cyl(w * 0.62, w * 0.62, 0.03, 9, M('#4a2f4a'), px, SURF + h + 0.01, pz, false)); }
  }
  function kelp(g, x, z) {           // 海帶林：一節一節擺動
    const r = rng(Math.round(Math.abs(x * 31 + z * 17)) + 3), k1 = M('#3f8f4f'), k2 = M('#5fae5a'), all = [];
    for (let k = 0; k < 6; k++) {
      const [dx, dz] = polar(k * 1.05, 0.25 + r() * 0.55), st = []; let p = new THREE.Group(); p.position.set(x + dx, SURF, z + dz); g.add(p);
      for (let j = 0, n = 5 + Math.floor(r() * 3); j < n; j++) { p.add(cyl(0.035, 0.045, 0.62, 5, k1, 0, 0.31, 0)); const l = sph(0.2, j % 2 ? k1 : k2, (j % 2 ? 1 : -1) * 0.2, 0.36, 0, 6, 5); l.scale.set(1.3, 0.55, 0.22); l.rotation.z = j % 2 ? 0.6 : -0.6; p.add(l); const nx = new THREE.Group(); nx.position.y = 0.6; p.add(nx); st.push(p); p = nx; }
      all.push({ st, ph: r() * 6 });
    }
    anims.push(t => { if (motion) all.forEach(o => o.st.forEach((q, j) => { q.rotation.z = Math.sin(t * 0.9 + o.ph + j * 0.5) * 0.07; q.rotation.x = Math.cos(t * 0.7 + o.ph + j * 0.4) * 0.05; })); });
  }
  function chest(g, x, z, r) {      // 寶箱：蓋子一開一合，冒氣泡
    const q = grp(x, z, r() * 6.28), w = M('#9a6b3f'), m = M('#e8b84a', { metalness: 0.4, roughness: 0.4 }); g.add(q);
    q.add(box(1.1, 0.5, 0.7, w, 0, 0.27, 0)); [-0.4, 0.4].forEach(px => q.add(box(0.08, 0.53, 0.74, m, px, 0.27, 0)));
    for (let k = 0; k < 9; k++) q.add(sph(0.11, k % 3 ? glowMat('#ffd45e', 1.6, 0.35) : M('#fff4f0', { roughness: 0.2 }), -0.38 + (k % 5) * 0.19, 0.53, k < 5 ? 0.13 : -0.12, 7, 5));
    const lid = new THREE.Group(); lid.position.set(0, 0.52, -0.34); q.add(lid); const c = mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.1, 10, 1, false, 0, Math.PI), w, 0, 0, 0.34); c.rotation.z = Math.PI / 2; lid.add(c);
    anims.push(t => { lid.rotation.x = -0.75 - (motion ? Math.max(0, Math.sin(t * 0.7)) * 0.45 : 0.2); });
    bubbles(q, 0, 0.6, 0, 5, 0.24, 3.2);
  }
  function cottage(g, x, z, rot, wall, roof) {      // 海螺小屋
    const q = grp(x, z, rot);
    q.add(cyl(0.72, 0.85, 1.0, 12, M(wall), 0, 0.5, 0));
    for (let k = 0; k < 5; k++) { const t = mesh(new THREE.TorusGeometry(0.76 - k * 0.15, 0.2 - k * 0.025, 7, 16), M(k % 2 ? '#fff4e4' : roof), 0, 1.05 + k * 0.25, 0); t.rotation.x = Math.PI / 2; q.add(t); }
    q.add(cone(0.6, 1.3, 12, M(roof), 0, 1.6, 0)); q.add(cone(0.12, 0.4, 8, M('#fff4e4'), 0, 2.4, 0));
    const d = cyl(0.27, 0.27, 0.06, 14, M('#6b4a2f'), 0, 0.36, 0.8); d.rotation.x = Math.PI / 2; q.add(d);
    [-0.48, 0.48].forEach(px => { const w = cyl(0.14, 0.14, 0.06, 12, glowMat('#ffe08a', 2.2, 0.2), px, 0.68, 0.62); w.rotation.set(Math.PI / 2, 0, -px * 1.2); q.add(w); });
    g.add(q); return q;
  }
  function bubbleHouse(g, x, z, rot) {       // 透明泡泡屋
    const q = grp(x, z, rot);
    q.add(cyl(1.25, 1.35, 0.2, 18, M('#8aa3aa'), 0, 0.1, 0));
    const d = mesh(new THREE.SphereGeometry(1.2, 18, 10, 0, TAU, 0, Math.PI / 2), M('#bff4ff', { transparent: true, opacity: 0.3, roughness: 0.05, flatShading: false }), 0, 0.2, 0, false); q.add(d);
    [0.02, 0.6].forEach(y => { const t = mesh(new THREE.TorusGeometry(Math.sqrt(1.44 - y * y), 0.035, 5, 28), M('#ffffff'), 0, 0.2 + y, 0, false); t.rotation.x = Math.PI / 2; q.add(t); });
    q.add(box(0.7, 0.3, 0.4, M('#9a6b3f'), 0, 0.35, -0.3)); q.add(cyl(0.12, 0.16, 0.3, 8, M('#e4644f'), 0.12, 0.62, -0.3)); q.add(sph(0.14, glowMat('#ffe08a', 2.4, 0.6), -0.5, 0.85, 0.1, 8, 6));
    g.add(q); return q;
  }
  function bunting(g, x1, z1, x2, z2) {
    g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x1, SURF + 1.35, z1)); g.add(cyl(0.05, 0.05, 2.7, 6, M('#6b4a2f'), x2, SURF + 1.35, z2));
    const cols = ['#c2452d', '#ffd84a', '#1f7f9c', '#ff6f91', '#5a4fb0'];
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
    const aw = box(1.6, 0.08, 1.0, M(k ? '#1f7f9c' : '#c2452d'), 0, 1.52, -0.05); aw.rotation.x = -0.2; q.add(aw);
    for (let j = 0; j < 4; j++) q.add(sph(0.08, glowMat(['#ff6f91', '#ffd84a', '#7ad0ff', '#9bff8a'][j], 2.2, 0.2), -0.55 + j * 0.37, 1.4, 0.38, 6, 5));
    for (let j = 0; j < 4; j++) q.add(j % 2 ? cyl(0.06, 0.06, 0.2, 8, M(['#c4413a', '#1f3b4d'][j >> 1]), -0.45 + j * 0.3, 0.85, 0.05) : sph(0.1, M(['#ffd84a', '#ff9a5a'][j >> 1]), -0.45 + j * 0.3, 0.82, 0.05, 6, 5));
    g.add(q);
  }
  function dock(g, R, a) {         // 小平台＋觀光潛水艇
    const q = grp(...polar(a, R * 0.92), faceOut(a)); q.position.y = SURF - 0.15;
    for (let k = 0; k < 5; k++) q.add(box(1.2, 0.08, 0.36, M(k % 2 ? '#a8774a' : '#8a6440'), 0, 0, k * 0.4 + 0.2));
    [[-0.55, 0.4], [0.55, 0.4], [-0.55, 1.8], [0.55, 1.8]].forEach(([px, pz]) => q.add(cyl(0.07, 0.07, 1.8, 6, M('#5a3a22'), px, -0.6, pz)));
    const b = submarine(CORAL[Math.round(R + a * 3 + 12) % 5]); b.scale.setScalar(0.62); b.position.set(1.5, 0.6, 1.9); q.add(b);
    anims.push(t => { b.rotation.z = Math.sin(t * 1.1 + a) * 0.05 * motion; b.position.y = 0.6 + Math.sin(t * 0.9 + a) * 0.12 * motion; });
    g.add(q); return q;
  }
  function submarine(col) {
    const g = new THREE.Group(), c = M(col), gl = glowMat('#fff0a8', 2.2, 0.35);
    const h = sph(0.8, c, 0, 0, 0, 14, 10); h.scale.set(0.85, 0.85, 1.7); g.add(h); g.add(cyl(0.3, 0.36, 0.5, 10, c, 0, 0.8, 0.1)); g.add(cyl(0.05, 0.05, 0.6, 6, M('#30424c'), 0, 1.25, 0.1)); g.add(box(0.09, 0.09, 0.3, M('#30424c'), 0, 1.55, 0.22));
    [-1, 1].forEach(sg => [-0.5, 0.1, 0.7].forEach(z => { const w = cyl(0.17, 0.17, 0.06, 12, gl, sg * 0.66 * Math.sqrt(1 - z * z / 1.85), 0.08, z); w.rotation.z = Math.PI / 2; g.add(w); }));
    const p = new THREE.Group(); p.position.z = -1.45; [0, 1, 2].forEach(k => { const b = box(0.12, 0.8, 0.04, M('#ffd45e'), 0, 0, 0); b.rotation.z = k * Math.PI / 3; p.add(b); }); g.add(p); anims.push((t, dt) => { p.rotation.z += dt * 5 * motion; });
    return g;
  }

  /* ---------- 地標 ---------- */
  const towerPanels = {};
  let clockHands = [];
  function landTower() {       // 中央：細胞分裂燈塔
    const q = grp(0, 0, 0);
    q.add(cyl(2.6, 2.9, 0.35, 8, M('#71869a'), 0, 0.17, 0));
    q.add(cyl(2.2, 2.4, 0.25, 8, M('#b8cad8'), 0, 0.45, 0));
    q.add(cyl(1.35, 1.6, 5.8, 8, M('#f1e6d6'), 0, 3.4, 0));
    q.add(cyl(1.7, 1.7, 0.3, 8, M('#e4644f'), 0, 6.4, 0)); 
    C.islands.forEach(isl => {
      const P = PLACE.find(p => p.id === isl.id), a = Math.atan2(P.pos[2], P.pos[0]);
      const m = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 0.15, flatShading: true });
      const pn = box(0.7, 2.6, 0.12, m, Math.cos(a) * 1.48, 3.3, Math.sin(a) * 1.48); pn.rotation.y = faceOut(a); q.add(pn);
      towerPanels[isl.id] = m;
    });
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4 + Math.PI / 4, cx = Math.cos(a) * 1.12, cz = Math.sin(a) * 1.12;
      const face = new THREE.Group(); face.position.set(cx, 7.4, cz); face.rotation.y = faceOut(a);
      const disc = cyl(0.62, 0.62, 0.08, 20, M('#fffaf0'), 0, 0, 0); disc.rotation.x = Math.PI / 2; face.add(disc);
      const hh = box(0.06, 0.34, 0.04, M('#222'), 0, 0.15, 0.06), mh = box(0.04, 0.5, 0.04, M('#222'), 0, 0.23, 0.08);
      const hp = new THREE.Group(), mp = new THREE.Group(); hp.position.z = 0.02; mp.position.z = 0.02; hp.add(hh); mp.add(mh); face.add(hp, mp);
      clockHands.push({ hp, mp }); q.add(face);
    }
    q.add(box(2.2, 1.6, 2.2, M('#e8dccb'), 0, 7.4, 0));
    q.add(cone(1.95, 1.5, 8, M('#e4644f'), 0, 8.95, 0));
    // 塔頂：一個細胞慢慢變成兩個，再重新開始（細胞來自已存在的細胞）
    q.add(cyl(0.12, 0.2, 0.7, 8, M('#e8b84a', { metalness: 0.4, roughness: 0.4 }), 0, 9.7, 0));
    const skin = M('#ffd9c9', { transparent: true, opacity: 0.42, roughness: 0.1, flatShading: false }), nu = glowMat('#7a5fd0', 1.8, 0.45), mt = glowMat('#ff8a3c', 1.6, 0.35), cells = [-1, 1].map(sg => {
      const c = new THREE.Group(); c.position.y = 11.1; q.add(c); const b = mesh(new THREE.SphereGeometry(1, 20, 14), skin, 0, 0, 0, false); c.add(b); c.add(sph(0.36, nu, 0, 0, 0, 12, 10));
      [[0.5, 0.35, 0.3], [-0.4, -0.45, 0.35], [0.1, 0.5, -0.5], [-0.5, 0.2, -0.4]].forEach(([x, y, z], k) => { const m = sph(0.15, mt, x, y, z, 7, 5); m.scale.x = 1.8; m.rotation.z = k; c.add(m); }); return { c, sg };
    });
    anims.push(t => { const u = motion ? (t % 11) / 11 : 0.6, d = u < 0.2 ? 0 : u < 0.55 ? ease((u - 0.2) / 0.35) : u < 0.9 ? 1 : 1 - ease((u - 0.9) / 0.1); cells.forEach(({ c, sg }) => { c.position.x = sg * d * 0.98; c.scale.setScalar(lerp(1.22, 0.96, d)); c.rotation.y = t * 0.3 * motion; }); });
    return q;
  }
  function giantClam(g, x, z, rot) {        // 大硨磲：殼慢慢開合，裡面有一顆珍珠
    const q = grp(x, z, rot), sh = M('#efe3d0', { side: THREE.DoubleSide }), rib = M('#d8c3a5'); g.add(q);
    q.add(cyl(1.7, 1.95, 0.25, 12, M('#8aa3aa'), 0, 0.12, 0));
    const half = up => { const h = new THREE.Group(), m = mesh(new THREE.SphereGeometry(1.55, 18, 8, 0, TAU, 0, Math.PI / 2), sh, 0, 0, 1.1); m.scale.set(1, 0.5, 0.75); if (!up) m.rotation.x = Math.PI; h.add(m); for (let k = -3; k <= 3; k++) { const t = mesh(new THREE.TorusGeometry(1.17, 0.09, 5, 12, Math.PI * 0.5), rib, k * 0.17, 0, 1.1); t.rotation.set(0, -Math.PI / 2 + k * 0.26, 0); t.scale.y = up ? 0.68 : -0.68; h.add(t); } return h; };
    const lo = half(false); lo.position.set(0, 1.0, -1.1); q.add(lo); const hi = half(true); hi.position.set(0, 1.05, -1.1); q.add(hi);
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, b = sph(0.2, M(k % 2 ? '#5a6fd8' : '#8a5fd0'), Math.cos(a) * 1.3, 1.06, Math.sin(a) * 0.98, 7, 5); b.scale.y = 0.5; q.add(b); }
    q.add(cyl(1.2, 1.2, 0.05, 16, M('#a68ae0'), 0, 1.02, 0)).children.at(-1).scale.z = 0.75; q.add(sph(0.32, glowMat('#fff6ee', 1.6, 0.35), 0, 1.3, 0.1, 14, 10));
    anims.push(t => { hi.rotation.x = -0.72 - Math.sin(t * 0.5) * 0.14 * motion; }); bubbles(q, 0, 1.4, 0, 7, 0.32, 4);
    return q;
  }
  const hexR = (r, w, h, mat) => { const m = mesh(new THREE.TorusGeometry(r, w, 4, 6), mat, 0, 0, h || 0); m.rotation.z = Math.PI / 6; return m; };
  function landScope() {       // 2-1 虎克的大顯微鏡：載物臺上是軟木栓，旁邊是放大後的樣子
    const q = grp(0, 0, 0), brass = M('#d9a441', { metalness: 0.45, roughness: 0.35 }), dark = M('#3f7085'), cork = M('#b9854f'), cream = M('#fbf1dc');
    q.add(cyl(2.2, 2.4, 0.3, 14, M('#8aa3aa'), 0, 0.15, 0)); q.add(box(2.4, 0.4, 2.3, dark, -0.5, 0.5, 0));
    q.add(box(0.55, 5.0, 0.5, dark, -0.5, 3.1, -1.0)); q.add(box(0.5, 0.45, 1.3, dark, -0.5, 5.3, -0.5));
    q.add(box(2.1, 0.16, 1.7, dark, -0.5, 2.25, 0.15)); q.add(cyl(0.42, 0.42, 0.12, 12, glowMat('#fff2b0', 2.4, 0.9), -0.5, 0.78, 0.2)); q.add(cyl(0.4, 0.22, 1.2, 12, M('#fff6c8', { transparent: true, opacity: 0.35 }), -0.5, 1.5, 0.2));
    [[0, 0], [0.34, 0], [-0.34, 0], [0.17, 0.3], [-0.17, 0.3], [0.17, -0.3], [-0.17, -0.3]].forEach(([x, z]) => { const t = hexR(0.17, 0.045, 0, cork); t.position.set(-0.5 + x, 2.4, 0.2 + z); t.rotation.set(Math.PI / 2, 0, Math.PI / 6); q.add(t); });
    const tube = new THREE.Group(); tube.position.set(-0.5, 0, 0.2); q.add(tube);
    tube.add(cyl(0.4, 0.4, 2.6, 16, brass, 0, 5.4, 0)); tube.add(cyl(0.28, 0.36, 0.7, 14, M('#22343d'), 0, 7.0, 0)); tube.add(cyl(0.46, 0.46, 0.12, 16, M('#22343d'), 0, 5.9, 0)); tube.add(cyl(0.6, 0.5, 0.3, 14, dark, 0, 4.0, 0));
    tube.add(cyl(0.2, 0.13, 0.95, 10, brass, 0, 3.4, 0)); [-1, 1].forEach(sg => { const o = cyl(0.17, 0.12, 0.7, 10, brass, sg * 0.42, 3.6, 0); o.rotation.z = sg * 0.6; tube.add(o); });
    const knobs = [-1, 1].map(sg => { const k = cyl(0.36, 0.36, 0.2, 10, brass, -0.5 + sg * 0.42, 3.2, -1.0); k.rotation.z = Math.PI / 2; q.add(k); return k; });
    // 放大鏡中的軟木栓：一格一格的空房間
    const v = new THREE.Group(); v.position.set(1.45, 3.4, 1.1); v.rotation.y = -0.3; q.add(v); q.add(cyl(0.09, 0.12, 2.2, 8, dark, 1.45, 1.3, 1.05));
    const bd = cyl(1.2, 1.2, 0.08, 28, cream, 0, 0, 0); bd.rotation.x = Math.PI / 2; v.add(bd); v.add(mesh(new THREE.TorusGeometry(1.22, 0.1, 8, 32), brass, 0, 0, 0));
    [-1, 1].forEach(f => { for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) { const x = c * 0.46 + (r % 2 ? 0.23 : 0), y = r * 0.4; if (Math.hypot(x, y) > 0.96) continue; const t = hexR(0.25, 0.045, f * 0.07, cork); t.position.x = x; t.position.y = y; v.add(t); } });
    anims.push(t => { const d = Math.sin(t * 0.8) * 0.16 * motion; tube.position.y = d; knobs.forEach(k => { k.rotation.x = d * 6; }); });
    return q;
  }
  function landCells() {       // 2-2 透明細胞城：前面動物細胞、後面高的是植物細胞
    const q = grp(0, 0, 0), nuc = glowMat('#7a5fd0', 1.5, 0.3), mit = glowMat('#ff8a3c', 1.5, 0.25), chl = glowMat('#3fae4a', 1.2, 0.2), vac = M('#8fd0f0', { transparent: true, opacity: 0.55, roughness: 0.1 });
    q.add(cyl(2.6, 2.8, 0.3, 14, M('#8aa3aa'), 0, 0.15, 0)); const drift = [];
    const put = (g, m, x, y, z, k) => { m.position.set(x, y, z); g.add(m); drift.push({ m, y, k }); };
    const mito = () => { const m = mesh(new THREE.CapsuleGeometry(0.13, 0.26, 3, 8), mit, 0, 0, 0); m.rotation.z = 1.2; return m; };
    const A = new THREE.Group(); A.position.set(-0.25, 2.15, 1.35); q.add(A); q.add(cyl(0.6, 0.85, 0.6, 10, M('#6f8790'), -0.25, 0.55, 1.35));
    const sk = mesh(new THREE.SphereGeometry(1.35, 22, 16), M('#ffb6a0', { transparent: true, opacity: 0.32, roughness: 0.1, flatShading: false }), 0, 0, 0, false); A.add(sk);
    put(A, sph(0.46, nuc, 0, 0, 0, 14, 12), 0, 0.05, 0, 0); [[0.75, 0.3, 0.3], [-0.7, 0.4, 0.2], [0.2, -0.8, 0.4], [-0.35, -0.3, -0.75]].forEach((p, k) => put(A, mito(), ...p, k + 1)); [[-0.55, -0.6, 0.45], [0.45, 0.8, -0.2]].forEach((p, k) => put(A, sph(0.2, vac, 0, 0, 0, 10, 8), ...p, k + 5));
    const B = new THREE.Group(); B.position.set(0.15, 4.75, -1.15); q.add(B); q.add(box(2.0, 2.9, 1.7, M('#6f8790'), 0.15, 1.75, -1.15));
    B.add(mesh(new THREE.BoxGeometry(2.3, 3.0, 1.9), M('#b6e88a', { transparent: true, opacity: 0.26, roughness: 0.1 }), 0, 0, 0, false));
    const w = M('#4f9a3f'), X = 1.15, Y = 1.5, Z = 0.95, V = (x, y, z) => new THREE.Vector3(x, y, z);
    [-1, 1].forEach(a => [-1, 1].forEach(b => { B.add(beam(V(-X, a * Y, b * Z), V(X, a * Y, b * Z), 0.12, w), beam(V(a * X, -Y, b * Z), V(a * X, Y, b * Z), 0.12, w), beam(V(a * X, b * Y, -Z), V(a * X, b * Y, Z), 0.12, w)); [-1, 1].forEach(c => B.add(sph(0.15, w, a * X, b * Y, c * Z, 8, 6))); }));
    const bv = sph(0.75, vac, 0.12, -0.25, -0.05, 16, 12); bv.scale.set(0.95, 1.25, 0.85); B.add(bv);
    put(B, sph(0.36, nuc, 0, 0, 0, 14, 12), -0.55, 1.0, 0.35, 8); [[0.5, 1.12, 0.4], [-0.8, -0.2, 0.6], [0.3, -1.25, -0.4]].forEach((p, k) => put(B, mito(), ...p, k + 9));
    [[0.88, 0.45, 0.6], [-0.6, -0.95, 0.62], [0.7, -0.9, 0.62], [-0.85, 0.35, -0.55], [0.85, 0.2, -0.65]].forEach((p, k) => { const c = sph(0.24, chl, 0, 0, 0, 10, 8); c.scale.set(1.25, 0.7, 0.75); c.rotation.z = k; put(B, c, ...p, k + 12); });
    anims.push(t => drift.forEach(d => { d.m.position.y = d.y + Math.sin(t * 0.9 + d.k * 1.7) * 0.07 * motion; }));
    return q;
  }
  function landGate() {      // 2-3 細胞膜大門：水直接過、葡萄糖走通道、澱粉過不去
    const q = grp(0, 0, 0), hd = M('#e8954a'), tl = M('#f6d9a4'), pr = M('#7a5fc0'), blue = glowMat('#4fb4ff', 1.8, 0.6), sug = glowMat('#ffd045', 1.6, 0.45);
    q.add(cyl(2.7, 2.9, 0.3, 14, M('#8aa3aa'), 0, 0.15, 0)); const ch = [[-1.3, 1.9], [1.25, 3.3]], pts = [];
    for (let r = 0; r < 10; r++) for (let c = 0; c < 12; c++) { const x = -2.31 + c * 0.42, y = 0.65 + r * 0.44; if (ch.some(([a, b]) => Math.hypot(x - a, y - b) < 0.62) || Math.hypot(x / 2.6, (y - 0.6) / 4.7) > 1.02) continue; pts.push([x, y]); }
    const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), hd, pts.length * 2), tails = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 5), tl, pts.length), mx = new THREE.Matrix4(), rx = new THREE.Matrix4().makeRotationX(Math.PI / 2);
    pts.forEach(([x, y], k) => { heads.setMatrixAt(k * 2, mx.makeTranslation(x, y, 0.36)); heads.setMatrixAt(k * 2 + 1, mx.makeTranslation(x, y, -0.36)); tails.setMatrixAt(k, mx.makeTranslation(x, y, 0).multiply(rx)); });
    [heads, tails].forEach(m => { m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); q.add(m); });
    ch.forEach(([x, y]) => { const t = mesh(new THREE.TorusGeometry(0.42, 0.17, 8, 18), pr, x, y, 0.34); q.add(t); const t2 = t.clone(); t2.position.z = -0.34; q.add(t2); const c = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.7, 16, 1, true), M('#7a5fc0', { side: THREE.DoubleSide }), x, y, 0); c.rotation.x = Math.PI / 2; q.add(c); });
    const wat = []; for (let k = 0; k < (MOBILE ? 6 : 10); k++) { const w = sph(0.11, blue, 0, 0, 0, 7, 5); w.castShadow = false; q.add(w); wat.push(w); }
    const gl = [0, 1, 2, 3].map(() => { const h = cyl(0.17, 0.17, 0.12, 6, sug, 0, 0, 0); h.rotation.x = Math.PI / 2; h.castShadow = false; q.add(h); return h; });
    const st = new THREE.Group(); for (let k = 0; k < 6; k++) { const h = cyl(0.2, 0.2, 0.14, 6, sug, -0.85 + k * 0.34, (k % 2) * 0.16, 0); h.rotation.x = Math.PI / 2; st.add(h); } q.add(st);
    anims.push(t => { const T = t * motion;
      wat.forEach((w, k) => { const u = (T * 0.16 + k * 0.137) % 1, d = k % 2 ? 1 : -1; w.position.set(-1.9 + (k * 0.83) % 3.8, 0.9 + (k * 1.37) % 3.4 + Math.sin(T + k) * 0.1, d * (u * 4 - 2)); });
      gl.forEach((h, k) => { const u = (T * 0.13 + k * 0.5 + (k > 1 ? 0.25 : 0)) % 1, [x, y] = ch[k % 2]; h.position.set(x, y + Math.sin(u * Math.PI * 2) * 0.05, 2 - u * 4); });
      const b = Math.abs(Math.sin(T * 0.7)); st.position.set(0, 2.5 + Math.sin(T * 0.5) * 0.2, 0.75 + b * 1.1); st.rotation.z = Math.sin(T * 0.4) * 0.15; });
    return q;
  }
  function landSteps() {        // 2-4 五層階梯塔：細胞 → 組織 → 器官 → 器官系統 → 個體
    const q = grp(0, 0, 0), cols = ['#e4644f', '#f2ab3c', '#4fae74', '#3f8fc8', '#8a6fd0'], fl = M('#f2a08c', { roughness: 0.6 }), dk = M('#8a3f52'), org = M('#ff9a86', { roughness: 0.55 });
    q.add(cyl(2.8, 3.0, 0.3, 14, M('#8aa3aa'), 0, 0.15, 0)); const tops = [];
    cols.forEach((c, k) => { const h = 0.7 + k * 0.62, x = -2.04 + k * 1.02; q.add(box(0.98, h, 1.7, M(c), x, 0.3 + h / 2, 0)); q.add(box(1.0, 0.08, 1.74, M('#fff8ec'), x, 0.32 + h, 0)); [-1, 1].forEach(f => { const n = numberSprite(String(k + 1), c); n.position.set(x, 0.3 + h * 0.55, f * 0.98); q.add(n); }); const t = new THREE.Group(); t.position.set(x, 0.36 + h, 0); q.add(t); tops.push(t); });
    const cell = (g, x, y, z, s) => { const b = sph(0.28 * s, fl, x, y, z, 10, 8); b.scale.x = 1.5; g.add(b); g.add(sph(0.1 * s, dk, x, y + 0.2 * s, z, 7, 5)); };
    cell(tops[0], 0, 0.6, 0, 1.15);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cell(tops[1], 0, 0.25 + r * 0.3, -0.5 + c * 0.5 + (r % 2) * 0.12, 0.85);
    const stomach = (g, y, s) => { const a = sph(0.36 * s, org, 0, y, 0, 12, 10); a.scale.set(0.8, 1.05, 1.15); g.add(a); const b = sph(0.26 * s, org, 0, y - 0.28 * s, -0.32 * s, 10, 8); g.add(b); g.add(beam(new THREE.Vector3(0, y + 0.25 * s, 0.1 * s), new THREE.Vector3(0, y + 0.75 * s, 0.16 * s), 0.1 * s, org)); };
    stomach(tops[2], 0.75, 1.15);
    stomach(tops[3], 1.25, 0.8); for (let k = 0; k < 4; k++) { const t = mesh(new THREE.TorusGeometry(0.3 - k * 0.05, 0.075, 6, 16), k ? fl : dk, 0, 0.42, 0); t.rotation.y = Math.PI / 2; tops[3].add(t); } tops[3].add(cyl(0.06, 0.06, 0.4, 6, dk, 0, 0.1, 0));
    const p = person('#3f8fc8', '#ffd45e', 'hero'); p.scale.setScalar(1.05); p.rotation.y = 0; tops[4].add(p);
    const mk = sph(0.13, glowMat('#fff0a8', 2.4, 0.9), 0, 0, 0, 8, 6); mk.castShadow = false; q.add(mk);
    anims.push(t => { const T = t * motion; tops.slice(0, 4).forEach((g, k) => { g.rotation.y = T * 0.35 + k; }); const u = (T * 0.22) % 1 * 5, k = Math.min(4, Math.floor(u)), f = u - k; mk.position.set(-2.04 + k * 1.02 + (k < 4 ? f * 1.02 : 0), 2.2 + k * 0.62 + (k > 3 ? 0.4 : 0) + Math.sin(f * Math.PI) * 0.45, 0.4); });
    return q;
  }
  function numberSprite(txt, col) {
    const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
    x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(48, 48, 42, 0, 7); x.fill(); x.fillStyle = col; x.font = '800 62px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 48, 52);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sp3 = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); sp3.scale.set(0.5, 0.5, 1); return sp3;
  }

  /* ---------- 擺放 ---------- */
  const PLACE = [
    { id: 'center', R: 8.6, pos: [0, 0, 0], seed: 11 },
    { id: 'island-01', R: 6.4, pos: [-21, 0, -9], seed: 21 },
    { id: 'island-02', R: 6.4, pos: [21, 0, -9], seed: 22 },
    { id: 'island-03', R: 6.4, pos: [-16, 0, 17], seed: 23 },
    { id: 'island-04', R: 6.4, pos: [16, 0, 17], seed: 24 }
  ];
  const LAND = { center: landTower, 'island-01': landScope, 'island-02': landCells, 'island-03': landGate, 'island-04': landSteps };
  const LAND_ROT = { 'island-01': -0.95, 'island-02': 0.95, 'island-03': -0.6, 'island-04': 0.6 };   // 地標正面朝向：登島鏡頭和全景都看得到
  const LAND_R = { center: 2.9, 'island-01': 2.5, 'island-02': 2.8, 'island-03': 2.9, 'island-04': 3.0 };
  const PICKS = { center: ['shell'], 'island-01': ['shell', 'cork'], 'island-02': ['shell'], 'island-03': ['shell', 'kelp'], 'island-04': ['shell'] };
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
    const { g, r } = buildIsland(P.R, P.seed, lush);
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
      { const [fx, fz] = polar(-2.15, 5.4); giantClam(g, fx, fz, 0.5); obstacles.push({ x: fx, z: fz, r: 2.0 }); }
      bunting(g, ...polar(1.05, 7.6), ...polar(2.1, 7.6));
      chest(g, ...polar(3.0, 6.3), r); ob(3.0, 6.3, 0.6);
      lanternRow(g, ...polar(0.3, 6.6), faceOut(0.3) + Math.PI);
      lamp(g, ...polar(1.58, 6.2), true); lamp(g, ...polar(4.7, 4.4), true); lamp(g, ...polar(0.0, 7.0), false); lamp(g, ...polar(3.6, 7.0), false);
      plum(g, ...polar(2.35, 7.3), 1.0); ob(2.35, 7.3, 0.5); tree(g, ...polar(5.8, 7.0), 0.9); tree(g, ...polar(0.45, 7.6), 0.75);
      bench(g, ...polar(5.2, 6.4), faceOut(5.2) + Math.PI); 
      crates(g, ...polar(2.15, 7.2));
    }
    if (P.id === 'island-01') { plum(g, ...polar(facing + 1.1, P.R * 0.74), 1.0); ob(facing + 1.1, P.R * 0.74, 0.5); chest(g, ...polar(facing - 2.0, P.R * 0.7), r); ob(facing - 2.0, P.R * 0.66, 0.6); }
    if (P.id === 'island-02') { kelp(g, ...polar(facing + 1.15, P.R * 0.74)); ob(facing + 1.15, P.R * 0.74, 0.8); lanternRow(g, ...polar(facing - 2.0, P.R * 0.74), faceOut(facing - 2) + Math.PI);
      const [hx, hz] = polar(back + 1.05, P.R * 0.7); vent(g, hx, SURF, hz, 0.6, r, 5); ob(back + 1.05, P.R * 0.7, 1.0); }
    if (P.id === 'island-03') { bubbleHouse(g, ...polar(facing + 1.2, P.R * 0.72), faceOut(facing + 1.2) + Math.PI); ob(facing + 1.2, P.R * 0.72, 1.3);
      const [hx, hz] = polar(facing - 1.95, P.R * 0.66); vent(g, hx, SURF, hz, 0.7, r, 7); ob(facing - 1.95, P.R * 0.66, 0.9);
kelp(g, ...polar(back + 1.1, P.R * 0.78)); }
    if (P.id === 'island-04') { sponges(g, ...polar(facing + 1.2, P.R * 0.78), 8, r); bunting(g, ...polar(facing - 1.6, P.R * 0.8), ...polar(facing - 2.4, P.R * 0.8)); plum(g, ...polar(back + 1.2, P.R * 0.74), 0.85); ob(back + 1.2, P.R * 0.74, 0.5); }

    // 居民：課程導師站在地標前、島民繞著小路走；中央有島主嚮導、商人、路人
    const residents = isC ? [C.center.mentor, ...C.center.residents] : [isl.mentor, ...isl.residents];
    const PAL = [['#e07a5f', '#3d5a80'], ['#3d9970', '#d9792f'], ['#6a5acd', '#f2cc8f'], ['#c2416b', '#81b29a'], ['#1f7f9c', '#f2b134']];
    let walkerK = 0;
    residents.forEach((res, k) => {
      const role = res.role, col = PAL[(idx + k) % PAL.length];
      const p = person(col[0], role === 'mentor' || role === 'keeper' ? (isl ? isl.color : '#c2452d') : role === 'merchant' ? '#ff6f91' : col[1], role);
      Object.assign(p.userData, { resId: res.id, islandId: P.id });
      if (role === 'merchant') { const [x, z] = polar(1.57, 5.6); p.position.set(x, SURF, z); p.rotation.y = faceOut(1.57); walkers.push({ p, still: true, talk: 0, wave: 0 }); }
      else if (role === 'mentor' || role === 'keeper') {
        const a = isC ? Math.PI / 2 : facing, d = isC ? 3.6 : Math.max(LAND_R[P.id], 2.2) + 0.9;
        const [x, z] = polar(a + (isC ? 0 : 0.35), d); p.position.set(x, SURF, z); p.rotation.y = faceOut(a); p.scale.setScalar(1.12);
        const badge = emojiSprite(isC ? '🏛️' : '🎓', 0.5); badge.position.set(0, 2.05, 0); p.add(badge);
        walkers.push({ p, still: true, talk: 0, wave: 0, mentor: true });
      } else {
        walkers.push({ p, rad: P.R * (isC ? 0.58 : 0.58), dirn: walkerK % 2 ? -1 : 1, ph: r() * 6.28, spd: 0.14 + r() * 0.06, talk: 0, wave: 0, rest: walkerK % 2 === 1 });
        walkerK++;
      }
      g.add(p); peopleGroups.push(p);
    });
    // 撿得到的東西（貝殼在岸邊）
    (PICKS[P.id] || []).forEach((it, k) => {
      const a = (isC ? 5.0 : back + 0.5) + k * 2.2, d = it === 'shell' ? P.R * 0.86 : P.R * 0.45;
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
    const hm = M(hatCol); g.add(cyl(0.34, 0.36, 0.12, 14, hm, 0, 0.88, 0));
    g.add(mesh(new THREE.SphereGeometry(0.4, 14, 10), M('#d8fbff', { transparent: true, opacity: 0.24, roughness: 0.05, flatShading: false }), 0, 1.16, 0, false));
    const band = mesh(new THREE.TorusGeometry(0.4, 0.035, 5, 20), hm, 0, 1.16, 0); band.rotation.y = Math.PI / 2; g.add(band);
    if (role === 'keeper' || role === 'mentor') { g.add(cyl(0.2, 0.24, 0.16, 10, hm, 0, 1.6, 0)); g.add(sph(0.08, glowMat('#fff0a8', 2.2, 0.8), 0, 1.72, 0, 7, 5)); }
    else { const c = sph(0.13, hm, 0, 1.56, 0, 8, 6); c.scale.y = 0.6; g.add(c); }
    if (acc === 'cap') g.add(box(0.46, 0.06, 0.3, hm, 0, 1.42, 0.24)); if (acc === 'scarf') g.add(box(0.14, 0.36, 0.05, hm, 0.12, 0.66, 0.29));
    if (role !== 'courier') { [-0.1, 0.1].forEach(px => g.add(cyl(0.09, 0.09, 0.46, 8, M('#ffd45e'), px, 0.62, -0.32))); }
    [-0.12, 0.12].forEach(px => g.add(box(0.17, 0.06, 0.36, hm, px, 0.05, 0.12)));
    if (acc === 'lamp') { g.add(sph(0.12, glowMat('#7fffd8', 2.4, 1.0), 0, 1.75, 0, 8, 6)); }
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

  /* ---------- 橋（拱形木橋，可以走） ---------- */
  const bridges = [];
  function bridge(a, b) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const q = new THREE.Group(), len = va.distanceTo(vb);
    q.position.copy(va.clone().add(vb).multiplyScalar(0.5)); q.lookAt(vb);
    const w1 = M('#a8774a'), w2 = M('#8a6440'), slats = Math.floor(len / 0.5);
    const archY = z => Math.sin((z / len + 0.5) * Math.PI) * 1.1;
    for (let k = 0; k < slats; k++) { const z = -len / 2 + (k + 0.5) * (len / slats); q.add(box(1.7, 0.12, 0.44, k % 2 ? w1 : w2, 0, archY(z), z)); }
    [-0.85, 0.85].forEach(x => {
      for (let k = 0; k <= 8; k++) { const z = -len / 2 + k * len / 8; q.add(box(0.08, 0.6, 0.08, M('#6b4a2f'), x, archY(z) + 0.3, z)); if (k < 8) { const z2 = z + len / 16; const rl = box(0.06, 0.06, len / 8 + 0.05, M('#6b4a2f'), x, archY(z2) + 0.6, z2); rl.rotation.x = -Math.atan2(archY(z + len / 8) - archY(z), len / 8); q.add(rl); } }
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(-len / 2) + 0.75, -len / 2, 8, 6));
      q.add(sph(0.14, glowMat('#ffe9a0', 2.2, 0.15), x, archY(len / 2) + 0.75, len / 2, 8, 6));
    });
    q.add(cyl(0.18, 0.25, 2.2, 6, M('#5a5054'), 0, -0.5, 0));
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
  const EYE_W = M('#ffffff'), EYE_K = M('#1b2329');
  const eyes = (g, x, y, z, r) => [-1, 1].forEach(sg => { g.add(sph(r, EYE_W, sg * x, y, z, 7, 6)); g.add(sph(r * 0.55, EYE_K, sg * x * 1.12, y, z + r * 0.62, 6, 5)); });
  const hitBall = (g, r, y = 0) => g.add(sph(r, new THREE.MeshBasicMaterial({ visible: false }), 0, y, 0, 6, 4));
  function fish(body, stripe, n, s) {          // 頭朝 +z
    const g = new THREE.Group(), b = sph(0.24, M(body), 0, 0, 0, 12, 9); b.scale.set(0.55, 0.9, 1.5); g.add(b);
    for (let k = 0; k < n; k++) { const z = 0.2 - k * (0.42 / Math.max(1, n - 1)), r = 0.245 * Math.sqrt(1 - z * z / 0.14 * 0.95) + 0.012; const t = cyl(r, r, 0.05, 12, M(stripe), 0, 0, z, false); t.rotation.x = Math.PI / 2; t.scale.set(0.56, 1, 0.92); g.add(t); }
    const tail = new THREE.Group(); tail.position.z = -0.33; const f = cone(0.17, 0.26, 4, M(body), 0, 0, -0.1); f.rotation.x = Math.PI / 2; f.scale.x = 0.25; tail.add(f); g.add(tail); g.userData.tail = tail;
    const top = cone(0.1, 0.2, 4, M(body), 0, 0.24, -0.02); top.scale.x = 0.25; g.add(top); eyes(g, 0.1, 0.05, 0.26, 0.04); g.scale.setScalar(s); return g;
  }
  function clownPair() {             // 小丑魚和海葵
    const g = new THREE.Group(), kids = []; g.add(cyl(0.3, 0.38, 0.28, 10, M('#8a5a9a'), 0, 0.14, 0));
    for (let k = 0; k < 16; k++) { const a = k * 2.4, d = 0.07 + (k % 4) * 0.075, c = cyl(0.035, 0.045, 0.42, 5, M(k % 2 ? '#ff9fc0' : '#ffc4d6'), Math.cos(a) * d, 0.46, Math.sin(a) * d); c.rotation.set(Math.sin(a) * d * 1.6, 0, -Math.cos(a) * d * 1.6); g.add(c); g.add(sph(0.05, M('#fff0b8'), Math.cos(a) * d * 1.8, 0.68, Math.sin(a) * d * 1.8, 5, 4)); }
    for (let k = 0; k < 2; k++) { const f = fish('#ff7a2e', '#ffffff', 3, k ? 0.85 : 1.15); g.add(f); kids.push(f); } g.userData.kids = kids; hitBall(g, 0.95, 0.6); return g;
  }
  function octopus() {
    const g = new THREE.Group(), c = M('#c86ad0'), c2 = M('#e8a4ec'), head = new THREE.Group(); head.position.y = 0.72; g.add(head); const h = sph(0.42, c, 0, 0.12, -0.04, 14, 11); h.scale.set(1, 1.2, 1); head.add(h); eyes(head, 0.17, 0.0, 0.34, 0.09); g.userData.head = head; const legs = [];
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + 0.39, l = new THREE.Group(); l.position.set(Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2); l.rotation.y = -a; const V = (x, y) => new THREE.Vector3(x, y, 0), P = [V(0, 0.05), V(0.32, -0.18), V(0.6, -0.36), V(0.88, -0.3)]; for (let j = 0; j < 3; j++) { l.add(beam(P[j], P[j + 1], 0.11 - j * 0.025, c)); l.add(sph(0.1 - j * 0.022, j % 2 ? c : c2, P[j + 1].x, P[j + 1].y, 0, 7, 5)); } g.add(l); legs.push(l); }
    g.userData.legs = legs; hitBall(g, 0.75, 0.6); return g;
  }
  function crab() {
    const g = new THREE.Group(), c = M('#e2503c'), b = sph(0.27, c, 0, 0.24, 0, 10, 8); b.scale.set(1.35, 0.65, 1); g.add(b);
    [-1, 1].forEach(sg => { g.add(cyl(0.02, 0.02, 0.16, 5, c, sg * 0.1, 0.45, 0.15)); g.add(sph(0.05, EYE_K, sg * 0.1, 0.54, 0.15, 6, 5)); for (let k = 0; k < 3; k++) { const l = cyl(0.03, 0.025, 0.34, 5, c, sg * 0.4, 0.14, -0.14 + k * 0.13); l.rotation.z = sg * 0.9; g.add(l); } g.add(beam(new THREE.Vector3(sg * 0.28, 0.26, 0.14), new THREE.Vector3(sg * 0.46, 0.34, 0.34), 0.045, c)); const w = sph(0.13, c, sg * 0.5, 0.38, 0.42, 8, 6); w.scale.set(0.8, 0.7, 1.2); g.add(w); });
    hitBall(g, 0.55, 0.25); return g;
  }
  function puffer() {
    const g = new THREE.Group(), c = M('#f2c84a'), b = sph(0.32, c, 0, 0, 0, 14, 11); g.add(b); const w = sph(0.29, M('#fff6e0'), 0, -0.07, 0.02, 12, 9); g.add(w);
    for (let k = 0; k < 26; k++) { const y = 0.95 - k * 0.07, a = k * 2.4, r = Math.sqrt(Math.max(0, 1 - y * y)), d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); const s2 = cone(0.028, 0.13, 4, M('#d99a2a'), d.x * 0.36, d.y * 0.36, d.z * 0.36); s2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.add(s2); }
    eyes(g, 0.15, 0.1, 0.25, 0.07); const t = cone(0.12, 0.2, 4, c, 0, 0, -0.38); t.rotation.x = Math.PI / 2; t.scale.x = 0.3; g.add(t); hitBall(g, 0.55); return g;
  }
  function starfish() {
    const g = new THREE.Group(), c = M('#ff8a4a'); g.add(sph(0.18, c, 0, 0.08, 0, 9, 6)).children.at(-1).scale.y = 0.55;
    for (let k = 0; k < 5; k++) { const a = k * TAU / 5, l = cone(0.15, 0.52, 6, c, Math.cos(a) * 0.32, 0.07, Math.sin(a) * 0.32); l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); l.scale.z = 0.6; g.add(l); [0.16, 0.3, 0.42].forEach(d => g.add(sph(0.03, M('#ffe0b0'), Math.cos(a) * d, 0.16 - d * 0.12, Math.sin(a) * d, 5, 4))); }
    hitBall(g, 0.6, 0.1); return g;
  }
  function shrimp() {
    const g = new THREE.Group(), c = M('#ff9a80'), w = M('#ffe2d6');
    for (let k = 0; k < 6; k++) g.add(sph(0.12 - k * 0.012, k % 2 ? w : c, 0, 0.2 + Math.sin(k * 0.55) * 0.1, 0.18 - k * 0.1, 8, 6)); g.add(cone(0.05, 0.2, 5, c, 0, 0.26, 0.34)).children.at(-1).rotation.x = Math.PI / 2; eyes(g, 0.07, 0.3, 0.22, 0.03);
    [-1, 1].forEach(sg => { g.add(beam(new THREE.Vector3(sg * 0.05, 0.28, 0.28), new THREE.Vector3(sg * 0.24, 0.55, 0.62), 0.012, c)); for (let k = 0; k < 3; k++) g.add(cyl(0.012, 0.012, 0.16, 4, c, sg * 0.07, 0.08, 0.14 - k * 0.12)); }); const t = cone(0.1, 0.16, 4, c, 0, 0.18, -0.46); t.rotation.x = Math.PI / 2; t.scale.z = 0.3; g.add(t); hitBall(g, 0.5, 0.2); return g;
  }
  function seaTurtle() {
    const g = new THREE.Group(), c = M('#8fc06a'), sh = mesh(new THREE.SphereGeometry(0.55, 12, 7, 0, TAU, 0, Math.PI / 2), M('#4f8a55'), 0, 0, 0); sh.scale.set(0.9, 0.6, 1.15); g.add(sh); const u = cyl(0.5, 0.42, 0.12, 12, M('#e6d9a0'), 0, -0.04, 0); u.scale.z = 1.2; g.add(u);
    [[0, 0.1], [0.24, 0.3], [-0.24, 0.3], [0.24, -0.14], [-0.24, -0.14], [0, -0.38]].forEach(([x, z]) => { const p = cyl(0.12, 0.15, 0.05, 6, M('#6fae6a'), x, 0.31 - Math.hypot(x, z) * 0.18, z); g.add(p); }); g.add(sph(0.18, c, 0, 0.05, 0.78, 10, 8)); eyes(g, 0.12, 0.1, 0.88, 0.035);
    const fl = [[-1, 0.32, 1], [1, 0.32, 1], [-1, -0.45, 0.6], [1, -0.45, 0.6]].map(([sg, z, k]) => { const p = new THREE.Group(); p.position.set(sg * 0.4, -0.02, z); const f = sph(0.3 * k, c, sg * 0.32 * k, 0, -0.08, 8, 6); f.scale.set(1.35, 0.18, 0.55); f.rotation.y = sg * 0.4; p.add(f); g.add(p); return { p, sg }; }); g.userData.fl = fl; hitBall(g, 0.9); return g;
  }
  function dolphin() {
    const g = new THREE.Group(), c = M('#6f9fc4'), w = M('#e6f1f7'), b = sph(0.5, c, 0, 0, 0, 14, 10); b.scale.set(0.8, 0.85, 2.3); g.add(b); const be = sph(0.42, w, 0, -0.12, 0.1, 12, 9); be.scale.set(0.78, 0.8, 2.1); g.add(be);
    const sn = cyl(0.1, 0.17, 0.5, 9, c, 0, -0.06, 1.3); sn.rotation.x = Math.PI / 2; g.add(sn); const df = cone(0.2, 0.45, 5, c, 0, 0.55, -0.1); df.rotation.x = -0.5; df.scale.x = 0.3; g.add(df); eyes(g, 0.3, 0.08, 0.86, 0.045);
    [-1, 1].forEach(sg => { const f = sph(0.26, c, sg * 0.45, -0.2, 0.35, 7, 5); f.scale.set(1.3, 0.2, 0.6); f.rotation.set(0, sg * 0.6, -sg * 0.5); g.add(f); }); const t = new THREE.Group(); t.position.z = -1.05; [-1, 1].forEach(sg => { const f = sph(0.28, c, sg * 0.24, 0, -0.2, 7, 5); f.scale.set(1.3, 0.2, 0.6); f.rotation.y = -sg * 0.6; t.add(f); }); g.add(t); g.userData.tail = t; hitBall(g, 1.3); return g;
  }
  function whale() {
    const g = new THREE.Group(), c = M('#3f6f94'), w = M('#dfeaf0'), b = sph(2.4, c, 0, 0, 0, 18, 13); b.scale.set(0.95, 0.85, 1.9); g.add(b); const be = sph(2.2, w, 0, -0.42, 0.4, 16, 12); be.scale.set(0.9, 0.78, 1.75); g.add(be); eyes(g, 1.72, -0.1, 2.9, 0.18);
    [-1, 1].forEach(sg => { const f = sph(1.0, c, sg * 2.2, -1.0, 1.0, 9, 6); f.scale.set(1.4, 0.18, 0.6); f.rotation.set(0, sg * 0.6, -sg * 0.45); g.add(f); }); const t = new THREE.Group(); t.position.z = -4.2; const s2 = cone(1.0, 2.6, 10, c, 0, 0, 0.2); s2.rotation.x = -Math.PI / 2; t.add(s2); [-1, 1].forEach(sg => { const f = sph(1.0, c, sg * 0.95, 0, -1.2, 9, 6); f.scale.set(1.35, 0.16, 0.6); f.rotation.y = -sg * 0.6; t.add(f); }); g.add(t); g.userData.tail = t; return g;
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
    ['clownfish', 'island-01', -2.75, 0.62], ['clownfish', 'center', 3.6 - CF, 0.76],
    ['crab', 'island-02', -2.1, 0.55], ['crab', 'center', 0.35 - CF, 0.66],
    ['shrimp', 'island-03', Math.PI + 0.35, 0.62], ['shrimp', 'island-01', Math.PI + 0.65, 0.55],
    ['starfish', 'center', 2.55 - CF, 0.56], ['starfish', 'island-04', Math.PI + 0.3, 0.64], ['starfish', 'island-02', Math.PI + 0.35, 0.62],
    ['octopus', 'island-04', -1.8, 0.74], ['octopus', 'island-01', -0.8, 0.76],
    ['puffer', 'island-03', -1.95, 0.66], ['puffer', 'island-02', -0.85, 0.74],
    ['turtle', 'center', 1.2 - CF, 0.5], ['turtle', 'island-04', Math.PI, 0.9]
  ];
  const seenKind = {};
  ANIM_SPOTS.forEach(([kind, host, a, d], k) => {
    if (MOBILE) { seenKind[kind] = (seenKind[kind] || 0) + 1; if (seenKind[kind] > 1 && k % 2) return; }   // 手機減量
    const [cx, cz] = spot(host, a, d);
    let m, spec = { cx, cz, ang0: Math.random() * 6.28 };
    if (kind === 'clownfish') { m = clownPair(); spec.zy = 1.4; }
    else if (kind === 'crab') m = crab();
    else if (kind === 'shrimp') { m = shrimp(); spec.ang0 = 1; }
    else if (kind === 'starfish') m = starfish();
    else if (kind === 'octopus') { m = octopus(); spec.zy = 1.7; }
    else if (kind === 'puffer') m = puffer();
    else if (kind === 'turtle') m = seaTurtle();
    m.position.set(cx, SURF, cz);
    addAnimal(kind, m, host, spec);
  });
  // 斑馬魚群繞著群島游；海豚和鯨魚在遠一點的地方（夜晚也會繼續游）
  const flocks = MOBILE ? 2 : 3;
  for (let f = 0; f < flocks; f++) {
    const g = new THREE.Group(), birds = [], n = MOBILE ? 6 : 9;
    for (let k = 0; k < n; k++) { const b = fish(['#7fa8ff', '#ffd45e', '#8fe0d0'][f], ['#24408f', '#d9792f', '#1f7f8c'][f], 3, 1.0); b.position.set(((k * 7) % 5 - 2) * 0.7, ((k * 5) % 4 - 1.5) * 0.5, -k * 0.5 + 2); g.add(b); birds.push(b); }
    hitBall(g, 2.0);
    addAnimal('zebrafish', g, 'sky', { flock: true, birds, rad: 12.5 + f * 9, y: 6.5 + f * 1.8, spd: 0.11 - f * 0.02, dir: f % 2 ? 1 : -1, night: 'swim', ph: f * 2.1 });
  }
  addAnimal('dolphin', dolphin(), 'sky', { night: 'swim', spd: 0.2, ph: 0.6, zy: 1.2 }); if (!MOBILE) addAnimal('dolphin', dolphin(), 'sky', { night: 'swim', spd: 0.2, ph: 0.3, zy: 1.2 });
  addAnimal('whale', whale(), 'sky', { night: 'swim', spd: 0.05, ph: 2.0, zy: 3 });
  /* ---------- 海裡：陽光光束、開場大氣泡、上升氣泡、巡航潛水艇、發光浮游生物 ---------- */
  const rayMat = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); const v = x.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(255,255,255,0.95)'); v.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = v; x.fillRect(0, 0, 64, 128); x.globalCompositeOperation = 'destination-out'; [6, 22, 41, 55].forEach((p, k) => { x.fillStyle = `rgba(0,0,0,${0.35 + k * 0.12})`; x.fillRect(p, 0, 5 + k * 2, 128); }); const t = new THREE.CanvasTexture(c); return new THREE.MeshBasicMaterial({ map: t, color: '#e8fff2', transparent: true, opacity: 0.1, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); })();
  const rays = [], cr = rng(7);
  for (let k = 0; k < (MOBILE ? 5 : 9); k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.6 + cr() * 1.5, 5 + cr() * 4, 58, 12, 1, true), rayMat), a = k * 0.7 + cr() * 0.4, d = 12 + cr() * 34; m.position.set(Math.cos(a) * d + 8, 27, Math.sin(a) * d - 14); m.rotation.z = 0.24; m.raycast = () => {}; scene.add(m); rays.push({ m, ph: k * 1.7 }); }
  hiOnly.push(...rays.map(o => o.m));
  const cineClouds = [];
  for (let k = 0; k < 46; k++) { const a = -Math.PI + (k / 46) * 1.5 - 0.2, d = 90 + cr() * 90, m = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubTex, transparent: true, depthWrite: false, fog: false })); m.scale.setScalar(3 + cr() * 9); m.raycast = () => {}; m.position.set(Math.sin(a) * d, 30 + cr() * 80, Math.cos(a) * d); cineClouds.push(m); scene.add(m); }
  const RN = MOBILE ? 200 : 420, snowGeo = new THREE.BufferGeometry(), snowArr = new Float32Array(RN * 3), snowV = [];
  for (let k = 0; k < RN; k++) { snowArr.set([(Math.random() - 0.5) * 90, Math.random() * 34, (Math.random() - 0.5) * 90], k * 3); snowV.push(0.5 + Math.random() * 1.4); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr, 3));
  const snowMat = new THREE.PointsMaterial({ color: '#ffffff', map: bubTex, size: 0.34, transparent: true, opacity: 0.75, depthWrite: false });
  const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  const boats = [];
  for (let k = 0; k < 2; k++) { const g = submarine(k ? '#ffb545' : '#e4644f'); g.scale.setScalar(1.5); scene.add(g); boats.push({ g, rad: 36 + k * 9, y: 5 + k * 3, ph: k * 2.6 + 0.6, spd: 0.045 - k * 0.01 }); }
  const FF = 90, ffGeo = new THREE.BufferGeometry(), ffPos = new Float32Array(FF * 3), ffSeed = [];
  const ffHosts = ['island-01', 'center', 'island-02', 'island-03', 'island-04'];
  for (let k = 0; k < FF; k++) {
    const n = worldNodes[ffHosts[k % 5]], a = Math.random() * 6.28, d = Math.random() * n.R * 0.85;
    ffSeed.push({ x: n.pos.x + Math.cos(a) * d, y: 1 + Math.random() * 2.4, z: n.pos.z + Math.sin(a) * d, ph: Math.random() * 6.28 });
  }
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({ color: '#7fffe0', size: 0.24, transparent: true, opacity: 0, depthWrite: false });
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
  let bgHex = '#e3f4f3';
  function setHour(h) {
    curHour = h;
    const n = nightFactor(h), w = warmFactor(h); curN = n;
    sun.intensity = lerp(1.25, 0.7, n);
    sun.color.set('#fffbe8').lerp(duskC, w).lerp(nightC, n);
    hemi.intensity = lerp(1.15, 0.95, n);
    hemi.color.set('#e2fbf6').lerp(new THREE.Color('#ffc99a'), w * 0.6).lerp(new THREE.Color('#8e98d8'), n);
    hemi.groundColor.set('#8fa79a').lerp(new THREE.Color('#38456a'), n);
    const ang = clamp((h - 6) / 12, 0, 1) * Math.PI;
    const spv = new THREE.Vector3(Math.cos(ang) * -50, Math.max(Math.sin(ang) * 42 + 8, 20), 26);
    const hn = h < 6 ? h + 24 : h, ang2 = clamp((hn - 18) / 12, 0, 1) * Math.PI;
    const mpv = new THREE.Vector3(Math.cos(ang2) * -50, Math.max(Math.sin(ang2) * 42 + 8, 20), 26);
    sun.position.copy(n > 0.5 ? mpv : spv);
    sunBall.position.copy(spv).multiplyScalar(6.5); moonBall.position.copy(mpv).multiplyScalar(6.5);
    sunHalo.position.copy(sunBall.position); moonHalo.position.copy(moonBall.position);
    sunBall.visible = sunHalo.visible = n < 0.8 && h >= 5.5 && h <= 19; moonBall.visible = moonHalo.visible = n > 0.3;
    starMat.opacity = clamp((n - 0.3) * 0.7, 0, 0.45);
    rayMat.opacity = 0.11 * (1 - n) * (1 - w * 0.3); rayMat.color.set('#e8fff2').lerp(new THREE.Color('#ffc99a'), w * 0.8);
    cMat.opacity = lerp(0.2, 0.05, n); cMat2.opacity = lerp(0.13, 0.03, n);
    sea.material.color.set('#9cc4b4').lerp(new THREE.Color('#c08fa6'), w * 0.6).lerp(new THREE.Color('#4f7690'), n);
    glowMats.forEach(o => { o.m.emissiveIntensity = Math.max(o.base, o.max * n); });
    pointLights.forEach(p => { p.intensity = 3 * n; });
    ffMat.opacity = clamp((n - 0.3) * 1.5, 0, 0.95);
    PLACE.forEach(P => { const m = towerPanels[P.id]; if (m) m.emissiveIntensity = m.userData.done ? 1.9 : 0.12 + n * 0.25; });
    applyFog();
    clockHands.forEach(c => { c.hp.rotation.z = -((h % 12) / 12) * TAU; c.mp.rotation.z = -((h % 1)) * TAU; });
  }
  function applyFog() {
    cA.set(bgHex).lerp(new THREE.Color('#1c86a6').lerp(new THREE.Color('#b0647e'), warmFactor(curHour) * 0.75), 0.72 * (1 - curN)).lerp(new THREE.Color('#0a2440'), curN * 0.75);     // 底色加上海水的顏色
    scene.background.copy(cA); scene.fog.color.copy(cA);
    skyU.hor.value.copy(cA);
    const w = warmFactor(curHour);
    skyU.top.value.set('#d2fbf2').lerp(new THREE.Color('#ffc7a0'), w * 0.75).lerp(new THREE.Color('#123a5c'), curN);
    silMat.color.copy(cA).lerp(new THREE.Color('#1f5f74'), 0.45);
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
    if (k < 0.3) { const u = ease(k / 0.3); R = lerp(240, 95, u); H = lerp(140, 40, u); }        // 穿過大氣泡往下潛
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

    if (walking) { scene.fog.near = 14; scene.fog.far = 120; } else { const d = camera.position.distanceTo(controls.target); scene.fog.near = d * 0.7 + 4; scene.fog.far = d * 1.7 + 80; }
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

    // 動物（夜晚休息：停下來、冒 💤；魚群、海豚、鯨魚繼續游）
    animals.forEach(a => {
      const m = a.m, sleep = night && !a.night;
      if (a.night === 'hide') { m.visible = !night; if (night) return; }
      a.zz.visible = sleep && !a.flock;
      const t = sleep ? 0 : tm * (a.spd || 0.5) + a.ph;
      if (sleep && a.slept) return;
      a.slept = sleep;
      switch (a.kind) {
        case 'clownfish': { m.position.set(a.cx, SURF, a.cz); m.userData.kids.forEach((f, k) => { const b = t * 1.4 * (k ? -1 : 1) + k * 2, r = 0.62 + k * 0.18; f.position.set(Math.cos(b) * r, 0.75 + k * 0.25 + Math.sin(t * 2 + k) * 0.1, Math.sin(b) * r); f.rotation.y = k ? -b + Math.PI : -b; f.userData.tail.rotation.y = Math.sin(tm * 9 + k) * 0.5; }); break; }
        case 'crab': { const x = Math.sin(t * 0.9) * 1.0; m.position.set(a.cx + Math.cos(a.ang0) * x, SURF + (sleep ? 0 : Math.abs(Math.sin(t * 9)) * 0.04), a.cz - Math.sin(a.ang0) * x); m.rotation.y = a.ang0; break; }
        case 'shrimp': { const ang = t * 0.5 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 0.8, SURF + (sleep ? 0 : Math.max(0, Math.sin(t * 3)) * 0.35 * (motion ? 1 : 0)), a.cz + Math.sin(ang) * 0.8); m.rotation.y = -ang; break; }
        case 'starfish': { m.position.set(a.cx, SURF + 0.03, a.cz); m.rotation.y = t * 0.08; break; }
        case 'octopus': { m.position.set(a.cx, SURF + 0.02, a.cz); m.rotation.y = 0.4 + Math.sin(t * 0.4) * 0.5; m.userData.head.scale.y = 1 + Math.sin(t * 2) * 0.05; m.userData.legs.forEach((l, k) => { l.rotation.z = Math.sin(t * 2 + k * 0.9) * 0.13; }); break; }
        case 'puffer': { m.position.set(a.cx + Math.sin(t * 0.5) * 0.7, SURF + 1.15 + Math.sin(t * 1.3) * 0.18, a.cz + Math.cos(t * 0.4) * 0.5); m.rotation.y = Math.sin(t * 0.4) * 0.8 + 0.3; m.scale.setScalar(1 + (sleep ? 0 : Math.max(0, Math.sin(t * 0.8)) * 0.45)); break; }
        case 'turtle': { const ang = t * 0.28 + a.ang0; m.position.set(a.cx + Math.cos(ang) * 1.7, SURF + 2.9 + Math.sin(t * 0.8) * 0.3, a.cz + Math.sin(ang) * 1.7); m.rotation.set(0, -ang, 0); m.userData.fl.forEach((f, k) => { f.p.rotation.z = f.sg * Math.sin(t * 2.2 + (k > 1 ? 1.2 : 0)) * 0.5; }); break; }
        case 'dolphin': case 'whale': {
          const W = a.kind === 'whale', at = u => W ? [Math.cos(u) * 58, 13 + Math.sin(u * 3) * 1.5, Math.sin(u) * 20 - 48] : [Math.cos(u) * 31, 7.5 + Math.sin(u * 5) * 2.2, Math.sin(u) * 11 - 24 + a.ph * 4];
          const p0 = at(t), p1 = at(t + 0.02); m.position.set(...p0); m.lookAt(wv.set(...p1)); m.userData.tail.rotation.x = Math.sin(tm * (W ? 0.9 : 5)) * 0.35; break; }
        case 'zebrafish': {
          const tt = tm * a.spd * a.dir + a.ph; m.position.set(Math.cos(tt) * a.rad, a.y + Math.sin(tt * 3) * 0.7, Math.sin(tt) * a.rad + 2);
          m.rotation.y = -tt + (a.dir > 0 ? 0 : Math.PI);
          a.birds.forEach((b, k) => { b.userData.tail.rotation.y = Math.sin(tm * 9 + k) * 0.55; b.position.x += Math.sin(tm * 0.8 + k) * 0.002 * motion; });
          break;
        }
      }
    });

    // 撿得到的東西：上下浮動
    pickups.forEach(o => { if (o.s.visible) { o.s.position.y = o.base + Math.sin(tm * 2.4 + o.ph) * 0.12; o.ring.material.opacity = 0.5 + Math.sin(time * 3 + o.ph) * 0.3; } });
    if ((frames & 63) === 0) hooks.syncPickups && hooks.syncPickups();

    // 光束、光紋、潛水艇、氣泡
    rays.forEach(o => { o.m.rotation.z = 0.24 + Math.sin(tm * 0.25 + o.ph) * 0.05; });
    cTex.offset.set(tm * 0.012, tm * 0.008); cTex2.offset.set(-tm * 0.014, tm * 0.01);
    boats.forEach(b => { const t = tm * b.spd + b.ph; b.g.position.set(Math.cos(t) * b.rad, b.y + Math.sin(tm * 0.6 + b.ph) * 0.4, Math.sin(t) * b.rad * 0.7 - 8); b.g.rotation.y = Math.atan2(-Math.sin(t) * b.rad, Math.cos(t) * b.rad * 0.7); });
    steams.forEach((o, k) => {
      o.t += dt * 0.2 * motion; if (o.t > 1) o.t -= 1;
      const u = o.t; o.sp.visible = !low || k % 2 === 0;
      o.sp.position.set(o.x + o.dx * 0.5 + Math.sin(u * 9 + k) * o.size * 0.5, o.y + u * o.rise, o.z + o.dz * 0.5); o.sp.scale.setScalar(o.size * (0.55 + u * 0.7));
      o.m.opacity = Math.min(1, (1 - u) * 4, u * 8) * 0.85;
    });
    snow.visible = motion > 0;
    if (motion) {
      const a = snowGeo.attributes.position.array, n = low ? Math.floor(RN / 3) : RN;
      for (let k = 0; k < n; k++) { const i = k * 3; a[i + 1] += snowV[k] * dt; a[i] += Math.sin(time * 0.8 + k) * dt * 0.5; if (a[i + 1] > 34) a[i + 1] = SEA; }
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
