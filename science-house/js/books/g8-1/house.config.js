/**
 * house.config.js｜八年級自然科學第三冊（g8-1，國八上：理化）探究實作屋總藍圖
 * 依 113 學年八上講義 6 章、33 座「探究實作」實驗台建置
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-1"] = SH.Books["g8-1"] || { rooms: {} });

  book.id = "g8-1";
  book.shortTitle = "G8 上";
  book.name = "G8 上探究實作屋";

  // 大廳 6 扇章節門
  book.chapterDoors = [
    {
      id: "door-g81-ch01",
      chapter: "CH1",
      shortLabel: "Ch1 基本測量",
      label: "Ch1 基本測量",
      badge: "6 座實驗台",
      desc: "1-1 天平與時間、1-2 測量與估計、1-3 體積、密度與吐司實驗",
      color: "#4a8fb8",
      targetRoom: "ch01",
      locked: false,
    },
    {
      id: "door-g81-ch02",
      chapter: "CH2",
      shortLabel: "Ch2 物質的世界",
      label: "Ch2 物質的世界",
      badge: "6 座實驗台",
      desc: "2-1 物質變化與氧氣製備、2-2 濃度與溶解度、2-3 色層分析與粗鹽純化",
      color: "#46968c",
      targetRoom: "ch02",
      locked: false,
    },
    {
      id: "door-g81-ch03",
      chapter: "CH3",
      shortLabel: "Ch3 波動與聲音",
      label: "Ch3 波動與聲音",
      badge: "5 座實驗台",
      desc: "3-1 水波與彈簧波、3-2 聲音的產生與傳播、3-3 三要素、3-4 回聲與超聲波",
      color: "#687cb8",
      targetRoom: "ch03",
      locked: false,
    },
    {
      id: "door-g81-ch04",
      chapter: "CH4",
      shortLabel: "Ch4 光、影像與顏色",
      label: "Ch4 光、影像與顏色",
      badge: "6 座實驗台",
      desc: "4-1 針孔成像、4-2 凹凸面鏡、4-3 折射、4-4 凸透鏡、4-5 色散與顏色",
      color: "#c98b3e",
      targetRoom: "ch04",
      locked: false,
    },
    {
      id: "door-g81-ch05",
      chapter: "CH5",
      shortLabel: "Ch5 溫度與熱",
      label: "Ch5 溫度與熱",
      badge: "6 座實驗台",
      desc: "5-1 自製溫度計、5-2 熱量、5-4 熱脹冷縮、5-5 傳導對流輻射",
      color: "#c75d4f",
      targetRoom: "ch05",
      locked: false,
    },
    {
      id: "door-g81-ch06",
      chapter: "CH6",
      shortLabel: "Ch6 物質的基本結構",
      label: "Ch6 物質的基本結構",
      badge: "4 座實驗台",
      desc: "6-1 元素與化合物、6-2 金屬與非金屬、6-4 元素卡牌與同族反應",
      color: "#7968a6",
      targetRoom: "ch06",
      locked: false,
    },
  ];

  book.rooms.lobby = {
    id: "lobby",
    pill: "G8 上探究實作屋",
    title: "G8 上｜理化大廳（6 間房）",
    desc: "從大廳走進 Ch1～Ch6 共 6 間理化實驗室，或由下方大門回到園區。",
    floorColor: "#dde7ee",
    floorLineColor: "#c8d6e0",
    wallColor: "#edf3f7",
    spawn: { x: 520, y: 472 },

    board: {
      x: 270, y: 22, w: 500, h: 72,
      title: "G8 上探究實作屋｜理化 6 間實驗室",
      subtitle: "Ch1～Ch6 共 33 座互動實驗台，點亮全部星星吧！",
    },
    windows: [
      { x: 56, y: 24, w: 94, h: 66 },
      { x: 890, y: 24, w: 94, h: 66 },
    ],
    posters: [
      { x: 168, y: 24, w: 92, h: 68, title: "動手測量", lines: ["質量 · 體積", "溫度 · 時間"] },
      { x: 780, y: 24, w: 92, h: 68, title: "看見現象", lines: ["聲音 · 光", "熱 · 元素"] },
    ],
    rug: { x: 520, y: 372, rx: 154, ry: 72, color: "#dce9f2", border: "#5d96ba" },
    furniture: [
      { type: "plant", x: 46, y: 270, w: 36, h: 36 },
      { type: "plant", x: 958, y: 270, w: 36, h: 36 },
      { type: "bookshelf", x: 44, y: 356, w: 88, h: 52 },
      { type: "bookshelf", x: 908, y: 356, w: 88, h: 52 },
    ],
    npcs: [
      {
        id: "npc-ahao-g81",
        name: "阿豪老師",
        pose: "flask",
        size: 92,
        x: 520,
        y: 304,
        dialog: "歡迎來到「G8 上探究實作屋」！上排 4 扇門是 Ch1 基本測量到 Ch4 光、影像與顏色，下排左右是 Ch5 溫度與熱、Ch6 物質的基本結構，共 33 座實驗台，選一章開始動手做吧！",
      },
    ],
    doors: SH.layoutLobbyDoors(book.chapterDoors),
    stations: [],
  };
})(window);
