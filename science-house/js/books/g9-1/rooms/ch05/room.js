/**
 * rooms/ch05/room.js｜G9 上第 5 章〈地球的環境〉探索室配置
 * 嚴格依據《G902.pdf》第 5 章 2 項探究實作：
 * 5-3 辨別岩石（P.162，彈性進行）、5-3 常見的礦物（P.163–164）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  SH.Books["g9-1"] = SH.Books["g9-1"] || { rooms: {} };

  SH.Books["g9-1"].rooms.ch05 = {
    id: "ch05",
    pill: "G9 上 · CH5",
    title: "第 5 章｜地球的環境",
    desc: "用放大鏡辨別火成岩、沉積岩與變質岩，再以指甲、鐵釘與稀鹽酸鑑定滑石、方解石與石英！",
    floorColor: "#dde9ef",
    floorLineColor: "#c5d8e2",
    wallColor: "#edf5f8",
    spawn: { x: 520, y: 500 },

    board: {
      x: 265,
      y: 22,
      w: 510,
      h: 74,
      title: "Ch5 探究實作｜三大岩類辨別 × 常見礦物鑑定",
      subtitle: "對應講義 P.162–164｜共 2 座地科互動實驗台等你探索！",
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
        title: "三大岩類",
        lines: ["火成 · 沉積", "高溫高壓變質"],
      },
      {
        x: 786,
        y: 26,
        w: 92,
        h: 72,
        title: "礦物鑑定",
        lines: ["指甲2.5 鐵釘5", "方解石遇酸冒泡"],
      },
    ],

    rug: { x: 520, y: 365, rx: 162, ry: 70, color: "#d5e7f0", border: "#4a8fb8" },

    furniture: [
      { type: "plant", x: 46, y: 150, w: 36, h: 36 },
      { type: "plant", x: 958, y: 150, w: 36, h: 36 },
      { type: "bookshelf", x: 48, y: 470, w: 94, h: 48 },
      { type: "bookshelf", x: 898, y: 470, w: 94, h: 48 },
    ],

    stations: [
      {
        id: "st-g91-5-3-a",
        expId: "g9-1-exp-5-3-a",
        x: 130,
        y: 245,
        w: 270,
        h: 108,
        icon: "🪨",
        label: "5-3 三大岩類辨別台",
        sublabel: "火成岩 · 沉積岩 · 變質岩分類",
      },
      {
        id: "st-g91-5-3-b",
        expId: "g9-1-exp-5-3-b",
        x: 640,
        y: 245,
        w: 270,
        h: 108,
        icon: "💎",
        label: "5-3 常見礦物鑑定台",
        sublabel: "滑石 · 方解石 · 石英 · 滴鹽酸",
      },
    ],

    doors: [
      {
        id: "door-back-g91-ch5",
        x: 466,
        y: 556,
        w: 108,
        h: 64,
        label: "返回 G9 上大廳",
        badge: "← 回大廳",
        color: "#4a8fb8",
        targetRoom: "lobby",
        targetSpawn: { x: 921, y: 226 },
      },
    ],
  };
})(window);
