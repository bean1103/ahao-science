#!/usr/bin/env node
/* 把手寫筆記（便利貼、紅筆）畫到學習公路的章末統整圖上。

   筆記內容：scripts/map-notes/<冊>.js，文字都取自阿豪的手寫重點（assets/notes/），不要自己加內容。
   輸出：統整圖旁邊的 g9-1-ch5-note.jpg。做好的章節要列在 play/seasons-road/index.html 的 NOTED_MAPS。

   {大括號} 框起來的字，在「考考自己」會先遮住；位置寫進 play/map-quiz.json，網頁照著放遮條。
   印在圖上或寫在手寫重點裡的字，遮條列在 scripts/map-quiz/<冊>.js：
     m＝統整圖（圖寬 2000）、n 和 n2＝手寫重點第 1、2 頁（圖寬 1400）
     每一題是 [[外框 x1, y1, x2, y2], 遮條…]；遮條 [x1, 字的中間 y, x2]，或 [x1, y1, x2, y2]

   用法（座標以圖寬 2000 計算）：
     npm pack @fontsource/iansui，解開後把 package 資料夾路徑傳進來
     node scripts/draw-map-notes.js <iansui 的 package 路徑> [g9-1-ch5 …]
   只改了遮條、沒改筆記時加 --quiz，就不重畫圖。                                          */
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2), quizOnly = args.includes('--quiz');
const [font, ...only] = args.filter(a => a !== '--quiz');
const DIR = { g7: 'seasons-road', g8: 'summer-road', g9: 'seasons-road' };
const COLOR = { y: '#fff6b8', p: '#ffdfe2', g: '#dff3d2', b: '#dcebfb' };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const rich = s => esc(s).replace(/\{(.+?)\}/g, '<i>$1</i>').replace(/\*(.+?)\*/g, '<b>$1</b>').replace(/\|/g, '<br>');

function draw(list){
  let html = '', svg = '';
  list.forEach((it, i) => {
    const [k, ...a] = it;
    if(k === 'n'){ // 便利貼：x, y, 寬, 顏色, 文字（*紅字*、| 換行）, 字級
      const [x, y, w, c, t, fs = 23] = a;
      html += `<div class="s" style="left:${x}px;top:${y}px;width:${w}px;background:${COLOR[c]};font-size:${fs}px;transform:rotate(${[-1.2, 1, -.8, 1.3][i % 4]}deg)">${rich(t)}</div>`;
    } else if(k === 'r'){ // 紅筆字：x, y, 文字, 字級
      const [x, y, t, fs = 22] = a;
      html += `<div class="r" style="left:${x}px;top:${y}px;font-size:${fs}px">${rich(t)}</div>`;
    } else if(k === 'u'){ // 底線：x1, y, x2
      const [x, y, x2] = a, w = x2 - x;
      svg += `<path d="M${x} ${y}q${w * .25} -5 ${w * .5} -1t${w * .5} -2"/>`;
    } else if(k === 'o'){ // 圈起來：中心 x, y, 半徑 rx, ry
      const [x, y, rx, ry] = a;
      svg += `<path d="M${x - rx * .5} ${y - ry * .9}C${x + rx * .5} ${y - ry * 1.3} ${x + rx * 1.15} ${y - ry * .5} ${x + rx} ${y + ry * .2}S${x - rx * .3} ${y + ry * 1.25} ${x - rx * .9} ${y + ry * .5}S${x - rx * .6} ${y - ry} ${x + rx * .1} ${y - ry * 1.05}"/>`;
    } else if(k === 'a'){ // 箭頭：x1, y1, x2, y2
      const [x, y, x2, y2] = a, ang = Math.atan2(y2 - y, x2 - x), p = d => `${x2 - 13 * Math.cos(ang + d)} ${y2 - 13 * Math.sin(ang + d)}`;
      svg += `<path d="M${x} ${y}L${x2} ${y2}M${p(.5)}L${x2} ${y2}L${p(-.5)}"/>`;
    }
  });
  return html + `<svg width="2000" height="1260" fill="none" stroke="#d2342d" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>`;
}

