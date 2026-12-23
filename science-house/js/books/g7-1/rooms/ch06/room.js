/**
 * rooms/ch06/room.js｜第 6 章〈生物體的恆定〉探索室配置
 * 嚴格依據《G7自然.pdf》第 6 章兩項探究實作：
 * 6-1 動植物的呼吸作用氣體檢測（P.178–180）、6-1 動物的呼吸系統與運作（P.181）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  SH.Books["g7-1"] = SH.Books["g7-1"] || { rooms: {} };

  SH.Books["g7-1"].rooms.ch06 = {
    id: "ch06",
    pill: "CH6 探索室",
    title: "第 6 章｜生物體的恆定",
    desc: "操作澄清石灰水、針筒萌芽綠豆、氯化亞鈷試紙，以及橫膈呼吸運動模型與豬肺觀察！",
    floorColor: "#e4e0d5",
    floorLineColor: "#d0cab9",
    wallColor: "#f2f3ed",
    spawn: { x: 520, y: 500 },

    board: {
      x: 270,
      y: 22,
      w: 500,
      h: 74,
      title: "Ch6 探究實作｜呼吸氣體檢測 × 呼吸模型與豬肺",
      subtitle: "對應講義 P.178–183｜驗證呼吸產物與胸腔壓力運作原理",
    },

    windows: [
      { x: 56, y: 26, w: 92, h: 66 },
      { x: 892, y: 26, w: 92, h: 66 },
    ],

    posters: [
      {
        x: 162,
        y: 26,
        w: 96,
        h: 72,
        title: "呼吸作用",
        lines: ["糖＋O₂ → 能量", "＋CO₂ ＋ 水"],
      },
      {
        x: 782,
        y: 26,
        w: 96,
        h: 72,
        title: "恆定調節",
        lines: ["腦幹偵測 CO₂", "調節呼吸快慢"],
      },
    ],

    rug: { x: 520, y: 365, rx: 165, ry: 72, color: "#dcece8", border: "#4f9b8c" },

    furniture: [
      { type: "plant", x: 46, y: 150, w: 36, h: 36 },
      { type: "plant", x: 958, y: 150, w: 36, h: 36 },
      { type: "bookshelf", x: 48, y: 470, w: 94, h: 48 },
      { type: "bookshelf", x: 898, y: 470, w: 94, h: 48 },
    ],

    stations: [
      {
        id: "st-6-1-a",
        expId: "g7-1-exp-6-1-a",
        x: 185,
        y: 235,
        w: 256,
        h: 108,
        icon: "💨",
        label: "6-1 呼吸作用氣體檢測台",
        sublabel: "石灰水 · 針筒綠豆 · 氯化亞鈷",
      },
      {
        id: "st-6-1-b",
        expId: "g7-1-exp-6-1-b",
        x: 599,
        y: 235,
        w: 256,
        h: 108,
        icon: "🫁",
        label: "6-1 呼吸模型與豬肺台",
        sublabel: "橫膈模型 · 注射筒 · 浮水比較",
      },
    ],

    doors: [
      {
        id: "door-back-lobby-ch6",
        x: 466,
        y: 556,
        w: 108,
        h: 64,
        label: "返回中央大廳",
        badge: "← 回大廳",
        color: "#438a7c",
        targetRoom: "lobby",
        targetSpawn: { x: 860, y: 495 },
      },
    ],
  };
})(window);
