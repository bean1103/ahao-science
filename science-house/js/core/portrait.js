/**
 * portrait.js｜直式版面（手機、平板直拿時自動套用）
 * 把橫式房間設定（room.js / house.config.js / campus.config.js）自動重排成一頁看得完的直式場景：
 *   園區：三條街（七、八、九年級），每條街兩棟房子
 *   大廳與教室：門／實驗台排成卡片，最下方是出口門
 * 新增章節或實驗台時不用另外設定座標，這裡會依數量自動排版。
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});

  const BASE_W = 400; // 直式世界的基準寬度（手機上約 1 單位 = 1px）
  const MAX_SCALE = 1.45; // 平板直拿時最多放大這麼多
  const WALL_H = 84;
  const PAD = 14;
  const WALK_GAP = 40; // 卡片之間的走道
  const DOOR_H = 58;
  const STAND = 18; // 站在卡片下緣外多遠
  const FONT = "'Noto Sans TC', sans-serif";

  /** 舞台可用空間是否適合直式版面 */
  function isPortrait(availW, availH) {
    return availW < 1000 && availH > availW * 1.05;
  }

  /** 依最低高度決定世界大小：整個場景一定放得進畫面 */
  function worldSize(availW, availH, minH) {
    let W = Math.max(BASE_W, availW / MAX_SCALE);
    let H = (W * availH) / availW;
    if (H < minH) {
      W *= minH / H;
      H = minH;
    }
    return { W, H, scale: availW / W };
  }

  /* ---------------------------------------------------------------- 園區 */

  function layoutCampus(room, availW, availH) {
    const { W, H, scale } = worldSize(availW, availH, 600);
    const C = 0.866;
    const S = 0.5;
    const BW = 100;
    const GAP = 14;
    const zones = { houseV1: 70, walkV0: 72, roadV0: 90, roadV1: 122 };
    const walkV = 81;
    const rowCount = Math.ceil(room.houses.length / 2);
    const topPad = 94;
    const step = (H - topPad - 156) / Math.max(1, rowCount - 1);
    const tx = W / 2 - 50;
    const laneX = Math.max(24, tx - 118);
    const streets = [];
    const houses = [];

    for (let r = 0; r < rowCount; r++) {
      const ty = topPad + r * step;
      const P = (u, v) => ({ x: tx + (u - v) * C, y: ty + (u + v) * S });
      // 人行道中線在 x 位置的 y 座標
      const walkY = (x) => ty + (walkV + walkV + (x - tx) / C) * S;
      streets.push({ P, tx, ty, zones, walkY });

      room.houses.slice(r * 2, r * 2 + 2).forEach((h, i) => {
        const u0 = i * (BW + GAP);
        const u1 = u0 + BW;
        const v1 = zones.houseV1;
        const Hh = [78, 84, 80][(r + i) % 3];
        const top = P((u0 + u1) / 2, v1 / 2);
        const signW = 142;
        const signH = 44;
        const signX = Math.max(8, Math.min(W - signW - 8, top.x - signW / 2 + (i ? 34 : -44)));
        const sign = { x: signX, y: top.y - Hh - signH - 8, w: signW, h: signH };
        const a = P(u0, v1);
        const b = P(u1, v1);
        const c = P(u1, 0);
        const d = P(u0, 0);
        const stand = P((u0 + u1) / 2, walkV);
        houses.push(
          Object.assign({}, h, {
            P,
            street: r,
            iso: { u0, u1, v0: 0, v1, H: Hh, idx: i, floors: 1 },
            sign,
            hitPoly: [a, b, c, { x: c.x, y: c.y - Hh }, { x: d.x, y: d.y - Hh }, { x: a.x, y: a.y - Hh }],
            standX: stand.x,
            standY: stand.y,
            sortY: ty + i - 1000,
          })
        );
      });
    }

    // 樹種在房子右側與最下方的草地，不擋招牌
    const furniture = [];
    const tree = (x, y, w) => furniture.push({ type: "tree", x: x - w / 2, y: y - w * 1.35, w, h: w * 1.35, solid: false });
    streets.forEach((st) => {
      tree(W - 24, st.ty + 82, 38);
      tree(W - 34, st.ty + 122, 32);
    });
    // 每條街兩盞路燈，立在馬路前緣
    streets.forEach((st, r) => {
      [60, 230].forEach((u, i) => {
        const p = st.P(u, zones.roadV1);
        furniture.push({ type: "pole", x: p.x - 8, y: p.y - 66, w: 16, h: 66, order: r * 2 + i, solid: false });
      });
    });
    const low = streets[streets.length - 1];
    tree(laneX + 10, low.walkY(laneX) + 84, 40);
    tree(laneX + 54, low.walkY(laneX) + 104, 34);

    const last = streets[streets.length - 1];
    const spawnX = tx + 6;
    return Object.assign({}, room, {
      portrait: true,
      worldW: W,
      worldH: H,
      scale,
      streets,
      laneX,
      houses,
      furniture,
      banner: null,
      walkPoly: null,
      spawn: { x: spawnX, y: last.walkY(spawnX) },
    });
  }

  /** 園區走路：沿人行道走，跨街時走左側連通步道，不會穿過房子 */
  function campusPath(room, from, to) {
    const nearest = (p) => {
      let best = room.streets[0];
      room.streets.forEach((st) => {
        if (Math.abs(p.y - st.walkY(p.x)) < Math.abs(p.y - best.walkY(p.x))) best = st;
      });
      return best;
    };
    const a = nearest(from);
    const b = nearest(to);
    const end = { x: to.x, y: b.walkY(to.x) };
    if (a === b) return [end];
    return [{ x: room.laneX, y: a.walkY(room.laneX) }, { x: room.laneX, y: b.walkY(room.laneX) }, end];
  }

  /* ---------------------------------------------------------- 大廳與教室 */

  function layoutIndoor(room, availW, availH) {
    const isExitDoor = (d) => d.targetRoom === "campus" || d.targetRoom === "lobby";
    const allDoors = room.doors || [];
    const cards = (room.stations || []).concat(allDoors.filter((d) => !isExitDoor(d)));
    const exits = allDoors.filter(isExitDoor);

    const cols = cards.length <= 3 ? 1 : 2;
    const rows = Math.max(1, Math.ceil(cards.length / cols));
    const top = WALL_H + PAD;
    const bottom = DOOR_H + 16;
    const { W, H, scale } = worldSize(availW, availH, top + bottom + rows * (54 + WALK_GAP));

    const cardH = Math.min(cols === 1 ? 150 : 132, (H - top - bottom) / rows - WALK_GAP);
    const rowStep = (H - top - bottom) / rows;
    const aisle = 44;
    // 單欄時走道在右側，雙欄時走道在中間
    const cardW = cols === 1 ? W - PAD * 2 - aisle : (W - PAD * 2 - aisle) / 2;
    const aisleX = cols === 1 ? W - PAD - aisle / 2 : W / 2;

    const place = (item, i) => {
      const x = PAD + (i % cols) * (cardW + aisle);
      const y = top + Math.floor(i / cols) * rowStep;
      return Object.assign({}, item, { x, y, w: cardW, h: cardH, standX: x + cardW / 2, standY: y + cardH + STAND });
    };
    const placed = cards.map(place);
    const stationCount = (room.stations || []).length;

    const floorY = H - bottom - WALK_GAP + STAND;
    const doorW = 150;
    const exitDoors = exits.map((d, i) => {
      const x = W / 2 - (exits.length * (doorW + 12) - 12) / 2 + i * (doorW + 12);
      return Object.assign({}, d, { x, y: H - bottom, w: doorW, h: DOOR_H, standX: x + doorW / 2, standY: floorY, isExit: true });
    });

    const chapterCount = placed.length - stationCount;
    const npcs = (room.npcs || []).slice(0, 1).map((n) =>
      Object.assign({}, n, {
        x: 62,
        y: H - 32,
        size: 80,
        hideName: true,
        standX: 108,
        standY: floorY,
        dialog: chapterCount
          ? `歡迎來到「${room.title.split("｜")[0]}」！這裡有 ${chapterCount} 間實驗室，點一扇門就會走進去。想換別冊，點最下面的門回園區。`
          : n.dialog,
      })
    );

    return Object.assign({}, room, {
      portrait: true,
      worldW: W,
      worldH: H,
      scale,
      wallH: WALL_H,
      aisleX,
      standYs: Array.from({ length: rows }, (_, r) => top + r * rowStep + cardH + STAND).concat(floorY),
      heading: room.title,
      subheading: stationCount
        ? `${stationCount} 座實驗台，點一下就開始`
        : `${chapterCount} 間實驗室，點一扇門走進去`,
      stations: placed.slice(0, stationCount),
      doors: placed.slice(stationCount).concat(exitDoors),
      npcs,
      furniture: [{ type: "plant", x: W - 74, y: H - 64, w: 36, h: 36, solid: false }],
      spawn: { x: W / 2, y: floorY },
    });
  }

  function indoorPath(room, from, to) {
    // 停在最近的走道上，避免停在卡片邊緣
    let y = to.y;
    if (Math.abs(to.x - room.aisleX) > 6) {
      y = room.standYs.reduce((best, v) => (Math.abs(v - to.y) < Math.abs(best - to.y) ? v : best), room.standYs[0]);
    }
    const end = { x: to.x, y };
    if (Math.abs(from.y - y) < 2) return [end];
    return [{ x: room.aisleX, y: from.y }, { x: room.aisleX, y }, end];
  }

  /* ---------------------------------------------------------------- 共用 */

  function layout(room, availW, availH) {
    return room.theme === "campus" ? layoutCampus(room, availW, availH) : layoutIndoor(room, availW, availH);
  }

  function path(room, from, to) {
    return room.streets ? campusPath(room, from, to) : indoorPath(room, from, to);
  }

  function hitTest(room, wx, wy) {
    const inRect = (r, m) => wx >= r.x - m && wx <= r.x + r.w + m && wy >= r.y - m && wy <= r.y + r.h + m;
    const found = (kind, item) => ({ kind, item, standX: item.standX, standY: item.standY });
    const houses = room.houses || [];
    // 招牌優先，才不會被隔壁房子搶走
    for (const h of houses) if (inRect(h.sign, 4)) return found("house", h);
    for (let i = houses.length - 1; i >= 0; i--) {
      if (SH.pointInPoly(wx, wy, houses[i].hitPoly)) return found("house", houses[i]);
    }
    for (const s of room.stations || []) if (inRect(s, 6)) return found("station", s);
    for (const d of room.doors || []) if (inRect(d, 6)) return found("door", d);
    for (const n of room.npcs || []) if (Math.abs(wx - n.x) <= 40 && wy >= n.y - 66 && wy <= n.y + 30) return found("npc", n);
    return null;
  }

  /* ---------------------------------------------------------------- 繪圖 */

  /** 字太長就縮小，仍放不下就換成兩行 */
  function fitText(ctx, text, cx, cy, maxW, size, weight) {
    const setFont = (s) => (ctx.font = `${weight || 900} ${s}px ${FONT}`);
    let s = size;
    setFont(s);
    while (ctx.measureText(text).width > maxW && s > size - 2) setFont(--s);
    if (ctx.measureText(text).width <= maxW) {
      ctx.fillText(text, cx, cy);
      return;
    }
    let cut = text.length;
    while (cut > 1 && ctx.measureText(text.slice(0, cut)).width > maxW) cut--;
    ctx.fillText(text.slice(0, cut), cx, cy - s * 0.6);
    ctx.fillText(text.slice(cut), cx, cy + s * 0.65);
  }

  function drawCampusGround(engine, ctx, room) {
    const W = room.worldW;
    const H = room.worldH;
    const grass = ctx.createLinearGradient(0, 0, 0, H);
    grass.addColorStop(0, "#a9d98a");
    grass.addColorStop(1, "#8cc866");
    ctx.fillStyle = grass;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(70, 130, 50, 0.22)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 110; i++) {
      const x = (i * 137) % W;
      const y = (i * 89) % H;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2, y - 4);
      ctx.moveTo(x + 3, y);
      ctx.lineTo(x + 4, y - 4);
    }
    ctx.stroke();

    // 左側連通步道
    const first = room.streets[0];
    const last = room.streets[room.streets.length - 1];
    const y0 = first.walkY(room.laneX);
    const y1 = last.walkY(room.laneX);
    ctx.fillStyle = "#e8e5dd";
    ctx.fillRect(room.laneX - 11, y0, 22, y1 - y0);
    ctx.strokeStyle = "rgba(150, 144, 132, 0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = y0; y < y1; y += 16) {
      ctx.moveTo(room.laneX - 11, y);
      ctx.lineTo(room.laneX + 11, y);
    }
    ctx.stroke();

    room.streets.forEach((st, i) => {
      const P = st.P;
      const Z = st.zones;
      const u0 = -320;
      const u1 = 560;
      const quad = (a, b, c, d, fill) => engine._isoQuad(ctx, P, a, b, c, d, fill);
      quad(-8, -6, 222, Z.walkV0, "#d9d6cd");
      quad(u0, Z.walkV0, u1, Z.roadV0, "#e8e5dd");
      ctx.strokeStyle = "rgba(150, 144, 132, 0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let u = u0; u <= u1; u += 20) {
        const a = P(u, Z.walkV0);
        const b = P(u, Z.roadV0);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
      quad(u0, Z.roadV0, u1, Z.roadV1, "#555b63");
      quad(u0, Z.roadV0, u1, Z.roadV0 + 3, "#d9534f");
      quad(u0, Z.roadV1 - 3, u1, Z.roadV1, "#f1efe8");
      const mid = (Z.roadV0 + Z.roadV1) / 2;
      for (let u = u0; u < u1; u += 30) quad(u, mid - 1.3, u + 16, mid + 1.3, "rgba(255,255,255,0.88)");
      // 左側步道跨過馬路的斑馬線（最後一條街下面沒有路要接）
      if (i < room.streets.length - 1) {
        const uc = (room.laneX - st.tx) / 0.866 + mid;
        ctx.save();
        quad(u0, Z.roadV0 + 4, u1, Z.roadV1 - 4);
        ctx.clip();
        ctx.fillStyle = "#555b63";
        ctx.fillRect(room.laneX - 14, P(uc, mid).y - 40, 28, 80);
        ctx.fillStyle = "rgba(250, 250, 248, 0.94)";
        for (let k = -40; k < 40; k += 9) ctx.fillRect(room.laneX - 12, P(uc, mid).y + k, 24, 5);
        ctx.restore();
      }
    });
  }

  function drawIndoor(engine, ctx, room) {
    const W = room.worldW;
    const H = room.worldH;
    ctx.fillStyle = room.floorColor || "#e7d7bc";
    ctx.fillRect(0, WALL_H, W, H - WALL_H);
    ctx.strokeStyle = room.floorLineColor || "#d7c3a1";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let y = WALL_H, row = 0; y < H; y += 34, row++) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      for (let x = (row % 2) * 60; x < W; x += 120) {
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 34);
      }
    }
    ctx.stroke();

    // 出口前的地毯
    if (room.rug) {
      ctx.fillStyle = room.rug.color;
      ctx.strokeStyle = room.rug.border;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(W / 2, room.spawn.y + 10, 72, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 牆與黑板
    ctx.fillStyle = room.wallColor || "#f5ebd8";
    ctx.fillRect(0, 0, W, WALL_H);
    ctx.fillStyle = "#c9a87c";
    ctx.fillRect(0, WALL_H - 9, W, 9);
    ctx.fillStyle = "#8c6239";
    engine._roundRect(ctx, 10, 8, W - 20, 62, 8);
    ctx.fill();
    ctx.fillStyle = "#2c4636";
    engine._roundRect(ctx, 15, 13, W - 30, 52, 5);
    ctx.fill();
    if (room.id === "lobby") SH.PixelFx.marquee(ctx, { x: 12.5, y: 10.5, w: W - 25, h: 57 }, engine._sinceEnter() - 0.3, ["#ffd84a"]);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f4f2e8";
    let size = 18;
    do {
      ctx.font = `900 ${size}px ${FONT}`;
    } while (ctx.measureText(room.heading).width > W - 48 && --size > 12);
    ctx.fillText(room.heading, W / 2, 36);
    ctx.fillStyle = "#b7d9c4";
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(room.subheading, W / 2, 56);
  }

  /** 被點到或走近時的外框 */
  function drawRing(engine, ctx, r, near, color) {
    ctx.strokeStyle = near ? "rgba(60, 198, 163, 0.95)" : color;
    ctx.lineWidth = near ? 4 : 2.5;
    engine._roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14);
    ctx.stroke();
  }

  function drawStation(engine, ctx, s, near) {
    const soon = Boolean(s.comingSoon);
    const done = !soon && SH.Progress.isDone(s.expId);
    const glow = 0.5 + 0.5 * Math.sin(engine.time * 4.5);
    const cx = s.x + s.w / 2;
    drawRing(engine, ctx, s, near, done ? "rgba(255, 216, 74, 0.7)" : `rgba(242, 140, 56, ${0.32 + glow * 0.35})`);

    ctx.fillStyle = "#6e4e31";
    engine._roundRect(ctx, s.x, s.y + 6, s.w, s.h - 4, 10);
    ctx.fill();
    ctx.fillStyle = soon ? "#2b3e4b" : "#1f3d4f";
    engine._roundRect(ctx, s.x, s.y, s.w, s.h - 4, 10);
    ctx.fill();
    ctx.strokeStyle = "#d9c7a7";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 「2-2 加速度影響因素」「任務 7｜成像方向台」→ 編號牌＋名稱
    const m = /^(\d+-\d+)\s+(.+)$/.exec(s.label) || /^([^｜]{1,8})｜(.+)$/.exec(s.label);
    const code = m ? m[1] : "";
    const name = m ? m[2] : s.label;
    const showSub = s.h >= 104 && s.sublabel;
    const mid = s.y + s.h / 2;

    ctx.textAlign = "center";
    ctx.font = `800 13px ${FONT}`;
    const tag = (done ? "★ " : "") + code;
    const iconY = showSub ? mid - 24 : mid - 10;
    if (tag) {
      const tw = ctx.measureText(tag).width + 16;
      ctx.fillStyle = done ? "#1f7a5c" : "#f28c38";
      engine._roundRect(ctx, cx + 4, iconY - 17, tw, 22, 7);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillText(tag, cx + 4 + tw / 2, iconY - 1.5);
    }
    ctx.font = `26px ${FONT}`;
    ctx.fillStyle = "#fff";
    ctx.fillText(s.icon || "🔬", tag ? cx - 20 : cx, iconY + 3);
    fitText(ctx, name, cx, showSub ? mid + 13 : mid + 24, s.w - 16, s.w > 240 ? 18 : 15);
    if (showSub) {
      ctx.fillStyle = "#c9dbe6";
      fitText(ctx, s.sublabel, cx, mid + 38, s.w - 14, 12, 600);
    }
  }

  function drawDoor(engine, ctx, d, near) {
    const cx = d.x + d.w / 2;
    if (near) drawRing(engine, ctx, d, true);
    ctx.fillStyle = d.targetRoom === "campus" ? "#2d5d47" : "#7c5130";
    engine._roundRect(ctx, d.x, d.y, d.w, d.h, 9);
    ctx.fill();
    ctx.fillStyle = d.locked ? "#a99f91" : d.color || "#b97a45";
    engine._roundRect(ctx, d.x + 5, d.y + 5, d.w - 10, d.h - 8, 6);
    ctx.fill();
    // 深色底讓白字在任何門色上都清楚
    ctx.fillStyle = "rgba(20, 30, 40, 0.42)";
    engine._roundRect(ctx, d.x + 5, d.y + 5, d.w - 10, d.h - 8, 6);
    ctx.fill();
    ctx.fillStyle = "#ffd84a";
    ctx.beginPath();
    ctx.arc(d.x + d.w - 13, d.y + d.h - 15, 4, 0, Math.PI * 2);
    ctx.fill();

    const mid = d.y + d.h / 2;
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    if (d.isExit) {
      fitText(ctx, d.targetRoom === "campus" ? "🌳 回園區" : "← 回大廳", cx, mid + 6, d.w - 24, 17);
      return;
    }
    const m = /^(Ch\d+)\s+(.+)$/.exec(d.shortLabel || d.label);
    if (m && d.h >= 78) {
      ctx.font = `900 17px ${FONT}`;
      ctx.fillStyle = "#ffe39a";
      ctx.fillText(m[1], cx, mid - 14);
      ctx.fillStyle = "#fff";
      fitText(ctx, m[2], cx, mid + 7, d.w - 18, 16);
      ctx.fillStyle = "#fffaf0";
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(d.locked ? "🚧 建造中" : d.badge || "", cx, mid + 26);
    } else {
      fitText(ctx, d.shortLabel || d.label, cx, mid - 3, d.w - 18, 15);
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(d.locked ? "🚧 建造中" : d.badge || "", cx, mid + 15);
    }
  }

  SH.Portrait = { isPortrait, layout, path, hitTest, drawCampusGround, drawIndoor, drawStation, drawDoor };
})(window);
