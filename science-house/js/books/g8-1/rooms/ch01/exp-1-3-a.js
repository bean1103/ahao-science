/**
 * exp-1-3-a.js｜1-3 探究實作 1：物體體積的測量（講義 P.25–27）｜看圖動手版
 * 拖眼睛讀量筒 → 把石頭拖進水裡 → 用石頭把乒乓球拉下去
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- 步驟 1：眼睛、凹液面最低點、量筒壁連成一線，交在哪個刻度就讀到多少 ---------- */
  const EX = 440; // 眼睛
  const MX = 160; // 凹液面最低點（量筒中央）
  const WX = 255; // 有刻度的那一面
  const yOf = (v) => 220 - (v - 57) * 11;
  const EY = { high: 100, mid: 220, low: 340 };
  const cross = (s) => 220 + ((s.ey - 220) * (WX - MX)) / (EX - MX);
  const reading = (s) => 57 + (220 - cross(s)) / 11;
  const level = (s) => Math.abs(s.ey - 220) < 4;
  function look(s) {
    if (s.ey < 170) s.seen.high = true;
    if (s.ey > 270) s.seen.low = true;
    if (level(s)) s.seen.mid = true;
  }

  /* ---------- 步驟 2、3：量筒 0~250 mL ---------- */
  const GX = 135;
  const GW = 130;
  const CX = GX + GW / 2;
  const BOT = 398;
  const RIM = 128;
  const Y = (v) => BOT - v * 1.05;
  // h：整串高度；vol：全部浸入時排開的水（mL）；y 都是「底部」
  const THING = { stone: { h: 48, vol: 60 }, ball: { h: 54, vol: 4 }, both: { h: 116, vol: 100 } };
  const HOME = 410;
  const FLOAT = Y(104) + 14; // 乒乓球浮著時的底部
  const rest = (k) => (k === "ball" ? FLOAT : BOT - 2);
  const fresh = () => ({ x: HOME, y: BOT, path: [], inn: false, hold: false });
  const inside = (o) => o.x < GX + GW && o.y > RIM;
  function volume(o, k) {
    if (!inside(o)) return 100;
    const T = THING[k];
    const f = clamp((o.y - Y(100)) / (k === "ball" ? 14 : T.h * 0.85), 0, 1);
    return 100 + T.vol * f;
  }
  const settled = (o) => o.inn && !o.path.length && !o.hold;
  function send(o, k, into) {
    o.inn = into;
    const up = RIM - 14;
    o.path = into ? [[Math.max(o.x, CX), up], [CX, up], [CX, rest(k)]] : [[CX, up], [HOME, up], [HOME, BOT]];
    if (into && o.x < GX + GW - 20 && Math.abs(o.x - CX) < 70) o.path = [[CX, Math.min(o.y, rest(k))], [CX, rest(k)]];
  }
  function drawThing(k, o) {
    if (k === "stone") return A.stone(o.x, o.y);
    if (k === "ball") return A.ball(o.x, o.y - 27);
    return D.line(o.x, o.y - 46, o.x, o.y - 64, C.paper, 3) + A.stone(o.x, o.y) + A.ball(o.x, o.y - 89);
  }
  function cylinder(s, k, marks) {
    const o = s.o[k];
    const v = volume(o, k);
    const top = Y(v);
    let g = A.defs + A.table(404) + A.water(GX, GW, top, BOT);
    // 東西在量筒裡就畫在玻璃後面，在外面就畫在前面
    const item = `<g data-drag="${k}">${A.hit(o.x - 60, o.y - THING[k].h - 14, 120, THING[k].h + 26)}${drawThing(k, o)}${!o.inn && !o.hold && !o.path.length ? A.ring(o.x, o.y - THING[k].h / 2, THING[k].h / 2 + 24, s.t) : ""}</g>`;
    let glass = A.glass(GX, GW, RIM, BOT) + D.rect(GX - 22, BOT + 2, GW + 44, 9, "url(#baSteel)", { r: 4 });
    for (let m = 10; m <= 240; m += 10) {
      const big = m % 50 === 0;
      glass += D.line(GX + GW - 2, Y(m), GX + GW - (big ? 34 : 18), Y(m), "#fff", big ? 3 : 1.8);
      if (big) glass += A.text(GX + GW - 40, Y(m) + 6, m, { a: "end", size: 21 });
    }
    g += item + glass;
    marks.forEach(([m, name]) => { g += D.line(GX - 10, Y(m), GX + 56, Y(m), C.teal, 2.5, 'stroke-dasharray="7 6"') + D.line(GX + GW + 2, Y(m), GX + GW + 12, Y(m), C.teal, 2.5) + A.text(GX + GW + 18, Y(m) + 6, name, { a: "start", size: 21, fill: C.teal }); });
    return g + D.line(GX - 14, top, GX + 6, top, C.orange, 4) + A.tag(62, top, `${Math.round(v)} mL`, "orange", { size: 25, w: 114 });
  }
  /** 橘色箭頭：水面從 a 升到 b */
  const rise = (a, b) => D.arrow(129, Y(a) - 2, 129, Y(b) + 6, C.orange, 4);
  const dragOf = (k) => ({
    start(s, x, y) { const o = s.o[k]; o.hold = true; o.moved = false; o.x0 = x; o.y0 = y; o.path = []; o.dx = o.x - x; o.dy = o.y - y; },
    move(s, x, y) {
      const o = s.o[k];
      if (Math.hypot(x - o.x0, y - o.y0) < 6 && !o.moved) return; // 只是點一下
      o.moved = true;
      const wasIn = inside(o);
      const wallL = GX + (k === "ball" ? 30 : 50);
      const wallR = GX + GW - (k === "ball" ? 30 : 50);
      o.y = clamp(y + o.dy, THING[k].h + 4, BOT);
      o.x = clamp(x + o.dx, 60, 460);
      // 杯口以下不能穿過玻璃
      if (o.y > RIM) o.x = wasIn ? clamp(o.x, wallL, wallR) : Math.max(o.x, GX + GW + 56);
    },
    end(s) { const o = s.o[k]; o.hold = false; send(o, k, o.moved ? o.x < GX + GW + 70 : !o.inn); },
  });
  const putBtn = (s, k, name) => { const o = s.o[k]; return H.btn(o.inn ? `把${name}拿出來` : `把${name}放進去`, "put", k, { kind: o.inn ? "" : "orange", disabled: o.path.length > 0 }); };
  const pick = (s, key, list) => `<div class="kit-three">${list.map((v) => H.btn(`${v} mL`, "vol", `${key}|${v}`, { active: s[key] === v })).join("")}</div>`;

  define({
    show: true,
    watch: ["eye", "put", "swap"],
    id: "g8-1-exp-1-3-a",
    code: "CH1 · 1-3A",
    title: "探究實作｜物體體積的測量（排水法）",
    subtitle: "對應講義 P.25–27｜正確讀量筒，量出石頭和會浮起來的乒乓球體積",
    state: () => ({ ey: 100, eyTo: null, seen: {}, o: { stone: fresh(), ball: fresh(), both: fresh() }, saw: {}, vs: 0, vb: 0 }),
    steps: [
      {
        name: "讀量筒",
        ask: "眼睛放哪裡，才讀得準？",
        guess: { opts: ["從上往下看", "平平地看過去", "從下往上看"], right: 1, why: "視線和水面最低處一樣高，才不會讀得太大或太小。" },
        say: (s) => (level(s) ? "平視，讀到 <b>57 mL</b>，這才是對的" : s.ey < 220 ? `從上往下看，讀到 <b>${reading(s).toFixed(0)} mL</b>，太大了` : `從下往上看，讀到 <b>${reading(s).toFixed(0)} mL</b>，太小了`),
        svg: (s) => {
          const ok = level(s);
          const col = ok ? C.teal : C.orange;
          let g = A.defs;
          g += `<path d="M 67 206 Q 160 234 253 206 L 253 420 L 67 420 Z" fill="url(#baWater)" opacity=".88"/><path d="M 67 206 Q 160 234 253 206" fill="none" stroke="#d6f3ff" stroke-width="4"/>`;
          g += A.glass(65, 190, 22, 420);
          for (let v = 40; v <= 73; v += 1) {
            const big = v % 5 === 0;
            g += D.line(WX, yOf(v), WX - (big ? 40 : 22), yOf(v), "#fff", big ? 3.5 : 2);
            if (big) g += A.text(WX - 48, yOf(v) + 7, v, { a: "end", size: 25 });
          }
          if (s.guessed[0] !== undefined) g += D.line(EX - 34, s.ey, MX, 220, col, 4, 'stroke-dasharray="10 7"') + D.circle(MX, 220, 6, col) + D.circle(WX, cross(s), 8, col, { s: C.ink });
          if (s.guessed[0] !== undefined) g += A.tag(326, cross(s) + (s.ey < 220 ? 34 : -34) * (ok ? -1 : 1), `${reading(s).toFixed(0)} mL`, ok ? "teal" : "orange", { size: 27 });
          g += D.line(EX, 80, EX, 360, "rgba(255,255,255,.22)", 6);
          g += `<g data-drag="eye">${A.hit(EX - 60, s.ey - 50, 120, 100)}<path d="M ${EX - 40} ${D.n1(s.ey)} Q ${EX} ${D.n1(s.ey - 36)} ${EX + 40} ${D.n1(s.ey)} Q ${EX} ${D.n1(s.ey + 36)} ${EX - 40} ${D.n1(s.ey)} Z" fill="#fff" stroke="${C.ink}" stroke-width="4"/>${D.circle(EX - 6, s.ey, 15, col, { s: C.ink, sw: 3 })}${D.circle(EX - 8, s.ey, 7, C.ink)}${D.circle(EX - 12, s.ey - 5, 3, "#fff")}</g>`;
          return g + A.text(EX, 414, "上下拖", { size: 22, fill: C.soft });
        },
        anim: (s) => s.eyTo !== null,
        hand: (s) => [EX + 4, s.ey + 8, 0, 150],
        drags: {
          eye: {
            start(s) { s.eyTo = null; },
            move(s, x, y) { s.ey = clamp(y, 90, 350); if (Math.abs(s.ey - 220) < 9) s.ey = 220; look(s); },
          },
        },
        tasks: (s) => [["從上面、下面各看一次", Boolean(s.seen.high && s.seen.low)], ["找到平視的位置", Boolean(s.seen.mid)]],
        panel: () => `<div class="kit-three">${H.btn("俯視", "eye", "high")}${H.btn("平視", "eye", "mid")}${H.btn("仰視", "eye", "low")}</div>`,
      },
      {
        name: "量石頭",
        ask: "石頭有多大？讓水告訴你",
        say: (s) => (s.vs === 60 ? "160 − 100 ＝ <b>60 mL</b>，升高多少就是多大" : settled(s.o.stone) ? "水面從 100 升到了 <b>160 mL</b>" : inside(s.o.stone) ? "看左邊的水面，<b>正在升高</b>" : "把石頭拖進量筒，盯著<b>水面</b>"),
        svg: (s) => cylinder(s, "stone", s.o.stone.inn || s.saw.stone ? [[100, "原本"]] : []) + (settled(s.o.stone) ? rise(100, 160) : ""),
        anim: true,
        hand: () => [HOME, BOT - 20, -60, -170],
        drags: { stone: dragOf("stone") },
        tasks: (s) => [["把石頭放進水裡", Boolean(s.saw.stone)], ["算出石頭的體積", s.vs === 60]],
        panel: (s) => putBtn(s, "stone", "石頭") + (s.saw.stone ? `<div class="kit-q-title">石頭的體積是？</div>${pick(s, "vs", [60, 100, 160])}${s.vs && s.vs !== 60 ? H.pill("那是水面的刻度。只要算「升高了多少」。", "warn") : ""}` : ""),
      },
      {
        name: "量乒乓球",
        ask: "乒乓球會浮，怎麼量？",
        guess: { opts: ["直接丟進去量", "綁在石頭上一起沉下去", "沒辦法量"], right: 1, why: "球要整顆在水裡，升高的水才等於它的體積，所以請石頭幫忙拉下去。" },
        say: (s) => (s.vb === 40 ? "200 − 160 ＝ <b>40 mL</b>，就是乒乓球"
          : s.on === "ball" ? (settled(s.o.ball) ? "浮起來了！<b>大半顆露在外面</b>，量不準" : "先試試直接把<b>乒乓球</b>放進去")
            : settled(s.o.both) ? "整顆都沉下去了，水面到 <b>200 mL</b>" : "用石頭<b>拉著它</b>一起沉"),
        svg: (s) => cylinder(s, s.on, s.on === "both" ? [[160, "只有石頭"]] : [[100, "原本"]]) + (s.on === "both" && settled(s.o.both) ? rise(160, 200) : ""),
        anim: true,
        hand: () => [HOME, BOT - 20, -60, -170],
        drags: { ball: dragOf("ball"), both: dragOf("both") },
        tasks: (s) => [["看看直接放會怎樣", Boolean(s.saw.ball)], ["用石頭拉它下去", Boolean(s.saw.both)], ["算出乒乓球的體積", s.vb === 40]],
        panel: (s) => `<div class="tool-btn-grid kit-gap">${H.btn("只有乒乓球", "swap", "ball", { active: s.on === "ball" })}${H.btn("綁上石頭", "swap", "both", { active: s.on === "both", disabled: !s.saw.ball })}</div>` + putBtn(s, s.on, s.on === "ball" ? "乒乓球" : "它們") +
          (s.saw.both ? `<div class="kit-q-title">乒乓球的體積是？</div>${pick(s, "vb", [40, 100, 200])}${s.vb && s.vb !== 40 ? H.pill(s.vb === 100 ? "這是石頭加乒乓球。再扣掉石頭的 60 mL。" : "那是水面的刻度。看它比「只有石頭」時多了多少。", "warn") : ""}` : ""),
      },
    ],
    tick(s, dt) {
      if (s.step === 0) {
        if (s.eyTo === null) return false;
        const d = s.eyTo - s.ey;
        const m = 420 * dt;
        s.ey = Math.abs(d) <= m ? s.eyTo : s.ey + Math.sign(d) * m;
        if (s.ey === s.eyTo) { s.eyTo = null; look(s); return true; }
        return false;
      }
      let changed = false;
      Object.keys(s.o).forEach((k) => {
        const o = s.o[k];
        if (!o.path.length) return;
        let m = dt * (inside(o) && o.y > Y(100) ? 190 : 620); // 進到水裡變慢
        while (m > 0 && o.path.length) {
          const [tx, ty] = o.path[0];
          const d = Math.hypot(tx - o.x, ty - o.y);
          if (d <= m) { o.x = tx; o.y = ty; o.path.shift(); m -= d; } else { o.x += ((tx - o.x) / d) * m; o.y += ((ty - o.y) / d) * m; m = 0; }
        }
        if (!o.path.length) { if (o.inn) s.saw[k] = true; changed = true; }
      });
      return changed;
    },
    onStep(s) { s.on = s.on || "ball"; s.eyTo = null; },
    acts: {
      eye(s, v) { s.eyTo = EY[v]; },
      put(s, k) { send(s.o[k], k, !s.o[k].inn); },
      swap(s, k) { if (s.on !== k) { s.o[k] = fresh(); s.on = k; } },
      vol(s, v) { const [k, n] = v.split("|"); s[k] = Number(n); },
    },
    quiz: [
      { at: 0, q: "讀量筒刻度時，視線應該？", opts: ["從上往下看", "和水面最低處平行", "從下往上看"], a: 1, why: "平視才不會讀得太大或太小。", hint: "回步驟 1 比較三個位置讀到的數字。" },
      { q: "為什麼要用石頭綁住乒乓球？", opts: ["讓乒乓球完全沉到水裡", "讓乒乓球變重比較好拿", "讓水變多"], a: 0, why: "排水法要讓物體完全浸入水中，排開的水才等於它的體積。", hint: "只放乒乓球時，它有一部分露在外面。" },
      { q: "食鹽放進水裡會溶解，可以用排水法測體積嗎？", opts: ["可以，直接倒進水裡", "不行，要改用不會溶解食鹽的液體"], a: 1, why: "溶解後就量不出原本的體積，可以改用沙拉油等不溶食鹽的液體。", hint: "溶解之後，水面上升的體積還等於食鹽的體積嗎？" },
    ],
    win: "1 mL ＝ 1 cm³，兩種單位可以互換。",
  });
})(window);
