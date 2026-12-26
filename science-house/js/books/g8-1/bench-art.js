/**
 * bench-art.js｜看圖動手版（show: true）的大圖元件，座標系 520x440
 * 固定規則：一張圖只用青綠和橘兩個重點色，其他東西保持灰白；橘色一定是「現在要看的地方」。
 * 所有函式都回傳 SVG 字串；每張圖最前面要先放一次 A.defs。
 */
(function (global) {
  const SH = global.ScienceHouse;
  const { D, H } = SH.G8Lab;
  const n1 = D.n1;
  const C = { teal: "#5fe0c0", orange: "#ff9d4d", ink: "#0d2230", paper: "#fff6e4", soft: "#a9c8d6", line: "#dcebf5" };

  const grad = (id, stops, dir) => `<linearGradient id="${id}" ${dir || 'x1="0" y1="0" x2="0" y2="1"'}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;
  const side = 'x1="0" y1="0" x2="1" y2="0"';
  const ball = (id, a, b, c) => `<radialGradient id="${id}" cx=".34" cy=".28" r=".8"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
  const defs = "<defs>" +
    grad("baWater", [[0, "#8fdcff"], [0.25, "#4db9ee"], [1, "#1c79b8"]]) +
    grad("baGly", [[0, "#ffe2a6"], [0.3, "#f7be5c"], [1, "#c98420"]]) +
    grad("baHot", [[0, "#ffc3ab"], [0.25, "#ff9a78"], [1, "#cf5a3c"]]) +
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
    text: (x, y, str, o) => D.text(x, y, str, Object.assign({ size: 24, fill: C.paper }, o)),
    /** 膠囊標籤：kind = teal / orange / 不填（深色） */
    tag(x, y, str, kind, o) {
      const p = Object.assign({ size: 24, w: 0 }, o);
      // 中文約一個字寬，英數約 0.6 個字寬
      const len = Array.from(str).reduce((k, ch) => k + (ch.charCodeAt(0) > 255 ? 1 : 0.6), 0);
      const w = p.w || len * p.size + 26;
      const h = p.size + 16;
      const fill = kind ? C[kind] : "#0d2230";
      return D.rect(x - w / 2, y - h / 2, w, h, fill, { r: h / 2, s: kind ? "none" : "#3e6577", sw: 1.5 }) + D.text(x, y + p.size * 0.36, str, { size: p.size, fill: kind ? C.ink : C.paper });
    },
    table: (y) => D.rect(14, y, 492, 14, "url(#baWood)", { r: 7 }) + D.rect(20, y + 14, 480, 5, "rgba(0,0,0,.25)", { r: 3 }),
    /** 直筒玻璃容器裡的水（含水面橢圓）：x、w 為內側，yTop 水面，yBot 杯底；kind 可填 gly、hot 或任何顏色 */
    water(x, w, yTop, yBot, kind) {
      const [f, top] = { gly: ["url(#baGly)", "#ffeec8"], hot: ["url(#baHot)", "#ffe0d3"] }[kind] || (kind ? [kind, "rgba(255,255,255,.45)"] : ["url(#baWater)", "#bdeaff"]);
      if (yBot - yTop < 4) return "";
      const ry = Math.min(7, w * 0.05);
      return `<path d="M ${n1(x)} ${n1(yTop)} L ${n1(x)} ${n1(yBot - 8)} Q ${n1(x)} ${n1(yBot)} ${n1(x + 8)} ${n1(yBot)} L ${n1(x + w - 8)} ${n1(yBot)} Q ${n1(x + w)} ${n1(yBot)} ${n1(x + w)} ${n1(yBot - 8)} L ${n1(x + w)} ${n1(yTop)} Z" fill="${f}" opacity=".88"/><ellipse cx="${n1(x + w / 2)}" cy="${n1(yTop)}" rx="${n1(w / 2)}" ry="${n1(ry)}" fill="${top}"/>`;
    },
    /** 玻璃外殼：畫在水和物體的前面 */
    glass(x, w, y, yBot) {
      return `<g pointer-events="none"><path d="M ${n1(x - 8)} ${n1(y - 4)} Q ${n1(x)} ${n1(y)} ${n1(x)} ${n1(y + 10)} L ${n1(x)} ${n1(yBot - 8)} Q ${n1(x)} ${n1(yBot + 3)} ${n1(x + 10)} ${n1(yBot + 3)} L ${n1(x + w - 10)} ${n1(yBot + 3)} Q ${n1(x + w)} ${n1(yBot + 3)} ${n1(x + w)} ${n1(yBot - 8)} L ${n1(x + w)} ${n1(y + 10)} Q ${n1(x + w)} ${n1(y)} ${n1(x + w + 8)} ${n1(y - 4)}" fill="url(#baGlass)" stroke="${C.line}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` + D.rect(x + 9, y + 18, 5, Math.max(0, yBot - y - 44), "#fff", { r: 3, extra: 'opacity=".45"' }) + "</g>";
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
    /** 溫度計：y 為頂端，h 為管長，v 為讀數，max 為滿刻度 */
    thermo(x, y, h, v, max) {
      const len = 8 + (h - 14) * Math.max(0, Math.min(1, v / (max || 100)));
      return D.rect(x - 9, y, 18, h, "#f7fcff", { r: 9, s: C.ink, sw: 2.5 }) + D.rect(x - 4, y + h - len, 8, len + 6, "#f0452f", { r: 3 }) + D.circle(x, y + h + 4, 13, "#f0452f", { s: C.ink, sw: 2.5 });
    },
    /** 電子天平：x 為中心，y 為底部，秤盤在 y - 78 */
    scale: (x, y, str) => D.rect(x - 96, y - 62, 192, 62, "url(#baSteel)", { r: 14 }) + D.rect(x - 82, y - 78, 164, 14, "#dbe6ec", { r: 6, s: "#6d828e" }) + D.rect(x - 66, y - 52, 132, 42, "#0d2230", { r: 8 }) + A.text(x, y - 21, str, { size: 28, fill: C.teal }),
    /** 三腳架：架面在 y，腳到 bot */
    stand: (x, y, w, bot) => D.line(x - w / 2, y, x + w / 2, y, "#8aa3b0", 7) + D.line(x - w / 2 + 14, y + 4, x - w / 2 + 2, bot, "#8aa3b0", 7) + D.line(x + w / 2 - 14, y + 4, x + w / 2 - 2, bot, "#8aa3b0", 7),
    /** 有標籤的藥瓶：x、y 為中心，寬 116 高 74 */
    jar: (x, y, str, color) => D.rect(x - 40, y - 37, 80, 14, "url(#baSteel)", { r: 5, s: C.ink, sw: 2.5 }) + D.rect(x - 58, y - 25, 116, 62, color || "#5a8fb0", { r: 12, s: C.ink, sw: 3 }) + D.rect(x - 52, y - 11, 104, 34, C.paper, { r: 5 }) + A.text(x, y + 14, str, { size: Math.min(24, 98 / Array.from(str).reduce((k, c) => k + (c.charCodeAt(0) > 255 ? 1 : 0.6), 0)), fill: C.ink }),
    /** 點著的火柴：火焰在左上，x、y 為中心 */
    match: (x, y, t) => D.line(x - 14, y - 6, x + 34, y + 30, "#d9a565", 7) + A.flame(x - 18, y + 2, t, 0.72),
    /** 往上飄的熱氣 */
    steam: (x, y, t) => [0, 1, 2].map((i) => { const p = ((t || 0) * 0.5 + i * 0.34) % 1; const v = y - p * 70; return D.path(`M ${n1(x - 26 + i * 26)} ${n1(v)} q 11 -11 0 -22 q -11 -11 0 -22`, "#fff", 4, { extra: `opacity="${n1(0.8 * (1 - p))}"` }); }).join(""),
    /** 水裡往上冒的氣泡：x~x+w，從 bot 升到 top */
    bubbles: (x, w, top, bot, t, n) => Array.from({ length: n }, (_, i) => { const p = ((t || 0) * (0.35 + D.rnd(i, 4) * 0.4) + D.rnd(i, 5)) % 1; return D.circle(x + D.rnd(i, 6) * w, bot - p * (bot - top), 3 + p * 4, "none", { s: "#fff", sw: 2 }); }).join(""),
    /** 眼睛 */
    eye: (x, y, col) => `<path d="M ${n1(x - 40)} ${n1(y)} Q ${n1(x)} ${n1(y - 36)} ${n1(x + 40)} ${n1(y)} Q ${n1(x)} ${n1(y + 36)} ${n1(x - 40)} ${n1(y)} Z" fill="#fff" stroke="${C.ink}" stroke-width="4"/>${D.circle(x - 6, y, 15, col || C.teal, { s: C.ink, sw: 3 })}${D.circle(x - 8, y, 7, C.ink)}${D.circle(x - 12, y - 5, 3, "#fff")}`,
    /** 關係圖：參數和 D.plot 相同，字比較大 */
    chart(o) {
      const p = Object.assign({ x: 62, y: 44, w: 400, h: 320, x0: 0, y0: 0 }, o);
      const X = (v) => p.x + ((v - p.x0) / (p.xmax - p.x0)) * p.w;
      const Y = (v) => p.y + p.h - ((v - p.y0) / (p.ymax - p.y0)) * p.h;
      let g = D.rect(p.x, p.y, p.w, p.h, "rgba(255,255,255,.05)", { r: 0 });
      p.xt.forEach((v) => { g += D.line(X(v), p.y, X(v), p.y + p.h, "rgba(255,255,255,.14)", 1.5) + A.text(X(v), p.y + p.h + 25, v, { size: 21, fill: C.soft }); });
      p.yt.forEach((v) => { g += D.line(p.x, Y(v), p.x + p.w, Y(v), "rgba(255,255,255,.14)", 1.5) + A.text(p.x - 9, Y(v) + 7, v, { size: 21, a: "end", fill: C.soft }); });
      g += D.path(`M ${p.x} ${p.y} L ${p.x} ${p.y + p.h} L ${p.x + p.w} ${p.y + p.h}`, C.line, 3);
      g += A.text(p.x + p.w, p.y + p.h + 52, p.xl, { size: 21, a: "end", fill: C.soft }) + A.text(Math.max(8, p.x - 50), p.y - 14, p.yl, { size: 21, a: "start", fill: C.soft });
      p.series.forEach((sr) => {
        if (sr.line !== false && sr.pts.length > 1) g += D.path("M " + sr.pts.map(([a, b]) => `${n1(X(a))} ${n1(Y(b))}`).join(" L "), sr.color, 5, { extra: sr.dash ? 'stroke-dasharray="9 8"' : "" });
        if (sr.dots) sr.pts.forEach(([a, b]) => { g += D.circle(X(a), Y(b), 9, sr.color, { s: "#fff", sw: 3 }); });
      });
      return g;
    },
    /* ----- 把東西拖到目標（點一下也算放過去） -----
     * drags: { 名稱: A.drop(名稱, 原位, [x, y, w, h] 目標範圍, (s) => {...}) }
     * 目標不只一個就給一組範圍，fn 會收到 (s, 第幾個)
     * 圖裡用 A.item(s, 名稱, 原位, [寬, 高], (x, y) => SVG) 畫，拖的時候會跟著手指 */
    drop(name, home, zone, fn) {
      const val = (v, s) => (typeof v === "function" ? v(s) : v);
      return {
        start(s, x, y) { const [hx, hy] = val(home, s); s.mv = { n: name, x: hx, y: hy, dx: hx - x, dy: hy - y, x0: x, y0: y, go: false }; },
        move(s, x, y) {
          const m = s.mv;
          if (!m || (!m.go && Math.hypot(x - m.x0, y - m.y0) < 6)) return;
          m.go = true;
          m.x = Math.max(10, Math.min(510, x + m.dx));
          m.y = Math.max(10, Math.min(430, y + m.dy));
        },
        end(s) {
          const m = s.mv;
          s.mv = null;
          if (!m) return;
          const z = val(zone, s);
          const inZone = ([zx, zy, zw, zh]) => m.x >= zx && m.x <= zx + zw && m.y >= zy && m.y <= zy + zh;
          if (Array.isArray(z[0])) { const i = z.findIndex(inZone); if (m.go && i >= 0) fn(s, i); } else if (!m.go || inZone(z)) fn(s);
        },
      };
    },
    held: (s, name) => Boolean(s.mv && s.mv.n === name),
    item(s, name, home, size, draw, noRing) {
      const [x, y] = A.held(s, name) ? [s.mv.x, s.mv.y] : home;
      return `<g data-drag="${name}">${A.hit(x - size[0] / 2 - 8, y - size[1] / 2 - 8, size[0] + 16, size[1] + 16)}${draw(x, y)}${noRing || A.held(s, name) ? "" : D.rect(x - size[0] / 2 - 8, y - size[1] / 2 - 8, size[0] + 16, size[1] + 16, "none", { r: 16, s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' })}</g>`;
    },
    /** 分類卡片步驟：把卡片拖進箱子；key、cfg 和 sorters 相同 */
    sortStep(key, cfg, o) {
      const G = cfg.groups;
      const W = (508 - (G.length - 1) * 8) / G.length;
      const BH = o.bin || 286;
      const size = G.length > 3 ? 23 : 22;
      const lh = o.lh || 31;
      const home = [260, BH + 76];
      const total = cfg.items.length;
      const st = (s) => s[`sort_${key}`];
      const count = (s) => Object.keys(st(s).done).length;
      return Object.assign({
        say: (s) => { const q = st(s); return !q.last ? o.first || "把卡片<b>拖到</b>對的箱子" : q.queue.length ? (q.ok ? `<b>對了！</b>${q.last.why}` : `<b>不是這一類。</b>${q.last.why}`) : o.done || "全部<b>分好了</b>"; },
        svg: (s) => {
          let g = A.defs;
          G.forEach(([k, n], c) => {
            const x = 6 + c * (W + 8);
            const over = s.mv && s.mv.go && s.mv.y < BH + 20 && s.mv.x >= x && s.mv.x < x + W + 8;
            g += `<g data-act="sort" data-k="${key}" data-v="${k}">${D.rect(x, 8, W, BH, over ? "rgba(255,157,77,.28)" : "rgba(255,255,255,.08)", { r: 16, s: over ? C.orange : C.teal, sw: 3 })}${D.rect(x, 8, W, 44, C.teal, { r: 14 })}${A.text(x + W / 2, 39, n, { size: G.length > 3 ? 23 : 26, fill: C.ink })}</g>`;
            cfg.items.map((it, i) => [it, i]).filter(([it, i]) => it.g === k && st(s).done[i]).forEach(([it], r) => { g += A.text(x + W / 2, 80 + r * lh, it.name, { size }); });
          });
          const cur = st(s).queue.length ? cfg.items[st(s).queue[0]] : null;
          if (!cur) return g + A.tag(home[0], home[1], `${total} 張都分好了`, "teal", { size: 28 });
          const w = Math.max(150, Array.from(cur.name).length * 27 + 40);
          const note = cur.note ? 34 : 0;
          const ww = Math.min(490, cur.note ? Math.max(w, Array.from(cur.note).length * 23 + 36) : w);
          return g + A.text(506, BH + 34, `${count(s) + 1}/${total}`, { a: "end", size: 21, fill: C.soft }) + A.item(s, "card", home, [ww, 64 + note], (x, y) => D.rect(x - ww / 2, y - 32 - note / 2, ww, 64 + note, C.paper, { r: 14, s: "#fff", sw: 4 }) + A.text(x, y + 10 - note / 2, cur.name, { size: 28, fill: C.ink }) + (cur.note ? A.text(x, y + 30, cur.note, { size: 21, fill: "#7a4a1e" }) : ""));
        },
        hand: () => [home[0] + 40, home[1] + 10, -120, -150],
        drags: { card: Object.assign(A.drop("card", home, [0, 0, 0, 0], () => {}), {
          end(s) {
            const m = s.mv;
            s.mv = null;
            if (m && m.go && m.y < BH + 20) H.sortTo(s, key, cfg, G[Math.max(0, Math.min(G.length - 1, Math.floor((m.x - 6) / (W + 8))))][0]);
          },
        }) },
        tasks: (s) => [[`分好 ${total} 張卡片（${count(s)}/${total}）`, H.sorted(s, key)]],
        panel: (s) => H.sorted(s, key) ? "" : `<div class="tool-btn-grid kit-gap">${G.map(([k, n]) => H.btn(n, "sort", k, { k: key })).join("")}</div>`,
      }, o);
    },
    /** 看不見的觸控範圍，手指比較好抓 */
    hit: (x, y, w, h) => D.rect(x, y, w, h, "rgba(0,0,0,.001)"),
  };

  SH.BenchArt = A;
})(window);
