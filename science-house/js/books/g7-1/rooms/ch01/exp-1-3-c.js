/**
 * exp-1-3-c.js｜1-3 顯微鏡的使用（任務 7、講義 P.22–23 問題 3）｜看圖動手版
 * 推同一張玻片，比較複式和解剖顯微鏡 → 幫紅豆和麻糬把字母移到中央，猜原本寫什麼
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = global.ScienceHouse.BioArt;
  const LIM = (v) => Math.max(-54, Math.min(54, v));
  const PAD = [260, 372];
  const T = 'font-family="Georgia, \'Noto Sans TC\', serif"';
  const glyph = (x, y, ch, flip, size) => `<g transform="translate(${D.n1(x)} ${D.n1(y)}) rotate(${flip ? 180 : 0})">${D.text(0, size * 0.33, ch, { size, fill: "#1b2f3c", extra: T })}</g>`;
  const push = (s, dx, dy) => { s.x = LIM(s.x + dx); s.y = LIM(s.y + dy); note(s); };
  const note = (s) => { if (s.y <= -18) s.up = true; if (s.x <= -18) s.left = true; };
  const slide = (x, y, ch, name) => `<g data-drag="${name}">${A.hit(x - 100, y - 60, 200, 120)}${D.rect(x - 88, y - 38, 176, 76, "#d6f3ff", { r: 8, s: C.ink, sw: 4 })}${D.rect(x - 34, y - 32, 68, 64, "#f6fcff", { r: 4, s: "#9cc3d3", sw: 2 })}${ch ? D.text(x, y + 17, ch, { size: 52, fill: "#1b2f3c", extra: T }) : ""}</g>`;

  /** 實戰題：看到的字、原本的字、視野是否相反 */
  function mission(o) {
    const k = o.key;
    const vy = (s) => (o.flip ? -s[k] : s[k]);
    const mid = (s) => Math.abs(s[k]) <= 12;
    return {
      name: o.name,
      ask: (s) => (s[`${k}ok`] ? "玻片上原本寫的是？" : "字母切到一半，玻片往哪推？"),
      guess: { opts: ["往上推", "往下推"], right: o.right, why: o.why },
      say: (s) => (s[`${k}a`] === o.real ? o.win : s[`${k}a`] ? o.no : s[`${k}ok`] ? `看到的是 <b>${o.seen}</b>。點下面，選原本的字母` : "上下拖<b>玻片</b>，把字母移到中央"),
      svg: (s) => {
        let g = A.defs + B.field(`v${k}`, 164, 172, 148, glyph(164, 172 + vy(s) * 2.3, o.real, o.flip, 120));
        g += D.line(16, 172, 312, 172, "rgba(13,34,48,.18)", 2) + A.text(422, 44, o.scope, { size: 26, fill: C.orange }) + A.text(422, 74, "載物台", { size: 22, fill: C.soft });
        g += D.rect(326, 92, 188, 190, "#33424d", { r: 12, s: C.ink, sw: 4 }) + slide(420, 188 + s[k], "", k) + `<g pointer-events="none">${A.text(420, 196 + s[k], "？", { size: 40, fill: "#1b2f3c" })}</g>` + (s[`${k}ok`] ? "" : D.arrow(498, 176, 498, 116, C.orange, 7) + D.arrow(498, 200, 498, 260, C.orange, 7));
        if (s[`${k}ok`]) ["b", "d", "p", "q"].forEach((c, i) => { const on = s[`${k}a`] === c; g += `<g data-act="pick" data-v="${k}|${c}">${D.rect(16 + i * 124, 338, 116, 92, on ? (c === o.real ? C.teal : C.orange) : C.paper, { r: 14, s: "#fff", sw: 4 })}${D.text(74 + i * 124, 404, c, { size: 62, fill: C.ink, extra: T })}</g>`; });
        return g;
      },
      hand: () => [424, 214, 0, o.right ? 44 : -44],
      drags: { [k]: { start(s, x, y) { s.gy = y; s.v0 = s[k]; }, move(s, x, y) { s[k] = LIM(s.v0 + y - s.gy); if (mid(s)) s[`${k}ok`] = true; }, end(s) { if (mid(s)) s[k] = 0; } } },
      tasks: (s) => [["把字母移到中央", s[`${k}ok`]], ["找出原本的字母", s[`${k}a`] === o.real]],
      panel: (s) => H.row(H.btn("玻片往上推", "nudge", `${k}|-18`), H.btn("玻片往下推", "nudge", `${k}|18`)),
    };
  }

  define({
    show: true,
    id: "g7-1-exp-1-3-c",
    code: "CH1 · 1-3C",
    title: "探究實作｜顯微鏡裡的方向",
    subtitle: "對應講義 P.22 任務 7、P.23 問題 3｜玻片往上推，影像會往哪裡跑？",
    state: () => ({ ch: "b", x: 0, y: 0, up: false, left: false, p1: -54, p1ok: false, p1a: "", p2: 54, p2ok: false, p2a: "" }),
    steps: [
      {
        name: "推玻片",
        ask: "玻片往上推，影像往哪裡跑？",
        guess: { opts: ["兩台都往上", "複式往下，解剖往上", "兩台都往下"], right: 1, why: "複式顯微鏡看到的上下左右都相反；解剖顯微鏡和眼睛看到的一樣。" },
        say: (s) => (s.up && s.left ? "複式<b>上下左右相反</b>，解剖<b>方向相同</b>" : s.up ? "再把玻片往<b>左</b>推看看" : "把<b>玻片</b>往上拖，看兩個圓"),
        svg: (s) => {
          let g = A.defs + B.field("vc", 132, 130, 114, glyph(132 - s.x * 1.3, 130 - s.y * 1.3, s.ch, true, 84)) + B.field("vd", 388, 130, 114, glyph(388 + s.x * 1.3, 130 + s.y * 1.3, s.ch, false, 84));
          g += A.text(118, 284, "複式顯微鏡", { size: 25, fill: C.orange }) + A.text(402, 284, "解剖顯微鏡", { size: 25, fill: C.teal });
          return g + slide(PAD[0] + s.x, PAD[1] + s.y * 0.5, s.ch, "slide") + A.text(452, 420, "玻片", { size: 24, fill: C.soft });
        },
        hand: () => [264, 390, 0, -40],
        drags: { slide: { start(s, x, y) { s.gx = x - s.x; s.gy = y - s.y; }, move(s, x, y) { s.x = LIM(x - s.gx); s.y = LIM(y - s.gy); note(s); } } },
        tasks: (s) => [["往上推一次", s.up], ["往左推一次", s.left]],
        panel: (s) => H.row(H.btn("↑ 往上", "mv", "u"), H.btn("↓ 往下", "mv", "d")) + H.row(H.btn("← 往左", "mv", "l"), H.btn("→ 往右", "mv", "r")) + H.pick(s, "ch", [["b", "字母 b"], ["上", "中文 上"]]),
      },
      mission({ name: "紅豆的玻片", key: "p1", flip: true, real: "p", seen: "d", scope: "複式顯微鏡", right: 1, why: "複式顯微鏡方向相反。字偏在下面，玻片就往下推。", win: "答對！<b>p</b> 倒轉半圈，看起來就是 d", no: "想想看，哪個字母<b>倒轉半圈</b>會變成 d？" }),
      mission({ name: "麻糬的玻片", key: "p2", flip: false, real: "b", seen: "b", scope: "解剖顯微鏡", right: 0, why: "解剖顯微鏡方向相同。字偏在下面，玻片就往上推。", win: "答對！解剖顯微鏡<b>看到什麼就是什麼</b>", no: "解剖顯微鏡看到的<b>不會顛倒</b>" }),
    ],
    acts: {
      mv(s, d) { push(s, { l: -18, r: 18 }[d] || 0, { u: -18, d: 18 }[d] || 0); },
      nudge(s, v) { const [k, n] = v.split("|"); s[k] = LIM(s[k] + Number(n)); if (Math.abs(s[k]) <= 12) s[`${k}ok`] = true; },
      pick(s, v) { const [k, c] = v.split("|"); s[`${k}a`] = c; },
    },
    quiz: [
      { q: "複式顯微鏡的玻片往上移，影像會？", opts: ["往上", "往下", "不動"], a: 1, why: "複式顯微鏡看到的上下左右都相反。", hint: "回步驟 1 看左邊的圓。", at: 0 },
      { q: "解剖顯微鏡的玻片往上移，影像會？", opts: ["往上", "往下", "不動"], a: 0, why: "解剖顯微鏡的方向和眼睛看到的一樣。", hint: "回步驟 1 看右邊的圓。", at: 0 },
      { q: "用複式顯微鏡看，影像偏在右上方。玻片要往哪推才會到中央？", opts: ["右上方", "左下方"], a: 0, why: "像偏哪裡，玻片就往哪裡推。", hint: "紅豆的字偏在下面，玻片往哪推？" },
    ],
    win: "複式顯微鏡的口訣：像偏哪裡，就往哪裡推。",
  });
})(window);
