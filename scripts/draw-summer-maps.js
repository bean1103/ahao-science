#!/usr/bin/env node
/* 畫八上夏季紙藝公路的 6 張章節統整圖（依課本「圖表關鍵字」的順序重新繪製，
   沒有使用課本圖片），
   輸出到 play/summer-road/maps/g8-1-ch1～6.jpg（2670×1665，左右兩半各一頁）。
   要改文字或圖，改這個檔再執行一次（需要 Playwright）：
       node scripts/draw-summer-maps.js        # 全部
       node scripts/draw-summer-maps.js 3      # 只畫第 3 章
   想換成別的圖，直接用同檔名覆蓋 maps/ 裡的 JPG 即可。 */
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

/* ---------- 六章內容：依課本「圖表關鍵字」的順序，book＝課本左右頁碼；
   [左頁卡片, 右頁卡片]；opt：w＝整列寬 ---------- */
const PAGES = {
  1: { title: '基本測量', book: [22, 23], color: C.blue, left: [
    card('① 三大物理量', table([['長度', '公尺 m'], ['質量', '公斤 kg'], ['時間', '秒 s']], ['物理量', 'SI 單位']) + note('SI 制：各國共同的測量標準'), 'w'),
    card('② 長度單位', table([['符號', 'km', 'm', 'cm', 'mm', 'μm', 'nm'], ['等於幾公尺', '10<sup>3</sup>', '1', '10<sup>－2</sup>', '10<sup>－3</sup>', '10<sup>－6</sup>', '10<sup>－9</sup>']], ['單位', '公里', '公尺', '公分', '毫米', '微米', '奈米']), 'w'),
    card('③ 質量單位', '<ul><li>1 公斤 kg＝1000 公克 g</li><li>1 公克 g＝1000 毫克 mg</li></ul>'),
    card('④ 時間的測量', '<ul><li>古代：四季、月相、日影</li><li>現代：鐘、錶、銫原子鐘</li></ul>'),
    card('⑤ 上皿天平：歸零 → 測量 → 平衡', svg(600, 190, L(300, 55, 300, 150, C.blue, 9) + B(190, 150, 220, 20, C.blue) + L(110, 62, 490, 62, C.ink, 7) + O(300, 62, 9, C.sun) + [110, 490].map(x => L(x, 62, x - 56, 114, C.ink, 3) + L(x, 62, x + 56, 114, C.ink, 3) + P(`M${x - 68} 114H${x + 68}L${x + 48} 130H${x - 48}Z`, C.ink, 2, '#d5dce0')).join('') + B(88, 80, 44, 34, C.green) + B(468, 84, 24, 30, C.sun) + B(496, 94, 16, 20, C.sun) + B(142, 55, 16, 14, C.red) + B(442, 55, 16, 14, C.red) + L(300, 66, 300, 28, C.red, 4) + T(300, 20, '指針居中', { c: C.red, s: 18 }) + T(110, 156, '左盤：物體', { s: 20 }) + T(490, 156, '右盤：砝碼', { s: 20 }) + T(174, 44, '校準螺絲', { s: 17, c: C.red, a: 'start' })) + note('砝碼由大到小放，用砝碼夾拿。平衡時，砝碼總質量＝物體質量。'), 'w')],
  right: [
    card('⑥ 測量結果＝數字＋單位', svg(600, 128, B(20, 48, 560, 60, '#ffe9a6') + Array.from({ length: 41 }, (_, i) => L(40 + i * 13, 48, 40 + i * 13, i % 10 ? (i % 5 ? 60 : 67) : 76, C.ink, i % 10 ? 1.5 : 3)).join('') + [12, 13, 14, 15, 16].map((v, i) => T(40 + i * 130, 99, v, { s: 19 })).join('') + B(20, 14, 377, 22, '#8fd0e8') + L(397, 8, 397, 78, C.red, 3, dash) + T(410, 32, '14.75 cm', { a: 'start', s: 24, c: C.red })) + note('14.7 是<b>準確值</b>，0.05 是<b>估計值</b>（只有一位）。平均值＝總和 ÷ 測量次數'), 'w'),
    card('⑦ 體積的測量', svg(290, 150, [[20, 60], [160, 88]].map(([x, h], i) => B(x, 24, 70, 122, '#fff') + `<rect x="${x + 2}" y="${144 - h}" width="66" height="${h}" fill="#7fd0e8"/>` + (i ? O(x + 35, 122, 17, C.grey) : '') + T(x + 35, 16, i ? '後 50' : '前 30', { s: 18 })).join('') + A(100, 88, 148, 88, C.red, 4)) + note('規則物體：用公式<br>不規則：排水法 50－30＝<b>20 mL</b>')),
    card('⑧ 體積和容積', table([['1 m³', '1000 L', '1 公秉 kL'], ['1 dm³', '1 L', '1 公升 L'], ['1 cm³', '0.001 L', '1 毫升 mL']], ['體積', '等於', '容積'])),
    card('⑨ 密度＝質量 ÷ 體積', formula('D ＝ m ÷ V　　單位 g/cm³、kg/m³') + svg(600, 178, [[10, '同一種物質', '斜直線，密度固定'], [210, '體積相同', '質量大的，密度大'], [410, '質量相同', '體積大的，密度小']].map(([x, a, b], i) => A(x + 28, 118, x + 28, 26, C.ink, 3) + A(x + 28, 118, x + 172, 118, C.ink, 3) + T(x + 22, 36, 'm', { a: 'end', s: 16 }) + T(x + 180, 124, 'V', { s: 16 }) + (i === 0 ? L(x + 28, 118, x + 140, 40, C.blue, 5) + L(x + 28, 118, x + 160, 62, C.red, 5) + T(x + 146, 36, '水', { s: 16, c: C.blue }) + T(x + 166, 58, '酒精', { s: 16, c: C.red, a: 'end' }).replace('y="58"', 'y="98"') : i === 1 ? B(x + 88, 34, 24, 24, C.orange) + B(x + 88, 82, 24, 24, C.grey) + T(x + 122, 52, '銅', { a: 'start', s: 17 }) + T(x + 122, 100, '鋁', { a: 'start', s: 17 }) : B(x + 46, 60, 18, 18, C.orange) + B(x + 100, 50, 36, 36, C.grey) + T(x + 55, 98, '銅', { s: 17 }) + T(x + 118, 106, '鋁', { s: 17 })) + T(x + 95, 146, a, { s: 18, c: C.blue }) + T(x + 95, 170, b, { s: 17 })).join('')), 'w')] },

  2: { title: '物質的世界', book: [48, 49], color: C.orange, left: [
    card('① 物質的三態', svg(600, 232, (() => { let s = ''; const pts = [Array.from({ length: 15 }, (_, i) => [18 + (i % 5) * 23, 42 + Math.floor(i / 5) * 20]), [[16, 82], [42, 80], [68, 84], [94, 80], [116, 83], [28, 60], [55, 58], [82, 61], [106, 59]], [[18, 22], [66, 16], [112, 34], [40, 50], [88, 60], [22, 80], [114, 84]]]; ['固態', '液態', '氣態'].forEach((t, k) => { const x = 10 + k * 225; s += B(x, 52, 130, 96, '#fff') + pts[k].map(p => O(x + p[0], 52 + p[1], 9, [C.blue, C.sea, C.pink][k])).join('') + T(x + 65, 172, t, { s: 20 }) + T(x + 65, 193, ['形狀、體積固定', '體積固定', '都不固定'][k], { s: 16 }); if (k < 2) s += A(x + 138, 88, x + 214, 88, C.red, 4) + A(x + 216, 116, x + 140, 116, C.blue, 4) + T(x + 177, 78, ['熔化', '汽化'][k], { c: C.red, s: 18 }) + T(x + 177, 138, ['凝固', '凝結'][k], { c: C.blue, s: 18 }); }); return s + P('M75 46V20H520', C.red, 4) + A(520, 20, 520, 46, C.red, 4) + A(8, 170, 8, 152, C.blue, 4) + B(255, 6, 90, 28, '#fffdf6', C.red) + T(300, 27, '昇華', { c: C.red, s: 18 }) + P('M560 196V206H75', C.blue, 4).replace('M560 196V206H75', 'M592 152V216H8V160') + B(255, 202, 90, 27, '#fffdf6', C.blue) + T(300, 222, '凝華', { c: C.blue, s: 17 }); })()), 'w'),
    card('② 物質的變化', table([['物理變化', '不變', '三態變化、糖溶於水'], ['化學變化', '改變，有新物質', '鐵生鏽、木材燃燒']], ['', '組成與本質', '例子']), 'w'),
    card('③ 物質的性質', table([['物理性質', '感官或儀器可得知', '顏色、熔點、沸點、密度'], ['化學性質', '要經過化學變化', '可燃性、助燃性、酸鹼性']], ['', '怎麼知道', '例子'], 'tight'), 'w'),
    card('④ 純物質（性質固定）與混合物（不固定）', table([['氮氣', '不可燃、不助燃', '食品包裝、冷凍劑'], ['氬氣', '不可燃、不助燃', '金屬焊接'], ['二氧化碳', '不可燃、不助燃', '汽水、滅火器'], ['氧氣', '助燃', '蠟燭燃燒、鐵生鏽']], ['純物質', '化學性質', '應用'], 'tight') + note('空氣是<b>混合物</b>：氮 78%＋氧 21%＋氬 0.9%＋其他 0.1%'), 'w')],
  right: [
    card('⑤ 排水集氣法', svg(600, 196, [[10, '雙氧水', '二氧化錳', '氧氣', C.red, '線香燒得更旺'], [310, '稀鹽酸', '大理岩', '二氧化碳', C.purple, '線香熄滅，石灰水變濁']].map(([x, a, b, g, c, k]) => P(`M${x + 62} 50V84L${x + 30} 140H${x + 110}L${x + 78} 84V50Z`, C.ink, 3, '#fff') + P(`M${x + 44} 116L${x + 30} 140H${x + 110}L${x + 96} 116Z`, 'none', 0, '#bfe8f4') + [44, 62, 80, 96].map(k => O(x + k, 135, 5, c)).join('') + L(x + 70, 22, x + 70, 126, C.ink, 4) + P(`M${x + 58} 14H${x + 82}L${x + 70} 30Z`, C.ink, 2, '#fff') + P(`M${x + 80} 66H${x + 142}V134H${x + 206}V122`, C.orange, 5) + `<rect x="${x + 156}" y="84" width="118" height="60" fill="#8fd6ea" opacity=".75"/>` + P(`M${x + 156} 66V144H${x + 274}V66`, C.ink, 3) + B(x + 184, 42, 46, 78, '#ffffffcc') + [[196, 104], [214, 92], [203, 74]].map(p => O(x + p[0], p[1], 5, '#fff', C.blue)).join('') + T(x + 58, 18, a, { a: 'end', s: 16 }) + T(x + 70, 162, b, { s: 16 }) + T(x + 207, 34, g, { s: 18, c }) + T(x + 140, 190, '檢驗：' + k, { s: 18, c })).join('')), 'w'),
    card('⑥ 溶液＝溶質＋溶劑', table([['重量百分率濃度', '溶質重量 ÷ 溶液重量 × 100%'], ['體積百分率濃度', '溶質體積 ÷ 溶液體積 × 100%'], ['百萬分點 ppm', '1 ppm＝一百萬分之一（1 kg 含 1 mg）']], ['濃度', '算法'], 'tight') + note('糖 10 g＋水 90 g → 溶液 100 g → <b>10%</b>'), 'w'),
    card('⑦ 溶解度：定溫下能溶的最大量', svg(600, 118, [[40, '未飽和溶液', '還能再溶', 0], [330, '飽和溶液', '已經溶到最多', 1]].map(([x, a, b, k]) => `<rect x="${x}" y="34" width="80" height="74" fill="#d9a566" opacity="${k ? .85 : .45}"/>` + P(`M${x} 12V108H${x + 80}V12`, C.ink, 3) + (k ? [12, 28, 44, 60, 70, 36, 52].map((d, i) => B(x + d - 5, i > 4 ? 92 : 100, 8, 7, '#7a4a1c', C.ink, 1)).join('') : '') + T(x + 96, 52, a, { a: 'start', s: 20, c: C.orange }) + T(x + 96, 82, b, { a: 'start', s: 18 })).join('')) + note('多數固體：越熱溶越多。氣體：越熱溶越少。'), 'w'),
    card('⑧ 混合物的分離', table([['過濾法', '顆粒大小不同', '濾掉咖啡渣'], ['結晶法', '改變溫度或減少溶劑', '海水晒鹽'], ['濾紙色層分析法', '濾紙吸附能力不同', '分開色素']], ['方法', '利用什麼', '例子'], 'tight'), 'w')] },

  3: { title: '波動與聲音', book: [78, 79], color: C.red, left: [
    card('① 波動', table([['波動', '波向前傳，物質不跟著走'], ['波源（振源）', '造成物質擾動的來源'], ['介質', '傳遞波的物質'], ['力學波', '需要介質：繩波、聲波'], ['非力學波', '不需要介質：光、無線電波']], null, 'tight'), 'w'),
    card('② 橫波：振動 ⊥ 前進', svg(290, 156, L(8, 90, 282, 90, C.grey, 2, dash) + wave(14, 90, 240, 38, 1.5, C.blue, 5) + T(54, 44, '波峰', { s: 16 }) + T(134, 148, '波谷', { s: 16 }) + L(214, 90, 214, 52, C.red, 4) + T(246, 66, '振幅', { a: 'start', c: C.red, s: 16 }) + L(54, 14, 214, 14, C.green, 4) + L(54, 8, 54, 20, C.green, 4) + L(214, 8, 214, 20, C.green, 4) + `<rect x="108" y="4" width="54" height="22" fill="#fffdf6"/>` + T(135, 21, '波長', { c: C.green, s: 17 }) + A(188, 140, 270, 140, C.orange, 4))),
    card('③ 縱波：振動 ∥ 前進', svg(290, 156, Array.from({ length: 44 }, (_, i) => { const x = 14 + i * 6 + 9 * Math.sin(i / 44 * 6 * Math.PI); return L(x, 38, x, 92, C.purple, 2); }).join('') + [[56, '密'], [100, '疏'], [146, '密'], [190, '疏'], [234, '密']].map(([x, t]) => T(x, 114, t, { s: 17, c: t === '密' ? C.red : C.grey })).join('') + A(100, 138, 190, 138, C.orange, 4) + T(145, 26, '疏密相間（聲波）', { s: 17 }))),
    card('④ 週期波：一次振動＝一個全波', svg(600, 88, [1, 2, 3, 4].map(k => { const x = 12 + (k - 1) * 148; let d = `M${x} 40`; for (let i = 1; i <= 30 * k; i++) d += `L${(x + i * .95).toFixed(1)} ${(40 - 24 * Math.sin(i / 120 * 2 * Math.PI)).toFixed(1)}`; return L(x, 40, x + 126, 40, C.grey, 1.5, dash) + P(d, C.blue, 4) + T(x + 62, 86, ['¼ 個波', '½ 個波', '¾ 個波', '1 個全波'][k - 1], { s: 18, c: k === 4 ? C.red : C.ink }); }).join('')), 'w'),
    card('⑤ 週期與頻率', table([['週期 T', '一個波要幾秒', '秒 s'], ['頻率 f', '一秒有幾個波', '赫 Hz']], null, 'tight') + formula('f ＝ 1 ÷ T')),
    card('⑥ 波速', formula('v ＝ L ÷ t') + formula('v ＝ f × λ') + note('距離÷時間＝頻率×波長'))],
  right: [
    card('⑦ 聲音怎麼傳', svg(290, 158, P('M60 8V70Q60 88 78 88Q96 88 96 70V8', C.ink, 7) + L(78, 88, 78, 122, C.ink, 7) + [120, 128, 136, 158, 180, 188, 196, 218, 240, 248, 256].map(x => L(x, 22, x, 78, C.sea, 3)).join('') + T(188, 108, '空氣疏密相間', { s: 17 }) + T(145, 150, '物體快速振動＋介質', { s: 18, c: C.red }))),
    card('⑧ 真空罩裡的鈴鐺', svg(290, 158, P('M70 122V60Q70 12 118 12Q166 12 166 60V122Z', C.ink, 3, '#eef8fb') + B(56, 122, 124, 12, C.grey) + P('M100 84Q100 48 118 48Q136 48 136 84L144 92H92Z', C.ink, 2, C.sun) + O(118, 97, 6, C.orange) + A(180, 128, 224, 128, C.blue, 4) + T(228, 112, '抽氣', { s: 17, c: C.blue }) + T(230, 50, '抽掉空氣', { s: 17 }) + T(230, 74, '聽不見', { s: 18, c: C.red }) + T(118, 154, '介質不能少', { s: 17 }))),
    card('⑨ 介質影響聲速', '<ul class="two"><li>種類：固體＞液體＞氣體</li><li>溫度：高溫＞低溫</li></ul>' + note('空氣 0℃ 時 331 m/s，每升 1℃ 多 0.6 m/s'), 'w'),
    card('⑩ 聲音三要素', table([['意思', '聲音大小', '聲音高低', '發音特性'], ['看什麼', '振幅', '頻率', '波形'], ['比一比', svg(130, 34, wave(4, 17, 55, 14, 2, C.red, 3) + wave(70, 17, 55, 5, 2, C.blue, 3)) + '左大右小', svg(130, 34, wave(4, 17, 55, 12, 4, C.red, 3) + wave(70, 17, 55, 12, 2, C.blue, 3)) + '左高右低', svg(130, 34, wave(4, 17, 55, 11, 2, C.red, 3) + P('M70 17L77 4L84 26L91 8L98 30L105 17L112 4L119 26L125 17', C.blue, 3)) + '音色不同'], ['單位', '分貝 dB', '赫 Hz', '—']], ['', '響度', '音調', '音色'], 'tight'), 'w'),
    card('⑪ 回聲：聲波反射', '<ul><li>集中：傳聲筒、聽診器</li><li>降低：凹凸牆面、布幔</li><li>距離＝聲速×時間÷2</li></ul>'),
    card('⑫ 超聲波：＞20000 Hz', '<ul><li>人耳：20～20000 Hz</li><li>聲納：發超聲波，收回聲</li><li>產檢、清洗機</li></ul>')] },

  4: { title: '光、影像與顏色', book: [116, 117], color: C.purple, left: [
    card('① 光走直線：針孔成像', svg(600, 150, [[20, 70, '離光源近 → 像大'], [320, 118, '離光源遠 → 像小']].map(([x, d, t], i) => { const h = x + d + 12, s = x + d + 92, k = 80 / d, up = 62 - 26 * k, dn = 62 + 26 * k; return L(x + 12, 88, x + 12, 40, C.green, 6) + P(`M${x + 2} 46L${x + 12} 30L${x + 22} 46Z`, C.green, 2, C.green) + L(h, 8, h, 56, C.ink, 6) + L(h, 68, h, 116, C.ink, 6) + L(x + 12, 36, s, dn, C.red, 2.5) + L(x + 12, 88, s, up, C.orange, 2.5) + L(s, 8, s, 116, C.grey, 5) + L(s - 7, up + 3, s - 7, dn - 8, C.green, 6) + P(`M${s - 16} ${dn - 12}L${s - 7} ${dn + 2}L${s + 2} ${dn - 12}Z`, C.green, 2, C.green) + T(x + 125, 142, t, { s: 18 }); }).join('')) + note('像是<b>上下顛倒、左右相反的實像</b>。光照不到的地方是陰影。'), 'w'),
    card('② 光的傳播', formula('真空 ＞ 空氣 ＞ 水 ＞ 玻璃') + note('不需要介質也能傳，真空中每秒約 30 萬公里'), 'w'),
    card('③ 反射定律', svg(290, 165, L(20, 140, 270, 140, C.sea, 7) + L(145, 140, 145, 24, C.ink, 2, dash) + T(145, 16, '法線', { s: 16 }) + A(45, 40, 141, 134, C.red, 4) + A(145, 140, 243, 42, C.orange, 4) + T(40, 30, '入射線', { s: 16, c: C.red }) + T(250, 30, '反射線', { s: 16, c: C.orange }) + T(116, 82, 'i', { s: 24, c: C.red }) + T(174, 82, 'r', { s: 24, c: C.orange }))),
    card('④ 三個重點', '<ol><li>兩線在法線兩側</li><li>三線在同一平面</li><li>入射角＝反射角</li></ol>' + note('角度從<b>法線</b>量起')),
    card('⑤ 面鏡成像', svg(600, 138, L(100, 12, 100, 108, C.sea, 7) + O(50, 60, 17, C.sun) + `<g opacity=".45">${O(150, 60, 17, C.sun)}</g>` + T(100, 132, '物距＝像距', { s: 17 }) + P('M316 12Q262 60 316 108', C.sea, 7) + [34, 86].map((y, i) => A(214, y, 294, y, C.red, 3) + A(294, y, 228, [8, 112][i], C.orange, 3)).join('') + A(214, 60, 284, 60, C.red, 3) + T(280, 132, '光線發散', { s: 17 }) + P('M520 12Q572 60 520 108', C.sea, 7) + [30, 90].map(y => A(430, y, 532, y, C.red, 3) + A(532, y, 474, y < 60 ? 57 : 63, C.orange, 3)).join('') + O(468, 60, 5, C.ink) + T(454, 66, 'F', { s: 17 }) + T(505, 132, '會聚一點（焦點）', { s: 17 })) + table([['大小相等、左右相反、虛像', '擴大視野：後照鏡、道路反射鏡', '會聚光線：化妝鏡、手電筒']], ['平面鏡', '凸面鏡', '凹面鏡'], 'tight plain'), 'w')],
  right: [
    card('⑥ 光的折射', svg(290, 205, `<rect x="0" y="62" width="290" height="70" fill="#bfe8f4"/><rect x="0" y="132" width="290" height="73" fill="#d9e2ea"/>` + L(0, 62, 290, 62, C.sea, 4) + L(0, 132, 290, 132, C.grey, 4) + L(112, 6, 112, 126, C.ink, 2, dash) + L(158, 78, 158, 200, C.ink, 2, dash) + A(48, 6, 109, 59, C.red, 4) + A(112, 62, 156, 128, C.orange, 4) + A(158, 132, 186, 198, C.purple, 4) + T(282, 46, '空氣（最快）', { s: 16, a: 'end' }) + T(282, 104, '水', { s: 16, a: 'end' }) + T(282, 154, '玻璃（最慢）', { s: 16, a: 'end' }))),
    card('⑦ 往哪邊偏', '<ul><li>快→慢：<b>偏向</b>法線<br>入射角 ＞ 折射角</li><li>慢→快：<b>偏離</b>法線<br>入射角 ＜ 折射角</li><li>垂直射入：不偏折</li></ul>'),
    card('⑧ 透鏡', svg(600, 118, L(10, 58, 285, 58, C.grey, 2) + `<ellipse cx="120" cy="58" rx="14" ry="50" fill="#bfe8f4" stroke="${C.blue}" stroke-width="3"/>` + [26, 90].map(y => L(20, y, 120, y, C.red, 3) + A(120, y, 270, y < 58 ? 82 : 34, C.red, 3)).join('') + O(210, 58, 5, C.ink) + T(212, 88, '焦點', { s: 16 }).replace('y="88"', 'y="108"') + T(120, 116, '', {}) + L(315, 58, 590, 58, C.grey, 2) + P('M436 8H470Q444 58 470 108H436Q462 58 436 8Z', C.blue, 3, '#bfe8f4') + [32, 84].map(y => L(330, y, 453, y, C.red, 3) + A(453, y, 580, y < 58 ? 5 : 111, C.red, 3) + L(453, y, 392, 58, C.orange, 2, dash)).join('') + O(392, 58, 5, C.ink) + T(376, 108, '焦點在鏡前', { s: 16 })) + table([['2 倍焦距外', '倒立縮小實像', '正立縮小虛像'], ['1～2 倍焦距', '倒立放大實像', '正立縮小虛像'], ['焦點以內', '正立放大虛像', '正立縮小虛像'], ['應用', '矯正遠視、顯微鏡、照相機', '矯正近視']], ['物體位置', '凸透鏡（會聚）', '凹透鏡（發散）'], 'tight'), 'w'),
    card('⑨ 色散與三原色', svg(290, 160, P('M60 124L106 34L152 124Z', C.blue, 3, '#d8f0f8') + L(4, 96, 82, 80, C.grey, 5) + T(26, 76, '白光', { s: 16 }) + [['#e8453c', 42], ['#f58a2c', 54], ['#f3c61f', 66], ['#4fb862', 78], ['#3d9be0', 90], ['#3b56b8', 102], ['#8a5cc7', 114]].map(([c, y]) => L(130, 82, 232, y, c, 5)).join('') + T(258, 48, '紅', { s: 18, c: C.red }) + T(258, 84, '綠', { s: 18, c: C.green }) + T(258, 120, '藍', { s: 18, c: C.blue }) + T(145, 153, '三原色：紅、綠、藍', { s: 18 }))),
    card('⑩ 顏色的成因', table([['透明', '看<b>透過</b>的光'], ['不透明', '看<b>反射</b>的光']], ['物體', '顏色']) + '<ul><li>紅玻璃紙只讓紅光過</li><li>隔紅玻璃紙看：<br>紅蘋果仍紅，綠葉變黑</li></ul>')] },

  5: { title: '溫度與熱', book: [144, 145], color: '#1b8f97', left: [
    card('① 溫度計：熱脹冷縮', svg(290, 165, [[60, 92, '遇冷下降', C.blue], [220, 30, '遇熱上升', C.red]].map(([x, y, t, c]) => P(`M${x - 12} 84L${x - 44} 138H${x + 44}L${x + 12} 84Z`, C.ink, 3, c + '55') + B(x - 5, 14, 10, 112, '#fff', C.ink, 3) + `<rect x="${x - 3}" y="${y}" width="6" height="${122 - y}" fill="${c}"/>` + T(x, 160, t, { s: 17, c })).join('') + L(30, 62, 250, 62, C.grey, 2, dash) + T(140, 54, '原水位', { s: 16 }))),
    card('② 溫標', table([['結冰', '0', '32'], ['沸騰', '100', '212']], ['水', '攝氏℃', '華氏℉']) + formula('℉＝℃×9/5＋32')),
    card('③ 熱量', formula('H ＝ m × S × ΔT') + '<ul class="two"><li>1 g 水升 1℃＝<b>1 卡</b></li><li>1 大卡＝1000 卡</li></ul>' + note('<b>熱平衡</b>：熱由高溫流到低溫，最後溫度相同。'), 'w'),
    card('④ 比熱 S：溫度改變的難易', note('比熱小 → 容易升降溫。比熱大 → 不容易升降溫。') + table([['1', '0.58', '0.217', '0.113', '0.093']], ['水', '甘油', '鋁', '鐵', '銅'], 'tight plain'), 'w'),
    card('⑤ 加熱時間與上升溫度', svg(600, 190, [[0, '同一物質', '加熱久，升溫多', [['100 g 水', 60, C.blue]]], [200, '時間相同', '質量小，升溫多', [['100 g 水', 40, C.blue], ['200 g 水', 84, C.sea]]], [400, '時間、質量相同', '比熱小，升溫多', [['甘油', 34, C.orange], ['水', 74, C.blue]]]].map(([x, a, b, ls]) => A(x + 26, 128, x + 26, 14) + A(x + 26, 128, x + 186, 128) + ls.map(([t, y, c]) => L(x + 26, 128, x + 140, y, c, 5) + T(x + 146, y - 6, t, { s: 16, c, a: 'middle' })).join('') + T(x + 104, 158, a, { s: 18, c: '#1b8f97' }) + T(x + 104, 182, b, { s: 17 })).join('') + T(14, 10, '', {})) + note('縱軸：上升溫度　橫軸：加熱時間'), 'w')],
  right: [
    card('⑥ 熱脹冷縮', '<ul class="two"><li>氣體 ＞ 液體 ＞ 固體</li><li>乒乓球泡熱水會鼓起</li><li>橋面要留伸縮縫</li><li>例外：水在 4℃ 體積最小</li></ul>', 'w'),
    card('⑦ 水的加熱曲線', svg(600, 200, A(70, 180, 70, 12) + A(70, 180, 570, 180) + T(62, 24, '溫度', { a: 'end', s: 16 }) + T(565, 198, '加熱時間', { s: 16, a: 'end' }) + P('M85 170L140 135L240 135L350 60L480 60L530 25', C.red, 5) + L(70, 135, 140, 135, C.grey, 2, dash) + L(70, 60, 350, 60, C.grey, 2, dash) + T(62, 141, '0℃', { a: 'end', s: 16 }) + T(64, 66, '100℃', { a: 'end', s: 16 }) + T(190, 122, '熔化 →', { s: 17, c: C.red }) + T(190, 158, '← 凝固', { s: 17, c: C.blue }) + T(415, 47, '汽化 →', { s: 17, c: C.red }) + T(415, 84, '← 凝結', { s: 17, c: C.blue }) + T(430, 126, '改變狀態時溫度不變', { s: 19, c: C.green }) + T(430, 154, '0℃ 固液共存，100℃ 液氣共存', { s: 17 }).replace('x="430"', 'x="440"')), 'w'),
    card('⑧ 熱的三種傳播', svg(600, 128, B(20, 50, 150, 30, C.grey) + `<rect x="21" y="51" width="60" height="28" fill="${C.red}"/><rect x="81" y="51" width="40" height="28" fill="${C.orange}"/>` + A(45, 100, 150, 100, C.red, 4) + T(95, 34, '接觸就傳', { s: 17 }) + B(240, 14, 120, 98, '#d9f1f8') + P('M330 96V40Q330 28 318 28H282Q270 28 270 40V88', C.ink, 0) + A(268, 98, 268, 30, C.red, 5) + A(332, 30, 332, 98, C.blue, 5) + T(300, 60, '熱升', { s: 17, c: C.red }) + T(300, 86, '冷降', { s: 17, c: C.blue }) + O(450, 62, 24, C.sun) + [44, 62, 80].map(y => { let d = `M480 ${y}`; for (let i = 1; i <= 40; i++) d += `L${480 + i * 1.7} ${(y - 5 * Math.sin(i / 40 * 6 * Math.PI)).toFixed(1)}`; return P(d, C.red, 3); }).join('') + B(560, 34, 16, 58, C.ink) + T(510, 118, '不用介質', { s: 17 })) + table([['定義', '接觸，在物體間傳', '液體、氣體流動來傳', '不需要介質'], ['說明', '良導體：多數金屬', '熱的上浮，冷的下沉', '深色吸熱、放熱都快'], ['應用', '金屬鍋、塑膠把手', '暖氣放低、冷氣放高', '深色集熱板、淺色油罐車']], ['', '傳導', '對流', '輻射']), 'w')] },

  6: { title: '物質的基本結構', book: [174, 175], color: C.green, left: [
    card('① 物質分類', svg(600, 128, B(6, 46, 74, 36, '#ffe9a6') + T(43, 71, '物質', { s: 20 }) + L(80, 64, 112, 64) + L(112, 22, 112, 96) + L(112, 22, 150, 22) + L(112, 96, 150, 96) + B(150, 4, 92, 36, '#f7d0dc') + T(196, 29, '混合物', { s: 19 }) + T(254, 29, '性質不固定，2 種以上純物質', { a: 'start', s: 17 }) + B(150, 78, 92, 36, '#bfe8f4') + T(196, 103, '純物質', { s: 19 }) + L(242, 96, 266, 96) + L(266, 68, 266, 116) + L(266, 68, 286, 68) + L(266, 116, 286, 116) + T(292, 74, '元素：不能再分解，單一種原子', { a: 'start', s: 17, c: C.green }) + T(292, 122, '化合物：能再分解，比例固定', { a: 'start', s: 17, c: C.blue })), 'w'),
    card('② 元素', table([['狀態', '多為固態', '不固定'], ['外觀', '銀白或銀灰，有光澤', '顏色不固定，多無光澤'], ['延展性', '有', '易碎裂'], ['導電導熱', '良導體', '多為不良導體（石墨例外）']], ['', '金屬', '非金屬'], 'tight'), 'w'),
    card('③ 原子結構發展', svg(600, 172, [[75, '1803 道耳頓', '原子說'], [225, '1897 湯姆森', '發現電子'], [375, '1911 拉塞福', '發現原子核'], [525, '1932 查兌克', '發現中子']].map(([x, a, b], i) => O(x, 58, 50, i === 0 ? '#c9c4b8' : i === 1 ? '#fbe3b4' : '#fff', C.ink, 2) + (i === 1 ? [[-20, -18], [22, -8], [-4, 24]] : i > 1 ? [[-36, -34], [44, -22], [0, 50]] : []).map(([p, q]) => O(x + p, 58 + q, 7, C.blue)).join('') + (i === 2 ? O(x, 58, 12, C.red) + T(x, 65, '＋', { s: 18, c: '#fff' }) : '') + (i === 3 ? [[-7, -6, C.red], [8, -5, C.grey], [-8, 8, C.grey], [7, 9, C.red], [0, 0, C.grey]].map(([p, q, c]) => O(x + p, 58 + q, 8, c)).join('') : '') + T(x, 134, a, { s: 17, c: C.green }) + T(x, 160, b, { s: 18 })).join('')) + note('藍：電子（負電）　紅：質子（正電）　灰：中子（不帶電）'), 'w'),
    card('④ 道耳頓原子說', '<ol><li>物質由原子組成</li><li>同元素的原子相同</li><li>化合物有固定比例</li><li>反應只是重新排列</li></ol>'),
    card('⑤ 原子符號', svg(290, 128, T(96, 84, 'Na', { s: 58, w: 900 }) + T(56, 44, '23', { a: 'end', s: 25, c: C.red }) + T(56, 94, '11', { a: 'end', s: 25, c: C.blue }) + T(142, 40, '質量數', { a: 'start', s: 17, c: C.red }) + T(142, 60, '＝質子＋中子', { a: 'start', s: 17, c: C.red }) + T(142, 88, '原子序', { a: 'start', s: 17, c: C.blue }) + T(142, 108, '＝質子＝電子', { a: 'start', s: 17, c: C.blue })))],
  right: [
    card('⑥ 週期表：依原子序由小到大', svg(600, 200, (() => { let s = ''; for (let r = 0; r < 7; r++) for (let q = 0; q < 18; q++) { if ((r === 0 && q > 0 && q < 17) || (r < 3 && r > 0 && q > 1 && q < 12)) continue; const f = q === 0 ? (r ? '#f7a58c' : '#eee') : q === 1 ? '#f8d27a' : q === 16 ? '#a9dfb0' : q === 17 ? '#c9bcf0' : '#e9f1f4'; s += B(20 + q * 31, 8 + r * 20, 29, 18, f, '#a08c74', 3); } return s; })() + T(237, 24, '直行＝族（18 族），性質相似', { s: 18, c: C.red }) + T(237, 45, '橫列＝週期（7 週期）', { s: 18, c: C.blue }) + [[36, '1 族', '鹼金屬', C.red], [106, '2 族', '鹼土金屬', '#a87400'], [450, '17 族', '鹵素', C.green], [550, '18 族', '鈍氣', C.purple]].map(([x, a, b, c]) => T(x + 6, 170, a, { s: 16, c }) + T(x + 6, 191, b, { s: 16, c })).join('')), 'w'),
    card('⑦ 分子：表現純物質特性的最小單位', svg(600, 118, [[60, '氧原子 O', '不穩定', [[0, 0, 19, C.red]]], [180, '氧分子 O₂', '元素', [[-16, 0, 19, C.red], [16, 0, 19, C.red]]], [300, '氦 He', '元素', [[0, 0, 17, C.sun]]], [420, '水 H₂O', '化合物', [[0, -5, 19, C.red], [-21, 14, 11, '#fff'], [21, 14, 11, '#fff']]], [540, '二氧化碳 CO₂', '化合物', [[0, 0, 16, '#5a5a5a'], [-29, 0, 18, C.red], [29, 0, 18, C.red]]]].map(([x, a, b, ps]) => ps.map(([p, q, r, c]) => O(x + p, 32 + q, r, c)).join('') + T(x, 84, a, { s: 17 }) + T(x, 108, b, { s: 17, c: b === '化合物' ? C.blue : b === '元素' ? C.green : C.grey })).join('')) + note('氦一個原子就很穩定，氦原子就是氦分子。'), 'w'),
    card('⑧ 化學式：符號＋數字表示組成', table([['金屬元素', '一個元素符號', 'K'], ['金屬＋非金屬', '金屬在前', 'NaCl'], ['含氧化合物', '氧在後', 'CO<sub>2</sub>'], ['含碳、氫、氧', '依碳→氫→氧', 'C<sub>6</sub>H<sub>12</sub>O<sub>6</sub>'], ['含原子團', '原子團在後', 'NaOH']], ['組成', '寫法', '例子']), 'w')] }
};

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

