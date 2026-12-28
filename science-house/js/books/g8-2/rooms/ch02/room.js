/**
 * rooms/ch02/room.js｜G8 下第 2 章〈氧化還原反應〉實驗室配置
 * 依八下講義第 2 章「探究實作」（P.35–48），共 6 座實驗台
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-2"] = SH.Books["g8-2"] || { rooms: {} });

  book.rooms.ch02 = {
    id: "ch02",
    pill: "G8 下 · CH2",
    title: "第 2 章｜氧化還原反應",
    desc: "點一座實驗台開始動手做，完成任務並核對結論，就能點亮星星！",
    floorColor: "#f3e0da",
    floorLineColor: "#e3c8bf",
    wallColor: "#f7f8f7",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255, y: 22, w: 530, h: 74,
      title: "Ch2 氧化還原反應｜探究實作",
      subtitle: "對應講義 P.35–48｜共 6 座互動實驗台",
    },
    windows: [
      { x: 52, y: 26, w: 90, h: 66 },
      { x: 898, y: 26, w: 90, h: 66 },
    ],
    posters: [
      { x: 154, y: 26, w: 92, h: 72, title: "活性大小", lines: ["鎂 > 鋅", "鋅 > 銅"] },
      { x: 794, y: 26, w: 92, h: 72, title: "氧化還原", lines: ["得到氧是氧化", "失去氧是還原"] },
    ],
    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#f3e0da", border: "#c25b4d" },
    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      { id: "st-g82-2-1-a", expId: "g8-2-exp-2-1-a", x: 80, y: 178, w: 220, h: 88, icon: "✨", label: "2-1 金屬燃燒台", sublabel: "鎂、鋅、銅 · 活性排名" },
      { id: "st-g82-2-1-b", expId: "g8-2-exp-2-1-b", x: 410, y: 178, w: 220, h: 88, icon: "💨", label: "2-1 非金屬燃燒台", sublabel: "硫粉和木炭 · 酸性氧化物" },
      { id: "st-g82-2-2", expId: "g8-2-exp-2-2", x: 740, y: 178, w: 220, h: 88, icon: "🎇", label: "2-2 鎂帶滅火台", sublabel: "二氧化碳裡繼續燒 · 氧搬家" },
      { id: "st-g82-2-3-a", expId: "g8-2-exp-2-3-a", x: 80, y: 368, w: 220, h: 88, icon: "🍊", label: "2-3 維他命C台", sublabel: "碘液褪色 · 抗氧化" },
      { id: "st-g82-2-3-b", expId: "g8-2-exp-2-3-b", x: 410, y: 368, w: 220, h: 88, icon: "🧴", label: "2-3 漂白水台", sublabel: "醬油變淡 · 使用安全" },
      { id: "st-g82-2-3-c", expId: "g8-2-exp-2-3-c", x: 740, y: 368, w: 220, h: 88, icon: "✉️", label: "2-3 無字天書台", sublabel: "字不見了 · 又回來了" },
    ],

    doors: [
      {
        id: "door-back-g82-ch2",
        x: 466, y: 556, w: 108, h: 64,
        label: "返回 G8 下大廳",
        badge: "← 回大廳",
        color: "#c25b4d",
        targetRoom: "lobby",
        targetSpawn: { x: 363, y: 226 },
      },
    ],
  };
})(window);
