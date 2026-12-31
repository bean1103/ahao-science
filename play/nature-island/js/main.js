// 主程式：畫面、操作、鏡頭、互動
(function(){
const {$}=UI, coarse=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&innerWidth<1100;
const fail=t=>{$('#enter').textContent='無法開始';$('#note').textContent=t;};
if(!window.THREE)return fail('3D 元件沒有載入，請檢查網路後重新整理。');
let renderer;try{renderer=new THREE.WebGLRenderer({canvas:$('#view'),antialias:!coarse,powerPreference:'high-performance'});}catch{return fail('這台裝置的瀏覽器不支援 3D（WebGL），請換用新版 Chrome、Safari 或 Edge。');}
const {clamp,lerp,LIGHT}=World, coast=new THREE.Scene(), cam=new THREE.PerspectiveCamera(58,1,.1,420);
let dpr=Math.min(devicePixelRatio||1,coarse?1.5:2);renderer.shadowMap.enabled=!coarse;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const fit=()=>{renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();};addEventListener('resize',fit);fit();
document.body.classList.toggle('touch',coarse);addEventListener('touchstart',()=>document.body.classList.add('touch'),{once:true,passive:true});
// ---- 兩個區域：海岸 coast、天空之城 sky。A＝現在的區域 ----
// inSky＝不在海岸（天空之城或火山島）；inVolc＝在火山島；isle＝目前那座島的地形
let scene=coast,W,K=null,VK=null,A=null,inSky=false,inVolc=false,isle=window.SkyCity,skyPano=null,volcPano=null,drop=null;
const ground=(x,z,y)=>inSky?isle.ground(x,z):World.ground(x,z,y),solids=()=>inSky?isle.solids:World.solids,level=()=>inSky?-99:W.sky.level;
let hero=null,tag=null,playing=false;const pl={x:0,y:2.3,z:6,vy:0,face:0,air:false,v:0}, view={yaw:Math.PI,pitch:.36,dist:10.5};
const start=()=>{A=W=World.build(coast,coarse);Duel.init(W,coast);pano=W.snapshot(renderer,1200,800);fit();Tasks.W=W;$('#enter').disabled=false;$('#enter').textContent='出發探險';requestAnimationFrame(loop);};
// ---- 登入 ----
let ch=0,gr=7;const last=Save.last();
const radios=(box,items,cur,on)=>{box.innerHTML=items.map(i=>`<button type="button" role="radio" data-v="${i.v}" aria-checked="${i.v===cur}">${i.h}</button>`).join('');box.querySelectorAll('button').forEach(b=>b.onclick=()=>{box.querySelectorAll('button').forEach(x=>x.setAttribute('aria-checked',x===b));on(+b.dataset.v);});};
if(last){ch=last.char||0;gr=last.grade||7;}
radios($('#chars'),CHARS.map(c=>({v:c.id,h:`<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="14" y="40" width="32" height="20" rx="3" fill="${c.shirt}"/>${c.long?`<rect x="10" y="14" width="40" height="34" rx="4" fill="${c.hair}"/>`:''}<rect x="14" y="12" width="32" height="28" rx="4" fill="${c.skin}"/><rect x="12" y="6" width="36" height="12" rx="4" fill="${c.hair}"/><path d="M23 24v5M37 24v5" stroke="#1d1a18" stroke-width="3.500"/><path d="M26 34h8" stroke="#b3503f" stroke-width="2.500"/></svg>${c.name}`})),ch,v=>ch=v);
radios($('#grade'),[7,8,9].map(v=>({v,h:GRADES[v]})),gr,v=>gr=v);
if(CONFIG.CLASSES.length)$('#clsBox').innerHTML=`<select id="cls">${CONFIG.CLASSES.map(c=>`<option>${UI.esc(c)}</option>`).join('')}</select>`;
if(last){$('#cls').value=last.cls;$('#nm').value=last.name;}
const badName=()=>{const m=$('#nmErr');m.textContent='這個名字不能使用，請換成座號或合適的暱稱。';m.hidden=false;$('#nm').setAttribute('aria-invalid','true');};
if(last?.blocked)badName();$('#nm').oninput=()=>{$('#nmErr').hidden=true;$('#nm').removeAttribute('aria-invalid');};
// 先選玩法：遊客試玩會收起班級和名字，也不存檔
let guest=0;const how=v=>{guest=v;$('#ident').hidden=!!v;$('#cls').disabled=$('#nm').disabled=!!v;if(v)$('#nmErr').hidden=true;$('#note').textContent=v?'不用填班級和名字。關掉或重新整理後，進度會清空，也不會上排行榜。':CONFIG.API?'用同樣的班級和名字登入，就能接續進度。':'進度會自動存在這台裝置的瀏覽器。';};
radios($('#how'),[{v:0,h:'班級登入<small>會保存進度</small>'},{v:1,h:'遊客試玩<small>不保存進度</small>'}],0,how);how(0);
if(CONFIG.HOME){$('#back').href=CONFIG.HOME;$('#back').hidden=false;}
const signIn=async open=>{const b=$('#enter');b.disabled=true;b.textContent='登入中…';
 const[r,q]=await Promise.all([open(),Save.questions()]);if(r.blocked){b.disabled=false;b.textContent='出發探險';badName();$('#nm').focus();$('#nm').select();return;}Tasks.qs=q;const d=r.data;d.char=ch;if(d.clock)World.clock.t=d.clock;if(d.pos&&allowed(d.pos[0],d.pos[1])){pl.x=d.pos[0];pl.z=d.pos[1];}else home();
 if(d.zone==='sky'&&Tasks.skyOpen()){setZone('sky');Object.assign(pl,SKY.land,{face:Math.PI});view.yaw=0;}
 pl.y=ground(pl.x,pl.z);dress();$('#start').hidden=true;$('#hud').hidden=false;playing=true;Tasks.skyGift();Tasks.sets();Tasks.refresh();document.activeElement?.blur();
 if(r.isNew)UI.panel('歡迎來到自然探索島',`<p>這裡是島中央的實驗室。往南穿過拱門，就是<b>潮間帶海岸</b>。</p><p>跟著金色驚嘆號走，觀察現象、回答問題；撿到工具要帶回置物架登記。退潮時，海裡還會露出一條路！</p><p class="hint">${coarse?'左邊搖桿走路，滑動畫面轉視角。':'WASD 走路，空白鍵跳，E 互動，M 看地圖，拖曳畫面轉視角。'}</p>${Save.isGuest?'<p class="hint">現在是遊客試玩：關掉或重新整理後，進度會清空，也不會上排行榜。</p>':''}<button class="go">開始探險</button>`).querySelector('.go').onclick=()=>UI.close();else UI.toast('歡迎回來，'+d.name+'！');};
$('#login').onsubmit=e=>{e.preventDefault();if($('#enter').disabled)return;if(guest)return signIn(()=>Save.guest(gr));const c=Save.norm($('#cls').value),n=Save.norm($('#nm').value);if(c&&n)signIn(()=>Save.open(c,n,gr));};
Save.onStatus=s=>{if(s==='blocked')return location.reload(); // 玩到一半才被禁用：回登入畫面換名字
 if(s==='offline')UI.toast('連不上雲端，進度先存在這台裝置');if(s==='full')UI.toast('這台裝置無法存檔（可能是無痕模式）');};
function dress(){const d=Save.cur,w=Tasks.look(),me=()=>World.makeHero(CHARS[d.char]||CHARS[0],w),tt=SETS[d.title]?.title,id=d.name+'|'+(tt||'');if(hero)hero.removeFromParent();hero=me();scene.add(hero);if(tag?.name!==id){tag=World.nameTag(d.name,tt);tag.name=id;}tag.position.y=SHOP[w.hat]?.tag||{light:3.5,straw:2.95,helmet:2.95,cap:2.8,captain:2.8}[w.hat]||2.6;hero.add(tag);K?.setHero(me);}
// 造型預覽圖：正面和背面並排，畫在小畫布上，卡冊和衣櫃用
const pics={};Tasks.pic=(wear,w=300,h=250)=>{const d=Save.cur,id=JSON.stringify([d.char,wear]);if(pics[id])return pics[id];const s=new THREE.Scene(),c=new THREE.PerspectiveCamera(26,w/h,.1,60),sun=new THREE.DirectionalLight('#fff4dc',2.1),r=2;sun.position.set(4,7,9);s.add(sun,new THREE.HemisphereLight('#ffffff','#b9c9c4',1.9));
 [-1.3,1.3].forEach((x,i)=>{const o=World.makeHero(CHARS[d.char]||CHARS[0],wear);o.position.x=x;o.rotation.y=i?Math.PI-.45:.4;o.userData.pose(1.2,0,false);s.add(o);});c.position.set(0,2.7,9.8);c.lookAt(0,1.75,0);
 const rt=new THREE.WebGLRenderTarget(w*r,h*r,{samples:4}),px=new Uint8Array(w*r*h*r*4),keep=renderer.getClearColor(new THREE.Color()),al=renderer.getClearAlpha(),sh=renderer.shadowMap.enabled;renderer.shadowMap.enabled=false;renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(s,c);renderer.readRenderTargetPixels(rt,0,0,w*r,h*r,px);renderer.setRenderTarget(null);renderer.setClearColor(keep,al);renderer.shadowMap.enabled=sh;rt.dispose();s.traverse(m=>m.geometry?.dispose());
 const cv=document.createElement('canvas');cv.width=w*r;cv.height=h*r;const g=cv.getContext('2d'),im=g.createImageData(w*r,h*r),row=w*r*4,enc=v=>{v/=255;return 255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055);},lut=Uint8Array.from({length:256},(_,i)=>enc(i));
 for(let y=0;y<h*r;y++)for(let x=0;x<row;x++){const v=px[(h*r-1-y)*row+x];im.data[y*row+x]=x%4===3?v:lut[v];}g.putImageData(im,0,0);return pics[id]=cv.toDataURL();};
Tasks.dress=dress;Tasks.showHero=v=>{if(hero)hero.visible=v;if(v)cam.clearViewOffset();};
function home(){if(inSky)setZone('coast');Object.assign(pl,{x:0,z:9,vy:0,face:0});pl.y=ground(0,9);view.yaw=Math.PI;}Tasks.home=home;
// ---- 切換區域 ----
function setZone(z){inVolc=z==='volc';inSky=z!=='coast';isle=inVolc?Volcano:SkyCity;if(inVolc&&!VK){VK=Volcano.build(new THREE.Scene(),coarse);Quake.init(VK);volcPano=VK.snapshot(renderer,1200,800);fit();Tasks.VK=VK;}
 if(z==='sky'&&!K){K=SkyCity.build(new THREE.Scene(),coarse);Mirror.init(K);if(Tasks.volcShow())dock();skyPano=K.snapshot(renderer,1200,800);fit();Tasks.K=K;}
 A=inVolc?VK:inSky?K:W;scene=inSky?A.scene:coast;Tasks.inSky=inSky;Tasks.inVolc=inVolc;tg=null;entered=null;near=null;shown='';$('#act').hidden=true;W.setBeacon(null);K?.setBeacon(null);VK?.setBeacon(null);document.body.classList.toggle('sky',inSky);
 const d=Save.cur;d.zone=inVolc?'sky':z;if(hero){scene.add(hero);dress();}A.update(T,0,pl);Tasks.refresh();}
// 天空之城岩柱上的熱氣球，通往火山島；完成任務前只有說明牌
function dock(){const b=Volcano.balloon(coarse),p=VOLC.dock,ls=[K.tag('熱氣球','前往火山島'),K.tag('熱氣球',`完成 ${VOLC.need} 個天空任務就會出現`)],wall={x:p.x,z:p.z,r:.95};b.scale.setScalar(.8);b.position.set(p.x,.05,p.z);for(const l of ls){l.position.set(p.x-.6,3.4,p.z-1.6);l.scale.multiplyScalar(.8);}const gs=ls.map(l=>new THREE.Group().add(l));K.scene.add(b,...gs);let on=null; // 牌子本身的顯示由距離控制，所以開關放在外層
 K.setDock=v=>{if(v===on)return;on=v;b.visible=gs[0].visible=v;gs[1].visible=!v;const i=SkyCity.solids.indexOf(wall);if(v&&i<0)SkyCity.solids.push(wall);if(!v&&i>=0)SkyCity.solids.splice(i,1);
  const q=Math.hypot(pl.x-p.x,pl.z-p.z);if(v&&inSky&&!inVolc&&q<1.6){pl.x=VOLC.dock.x-2.6;pl.z=VOLC.dock.z-2;}};K.setDock(Tasks.volcOpen());}
const wait=ms=>new Promise(r=>setTimeout(r,ms)),cloud=$('#cloud');
// 開場影片：只在第一次進入天空之城時播。放不出來（省電模式、沒網路、太慢）就只用白雲轉場
// 直式手機用 opening-tall，才看得到整座島
let film=null,filming=false;const tall=()=>innerWidth<innerHeight*.9;
function pickFilm(){const t=tall()?'-tall':'';film.dataset.t=t;film.poster=`sky/video/poster${t}.webp?v=2`;film.src=`sky/video/opening${t}.mp4?v=2`;}
function loadFilm(){if(film||matchMedia('(prefers-reduced-motion:reduce)').matches)return;film=document.createElement('video');Object.assign(film,{muted:true,playsInline:true,preload:'auto'});pickFilm();film.setAttribute('muted','');film.setAttribute('playsinline','');film.setAttribute('aria-hidden','true');cloud.prepend(film);film.load();}
async function playFilm(skip){loadFilm();const v=film;if(!v)return wait(1900);if(v.dataset.t!==(tall()?'-tall':'')){pickFilm();v.load();}let quit=false;skip.then(()=>quit=true);
 const can=new Promise(r=>{if(v.readyState>=4)r(true);v.oncanplaythrough=()=>r(true);v.onerror=()=>r(false);});
 const ok=(await Promise.all([Promise.race([can,wait(6000).then(()=>v.readyState>=3),skip]),Promise.race([wait(1500),skip])]))[0];
 if(ok&&!quit)try{await Promise.race([v.play(),wait(2000).then(()=>{throw 0;})]);cloud.classList.add('film');await wait(300);filming=true;
  const again=()=>{if(!document.hidden&&!v.ended)v.play().catch(()=>{});};document.addEventListener('visibilitychange',again);
  await Promise.race([new Promise(r=>v.onended=r),new Promise(r=>v.onerror=r),wait(14000),skip]);document.removeEventListener('visibilitychange',again);}catch{}
 filming=false;cloud.classList.remove('first');cloud.classList.remove('film');await wait(350);v.pause();v.removeAttribute('src');v.load();v.remove();film=null;}
// 白雲轉場：先變白並換好場景，第一次再播影片（以全白結束），最後降臨
async function travel(z){if(drop||cloud.classList.contains('up'))return;stop();const volc=z==='volc',back=inVolc,sky=z==='sky'&&!back,d=Save.cur,first=sky&&!d.skySeen;cloud.classList.toggle('first',first);cloud.classList.add('up');$('#toasts').innerHTML='';drop={y:pl.y,v:0,hold:true};await wait(700);
 setZone(z);const p=volc?VOLC.land:back?{x:VOLC.dock.x-2.6,z:VOLC.dock.z-2}:sky?SKY.land:{x:SKY.gate.x,z:SKY.gate.z-3.6};Object.assign(pl,{x:p.x,z:p.z,vy:0,v:0,air:false,face:sky||volc||back?Math.PI:0});view.yaw=sky||volc||back?0:Math.PI;view.pitch=sky?.4:volc?.24:.36;if(sky||volc)view.dist=Math.max(view.dist,13);const fl=ground(pl.x,pl.z);
 if(sky){d.skySeen=1;Save.write();}drop=sky||volc?{t:0,len:first?3.2:1.8,from:first?20:9,fl,hold:true}:null;pl.y=fl+(drop?drop.from:0);
 if(first)await playFilm(new Promise(r=>$('#cloudGo').onclick=()=>r(false)));else await wait(250);
 if(drop)drop.hold=false;cloud.classList.remove('up');}
// ---- 操作 ----
const keys={},mv={x:0,y:0};let jump=false;
addEventListener('keydown',e=>{if(!playing||UI.open||/INPUT|SELECT/.test(e.target.tagName))return;keys[e.code]=true;if(e.code==='Space'){jump=true;e.preventDefault();if(document.activeElement!==document.body)document.activeElement.blur();}if(e.code.startsWith('Arrow'))e.preventDefault();if(e.code==='KeyE'&&!e.repeat)interact();if(e.code==='KeyB'&&!e.repeat)Tasks.book();if(e.code==='KeyM'&&!e.repeat)openMap();});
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
 if(inSky){const h=ground(nx,nz);if(h===isle.VOID||h>pl.y+.95)return false;for(const o of solids()){const a=Math.hypot(nx-o.x,nz-o.z);if(a<o.r+.42&&a<Math.hypot(pl.x-o.x,pl.z-o.z))return false;}return true;}
 if(!allowed(nx,nz)){const zn=ZONES.filter(q=>!q.open).sort((a,b)=>Math.hypot(a.x-nx,a.z-nz)-Math.hypot(b.x-nx,b.z-nz))[0];if(nz<20&&Math.hypot(zn.x-nx,zn.z-nz)<9)say(zn.name+'即將開放：'+zn.topic);return false;}
 for(const o of solids()){const a=Math.hypot(nx-o.x,nz-o.z),b=Math.hypot(pl.x-o.x,pl.z-o.z);if(a<o.r+.42&&a<b)return false;}
 const h=ground(nx,nz,pl.y),dep=s.level-h,cur=s.level-ground(pl.x,pl.z,pl.y);if(dep>.85&&dep>cur){say(Math.hypot(nx-25,nz-66)<14?'漲潮了，等退潮再走分海步道':'水太深了，走不過去');return false;}
 if(h>pl.y+.95)return false;return true;}
