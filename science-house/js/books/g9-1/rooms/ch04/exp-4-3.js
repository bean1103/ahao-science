/**
 * exp-4-3.js｜4-3 探究實作：串聯與並聯的電壓（講義 P.127–129）｜看圖動手版
 * 自己組裝串聯 → 拖伏特計去量 → 改接成並聯再量 → 自己放電池，比較串聯和並聯（組裝在 circuit-kit.js）
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const P = global.ScienceHouse.PhysArt;
  const V = { ser: [1.5, 1.5, 3], par: [3, 3, 3] };
  const K = global.ScienceHouse.Circuit();
  const SP = K.rowY.map((y) => [K.x, y]);
  const HM = [260, 380];
  const n = (s, k) => Object.keys(s.got[k]).length;
  // 最後一步：兩顆電池的位置，和還沒放的電池
  const CP = { ser: [[204, 228], [316, 228]], par: [[260, 196], [260, 262]] };
  const CH = [260, 326];
  const full = (s, b) => Object.keys(s.cell[b]).length === 2;
  const lit = (s, b) => (b === "ser" ? full(s, b) : Object.keys(s.cell[b]).length > 0);
  const step = (k, o) => ({
    name: o.name, ask: o.ask, guess: o.guess,
    say: (s) => (n(s, k) === 3 ? o.done : n(s, k) ? "再量<b>其他地方</b>" : "把<b>伏特計</b>拖到燈泡上"),
    svg: (s) => {
      let g = K.draw(s, k, { lit: k === "ser" ? 0.45 : 0.95 });
      SP.forEach(([x, y], i) => { g += `<g data-act="mea" data-v="${k}|${i}">${A.hit(x - 90, y - 50, 180, 98)}</g>` + (s.got[k][i] ? A.tag(i === 2 ? 404 : 392, i === 2 ? y + 30 : y - 24, `${V[k][i].toFixed(1)} 伏特`, i === 2 ? "orange" : "teal", { size: 25 }) : ""); });
      return g + (n(s, k) < 3 ? A.item(s, `vm${k}`, HM, [92, 92], (x, y) => D.path(`M ${x - 34} ${y - 28} Q ${x - 62} ${y - 34} ${x - 70} ${y - 6} M ${x + 34} ${y - 28} Q ${x + 62} ${y - 34} ${x + 70} ${y - 6}`, "#ff7b6b", 5) + P.meter(x, y, "？", "伏特", "#ff7b6b"), false) : A.tag(260, 384, k === "ser" ? "1.5＋1.5＝3" : "都是 3 伏特", "teal", { size: 29 }));
    },
    anim: () => true,
    hand: (s) => (n(s, k) ? [600, 600, 0, 0] : [HM[0] + 6, HM[1] + 6, 0, (SP[1][1] - HM[1]) * 0.8]),
    drags: { [`vm${k}`]: A.drop(`vm${k}`, HM, SP.map(([x, y]) => [x - 100, y - 52, 200, 104]), (s, i) => { if (i !== undefined) s.got[k][i] = true; }) },
    tasks: (s) => [[`量三個地方（${n(s, k)}/3）`, n(s, k) === 3]],
    panel: (s) => `<div class="kit-three">${["燈泡 1", "燈泡 2", "電池"].map((t, i) => H.btn(`${s.got[k][i] ? "✓ " : "量"}${t}`, "mea", `${k}|${i}`, { disabled: Boolean(s.got[k][i]) })).join("")}</div>`,
  });

  define({
    show: true,
    id: "g9-1-exp-4-3",
    code: "CH4 · 4-3",
    title: "探究實作｜串聯與並聯的電壓",
    subtitle: "對應講義 P.127–129｜自己接出串聯和並聯，再用伏特計量",
    state: () => Object.assign(K.state(), { got: { ser: {}, par: {} }, bat: "ser", cell: { ser: {}, par: {} } }),
    onStep: K.onStep,
    steps: [
      K.build("ser", { name: "組裝串聯", ask: "把兩顆燈泡接成串聯", wire: "點兩個接點，接成<b>一條路</b>繞一圈", done: "接好了，下一步來<b>量電壓</b>" }),
      step("ser", { name: "串聯電壓", ask: "兩顆串聯，各分到多少電壓？", guess: { opts: ["都是 3 伏特", "3 伏特分成兩份"], right: 1, why: "串聯的燈泡要分電壓，1.5 加 1.5 等於 3。" }, done: "兩顆燈泡<b>分掉</b> 3 伏特" }),
      K.build("par", { name: "組裝並聯", ask: "元件不動，改接成並聯", wire: "每顆燈泡的兩端，都要連到<b>電池兩端</b>", done: "接好了，下一步來<b>量電壓</b>" }),
      step("par", { name: "並聯電壓", ask: "換成並聯，各得到多少電壓？", guess: { opts: ["都是 3 伏特", "3 伏特分成兩份"], right: 0, why: "並聯的燈泡兩端都直接接到電池，電壓都一樣。" }, done: "每個地方都<b>一樣</b>是 3 伏特" }),
      {
        name: "電池怎麼接",
        ask: "兩顆電池並聯，燈泡會更亮嗎？",
        guess: { opts: ["會，跟串聯一樣亮", "不會，和一顆電池一樣"], right: 1, why: "並聯的電壓還是 1.5 伏特，只是可以用比較久。" },
        say: (s) => (lit(s, "ser") && s.bat === "ser" ? "電池<b>串聯</b>：1.5＋1.5＝3 伏特，很亮" : full(s, "par") && s.bat === "par" ? "電池<b>並聯</b>：還是 1.5 伏特，用比較久" : s.bat === "par" && lit(s, "par") ? "一顆就亮了，<b>再放一顆</b>看看" : "把電池拖到<b>虛線框</b>裡"),
        svg: (s) => {
          const b = s.bat;
          const on = lit(s, b);
          let g = A.defs + P.wire(b === "par" ? "M 80 92 L 440 92 L 440 262 L 80 262 Z M 80 196 L 440 196" : "M 80 92 L 440 92 L 440 228 L 80 228 Z", on ? (b === "ser" ? 1.6 : 0.8) : 0, s.t);
          CP[b].forEach(([x, y], i) => { g += s.cell[b][i] ? P.cell(x, y, 100) : D.rect(x - 54, y - 26, 108, 52, "#16394a", { r: 10, s: C.orange, sw: 3.5, extra: 'stroke-dasharray="9 7"' }) + A.text(x, y + 8, "電池", { size: 24, fill: C.orange }); });
          g += `<g transform="translate(260 96) scale(1.3) translate(-260 -96)">${P.bulb(260, 96, on ? (b === "ser" ? 1 : 0.35) : 0, "")}</g>`;
          if (on) g += A.tag(86, 36, b === "ser" ? "3.0 伏特" : "1.5 伏特", b === "ser" ? "orange" : "teal", { size: 27 }) + A.text(434, 46, b === "ser" ? "很亮" : "比較暗", { size: 28 });
          g += P.chips("bat", [["ser", "電池串聯"], ["par", "電池並聯"]], b, { ser: full(s, "ser"), par: full(s, "par") }, 370, { size: 29, h: 64 });
          return g + (full(s, b) ? "" : A.text(330, 334, `×${2 - Object.keys(s.cell[b]).length}`, { size: 25, a: "start" }) + A.item(s, "cell", CH, [106, 44], (x, y) => P.cell(x, y, 100), true));
        },
        anim: (s) => lit(s, s.bat),
        hand: (s) => (full(s, s.bat) ? [600, 600, 0, 0] : [CH[0], CH[1] + 6, (CP[s.bat][0][0] - CH[0]) * 0.8, (CP[s.bat][0][1] - CH[1]) * 0.8]),
        drags: { cell: Object.assign(A.drop("cell", CH, [0, 0, 0, 0], () => {}), {
          end(s) {
            const m = s.mv;
            s.mv = null;
            if (!m) return;
            const i = CP[s.bat].findIndex(([x, y], q) => !s.cell[s.bat][q] && (!m.go || (Math.abs(x - m.x) < 66 && Math.abs(y - m.y) < 36)));
            if (i >= 0) s.cell[s.bat][i] = true;
          },
        }) },
        tasks: (s) => [["電池串聯", full(s, "ser")], ["電池並聯", full(s, "par")]],
        panel: (s) => H.row(H.btn("電池串聯", "bat", "ser", { active: s.bat === "ser" }), H.btn("電池並聯", "bat", "par", { active: s.bat === "par" })) + H.btn("放一顆電池", "cell", null, { disabled: full(s, s.bat) }),
      },
    ],
    acts: Object.assign({ mea(s, v) { const [k, i] = v.split("|"); s.got[k][i] = true; }, bat(s, k) { s.bat = k; }, cell(s) { const i = [0, 1].find((q) => !s.cell[s.bat][q]); if (i !== undefined) s.cell[s.bat][i] = true; } }, K.acts),
    quiz: [
      { q: "燈泡串聯時，電壓有什麼關係？", opts: ["兩顆加起來等於電池", "每顆都和電池一樣"], a: 0, why: "串聯會分電壓。", hint: "回步驟 2，1.5 和 3 有什麼關係？", at: 1 },
      { q: "燈泡並聯時，電壓有什麼關係？", opts: ["兩顆加起來等於電池", "每顆都和電池一樣"], a: 1, why: "並聯的電壓都一樣大。", hint: "回步驟 4，看三個數字。", at: 3 },
      { q: "兩顆 1.5 伏特的電池並聯，總電壓是？", opts: ["3 伏特", "1.5 伏特"], a: 1, why: "電壓不變，但是可以用比較久。", hint: "回步驟 5 看看。", at: 4 },
      { q: "伏特計要怎麼接？", opts: ["和燈泡串聯", "和燈泡並聯"], a: 1, why: "伏特計要接在燈泡的兩端。", hint: "剛剛伏特計的兩條線，接在哪裡？" },
    ],
    win: "遙控器要放兩顆電池，就是要讓電壓變大。",
  });
})(window);
