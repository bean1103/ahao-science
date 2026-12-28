/**
 * rooms/ch05/room.js｜G8 下第 5 章〈有機化合物〉實驗室配置
 * 依八下講義第 5 章「探究實作」（P.2–29），共 6 座實驗台
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-2"] = SH.Books["g8-2"] || { rooms: {} });

  book.rooms.ch05 = {
    id: "ch05",
    pill: "G8 下 · CH5",
    title: "第 5 章｜有機化合物",
    desc: "點一座實驗台開始動手做，完成任務並核對結論，就能點亮星星！",
    floorColor: "#e9e4f1",
    floorLineColor: "#d4cbe3",
    wallColor: "#f7f8f7",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255, y: 22, w: 530, h: 74,
      title: "Ch5 有機化合物｜探究實作",
      subtitle: "對應講義 P.2–29｜共 6 座互動實驗台",
    },
    windows: [
      { x: 52, y: 26, w: 90, h: 66 },
      { x: 898, y: 26, w: 90, h: 66 },
    ],
    posters: [
      { x: 154, y: 26, w: 92, h: 72, title: "有機化合物", lines: ["一定有碳", "多半有氫、氧"] },
      { x: 794, y: 26, w: 92, h: 72, title: "肥皂分子", lines: ["親油端抓油", "親水端抓水"] },
    ],
    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#e9e4f1", border: "#7c68a3" },
    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      { id: "st-g82-5-1", expId: "g8-2-exp-5-1", x: 80, y: 178, w: 220, h: 88, icon: "🎋", label: "5-1 竹筷乾餾台", sublabel: "木炭 · 木醋液 · 可燃氣體" },
      { id: "st-g82-5-2-a", expId: "g8-2-exp-5-2-a", x: 410, y: 178, w: 220, h: 88, icon: "🧬", label: "5-2 分子模型台", sublabel: "乙醇和甲醚 · 排法不同" },
      { id: "st-g82-5-2-b", expId: "g8-2-exp-5-2-b", x: 740, y: 178, w: 220, h: 88, icon: "🍶", label: "5-2 烷醇酸台", sublabel: "己烷、酒精、醋酸" },
      { id: "st-g82-5-2-c", expId: "g8-2-exp-5-2-c", x: 80, y: 368, w: 220, h: 88, icon: "🍌", label: "5-2 酯化反應台", sublabel: "水果香 · 加熱和濃硫酸" },
      { id: "st-g82-5-3", expId: "g8-2-exp-5-3", x: 410, y: 368, w: 220, h: 88, icon: "👕", label: "5-3 塑膠與纖維台", sublabel: "熱縮片 · 燒一燒布料" },
      { id: "st-g82-5-4", expId: "g8-2-exp-5-4", x: 740, y: 368, w: 220, h: 88, icon: "🧼", label: "5-4 肥皂台", sublabel: "皂化 · 鹽析 · 去油" },
    ],

    doors: [
      {
        id: "door-back-g82-ch5",
        x: 466, y: 556, w: 108, h: 64,
        label: "返回 G8 下大廳",
        badge: "← 回大廳",
        color: "#7c68a3",
        targetRoom: "lobby",
        targetSpawn: { x: 300, y: 226 },
      },
    ],
  };
})(window);
