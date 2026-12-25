/**
 * exp-2-1-b.js｜2-1 實驗 2-1：氧氣的製備與檢驗、二氧化碳比較（講義 P.46–47）
 * 裝置 → 控制滴加速度、捨棄初期氣體、排水集氣 → 線香與石灰水檢驗 → 辨認三瓶氣體
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const GAS = { o2: "氧氣", co2: "二氧化碳", n2: "氮氣" };
  const KIT = {
    o2: { liquid: "雙氧水", solid: "二氧化錳", sc: "#2d2d2d" },
    co2: { liquid: "稀鹽酸", solid: "大理石", sc: "#e9e4da" },
  };
  const MYS = ["n2", "o2", "co2"];

  function setup(s) {
    const k = KIT[s.gas];
    const flow = s.running ? s.rate : 0;
    const lv = s.water ? 0.42 : 0.12;
    let g = D.path("M 84 120 L 84 160 L 40 262 Q 38 272 50 272 L 164 272 Q 176 272 174 262 L 130 160 L 130 120", "#cfe6f0", 3);
    const top = 272 - lv * 130;
    const dx = (272 - top) * 0.42;
    g += D.path(`M ${42 + (272 - top) * 0.4} ${top} L ${172 - dx} ${top} L 170 266 L 44 266 Z`, "none", 0, { fill: "rgba(120,200,235,.5)" });
    if (s.solid) g += [0, 1, 2, 3, 4, 5, 6].map((i) => D.circle(64 + i * 14, 262 - (i % 2) * 5, s.gas === "o2" ? 5 : 8, k.sc, { s: "#777", sw: 1 })).join("");
    // 薊頭漏斗
    g += D.path("M 82 34 Q 84 60 104 62 L 104 254", "#eaf4f9", 3) + D.path("M 126 34 Q 124 60 106 62", "#eaf4f9", 3) + D.rect(80, 112, 54, 14, "#b5673e", { r: 3 });
    g += D.text(104, 26, k.liquid, { size: 15 }) + D.text(107, 292, k.solid, { size: 15 });
    if (flow) g += D.circle(105, 70 + ((s.t * 120) % 170), 4, "#9fe0ff");
    // 導管、水槽、集氣瓶
    g += D.path("M 124 118 L 124 96 L 230 96 L 230 262 L 330 262 L 330 244", "#eaf4f9", 4) + D.rect(246, 176, 250, 106, "rgba(80,160,210,.35)", { r: 8, s: "#cfe6f0" });
    const c = s.collected / 100;
    g += D.rect(300, 116, 70, 130, "rgba(80,160,210,.6)", { r: 6 }) + D.rect(300, 116, 70, 130 * c, s.pure ? "rgba(255,216,74,.4)" : "rgba(220,220,220,.45)", { r: 6 }) + D.path("M 312 246 L 312 238 L 300 232 L 300 122 Q 300 116 306 116 L 364 116 Q 370 116 370 122 L 370 232 L 358 238 L 358 246", "#fff", 3);
    if (flow) g += [0, 1, 2, 3].map((i) => D.circle(332 + ((i * 7) % 12) - 5, 240 - ((s.t * 60 * flow + i * 28) % 105) * (1 - c * 0.7), 4 + (i % 2) * 2, "none", { s: "#fff" })).join("");
    if (s.collected === 0 && s.running && !s.place) g += D.text(436, 150, "瓶口先移開", { size: 15, fill: "#ffd84a" });
    g += D.text(436, 100, s.running || s.sec ? `反應 ${Math.floor(s.sec)} 秒` : "", { size: 17 }) + D.text(436, 124, s.place ? `收集 ${Math.round(s.collected)}%` : "", { size: 16, fill: "#ffd84a" });
    if (s.spill) g += D.text(200, 60, "液體從薊頭漏斗噴出來了！", { a: "start", fill: "#ff9a8a", size: 18 });
    return g;
  }

  define({
    id: "g8-1-exp-2-1-b",
    code: "CH2 · 2-1B",
    title: "探究實作｜氧氣的製備與檢驗",
    subtitle: "對應講義 P.46–47（實驗 2-1）｜排水集氣法收集氧氣，並和二氧化碳比較",
    state: () => ({ gas: "o2", solid: false, water: false, rate: 1, running: false, sec: 0, place: false, collected: 0, pure: false, spill: false, got: {}, test: "", bottle: "o2", seen: {}, guess: {}, tip: "", ok: false }),
    steps: [
      {
        name: "收集氣體", kicker: "步驟 1 · 排水集氣法", title: "收集一瓶氧氣和一瓶二氧化碳",
        round: (s) => `製備${GAS[s.gas]}`, premise: "漏斗長管末端要在液面下", svg: setup, anim: (s) => s.running,
        tasks: (s) => [["收集到一瓶比較純的氧氣", Boolean(s.got.o2)], ["收集到一瓶比較純的二氧化碳", Boolean(s.got.co2)]],
        panel: (s) => H.pick(s, "gas", [["o2", "製造氧氣"], ["co2", "製造二氧化碳"]]) +
          H.row(H.btn(`放入${KIT[s.gas].solid}`, "solid", null, { active: s.solid }), H.btn("加水蓋過長管末端", "water", null, { active: s.water })) +
          H.slider(s, "rate", `滴加${KIT[s.gas].liquid}的速度`, 1, 3, 1, ["", "（慢）", "（適中）", "（太快）"][s.rate]) +
          H.row(H.btn(s.running ? "■ 停止滴加" : "▶ 開始滴加", "run", null, { kind: "orange", disabled: !(s.solid && s.water) }), H.btn("把集氣瓶移到導管口", "place", null, { disabled: !s.running || s.place })) + (s.tip ? H.pill(s.tip, s.ok ? "success" : "warn") : ""),
      },
      {
        name: "檢驗氣體", kicker: "步驟 2 · 點燃的線香與石灰水", title: "兩種氣體的反應有什麼不同？",
        round: (s) => `檢驗${GAS[s.bottle]}`, premise: "瓶口朝上，因為密度比空氣大",
        svg: (s) => {
          const b = s.bottle;
          let g = D.path("M 200 84 L 200 100 L 180 116 L 180 262 Q 180 274 192 274 L 328 274 Q 340 274 340 262 L 340 116 L 320 100 L 320 84", "#fff", 3, { fill: "rgba(255,216,74,.10)" }) + D.text(260, 296, GAS[b], { size: 17 });
          if (s.test === "stick") {
            g += D.line(262, 20, 262, 180, "#c79a63", 5);
            g += b === "o2" ? D.flame(262, 200, 1, 1.9) + D.text(430, 160, "燒得更旺！", { fill: "#ffd84a", size: 19 }) : D.circle(262, 184, 5, "#555") + D.path("M 262 176 q -10 -20 4 -36 q 10 -18 -2 -34", "#b9c4ca", 3) + D.text(430, 160, "火熄滅了", { fill: "#b7d3e3", size: 19 });
          } else if (s.test === "lime") {
            g += D.rect(183, 214, 154, 57, b === "co2" ? "rgba(245,245,240,.92)" : "rgba(150,205,230,.4)", { r: 8 }) + D.text(430, 210, b === "co2" ? "變白色混濁" : "沒有變化", { fill: b === "co2" ? "#ffd84a" : "#b7d3e3", size: 19 });
          }
          return g;
        },
        sub: (s) => H.card("檢驗紀錄", "", H.table(["", "點燃的線香", "澄清石灰水"], ["o2", "co2"].map((k) => [GAS[k], s.seen[`${k}stick`] ? (k === "o2" ? "燃燒更劇烈" : "熄滅") : "—", s.seen[`${k}lime`] ? (k === "o2" ? "沒變化" : "白色混濁") : "—"]))),
        tasks: (s) => [[`完成 4 項檢驗（${Object.keys(s.seen).length}/4）`, Object.keys(s.seen).length === 4]],
        panel: (s) => H.pick(s, "bottle", [["o2", "氧氣瓶"], ["co2", "二氧化碳瓶"]]) + H.row(H.btn("🔥 放入點燃的線香", "test", "stick", { active: s.test === "stick" }), H.btn("🥛 倒入石灰水搖一搖", "test", "lime", { active: s.test === "lime" })),
      },
      {
        name: "三瓶大偵探", kicker: "步驟 3 · 三瓶氣體沒有標籤", title: "哪一瓶是氮氣、氧氣、二氧化碳？",
        round: "未知氣體", premise: "用檢驗結果推理",
        svg: () => MYS.map((k, i) => {
          const x = 40 + i * 160;
          return D.path(`M ${x + 20} 40 L ${x + 20} 50 L ${x} 64 L ${x} 150 Q ${x} 160 ${x + 10} 160 L ${x + 110} 160 Q ${x + 120} 160 ${x + 120} 150 L ${x + 120} 64 L ${x + 100} 50 L ${x + 100} 40`, "#fff", 3) + D.text(x + 60, 118, "甲乙丙"[i], { size: 30, fill: "#ffd84a" }) + D.text(x + 60, 196, "線香", { size: 14, fill: "#b7d3e3" }) + D.text(x + 60, 217, k === "o2" ? "燒得更旺" : "熄滅", { size: 17 }) + D.text(x + 60, 248, "石灰水", { size: 14, fill: "#b7d3e3" }) + D.text(x + 60, 269, k === "co2" ? "白色混濁" : "沒變化", { size: 17 });
        }).join(""),
        tasks: (s) => [["三瓶都判斷正確", MYS.every((k, i) => s.guess[i] === k)]],
        panel: (s) => MYS.map((k, i) => `<div class="kit-q-title">${"甲乙丙"[i]}瓶${s.guess[i] ? (s.guess[i] === k ? "　✔" : "　✘ 再看線索") : ""}</div><div class="kit-three">${Object.keys(GAS).map((g) => H.btn(GAS[g], "guess", `${i}|${g}`, { active: s.guess[i] === g })).join("")}</div>`).join(""),
      },
    ],
    onInput(s, k) {
      if (k === "gas") Object.assign(s, { solid: false, water: false, running: false, sec: 0, place: false, collected: 0, spill: false, tip: "" });
      if (k === "rate" && s.rate < 3) s.spill = false;
      if (k === "bottle") s.test = "";
    },
    tick(s, dt) {
      const before = Math.floor(s.sec);
      s.sec += dt * 6 * (s.rate === 1 ? 0.7 : 1);
      if (s.rate === 3 && s.sec > 8) {
        Object.assign(s, { spill: true, running: false, sec: 0, place: false, collected: 0, ok: false, tip: "滴太快，瓶內壓力太大，液體從漏斗噴出來。把速度調慢，再重新開始。" });
        return true;
      }
      if (s.place) {
        s.collected = Math.min(100, s.collected + dt * 14 * s.rate);
        if (s.collected >= 100) {
          s.running = false;
          s.ok = s.pure;
          if (s.pure) { s.got[s.gas] = true; s.tip = `收集完成！在水中用玻璃片蓋住瓶口，取出後瓶口朝上放，因為${GAS[s.gas]}的密度比空氣大。`; }
          else s.tip = "這瓶混了很多瓶內原本的空氣。下次先讓氣泡冒約 30 秒，再開始收集。";
          return true;
        }
      }
      return before !== Math.floor(s.sec);
    },
    acts: {
      solid(s) { s.solid = true; }, water(s) { s.water = true; },
      run(s) {
        if (s.running) { s.running = false; return; }
        Object.assign(s, { running: true, sec: 0, place: false, collected: 0, spill: false, ok: false, tip: "" });
      },
      place(s) { s.place = true; s.pure = s.sec >= 30; },
      test(s, v) { s.test = v; s.seen[s.bottle + v] = true; },
      guess(s, v) { const [i, g] = v.split("|"); s.guess[i] = g; },
    },
    quiz: [
      { q: "二氧化錳在雙氧水分解的反應中，扮演什麼角色？", opts: ["反應物，會變成氧氣", "催化劑，讓分解變快", "用來吸收水分"], a: 1, why: "雙氧水本來就會慢慢分解，二氧化錳讓它變快。", hint: "雙氧水不加二氧化錳也會分解，只是很慢。" },
      { q: "為什麼剛開始冒出的氣泡不要收集？", opts: ["氣泡太小", "氧氣還沒有顏色", "混有瓶子裡原本的空氣"], a: 2, why: "先等約 30 秒，讓原本的空氣排掉。", hint: "反應開始前，錐形瓶裡裝著什麼氣體？" },
      { q: "可以用排水集氣法收集氧氣，是因為氧氣？", opts: ["難溶於水", "很容易溶於水", "會燃燒"], a: 0, why: "難溶於水，才能把水排出來留在瓶中。", hint: "如果氣體溶進水裡，還收集得到嗎？" },
      { q: "確認氣體是二氧化碳，最可靠的方法是？", opts: ["線香會熄滅", "使澄清石灰水變混濁", "聞味道"], a: 1, why: "氮氣也會讓線香熄滅，只有二氧化碳會讓石灰水變混濁。", hint: "步驟 3 有兩瓶都讓線香熄滅。" },
    ],
    win: "氧氣能幫助燃燒，叫做助燃性。",
  });
})(window);
