/**
 * house.config.js｜九年級自然科學第五冊（g9-1，國九上：理化＋地球科學）探究實作屋總藍圖
 * ★ 嚴格依據《G902.pdf》KIST 學思達講義第五冊 7 章節、26 項正式「探究實作」建置
 * ★ 使用 SH.layoutLobbyDoors 配置 7 扇章節門（上排 5 扇＋下排左右 2 扇）與中央「走出園區」大門
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};
  const book = (SH.Books["g9-1"] = SH.Books["g9-1"] || { rooms: {} });

  book.id = "g9-1";
  book.shortTitle = "G9 上";
  book.name = "G9 上探究實作屋";

  // 大廳 7 扇章節門註冊表
  book.chapterDoors = [
    {
      id: "door-g91-ch01",
      chapter: "CH1",
      shortLabel: "Ch1 直線運動",
      label: "Ch1 直線運動",
      badge: "2 座實驗台",
      desc: "1-2 位置-時間關係圖、1-3 打點計時器與 X-t／V-t／a-t 圖",
      color: "#8368b0",
      targetRoom: "ch01",
      locked: false,
    },
    {
      id: "door-g91-ch02",
      chapter: "CH2",
      shortLabel: "Ch2 力與運動",
      label: "Ch2 力與運動",
      badge: "6 座實驗台",
      desc: "慣性定律、加速度實驗、推牆互拉、膠帶硬幣、旋轉快慢與槓桿原理",
      color: "#5d7db8",
      targetRoom: "ch02",
      locked: false,
    },
    {
      id: "door-g91-ch03",
      chapter: "CH3",
      shortLabel: "Ch3 功與能",
      label: "Ch3 功與能",
      badge: "5 座實驗台",
      desc: "外力作功、動能與重力位能探究、單擺力學能轉換與簡單機械分類",
      color: "#4d9480",
      targetRoom: "ch03",
      locked: false,
    },
    {
      id: "door-g91-ch04",
      chapter: "CH4",
      shortLabel: "Ch4 電學與歐姆",
      label: "Ch4 電流、電壓與歐姆定律",
      badge: "5 座實驗台",
      desc: "摩擦起電、驗電瓶、串並聯電流與電壓實測、鉛筆芯 vs. LED 歐姆定律",
      color: "#c7863c",
      targetRoom: "ch04",
      locked: false,
    },
    {
      id: "door-g91-ch05",
      chapter: "CH5",
      shortLabel: "Ch5 地球的環境",
      label: "Ch5 地球的環境",
      badge: "2 座實驗台",
      desc: "5-3 三大岩類辨別、常見礦物（滑石／方解石／石英）硬度與滴鹽酸檢驗",
      color: "#4a8fb8",
      targetRoom: "ch05",
      locked: false,
    },
    {
      id: "door-g91-ch06",
      chapter: "CH6",
      shortLabel: "Ch6 板塊與岩層",
      label: "Ch6 板塊運動與岩層的秘密",
      badge: "2 座實驗台",
      desc: "6-1 白紙模擬冰島中洋脊張裂、6-2 紙黏土模擬褶皺與三種斷層",
      color: "#b85c5c",
      targetRoom: "ch06",
      locked: false,
    },
    {
      id: "door-g91-ch07",
      chapter: "CH7",
      shortLabel: "Ch7 浩瀚的宇宙",
      label: "Ch7 浩瀚的宇宙",
      badge: "4 座實驗台",
      desc: "7-2 晝夜交替與四季直射斜射、7-3 黑黃球月相變化與日食／月食模擬",
      color: "#485987",
      targetRoom: "ch07",
      locked: false,
    },
  ];

  // 中央探索大廳房間定義
  book.rooms.lobby = {
    id: "lobby",
    pill: "G9 上探究實作屋",
    title: "G9 上｜理化・地球科學大廳（7 間房）",
    desc: "從大廳走進 Ch1～Ch4 理化與 Ch5～Ch7 地科共 7 間實驗室，或由下方大門回到園區。",
    floorColor: "#e6dfec",
    floorLineColor: "#d3c8df",
    wallColor: "#f3eff8",
    spawn: { x: 520, y: 472 },

    board: {
      x: 270,
      y: 22,
      w: 500,
      h: 72,
      title: "G9 上探究實作屋｜理化＋地科 7 間實驗室",
      subtitle: "Ch1～Ch7 共 26 座互動實驗台全數開放！點亮全部星星吧！",
    },

    windows: [
      { x: 56, y: 24, w: 94, h: 66 },
      { x: 890, y: 24, w: 94, h: 66 },
    ],

    posters: [
      {
        x: 168,
        y: 24,
        w: 92,
        h: 68,
        title: "理化探究",
        lines: ["運動 · 力 · 功", "電流與歐姆定律"],
      },
      {
        x: 780,
        y: 24,
        w: 92,
        h: 68,
        title: "地科探究",
        lines: ["礦物 · 板塊", "日月星辰運行"],
      },
    ],

    rug: { x: 520, y: 372, rx: 154, ry: 72, color: "#e4dcf2", border: "#8368b0" },

    furniture: [
      { type: "plant", x: 46, y: 270, w: 36, h: 36 },
      { type: "plant", x: 958, y: 270, w: 36, h: 36 },
      { type: "bookshelf", x: 44, y: 356, w: 88, h: 52 },
      { type: "bookshelf", x: 908, y: 356, w: 88, h: 52 },
    ],

    npcs: [
      {
        id: "npc-ahao-g91",
        name: "阿豪老師",
        pose: "flask",
        size: 92,
        x: 520,
        y: 304,
        dialog:
          "歡迎來到「G9 上探究實作屋」！上排 5 扇門是 Ch1 直線運動到 Ch5 地球的環境，下排左右是 Ch6 板塊與岩層、Ch7 浩瀚的宇宙，共 26 座探究實驗台全數開放，快挑一間進去動手做實驗吧！",
      },
    ],

    doors: SH.layoutLobbyDoors(book.chapterDoors),
    stations: [],
  };
})(window);
