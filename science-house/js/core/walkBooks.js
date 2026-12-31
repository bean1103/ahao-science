/**
 * walkBooks.js｜哪幾冊有寫實走動版，以及每間房要載入哪些檔案
 * live: true 才會從正式入口（index.html）自動換到寫實版；false 只能在預覽看到
 * lobby 是這一冊的合院大廳，也有自己的 live；沒有 lobby 就用原本的平面大廳
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.WalkBooks = {
    "g7-1": {
      name: "七上", house: "G7 上", live: true, lobby: { live: true }, lib: ["../g8-1/lab-kit.js", "../g8-1/bench-art.js", "bio-art.js"],
      titles: { ch01: "1 顯微鏡", ch02: "2 生物體的組成", ch03: "3 生物體的營養", ch04: "4 生物體的運輸作用", ch05: "5 生物體的協調作用", ch06: "6 生物體的恆定" },
      rooms: {
        ch01: ["exp-1-3-a", "exp-1-3-b", "exp-1-3-c"],
        ch02: ["exp-2-1", "exp-2-3"],
        ch03: ["exp-3-1", "exp-3-2", "exp-3-3"],
        ch04: ["exp-4-1", "exp-4-2", "exp-4-3-a", "exp-4-3-b"],
        ch05: ["exp-5-1", "exp-5-2", "exp-5-4"],
        ch06: ["exp-6-1-a", "exp-6-1-b"],
      },
    },
    "g8-1": {
      name: "八上", house: "G8 上", live: true, lobby: { live: true }, lib: ["lab-kit.js", "bench-art.js"],
      titles: { ch01: "1 基本測量", ch02: "2 物質的世界", ch03: "3 波動與聲音", ch04: "4 光、影像與顏色", ch05: "5 溫度與熱", ch06: "6 物質的基本結構" },
      rooms: {
        ch01: ["exp-1-1-a", "exp-1-1-b", "exp-1-2", "exp-1-3-a", "exp-1-3-b", "exp-1-3-c"],
        ch02: ["exp-2-1-a", "exp-2-1-b", "exp-2-2-a", "exp-2-2-b", "exp-2-3-a", "exp-2-3-b"],
        ch03: ["exp-3-1", "exp-3-2-a", "exp-3-2-b", "exp-3-3", "exp-3-4"],
        ch04: ["exp-4-1", "exp-4-2", "exp-4-3", "exp-4-4", "exp-4-5-a", "exp-4-5-b"],
        ch05: ["exp-5-1", "exp-5-2-a", "exp-5-2-b", "exp-5-4", "exp-5-5-a", "exp-5-5-b"],
        ch06: ["exp-6-1", "exp-6-2", "exp-6-4-a", "exp-6-4-b"],
      },
    },
    "g8-2": {
      name: "八下", house: "G8 下", live: true, lobby: { live: true }, lib: ["../g8-1/lab-kit.js", "../g8-1/bench-art.js", "chem-art.js"],
      titles: { ch01: "1 化學反應", ch02: "2 氧化還原反應", ch03: "3 電解質與酸鹼鹽", ch04: "4 反應速率與平衡", ch05: "5 有機化合物", ch06: "6 力與壓力" },
      rooms: {
        ch01: ["exp-1-1-a", "exp-1-1-b", "exp-1-2-a", "exp-1-2-b", "exp-1-2-c", "exp-1-3"],
        ch02: ["exp-2-1-a", "exp-2-1-b", "exp-2-2", "exp-2-3-a", "exp-2-3-b", "exp-2-3-c"],
        ch03: ["exp-3-1", "exp-3-2", "exp-3-3-a", "exp-3-3-b", "exp-3-4"],
        ch04: ["exp-4-1-a", "exp-4-1-b", "exp-4-1-c", "exp-4-1-d", "exp-4-1-e", "exp-4-2"],
        ch05: ["exp-5-1", "exp-5-2-a", "exp-5-2-b", "exp-5-2-c", "exp-5-3", "exp-5-4"],
        ch06: ["exp-6-1", "exp-6-2", "exp-6-3-a", "exp-6-3-b", "exp-6-3-c", "exp-6-4"],
      },
    },
    "g9-1": {
      name: "九上", house: "G9 上", live: true, lobby: { live: true }, lib: ["../g8-1/lab-kit.js", "../g8-1/bench-art.js", "../g7-1/bio-art.js", "phys-art.js", "circuit-kit.js"],
      titles: { ch01: "1 直線運動", ch02: "2 力與運動", ch03: "3 功與能", ch04: "4 電流、電壓與歐姆定律", ch05: "5 地球的環境", ch06: "6 板塊運動與岩層的秘密", ch07: "7 浩瀚的宇宙" },
      rooms: {
        ch01: ["exp-1-2", "exp-1-3"],
        ch02: ["exp-2-1", "exp-2-2", "exp-2-3", "exp-2-4", "exp-2-5-a", "exp-2-5-b"],
        ch03: ["exp-3-1", "exp-3-2-a", "exp-3-2-b", "exp-3-3", "exp-3-4"],
        ch04: ["exp-4-1-a", "exp-4-1-b", "exp-4-2", "exp-4-3", "exp-4-4"],
        ch05: ["exp-5-3-a", "exp-5-3-b"],
        ch06: ["exp-6-1", "exp-6-2"],
        ch07: ["exp-7-2-a", "exp-7-2-b", "exp-7-3-a", "exp-7-3-b"],
      },
    },
  };
})(window);
