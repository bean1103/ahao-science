/**
 * room3d/walk-page.js｜寫實走動版（walk.html）的按鈕、字幕與實驗彈窗
 * 網址：walk.html?book=g8-1&room=ch04（可再加 &exp=實驗代號 直接打開那座實驗）
 */
(function (global) {
  const SH = global.ScienceHouse;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(global.location.search);
  const SEEN = "ahao_science_house_toured_v1";
  const books = Object.keys(SH.WalkBooks).filter((id) => SH.WalkBooks[id].live || global.SHOW_ALL_WALKS);
  let book; // 目前這一冊的代號
  let room;
  let view;
  let modal;
  let timer = 0;

  const flatUrl = () => `index.html?book=${book}&room=${room}&flat=1`;

  // 每一冊的房間、實驗與器材，要用到才載入
  const loaded = {};
  function loadBook(id) {
    if (loaded[id]) return loaded[id];
    const b = SH.WalkBooks[id];
    const files = b.lib.concat("walk-gear.js", "walk-rooms.js");
    Object.keys(b.rooms).forEach((r) => b.rooms[r].concat("room").forEach((f) => files.push(`rooms/${r}/${f}.js`)));
    const jobs = files.map((f) => new Promise((ok, bad) => {
      const s = document.createElement("script");
      s.async = false; // 照順序執行
      s.src = `js/books/${id}/${f}`;
      s.onload = ok;
      s.onerror = () => bad(new Error(s.src));
      document.head.appendChild(s);
    }));
    loaded[id] = Promise.all(jobs).then(() => {
      // 匾額要用到宋體字，最多等 2.5 秒
      const text = JSON.stringify(SH.WalkRooms[id]) + Object.keys(b.rooms).map((r) => SH.Books[id].rooms[r].title).join("");
      const font = document.fonts ? Promise.all(["900", "700"].map((w) => document.fonts.load(`${w} 60px "Noto Serif TC"`, text))).catch(() => 0) : 0;
      return Promise.race([font, new Promise((r) => setTimeout(r, 2500))]);
    });
    loaded[id].catch(() => { delete loaded[id]; });
    return loaded[id];
  }

  // 導覽每間房自動播一次就好，之後直接站在工坊裡
  function seen(id) {
    try {
      const list = JSON.parse(global.localStorage.getItem(SEEN) || "[]");
      if (list.includes(id)) return true;
      global.localStorage.setItem(SEEN, JSON.stringify(list.concat(id)));
    } catch (_) { /* 無痕模式：每次都播 */ }
    return false;
  }

  function say(text) {
    $("say").textContent = text;
    $("say").classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => $("say").classList.remove("show"), 3200);
  }
  function caption(title, sub, station) {
    $("capTitle").textContent = title;
    $("capSub").textContent = sub;
    $("cap").classList.remove("in");
    void $("cap").offsetWidth;
    $("cap").classList.add("in");
    $("enter").hidden = !station;
  }

  function show(bookId, roomId, quick) {
    const def = SH.Books[bookId].rooms[roomId];
    book = bookId;
    room = roomId;
    $("room").value = `${book}/${room}`;
    $("flat").href = flatUrl();
    $("lobby").href = `index.html?book=${book}`;
    $("say").classList.remove("show");
    document.title = `${def.title.replace("｜", " ")}｜探究實作屋`;
    view.load(def, Object.assign({ house: SH.WalkBooks[book].house }, SH.WalkRooms[book][room]), seen(`${book}-${room}`) || quick);
  }

  function boot() {
    const exp = params.get("exp");
    try {
      view = SH.view3d = new SH.Walk($("stage"), {
        onCaption: caption,
        onSay: say,
        onStar(n, all) { $("stars").textContent = `★ ${n} / ${all}`; },
        onEnter(st) { modal.open(st.expId); },
        onTour(on) { $("tourTag").hidden = !on; $("skip").hidden = !on; $("prev").hidden = $("next").hidden = on; },
      });
    } catch (_) {
      // 開不了立體畫面：換到原本的平面房間，實驗內容完全一樣
      global.location.replace(flatUrl() + (exp ? `&exp=${encodeURIComponent(exp)}` : ""));
      return;
    }
    modal = new SH.LabModal((open) => {
      view.paused = open;
      view.keys = {};
      if (!open) view.room.stations.forEach((s) => { if (SH.Progress.isDone(s.expId)) view.clear(s.expId); });
    });
    $("wait").hidden = true;
    $("room").addEventListener("change", () => {
      const [b, r] = $("room").value.split("/");
      $("room").blur();
      loadBook(b).then(() => {
        try { global.history.replaceState(null, "", `?book=${b}&room=${r}`); } catch (_) { /* 有些瀏覽器不允許本機檔案改網址 */ }
        show(b, r);
      }).catch(() => { $("room").value = `${book}/${room}`; say("這間房載入失敗，請檢查網路再試一次"); });
    });

    show(book, room, Boolean(exp));
    const at = view.room.stations.findIndex((s) => s.expId === exp);
    if (at >= 0) { view.go(at); modal.open(exp); }

    global.addEventListener("keydown", (e) => { if (e.code === "Escape" && modal.isOpen()) modal.close(); });
    $("skip").addEventListener("click", () => view.skipTour());
    $("prev").addEventListener("click", () => view.go(view.at < 0 ? view.count - 1 : view.at - 1));
    $("next").addEventListener("click", () => view.go(view.at + 1));
    $("enter").addEventListener("click", () => view.go(view.at, true));
    $("again").addEventListener("click", () => view.startTour());
    // 手機切換 App 太久，顯示卡資料可能被系統收走：重新載入最穩
    view.canvas.addEventListener("webglcontextrestored", () => global.location.reload());
  }

  $("room").innerHTML = books.map((id) => {
    const b = SH.WalkBooks[id];
    return `<optgroup label="${b.name}">${Object.keys(b.rooms).map((r) => `<option value="${id}/${r}">${b.name} Ch.${b.titles[r]}</option>`).join("")}</optgroup>`;
  }).join("");
  const has = (b, r) => books.includes(b) && SH.WalkBooks[b].rooms[r];
  book = books.includes(params.get("book")) ? params.get("book") : books[0];
  room = has(book, params.get("room")) ? params.get("room") : "ch01";
  $("room").value = `${book}/${room}`;
  loadBook(book).then(() => setTimeout(boot, 30)).catch(() => { $("wait").textContent = "載入失敗，請檢查網路，再重新整理一次。"; });
})(window);
