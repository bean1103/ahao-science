/**
 * rooms/ch04/room.js｜第 4 章〈生物體的運輸作用〉探索室配置
 * 嚴格依據《G7自然.pdf》第 4 章 4 項探究實作／活動：
 * 4-1 植物大「莖」豔（P.90–91）、4-2 植物體內水分的運輸（P.99）、4-3 探測心音與脈搏（P.105–106）、4-3 血液如何流動（P.110）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  SH.Books["g7-1"] = SH.Books["g7-1"] || { rooms: {} };

  SH.Books["g7-1"].rooms.ch04 = {
    id: "ch04",
    pill: "CH4 探索室",
    title: "第 4 章｜生物體的運輸作用",
    desc: "從竹筷吹泡泡、芹菜量筒蒸散，到聽診器探測心音脈搏與小魚尾鰭顯微血流！",
    floorColor: "#e8ded0",
    floorLineColor: "#d6c8b5",
    wallColor: "#f5efe6",
    spawn: { x: 520, y: 500 },

    board: {
      x: 270,
      y: 22,
      w: 500,
      h: 74,
      title: "Ch4 探究實作｜植物運輸 × 心音脈搏 × 尾鰭血流",
      subtitle: "對應講義 P.90–110｜共 4 座互動實驗台等你探索！",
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
        title: "植物運輸",
        lines: ["木質部送水向上", "韌皮部雙向送糖"],
      },
      {
        x: 782,
        y: 26,
        w: 96,
        h: 72,
        title: "血管流向",
        lines: ["動脈 → 微血管", "→ 靜脈回心臟"],
      },
    ],

    rug: { x: 520, y: 365, rx: 165, ry: 72, color: "#eededd", border: "#c26f6c" },

    furniture: [
      { type: "plant", x: 46, y: 150, w: 36, h: 36 },
      { type: "plant", x: 958, y: 150, w: 36, h: 36 },
      { type: "bookshelf", x: 48, y: 470, w: 94, h: 48 },
      { type: "bookshelf", x: 898, y: 470, w: 94, h: 48 },
    ],

    // 4 座整齊分列左右的實驗台（留寬敞走道方便走動與點擊）
    stations: [
      {
        id: "st-4-1",
        expId: "g7-1-exp-4-1",
        x: 120,
        y: 195,
        w: 220,
        h: 96,
        icon: "🎋",
        label: "4-1 植物大「莖」豔",
        sublabel: "竹筷吹泡 · 染色 · 蔬菜切面",
      },
      {
        id: "st-4-2",
        expId: "g7-1-exp-4-2",
        x: 700,
        y: 195,
        w: 220,
        h: 96,
        icon: "🥬",
        label: "4-2 芹菜水分運輸台",
        sublabel: "10mL 量筒 · 蒸散 · 切面鏡",
      },
      {
        id: "st-4-3-a",
        expId: "g7-1-exp-4-3-a",
        x: 120,
        y: 355,
        w: 220,
        h: 96,
        icon: "🩺",
        label: "4-3 心音與脈搏探測台",
        sublabel: "聽診器 · 脈搏 · 起立蹲下",
      },
      {
        id: "st-4-3-b",
        expId: "g7-1-exp-4-3-b",
        x: 700,
        y: 355,
        w: 220,
        h: 96,
        icon: "🐟",
        label: "4-3 魚尾鰭血流顯微台",
        sublabel: "動靜微血管 · 推斷魚頭方向",
      },
    ],

    doors: [
      {
        id: "door-back-lobby-ch4",
        x: 466,
        y: 556,
        w: 108,
        h: 64,
        label: "返回中央大廳",
        badge: "← 回大廳",
        color: "#b85c5c",
        targetRoom: "lobby",
        targetSpawn: { x: 180, y: 495 },
      },
    ],
  };
})(window);
