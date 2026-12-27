/**
 * phys-art.js｜九上看圖動手版的共用圖：人、小車、圖裡的選項鈕、把名牌貼到正確位置的步驟（座標系 520x440）
 */
(function (global) {
  const SH = global.ScienceHouse;
  const { H, D } = SH.G8Lab;
  const A = SH.BenchArt;
  const C = A.C;
  const n1 = D.n1;

  const P = {
    /** 站著的人：腳底中央在 x, y，高約 104k；o.push 手往前伸，o.walk 走路相位，o.flip 面向左 */
    man(x, y, k, o) {
      const p = Object.assign({ push: false, walk: 0, flip: false, col: "#4fa8d8" }, o);
      const w = Math.sin(p.walk) * 13;
      const arm = p.push ? "M 2 -66 L 36 -68" : `M 0 -66 L ${n1(-w * 0.8)} -40`;
      return `<g transform="translate(${n1(x)} ${n1(y)}) scale(${p.flip ? -k : k} ${k})"><path d="M 0 -36 L ${n1(w)} -4 M 0 -36 L ${n1(-w)} -4" stroke="#33424d" stroke-width="11" stroke-linecap="round"/><rect x="-13" y="-76" width="26" height="44" rx="9" fill="${p.col}" stroke="${C.ink}" stroke-width="3"/><path d="${arm}" stroke="#f6c9a0" stroke-width="9" stroke-linecap="round"/><circle cx="2" cy="-90" r="15" fill="#f6c9a0" stroke="${C.ink}" stroke-width="3"/><path d="M -13 -90 Q -12 -107 4 -106 Q 16 -104 16 -95 Q 4 -98 -2 -92 Z" fill="#33424d"/><circle cx="9" cy="-89" r="2.2" fill="${C.ink}"/></g>`;
    },
    /** 小車：車身下緣中央在 x, y */
    cart: (x, y, label, col, w) => { const b = (w || 84) / 2; return D.rect(x - b, y - 46, b * 2, 34, col || C.orange, { r: 8, s: C.ink, sw: 4 }) + [-1, 1].map((d) => D.circle(x + d * (b - 18), y - 9, 10, "#33424d", { s: "#dcebf5", sw: 3 })).join("") + (label ? A.text(x, y - 20, label, { size: 24, fill: C.ink }) : ""); },
    /** 圖裡的一排選項鈕：items 是 [值, 名稱]，cur 目前的值，done 已經試過的 */
    chips(act, items, cur, done, y, o) {
      const p = Object.assign({ h: 62, size: 26, x: 6, w: 508 }, o);
      const w = (p.w - (items.length - 1) * 8) / items.length;
      return items.map(([v, name], i) => {
        const x = p.x + i * (w + 8);
        const on = String(cur) === String(v);
        return `<g data-act="${act}" data-v="${v}">${D.rect(x, y, w, p.h, on ? C.orange : "#123142", { r: 16, s: on ? "#fff" : done && done[v] ? C.teal : "#8aa3b0", sw: 4 })}${A.text(x + w / 2, y + p.h / 2 + p.size * 0.36, name, { size: p.size, fill: on ? C.ink : done && done[v] ? C.teal : "#fff" })}</g>`;
      }).join("");
    },
    /** 燈泡：中心在 x, y；on 是亮度 0~1，off 表示被拿掉 */
    bulb: (x, y, on, name, off) => (off ? D.rect(x - 22, y + 4, 44, 12, "#33424d", { r: 4, s: "#dcebf5", sw: 2.5 }) + A.text(x, y - 12, "拿掉", { size: 24, fill: C.orange }) : (on ? D.circle(x, y - 14, 34 + on * 26, "#ffe45c", { extra: `opacity="${n1(0.12 + on * 0.33)}"` }) : "") + D.circle(x, y - 14, 30, on ? "#fff3a8" : "#7d929e", { s: C.ink, sw: 4 }) + D.path(`M ${x - 10} ${y + 12} L ${x - 7} ${y - 12} L ${x} ${y - 4} L ${x + 7} ${y - 12} L ${x + 10} ${y + 12}`, on ? C.orange : "#4a5a64", 3.5) + D.rect(x - 13, y + 14, 26, 15, "url(#baSteel)", { r: 3, s: C.ink, sw: 3 }) + (name ? A.text(x, y - 52, name, { size: 24, fill: C.soft }) : "")),
    /** 一顆電池：中心在 x, y，寬 74；右邊是正極 */
    cell: (x, y, w) => { const b = (w || 74) / 2; return D.rect(x - b, y - 17, b * 2 - 7, 34, "#33424d", { r: 5, s: C.ink, sw: 3.5 }) + D.rect(x + b * 0.3, y - 17, b * 0.7 - 7, 34, C.orange, { r: 5, s: C.ink, sw: 3.5 }) + D.rect(x + b - 7, y - 8, 7, 16, "#dcebf5", { s: C.ink, sw: 2.5 }) + A.text(x - b * 0.32, y + 8, "1.5V", { size: 21 }); },
    /** 電表：中心在 x, y */
    meter: (x, y, val, name, col) => D.circle(x, y, 43, C.paper, { s: col || C.teal, sw: 6 }) + A.text(x, y + 4, val, { size: 27, fill: C.ink }) + A.text(x, y + 29, name, { size: 21, fill: "#485662" }),
    /** 電線；run 大於 0 時有流動的亮點，數字越大越快 */
    wire: (d, run, t) => D.path(d, "#dcebf5", 6, { extra: 'stroke-linejoin="round"' }) + (run ? D.path(d, "#ffd84a", 6, { extra: `stroke-linejoin="round" stroke-dasharray="3 25" stroke-linecap="round" stroke-dashoffset="${n1(-((t || 0) * run * 60) % 28)}"` }) : ""),
    /** 直條：底部在 y，v 是 0~1 */
    bar: (x, y, w, h, v, col, name) => D.rect(x, y - h, w, h, "rgba(255,255,255,.08)", { r: 6 }) + D.rect(x, y - Math.max(2, h * v), w, Math.max(2, h * v), col, { r: 6 }) + A.text(x + w / 2, y + 27, name, { size: 23, fill: C.soft }),

    /* ----- 把名牌拖到正確的位置 -----
     * cfg: { tags: [[k, 名字]], zones: [{ k, r: [x,y,w,h], at: [x,y], name: 面板上的名字, why }], y: 名牌的高度 }
     * state 裡放 key: P.newMatch(cfg)，acts 裡展開 P.matchActs(key, cfg) */
    newMatch: (cfg) => ({ ok: {}, sel: cfg.tags[0][0], tip: "" }),
    matchActs(key, cfg) {
      return {
        [`${key}Sel`](s, k) { s[key].sel = k; },
        [`${key}Put`](s, i) { const m = s[key]; P.put(s, key, cfg, m.sel, i); const n = cfg.tags.find(([k]) => !m.ok[k]); if (m.ok[m.sel] && n) m.sel = n[0]; },
      };
    },
    put(s, key, cfg, k, i) {
      const z = cfg.zones[i];
      const m = s[key];
      if (z.k === k) { m.ok[k] = true; m.tip = `<b>對了！</b>${z.yes || z.why}`; } else if (!m.ok[z.k]) m.tip = `<b>再看看。</b>${z.why}`;
    },
    match(key, cfg, o) {
      const n = cfg.tags.length;
      const w = (508 - (n - 1) * 10) / n;
      const y = cfg.y || 398;
      const size = cfg.size || 27;
      const home = cfg.tags.map((_, i) => [6 + w / 2 + i * (w + 10), y]);
      const all = (s) => cfg.tags.every(([k]) => s[key].ok[k]);
      const drags = {};
      cfg.tags.forEach(([k], i) => { drags[key + i] = A.drop(key + i, home[i], cfg.zones.map((z) => z.r), (s, z) => { if (z !== undefined) P.put(s, key, cfg, k, z); }); });
      return Object.assign({
        hand: (s) => { const i = cfg.tags.findIndex(([k]) => !s[key].ok[k]); if (i < 0) return [600, 600, 0, 0]; const z = cfg.zones.find((q) => q.k === cfg.tags[i][0]); return Object.keys(s[key].ok).length ? [600, 600, 0, 0] : [home[i][0], y + 8, (z.r[0] + z.r[2] / 2 - home[i][0]) * 0.5, -70]; },
        tasks: (s) => [[`${o.task || "貼好名牌"}（${Object.keys(s[key].ok).length}/${n}）`, all(s)]],
        panel: (s) => H.desc("先選名牌，再選它要貼在哪裡。") + `<div class="kit-three">${cfg.tags.map(([k, name]) => H.btn(name, `${key}Sel`, k, { active: s[key].sel === k, disabled: Boolean(s[key].ok[k]) })).join("")}</div><div class="kit-three">${cfg.zones.map((z, i) => H.btn(z.name, `${key}Put`, i, { disabled: Boolean(s[key].ok[z.k]) })).join("")}</div>`,
      }, o, {
        say: (s) => (all(s) ? o.done : s[key].tip || o.first || "把<b>名牌</b>拖到對的地方"),
        svg: (s) => o.draw(s) + cfg.zones.map((z) => (s[key].ok[z.k] ? A.tag(z.at[0], z.at[1], cfg.tags.find(([k]) => k === z.k)[1], "teal", { size }) : "")).join("") + cfg.tags.map(([k, name], i) => (s[key].ok[k] ? "" : A.item(s, key + i, home[i], [w - 16, 44], (x, py) => D.rect(x - w / 2 + 6, py - 24, w - 12, 48, C.paper, { r: 12, s: C.ink, sw: 3 }) + A.text(x, py + size * 0.36, name, { size, fill: C.ink }), true))).join(""),
        drags,
      });
    },
  };

  SH.PhysArt = P;
})(window);
