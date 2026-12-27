/**
 * house.config.js｜八年級自然科學第四冊（g8-2，國八下：理化）探究實作屋總藍圖
 * 依八下講義 6 章、35 座「探究實作」實驗台建置
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-2"] = SH.Books["g8-2"] || { rooms: {} });

  book.id = "g8-2";
  book.shortTitle = "G8 下";
  book.name = "G8 下探究實作屋";

  // 大廳 6 扇章節門
  book.chapterDoors = [
    {
      id: "door-g82-ch01",
      chapter: "CH1",
      shortLabel: "Ch1 化學反應",
      label: "Ch1 化學反應",
      badge: "6 座實驗台",
      desc: "1-1 常見的化學反應、1-2 質量守恆定律、1-3 反應式與化學計量",
      color: "#d28443",
      targetRoom: "ch01",
      locked: false,
    },
    {
      id: "door-g82-ch02",
      chapter: "CH2",
      shortLabel: "Ch2 氧化還原反應",
      label: "Ch2 氧化還原反應",
      badge: "6 座實驗台",
      desc: "2-1 氧化反應與活性、2-2 氧化與還原、2-3 氧化還原的應用",
      color: "#c25b4d",
      targetRoom: "ch02",
      locked: false,
    },
    {
      id: "door-g82-ch03",
      chapter: "CH3",
      shortLabel: "Ch3 電解質與酸鹼鹽",
      label: "Ch3 電解質與酸鹼鹽",
      badge: "5 座實驗台",
      desc: "3-1 電解質、3-2 酸和鹼、3-3 酸鹼的強弱與 pH 值、3-4 酸鹼反應",
      color: "#4f9482",
      targetRoom: "ch03",
      locked: false,
    },
    {
      id: "door-g82-ch04",
      chapter: "CH4",
      shortLabel: "Ch4 反應速率與平衡",
      label: "Ch4 反應速率與平衡",
      badge: "6 座實驗台",
      desc: "4-1 反應速率、4-2 可逆反應與平衡",
      color: "#5482b3",
      targetRoom: "ch04",
      locked: false,
    },
    {
      id: "door-g82-ch05",
      chapter: "CH5",
      shortLabel: "Ch5 有機化合物",
      label: "Ch5 有機化合物",
      badge: "6 座實驗台",
      desc: "5-1 有機化合物的組成、5-2 常見的有機化合物、5-3 聚合物與衣料纖維、5-4 有機物在生活中的應用",
      color: "#7c68a3",
      targetRoom: "ch05",
      locked: false,
    },
    {
      id: "door-g82-ch06",
      chapter: "CH6",
      shortLabel: "Ch6 力與壓力",
      label: "Ch6 力與壓力",
      badge: "6 座實驗台",
      desc: "6-1 力與平衡、6-2 摩擦力、6-3 壓力、6-4 浮力",
      color: "#5f8c56",
      targetRoom: "ch06",
      locked: false,
    },
  ];

  book.rooms.lobby = {
    id: "lobby",
    pill: "G8 下探究實作屋",
    title: "G8 下｜化學大廳（6 間房）",
    desc: "從大廳走進 Ch1～Ch6 共 6 間理化實驗室，或由下方大門回到園區。",
    floorColor: "#f0e4d8",
    floorLineColor: "#dfcfbe",
    wallColor: "#f7f1ea",
    spawn: { x: 520, y: 472 },

    board: {
      x: 270, y: 22, w: 500, h: 72,
      title: "G8 下探究實作屋｜理化 6 間實驗室",
      subtitle: "Ch1～Ch6 共 35 座互動實驗台，點亮全部星星吧！",
    },
    windows: [
      { x: 56, y: 24, w: 94, h: 66 },
      { x: 890, y: 24, w: 94, h: 66 },
    ],
    posters: [
      { x: 168, y: 24, w: 92, h: 68, title: "看見反應", lines: ["燃燒 · 變色", "沉澱 · 氣體"] },
      { x: 780, y: 24, w: 92, h: 68, title: "力與壓力", lines: ["摩擦 · 浮力", "水壓 · 大氣"] },
    ],
    rug: { x: 520, y: 372, rx: 154, ry: 72, color: "#f4e2d0", border: "#c8722f" },
    furniture: [
      { type: "plant", x: 46, y: 270, w: 36, h: 36 },
      { type: "plant", x: 958, y: 270, w: 36, h: 36 },
      { type: "bookshelf", x: 44, y: 356, w: 88, h: 52 },
      { type: "bookshelf", x: 908, y: 356, w: 88, h: 52 },
    ],
    npcs: [
      {
        id: "npc-ahao-g82",
        name: "阿豪老師",
        pose: "flask",
        size: 92,
        x: 520,
        y: 304,
        dialog: "歡迎來到「G8 下探究實作屋」！上排 4 扇門是 Ch1 化學反應到 Ch4 反應速率與平衡，下排左右是 Ch5 有機化合物、Ch6 力與壓力，共 35 座實驗台，選一章開始動手做吧！",
      },
    ],
    doors: SH.layoutLobbyDoors(book.chapterDoors),
    stations: [],
  };
})(window);
