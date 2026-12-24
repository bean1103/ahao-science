/**
 * walkGate.js｜決定章節房間要走「寫實走動版」（walk.html）還是原本的平面房間
 * 哪幾冊已經開放寫實版，看 walkBooks.js 的 live。
 * 平面版的使用時機：裝置開不了（或只能用很慢的軟體模擬）立體畫面，或網址帶 flat=1。
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const params = new URLSearchParams(global.location.search);
  let able;

  function canDraw() {
    if (able === undefined) {
      try {
        const cv = document.createElement("canvas");
        const opt = { failIfMajorPerformanceCaveat: true };
        const gl = cv.getContext("webgl2", opt) || cv.getContext("webgl", opt);
        able = Boolean(gl);
        const lose = gl && gl.getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext();
      } catch (_) {
        able = false;
      }
    }
    return able;
  }

  SH.WalkGate = {
    /** 回傳寫實版網址；這間房沒有寫實版或裝置不適合時回傳 null */
    url(bookId, roomId, expId) {
      const book = SH.WalkBooks[bookId];
      const ready = book && book.live && (roomId === "lobby" ? book.lobby && (book.lobby.live || global.SHOW_ALL_WALKS) : book.rooms[roomId]);
      if (params.get("flat") === "1" || !ready || !canDraw()) return null;
      return `walk.html?book=${bookId}&room=${roomId}` + (expId ? `&exp=${encodeURIComponent(expId)}` : "");
    },
  };

  // 從首頁或章節頁直達房間的連結：不用等整個園區載入，直接換頁
  const direct = SH.WalkGate.url(params.get("book"), params.get("room") || "lobby", params.get("exp"));
  if (direct) global.location.replace(direct);
})(window);
