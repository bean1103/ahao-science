/**
 * circuit-kit.js｜九上 4-2、4-3 共用：自己組裝串聯和並聯電路（座標系 520x440）
 * 元件先拖到固定的虛線框，再點兩個接點接一條導線。元件位置不變，串聯和並聯只差在導線的接法。
 * 三排固定是：燈泡 1、燈泡 2、電池；接點叫 "0L"、"0R"、"1L"…（第幾排＋左右）。
 * 只要電路真的是串聯（或並聯）就算對，不限定唯一的接法。
 *
 * const K = SH.Circuit({ amp: true });           // amp：每一排多一個安培計
 * state: () => Object.assign(K.state(), {...}),  acts: Object.assign(K.acts, {...}),  onStep: K.onStep
 * steps: [K.build("ser", { name, ask, done }), ...]
 * K.draw(s, "ser", { off, read })                // 組好的電路，給後面量測的步驟用
 */
(function (global) {
  const SH = global.ScienceHouse;
  const { H, D } = SH.G8Lab;
  const A = SH.BenchArt;
  const C = A.C;
  const P = SH.PhysArt;

  const Y = [72, 176, 280];
  const X = { L: 48, R: 472 };
  const RED = "#ff7b6b";
  const TERMS = ["0L", "0R", "1L", "1R", "2L", "2R"];
  const ROW = ["燈泡 1", "燈泡 2", "電池"];
  const NEED = { ser: 3, par: 4 };
  const KIND = { ser: "串聯", par: "並聯" };
  const STD = { ser: [["2L", "0L"], ["0R", "1R"], ["1L", "2R"]], par: [["2L", "1L"], ["1L", "0L"], ["2R", "1R"], ["1R", "0R"]] };
  const pos = (t) => [X[t[1]], Y[+t[0]]];
  const flip = (t) => t[0] + (t[1] === "L" ? "R" : "L");
  const tname = (t) => `${ROW[+t[0]]} ${t[1] === "L" ? "左" : "右"}`;

  /** 接上這條線以後，還有沒有辦法完成；可以就回傳 ""，不行就回傳原因 */
  function check(kind, wires, a, b) {
    if (a[0] === b[0]) return `這樣電流不會經過<b>${ROW[+a[0]]}</b>`;
    if (kind === "ser") {
      if (wires.some((w) => w.includes(a) || w.includes(b))) return "串聯只有一條路，一個接點<b>只接一條線</b>";
      const twin = wires.find((w) => w.every((t) => t[0] === a[0] || t[0] === b[0]));
      return twin ? `這樣<b>${ROW[3 - a[0] - b[0]]}</b>就接不進來了` : "";
    }
    const all = wires.concat([[a, b]]);
    const near = [a];
    for (let i = 0; i < near.length; i += 1) wires.forEach((w) => { if (w.includes(near[i])) w.forEach((t) => { if (!near.includes(t)) near.push(t); }); });
    if (near.includes(b)) return "這兩點<b>已經連在一起</b>了";
    // 並聯：每個元件的兩端，要分別連到電池的兩端
    const side = (t, m) => (t[1] === "L" ? 0 : 1) ^ (t[0] === "2" ? 0 : (m >> +t[0]) & 1);
    if ([0, 1, 2, 3].some((m) => all.every((w) => side(w[0], m) === side(w[1], m)))) return "";
    return "這樣不是並聯，<b>換一個接點</b>試試";
  }

  /** 導線的走法：同一邊直直接，隔一排從外側繞，換邊走兩排中間 */
  function route(a, b, wires) {
    const [p, q] = a[0] < b[0] ? [a, b] : [b, a];
    const [x1, y1] = pos(p);
    const [x2, y2] = pos(q);
    const out = (t) => (t[1] === "L" ? 16 : 504);
    let pts;
    if (p[1] === q[1]) pts = q[0] - p[0] === 1 ? [[x1, y1], [x2, y2]] : [[x1, y1], [out(p), y1 + 22], [out(p), y2 - 22], [x2, y2]];
    else {
      const shift = p[1] === "L" ? -5 : 5;
      const inn = (t) => (t[1] === "L" ? 84 : 436);
      const low = (Y[1] + Y[2]) / 2 + shift;
      const high = (Y[0] + Y[1]) / 2 + shift;
      if (q[0] - p[0] === 1) { const g = p[0] === "0" ? high : low; pts = [[x1, y1], [inn(p), g], [inn(q), g], [x2, y2]]; } else if (wires.some((w) => w.includes("1" + p[1]) && w.some((t) => t === "2" + p[1]))) pts = [[x1, y1], [inn(p), high], [inn(q), high], [out(q), high + 20], [out(q), y2 - 22], [x2, y2]];
      else pts = [[x1, y1], [out(p), y1 + 22], [out(p), low - 20], [inn(p), low], [inn(q), low], [x2, y2]];
    }
    if (p !== a) pts.reverse();
    return "M " + pts.map((v) => v.join(" ")).join(" L ");
  }

  /** 電流方向：從電池右邊（正極）出發，回到左邊。回傳每條線的方向和流過幾份電流，以及燈泡是不是左進右出 */
  function flow(kind, wires) {
    const res = { w: new Map(), left: {} };
    const go = (t, seen, back) => {
      let sum = 0;
      wires.forEach((w) => {
        if (!w.includes(t) || res.w.has(w)) return;
        const o = w[0] === t ? w[1] : w[0];
        res.w.set(w, null);
        let n = 1;
        if (kind === "ser") { if (o[0] !== "2") { res.left[o[0]] = o[1] === "L"; go(flip(o), seen, back); } } else { if (!back) res.left[o[0]] = o[1] === "L"; n = 1 + go(o, seen, back); }
        res.w.set(w, { from: back ? o : t, to: back ? t : o, n });
        sum += n;
      });
      return sum;
    };
    go("2R", {}, false);
    if (kind === "par") go("2L", {}, true);
    return res;
  }

  SH.Circuit = function (cfg) {
    const amp = Boolean(cfg && cfg.amp);
    const bx = amp ? 176 : 260;
    const MX = 344;
    const SLOTS = [];
    Y.forEach((y, r) => {
      SLOTS.push({ id: `p${r}`, k: r < 2 ? "bulb" : "cell", x: bx, y, w: r < 2 ? 104 : 164, h: r < 2 ? 82 : 54, name: ROW[r] });
      if (amp) SLOTS.push({ id: `a${r}`, k: "amp", x: MX, y, w: 96, h: 88, name: "安培計" });
    });
    const KINDS = (amp ? [["bulb", "燈泡", 90], ["amp", "安培計", 236], ["cell", "電池", 410]] : [["bulb", "燈泡", 150], ["cell", "電池", 360]]);
    const HY = 384;
    const pack = (x, y) => P.cell(x - 37, y) + P.cell(x + 37, y);
    const piece = (k, x, y) => (k === "bulb" ? P.bulb(x, y, 0, "") : k === "amp" ? P.meter(x, y, "0", "安培") : pack(x, y));
    const left = (s, k) => SLOTS.filter((z) => z.k === k && !s.put[z.id]);
    const allPut = (s) => SLOTS.every((z) => s.put[z.id]);
    const built = (s, kind) => s.w[kind].length === NEED[kind];

    function place(s, z) {
      s.put[z.id] = true;
      s.tip = "";
      if (allPut(s)) s.touched[s.step] = false; // 換成接線，再提示一次手勢
    }
    function tap(s, kind, t) {
      if (built(s, kind) || !allPut(s)) return;
      if (!s.sel || s.sel === t) { s.sel = s.sel ? "" : t; s.tip = ""; return; }
      const why = check(kind, s.w[kind], s.sel, t);
      if (!why) s.w[kind].push([s.sel, t]);
      s.tip = why;
      s.sel = "";
    }

    /** o.read 三排電流；o.lit 燈泡亮度；o.off 拿掉燈泡 1；o.edit 組裝中；o.tw 燈泡 1 可以點 */
    function draw(s, kind, o) {
      const p = Object.assign({ read: ["", "", ""], lit: 0, off: false, edit: false }, o);
      const wires = p.edit || built(s, kind) ? s.w[kind] : STD[kind];
      const on = wires.length === NEED[kind] && (!p.edit || allPut(s));
      const f = on ? flow(kind, wires) : null;
      const cut = (r) => p.off && (kind === "ser" || r === "0");
      const unit = kind === "ser" ? 1.2 : 1.6;
      const dots = (d, run) => (run ? D.path(d, "#ffe45c", 6, { extra: `stroke-dasharray="3 25" stroke-dashoffset="${D.n1(-((s.t || 0) * run * 60) % 28)}"` }) : "");
      let g = A.defs;
      wires.forEach((w) => {
        const v = f && f.w.get(w);
        const d = v ? route(v.from, v.to, wires) : route(w[0], w[1], wires);
        // 拿掉燈泡 1 時，只通到燈泡 1 的那段沒有電流，其他的少一份
        const only = v && (v.from[0] === "0" || v.to[0] === "0") && v.n === 1;
        const n = !v ? 0 : p.off ? (kind === "ser" || only ? 0 : Math.max(1, v.n - 1)) : v.n;
        g += D.path(d, RED, 7) + dots(d, n * unit);
      });
      Y.forEach((y, r) => {
        const fwd = r === 2 ? true : f ? f.left[r] : true;
        const d = fwd ? `M ${X.L} ${y} L ${X.R} ${y}` : `M ${X.R} ${y} L ${X.L} ${y}`;
        const n = !f || cut(String(r)) || (p.off && kind === "ser") ? 0 : r === 2 && kind === "par" && !p.off ? 2 : 1;
        g += D.path(d, C.line, 6) + dots(d, n * unit);
      });
      SLOTS.forEach((z) => {
        const r = +z.id[1];
        if (p.edit && !s.put[z.id]) {
          g += D.rect(z.x - z.w / 2, z.y - z.h / 2, z.w, z.h, "#16394a", { r: 12, s: C.orange, sw: 3.5, extra: 'stroke-dasharray="9 7"' }) + A.text(z.x, z.y + 8, z.name, { size: 24, fill: C.orange });
          return;
        }
        if (z.k === "bulb") {
          const off = p.off && r === 0;
          const y = z.y + 6;
          g += (off ? D.rect(z.x - 30, z.y - 6, 60, 12, "#16394a", { r: 0 }) : "") + (p.tw && r === 0 ? `<g data-act="tw" data-v="${kind}">${A.hit(z.x - 60, z.y - 52, 120, 98)}${P.bulb(z.x, y, p.lit, "", off)}</g>` : P.bulb(z.x, y, cut(String(r)) ? 0 : p.lit, "", off));
          g += A.text(z.x - 48, z.y - 16, `燈泡 ${r + 1}`, { size: 22, fill: C.soft, a: "end" });
        } else if (z.k === "amp") {
          g += P.meter(z.x, z.y, p.read[r] || "0", "安培", r === 2 ? C.orange : C.teal);
          if (r === 2) g += A.text(426, z.y + 32, "總電流", { size: 22, fill: C.orange });
        } else g += pack(z.x, z.y);
      });
      TERMS.forEach((t) => {
        const [x, y] = pos(t);
        const live = p.edit && allPut(s) && !on;
        const sel = live && s.sel === t;
        const can = live && !(kind === "ser" && s.w.ser.some((w) => w.includes(t)));
        const dot = (sel ? D.circle(x, y, 25, "rgba(255,157,77,.35)", { s: C.orange, sw: 4 }) : "") + D.circle(x, y, can ? 15 : 10, can ? C.orange : "#8aa3b0", { s: "#fff", sw: 4 });
        g += live ? `<g data-drag="t${t}">${A.hit(x - 46, y - 46, 92, 92)}${dot}</g>` : dot;
      });
      return g;
    }

    const nearTerm = (x, y) => TERMS.find((t) => Math.hypot(pos(t)[0] - x, pos(t)[1] - y) < 50);

    const K = {
      state: () => ({ put: {}, w: { ser: [], par: [] }, sel: "", tip: "", line: null }),
      onStep(s) { s.sel = ""; s.tip = ""; s.line = null; s.mv = null; },
      acts: {
        lay(s, k) { const z = left(s, k)[0]; if (z) place(s, z); },
        term(s, v) { const [kind, t] = v.split("|"); tap(s, kind, t); },
      },
      draw, rowY: Y, x: bx,
      build(kind, o) {
        const drags = {};
        KINDS.forEach(([k, , hx]) => {
          const base = A.drop(k, [hx, HY], [0, 0, 0, 0], () => {});
          drags[k] = {
            start: base.start,
            move: base.move,
            end(s) {
              const m = s.mv;
              s.mv = null;
              if (!m) return;
              if (!m.go) { if (left(s, k)[0]) place(s, left(s, k)[0]); return; }
              const z = SLOTS.find((q) => Math.abs(q.x - m.x) < q.w / 2 + 16 && Math.abs(q.y - m.y) < 52);
              if (!z) return;
              if (s.put[z.id]) s.tip = "這裡<b>已經有</b>元件了，換一格";
              else if (z.k !== k) s.tip = `這一格要放<b>${z.name}</b>`;
              else place(s, z);
            },
          };
        });
        TERMS.forEach((t) => {
          drags[`t${t}`] = {
            start(s, x, y) { s.line = { t, x, y, x0: x, y0: y, go: false }; },
            move(s, x, y) { const l = s.line; if (l) { l.go = l.go || Math.hypot(x - l.x0, y - l.y0) > 12; l.x = x; l.y = y; } },
            end(s) {
              const l = s.line;
              s.line = null;
              if (!l) return;
              if (!l.go) { tap(s, kind, t); return; }
              const to = nearTerm(l.x, l.y);
              if (to === t && !s.sel) { tap(s, kind, t); return; }
              if (to && to !== t) { s.sel = t; tap(s, kind, to); }
            },
          };
        });
        return {
          name: o.name,
          ask: o.ask,
          say: (s) => {
            if (allPut(s) && built(s, kind)) return o.done;
            if (s.tip) return s.tip;
            if (!allPut(s)) return "把元件拖到<b>虛線框</b>裡";
            return s.sel ? "再點<b>另一個接點</b>" : s.w[kind].length ? "繼續接<b>下一條線</b>" : o.wire;
          },
          svg: (s) => {
            const ok = allPut(s) && built(s, kind);
            let g = draw(s, kind, { edit: true, lit: ok ? (kind === "ser" ? 0.45 : 0.95) : 0, read: ok && o.read ? o.read : ["", "", ""] });
            if (s.line && s.line.go) g += D.path(`M ${pos(s.line.t).join(" ")} L ${D.n1(s.line.x)} ${D.n1(s.line.y)}`, RED, 7);
            if (!allPut(s)) {
              g += D.rect(6, 334, 508, 102, "#123142", { r: 16 });
              KINDS.forEach(([k, , hx]) => {
                const n = left(s, k).length;
                if (!n) return;
                const w = k === "cell" ? 150 : 84;
                if (k !== "cell" && (n > 1 || !A.held(s, k))) g += A.text(hx + w / 2 + 8, HY + 9, `×${n - (A.held(s, k) ? 1 : 0)}`, { size: 25, a: "start" });
                if (n > 1 && A.held(s, k)) g += piece(k, hx, HY);
              });
              // 正在拖的最後畫，才不會被蓋住
              KINDS.slice().sort((a, b) => A.held(s, a[0]) - A.held(s, b[0])).forEach(([k, , hx]) => {
                if (left(s, k).length) g += A.item(s, k, [hx, HY], [k === "cell" ? 150 : 84, 82], (x, y) => piece(k, x, y), true);
              });
            } else g += A.tag(260, 384, ok ? `${KIND[kind]}完成！` : `第 ${s.w[kind].length + 1} 條線，共 ${NEED[kind]} 條`, ok ? "teal" : "", { size: 29 });
            return g;
          },
          anim: (s) => allPut(s) && built(s, kind),
          hand: (s) => {
            if (!allPut(s)) { const [k, , hx] = KINDS.find((q) => left(s, q[0]).length); const z = left(s, k)[0]; return [hx, HY + 6, (z.x - hx) * 0.8, (z.y - HY) * 0.8]; }
            return built(s, kind) ? [600, 600, 0, 0] : [X.L, Y[2] + 4, 0, kind === "ser" ? -(Y[2] - Y[0]) : -(Y[2] - Y[1])];
          },
          drags,
          tasks: (s) => [[`放好元件（${SLOTS.filter((z) => s.put[z.id]).length}/${SLOTS.length}）`, allPut(s)], [`接好導線（${s.w[kind].length}/${NEED[kind]}）`, built(s, kind)]],
          panel: (s) => {
            if (!allPut(s)) return `<div class="kit-three">${KINDS.map(([k, name]) => H.btn(`放${name}`, "lay", k, { disabled: !left(s, k).length })).join("")}</div>`;
            if (built(s, kind)) return "";
            return H.desc("也可以按兩個接點的名字來接線。") + `<div class="tool-btn-grid kit-gap">${TERMS.map((t) => H.btn(tname(t), "term", `${kind}|${t}`, { active: s.sel === t })).join("")}</div>`;
          },
        };
      },
    };
    K.check = check;
    return K;
  };
})(window);
