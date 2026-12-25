/**
 * exp-1-1-b.js｜1-1 探究實作 5：時間感覺都一樣嗎？（講義 P.17）
 * 心裡默數 30 秒 → 看單擺數 30 秒，比較誤差，理解「週期性現象」可以測時間
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const now = () => global.performance.now();

  function stage(pendulum) {
    return (s) => {
      let g = "";
      const running = s.run !== null;
      if (pendulum) {
        const el = running ? (now() - s.run) / 1000 : 0;
        const a = 0.32 * Math.cos(Math.PI * el);
        const x = 260 + Math.sin(a) * 190;
        const y = 30 + Math.cos(a) * 190;
        g += D.rect(200, 20, 120, 12, "#a5814c") + D.path("M 190 212 Q 260 238 330 212", "rgba(255,255,255,.25)", 2, { extra: 'stroke-dasharray="4 6"' }) + D.line(260, 32, x, y, "#dcebf5", 2.5) + D.circle(x, y, 18, "#ffd84a", { s: "#fff" });
        g += D.text(260, 272, "這個單擺來回一次剛好 2 秒", { size: 17, fill: "#b7d3e3" });
      } else {
        g += D.circle(260, 140, 86, "#f5e3cf", { s: "#8a6a4a", sw: 3 }) + D.path("M 176 120 Q 190 44 260 48 Q 330 44 344 120 Q 300 84 260 88 Q 220 84 176 120 Z", "#3a2a20", 2, { fill: "#3a2a20" });
        g += running ? D.path("M 214 146 q 14 10 28 0 M 278 146 q 14 10 28 0", "#3a2a20", 4) : D.circle(228, 146, 7, "#3a2a20") + D.circle(292, 146, 7, "#3a2a20");
        g += D.path("M 240 186 q 20 12 40 0", "#b0563f", 4);
        g += D.text(260, 268, running ? "默數中…覺得滿 30 秒就按停止" : "準備好就按開始，數的時候不要看時鐘", { size: 18, fill: running ? "#ffd84a" : "#b7d3e3" });
      }
      return g;
    };
  }
  const res = (list) => (list.length ? H.table(["次數", "你按下的時間", "和 30 秒差"], list.map((x, i) => [i + 1, `${x.toFixed(1)} 秒`, `${Math.abs(x - 30).toFixed(1)} 秒`])) : "");
  const ctrl = (s, key) => H.btn(s.run === null ? "▶ 開始" : "■ 我覺得 30 秒到了", s.run === null ? "start" : "stop", key, { kind: s.run === null ? "teal" : "orange" });
  const best = (l) => Math.min(...l.map((x) => Math.abs(x - 30)));

  define({
    id: "g8-1-exp-1-1-b",
    code: "CH1 · 1-1B",
    title: "探究實作｜時間感覺都一樣嗎？",
    subtitle: "對應講義 P.17｜先靠感覺數 30 秒，再靠單擺數 30 秒，看哪一種準",
    state: () => ({ run: null, a: [], b: [], tip: "" }),
    onStep(s) { s.run = null; s.tip = ""; },
    steps: [
      {
        name: "靠感覺數", kicker: "步驟 1 · 閉上眼睛默數", title: "你心裡的 30 秒有多長？",
        round: "心裡默數", premise: "目標 30 秒", svg: stage(false),
        tasks: (s) => [["靠感覺數一次 30 秒", s.a.length > 0]],
        panel: (s) => ctrl(s, "a") + (s.tip ? H.pill(s.tip) : "") + res(s.a),
      },
      {
        name: "靠單擺數", kicker: "步驟 2 · 找會規律重複的現象幫忙", title: "看單擺來回，再數一次 30 秒",
        round: "單擺計時", premise: "來回一次 2 秒", svg: stage(true), anim: (s) => s.run !== null,
        tasks: (s) => [["看著單擺數一次 30 秒", s.b.length > 0]],
        panel: (s) => H.desc("30 秒等於單擺來回幾次？先算好再開始。") + ctrl(s, "b") + (s.tip ? H.pill(s.tip) : "") + res(s.b),
      },
    ],
    acts: {
      start(s) { s.run = now(); s.tip = ""; },
      stop(s, key) {
        const t = (now() - s.run) / 1000;
        s.run = null;
        if (t < 5) { s.tip = "太快了，這次不算，請認真數一次。"; return; }
        s[key].push(Math.round(t * 10) / 10);
        s[key] = s[key].slice(-3);
        s.tip = key === "b" && s.a.length ? `靠感覺最接近時差 ${best(s.a).toFixed(1)} 秒，看單擺差 ${best(s.b).toFixed(1)} 秒。` : `你按在 ${t.toFixed(1)} 秒！可以再試一次，也可以和同學比一比。`;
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
