/**
 * exp-5-2.js｜5-2 探究實作：反應時間的測定（接尺實驗，講義 P.138–139）｜看圖動手版
 * 尺掉下來立刻接住，測 5 次算平均 → 依順序點出訊息走的路
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = global.ScienceHouse.BioArt;
  const G = 260; // 畫面上放慢了，讓學生接得到（真實是 980）
  const avg = (s) => (s.log.length ? s.log.reduce((a, b) => a + b, 0) / s.log.length : 0);
  const sec = (cm) => Math.sqrt((2 * cm) / 980).toFixed(2);
  const begin = (s) => { if (s.log.length >= 5 || s.ph === "wait" || s.ph === "fall" || s.cool > 0) return; s.ph = "wait"; s.cm = 0; s.w = 1 + Math.random() * 1.8; s.ft = 0; };
  const grab = (s) => {
    if (s.ph === "wait") { s.ph = "early"; s.cool = 0.4; } else if (s.ph === "fall") { s.ph = "got"; s.log.push(Math.max(0.5, Math.round(s.cm * 10) / 10)); s.cool = 0.4; }
  };
  const PATH = [["eye", "眼睛", 92, 96, "看到尺掉下來"], ["brain", "大腦", 260, 96, "決定要接"], ["cord", "脊髓", 428, 96, "把命令往下傳"], ["hand", "手", 428, 262, "手指夾住尺"]];
  const SPOT = { hand: [92, 96], eye: [428, 96], cord: [92, 262], brain: [428, 262] };
  const ICON = {
    eye: (x, y) => A.eye(x, y - 12, C.teal),
    brain: (x, y) => D.path(`M ${x - 40} ${y} Q ${x - 48} ${y - 34} ${x - 14} ${y - 42} Q ${x + 24} ${y - 52} ${x + 40} ${y - 20} Q ${x + 46} ${y + 8} ${x + 16} ${y + 10} L ${x + 8} ${y + 22} L ${x - 6} ${y + 10} Q ${x - 34} ${y + 14} ${x - 40} ${y} Z M ${x - 24} ${y - 18} q 12 -10 22 0 M ${x + 4} ${y - 26} q 12 0 14 12`, C.ink, 4, { fill: "#f4a9b8" }),
    cord: (x, y) => [-38, -18, 2, 22].map((d) => D.rect(x - 22, y + d - 16, 44, 16, "#e9f1f5", { r: 7, s: C.ink, sw: 3 })).join("") + D.line(x, y - 58, x, y + 20, "#ffd84a", 8),
    hand: (x, y) => B.hand(x, y + 28, 0.62),
  };
  const tap = (s, k) => { if (PATH[s.pt] && PATH[s.pt][0] === k) { s.pt += 1; s.tip = PATH[s.pt - 1][4]; s.bad = false; } else if (!PATH.slice(0, s.pt).some((p) => p[0] === k)) { s.bad = true; } };

  define({
    show: true,
    id: "g7-1-exp-5-2",
    code: "CH5 · 5-2",
    title: "探究實作｜反應時間的測定",
    subtitle: "對應講義 P.138–139｜尺掉下來，你多快接得到？",
    state: () => ({ ph: "ready", cm: 0, w: 0, ft: 0, cool: 0, log: [], pt: 0, tip: "", bad: false }),
    watch: ["begin", "grab"],
    steps: [
      {
        name: "接尺",
        ask: "尺掉下來，你多快接得到？",
        guess: { opts: ["馬上接到，0 公分", "掉一小段才接到"], right: 1, why: "眼睛看到、大腦決定、手才動，中間需要時間，所以尺一定會掉一段。" },
        say: (s) => (s.log.length >= 5 ? `平均 <b>${avg(s).toFixed(1)} 公分</b>，約 ${sec(avg(s))} 秒` : { ready: "點<b>準備</b>，尺會突然掉下來", wait: "看緊尺，掉了<b>馬上按</b>！", fall: "<b>快按！</b>", got: `<b>接到了！</b>掉了 ${s.log[s.log.length - 1]} 公分`, miss: "<b>沒接到</b>，再試一次", early: "<b>太早了！</b>尺還沒掉" }[s.ph]),
        svg: (s) => {
          const y = 40 + s.cm * 8; // 0 公分刻度在尺的下端，每公分 8
          let g = A.defs + `<clipPath id="rul"><rect x="0" y="0" width="520" height="440"/></clipPath><g clip-path="url(#rul)">${D.rect(126, y - 30, 74, 272, "#ffe08a", { r: 6, s: C.ink, sw: 4 })}`;
          for (let c = 0; c <= 30; c += 1) g += D.line(126, y + 236 - c * 8, 126 + (c % 5 ? 14 : 26), y + 236 - c * 8, C.ink, c % 5 ? 2 : 3.5);
          for (let c = 0; c <= 30; c += 10) g += A.text(178, Math.max(y - 6, y + 244 - c * 8), c, { size: 23, fill: C.ink });
          g += "</g>";
          // 手：準備時張開，接到後夾緊
          const o = s.ph === "got" ? 0 : 20;
          g += D.rect(56 - o, 262, 70, 34, "#f6c9a0", { r: 16, s: C.ink, sw: 4 }) + D.rect(200 + o, 262, 70, 34, "#f6c9a0", { r: 16, s: C.ink, sw: 4 }) + D.path(`M ${62 - o} 296 Q 60 372 163 372 Q 266 372 ${264 + o} 296`, C.ink, 40) + D.path(`M ${62 - o} 292 Q 60 370 163 370 Q 266 370 ${264 + o} 292`, "#f6c9a0", 32);
          for (let i = 0; i < 5; i += 1) g += D.rect(318, 14 + i * 42, 190, 36, i < s.log.length ? C.teal : "rgba(255,255,255,.1)", { r: 12 }) + A.text(413, 41 + i * 42, i < s.log.length ? `${s.log[i]} 公分` : `第 ${i + 1} 次`, { size: 25, fill: i < s.log.length ? C.ink : C.soft });
          const live = s.ph === "wait" || s.ph === "fall";
          if (s.log.length >= 5) g += A.tag(412, 330, `平均 ${avg(s).toFixed(1)}`, "orange", { size: 30 });
          else g += `<g ${live ? 'data-drag="grab"' : 'data-act="begin"'}>${D.circle(414, 336, 88, live ? "#f0452f" : C.orange, { s: "#fff", sw: 7 })}${A.text(414, 350, live ? "接住！" : s.log.length ? "下一次" : "準備", { size: 40, fill: live ? "#fff" : C.ink })}</g>`;
          return g;
        },
        anim: (s) => s.ph === "wait" || s.ph === "fall" || s.cool > 0,
        hand: () => [430, 372, 0, -12],
        drags: { grab: { start(s) { grab(s); } } },
        tasks: (s) => [[`接到 5 次（${s.log.length}/5）`, s.log.length >= 5]],
        panel: (s) => (s.ph === "wait" || s.ph === "fall" ? H.btn("接住！", "grab", null, { kind: "orange" }) : H.btn(s.log.length ? "下一次" : "準備", "begin", null, { kind: "orange", disabled: s.log.length >= 5 })) + H.desc("畫面裡的尺掉得比真的慢，才接得到。跟同學用真的尺再比一次。"),
      },
      {
        name: "訊息的路",
        ask: "接尺的時候，訊息先到哪裡？",
        guess: { opts: ["眼睛先看到", "手先動", "大腦先決定"], right: 0, why: "眼睛是受器，先收到訊息；手的肌肉是動器，最後才動。" },
        say: (s) => (s.pt >= 4 ? "眼睛、大腦、脊髓、手，<b>走完了</b>" : s.bad ? "<b>還沒輪到它</b>，再想一下" : s.pt ? `${s.tip}，<b>接下來呢？</b>` : "照訊息走的<b>順序</b>點圖"),
        svg: (s) => {
          let g = A.defs;
          const done = PATH.slice(0, s.pt).map((p) => p[0]);
          PATH.forEach(([k, n]) => {
            const [x, y] = SPOT[k];
            const i = done.indexOf(k);
            g += `<g data-act="tap" data-v="${k}">${D.rect(x - 84, y - 86, 168, 156, i >= 0 ? "rgba(94,226,192,.25)" : "rgba(255,255,255,.08)", { r: 24, s: i >= 0 ? C.teal : "#8aa3b0", sw: 5 })}${ICON[k](x, y - 8)}${A.text(x, y + 56, n, { size: 30 })}${i >= 0 ? D.circle(x + 66, y - 66, 24, C.teal, { s: C.ink, sw: 4 }) + A.text(x + 66, y - 55, i + 1, { size: 30, fill: C.ink }) : ""}</g>`;
          });
          return g + D.rect(20, 362, 480, 64, "#0d2230", { r: 20 }) + A.text(260, 404, [0, 1, 2, 3].map((i) => (i < s.pt ? PATH[i][1] : "？")).join(" → "), { size: 31, fill: s.pt >= 4 ? C.teal : C.orange });
        },
        hand: (s) => (s.pt ? [600, 600, 0, 0] : [436, 120, 0, -10]),
        tasks: (s) => [["照順序點出訊息的路", s.pt >= 4]],
        panel: (s) => H.row(...["手", "眼睛"].map((n) => H.btn(n, "tap", PATH.find((p) => p[1] === n)[0]))) + H.row(...["脊髓", "大腦"].map((n) => H.btn(n, "tap", PATH.find((p) => p[1] === n)[0]))),
      },
    ],
    onStep(s) { if (s.ph === "wait" || s.ph === "fall") { s.ph = "ready"; s.cm = 0; } },
    tick(s, dt) {
      if (s.cool > 0) s.cool -= dt;
      if (s.ph === "wait") { s.w -= dt; if (s.w <= 0) { s.ph = "fall"; return true; } }
      if (s.ph === "fall") { s.ft += dt; s.cm = Math.min(30, 0.5 * G * s.ft * s.ft); if (s.cm >= 30) { s.ph = "miss"; s.cool = 0.4; return true; } }
      return false;
    },
    acts: { begin, grab, tap },
    quiz: [
      { q: "接尺的時候，受器和動器分別在哪裡？", opts: ["受器在眼睛，動器在手", "受器在手，動器在眼睛"], a: 0, why: "眼睛接收訊息，手的肌肉做出動作。", hint: "回步驟 2，看第 1 個和最後一個。", at: 1 },
      { q: "看到尺掉下來才去接，是哪種行為？", opts: ["不經過大腦的反射", "經過大腦的有意識行為"], a: 1, why: "大腦先判斷，再命令手去接。", hint: "訊息有沒有經過大腦？" },
      { q: "小明平均 25 公分，小王平均 15 公分，誰反應快？", opts: ["小明", "小王"], a: 1, why: "尺掉得越短，表示越快接到。", hint: "掉得比較短，花的時間比較多還是少？" },
      { q: "只測一次，就能知道誰反應最快嗎？", opts: ["可以", "不行，要測很多次算平均"], a: 1, why: "每次都有誤差，平均比較可靠。", hint: "你自己的 5 次，都一樣嗎？", at: 0 },
    ],
    win: "開車、打球都要靠反應時間，精神好才會快。",
  });
})(window);
