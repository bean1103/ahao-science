/** g7-1/walk-rooms.js｜七上六間寫實工坊的主題（欄位說明見 g8-1/walk-rooms.js；plaque 是城門匾額，標題太長時用） */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const IN = Math.PI / 2;
  (SH.WalkRooms = SH.WalkRooms || {})["g7-1"] = {
    // 合院大廳（room3d/court.js）
    lobby: {
      court: true, name: "生物庭院", motto: "仔細看 處處是生命", intro: "老榕樹遮著陽光，池裡有魚，四周是六間工坊",
      hello: "歡迎來到生物庭院！", pose: "magnify", left: "oldTree", right: "pond", lacquer: "#3f6a34", sign: "#1f3a26", light: 1.25,
    },
    ch01: {
      name: "顯微工坊", intro: "把看不見的小東西，放大到看得清楚", plaque: "顯微鏡",
      board: ["總倍率 ＝ 目鏡倍率 × 物鏡倍率", "先低倍找目標，再換高倍看細節"],
      banners: [["顯", "看微小"], ["鏡", "先低倍"], ["光", "調光圈"], ["微", "細調焦"]],
      lacquer: "#2c5a4a", wall: "plain:#e4dcc4", cloth: "#24584a", sign: "#17392f",
      slots: [2, 3, 4],
      props: [["microscope", 4.0, -4.3, -IN], ["microscope", -4.1, 3.3, IN], ["basket", 4.1, 3.3, 0], ["shelf", -3.6, -6.85, 0, { c: "#4f7f78" }], ["shelf", 3.6, -6.85, 0, { c: "#7a5d9a" }], ["microscope", 3.1, 11.8, -0.4]],
    },
    ch02: {
      name: "細胞工坊", intro: "從一片洋蔥、一條蘿蔔，看懂細胞怎麼過日子",
      board: ["細胞是生物體構造和功能的基本單位", "水往濃度高的一邊滲透"],
      banners: [["胞", "最基本"], ["染", "看得清"], ["滲", "水進出"], ["醃", "會變軟"]],
      lacquer: "#8a3a5a", wall: "earth:#f0dfc6", cloth: "#7a3050", sign: "#4a1c30",
      slots: [2, 3],
      props: [["basket", -4.0, 3.2, 0.4], ["basket", 4.0, 3.2, 1.2, { a: "plain:#e6d9a8", b: "plain:#8e4a6a" }], ["jar", -4.1, -4.2, 0, { k: 1.5, c: "#5d6b62" }], ["jar", 4.1, -4.2, 0, { k: 1.5, c: "#6b4630" }], ["basket", 3.1, 11.8, 0]],
    },
    ch03: {
      name: "養分工坊", intro: "灶上煮著試管，窗邊的葉子正在做養分",
      board: ["碘液遇澱粉：藍黑色", "本氏液遇葡萄糖要加熱：綠、黃、橙、紅"],
      banners: [["澱", "碘變藍"], ["糖", "要加熱"], ["酶", "怕高溫"], ["葉", "靠陽光"]],
      lacquer: "#4a7a2c", wall: "brick:#e8d2b0", cloth: "#44702a", sign: "#2a481a",
      slots: [2, 3, 4],
      props: [["planter", 4.1, -4.1, 0, { k: 0.95 }], ["planter", -4.1, 3.3, 0], ["basket", 4.1, 3.3, 0], ["planter", 4.2, -5.7, 1, { c: "#5d6b62", k: 0.8 }], ["basket", -4.1, -6.3, 0.3, { a: "plain:#e6c24a", b: "plain:#c8372c" }], ["planter", 3.1, 11.8, 0]],
    },
    ch04: {
      name: "運輸工坊", intro: "植物往上送水，心臟往全身送血",
      board: ["木質部運水往上，韌皮部運養分", "動脈 → 微血管 → 靜脈"],
      banners: [["莖", "有管道"], ["蒸", "拉水上"], ["心", "打血液"], ["脈", "摸得到"]],
      lacquer: "#a3271f", wall: "plain:#ece2cc", cloth: "#9a2a26", sign: "#5a1614",
      slots: [0, 1, 4, 5],
      props: [["tank", 4.1, -0.5, -IN, { k: 0.95 }], ["planter", -4.1, -0.4, 0, { k: 1 }], ["planter", 3.1, 11.8, 0, { c: "#5d6b62" }]],
    },
    ch05: {
      name: "感應工坊", intro: "看到、接住、轉向光，都要先感覺到",
      board: ["受器 → 感覺神經 → 中樞 → 運動神經 → 動器", "莖向光生長，根向地生長"],
      banners: [["感", "用受器"], ["傳", "靠神經"], ["應", "接住尺"], ["向", "朝光長"]],
      lacquer: "#6a3f8a", wall: "plain:#e6dccf", cloth: "#5c3678", sign: "#38204c",
      slots: [2, 3, 4],
      props: [["planter", 4.1, -4.1, 0, { lean: -1.2, k: 0.95 }], ["planter", -4.1, 3.3, 0], ["planter", 4.1, 3.3, 0, { lean: -1 }], ["planter", 4.2, -5.8, 0.4, { lean: -1, c: "#5d6b62", k: 0.75 }], ["drum", -4.0, -6.5, 0.3, { k: 0.75 }], ["planter", 3.1, 11.8, 0, { lean: -1.2 }]],
    },
    ch06: {
      name: "恆定工坊", intro: "風箱一拉一推，空氣就進出，肺也是這樣",
      board: ["養分 ＋ 氧 → 二氧化碳 ＋ 水 ＋ 能量", "橫膈下降，胸腔變大，空氣進來"],
      banners: [["吸", "胸變大"], ["呼", "胸變小"], ["氣", "石灰濁"], ["恆", "保持穩"]],
      lacquer: "#1f5f7a", wall: "earth:#e8dcc8", cloth: "#1c536c", sign: "#123646",
      slots: [2, 3],
      props: [["bellows", -4.05, 3.3, IN, { k: 0.95 }], ["bellows", 4.05, 3.3, -IN, { k: 0.95 }], ["shelf", -3.6, -6.85, 0, { c: "#4f7f98" }], ["shelf", 3.6, -6.85, 0, {}], ["planter", -4.2, -4.3, 0, { k: 0.85 }], ["planter", 4.2, -4.3, 1, { k: 0.85, c: "#5d6b62" }], ["bellows", 3.2, 11.8, -0.4]],
    },
  };
})(window);
