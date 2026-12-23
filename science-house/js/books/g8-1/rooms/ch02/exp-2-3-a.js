/**
 * exp-2-3-a.js｜2-3 探究實作一：認識色層分析（講義 P.58）
 * 濾紙畫線 → 控制水面高度 → 水往上爬把顏料分開
 */
(function (global) {
  const { define, H, D } = global.ScienceHouse.G8Lab;
  const PEN = {
    black: { n: "黑色", c: "#2b2b2b", parts: [["黃", "#f5c518", 0.88], ["紅", "#e0457b", 0.62], ["藍", "#2f7fd1", 0.38]] },
    red: { n: "紅色", c: "#d8343f", parts: [["黃", "#f5a718", 0.82], ["桃紅", "#e83e8c", 0.52]] },
  };
  const LINE = 1.5;

  define({
    id: "g8-1-exp-2-3-a",
    code: "CH2 · 2-3A",
    title: "探究實作｜認識色層分析",
    subtitle: "對應講義 P.58｜黑色彩色筆裡藏了哪些顏色？",
    state: () => ({ pen: "black", water: 2, climb: 0, run: false, bad: false, got: {} }),
    steps: [
      {
        name: "濾紙色層分析", kicker: "步驟 1 · 水會沿著濾紙往上爬", title: "調好水面高度，把濾紙放進去",
        round: (s) => `${PEN[s.pen].n}彩色筆`, premise: (s) => `水高 ${s.water} 公分，畫線在 ${LINE} 公分`,
        svg: (s) => {
          const p = PEN[s.pen];
          const base = 262;
          const cm = 26;
          const yl = base - LINE * cm;
          const wy = base - s.water * cm;
          const top = wy - s.climb * 170;
          let g = D.rect(190, 40, 140, base - 40, "#fdfcf6", { r: 2, s: "#cfd8dc" });
          if (s.climb > 0) g += D.rect(191, top, 138, base - top, "rgba(130,190,220,.28)", { r: 0 });
          if (s.bad) g += D.rect(120, wy, 280, base - wy, p.c, { r: 0, extra: 'opacity=".4"' });
          else if (s.climb > 0) p.parts.forEach(([n, c, r]) => {
            const y = yl - Math.max(0, yl - top) * r;
            g += D.rect(200, y - 5, 120, 10 + s.climb * 8, c, { r: 6, extra: 'opacity=".85"' }) + (s.climb >= 1 ? D.text(345, y + 6, n, { a: "start", fill: c === "#2f7fd1" ? "#8fc4ff" : c, size: 18 }) : "");
          });
          if (s.climb < 0.12 && !s.bad) g += D.line(204, yl, 316, yl, p.c, 6);
          g += D.rect(110, wy, 300, base - wy, "rgba(80,170,225,.42)", { r: 0 }) + D.path("M 104 206 L 110 262 Q 110 270 120 270 L 400 270 Q 410 270 410 262 L 416 206", "#cfe6f0", 3);
          g += D.line(150, yl, 188, yl, "#ffd84a", 2, 'stroke-dasharray="4 4"') + D.text(144, yl + 5, "畫線處", { a: "end", fill: "#ffd84a" }) + D.text(60, 60, "濾紙", { size: 17 }) + D.text(260, 292, "培養皿的水", { size: 14, fill: "#b7d3e3" });
          return g;
        },
        anim: (s) => s.run,
        sub: (s) => H.card("分離結果", "不同廠牌的彩色筆，結果會不一樣", H.table(["", "分離出的顏色"], ["black", "red"].map((k) => [PEN[k].n, s.got[k] ? PEN[k].parts.map((x) => x[0]).join("、") : "—"]))),
        tasks: (s) => [["分離黑色彩色筆", Boolean(s.got.black)], ["分離紅色彩色筆", Boolean(s.got.red)]],
        panel: (s) => H.pick(s, "pen", [["black", "黑色彩色筆"], ["red", "紅色彩色筆"]]) + H.slider(s, "water", "水的高度", 0.5, 2.5, 0.5, " 公分") + H.btn(s.run ? "水正在往上爬…" : "把濾紙放進水中", "go", null, { kind: "orange", disabled: s.run }) + (s.bad ? H.pill("水面蓋過畫線，顏料直接溶進水裡，沒有往上分開。把水調到比畫線低，再試一次。", "warn") : s.climb >= 1 ? H.pill(`${PEN[s.pen].n}分成 ${PEN[s.pen].parts.length} 種顏色：跑得高的，跟著水走的能力比較強。`, "success") : ""),
      },
    ],
    onInput(s) { s.run = false; s.climb = 0; s.bad = false; },
    tick(s, dt) {
      s.climb = Math.min(1, s.climb + dt / 4);
      if (s.climb >= 1) { s.run = false; s.got[s.pen] = true; return true; }
      return false;
    },
    acts: { go(s) { s.climb = 0; if (s.water > LINE) { s.bad = true; return; } s.bad = false; s.climb = 0.01; s.run = true; } },
    quiz: [
      { q: "黑色彩色筆分出好幾種顏色，說明它的顏料是？", opts: ["純物質", "混合物"], a: 1, why: "它由兩種以上的顏料混合而成。", hint: "純物質能用這種物理方法再分開嗎？" },
      { q: "水面為什麼不能超過畫線？", opts: ["濾紙會破掉", "顏料會直接溶到水裡", "水會爬太快"], a: 1, why: "顏料溶到培養皿的水裡，就不會沿濾紙分開。", hint: "把水調到 2 公分看看會怎樣。" },
      { q: "色層分析利用各種物質的什麼差異來分離？", opts: ["沸點不同", "顆粒大小不同", "在濾紙上附著和移動的能力不同"], a: 2, why: "附著能力強的跑得慢，留在比較低的地方。", hint: "為什麼有的顏色跑得高、有的跑得低？" },
    ],
    win: "色層分析最早就是用來分離植物的色素。",
  });
})(window);