// ---- 可互動的東西 ----
const spots=[{...SKY.gate,r:2.6,gate:1,f:()=>Tasks.skyOpen()?travel('sky'):UI.toast(`再完成 ${Tasks.skyLeft()} 個海岸任務，光柱就會亮起來`)},{x:0,z:-7.2,r:3,t:'使用實驗工作台',f:()=>Tasks.bench()},{x:-5,z:-8.6,r:2.7,t:'登記工具（置物架）',f:()=>Tasks.shelf()},{x:5.2,z:-8.6,r:2.7,t:'打開造型衣櫃',f:()=>Tasks.shop()},{x:5,z:28,r:3.4,t:'和守門人阿潮說話',f:()=>Tasks.npc()},{...Duel.AT,r:3.6,t:'和螃蟹船長比賽',f:()=>{stop();Duel.talk();}},
 ...Object.keys(POINTS).map(k=>({x:POINTS[k].x,z:POINTS[k].z,r:POINTS[k].r,t:'觀察：'+POINTS[k].name,pt:k,f:()=>Tasks.point(k)}))];
const skySpots=[{...SKY.back,r:2.3,t:'走進光柱，回到海岸',f:()=>travel('coast')},{...Mirror.AT,r:2.8,t:'和守塔人比賽',f:()=>{stop();Mirror.talk();}},...Object.keys(SKY_POINTS).map(k=>({...SKY_POINTS[k],t:'觀察：'+SKY_POINTS[k].name,pt:k,f:()=>{stop();Tasks.skyPoint(k);}}))];
const volcSpots=[{...VOLC.balloon,r:2.7,t:'搭熱氣球回天空之城',f:()=>travel('sky')},{...Quake.AT,r:2.6,t:'和地質隊長比賽',f:()=>{stop();Quake.talk();}},...Object.keys(VOLC_POINTS).map(k=>({...VOLC_POINTS[k],t:'觀察：'+VOLC_POINTS[k].name,pt:k,f:()=>{stop();Tasks.volcPoint(k);}}))];
if(Tasks.volcShow())skySpots.push({x:VOLC.dock.x,z:VOLC.dock.z,r:2.8,get t(){return Tasks.volcOpen()?'搭熱氣球前往火山島':'查看停靠處';},f:()=>Tasks.volcOpen()?travel('volc'):UI.toast(`再完成 ${Tasks.volcLeft()} 個天空之城的現象點，熱氣球就會出現`)});
let near=null,shown='',entered=null;
function interact(){if(UI.open||!near||drop)return;near.f();}
function setNear(b){near=b;const t=b?b.t:'';if(t!==shown){shown=t;const a=$('#act');a.hidden=!t;a.innerHTML=UI.esc(t)+'<kbd>E</kbd>';}}
function closest(l){let b=null,bd=1e9;for(const s of l){const q=Math.hypot(pl.x-s.x,pl.z-s.z);if(q<s.r&&q<bd){bd=q;b=s;}}return b;}
function scan(){const d=Save.cur;if(inSky){const b=closest(inVolc?volcSpots:skySpots),k=b?.pt||null;setNear(b);if(k!==entered){entered=k;if(k&&!(inVolc?Tasks.volcDone():Tasks.skyDone())[k]&&!UI.open&&!drop)b.f();}return;}if(!film&&!d.skySeen&&Tasks.skyOpen()&&Math.hypot(pl.x-SKY.gate.x,pl.z-SKY.gate.z)<22)loadFilm();spots[0].t=Tasks.skyOpen()?'走進光柱，前往天空之城':'查看天空光柱';
 for(const k in TOOLS)if(!d.tools[k]&&Math.hypot(pl.x-TOOLS[k].x,pl.z-TOOLS[k].z)<1.7){d.tools[k]='bag';UI.toast('撿到'+TOOLS[k].name+'！帶回實驗室登記','gold');Tasks.save();}
 for(const k in FINDS)if(!d.codex[k]&&Math.hypot(pl.x-FINDS[k][0],pl.z-FINDS[k][1])<1.9){Tasks.codex(k);Tasks.coins(5);Tasks.save();}
 let b=closest(spots);
 if(d.stones<6){const s=W.stones[d.stones],p=d.stones?W.stones[d.stones-1]:{x:s.x,z:s.z-2.6};if(Math.hypot(pl.x-p.x,pl.z-p.z)<1.9)b={t:`挑戰第 ${d.stones+1} 塊墊腳石`,f:()=>Tasks.stone()};}
 if(!d.chest&&Math.hypot(pl.x-LIGHT.x,pl.z-LIGHT.z+2.2)<2.6)b={t:'打開燈塔寶箱',f:()=>Tasks.chest()};
 setNear(b);
 // 第一次走近現象點自動跳出任務
 const k=b?.pt||null;if(k!==entered){entered=k;if(k&&!Tasks.done()[k]&&!UI.open){stop();b.f();}}
 const s=W.sky,n=s.lunar;if(Math.cos(s.moon)>.05){if(n>=14&&n<=16&&!d.codex.full){Tasks.codex('full');Tasks.save();}if(n>=7&&n<=9&&!d.codex.quarter){Tasks.codex('quarter');Tasks.save();}}}
