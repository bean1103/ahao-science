/* 像素特效：對戰群島（自習所不載入）和探究實作屋的通關畫面共用。圖案都在這個檔案裡用程式畫，沒有外部素材。
   BFX.burst('boom',元素,{size:倍率})  播一次就消失
   BFX.loop('shield',元素,{on:true})   一直播，on:false 就關掉
   BFX.neon(元素,'排行榜')              把標題畫成像素霓虹招牌
   特效畫布永遠不接收點擊；預設墊在文字後面（behind），不會蓋住題目和選項。
   裝置設定「減少動態效果」時：不播 burst，loop 和招牌只顯示靜止的一格。 */
(function(){
"use strict";
var calm=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
var live=[],raf=0;

/* ---------- 畫圖小工具（全部是整數格子的像素） ---------- */
function px(x,c,a,b,w,h){x.fillStyle=c;x.fillRect(Math.round(a),Math.round(b),w||1,h||w||1);}
function rnd(i,k){var v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v);}
function disc(x,c,cx,cy,r){if(r<=0)return;x.fillStyle=c;for(var y=Math.ceil(-r);y<=r;y++){var w=Math.floor(Math.sqrt(r*r-y*y));x.fillRect(Math.round(cx)-w,Math.round(cy)+y,w*2+1,1);}}
function ring(x,c,cx,cy,r,gap){x.fillStyle=c;for(var i=0,n=Math.ceil(r*6.3);i<n;i++){if(gap&&rnd(i,3)<gap)continue;var a=i/n*6.283;x.fillRect(Math.round(cx+Math.cos(a)*r),Math.round(cy+Math.sin(a)*r),1,1);}}
function line(x,c,x0,y0,x1,y1,w){var n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(var i=0;i<=n;i++)px(x,c,x0+(x1-x0)*i/n-(w>>1),y0+(y1-y0)*i/n-(w>>1),w);}
function star(x,c,cx,cy,r){px(x,c,cx-r,cy,r*2+1,1);px(x,c,cx,cy-r,1,r*2+1);}

/* ---------- 特效：w×h 格，d 秒，ox、oy 對準目標中心，draw(畫布, 進度 0～1, 第幾格) ---------- */
var FX={
  /* 答對：爆炸 */
  boom:{w:72,h:72,ox:36,oy:36,d:.8,fps:20,draw:function(x,p){
    var i,a,r,s;
    if(p<.12){disc(x,'#fff3b0',36,36,16);disc(x,'#fff',36,36,11);for(i=0;i<8;i++){a=i*.785+.2;line(x,'#fff',36,36,36+Math.cos(a)*28,36+Math.sin(a)*28,2);}return;}
    if(p<.75)ring(x,p<.4?'#ffe27a':'#ff9a3c',36,36,14+22*Math.sqrt((p-.12)/.63),p*.8);
    for(i=0;i<11;i++){a=i*.571+rnd(i,1);r=(8+14*rnd(i,2))*Math.sqrt(p);s=(9-3*rnd(i,5))*(1-Math.pow(p,1.6));
      disc(x,p<.5?'#7a2b1d':'#a79fae',36+Math.cos(a)*r,36+Math.sin(a)*r-p*5,s+1);}
    [['#f2561d',0],['#ff9a3c',2],['#ffe27a',4]].forEach(function(l){for(i=0;i<11;i++){a=i*.571+rnd(i,1);r=(8+14*rnd(i,2))*Math.sqrt(p);s=(9-3*rnd(i,5))*(1-Math.pow(p,1.6));
      disc(x,l[0],36+Math.cos(a)*r,36+Math.sin(a)*r-p*5-l[1]/2,s-l[1]-p*3);}});
    for(i=0;i<16;i++){a=i*.393+rnd(i,7)*.4;r=(20+18*rnd(i,8))*Math.pow(p,.55);if(rnd(i,9)>p*.9)px(x,i%3?'#ffb627':'#e2463f',36+Math.cos(a)*r,36+Math.sin(a)*r+p*p*10,p<.5?3:2);}
  }},
  /* 連對：閃電劈下 */
  zap:{w:80,h:96,ox:40,oy:66,d:.8,fps:20,draw:function(x,p,f){
    var i,k,a,r,pts=[[40+(rnd(f>>1,1)-.5)*16,0]];
    for(i=1;i<7;i++)pts.push([40+(rnd(i,(f>>1)+4)-.5)*(i<6?22:0),i*11]);
    if(p<.62){[['#3a2a8c',7],['#5b8cff',5],['#bfe6ff',3],['#ffffff',1]].forEach(function(l){if(p>.4&&l[1]>5)return;for(k=1;k<pts.length;k++)line(x,l[0],pts[k-1][0],pts[k-1][1],pts[k][0],pts[k][1],l[1]);});
      [2,4].forEach(function(b){var d=b===2?1:-1,q=pts[b];line(x,'#5b8cff',q[0],q[1],q[0]+d*13,q[1]+8,3);line(x,'#fff',q[0],q[1],q[0]+d*13,q[1]+8,1);line(x,'#5b8cff',q[0]+d*13,q[1]+8,q[0]+d*17,q[1]+18,1);});}
    if(p<.2){disc(x,'#bfe6ff',40,66,14);disc(x,'#fff',40,66,10);}
    ring(x,'#ffe27a',40,66,8+26*Math.sqrt(p),p);ring(x,'#5b8cff',40,66,6+22*Math.sqrt(p),p);
    for(i=0;i<14;i++){a=i*.449+rnd(i,2);r=(16+20*rnd(i,3))*Math.sqrt(p);if(rnd(i,4)>p*.95)px(x,i%2?'#ffe27a':'#8fc4ff',40+Math.cos(a)*r,66+Math.sin(a)*r+p*p*8,2);}
  }},
  /* 連對 3 題以上：角色背後的火焰 */
  flame:{w:40,h:48,ox:20,oy:30,d:.8,fps:12,loop:true,draw:function(x,p,f){
    var y,i,t=p*6.283;
    [['#c9281f',0],['#ff7a1f',3],['#ffc23d',6],['#fff3a6',10]].forEach(function(l){
      for(var c=3;c<37;c++){var u=(c-20)/17,base=Math.max(0,1-u*u),lick=.62+.2*Math.sin(c*.75+t)+.18*Math.sin(c*1.6-t*2+1);
        var top=46-(44*base*lick)+l[1]*1.5,bot=46-l[1]*.35-Math.abs(u)*4;if(Math.abs(u)*17+l[1]>17||top>=bot)continue;px(x,l[0],c,top,1,Math.round(bot-top));}});
    for(i=0;i<5;i++){y=(p+rnd(i,1))%1;px(x,y<.5?'#ffc23d':'#ff7a1f',8+rnd(i,2)*24+Math.sin(t+i)*2,26-y*25,y<.6?2:1);}
  }},
  /* 護盾：道具保護中 */
  shield:{w:48,h:48,ox:24,oy:24,d:1.6,fps:12,loop:true,draw:function(x,p){
    var i,a,q=-26+p*2*52;
    x.globalAlpha=.3;disc(x,'#59c7f2',24,24,21);x.globalAlpha=1;
    ring(x,'#1c6fa8',24,24,22);ring(x,'#59c7f2',24,24,21);ring(x,'#59c7f2',24,24,20);
    for(a=3.4;a<4.6;a+=.05)px(x,'#fff',24+Math.cos(a)*18,24+Math.sin(a)*18,2);
    x.globalAlpha=.75;for(i=-20;i<=20;i++){var X=q+i*.4,Y=i;if(X*X+Y*Y<380){px(x,'#fff',24+X,24+Y,3,1);}}x.globalAlpha=1;
    for(i=0;i<3;i++){a=i*2.1+p*6.283;star(x,'#fff',24+Math.cos(a)*21,24+Math.sin(a)*21,(Math.floor(p*8)+i)%3);}
  }},
  /* 冠軍：煙火 */
  firework:{w:112,h:112,ox:56,oy:64,d:1.7,fps:20,draw:function(x,p){
    [[56,40,'#ffd23f','#ff7a1f',0,40],[24,58,'#ff6fb1','#c2307c',.18,26],[90,54,'#6fe3ff','#2f6fd6',.3,28]].forEach(function(b,k){
      var q=(p-b[4])/.68;if(q<0||q>1)return;
      if(q<.14){line(x,'#fff3b0',b[0],b[1]+(1-q/.14)*40,b[0],b[1]+(1-q/.14)*40+6,2);return;}
      q=(q-.14)/.86;if(q<.1)disc(x,'#fff',b[0],b[1],7);
      for(var i=0;i<22;i++){var a=i*.2856+k,v=b[5]*(i%2?1:.62)*(1-Math.pow(1-q,2.4));
        for(var j=0;j<3;j++){var vv=v-j*3;if(vv<2||rnd(i*3+j,k)<q*q*.95)continue;px(x,j?b[3]:(rnd(i,Math.floor(q*14))>.75?'#fff':b[2]),b[0]+Math.cos(a)*vv,b[1]+Math.sin(a)*vv+q*q*14,j?1:2);}}
    });
  }},
  /* 探究實作屋通關：金色星光往外飛 */
  stars:{w:112,h:80,ox:56,oy:40,d:1.5,fps:20,draw:function(x,p){
    for(var i=0;i<18;i++){
      var a=i*.349+rnd(i,1)*.3,v=(.62+.38*rnd(i,2))*(1-Math.pow(1-p,2.6)),X=56+Math.cos(a)*52*v,Y=40+Math.sin(a)*36*v+p*p*5;
      if(p>.55&&rnd(i,3)<(p-.55)/.45)continue;
      var r=1+(Math.floor(p*12)+i)%3;
      star(x,i%3?'#ffd23f':'#fff3b0',X,Y,r+1);disc(x,i%3?'#ffe27a':'#fff',X,Y,r>2?1:0);px(x,'#fff',X,Y,1);
    }
  }}
};

function paint(a,i){
  if(a.frame===i)return;a.frame=i;var s=a.s;a.ctx.clearRect(0,0,s.w,s.h);s.draw(a.ctx,i/Math.round(s.d*s.fps),i);
}
function tick(now){
  raf=0;
  live=live.filter(function(a){
    if(!a.cv.isConnected)return false;
    if(!a.t0)a.t0=now;
    var n=Math.round(a.s.d*a.s.fps),i=Math.floor((now-a.t0)/1000*a.s.fps);
    if(!a.s.loop&&i>=n){a.cv.remove();return false;}
    paint(a,calm.matches?0:i%n);
    return !calm.matches;
  });
  if(live.length)kick();
}
function kick(){if(!raf)raf=requestAnimationFrame(tick);}
function start(name,el,o){
  var s=FX[name];if(!s||!el)return null;
  var cv=document.createElement('canvas');cv.width=s.w;cv.height=s.h;cv.className='bfx';cv.setAttribute('aria-hidden','true');
  /* 高度 = 目標元素高度 × size，再用 ox、oy 對準目標中心 */
  var h=Math.max(24,Math.min((el.offsetHeight||40)*(o.size||2),innerHeight*.9)),k=h/s.h;
  cv.style.cssText='position:absolute;pointer-events:none;image-rendering:pixelated;max-width:none;left:50%;top:50%;width:'+s.w*k+'px;height:'+h+'px;margin:'+(-s.oy*k)+'px 0 0 '+(-s.ox*k)+'px;z-index:'+(o.front?3:-1);
  if(getComputedStyle(el).position==='static')el.style.position='relative';
  el.style.isolation='isolate';
  el.appendChild(cv);
  var a={s:s,cv:cv,ctx:cv.getContext('2d'),frame:-1};
  live.push(a);kick();return a;
}
function burst(name,el,o){if(!calm.matches)start(name,el,o||{});}
function loop(name,el,o){
  if(!el)return;o=o||{};var key='_bfx_'+name,cur=el[key];
  if(cur&&!cur.cv.isConnected)cur=el[key]=null;
  if(o.on===false){if(cur){cur.cv.remove();el[key]=null;}return;}
  if(!cur)el[key]=start(name,el,o);
}

/* 像素霓虹招牌：把字畫小、變成黑白點陣，再放大成像素燈管 */
function neon(el,text,color){
  if(!el)return;
  var F=24,c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),font='900 '+F+'px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  x.font=font;var tw=Math.ceil(x.measureText(text).width),W=tw+22,H=F+20;c.width=W;c.height=H;
  x.font=font;x.textBaseline='middle';x.fillText(text,11,H/2+1);
  var d=x.getImageData(0,0,W,H).data,on=[];for(var i=0;i<W*H;i++)on[i]=d[i*4+3]>120;
  x.clearRect(0,0,W,H);
  x.fillStyle='#1a1330';x.fillRect(1,0,W-2,H);x.fillRect(0,1,W,H-2);
  var col=color||'#ff4fa3',edge='#35d6e8';
  /* 邊框燈管 */
  x.fillStyle=edge;x.fillRect(4,3,W-8,1);x.fillRect(4,H-4,W-8,1);x.fillRect(3,4,1,H-8);x.fillRect(W-4,4,1,H-8);
  /* 燈管外圈的暗光，再畫亮字 */
  var j,px,py;x.globalAlpha=.4;x.fillStyle=col;
  for(j=0;j<on.length;j++)if(on[j]){px=j%W;py=(j/W)|0;x.fillRect(px-1,py,3,1);x.fillRect(px,py-1,1,3);}
  x.globalAlpha=1;
  for(j=0;j<on.length;j++)if(on[j]){px=j%W;py=(j/W)|0;x.fillStyle=on[j-W]?'#ffd9ec':'#fff';x.fillRect(px,py,1,1);}
  c.className='bfx-neon'+(calm.matches?'':' lit');c.setAttribute('role','img');c.setAttribute('aria-label',text);
  c.style.cssText='display:block;margin:0 auto;image-rendering:pixelated;height:2.2em;width:auto;max-width:92vw;object-fit:contain;filter:drop-shadow(0 0 .25em '+col+')';
  el.textContent='';el.appendChild(c);
}
var st=document.createElement('style');
st.textContent='@keyframes bfxlit{0%,18%,34%{opacity:.35}10%,26%,42%,100%{opacity:1}}.bfx-neon.lit{animation:bfxlit .9s steps(1) 1}';
document.head.appendChild(st);
window.BFX={burst:burst,loop:loop,neon:neon};
})();
