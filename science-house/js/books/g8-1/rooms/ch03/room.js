/**
 * rooms/ch03/room.js｜G8 上第 3 章〈波動與聲音〉實驗室配置
 * 依 113 學年八上講義第 3 章「探究實作」（P.2–18），共 5 座實驗台
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-1"] = SH.Books["g8-1"] || { rooms: {} });

  book.rooms.ch03 = {
    id: "ch03",
    pill: "G8 上 · CH3",
    title: "第 3 章｜波動與聲音",
    desc: "點一座實驗台開始動手做，完成任務並核對結論，就能點亮星星！",
    floorColor: "#e0e4f0",
    floorLineColor: "#ccd3e6",
    wallColor: "#f7f8f7",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255, y: 22, w: 530, h: 74,
      title: "Ch3 波動與聲音｜探究實作",
      subtitle: "對應講義 P.2–18｜共 5 座互動實驗台",
    },
    windows: [
      { x: 52, y: 26, w: 90, h: 66 },
      { x: 898, y: 26, w: 90, h: 66 },
    ],
    posters: [
      { x: 154, y: 26, w: 92, h: 72, title: "波的種類", lines: ["橫波：互相垂直", "縱波：互相平行"] },
      { x: 794, y: 26, w: 92, h: 72, title: "聲音三要素", lines: ["響度 · 音調", "音色"] },
    ],
    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#dbe0ee", border: "#687cb8" },
    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      { id: "st-g81-3-1", expId: "g8-1-exp-3-1", x: 80, y: 178, w: 220, h: 88, icon: "🌊", label: "3-1 水波與彈簧波台", sublabel: "葉片 · 髮圈 · 橫波縱波" },
      { id: "st-g81-3-2-a", expId: "g8-1-exp-3-2-a", x: 410, y: 178, w: 220, h: 88, icon: "🔔", label: "3-2 聲音的產生台", sublabel: "音叉 · 直尺 · 喉嚨" },
      { id: "st-g81-3-2-b", expId: "g8-1-exp-3-2-b", x: 740, y: 178, w: 220, h: 88, icon: "🛎️", label: "3-2 聲音的傳播台", sublabel: "抽掉空氣 · 音速賽跑" },
      { id: "st-g81-3-3", expId: "g8-1-exp-3-3", x: 190, y: 368, w: 220, h: 88, icon: "🧪", label: "3-3 聲音比一比台", sublabel: "敲試管吹試管 · 看波形" },
      { id: "st-g81-3-4", expId: "g8-1-exp-3-4", x: 630, y: 368, w: 220, h: 88, icon: "📡", label: "3-4 回聲與聽力測試台", sublabel: "聽診器 · 聲納 · 超聲波" },
    ],

    doors: [
      {
        id: "door-back-g81-ch3",
        x: 466, y: 556, w: 108, h: 64,
        label: "返回 G8 上大廳",
        badge: "← 回大廳",
        color: "#687cb8",
        targetRoom: "lobby",
        targetSpawn: { x: 640, y: 226 },
      },
    ],
  };
})(window);
