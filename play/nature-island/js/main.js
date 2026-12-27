// 主程式：畫面、操作、鏡頭、互動
(function(){
const {$}=UI, coarse=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<1100;
const fail=t=>{$('#enter').textContent='無法開始';$('#note').textContent=t;};
if(!window.THREE)return fail('3D 元件沒有載入，請檢查網路後重新整理。');
let renderer;try{renderer=new THREE.WebGLRenderer({canvas:$('#view'),antialias:!coarse,powerPreference:'high-performance'});}catch{return fail('這台裝置的瀏覽器不支援 3D（WebGL），請換用新版 Chrome、Safari 或 Edge。');}
const {ground,terrain,solids,clamp,lerp,LIGHT}=World, scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(58,1,.1,420);
let dpr=Math.min(devicePixelRatio||1,coarse?1.5:2);renderer.shadowMap.enabled=!coarse;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const fit=()=>{renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();};addEventListener('resize',fit);fit();
document.body.classList.toggle('touch',coarse);addEventListener('touchstart',()=>document.body.classList.add('touch'),{once:true,passive:true});
let W,hero=null,tag=null,playing=false;const pl={x:0,y:2.3,z:6,vy:0,face:0,air:false,v:0}, view={yaw:Math.PI,pitch:.36,dist:10.5};
const start=()=>{W=World.build(scene,coarse);pano=W.snapshot(renderer,1200,800);fit();Tasks.W=W;$('#enter').disabled=false;$('#enter').textContent='出發探險';requestAnimationFrame(loop);};
// ---- 登入 ----
let ch=0,gr=7;const last=Save.last();
const radios=(box,items,cur,on)=>{box.innerHTML=items.map(i=>`<button type="button" role="radio" data-v="${i.v}" aria-checked="${i.v===cur}">${i.h}</button>`).join('');box.querySelectorAll('button').forEach(b=>b.onclick=()=>{box.querySelectorAll('button').forEach(x=>x.setAttribute('aria-checked',x===b));on(+b.dataset.v);});};
if(last){ch=last.char||0;gr=last.grade||7;}
radios($('#chars'),CHARS.map(c=>({v:c.id,h:`<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="14" y="40" width="32" height="20" rx="3" fill="${c.shirt}"/>${c.long?`<rect x="10" y="14" width="40" height="34" rx="4" fill="${c.hair}"/>`:''}<rect x="14" y="12" width="32" height="28" rx="4" fill="${c.skin}"/><rect x="12" y="6" width="36" height="12" rx="4" fill="${c.hair}"/><path d="M23 24v5M37 24v5" stroke="#1d1a18" stroke-width="3.500"/><path d="M26 34h8" stroke="#b3503f" stroke-width="2.500"/></svg>${c.name}`})),ch,v=>ch=v);
radios($('#grade'),[7,8,9].map(v=>({v,h:GRADES[v]})),gr,v=>gr=v);
if(CONFIG.CLASSES.length)$('#clsBox').innerHTML=`<select id="cls">${CONFIG.CLASSES.map(c=>`<option>${UI.esc(c)}</option>`).join('')}</select>`;
if(last){$('#cls').value=last.cls;$('#nm').value=last.name;}
$('#note').textContent=CONFIG.API?'用同樣的班級和名字登入，就能接續進度。':'進度會自動存在這台裝置的瀏覽器。';
if(CONFIG.HOME){$('#back').href=CONFIG.HOME;$('#back').hidden=false;}
$('#login').onsubmit=async e=>{e.preventDefault();const c=Save.norm($('#cls').value),n=Save.norm($('#nm').value);if(!c||!n)return;const b=$('#enter');b.disabled=true;b.textContent='登入中…';
 const[r,q]=await Promise.all([Save.open(c,n,gr),Save.questions()]);Tasks.qs=q;const d=r.data;d.char=ch;if(d.clock)World.clock.t=d.clock;if(d.pos&&allowed(d.pos[0],d.pos[1])){pl.x=d.pos[0];pl.z=d.pos[1];}else home();
 pl.y=ground(pl.x,pl.z);dress();$('#start').hidden=true;$('#hud').hidden=false;playing=true;Tasks.refresh();document.activeElement?.blur();
 if(r.isNew)UI.panel('歡迎來到自然探索島',`<p>這裡是島中央的實驗室。往南穿過拱門，就是<b>潮間帶海岸</b>。</p><p>跟著金色驚嘆號走，觀察現象、回答問題；撿到工具要帶回置物架登記。退潮時，海裡還會露出一條路！</p><p class="hint">${coarse?'左邊搖桿走路，滑動畫面轉視角。':'WASD 走路，空白鍵跳，E 互動，M 看地圖，拖曳畫面轉視角。'}</p><button class="go">開始探險</button>`).querySelector('.go').onclick=()=>UI.close();else UI.toast('歡迎回來，'+d.name+'！');};
Save.onStatus=s=>{if(s==='offline')UI.toast('連不上雲端，進度先存在這台裝置');if(s==='full')UI.toast('這台裝置無法存檔（可能是無痕模式）');};
function dress(){const d=Save.cur;if(hero)scene.remove(hero);hero=World.makeHero(CHARS[d.char]||CHARS[0],d.wear);scene.add(hero);if(tag?.name!==d.name){tag=World.nameTag(d.name);tag.name=d.name;}tag.position.y={light:3.5,straw:2.95,helmet:2.95,cap:2.8,captain:2.8}[d.wear.hat]||2.6;hero.add(tag);}Tasks.dress=dress;
function home(){Object.assign(pl,{x:0,z:9,vy:0,face:0});pl.y=ground(0,9);view.yaw=Math.PI;}Tasks.home=home;
// ---- 操作 ----
const keys={},mv={x:0,y:0};let jump=false;
addEventListener('keydown',e=>{if(!playing||UI.open||/INPUT|SELECT/.test(e.target.tagName))return;keys[e.code]=true;if(e.code==='Space'){jump=true;e.preventDefault();if(document.activeElement!==document.body)document.activeElement.blur();}if(e.code.startsWith('Arrow'))e.preventDefault();if(e.code==='KeyE'&&!e.repeat)interact();if(e.code==='KeyB'&&!e.repeat)Tasks.book();if(e.code==='KeyM'&&!e.repeat){stop();Tasks.map(pano,pl);}});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
const vEl=$('#view');let drag=null;vEl.addEventListener('pointerdown',e=>{if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{vEl.setPointerCapture(e.pointerId);}catch{}});
vEl.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const k=e.pointerType==='touch'?.0065:.0048;view.yaw-=(e.clientX-drag.x)*k;view.pitch=clamp(view.pitch+(e.clientY-drag.y)*k*.7,-.05,1.25);drag.x=e.clientX;drag.y=e.clientY;});
for(const k of['pointerup','pointercancel'])vEl.addEventListener(k,e=>{if(drag?.id===e.pointerId)drag=null;});vEl.addEventListener('wheel',e=>{view.dist=clamp(view.dist+e.deltaY*.01,5,20);},{passive:true});
const st=$('#stick'),kn=st.firstElementChild;let sid=null;const sm=e=>{const r=st.getBoundingClientRect(),R=r.width/2;let x=(e.clientX-r.left-R)/(R*.72),y=(e.clientY-r.top-R)/(R*.72);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}mv.x=x;mv.y=y;kn.style.transform=`translate(${x*R*.6}px,${y*R*.6}px)`;};
st.addEventListener('pointerdown',e=>{sid=e.pointerId;try{st.setPointerCapture(sid);}catch{}sm(e);});st.addEventListener('pointermove',e=>{if(e.pointerId===sid)sm(e);});for(const k of['pointerup','pointercancel','lostpointercapture'])st.addEventListener(k,()=>{sid=null;mv.x=mv.y=0;kn.style.transform='';});
$('#jump').addEventListener('pointerdown',e=>{e.preventDefault();jump=true;});$('#act').onclick=()=>interact();$('#bBook').onclick=()=>Tasks.book();$('#bMenu').onclick=()=>Tasks.menu();if(CONFIG.RANK===false){$('#bRank').remove();$('.tools').classList.add('two2');}else $('#bRank').onclick=()=>{stop();Tasks.rank();};
addEventListener('contextmenu',e=>{if(!/INPUT/.test(e.target.tagName))e.preventDefault();});
// ---- 移動範圍 ----
function allowed(x,z){const r=Math.hypot(x,z);return r<26.6||(z>20.8&&Math.abs(x)<44&&z<94);}
let warn=0;const say=t=>{const n=performance.now();if(n-warn>3500){warn=n;UI.toast(t);}};
function tryMove(nx,nz){const s=W.sky;
 if(!allowed(nx,nz)){const zn=ZONES.filter(q=>!q.open).sort((a,b)=>Math.hypot(a.x-nx,a.z-nz)-Math.hypot(b.x-nx,b.z-nz))[0];if(nz<20&&Math.hypot(zn.x-nx,zn.z-nz)<9)say(zn.name+'即將開放：'+zn.topic);return false;}
 for(const o of solids){const a=Math.hypot(nx-o.x,nz-o.z),b=Math.hypot(pl.x-o.x,pl.z-o.z);if(a<o.r+.42&&a<b)return false;}
 const h=ground(nx,nz,pl.y),dep=s.level-h,cur=s.level-ground(pl.x,pl.z,pl.y);if(dep>.85&&dep>cur){say(Math.hypot(nx-25,nz-66)<14?'漲潮了，等退潮再走分海步道':'水太深了，走不過去');return false;}
 if(h>pl.y+.95)return false;return true;}
