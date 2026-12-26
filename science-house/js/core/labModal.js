/**
 * labModal.js｜共用實驗台彈窗殼層（管理實驗註冊表、步驟條、開啟／關閉與通關狀態）
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const registry = {};

  SH.registerExperiment = function (expDef) {
    registry[expDef.id] = expDef;
  };

  SH.getExperiment = function (expId) {
    return registry[expId] || null;
  };

  SH.getAllExperimentIds = function () {
    return Object.keys(registry);
  };

  class LabModal {
    constructor(onTogglePause) {
      this.onTogglePause = onTogglePause;
      this.overlay = document.getElementById("labOverlay");
      this.epTag = document.getElementById("labEpTag");
      this.titleEl = document.getElementById("labTitle");
      this.subtitleEl = document.getElementById("labSubtitle");
      this.statusEl = document.getElementById("labBadgeStatus");
      this.stepperEl = document.getElementById("labStepper");
      this.contentEl = document.getElementById("labContent");
      this.closeBtn = document.getElementById("closeLabModal");
      this.zoomBtn = document.getElementById("labZoomBtn");

      this.activeExp = null;
      this.cleanupFn = null;
      this.lastStepIdx = null;
      this.phoneMq = global.matchMedia ? global.matchMedia("(max-width: 820px)") : null;

      // 手機版：內容每次重繪後，修正「左圖／右側」字眼並決定是否把工作台釘在上方
      this.observer = new MutationObserver(() => this._afterRender());
      global.addEventListener("resize", () => { if (this.isOpen()) this._afterRender(); });

      // 放大鏡和「放大圖」一次只開一種
      this.lens = new SH.BenchLens(this.overlay.querySelector(".lab-shell"), this.contentEl, this.zoomBtn, (on) => { if (on) this._setZoom(false); });

      this.closeBtn.addEventListener("click", () => this.close());
      this.zoomBtn.addEventListener("click", () => this._setZoom(!this.contentEl.classList.contains("bench-zoom")));
      this.overlay.addEventListener("click", (e) => {
        if (e.target === this.overlay) this.close();
      });
    }

    isOpen() {
      return !this.overlay.classList.contains("hidden");
    }

    open(expId) {
      const exp = SH.getExperiment(expId);
      if (!exp) return;

      this._setZoom(false);
      this.lens.toggle(false);
      this.activeExp = exp;
      this.epTag.textContent = exp.code || exp.id;
      this.titleEl.textContent = exp.title;
      this.subtitleEl.textContent = exp.subtitle || "";
      this._refreshStatus();

      this.overlay.classList.remove("hidden");
      if (typeof this.onTogglePause === "function") this.onTogglePause(true);

      this.contentEl.innerHTML = "";
      this.stepperEl.innerHTML = "";
      this.contentEl.scrollTop = 0;
      this.lastStepIdx = null;

      const api = {
        setSteps: (steps, currentIdx, onSelectStep) => {
          this.stepperEl.innerHTML = "";
          steps.forEach((label, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "step-chip" + (idx === currentIdx ? " active" : idx < currentIdx ? " completed" : "");
            btn.innerHTML = `<span class="step-num">${idx < currentIdx ? "✓" : idx + 1}</span><span>${label}</span>`;
            btn.addEventListener("click", () => {
              if (typeof onSelectStep === "function") onSelectStep(idx);
            });
            this.stepperEl.appendChild(btn);
          });
          // 換步驟時：步驟條捲到目前這一步，內容回到最上面
          const active = this.stepperEl.children[currentIdx];
          if (active) {
            const left = active.offsetLeft - (this.stepperEl.clientWidth - active.offsetWidth) / 2;
            this.stepperEl.scrollTo({ left: Math.max(0, left), behavior: this.lastStepIdx === null ? "auto" : "smooth" });
          }
          if (this.lastStepIdx !== null && this.lastStepIdx !== currentIdx) this.contentEl.scrollTop = 0;
          this.lastStepIdx = currentIdx;
        },
        markComplete: () => {
          const firstTime = !SH.Progress.isDone(exp.id);
          SH.Progress.markDone(exp.id);
          this._refreshStatus();
          if (firstTime) this._celebrate();
        },
        isComplete: () => SH.Progress.isDone(exp.id),
        close: () => this.close(),
      };

      this.cleanupFn = exp.mount(this.contentEl, api) || null;
      this.observer.disconnect();
      this._afterRender();
      this.observer.observe(this.contentEl, { childList: true, subtree: true, characterData: true });
    }

    // 手機版「放大圖」：放大後置中，並重新判斷工作台要不要釘住
    _setZoom(on) {
      if (on) this.lens.toggle(false);
      this.contentEl.classList.toggle("bench-zoom", on);
      this.zoomBtn.setAttribute("aria-pressed", String(on));
      this.zoomBtn.textContent = on ? "↩ 縮回" : "⤢ 放大圖";
      if (!this.activeExp) return;
      this._afterRender();
      const bench = this.contentEl.querySelector(".bench-box");
      if (on && bench) bench.scrollLeft = (bench.scrollWidth - bench.clientWidth) / 2;
    }

    _isPhone() {
      return !!(this.phoneMq && this.phoneMq.matches);
    }

    _afterRender() {
      this.observer.disconnect();
      const phone = this._isPhone();
      if (phone) this._fixDirectionWords();
      this._fitLabels();
      // 工作台不超過可視高度的 55% 才釘住，避免小手機上把操作區擠不見
      const bench = this.contentEl.querySelector(".bench-box");
      let pin = false;
      if (phone && bench) {
        pin = bench.offsetHeight <= this.contentEl.clientHeight * 0.55;
      }
      this.contentEl.classList.toggle("pin-bench", pin);
      if (this.activeExp) this.observer.observe(this.contentEl, { childList: true, subtree: true, characterData: true });
    }

    // 圖裡的小字由 CSS 放大；放大後會超出框、超出圖或壓到別的字時，縮回剛好放得下的大小（最小是原本的大小）
    _fitLabels() {
      const svg = this.contentEl.querySelector(".bench-svg");
      if (!svg) return;
      const items = Array.from(svg.querySelectorAll("text")).map((el) => ({ el, base: Number(el.getAttribute("font-size")) || 0 }));
      const small = items.filter((o) => o.base > 0 && o.base <= 13);
      if (!small.length) return;
      small.forEach((o) => { o.el.style.fontSize = ""; });
      const view = svg.getBoundingClientRect();
      const boxes = Array.from(svg.querySelectorAll("rect, circle")).map((el) => el.getBoundingClientRect());
      items.forEach((o) => {
        o.r = o.el.getBoundingClientRect();
        o.anchor = o.el.getAttribute("text-anchor") || "start";
        o.big = parseFloat(global.getComputedStyle(o.el).fontSize) || o.base;
        o.size = o.big;
      });
      const at = (o, size) => {
        const k = size / o.big;
        const w = o.r.width * k;
        const h = o.r.height * k;
        const left = o.anchor === "middle" ? o.r.left + (o.r.width - w) / 2 : o.anchor === "end" ? o.r.right - w : o.r.left;
        const top = o.r.top + (o.r.height - h) * 0.78; // 基線大約在字高的 78%
        return { left, top, right: left + w, bottom: top + h, w, h };
      };
      const hits = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.h, b.h) * 0.25;
      small.forEach((o) => {
        if (!o.r.width) return;
        const org = at(o, o.base);
        const mid = (org.left + org.right) / 2;
        const inBox = boxes.filter((b) => b.left <= mid && b.right >= mid && b.top <= org.top + org.h * 0.2 && b.bottom >= org.bottom - org.h * 0.2).sort((a, b) => a.width * a.height - b.width * b.height)[0];
        const others = items.filter((x) => x !== o && x.r.width && !hits(org, at(x, x.base || x.big)));
        const fits = (r) => r.left >= view.left && r.right <= view.right && (!inBox || (r.left >= inBox.left + 2 && r.right <= inBox.right - 2)) && !others.some((x) => hits(r, at(x, x.size)));
        while (o.size > o.base && !fits(at(o, o.size))) o.size = Math.max(o.base, o.size - 0.5);
        if (o.size < o.big) o.el.style.fontSize = `${o.size}px`;
      });
    }

    // 手機版是上下排列：把指向「左邊的圖」「右邊的面板」的字改成上／下
    _fixDirectionWords() {
      const rules = [
        [/左圖/g, "上圖"],
        [/左側刻度尺/g, "上方刻度尺"],
        [/左邊刻度尺/g, "上方刻度尺"],
        [/左邊兩把檢測尺/g, "上方兩把檢測尺"],
        [/左側梅花盤/g, "上方梅花盤"],
        [/跟著右側「/g, "跟著下方「"],
        [/點右側「/g, "點下方「"],
        [/按下左側「主試者/g, "按下「主試者"],
      ];
      const walker = document.createTreeWalker(this.contentEl, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        let t = node.nodeValue;
        if (!/[左右]/.test(t)) continue;
        let changed = t;
        rules.forEach(([re, rep]) => { changed = changed.replace(re, rep); });
        if (changed !== t) node.nodeValue = changed;
      }
    }

    // 第一次通關時跳出「★ 通關！」提示，2 秒後自動消失
    _celebrate() {
      const shell = this.overlay.querySelector(".lab-shell");
      if (!shell) return;
      let toast = shell.querySelector(".lab-clear-toast");
      if (!toast) {
        toast = document.createElement("div");
        toast.className = "lab-clear-toast";
        toast.setAttribute("role", "status");
        toast.innerHTML = '<span class="big">★ 通關！</span><span class="small">這座實驗台的星星點亮了</span>';
        shell.appendChild(toast);
      }
      clearTimeout(this._toastTimer);
      requestAnimationFrame(() => toast.classList.add("show"));
      // 像素煙火和星光從提示卡後面冒出來，不會蓋住字，也不接收點擊；減少動態時 BFX 自己不播
      if (global.BFX) {
        const fx = document.createElement("div");
        fx.className = "lab-clear-fx";
        fx.style.height = toast.offsetHeight + "px";
        shell.insertBefore(fx, toast);
        global.BFX.burst("firework", fx, { size: 4.2 });
        global.BFX.burst("stars", fx, { size: 3 });
        setTimeout(() => fx.remove(), 2000);
      }
      this._toastTimer = setTimeout(() => toast.classList.remove("show"), 2000);
    }

    _refreshStatus() {
      if (!this.activeExp) return;
      const done = SH.Progress.isDone(this.activeExp.id);
      this.statusEl.innerHTML = done ? "★<span> 已通關</span>" : "進行中";
      this.statusEl.className = "lab-badge-status" + (done ? " done" : "");
    }

    close() {
      if (typeof this.cleanupFn === "function") {
        this.cleanupFn();
        this.cleanupFn = null;
      }
      this.observer.disconnect();
      this.lens.toggle(false);
      clearTimeout(this._toastTimer);
      const toast = this.overlay.querySelector(".lab-clear-toast");
      if (toast) toast.classList.remove("show");
      this.overlay.querySelectorAll(".lab-clear-fx").forEach((el) => el.remove());
      this.activeExp = null;
      this.contentEl.classList.remove("pin-bench");
      this.overlay.classList.add("hidden");
      if (typeof this.onTogglePause === "function") this.onTogglePause(false);
    }
  }

  SH.LabModal = LabModal;
})(window);
