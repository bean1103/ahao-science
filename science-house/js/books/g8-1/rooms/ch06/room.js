/**
 * rooms/ch06/room.js｜G8 上第 6 章〈物質的基本結構〉實驗室配置
 * 依 113 學年八上講義第 6 章「探究實作」（P.35–54），共 4 座實驗台
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-1"] = SH.Books["g8-1"] || { rooms: {} });

  book.rooms.ch06 = {
    id: "ch06",
    pill: "G8 上 · CH6",
    title: "第 6 章｜物質的基本結構",
    desc: "點一座實驗台開始動手做，完成任務並核對結論，就能點亮星星！",
    floorColor: "#e7e1f1",
    floorLineColor: "#d5cce4",
    wallColor: "#f7f8f7",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255, y: 22, w: 530, h: 74,
      title: "Ch6 物質的基本結構｜探究實作",
      subtitle: "對應講義 P.35–54｜共 4 座互動實驗台",
    },
    windows: [
      { x: 52, y: 26, w: 90, h: 66 },
      { x: 898, y: 26, w: 90, h: 66 },
    ],
    posters: [
      { x: 154, y: 26, w: 92, h: 72, title: "純物質", lines: ["元素：不能再分解", "化合物：可再分解"] },
      { x: 794, y: 26, w: 92, h: 72, title: "週期表", lines: ["直的一行叫「族」", "同族性質相似"] },
    ],
    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#dfdbea", border: "#7968a6" },
    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      { id: "st-g81-6-1", expId: "g8-1-exp-6-1", x: 120, y: 195, w: 220, h: 88, icon: "⚗️", label: "6-1 物質的探索台", sublabel: "科學史 · 分解水與氧化汞" },
      { id: "st-g81-6-2", expId: "g8-1-exp-6-2", x: 700, y: 195, w: 220, h: 88, icon: "🔨", label: "6-2 金屬與非金屬台", sublabel: "磨 · 測導電 · 敲" },
      { id: "st-g81-6-4-a", expId: "g8-1-exp-6-4-a", x: 120, y: 355, w: 220, h: 88, icon: "🃏", label: "6-4 元素卡牌台", sublabel: "四個家族 · 排進週期表" },
      { id: "st-g81-6-4-b", expId: "g8-1-exp-6-4-b", x: 700, y: 355, w: 220, h: 88, icon: "🌸", label: "6-4 同族元素反應台", sublabel: "碳酸鈉 · 白色沉澱" },
    ],

    doors: [
      {
        id: "door-back-g81-ch6",
        x: 466, y: 556, w: 108, h: 64,
        label: "返回 G8 上大廳",
        badge: "← 回大廳",
        color: "#7968a6",
        targetRoom: "lobby",
        targetSpawn: { x: 848, y: 500 },
      },
    ],
  };
})(window);
