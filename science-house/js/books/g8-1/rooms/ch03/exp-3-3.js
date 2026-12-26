/**
 * exp-3-3.js｜3-3 探究實作 1、2：聲音比一比與聲音波形（講義 P.11–12）｜看圖動手版
 * 把木槌往後拉再放手（響度）→ 點試管吹氣或敲擊（音調）→ 點三種聲源（音色）
 */
(function (global) {
  const { define, H, D, tone } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const TUBE = [{ n: "A", w: 0.25 }, { n: "B", w: 0.5 }, { n: "C", w: 0.75 }];
  const LEN = 0.18;
  const blowF = (w) => Math.round(340 / (4 * LEN * (1 - w)));
  const hitF = (w) => Math.round(1500 - 700 * w);
  const TIM = { fork: ["音叉", [1]], voice: ["人聲", [1, 0.6, 0.45, 0.3, 0.15]], violin: ["小提琴", [1, 0.75, 0.55, 0.5, 0.35, 0.25]] };
  const LEVEL = ["", "小聲", "中等", "大聲"];

  /** 波形螢幕：左上角 x, y */
  function wave(x, y, w, h, amp, cycles, parts, c) {
    const p = parts || [1];
    const total = p.reduce((a, b) => a + b, 0);
    let d = "";
    for (let i = 0; i <= 200; i += 1) {
      const u = i / 200;
      const v = p.reduce((a, k, n) => a + k * Math.sin(2 * Math.PI * cycles * (n + 1) * u), 0) / total;
      d += `${d ? " L" : "M"} ${D.n1(x + 10 + u * (w - 20))} ${D.n1(y + h / 2 - v * amp * (p.length > 1 ? 1.5 : 1))}`;
    }
    return D.rect(x, y, w, h, "#0b1b25", { r: 14, s: "#3e6577", sw: 3 }) + D.line(x + 10, y + h / 2, x + w - 10, y + h / 2, "rgba(255,255,255,.25)", 2) + D.path(d, c, 5);
  }
  const tubeArt = (x, y, h, w, col) => D.rect(x - 24, y + h - h * w, 48, h * w - 2, "#4db9ee", { r: 16, extra: 'opacity=".85"' }) + D.path(`M ${x - 26} ${y} L ${x - 26} ${y + h - 26} Q ${x - 26} ${y + h} ${x} ${y + h} Q ${x + 26} ${y + h} ${x + 26} ${y + h - 26} L ${x + 26} ${y}`, col, 6);
  const freq = (s) => (s.mode === "blow" ? blowF(TUBE[s.tube].w) : hitF(TUBE[s.tube].w));
  const strike = (s, f) => { s.force = f; s.hit[f] = true; s.last = f; tone({ f: 900, vol: [0, 0.05, 0.14, 0.34][f], dur: 0.9, type: "triangle" }); };
  const forceOf = (s) => (s.pull > 78 ? 3 : s.pull > 40 ? 2 : 1);

  define({
    show: true,
    id: "g8-1-exp-3-3",
    code: "CH3 · 3-3",
    title: "探究實作｜聲音比一比（響度、音調、音色）",
    subtitle: "對應講義 P.11–12｜打開聲音，敲試管、吹試管，看波形怎麼變",
    state: () => ({ force: 0, last: 0, pull: 0, hit: {}, tube: 0, mode: "blow", on: false, blown: {}, knocked: {}, tim: "", seen: {} }),
    watch: ["strike", "tube", "tim"],
    steps: [
      {
        name: "大力與小力",
        ask: "敲大力一點，波形會怎麼變？",
        guess: { opts: ["變高", "變密", "完全不變"], right: 0, why: "力量大，振幅大，聲音就大聲。波的疏密沒有變。" },
        say: (s) => (s.hold ? `放手就敲下去：<b>${LEVEL[forceOf(s)]}</b>` : s.last ? `<b>${LEVEL[s.last]}</b>：${s.hit[1] && s.hit[3] ? "波的數量一樣，高度不一樣" : s.hit[3] ? "再輕輕敲一次比比看" : "再用力敲一次，拉遠一點"}` : "把<b>木槌</b>往左拉，再放手"),
        svg: (s) => {
          let g = A.defs + tubeArt(300, 60, 180, 0.4, C.line);
          const px = s.pull;
          g += `<g data-drag="mallet">${A.hit(10, 60, 260, 130)}${D.line(230 - px, 126, 90 - px, 126, C.ink, 19)}${D.line(230 - px, 126, 90 - px, 126, "#d9a565", 13)}${D.circle(246 - px, 126, 26, "url(#baWood)", { s: C.ink, sw: 4 })}</g>`;
          if (s.hold) g += A.tag(420, 126, LEVEL[forceOf(s)], "orange", { size: 28 });
          else if (s.last) g += A.tag(420, 126, LEVEL[s.last], "teal", { size: 28 });
          return g + wave(20, 270, 480, 156, s.last * 23, 7, null, s.last ? C.orange : "#3e6577");
        },
        hand: () => [180, 140, -90, 0],
        drags: { mallet: { start(s, x) { s.gx = x; s.pull = 0; s.hold = true; }, move(s, x) { s.pull = Math.max(0, Math.min(110, s.gx - x)); }, end(s) { s.hold = false; const f = forceOf(s); s.pull = 0; strike(s, f); } } },
        tasks: (s) => [["小力敲", Boolean(s.hit[1])], ["大力敲", Boolean(s.hit[3])]],
        panel: () => `<div class="kit-three">${[1, 2, 3].map((f) => H.btn(["", "小力敲", "中等", "大力敲"][f], "strike", f)).join("")}</div>`,
      },
      {
        name: "吹試管與敲試管",
        ask: (s) => (s.guessed[1] === undefined ? "對試管吹氣，誰的聲音最高？" : s.mode === "blow" ? "用嘴對著試管吹" : "用木槌敲試管"),
        guess: { opts: ["水少的 A", "水中等的 B", "水多的 C"], right: 2, why: "吹氣時是空氣在振動。水多，空氣柱短，音調高。改用敲的，剛好相反。" },
        say: (s) => (!s.on ? "<b>點試管</b>聽聽看，三根都試" : `${TUBE[s.tube].n} 管 ${freq(s)} Hz：${s.mode === "blow" ? "空氣柱越<b>短</b>，音調越高" : "水越<b>少</b>，音調越高"}`),
        svg: (s) => {
          let g = A.defs;
          TUBE.forEach((t, i) => {
            const x = 110 + i * 150;
            const on = s.on && s.tube === i;
            const done = s.mode === "blow" ? s.blown[i] : s.knocked[i];
            g += `<g data-act="tube" data-v="${i}">${A.hit(x - 60, 10, 120, 262)}${tubeArt(x, 56, 170, t.w, on ? C.orange : C.line)}`;
            if (on && s.mode === "blow") g += D.arrow(x - 62, 26, x - 12, 44, "#9fe0ff", 6) + D.line(x, 66, x, 218 - 170 * t.w, C.orange, 5) + D.line(x - 9, 66, x + 9, 66, C.orange, 5) + D.line(x - 9, 218 - 170 * t.w, x + 9, 218 - 170 * t.w, C.orange, 5);
            if (on && s.mode === "hit") g += D.line(x - 72, 90, x - 46, 104, "#d9a565", 10) + D.circle(x - 40, 108, 14, "url(#baWood)", { s: C.ink, sw: 3 });
            g += `${A.text(x, 262, `${done ? "✓" : ""}${t.n}`, { size: 28, fill: on ? C.orange : "#fff" })}</g>`;
          });
          return g + wave(20, 284, 480, 144, 46, s.on ? freq(s) / 130 : 0, null, s.on ? C.orange : "#3e6577") + (s.on ? A.tag(434, 306, `${freq(s)} Hz`, "teal", { size: 23 }) : "");
        },
        hand: () => [114, 160, 0, -14],
        sub: (s) => H.table(["", "A 水少", "B", "C 水多"], [["吹氣"].concat(TUBE.map((t, i) => (s.blown[i] ? `${blowF(t.w)} Hz` : "—"))), ["敲擊"].concat(TUBE.map((t, i) => (s.knocked[i] ? `${hitF(t.w)} Hz` : "—")))]),
        tasks: (s) => [[`吹三根試管（${Object.keys(s.blown).length}/3）`, Object.keys(s.blown).length === 3], [`敲三根試管（${Object.keys(s.knocked).length}/3）`, Object.keys(s.knocked).length === 3]],
        panel: (s) => H.pick(s, "mode", [["blow", "吹氣"], ["hit", "敲擊"]]) + `<div class="kit-three">${TUBE.map((t, i) => H.btn(`試管 ${t.n}`, "tube", i, { active: s.on && s.tube === i })).join("")}</div>`,
      },
      {
        name: "誰在發聲",
        ask: "一樣大聲，波形會一樣嗎？",
        guess: { opts: ["會一樣", "不一樣"], right: 1, why: "波形不同，音色就不同，所以閉著眼睛也分得出是誰。" },
        say: (s) => (s.tim ? `${TIM[s.tim][0]}的波形，和別人<b>長得不一樣</b>` : "<b>點波形</b>聽聽看，三種都試"),
        svg: (s) => A.defs + Object.keys(TIM).map((k, i) => `<g data-act="tim" data-v="${k}">${wave(136, 12 + i * 142, 370, 128, 42, 3.5, TIM[k][1], s.tim === k ? C.orange : s.seen[k] ? C.teal : "#3e6577")}${A.text(66, 86 + i * 142, TIM[k][0], { size: 28, fill: s.tim === k ? C.orange : C.paper })}${s.seen[k] ? A.text(66, 118 + i * 142, "✓", { size: 26, fill: C.teal }) : ""}</g>`).join(""),
        hand: () => [330, 84, 0, -14],
        tasks: (s) => [[`三種聲音都聽過（${Object.keys(s.seen).length}/3）`, Object.keys(s.seen).length === 3]],
        panel: (s) => `<div class="kit-three">${Object.keys(TIM).map((k) => H.btn(TIM[k][0], "tim", k, { active: s.tim === k })).join("")}</div>`,
      },
    ],
    onInput(s, k) { if (k === "mode") s.on = false; },
    acts: {
      strike,
      tube(s, i) {
        s.tube = i;
        s.on = true;
        if (s.mode === "blow") { s.blown[i] = true; tone({ f: blowF(TUBE[i].w), vol: 0.18, dur: 1, decay: false }); } else { s.knocked[i] = true; tone({ f: hitF(TUBE[i].w), vol: 0.25, dur: 0.7, type: "triangle" }); }
      },
      tim(s, k) { s.tim = k; s.seen[k] = true; const p = TIM[k][1]; const sum = p.reduce((a, b) => a + b, 0); p.forEach((v, n) => tone({ f: 440 * (n + 1), vol: (0.22 * v) / sum, dur: 1.4, decay: false })); },
    },
    quiz: [
      { q: "用力敲試管，聲音變大聲，改變的是？", opts: ["振幅", "頻率", "波形"], a: 0, why: "振幅越大，響度越大。", hint: "步驟 1 中波形的高度變了，還是疏密變了？" },
      { q: "對裝不同水量的試管吹氣，哪一根音調最高？", opts: ["水最少的 A", "水最多的 C", "都一樣"], a: 1, why: "水多，空氣柱短，振動快，音調高。", hint: "吹氣時振動的是空氣。哪一根的空氣柱最短？" },
      { q: "改用敲的，哪一根試管音調最高？", opts: ["水最少的 A", "水最多的 C", "都一樣"], a: 0, why: "敲擊時水和試管一起振動，水越少振動越快。", hint: "看紀錄表的「敲擊」那一列。" },
      { q: "聽聲音就能分辨是媽媽還是老師，靠的是？", opts: ["響度", "音調", "音色"], a: 2, why: "每個人聲音的波形不同，音色就不同。", hint: "兩個人唱一樣高、一樣大聲，你還分得出來嗎？" },
    ],
    win: "響度看振幅、音調看頻率、音色看波形。",
  });
})(window);
