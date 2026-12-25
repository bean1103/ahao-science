// 模擬考詳解共用程式：題目資料在 data/1.js～4.js，每份考卷的頁面只負責載入資料。
// 網址加 #題號 可以直接打開那一題，例如 1.html#12
const CH={"7-1-1":"七上 Ch.1 生命世界與科學方法","7-1-2":"七上 Ch.2 生物體的組成","7-1-3":"七上 Ch.3 生物體的營養","7-1-4":"七上 Ch.4 生物體的運輸作用","7-1-5":"七上 Ch.5 生物體的協調作用","7-1-6":"七上 Ch.6 生物體的恆定性",
"8-1-1":"八上 Ch.1 基本測量","8-1-2":"八上 Ch.2 物質的世界","8-1-3":"八上 Ch.3 波動與聲音","8-1-4":"八上 Ch.4 光、影像與顏色","8-1-5":"八上 Ch.5 溫度與熱","8-1-6":"八上 Ch.6 物質的基本結構",
"8-2-1":"八下 Ch.1 化學反應","8-2-2":"八下 Ch.2 氧化還原反應","8-2-3":"八下 Ch.3 電解質與酸鹼鹽","8-2-4":"八下 Ch.4 反應速率與平衡","8-2-5":"八下 Ch.5 有機化合物","8-2-6":"八下 Ch.6 力與壓力",
"9-1-1":"九上 Ch.1 直線運動","9-1-2":"九上 Ch.2 力與運動","9-1-3":"九上 Ch.3 功與能","9-1-4":"九上 Ch.4 基本的電學","9-1-5":"九上 Ch.5 地球的環境","9-1-6":"九上 Ch.6 板塊運動與岩層","9-1-7":"九上 Ch.7 浩瀚的宇宙",
"9-2-1":"九下 Ch.1 電流的效應","9-2-2":"九下 Ch.2 電與磁","9-2-3":"九下 Ch.3 天氣","9-2-4":"九下 Ch.4 全球變遷"};
const SUBJ={生:"生物",理:"理化",地:"地科"};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const marksOf=n=>{try{return JSON.parse(localStorage.getItem("ahao-mock-"+n))||{}}catch(e){return {}}};
const saveMarks=(n,m)=>{try{localStorage.setItem("ahao-mock-"+n,JSON.stringify(m))}catch(e){}};

// 把「(A)…；(B)…」拆成一個選項一行；其他文字維持原樣
function splitDetail(t){
  const re=/(^|[；。\n])\s*((?:\([A-D]\))+)/g,cuts=[];let m;
  while((m=re.exec(t)))cuts.push({at:m.index+m[1].length,from:re.lastIndex,opt:m[2]});
  if(cuts.length<2)return [{text:t}];
  const out=[];const head=t.slice(0,cuts[0].at).trim();if(head)out.push({text:head});
  cuts.forEach((c,i)=>{
    let s=t.slice(c.from,cuts[i+1]?cuts[i+1].at:undefined).trim(),tail="";
    if(i===cuts.length-1){const k=s.search(/。(?!$)/);if(k>-1){tail=s.slice(k+1).trim();s=s.slice(0,k+1)}}
    out.push({opt:c.opt.replace(/[()]/g,""),text:s.replace(/；$/,"。")});
    if(tail&&!/^故選\([A-D]\)。?$/.test(tail))out.push({text:tail});
  });
  return out;
}
function detailHtml(q){
  return splitDetail(q.detail).map(p=>p.opt?`<div class="opt ${q.ans&&p.opt.includes(q.ans)?"hit":""}"><b>${p.opt.split("").map(x=>`(${x})`).join("")}</b><span>${esc(p.text)}</span></div>`:`<p>${esc(p.text)}</p>`).join("");
}

