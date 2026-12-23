/**
 * rooms/ch02/room.js｜第 2 章〈生物體的組成〉探索室配置
 * 嚴格依據《G7自然.pdf》第 2 章兩項探究實作：2-1 細胞的觀察（P.32–33）、2-3 醃蘿蔔（P.40–41）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  SH.Books["g7-1"] = SH.Books["g7-1"] || { rooms: {} };

  SH.Books["g7-1"].rooms.ch02 = {
    id: "ch02",
    pill: "CH2 探索室",
    title: "第 2 章｜生物體的組成",
    desc: "操作複式顯微鏡觀察動植物細胞並用手機拍照，再動手進行醃蘿蔔滲透作用實驗！",
    floorColor: "#e6ddc7",
    floorLineColor: "#d4c8ab",
    wallColor: "#f3f1e4",
    spawn: { x: 520, y: 500 },

    board: {
      x: 280,
      y: 22,
      w: 480,
      h: 74,
      title: "Ch2 探究實作｜細胞的觀察 × 醃蘿蔔（P.32–41）",
      subtitle: "動手染色拍細胞、用鑽芯器與電子秤揭開水分進出細胞的秘密！",
    },

    windows: [
      { x: 56, y: 26, w: 92, h: 66 },
      { x: 892, y: 26, w: 92, h: 66 },
    ],

    posters: [
      {
        x: 164,
        y: 26,
        w: 98,
        h: 72,
        title: "細胞學說",
        lines: ["生物皆由細胞構成", "生命現象基本單位"],
      },
      {
        x: 778,
        y: 26,
        w: 98,
        h: 72,
        title: "滲透作用",
        lines: ["水分子通過細胞膜", "往高濃度處移動"],
      },
    ],

    rug: { x: 520, y: 365, rx: 165, ry: 72, color: "#dce8ee", border: "#6d98b0" },

    furniture: [
      { type: "plant", x: 46, y: 150, w: 36, h: 36 },
      { type: "plant", x: 958, y: 150, w: 36, h: 36 },
      { type: "bookshelf", x: 48, y: 470, w: 94, h: 48 },
      { type: "bookshelf", x: 898, y: 470, w: 94, h: 48 },
    ],

    // 第 2 章 2 座正式探究實作台
    stations: [
      {
        id: "st-2-1",
        expId: "g7-1-exp-2-1",
        x: 185,
        y: 235,
        w: 256,
        h: 108,
        icon: "🔬",
        label: "2-1 細胞的觀察實驗台",
        sublabel: "水埋玻片 · 亞甲藍液 · 手機拍照",
      },
      {
        id: "st-2-3",
        expId: "g7-1-exp-2-3",
        x: 599,
        y: 235,
        w: 256,
        h: 108,
        icon: "🥣",
        label: "2-3 醃蘿蔔滲透實驗台",
        sublabel: "鑽芯器 · 電子秤 · 四組對照",
      },
    ],

    doors: [
      {
        id: "door-back-lobby-ch2",
        x: 466,
        y: 556,
        w: 108,
        h: 64,
        label: "返回中央大廳",
        badge: "← 回大廳",
        color: "#6b93ab",
        targetRoom: "lobby",
        targetSpawn: { x: 520, y: 215 },
      },
    ],
  };
})(window);
