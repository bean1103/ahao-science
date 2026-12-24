/** room3d/preview.js｜示範頁（room3d.html）的按鈕與實驗彈窗串接 */
(function (global) {
  const SH = global.ScienceHouse;
  const $ = (id) => document.getElementById(id);
  const room = SH.Books["g8-1"].rooms.ch01;
  let sayTimer = 0;
  function say(text) {
    $("say").textContent = text;
    $("say").classList.add("show");
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => $("say").classList.remove("show"), 2600);
  }

  let view;
  try {
    view = new SH.Room3D($("stage"), room, {
      onNear() {},
      onSay: say,
      onStar(n) { $("stars").textContent = `星星 ${n} / ${room.stations.length}`; },
      onEnter(st) { modal.open(st.expId); },
    });
    $("wait").remove();
  } catch (err) {
    $("wait").textContent = "這台裝置的瀏覽器開不了立體畫面，請換一台或更新瀏覽器。";
    throw err;
  }
  SH.view3d = view;

  // 關掉實驗視窗後才碎箱子，學生才看得到
  const modal = new SH.LabModal((open) => {
    view.paused = open;
    view.keys = {};
    if (!open) room.stations.forEach((s) => { if (SH.Progress.isDone(s.expId)) view.clear(s.expId); });
  });
  global.addEventListener("keydown", (e) => { if (e.code === "Escape" && modal.isOpen()) modal.close(); });

  document.querySelectorAll("input[name=rule]").forEach((r) => r.addEventListener("change", () => {
    view.freeBreak = $("ruleFree").checked;
    say(view.freeBreak ? "點椅子、盆栽、紙箱或砝碼：打碎後會自己拼回來" : "實驗台通關，旁邊的木箱才會碎開");
  }));
  $("demo").addEventListener("click", () => {
    view.finishAssembly();
    const next = (view.near && !view.cleared.has(view.near.st.expId) && view.near) || view.stations.find((s) => !view.cleared.has(s.st.expId));
    if (next) view.clear(next.st.expId);
    else say("星星都拿到了，按「重新組裝」再玩一次");
  });
  $("again").addEventListener("click", () => {
    SH.Progress.reset();
    view.cleared.clear();
    $("stars").textContent = `星星 0 / ${room.stations.length}`;
    view.setZoom(1);
    view.build(true);
  });
  setTimeout(() => say("點實驗台走過去做實驗，拖曳可以轉動房間"), 3200);
  $("zoomIn").addEventListener("click", () => view.setZoom(view.zoom * 1.35));
  $("zoomOut").addEventListener("click", () => view.setZoom(view.zoom / 1.35));
})(window);
