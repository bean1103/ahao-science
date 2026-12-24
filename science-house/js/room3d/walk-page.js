/**
 * room3d/walk-page.js｜寫實走動版（walk.html）的按鈕、字幕與實驗彈窗
 * 網址：walk.html?book=g8-1&room=ch04（可再加 &exp=實驗代號 直接打開那座實驗）
 */
(function (global) {
  const SH = global.ScienceHouse;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(global.location.search);
  const BOOK = "g8-1";
  const rooms = SH.Books[BOOK].rooms;
  const ids = Object.keys(SH.WalkRooms).filter((id) => rooms[id]);
  const SEEN = "ahao_science_house_toured_v1";
  let room;
  let view;
  let modal;
  let timer = 0;

  const flatUrl = (id) => `index.html?book=${BOOK}&room=${id}&flat=1`;
  const firstId = () => (ids.includes(params.get("room")) ? params.get("room") : ids[0]);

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

  function show(id, quick) {
    room = rooms[id];
    $("room").value = id;
    $("flat").href = flatUrl(id);
    $("say").classList.remove("show");
    view.load(room, SH.WalkRooms[id], seen(`${BOOK}-${id}`) || quick);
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
      global.location.replace(flatUrl(firstId()) + (exp ? `&exp=${encodeURIComponent(exp)}` : ""));
      return;
    }
    modal = new SH.LabModal((open) => {
      view.paused = open;
      view.keys = {};
      if (!open) room.stations.forEach((s) => { if (SH.Progress.isDone(s.expId)) view.clear(s.expId); });
    });
    $("wait").remove();
    $("room").innerHTML = ids.map((id) => `<option value="${id}">${rooms[id].title.replace("｜", " ")}</option>`).join("");
    $("room").addEventListener("change", () => {
      const id = $("room").value;
      $("room").blur();
      try { global.history.replaceState(null, "", `?book=${BOOK}&room=${id}`); } catch (_) { /* 有些瀏覽器不允許本機檔案改網址 */ }
      show(id);
    });

    show(firstId(), Boolean(exp));
    const at = room.stations.findIndex((s) => s.expId === exp);
    if (at >= 0) { view.go(at); modal.open(exp); }

    global.addEventListener("keydown", (e) => { if (e.code === "Escape" && modal.isOpen()) modal.close(); });
    $("skip").addEventListener("click", () => view.skipTour());
    $("prev").addEventListener("click", () => view.go(view.at < 0 ? room.stations.length - 1 : view.at - 1));
    $("next").addEventListener("click", () => view.go(view.at + 1));
    $("enter").addEventListener("click", () => view.go(view.at, true));
    $("again").addEventListener("click", () => view.startTour());
    // 手機切換 App 太久，顯示卡資料可能被系統收走：重新載入最穩
    view.canvas.addEventListener("webglcontextrestored", () => global.location.reload());
  }

  // 匾額要用到宋體字，最多等 2.5 秒
  const text = JSON.stringify(SH.WalkRooms) + ids.map((id) => rooms[id].title).join("");
  const font = document.fonts ? Promise.all([document.fonts.load('900 60px "Noto Serif TC"', text), document.fonts.load('700 60px "Noto Serif TC"', text)]).catch(() => 0) : Promise.resolve();
  Promise.race([font, new Promise((r) => setTimeout(r, 2500))]).then(() => setTimeout(boot, 30));
})(window);
