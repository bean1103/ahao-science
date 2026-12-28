/** exp-2-3-a.js｜2-3 維他命 C 的氧化（講義 P.45）｜碘液褪色、比一比誰能讓碘液褪色、誰被氧化 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const IOD = [84, 70];
  const VIT = [436, 90];
  const LIQ = [["water", "糖水", "#cfe8f2"], ["lemon", "檸檬汁", "#f3e07a"], ["vita", "維他命C水", "#ffb14e"]];
  const FADE = { water: 0, lemon: 1, vita: 1 };
  const WHO = {
    y: 398,
    tags: [["ox", "被氧化"], ["re", "被還原"]],
    zones: [
      { k: "re", r: [6, 40, 250, 320], at: [131, 324], name: "碘", why: "碘讓維他命C氧化，自己變成無色的碘離子。讓別人氧化的，自己一定被還原。" },
      { k: "ox", r: [264, 40, 250, 320], at: [389, 324], name: "維他命C", why: "維他命C讓碘還原，自己就被氧化了。" },
    ],
  };
  const cap = (x, y) => D.rect(x - 34, y - 17, 68, 34, "#fff", { r: 17, s: C.ink, sw: 3 }) + D.rect(x, y - 17, 34, 34, C.orange, { r: 15, s: C.ink, sw: 3 });
  define({
    show: true,
    id: "g8-2-exp-2-3-a",
    code: "CH2 · 2-3A",
    title: "探究實作｜維他命C的氧化",
    subtitle: "對應講義 P.45｜碘酒的顏色為什麼會不見？",
    state: () => ({ iod: 0, vit: false, stir: 0, put: {}, k: {}, who: K.newMatch(WHO) }),
    watch: ["iod", "vit", "stir", "put"],
    steps: [
      {
        name: "碘液褪色",
        ask: "碘液加維他命C攪拌，會變成什麼顏色？",
        guess: { opts: ["更深的褐色", "無色透明", "藍黑色"], right: 1, why: "維他命C把褐色的碘變成無色的碘離子。藍黑色是碘液遇到澱粉才會出現。" },
        say: (s) => (s.iod < 3 ? "點<b>滴管</b>，滴 3 滴碘酒到水裡" : !s.vit ? "把<b>維他命C</b>拖進燒杯" : s.stir < 1 ? "點<b>竹筷</b>攪拌，一直到沒有顏色" : "褐色<b>不見了</b>，變成透明"),
        svg: (s) => {
          const col = s.iod ? K.mix(K.mix("#a9dcf0", "#b5651d", s.iod / 3), "#cfeaf4", s.stir) : "#a9dcf0";
          let g = A.defs + A.table(410) + K.beaker(260, 402, 210, 230, col, 0.68);
          if (s.vit) g += Array.from({ length: Math.round(16 * (1 - s.stir)) }, (_, i) => D.circle(180 + D.rnd(i, 1) * 160, 392 - D.rnd(i, 2) * 24, 5, "#fff", { s: "#bbb", sw: 1 })).join("");
          const w = s.vit && s.stir < 1 ? Math.sin(s.stir * 40) * 22 : 0;
          g += `<g data-act="iod">${A.hit(20, 10, 130, 170)}${K.dropper(IOD[0], IOD[1] + 58, "#b5651d")}${A.text(84, 164, `碘酒 ${s.iod}/3`, { size: 25, fill: s.iod < 3 ? C.orange : C.teal })}</g>`;
          if (!s.vit) g += A.item(s, "vit", VIT, [80, 50], cap, s.iod < 3) + A.text(436, 148, "維他命C", { size: 25 });
          else g += `<g data-act="stir">${A.hit(170, 60, 230, 300)}${D.line(320 + w, 92, 262 + w, 380, "#d9a565", 11)}</g>` + (s.stir < 1 ? A.tag(400, 110, "攪拌", "orange", { size: 27 }) : "");
          return g;
        },
        hand: () => [84, 134, 0, -12],
        drags: { vit: A.drop("vit", VIT, [140, 120, 240, 290], (s) => { if (s.iod >= 3) s.vit = true; }) },
        tasks: (s) => [["滴 3 滴碘酒", s.iod >= 3], ["加維他命C，攪拌到透明", s.stir >= 1]],
        panel: (s) => H.row(H.btn("滴一滴碘酒", "iod", null, { disabled: s.iod >= 3 }), H.btn("加維他命C", "vit", null, { disabled: s.iod < 3 || s.vit })) + H.btn("攪拌", "stir", null, { kind: "orange", disabled: !s.vit || s.stir >= 1 }),
      },
      {
        name: "誰能讓碘褪色",
        ask: "檸檬汁也能讓碘液變透明嗎？",
        guess: { opts: ["可以", "不可以"], right: 0, why: "檸檬汁裡也有維他命C，所以能讓碘液褪色。糖水沒有，就不會變。" },
        say: (s) => (s.last ? (FADE[s.last] ? `${LIQ.find((l) => l[0] === s.last)[1]}讓碘液<b>褪色</b>了` : "糖水<b>沒有</b>讓碘液褪色") : "點<b>滴管</b>，把三種液體加進碘液"),
        svg: (s) => A.defs + A.table(390) + LIQ.map(([k, n, c], i) => {
          const x = 92 + i * 168;
          const p = s.k[k] || 0;
          return `<g data-act="put" data-v="${k}">${A.hit(x - 80, 10, 160, 380)}${K.dropper(x, 124, c)}${s.put[k] && p < 1 ? K.drop(x, 150 + ((s.t * 160) % 60), c) : ""}${A.tag(x, 158, n, s.put[k] ? "teal" : "orange", { size: 24 })}${K.beaker(x, 382, 118, 160, K.mix("#b5651d", "#d5edf5", p * FADE[k]), 0.66)}</g>` + A.text(x, 428, p >= 1 ? (FADE[k] ? "褪色" : "沒變") : "碘液", { size: 26, fill: p >= 1 ? (FADE[k] ? C.orange : C.soft) : C.soft });
        }).join(""),
        anim: (s) => LIQ.some(([k]) => s.put[k] && (s.k[k] || 0) < 1),
        hand: () => [260, 110, 0, -12],
        tasks: (s) => [["三種液體都試過", LIQ.every(([k]) => (s.k[k] || 0) >= 1)]],
        panel: (s) => `<div class="kit-three">${LIQ.map(([k, n]) => H.btn(n, "put", k, { disabled: Boolean(s.put[k]) })).join("")}</div>`,
      },
      K.match("who", WHO, {
        name: "誰被氧化",
        ask: "碘和維他命C，誰被氧化、誰被還原？",
        first: "把<b>名牌</b>拖給碘和維他命C",
        done: "維他命C<b>自己先氧化</b>，所以能當抗氧化劑",
        draw: (s) => A.defs + D.rect(6, 40, 250, 316, "rgba(255,255,255,.07)", { r: 18, s: "#5b7a89", sw: 3 }) + D.rect(264, 40, 250, 316, "rgba(255,255,255,.07)", { r: 18, s: "#5b7a89", sw: 3 }) + A.text(131, 80, "碘", { size: 30 }) + D.circle(131, 142, 40, "#b5651d", { s: C.ink, sw: 3 }) + A.text(131, 152, "褐色", { size: 26 }) + D.arrow(131, 192, 131, 222, C.orange, 6) + D.circle(131, 268, 36, "rgba(215,240,250,.35)", { s: C.line, sw: 3 }) + A.text(131, 277, "無色", { size: 25 }) + A.text(389, 80, "維他命C", { size: 30 }) + cap(389, 142) + D.arrow(389, 192, 389, 222, C.orange, 6) + A.text(389, 258, "變成", { size: 25, fill: C.soft }) + A.text(389, 292, "氧化後的物質", { size: 25 }) + (s.who.ok.re ? "" : A.text(131, 344, "？", { size: 28, fill: C.orange })) + (s.who.ok.ox ? "" : A.text(389, 344, "？", { size: 28, fill: C.orange })),
      }),
    ],
    tick(s, dt) {
      let full = false;
      LIQ.forEach(([k]) => { if (s.put[k] && (s.k[k] || 0) < 1) { s.k[k] = Math.min(1, (s.k[k] || 0) + dt / 1.6); if (s.k[k] >= 1) { s.last = k; full = true; } } });
      return full;
    },
    acts: Object.assign({
      iod(s) { s.iod = Math.min(3, s.iod + 1); },
      vit(s) { if (s.iod >= 3) s.vit = true; },
      stir(s) { if (s.vit) s.stir = Math.min(1, s.stir + 0.25); },
      put(s, k) { s.put[k] = true; },
    }, K.matchActs("who", WHO)),
    quiz: [
      { q: "碘液加入維他命C後褪色，表示碘？", opts: ["蒸發了", "變成無色的碘離子", "沉到杯底了"], a: 1, why: "碘被維他命C還原成無色的碘離子。", hint: "這是物質改變了，還是不見了？" },
      { q: "維他命C常加在飲料和食品裡，是因為它？", opts: ["容易自己先被氧化", "不會和氧反應", "能殺死細菌"], a: 0, why: "它先和氧作用，食物就比較慢變質。", hint: "抗氧化劑要先「犧牲」自己。" },
      { q: "蘋果切開後泡檸檬水，比較不會變褐色，是因為？", opts: ["檸檬水會染色", "檸檬裡的維他命C能抗氧化", "水會變成氧氣"], a: 1, why: "維他命C先和氧反應，減慢蘋果的氧化。", hint: "檸檬汁也能讓碘液褪色。", at: 1 },
      { q: "一種物質讓別的物質氧化，它自己會？", opts: ["也被氧化", "被還原", "沒有改變"], a: 1, why: "氧化和還原一定同時發生。", hint: "看步驟 3 的碘。", at: 2 },
    ],
    win: "抗氧化劑就是「自己先氧化，保護別人」。",
  });
})(window);
