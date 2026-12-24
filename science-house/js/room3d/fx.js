/**
 * room3d/fx.js｜碎裂、灰塵、星光
 * 全部碎片共用一個 InstancedMesh：不管碎幾樣東西，都只多畫一次。
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const T = global.THREE;
  const CAP = 700;
  const rnd = (a, b) => a + Math.random() * (b - a);

  class Fx {
    constructor(scene, bitMaterial) {
      const mat = bitMaterial || new T.MeshLambertMaterial();
      this.mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat, CAP);
      this.puff = new T.InstancedMesh(new T.IcosahedronGeometry(0.5, 1), new T.MeshLambertMaterial({ transparent: true, opacity: 0.75, depthWrite: false }), 160);
      this.mesh.castShadow = true;
      this.mesh.frustumCulled = false;
      this.puff.frustumCulled = false;
      this.mesh.setColorAt(0, new T.Color(1, 1, 1));
      this.puff.setColorAt(0, new T.Color(1, 1, 1));
      this.mesh.count = this.puff.count = 0;
      scene.add(this.mesh, this.puff);
      this.bits = [];
      this.puffs = [];
      this.limit = null; // 房間範圍：碎片掉出地板邊緣就往下掉
      this.m = new T.Matrix4();
      this.dq = new T.Quaternion();
      this.v = new T.Vector3();
    }
    get busy() { return this.bits.length > 0 || this.puffs.length > 0; }
    clear() { this.bits = []; this.puffs = []; this.update(0); }

    /**
     * 打碎一個組件。keep=true 時碎片會留在地上，之後可用回傳物件的 rebuild() 拼回去
     */
    shatter(group, from, opt) {
      const o = Object.assign({ power: 1, keep: false }, opt);
      const list = SH.Kit.chunks(group, o.max);
      const center = new T.Vector3();
      list.forEach((c) => center.add(c.p));
      center.multiplyScalar(1 / list.length);
      const push = new T.Vector3(center.x - from.x, 0, center.z - from.z);
      if (push.lengthSq() > 0.0001) push.normalize();
      const bits = list.map((c) => {
        const out = c.p.clone().sub(center);
        return {
          p: c.p.clone(), q: c.q.clone(), s: c.s, c: c.c, home: { p: c.p, q: c.q },
          v: new T.Vector3((push.x * 1.8 + out.x * 4.5 + rnd(-0.8, 0.8)) * o.power, (rnd(2.2, 5.2) + out.y * 2) * o.power, (push.z * 1.8 + out.z * 4.5 + rnd(-0.8, 0.8)) * o.power),
          w: new T.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)), life: o.keep ? Infinity : rnd(1.2, 2.2), k: 1, rest: Math.min(c.s.x, c.s.y, c.s.z) / 2,
        };
      });
      this.bits.push.apply(this.bits, bits);
      if (this.bits.length > CAP) this.bits.splice(0, this.bits.length - CAP);
      this.dust(center, 12, 0.5);
      return {
        rebuild: (done) => {
          bits.forEach((b) => { b.life = Infinity; b.back = { t: -Math.random() * 0.35, p: b.p.clone(), q: b.q.clone() }; });
          this._after = this._after || [];
          this._after.push({ t: 0.95, fn: () => { this.bits = this.bits.filter((b) => bits.indexOf(b) < 0); done(); } });
        },
      };
    }
    dust(at, n, r) {
      for (let i = 0; i < n; i += 1) {
        const a = Math.random() * 6.28;
        this.puffs.push({ p: new T.Vector3(at.x + Math.cos(a) * r * 0.5, Math.max(0.1, at.y * 0.4), at.z + Math.sin(a) * r * 0.5), v: new T.Vector3(Math.cos(a) * rnd(0.6, 1.9), rnd(0.3, 1.2), Math.sin(a) * rnd(0.6, 1.9)), t: 0, d: rnd(0.45, 0.85), s: rnd(0.18, 0.42), c: new T.Color("#f3e7d0") });
      }
      if (this.puffs.length > 160) this.puffs.splice(0, this.puffs.length - 160);
    }
    sparkle(at, n) {
      const cols = ["#ffc933", "#ff7a59", "#3cc6a3", "#4aa3e0", "#ffffff"];
      for (let i = 0; i < n; i += 1) {
        const a = Math.random() * 6.28;
        const s = rnd(0.05, 0.11);
        this.bits.push({ p: at.clone(), q: new T.Quaternion(), s: new T.Vector3(s, s, s * 0.35), c: new T.Color(cols[i % 5]), v: new T.Vector3(Math.cos(a) * rnd(0.8, 3), rnd(3, 6.5), Math.sin(a) * rnd(0.8, 3)), w: new T.Vector3(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)), life: rnd(1, 1.9), k: 1, rest: 0.03 });
      }
    }
    update(dt) {
      if (this._after) {
        this._after = this._after.filter((x) => { x.t -= dt; if (x.t <= 0) x.fn(); return x.t > 0; });
      }
      const L = this.limit;
      this.bits = this.bits.filter((b) => {
        if (b.back) {
          b.back.t += dt / 0.6;
          const t = Math.max(0, Math.min(1, b.back.t));
          const e = t * t * (3 - 2 * t);
          b.p.lerpVectors(b.back.p, b.home.p, e);
          b.p.y += Math.sin(e * Math.PI) * 0.6;
          b.q.slerpQuaternions(b.back.q, b.home.q, e);
          return true;
        }
        b.life -= dt;
        if (b.life < 0.35) b.k = Math.max(0, b.life / 0.35);
        const inside = !L || (Math.abs(b.p.x) < L.w / 2 + 0.3 && Math.abs(b.p.z) < L.d / 2 + 0.3);
        if (!b.still) {
          b.v.y -= 14 * dt;
          b.p.addScaledVector(b.v, dt);
          // 牆在左邊與後面：碎片撞牆彈回
          if (L && b.p.x < -L.w / 2 + 0.2) { b.p.x = -L.w / 2 + 0.2; b.v.x = Math.abs(b.v.x) * 0.4; }
          if (L && b.p.z < -L.d / 2 + 0.2) { b.p.z = -L.d / 2 + 0.2; b.v.z = Math.abs(b.v.z) * 0.4; }
          if (inside && b.p.y < b.rest && b.p.y > -0.5) {
            b.p.y = b.rest;
            b.v.y = Math.abs(b.v.y) * 0.34;
            b.v.x *= 0.62; b.v.z *= 0.62;
            b.w.multiplyScalar(0.5);
            if (b.v.lengthSq() < 0.12) b.still = true;
          }
          const w = b.w.length();
          if (w > 0.01) b.q.premultiply(this.dq.setFromAxisAngle(this.v.copy(b.w).multiplyScalar(1 / w), w * dt));
        }
        return b.life > 0 && b.p.y > -12;
      });
      const n = Math.min(CAP, this.bits.length);
      for (let i = 0; i < n; i += 1) {
        const b = this.bits[i];
        this.m.compose(b.p, b.q, this.v.copy(b.s).multiplyScalar(b.k));
        this.mesh.setMatrixAt(i, this.m);
        this.mesh.setColorAt(i, b.c);
      }
      this.mesh.count = n;
      this.mesh.instanceMatrix.needsUpdate = true;
      this.mesh.instanceColor.needsUpdate = true;

      this.puffs = this.puffs.filter((p) => (p.t += dt) < p.d);
      this.dq.identity();
      this.puffs.forEach((p, i) => {
        p.p.addScaledVector(p.v, dt);
        p.v.multiplyScalar(1 - 2.2 * dt);
        const u = p.t / p.d;
        const s = p.s * (0.5 + u) * (1 - u * u);
        this.m.compose(p.p, this.dq, this.v.set(s, s, s));
        this.puff.setMatrixAt(i, this.m);
        this.puff.setColorAt(i, p.c);
      });
      this.puff.count = this.puffs.length;
      this.puff.instanceMatrix.needsUpdate = true;
      this.puff.instanceColor.needsUpdate = true;
    }
  }
  SH.Fx = Fx;
})(window);