const stop=()=>{for(const k in keys)keys[k]=false;mv.x=mv.y=0;};
// ---- 抬頭資訊與小地圖 ----
const mapEl=$('#map'),mg=mapEl.getContext('2d');let pano=null;
function drawMap(){const pn=inVolc?volcPano:inSky?skyPano:pano,w=mapEl.width,h=mapEl.height,P=(x,z,y)=>{const p=pn.at(x,z,y);return[p[0]*w,p[1]*h];};mg.drawImage(pn.img,0,0,w,h);
 const dot=(x,z,r,c)=>{const p=P(x,z);mg.fillStyle=c;mg.strokeStyle='#fffdf3';mg.lineWidth=3;mg.beginPath();mg.arc(p[0],p[1],r,0,7);mg.stroke();mg.fill();};
 if(inVolc)for(const k in VOLC_POINTS)dot(VOLC_POINTS[k].x,VOLC_POINTS[k].z,7,Tasks.volcDone()[k]?'#2c9a55':'#f2a900');else if(inSky)for(const k in SKY_POINTS)dot(SKY_POINTS[k].x,SKY_POINTS[k].z,7,Tasks.skyDone()[k]?'#2c9a55':'#f2a900');else for(const k in POINTS)dot(POINTS[k].x,POINTS[k].z,6,Tasks.done()[k]?'#2c9a55':'#f2a900');
 const a=P(pl.x,pl.z,pl.y),b=P(pl.x+Math.sin(pl.face)*4,pl.z+Math.cos(pl.face)*4,pl.y),r=15+Math.sin(T*4)*3;
 mg.fillStyle='rgba(213,72,47,.3)';mg.beginPath();mg.arc(a[0],a[1],r+7,0,7);mg.fill();mg.save();mg.translate(a[0],a[1]);mg.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2);if(mapEl.clientWidth<150)mg.scale(1.7,1.7);mg.fillStyle='#d5482f';mg.strokeStyle='#fff';mg.lineWidth=6;mg.lineJoin='round';mg.beginPath();mg.moveTo(0,-17);mg.lineTo(12,12);mg.lineTo(0,6);mg.lineTo(-12,12);mg.closePath();mg.stroke();mg.fill();mg.restore();}
