// 天空之城：浮空島地形、四個地點、雲海（造型依 sky/concept/overview.webp）
(function(){
if(!window.THREE)return;
const T=THREE,{clamp,lerp,sky,clock}=World,{mm,box,cyl,label,labels,bang,moonDisc,beacon,lightGate,smooth}=World.kit;
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const VOID=-999, PLAZA=10, DIAL={x:0,z:-19}, TOWER={x:0,z:-30}, PRISM={x:27,z:-2}, TREE={x:-30,z:-8};
// ---- 地形 ----
const edge=a=>36+1.2*Math.sin(3*a+1)+.9*Math.sin(7*a+2);
const hill=(x,z,cx,cz,r0,r1,h)=>h*smooth(r1,r0,Math.hypot(x-cx,z-cz));
function land(x,z){return Math.max(hill(x,z,0,-24,11,13.4,2.2),hill(x,z,PRISM.x,PRISM.z,6.2,8,1.5),
  hill(x,z,-25,0,12,13.6,1.4)+hill(x,z,-27,0,8.6,10.2,1.5)+hill(x,z,-30,-7,4.6,6,1.5));}
const PIL=[{x:-14,z:45,r:4.6},{x:0,z:50,r:4.4},{x:14,z:45,r:4.6}]; // 岩柱
const rimAt=(x,z)=>{const a=Math.atan2(z,x),r=edge(a)-.85;return[Math.cos(a)*r,Math.sin(a)*r];};
const BR=[[...rimAt(-10,32.6),-13,41.4],[-10.2,46.4,-3.9,48.6],[3.9,48.6,10.2,46.4],[13,41.4,...rimAt(10,32.6)]].map(b=>({b,l:Math.hypot(b[2]-b[0],b[3]-b[1]),sag:.55})); // 吊橋
const sagY=(b,t)=>.16-b.sag*4*t*(1-t);
const steps=[];// 石階（可站立）
function ground(x,z){
  if(Math.hypot(x,z)<edge(Math.atan2(z,x))-.7)return Math.hypot(x,z)<PLAZA?.14:land(x,z);
  let h=VOID;for(const p of PIL)if(Math.hypot(x-p.x,z-p.z)<p.r-.35)h=0;
  if(h===0){for(const s of steps)if(Math.hypot(x-s.x,z-s.z)<s.r)h=Math.max(h,s.y);return h;}
  for(const q of BR){const[a,b,c,d]=q.b,t=((x-a)*(c-a)+(z-b)*(d-b))/(q.l*q.l);if(t>=-.05&&t<=1.05&&Math.hypot(x-lerp(a,c,t),z-lerp(b,d,t))<.85)h=Math.max(h,sagY(q,clamp(t,0,1)));}
  return h;
}
const solids=[{x:0,z:0,r:5.7},{...TOWER,r:4.3},{...PRISM,r:3},{...TREE,r:.9},{...DIAL,r:.25}];

function build(scene,low){
  const K={scene,anim:[],marks:{}},own=[];
  const add=(...a)=>{a.forEach(o=>scene.add(o));return a[0];},at=(o,x,z,dy=0)=>{o.position.set(x,ground(x,z)+dy,z);return add(o);};
  const tag=(...a)=>{const l=label(...a);labels.pop();own.push(l);return l;};K.tag=tag;
  const inst=(g,color,list,cast=true)=>{const m=new T.InstancedMesh(g,mm(color),list.length),o=new T.Object3D();list.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);const s=a[3]??1;Array.isArray(s)?o.scale.set(...s):o.scale.setScalar(s);o.rotation.set(a[5]||0,a[4]||0,a[6]||0);o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.castShadow=cast&&!low;m.receiveShadow=true;m.frustumCulled=false;return add(m);};
  const flat=(g,m)=>{const o=new T.Mesh(g,m);o.rotation.x=-Math.PI/2;return o;};
  // 天空與光
  scene.fog=new T.Fog('#c3ebec',75,210);const bg=new T.Color();scene.background=bg;
  const hemi=new T.HemisphereLight('#eefcff','#d2b27c',1.6),sun=new T.DirectionalLight('#fff1cf',2.1);
  if(!low){sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);const c=sun.shadow.camera;c.left=c.bottom=-32;c.right=c.top=32;c.far=170;sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;}
  add(hemi,sun,sun.target);
  const sunB=new T.Mesh(new T.SphereGeometry(6,16,12),new T.MeshBasicMaterial({color:'#fff3b0',fog:false})),mo=moonDisc();add(sunB,mo.s);
  // ---- 島面：一圈一圈的格子，每個三角面一個顏色 ----
  {const NA=low?84:120,NR=low?30:42,V=(i,j)=>{const a=j/NA*Math.PI*2,r=edge(a)*i/NR,x=Math.cos(a)*r,z=Math.sin(a)*r;return[x,land(x,z),z];};
   const pos=[],col=[],c=new T.Color(),c2=new T.Color(),tri=(a,b,d,soil)=>{pos.push(...a,...b,...d);const x=(a[0]+b[0]+d[0])/3,z=(a[2]+b[2]+d[2])/3,e=Math.max(a[1],b[1],d[1])-Math.min(a[1],b[1],d[1]);
     if(soil)c.set(soil);else{c.set('#8cc152').lerp(c2.set('#a5cf62'),.5+.5*Math.sin(x*.33+z*.21));if(Math.sin(x*.24+1.4)+Math.cos(z*.27-.6)>1.35&&e<.2)c.set('#f0d494');if(e>.42)c.set('#a9744a');}
     const k=.95+rnd()*.08;for(let i=0;i<3;i++)col.push(c.r*k,c.g*k,c.b*k);};
   for(let i=0;i<NR;i++)for(let j=0;j<NA;j++){const a=V(i,j),b=V(i,j+1),d=V(i+1,j),e=V(i+1,j+1);if(i)tri(a,b,d);tri(b,e,d);}
   // 島的側面與底部岩石
   const rings=[[0,1],[-.9,1.01],[-5,.93],[-10,.74],[-15.5,.45],[-20,.14]],NB=30,P=(i,j)=>{j%=NB;const a=j/NB*Math.PI*2,w=i>1?1+.07*Math.sin(j*2.3+i*1.7):1,r=edge(a)*rings[i][1]*w,x=Math.cos(a)*r,z=Math.sin(a)*r;return[x,i?rings[i][0]+(i>1?Math.sin(j*1.9+i)*.7:0):land(x,z),z];};
   for(let i=0;i<rings.length-1;i++)for(let j=0;j<NB;j++){const s=i?['#a87048','#97623f','#885638','#7a4d33'][i-1]:'#79b048',a=P(i,j),b=P(i,j+1),d=P(i+1,j),e=P(i+1,j+1);tri(a,b,d,s);tri(b,e,d,s);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));m.receiveShadow=true;add(m);}
  // ---- 中央水池 ----
  const water=new T.MeshPhongMaterial({color:'#2fb4bf',transparent:true,opacity:.88,shininess:90,specular:'#9fe6ea',flatShading:true});
  {const p=cyl(PLAZA,PLAZA+.2,.3,'#e8dcc2',0,-.02,0,36);p.castShadow=false;add(p);const tiles=[[],[]];for(let k=0;k<3;k++){const r=7+k*1.15,n=20+k*5;for(let i=0;i<n;i++){const a=(i+k*.5)/n*6.283;tiles[(i*7+k*3)%4===0?1:0].push([Math.cos(a)*r,.145,Math.sin(a)*r,[1,1,.92*(6.283*r/n)],-a]);}}
   inst(new T.BoxGeometry(1.05,.05,1),'#f6ecd6',tiles[0],false);inst(new T.BoxGeometry(1.05,.05,1),'#efcf8a',tiles[1],false);
   const rim=[];for(let i=0;i<26;i++){const a=i/26*6.283;rim.push([Math.cos(a)*5.25,.45,Math.sin(a)*5.25,1,-a]);}inst(new T.BoxGeometry(.85,.75,1.2),'#efe5cf',rim);
   const g=new T.CircleGeometry(5,low?20:30,0,6.2832),w=flat(g,water);w.position.y=.56;add(w);
   const drops=[];for(let i=0;i<10;i++){const d=new T.Mesh(new T.OctahedronGeometry(.13,0),mm('#dff7f6'));add(d);drops.push(d);}K.anim.push(t=>drops.forEach((d,i)=>{const k=(t*.55+i/10)%1,a=i*2.39;d.position.set(Math.cos(a)*k*1.5,.6+5.2*k*(1-k)*1.4,Math.sin(a)*k*1.5);}));add(cyl(.3,.5,.7,'#efe5cf',0,.6,0,10));}
  // ---- 水道與瀑布 ----
  const fc=document.createElement('canvas');fc.width=64;fc.height=128;{const q=fc.getContext('2d');q.fillStyle='#58c3cf';q.fillRect(0,0,64,128);for(let i=0;i<34;i++){q.fillStyle=['#a9e6ea','#eafafa','#3fb0bf'][i%3];const x=rnd()*62,y=rnd()*128,h=18+rnd()*46;q.fillRect(x,y,2+rnd()*3,h);q.fillRect(x,y-128,2+rnd()*3,h);}}
  const ft=new T.CanvasTexture(fc);ft.colorSpace=T.SRGBColorSpace;ft.wrapS=ft.wrapT=T.RepeatWrapping;ft.repeat.set(1,2);K.anim.push((t,dt)=>{ft.offset.y=(ft.offset.y+dt*.9)%1;});
  const fallM=new T.MeshLambertMaterial({map:ft,transparent:true,opacity:.9,side:T.DoubleSide}),foam=[];
  const fall=(a,w,top=.1)=>{const r=edge(a)+.25,x=Math.cos(a)*r,z=Math.sin(a)*r,g=new T.PlaneGeometry(w,17,1,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=(8.5-p.getY(i))/17;p.setZ(i,Math.sqrt(k)*1.5);p.setX(i,p.getX(i)*(1+k*.35));}g.computeVertexNormals();
    const m=new T.Mesh(g,fallM);m.position.set(x,top-8.5,z);m.rotation.y=Math.PI/2-a;add(m);for(let i=0;i<5;i++)foam.push([x+Math.cos(a)*1.6+(rnd()-.5)*w*1.6,-16.4+rnd(),z+Math.sin(a)*1.6+(rnd()-.5)*w,.8+rnd()]);};
  const curb=[],chan=[];for(const a of[.96,Math.PI-.96,-2.35,-.8]){const e=edge(a)+.3,c=Math.cos(a),s=Math.sin(a);let y0=null;for(let r=PLAZA;r<e;r+=1.1){const x=c*r,z=s*r,y=land(x,z);if(y>.35){y0=null;break;}chan.push([x,y+.09,z,1,-a]);for(const k of[-1,1])curb.push([x-s*k*1.05,y+.12,z+c*k*1.05,1,-a]);y0=y;}if(y0!==null)fall(a,2);}
  inst(new T.BoxGeometry(1.04,.32,.36),'#efe5cf',curb);{const m=inst(new T.BoxGeometry(1.12,.1,1.8),'#2fb4bf',chan,false);m.material=water;}
  // 前方小溪與瀑布，兩旁是石頭
  {const w=flat(new T.CircleGeometry(1.6,9),water);w.position.set(0,.1,31);w.scale.set(1,1.2,1);add(w);const s=box(2.2,.12,5,'#2fb4bf',0,.05,33.5);s.material=water;s.castShadow=false;add(s);fall(Math.PI/2,2.3);const st=[];for(const[x,z,r]of[[-2.1,30.4,.8],[-1.9,32.4,.6],[2.1,31,.7],[1.9,33,.85],[.2,28.9,.6],[-2.2,34.3,.7],[2.4,34.8,.55]]){st.push([x,.15,z,r,r*7]);solids.push({x,z,r:r*.8});}inst(new T.DodecahedronGeometry(1,0),'#b7a893',st);}
  const foamM=inst(new T.IcosahedronGeometry(1,0),'#ffffff',foam,false);foamM.material=new T.MeshLambertMaterial({color:'#ffffff',flatShading:true,transparent:true,opacity:.85});
  // ---- 小路 ----
  {const slab=[],path=(pts,w=1.5)=>{for(let i=1;i<pts.length;i++){const[a,b]=pts[i-1],[c,d]=pts[i],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/1.15)),ang=Math.atan2(c-a,d-b);for(let k=0;k<n;k++){const t=(k+.5)/n,x=lerp(a,c,t),z=lerp(b,d,t),h=.6,y0=land(x-Math.sin(ang)*h,z-Math.cos(ang)*h),y1=land(x+Math.sin(ang)*h,z+Math.cos(ang)*h),y=Math.max(land(x,z),(y0+y1)/2);slab.push([x,y+.02,z,[w*(.9+rnd()*.2),1,1],ang]);}}};
   path([[0,-10],[0,-15]],3);path([[4,-22],[7,-24]]);path([[10,.5],[19.5,-.8],[23.6,-1.4]],1.8);path([[9,4.6],[13.5,8.2],[19,10.4],[23,10.8]]);path([[-10,2],[-14.5,6.5],[-20.5,7.6],[-18.8,1.2],[-23.5,-.4],[-22.6,-5.2],[-27.4,-4.6]],1.4);
   path([[-3.4,10],[-6,18],[-9.4,26],[-10,32]]);path([[3.4,10],[6,18],[9.4,26],[10,32]]);inst(new T.BoxGeometry(1,.14,1),'#ecd9b0',slab,false);
   const st=[];for(let i=0;i<5;i++)st.push([0,.3+i*.44,-10.55-i*.56,1]);inst(new T.BoxGeometry(4.2,.44,.6),'#e6dac0',st);}
  // ---- 觀星塔 ----
  {const g=new T.Group();g.add(cyl(4.1,4.4,1,'#e6dac0',0,.4,0,14),cyl(3.5,3.9,6.6,'#f7f1e2',0,4,0,14),cyl(4,4,.7,'#e0a63a',0,7.5,0,14));const d=new T.Mesh(new T.SphereGeometry(3.7,14,7,0,6.2832,0,1.5708),mm('#2b6d8c'));d.position.y=7.8;d.castShadow=true;g.add(d);
   for(const k of[-.62,.62]){const r=new T.Mesh(new T.TorusGeometry(Math.sqrt(3.78*3.78-k*k),.19,5,14,Math.PI*.62),mm('#e0a63a'));r.position.set(k,7.8,0);r.rotation.y=-Math.PI/2;g.add(r);}
   g.add(box(1.02,.16,2.4,'#123f57',0,10.4,2.1));g.children.at(-1).rotation.x=.98;
   g.add(box(1.7,2.7,.4,'#1f5872',0,1.9,3.7),box(2.1,.35,.5,'#e0a63a',0,3.4,3.72));for(const a of[-.75,.75,2.4,-2.4])g.add(box(.7,1.3,.3,'#1f5872',Math.sin(a)*3.62,5.4,Math.cos(a)*3.62)),g.children.at(-1).rotation.y=a;at(g,TOWER.x,TOWER.z);}
  // 月相觀測台：相機、燈、小蟲
  {const g=new T.Group();g.add(cyl(2.1,2.2,.16,'#e8dcc2',0,.06,0,12));const cm=new T.Group();cm.add(box(.8,.55,.5,'#24333b'),cyl(.2,.23,.6,'#0f7f8c',0,0,.5,10),box(.3,.16,.3,'#24333b',0,.34,0));cm.children[1].rotation.x=Math.PI/2;cm.position.y=1.75;for(let i=0;i<3;i++){const l=cyl(.05,.05,1.75,'#6e4526',Math.cos(i*2.1)*.35,.85,Math.sin(i*2.1)*.35,5);l.rotation.set(Math.sin(i*2.1)*-.35,0,Math.cos(i*2.1)*.35);g.add(l);}g.add(cm);
   K.anim.push((t,dt,pl,s)=>{const x=-Math.sin(s.moon),y=Math.max(.05,Math.cos(s.moon)*.7);cm.rotation.set(0,Math.atan2(x,.5),0);cm.rotateX(-Math.atan2(y,Math.hypot(x,.5)));});
   g.add(cyl(.09,.12,3,'#24506b',1.6,1.5,-.6,7));const lm=new T.MeshBasicMaterial({color:'#ffe27a'}),lamp=new T.Mesh(new T.SphereGeometry(.38,8,6),lm),halo=new T.Mesh(new T.SphereGeometry(1.1,12,8),new T.MeshBasicMaterial({color:'#ffe27a',transparent:true,opacity:.2,depthWrite:false}));lamp.position.set(1.6,3.2,-.6);halo.position.copy(lamp.position);g.add(lamp,halo);
   const bugs=[];for(let i=0;i<6;i++){const b=new T.Mesh(new T.TetrahedronGeometry(.1),new T.MeshBasicMaterial({color:'#6b4a2a'}));g.add(b);bugs.push(b);}
   K.anim.push((t,dt,pl,s)=>{const n=Math.cos(s.sun)<.1;halo.visible=n;lm.color.set(n?'#ffe27a':'#d8d3bd');bugs.forEach((b,i)=>{b.visible=n;const a=t*(1.6+i*.23)+i*1.1;b.position.set(1.6+Math.cos(a)*(.7+i*.09),3.2+Math.sin(a*1.7+i)*.45,-.6+Math.sin(a)*(.7+i*.09));});});at(g,8,-26.8);solids.push({x:8,z:-26.8,r:.6},{x:9.6,z:-27.4,r:.3});}
  // 日晷：直立竿子，竿影和太陽方向相反
  {const g=new T.Group();g.add(cyl(4.6,4.7,.14,'#e8dcc2',0,.03,0,30),cyl(3.9,3.9,.05,'#f6ecd6',0,.115,0,30));for(let i=0;i<12;i++){const a=i/12*6.283,m=box(i%3?.1:.2,.03,i%3?.5:.8,'#b79f77',Math.sin(a)*3.4,.15,Math.cos(a)*3.4);m.rotation.y=a;m.castShadow=false;g.add(m);}const rod=cyl(.13,.13,3.2,'#7f6a58',0,1.6,0,10);rod.castShadow=false;g.add(rod);
   const sh=new T.Mesh(new T.BoxGeometry(.24,.02,1).translate(0,0,.5),new T.MeshBasicMaterial({color:'#4b5a5e',transparent:true,opacity:.62}));sh.position.y=.18;g.add(sh);
   K.anim.push((t,dt,pl,s)=>{const c=Math.cos(s.sun);sh.visible=c>.06;if(!sh.visible)return;const d=sunDir(s.sun),hz=Math.hypot(d[0],d[2]);sh.scale.z=Math.min(3.8,3.2*hz/d[1]);sh.rotation.y=Math.atan2(-d[0],-d[2]);});at(g,DIAL.x,DIAL.z);
   // 樹幹長椅與年輪
   const b=new T.Group(),lg=cyl(.55,.55,3,'#8a5a35',0,.55,0,12);lg.rotation.z=Math.PI/2;b.add(lg);const rc=document.createElement('canvas');rc.width=rc.height=128;const q=rc.getContext('2d');q.fillStyle='#e8c58f';q.fillRect(0,0,128,128);q.strokeStyle='#9a6a3c';[10,17,27,33,44,51,60].forEach((r,i)=>{q.lineWidth=i%2?3:2;q.beginPath();q.arc(64,64,r,0,7);q.stroke();});const rt=new T.CanvasTexture(rc);rt.colorSpace=T.SRGBColorSpace;
   for(const k of[-1,1]){const f=new T.Mesh(new T.CircleGeometry(.54,16),new T.MeshLambertMaterial({map:rt}));f.position.set(k*1.51,.55,0);f.rotation.y=k*Math.PI/2;b.add(f);}b.rotation.y=.9;at(b,-6.6,-18.6);solids.push({x:-6.6,z:-18.6,r:1.2});}
  // ---- 稜鏡塔 ----
  const PY=15.2;{const g=new T.Group();g.add(cyl(4.3,4.6,.5,'#e6dac0',0,.12,0,12),cyl(2.7,2.9,1.4,'#1f6f86',0,.9,0,8),cyl(2,2.6,8.4,'#f7f1e2',0,5.6,0,8),cyl(2.6,2,.9,'#1f6f86',0,10.1,0,8),cyl(2.6,2.6,.5,'#1f6f86',0,10.7,0,8));for(let i=0;i<8;i++){const a=i/8*6.283;g.add(box(.45,.7,.45,'#e0a63a',Math.cos(a)*2.35,11.2,Math.sin(a)*2.35));}
   const dr=new T.Group();dr.add(box(1.5,2.4,.4,'#1f5872',0,1.5,2.75),box(1.9,.35,.5,'#e0a63a',0,2.8,2.75));dr.rotation.y=-Math.PI/2;g.add(dr);for(const y of[5,7.6])g.add(box(.3,1.2,.6,'#1f5872',-2.42+(y-5)*.08,y,0));
   const pr=new T.Mesh(new T.CylinderGeometry(2.1,2.1,3.4,3,1),new T.MeshPhongMaterial({color:'#dff6ff',transparent:true,opacity:.5,shininess:140,specular:'#ffffff',flatShading:true,side:T.DoubleSide,depthWrite:false}));pr.rotation.set(-Math.PI/2,0,0);const pg=new T.Group();pg.add(pr);const ed=new T.LineSegments(new T.EdgesGeometry(pr.geometry),new T.LineBasicMaterial({color:'#ffffff'}));ed.rotation.copy(pr.rotation);pg.add(ed);pg.position.y=PY-1.5-.4;g.add(pg);at(g,PRISM.x,PRISM.z);}
  // 陽光入射與七色光：紅光偏折最少（離塔最遠），紫光偏折最多
  {const O=[PRISM.x-.6,PY,PRISM.z],cs=['#ff4b3e','#ff9a2e','#ffe14a','#45c45a','#35a7e8','#3f5bd0','#8a4fd0'],ms=[];const face=(p,c,o)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();const m=new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:T.DoubleSide,depthWrite:false,fog:false});m.userData.o=o;ms.push(m);const q=new T.Mesh(g,m);q.renderOrder=2;return add(q);};
   cs.forEach((c,i)=>{const x0=10.6+i*1.1,x1=x0+1.1,y=x=>ground(x,3)+.2,z0=.4,z1=5.6;face([...O,x0,y(x0),3,x1,y(x1),3],c,.3);face([x0,y(x0),z0,x0,y(x0),z1,x1,y(x1),z0,x1,y(x1),z0,x0,y(x0),z1,x1,y(x1),z1],c,.62);});
   const e=[PRISM.x+44,PY+15,PRISM.z-3];face([O[0]+1,PY-.5,O[2],O[0]+1,PY+.6,O[2],e[0],e[1]+4,e[2],O[0]+1,PY-.5,O[2],e[0],e[1]+4,e[2],e[0],e[1]-4,e[2]],'#fff6cf',.3);
   K.anim.push((t,dt,pl,s)=>{const k=smooth(0,.35,Math.cos(s.sun));ms.forEach(m=>{m.opacity=m.userData.o*k*(1+.08*Math.sin(t*1.5));m.visible=k>.02;});});
   const pot=new T.Group();pot.add(cyl(.55,.4,.7,'#d5482f',0,.35,0,9));for(let i=0;i<6;i++){const l=box(.16,.06,.95,'#4fae4a',0,1,0);l.geometry.translate(0,0,.45);l.rotation.set(-.7,i*1.05,0,'YXZ');pot.add(l);}pot.add(cyl(.06,.06,.7,'#3c8a3c',0,.9,0,5));at(pot,13.9,2.6);solids.push({x:13.9,z:2.6,r:.55});}
  // ---- 鏡子長廊 ----
  const reflect=[];{const Z=15.6,gc=document.createElement('canvas');gc.width=gc.height=64;const gq=gc.getContext('2d'),gg=gq.createLinearGradient(0,0,64,64);[[0,'#bfe6ee'],[.42,'#d9f3f6'],[.5,'#ffffff'],[.6,'#d2f0f4'],[1,'#a8d8e3']].forEach(q=>gg.addColorStop(...q));gq.fillStyle=gg;gq.fillRect(0,0,64,64);const gt=new T.CanvasTexture(gc);gt.colorSpace=T.SRGBColorSpace;const glass=new T.MeshBasicMaterial({map:gt});K.anim.push((t,dt,pl,s)=>glass.color.setScalar(lerp(.55,1,smooth(-.18,.3,Math.cos(s.sun)))));[[19.2,'平面鏡',1],[23,'凹面鏡',2],[26.8,'凸面鏡',3]].forEach(([x,n,k])=>{const y=ground(x,Z),g=new T.Group();g.add(box(3,3.9,.3,'#1f6f86',0,1.95,.22),box(3.3,.35,.6,'#e0a63a',0,4,.1),box(3.3,.3,.8,'#e6dac0',0,.15,.1));
     const pg=new T.PlaneGeometry(2.6,3.3,k===1?1:12,1),p=pg.attributes.position;if(k>1)for(let i=0;i<p.count;i++){const q=p.getX(i)/1.3;p.setZ(i,(k===2?-1:1)*.22*(1-q*q)+(k===2?.22:0));}pg.computeVertexNormals();const gl=new T.Mesh(pg,glass);gl.rotation.y=Math.PI;gl.position.set(0,2.05,.04);g.add(gl);const l=tag(n);l.scale.multiplyScalar(.52);l.position.y=4.75;g.add(l);g.position.set(x,y,Z);add(g);reflect.push({x,y,z:Z,k});for(const d of[-1.1,0,1.1])solids.push({x:x+d,z:Z+.1,r:.55});});
   const tb=new T.Group();tb.add(box(2,.14,1.1,'#b98350',0,1.05,0));for(const x of[-.85,.85])for(const z of[-.4,.4])tb.add(box(.13,1,.13,'#8a5a35',x,.5,z));const tu=cyl(.12,.15,.75,'#24506b',0,1.85,.02,8);tu.rotation.x=.42;tb.add(box(.62,.12,.6,'#24506b',0,1.18,0),box(.14,.95,.16,'#e6edf2',0,1.62,-.24),box(.48,.07,.42,'#e6edf2',0,1.44,.06),tu);tb.rotation.y=-.6;at(tb,28.8,10.6);solids.push({x:28.8,z:10.6,r:1});}
  // 鏡中影像：平面鏡同大、凸面鏡縮小；凹面鏡近看放大、遠看倒立縮小
  let me=[];K.setHero=make=>{me.forEach(o=>scene.remove(o));me=reflect.map(()=>{const h=make();h.traverse(o=>o.castShadow=false);h.visible=false;add(h);return h;});};
  K.anim.push((t,dt,pl)=>me.forEach((h,i)=>{const r=reflect[i],dx=pl?pl.x-r.x:99,d=pl?r.z-pl.z:99;h.visible=Math.abs(dx)<1.6&&d>.4&&d<6.5;if(!h.visible)return;const inv=r.k===2&&d>2.9,s=r.k===1?1:r.k===3?.55:inv?.6:1.25;h.scale.set(s,inv?-s:s,.02);h.position.set(r.x+clamp(dx*(inv?-.5:.6),-.7,.7),r.y+(inv?2.9:r.k===3?.95:.45),r.z-(r.k===3?.24:.03));h.rotation.y=Math.PI;h.userData.pose(t,pl.v||0,false);}));
  // ---- 懸崖花園 ----
  const vine=[],leaf=[];const pergola=(cx,cz,rot)=>{const g=new T.Group(),y=ground(cx,cz);for(const x of[-2,2])for(const z of[-1.5,1.5])g.add(box(.32,3.3,.32,'#9a6238',x,1.65,z));for(const z of[-1.5,1.5])g.add(box(5,.28,.28,'#a96f42',0,3.35,z));for(let i=0;i<6;i++)g.add(box(.22,.22,4.2,'#b57c4b',-2.1+i*.84,3.6,0));g.position.set(cx,y,cz);g.rotation.y=rot;add(g);
    const c=Math.cos(rot),s=Math.sin(rot);for(const x of[-2,2])for(const z of[-1.5,1.5]){solids.push({x:cx+x*c+z*s,z:cz-x*s+z*c,r:.25});for(let k=0;k<22;k++){const a=k*.62+x,u=x+Math.cos(a)*.27,v=z+Math.sin(a)*.27,q=[cx+u*c+v*s,y+.12+k*.155,cz-u*s+v*c];vine.push([...q,1,-a-rot+.0,.42]);if(k%2)leaf.push([cx+(x+Math.cos(a)*.42)*c+(z+Math.sin(a)*.42)*s,q[1],cz-(x+Math.cos(a)*.42)*s+(z+Math.sin(a)*.42)*c,.8+rnd()*.5,a]);}}
    for(let k=0;k<26;k++){const u=(rnd()-.5)*4.6,v=(rnd()-.5)*3.6;leaf.push([cx+u*c+v*s,y+3.78,cz-u*s+v*c,1+rnd()*.7,rnd()*6]);}};
  pergola(-25.5,5,.35);pergola(-20.4,-7.4,-.5);inst(new T.BoxGeometry(.09,.09,.24),'#3f8f3e',vine,false);inst(new T.IcosahedronGeometry(.2,0).scale(1,.4,1),'#5fb84a',leaf,false);
  const crowns=[],balls=[];const bigTree=(x,z,h,s)=>{const y=ground(x,z),t=cyl(.4*s,.72*s,h,'#8a5a35',x,y+h/2,z,7);add(t);for(const[a,b,c,r]of[[0,.9,0,2.5],[-1.6,-.1,.5,1.7],[1.7,0,-.2,1.8],[.2,-.2,1.5,1.6],[.1,.1,-1.6,1.5]])crowns.push([x+a*s,y+h+b*s,z+c*s,r*s,a*3+b]);};
  bigTree(TREE.x,TREE.z,4.6,1.35);const orange=[[-17.4,8.6],[-29.4,9.2]];orange.forEach(([x,z])=>{bigTree(x,z,1.7,.55);solids.push({x,z,r:.5});const y=ground(x,z);for(let k=0;k<9;k++){const a=k*2.4;balls.push([x+Math.cos(a)*1.32,y+1.5+(k%4)*.45,z+Math.sin(a)*1.32,1]);}});inst(new T.IcosahedronGeometry(1,1),'#7fbf4d',crowns);inst(new T.IcosahedronGeometry(.17,0),'#ff9a2e',balls,false);
  // 掉落的果實、背包與鼓起的洋芋片
  {const f=[[.9,1.9],[1.7,1.1],[2.2,2.4]].map(([a,b])=>[TREE.x+a,ground(TREE.x+a,TREE.z+b)+.16,TREE.z+b,1]);inst(new T.IcosahedronGeometry(.18,0),'#d5482f',f,false);const fr=new T.Mesh(new T.IcosahedronGeometry(.18,0),mm('#d5482f'));add(fr);const fx=TREE.x+2.3,fz=TREE.z+.6,fy=ground(fx,fz)+.16;K.anim.push(t=>{const k=t%5,h=5.2;fr.position.set(fx,Math.max(fy,fy+h-4.9*Math.max(0,k-1.4)**2*2),fz);});
   const b=new T.Group();b.add(box(.8,.95,.5,'#0f7f8c',0,.48,0),box(.55,.4,.16,'#ffcf33',0,.35,.32));const c=new T.Mesh(new T.SphereGeometry(.42,10,8),mm('#d5482f'));c.scale.set(.85,1.05,.6);c.position.set(.85,.5,.15);const c2=box(.5,.16,.02,'#ffcf33',.85,.52,.41);b.add(c,c2,box(.62,.07,.06,'#d5482f',.85,.97,.15));b.rotation.y=.9;at(b,-31.6,-4.8);solids.push({x:-31.6,z:-4.8,r:.6});}
  // 花、草、灌木、柏樹
  {const fl=[[],[]],gr=[],bu=[],cy=[];const free=(x,z,m=1)=>Math.hypot(x,z)>PLAZA+1&&Math.hypot(x,z)<33&&!solids.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+m);for(const[x,z,k]of[[-18,-2.4,0],[-22.5,10.6,1],[-31.5,2,0],[-26,-11,1],[-13.4,-1.5,1],[-33,-2.4,1]])for(let i=0;i<11;i++){const a=rnd()*6.28,r=rnd()*1.5,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(ground(X,Z)>VOID)fl[k].push([X,ground(X,Z)+.38,Z,.7+rnd()*.5]);}
   for(let i=0;i<150;i++){const a=rnd()*6.28,r=11+rnd()*22,x=Math.cos(a)*r,z=Math.sin(a)*r;if(free(x,z,.3)&&Math.hypot(x-DIAL.x,z-DIAL.z)>5&&Math.hypot(x-8,z+26.8)>2.6)gr.push([x,land(x,z)+.2,z,.7+rnd()*.7,rnd()*3]);}
   for(const[x,z,r]of[[-14,-9,1],[14,-14,.9],[31,5,.9],[21,-10,1],[-5.4,-28,1],[-18,14,1],[16,15,.7],[-12,25,.9],[14.5,26.5,.8],[4,-34,.8]]){bu.push([x,land(x,z)+r*.45,z,r,x]);solids.push({x,z,r:r*.75});}
   for(const[x,z,s]of[[6,-33,1],[-9.4,-27,.9],[31.4,-7,1],[23,-8.6,.85],[33,2,.8],[-7,-32.4,.8]]){cy.push([x,land(x,z)+2.2*s,z,s]);solids.push({x,z,r:.5});}
   for(const k of[0,1]){inst(new T.ConeGeometry(.24,.32,5).rotateX(Math.PI),k?'#ffcf33':'#e4573d',fl[k],false);}inst(new T.CylinderGeometry(.03,.03,.4,4),'#4c9440',fl.flat().map(q=>[q[0],q[1]-.25,q[2],1]),false);inst(new T.ConeGeometry(.13,.5,3),'#6fb040',gr,false);inst(new T.IcosahedronGeometry(1,1).scale(1,.75,1),'#63a946',bu);inst(new T.SphereGeometry(1,7,6).scale(.85,2.2,.85),'#4f9a48',cy);}
  // ---- 岩柱：水平岩層 ----
  {const cs=['#c98a55','#a9683f','#dcae72','#b97847','#e2bd84','#9d5f3b'];PIL.forEach((p,i)=>{let y=-.12;for(let k=0;k<13;k++){const h=[1.5,.7,1.9,1.1,2.1,.9][(k+i)%6],r=p.r*(k<2?1:.86+.12*Math.sin(k*1.3+i*2)+k*.022);const c=cyl(r,r*(1+.03*Math.sin(k*2+i)),h,k?cs[(k+i)%6]:'#a9744a',p.x,y-h/2,p.z,11);c.rotation.y=i;add(c);y-=h;}const top=cyl(p.r,p.r,.3,'#8cc152',p.x,-.15,p.z,11);top.rotation.y=i;add(top);const s=cyl(p.r*.62,p.r*.62,.06,'#f0d494',p.x,.01,p.z,8);s.castShadow=false;add(s);});
   // 石壁、礫石與石階
   const wx=-16.4,wz=46.6,peb=[];for(let k=0;k<6;k++){const r=2-k*.13,b=cyl(r,r+.05,.8,cs[(k*5+2)%6],wx,.4+k*.8,wz,9);b.rotation.y=.4;add(b);if(k===1||k===3)for(let i=0;i<14;i++){const a=-2.6+i*.33;peb.push([wx+Math.cos(a)*(r-.02),.4+k*.8+(rnd()-.5)*.4,wz+Math.sin(a)*(r-.02),.7+rnd()*.7]);}}inst(new T.IcosahedronGeometry(.2,1),'#efe5d2',peb);solids.push({x:wx,z:wz,r:1.9});
   [[-12.6,46.2,.42],[-13.3,47.3,.84],[-14.1,48,1.26]].forEach(([x,z,y])=>{const c=cyl(.95,1,y,'#cbbfa6',x,y/2,z,8);add(c);steps.push({x,z,r:.95,y});});}
  // ---- 木吊橋 ----
  {const pk=[],po=[],hg=[];BR.forEach(q=>{const[a,b,c,d]=q.b,ang=Math.atan2(c-a,d-b),n=Math.round(q.l/.42),nx=Math.cos(ang),nz=-Math.sin(ang),P=t=>[lerp(a,c,t),sagY(q,t),lerp(b,d,t)];for(let i=0;i<=n;i++){const t=i/n,p=P(t);pk.push([p[0],p[1]-.07,p[2],1,ang]);}
     for(const s of[-1,1]){for(const t of[0,1]){const p=P(t);po.push([p[0]+nx*s*.98,p[1]+.55,p[2]+nz*s*.98]);solids.push({x:p[0]+nx*s*1.35,z:p[2]+nz*s*1.35,r:.1});}const pts=[];for(let i=0;i<=8;i++){const p=P(i/8);pts.push(new T.Vector3(p[0]+nx*s*.98,p[1]+1.05,p[2]+nz*s*.98));if(i&&i<8)hg.push([p[0]+nx*s*.98,p[1]+.5,p[2]+nz*s*.98]);}add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),10,.05,4),mm('#c79a63')));}});
   inst(new T.BoxGeometry(1.95,.12,.34),'#b98350',pk);inst(new T.CylinderGeometry(.14,.16,1.5,6),'#6e4526',po);inst(new T.CylinderGeometry(.03,.03,1.1,4),'#c79a63',hg,false);}
  // ---- 雲海 ----
  {const cl=[[],[]];for(let i=0;i<(low?90:130);i++){const a=rnd()*6.28,r=48+Math.sqrt(rnd())*85,s=5+rnd()*9;cl[i%2].push([Math.cos(a)*r,-15-rnd()*4+(r>85?rnd()*7:0),Math.sin(a)*r,[s*1.35,s*.75,s],rnd()*6]);}for(let i=0;i<34;i++){const a=i/34*6.28,r=26+rnd()*24;cl[i%2].push([Math.cos(a)*r,-20.5-rnd()*2,Math.sin(a)*r,[7,3.6,6],rnd()*6]);}
   const g=new T.IcosahedronGeometry(1,1),ms=cl.map((l,i)=>{const m=inst(g,'#ffffff',l,false);m.receiveShadow=false;m.material=new T.MeshLambertMaterial({color:i?'#ffffff':'#f1f8fb',flatShading:true,emissive:'#8fb4c4',emissiveIntensity:.25});return m;});K.anim.push(t=>ms.forEach((m,i)=>m.position.y=Math.sin(t*.25+i*2)*.5));K.cloudM=ms.map(m=>m.material);
   const f=flat(new T.CircleGeometry(230,40),new T.MeshLambertMaterial({color:'#f4fbfc',emissive:'#8fb4c4',emissiveIntensity:.25}));f.position.y=-20;add(f);K.cloudM.push(f.material);}
  // ---- 回海岸的光柱、地點名稱、任務標記 ----
  {const G=lightGate(),l=tag('回海岸');l.position.y=3.9;l.scale.multiplyScalar(.8);G.g.scale.setScalar(.8);G.g.add(l);at(G.g,SKY.back.x,SKY.back.z);K.anim.push(G.tick);}
  for(const k in SKY_PLACES){const p=SKY_PLACES[k],l=tag(p.name);l.scale.multiplyScalar(1.7);l.position.set(p.x,p.y,p.z);l.userData.far=1;add(l);}
  for(const k in SKY_POINTS){const p=SKY_POINTS[k],g=new T.Group(),d=bang(),l=tag(p.name);l.position.y=1.9;g.add(d,l);g.position.set(p.x,ground(p.x,p.z)+3.3,p.z);add(g);K.marks[k]=g;g.userData.d=d;K.anim.push(t=>{d.rotation.y=t*2;d.position.y=Math.abs(Math.sin(t*2.4+p.x))*.35-.1;});}
  K.setMark=(k,on)=>K.marks[k].userData.d.visible=on;K.setBeacon=beacon(add,K.anim,ground);
  // ---- 每格更新 ----
  const dayC=new T.Color('#a9e0e4'),nightC=new T.Color('#23486f'),duskC=new T.Color('#ffc09a'),v=new T.Vector3();
  const sunDir=a=>[-Math.sin(a)*150,Math.cos(a)*110,70]; // 東方在 +x；中午太陽在南方（+z）
  K.fade=cam=>own.forEach(l=>{const d=l.getWorldPosition(v).distanceTo(cam.position);l.material.opacity=l.userData.far?smooth(20,28,d):smooth(4.5,8,d)*(1-smooth(26,34,d));l.visible=l.material.opacity>.02;});
  K.update=(t,dt,pl)=>{clock.t+=dt*4/1440;const s=K.sky=sky(),el=Math.cos(s.sun),day=smooth(-.18,.3,el);bg.copy(nightC).lerp(dayC,day).lerp(duskC,.5*Math.max(0,1-Math.abs(el)/.28));scene.fog.color.copy(bg);
    hemi.intensity=lerp(1.15,1.75,day);sun.intensity=lerp(.6,2.1,day);sun.color.set(day>.5?'#fff1cf':'#bcd6ff');K.cloudM.forEach(m=>m.emissiveIntensity=lerp(.06,.3,day));
    const px=pl?pl.x:0,pz=pl?pl.z:0,d=sunDir(s.sun);sunB.position.set(px+d[0],d[1],pz+d[2]);sunB.visible=el>-.12;mo.s.position.set(px-Math.sin(s.moon)*145,Math.cos(s.moon)*105,pz+75);mo.s.visible=Math.cos(s.moon)>-.05;mo.s.material.opacity=lerp(1,.75,day);mo.draw(s.age);
    const q=sunDir(day>.3?clamp(s.sun,-1.15,1.15):-.5);v.set(...q).setLength(80);sun.position.set(px+v.x,v.y,pz+v.z);sun.target.position.set(px,0,pz);
    for(const f of K.anim)f(t,dt,pl,s);};
  // 從南方高處拍一張全景，當作地圖底圖
  K.snapshot=(renderer,w,h)=>{const cam=new T.OrthographicCamera(-62,62,62*h/w,-62*h/w,1,400);cam.position.set(0,95,105);cam.lookAt(0,-2,7);cam.updateMatrixWorld();const keep=clock.t,hide=[...own,...Object.values(K.marks),sunB,mo.s];clock.t=7+10.5/24;K.update(0,0,null);const vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);
    const fg=[scene.fog.near,scene.fog.far];scene.fog.near=900;scene.fog.far=1000;renderer.setPixelRatio(1);renderer.setSize(w,h,false);renderer.render(scene,cam);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(renderer.domElement,0,0,w,h);hide.forEach((o,i)=>o.visible=vis[i]);[scene.fog.near,scene.fog.far]=fg;clock.t=keep;
    const u=new T.Vector3();return{img:c,at:(x,z,y=Math.max(0,ground(x,z)))=>{u.set(x,y,z).project(cam);return[(u.x+1)/2,(1-u.y)/2];}};};
  return K;
}
window.SkyCity={build,ground,solids,VOID};
})();
