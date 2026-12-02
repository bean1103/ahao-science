// Floating mini window via video Picture-in-Picture: works on iPad/iPhone Safari (floats over GoodNotes etc.)
// and on computer Chrome/Edge/Safari (floats over PowerPoint etc.). The page draws onto a canvas, the canvas
// is streamed into a muted <video>, and that video goes into the system PiP window.

// Timer that keeps running at full speed while the page is in the background (a Worker is not throttled like setInterval).
function AhaoTicker(fn,ms){
  let w=null,iv=null;
  try{const u=URL.createObjectURL(new Blob(["setInterval(function(){postMessage(0)},"+ms+")"],{type:"text/javascript"}));
    w=new Worker(u);w.onmessage=()=>fn();w.onerror=()=>{try{w.terminate()}catch(e){}w=null;if(!iv)iv=setInterval(fn,ms)}}catch(e){w=null}
  if(!w)iv=setInterval(fn,ms);
  return ()=>{try{w&&w.terminate()}catch(e){}if(iv)clearInterval(iv)};
}
function AhaoPip(paint,{w=640,h=360,onPlayPause,onState}={}){ // onPlayPause(): ▶/⏸ pressed in the mini window; onState(open): window opened/closed
  const cv=document.createElement("canvas");cv.width=w;cv.height=h;const g=cv.getContext("2d");
  const v=document.createElement("video");v.muted=true;v.playsInline=true;v.setAttribute("playsinline","");v.autoplay=true;v.loop=true;
  v.setAttribute("autopictureinpicture","");try{v.autoPictureInPicture=true}catch(e){}
  v.style.cssText="position:fixed;right:0;bottom:0;width:4px;height:4px;opacity:.02;pointer-events:none";
  document.body.append(v);
  const ok=!!(cv.captureStream&&(document.pictureInPictureEnabled||v.webkitSupportsPresentationMode));
  let st=null,beat=0,modeAt=0;
  // a tiny blinking corner pixel guarantees a fresh video frame every draw, so the mini window never looks frozen
  function draw(){paint(g,w,h);beat^=1;g.fillStyle=beat?"#161616":"#101010";g.fillRect(w-3,0,3,3)}
  draw();
  if(cv.captureStream){st=cv.captureStream(15);v.srcObject=st;v.play().catch(()=>{});}
  AhaoTicker(draw,250);
  // some iOS versions refuse to autoplay until the first touch
  document.addEventListener("pointerdown",()=>{if(v.paused)v.play().catch(()=>{})},{capture:true});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){draw();if(v.paused&&!isOpen())v.play().catch(()=>{})}});
  const isOpen=()=>document.pictureInPictureElement===v||v.webkitPresentationMode==="picture-in-picture";
  const modeChanged=()=>{modeAt=Date.now();draw();setTimeout(()=>{if(v.paused)v.play().catch(()=>{})},150);onState&&onState(isOpen())};
  ["enterpictureinpicture","leavepictureinpicture","webkitpresentationmodechanged"].forEach(ev=>v.addEventListener(ev,modeChanged));
  // the ▶/⏸ button inside the floating window toggles the page (e.g. pause/resume the timer);
  // the video itself keeps playing so the mini window stays live. Pauses that the system fires while the window
  // is opening/closing are not button presses and are ignored.
  let last=0;const toggle=()=>{const t=Date.now();if(t-last<300)return;last=t;onPlayPause&&onPlayPause()};
  v.addEventListener("pause",()=>{if(isOpen()&&Date.now()-modeAt>1200){toggle();setTimeout(()=>v.play().catch(()=>{}),120)}else if(!document.hidden||isOpen())setTimeout(()=>v.play().catch(()=>{}),120)});
  try{navigator.mediaSession&&["play","pause"].forEach(a=>navigator.mediaSession.setActionHandler(a,()=>{if(Date.now()-modeAt>1200)toggle();v.play().catch(()=>{})}))}catch(e){}
  function viaWebkit(){return new Promise((res,rej)=>{try{v.webkitSetPresentationMode("picture-in-picture")}catch(e){return rej(e)}
    let n=0;const t=setInterval(()=>{if(isOpen()){clearInterval(t);res()}else if(++n>12){clearInterval(t);rej(new Error("not-opened"))}},100)})}
  function open(){
    draw();
    if(isOpen())return Promise.resolve();
    try{if(v.paused)v.play().catch(()=>{});
      if(v.requestPictureInPicture&&document.pictureInPictureEnabled){
        return v.requestPictureInPicture().then(()=>{},e=>v.webkitSetPresentationMode?viaWebkit():Promise.reject(e))}
      if(v.webkitSetPresentationMode)return viaWebkit();
    }catch(e){return Promise.reject(e)}
    return Promise.reject(new Error("unsupported"));
  }
  return {
    supported:ok, open,
    close(){try{if(document.pictureInPictureElement)document.exitPictureInPicture();else if(v.webkitSetPresentationMode)v.webkitSetPresentationMode("inline")}catch(e){}},
    isOpen, redraw:draw,
    video:v
  };
}