const openMap=()=>{if(UI.open||drop)return;stop();inVolc?Tasks.volcMap(volcPano,pl):inSky?Tasks.skyMap(skyPano,pl):Tasks.map(pano,pl);};mapEl.parentElement.onclick=openMap;
// ---- 目標引導：在畫面內顯示距離，畫面外在邊緣指方向 ----
const gd=$('#guide'),gv=new THREE.Vector3();let tg=null;
function guide(){const d=tg?Math.hypot(tg.x-pl.x,tg.z-pl.z):0;if(!tg||UI.open||drop||d<5){gd.hidden=true;return;}gd.hidden=false;
 const w=innerWidth,h=innerHeight,small=w<=760,low=h<=460,mx=small?62:88,top=low?100:small?262:200,etop=low?196:small?270:285,bot=low?100:small?250:130;
 gv.set(tg.x,ground(tg.x,tg.z)+5.8,tg.z).project(cam);const back=gv.z>1;let x=(gv.x+1)/2*w,y=(1-gv.y)/2*h;const cx=w/2,cy=(etop+h-bot)/2;
 const inside=!back&&x>mx&&x<w-mx&&y<h-bot;if(inside)y=Math.max(y,x>w-300?etop:top);else{let dx=x-cx,dy=y-cy;if(back){dx=-dx;dy=Math.abs(dy)+h*.3;}const k=Math.min((w/2-mx)/Math.max(1,Math.abs(dx)),((h-etop-bot)/2)/Math.max(1,Math.abs(dy)));x=cx+dx*k;y=cy+dy*k;gd.style.setProperty('--a',Math.atan2(dy,dx)+'rad');}
 gd.classList.toggle('off',!inside);gd.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;const t=(inside?'':tg.name+' ')+Math.round(d)+' 公尺',e=gd.lastElementChild;if(e.textContent!==t)e.textContent=t;}
