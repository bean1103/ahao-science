/**
 * player.js｜角色控制器（支援 WASD / 方向鍵、手機虛擬鍵、點擊自動尋路／多節點路徑與碰撞阻擋）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  /** 點是否在多邊形內（射線法） */
  SH.pointInPoly = function (x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x;
      const yi = poly[i].y;
      const xj = poly[j].x;
      const yj = poly[j].y;
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.radius = 16;
      this.speed = 245; // px/sec
      this.facing = "down"; // up | down | left | right
      this.walkPhase = 0;
      this.isMoving = false;
      this.keys = { up: false, down: false, left: false, right: false };
      this.target = null; // 顯示於腳下的最終目標 { x, y }
      this.waypoints = []; // [{ x, y }, ...]
      this.onArrive = null;
    }

    setPosition(x, y) {
      this.x = x;
      this.y = y;
      this.target = null;
      this.waypoints = [];
      this.onArrive = null;
      this.isMoving = false;
    }

    moveTo(x, y, onArrive) {
      this.movePath([{ x, y }], onArrive);
    }

    movePath(points, onArrive) {
      if (!points || !points.length) return;
      this.waypoints = points.map((p) => ({ x: p.x, y: p.y }));
      this.target = this.waypoints[this.waypoints.length - 1];
      this.onArrive = onArrive || null;
    }

    clearInputs() {
      this.keys.up = false;
      this.keys.down = false;
      this.keys.left = false;
      this.keys.right = false;
      this.target = null;
      this.waypoints = [];
      this.onArrive = null;
    }

    /** 直式版面：路線已避開障礙物，精準沿節點走，每個節點都踩到 */
    _followPath(dt) {
      let left = this.speed * 1.7 * dt;
      this.isMoving = true;
      this.walkPhase += dt * 14;
      while (this.waypoints.length > 0) {
        const cur = this.waypoints[0];
        const dx = cur.x - this.x;
        const dy = cur.y - this.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.5) {
          this.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
        }
        if (dist > left) {
          this.x += (dx / dist) * left;
          this.y += (dy / dist) * left;
          return;
        }
        this.x = cur.x;
        this.y = cur.y;
        left -= dist;
        this.waypoints.shift();
      }
      const cb = this.onArrive;
      this.target = null;
      this.onArrive = null;
      this.isMoving = false;
      if (typeof cb === "function") cb();
    }

    update(dt, bounds, obstacles) {
      const k = this.keys;
      if (bounds.followPath && this.waypoints.length > 0 && !(k.up || k.down || k.left || k.right)) {
        this._followPath(dt);
        return;
      }

      let dx = 0;
      let dy = 0;

      if (this.keys.up) dy -= 1;
      if (this.keys.down) dy += 1;
      if (this.keys.left) dx -= 1;
      if (this.keys.right) dx += 1;

      if (dx !== 0 || dy !== 0) {
        // 鍵盤操作優先，取消點擊目標
        this.target = null;
        this.waypoints = [];
        this.onArrive = null;
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
      } else if (this.waypoints.length > 0) {
        const cur = this.waypoints[0];
        const tx = cur.x - this.x;
        const ty = cur.y - this.y;
        const dist = Math.hypot(tx, ty);
        if (dist <= 11) {
          this.waypoints.shift();
          if (this.waypoints.length === 0) {
            const cb = this.onArrive;
            this.target = null;
            this.onArrive = null;
            this.isMoving = false;
            if (typeof cb === "function") cb();
            return;
          }
          const nextPt = this.waypoints[0];
          const nd = Math.hypot(nextPt.x - this.x, nextPt.y - this.y) || 1;
          dx = (nextPt.x - this.x) / nd;
          dy = (nextPt.y - this.y) / nd;
        } else {
          dx = tx / dist;
          dy = ty / dist;
        }
      }

      if (dx === 0 && dy === 0) {
        this.isMoving = false;
        return;
      }

      this.isMoving = true;
      this.walkPhase += dt * 11;

      if (Math.abs(dx) > Math.abs(dy)) {
        this.facing = dx > 0 ? "right" : "left";
      } else {
        this.facing = dy > 0 ? "down" : "up";
      }

      const nextX = this.x + dx * this.speed * dt;
      const nextY = this.y + dy * this.speed * dt;

      // 街町：留在街道上，碰到房子就沿著街滑過去
      if (bounds.clamp) {
        const q = bounds.clamp(nextX, nextY);
        this.x = q.x;
        this.y = q.y;
        return;
      }

      // 分軸滑牆碰撞偵測
      const ox = this.x;
      const oy = this.y;
      if (!this._collides(nextX, this.y, bounds, obstacles)) {
        this.x = nextX;
      }
      if (!this._collides(this.x, nextY, bounds, obstacles)) {
        this.y = nextY;
      }
      // 點擊目標走不到（被邊界擋住）時就地停下，不原地踏步
      if (this.x === ox && this.y === oy && this.waypoints.length > 0) {
        this.waypoints = [];
        this.target = null;
        this.onArrive = null;
        this.isMoving = false;
      }
    }

    _collides(nx, ny, bounds, obstacles) {
      const r = this.radius;
      if (
        nx - r < bounds.left ||
        nx + r > bounds.right ||
        ny - r < bounds.top ||
        ny + r > bounds.bottom
      ) {
        return true;
      }
      if (bounds.poly && !SH.pointInPoly(nx, ny, bounds.poly)) {
        return true;
      }
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (
          nx + r > o.x &&
          nx - r < o.x + o.w &&
          ny + r > o.y &&
          ny - r < o.y + o.h
        ) {
          return true;
        }
      }
      return false;
    }
  }

  SH.Player = Player;
})(window);
