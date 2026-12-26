/**
 * exp-3-2-b.js｜3-2 聲音的傳播（講義 P.8–9）｜看圖動手版
 * 按幫浦抽掉玻璃罩的空氣 → 鬧鐘放水裡、敲桌面 → 固液氣音速賽跑
 */
(function (global) {
  const { define, H, D, tone } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const M = [["空氣", 340, C.soft], ["水", 1500, "#5bb8f0"], ["鋼鐵", 5000, C.orange]];
  const LEN = 1500;
  const clock = (x, y, t, on) => `<g transform="rotate(${on ? D.n1(Math.sin(t * 40) * 5) : 0} ${D.n1(x)} ${D.n1(y)})">${D.circle(x - 30, y - 42, 15, C.orange, { s: C.ink, sw: 3 })}${D.circle(x + 30, y - 42, 15, C.orange, { s: C.ink, sw: 3 })}${D.line(x - 26, y + 34, x - 36, y + 50, C.ink, 7)}${D.line(x + 26, y + 34, x + 36, y + 50, C.ink, 7)}${D.circle(x, y, 44, "#fff", { s: C.orange, sw: 9 })}${D.line(x, y, x, y - 26, C.ink, 5)}${D.line(x, y, x + 18, y + 8, C.ink, 5)}</g>`;
  const loud = (x, y, v) => Array.from({ length: 6 }, (_, i) => D.rect(x + i * 20, y - 14 - i * 11, 14, 14 + i * 11, i < Math.round(v * 6) ? C.teal : "rgba(255,255,255,.15)", { r: 3 })).join("");
  const CK = [96, 96];
  const ring = (s) => tone({ f: 1050, vol: Math.max(0.0002, 0.18 * (s.air / 100) ** 2), dur: 1.2, type: "square" });
  const intoWater = (s) => { s.where = "water"; s.seen.water = true; tone({ f: 520, vol: 0.1, dur: 1.4 }); };

  define({
    show: true,
    id: "g8-1-exp-3-2-b",
    code: "CH3 · 3-2B",
    title: "探究實作｜聲音要靠什麼傳播？",
    subtitle: "對應講義 P.8–9｜抽掉空氣、泡進水裡、耳朵貼桌面，聽聽看",
    state: () => ({ air: 100, low: false, back: false, where: "", seen: {}, race: -1, done: false }),
    onStep(s) { s.where = ""; if (s.race >= 0 && !s.done) s.race = -1; },
    watch: ["pump", "refill", "med", "race"],
    steps: [
      {
        name: "抽掉空氣",
        ask: "把空氣抽光，還聽得到鬧鐘嗎？",
        guess: { opts: ["一樣大聲", "越來越小聲，最後聽不到", "變更大聲"], right: 1, why: "聲音要靠介質傳播。沒有空氣，鬧鐘還在振動，聲音卻傳不出來。" },
        say: (s) => (s.back ? "空氣回來，<b>聲音也回來了</b>" : s.low ? "鬧鐘還在振動，可是<b>聽不到了</b>。把空氣放回去" : s.air < 100 ? "藍點變少，<b>聲音變小</b>，繼續抽" : "一直點右邊的<b>幫浦</b>，把空氣抽出來"),
        svg: (s) => {
          let g = A.defs + A.table(410) + D.path("M 40 392 L 40 190 Q 40 40 180 40 Q 320 40 320 190 L 320 392", C.line, 7, { fill: "rgba(255,255,255,.06)" }) + D.rect(22, 392, 316, 20, "url(#baSteel)", { r: 7 });
          g += Array.from({ length: Math.round(s.air * 0.7) }, (_, i) => D.circle(60 + D.rnd(i, 0) * 240 + Math.sin(s.t * 2 + i) * 4, 96 + D.rnd(i, 1) * 280 + Math.cos(s.t * 2 + i * 2) * 4, 5, "#9fd0ff")).join("");
          g += clock(180, 320, s.t, true) + A.text(430, 42, "聽到的音量", { size: 24 }) + loud(372, 140, s.air / 100);
          const p = s.pumpT > 0 ? 40 * Math.sin((s.pumpT / 0.5) * Math.PI) : 0;
          g += D.path("M 338 402 L 430 402 L 430 390", "#8aa3b0", 12) + `<g data-act="pump">${A.hit(370, 180, 130, 220)}${D.rect(424, 226 + p, 12, 90, "#dbe6ec", { r: 3, s: C.ink })}${D.rect(386, 206 + p, 88, 24, C.orange, { r: 9, s: C.ink, sw: 3.5 })}${D.rect(398, 290, 64, 104, "url(#baSteel)", { r: 8, s: C.ink, sw: 3.5 })}${A.text(430, 352, "幫浦", { size: 24, fill: C.ink })}</g>`;
          return g + A.tag(180, 104, `空氣 ${s.air}%`, s.air ? null : "orange", { size: 24 });
        },
        anim: true,
        hand: () => [434, 222, 0, 26],
        tasks: (s) => [["把空氣抽光", s.low], ["再把空氣放回去", s.back]],
        panel: (s) => H.row(H.btn("抽一下", "pump", null, { kind: s.low ? "" : "orange", disabled: s.air === 0 }), H.btn("放空氣回去", "refill", null, { kind: s.low && !s.back ? "orange" : "", disabled: s.air === 100 })),
      },
      {
        name: "水和桌面",
        ask: "聲音可以在水裡、桌子裡傳嗎？",
        guess: { opts: ["都可以", "只有水可以", "都不行，只能靠空氣"], right: 0, why: "水和桌子也是介質。固體、液體、氣體都能傳遞聲音。" },
        say: (s) => (s.where === "water" ? "還是<b>聽得到</b>，只是比較悶" : s.where === "table" ? "敲桌聲<b>更清楚</b>了" : "把<b>鬧鐘</b>拖進水裡，再點右邊的<b>拳頭</b>敲桌面"),
        svg: (s) => {
          const inn = Boolean(s.seen.water);
          let g = A.defs + A.water(20, 200, 200, 408) + (inn ? clock(120, 322, s.t, s.where === "water") : "") + (s.where === "water" ? [0, 1, 2].map((i) => { const p = (s.t * 0.7 + i / 3) % 1; return D.circle(120, 312, 56 + p * 40, "none", { s: C.orange, sw: 5, extra: `opacity="${D.n1(1 - p)}"` }); }).join("") : "") + A.glass(20, 200, 176, 408);
          if (!inn) g += A.item(s, "clock", CK, [104, 116], (x, y) => clock(x, y, s.t, true));
          g += D.rect(262, 280, 250, 24, "url(#baWood)", { r: 5 }) + D.rect(280, 304, 20, 106, "#7b5a34") + D.rect(478, 304, 20, 106, "#7b5a34");
          g += D.circle(322, 236, 44, "#ffe3c2", { s: C.ink, sw: 4 }) + D.path("M 278 236 Q 276 186 324 188 Q 368 192 366 234 Q 340 208 278 236 Z", C.ink, 3, { fill: "#3a2a20" }) + D.path("M 324 262 q 12 -14 20 0", C.ink, 5) + D.circle(346, 232, 5, C.ink);
          const k = s.where === "table" ? Math.abs(Math.sin(s.t * 8)) * 26 : 30;
          g += `<g data-act="med" data-v="table">${A.hit(410, 180, 100, 120)}${D.rect(436, 226 - k, 58, 46, "#ffe3c2", { r: 15, s: C.ink, sw: 4 })}${[448, 462, 476].map((x) => D.line(x, 250 - k, x, 266 - k, C.ink, 2.5)).join("")}</g>`;
          if (s.where === "table") g += [0, 1, 2].map((i) => D.circle(450 - ((s.t * 130 + i * 36) % 110), 292, 7, C.orange)).join("");
          return g + A.text(120, 398, "液體", { size: 25, fill: "#fff" }) + A.text(388, 350, "固體", { size: 25, fill: s.seen.table ? C.teal : C.soft });
        },
        anim: (s) => s.where !== "",
        hand: () => [102, 110, 20, 180],
        drags: { clock: A.drop("clock", CK, [10, 170, 240, 260], intoWater) },
        tasks: (s) => [["聽水裡的鬧鐘", Boolean(s.seen.water)], ["聽敲桌面的聲音", Boolean(s.seen.table)]],
        panel: (s) => H.row(H.btn("鬧鐘放水裡", "med", "water", { active: s.where === "water" }), H.btn("敲桌面", "med", "table", { active: s.where === "table" })),
      },
      {
        name: "音速賽跑",
        ask: "聲音在哪裡跑最快？",
        guess: { opts: ["空氣", "水", "鋼鐵"], right: 2, why: "一般來說，固體 ＞ 液體 ＞ 氣體。" },
        say: (s) => (s.done ? "同樣 1500 公尺，<b>鋼鐵</b>只要 0.3 秒" : s.race >= 0 ? "看誰先到終點" : "點<b>開始</b>，同樣跑 1500 公尺（放慢 2 倍）"),
        svg: (s) => {
          const t = Math.max(0, s.race);
          let g = A.defs + D.line(462, 24, 462, 336, "#fff", 5, 'stroke-dasharray="10 9"') + A.text(488, 186, "終", { size: 25 }) + A.text(488, 216, "點", { size: 25 });
          M.forEach(([n, v, c], i) => {
            const y = 88 + i * 104;
            const p = Math.min(1, (v * t) / LEN);
            g += A.text(22, y - 32, `${n}`, { a: "start", size: 27, fill: c }) + A.text(110, y - 32, `每秒 ${v} 公尺`, { a: "start", size: 23, fill: C.soft }) + D.rect(22, y - 12, 440, 26, "rgba(255,255,255,.13)", { r: 13 }) + D.rect(22, y - 12, 26 + 414 * p, 26, c, { r: 13 }) + D.circle(40 + 414 * p, y + 1, 20, c, { s: "#fff", sw: 4 });
            if (p >= 1) g += A.tag(388, y - 42, `${(LEN / v).toFixed(1)} 秒`, i === 2 ? "orange" : "teal", { size: 24 });
          });
          return g + (s.race < 0 || s.done ? `<g data-act="race">${D.rect(170, 366, 180, 60, C.orange, { r: 30, s: "#fff", sw: 4 })}${A.text(260, 407, s.done ? "再跑一次" : "開始", { size: 28, fill: C.ink })}</g>` : "");
        },
        anim: (s) => s.race >= 0 && !s.done,
        hand: () => [264, 398, 0, -10],
        tasks: (s) => [["跑完一次比賽", s.done]],
        panel: (s) => H.btn(s.race >= 0 && !s.done ? "比賽中…" : "開始賽跑", "race", null, { kind: "orange", disabled: s.race >= 0 && !s.done }),
      },
    ],
    tick(s, dt) {
      if (s.step === 0 && s.pumpT > 0) { s.pumpT = Math.max(0, s.pumpT - dt); return false; }
      if (s.step === 2) { s.race += dt / 2; if (s.race >= LEN / 340) { s.done = true; return true; } }
      return false;
    },
    acts: {
      pump(s) { s.air = Math.max(0, s.air - 20); s.pumpT = 0.5; if (s.air === 0) s.low = true; ring(s); },
      refill(s) { s.air = 100; if (s.low) s.back = true; ring(s); },
      med(s, v) { if (v === "water") { intoWater(s); return; } s.where = v; s.seen[v] = true; tone({ f: 140, vol: 0.3, dur: 0.25, type: "triangle" }); },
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
