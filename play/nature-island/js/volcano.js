// 火山島：海上的火山、溫泉谷、斷層峭壁、岩石營地（造型依 volcano/concept/overview.webp，科學細節依單元對照表）
(function(){
if(!window.THREE)return;
const T=THREE,{clamp,lerp,sky,clock}=World,{mm,box,cyl,label,labels,bang,moonDisc,beacon,smooth}=World.kit;
let seed=23;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const VOID=-999,SEA=-1.15,PLAZA=9,V={x:0,z:-31,R:16,top:3,H:15.5},DECK={x:0,z:-14.2,r:3.3,h:1.5},SPA={x:-26,z:-7},WALL={x:32,z:-8,rot:-.93},LOFT={x:23,z:11.5};
// ---- 地形：中間是平地，邊緣慢慢降到海裡 ----
const edge=a=>38+Math.sin(3*a+1)+.8*Math.sin(7*a+2)+9*Math.pow(Math.max(0,-Math.sin(a)),1.5);
const hill=(x,z,cx,cz,r0,r1,h)=>h*smooth(r1,r0,Math.hypot(x-cx,z-cz));
function land(x,z){const r=Math.hypot(x,z),e=edge(Math.atan2(z,x)),k=r/e;return hill(x,z,SPA.x,SPA.z,7.6,10,1.5)+hill(x,z,LOFT.x+1.5,LOFT.z,5.6,7.6,.7)-1.25*smooth(.85,1,k)-5*smooth(1,1.3,k);}
// 火山錐：外坡越上面越陡，火口往下凹
const ridge=a=>1+.05*Math.sin(a*5+.6)+.035*Math.sin(a*9+2);
function cone(x,z){const dx=x-V.x,dz=z-V.z,d=Math.hypot(dx,dz)/ridge(Math.atan2(dz,dx));if(d>=V.R)return 0;if(d<V.top)return V.H-1.7*smooth(V.top,V.top-1.2,d);return V.H*Math.pow((V.R-d)/(V.R-V.top),1.32);}
const ramps=[{x:12.2,z:20.5,w:1.25,l:5.4,h:1.7}]; // 營地的斜坡：往 -z 方向升高
function ground(x,z){
  const dk=Math.hypot(x-DECK.x,z-DECK.z);if(dk<DECK.r-.25)return DECK.h;
  if(Math.abs(x)<1.5&&z>=DECK.z+DECK.r-.6&&z<DECK.z+DECK.r+2.3)return Math.max(.02,DECK.h*(1-(z-DECK.z-DECK.r+.3)/2.6)); // 觀察平台的階梯
  if(Math.hypot(x-V.x,z-V.z)<V.R+2.1)return VOID;
  const r=Math.hypot(x,z),h=land(x,z);if(h<SEA+.12)return VOID;
  return r<PLAZA?.14:h;
}
const floor=(x,z)=>Math.max(land(x,z)+cone(x,z),SEA); // 鏡頭用：不會鑽進山裡或海裡
const solids=[];
const colored=(pos,col,mat)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return new T.Mesh(g,mat||new T.MeshLambertMaterial({vertexColors:true}));};
function balloon(low){const g=new T.Group(),n=16,prof=[[.55,3.4],[1.5,4.7],[2.35,6.3],[2.6,7.6],[2.3,8.9],[1.5,9.9],[.5,10.35],[0,10.4]],pos=[],col=[],cs=['#d5482f','#fffdf3','#ffcf33','#fffdf3'].map(c=>new T.Color(c)),teal=new T.Color('#0f7f8c');
    for(let i=0;i<prof.length-1;i++)for(let j=0;j<n;j++){const q=(k,m)=>{const a=m/n*6.2832;return[Math.cos(a)*prof[k][0],prof[k][1],Math.sin(a)*prof[k][0]];},a=q(i,j),b=q(i,j+1),d=q(i+1,j),e=q(i+1,j+1),c=i?cs[(j>>1)%4]:teal;pos.push(...a,...d,...b,...b,...d,...e);for(let k=0;k<6;k++)col.push(c.r,c.g,c.b);}
    const m=colored(pos,col);m.material.side=T.DoubleSide;m.castShadow=!low;g.add(m);g.add(box(1.5,1,1.5,'#b98350',0,.55,0),box(1.62,.16,1.62,'#8a5a35',0,1.08,0),box(1.2,.05,1.2,'#5d3c24',0,1.1,0),cyl(.16,.22,.34,'#5c6b69',0,2.55,0,8),box(1.1,.07,.07,'#5c6b69',0,2.4,0),box(.07,.07,1.1,'#5c6b69',0,2.4,0));
    for(const x of[-.55,.55])for(const z of[-.55,.55])g.add(cyl(.035,.035,2.4,'#6e4526',x,2.3,z,5));const fl=new T.Mesh(new T.ConeGeometry(.16,.55,7),new T.MeshBasicMaterial({color:'#ffb02e'}));fl.position.y=3;g.add(fl);g.userData.fl=fl;return g;}

function build(scene,low){
  const K={scene,anim:[],marks:{}},own=[];solids.length=0;
  const add=(...a)=>{a.forEach(o=>scene.add(o));return a[0];},at=(o,x,z,dy=0)=>{o.position.set(x,land(x,z)+dy,z);return add(o);};
  const tag=(...a)=>{const l=label(...a);labels.pop();own.push(l);return l;};K.tag=tag;
  const block=(x,z,r)=>solids.push({x,z,r});
  const inst=(g,color,list,cast=true)=>{const m=new T.InstancedMesh(g,typeof color==='string'?mm(color):color,list.length),o=new T.Object3D();list.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);const s=a[3]??1;Array.isArray(s)?o.scale.set(...s):o.scale.setScalar(s);o.rotation.set(a[5]||0,a[4]||0,a[6]||0);o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.castShadow=cast&&!low;m.receiveShadow=true;m.frustumCulled=false;return add(m);};
  const flat=(g,m)=>{const o=new T.Mesh(g,m);o.rotation.x=-Math.PI/2;return o;};
  const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;};
  // 天空與光
  scene.fog=new T.Fog('#c3ebec',85,240);const bg=new T.Color();scene.background=bg;
  const hemi=new T.HemisphereLight('#eefcff','#d2b27c',1.6),sun=new T.DirectionalLight('#fff1cf',2.1);
  if(!low){sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);const c=sun.shadow.camera;c.left=c.bottom=-32;c.right=c.top=32;c.far=170;sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;}
  add(hemi,sun,sun.target);
  const sunB=new T.Mesh(new T.SphereGeometry(6,16,12),new T.MeshBasicMaterial({color:'#fff3b0',fog:false})),mo=moonDisc();add(sunB,mo.s);
  // ---- 海 ----
  {const g=new T.CircleGeometry(240,48),sea=flat(g,new T.MeshPhongMaterial({color:'#2ba6b3',shininess:60,specular:'#7fd0d6'}));sea.position.y=SEA;add(sea);
   const ring=(k,o)=>{const p=[],n=90;for(let i=0;i<n;i++)for(const[j,q]of[[i,0],[i+1,0],[i,1],[i,1],[i+1,0],[i+1,1]]){const a=j/n*6.2832,r=edge(a)*k+q*(1.1+.5*Math.sin(j*.9));p.push(Math.cos(a)*r,0,Math.sin(a)*r);}const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(p,3));const m=new T.Mesh(b,new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:o,side:T.DoubleSide,depthWrite:false}));m.position.y=SEA+.05;return add(m);};
   const f1=ring(.995,.6),f2=ring(1.045,.35);K.anim.push(t=>{f1.scale.setScalar(1+.008*Math.sin(t*.9));f2.scale.setScalar(1+.012*Math.sin(t*.9-1));f2.material.opacity=.28+.12*Math.sin(t*.9);});}
  // ---- 島面 ----
  {const NA=low?88:124,NR=low?32:44,P=(i,j)=>{const a=j/NA*Math.PI*2,r=edge(a)*1.28*i/NR,x=Math.cos(a)*r,z=Math.sin(a)*r;return[x,land(x,z),z];};
   const pos=[],col=[],c=new T.Color(),c2=new T.Color(),tri=(a,b,d)=>{pos.push(...a,...b,...d);const x=(a[0]+b[0]+d[0])/3,z=(a[2]+b[2]+d[2])/3,y=(a[1]+b[1]+d[1])/3,e=Math.max(a[1],b[1],d[1])-Math.min(a[1],b[1],d[1]),k=Math.hypot(x,z)/edge(Math.atan2(z,x)),dv=Math.hypot(x-V.x,z-V.z);
     c.set('#8cc152').lerp(c2.set('#a5cf62'),.5+.5*Math.sin(x*.33+z*.21));
     if(z>17+1.5*Math.sin(x*.4)&&Math.abs(x)<19||Math.hypot(x-LOFT.x,z-LOFT.z)<7.6||Math.hypot(x-SPA.x,z-SPA.z)<8.6||k>.87)c.set('#f0d494');
     if(dv<V.R+1.6)c.set('#5b5152');else if(dv<V.R+2.6)c.set('#8b8468');if(y<SEA+.5&&k>.9)c.set('#d9b878');if(e>.42&&k<.85)c.set('#b97f50');
     const q=.95+rnd()*.08;for(let i=0;i<3;i++)col.push(c.r*q,c.g*q,c.b*q);};
   for(let i=0;i<NR;i++)for(let j=0;j<NA;j++){const a=P(i,j),b=P(i,j+1),d=P(i+1,j),e=P(i+1,j+1);if(i)tri(a,b,d);tri(b,e,d);}
   const m=colored(pos,col);m.receiveShadow=true;add(m);}
  // ---- 火山錐 ----
  {const NA=low?34:46,rs=[17.5,15.6,13.6,11.6,9.7,7.8,6,4.4,3.3,2.7,1.9,0],pos=[],col=[],c=new T.Color(),P=(i,j)=>{j%=NA;const a=j/NA*6.2832,q=(i<8?(Math.sin(j*3.7+i*2.1)*.42):0),r=(rs[i]+q)*ridge(a),x=V.x+Math.cos(a)*r,z=V.z+Math.sin(a)*r;return[x,i?cone(x,z):-.3,z];};
   for(let i=0;i<rs.length-1;i++)for(let j=0;j<NA;j++){const a=P(i,j),b=P(i,j+1),d=P(i+1,j),e=P(i+1,j+1);[[a,b,d],[b,e,d]].forEach((t,n)=>{pos.push(...t.flat());c.set(i>7?'#7a3a2c':['#4c4446','#574d4d','#443d40'][(j*2+i+n)%3]);const q=.93+rnd()*.14;for(let k=0;k<3;k++)col.push(c.r*q,c.g*q,c.b*q);});}
   const m=colored(pos,col);m.material.side=T.DoubleSide;m.castShadow=!low;m.receiveShadow=true;add(m);}
  // ---- 熔岩：越靠近火口越亮，流得越遠越暗，表面結成黑殼 ----
  const crust=canvas(64,128,q=>{q.fillStyle='#fff';q.fillRect(0,0,64,128);for(let i=0;i<30;i++){const x=rnd()*64,y=rnd()*128,w=5+rnd()*13,h=4+rnd()*10;q.fillStyle=['#5a4038','#8a5a48','#c79a80'][i%3];for(const d of[0,-128,128])for(const e of[0,-64]){q.beginPath();q.moveTo(x+e,y+d);q.lineTo(x+e+w*.6,y+d-h*.5);q.lineTo(x+e+w,y+d+h*.3);q.lineTo(x+e+w*.4,y+d+h*.7);q.fill();}}});
  crust.wrapS=crust.wrapT=T.RepeatWrapping;const lavaM=new T.MeshBasicMaterial({vertexColors:true,map:crust,side:T.DoubleSide});K.anim.push((t,dt)=>{crust.offset.y=(crust.offset.y+dt*.05)%1;});
  {const heat=[['#ffe45c',0],['#ffb02e',.25],['#ff7a1e',.5],['#d63c1a',.75],['#5a2620',1]].map(([c,k])=>[new T.Color(c),k]),hue=(k,c)=>{for(let i=1;i<heat.length;i++)if(k<=heat[i][1]||i===heat.length-1)return c.copy(heat[i-1][0]).lerp(heat[i][0],clamp((k-heat[i-1][1])/(heat[i][1]-heat[i-1][1]),0,1));};
   const pool=flat(new T.CircleGeometry(2.5,14),new T.MeshBasicMaterial({color:'#ffc63d'}));pool.position.set(V.x,V.H-1.35,V.z);add(pool);K.anim.push(t=>pool.material.color.setHSL(.105+.012*Math.sin(t*1.7),1,.6+.03*Math.sin(t*2.3)));
   const rocks=[],flow=(a0,wig,end,w0,w1,k0=0)=>{const n=26,pos=[],col=[],uv=[],ix=[],c=new T.Color();for(let i=0;i<=n;i++){const t=i/n,r=lerp(2.2,end,t),a=a0+wig*Math.sin(t*4.2)*t+.1*Math.sin(t*9),w=lerp(w0,w1,t)*(i===n?.55:1),x=V.x+Math.cos(a)*r,z=V.z+Math.sin(a)*r,sx=-Math.sin(a),sz=Math.cos(a);hue(k0+t*(1-k0),c);if(w1>1&&i===18)K.spot=new T.Vector3(x,cone(x,z)+.95,z+.35);
      for(const s of[-1,0,1]){const X=x+sx*w*s,Z=z+sz*w*s;pos.push(X,Math.max(cone(X,Z),land(X,Z))+(s?.12:.42)+.1,Z);const q=s?.86:1;col.push(c.r*q,c.g*q,c.b*q);uv.push((s+1)/2,t*4);}
      if(i<n)for(const q of[0,1]){const b=i*3+q;ix.push(b,b+3,b+1,b+1,b+3,b+4);}
      if(i>4&&i%2)for(const s of[-1,1]){const o=w+.15+rnd()*.35,X=x+sx*o*s+(rnd()-.5),Z=z+sz*o*s+(rnd()-.5);rocks.push([X,Math.max(cone(X,Z),land(X,Z))+.05,Z,w*(.24+rnd()*.2),rnd()*6,rnd()*3]);}}
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);add(new T.Mesh(g,lavaM));
     for(let k=0;k<(w1>1?11:3);k++){const a=a0+wig*Math.sin(4.2)+.1*Math.sin(9)+(rnd()-.5)*.3,r=end+(rnd()-.4)*1.5,X=V.x+Math.cos(a)*r,Z=V.z+Math.sin(a)*r;rocks.push([X,Math.max(cone(X,Z),land(X,Z))+.1,Z,w1*(.2+rnd()*.24),rnd()*6,rnd()*3]);}};
   flow(2.05,-.12,16,.8,1.75);flow(1.02,.1,8.4,.4,.5,.2);inst(new T.DodecahedronGeometry(1,0),'#2f2a2d',rocks);}
  // ---- 白煙：全部往同一個方向飄（+x） ----
  const puffs=[],smoke=(x,y,z,s,n,rise,sp=.1)=>{for(let i=0;i<n;i++)puffs.push([x,y,z,s,i/n+rnd()*.03,rise,sp*(.9+rnd()*.2),rnd()*6]);};
  // ---- 觀察平台與測溫槍 ----
  {const g=new T.Group();g.add(cyl(DECK.r,DECK.r+.35,DECK.h+.3,'#a79c8c',0,DECK.h/2-.15,0,16),cyl(DECK.r-.1,DECK.r-.1,.1,'#e8dcc2',0,DECK.h-.03,0,16));for(let i=0;i<5;i++){const h=DECK.h*(1-(i+.5)/5.3);g.add(box(3,h,.55,'#e6dac0',0,h/2,DECK.r-.1+i*.5));}g.position.set(DECK.x,0,DECK.z);add(g);
   const gun=new T.Group();for(let i=0;i<3;i++){const l=cyl(.05,.05,1.5,'#24333b',Math.cos(i*2.1)*.3,.7,Math.sin(i*2.1)*.3,5);l.rotation.set(Math.sin(i*2.1)*-.35,0,Math.cos(i*2.1)*.35);gun.add(l);}const h=new T.Group();h.add(box(.42,.42,1,'#ffcf33',0,.12,0),box(.26,.62,.3,'#e0a63a',0,-.35,.28),box(.3,.24,.05,'#123f57',0,.16,.51),cyl(.14,.17,.2,'#24333b',0,.12,-.56,10));h.children[3].rotation.x=Math.PI/2;h.position.y=1.65;h.rotation.set(.12,.62,0,'YXZ');gun.add(h);gun.position.set(DECK.x-1.7,DECK.h,DECK.z-1.4);add(gun);block(DECK.x-1.7,DECK.z-1.4,.35);
   const dot=new T.Mesh(new T.CircleGeometry(.22,10),new T.MeshBasicMaterial({color:'#ff2b2b',side:T.DoubleSide}));dot.position.copy(K.spot);dot.lookAt(DECK.x-1.7,DECK.h+1.7,DECK.z-1.4);add(dot);K.anim.push(t=>dot.scale.setScalar(1+.18*Math.sin(t*5)));}
  // ---- 圍欄與警告牌 ----
  const post=[],rail=[];const fence=(pts,y0)=>{for(let i=0;i<pts.length;i++){const[x,z]=pts[i],y=y0??land(x,z);post.push([x,y+.55,z]);block(x,z,.28);if(i){const[a,b]=pts[i-1],ya=y0??land(a,b),l=Math.hypot(x-a,z-b),an=Math.atan2(x-a,z-b),pt=Math.atan2(ya-y,l);for(const h of[.45,.88])rail.push([(x+a)/2,(y+ya)/2+h,(z+b)/2,[1,1,l],an,pt]);for(let k=1;k<4;k++)block(lerp(a,x,k/4),lerp(b,z,k/4),.24);}}};
  const arc=(cx,cz,r,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=lerp(a0,a1,i/n);return[cx+Math.cos(a)*r,cz+Math.sin(a)*r];});
  fence(arc(V.x,V.z,V.R+2.4,1.78,3.05,11));fence(arc(V.x,V.z,V.R+2.4,1.36,.1,11));fence(arc(DECK.x,DECK.z,DECK.r-.32,.7,-Math.PI-.7,12),DECK.h);
  fence(arc(SPA.x,SPA.z,5.5,0,Math.PI*2,18));
  inst(new T.CylinderGeometry(.13,.15,1.25,6),'#7a4f2e',post);inst(new T.BoxGeometry(.09,.09,1),'#a97a4c',rail);
  const signT=canvas(128,128,q=>{q.fillStyle='#ffcf33';q.strokeStyle='#2b2b2b';q.lineWidth=9;q.lineJoin='round';q.beginPath();q.moveTo(64,12);q.lineTo(118,110);q.lineTo(10,110);q.closePath();q.fill();q.stroke();q.lineWidth=7;q.lineCap='round';for(const x of[44,64,84]){q.beginPath();q.moveTo(x,94);q.bezierCurveTo(x-12,82,x+12,74,x,58);q.stroke();}});
  const signM=new T.MeshLambertMaterial({map:signT,transparent:true,side:T.DoubleSide,alphaTest:.4});const sign=(x,z,ry)=>{const g=new T.Group(),p=new T.Mesh(new T.PlaneGeometry(1.25,1.25),signM);p.position.set(0,1.5,.07);g.add(cyl(.06,.06,1.7,'#6e4526',0,.8,0,6),p);g.rotation.y=ry;at(g,x,z);block(x,z,.3);};
  sign(-6.6,-13,.15);sign(4.4,-13,-.1);sign(-20.6,-10.6,1.2);sign(12.6,-16.4,-.6);
  // ---- 噴氣孔：硫只結在洞口附近 ----
  {const sul=[];for(const[x,z,s]of[[8,-20.2,1],[11.3,-22.2,.72]]){const y=cone(x,z),g=new T.Group();g.add(cyl(.55*s,1.25*s,1.1*s,'#8f877c',0,.35*s,0,9),cyl(.42*s,.42*s,.06,'#2b2422',0,.9*s,0,9));g.position.set(x,y,z);g.rotation.set(.25,0,-.12);add(g);for(let i=0;i<22;i++){const a=rnd()*6.28,r=s*(.5+rnd()*.95),X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;sul.push([X,Math.max(cone(X,Z)+.12,r<.8*s?y+.8*s:0),Z,s*(.13+rnd()*.17),rnd()*6,rnd()*3]);}smoke(x,y+1.1*s,z,.62*s,7,4.6*s,.16);}
   inst(new T.IcosahedronGeometry(1,0),'#f7dc3a',sul,false);}
  smoke(V.x,V.H-.6,V.z,2.5,12,13,.05);
  // ---- 廣場與小路 ----
  {const p=cyl(PLAZA,PLAZA+.2,.3,'#e8dcc2',0,-.02,0,36);p.castShadow=false;add(p);const tl=[[],[]];for(let k=0;k<6;k++){const r=1.6+k*1.3,n=7+k*6;for(let i=0;i<n;i++){const a=(i+k*.5)/n*6.283;tl[(i*7+k*3)%5===0?1:0].push([Math.cos(a)*r,.145,Math.sin(a)*r,[1.18,1,.92*(6.283*r/n)],-a]);}}
   inst(new T.BoxGeometry(1,.05,1),'#f6ecd6',tl[0],false);inst(new T.BoxGeometry(1,.05,1),'#efcf8a',tl[1],false);
   const slab=[],path=(pts,w=1.5)=>{for(let i=1;i<pts.length;i++){const[a,b]=pts[i-1],[c,d]=pts[i],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/1.15)),ang=Math.atan2(c-a,d-b);for(let k=0;k<n;k++){const t=(k+.5)/n,x=lerp(a,c,t),z=lerp(b,d,t);slab.push([x,land(x,z)+.03,z,[w*(.9+rnd()*.2),1,1],ang]);}}};
   path([[0,-8.6],[0,-9.6]],2.4);path([[4,-8],[7.5,-11.4],[9.6,-12]]);path([[-8.8,-1.5],[-14,-3.2],[-18.4,-4.6]],1.7);path([[-8,4],[-12.5,8.6],[-17,11.4]]);path([[8.8,-1],[15,-1.8],[23.5,-3]],1.7);path([[8,4.4],[13,8.6],[17.4,11]]);path([[-.6,8.9],[-1.6,15],[-3.6,22.6]]);path([[1.6,8.8],[3.4,14],[5.2,18.8]]);inst(new T.BoxGeometry(1,.12,1),'#ecd9b0',slab,false);}
  // ---- 熱氣球 ----
  {const b=balloon(low);b.position.set(VOLC.balloon.x,.14,VOLC.balloon.z);add(b);block(VOLC.balloon.x,VOLC.balloon.z,1.2);K.anim.push(t=>{b.rotation.z=.012*Math.sin(t*.8);b.userData.fl.scale.y=.8+.3*Math.sin(t*9);});const l=tag('熱氣球','回天空之城');l.position.set(VOLC.balloon.x+.1,3.1,VOLC.balloon.z+1.5);l.scale.multiplyScalar(.7);add(l);}
  // ---- 溫泉谷 ----
  const wat=c=>new T.MeshPhongMaterial({color:c,transparent:true,opacity:.9,shininess:90,specular:'#c9f3f1'}),stones=[];
  const pond=(x,z,r,c,y=land(x,z))=>{const w=flat(new T.CircleGeometry(r,22),wat(c));w.position.set(x,y+.2,z);add(w);const n=Math.round(r*6.2/.85);for(let i=0;i<n;i++){const a=i/n*6.283;stones.push([x+Math.cos(a)*(r+.18),y+.16,z+Math.sin(a)*(r+.18),[.44,.3+rnd()*.08,.5],-a]);}return w;};
  {const y=1.5;pond(SPA.x,SPA.z,3.5,'#46c3c3',y);for(const[a,r]of[[0,0],[2,1.8],[4,2],[5.4,1.5],[1,2.4]])smoke(SPA.x+Math.cos(a)*r,y+.3,SPA.z+Math.sin(a)*r,.5,4,3.2,.18);
   // 蛋泡在水裡：竹籃有一半在水面下
   const bx=SPA.x+1.5,bz=SPA.z-1.5,g=new T.Group(),bk=new T.Mesh(new T.CylinderGeometry(.78,.55,.62,12,1,true),new T.MeshLambertMaterial({color:'#b98350',side:T.DoubleSide,flatShading:true}));g.add(bk);const rim=new T.Mesh(new T.TorusGeometry(.78,.07,5,14),mm('#8a5a35'));rim.rotation.x=Math.PI/2;rim.position.y=.31;g.add(rim);const inW=flat(new T.CircleGeometry(.72,12),wat('#46c3c3'));inW.position.y=.06;g.add(inW);
   for(const[a,r]of[[0,0],[0,.42],[1.26,.42],[2.5,.42],[3.8,.42],[5,.42]]){const e=new T.Mesh(new T.SphereGeometry(.19,8,7),mm('#fff6e6'));e.scale.set(1,1.25,1);e.position.set(Math.cos(a)*r,.02,Math.sin(a)*r);e.rotation.z=.9;g.add(e);}
   const hd=new T.Mesh(new T.TorusGeometry(.74,.035,5,14,Math.PI),mm('#8a5a35'));hd.position.y=.3;g.add(hd);g.position.set(bx,y+.24,bz);add(g);K.anim.push(t=>{g.position.y=y+.24+.03*Math.sin(t*1.6);});
   const px=SPA.x+3.1,pz=SPA.z-3.5,ry=Math.atan2(bx-px,bz-pz),pg=new T.Group();pg.add(cyl(.13,.16,3.4,'#6e4526',0,1.7,0,7),box(.16,.16,3,'#8a5a35',0,3.2,1.25));pg.position.set(px,y,pz);pg.rotation.y=ry;add(pg);const D=Math.hypot(bx-px,bz-pz);pg.add(cyl(.03,.03,2.1,'#d8c49a',0,2.1,D,4));
   // 地熱發電廠：矮廠房、井口與彎曲的蒸汽管
   const q=new T.Group();q.add(box(4.6,2,2.8,'#f4f1e6',0,1,0),box(5,.3,3.2,'#0f7f8c',0,2.15,0),box(1.9,1.3,2,'#e3e7e2',3.1,.65,.3),box(2.1,.2,2.2,'#0f7f8c',3.1,1.4,.3),box(.8,1.2,.1,'#24506b',-.2,.6,1.42));for(const x of[-1.6,1.2])q.add(box(.8,.6,.1,'#9ad2da',x,1.25,1.42));
   const pipe=(pts)=>{for(let i=1;i<pts.length;i++){const a=new T.Vector3(...pts[i-1]),b=new T.Vector3(...pts[i]),d=b.clone().sub(a),c=cyl(.17,.17,d.length()+.2,'#c9d2d3',0,0,0,8);c.position.copy(a).add(b).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());q.add(c);}};
   pipe([[2.6,.6,1.2],[2.6,.6,3.2],[2.6,1.7,3.2],[1.2,1.7,3.2],[1.2,.6,3.2],[-1.6,.6,3.2]]);q.add(cyl(.5,.6,.5,'#8fa5a8',-2,.25,3.2,10),cyl(.26,.26,1.1,'#d5482f',-2,.95,3.2,8),cyl(.3,.36,1.1,'#c9d2d3',-1,2.8,-.4,8),cyl(.3,.36,1.1,'#c9d2d3',.4,2.8,-.4,8));q.rotation.y=.75;at(q,-27.5,-21);for(let i=-1;i<2;i++)block(-27.5+i*2,-21-i*1.6,2);
   const u=new T.Vector3();for(const x of[-1,.4]){u.set(x,3.5,-.4).applyAxisAngle(new T.Vector3(0,1,0),.75);smoke(-27.5+u.x,land(-27.5,-21)+u.y,-21+u.z,.42,4,2.6,.2);}}
  {pond(-26,9.4,2.3,'#2fb4bf');pond(-20.9,7.2,1.9,'#d9f4ee');pond(-22.4,13.6,2.2,'#eeb63e');block(-26,9.4,2.5);block(-20.9,7.2,2.1);block(-22.4,13.6,2.4);
   // 每個池子旁邊插一張試紙，顏色和池水無關，只示意有測量
   for(const[x,z,c]of[[-23.4,10.2,'#e58a3a'],[-19.2,9,'#58a85a'],[-20,12.4,'#e0c23a']]){const g=new T.Group();g.add(box(.05,.9,.05,'#8a5a35',0,.45,0),box(.3,.62,.04,'#fffdf3',0,1.05,0),box(.3,.24,.05,c,0,.86,0));g.rotation.y=.8;at(g,x,z);}
   // 泡腳區：和煮蛋池分開，旁邊有長椅
   const g=new T.Group(),w=box(3.2,.1,1.5,'#8fdcd6',0,.24,0);w.material=wat('#8fdcd6');w.castShadow=false;g.add(w,box(3.7,.36,.28,'#b9ad9b',0,.18,.86),box(3.7,.36,.28,'#b9ad9b',0,.18,-.86),box(.28,.36,2,'#b9ad9b',1.72,.18,0),box(.28,.36,2,'#b9ad9b',-1.72,.18,0),box(3.4,.14,.7,'#b98350',0,.62,1.62),box(.2,.6,.6,'#8a5a35',-1.3,.3,1.62),box(.2,.6,.6,'#8a5a35',1.3,.3,1.62));g.rotation.y=.5;at(g,-15.6,15.4);block(-16.4,15.9,1.1);block(-14.8,15,1.1);block(-15,16.8,.9);
   // 水井
   const h=new T.Group();h.add(cyl(1,1.05,1,'#9c9488',0,.5,0,12),cyl(.82,.82,.06,'#1d5c78',0,.99,0,12),box(.18,2.6,.18,'#6e4526',-1.05,1.3,0),box(.18,2.6,.18,'#6e4526',1.05,1.3,0),cyl(.1,.1,2.4,'#8a5a35',0,2.35,0,7),cyl(.03,.03,.9,'#d8c49a',0,1.85,0,4),cyl(.24,.18,.36,'#b98350',0,1.35,0,9));h.children[4].rotation.z=Math.PI/2;h.rotation.y=.5;at(h,-14.6,5.4);block(-14.6,5.4,1.25);}
  inst(new T.BoxGeometry(1,1,2),'#b3a897',stones);
  // ---- 斷層峭壁：左段褶皺、右段沿著斜裂縫往上移（逆斷層），兩側岩層順序相同 ----
  {const cs=['#6b4330','#c9563c','#e9a93c','#f4ead2','#b5643c','#eebf62','#8f5239','#d98a4a'],n=low?16:24,TH=1.32,UP=1.75,W=9.5,DP=5.5,fold=u=>1.25*Math.sin((u+9.5)*.62)*smooth(8,1,u),uf=y=>6-.3*y,pos=[],col=[],c=new T.Color();
   const quad=(a,b,d,e,k,q=1)=>{pos.push(...a,...b,...d,...b,...e,...d);c.set(cs[k]);for(let i=0;i<6;i++){const v=q*(.97+rnd()*.05);col.push(c.r*v,c.g*v,c.b*v);}};
   for(const side of[0,1]){const lift=side?UP:0,lo=side?-3:-2,hi=cs.length;const P=(k,i,back)=>{let y=k*TH+lift,u=0;for(let q=0;q<7;q++){u=side?lerp(uf(y),W,i/n):lerp(-W,uf(y),i/n);y=k*TH+lift+fold(u)-.4;}const f=back?-DP:.4*Math.sin(u*1.3+1)+.25*Math.sin(u*2.9+k*.9)-k*.12;return[u,y,f];};
     for(let k=lo;k<hi;k++)for(let i=0;i<n;i++){const ci=(k+cs.length*2)%cs.length;quad(P(k,i),P(k,i+1),P(k+1,i),P(k+1,i+1),ci);quad(P(k,i+1,1),P(k,i,1),P(k+1,i+1,1),P(k+1,i,1),ci,.9);if(!i)quad(P(k,0,1),P(k,0),P(k+1,0,1),P(k+1,0),ci,.88);if(i===n-1)quad(P(k,n),P(k,n,1),P(k+1,n),P(k+1,n,1),ci,.88);if(k===hi-1)quad(P(hi,i),P(hi,i+1),P(hi,i,1),P(hi,i+1,1),ci,1.08);}}
   const g=new T.Group(),m=colored(pos,col);m.material.side=T.DoubleSide;m.castShadow=!low;m.receiveShadow=true;g.add(m);
   const cr=box(.16,13.2,.1,'#3a2620',uf(5.6),5.6,.55);cr.rotation.z=Math.atan(.3);g.add(cr);
   for(const[a,b]of[[-.45,.75],[.15,.95],[.55,.7],[-.1,1.1]]){const l=box(.09,b,.04,'#4c9a3c',8+a*.5,4.6+b/2,.75);l.rotation.z=-a*.9;g.add(l);}g.add(box(.5,.12,.3,'#5d3c24',8,4.6,.6)); // 石縫裡的小草
   g.position.set(WALL.x,-.2,WALL.z);g.rotation.y=WALL.rot;add(g);const cr1=Math.cos(WALL.rot),sr=Math.sin(WALL.rot),tw=(u,v)=>[WALL.x+u*cr1+v*sr,WALL.z-u*sr+v*cr1];K.wall=tw;
   for(let u=-W;u<=W;u+=1.6)for(const v of[-4.4,-2.6,-.9]){const[x,z]=tw(u,v);block(x,z,1.35);}
   const tl=[];for(let i=0;i<18;i++){const[x,z]=tw(-9+rnd()*18.5,.9+rnd()*1.1),s=.25+rnd()*.42;tl.push([x,land(x,z)+s*.4,z,s,rnd()*6,rnd()*3]);}inst(new T.DodecahedronGeometry(1,0),'#b98a66',tl);}
  // ---- 地震觀測站 ----
  {const g=new T.Group();g.add(box(5,.3,4.6,'#8a5a35',0,.15,0),box(4.4,2.7,.18,'#b98350',0,1.6,-2),box(.18,2.7,4,'#b57c4b',2.15,1.6,0),box(.18,1,4,'#b57c4b',-2.15,.8,0));for(const[x,z]of[[-2.15,1.95],[2.15,1.95],[-2.15,-1.95]])g.add(box(.24,2.9,.24,'#6e4526',x,1.65,z));for(const s of[-1,1]){const r=box(3.05,.16,5.4,'#a96f42',s*1.3,3.55,0);r.rotation.z=-s*.5;g.add(r);}
   g.add(box(2.6,.14,1.2,'#8a5a35',.1,1.15,-.3));for(const x of[-1,1.2])g.add(box(.14,.9,1,'#6e4526',x,.7,-.3));
   const wv=y=>{const k=y/256*6.2832,b=q=>Math.exp(-Math.pow(((y-q+384)%256-128)/24,2));return 32+2*Math.sin(k*9)+22*b(80)*Math.sin(k*20)+13*b(190)*Math.sin(k*20);},tr=canvas(64,256,q=>{q.fillStyle='#fffdf3';q.fillRect(0,0,64,256);q.strokeStyle='#cfe0dd';q.lineWidth=1;for(let y=0;y<256;y+=32){q.beginPath();q.moveTo(0,y);q.lineTo(64,y);q.stroke();}q.strokeStyle='#b3281a';q.lineWidth=2.4;q.beginPath();for(let y=0;y<=256;y++)q.lineTo(wv(y),y);q.stroke();});tr.wrapT=T.RepeatWrapping;tr.repeat.y=.55;
   const pm=new T.MeshLambertMaterial({map:tr,side:T.DoubleSide}),drum=new T.Mesh(new T.CylinderGeometry(.42,.42,1.3,18,1,true),pm.clone());drum.material.map=tr;const sh=new T.Mesh(new T.PlaneGeometry(1.3,1.35),pm),s=new T.Group();sh.rotation.set(-.62,0,0);sh.position.set(0,1.42,.42);const dr=cyl(.45,.45,1.36,'#e6edf2',0,1.75,-.35,18);dr.rotation.z=Math.PI/2;s.add(sh,dr,box(1.7,.24,1.7,'#24506b',0,1.34-.02,-.1),box(.12,.9,.5,'#5c6b69',-.78,1.8,-.35),box(.12,.9,.5,'#5c6b69',.78,1.8,-.35));sh.position.y=1.92;sh.position.z=.4;
   const pen=new T.Group();pen.add(box(.05,.05,.8,'#d5482f',0,0,-.4));pen.position.set(0,2.42,-.02);s.add(pen);s.scale.setScalar(1.12);s.position.set(.1,-.08,-.2);g.add(s);let ph=0;K.anim.push((t,dt)=>{ph=(ph+dt*.045)%1;tr.offset.y=ph;pen.position.x=(wv((1-((ph+.55)%1))*256)-32)/64*1.3;});
   // 牆上的地震報告：同心圓只示意震度分布
   const rp=new T.Mesh(new T.PlaneGeometry(1.3,1),new T.MeshLambertMaterial({map:canvas(128,96,q=>{q.fillStyle='#fffdf3';q.fillRect(0,0,128,96);[['#f6dc9a',38],['#ffb067',26],['#d5482f',13]].forEach(([c,r])=>{q.fillStyle=c;q.beginPath();q.arc(48,48,r,0,7);q.fill();});q.fillStyle='#fff';q.fillRect(46,40,4,16);q.fillRect(40,46,16,4);q.fillStyle='#8fa5a8';for(let i=0;i<5;i++)q.fillRect(96,18+i*13,24-i%2*8,5);})}));rp.position.set(-1.25,2.2,-1.88);g.add(rp);
   g.rotation.y=-1.2;at(g,LOFT.x,LOFT.z);for(const[a,b]of[[0,-1.9],[1.4,-1.9],[-1.4,-1.9],[2,0],[-2,0],[0,-.3],[1.2,-.3],[-1.2,-.3],[2,1.6],[-2,1.6]]){const c=Math.cos(-1.2),q=Math.sin(-1.2);block(LOFT.x+a*c+b*q,LOFT.z-a*q+b*c,.75);}}
  // ---- 岩石營地 ----
  {const TB={x:-4.6,z:28.4},g=new T.Group();g.add(box(6.2,.18,1.9,'#b98350',0,1.12,0));for(const x of[-2.8,2.8])for(const z of[-.7,.7])g.add(box(.2,1.1,.2,'#8a5a35',x,.55,z));
   const gran=canvas(64,64,q=>{q.fillStyle='#e6ddd6';q.fillRect(0,0,64,64);for(let i=0;i<260;i++){q.fillStyle=['#5a5558','#ffffff','#d8bfb2','#b4bdc0','#f3ebe4'][i%5];q.fillRect(rnd()*64,rnd()*64,1.5+rnd()*2,1.5+rnd()*2);}}),marb=canvas(64,64,q=>{q.fillStyle='#fbfaf6';q.fillRect(0,0,64,64);q.strokeStyle='#b9bfc3';for(let i=0;i<7;i++){q.lineWidth=1+rnd()*2;q.beginPath();let x=rnd()*64,y=0;q.moveTo(x,y);while(y<64){x+=(rnd()-.4)*16;y+=10;q.lineTo(x,y);}q.stroke();}});
   const rock=(m,x,s,sy=.8)=>{const r=new T.Mesh(new T.DodecahedronGeometry(.5,0),m);r.scale.set(s,s*sy,s);r.rotation.set(.3,x*2,.1);r.position.set(x,1.21+.4*s*sy,.1);r.castShadow=!low;g.add(r);};
   rock(mm('#343137'),-2.5,.95);rock(new T.MeshLambertMaterial({map:gran}),-1.35,1);rock(new T.MeshLambertMaterial({map:marb}),-.2,.98);
   for(let i=0;i<7;i++){const s=box(1-.05*i+(i%2)*.1,.055,.72-.04*i,i%2?'#59646d':'#444e57',.95+(i%3)*.05,1.25+i*.075,.1);s.rotation.y=.18*Math.sin(i*2.3);g.add(s);} // 板岩：一片一片
   const qz=new T.MeshPhongMaterial({color:'#eefaff',transparent:true,opacity:.72,shininess:130,specular:'#ffffff',flatShading:true});for(const[x,z,h,r,a,b]of[[2.05,.1,.8,.17,0,0],[1.83,.24,.5,.12,.2,.35],[2.3,.22,.55,.13,.2,-.35],[2.12,-.18,.42,.11,-.35,-.1]]){const q=new T.Group(),c=new T.Mesh(new T.CylinderGeometry(r,r,h,6),qz),t=new T.Mesh(new T.ConeGeometry(r,r*1.5,6),qz);c.position.y=h/2;t.position.y=h+r*.75;q.add(c,t);q.position.set(x,1.2,z);q.rotation.set(a,0,b);g.add(q);}
   // 鐵釘、稀鹽酸瓶、顯微鏡
   const nail=cyl(.04,.012,.62,'#8f9aa0',.1,1.25,.72,6);nail.rotation.z=Math.PI/2;const head=cyl(.1,.1,.04,'#8f9aa0',-.22,1.25,.72,8);head.rotation.z=Math.PI/2;g.add(nail,head);
   const bt=new T.Mesh(new T.CylinderGeometry(.2,.2,.5,12),new T.MeshPhongMaterial({color:'#bfe9ee',transparent:true,opacity:.62,shininess:120}));bt.position.set(1.5,1.46,.68);g.add(bt,cyl(.08,.12,.16,'#dff3f5',1.5,1.78,.68,10),cyl(.1,.1,.14,'#24506b',1.5,1.91,.68,10),box(.3,.2,.02,'#ffcf33',1.5,1.45,.89));
   const mi=new T.Group(),tu=cyl(.1,.13,.62,'#24506b',0,.78,.02,8);tu.rotation.x=.42;mi.add(box(.52,.1,.52,'#24506b',0,.05,0),box(.12,.8,.14,'#e6edf2',0,.48,-.2),box(.42,.06,.36,'#e6edf2',0,.34,.05),tu);mi.position.set(2.75,1.21,.45);mi.rotation.y=.35;g.add(mi);
   g.rotation.y=Math.PI;at(g,TB.x,TB.z);for(const x of[-2.6,-1.3,0,1.3,2.6])block(TB.x+x,TB.z,.85);
   // 帳篷
   {const w=1.9,h=2.6,l=2.1,p=[],q=(a,b,c,d)=>p.push(...a,...b,...c,...a,...c,...d);q([-w,0,-l],[-w,0,l],[0,h,l],[0,h,-l]);q([w,0,l],[w,0,-l],[0,h,-l],[0,h,l]);p.push(w,0,-l,-w,0,-l,0,h,-l,-w,0,l,-.5,0,l,0,h,l,.5,0,l,w,0,l,0,h,l);const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(p,3));b.computeVertexNormals();const m=new T.Mesh(b,new T.MeshLambertMaterial({color:'#0f8f97',side:T.DoubleSide,flatShading:true}));m.castShadow=!low;const e=new T.Group();e.add(m,cyl(.05,.05,h,'#6e4526',0,h/2,l-.05,5));e.rotation.y=.7;at(e,-11.6,22.6);block(-11.6,22.6,1.9);block(-10.6,23.7,1.3);block(-12.6,21.5,1.3);}
   // 營火、鍋子與金屬湯匙
   const F={x:5.4,z:24.4},f=new T.Group(),rs=[];for(let i=0;i<10;i++){const a=i*.6283;rs.push([F.x+Math.cos(a)*1.1,land(F.x,F.z)+.18,F.z+Math.sin(a)*1.1,.3,a]);}inst(new T.DodecahedronGeometry(1,0),'#8f877c',rs);for(let i=0;i<4;i++){const l=cyl(.12,.12,1.5,'#6e4526',0,.22,0,6);l.rotation.set(Math.PI/2-.18,0,i*.785,'YXZ');l.rotation.y=i*.785;f.add(l);}
   const fl=[['#ff7a1e',.42,1],['#ffb02e',.3,.85],['#ffe45c',.17,.6]].map(([c,r,h],i)=>{const m=new T.Mesh(new T.ConeGeometry(r,h,7).translate(0,h/2,0),new T.MeshBasicMaterial({color:c}));m.position.set(0,.2,i*.12);f.add(m);return m;});K.anim.push(t=>fl.forEach((m,i)=>m.scale.set(1,.85+.22*Math.sin(t*(8+i*2)+i),1)));
   for(let i=0;i<3;i++){const a=i*2.094+.5,l=cyl(.07,.08,3.7,'#6e4526',Math.cos(a)*.78,1.65,Math.sin(a)*.78,6);l.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-Math.cos(a)*1.45,3.4,-Math.sin(a)*1.45).normalize());f.add(l);}
   f.add(cyl(.62,.5,.6,'#3a4246',0,1.62,0,14),cyl(.55,.55,.05,'#fffdf3',0,1.91,0,14),cyl(.03,.03,1.3,'#8f9aa0',0,2.65,0,4));const sp=cyl(.045,.045,1.15,'#e6edf2',.42,2.15,.12,6);sp.rotation.z=-.62;f.add(sp);at(f,F.x,F.z);block(F.x,F.z,1.35);smoke(F.x,2.2,F.z,.24,4,1.9,.25);
   // 斜坡與扛木柴的人
   const R=ramps[0],y0=land(R.x,R.z),wp=[-1,0,0,1,0,0,1,1,-1,-1,1,-1],wg=new T.BufferGeometry(),v=[[-R.w,0,R.l/2],[R.w,0,R.l/2],[R.w,R.h,-R.l/2],[-R.w,R.h,-R.l/2],[R.w,0,-R.l/2],[-R.w,0,-R.l/2]],fa=[[0,1,2],[0,2,3],[1,4,2],[0,3,5],[4,5,3],[4,3,2]];wg.setAttribute('position',new T.Float32BufferAttribute(fa.flat().flatMap(i=>v[i]),3));wg.computeVertexNormals();const wm=new T.Mesh(wg,mm('#b98350'));wm.castShadow=!low;wm.receiveShadow=true;wm.position.set(R.x,y0,R.z);add(wm);
   const sl=[];for(let i=0;i<7;i++){const t=(i+.5)/7;sl.push([R.x,y0+R.h*t+.04,R.z+R.l/2-R.l*t,[R.w*2,.1,.12],0,Math.atan2(R.h,R.l)]);}inst(new T.BoxGeometry(1,1,1),'#8a5a35',sl);const hp=World.makeHero({skin:'#d99b6c',hair:'#4a2c1a',shirt:'#d5482f',pants:'#24506b'},{hat:'helmet'});hp.position.set(R.x,y0+R.h*.52,R.z);hp.rotation.y=Math.PI;add(hp);const lg=new T.Group();for(const[a,b]of[[0,0],[.26,0],[.13,.22]]){const q=cyl(.13,.13,1.9,'#9a6238',a,b,0,7);q.rotation.x=Math.PI/2;q.position.set(a,b,0);lg.add(q);}lg.position.set(.42,1.95,0);hp.add(lg);K.anim.push(t=>hp.userData.pose(t,0,false,false));for(const z of[-2,-1,0,1,2])block(R.x,R.z+z,R.w);
   const pile=[];for(let i=0;i<6;i++)pile.push([9.2+(i%3)*.36+(i>2?.18:0),land(9.6,27)+.18+(i>2?.31:0),27,1,.2,Math.PI/2]);inst(new T.CylinderGeometry(.18,.18,1.8,7),'#9a6238',pile);block(9.6,27,1);}
  // ---- 草、灌木、石頭與遠方小島 ----
  {const gr=[],bu=[],st=[],free=(x,z,m)=>Math.hypot(x,z)>PLAZA+.8&&ground(x,z)>-.2&&!solids.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+m);
   for(let i=0;i<190;i++){const a=rnd()*6.28,r=10+rnd()*22,x=Math.cos(a)*r,z=Math.sin(a)*r;if(z<15&&free(x,z,.4)&&Math.hypot(x-SPA.x,z-SPA.z)>9.6&&Math.hypot(x-LOFT.x,z-LOFT.z)>8)gr.push([x,land(x,z)+.2,z,.7+rnd()*.7,rnd()*3]);}
   for(const[x,z,r]of[[-32,3,1],[-30.5,14,.9],[-12,-9.5,.8],[15.5,4,.7],[17,-8,.8],[30,4.5,.9],[-9,13,.7],[11,13,.7],[-19,-14,.9],[-33,-13,.8]]){bu.push([x,land(x,z)+r*.45,z,r,x]);block(x,z,r*.75);}
   for(const[x,z,r]of[[-16,24,.7],[17.5,25,.8],[1,32,.6],[-9,31,.5],[28,18,.8],[-31,20,.7],[16,30,.5]]){st.push([x,land(x,z)+r*.3,z,r,r*7]);block(x,z,r*.8);}
   inst(new T.ConeGeometry(.13,.5,3),'#6fb040',gr,false);inst(new T.IcosahedronGeometry(1,1).scale(1,.75,1),'#63a946',bu);inst(new T.DodecahedronGeometry(1,0),'#a79c8c',st);
   const far=[];for(const[a,r,s]of[[2.4,150,9],[2.62,165,6],[.5,170,8],[-.4,160,6],[3.6,175,7]])far.push([Math.cos(a)*r,SEA-.5,Math.sin(a)*r,[s*2.4,s*.8,s*1.6],a]);const fm=inst(new T.IcosahedronGeometry(1,1),'#7fb58e',far,false);fm.receiveShadow=false;
   const cl=[];for(let i=0;i<(low?16:26);i++){const a=rnd()*6.28,r=90+rnd()*70,s=5+rnd()*6,y=34+rnd()*20;for(let k=0;k<3;k++)cl.push([Math.cos(a)*r+(k-1)*s*1.1,y+(k===1?s*.25:0),Math.sin(a)*r,[s*(k===1?1.1:.8),s*.42,s*.7],rnd()*6]);}K.cloudM=new T.MeshLambertMaterial({color:'#ffffff',flatShading:true,emissive:'#8fb4c4',emissiveIntensity:.3,fog:false});K.clouds=inst(new T.IcosahedronGeometry(1,1),K.cloudM,cl,false);K.clouds.receiveShadow=false;K.anim.push(t=>{K.clouds.rotation.y=t*.0015;});}
  // 白煙：一個 InstancedMesh，長大、飄走、再縮小消失
  {const sm=new T.MeshLambertMaterial({color:'#ffffff',flatShading:true,transparent:true,opacity:.72,emissive:'#9fb8c0',emissiveIntensity:.35,depthWrite:false}),m=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),sm,puffs.length),o=new T.Object3D();m.frustumCulled=false;add(m);K.smokeM=sm;
   K.anim.push(t=>{puffs.forEach((p,i)=>{const k=(t*p[6]+p[4])%1,s=p[3]*(.35+1.15*k)*Math.min(1,(1-k)*4,k*8);o.position.set(p[0]+p[5]*.62*k*k+p[3]*.25*Math.sin(p[7]+k*5),p[1]+p[5]*k,p[2]-p[5]*.12*k*k);o.scale.setScalar(Math.max(.001,s));o.rotation.y=p[7]+k;o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.instanceMatrix.needsUpdate=true;});}
  // ---- 地點名稱與任務標記 ----
  for(const k in VOLC_PLACES){const p=VOLC_PLACES[k],l=tag(p.name);l.scale.multiplyScalar(1.7);l.position.set(p.x,p.y,p.z);l.userData.far=1;add(l);}
  for(const k in VOLC_POINTS){const p=VOLC_POINTS[k],g=new T.Group(),d=bang(),l=tag(p.name);l.position.y=1.9;g.add(d,l);g.position.set(p.x,ground(p.x,p.z)+3.3,p.z);add(g);K.marks[k]=g;g.userData.d=d;K.anim.push(t=>{d.rotation.y=t*2;d.position.y=Math.abs(Math.sin(t*2.4+p.x))*.35-.1;});}
  K.setMark=(k,on)=>K.marks[k].userData.d.visible=on;K.setBeacon=beacon(add,K.anim,ground);
  // ---- 每格更新 ----
  const dayC=new T.Color('#a9e0e4'),nightC=new T.Color('#23486f'),duskC=new T.Color('#ffc09a'),v=new T.Vector3(),sunDir=a=>[-Math.sin(a)*150,Math.cos(a)*110,70];
  K.fade=cam=>own.forEach(l=>{const d=l.getWorldPosition(v).distanceTo(cam.position);l.material.opacity=l.userData.far?smooth(20,28,d):smooth(4.5,8,d)*(1-smooth(26,34,d));l.visible=l.material.opacity>.02;});
  K.update=(t,dt,pl)=>{clock.t+=dt*4/1440;const s=K.sky=sky(),el=Math.cos(s.sun),day=smooth(-.18,.3,el);bg.copy(nightC).lerp(dayC,day).lerp(duskC,.5*Math.max(0,1-Math.abs(el)/.28));scene.fog.color.copy(bg);
    hemi.intensity=lerp(1.15,1.75,day);sun.intensity=lerp(.6,2.1,day);sun.color.set(day>.5?'#fff1cf':'#bcd6ff');K.cloudM.emissiveIntensity=lerp(.05,.3,day);K.smokeM.emissiveIntensity=lerp(.08,.35,day);
    const px=pl?pl.x:0,pz=pl?pl.z:0,d=sunDir(s.sun);sunB.position.set(px+d[0],d[1],pz+d[2]);sunB.visible=el>-.12;mo.s.position.set(px-Math.sin(s.moon)*145,Math.cos(s.moon)*105,pz+75);mo.s.visible=Math.cos(s.moon)>-.05;mo.s.material.opacity=lerp(1,.75,day);mo.draw(s.age);
    v.set(...sunDir(day>.3?clamp(s.sun,-1.15,1.15):-.5)).setLength(80);sun.position.set(px+v.x,v.y,pz+v.z);sun.target.position.set(px,0,pz);for(const f of K.anim)f(t,dt,pl,s);};
  // 從南方高處拍一張全景，當作地圖底圖
  K.snapshot=(renderer,w,h)=>{const cam=new T.OrthographicCamera(-57,57,57*h/w,-57*h/w,1,400);cam.position.set(0,105,95);cam.lookAt(0,1,-5);cam.updateMatrixWorld();const keep=clock.t,hide=[...own,...Object.values(K.marks),sunB,mo.s,K.clouds];clock.t=7+10.5/24;K.update(0,0,null);const vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);
    const fg=[scene.fog.near,scene.fog.far];scene.fog.near=900;scene.fog.far=1000;renderer.setPixelRatio(1);renderer.setSize(w,h,false);renderer.render(scene,cam);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(renderer.domElement,0,0,w,h);hide.forEach((o,i)=>o.visible=vis[i]);[scene.fog.near,scene.fog.far]=fg;clock.t=keep;
    const u=new T.Vector3();return{img:c,at:(x,z,y=Math.max(0,ground(x,z)))=>{u.set(x,y,z).project(cam);return[(u.x+1)/2,(1-u.y)/2];}};};
  return K;
}
window.Volcano={build,balloon,ground,floor,solids,VOID};
})();