// ---- 可互動的東西 ----
const spots=[{x:0,z:-7.2,r:3,t:'使用實驗工作台',f:()=>Tasks.bench()},{x:-5,z:-8.6,r:2.7,t:'登記工具（置物架）',f:()=>Tasks.shelf()},{x:5.2,z:-8.6,r:2.7,t:'打開造型衣櫃',f:()=>Tasks.shop()},{x:5,z:28,r:3.4,t:'和守門人阿潮說話',f:()=>Tasks.npc()},
 ...Object.keys(POINTS).map(k=>({x:POINTS[k].x,z:POINTS[k].z,r:POINTS[k].r,t:'觀察：'+POINTS[k].name,pt:k,f:()=>Tasks.point(k)}))];
let near=null,shown='',entered=null;
function interact(){if(UI.open||!near)return;near.f();}
function scan(){const d=Save.cur;
 for(const k in TOOLS)if(!d.tools[k]&&Math.hypot(pl.x-TOOLS[k].x,pl.z-TOOLS[k].z)<1.7){d.tools[k]='bag';UI.toast('撿到'+TOOLS[k].name+'！帶回實驗室登記','gold');Tasks.save();}
 for(const k in FINDS)if(!d.codex[k]&&Math.hypot(pl.x-FINDS[k][0],pl.z-FINDS[k][1])<1.9){Tasks.codex(k);Tasks.coins(5);Tasks.save();}
 let b=null,bd=1e9;for(const s of spots){const q=Math.hypot(pl.x-s.x,pl.z-s.z);if(q<s.r&&q<bd){bd=q;b=s;}}
 if(d.stones<6){const s=W.stones[d.stones],p=d.stones?W.stones[d.stones-1]:{x:s.x,z:s.z-2.6};if(Math.hypot(pl.x-p.x,pl.z-p.z)<1.9)b={t:`挑戰第 ${d.stones+1} 塊墊腳石`,f:()=>Tasks.stone()};}
 if(!d.chest&&Math.hypot(pl.x-LIGHT.x,pl.z-LIGHT.z+2.2)<2.6)b={t:'打開燈塔寶箱',f:()=>Tasks.chest()};
 near=b;const t=b?b.t:'';if(t!==shown){shown=t;const a=$('#act');a.hidden=!t;a.innerHTML=UI.esc(t)+'<kbd>E</kbd>';}
 // 第一次走近現象點自動跳出任務
 const k=b?.pt||null;if(k!==entered){entered=k;if(k&&!Tasks.done()[k]&&!UI.open){stop();b.f();}}
 const s=W.sky,n=s.lunar;if(Math.cos(s.moon)>.05){if(n>=14&&n<=16&&!d.codex.full){Tasks.codex('full');Tasks.save();}if(n>=7&&n<=9&&!d.codex.quarter){Tasks.codex('quarter');Tasks.save();}}}
