/**
 * rooms/ch03/room.js｜G8 下第 3 章〈電解質與酸鹼鹽〉實驗室配置
 * 依八下講義第 3 章「探究實作」（P.1–27），共 5 座實驗台
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-2"] = SH.Books["g8-2"] || { rooms: {} });

  book.rooms.ch03 = {
    id: "ch03",
    pill: "G8 下 · CH3",
    title: "第 3 章｜電解質與酸鹼鹽",
    desc: "點一座實驗台開始動手做，完成任務並核對結論，就能點亮星星！",
    floorColor: "#deeee9",
    floorLineColor: "#c3ddd5",
    wallColor: "#f7f8f7",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255, y: 22, w: 530, h: 74,
      title: "Ch3 電解質與酸鹼鹽｜探究實作",
      subtitle: "對應講義 P.1–27｜共 5 座互動實驗台",
    },
    windows: [
      { x: 52, y: 26, w: 90, h: 66 },
      { x: 898, y: 26, w: 90, h: 66 },
    ],
    posters: [
      { x: 154, y: 26, w: 92, h: 72, title: "pH 值", lines: ["小於 7 酸性", "大於 7 鹼性"] },
      { x: 794, y: 26, w: 92, h: 72, title: "酸加水", lines: ["酸慢慢倒", "進水裡"] },
    ],
    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#deeee9", border: "#4f9482" },
    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      { id: "st-g82-3-1", expId: "g8-2-exp-3-1", x: 80, y: 178, w: 220, h: 88, icon: "💡", label: "3-1 電解質導電台", sublabel: "燈泡會亮嗎 · 離子怎麼跑" },
      { id: "st-g82-3-2", expId: "g8-2-exp-3-2", x: 410, y: 178, w: 220, h: 88, icon: "🧪", label: "3-2 酸鹼性質台", sublabel: "試紙 · 鎂帶 · 大理石 · 油脂" },
      { id: "st-g82-3-3-a", expId: "g8-2-exp-3-3-a", x: 740, y: 178, w: 220, h: 88, icon: "🌈", label: "3-3 五彩酸鹼台", sublabel: "廣用指示劑 · 調出五種顏色" },
      { id: "st-g82-3-3-b", expId: "g8-2-exp-3-3-b", x: 80, y: 368, w: 220, h: 88, icon: "💧", label: "3-3 加水稀釋台", sublabel: "pH 靠近 7 · 不會超過 7" },
      { id: "st-g82-3-4", expId: "g8-2-exp-3-4", x: 410, y: 368, w: 220, h: 88, icon: "🌸", label: "3-4 酸鹼中和台", sublabel: "酚酞變紅 · 蒸發出食鹽" },
    ],

    doors: [
      {
        id: "door-back-g82-ch3",
        x: 466, y: 556, w: 108, h: 64,
        label: "返回 G8 下大廳",
        badge: "← 回大廳",
        color: "#4f9482",
        targetRoom: "lobby",
        targetSpawn: { x: 677, y: 226 },
      },
    ],
  };
})(window);
