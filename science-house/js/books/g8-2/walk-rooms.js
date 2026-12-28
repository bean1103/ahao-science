/**
 * g8-2/walk-rooms.js｜八下六間寫實工坊的主題
 * name 工坊名；intro 進門字幕；board 黑板兩行；banners 四條布條；lacquer 門窗漆色；wall 牆面材質
 * props 主題擺設 [組件, x, z, 轉向, 選項]；slots 實驗台位置（0、2、4 在左，1、3、5 在右，由近到遠）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const IN = Math.PI / 2; // 左牆的東西面向走道
  (SH.WalkRooms = SH.WalkRooms || {})["g8-2"] = {
    // 合院大廳（room3d/court.js）
    lobby: {
      court: true, name: "化育院", motto: "變化有道 動手便知", intro: "三口染缸會變色，木桶裡浮著小船，四周是六間工坊",
      hello: "歡迎來到化育院！", pose: "flask", left: "dyeVats", right: "floatTub", lacquer: "#a5521c", sign: "#4a2410", glaze: "#c08a3a", light: 1.25,
    },
    ch01: {
      name: "反應工坊", intro: "秤一秤、燒一燒，看反應前後有什麼不一樣", plaque: "化學反應",
      board: ["反應前的總質量 ＝ 反應後的總質量", "係數比 ＝ 分子數目比"],
      banners: [["熱", "會分解"], ["色", "遇水變"], ["秤", "要密閉"], ["式", "要平衡"]],
      lacquer: "#a5521c", wall: "earth", cloth: "#8f4416", sign: "#4a2410",
      props: [["scale", -4.0, -6.5, 0.3, { k: 0.8 }], ["shelf", 3.6, -6.85, 0, { c: "#7a5a3c" }], ["cauldron", 3.1, 11.8, 0]],
    },
    ch02: {
      name: "冶煉工坊", intro: "風箱一拉一推，爐火更旺，看誰搶得到氧", plaque: "氧化還原",
      board: ["得到氧 ＝ 氧化；失去氧 ＝ 還原", "活性：鎂 ＞ 碳 ＞ 鋅 ＞ 鐵 ＞ 銅"],
      banners: [["氧", "搶著要"], ["鎂", "最活潑"], ["還", "失去氧"], ["漂", "顏色退"]],
      lacquer: "#8a2f1c", wall: "brick:#dcae90", cloth: "#7c2a18", sign: "#48180e",
      props: [["kiln", -4.05, -6.35, 0.25, { k: 0.72 }], ["bellows", 4.0, -6.4, -0.2, { k: 0.9 }], ["bellows", 3.2, 11.8, 0.3], ["kiln", -3.4, 12, 0.6]],
    },
    ch03: {
      name: "酸鹼工坊", intro: "染缸裡加一點酸、加一點鹼，顏色就變了", plaque: "電解質與酸鹼鹽",
      board: ["pH ＜ 7 酸性，＝ 7 中性，＞ 7 鹼性", "酸 ＋ 鹼 → 鹽 ＋ 水"],
      banners: [["電", "有離子"], ["酸", "石蕊紅"], ["鹼", "石蕊藍"], ["鹽", "酸加鹼"]],
      lacquer: "#1f6b5c", wall: "plain:#dfe4d2", cloth: "#1d5a4d", sign: "#123c34",
      slots: [0, 1, 2, 3, 4],
      props: [["dyeVats", 4.05, -4.3, -IN, { k: 0.78 }], ["shelf", -3.6, -6.85, 0, { c: "#4f8478" }], ["dyeVats", 3.2, 11.8, -0.3, { k: 0.85 }]],
    },
    ch04: {
      name: "快慢工坊", intro: "滴漏在計時，比比看哪一個反應跑得快", plaque: "反應速率與平衡",
      board: ["濃、細、熱、加催化劑，反應變快", "平衡時，正反應和逆反應一樣快"],
      banners: [["濃", "碰撞多"], ["細", "面積大"], ["溫", "動得快"], ["催", "量不變"]],
      lacquer: "#2b5a8c", wall: "plain:#e2dcc8", cloth: "#264f7a", sign: "#18324e",
      props: [["clepsydra", -4.05, -6.4, 0.3, { k: 0.85 }], ["shelf", 3.6, -6.85, 0, { c: "#5a7894" }], ["clepsydra", 3.1, 11.8, -0.3]],
    },
    ch05: {
      name: "百草工坊", intro: "燒竹炭、做香精、打肥皂，都是碳的變化", plaque: "有機化合物",
      board: ["有機化合物：含有碳的化合物（少數例外）", "有機酸 ＋ 醇 → 酯 ＋ 水"],
      banners: [["炭", "悶著燒"], ["醇", "能溶水"], ["酯", "有香味"], ["皂", "去油汙"]],
      lacquer: "#5a4a8a", wall: "earth:#eadfc6", cloth: "#4c3f78", sign: "#2e2650",
      props: [["planter", -4.05, -6.35, 0, { lean: 0.2 }], ["shelf", 3.6, -6.85, 0, { c: "#6f8a4a" }], ["basket", 3.1, 11.8, 0], ["planter", -3.4, 11.9, 0, { c: "#5a4a8a" }]],
    },
    ch06: {
      name: "力壓工坊", intro: "小船浮在桶裡，水和空氣也會用力", plaque: "力與壓力",
      board: ["壓力 ＝ 力 ÷ 受力面積", "浮力 ＝ 排開液體的重量"],
      banners: [["力", "要平衡"], ["擦", "看粗糙"], ["壓", "除面積"], ["浮", "排開水"]],
      lacquer: "#3f6b38", wall: "brick:#d8c6a8", cloth: "#365c30", sign: "#20391c",
      props: [["floatTub", -4.0, -6.35, 0.2, { k: 0.8 }], ["millstone", 4.0, -6.35, -0.3, { k: 0.8 }], ["floatTub", 3.2, 11.8, -0.3, { k: 0.9 }]],
    },
  };
})(window);
