/**
 * rooms/ch03/room.js｜G9 上第 3 章〈功與能〉探索室配置
 * 嚴格依據《G902.pdf》第 3 章 5 項探究實作（3+2 雙排配置）：
 * 3-1 外力作功、3-2 動能大驚奇、3-2 重力位能的秘密、3-3 單擺與力學能轉換、3-4 簡單機械分類大挑戰
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  SH.Books["g9-1"] = SH.Books["g9-1"] || { rooms: {} };

  SH.Books["g9-1"].rooms.ch03 = {
    id: "ch03",
    pill: "G9 上 · CH3",
    title: "第 3 章｜功與能",
    desc: "推動購物車算外力作功、探索動能與重力位能、操作單擺能量轉換並挑戰 12 種簡單機械分類！",
    floorColor: "#dfece6",
    floorLineColor: "#c9ddd4",
    wallColor: "#eef6f2",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255,
      y: 22,
      w: 530,
      h: 74,
      title: "Ch3 探究實作｜功 × 動能與位能 × 單擺守恆 × 簡單機械",
      subtitle: "對應講義 P.71–97｜雙排共 5 座互動實驗台等你探索！",
    },

    windows: [
      { x: 52, y: 26, w: 90, h: 66 },
      { x: 898, y: 26, w: 90, h: 66 },
    ],

    posters: [
      {
        x: 154,
        y: 26,
        w: 92,
        h: 72,
        title: "功與能量",
        lines: ["W = F × S", "Ek + Ep 守恆"],
      },
      {
        x: 794,
        y: 26,
        w: 92,
        h: 72,
        title: "簡單機械",
        lines: ["省力不省功", "改變施力方向"],
      },
    ],

    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#d6ece3", border: "#4d9480" },

    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      {
        id: "st-g91-3-1",
        expId: "g9-1-exp-3-1",
        x: 80,
        y: 178,
        w: 220,
        h: 88,
        icon: "🛒",
        label: "3-1 外力作功購物車",
        sublabel: "推力 F · 位移 S · W=F×S",
      },
      {
        id: "st-g91-3-2-a",
        expId: "g9-1-exp-3-2-a",
        x: 410,
        y: 178,
        w: 220,
        h: 88,
        icon: "💥",
        label: "3-2 動能大驚奇實驗台",
        sublabel: "質量 · 速率 · 撞擊能量",
      },
      {
        id: "st-g91-3-2-b",
        expId: "g9-1-exp-3-2-b",
        x: 740,
        y: 178,
        w: 220,
        h: 88,
        icon: "📚",
        label: "3-2 重力位能的秘密",
        sublabel: "高度 · 質量 · 凹陷與聲響",
      },
      {
        id: "st-g91-3-3",
        expId: "g9-1-exp-3-3",
        x: 190,
        y: 368,
        w: 220,
        h: 88,
        icon: "⏱️",
        label: "3-3 單擺力學能轉換台",
        sublabel: "動能 · 位能 · 摩擦係數切換",
      },
      {
        id: "st-g91-3-4",
        expId: "g9-1-exp-3-4",
        x: 630,
        y: 368,
        w: 220,
        h: 88,
        icon: "⚙️",
        label: "3-4 簡單機械分類挑戰",
        sublabel: "12 種生活機械分組任務",
      },
    ],

    doors: [
      {
        id: "door-back-g91-ch3",
        x: 466,
        y: 556,
        w: 108,
        h: 64,
        label: "返回 G9 上大廳",
        badge: "← 回大廳",
        color: "#4d9480",
        targetRoom: "lobby",
        targetSpawn: { x: 521, y: 226 },
      },
    ],
  };
})(window);
