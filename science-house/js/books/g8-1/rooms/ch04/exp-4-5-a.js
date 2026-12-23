/**
 * exp-4-5-a.js｜4-5 探究實作一、二：陽光的色散、混合色光（講義 P.56–57）
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const RB = [["紅", "#ff4b4b"], ["橙", "#ff9a3c"], ["黃", "#ffe14a"], ["綠", "#4fd06a"], ["藍", "#3f8cff"], ["靛", "#3f51c8"], ["紫", "#9a4fe0"]];
  const MIX = { "": ["全暗", "#0c1c26"], r: ["紅色", "#ff0000"], g: ["綠色", "#00ff00"], b: ["藍色", "#0000ff"], rg: ["黃色", "#ffff00"], rb: ["洋紅色", "#ff00ff"], gb: ["青色", "#00ffff"], rgb: ["白色", "#ffffff"] };
  const key = (s) => ["r", "g", "b"].filter((k) => s[k]).join("");
  const good = (s) => s.ang >= 30 && s.ang <= 45;

  define({
    id: "g8-1-exp-4-5-a",
    code: "CH4 · 4-5A",
    title: "探究實作｜陽光的色散與混合色光",
    subtitle: "對應講義 P.56–57｜把白光拆開，再用紅綠藍三色光合成白光",
    state: () => ({ ang: 0, found: false, r: true, g: false, b: false, got: {} }),
    steps: [
      {
        name: "三稜鏡色散", kicker: "步驟 1 · 三稜鏡放在陽光下", title: "轉動三稜鏡，找出彩色光",
        round: "陽光與三稜鏡", premise: "不可以直接看太陽",
        svg: (s) => {
          const on = good(s);
          let g = D.path("M 0 210 L 226 158", "#fffbe6", 9);
          if (on) RB.forEach(([, c], i) => { g += D.path(`M 288 150 L 462 ${110 + i * 21} L 462 ${132 + i * 21} Z`, "none", 0, { fill: c, extra: 'opacity=".9"' }); });
          else g += D.path(`M 288 150 L 462 ${s.ang < 30 ? 90 : 240}`, "rgba(255,251,230,.35)", 6);
          g += `<g transform="rotate(${s.ang - 38} 256 150)">${D.path("M 256 84 L 320 192 L 192 192 Z", "#dff3ff", 4, { fill: "rgba(170,225,255,.35)" })}</g>` + D.rect(462, 60, 12, 220, "#dfe8ee", { r: 2 }) + D.text(468, 48, "白紙");
          if (on) g += RB.map(([n, c], i) => D.text(494, 128 + i * 21, n, { fill: i > 4 ? "#c9b6ff" : c, size: 17 })).join("");
          return g + D.circle(24, 40, 22, "#ffd84a") + D.text(96, 46, "陽光", { size: 17 });
        },
        tasks: (s) => [["轉到看見彩色光帶", s.found]],
        panel: (s) => H.slider(s, "ang", "三稜鏡的角度", 0, 70, 5, "°") + H.pill(good(s) ? "白光被分成紅、橙、黃、綠、藍、靛、紫。不同色光偏折的程度不同，紫光偏折最多，這就是色散。" : "慢慢轉，彩色光只在某些角度才會照到白紙上。", good(s) ? "success" : ""),
      },
      {
        name: "混合色光", kicker: "步驟 2 · 紅、綠、藍手指燈", title: "調出黃、洋紅、青和白光",
        round: "三色 LED 重疊", premise: (s) => `中央：${MIX[key(s)][0]}`,
        svg: (s) => {
          const on = [["r", 210, 110, "#ff0000", "紅"], ["g", 310, 110, "#00ff00", "綠"], ["b", 260, 192, "#0000ff", "藍"]];
          let g = D.rect(80, 10, 360, 280, "#050b10", { r: 14 }) + '<g style="isolation:isolate">';
          on.forEach(([k, x, y, c]) => { g += D.circle(x, y, 84, s[k] ? c : "#000", { extra: 'style="mix-blend-mode:screen"' }); });
          g += "</g>" + on.map(([, x, y]) => D.circle(x, y, 84, "none", { s: "rgba(255,255,255,.35)", sw: 1.5 })).join("");
          return g + D.text(150, 60, "紅燈", { fill: "#ff9a9a", size: 17 }) + D.text(372, 60, "綠燈", { fill: "#9affb0", size: 17 }) + D.text(372, 250, "藍燈", { fill: "#a9b8ff", size: 17 });
        },
        sub: (s) => H.card("混合紀錄", "", H.table(["紅＋綠", "紅＋藍", "綠＋藍", "紅＋綠＋藍"], [["rg", "rb", "gb", "rgb"].map((k) => (s.got[k] ? MIX[k][0] : "—"))])),
        tasks: (s) => [["紅、藍", "rb"], ["綠、藍", "gb"], ["紅、綠", "rg"], ["三色一起", "rgb"]].map(([n, k]) => [`打開${n}${k === "rgb" ? "，調出白光" : "兩種燈"}`, Boolean(s.got[k])]),
        panel: (s) => `<div class="kit-three">${[["r", "紅燈"], ["g", "綠燈"], ["b", "藍燈"]].map(([k, n]) => H.btn(`${n}${s[k] ? "：開" : "：關"}`, "led", k, { active: s[k] })).join("")}</div>` + `<div class="kit-swatch" style="background:${MIX[key(s)][1]}"></div>` + H.pill(`現在三個圓重疊的地方是：${MIX[key(s)][0]}`),
      },
    ],
    onInput(s) { if (good(s)) s.found = true; },
    acts: { led(s, k) { s[k] = !s[k]; if (key(s).length > 1) s.got[key(s)] = true; } },
    quiz: [
      { q: "陽光通過三稜鏡分成七種色光，說明陽光是？", opts: ["單色光", "由多種色光混合而成"], a: 1, why: "三稜鏡沒有替光染色，只是把它們分開。", hint: "彩色光是從哪裡來的？" },
      { q: "光的三原色是？", opts: ["紅、黃、藍", "紅、綠、藍", "青、洋紅、黃"], a: 1, why: "紅綠藍三色光可以混合出各種色光。", hint: "步驟 2 用了哪三種燈？" },
      { q: "紅光和綠光重疊，會看到？", opts: ["黃色", "黑色", "青色"], a: 0, why: "色光越加越亮，和顏料混色不一樣。", hint: "關掉藍燈，只開紅燈和綠燈。" },
      { q: "下列哪一個也是色散現象？", opts: ["雨後的彩虹", "鏡子裡的自己", "針孔成像"], a: 0, why: "小水滴像三稜鏡一樣，把陽光分開。", hint: "哪一個會出現七種顏色？" },
    ],
    win: "手機螢幕的每個小點，也是用紅綠藍三色光組成的。",
  });
})(window);