function MOCK(exam){
  const $=document.getElementById("app"),qs=exam.items,byId=id=>qs.find(q=>q.id===id);
  const st={f:"all",kw:"",show:true};let marks=marksOf(exam.n),listY=0,wasDetail=false;
  const pool=()=>qs.filter(q=>st.f==="all"||(st.f==="x"?marks[q.id]==="x":q.subj===st.f));
  const count=s=>qs.filter(q=>q.subj===s).length;

  $.innerHTML=`<div id="list"><a class="back" href="index.html">‹ 模擬考詳解</a><h1>${esc(exam.title)}</h1>
    <p class="lead">點題號看解析。答錯的題目可以標記，之後只複習錯題。</p>
    <input class="find" type="search" enterkeyhint="search" aria-label="找題號或關鍵字" placeholder="找題號或關鍵字，例如 25、浮力">
    <div class="chips"></div><div id="res" aria-live="polite"></div></div><div id="detail" hidden></div>`;
  const L=$.querySelector("#list"),D=$.querySelector("#detail"),F=$.querySelector(".find");

  function drawList(){
    const wrong=qs.filter(q=>marks[q.id]==="x").length;
    const chip=(k,t)=>`<button class="chip" data-f="${k}" aria-pressed="${st.f===k}">${t}</button>`;
    L.querySelector(".chips").innerHTML=chip("all","全部")+Object.keys(SUBJ).filter(count).map(k=>chip(k,`${SUBJ[k]} ${count(k)}`)).join("")+chip("x",`我的錯題 ${wrong}`)+
      `<button class="chip" data-show aria-pressed="${st.show}">顯示答案</button>`;
    const p=pool(),kw=st.kw.trim();let h;
    if(kw&&!/^\d+$/.test(kw)){
      const r=p.filter(q=>[q.key,q.detail,q.more||"",CH[q.ch]||q.ch].join(" ").toLowerCase().includes(kw.toLowerCase()));
      h=r.length?r.map(q=>`<a class="row s${q.subj}" href="#${q.id}"><b>${q.id}</b><span>${esc(q.key)}</span>${st.show?`<em>${q.ans||"?"}</em>`:""}</a>`).join(""):`<p class="empty">找不到「${esc(kw)}」，換個關鍵字試試。</p>`;
    }else{
      const r=kw?p.filter(q=>q.id===+kw):p;
      h=r.length?`<div class="grid">${r.map(q=>{const m=marks[q.id]||"";return `<a class="cell s${q.subj} ${m}" href="#${q.id}" aria-label="第 ${q.id} 題，${SUBJ[q.subj]}${m?(m==="x"?"，標記為錯題":"，已看懂"):""}">${m?`<i>${m==="x"?"✗":"✓"}</i>`:""}${q.id}${st.show?`<small>${q.ans||"?"}</small>`:""}</a>`}).join("")}</div>
        <p class="key">${Object.keys(SUBJ).filter(count).map(k=>`<span class="s${k}">${SUBJ[k]}</span>`).join("")}</p>`
        :`<p class="empty">${st.f==="x"&&!wrong?"還沒有標記錯題。打開題目，按「這題我錯了」就會收在這裡。":"沒有符合的題目。"}</p>`;
    }
    L.querySelector("#res").innerHTML=h;
  }

  function drawDetail(q){
    let p=pool();if(!p.includes(q))p=qs;
    const i=p.indexOf(q),prev=p[i-1],next=p[i+1],site=CH[q.ch],m=marks[q.id];
    D.className="s"+q.subj;
    D.innerHTML=`<a class="back" href="#" data-list>‹ ${esc(exam.title)}</a>
      <div class="qhead"><div class="ans ${q.ans?"":"none"}" aria-label="答案 ${q.ans||"待補"}">${q.ans||"待補"}</div><div><p>第 ${q.id} 題　<b>${SUBJ[q.subj]}</b></p><h1>${esc(q.key||"解析整理中")}</h1></div></div>
      ${q.detail?`<div class="card"><h2>解析</h2>${detailHtml(q)}</div>`:`<div class="card"><p>這一題的解析還在整理，先對答案，阿豪老師會再補上。</p></div>`}
      ${q.more?`<div class="card more"><h2>觀念補充</h2><p>${esc(q.more)}</p></div>`:""}
      ${site?`<a class="go" href="../../index.html#ch-${q.ch}"><span>複習這一章：${site}</span>›</a>`:""}
      <div class="mark"><button data-m="x" aria-pressed="${m==="x"}">✗ 這題我錯了</button><button data-m="ok" aria-pressed="${m==="ok"}">✓ 我看懂了</button></div>
      ${q.quote?`<p class="quote">「${esc(q.quote)}」</p>`:""}
      <nav class="pager" aria-label="換題">${prev?`<a href="#${prev.id}">‹ 第 ${prev.id} 題</a>`:'<span class="off"></span>'}<a href="#" data-list>題號</a>${next?`<a class="nx" href="#${next.id}">第 ${next.id} 題 ›</a>`:'<span class="off"></span>'}</nav>`;
  }

  function route(){
    const q=byId(+location.hash.slice(1));
    if(q){if(!wasDetail)listY=scrollY;drawDetail(q);L.hidden=true;D.hidden=false;scrollTo(0,0);document.title=`第 ${q.id} 題 · ${exam.title}`}
    else{drawList();D.hidden=true;L.hidden=false;if(wasDetail)scrollTo(0,listY);document.title=`${exam.title}詳解 · 阿豪自然`}
    wasDetail=!!q;
  }
  L.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
    if("show" in b.dataset)st.show=!st.show;else st.f=b.dataset.f;drawList();
    L.querySelector("show" in b.dataset?"[data-show]":`[data-f="${b.dataset.f}"]`).focus({preventScroll:true})});
  F.addEventListener("input",()=>{st.kw=F.value;drawList()});
  F.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing&&/^\d+$/.test(F.value.trim())&&byId(+F.value)){location.hash=+F.value;F.value=st.kw=""}});
  D.addEventListener("click",e=>{
    const b=e.target.closest("[data-m]");if(!b)return;
    const id=+location.hash.slice(1);marks=marksOf(exam.n);
    if(marks[id]===b.dataset.m)delete marks[id];else marks[id]=b.dataset.m;
    saveMarks(exam.n,marks);D.querySelectorAll("[data-m]").forEach(x=>x.setAttribute("aria-pressed",marks[id]===x.dataset.m))});
  addEventListener("hashchange",route);route();
}
