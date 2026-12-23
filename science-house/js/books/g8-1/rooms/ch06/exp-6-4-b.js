/**
 * exp-6-4-b.js｜6-4 探究實作：化學性質相似的元素分類（講義 P.53，課本 P.168 探討活動）
 * 碳酸鈉水溶液分別滴入 5 種溶液，看有沒有沉澱
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const S = [["氯化鎂", "鎂", true], ["氯化鈣", "鈣", true], ["氯化鋇", "鋇", true], ["氯化鈉", "鈉", false], ["氯化鉀", "鉀", false]];
  const pos = (i) => { const a = (-90 + i * 72) * (Math.PI / 180); return [260 + Math.cos(a) * 98, 152 + Math.sin(a) * 98]; };
  const n = (s) => Object.keys(s.add).length;

  define({
    id: "g8-1-exp-6-4-b",
    code: "CH6 · 6-4B",
    title: "探究實作｜化學性質相似的元素",
    subtitle: "對應講義 P.53（課本 P.168）｜滴入碳酸鈉，誰會產生白色沉澱？",
    state: () => ({ wells: false, drop: "", add: {}, last: -1, cls: {}, tip: "", ok: false }),
    steps: [
      {
        name: "滴入碳酸鈉", kicker: "步驟 1 · 梅花水彩盤", title: "在 5 種溶液中分別滴入碳酸鈉",
        round: "梅花盤", premise: (s) => (s.wells ? "中央是碳酸鈉水溶液" : "先放入溶液"),
        svg: (s) => {
          let g = D.circle(260, 152, 146, "#eef3f6", { s: "#b9c8d1", sw: 4 }) + D.circle(260, 152, 42, s.wells ? "rgba(130,200,235,.55)" : "#d3dde3", { s: "#9fb4c0", sw: 3 }) + D.text(260, 157, "碳酸鈉", { size: 15, fill: "#172b3a" });
          S.forEach(([name, , p], i) => {
            const [x, y] = pos(i);
            const on = s.add[i];
            g += `<g data-act="put" data-v="${i}">${D.circle(x, y, 40, s.wells ? "rgba(130,200,235,.55)" : "#d3dde3", { s: s.last === i ? "#f28c38" : "#9fb4c0", sw: 4 })}`;
            if (on && p) g += D.circle(x, y, 34, "rgba(255,255,255,.95)") + [0, 1, 2, 3, 4, 5, 6].map((k) => D.circle(x + Math.cos(k * 2.4) * (8 + k * 3), y + Math.sin(k * 2.4) * (8 + k * 2.6), 5, "#cdd8de")).join("");
            g += D.text(x, y + 5, name, { size: 15, fill: "#172b3a" }) + "</g>";
          });
          return g + D.text(64, 40, "白色混濁", { size: 15, fill: "#fff" }) + D.text(64, 62, "＝有沉澱", { size: 15, fill: "#fff" });
        },
        sub: (s) => H.card("實驗紀錄", "碳酸鈉＋", H.table(S.map((x) => x[0]), [S.map(([, , p], i) => (s.add[i] ? (p ? "白色沉澱" : "無沉澱") : "—"))])),
        tasks: (s) => [["放入 5 種待測溶液", s.wells], ["選出不會汙染溶液的滴法", s.drop === "new"], [`5 種都滴過（${n(s)}/5）`, n(s) === 5]],
        panel: (s) => H.btn(s.wells ? "✓ 5 種溶液都是無色透明" : "放入溶液，觀察顏色", "wells", null, { kind: s.wells ? "" : "orange", disabled: s.wells }) + `<div class="kit-q-title" style="margin-top:12px">滴管要怎麼用？</div>` + H.pick(s, "drop", [["one", "同一支碰過每一格"], ["new", "不同溶液不混用滴管"]]) + (s.drop === "one" ? H.pill("滴管沾到別的溶液再放回去，會造成汙染，結果就不準了。", "warn") : "") + `<div class="kit-three">${S.map((x, i) => H.btn(`${s.add[i] ? "✓ " : "滴入"}${x[0]}`, "put", i, { disabled: !s.wells || s.drop !== "new" || Boolean(s.add[i]) })).join("")}</div>` + (s.last >= 0 ? H.pill(`碳酸鈉＋${S[s.last][0]}：${S[s.last][2] ? "產生白色沉澱" : "沒有沉澱，仍是透明"}。`) : ""),
      },
      {
        name: "找出同族", kicker: "步驟 2 · 反應相似的放在一起", title: "把 5 種元素分成兩族",
        round: "第 1 族與第 2 族", premise: "用沉澱結果判斷",
        svg: (s) => [["1", "第 1 族（IA）", 16], ["2", "第 2 族（IIA）", 268]].map(([g, t, x]) => D.rect(x, 24, 236, 256, "rgba(255,255,255,.07)", { r: 12, s: "#9fd0ff" }) + D.text(x + 118, 56, t, { size: 18, fill: "#ffd84a" }) + S.map((e, i) => [e, i]).filter(([, i]) => s.cls[i] === g).map(([e], k) => D.text(x + 118, 98 + k * 40, `${e[1]}：${e[2] ? "有沉澱" : "無沉澱"}`, { size: 18 })).join("")).join(""),
        tasks: (s) => [["5 種元素分類正確", s.ok]],
        panel: (s) => S.map((e, i) => `<div class="kit-pair"><b>${e[1]}</b>${H.btn("第 1 族", "cls", `${i}|1`, { active: s.cls[i] === "1" })}${H.btn("第 2 族", "cls", `${i}|2`, { active: s.cls[i] === "2" })}</div>`).join("") + H.btn("核對", "chk", null, { kind: "teal", disabled: Object.keys(s.cls).length < 5 }) + (s.tip ? H.pill(s.tip, s.ok ? "success" : "warn") : ""),
      },
    ],
    acts: {
      wells(s) { s.wells = true; },
      put(s, i) { if (s.wells && s.drop === "new") { s.add[i] = true; s.last = i; } },
      cls(s, v) { const [i, g] = v.split("|"); s.cls[i] = g; s.tip = ""; s.ok = false; },
      chk(s) { s.ok = S.every((e, i) => s.cls[i] === (e[2] ? "2" : "1")); s.tip = s.ok ? "正確！鈉、鉀是第 1 族，沒有沉澱；鎂、鈣、鋇是第 2 族，都會和碳酸根形成沉澱。" : "鈉在第 1 族。和它一樣沒有沉澱的，才是同一族。"; },
    },
    quiz: [
      { q: "哪些溶液加入碳酸鈉後會產生沉澱？", opts: ["氯化鈉、氯化鉀", "氯化鎂、氯化鈣、氯化鋇", "全部都會"], a: 1, why: "鎂、鈣、鋇都屬於第 2 族。", hint: "看紀錄表的「白色沉澱」。" },
      { q: "鎂、鈣、鋇的反應結果相似，是因為？", opts: ["它們在同一族", "它們在同一週期", "它們都含有氯"], a: 0, why: "同族元素的化學性質相似。", hint: "氯化鈉也含有氯，它有沉澱嗎？" },
      { q: "鍶 (Sr) 也在第 2 族，氯化鍶加入碳酸鈉會？", opts: ["產生沉澱", "沒有變化"], a: 0, why: "可以從同族的鈣、鋇推測鍶也會產生沉澱。", hint: "用同族元素的結果來推測。" },
    ],
    win: "知道一個元素的族，就能預測它的反應。",
  });
})(window);
