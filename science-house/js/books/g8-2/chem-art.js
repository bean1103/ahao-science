/**
 * chem-art.js｜八下看圖動手版的共用圖：試管、試紙、夾鏈袋、原子、指示劑顏色（座標系 520x440，規則同 bench-art.js）
 */
(function (global) {
  const SH = global.ScienceHouse;
  const { H, D } = SH.G8Lab;
  const A = SH.BenchArt;
  const C = A.C;
  const n1 = D.n1;
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const PH = [[0, "#d8262c"], [2, "#e8492f"], [3, "#f0762c"], [4, "#f39a2e"], [5, "#f2bf33"], [6, "#dcd63c"], [7, "#58b45a"], [8, "#2fa58e"], [9, "#2b8dbb"], [10, "#2f6fd0"], [11, "#3f55c8"], [12, "#5a45bd"], [14, "#7d2fa6"]];
  const ATOM = { H: ["#f4f8fa", 17], O: ["#ff7a6b", 25], C: ["#7f929e", 26], N: ["#6f9dff", 25], Mg: ["#ffd45e", 27], Cu: ["#e08a52", 27], Fe: ["#b9a08c", 27], Na: ["#c9a6ff", 26], Cl: ["#8fe08a", 27], Ca: ["#ffd45e", 28] };

  const K = {
    /** 兩個 #rrggbb 顏色之間，k 是 0~1 */
    mix(a, b, k) { const p = hex(a); const q = hex(b); const t = Math.max(0, Math.min(1, k)); return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join("")}`; },
    /** 廣用指示劑在這個 pH 的顏色 */
    ph(v) { const i = Math.max(1, PH.findIndex(([p]) => p >= v)); const [a, b] = [PH[i - 1], PH[i] || PH[PH.length - 1]]; return K.mix(a[1], b[1], (v - a[0]) / (b[0] - a[0] || 1)); },
    /** 圖裡的一排選項鈕：items 是 [值, 名稱]，cur 目前的值，done 已經試過的 */
    chips(act, items, cur, done, y, o) {
      const p = Object.assign({ h: 54, size: 25, x: 6, w: 508 }, o);
      const w = (p.w - (items.length - 1) * 8) / items.length;
      return items.map(([v, name], i) => {
        const x = p.x + i * (w + 8);
        const on = String(cur) === String(v);
        return `<g data-act="${act}" data-v="${v}">${D.rect(x, y, w, p.h, on ? C.orange : "#123142", { r: 14, s: on ? "#fff" : done && done[v] ? C.teal : "#8aa3b0", sw: 3.5 })}${A.text(x + w / 2, y + p.h / 2 + p.size * 0.36, name, { size: p.size, fill: on ? C.ink : done && done[v] ? C.teal : "#fff" })}</g>`;
      }).join("");
    },
    /** 圖裡的大按鈕：中心在 x, y */
    btn: (act, x, y, w, label, off, v) => `<g data-act="${act}"${v === undefined ? "" : ` data-v="${v}"`}>${D.rect(x - w / 2, y - 27, w, 54, off ? "#3a4d5a" : C.orange, { r: 17, s: "#fff", sw: 3.5 })}${A.text(x, y + 10, label, { size: 27, fill: off ? C.soft : C.ink })}</g>`,
    /** 試管：x 中心、y 管口；o.lv 液面高度比例、o.liq 液體顏色、o.top 上層 [顏色, 比例]、o.sed 沉澱 [顏色, 高度] */
    tube(x, y, o) {
      const p = Object.assign({ w: 52, h: 190, lv: 0.55, liq: "rgba(150,215,240,.7)", name: "" }, o);
      const r = p.w / 2;
      const b = y + p.h;
      const body = (top) => `M ${n1(x - r)} ${n1(top)} L ${n1(x - r)} ${n1(b - r)} A ${r} ${r} 0 0 0 ${n1(x + r)} ${n1(b - r)} L ${n1(x + r)} ${n1(top)} Z`;
      const ly = b - p.h * p.lv;
      let g = p.lv > 0 ? D.path(body(Math.min(b - r, ly)), "none", 0, { fill: p.liq }) : "";
      if (p.top) g += D.rect(x - r, ly - p.h * p.top[1], p.w, p.h * p.top[1], p.top[0], { r: 0 });
      if (p.sed) g += `<clipPath id="sd${Math.round(x)}"><path d="${body(y)}"/></clipPath><g clip-path="url(#sd${Math.round(x)})">${D.rect(x - r, b - p.sed[1], p.w, p.sed[1], p.sed[0], { r: 4 })}</g>`;
      g += D.path(`M ${n1(x - r - 5)} ${n1(y)} L ${n1(x - r)} ${n1(y + 4)} L ${n1(x - r)} ${n1(b - r)} A ${r} ${r} 0 0 0 ${n1(x + r)} ${n1(b - r)} L ${n1(x + r)} ${n1(y + 4)} L ${n1(x + r + 5)} ${n1(y)}`, C.line, 4, { fill: "url(#baGlass)", extra: 'pointer-events="none"' });
      return g + (p.name ? A.text(x, b + 32, p.name, { size: 24, fill: C.soft }) : "");
    },
    /** 燒杯＋液體：x 中心、yb 杯底 */
    beaker(x, yb, w, h, liq, lv) { const l = lv === undefined ? 0.6 : lv; return (l > 0 ? A.water(x - w / 2, w, yb - h * l, yb, liq) : "") + A.glass(x - w / 2, w, yb - h, yb); },
    /** 廣口瓶（瓶口朝上）：x 中心、y 瓶口、h 高 */
    bottle: (x, y, w, h, fill) => D.path(`M ${x - w * 0.34} ${y} L ${x - w * 0.34} ${y + 14} Q ${x - w / 2} ${y + 22} ${x - w / 2} ${y + 40} L ${x - w / 2} ${y + h - 10} Q ${x - w / 2} ${y + h} ${x - w / 2 + 10} ${y + h} L ${x + w / 2 - 10} ${y + h} Q ${x + w / 2} ${y + h} ${x + w / 2} ${y + h - 10} L ${x + w / 2} ${y + 40} Q ${x + w / 2} ${y + 22} ${x + w * 0.34} ${y + 14} L ${x + w * 0.34} ${y}`, C.line, 4.5, { fill: fill || "rgba(255,255,255,.08)" }),
    /** 試紙：上緣中央在 x, y；tip 是沾到液體那一段的顏色 */
    strip: (x, y, col, tip, o) => { const p = Object.assign({ w: 30, h: 96, k: 0.45 }, o); return D.rect(x - p.w / 2, y, p.w, p.h, col, { r: 4, s: C.ink, sw: 3 }) + (tip ? D.rect(x - p.w / 2 + 1.5, y + p.h * (1 - p.k), p.w - 3, p.h * p.k - 1.5, tip, { r: 3 }) : ""); },
    /** 滴管：尖端在 x, y */
    dropper: (x, y, col) => D.path(`M ${x - 3} ${y} L ${x - 9} ${y - 22} L ${x - 9} ${y - 66} L ${x + 9} ${y - 66} L ${x + 9} ${y - 22} L ${x + 3} ${y} Z`, C.line, 3, { fill: col || "rgba(150,215,240,.8)" }) + D.path(`M ${x - 14} ${y - 66} L ${x + 14} ${y - 66} Q ${x + 17} ${y - 106} ${x} ${y - 108} Q ${x - 17} ${y - 106} ${x - 14} ${y - 66} Z`, C.ink, 3, { fill: "#d8604a" }),
    drop: (x, y, col, k) => `<path transform="translate(${n1(x)} ${n1(y)}) scale(${k || 1})" d="M 0 -15 Q -13 3 0 11 Q 13 3 0 -15 Z" fill="${col || "#6fcbff"}" stroke="${C.ink}" stroke-width="2"/>`,
    /** 夾鏈袋：x 中心、y 上緣；puff 鼓起來的程度 0~1 */
    bag(x, y, w, h, fill, puff, open) { const b = (puff || 0) * 20; const r = w / 2; return D.path(`M ${x - r} ${y + 14} Q ${n1(x - r - b)} ${y + h / 2} ${x - r + 6} ${y + h} L ${x + r - 6} ${y + h} Q ${n1(x + r + b)} ${y + h / 2} ${x + r} ${y + 14} Z`, C.line, 3.5, { fill: fill || "rgba(255,255,255,.12)" }) + (open ? D.path(`M ${x - r} ${y + 14} Q ${x} ${y - 14} ${x + r} ${y + 14}`, "#4ea8de", 6) : D.rect(x - r - 2, y + 4, w + 4, 11, "#4ea8de", { r: 4, s: C.ink, sw: 2 })); },
    /** 原子球：sym 是元素符號 */
    atom: (x, y, sym, k) => { const [c, r] = ATOM[sym]; const s = k || 1; return D.circle(x, y, r * s, c, { s: C.ink, sw: 3 }) + A.text(x, y + r * s * 0.34, sym, { size: Math.max(20, r * s * (sym.length > 1 ? 0.95 : 1.05)), fill: C.ink }); },
    /** 分子：list 是 [符號, dx, dy] */
    mol: (x, y, list, k) => { const s = k || 1; return list.map(([a, dx, dy]) => K.atom(x + dx * s, y + dy * s, a, s)).join(""); },
    /** 顆粒堆：x 中心、y 底部 */
    pile: (x, y, w, col, n, r) => Array.from({ length: n === undefined ? 14 : n }, (_, i) => { const row = i % 3; const t = D.rnd(i, 3); return D.circle(x + (t - 0.5) * w * (1 - row * 0.28), y - (r || 6) - row * (r || 6) * 1.2, r || 6, col, { s: "rgba(0,0,0,.35)", sw: 1.5 }); }).join(""),
    /** 往上飄的煙：n 團 */
    smoke: (x, y, t, col, n) => Array.from({ length: n || 5 }, (_, i) => { const p = ((t || 0) * 0.35 + i / (n || 5)) % 1; return D.circle(x + Math.sin(i * 2.3 + p * 4) * 14, y - p * 88, 9 + p * 13, col || "#dfe6ea", { extra: `opacity="${n1(0.75 * (1 - p))}"` }); }).join(""),
    /** 蒸發皿 */
    dish: (x, y, w) => D.path(`M ${x - w / 2} ${y} Q ${x - w / 2 + 8} ${y + 44} ${x} ${y + 46} Q ${x + w / 2 - 8} ${y + 44} ${x + w / 2} ${y} Z`, C.ink, 4, { fill: "url(#baSteel)" }),
    /** 線香：點著的一頭在 x, y */
    stick: (x, y, t, k) => D.line(x + 8, y - 6, x + 74, y - 62, "#d9a565", 7) + (k ? A.flame(x + 4, y + 2, t, k) : D.circle(x + 4, y - 2, 7, C.orange, { s: C.ink, sw: 2 })),
    /** 木塊、砝碼用的方塊字 */
    block: (x, y, w, h, col, str, size) => D.rect(x - w / 2, y - h, w, h, col, { r: 7, s: C.ink, sw: 3.5 }) + (str ? A.text(x, y - h / 2 + (size || 24) * 0.36, str, { size: size || 24, fill: C.ink }) : ""),
    /** 橫放的彈簧秤：左端在 x，長 w */
    hscale(x, y, w, val, name, flip) {
      const [a, b] = flip ? [x + w, x] : [x, x + w];
      const d = flip ? -1 : 1;
      return D.line(a, y, a + d * 16, y, "#b3c4cd", 6) + D.line(b - d * 16, y, b, y, "#b3c4cd", 6) + D.rect(x + 14, y - 25, w - 28, 50, C.paper, { r: 11, s: C.ink, sw: 3.5 }) + A.text(x + w / 2, y + 9, val, { size: 24, fill: C.ink }) + (name ? A.text(x + w / 2, y - 36, name, { size: 25, fill: C.orange }) : "");
    },
    /** 直立的彈簧秤：下端鉤子在 x, y */
    vscale: (x, y, val) => D.line(x, y - 22, x, y, "#b3c4cd", 6) + D.rect(x - 52, y - 72, 104, 52, C.paper, { r: 11, s: C.ink, sw: 3.5 }) + A.text(x, y - 37, val, { size: 26, fill: C.ink }) + D.line(x, y - 96, x, y - 72, "#b3c4cd", 6),
    /** 一隻手（食指往下按），指尖在 x, y */
    finger: (x, y) => D.path(`M ${x - 11} ${y - 8} Q ${x} ${y + 4} ${x + 11} ${y - 8} L ${x + 11} ${y - 44} L ${x + 34} ${y - 50} L ${x + 34} ${y - 86} L ${x - 22} ${y - 86} L ${x - 22} ${y - 50} L ${x - 11} ${y - 44} Z`, C.ink, 3.5, { fill: "#f6c9a0" }),
    /** 直條：底部在 y，v 是 0~1 */
    bar: (x, y, w, h, v, col, name) => D.rect(x, y - h, w, h, "rgba(255,255,255,.08)", { r: 6 }) + D.rect(x, y - Math.max(2, h * v), w, Math.max(2, h * v), col, { r: 6 }) + (name ? A.text(x + w / 2, y + 27, name, { size: 23, fill: C.soft }) : ""),

    /* ----- 一盤器材，拖進目標就用掉 -----
     * list: [{ k, n 名稱, at: [x,y], size: [w,h], art(x,y,s) 不填就畫藥瓶, col 藥瓶顏色, on(s) 什麼時候可以用 }]
     * fn(s, k, 第幾個目標)；面板會出現同樣的按鈕，acts 要放 K.trayActs(...) */
    tray(name, list, zone, fn) {
      const use = (s, k, i) => { const it = list.find((q) => q.k === k); if (!it.on || it.on(s)) fn(s, k, i); };
      const drags = {};
      list.forEach((it) => { drags[name + it.k] = A.drop(name + it.k, it.at, it.zone || zone, (s, i) => use(s, it.k, i)); });
      return {
        drags,
        acts: { [name](s, k) { use(s, String(k)); } },
        draw: (s) => list.filter((it) => !it.on || it.on(s)).map((it) => A.item(s, name + it.k, it.at, it.size || [116, 74], (x, y) => (it.art ? it.art(x, y, s) : A.jar(x, y, it.n, it.col)))).join(""),
        panel: (s) => H.row(...list.map((it) => H.btn(it.n, name, it.k, { disabled: Boolean(it.on && !it.on(s)), kind: it.on && it.on(s) ? "orange" : "" }))),
      };
    },

    /* ----- 把名牌拖到正確的位置 -----
     * cfg: { tags: [[k, 名字]], zones: [{ k, r: [x,y,w,h], at: [x,y], name: 面板上的名字, why }], y: 名牌的高度 }
     * state 裡放 key: K.newMatch(cfg)，acts 裡展開 K.matchActs(key, cfg) */
    newMatch: (cfg) => ({ ok: {}, sel: cfg.tags[0][0], tip: "" }),
    matchActs(key, cfg) {
      return {
        [`${key}Sel`](s, k) { s[key].sel = String(k); },
        [`${key}Put`](s, i) { const m = s[key]; K.put(s, key, cfg, m.sel, i); const n = cfg.tags.find(([k]) => !m.ok[k]); if (m.ok[m.sel] && n) m.sel = n[0]; },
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
      cfg.tags.forEach(([k], i) => { drags[key + i] = A.drop(key + i, home[i], cfg.zones.map((z) => z.r), (s, z) => { if (z !== undefined) K.put(s, key, cfg, k, z); }); });
      return Object.assign({
        hand: () => { const z = cfg.zones.find((q) => q.k === cfg.tags[0][0]); return [home[0][0], y + 8, (z.r[0] + z.r[2] / 2 - home[0][0]) * 0.6, (z.r[1] + z.r[3] / 2 - y) * 0.6]; },
        tasks: (s) => [[`${o.task || "貼好名牌"}（${Object.keys(s[key].ok).length}/${n}）`, all(s)]],
        panel: (s) => H.desc("先選名牌，再選它要貼在哪裡。") + `<div class="kit-three">${cfg.tags.map(([k, name]) => H.btn(name, `${key}Sel`, k, { active: s[key].sel === k, disabled: Boolean(s[key].ok[k]) })).join("")}</div><div class="kit-three">${cfg.zones.map((z, i) => H.btn(z.name, `${key}Put`, i, { disabled: Boolean(s[key].ok[z.k]) })).join("")}</div>`,
      }, o, {
        say: (s) => (all(s) ? o.done : s[key].tip || o.first || "把<b>名牌</b>拖到對的地方"),
        svg: (s) => o.draw(s) + cfg.zones.map((z) => (s[key].ok[z.k] ? A.tag(z.at[0], z.at[1], cfg.tags.find(([k]) => k === z.k)[1], "teal", { size }) : "")).join("") + cfg.tags.map(([k, name], i) => (s[key].ok[k] ? "" : A.item(s, key + i, home[i], [w - 16, 44], (x, py) => D.rect(x - w / 2 + 6, py - 24, w - 12, 48, C.paper, { r: 12, s: C.ink, sw: 3 }) + A.text(x, py + size * 0.36, name, { size, fill: C.ink }), true))).join(""),
        drags,
      });
    },
  };

  SH.ChemArt = K;
})(window);
