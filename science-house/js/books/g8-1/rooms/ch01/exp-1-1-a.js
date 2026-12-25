/**
 * exp-1-1-a.js｜1-1 探究實作 4：全能估量王（講義 P.16–17）
 * 上皿天平歸零 → 左物右碼、先大後小 → 和電子天平比誤差
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const W = [50, 20, 10, 5, 2, 2, 1, 0.5, 0.2, 0.2, 0.1];
  const OBJ = {
    eraser: { name: "橡皮擦", m: 18.6, e: 18.63, color: "#f6b7c4" },
    tape: { name: "立可帶", m: 12.8, e: 12.78, color: "#8fd0e8" },
  };
  const sum = (s) => Math.round(s.on.reduce((a, i) => a + W[i], 0) * 10) / 10;
  const diff = (s) => (s.step === 0 ? s.knob * 0.4 : Math.round((sum(s) - OBJ[s.obj].m) * 10) / 10);

  function balance(s) {
    const d = diff(s);
    const ang = Math.max(-11, Math.min(11, d * (Math.abs(d) < 1 ? 6 : 3)));
    const rad = (ang * Math.PI) / 180;
    const ly = 150 - Math.sin(rad) * 150;
    const ry = 150 + Math.sin(rad) * 150;
    const pan = (x, y) => D.line(x, y, x, y - 22, "#d8c38a", 5) + D.path(`M ${x - 62} ${y - 28} Q ${x} ${y - 8} ${x + 62} ${y - 28} Z`, "#f7e7b8", 2, { fill: "#d8c38a" });
    let g = D.rect(150, 262, 220, 20, "#7b5a34", { r: 8 }) + D.rect(252, 146, 16, 118, "#a5814c", { r: 4 });
    g += D.path("M 222 250 A 90 90 0 0 1 298 250", "#eaf4f9", 2);
    for (let i = -4; i <= 4; i += 1) {
      const a = (i * 5 * Math.PI) / 180;
      g += D.line(260 + Math.sin(a) * 98, 150 + Math.cos(a) * 98, 260 + Math.sin(a) * 106, 150 + Math.cos(a) * 106, "#eaf4f9", i === 0 ? 3 : 1.5);
    }
    g += D.line(260, 150, 260 - Math.sin(rad * 1.9) * 94, 150 + Math.cos(rad * 1.9) * 94, "#ff8a5c", 3);
    g += D.line(110, ly, 410, ry, "#d8c38a", 9) + D.circle(260, 150, 9, "#7b5a34");
    g += D.rect(424 + s.knob * 2, ry - 7, 14, 14, "#f28c38", { r: 3 }) + D.line(410, ry, 446, ry, "#d8c38a", 4);
    g += pan(110, ly) + pan(410, ry);
    if (s.step > 0) {
      const o = OBJ[s.obj];
      g += D.rect(80, ly - 56, 60, 30, o.color, { r: 8, s: "#fff" }) + D.text(110, ly - 36, o.name, { size: 14, fill: "#172b3a" });
      let x = 356;
      s.on.forEach((i) => {
        const big = W[i] >= 1;
        const w = big ? 12 + Math.sqrt(W[i]) * 2.4 : 8;
        const h = big ? 14 + Math.sqrt(W[i]) * 4 : 5;
        g += D.rect(x, ry - 25 - h, w, h, big ? "#e6c35c" : "#dfe8ee", { r: 2, s: "#7b5a34", sw: 1 });
        x += w + 2;
      });
    }
    g += D.text(110, 30, "左盤（放物體）", { fill: "#b7d3e3" }) + D.text(410, 30, "右盤（放砝碼）", { fill: "#b7d3e3" });
    g += D.text(260, 60, Math.abs(d) < 0.05 ? "✔ 指針在中央，平衡！" : d > 0 ? "右邊比較重" : "左邊比較重", { size: 18, fill: Math.abs(d) < 0.05 ? "#7ee3bd" : "#ffd84a" });
    return g;
  }

  define({
    id: "g8-1-exp-1-1-a",
    code: "CH1 · 1-1A",
    title: "探究實作｜全能估量王（上皿天平）",
    subtitle: "對應講義 P.16–17｜歸零、左物右碼、先大後小，再和電子天平比誤差",
    state: () => ({ knob: 4, obj: "eraser", on: [], rec: {}, seen: {}, tip: "" }),
    steps: [
      {
        name: "歸零", kicker: "步驟 1 · 使用天平的第一個動作", title: "轉動校準螺絲，讓指針指在中央",
        round: "上皿天平（空盤）", premise: "還沒放東西之前要先歸零", svg: balance,
        tasks: (s) => [["把空的天平調到平衡", s.knob === 0]],
        panel: (s) => H.slider(s, "knob", "校準螺絲位置", -5, 5, 1, " 格") +
          H.pill(s.knob === 0 ? "歸零完成！要測藥品時，先放稱量紙再歸零，藥品不能直接放在秤盤上。" : "橘色的校準螺絲往哪一邊移，那一邊就會變重。", s.knob === 0 ? "success" : ""),
      },
      {
        name: "量質量", kicker: "步驟 2 · 左物右碼，砝碼先大後小", title: "加減砝碼，量出兩樣文具的質量",
        round: (s) => `待測物：${OBJ[s.obj].name}`, premise: (s) => `砝碼合計 ${sum(s).toFixed(1)} g`, svg: balance,
        tasks: (s) => [["量出橡皮擦的質量", s.rec.eraser !== undefined], ["量出立可帶的質量", s.rec.tape !== undefined]],
        panel: (s) => H.pick(s, "obj", [["eraser", "橡皮擦"], ["tape", "立可帶"]]) +
          H.desc("點砝碼夾到右盤，再點一次就拿下來。") +
          `<div class="kit-weights">${W.map((w, i) => H.btn(w >= 1 ? `${w} g` : `${w * 1000} mg`, "put", i, { active: s.on.includes(i) })).join("")}</div>` +
          (s.tip ? H.pill(s.tip, diff(s) === 0 ? "success" : "") : ""),
      },
      {
        name: "比誤差", kicker: "步驟 3 · 和電子天平比一比", title: "兩種天平量到的差多少？",
        round: "電子天平", premise: "最小刻度 0.01 g",
        svg: (s) => ["eraser", "tape"].map((k, i) => {
          const x = 40 + i * 240;
          const o = OBJ[k];
          return D.rect(x, 170, 200, 86, "#dfe8ee", { r: 14 }) + D.rect(x + 14, 156, 172, 16, "#9fb4c0", { r: 6 }) + D.rect(x + 60, 116, 80, 40, o.color, { r: 10, s: "#fff" }) + D.text(x + 100, 142, o.name, { fill: "#172b3a" }) + D.rect(x + 40, 190, 120, 44, "#12303a", { r: 6 }) + D.text(x + 100, 221, s.seen[k] ? `${o.e.toFixed(2)} g` : "－－", { size: 22, fill: "#7ee3bd" });
        }).join("") + D.text(260, 60, "電子天平直接顯示數字", { size: 18 }),
        tasks: (s) => [["讀出兩樣文具在電子天平上的數值", s.seen.eraser && s.seen.tape]],
        panel: (s) => H.row(H.btn("放上橡皮擦", "ele", "eraser", { active: Boolean(s.seen.eraser) }), H.btn("放上立可帶", "ele", "tape", { active: Boolean(s.seen.tape) })) +
          H.table(["", "上皿天平", "電子天平", "誤差"], ["eraser", "tape"].map((k) => [OBJ[k].name, s.rec[k] === undefined ? "—" : `${s.rec[k].toFixed(1)} g`, s.seen[k] ? `${OBJ[k].e.toFixed(2)} g` : "—", s.seen[k] && s.rec[k] !== undefined ? `${Math.abs(OBJ[k].e - s.rec[k]).toFixed(2)} g` : "—"])),
      },
    ],
    onInput(s, k) {
      if (k === "obj") { s.on = []; s.tip = ""; }
    },
    acts: {
      put(s, i) {
        if (s.on.includes(i)) s.on = s.on.filter((x) => x !== i);
        else s.on = s.on.concat(i).sort((a, b) => a - b);
        const d = diff(s);
        if (d === 0) {
          s.rec[s.obj] = OBJ[s.obj].m;
          s.tip = `平衡了！${OBJ[s.obj].name}的質量 ＝ 砝碼總質量 ＝ ${sum(s).toFixed(1)} g。`;
        } else s.tip = d > 0 ? "砝碼太重：拿掉剛放的，換小一號的試試。" : "砝碼還不夠：從大到小繼續往下加。";
      },
      ele(s, k) { s.seen[k] = true; },
    },
    quiz: [
      { q: "用上皿天平量質量，物體和砝碼要怎麼放？", opts: ["物體放右盤，砝碼放左盤", "物體放左盤，砝碼放右盤", "放哪一邊都沒有規定"], a: 1, why: "習慣上「左物右碼」，砝碼用砝碼夾拿取。", hint: "回想步驟 2，橡皮擦放在哪一邊？" },
      { q: "放砝碼的順序是？", opts: ["先放大的，再放小的", "先放小的，再放大的", "同時全部放上去"], a: 0, why: "先大後小，可以最快縮小範圍。", hint: "太重就換小一號，順序是由什麼到什麼？" },
      { q: "這盒砝碼最小的是 100 mg，換算成公克是？", opts: ["10 g", "1 g", "0.1 g"], a: 2, why: "1 g = 1000 mg，所以 100 mg = 0.1 g。", hint: "1 公克等於 1000 毫克。" },
    ],
    win: "下次用天平，記得先歸零！",
  });
})(window);
