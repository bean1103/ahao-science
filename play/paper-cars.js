/* 紙藝公路｜學生可以選的車（四季公路和夏季公路共用）。
   加一台新車：在 LIST 多放一筆，build 裡用 box／ball… 疊出車身（車頭朝 +z，寬約 1.6、長約 2.8、高 2.3 以內）。 */
(function(){
  'use strict';
  const RED = 0xe8553d, CREAM = 0xfff3dc, WHITE = 0xfffaf0, YELLOW = 0xffd23f, BLUE = 0x3d9be0, SEA = 0x4fc3d9, GREEN = 0x3f9f58,
        PINK = 0xf58fb0, WOOD = 0xa9713f, DARK = 0x3a3230, GLASS = 0x37536b, ORANGE = 0xf0702f;

  const LIST = [
    { id: 'jeep', name: '探險車', build(k){
      k.box(1.55, .62, 2.75, ORANGE, 0, .62, 0); k.box(1.6, .14, 2.78, CREAM, 0, .72, 0); k.box(1.36, .62, 1.55, WHITE, 0, 1.2, -.18);
      k.box(1.18, .4, .08, GLASS, 0, 1.2, .59); k.box(1.4, .38, 1.18, GLASS, 0, 1.2, -.18);
      k.box(1.08, .09, .96, WOOD, 0, 1.55, -.22); k.box(.72, .28, .56, 0xc48244, -.08, 1.72, -.2); k.box(.46, .2, .38, 0xe8b058, .05, 1.94, -.22);
      k.cyl(.03, .03, .6, DARK, .42, 1.85, -.52); k.cone(.22, .42, YELLOW, .64, 2.04, -.52, [0, 0, -Math.PI / 2]); k.lights(.66, 1.38);
    } },
    { id: 'ice', name: '剉冰車', build(k){
      k.box(1.6, .5, 2.8, SEA, 0, .6, 0); k.box(1.56, 1, 1.75, WHITE, 0, 1.32, -.5); k.box(1.5, .6, .8, SEA, 0, 1.1, .82); k.box(1.3, .42, .08, GLASS, 0, 1.2, 1.24);
      for(let i = 0; i < 6; i++) k.box(.28, .1, 2, i % 2 ? WHITE : RED, -.7 + i * .28, 1.88, -.5);
      for(const s of [-1, 1]) k.box(.06, .5, 1, GLASS, s * .79, 1.38, -.5);
      k.cyl(.5, .28, .28, BLUE, 0, 2.06, -.5); k.cone(.46, .62, WHITE, 0, 2.5, -.5); k.cone(.27, .36, PINK, 0, 2.65, -.5); k.ball(.1, RED, 0, 2.86, -.5); k.lights(.62, 1.42);
    } },
    { id: 'bus', name: '衝浪巴士', build(k){
      k.box(1.6, .62, 2.85, BLUE, 0, .7, 0); k.box(1.62, .1, 2.87, WHITE, 0, 1.03, 0); k.box(1.52, .68, 2.65, WHITE, 0, 1.38, -.04); k.box(1.56, .1, 2.72, BLUE, 0, 1.76, -.04);
      k.box(1.3, .42, .08, GLASS, 0, 1.4, 1.27); k.box(1.2, .36, .08, GLASS, 0, 1.4, -1.36);
      for(const s of [-1, 1]) for(let i = 0; i < 3; i++) k.box(.06, .38, .62, GLASS, s * .76, 1.4, -.82 + i * .78);
      for(const z of [-.8, .7]) k.box(1.3, .1, .1, WOOD, 0, 1.86, z);
      k.ball(1, YELLOW, -.3, 1.98, -.05, [.27, .07, 1.5]); k.box(.07, .05, 2.5, RED, -.3, 2.05, -.05); k.ball(1, PINK, .35, 1.98, -.05, [.25, .07, 1.35]); k.ball(.22, WHITE, 0, .82, 1.42, [1, 1, .3]); k.lights(.72, 1.45);
    } },
    { id: 'open', name: '敞篷車', build(k){
      k.box(1.6, .42, 2.9, YELLOW, 0, .58, 0); k.box(1.5, .24, 1.05, YELLOW, 0, .88, .85); k.box(1.5, .24, .5, YELLOW, 0, .88, -1.15); k.box(.34, .04, 2.92, WHITE, 0, 1.01, 0);
      k.box(1.3, .1, 1.15, DARK, 0, .82, -.28); k.box(1.4, .42, .07, 0x9fd6ea, 0, 1.14, .3, [-.35, 0, 0]);
      for(const s of [-.36, .36]){ k.box(.5, .2, .5, RED, s, .95, -.4); k.box(.5, .52, .16, RED, s, 1.18, -.72); }
      k.ring(.16, .03, DARK, -.36, 1.16, .12); k.box(1.5, .07, .32, RED, 0, 1.36, -1.3); for(const s of [-.5, .5]) k.box(.08, .36, .1, DARK, s, 1.16, -1.3);
      k.lights(.68, 1.46);
    } },
    { id: 'melon', name: '西瓜車', build(k){
      k.box(1.3, .3, 2.3, WOOD, 0, .5, 0); k.half(.92, GREEN, 1.06, [.92, .8, 1.52]); k.half(.86, WHITE, 1.09, [.92, .8, 1.52]); k.cyl(.78, .78, .1, RED, 0, 1.11, 0, [.93, 1, 1.58]);
      for(let i = 0; i < 9; i++){ const a = i * .698; k.ball(.055, DARK, Math.cos(a) * .48, 1.18, Math.sin(a) * .85, [.8, .6, 1.3]); }
      k.box(.5, .16, .5, CREAM, 0, 1.24, -.2); k.box(.5, .5, .12, CREAM, 0, 1.46, -.46); k.ring(.17, .03, DARK, 0, 1.42, .25);
      k.cyl(.035, .035, 1.2, WHITE, 0, 1.8, -.62); k.cone(.72, .36, SEA, 0, 2.42, -.62); k.cone(.4, .22, WHITE, 0, 2.53, -.62); k.lights(.62, 1.32);
    } },
    { id: 'whale', name: '鯨魚車', build(k){
      k.ball(1, 0x3f7fc0, 0, 1.08, .1, [.84, .68, 1.42]); k.ball(1, WHITE, 0, .86, .16, [.8, .5, 1.36]); k.box(1.1, .24, 2, DARK, 0, .46, 0);
      for(const s of [-1, 1]){ k.ball(.14, WHITE, s * .62, 1.24, .92); k.ball(.08, DARK, s * .67, 1.26, 1.02); k.box(.52, .08, .42, 0x2f6aa8, s * .92, .9, .1, [0, s * .4, s * -.35]); k.box(.62, .1, .44, 0x2f6aa8, s * .3, 1.78, -1.42, [0, s * -.5, s * .3]); }
      k.box(.26, .6, .3, 0x3f7fc0, 0, 1.45, -1.22, [-.35, 0, 0]); k.cyl(.05, .07, .42, SEA, 0, 1.95, .2);
      for(const [x, y] of [[0, 2.24], [-.2, 2.16], [.2, 2.16], [-.32, 2.02], [.32, 2.02]]) k.ball(.1, 0x9fe3f0, x, y, .2);
    } }
  ];

  // 把一台車疊進 body（車身）和 root（輪子）；回傳四個輪子，讓引擎轉動
  function build(id, api, root, body){
    const T = api.THREE, car = LIST.find(c => c.id === id) || LIST[0];
    const add = (geo, color, x, y, z, rot, scale, opts) => {
      const m = new T.Mesh(geo, api.paperMat(color, opts)); m.position.set(x, y, z);
      if(rot) m.rotation.set(rot[0], rot[1], rot[2]); if(scale) m.scale.set(scale[0], scale[1], scale[2]);
      m.material.color.set(color).convertSRGBToLinear(); // 兩條公路的車色才會一樣
      m.castShadow = true; body.add(m); return m;
    };
    const light = (x, y, z, c) => add(new T.BoxGeometry(.26, .18, .08), c, x, y, z, null, null, { emissive: c, emissiveIntensity: .4 });
    car.build({
      box: (w, h, d, c, x, y, z, rot) => add(new T.BoxGeometry(w, h, d), c, x, y, z, rot),
      cyl: (a, b, h, c, x, y, z, scale) => add(new T.CylinderGeometry(a, b, h, 16), c, x, y, z, null, scale),
      cone: (r, h, c, x, y, z, rot) => add(new T.ConeGeometry(r, h, 10), c, x, y, z, rot),
      ball: (r, c, x, y, z, scale) => add(new T.IcosahedronGeometry(r, 2), c, x, y, z, null, scale),
      half: (r, c, y, scale) => add(new T.SphereGeometry(r, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), c, 0, y, 0, null, scale),
      ring: (r, t, c, x, y, z) => add(new T.TorusGeometry(r, t, 6, 16), c, x, y, z, [.5, 0, 0]),
      lights: (y, z) => { for(const x of [-.5, .5]){ light(x, y, z, 0xffe680); light(x, y, -z, 0xff4d4d); } }
    });
    const tire = new T.CylinderGeometry(.36, .36, .24, 12).rotateZ(Math.PI / 2), hub = new T.CylinderGeometry(.16, .16, .27, 6).rotateZ(Math.PI / 2);
    return [[-.82, .85], [.82, .85], [-.82, -.85], [.82, -.85]].map(([x, z]) => {
      const w = new T.Group(); w.position.set(x, .36, z);
      const t = new T.Mesh(tire, api.paperMat(0x2a2a2a)); t.castShadow = true; w.add(t, new T.Mesh(hub, api.paperMat(YELLOW)));
      root.add(w); return w;
    });
  }

  // 選車畫面用的小圖：每台車拍一張，拍完就把臨時的畫布關掉
  function photos(api){
    const T = api.THREE, out = {}, r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(280, 200); r.outputEncoding = T.sRGBEncoding;
    const cam = new T.PerspectiveCamera(30, 1.4, .1, 50); cam.position.set(4.6, 3.5, 6); cam.lookAt(0, 1.12, 0);
    LIST.forEach(c => {
      const s = new T.Scene(), sun = new T.DirectionalLight(0xffffff, 1.0), g = new T.Group(); sun.position.set(3, 6, 5); s.add(new T.HemisphereLight(0xffffff, 0xb9d9c4, .62), sun, g);
      build(c.id, api, g, g); api.addPaperCutEdges(g, 24); r.render(s, cam); out[c.id] = r.domElement.toDataURL('image/png');
      g.traverse(o => { if(o.geometry) o.geometry.dispose(); });
    });
    r.dispose(); r.forceContextLoss(); return out;
  }

  window.PAPER_CARS = { LIST, build, photos, get: id => LIST.find(c => c.id === id) || LIST[0] };
})();
