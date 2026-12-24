/**
 * campus.config.js｜探究實作屋園區（6 棟探究實作屋：G7上～G9下，每棟依章節數自動配置 4～7 間房）
 * ★ 未來擴充 G7下～G9下 任一章節時，只要在 js/books/<bookId>/rooms/ch0X/ 放入 room.js 與 exp-*.js，
 *   系統會自動優先採用正式實驗室並取代預設籌備房間！
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.Books = SH.Books || {};

  /**
   * 依章節數（4～7 間）自動在大廳配置對稱美觀的章節門，並在下排正中央保留「走出園區」大門
   */
  SH.layoutLobbyDoors = function (chapters, exitDoor) {
    const count = chapters.length;
    const doors = [];

    // 決定上排與下排左右分配（4: 4+0, 5: 3+2, 6: 4+2, 7: 5+2）
    let topCount = count;
    if (count === 5) topCount = 3;
    else if (count === 6) topCount = 4;
    else if (count >= 7) topCount = 5;

    const topChs = chapters.slice(0, topCount);
    const botChs = chapters.slice(topCount);

    // 上排門座標表（寬敞置中、不與黑板或左右牆打架）
    const topLayouts = {
      3: { w: 108, xs: [136, 466, 796] },
      4: { w: 104, xs: [108, 348, 588, 828] },
      5: { w: 94, xs: [74, 274, 474, 674, 874] },
    };
    const tl = topLayouts[topChs.length] || topLayouts[4];

    topChs.forEach((ch, idx) => {
      doors.push(
        Object.assign({}, ch, {
          x: tl.xs[idx],
          y: 126,
          w: tl.w,
          h: 68,
        })
      );
    });

    // 下排左右側章節門（最多 2 扇，左右對稱，避開正中央出口大門）
    const botXs = botChs.length === 1 ? [140] : [140, 796];
    botChs.forEach((ch, idx) => {
      doors.push(
        Object.assign({}, ch, {
          x: botXs[idx] !== undefined ? botXs[idx] : 140 + idx * 656,
          y: 548,
          w: 104,
          h: 66,
        })
      );
    });

    // 正中央「走出園區」大門
    doors.push(
      Object.assign(
        {
          id: "door-exit-campus",
          label: "🌳 走出園區",
          shortLabel: "🌳 走出園區",
          badge: "回 6 棟房子",
          color: "#3f7d5f",
          targetRoom: "campus",
          x: 466,
          y: 554,
          w: 108,
          h: 64,
        },
        exitDoor || {}
      )
    );

    return doors;
  };

  /**
   * 國中三學年 6 冊探究實作屋總目錄（對應台灣國中自然科 6 冊，每棟 4～7 間章節房）
   */
  SH.BookCatalog = [
    {
      id: "g7-1",
      shortTitle: "G7 上",
      title: "G7 上｜生物（一）",
      name: "G7 上探究實作屋",
      subtitle: "七年級上學期 · 生物",
      roofColor: "#4c9a7b",
      doorColor: "#a76c3d",
      x: 96,
      y: 92,
      w: 224,
      h: 142,
      wallColor: "#f5ebd8",
      rugColor: "#f6e6c8",
      rugBorder: "#c79a63",
      chapters: [
        { id: "ch01", chapter: "CH1", shortLabel: "Ch1 科學方法與顯微鏡", label: "Ch1 生命世界與科學方法", color: "#4c9a7b", desc: "1-3 顯微鏡構造、鏡頭長短、雙複式對照與成像" },
        { id: "ch02", chapter: "CH2", shortLabel: "Ch2 生物體的組成", label: "Ch2 生物體的組成", color: "#4a8fb8", desc: "2-1 細胞的觀察、2-3 醃蘿蔔滲透作用" },
        { id: "ch03", chapter: "CH3", shortLabel: "Ch3 生物體的營養", label: "Ch3 生物體的營養", color: "#c48447", desc: "3-1 澱粉與糖分、3-2 唾液酵素、3-3 光合作用" },
        { id: "ch04", chapter: "CH4", shortLabel: "Ch4 生物體的運輸", label: "Ch4 生物體的運輸作用", color: "#b85c5c", desc: "4-1 植物大莖豔、4-2 芹菜蒸散、4-3 心音與血流" },
        { id: "ch05", chapter: "CH5", shortLabel: "Ch5 生物體的協調", label: "Ch5 生物體的協調作用", color: "#7f6aa8", desc: "5-1 人體感覺、5-2 接尺反應時間、5-4 植物向光性" },
        { id: "ch06", chapter: "CH6", shortLabel: "Ch6 生物體的恆定", label: "Ch6 生物體的恆定", color: "#438a7c", desc: "6-1 呼吸作用氣體檢測、6-1 呼吸模型與豬肺" },
      ],
    },
    {
      id: "g7-2",
      shortTitle: "G7 下",
      title: "G7 下｜生物（二）",
      name: "G7 下探究實作屋",
      subtitle: "七年級下學期 · 生物",
      roofColor: "#5fa35b",
      doorColor: "#9a6c3b",
      x: 408,
      y: 92,
      w: 224,
      h: 142,
      wallColor: "#f0f4e6",
      rugColor: "#dfeed9",
      rugBorder: "#6fa368",
      chapters: [
        { id: "ch01", chapter: "CH1", shortLabel: "Ch1 生殖", label: "Ch1 生殖", color: "#5fa35b", desc: "細胞分裂、減數分裂、有性與無性生殖觀察" },
        { id: "ch02", chapter: "CH2", shortLabel: "Ch2 遺傳", label: "Ch2 遺傳", color: "#4a9486", desc: "孟德爾遺傳法則、性狀機率模擬與染色體" },
        { id: "ch03", chapter: "CH3", shortLabel: "Ch3 演化與生命史", label: "Ch3 演化與地球生命史", color: "#8d8250", desc: "天擇模擬、化石證據與地質年代演化" },
        { id: "ch04", chapter: "CH4", shortLabel: "Ch4 生物多樣性", label: "Ch4 形形色色的生物", color: "#5089a8", desc: "檢索表製作、微生物與動植物分類探究" },
        { id: "ch05", chapter: "CH5", shortLabel: "Ch5 生態系", label: "Ch5 生態系", color: "#4b8c63", desc: "食物網、能量塔、族群估算與生態平衡" },
        { id: "ch06", chapter: "CH6", shortLabel: "Ch6 人類與環境", label: "Ch6 人類與環境", color: "#c27d46", desc: "環境變遷、外來種影響與永續保育探究" },
      ],
    },
    {
      id: "g8-1",
      shortTitle: "G8 上",
      title: "G8 上｜理化（一）",
      name: "G8 上探究實作屋",
      subtitle: "八年級上學期 · 理化",
      roofColor: "#4a8fb8",
      doorColor: "#8f6340",
      x: 720,
      y: 92,
      w: 224,
      h: 142,
      wallColor: "#edf3f7",
      rugColor: "#dce9f2",
      rugBorder: "#5d96ba",
      chapters: [
        { id: "ch01", chapter: "CH1", shortLabel: "Ch1 基本測量", label: "Ch1 基本測量", color: "#4a8fb8", desc: "1-1 天平與時間、1-2 測量與估計、1-3 體積、密度與吐司實驗" },
        { id: "ch02", chapter: "CH2", shortLabel: "Ch2 物質的世界", label: "Ch2 物質的世界", color: "#46968c", desc: "2-1 物質變化與氧氣製備、2-2 濃度與溶解度、2-3 色層分析與粗鹽純化" },
        { id: "ch03", chapter: "CH3", shortLabel: "Ch3 波動與聲音", label: "Ch3 波動與聲音", color: "#687cb8", desc: "3-1 水波與彈簧波、3-2 聲音的產生與傳播、3-3 三要素、3-4 回聲與超聲波" },
        { id: "ch04", chapter: "CH4", shortLabel: "Ch4 光、影像與顏色", label: "Ch4 光、影像與顏色", color: "#c98b3e", desc: "4-1 針孔成像、4-2 凹凸面鏡、4-3 折射、4-4 凸透鏡、4-5 色散與顏色" },
        { id: "ch05", chapter: "CH5", shortLabel: "Ch5 溫度與熱", label: "Ch5 溫度與熱", color: "#c75d4f", desc: "5-1 自製溫度計、5-2 熱量、5-4 熱脹冷縮、5-5 傳導對流輻射" },
        { id: "ch06", chapter: "CH6", shortLabel: "Ch6 物質的基本結構", label: "Ch6 物質的基本結構", color: "#7968a6", desc: "6-1 元素與化合物、6-2 金屬與非金屬、6-4 元素卡牌與同族反應" },
      ],
    },
    {
      id: "g8-2",
      shortTitle: "G8 下",
      title: "G8 下｜理化（二）",
      name: "G8 下探究實作屋",
      subtitle: "八年級下學期 · 理化",
      roofColor: "#d28443",
      doorColor: "#855836",
      x: 96,
      y: 378,
      w: 224,
      h: 142,
      wallColor: "#f7efe4",
      rugColor: "#f2e1cb",
      rugBorder: "#c98549",
      chapters: [
        { id: "ch01", chapter: "CH1", shortLabel: "Ch1 化學反應", label: "Ch1 化學反應", color: "#d28443", desc: "質量守恆實驗、化學計量與反應前後觀察" },
        { id: "ch02", chapter: "CH2", shortLabel: "Ch2 氧化還原反應", label: "Ch2 氧化還原反應", color: "#c25b4d", desc: "鎂帶與碳粉燃燒、活性大小比較與冶煉" },
        { id: "ch03", chapter: "CH3", shortLabel: "Ch3 電解質與酸鹼鹽", label: "Ch3 電解質與酸鹼鹽", color: "#4f9482", desc: "導電測試、pH 指示劑變色與酸鹼中和滴定" },
        { id: "ch04", chapter: "CH4", shortLabel: "Ch4 反應速率平衡", label: "Ch4 反應速率與化學平衡", color: "#5482b3", desc: "硫代硫酸鈉沉澱計時、溫度與催化劑影響" },
        { id: "ch05", chapter: "CH5", shortLabel: "Ch5 有機化合物", label: "Ch5 有機化合物", color: "#7c68a3", desc: "竹筷乾餾、酯化反應、皂化實驗與聚合物" },
        { id: "ch06", chapter: "CH6", shortLabel: "Ch6 力與壓力", label: "Ch6 力與壓力", color: "#5f8c56", desc: "虎克定律彈簧測力、摩擦力、液壓與浮力" },
      ],
    },
    {
      id: "g9-1",
      shortTitle: "G9 上",
      title: "G9 上｜理化・地科",
      name: "G9 上探究實作屋",
      subtitle: "九年級上學期 · 7 章",
      roofColor: "#8368b0",
      doorColor: "#6f4e37",
      x: 408,
      y: 378,
      w: 224,
      h: 142,
      wallColor: "#f2eef7",
      rugColor: "#e4dcf2",
      rugBorder: "#8368b0",
      chapters: [
        { id: "ch01", chapter: "CH1", shortLabel: "Ch1 直線運動", label: "Ch1 直線運動", color: "#8368b0", desc: "1-2 位置-時間關係圖、1-3 打點計時器與運動圖形" },
        { id: "ch02", chapter: "CH2", shortLabel: "Ch2 力與運動", label: "Ch2 力與運動", color: "#5d7db8", desc: "慣性定律、F=ma、作用力與反作用力、向心力與力矩槓桿" },
        { id: "ch03", chapter: "CH3", shortLabel: "Ch3 功與能", label: "Ch3 功與能", color: "#4d9480", desc: "功、動能與重力位能、單擺力學能轉換、簡單機械分類" },
        { id: "ch04", chapter: "CH4", shortLabel: "Ch4 電學與歐姆", label: "Ch4 電流、電壓與歐姆定律", color: "#c7863c", desc: "摩擦起電、驗電瓶、串並聯電流電壓與歐姆定律實測" },
        { id: "ch05", chapter: "CH5", shortLabel: "Ch5 地球的環境", label: "Ch5 地球的環境", color: "#4a8fb8", desc: "5-3 三大岩類辨別、常見礦物硬度刻劃與滴鹽酸檢驗" },
        { id: "ch06", chapter: "CH6", shortLabel: "Ch6 板塊與岩層", label: "Ch6 板塊運動與岩層的秘密", color: "#b85c5c", desc: "6-1 白紙模擬冰島中洋脊、6-2 紙黏土模擬褶皺與斷層" },
        { id: "ch07", chapter: "CH7", shortLabel: "Ch7 浩瀚的宇宙", label: "Ch7 浩瀚的宇宙", color: "#485987", desc: "7-2 晝夜交替與四季直射斜射、7-3 月相變化與日月食模擬" },
      ],
    },
    {
      id: "g9-2",
      shortTitle: "G9 下",
      title: "G9 下｜理化・地科",
      name: "G9 下探究實作屋",
      subtitle: "九年級下學期 · 4 章",
      roofColor: "#c45d5d",
      doorColor: "#7c5032",
      x: 720,
      y: 378,
      w: 224,
      h: 142,
      wallColor: "#f7eeed",
      rugColor: "#f2dedd",
      rugBorder: "#c45d5d",
      chapters: [
        { id: "ch01", chapter: "CH1", shortLabel: "Ch1 電的應用", label: "Ch1 電的應用", color: "#c45d5d", desc: "電功率與居家用電安全、伏打電池與電解" },
        { id: "ch02", chapter: "CH2", shortLabel: "Ch2 電流磁效應", label: "Ch2 電流的磁效應", color: "#4f83b3", desc: "電磁鐵、安培右手定則、馬達與電磁感應" },
        { id: "ch03", chapter: "CH3", shortLabel: "Ch3 多變的天氣", label: "Ch3 多變的天氣", color: "#4d9488", desc: "氣壓與風向、鋒面天氣圖判讀與颱風結構" },
        { id: "ch04", chapter: "CH4", shortLabel: "Ch4 氣候與永續", label: "Ch4 全球氣候變遷與永續", color: "#c48447", desc: "溫室效應模擬、聖嬰現象與再生能源探究" },
      ],
    },
  ];

  /** 統計某冊（或全園區）的房間數、已建置實驗台總數與已完成星數 */
  SH.getBookStats = function (bookId) {
    const meta = SH.BookCatalog.find((b) => b.id === bookId);
    const book = SH.Books[bookId];
    const expIds = [];
    if (book && book.rooms) {
      Object.keys(book.rooms).forEach((rk) => {
        const rm = book.rooms[rk];
        (rm.stations || []).forEach((s) => {
          if (s.expId && !s.comingSoon) expIds.push(s.expId);
        });
      });
    }
    const done = SH.Progress ? SH.Progress.getDoneCount(expIds) : 0;
    return {
      rooms: meta ? meta.chapters.length : 0,
      total: expIds.length,
      done,
    };
  };

  /**
   * 建立戶外 6 屋園區物件，並替尚未製作獨立實驗檔的冊別自動補齊「大廳＋各章節參觀教室」
   */
  SH.buildCampusWorld = function () {
    SH.BookCatalog.forEach((meta) => {
      const book = (SH.Books[meta.id] = SH.Books[meta.id] || { rooms: {} });
      book.id = meta.id;
      book.name = meta.name;
      book.shortTitle = meta.shortTitle;
      book.subtitle = meta.subtitle;
      book.roofColor = meta.roofColor;
      book.rooms = book.rooms || {};

      // 為尚未有專屬檔案的冊別自動產生各章節參觀室（不覆蓋已建立的正式房間！）
      meta.chapters.forEach((ch) => {
        if (!book.rooms[ch.id]) {
          book.rooms[ch.id] = {
            id: ch.id,
            pill: `${meta.shortTitle} · ${ch.chapter}`,
            title: ch.label,
            desc: ch.desc,
            floorColor: "#e8dec9",
            floorLineColor: "#d6c8ad",
            wallColor: meta.wallColor || "#f5ebd8",
            spawn: { x: 520, y: 495 },
            board: {
              x: 265,
              y: 22,
              w: 510,
              h: 74,
              title: `${meta.shortTitle}｜${ch.label}`,
              subtitle: `${ch.desc}（探究實驗台籌備中）`,
            },
            windows: [
              { x: 56, y: 26, w: 92, h: 66 },
              { x: 892, y: 26, w: 92, h: 66 },
            ],
            posters: [
              {
                x: 162,
                y: 26,
                w: 92,
                h: 72,
                title: meta.shortTitle,
                lines: [ch.chapter + " 單元", "籌備藍圖中"],
              },
              {
                x: 786,
                y: 26,
                w: 92,
                h: 72,
                title: "敬請期待",
                lines: ["依講義探究", "陸續開放！"],
              },
            ],
            rug: { x: 520, y: 365, rx: 160, ry: 68, color: meta.rugColor, border: meta.rugBorder },
            furniture: [
              { type: "plant", x: 46, y: 150, w: 36, h: 36 },
              { type: "plant", x: 958, y: 150, w: 36, h: 36 },
              { type: "bookshelf", x: 48, y: 470, w: 94, h: 48 },
              { type: "bookshelf", x: 898, y: 470, w: 94, h: 48 },
            ],
            stations: [
              {
                id: `st-preview-${meta.id}-${ch.id}`,
                comingSoon: true,
                x: 370,
                y: 240,
                w: 300,
                h: 112,
                icon: "📐",
                label: `${ch.shortLabel}｜實驗台設計中`,
                sublabel: "點擊查看本單元預計探究主題",
                previewDialog: `這裡是「${meta.title} — ${ch.label}」專屬實驗室！預計打造「${ch.desc}」的互動儀器工作台。目前「G7 上（6 間房・17 座實驗台）」與「G9 上（7 間房・26 座實驗台）」已全面完工，歡迎先回園區走進去動手挑戰！`,
              },
            ],
            doors: [
              {
                id: `door-back-${meta.id}-${ch.id}`,
                x: 466,
                y: 556,
                w: 108,
                h: 64,
                label: "返回本冊大廳",
                shortLabel: "返回本冊大廳",
                badge: "← 回大廳",
                color: ch.color || meta.roofColor,
                targetRoom: "lobby",
              },
            ],
          };
        }
      });

      // 若該冊尚未自訂大廳（例如 g7-2 ～ g9-2），自動建立包含 4～7 扇章節門＋園區出口的專屬大廳
      if (!book.rooms.lobby) {
        const chapterDoorDefs = meta.chapters.map((ch) => {
          const targetRm = book.rooms[ch.id];
          const liveStations = (targetRm && targetRm.stations || []).filter((s) => !s.comingSoon).length;
          return {
            id: `door-${meta.id}-${ch.id}`,
            chapter: ch.chapter,
            label: ch.label,
            shortLabel: ch.shortLabel,
            badge: liveStations > 0 ? `${liveStations} 座實驗台` : "參觀籌備室",
            desc: ch.desc,
            color: ch.color,
            targetRoom: ch.id,
            locked: false,
          };
        });

        book.chapterDoors = chapterDoorDefs;

        book.rooms.lobby = {
          id: "lobby",
          pill: `${meta.shortTitle} 探究實作屋`,
          title: `${meta.title}｜大廳（${meta.chapters.length} 間房）`,
          desc: `本冊共規劃 ${meta.chapters.length} 個章節實驗室，點擊任一扇門皆可進入參觀！`,
          floorColor: "#e8d8bd",
          floorLineColor: "#d8c4a2",
          wallColor: meta.wallColor || "#f5ebd8",
          spawn: { x: 520, y: 470 },
          board: {
            x: 285,
            y: 22,
            w: 470,
            h: 72,
            title: `${meta.name}（共 ${meta.chapters.length} 間章節室）`,
            subtitle: `${meta.subtitle}｜推開各章節門牌參觀，或從下方大門回到六棟園區`,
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
              title: meta.shortTitle,
              lines: [`共 ${meta.chapters.length} 個章節`, "一冊一棟房子"],
            },
            {
              x: 770,
              y: 24,
              w: 96,
              h: 68,
              title: "學思達探究",
              lines: ["自學 · 思考", "動手做實驗"],
            },
          ],
          rug: { x: 520, y: 372, rx: 148, ry: 70, color: meta.rugColor, border: meta.rugBorder },
          furniture: [
            { type: "plant", x: 46, y: 270, w: 36, h: 36 },
            { type: "plant", x: 958, y: 270, w: 36, h: 36 },
            { type: "bookshelf", x: 44, y: 356, w: 88, h: 52 },
            { type: "bookshelf", x: 908, y: 356, w: 88, h: 52 },
          ],
          npcs: [
            {
              id: `npc-ahao-${meta.id}`,
              name: "阿豪老師",
              x: 520,
              y: 298,
              dialog: `歡迎來到「${meta.title}」！這棟房子依課本規劃了 ${meta.chapters.length} 間章節實驗室，你可以推開每一扇門進去參觀藍圖。目前「G7 上（6 間房・17 座實驗台）」已全部完工，隨時都能從下方大門走回園區體驗！`,
            },
          ],
          doors: SH.layoutLobbyDoors(chapterDoorDefs),
          stations: [],
        };
      }
    });

    // ── 45 度斜角微縮街區：六棟街屋橫排在後方，前面是人行道、馬路與廣場 ──
    // 地塊座標 (u, v)：u 沿著街道（往右下），v 從後排房子往前（往左下）
    const ISO = { tx: 303, ty: 100, L: 760, D: 260, c: 0.866, s: 0.5, thick: 22 };
    const P = (u, v) => ({ x: ISO.tx + (u - v) * ISO.c, y: ISO.ty + (u + v) * ISO.s });
    ISO.P = P;
    // 區帶：房子 v 10~90、人行道 92~112、馬路 112~164、廣場與草地 164~260
    ISO.zones = { houseV0: 10, houseV1: 90, walkV0: 92, roadV0: 112, roadV1: 164 };
    const WALK = { u0: 10, u1: 750, v0: 100, v1: 248 };
    ISO.walk = WALK;

    const BW = 108;
    const GAP = 14;
    const U_START = 21;
    const heights = [104, 120, 128, 110, 124, 106];

    const houses = SH.BookCatalog.map((meta, i) => {
      const u0 = U_START + i * (BW + GAP);
      const u1 = u0 + BW;
      const v0 = ISO.zones.houseV0;
      const v1 = ISO.zones.houseV1;
      const H = heights[i % heights.length];
      const a = P(u0, v1);
      const b = P(u1, v1);
      const c = P(u1, v0);
      const d = P(u0, v0);
      const top = P((u0 + u1) / 2, (v0 + v1) / 2);
      const signW = 178;
      const signH = 46;
      const sign = { x: top.x - signW / 2, y: top.y - H - 38, w: signW, h: signH };
      const hitPoly = [
        { x: a.x, y: a.y },
        { x: b.x, y: b.y },
        { x: c.x, y: c.y },
        { x: c.x, y: c.y - H },
        { x: d.x, y: d.y - H },
        { x: a.x, y: a.y - H },
      ];
      const stand = P((u0 + u1) / 2, 106);
      const xs = hitPoly.map((p) => p.x).concat([sign.x, sign.x + sign.w]);
      const ys = hitPoly.map((p) => p.y).concat([sign.y]);
      const minX = Math.min.apply(null, xs);
      const minY = Math.min.apply(null, ys);
      return {
        id: `house-${meta.id}`,
        bookId: meta.id,
        shortTitle: meta.shortTitle,
        title: meta.title,
        subtitle: meta.subtitle,
        roofColor: meta.roofColor,
        doorColor: meta.doorColor,
        roomCount: meta.chapters.length,
        iso: { u0, u1, v0, v1, H, idx: i },
        sign,
        hitPoly,
        standX: stand.x,
        standY: stand.y,
        x: minX,
        y: minY,
        w: Math.max.apply(null, xs) - minX,
        h: Math.max.apply(null, ys) - minY,
        sortY: -1000 + i,
      };
    });

    // 前方廣場裝飾（樹、長椅、公布欄、郵筒、公車亭、電線桿）
    const at = (u, v, w, h, extra) => {
      const p = P(u, v);
      return Object.assign({ x: p.x - w / 2, y: p.y - h, w, h, solid: false }, extra || {});
    };
    const furniture = [
      // 馬路前緣的電線桿兼路燈
      at(70, 118, 16, 96, { type: "pole", order: 0 }),
      at(320, 118, 16, 96, { type: "pole", order: 1 }),
      at(570, 118, 16, 96, { type: "pole", order: 2 }),
      // 左側草地樹叢
      at(30, 190, 46, 62, { type: "tree" }),
      at(60, 226, 46, 62, { type: "tree" }),
      at(22, 238, 40, 54, { type: "tree" }),
      at(110, 236, 46, 62, { type: "tree" }),
      // 右側草地
      at(700, 196, 46, 62, { type: "tree" }),
      at(736, 236, 40, 54, { type: "tree" }),
      // 公布欄、長椅、郵筒、公車亭
      at(150, 182, 70, 46, { type: "board" }),
      at(640, 236, 40, 22, { type: "bench" }),
      at(626, 178, 16, 26, { type: "mailbox" }),
      at(520, 182, 76, 50, { type: "busstop" }),
    ];

    // 最外層戶外園區：6 棟探究實作屋（G7上～G9下）
    const plaza = P(360, 210);
    SH.CampusRoom = {
      id: "campus",
      theme: "campus",
      iso: ISO,
      pill: "六棟園區",
      title: "探究實作屋（G7上～G9下）",
      desc: "一冊一棟房子！自由走動並推開 G7上～G9下 任一棟探究實作屋的大門開始探究。",
      spawn: { x: plaza.x, y: plaza.y },
      plaza: { u: 360, v: 210 },
      walkPoly: [P(WALK.u0, WALK.v0), P(WALK.u1, WALK.v0), P(WALK.u1, WALK.v1), P(WALK.u0, WALK.v1)],

      banner: {
        x: 636,
        y: 14,
        w: 392,
        h: 66,
        title: "探究實作屋｜國中三學年六棟房子",
        subtitle: "走到房子門口或點一下房子，推門進去做實驗！",
      },

      houses,
      furniture,
      npcs: [],
    };

    return SH.CampusRoom;
  };
})(window);