const stop=()=>{for(const k in keys)keys[k]=false;mv.x=mv.y=0;};
// ---- 抬頭資訊與小地圖 ----
const mapEl=$('#map'),mg=mapEl.getContext('2d');let pano=null;
function drawMap(){const w=mapEl.width,h=mapEl.height,P=(x,z,y)=>{const p=pano.at(x,z,y);return[p[0]*w,p[1]*h];};mg.drawImage(pano.img,0,0,w,h);
 const dot=(x,z,r,c)=>{const p=P(x,z);mg.fillStyle=c;mg.strokeStyle='#fffdf3';mg.lineWidth=3;mg.beginPath();mg.arc(p[0],p[1],r,0,7);mg.stroke();mg.fill();};
 for(const k in POINTS)dot(POINTS[k].x,POINTS[k].z,6,Tasks.done()[k]?'#2c9a55':'#f2a900');
 const a=P(pl.x,pl.z,pl.y),b=P(pl.x+Math.sin(pl.face)*4,pl.z+Math.cos(pl.face)*4,pl.y),r=15+Math.sin(T*4)*3;
 mg.fillStyle='rgba(213,72,47,.3)';mg.beginPath();mg.arc(a[0],a[1],r+7,0,7);mg.fill();mg.save();mg.translate(a[0],a[1]);mg.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2);if(mapEl.clientWidth<150)mg.scale(1.7,1.7);mg.fillStyle='#d5482f';mg.strokeStyle='#fff';mg.lineWidth=6;mg.lineJoin='round';mg.beginPath();mg.moveTo(0,-17);mg.lineTo(12,12);mg.lineTo(0,6);mg.lineTo(-12,12);mg.closePath();mg.stroke();mg.fill();mg.restore();}
