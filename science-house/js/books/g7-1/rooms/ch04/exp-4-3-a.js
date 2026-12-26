/**
 * exp-4-3-a.js｜4-3 探究實作：探測心音與脈搏（講義 P.105–106）｜看圖動手版
 * 放聽診器、按脈搏 → 安靜時數一分鐘 → 蹲 40 下再數一次
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const STE = [440, 90];
  const FIN = [440, 330];
  const REST = 74;
  const RUN = 118;
  const beat = (s, bpm) => (s.cnt !== null ? Math.max(0, Math.sin((s.t * Math.PI * 2 * bpm) / 60)) : 0);
  const heart = (x, y, k) => `<path transform="translate(${D.n1(x)} ${D.n1(y)}) scale(${D.n1(k * 100) / 100})" d="M 0 26 C -44 -4 -30 -34 -12 -28 Q -2 -26 0 -14 Q 2 -26 12 -28 C 30 -34 44 -4 0 26 Z" fill="#f0452f" stroke="${C.ink}" stroke-width="4"/>`;
  const chest = (x, y) => D.circle(x, y, 27, "url(#baSteel)", { s: C.ink, sw: 4 }) + D.circle(x, y, 14, "#e9f1f5", { s: "#6d828e", sw: 3 });
  /** 坐著的人：上半身和放在桌上的手 */
  const man = () => D.rect(92, 158, 176, 206, "#4fa8d8", { r: 44, s: C.ink, sw: 5 }) + D.rect(158, 134, 44, 40, "#f6c9a0", { s: C.ink, sw: 4 }) + D.circle(180, 88, 62, "#f6c9a0", { s: C.ink, sw: 5 }) + D.path("M 118 84 Q 116 22 180 20 Q 244 22 242 84 Q 220 52 180 56 Q 140 52 118 84 Z", C.ink, 3, { fill: "#33424d" }) + D.circle(158, 96, 6, C.ink) + D.circle(202, 96, 6, C.ink) + D.path("M 164 120 Q 180 130 196 120", C.ink, 4) + D.path("M 246 226 Q 286 256 270 330 L 350 330", C.ink, 48, { extra: 'stroke-linecap="round" stroke-linejoin="round"' }) + D.path("M 246 226 Q 286 256 270 330 L 350 330", "#f6c9a0", 39, { extra: 'stroke-linecap="round" stroke-linejoin="round"' });
  const fingers = (x, y) => [-15, 13].map((d) => D.rect(x + d - 11, y - 62, 23, 72, "#ffdcb8", { r: 11, s: C.ink, sw: 3.5 })).join("") + D.rect(x - 32, y - 92, 66, 46, "#ffdcb8", { r: 14, s: C.ink, sw: 3.5 });
  const count = (s, key) => { if (s.cnt === null && !s[key]) { s.cnt = 0; s.ck = key; } };
  const squat = (s) => { s.sq = Math.min(40, s.sq + 5); s.dn = 0.35; };
  const stick = (x, y, dn) => { const h = dn ? 70 : 0; return D.circle(x, y + h, 38, "#f6c9a0", { s: C.ink, sw: 5 }) + D.circle(x - 12, y + h, 5, C.ink) + D.circle(x + 14, y + h, 5, C.ink) + D.rect(x - 34, y + 40 + h, 68, 96, "#4fa8d8", { r: 18, s: C.ink, sw: 5 }) + D.path(`M ${x - 32} ${y + 62 + h} L ${x - 78} ${y + 82 + h} M ${x + 32} ${y + 62 + h} L ${x + 78} ${y + 82 + h}`, "#f6c9a0", 17) + (dn ? D.path(`M ${x - 18} ${y + 206} L ${x - 62} ${y + 214} L ${x - 46} ${y + 268} M ${x + 18} ${y + 206} L ${x + 62} ${y + 214} L ${x + 46} ${y + 268}`, "#33424d", 22) : D.path(`M ${x - 18} ${y + 136} L ${x - 20} ${y + 268} M ${x + 18} ${y + 136} L ${x + 20} ${y + 268}`, "#33424d", 24)); };

  define({
    show: true,
    id: "g7-1-exp-4-3-a",
    code: "CH4 · 4-3A",
    title: "探究實作｜探測心音與脈搏",
    subtitle: "對應講義 P.105–106｜運動前後，心跳和脈搏有什麼變化？",
    state: () => ({ ste: false, fin: false, cnt: null, ck: "", rest: false, run: false, sq: 0, dn: 0 }),
    watch: ["count", "squat"],
    steps: [
      {
        name: "安靜時",
        ask: "心跳和脈搏，次數一樣嗎？",
        guess: { opts: ["心跳比較多", "脈搏比較多", "一樣多"], right: 2, why: "心臟每跳一下，血液就推動脈一下，所以次數一樣。" },
        say: (s) => (s.rest ? `心跳和脈搏都是每分鐘 <b>${REST}</b> 下` : s.cnt !== null ? "正在數一分鐘……" : !s.ste ? "把<b>聽診器</b>拖到胸口" : !s.fin ? "把<b>兩根手指</b>拖到手腕" : "點<b>開始數</b>，數一分鐘"),
        svg: (s) => {
          const b = beat(s, REST);
          let g = A.defs + man() + heart(202, 236, 0.9 + b * 0.18) + A.table(362);
          if (s.ste) g += D.path("M 206 246 Q 330 210 330 90 Q 330 40 400 44", "#33424d", 9) + chest(206, 240) + A.tag(436, 60, s.rest ? `心跳 ${REST}` : "心跳", "teal", { size: 27 });
          else g += A.item(s, "ste", STE, [96, 90], (x, y) => chest(x, y)) + A.text(440, 170, "聽診器", { size: 26 });
          if (s.fin) g += fingers(330, 326) + A.tag(436, 260, s.rest ? `脈搏 ${REST}` : "脈搏", "orange", { size: 27 });
          else if (s.ste) g += A.item(s, "fin", FIN, [84, 116], (x, y) => fingers(x, y + 40)) + A.text(440, 236, "食指中指", { size: 26 });
          if (s.ste && s.fin && !s.rest) g += `<g data-act="count" data-v="rest">${D.rect(374, 134, 136, 76, C.orange, { r: 20, s: "#fff", sw: 4 })}${A.text(442, 182, s.cnt === null ? "開始數" : `${Math.round(s.cnt * 60)} 秒`, { size: 30, fill: C.ink })}</g>`;
          return g + A.text(260, 422, "先安靜坐 1 分鐘再量", { size: 24, fill: C.soft });
        },
        anim: (s) => s.cnt !== null,
        hand: (s) => (s.fin ? [442, 192, 0, -10] : s.ste ? [440, 360, -110, -30] : [444, 110, -230, 130]),
        drags: { ste: A.drop("ste", STE, [90, 150, 240, 190], (s) => { s.ste = true; }), fin: A.drop("fin", FIN, [240, 230, 130, 190], (s) => { s.fin = true; }) },
        tasks: (s) => [["放好聽診器和手指", s.ste && s.fin], ["數一分鐘", s.rest]],
        panel: (s) => `<div class="kit-three">${H.btn("放聽診器", "ste", null, { kind: s.ste ? "" : "orange", disabled: s.ste })}${H.btn("按脈搏", "fin", null, { kind: s.ste && !s.fin ? "orange" : "", disabled: s.fin })}${H.btn("開始數", "count", "rest", { kind: s.ste && s.fin && !s.rest ? "orange" : "", disabled: !s.ste || !s.fin || s.rest || s.cnt !== null })}</div>` + H.desc("聽診器戴在耳朵上時，<b>不可以敲</b>圓盤，會傷到耳朵。不要用大拇指量，它自己也有脈搏。"),
      },
      {
        name: "蹲 40 下",
        ask: "蹲 40 下以後，心跳會變多少？",
        guess: { opts: ["變慢", "差不多", "變快很多"], right: 2, why: "運動時肌肉需要更多氧氣和養分，所以心臟跳得更快。" },
        say: (s) => (s.run ? `變成每分鐘 <b>${RUN}</b> 下，兩個還是一樣多` : s.cnt !== null ? "趕快數一分鐘……" : s.sq < 40 ? `點<b>這個人</b>，已經蹲 ${s.sq} 下` : "點<b>馬上數</b>，數一分鐘"),
        svg: (s) => {
          let g = A.defs + A.table(404) + `<g data-act="squat">${A.hit(20, 40, 230, 360)}${stick(136, 128, s.dn > 0)}</g>`;
          if (s.cnt !== null || s.run) g += heart(136, 212, 0.8 + beat(s, RUN) * 0.25);
          if (s.sq < 40) g += D.circle(384, 170, 88, "none", { s: "rgba(255,255,255,.25)", sw: 16 }) + (s.sq ? D.circle(384, 170, 88, "none", { s: C.orange, sw: 16, extra: `stroke-dasharray="${D.n1((553 * s.sq) / 40)} 560" transform="rotate(-90 384 170)"` }) : "") + A.text(384, 184, s.sq, { size: 54 }) + A.text(384, 300, "蹲滿 40 下", { size: 27, fill: C.soft });
          else {
            const bar = (x, v, col, n) => D.rect(x, 330 - v * 1.9, 62, v * 1.9, col, { r: 8, s: C.ink, sw: 3 }) + A.text(x + 31, 318 - v * 1.9, v, { size: 28 }) + A.text(x + 31, 362, n, { size: 24, fill: C.soft });
            g += bar(300, REST, C.teal, "安靜");
            g += s.run ? bar(414, RUN, C.orange, "運動後") : `<g data-act="count" data-v="run">${D.rect(382, 196, 128, 80, C.orange, { r: 20, s: "#fff", sw: 4 })}${A.text(446, 247, s.cnt === null ? "馬上數" : `${Math.round(s.cnt * 60)} 秒`, { size: 30, fill: C.ink })}</g>`;
          }
          return g;
        },
        anim: (s) => s.cnt !== null || s.dn > 0,
        hand: (s) => (s.sq < 40 ? [140, 236, 0, -12] : [446, 256, 0, -10]),
        sub: (s) => H.table(["每分鐘", "安靜時", "運動後"], [["心跳", s.rest ? REST : "—", s.run ? RUN : "—"], ["脈搏", s.rest ? REST : "—", s.run ? RUN : "—"]]),
        tasks: (s) => [["蹲 40 下", s.sq >= 40], ["馬上數一分鐘", s.run]],
        panel: (s) => H.row(H.btn("蹲 5 下", "squat", null, { kind: s.sq < 40 ? "orange" : "", disabled: s.sq >= 40 }), H.btn("馬上數", "count", "run", { kind: s.sq >= 40 && !s.run ? "orange" : "", disabled: s.sq < 40 || s.run || s.cnt !== null })),
      },
    ],
    onStep(s) { s.cnt = null; },
    tick(s, dt) {
      if (s.dn > 0) { s.dn -= dt; if (s.dn <= 0) { s.dn = 0; return true; } }
      if (s.cnt !== null) { s.cnt += dt / 4; if (s.cnt >= 1) { s.cnt = null; s[s.ck] = true; return true; } }
      return false;
    },
    acts: { ste(s) { s.ste = true; }, fin(s) { if (s.ste) s.fin = true; }, count, squat },
    quiz: [
      { q: "為什麼要先安靜坐 1 分鐘再量？", opts: ["先知道平常的數字，才能比較", "坐著心跳會比較快"], a: 0, why: "有了平常的數字，才看得出運動後變了多少。", hint: "沒有原本的數字，怎麼知道變快？" },
      { q: "同一次測量，心跳和脈搏的次數？", opts: ["一樣", "脈搏是心跳的兩倍"], a: 0, why: "脈搏是心臟跳動推著血液造成的。", hint: "回步驟 2，看下面的表格。" },
      { q: "運動後心跳為什麼變快？", opts: ["多送氧氣和養分給肌肉", "讓體溫降到 0°C"], a: 0, why: "血液流得快，也能把廢物快點帶走。", hint: "肌肉用力時需要什麼？" },
    ],
    win: "現在就按一下手腕，數數看你自己的脈搏。",
  });
})(window);
