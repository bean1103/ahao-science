// 專屬造型：同一類卡片收集一半送帽子，全部送衣服、配件和稱號，整類都到銀框會發光。不能用金幣買，也不影響比賽和積分
(function(){
// n 類別全名；s 分頁上的短名稱；title 稱號；w 依序是帽子、衣服、配件
window.SETS={
 生物:{n:'生物',s:'生物',title:'生態觀察家',glow:'#9be36b',w:['eco_h','eco_c','eco_a']},
 岩石:{n:'岩石',s:'岩石',title:'岩石獵人',glow:'#ffd98a',w:['rock_h','rock_c','rock_a']},
 天體:{n:'天體',s:'天體',title:'星空旅人',glow:'#b9c8ff',w:['astro_h','astro_c','astro_a']},
 光波力:{n:'光、波與力',s:'光波力',title:'光之魔法師',glow:'#ffffff',w:['ray_h','ray_c','ray_a']},
 大地:{n:'大地變動',s:'大地',title:'大地守護者',glow:'#ff9a4a',w:['land_h','land_c','land_a']},
};
const N={生物:['嫩葉帽','觀察背心','寄居蟹背殼'],岩石:['頭燈安全帽','採集工作服','岩槌背包'],天體:['月亮帽','星空披風','小地球儀'],光波力:['稜鏡帽','彩虹披風','鏡子盾牌'],大地:['火山帽','岩層鎧甲','岩漿光環']};
const TAG={eco_h:3.35,rock_h:2.95,astro_h:3.45,ray_h:3.25,land_h:3.5}; // 名牌高度，避免蓋住帽子
for(const k in SETS)SETS[k].w.forEach((id,i)=>SHOP[id]={slot:['hat','coat','acc'][i],name:N[k][i],cost:0,set:k,tag:TAG[id]});
const T=()=>window.THREE;
const at=(m,x,y,z,rx=0,ry=0,rz=0)=>{m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;return m;};
const ball=(k,r,c,x,y,z,sx=1,sy=1,sz=1)=>{const m=at(new(T().Mesh)(new(T().SphereGeometry)(r,10,8),k.mm(c)),x,y,z);m.scale.set(sx,sy,sz);return m;};
const lit=(c,o)=>new(T().MeshBasicMaterial)({color:c,...o});
const RAIN=['#e4483d','#f28a2e','#ffd23f','#4cb563','#3d8fe0','#3f51b5','#8e4bbf'];
// 每件造型的方塊；h 是髖部高度，回傳函式的話每一格畫面都會執行（用來轉動）
const P={
 eco_h({head,mm,k}){head.add(k.cyl(.42,.52,.2,'#4f9a4a',0,.92,0,12));for(let i=0;i<8;i++){const a=i/8*Math.PI*2,l=ball(k,.3,i%2?'#6fbf5a':'#5aab4c',Math.sin(a)*.5,.9,Math.cos(a)*.5,.62,.2,1.05);l.rotation.set(.28,a,0,'YXZ');head.add(l);}
  head.add(k.cyl(.05,.07,.42,'#4f8a3c',0,1.2,0,6));for(const s of[-1,1]){const l=ball(k,.27,'#8fd66a',s*.22,1.45,0,1,.22,.6);l.rotation.z=s*.45;head.add(l);}},
 eco_c({b,h,k}){b.add(k.box(.94,.8,.56,'#5aa05a',0,h+.38,0),k.box(.16,.81,.58,'#e9f3d2',0,h+.38,0),k.box(.95,.1,.57,'#3d7a45',0,h+.03,0));for(const s of[-1,1])b.add(k.box(.24,.2,.06,'#3d7a45',s*.27,h+.28,.29),k.box(.2,.12,.06,'#86c56f',s*.27,h+.6,.29));},
 eco_a({b,h,k}){const g=new(T().Group)();[[.5,'#d98a5b',0,0],[.4,'#f3cfa0',.1,.36],[.3,'#d98a5b',.04,.64],[.2,'#f3cfa0',-.08,.84],[.12,'#d98a5b',-.18,.98]].forEach(([r,c,x,y],i)=>g.add(ball(k,r,c,x,y,-i*.07,1,.82,1)));g.position.set(0,h+.34,-.58);g.rotation.x=-.35;b.add(g);},
 rock_h({head,k}){head.add(k.cyl(.36,.58,.36,'#f0a92c',0,1,0,12),k.cyl(.68,.7,.08,'#d98d1b',0,.86,0,16),k.box(.16,.14,.9,'#fff0c2',0,1.14,0),k.box(.34,.28,.14,'#3a4650',0,1,.52));const l=at(new(T().Mesh)(new(T().CylinderGeometry)(.11,.11,.06,12),lit('#fff9c9')),0,1,.61,Math.PI/2);l.castShadow=false;head.add(l);},
 rock_c({b,h,k}){b.add(k.box(.92,.46,.54,'#5b6f82',0,h+.2,0),k.box(.62,.34,.55,'#5b6f82',0,h+.56,.01),k.box(.94,.1,.57,'#8a5a35',0,h+.04,0),k.box(.16,.12,.05,'#ffcf4a',0,h+.04,.29),k.box(.34,.2,.05,'#46586a',0,h+.52,.3));for(const s of[-1,1])b.add(k.box(.13,.86,.55,'#46586a',s*.27,h+.42,0),k.box(.1,.1,.05,'#ffcf4a',s*.27,h+.68,.29));},
 rock_a({b,h,k}){b.add(k.box(.7,.74,.34,'#9a6233',0,h+.42,-.42),k.box(.72,.2,.36,'#7a4a24',0,h+.72,-.42),k.box(.46,.26,.12,'#b98048',0,h+.24,-.62));const g=new(T().Group)();g.add(k.cyl(.055,.055,1.2,'#c89a5e',0,0,0,6),k.box(.62,.16,.17,'#6f7d88',0,.58,0),k.box(.14,.24,.23,'#4d5963',.32,.58,0));g.position.set(.12,h+.92,-.68);g.rotation.z=-.42;b.add(g);},
 astro_h({head,k}){head.add(k.cyl(.52,.62,.24,'#2c3470',0,.95,0,16),k.cyl(.66,.66,.08,'#ffd45c',0,.86,0,16));const s=new(T().Shape)();s.absarc(0,0,.44,.5,Math.PI*2-.5,false);s.absarc(.2,0,.32,Math.PI*2-.72,.72,true);
  const m=new(T().Mesh)(new(T().ExtrudeGeometry)(s,{depth:.14,bevelEnabled:false,curveSegments:14}),k.mm('#ffdf73'));at(m,0,1.46,-.07,0,0,-.35);head.add(m);},
 astro_c(o){cape(o,['#28306b']);const{b,h,k}=o,g=o.cape;[[-.3,-.25],[.18,-.4],[.34,-.75],[-.12,-.72],[-.34,-1.02],[.12,-1.12],[0,-.12]].forEach(([x,y],i)=>{const s=.07+i%3*.025,m=at(new(T().Mesh)(new(T().OctahedronGeometry)(s),lit('#ffe48a')),x,y,-.07);m.castShadow=false;g.add(m);});b.add(k.box(.96,.14,.56,'#ffd45c',0,h+.76,0),k.box(.88,.82,.48,'#3a4490',0,h+.38,0));},
 astro_a({b,h,k}){const g=new(T().Group)(),e=new(T().Group)();e.add(ball(k,.25,'#3b8fd9',0,0,0),ball(k,.13,'#63b45c',.13,.08,.12,1,.8,1),ball(k,.12,'#63b45c',-.14,-.04,.1,.8,1.1,1),ball(k,.13,'#63b45c',.02,.05,-.16,1.2,.7,1),k.cyl(.02,.02,.68,'#ffd45c',0,0,0,6));const r=at(new(T().Mesh)(new(T().TorusGeometry)(.33,.025,6,20),k.mm('#ffd45c')),0,0,0);g.add(e,r);g.rotation.z=-23.5*Math.PI/180;g.position.set(.92,h+1.28,0);b.add(g);return t=>{e.rotation.y=t*1.4;g.position.y=h+1.28+Math.sin(t*2)*.05;};}, // 地軸傾斜 23.5 度
 ray_h({head,k}){head.add(k.cyl(.52,.62,.18,'#fffdf3',0,.93,0,16),k.cyl(.66,.66,.06,'#c7d3da',0,.86,0,16));const p=at(new(T().Mesh)(new(T().CylinderGeometry)(.36,.36,.52,3),new(T().MeshPhongMaterial)({color:'#d8f4ff',transparent:true,opacity:.72,flatShading:true,shininess:90,emissive:'#5d8ea0'})),0,1.2,0,Math.PI/2,0,0);p.rotation.set(Math.PI/2,Math.PI,0);head.add(p);
  RAIN.forEach((c,i)=>{const m=at(new(T().Mesh)(new(T().BoxGeometry)(.42,.045,.2),lit(c)),.44,1.28-i*.045,0,0,0,.2-i*.09);m.castShadow=false;head.add(m);});const w=at(new(T().Mesh)(new(T().BoxGeometry)(.36,.05,.2),lit('#ffffff')),-.4,1.13,0,0,0,.25);w.castShadow=false;head.add(w);},
 ray_c(o){cape(o,RAIN);const{b,h,k}=o;b.add(k.box(.96,.14,.56,'#fffdf3',0,h+.76,0),k.box(.88,.82,.48,'#f1edff',0,h+.38,0),k.box(.16,.16,.05,'#ffd23f',0,h+.74,.29));},
 ray_a({aL,k}){const g=new(T().Group)();g.add(at(k.cyl(.46,.46,.09,'#d9a62b',0,0,0,18),0,0,0,0,0,Math.PI/2));const m=at(new(T().Mesh)(new(T().CylinderGeometry)(.37,.37,.05,18),new(T().MeshPhongMaterial)({color:'#d3ecf5',shininess:120,specular:'#ffffff',emissive:'#4b6d7a'})),-.05,0,0,0,0,Math.PI/2);const s=at(new(T().Mesh)(new(T().BoxGeometry)(.02,.44,.07),lit('#ffffff')),-.08,.03,.05,.6);s.castShadow=false;g.add(m,s);g.position.set(-.2,-.46,.04);aL.add(g);},
 land_h({head,k}){head.add(k.cyl(.24,.74,.58,'#5a4a45',0,1.12,0,12),k.cyl(.25,.25,.06,'#ff7a2e',0,1.4,0,9));for(const[a,l]of[[.3,.42],[2.3,.32],[4.3,.5]]){const m=k.box(.12,l,.06,'#ff7a2e',Math.sin(a)*.42,1.36-l*.45,Math.cos(a)*.42);m.rotation.set(-.58,a,0,'YXZ');head.add(m);}const s=[ball(k,.15,'#eeeae2',0,0,0),ball(k,.11,'#eeeae2',.1,0,0)];head.add(...s);return t=>s.forEach((m,i)=>{const q=(t*.35+i*.5)%1;m.position.set((i?.12:-.05)+Math.sin(t+i)*.04,1.5+q*.5,0);m.scale.setScalar(.6+q*.7);m.visible=q<.92;});},
 land_c({b,h,k}){['#6f5f55','#c98b4e','#e8cf9a','#a65a3a'].forEach((c,i)=>b.add(k.box(.98-i%2*.05,.2,.6-i%2*.04,c,0,h+.1+i*.2,0)));for(const s of[-1,1])b.add(k.box(.34,.2,.42,'#6f5f55',s*.58,h+.86,0));},
 land_a({b,h,k}){const g=new(T().Group)(),r=at(new(T().Mesh)(new(T().TorusGeometry)(.92,.06,6,28),lit('#ff7a2e')),0,0,0,Math.PI/2);r.castShadow=false;g.add(r);for(let i=0;i<7;i++){const a=i/7*Math.PI*2,m=k.box(.2,.16,.18,i%2?'#4a3d3a':'#6b5149',Math.sin(a)*.92,0,Math.cos(a)*.92);m.rotation.set(a,a*2,0);g.add(m);}g.position.y=h+.1;b.add(g);return t=>{g.rotation.y=t*.8;g.position.y=h+.1+Math.sin(t*2.2)*.06;};},
};
// 披風：掛在背後，走路時會飄
function cape(o,cs){const{b,h,k}=o,g=o.cape=new(T().Group)(),w=1.02/cs.length;cs.forEach((c,i)=>g.add(k.box(w,1.3,.07,c,-.51+w*(i+.5),-.65,0)));g.position.set(0,h+.8,-.3);g.rotation.x=.14;b.add(g);o.anim.push((t,v)=>g.rotation.x=.14+Math.min(1,v||0)*.42+Math.sin(t*3)*.03);}
// 發光：腳下光圈和繞著轉的光點
function glow(g,color){const r=new(T().Mesh)(new(T().RingGeometry)(.62,1.02,28),lit(color,{transparent:true,opacity:.5,side:2,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.y=.07;const ss=Array.from({length:7},()=>new(T().Mesh)(new(T().OctahedronGeometry)(.085),lit(color)));g.add(r,...ss);
 return t=>{r.material.opacity=.38+Math.sin(t*3)*.16;ss.forEach((s,i)=>{const a=t*1.1+i/7*Math.PI*2,q=(t*.28+i*.37)%1;s.position.set(Math.sin(a)*1.05,.2+q*2.6,Math.cos(a)*1.05);s.scale.setScalar(Math.sin(q*Math.PI));});};}
window.Outfit={
 sleeve:{eco_c:0,astro_c:'#3a4490',ray_c:'#f1edff',land_c:'#8a6a55'},
 add(o,wear,k){Object.assign(o,{k,mm:k.mm,anim:[]});for(const s of['hat','coat','acc']){const f=P[wear[s]]?.(o);if(f)o.anim.push(f);}if(wear.glow&&SETS[wear.glow])o.anim.push(glow(o.g,SETS[wear.glow].glow));return o.anim;},
 // 三件都穿同一套才算整套
 full:w=>{const k=SHOP[w?.hat]?.set;return k&&SETS[k].w.every((id,i)=>w[['hat','coat','acc'][i]]===id)?k:null;},
};
})();
