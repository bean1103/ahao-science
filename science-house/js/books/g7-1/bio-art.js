/**
 * bio-art.js｜七上看圖動手版的生物元件：顯微鏡、圓形視野、細胞、葉片（座標系 520x440，規則同 bench-art.js）
 */
(function (global) {
  const SH = global.ScienceHouse;
  const { D } = SH.G8Lab;
  const A = SH.BenchArt;
  const C = A.C;
  const n1 = D.n1;

  const B = {
    /** 顯微鏡的圓形視野：dim 0~1 越大越暗，blur 是模糊程度 */
    field(id, x, y, r, inner, o) {
      const p = Object.assign({ dim: 0, blur: 0, bg: "#f3f7ea" }, o);
      return `<clipPath id="${id}"><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}"/></clipPath><filter id="${id}f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${n1(p.blur)}"/></filter>` +
        `<g clip-path="url(#${id})">${D.circle(x, y, r, p.bg)}<g${p.blur > 0.3 ? ` filter="url(#${id}f)"` : ""}>${inner}</g>${p.dim ? D.circle(x, y, r + 1, "#04090d", { extra: `opacity="${n1(p.dim)}"` }) : ""}</g>` + D.circle(x, y, r, "none", { s: C.ink, sw: 9 }) + D.circle(x, y, r + 4, "none", { s: "#8aa3b0", sw: 3 });
    },
    /** 還沒看之前的視野 */
    empty: (x, y, r, str) => D.circle(x, y, r, "#0b1a23", { s: "#8aa3b0", sw: 4 }) + A.text(x, y + 14, str || "？", { size: str ? 26 : 44, fill: C.soft }),
    /** 洋蔥表皮：k 放大倍率，st 有沒有染色 */
    onion(x, y, k, st, n) {
      const [w, h] = [104 * k, 46 * k];
      const m = n || 3;
      let g = "";
      for (let r = -m; r <= m; r += 1) for (let c = -m; c <= m; c += 1) {
        const px = x + c * w + (r % 2) * w * 0.45;
        const py = y + r * h;
        g += D.rect(px - w / 2, py - h / 2, w, h, st ? "rgba(96,158,222,.28)" : "rgba(225,235,226,.5)", { r: 7 * k, s: st ? "#3f6f9e" : "#a9b8b4", sw: 3 * k }) + `<ellipse cx="${n1(px + ((r + c) % 2) * 22 * k)}" cy="${n1(py + 6 * k)}" rx="${n1(11 * k)}" ry="${n1(8 * k)}" fill="#1d3f78" opacity="${st ? 0.95 : 0.07}"/>`;
      }
      return g;
    },
    /** 口腔皮膜細胞 */
    cheek: (x, y, k, st) => [[-70, -56, 12], [44, -66, -24], [-34, 34, 34], [74, 38, -10], [6, 108, 20], [-110, 26, -30]].map(([dx, dy, a]) => `<g transform="translate(${n1(x + dx * k)} ${n1(y + dy * k)}) rotate(${a}) scale(${k})"><path d="M -50 -8 Q -44 -40 -8 -36 Q 30 -46 48 -14 Q 60 16 30 32 Q -4 44 -30 32 Q -60 22 -50 -8 Z" fill="${st ? "rgba(96,158,222,.42)" : "rgba(214,224,222,.4)"}" stroke="${st ? "#3f6f9e" : "#c2cdca"}" stroke-width="2.5"/><circle r="10" fill="#1d3f78" opacity="${st ? 0.95 : 0.06}"/></g>`).join(""),
    /** 葉下表皮：拼圖狀表皮細胞、成對的綠色保衛細胞 */
    leaf(x, y, k) {
      let g = "";
      for (let r = -2; r <= 2; r += 1) for (let c = -2; c <= 2; c += 1) g += `<path transform="translate(${n1(x + (c * 82 + (r % 2) * 34) * k)} ${n1(y + r * 58 * k)}) scale(${k})" d="M -40 -20 Q -22 -36 -6 -24 Q 12 -14 30 -28 Q 48 -20 38 0 Q 30 16 42 28 Q 20 40 2 28 Q -16 20 -34 32 Q -50 18 -38 2 Q -32 -8 -40 -20 Z" fill="rgba(225,238,214,.7)" stroke="#8fa88c" stroke-width="2.5"/>`;
      return g + [[-60, -46, 20], [52, -16, -30], [-26, 52, 60], [76, 76, 5]].map(([dx, dy, a]) => B.stoma(x + dx * k, y + dy * k, k * 0.9, a)).join("");
    },
    /** 一個氣孔：gap 是開口 */
    stoma: (x, y, k, a, gap) => { const o = gap === undefined ? 7 : gap; return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${a || 0}) scale(${k})"><ellipse rx="${n1(o + 3)}" ry="24" fill="#12301f"/>${[-1, 1].map((d) => `<path d="M 0 -32 Q ${d * 30} -26 ${d * 30} 0 Q ${d * 30} 26 0 32 Q ${n1(d * o * 1.7)} 12 ${n1(d * o * 1.7)} 0 Q ${n1(d * o * 1.7)} -12 0 -32 Z" fill="#7ccf72" stroke="#2f6b39" stroke-width="3"/>${[-13, 0, 13].map((v) => D.circle(d * 20, v, 3.4, "#2f8a3c")).join("")}`).join("")}</g>`; },
    /** 顯微鏡的鏡頭：上緣中央在 x, y */
    lens: (x, y, h, col, label) => D.rect(x - 24, y, 48, 18, "url(#baSteel)", { r: 4, s: C.ink, sw: 2.5 }) + D.rect(x - 19, y + 18, 38, h - 18, "#e9f1f5", { r: 5, s: C.ink, sw: 3 }) + D.rect(x - 19, y + h - 26, 38, 11, col) + (label ? A.text(x, y + 46, label, { size: 21, fill: C.ink }) : ""),
    /** 複式顯微鏡（側面），寬 220：lens 目前物鏡 0~2、stage 載物台高度、slide 有沒有玻片、ap 光圈半徑、concave 反光鏡用凹面 */
    scope(ox, o) {
      const p = Object.assign({ lens: 0, stage: 238, slide: false, ap: 10, concave: false }, o);
      const L = [[26, "#e8614f"], [42, "#ffd84a"], [58, "#4ea8de"]];
      const ob = (i, a) => `<g transform="rotate(${a} ${ox + 116} 134)">${D.rect(ox + 105, 142, 22, L[i][0], "#e9f1f5", { r: 4, s: C.ink, sw: 2.5 })}${D.rect(ox + 105, 142 + L[i][0] - 11, 22, 6, L[i][1])}</g>`;
      const s = p.stage;
      return D.path(`M ${ox + 196} 396 L ${ox + 196} 132 Q ${ox + 196} 88 ${ox + 150} 88 L ${ox + 126} 88`, C.ink, 30) + D.path(`M ${ox + 196} 396 L ${ox + 196} 132 Q ${ox + 196} 88 ${ox + 150} 88 L ${ox + 126} 88`, "#8fa7b4", 23) +
        D.rect(ox + 20, 390, 206, 26, "url(#baSteel)", { r: 9, s: C.ink, sw: 3 }) + D.rect(ox + 97, 44, 38, 84, "url(#baSteel)", { s: C.ink, sw: 3 }) + D.rect(ox + 90, 14, 52, 34, "#33424d", { r: 7, s: C.ink, sw: 3 }) +
        ob((p.lens + 1) % 3, 38) + ob((p.lens + 2) % 3, -38) + ob(p.lens, 0) + `<ellipse cx="${ox + 116}" cy="134" rx="42" ry="14" fill="#5f7886" stroke="${C.ink}" stroke-width="3"/>` +
        D.rect(ox + 44, s, 148, 15, "#4a606e", { r: 4, s: C.ink, sw: 3 }) + (p.slide ? D.rect(ox + 76, s - 8, 80, 8, "#d6f3ff", { r: 2, s: C.ink, sw: 2 }) + D.rect(ox + 82, s - 13, 12, 14, "#c9d5dc", { r: 2, s: C.ink, sw: 2 }) : "") +
        D.rect(ox + 84, s + 16, 64, 17, "#2d3b45", { r: 5, s: C.ink, sw: 2.5 }) + D.rect(ox + 116 - p.ap, s + 20, p.ap * 2, 9, "#ffd84a", { r: 3 }) +
        (p.concave ? D.path(`M ${ox + 84} 346 Q ${ox + 116} 376 ${ox + 148} 346`, "#cdefff", 9) : D.line(ox + 84, 356, ox + 148, 356, "#cdefff", 9)) + D.line(ox + 116, 364, ox + 116, 390, "#8fa7b4", 8) +
        D.circle(ox + 196, 262, 24, "#e9f1f5", { s: C.ink, sw: 4 }) + D.circle(ox + 196, 262, 9, "#8fa7b4") + D.circle(ox + 196, 318, 15, "#ffd84a", { s: C.ink, sw: 4 });
    },
    /** 解剖顯微鏡（正面） */
    dissect: () => D.rect(318, 390, 184, 26, "url(#baSteel)", { r: 9, s: C.ink, sw: 3 }) + D.rect(462, 160, 22, 234, "#8fa7b4", { r: 5, s: C.ink, sw: 3 }) + [[-1, 374], [1, 432]].map(([d, x]) => `<g transform="rotate(${d * 10} ${x} 130)">${D.rect(x - 14, 82, 28, 60, "url(#baSteel)", { r: 4, s: C.ink, sw: 3 })}${D.rect(x - 19, 58, 38, 30, "#33424d", { r: 7, s: C.ink, sw: 3 })}</g>`).join("") + D.rect(342, 134, 136, 58, "#5f7886", { r: 14, s: C.ink, sw: 3 }) + D.rect(374, 192, 58, 34, "#e9f1f5", { r: 6, s: C.ink, sw: 3 }) + `<ellipse cx="403" cy="388" rx="48" ry="9" fill="#d9e8f0" stroke="${C.ink}" stroke-width="3"/>`,
    /** 橘色虛線框：下一個要點的地方 */
    aim: (x, y, w, h) => D.rect(x, y, w, h, "none", { r: 14, s: C.orange, sw: 4, extra: 'stroke-dasharray="9 7"' }),
    /** 比大小的格子 */
    sign: (act, v, x, y, val, good) => `<g data-act="${act}" data-v="${v}">${D.rect(x - 30, y - 28, 60, 56, val ? (good ? C.teal : C.orange) : "#0d2230", { r: 14, s: val ? "#fff" : C.orange, sw: 3 })}${A.text(x, y + 11, { "": "？", ">": "＞", "=": "＝", "<": "＜" }[val], { size: 31, fill: val ? C.ink : C.orange })}</g>`,
    next: (v) => { const L = [">", "=", "<"]; return L[(L.indexOf(v) + 1) % 3]; },
    /** 手（手指朝下），指尖在 x, y */
    hand: (x, y, k, flip) => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${flip ? -k : k} ${k})"><path d="M -27 -60 L -27 -118 L 25 -118 L 25 -60 Q 44 -58 44 -34 Q 40 -24 32 -32 L 25 -40 L 25 -10 Q 19 0 13 -10 L 12 -4 Q 5 6 -1 -4 L -2 -2 Q -9 7 -15 -4 L -15 -12 Q -21 -4 -27 -14 Z" fill="#f6c9a0" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/><path d="M 12 -38 L 12 -10 M -1 -38 L -1 -6 M -15 -38 L -15 -12" stroke="#c98d62" stroke-width="2.5"/></g>`,
    /** 可以拖的時間軸：p 是 0~1，end 是右邊的字；搭配 trackDrag */
    track(p, y, end) {
      const kx = 60 + p * 400;
      return D.line(60, y, 460, y, "rgba(255,255,255,.3)", 12) + D.line(60, y, kx, y, C.orange, 12) + `<g data-drag="time">${A.hit(kx - 44, y - 42, 88, 88)}${D.circle(kx, y, 30, C.paper, { s: C.orange, sw: 6 })}${D.line(kx, y, kx, y - 18, C.ink, 5)}${D.line(kx, y, kx + 13, y, C.ink, 5)}</g>` + (p < 0.9 ? A.text(494, y + 8, end, { size: 25, fill: C.soft }) : "");
    },
    trackDrag: (key, max) => ({ move(s, x) { s[key] = Math.max(0, Math.min(max, Math.round(((x - 60) / 400) * max))); if (s[key] >= max) s.full = true; } }),
    /** 滴管：尖端在 x, y + 62 */
    pip: (c) => (x, y) => D.rect(x - 13, y - 66, 26, 44, c, { r: 12, s: C.ink, sw: 4 }) + D.path(`M ${n1(x - 9)} ${n1(y - 24)} L ${n1(x - 9)} ${n1(y + 28)} L ${n1(x)} ${n1(y + 62)} L ${n1(x + 9)} ${n1(y + 28)} L ${n1(x + 9)} ${n1(y - 24)} Z`, C.ink, 3, { fill: c, extra: 'fill-opacity=".45"' }),
  };

  SH.BioArt = B;
})(window);
