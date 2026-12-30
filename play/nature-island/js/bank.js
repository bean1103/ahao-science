// 題庫：讀 CSV、檢查格式、依年級和現象點出題
(function(){
const POINTS=['pool','wave','float','tide','cave','salt','sand','plant'],SKYP=['moon','dial','prism','mirror','vine','tree','strata','bridge'],VOLCP=['lava','sulfur','egg','spring','fold','quake','rocks','fire'];
function parseCSV(t){
  t=t.replace(/^\ufeff/,'');const rows=[];let r=[],c='',q=false;
  for(let i=0;i<t.length;i++){const ch=t[i];
    if(q){ if(ch==='"'){ if(t[i+1]==='"'){c+='"';i++;} else q=false; } else c+=ch; }
    else if(ch==='"')q=true; else if(ch===','){r.push(c);c='';}
    else if(ch==='\n'||ch==='\r'){ if(ch==='\r'&&t[i+1]==='\n')i++; r.push(c);c=''; if(r.some(x=>x.trim()))rows.push(r); r=[]; }
    else c+=ch; }
  r.push(c); if(r.some(x=>x.trim()))rows.push(r); return rows;
}
// rows: 第一列是標題。回傳可用的題目與錯誤說明
function fromRows(rows){
  const errors=[],list=[],seen={}; if(!rows.length)return{list,errors:['題庫是空的']};
  const h=rows[0].map(x=>String(x).trim()), need=['題號','現象點','年級','題目','A','B','C','D','答案','冊別','講義單元'];
  const miss=need.filter(n=>!h.includes(n)); if(miss.length)return{list,errors:['缺少欄位：'+miss.join('、')]};
  const g=(r,n)=>String(r[h.indexOf(n)]??'').trim();
  rows.slice(1).forEach((r,i)=>{
    const n=`第 ${i+2} 列`; if(/^(n|否)$/i.test(g(r,'啟用')))return; if(!r.some(x=>String(x).trim()))return;
    const id=g(r,'題號'),p=g(r,'現象點'),gr=+g(r,'年級'),o=['A','B','C','D'].map(k=>g(r,k)),a='ABCD'.indexOf(g(r,'答案').toUpperCase());
    const bad=[]; if(!/^[\w-]{1,30}$/.test(id))bad.push('題號要用英文或數字'); else if(seen[id])bad.push('題號重複 '+id);
    if(!POINTS.concat(SKYP,VOLCP).includes(p))bad.push('現象點不認得「'+p+'」'); if(![7,8,9].includes(gr))bad.push('年級要填 7、8 或 9');
    if(!g(r,'題目'))bad.push('沒有題目'); if(o.some(x=>!x))bad.push('選項沒填滿'); if(new Set(o).size<4)bad.push('選項重複');
    if(a<0||!g(r,'答案'))bad.push('答案要填 A～D'); if(!g(r,'講義單元'))bad.push('沒有講義單元');
    if(bad.length){errors.push(n+'：'+bad.join('、'));return;}
    seen[id]=1; list.push({id,p,g:gr,q:g(r,'題目'),o,a,v:g(r,'冊別'),u:g(r,'講義單元'),e:g(r,'解析'),k:g(r,'關鍵字')});
  });
  return{list,errors};
}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
// 七年級只出七年級；八年級以八年級為主、混七年級；九年級三年都混
function draw(all,mode,n,opt={}){
  const pool=all.filter(q=>q.g<=mode&&(!opt.point||q.p===opt.point));
  const seen=opt.stats||{}, score=q=>(seen[q.id]?(seen[q.id].ok<seen[q.id].n?1:2):0)+Math.random()*.9;
  const by={};shuffle(pool).sort((a,b)=>score(a)-score(b)).forEach(q=>(by[q.g]??=[]).push(q));
  const order=mode===9?shuffle([7,8,9]).sort((a,b)=>(b===9)-(a===9)):mode===8?[8,8,7]:[7], out=[];
  let i=0,guard=0; while(out.length<n&&guard++<200){const l=by[order[i++%order.length]]; if(l&&l.length)out.push(l.shift());}
  return shuffle(out);
}
// 選項每次重新洗牌
function present(q){const ix=shuffle([0,1,2,3]);return{q,opts:ix.map(i=>q.o[i]),correct:ix.indexOf(q.a),map:ix};}
window.Bank={POINTS,SKYP,VOLCP,parseCSV,fromRows,fromCSV:t=>fromRows(parseCSV(t)),draw,present,shuffle};
})();
