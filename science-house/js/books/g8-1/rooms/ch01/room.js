/**
 * rooms/ch01/room.js｜G8 上第 1 章〈基本測量〉實驗室配置
 * 依 113 學年八上講義第 1 章「探究實作」（P.16–32），共 6 座實驗台
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g8-1"] = SH.Books["g8-1"] || { rooms: {} });

  book.rooms.ch01 = {
    id: "ch01",
    pill: "G8 上 · CH1",
    title: "第 1 章｜基本測量",
    desc: "點一座實驗台開始動手做，完成任務並核對結論，就能點亮星星！",
    floorColor: "#dbe8f0",
    floorLineColor: "#c6d8e3",
    wallColor: "#f7f8f7",
    spawn: { x: 520, y: 506 },

    board: {
      x: 255, y: 22, w: 530, h: 74,
      title: "Ch1 基本測量｜探究實作",
      subtitle: "對應講義 P.16–32｜共 6 座互動實驗台",
    },
    windows: [
      { x: 52, y: 26, w: 90, h: 66 },
      { x: 898, y: 26, w: 90, h: 66 },
    ],
    posters: [
      { x: 154, y: 26, w: 92, h: 72, title: "長度・質量・時間", lines: ["左物右碼", "先大後小"] },
      { x: 794, y: 26, w: 92, h: 72, title: "密度", lines: ["D = M ÷ V", "單位 g/cm³"] },
    ],
    rug: { x: 520, y: 318, rx: 145, ry: 44, color: "#ffffff", border: "#4a8fb8" },
    furniture: [
      { type: "plant", x: 38, y: 128, w: 34, h: 34 },
      { type: "plant", x: 968, y: 128, w: 34, h: 34 },
      { type: "bookshelf", x: 46, y: 474, w: 92, h: 46 },
      { type: "bookshelf", x: 902, y: 474, w: 92, h: 46 },
    ],

    stations: [
      { id: "st-g81-1-1-a", expId: "g8-1-exp-1-1-a", x: 80, y: 178, w: 220, h: 88, icon: "⚖️", label: "1-1 上皿天平估量台", sublabel: "歸零 · 左物右碼 · 比誤差" },
      { id: "st-g81-1-1-b", expId: "g8-1-exp-1-1-b", x: 410, y: 178, w: 220, h: 88, icon: "⏱️", label: "1-1 時間感覺挑戰台", sublabel: "默數 30 秒 vs. 單擺" },
      { id: "st-g81-1-2", expId: "g8-1-exp-1-2", x: 740, y: 178, w: 220, h: 88, icon: "📏", label: "1-2 測量與估計台", sublabel: "A 尺 B 尺 · 準確值＋估計值" },
      { id: "st-g81-1-3-a", expId: "g8-1-exp-1-3-a", x: 80, y: 368, w: 220, h: 88, icon: "🪨", label: "1-3 排水法體積台", sublabel: "量筒平視 · 石頭與乒乓球" },
      { id: "st-g81-1-3-b", expId: "g8-1-exp-1-3-b", x: 410, y: 368, w: 220, h: 88, icon: "🧊", label: "1-3 質量體積密度台", sublabel: "鋁塊與銅塊 · M-V 關係圖" },
      { id: "st-g81-1-3-c", expId: "g8-1-exp-1-3-c", x: 740, y: 368, w: 220, h: 88, icon: "🍞", label: "1-3 吐司密度台", sublabel: "切一半 · 壓緊 · 比大小" },
    ],

    doors: [
      {
        id: "door-back-g81-ch1",
        x: 466, y: 556, w: 108, h: 64,
        label: "返回 G8 上大廳",
        badge: "← 回大廳",
        color: "#4a8fb8",
        targetRoom: "lobby",
        targetSpawn: { x: 160, y: 226 },
      },
    ],
  };
})(window);
