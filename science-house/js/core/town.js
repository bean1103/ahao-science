/**
 * town.js｜最外層的「開頂街町」：斜角俯視的老街，六棟探究實作屋打開屋頂，看得到裡面
 *
 * 畫面分三層：
 *   1. 底圖 img/town/land.webp（橫式）、port.webp（直式），用 Blender 算好，做法見 scripts/town/README.md
 *   2. 會動的東西：走路的人、燈籠和爐火的光（位置寫在 townData.js，和底圖一起產生）
 *   3. 門牌：冊名和星星進度，每次都用目前的紀錄畫，開放新的一冊不用重畫底圖
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const IMG = "img/town/";
  const M = 32; // 底圖的 1 公尺 = 世界座標 32
  const SERIF = "'Noto Serif TC', 'Songti TC', 'PMingLiU', serif";
  const SANS = "'Noto Sans TC', sans-serif";
  const REACH = 24; // 離街道中線多遠還能走
  const SPRITE = { px: 64, w: 134.4, h: 160, foot: 28.8, cols: 9 };
  const ME = { px: 96, w: 201.6, h: 240, foot: 43.2, size: 1.5 }; // 自己的人物：圖較細，畫得比路人大
  const PEOPLE = ["student", "girl", "keeper"];
  const calm = global.matchMedia ? global.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  // 相機角度（和 scripts/town/core.py 一致），用來把畫面上的方向換成人物面向
  const AZ = (25 * Math.PI) / 180;
  const SIN_EL = Math.sin((42 * Math.PI) / 180);

  const images = {};
  function image(name) {
    if (!images[name]) {
      const img = new Image();
      img.decoding = "async";
      img.src = IMG + name + ".webp";
      images[name] = img;
    }
    const img = images[name];
    if (!img.complete || !img.naturalWidth) return null;
    if (!img.shownAt) img.shownAt = performance.now();
    return img;
  }

  /* ---------------------------------------------------------------- 版面 */

  /** 整條街要留在畫面裡的範圍（公尺），上方多留標題的位置 */
  function safeBox(d, portrait) {
    const [x0, y0, x1, y1] = d.safe;
    return portrait
      ? { x: x0 - 0.35, y: y0 - 3.5, w: x1 - x0 + 0.7, h: y1 - y0 + 4.3 }
      : { x: x0 - 1, y: y0 - 3.3, w: x1 - x0 + 2, h: y1 - y0 + 5.2 };
  }

  /** 畫布大小：六棟房子都看得到，其餘空間用街景補滿；太寬太長時以底圖為界 */
  function stageSize(availW, availH) {
    const portrait = SH.Portrait.isPortrait(availW, availH);
    const d = SH.TownData[portrait ? "port" : "land"];
    const safe = safeBox(d, portrait);
    const px = Math.min(availW / safe.w, availH / safe.h); // 每公尺幾個 CSS 像素
    return { w: Math.floor(Math.min(availW, d.w * px)), h: Math.floor(Math.min(availH, d.h * px)), px };
  }

  function layout(room, size) {
    const portrait = SH.Portrait.isPortrait(size.w, size.h);
    const name = portrait ? "port" : "land";
    const d = SH.TownData[name];
    const safe = safeBox(d, portrait);
    const vw = size.w / size.px;
    const vh = size.h / size.px;
    const ox = Math.max(0, Math.min(d.w - vw, safe.x + safe.w / 2 - vw / 2));
    const oy = Math.max(0, Math.min(d.h - vh, safe.y + safe.h / 2 - vh / 2));
    const T = (p) => ({ x: (p[0] - ox) * M, y: (p[1] - oy) * M });
    const scale = size.px / M;
    const css = (n) => n / scale; // 螢幕上 n 像素換成世界座標，讓字在手機上也夠大

    const houses = d.houses.map((h) => {
      const base = room.houses.find((x) => x.bookId === h.bookId);
      const stand = T(h.stand);
      const top = T(h.sign);
      const signW = Math.min(css(portrait ? 160 : 190), 9 * M);
      const k = signW / 160;
      const signH = 44 * k;
      return Object.assign({}, base, {
        row: h.row,
        standX: stand.x,
        standY: stand.y,
        sign: { x: Math.max(css(6), Math.min(size.w / scale - signW - css(6), top.x + 0.6 * M - signW / 2)), y: top.y - signH * 0.8, w: signW, h: signH, k },
        hitPoly: h.poly.map(T),
        lamps: h.lamps.map(T),
        fires: h.fires.map(T),
      });
    });

    const spawn = T(d.houses[d.houses.length - 1].left);
    return Object.assign({}, room, {
      portrait: true, // 已依舞台排好版面，沿用直式版面的點擊、鏡頭規則
      town: true,
      tall: portrait,
      image: name,
      worldW: size.w / scale,
      worldH: size.h / scale,
      scale,
      css,
      map: { x: -ox * M, y: -oy * M, w: d.w * M, h: d.h * M },
      houses,
      roads: roads(d.houses, T),
      spawn,
    });
  }

  /* ---------------------------------------------------------------- 街道 */

  /** 街道網：每排房子前面一條街，房子之間的巷子通到後面那條街 */
  function roads(houses, T) {
    const nodes = [];
    const id = {};
    const add = (key, p) => {
      id[key] = nodes.length;
      nodes.push(Object.assign(T(p), { near: [] }));
    };
    houses.forEach((h) => {
      const spots = ["left", "stand", "lane"];
      if (h.row > 0) spots.push("laneTop"); // 第一排後面沒有街可以通
      if (h.row > 0 && h.col === 0) spots.push("leftTop");
      spots.forEach((k) => add(`${h.row},${h.col},${k}`, h[k]));
    });
    const edges = [];
    const link = (a, b) => {
      if (id[a] === undefined || id[b] === undefined) return;
      const p = nodes[id[a]];
      const q = nodes[id[b]];
      const len = Math.hypot(p.x - q.x, p.y - q.y);
      p.near.push([id[b], len]);
      q.near.push([id[a], len]);
      edges.push([id[a], id[b]]);
    };
    houses.forEach(({ row: r, col: c }) => {
      link(`${r},${c},left`, `${r},${c},stand`);
      link(`${r},${c},stand`, `${r},${c},lane`);
      link(`${r},${c},lane`, `${r},${c + 1},left`);
      if (r === 0) return;
      link(`${r},${c},lane`, `${r},${c},laneTop`);
      link(`${r},${c},laneTop`, `${r - 1},${c},stand`);
      if (c > 0) return;
      link(`${r},${c},left`, `${r},${c},leftTop`);
      link(`${r},${c},leftTop`, `${r - 1},${c},left`);
    });
    return { nodes, edges };
  }

  /** 街道上離 (x, y) 最近的點 */
  function nearestOnRoad(net, x, y) {
    let best = null;
    net.edges.forEach(([i, j]) => {
      const a = net.nodes[i];
      const b = net.nodes[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      const px = a.x + dx * t;
      const py = a.y + dy * t;
      const d = Math.hypot(x - px, y - py);
      if (!best || d < best.d) best = { x: px, y: py, d, i, j };
    });
    return best;
  }

  /** 沿街道走的最短路線 */
  function path(room, from, to) {
    const net = room.roads;
    const a = nearestOnRoad(net, from.x, from.y);
    const b = nearestOnRoad(net, to.x, to.y);
    const end = { x: b.x, y: b.y };
    if (a.i === b.i && a.j === b.j) return [end];
    const dist = net.nodes.map(() => Infinity);
    const prev = net.nodes.map(() => -1);
    const open = new Set(net.nodes.keys());
    [a.i, a.j].forEach((n) => (dist[n] = Math.hypot(net.nodes[n].x - a.x, net.nodes[n].y - a.y)));
    while (open.size) {
      let u = -1;
      open.forEach((n) => {
        if (u < 0 || dist[n] < dist[u]) u = n;
      });
      open.delete(u);
      net.nodes[u].near.forEach(([v, len]) => {
        if (dist[u] + len < dist[v]) {
          dist[v] = dist[u] + len;
          prev[v] = u;
        }
      });
    }
    const tail = (n) => dist[n] + Math.hypot(net.nodes[n].x - b.x, net.nodes[n].y - b.y);
    let n = tail(b.i) < tail(b.j) ? b.i : b.j;
    const out = [end];
    for (; n >= 0; n = prev[n]) out.unshift({ x: net.nodes[n].x, y: net.nodes[n].y });
    return out;
  }

  /** 鍵盤走路時，把位置留在街道上（碰到牆會沿著街滑過去） */
  function clamp(room, x, y) {
    const p = nearestOnRoad(room.roads, x, y);
    if (p.d <= REACH) return { x, y };
    const k = REACH / p.d;
    return { x: p.x + (x - p.x) * k, y: p.y + (y - p.y) * k };
  }

  /* ---------------------------------------------------------------- 人物 */

  /** 畫面上的移動方向 → 走路圖的第幾列（每 45 度一列） */
  function heading(dx, dy) {
    const gx = dx * Math.cos(AZ) - (dy / SIN_EL) * Math.sin(AZ);
    const gy = -dx * Math.sin(AZ) - (dy / SIN_EL) * Math.cos(AZ);
    return (Math.round(Math.atan2(gy, gx) / (Math.PI / 4)) + 8) % 8;
  }

  /** 依這一格移動了多少，更新面向和步伐 */
  function track(who, x, y) {
    const dx = x - (who.px === undefined ? x : who.px);
    const dy = y - (who.py === undefined ? y : who.py);
    const step = Math.hypot(dx, dy);
    who.px = x;
    who.py = y;
    who.moving = step > 0.05 && step < 60;
    if (!who.moving) return;
    who.dir = heading(dx, dy);
    who.stride = (who.stride || 0) + step / (who === hero ? 11 * ME.size : 11);
  }

  function drawPerson(ctx, who, x, y) {
    const mine = who === hero ? image(SH.Outfits.sheet()) : null;
    const size = who === hero ? ME.size : 1;
    ctx.fillStyle = "rgba(38, 30, 34, 0.3)";
    ctx.beginPath();
    ctx.ellipse(x + 7 * size, y + 1, 17 * size, 7 * size, -0.25, 0, Math.PI * 2);
    ctx.fill();
    const img = mine || image("people"); // 新衣服還在下載時，先用制服
    if (!img) return;
    const S = mine ? ME : SPRITE;
    const col = who.moving ? 1 + (Math.floor(who.stride) % 8) : 0;
    const dir = who.dir === undefined ? 6 : who.dir;
    const k = (M / S.px) * size;
    const sx = ((mine ? 0 : PEOPLE.indexOf(who.look) * SPRITE.cols) + col) * S.w;
    ctx.drawImage(img, sx, dir * S.h, S.w, S.h, x - (S.w * k) / 2, y - (S.h - S.foot) * k, S.w * k, S.h * k);
  }

  let walkers = [];
  let walkersIn = null;
  /** 路上的行人：在街道網上隨意散步，走到路口偶爾停一下 */
  function moveWalkers(room, dt) {
    const net = room.roads;
    if (walkersIn !== net) {
      walkersIn = net;
      walkers = ["girl", "keeper", "girl"].map((look, i) => {
        const at = (i * 7 + 3) % net.nodes.length;
        return { look, at, x: net.nodes[at].x, y: net.nodes[at].y, rest: i, dir: 6 };
      });
    }
    walkers.forEach((w) => {
      if (calm.matches) return;
      if (w.rest > 0) {
        w.rest -= dt;
        w.moving = false;
        return;
      }
      if (w.to === undefined) {
        const ways = net.nodes[w.at].near.map(([n]) => n).filter((n) => n !== w.last);
        w.to = ways.length ? ways[Math.floor(Math.random() * ways.length)] : w.last;
      }
      const goal = net.nodes[w.to];
      const dx = goal.x - w.x;
      const dy = goal.y - w.y;
      const d = Math.hypot(dx, dy);
      const step = 44 * dt;
      if (d <= step) {
        w.last = w.at;
        w.at = w.to;
        w.to = undefined;
        if (Math.random() < 0.3) w.rest = 1 + Math.random() * 3;
        return;
      }
      w.x += (dx / d) * step;
      w.y += (dy / d) * step;
      track(w, w.x, w.y);
    });
  }

  /* ---------------------------------------------------------------- 燈光 */

  let glowDot = null;
  function glow(ctx, p, r, alpha) {
    if (!glowDot) {
      glowDot = document.createElement("canvas");
      glowDot.width = glowDot.height = 64;
      const g = glowDot.getContext("2d");
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(255, 190, 96, 1)");
      grad.addColorStop(0.35, "rgba(255, 150, 52, 0.42)");
      grad.addColorStop(1, "rgba(255, 120, 30, 0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
    }
    ctx.globalAlpha = alpha;
    ctx.drawImage(glowDot, p.x - r, p.y - r, r * 2, r * 2);
  }

  /** 走進街町時，燈籠一棟接一棟亮起，之後像燭火一樣微微晃動 */
  function drawLights(ctx, room, t) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    room.houses.forEach((h, i) => {
      const on = calm.matches ? 1 : Math.max(0, Math.min(1, (t - 0.3 - i * 0.18) * 2.5));
      const sway = (k, amt) => (calm.matches ? 1 : 1 - amt + amt * Math.sin(t * 5.3 + k * 2.1) * Math.sin(t * 3.1 + k));
      h.lamps.forEach((p, k) => glow(ctx, p, 27, 0.5 * on * sway(i * 7 + k, 0.12)));
      h.fires.forEach((p, k) => {
        glow(ctx, p, 62 * sway(i + k, 0.1), 0.55 * on * sway(i + k + 3, 0.25));
        glow(ctx, p, 22, 0.8 * on * sway(i + k + 5, 0.3));
      });
    });
    ctx.restore();
  }

  /* ---------------------------------------------------------------- 門牌與標題 */

  function plate(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** 掛在後牆上的木框紙牌：左邊是代表器材，右邊是冊名和進度 */
  function drawSign(ctx, h, idx, near) {
    const st = SH.getBookStats(h.bookId);
    const ready = st.total > 0;
    const clear = ready && st.done >= st.total;
    const s = h.sign;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(s.k, s.k); // 以下都用 160×44 的座標
    ctx.fillStyle = "rgba(30, 18, 10, 0.4)";
    plate(ctx, 2, 4, 160, 44, 9);
    ctx.fill();
    ctx.fillStyle = near ? "#e8a33a" : "#5d3a20";
    plate(ctx, 0, 0, 160, 44, 9);
    ctx.fill();
    const paper = ctx.createLinearGradient(0, 0, 0, 44);
    paper.addColorStop(0, ready ? "#fdf5df" : "#e9e2d0");
    paper.addColorStop(1, ready ? "#efdcb2" : "#d3c8ae");
    ctx.fillStyle = paper;
    plate(ctx, 3, 3, 154, 38, 6.5);
    ctx.fill();
    // 冊別顏色的門簾邊
    ctx.save();
    plate(ctx, 3, 3, 154, 38, 6.5);
    ctx.clip();
    ctx.fillStyle = h.roofColor;
    ctx.fillRect(3, 3, 40, 38);
    ctx.fillStyle = "rgba(255, 246, 222, 0.82)";
    ctx.beginPath();
    ctx.arc(23, 22, 16.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const icons = image("icons");
    if (icons) ctx.drawImage(icons, idx * 132, 0, 132, 132, -1, -8, 48, 48);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const [grade, subject] = h.title.split("｜");
    ctx.fillStyle = "#2f1d11";
    ctx.font = `900 15px ${SERIF}`;
    ctx.fillText(grade, 69, 21, 42);
    ctx.font = `900 ${subject.length > 5 ? 11 : 12.5}px ${SERIF}`;
    ctx.fillText(subject, 123, 20.5, 62);
    ctx.font = `900 13px ${SANS}`;
    ctx.fillStyle = ready ? "#a8321c" : "#6d5c45";
    ctx.fillText(clear ? `★ 全部通關 ${st.done}/${st.total}` : ready ? `★ ${st.done}/${st.total} 實驗` : "建造中", 100, 36.5, 108);
    ctx.restore();
  }

  /** 上方標題：書法感的大字，下面一條藍布 */
  function drawTitle(ctx, room) {
    const css = room.css;
    const low = !room.tall && room.worldH * room.scale < 480; // 手機橫拿：畫面矮，標題移到左上角的空地
    const size = css(room.tall ? 34 : low ? 25 : Math.min(46, room.worldW * room.scale * 0.045));
    const cx = low ? room.houses[0].sign.x / 2 : room.worldW / 2;
    const y = css(room.tall || low ? 10 : 14) + size;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    ctx.font = `900 ${size}px ${SERIF}`;
    ctx.shadowColor = "rgba(20, 10, 4, 0.55)";
    ctx.shadowBlur = size * 0.35 * room.scale;
    ctx.strokeStyle = "#2b190d";
    ctx.lineWidth = size * 0.2;
    ctx.strokeText("探究實作屋", cx, y);
    ctx.shadowColor = "transparent";
    const ink = ctx.createLinearGradient(0, y - size, 0, y);
    ink.addColorStop(0, "#fffdf4");
    ink.addColorStop(1, "#f6deaa");
    ctx.fillStyle = ink;
    ctx.fillText("探究實作屋", cx, y);

    const small = size * 0.42;
    ctx.font = `900 ${small}px ${SERIF}`;
    const text = "選一棟房子，走進去動手做";
    const w = ctx.measureText(text).width + small * (low ? 1.4 : 3);
    const top = y + size * 0.26;
    const hgt = small * 1.75;
    ctx.fillStyle = "#24365c";
    ctx.fillRect(cx - w / 2, top, w, hgt);
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    for (let i = 1; i < 6; i++) ctx.fillRect(cx - w / 2 + (w * i) / 6, top, css(1), hgt);
    ctx.fillStyle = "#6b4325";
    ctx.fillRect(cx - w / 2 - small * 0.6, top - small * 0.16, w + small * 1.2, small * 0.3);
    ctx.fillStyle = "#fbf3df";
    ctx.fillText(text, cx, top + hgt * 0.72);
    ctx.restore();
  }

  /* ---------------------------------------------------------------- 整張畫面 */

  const hero = { look: "student", dir: 6 };

  function draw(engine, ctx, room) {
    const t = engine._sinceEnter();
    const dt = Math.min(0.05, Math.max(0, t - (draw.last || 0)));
    draw.last = t;
    const p = engine.player;

    ctx.fillStyle = "#8f877a";
    ctx.fillRect(0, 0, room.worldW, room.worldH);
    const img = image(room.image);
    if (img) {
      ctx.globalAlpha = Math.min(1, (performance.now() - img.shownAt) / 350);
      ctx.drawImage(img, room.map.x, room.map.y, room.map.w, room.map.h);
      ctx.globalAlpha = 1;
      drawLights(ctx, room, t);
    }

    if (p.target) {
      const pulse = 1 + (calm.matches ? 0 : Math.sin(t * 8) * 0.12);
      ctx.strokeStyle = "rgba(255, 214, 110, 0.95)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.target.x, p.target.y, 19 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 自己腳下的光圈，一眼就找得到
    const beat = calm.matches ? 0 : Math.sin(t * 3) * 0.06;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 27 * (1 + beat), 16 * (1 + beat), 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 206, 84, 0.3)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 232, 160, 0.95)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    moveWalkers(room, dt);
    track(hero, p.x, p.y);
    const crowd = walkers.map((w) => ({ who: w, x: w.x, y: w.y }));
    crowd.push({ who: hero, x: p.x, y: p.y });
    crowd.sort((a, b) => a.y - b.y).forEach((c) => drawPerson(ctx, c.who, c.x, c.y));

    room.houses.forEach((h, i) => drawSign(ctx, h, i, engine._isNear("house", h)));
    drawTitle(ctx, room);
  }

  if (document.fonts && document.fonts.load) {
    const words = "探究實作屋選一棟房子走進去動手做上下七八九年級生物理化地科（一二）・，G789";
    document.fonts.load(`900 16px 'Noto Serif TC'`, words).catch(() => {});
  }

  SH.Town = { stageSize, layout, path, clamp, draw };
})(window);
