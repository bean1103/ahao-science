/** exp-2-3-b.js｜2-3 次氯酸鈉漂白作用（講義 P.46–48）｜漂醬油、氧化型和還原型、使用安全 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const KIND = {
    items: [
      { name: "次氯酸鈉", note: "漂白水的成分", g: "ox", why: "它讓色素氧化而褪色。" },
      { name: "二氧化硫", note: "漂白竹筷", g: "re", why: "它讓色素還原而褪色，殘留太多有害健康。" },
      { name: "氯氣", note: "自來水消毒", g: "ox", why: "它讓病原體氧化，達到消毒效果。" },
      { name: "臭氧", note: "殺死空氣中的細菌", g: "ox", why: "臭氧比氧氣活潑，很容易讓別的物質氧化。" },
      { name: "維他命C", note: "加在飲料裡", g: "re", why: "它自己先被氧化，讓別的物質還原。" },
      { name: "雙氧水", note: "漂白、消毒傷口", g: "ox", why: "過氧化氫會讓別的物質氧化。" },
    ],
    groups: [["ox", "讓別人氧化"], ["re", "讓別人還原"]],
  };
  const SAFE = {
    items: [
      { name: "打開窗戶通風", g: "y", why: "漂白水有刺激味，要通風。" },
      { name: "加鹽酸清潔劑", note: "想要洗得更乾淨", g: "n", why: "漂白水遇到酸會產生有毒的氯氣！" },
      { name: "戴手套", g: "y", why: "漂白水會傷皮膚。" },
      { name: "加清水稀釋", g: "y", why: "依照標示用冷水稀釋再用。" },
      { name: "裝進飲料瓶", note: "方便拿來用", g: "n", why: "別人可能會誤喝。" },
      { name: "直接倒在深色衣服", g: "n", why: "衣服的顏色會被漂掉。" },
    ],
    groups: [["y", "可以這樣做"], ["n", "不可以！"]],
  };
  const CUP = [130, 390];
  const JAR = { soy: [130, 60], bleach: [262, 60], water: [394, 60] };
  define({
    show: true,
    id: "g8-2-exp-2-3-b",
    code: "CH2 · 2-3B",
    title: "探究實作｜次氯酸鈉的漂白作用",
    subtitle: "對應講義 P.46–48｜醬油漬是被洗掉，還是變成沒有顏色？",
    state: () => ({ soy: 0, b: 0, w: 0, k: 0 }),
    watch: ["add"],
    steps: [
      {
        name: "漂白醬油漬",
        ask: "同樣滴 10 滴，漂白水和水，誰能讓醬油褪色？",
        guess: { opts: ["只有漂白水", "只有水", "兩個都可以"], right: 0, why: "水只是把醬油稀釋。漂白水裡的次氯酸鈉會讓色素氧化，變成沒有顏色。" },
        say: (s) => (s.soy < 10 ? "點<b>醬油</b>，把兩張衛生紙都染色" : s.b < 10 ? "點<b>漂白水</b>，滴在左邊" : s.w < 10 ? "點<b>水</b>，滴在右邊當對照" : s.k < 1 ? "等一下，看顏色<b>慢慢變淡</b>" : "左邊<b>變白</b>了，右邊還是褐色"),
        svg: (s) => {
          let g = A.defs + A.table(400);
          Object.entries({ soy: ["醬油", "#6b3a1e"], bleach: ["漂白水", "#4a9fd8"], water: ["水", "#7fd0ec"] }).forEach(([k, [n, c]]) => {
            const on = k === "soy" ? s.soy < 10 : k === "bleach" ? s.soy >= 10 && s.b < 10 : s.b >= 10 && s.w < 10;
            const v = k === "soy" ? s.soy : k === "bleach" ? s.b : s.w;
            g += `<g data-act="add" data-v="${k}">${A.hit(JAR[k][0] - 64, 14, 128, 130)}${A.jar(JAR[k][0], JAR[k][1], n, c)}${on ? D.rect(JAR[k][0] - 64, 16, 128, 88, "none", { r: 14, s: C.orange, sw: 3, extra: 'stroke-dasharray="8 7"' }) : ""}${A.text(JAR[k][0], 134, `${v}/10 滴`, { size: 24, fill: on ? C.orange : C.soft })}</g>`;
          });
          CUP.forEach((x, i) => {
            const stain = s.soy / 10;
            const col = K.mix("#fbfaf5", "#7a4322", stain * (i ? 1 - 0.2 * (s.w / 10) : 1 - 0.95 * s.k));
            g += D.path(`M ${x - 78} 376 Q ${x - 90} 330 ${x - 54} 322 Q ${x - 40} 292 ${x - 6} 312 Q ${x + 30} 284 ${x + 52} 320 Q ${x + 90} 330 ${x + 78} 376 Z`, "rgba(0,0,0,.25)", 2.5, { fill: col }) + D.path(`M ${x - 40} 362 q 20 -26 44 -8 M ${x + 14} 366 q 16 -30 36 -12`, "rgba(0,0,0,.16)", 3) + A.glass(x - 96, 192, 208, 388);
            g += A.text(x, 190, i ? "加水" : "加漂白水", { size: 26 });
          });
          return g + (s.k >= 1 ? A.tag(130, 420, "變白了", "orange", { size: 26 }) + A.tag(390, 420, "還是褐色", null, { size: 26 }) : "");
        },
        anim: (s) => s.b >= 10 && s.k < 1,
        hand: () => [130, 76, 0, -12],
        tasks: (s) => [["兩張衛生紙都染上醬油", s.soy >= 10], ["左邊滴漂白水，右邊滴水", s.b >= 10 && s.w >= 10], ["看顏色變化", s.k >= 1]],
        panel: (s) => `<div class="kit-three">${H.btn("滴醬油", "add", "soy", { disabled: s.soy >= 10 })}${H.btn("滴漂白水", "add", "bleach", { disabled: s.soy < 10 || s.b >= 10 })}${H.btn("滴水", "add", "water", { disabled: s.soy < 10 || s.w >= 10 })}</div>`,
      },
      A.sortStep("kind", KIND, { name: "氧化型和還原型", ask: "它是讓別人氧化，還是讓別人還原？", bin: 250, lh: 36, done: "讓別人氧化的，<b>自己被還原</b>；反過來也一樣" }),
      A.sortStep("safe", SAFE, { name: "用得安全", ask: "使用漂白水，可以這樣做嗎？", bin: 250, lh: 38, done: "漂白水<b>絕對不能</b>和酸性清潔劑混在一起" }),
    ],
    sorters: { kind: KIND, safe: SAFE },
    tick(s, dt) { s.k = Math.min(1, s.k + dt / 4); return s.k >= 1; },
    acts: {
      add(s, v) {
        if (v === "soy") s.soy = Math.min(10, s.soy + 5);
        else if (s.soy < 10) return;
        else if (v === "bleach") s.b = Math.min(10, s.b + 5);
        else s.w = Math.min(10, s.w + 5);
      },
    },
    quiz: [
      { q: "漂白水讓醬油褪色，是因為次氯酸鈉讓色素？", opts: ["氧化", "還原", "溶解後流走"], a: 0, why: "次氯酸鈉讓色素氧化，自己被還原。", hint: "看步驟 2，次氯酸鈉放在哪一箱？", at: 1 },
      { q: "右邊的杯子只加水，目的是？", opts: ["讓紙變濕比較好看", "當對照，證明不是水讓顏色變淡", "節省漂白水"], a: 1, why: "兩杯只差在加的液體不同，才能比較。", hint: "如果沒有右邊那一杯，會少了什麼證據？", at: 0 },
      { q: "漂白水和鹽酸清潔劑混合，會產生？", opts: ["氧氣", "有毒的氯氣", "水蒸氣"], a: 1, why: "所以兩種清潔劑絕對不能混用。", hint: "回想步驟 3 的卡片。", at: 2 },
      { q: "竹筷泡過二氧化硫會變白，這是哪一種作用？", opts: ["氧化作用", "還原作用"], a: 1, why: "二氧化硫讓色素還原而褪色。", hint: "它和維他命C同一箱。", at: 1 },
    ],
    win: "漂白就是用氧化或還原，讓色素變成無色。",
  });
})(window);