function hud(){const s=A.sky;const n=inVolc?Tasks.volcTarget(pl):inSky?Tasks.skyTarget(pl):Tasks.target(pl,s.level>.55);if(n?.key!==tg?.key)A.setBeacon(n);tg=n;Tasks.showGoal();const f=(s.level+.62)/1.48;$('#gauge').style.height=clamp(f*86+8,6,96)+'%';$('#tide').textContent=inVolc?'火山島':inSky?'天空之城':f>.94?'滿潮':f<.06?'乾潮':s.rising?'漲潮中':'退潮中';$('#time').textContent=World.hm(Math.floor(s.hour*60));$('#moon').textContent='農曆'+World.lunarName(s.lunar)+'　'+World.phaseName(s.lunar);drawMap();}
// ---- 主迴圈 ----
let t0=performance.now(),T=0,acc=0,hudT=0,saveT=0,slow=0,frames=0;
function step(dt){let ix=mv.x,iz=mv.y;if(keys.KeyA||keys.ArrowLeft)ix--;if(keys.KeyD||keys.ArrowRight)ix++;if(keys.KeyW||keys.ArrowUp)iz--;if(keys.KeyS||keys.ArrowDown)iz++;
 if(UI.open){ix=iz=0;jump=false;}let l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;l=1;}
 const wet=level()-ground(pl.x,pl.z,pl.y),sp=8.4*(wet>.25&&pl.y<level()+.3?.62:1);
 if(l>.08){const c=Math.cos(view.yaw),s=Math.sin(view.yaw),dx=(ix*c+iz*s)*sp*dt,dz=(-ix*s+iz*c)*sp*dt;if(tryMove(pl.x+dx,pl.z+dz)){pl.x+=dx;pl.z+=dz;}else if(tryMove(pl.x+dx,pl.z))pl.x+=dx;else if(tryMove(pl.x,pl.z+dz))pl.z+=dz;
  const a=Math.atan2(dx,dz);let q=a-pl.face;q=Math.atan2(Math.sin(q),Math.cos(q));pl.face+=q*Math.min(1,dt*13);
  if(!drag){const k=Math.sin(a+Math.PI-view.yaw);view.yaw+=k*dt*(coarse?1.5:1);}} // 鏡頭慢慢轉到角色背後
 pl.v=lerp(pl.v,l,Math.min(1,dt*10));const fl=Math.max(ground(pl.x,pl.z,pl.y),level()-.9);
 if(jump&&!pl.air){pl.vy=8.6;pl.air=true;}jump=false;
 if(pl.air||pl.y>fl+.35){pl.air=true;pl.vy-=23*dt;pl.y+=pl.vy*dt;if(pl.y<=fl&&pl.vy<=0){pl.y=fl;pl.vy=0;pl.air=false;}}else pl.y=lerp(pl.y,fl,Math.min(1,dt*18));}
