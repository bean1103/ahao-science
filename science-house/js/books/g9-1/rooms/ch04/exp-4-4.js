/**
 * exp-4-4.js｜4-4 探究實作：歐姆定律（講義 P.132–134）｜看圖動手版
 * 一顆一顆加電池，量鉛筆芯的電流 → 換成 LED，再把 LED 反過來接
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = global.ScienceHouse.BioArt;
  const P = global.ScienceHouse.PhysArt;
  const I = { pen: [0, 30, 60, 90], led: [0, 0, 45, 125] };
  const BAT = [76, 384];
  const SL = [222, 312, 402];
  const pts = (k, n) => I[k].slice(0, n + 1).map((v, i) => [i * 1.5, v]);
  const add = (s, k) => { if (k === "led") s.rev = false; s.n[k] = Math.min(3, s.n[k] + 1); };
  const chart = (s, k) => A.chart({ x: 74, y: 44, w: 416, h: 212, xmax: 5, ymax: 140, xt: [0, 1.5, 3, 4.5], yt: [0, 60, 120], xl: "電壓（伏特）", yl: "電流（毫安培）", series: (k === "led" ? [{ pts: pts("pen", 3), color: "rgba(94,226,192,.5)", dash: true }] : []).concat([{ pts: pts(k, s.n[k]), color: k === "pen" ? C.teal : C.orange, dots: true }]) });
  const row = (s, k) => {
    let g = D.rect(168, 340, 288, 88, "rgba(255,255,255,.07)", { r: 16, s: "#8aa3b0", sw: 3 });
    SL.forEach((x, i) => { g += i < s.n[k] ? P.cell(x, 384, 84) : D.rect(x - 38, 366, 76, 36, "none", { r: 6, s: "rgba(255,255,255,.4)", sw: 2.5, extra: 'stroke-dasharray="7 6"' }); });
    return g + (s.n[k] < 3 ? A.item(s, `b${k}`, BAT, [96, 48], (x, y) => P.cell(x, y, 88)) : A.tag(82, 384, "3 顆", "teal", { size: 28 }));
  };

  define({
    show: true,
    id: "g9-1-exp-4-4",
    code: "CH4 · 4-4",
    title: "探究實作｜歐姆定律",
    subtitle: "對應講義 P.132–134｜電池越多，電流會怎麼變？",
    state: () => ({ n: { pen: 0, led: 0 }, rev: false, tried: false }),
    steps: [
      {
        name: "鉛筆芯",
        ask: "多加電池，鉛筆芯的電流會？",
        guess: { opts: ["一樣一樣地增加", "突然變很大", "沒有變"], right: 0, why: "電壓變 2 倍，電流也變 2 倍，畫出來是一條直線。" },
        say: (s) => (s.n.pen === 3 ? "通過原點的<b>直線</b>，電阻都是 50 歐姆" : s.n.pen ? `${(s.n.pen * 1.5).toFixed(1)} 伏特，電流 <b>${I.pen[s.n.pen]}</b> 毫安培` : "把<b>電池</b>拖到格子裡"),
        svg: (s) => A.defs + chart(s, "pen") + row(s, "pen") + D.rect(334, 210, 130, 16, "#3a3f45", { r: 6, s: "#dcebf5", sw: 2.5 }) + A.text(400, 200, "鉛筆芯", { size: 25, fill: C.teal }),
        hand: (s) => (s.n.pen ? [600, 600, 0, 0] : [84, 398, 130, 0]),
        drags: { bpen: A.drop("bpen", BAT, [160, 300, 320, 140], (s) => add(s, "pen")) },
        sub: (s) => H.table(["電壓", "電流", "電壓÷電流"], [1, 2, 3].map((i) => [`${i * 1.5} 伏特`, s.n.pen >= i ? `${I.pen[i]} 毫安培` : "—", s.n.pen >= i ? "50 歐姆" : "—"])),
        tasks: (s) => [[`加到 3 顆電池（${s.n.pen}/3）`, s.n.pen === 3]],
        panel: (s) => H.row(H.btn("加一顆電池", "add", "pen", { kind: s.n.pen < 3 ? "orange" : "", disabled: s.n.pen >= 3 }), H.btn("重來", "zero", "pen", { disabled: !s.n.pen })),
      },
      {
        name: "LED",
        ask: "換成 LED，也是一條直線嗎？",
        guess: { opts: ["是，也是直線", "不是，會彎"], right: 1, why: "LED 電壓太小就沒有電流，超過以後電流才突然變大。" },
        say: (s) => (s.rev ? "反過來接，<b>完全不亮</b>，電流是 0" : s.n.led === 3 ? (s.tried ? "LED 的線會<b>彎</b>，不是固定的電阻" : "線是彎的。點 <b>LED</b>，反過來接") : s.n.led === 1 ? "1.5 伏特太小，<b>還沒有電流</b>" : s.n.led ? `${s.n.led * 1.5} 伏特，電流 <b>${I.led[s.n.led]}</b> 毫安培` : "一樣把<b>電池</b>拖到格子裡"),
        svg: (s) => {
          const on = s.rev ? 0 : I.led[s.n.led] / 125;
          return A.defs + chart(s, "led") + row(s, "led") + `<g data-act="flip">${A.hit(100, 62, 96, 150)}${on ? D.circle(146, 104, 28 + on * 24, "#ff5a5a", { extra: 'opacity=".35"' }) : ""}<g transform="${s.rev ? "translate(292 0) scale(-1 1)" : ""}"><path d="M 126 128 L 126 100 Q 126 80 146 80 Q 166 80 166 100 L 166 128 Z" fill="${on ? "#ff7b7b" : "#8d4a50"}" stroke="${C.ink}" stroke-width="4"/><path d="M 138 130 L 138 168" stroke="#dcebf5" stroke-width="5"/><path d="M 156 130 L 156 192" stroke="#dcebf5" stroke-width="5"/></g>${A.text(s.rev ? 112 : 182, 190, "＋", { size: 28, fill: C.orange })}${s.n.led === 3 && !s.tried ? B.aim(100, 66, 98, 136) : ""}</g>`;
        },
        hand: (s) => (s.n.led === 3 && !s.tried ? [154, 130, 0, -10] : s.n.led ? [600, 600, 0, 0] : [84, 398, 130, 0]),
        drags: { bled: A.drop("bled", BAT, [160, 300, 320, 140], (s) => add(s, "led")) },
        sub: (s) => H.table(["電壓", "LED 的電流"], [1, 2, 3].map((i) => [`${i * 1.5} 伏特`, s.n.led >= i ? `${I.led[i]} 毫安培` : "—"])),
        tasks: (s) => [[`加到 3 顆電池（${s.n.led}/3）`, s.n.led === 3], ["把 LED 反過來接", s.tried]],
        panel: (s) => H.row(H.btn("加一顆電池", "add", "led", { kind: s.n.led < 3 ? "orange" : "", disabled: s.n.led >= 3 }), H.btn(s.rev ? "接回來" : "LED 反過來", "flip", null, { kind: s.n.led === 3 && !s.tried ? "orange" : "" })),
      },
    ],
    acts: { add, zero(s, k) { s.n[k] = 0; }, flip(s) { s.rev = !s.rev; s.tried = true; } },
    quiz: [
      { q: "哪一個符合歐姆定律？", opts: ["鉛筆芯", "LED"], a: 0, why: "鉛筆芯的線是通過原點的直線，電阻固定。", hint: "哪一條線是直的？" },
      { q: "鉛筆芯 3 伏特、60 毫安培，電阻是？", opts: ["50 歐姆", "20 歐姆"], a: 0, why: "3 ÷ 0.06＝50。", hint: "回步驟 1，看表格最右邊。", at: 0 },
      { q: "LED 的長腳要接電池的哪一極？", opts: ["正極", "負極", "都可以"], a: 0, why: "接反了，電流過不去，就不會亮。", hint: "回步驟 2，看「＋」在哪隻腳旁邊。", at: 1 },
    ],
    win: "電阻固定的東西，電壓和電流會一起變大。",
  });
})(window);
