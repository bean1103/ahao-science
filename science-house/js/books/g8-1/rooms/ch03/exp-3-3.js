/**
 * exp-3-3.js｜3-3 探究實作 1、2：聲音比一比與聲音波形（講義 P.11–12）
 * 敲試管力量 → 響度；吹氣與敲擊 → 音調；不同聲源 → 音色
 */
(function (global) {
  const { define, H, D, tone } = global.ScienceHouse.G8Lab;
  const TUBE = [{ n: "A", w: 0.25 }, { n: "B", w: 0.5 }, { n: "C", w: 0.75 }];
  const LEN = 0.18;
  const blowF = (w) => Math.round(340 / (4 * LEN * (1 - w)));
  const hitF = (w) => Math.round(1500 - 700 * w);
  const TIM = { fork: ["音叉", [1]], voice: ["人聲", [1, 0.6, 0.45, 0.3, 0.15]], violin: ["小提琴", [1, 0.75, 0.55, 0.5, 0.35, 0.25]] };

  function wave(x, y, w, amp, cycles, parts, c) {
    let d = "";
    const p = parts || [1];
    const total = p.reduce((a, b) => a + b, 0);
    for (let i = 0; i <= 160; i += 1) {
      const u = i / 160;
      const v = p.reduce((a, k, n) => a + k * Math.sin(2 * Math.PI * cycles * (n + 1) * u), 0) / total;
      d += `${d ? " L" : "M"} ${D.n1(x + u * w)} ${D.n1(y - v * amp * (p.length > 1 ? 1.5 : 1))}`;
    }
    return D.rect(x - 8, y - 48, w + 16, 96, "#0c1c26", { r: 8, s: "#3a5a6e" }) + D.line(x, y, x + w, y, "rgba(255,255,255,.25)", 1) + D.path(d, c || "#7ee3bd", 3);
  }
  const tubes = (s) => TUBE.map((t, i) => {
    const x = 60 + i * 62;
    const h = 170;
    const on = s.tube === i;
    const lh = h * t.w;
    return `<g data-act="tube" data-v="${i}">${D.rect(x + 2, 236 - lh, 30, lh, "rgba(80,170,225,.7)", { r: 10 })}${D.path(`M ${x} 60 L ${x} 220 Q ${x} 238 ${x + 17} 238 Q ${x + 34} 238 ${x + 34} 220 L ${x + 34} 60`, on ? "#ffd84a" : "#cfe6f0", 4)}${D.text(x + 17, 268, t.n, { size: 20, fill: on ? "#ffd84a" : "#fff" })}</g>`;
  }).join("");

  define({
    id: "g8-1-exp-3-3",
    code: "CH3 · 3-3",
    title: "探究實作｜聲音比一比（響度、音調、音色）",
    subtitle: "對應講義 P.11–12｜打開聲音，敲試管、吹試管，看波形怎麼變",
    state: () => ({ force: 2, hit: {}, tube: 0, mode: "blow", blown: {}, knocked: {}, tim: "", seen: {} }),
    steps: [
      {
        name: "敲大力敲小力", kicker: "步驟 1 · 響度", title: "用不同力量敲同一根試管",
        round: "響度", premise: "看波形的高低",
        svg: (s) => D.path("M 110 70 L 110 220 Q 110 240 130 240 Q 150 240 150 220 L 150 70", "#cfe6f0", 4) + `<g transform="rotate(${-10 - s.force * 9} 60 130)">${D.line(20, 130, 86, 130, "#c79a63", 8)}${D.circle(92, 130, 13, "#c79a63")}</g>` + wave(230, 130, 260, s.force * 14, 6) + D.text(360, 210, ["", "小聲", "中等", "大聲"][s.force], { size: 22, fill: "#ffd84a" }) + D.text(360, 240, "波的數量沒變，高度變了", { size: 15, fill: "#b7d3e3" }),
        tasks: (s) => [["小力敲", Boolean(s.hit[1])], ["大力敲", Boolean(s.hit[3])]],
        panel: (s) => H.slider(s, "force", "敲擊的力量", 1, 3, 1, ["", "（小）", "（中）", "（大）"][s.force]) + H.btn("🥄 敲下去", "strike", null, { kind: "orange" }) + H.pill("力量越大，振幅越大，聲音越大聲。響度常用「分貝」表示。"),
      },
      {
        name: "吹試管與敲試管", kicker: "步驟 2 · 音調", title: "三根試管的水不一樣多，誰的聲音最高？",
        round: (s) => (s.mode === "blow" ? "吹氣：空氣柱振動" : "敲擊：試管和水振動"),
        premise: (s) => `試管 ${TUBE[s.tube].n}：約 ${s.mode === "blow" ? blowF(TUBE[s.tube].w) : hitF(TUBE[s.tube].w)} Hz`,
        svg: (s) => {
          const f = s.mode === "blow" ? blowF(TUBE[s.tube].w) : hitF(TUBE[s.tube].w);
          let g = tubes(s) + wave(280, 130, 210, 32, f / 200) + D.text(385, 210, `${f} Hz`, { size: 24, fill: "#ffd84a" }) + D.text(385, 240, "波越密，音調越高", { size: 15, fill: "#b7d3e3" });
          const x = 77 + s.tube * 62;
          g += s.mode === "blow" ? D.arrow(x - 34, 40, x - 4, 54, "#9fe0ff", 4) + D.line(x + 26, 66, x + 26, 236 - 170 * TUBE[s.tube].w, "#ff8a5c", 3) : D.circle(x - 24, 100, 9, "#c79a63") + D.line(x - 32, 100, x - 56, 82, "#c79a63", 6);
          return g;
        },
        sub: (s) => H.card("頻率紀錄", "頻率越大，音調越高（模擬值）", H.table(["", "A（水少）", "B", "C（水多）"], [["吹氣"].concat(TUBE.map((t, i) => (s.blown[i] ? `${blowF(t.w)} Hz` : "—"))), ["敲擊"].concat(TUBE.map((t, i) => (s.knocked[i] ? `${hitF(t.w)} Hz` : "—")))])),
        tasks: (s) => [[`對三根試管吹氣（${Object.keys(s.blown).length}/3）`, Object.keys(s.blown).length === 3], [`敲三根試管（${Object.keys(s.knocked).length}/3）`, Object.keys(s.knocked).length === 3]],
        panel: (s) => H.pick(s, "mode", [["blow", "🌬️ 吹氣"], ["hit", "🥄 敲擊"]]) + `<div class="kit-three">${TUBE.map((t, i) => H.btn(`試管 ${t.n}`, "tube", i, { active: s.tube === i })).join("")}</div>` + H.pill(s.mode === "blow" ? "吹氣時是管內的空氣在振動。水越多，空氣柱越短，音調越高。" : "敲擊時是試管和水在振動。水越多，振動越慢，音調越低。"),
      },
      {
        name: "誰在發聲", kicker: "步驟 3 · 音色", title: "同樣大聲、同樣高，波形卻不同",
        round: "音色", premise: "都是 440 Hz",
        svg: (s) => Object.keys(TIM).map((k, i) => wave(150, 54 + i * 98, 340, 34, 4, TIM[k][1], s.tim === k ? "#ffd84a" : s.seen[k] ? "#7ee3bd" : "rgba(126,227,189,.25)") + D.text(70, 60 + i * 98, TIM[k][0], { size: 18, fill: s.tim === k ? "#ffd84a" : "#eaf4f9" })).join(""),
        tasks: (s) => [[`三種聲音都聽過（${Object.keys(s.seen).length}/3）`, Object.keys(s.seen).length === 3]],
        panel: (s) => `<div class="kit-three">${Object.keys(TIM).map((k) => H.btn(TIM[k][0], "tim", k, { active: s.tim === k })).join("")}</div>` + H.pill("波形不同，音色就不同，所以閉著眼睛也能分出是誰在說話。用手機的 Phyphox 可以看到自己聲音的波形。"),
      },
    ],
    acts: {
      strike(s) { s.hit[s.force] = true; tone({ f: 900, vol: [0, 0.05, 0.14, 0.34][s.force], dur: 0.9, type: "triangle" }); },
      tube(s, i) {
        s.tube = i;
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
