// 島主比賽：火山島的地質隊長「搶找震央」（2026-12-30 定案）
(function(){
const T=THREE,{box,cyl,mm}=World.kit,AT={x:.6,z:26.4},N=8,NEED=2,MAX=10; // N＝地圖每邊幾格
const LV=[[.2,.3],[.45,.6],[.7,.9]]; // 隊長的 [答對機率, 會推理的機率]，每贏一次變強一級
const R=Math.random,pick=l=>l[R()*l.length|0],ALL=[...Array(N*N).keys()];
// ---- 震度：小地震，震央震度 4，離震央越遠越小。遊戲只算距離，不算地質 ----
const dist=(a,b)=>Math.hypot(a%N-b%N,(a/N|0)-(b/N|0)),lvl=(e,c)=>{const d=dist(e,c);return d<.5?4:d<1.6?3:d<2.9?2:d<4.3?1:0;};
const cand=m=>ALL.filter(c=>!m.some(s=>s.c===c)&&m.every(s=>lvl(c,s.c)===s.v)); // 和所有測站都說得通的格子
function foePick(m,smart){if(R()<smart)return pick(cand(m));const f=ALL.filter(c=>!m.some(s=>s.c===c)),b=m.reduce((a,s)=>!a||s.v>a.v?s:a,null),l=b&&b.v?f.filter(c=>dist(c,b.c)<[9,4.3,2.9,1.6][b.v]):f;return pick(l.length?l:f);}
let A=null;const wins=()=>(Save.cur.quake||{})[Save.cur.grade]||0,lv=()=>Math.min(LV.length-1,wins()),stars=n=>'★'.repeat(n+1)+'☆'.repeat(LV.length-1-n);
const fresh=()=>{A.e=pick(ALL);A.m=[];};
window.Quake={AT,N,NEED,MAX,LV,lvl,cand,foePick,get state(){return A;},
 init(K){const n=World.makeHero({skin:'#c98a5c',hair:'#3a2a20',shirt:'#e07a2f',pants:'#4c5a3a'},{hat:'helmet'}),y=Volcano.ground(AT.x,AT.z);n.add(box(.95,.18,.56,'#ffcf33',0,1.05,0),box(.12,.62,.58,'#ffcf33',-.24,1.3,0),box(.12,.62,.58,'#ffcf33',.24,1.3,0));
  const h=new T.Group();h.add(cyl(.05,.06,1.5,'#8a5a35',0,.75,0,7),box(.62,.2,.2,'#8f9aa0',0,1.5,0));h.position.set(.86,0,.3);h.rotation.z=-.12;n.add(h);
  n.position.set(AT.x,y,AT.z);n.rotation.y=Math.PI;n.scale.setScalar(1.12);K.scene.add(n);Volcano.solids.push({x:AT.x,z:AT.z,r:.8});
  const l=K.tag('地質隊長','火山島主・搶找震央');l.position.set(AT.x,y+4.3,AT.z);K.scene.add(l);K.anim.push(t=>n.userData.pose(t,0,false,false));},
 talk(){const n=wins(),b=UI.panel('火山島主 地質隊長',`<p class="say">「剛剛有一場小地震！震央藏在地圖上，看誰先找到？」</p><ol class="flow" style="margin-top:12px"><li><b>答題</b><span>答對可以放 2 個測站，答錯只能放 1 個。</span></li><li><b>看震度找震央</b><span>測站會顯示震度。離震央越近，震度越大；震度 4 的那一格就是震央。</span></li><li><b>先找到 ${NEED} 次就贏</b><span>隊長也會放測站，他的震度你也看得到。最多 ${MAX} 回合。</span></li></ol><p class="center">隊長實力　<b>${stars(lv())}</b>${n?`　你已經贏過 ${n} 次`:''}</p><button class="go">開始比賽</button>`);b.querySelector('.go').onclick=()=>{UI.close(true);start();};}};
function start(){const d=Save.cur;A={n:0,me:0,foe:0,p:LV[lv()],qs:Bank.draw(Tasks.qs.filter(q=>Bank.VOLCP.includes(q.p)),d.grade,MAX,{stats:d.stats})};fresh();ask();}
const score=()=>`<span class="hits">你 ${'◆'.repeat(A.me)+'◇'.repeat(NEED-A.me)}　隊長 ${'◆'.repeat(A.foe)+'◇'.repeat(NEED-A.foe)}</span>`,head=()=>`<div class="qhead"><b>第 ${A.n}／${MAX} 回合</b>${score()}</div>`;
function ask(){A.n++;UI.ask(A.qs[(A.n-1)%A.qs.length],{title:'搶找震央',head:head(),where:'epicenter',next:'去放測站',done:ok=>play(ok?2:1)});}
// ---- 地圖 ----
const C=46,P=10,W=C*N+P*2,X=c=>P+C*(c%N+.5),Y=c=>P+C*((c/N|0)+.5),COL=['#eef3ef','#cfe8b8','#ffe27a','#ffa64d','#e4472f'],INK=['#4a5c5f','#2c5a1e','#5d4300','#5a2600','#fff'];
const LEG=['更遠','約 3～4 格','約 2 格','約 1 格','震央'];
const svg=(m,sel,look,end,ep=A?.e)=>`<svg viewBox="0 0 ${W} ${W}" aria-hidden="true"><rect width="${W}" height="${W}" rx="16" fill="#2f8fa0"/><rect x="${P}" y="${P}" width="${C*N}" height="${C*N}" rx="8" fill="#8fb86a"/><path d="M${P} ${P+5.4*C}q${2*C} ${-1.5*C} ${4*C} ${-.3*C}t${4*C} ${-1.2*C}V${W-P}H${P}z" fill="#a3c77d"/><path d="${[1,2,3,4,5,6,7].map(i=>`M${P+i*C} ${P}v${C*N}M${P} ${P+i*C}h${C*N}`).join('')}" stroke="#6f9750" stroke-width="1.5"/>
 ${look&&!end?ALL.filter(c=>lvl(c,look.c)===look.v&&!m.some(s=>s.c===c)).map(c=>`<rect x="${X(c)-C/2+4}" y="${Y(c)-C/2+4}" width="${C-8}" height="${C-8}" rx="8" fill="#fffdf3" opacity=".58"/>`).join(''):''}
 ${end?[1,2,3].map(i=>`<circle cx="${X(ep)}" cy="${Y(ep)}" r="${i*C*.95}" fill="none" stroke="#e4472f" stroke-width="4" opacity="${.75-i*.17}"/>`).join(''):''}
 ${sel!=null?`<rect x="${X(sel)-C/2+3}" y="${Y(sel)-C/2+3}" width="${C-6}" height="${C-6}" rx="9" fill="#ffcf33" opacity=".55"/><rect x="${X(sel)-C/2+3}" y="${Y(sel)-C/2+3}" width="${C-6}" height="${C-6}" rx="9" fill="none" stroke="#0d3a45" stroke-width="3"/>`:''}
 ${m.map(s=>{const x=X(s.c),y=Y(s.c);return`${s===look&&!end?`<circle cx="${x}" cy="${y}" r="22" fill="none" stroke="#fffdf3" stroke-width="4"/>`:''}${s.me?`<circle cx="${x}" cy="${y}" r="17" fill="${COL[s.v]}" stroke="#0d3a45" stroke-width="3"/>`:`<rect x="${x-16}" y="${y-16}" width="32" height="32" rx="5" fill="${COL[s.v]}" stroke="#a3271a" stroke-width="3"/>`}<text x="${x}" y="${y+8}" text-anchor="middle" font-size="23" font-weight="700" fill="${INK[s.v]}">${s.v}</text>`;}).join('')}</svg>`;
const legend=`<ul class="qleg">${[4,3,2,1,0].map(v=>`<li><b style="background:${COL[v]};color:${INK[v]}">${v}</b>${LEG[v]}</li>`).join('')}</ul><p class="hint qnote">○ 你的測站　□ 隊長的測站</p>`;
const law=()=>Save.cur.grade>8?'<p class="hint qlaw">離震央越近，震度越大。真正的震度還會受地質影響，這裡只算距離。（第五冊 6-2）</p>':'<p class="hint qlaw">震度：地面搖晃的程度。震央：地震發生處正上方的地面。</p>';
function play(k){let left=k,sel=null,look=A.m[A.m.length-1]||null,busy=false;const me=A,box=UI.panel('搶找震央',`${head()}<div class="lite"><div class="mb"><div class="mv"></div>${ALL.map(c=>`<button data-c="${c}" style="left:${(X(c)-C/2)/W*100}%;top:${(Y(c)-C/2)/W*100}%;width:${C/W*100}%;height:${C/W*100}%"></button>`).join('')}</div><div>${legend}<p class="tip" aria-live="polite"></p><button class="go">放測站</button><p class="center"><button class="quit">不比了</button></p>${law()}</div></div>`,{lock:true,cls:'light'});
 const q=s=>box.querySelector(s),tip=q('.tip'),go=q('.go'),live=()=>A===me&&box.contains(go)&&UI.open;
 const draw=(t,end)=>{q('.mv').innerHTML=svg(A.m,sel,look,end);if(t)tip.innerHTML=t;box.querySelectorAll('.mb button').forEach(e=>{const c=+e.dataset.c,s=A.m.find(s=>s.c===c);e.setAttribute('aria-label',`第 ${(c/N|0)+1} 列第 ${c%N+1} 格${s?`，${s.me?'你':'隊長'}的測站，震度 ${s.v}`:''}`);});if(!busy)go.disabled=sel==null;};
 const put=(c,mine)=>{const s={c,v:lvl(A.e,c),me:mine};A.m.push(s);look=s;sel=null;return s;};
 const more=()=>`還可以放 <b>${left}</b> 個測站。`;
 draw(A.m.length?`${more()}點一下舊測站，亮起來的格子就是震央可能的位置。`:`${more()}先點一格，再按「放測站」。`);
 box.querySelectorAll('.mb button').forEach(e=>e.onclick=()=>{if(busy)return;const c=+e.dataset.c,s=A.m.find(s=>s.c===c);if(s){look=s;sel=null;return draw(`這裡震度 ${s.v}，震央可能在亮起來的格子裡。${more()}`);}sel=sel===c?null:c;draw(sel==null?more():'就放這裡嗎？按「放測站」看震度。');});
 q('.quit').onclick=()=>{A=null;UI.close(true);};
 const next=(t,hit)=>{busy=true;if(hit>0)A.me++;if(hit<0)A.foe++;const end=A.me>=NEED||A.foe>=NEED||A.n>=MAX;q('.hits').outerHTML=score();draw(t+(hit&&!end?'<br>下一回合換一場新的地震。':''),hit);if(hit)fresh();go.disabled=false;go.textContent=end?'看結果':'下一回合';go.focus({preventScroll:true});go.scrollIntoView({block:'nearest'});go.onclick=()=>{UI.close(true);end?finish():ask();};};
 go.onclick=()=>{if(busy||sel==null)return;const s=put(sel,true);left--;if(s.v===4)return next('<b class="good">找到震央了！</b>震度 4，就是這裡。',1);
  if(left)return draw(`震度 ${s.v}，震央在亮起來的格子裡。${more()}`);
  busy=true;go.disabled=true;draw(`震度 ${s.v}。輪到隊長答題……`);const ok=R()<A.p[0];let f=ok?2:1;
  const step=()=>{if(!live())return;const c=foePick(A.m,A.p[1]),r=put(c,false);f--;if(r.v===4)return next('<b class="bad">被隊長找到了！</b>方形的震度 4 就是震央。',-1);if(f){draw(`隊長答對了，放第 1 個測站：震度 ${r.v}。`);return setTimeout(step,1000);}next(`隊長${ok?'答對了，放了 2 個測站':'答錯了，只放 1 個測站'}。最後一個是震度 ${r.v}。`,0);};setTimeout(step,1100);};}
Quake.ui={svg,legend,law,C,W,X,Y}; // 同學對戰共用同一張地圖
function finish(){const d=Save.cur,w=A.me>A.foe,t=A.me===A.foe,first=w&&!wins();if(w)(d.quake??={})[d.grade]=wins()+1;const c=w?first?30:10:5;Tasks.coins(c);Tasks.save();
 const b=UI.panel(w?'你贏了！':t?'平手！':'地質隊長贏了',`<p class="score">${A.me}<small>：${A.foe}</small></p><p class="say">「${w?'看震度就能找到震央，你可以加入我的隊伍了！':t?'勢均力敵！再來一場分出勝負吧！':'把每個測站的線索合起來看，範圍就會越來越小。再來挑戰我吧！'}」</p><p class="center">獲得 <b>${c} 金幣</b>${w&&wins()<LV.length?`<br>隊長下次會更認真：${stars(lv())}`:''}</p><div class="two"><button data-a="again">再比一場</button><button data-a="back">回火山島</button></div>`,{lock:true});
 b.querySelector('[data-a=again]').onclick=()=>{UI.close(true);start();};b.querySelector('[data-a=back]').onclick=()=>{A=null;UI.close(true);};}
})();
