/**
 * g8-1/walk-rooms.js｜八上六間寫實工坊的主題
 * name 工坊名；intro 進門字幕；board 黑板兩行；banners 四條布條；lacquer 門窗漆色；wall 牆面材質
 * props 主題擺設 [組件, x, z, 轉向, 選項]；slots 實驗台位置（0、2、4 在左，1、3、5 在右，由近到遠）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const IN = Math.PI / 2; // 左牆的東西面向走道
  (SH.WalkRooms = SH.WalkRooms || {})["g8-1"] = {
    // 合院大廳（room3d/court.js）
    lobby: {
      court: true, name: "理化工坊院", motto: "動手做 才知道", intro: "煉丹爐燒著火，銅鐘掛在架上，四周是六間工坊",
      hello: "歡迎來到理化工坊院！", pose: "flask", left: "furnace", right: "bronzeBell", lacquer: "#8f2a20", light: 1.25,
    },
    ch01: {
      name: "測量工坊", intro: "推開紅門，裡面是量長度、體積和質量的地方",
      board: ["測量值 ＝ 準確值 ＋ 一位估計值 ＋ 單位", "密度 D ＝ M ÷ V"],
      banners: [["度", "量長短"], ["量", "量體積"], ["衡", "量輕重"], ["準", "先歸零"]],
      lacquer: "#a3271f", wall: "earth",
      props: [["shelf", -3.6, -6.85, 0, { c: "#6b4630" }], ["shelf", 3.6, -6.85, 0, {}], ["sundial", 3.1, 11.8, 0]],
    },
    ch02: {
      name: "煉物工坊", intro: "爐火還燒著，看看物質怎麼變、怎麼分開",
      board: ["有新物質產生 ＝ 化學變化", "溶解 → 過濾 → 蒸發結晶"],
      banners: [["變", "新物質"], ["溶", "調濃度"], ["濾", "分砂鹽"], ["晶", "慢慢長"]],
      lacquer: "#7b2b1a", wall: "brick:#e0b596", cloth: "#7a3a1c", sign: "#4a2314",
      props: [["cauldron", -4.0, -6.35, 0, { k: 0.85 }], ["shelf", 3.6, -6.85, 0, { c: "#4f6f78" }], ["cauldron", 3.1, 11.8, 0]],
    },
    ch03: {
      name: "聽音工坊", intro: "編鐘和大鼓都在這裡，聲音從振動開始",
      board: ["有聲音，就有東西在振動", "響度看振幅，音調看頻率，音色看波形"],
      banners: [["振", "會發聲"], ["波", "傳能量"], ["響", "看振幅"], ["調", "看頻率"]],
      lacquer: "#1f5674", wall: "plain:#e6dac0", cloth: "#1f4d68", sign: "#173a4e",
      slots: [0, 1, 2, 3, 4],
      props: [["bells", 3.95, -4.2, -IN], ["drum", -4.0, -6.4, 0.3, { k: 0.8 }], ["drum", 3.2, 11.8, -0.5]],
    },
    ch04: {
      name: "光影工坊", intro: "屋裡比較暗，才看得清楚光走的路",
      board: ["光在同一種物質裡，直線前進", "紅光 ＋ 綠光 ＋ 藍光 ＝ 白光"],
      banners: [["直", "向前走"], ["反", "照鏡子"], ["折", "會轉彎"], ["色", "紅綠藍"]],
      lacquer: "#3a2f63", wall: "plain:#8f8aa0", cloth: "#3b2f6b", sign: "#241c44", light: 1.0, boards: true,
      panes: ["#b8382e", "#3a9458", "#3a60b4"],
      props: [["mirror", -4.0, -6.45, 0.35, { k: 0.85 }], ["mirror", 4.0, -6.45, -0.35, { k: 0.85 }], ["mirror", 3.1, 11.8, -0.5]],
    },
    ch05: {
      name: "冷熱工坊", intro: "左邊窯火、右邊冰塊，熱會從高溫往低溫跑",
      board: ["熱量 H ＝ M × S × ΔT", "熱的傳播：傳導、對流、輻射"],
      banners: [["熱", "會流動"], ["冷", "吸熱量"], ["傳", "金屬快"], ["流", "熱上升"]],
      lacquer: "#b8451c", wall: "brick:#efc9ae", cloth: "#a5411c", sign: "#5c2712",
      props: [["kiln", -4.05, -6.35, 0.25, { k: 0.72 }], ["ice", 4.0, -6.4, -0.2, { k: 0.75 }], ["ice", 3.2, 11.8, 0.3], ["kiln", -3.4, 12, 0.6]],
    },
    ch06: {
      name: "元素工坊", intro: "一格一格的藥櫃，裝的是組成萬物的元素",
      board: ["元素：不能再分解；化合物：可以再分解", "同一族的元素，化學性質相似"],
      banners: [["元", "最基本"], ["合", "能分解"], ["金", "會導電"], ["族", "性質像"]],
      lacquer: "#1f6b52", wall: "plain:#dfe0c8", cloth: "#1d5a45", sign: "#123c2e",
      slots: [0, 1, 4, 5],
      props: [["drawers", -4.45, -0.4, IN], ["drawers", 4.45, -0.4, -IN], ["shelf", -3.6, -6.85, 0, { c: "#3c7a64" }], ["shelf", 3.6, -6.85, 0, { c: "#7a5d9a" }], ["barrel", 3.1, 11.8, 0]],
      symbols: true,
    },
  };
})(window);
