// 同學對戰：雙方都同意才開始的「搶找震央」（本機試玩版，2026-12-30 定案）
// 連線只用 BroadcastChannel：同一台電腦、同一個瀏覽器的兩個視窗。要上線時只換「連線」那一段
(function(){
const {esc,$}=UI,local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),btn=$('#bDuo');
if(!(DUO.live||local)||!('BroadcastChannel' in window)){btn.remove();return;}btn.hidden=false;document.body.classList.add('duo');
const T={ask:20,ready:60,quiz:60,read:30,put:45,next:30,quiet:6,lost:30,cool:300},PRIZE={win:20,tie:10,lose:5,day:5,same:2}; // 秒；金幣與每日上限
const me=Date.now().toString(36)+Math.random().toString(36).slice(2,8),peers=new Map(),cool={};let X=null,old=null;
const now=()=>Date.now(),cur=()=>Save.cur,ready=()=>!!cur()&&!Save.isGuest&&!$('#hud').hidden,busy=()=>!!X||UI.open||!window.Game||Game.busy||document.body.classList.contains('duel');
const say=(t,k)=>UI.toast(t,k);
// ---- 連線 ----
const ch=new BroadcastChannel('island1:duo');let cut=false;
const raw=(to,m)=>{if(!cut)ch.postMessage({...m,id:me,to:to||null});};
// 比賽中的訊息有編號：漏掉的會補送，重複的會略過
const tell=m=>{X.out.push({...m,mid:X.mid,s:X.out.length+1});raw(X.id,X.out.at(-1));};
const hi=(to,ask)=>{const d=cur();raw(to,{t:'hi',ask,cls:d.cls,name:d.name,grade:d.grade,busy:busy(),off:!!box().off,mid:X?.mid,ack:X?.got});};
ch.onmessage=e=>{const m=e.data;if(cut||!m||m.id===me||m.to&&m.to!==me||!ready())return;if(X&&m.id===X.id)X.seen=now();recv(m);};
function recv(m){
 if(m.t==='hi'){if(m.cls!==cur().cls||m.name===cur().name)return;for(const[k,p]of peers)if(k!==m.id&&p.name===m.name&&k!==X?.id)peers.delete(k);peers.set(m.id,{...m,seen:now()});if(m.ask)hi(m.id);
  for(const g of[X,old])if(g&&g.id===m.id&&g.mid===m.mid)g.out.slice(m.ack||0).forEach(x=>raw(g.id,x));
  if(X?.on&&!X.closed&&m.id!==X.id&&m.name===X.name)over('gone'); // 對方重新整理過，原本的比賽接不回來
  return list.draw?.();}
 if(m.t==='inv'){const p=peers.get(m.id);if(!p)return;
  if(X?.st==='out'&&X.id===m.id){if(me<m.id)return;X.mid=m.mid;raw(m.id,{t:'yes',mid:m.mid});return agree(false);} // 兩個人剛好同時邀請對方，就是都同意
  if(box().off||(cool['<'+p.name]||0)>now())return raw(m.id,{t:'no',mid:m.mid});if(busy())return raw(m.id,{t:'busy',mid:m.mid});
  X=game(p,m.mid,'in',T.ask);return card();}
 if(m.t==='yes'){if(X?.st==='out'&&X.mid===m.mid)return agree(true);if(X?.mid!==m.mid)raw(m.id,{t:'off',mid:m.mid});return;}
 if(!X||X.mid!==m.mid||X.id!==m.id)return;
 if(m.t==='no'||m.t==='busy'){if(X.st!=='out')return;if(m.t==='no')cool[X.name]=now()+T.cool*1e3;const n=X.name;drop();UI.close(true);return say(m.t==='no'?`${n}現在不方便`:`${n}正在忙，等一下再邀`);}
 if(m.t==='off'){const n=X.name,s=X.st;drop();if(s!=='in')UI.close(true);return say(`${n}取消了邀請`);}
 if(!m.s||m.s!==X.got+1)return;X.got++;play[m.t]?.(m);}
const game=(p,mid,st,sec)=>({id:p.id,name:p.name,grade:p.grade,mid,st,dead:now()+sec*1e3,seen:now(),out:[],got:0});
const drop=()=>{X=null;$('#duoCard').hidden=true;$('#duoNet').hidden=true;};
// ---- 存檔：每天的獎金次數、是否接受邀請 ----
const day=()=>{const d=new Date();return[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');};
function box(){const b=cur().duo??={};if(b.day!==day())Object.assign(b,{day:day(),n:0,who:{}});return b;}
const paid=n=>{const b=box();return b.n<PRIZE.day&&(b.who[n]||0)<PRIZE.same;};
function prize(k){const n=X.name,b=box();let c=0;if(paid(n)){c=PRIZE[k];b.n++;b.who[n]=(b.who[n]||0)+1;Tasks.coins(c);}if(k==='win')b.win=(b.win||0)+1;Tasks.save();return c?`獲得 <b>${c} 金幣</b>`:'今天的對戰獎金已經領完了，還是可以繼續玩。';}
// ---- 名單 ----
function list(){Game.stop();let sig='';const b=UI.panel('同學對戰',`<p class="say">「搶找震央」：和同班同學比賽，看誰先找到 ${Quake.NEED} 次震央。</p><p class="hint">雙方都同意才會開始。輸了不會扣金幣。</p><div class="list" id="duoList"></div><p class="hint" id="duoLeft"></p><button id="duoOff"></button>`,{onClose:()=>list.draw=null});
 const st=p=>p.off?'暫時不接受邀請':(cool[p.name]||0)>now()?'現在不方便，晚點再邀':p.busy?'正在忙':'可以邀請';
 list.draw=()=>{if(!b.querySelector('#duoList'))return list.draw=null;const l=[...peers.values()].sort((x,y)=>x.name.localeCompare(y.name,'zh-Hant')),s=JSON.stringify([l.map(p=>[p.id,p.name,p.grade,st(p)]),box().off,box().n]);if(s===sig)return;sig=s;
  $('#duoList').innerHTML=l.length?l.map(p=>`<div class="row"><div><b>${esc(p.name)}</b><span>${esc(GRADES[p.grade]||'')}・${st(p)}</span></div><button data-id="${esc(p.id)}" ${st(p)==='可以邀請'?'':'disabled'}>邀請對戰</button></div>`).join(''):'<p class="center">現在沒有其他同班同學在線上。班級要一樣，名字要不同。</p>';
  $('#duoLeft').textContent=`今天還可以領 ${Math.max(0,PRIZE.day-box().n)} 場獎金（和同一位同學最多 ${PRIZE.same} 場）。`;$('#duoOff').textContent=box().off?'重新接受邀請':'暫時不接受邀請';
  b.querySelectorAll('[data-id]').forEach(e=>e.onclick=()=>{const p=peers.get(e.dataset.id);if(p)invite(p);});};
 $('#duoOff').onclick=()=>{const x=box();x.off=!x.off;Tasks.save();hi();list.draw();};list.draw();hi(null,1);}
// ---- 邀請、同意、準備 ----
function invite(p){if(X)return;UI.close(true);X=game(p,me+'-'+now().toString(36),'out',T.ask);raw(p.id,{t:'inv',mid:X.mid});
 UI.panel('等待回覆',`<p class="center">已經邀請 <b>${esc(p.name)}</b>，等對方回答……</p><p class="center"><span class="sec"></span></p><button class="go">取消邀請</button>`,{lock:true}).querySelector('.go').onclick=()=>{raw(X.id,{t:'off',mid:X.mid});drop();UI.close(true);say('已取消邀請');};tick();}
function card(){const c=$('#duoCard');$('#toasts').innerHTML='';c.innerHTML=`<p><b>${esc(X.name)}</b> 想和你比<b>「搶找震央」</b></p><div class="two"><button data-a="no">這次不要</button><button data-a="yes" class="ok">接受</button></div><small><span class="sec"></span>沒回答就會自動取消</small>`;c.hidden=false;
 c.querySelector('[data-a=no]').onclick=()=>{cool['<'+X.name]=now()+T.cool*1e3;raw(X.id,{t:'no',mid:X.mid});drop();};
 c.querySelector('[data-a=yes]').onclick=()=>{if(UI.open||Game.busy)return;raw(X.id,{t:'yes',mid:X.mid});agree(false);};tick();}
function agree(host){$('#toasts').innerHTML='';$('#duoCard').hidden=true;Object.assign(X,{st:'ready',host,on:true,dead:now()+T.ready*1e3,mine:false,his:false});Game.stop();
 const b=UI.panel('準備對戰',`<ol class="flow"><li><b>一起答題</b><span>每回合各答一題，題目配合自己的年級。答對放 2 個測站，答錯放 1 個。</span></li><li><b>輪流放測站</b><span>每回合換人先放。震度越大，離震央越近。</span></li><li><b>先找到 ${Quake.NEED} 次就贏</b><span>隨時可以退出，不會扣金幣。</span></li></ol><p class="center" id="duoRdy" aria-live="polite"></p><button class="go">準備好了</button><p class="center"><button class="quit">不比了</button></p>`,{lock:true});
 b.querySelector('.go').onclick=e=>{e.target.disabled=true;X.mine=true;tell({t:'rdy'});rdy();};b.querySelector('.quit').onclick=quit;rdy();}
const rdy=()=>{const e=$('#duoRdy');if(e)e.innerHTML=`你：${X.mine?'準備好了':'還沒按'}　${esc(X.name)}：${X.his?'準備好了':'還沒按'}<br><span class="sec"></span>`;tick();
 if(X.host&&X.mine&&X.his&&X.st==='ready'){const es=[...Array(3)].map(()=>Math.random()*Quake.N**2|0);const f=Math.random()<.5;tell({t:'go',es,f:!f});begin(es,f);}};
function quit(){tell({t:'bye'});const n=X;old=X;drop();UI.drop?.();UI.close(true);say(n.st==='play'?'你退出了比賽，沒有扣金幣':'已取消對戰');}
// 比賽中斷：對方退出、斷線太久
function over(why){const played=X.st==='play'&&X.n>1,name=esc(X.name),t=why==='bye'?`${name}先離開了。`:why==='time'?'等太久沒有開始，這次先取消。':`連不到${name}，比賽先結束。`,p=played?prize('lose'):'';old=X;drop();UI.drop?.();UI.close(true);
 UI.panel('比賽結束',`<p class="center">${t}<br>這場不算輸贏。</p>${p?`<p class="center">${p}</p>`:''}<button class="go">回到島上</button>`,{lock:true}).querySelector('.go').onclick=()=>UI.close(true);}
// ---- 比賽 ----
const play={rdy(){X.his=true;rdy();},go(m){begin(m.es,m.f);},bye(m){over(m.w||'bye');},
 ans(m){X.ok.foe[m.n]=m.ok;X.sync?.();},put(m){put(m.c,false);},pass(){X.left=0;turn();}};
function begin(es,lead){Object.assign(X,{st:'play',es,lead,n:0,me:0,foe:0,m:[],ok:{me:{},foe:{}},qs:Bank.draw(Tasks.qs.filter(q=>Bank.VOLCP.includes(q.p)),cur().grade,Quake.MAX,{stats:cur().stats})});UI.close(true);round();}
const E=()=>X.es[X.me+X.foe],V=c=>Quake.lvl(E(),c);
const score=()=>`<span class="hits">你 ${'◆'.repeat(X.me)+'◇'.repeat(Quake.NEED-X.me)}　${esc(X.name)} ${'◆'.repeat(X.foe)+'◇'.repeat(Quake.NEED-X.foe)}</span>`,head=()=>`<div class="qhead"><b>第 ${X.n}／${Quake.MAX} 回合</b>${score()}</div>`;
function round(){const A=X;A.n++;A.view=A.sync=null;A.who=null;A.act=null;
 UI.ask(A.qs[(A.n-1)%A.qs.length],{title:'同學對戰・搶找震央',head:head(),where:'duo',time:T.quiz,next:'去放測站',done:ok=>{if(X!==A)return;A.act=null;A.ok.me[A.n]=ok;tell({t:'ans',n:A.n,ok});board();}});
 A.act={at:now()+(T.quiz+T.read)*1e3,f:()=>{const g=$('.quiz .after .go');if(g)g.click();}};} // 看解析太久會自動往下，對方才不會一直等
function board(){const A=X,Q=Quake.ui,{C,W}=Q,N=Quake.N,all=[...Array(N*N).keys()];let sel=null,look=A.m.at(-1)||null,end=0;
 const b=UI.panel('同學對戰・搶找震央',`${head()}<div class="lite"><div class="mb"><div class="mv"></div>${all.map(c=>`<button data-c="${c}" style="left:${(Q.X(c)-C/2)/W*100}%;top:${(Q.Y(c)-C/2)/W*100}%;width:${C/W*100}%;height:${C/W*100}%"></button>`).join('')}</div><div>${Q.legend.replace('隊長',esc(A.name))}<p class="tip" aria-live="polite"></p><button class="go">放測站</button><p class="center"><span class="sec"></span><button class="quit">不比了</button></p>${Q.law()}</div></div>`,{lock:true,cls:'light'}),q=s=>b.querySelector(s),go=q('.go');let msg='';
 const draw=()=>{q('.mv').innerHTML=Q.svg(A.m,sel,look,end,end?A.e:0);q('.tip').innerHTML=msg;b.querySelectorAll('.mb button').forEach(e=>{const c=+e.dataset.c,s=A.m.find(s=>s.c===c);e.setAttribute('aria-label',`第 ${(c/N|0)+1} 列第 ${c%N+1} 格${s?`，${s.me?'你':A.name}的測站，震度 ${s.v}`:''}`);});if(!A.fin)go.disabled=A.who!=='me'||sel==null;};
 A.view=(t,o={})=>{if(o.look)look=o.look;if(o.clear)sel=null;if(o.end)end=o.end;if(o.end!==undefined)q('.hits').outerHTML=score();msg=t;draw();};
 b.querySelectorAll('.mb button').forEach(e=>e.onclick=()=>{if(A.fin)return;const c=+e.dataset.c,s=A.m.find(s=>s.c===c);if(s){look=s;sel=null;return draw();}sel=sel===c?null:c;draw();});
 go.onclick=()=>{if(A.who!=='me'||sel==null)return;const c=sel;sel=null;tell({t:'put',c});put(c,true);};q('.quit').onclick=quit;
 A.fin=false;A.sync=()=>{if(!(A.n in A.ok.foe)||A.who||A.fin)return;const f=(A.n%2===1)===A.lead;A.turns=[f?'me':'foe',f?'foe':'me'];A.left=0;turn();};
 A.view(`等 <b>${esc(A.name)}</b> 答完題。可以先想想要放哪裡。`);A.sync();}
// 換下一個人放；兩個人都放完就結束這回合
function turn(){const A=X;if(!A.left){A.who=A.turns.shift()||null;if(!A.who)return done(`這回合沒有人找到震央，測站會留在地圖上。`,0);A.left=A.ok[A.who][A.n]?2:1;A.k=A.left;}
 A.act=A.who==='me'?{at:now()+T.put*1e3,f:()=>{tell({t:'pass'});A.left=0;turn();}}:null;
 const l=A.m.at(-1),n=esc(A.name);A.view(A.who==='me'?`${l&&!l.me?`${n}放在震度 ${l.v}。`:l&&A.left<A.k?`震度 ${l.v}。`:''}輪到你，還可以放 <b>${A.left}</b> 個測站。`:`${l?.me?`震度 ${l.v}。`:''}輪到 <b>${n}</b>（${A.k===2?'答對，放 2 個':'答錯，放 1 個'}）……`);tick();}
function put(c,mine){const A=X;if(A.who!==(mine?'me':'foe')||!(c>=0&&c<Quake.N**2)||A.m.some(s=>s.c===c))return;const s={c,v:V(c),me:mine};A.m.push(s);A.left--;A.view('',{look:s,clear:mine});
 if(s.v<4)return turn();A.e=c;A[mine?'me':'foe']++;done(mine?'<b class="good">找到震央了！</b>震度 4，就是這裡。':`<b class="bad">${esc(A.name)}找到了！</b>方形的震度 4 就是震央。`,mine?1:-1);}
function done(t,hit){const A=X,end=A.me>=Quake.NEED||A.foe>=Quake.NEED||A.n>=Quake.MAX;A.who=null;A.fin=true;A.view(t+(hit&&!end?'<br>下一回合換一場新的地震。':''),{end:hit});if(hit)A.m=[];
 const go=$('#pbody .go'),f=()=>{if(X!==A)return;A.act=null;UI.close(true);end?finish():round();};go.disabled=false;go.textContent=end?'看結果':'下一回合';go.onclick=f;go.focus({preventScroll:true});go.scrollIntoView({block:'nearest'});A.act={at:now()+T.next*1e3,f};
 if(end){A.closed=true;$('#pbody .quit').hidden=true;}tick();}
function finish(){const A=X,w=A.me>A.foe,t=A.me===A.foe,p=prize(w?'win':t?'tie':'lose');old=A;drop();
 const b=UI.panel(w?'你贏了！':t?'平手！':`${A.name}贏了`,`<p class="score">${A.me}<small>：${A.foe}</small></p><p class="center">${p}</p><p class="center">想再比一場，要再邀請一次，對方同意才會開始。</p><div class="two"><button data-a="again">看同學名單</button><button data-a="back">回到島上</button></div>`,{lock:true});
 b.querySelector('[data-a=again]').onclick=()=>{UI.close(true);list();};b.querySelector('[data-a=back]').onclick=()=>UI.close(true);}
// ---- 計時：邀請過期、放太久、斷線 ----
let beat=0;
function tick(){if(!ready())return;const t=now();if(t-beat>=2000){beat=t;hi(null,1);}
 for(const[k,p]of peers)if(t-p.seen>8000&&k!==X?.id)peers.delete(k);btn.classList.toggle('on',[...peers.values()].some(p=>!p.busy&&!p.off));list.draw?.();if(!X)return;
 const A=X,net=$('#duoNet'),gap=(t-A.seen)/1e3,sec=s=>document.querySelectorAll('#pbody .sec,#duoCard .sec').forEach(e=>e.textContent=s);
 if(A.on&&!A.closed){net.hidden=gap<T.quiet;if(gap>=T.lost)return over('lost');if(gap>=T.quiet){net.textContent=`連不到${A.name}，再等 ${Math.ceil(T.lost-gap)} 秒…`;}}
 if(A.st!=='play'){const l=Math.ceil((A.dead-t)/1e3);if(l>0)return sec(`${l} 秒`+(A.st==='in'?'內':''));
  if(A.st==='ready'){tell({t:'bye',w:'time'});return over('time');}if(A.st==='out'){const n=A.name;raw(A.id,{t:'off',mid:A.mid});drop();UI.close(true);return say(`${n}沒有回應`);}return drop();}
 if(A.act){const l=Math.ceil((A.act.at-t)/1e3);if(l<=0){const f=A.act.f;A.act=null;return f();}if(A.who==='me')sec(l<=15?`還有 ${l} 秒　`:'');}else sec('');}
setInterval(tick,500);btn.onclick=()=>{if(!UI.open&&!Game.busy&&!X)list();};
window.Duo={T,PRIZE,peers,list,get state(){return X;},set cut(v){cut=v;},get cut(){return cut;}};
})();
