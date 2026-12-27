/**
 * rooms/ch06/room.js｜G8 下第 6 章〈力與壓力〉實驗室配置
 * 依八下講義第 6 章「探究實作」（P.37–68），共 6 座實驗台
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-2"] = SH.Books["g8-2"] || { rooms: {} });

  book.rooms.ch06 = {
    id: "ch06",
    pill: "G8 下 · CH6",
    title: "第 6 章｜力與壓力",
    desc: "點一座實驗台開始動手做，完成任務並核對結論，就能點亮星星！",
    floorColor: "#e4eee0",
    floorLineColor: "#cddcc6",
    wallColor: "#f7f8f7",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255, y: 22, w: 530, h: 74,
      title: "Ch6 力與壓力｜探究實作",
      subtitle: "對應講義 P.37–68｜共 6 座互動實驗台",
    },
    windows: [
      { x: 52, y: 26, w: 90, h: 66 },
      { x: 898, y: 26, w: 90, h: 66 },
    ],
    posters: [
      { x: 154, y: 26, w: 92, h: 72, title: "壓力", lines: ["力 ÷ 面積", "越尖越大"] },
      { x: 794, y: 26, w: 92, h: 72, title: "浮力", lines: ["等於排開的", "液體重量"] },
    ],
    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#e4eee0", border: "#5f8c56" },
    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      { id: "st-g82-6-1", expId: "g8-2-exp-6-1", x: 80, y: 178, w: 220, h: 88, icon: "🪢", label: "6-1 力的平衡台", sublabel: "彈簧秤互拉 · 串聯並聯" },
      { id: "st-g82-6-2", expId: "g8-2-exp-6-2", x: 410, y: 178, w: 220, h: 88, icon: "🧱", label: "6-2 摩擦力台", sublabel: "翻面 · 加砝碼 · 換桌面" },
      { id: "st-g82-6-3-a", expId: "g8-2-exp-6-3-a", x: 740, y: 178, w: 220, h: 88, icon: "🍼", label: "6-3 壓力台", sublabel: "瓶子壓海綿 · 接觸面積" },
      { id: "st-g82-6-3-b", expId: "g8-2-exp-6-3-b", x: 80, y: 368, w: 220, h: 88, icon: "🫗", label: "6-3 液體壓力台", sublabel: "越深越大 · 連通管等高" },
      { id: "st-g82-6-3-c", expId: "g8-2-exp-6-3-c", x: 410, y: 368, w: 220, h: 88, icon: "💉", label: "6-3 帕斯卡與大氣台", sublabel: "針筒互推 · 杯蓋托水" },
      { id: "st-g82-6-4", expId: "g8-2-exp-6-4", x: 740, y: 368, w: 220, h: 88, icon: "⚓", label: "6-4 浮力台", sublabel: "銅塊秤重 · 排開多少水" },
    ],

    doors: [
      {
        id: "door-back-g82-ch6",
        x: 466, y: 556, w: 108, h: 64,
        label: "返回 G8 下大廳",
        badge: "← 回大廳",
        color: "#5f8c56",
        targetRoom: "lobby",
        targetSpawn: { x: 740, y: 226 },
      },
    ],
  };
})(window);
