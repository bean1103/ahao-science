/**
 * rooms/ch06/room.js｜G9 上第 6 章〈板塊運動與岩層的秘密〉探索室配置
 * 嚴格依據《G902.pdf》第 6 章 2 項探究實作：
 * 6-1 板塊間的相對運動（白紙模擬冰島中洋脊，P.172–173）、6-2 褶皺與斷層（紙黏土模擬，P.179–180）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  SH.Books["g9-1"] = SH.Books["g9-1"] || { rooms: {} };

  SH.Books["g9-1"].rooms.ch06 = {
    id: "ch06",
    pill: "G9 上 · CH6",
    title: "第 6 章｜板塊運動與岩層的秘密",
    desc: "從桌縫拉出白紙模擬冰島中洋脊海底擴張，並用未乾與吹乾紙黏土模擬褶皺與三種斷層！",
    floorColor: "#eedfdb",
    floorLineColor: "#ddc7c1",
    wallColor: "#f8efec",
    spawn: { x: 520, y: 500 },

    board: {
      x: 265,
      y: 22,
      w: 510,
      h: 74,
      title: "Ch6 探究實作｜冰島中洋脊模擬 × 褶皺與斷層紙黏土",
      subtitle: "對應講義 P.172–180｜共 2 座地質互動實驗台等你操作！",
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
        title: "中洋脊張裂",
        lines: ["越近脊越年輕", "兩側對稱擴張"],
      },
      {
        x: 786,
        y: 26,
        w: 92,
        h: 72,
        title: "斷層口訣",
        lines: ["拉張＝正斷層", "擠壓＝逆斷層"],
      },
    ],

    rug: { x: 520, y: 365, rx: 162, ry: 70, color: "#f2dedb", border: "#b85c5c" },

    furniture: [
      { type: "plant", x: 46, y: 150, w: 36, h: 36 },
      { type: "plant", x: 958, y: 150, w: 36, h: 36 },
      { type: "bookshelf", x: 48, y: 470, w: 94, h: 48 },
      { type: "bookshelf", x: 898, y: 470, w: 94, h: 48 },
    ],

    stations: [
      {
        id: "st-g91-6-1",
        expId: "g9-1-exp-6-1",
        x: 130,
        y: 245,
        w: 270,
        h: 108,
        icon: "🌋",
        label: "6-1 模擬冰島中洋脊台",
        sublabel: "白紙桌縫拉出 · 對稱年齡條帶",
      },
      {
        id: "st-g91-6-2",
        expId: "g9-1-exp-6-2",
        x: 640,
        y: 245,
        w: 270,
        h: 108,
        icon: "⛰️",
        label: "6-2 褶皺與斷層黏土台",
        sublabel: "未乾褶皺 · 吹乾正/逆/平移斷層",
      },
    ],

    doors: [
      {
        id: "door-back-g91-ch6",
        x: 466,
        y: 556,
        w: 108,
        h: 64,
        label: "返回 G9 上大廳",
        badge: "← 回大廳",
        color: "#b85c5c",
        targetRoom: "lobby",
        targetSpawn: { x: 192, y: 495 },
      },
    ],
  };
})(window);
