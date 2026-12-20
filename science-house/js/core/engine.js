/**
 * engine.js｜2.5D 溫暖繪本風 Canvas 繪製引擎（支援戶外六屋科學園區 × 室內教室大廳與章節實驗室）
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
     * 直式手機：畫面放大約 2 倍，鏡頭跟著角色左右移動（camera 模式）。
     */
    fit() {
      const wrap = this.canvas.parentElement;
      if (!wrap) return;
      const cs = global.getComputedStyle(wrap);
      const availW = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const availH = wrap.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (availW <= 0 || availH <= 0) return;

      const portraitPhone = availW < 700 && availH > availW * 1.05;
      let scale;
      let cssW;
      let cssH;
      if (portraitPhone) {
        // 一次看到約 540 寬的世界（整張地圖的一半），高度整張放得下
        scale = Math.min(availW / 540, availH / WORLD_H);
        cssW = Math.floor(availW);
        cssH = Math.floor(Math.min(availH, WORLD_H * scale));
      } else {
        scale = Math.min(availW / WORLD_W, availH / WORLD_H, 1.25);
        cssW = Math.floor(WORLD_W * scale);
        cssH = Math.floor(WORLD_H * scale);
      }
      this.cameraMode = portraitPhone && cssW / scale < WORLD_W - 1;
      wrap.classList.toggle("camera-mode", this.cameraMode);
      this.viewScale = scale;
      this.viewW = Math.min(WORLD_W, cssW / scale);
      this.viewH = Math.min(WORLD_H, cssH / scale);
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

    _updateCamera(dt) {
      const room = this.roomManager.currentRoom;
      const roomKey = room ? room.id + "@" + (this.roomManager.currentBook ? this.roomManager.currentBook.id : "") : "";
      if (roomKey !== this._camRoomKey) {
        this._camRoomKey = roomKey;
        this._snapCamera = true;
      }
      const maxX = Math.max(0, WORLD_W - (this.viewW || WORLD_W));
      const maxY = Math.max(0, WORLD_H - (this.viewH || WORLD_H));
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
      ctx.fillStyle = room.theme === "campus" ? "#cbe6f7" : "#231e18";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.setTransform(k, 0, 0, k, -Math.round(this.camX * k), -Math.round(this.camY * k));
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.clearRect(0, 0, WORLD_W, WORLD_H);

      if (room.theme === "campus") {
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
        drawables.push({ y: h.y + h.h, draw: () => this._drawHouse(ctx, h) });
      });
      (room.furniture || []).forEach((f) => {
        drawables.push({ y: f.y + f.h, draw: () => this._drawFurniture(ctx, f) });
      });
      (room.stations || []).forEach((s) => {
        drawables.push({ y: s.y + s.h, draw: () => this._drawStation(ctx, s) });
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
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      }
    }

    /* ======================================================================
       戶外 6 棟科學屋園區（Campus Plaza）繪製
       微縮街區模型風：藍天白雲 × 漂浮的草皮地塊 × 水泥人行道 × 柏油路斑馬線
       ====================================================================== */
    _drawCloud(ctx, x, y, s) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.fillStyle = "rgba(120, 160, 190, 0.18)";
      ctx.beginPath();
      ctx.ellipse(4, 14, 40, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-20, 4, 13, 0, Math.PI * 2);
      ctx.arc(0, -4, 18, 0, Math.PI * 2);
      ctx.arc(20, 3, 14, 0, Math.PI * 2);
      ctx.arc(2, 8, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e3eef6";
      ctx.beginPath();
      ctx.ellipse(2, 12, 30, 6, 0, 0, Math.PI);
      ctx.fill();
      ctx.restore();
    }

    _drawCampusGround(ctx, room) {
      const t = this.time;

      // 藍天漸層
      const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
      sky.addColorStop(0, "#9ccdf0");
      sky.addColorStop(0.55, "#cbe6f7");
      sky.addColorStop(1, "#eef7fd");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // 遠方白雲（緩慢飄動）
      const drift = (base, speed) => ((base + t * speed) % (WORLD_W + 200)) - 100;
      this._drawCloud(ctx, drift(60, 5), 30, 0.9);
      this._drawCloud(ctx, drift(880, 4), 24, 1.05);
      this._drawCloud(ctx, drift(520, 3), 46, 0.7);

      // 漂浮地塊：土層側面（前緣厚度）
      const SX = 12;
      const SY = 64;
      const SW = WORLD_W - 24;
      const SB = 612;
      ctx.fillStyle = "rgba(60, 90, 120, 0.18)";
      this._roundRect(ctx, SX + 18, SB + 14, SW - 36, 16, 8);
      ctx.fill();
      ctx.fillStyle = "#7b5132";
      this._roundRect(ctx, SX, SB - 14, SW, 34, 14);
      ctx.fill();
      ctx.fillStyle = "#946240";
      this._roundRect(ctx, SX, SB - 14, SW, 24, 14);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 236, 200, 0.18)";
      for (let x = SX + 30; x < SX + SW - 30; x += 58) {
        ctx.beginPath();
        ctx.ellipse(x, SB + 9, 9, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#4f8f3a";
      this._roundRect(ctx, SX, SB - 14, SW, 14, 12);
      ctx.fill();

      // 草皮上表面
      const grass = ctx.createLinearGradient(0, SY, 0, SB);
      grass.addColorStop(0, "#9fd779");
      grass.addColorStop(1, "#86c763");
      ctx.fillStyle = grass;
      this._roundRect(ctx, SX, SY, SW, SB - SY - 4, 16);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(SX + 18, SY + 1.5);
      ctx.lineTo(SX + SW - 18, SY + 1.5);
      ctx.stroke();

      // 草地細紋
      ctx.strokeStyle = "rgba(70, 130, 50, 0.28)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 70; i++) {
        const gx = SX + 20 + ((i * 137) % (SW - 40));
        const gy = SY + 14 + ((i * 89) % (SB - SY - 40));
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 2, gy - 5);
        ctx.moveTo(gx + 3, gy);
        ctx.lineTo(gx + 4, gy - 5);
        ctx.stroke();
      }

      // 水泥人行道（帶側緣立體感與地磚縫）
      const drawWalk = (x, y, w, h, r) => {
        ctx.fillStyle = "#b9b6ad";
        this._roundRect(ctx, x - 2, y - 2, w + 4, h + 6, r + 2);
        ctx.fill();
        ctx.fillStyle = "#e9e7e1";
        this._roundRect(ctx, x, y, w, h, r);
        ctx.fill();
      };
      drawWalk(38, 250, 42, 344, 8);
      drawWalk(342, 250, 44, 344, 8);
      drawWalk(654, 250, 44, 344, 8);
      drawWalk(960, 250, 42, 344, 8);
      drawWalk(38, 254, 964, 98, 10);

      ctx.save();
      ctx.strokeStyle = "rgba(150, 146, 136, 0.32)";
      ctx.lineWidth = 1;
      for (let x = 62; x < 1000; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 256);
        ctx.lineTo(x, 350);
        ctx.stroke();
      }
      for (let y = 278; y < 352; y += 24) {
        ctx.beginPath();
        ctx.moveTo(40, y);
        ctx.lineTo(1000, y);
        ctx.stroke();
      }
      [38, 342, 654, 960].forEach((px) => {
        for (let y = 376; y < 530; y += 22) {
          ctx.beginPath();
          ctx.moveTo(px + 2, y);
          ctx.lineTo(px + 42, y);
          ctx.stroke();
        }
      });
      ctx.restore();

      // 下排門前柏油馬路（紅色路緣、白色分隔虛線、斑馬線）
      const RX = 30;
      const RY = 534;
      const RW = 980;
      const RH = 64;
      ctx.fillStyle = "#c9c6bd";
      this._roundRect(ctx, RX - 2, RY - 3, RW + 4, RH + 8, 8);
      ctx.fill();
      ctx.fillStyle = "#555b63";
      this._roundRect(ctx, RX, RY, RW, RH, 6);
      ctx.fill();
      ctx.fillStyle = "#d9534f";
      ctx.fillRect(RX + 4, RY, RW - 8, 3);
      ctx.fillStyle = "#f1efe8";
      ctx.fillRect(RX + 4, RY + RH - 3, RW - 8, 3);
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      for (let x = RX + 16; x < RX + RW - 20; x += 34) {
        let onCross = false;
        [38, 342, 654, 960].forEach((px) => {
          if (x + 18 > px - 6 && x < px + 50) onCross = true;
        });
        if (!onCross) ctx.fillRect(x, RY + RH / 2 - 1.5, 18, 3);
      }
      [38, 342, 654, 960].forEach((px) => {
        ctx.fillStyle = "rgba(250, 250, 248, 0.92)";
        for (let x = px - 2; x < px + 46; x += 10) {
          ctx.fillRect(x, RY + 8, 6, RH - 16);
        }
      });

      // 停在路邊的機車（裝飾）
      const scooter = (x, y, col) => {
        ctx.fillStyle = "rgba(20, 24, 30, 0.25)";
        ctx.beginPath();
        ctx.ellipse(x + 10, y + 9, 13, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2b2f36";
        ctx.beginPath();
        ctx.arc(x + 2, y + 6, 3.4, 0, Math.PI * 2);
        ctx.arc(x + 18, y + 6, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col;
        this._roundRect(ctx, x, y - 3, 20, 8, 4);
        ctx.fill();
        ctx.fillStyle = "#3a3f47";
        this._roundRect(ctx, x + 5, y - 6, 9, 3.5, 2);
        ctx.fill();
        ctx.fillStyle = "#9aa3ad";
        ctx.fillRect(x + 17, y - 10, 2, 8);
      };
      [[120, "#e2574c"], [146, "#4fb07a"], [172, "#f0c43a"], [826, "#5b8bd9"], [852, "#e2574c"], [878, "#f2f2f2"]].forEach(
        ([sx, col]) => scooter(sx, RY + RH - 16, col)
      );

      // 中央六角形廣場（深藍框 × 彩色節點）
      const hex = (rx, ry) => {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i;
          const px = 520 + Math.cos(a) * rx;
          const py = 304 + Math.sin(a) * ry;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      };
      ctx.save();
      ctx.fillStyle = "rgba(30, 50, 90, 0.16)";
      ctx.translate(0, 5);
      hex(114, 46);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#f3f5f8";
      ctx.strokeStyle = "#22406e";
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      hex(112, 44);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#9fb2cc";
      hex(92, 34);
      ctx.stroke();
      ctx.restore();
      const nodeCols = ["#f0c43a", "#e2574c", "#4fb07a", "#5b8bd9", "#9b6cc8", "#f28c38"];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        ctx.fillStyle = nodeCols[i];
        ctx.strokeStyle = "#22406e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(520 + Math.cos(a) * 112, 304 + Math.sin(a) * 44, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 兩排之間的綠籬、長椅、紅色郵筒、公布欄（裝飾）
      ctx.fillStyle = "#5a9e45";
      [[96, 360, 224], [408, 360, 224], [720, 360, 224]].forEach(([hx, hy, hw]) => {
        this._roundRect(ctx, hx + 20, hy, hw - 40, 12, 6);
        ctx.fill();
      });
      ctx.fillStyle = "#73b65a";
      [[96, 360, 224], [408, 360, 224], [720, 360, 224]].forEach(([hx, hy, hw]) => {
        this._roundRect(ctx, hx + 22, hy, hw - 44, 6, 3);
        ctx.fill();
      });

      // 紅色郵筒
      const mailbox = (x, y) => {
        ctx.fillStyle = "rgba(30, 40, 30, 0.25)";
        ctx.beginPath();
        ctx.ellipse(x + 7, y + 20, 9, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#c8312c";
        this._roundRect(ctx, x, y, 14, 20, 4);
        ctx.fill();
        ctx.fillStyle = "#e8524a";
        this._roundRect(ctx, x, y, 14, 6, 3);
        ctx.fill();
        ctx.fillStyle = "#3a1e1c";
        ctx.fillRect(x + 3, y + 9, 8, 2);
      };
      mailbox(20, 236);
      mailbox(1006, 236);

      // 長椅
      const bench = (x, y) => {
        ctx.fillStyle = "rgba(30, 40, 30, 0.22)";
        ctx.fillRect(x + 2, y + 12, 34, 3);
        ctx.fillStyle = "#6c4a2e";
        ctx.fillRect(x + 3, y + 6, 3, 8);
        ctx.fillRect(x + 30, y + 6, 3, 8);
        ctx.fillStyle = "#b9824f";
        this._roundRect(ctx, x, y, 36, 5, 2);
        ctx.fill();
        this._roundRect(ctx, x, y + 6, 36, 4, 2);
        ctx.fill();
      };
      bench(286, 600 - 5);
      bench(718, 600 - 5);
    }

    _drawCampusBanner(ctx, b) {
      // 白色圓角標題卡（深藍框）＋橘色副標膠囊
      ctx.fillStyle = "rgba(30, 58, 107, 0.18)";
      this._roundRect(ctx, b.x + 4, b.y + 6, b.w, b.h, 18);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      this._roundRect(ctx, b.x, b.y, b.w, b.h, 18);
      ctx.fill();
      ctx.strokeStyle = "#1e3a6b";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = "#1e3a6b";
      ctx.font = "900 22px 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(b.title, b.x + b.w / 2, b.y + 28);

      if (b.subtitle) {
        ctx.font = "800 13px 'Noto Sans TC', sans-serif";
        const pw = ctx.measureText(b.subtitle).width + 28;
        ctx.fillStyle = "#c4521a";
        this._roundRect(ctx, b.x + b.w / 2 - pw / 2, b.y + 38, pw, 22, 999);
        ctx.fill();
        ctx.fillStyle = "#f2702a";
        this._roundRect(ctx, b.x + b.w / 2 - pw / 2, b.y + 36, pw, 22, 999);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillText(b.subtitle, b.x + b.w / 2, b.y + 52);
      }
    }

    _drawHouse(ctx, h) {
      const isNear = this.nearest && this.nearest.kind === "house" && this.nearest.item === h;
      const glow = 0.5 + 0.5 * Math.sin(this.time * 4);
      const cx = h.x + h.w / 2;

      // 計算該棟房子的即時實驗通關進度
      const stats = typeof SH.getBookStats === "function" ? SH.getBookStats(h.bookId) : { rooms: h.roomCount || 6, total: 0, done: 0 };
      const isReady = stats.total > 0;
      const allClear = isReady && stats.done >= stats.total;

      // 微縮街屋：正面 + 右側面（2.5D 立體厚度）
      const D = 14;
      const DY = 10;
      const fx = h.x + 10;
      const fw = h.w - 34;
      const ft = h.y + 50;
      const fb = h.y + h.h;
      const accent = h.roofColor || "#4a8fb8";

      // 地面陰影（往右下投影）
      ctx.fillStyle = "rgba(30, 50, 30, 0.24)";
      ctx.beginPath();
      ctx.moveTo(fx + 6, fb);
      ctx.lineTo(fx + fw + D + 10, fb);
      ctx.lineTo(fx + fw + D + 10, fb - DY);
      ctx.lineTo(fx + fw + D, fb - DY - 4);
      ctx.lineTo(fx + fw, fb + 6);
      ctx.lineTo(fx + 6, fb + 6);
      ctx.closePath();
      ctx.fill();

      // 門前人行道小平台
      ctx.fillStyle = isNear ? "#3cc6a3" : "#d6d3ca";
      this._roundRect(ctx, fx + fw / 2 - 36, fb - 2, 72, 16, 5);
      ctx.fill();

      // 互動高亮光圈（靠近或已完工微微發光）
      if (isNear || isReady) {
        ctx.save();
        ctx.strokeStyle = isNear
          ? "rgba(60, 198, 163, 0.96)"
          : allClear
            ? "rgba(255, 216, 74, 0.75)"
            : `rgba(255, 216, 74, ${0.3 + glow * 0.3})`;
        ctx.lineWidth = isNear ? 4 : 2.5;
        this._roundRect(ctx, h.x - 4, h.y + 4, h.w + 8, h.h + 12, 16);
        ctx.stroke();
        ctx.restore();
      }

      // 右側面（較暗的牆）
      ctx.fillStyle = "#c9c0b0";
      ctx.beginPath();
      ctx.moveTo(fx + fw, ft);
      ctx.lineTo(fx + fw + D, ft - DY);
      ctx.lineTo(fx + fw + D, fb - DY);
      ctx.lineTo(fx + fw, fb);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#9fb4c2";
      [ft + 12, ft + 54].forEach((wy) => {
        ctx.beginPath();
        ctx.moveTo(fx + fw + 4, wy);
        ctx.lineTo(fx + fw + D - 4, wy - DY + 6);
        ctx.lineTo(fx + fw + D - 4, wy - DY + 22);
        ctx.lineTo(fx + fw + 4, wy + 16);
        ctx.closePath();
        ctx.fill();
      });

      // 頂樓平台（上表面）
      ctx.fillStyle = "#f3efe7";
      ctx.beginPath();
      ctx.moveTo(fx, ft);
      ctx.lineTo(fx + D, ft - DY);
      ctx.lineTo(fx + fw + D, ft - DY);
      ctx.lineTo(fx + fw, ft);
      ctx.closePath();
      ctx.fill();

      // 頂樓鐵皮加蓋（依各棟主題色）
      const rx = fx + 10;
      const rw = fw - 20;
      const rTop = ft - 34;
      ctx.fillStyle = this._shade(accent, -0.18);
      ctx.beginPath();
      ctx.moveTo(rx + rw, ft - 4);
      ctx.lineTo(rx + rw + D - 4, ft - 4 - DY + 2);
      ctx.lineTo(rx + rw + D - 4, rTop - DY + 2);
      ctx.lineTo(rx + rw, rTop);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(rx, rTop, rw, ft - 4 - rTop);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = 1.5;
      for (let x = rx + 6; x < rx + rw; x += 8) {
        ctx.beginPath();
        ctx.moveTo(x, rTop + 2);
        ctx.lineTo(x, ft - 6);
        ctx.stroke();
      }

      // 頂樓水塔（招牌右後方露出）
      const tx = h.x + h.w - 30;
      const ty = h.y - 16;
      ctx.fillStyle = "#6f767e";
      ctx.fillRect(tx + 2, ty + 20, 3, 14);
      ctx.fillRect(tx + 15, ty + 20, 3, 14);
      ctx.fillStyle = "#c3c8cd";
      this._roundRect(ctx, tx - 2, ty, 24, 22, 4);
      ctx.fill();
      ctx.fillStyle = "#e3e7ea";
      ctx.beginPath();
      ctx.ellipse(tx + 10, ty + 1, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(90, 98, 108, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tx - 2, ty + 9);
      ctx.lineTo(tx + 22, ty + 9);
      ctx.moveTo(tx - 2, ty + 15);
      ctx.lineTo(tx + 22, ty + 15);
      ctx.stroke();

      // 正面牆（磁磚外牆）
      ctx.fillStyle = "#efe9de";
      ctx.fillRect(fx, ft, fw, fb - ft);
      ctx.strokeStyle = "rgba(170, 158, 138, 0.28)";
      ctx.lineWidth = 1;
      for (let y = ft + 8; y < ft + 36; y += 8) {
        ctx.beginPath();
        ctx.moveTo(fx, y);
        ctx.lineTo(fx + fw, y);
        ctx.stroke();
      }
      ctx.strokeStyle = "#8f8576";
      ctx.lineWidth = 2;
      ctx.strokeRect(fx, ft, fw, fb - ft);

      // 二樓：四扇鐵窗
      const winW = 30;
      const winH = 22;
      const gap = (fw - winW * 4) / 5;
      for (let i = 0; i < 4; i++) {
        const wx = fx + gap + i * (winW + gap);
        const wy = ft + 7;
        ctx.fillStyle = isReady ? "#ffe9a8" : "#bcdcf0";
        ctx.fillRect(wx, wy, winW, winH);
        ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
        ctx.fillRect(wx + 2, wy + 2, 8, winH - 4);
        ctx.strokeStyle = "#5b636b";
        ctx.lineWidth = 2;
        ctx.strokeRect(wx - 2, wy - 2, winW + 4, winH + 4);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let bx = wx + 6; bx < wx + winW; bx += 6) {
          ctx.moveTo(bx, wy - 2);
          ctx.lineTo(bx, wy + winH + 2);
        }
        ctx.stroke();
        if (i === 1) {
          ctx.fillStyle = "#f4f4f2";
          ctx.fillRect(wx + 4, wy + winH + 3, 22, 8);
          ctx.strokeStyle = "#a3a6a8";
          ctx.strokeRect(wx + 4, wy + winH + 3, 22, 8);
        }
      }

      // 一樓店招帶
      const bandY = ft + 38;
      ctx.fillStyle = this._shade(accent, -0.08);
      ctx.fillRect(fx + 2, bandY, fw - 4, 12);
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.fillRect(fx + 10, bandY + 4, 34, 4);
      ctx.fillRect(fx + fw - 44, bandY + 4, 34, 4);

      // 一樓左右：玻璃櫥窗
      const gfY = bandY + 14;
      const gfH = fb - gfY - 6;
      [fx + 8, fx + fw - 8 - 52].forEach((sx) => {
        ctx.fillStyle = "#5b636b";
        ctx.fillRect(sx - 2, gfY - 2, 56, gfH + 4);
        ctx.fillStyle = isReady ? "#fff1c4" : "#cfe5f2";
        ctx.fillRect(sx, gfY, 52, gfH);
        ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
        ctx.beginPath();
        ctx.moveTo(sx + 6, gfY + gfH);
        ctx.lineTo(sx + 18, gfY);
        ctx.lineTo(sx + 26, gfY);
        ctx.lineTo(sx + 14, gfY + gfH);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#5b636b";
        ctx.fillRect(sx + 25, gfY, 2, gfH);
      });

      // 大門（玻璃木門）
      const doorW = 40;
      const doorH = fb - gfY - 2;
      const doorX = fx + fw / 2 - doorW / 2;
      const doorY = fb - doorH;
      ctx.fillStyle = "#4a3a2c";
      ctx.fillRect(doorX - 3, doorY - 3, doorW + 6, doorH + 3);
      ctx.fillStyle = h.doorColor || "#a76c3d";
      ctx.fillRect(doorX, doorY, doorW, doorH);
      ctx.fillStyle = "rgba(205, 230, 245, 0.75)";
      ctx.fillRect(doorX + 6, doorY + 5, doorW - 12, doorH * 0.45);
      ctx.fillStyle = "#ffd84a";
      ctx.beginPath();
      ctx.arc(doorX + doorW - 8, doorY + doorH * 0.62, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // 條紋遮雨棚（主題色 × 白）
      const awX = doorX - 10;
      const awW = doorW + 20;
      const awY = bandY + 10;
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? accent : "#fbfaf6";
        ctx.beginPath();
        ctx.moveTo(awX + (awW / 6) * i + 2, awY);
        ctx.lineTo(awX + (awW / 6) * (i + 1) + 2, awY);
        ctx.lineTo(awX + (awW / 6) * (i + 1) - 2, awY + 9);
        ctx.lineTo(awX + (awW / 6) * i - 2, awY + 9);
        ctx.closePath();
        ctx.fill();
      }

      // 地基
      ctx.fillStyle = "#a9a296";
      ctx.fillRect(fx, fb - 3, fw, 3);

      // 頂樓年級招牌（G7 上 ～ G9 下）
      ctx.fillStyle = "#4b535c";
      ctx.fillRect(cx - 70, h.y + 52, 4, 6);
      ctx.fillRect(cx + 66, h.y + 52, 4, 6);
      ctx.fillStyle = "#1e3a6b";
      this._roundRect(ctx, cx - 98, h.y + 6, 196, 48, 12);
      ctx.fill();
      ctx.strokeStyle = isReady ? "#ffd84a" : "rgba(255,255,255,0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 19px 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(h.title, cx, h.y + 28);

      ctx.fillStyle = isReady ? "#ffd27a" : "#cbd6e6";
      ctx.font = "700 13px 'Noto Sans TC', sans-serif";
      ctx.fillText(h.subtitle, cx, h.y + 47);

      // 門前狀態膠囊（顯示房間數與實驗台進度）
      const badgeText = isReady
        ? `★ ${stats.rooms}間房 · ${stats.done}/${stats.total}實驗`
        : `🚧 ${stats.rooms} 間房 · 建造中`;
      ctx.font = "800 13px 'Noto Sans TC', sans-serif";
      const pillW = Math.max(140, ctx.measureText(badgeText).width + 24);
      ctx.fillStyle = isReady ? "#f2702a" : "#3b4c57";
      this._roundRect(ctx, cx - pillW / 2, h.y + h.h + 1, pillW, 24, 999);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillText(badgeText, cx, h.y + h.h + 18);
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
      // 戶外樹木（微縮模型風：圓潤樹冠 × 左上受光）
      if (f.type === "tree") {
        const cx = f.x + f.w / 2;
        const cy = f.y + f.h / 2;
        ctx.fillStyle = "rgba(30, 60, 30, 0.25)";
        ctx.beginPath();
        ctx.ellipse(cx + 6, cy + 18, 20, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#7a5233";
        ctx.fillRect(cx - 4, cy + 2, 8, 17);
        ctx.fillStyle = "#2f7a3e";
        ctx.beginPath();
        ctx.arc(cx - 9, cy - 1, 14, 0, Math.PI * 2);
        ctx.arc(cx + 10, cy, 13, 0, Math.PI * 2);
        ctx.arc(cx, cy - 13, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#47a052";
        ctx.beginPath();
        ctx.arc(cx - 11, cy - 4, 11, 0, Math.PI * 2);
        ctx.arc(cx - 2, cy - 16, 12, 0, Math.PI * 2);
        ctx.arc(cx + 7, cy - 4, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#74c46c";
        ctx.beginPath();
        ctx.arc(cx - 6, cy - 19, 6, 0, Math.PI * 2);
        ctx.arc(cx - 14, cy - 7, 4.5, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      // 戶外路燈（灰色彎臂街燈）
      if (f.type === "lamp") {
        const cx = f.x + f.w / 2;
        const by = f.y + f.h;
        ctx.fillStyle = "rgba(32, 42, 24, 0.22)";
        ctx.beginPath();
        ctx.ellipse(cx + 2, by, 9, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#6b737c";
        ctx.fillRect(cx - 2, f.y + 4, 4, f.h - 4);
        ctx.fillStyle = "#4e565e";
        ctx.fillRect(cx - 3.5, by - 5, 7, 5);
        ctx.strokeStyle = "#6b737c";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, f.y + 6);
        ctx.quadraticCurveTo(cx, f.y - 2, cx + 9, f.y - 1);
        ctx.stroke();
        ctx.fillStyle = "#3f474f";
        this._roundRect(ctx, cx + 5, f.y - 4, 11, 5, 2);
        ctx.fill();
        const pulse = 0.22 + 0.06 * Math.sin(this.time * 2);
        ctx.fillStyle = `rgba(255, 236, 150, ${pulse})`;
        ctx.beginPath();
        ctx.arc(cx + 10, f.y + 4, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffe58a";
        ctx.fillRect(cx + 7, f.y + 1, 7, 2);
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
