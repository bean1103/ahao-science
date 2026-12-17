/**
 * rooms/ch03/room.js｜第 3 章〈生物體的營養〉探索室配置
 * 嚴格依據《G7自然.pdf》第 3 章三項探究實作：
 * 3-1 澱粉與糖分的測定（P.57–59）、3-2 溫度對唾液分解澱粉的影響（P.63–64）、3-3 光與光合作用（P.74–75）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  SH.Books["g7-1"] = SH.Books["g7-1"] || { rooms: {} };

  SH.Books["g7-1"].rooms.ch03 = {
    id: "ch03",
    pill: "CH3 探索室",
    title: "第 3 章｜生物體的營養",
    desc: "操作碘液與本氏液測食物養分、用 0 號夾鏈袋探究酵素溫度，並以酒精隔水加熱讓葉片顯影！",
    floorColor: "#ebdfc4",
    floorLineColor: "#d9c8a3",
    wallColor: "#f7f1e1",
    spawn: { x: 520, y: 500 },

    board: {
      x: 270,
      y: 22,
      w: 500,
      h: 74,
      title: "Ch3 探究實作｜養分測定 × 酵素溫度 × 光合作用",
      subtitle: "對應講義 P.57–75｜動手操作試劑、水浴加熱與酒精隔水脫色",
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
        title: "酵素特性",
        lines: ["主要成分蛋白質", "具專一與適溫"],
      },
      {
        x: 782,
        y: 26,
        w: 96,
        h: 72,
        title: "光合作用",
        lines: ["水＋CO₂ → 糖＋O₂", "酒精隔水加熱！"],
      },
    ],

    rug: { x: 520, y: 365, rx: 165, ry: 72, color: "#f2e5cf", border: "#c7914a" },

    furniture: [
      { type: "plant", x: 46, y: 150, w: 36, h: 36 },
      { type: "plant", x: 958, y: 150, w: 36, h: 36 },
      { type: "bookshelf", x: 48, y: 470, w: 94, h: 48 },
      { type: "bookshelf", x: 898, y: 470, w: 94, h: 48 },
    ],

    stations: [
      {
        id: "st-3-1",
        expId: "g7-1-exp-3-1",
        x: 118,
        y: 245,
        w: 204,
        h: 100,
        icon: "🧪",
        label: "3-1 澱粉與糖分測定台",
        sublabel: "梅花盤碘液 · 本氏液隔水加熱",
      },
      {
        id: "st-3-2",
        expId: "g7-1-exp-3-2",
        x: 418,
        y: 220,
        w: 204,
        h: 100,
        icon: "🌡️",
        label: "3-2 酵素與溫度實驗台",
        sublabel: "0號夾鏈袋 · 糯米紙 · 冰溫水浴",
      },
      {
        id: "st-3-3",
        expId: "g7-1-exp-3-3",
        x: 718,
        y: 245,
        w: 204,
        h: 100,
        icon: "🍃",
        label: "3-3 光與光合作用台",
        sublabel: "鋁箔遮光 · 酒精隔水 · 碘液顯影",
      },
    ],

    doors: [
      {
        id: "door-back-lobby-ch3",
        x: 466,
        y: 556,
        w: 108,
        h: 64,
        label: "返回中央大廳",
        badge: "← 回大廳",
        color: "#c48447",
        targetRoom: "lobby",
        targetSpawn: { x: 860, y: 215 },
      },
    ],
  };
})(window);
