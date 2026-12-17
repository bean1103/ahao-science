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

      this.activeExp = null;
      this.cleanupFn = null;

      this.closeBtn.addEventListener("click", () => this.close());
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

      this.activeExp = exp;
      this.epTag.textContent = exp.code || exp.id;
      this.titleEl.textContent = exp.title;
      this.subtitleEl.textContent = exp.subtitle || "";
      this._refreshStatus();

      this.overlay.classList.remove("hidden");
      if (typeof this.onTogglePause === "function") this.onTogglePause(true);

      this.contentEl.innerHTML = "";
      this.stepperEl.innerHTML = "";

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
        },
        markComplete: () => {
          SH.Progress.markDone(exp.id);
          this._refreshStatus();
        },
        isComplete: () => SH.Progress.isDone(exp.id),
        close: () => this.close(),
      };

      this.cleanupFn = exp.mount(this.contentEl, api) || null;
    }

    _refreshStatus() {
      if (!this.activeExp) return;
      const done = SH.Progress.isDone(this.activeExp.id);
      this.statusEl.textContent = done ? "★ 已通關" : "進行中";
      this.statusEl.className = "lab-badge-status" + (done ? " done" : "");
    }

    close() {
      if (typeof this.cleanupFn === "function") {
        this.cleanupFn();
        this.cleanupFn = null;
      }
      this.activeExp = null;
      this.overlay.classList.add("hidden");
      if (typeof this.onTogglePause === "function") this.onTogglePause(false);
    }
  }

  SH.LabModal = LabModal;
})(window);
