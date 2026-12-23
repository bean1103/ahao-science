/**
 * rooms/ch02/room.js｜G8 上第 2 章〈物質的世界〉實驗室配置
 * 依 113 學年八上講義第 2 章「探究實作」（P.42–59），共 6 座實驗台
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-1"] = SH.Books["g8-1"] || { rooms: {} });

  book.rooms.ch02 = {
    id: "ch02",
    pill: "G8 上 · CH2",
    title: "第 2 章｜物質的世界",
    desc: "點一座實驗台開始動手做，完成任務並核對結論，就能點亮星星！",
    floorColor: "#dcebe6",
    floorLineColor: "#c8dcd5",
    wallColor: "#f7f8f7",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255, y: 22, w: 530, h: 74,
      title: "Ch2 物質的世界｜探究實作",
      subtitle: "對應講義 P.42–59｜共 6 座互動實驗台",
    },
    windows: [
      { x: 52, y: 26, w: 90, h: 66 },
      { x: 898, y: 26, w: 90, h: 66 },
    ],
    posters: [
      { x: 154, y: 26, w: 92, h: 72, title: "物質變化", lines: ["有新物質", "就是化學變化"] },
      { x: 794, y: 26, w: 92, h: 72, title: "分離方法", lines: ["溶解 · 過濾", "結晶 · 色層分析"] },
    ],
    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#d3e6e3", border: "#46968c" },
    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      { id: "st-g81-2-1-a", expId: "g8-1-exp-2-1-a", x: 80, y: 178, w: 220, h: 88, icon: "🔥", label: "2-1 物理與化學變化台", sublabel: "撕紙燒紙 · 石灰水 · 13 種分類" },
      { id: "st-g81-2-1-b", expId: "g8-1-exp-2-1-b", x: 410, y: 178, w: 220, h: 88, icon: "🫧", label: "2-1 氧氣製備檢驗台", sublabel: "排水集氣 · 線香 · 石灰水" },
      { id: "st-g81-2-2-a", expId: "g8-1-exp-2-2-a", x: 740, y: 178, w: 220, h: 88, icon: "🧋", label: "2-2 調配濃度台", sublabel: "營養標示 · 10% 與 20% 糖水" },
      { id: "st-g81-2-2-b", expId: "g8-1-exp-2-2-b", x: 80, y: 368, w: 220, h: 88, icon: "🥤", label: "2-2 溶解度台", sublabel: "汽水冒泡 · 硝酸鉀飽和" },
      { id: "st-g81-2-3-a", expId: "g8-1-exp-2-3-a", x: 410, y: 368, w: 220, h: 88, icon: "🖍️", label: "2-3 色層分析台", sublabel: "黑色彩色筆藏了幾種顏色" },
      { id: "st-g81-2-3-b", expId: "g8-1-exp-2-3-b", x: 740, y: 368, w: 220, h: 88, icon: "🧂", label: "2-3 粗鹽純化台", sublabel: "溶解 · 過濾 · 蒸發結晶" },
    ],

    doors: [
      {
        id: "door-back-g81-ch2",
        x: 466, y: 556, w: 108, h: 64,
        label: "返回 G8 上大廳",
        badge: "← 回大廳",
        color: "#46968c",
        targetRoom: "lobby",
        targetSpawn: { x: 400, y: 226 },
      },
    ],
  };
})(window);
