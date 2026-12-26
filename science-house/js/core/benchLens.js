/**
 * benchLens.js｜實驗台放大鏡：把工作台的裝置圖放大 2 倍看細節，操作實驗時也能開著
 * - 滑鼠：放大鏡跟著游標；移到右邊操作面板時，放大鏡停在原地繼續顯示最新畫面
 * - 手指：按住圖拖曳，鏡片在手指上方，放開就停在那裡
 * - 方向鍵：焦點在「放大鏡」按鈕上時可以移動
 * 鏡片裡是工作台的即時複本，實驗每次重畫都會跟著更新；鏡片本身不擋點擊。
 * 所有實驗台共用，由 labModal.js 建立，各實驗不用另外設定。
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const ZOOM = 2;
  const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M15 15 L21 21" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/></svg>';
  // 鏡片半徑＝100 的座標；手柄朝右，再用 CSS 轉方向
  const FRAME = `<svg class="lens-grip" viewBox="-110 -30 350 60" aria-hidden="true">
      <defs>
        <linearGradient id="lensSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f8f9"/><stop offset=".5" stop-color="#aab4bb"/><stop offset="1" stop-color="#5c676f"/></linearGradient>
        <linearGradient id="lensRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4806c"/><stop offset=".5" stop-color="#d8432f"/><stop offset="1" stop-color="#8d2013"/></linearGradient>
        <linearGradient id="lensGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#e2ab2c"/><stop offset="1" stop-color="#8a5f0c"/></linearGradient>
      </defs>
      <rect x="104" y="-8" width="34" height="16" fill="url(#lensSteel)"/>
      <rect x="134" y="-14" width="96" height="28" rx="13" fill="url(#lensRed)"/>
      <rect x="128" y="-16" width="13" height="32" rx="3" fill="url(#lensGold)"/>
      <rect x="150" y="-9" width="66" height="4" rx="2" fill="#fff" opacity=".4"/>
    </svg>`;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  class BenchLens {
    /** onToggle(on)：開關時通知彈窗（例如先把「放大圖」縮回） */
    constructor(shell, contentEl, beforeBtn, onToggle) {
      this.shell = shell;
      this.contentEl = contentEl;
      this.onToggle = onToggle;
      this.on = false;
      this.at = { u: 0.5, v: 0.5 }; // 正在看工作台的哪一點（0~1）
      this.pos = null; // 平滑移動中的位置（px）
      this.R = 80;
      this.raf = 0;
      this.dirty = false;
      this.finger = null;
      this.calm = global.matchMedia ? global.matchMedia("(prefers-reduced-motion: reduce)") : null;

      this.btn = document.createElement("button");
      this.btn.type = "button";
      this.btn.className = "lab-lens-btn";
      this.btn.setAttribute("aria-pressed", "false");
      this.btn.innerHTML = `${ICON}<span>放大鏡</span>`;
      beforeBtn.before(this.btn);

      this.layer = document.createElement("div");
      this.layer.className = "lens-layer";
      this.layer.setAttribute("aria-hidden", "true");
      this.layer.hidden = true;
      this.layer.innerHTML = `<div class="lens">${FRAME}<div class="lens-glass"><div class="lens-copy"></div></div><div class="lens-rim"></div></div>`;
      shell.appendChild(this.layer);
      this.lens = this.layer.querySelector(".lens");
      this.copy = this.layer.querySelector(".lens-copy");

      this.btn.addEventListener("click", () => this.toggle(!this.on));
      this.btn.addEventListener("keydown", (e) => this._key(e));
      shell.addEventListener("pointerdown", (e) => this._down(e));
      shell.addEventListener("pointermove", (e) => this._move(e));
      ["pointerup", "pointercancel"].forEach((n) => global.addEventListener(n, (e) => { if (e.pointerId === this.finger) this.finger = null; }));
      contentEl.addEventListener("scroll", () => this.wake(), { passive: true });
      global.addEventListener("resize", () => this.wake());
      this.observer = new MutationObserver(() => { this.dirty = true; this.wake(); });
    }

    bench() {
      return this.contentEl.querySelector(".bench-box");
    }

    toggle(on) {
      if (on === this.on) return;
      this.on = on;
      this.btn.setAttribute("aria-pressed", String(on));
      this.contentEl.classList.toggle("lens-on", on);
      this.layer.hidden = !on;
      this.finger = null;
      this.pos = null;
      this.observer.disconnect();
      if (this.onToggle) this.onToggle(on);
      if (on) {
        this.at = { u: 0.5, v: 0.5 };
        this.dirty = true;
        this.observer.observe(this.contentEl, { childList: true, subtree: true, attributes: true, characterData: true });
        const bench = this.bench();
        if (bench && bench.getBoundingClientRect().top < this.contentEl.getBoundingClientRect().top) this.contentEl.scrollTop = 0;
        this.wake();
      } else {
        global.cancelAnimationFrame(this.raf);
        this.raf = 0;
        this.copy.textContent = "";
      }
    }

    wake() {
      if (this.on && !this.raf) {
        this.last = 0;
        this.raf = global.requestAnimationFrame((t) => this._frame(t));
      }
    }

    /* ---------- 移動 ---------- */
    _down(e) {
      if (!this.on || !e.isPrimary || !e.target.closest(".bench-box")) return;
      if (e.pointerType !== "mouse") this.finger = e.pointerId;
      this._aim(e);
    }
    _move(e) {
      if (!this.on || !e.isPrimary) return;
      if (e.pointerType === "mouse" ? e.target.closest(".bench-box") : e.pointerId === this.finger) this._aim(e);
    }
    _aim(e) {
      const bench = this.bench();
      if (!bench) return;
      const r = bench.getBoundingClientRect();
      const touch = e.pointerType !== "mouse";
      this.lens.classList.toggle("by-finger", touch); // 手指握在手柄上，不擋住鏡片
      this.at.u = clamp((e.clientX - r.left) / r.width, 0, 1);
      this.at.v = clamp((e.clientY - (touch ? this.R * 1.6 : 0) - r.top) / r.height, 0, 1);
      this.wake();
    }
    _key(e) {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d || !this.on) return;
      e.preventDefault();
      this.at.u = clamp(this.at.u + d[0] * 0.05, 0, 1);
      this.at.v = clamp(this.at.v + d[1] * 0.08, 0, 1);
      this.wake();
    }

    /* ---------- 畫面 ---------- */
    _sync(bench) {
      const twin = bench.cloneNode(true);
      twin.removeAttribute("id");
      twin.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id")); // 漸層、裁切仍指向原圖的定義
      const css = global.getComputedStyle(bench);
      twin.style.cssText = `position:relative;top:0;box-sizing:border-box;margin:0;box-shadow:none;width:${bench.offsetWidth}px;height:${bench.offsetHeight}px;max-height:none;padding:${css.padding};border-radius:0;`;
      this.copy.className = "lens-copy" + (bench.closest(".kit-lab") ? " kit-lab" : "") + (bench.closest(".kit-show") ? " kit-show" : "");
      this.copy.replaceChildren(twin);
      this.size = `${bench.offsetWidth}x${bench.offsetHeight}`;
      this.dirty = false;
    }

    _frame(t) {
      this.raf = 0;
      const bench = this.bench();
      this.layer.hidden = !bench;
      if (!bench) return;
      if (this.dirty || this.size !== `${bench.offsetWidth}x${bench.offsetHeight}`) this._sync(bench);

      // 圖層剛好蓋住看得到的工作台，放大鏡不會跑到操作面板上
      const s = this.shell.getBoundingClientRect();
      const b = bench.getBoundingClientRect();
      const c = this.contentEl.getBoundingClientRect();
      const top = Math.max(b.top, c.top);
      const L = this.layer.style;
      L.left = `${b.left - s.left - this.shell.clientLeft}px`;
      L.top = `${top - s.top - this.shell.clientTop}px`;
      L.width = `${b.width}px`;
      L.height = `${Math.max(0, Math.min(b.bottom, c.bottom) - top)}px`;

      const R = (this.R = clamp(Math.min(b.width, b.height) * 0.3, 54, 110));
      const goal = { x: this.at.u * b.width, y: this.at.v * b.height };
      const dt = this.last ? Math.min(50, t - this.last) : 16;
      this.last = t;
      const f = !this.pos || (this.calm && this.calm.matches) ? 1 : 1 - Math.exp(-dt / 45);
      const p = (this.pos = this.pos || { ...goal });
      p.x += (goal.x - p.x) * f;
      p.y += (goal.y - p.y) * f;
      const rest = Math.abs(goal.x - p.x) + Math.abs(goal.y - p.y) < 0.2;
      if (rest) this.pos = { ...goal };

      // 靠近邊緣時鏡框留在圖裡面，鏡片中心看的仍是游標指的那一點
      const m = R * 1.1;
      const cx = clamp(this.pos.x, Math.min(m, b.width / 2), Math.max(b.width - m, b.width / 2));
      const cy = clamp(this.pos.y, Math.min(m, b.height / 2), Math.max(b.height - m, b.height / 2)) + b.top - top;
      this.lens.style.setProperty("--r", `${R}px`);
      this.lens.style.transform = `translate(${cx}px, ${cy}px)`;
      this.copy.style.transform = `translate(${R - this.pos.x * ZOOM}px, ${R - this.pos.y * ZOOM}px) scale(${ZOOM})`;
      if (!rest) this.raf = global.requestAnimationFrame((n) => this._frame(n));
    }
  }

  SH.BenchLens = BenchLens;
})(window);
