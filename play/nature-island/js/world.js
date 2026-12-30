// 島嶼地形、潮汐、天空與場景物件
(function(){
const T=THREE, clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const mat=(c,o)=>new T.MeshLambertMaterial(Object.assign({color:c,flatShading:true},o));
const M={};const mm=c=>M[c]??=mat(c);
const box=(w,h,d,c,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mm(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m;};
const cyl=(a,b,h,c,x=0,y=0,z=0,n=8)=>{const m=new T.Mesh(new T.CylinderGeometry(a,b,h,n),mm(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m;};
const rock=(r,c,x,y,z)=>{const m=new T.Mesh(new T.DodecahedronGeometry(r,0),mm(c));m.position.set(x,y,z);m.rotation.set(rnd()*3,rnd()*3,rnd()*3);m.castShadow=m.receiveShadow=true;return m;};
const LAB=21, CAVE={x:29,z:84}, LIGHT={x:-29,z:82};
// ---- 地形高度 ----
const zProfile=[[-999,2],[24,2],[38,1.15],[52,.35],[62,-.35],[72,-1.7],[88,-4],[999,-4]];
function prof(z){for(let i=1;i<zProfile.length;i++)if(z<=zProfile[i][0]){const a=zProfile[i-1],b=zProfile[i];return lerp(a[1],b[1],smooth(a[0],b[0],z));}}
function terrain(x,z){
  const r=Math.hypot(x,z); let h=Math.min(prof(z), lerp(2,-4,smooth(60,84,Math.hypot(x,Math.min(z,0)*1.0)+(z>0?0:0))));
  if(z<20){ // 其他分區的山
    let d=Math.hypot(x+42,z+44); h+=21*Math.exp(-d*d/300);
    d=Math.hypot(x-43,z+42); let v=26*Math.exp(-Math.pow(d/15,1.5)); if(d<4.5)v-=(4.5-d)*1.6; h+=v;
    if(r>30)h+=(Math.sin(x*.35)+Math.cos(z*.31))*.35;
  } else if(z<60) h+=Math.sin(x*.4+z*.25)*.09;
  // 潮池
  for(const p of POOLS){const d=Math.hypot(x-p[0],z-p[1]);if(d<p[2]+1.6)h=d<p[2]?p[3]-.75*(1-Math.pow(d/p[2],2)):Math.max(h,lerp(p[3]+.12,h,smooth(p[2]+.4,p[2]+1.6,d)));}
  // 分海步道：退潮才露出
  if(z>56&&z<80){const cx=lerp(23,CAVE.x,(z-56)/22),d=Math.abs(x-cx);h=Math.max(h,lerp(-.1,h,smooth(1.7,4,d)));}
  let d=Math.hypot(x-CAVE.x,z-CAVE.z);h=Math.max(h,lerp(1.5,-4,smooth(7.5,13,d)));
  d=Math.hypot(x-LIGHT.x,z-LIGHT.z);h=Math.max(h,lerp(1.5,-4,smooth(6,9.5,d)));
  return h;
}
const POOLS=[[1,58.6,2.3,.62],[-3.4,61.2,1.2,.5],[5.4,60.8,1.3,.5]];
// 石橋、碼頭等可站立的平台
const plats=[];
function ground(x,z,y=99){let h=terrain(x,z);for(const p of plats){if(p.off)continue;if(p.r?Math.hypot(x-p.x,z-p.z)<p.r:(x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1)){if(y>=p.y-.75&&p.y>h)h=p.y;}}return h;}
const solids=[]; // 圓形障礙
// ---- 時間：真實 1 秒＝遊戲 4 分鐘；月相與潮汐互相對應 ----
const MOON=29.53, clock={t:7+7.5/24};     // 以「天」計，整數部分＝月齡
function sky(){
  const day=((clock.t%1)+1)%1, age=((clock.t%MOON)+MOON)%MOON;
  const sun=(day-.5)*2*Math.PI, moon=sun-2*Math.PI*age/MOON;  // 0＝在最高點
  return{hour:day*24,age,lunar:Math.min(30,Math.floor(age)+1),sun,moon,level:.12+.74*Math.cos(2*moon),rising:Math.sin(2*moon)<0};
}
function phaseName(n){return n<=2||n>=29?'新月':n>=7&&n<=9?'上弦月':n>=14&&n<=17?'滿月':n>=22&&n<=24?'下弦月':n<7?'眉月':n<14?'凸月':n<22?'凸月':'殘月';}
function lunarName(n){const d='一二三四五六七八九十';return n<=10?'初'+d[n-1]:n<20?'十'+d[n-11]:n===20?'二十':n<30?'廿'+d[n-21]:'三十';}
// 接下來的滿潮／乾潮時刻
function tideTable(){const out=[],step=1/1440;let prev=null,t=clock.t;const f=t=>{const day=((t%1)+1)%1,age=t%MOON;return Math.cos(2*((day-.5)*2*Math.PI-2*Math.PI*age/MOON));};
  for(let i=1;i<1600&&out.length<4;i++){const a=f(t+(i-1)*step),b=f(t+i*step),c=f(t+(i+1)*step);if(b>=a&&b>c||b<=a&&b<c)out.push({high:b>0,min:Math.round((((t+i*step)%1))*1440)%1440});}return out;}
const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0');

const labels=[],lp=new T.Vector3();
function label(text,sub,color='#0d3a45'){
  const c=document.createElement('canvas'),g=c.getContext('2d');c.width=512;c.height=sub?150:104;
  g.font='56px Huninn,"PingFang TC","Microsoft JhengHei",sans-serif';let tw=g.measureText(text).width;if(sub){g.font='34px Huninn,"PingFang TC",sans-serif';tw=Math.max(tw,g.measureText(sub).width);g.font='56px Huninn,"PingFang TC","Microsoft JhengHei",sans-serif';}const w=Math.min(500,tw+56);
  g.fillStyle='#fffdf3';g.beginPath();const x=(512-w)/2;g.roundRect?g.roundRect(x,4,w,c.height-10,30):g.rect(x,4,w,c.height-10);g.fill();
  g.fillStyle=color;g.textAlign='center';g.fillText(text,256,72,480);
  if(sub){g.font='34px Huninn,"PingFang TC",sans-serif';g.fillStyle='#d5482f';g.fillText(sub,256,122,480);}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}));
  s.scale.set(5,5*c.height/512,1);labels.push(s);return s;
}
// 金色驚嘆號（外圈深色描邊，遠看也清楚）
function bang(){const g=new T.Group(),gold=new T.MeshBasicMaterial({color:'#ffc21a'}),edge=new T.MeshBasicMaterial({color:'#6b3d00',side:T.BackSide});
  const a=new T.CylinderGeometry(.34,.17,1.15,12),b=new T.SphereGeometry(.23,12,10);for(const[q,y]of[[a,.45],[b,-.48]]){const m=new T.Mesh(q,gold),o=new T.Mesh(q,edge);m.position.y=o.position.y=y;o.scale.set(1.28,1.12,1.28);if(q===b)o.scale.setScalar(1.28);g.add(m,o);}
  g.userData.gold=gold;return g;}
// 月亮：面向月亮時，盈月亮右側、虧月亮左側（北半球）
function moonDisc(){const moonC=document.createElement('canvas');moonC.width=moonC.height=128;const moonT=new T.CanvasTexture(moonC);moonT.colorSpace=T.SRGBColorSpace;let drawn=-1;
  const s=new T.Sprite(new T.SpriteMaterial({map:moonT,fog:false,transparent:true}));s.scale.set(15,15,1);
  return{s,draw(age){const k=Math.round(age*4);if(k===drawn)return;drawn=k;const g=moonC.getContext('2d'),R=54,f=age/MOON;g.clearRect(0,0,128,128);
    g.fillStyle='rgba(70,96,120,.55)';g.beginPath();g.arc(64,64,R,0,7);g.fill();g.fillStyle='#fffbe2';g.beginPath();
    const wax=f<.5,s=wax?1:-1,e=Math.cos(2*Math.PI*f);for(let a=-90;a<=90;a+=5){const r=a*Math.PI/180;g.lineTo(64+s*R*Math.cos(r),64+R*Math.sin(r));}for(let a=90;a>=-90;a-=5){const r=a*Math.PI/180;g.lineTo(64+s*R*e*Math.cos(r),64+R*Math.sin(r));}g.fill();moonT.needsUpdate=true;}};}
// 目標光柱
function beacon(add,anim,gr){const g=new T.Group(),m=new T.MeshBasicMaterial({color:'#ffd24d',transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false}),c=new T.Mesh(new T.CylinderGeometry(.9,.9,14,20,1,true),m),r=new T.Mesh(new T.TorusGeometry(1.25,.1,6,28),new T.MeshBasicMaterial({color:'#ffc21a'}));c.position.y=7;r.rotation.x=Math.PI/2;r.position.y=.15;g.add(c,r);g.visible=false;add(g);anim.push(t=>{m.opacity=.2+Math.sin(t*3)*.07;r.scale.setScalar(1+Math.sin(t*3)*.12);});
  return o=>{g.visible=!!o;if(o)g.position.set(o.x,gr(o.x,o.z),o.z);};}
// 海岸與天空之城之間的光柱（出入口）
function lightGate(){const g=new T.Group(),m=new T.MeshBasicMaterial({color:'#fff6c2',transparent:true,opacity:.4,side:T.DoubleSide,depthWrite:false,fog:false}),m2=m.clone(),a=new T.Mesh(new T.CylinderGeometry(1.35,1.35,60,24,1,true),m),b=new T.Mesh(new T.CylinderGeometry(.7,.7,60,18,1,true),m2);a.position.y=b.position.y=30;
  g.add(cyl(2.3,2.5,.34,'#e9dcc0',0,.12,0,18),cyl(1.6,1.6,.1,'#fff6d6',0,.32,0,18),a,b);const dots=[];for(let i=0;i<9;i++){const d=new T.Mesh(new T.OctahedronGeometry(.13,0),new T.MeshBasicMaterial({color:'#ffe27a'}));g.add(d);dots.push(d);}
  let on=true;return{g,set(v){on=v;a.visible=b.visible=v;dots.forEach(d=>d.visible=v);},tick(t){if(!on)return;m.opacity=.3+Math.sin(t*2)*.06;m2.opacity=.42+Math.sin(t*2+1)*.08;dots.forEach((d,i)=>{const k=(t*.12+i/9)%1;d.position.set(Math.cos(i*2.4+t)*1.1,.4+k*9,Math.sin(i*2.4+t)*1.1);d.scale.setScalar(1.3*(1-k));});}};}
function build(scene,low){
  const W={scene,anim:[],marks:{},tools:{},finds:{},stones:[]};
  const add=(...a)=>{a.forEach(o=>scene.add(o));return a[0];}, on=(o,x,z,dy=0)=>{o.position.set(x,terrain(x,z)+dy,z);return o;};
  // 天空與光
  scene.fog=new T.Fog('#bfe9ee',70,190);
  const hemi=new T.HemisphereLight('#e9fbff','#c9a56b',1.5),sun=new T.DirectionalLight('#fff1cf',2.1);
  if(!low){sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);const c=sun.shadow.camera;c.left=c.bottom=-34;c.right=c.top=34;c.far=140;sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;}
  add(hemi,sun,sun.target);W.sun=sun;W.hemi=hemi;
  // 地形
  const N=low?120:170,geo=new T.PlaneGeometry(210,210,N,N);geo.rotateX(-Math.PI/2);
  const p=geo.attributes.position,col=new Float32Array(p.count*3),c=new T.Color(),c2=new T.Color();
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=terrain(x,z);p.setY(i,h);const r=Math.hypot(x,z);
    if(z>20){c.set('#6fc36a').lerp(c2.set('#f6dc9a'),smooth(25,33,z+Math.sin(x*.5)*2));c.lerp(c2.set('#d9b172'),smooth(.55,-.2,h));c.lerp(c2.set('#4fa7a0'),smooth(-.6,-3,h));
      if(Math.hypot(x-CAVE.x,z-CAVE.z)<10&&h>0)c.set('#b98d62');for(const q of POOLS)if(Math.hypot(x-q[0],z-q[1])<q[2]+1.5)c.set('#8d7a63');
      if(Math.abs(x-lerp(23,29,(z-56)/22))<2.6&&z>58&&z<78)c.set('#8f8672');}
    else{c.set('#6fc36a');if(r>27){if(z<-8&&x>-4)c.lerp(c2.set('#6b5148'),smooth(27,36,r)*smooth(-4,14,x));else if(z<-8)c.lerp(c2.set(h>14?'#f3f6f5':'#8fa39a'),smooth(2,12,h));else if(x<0)c.lerp(c2.set('#2f8a55'),.85);else c.lerp(c2.set('#c9b48c'),.7);}
      const vd=Math.hypot(x-43,z+42);if(vd<4.6)c.set('#ff5a2b');if(h<.5)c.set('#f6dc9a');}
    const j=.96+rnd()*.07;col[i*3]=c.r*j;col[i*3+1]=c.g*j;col[i*3+2]=c.b*j;}
  geo.setAttribute('color',new T.BufferAttribute(col,3));geo.computeVertexNormals();
  const land=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));land.receiveShadow=true;add(land);W.land=land;
  // 海
  const sg=new T.PlaneGeometry(420,420,low?50:80,low?50:80);sg.rotateX(-Math.PI/2);
  const sea=new T.Mesh(sg,new T.MeshPhongMaterial({color:'#17a7b8',transparent:true,opacity:.8,flatShading:true,shininess:70,specular:'#7fd8dd'}));add(sea);W.sea=sea;
  const sp=sg.attributes.position;W.waveY=(x,z,t)=>.16*Math.sin(z*.42+t*2.1)+.05*Math.sin(x*.3+t*1.3);
  // 天空中的太陽與月亮
  const sunB=new T.Mesh(new T.SphereGeometry(6,16,12),new T.MeshBasicMaterial({color:'#fff3b0',fog:false}));
  const mo=moonDisc(),moonB=mo.s,drawMoon=mo.draw;add(sunB,moonB);
  // 實驗室基地
  const lab=new T.Group();lab.position.set(0,2,-4);add(lab);
  lab.add(cyl(11,11.4,.3,'#e9dcc0',0,.05,0,28));plats.push({r:11,x:0,z:-4,y:2.2});
  lab.add(box(15,4.6,.4,'#f7f0dc',0,2.4,-7.6),box(.4,4.6,7,'#f7f0dc',-7.4,2.4,-4.2),box(.4,4.6,7,'#f7f0dc',7.4,2.4,-4.2),box(16.4,.25,1.1,'#fff4d6',0,4.75,-.3));const roof=new T.Group();W.roof=roof;lab.add(roof);roof.add(box(16,.5,8.6,'#e4573d',0,4.9,-4.4));W.back=lab.children[1];
  for(let i=-3;i<=3;i++)lab.add(box(1.1,.27,1.12,i%2?'#e4573d':'#fff4d6',i*2.3,4.76,-.29));
  const sign=label('探索島實驗室');sign.position.set(0,6.4,-1);sign.scale.multiplyScalar(1.5);roof.add(sign);
  lab.add(box(5,.2,1.8,'#8a5a35',0,1.25,-5.6),box(.25,1.2,1.5,'#6e4526',-2.2,.7,-5.6),box(.25,1.2,1.5,'#6e4526',2.2,.7,-5.6));
  lab.add(cyl(.25,.42,.8,'#8fe0ea',-1.4,1.75,-5.6),cyl(.12,.12,1,'#ff7a59',0,1.8,-5.6),cyl(.3,.3,.35,'#ffd24d',1.2,1.5,-5.6));
  for(let i=0;i<3;i++)lab.add(box(4,.14,.9,'#8a5a35',-5.1,1+i*1.05,-7));W.shelf=new T.Group();W.shelf.position.set(-5.1,0,-7);lab.add(W.shelf);
  lab.add(box(3,3,.9,'#23838c',5.2,1.6,-7),box(.08,2.6,.95,'#fff4d6',5.2,1.6,-6.98));
  solids.push({x:0,z:-9.6,r:2.6},{x:-5.1,z:-11,r:1.8},{x:5.2,z:-11,r:1.8});for(let i=-7;i<=7;i++)solids.push({x:i,z:-11.7,r:.7});for(let i=0;i<7;i++)solids.push({x:-7.4,z:-11.5+i*1.1,r:.65},{x:7.4,z:-11.5+i*1.1,r:.65});
  // 小徑
  for(let i=0;i<15;i++){const z=9+i*2.6,x=Math.sin(i*.8)*.8,s=cyl(.85,.9,.14,'#efe2c2',x,terrain(x,z)+.04,z,7);add(s);}
  // 樹（實例化）
  const inst=(g,color,list)=>{const m=new T.InstancedMesh(g,mm(color),list.length),o=new T.Object3D();list.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);o.scale.setScalar(a[3]);o.rotation.y=a[4]||0;o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.castShadow=!low;add(m);};
  const trees=[];for(let i=0;i<260&&trees.length<(low?80:130);i++){const x=-34-rnd()*34,z=-18+rnd()*36,h=terrain(x,z);if(h>1)trees.push([x,h,z,.8+rnd()*.8,rnd()*6]);}
  for(let i=0;i<18;i++){const a=rnd()*6.28,r=16+rnd()*8,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<5&&z>0||Math.hypot(x+14,z+14)<3)continue;trees.push([x,2,z,.7+rnd()*.4,0]);solids.push({x,z,r:.6});}
  const sh=(l,dy)=>l.map(a=>[a[0],a[1]+dy*a[3],a[2],a[3],a[4]]);
  inst(new T.CylinderGeometry(.22,.32,2,6),'#7b5231',sh(trees,1));inst(new T.ConeGeometry(1.7,2.6,7),'#2c8f57',sh(trees,2.8));inst(new T.ConeGeometry(1.25,2.1,7),'#48b06a',sh(trees,4.1));
  // 椰子樹
  const palms=[[-9,33],[8,30],[21,30],[-19,33],[-33,34],[35,31],[-12,26],[38,46],[-39,42]];
  palms.forEach(([x,z],i)=>{const g=new T.Group();for(let k=0;k<5;k++)g.add(cyl(.2,.26,1.1,k%2?'#a87645':'#94653a',k*k*.05,.5+k,0,7));for(let k=0;k<7;k++){const l=box(2.5,.09,.55,'#3aa35c',1.1,0,0),h=new T.Group();h.add(l);h.position.set(.85,5.1,0);h.rotation.set(0,k*.9,0);l.rotation.z=-.42;g.add(h);}
    g.add(rock(.2,'#7b4b28',1.05,4.85,.2),rock(.2,'#7b4b28',.7,4.85,-.2));g.rotation.y=i*1.7;add(on(g,x,z));solids.push({x,z,r:.5});W.anim.push(t=>g.rotation.z=Math.sin(t*.8+i)*.025);});
  // 封閉區圍欄與入口
  const posts=[];for(let a=0;a<360;a+=5){const r=a*Math.PI/180,x=Math.cos(r)*28,z=Math.sin(r)*28;if(z>20)continue;if(ZONES.some(q=>!q.open&&Math.hypot(q.x-x,q.z-z)<4))continue;posts.push([x,terrain(x,z)+.5,z,1,-r]);}
  for(let x=20;x<46;x+=2.4){posts.push([x,2.5,20,1,1.57],[-x,2.5,20,1,1.57]);}
  inst(new T.BoxGeometry(.18,1.2,.18),'#a87645',posts);inst(new T.BoxGeometry(.1,.14,2.4),'#c79a63',posts.map(q=>[q[0],q[1]+.25,q[2],1,q[4]]));
  ZONES.filter(q=>!q.open).forEach(q=>{const g=new T.Group();g.add(box(.6,4,.6,'#8a5a35',-2.3,2),box(.6,4,.6,'#8a5a35',2.3,2),box(6,.7,.8,'#a87645',0,4.2),box(4,2.8,.2,'#c79a63',0,1.4),box(4.4,.25,.3,'#e4573d',0,1.5));g.children[4].rotation.z=.5;
    const l=label(q.name,'即將開放');l.position.y=6;g.add(l);on(g,q.x,q.z);g.rotation.y=Math.atan2(q.x,q.z);add(g);});
  // 火山煙、港口、天文台（遠景）
  const smoke=[];for(let i=0;i<6;i++){const s=new T.Mesh(new T.IcosahedronGeometry(2,0),new T.MeshLambertMaterial({color:'#f2e9e4',transparent:true,opacity:.7}));add(s);smoke.push(s);}
  W.anim.push(t=>smoke.forEach((s,i)=>{const k=(t*.07+i/6)%1;s.position.set(43+k*7,20+k*16,-42);s.scale.setScalar(.6+k*1.7);s.material.opacity=.7*(1-k);}));
  [['#ff7a59',46,8],['#ffd24d',52,12],['#23b5a9',46,-3],['#fff4d6',54,2],['#e4573d',40,14]].forEach(([k,x,z])=>{const y=terrain(x,z);add(box(4,3.4,4,k,x,y+1.7,z),box(4.6,.5,4.6,'#7b5231',x,y+3.6,z),box(1,1.6,.1,'#24506b',x,y+.9,z+2.02));});
  {const y=terrain(-42,-44);add(cyl(2.6,2.8,2.6,'#f7f0dc',-42,y+1,-44,12));const d=new T.Mesh(new T.SphereGeometry(2.6,12,8,0,6.3,0,1.6),mm('#24506b'));d.position.set(-42,y+2.3,-44);add(d);}
  // 海岸拱門
  {const g=new T.Group();g.add(cyl(.3,.35,4.2,'#a87645',-3,2.1),cyl(.3,.35,4.2,'#a87645',3,2.1),box(7.2,.6,.5,'#23838c',0,4.2));const l=label('潮間帶海岸');l.position.y=5.4;g.add(l);add(on(g,0,24));solids.push({x:-3,z:24,r:.5},{x:3,z:24,r:.5});}
  // 潮池與寄居蟹
  POOLS.forEach((q,i)=>{const w=new T.Mesh(new T.CircleGeometry(q[2]*.98,20),new T.MeshPhongMaterial({color:'#3fc4c9',transparent:true,opacity:.68,shininess:90}));w.rotation.x=-Math.PI/2;w.position.set(q[0],q[3]-.08,q[1]);add(w);
    for(let k=0;k<11;k++){const a=k/11*6.28+rnd()*.3,r=q[2]+.45;if(i===0&&Math.sin(a)<-.75)continue;add(rock(.3+rnd()*.32,['#77695a','#8d7a63','#5f574e'][k%3],q[0]+Math.cos(a)*r,q[3]+.05,q[1]+Math.sin(a)*r));}});
  const crab=(x,z,y)=>{const g=new T.Group(),s=new T.Mesh(new T.ConeGeometry(.34,.75,7),mm('#f2b36a'));s.rotation.z=1.1;s.position.set(-.15,.35,0);const b=new T.Group();b.add(box(.3,.2,.3,'#e4573d',.3,.18,0),box(.05,.16,.05,'#1b1b1b',.4,.34,.08),box(.05,.16,.05,'#1b1b1b',.4,.34,-.08));for(let k=-1;k<2;k+=2)for(let j=0;j<3;j++)b.add(box(.06,.18,.2,'#e4573d',.16+j*.12,.08,k*.2));b.add(box(.22,.16,.14,'#ff7a59',.55,.16,.18));g.add(s,b);g.position.set(x,y,z);g.traverse(o=>o.castShadow=true);add(g);return{g,b};};
  const crabs=[crab(1.5,55.9,.3),crab(-.9,56.4,.3),crab(3.9,57.6,.4),crab(-2.6,57.6,.3)];
  W.anim.push((t,dt,pl)=>crabs.forEach((k,i)=>{const near=pl&&Math.hypot(pl.x-k.g.position.x,pl.z-k.g.position.z)<2.6;k.b.scale.setScalar(lerp(k.b.scale.x,near?.05:1,.12));if(!near){k.g.rotation.y=Math.sin(t*.3+i*2)*2;const x=k.g.position.x+Math.cos(k.g.rotation.y)*dt*.16,z=k.g.position.z-Math.sin(k.g.rotation.y)*dt*.16;if(Math.hypot(x-1,z-58.6)>2.9&&Math.hypot(x-1,z-58.6)<5&&z<59){k.g.position.x=x;k.g.position.z=z;}k.g.position.y=terrain(k.g.position.x,k.g.position.z);}}));
  // 浮球
  const buoys=[[-17,66],[-13,70],[-19,74]].map(([x,z],i)=>{const g=new T.Group();const b=new T.Mesh(new T.SphereGeometry(.62,12,8),mm(i%2?'#ffd24d':'#e4573d'));g.add(b,cyl(.08,.08,1.2,'#fff4d6',0,.9),box(.5,.32,.05,'#e4573d',.25,1.35));add(g);return{g,x,z};});
  W.anim.push((t,dt,pl,s)=>buoys.forEach(b=>{b.g.position.set(b.x,s.level+W.waveY(b.x,b.z,t)*2.2+.1,b.z);b.g.rotation.z=Math.sin(t*2+b.x)*.12;}));
  add(on(box(2.6,.2,.6,'#8a5a35'),-15,55.4,.5));
  // 碼頭與小船
  const dock=box(3,.22,17,'#b98350',15,1.15,61);add(dock);plats.push({x0:13.5,x1:16.5,z0:52.5,z1:69.5,y:1.26});plats.push({x0:13.7,x1:16.3,z0:50.9,z1:52.5,y:.85});add(box(2.6,.2,1.6,'#b98350',15,.75,51.7));
  for(let z=54;z<70;z+=3)for(const x of[13.6,16.4])add(cyl(.17,.17,4,'#6e4526',x,-.3,z));
  {const g=new T.Group();g.add(box(2,.7,4.6,'#fff4d6',0,.1,0),box(2.16,.18,4.8,'#e4573d',0,.5,0),box(1.5,.1,3.9,'#8a5a35',0,.5,0),box(1.6,.12,.5,'#b98350',0,.66,.6),cyl(.07,.07,3.4,'#6e4526',0,2.1,-.6));const f=new T.Mesh(new T.ConeGeometry(1.1,2.2,3),mm('#ffd24d'));f.scale.z=.08;f.position.set(.45,2.6,-.6);g.add(f);add(g);W.anim.push((t,dt,pl,s)=>{g.position.set(19.3,s.level+W.waveY(19,64,t)+.1,64);g.rotation.z=Math.sin(t*1.4)*.06;g.rotation.x=Math.sin(t*1.1)*.05;});}
  // 潮汐告示牌
  {const g=new T.Group();g.add(cyl(.12,.14,3,'#6e4526',-1.3,1.5),cyl(.12,.14,3,'#6e4526',1.3,1.5));const c=document.createElement('canvas');c.width=512;c.height=300;const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const b=new T.Mesh(new T.BoxGeometry(3.6,2.1,.14),mm('#23838c'));b.position.y=2.4;const f=new T.Mesh(new T.PlaneGeometry(3.4,1.95),new T.MeshBasicMaterial({map:tx}));f.position.set(0,2.4,-.09);f.rotation.y=Math.PI;const f2=f.clone();f2.position.z=.09;f2.rotation.y=0;g.add(b,f,f2);add(on(g,10,38));solids.push({x:10,z:38,r:1.2});let last=-1;
    W.anim.push(()=>{const m=Math.floor(clock.t*1440/20);if(m===last)return;last=m;const q=c.getContext('2d'),s=sky();q.fillStyle='#fffdf3';q.fillRect(0,0,512,300);q.fillStyle='#0d3a45';q.font='44px Huninn,"PingFang TC",sans-serif';q.fillText('潮汐預報　農曆'+lunarName(s.lunar),24,56);q.font='40px Huninn,"PingFang TC",sans-serif';tideTable().forEach((k,i)=>{q.fillStyle=k.high?'#d5482f':'#17808c';q.fillText((k.high?'滿潮 ':'乾潮 ')+hm(k.min),30+(i%2)*245,136+Math.floor(i/2)*86);});tx.needsUpdate=true;});}
  // 水位尺
  {const g=new T.Group();for(let i=0;i<9;i++)g.add(box(.35,.25,.12,i%2?'#fffdf3':'#e4573d',0,i*.25,0));g.position.set(11.5,-.8,59.5);add(g);}
  // 鹽田
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){const x=-28+i*4,z=38+j*4,y=terrain(x,z)+.1;add(box(3.6,.25,3.6,'#a87645',x,y-.03,z));const w=new T.Mesh(new T.PlaneGeometry(3.1,3.1),new T.MeshPhongMaterial({color:['#7fd0cf','#c5e8e3','#f7fbf8'][i],shininess:80}));w.rotation.x=-Math.PI/2;w.position.set(x,y+.11,z);add(w);}
  for(let i=0;i<5;i++){const k=new T.Mesh(new T.ConeGeometry(.6+rnd()*.4,.8+rnd()*.5,8),mm('#ffffff'));on(k,-21+rnd()*3,43.5+rnd()*2,.35);k.castShadow=true;add(k);}
  // 熱沙灘：陽傘、毛巾、蜥蜴曬的石頭
  {const g=new T.Group();g.add(cyl(.07,.07,3,'#fff4d6',0,1.5));for(let i=0;i<8;i++){const w=new T.Mesh(new T.ConeGeometry(2.1,.9,3,1,false,i*Math.PI/4,Math.PI/4),mm(i%2?'#fff4d6':'#e4573d'));w.position.y=3.1;w.castShadow=true;g.add(w);}g.add(box(1.3,.07,2.4,'#23b5a9',1.5,.1,.6));add(on(g,-7.5,45));solids.push({x:-7.5,z:45,r:.3});}
  add(on(rock(1.1,'#a89a86'),-16.6,40.6,.2));solids.push({x:-16.6,z:40.6,r:1});
  // 海濱植物
  {const l=[],f=[];for(let i=0;i<70;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*5,x=29+Math.cos(a)*r*1.3,z=36.5+Math.sin(a)*r;l.push([x,terrain(x,z)+.12,z,.5+rnd()*.5,rnd()*6]);if(i%6==0)f.push([x,terrain(x,z)+.42,z,.8,0]);}inst(new T.IcosahedronGeometry(.6,0).scale(1,.35,1),'#3aa35c',l);inst(new T.ConeGeometry(.25,.4,6).rotateX(Math.PI),'#e67ab0',f);}
  // 海蝕洞
  {const g=new T.Group(),cs=['#c79a63','#a8784a','#d7b07c','#8f6640'];for(let i=0;i<7;i++){const y=.45+i*.9,c=cs[i%4];if(i<4){g.add(box(3.6,.92,6-i*.3,c,-4.1+i*.32,y,1),box(3.6,.92,6-i*.3,c,4.1-i*.32,y,1),box(6,.92,1.6,c,0,y,3.6));}else g.add(box(10.6-(i-4)*1.6,.92,6.2-(i-4)*.9,c,0,y,1.1));}add(on(g,CAVE.x,CAVE.z+1.2));for(const x of[-1,1])for(let k=0;k<5;k++)solids.push({x:CAVE.x+x*4.2,z:CAVE.z+.2+k*1.1,r:1.7});for(let k=-2;k<3;k++)solids.push({x:CAVE.x+k,z:CAVE.z+4.6,r:1});}
  // 分海步道的石頭
  for(let z=60;z<78;z+=1.7){const x=lerp(23,CAVE.x,(z-56)/22)+(rnd()-.5)*4.4;add(rock(.35+rnd()*.3,'#77695a',x,terrain(x,z)+.1,z));}
  {const l=label('分海步道','退潮才走得過去');on(l,21.5,55,3);add(l);add(on(cyl(.1,.12,2.4,'#6e4526'),21.5,55,1.2));}
  // 燈塔島與墊腳石橋
  {const g=new T.Group();for(let i=0;i<6;i++)g.add(cyl(1.75-i*.14,1.9-i*.14,1.7,i%2?'#e4573d':'#fffdf3',0,.85+i*1.7,0,14));g.add(cyl(1.5,1.5,.25,'#24506b',0,10.3,0,14));const lamp=cyl(.8,.8,1.3,'#ffe27a',0,11,0,10);lamp.material=new T.MeshBasicMaterial({color:'#ffe27a'});g.add(lamp);const r=new T.Mesh(new T.ConeGeometry(1.3,1.2,14),mm('#e4573d'));r.position.y=12.2;g.add(r);add(on(g,LIGHT.x,LIGHT.z+2.6));solids.push({x:LIGHT.x,z:LIGHT.z+2.6,r:2.1});}
  for(let i=0;i<6;i++){const x=-27+(i%2?.7:-.7),z=61.4+i*2.55,s=cyl(1.35,1.6,2.6,'#cbbfa6',x,-4,z,9);add(s);const pl={r:1.45,x,z,y:1.15,off:true};plats.push(pl);W.stones.push({m:s,p:pl,x,z});}
  add(box(2.4,.2,5.4,'#b98350',-27.7,.9,57.6));plats.push({x0:-28.9,x1:-26.5,z0:54.9,z1:60.3,y:1});for(const z of[55.4,59.8])for(const x of[-28.7,-26.7])add(cyl(.14,.14,2.6,'#6e4526',x,0,z));
  W.setStones=n=>W.stones.forEach((s,i)=>{s.p.off=i>=n;});W.anim.push((t,dt)=>W.stones.forEach(s=>{s.m.position.y=lerp(s.m.position.y,s.p.off?-5:-.15,Math.min(1,dt*4));}));
  const chest=new T.Group();chest.add(box(1.5,.8,1,'#8a5a35',0,.4),box(1.56,.4,1.06,'#b98350',0,.95),box(.25,.35,.1,'#ffd24d',0,.75,-.55));add(on(chest,LIGHT.x-.2,LIGHT.z-2.2));W.chest=chest;
  // NPC 守門人
  {const n=makeHero({skin:'#e8b088',hair:'#e9e6df',shirt:'#fffdf3',pants:'#24506b'},{hat:'captain',coat:'vest'});n.position.set(5,terrain(5,28),28);n.rotation.y=Math.PI+.3;n.scale.setScalar(1.15);add(n);solids.push({x:5,z:28,r:.8});W.npc=n;const l=label('守門人 阿潮');l.position.set(5,terrain(5,28)+4.1,28);add(l);W.anim.push(t=>n.userData.pose(t,0,false,true));}
  // 可撿的工具與收藏
  const pick=(o,x,z,c)=>{const g=new T.Group();o.position.y=.9;const ring=new T.Mesh(new T.TorusGeometry(.75,.07,6,24),new T.MeshBasicMaterial({color:c}));ring.rotation.x=Math.PI/2;ring.position.y=.08;g.add(o,ring);g.position.set(x,ground(x,z),z);add(g);W.anim.push(t=>{o.rotation.y=t*1.4;o.position.y=.95+Math.sin(t*2+x)*.12;});return g;};
  for(const k in TOOLS){const g=W.tools[k]=pick(toolModel(k),TOOLS[k].x,TOOLS[k].z,'#ffd24d'),e=bang();e.scale.setScalar(.55);g.add(e);W.anim.push(t=>{e.position.y=2.35+Math.sin(t*3+TOOLS[k].x)*.1;});}
  for(const k in FINDS){const o=k==='lizard'?(()=>{const g=new T.Group();g.add(box(.9,.2,.3,'#5fa04e'),box(.35,.22,.28,'#5fa04e',.6,.05),box(.8,.1,.1,'#4c8440',-.8));for(const a of[-.25,.3])for(const b of[-.25,.25])g.add(box(.1,.1,.25,'#4c8440',a,-.1,b));return g;})():k==='coral'?(()=>{const g=new T.Group();for(let i=0;i<6;i++){const c=cyl(.07,.12,.7,'#ffe9e2',Math.cos(i)*.18,0,Math.sin(i)*.18);c.rotation.set(Math.sin(i)*.5,0,Math.cos(i)*.5);g.add(c);}return g;})():rock(.45,k==='sandstone'?'#d79a55':'#d9d8cf',0,0,0);W.finds[k]=pick(o,FINDS[k][0],FINDS[k][1],'#fffdf3');}
  // 任務標記
  const mark=(x,z,name,y)=>{const g=new T.Group(),d=bang();const l=label(name);l.position.y=1.9;g.add(d,l);g.position.set(x,(y??ground(x,z))+3.4,z);add(g);W.anim.push(t=>{d.rotation.y=t*2;d.position.y=Math.abs(Math.sin(t*2.4+x))*.35-.1;});g.userData.d=d;return g;};
  for(const k in POINTS)W.marks[k]=mark(POINTS[k].x,POINTS[k].z,POINTS[k].name,k==='float'?1.3:undefined);
  // todo＝金色驚嘆號、wait＝還缺工具（灰白）、done＝消失
  W.setMark=(k,st)=>{const d=W.marks[k].userData.d;d.visible=st!=='done';d.userData.gold.color.set(st==='wait'?'#d5dcd8':'#ffc21a');d.scale.setScalar(st==='wait'?.75:1);};
  W.setBeacon=beacon(add,W.anim,(x,z)=>ground(x,z));
  // 天空光柱：海岸完成 5 個任務後亮起，通往天空之城
  {const G=lightGate(),off=label('天空光柱',`完成 ${SKY.need} 個海岸任務開啟`),up=label('天空光柱','前往天空之城');off.position.y=up.position.y=4.4;G.g.add(off,up);add(on(G.g,SKY.gate.x,SKY.gate.z));W.anim.push(G.tick);W.setGate=v=>{G.set(v);off.visible=!v;up.visible=v;off.userData.off=v;up.userData.off=!v;};W.setGate(false);}
  W.setShelf=tools=>{W.shelf.clear();tools.forEach((k,i)=>{const o=toolModel(k);o.scale.setScalar(.85);o.position.set(-1.2+(i%3)*1.2,1.5+Math.floor(i/3)*1.05,.1);W.shelf.add(o);});};
  // 每格更新
  const dayC=new T.Color('#aee6ee'),nightC=new T.Color('#1f4a72'),duskC=new T.Color('#ffb98a'),bg=new T.Color();scene.background=bg;let nrm=0;
  W.fade=cam=>labels.forEach(l=>{const d=l.getWorldPosition(lp).distanceTo(cam.position);l.material.opacity=smooth(6,11,d)*(1-smooth(62,80,d));l.visible=l.material.opacity>.02&&!l.userData.off;});
  // 從南方高處拍一張全島全景，當作地圖底圖
  W.snapshot=(renderer,w,h)=>{const cam=new T.OrthographicCamera(-88,88,88*h/w,-88*h/w,1,500);cam.position.set(0,112,150);cam.lookAt(0,4,13);cam.updateMatrixWorld();
    const keep=clock.t,fog=[scene.fog.near,scene.fog.far],sc=sun.shadow.camera,hide=[...labels,...Object.values(W.marks),...Object.values(W.tools),sunB,moonB];clock.t=7+11.5/24;W.update(0,0,null);
    const vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);scene.fog.near=900;scene.fog.far=1000;const b=sc.right,set=v=>{sc.left=sc.bottom=-v;sc.right=sc.top=v;sc.updateProjectionMatrix();};if(!low)set(95);
    renderer.setPixelRatio(1);renderer.setSize(w,h,false);renderer.render(scene,cam);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(renderer.domElement,0,0,w,h);
    hide.forEach((o,i)=>o.visible=vis[i]);[scene.fog.near,scene.fog.far]=fog;if(!low)set(b);clock.t=keep;
    const v=new T.Vector3();return{img:c,at:(x,z,y=ground(x,z))=>{v.set(x,y,z).project(cam);return[(v.x+1)/2,(1-v.y)/2];}};};
  W.update=(t,dt,pl)=>{clock.t+=dt*4/1440;const s=sky();W.sky=s;
    const el=Math.cos(s.sun),day=smooth(-.18,.3,el);bg.copy(nightC).lerp(dayC,day).lerp(duskC,.55*Math.max(0,1-Math.abs(el)/.28));scene.fog.color.copy(bg);
    hemi.intensity=lerp(1.25,1.7,day);sun.intensity=lerp(.55,2.2,day);sun.color.set(day>.5?'#fff1cf':'#bcd6ff');
    const px=pl?pl.x:0,pz=pl?pl.z:20,dir=a=>[-Math.sin(a)*140*-1,Math.cos(a)*120,-60]; // 東方在 +x：上午太陽在東
    const sp1=[-Math.sin(s.sun)*150,Math.cos(s.sun)*110,70];sunB.position.set(px+sp1[0],sp1[1],pz+sp1[2]);sunB.visible=el>-.12;
    moonB.position.set(px-Math.sin(s.moon)*145,Math.cos(s.moon)*105,pz+75);moonB.visible=Math.cos(s.moon)>-.05;moonB.material.opacity=lerp(1,.75,day);drawMoon(s.age);
    const a=clamp(s.sun,-1.1,1.1);sun.position.set(px-Math.sin(day>.3?a:-.5)*45,55,pz+18);sun.target.position.set(px,0,pz);
    sea.position.y=s.level;for(let i=0;i<sp.count;i++)sp.setY(i,W.waveY(sp.getX(i),sp.getZ(i),t));sp.needsUpdate=true;
    for(const f of W.anim)f(t,dt,pl,s);};
  return W;
}
function toolModel(k){const g=new T.Group();
  if(k==='jar'){const c=cyl(.32,.32,.75,'#bff0f2',0,0,0,12);c.material=new T.MeshPhongMaterial({color:'#9fe6ec',transparent:true,opacity:.7});g.add(c,cyl(.24,.24,.16,'#b98350',0,.45));}
  if(k==='thermo'){g.add(cyl(.09,.09,1.1,'#fffdf3',0,.1),cyl(.05,.05,.7,'#e4573d',.06,0),new T.Mesh(new T.SphereGeometry(.19,10,8),mm('#e4573d')));g.children[2].position.y=-.5;}
  if(k==='scope'){const t=cyl(.14,.17,.8,'#24506b',.05,.3);t.rotation.z=.4;g.add(box(.7,.12,.5,'#24506b',0,-.4),box(.14,.8,.2,'#e6edf2',.25,0),box(.5,.08,.4,'#e6edf2',-.05,-.12),t);}
  if(k==='compass'){const c=cyl(.45,.45,.14,'#ffd24d',0,0,0,18);const f=cyl(.38,.38,.02,'#fffdf3',0,.08,0,18);g.add(c,f,box(.08,.03,.34,'#e4573d',0,.11,.15),box(.08,.03,.34,'#24506b',0,.11,-.15));g.rotation.x=.7;const w=new T.Group();w.add(g);return w;}
  if(k==='spring'){g.add(cyl(.18,.18,.7,'#ffd24d',0,.15,0,10),box(.2,.5,.04,'#fffdf3',0,.15,.18));for(let i=0;i<2;i++){const r=new T.Mesh(new T.TorusGeometry(.12,.035,6,12),mm('#6b6b6b'));r.position.y=i?.62:-.42;g.add(r);}}
  return g;}