(async () => {
  const all = {};
  fs.readdirSync(path.join(__dirname, 'map-notes')).forEach(f => Object.assign(all, require('./map-notes/' + f)));
  const printed = {};
  fs.readdirSync(path.join(__dirname, 'map-quiz')).forEach(f => Object.assign(printed, require('./map-quiz/' + f)));
  const mask = m => m.length === 3 ? [m[0] - 3, m[1] - 15, m[2] - m[0] + 6, 30] : [m[0], m[1], m[2] - m[0], m[3] - m[1]];
  const card = ([[x, y, x2, y2], ...ms]) => [[x, y, x2 - x, y2 - y], ms.map(mask)];
  // 框內若露出便利貼的遮條，就併進同一題；整張併完的便利貼不再單獨出題。順序：左頁由上到下，再右頁
  const inside = ([x, y, w, h], m) => m[0] + m[2] / 2 > x && m[0] + m[2] / 2 < x + w && m[1] + m[3] / 2 > y && m[1] + m[3] / 2 < y + h;
  const merge = (maps, notes) => {
    const own = maps.map(c => [c[0], [...c[1], ...notes.flatMap(n => n[1].filter(m => inside(c[0], m)))]]);
    return [...own, ...notes.filter(n => !n[1].every(m => maps.some(c => inside(c[0], m))))]
      .sort((a, b) => (a[0][0] + a[0][2] / 2 > 1090) - (b[0][0] + b[0][2] / 2 > 1090) || a[0][1] - b[0][1]);
  };
  const keys = Object.keys(all).filter(k => !only.length || only.includes(k));
  const css = pathToFileURL(path.resolve(font, 'index.css')).href, tmp = path.join(require('os').tmpdir(), 'map-note.html');
  const quizFile = path.join(ROOT, 'play/map-quiz.json');
  const quiz = fs.existsSync(quizFile) ? JSON.parse(fs.readFileSync(quizFile, 'utf8')) : {};
  const browser = await chromium.launch();
  for(const k of keys){
    const dir = path.join(ROOT, 'play', DIR[k.slice(0, 2)], 'maps'), src = path.join(dir, k + '.jpg');
    fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${css}"><style>
body{margin:0;width:2000px;position:relative;font-family:Iansui}img{display:block;width:2000px}svg{position:absolute;left:0;top:0}
.s,.r{position:absolute;word-break:keep-all;overflow-wrap:anywhere}i{font-style:normal}b{font-weight:400;color:#d2342d}
.s{box-sizing:border-box;padding:10px 9px;line-height:1.32;color:#27335c;box-shadow:2px 5px 9px #0004;border-radius:3px}
.r{color:#d2342d;line-height:1.2;white-space:nowrap;text-shadow:0 0 3px #fff,0 0 3px #fff}</style>
<img src="${pathToFileURL(src).href}">${draw(all[k])}`);
    const page = await browser.newPage({ viewport: { width: 2000, height: 1248 }, deviceScaleFactor: 1.2 });
    await page.goto(pathToFileURL(tmp).href);
    await page.evaluate(() => document.fonts.ready);
    const box = await page.$('img');
    const h = Math.floor((await box.boundingBox()).height);
    // 每張有遮字的筆記：[外框, [遮條…]]，都是 [x, y, 寬, 高]，以圖寬 2000 計算
    const cards = await page.evaluate(() => {
      const r = e => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round); };
      return [...document.querySelectorAll('.s,.r')].filter(e => e.querySelector('i')).map(e => [r(e), [...e.querySelectorAll('i')].map(r)]);
    });
    const p = printed[k] || {}, q = { m: merge((p.m || []).map(card), cards) };
    ['n', 'n2'].forEach(s => { if(p[s]) q[s] = p[s].map(card); });
    quiz[k] = q;
    if(!quizOnly) await page.screenshot({ path: path.join(dir, k + '-note.jpg'), type: 'jpeg', quality: 84, clip: { x: 0, y: 0, width: 2000, height: h } });
    await page.close();
    console.log('✓', k);
  }
  fs.writeFileSync(quizFile, JSON.stringify(quiz) + '\n');
  await browser.close();
})();
