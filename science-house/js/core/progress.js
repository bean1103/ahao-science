/**
 * progress.js｜本機進度管理（使用 localStorage，免登入保存學生通關紀錄）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const STORAGE_KEY = "ahao_science_house_progress_v1";

  function loadAll() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { completed: {} };
    } catch (_) {
      return { completed: {} };
    }
  }

  function saveAll(data) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // 忽略無痕模式或儲存空間限制
    }
  }

  SH.Progress = {
    isDone(expId) {
      const data = loadAll();
      return Boolean(data.completed && data.completed[expId]);
    },
    markDone(expId) {
      const data = loadAll();
      data.completed = data.completed || {};
      data.completed[expId] = { at: Date.now() };
      saveAll(data);
      if (typeof SH.onProgressChange === "function") {
        SH.onProgressChange();
      }
    },
    getDoneCount(expIds) {
      const data = loadAll();
      const map = data.completed || {};
      return expIds.filter((id) => Boolean(map[id])).length;
    },
    reset() {
      saveAll({ completed: {} });
      if (typeof SH.onProgressChange === "function") {
        SH.onProgressChange();
      }
    },
  };
})(window);
