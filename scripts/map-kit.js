/* 章節統整圖的共用工具：畫卡片、表格、小圖，再輸出成 2670×1665 的 JPG。
   draw-summer-maps.js（八上）和 draw-winter-maps.js（八下）都用這個檔。需要 Playwright。 */
'use strict';
const path = require('path');
const { chromium } = require('playwright');

const C = { ink: '#3a2a1c', red: '#d9482f', blue: '#1f7fc4', sea: '#38b3cf', green: '#2f9650', sun: '#f3b92a', orange: '#ea8427', purple: '#7a5fc4', pink: '#e06c94', grey: '#8d99a1' };

/* ---------- 小工具 ---------- */
const card = (title, body, opt = '') => `<section class="card ${opt}"><h3>${title}</h3>${body}</section>`;
const table = (rows, head, cls = '') => `<table class="${cls}">${head ? `<tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>` : ''}${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
const note = t => `<p class="note">${t}</p>`;
const formula = t => `<p class="formula">${t}</p>`;
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}">${body}</svg>`;
const T = (x, y, t, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 17}" fill="${o.c || C.ink}" text-anchor="${o.a || 'middle'}" font-weight="${o.w || 700}">${t}</text>`;
const L = (x1, y1, x2, y2, c = C.ink, w = 3, o = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${o}/>`;
const A = (x1, y1, x2, y2, c = C.ink, w = 3) => L(x1, y1, x2, y2, c, w, `marker-end="url(#m${c.slice(1)})"`);
const O = (x, y, r, f, s = C.ink, w = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const B = (x, y, w, h, f, s = C.ink, r = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="2"/>`;
const P = (d, c, w = 3, f = 'none') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="${f}" stroke-linejoin="round" stroke-linecap="round"/>`;
const wave = (x, y, len, amp, n, c, w = 4) => { let d = `M${x} ${y}`; for (let i = 1; i <= 120; i++) d += `L${(x + len * i / 120).toFixed(1)} ${(y - amp * Math.sin(i / 120 * n * 2 * Math.PI)).toFixed(1)}`; return P(d, c, w); };
const dash = 'stroke-dasharray="6 6"';

const CSS = `
*{box-sizing:border-box;margin:0}
body{width:1335px;height:832px;background:#f6ecd6;color:${C.ink};font:600 18px/1.42 "Noto Sans TC","Noto Sans CJK TC","WenQuanYi Zen Hei","Noto Color Emoji",sans-serif;display:grid;grid-template-columns:1fr 1fr}
.page{padding:14px 16px 14px;display:flex;flex-direction:column;gap:10px;height:832px}
.page+.page{border-left:3px dashed #d8c39b}
header{display:flex;align-items:center;gap:12px;height:44px;background:var(--c);color:#fff;border-radius:12px;padding:0 16px;font-size:25px;font-weight:900;flex:none}
header small{margin-left:auto;font-size:16px;font-weight:700}
.grid{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:10px;align-content:stretch}
.card{background:#fffdf6;border:2px solid #dcc79f;border-radius:12px;padding:8px 12px 9px;box-shadow:0 3px 0 #e4d3b0;display:flex;flex-direction:column;}
.card.w{grid-column:1/-1}
h3+*{margin-top:auto!important}.card>:last-child{margin-bottom:auto!important}
h3{font-size:20px;color:var(--c);margin-bottom:4px;font-weight:900}
svg{display:block;width:100%;height:var(--sh);flex:none}
td svg{width:130px;height:34px;margin:auto}
table{width:100%;border-collapse:collapse;font-size:17.5px}
th{background:var(--c);color:#fff;padding:3px 7px;font-weight:800}
td{border:1.5px solid #e2d2b2;padding:4px 7px;text-align:center}
td:first-child{font-weight:900;background:#fbf2dd}
.plain td:first-child{font-weight:600;background:none}
.tight td,.tight th{padding:1.5px 6px}
sub,sup{line-height:0;font-size:.72em}
ul,ol{padding-left:22px}.two{columns:2;column-gap:26px}
.note{font-size:17.5px;margin-top:5px}.note b,li b{color:${C.red}}
.formula{font-size:23px;font-weight:900;text-align:center;background:#fff1c4;border-radius:9px;padding:3px 6px;margin:3px 0 6px}
.rain{display:flex}.rain i{flex:1;text-align:center;color:#fff;font-style:normal;font-weight:900;padding:5px 0}
`;
const defs = `<svg style="position:absolute;width:0;height:0"><defs>${Object.values(C).map(c => `<marker id="m${c.slice(1)}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('')}</defs></svg>`;

module.exports = { C, card, table, note, formula, svg, T, L, A, O, B, P, wave, dash };

module.exports.draw = async ({ pages, book, file }) => {
  const only = process.argv[2];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1335, height: 832 }, deviceScaleFactor: 2 });
  for (const [n, p] of Object.entries(pages)) {
    if (only && only !== n) continue;
    const half = (cards, right) => `<div class="page"><header>${right ? p.title + '（下）' : `${book} Ch.${n}　${p.title}`}<small>對照課本 P.${p.book[right ? 1 : 0]}</small></header><div class="grid">${cards.join('')}</div></div>`;
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>:root{--c:${p.color}}${CSS}</style>${defs}${half(p.left)}${half(p.right, true)}`);
    await page.evaluate(() => document.fonts.ready);
    // 每一頁把圖放到最大，放不下就慢慢縮小，直到整頁剛好
    const over = await page.evaluate(() => [...document.querySelectorAll('.grid')].map(g => {
      let h = 215;
      do { g.style.setProperty('--sh', h + 'px'); h -= 3; } while (g.scrollHeight > g.clientHeight && h > 60);
      return h + 3;
    }));
    if (Math.min(...over) < 80) console.warn(`⚠ 第 ${n} 章超出頁面`, over);
    await page.screenshot({ path: path.join(__dirname, '..', file(n)), type: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: 1335, height: 832 } });
    console.log(`✓ 第 ${n} 章`, over);
  }
  await browser.close();
};
