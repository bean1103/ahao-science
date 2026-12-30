// 介面：面板、題目、提示
(function(){
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I={ // 簡單線條圖示
 jar:'<rect x="7" y="8" width="10" height="13" rx="2"/><path d="M8 4h8v4H8zM7 14h10"/>',thermo:'<path d="M10 4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0zM12 9v8"/>',
 scope:'<path d="M10 3l4 1-3 9-4-1zM6 21h12M9 17h5a5 5 0 0 0 1-9"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="M15 9l-2 5-4 1 2-5z"/>',
 spring:'<path d="M12 2v3M8 5h8v9H8zM8 8h4M8 11h4M12 14v3a2 2 0 1 0 2 2"/>',sample:'<path d="M9 3h6M10 3v6l-5 10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2L14 9V3M8 14h8"/>',
 生物:'<path d="M4 15c0-6 5-9 9-9s7 3 7 6-3 5-6 5H4zM13 11a2 2 0 1 0 2 2M6 17l-1 3M10 17v3M14 17l1 3"/>',岩石:'<path d="M4 17l3-9 6-3 6 5 1 7-5 3H7zM7 8l5 4 7-2M12 12l-1 8"/>',
 天體:'<path d="M20 14A8 8 0 1 1 10 4a6.500 6.500 0 0 0 10 10z"/>',現象:'<path d="M2 9c3-4 5-4 7 0s5 4 7 0 4-3 6-1M2 16c3-4 5-4 7 0s5 4 7 0 4-3 6-1"/>',光波力:'<path d="M12 5l6 11H6zM1 13l7-2M16 11l7-2M16.500 13l6.500 1M17.500 15l5 3"/>',大地:'<path d="M2 20l7-12h5l8 12zM9 8l2 4 2-2 2 3M10 5l1-3M14 5l2-2"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'};
const icon=(k,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${I[k]||I.sample}</svg>`;
let closeCb=null,back=null;
const U={$,esc,icon,open:false,
 panel(title,html,opt={}){const p=$('#panel');if(!U.open)back=document.activeElement;closeCb=opt.onClose||null;U.locked=!!opt.lock;p.className='panel '+(opt.cls||'');$('#ptitle').textContent=title;$('#pbody').innerHTML=html;$('#pclose').hidden=U.locked;$('#shade').hidden=false;U.open=true;$('#pbody').scrollTop=0;p.focus();return $('#pbody');},
 close(force){if(!U.open||U.locked&&!force)return;U.open=false;U.locked=false;$('#shade').hidden=true;const f=closeCb;closeCb=null;back?.focus?.();f&&f();},
 toast(t,kind=''){const d=document.createElement('div');d.className='toast '+kind;d.textContent=t;const b=$('#toasts');b.append(d);while(b.children.length>3)b.firstChild.remove();setTimeout(()=>d.remove(),3600);},
 // 關鍵字：「名稱：說明｜名稱：說明」；題目裡出現的字會標色
 keys:q=>String(q.k||'').split(/[｜|]/).map(t=>{const m=t.match(/^\s*(.+?)\s*[：:]\s*(.+?)\s*$/);return m&&{n:m[1],t:m[2]};}).filter(Boolean),
 mark(text,ks){const w=ks.flatMap(k=>k.n.split('／')).filter(Boolean).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));if(!w.length)return esc(text);return text.split(new RegExp('('+w.join('|')+')')).map((x,i)=>i%2?`<mark>${esc(x)}</mark>`:esc(x)).join('');},
 // 進度：第 n 題，再加上答對的圓點
 steps:(label,n,total,ok,need)=>`<div class="qhead"><b>${label}　第 ${n}${total?'／'+total:''} 題</b><span class="dots" role="img" aria-label="答對 ${ok} 題，需要 ${need} 題">${Array.from({length:need},(_,i)=>`<i class="${i<ok?'on2':''}">${i<ok?'✓':''}</i>`).join('')}</span></div>`,
 // 問一題；done(ok)
 ask(q,{title,head='',where,time,next='繼續',done}){
  const v=Bank.present(q),ks=U.keys(q);let over=false,timer;
  const b=U.panel(title,`${head}<p class="q">${U.mark(q.q,ks)}</p>${time?`<div class="timer"><i style="animation-duration:${time}s"></i></div>`:''}<div class="opts">${v.opts.map((o,i)=>`<button data-i="${i}"><b>${'ABCD'[i]}</b><span>${esc(o)}</span></button>`).join('')}</div>${ks.length?`<dl class="keys"><dt class="kt">關鍵字小幫手</dt>${ks.map(k=>`<div><dt>${esc(k.n)}</dt><dd>${esc(k.t)}</dd></div>`).join('')}</dl>`:''}<div class="after" aria-live="polite"></div>`,{lock:true,cls:'quiz'});
  const pick=i=>{if(over)return;over=true;clearTimeout(timer);const ok=i===v.correct;b.querySelector('.timer')?.remove();
   if(i>=0)Save.answer(q,v.map[i],ok,where);else Save.answer(q,-1,false,where);
   b.querySelectorAll('.opts button').forEach((e,k)=>{e.disabled=true;if(k===v.correct)e.classList.add('right');else if(k===i)e.classList.add('wrong');});
   b.querySelector('.after').innerHTML=`<p class="res ${ok?'good':'bad'}">${ok?'答對了！':i<0?'時間到！':'再想想，正確答案是 '+'ABCD'[v.correct]}</p><p>${esc(q.e)}</p>${ok?'':`<p class="ref">這題在講義：<b>${esc(q.v)}（${esc(VOL[q.v]||'')}）${esc(q.u)}</b></p>`}<button class="go">${esc(next)}</button>`;
   const g=b.querySelector('.go');g.onclick=()=>{U.close(true);done(ok);};g.focus({preventScroll:true});g.scrollIntoView({block:'nearest'});};
  b.querySelectorAll('.opts button').forEach(e=>e.onclick=()=>pick(+e.dataset.i));U.pick=pick;U.drop=()=>{over=true;clearTimeout(timer);};
  if(time)timer=setTimeout(()=>pick(-1),time*1000);
 }};
addEventListener('keydown',e=>{if(!U.open)return;if(e.key==='Escape')U.close();const i='1234'.indexOf(e.key);const b=document.querySelectorAll('.quiz .opts button:not(:disabled)');if(i>=0&&b[i]&&!e.repeat)b[i].click();
 if(e.key==='Tab'){const f=[...document.querySelectorAll('#panel button:not(:disabled):not([hidden]),#panel input,#panel select')].filter(x=>x.offsetParent);if(!f.length)return;const a=document.activeElement,l=f.at(-1);if(e.shiftKey&&(a===f[0]||a.id==='panel')){e.preventDefault();l.focus();}else if(!e.shiftKey&&a===l){e.preventDefault();f[0].focus();}}});
addEventListener('DOMContentLoaded',()=>{$('#pclose').onclick=()=>U.close();$('#shade').onclick=e=>{if(e.target.id==='shade')U.close();};});
window.UI=U;
})();
