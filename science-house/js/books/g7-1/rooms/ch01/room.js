/**
 * rooms/ch01/room.js｜第 1 章〈生命世界與科學方法〉探索室配置
 * 嚴格依據《G7自然.pdf》P.20–23 唯一的探究實作：1-3 顯微鏡的使用與探究（任務 1～7）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  SH.Books["g7-1"] = SH.Books["g7-1"] || { rooms: {} };

  SH.Books["g7-1"].rooms.ch01 = {
    id: "ch01",
    pill: "CH1 探索室",
    title: "第 1 章｜1-3 顯微鏡的使用與探究",
    desc: "桌上配置兩台複式顯微鏡、一台解剖顯微鏡與示範玻片 2 片，依序完成任務 1～7！",
    floorColor: "#eadcc5",
    floorLineColor: "#d9c7aa",
    wallColor: "#f6efe0",
    spawn: { x: 520, y: 500 },

    board: {
      x: 280,
      y: 22,
      w: 480,
      h: 74,
      title: "Ch1 探究實作｜顯微鏡的使用與探究（P.20–23）",
      subtitle: "兩台複式顯微鏡 ＋ 一台解剖顯微鏡 ＋ 同種示範玻片 2 片",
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
        title: "鏡頭長短",
        lines: ["物鏡：低短高長", "目鏡：高短低長"],
      },
      {
        x: 778,
        y: 26,
        w: 98,
        h: 72,
        title: "取鏡守則",
        lines: ["一手握鏡臂", "一手托鏡座"],
      },
    ],

    rug: { x: 520, y: 365, rx: 165, ry: 72, color: "#dceae2", border: "#7aa68e" },

    furniture: [
      { type: "plant", x: 46, y: 150, w: 36, h: 36 },
      { type: "plant", x: 958, y: 150, w: 36, h: 36 },
      { type: "bookshelf", x: 48, y: 470, w: 94, h: 48 },
      { type: "bookshelf", x: 898, y: 470, w: 94, h: 48 },
    ],

    // 依講義 P.20–22 拆成 3 座循序漸進的顯微鏡探究實作台（涵蓋任務 1～7＋P.23 應用）
    stations: [
      {
        id: "st-1-3-a",
        expId: "g7-1-exp-1-3-a",
        x: 118,
        y: 245,
        w: 204,
        h: 100,
        icon: "🔍",
        label: "任務 1–3｜構造與準備台",
        sublabel: "構造指認 · 鏡頭長短 · 6步驟準備",
      },
      {
        id: "st-1-3-b",
        expId: "g7-1-exp-1-3-b",
        x: 418,
        y: 220,
        w: 204,
        h: 100,
        icon: "🔬",
        label: "任務 4–6｜雙複式對照台",
        sublabel: "4X vs 10X · 光圈 · 粗細調節輪",
      },
      {
        id: "st-1-3-c",
        expId: "g7-1-exp-1-3-c",
        x: 718,
        y: 245,
        w: 204,
        h: 100,
        icon: "🔭",
        label: "任務 7｜雙鏡成像方向台",
        sublabel: "複式 vs 解剖 · 紅豆＆麻糬實戰",
      },
    ],

    // 返回中央大廳的門
    doors: [
      {
        id: "door-back-lobby",
        x: 466,
        y: 556,
        w: 108,
        h: 64,
        label: "返回中央大廳",
        badge: "← 回大廳",
        color: "#7a9e89",
        targetRoom: "lobby",
        targetSpawn: { x: 180, y: 215 },
      },
    ],
  };
})(window);
