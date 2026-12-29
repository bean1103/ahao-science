// 遊戲內容設定：分區、現象點、道具、實驗、造型、圖鑑
(function(){
window.VOL={'第一冊':'七上','第二冊':'七下','第三冊':'八上','第四冊':'八下','第五冊':'九上','第六冊':'九下'};
window.GRADES={7:'七年級',8:'八年級',9:'九年級'};
window.ZONES=[
 {id:'coast',name:'潮間帶海岸',open:true,x:0,z:30},
 {id:'forest',name:'森林步道',topic:'細胞與顯微鏡、光合作用、植物運輸、遺傳與演化',x:-27,z:2},
 {id:'volcano',name:'火山岩層區',topic:'板塊運動、岩石與地層、化學反應、熱與溫度',x:19,z:-19},
 {id:'sky',name:'天空之城',open:true,x:-6.5,z:28},
 {id:'port',name:'港口小鎮',topic:'力與運動、功與能、電與磁，還有跑酷關卡',x:27,z:4},
];
// 天空之城：need＝要完成幾個海岸任務；gate＝海岸光柱、land＝降臨點、back＝回海岸的光柱
window.SKY={need:5,gate:{x:-6.5,z:28},land:{x:0,z:9.2},back:{x:7,z:6.6}};
window.SKY_PLACES={tower:{name:'觀星塔',x:0,z:-30,y:13},prism:{name:'稜鏡塔',x:27,z:-2,y:19},garden:{name:'懸崖花園',x:-29,z:-3,y:12,map:16},pillar:{name:'岩柱吊橋',x:0,z:49,y:6,map:-7}};
// 八個現象點（依「天空之城_單元對照表」），題目在題庫裡
window.SKY_POINTS={
 moon:{name:'月相觀測台',in:'tower',x:8,z:-26,r:3.2,see:'晚上點著燈，相機對著月亮，小蟲繞著燈飛。'},
 dial:{name:'日晷廣場',in:'tower',x:0,z:-18.6,r:3.6,see:'竿影慢慢移動，旁邊有一張看得到年輪的樹幹長椅。'},
 prism:{name:'彩虹稜鏡',in:'prism',x:15,z:6,r:3.4,see:'陽光穿過大稜鏡，在地上散成七種顏色，照到一盆植物。'},
 mirror:{name:'鏡子長廊',in:'prism',x:23,z:12.4,r:3.6,see:'平面鏡、凹面鏡、凸面鏡裡的自己都不一樣，桌上有一台顯微鏡。'},
 vine:{name:'爬藤花架',in:'garden',x:-25,z:4.5,r:3.4,see:'藤蔓繞著架子往上爬，旁邊有柑橘樹和之字形步道。'},
 tree:{name:'崖頂大樹',in:'garden',x:-28,z:-6,r:3,see:'高高的樹梢也有水；背包裡的洋芋片包裝鼓起來；果實掉到草地上。'},
 strata:{name:'岩柱石壁',in:'pillar',x:-14,z:43.6,r:3.4,see:'沿著石階往上爬，越爬越喘；岩壁一層一層，夾著圓圓的礫石。'},
 bridge:{name:'瀑布吊橋',in:'pillar',x:0,z:48,r:3.6,see:'吊橋靜靜掛在兩座岩柱之間，瀑布從高處落進溪谷；走過去心跳變快。'},
};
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
  hook:'你只是蹲下來看，寄居蟹為什麼馬上躲起來？',
  see:'退潮後，岩石凹處留下一窪海水。你蹲下來，影子剛好蓋住水面，寄居蟹馬上縮進殼裡。過了一會兒，牠又慢慢伸出腳。'},
 wave:{name:'浪裡的浮球',x:-15,z:57,r:4,gift:'wavelog',codex:'wave',
  hook:'海浪一直往岸邊來，浮球怎麼沒有跟著上岸？',
  see:'海浪一波接一波往岸邊推進。你盯著紅色浮球看了十秒：它一直上上下下，卻沒有被浪推到岸上。'},
 float:{name:'碼頭邊的小船',x:15,z:61,r:3.6,tool:'spring',gift:'floatlog',codex:'boat',
  hook:'同一顆石頭，放進水裡為什麼感覺變輕了？',
  see:'小船浮在海面，旁邊一塊鐵錨卻沉在水底。你用彈簧秤把石頭慢慢放進水裡，讀數變小了。'},
 tide:{name:'潮汐告示牌',x:10,z:37,r:3.4,gift:'tidelog',codex:'moon',
  hook:'同一片沙灘，早上走得過去，下午卻泡在海裡，為什麼？',
  see:'告示牌記著今天滿潮和乾潮的時間。抬頭找找月亮，再看看畫面上方的潮位表，海水面正在慢慢改變。'},
 cave:{name:'海蝕洞',x:29,z:82,r:4.4,tool:'compass',gift:'rockS',codex:'cave',
  hook:'岩石這麼硬，是誰在上面挖了一個洞？',
  see:'退潮時，海中露出一條石頭路，走過來就是海蝕洞。洞壁一層一層，海浪聲在洞裡來回響。'},
 salt:{name:'曬鹽場',x:-24,z:40,r:4.4,gift:'rawsalt',codex:'salt',
  hook:'海水看起來清清的，曬一曬卻有鹽。鹽原本躲在哪裡？',
  see:'淺淺的鹽田裝著海水。太陽曬過之後，水越來越少，池邊出現白色的結晶，裡面還混了一點細沙。'},
 sand:{name:'發燙的沙灘',x:-5,z:44,r:3.6,tool:'thermo',gift:'sandS',codex:'sand',
  hook:'一樣的太陽，為什麼沙子燙腳，海水卻涼涼的？',
  see:'你把溫度計插進沙裡，再放進海水裡。同樣曬了一個上午，沙子的溫度比海水高很多。'},
 plant:{name:'海濱植物',x:27,z:35,r:4,tool:'scope',gift:'leaf',codex:'vine',
  hook:'海邊風大、太陽又曬，這些葉子怎麼撐得住？',
  see:'沙灘後方長著一片貼著地面的植物，葉子又厚又亮。你撕下一小片表皮，放到顯微鏡下觀察。'},
};
// 卡片：p＝答對哪個現象點的題目會升級卡框；at 在哪裡遇到；look 觀察重點；story 故事；t 課本知識
// 插圖放在 cards/art/代號.webp，放好後把代號加進 CARD_ART
window.CARD_ART=['hermit','vine','lizard','coral','sand','sandstone','limestone','salt','moon','full','quarter','wave','boat','cave'];
window.FRAMES=[{n:'銅框',need:0},{n:'銀框',need:3},{n:'金框',need:6}];
window.CODEX={
 hermit:{k:'生物',name:'寄居蟹',t:'察覺影子就縮進殼裡，表現出「感應與運動」這種生命現象。',ref:'第一冊 1-1、5-1',
  p:'pool',at:'潮池',look:'影子一靠近就縮進殼裡',story:'你蹲下來看，影子剛好蓋住水面，牠馬上縮進殼裡。過了一會兒，又慢慢伸出腳。'},
 vine:{k:'生物',name:'海濱植物',t:'葉片有葉綠體可以進行光合作用；角質層能防止水分散失。',ref:'第一冊 2-2、3-3',
  p:'plant',at:'沙灘後方',look:'葉子又厚又亮，貼著地面長',story:'海邊風大又乾，這片植物貼著沙地生長。你撕下一小片表皮，放到顯微鏡下觀察。'},
 lizard:{k:'生物',name:'沙灘蜥蜴',t:'外溫動物。會曬太陽升高體溫，太熱就躲到陰涼處。',ref:'第一冊 6-3',
  p:'sand',at:'沙灘的石頭旁',look:'趴在石頭上曬太陽',story:'早上牠趴在石頭上不動，曬暖了才開始活動。太熱時，就躲到陰涼的地方。'},
 coral:{k:'生物',name:'珊瑚骨骼',t:'珊瑚骨骼和貝殼等生物遺骸堆積後，可以形成石灰岩。',ref:'第五冊 5-3',
  p:'plant',at:'水邊',look:'白白的，形狀像樹枝',story:'你在水邊撿到一段白色的「小樹枝」，原來是珊瑚留下的骨骼。'},
 sand:{k:'岩石',name:'海灘的沙',t:'岩石碎屑經搬運、沉積而來。沙的比熱比水小，溫度容易升降。',ref:'第三冊 5-3、第五冊 5-2',
  p:'sand',at:'發燙的沙灘',look:'中午特別燙腳',story:'中午踩上去燙得直跳腳，同一時間的海水卻涼涼的。'},
 sandstone:{k:'岩石',name:'砂岩',t:'沉積岩的一種，由沙粒沉積後，經壓密、膠結形成。',ref:'第五冊 5-3',
  p:'sand',at:'海濱植物旁',look:'看得到一粒一粒的沙',story:'它摸起來粗粗的，像是把沙灘壓成了一塊石頭。'},
 limestone:{k:'岩石',name:'石灰岩',t:'沉積岩的一種，主要成分是碳酸鈣，可作為水泥原料。',ref:'第五冊 5-3',
  p:'plant',at:'墊腳石橋旁',look:'顏色偏白的石頭',story:'你在往燈塔的橋邊撿到這塊白色石頭，它和貝殼、珊瑚骨骼很有關係。'},
 salt:{k:'岩石',name:'海鹽結晶',t:'海水的水分蒸發後留下的結晶。海水中的鹽類以氯化鈉為主。',ref:'第三冊 2-3、第五冊 5-1',
  p:'salt',at:'曬鹽場',look:'水少了，白色結晶就出現',story:'太陽曬過鹽田，水越來越少，池邊出現一顆顆白色的結晶。'},
 moon:{k:'天體',name:'月球',t:'潮汐主要受月球和太陽的引力影響，月球的影響比太陽大。',ref:'第五冊 7-3',
  p:'tide',at:'潮汐告示牌',look:'月亮和海水面要一起看',story:'看完告示牌上的滿潮、乾潮時間，你抬頭找月亮，海水面正在慢慢改變。'},
 full:{k:'天體',name:'滿月',t:'農曆十五左右。傍晚從東方升起，半夜升到最高。',ref:'第五冊 7-3',
  p:'tide',at:'夜晚的天空',look:'整個圓圓亮亮的',story:'農曆十五左右的晚上，海面上方掛著一輪圓圓的月亮。'},
 quarter:{k:'天體',name:'上弦月',t:'農曆初八左右。中午升起，傍晚升到最高。',ref:'第五冊 7-3',
  p:'tide',at:'傍晚的天空',look:'右半邊是亮的',story:'放學後的傍晚，高高的天空中有半個月亮，亮的是右半邊。'},
 wave:{k:'現象',name:'水波',t:'波動傳遞能量，不傳遞介質，所以浮球只在原處附近振動。',ref:'第三冊 3-1',
  p:'wave',at:'海上的浮球旁',look:'浮球上下動，沒有跟著浪走',story:'浪一波一波往岸邊去，你盯著浮球看了十秒，它還是留在原處附近。'},
 boat:{k:'現象',name:'浮體',t:'小船浮在水面時，浮力等於它的重量。',ref:'第四冊 6-4',
  p:'float',at:'碼頭',look:'船身有一部分在水面下',story:'小船穩穩浮在海面，旁邊的鐵錨卻沉在水底。'},
 cave:{k:'現象',name:'海蝕洞',t:'海岸岩石長期受到海浪侵蝕而形成的地形。',ref:'第五冊 5-2',
  p:'cave',at:'分海步道盡頭',look:'洞口在海浪打得到的高度',story:'退潮時走過石頭路，就能看到它。洞壁一層一層，海浪聲在洞裡來回響。'},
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