mapEl.parentElement.onclick=()=>{if(!UI.open){stop();Tasks.map(pano,pl);}};
// ---- 目標引導：在畫面內顯示距離，畫面外在邊緣指方向 ----
const gd=$('#guide'),gv=new THREE.Vector3();let tg=null;
function guide(){const d=tg?Math.hypot(tg.x-pl.x,tg.z-pl.z):0;if(!tg||UI.open||d<5){gd.hidden=true;return;}gd.hidden=false;
 const w=innerWidth,h=innerHeight,small=w<=760,low=h<=460,mx=small?62:88,top=low?100:small?262:200,etop=low?196:small?270:285,bot=low?100:small?250:130;
 gv.set(tg.x,ground(tg.x,tg.z)+5.8,tg.z).project(cam);const back=gv.z>1;let x=(gv.x+1)/2*w,y=(1-gv.y)/2*h;const cx=w/2,cy=(etop+h-bot)/2;
 const inside=!back&&x>mx&&x<w-mx&&y<h-bot;if(inside)y=Math.max(y,x>w-300?etop:top);else{let dx=x-cx,dy=y-cy;if(back){dx=-dx;dy=Math.abs(dy)+h*.3;}const k=Math.min((w/2-mx)/Math.max(1,Math.abs(dx)),((h-etop-bot)/2)/Math.max(1,Math.abs(dy)));x=cx+dx*k;y=cy+dy*k;gd.style.setProperty('--a',Math.atan2(dy,dx)+'rad');}
 gd.classList.toggle('off',!inside);gd.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;const t=(inside?'':tg.name+' ')+Math.round(d)+' 公尺',e=gd.lastElementChild;if(e.textContent!==t)e.textContent=t;}
