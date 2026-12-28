/** exp-5-4.js｜5-4 肥皂的製造與性質（講義 P.27–29）｜皂化、鹽析、測酸鹼、去油汙、親油端親水端 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const A = global.ScienceHouse.BenchArt;
  const K = global.ScienceHouse.ChemArt;
  const C = A.C;

  const STEP = [["oil", "椰子油", "#f3c83e", [86, 66]], ["alc", "酒精", "#c9e6f2", [260, 66]], ["naoh", "氫氧化鈉", "#8fb4ff", [434, 66]]];
  const ZONE = [120, 150, 280, 250];
  const TIPS = { oil: "先放<b>椰子油</b>當原料", alc: "再加<b>酒精</b>，幫油和鹼混在一起", naoh: "一邊加熱，一邊加<b>氫氧化鈉</b>" };
  const next = (s) => STEP.map((q) => q[0]).find((k) => !s.in[k]);
  const put = (s, k) => { if (k === next(s)) { s.in[k] = true; s.tip = ""; if (k === "naoh") s.cook = true; } else if (!s.in[k]) s.tip = `順序不對，${TIPS[next(s)]}`; };
  const TRAY = K.tray("ing", STEP.map(([k, n, c, at]) => ({ k, n, col: c, at, on: (s) => !s.in[k] })), ZONE, put);
  const MOL = {
    y: 400,
    tags: [["w", "親水端"], ["o", "親油端"]],
    zones: [
      { k: "o", r: [10, 40, 300, 300], at: [150, 190], name: "長長的尾巴", why: "長鏈這一端，喜歡抓住油汙。" },
      { k: "w", r: [310, 40, 200, 300], at: [424, 190], name: "圓圓的頭", why: "圓頭這一端帶電，喜歡和水在一起。" },
    ],
  };
  const soapMol = (x, y, a, k) => `<g transform="translate(${D.n1(x)} ${D.n1(y)}) rotate(${D.n1(a)}) scale(${k || 1})">${D.path("M -46 0 l 9 -7 l 9 14 l 9 -14 l 9 14 l 9 -7", "#ffd45e", 6)}${D.circle(6, 0, 9, "#6fcbff", { s: C.ink, sw: 2 })}</g>`;
  define({
    show: true,
    id: "g8-2-exp-5-4",
    code: "CH5 · 5-4",
    title: "探究實作｜肥皂的製造與性質",
    subtitle: "對應講義 P.27–29｜油可以變成洗油的肥皂？",
    state: () => ({ in: {}, cook: false, c: 0, salt: false, f: 0, tip: "", lit: false, soap: false, sh: 0, mol: K.newMatch(MOL) }),
    watch: ["ing", "salt", "lit", "soap", "shake"],
    steps: [
      {
        name: "皂化反應",
        ask: "油加上什麼一起煮，會變成肥皂？",
        guess: { opts: ["醋酸", "氫氧化鈉", "食鹽"], right: 1, why: "油脂和氫氧化鈉共煮，產生肥皂和甘油，叫做皂化反應。" },
        say: (s) => s.tip || (s.c >= 1 ? "變成<b>黏稠狀</b>，肥皂和甘油混在一起" : s.cook ? "一邊加熱一邊<b>攪拌</b>，越來越稠" : TIPS[next(s)]),
        svg: (s) => {
          const n = Object.keys(s.in).length;
          const col = s.cook ? K.mix("#eed98a", "#fbf4dc", s.c) : s.in.alc ? "#f2dc92" : "#f3c83e";
          let g = A.defs + A.table(420) + A.stand(260, 328, 200, 420) + A.burner(260, 372, s.cook && s.c < 1, s.t) + K.beaker(260, 322, 190, 180, col, n ? 0.16 + n * 0.14 : 0);
          if (s.cook) { const w = s.c < 1 ? Math.sin(s.t * 5) * 34 : 30; g += D.line(300 + w, 118, 262 + w * 0.6, 306, "#dff1fa", 9); }
          if (s.c >= 1) g += Array.from({ length: 12 }, (_, i) => D.circle(180 + D.rnd(i, 1) * 160, 222 + D.rnd(i, 2) * 88, 9, "#fff", { extra: 'opacity=".7"' })).join("") + A.tag(260, 64, "皂化完成", "teal", { size: 30 });
          return g + TRAY.draw(s);
        },
        anim: (s) => s.cook && s.c < 1,
        hand: () => [96, 84, 130, 150],
        drags: TRAY.drags,
        tasks: (s) => [["照順序加三種藥品", Object.keys(s.in).length === 3], ["加熱攪拌到黏稠", s.c >= 1]],
        panel: (s) => `<div class="kit-three">${STEP.map(([k, n]) => H.btn(n, "ing", k, { disabled: Boolean(s.in[k]) })).join("")}</div>` + H.desc("氫氧化鈉會傷皮膚，真的操作時要戴手套和護目鏡。"),
      },
      {
        name: "鹽析",
        ask: "倒進飽和食鹽水，肥皂會在哪裡？",
        guess: { opts: ["溶解不見", "浮在上面", "沉在下面"], right: 1, why: "肥皂不溶於飽和食鹽水，密度又比較小，就浮上來，和甘油分開。" },
        say: (s) => (!s.salt ? "點<b>左邊燒杯</b>，倒進飽和食鹽水" : s.f < 1 ? "白色的肥皂<b>慢慢浮上來</b>" : "上層的<b>白色固體</b>就是肥皂"),
        svg: (s) => {
          const up = s.salt ? s.f : 0;
          let g = A.defs + A.table(410) + `<g data-act="salt">${A.hit(20, 90, 200, 260)}${s.salt ? `<g transform="translate(60 -10) rotate(38 120 200)">${K.beaker(120, 270, 130, 130, "#fbf4dc", 0.2 * (1 - s.f))}</g>` : K.beaker(120, 400, 140, 140, "#fbf4dc", 0.6) + A.text(120, 236, "皂化後的溶液", { size: 23 })}</g>`;
          g += K.beaker(370, 402, 220, 250, "rgba(150,205,230,.75)", 0.74);
          if (s.salt) g += Array.from({ length: 46 }, (_, i) => { const y0 = 250 + D.rnd(i, 2) * 140; const y1 = 214 + D.rnd(i, 3) * 26; return D.rect(278 + D.rnd(i, 1) * 168, y0 + (y1 - y0) * up, 18, 14, "#fffdf4", { r: 5, s: "#d8cfb4", sw: 1.5 }); }).join("");
          return g + A.tag(370, 340, "飽和食鹽水", null, { size: 25 }) + (s.f >= 1 ? A.tag(370, 176, "肥皂浮上來", "orange", { size: 28 }) : "");
        },
        anim: (s) => s.salt && s.f < 1,
        hand: () => [120, 330, 0, -12],
        tasks: (s) => [["讓肥皂浮上來", s.f >= 1]],
        panel: (s) => H.btn("倒進飽和食鹽水", "salt", null, { kind: "orange", disabled: s.salt }),
      },
      {
        name: "測性質、洗油汙",
        ask: "油和水本來分兩層，加肥皂搖一搖呢？",
        guess: { opts: ["還是分兩層", "混在一起，變混濁"], right: 1, why: "肥皂把油包成一顆顆小油滴，分散在水裡，所以能沖掉。" },
        say: (s) => (!s.lit ? "先用<b>紅色石蕊試紙</b>碰肥皂" : !s.soap ? "變<b>藍色</b>，肥皂是<b>鹼性</b>。再把<b>肥皂</b>丟進試管" : s.sh < 1 ? "點<b>試管</b>，用力搖一搖" : "油變成<b>小油滴</b>，分散在水裡了"),
        svg: (s) => {
          const j = s.soap && s.sh > 0 && s.sh < 1 ? Math.sin(s.t * 30) * 6 : 0;
          let g = A.defs + A.table(410);
          g += D.path("M 40 330 L 180 330 L 196 392 L 24 392 Z", C.ink, 4, { fill: "#fffdf4" }) + A.text(110, 372, "肥皂", { size: 27, fill: C.ink });
          if (s.lit) g += K.strip(110, 190, "#e76a78", "#4f7fdc", { w: 46, h: 146, k: 0.5 }) + A.tag(110, 160, "變藍，鹼性", "orange", { size: 24 });
          else g += A.item(s, "lit", [110, 120], [60, 150], (x, y) => K.strip(x, y - 72, "#e76a78", "", { w: 46, h: 144 }));
          const mix = s.sh >= 1;
          g += `<g data-act="shake" transform="translate(${D.n1(j)} 0)">${A.hit(290, 60, 180, 340)}${K.tube(380, 80, { w: 110, h: 322, lv: mix ? 0.66 : 0.5, liq: mix ? "#e9e3c4" : "rgba(150,215,240,.75)", top: mix ? null : ["#f3c83e", 0.16] })}${mix ? Array.from({ length: 16 }, (_, i) => D.circle(340 + D.rnd(i, 1) * 80, 206 + D.rnd(i, 2) * 160, 5 + D.rnd(i, 3) * 6, "#f3c83e", { s: "#c98420", sw: 1.5 })).join("") : ""}</g>`;
          if (!mix) g += A.text(476, 226, "油", { size: 27, fill: "#f3c83e" }) + A.text(476, 320, "水", { size: 27 });
          if (s.lit && !s.soap) g += A.item(s, "soap", [250, 300], [84, 56], (x, y) => D.rect(x - 38, y - 24, 76, 48, "#fffdf4", { r: 12, s: C.ink, sw: 3 }) + A.text(x, y + 9, "肥皂", { size: 24, fill: C.ink }));
          if (s.soap && !mix) g += D.rect(362, 200, 38, 26, "#fffdf4", { r: 7, s: C.ink, sw: 2 }) + A.tag(380, 46, "搖一搖", "orange", { size: 27 });
          return g;
        },
        anim: (s) => s.soap && s.sh > 0 && s.sh < 1,
        hand: () => [116, 140, 0, 170],
        drags: {
          lit: A.drop("lit", [110, 120], [10, 190, 210, 220], (s) => { s.lit = true; }),
          soap: A.drop("soap", [250, 300], [290, 40, 190, 370], (s) => { s.soap = true; }),
        },
        tasks: (s) => [["測肥皂的酸鹼性", s.lit], ["用肥皂把油和水混在一起", s.sh >= 1]],
        panel: (s) => `<div class="kit-three">${H.btn("石蕊試紙", "lit", null, { disabled: s.lit })}${H.btn("加肥皂", "soap", null, { disabled: !s.lit || s.soap })}${H.btn("搖一搖", "shake", null, { disabled: !s.soap || s.sh > 0 })}</div>`,
      },
      K.match("mol", MOL, {
        name: "肥皂分子",
        ask: "肥皂分子哪一端抓油，哪一端抓水？",
        first: "把<b>名牌</b>拖到肥皂分子上",
        done: "尾巴抓住<b>油</b>，頭拉著<b>水</b>，油汙就被帶走",
        draw: (s) => A.defs + D.path("M 60 120 l 34 -26 l 34 52 l 34 -52 l 34 52 l 34 -52 l 34 52 l 34 -52 l 34 26", "#ffd45e", 15) + D.circle(424, 120, 46, "#6fcbff", { s: C.ink, sw: 4 }) + A.text(424, 132, "－", { size: 40, fill: C.ink }) + (s.mol.ok.o ? "" : A.tag(150, 190, "？", null, { size: 27 })) + (s.mol.ok.w ? "" : A.tag(424, 190, "？", null, { size: 27 })) + D.circle(260, 302, 34, "#f3c83e", { s: "#c98420", sw: 3 }) + A.text(260, 312, "油", { size: 28, fill: C.ink }) + Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 360; const r = (a * Math.PI) / 180; return soapMol(260 + Math.cos(r) * 66, 302 + Math.sin(r) * 62, a, 0.8); }).join("") + A.text(80, 306, "水", { size: 30, fill: "#8fdcff" }) + A.text(440, 306, "水", { size: 30, fill: "#8fdcff" }),
      }),
    ],
    tick(s, dt) {
      if (s.step === 0 && s.cook && s.c < 1) { s.c = Math.min(1, s.c + dt / 3.5); return s.c >= 1; }
      if (s.step === 1 && s.salt && s.f < 1) { s.f = Math.min(1, s.f + dt / 3); return s.f >= 1; }
      if (s.step === 2 && s.sh > 0 && s.sh < 1) { s.sh = Math.min(1, s.sh + dt / 1.4); return s.sh >= 1; }
      return false;
    },
    acts: Object.assign({
      salt(s) { s.salt = true; },
      lit(s) { s.lit = true; },
      soap(s) { if (s.lit) s.soap = true; },
      shake(s) { if (s.soap && !s.sh) s.sh = 0.01; },
    }, TRAY.acts, K.matchActs("mol", MOL)),
    quiz: [
      { q: "皂化反應的產物是？", opts: ["肥皂和甘油", "酯和水", "食鹽和水"], a: 0, why: "油脂加氫氧化鈉，產生肥皂和甘油。", hint: "酸加醇才會產生酯。", at: 0 },
      { q: "把皂化後的溶液倒進飽和食鹽水，目的是？", opts: ["讓肥皂變鹹", "讓肥皂和甘油分開", "加快燃燒"], a: 1, why: "肥皂不溶於飽和食鹽水，浮上來就能取出，叫做鹽析。", hint: "看步驟 2 浮上來的是什麼？", at: 1 },
      { q: "肥皂水是？", opts: ["酸性", "中性", "鹼性"], a: 2, why: "它讓紅色石蕊試紙變藍，所以不適合洗羊毛。", hint: "紅色石蕊試紙變成什麼顏色？", at: 2 },
      { q: "肥皂能去油汙，是因為分子？", opts: ["一端親油、一端親水", "兩端都親油", "會把油燒掉"], a: 0, why: "親油端抓油，親水端把油帶進水裡。", hint: "看步驟 4 的分子。", at: 3 },
    ],
    win: "肥皂是油做的，卻能把油洗掉。",
  });
})(window);
