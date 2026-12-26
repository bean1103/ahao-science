/**
 * exp-5-4.js｜5-4 探究實作一、二：尿尿小童、硫酸銅受熱的顏色變化（講義 P.20–21）｜看圖動手版
 * 把小童拖進熱水、冷水，再淋熱水 → 加熱硫酸銅、滴水看顏色
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;
  const BOY = [260, 262];
  const POT = [90, 80];
  const DROP = [92, 110];
  const next = (s) => ["hot", "cold", "pour"][s.st];
  const start = (s, k) => { if (!s.run && next(s) === k) { s.run = k; s.sec = 0; } };

  function boy(x, y, fill, out) {
    const id = "boyClip";
    return `<clipPath id="${id}"><path d="M ${x - 34} ${y - 24} Q ${x - 48} ${y + 40} ${x - 30} ${y + 74} L ${x + 30} ${y + 74} Q ${x + 48} ${y + 40} ${x + 34} ${y - 24} Z"/></clipPath>` +
      D.circle(x, y - 62, 38, "#eccda3", { s: C.ink, sw: 4 }) + D.path(`M ${x - 36} ${y - 74} Q ${x} ${y - 124} ${x + 36} ${y - 74}`, "#3a2a20", 13) + D.circle(x - 12, y - 60, 5, C.ink) + D.circle(x + 12, y - 60, 5, C.ink) + D.path(`M ${x - 9} ${y - 42} q 9 8 18 0`, C.ink, 3.5) +
      D.path(`M ${x - 34} ${y - 24} Q ${x - 48} ${y + 40} ${x - 30} ${y + 74} L ${x + 30} ${y + 74} Q ${x + 48} ${y + 40} ${x + 34} ${y - 24} Z`, C.ink, 4, { fill: "#eccda3" }) + (fill > 0 ? `<g clip-path="url(#${id})">${D.rect(x - 50, y + 74 - fill * 90, 100, fill * 90, "#4db9ee", { r: 0 })}</g>` : "") + D.circle(x + 30, y + 40, 6, C.ink) +
      (out ? D.path(`M ${x + 34} ${y + 40} q 74 -22 100 104`, "#8fdcff", 10, { extra: `stroke-dasharray="22 12" stroke-dashoffset="${D.n1(-out * 130)}"` }) : "");
  }

  define({
    show: true,
    id: "g8-1-exp-5-4",
    code: "CH5 · 5-4",
    title: "探究實作｜尿尿小童與硫酸銅變色",
    subtitle: "對應講義 P.20–21｜熱會讓體積改變，也會讓物質變色",
    state: () => ({ st: 0, sec: 0, run: "", heat: 0, on: false, drop: false }),
    watch: ["run", "fire", "drop"],
    steps: [
      {
        name: "尿尿小童",
        ask: "空心的小童，為什麼會尿尿？",
        guess: { opts: ["肚子裡的空氣受熱脹大", "陶瓷融化了", "水自己流出來"], right: 0, why: "淋熱水時空氣膨脹，把肚子裡的水擠出來。這是氣體的熱脹冷縮。" },
        say: (s) => (s.run ? { hot: "空氣受熱脹大，從小洞<b>跑出來</b>", cold: "空氣遇冷縮小，把<b>水吸進去</b>", pour: "空氣又脹大，把水<b>擠出來</b>！" }[s.run] : ["先把<b>小童</b>拖進左邊的熱水", "再把<b>小童</b>拖進右邊的冷水", "把<b>熱水壺</b>拖到小童頭上，淋下去", "熱脹冷縮，讓小童<b>尿尿了</b>"][s.st]),
        svg: (s) => {
          const inHot = s.run === "hot";
          const inCold = s.run === "cold";
          let g = A.defs + A.table(414);
          const x = inHot ? 92 : inCold ? 428 : BOY[0];
          const fill = inCold ? Math.min(1, s.sec / 30) * 0.8 : s.st >= 2 ? (s.run === "pour" ? 0.8 - Math.min(0.6, s.sec / 14) : s.st >= 3 ? 0.2 : 0.8) : 0;
          const busy = s.run !== "" || s.st >= 2;
          if (!inHot && !inCold) g += D.rect(210, 340, 100, 74, "url(#baWood)", { r: 8 });
          g += busy ? boy(x, inHot || inCold ? 318 : BOY[1], fill, s.run === "pour" ? s.t : 0) : A.item(s, "boy", BOY, [96, 190], (a, b) => boy(a, b - 6, fill, 0));
          g += A.water(8, 168, 236, 410, "rgba(255,130,92,.55)") + A.glass(8, 168, 206, 410) + A.water(344, 168, 236, 410, "rgba(77,185,238,.55)") + A.glass(344, 168, 206, 410) + A.text(92, 194, "熱水", { size: 27, fill: C.orange }) + A.text(428, 194, "冷水", { size: 27, fill: "#8fdcff" });
          if (inHot) g += A.bubbles(118, 34, 244, 350, s.t, 9);
          if (inCold) g += D.arrow(504, 358, 470, 358, "#fff", 6);
          const kettle = (a, b) => D.rect(a - 42, b - 26, 84, 58, C.orange, { r: 16, s: C.ink, sw: 4 }) + D.path(`M ${a + 40} ${b} L ${a + 72} ${b - 26}`, C.ink, 13) + D.path(`M ${a + 40} ${b} L ${a + 72} ${b - 26}`, C.orange, 7) + D.path(`M ${a - 26} ${b - 28} Q ${a} ${b - 64} ${a + 26} ${b - 28}`, C.ink, 7) + A.text(a, b + 12, "熱水", { size: 25, fill: C.ink });
          if (s.run === "pour") g += `<g transform="rotate(38 190 70)">${kettle(180, 60)}</g>` + [0, 1, 2].map((i) => D.line(246 + i * 14, 98 + ((s.t * 90 + i * 12) % 20), 246 + i * 14, 128 + ((s.t * 90 + i * 12) % 20), C.orange, 7)).join("");
          else if (s.st === 2) g += A.item(s, "pot", POT, [130, 100], kettle);
          return g + (s.run ? A.tag(400, 40, `${Math.floor(s.sec)} 秒`, "orange", { size: 28 }) : "");
        },
        anim: (s) => s.run !== "",
        hand: () => [264, 290, -150, 30],
        drags: {
          boy: A.drop("boy", BOY, [[0, 130, 200, 300], [320, 130, 200, 300]], (s, i) => start(s, i ? "cold" : "hot")),
          pot: A.drop("pot", POT, [140, 20, 240, 200], (s) => start(s, "pour")),
        },
        tasks: (s) => [["泡熱水 15 秒", s.st >= 1], ["泡冷水 30 秒", s.st >= 2], ["淋熱水，看到尿尿", s.st >= 3]],
        panel: (s) => `<div class="kit-three">${[["hot", "泡熱水"], ["cold", "泡冷水"], ["pour", "淋熱水"]].map(([k, n]) => H.btn(n, "run", k, { kind: next(s) === k && !s.run ? "orange" : "", disabled: Boolean(s.run) || next(s) !== k })).join("")}</div>`,
      },
      {
        name: "硫酸銅變色",
        ask: "藍色硫酸銅加熱，變什麼顏色？",
        guess: { opts: ["白色", "黑色", "還是藍色"], right: 0, why: "加熱失去水，變成白色的無水硫酸銅。再碰到水，又變回藍色。" },
        say: (s) => (s.drop ? "加水又<b>變藍</b>了，可以用來檢驗水" : s.heat >= 1 ? "變成<b>白色</b>了！再把<b>水</b>拖過去滴一滴" : s.on ? "水蒸氣跑出來，顏色<b>越來越淡</b>" : "點一下<b>酒精燈</b>，開始加熱"),
        svg: (s) => {
          const k = s.drop ? 0.03 : s.heat;
          let g = A.defs + A.table(414) + D.path("M 356 206 L 506 140", C.ink, 17) + D.path("M 356 206 L 506 140", "#b3c4cd", 11) + D.path("M 150 190 Q 170 270 260 272 Q 350 270 370 190 Z", C.ink, 4, { fill: "url(#baSteel)" });
          const [c1, c2] = [mix([40, 110, 230], [250, 250, 252], k), mix([16, 52, 140], [178, 190, 202], k)];
          for (let r = 0; r < 3; r += 1) for (let i = 0; i < 10 - r * 2; i += 1) g += `<g transform="rotate(${(i * 37 + r * 20) % 40 - 20} ${172 + r * 19 + i * 19} ${186 - r * 17})">${D.rect(162 + r * 19 + i * 19, 176 - r * 17, 21, 20, c1, { r: 3, s: c2, sw: 2 })}</g>`;
          if (s.on) g += A.steam(230, 126, s.t) + A.steam(296, 120, s.t + 0.5) + A.text(420, 80, "水蒸氣", { size: 26, fill: C.soft });
          g += `<g data-act="fire">${A.hit(190, 280, 140, 134)}${A.burner(260, 356, s.on, s.t)}</g>`;
          const water = (x, y) => D.path(`M ${x} ${y - 40} q -34 52 0 74 q 34 -22 0 -74 Z`, C.ink, 4, { fill: "#6fcbff" }) + A.text(x, y + 68, "水", { size: 27 });
          if (s.heat >= 1 && !s.drop) g += A.item(s, "drop", DROP, [76, 126], (x, y) => water(x, y - 10));
          return g + A.tag(90, 340, s.drop ? "又變藍了" : s.heat >= 1 ? "白色" : s.on ? "變淡中" : "藍色", s.heat >= 1 ? "orange" : null, { size: 27 });
        },
        anim: (s) => s.on,
        hand: () => [264, 386, 0, -12],
        drags: { drop: A.drop("drop", DROP, [140, 30, 240, 240], (s) => { s.drop = true; }) },
        tasks: (s) => [["加熱到完全變色", s.heat >= 1], ["滴水，看顏色變化", s.drop]],
        panel: (s) => H.row(H.btn(s.on ? "加熱中…" : "點燃酒精燈", "fire", null, { kind: s.heat < 1 ? "orange" : "", disabled: s.on || s.heat >= 1 }), H.btn("滴一滴水", "drop", null, { kind: s.heat >= 1 && !s.drop ? "orange" : "", disabled: s.heat < 1 || s.drop })),
      },
    ],
    tick(s, dt) {
      if (s.run) {
        s.sec += dt * (s.run === "pour" ? 2.4 : 7);
        const end = { hot: 15, cold: 30, pour: 8 }[s.run];
        if (s.sec >= end) { s.st += 1; s.run = ""; s.sec = 0; return true; }
        return false;
      }
      if (s.on) { s.heat = Math.min(1, s.heat + dt / 4); if (s.heat >= 1) { s.on = false; return true; } }
      return false;
    },
    onStep(s) { s.run = ""; s.sec = 0; s.on = false; },
    acts: { run: start, fire(s) { if (s.heat < 1) s.on = true; }, drop(s) { if (s.heat >= 1) s.drop = true; } },
    quiz: [
      { q: "尿尿小童會尿尿，主要是利用？", opts: ["氣體的熱脹冷縮", "陶瓷會溶化", "水會往高處流"], a: 0, why: "淋熱水後，肚子裡的空氣膨脹，把水擠出來。", hint: "淋熱水時，肚子裡的什麼變大了？" },
      { q: "一般情況下，受熱時體積變化最明顯的是？", opts: ["固體", "液體", "氣體"], a: 2, why: "氣體最明顯，液體其次，固體最不明顯。", hint: "空氣、水、陶瓷，誰造成了噴水？" },
      { q: "加熱藍色硫酸銅晶體，這個過程是？", opts: ["吸熱，屬於化學變化", "放熱，屬於物理變化"], a: 0, why: "吸收熱量，藍色含水硫酸銅變成白色無水硫酸銅，是新物質。", hint: "有沒有持續加熱？有沒有變成不同的物質？" },
      { q: "怎麼知道一滴透明液體裡有沒有水？", opts: ["滴在白色無水硫酸銅上，看有沒有變藍", "用手摸摸看", "看它是不是透明"], a: 0, why: "無水硫酸銅遇水會變藍。", hint: "步驟 2 最後滴水發生什麼事？" },
    ],
    win: "凹掉的乒乓球泡熱水會鼓起來，也是同樣的道理。",
  });
})(window);
