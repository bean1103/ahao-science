/**
 * exp-6-4-b.js｜6-4 探究實作：化學性質相似的元素分類（講義 P.53，課本 P.168 探討活動）｜看圖動手版
 * 把碳酸鈉滴進五種溶液，看誰有白色沉澱 → 找出同族元素
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const S = [["氯化鎂", "鎂", true], ["氯化鈣", "鈣", true], ["氯化鋇", "鋇", true], ["氯化鈉", "鈉", false], ["氯化鉀", "鉀", false]];
  const pos = (i) => { const a = (-90 + i * 72) * (Math.PI / 180); return [194 + Math.cos(a) * 124, 208 + Math.sin(a) * 124]; };
  const n = (s) => Object.keys(s.add).length;
  const HOME = { fresh: [450, 104], old: [450, 316] };
  const put = (s, i) => { s.add[i] = true; s.last = i; s.bad = false; };
  const near = (m) => S.findIndex((_, i) => { const [x, y] = pos(i); return Math.hypot(m.x - x, m.y + 60 - y) < 62 || Math.hypot(m.x - x, m.y - y) < 54; });
  const pip = (c) => (x, y) => D.rect(x - 13, y - 66, 26, 44, c, { r: 12, s: C.ink, sw: 4 }) + D.path(`M ${x - 9} ${y - 24} L ${x - 9} ${y + 28} L ${x} ${y + 62} L ${x + 9} ${y + 28} L ${x + 9} ${y - 24} Z`, C.ink, 3, { fill: "#dff5ff" });
  const cfg = {
    groups: [["g1", "第 1 族（IA）"], ["g2", "第 2 族（IIA）"]],
    items: [1, 3, 0, 4, 2].map((i) => ({ name: S[i][1], note: `滴入碳酸鈉：${S[i][2] ? "白色沉澱" : "沒有沉澱"}`, g: S[i][2] ? "g2" : "g1", why: S[i][2] ? "有沉澱的是第 2 族。" : "沒有沉澱的是第 1 族。" })),
  };
  const drag = (k) => Object.assign(A.drop(k, HOME[k], [0, 0, 0, 0], () => {}), { end(s) { const m = s.mv; s.mv = null; if (!m || !m.go || m.x > 390) return; if (k === "old") { s.bad = true; return; } const i = near(m); if (i >= 0) put(s, i); } });

  define({
    show: true,
    id: "g8-1-exp-6-4-b",
    code: "CH6 · 6-4B",
    title: "探究實作｜化學性質相似的元素",
    subtitle: "對應講義 P.53（課本 P.168）｜滴入碳酸鈉，誰會產生白色沉澱？",
    state: () => ({ add: {}, last: -1, bad: false }),
    sorters: { fam: cfg },
    watch: ["put"],
    steps: [
      {
        name: "滴入碳酸鈉",
        ask: "滴入碳酸鈉，誰會變混濁？",
        guess: { opts: ["全部都會", "只有一部分會", "全部不會"], right: 1, why: "鎂、鈣、鋇會產生白色沉澱，鈉、鉀不會。反應相似的，就是同一族。" },
        say: (s) => (s.bad ? "<b>不行！</b>滴管沾到別的溶液，會汙染" : s.last < 0 ? "把<b>滴管</b>拖到每一格滴看看" : `${S[s.last][0]}：${S[s.last][2] ? "<b>白色沉澱</b>" : "<b>沒有沉澱</b>，還是透明"}`),
        svg: (s) => {
          let g = A.defs + D.circle(194, 208, 192, "#eef3f6", { s: "#b9c8d1", sw: 5 }) + D.circle(194, 208, 58, "#8fd6f2", { s: "#8aa3b0", sw: 4 }) + A.text(194, 217, "碳酸鈉", { size: 25, fill: C.ink });
          S.forEach(([name, , p], i) => {
            const [x, y] = pos(i);
            const on = s.add[i];
            g += `<g data-act="put" data-v="${i}">${D.circle(x, y, 54, "#bfe6f5", { s: s.last === i ? C.orange : "#8aa3b0", sw: s.last === i ? 7 : 4 })}`;
            if (on && p) g += D.circle(x, y, 47, "#fff") + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => D.circle(x + Math.cos(k * 2.4) * (12 + k * 3.4), y + Math.sin(k * 2.4) * (12 + k * 3.4), 7, "#c6d2d9")).join("");
            g += A.text(x, y + 9, name, { size: 25, fill: C.ink }) + "</g>";
          });
          g += A.text(450, 206, "每次換新的", { size: 24, fill: C.orange }) + A.text(450, 418, "同一支重複", { size: 24, fill: C.soft });
          return g + A.item(s, "old", HOME.old, [70, 142], pip("#9aa8b0"), true) + A.item(s, "fresh", HOME.fresh, [70, 142], pip(C.orange));
        },
        hand: () => [454, 130, -250, -30],
        drags: { fresh: drag("fresh"), old: drag("old") },
        sub: (s) => H.table(S.map((x) => x[0]), [S.map(([, , p], i) => (s.add[i] ? (p ? "白色沉澱" : "無沉澱") : "—"))]),
        tasks: (s) => [[`5 種都滴過（${n(s)}/5）`, n(s) === 5]],
        panel: (s) => `<div class="kit-q-title">換新滴管，滴入：</div><div class="kit-three">${S.map((x, i) => H.btn(`${s.add[i] ? "✓ " : ""}${x[0]}`, "put", i, { disabled: Boolean(s.add[i]) })).join("")}</div>`,
      },
      A.sortStep("fam", cfg, { name: "找出同族", ask: "它是第幾族的元素？", done: "同一族，<b>化學性質相似</b>", lh: 42 }),
    ],
    acts: { put },
    quiz: [
      { q: "哪些溶液加入碳酸鈉後會產生沉澱？", opts: ["氯化鈉、氯化鉀", "氯化鎂、氯化鈣、氯化鋇", "全部都會"], a: 1, why: "鎂、鈣、鋇都屬於第 2 族。", hint: "看紀錄表的「白色沉澱」。" },
      { q: "鎂、鈣、鋇的反應結果相似，是因為？", opts: ["它們在同一族", "它們在同一週期", "它們都含有氯"], a: 0, why: "同族元素的化學性質相似。", hint: "氯化鈉也含有氯，它有沉澱嗎？" },
      { q: "鍶 (Sr) 也在第 2 族，氯化鍶加入碳酸鈉會？", opts: ["產生沉澱", "沒有變化"], a: 0, why: "可以從同族的鈣、鋇推測鍶也會產生沉澱。", hint: "用同族元素的結果來推測。" },
    ],
    win: "知道一個元素的族，就能預測它的反應。",
  });
})(window);
