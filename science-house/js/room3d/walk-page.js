/** room3d/walk-page.js｜寫實版示範頁（room3d-walk.html）的按鈕、字幕與實驗彈窗 */
(function (global) {
  const SH = global.ScienceHouse;
  const $ = (id) => document.getElementById(id);
  const room = SH.Books["g8-1"].rooms.ch01;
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
      view = SH.view3d = new SH.Walk($("stage"), room, {
        onCaption: caption,
        onSay: say,
        onStar(n) { $("stars").textContent = `星星 ${n} / 6`; },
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
    view.startTour();
    global.addEventListener("keydown", (e) => { if (e.code === "Escape" && modal.isOpen()) modal.close(); });
    $("skip").addEventListener("click", () => view.skipTour());
    $("prev").addEventListener("click", () => view.go(view.at < 0 ? 5 : view.at - 1));
    $("next").addEventListener("click", () => view.go(view.at + 1));
    $("enter").addEventListener("click", () => view.go(view.at, true));
    document.querySelectorAll("input[name=rule]").forEach((r) => r.addEventListener("change", () => {
      view.freeBreak = $("ruleFree").checked;
      say(view.freeBreak ? "點陶甕、木桶或凳子：打碎後會自己拼回來" : "實驗台通關，旁邊的木箱才會碎開");
    }));
    $("demo").addEventListener("click", () => {
      view.skipTour();
      const order = [view.at].concat([0, 1, 2, 3, 4, 5]);
      const i = order.find((k) => k >= 0 && !view.cleared.has(room.stations[k].expId));
      if (i === undefined) say("星星都拿到了，按「重看導覽」再玩一次");
      else view.clear(room.stations[i].expId);
    });
    $("again").addEventListener("click", () => { SH.Progress.reset(); view.reset(); });
  }
  // 匾額要用到毛筆風的宋體字，最多等 2.5 秒
  const text = "基本測量工坊第章值準確一位估計單密度衡先歸零長短體積輕重";
  const font = document.fonts ? Promise.all([document.fonts.load('900 60px "Noto Serif TC"', text), document.fonts.load('700 60px "Noto Serif TC"', text)]).catch(() => 0) : Promise.resolve();
  Promise.race([font, new Promise((r) => setTimeout(r, 2500))]).then(() => setTimeout(boot, 30));
})(window);
