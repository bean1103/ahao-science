/**
 * exp-3-2-a.js｜3-2 探究實作一：聲音的產生方式（講義 P.7–8）｜看圖動手版
 * 三種發聲體並排，點一下就發聲，找出共同點「振動」
 */
(function (global) {
  const { define, H, D, tone } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const SRC = {
    fork: { n: "音叉", x: 90, see: "水花濺起", feel: "手麻麻的" },
    ruler: { n: "直尺", x: 260, see: "上下快速擺動", feel: "桌邊在振動" },
    throat: { n: "喉嚨", x: 430, see: "看不太出來", feel: "手指感覺到振動" },
  };
  const waves = (x, y, t, a) => [0, 1, 2].map((i) => { const p = (t * 0.9 + i / 3) % 1; const r = 20 + p * 60; return D.path(`M ${D.n1(x - r * 0.8)} ${D.n1(y - r * 0.6)} A ${D.n1(r)} ${D.n1(r)} 0 0 1 ${D.n1(x + r * 0.8)} ${D.n1(y - r * 0.6)}`, C.orange, 5, { extra: `opacity="${D.n1((1 - p) * a)}"` }); }).join("");

  define({
    show: true,
    id: "g8-1-exp-3-2-a",
    code: "CH3 · 3-2A",
    title: "探究實作｜聲音的產生方式",
    subtitle: "對應講義 P.7–8｜敲音叉、彈直尺、摸喉嚨，會發聲的物體有什麼共同點？",
    state: () => ({ live: { fork: 0, ruler: 0, throat: 0 }, last: "", seen: {} }),
    watch: ["make"],
    steps: [
      {
        name: "三種發聲體",
        ask: "會發聲的東西，有什麼共同點？",
        guess: { opts: ["都是金屬", "都在振動", "體積都很大"], right: 1, why: "音叉、直尺、喉嚨材料都不同，但發聲時都在振動。" },
        say: (s) => (s.last ? `${SRC[s.last].n}：${SRC[s.last].see}，<b>${SRC[s.last].feel}</b>` : "一個一個<b>點點看</b>，看它怎麼動"),
        svg: (s) => {
          const on = (k) => Math.min(1, s.live[k] / 1.2);
          const w = Math.sin(s.t * 22);
          let g = A.defs;
          Object.keys(SRC).forEach((k) => { const { x, n } = SRC[k]; g += `<g data-act="make" data-v="${k}">${D.rect(x - 80, 10, 160, 366, s.live[k] ? "rgba(255,157,77,.16)" : "rgba(255,255,255,.06)", { r: 18, s: s.live[k] ? C.orange : "rgba(255,255,255,.2)", sw: 3 })}`; g += part[k](x, w * on(k), s, on(k)) + (on(k) ? waves(x + (k === "ruler" ? 30 : 0), 88, s.t, on(k)) : "") + "</g>" + A.tag(x, 408, `${s.seen[k] ? "✓ " : ""}${n}`, s.seen[k] ? "teal" : "orange", { size: 27 }); });
          return g;
        },
        anim: (s) => Object.values(s.live).some((v) => v > 0),
        hand: () => [94, 200, 0, -14],
        sub: (s) => H.table(["", "看到", "摸到"], Object.keys(SRC).map((k) => [SRC[k].n, s.seen[k] ? SRC[k].see : "—", s.seen[k] ? SRC[k].feel : "—"])),
        tasks: (s) => [[`三種都試過（${Object.keys(s.seen).length}/3）`, Object.keys(s.seen).length === 3]],
        panel: () => `<div class="kit-three">${[["fork", "敲音叉"], ["ruler", "彈直尺"], ["throat", "說「啊」"]].map(([k, n]) => H.btn(n, "make", k)).join("")}</div>`,
      },
    ],
    tick(s, dt) {
      let full = false;
      Object.keys(s.live).forEach((k) => { if (s.live[k] > 0) { s.live[k] = Math.max(0, s.live[k] - dt); if (!s.live[k]) full = true; } });
      return full;
    },
    acts: {
      make(s, k) {
        s.live[k] = 2.6; s.seen[k] = true; s.last = k;
        if (k === "fork") tone({ f: 440, vol: 0.25, dur: 2.4 });
        else if (k === "ruler") tone({ f: 95, vol: 0.3, dur: 1.3, type: "triangle" });
        else { tone({ f: 200, vol: 0.12, dur: 2, type: "sawtooth", decay: false }); tone({ f: 800, vol: 0.05, dur: 2, decay: false }); }
      },
    },
    quiz: [
      { q: "敲過的音叉放進水裡，水花濺起來，這說明？", opts: ["音叉很燙", "音叉正在振動", "水會發出聲音"], a: 1, why: "振動推動水，水花就濺起來。", hint: "沒有敲的音叉放進水裡，會濺水花嗎？" },
      { q: "用手握住正在響的音叉，聲音會怎樣？", opts: ["停止，因為振動停了", "變大聲", "沒有影響"], a: 0, why: "振動停止，聲音也跟著停止。", hint: "聲音是靠什麼產生的？" },
      { q: "說話時，我們靠身體哪個部位振動發聲？", opts: ["牙齒", "聲帶", "耳膜"], a: 1, why: "空氣通過喉嚨，使聲帶振動。", hint: "發「啊」時，手指放在哪裡有感覺？" },
    ],
    win: "有聲音，就一定有東西在振動。",
  });

  /* ---------- 三個東西的畫法：w 為 -1~1 的擺動 ---------- */
  const part = {
    fork(x, w, s, on) {
      const d = w * 8;
      let g = A.water(x - 62, 124, 286, 362) + D.path(`M ${x - 24 - d} 318 L ${x - 20 - d / 2} 190 Q ${x} 150 ${x + 20 + d / 2} 190 L ${x + 24 + d} 318`, C.ink, 19) + D.line(x, 168, x, 112, C.ink, 19) + D.path(`M ${x - 24 - d} 318 L ${x - 20 - d / 2} 190 Q ${x} 150 ${x + 20 + d / 2} 190 L ${x + 24 + d} 318`, "#c9d5dc", 13) + D.line(x, 168, x, 112, "#c9d5dc", 13);
      if (on) g += Array.from({ length: 10 }, (_, i) => { const p = (s.t * 1.5 + i * 0.13) % 1; const dir = i % 2 ? 1 : -1; return D.circle(x + dir * (18 + p * (14 + i * 3)), 284 - Math.sin(p * Math.PI) * (24 + i * 6), 6, "#c8efff"); }).join("");
      return g + A.glass(x - 62, 124, 236, 362);
    },
    ruler(x, w) {
      const y = 246 + w * 60;
      return D.rect(x - 78, 254, 70, 20, "url(#baWood)", { r: 4 }) + D.rect(x - 66, 274, 16, 90, "#7b5a34") + D.path(`M ${x - 66} 246 L ${x - 10} 246 Q ${x + 34} ${246 + w * 20} ${x + 70} ${D.n1(y)}`, C.ink, 19) + D.path(`M ${x - 66} 246 L ${x - 10} 246 Q ${x + 34} ${246 + w * 20} ${x + 70} ${D.n1(y)}`, "#ffe08a", 13) + D.rect(x - 68, 206, 48, 34, "#ffe3c2", { r: 14, s: C.ink, sw: 3.5 });
    },
    throat(x, w, s, on) {
      return D.path(`M ${x - 40} 366 L ${x - 34} 290 Q ${x - 70} 240 ${x - 60} 176 Q ${x - 40} 118 ${x + 14} 124 Q ${x + 52} 134 ${x + 48} 186 L ${x + 62} 214 L ${x + 48} 222 L ${x + 48} 250 Q ${x + 46} 268 ${x + 14} 264 L ${x + 16} 300 L ${x + 36} 366 Z`, C.ink, 4, { fill: "#ffe3c2" }) + D.circle(x + 26, 180, 6, C.ink) + (on ? D.circle(x + 40, 240, 9, "#8a3a2a", { s: C.ink }) : D.line(x + 32, 240, x + 48, 240, C.ink, 4)) + D.rect(x - 4 + w * 6, 288, 72, 22, "#f3c9a0", { r: 11, s: C.ink, sw: 3.5 }) + (on ? D.path(`M ${x - 18} 280 q -10 18 0 36 M ${x - 30} 274 q -14 24 0 48`, C.orange, 5) : "");
    },
  };
})(window);