// ---- 角色 ----
// 玩家頭上的名牌：深底白字，和地點的白底標籤分開；依名字長度縮放
function nameTag(name,title){
  const c=document.createElement('canvas'),g=c.getContext('2d'),F='56px Huninn,"PingFang TC","Microsoft JhengHei",sans-serif',s=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,depthTest:false}));s.center.set(.5,0);s.renderOrder=20;
  const F2=F.replace('56px','36px'),up=title?44:0;
  const draw=()=>{g.font=F2;const tw=title?g.measureText(title).width:0;g.font=F;const w=c.width=Math.ceil(Math.max(tw,g.measureText(name).width)+64),h=c.height=92+up;g.font=F;g.fillStyle='rgba(13,58,69,.86)';g.beginPath();g.roundRect?g.roundRect(3,3,w-6,h-6,32):g.rect(3,3,w-6,h-6);g.fill();g.strokeStyle='#ffd24d';g.lineWidth=5;g.stroke();g.fillStyle='#ffffff';g.textAlign='center';g.textBaseline='middle';g.fillText(name,w/2,up+48);if(title){g.font=F2;g.fillStyle='#ffd24d';g.fillText(title,w/2,34);}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;s.material.map?.dispose();s.material.map=t;s.material.needsUpdate=true;const k=Math.min(.62*h/92,3.3*h/w);s.scale.set(k*w/h,k,1);};
  draw();document.fonts?.load(F,name).then(draw,()=>{});return s;
}
function makeHero(c,wear={}){
  const g=new T.Group(),b=new T.Group();g.add(b);const hip=.75;
  const limb=(w,h,d,col,x,y,shoe)=>{const p=new T.Group();p.position.set(x,y,0);p.add(box(w,h,d,col,0,-h/2,0));if(shoe)p.add(box(w+.04,.18,d+.16,shoe,0,-h,.06));b.add(p);return p;};
  const lL=limb(.34,.68,.34,c.pants,-.2,hip,'#3a2a20'),lR=limb(.34,.68,.34,c.pants,.2,hip,'#3a2a20');
  b.add(box(.86,.8,.46,c.shirt,0,hip+.4,0));
  const sleeve=wear.coat==='lab'?'#ffffff':Outfit.sleeve[wear.coat]||c.shirt;const aL=limb(.24,.72,.28,sleeve,-.56,hip+.78),aR=limb(.24,.72,.28,sleeve,.56,hip+.78);[aL,aR].forEach(a=>a.add(box(.22,.2,.26,c.skin,0,-.76,0)));
  const head=new T.Group();head.position.y=hip+.84;b.add(head);
  head.add(box(.8,.74,.74,c.skin,0,.37,0),box(.88,.26,.82,c.hair,0,.72,-.01),box(.88,.6,.2,c.hair,0,.5,-.34),box(.1,.15,.03,'#1d1a18',-.18,.38,.38),box(.1,.15,.03,'#1d1a18',.18,.38,.38),box(.2,.05,.03,'#b3503f',0,.17,.38));
  if(c.long)head.add(box(.9,.5,.24,c.hair,0,.06,-.34),box(.12,.6,.5,c.hair,-.42,.4,-.1),box(.12,.6,.5,c.hair,.42,.4,-.1));
  const H={straw:()=>[cyl(.85,.85,.08,'#e9c46a',0,.84,0,16),cyl(.42,.5,.4,'#e9c46a',0,1.05,0,14),cyl(.51,.51,.1,'#e4573d',0,.93,0,14)],cap:()=>[box(.9,.3,.86,'#d5352b',0,.92,0),box(.7,.08,.42,'#d5352b',0,.82,.58)],helmet:()=>[cyl(.3,.58,.42,'#d9c08a',0,1.02,0,12),cyl(.72,.72,.08,'#c9ad72',0,.82,0,14)],light:()=>[cyl(.34,.42,.3,'#fffdf3',0,.98,0,12),cyl(.3,.34,.28,'#e4573d',0,1.26,0,12),cyl(.2,.2,.24,'#ffe27a',0,1.5,0,10),cyl(.02,.28,.2,'#e4573d',0,1.7,0,10)],captain:()=>[box(.92,.26,.86,'#fffdf3',0,.94,0),box(.94,.1,.9,'#24506b',0,.82,0),box(.6,.06,.3,'#24506b',0,.8,.52)]};
  if(H[wear.hat])head.add(...H[wear.hat]());
  if(wear.coat==='lab')b.add(box(.92,.98,.52,'#ffffff',0,hip+.3,-.01),box(.24,.7,.04,c.shirt,0,hip+.44,.26));
  if(wear.coat==='vest')b.add(box(.94,.66,.56,'#ff7a1f',0,hip+.44,0),box(.95,.1,.57,'#ffe27a',0,hip+.36,0),box(.12,.66,.58,'#fff4d6',0,hip+.44,0));
  if(wear.acc==='bag')b.add(box(.66,.72,.3,'#7a4b2a',0,hip+.42,-.4),box(.5,.26,.1,'#a87645',0,hip+.25,-.58));
  if(wear.acc==='tube'){const r=new T.Mesh(new T.TorusGeometry(.62,.19,8,18),mm('#ff8fa8'));r.rotation.x=Math.PI/2;r.position.y=hip+.12;r.castShadow=true;b.add(r);}
  const fx=Outfit.add({g,b,head,aL,aR,h:hip},wear,{box,cyl,mm});
  g.userData.pose=(t,v,air,wave)=>{for(const f of fx)f(t,v);const s=Math.sin(t*11)*Math.min(1,v)*.85;lL.rotation.x=air?.5:s;lR.rotation.x=air?-.4:-s;aL.rotation.x=air?-2.2:-s;aR.rotation.x=air?-2.2:s;if(wave){aR.rotation.x=-2.6;aR.rotation.z=.3+Math.sin(t*4)*.25;}b.position.y=v>.1&&!air?Math.abs(Math.cos(t*11))*.07:Math.sin(t*2)*.012;};
  return g;
}
window.World={kit:{mat,mm,box,cyl,label,labels,bang,moonDisc,beacon,lightGate,smooth},build,ground,terrain,solids,sky,clock,phaseName,lunarName,tideTable,hm,makeHero,nameTag,LAB,LIGHT,CAVE,plats,clamp,lerp};
})();
