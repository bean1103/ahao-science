/**
 * house.config.js｜七年級自然科學第一冊（g7-1）科學屋總藍圖
 * ★ 使用 SH.layoutLobbyDoors 配置 6 扇章節門（上排 4 扇＋下排左右 2 扇）與中央「走出科學園區」大門
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g7-1"] = SH.Books["g7-1"] || { rooms: {} });

  book.id = "g7-1";
  book.shortTitle = "G7 上";
  book.name = "G7 上自然科學屋";

  // 大廳 6 扇章節門註冊表
  book.chapterDoors = [
    {
      id: "door-ch01",
      chapter: "CH1",
      shortLabel: "Ch1 顯微鏡探究",
      label: "Ch1 生命世界與科學方法",
      badge: "3 座實驗台",
      desc: "1-3 探究實作：顯微鏡構造、鏡頭長短、雙複式對照與複式／解剖成像",
      color: "#4c9a7b",
      targetRoom: "ch01",
      locked: false,
    },
    {
      id: "door-ch02",
      chapter: "CH2",
      shortLabel: "Ch2 生物體的組成",
      label: "Ch2 生物體的組成",
      badge: "2 座實驗台",
      desc: "2-1 細胞的觀察與手機顯微拍照、2-3 醃蘿蔔滲透作用",
      color: "#4a8fb8",
      targetRoom: "ch02",
      locked: false,
    },
    {
      id: "door-ch03",
      chapter: "CH3",
      shortLabel: "Ch3 生物體的營養",
      label: "Ch3 生物體的營養",
      badge: "3 座實驗台",
      desc: "3-1 澱粉與糖分測定、3-2 溫度對唾液酵素影響、3-3 光與光合作用",
      color: "#c48447",
      targetRoom: "ch03",
      locked: false,
    },
    {
      id: "door-ch04",
      chapter: "CH4",
      shortLabel: "Ch4 生物體的運輸",
      label: "Ch4 生物體的運輸作用",
      badge: "4 座實驗台",
      desc: "4-1 植物大莖豔、4-2 芹菜水分運輸、4-3 心音脈搏與小魚尾鰭血流",
      color: "#b85c5c",
      targetRoom: "ch04",
      locked: false,
    },
    {
      id: "door-ch05",
      chapter: "CH5",
      shortLabel: "Ch5 生物體的協調",
      label: "Ch5 生物體的協調作用",
      badge: "3 座實驗台",
      desc: "5-1 人體的感覺與溫度疲勞、5-2 接尺反應時間、5-4 苜蓿向光性",
      color: "#7f6aa8",
      targetRoom: "ch05",
      locked: false,
    },
    {
      id: "door-ch06",
      chapter: "CH6",
      shortLabel: "Ch6 生物體的恆定",
      label: "Ch6 生物體的恆定",
      badge: "2 座實驗台",
      desc: "6-1 動植物呼吸氣體檢測、6-1 呼吸運動模型與豬肺運作",
      color: "#438a7c",
      targetRoom: "ch06",
      locked: false,
    },
  ];

  // 中央探索大廳房間定義
  book.rooms.lobby = {
    id: "lobby",
    pill: "G7 上科學屋",
    title: "G7 上｜生物（一）大廳（6 間房）",
    desc: "從大廳走向 Ch1～Ch6 門牌進入專屬實驗室，或由下方大門走出六棟科學園區。",
    floorColor: "#e8d8bd",
    floorLineColor: "#d8c4a2",
    wallColor: "#f5ebd8",
    spawn: { x: 520, y: 470 },

    board: {
      x: 285,
      y: 22,
      w: 470,
      h: 72,
      title: "G7 上自然科學屋｜生物（一）6 間實驗室",
      subtitle: "Ch1～Ch6 共 17 座互動實驗台全數開放！點亮全部星星吧！",
    },

    windows: [
      { x: 58, y: 24, w: 94, h: 66 },
      { x: 888, y: 24, w: 94, h: 66 },
    ],

    posters: [
      {
        x: 174,
        y: 24,
        w: 96,
        h: 68,
        title: "學思達精神",
        lines: ["自學 · 思考", "討論 · 表達"],
      },
      {
        x: 770,
        y: 24,
        w: 96,
        h: 68,
        title: "實驗室守則",
        lines: ["先預測再操作", "數據會說話"],
      },
    ],

    rug: { x: 520, y: 372, rx: 148, ry: 70, color: "#f6e6c8", border: "#c79a63" },

    furniture: [
      { type: "plant", x: 46, y: 270, w: 36, h: 36 },
      { type: "plant", x: 958, y: 270, w: 36, h: 36 },
      { type: "bookshelf", x: 44, y: 356, w: 88, h: 52 },
      { type: "bookshelf", x: 908, y: 356, w: 88, h: 52 },
    ],

    npcs: [
      {
        id: "npc-ahao",
        name: "阿豪老師",
        x: 520,
        y: 298,
        dialog:
          "歡迎來到「G7 上自然科學屋」！Ch1～Ch6 共 6 間章節實驗室、17 座互動實驗台都已全面開放啦！想逛其他年級（G7下～G9下）的話，隨時從下方正中央的「走出科學園區」大門出去喔！",
      },
    ],

    doors: SH.layoutLobbyDoors(book.chapterDoors),
    stations: [],
  };
})(window);
