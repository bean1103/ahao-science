/**
 * rooms/ch04/room.js｜G9 上第 4 章〈電流、電壓與歐姆定律〉探索室配置
 * 嚴格依據《G902.pdf》第 4 章 5 項探究實作（3+2 雙排配置，含 4-1 彈性驗電瓶實驗）：
 * 4-1 神奇的電荷、4-1 驗電瓶實驗、4-2 串並聯電流、4-3 串並聯電壓、4-4 歐姆定律（鉛筆芯 vs LED）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  SH.Books["g9-1"] = SH.Books["g9-1"] || { rooms: {} };

  SH.Books["g9-1"].rooms.ch04 = {
    id: "ch04",
    pill: "G9 上 · CH4",
    title: "第 4 章｜電流、電壓與歐姆定律",
    desc: "操作摩擦起電與驗電瓶、用安培計與伏特計測串並聯電路，再比較鉛筆芯與 LED 的歐姆定律！",
    floorColor: "#eee5d5",
    floorLineColor: "#ddd0ba",
    wallColor: "#f8f2e7",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255,
      y: 22,
      w: 530,
      h: 74,
      title: "Ch4 探究實作｜靜電感應 × 串並聯電表 × 歐姆定律",
      subtitle: "對應講義 P.106–134｜雙排共 5 座互動實驗台等你實測！",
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
        title: "電表接法",
        lines: ["安培計要串聯", "伏特計要並聯"],
      },
      {
        x: 794,
        y: 26,
        w: 92,
        h: 72,
        title: "歐姆定律",
        lines: ["V = I × R", "歐姆導體斜直線"],
      },
    ],

    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#f3e4cd", border: "#c7863c" },

    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      {
        id: "st-g91-4-1-a",
        expId: "g9-1-exp-4-1-a",
        x: 80,
        y: 178,
        w: 220,
        h: 88,
        icon: "⚡",
        label: "4-1 神奇的電荷實驗台",
        sublabel: "L 夾摩擦 · 吸紙屑與頭髮",
      },
      {
        id: "st-g91-4-1-b",
        expId: "g9-1-exp-4-1-b",
        x: 410,
        y: 178,
        w: 220,
        h: 88,
        icon: "🧪",
        label: "4-1 驗電瓶互動實驗台",
        sublabel: "靜電感應 · 接觸起電 · 接地",
      },
      {
        id: "st-g91-4-2",
        expId: "g9-1-exp-4-2",
        x: 740,
        y: 178,
        w: 220,
        h: 88,
        icon: "🔌",
        label: "4-2 串並聯電流實測台",
        sublabel: "3 安培計 · 拔燈泡斷路對照",
      },
      {
        id: "st-g91-4-3",
        expId: "g9-1-exp-4-3",
        x: 190,
        y: 368,
        w: 220,
        h: 88,
        icon: "🔋",
        label: "4-3 串並聯電壓實測台",
        sublabel: "3 伏特計 · 電池串並聯挑戰",
      },
      {
        id: "st-g91-4-4",
        expId: "g9-1-exp-4-4",
        x: 630,
        y: 368,
        w: 220,
        h: 88,
        icon: "📊",
        label: "4-4 歐姆定律實驗台",
        sublabel: "鉛筆芯 vs. LED · I-V 關係圖",
      },
    ],

    doors: [
      {
        id: "door-back-g91-ch4",
        x: 466,
        y: 556,
        w: 108,
        h: 64,
        label: "返回 G9 上大廳",
        badge: "← 回大廳",
        color: "#c7863c",
        targetRoom: "lobby",
        targetSpawn: { x: 721, y: 226 },
      },
    ],
  };
})(window);
