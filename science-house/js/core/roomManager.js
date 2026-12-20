/**
 * roomManager.js｜園區（6 棟房子）↔ 房子大廳 ↔ 各章節房間切換管理
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  class RoomManager {
    constructor(campusRoom, booksMap, player, onLocationChanged) {
      this.campus = campusRoom;
      this.books = booksMap || {};
      this.player = player;
      this.onLocationChanged = onLocationChanged;
      this.currentBook = null; // null 代表位於戶外園區
      this.currentRoom = null;
      this.transitionAlpha = 0;
    }

    isInCampus() {
      return !this.currentBook && this.currentRoom === this.campus;
    }

    /** 進入最外層的 6 棟科學屋戶外園區 */
    enterCampus(spawnOverride, fromBookId) {
      const prevBookId = fromBookId || (this.currentBook ? this.currentBook.id : null);
      this.currentBook = null;
      this.currentRoom = this.campus;

      let sp = spawnOverride;
      if (!sp && prevBookId && this.campus && this.campus.houses) {
        const h = this.campus.houses.find((item) => item.bookId === prevBookId);
        if (h) {
          sp = h.standX !== undefined ? { x: h.standX, y: h.standY + 22 } : { x: h.x + h.w / 2, y: h.y + h.h + 26 };
        }
      }
      sp = sp || (this.campus && this.campus.spawn) || { x: 520, y: 310 };

      this.player.setPosition(sp.x, sp.y);
      this.transitionAlpha = 1;
      if (typeof this.onLocationChanged === "function") {
        this.onLocationChanged(this.campus, null);
      }
      return true;
    }

    /** 進入指定冊別的房子與房間（預設大廳 lobby） */
    enterBook(bookId, roomId, spawnOverride) {
      const book = this.books[bookId];
      if (!book) return false;
      const targetId = roomId || "lobby";
      const room = book.rooms && book.rooms[targetId];
      if (!room) return false;

      this.currentBook = book;
      this.currentRoom = room;
      const sp = spawnOverride || room.spawn || { x: 520, y: 460 };
      this.player.setPosition(sp.x, sp.y);
      this.transitionAlpha = 1;
      if (typeof this.onLocationChanged === "function") {
        this.onLocationChanged(room, book);
      }
      return true;
    }

    /** 在目前房子內切換房間，或切換至戶外園區 campus */
    enterRoom(roomId, spawnOverride) {
      if (roomId === "campus") {
        return this.enterCampus(spawnOverride);
      }
      if (!this.currentBook) return false;
      const prevRoomId = this.currentRoom ? this.currentRoom.id : null;
      const room = this.currentBook.rooms[roomId];
      if (!room) return false;

      let sp = spawnOverride;
      // 從章節房返回大廳時，自動對齊該章節門牌正前方，免受 4~7 門排版差異影響
      if (roomId === "lobby" && prevRoomId && prevRoomId !== "lobby" && room.doors) {
        const matchedDoor = room.doors.find((d) => d.targetRoom === prevRoomId);
        if (matchedDoor) {
          const isBottom = matchedDoor.y > 450;
          sp = {
            x: matchedDoor.x + matchedDoor.w / 2,
            y: isBottom ? matchedDoor.y - 30 : matchedDoor.y + matchedDoor.h + 28,
          };
        }
      }

      this.currentRoom = room;
      sp = sp || room.spawn || { x: 520, y: 420 };
      this.player.setPosition(sp.x, sp.y);
      this.transitionAlpha = 1;
      if (typeof this.onLocationChanged === "function") {
        this.onLocationChanged(room, this.currentBook);
      }
      return true;
    }

    getObstacles() {
      if (!this.currentRoom) return [];
      const obs = [];
      (this.currentRoom.houses || []).forEach((h) => {
        if (h.iso) return; // 斜角街區由可走範圍多邊形擋住房子
        obs.push({ x: h.x + 10, y: h.y + 24, w: h.w - 20, h: h.h - 28 });
      });
      (this.currentRoom.furniture || []).forEach((f) => {
        if (f.solid !== false) obs.push({ x: f.x, y: f.y, w: f.w, h: f.h });
      });
      (this.currentRoom.stations || []).forEach((s) => {
        obs.push({ x: s.x, y: s.y, w: s.w, h: s.h });
      });
      (this.currentRoom.npcs || []).forEach((n) => {
        obs.push({ x: n.x - 16, y: n.y - 14, w: 32, h: 28 });
      });
      return obs;
    }

    /** 找出距離玩家最近的互動物件（房子、門、實驗台或 NPC） */
    findNearestInteractable() {
      if (!this.currentRoom) return null;
      const px = this.player.x;
      const py = this.player.y;
      let best = null;
      let bestDist = Infinity;

      const check = (item, cx, cy, maxRange, kind) => {
        const d = Math.hypot(px - cx, py - cy);
        if (d <= maxRange && d < bestDist) {
          bestDist = d;
          best = { kind, item, dist: d, cx, cy };
        }
      };

      (this.currentRoom.houses || []).forEach((h) => {
        if (h.standX !== undefined) check(h, h.standX, h.standY, 58, "house");
        else check(h, h.x + h.w / 2, h.y + h.h + 10, 72, "house");
      });

      (this.currentRoom.doors || []).forEach((d) => {
        check(d, d.x + d.w / 2, d.y + d.h / 2, 86, "door");
      });

      (this.currentRoom.stations || []).forEach((s) => {
        check(s, s.x + s.w / 2, s.y + s.h / 2, 108, "station");
      });

      (this.currentRoom.npcs || []).forEach((n) => {
        check(n, n.x, n.y, 76, "npc");
      });

      return best;
    }

    /** 點擊畫布座標時判斷是否直接點到房子、門、實驗台或 NPC */
    hitTestInteractable(wx, wy) {
      if (!this.currentRoom) return null;

      // 斜角街區：依房子輪廓與屋頂招牌判斷（後畫的在上層，所以倒序檢查）
      const isoHouses = (this.currentRoom.houses || []).filter((h) => h.hitPoly);
      for (let i = isoHouses.length - 1; i >= 0; i--) {
        const h = isoHouses[i];
        const sg = h.sign;
        const inSign = sg && wx >= sg.x && wx <= sg.x + sg.w && wy >= sg.y && wy <= sg.y + sg.h;
        if (inSign || SH.pointInPoly(wx, wy, h.hitPoly)) {
          return { kind: "house", item: h, standX: h.standX, standY: h.standY };
        }
      }

      for (const h of this.currentRoom.houses || []) {
        if (h.hitPoly) continue;
        if (wx >= h.x - 6 && wx <= h.x + h.w + 6 && wy >= h.y - 10 && wy <= h.y + h.h + 22) {
          return {
            kind: "house",
            item: h,
            standX: h.x + h.w / 2,
            standY: h.y + h.h + 26,
          };
        }
      }

      for (const s of this.currentRoom.stations || []) {
        if (wx >= s.x - 8 && wx <= s.x + s.w + 8 && wy >= s.y - 14 && wy <= s.y + s.h + 12) {
          return {
            kind: "station",
            item: s,
            standX: s.x + s.w / 2,
            standY: s.y + s.h + 32,
          };
        }
      }

      for (const d of this.currentRoom.doors || []) {
        if (wx >= d.x - 8 && wx <= d.x + d.w + 8 && wy >= d.y - 24 && wy <= d.y + d.h + 14) {
          const isBottom = d.y > 450;
          return {
            kind: "door",
            item: d,
            standX: d.x + d.w / 2,
            standY: isBottom ? d.y - 26 : d.y + d.h + 26,
          };
        }
      }

      for (const n of this.currentRoom.npcs || []) {
        if (Math.hypot(wx - n.x, wy - n.y) <= 34) {
          return {
            kind: "npc",
            item: n,
            standX: n.x,
            standY: n.y + 42,
          };
        }
      }

      return null;
    }

    /** 戶外園區智慧沿路尋路：跨排點擊房子或地板時自動沿石板通道繞行，不卡屋頂 */
    computeCampusPath(targetX, targetY) {
      const px = this.player.x;
      const py = this.player.y;
      if (!this.isInCampus() || this.currentRoom.iso) return [{ x: targetX, y: targetY }];

      const upperBandY = 306;
      const lowerBandY = 562;
      const splitY = 368;
      const lanes = [58, 364, 676, 982];

      const startLower = py > splitY;
      const endLower = targetY > splitY;

      // 同一條石板大道內，直接走過去即可（除非跨過屋體上緣）
      if (startLower === endLower) {
        return [{ x: targetX, y: targetY }];
      }

      // 跨上下排：挑選總距離最短的垂直石板通道
      let bestLane = lanes[1];
      let bestCost = Infinity;
      lanes.forEach((lx) => {
        const cost = Math.abs(px - lx) + Math.abs(targetX - lx);
        if (cost < bestCost) {
          bestCost = cost;
          bestLane = lx;
        }
      });

      return [
        { x: bestLane, y: startLower ? lowerBandY : upperBandY },
        { x: bestLane, y: endLower ? lowerBandY : upperBandY },
        { x: targetX, y: targetY },
      ];
    }
  }

  SH.RoomManager = RoomManager;
})(window);
