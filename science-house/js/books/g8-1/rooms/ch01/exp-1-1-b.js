/**
 * exp-1-1-b.js｜1-1 探究實作 5：時間感覺都一樣嗎？（講義 P.17）｜看圖動手版
 * 心裡默數 30 秒 → 看單擺數 30 秒，比較誤差，理解「週期性現象」可以測時間
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const now = () => global.performance.now();
  const best = (l) => Math.min(...l.map((x) => Math.abs(x - 30)));

  /** 圖裡的大按鈕 */
  const knob = (s, key, x, y) => { const on = s.run !== null; return `<g data-act="${on ? "stop" : "start"}" data-v="${key}">${D.circle(x, y + 5, 56, "rgba(0,0,0,.35)")}${D.circle(x, y, 56, on ? C.orange : C.teal, { s: "#fff", sw: 5 })}${A.text(x, y + 10, on ? "停！" : "開始", { size: 30, fill: C.ink })}</g>`; };
  const last = (s, key) => { const l = s[key]; return l.length && s.run === null ? A.tag(400, 60, `${l[l.length - 1].toFixed(1)} 秒`, "orange", { size: 34 }) + A.text(400, 116, `和 30 秒差 ${Math.abs(l[l.length - 1] - 30).toFixed(1)}`, { size: 22 }) : ""; };
  const res = (list) => (list.length ? H.table(["次數", "你按下的時間", "和 30 秒差"], list.map((x, i) => [i + 1, `${x.toFixed(1)} 秒`, `${Math.abs(x - 30).toFixed(1)} 秒`])) : "");
  const ctrl = (s, key) => H.btn(s.run === null ? (s[key].length ? "再數一次" : "開始數") : "30 秒到了！", s.run === null ? "start" : "stop", key, { kind: s.run === null ? "teal" : "orange" });

  define({
    show: true,
    id: "g8-1-exp-1-1-b",
    code: "CH1 · 1-1B",
    title: "探究實作｜時間感覺都一樣嗎？",
    subtitle: "對應講義 P.17｜先靠感覺數 30 秒，再靠單擺數 30 秒，看哪一種準",
    state: () => ({ run: null, a: [], b: [], tip: "" }),
    onStep(s) { s.run = null; s.tip = ""; },
    watch: ["start"],
    steps: [
      {
        name: "靠感覺數",
        ask: "不看時鐘，你能數準 30 秒嗎？",
        say: (s) => (s.run !== null ? "心裡默數，覺得滿 <b>30 秒</b>就按停" : s.tip || "按<b>開始</b>，數的時候不要看時鐘"),
        svg: (s) => {
          const on = s.run !== null;
          let g = A.defs + D.path("M 60 440 Q 66 330 170 326 Q 274 330 280 440 Z", C.ink, 4, { fill: "#3f8f9f" }) + D.circle(170, 210, 112, "#ffe3c2", { s: C.ink, sw: 4 }) + D.path("M 58 200 Q 62 84 170 86 Q 278 84 282 200 Q 236 138 170 146 Q 104 138 58 200 Z", C.ink, 3, { fill: "#3a2a20" });
          g += on ? D.path("M 108 218 q 18 14 36 0 M 196 218 q 18 14 36 0", C.ink, 6) : D.circle(126, 216, 10, C.ink) + D.circle(214, 216, 10, C.ink);
          g += D.path("M 142 268 q 28 18 56 0", "#b0563f", 6);
          if (on) g += D.circle(300, 120, 8, "#fff") + D.circle(322, 98, 12, "#fff") + D.rect(330, 26, 176, 74, "#fff", { r: 37 }) + A.text(418, 74, "1、2、3…", { size: 32, fill: C.ink });
          return g + last(s, "a") + knob(s, "a", 410, 330);
        },
        hand: () => [410, 336, 0, -12],
        tasks: (s) => [["靠感覺數一次 30 秒", s.a.length > 0]],
        panel: (s) => ctrl(s, "a") + res(s.a),
      },
      {
        name: "靠單擺數",
        ask: "看著單擺數，會比較準嗎？",
        guess: { opts: ["會比較準", "會比較不準", "差不多"], right: 0, why: "單擺每次來回都是 2 秒，規律重複的現象可以幫我們測時間。", say: "這個單擺來回一次剛好 <b>2 秒</b>" },
        say: (s) => (s.run !== null ? "來回一次 2 秒，數到 <b>30 秒</b>就按停" : s.tip || "先想好要來回<b>幾次</b>，再按開始"),
        svg: (s) => {
          const a = 0.4 * Math.cos(Math.PI * (s.run !== null ? (now() - s.run) / 1000 : 0));
          const x = 190 + Math.sin(a) * 300;
          const y = 34 + Math.cos(a) * 300;
          return A.defs + D.rect(80, 18, 220, 18, "url(#baWood)", { r: 6 }) + D.path("M 70 312 Q 190 356 310 312", "rgba(255,255,255,.35)", 4, { extra: 'stroke-dasharray="6 9"' }) + D.line(190, 34, x, y, C.line, 4) + D.circle(x, y, 30, "url(#baBall)", { s: "#7a3a10", sw: 3 }) + A.text(190, 410, "來回一次 2 秒", { size: 26, fill: C.teal }) + last(s, "b") + knob(s, "b", 424, 330);
        },
        anim: (s) => s.run !== null,
        hand: () => [424, 336, 0, -12],
        tasks: (s) => [["看著單擺數一次 30 秒", s.b.length > 0]],
        panel: (s) => ctrl(s, "b") + res(s.b),
      },
    ],
    acts: {
      start(s) { s.run = now(); s.tip = ""; },
      stop(s, key) {
        const t = (now() - s.run) / 1000;
        s.run = null;
        if (t < 5) { s.tip = "太快了，這次<b>不算</b>，再認真數一次"; return; }
        s[key].push(Math.round(t * 10) / 10);
        s[key] = s[key].slice(-3);
        s.tip = key === "b" && s.a.length ? `靠感覺差 <b>${best(s.a).toFixed(1)} 秒</b>，看單擺差 <b>${best(s.b).toFixed(1)} 秒</b>` : `你按在 <b>${t.toFixed(1)} 秒</b>，和同學比一比`;
      },
    },
    quiz: [
      { q: "每個人對時間流逝的感覺都一樣嗎？", opts: ["一樣，所以默數就很準", "不一樣，需要客觀的工具"], a: 1, why: "感覺會受心情和注意力影響，所以要用工具測量。", hint: "和同學比比看，大家按下的時間一樣嗎？" },
      { q: "哪一種現象最適合拿來測量時間？", opts: ["會規律重複的現象", "只發生一次的現象", "變化忽快忽慢的現象"], a: 0, why: "單擺來回、脈搏、日出日落都是規律重複的現象。", hint: "單擺為什麼能幫你數得比較準？" },
      { q: "單擺來回一次 2 秒，量到 30 秒時共來回幾次？", opts: ["10 次", "15 次", "60 次"], a: 1, why: "30 ÷ 2 = 15 次。", hint: "用總時間除以每次的時間。" },
    ],
    win: "時間的國際單位是「秒」。",
  });
})(window);
