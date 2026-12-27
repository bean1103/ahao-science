/* 學習公路接龍：七上 → 八上 → 八下 → 九上 是同一條路。
   三個公路頁面都會載入這個檔，它負責：
   1. 「🛣️ 換公路」面板，隨時跳到別條公路
   2. 開到路的盡頭時的過場，接到下一條公路
   公路的順序、名稱和網址只在這裡改（首頁 index.html 的學習公路區另外寫）。
   放在 <body> 最前面，接過來的頁面一打開就先蓋著過場，不會閃一下。 */
(function(){
  const LIST = [
    { id: 'g7-1', emoji: '🌸', name: '七上', season: '春天', sub: '生物 6 章', url: '../seasons-road/?season=g7', store: 'ahao-seasons-road', prefix: 'g7_', color: '#f7b3c6' },
    { id: 'g8-1', emoji: '☀️', name: '八上', season: '夏天', sub: '理化 6 章', url: '../summer-road/', store: 'ahao-summer-road', prefix: 'g8_', color: '#8fdcec' },
    { id: 'g8-2', emoji: '❄️', name: '八下', season: '冬天', sub: '理化 6 章', url: '../winter-road/', store: 'ahao-winter-road', prefix: 'g8_', color: '#cfe4f4' },
    { id: 'g9-1', emoji: '🍁', name: '九上', season: '秋天', sub: '理化、地科 7 章', url: '../seasons-road/?season=g9', store: 'ahao-seasons-road', prefix: 'g9_', color: '#f3b765' }
  ];
  const CAR_KEY = 'ahao-road-car';
  const index = id => LIST.findIndex(r => r.id === id);
  const get = id => LIST[index(id)];
  const next = id => LIST[index(id) + 1] || null;
  const prev = id => LIST[index(id) - 1] || null;
  const label = r => r.emoji + ' ' + r.name;

  const css = document.createElement('style');
  css.textContent = `
#road-curtain{position:fixed;inset:0;z-index:2147483600;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#2b2118;text-align:center;font-family:"Huninn","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;transform:translateX(100%);visibility:hidden}
#road-curtain.on{transform:none;visibility:visible}
#road-curtain.move{transition:transform .45s ease-in-out,visibility 0s .45s}
#road-curtain.move.on{transition:transform .45s ease-in-out}
#road-curtain.off{transform:translateX(-100%)}
#road-curtain small{font-size:18px}
#road-curtain b{font-size:38px;line-height:1.2}
.rc-road{position:relative;width:min(420px,80vw);height:56px;border-radius:12px;background:repeating-linear-gradient(90deg,#fff6d8 0 26px,transparent 26px 48px) center/100% 5px no-repeat,#6d5a4c;overflow:hidden}
.rc-road span{position:absolute;left:0;top:6px;font-size:36px;line-height:1.2;animation:rc-drive 1.5s linear infinite}
@keyframes rc-drive{from{transform:translateX(-50px) scaleX(-1)}to{transform:translateX(min(420px,80vw)) scaleX(-1)}}
#road-picker{position:fixed;inset:0;z-index:400;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(14,30,36,.62);font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif}
#road-picker.open{display:flex}
.rp-box{width:min(440px,100%);max-height:100%;overflow:auto;padding:18px;border-radius:20px;background:#252525;border:1px solid #3a3a3a;color:#fff;box-sizing:border-box}
.rp-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
.rp-head h2{margin:0;font-size:20px}
.rp-close{width:44px;height:44px;border-radius:10px;border:1px solid #4a4a4a;background:transparent;color:#fff;font-size:18px;cursor:pointer}
.rp-list{position:relative;display:grid;gap:10px;margin:0;padding:0 0 0 34px;list-style:none}
.rp-list::before{content:"";position:absolute;left:8px;top:24px;bottom:24px;width:12px;border-radius:6px;background:repeating-linear-gradient(#ffd84a 0 9px,transparent 9px 18px) center/2px 100% no-repeat,#5b4d43}
.rp-list li{position:relative}
.rp-list li::before{content:"";position:absolute;left:-29px;top:50%;width:14px;height:14px;margin-top:-7px;border-radius:50%;background:var(--c);border:2px solid #252525}
.rp-go{display:flex;align-items:center;gap:12px;width:100%;min-height:64px;padding:8px 14px;border:3px solid transparent;border-radius:14px;background:var(--c);color:#2b2118;font:inherit;text-align:left;cursor:pointer}
.rp-go i{font-style:normal;font-size:30px}
.rp-go b{display:block;font-size:18px}
.rp-go small{font-size:14px}
.rp-go em{margin-left:auto;font-style:normal;font-size:14px;font-weight:700;white-space:nowrap}
.rp-go[aria-current]{border-color:#ffd84a}
.rp-go:focus-visible,.rp-close:focus-visible{outline:3px solid #fff;outline-offset:2px}
.hud-btn.road-pill{padding:0 11px;font-size:13px;font-weight:700;white-space:nowrap;background:#ffd84a;border-color:#ffd84a;color:#2b2100}
.hud-btn.road-pill:hover{background:#ffe27a}
@media(prefers-reduced-motion:reduce){#road-curtain.move,#road-curtain.move.on{transition:none}.rc-road span{animation:none;left:45%;transform:scaleX(-1)}}`;
  document.head.appendChild(css);

  const curtain = document.createElement('div');
  curtain.id = 'road-curtain';
  curtain.setAttribute('role', 'status');
  document.body.appendChild(curtain);

  function dress(road, atEnd){
    curtain.style.background = road.color;
    curtain.innerHTML = '<small>' + (atEnd ? '倒車回到' : '接下來開進') + '</small><b>' + road.emoji + ' ' + road.name + '・' + road.season + '</b><div class="rc-road" aria-hidden="true"><span>🚗</span></div>';
  }
  function lift(){
    if(!curtain.classList.contains('on')) return;
    curtain.classList.add('move', 'off');
    curtain.classList.remove('on');
    setTimeout(()=> curtain.classList.remove('move', 'off'), 500);
  }

  // 從別條公路開過來：?go=start 從頭開始，?go=end 停在盡頭（倒車回來的）
  let arriving = null;
  const here = new URL(location.href);
  if(here.searchParams.has('go')){
    arriving = here.searchParams.get('go') === 'end' ? 'end' : 'start';
    const page = LIST.filter(r => new URL(r.url, here).pathname === here.pathname);
    const road = page.find(r => r.url.endsWith('season=' + here.searchParams.get('season'))) || page[0];
    if(road){ dress(road, arriving === 'end'); curtain.classList.add('on'); setTimeout(lift, 8000); }
    here.searchParams.delete('go');
    history.replaceState(null, '', here);
  }

  const api = window.PAPER_ROADS = {
    LIST, get, next, prev, label, arriving, busy: false,
    ready: lift,
    car(id){ // 換過的車跟著開到每一條公路
      try{ if(id) localStorage.setItem(CAR_KEY, id); return localStorage.getItem(CAR_KEY); }catch(e){ return null; }
    },
    /* local(id, atEnd)：目的地就在這一頁時由公路自己移動車子並回傳 true */
    go(id, opts){
      const road = get(id);
      if(!road || api.busy) return;
      api.busy = true;
      if(opts.car) api.car(opts.car);
      dress(road, opts.atEnd);
      curtain.classList.add('move');
      curtain.offsetWidth; // 讓瀏覽器先記住起點，滑進來才有動畫
      curtain.classList.add('on');
      setTimeout(()=>{
        if(opts.local && opts.local(id, !!opts.atEnd)){
          api.busy = false;
          setTimeout(lift, 700);
          return;
        }
        const url = new URL(road.url, location.href);
        url.searchParams.set('go', opts.atEnd ? 'end' : 'start');
        location.replace(url); // 不留在上一頁紀錄，「← 阿豪自然」才會直接回網站
      }, 520);
    },
    warmed: {},
    warm(id){ // 快到路口時先把下一條公路抓下來
      const road = get(id);
      if(!road || api.warmed[id]) return;
      api.warmed[id] = true;
      const page = new URL(road.url, location.href);
      if(page.pathname === location.pathname) return;
      page.searchParams.set('go', 'start');
      const files = [page.href].concat(road.prefix === 'g8_' ? ['data.js', 'landmarks.js'].map(f => new URL(f, page).href) : []);
      files.forEach(href => { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = href; document.head.appendChild(l); });
    }
  };

  function doneGoals(road){
    try{
      const goals = (JSON.parse(localStorage.getItem(road.store)) || {}).goals || {};
      return Object.keys(goals).filter(k => goals[k] && k.startsWith(road.prefix)).length;
    }catch(e){ return 0; }
  }

  const picker = document.createElement('div');
  picker.id = 'road-picker';
  picker.setAttribute('role', 'dialog');
  picker.setAttribute('aria-modal', 'true');
  picker.setAttribute('aria-labelledby', 'rp-title');
  document.body.appendChild(picker);
  let onPick = null, opener = null;
  function closePicker(){
    if(!picker.classList.contains('open')) return;
    picker.classList.remove('open');
    if(opener) opener.focus();
  }
  api.openPicker = function(currentId, pick){
    onPick = pick; opener = document.activeElement;
    picker.innerHTML = '<div class="rp-box"><div class="rp-head"><h2 id="rp-title">🛣️ 要開哪條公路？</h2><button type="button" class="rp-close" aria-label="關閉">✕</button></div><ol class="rp-list">'
      + LIST.map(r => {
        const n = doneGoals(r), on = r.id === currentId;
        return '<li style="--c:' + r.color + '"><button type="button" class="rp-go" data-road="' + r.id + '"' + (on ? ' aria-current="true"' : '') + '><i aria-hidden="true">' + r.emoji + '</i><span><b>' + r.name + '・' + r.season + '</b><small>' + r.sub + (n ? '・🎯 完成 ' + n : '') + '</small></span><em>' + (on ? '🚗 在這裡' : '') + '</em></button></li>';
      }).join('') + '</ol></div>';
    picker.classList.add('open');
    picker.querySelector('[aria-current]').focus();
  };
  api.pickerOpen = () => picker.classList.contains('open');
  picker.addEventListener('click', e => {
    if(e.target === picker || e.target.closest('.rp-close')){ closePicker(); return; }
    const b = e.target.closest('[data-road]');
    if(b){ closePicker(); onPick(b.dataset.road); }
  });
  window.addEventListener('keydown', e => { if(e.key === 'Escape') closePicker(); });
  window.addEventListener('pageshow', e => { if(e.persisted){ api.busy = false; lift(); } });
})();
