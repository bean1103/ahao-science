/**
 * rooms/ch04/room.js｜G8 上第 4 章〈光、影像與顏色〉實驗室配置
 * 依 113 學年八上講義第 4 章「探究實作」（P.23–59），共 6 座實驗台
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-1"] = SH.Books["g8-1"] || { rooms: {} });

  book.rooms.ch04 = {
    id: "ch04",
    pill: "G8 上 · CH4",
    title: "第 4 章｜光、影像與顏色",
    desc: "點一座實驗台開始動手做，完成任務並核對結論，就能點亮星星！",
    floorColor: "#f1e6d2",
    floorLineColor: "#e0d1b5",
    wallColor: "#f7f8f7",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255, y: 22, w: 530, h: 74,
      title: "Ch4 光、影像與顏色｜探究實作",
      subtitle: "對應講義 P.23–59｜共 6 座互動實驗台",
    },
    windows: [
      { x: 52, y: 26, w: 90, h: 66 },
      { x: 898, y: 26, w: 90, h: 66 },
    ],
    posters: [
      { x: 154, y: 26, w: 92, h: 72, title: "光的路徑", lines: ["直線前進", "反射與折射"] },
      { x: 794, y: 26, w: 92, h: 72, title: "光的三原色", lines: ["紅 · 綠 · 藍", "合起來是白光"] },
    ],
    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#f2e3d1", border: "#c98b3e" },
    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      { id: "st-g81-4-1", expId: "g8-1-exp-4-1", x: 80, y: 178, w: 220, h: 88, icon: "🕯️", label: "4-1 針孔成像台", sublabel: "雷射光 · 三色 LED 顛倒的像" },
      { id: "st-g81-4-2", expId: "g8-1-exp-4-2", x: 410, y: 178, w: 220, h: 88, icon: "🥄", label: "4-2 凹凸面鏡台", sublabel: "平行光 · 鏡中的玩偶" },
      { id: "st-g81-4-3", expId: "g8-1-exp-4-3", x: 740, y: 178, w: 220, h: 88, icon: "🪙", label: "4-3 光的折射台", sublabel: "碗裡的硬幣 · 折斷的筷子" },
      { id: "st-g81-4-4", expId: "g8-1-exp-4-4", x: 80, y: 368, w: 220, h: 88, icon: "🔍", label: "4-4 凸透鏡成像台", sublabel: "找焦距 · 五種成像位置" },
      { id: "st-g81-4-5-a", expId: "g8-1-exp-4-5-a", x: 410, y: 368, w: 220, h: 88, icon: "🌈", label: "4-5 色散與混色台", sublabel: "三稜鏡 · 紅綠藍手指燈" },
      { id: "st-g81-4-5-b", expId: "g8-1-exp-4-5-b", x: 740, y: 368, w: 220, h: 88, icon: "🎨", label: "4-5 顏色大變身台", sublabel: "色光照色紙 · 疊玻璃紙" },
    ],

    doors: [
      {
        id: "door-back-g81-ch4",
        x: 466, y: 556, w: 108, h: 64,
        label: "返回 G8 上大廳",
        badge: "← 回大廳",
        color: "#c98b3e",
        targetRoom: "lobby",
        targetSpawn: { x: 880, y: 226 },
      },
    ],
  };
})(window);
