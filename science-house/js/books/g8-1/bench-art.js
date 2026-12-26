/**
 * bench-art.js｜看圖動手版（show: true）的大圖元件，座標系 520x440
 * 固定規則：一張圖只用青綠和橘兩個重點色，其他東西保持灰白；橘色一定是「現在要看的地方」。
 * 所有函式都回傳 SVG 字串；每張圖最前面要先放一次 A.defs。
 */
(function (global) {
  const SH = global.ScienceHouse;
  const { D } = SH.G8Lab;
  const n1 = D.n1;
  const C = { teal: "#5fe0c0", orange: "#ff9d4d", ink: "#0d2230", paper: "#fff6e4", soft: "#a9c8d6", line: "#dcebf5" };

  const grad = (id, stops, dir) => `<linearGradient id="${id}" ${dir || 'x1="0" y1="0" x2="0" y2="1"'}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;
  const side = 'x1="0" y1="0" x2="1" y2="0"';
  const ball = (id, a, b, c) => `<radialGradient id="${id}" cx=".34" cy=".28" r=".8"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
  const defs = "<defs>" +
    grad("baWater", [[0, "#8fdcff"], [0.25, "#4db9ee"], [1, "#1c79b8"]]) +
    grad("baGly", [[0, "#ffe2a6"], [0.3, "#f7be5c"], [1, "#c98420"]]) +
    grad("baGlass", [[0, "#fff", 0.42], [0.16, "#fff", 0.06], [0.8, "#fff", 0.03], [1, "#fff", 0.26]], side) +
    grad("baSteel", [[0, "#f3f8fa"], [0.5, "#b3c4cd"], [1, "#6d828e"]]) +
    grad("baWood", [[0, "#e7b57c"], [0.5, "#c98a4d"], [1, "#96602f"]]) +
    grad("baStone", [[0, "#cfc4b1"], [0.5, "#9d907c"], [1, "#675c4d"]]) +
    grad("baFlame", [[0, "#ffd45e"], [0.55, "#ff9d4d"], [1, "#f0652f"]]) +
    grad("baLens", [[0, "#e9fbff", 0.75], [0.5, "#8fdcff", 0.35], [1, "#e9fbff", 0.65]], side) +
    grad("baWax", [[0, "#fffdf6"], [0.6, "#f3e7cd"], [1, "#cdb994"]], side) +
    ball("baBall", "#fff", "#ffc98d", "#ee7f2c") +
    "</defs>";

  const A = {
    C,
    defs,
    text: (x, y, str, o) => D.text(x, y, str, Object.assign({ size: 20, fill: C.paper }, o)),
    /** 膠囊標籤：kind = teal / orange / 不填（深色） */
    tag(x, y, str, kind, o) {
      const p = Object.assign({ size: 20, w: 0 }, o);
      // 中文約一個字寬，英數約 0.6 個字寬
      const len = Array.from(str).reduce((k, ch) => k + (ch.charCodeAt(0) > 255 ? 1 : 0.6), 0);
      const w = p.w || len * p.size + 26;
      const h = p.size + 16;
      const fill = kind ? C[kind] : "#0d2230";
      return D.rect(x - w / 2, y - h / 2, w, h, fill, { r: h / 2, s: kind ? "none" : "#3e6577", sw: 1.5 }) + D.text(x, y + p.size * 0.36, str, { size: p.size, fill: kind ? C.ink : C.paper });
    },
    table: (y) => D.rect(14, y, 492, 14, "url(#baWood)", { r: 7 }) + D.rect(20, y + 14, 480, 5, "rgba(0,0,0,.25)", { r: 3 }),
    /** 直筒玻璃容器裡的水（含水面橢圓）：x、w 為內側，yTop 水面，yBot 杯底 */
    water(x, w, yTop, yBot, kind) {
      const f = kind === "gly" ? "baGly" : "baWater";
      const top = kind === "gly" ? "#ffeec8" : "#bdeaff";
      const ry = Math.min(7, w * 0.05);
      return `<path d="M ${n1(x)} ${n1(yTop)} L ${n1(x)} ${n1(yBot - 8)} Q ${n1(x)} ${n1(yBot)} ${n1(x + 8)} ${n1(yBot)} L ${n1(x + w - 8)} ${n1(yBot)} Q ${n1(x + w)} ${n1(yBot)} ${n1(x + w)} ${n1(yBot - 8)} L ${n1(x + w)} ${n1(yTop)} Z" fill="url(#${f})" opacity=".88"/><ellipse cx="${n1(x + w / 2)}" cy="${n1(yTop)}" rx="${n1(w / 2)}" ry="${n1(ry)}" fill="${top}"/>`;
    },
    /** 玻璃外殼：畫在水和物體的前面 */
    glass(x, w, y, yBot) {
      return `<path d="M ${n1(x - 8)} ${n1(y - 4)} Q ${n1(x)} ${n1(y)} ${n1(x)} ${n1(y + 10)} L ${n1(x)} ${n1(yBot - 8)} Q ${n1(x)} ${n1(yBot + 3)} ${n1(x + 10)} ${n1(yBot + 3)} L ${n1(x + w - 10)} ${n1(yBot + 3)} Q ${n1(x + w)} ${n1(yBot + 3)} ${n1(x + w)} ${n1(yBot - 8)} L ${n1(x + w)} ${n1(y + 10)} Q ${n1(x + w)} ${n1(y)} ${n1(x + w + 8)} ${n1(y - 4)}" fill="url(#baGlass)" stroke="${C.line}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` + D.rect(x + 9, y + 18, 5, Math.max(0, yBot - y - 44), "#fff", { r: 3, extra: 'opacity=".45"' });
    },
    /** 石頭：x 為中心，y 為底部，高 50 */
    stone: (x, y) => `<g transform="translate(${n1(x)} ${n1(y)})"><path d="M -44 -2 Q -50 -34 -20 -46 Q 10 -56 34 -38 Q 52 -20 42 -3 Q 0 5 -44 -2 Z" fill="url(#baStone)" stroke="#40382e" stroke-width="3" stroke-linejoin="round"/><path d="M -28 -30 Q -14 -42 6 -42" fill="none" stroke="#efe6d6" stroke-width="4" stroke-linecap="round" opacity=".8"/><path d="M 12 -20 L 22 -26 M -18 -14 L -8 -17" stroke="#5a5043" stroke-width="3" stroke-linecap="round"/></g>`,
    /** 乒乓球：x、y 為球心，半徑 27 */
    ball: (x, y) => D.circle(x, y, 27, "url(#baBall)", { s: "#7a3a10", sw: 3 }) + D.path(`M ${n1(x - 20)} ${n1(y + 9)} Q ${n1(x)} ${n1(y + 22)} ${n1(x + 20)} ${n1(y + 9)}`, "rgba(122,58,16,.4)", 2.5),
    /** 火焰：底部在 x, y */
    flame(x, y, t, k) {
      const b = 1 + 0.07 * Math.sin((t || 0) * 11 + x) + 0.04 * Math.sin((t || 0) * 23);
      return `<g transform="translate(${n1(x)} ${n1(y)}) scale(${k || 1} ${Math.round((k || 1) * b * 100) / 100})"><path d="M 0 0 C -20 -6 -20 -28 -6 -42 C -4 -34 0 -38 2 -56 C 12 -42 22 -26 16 -10 C 13 -3 7 0 0 0 Z" fill="url(#baFlame)"/><path d="M 0 -2 C -9 -6 -8 -18 0 -28 C 8 -18 9 -6 0 -2 Z" fill="#fff3c0"/></g>`;
    },
    /** 酒精燈：燈芯頂端在 x, y，高約 52 */
    burner: (x, y, on, t) => (on ? A.flame(x, y + 3, t, 0.78) : "") + D.rect(x - 4, y - 2, 8, 12, "#e9dcc0", { r: 2 }) + D.rect(x - 11, y + 8, 22, 9, "url(#baSteel)", { r: 3 }) +
      D.path(`M ${x - 9} ${y + 17} L ${x + 9} ${y + 17} Q ${x + 38} ${y + 24} ${x + 32} ${y + 50} L ${x - 32} ${y + 50} Q ${x - 38} ${y + 24} ${x - 9} ${y + 17} Z`, C.line, 3, { fill: "rgba(150,140,235,.5)" }) + D.path(`M ${x - 22} ${y + 40} Q ${x - 24} ${y + 30} ${x - 12} ${y + 25}`, "#fff", 3, { extra: 'opacity=".5"' }),
    /** 蠟燭：底部在 x, y（h 為負就是倒立）；基準高度 48 */
    candle(x, y, h, t, extra) {
      const k = Math.round((h / 48) * 100) / 100;
      return `<g transform="translate(${n1(x)} ${n1(y)}) scale(${Math.abs(k)} ${k})" ${extra || ""}>${D.rect(-8, -27, 16, 27, "url(#baWax)", { r: 2, s: "#6b5a38", sw: 1.5 })}<path d="M 0 -27 L 0 -31" stroke="#40382e" stroke-width="2"/>${A.flame(0, -28, t, 0.37)}</g>`;
    },
    /** 用橘色虛線圈提示「這個可以拖」 */
    ring: (x, y, r, t) => D.circle(x, y, r + 2 * Math.sin((t || 0) * 4), "none", { s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' }),
    /** 看不見的觸控範圍，手指比較好抓 */
    hit: (x, y, w, h) => D.rect(x, y, w, h, "rgba(0,0,0,.001)"),
  };

  SH.BenchArt = A;
})(window);
