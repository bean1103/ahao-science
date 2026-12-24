/** room3d/walk-page.js｜寫實版示範頁（room3d-walk.html）的按鈕、字幕與實驗彈窗 */
(function (global) {
  const SH = global.ScienceHouse;
  const $ = (id) => document.getElementById(id);
  const rooms = SH.Books["g8-1"].rooms;
  const ids = Object.keys(SH.WalkRooms).filter((id) => rooms[id]);
  let room;
  let timer = 0;
  function say(text) {
    $("say").textContent = text;
    $("say").classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => $("say").classList.remove("show"), 2800);
  }
  let view;
  let modal;
  function caption(title, sub, station) {
    $("capTitle").textContent = title;
    $("capSub").textContent = sub;
    $("cap").classList.remove("in");
    void $("cap").offsetWidth;
    $("cap").classList.add("in");
    $("enter").hidden = !station;
  }
  function boot() {
    try {
      view = SH.view3d = new SH.Walk($("stage"), {
        onCaption: caption,
        onSay: say,
        onStar(n, all) { $("stars").textContent = `星星 ${n} / ${all}`; },
        onEnter(st) { modal.open(st.expId); },
        onTour(on) { $("tourTag").hidden = !on; $("skip").hidden = !on; $("prev").hidden = $("next").hidden = on; },
      });
    } catch (err) {
      $("wait").textContent = "這台裝置的瀏覽器開不了立體畫面，請換一台或更新瀏覽器。";
      throw err;
    }
    modal = new SH.LabModal((open) => {
      view.paused = open;
      view.keys = {};
      if (!open) room.stations.forEach((s) => { if (SH.Progress.isDone(s.expId)) view.clear(s.expId); });
    });
    $("wait").remove();
    $("room").innerHTML = ids.map((id) => `<option value="${id}">${rooms[id].title.replace("｜", " ")}</option>`).join("");
    const show = (id) => {
      room = rooms[id];
      $("room").value = id;
      $("say").classList.remove("show");
      view.load(room, SH.WalkRooms[id]);
    };
    const wanted = () => (ids.indexOf(global.location.hash.slice(1)) >= 0 ? global.location.hash.slice(1) : ids[0]);
    $("room").addEventListener("change", () => { const id = $("room").value; $("room").blur(); try { global.history.replaceState(null, "", "#" + id); } catch (_) { /* 有些瀏覽器不允許 */ } show(id); });
    global.addEventListener("hashchange", () => { if (rooms[wanted()] !== room) show(wanted()); });
    show(wanted());
    global.addEventListener("keydown", (e) => { if (e.code === "Escape" && modal.isOpen()) modal.close(); });
    $("skip").addEventListener("click", () => view.skipTour());
    $("prev").addEventListener("click", () => view.go(view.at < 0 ? room.stations.length - 1 : view.at - 1));
    $("next").addEventListener("click", () => view.go(view.at + 1));
    $("enter").addEventListener("click", () => view.go(view.at, true));
    document.querySelectorAll("input[name=rule]").forEach((r) => r.addEventListener("change", () => {
      view.freeBreak = $("ruleFree").checked;
      say(view.freeBreak ? "點陶甕、木桶或凳子：打碎後會自己拼回來" : "實驗台通關，旁邊的木箱才會碎開");
    }));
    $("demo").addEventListener("click", () => {
      view.skipTour();
      const order = [view.at].concat(room.stations.map((_, i) => i));
      const i = order.find((k) => k >= 0 && !view.cleared.has(room.stations[k].expId));
      if (i === undefined) say("星星都拿到了，按「重看導覽」再玩一次");
      else { SH.Progress.markDone(room.stations[i].expId); view.clear(room.stations[i].expId); }
    });
    $("again").addEventListener("click", () => { SH.Progress.undo(room.stations.map((q) => q.expId)); view.reset(); });
  }
  // 匾額要用到毛筆風的宋體字，最多等 2.5 秒
  const text = JSON.stringify(SH.WalkRooms) + ids.map((id) => rooms[id].title).join("");
  const font = document.fonts ? Promise.all([document.fonts.load('900 60px "Noto Serif TC"', text), document.fonts.load('700 60px "Noto Serif TC"', text)]).catch(() => 0) : Promise.resolve();
  Promise.race([font, new Promise((r) => setTimeout(r, 2500))]).then(() => setTimeout(boot, 30));
})(window);
