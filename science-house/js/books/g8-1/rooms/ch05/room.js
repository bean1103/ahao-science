/**
 * rooms/ch05/room.js｜G8 上第 5 章〈溫度與熱〉實驗室配置
 * 依 113 學年八上講義第 5 章「探究實作」（P.1–28），共 6 座實驗台
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-1"] = SH.Books["g8-1"] || { rooms: {} });

  book.rooms.ch05 = {
    id: "ch05",
    pill: "G8 上 · CH5",
    title: "第 5 章｜溫度與熱",
    desc: "點一座實驗台開始動手做，完成任務並核對結論，就能點亮星星！",
    floorColor: "#f3e0da",
    floorLineColor: "#e3cbc3",
    wallColor: "#f7f8f7",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255, y: 22, w: 530, h: 74,
      title: "Ch5 溫度與熱｜探究實作",
      subtitle: "對應講義 P.1–28｜共 6 座互動實驗台",
    },
    windows: [
      { x: 52, y: 26, w: 90, h: 66 },
      { x: 898, y: 26, w: 90, h: 66 },
    ],
    posters: [
      { x: 154, y: 26, w: 92, h: 72, title: "熱量", lines: ["H = M × S × ΔT", "水的比熱是 1"] },
      { x: 794, y: 26, w: 92, h: 72, title: "熱的傳播", lines: ["傳導 · 對流", "輻射"] },
    ],
    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#f2d8d5", border: "#c75d4f" },
    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      { id: "st-g81-5-1", expId: "g8-1-exp-5-1", x: 80, y: 178, w: 220, h: 88, icon: "🌡️", label: "5-1 自製溫度計台", sublabel: "三盆水 · 做刻度 · 測未知溫度" },
      { id: "st-g81-5-2-a", expId: "g8-1-exp-5-2-a", x: 410, y: 178, w: 220, h: 88, icon: "🔥", label: "5-2 加熱升溫台", sublabel: "水 100 g、200 g 與甘油" },
      { id: "st-g81-5-2-b", expId: "g8-1-exp-5-2-b", x: 740, y: 178, w: 220, h: 88, icon: "♨️", label: "5-2 熱平衡台", sublabel: "冷水試管放進熱水" },
      { id: "st-g81-5-4", expId: "g8-1-exp-5-4", x: 80, y: 368, w: 220, h: 88, icon: "🧒", label: "5-4 熱脹冷縮與變色台", sublabel: "尿尿小童 · 硫酸銅" },
      { id: "st-g81-5-5-a", expId: "g8-1-exp-5-5-a", x: 410, y: 368, w: 220, h: 88, icon: "🥢", label: "5-5 傳導與輻射台", sublabel: "金屬棒玻璃棒 · 黑布白布" },
      { id: "st-g81-5-5-b", expId: "g8-1-exp-5-5-b", x: 740, y: 368, w: 220, h: 88, icon: "🍵", label: "5-5 熱對流台", sublabel: "茶渣繞圈 · 冷熱反轉" },
    ],

    doors: [
      {
        id: "door-back-g81-ch5",
        x: 466, y: 556, w: 108, h: 64,
        label: "返回 G8 上大廳",
        badge: "← 回大廳",
        color: "#c75d4f",
        targetRoom: "lobby",
        targetSpawn: { x: 192, y: 500 },
      },
    ],
  };
})(window);
