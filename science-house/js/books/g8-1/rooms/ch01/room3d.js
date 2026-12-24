/**
 * rooms/ch01/room3d.js｜G8 上第 1 章〈基本測量〉的立體組裝圖
 * 只寫「哪個組件放哪裡」；實驗台名稱與實驗沿用同資料夾的 room.js
 * land = 電腦、平板橫放；port = 手機直拿
 * 位置單位約等於 1 公尺，(0,0) 是房間正中央，x 向右、z 向前
 */
(function (global) {
  const SH = global.ScienceHouse;
  const room = SH.Books["g8-1"].rooms.ch01;
  const HALF = Math.PI / 2;

  room.model3d = {
    // 每座實驗台桌上的儀器，順序同 room.stations
    gear: ["balance", "timer", "rulers", "cylinders", "cubes", "toast"],

    land: {
      w: 12, d: 8.6, az: 0.6, el: 0.66,
      back: [["window", 2], ["plain", 1.6], ["plain", 4.8], ["plain", 1.6], ["window", 2]],
      left: [["plain", 2], ["window", 2.3], ["window", 2.3], ["door", 2]],
      benches: [[-3.75, -1.75], [0, -1.75], [3.75, -1.75], [-3.75, 1.75], [0, 1.75], [3.75, 1.75]],
      crate: [1.7, -0.1],
      tiles: { x: [-4, -3, -2, -1, 0, 1, 2, 3, 4], z: [3.6] },
      spawn: [0, 3.3],
      put: [
        ["board", 0, 1.95, -4.13, 0, { w: 4.4 }],
        ["poster", -2.8, 1.98, -4.13, 0, { p: 0 }], ["poster", 2.85, 1.98, -4.13, 0, { p: 1 }],
        ["heightRuler", -5.85, 0, -2.9, HALF], ["clock", -5.8, 2.5, -3.75, HALF],
        ["cabinet", -4.0, 0, -3.85, 0, { w: 1.6 }, "solid"],
        ["plant", 5.5, 0, -3.75, 0, {}, "break"], ["plant", -5.4, 0, 0, 0, {}, "break"], ["plant", 5.45, 0, 3.75, 0, {}, "break"],
        ["weights", 0, 0, -3.8, 0, {}, "break"], ["boxes", 3.6, 0, -3.8, 0.2, {}, "break"], ["boxes", -5.35, 0, 1.6, 0.5, {}, "break"],
        ["stool", -4.4, 0, -0.6, 0.3, {}, "break"], ["stool", 0.7, 0, -0.65, 0.8, {}, "break"], ["stool", 4.4, 0, -0.6, 0.1, {}, "break"],
        ["stool", -4.5, 0, 2.85, 0.6, {}, "break"], ["stool", 4.4, 0, 2.85, 0.3, {}, "break"],
      ],
    },

    port: {
      w: 7.2, d: 11.8, az: 0.21, el: 0.86,
      back: [["window", 1.6], ["plain", 4], ["window", 1.6]],
      left: [["plain", 2.2], ["window", 2.4], ["plain", 2.4], ["window", 2.4], ["door", 2.4]],
      benches: [[-1.8, -3.1], [1.8, -3.1], [-1.8, 0.35], [1.8, 0.35], [-1.8, 3.8], [1.8, 3.8]],
      crate: [0.85, 1.12],
      tiles: { x: [0], z: [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5] },
      spawn: [0, 5],
      put: [
        ["board", 0, 1.95, -5.73, 0, { w: 3.8 }],
        ["heightRuler", -3.45, 0, -4.9, HALF],
        ["cabinet", -2.55, 0, -5.4, 0, { w: 1.5 }, "solid"],
        ["weights", 0, 0, -5.3, 0, {}, "break"], ["boxes", 1.6, 0, -5.3, 0.2, {}, "break"], ["plant", 2.95, 0, -5.3, 0, {}, "break"],
        ["stool", -2.5, 0, -1.9, 0.3, {}, "break"], ["stool", 1.3, 0, -1.9, 0.5, {}, "break"],
        ["stool", -2.5, 0, 1.55, 0.3, {}, "break"], ["stool", 1.3, 0, 1.55, 0.1, {}, "break"],
        ["plant", 3.1, 0, 5.4, 0, {}, "break"],
      ],
    },
  };
})(window);
