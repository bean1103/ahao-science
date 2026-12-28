/** exp-4-2.js｜4-2 可逆反應與平衡（講義 P.49–52）｜加蓋的水杯、鉻酸鉀變色、二氧化氮、可逆分類 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const REV = {
    items: [
      { name: "水和水蒸氣互變", g: "p", why: "只是狀態改變，可以來回，是可逆的物理變化。" },
      { name: "硫酸銅變色", note: "加熱變白、加水變藍", g: "c", why: "有沒有水是不同的物質，可以來回，是可逆的化學變化。" },
      { name: "酒精燃燒", g: "n", why: "二氧化碳和水放在一起，不會變回酒精。" },
      { name: "氯化亞鈷變色", g: "c", why: "遇水變粉紅，烘乾變藍，可以來回。" },
      { name: "食鹽溶解析出", g: "p", why: "溶解和析出可以來回，還是食鹽。" },
      { name: "鋼絲絨燃燒", g: "n", why: "變成氧化鐵，放著不會自己變回來。" },
      { name: "酚酞變色", note: "加鹼變紅、加酸變無色", g: "c", why: "加鹼變紅，加酸又變無色。" },
    ],
    groups: [["p", "可逆物理"], ["c", "可逆化學"], ["n", "不可逆"]],
  };
  const YEL = "#f2d024";
  const ORG = "#ee7a1c";
  const DROP = { acid: [96, 90], base: [424, 90] };
  const arrows = (x, y, up, dn, t) => { const f = (k) => ((t * 0.6 + k) % 1) * 14; return D.arrow(x - 24, y + 50 - f(0), x - 24, y - f(0), C.orange, 4 + up * 4) + D.arrow(x + 24, y + f(0.5), x + 24, y + 50 + f(0.5), "#8fdcff", 4 + dn * 4); };
  define({
    show: true,
    id: "g8-2-exp-4-2",
    code: "CH4 · 4-2",
    title: "探究實作｜可逆反應與平衡",
    subtitle: "對應講義 P.49–52｜看起來停了，其實兩邊都還在動",
    state: () => ({ day: 0, go: false, c: 0, did: {}, tp: "room", k: 0.5, seen: {} }),
    watch: ["go", "add", "tp"],
    steps: [
      {
        name: "加蓋的水杯",
        ask: "放一天以後，哪一杯的水會變少？",
        guess: { opts: ["沒加蓋的", "加蓋的", "兩杯都變少"], right: 0, why: "加蓋的杯子裡，蒸發和凝結一樣快，所以水面不變。這就是「動態平衡」。" },
        say: (s) => (!s.go ? "點<b>時鐘</b>，讓時間快轉一天" : s.day < 1 ? "橘色是<b>蒸發</b>，藍色是<b>凝結</b>" : "加蓋的水面不變，但蒸發和凝結<b>都還在進行</b>"),
        svg: (s) => {
          let g = A.defs + A.table(400);
          [["沒加蓋", 120, 0], ["加蓋", 350, 1]].forEach(([n, x, lid]) => {
            const top = lid ? 268 : 260 + 74 * s.day;
            g += A.water(x - 78, 156, top, 392) + A.glass(x - 78, 156, 160, 394);
            if (lid) g += D.rect(x - 94, 144, 188, 13, "rgba(190,230,245,.8)", { r: 5, s: C.line, sw: 3 });
            if (s.go) g += lid ? arrows(x, 190, 1, 1, s.t) + [0, 1, 2, 3, 4].map((i) => K.drop(x - 56 + i * 28, 172, "#8fdcff", 0.55)).join("") : arrows(x, 180, 1, 0.1, s.t);
            g += A.tag(x, 414, n, lid ? "teal" : "orange", { size: 25 });
          });
          g += `<g data-act="go">${A.hit(440, 20, 80, 110)}${D.circle(472, 64, 36, C.paper, { s: C.orange, sw: 5 })}${D.path(`M 472 64 L 472 42 M 472 64 L ${D.n1(472 + 20 * Math.sin(s.day * 12.6))} ${D.n1(64 - 20 * Math.cos(s.day * 12.6))}`, C.ink, 5)}</g>`;
          return g + A.text(472, 130, `${Math.round(s.day * 24)} 小時`, { size: 21 }) + (s.go ? A.tag(238, 60, "蒸發", "orange", { size: 24 }) + A.tag(238, 104, "凝結", null, { size: 24 }) : "");
        },
        anim: (s) => s.go,
        hand: () => [472, 72, 0, -12],
        tasks: (s) => [["快轉一天，比較水面", s.day >= 1]],
        panel: (s) => H.btn("快轉一天", "go", null, { kind: "orange", disabled: s.go }),
      },
      {
        name: "鉻酸鉀變色",
        ask: "黃色的鉻酸鉀加酸，再加鹼，會怎樣？",
        guess: { opts: ["變橘紅後，就回不來", "變橘紅，又變回黃色", "一直是黃色"], right: 1, why: "加酸，平衡往右，變橘紅色。加鹼把酸中和掉，平衡往左，又變回黃色。" },
        say: (s) => (!s.did.acid ? "把<b>酸</b>滴進去" : !s.did.base ? "變<b>橘紅色</b>了！再滴<b>鹼</b>" : s.c > 0.5 ? "平衡往<b>右</b>，橘紅色變多" : "平衡往<b>左</b>，又變回黃色"),
        svg: (s) => {
          let g = A.defs + A.table(330) + K.beaker(260, 322, 190, 210, K.mix(YEL, ORG, s.c), 0.66);
          g += `<g data-act="add" data-v="acid">${A.hit(30, 20, 130, 180)}${K.dropper(DROP.acid[0], 150, "#ff9f8f")}${A.tag(96, 186, "加酸", "orange", { size: 27 })}</g><g data-act="add" data-v="base">${A.hit(360, 20, 130, 180)}${K.dropper(DROP.base[0], 150, "#a9b7ff")}${A.tag(424, 186, "加鹼", "teal", { size: 27 })}</g>`;
          g += D.circle(96, 366, 21, YEL, { s: "#fff", sw: 3 }) + A.text(96, 422, "鉻酸根", { size: 25 }) + D.circle(424, 366, 21, ORG, { s: "#fff", sw: 3 }) + A.text(424, 422, "二鉻酸根", { size: 25 });
          const hi = s.c > 0.5;
          g += D.arrow(170, 372, 350, 372, hi ? C.orange : "#5b7a89", hi ? 9 : 5) + D.arrow(350, 400, 170, 400, hi || !s.did.acid ? "#5b7a89" : C.teal, !hi && s.did.acid ? 9 : 5);
          return g;
        },
        hand: () => [96, 130, 0, -12],
        tasks: (s) => [["加酸，變橘紅色", Boolean(s.did.acid)], ["加鹼，變回黃色", Boolean(s.did.base)]],
        panel: () => H.row(H.btn("加酸", "add", "acid"), H.btn("加鹼", "add", "base")) + H.desc("鉻酸鉀有毒，這裡用模擬的就好。"),
      },
      {
        name: "二氧化氮變色",
        ask: "紅棕色的二氧化氮放進冰水，顏色會？",
        guess: { opts: ["變淡", "變深", "不變"], right: 0, why: "降溫時，比較多的二氧化氮變成無色的四氧化二氮，所以顏色變淡。" },
        say: (s) => (s.tp === "ice" ? "變<b>淡</b>了，但不會完全無色，兩種分子都還在" : s.tp === "hot" ? "變<b>深</b>了，二氧化氮變多" : "點<b>冰水</b>或<b>熱水</b>，把瓶子泡進去"),
        svg: (s) => {
          const col = K.mix("#e9d6c2", "#8a2f12", s.k);
          let g = A.defs + K.chips("tp", [["ice", "冰水 0℃"], ["hot", "熱水 80℃"]], s.tp, s.seen, 8) + A.table(414);
          if (s.tp !== "room") g += A.water(40, 250, 232, 404, s.tp === "ice" ? "" : "hot");
          g += D.path("M 146 96 L 146 190 A 74 74 0 1 0 184 190 L 184 96 Z", C.line, 5, { fill: col }) + D.rect(138, 82, 54, 22, "#b5673e", { r: 5, s: C.ink, sw: 3 });
          if (s.tp !== "room") g += (s.tp === "ice" ? [70, 236, 262].map((x, i) => D.rect(x - 14, 236 + i * 8, 30, 28, "rgba(240,250,255,.85)", { r: 5, s: "#a9d8ee", sw: 2 })).join("") : A.steam(256, 220, s.t)) + A.glass(40, 250, 180, 406);
          const n = Math.round(2 + s.k * 6);
          g += D.rect(316, 76, 196, 324, "rgba(255,255,255,.07)", { r: 16 }) + A.text(414, 108, "瓶子裡的分子", { size: 23, fill: C.soft });
          for (let i = 0; i < 8; i += 1) { const x = 356 + (i % 2) * 112; const y = 146 + Math.floor(i / 2) * 60 + 3 * Math.sin(s.t * 3 + i); g += i < n ? D.circle(x, y, 17, "#a63c17", { s: "#fff", sw: 2 }) : D.circle(x - 13, y, 16, "rgba(255,255,255,.12)", { s: "#fff", sw: 2.5 }) + D.circle(x + 13, y, 16, "rgba(255,255,255,.12)", { s: "#fff", sw: 2.5 }); }
          return g + D.circle(342, 378, 9, "#a63c17", { s: "#fff" }) + A.text(358, 385, "NO₂", { size: 21, a: "start" }) + D.circle(424, 378, 9, "none", { s: "#fff" }) + D.circle(438, 378, 9, "none", { s: "#fff" }) + A.text(452, 385, "N₂O₄", { size: 21, a: "start" });
        },
        anim: true,
        hand: () => [130, 40, 0, -12],
        tasks: (s) => [["泡冰水", Boolean(s.seen.ice)], ["泡熱水", Boolean(s.seen.hot)]],
        panel: (s) => H.row(H.btn("泡冰水", "tp", "ice", { active: s.tp === "ice" }), H.btn("泡熱水", "tp", "hot", { active: s.tp === "hot" })),
      },
      A.sortStep("rev", REV, { name: "可以回頭嗎", ask: "這個變化可以來回嗎？是哪一種？", lh: 44, done: "可以<b>往兩個方向</b>進行的，就是可逆" }),
    ],
    sorters: { rev: REV },
    tick(s, dt) {
      if (s.step === 0 && s.go && s.day < 1) { s.day = Math.min(1, s.day + dt / 4.5); return s.day >= 1; }
      if (s.step === 2) { const to = { room: 0.5, ice: 0.12, hot: 0.95 }[s.tp]; s.k += (to - s.k) * Math.min(1, dt * 2); }
      return false;
    },
    acts: {
      go(s) { s.go = true; },
      add(s, v) { if (v === "acid") { s.c = 1; s.did.acid = true; } else { s.c = 0; if (s.did.acid) s.did.base = true; } },
      tp(s, v) { s.tp = v; s.seen[v] = true; },
    },
    quiz: [
      { q: "反應達到平衡時，正反應和逆反應？", opts: ["都停止了", "還在進行，而且一樣快", "只剩正反應"], a: 1, why: "所以叫做「動態」平衡。", hint: "加蓋的杯子裡，蒸發停了嗎？", at: 0 },
      { q: "橘紅色的溶液要變回黃色，應該加？", opts: ["酸", "鹼", "食鹽"], a: 1, why: "鹼把氫離子中和掉，平衡往左。", hint: "看步驟 2 的兩支滴管。", at: 1 },
      { q: "把二氧化氮的瓶子泡熱水，顏色變深，表示？", opts: ["二氧化氮變多", "四氧化二氮變多", "瓶子漏氣"], a: 0, why: "紅棕色的是二氧化氮。", hint: "哪一種分子有顏色？", at: 2 },
      { q: "想讓水面保持平衡不下降，杯子要？", opts: ["打開", "蓋起來", "加熱"], a: 1, why: "平衡要在密閉的系統裡才能維持。", hint: "水蒸氣跑走了，還能凝結回來嗎？", at: 0 },
    ],
    win: "平衡不是停下來，是兩邊一樣快。",
  });
})(window);
