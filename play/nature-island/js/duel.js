// 島主比賽：碼頭的螃蟹船長「推船對決」（試玩版）
(function(){
const T=THREE,{box,cyl,mm,label,lerp,clamp}=World.kit?{...World.kit,lerp:World.lerp,clamp:World.clamp}:{};
const AT={x:20.5,z:48},SEA={x:2,z:80},CELL=.9,EDGE=7,MAX=8,LV=[.4,.55,.7]; // 船長答對的機率：每贏一次變強一級
const POWER={hit:3,combo:4,miss:1}; // 答對、連續答對、答錯時的推力
let W,A=null; // A＝進行中的比賽
function crab(){const g=new T.Group(),c='#e4573d',b=new T.Mesh(new T.SphereGeometry(.95,12,8),mm(c));b.scale.set(1.15,.72,.85);b.position.y=.95;b.castShadow=true;g.add(b,cyl(.62,.72,.12,'#f6dc9a',0,.95,.62,12));g.children[1].rotation.x=Math.PI/2;
 const arms=[];for(const s of[-1,1]){g.add(cyl(.06,.06,.5,c,s*.32,1.75,.35),box(.26,.26,.2,'#fffdf3',s*.32,2.05,.38),box(.12,.14,.06,'#1d1a18',s*.32,2.05,.5));for(let i=0;i<3;i++){const l=cyl(.08,.06,.9,c,s*(.95+i*.06),.42,.35-i*.4);l.rotation.z=s*.6;g.add(l);}
  const a=new T.Group();a.position.set(s*1.05,1.05,.35);const p1=box(.3,.75,.42,'#ff7a59',s*.42,.95,.1),p2=box(.22,.6,.36,'#ff7a59',s*.12,.98,.1);p1.rotation.z=-s*.18;p2.rotation.z=s*.2;const u=cyl(.12,.14,.75,c,s*.18,.3,0);u.rotation.z=-s*.5;a.add(u,p1,p2);g.add(a);arms.push(a);}
 g.add(box(.34,.06,.06,'#7a2418',0,1.12,.84),cyl(.6,.5,.26,'#fffdf3',0,2.42,0,12),cyl(.52,.52,.12,'#24506b',0,2.28,0,12),box(.7,.06,.34,'#24506b',0,2.22,.46),box(.16,.16,.05,'#ffcf33',0,2.42,.58));
 g.userData.wave=(t,k)=>arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*(Math.sin(t*k+i*2)*.22));return g;}
function boat(c,sail){const g=new T.Group();g.add(box(2,.7,4.6,'#fff4d6',0,.1,0),box(2.16,.18,4.8,c,0,.5,0),box(1.5,.1,3.9,'#8a5a35',0,.5,0),cyl(.07,.07,3.6,'#6e4526',0,2.2,-1.5),box(1.7,.55,.3,'#3b4a52',0,.25,2.35));const f=new T.Mesh(new T.ConeGeometry(1.1,2.2,3),mm(sail));f.scale.z=.08;f.position.set(.3,2.8,-1.5);g.add(f);return g;}
function arrow(c){const g=new T.Group(),m=new T.MeshBasicMaterial({color:c}),e=new T.MeshBasicMaterial({color:'#0d3a45'}),part=(mt,k)=>{const s=new T.Mesh(new T.BoxGeometry(1,.42+k,.3+k),mt),h=new T.Mesh(new T.ConeGeometry(.62+k,.9+k*1.6,4),mt);h.rotation.z=-Math.PI/2;return[s,h];};
 const a=part(m,0),b=part(e,.16);b.forEach(x=>x.position.z=-.4);g.add(...a,...b);g.userData.set=(n,dir)=>{const L=Math.max(.01,n*CELL-.9);g.visible=n>.05;for(const[s,h]of[a,b]){s.scale.x=L;s.position.x=-.85-L/2;h.position.x=-.45;}g.rotation.y=dir<0?Math.PI:0;b.forEach(x=>x.position.z=dir<0?.4:-.4);};return g;}
const lv=()=>Math.min(LV.length-1,(Save.cur.duel||{})[Save.cur.grade]||0),stars=n=>'★'.repeat(n+1)+'☆'.repeat(LV.length-1-n);
const Duel=window.Duel={AT,SEA,EDGE,LV,POWER,MAX,get on(){return!!A;},get state(){return A;},
 init(w,scene){W=w;const c=crab();c.scale.setScalar(1.25);c.position.set(AT.x,World.ground(AT.x,AT.z),AT.z);c.rotation.y=-2.4;scene.add(c);Duel.npc=c;World.solids.push({x:AT.x,z:AT.z,r:1.2});
  const l=label('螃蟹船長','碼頭島主・推船對決');l.position.set(AT.x,c.position.y+4.5,AT.z);scene.add(l);W.anim.push(t=>{c.userData.wave(t,3);c.position.y=World.ground(AT.x,AT.z)+Math.abs(Math.sin(t*2))*.08;});Duel.scene=scene;},
 // 一回合的推力與位移；pos 是兩船接觸點，往右為正
 round(s,ok,foe){s.combo=ok?s.combo+1:0;s.foeCombo=foe?s.foeCombo+1:0;const f=(o,c)=>!o?POWER.miss:c>1?POWER.combo:POWER.hit,me=f(ok,s.combo),him=f(foe,s.foeCombo),net=me-him;s.n++;s.pos=clamp(s.pos+net,-EDGE,EDGE);
  s.over=Math.abs(s.pos)>=EDGE||s.n>=MAX;s.win=s.over?Math.sign(s.pos):0;return{me,him,net};},
 fresh:()=>({n:0,pos:0,combo:0,foeCombo:0,over:false,win:0}),
 talk(){const d=Save.cur,n=(d.duel||{})[d.grade]||0;const b=UI.panel('碼頭島主 螃蟹船長',`<p class="say">「我的船從來沒被推出界過！敢不敢來比一場？」</p><ol class="flow" style="margin-top:12px"><li><b>答題出力</b><span>答對，你的船就用力推；連續答對，推力更大。</span></li><li><b>兩船對推</b><span>推力大的一方，會把對方往後推。推力一樣大，船就不會動。</span></li><li><b>推出界就贏</b><span>最多 ${MAX} 回合。時間到還沒分出勝負，就看誰推得比較遠。</span></li></ol><p class="center">船長實力　<b>${stars(lv())}</b>${n?`　你已經贏過 ${n} 次`:''}</p><button class="go">上船比賽</button>`);b.querySelector('.go').onclick=()=>{UI.close(true);start();};},
 // 每一格畫面：船的位置、箭頭、鏡頭
 tick(t,dt,cam){if(!A)return false;const k=Math.min(1,dt*2.6);A.x=lerp(A.x,A.to,k);A.fm=lerp(A.fm,A.f[0],Math.min(1,dt*7));A.fh=lerp(A.fh,A.f[1],Math.min(1,dt*7));const y=W.sky.level;
  [[A.me,-1],[A.him,1]].forEach(([b,s])=>{const lose=A.end&&A.end===s,x=SEA.x+A.x*CELL+s*2.5;b.r=lerp(b.r,lose&&Math.abs(A.x-A.to)<.5?1.15:0,Math.min(1,dt*2));b.g.position.set(x,y+W.waveY(x,SEA.z,t)+.1-b.r*.25,SEA.z);b.g.rotation.x=Math.sin(t*1.4+s)*.05+b.r;b.g.rotation.z=Math.sin(t*1.7+s)*.03;});
  A.me.a.position.set(SEA.x+A.x*CELL-.15,y+4.9,SEA.z);A.him.a.position.set(SEA.x+A.x*CELL+.15,y+4.9,SEA.z);A.me.a.userData.set(A.fm,1);A.him.a.userData.set(A.fh,-1);
  A.crab.userData.wave(t,A.f[1]?14:4);A.hero.userData.pose(t,0,false,!!A.f[0]||A.end===1);A.buoys.forEach((b,i)=>b.position.y=y+W.waveY(b.position.x,b.position.z,t)*2+.1);
  // 面板佔掉的地方要讓開，兩艘船永遠在看得到的區域中間
  const w=innerWidth,h=innerHeight,side=h<=460,r=UI.$('#panel').getBoundingClientRect(),pw=UI.open&&side?r.width+16:0,ph=UI.open&&!side?Math.min(h*.6,r.height+16):0;A.pw=lerp(A.pw??pw,pw,Math.min(1,dt*6));A.ph=lerp(A.ph??ph,ph,Math.min(1,dt*6));
  const fw=w-A.pw,fh=h-A.ph,D=clamp(Math.max((EDGE*CELL+5.2)/(fw/2),4.6/(fh/2))*(h/2)/Math.tan(cam.fov*Math.PI/360),14,70);
  cam.setViewOffset(w,h,A.pw/2,A.ph/2,w,h);const cx=SEA.x+A.x*CELL*.5;cam.position.set(cx+Math.sin(t*.2)*1.2,2.2+D*.3,SEA.z+D*.955);cam.lookAt(cx,2.2,SEA.z);return true;}};
function start(){const d=Save.cur,s=Duel.scene,rig=(c,sail,ry,who,col)=>{const g=new T.Group(),i=boat(c,sail);i.rotation.y=ry;who.position.set(0,.55,.5);i.add(who);g.add(i);const a=arrow(col);s.add(g,a);return{g,a,r:0};};
 const hero=World.makeHero(CHARS[d.char]||CHARS[0],Tasks.look());hero.scale.setScalar(1.15);const c=crab();c.scale.setScalar(.95);
 A={s:Duel.fresh(),x:0,to:0,f:[0,0],fm:0,fh:0,end:0,hero,crab:c,p:LV[lv()],buoys:[],qs:Bank.draw(Tasks.qs.filter(q=>Bank.POINTS.includes(q.p)),d.grade,MAX,{stats:d.stats})};
 A.me=rig('#23b5a9','#ffcf33',Math.PI/2,hero,'#ffcf33');A.him=rig('#e4573d','#24506b',-Math.PI/2,c,'#ff7a59');
 for(const x of[-1,1])for(const z of[-5,-2.5,2.5,5]){const b=new T.Mesh(new T.SphereGeometry(.42,10,8),mm(z%5?'#fffdf3':'#d5482f'));b.position.set(SEA.x+x*(EDGE*CELL+2.5),0,SEA.z+z);s.add(b);A.buoys.push(b);}
 document.body.classList.add('duel');UI.$('#toasts').innerHTML='';Duel.npc.visible=false;Tasks.showHero(false);ask();}
const lead=s=>s.pos===0?'目前平手':s.pos>0?`你領先，再推 ${EDGE-s.pos} 格就贏`:`船長領先，你離邊界剩 ${EDGE+s.pos} 格`;
function ask(){const s=A.s;A.f=[0,0];UI.ask(A.qs[s.n%A.qs.length],{title:'推船對決',head:`<div class="qhead"><b>第 ${s.n+1}／${MAX} 回合</b><span>${lead(s)}</span></div>`,where:'duel',next:'用力推！',done:push});}
function push(ok){const s=A.s,foe=Math.random()<A.p,r=Duel.round(s,ok,foe),g=Save.cur.grade;A.f=[r.me,r.him];A.to=s.pos;const out=Math.abs(s.pos)>=EDGE;if(out){A.end=s.win;A.to=s.pos*1.25;}
 const way=r.net>0?'向右，把船長往後推':'向左，你的船被往後推',a=Math.abs(r.net);
 const b=UI.panel('推船對決',`<div class="vs"><div><small>你${ok?s.combo>1?'連續答對':'答對了':'沒答對'}</small><b>推力 ${r.me}</b></div><i>${r.net>0?'＞':r.net<0?'＜':'＝'}</i><div class="foe"><small>船長${foe?s.foeCombo>1?'連續答對':'也答題成功':'答錯了'}</small><b>推力 ${r.him}</b></div></div>
 <p class="center">${r.net?`船${way} ${a} 格。`:'兩邊推力一樣大，船沒有移動。'}${g>7?`<br><span class="hint">合力＝${Math.max(r.me,r.him)}－${Math.min(r.me,r.him)}＝${a}${r.net?`，方向向${r.net>0?'右':'左'}`:'，兩力平衡'}（第四冊 6-1）</span>`:''}</p><button class="go">${s.over?'看結果':'下一回合'}</button>${s.over?'':'<p class="center"><button class="quit">不比了，回碼頭</button></p>'}`,{lock:true});
 const q=b.querySelector('.quit');if(q)q.onclick=stop;const n=b.querySelector('.go');n.disabled=true;setTimeout(()=>{n.disabled=false;},900);n.onclick=()=>{UI.close(true);s.over?finish():ask();};}
function finish(){const s=A.s,d=Save.cur,w=s.win>0;A.f=[0,0];const first=w&&!((d.duel??={})[d.grade]);if(w)d.duel[d.grade]=(d.duel[d.grade]||0)+1;const c=w?first?30:10:5;Tasks.coins(c);Tasks.save();
 const b=UI.panel(w?'你贏了！':s.win?'船長贏了':'平手！',`<p class="say">「${w?'哇！我的船第一次被推成這樣，算你厲害！':s.win?'哈哈，我的船很穩吧！練熟一點，再來挑戰我。':'不分上下！要不要再比一場？'}」</p><p class="center">獲得 <b>${c} 金幣</b>${w&&d.duel[d.grade]<LV.length?`<br>船長下次會更認真：${stars(lv())}`:''}</p><div class="two"><button data-a="again">再比一場</button><button data-a="back">回碼頭</button></div>`,{lock:true});
 b.querySelector('[data-a=again]').onclick=()=>{stop();start();};b.querySelector('[data-a=back]').onclick=stop;}
function stop(){if(!A)return;const s=Duel.scene,a=A;A=null;s.remove(a.me.g,a.him.g,a.me.a,a.him.a,...a.buoys);[a.me.g,a.him.g,a.me.a,a.him.a,...a.buoys].forEach(o=>o.traverse(m=>m.geometry?.dispose()));document.body.classList.remove('duel');Duel.npc.visible=true;Tasks.showHero(true);UI.close(true);}
})();
