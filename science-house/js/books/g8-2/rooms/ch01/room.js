/**
 * rooms/ch01/room.js｜G8 下第 1 章〈化學反應〉實驗室配置
 * 依八下講義第 1 章「探究實作」（P.2–21），共 6 座實驗台
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-2"] = SH.Books["g8-2"] || { rooms: {} });

  book.rooms.ch01 = {
    id: "ch01",
    pill: "G8 下 · CH1",
    title: "第 1 章｜化學反應",
    desc: "點一座實驗台開始動手做，完成任務並核對結論，就能點亮星星！",
    floorColor: "#f3e6d6",
    floorLineColor: "#e4d0b6",
    wallColor: "#f7f8f7",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255, y: 22, w: 530, h: 74,
      title: "Ch1 化學反應｜探究實作",
      subtitle: "對應講義 P.2–21｜共 6 座互動實驗台",
    },
    windows: [
      { x: 52, y: 26, w: 90, h: 66 },
      { x: 898, y: 26, w: 90, h: 66 },
    ],
    posters: [
      { x: 154, y: 26, w: 92, h: 72, title: "質量守恆", lines: ["反應前後", "總質量不變"] },
      { x: 794, y: 26, w: 92, h: 72, title: "看見反應", lines: ["沉澱 · 氣體", "變色 · 冷熱"] },
    ],
    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#f3e6d6", border: "#d28443" },
    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      { id: "st-g82-1-1-a", expId: "g8-2-exp-1-1-a", x: 80, y: 178, w: 220, h: 88, icon: "🧁", label: "1-1 小蘇打加熱台", sublabel: "石灰水變混濁 · 先移導管再熄火" },
      { id: "st-g82-1-1-b", expId: "g8-2-exp-1-1-b", x: 410, y: 178, w: 220, h: 88, icon: "💎", label: "1-1 硫酸銅變色台", sublabel: "藍色變白色 · 吸熱和放熱" },
      { id: "st-g82-1-2-a", expId: "g8-2-exp-1-2-a", x: 740, y: 178, w: 220, h: 88, icon: "🛍️", label: "1-2 沉澱反應台", sublabel: "白色沉澱 · 混合前後秤重" },
      { id: "st-g82-1-2-b", expId: "g8-2-exp-1-2-b", x: 80, y: 368, w: 220, h: 88, icon: "🪨", label: "1-2 大理石冒泡台", sublabel: "密閉和開口 · 質量比一比" },
      { id: "st-g82-1-2-c", expId: "g8-2-exp-1-2-c", x: 410, y: 368, w: 220, h: 88, icon: "🔥", label: "1-2 鋼絲絨燃燒台", sublabel: "燒完變重 · 多了氧氣" },
      { id: "st-g82-1-3", expId: "g8-2-exp-1-3", x: 740, y: 368, w: 220, h: 88, icon: "🔘", label: "1-3 反應式鈕扣台", sublabel: "拼分子 · 平衡反應式" },
    ],

    doors: [
      {
        id: "door-back-g82-ch1",
        x: 466, y: 556, w: 108, h: 64,
        label: "返回 G8 下大廳",
        badge: "← 回大廳",
        color: "#d28443",
        targetRoom: "lobby",
        targetSpawn: { x: 150, y: 226 },
      },
    ],
  };
})(window);
