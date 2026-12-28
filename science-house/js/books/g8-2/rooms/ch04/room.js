/**
 * rooms/ch04/room.js｜G8 下第 4 章〈反應速率與平衡〉實驗室配置
 * 依八下講義第 4 章「探究實作」（P.40–51），共 6 座實驗台
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-2"] = SH.Books["g8-2"] || { rooms: {} });

  book.rooms.ch04 = {
    id: "ch04",
    pill: "G8 下 · CH4",
    title: "第 4 章｜反應速率與平衡",
    desc: "點一座實驗台開始動手做，完成任務並核對結論，就能點亮星星！",
    floorColor: "#e0e9f3",
    floorLineColor: "#c6d5e6",
    wallColor: "#f7f8f7",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255, y: 22, w: 530, h: 74,
      title: "Ch4 反應速率與平衡｜探究實作",
      subtitle: "對應講義 P.40–51｜共 6 座互動實驗台",
    },
    windows: [
      { x: 52, y: 26, w: 90, h: 66 },
      { x: 898, y: 26, w: 90, h: 66 },
    ],
    posters: [
      { x: 154, y: 26, w: 92, h: 72, title: "變快的方法", lines: ["濃度 · 溫度", "接觸面積 · 催化劑"] },
      { x: 794, y: 26, w: 92, h: 72, title: "平衡", lines: ["兩個方向", "一樣快"] },
    ],
    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#e0e9f3", border: "#5482b3" },
    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      { id: "st-g82-4-1-a", expId: "g8-2-exp-4-1-a", x: 80, y: 178, w: 220, h: 88, icon: "🫧", label: "4-1 金屬本性台", sublabel: "鎂、鋅、銅加鹽酸 · 爆鳴" },
      { id: "st-g82-4-1-b", expId: "g8-2-exp-4-1-b", x: 410, y: 178, w: 220, h: 88, icon: "⚗️", label: "4-1 濃度台", sublabel: "兩種濃度的鹽酸比一比" },
      { id: "st-g82-4-1-c", expId: "g8-2-exp-4-1-c", x: 740, y: 178, w: 220, h: 88, icon: "🧊", label: "4-1 接觸面積台", sublabel: "切小塊 · 鋼絲絨粗細" },
      { id: "st-g82-4-1-d", expId: "g8-2-exp-4-1-d", x: 80, y: 368, w: 220, h: 88, icon: "🌡️", label: "4-1 溫度台", sublabel: "蓋住十字的時間" },
      { id: "st-g82-4-1-e", expId: "g8-2-exp-4-1-e", x: 410, y: 368, w: 220, h: 88, icon: "🍄", label: "4-1 催化劑台", sublabel: "雙氧水加金針菇" },
      { id: "st-g82-4-2", expId: "g8-2-exp-4-2", x: 740, y: 368, w: 220, h: 88, icon: "⚖️", label: "4-2 可逆與平衡台", sublabel: "鉻酸鉀變色 · 二氧化氮" },
    ],

    doors: [
      {
        id: "door-back-g82-ch4",
        x: 466, y: 556, w: 108, h: 64,
        label: "返回 G8 下大廳",
        badge: "← 回大廳",
        color: "#5482b3",
        targetRoom: "lobby",
        targetSpawn: { x: 890, y: 226 },
      },
    ],
  };
})(window);
