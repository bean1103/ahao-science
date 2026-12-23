/**
 * rooms/ch05/room.js｜第 5 章〈生物體的協調作用〉探索室配置
 * 嚴格依據《G7自然.pdf》第 5 章 3 項探究實作：
 * 5-1 人體的感覺（P.135–136）、5-2 反應時間的測定（P.138–139）、5-4 光對植物生長的影響（P.168–169）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  SH.Books["g7-1"] = SH.Books["g7-1"] || { rooms: {} };

  SH.Books["g7-1"].rooms.ch05 = {
    id: "ch05",
    pill: "CH5 探索室",
    title: "第 5 章｜生物體的協調作用",
    desc: "親身體驗視覺負片後像、三杯水感覺疲勞、互動接尺測反應時間，以及苜蓿向光性實驗！",
    floorColor: "#e6dece",
    floorLineColor: "#d3c7b0",
    wallColor: "#f4f0e8",
    spawn: { x: 520, y: 500 },

    board: {
      x: 270,
      y: 22,
      w: 500,
      h: 74,
      title: "Ch5 探究實作｜感覺疲勞 × 接尺反應 × 植物向光性",
      subtitle: "對應講義 P.135–169｜動手測試感官受器、神經反應與植物感應",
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
        title: "神經傳導",
        lines: ["受器 → 感覺神經", "中樞 → 運動神經"],
      },
      {
        x: 782,
        y: 26,
        w: 96,
        h: 72,
        title: "植物向性",
        lines: ["莖：向光、背地", "根：向地生長"],
      },
    ],

    rug: { x: 520, y: 365, rx: 165, ry: 72, color: "#e5dff2", border: "#8c76b8" },

    furniture: [
      { type: "plant", x: 46, y: 150, w: 36, h: 36 },
      { type: "plant", x: 958, y: 150, w: 36, h: 36 },
      { type: "bookshelf", x: 48, y: 470, w: 94, h: 48 },
      { type: "bookshelf", x: 898, y: 470, w: 94, h: 48 },
    ],

    stations: [
      {
        id: "st-5-1",
        expId: "g7-1-exp-5-1",
        x: 118,
        y: 245,
        w: 204,
        h: 100,
        icon: "👁️",
        label: "5-1 人體的感覺實驗台",
        sublabel: "負片後像 · 三杯水溫度疲勞",
      },
      {
        id: "st-5-2",
        expId: "g7-1-exp-5-2",
        x: 418,
        y: 220,
        w: 204,
        h: 100,
        icon: "📏",
        label: "5-2 反應時間測定台",
        sublabel: "30cm 互動接尺 · 反應換算",
      },
      {
        id: "st-5-4",
        expId: "g7-1-exp-5-4",
        x: 718,
        y: 245,
        w: 204,
        h: 100,
        icon: "🌱",
        label: "5-4 植物向光性實驗台",
        sublabel: "朝上/下/右開口盒 · 7天觀察",
      },
    ],

    doors: [
      {
        id: "door-back-lobby-ch5",
        x: 466,
        y: 556,
        w: 108,
        h: 64,
        label: "返回中央大廳",
        badge: "← 回大廳",
        color: "#7f6aa8",
        targetRoom: "lobby",
        targetSpawn: { x: 520, y: 495 },
      },
    ],
  };
})(window);
