/**
 * walkGate.js｜決定章節房間要走「寫實走動版」（walk.html）還是原本的平面房間
 * 新的一冊做好寫實房間後，把冊別與房間加進 ROOMS 就會自動接上。
 * 平面版的使用時機：裝置開不了（或只能用很慢的軟體模擬）立體畫面，或網址帶 flat=1。
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const ROOMS = { "g8-1": ["ch01", "ch02", "ch03", "ch04", "ch05", "ch06"] };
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
      if (params.get("flat") === "1" || !(ROOMS[bookId] || []).includes(roomId) || !canDraw()) return null;
      return `walk.html?book=${bookId}&room=${roomId}` + (expId ? `&exp=${encodeURIComponent(expId)}` : "");
    },
  };

  // 從首頁或章節頁直達房間的連結：不用等整個園區載入，直接換頁
  const direct = SH.WalkGate.url(params.get("book"), params.get("room"), params.get("exp"));
  if (direct) global.location.replace(direct);
})(window);
