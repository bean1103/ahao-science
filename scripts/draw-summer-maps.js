#!/usr/bin/env node
/* 畫八上夏季紙藝公路的 6 張章節統整圖（原創繪製，沒有使用課本圖片），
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

/* ---------- 六章內容：[左頁卡片, 右頁卡片]；opt：w＝整列寬 ---------- */
const PAGES = {
  1: { title: '基本測量', color: C.blue, left: [
    card('① 測量結果＝數字＋單位', table([['長度', '公尺 m', '1 m＝100 cm＝1000 mm'], ['質量', '公斤 kg', '1 kg＝1000 g'], ['時間', '秒 s', '1 min＝60 s']], ['物理量', 'SI 單位', '換算']), 'w'),
    card('② 估計值只有最後一位', svg(600, 170, B(20, 70, 560, 70, '#ffe9a6') + Array.from({ length: 41 }, (_, i) => L(40 + i * 13, 70, 40 + i * 13, i % 10 ? (i % 5 ? 84 : 92) : 102, C.ink, i % 10 ? 1.5 : 3)).join('') + [0, 1, 2, 3, 4].map(i => T(40 + i * 130, 127, i, { s: 20 })).join('') + B(40, 30, 422, 26, '#8fd0e8') + L(462, 24, 462, 100, C.red, 3, dash) + T(500, 48, '3.25 cm', { a: 'start', s: 24, c: C.red })) + note('3.2 是<b>準確值</b>，最後的 5 是<b>估計值</b>。多測幾次求平均，可減少誤差。'), 'w'),
    card('③ 上皿天平', '<ol><li>先歸零（指針居中）</li><li>左物、右碼</li><li>砝碼先大後小</li><li>用砝碼夾，不用手</li></ol>'),
    card('④ 實驗室提醒', '<ul><li>量筒不能加熱</li><li>溫度計不當攪拌棒</li><li>濃硫酸慢慢倒入水</li><li>酒精起火用溼抹布蓋</li></ul>')],
  right: [
    card('⑤ 量體積的方法', table([['規則形狀', '用公式計算'], ['石頭', '排水法'], ['乒乓球（會浮）', '重錘法'], ['食鹽（會溶）', '飽和食鹽水']], ['物體', '方法'])),
    card('⑥ 排水法', svg(280, 190, [[40, 60], [170, 85]].map(([x, h], i) => B(x, 30, 70, 140, '#fff') + `<rect x="${x + 2}" y="${168 - h}" width="66" height="${h}" fill="#7fd0e8"/>` + (i ? O(x + 35, 146, 17, C.grey) : '') + T(x + 35, 22, i ? '後 45' : '前 30', { s: 18 })).join('') + A(118, 100, 160, 100, C.red, 4)) + note('體積＝45－30＝<b>15 mL</b>')),
    card('⑦ 密度＝質量 ÷ 體積', formula('D ＝ M ÷ V　　單位 g/cm³') + '<ul><li>同一種物質，切小塊密度不變</li><li>質量相同：體積小的，密度大</li><li>體積相同：質量大的，密度大</li><li>密度比水小就會浮（水＝1 g/cm³）</li></ul>', 'w'),
    card('⑧ 質量－體積關係圖', svg(600, 200, A(60, 175, 60, 15) + A(60, 175, 330, 175) + T(50, 26, 'M', { a: 'end', s: 18 }) + T(345, 181, 'V', { s: 18 }) + L(60, 175, 220, 30, C.red, 5) + L(60, 175, 310, 95, C.blue, 5) + L(60, 130, 310, 50, C.green, 4, dash) + T(232, 34, '甲', { c: C.red, s: 20 }) + T(328, 98, '乙', { c: C.blue, s: 20 }) + T(328, 52, '丙', { c: C.green, s: 20 }) + T(380, 50, '越斜，密度越大', { a: 'start', s: 20 }) + T(380, 85, '甲的密度 ＞ 乙', { a: 'start', s: 20, c: C.red }) + T(380, 130, '丙沒通過原點：', { a: 'start', s: 20, c: C.green }) + T(380, 160, '截距是空量筒質量', { a: 'start', s: 20, c: C.green })), 'w')] },

  2: { title: '物質的世界', color: C.orange, left: [
    card('① 物質三態', svg(600, 175, ['固體', '液體', '氣體'].map((t, k) => { const x = 25 + k * 195; let s = B(x, 10, 160, 120, '#fff'); const pts = k === 0 ? Array.from({ length: 15 }, (_, i) => [28 + (i % 5) * 26, 65 + Math.floor(i / 5) * 24]) : k === 1 ? [[22, 112], [50, 108], [78, 114], [106, 109], [136, 113], [34, 86], [64, 84], [94, 88], [124, 84]] : [[25, 30], [80, 24], [132, 45], [48, 70], [104, 82], [30, 108], [138, 106]]; s += pts.map(p => O(x + p[0], 10 + p[1] - 4, 11, [C.blue, C.sea, C.pink][k])).join(''); return s + T(x + 80, 160, t + ['：排列緊密', '：可流動', '：到處跑'][k], { s: 19 }); }).join('')), 'w'),
    card('② 變化看「有沒有新物質」', table([['物理變化', '沒有', '溶解、熔化、蒸發'], ['化學變化', '有', '燃燒、生鏽、光合作用']], ['變化', '新物質', '例子']), 'w'),
    card('③ 純物質與混合物', table([['純物質', '固定熔點、沸點'], ['混合物', '沒有固定熔沸點']]) + note('糖水、空氣、果汁都是<b>混合物</b>')),
    card('④ 乾燥空氣', svg(290, 150, B(10, 20, 211, 46, '#8fd0e8') + B(221, 20, 57, 46, '#f7a58c') + B(278, 20, 4, 46, C.purple) + T(115, 50, '氮 78%', { s: 20 }) + T(250, 50, '氧 21%', { s: 14 }) + T(10, 96, '氧：助燃　氮：不可燃', { a: 'start', s: 17 }) + T(10, 122, '氬 0.9%：活性小', { a: 'start', s: 17 }) + T(10, 147, 'CO₂：比空氣重，可滅火', { a: 'start', s: 17 })))],
  right: [
    card('⑤ 溶液＝溶質＋溶劑', formula('重量百分濃度＝溶質 ÷ 溶液 × 100%') + '<ul><li>糖 10 g＋水 90 g → 溶液 100 g → <b>10%</b></li><li>酒類用體積百分濃度（度）</li><li>1 ppm＝百萬分之一＝1 kg 溶液含 1 mg</li></ul>', 'w'),
    card('⑥ 溶解度：100 g 水最多溶多少', svg(600, 205, A(60, 180, 60, 12) + A(60, 180, 350, 180) + [[20, 31.6, 203.9], [40, 63.9, 238.1], [60, 110, 287.3]].map(([t], i) => T(110 + i * 90, 200, t + '℃', { s: 16 })).join('') + P('M110 164L200 146L290 120', C.red, 5) + P('M110 66L200 47L290 20', C.blue, 5) + T(300, 126, '硝酸鉀', { a: 'start', c: C.red, s: 18 }) + T(300, 30, '蔗糖', { a: 'start', c: C.blue, s: 18 }) + T(395, 80, '固體：越熱溶越多', { a: 'start', s: 20 }) + T(395, 112, '氣體：越熱溶越少', { a: 'start', s: 20 }) + T(395, 150, '溶到最多＝飽和', { a: 'start', s: 20, c: C.green })), 'w'),
    card('⑦ 混合物的分離', table([['過濾', '能不能溶於水', '沙和鹽水'], ['結晶', '蒸發或降溫', '海水晒鹽'], ['濾紙色層分析', '跑的快慢不同', '墨水、色素']], ['方法', '利用', '例子']), 'w'),
    card('⑧ 氧和二氧化碳怎麼做', table([['氧氣', '雙氧水＋二氧化錳', '餘燼復燃'], ['二氧化碳', '大理石＋稀鹽酸', '澄清石灰水變混濁']], ['氣體', '製造', '檢驗']), 'w')] },

  3: { title: '波動與聲音', color: C.red, left: [
    card('① 波的名稱', svg(600, 200, L(40, 100, 580, 100, C.grey, 2, dash) + wave(50, 100, 500, 58, 2, C.blue, 5) + T(112, 32, '波峰') + T(238, 180, '波谷') + L(112, 100, 112, 48, C.red, 4) + T(120, 82, '振幅', { a: 'start', c: C.red, s: 18 }) + L(112, 40, 362, 40, C.green, 4) + L(112, 33, 112, 47, C.green, 4) + L(362, 33, 362, 47, C.green, 4) + T(237, 30, '波長 λ', { c: C.green, s: 19 }) + A(500, 165, 575, 165, C.orange, 4) + T(500, 190, '前進方向', { c: C.orange })), 'w'),
    card('② 波速＝頻率 × 波長', formula('v ＝ f × λ　　f ＝ 1 ÷ T') + '<ul><li>頻率 f：每秒幾個波（赫 Hz）</li><li>週期 T：一個波要幾秒</li><li>介質只在原處振動，不會跟著走</li></ul>', 'w'),
    card('③ 橫波', svg(290, 110, wave(15, 50, 250, 28, 2, C.blue) + `<g>${A(77, 85, 77, 30, C.red, 4)}</g>` + T(145, 105, '振動 ⊥ 前進（繩波、光）', { s: 17 }))),
    card('④ 縱波', svg(290, 110, Array.from({ length: 44 }, (_, i) => { const x = 14 + i * 6 + 9 * Math.sin(i / 44 * 6 * Math.PI); return L(x, 22, x, 72, C.purple, 2); }).join('') + T(145, 105, '振動 ∥ 前進（聲波）', { s: 17 })))],
  right: [
    card('⑤ 聲音三要素', table([['響度', '大小聲', '振幅', svg(130, 34, wave(4, 17, 55, 5, 2, C.blue, 3) + wave(70, 17, 55, 14, 2, C.red, 3))], ['音調', '高低音', '頻率', svg(130, 34, wave(4, 17, 55, 11, 1, C.blue, 3) + wave(70, 17, 55, 11, 4, C.red, 3))], ['音色', '聲音特色', '波形', svg(130, 34, wave(4, 17, 55, 11, 2, C.blue, 3) + P('M70 17L77 4L84 26L91 8L98 30L105 17L112 4L119 26L125 17', C.red, 3))]], ['要素', '意思', '看什麼', '比一比']) + note('短、細、緊、薄 → 音調高。多 10 分貝，強度變 10 倍。'), 'w'),
    card('⑥ 聲音要靠介質', svg(290, 138, [['固體', 250, C.red], ['液體', 150, C.orange], ['氣體', 60, C.sun]].map(([t, w, c], i) => T(10, 30 + i * 36, t, { a: 'start', s: 18 }) + B(58, 13 + i * 36, w * .85, 24, c)).join('') + T(10, 132, '快慢：固＞液＞氣，真空不傳聲', { a: 'start', s: 17 }))),
    card('⑦ 空氣中的聲速', formula('v＝331＋0.6 × 氣溫') + '<ul><li>15℃ 約 340 m/s</li><li>和大小聲、音調無關</li></ul>'),
    card('⑧ 回聲測距離', svg(600, 120, B(545, 10, 30, 95, C.grey) + O(45, 60, 22, '#ffd9a8') + T(45, 67, '👦', { s: 26 }) + A(80, 42, 535, 42, C.red, 4) + A(535, 78, 80, 78, C.blue, 4) + T(300, 32, '去', { c: C.red, s: 19 }) + T(300, 104, '回', { c: C.blue, s: 19 })) + formula('距離＝聲速 × 時間 ÷ 2'), 'w'),
    card('⑨ 聽得見的範圍', svg(600, 72, B(20, 12, 110, 30, '#d9d3c4') + B(130, 12, 300, 30, '#a9dfb0') + B(430, 12, 150, 30, '#c9bcf0') + T(280, 34, '人耳 20～20000 Hz', { s: 19 }) + T(505, 34, '超聲波', { s: 19 }) + T(300, 66, '超聲波：蝙蝠、海豚、聲納、醫學檢查', { s: 18 })), 'w')] },

  4: { title: '光', color: C.purple, left: [
    card('① 光走直線：針孔成像', svg(600, 160, L(90, 140, 90, 40, C.green, 7) + P('M76 52L90 28L104 52Z', C.green, 2, C.green) + L(300, 10, 300, 74, C.ink, 7) + L(300, 86, 300, 150, C.ink, 7) + L(500, 10, 500, 150, C.grey, 5) + L(90, 32, 500, 125.7, C.red, 3) + L(90, 138, 500, 24.8, C.orange, 3) + L(488, 28, 488, 122, C.green, 7) + P('M474 110L488 134L502 110Z', C.green, 2, C.green) + T(520, 85, '倒立實像', { a: 'start', s: 18 })) + note('光速：真空＞空氣＞水＞玻璃（真空約 3×10<sup>8</sup> m/s）'), 'w'),
    card('② 反射：入射角＝反射角', svg(290, 165, L(20, 140, 270, 140, C.sea, 7) + L(145, 140, 145, 24, C.ink, 2, dash) + T(145, 16, '法線', { s: 16 }) + A(45, 40, 141, 134, C.red, 4) + A(145, 140, 243, 42, C.orange, 4) + T(116, 82, 'i', { s: 24, c: C.red }) + T(174, 82, 'r', { s: 24, c: C.orange }))),
    card('③ 折射：快到慢，偏向法線', svg(290, 165, B(10, 82, 270, 78, '#bfe8f4', 'none') + L(10, 82, 280, 82, C.sea, 4) + L(145, 8, 145, 160, C.ink, 2, dash) + A(62, 12, 142, 78, C.red, 4) + A(145, 82, 188, 156, C.orange, 4) + T(250, 70, '空氣（快）', { s: 16, a: 'end' }) + T(275, 148, '水（慢）', { s: 16, a: 'end' }))),
    card('④ 三種面鏡', table([['平面鏡', '等大正立虛像', '穿衣鏡'], ['凹面鏡（會聚）', '近看放大，遠看倒立', '太陽爐、化妝鏡'], ['凸面鏡（發散）', '縮小正立虛像', '後視鏡、轉角鏡']], ['面鏡', '成像', '用途']), 'w')],
  right: [
    card('⑤ 凸透鏡成像', svg(600, 160, L(20, 85, 580, 85, C.grey, 2) + `<ellipse cx="300" cy="85" rx="15" ry="68" fill="#bfe8f4" stroke="${C.blue}" stroke-width="3"/>` + [[180, '2f'], [240, 'f'], [360, 'f', -13], [420, '2f']].map(([x, t, dx = 0]) => O(x, 85, 4, C.ink) + T(x + dx, 108, t, { s: 17 })).join('') + A(120, 85, 120, 32, C.green, 6) + P('M120 28L300 28L390 113.5', C.red, 3) + P('M120 28L390 113.5', C.orange, 3) + A(390, 85, 390, 108, C.purple, 6) + T(120, 130, '物體', { c: C.green }) + T(410, 146, '倒立縮小實像', { c: C.purple })) + table([['2f 外', '倒立縮小實像', '照相機'], ['2f 上', '倒立等大實像', '量焦距'], ['f～2f', '倒立放大實像', '投影機'], ['f 上', '不成像', '—'], ['f 內', '正立放大虛像', '放大鏡']], ['物體位置', '成像', '應用'], 'tight') + note('凹透鏡：永遠是正立縮小虛像。近視戴凹透鏡，遠視、老花戴凸透鏡。'), 'w tall'),
    card('⑥ 光的三原色', svg(290, 165, `<g style="mix-blend-mode:normal"><rect x="0" y="0" width="290" height="165" rx="10" fill="#1c1c22"/><g style="mix-blend-mode:screen"><circle cx="145" cy="58" r="48" fill="#ff2a2a" style="mix-blend-mode:screen"/><circle cx="115" cy="105" r="48" fill="#1fd63a" style="mix-blend-mode:screen"/><circle cx="175" cy="105" r="48" fill="#2a4bff" style="mix-blend-mode:screen"/></g></g>` + T(145, 94, '白', { s: 20 }) + T(145, 40, '紅', { s: 20, c: '#fff' }) + T(92, 125, '綠', { s: 20 }) + T(198, 125, '藍', { s: 20, c: '#fff' }))),
    card('⑦ 物體的顏色', table([['紅紙', '紅', '黑', '黑'], ['綠紙', '黑', '綠', '黑'], ['藍紙', '黑', '黑', '藍'], ['白紙', '紅', '綠', '藍']], ['', '紅光', '綠光', '藍光'], 'tight') + note('反射什麼光，就看到什麼色')),
    card('⑧ 色散', '<p class="rain"><i style="background:#e8453c">紅</i><i style="background:#f58a2c">橙</i><i style="background:#f3c61f">黃</i><i style="background:#4fb862">綠</i><i style="background:#3d9be0">藍</i><i style="background:#3b56b8">靛</i><i style="background:#8a5cc7">紫</i></p>' + note('白光通過三稜鏡：紅光偏最少，紫光偏最多。'), 'w')] },

  5: { title: '溫度與熱', color: '#1b8f97', left: [
    card('① 兩種溫標', svg(290, 205, [[70, '℃', '0', '100', C.red], [200, '℉', '32', '212', C.blue]].map(([x, u, a, b, c]) => B(x - 13, 18, 26, 145, '#fff', C.ink, 13) + `<rect x="${x - 6}" y="50" width="12" height="118" fill="${c}"/>` + O(x, 178, 19, c) + T(x + 24, 56, b, { a: 'start', s: 20 }) + T(x + 24, 142, a, { a: 'start', s: 20 }) + T(x - 36, 34, u, { s: 22, c })).join('') + L(136, 49, 183, 49, C.grey, 2, dash) + L(114, 135, 183, 135, C.grey, 2, dash))),
    card('② 換算', formula('℉＝℃×9/5＋32') + '<ul><li>水的冰點 0℃＝32℉</li><li>水的沸點 100℃＝212℉</li><li>液體溫度計：熱脹冷縮</li><li>管子越細，變化越明顯</li></ul>'),
    card('③ 熱量＝質量 × 比熱 × 溫度差', formula('H ＝ M × S × ΔT') + note('1 g 水上升 1℃＝<b>1 卡</b>。例：10 g 水上升 5℃＝10×1×5＝<b>50 卡</b>'), 'w'),
    card('④ 比熱：越大越難升溫', svg(600, 150, [['水', 1], ['鋁', .217], ['鐵', .113], ['銅', .093], ['鉛', .031]].map(([t, v], i) => T(40, 24 + i * 29, t, { s: 19 }) + B(70, 9 + i * 29, v * 400, 20, [C.sea, C.grey, C.ink, C.orange, C.purple][i]) + T(80 + v * 400, 26 + i * 29, v, { a: 'start', s: 18 })).join('')) + note('水比熱大 → 海邊日夜溫差小；沙子熱得快，也冷得快。'), 'w')],
  right: [
    card('⑤ 水的加熱曲線', svg(600, 200, A(60, 180, 60, 12) + A(60, 180, 570, 180) + T(50, 22, '溫度', { a: 'end', s: 16 }) + T(565, 198, '時間', { s: 16 }) + P('M75 170L130 135L230 135L340 60L470 60L520 25', C.red, 5) + L(60, 135, 130, 135, C.grey, 2, dash) + L(60, 60, 340, 60, C.grey, 2, dash) + T(52, 141, '0℃', { a: 'end', s: 16 }) + T(54, 66, '100℃', { a: 'end', s: 16 }) + T(180, 160, '熔化中（固＋液）', { s: 17, c: C.blue }) + T(405, 88, '沸騰中（液＋氣）', { s: 17, c: C.blue }) + T(300, 24, '改變狀態時，溫度不變', { s: 19, c: C.green })), 'w'),
    card('⑥ 三態變化的吸熱與放熱', svg(600, 150, [['固', 80], ['液', 300], ['氣', 520]].map(([t, x], i) => O(x, 75, 32, ['#cfe6f5', '#8fd0e8', '#f7d0dc'][i]) + T(x, 84, t, { s: 26 })).join('') + A(118, 62, 260, 62, C.red, 4) + A(338, 62, 480, 62, C.red, 4) + A(262, 90, 120, 90, C.blue, 4) + A(482, 90, 340, 90, C.blue, 4) + T(190, 52, '熔化', { c: C.red, s: 19 }) + T(410, 52, '汽化', { c: C.red, s: 19 }) + T(190, 114, '凝固', { c: C.blue, s: 19 }) + T(410, 114, '凝結', { c: C.blue, s: 19 }) + T(300, 22, '固 → 氣：昇華　紅色＝吸熱', { c: C.red, s: 19 }) + T(300, 145, '氣 → 固：凝華　藍色＝放熱', { c: C.blue, s: 19 })), 'w'),
    card('⑦ 熱的三種傳播', table([['傳導', '需要', '固體為主', '鐵湯匙變熱'], ['對流', '需要', '液體、氣體', '煮水、冷氣裝高處'], ['輻射', '不需要', '真空也可以', '太陽、烤火']], ['方式', '介質', '在哪裡', '例子']) + note('熱由高溫傳向低溫，兩邊溫度相同就是<b>熱平衡</b>。'), 'w'),
    card('⑧ 熱造成的變化', '<ul class="two"><li>熱脹冷縮：氣體＞液體＞固體</li><li>4℃ 的水密度最大</li><li>藍色硫酸銅加熱變白，加水變藍</li><li>蒸發：任何溫度；沸騰：到沸點</li></ul>', 'w')] },

  6: { title: '元素與化合物', color: C.green, left: [
    card('① 物質的分類', svg(600, 175, B(250, 6, 100, 36, '#ffe9a6') + T(300, 31, '物質', { s: 20 }) + L(300, 42, 160, 66) + L(300, 42, 460, 66) + B(100, 66, 120, 36, '#bfe8f4') + T(160, 91, '純物質', { s: 20 }) + B(400, 66, 120, 36, '#f7d0dc') + T(460, 91, '混合物', { s: 20 }) + T(460, 128, '空氣、糖水', { s: 18 }) + L(160, 102, 85, 122) + L(160, 102, 250, 122) + B(30, 122, 110, 34, '#d6f0d2') + T(85, 146, '元素', { s: 20 }) + B(195, 122, 110, 34, '#d6f0d2') + T(250, 146, '化合物', { s: 20 }) + T(85, 174, '不能再分解', { s: 16 }) + T(250, 174, '可以再分解', { s: 16 })), 'w'),
    card('② 金屬與非金屬', table([['光澤', '有', '多數沒有'], ['延展性', '有', '易碎裂'], ['導電', '良好', '不良（石墨例外）'], ['例子', '金、銅、鋁、汞', '碳、硫、氧、溴']], ['', '金屬', '非金屬']), 'w'),
    card('③ 原子裡面', svg(290, 190, O(145, 92, 82, 'none', C.sea, 2) + [[155, 88, C.grey], [143, 102, C.grey], [158, 104, C.red], [131, 97, C.red], [126, 82, C.grey], [147, 72, C.grey], [138, 84, C.red]].map(([x, y, c]) => O(x, y, 11, c)).join('') + O(145, 10, 9, C.blue) + O(74, 133, 9, C.blue) + O(216, 133, 9, C.blue) + T(145, 187, '紅：質子　灰：中子　藍：電子', { s: 16 }))),
    card('④ 三種粒子', table([['電子', '負電', '核外'], ['質子', '正電', '核內'], ['中子', '不帶電', '核內']], ['粒子', '電性', '位置']) + note('電中性：質子數＝電子數'))],
  right: [
    card('⑤ 原子符號', svg(290, 130, T(108, 88, 'Na', { s: 64, w: 900 }) + T(66, 46, '23', { a: 'end', s: 26, c: C.red }) + T(66, 100, '11', { a: 'end', s: 26, c: C.blue }) + T(172, 45, '質量數', { a: 'start', s: 18, c: C.red }) + T(172, 98, '原子序', { a: 'start', s: 18, c: C.blue }) + T(145, 126, '中子數＝23－11＝12', { s: 18 }))),
    card('⑥ 質量數與原子序', '<ul><li>原子序＝質子數</li><li>質量數＝質子＋中子</li><li>電子很輕，不算進去</li></ul>'),
    card('⑦ 週期表：18 族、7 週期', svg(600, 175, (() => { let s = ''; for (let r = 0; r < 5; r++) for (let q = 0; q < 18; q++) { if ((r === 0 && q > 0 && q < 17) || (r < 3 && r > 0 && q > 1 && q < 12)) continue; const f = q === 0 ? (r ? '#f7a58c' : '#eee') : q === 1 ? '#f8d27a' : q === 16 ? '#a9dfb0' : q === 17 ? '#c9bcf0' : '#e9f1f4'; s += B(20 + q * 31, 10 + r * 22, 29, 20, f, '#a08c74', 3); } return s; })() + T(35, 145, '1 族', { s: 16, c: C.red }) + T(35, 167, '鹼金屬', { s: 16, c: C.red }) + T(110, 145, '2 族', { s: 16, c: '#a87400' }) + T(116, 167, '鹼土金屬', { s: 16, c: '#a87400' }) + T(470, 145, '17 族', { s: 16, c: C.green }) + T(470, 167, '鹵素', { s: 16, c: C.green }) + T(555, 145, '18 族', { s: 16, c: C.purple }) + T(553, 167, '惰性氣體', { s: 16, c: C.purple }) + T(295, 157, '左邊金屬，右邊非金屬', { s: 18 })), 'w'),
    card('⑧ 化學式怎麼寫', table([['金屬在前', 'NaCl', 'ClNa'], ['氧寫後面', 'CO<sub>2</sub>', 'O<sub>2</sub>C'], ['1 不用寫', 'H<sub>2</sub>O', 'H<sub>2</sub>O<sub>1</sub>'], ['碳→氫→氧', 'C<sub>6</sub>H<sub>12</sub>O<sub>6</sub>', 'H<sub>12</sub>C<sub>6</sub>O<sub>6</sub>']], ['規則', '✅ 正確', '❌ 錯誤'], 'tight'), 'w'),
    card('⑨ 看懂 2H₂O', svg(600, 88, [0, 1].map(i => { const x = 70 + i * 110; return O(x, 38, 22, C.red) + O(x - 24, 58, 13, '#fff') + O(x + 24, 58, 13, '#fff'); }).join('') + T(260, 36, '前面的 2：有 2 個水分子', { a: 'start', s: 20 }) + T(260, 70, '共 4 個氫原子、2 個氧原子', { a: 'start', s: 20, c: C.red })), 'w')] }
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
    const half = (cards, right) => `<div class="page"><header>${right ? p.title + '（下）' : `八上 Ch.${n}　${p.title}`}<small>章節統整</small></header><div class="grid">${cards.join('')}</div></div>`;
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
