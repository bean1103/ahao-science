// 任務、工具間、實驗、商店、圖鑑、守門人、墊腳石橋
(function(){
const {esc,icon,$}=UI,G={qs:[],W:null,hero:null,pend:[]};
const S=()=>Save.cur, g=()=>S().grade, done=()=>S().done[g()]??={}, codex=k=>{if(!S().codex[k]){S().codex[k]=1;UI.toast('獲得新卡片：'+CODEX[k].name,'gold');}};
const coins=n=>{S().coins+=n;const c=$('#coins');c.textContent=S().coins;c.parentElement.classList.remove('pop');void c.offsetWidth;c.parentElement.classList.add('pop');};
const doneCount=()=>Bank.POINTS.filter(k=>done()[k]).length;
const coastQs=()=>G.qs.filter(q=>Bank.POINTS.includes(q.p));
const save=()=>{frames();sets();Save.write();refresh();};
function refresh(){const d=S();if(!d)return;$('#coins').textContent=d.coins;$('#who').textContent=d.name;$('#mode').textContent=GRADES[d.grade]+'模式';const nd=G.inVolc?volcCount():G.inSky?skyCount():doneCount();$('#progl').textContent=G.inVolc?'火山島':G.inSky?'天空之城':'海岸任務';$('#prog').textContent=nd+'／8';$('#progbar').style.width=nd/8*100+'%';showGoal();
 if(!d.skyOpen&&skyLeft()<=0){d.skyOpen=1;UI.toast('天空光柱亮起來了！在海岸拱門旁邊','gold');}G.W?.setGate(skyOpen());
 if(volcShow()&&!d.volcOpen&&volcLeft()<=0){d.volcOpen=1;UI.toast('熱氣球來了！在天空之城的岩柱石壁旁邊','gold');}G.K?.setDock?.(volcOpen());if(G.K)Bank.SKYP.forEach(k=>G.K.setMark(k,!skyDone()[k]));if(G.VK)VK.forEach(k=>G.VK.setMark(k,!volcDone()[k]));
 if(G.W){Bank.POINTS.forEach(k=>G.W.setMark(k,done()[k]?'done':ready(k)?'todo':'wait'));for(const k in TOOLS)G.W.tools[k].visible=!d.tools[k];for(const k in FINDS)G.W.finds[k].visible=!d.codex[k];G.W.setShelf(Object.keys(d.tools).filter(k=>d.tools[k]==='lab'));G.W.setStones(d.stones);G.W.chest.visible=!d.chest;}}
function showGoal(){const t=G.tgt?G.tgt.text:goal(),e=$('#goal');if(e.textContent!==t)e.textContent=t;}
const ready=k=>!POINTS[k].tool||S().tools[POINTS[k].tool]==='lab';
// ---- 下一個目標：先做能做的，再找工具，最後回實驗室 ----
const at=(key,o,name,text)=>({key,x:o.x,z:o.z,name,text:text||'前往：'+name}), SHELF={x:-5,z:-8.6},BENCH={x:0,z:-7.2},NPC={x:5,z:28};
const pt=k=>at('p:'+k,POINTS[k],POINTS[k].name,k==='cave'&&G.high?'海蝕洞要等退潮，才能走分海步道過去':'觀察現象：'+POINTS[k].name);
const tool=k=>S().tools[k]==='bag'?at('shelf',SHELF,'工具間置物架','把工具帶回實驗室置物架登記'):at('t:'+k,TOOLS[k],TOOLS[k].name,'尋找工具：'+TOOLS[k].name);
function valid(key){const d=S(),[a,k]=key.split(':');return a==='p'?!done()[k]&&ready(k)&&!(k==='cave'&&G.high):a==='t'?!d.tools[k]:a==='shelf'?Object.values(d.tools).includes('bag'):false;}
function target(pl,high){const d=S();G.high=high;if(!d||d.badge[g()])return G.tgt=null;
 if(G.want&&!done()[G.want])return G.tgt=ready(G.want)?pt(G.want):tool(POINTS[G.want].tool);G.want=null;
 if(G.tgt&&valid(G.tgt.key))return G.tgt=G.tgt.key.startsWith('p:')?pt(G.tgt.key.slice(2)):G.tgt; // 不要一直換目標
 const near=l=>l.sort((a,b)=>Math.hypot(a.x-pl.x,a.z-pl.z)-Math.hypot(b.x-pl.x,b.z-pl.z))[0],left=Bank.POINTS.filter(k=>!done()[k]),can=left.filter(ready),now=can.filter(k=>!(k==='cave'&&high));
 const miss=Object.keys(TOOLS).filter(k=>!d.tools[k]),e=Object.keys(EXPS).filter(k=>d.exps[k]).length;
 return G.tgt=now.length?near(now.map(pt)):miss.length?near(miss.map(tool)):Object.values(d.tools).includes('bag')?at('shelf',SHELF,'工具間置物架','把工具帶回實驗室置物架登記'):can.length?pt(can[0]):e<3?at('bench',BENCH,'實驗工作台',`回實驗室工作台做實驗（${e}／3）`):at('npc',NPC,'守門人阿潮','找守門人阿潮，通過快問快答');}
const goal=()=>G.inVolc?'火山島探險完成！搭熱氣球可以回天空之城':G.inSky?volcOpen()&&volcCount()<8?'天空之城探險完成！搭熱氣球前往火山島':'天空之城探險完成！走進光柱可以回到海岸':'海岸探險完成！換年級模式挑戰，或集滿卡片';
function badge(){const d=S();if(d.badge[g()]||doneCount()<8||!d.npc[g()]||Object.keys(EXPS).some(k=>!d.exps[k]))return;d.badge[g()]=1;coins(100);save();
 UI.panel('海岸探險徽章',`<div class="medal">${icon('現象')}</div><p class="center"><b>${esc(d.name)}</b> 完成了潮間帶海岸的${GRADES[g()]}挑戰，獲得 100 金幣！</p><p class="center">下一個區域正在準備中，敬請期待。你也可以從選單換一個年級模式，同一個現象點會出現不同的題目。</p>`);}
// ---- 現象點 ----
function point(k){const p=POINTS[k],d=S();
 if(p.tool&&d.tools[p.tool]!=='lab'){const t=TOOLS[p.tool],has=d.tools[p.tool]==='bag';UI.panel(p.name,`<p>${esc(p.see)}</p><div class="need">${icon(p.tool)}<p>要${esc(t.use)}，需要<b>${t.name}</b>。<br>${has?'它在你的背包裡，先帶回實驗室的置物架登記，就能使用。':'它掉在島上某個地方，找找看發光的圓圈。'}</p></div>`);return;}
 const again=!!done()[k];
 const us=[...new Set(G.qs.filter(q=>q.p===k&&q.g<=g()).sort((a,b)=>b.g-a.g).map(q=>q.u.replace(/^[\d-]+\s*/,'')))].slice(0,3);
 const b=UI.panel(p.name,`${window.SCENES?.[k]||''}<p class="theme"><b>潮間帶海岸</b><span>學習主題：${esc(us.join('、'))}</span></p><p class="hook">${esc(p.hook)}</p><ol class="flow"><li><b>看現象</b><span>${esc(p.see)}${p.tool?`（${TOOLS[p.tool].name}準備好了）`:''}</span></li><li><b>闖關挑戰</b><span>答對 2 題就過關。答錯也沒關係，看完解析再試另一題。</span></li><li><b>領取獎勵</b><span>${again?'獎勵已經領過了，可以再練習一次。':`${SAMPLES[p.gift].name}、「${CODEX[p.codex].name}」卡片、20 金幣`}</span></li></ol><button class="go">${again?'再練習一次':'開始闖關'}</button>`);
 b.querySelector('.go').onclick=()=>{UI.close(true);run(k,again);};}
function quiz(k,title,fin){let ok=0,no=0;const all=Bank.draw(G.qs,g(),12,{point:k,stats:S().stats});let q=all.slice();
 // 天空之城、火山島：第一題先出自己年級的題目
 if(!Bank.POINTS.includes(k)){const i=q.findIndex(x=>x.g===g());if(i>0)q.unshift(...q.splice(i,1));}
 // 優先每題不同；答錯的題目最後會再出現，直到學會
 const step=()=>{if(ok>=Math.min(2,all.length))return fin();const c=q.shift();UI.ask(c,{title,head:UI.steps('闖關挑戰',++no,0,ok,Math.min(2,all.length)),where:k,next:'繼續',done:r=>{if(r)ok++;else q.push(c);step();}});};
 if(!all.length)return UI.toast('這個現象點還沒有題目');step();}
function run(k,again){const p=POINTS[k];
 quiz(k,p.name,()=>{if(again){UI.toast('練習完成！');return save();}const d=S();done()[k]=1;coins(20);let got='';if(!d.samples.includes(p.gift)){d.samples.push(p.gift);got=SAMPLES[p.gift].name;}const nw=S().codex[p.codex]!==2;codex(p.codex);save();
  UI.panel('觀察完成！',`<div class="rewards"><div>${icon('sample','big')}<b>${esc(got||SAMPLES[p.gift].name)}</b><span>${got?'已放進背包':'已經有了'}</span></div><div>${icon(CODEX[p.codex].k,'big')}<b>${esc(CODEX[p.codex].name)}</b><span>觀察紀錄卡</span></div><div><i class="coin big"></i><b>20 金幣</b><span>可以換造型</span></div></div><button class="go">${nw?'看新卡片':'繼續探險'}</button>`,{onClose:badge}).querySelector('.go').onclick=()=>nw?card(p.codex,{onClose:badge}):UI.close();});}
// ---- 工具間 ----
function shelf(){const d=S(),bag=Object.keys(d.tools).filter(k=>d.tools[k]==='bag');bag.forEach(k=>d.tools[k]='lab');if(bag.length){coins(10*bag.length);save();}
 UI.panel('工具間置物架',`${bag.length?`<p class="res good">登記了 ${bag.map(k=>TOOLS[k].name).join('、')}，獲得 ${bag.length*10} 金幣！</p>`:''}<div class="grid">${Object.keys(TOOLS).map(k=>`<div class="cell ${d.tools[k]?'':'off'}">${icon(k,'big')}<b>${TOOLS[k].name}</b><span>${d.tools[k]?TOOLS[k].use:'還沒找到'}</span></div>`).join('')}</div><h3>樣本與紀錄</h3><div class="grid sm">${Object.keys(SAMPLES).map(k=>`<div class="cell ${d.samples.includes(k)?'':'off'}">${icon('sample')}<b>${SAMPLES[k].name}</b></div>`).join('')}</div>`);}
function bench(){const d=S();const b=UI.panel('實驗工作台',`<div class="list">${Object.keys(EXPS).map(k=>{const e=EXPS[k],miss=e.need.filter(n=>!d.samples.includes(n)),sc=k==='cell'&&d.tools.scope!=='lab';return`<div class="row"><div><b>${e.name}</b><span>${e.goal}</span><span class="ref2">講義 ${e.ref}</span>${miss.length||sc?`<span class="miss">還需要：${[...miss.map(n=>SAMPLES[n].name),...(sc?['顯微鏡']:[])].join('、')}</span>`:''}</div><button data-k="${k}" ${miss.length||sc?'disabled':''}>${d.exps[k]?'再做一次':'開始'}</button></div>`;}).join('')}</div>`);
 b.querySelectorAll('button[data-k]').forEach(x=>x.onclick=()=>exps[x.dataset.k]());}
function expDone(k,msg){const d=S(),first=!d.exps[k];d.exps[k]=1;if(first)coins(30);save();UI.panel('實驗成功！',`<p class="res good">${EXPS[k].name}${first?'　獲得 30 金幣':''}</p><p>${msg}</p><p class="ref">講義：<b>${EXPS[k].ref}</b></p><button class="go">完成</button>`,{onClose:badge}).querySelector('.go').onclick=()=>UI.close();}
const exps={
 salt(){const steps=['加水攪拌，讓食鹽溶解','用濾紙過濾，留下細沙','加熱濾液，讓水蒸發','蒸發皿上出現食鹽結晶'];let n=0;
  const b=UI.panel('粗鹽純化',`<p>粗鹽裡混了細沙。依照正確順序點選步驟：</p><ol class="done"></ol><div class="opts">${Bank.shuffle([0,1,2,3]).map(i=>`<button data-i="${i}"><span>${steps[i]}</span></button>`).join('')}</div><p class="tip" aria-live="polite">第一步要怎麼做，才能把鹽和沙分開？</p>`);
  const tips=['','鹽已經溶在水裡，沙沒有溶解。接下來呢？','濾液裡有水和食鹽。要怎麼把水去掉？','水越來越少了，最後會看到什麼？'];
  b.querySelectorAll('.opts button').forEach(x=>x.onclick=()=>{if(+x.dataset.i===n){n++;x.remove();b.querySelector('.done').insertAdjacentHTML('beforeend',`<li>${steps[n-1]}</li>`);if(n===4)expDone('salt','食鹽溶於水、細沙不溶於水，所以能用過濾分開；再把水蒸發，就留下食鹽結晶。');else b.querySelector('.tip').textContent=tips[n];}else{x.classList.remove('shake');void x.offsetWidth;x.classList.add('shake');b.querySelector('.tip').textContent='順序不太對，想想看現在鹽和沙各在哪裡？';}});},
 float(){const O=[['冰塊',.917,'#d8f3fb'],['木塊',.6,'#b98350'],['鋁塊',2.7,'#b9c2c8'],['鐵塊',7.9,'#6d7478']],L=[['酒精',.789,'#f3e6c4'],['水',1,'#8fdbe6'],['海水',1.025,'#35adb9']];
  const set=Bank.shuffle([[0,0],[0,2],[1,1],[1,0],[2,2],[3,1]]).slice(0,4);if(!set.some(s=>s[0]===0&&s[1]===0))set[3]=[0,0];let i=0,ok=0;
  const go=()=>{if(i>=set.length){if(ok>=3)return expDone('float','物體密度小於液體密度就會浮，大於就會沉。冰塊放進水裡會浮，放進酒精卻會沉。');UI.toast('答對 '+ok+' 次，要答對 3 次才算成功，再試一次');i=ok=0;}
   const o=O[set[i][0]],l=L[set[i][1]];const b=UI.panel('浮沉大考驗',`<p class="step">第 ${i+1}／4 次　答對 ${ok}</p><div class="tank" style="--l:${l[2]}"><i style="background:${o[2]}">${o[0]}</i><b>${l[0]}</b></div><p class="center"><b>${o[0]}</b> 密度 ${o[1]} g/cm³　<b>${l[0]}</b> 密度 ${l[1]===1?'1.0':l[1]} g/cm³</p><div class="two"><button data-f="1">會浮起來</button><button data-f="0">會沉下去</button></div><div class="after" aria-live="polite"></div>`);
   b.querySelectorAll('.two button').forEach(x=>x.onclick=()=>{const f=o[1]<l[1],r=f===(x.dataset.f==='1');if(r)ok++;i++;const m=b.querySelector('.tank i');m.style.top=f?`calc(34% - ${(1-o[1]/l[1])*52}px)`:'calc(100% - 56px)';b.querySelectorAll('.two button').forEach(y=>y.disabled=true);b.querySelector('.after').innerHTML=`<p class="res ${r?'good':'bad'}">${r?'預測正確！':'和預測不一樣！'}${o[0]}的密度比${l[0]}${f?'小，會浮':'大，會沉'}。</p><button class="go">下一個</button>`;b.querySelector('.go').onclick=go;b.querySelector('.go').focus({preventScroll:true});});};go();},
 cell(){const b=UI.panel('細胞泡鹽水',`<p>拖動滑桿，改變細胞外的溶液，觀察植物細胞的變化。</p><svg class="cellsvg" viewBox="0 0 320 200" role="img" aria-label="植物細胞示意圖"><rect id="cbg" x="0" y="0" width="320" height="200" rx="14"/><rect x="50" y="25" width="220" height="150" rx="10" fill="#e9f7d5" stroke="#3f8f3a" stroke-width="8"/><rect id="cmem" fill="#bfe58f" stroke="#c9732f" stroke-width="3"/><ellipse id="cvac" fill="#7cc9e6"/><circle id="cnuc" r="13" fill="#d5482f"/><g id="cchl" fill="#2f8a3a"></g><text x="58" y="16" font-size="13" fill="#123">細胞壁</text></svg><label class="slide">清水<input type="range" id="conc" min="0" max="100" value="0" aria-label="細胞外食鹽水濃度">濃鹽水</label><p id="cmsg" class="center" aria-live="polite"></p><div class="after"></div>`);
  let asked=false;const upd=()=>{const v=+b.querySelector('#conc').value,k=1-.42*Math.max(0,v-25)/75,w=212*k,h=142*k,q=s=>b.querySelector(s),at=(e,o)=>{for(const a in o)e.setAttribute(a,o[a]);};
   q('#cbg').setAttribute('fill',`hsl(190 60% ${88-v*.25}%)`);at(q('#cmem'),{x:160-w/2,y:100-h/2,width:w,height:h,rx:10+(1-k)*70});at(q('#cvac'),{cx:168,cy:102,rx:w*.3,ry:h*.3});at(q('#cnuc'),{cx:160-w*.37,cy:100-h*.2});q('#cchl').innerHTML=[[-.3,.33],[0,.4],[.3,.36],[.38,-.1],[.2,-.4],[-.12,-.4]].map(a=>`<ellipse cx="${160+a[0]*w}" cy="${100+a[1]*h}" rx="9" ry="5"/>`).join('');
   q('#cmsg').textContent=v<25?'細胞飽滿，細胞壁保護著它，不會破裂。':v<70?'水分開始往外流，細胞慢慢萎縮。':'細胞萎縮，細胞膜和細胞壁分離了！';
   if(v>=70&&!asked){asked=true;q('.after').innerHTML='<p><b>為什麼細胞會萎縮？</b></p><div class="opts"><button data-r="0"><span>鹽把細胞壁溶解了</span></button><button data-r="1"><span>細胞裡的水分藉滲透作用流出去</span></button><button data-r="0"><span>細胞吸收了太多水</span></button></div>';b.querySelectorAll('.after button').forEach(x=>x.onclick=()=>{if(x.dataset.r==='1')expDone('cell','細胞外的鹽分濃度高、水相對少，水分由細胞內往外流，細胞因此萎縮。');else{x.classList.add('wrong');x.disabled=true;}});}};
  b.querySelector('#conc').oninput=upd;upd();},
};
// ---- 造型 ----
function shop(){const d=S();const nm={hat:'帽子',coat:'衣服',acc:'配件'},full=Outfit.full(d.wear),tt=KINDS.filter(k=>stage(k)>1);
 const b=UI.panel('造型衣櫃',`<p class="purse"><i class="coin"></i>${d.coins} 金幣</p><h3>專屬造型（收集卡片獲得）</h3><div class="list">${KINDS.map(k=>{const st=stage(k),n=have(k).length,own=st>0;return`<div class="row"><div><b>${SETS[k].title}</b><span>${st>1?'整套已擁有'+(st>2?'・會發光':''):own?`已有${SHOP[SETS[k].w[0]].name}，再收集 ${cardsOf(k).length-n} 張拿整套`:`收集 ${half(k)} 張「${SETS[k].n}」卡（現在 ${n} 張）`}</span></div>${st>1?`<button data-s="${k}" class="${full===k?'on':''}">${full===k?'脫下整套':'穿上整套'}</button>`:`<button data-b="${k}">看卡冊</button>`}</div>`;}).join('')}</div>${tt.length?`<h3>名牌稱號</h3><div class="two"><button data-t="" class="${d.title?'':'on'}">不顯示</button>${tt.map(k=>`<button data-t="${k}" class="${d.title===k?'on':''}">${SETS[k].title}</button>`).join('')}</div>`:''}${Object.keys(nm).map(s=>`<h3>${nm[s]}</h3><div class="list">${Object.keys(SHOP).filter(k=>SHOP[k].slot===s&&(!SHOP[k].set||d.owned.includes(k))).map(k=>{const i=SHOP[k],own=d.owned.includes(k),on=d.wear[s]===k;return`<div class="row"><div><b>${i.name}</b><span>${i.set?SETS[i.set].title+'專屬':own?'已擁有':i.prize||i.cost+' 金幣'}</span></div><button data-k="${k}" class="${on?'on':''}" ${!own&&(i.prize||d.coins<i.cost)?'disabled':''}>${on?'脫下':own?'穿上':i.prize?'未取得':'兌換'}</button></div>`;}).join('')}</div>`).join('')}<h3>角色</h3><div class="two">${CHARS.map(c=>`<button data-c="${c.id}" class="${d.char===c.id?'on':''}">${c.name}</button>`).join('')}</div>`);
 const again=()=>{save();G.dress();const y=$('#pbody').scrollTop;shop();$('#pbody').scrollTop=y;};
 b.querySelectorAll('[data-k]').forEach(x=>x.onclick=()=>{const k=x.dataset.k,i=SHOP[k];if(!d.owned.includes(k)){if(d.coins<i.cost)return;coins(-i.cost);d.owned.push(k);}d.wear[i.slot]=d.wear[i.slot]===k?null:k;again();});
 b.querySelectorAll('[data-s]').forEach(x=>x.onclick=()=>{const k=x.dataset.s;full===k?d.wear={hat:null,coat:null,acc:null}:wearSet(k);again();});
 b.querySelectorAll('[data-b]').forEach(x=>x.onclick=()=>book(x.dataset.b));
 b.querySelectorAll('[data-t]').forEach(x=>x.onclick=()=>{d.title=x.dataset.t||null;again();});
 b.querySelectorAll('[data-c]').forEach(x=>x.onclick=()=>{d.char=+x.dataset.c;save();G.dress();shop();});}
// ---- 專屬造型：d.sets[類別] 1＝收集一半、2＝全部收集、3＝整類都到銀框；拿到就不會收回 ----
const cardsOf=k=>IDS.filter(c=>CODEX[c].k===k),have=k=>cardsOf(k).filter(c=>S().codex[c]),half=k=>Math.ceil(cardsOf(k).length/2),stage=k=>S().sets?.[k]||0;
const silver=k=>cardsOf(k).filter(c=>S().codex[c]&&Math.max(level(c),S().fr?.[c]||0)>0);
const wearSet=k=>{SETS[k].w.forEach(id=>{if(S().owned.includes(id))S().wear[SHOP[id].slot]=id;});if(stage(k)>1&&S().title)S().title=k;}; // 換整套時稱號跟著換；關掉稱號的人維持不顯示
function look(){const d=S(),k=Outfit.full(d.wear);return k&&stage(k)>2?{...d.wear,glow:k}:d.wear;}
// 只在自己電腦上、而且沒連到真的試算表時，網址加 ?sets=1 直接擁有全部卡片，方便試穿
const tryAll=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&!/google/.test(CONFIG.API||'')&&/[?&]sets=1/.test(location.search);
function sets(){const d=S();if(!d||!G.qs.length)return;d.sets??={};let up=false;if(tryAll)IDS.forEach(c=>d.codex[c]??=2);for(const k of KINDS){const n=have(k).length,all=cardsOf(k).length,st=n>=all?silver(k).length>=all?3:2:n>=half(k)?1:0,old=stage(k),now=Math.max(st,old);
  SETS[k].w.slice(0,now>1?3:now).forEach(id=>d.owned.includes(id)||d.owned.push(id));if(now<=old)continue;d.sets[k]=now;up=true;G.pend=[...G.pend.filter(x=>x!==k),k];if(now>1&&old<2&&!d.title)d.title=k;}
 if(up&&G.dress&&!$('#hud').hidden)G.dress();}
function setShow(){const k=G.pend.shift(),x=SETS[k],st=stage(k),its=x.w.slice(0,st>1?3:1),nm=its.map(id=>`「${SHOP[id].name}」`).join('');
 const w=Object.fromEntries(its.map(id=>[SHOP[id].slot,id]));if(st>2)w.glow=k;
 const b=UI.panel(st>2?'造型發光了！':st>1?'整套造型完成！':'獲得專屬帽子！',`<div class="setpic"><img src="${G.pic(w)}" alt="${x.title}造型的正面和背面"></div><p class="center">${st>2?`「${x.n}」卡片全部升到銀框以上，<b>${x.title}</b>整套穿上就會發光！`:st>1?`「${x.n}」的 ${cardsOf(k).length} 張卡片全部收集完成！獲得${nm}和稱號「<b>${x.title}</b>」。`:`收集到 ${have(k).length} 張「${x.n}」卡片，獲得${nm}。再收集 ${cardsOf(k).length-have(k).length} 張，就能拿到<b>${x.title}</b>整套造型！`}</p><div class="two"><button data-n>先收進衣櫃</button><button data-w class="ok">${st>1?'穿上整套':'戴上帽子'}</button></div>`);
 b.querySelector('[data-n]').onclick=()=>UI.close();b.querySelector('[data-w]').onclick=()=>{wearSet(k);if(st>1)S().title=k;save();G.dress();UI.close();};}
// ---- 卡冊：觀察紀錄卡，卡框隨該現象點答對的題數升級（同一題最多算 3 次） ----
const KINDS=Object.keys(SETS),IDS=Object.keys(CODEX),noOf=k=>'No.'+String(IDS.indexOf(k)+1).padStart(2,'0');
const spotOf=k=>POINTS[CODEX[k].p]||SKY_POINTS[CODEX[k].p]||VOLC_POINTS[CODEX[k].p],isSky=k=>CODEX[k].p in SKY_POINTS,isVolc=k=>CODEX[k].p in VOLC_POINTS,skyCards=p=>IDS.filter(k=>CODEX[k].p===p&&(isSky(k)||isVolc(k)));
const pts=k=>G.qs.filter(q=>q.p===CODEX[k].p).reduce((n,q)=>n+Math.min(3,S().stats[q.id]?.ok||0),0),level=k=>FRAMES.filter(f=>pts(k)>=f.need).length-1;
const art=k=>CARD_ART.includes(k)?`<img src="cards/art/${k}.webp" alt="${esc(CODEX[k].name)}" draggable="false" onerror="this.outerHTML=UI.icon('${CODEX[k].k}','big')">`:icon(CODEX[k].k,'big');
function frames(){const d=S();if(!d||!G.qs.length)return;const first=!d.fr;d.fr??={};for(const k in d.codex)if(CODEX[k]){const l=level(k);if(!first&&k in d.fr&&l>d.fr[k])UI.toast(`「${CODEX[k].name}」升級成${FRAMES[l].n}！`,'gold');d.fr[k]=Math.max(l,d.fr[k]||0);}}
function card(k,opt={}){const d=S(),c=CODEX[k],l=level(k),nx=FRAMES[l+1],unread=d.codex[k]===1;
 const b=UI.panel(unread?'新卡片':'觀察紀錄卡',`<div class="gc lv${l}"><div class="gc-in"><section class="gc-face gc-front"><div class="gc-top"><b>${c.name}</b><span>${SETS[c.k].n}</span></div><div class="gc-art k${c.k}">${art(k)}</div><dl><div><dt>在哪裡遇到</dt><dd>${c.at}</dd></div><div><dt>觀察重點</dt><dd>${c.look}</dd></div></dl><div class="gc-foot"><span>${noOf(k)}</span><span>${FRAMES[l].n} ${'★'.repeat(l+1)}</span></div></section>
 <section class="gc-face gc-back" inert><div class="gc-top"><b>${c.name}</b><span>${noOf(k)}</span></div><h4>遇見它的故事</h4><p>${c.story}</p><h4>課本知識</h4><p>${c.t}</p><h4>講義</h4><p>${c.ref}</p></section></div></div>
 <p class="hint center">${nx?`在「${spotOf(k).name}」再答對 ${nx.need-pts(k)} 題，升級成${nx.n}`:'已經是最高級的金框'}</p><div class="two"><button data-f>${unread?'翻到背面看說明':'翻面'}</button><button data-ok class="ok" ${unread?'disabled':''}>${unread?'收進卡冊':opt.back?'回卡冊':'關閉'}</button></div>`,{onClose:opt.onClose});
 const el=b.querySelector('.gc'),ok=b.querySelector('[data-ok]');const flip=()=>{const on=el.classList.toggle('flip');b.querySelector('.gc-front').inert=on;b.querySelector('.gc-back').inert=!on;b.querySelector('[data-f]').textContent=on?'翻回正面':'翻到背面看說明';if(d.codex[k]===1){d.codex[k]=2;save();}ok.disabled=false;};
 el.onclick=flip;b.querySelector('[data-f]').onclick=flip;ok.onclick=()=>opt.back?book(c.k):UI.close();}
// 五類各一頁；沒收集到的卡片寫出在哪裡找，還沒開放的區域只寫區域名稱
function book(kind){const d=S(),isNew=k=>d.codex[k]===1,k=G.kind=SETS[kind]?kind:KINDS.find(t=>cardsOf(t).some(isNew))||G.kind||KINDS[0];
 const area=c=>isVolc(c)?['火山島',volcOpen()]:isSky(c)?['天空之城',skyOpen()]:['海岸',true];
 const mini=k=>{const c=CODEX[k];if(!d.codex[k]){const[a,o]=area(k);return`<div class="gc-mini off">${icon('lock','big')}<b>？？？</b><small>${a}${o?'<br>'+c.at:''}</small></div>`;}const f=level(k);return`<button class="gc-mini lv${f}" data-c="${k}" aria-label="${c.name}，${FRAMES[f].n}${isNew(k)?'，新卡片':''}">${isNew(k)?'<em>新</em>':''}<span class="gc-art k${c.k}">${art(k)}</span><b>${c.name}</b><small>${'★'.repeat(f+1)}</small></button>`;};
 const ids=cardsOf(k),x=SETS[k],n=have(k).length,all=ids.length,st=stage(k),sv=silver(k).length,h=half(k),w=Object.fromEntries(x.w.map(id=>[SHOP[id].slot,id])),nm=x.w.map(id=>SHOP[id].name),li=(on,t,g)=>`<li class="${on?'ok':''}"><i>${on?'✓':''}</i><span>${t}<b>${g}</b></span></li>`;
 const miss=ids.filter(c=>!d.codex[c]),tip=[miss.some(c=>isSky(c))&&!skyOpen()?`再完成 ${skyLeft()} 個海岸任務，光柱亮起來就能去天空之城。`:'',miss.some(c=>isVolc(c))&&!volcOpen()?skyOpen()?`再完成 ${volcLeft()} 個天空之城的現象點，熱氣球就會出現。`:'火山島要先到天空之城才能去。':''].filter(Boolean).join('');
 const b=UI.panel('卡冊',`<p class="step">全部已收集 ${IDS.filter(c=>d.codex[c]).length}／${IDS.length}</p><div class="tabs">${KINDS.map(t=>`<button data-t="${t}" aria-pressed="${t===k}">${icon(t)}<b>${SETS[t].s}</b><small>${have(t).length}／${cardsOf(t).length}</small>${cardsOf(t).some(isNew)?'<em>新</em>':''}</button>`).join('')}</div>
 <section class="setbox"><div class="setpic ${st>1?'':'dark'}"><img src="${G.pic(st>2?{...w,glow:k}:w)}" alt="${st>1?x.title+'造型的正面和背面':'還沒完成的造型剪影'}"></div><div><h3>${x.title}</h3><ul>${li(st>0,`收集 ${h} 張（${Math.min(n,h)}／${h}）`,nm[0])}${li(st>1,`收集 ${all} 張（${n}／${all}）`,nm[1]+'、'+nm[2]+'、稱號')}${li(st>2,`${all} 張都到銀框（${sv}／${all}）`,'整套會發光')}</ul>${st?`<button data-w ${x.w.slice(0,st>1?3:1).every(id=>d.wear[SHOP[id].slot]===id)?'disabled':''}>${st>1?'穿上整套':'戴上帽子'}</button>`:''}</div></section>
 <h3>${x.n}　${n}／${all}</h3><div class="gc-grid">${ids.map(mini).join('')}</div>${tip?`<p class="hint">${tip}</p>`:''}<p class="hint">在卡片對應的現象點答對題目，卡框會從銅框升級成銀框、金框。同一題最多算 3 次。</p>`);
 b.querySelectorAll('[data-t]').forEach(e=>e.onclick=()=>{book(e.dataset.t);$('#pbody').querySelector('[aria-pressed=true]').focus({preventScroll:true});});
 b.querySelector('[data-w]')?.addEventListener('click',()=>{wearSet(k);save();G.dress();UI.toast('換好造型了！');book(k);});
 b.querySelectorAll('[data-c]').forEach(e=>e.onclick=()=>card(e.dataset.c,{back:true}));}
// ---- 守門人 ----
function npc(){const d=S(),pass=d.npc[g()];const b=UI.panel('守門人 阿潮',`<p class="say">「想證明你認識這片海岸嗎？快問快答 5 題，每題 45 秒，答對 4 題就過關！」</p><p class="hint">第一次答對的題目得 10 金幣，答對過的得 2 金幣。${pass?'你已經通過這個模式，可以繼續挑戰賺金幣。':''}</p><button class="go">接受挑戰</button>`);
 b.querySelector('.go').onclick=()=>{UI.close(true);const q=Bank.draw(coastQs(),g(),5,{stats:d.stats});let i=0,ok=0,earn=0;const step=()=>{if(i>=q.length){const win=ok>=4;if(win)d.npc[g()]=1;coins(earn);save();return UI.panel('守門人 阿潮',`<p class="score">${ok}<small>／${q.length}</small></p><p class="say">「${win?'厲害！這片海岸你已經很熟了。':'差一點！多觀察幾個現象點，再回來找我。'}」</p><p class="center">獲得 ${earn} 金幣</p><button class="go">好</button>`,{onClose:badge}).querySelector('.go').onclick=()=>UI.close();}
   const c=q[i++],was=d.stats[c.id]?.ok;UI.ask(c,{title:'守門人 阿潮',head:UI.steps('快問快答',i,q.length,ok,4),where:'npc',time:45,next:i<q.length?'下一題':'看結果',done:r=>{if(r){ok++;earn+=was?2:10;}step();}});};step();};}
// ---- 墊腳石橋 ----
function stone(){const d=S();const c=Bank.draw(coastQs(),g(),1,{stats:d.stats})[0];if(!c)return;UI.ask(c,{title:'墊腳石橋',head:`<p class="step">第 ${d.stones+1}／6 塊石頭</p>`,where:'stone',next:'繼續',done:r=>{if(r){d.stones++;coins(5);save();UI.toast(d.stones<6?'石頭浮上來了！走過去再挑戰下一塊':'石橋完成！到燈塔看看','gold');}else UI.toast('石頭沒有出現，再試一題');}});}
function chest(){const d=S();d.chest=true;if(!d.owned.includes('light'))d.owned.push('light');d.wear.hat='light';coins(50);save();G.dress();UI.panel('燈塔寶箱',`<div class="rewards"><div><i class="coin big"></i><b>50 金幣</b></div><div>${icon('compass','big')}<b>燈塔帽</b><span>已經幫你戴上</span></div></div><button class="go">太棒了</button>`).querySelector('.go').onclick=()=>UI.close();}
// ---- 天空之城：進度另外存在 d.sky[年級]，不影響海岸進度、徽章和光柱解鎖 ----
const skyDone=()=>(S().sky??={})[g()]??={},skyCount=()=>Bank.SKYP.filter(k=>skyDone()[k]).length;
const skyLeft=()=>SKY.need-Math.max(0,...Object.values(S().done).map(x=>Object.keys(x).length));
// 只在自己電腦上試玩時，網址加 ?sky=1 可以直接打開光柱
const preview=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&/[?&]sky=1/.test(location.search);
const skyOpen=()=>preview||!!S()?.skyOpen;
const skyAt=k=>at('s:'+k,SKY_POINTS[k],SKY_POINTS[k].name,'觀察現象：'+SKY_POINTS[k].name);
function skyTarget(pl){const dn=skyDone(),cur=G.tgt?.key.startsWith('s:')&&G.tgt.key.slice(2);if(cur&&!dn[cur])return G.tgt=skyAt(cur);
 const d=k=>Math.hypot(SKY_POINTS[k].x-pl.x,SKY_POINTS[k].z-pl.z),k=Bank.SKYP.filter(k=>!dn[k]).sort((a,b)=>d(a)-d(b))[0];return G.tgt=k?skyAt(k):null;}
function skyPoint(k){const p=SKY_POINTS[k],again=!!skyDone()[k],qs=G.qs.filter(q=>q.p===k&&q.g<=g());
 const us=[...new Set(qs.sort((a,b)=>b.g-a.g).map(q=>q.u.replace(/^[\d-]+\s*/,'')))].slice(0,3);
 const b=UI.panel(p.name,`<p class="theme"><b>${SKY_PLACES[p.in].name}</b><span>學習主題：${esc(us.join('、'))}</span></p><ol class="flow" style="margin-top:12px"><li><b>看現象</b><span>${esc(p.see)}</span></li><li><b>闖關挑戰</b><span>答對 2 題就過關。答錯也沒關係，看完解析再試另一題。</span></li><li><b>領取獎勵</b><span>${again?'獎勵已經領過了，可以再練習一次。':`${skyCards(k).map(c=>`「${CODEX[c].name}」`).join('')}卡片、20 金幣`}</span></li></ol><button class="go">${again?'再練習一次':'開始闖關'}</button>`);
 b.querySelector('.go').onclick=()=>{UI.close(true);quiz(k,p.name,()=>{if(again){UI.toast('練習完成！');return save();}skyDone()[k]=1;coins(20);const cs=skyCards(k),nw=cs.filter(c=>S().codex[c]!==2);cs.forEach(codex);save();const n=skyCount(),show=i=>i<nw.length&&card(nw[i],{onClose:()=>show(i+1)});
  UI.panel(n<8?'觀察完成！':'天空之城探險完成！',`<div class="rewards">${cs.map(c=>`<div>${icon(CODEX[c].k,'big')}<b>${esc(CODEX[c].name)}</b><span>觀察紀錄卡</span></div>`).join('')}<div><i class="coin big"></i><b>20 金幣</b><span>可以換造型</span></div></div><p class="center">${n<8?`天空之城已完成 ${n}／8`:`<b>${esc(S().name)}</b> 完成了天空之城的${GRADES[g()]}挑戰！`}</p><button class="go">${nw.length?'看新卡片':'繼續探險'}</button>`).querySelector('.go').onclick=()=>nw.length?show(0):UI.close();});};}
// 卡片推出前就完成的天空之城、火山島任務，補發卡片
function skyGift(){const d=S(),l=IDS.filter(k=>!d.codex[k]&&Object.values((isSky(k)?d.sky:isVolc(k)?d.volc:0)||{}).some(x=>x[CODEX[k].p]));if(!l.length)return;l.forEach(k=>d.codex[k]=1);UI.toast(`補發 ${l.length} 張${l.every(isSky)?'天空之城':l.every(isVolc)?'火山島':''}卡片，打開卡冊看看！`,'gold');Save.write();}
function skyMap(pano,pl){const ks=Object.keys(SKY_POINTS),pc=(x,z,y)=>{const p=pano.at(x,z,y);return`left:${(p[0]*100).toFixed(2)}%;top:${(p[1]*100).toFixed(2)}%`;},st=k=>skyDone()[k]?['已完成','ok']:['可以觀察','go2'];
 const b=UI.panel('天空之城地圖',`<div class="mapbar"><span>${GRADES[g()]}模式　<span style="white-space:nowrap">已完成 ${skyCount()}／8</span><small id="mapt">點選地點，就會帶你過去</small></span></div><div class="mapwrap"><div class="mapin">${Object.values(SKY_PLACES).map(p=>`<span class="zone" style="${pc(p.x,p.z,p.map??p.y-3)}">${p.name}</span>`).join('')}<span class="zone" style="${pc(Mirror.AT.x,Mirror.AT.z,-2)}">守塔人</span>${volcShow()?`<span class="zone" style="${pc(VOLC.dock.x,VOLC.dock.z,-4)}">熱氣球${volcOpen()?'':`<small>還差 ${volcLeft()} 個</small>`}</span>`:''}${ks.map((k,i)=>`<button class="pin ${st(k)[1]}" data-p="${k}" style="${pc(SKY_POINTS[k].x,SKY_POINTS[k].z)}" aria-label="${i+1} ${SKY_POINTS[k].name}，${st(k)[0]}">${i+1}</button>`).join('')}<span class="me" style="${pc(pl.x,pl.z,pl.y)}"><i></i>你在這裡</span></div></div><div class="maplist">${ks.map((k,i)=>`<button data-p="${k}"><b class="${st(k)[1]}">${i+1}</b><span>${SKY_POINTS[k].name}<small>${SKY_PLACES[SKY_POINTS[k].in].name}${skyDone()[k]?'・已完成':''}</small></span></button>`).join('')}</div>`,{cls:'wide'});
 const im=pano.img;im.setAttribute('aria-hidden','true');b.querySelector('.mapin').prepend(im);
 b.querySelectorAll('[data-p]').forEach(e=>e.onclick=()=>{const k=e.dataset.p;b.querySelectorAll('[data-p]').forEach(x=>x.classList.toggle('sel',x.dataset.p===k));const m=b.querySelector('#mapt');if(skyDone()[k]){m.textContent=SKY_POINTS[k].name+'已經完成了';return;}G.tgt=skyAt(k);refresh();m.textContent='目標已設為：'+SKY_POINTS[k].name;});}
// ---- 火山島：進度另外存在 d.volc[年級]，不影響海岸和天空之城 ----
// 只在自己電腦上試玩時，網址加 ?volcano=1 可以直接出現熱氣球
const VK=Object.keys(VOLC_POINTS),volcDone=()=>(S().volc??={})[g()]??={},volcCount=()=>VK.filter(k=>volcDone()[k]).length;
const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),volcShow=()=>VOLC.live||local;
const volcLeft=()=>VOLC.need-Math.max(0,...Object.values(S().sky||{}).map(x=>Object.keys(x).length));
const volcOpen=()=>volcShow()&&(local&&/[?&]volcano=1/.test(location.search)||!!S()?.volcOpen);
const volcAt=k=>at('v:'+k,VOLC_POINTS[k],VOLC_POINTS[k].name,'觀察現象：'+VOLC_POINTS[k].name);
function volcTarget(pl){const cur=G.tgt?.key.startsWith('v:')&&G.tgt.key.slice(2);if(cur&&!volcDone()[cur])return G.tgt=volcAt(cur);
 const d=k=>Math.hypot(VOLC_POINTS[k].x-pl.x,VOLC_POINTS[k].z-pl.z),k=VK.filter(k=>!volcDone()[k]).sort((a,b)=>d(a)-d(b))[0];return G.tgt=k?volcAt(k):null;}
function volcPoint(k){const p=VOLC_POINTS[k],cs=skyCards(k),again=!!volcDone()[k],qs=G.qs.filter(q=>q.p===k&&q.g<=g());
 if(!qs.length){UI.panel(p.name,`<p class="theme"><b>${VOLC_PLACES[p.in].name}</b></p><p>${esc(p.see)}</p><p class="hint">這裡的題目還在準備中，可以先四處看看。</p><button class="go">繼續探險</button>`).querySelector('.go').onclick=()=>UI.close();return;}
 const us=[...new Set(qs.sort((a,b)=>b.g-a.g).map(q=>q.u.replace(/^[\d-]+\s*/,'')))].slice(0,3);
 const b=UI.panel(p.name,`<p class="theme"><b>${VOLC_PLACES[p.in].name}</b><span>學習主題：${esc(us.join('、'))}</span></p><ol class="flow" style="margin-top:12px"><li><b>看現象</b><span>${esc(p.see)}</span></li><li><b>闖關挑戰</b><span>答對 2 題就過關。答錯也沒關係，看完解析再試另一題。</span></li><li><b>領取獎勵</b><span>${again?'獎勵已經領過了，可以再練習一次。':`${cs.length?cs.map(c=>`「${CODEX[c].name}」`).join('')+'卡片、':''}20 金幣`}</span></li></ol><button class="go">${again?'再練習一次':'開始闖關'}</button>`);
 b.querySelector('.go').onclick=()=>{UI.close(true);quiz(k,p.name,()=>{if(again){UI.toast('練習完成！');return save();}volcDone()[k]=1;coins(20);const nw=cs.filter(c=>S().codex[c]!==2);cs.forEach(codex);save();const n=volcCount(),show=i=>i<nw.length&&card(nw[i],{onClose:()=>show(i+1)});
  UI.panel(n<8?'觀察完成！':'火山島探險完成！',`<div class="rewards">${cs.map(c=>`<div>${icon(CODEX[c].k,'big')}<b>${esc(CODEX[c].name)}</b><span>觀察紀錄卡</span></div>`).join('')}<div><i class="coin big"></i><b>20 金幣</b><span>可以換造型</span></div></div><p class="center">${n<8?`火山島已完成 ${n}／8`:`<b>${esc(S().name)}</b> 完成了火山島的${GRADES[g()]}挑戰！`}</p><button class="go">${nw.length?'看新卡片':'繼續探險'}</button>`).querySelector('.go').onclick=()=>nw.length?show(0):UI.close();});};}
function volcMap(pano,pl){const pc=(x,z,y)=>{const p=pano.at(x,z,y);return`left:${(p[0]*100).toFixed(2)}%;top:${(p[1]*100).toFixed(2)}%`;},st=k=>volcDone()[k]?'ok':'go2';
 const b=UI.panel('火山島地圖',`<div class="mapbar"><span>${GRADES[g()]}模式　<span style="white-space:nowrap">已完成 ${volcCount()}／8</span><small id="mapt">點選地點，就會帶你過去</small></span></div><div class="mapwrap"><div class="mapin">${Object.values(VOLC_PLACES).map(p=>`<span class="zone" style="${pc(p.x,p.z,p.map??p.y-3)}">${p.name}</span>`).join('')}<span class="zone" style="${pc(Quake.AT.x,Quake.AT.z,5)}">地質隊長</span>${VK.map((k,i)=>`<button class="pin ${st(k)}" data-p="${k}" style="${pc(VOLC_POINTS[k].x,VOLC_POINTS[k].z)}" aria-label="${i+1} ${VOLC_POINTS[k].name}">${i+1}</button>`).join('')}<span class="me" style="${pc(pl.x,pl.z,pl.y)}"><i></i>你在這裡</span></div></div><div class="maplist">${VK.map((k,i)=>`<button data-p="${k}"><b class="${st(k)}">${i+1}</b><span>${VOLC_POINTS[k].name}<small>${VOLC_PLACES[VOLC_POINTS[k].in].name}${volcDone()[k]?'・已完成':''}</small></span></button>`).join('')}</div>`,{cls:'wide'});
 const im=pano.img;im.setAttribute('aria-hidden','true');b.querySelector('.mapin').prepend(im);
 b.querySelectorAll('[data-p]').forEach(e=>e.onclick=()=>{const k=e.dataset.p;b.querySelectorAll('[data-p]').forEach(x=>x.classList.toggle('sel',x.dataset.p===k));const m=b.querySelector('#mapt');if(volcDone()[k]){m.textContent=VOLC_POINTS[k].name+'已經完成了';return;}G.tgt=volcAt(k);refresh();m.textContent='目標已設為：'+VOLC_POINTS[k].name;});}
// ---- 全島地圖 ----
function map(pano,pl){const d=S(),ks=Object.keys(POINTS),pc=(x,z,y)=>{const p=pano.at(x,z,y);return`left:${(p[0]*100).toFixed(2)}%;top:${(p[1]*100).toFixed(2)}%`;};
 const stat=k=>{const t=POINTS[k].tool;return done()[k]?['已完成','ok']:t&&d.tools[t]!=='lab'?[d.tools[t]?`先登記${TOOLS[t].name}`:`需要${TOOLS[t].name}`,'wait']:['可以觀察','go2'];};
 const b=UI.panel('全島地圖',`<div class="mapbar"><span>${GRADES[g()]}模式　<span style="white-space:nowrap">已完成 ${doneCount()}／8</span><small id="mapt">點選地點，就會帶你過去</small></span><button data-z>放大我的位置</button></div><div class="mapwrap"><div class="mapin">${ZONES.filter(z=>!z.open).map(z=>`<span class="zone" style="${pc(z.x*1.7,z.z*1.7)}">${z.name}<small>即將開放</small></span>`).join('')}<span class="zone lab" style="${pc(0,-4,8)}">實驗室</span><span class="zone" style="${pc(Duel.AT.x+4,Duel.AT.z,3)}">螃蟹船長</span><span class="zone" style="${pc(SKY.gate.x-3,SKY.gate.z,9)}">天空光柱${skyOpen()?'':`<small>還差 ${skyLeft()} 個任務</small>`}</span>${ks.map((k,i)=>`<button class="pin ${stat(k)[1]}" data-p="${k}" style="${pc(POINTS[k].x,POINTS[k].z)}" aria-label="${i+1} ${POINTS[k].name}，${stat(k)[0]}">${i+1}</button>`).join('')}<span class="me" style="${pc(pl.x,pl.z,pl.y)}"><i></i>你在這裡</span></div></div><div class="maplist">${ks.map((k,i)=>`<button data-p="${k}"><b class="${stat(k)[1]}">${i+1}</b><span>${POINTS[k].name}<small>${stat(k)[0]}</small></span></button>`).join('')}</div>`,{cls:'wide'});
 const inn=b.querySelector('.mapin'),wrap=b.querySelector('.mapwrap'),zb=b.querySelector('[data-z]');const im=pano.img;im.className='';im.setAttribute('aria-hidden','true');inn.prepend(im);
 const center=(x,z)=>{const p=pano.at(x,z);wrap.scrollLeft=p[0]*inn.offsetWidth-wrap.clientWidth/2;wrap.scrollTop=p[1]*inn.offsetHeight-wrap.clientHeight/2;};
 zb.onclick=()=>{const on=wrap.classList.toggle('zoom');zb.textContent=on?'看全景':'放大我的位置';if(on)center(pl.x,pl.z);};
 b.querySelectorAll('[data-p]').forEach(e=>e.onclick=()=>{const k=e.dataset.p;b.querySelectorAll('[data-p]').forEach(x=>x.classList.toggle('sel',x.dataset.p===k));if(wrap.classList.contains('zoom'))center(POINTS[k].x,POINTS[k].z);const m=b.querySelector('#mapt');if(done()[k]){m.textContent=POINTS[k].name+'已經完成了';return;}G.want=k;target(pl,G.high);showGoal();m.textContent=ready(k)?'目標已設為：'+POINTS[k].name:`目標已設為：先去${G.tgt.key==='shelf'?'置物架登記':'找'+G.tgt.name}`;});
 const tk=G.tgt?.key.startsWith('p:')&&G.tgt.key.slice(2);if(tk)b.querySelector(`.pin[data-p=${tk}]`).classList.add('tgt');}
// ---- 班級排行榜 ----
let rankNo=0;
async function rank(){const d=S(),no=++rankNo;UI.panel(Save.isGuest?'排行榜':`${d.cls} 排行榜`,'<p class="center" id="rk">正在整理名次…</p>');const r=await Save.rank();
 if(no!==rankNo||!UI.open||!$('#rk'))return; // 等待時已經關掉或打開別的視窗
 if(r.from==='guest'){$('#rk').textContent='遊客試玩不會上排行榜。想和同學比，請到選單按「結束試玩」，再用班級和名字登入。';return;}
 if(r.from==='off'){$('#rk').textContent='老師目前沒有開放排行榜。';return;}
 const m=r.me,row=x=>`<li class="${x.name===d.name?'mine':''}"><b class="r${x.rank}">${x.rank}</b><span>${esc(x.name)}${x.name===d.name?'<small>你</small>':''}</span><em>${x.score} 分</em></li>`;
 const msg=!m?'':!m.score?'完成第一個任務就能上榜':m.rank===1?(r.total>1?'你目前是第一名':'目前只有你上榜'):`再 ${m.gap} 分就能追上第 ${m.next} 名`;
 UI.panel(`${d.cls} 排行榜`,`${m?`<div class="myrank"><div><small>我的名次</small><b>${m.score?`第 ${m.rank} 名`:'還沒上榜'}</b></div><div><small>探險積分</small><b>${m.score} 分</b></div><p>${msg}</p></div>`:''}
 ${r.from==='device'?'<p class="hint">目前只比這台裝置上玩過的人。老師接上 Google 試算表後，就能跟全班比。</p>':r.from==='offline'?'<p class="hint">現在連不上網路，先顯示這台裝置上的名次。</p>':''}
 <ol class="rank">${r.top.filter(x=>x.score).map(row).join('')}</ol>${m&&m.score&&!r.top.some(x=>x.name===d.name)?`<ol class="rank own">${row(m)}</ol>`:''}
 <h3>積分怎麼算</h3><p class="hint">第一次答對一題 10 分，完成一個現象點 20 分（海岸、天空之城、火山島都算），做完一個實驗 20 分，一塊墊腳石 5 分，一張卡片 5 分，海岸徽章 100 分。同一題重複答對不會再加分，花金幣也不會扣分。</p>`);}
function menu(){const d=S();const b=UI.panel('選單',`<p><b>${Save.isGuest?'遊客試玩（不會保存進度）':`${esc(d.cls)}　${esc(d.name)}`}</b></p><h3>年級模式</h3><div class="two three">${[7,8,9].map(n=>`<button data-g="${n}" class="${d.grade===n?'on':''}">${GRADES[n]}</button>`).join('')}</div><p class="hint">七年級只出七年級的題目；八年級混七、八年級；九年級混三年。各模式的任務進度分開計算。</p><h3>操作</h3><p class="hint">電腦：WASD 或方向鍵走路，空白鍵跳，E 互動，M 看地圖，拖曳畫面轉視角。<br>手機、平板：左邊搖桿走路，右邊按鈕跳躍和互動，點右上角看地圖，滑動畫面轉視角。</p><div class="two"><button data-a="home">回實驗室</button><button data-a="out">${Save.isGuest?'結束試玩':'換人登入'}</button></div>${CONFIG.HOME?'<p class="center"><button data-a="site">← 阿豪自然</button></p>':''}`);
 b.querySelectorAll('[data-g]').forEach(x=>x.onclick=()=>{d.grade=+x.dataset.g;save();menu();});b.querySelector('[data-a=home]').onclick=()=>{G.home();UI.close();};b.querySelector('[data-a=out]').onclick=async()=>{Save.write();await Promise.race([Save.sync(),new Promise(r=>setTimeout(r,3000))]);location.reload();};
 const site=b.querySelector('[data-a=site]');if(site)site.onclick=async()=>{Save.write();await Promise.race([Save.sync(),new Promise(r=>setTimeout(r,3000))]);location.href=CONFIG.HOME;};}
window.Tasks=Object.assign(G,{sets,setShow,look,stage,cardsOf,refresh,point,shelf,bench,shop,book,npc,stone,chest,rank,menu,map,target,showGoal,skyLeft,skyOpen,skyTarget,skyDone,skyPoint,skyMap,skyGift,volcOpen,volcShow,volcLeft,volcDone,volcTarget,volcPoint,volcMap,card,codex,coins,save,done});
})();
