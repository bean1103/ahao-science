/** exp-2-2.js｜2-2 燃燒的鎂帶與二氧化碳（講義 P.41–42）｜繼續燃燒、氧搬家、會不會反應 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const PROD = {
    y: 398,
    tags: [["mgo", "白色氧化鎂"], ["c", "黑色碳粒"]],
    zones: [
      { k: "c", r: [20, 60, 200, 250], at: [110, 130], name: "瓶壁上的黑點", why: "黑點是二氧化碳失去氧以後，留下來的東西。" },
      { k: "mgo", r: [222, 60, 290, 290], at: [410, 262], name: "瓶底的白粉", why: "白粉是鎂得到氧以後，變成的東西。" },
    ],
  };
  const REACT = {
    items: [
      { name: "鎂＋二氧化碳", g: "y", why: "鎂的活性比碳大，搶得到氧。" },
      { name: "碳＋氧化銅", g: "y", why: "碳的活性比銅大，會產生紅棕色的銅。" },
      { name: "銅＋氧化鎂", g: "n", why: "銅的活性比鎂小，搶不到氧。" },
      { name: "碳＋氧化鐵", g: "y", why: "碳的活性比鐵大，煉鐵就是用這個反應。" },
      { name: "鐵＋二氧化碳", g: "n", why: "鐵的活性比碳小，搶不到氧。" },
      { name: "碳＋氧化鎂", g: "n", why: "碳的活性比鎂小，搶不到氧。" },
      { name: "鋅＋氧化銅", g: "y", why: "鋅的活性比銅大，搶得到氧。" },
    ],
    groups: [["y", "搶得到氧，會反應"], ["n", "搶不到，不反應"]],
  };
  const CAN = [70, 110];
  const MG = [70, 290];
  const jar = (s, soot) => {
    let g = D.path("M 226 366 L 414 366 L 414 392 Q 414 404 402 404 L 238 404 Q 226 404 226 392 Z", "none", 0, { fill: "rgba(150,215,240,.55)" });
    if (soot) g += Array.from({ length: 22 }, (_, i) => D.circle((i % 2 ? 232 : 408) + (D.rnd(i, 1) - 0.5) * 12, 130 + D.rnd(i, 2) * 220, 4 + D.rnd(i, 3) * 3, "#15181b", { s: "#5a6b74", sw: 1 })).join("") + K.pile(320, 366, 120, "#fff", 24, 6);
    return g + K.bottle(320, 60, 192, 346);
  };
  const mgBand = (x, y, t, lit) => (lit ? D.circle(x + 6, y - 8, 36 + 4 * Math.sin((t || 0) * 24), "#fff", { extra: 'opacity=".35"' }) + D.circle(x + 6, y - 8, 16, "#fff") : "") + D.path(`M ${x + 6} ${y - 8} q -14 16 0 30 q 14 14 0 30`, "#dfe7ec", 9);
  const canDraw = (x, y, t, lit) => (lit ? A.candle(x, y + 44, 80, t) : D.rect(x - 13, y - 1, 26, 45, "url(#baWax)", { r: 3, s: "#6b5a38", sw: 2 }) + D.line(x, y - 1, x, y - 10, "#40382e", 4));
  const O1 = [[330, 150], [450, 150]];
  define({
    show: true,
    id: "g8-2-exp-2-2",
    code: "CH2 · 2-2",
    title: "探究實作｜燃燒的鎂帶與二氧化碳",
    subtitle: "對應講義 P.41–42｜二氧化碳能滅火，但是滅得了鎂帶的火嗎？",
    state: () => ({ can: false, mg: false, mt: 0, prod: K.newMatch(PROD), got: 0 }),
    watch: ["can", "mg", "ox"],
    steps: [
      {
        name: "放進二氧化碳",
        ask: "燃燒的鎂帶放進二氧化碳裡，會熄滅嗎？",
        guess: { opts: ["馬上熄滅", "繼續燃燒"], right: 1, why: "鎂的活性比碳大，能把二氧化碳裡的氧搶過來，所以繼續燒。" },
        say: (s) => (s.mg ? (s.mt >= 1 ? "鎂帶在二氧化碳裡<b>繼續燒完</b>了！" : "哇，還是<b>很亮</b>！") : s.can ? "蠟燭<b>熄滅</b>了。換鎂帶試試" : "先把<b>蠟燭</b>放進裝滿二氧化碳的瓶子"),
        svg: (s) => {
          let g = A.defs + A.table(410);
          if (s.mg && s.mt < 1) g += D.circle(320, 210, 110 + 8 * Math.sin(s.t * 26), "#fff", { extra: 'opacity=".28"' }) + mgBand(316, 214, s.t, true) + K.smoke(320, 180, s.t, "#fff", 5);
          else if (s.can && !s.mg) g += canDraw(320, 260, s.t, false) + K.smoke(320, 240, s.t, "#c8d2d8", 4);
          g += jar(s, s.mt >= 1) + A.text(320, 38, "二氧化碳", { size: 27 });
          if (!s.can) g += A.item(s, "can", CAN, [70, 120], (x, y) => canDraw(x, y, s.t, true));
          g += A.text(70, 204, s.can ? "蠟燭 ✓" : "蠟燭", { size: 25, fill: s.can ? C.teal : "#fff" });
          if (!s.mg) g += A.item(s, "mg", MG, [80, 110], (x, y) => mgBand(x - 4, y - 18, s.t, true), !s.can);
          return g + A.text(70, 384, s.mg ? "鎂帶 ✓" : "鎂帶", { size: 25, fill: s.mg ? C.teal : "#fff" }) + (s.mt >= 1 ? A.tag(320, 220, "沒有熄滅", "orange", { size: 28 }) : "");
        },
        anim: (s) => !s.can || !s.mg || s.mt < 1,
        hand: (s) => (s.can ? [76, 300, 200, -90] : [76, 120, 200, 60]),
        drags: {
          can: A.drop("can", CAN, [210, 40, 220, 360], (s) => { s.can = true; }),
          mg: A.drop("mg", MG, [210, 40, 220, 360], (s) => { s.mg = true; }),
        },
        tasks: (s) => [["放進燃燒的蠟燭", s.can], ["放進燃燒的鎂帶", s.mt >= 1]],
        panel: (s) => H.row(H.btn("放蠟燭", "can", null, { disabled: s.can }), H.btn("放鎂帶", "mg", null, { disabled: s.mg, kind: s.can ? "orange" : "" })),
      },
      K.match("prod", PROD, {
        name: "找出生成物",
        ask: "瓶子裡的白粉和黑點，各是什麼？",
        first: "把<b>名牌</b>拖到白粉和黑點上",
        done: "鎂變成白色<b>氧化鎂</b>，二氧化碳變成黑色<b>碳</b>",
        draw: (s) => A.defs + `<g transform="translate(-60 -20) scale(.96)">${jar(s, true)}</g>` + D.rect(0, 366, 520, 74, "#123142", { r: 0 }) + D.line(150, 156, 166, 180, C.orange, 4) + D.line(330, 292, 290, 322, C.orange, 4) + (s.prod.ok.c ? "" : A.tag(90, 130, "黑點？", null, { size: 25 })) + (s.prod.ok.mgo ? "" : A.tag(410, 262, "白粉？", null, { size: 25 })),
      }),
      {
        name: "氧搬家",
        ask: "把氧原子從碳搬到鎂",
        say: (s) => (s.got === 0 ? "把<b>氧原子 O</b> 拖給鎂" : s.got === 1 ? "再搬一個，讓碳<b>把氧全部失去</b>" : "鎂得到氧是<b>氧化</b>，二氧化碳失去氧是<b>還原</b>"),
        svg: (s) => {
          let g = A.defs + D.rect(14, 46, 220, 270, "rgba(255,255,255,.07)", { r: 18, s: s.got === 2 ? C.orange : "#5b7a89", sw: 3 }) + D.rect(270, 46, 236, 270, "rgba(255,255,255,.07)", { r: 18, s: s.got === 2 ? C.teal : "#5b7a89", sw: 3 });
          g += K.atom(84, 120, "Mg", 1.3) + K.atom(84, 230, "Mg", 1.3) + K.atom(390, 150, "C", 1.35);
          for (let i = 0; i < 2; i += 1) g += i < s.got ? K.atom(154, 120 + i * 110, "O", 1.3) : A.item(s, `o${i}`, O1[i], [66, 66], (x, y) => K.atom(x, y, "O", 1.3), i !== s.got);
          g += A.text(124, 300, s.got === 2 ? "2 MgO 氧化鎂" : "2 Mg 鎂", { size: 26 }) + A.text(390, 300, s.got === 2 ? "C 碳" : "CO₂ 二氧化碳", { size: 26 });
          g += s.got === 2 ? A.tag(124, 354, "得到氧：氧化", "orange", { size: 26 }) + A.tag(390, 354, "失去氧：還原", "teal", { size: 26 }) : D.arrow(420, 350, 110, 350, C.orange, 8) + A.text(265, 392, "氧往這邊搬", { size: 25, fill: C.soft });
          return g + (s.got === 2 ? A.text(260, 416, "2 Mg + CO₂ → 2 MgO + C", { size: 28 }) : "");
        },
        hand: (s) => [O1[s.got === 1 ? 1 : 0][0], 164, -170, -20],
        drags: { o0: A.drop("o0", O1[0], [0, 30, 262, 300], (s) => { s.got = Math.max(1, s.got); }), o1: A.drop("o1", O1[1], [0, 30, 262, 300], (s) => { s.got = Math.min(2, s.got + 1); }) },
        tasks: (s) => [[`搬兩個氧原子（${s.got}/2）`, s.got === 2]],
        panel: (s) => H.btn("把一個 O 搬給鎂", "ox", null, { kind: "orange", disabled: s.got === 2 }),
      },
      A.sortStep("react", REACT, {
        name: "搶不搶得到氧",
        ask: "活性：鎂 > 碳 > 鋅 > 鐵 > 銅。會反應嗎？",
        lh: 42,
        done: "活性<b>大</b>的，才能搶走活性<b>小</b>的氧",
      }),
    ],
    sorters: { react: REACT },
    tick(s, dt) { if (s.mg && s.mt < 1) { s.mt = Math.min(1, s.mt + dt / 3); return s.mt >= 1; } return false; },
    acts: Object.assign({
      can(s) { s.can = true; },
      mg(s) { s.mg = true; },
      ox(s) { s.got = Math.min(2, s.got + 1); },
    }, K.matchActs("prod", PROD)),
    quiz: [
      { q: "鎂在二氧化碳中燃燒，瓶壁上的黑點是？", opts: ["氧化鎂", "碳", "氧化銅"], a: 1, why: "二氧化碳失去氧，剩下碳。", hint: "看步驟 2 的名牌。", at: 1 },
      { q: "鎂和二氧化碳反應時，鎂發生了？", opts: ["氧化反應", "還原反應", "沒有反應"], a: 0, why: "鎂得到氧，所以是氧化。", hint: "得到氧叫做什麼？", at: 2 },
      { q: "碳粉和氧化銅加熱，會看到什麼？", opts: ["白色的氧化鎂", "紅棕色的銅", "藍色的水"], a: 1, why: "碳搶走氧，氧化銅被還原成紅棕色的銅。", hint: "氧化銅失去氧，剩下什麼？" },
      { q: "鎂粉倉庫失火，不能用哪一種東西滅火？", opts: ["二氧化碳滅火器", "乾沙"], a: 0, why: "鎂在二氧化碳裡還會繼續燃燒。", hint: "回想步驟 1 的結果。", at: 0 },
    ],
    win: "得到氧是氧化，失去氧是還原，兩件事一定同時發生。",
  });
})(window);
