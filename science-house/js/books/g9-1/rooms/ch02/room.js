/**
 * rooms/ch02/room.js｜G9 上第 2 章〈力與運動〉探索室配置
 * 嚴格依據《G902.pdf》第 2 章 6 項探究實作（雙排 3×2 整齊擺放）：
 * 2-1 慣性定律、2-2 影響加速度的因素、2-3 推牆互拉、2-4 膠帶硬幣、2-5 旋轉的快慢、2-5 槓桿原理
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  SH.Books["g9-1"] = SH.Books["g9-1"] || { rooms: {} };

  SH.Books["g9-1"].rooms.ch02 = {
    id: "ch02",
    pill: "G9 上 · CH2",
    title: "第 2 章｜力與運動",
    desc: "從象棋慣性、滑板 F=ma、推牆反作用力、膠帶硬幣向心力到吸管力矩與磚頭槓桿平衡！",
    floorColor: "#e1e8f0",
    floorLineColor: "#ccd7e4",
    wallColor: "#eef3f9",
    spawn: { x: 520, y: 512 },

    board: {
      x: 255,
      y: 22,
      w: 530,
      h: 74,
      title: "Ch2 探究實作｜牛頓三大運動定律 × 向心力 × 力矩槓桿",
      subtitle: "對應講義 P.32–65｜雙排共 6 座互動實驗台等你挑戰！",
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
        title: "牛頓定律",
        lines: ["慣性 · F=ma", "作用反作用力"],
      },
      {
        x: 794,
        y: 26,
        w: 92,
        h: 72,
        title: "轉動平衡",
        lines: ["力矩 = F × d", "順時針＝逆時針"],
      },
    ],

    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#dce6f5", border: "#5d7db8" },

    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
    ],

    // 雙排 3×2 配置（走道寬敞、避免重疊出口）
    stations: [
      {
        id: "st-g91-2-1",
        expId: "g9-1-exp-2-1",
        x: 80,
        y: 178,
        w: 220,
        h: 88,
        icon: "♟️",
        label: "2-1 慣性定律實驗台",
        sublabel: "象棋彈尺 · 吸管迴紋針",
      },
      {
        id: "st-g91-2-2",
        expId: "g9-1-exp-2-2",
        x: 410,
        y: 178,
        w: 220,
        h: 88,
        icon: "🛹",
        label: "2-2 加速度影響因素",
        sublabel: "滑板推力 · 質量 · F=ma",
      },
      {
        id: "st-g91-2-3",
        expId: "g9-1-exp-2-3",
        x: 740,
        y: 178,
        w: 220,
        h: 88,
        icon: "🧱",
        label: "2-3 推牆反作用力台",
        sublabel: "輕放 · 輕推 · 用力推牆",
      },
      {
        id: "st-g91-2-4",
        expId: "g9-1-exp-2-4",
        x: 80,
        y: 368,
        w: 220,
        h: 88,
        icon: "🪙",
        label: "2-4 膠帶硬幣向心力",
        sublabel: "圓周運動 · 提起沿切線飛",
      },
      {
        id: "st-g91-2-5-a",
        expId: "g9-1-exp-2-5-a",
        x: 410,
        y: 368,
        w: 220,
        h: 88,
        icon: "🌀",
        label: "2-5 旋轉的快慢（吸管）",
        sublabel: "吹氣力道 · 施力角度力臂",
      },
      {
        id: "st-g91-2-5-b",
        expId: "g9-1-exp-2-5-b",
        x: 740,
        y: 368,
        w: 220,
        h: 88,
        icon: "⚖️",
        label: "2-5 槓桿原理平衡台",
        sublabel: "磚頭質量 × 刻度力矩實測",
      },
    ],

    doors: [
      {
        id: "door-back-g91-ch2",
        x: 466,
        y: 556,
        w: 108,
        h: 64,
        label: "返回 G9 上大廳",
        badge: "← 回大廳",
        color: "#5d7db8",
        targetRoom: "lobby",
        targetSpawn: { x: 321, y: 226 },
      },
    ],
  };
})(window);
