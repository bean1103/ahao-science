/**
 * engine.js｜2.5D 溫暖繪本風 Canvas 繪製引擎（支援戶外六屋園區 × 室內教室大廳與章節實驗室）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const WORLD_W = 1040;
  const WORLD_H = 640;
  const WALL_H = 128;

  // 阿豪老師吉祥物（與主站同一套圖：assets/chars/*.webp）
  const MASCOT_BASE = "../assets/chars/";
  const mascotCache = {};
  function getMascot(pose) {
    const key = pose || "point";
    if (!mascotCache[key]) {
      const img = new Image();
      img.decoding = "async";
      img.src = MASCOT_BASE + key + ".webp";
      mascotCache[key] = img;
    }
    const img = mascotCache[key];
    return img.complete && img.naturalWidth ? img : null;
  }
  SH.getMascot = getMascot;
  SH.MASCOT_BASE = MASCOT_BASE;

  class HouseEngine {
    constructor(canvas, player, roomManager) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.player = player;
      this.roomManager = roomManager;
      this.time = 0;
      this.lastTs = 0;
      this.paused = false;
      this.nearest = null;
      this.onNearestChange = null;
      this.viewScale = 1;
      this.viewW = WORLD_W;
      this.viewH = WORLD_H;
      this.dpr = 1;
      this.camX = 0;
      this.camY = 0;
      this.avail = null; // 直式版面時的舞台可用空間
      roomManager.layoutFn = (room) => this._layoutRoom(room);
      ["point", "cheer", "magnify", "flask"].forEach(getMascot);
      this.fit = this.fit.bind(this);
      global.addEventListener("resize", this.fit);
      global.addEventListener("orientationchange", () => setTimeout(this.fit, 200));
      if (global.ResizeObserver && canvas.parentElement) {
        new global.ResizeObserver(this.fit).observe(canvas.parentElement);
      }
      this.fit();
    }

    /**
     * 依舞台大小縮放畫布，並依螢幕像素密度提高解析度。
     * 手機、平板直拿時改用 portrait.js 的直式版面，整個場景一頁看完。
     */
    fit() {
      const wrap = this.canvas.parentElement;
      if (!wrap) return;
      const cs = global.getComputedStyle(wrap);
      const availW = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const availH = wrap.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (availW <= 0 || availH <= 0) return;

      const portrait = SH.Portrait.isPortrait(availW, availH);
      let cssW;
      let cssH;
      if (portrait) {
        cssW = Math.floor(availW);
        cssH = Math.floor(availH);
        this.avail = { w: cssW, h: cssH };
      } else {
        this.avail = null;
        const scale = Math.min(availW / WORLD_W, availH / WORLD_H, 1.25);
        cssW = Math.floor(WORLD_W * scale);
        cssH = Math.floor(WORLD_H * scale);
        this.viewScale = scale;
        this.viewW = Math.min(WORLD_W, cssW / scale);
        this.viewH = Math.min(WORLD_H, cssH / scale);
      }
      document.body.classList.toggle("portrait-stage", portrait);
      this.roomManager.relayout();
      this.canvas.style.width = cssW + "px";
      this.canvas.style.height = cssH + "px";
      const dpr = Math.min(global.devicePixelRatio || 1, 3);
      this.dpr = dpr;
      const backW = Math.round(cssW * dpr);
      const backH = Math.round(cssH * dpr);
      if (this.canvas.width !== backW || this.canvas.height !== backH) {
        this.canvas.width = backW;
        this.canvas.height = backH;
      }
      this._snapCamera = true;
    }

    /** 依目前載具決定房間版面（直式重排／橫式原樣），並同步畫面縮放 */
    _layoutRoom(room) {
      if (!this.avail) return room;
      const view = SH.Portrait.layout(room, this.avail.w, this.avail.h);
      this.viewScale = view.scale;
      this.viewW = view.worldW;
      this.viewH = view.worldH;
      return view;
    }

    _worldSize() {
      const room = this.roomManager.currentRoom;
      return room && room.portrait ? { w: room.worldW, h: room.worldH } : { w: WORLD_W, h: WORLD_H };
    }

    /** 走進目前這個場景後過了幾秒 */
    _sinceEnter() {
      return this.time - (this.litAt || 0);
    }

    _isNear(kind, item) {
      const same = (t) => t && t.kind === kind && t.item.id === item.id;
      // 直式版面點下去就先亮起，讓學生知道有點到
      const tapped = this.player.target ? this.tapped : null;
      return Boolean(tapped ? same(tapped) : same(this.nearest));
    }

    _updateCamera(dt) {
      const room = this.roomManager.currentRoom;
      const roomKey = room ? room.id + "@" + (this.roomManager.currentBook ? this.roomManager.currentBook.id : "") : "";
      if (roomKey !== this._camRoomKey) {
        this._camRoomKey = roomKey;
        this.litAt = this.time; // 剛走進來，街燈和招牌從這時開始亮起
        this._snapCamera = true;
      }
      const world = this._worldSize();
      const maxX = Math.max(0, world.w - (this.viewW || WORLD_W));
      const maxY = Math.max(0, world.h - (this.viewH || WORLD_H));
      const tx = Math.max(0, Math.min(maxX, this.player.x - (this.viewW || WORLD_W) / 2));
      const ty = Math.max(0, Math.min(maxY, this.player.y - (this.viewH || WORLD_H) / 2));
      if (this._snapCamera || this.camX === undefined) {
        this.camX = tx;
        this.camY = ty;
        this._snapCamera = false;
      } else {
        const k = Math.min(1, dt * 7);
        this.camX += (tx - this.camX) * k;
        this.camY += (ty - this.camY) * k;
      }
    }

    getBounds() {
      const room = this.roomManager.currentRoom;
      if (room && room.portrait) {
        return { left: 0, right: room.worldW, top: room.wallH || 0, bottom: room.worldH, followPath: true };
      }
      if (room && room.theme === "campus" && room.walkPoly) {
        const xs = room.walkPoly.map((p) => p.x);
        const ys = room.walkPoly.map((p) => p.y);
        return {
          left: Math.min.apply(null, xs),
          right: Math.max.apply(null, xs),
          top: Math.min.apply(null, ys),
          bottom: Math.max.apply(null, ys),
          poly: room.walkPoly,
        };
      }
      if (room && room.theme === "campus") {
        return {
          left: 26,
          right: WORLD_W - 26,
          top: 82,
          bottom: WORLD_H - 18,
        };
      }
      return {
        left: 34,
        right: WORLD_W - 34,
        top: WALL_H + 14,
        bottom: WORLD_H - 30,
      };
    }

    start() {
      const loop = (ts) => {
        if (!this.lastTs) this.lastTs = ts;
        const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
        this.lastTs = ts;
        this.time += dt;

        if (!this.paused) {
          this.player.update(dt, this.getBounds(), this.roomManager.getObstacles());
          const nextNearest = this.roomManager.findNearestInteractable();
          const prevKey = this.nearest ? this.nearest.kind + ":" + (this.nearest.item.id || this.nearest.item.name) : "";
          const nextKey = nextNearest ? nextNearest.kind + ":" + (nextNearest.item.id || nextNearest.item.name) : "";
          this.nearest = nextNearest;
          if (prevKey !== nextKey && typeof this.onNearestChange === "function") {
            this.onNearestChange(nextNearest);
          }
        }

        if (this.roomManager.transitionAlpha > 0) {
          this.roomManager.transitionAlpha = Math.max(0, this.roomManager.transitionAlpha - dt * 3.2);
        }

        this._updateCamera(dt);
        this.render();
        global.requestAnimationFrame(loop);
      };
      global.requestAnimationFrame(loop);
    }

    /** 將滑鼠／觸控螢幕座標轉換為畫布世界座標 */
    clientToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = (this.viewW || WORLD_W) / rect.width;
      const sy = (this.viewH || WORLD_H) / rect.height;
      return {
        x: (clientX - rect.left) * sx + (this.camX || 0),
        y: (clientY - rect.top) * sy + (this.camY || 0),
      };
    }

    render() {
      const ctx = this.ctx;
      const room = this.roomManager.currentRoom;
      if (!room) return;

      const k = this.viewScale * this.dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const world = this._worldSize();
      ctx.fillStyle = room.theme === "campus" ? "#cbe6f7" : "#231e18";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.setTransform(k, 0, 0, k, -Math.round(this.camX * k), -Math.round(this.camY * k));
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.clearRect(0, 0, world.w, world.h);

      if (room.portrait && room.theme === "campus") {
        SH.Portrait.drawCampusGround(this, ctx, room);
      } else if (room.portrait) {
        SH.Portrait.drawIndoor(this, ctx, room);
        (room.doors || []).forEach((d) => SH.Portrait.drawDoor(this, ctx, d, this._isNear("door", d)));
      } else if (room.theme === "campus") {
        this._drawCampusGround(ctx, room);
      } else {
        this._drawFloor(ctx, room);
        this._drawWalls(ctx, room);
        this._drawRoomDecor(ctx, room);
        this._drawDoors(ctx, room);
      }

      // 依 Y 座標做 2.5D 深度排序（房子、家具、實驗台、NPC、角色）
      const drawables = [];
      (room.houses || []).forEach((h) => {
        drawables.push({ y: h.sortY !== undefined ? h.sortY : h.y + h.h, draw: () => this._drawHouse(ctx, h) });
      });
      (room.furniture || []).forEach((f) => {
        drawables.push({ y: f.y + f.h, draw: () => this._drawFurniture(ctx, f) });
      });
      (room.stations || []).forEach((s) => {
        drawables.push({ y: s.y + s.h, draw: () => (room.portrait ? SH.Portrait.drawStation(this, ctx, s, this._isNear("station", s)) : this._drawStation(ctx, s)) });
      });
      (room.npcs || []).forEach((n) => {
        drawables.push({ y: n.y + 18, draw: () => this._drawNpc(ctx, n) });
      });
      drawables.push({ y: this.player.y + 18, draw: () => this._drawPlayer(ctx) });

      drawables.sort((a, b) => a.y - b.y);

      // 繪製點擊移動目標光圈（放在角色腳下）
      if (this.player.target) {
        const pulse = 1 + Math.sin(this.time * 8) * 0.16;
        ctx.save();
        ctx.strokeStyle = "rgba(60, 198, 163, 0.9)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(this.player.target.x, this.player.target.y, 13 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      drawables.forEach((d) => d.draw());

      // 戶外園區上方木頭迎賓牌樓（永遠在最前景上方）
      if (room.theme === "campus" && room.banner) {
        this._drawCampusBanner(ctx, room.banner);
      }

      // 切換房間淡入轉場
      if (this.roomManager.transitionAlpha > 0) {
        ctx.fillStyle = `rgba(20, 22, 24, ${this.roomManager.transitionAlpha})`;
        ctx.fillRect(0, 0, world.w, world.h);
      }
    }

    /* ======================================================================
       戶外 6 棟探究實作屋園區（Campus）｜45 度斜角微縮街區模型
       藍天白雲 × 漂浮地塊 × 後排六棟街屋 × 人行道 × 柏油路斑馬線 × 前方廣場
       ====================================================================== */
    _drawCloud(ctx, x, y, s) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.fillStyle = "rgba(120, 160, 190, 0.16)";
      ctx.beginPath();
      ctx.ellipse(4, 15, 36, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-18, 5, 13, 0, Math.PI * 2);
      ctx.arc(0, -4, 17, 0, Math.PI * 2);
      ctx.arc(18, 4, 13, 0, Math.PI * 2);
      ctx.arc(2, 8, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e4eef6";
      ctx.beginPath();
      ctx.ellipse(2, 13, 28, 5, 0, 0, Math.PI);
      ctx.fill();
      ctx.restore();
    }

    /** 在地塊 (u, v) 座標上畫一個平面四邊形 */
    _isoQuad(ctx, P, u0, v0, u1, v1, fill) {
      const a = P(u0, v0);
      const b = P(u1, v0);
      const c = P(u1, v1);
      const d = P(u0, v1);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
    }

    _drawCampusGround(ctx, room) {
      const t = this.time;
      const ISO = room.iso;
      const P = ISO.P;
      const Z = ISO.zones;

      // 藍天漸層
      const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
      sky.addColorStop(0, "#a5d3f2");
      sky.addColorStop(0.6, "#d3ebf9");
      sky.addColorStop(1, "#eef7fd");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // 白雲（緩慢飄動）
      const drift = (base, speed) => ((base + t * speed) % (WORLD_W + 200)) - 100;
      this._drawCloud(ctx, drift(70, 5), 48, 0.95);
      this._drawCloud(ctx, drift(190, 3), 150, 0.75);
      this._drawCloud(ctx, drift(900, 4), 300, 0.85);
      this._drawCloud(ctx, drift(60, 3.5), 560, 0.8);
      this._drawCloud(ctx, drift(980, 4.5), 560, 0.7);

      // 地塊厚度（左前側面 × 右前側面）
      const L = ISO.L;
      const D = ISO.D;
      const TH = ISO.thick;
      const fl = P(0, D);
      const fr = P(L, D);
      const br = P(L, 0);
      // 地塊下方淡淡的投影
      ctx.fillStyle = "rgba(60, 90, 120, 0.12)";
      ctx.beginPath();
      ctx.moveTo(fl.x + 20, fl.y + TH + 6);
      ctx.lineTo(fr.x, fr.y + TH + 12);
      ctx.lineTo(br.x - 20, br.y + TH + 6);
      ctx.lineTo(fr.x, fr.y + TH);
      ctx.closePath();
      ctx.fill();
      // 左前側面（較亮）
      ctx.fillStyle = "#8e5d3a";
      ctx.beginPath();
      ctx.moveTo(fl.x, fl.y);
      ctx.lineTo(fr.x, fr.y);
      ctx.lineTo(fr.x, fr.y + TH);
      ctx.lineTo(fl.x, fl.y + TH);
      ctx.closePath();
      ctx.fill();
      // 右前側面（較暗）
      ctx.fillStyle = "#6f4529";
      ctx.beginPath();
      ctx.moveTo(fr.x, fr.y);
      ctx.lineTo(br.x, br.y);
      ctx.lineTo(br.x, br.y + TH);
      ctx.lineTo(fr.x, fr.y + TH);
      ctx.closePath();
      ctx.fill();
      // 草皮切口綠邊
      ctx.fillStyle = "#4f8f3a";
      ctx.beginPath();
      ctx.moveTo(fl.x, fl.y);
      ctx.lineTo(fr.x, fr.y);
      ctx.lineTo(br.x, br.y);
      ctx.lineTo(br.x, br.y + 5);
      ctx.lineTo(fr.x, fr.y + 5);
      ctx.lineTo(fl.x, fl.y + 5);
      ctx.closePath();
      ctx.fill();

      // 草皮上表面
      this._isoQuad(ctx, P, 0, 0, L, D, "#93cd6d");
      ctx.save();
      this._isoQuad(ctx, P, 0, 0, L, D);
      ctx.clip();
      ctx.strokeStyle = "rgba(70, 130, 50, 0.22)";
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 90; i++) {
        const p = P((i * 137) % L, 165 + ((i * 53) % 92));
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 2, p.y - 4);
        ctx.moveTo(p.x + 3, p.y);
        ctx.lineTo(p.x + 4, p.y - 4);
        ctx.stroke();
      }
      ctx.restore();

      // 後排房子地基（淺灰水泥）
      this._isoQuad(ctx, P, 6, 4, L - 6, Z.walkV0, "#d9d6cd");

      // 騎樓人行道（地磚）
      this._isoQuad(ctx, P, 0, Z.walkV0, L, Z.roadV0, "#e8e5dd");
      ctx.strokeStyle = "rgba(150, 144, 132, 0.35)";
      ctx.lineWidth = 1;
      for (let u = 0; u <= L; u += 20) {
        const a = P(u, Z.walkV0);
        const b = P(u, Z.roadV0);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // 柏油馬路
      this._isoQuad(ctx, P, 0, Z.roadV0, L, Z.roadV1, "#555b63");
      // 後側紅色路緣、前側白色路緣
      this._isoQuad(ctx, P, 0, Z.roadV0, L, Z.roadV0 + 3, "#d9534f");
      this._isoQuad(ctx, P, 0, Z.roadV1 - 3, L, Z.roadV1, "#f1efe8");
      // 中央白色虛線
      const midV = (Z.roadV0 + Z.roadV1) / 2;
      const crossU0 = 318;
      const crossU1 = 372;
      for (let u = 10; u < L - 10; u += 30) {
        if (u + 16 > crossU0 - 8 && u < crossU1 + 8) continue;
        this._isoQuad(ctx, P, u, midV - 1.5, u + 16, midV + 1.5, "rgba(255,255,255,0.88)");
      }
      // 斑馬線（對著中央廣場）
      for (let u = crossU0; u < crossU1; u += 9) {
        this._isoQuad(ctx, P, u, Z.roadV0 + 6, u + 5, Z.roadV1 - 6, "rgba(250, 250, 248, 0.94)");
      }

      // 前方廣場鋪面（淺灰石磚）
      this._isoQuad(ctx, P, 150, Z.roadV1, 610, 250, "#e2e0da");
      this._isoQuad(ctx, P, 150, Z.roadV1, 610, Z.roadV1 + 4, "#cfccc3");
      ctx.strokeStyle = "rgba(160, 154, 142, 0.3)";
      for (let u = 150; u <= 610; u += 23) {
        const a = P(u, Z.roadV1);
        const b = P(u, 250);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (let v = Z.roadV1; v <= 250; v += 23) {
        const a = P(150, v);
        const b = P(610, v);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // 中央六角形廣場（深藍框 × 彩色節點，地面平貼）
      const pc = room.plaza || { u: 360, v: 210 };
      const hexPts = (r) => {
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI / 3) * i + Math.PI / 6;
          pts.push(P(pc.u + Math.cos(ang) * r, pc.v + Math.sin(ang) * r));
        }
        return pts;
      };
      const pathHex = (pts) => {
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.closePath();
      };
      const outer = hexPts(40);
      pathHex(outer);
      ctx.fillStyle = "#f4f6f9";
      ctx.fill();
      ctx.strokeStyle = "#22406e";
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.save();
      ctx.strokeStyle = "rgba(34, 64, 110, 0.25)";
      ctx.lineWidth = 1.2;
      [28, 16].forEach((r) => {
        pathHex(hexPts(r));
        ctx.stroke();
      });
      const center = P(pc.u, pc.v);
      outer.forEach((p) => {
        ctx.beginPath();
        ctx.moveTo(center.x, center.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      });
      ctx.restore();
      const nodeCols = ["#f0c43a", "#e2574c", "#4fb07a", "#5b8bd9", "#9b6cc8", "#f28c38"];
      outer.forEach((p, i) => {
        ctx.fillStyle = nodeCols[i];
        ctx.strokeStyle = "#22406e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 6, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // 騎樓前停放的機車（每兩棟房子之間）
      const scooter = (u, v, col) => {
        const p = P(u, v);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = "rgba(20, 24, 30, 0.25)";
        ctx.beginPath();
        ctx.ellipse(0, 3, 13, 4, -0.52, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(0.52);
        ctx.fillStyle = "#2b2f36";
        ctx.beginPath();
        ctx.arc(-8, 0, 3.4, 0, Math.PI * 2);
        ctx.arc(8, 0, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col;
        this._roundRect(ctx, -10, -9, 20, 8, 4);
        ctx.fill();
        ctx.fillStyle = "#3a3f47";
        this._roundRect(ctx, -5, -12, 9, 3.5, 2);
        ctx.fill();
        ctx.fillStyle = "#9aa3ad";
        ctx.fillRect(7, -16, 2, 8);
        ctx.restore();
      };
      const cols = ["#e2574c", "#4fb07a", "#f0c43a", "#5b8bd9", "#f2f2f2", "#e2574c"];
      (room.houses || []).forEach((h, i) => {
        if (!h.iso || i === room.houses.length - 1) return;
        const u = h.iso.u1 + 7;
        scooter(u - 3, 100, cols[i % cols.length]);
        scooter(u + 3, 108, cols[(i + 2) % cols.length]);
      });
    }

    _drawCampusBanner(ctx, b) {
      // 白色圓角標題卡（深藍框）＋橘色副標膠囊
      ctx.fillStyle = "rgba(30, 58, 107, 0.16)";
      this._roundRect(ctx, b.x + 4, b.y + 6, b.w, b.h, 18);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      this._roundRect(ctx, b.x, b.y, b.w, b.h, 18);
      ctx.fill();
      ctx.strokeStyle = "#1e3a6b";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = "#1e3a6b";
      ctx.font = "900 18px 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(b.title, b.x + b.w / 2, b.y + 27);

      if (b.subtitle) {
        ctx.font = "800 12px 'Noto Sans TC', sans-serif";
        const pw = ctx.measureText(b.subtitle).width + 26;
        ctx.fillStyle = "#c4521a";
        this._roundRect(ctx, b.x + b.w / 2 - pw / 2, b.y + 38, pw, 21, 999);
        ctx.fill();
        ctx.fillStyle = "#f2702a";
        this._roundRect(ctx, b.x + b.w / 2 - pw / 2, b.y + 36, pw, 21, 999);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillText(b.subtitle, b.x + b.w / 2, b.y + 51);
      }
    }

    _drawHouse(ctx, h) {
      const room = this.roomManager.currentRoom;
      if (!h.iso || !room || !room.iso) return;
      const P = h.P || room.iso.P;
      const { u0, u1, v0, v1, H, idx } = h.iso;
      const isNear = this._isNear("house", h);
      const glow = 0.5 + 0.5 * Math.sin(this.time * 4);

      const stats = typeof SH.getBookStats === "function" ? SH.getBookStats(h.bookId) : { rooms: h.roomCount || 6, total: 0, done: 0 };
      const isReady = stats.total > 0;
      const allClear = isReady && stats.done >= stats.total;
      const accent = h.roofColor || "#4a8fb8";

      const up = (p, dz) => ({ x: p.x, y: p.y - dz });
      const poly = (pts, fill, stroke, lw) => {
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.closePath();
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lw || 1;
          ctx.stroke();
        }
      };
      // 正面（朝馬路）上的點：s 沿街 0~1、z 高度
      const F = (s, z) => up(P(u0 + (u1 - u0) * s, v1), z);
      const fq = (s0, s1, z0, z1, fill, stroke, lw) => poly([F(s0, z0), F(s1, z0), F(s1, z1), F(s0, z1)], fill, stroke, lw);
      // 右側面上的點：t 往後 0~1
      const S = (t, z) => up(P(u1, v1 + (v0 - v1) * t), z);
      const sq = (t0, t1, z0, z1, fill) => poly([S(t0, z0), S(t1, z0), S(t1, z1), S(t0, z1)], fill);

      const a = P(u0, v1);
      const b = P(u1, v1);
      const c = P(u1, v0);
      const d = P(u0, v0);

      // 地面陰影（往右後方投射）
      poly([b, P(u1 + 14, v1 - 4), P(u1 + 14, v0 + 4), c], "rgba(30, 50, 30, 0.22)");

      // 靠近／已開放時的地面光暈
      if (isNear || isReady) {
        const col = isNear
          ? "rgba(60, 198, 163, 0.95)"
          : allClear
            ? "rgba(255, 216, 74, 0.8)"
            : `rgba(255, 216, 74, ${0.35 + glow * 0.35})`;
        poly([P(u0 - 4, v1 + 6), P(u1 + 4, v1 + 6), P(u1 + 4, v0 - 4), P(u0 - 4, v0 - 4)], null, col, isNear ? 4 : 2.5);
      }

      // 牆體三面
      poly([b, c, up(c, H), up(b, H)], "#c7beae");
      poly([a, b, up(b, H), up(a, H)], "#efe9de");
      poly([up(a, H), up(b, H), up(c, H), up(d, H)], "#f5f1e9");
      // 女兒牆邊線
      poly([up(a, H), up(b, H), up(c, H)], null, "#a59b8a", 1.5);
      ctx.beginPath();
      ctx.moveTo(up(a, H).x, up(a, H).y);
      ctx.lineTo(up(d, H).x, up(d, H).y);
      ctx.lineTo(up(c, H).x, up(c, H).y);
      ctx.strokeStyle = "#d8d0c2";
      ctx.stroke();

      // 一樓：櫥窗 × 大門 × 店招 × 遮雨棚
      const g = 34;
      const glass = isReady ? "#fff1c4" : "#cfe5f2";
      fq(0.06, 0.36, 3, g - 6, "#5b636b");
      fq(0.08, 0.34, 5, g - 8, glass);
      fq(0.64, 0.94, 3, g - 6, "#5b636b");
      fq(0.66, 0.92, 5, g - 8, glass);
      fq(0.41, 0.59, 0, g - 4, "#4a3a2c");
      fq(0.43, 0.57, 0, g - 6, h.doorColor || "#a76c3d");
      fq(0.45, 0.55, g - 18, g - 8, "rgba(205, 230, 245, 0.8)");
      const knob = F(0.54, 12);
      ctx.fillStyle = "#ffd84a";
      ctx.beginPath();
      ctx.arc(knob.x, knob.y, 2, 0, Math.PI * 2);
      ctx.fill();
      // 店招帶
      fq(0, 1, g, g + 10, this._shade(accent, -0.1));
      fq(0.08, 0.3, g + 3, g + 7, "rgba(255,255,255,0.85)");
      fq(0.7, 0.92, g + 3, g + 7, "rgba(255,255,255,0.85)");
      // 條紋遮雨棚（從牆面往外伸）
      const out = (p) => ({ x: p.x - 7, y: p.y + 4 });
      for (let i = 0; i < 6; i++) {
        const s0 = 0.36 + (0.28 / 6) * i;
        const s1 = s0 + 0.28 / 6;
        poly([F(s0, g - 1), F(s1, g - 1), out(F(s1, g - 9)), out(F(s0, g - 9))], i % 2 ? "#fbfaf6" : accent);
      }

      // 樓上各層：四扇鐵窗＋冷氣機
      const floors = h.iso.floors || Math.max(2, Math.floor((H - g - 14) / 28));
      const floorH = (H - g - 14) / floors;
      for (let f = 0; f < floors; f++) {
        const z0 = g + 14 + f * floorH + 5;
        const z1 = z0 + floorH - 10;
        for (let w = 0; w < 4; w++) {
          const s0 = 0.07 + w * 0.225;
          const s1 = s0 + 0.16;
          fq(s0 - 0.012, s1 + 0.012, z0 - 2, z1 + 2, "#5b636b");
          fq(s0, s1, z0, z1, isReady ? "#ffe9a8" : "#bcdcf0");
          // 鐵窗直條
          ctx.strokeStyle = "rgba(70, 78, 86, 0.75)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let k = 1; k < 4; k++) {
            const sk = s0 + ((s1 - s0) * k) / 4;
            const p0 = F(sk, z0);
            const p1 = F(sk, z1);
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
          }
          ctx.stroke();
        }
        if ((f + idx) % 2 === 0) fq(0.3, 0.4, z0 - 9, z0 - 3, "#f4f4f2", "#a3a6a8", 1);
      }

      // 側面小窗
      for (let f = 0; f < floors; f++) {
        const z0 = g + 14 + f * floorH + 6;
        sq(0.25, 0.45, z0, z0 + floorH - 12, "#93a9b8");
        sq(0.6, 0.8, z0, z0 + floorH - 12, "#93a9b8");
      }
      sq(0.2, 0.8, 4, g - 8, "#a9a090");

      // 頂樓鐵皮加蓋（主題色）
      const ru0 = u0 + 10;
      const ru1 = u0 + 58;
      const rv0 = v0 + 8;
      const rv1 = v0 + 52;
      const RH = 18;
      const ra = up(P(ru0, rv1), H);
      const rb = up(P(ru1, rv1), H);
      const rc = up(P(ru1, rv0), H);
      const rd = up(P(ru0, rv0), H);
      poly([rb, rc, up(rc, RH), up(rb, RH)], this._shade(accent, -0.25));
      poly([ra, rb, up(rb, RH), up(ra, RH)], this._shade(accent, -0.05));
      poly([up(ra, RH), up(rb, RH), up(rc, RH + 4), up(rd, RH + 4)], this._shade(accent, 0.15));
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 1;
      for (let k = 1; k < 6; k++) {
        const pu = ru0 + ((ru1 - ru0) * k) / 6;
        const p0 = up(P(pu, rv1), H + RH);
        const p1 = up(P(pu, rv0), H + RH + 4);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }

      // 頂樓水塔
      const tp = up(P(u1 - 18, v0 + 22), H);
      ctx.fillStyle = "#6f767e";
      ctx.fillRect(tp.x - 8, tp.y - 10, 2.5, 10);
      ctx.fillRect(tp.x + 6, tp.y - 10, 2.5, 10);
      ctx.fillStyle = "#b9bfc5";
      ctx.fillRect(tp.x - 10, tp.y - 30, 20, 20);
      ctx.fillStyle = "#9aa1a8";
      ctx.beginPath();
      ctx.ellipse(tp.x, tp.y - 10, 10, 3.5, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = "#dfe3e6";
      ctx.beginPath();
      ctx.ellipse(tp.x, tp.y - 30, 10, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 屋頂年級招牌（G7 上 ～ G9 下）＋開放進度
      const sg = h.sign;
      const scx = sg.x + sg.w / 2;
      ctx.fillStyle = "#4b535c";
      ctx.fillRect(scx - 50, sg.y + sg.h - 2, 3, 12);
      ctx.fillRect(scx + 47, sg.y + sg.h - 2, 3, 12);
      ctx.fillStyle = "rgba(20, 30, 50, 0.2)";
      this._roundRect(ctx, sg.x + 3, sg.y + 4, sg.w, sg.h, 11);
      ctx.fill();
      ctx.fillStyle = "#1e3a6b";
      this._roundRect(ctx, sg.x, sg.y, sg.w, sg.h, 11);
      ctx.fill();
      ctx.strokeStyle = isNear ? "#3cc6a3" : isReady ? "#ffd84a" : "rgba(255,255,255,0.35)";
      ctx.lineWidth = isNear ? 3 : 2;
      ctx.stroke();
      // 開放中的房子，招牌燈泡一棟接一棟亮起；建造中的不亮
      if (isReady) SH.PixelFx.marquee(ctx, sg, this._sinceEnter() - 0.4 - idx * 0.15 - (h.street || 0) * 0.3, allClear ? ["#ffd84a", "#ff6fb1", "#6fe3ff"] : ["#ffd84a"]);

      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${h.P ? 15 : 16}px 'Noto Sans TC', sans-serif`;
      ctx.fillText(h.title, scx, sg.y + 20, sg.w - 12);
      const badgeText = h.P
        ? isReady
          ? `★ ${stats.done}/${stats.total} 實驗`
          : "🚧 建造中"
        : isReady ? `★ ${stats.rooms}間房 · ${stats.done}/${stats.total}實驗` : `🚧 ${stats.rooms} 間房 · 建造中`;
      ctx.fillStyle = isReady ? "#ffd27a" : "#cbd6e6";
      ctx.font = `800 ${h.P ? 13 : 11.5}px 'Noto Sans TC', sans-serif`;
      ctx.fillText(badgeText, scx, sg.y + 38);
    }

    /** 將 #rrggbb 顏色調亮（amt>0）或調暗（amt<0） */
    _shade(hex, amt) {
      const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
      if (!m) return hex;
      const n = parseInt(m[1], 16);
      const f = (c) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
      const r = f((n >> 16) & 255);
      const g = f((n >> 8) & 255);
      const b = f(n & 255);
      return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
    }

    /* ======================================================================
       室內大廳與章節實驗室繪製
       ====================================================================== */
    _drawFloor(ctx, room) {
      const baseColor = room.floorColor || "#e7d7bc";
      const plankLine = room.floorLineColor || "#d7c3a1";
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, WALL_H, WORLD_W, WORLD_H - WALL_H);

      // 溫暖木質拼板線條
      ctx.strokeStyle = plankLine;
      ctx.lineWidth = 1.2;
      for (let y = WALL_H + 34; y < WORLD_H; y += 34) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WORLD_W, y);
        ctx.stroke();
      }
      for (let row = 0; row < 16; row++) {
        const y = WALL_H + row * 34;
        const offset = (row % 2) * 75;
        for (let x = offset; x < WORLD_W; x += 150) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 34);
          ctx.stroke();
        }
      }

      // 暖陽光斜射光束
      const sunGrad = ctx.createLinearGradient(0, WALL_H, 420, WORLD_H);
      sunGrad.addColorStop(0, "rgba(255, 246, 214, 0.28)");
      sunGrad.addColorStop(1, "rgba(255, 246, 214, 0)");
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.moveTo(70, WALL_H);
      ctx.lineTo(310, WALL_H);
      ctx.lineTo(520, WORLD_H);
      ctx.lineTo(180, WORLD_H);
      ctx.closePath();
      ctx.fill();

      // 中央圓形地毯
      if (room.rug) {
        const rg = room.rug;
        ctx.save();
        ctx.fillStyle = rg.color || "#d6e5dc";
        ctx.strokeStyle = rg.border || "#7ba38f";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(rg.x, rg.y, rg.rx, rg.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.setLineDash([7, 6]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(rg.x, rg.y, rg.rx - 12, rg.ry - 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 房間外框木頭踢腳線
      ctx.strokeStyle = "#8a6d4b";
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, WORLD_W - 14, WORLD_H - 14);
    }

    _drawWalls(ctx, room) {
      ctx.fillStyle = room.wallColor || "#f5ebd8";
      ctx.fillRect(14, 14, WORLD_W - 28, WALL_H - 14);

      ctx.fillStyle = "#c9a87c";
      ctx.fillRect(14, WALL_H - 22, WORLD_W - 28, 22);

      const grad = ctx.createLinearGradient(0, WALL_H, 0, WALL_H + 18);
      grad.addColorStop(0, "rgba(60, 42, 22, 0.22)");
      grad.addColorStop(1, "rgba(60, 42, 22, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(14, WALL_H, WORLD_W - 28, 18);
    }

    _drawRoomDecor(ctx, room) {
      if (room.board) {
        const b = room.board;
        ctx.fillStyle = "#8c6239";
        this._roundRect(ctx, b.x - 6, b.y - 6, b.w + 12, b.h + 12, 8);
        ctx.fill();
        ctx.fillStyle = "#2c4636";
        this._roundRect(ctx, b.x, b.y, b.w, b.h, 5);
        ctx.fill();
        ctx.fillStyle = "#b58958";
        ctx.fillRect(b.x + 10, b.y + b.h + 1, b.w - 20, 6);
        if (room.id === "lobby") SH.PixelFx.marquee(ctx, { x: b.x - 3, y: b.y - 3, w: b.w + 6, h: b.h + 6 }, this._sinceEnter() - 0.3, ["#ffd84a"]);

        ctx.fillStyle = "#f4f2e8";
        ctx.font = "900 17px 'Noto Sans TC', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(b.title, b.x + b.w / 2, b.y + 32);

        if (b.subtitle) {
          ctx.fillStyle = "#b7d9c4";
          ctx.font = "500 12px 'Noto Sans TC', sans-serif";
          ctx.fillText(b.subtitle, b.x + b.w / 2, b.y + 56);
        }
      }

      (room.windows || []).forEach((w) => {
        ctx.fillStyle = "#9b7653";
        this._roundRect(ctx, w.x - 4, w.y - 4, w.w + 8, w.h + 8, 6);
        ctx.fill();
        ctx.fillStyle = "#cde8f6";
        this._roundRect(ctx, w.x, w.y, w.w, w.h, 3);
        ctx.fill();
        ctx.strokeStyle = "#f5ebd8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(w.x + w.w / 2, w.y);
        ctx.lineTo(w.x + w.w / 2, w.y + w.h);
        ctx.moveTo(w.x, w.y + w.h / 2);
        ctx.lineTo(w.x + w.w, w.y + w.h / 2);
        ctx.stroke();
      });

      (room.posters || []).forEach((p) => {
        ctx.fillStyle = p.bg || "#fffaf0";
        ctx.strokeStyle = "#8a6d4b";
        ctx.lineWidth = 2;
        this._roundRect(ctx, p.x, p.y, p.w, p.h, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#1d3544";
        ctx.font = "800 12px 'Noto Sans TC', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(p.title, p.x + p.w / 2, p.y + 22);

        if (p.lines) {
          ctx.fillStyle = "#5b656e";
          ctx.font = "500 10px 'Noto Sans TC', sans-serif";
          p.lines.forEach((ln, idx) => {
            ctx.fillText(ln, p.x + p.w / 2, p.y + 40 + idx * 14);
          });
        }
      });
    }

    _drawDoors(ctx, room) {
      (room.doors || []).forEach((d) => {
        const isNear = this.nearest && this.nearest.kind === "door" && this.nearest.item === d;
        const locked = Boolean(d.locked);
        const isExit = d.targetRoom === "campus";

        if (isNear && !locked) {
          ctx.save();
          ctx.fillStyle = "rgba(60, 198, 163, 0.32)";
          this._roundRect(ctx, d.x - 8, d.y - 6, d.w + 16, d.h + 16, 12);
          ctx.fill();
          ctx.restore();
        }

        // 門框
        ctx.fillStyle = locked ? "#7e7569" : isExit ? "#2d5d47" : "#7c5130";
        this._roundRect(ctx, d.x, d.y, d.w, d.h, 8);
        ctx.fill();

        // 門板
        ctx.fillStyle = locked ? "#a99f91" : d.color || "#b97a45";
        this._roundRect(ctx, d.x + 6, d.y + 6, d.w - 12, d.h - 10, 5);
        ctx.fill();

        // 門把
        ctx.fillStyle = "#ffd84a";
        ctx.beginPath();
        ctx.arc(d.x + d.w - 16, d.y + d.h / 2 + 2, 4, 0, Math.PI * 2);
        ctx.fill();

        // 自動撐寬門牌標籤（避免 4~7 門文字超出）
        const plateY = d.y > 450 ? d.y - 25 : d.y - 24;
        const displayLabel = d.shortLabel || d.label;
        ctx.font = "800 11px 'Noto Sans TC', sans-serif";
        const textW = ctx.measureText(displayLabel).width;
        const plateW = Math.min(182, Math.max(d.w + 26, textW + 18));
        const plateX = d.x + d.w / 2 - plateW / 2;

        ctx.fillStyle = locked ? "#49433c" : isExit ? "#1d4a37" : "#1c3342";
        this._roundRect(ctx, plateX, plateY, plateW, 22, 6);
        ctx.fill();

        ctx.fillStyle = locked ? "#d7cfc2" : "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText(displayLabel, d.x + d.w / 2, plateY + 15);

        // 狀態小字
        ctx.fillStyle = locked ? "#5a5248" : isExit ? "#fef5d4" : "#fffaf0";
        ctx.font = "700 10px 'Noto Sans TC', sans-serif";
        ctx.fillText(locked ? "🚧 建造中" : d.badge || "點擊進入", d.x + d.w / 2, d.y + d.h - 10);
      });
    }

    _drawFurniture(ctx, f) {
      // 戶外樹木（微縮模型風：圓潤分層樹冠 × 左上受光）
      if (f.type === "tree") {
        const cx = f.x + f.w / 2;
        const by = f.y + f.h;
        const r = f.w / 2;
        ctx.fillStyle = "rgba(30, 60, 30, 0.25)";
        ctx.beginPath();
        ctx.ellipse(cx + 6, by - 2, r * 0.8, r * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#7a5233";
        ctx.fillRect(cx - 3.5, by - 16, 7, 15);
        const blob = (yy, rr, dark, mid, light) => {
          ctx.fillStyle = dark;
          ctx.beginPath();
          ctx.arc(cx, yy, rr, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = mid;
          ctx.beginPath();
          ctx.arc(cx - rr * 0.18, yy - rr * 0.18, rr * 0.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = light;
          ctx.beginPath();
          ctx.arc(cx - rr * 0.38, yy - rr * 0.4, rr * 0.32, 0, Math.PI * 2);
          ctx.fill();
        };
        blob(by - 22, r * 0.72, "#2f7a3e", "#47a052", "#74c46c");
        blob(by - 22 - r * 0.62, r * 0.6, "#2f7a3e", "#4dab57", "#7fcd74");
        return;
      }

      // 電線桿兼路燈
      if (f.type === "pole") {
        const cx = f.x + f.w / 2;
        const by = f.y + f.h;
        ctx.fillStyle = "rgba(32, 42, 24, 0.22)";
        ctx.beginPath();
        ctx.ellipse(cx + 3, by, 8, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#7d858d";
        ctx.fillRect(cx - 2.5, f.y + 6, 5, f.h - 6);
        ctx.fillStyle = "#5d656d";
        ctx.fillRect(cx - 12, f.y + 10, 24, 3);
        ctx.fillStyle = "#e9eef2";
        [-10, 0, 10].forEach((dx) => ctx.fillRect(cx + dx - 1.5, f.y + 6, 3, 4));
        // 路燈彎臂
        ctx.strokeStyle = "#7d858d";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, f.y + 30);
        ctx.quadraticCurveTo(cx - 2, f.y + 22, cx - 12, f.y + 22);
        ctx.stroke();
        ctx.fillStyle = "#3f474f";
        this._roundRect(ctx, cx - 18, f.y + 19, 10, 5, 2);
        ctx.fill();
        SH.PixelFx.lamp(ctx, cx - 13, f.y + 27, by, this._sinceEnter() - 0.3 - (f.order || 0) * 0.35);
        return;
      }

      // 公布欄
      if (f.type === "board") {
        const x = f.x;
        const y = f.y;
        ctx.fillStyle = "rgba(30, 40, 30, 0.22)";
        ctx.beginPath();
        ctx.ellipse(x + f.w / 2 + 6, y + f.h, f.w / 2, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#6c4a2e";
        ctx.fillRect(x + 6, y + 18, 4, f.h - 18);
        ctx.fillRect(x + f.w - 10, y + 18, 4, f.h - 18);
        ctx.fillStyle = "#1e3a6b";
        ctx.beginPath();
        ctx.moveTo(x - 2, y + 4);
        ctx.lineTo(x + f.w + 2, y + 4);
        ctx.lineTo(x + f.w - 2, y - 3);
        ctx.lineTo(x + 2, y - 3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#c49a66";
        ctx.fillRect(x, y + 4, f.w, 26);
        ctx.fillStyle = "#e9d9b8";
        ctx.fillRect(x + 4, y + 7, f.w - 8, 20);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x + 8, y + 9, 16, 12);
        ctx.fillStyle = "#ffe08a";
        ctx.fillRect(x + 28, y + 10, 14, 10);
        ctx.fillStyle = "#cfe5f2";
        ctx.fillRect(x + 46, y + 9, 14, 13);
        return;
      }

      // 長椅
      if (f.type === "bench") {
        const x = f.x;
        const y = f.y;
        ctx.fillStyle = "rgba(30, 40, 30, 0.22)";
        ctx.fillRect(x + 4, y + f.h - 3, f.w, 3);
        ctx.fillStyle = "#5d4129";
        ctx.fillRect(x + 4, y + 10, 3, 12);
        ctx.fillRect(x + f.w - 7, y + 10, 3, 12);
        ctx.fillStyle = "#b9824f";
        this._roundRect(ctx, x, y, f.w, 5, 2);
        ctx.fill();
        this._roundRect(ctx, x, y + 8, f.w, 5, 2);
        ctx.fill();
        return;
      }

      // 紅色郵筒
      if (f.type === "mailbox") {
        const x = f.x;
        const y = f.y;
        ctx.fillStyle = "rgba(30, 40, 30, 0.25)";
        ctx.beginPath();
        ctx.ellipse(x + 10, y + f.h, 10, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#a8241f";
        ctx.fillRect(x + 10, y + 2, 6, f.h - 2);
        ctx.fillStyle = "#cf352e";
        this._roundRect(ctx, x, y, 12, f.h, 4);
        ctx.fill();
        ctx.fillStyle = "#e8524a";
        this._roundRect(ctx, x, y, 14, 6, 3);
        ctx.fill();
        ctx.fillStyle = "#3a1e1c";
        ctx.fillRect(x + 2, y + 10, 8, 2);
        return;
      }

      // 公車亭（條紋頂棚＋站牌）
      if (f.type === "busstop") {
        const x = f.x;
        const y = f.y;
        const w = f.w;
        ctx.fillStyle = "rgba(30, 40, 30, 0.22)";
        ctx.beginPath();
        ctx.ellipse(x + w / 2 + 8, y + f.h, w / 2, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1e3a6b";
        ctx.fillRect(x + 4, y + 26, w - 8, f.h - 30);
        ctx.fillStyle = "rgba(205, 230, 245, 0.85)";
        ctx.fillRect(x + 8, y + 28, w - 16, f.h - 40);
        ctx.fillStyle = "#3b4c57";
        this._roundRect(ctx, x + 10, y + f.h - 12, w - 20, 5, 2);
        ctx.fill();
        for (let i = 0; i < 7; i++) {
          ctx.fillStyle = i % 2 ? "#fbfaf6" : "#f2702a";
          ctx.beginPath();
          const sx = x + (w / 7) * i;
          ctx.moveTo(sx, y + 12);
          ctx.lineTo(sx + w / 7, y + 12);
          ctx.lineTo(sx + w / 7 - 3, y + 26);
          ctx.lineTo(sx - 3, y + 26);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = "#1e3a6b";
        ctx.fillRect(x - 2, y + 8, w + 2, 5);
        ctx.fillStyle = "#1e3a6b";
        this._roundRect(ctx, x + w * 0.3, y - 4, w * 0.4, 13, 4);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 8px 'Noto Sans TC', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("公車站", x + w / 2, y + 6);
        return;
      }

      // 柔和陰影
      ctx.fillStyle = "rgba(50, 35, 20, 0.16)";
      this._roundRect(ctx, f.x + 5, f.y + 8, f.w, f.h, 8);
      ctx.fill();

      if (f.type === "plant") {
        ctx.fillStyle = "#b86b43";
        ctx.beginPath();
        ctx.arc(f.x + f.w / 2, f.y + f.h / 2 + 4, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3f8f5f";
        ctx.beginPath();
        ctx.arc(f.x + f.w / 2 - 7, f.y + f.h / 2 - 5, 11, 0, Math.PI * 2);
        ctx.arc(f.x + f.w / 2 + 8, f.y + f.h / 2 - 4, 10, 0, Math.PI * 2);
        ctx.arc(f.x + f.w / 2, f.y + f.h / 2 - 11, 11, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      if (f.type === "bookshelf") {
        ctx.fillStyle = "#8a5c37";
        this._roundRect(ctx, f.x, f.y, f.w, f.h, 6);
        ctx.fill();
        ctx.fillStyle = "#a8764a";
        this._roundRect(ctx, f.x + 5, f.y + 5, f.w - 10, f.h - 14, 4);
        ctx.fill();
        const bookColors = ["#e16259", "#3cc6a3", "#f28c38", "#5b8bd9", "#ffd84a"];
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = bookColors[i % bookColors.length];
          ctx.fillRect(f.x + 10 + i * 13, f.y + 9, 9, f.h - 22);
        }
        return;
      }

      ctx.fillStyle = f.color || "#c79b6b";
      this._roundRect(ctx, f.x, f.y, f.w, f.h, 8);
      ctx.fill();
      ctx.strokeStyle = "#8d653d";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    _drawStation(ctx, s) {
      const isNear = this.nearest && this.nearest.kind === "station" && this.nearest.item === s;
      const comingSoon = Boolean(s.comingSoon);
      const done = !comingSoon && SH.Progress.isDone(s.expId);
      const glow = 0.5 + 0.5 * Math.sin(this.time * 4.5);

      // 互動脈動光暈
      ctx.save();
      ctx.strokeStyle = isNear
        ? "rgba(60, 198, 163, 0.95)"
        : comingSoon
          ? `rgba(148, 179, 200, ${0.35 + glow * 0.25})`
          : done
            ? "rgba(255, 216, 74, 0.55)"
            : `rgba(242, 140, 56, ${0.32 + glow * 0.35})`;
      ctx.lineWidth = isNear ? 4 : 2.5;
      this._roundRect(ctx, s.x - 6, s.y - 6, s.w + 12, s.h + 12, 14);
      ctx.stroke();
      ctx.restore();

      // 桌底陰影與桌腳
      ctx.fillStyle = "rgba(42, 30, 18, 0.22)";
      this._roundRect(ctx, s.x + 6, s.y + 12, s.w, s.h, 10);
      ctx.fill();

      ctx.fillStyle = "#6e4e31";
      this._roundRect(ctx, s.x, s.y + 10, s.w, s.h, 10);
      ctx.fill();

      // 實驗台桌面
      ctx.fillStyle = comingSoon ? "#2b3e4b" : "#1f3d4f";
      this._roundRect(ctx, s.x, s.y, s.w, s.h - 4, 10);
      ctx.fill();

      ctx.strokeStyle = "#d9c7a7";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.09)";
      ctx.lineWidth = 1;
      for (let gx = s.x + 18; gx < s.x + s.w - 8; gx += 18) {
        ctx.beginPath();
        ctx.moveTo(gx, s.y + 4);
        ctx.lineTo(gx, s.y + s.h - 8);
        ctx.stroke();
      }
      ctx.restore();

      ctx.font = "30px 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(s.icon || "🔬", s.x + s.w / 2, s.y + s.h / 2 + 6);

      // 頂部實驗牌
      ctx.fillStyle = comingSoon ? "#3f5361" : done ? "#1f7a5c" : "#172b3a";
      this._roundRect(ctx, s.x - 6, s.y - 26, s.w + 12, 22, 7);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "800 11px 'Noto Sans TC', sans-serif";
      ctx.fillText((done ? "★ " : "") + s.label, s.x + s.w / 2, s.y - 11);

      // 底部操作標籤
      ctx.fillStyle = "#f3efe6";
      ctx.font = "700 10px 'Noto Sans TC', sans-serif";
      ctx.fillText(s.sublabel || "點擊操作儀器", s.x + s.w / 2, s.y + s.h - 12);
    }

    _drawNpc(ctx, n) {
      const bob = Math.sin(this.time * 2.4) * 1.4;
      const footY = n.y + 18;
      const img = getMascot(n.pose || "point");

      ctx.fillStyle = "rgba(40, 28, 16, 0.24)";
      ctx.beginPath();
      ctx.ellipse(n.x, footY, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      let topY;
      if (img) {
        const h = n.size || 96;
        const w = (img.naturalWidth / img.naturalHeight) * h;
        topY = footY - h + 4 + bob;
        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.25)";
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        ctx.drawImage(img, n.x - w / 2, topY, w, h);
        ctx.restore();
      } else {
        // 圖片還沒載入時的簡易備援
        const x = n.x;
        const y = n.y + bob;
        ctx.fillStyle = "#dcebf5";
        this._roundRect(ctx, x - 14, y - 4, 28, 22, 9);
        ctx.fill();
        ctx.fillStyle = "#f9d6b8";
        ctx.beginPath();
        ctx.arc(x, y - 16, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3b2a20";
        ctx.beginPath();
        ctx.arc(x, y - 20, 15, Math.PI, Math.PI * 2);
        ctx.fill();
        topY = y - 34;
      }

      if (n.hideName) return;
      ctx.fillStyle = "#2c4636";
      this._roundRect(ctx, n.x - 42, topY - 26, 84, 24, 999);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "800 14px 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(n.name, n.x, topY - 9);
    }

    /** 學生角色：制服、書包、手臂擺動，四個方向各有正面／側面／背面 */
    _drawPlayer(ctx) {
      const p = this.player;
      const moving = p.isMoving;
      const ph = p.walkPhase || 0;
      const bounce = moving ? Math.abs(Math.sin(ph)) * 3 : Math.sin(this.time * 2.2) * 0.6;
      const swing = moving ? Math.sin(ph) : 0;
      const f = p.facing || "down";
      const side = f === "left" ? -1 : f === "right" ? 1 : 0;
      const x = p.x;
      const y = p.y - bounce;

      const SKIN = "#ffdcc0";
      const SKIN_SH = "#f0bf9c";
      const HAIR = "#2a2226";
      const SHIRT = "#fbfbf7";
      const SHIRT_SH = "#dfe3e8";
      const NAVY = "#24364f";
      const BAG = "#e8774a";
      const BAG_DK = "#b9552f";
      const OUT = "rgba(40, 30, 25, 0.55)";

      // 影子
      ctx.fillStyle = "rgba(35, 25, 16, 0.25)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 19, 15, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      const drawLeg = (lx, offset) => {
        // 小腿＋白襪＋球鞋
        ctx.fillStyle = SKIN;
        this._roundRect(ctx, lx - 2.6, y + 9 + offset * 0.4, 5.2, 8, 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(lx - 2.6, y + 14.5 + offset * 0.4, 5.2, 2.2);
        ctx.fillStyle = "#3a3f4a";
        this._roundRect(ctx, lx - 3.6 + side * 1.2, y + 16.2 + offset * 0.4, 7.2 + Math.abs(side) * 1.5, 3.8, 2);
        ctx.fill();
      };
      const drawArm = (ax, dir, offset, behind) => {
        ctx.save();
        ctx.translate(ax, y - 1);
        ctx.rotate(offset * 0.45 * dir);
        ctx.fillStyle = behind ? SHIRT_SH : SHIRT;
        this._roundRect(ctx, -3.4, -1, 6.8, 6.5, 3);
        ctx.fill();
        ctx.fillStyle = behind ? SKIN_SH : SKIN;
        this._roundRect(ctx, -2.6, 4.5, 5.2, 8.5, 2.6);
        ctx.fill();
        ctx.restore();
      };

      // 腿（走路時前後交錯）
      if (side === 0) {
        drawLeg(x - 4.5, swing * 2.2);
        drawLeg(x + 4.5, -swing * 2.2);
      } else {
        drawLeg(x - swing * 3.5, 0);
        drawLeg(x + swing * 3.5, 0);
      }

      // 側面時：遠側手臂＋書包在身後
      if (side !== 0) {
        drawArm(x - side * 1, 1, -swing, true);
        ctx.fillStyle = BAG;
        this._roundRect(ctx, x - side * 15 - 5, y - 6, 10, 17, 4);
        ctx.fill();
        ctx.fillStyle = BAG_DK;
        ctx.fillRect(x - side * 15 - 5, y + 3, 10, 2);
      }

      // 藍色短褲
      ctx.fillStyle = NAVY;
      this._roundRect(ctx, x - (side ? 7 : 9.5), y + 5, side ? 14 : 19, 7.5, 3);
      ctx.fill();

      // 白色制服上衣
      const bw = side ? 15 : 21;
      ctx.fillStyle = SHIRT;
      this._roundRect(ctx, x - bw / 2, y - 6, bw, 13.5, 5);
      ctx.fill();
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      if (f === "down") {
        // 海軍領、校徽、書包背帶
        ctx.fillStyle = NAVY;
        ctx.beginPath();
        ctx.moveTo(x - 6.5, y - 6);
        ctx.lineTo(x, y - 0.5);
        ctx.lineTo(x + 6.5, y - 6);
        ctx.lineTo(x + 3.5, y - 6);
        ctx.lineTo(x, y - 3);
        ctx.lineTo(x - 3.5, y - 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = BAG_DK;
        ctx.fillRect(x - 8.5, y - 5.5, 2.4, 12);
        ctx.fillRect(x + 6.1, y - 5.5, 2.4, 12);
        ctx.fillStyle = "#e16259";
        ctx.beginPath();
        ctx.arc(x + 3.2, y + 2.4, 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (f === "up") {
        // 背面：整個書包
        ctx.fillStyle = BAG;
        this._roundRect(ctx, x - 9, y - 6.5, 18, 16, 5);
        ctx.fill();
        ctx.strokeStyle = BAG_DK;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = BAG_DK;
        this._roundRect(ctx, x - 6, y + 1.5, 12, 5.5, 2);
        ctx.fill();
        ctx.fillStyle = "#ffd84a";
        ctx.fillRect(x - 1, y + 3, 2, 2.5);
      } else {
        ctx.fillStyle = NAVY;
        ctx.beginPath();
        ctx.moveTo(x + side * 1, y - 6);
        ctx.lineTo(x + side * 6, y - 6);
        ctx.lineTo(x + side * 3.5, y - 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = BAG_DK;
        ctx.fillRect(x - side * 4 - 1.2, y - 5.5, 2.4, 12);
      }

      // 手臂
      if (side === 0) {
        drawArm(x - 11.5, 1, swing, false);
        drawArm(x + 11.5, 1, -swing, false);
      } else {
        drawArm(x + side * 1.5, 1, swing, false);
      }

      // 頭
      const hx = x + side * 1.5;
      const hy = y - 17;
      ctx.fillStyle = SKIN;
      ctx.beginPath();
      ctx.arc(hx, hy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // 耳朵
      if (side !== 0) {
        ctx.fillStyle = SKIN_SH;
        ctx.beginPath();
        ctx.arc(hx - side * 4, hy + 1, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (f === "down") {
        ctx.fillStyle = SKIN;
        ctx.beginPath();
        ctx.arc(hx - 12.5, hy + 1.5, 2.8, 0, Math.PI * 2);
        ctx.arc(hx + 12.5, hy + 1.5, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // 頭髮
      ctx.fillStyle = HAIR;
      ctx.beginPath();
      if (f === "up") {
        ctx.arc(hx, hy, 13.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.14)";
        ctx.beginPath();
        ctx.ellipse(hx - 4, hy - 6, 5, 2.5, -0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (side !== 0) {
        ctx.arc(hx, hy - 1, 13.8, Math.PI * 1.02, Math.PI * 2.02);
        ctx.lineTo(hx + side * 13, hy - 3);
        ctx.fill();
        ctx.beginPath();
        // 後腦勺
        ctx.ellipse(hx - side * 6, hy - 1, 8.5, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // 瀏海
        ctx.beginPath();
        ctx.moveTo(hx - side * 2, hy - 12);
        ctx.quadraticCurveTo(hx + side * 13, hy - 12, hx + side * 12, hy - 3);
        ctx.quadraticCurveTo(hx + side * 6, hy - 6, hx + side * 1, hy - 5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.arc(hx, hy - 1.5, 13.8, Math.PI * 1.0, Math.PI * 2.0);
        ctx.fill();
        // 鋸齒瀏海
        ctx.beginPath();
        ctx.moveTo(hx - 13.6, hy - 1.5);
        ctx.lineTo(hx - 10, hy - 4);
        ctx.lineTo(hx - 8, hy + 0.5);
        ctx.lineTo(hx - 4.5, hy - 4.5);
        ctx.lineTo(hx - 1.5, hy - 0.5);
        ctx.lineTo(hx + 2, hy - 5);
        ctx.lineTo(hx + 5, hy - 0.5);
        ctx.lineTo(hx + 8.5, hy - 4.5);
        ctx.lineTo(hx + 11, hy - 0.5);
        ctx.lineTo(hx + 13.6, hy - 1.5);
        ctx.lineTo(hx + 13.6, hy - 6);
        ctx.lineTo(hx - 13.6, hy - 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.beginPath();
        ctx.ellipse(hx - 5, hy - 9.5, 4.5, 2, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // 臉（眨眼）
      if (f !== "up") {
        const blink = (this.time % 3.6) > 3.45;
        const eyes = side === 0 ? [-4.6, 4.6] : [side * 6.5];
        eyes.forEach((dx) => {
          const cx = hx + dx;
          const cy = hy + 2.5;
          if (blink) {
            ctx.strokeStyle = "#1c1c1c";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(cx - 2, cy);
            ctx.lineTo(cx + 2, cy);
            ctx.stroke();
          } else {
            ctx.fillStyle = "#1c1c1c";
            ctx.beginPath();
            ctx.ellipse(cx, cy, 2, 2.6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(cx + 0.7, cy - 1, 0.8, 0, Math.PI * 2);
            ctx.fill();
          }
        });
        // 腮紅
        ctx.fillStyle = "rgba(240, 120, 110, 0.35)";
        ctx.beginPath();
        if (side === 0) {
          ctx.ellipse(hx - 8, hy + 6.5, 2.6, 1.6, 0, 0, Math.PI * 2);
          ctx.ellipse(hx + 8, hy + 6.5, 2.6, 1.6, 0, 0, Math.PI * 2);
        } else {
          ctx.ellipse(hx + side * 6, hy + 6.5, 2.6, 1.6, 0, 0, Math.PI * 2);
        }
        ctx.fill();
        // 嘴巴
        ctx.strokeStyle = "#8a4a3a";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const mx = hx + side * 8;
        ctx.arc(mx, hy + 6.5, 2.2, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }

    _roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  SH.HouseEngine = HouseEngine;
})(window);
