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
      this.baseRoom = null; // 原始（橫式）房間設定；currentRoom 是目前載具實際使用的版面
      this.walkTo = null; // 由 main 設定：有寫實走動版的房間改開 walk.html，回傳 true 表示已換頁
      this.layoutFn = null; // 由 engine 設定：把原始房間轉成目前載具的版面
    }

    _setRoom(room) {
      this.baseRoom = room;
      this.currentRoom = this.layoutFn ? this.layoutFn(room) : room;
      return this.currentRoom;
    }

    /** 畫面大小或方向改變時重新排版；版面有變才把角色放回出發點 */
    relayout() {
      if (!this.baseRoom) return;
      const prev = this.currentRoom;
      const next = this._setRoom(this.baseRoom);
      const same = prev && Boolean(prev.portrait) === Boolean(next.portrait) && prev.worldW === next.worldW && prev.worldH === next.worldH;
      if (!same && next.spawn) this.player.setPosition(next.spawn.x, next.spawn.y);
    }

    isInCampus() {
      return !this.currentBook && this.baseRoom === this.campus;
    }

    /** 進入最外層的 6 棟探究實作屋戶外園區 */
    enterCampus(spawnOverride, fromBookId) {
      const prevBookId = fromBookId || (this.currentBook ? this.currentBook.id : null);
      this.currentBook = null;
      const view = this._setRoom(this.campus);

      let sp = spawnOverride;
      if (!sp && prevBookId && view && view.houses) {
        const h = view.houses.find((item) => item.bookId === prevBookId);
        if (h) {
          sp = { x: h.standX, y: h.standY };
        }
      }
      sp = sp || (view && view.spawn) || { x: 520, y: 310 };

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
      if (this.walkTo && this.walkTo(bookId, targetId)) return true;
      const room = book.rooms && book.rooms[targetId];
      if (!room) return false;

      this.currentBook = book;
      const view = this._setRoom(room);
      const sp = (!view.portrait && spawnOverride) || view.spawn || { x: 520, y: 460 };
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
      if (this.walkTo && this.walkTo(this.currentBook.id, roomId)) return true;
      const prevRoomId = this.currentRoom ? this.currentRoom.id : null;
      const room = this.currentBook.rooms[roomId];
      if (!room) return false;

      const view = this._setRoom(room);
      // 設定檔裡的 targetSpawn 是橫式座標，直式版面不適用
      let sp = view.portrait ? null : spawnOverride;
      // 從章節房返回大廳時，自動對齊該章節門牌正前方，免受 4~7 門排版差異影響
      if (roomId === "lobby" && prevRoomId && prevRoomId !== "lobby" && view.doors) {
        const matchedDoor = view.doors.find((d) => d.targetRoom === prevRoomId);
        if (matchedDoor && view.portrait) {
          sp = { x: matchedDoor.standX, y: matchedDoor.standY };
        } else if (matchedDoor) {
          const isBottom = matchedDoor.y > 450;
          sp = {
            x: matchedDoor.x + matchedDoor.w / 2,
            y: isBottom ? matchedDoor.y - 30 : matchedDoor.y + matchedDoor.h + 28,
          };
        }
      }

      sp = sp || view.spawn || { x: 520, y: 420 };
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
      (this.currentRoom.furniture || []).forEach((f) => {
        if (f.solid !== false) obs.push({ x: f.x, y: f.y, w: f.w, h: f.h });
      });
      (this.currentRoom.stations || []).forEach((s) => {
        obs.push({ x: s.x, y: s.y, w: s.w, h: s.h });
      });
      (this.currentRoom.npcs || []).forEach((n) => {
        if (this.currentRoom.portrait) return; // 直式版面的老師站在門邊，不擋路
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
        check(h, h.standX, h.standY, 58, "house");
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
      if (this.currentRoom.portrait) return SH.Portrait.hitTest(this.currentRoom, wx, wy);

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

    /** 點擊後要走的路線：街町沿街道走，直式版面沿走道走，橫式室內直走 */
    computePath(targetX, targetY) {
      const from = { x: this.player.x, y: this.player.y };
      const to = { x: targetX, y: targetY };
      if (this.currentRoom.town) return SH.Town.path(this.currentRoom, from, to);
      if (this.currentRoom.portrait) return SH.Portrait.path(this.currentRoom, from, to);
      return [to];
    }
  }

  SH.RoomManager = RoomManager;
})(window);
