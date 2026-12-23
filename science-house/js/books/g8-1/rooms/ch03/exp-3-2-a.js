/**
 * exp-3-2-a.js｜3-2 探究實作一：聲音的產生方式（講義 P.7–8）
 * 音叉放入水中、彈尺、喉嚨發聲：找出共同點「振動」
 */
(function (global) {
  const { define, H, D, tone } = global.ScienceHouse.G8Lab;
  const SRC = {
    fork: { n: "音叉", act: "🔨 敲音叉再放進水裡", see: "水花濺起", feel: "手麻麻的，在振動" },
    ruler: { n: "直尺", act: "📏 用手彈直尺", see: "尺快速上下擺動", feel: "桌邊感覺到振動" },
    throat: { n: "喉嚨", act: "🗣️ 輕輕發出「啊…」", see: "看不太出來", feel: "手指感覺到振動" },
  };

  define({
    id: "g8-1-exp-3-2-a",
    code: "CH3 · 3-2A",
    title: "探究實作｜聲音的產生方式",
    subtitle: "對應講義 P.7–8｜敲音叉、彈直尺、摸喉嚨，會發聲的物體有什麼共同點？",
    state: () => ({ src: "fork", live: 0, seen: {}, common: "" }),
    steps: [
      {
        name: "三種發聲體", kicker: "步驟 1 · 用看的、用摸的、用聽的", title: "讓三種物體發出聲音",
        round: (s) => SRC[s.src].n, premise: (s) => (s.live > 0 ? "發聲中（動作放慢給你看）" : "靜止，沒有聲音"),
        svg: (s) => {
          const on = s.live > 0;
          const a = on ? Math.min(1, s.live / 1.5) : 0;
          const w = Math.sin(s.t * 22) * a;
          const waves = (x, y) => (on ? [0, 1, 2].map((i) => { const r = 30 + ((s.t * 70 + i * 34) % 102); return D.path(`M ${D.n1(x + r * 0.8)} ${D.n1(y - r * 0.6)} A ${D.n1(r)} ${D.n1(r)} 0 0 1 ${D.n1(x + r * 0.8)} ${D.n1(y + r * 0.6)}`, `rgba(255,216,74,${D.n1(1 - r / 150)})`, 4); }).join("") : "");
          if (s.src === "fork") {
            let g = D.path("M 120 186 Q 260 " + (186 + w * 4) + " 400 186 L 400 270 L 120 270 Z", "none", 0, { fill: "rgba(80,170,225,.5)" }) + D.path("M 114 140 L 120 272 L 400 272 L 406 140", "#cfe6f0", 4);
            const d = w * 7;
            g += D.path(`M ${232 - d} 204 L ${240 - d / 2} 100 Q 260 70 ${280 + d / 2} 100 L ${288 + d} 204`, "#c9d5dc", 11) + D.line(260, 82, 260, 26, "#c9d5dc", 11);
            if (on) g += [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const p = (s.t * 1.6 + i * 0.13) % 1; const dir = i % 2 ? 1 : -1; return D.circle(260 + dir * (30 + p * (30 + i * 9)), 186 - Math.sin(p * Math.PI) * (26 + i * 5), 4, "#c8efff"); }).join("");
            return g + waves(300, 110);
          }
          if (s.src === "ruler") {
            const y = 120 + w * 46;
            return D.rect(20, 124, 220, 26, "#a5814c", { r: 3 }) + D.rect(40, 150, 24, 130, "#7b5a34") + D.path(`M 130 118 L 240 118 Q 340 ${118 + (y - 118) * 0.35} 440 ${y}`, "#ffe08a", 11) + D.path("M 150 78 q 26 -14 52 6 l 0 30 l -52 0 Z", "#c99", 2, { fill: "#f5d2b3" }) + waves(420, 120);
          }
          return D.path("M 190 40 Q 270 10 318 60 L 334 108 L 316 116 L 318 146 L 280 150 L 284 200 L 384 262 L 130 262 L 196 196 Q 150 110 190 40 Z", "#8a6a4a", 3, { fill: "#f5d2b3" }) + D.circle(290, 82, 5, "#3a2a20") + D.path(on ? "M 302 124 q 14 -9 16 3 q -4 11 -16 5 Z" : "M 300 126 l 17 0", "#8a3a2a", 3, { fill: "#8a3a2a" }) + D.rect(244 + w * 4, 176, 38, 14, "#e8b893", { r: 7, s: "#8a6a4a" }) + (on ? D.path(`M 236 ${166} q -8 16 0 32 M 290 166 q 8 16 0 32`, "#ff8a5c", 4) : "") + D.text(150, 156, "手指放喉嚨", { size: 15 }) + waves(330, 126);
        },
        anim: (s) => s.live > 0,
        sub: (s) => H.card("觀察紀錄", "發聲前都是靜止的", H.table(["", "看到", "摸到"], Object.keys(SRC).map((k) => [SRC[k].n, s.seen[k] ? SRC[k].see : "—", s.seen[k] ? SRC[k].feel : "—"]))),
        tasks: (s) => [[`三種都試過（${Object.keys(s.seen).length}/3）`, Object.keys(s.seen).length === 3], ["找出共同點", s.common === "v"]],
        panel: (s) => `<div class="kit-three">${Object.keys(SRC).map((k) => H.btn(SRC[k].n, "set", k, { k: "src", active: s.src === k })).join("")}</div>` + H.btn(SRC[s.src].act, "make", null, { kind: "orange" }) + `<div class="kit-q-title" style="margin-top:12px">發出聲音的物體，共同點是？</div>` + H.pick(s, "common", [["m", "都是金屬"], ["v", "都在振動"], ["b", "體積都很大"], ["h", "溫度都升高"]]) + (s.common ? H.pill(s.common === "v" ? "對！聲源快速振動，才會產生聲音。" : "喉嚨、音叉、直尺都符合嗎？再摸摸看。", s.common === "v" ? "success" : "warn") : ""),
      },
    ],
    onInput(s, k) { if (k === "src") s.live = 0; },
    tick(s, dt) {
      if (s.live > 0) { s.live -= dt; if (s.live <= 0) { s.live = 0; return true; } }
      return false;
    },
    acts: {
      make(s) {
        s.live = 2.6; s.seen[s.src] = true;
        if (s.src === "fork") tone({ f: 440, vol: 0.25, dur: 2.4 });
        else if (s.src === "ruler") tone({ f: 95, vol: 0.3, dur: 1.3, type: "triangle" });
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
})(window);
