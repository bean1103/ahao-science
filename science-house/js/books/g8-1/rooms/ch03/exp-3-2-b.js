/**
 * exp-3-2-b.js｜3-2 聲音的傳播（講義 P.8–9）
 * 抽掉玻璃罩的空氣 → 水中的鬧鐘、貼在桌面的耳朵 → 固液氣音速賽跑
 */
(function (global) {
  const { define, H, D, tone } = global.ScienceHouse.G8Lab;
  const M = [["空氣（氣體）", 340, "#9fd0ff"], ["水（液體）", 1500, "#5bb8f0"], ["鋼鐵（固體）", 5000, "#ffd84a"]];
  const LEN = 1500;
  const clock = (x, y, t, on) => `<g transform="rotate(${on ? D.n1(Math.sin(t * 40) * 5) : 0} ${x} ${y})">${D.circle(x, y, 32, "#fff", { s: "#e07a5f", sw: 6 })}${D.circle(x - 22, y - 32, 10, "#e07a5f")}${D.circle(x + 22, y - 32, 10, "#e07a5f")}${D.line(x, y, x, y - 18, "#172b3a", 4)}${D.line(x, y, x + 13, y + 5, "#172b3a", 4)}</g>`;
  const loud = (x, y, v) => Array.from({ length: 8 }, (_, i) => D.rect(x + i * 15, y - 8 - i * 5, 10, 8 + i * 5, i < Math.round(v * 8) ? "#7ee3bd" : "rgba(255,255,255,.15)", { r: 2 })).join("");

  define({
    id: "g8-1-exp-3-2-b",
    code: "CH3 · 3-2B",
    title: "探究實作｜聲音要靠什麼傳播？",
    subtitle: "對應講義 P.8–9｜抽掉空氣、泡進水裡、耳朵貼桌面，聽聽看",
    state: () => ({ air: 100, ring: true, low: false, back: false, where: "", seen: {}, race: -1, done: false }),
    onStep(s) { s.where = ""; if (s.race >= 0 && !s.done) s.race = -1; },
    steps: [
      {
        name: "抽掉空氣", kicker: "步驟 1 · 玻璃罩裡的鬧鐘", title: "慢慢抽氣，鈴聲會怎麼變？",
        round: "抽氣玻璃罩", premise: (s) => `罩內空氣 ${s.air}%`,
        svg: (s) => {
          let g = D.path("M 130 250 L 130 130 Q 130 40 230 40 Q 330 40 330 130 L 330 250", "#cfe6f0", 5, { fill: "rgba(255,255,255,.05)" }) + D.rect(110, 250, 240, 16, "#7d95a3") + D.path("M 350 258 L 410 258 L 410 216", "#7d95a3", 8) + D.rect(386, 178, 48, 40, "#5d7684") + D.text(410, 204, "幫浦", { size: 14 });
          g += Array.from({ length: Math.round(s.air * 0.6) }, (_, i) => D.circle(144 + ((i * 0.618) % 1) * 172, 78 + ((i * 0.383 + 0.2) % 1) * 164, 2.6, "#9fd0ff")).join("");
          g += clock(230, 206, s.t, true) + D.text(440, 60, "聽到的音量") + loud(382, 130, s.air / 100);
          return g + D.text(230, 290, "藍點代表空氣粒子", { fill: "#9fd0ff", size: 14 });
        },
        anim: true,
        tasks: (s) => [["抽到幾乎沒有空氣", s.low], ["再把空氣放回去", s.back]],
        panel: (s) => H.slider(s, "air", "罩內的空氣", 0, 100, 5, "%") + H.btn("🔔 聽聽現在的鈴聲", "bell", null, { kind: "orange" }) + H.pill(s.air <= 5 ? "鬧鐘還在振動，可是幾乎聽不到了！沒有介質，聲音傳不出來。" : s.air < 60 ? "空氣變少，鈴聲越來越小。" : "空氣充足，鈴聲很清楚。"),
      },
      {
        name: "水和桌面", kicker: "步驟 2 · 液體和固體呢？", title: "把鬧鐘泡進水裡、把耳朵貼在桌上",
        round: "液體與固體", premise: "鬧鐘先用夾鏈袋密封",
        svg: (s) => {
          let g = D.line(260, 20, 260, 280, "rgba(255,255,255,.2)", 2);
          g += D.beaker(40, 60, 180, 200, s.where === "water" || s.seen.water ? 0.8 : 0.8, "rgba(80,170,225,.5)") + clock(130, 186, s.t, s.where === "water");
          if (s.where === "water") g += [0, 1, 2].map((i) => D.circle(130, 186, 44 + ((s.t * 50 + i * 28) % 84), "none", { s: "rgba(255,216,74,.55)", sw: 3 })).join("");
          g += D.rect(280, 190, 224, 18, "#a5814c", { r: 3 }) + D.rect(296, 208, 14, 72, "#7b5a34") + D.rect(474, 208, 14, 72, "#7b5a34") + D.circle(330, 160, 30, "#f5d2b3", { s: "#8a6a4a" }) + D.path("M 300 156 Q 304 122 336 128 Q 362 134 360 160 Q 340 142 300 156 Z", "#3a2a20", 1, { fill: "#3a2a20" }) + D.path("M 336 180 q 10 -10 14 2", "#8a6a4a", 3);
          const k = s.where === "table" ? Math.abs(Math.sin(s.t * 8)) * 16 : 16;
          g += D.path(`M 440 ${166 - k} q 22 -8 30 8 l -8 ${10} l -22 2 Z`, "#8a6a4a", 2, { fill: "#f5d2b3" });
          if (s.where === "table") g += [0, 1, 2].map((i) => D.circle(440 - ((s.t * 120 + i * 32) % 96), 199, 5, "#ffd84a")).join("");
          return g + D.text(130, 288, "水中的鬧鐘", { size: 16 }) + D.text(392, 288, "敲桌面、貼著聽", { size: 16 });
        },
        anim: (s) => s.where !== "",
        tasks: (s) => [["聽水中的鬧鐘", Boolean(s.seen.water)], ["聽敲桌面的聲音", Boolean(s.seen.table)]],
        panel: (s) => H.row(H.btn("💧 鬧鐘放水裡", "med", "water", { active: s.where === "water" }), H.btn("👂 耳朵貼桌面", "med", "table", { active: s.where === "table" })) + (s.where ? H.pill(s.where === "water" ? "還是聽得到，只是聲音比較悶：液體能傳遞聲音。" : "敲桌聲比在空氣中聽更清楚：固體能傳遞聲音。", "success") : ""),
      },
      {
        name: "音速賽跑", kicker: `步驟 3 · 同樣跑 ${LEN} 公尺`, title: "聲音在哪一種介質跑最快？",
        round: "固體、液體、氣體", premise: "放慢 2 倍播放",
        svg: (s) => {
          const t = Math.max(0, s.race);
          return M.map(([n, v, c], i) => {
            const y = 70 + i * 82;
            const p = Math.min(1, (v * t) / LEN);
            return D.text(30, y - 18, `${n}　約 ${v} m/s`, { a: "start", size: 16 }) + D.rect(30, y - 6, 440, 14, "rgba(255,255,255,.14)", { r: 7 }) + D.rect(30, y - 6, 440 * p, 14, c, { r: 7 }) + D.circle(30 + 440 * p, y + 1, 12, c, { s: "#fff" }) + (p >= 1 ? D.text(496, y + 7, `${(LEN / v).toFixed(1)} 秒`, { a: "end", size: 14, fill: "#fff" }) : "");
          }).join("");
        },
        anim: (s) => s.race >= 0 && !s.done,
        tasks: (s) => [["跑完一次比賽", s.done]],
        panel: (s) => H.btn(s.race >= 0 && !s.done ? "比賽中…" : "🏁 開始賽跑", "race", null, { kind: "orange", disabled: s.race >= 0 && !s.done }) + (s.done ? H.pill("一般來說：固體 ＞ 液體 ＞ 氣體。", "success") : ""),
      },
    ],
    onInput(s) { if (s.air <= 5) s.low = true; if (s.low && s.air >= 80) s.back = true; },
    tick(s, dt) {
      if (s.step === 2) { s.race += dt / 2; if (s.race >= LEN / 340) { s.done = true; return true; } }
      return false;
    },
    acts: {
      bell(s) { tone({ f: 1050, vol: 0.18 * (s.air / 100) ** 2, dur: 1.2, type: "square" }); },
      med(s, v) { s.where = v; s.seen[v] = true; if (v === "water") tone({ f: 520, vol: 0.1, dur: 1.4 }); else tone({ f: 140, vol: 0.3, dur: 0.25, type: "triangle" }); },
      race(s) { s.race = 0; s.done = false; },
    },
    quiz: [
      { q: "玻璃罩接近真空時聽不到鈴聲，是因為？", opts: ["鬧鐘停了", "沒有介質可以傳遞聲音", "玻璃變厚了"], a: 1, why: "聲波需要介質，真空不能傳聲。", hint: "空氣放回去以後，聲音有回來嗎？" },
      { q: "聲波需要靠介質傳播，所以屬於？", opts: ["力學波", "非力學波"], a: 0, why: "需要介質的波叫力學波；光波不需要介質。", hint: "繩波、水波也需要介質，它們是哪一類？" },
      { q: "太空人在月球表面要怎麼交談？", opts: ["直接大聲喊", "用無線電通訊", "拍手打暗號最清楚"], a: 1, why: "月球沒有空氣，聲音傳不出去，要靠不需介質的電磁波。", hint: "月球表面有空氣嗎？" },
      { q: "一般來說，聲音在哪一種狀態的物質傳得最快？", opts: ["氣體", "液體", "固體"], a: 2, why: "固體 ＞ 液體 ＞ 氣體。", hint: "看步驟 3 誰最先到終點。" },
    ],
    win: "耳朵貼在鐵軌上，能比空氣更早聽到火車聲（但很危險，別嘗試！）。",
  });
})(window);