(async () => {
  const only = process.argv[2];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1335, height: 832 }, deviceScaleFactor: 2 });
  for (const [n, p] of Object.entries(PAGES)) {
    if (only && only !== n) continue;
    const half = (cards, right) => `<div class="page"><header>${right ? p.title + '（下）' : `八上 Ch.${n}　${p.title}`}<small>對照課本 P.${p.book[right ? 1 : 0]}</small></header><div class="grid">${cards.join('')}</div></div>`;
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>:root{--c:${p.color}}${CSS}</style>${defs}${half(p.left)}${half(p.right, true)}`);
    await page.evaluate(() => document.fonts.ready);
    // 每一頁把圖放到最大，放不下就慢慢縮小，直到整頁剛好
    const over = await page.evaluate(() => [...document.querySelectorAll('.grid')].map(g => {
      let h = 215;
      do { g.style.setProperty('--sh', h + 'px'); h -= 3; } while (g.scrollHeight > g.clientHeight && h > 60);
      return h + 3;
    }));
    if (Math.min(...over) < 80) console.warn(`⚠ 第 ${n} 章超出頁面`, over);
    await page.screenshot({ path: path.join(__dirname, '..', 'play', 'summer-road', 'maps', `g8-1-ch${n}.jpg`), type: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: 1335, height: 832 } });
    console.log(`✓ 第 ${n} 章`, over);
  }
  await browser.close();
})();
