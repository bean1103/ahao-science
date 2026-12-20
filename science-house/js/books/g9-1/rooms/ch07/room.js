/**
 * rooms/ch07/room.js｜G9 上第 7 章〈浩瀚的宇宙〉探索室配置
 * 嚴格依據《G902.pdf》第 7 章 4 項探究實作：
 * 7-2 晝夜交替（P.212–213）、7-2 四季直射斜射（P.213）、7-3 月相變化（P.222–223）、7-3 模擬日食/月食（P.224–225）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  SH.Books["g9-1"] = SH.Books["g9-1"] || { rooms: {} };

  SH.Books["g9-1"].rooms.ch07 = {
    id: "ch07",
    pill: "G9 上 · CH7",
    title: "第 7 章｜浩瀚的宇宙",
    desc: "轉動地球儀探索晝夜交替、用手電筒量測四季直射斜射，再用黑黃球與籃球桌球模擬月相與日月食！",
    floorColor: "#dce1ee",
    floorLineColor: "#c4cde2",
    wallColor: "#eceff7",
    spawn: { x: 520, y: 500 },

    board: {
      x: 265,
      y: 22,
      w: 510,
      h: 74,
      title: "Ch7 探究實作｜晝夜四季 × 月相變化 × 日食與月食",
      subtitle: "對應講義 P.212–225｜共 4 座天文互動實驗台等你觀測！",
    },

    windows: [
      { x: 56, y: 26, w: 92, h: 66 },
      { x: 892, y: 26, w: 92, h: 66 },
    ],

    posters: [
      {
        x: 162,
        y: 26,
        w: 92,
        h: 72,
        title: "自轉與四季",
        lines: ["北極看逆時針", "直射單位能量高"],
      },
      {
        x: 786,
        y: 26,
        w: 92,
        h: 72,
        title: "月相日月食",
        lines: ["初一朔可日食", "十五望可月食"],
      },
    ],

    rug: { x: 520, y: 365, rx: 165, ry: 72, color: "#d5ddf2", border: "#485987" },

    furniture: [
      { type: "plant", x: 46, y: 150, w: 36, h: 36 },
      { type: "plant", x: 958, y: 150, w: 36, h: 36 },
      { type: "bookshelf", x: 48, y: 470, w: 94, h: 48 },
      { type: "bookshelf", x: 898, y: 470, w: 94, h: 48 },
    ],

    stations: [
      {
        id: "st-g91-7-2-a",
        expId: "g9-1-exp-7-2-a",
        x: 120,
        y: 195,
        w: 220,
        h: 96,
        icon: "🌍",
        label: "7-2 晝夜交替地球儀台",
        sublabel: "北極俯視 · 逆時針自轉 · 台灣",
      },
      {
        id: "st-g91-7-2-b",
        expId: "g9-1-exp-7-2-b",
        x: 700,
        y: 195,
        w: 220,
        h: 96,
        icon: "🔦",
        label: "7-2 四季直射斜射台",
        sublabel: "手電筒角度 · 方格紙受光面積",
      },
      {
        id: "st-g91-7-3-a",
        expId: "g9-1-exp-7-3-a",
        x: 120,
        y: 355,
        w: 220,
        h: 96,
        icon: "🌗",
        label: "7-3 黑黃球月相變化台",
        sublabel: "初一朔 · 上弦 · 十五望 · 下弦",
      },
      {
        id: "st-g91-7-3-b",
        expId: "g9-1-exp-7-3-b",
        x: 700,
        y: 355,
        w: 220,
        h: 96,
        icon: "🌑",
        label: "7-3 日食與月食模擬台",
        sublabel: "籃球桌球 · 本影半影 · 日環食",
      },
    ],

    doors: [
      {
        id: "door-back-g91-ch7",
        x: 466,
        y: 556,
        w: 108,
        h: 64,
        label: "返回 G9 上大廳",
        badge: "← 回大廳",
        color: "#485987",
        targetRoom: "lobby",
        targetSpawn: { x: 848, y: 495 },
      },
    ],
  };
})(window);
