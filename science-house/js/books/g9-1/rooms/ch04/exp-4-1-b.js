/**
 * exp-4-1-b.js｜4-1 探究實作：驗電瓶實驗（講義 P.108–109）｜看圖動手版
 * 帶電的尺靠近不碰 → 直接碰到再移開 → 用手指碰，把電放掉
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const C = A.C;
  const B = global.ScienceHouse.BioArt;
  const P = global.ScienceHouse.PhysArt;
  const HOME = [96, 250];
  const TOP = [330, 112]; // 迴紋針頂端
  const CLOTH = [[0, "沒摩擦的尺"], [1, "摩擦過的尺"]];
  const pos = (s) => s.rp || HOME;
  const gap = (s) => { const [x, y] = pos(s); return Math.hypot(x + 74 - TOP[0], y - TOP[1]); };
  const neg = (s) => s.step === 1 || s.ch === 1;
  const close = (s) => (s.rp ? Math.max(0, Math.min(1, (190 - gap(s)) / 130)) : 0);
  const open = (s) => (s.step === 1 && s.got ? 30 + (neg(s) ? close(s) * 8 : 0) : neg(s) ? close(s) * 34 : 0);
  const near = (s) => { if (s.step === 0) { if (close(s) > 0.75) { if (s.ch === 1) { s.ind = true; } else s.neu = true; } } else if (gap(s) < 34) { s.got = true; s.gnd = false; s.hitt = true; } };
  const view = (s) => {
    const a = open(s);
    const [x, y] = pos(s);
    let g = A.defs + A.table(410) + D.path("M 282 176 L 282 210 Q 218 226 218 278 L 218 390 Q 218 406 234 406 L 426 406 Q 442 406 442 390 L 442 278 Q 442 226 378 210 L 378 176 Z", C.line, 5, { fill: "rgba(214,243,255,.12)" }) + D.rect(276, 152, 108, 30, "#c98f4e", { r: 6, s: C.ink, sw: 4 });
    g += D.line(330, 112, 330, 292, C.ink, 12) + D.line(330, 112, 330, 292, "#c9d5dc", 7) + D.circle(330, 108, 15, "none", { s: "#c9d5dc", sw: 7 });
    g += [-1, 1].map((d) => `<g transform="rotate(${D.n1(-d * a)} 330 290)">${D.rect(330 + (d < 0 ? -20 : 2), 290, 18, 84, "url(#baSteel)", { r: 3, s: C.ink, sw: 3 })}${a > 9 ? A.text(330 + d * 11, 350, "−", { size: 32, fill: "#17324d" }) : ""}</g>`).join("");
    if (s.step === 0 && a > 9) g += A.text(372, 118, "＋＋", { size: 31, a: "start", fill: "#ff9a8c" });
    if (s.step === 1 && s.got) g += A.text(372, 118, "−−", { size: 34, a: "start", fill: "#8fdcff" });
    g += `<g data-drag="rod">${A.hit(x - 88, y - 38, 180, 76)}${D.rect(x - 74, y - 17, 148, 34, neg(s) ? "#7fc4ee" : "#c9d5dc", { r: 6, s: C.ink, sw: 4 })}${neg(s) ? [-48, -10, 28].map((d) => A.text(x + d + 8, y + 11, "−", { size: 32, fill: "#17324d" })).join("") : A.text(x, y + 9, "塑膠尺", { size: 25, fill: C.ink })}</g>`;
    return g + A.text(486, 330, "鋁箔", { size: 24, fill: C.soft });
  };
  const rod = { rod: { start(s, x, y) { const h = pos(s); s.off = [h[0] - x, h[1] - y]; }, move(s, x, y) { const lim = s.step === 0 ? 216 : 246; s.rp = [Math.max(80, Math.min(lim, x + s.off[0])), Math.max(30, Math.min(390, y + s.off[1]))]; near(s); }, end(s) { if (s.rp) { if (s.step === 0 && s.ind && s.ch === 1) s.away = true; if (s.step === 1 && s.got) s.stay = true; } s.rp = null; } } };

  define({
    show: true,
    id: "g9-1-exp-4-1-b",
    code: "CH4 · 4-1B",
    title: "探究實作｜驗電瓶實驗",
    subtitle: "對應講義 P.108–109｜兩片鋁箔，什麼時候會張開？",
    state: () => ({ ch: 0, rp: null, neu: false, ind: false, away: false, got: false, stay: false, gnd: false }),
    steps: [
      {
        name: "靠近不碰",
        ask: "帶電的尺靠近，鋁箔會怎樣？",
        guess: { opts: ["張開", "掉下來", "沒有反應"], right: 0, why: "尺上的電子把瓶裡的電子趕到鋁箔。兩片都帶負電，就互相推開。" },
        say: (s) => (s.rp && s.ch && close(s) > 0.5 ? "鋁箔<b>張開了</b>！放手讓尺離開" : s.away ? "尺離開，鋁箔就<b>合起來</b>" : s.ch ? "把<b>帶負電的尺</b>拖到迴紋針旁邊" : s.neu ? "沒反應。換<b>摩擦過的尺</b>試試" : "把<b>塑膠尺</b>拖到迴紋針旁邊"),
        svg: (s) => view(s) + P.chips("rod", CLOTH, s.ch, {}, 8, { size: 27, h: 56 }),
        hand: (s) => (s.neu || s.ind ? [600, 600, 0, 0] : [104, 270, 100, -110]),
        drags: rod,
        tasks: (s) => [["沒摩擦的尺靠近", s.neu], ["摩擦過的尺靠近", s.ind], ["把尺移開", s.away]],
        panel: (s) => H.row(...CLOTH.map(([v, n]) => H.btn(n, "rod", v, { active: s.ch === v }))) + H.row(H.btn("靠近迴紋針", "near", null, { kind: "orange" }), H.btn("移開", "away")),
      },
      {
        name: "碰到再移開",
        ask: "碰到再移開，鋁箔會合起來嗎？",
        guess: { opts: ["會合起來", "還是張開"], right: 1, why: "碰到的時候，電子已經跑進瓶子裡了，尺離開也不會帶走。" },
        say: (s) => (s.gnd ? "電子從手指<b>流走了</b>，鋁箔合起來" : s.stay && !s.rp ? "還是<b>張開</b>！點<b>手指</b>碰迴紋針" : s.got ? "電子<b>跑進瓶子</b>了，放手移開尺" : "把<b>帶負電的尺</b>拖去碰迴紋針"),
        svg: (s) => view(s) + (s.stay && !s.rp ? `<g data-act="ground">${A.hit(400, 10, 116, 150)}${B.hand(452, s.gnd ? 150 : 128, 0.95)}${s.gnd ? "" : B.aim(404, 12, 98, 128)}</g>` : ""),
        hand: (s) => (s.stay && !s.gnd ? [466, 100, 0, -8] : s.got ? [600, 600, 0, 0] : [104, 270, 130, -130]),
        drags: rod,
        tasks: (s) => [["用尺碰迴紋針", Boolean(s.hitt)], ["移開尺，看鋁箔", s.stay], ["用手指碰一下", s.gnd]],
        panel: (s) => `<div class="kit-three">${H.btn("尺碰上去", "touch", null, { kind: s.got || s.gnd ? "" : "orange" })}${H.btn("移開尺", "away", null, { disabled: !s.got })}${H.btn("手指碰", "ground", null, { disabled: !s.stay || s.gnd })}</div>`,
      },
    ],
    onStep(s) { s.rp = null; },
    acts: {
      rod(s, v) { s.ch = Number(v); s.rp = null; },
      near(s) { s.rp = [196, 112]; near(s); },
      touch(s) { s.rp = [246, 112]; near(s); },
      away(s) { rod.rod.end(s); },
      ground(s) { if (s.stay) { s.gnd = true; s.got = false; } },
    },
    quiz: [
      { q: "鋁箔為什麼會張開？", opts: ["兩片帶一樣的電，互相推開", "被尺的風吹開"], a: 0, why: "同性電相斥。", hint: "看兩片鋁箔上的符號。" },
      { q: "沒有碰到就移開尺，鋁箔會？", opts: ["合起來", "一直張開"], a: 0, why: "瓶子沒有得到電子，尺一走就恢復原狀。", hint: "回步驟 1 再試一次。", at: 0 },
      { q: "碰過再移開尺，鋁箔會？", opts: ["合起來", "一直張開"], a: 1, why: "電子留在瓶子裡，要用手指碰才會流走。", hint: "回步驟 2 看看。", at: 1 },
    ],
    win: "摸門把被電到，就是電子從你的手流走了。",
  });
})(window);
