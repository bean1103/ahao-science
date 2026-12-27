// 遊戲內容設定：分區、現象點、道具、實驗、造型、圖鑑
(function(){
window.VOL={'第一冊':'七上','第二冊':'七下','第三冊':'八上','第四冊':'八下','第五冊':'九上','第六冊':'九下'};
window.GRADES={7:'七年級',8:'八年級',9:'九年級'};
window.ZONES=[
 {id:'coast',name:'潮間帶海岸',open:true,x:0,z:30},
 {id:'forest',name:'森林步道',topic:'細胞與顯微鏡、光合作用、植物運輸、遺傳與演化',x:-27,z:2},
 {id:'volcano',name:'火山岩層區',topic:'板塊運動、岩石與地層、化學反應、熱與溫度',x:19,z:-19},
 {id:'peak',name:'觀星山頂',topic:'天體運動、光與影像、晝夜四季',x:-18,z:-20},
 {id:'port',name:'港口小鎮',topic:'力與運動、功與能、電與磁，還有跑酷關卡',x:27,z:4},
];
// 要帶回工具間登記才能使用的工具
window.TOOLS={
 jar:{name:'標本瓶',x:-13,z:31,use:'採集潮池裡的水'},
 thermo:{name:'溫度計',x:17,z:44,use:'測量沙灘和海水的溫度'},
 scope:{name:'顯微鏡',x:-14,z:-14,use:'觀察植物細胞'},
 compass:{name:'指南針',x:-34,z:47,use:'在海蝕洞辨認方向'},
 spring:{name:'彈簧秤',x:31,z:26,use:'測量物體在水中減輕的重量'},
};
window.SAMPLES={
 water:{name:'海水樣本'},rawsalt:{name:'含沙粗鹽'},sandS:{name:'沙粒樣本'},leaf:{name:'葉片標本'},
 wavelog:{name:'波動紀錄'},tidelog:{name:'潮汐紀錄'},rockS:{name:'岩壁拓印'},floatlog:{name:'浮力紀錄'},
};
window.POINTS={
 pool:{name:'潮池裡的寄居蟹',x:1,z:56,r:4.6,tool:'jar',gift:'water',codex:'hermit',
  see:'退潮後，岩石凹處留下一窪海水。你蹲下來，影子剛好蓋住水面，寄居蟹馬上縮進殼裡。過了一會兒，牠又慢慢伸出腳。'},
 wave:{name:'浪裡的浮球',x:-15,z:57,r:4,gift:'wavelog',codex:'wave',
  see:'海浪一波接一波往岸邊推進。你盯著紅色浮球看了十秒：它一直上上下下，卻沒有被浪推到岸上。'},
 float:{name:'碼頭邊的小船',x:15,z:61,r:3.6,tool:'spring',gift:'floatlog',codex:'boat',
  see:'小船浮在海面，旁邊一塊鐵錨卻沉在水底。你用彈簧秤把石頭慢慢放進水裡，讀數變小了。'},
 tide:{name:'潮汐告示牌',x:10,z:37,r:3.4,gift:'tidelog',codex:'moon',
  see:'告示牌記著今天滿潮和乾潮的時間。抬頭找找月亮，再看看畫面上方的潮位表，海水面正在慢慢改變。'},
 cave:{name:'海蝕洞',x:29,z:82,r:4.4,tool:'compass',gift:'rockS',codex:'cave',
  see:'退潮時，海中露出一條石頭路，走過來就是海蝕洞。洞壁一層一層，海浪聲在洞裡來回響。'},
 salt:{name:'曬鹽場',x:-24,z:40,r:4.4,gift:'rawsalt',codex:'salt',
  see:'淺淺的鹽田裝著海水。太陽曬過之後，水越來越少，池邊出現白色的結晶，裡面還混了一點細沙。'},
 sand:{name:'發燙的沙灘',x:-5,z:44,r:3.6,tool:'thermo',gift:'sandS',codex:'sand',
  see:'你把溫度計插進沙裡，再放進海水裡。同樣曬了一個上午，沙子的溫度比海水高很多。'},
 plant:{name:'海濱植物',x:27,z:35,r:4,tool:'scope',gift:'leaf',codex:'vine',
  see:'沙灘後方長著一片貼著地面的植物，葉子又厚又亮。你撕下一小片表皮，放到顯微鏡下觀察。'},
};
window.CODEX={
 hermit:{k:'生物',name:'寄居蟹',t:'察覺影子就縮進殼裡，表現出「感應與運動」這種生命現象。',ref:'第一冊 1-1、5-1'},
 vine:{k:'生物',name:'海濱植物',t:'葉片有葉綠體可以進行光合作用；角質層能防止水分散失。',ref:'第一冊 2-2、3-3'},
 lizard:{k:'生物',name:'沙灘蜥蜴',t:'外溫動物。會曬太陽升高體溫，太熱就躲到陰涼處。',ref:'第一冊 6-3'},
 coral:{k:'生物',name:'珊瑚骨骼',t:'珊瑚骨骼和貝殼等生物遺骸堆積後，可以形成石灰岩。',ref:'第五冊 5-3'},
 sand:{k:'岩石',name:'海灘的沙',t:'岩石碎屑經搬運、沉積而來。沙的比熱比水小，溫度容易升降。',ref:'第三冊 5-3、第五冊 5-2'},
 sandstone:{k:'岩石',name:'砂岩',t:'沉積岩的一種，由沙粒沉積後，經壓密、膠結形成。',ref:'第五冊 5-3'},
 limestone:{k:'岩石',name:'石灰岩',t:'沉積岩的一種，主要成分是碳酸鈣，可作為水泥原料。',ref:'第五冊 5-3'},
 salt:{k:'岩石',name:'海鹽結晶',t:'海水的水分蒸發後留下的結晶。海水中的鹽類以氯化鈉為主。',ref:'第三冊 2-3、第五冊 5-1'},
 moon:{k:'天體',name:'月球',t:'潮汐主要受月球和太陽的引力影響，月球的影響比太陽大。',ref:'第五冊 7-3'},
 full:{k:'天體',name:'滿月',t:'農曆十五左右。傍晚從東方升起，半夜升到最高。',ref:'第五冊 7-3'},
 quarter:{k:'天體',name:'上弦月',t:'農曆初八左右。中午升起，傍晚升到最高。',ref:'第五冊 7-3'},
 wave:{k:'現象',name:'水波',t:'波動傳遞能量，不傳遞介質，所以浮球只在原處附近振動。',ref:'第三冊 3-1'},
 boat:{k:'現象',name:'浮體',t:'小船浮在水面時，浮力等於它的重量。',ref:'第四冊 6-4'},
 cave:{k:'現象',name:'海蝕洞',t:'海岸岩石長期受到海浪侵蝕而形成的地形。',ref:'第五冊 5-2'},
};
// 散落在島上的圖鑑收藏
window.FINDS={lizard:[-15,40],coral:[8,63],sandstone:[36,40],limestone:[-30,56]};
window.EXPS={
 salt:{name:'粗鹽純化',need:['rawsalt'],ref:'第三冊 2-3',goal:'把混了沙的粗鹽變成乾淨的食鹽'},
 float:{name:'浮沉大考驗',need:['water','floatlog'],ref:'第三冊 1-3、第四冊 6-4',goal:'比較密度，預測物體會浮還是沉'},
 cell:{name:'細胞泡鹽水',need:['leaf','rawsalt'],ref:'第一冊 2-3',goal:'觀察植物細胞在濃鹽水中的變化'},
};
window.CHARS=[
 {id:0,name:'小海',skin:'#f0bd92',hair:'#2b211d',shirt:'#ff7a59',pants:'#24506b'},
 {id:1,name:'小沙',skin:'#d99b6c',hair:'#4a2c1a',shirt:'#ffd24d',pants:'#7a4b2a',long:1},
 {id:2,name:'小潮',skin:'#f6cfae',hair:'#14323f',shirt:'#23b5a9',pants:'#f4f1e6',long:1},
 {id:3,name:'小礁',skin:'#8f5b3c',hair:'#1a1512',shirt:'#e6edf2',pants:'#c9423b'},
];
window.SHOP={
 straw:{slot:'hat',name:'草帽',cost:40},cap:{slot:'hat',name:'紅色棒球帽',cost:60},helmet:{slot:'hat',name:'探險頭盔',cost:120},
 light:{slot:'hat',name:'燈塔帽',cost:0,prize:'走完墊腳石橋的獎勵'},
 lab:{slot:'coat',name:'白色實驗袍',cost:100},vest:{slot:'coat',name:'救生背心',cost:80},
 bag:{slot:'acc',name:'標本背包',cost:50},tube:{slot:'acc',name:'游泳圈',cost:90},
};
})();
