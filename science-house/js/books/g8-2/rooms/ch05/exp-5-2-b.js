/** exp-5-2-b.js｜5-2 烷、醇、酸的特性（講義 P.8–12）｜己烷四個測試、未知液體、生活例子 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const T = [["pa", "廣用試紙"], ["wa", "加進水裡"], ["fi", "點火"], ["li", "石灰水"]];
  const SAY = { pa: "試紙是<b>綠色</b>，己烷是中性", wa: "己烷<b>不溶於水</b>，浮在上面", fi: "一點就<b>燒起來</b>，己烷很易燃", li: "石灰水<b>變混濁</b>，有二氧化碳，所以己烷含<b>碳</b>" };
  const TUBE = [["A", 5.9, "ol"], ["B", 3, "ac"], ["C", 5.9, "ol"]];
  const TX = [100, 260, 420];
  const WHO = {
    y: 402, size: 24,
    tags: [["b", "有機酸"], ["a", "醇（酒精）"], ["c", "醇（甲醇）"]],
    zones: [
      { k: "a", r: [20, 30, 160, 330], at: [100, 330], name: "A 試管", why: "中性，聞起來像消毒水的味道，是酒精。" },
      { k: "b", r: [180, 30, 160, 330], at: [260, 330], name: "B 試管", why: "試紙變橘紅色，有刺鼻酸味，是有機酸。" },
      { k: "c", r: [340, 30, 160, 330], at: [420, 330], name: "C 試管", why: "中性，標籤上畫著骷髏頭，是有毒的甲醇。" },
    ],
  };
  const USE = {
    items: [
      { name: "天然氣", note: "主要成分是甲烷", g: "k", why: "甲烷是烷類。" },
      { name: "食醋", g: "s", why: "食醋的酸味來自乙酸，也叫醋酸。" },
      { name: "消毒酒精", g: "c", why: "酒精是乙醇，75% 的殺菌效果最好。" },
      { name: "桶裝瓦斯", note: "主要成分是丙烷", g: "k", why: "丙烷、丁烷都是烷類。" },
      { name: "螞蟻的蟻酸", g: "s", why: "蟻酸就是甲酸。" },
      { name: "假酒的毒", note: "喝了可能失明", g: "c", why: "假酒裡有毒的是甲醇。" },
      { name: "己烷", g: "k", why: "名字有「烷」，只有碳和氫。" },
    ],
    groups: [["k", "烷類"], ["c", "醇類"], ["s", "有機酸"]],
  };
  define({
    show: true,
    id: "g8-2-exp-5-2-b",
    code: "CH5 · 5-2B",
    title: "探究實作｜烷、醇、酸的特性",
    subtitle: "對應講義 P.8–12｜三種看起來一樣的液體，怎麼分？",
    state: () => ({ te: "", did: {}, dip: {}, who: K.newMatch(WHO) }),
    watch: ["te", "dip"],
    steps: [
      {
        name: "測試己烷",
        ask: "己烷倒進水裡，會怎樣？",
        guess: { opts: ["溶在水裡", "浮在水面", "沉到水底"], right: 1, why: "己烷不溶於水，密度又比水小，所以浮在上面。" },
        say: (s) => SAY[s.te] || "點上面的<b>四種測試</b>",
        svg: (s) => {
          let g = A.defs + K.chips("te", T, s.te, s.did, 8, { size: 23 }) + A.table(410);

          g += A.jar(76, 372, "己烷", "#8d7ab8");
          if (!s.te) g += A.text(300, 240, "無色液體", { size: 30, fill: C.soft }) + K.tube(300, 270, { w: 60, h: 130, lv: 0.6, liq: "rgba(240,240,220,.6)" });
          if (s.te === "pa") g += K.strip(300, 110, "#e9c65a", K.ph(7), { w: 80, h: 220, k: 0.5 }) + K.dropper(400, 240, "#efeeda") + A.tag(300, 370, "中性", "teal", { size: 28 });
          if (s.te === "wa") g += K.tube(300, 100, { w: 100, h: 294, lv: 0.55, top: ["#f1e6b8", 0.2] }) + D.arrow(420, 200, 360, 200, C.orange, 6) + A.text(464, 208, "己烷", { size: 26, fill: C.orange }) + A.text(440, 320, "水", { size: 26 });
          if (s.te === "fi") g += D.line(330, 330, 490, 276, "#8aa3b0", 9) + D.path("M 236 320 Q 242 360 290 360 Q 338 360 342 320 Z", C.ink, 4, { fill: "url(#baSteel)" }) + [-26, 0, 26].map((d, i) => A.flame(290 + d, 324, s.t + i, i === 1 ? 2.4 : 1.6)).join("");
          if (s.te === "li") g += K.bottle(300, 100, 190, 304) + D.path("M 207 310 L 393 310 L 393 392 Q 393 402 383 402 L 217 402 Q 207 402 207 392 Z", "none", 0, { fill: "#eef0ec" }) + A.flame(300, 220, s.t, 1) + D.line(300, 224, 300, 60, "#8aa3b0", 7) + A.tag(300, 356, "變混濁", "orange", { size: 28 });
          return g;
        },
        anim: (s) => s.te === "fi" || s.te === "li",
        hand: () => [70, 40, 0, -12],
        tasks: (s) => [[`四種測試都做（${Object.keys(s.did).length}/4）`, Object.keys(s.did).length === 4]],
        panel: (s) => H.row(...T.map(([k, n]) => H.btn(`${s.did[k] ? "✓ " : ""}${n}`, "te", k, { active: s.te === k }))),
      },
      {
        name: "找出酸",
        ask: "三支都是無色液體，哪一支是酸？",
        say: (s) => (Object.keys(s.dip).length < 3 ? "點每一支<b>試管</b>，用廣用試紙測" : "只有 <b>B</b> 變成橘紅色，它是<b>酸</b>"),
        svg: (s) => A.defs + D.rect(20, 214, 480, 20, "url(#baWood)", { r: 6 }) + D.rect(20, 372, 480, 20, "url(#baWood)", { r: 6 }) + TUBE.map(([n, , t], i) => `<g data-act="dip" data-v="${i}">${A.hit(TX[i] - 70, 20, 140, 400)}${K.strip(TX[i], s.dip[i] ? 96 : 30, "#e9c65a", s.dip[i] ? (t === "ac" ? K.ph(3) : K.ph(7)) : "", { w: 38, h: 150, k: 0.45 })}${K.tube(TX[i], 160, { w: 80, h: 224, lv: 0.6, liq: "rgba(214,236,245,.5)" })}</g>${A.text(TX[i], 428, n, { size: 32 })}${s.dip[i] ? "" : D.rect(TX[i] - 28, 24, 56, 162, "none", { r: 12, s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' })}`).join(""),
        hand: () => [100, 120, 0, 40],
        sub: (s) => H.table(["試管", "A", "B", "C"], [["試紙"].concat(TUBE.map(([, , t], i) => (s.dip[i] ? (t === "ac" ? "橘紅" : "綠") : "—")))]),
        tasks: (s) => [[`三支都測過（${Object.keys(s.dip).length}/3）`, Object.keys(s.dip).length === 3]],
        panel: () => `<div class="kit-three">${TUBE.map(([n], i) => H.btn(`測 ${n}`, "dip", i)).join("")}</div>`,
      },
      K.match("who", WHO, {
        name: "貼上標籤",
        ask: "看線索，A、B、C 各是什麼？",
        first: "把<b>名牌</b>拖到試管上",
        done: "醇是<b>中性</b>，有機酸是<b>酸性</b>",
        task: "貼好三支試管",
        draw: (s) => A.defs + TX.map((x, i) => K.tube(x, 92, { w: 74, h: 170, lv: 0.6, liq: "rgba(214,236,245,.5)" }) + A.text(x, 72, TUBE[i][0], { size: 32 }) + A.text(x, 296, ["中性，能消毒", "橘紅色，刺鼻", "中性，有劇毒"][i], { size: 23, fill: i === 1 ? C.orange : "#fff" }) + (s.who.ok["abc"[i]] ? "" : D.rect(x - 70, 310, 140, 42, "none", { r: 12, s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' }))).join(""),
      }),
      A.sortStep("use", USE, { name: "生活中的例子", ask: "它是烷類、醇類，還是有機酸？", lh: 42, done: "名字有「烷、醇、酸」，就是<b>最好的線索</b>" }),
    ],
    sorters: { use: USE },
    acts: Object.assign({
      te(s, k) { s.te = k; s.did[k] = true; },
      dip(s, i) { s.dip[i] = true; },
    }, K.matchActs("who", WHO)),
    quiz: [
      { q: "己烷燃燒後讓石灰水變混濁，表示己烷含有？", opts: ["碳", "鐵", "鈉"], a: 0, why: "碳燃燒產生二氧化碳。", hint: "讓石灰水變混濁的是哪一種氣體？", at: 0 },
      { q: "酒精的水溶液是？", opts: ["酸性", "中性", "鹼性"], a: 1, why: "醇類雖然有 OH，但不會解離，所以是中性。", hint: "看步驟 2 的 A 試管。", at: 1 },
      { q: "被螞蟻咬會紅腫，是因為螞蟻分泌？", opts: ["甲酸", "甲醇", "甲烷"], a: 0, why: "甲酸俗稱蟻酸。", hint: "螞蟻的「蟻」。" },
      { q: "瓦斯本來沒有味道，為什麼漏氣時會很臭？", opts: ["瓦斯壞掉了", "加了臭味劑，方便發現漏氣", "空氣變臭了"], a: 1, why: "為了安全，會添加臭味劑。", hint: "沒有味道的話，漏氣時誰會知道？" },
    ],
    win: "烷不溶於水、醇是中性、有機酸是酸性。",
  });
})(window);
