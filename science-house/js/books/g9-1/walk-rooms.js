/** g9-1/walk-rooms.js｜九上七間寫實工坊的主題（欄位說明見 g8-1/walk-rooms.js） */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const IN = Math.PI / 2;
  (SH.WalkRooms = SH.WalkRooms || {})["g9-1"] = {
    // 合院大廳（room3d/court.js）
    lobby: {
      court: true, name: "天文院", motto: "看懂力 看懂天地", intro: "水車推著水轉，渾天儀指著星星，四周是七間工坊",
      hello: "歡迎來到天文院！", pose: "idea", left: "courtWheel", right: "skySphere", lacquer: "#24386a", sign: "#152046", glaze: "#37608f", starMap: true, light: 1.2,
    },
    ch01: {
      name: "運動工坊", intro: "滴漏計時、木車在跑，看看位置怎麼變",
      board: ["X–t 圖的斜率 ＝ 速度", "V–t 圖的斜率 ＝ 加速度，面積 ＝ 位移"],
      banners: [["位", "在哪裡"], ["時", "第幾秒"], ["速", "看斜率"], ["加", "點變疏"]],
      lacquer: "#1f5674", wall: "earth", cloth: "#1f4d68", sign: "#173a4e",
      slots: [2, 3],
      props: [["cart", -4.0, 3.4, IN, { k: 0.95 }], ["clepsydra", 4.15, 3.3, -IN, { k: 0.9 }], ["clepsydra", -4.15, -4.3, IN, { k: 0.9 }], ["cart", 4.0, -4.4, -IN, { k: 0.95 }], ["sundial", 3.1, 11.8, 0]],
    },
    ch02: {
      name: "力學工坊", intro: "推、拉、轉，力在這裡都看得到",
      board: ["F ＝ m a", "力矩 ＝ 力 × 力臂"],
      banners: [["慣", "想不變"], ["力", "變快慢"], ["反", "一對力"], ["矩", "會轉動"]],
      lacquer: "#7b2b1a", wall: "brick:#dcc2a4", cloth: "#7a3a1c", sign: "#4a2314",
      props: [["scale", -4.0, -6.5, 0.3, { k: 0.8 }], ["millstone", 4.0, -6.35, -0.3, { k: 0.8 }], ["millstone", 3.1, 11.8, 0]],
    },
    ch03: {
      name: "功能工坊", intro: "水往下流，推著水車轉，能量換了樣子",
      board: ["功 W ＝ F × S", "動能 ＋ 位能 ＝ 力學能"],
      banners: [["功", "力乘距"], ["動", "快又重"], ["位", "高又重"], ["機", "省力氣"]],
      lacquer: "#2c5a4a", wall: "earth:#efe0c4", cloth: "#24584a", sign: "#17392f",
      slots: [0, 1, 2, 3, 4],
      props: [["waterwheel", 4.0, -4.4, -IN, { k: 0.95 }], ["scale", -4.0, -6.5, 0.3, { k: 0.8 }], ["waterwheel", 3.4, 11.8, -0.4]],
    },
    ch04: {
      name: "電光工坊", intro: "銅瓶裡存著電荷，接成一圈燈就亮",
      board: ["串聯：電流相同；並聯：電壓相同", "歐姆定律 V ＝ I R"],
      banners: [["電", "同相斥"], ["流", "串安培"], ["壓", "並伏特"], ["阻", "擋電流"]],
      lacquer: "#3a3f7a", wall: "plain:#b9b4b8", cloth: "#343a70", sign: "#20244a", light: 1.05,
      slots: [0, 1, 2, 3, 4],
      props: [["leyden", 4.1, -4.3, -IN], ["shelf", 3.6, -6.85, 0, { c: "#4a5a8a" }], ["leyden", 3.1, 11.8, -0.3]],
    },
    ch05: {
      name: "岩石工坊", intro: "每塊石頭，都記得自己怎麼來的", plaque: "地球的環境",
      board: ["火成岩、沉積岩、變質岩", "滑石 1，方解石 3，石英 7：數字大的比較硬"],
      banners: [["火", "岩漿冷"], ["積", "一層層"], ["變", "高溫壓"], ["礦", "比硬度"]],
      lacquer: "#5a4632", wall: "stone:#d8d0c0", cloth: "#5c4630", sign: "#38291a",
      slots: [2, 3],
      props: [["rocks", -4.05, 3.3, IN], ["crystals", 4.1, 3.3, -IN], ["crystals", -4.1, -4.4, IN, { c: "#f0c4d0" }], ["rocks", 4.05, -4.4, -IN, { c: ["#c8a888", "#8a5f4c", "#d8c8a8"] }], ["rocks", 3.2, 11.8, 0.4]],
    },
    ch06: {
      name: "板塊工坊", intro: "地底下的力慢慢推，岩層彎了、也斷了", plaque: "板塊與岩層",
      board: ["中洋脊：越靠近越年輕", "張力正斷層，壓力逆斷層，剪力平移斷層"],
      banners: [["張", "拉開來"], ["壓", "擠起來"], ["褶", "彎不斷"], ["斷", "有錯動"]],
      lacquer: "#a5411c", wall: "earth:#e8c8a0", cloth: "#94401c", sign: "#562410",
      slots: [2, 3],
      props: [["strata", -4.05, 3.3, IN, { k: 0.85 }], ["strata", 4.05, 3.3, -IN, { k: 0.85 }], ["rocks", -4.05, -4.4, IN, { c: ["#5a4a44", "#7a3a28", "#8a7a6c"] }], ["rocks", 4.05, -4.4, -IN], ["strata", 3.4, 11.8, -0.3]],
    },
    ch07: {
      name: "星象工坊", intro: "渾天儀還在轉，太陽、地球、月亮排排看",
      board: ["地球自轉有晝夜，斜著公轉有四季", "初一朔、十五望；日食在朔，月食在望"],
      banners: [["晝", "向太陽"], ["季", "看直射"], ["朔", "看不見"], ["望", "圓又亮"]],
      lacquer: "#24386a", wall: "plain:#8f9ab0", cloth: "#22356a", sign: "#152046", light: 1.0, boards: true,
      slots: [0, 1, 4, 5],
      props: [["armillary", -4.05, -0.4, 0, { k: 0.95 }], ["armillary", 4.05, -0.4, 0.5, { k: 0.95 }], ["sundial", 3.1, 11.8, 0]],
    },
  };
})(window);
