// 島主比賽：天空之城的守塔人「光線對射」（試玩版）
(function(){
const T=THREE,{box,cyl,mm}=World.kit,AT={x:23.5,z:5.5},N=5,ROW=2,NM=9,DIST=3,NEED=2,MAX=10,LV=[.6,.8,.95]; // LV＝守塔人答對的機率，每贏一次變強一級
const R=Math.random,pick=n=>R()*n|0;
// ---- 盤面：0 沒有鏡子、1 是「／」、2 是「＼」。光從左邊第 3 列射進來，碰到 45 度的鏡子轉 90 度 ----
function trace(m){let x=0,y=ROW,dx=1,dy=0;const p=[[-.8,ROW]];while(x>=0&&x<N&&y>=0&&y<N){const c=m[y*N+x];if(c){p.push([x,y]);[dx,dy]=c===1?[-dy,-dx]:[dy,dx];}x+=dx;y+=dy;}p.push([x-dx*.2,y-dy*.2]);return{p,x,y};}
// 1＝照到守塔人的水晶（上方），-1＝照到學生的水晶（下方）
const hit=(b,m)=>{const e=trace(m);return e.y<0&&e.x===b.top?1:e.y>=N&&e.x===b.bot?-1:0;};
const turn=(m,l)=>{const n=m.slice();l.forEach(i=>n[i]=3-n[i]);return n;};
function dist(b,m,w){let best=9;for(let k=0;k<1<<NM;k++){let c=0;for(let t=k;t;t&=t-1)c++;if(c<best&&hit(b,turn(m,b.ix.filter((_,j)=>k>>j&1)))===w)best=c;}return best;}
// 公平的盤面：兩邊都剛好要轉 3 面鏡子
function make(){for(;;){const m=Array(N*N).fill(0),ix=[];while(ix.length<NM){const i=pick(N*N);if(!m[i]){m[i]=1+pick(2);ix.push(i);}}const b={m,ix,top:pick(N),bot:pick(N)};if(!hit(b,m)&&dist(b,m,1)===DIST&&dist(b,m,-1)===DIST)return b;}}
function foeMove(b){let best=99,r=b.ix[0];for(const i of b.ix){const n=turn(b.m,[i]),h=hit(b,n),s=h===-1?-1:h===1?50:dist(b,n,-1)+R()*.1;if(s<best){best=s;r=i;}}return r;}
let A=null;const wins=()=>(Save.cur.tower||{})[Save.cur.grade]||0,lv=()=>Math.min(LV.length-1,wins()),stars=n=>'★'.repeat(n+1)+'☆'.repeat(LV.length-1-n);
window.Mirror={AT,NEED,MAX,DIST,LV,trace,hit,turn,dist,make,foeMove,get state(){return A;},
 init(K){const n=World.makeHero({skin:'#f0c9a0',hair:'#f4f1ea',shirt:'#3f5bd0',pants:'#2b3f8f'},{}),h=2.4;n.add(box(.9,.75,.5,'#3f5bd0',0,.55,-.02),box(.34,.42,.1,'#f4f1ea',0,1.62,.4));const hat=new T.Mesh(new T.ConeGeometry(.52,1.1,12),mm('#2b3f8f'));hat.position.y=h+.55;n.add(hat,cyl(.8,.8,.08,'#2b3f8f',0,h+.02,0,16),cyl(.05,.05,2.7,'#e0a63a',.85,1.35,.35));
  const g=new T.Mesh(new T.OctahedronGeometry(.3,0),new T.MeshBasicMaterial({color:'#9af0ff'}));g.position.set(.85,2.95,.35);n.add(g);const y=SkyCity.ground(AT.x,AT.z);n.position.set(AT.x,y,AT.z);n.rotation.y=-1.5;n.scale.setScalar(1.15);K.scene.add(n);SkyCity.solids.push({x:AT.x,z:AT.z,r:.8});
  const l=K.tag('守塔人','天空島主・光線對射');l.position.set(AT.x,y+5,AT.z);K.scene.add(l);K.anim.push(t=>{n.userData.pose(t,0,false,false);g.rotation.y=t*2;g.position.y=2.95+Math.sin(t*2)*.08;});},
 talk(){const n=wins(),b=UI.panel('天空島主 守塔人',`<p class="say">「這座塔的光，只聽我的話。你能用鏡子把光搶走嗎？」</p><ol class="flow" style="margin-top:12px"><li><b>答題</b><span>答對可以轉 2 面鏡子，答錯只能轉 1 面。</span></li><li><b>轉鏡子</b><span>光碰到鏡子會轉彎。把光引到上面守塔人的紅水晶。</span></li><li><b>先命中 ${NEED} 次就贏</b><span>守塔人也會轉鏡子，想照到你的綠水晶。最多 ${MAX} 回合。</span></li></ol><p class="center">守塔人實力　<b>${stars(lv())}</b>${n?`　你已經贏過 ${n} 次`:''}</p><button class="go">開始比賽</button>`);b.querySelector('.go').onclick=()=>{UI.close(true);start();};}};
function start(){const d=Save.cur;A={b:make(),n:0,me:0,foe:0,p:LV[lv()],qs:Bank.draw(Tasks.qs.filter(q=>Bank.SKYP.includes(q.p)),d.grade,MAX,{stats:d.stats})};ask();}
const score=()=>`<span class="hits">你 ${'◆'.repeat(A.me)+'◇'.repeat(NEED-A.me)}　守塔人 ${'◆'.repeat(A.foe)+'◇'.repeat(NEED-A.foe)}</span>`,head=()=>`<div class="qhead"><b>第 ${A.n}／${MAX} 回合</b>${score()}</div>`;
function ask(){A.n++;UI.ask(A.qs[(A.n-1)%A.qs.length],{title:'光線對射',head:head(),where:'light',next:'去轉鏡子',done:ok=>play(ok?2:1)});}
// ---- 畫盤面 ----
const C=60,P=46,W=C*N+P*2,cx=x=>P+C*(x+.5);
const gem=(x,y,c,on)=>`<g transform="translate(${x} ${y})">${on?`<circle r="24" fill="${c}" opacity=".35"/>`:''}<path d="M0-17L13 0 0 17-13 0z" fill="${c}" stroke="#fffdf3" stroke-width="2.500"/><path d="M0-17L4 0 0 17" fill="none" stroke="#fff" stroke-width="1.500" opacity=".7"/></g>`;
const svg=(b,m,marks=[])=>{const r=trace(m),h=hit(b,m),pts=r.p.map(q=>cx(q[0])+','+cx(q[1])).join(' ');return`<svg viewBox="0 0 ${W} ${W}" aria-hidden="true"><rect width="${W}" height="${W}" rx="20" fill="#1c3b63"/><rect x="${P}" y="${P}" width="${C*N}" height="${C*N}" rx="8" fill="#274d7d"/><path d="${[1,2,3,4].map(i=>`M${P+i*C} ${P}v${C*N}M${P} ${P+i*C}h${C*N}`).join('')}" stroke="#3a659a" stroke-width="1.500"/>
 ${marks.map(i=>`<rect x="${P+i%N*C+4}" y="${P+(i/N|0)*C+4}" width="${C-8}" height="${C-8}" rx="10" fill="none" stroke="#ffcf33" stroke-width="3" stroke-dasharray="6 5"/>`).join('')}
 <polyline points="${pts}" fill="none" stroke="#ffe27a" stroke-width="13" opacity=".3" stroke-linejoin="round"/><polyline class="beam" points="${pts}" fill="none" stroke="#fff3b0" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
 ${b.ix.map(i=>{const x=cx(i%N),y=cx(i/N|0),s=m[i]===1?1:-1;return`<path d="M${x-19} ${y+19*s}L${x+19} ${y-19*s}" stroke="#0d2747" stroke-width="12" stroke-linecap="round"/><path d="M${x-19} ${y+19*s}L${x+19} ${y-19*s}" stroke="#d9f3f6" stroke-width="7" stroke-linecap="round"/>`;}).join('')}
 <path d="M4 ${cx(ROW)-14}h20l12 14-12 14H4z" fill="#ffcf33"/>${gem(cx(b.top),P/2-1,'#ff6a55',h===1)}${gem(cx(b.bot),W-P/2+1,'#3ddc97',h===-1)}
 <text x="${cx(b.top)+(b.top>2?-24:24)}" y="${P/2+6}" fill="#ffd9d1" font-size="17" text-anchor="${b.top>2?'end':'start'}">守塔人</text><text x="${cx(b.bot)+(b.bot>2?-24:24)}" y="${W-P/2+7}" fill="#c9f7e1" font-size="17" text-anchor="${b.bot>2?'end':'start'}">你</text></svg>`;};
const law=()=>Save.cur.grade>7?'<p class="hint">入射角＝反射角。鏡子斜 45°，所以光剛好轉 90°。（第三冊 4-2）</p>':'';
function play(k){const b=A.b,sel=[],box=UI.panel('光線對射',`${head()}<div class="lite"><div class="mb"><div class="mv"></div>${b.ix.map(i=>`<button data-i="${i}" aria-label="第 ${(i/N|0)+1} 列第 ${i%N+1} 格的鏡子" style="left:${(P+i%N*C)/W*100}%;top:${(P+(i/N|0)*C)/W*100}%;width:${C/W*100}%;height:${C/W*100}%"></button>`).join('')}</div><div><p class="tip" aria-live="polite"></p>${law()}<button class="go">轉好了</button><p class="center"><button class="quit">不比了</button></p></div></div>`,{lock:true,cls:'light'});
 const tip=box.querySelector('.tip'),go=box.querySelector('.go');let busy=false;
 const draw=t=>{const m=turn(b.m,sel),h=hit(b,m);box.querySelector('.mv').innerHTML=svg(b,m,sel);tip.innerHTML=t||(h===1?'照到守塔人的水晶了！':h===-1?'小心，現在照到你自己的水晶！':sel.length<k?`點鏡子就會轉，還可以轉 <b>${k-sel.length}</b> 面。再點一次可以轉回來。`:'鏡子轉完了。想換一面，先把轉過的點回來。');go.textContent=h===1?'射出光線！':'轉好了';};draw();
 box.querySelectorAll('.mb button').forEach(e=>e.onclick=()=>{if(busy)return;const i=+e.dataset.i,j=sel.indexOf(i);if(j>=0)sel.splice(j,1);else if(sel.length<k)sel.push(i);else return draw(`這回合最多轉 ${k} 面。先把轉過的點回來。`);draw();});
 box.querySelector('.quit').onclick=()=>{A=null;UI.close(true);};
 const next=(m,marks,t)=>{const h=hit(b,m);b.m=m;if(h>0)A.me++;if(h<0)A.foe++;const end=A.me>=NEED||A.foe>=NEED||A.n>=MAX;box.querySelector('.mv').innerHTML=svg(b,m,marks);box.querySelector('.qhead .hits').outerHTML=score();tip.innerHTML=t+(h&&!end?'<br>下一回合換新的盤面。':'');go.disabled=false;go.textContent=end?'看結果':'下一回合';go.focus({preventScroll:true});go.scrollIntoView({block:'nearest'});if(h)A.b=make();go.onclick=()=>{UI.close(true);end?finish():ask();};};
 go.onclick=()=>{if(busy)return;busy=true;go.disabled=true;const m=turn(b.m,sel),h=hit(b,m);
  if(h)return next(m,sel,h>0?'<b class="good">命中！</b>你的光照到守塔人的水晶。':'<b class="bad">哎呀！</b>光照到你自己的水晶，守塔人得一次命中。');
  b.m=m;tip.textContent='輪到守塔人答題……';const me=A;setTimeout(()=>{if(A!==me)return;if(R()>=A.p)return next(m,[],'守塔人答錯了，這回合不能轉鏡子。');const i=foeMove(b),n=turn(m,[i]);next(n,[i],hit(b,n)<0?'<b class="bad">被照到了！</b>守塔人轉了黃框的鏡子，光照到你的水晶。':'守塔人答對了，轉了黃框的那面鏡子。');},900);};}
function finish(){const d=Save.cur,w=A.me>A.foe,t=A.me===A.foe,first=w&&!wins();if(w)(d.tower??={})[d.grade]=wins()+1;const c=w?first?30:10:5;Tasks.coins(c);Tasks.save();
 const b=UI.panel(w?'你贏了！':t?'平手！':'守塔人贏了',`<p class="score">${A.me}<small>：${A.foe}</small></p><p class="say">「${w?'連塔裡的光都聽你的話了，佩服！':t?'光還在猶豫要聽誰的。再比一場吧！':'光線的路要先想好，再轉鏡子。再來挑戰我吧！'}」</p><p class="center">獲得 <b>${c} 金幣</b>${w&&wins()<LV.length?`<br>守塔人下次會更認真：${stars(lv())}`:''}</p><div class="two"><button data-a="again">再比一場</button><button data-a="back">回天空之城</button></div>`,{lock:true});
 b.querySelector('[data-a=again]').onclick=()=>{UI.close(true);start();};b.querySelector('[data-a=back]').onclick=()=>{A=null;UI.close(true);};}
})();
