/**
 * main.js｜探究實作屋園區主啟動器（串接 6 棟探究實作屋園區、4～7 間章節房、輸入控制、快速導覽與進度 HUD）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  function init() {
    if (typeof SH.buildCampusWorld !== "function") {
      console.error("找不到 campus.config.js 的 SH.buildCampusWorld");
      return;
    }

    const campusRoom = SH.buildCampusWorld();
    const params = new URLSearchParams(global.location.search);

    const canvas = document.getElementById("houseCanvas");
    const roomPill = document.getElementById("roomPill");
    const roomTitle = document.getElementById("roomTitle");
    const progressCount = document.getElementById("progressCount");
    const btnCampus = document.getElementById("btnCampus");

    const interactToast = document.getElementById("interactToast");
    const toastIcon = document.getElementById("toastIcon");
    const toastLabel = document.getElementById("toastLabel");
    const toastActionBtn = document.getElementById("toastActionBtn");

    const npcDialog = document.getElementById("npcDialog");
    const npcName = document.getElementById("npcName");
    const npcText = document.getElementById("npcText");
    const npcCloseBtn = document.getElementById("npcCloseBtn");

    const quickNavOverlay = document.getElementById("quickNavOverlay");
    const quickNavGrid = document.getElementById("quickNavGrid");
    const helpOverlay = document.getElementById("helpOverlay");

    const player = new SH.Player(520, 314);

    // 觸控裝置（手機／平板）沒有 E 鍵：提示文字改成「點我」
    const isTouch = global.matchMedia && global.matchMedia("(hover: none), (pointer: coarse)").matches;
    const act = (keyText, touchText) => (isTouch ? touchText : keyText);

    // 阿豪老師吉祥物頭像（對話框／浮動提示）
    const npcAvatar = document.querySelector(".npc-avatar");
    function setNpcAvatar(pose) {
      if (!npcAvatar) return;
      npcAvatar.innerHTML = "";
      const img = document.createElement("img");
      img.src = (SH.MASCOT_BASE || "../assets/chars/") + (pose || "point") + ".webp";
      img.alt = "阿豪老師";
      npcAvatar.appendChild(img);
    }
    function setToastIcon(text, pose) {
      toastIcon.innerHTML = "";
      if (pose) {
        const img = document.createElement("img");
        img.src = (SH.MASCOT_BASE || "../assets/chars/") + pose + ".webp";
        img.alt = "";
        toastIcon.appendChild(img);
      } else {
        toastIcon.textContent = text;
      }
    }
    const isBookReady = (bookId) => {
      const st = SH.getBookStats ? SH.getBookStats(bookId) : null;
      return !st || st.total > 0;
    };

    // 更新頂部通關進度 HUD
    function refreshHud() {
      const ids = SH.getAllExperimentIds();
      const done = SH.Progress.getDoneCount(ids);
      progressCount.textContent = `${done} / ${ids.length}`;
    }

    const roomManager = new SH.RoomManager(campusRoom, SH.Books, player, (room, book) => {
      roomPill.textContent = room.pill || (book ? book.name : "六棟園區");
      roomTitle.textContent = room.title;
      if (btnCampus) {
        btnCampus.classList.toggle("hidden", !book);
      }
      hideNpcDialog();
      refreshHud();
    });

    // 有寫實走動版的房間換頁過去；先把網址改成這棟大廳，按上一頁才會回到大廳
    roomManager.walkTo = (bookId, roomId) => {
      const url = SH.WalkGate.url(bookId, roomId);
      if (!url) return false;
      try {
        // 從街區進大廳：上一頁回街區，並站在這棟房子前面
        global.history.replaceState(null, "", roomId === "lobby" ? `?from=${bookId}` : `?book=${bookId}`);
      } catch (_) {
        // 有些瀏覽器不允許本機檔案改網址
      }
      global.location.assign(url);
      return true;
    };
    // 從寫實房間按上一頁回來時，更新星星數
    global.addEventListener("pageshow", (e) => {
      if (e.persisted) refreshHud();
    });

    const engine = new SH.HouseEngine(canvas, player, roomManager);

    const labModal = new SH.LabModal((paused) => {
      engine.paused = paused;
      if (paused) player.clearInputs();
    });

    SH.onProgressChange = refreshHud;
    refreshHud();

    // 處理互動觸發（房子／門／實驗台／NPC）
    function triggerInteract(target) {
      if (!target) return;

      if (target.kind === "house") {
        const h = target.item;
        if (!isBookReady(h.bookId)) {
          const openNames = SH.BookCatalog.filter((b) => isBookReady(b.id)).map((b) => `「${b.shortTitle}」`);
          const hint = openNames.length
            ? `現在可以先到已開放的 ${openNames.join("、")} 探究實作屋做實驗喔！`
            : "請稍候，探究實作屋即將陸續開放！";
          showNpcDialog(
            "阿豪老師",
            `「${h.title}」還在建造中 🚧 完工後就會開放！${hint}`,
            "think"
          );
          return;
        }
        roomManager.enterBook(h.bookId, "lobby");
        return;
      }

      if (target.kind === "door") {
        const door = target.item;
        if (door.locked) {
          showNpcDialog("阿豪老師", `「${door.label}」正在施工建造中！歡迎先體驗其他已開放的實驗室。`);
          return;
        }
        if (door.targetBook) {
          roomManager.enterBook(door.targetBook, door.targetRoom || "lobby", door.targetSpawn);
        } else {
          roomManager.enterRoom(door.targetRoom, door.targetSpawn);
        }
        return;
      }

      if (target.kind === "station") {
        if (target.item.comingSoon) {
          showNpcDialog("阿豪老師", target.item.previewDialog || "這座實驗台正在規劃設計中，敬請期待！");
          return;
        }
        labModal.open(target.item.expId);
        return;
      }

      if (target.kind === "npc") {
        showNpcDialog(target.item.name, target.item.dialog, target.item.pose);
      }
    }

    function showNpcDialog(name, text, pose) {
      setNpcAvatar(pose || "point");
      npcName.textContent = name;
      npcText.textContent = text;
      npcDialog.classList.remove("hidden");
    }

    function hideNpcDialog() {
      npcDialog.classList.add("hidden");
    }

    npcCloseBtn.addEventListener("click", hideNpcDialog);

    if (btnCampus) {
      btnCampus.addEventListener("click", () => {
        if (labModal.isOpen()) labModal.close();
        roomManager.enterCampus();
      });
    }

    // 靠近互動物件時更新底部浮動按鈕
    engine.onNearestChange = (nearest) => {
      if (!nearest) {
        interactToast.classList.add("hidden");
        return;
      }
      if (nearest.kind === "house") {
        const ready = isBookReady(nearest.item.bookId);
        setToastIcon(ready ? "🏠" : "🚧");
        toastLabel.textContent = ready ? `${nearest.item.title}（${nearest.item.roomCount} 間房）` : `${nearest.item.title}（建造中）`;
        toastActionBtn.textContent = ready ? act("按 E 進入這棟房子", "進入房子") : "建造中";
      } else if (nearest.kind === "station") {
        setToastIcon(nearest.item.icon || "🔬");
        toastLabel.textContent = nearest.item.label;
        toastActionBtn.textContent = nearest.item.comingSoon ? act("按 E 查看藍圖", "查看藍圖") : act("按 E 開始實驗", "開始實驗");
      } else if (nearest.kind === "door") {
        const isExit = nearest.item.targetRoom === "campus";
        const isBack = nearest.item.targetRoom === "lobby";
        setToastIcon(nearest.item.locked ? "🚧" : isExit ? "🌳" : "🚪");
        toastLabel.textContent = nearest.item.label;
        toastActionBtn.textContent = nearest.item.locked
          ? "建造中"
          : isExit
            ? act("按 E 走出園區", "走出去")
            : isBack
              ? act("按 E 回大廳", "回大廳")
              : act("按 E 進入房間", "進入房間");
      } else if (nearest.kind === "npc") {
        setToastIcon("", nearest.item.pose || "point");
        toastLabel.textContent = nearest.item.name;
        toastActionBtn.textContent = act("按 E 對話", "聊聊");
      }
      interactToast.classList.remove("hidden");
    };

    toastActionBtn.addEventListener("click", () => {
      if (engine.nearest) triggerInteract(engine.nearest);
    });

    // 鍵盤操作（方向鍵 / WASD / E / Space / Esc）
    const keyMap = {
      ArrowUp: "up",
      KeyW: "up",
      ArrowDown: "down",
      KeyS: "down",
      ArrowLeft: "left",
      KeyA: "left",
      ArrowRight: "right",
      KeyD: "right",
    };

    global.addEventListener("keydown", (e) => {
      if (e.code === "Escape") {
        if (labModal.isOpen()) labModal.close();
        quickNavOverlay.classList.add("hidden");
        helpOverlay.classList.add("hidden");
        hideNpcDialog();
        return;
      }
      if (labModal.isOpen() || !quickNavOverlay.classList.contains("hidden") || !helpOverlay.classList.contains("hidden")) {
        return;
      }

      const dir = keyMap[e.code];
      if (dir) {
        e.preventDefault();
        hideNpcDialog();
        player.keys[dir] = true;
      } else if (e.code === "KeyE" || e.code === "Space" || e.code === "Enter") {
        if (!npcDialog.classList.contains("hidden")) {
          e.preventDefault();
          hideNpcDialog();
        } else if (engine.nearest) {
          e.preventDefault();
          triggerInteract(engine.nearest);
        }
      }
    });

    global.addEventListener("keyup", (e) => {
      const dir = keyMap[e.code];
      if (dir) player.keys[dir] = false;
    });

    // 滑鼠／觸控點擊畫布：在戶外園區會沿石板路自動繞行到門口，室內則直走到目標點
    canvas.addEventListener("pointerdown", (e) => {
      if (labModal.isOpen()) return;
      hideNpcDialog();
      const pos = engine.clientToWorld(e.clientX, e.clientY);
      const hit = roomManager.hitTestInteractable(pos.x, pos.y);
      const bounds = engine.getBounds();

      if (hit) {
        engine.tapped = hit;
        const destX = Math.max(bounds.left + 16, Math.min(bounds.right - 16, hit.standX));
        const destY = Math.max(bounds.top + 16, Math.min(bounds.bottom - 16, hit.standY));
        const path = roomManager.computeCampusPath(destX, destY);
        player.movePath(path, () => {
          triggerInteract(hit);
        });
      } else {
        engine.tapped = null;
        const clampedX = Math.max(bounds.left + 18, Math.min(bounds.right - 18, pos.x));
        const clampedY = Math.max(bounds.top + 18, Math.min(bounds.bottom - 18, pos.y));
        const path = roomManager.computeCampusPath(clampedX, clampedY);
        player.movePath(path);
      }
    });

    // 手機虛擬方向鍵
    document.querySelectorAll(".dpad-btn[data-dir]").forEach((btn) => {
      const dir = btn.getAttribute("data-dir");
      const setOn = (e) => {
        e.preventDefault();
        hideNpcDialog();
        player.keys[dir] = true;
      };
      const setOff = (e) => {
        e.preventDefault();
        player.keys[dir] = false;
      };
      btn.addEventListener("pointerdown", setOn);
      btn.addEventListener("pointerup", setOff);
      btn.addEventListener("pointerleave", setOff);
      btn.addEventListener("pointercancel", setOff);
    });

    document.getElementById("dpadAction").addEventListener("click", () => {
      if (engine.nearest) triggerInteract(engine.nearest);
    });

    // 園區與房間導覽（快速傳送）彈窗
    function renderQuickNav() {
      quickNavGrid.innerHTML = "";
      const curBook = roomManager.currentBook;
      const curRoom = roomManager.currentRoom;

      // 區塊一：如果目前在某棟房子裡，優先顯示本棟的 4～7 間章節房
      if (curBook) {
        const secCur = document.createElement("div");
        secCur.className = "qnav-section-title";
        secCur.textContent = `🚪 本棟房間｜${curBook.name}（${(curBook.chapterDoors || []).length} 間房）`;
        quickNavGrid.appendChild(secCur);

        const lobbyBtn = document.createElement("button");
        lobbyBtn.type = "button";
        lobbyBtn.className = "qnav-card" + (curRoom && curRoom.id === "lobby" ? " active" : "");
        lobbyBtn.innerHTML = `
          <div class="qnav-top"><span>🏠 本棟大廳</span><span class="qnav-tag">${curBook.shortTitle || ""}</span></div>
          <div class="qnav-title">${curBook.name}大廳</div>
          <div class="qnav-desc">回到這棟房子的中央大廳，自由走向各章節門牌。</div>
        `;
        lobbyBtn.addEventListener("click", () => {
          roomManager.enterRoom("lobby");
          quickNavOverlay.classList.add("hidden");
        });
        quickNavGrid.appendChild(lobbyBtn);

        (curBook.chapterDoors || []).forEach((d) => {
          const btn = document.createElement("button");
          btn.type = "button";
          const isHere = curRoom && curRoom.id === d.targetRoom;
          btn.className = "qnav-card" + (d.locked ? " locked" : "") + (isHere ? " active" : "");
          btn.innerHTML = `
            <div class="qnav-top"><span>${d.chapter}</span><span class="qnav-tag">${d.badge || "進入"}</span></div>
            <div class="qnav-title">${d.label}</div>
            <div class="qnav-desc">${d.desc || ""}</div>
          `;
          if (!d.locked) {
            btn.addEventListener("click", () => {
              roomManager.enterRoom(d.targetRoom);
              quickNavOverlay.classList.add("hidden");
            });
          }
          quickNavGrid.appendChild(btn);
        });
      }

      // 區塊二：全園區 6 棟探究實作屋（G7上～G9下）
      const secAll = document.createElement("div");
      secAll.className = "qnav-section-title";
      secAll.textContent = "🏘️ 切換探究實作屋｜國中六冊探索園區（G7上～G9下）";
      quickNavGrid.appendChild(secAll);

      const campusBtn = document.createElement("button");
      campusBtn.type = "button";
      campusBtn.className = "qnav-card" + (roomManager.isInCampus() ? " active" : "");
      campusBtn.innerHTML = `
        <div class="qnav-top"><span>🌳 戶外園區</span><span class="qnav-tag">6 棟探究實作屋</span></div>
        <div class="qnav-title">探究實作屋園區廣場</div>
        <div class="qnav-desc">回到最外層草地廣場，一次瀏覽 G7上～G9下 六棟房子。</div>
      `;
      campusBtn.addEventListener("click", () => {
        roomManager.enterCampus();
        quickNavOverlay.classList.add("hidden");
      });
      quickNavGrid.appendChild(campusBtn);

      SH.BookCatalog.forEach((meta) => {
        const stats = SH.getBookStats(meta.id);
        const isHere = curBook && curBook.id === meta.id;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "qnav-card" + (isHere ? " active" : "");
        const ready = stats.total > 0;
        if (!ready) btn.classList.add("locked");
        const tagText = ready ? `★ ${stats.done}/${stats.total} 實驗` : "🚧 建造中";
        btn.innerHTML = `
          <div class="qnav-top">
            <span style="color:${meta.roofColor}">🏠 ${meta.shortTitle}</span>
            <span class="qnav-tag">${tagText}</span>
          </div>
          <div class="qnav-title">${meta.title}</div>
          <div class="qnav-desc">${meta.subtitle} · ${ready ? `內含 ${stats.rooms} 間章節實驗室` : "建造中，完工後開放"}</div>
        `;
        btn.addEventListener("click", () => {
          if (!ready) return;
          roomManager.enterBook(meta.id, "lobby");
          quickNavOverlay.classList.add("hidden");
        });
        quickNavGrid.appendChild(btn);
      });
    }

    document.getElementById("btnQuickNav").addEventListener("click", () => {
      renderQuickNav();
      quickNavOverlay.classList.remove("hidden");
    });
    document.getElementById("closeQuickNav").addEventListener("click", () => quickNavOverlay.classList.add("hidden"));
    quickNavOverlay.addEventListener("click", (e) => {
      if (e.target === quickNavOverlay) quickNavOverlay.classList.add("hidden");
    });

    // 操作說明彈窗
    document.getElementById("btnHelp").addEventListener("click", () => helpOverlay.classList.remove("hidden"));
    document.getElementById("closeHelp").addEventListener("click", () => helpOverlay.classList.add("hidden"));
    document.getElementById("btnStartExplore").addEventListener("click", () => helpOverlay.classList.add("hidden"));
    helpOverlay.addEventListener("click", (e) => {
      if (e.target === helpOverlay) helpOverlay.classList.add("hidden");
    });

    document.getElementById("btnResetProgress").addEventListener("click", () => {
      if (global.confirm("確定要清除這台裝置上的所有實驗通關紀錄嗎？")) {
        SH.Progress.reset();
        helpOverlay.classList.add("hidden");
      }
    });

    // 依網址參數啟動：預設落在最外層「6 棟探究實作屋園區」；若帶 ?book=g7-1 或 ?room=ch01 則直達該處！
    const paramBook = params.get("book");
    const paramRoom = params.get("room");
    const paramExp = params.get("exp");

    if (paramBook && SH.Books[paramBook]) {
      const targetRm = paramRoom && SH.Books[paramBook].rooms[paramRoom] ? paramRoom : "lobby";
      roomManager.enterBook(paramBook, targetRm);
    } else if (paramRoom && SH.Books["g7-1"] && SH.Books["g7-1"].rooms[paramRoom]) {
      roomManager.enterBook("g7-1", paramRoom);
    } else {
      roomManager.enterCampus(null, SH.Books[params.get("from")] ? params.get("from") : null);
    }

    engine.start();

    if (paramExp && SH.getExperiment(paramExp)) {
      labModal.open(paramExp);
    }
  }

  global.addEventListener("DOMContentLoaded", init);
})(window);