// 降臨：沿著光柱慢慢落下，越接近地面越慢
function fallIn(dt){if(drop.hold||drop.t===undefined)return;drop.t+=dt/drop.len;const k=Math.min(1,drop.t);pl.y=drop.fl+drop.from*Math.pow(1-k,2);pl.air=k<.93;if(k>=1){drop=null;pl.air=false;pl.vy=0;}}
const tgt=new THREE.Vector3();
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-t0)/1000);const real=now-t0;t0=now;T+=dt;
 if(document.hidden||filming)return;A.update(T,playing&&!UI.open||!playing?dt:0,playing?pl:null);
 if(playing){if(drop)fallIn(dt);else step(dt);hero.position.set(pl.x,pl.y,pl.z);hero.rotation.y=pl.face;hero.userData.pose(T,pl.v,pl.air);
  acc+=dt;if(acc>.12){acc=0;if(!UI.open&&!drop)scan();if(!UI.open&&!drop&&!Duel.on&&Tasks.pend.length){stop();Tasks.setShow();}}hudT+=dt;if(hudT>.2){hudT=0;hud();}saveT+=dt;if(saveT>5){saveT=0;const d=Save.cur;if(!inSky)d.pos=[+pl.x.toFixed(1),+pl.z.toFixed(1)];d.clock=World.clock.t;Save.write();}
  if(!Duel.tick(T,dt,cam)){tgt.set(pl.x,pl.y+1.7,pl.z);const cp=Math.cos(view.pitch);let D=view.dist*(cam.aspect<.75?1.18:1);const px=Math.sin(view.yaw)*cp,pz=Math.cos(view.yaw)*cp,py=Math.sin(view.pitch);
  cam.position.set(tgt.x+px*D,tgt.y+py*D,tgt.z+pz*D);const mn=(inVolc?Volcano.floor(cam.position.x,cam.position.z):inSky?ground(cam.position.x,cam.position.z):Math.max(World.terrain(cam.position.x,cam.position.z),W.sky.level))+.7;if(cam.position.y<mn)cam.position.y=mn;cam.lookAt(tgt);if(!inSky)W.roof.visible=!(pl.z<1&&Math.hypot(pl.x,pl.z+4)<11);W.back.visible=cam.position.z>-11||pl.z<-13;}
  // 裝置跟不上時自動降低解析度
  if(real<250){slow+=real;if(++frames===90){if(slow/90>30&&dpr>.8){dpr=Math.max(.75,dpr*.8);fit();}slow=frames=0;}}
 }else{const a=T*.05+.5;cam.position.set(Math.sin(a)*22+12,15,88+Math.cos(a)*10);cam.lookAt(innerWidth>760?-14:0,2,38);}
 cam.updateMatrixWorld();A.fade(cam);if(playing)guide();renderer.render(scene,cam);}
// 字型先載入，3D 裡的招牌文字才會用到
Promise.race([document.fonts?.load('40px Huninn','自然探索島潮汐').catch(()=>{}),new Promise(r=>setTimeout(r,1800))]).then(start);
window.Game={renderer,scene,cam,pl,view,World,allowed,scan,get W(){return W;},get K(){return K;},get inSky(){return inSky;},get inVolc(){return inVolc;},get VK(){return VK;},get busy(){return!!drop;},travel,setZone,tryMove,stop};
})();
