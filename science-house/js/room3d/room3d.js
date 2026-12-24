/**
 * room3d/room3d.js｜把組裝圖（room.model3d）拼成可以走動的立體房間
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const T = global.THREE;
  const Kit = SH.Kit;
  const calm = () => global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const backOut = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

  class Room3D {
    /** hooks：onNear(實驗台|null)、onEnter(實驗台)、onSay(文字)、onStar(已得星數) */
    constructor(stage, room, hooks) {
      this.stage = stage;
      this.room = room;
      this.hooks = hooks;
      this.freeBreak = false;
      this.paused = false;
      this.cleared = new Set();
      this.time = 0;
      this.zoom = 1;
      this.spin = 0;
      this.keys = {};

      const r = (this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }));
      r.shadowMap.enabled = true;
      r.shadowMap.type = T.PCFSoftShadowMap;
      stage.appendChild(r.domElement);
      this.canvas = r.domElement;
      this.labels = document.createElement("div");
      this.labels.className = "r3-labels";
      stage.appendChild(this.labels);

      this.scene = new T.Scene();
      this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 80);
      this.scene.add(new T.HemisphereLight(0xe8f4ff, 0xd8b990, 1.9));
      const sun = (this.sun = new T.DirectionalLight(0xfff0d2, 2.5));
      sun.position.set(7, 13, 8);
      sun.castShadow = true;
      sun.shadow.mapSize.setScalar(2048);
      Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
      sun.shadow.normalBias = 0.03;
      this.scene.add(sun);
      this.fx = new SH.Fx(this.scene);
      this.ray = new T.Raycaster();
      this.world = new T.Group();
      this.scene.add(this.world);
      this._makeStudent();
      this._bind();
      new ResizeObserver(() => this.resize()).observe(stage);
      this.resize();
      this._loop = this._loop.bind(this);
      global.requestAnimationFrame(this._loop);
    }

    /* ---------- 拼裝 ---------- */
    _add(name, x, y, z, ry, opt, order) {
      const g = Kit.make(name, opt);
      g.position.set(x, y, z);
      g.rotation.y = ry || 0;
      g.userData.name = name;
      this.world.add(g);
      this.items.push({ g, y, order, t: 0 });
      return g;
    }

    build(animate) {
      this.fx.clear();
      this.fx._after = null;
      this.world.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) { o.material.map.dispose(); o.material.dispose(); } });
      this.world.clear();
      this.labels.innerHTML = "";
      this.items = [];
      this.solids = [];
      this.stations = [];
      this.breaks = [];
      this.stars = [];
      const P = (this.plan = this.room.model3d[this.mode]);
      this.fx.limit = { w: P.w, d: P.d };
      const rx = -P.w / 2;
      const bz = -P.d / 2;

      this._add("base", 0, 0, 0, 0, P, 0);
      const nx = Math.round(P.w / 2);
      const nz = Math.round(P.d / 2);
      for (let i = 0; i < nx; i += 1) for (let j = 0; j < nz; j += 1) {
        const w = P.w / nx;
        const d = P.d / nz;
        this._add("floor", rx + w * (i + 0.5), 0, bz + d * (j + 0.5), 0, { w, d, i, j }, 0.25 + (i + j) * 0.06);
      }
      P.tiles.x.forEach((x, i) => P.tiles.z.forEach((z, j) => this._add("tile", x, 0, z, 0, (i + j) % 2 ? { a: "#d9593f", b: "#2f7f8f" } : {}, 0.75 + (i + j) * 0.04)));

      let at = rx;
      P.back.forEach(([k, w], i) => { this._add("wall", at + w / 2, 0, bz - 0.11, 0, { k, w }, 0.75 + i * 0.09); at += w; });
      at = bz;
      P.left.forEach(([k, w], i) => {
        this._add("wall", rx - 0.11, 0, at + w / 2, Math.PI / 2, { k, w, color: "#3f7fa6" }, 0.8 + i * 0.09);
        if (k === "door") this.door = new T.Vector3(rx + 0.1, 2.65, at + w / 2);
        at += w;
      });
      this._add("post", rx - 0.11, 0, bz - 0.11, 0, {}, 0.7);

      P.put.forEach(([name, x, y, z, ry, opt, tag], i) => {
        let o = opt || {};
        if (name === "board") o = { w: o.w, title: this.room.title.split("｜")[1], sub: `${this.room.pill}・講義 ${this.room.board.subtitle.split("｜")[0].replace("對應講義 ", "")}` };
        if (name === "poster") o = Object.assign({ color: o.p ? Kit.C.blue : Kit.C.red }, this.room.posters[o.p]);
        const g = this._add(name, x, y, z, ry, o, 1.45 + i * 0.045);
        if (tag) {
          const r = name === "cabinet" ? [o.w / 2, 0.3] : name === "weights" ? [0.75, 0.28] : [0.3, 0.3];
          const solid = { x, z, rx: r[0], rz: r[1] };
          this.solids.push(solid);
          if (tag === "break") this.breaks.push({ g, solid, x, z });
        }
      });

      this.room.stations.forEach((st, i) => {
        const [x, z] = P.benches[i];
        const bw = this.mode === "port" ? 2.3 : 2.4;
        const bench = this._add("bench", x, 0, z, 0, { w: bw }, 1.3 + i * 0.1);
        const gear = this._add(this.room.model3d.gear[i], x, 1.0, z, 0, {}, 1.75 + i * 0.1);
        this.solids.push({ x, z, rx: bw / 2, rz: 0.6 });
        const s = { st, x, z, bench, gear, stand: new T.Vector3(x - bw / 2 + 0.1, 0, z + 1.05), at: new T.Vector3(x + 0.12, 0.42, z + 0.62) };
        const cx = x + P.crate[0];
        const cz = z + P.crate[1];
        if (this.cleared.has(st.expId)) this._hangStar(s, null);
        else {
          s.crate = this._add("crate", cx, 0, cz, 0.12, {}, 2.0 + i * 0.08);
          s.crateSolid = { x: cx, z: cz, rx: 0.36, rz: 0.36 };
          this.solids.push(s.crateSolid);
        }
        bench.userData.station = gear.userData.station = s;
        if (s.crate) s.crate.userData.crateOf = s;
        const b = (s.label = document.createElement("button"));
        b.type = "button";
        b.className = "r3-label" + (this.cleared.has(st.expId) ? " done" : "");
        const [code, name] = st.label.split(" ");
        b.innerHTML = "<small></small><b></b>";
        b.firstChild.textContent = code;
        b.lastChild.textContent = name;
        b.title = st.sublabel;
        b.addEventListener("click", () => this.goStation(s));
        this.labels.appendChild(b);
        this.stations.push(s);
      });
      this.breaks.forEach((b) => { b.g.userData.breakable = b; });

      const exit = (this.exit = document.createElement("a"));
      exit.className = "r3-exit";
      exit.href = "https://bean1103.github.io/ahao-science/science-house/?book=g8-1&room=ch01";
      exit.target = "_blank";
      exit.rel = "noopener";
      exit.textContent = "看現在的平面版";
      this.labels.appendChild(exit);

      this.student.position.set(P.spawn[0], 0, P.spawn[1]);
      this.student.rotation.y = 0.5;
      this.path = null;
      this.spin = 0;
      this.near = null;
      this.hooks.onNear(null);
      this.assembling = animate && !calm() ? 0 : null;
      this.stage.classList.toggle("assembling", this.assembling !== null);
      this.items.forEach((it) => { it.done = this.assembling === null; it.g.visible = it.done; });
      this.student.visible = this.assembling === null;
      this.fit();
    }

    _assemble(dt) {
      const t = (this.assembling += dt);
      let all = true;
      this.items.forEach((it) => {
        if (it.done) return;
        const u = clamp((t - it.order) / 0.42, 0, 1);
        it.g.visible = u > 0;
        const e = backOut(u);
        it.g.position.y = it.y + (1 - e) * (it.order < 0.75 ? -2.5 : 3.2);
        it.g.scale.setScalar(Math.max(0.001, 0.35 + 0.65 * e));
        if (u >= 1) {
          it.done = true;
          it.g.position.y = it.y;
          it.g.scale.setScalar(1);
          if (it.g.userData.name === "bench") this.fx.dust(it.g.position, 7, 1.8);
        } else all = false;
      });
      if (all) this.finishAssembly();
    }
    finishAssembly() {
      if (this.assembling === null) return;
      this.assembling = null;
      this.items.forEach((it) => { it.done = true; it.g.visible = true; it.g.position.y = it.y; it.g.scale.setScalar(1); });
      this.student.visible = true;
      this.fx.dust(this.student.position, 8, 0.4);
      this.stage.classList.remove("assembling");
    }

    /* ---------- 學生角色 ---------- */
    _makeStudent() {
      const skin = "#f6c9a0";
      const g = (this.student = new T.Group());
      const body = (this.bodyG = Kit.mesh([
        ["box", [0.46, 0.44, 0.3], [0, 0.62, 0], "#ffffff"], ["box", [0.47, 0.16, 0.31], [0, 0.42, 0], "#24406b"],
        ["box", [0.08, 0.42, 0.02], [-0.14, 0.63, 0.16], "#c9503c"], ["box", [0.08, 0.42, 0.02], [0.14, 0.63, 0.16], "#c9503c"],
        ["box", [0.4, 0.44, 0.2], [0, 0.64, -0.24], "#d9593f"], ["box", [0.3, 0.18, 0.08], [0, 0.55, -0.36], "#b9432f"],
        ["ball", [0.68, 0.62, 0.62], [0, 1.13, 0], skin],
        ["ball", [0.74, 0.62, 0.7], [0, 1.23, -0.055], "#2a2320"], ["ball", [0.62, 0.2, 0.3], [0, 1.36, 0.17], "#2a2320"],
        ["ball", [0.075, 0.11, 0.05], [-0.13, 1.11, 0.297], "#2a2320"], ["ball", [0.075, 0.11, 0.05], [0.13, 1.11, 0.297], "#2a2320"],
        ["ball", [0.1, 0.05, 0.04], [-0.2, 1.01, 0.27], "#f08f7e"], ["ball", [0.1, 0.05, 0.04], [0.2, 1.01, 0.27], "#f08f7e"],
        ["box", [0.09, 0.025, 0.02], [0, 0.98, 0.293], "#a8483a"],
      ]));
      g.add(body);
      const limb = (x, y, parts) => { const l = Kit.mesh(parts); l.position.set(x, y, 0); g.add(l); return l; };
      const leg = [["box", [0.16, 0.2, 0.17], [0, -0.1, 0], "#24406b"], ["box", [0.12, 0.14, 0.13], [0, -0.24, 0], skin], ["box", [0.16, 0.1, 0.25], [0, -0.33, 0.03], "#30343a"]];
      const arm = [["box", [0.13, 0.17, 0.15], [0, -0.07, 0], "#ffffff"], ["box", [0.1, 0.2, 0.11], [0, -0.23, 0], skin]];
      this.limbs = [limb(-0.12, 0.38, leg), limb(0.12, 0.38, leg), limb(-0.3, 0.8, arm), limb(0.3, 0.8, arm)];
      this.scene.add(g);
    }

    /* ---------- 走路與找路 ---------- */
    _blocked(x, z, pad) {
      const P = this.plan;
      const e = 0.35;
      if (x < -P.w / 2 + e || x > P.w / 2 - e || z < -P.d / 2 + e || z > P.d / 2 - e) return true;
      return this.solids.some((s) => Math.abs(x - s.x) < s.rx + pad && Math.abs(z - s.z) < s.rz + pad);
    }
    _clear(a, b) {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1);
      for (let i = 1; i < n; i += 1) if (this._blocked(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 0.24)) return false;
      return true;
    }
    _route(to) {
      const S = 0.2;
      const P = this.plan;
      const nx = Math.floor(P.w / S);
      const nz = Math.floor(P.d / S);
      const cell = (p) => clamp(Math.floor((p.x + P.w / 2) / S), 0, nx - 1) + clamp(Math.floor((p.z + P.d / 2) / S), 0, nz - 1) * nx;
      const pos = (c) => new T.Vector3(((c % nx) + 0.5) * S - P.w / 2, 0, (Math.floor(c / nx) + 0.5) * S - P.d / 2);
      const start = cell(this.student.position);
      // 從起點往外擴散，再挑離目標最近、走得到的一格
      const from = new Int32Array(nx * nz).fill(-1);
      const cost = new Float32Array(nx * nz).fill(Infinity);
      const queue = [start];
      cost[start] = 0;
      from[start] = start;
      let best = start;
      let bestD = Infinity;
      while (queue.length) {
        const c = queue.shift();
        const p = pos(c);
        const d = Math.hypot(p.x - to.x, p.z - to.z) + cost[c] * 0.0005;
        if (d < bestD) { bestD = d; best = c; }
        for (let dx = -1; dx <= 1; dx += 1) for (let dz = -1; dz <= 1; dz += 1) {
          if (!dx && !dz) continue;
          const x = (c % nx) + dx;
          const z = Math.floor(c / nx) + dz;
          if (x < 0 || z < 0 || x >= nx || z >= nz) continue;
          const k = x + z * nx;
          const nc = cost[c] + (dx && dz ? 1.414 : 1);
          if (nc >= cost[k] - 0.001) continue;
          const q = pos(k);
          if (this._blocked(q.x, q.z, 0.24)) continue;
          cost[k] = nc;
          from[k] = c;
          queue.push(k);
        }
      }
      const pts = [];
      for (let c = best; c !== start; c = from[c]) pts.unshift(pos(c));
      if (!this._blocked(to.x, to.z, 0.24)) pts.push(new T.Vector3(to.x, 0, to.z));
      // 拉直：能直走就不繞格子
      const out = [];
      let cur = this.student.position.clone();
      let i = 0;
      while (i < pts.length) {
        let j = pts.length - 1;
        while (j > i && !this._clear(cur, pts[j])) j -= 1;
        out.push(pts[j]);
        cur = pts[j];
        i = j + 1;
      }
      return out;
    }
    walkTo(to, then) {
      this.path = this._route(to);
      this.then = then || null;
      if (!this.path.length) this._arrive();
    }
    _arrive() {
      this.path = null;
      const f = this.then;
      this.then = null;
      if (f) f();
    }
    face(x, z) { this.turn = Math.atan2(x - this.student.position.x, z - this.student.position.z); }
    goStation(s) {
      if (this.assembling !== null) return;
      this.walkTo(s.stand, () => { this.face(s.x, s.z); this.hooks.onEnter(s.st); });
    }

    /* ---------- 破壞與通關 ---------- */
    smash(b) {
      if (b.broken) return;
      this.walkTo(new T.Vector3(b.x, 0, b.z), () => {
        this.face(b.x, b.z);
        this.swing = 0.32;
        global.setTimeout(() => {
          if (b.broken || !b.g.parent) return;
          b.broken = true;
          b.g.visible = false;
          this.shake = 0.12;
          const world = this.world.children[0];
          const pieces = this.fx.shatter(b.g, this.student.position, { keep: true });
          global.setTimeout(() => {
            if (this.world.children[0] !== world) return; // 房間已經重新組裝
            pieces.rebuild(() => { b.g.visible = true; b.broken = false; });
          }, 3500);
        }, 170);
      });
    }
    /** 通關：木箱碎開，星星飛到實驗台上方 */
    clear(expId) {
      if (this.cleared.has(expId)) return;
      this.cleared.add(expId);
      const s = this.stations.find((x) => x.st.expId === expId);
      s.label.classList.add("done");
      this.hooks.onStar(this.cleared.size);
      const crate = s.crate;
      s.crate = null;
      s.wobble = { g: crate, t: 0 };
    }
    _openCrate(s, crate) {
      crate.visible = false;
      this.solids = this.solids.filter((o) => o !== s.crateSolid);
      this.fx.shatter(crate, new T.Vector3(crate.position.x, 0, crate.position.z - 0.5), { power: 1.15, max: 110 });
      const from = crate.position.clone().setY(0.5);
      this.fx.sparkle(from, 34);
      this.shake = 0.2;
      this._hangStar(s, from);
      if (this.cleared.size === this.stations.length) {
        this.stations.forEach((x, i) => global.setTimeout(() => this.fx.sparkle(new T.Vector3(x.x, 2, x.z), 30), 900 + i * 160));
        this.hooks.onSay("六座實驗台都通關了！");
      }
    }
    _hangStar(s, from) {
      const g = Kit.make("star");
      const home = new T.Vector3(s.x + 0.95, 2.05, s.z - 0.3);
      g.position.copy(from || home);
      this.world.add(g);
      this.stars.push({ g, from, home, t: from ? 0 : 1 });
    }

    /* ---------- 鏡頭 ---------- */
    resize() {
      const w = this.stage.clientWidth;
      const h = this.stage.clientHeight;
      if (!w || !h) return;
      this.w = w;
      this.h = h;
      this.renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      const mode = w / h < 0.95 ? "port" : "land";
      const first = !this.mode;
      if (mode !== this.mode) { this.mode = mode; this.build(first); } else this.fit();
    }
    fit() {
      const P = this.plan;
      const az = clamp(P.az + this.spin, 0.08, 1.35);
      const el = P.el;
      const dir = new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      this.cam.position.copy(dir).multiplyScalar(35);
      this.cam.up.set(0, 1, 0);
      this.cam.lookAt(0, 0, 0);
      this.cam.updateMatrixWorld();
      const inv = this.cam.matrixWorldInverse;
      const box = new T.Box3();
      const v = new T.Vector3();
      const x = P.w / 2 + 0.35;
      const z = P.d / 2 + 0.35;
      [[-x, -1.2, z], [x, -1.2, z], [x, -1.2, -z], [-x, 3.3, z], [-x, 3.3, -z], [x, 3.3, -z]].forEach((p) => box.expandByPoint(v.set(p[0], p[1], p[2]).applyMatrix4(inv)));
      const pad = { t: 12, b: 14, x: 10 };
      const need = Math.max((box.max.x - box.min.x) / (this.w - pad.x * 2), (box.max.y - box.min.y) / (this.h - pad.t - pad.b));
      const u = need / this.zoom; // 每個像素等於多少公尺
      let cx = (box.max.x + box.min.x) / 2;
      let cy = (box.max.y + box.min.y) / 2;
      if (this.zoom > 1) {
        v.copy(this.student.position).setY(0.7).applyMatrix4(inv);
        const mx = Math.max(0, (box.max.x - box.min.x - this.w * u) / 2 + 0.4);
        const my = Math.max(0, (box.max.y - box.min.y - this.h * u) / 2 + 0.4);
        cx = clamp(v.x, cx - mx, cx + mx);
        cy = clamp(v.y, cy - my, cy + my);
      }
      if (this.shake > 0) { cx += Math.sin(this.time * 70) * this.shake * 0.35; cy += Math.cos(this.time * 57) * this.shake * 0.35; }
      Object.assign(this.cam, { left: cx - (this.w * u) / 2, right: cx + (this.w * u) / 2, top: cy + (this.h * u) / 2, bottom: cy - (this.h * u) / 2 });
      this.cam.updateProjectionMatrix();
      this._placeLabels();
    }
    _placeLabels() {
      const v = new T.Vector3();
      const put = (el, p) => {
        v.copy(p).project(this.cam);
        const half = el.offsetWidth / 2 + 6;
        const x = clamp(((v.x + 1) / 2) * this.w, this.zoom > 1 ? -999 : half, this.zoom > 1 ? 9999 : this.w - half);
        el.style.transform = `translate(${x.toFixed(1)}px, ${(((1 - v.y) / 2) * this.h).toFixed(1)}px) translate(-50%, -50%)`;
      };
      this.stations.forEach((s) => put(s.label, s.at));
      put(this.exit, this.door);
    }
    setZoom(z) { this.zoom = clamp(z, 1, 2.4); this.fit(); }

    /* ---------- 操作 ---------- */
    _bind() {
      const el = this.canvas;
      const pts = new Map();
      let start = null;
      let pinch = 0;
      const gap = () => { const [a, b] = Array.from(pts.values()); return Math.hypot(a.x - b.x, a.y - b.y); };
      el.addEventListener("pointerdown", (e) => {
        el.setPointerCapture(e.pointerId);
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.size === 1) start = { x: e.clientX, y: e.clientY, spin: this.spin, drag: false };
        else { start = null; pinch = gap() / this.zoom; }
      });
      el.addEventListener("pointermove", (e) => {
        if (!pts.has(e.pointerId)) return;
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.size === 2) { this.setZoom(gap() / pinch); return; }
        if (!start) return;
        const dx = e.clientX - start.x;
        if (Math.hypot(dx, e.clientY - start.y) > 9) start.drag = true;
        if (start.drag) { this.spin = clamp(start.spin - dx * 0.005, 0.08 - this.plan.az, 1.35 - this.plan.az); this.fit(); }
      });
      const up = (e) => {
        pts.delete(e.pointerId);
        if (start && !start.drag && e.type === "pointerup") this._tap(e.clientX, e.clientY);
        start = null;
      };
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      el.addEventListener("wheel", (e) => { e.preventDefault(); this.setZoom(this.zoom * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });

      const map = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
      global.addEventListener("keydown", (e) => {
        if (this.paused) return;
        const k = map[e.code];
        if (k) { e.preventDefault(); this.keys[k] = true; this.path = null; this.then = null; }
        if (e.code === "KeyE" && this.near) this.goStation(this.near);
      });
      global.addEventListener("keyup", (e) => { if (map[e.code]) this.keys[map[e.code]] = false; });
      global.addEventListener("blur", () => { this.keys = {}; });
    }
    _tap(cx, cy) {
      if (this.assembling !== null) { this.finishAssembly(); return; }
      if (this.paused) return;
      const r = this.canvas.getBoundingClientRect();
      this.ray.setFromCamera(new T.Vector2(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2), this.cam);
      const hits = this.ray.intersectObjects(this.world.children, true);
      for (let i = 0; i < hits.length; i += 1) {
        let g = hits[i].object;
        while (g.parent !== this.world) g = g.parent;
        if (!g.visible) continue;
        const d = g.userData;
        if (d.station) { this.goStation(d.station); return; }
        if (d.crateOf) {
          d.crateOf.bump = 0.4;
          this.hooks.onSay(`完成「${d.crateOf.st.label}」，箱子就會打開`);
          return;
        }
        if (d.breakable && this.freeBreak) { this.smash(d.breakable); return; }
        break;
      }
      const p = this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3());
      if (p) this.walkTo(p);
    }

    /* ---------- 每一格 ---------- */
    _loop(ts) {
      global.requestAnimationFrame(this._loop);
      const dt = Math.min(0.05, (ts - (this.last || ts)) / 1000);
      this.last = ts;
      if (this.paused || document.hidden) return;
      this.step(dt);
    }
    step(dt) {
      this.time += dt;
      if (this.assembling !== null) this._assemble(dt);
      this._moveStudent(dt);
      this.items.forEach((it) => it.g.userData.ticks.forEach((f) => f(this.time)));
      this.stations.forEach((s) => {
        if (s.bump > 0 && s.crate) { s.bump -= dt; s.crate.rotation.z = Math.sin(s.bump * 40) * 0.09 * Math.max(0, s.bump); if (s.bump <= 0) s.crate.rotation.z = 0; }
        if (s.wobble) {
          const w = s.wobble;
          w.t += dt;
          w.g.rotation.z = Math.sin(w.t * 45) * 0.1 * w.t;
          w.g.scale.setScalar(1 + w.t * 0.18);
          if (w.t > 0.75) { s.wobble = null; this._openCrate(s, w.g); }
        }
      });
      this.stars.forEach((s, i) => {
        s.t = Math.min(1, s.t + dt / 1.1);
        if (s.from) {
          const e = s.t * s.t * (3 - 2 * s.t);
          s.g.position.lerpVectors(s.from, s.home, e);
          s.g.position.y += Math.sin(e * Math.PI) * 1.3;
        }
        if (s.t >= 1) s.g.position.y = s.home.y + Math.sin(this.time * 2 + i) * 0.06;
        s.g.rotation.y = this.time * (s.t < 1 ? 9 : 1.6);
      });
      this.fx.update(dt);
      if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 0.6); this.fit(); }
      this.renderer.render(this.scene, this.cam);
    }
    _moveStudent(dt) {
      const me = this.student;
      const p = me.position;
      let vx = 0;
      let vz = 0;
      if (this.assembling === null) {
        const kx = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0);
        const ky = (this.keys.d ? 1 : 0) - (this.keys.u ? 1 : 0);
        if (kx || ky) {
          const az = clamp(this.plan.az + this.spin, 0.08, 1.35);
          vx = kx * Math.cos(az) + ky * Math.sin(az);
          vz = -kx * Math.sin(az) + ky * Math.cos(az);
        } else if (this.path && this.path.length) {
          const to = this.path[0];
          const d = Math.hypot(to.x - p.x, to.z - p.z);
          if (d < 0.08) { this.path.shift(); if (!this.path.length) this._arrive(); } else { vx = to.x - p.x; vz = to.z - p.z; }
        }
      }
      const len = Math.hypot(vx, vz);
      const moving = len > 0.001;
      if (moving) {
        const step = Math.min(3.6 * dt, this.path ? len : Infinity) / len;
        const free = this.path || this._blocked(p.x, p.z, 0.22);
        if (free || !this._blocked(p.x + vx * step, p.z, 0.22)) p.x += vx * step;
        if (free || !this._blocked(p.x, p.z + vz * step, 0.22)) p.z += vz * step;
        p.x = clamp(p.x, -this.plan.w / 2 + 0.35, this.plan.w / 2 - 0.35);
        p.z = clamp(p.z, -this.plan.d / 2 + 0.35, this.plan.d / 2 - 0.35);
        this.turn = Math.atan2(vx, vz);
        if (this.zoom > 1) this.fit();
      }
      if (this.turn !== undefined) {
        let d = this.turn - me.rotation.y;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        me.rotation.y += d * Math.min(1, dt * 12);
      }
      const s = moving ? Math.sin(this.time * 13) * 0.7 : 0;
      const L = this.limbs;
      L[0].rotation.x = s; L[1].rotation.x = -s; L[2].rotation.x = -s * 0.8; L[3].rotation.x = s * 0.8;
      this.bodyG.position.y = moving ? Math.abs(Math.sin(this.time * 13)) * 0.04 : Math.sin(this.time * 2.4) * 0.008;
      if (this.swing > 0) { this.swing -= dt; L[3].rotation.x = -2.6 * Math.sin((clamp(this.swing, 0, 0.32) / 0.32) * Math.PI); }
      const near = this.assembling === null ? this.stations.find((q) => Math.hypot(q.stand.x - p.x, q.stand.z - p.z) < 1.05) || null : null;
      if (near !== this.near) {
        if (this.near) this.near.label.classList.remove("near");
        if (near) near.label.classList.add("near");
        this.near = near;
        this.hooks.onNear(near ? near.st : null);
      }
    }
  }
  SH.Room3D = Room3D;
})(window);
