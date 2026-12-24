/**
 * room3d/walk.js｜走進去看的寫實版房間
 * 開場：從院子穿過城門走進工坊；之後一站一站走、可以拖曳轉頭
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const T = global.THREE;
  const Kit = SH.Kit;
  const RK = SH.RealKit;
  const PI = Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const near = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const SERIF = '"Noto Serif TC","Songti TC","PMingLiU",serif';
  const EYE = 1.6;

  class Walk {
    /** hooks：onCaption(標題, 說明, 站|null)、onEnter(實驗台)、onSay(文字)、onStar(數量)、onTour(是否導覽中)
     *  合院大廳另外用到 onVeil(畫面轉場)、onExit(回街區) */
    constructor(stage, hooks) {
      Object.assign(this, { stage, hooks, stations: [], stars: [], time: 0, paused: false, cleared: new Set(), keys: {}, yaw: 0, pitch: 0, at: -1, shake: 0 });
      const r = (this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }));
      r.shadowMap.enabled = true;
      r.shadowMap.type = T.PCFSoftShadowMap;
      r.shadowMap.autoUpdate = false; // 只在東西移動時重算陰影，手機才省電
      r.toneMapping = T.ACESFilmicToneMapping;
      r.toneMappingExposure = 1.15;
      stage.prepend(r.domElement);
      this.canvas = r.domElement;
      this.scene = new T.Scene();
      this.scene.fog = new T.Fog(0xb9cfdd, 26, 75);
      this.cam = new T.PerspectiveCamera(60, 1, 0.1, 140);
      this.cam.rotation.order = "YXZ";
      this.pos = new T.Vector3(0, EYE, 20);

      const tex = SH.makeTextures();
      RK.init(tex);
      const chip = tex.wood.map.clone();
      chip.repeat.set(0.3, 0.3);
      this.fx = new SH.Fx(this.scene, new T.MeshStandardMaterial({ map: chip, roughness: 0.85 }));
      this.fx.puff.material.opacity = 0.32;
      this.fx.limit = { w: 10, d: 14 };
      this._light();
      this.world = new T.Group();
      this.scene.add(this.world);
      this._bind();
      new ResizeObserver(() => this.resize()).observe(stage);
      this.resize();
      this._loop = this._loop.bind(this);
      global.requestAnimationFrame(this._loop);
    }

    /** 換到另一間房：theme 是這一章的主題（見 walk-rooms.js） */
    load(room, theme, quick, from) {
      this.fx.clear();
      this.fx._after = null;
      this.world.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.userData.sign) { o.material.map.dispose(); o.material.dispose(); } });
      this.world.clear();
      Object.assign(this, { room, theme, chapter: theme.plaque || room.title.split("｜")[1], count: room.stations.length, stars: [], glide: null, tour: null, at: -1, entering: null, lighting: null, toLight: null });
      this.court = theme.court ? SH.Court : null; // 合院大廳：天井的蓋法和走法在 court.js
      this.cleared = new Set(room.stations.filter((s) => (s.ids ? s.done === s.ids.length : SH.Progress.isDone(s.expId))).map((s) => s.expId));
      this.renderer.toneMappingExposure = theme.light || 1.15;
      if (this.court) this.court.build(this);
      else {
        this._buildHouse();
        this._buildStations();
        this._grass();
      }
      this.hooks.onStar(this.cleared.size, this.count);
      this.startTour(from);
      if (quick) this.skipTour();
    }
    /** 整間都通關後，陶甕、木桶和凳子就可以隨手打碎（會自己拼回來） */
    get freeBreak() { return this.cleared.size === this.count; }

    _light() {
      const cv = document.createElement("canvas");
      cv.width = 4; cv.height = 256;
      const g = cv.getContext("2d");
      const grd = g.createLinearGradient(0, 0, 0, 256);
      [[0, "#4f86b8"], [0.3, "#86b1d0"], [0.47, "#c9dbe2"], [0.5, "#dcdccb"], [0.53, "#5d4c33"], [1, "#2e2417"]].forEach(([k, c]) => grd.addColorStop(k, c));
      g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
      const t = new T.CanvasTexture(cv);
      t.colorSpace = T.SRGBColorSpace;
      const sky = new T.Mesh(new T.SphereGeometry(100, 24, 24), new T.MeshBasicMaterial({ map: t, side: T.BackSide, fog: false }));
      this.scene.add(sky);
      // 用同一片天空當環境光，金屬才有反光
      const env = new T.Scene();
      env.add(new T.Mesh(sky.geometry, sky.material));
      const lamp = new T.Mesh(new T.SphereGeometry(9, 12, 12), new T.MeshBasicMaterial({ color: new T.Color(14, 11, 7) }));
      lamp.position.set(-45, 60, 40);
      env.add(lamp);
      const pm = new T.PMREMGenerator(this.renderer);
      this.scene.environment = pm.fromScene(env, 0.02, 0.1, 200).texture;
      pm.dispose();
      this.scene.add(new T.HemisphereLight(0xcfe2ef, 0xb08e62, 0.95));
      const sun = (this.sun = new T.DirectionalLight(0xffe2b4, 4.2));
      sun.position.set(-9, 17, 13);
      sun.target.position.set(0, 0, 3);
      sun.castShadow = true;
      sun.shadow.mapSize.setScalar(2048);
      Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -17, near: 1, far: 50 });
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.03;
      this.scene.add(sun, sun.target);
    }

    _sign(w, h, px, draw, x, y, z, ry, glow) {
      const cv = document.createElement("canvas");
      cv.width = px; cv.height = Math.round((px * h) / w);
      draw(cv.getContext("2d"), cv.width, cv.height);
      const map = new T.CanvasTexture(cv);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 8;
      const m = new T.Mesh(new T.PlaneGeometry(w, h), glow ? new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false }) : new T.MeshStandardMaterial({ map, transparent: true, roughness: 0.75 }));
      m.position.set(x, y, z);
      m.rotation.y = ry || 0;
      m.receiveShadow = !glow;
      m.userData.sign = true;
      this.world.add(m);
      return m;
    }

    _buildHouse() {
      const theme = this.theme;
      const W = Object.assign({}, RK.W, { red: `lacquer:${theme.lacquer}` });
      const wall = theme.wall;
      const P = [];
      const box = (s, p, m, r) => P.push(["box", s, p, m, r ? { r } : undefined]);
      const put = (name, o, x, y, z, ry) => {
        const m = new T.Matrix4().makeRotationY(ry || 0).scale(new T.Vector3().setScalar((o && o.k) || 1)).setPosition(x, y, z);
        RK.def(name, o).forEach((p) => { const q = p.slice(); q[4] = p[4]; q[5] = m; P.push(q); });
      };

      // 地面：院子是泥地，工坊是石板
      box([70, 0.2, 60], [0, -0.13, 10], "dirt");
      box([10.4, 0.1, 14.4], [0, -0.05, 0], "stone:#e8e0d0");
      box([2.8, 0.1, 13], [0, -0.055, 13.5], "stone:#d8cdb8");

      // 工坊左右牆：石基、夯土、木柱、木格窗
      const H = 4.1;
      [-1, 1].forEach((s) => {
        const x = s * 5.2;
        box([0.5, 0.55, 14.6], [x, 0.27, 0], "brick:#cfcfca");
        const zs = [-4.2, -0.4, 3.4];
        let z0 = -7.2;
        zs.concat([99]).forEach((z) => {
          const z1 = z === 99 ? 7.2 : z - 0.95;
          box([0.4, H - 0.55, z1 - z0], [x, 0.55 + (H - 0.55) / 2, (z0 + z1) / 2], wall);
          z0 = z + 0.95;
        });
        zs.forEach((z) => {
          box([0.4, 1.2, 1.9], [x, 1.15, z], wall);
          box([0.4, 0.75, 1.9], [x, H - 0.375, z], wall);
          box([0.5, 0.12, 2.06], [x, 1.78, z], W.dark); box([0.5, 0.12, 2.06], [x, 3.33, z], W.dark);
          [-1, 1].forEach((k) => box([0.5, 1.6, 0.12], [x, 2.55, z + k * 0.95], W.dark));
          for (let i = -3; i <= 3; i += 1) box([0.06, 1.5, 0.06], [x, 2.55, z + i * 0.24], W.red);
          if (theme.panes) for (let i = 0; i < 3; i += 1) { const c = theme.panes[i]; box([0.03, 1.5, 0.6], [x + s * 0.12, 2.55, z - 0.6 + i * 0.6], `glow:${c}`); box([1.5, 0.01, 0.5], [s * 2.6, 0.02, z - 0.55 + i * 0.6], `beam:${c}`, [0, s * 0.35, 0]); }
          [2.15, 2.95].forEach((y) => box([0.07, 0.06, 1.8], [x, y, z], W.red));
        });
        [-6.9, -2.3, 1.5, 5.3].forEach((z) => {
          box([0.3, H + 0.1, 0.3], [s * 4.88, H / 2, z], W.dark);
          box([0.42, 0.22, 0.42], [s * 4.88, 0.11, z], "stone:#b9b4a8");
          box([0.16, 0.16, 1.1], [s * 4.45, 3.62, z], W.mid, [0, PI / 2, s * 0.8]);
        });
        box([0.34, 0.3, 14.5], [s * 4.9, H + 0.1, 0], W.dark);
        box([0.62, 0.12, 14.8], [x, H + 0.3, 0], "plain:#5a5a55");
      });
      // 屋架：陽光從樑木之間灑下來
      [-6.9, -2.3, 1.5, 5.3].forEach((z) => box([10.2, 0.32, 0.26], [0, H + 0.36, z], W.dark));
      [-3, 0, 3].forEach((x) => box([0.18, 0.2, 14.2], [x, H + 0.6, 0], W.mid));
      if (theme.boards) for (let z = -6.75; z < 7; z += 0.92) box([10.3, 0.05, 0.74], [0, H + 0.82, z + 0.3], W.mid);
      for (let z = -6.4; z < 6.6; z += 0.92) box([10.3, 0.09, 0.13], [0, H + 0.74, z], W.mid);

      // 後牆：大黑板
      box([10.8, 0.6, 0.55], [0, 0.3, -7.3], "brick:#cfcfca");
      box([10.8, H + 0.5, 0.45], [0, (H + 0.5) / 2 + 0.3, -7.32], wall);
      box([5.4, 2.0, 0.12], [0, 2.05, -7.02], W.dark);
      box([5.1, 1.72, 0.06], [0, 2.05, -6.95], "plain:#24362d");
      box([5.2, 0.07, 0.22], [0, 1.03, -6.88], W.mid);
      box([2.5, 0.72, 0.12], [0, 3.62, -7.0], W.dark);

      // 城門：磚牆、垛口、紅門、門洞
      const fz = 7.75;
      [-1, 1].forEach((s) => {
        box([7.6, 4.6, 1.3], [s * 5.2, 2.3, fz], "brick");
        box([7.7, 0.5, 1.45], [s * 5.2, 0.25, fz], "stone:#a39d90");
        box([0.26, 3.2, 1.5], [s * 1.38, 1.6, fz], W.dark);
        for (let i = 0; i < 6; i += 1) box([0.8, 0.62, 0.42], [s * (0.72 + i * 1.32), 5.22, fz + 0.44], "brick");
        [0.35, -0.35].forEach((k) => box([0.12, 3, 0.16], [s * 1.2, 1.5, fz + k], W.mid));
      });
      box([3.1, 1.45, 1.3], [0, 3.92, fz], "brick");
      box([3.3, 0.3, 1.56], [0, 3.25, fz], W.dark);
      box([18, 0.16, 1.5], [0, 4.72, fz], "stone:#a39d90");
      box([3.0, 0.92, 0.12], [0, 4.0, fz + 0.72], W.dark, [0.08, 0, 0]);
      for (let i = 0; i < 4; i += 1) P.push(["cyl", [0.14, 0.2, 0.14], [-1.05 + i * 0.7, 3.25, fz + 0.85], "metal:#d8a042", { r: [PI / 2, 0, 0] }]);
      put("roof", { len: 9.6, run: 1.7, rise: 1.05 }, 0, 6.6, fz - 0.4, 0);
      box([8.2, 1.5, 0.12], [0, 5.9, fz - 0.2], W.red);
      [-4, -2, 0, 2, 4].forEach((x) => box([0.22, 1.7, 0.22], [x, 5.85, fz - 0.05], W.dark));

      // 院子四周：夯土牆、茅草棚、遠方城樓
      [-1, 1].forEach((s) => {
        box([0.9, 3.0, 22], [s * 9.4, 1.5, 18.6], "earth");
        for (let i = 0; i < 8; i += 1) box([0.94, 0.5, 1.5], [s * 9.4, 3.2, 9.3 + i * 2.6], "earth");
        put("roof", { len: 4.4, run: 1.7, rise: 1 }, s * 7, 2.5, 13.2, PI / 2);
        for (let i = 0; i < 12; i += 1) box([0.12, 2.5, 0.12], [s * 5.75, 1.25, 11.1 + i * 0.38], W.red);
        [0.5, 1.6].forEach((y) => box([0.18, 0.12, 4.4], [s * 5.72, y, 13.2], W.dark));
        box([2.4, 2.6, 4.2], [s * 7.05, 1.3, 13.2], "earth:#e6d2b4");
        put("jar", { c: "#6b4630" }, s * 4.9, 0, 9.4); put("jar", { c: "#8a6a48" }, s * 4.25, 0, 9.1); put("barrel", {}, s * 5.6, 0, 9.4);
      });
      box([60, 4, 1], [0, 2, -16], "brick:#c9c4b4"); put("roof", { len: 7, run: 2, rise: 1.3 }, -9, 6, -17); box([6, 3, 3], [-9, 4.6, -17], W.red);

      // 這一章的主題擺設：[組件, x, z, 轉向, 選項]
      theme.props.forEach(([name, x, z, ry, o]) => put(name, o, x, 0, z, ry));

      this.static = RK.mesh(P);
      this.static.userData = {};
      this.world.add(this.static);
      [[-1.9, 3.35, 5.3], [1.9, 3.35, 5.3], [-1.9, 3.35, -2.3], [1.9, 3.35, -2.3], [-2.0, 3.1, 8.9], [2.0, 3.1, 8.9]].forEach(([x, y, z]) => { const l = RK.mesh(RK.def("lantern")); l.position.set(x, y, z); this.world.add(l); });

      // 兩扇紅門
      this.doors = [-1, 1].map((s) => {
        const g = RK.mesh(RK.def("gateLeaf", { w: 1.22, h: 2.95, c: W.red }));
        g.position.set(s * 1.24, 0, fz + 0.52);
        g.rotation.y = s > 0 ? PI : 0;
        this.world.add(g);
        return { g, base: g.rotation.y, dir: s };
      });

      // 牆角與桌腳的陰影，讓東西「踩在地上」
      [[-4.9, 0, 1.6, 17], [4.9, 0, 1.6, 17], [0, -6.9, 14, 1.8]].forEach((a) => this._shade(this.world, a[0], a[1], a[2], a[3]));

      // 匾額、黑板、布條
      const chapter = this.chapter;
      const plaque = (text, bg) => (c, w, h) => {
        c.fillStyle = bg; c.fillRect(0, 0, w, h);
        c.strokeStyle = "#c99a45"; c.lineWidth = h * 0.035; c.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14);
        c.fillStyle = "#e9cf94"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${h * 0.62}px ${SERIF}`; c.fillText(text, w / 2, h * 0.52, w * 0.86);
      };
      this._sign(2.8, 0.74, 896, plaque(chapter, "#2a1a12"), 0, 4.0, fz + 0.8).rotation.x = 0.08;
      this._sign(2.34, 0.58, 768, plaque(theme.name, theme.sign || "#1f4436"), 0, 3.62, -6.93);
      this._sign(5.0, 1.64, 1280, (c, w, h) => {
        c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#eee9d8";
        c.font = `900 ${h * 0.25}px ${SERIF}`; c.fillText(this.room.title.replace("｜", " "), w / 2, h * 0.24, w * 0.92);
        c.font = `700 ${h * 0.14}px ${SERIF}`; c.fillStyle = "#f0d58c"; c.fillText(theme.board[0], w / 2, h * 0.53, w * 0.92);
        c.fillStyle = "#cfe3d3"; c.fillText(theme.board[1], w / 2, h * 0.78);
      }, 0, 2.05, -6.91);
      theme.banners.forEach(([a, b], n) => {
        const x = n % 2 ? 4.7 : -4.7;
        const z = n < 2 ? 1.5 : -2.3;
        const f = this._sign(0.62, 1.9, 200, (c, w, h) => {
          c.fillStyle = theme.cloth || "#8f2a20"; c.fillRect(0, 0, w, h); c.fillStyle = "#d9b566"; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 26, w, 14);
          c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#f4e3b5"; c.font = `900 ${w * 0.72}px ${SERIF}`; c.fillText(a, w / 2, h * 0.24);
          c.font = `700 ${w * 0.3}px ${SERIF}`; b.split("").forEach((ch, i) => c.fillText(ch, w / 2, h * (0.52 + i * 0.13)));
        }, x, 2.45, z, x < 0 ? PI / 2 : -PI / 2);
        f.material.side = T.DoubleSide;
      });
      if (theme.symbols) [-1, 1].forEach((k) => {
        const list = k < 0 ? "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr" : "Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn";
        this._sign(2.352, 2.28, 960, (c, w, h) => {
          c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#3a2010"; c.font = `900 66px ${SERIF}`;
          list.split(" ").forEach((t, i) => c.fillText(t, ((i % 6) + 0.5) * (w / 6), (Math.floor(i / 6) + 0.42) * (h / 6)));
        }, k * 4.065, 1.33, -0.4, k < 0 ? PI / 2 : -PI / 2);
      });
    }
    _blob() {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 64;
      const g = cv.getContext("2d");
      const rg = g.createRadialGradient(32, 32, 4, 32, 32, 32);
      rg.addColorStop(0, "rgba(20,12,4,.75)"); rg.addColorStop(1, "rgba(20,12,4,0)");
      g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
      this.blob = new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    }
    _shade(parent, x, z, w, d) {
      if (!this.blob) this._blob();
      const m = new T.Mesh(new T.PlaneGeometry(w, d), this.blob);
      m.rotation.x = -PI / 2;
      m.position.set(x, 0.012, z);
      m.renderOrder = 1;
      parent.add(m);
      return m;
    }

    _buildStations() {
      this.stations = this.room.stations.map((st, i) => {
        const slot = (this.theme.slots || [0, 1, 2, 3, 4, 5])[i];
        const side = slot % 2 ? 1 : -1;
        const z = [3.4, -0.4, -4.2][Math.floor(slot / 2)];
        const g = new T.Group();
        g.position.set(side * 3.75, 0, z);
        g.rotation.y = side < 0 ? PI / 2 : -PI / 2;
        g.add(RK.mesh(RK.def("bench")));
        const def = SH.WalkGear[st.expId]();
        const gear = new T.Group();
        gear.position.y = 1.005;
        gear.add(RK.mesh(def.parts));
        const ticks = (def.subs || []).map((s) => { const m = RK.mesh(s.parts); m.position.fromArray(s.pivot); gear.add(m); return (t) => s.tick(m, t); });
        (def.signs || []).forEach((q) => { const m = this._sign(q.w, q.h, q.px || 256, q.draw, 0, 0, 0); m.position.fromArray(q.p); if (q.r) m.rotation.fromArray(q.r); gear.add(m); });
        g.add(gear);
        this.world.add(g);
        this._shade(this.world, side * 3.75, z, 1.9, 3.3);
        const s = { i, st, side, z, g, ticks };
        g.userData.station = s;
        if (this.cleared.has(st.expId)) this._hang(s, null);
        else this._addCrate(s);
        return s;
      });
      const busy = (x, z) => this.theme.props.some((p) => Math.abs(p[1] - x) < 1.25 && Math.abs(p[2] - z) < 1.15);
      this.breaks = [
        ["jar", -4.3, -6.2, { c: "#6b4630" }], ["jar", -3.65, -6.15, { c: "#9a7a52" }], ["barrel", 4.3, -6.1], ["jar", 3.6, -6.1, { c: "#5d6b62" }],
        ["barrel", -4.3, 6.2], ["jar", -3.6, 6.3, { c: "#8a5a3c" }], ["jar", 4.3, 6.2, { c: "#6b4630" }], ["stool", 2.75, 1.75], ["stool", -2.75, -2.05], ["stool", 2.75, -5.85], ["stool", -2.75, 1.75],
      ].filter(([, x, z]) => !busy(x, z)).map(([name, x, z, o]) => {
        const g = RK.mesh(RK.def(name, o));
        g.position.set(x, 0, z);
        g.rotation.y = x * 3 + z;
        const b = { g };
        g.userData.breakable = b;
        g.add(this._shade(g, 0, 0, 1.1, 1.1));
        this.world.add(g);
        return b;
      });
    }
    _addCrate(s) {
      const c = RK.mesh(RK.def("crate"));
      c.position.set(s.side * 3.45, 0, s.z + 1.85);
      c.rotation.y = s.side * -0.25;
      c.userData.crateOf = s;
      this._shade(c, 0, 0, 1.4, 1.4);
      this.world.add(c);
      s.crate = c;
    }

    _grass() {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 128;
      const g = cv.getContext("2d");
      for (let i = 0; i < 34; i += 1) {
        const x = 14 + Math.random() * 100;
        g.strokeStyle = ["#7d8a3c", "#a7a352", "#5f7431", "#c0b468"][i % 4];
        g.lineWidth = 2.6;
        g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x, 70, x + (Math.random() - 0.5) * 60, 12 + Math.random() * 60); g.stroke();
      }
      const map = new T.CanvasTexture(cv);
      map.colorSpace = T.SRGBColorSpace;
      const geo = new T.PlaneGeometry(0.7, 0.5).translate(0, 0.24, 0);
      const mesh = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ map, alphaTest: 0.35, side: T.DoubleSide, roughness: 1 }), 420);
      const m = new T.Object3D();
      for (let i = 0; i < 420; i += 1) {
        const s = Math.random() < 0.5 ? -1 : 1;
        const front = i % 3 === 0;
        m.position.set(front ? s * (1.9 + Math.random() * 6.5) : s * (1.8 + Math.random() ** 0.6 * 6.8), 0, front ? 8.6 + Math.random() * 0.8 : 8.8 + Math.random() * 14);
        m.rotation.y = Math.random() * PI;
        m.scale.setScalar(0.5 + Math.random() * 0.9);
        m.updateMatrix();
        mesh.setMatrixAt(i, m.matrix);
      }
      mesh.receiveShadow = true;
      this.world.add(mesh);
    }

    /* ---------- 導覽與走動 ---------- */
    startTour(from) {
      this.hooks.onTour(true);
      this.at = -1;
      this.glide = null;
      this.tour = { t: from || 0, cue: -1 };
      this.doors.forEach((d) => { d.g.rotation.y = d.base; });
      this._shadow();
      this._tour(0);
      if (global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches) this.skipTour();
    }
    _tour(dt) {
      const t = (this.tour.t += dt);
      if (this.court) { this.court.tour(this); return; }
      const cues = [
        [0, `探究實作屋・${this.theme.house}`, `穿過城門，走進${this.room.title.split("｜")[0]}的工坊`],
        [4.2, this.chapter, this.theme.intro],
        [8.6, this.theme.name, `裡面有${this._num()}座實驗台`],
      ];
      cues.forEach((c, i) => { if (t >= c[0] && this.tour.cue < i) { this.tour.cue = i; this.hooks.onCaption(c[1], c[2], null); } });
      const open = ease(clamp((t - 2.6) / 2.6, 0, 1));
      if (t > 2.5 && t < 5.4) this._shadow();
      this.doors.forEach((d) => { d.g.rotation.y = d.base + d.dir * -open * 1.5; });
      const k = clamp(t / 11, 0, 1);
      const z = 20 - 14.4 * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
      this.pos.set(Math.sin(k * PI * 2) * 0.12, EYE + Math.sin(t * 3.4) * 0.012, z);
      this.yaw = Math.sin(k * PI * 2) * 0.05;
      this.pitch = 0.13 * (1 - ease(clamp((k - 0.1) / 0.5, 0, 1)));
      if (t > 11.4) this.skipTour();
    }
    skipTour() {
      if (!this.tour) return;
      this.tour = null;
      this.doors.forEach((d) => { d.g.rotation.y = d.base - d.dir * 1.5; });
      this._shadow();
      this.hooks.onTour(false);
      if (this.court) { this.court.land(this); return; }
      this.pos.set(0, EYE, 5.6);
      this.yaw = this.pitch = 0;
      this.hooks.onCaption(this.theme.name, "點實驗台走過去，拖曳轉頭", null);
    }
    /** 走到第 i 座實驗台前面；enter=true 走到就打開實驗 */
    go(i, enter) {
      if (this.court) { this.court.go(this, i, enter); return; }
      if (this.tour) this.skipTour();
      const s = this.stations[(i + this.count) % this.count];
      if (this.at === s.i && !this.glide) { if (enter) this.hooks.onEnter(s.st); return; }
      const back = this.w / this.h < 1 ? 3.2 : 2.45;
      this.at = s.i;
      const to = new T.Vector3(s.side * (3.75 - back), EYE, s.z + 0.35);
      const d = to.distanceTo(this.pos);
      this.glide = { t: 0, d: clamp(d / 3.2, 0.7, 2.6), a: this.pos.clone(), b: to, y0: this.yaw, y1: this.yaw + near(Math.atan2(-(s.side * 3.75 - to.x), -(s.z - to.z)) - this.yaw), p0: this.pitch, p1: -0.17, enter };
      this.hooks.onCaption(s.st.label, s.st.sublabel, s);
    }
    _shadow() { this.renderer.shadowMap.needsUpdate = true; }

    /* ---------- 碎裂與通關 ---------- */
    smash(b) {
      if (b.broken) return;
      b.broken = true;
      b.g.visible = false;
      this.shake = 0.1;
      const from = this.pos.clone();
      const pieces = this.fx.shatter(b.g, from, { keep: true });
      this._shadow();
      global.setTimeout(() => pieces.rebuild(() => { b.g.visible = true; b.broken = false; this._shadow(); }), 3500);
    }
    clear(expId) {
      if (this.cleared.has(expId)) return;
      const s = this.stations.find((x) => x.st.expId === expId);
      this.cleared.add(expId);
      this.go(s.i);
      // 稍微轉向木箱，看得到它碎開
      const g = this.glide || (this.glide = { t: 0, d: 0.6, a: this.pos.clone(), b: this.pos.clone(), y0: this.yaw, p0: this.pitch, p1: -0.24 });
      g.y1 = this.yaw + near(Math.atan2(-(s.side * 3.55 - g.b.x), -(s.z + 1.05 - g.b.z)) - this.yaw);
      g.p1 = -0.24;
      s.wait = g.d + 0.15;
      this.hooks.onStar(this.cleared.size, this.count);
    }
    _open(s) {
      const c = s.crate;
      const at = c.position.clone().setY(0.6);
      c.visible = false;
      this.fx.shatter(c, new T.Vector3(c.position.x + s.side, 0, c.position.z), { max: 130, power: 0.85 });
      this.fx.sparkle(at, 40);
      this.shake = 0.14;
      this._shadow();
      this._hang(s, at);
      s.crate = null;
      if (this.cleared.size === this.count) this.hooks.onSay(`${this._num()}座實驗台都通關了！陶甕、木桶和凳子現在可以打碎`);
    }
    _hang(s, from) {
      const g = RK.mesh(RK.def("star"));
      const home = new T.Vector3(s.side * 3.5, 1.75, s.z + 1.6);
      this.world.add(g);
      this.stars.push({ g, from: from || home, home, t: from ? 0 : 1, s });
    }
    _num() { return "零一兩三四五六七八"[this.count]; }

    /* ---------- 操作 ---------- */
    resize() {
      const w = this.stage.clientWidth;
      const h = this.stage.clientHeight;
      if (!w || !h) return;
      this.w = w; this.h = h;
      this.renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 1.75));
      this.renderer.setSize(w, h);
      this.cam.aspect = w / h;
      // 直拿手機時把視角拉高，左右才看得到東西
      this.cam.fov = w / h < 1 ? clamp((2 * Math.atan(0.48 / (w / h)) * 180) / PI, 62, 84) : 58;
      this.cam.updateProjectionMatrix();
      if (this.room) this.renderer.render(this.scene, this.cam); // 改尺寸會清空畫面，馬上補畫一張
    }
    _bind() {
      const el = this.canvas;
      let s = null;
      el.addEventListener("pointerdown", (e) => { el.setPointerCapture(e.pointerId); s = { x: e.clientX, y: e.clientY, yaw: this.yaw, pitch: this.pitch }; });
      el.addEventListener("pointermove", (e) => {
        if (!s || this.tour) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (Math.hypot(dx, dy) > 9) s.drag = true;
        if (s.drag && !this.glide) { this.yaw = s.yaw + dx * 0.0045; this.pitch = clamp(s.pitch + dy * 0.0035, -0.8, 0.7); }
      });
      el.addEventListener("pointerup", (e) => { if (s && !s.drag) this._tap(e.clientX, e.clientY); s = null; });
      el.addEventListener("pointercancel", () => { s = null; });
      const map = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
      global.addEventListener("keydown", (e) => {
        if (this.paused || (e.target.closest && e.target.closest("input,a"))) return;
        const k = map[e.code];
        if (k) { e.preventDefault(); if (this.tour) this.skipTour(); this.keys[k] = true; this.glide = null; }
        if (e.code === "KeyE" && this.at >= 0) this.go(this.at, true);
      });
      global.addEventListener("keyup", (e) => { if (map[e.code]) this.keys[map[e.code]] = false; });
      global.addEventListener("blur", () => { this.keys = {}; });
    }
    _tap(x, y) {
      if (this.tour) { this.skipTour(); return; }
      if (this.entering) return;
      const r = this.canvas.getBoundingClientRect();
      const ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), this.cam);
      const list = this.court ? this.world.children : [this.static].concat(this.stations.map((s) => s.g), this.stations.map((s) => s.crate).filter(Boolean), this.breaks.filter((b) => !b.broken).map((b) => b.g));
      const hit = ray.intersectObjects(list, true).find((h) => !h.object.isSprite);
      if (!hit) return;
      if (this.court && this.court.tap(this, hit.object)) return;
      let g = hit.object;
      while (g && !g.userData.station && !g.userData.crateOf && !g.userData.breakable) g = g.parent;
      if (g) {
        if (g.userData.station) { this.go(g.userData.station.i, true); return; }
        if (g.userData.crateOf) { this.hooks.onSay(`完成「${g.userData.crateOf.st.label}」，箱子就會打開`); return; }
        if (this.freeBreak) this.smash(g.userData.breakable);
        else this.hooks.onSay("整間都通關後，就可以打碎它");
        return;
      }
      // 點地板就走過去
      if (hit.point.y < 0.3) {
        const to = this._fence(new T.Vector3(hit.point.x, EYE, hit.point.z));
        this.at = -1;
        this.hooks.onCaption("", "", null);
        if (this.court && this.court.blocked(to)) return;
        const via = this.court && this.court.route(this.pos, to);
        this.glide = { t: 0, d: clamp(to.distanceTo(this.pos) / 3.2, 0.5, 2.6), a: this.pos.clone(), b: to, via, y0: this.yaw, y1: this.yaw, p0: this.pitch, p1: this.pitch * 0.4 };
      }
    }
    _fence(p) { if (this.court) return this.court.fence(p); p.x = clamp(p.x, -1.9, 1.9); p.z = clamp(p.z, -5.4, 6.2); return p; }

    _loop(ts) {
      global.requestAnimationFrame(this._loop);
      const dt = Math.min(0.05, (ts - (this.last || ts)) / 1000);
      this.last = ts;
      if (this.paused || document.hidden || !this.room) return;
      this.step(dt);
    }
    step(dt) {
      this.time += dt;
      let bob = 0;
      if (this.tour) this._tour(dt);
      else if (this.entering) this.glide = null;
      else if (this.glide) {
        const g = this.glide;
        g.t = Math.min(1, g.t + dt / g.d);
        const e = ease(g.t);
        this.pos.lerpVectors(g.a, g.b, e);
        if (g.via) this.pos.multiplyScalar(0).addScaledVector(g.a, (1 - e) ** 2).addScaledVector(g.ctl || (g.ctl = g.via.clone().multiplyScalar(2).addScaledVector(g.a, -0.5).addScaledVector(g.b, -0.5)), 2 * e * (1 - e)).addScaledVector(g.b, e * e);
        this.yaw = g.y0 + (g.y1 - g.y0) * e;
        this.pitch = g.p0 + (g.p1 - g.p0) * e;
        bob = Math.sin(this.time * 9) * 0.012 * Math.sin(e * PI);
        if (g.t >= 1) { this.glide = null; if (g.enter) { if (this.court) this.court.go(this, this.at, true); else this.hooks.onEnter(this.stations[this.at].st); } }
      } else {
        const f = (this.keys.u ? 1 : 0) - (this.keys.d ? 1 : 0);
        this.yaw += ((this.keys.l ? 1 : 0) - (this.keys.r ? 1 : 0)) * 1.7 * dt;
        if (f) {
          const was = this.pos.clone();
          this.pos.x -= Math.sin(this.yaw) * f * 2.8 * dt;
          this.pos.z -= Math.cos(this.yaw) * f * 2.8 * dt;
          this._fence(this.pos);
          if (this.court && this.court.blocked(this.pos)) this.pos.copy(was);
          bob = Math.sin(this.time * 9) * 0.014;
          if (this.at >= 0) { this.at = -1; this.hooks.onCaption("", "", null); }
        }
      }
      this.stations.forEach((s) => {
        s.ticks.forEach((f) => f(this.time));
        if (s.wait > 0) {
          s.wait -= dt;
          if (s.crate && s.wait < 0.1 && !s.rattle) { s.rattle = 0.0001; s.wait = 0; }
        }
        if (s.rattle) {
          s.rattle += dt;
          s.crate.rotation.z = Math.sin(s.rattle * 48) * 0.07 * s.rattle;
          if (s.rattle > 0.75) { s.rattle = 0; this._open(s); }
        }
      });
      this.stars.forEach((s) => {
        s.t = Math.min(1, s.t + dt / 1.2);
        s.g.position.lerpVectors(s.from, s.home, ease(s.t));
        s.g.position.y += Math.sin(s.t * PI) * 0.35 + (s.t >= 1 ? Math.sin(this.time * 2) * 0.04 : 0);
        s.g.rotation.y = this.time * (s.t < 1 ? 8 : 1.4);
      });
      if (this.court) this.court.step(this, dt);
      if (this.fx.busy || this._fxOn) { this.fx.update(dt); this._shadow(); this._fxOn = this.fx.busy; }
      this.shake = Math.max(0, this.shake - dt * 0.3);
      this.cam.position.copy(this.pos);
      this.cam.position.y += bob + Math.sin(this.time * 60) * this.shake * 0.12;
      this.cam.rotation.set(this.pitch, this.yaw, Math.sin(this.time * 47) * this.shake * 0.06);
      this.renderer.render(this.scene, this.cam);
    }
  }
  SH.Walk = Walk;
})(window);
