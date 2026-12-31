// 存檔：先存在裝置，有設定 API 時同步到 Google 試算表
(function(){
const API=(CONFIG.API||'').trim(), P='island1:', K='island1:queue';
const ls={get(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}}};
const norm=s=>String(s||'').normalize('NFKC').trim().replace(/\s+/g,' ').slice(0,20);
const key=(c,n)=>P+'save:'+c+'|'+n;
const fresh=(cls,name,grade)=>({v:1,cls,name,grade,char:0,wear:{hat:null,coat:null,acc:null},owned:[],coins:0,tools:{},samples:[],done:{},exps:{},codex:{},sets:{},title:null,stones:0,chest:false,npc:{},badge:{},stats:{},pos:null,clock:null,updated:0});
// 探險積分：只算不同題目與完成的任務，重複刷題、花金幣都不影響。改這裡時，後端 Code.gs 的 score_ 也要一起改
function score(d){const n=o=>Object.keys(o||{}).length,points=[d.done,d.sky,d.volc].reduce((s,z)=>s+Object.values(z||{}).reduce((t,x)=>t+n(x),0),0); // 海岸、天空之城、火山島的現象點
  return Object.values(d.stats||{}).filter(s=>s.ok>0).length*10+points*20+n(d.exps)*20+(d.stones||0)*5+n(d.codex)*5+n(d.badge)*100;}
// 只列前 10 名；其他人只看得到自己的名次
function ranking(list,name){list=list.filter(x=>x.score>0||x.name===name).sort((a,b)=>b.score-a.score);list.forEach((x,i)=>x.rank=i&&list[i-1].score===x.score?list[i-1].rank:i+1);
  const me=list.find(x=>x.name===name)||null,up=me&&list.filter(x=>x.score>me.score).pop();return{total:list.length,top:list.slice(0,10),me:me&&{...me,gap:up?up.score-me.score:0,next:up?up.rank:0}};}
async function call(body){ // text/plain：避免瀏覽器預檢，Apps Script 才收得到
  const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
  try{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body),signal:c.signal});const j=await r.json();if(!j.ok)throw Object.assign(Error(j.error||'伺服器錯誤'),{blocked:!!j.blocked});return j;}finally{clearTimeout(t);}
}
const S={cur:null,status:API?'idle':'local',onStatus(){},
  norm,last:()=>ls.get(P+'last'),
  async open(cls,name,grade){cls=norm(cls);name=norm(name);let d=ls.get(key(cls,name));
    if(API){try{const j=await call({action:'load',cls,name});if(j.blocked)return{blocked:true};if(j.data&&(!d||j.data.updated>d.updated))d=j.data;S.set('ok');}catch{S.set('offline');}}
    const isNew=!d;d=Object.assign(fresh(cls,name,grade),d||{});d.grade=grade;S.cur=d;S.write();return{data:d,isNew};},
  // 遊客試玩：不存在裝置、不送試算表、不上排行；離開頁面就清空
  guest(grade){S.isGuest=true;S.status='guest';S.cur=fresh('遊客','遊客',grade);return{data:S.cur,isNew:true};},
  set(s){S.status=s;S.onStatus(s);},
  write(){const d=S.cur;if(!d||S.blocked||S.isGuest)return;d.updated=Date.now();if(!ls.set(key(d.cls,d.name),d))S.set('full');ls.set(P+'last',{cls:d.cls,name:d.name,grade:d.grade,char:d.char});S.dirty=true;},
  answer(q,choice,ok,where){const d=S.cur,s=d.stats[q.id]??={n:0,ok:0};s.n++;if(ok)s.ok++;if(S.isGuest)return;
    const r={id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),t:new Date().toISOString(),cls:d.cls,name:d.name,mode:d.grade,qid:q.id,choice:'ABCD'[choice],ok:ok?1:0,where};
    const log=ls.get(P+'log')||[];log.push(r);ls.set(P+'log',log.slice(-3000));
    if(API){const w=ls.get(K)||[];w.push(r);ls.set(K,w);}S.write();},
  // 只送現在這位學生的作答；同一台裝置上別人還沒送出的，等本人登入再送
  async sync(){if(!API||S.busy||S.blocked||S.isGuest||!S.cur)return;const d=S.cur,w=(ls.get(K)||[]).filter(x=>x.cls===d.cls&&x.name===d.name).slice(0,100);if(!S.dirty&&!w.length)return;S.busy=true;S.dirty=false;
    try{await call({action:'save',data:d,answers:w});const sent=new Set(w.map(x=>x.id));ls.set(K,(ls.get(K)||[]).filter(x=>!sent.has(x.id)));S.set('ok');}catch(e){if(e.blocked){S.blocked=true;ls.set(P+'last',{...ls.get(P+'last'),name:'',blocked:true});S.set('blocked');}else{S.dirty=true;S.set('offline');}}finally{S.busy=false;}},
  score,
  async rank(){if(S.isGuest)return{from:'guest',top:[],me:null};const d=S.cur,local=()=>{const pre=key(d.cls,''),l=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(pre)){const x=ls.get(k);if(x)l.push({name:x.name,score:score(x)});}}return ranking(l,d.name);};
    S.write();if(!API)return{from:'device',...local()};
    for(let i=0;S.busy&&i<40;i++)await new Promise(r=>setTimeout(r,100)); // 先等上一次同步，再送出最新進度
    await S.sync();
    try{const j=await call({action:'rank',cls:d.cls,name:d.name});return j.off?{from:'off'}:{from:'cloud',total:j.total,top:j.top,me:j.me};}catch{return{from:'offline',...local()};}},
  async questions(){ // 線上試算表 → 題庫.csv → 內建題庫
    if(API)try{const r=await fetch(API+'?action=questions');const j=await r.json();if(j.ok){const b=Bank.fromRows(j.rows);if(b.list.length)return b.list;}}catch{}
    if(location.protocol.startsWith('http'))try{const r=await fetch('題庫.csv',{cache:'no-cache'});if(r.ok){const b=Bank.fromCSV(await r.text());if(b.list.length)return b.list;}}catch{}
    return QUESTIONS;},
};
setInterval(()=>S.sync(),15000);
addEventListener('visibilitychange',()=>{if(document.hidden){S.write();S.sync();}});
window.Save=S;
})();
