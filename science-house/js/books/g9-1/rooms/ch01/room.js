/**
 * rooms/ch01/room.js｜G9 上第 1 章〈直線運動〉探索室配置
 * 嚴格依據《G902.pdf》第 1 章 2 項探究實作：
 * 1-2 位置-時間關係圖（P.9–11）、1-3 打點計時器（P.18–21）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  SH.Books["g9-1"] = SH.Books["g9-1"] || { rooms: {} };

  SH.Books["g9-1"].rooms.ch01 = {
    id: "ch01",
    pill: "G9 上 · CH1",
    title: "第 1 章｜直線運動",
    desc: "操作直線數線秘密任務繪製 X-t 圖，並啟動打點計時器分析紙帶與 X-t／V-t／a-t 圖！",
    floorColor: "#e6e0ee",
    floorLineColor: "#d3c9e0",
    wallColor: "#f4f0fa",
    spawn: { x: 520, y: 500 },

    board: {
      x: 265,
      y: 22,
      w: 510,
      h: 74,
      title: "Ch1 探究實作｜位置-時間關係圖 × 打點計時器",
      subtitle: "對應講義 P.9–21｜共 2 座互動實驗台等你操作！",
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
        title: "X-t 圖口訣",
        lines: ["水平＝靜止", "轉折＝折返"],
      },
      {
        x: 786,
        y: 26,
        w: 92,
        h: 72,
        title: "打點紙帶",
        lines: ["點距大＝快", "點距變＝加速"],
      },
    ],

    rug: { x: 520, y: 365, rx: 162, ry: 70, color: "#e5dcf2", border: "#8368b0" },

    furniture: [
      { type: "plant", x: 46, y: 150, w: 36, h: 36 },
      { type: "plant", x: 958, y: 150, w: 36, h: 36 },
      { type: "bookshelf", x: 48, y: 470, w: 94, h: 48 },
      { type: "bookshelf", x: 898, y: 470, w: 94, h: 48 },
    ],

    stations: [
      {
        id: "st-g91-1-2",
        expId: "g9-1-exp-1-2",
        x: 130,
        y: 245,
        w: 270,
        h: 108,
        icon: "📈",
        label: "1-2 位置-時間關係圖",
        sublabel: "直線秘密任務 · X-t 圖繪製判讀",
      },
      {
        id: "st-g91-1-3",
        expId: "g9-1-exp-1-3",
        x: 640,
        y: 245,
        w: 270,
        h: 108,
        icon: "🎞️",
        label: "1-3 打點計時器實驗台",
        sublabel: "頻率 · 紙帶 · X-t / V-t / a-t",
      },
    ],

    doors: [
      {
        id: "door-back-g91-ch1",
        x: 466,
        y: 556,
        w: 108,
        h: 64,
        label: "返回 G9 上大廳",
        badge: "← 回大廳",
        color: "#8368b0",
        targetRoom: "lobby",
        targetSpawn: { x: 121, y: 226 },
      },
    ],
  };
})(window);
