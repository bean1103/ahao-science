/**
 * exp-2-1-b.js｜2-1 實驗 2-1：氧氣的製備與檢驗、二氧化碳比較（講義 P.46–47）｜看圖動手版
 * 把藥品拖進錐形瓶 → 等空氣跑掉再收集 → 線香與石灰水檢驗 → 把名牌貼到三瓶氣體上
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const GAS = { o2: "氧氣", co2: "二氧化碳", n2: "氮氣" };
  const KIT = {
    o2: { liquid: "雙氧水", solid: "二氧化錳", sc: "#2d2d2d", jar: "#4a4f55" },
    co2: { liquid: "稀鹽酸", solid: "大理石", sc: "#e9e4da", jar: "#a08d6e" },
  };
  const MYS = ["n2", "o2", "co2"];
  const SOLID = [318, 66];
  const WATER = [446, 66];
  const BOTTLE = [452, 276];
  const FLASK = [20, 20, 200, 400];

  /** 集氣瓶（瓶口朝下），x、y 為中心，c 為收集比例 */
  const gasJar = (x, y, c, pure) => D.rect(x - 34, y - 84, 68, 156, "rgba(77,185,238,.75)", { r: 8 }) + D.rect(x - 34, y - 84, 68, 156 * c, pure ? "#ffe9a8" : "#b9c4ca", { r: 8 }) + D.path(`M ${x - 20} ${y + 88} L ${x - 20} ${y + 78} L ${x - 34} ${y + 66} L ${x - 34} ${y - 72} Q ${x - 34} ${y - 84} ${x - 22} ${y - 84} L ${x + 22} ${y - 84} Q ${x + 34} ${y - 84} ${x + 34} ${y - 72} L ${x + 34} ${y + 66} L ${x + 20} ${y + 78} L ${x + 20} ${y + 88}`, "#fff", 4.5);

  function setup(s) {
    const k = KIT[s.gas];
    const flow = s.running;
    const top = s.water ? 338 : 382;
    const half = (y) => 24 + ((y - 170) * 56) / 232;
    let g = A.defs + A.table(414);
    if (s.water) g += D.path(`M ${106 - half(top)} ${top} L ${106 + half(top)} ${top} L 182 398 Q 182 408 170 408 L 42 408 Q 30 408 30 398 Z`, "none", 0, { fill: "url(#baWater)", extra: 'opacity=".85"' });
    if (s.solid) g += Array.from({ length: 11 }, (_, i) => D.circle(52 + i * 11, 398 - (i % 2) * 8, s.gas === "o2" ? 7 : 10, k.sc, { s: "#777", sw: 1.5 })).join("");
    if (flow) g += A.bubbles(50, 112, 345, 392, s.t, 6 + s.rate * 5);
    // 薊頭漏斗（點一下開始／停止滴加）
    g += `<g data-act="run">${A.hit(40, 20, 130, 130)}${D.path("M 74 44 L 118 44 Q 116 88 100 94 L 92 94 Q 76 88 74 44 Z", "none", 0, { fill: s.solid && s.water ? "#bfe6ff" : "rgba(255,255,255,.12)" })}${D.path("M 70 40 Q 74 90 92 94 L 92 390 M 122 40 Q 118 90 100 94 L 100 390", C.line, 4)}</g>`;
    g += D.path("M 82 150 L 82 176 L 28 396 Q 26 410 42 410 L 170 410 Q 186 410 184 396 L 130 176 L 130 150", C.line, 4.5) + D.rect(76, 142, 60, 18, "#b5673e", { r: 5, s: C.ink, sw: 2 }) + A.text(96, 28, k.liquid, { size: 23 });
    if (flow) g += D.circle(96, 100 + ((s.t * 160 * s.rate) % 230), 6, "#9fe0ff");
    // 導管、水槽、集氣瓶
    g += D.rect(224, 288, 286, 124, "rgba(77,185,238,.35)", { r: 10, s: C.line, sw: 4 }) + D.path("M 122 146 L 122 122 L 208 122 L 208 396 L 306 396 L 306 372", "#eaf4f9", 7);
    if (flow) g += Array.from({ length: s.rate * 2 }, (_, i) => { const lim = s.place ? 180 + 1.5 * s.collected : 292; const p = (s.t * 0.7 + i / (s.rate * 2)) % 1; return D.circle(306 + ((i * 7) % 14) - 7, 366 - p * Math.max(10, 366 - lim), 7, "none", { s: "#fff", sw: 2.5 }); }).join("");
    if (s.place) g += gasJar(306, BOTTLE[1], s.collected / 100, s.pure);
    else g += A.item(s, "bottle", BOTTLE, [74, 178], (x, y) => gasJar(x, y, 0, false), !flow);
    if (!s.solid) g += A.item(s, "solid", SOLID, [116, 74], (x, y) => A.jar(x, y, k.solid, k.jar));
    if (!s.water) g += A.item(s, "water", WATER, [116, 74], (x, y) => A.jar(x, y, "水", "#4db9ee"), !s.solid);
    if (flow) g += A.tag(296, 40, `${Math.floor(s.sec)} 秒`, s.sec >= 30 ? "teal" : "orange", { size: 30 });
    if (s.place) g += A.tag(430, 40, `${Math.round(s.collected)}%`, null, { size: 26 });
    if (s.spill) g += [0, 1, 2, 3, 4].map((i) => D.circle(70 + i * 14, 20 + (i % 2) * 10, 8, C.orange)).join("") + A.tag(330, 200, "液體噴出來了！", "orange", { size: 28 });
    return g;
  }
  const saySetup = (s) => {
    if (s.tip) return s.tip;
    if (!s.solid) return `先把<b>${KIT[s.gas].solid}</b>拖進錐形瓶`;
    if (!s.water) return "再加<b>水</b>，蓋過漏斗長管的末端";
    if (!s.running) return `點<b>漏斗</b>，開始滴${KIT[s.gas].liquid}`;
    if (s.place) return "氣體把瓶裡的<b>水往下排</b>出去";
    return "看<b>秒數</b>，覺得可以收集了，就把集氣瓶拖到管口";
  };

  const lay = (i) => 92 + i * 168;
  const TAGS = [["n2", [82, 404]], ["o2", [238, 404]], ["co2", [414, 404]]];
  const upright = (x, y, fill) => D.path(`M ${x - 40} ${y - 100} L ${x - 40} ${y - 84} L ${x - 62} ${y - 66} L ${x - 62} ${y + 88} Q ${x - 62} ${y + 100} ${x - 50} ${y + 100} L ${x + 50} ${y + 100} Q ${x + 62} ${y + 100} ${x + 62} ${y + 88} L ${x + 62} ${y - 66} L ${x + 40} ${y - 84} L ${x + 40} ${y - 100}`, "#fff", 4.5, { fill });
  const stick = (x, y, t) => D.line(x - 60, y + 26, x + 30, y - 14, "#d9a565", 8) + A.flame(x + 36, y - 10, t, 0.6);
  const cup = (x, y) => A.water(x - 34, 68, y - 14, y + 36, "rgba(170,225,245,.8)") + A.glass(x - 34, 68, y - 36, y + 36);
  const doTest = (s, v) => { s.test = v; s.seen[s.bottle + v] = true; };

  define({
    show: true,
    id: "g8-1-exp-2-1-b",
    code: "CH2 · 2-1B",
    title: "探究實作｜氧氣的製備與檢驗",
    subtitle: "對應講義 P.46–47（實驗 2-1）｜排水集氣法收集氧氣，並和二氧化碳比較",
    state: () => ({ gas: "o2", solid: false, water: false, rate: 2, running: false, sec: 0, place: false, collected: 0, pure: false, spill: false, got: {}, test: "", bottle: "o2", seen: {}, guess: {}, tip: "" }),
    watch: ["solid", "water", "run", "place", "test"],
    steps: [
      {
        name: "收集氣體",
        ask: "剛冒出來的氣泡，能馬上收集嗎？",
        guess: { opts: ["馬上收集", "先等一下再收集"], right: 1, why: "剛開始冒出來的，大多是錐形瓶裡原本的空氣，要等約 30 秒。" },
        say: saySetup,
        svg: setup,
        anim: (s) => s.running,
        hand: (s) => (s.solid ? [600, 600, 0, 0] : [SOLID[0] + 10, SOLID[1] + 20, -200, 180]),
        drags: {
          solid: A.drop("solid", SOLID, FLASK, (s) => { s.solid = true; }),
          water: A.drop("water", WATER, FLASK, (s) => { s.water = true; }),
          bottle: A.drop("bottle", BOTTLE, [240, 180, 130, 190], place),
        },
        tasks: (s) => [["收集一瓶比較純的氧氣", Boolean(s.got.o2)], ["收集一瓶比較純的二氧化碳", Boolean(s.got.co2)]],
        panel: (s) => H.pick(s, "gas", [["o2", `${s.got.o2 ? "✓ " : ""}做氧氣`], ["co2", `${s.got.co2 ? "✓ " : ""}做二氧化碳`]]) +
          (!s.solid || !s.water ? H.row(H.btn(`放${KIT[s.gas].solid}`, "solid", null, { active: s.solid }), H.btn("加水", "water", null, { active: s.water }))
            : `<div class="kit-three">${[[1, "慢"], [2, "適中"], [3, "很快"]].map(([v, n]) => H.btn(`滴${n}`, "set", v, { k: "rate", active: s.rate === v })).join("")}</div>` + H.row(H.btn(s.running ? "停止滴加" : "開始滴加", "run", null, { kind: "orange" }), H.btn("放集氣瓶", "place", null, { disabled: !s.running || s.place }))),
      },
      {
        name: "檢驗氣體",
        ask: (s) => (s.guessed[1] === undefined ? "點燃的線香放進氧氣，會怎樣？" : `瓶子裡是${GAS[s.bottle]}`),
        guess: { opts: ["燒得更旺", "馬上熄滅", "沒有變化"], right: 0, why: "氧氣能幫助燃燒。二氧化碳會讓線香熄滅，還會讓石灰水變混濁。" },
        say: (s) => (!s.test ? "把<b>線香</b>或<b>石灰水</b>拖進瓶子" : s.test === "stick" ? (s.bottle === "o2" ? "線香燒得<b>更旺</b>" : "線香<b>熄滅</b>了") : s.bottle === "co2" ? "石灰水變<b>白色混濁</b>" : "石灰水<b>沒有變化</b>"),
        svg: (s) => {
          const b = s.bottle;
          let g = A.defs + A.table(404) + upright(260, 240, b === "o2" ? "rgba(255,233,168,.28)" : "rgba(200,210,216,.22)");
          if (s.test === "lime") g += D.rect(201, 270, 118, 66, b === "co2" ? "#f6f5ee" : "rgba(150,215,240,.65)", { r: 10 });
          if (s.test === "stick") g += D.line(260, 40, 260, 214, "#d9a565", 9) + (b === "o2" ? A.flame(260, 240, s.t, 1.7) : D.circle(260, 220, 7, "#555") + A.steam(260, 200, s.t));
          g += A.text(260, 380, GAS[b], { size: 30, fill: C.teal });
          if (s.test !== "stick") g += A.item(s, "stick", [80, 200], [130, 70], (x, y) => stick(x, y, s.t)); 
          if (s.test !== "lime") g += A.item(s, "lime", [440, 200], [84, 84], cup) ;
          return g + A.text(80, 280, "線香", { size: 25 }) + A.text(440, 280, "石灰水", { size: 25 });
        },
        anim: (s) => s.test === "stick",
        hand: () => [84, 210, 170, 0],
        drags: { stick: A.drop("stick", [80, 200], [170, 60, 180, 300], (s) => doTest(s, "stick")), lime: A.drop("lime", [440, 200], [170, 60, 180, 300], (s) => doTest(s, "lime")) },
        sub: (s) => H.table(["", "點燃的線香", "澄清石灰水"], ["o2", "co2"].map((k) => [GAS[k], s.seen[`${k}stick`] ? (k === "o2" ? "燒得更旺" : "熄滅") : "—", s.seen[`${k}lime`] ? (k === "o2" ? "沒變化" : "白色混濁") : "—"])),
        tasks: (s) => [[`兩瓶都做兩種檢驗（${Object.keys(s.seen).length}/4）`, Object.keys(s.seen).length === 4]],
        panel: (s) => H.pick(s, "bottle", [["o2", "氧氣瓶"], ["co2", "二氧化碳瓶"]]) + H.row(H.btn("放線香", "test", "stick", { active: s.test === "stick" }), H.btn("倒石灰水", "test", "lime", { active: s.test === "lime" })),
      },
      {
        name: "三瓶大偵探",
        ask: "三瓶沒有名字，誰是誰？",
        say: (s) => { const n = MYS.filter((k, i) => s.guess[i] === k).length; return n === 3 ? "<b>全部破案！</b>兩瓶都會熄滅，要靠石灰水分辨" : MYS.some((k, i) => s.guess[i] && s.guess[i] !== k) ? "橘色那瓶<b>不對</b>，再看一次線索" : "看線索，把下面的<b>名牌</b>拖到瓶子上"; },
        svg: (s) => {
          let g = A.defs;
          MYS.forEach((k, i) => {
            const x = lay(i);
            const ans = s.guess[i];
            const ok = ans === k;
            g += upright(x, 128, ok ? "rgba(95,224,192,.3)" : ans ? "rgba(255,157,77,.3)" : "rgba(255,255,255,.08)") + A.text(x, 118, "甲乙丙"[i], { size: 42 });
            g += ans ? A.tag(x, 176, GAS[ans], ok ? "teal" : "orange", { size: 22 }) : D.rect(x - 52, 158, 104, 38, "none", { r: 19, s: C.orange, sw: 2.5, extra: 'stroke-dasharray="7 6"' });
            g += A.text(x, 268, k === "o2" ? "線香更旺" : "線香熄滅", { size: 24 }) + A.text(x, 304, k === "co2" ? "石灰水變白" : "石灰水沒變", { size: 24 });
          });
          g += D.rect(6, 350, 508, 84, "rgba(255,255,255,.08)", { r: 14 });
          TAGS.forEach(([k, h]) => { if (!MYS.some((m, i) => m === k && s.guess[i] === k)) g += A.item(s, k, h, [k === "co2" ? 150 : 110, 46], (x, y) => A.tag(x, y, GAS[k], "teal", { size: 28 })); });
          return g;
        },
        hand: () => [90, 408, 160, -230],
        drags: Object.fromEntries(TAGS.map(([k, h]) => [k, A.drop(k, h, [0, 1, 2].map((i) => [lay(i) - 84, 10, 168, 320]), (s, i) => { s.guess[i] = k; })])),
        tasks: (s) => [["三瓶都判斷正確", MYS.every((k, i) => s.guess[i] === k)]],
        panel: (s) => MYS.map((k, i) => `<div class="kit-q-title">${"甲乙丙"[i]}瓶</div><div class="kit-three">${Object.keys(GAS).map((g) => H.btn(GAS[g], "guess2", `${i}|${g}`, { active: s.guess[i] === g })).join("")}</div>`).join(""),
      },
    ],
    onStep(s) { if (s.running) Object.assign(s, { running: false, sec: 0, place: false, collected: 0 }); s.tip = ""; },
    onInput(s, k) {
      if (k === "gas") Object.assign(s, { solid: false, water: false, running: false, sec: 0, place: false, collected: 0, spill: false, tip: "" });
      if (k === "rate" && s.rate < 3) s.spill = false;
      if (k === "bottle") s.test = "";
    },
    tick(s, dt) {
      if (!s.running) return false;
      const before = Math.floor(s.sec);
      s.sec += dt * 6 * (s.rate === 1 ? 0.7 : 1);
      if (s.rate === 3 && s.sec > 8) {
        Object.assign(s, { spill: true, running: false, sec: 0, place: false, collected: 0, tip: "滴太快，壓力太大。<b>調慢一點</b>再開始" });
        return true;
      }
      if (s.place) {
        s.collected = Math.min(100, s.collected + dt * 14 * s.rate);
        if (s.collected >= 100) {
          s.running = false;
          if (s.pure) { s.got[s.gas] = true; s.tip = `<b>收集完成！</b>${s.got.o2 && s.got.co2 ? "兩瓶都有了" : `再做${s.gas === "o2" ? "二氧化碳" : "氧氣"}`}`; } else s.tip = "混了很多<b>空氣</b>。再滴一次，等久一點才收集";
          return true;
        }
      }
      return before !== Math.floor(s.sec);
    },
    acts: {
      solid(s) { s.solid = true; }, water(s) { s.water = true; },
      run(s) {
        if (!s.solid || !s.water) return;
        if (s.running) { s.running = false; return; }
        Object.assign(s, { running: true, sec: 0, place: false, collected: 0, spill: false, tip: "" });
      },
      place,
      test: doTest,
      guess2(s, v) { const [i, g] = v.split("|"); s.guess[i] = g; },
    },
    quiz: [
      { q: "二氧化錳在雙氧水分解的反應中，扮演什麼角色？", opts: ["反應物，會變成氧氣", "催化劑，讓分解變快", "用來吸收水分"], a: 1, why: "雙氧水本來就會慢慢分解，二氧化錳讓它變快。", hint: "雙氧水不加二氧化錳也會分解，只是很慢。" },
      { q: "為什麼剛開始冒出的氣泡不要收集？", opts: ["氣泡太小", "氧氣還沒有顏色", "混有瓶子裡原本的空氣"], a: 2, why: "先等約 30 秒，讓原本的空氣排掉。", hint: "反應開始前，錐形瓶裡裝著什麼氣體？" },
      { q: "可以用排水集氣法收集氧氣，是因為氧氣？", opts: ["難溶於水", "很容易溶於水", "會燃燒"], a: 0, why: "難溶於水，才能把水排出來留在瓶中。", hint: "如果氣體溶進水裡，還收集得到嗎？" },
      { q: "確認氣體是二氧化碳，最可靠的方法是？", opts: ["線香會熄滅", "使澄清石灰水變混濁", "聞味道"], a: 1, why: "氮氣也會讓線香熄滅，只有二氧化碳會讓石灰水變混濁。", hint: "步驟 3 有兩瓶都讓線香熄滅。" },
    ],
    win: "氧氣能幫助燃燒，叫做助燃性。",
  });

  function place(s) { if (s.running && !s.place) { s.place = true; s.pure = s.sec >= 30; } }
})(window);