function hud(){const s=W.sky;const n=Tasks.target(pl,s.level>.55);if(n?.key!==tg?.key)W.setBeacon(n);tg=n;Tasks.showGoal();const f=(s.level+.62)/1.48;$('#gauge').style.height=clamp(f*86+8,6,96)+'%';$('#tide').textContent=f>.94?'滿潮':f<.06?'乾潮':s.rising?'漲潮中':'退潮中';$('#time').textContent=World.hm(Math.floor(s.hour*60));$('#moon').textContent='農曆'+World.lunarName(s.lunar)+'　'+World.phaseName(s.lunar);drawMap();}
// ---- 主迴圈 ----
let t0=performance.now(),T=0,acc=0,hudT=0,saveT=0,slow=0,frames=0;
function step(dt){let ix=mv.x,iz=mv.y;if(keys.KeyA||keys.ArrowLeft)ix--;if(keys.KeyD||keys.ArrowRight)ix++;if(keys.KeyW||keys.ArrowUp)iz--;if(keys.KeyS||keys.ArrowDown)iz++;
 if(UI.open){ix=iz=0;jump=false;}let l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;l=1;}
 const wet=W.sky.level-ground(pl.x,pl.z,pl.y),sp=8.4*(wet>.25&&pl.y<W.sky.level+.3?.62:1);
 if(l>.08){const c=Math.cos(view.yaw),s=Math.sin(view.yaw),dx=(ix*c+iz*s)*sp*dt,dz=(-ix*s+iz*c)*sp*dt;if(tryMove(pl.x+dx,pl.z+dz)){pl.x+=dx;pl.z+=dz;}else if(tryMove(pl.x+dx,pl.z))pl.x+=dx;else if(tryMove(pl.x,pl.z+dz))pl.z+=dz;
  const a=Math.atan2(dx,dz);let q=a-pl.face;q=Math.atan2(Math.sin(q),Math.cos(q));pl.face+=q*Math.min(1,dt*13);
  if(!drag){const k=Math.sin(a+Math.PI-view.yaw);view.yaw+=k*dt*(coarse?1.5:1);}} // 鏡頭慢慢轉到角色背後
 pl.v=lerp(pl.v,l,Math.min(1,dt*10));const fl=Math.max(ground(pl.x,pl.z,pl.y),W.sky.level-.9);
 if(jump&&!pl.air){pl.vy=8.6;pl.air=true;}jump=false;
 if(pl.air||pl.y>fl+.35){pl.air=true;pl.vy-=23*dt;pl.y+=pl.vy*dt;if(pl.y<=fl&&pl.vy<=0){pl.y=fl;pl.vy=0;pl.air=false;}}else pl.y=lerp(pl.y,fl,Math.min(1,dt*18));}
const tgt=new THREE.Vector3();
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-t0)/1000);const real=now-t0;t0=now;T+=dt;
 if(document.hidden)return;W.update(T,playing&&!UI.open||!playing?dt:0,playing?pl:null);
 if(playing){step(dt);hero.position.set(pl.x,pl.y,pl.z);hero.rotation.y=pl.face;hero.userData.pose(T,pl.v,pl.air);
  acc+=dt;if(acc>.12){acc=0;if(!UI.open)scan();}hudT+=dt;if(hudT>.2){hudT=0;hud();}saveT+=dt;if(saveT>5){saveT=0;const d=Save.cur;d.pos=[+pl.x.toFixed(1),+pl.z.toFixed(1)];d.clock=World.clock.t;Save.write();}
  tgt.set(pl.x,pl.y+1.7,pl.z);const cp=Math.cos(view.pitch);let D=view.dist*(cam.aspect<.75?1.18:1);const px=Math.sin(view.yaw)*cp,pz=Math.cos(view.yaw)*cp,py=Math.sin(view.pitch);
  cam.position.set(tgt.x+px*D,tgt.y+py*D,tgt.z+pz*D);const mn=Math.max(terrain(cam.position.x,cam.position.z),W.sky.level)+.7;if(cam.position.y<mn)cam.position.y=mn;cam.lookAt(tgt);W.roof.visible=!(pl.z<1&&Math.hypot(pl.x,pl.z+4)<11);W.back.visible=cam.position.z>-11||pl.z<-13;
  // 裝置跟不上時自動降低解析度
  if(real<250){slow+=real;if(++frames===90){if(slow/90>30&&dpr>.8){dpr=Math.max(.75,dpr*.8);fit();}slow=frames=0;}}
 }else{const a=T*.05+.5;cam.position.set(Math.sin(a)*22+12,15,88+Math.cos(a)*10);cam.lookAt(innerWidth>760?-14:0,2,38);}
 cam.updateMatrixWorld();W.fade(cam);if(playing)guide();renderer.render(scene,cam);}
// 字型先載入，3D 裡的招牌文字才會用到
Promise.race([document.fonts?.load('40px Huninn','自然探索島潮汐').catch(()=>{}),new Promise(r=>setTimeout(r,1800))]).then(start);
window.Game={renderer,scene,cam,pl,view,World,allowed,scan,get W(){return W;},tryMove};
})();
