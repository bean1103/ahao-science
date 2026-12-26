/**
 * exp-1-1-a.js｜1-1 探究實作 4：全能估量王（講義 P.16–17）｜看圖動手版
 * 拖橘色螺絲歸零 → 把砝碼拖上右盤，先大後小 → 和電子天平比誤差
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const W = [50, 20, 10, 5, 2, 2, 1, 0.5, 0.2, 0.2, 0.1];
  const OBJ = {
    eraser: { name: "橡皮擦", m: 18.6, e: 18.63, color: "#f6b7c4" },
    tape: { name: "立可帶", m: 12.8, e: 12.78, color: "#8fd0e8" },
  };
  const sum = (s) => Math.round(s.on.reduce((a, i) => a + W[i], 0) * 10) / 10;
  const diff = (s) => (s.step === 0 ? s.knob * 0.4 : Math.round((sum(s) - OBJ[s.obj].m) * 10) / 10);
  const TILT = (s) => { const d = diff(s); return Math.max(-10, Math.min(10, d * (Math.abs(d) < 1 ? 6 : 3))); };
  const tray = (i) => [38 + i * 44.4, 378];
  const thing = (k, x, y) => D.rect(x - 42, y - 34, 84, 34, OBJ[k].color, { r: 10, s: C.ink, sw: 3 }) + D.rect(x - 34, y - 29, 50, 6, "#fff", { r: 3, extra: 'opacity=".55"' }) + A.text(x, y - 9, OBJ[k].name, { size: 22, fill: C.ink });
  /** 砝碼：底部中央在 x, y */
  function weight(i, x, y) {
    const big = W[i] >= 1;
    const w = big ? 13 + Math.sqrt(W[i]) * 2.4 : 14;
    const h = big ? 12 + Math.sqrt(W[i]) * 3.6 : 5;
    return D.rect(x - w / 2, y - h, w, h, big ? "#f0c75e" : "#e6eef2", { r: 3, s: "#6b4a1e", sw: 1.5 }) + (big ? D.rect(x - w / 4, y - h - 6, w / 2, 7, "#d9a93c", { r: 3, s: "#6b4a1e", sw: 1.5 }) : "");
  }

  const PUT = [[90, 240], [430, 240]]; // 文具原本的位置

  function balance(s) {
    const d = diff(s);
    const rad = (TILT(s) * Math.PI) / 180;
    const PY = 165;
    const dy = Math.sin(rad) * 150;
    const even = Math.abs(d) < 0.05;
    const pan = (x, y) => D.line(x, y, x, y - 18, "#b3c4cd", 6) + D.path(`M ${x - 84} ${y - 26} Q ${x} ${y - 4} ${x + 84} ${y - 26} Z`, "#6d828e", 3, { fill: "url(#baSteel)" });
    let g = A.defs + D.rect(150, 312, 220, 22, "url(#baWood)", { r: 9 }) + D.rect(251, PY, 18, 150, "url(#baWood)", { r: 5 });
    g += D.path("M 210 256 A 105 105 0 0 0 310 256", C.line, 2.5);
    for (let i = -4; i <= 4; i += 1) {
      const a = (i * 6 * Math.PI) / 180;
      g += D.line(260 + Math.sin(a) * 104, PY + Math.cos(a) * 104, 260 + Math.sin(a) * 114, PY + Math.cos(a) * 114, i === 0 ? C.teal : C.line, i === 0 ? 5 : 2);
    }
    g += D.line(260, PY, 260 - Math.sin(rad * 2.2) * 100, PY + Math.cos(rad * 2.2) * 100, even ? C.teal : C.orange, 5);
    g += D.line(100, PY - dy, 420, PY + dy, "url(#baSteel)", 0) + D.path(`M 100 ${D.n1(PY - dy)} L 420 ${D.n1(PY + dy)}`, "#b3c4cd", 11) + D.circle(260, PY, 11, "#6d828e", { s: "#fff" });
    g += pan(110, PY - dy) + pan(410, PY + dy);
    if (s.step > 0) {
      g += thing(s.obj, 110, PY - dy - 18);
      const gap = Math.min(30, 150 / Math.max(1, s.on.length));
      s.on.forEach((i, n) => { const x = 410 + (n - (s.on.length - 1) / 2) * gap; g += `<g data-act="put" data-v="${i}">${weight(i, x, PY + dy - 18)}</g>`; });
    }
    return g + A.tag(260, 30, even ? "平衡了" : d > 0 ? "右邊比較重" : "左邊比較重", even ? "teal" : "orange", { size: 25 });
  }

  define({
    show: true,
    id: "g8-1-exp-1-1-a",
    code: "CH1 · 1-1A",
    title: "探究實作｜全能估量王（上皿天平）",
    subtitle: "對應講義 P.16–17｜歸零、左物右碼、先大後小，再和電子天平比誤差",
    state: () => ({ knob: 4, obj: "eraser", on: [], rec: {}, seen: {}, ele: "", tip: "" }),
    steps: [
      {
        name: "歸零",
        ask: "還沒放東西，指針卻歪了？",
        guess: { opts: ["不管它，直接放東西", "先把指針調到中央", "換一台天平"], right: 1, why: "空盤時先歸零，量出來的質量才準。" },
        say: (s) => (s.knob === 0 ? "指針在<b>中央</b>，歸零完成" : "拖<b>橘色螺絲</b>，它往哪邊，哪邊就變重"),
        svg: (s) => {
          const x = 442 + s.knob * 7;
          const y = 165 + Math.sin((TILT(s) * Math.PI) / 180) * 150;
          return balance(s) + D.line(420, y, 492, y, "#b3c4cd", 5) + `<g data-drag="knob">${A.hit(x - 40, y - 45, 80, 90)}${D.rect(x - 11, y - 17, 22, 34, C.orange, { r: 5, s: C.ink, sw: 3 })}${D.line(x - 4, y - 11, x - 4, y + 11, C.ink, 2)}${D.line(x + 4, y - 11, x + 4, y + 11, C.ink, 2)}</g>` + A.text(442, y + 52, "左右拖", { size: 22, fill: C.soft });
        },
        hand: (s) => [442 + s.knob * 7, 230, -50, 0],
        drags: { knob: { move(s, x) { s.knob = Math.max(-5, Math.min(5, Math.round((x - 442) / 7))); } } },
        tasks: (s) => [["把空的天平調到平衡", s.knob === 0]],
        panel: (s) => H.slider(s, "knob", "螺絲位置", -5, 5, 1, " 格"),
      },
      {
        name: "量質量",
        ask: (s) => (s.guessed[1] === undefined ? "砝碼要先放大的，還是小的？" : `${OBJ[s.obj].name}有多重？`),
        guess: { opts: ["先放大的", "先放小的", "隨便放"], right: 0, why: "先大後小，太重就換小一號，最快找到答案。" },
        say: (s) => s.tip || "把下面的<b>砝碼</b>拖到右盤，從大的開始",
        svg: (s) => balance(s) + A.tag(440, 30, `${sum(s).toFixed(1)} g`, null, { size: 24 }) + D.rect(8, 402, 504, 34, "url(#baWood)", { r: 8 }) + W.map((w, i) => { const h = tray(i); return A.text(h[0], 427, w, { size: 21, fill: C.ink }) + (s.on.includes(i) ? "" : A.item(s, `w${i}`, h, [30, 50], (x, y) => weight(i, x, y + 24), true)); }).join(""),
        hand: () => [tray(1)[0], 376, 300, -200],
        drags: Object.fromEntries(W.map((_, i) => [`w${i}`, A.drop(`w${i}`, tray(i), [290, 20, 230, 230], (s) => put(s, i))])),
        tasks: (s) => [["量出橡皮擦的質量", s.rec.eraser !== undefined], ["量出立可帶的質量", s.rec.tape !== undefined]],
        panel: (s) => H.pick(s, "obj", [["eraser", `${s.rec.eraser ? "✓ " : ""}橡皮擦`], ["tape", `${s.rec.tape ? "✓ " : ""}立可帶`]]) + H.row(H.btn("拿下剛放的", "undo", null, { disabled: !s.on.length }), H.btn("全部拿下", "clear", null, { disabled: !s.on.length })) + H.desc("右盤上的砝碼，點一下也能拿下來。"),
      },
      {
        name: "比誤差",
        ask: "換電子天平，數字會一樣嗎？",
        guess: { opts: ["完全一樣", "差一點點", "差很多"], right: 1, why: "電子天平的刻度更小，讀得更細，所以會差一點點。" },
        say: (s) => (s.ele ? `上皿天平 ${s.rec[s.ele] === undefined ? "還沒量" : `${s.rec[s.ele].toFixed(1)} g`}，電子天平 <b>${OBJ[s.ele].e.toFixed(2)} g</b>` : "把文具<b>拖到</b>電子天平上"),
        svg: (s) => {
          let g = A.defs + A.table(400) + A.scale(260, 400, s.ele ? `${OBJ[s.ele].e.toFixed(2)}` : "0.00") + A.text(344, 379, "g", { size: 24, fill: C.ink });
          if (s.ele) g += thing(s.ele, 260, 322);
          ["eraser", "tape"].forEach((k, i) => { if (s.ele !== k) g += A.item(s, k, PUT[i], [92, 46], (x, y) => thing(k, x, y + 17)); });
          ["eraser", "tape"].forEach((k, i) => { if (s.seen[k] && s.rec[k] !== undefined) g += A.tag(140 + i * 240, 60, `差 ${Math.abs(OBJ[k].e - s.rec[k]).toFixed(2)} g`, "orange", { size: 26 }) + A.text(140 + i * 240, 110, OBJ[k].name, { size: 24 }); });
          return g;
        },
        hand: () => [PUT[0][0], PUT[0][1], 180, 60],
        drags: Object.fromEntries(["eraser", "tape"].map((k, i) => [k, A.drop(k, () => PUT[i], [150, 130, 220, 270], (s) => { s.ele = k; s.seen[k] = true; })])),
        sub: (s) => H.table(["", "上皿天平", "電子天平", "誤差"], ["eraser", "tape"].map((k) => [OBJ[k].name, s.rec[k] === undefined ? "—" : `${s.rec[k].toFixed(1)} g`, s.seen[k] ? `${OBJ[k].e.toFixed(2)} g` : "—", s.seen[k] && s.rec[k] !== undefined ? `${Math.abs(OBJ[k].e - s.rec[k]).toFixed(2)} g` : "—"])),
        tasks: (s) => [["兩樣文具都放上去讀數", Boolean(s.seen.eraser && s.seen.tape)]],
        panel: (s) => H.row(H.btn("放橡皮擦", "ele", "eraser", { active: s.ele === "eraser" }), H.btn("放立可帶", "ele", "tape", { active: s.ele === "tape" })),
      },
    ],
    onInput(s, k) {
      if (k === "obj") { s.on = []; s.tip = ""; }
    },
    acts: {
      put,
      undo(s) { put(s, s.last !== undefined && s.on.includes(s.last) ? s.last : s.on[s.on.length - 1]); },
      clear(s) { s.on = []; s.tip = ""; },
      ele(s, k) { s.ele = k; s.seen[k] = true; },
    },
    quiz: [
      { q: "用上皿天平量質量，物體和砝碼要怎麼放？", opts: ["物體放右盤，砝碼放左盤", "物體放左盤，砝碼放右盤", "放哪一邊都沒有規定"], a: 1, why: "習慣上「左物右碼」，砝碼用砝碼夾拿取。", hint: "回想步驟 2，橡皮擦放在哪一邊？" },
      { q: "放砝碼的順序是？", opts: ["先放大的，再放小的", "先放小的，再放大的", "同時全部放上去"], a: 0, why: "先大後小，可以最快縮小範圍。", hint: "太重就換小一號，順序是由什麼到什麼？" },
      { q: "這盒砝碼最小的是 100 mg，換算成公克是？", opts: ["10 g", "1 g", "0.1 g"], a: 2, why: "1 g = 1000 mg，所以 100 mg = 0.1 g。", hint: "1 公克等於 1000 毫克。" },
    ],
    win: "下次用天平，記得先歸零！",
  });

  function put(s, i) {
    if (s.on.includes(i)) s.on = s.on.filter((x) => x !== i);
    else { s.on = s.on.concat(i).sort((a, b) => a - b); s.last = i; }
    const d = diff(s);
    if (d === 0) {
      s.rec[s.obj] = OBJ[s.obj].m;
      s.tip = `平衡！${OBJ[s.obj].name} ＝ 砝碼 ＝ <b>${sum(s).toFixed(1)} g</b>`;
    } else s.tip = d > 0 ? "<b>太重了</b>，拿掉剛放的，換小一號" : "<b>還不夠</b>，從大到小繼續加";
  }
})(window);
