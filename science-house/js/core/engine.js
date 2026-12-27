/**
 * engine.js｜2.5D 溫暖繪本風 Canvas 繪製引擎（室內大廳與章節實驗室；最外層街町的畫面在 town.js）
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
      this.townSize = null; // 在最外層街町時的畫布大小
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
     * 最外層街町鋪滿整個舞台（town.js）；手機、平板直拿時，室內改用 portrait.js 的直式版面。
     */
    fit() {
      if (this._measure(this.roomManager.baseRoom)) this.roomManager.relayout();
    }

    /** 決定畫布大小；舞台還沒有尺寸時回傳 false */
    _measure(room) {
      const wrap = this.canvas.parentElement;
      if (!wrap) return false;
      const town = Boolean(room && room.theme === "campus");
      document.body.classList.toggle("town-stage", town);
      const cs = global.getComputedStyle(wrap);
      const availW = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const availH = wrap.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (availW <= 0 || availH <= 0) return false;

      const portrait = SH.Portrait.isPortrait(availW, availH);
      let cssW;
      let cssH;
      this.avail = null;
      this.townSize = null;
      if (town) {
        this.townSize = SH.Town.stageSize(availW, availH);
        cssW = this.townSize.w;
        cssH = this.townSize.h;
      } else if (portrait) {
        cssW = Math.floor(availW);
        cssH = Math.floor(availH);
        this.avail = { w: cssW, h: cssH };
      } else {
        const scale = Math.min(availW / WORLD_W, availH / WORLD_H, 1.25);
        cssW = Math.floor(WORLD_W * scale);
        cssH = Math.floor(WORLD_H * scale);
        this.viewScale = scale;
        this.viewW = Math.min(WORLD_W, cssW / scale);
        this.viewH = Math.min(WORLD_H, cssH / scale);
      }
      document.body.classList.toggle("portrait-stage", portrait);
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
      return true;
    }

    /** 依目前載具決定房間版面（街町／直式重排／橫式原樣），並同步畫面縮放 */
    _layoutRoom(room) {
      // 街町和室內的舞台大小不同，進出時要重新量
      if ((room.theme === "campus") !== Boolean(this.townSize)) this._measure(room);
      if (!this.townSize && !this.avail) return room;
      const view = this.townSize ? SH.Town.layout(room, this.townSize) : SH.Portrait.layout(room, this.avail.w, this.avail.h);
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
      if (room && room.town) {
        return { left: 0, right: room.worldW, top: 0, bottom: room.worldH, followPath: true, clamp: (x, y) => SH.Town.clamp(room, x, y) };
      }
      if (room && room.portrait) {
        return { left: 0, right: room.worldW, top: room.wallH || 0, bottom: room.worldH, followPath: true };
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
      ctx.fillStyle = "#231e18";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.setTransform(k, 0, 0, k, -Math.round(this.camX * k), -Math.round(this.camY * k));
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.clearRect(0, 0, world.w, world.h);

      if (room.town) {
        SH.Town.draw(this, ctx, room);
        this._drawFade(ctx, world);
        return;
      }

      if (room.portrait) {
        SH.Portrait.drawIndoor(this, ctx, room);
        (room.doors || []).forEach((d) => SH.Portrait.drawDoor(this, ctx, d, this._isNear("door", d)));
      } else {
        this._drawFloor(ctx, room);
        this._drawWalls(ctx, room);
        this._drawRoomDecor(ctx, room);
        this._drawDoors(ctx, room);
      }

      // 依 Y 座標做 2.5D 深度排序（家具、實驗台、NPC、角色）
      const drawables = [];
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

      this._drawFade(ctx, world);
    }

    /** 切換房間淡入轉場 */
    _drawFade(ctx, world) {
      if (this.roomManager.transitionAlpha <= 0) return;
      ctx.fillStyle = `rgba(20, 22, 24, ${this.roomManager.transitionAlpha})`;
      ctx.fillRect(0, 0, world.w, world.h);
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
