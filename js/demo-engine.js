/* ==========================================================================
   LAMINAR LABS — Ergonomic Video Engines, Gradual Hover & Subtle Motion
   ========================================================================== */

(function () {
  const PLAY_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5.2v13.6a1 1 0 0 0 1.52.85l11.2-6.8a1 1 0 0 0 0-1.7L8.52 4.35A1 1 0 0 0 7 5.2z"/></svg>`;
  const PAUSE_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1"/></svg>`;

  /* 1. HERO LIQUID VIDEO SWITCHER + SUBTLE SCROLL PARALLAX */
  function initHeroReels() {
    document.querySelectorAll("[data-hero-reel]").forEach((wrap) => {
      const video = wrap.querySelector("video");
      const frame = wrap.querySelector(".cinema-hero__frame");
      const labelEl = wrap.querySelector("[data-hero-caption]");
      const btns = wrap.querySelectorAll("[data-hero-src]");
      if (!video) return;

      video.play().catch(() => {});

      btns.forEach((btn) => {
        btn.addEventListener("click", () => {
          btns.forEach((b) => b.classList.remove("is-active"));
          btn.classList.add("is-active");
          const src = btn.dataset.heroSrc;
          const cap = btn.dataset.heroLabel;
          if (src && video.getAttribute("src") !== src) {
            video.style.opacity = "0.55";
            video.src = src;
            video.load();
            video.onloadeddata = () => { video.style.opacity = "1"; };
            video.play().catch(() => {});
          }
          if (labelEl && cap) labelEl.textContent = cap;
        });
      });

      // Restrained scroll-linked depth settle
      if (frame && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        let ticking = false;
        window.addEventListener("scroll", () => {
          if (ticking) return;
          ticking = true;
          requestAnimationFrame(() => {
            const p = Math.min(1, Math.max(0, window.scrollY / 620));
            const scale = 1.03 - p * 0.03;
            video.style.transform = `scale(${scale.toFixed(4)})`;
            ticking = false;
          });
        }, { passive: true });
      }
    });
  }

  /* 2. GRADUAL HOVER-VIDEO SWELL INSIDE PLUGIN CARDS & COMPACT CATALOG ROWS */
  function initCardHoverVideos() {
    document.querySelectorAll(".plugin-card, .catalog-row").forEach((card) => {
      const video = card.querySelector(".plugin-card__bg-video, .catalog-row__bg-video");
      let pauseTimer = null;

      if (!video) return;

      const startPlay = () => {
        clearTimeout(pauseTimer);
        if (video.readyState === 0) video.load();
        video.play().catch(() => {});
      };

      const stopPlay = () => {
        // Delay pausing until the smooth CSS fade-out completes so the frame never freezes abruptly while visible
        clearTimeout(pauseTimer);
        pauseTimer = setTimeout(() => video.pause(), 520);
      };

      card.addEventListener("mouseenter", startPlay);
      card.addEventListener("focusin", startPlay);
      card.addEventListener("mouseleave", stopPlay);
      card.addEventListener("focusout", stopPlay);
    });
  }

  /* 3. ERGONOMIC REAL VIDEO COMPARISON PLAYER (`speed.html`) */
  function initCompareLab() {
    const lab = document.querySelector("[data-compare-lab]");
    if (!lab || !window.LAMINAR_DATA?.speedComparisons) return;

    const sets = window.LAMINAR_DATA.speedComparisons;
    const tabsWrap = lab.querySelector("[data-cmp-tabs]");
    const leftSelectWrap = lab.querySelector("[data-cmp-left-opts]");
    const rightSelectWrap = lab.querySelector("[data-cmp-right-opts]");
    const viewBtns = lab.querySelectorAll("[data-cmp-view]");
    const rateBtns = lab.querySelectorAll("[data-cmp-rate]");
    const playBtn = lab.querySelector("[data-cmp-play]");
    const track = lab.querySelector("[data-cmp-track]");
    const fill = lab.querySelector("[data-cmp-fill]");
    const thumb = lab.querySelector("[data-cmp-thumb]");
    const timeLabel = lab.querySelector("[data-cmp-time]");

    const stage = lab.querySelector("[data-cmp-stage]");
    const splitWrap = lab.querySelector("[data-cmp-split-wrap]");
    const line = lab.querySelector("[data-cmp-line]");
    const splitLeftVid = lab.querySelector("[data-split-left]");
    const splitRightVid = lab.querySelector("[data-split-right]");
    const splitLeftTag = lab.querySelector("[data-split-left-tag]");
    const splitRightTag = lab.querySelector("[data-split-right-tag]");

    const dualLeftVid = lab.querySelector("[data-dual-left]");
    const dualRightVid = lab.querySelector("[data-dual-right]");
    const dualLeftTag = lab.querySelector("[data-dual-left-tag]");
    const dualRightTag = lab.querySelector("[data-dual-right-tag]");

    let activeSet = sets[0];
    let activeLeft = activeSet.leftOptions[0];
    let activeRight = activeSet.rightOptions[0];
    let preferredView = "split";
    let viewMode = "split";
    let playbackRate = 1.0;
    let isPlaying = true;
    let splitPct = 50;
    let draggingSplit = false;
    let draggingSeek = false;

    const activePair = () => (viewMode === "split" ? [splitLeftVid, splitRightVid] : [dualLeftVid, dualRightVid]);
    const inactivePair = () => (viewMode === "split" ? [dualLeftVid, dualRightVid] : [splitLeftVid, splitRightVid]);

    function applySplit(pct) {
      splitPct = Math.max(6, Math.min(94, pct));
      if (splitLeftVid) splitLeftVid.style.clipPath = `inset(0 ${(100 - splitPct).toFixed(2)}% 0 0)`;
      if (line) line.style.left = `${splitPct.toFixed(2)}%`;
    }

    function updateProgressUI(pct) {
      const clamped = Math.max(0, Math.min(100, pct));
      if (fill) fill.style.width = `${clamped.toFixed(2)}%`;
      if (thumb) thumb.style.left = `${clamped.toFixed(2)}%`;
    }

    function syncAndPlay() {
      inactivePair().forEach((v) => v && v.pause());
      const [vL, vR] = activePair();
      if (!vL || !vR) return;
      vL.playbackRate = playbackRate;
      vR.playbackRate = playbackRate;
      if (isPlaying) {
        vL.play().catch(() => {});
        vR.play().catch(() => {});
      } else {
        vL.pause();
        vR.pause();
      }
      if (playBtn) {
        playBtn.innerHTML = isPlaying ? PAUSE_SVG : PLAY_SVG;
        playBtn.setAttribute("aria-label", isPlaying ? "Pause comparison" : "Play comparison");
      }
    }

    function loadSources() {
      const canSplit = activeSet.allowSplit && !activeRight.forceDual;
      viewMode = canSplit ? preferredView : "dual";
      if (stage) stage.dataset.view = viewMode;

      viewBtns.forEach((b) => {
        const isSplitBtn = b.dataset.cmpView === "split";
        b.disabled = isSplitBtn && !canSplit;
        b.style.opacity = b.disabled ? "0.32" : "1";
        b.classList.toggle("is-active", b.dataset.cmpView === viewMode);
      });

      [splitLeftVid, dualLeftVid].forEach((v) => {
        if (!v) return;
        v.src = activeLeft.src; v.currentTime = 0; v.load();
      });
      [splitRightVid, dualRightVid].forEach((v) => {
        if (!v) return;
        v.src = activeRight.src; v.currentTime = 0; v.load();
      });

      if (splitLeftTag) splitLeftTag.textContent = activeLeft.label;
      if (dualLeftTag) dualLeftTag.textContent = activeLeft.label;
      if (splitRightTag) splitRightTag.textContent = activeRight.label;
      if (dualRightTag) dualRightTag.textContent = activeRight.label;

      applySplit(50);
      syncAndPlay();
    }

    function renderOptionButtons() {
      if (leftSelectWrap) {
        leftSelectWrap.innerHTML = activeSet.leftOptions
          .map((opt) => `<button class="seg-btn ${opt.id === activeLeft.id ? "is-active" : ""}" type="button" data-pick-left="${opt.id}">${opt.label}</button>`)
          .join("");
        leftSelectWrap.querySelectorAll("[data-pick-left]").forEach((btn) => {
          btn.addEventListener("click", () => {
            activeLeft = activeSet.leftOptions.find((o) => o.id === btn.dataset.pickLeft) || activeSet.leftOptions[0];
            renderOptionButtons();
            loadSources();
          });
        });
      }

      if (rightSelectWrap) {
        rightSelectWrap.innerHTML = activeSet.rightOptions
          .map((opt) => `<button class="seg-btn ${opt.id === activeRight.id ? "is-active" : ""}" type="button" data-pick-right="${opt.id}">${opt.label}</button>`)
          .join("");
        rightSelectWrap.querySelectorAll("[data-pick-right]").forEach((btn) => {
          btn.addEventListener("click", () => {
            activeRight = activeSet.rightOptions.find((o) => o.id === btn.dataset.pickRight) || activeSet.rightOptions[0];
            renderOptionButtons();
            loadSources();
          });
        });
      }
    }

    function selectSet(setId) {
      activeSet = sets.find((s) => s.id === setId) || sets[0];
      activeLeft = activeSet.leftOptions[0];
      activeRight = activeSet.rightOptions[0];
      tabsWrap.querySelectorAll(".compare-tab").forEach((t) => t.classList.toggle("is-active", t.dataset.setId === activeSet.id));
      renderOptionButtons();
      loadSources();
    }

    if (tabsWrap) {
      tabsWrap.innerHTML = sets
        .map((s, idx) => `
          <button class="compare-tab ${idx === 0 ? "is-active" : ""}" type="button" data-set-id="${s.id}">
            <span class="compare-tab__num">${s.num}</span>
            <span class="compare-tab__name">${s.name}</span>
            <span class="compare-tab__sub">${s.sub}</span>
          </button>`)
        .join("");
      tabsWrap.querySelectorAll(".compare-tab").forEach((btn) => btn.addEventListener("click", () => selectSet(btn.dataset.setId)));
    }

    if (splitWrap) {
      const updateSplitFromX = (cx) => {
        const rect = splitWrap.getBoundingClientRect();
        applySplit(((cx - rect.left) / rect.width) * 100);
      };
      splitWrap.addEventListener("pointerdown", (e) => {
        draggingSplit = true; splitWrap.setPointerCapture(e.pointerId); updateSplitFromX(e.clientX);
      });
      splitWrap.addEventListener("pointermove", (e) => { if (draggingSplit) updateSplitFromX(e.clientX); });
      splitWrap.addEventListener("pointerup", () => { draggingSplit = false; });
    }

    if (track) {
      const seekFromX = (cx) => {
        const rect = track.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (cx - rect.left) / rect.width));
        updateProgressUI(pct * 100);
        const [vL, vR] = activePair();
        const dur = vR?.duration || 3;
        const target = pct * dur;
        if (vR && isFinite(target)) vR.currentTime = target;
        if (vL && vL.duration && isFinite(target)) {
          vL.currentTime = activeSet.allowSplit ? Math.min(vL.duration, target) : target % vL.duration;
        }
      };
      track.addEventListener("pointerdown", (e) => {
        draggingSeek = true; track.setPointerCapture(e.pointerId); seekFromX(e.clientX);
      });
      track.addEventListener("pointermove", (e) => { if (draggingSeek) seekFromX(e.clientX); });
      track.addEventListener("pointerup", () => { draggingSeek = false; });
    }

    viewBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        const [prevL, prevR] = activePair();
        const prevTime = prevR?.currentTime || 0;
        preferredView = btn.dataset.cmpView;
        viewMode = preferredView;
        if (stage) stage.dataset.view = viewMode;
        viewBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.cmpView === viewMode));
        const [nextL, nextR] = activePair();
        if (nextR && isFinite(prevTime) && nextR.readyState >= 1) nextR.currentTime = prevTime;
        if (nextL && isFinite(prevTime) && nextL.readyState >= 1) nextL.currentTime = prevTime;
        syncAndPlay();
      });
    });

    rateBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        playbackRate = parseFloat(btn.dataset.cmpRate) || 1;
        rateBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
        syncAndPlay();
      });
    });

    if (playBtn) {
      playBtn.addEventListener("click", () => {
        isPlaying = !isPlaying;
        syncAndPlay();
      });
    }

    function syncLoop() {
      const [vL, vR] = activePair();
      if (vL && vR && vR.duration) {
        if (viewMode === "split" && isPlaying && Math.abs(vL.currentTime - vR.currentTime) > 0.045) {
          vL.currentTime = vR.currentTime;
        }
        if (!draggingSeek) {
          updateProgressUI((vR.currentTime / vR.duration) * 100);
        }
        if (timeLabel) {
          timeLabel.textContent = `${vR.currentTime.toFixed(2)}s / ${vR.duration.toFixed(2)}s`;
        }
      }
      requestAnimationFrame(syncLoop);
    }

    selectSet(sets[0].id);
    requestAnimationFrame(syncLoop);
  }

  /* 4. INSTRUMENT MONITORS (GLAZE / DEPTH) & REELS */
  class InstrumentMonitor {
    constructor(root) {
      this.root = root;
      this.kind = root.dataset.instrumentMonitor;
      this.canvas = root.querySelector(".monitor-canvas");
      this.stage = root.querySelector(".monitor-stage");
      this.divider = root.querySelector(".monitor-divider");
      this.mode = "default";
      this.split = 0.5;
      this.dragging = false;
      this.t = 0;

      if (!this.canvas || !this.stage) return;
      this.ctx = this.canvas.getContext("2d");

      const updateSplit = (clientX) => {
        const rect = this.stage.getBoundingClientRect();
        this.split = Math.max(0.08, Math.min(0.92, (clientX - rect.left) / rect.width));
        if (this.divider) this.divider.style.left = `${(this.split * 100).toFixed(2)}%`;
      };
      this.stage.addEventListener("pointerdown", (e) => {
        this.dragging = true; this.stage.setPointerCapture(e.pointerId); updateSplit(e.clientX);
      });
      this.stage.addEventListener("pointermove", (e) => { if (this.dragging) updateSplit(e.clientX); });
      this.stage.addEventListener("pointerup", () => { this.dragging = false; });

      this.root.querySelectorAll("[data-inst-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.root.querySelectorAll("[data-inst-mode]").forEach((b) => b.classList.remove("is-active"));
          btn.classList.add("is-active");
          this.mode = btn.dataset.instMode;
        });
      });

      this.resize();
      window.addEventListener("resize", () => this.resize());
      requestAnimationFrame(() => this.loop());
    }

    resize() {
      const rect = this.stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = Math.max(320, Math.floor(rect.width));
      this.h = Math.max(200, Math.floor(rect.height));
      this.canvas.width = Math.floor(this.w * dpr);
      this.canvas.height = Math.floor(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    drawGlaze(ctx, w, h, isProcessed) {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      if (!isProcessed) { bg.addColorStop(0, "#242423"); bg.addColorStop(1, "#353431"); }
      else { bg.addColorStop(0, this.mode === "cool" ? "#0B1117" : "#140A0A"); bg.addColorStop(1, this.mode === "cool" ? "#19232E" : "#261210"); }
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5 + Math.sin(this.t * 0.7) * 28, cy = h * 0.48;
      if (isProcessed) {
        const hal = ctx.createRadialGradient(cx, cy, 10, cx, cy, 130);
        hal.addColorStop(0, "rgba(255,240,224,0.95)");
        hal.addColorStop(0.28, this.mode === "cool" ? "rgba(74,178,255,0.45)" : "rgba(255,58,42,0.52)");
        hal.addColorStop(1, "rgba(255,31,31,0)");
        ctx.fillStyle = hal; ctx.beginPath(); ctx.arc(cx, cy, 130, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = isProcessed ? "#FFF7EA" : "#B8B6B0";
      ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2); ctx.fill();
    }

    drawDepth(ctx, w, h, isProcessed) {
      ctx.fillStyle = "#080B10"; ctx.fillRect(0, 0, w, h);
      const planes = [
        { z: 0.25, r: 90, x: w * 0.34, y: h * 0.52 },
        { z: 0.6, r: 68, x: w * 0.54 + Math.sin(this.t) * 26, y: h * 0.48 },
        { z: 0.95, r: 48, x: w * 0.68 - Math.cos(this.t) * 18, y: h * 0.56 }
      ];
      planes.forEach((p) => {
        if (!isProcessed) {
          ctx.fillStyle = `rgba(210,210,206,${0.18 + p.z * 0.28})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        } else if (this.mode === "normals") {
          const g = ctx.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.3, 4, p.x, p.y, p.r);
          g.addColorStop(0, "#7EF2FF"); g.addColorStop(0.5, "#7A6DFF"); g.addColorStop(1, "#FF4FB0");
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        } else {
          const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.r);
          const lum = Math.round(70 + p.z * 185);
          g.addColorStop(0, `rgb(${Math.round(lum * 0.45)},${Math.round(lum * 0.85)},${lum})`);
          g.addColorStop(1, "rgba(0,38,82,0.25)");
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        }
      });
    }

    loop() {
      this.t += 0.018;
      const splitX = Math.round(this.w * this.split);
      this.ctx.save(); this.ctx.beginPath(); this.ctx.rect(0, 0, splitX, this.h); this.ctx.clip();
      if (this.kind === "glaze") this.drawGlaze(this.ctx, this.w, this.h, false);
      else this.drawDepth(this.ctx, this.w, this.h, false);
      this.ctx.restore();

      this.ctx.save(); this.ctx.beginPath(); this.ctx.rect(splitX, 0, this.w - splitX, this.h); this.ctx.clip();
      if (this.kind === "glaze") this.drawGlaze(this.ctx, this.w, this.h, true);
      else this.drawDepth(this.ctx, this.w, this.h, true);
      this.ctx.restore();
      requestAnimationFrame(() => this.loop());
    }
  }

  /* 4B. LAMINAR GLAZE LIVE STUDIO GRADING LAB (Zero-Glitch Double-Buffered + Blob Cached) */
  function initGlazeLab() {
    const lab = document.querySelector("[data-glaze-lab]");
    if (!lab || !window.LAMINAR_DATA?.glazeDemos?.length) return;

    const scenes = window.LAMINAR_DATA.glazeDemos;
    const scenesWrap = lab.querySelector("[data-glaze-scenes]");
    const presetsWrap = lab.querySelector("[data-glaze-presets]");
    const viewBtns = lab.querySelectorAll("[data-glaze-view]");
    const rateBtns = lab.querySelectorAll("[data-glaze-rate]");
    const playBtn = lab.querySelector("[data-glaze-play]");
    const track = lab.querySelector("[data-glaze-track]");
    const fill = lab.querySelector("[data-glaze-fill]");
    const thumb = lab.querySelector("[data-glaze-thumb]");
    const timeLabel = lab.querySelector("[data-glaze-time]");

    const stage = lab.querySelector("[data-glaze-stage]");
    const splitWrap = lab.querySelector("[data-glaze-split-wrap]");
    const line = lab.querySelector("[data-glaze-line]");
    const splitLeftVid = lab.querySelector("[data-glaze-left]");
    const rightBufA = lab.querySelector("[data-glaze-right-a]");
    const rightBufB = lab.querySelector("[data-glaze-right-b]");
    const rightBufs = [rightBufA, rightBufB].filter(Boolean);
    const splitLeftTag = lab.querySelector("[data-glaze-left-tag]");
    const splitRightTag = lab.querySelector("[data-glaze-right-tag]");
    const loadingPill = lab.querySelector("[data-glaze-loading]");
    const loadingText = lab.querySelector("[data-glaze-loading-text]");

    const dualLeftVid = lab.querySelector("[data-glaze-dual-left]");
    const dualRightVid = lab.querySelector("[data-glaze-dual-right]");
    const dualLeftTag = lab.querySelector("[data-glaze-dual-left-tag]");
    const dualRightTag = lab.querySelector("[data-glaze-dual-right-tag]");

    const blobCache = new Map();
    const blobPending = new Map();

    function getCachedSrc(url) {
      if (!url) return Promise.resolve("");
      if (blobCache.has(url)) return Promise.resolve(blobCache.get(url));
      if (blobPending.has(url)) return blobPending.get(url);
      const req = fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.blob();
        })
        .then((blob) => {
          const objUrl = URL.createObjectURL(blob);
          blobCache.set(url, objUrl);
          blobPending.delete(url);
          return objUrl;
        })
        .catch(() => {
          blobPending.delete(url);
          return url;
        });
      blobPending.set(url, req);
      return req;
    }

    function waitForEvent(el, events, timeoutMs) {
      return new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          events.forEach((ev) => el.removeEventListener(ev, finish));
          resolve();
        };
        const timer = setTimeout(finish, timeoutMs);
        events.forEach((ev) => el.addEventListener(ev, finish, { once: true }));
      });
    }

    function waitPaintedFrame(video, playing) {
      return new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          clearTimeout(cap);
          resolve();
        };
        const cap = setTimeout(done, 240);
        if (playing && typeof video.requestVideoFrameCallback === "function") {
          video.requestVideoFrameCallback(() => done());
        } else {
          requestAnimationFrame(() => requestAnimationFrame(done));
        }
      });
    }

    async function loadSyncedVideo(video, src, getTimeFn, shouldPlay, rate, isStale) {
      if (!video || !src) return false;
      const sameSrc = video.dataset.loadedSrc === src && video.readyState >= 2;
      if (!sameSrc) {
        const readyPromise = waitForEvent(video, ["canplay", "loadeddata", "error"], 12000);
        video.pause();
        video.dataset.loadedSrc = src;
        video.src = src;
        video.load();
        await readyPromise;
        if (isStale()) return false;
      }

      video.playbackRate = rate;
      const rawT = getTimeFn();
      const dur = isFinite(video.duration) && video.duration > 0 ? video.duration : 2;
      const targetT = Math.max(0, Math.min(Math.max(0, dur - 0.02), isFinite(rawT) ? rawT : 0));

      if (Math.abs((video.currentTime || 0) - targetT) > 0.02) {
        const seekedPromise = waitForEvent(video, ["seeked", "error"], 1600);
        try { video.currentTime = targetT; } catch {}
        await seekedPromise;
        if (isStale()) return false;
      }

      if (shouldPlay) {
        await video.play().catch(() => {});
        if (isStale()) return false;
      } else {
        video.pause();
      }

      await waitPaintedFrame(video, shouldPlay);
      if (isStale()) return false;
      return true;
    }

    let activeScene = scenes[0];
    let activePreset = null; // null = pure Raw Source on initial load
    let pendingPresetId = null;
    let preferredPresetView = "split";
    let viewMode = "raw";
    let playbackRate = 1.0;
    let isPlaying = true;
    let splitPct = 50;
    let draggingSplit = false;
    let draggingSeek = false;
    let loadToken = 0;
    let activeBufIdx = 0;
    let loadingTimer = null;
    let lastSyncMs = 0;

    const getActiveRightBuf = () => rightBufs[activeBufIdx] || null;
    const getStandbyRightBuf = () => rightBufs[rightBufs.length > 1 ? 1 - activeBufIdx : 0] || null;
    const getPrimaryVid = () => (viewMode === "dual" ? dualLeftVid : splitLeftVid);
    const getSecondaryVid = () => (viewMode === "dual" ? dualRightVid : getActiveRightBuf());

    function setLoadingState(preset) {
      clearTimeout(loadingTimer);
      pendingPresetId = preset ? preset.id : null;
      if (presetsWrap) {
        presetsWrap.querySelectorAll("[data-pick-preset]").forEach((b) => {
          b.classList.toggle("is-loading", Boolean(preset && b.dataset.pickPreset === preset.id));
        });
      }
      if (!loadingPill) return;
      if (!preset) {
        loadingPill.hidden = true;
        return;
      }
      if (loadingText) loadingText.textContent = `Loading ${preset.label}...`;
      if (blobCache.has(preset.src)) {
        loadingPill.hidden = true;
      } else {
        loadingTimer = setTimeout(() => {
          if (pendingPresetId === preset.id && loadingPill) loadingPill.hidden = false;
        }, 120);
      }
    }

    function applySplit(pct) {
      splitPct = Math.max(4, Math.min(96, pct));
      if (splitLeftVid && viewMode === "split") {
        splitLeftVid.style.clipPath = `inset(0 ${(100 - splitPct).toFixed(2)}% 0 0)`;
      }
      if (line) line.style.left = `${splitPct.toFixed(2)}%`;
      if (splitWrap) splitWrap.setAttribute("aria-valuenow", String(Math.round(splitPct)));
    }

    function updateProgressUI(pct) {
      const clamped = Math.max(0, Math.min(100, pct));
      if (fill) fill.style.width = `${clamped.toFixed(2)}%`;
      if (thumb) thumb.style.left = `${clamped.toFixed(2)}%`;
    }

    function syncPlayState() {
      const activeR = getActiveRightBuf();
      const standbyR = getStandbyRightBuf();
      if (standbyR && standbyR !== activeR) standbyR.pause();

      const inactive = viewMode === "dual" ? [splitLeftVid, activeR] : [dualLeftVid, dualRightVid];
      inactive.forEach((v) => v && v.pause());

      const vL = getPrimaryVid();
      const vR = getSecondaryVid();
      if (vL && vL.src) {
        vL.playbackRate = playbackRate;
        if (isPlaying) vL.play().catch(() => {});
        else vL.pause();
      }
      if (vR) {
        if (activePreset && vR.src) {
          vR.playbackRate = playbackRate;
          if (isPlaying) vR.play().catch(() => {});
          else vR.pause();
        } else {
          vR.pause();
        }
      }
      if (playBtn) {
        playBtn.innerHTML = isPlaying ? PAUSE_SVG : PLAY_SVG;
        playBtn.setAttribute("aria-label", isPlaying ? "Pause grading preview" : "Play grading preview");
      }
    }

    function updateViewButtons() {
      viewBtns.forEach((b) => {
        const disabled = !activePreset;
        b.disabled = disabled;
        b.style.opacity = disabled ? "0.34" : "1";
        b.classList.toggle("is-active", !disabled && b.dataset.glazeView === viewMode);
      });
    }

    function applyViewMode(nextMode) {
      viewMode = activePreset ? nextMode : "raw";
      if (stage) stage.dataset.view = viewMode;
      if (viewMode === "split") {
        applySplit(splitPct);
      } else if (splitLeftVid) {
        splitLeftVid.style.clipPath = "";
      }
      updateViewButtons();
      syncPlayState();
    }

    function updateActivePresetUI() {
      if (!presetsWrap) return;
      presetsWrap.querySelectorAll("[data-pick-preset]").forEach((btn) => {
        const val = btn.dataset.pickPreset;
        const isMatch = (!activePreset && val === "raw") || (activePreset && val === activePreset.id);
        btn.classList.toggle("is-active", isMatch);
      });
    }

    function renderPresetButtons() {
      if (!presetsWrap) return;
      const rawBtn = `
        <button class="glaze-preset-btn glaze-preset-btn--raw ${!activePreset ? "is-active" : ""}" type="button" data-pick-preset="raw">
          <span class="glaze-swatch glaze-swatch--raw" aria-hidden="true"></span>
          <span>Raw</span>
        </button>`;
      const presetBtns = activeScene.presets
        .map((p) => `
          <button class="glaze-preset-btn ${activePreset && activePreset.id === p.id ? "is-active" : ""}" type="button" data-pick-preset="${p.id}" title="Laminar Glaze ${p.label}">
            <span class="glaze-swatch" style="background:${p.swatch};" aria-hidden="true"></span>
            <span>${p.num}</span>
          </button>`)
        .join("");

      presetsWrap.innerHTML = rawBtn + presetBtns;
      presetsWrap.querySelectorAll("[data-pick-preset]").forEach((btn) => {
        const val = btn.dataset.pickPreset;
        if (val !== "raw") {
          btn.addEventListener("pointerenter", () => {
            const hovered = activeScene.presets.find((p) => p.id === val);
            if (hovered) getCachedSrc(hovered.src);
          }, { passive: true });
        }
        btn.addEventListener("click", () => {
          if (val === "raw") selectPreset(null);
          else {
            const found = activeScene.presets.find((p) => p.id === val);
            if (found) selectPreset(found);
          }
        });
      });
    }

    async function activateDualMode(token) {
      if (!activePreset || !dualLeftVid || !dualRightVid) return;
      const isStale = () => token !== loadToken;
      const prevT = splitLeftVid && isFinite(splitLeftVid.currentTime) ? splitLeftVid.currentTime : 0;
      const [rawSrc, presetSrc] = await Promise.all([
        getCachedSrc(activeScene.raw.src),
        getCachedSrc(activePreset.src)
      ]);
      if (isStale()) return;

      const ok = await Promise.all([
        loadSyncedVideo(dualLeftVid, rawSrc, () => prevT, isPlaying, playbackRate, isStale),
        loadSyncedVideo(dualRightVid, presetSrc, () => prevT, isPlaying, playbackRate, isStale)
      ]);
      if (isStale() || !ok[0] || !ok[1]) return;

      applyViewMode("dual");
    }

    async function selectPreset(preset) {
      const token = ++loadToken;
      const isStale = () => token !== loadToken;

      if (!preset) {
        setLoadingState(null);
        activePreset = null;
        updateActivePresetUI();
        applyViewMode("raw");
        if (splitRightTag) splitRightTag.textContent = "Laminar Glaze";
        if (dualRightTag) dualRightTag.textContent = "Laminar Glaze";
        rightBufs.forEach((v) => v.pause());
        return;
      }

      if (activePreset && activePreset.id === preset.id && viewMode !== "raw") {
        setLoadingState(null);
        return;
      }

      const wasRaw = !activePreset;
      setLoadingState(preset);

      const blobUrl = await getCachedSrc(preset.src);
      if (isStale()) return;

      const label = `Glaze · ${preset.label}`;

      if (!wasRaw && viewMode === "dual" && dualRightVid && dualLeftVid) {
        const ok = await loadSyncedVideo(
          dualRightVid,
          blobUrl,
          () => (dualLeftVid && isFinite(dualLeftVid.currentTime) ? dualLeftVid.currentTime : 0),
          isPlaying,
          playbackRate,
          isStale
        );
        if (isStale() || !ok) return;
        activePreset = preset;
        setLoadingState(null);
        updateActivePresetUI();
        if (splitRightTag) splitRightTag.textContent = label;
        if (dualRightTag) dualRightTag.textContent = label;
        updateViewButtons();
        syncPlayState();
      } else {
        const prevBuf = getActiveRightBuf();
        const canReuseActive = wasRaw && prevBuf && prevBuf.dataset.loadedSrc === blobUrl && prevBuf.readyState >= 2;
        const targetBuf = canReuseActive ? prevBuf : getStandbyRightBuf();
        const ok = await loadSyncedVideo(
          targetBuf,
          blobUrl,
          () => (splitLeftVid && isFinite(splitLeftVid.currentTime) ? splitLeftVid.currentTime : 0),
          isPlaying,
          playbackRate,
          isStale
        );
        if (isStale() || !ok) return;

        if (!canReuseActive && rightBufs.length > 1) {
          activeBufIdx = 1 - activeBufIdx;
          targetBuf.classList.add("is-active-buf");
          if (prevBuf && prevBuf !== targetBuf) {
            prevBuf.classList.remove("is-active-buf");
            prevBuf.pause();
          }
        }

        activePreset = preset;
        setLoadingState(null);
        updateActivePresetUI();
        if (splitRightTag) splitRightTag.textContent = label;
        if (dualRightTag) dualRightTag.textContent = label;

        if (wasRaw) {
          splitPct = 50;
          preferredPresetView = "split";
        }
        applyViewMode(preferredPresetView);
      }

      if (typeof window.laminarTrack === "function") {
        window.laminarTrack("glaze_preset_select", { scene: activeScene.id, preset: preset.id });
      }
    }

    function warmInitialPresets(scene, sceneToken) {
      const toWarm = scene.presets.slice(0, 2);
      (async () => {
        for (const p of toWarm) {
          if (sceneToken !== loadToken) return;
          await getCachedSrc(p.src);
        }
      })();
    }

    function selectScene(sceneId) {
      activeScene = scenes.find((s) => s.id === sceneId) || scenes[0];
      activePreset = null;
      const sceneToken = ++loadToken;
      setLoadingState(null);

      if (scenesWrap) {
        scenesWrap.querySelectorAll(".compare-tab").forEach((t) => {
          t.classList.toggle("is-active", t.dataset.sceneId === activeScene.id);
        });
      }
      if (splitLeftTag) splitLeftTag.textContent = activeScene.raw.label;
      if (dualLeftTag) dualLeftTag.textContent = activeScene.raw.label;

      if (splitLeftVid) {
        const cachedRaw = blobCache.get(activeScene.raw.src) || activeScene.raw.src;
        splitLeftVid.dataset.loadedSrc = cachedRaw;
        splitLeftVid.src = cachedRaw;
        splitLeftVid.currentTime = 0;
        splitLeftVid.load();
        splitLeftVid.addEventListener("canplaythrough", () => {
          warmInitialPresets(activeScene, sceneToken);
        }, { once: true });
      }

      [...rightBufs, dualLeftVid, dualRightVid].forEach((v) => {
        if (!v) return;
        v.pause();
        delete v.dataset.loadedSrc;
        v.removeAttribute("src");
        v.load();
      });

      renderPresetButtons();
      applyViewMode("raw");
    }

    if (scenesWrap) {
      scenesWrap.innerHTML = scenes
        .map((s, idx) => `
          <button class="compare-tab ${idx === 0 ? "is-active" : ""}" type="button" data-scene-id="${s.id}">
            <span class="compare-tab__num">${s.num}</span>
            <span class="compare-tab__name">${s.name}</span>
            <span class="compare-tab__sub">${s.sub}</span>
          </button>`)
        .join("");
      scenesWrap.querySelectorAll(".compare-tab").forEach((btn) => {
        btn.addEventListener("click", () => selectScene(btn.dataset.sceneId));
      });
    }

    if (splitWrap) {
      const updateSplitFromX = (cx) => {
        if (viewMode !== "split") return;
        const rect = splitWrap.getBoundingClientRect();
        applySplit(((cx - rect.left) / rect.width) * 100);
      };
      splitWrap.addEventListener("pointerdown", (e) => {
        if (viewMode !== "split") return;
        draggingSplit = true;
        splitWrap.setPointerCapture(e.pointerId);
        updateSplitFromX(e.clientX);
      });
      splitWrap.addEventListener("pointermove", (e) => { if (draggingSplit) updateSplitFromX(e.clientX); });
      splitWrap.addEventListener("pointerup", () => { draggingSplit = false; });
      splitWrap.addEventListener("keydown", (e) => {
        if (viewMode !== "split") return;
        if (e.key === "ArrowLeft") { e.preventDefault(); applySplit(splitPct - 4); }
        else if (e.key === "ArrowRight") { e.preventDefault(); applySplit(splitPct + 4); }
      });
    }

    if (track) {
      const seekFromX = (cx) => {
        const rect = track.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (cx - rect.left) / rect.width));
        updateProgressUI(pct * 100);
        const vL = getPrimaryVid();
        const vR = getSecondaryVid();
        const dur = (vL && vL.duration) || 2;
        const target = pct * dur;
        if (vL && isFinite(target)) vL.currentTime = target;
        if (vR && activePreset && vR.readyState >= 1 && isFinite(target)) vR.currentTime = target;
      };
      track.addEventListener("pointerdown", (e) => {
        draggingSeek = true; track.setPointerCapture(e.pointerId); seekFromX(e.clientX);
      });
      track.addEventListener("pointermove", (e) => { if (draggingSeek) seekFromX(e.clientX); });
      track.addEventListener("pointerup", () => { draggingSeek = false; });
    }

    viewBtns.forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (btn.disabled || !activePreset) return;
        const nextView = btn.dataset.glazeView;
        if (nextView === viewMode) return;
        const prevT = getPrimaryVid()?.currentTime || 0;
        preferredPresetView = nextView;

        if (nextView === "dual") {
          const token = ++loadToken;
          await activateDualMode(token);
          return;
        }

        // Switching from dual -> split or full: ensure active right buffer has current preset synced
        const token = ++loadToken;
        const isStale = () => token !== loadToken;
        const activeR = getActiveRightBuf();
        const presetSrc = await getCachedSrc(activePreset.src);
        if (isStale()) return;

        if (splitLeftVid && isFinite(prevT) && splitLeftVid.readyState >= 1) {
          try { splitLeftVid.currentTime = Math.min(splitLeftVid.duration || prevT, prevT); } catch {}
        }
        await loadSyncedVideo(activeR, presetSrc, () => prevT, isPlaying, playbackRate, isStale);
        if (isStale()) return;

        applyViewMode(nextView);
      });
    });

    rateBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        playbackRate = parseFloat(btn.dataset.glazeRate) || 1;
        rateBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
        syncPlayState();
      });
    });

    if (playBtn) {
      playBtn.addEventListener("click", () => {
        isPlaying = !isPlaying;
        syncPlayState();
      });
    }

    function syncLoop(now) {
      const vL = getPrimaryVid();
      const vR = getSecondaryVid();
      if (vL && vL.duration) {
        if (
          activePreset &&
          vR &&
          vR.readyState >= 2 &&
          isPlaying &&
          !vL.seeking &&
          !vR.seeking &&
          !draggingSeek &&
          now - lastSyncMs > 220 &&
          Math.abs(vR.currentTime - vL.currentTime) > 0.065
        ) {
          try { vR.currentTime = vL.currentTime; } catch {}
          lastSyncMs = now;
        }
        if (!draggingSeek) updateProgressUI((vL.currentTime / vL.duration) * 100);
        if (timeLabel) timeLabel.textContent = `${vL.currentTime.toFixed(2)}s / ${vL.duration.toFixed(2)}s`;
      }
      requestAnimationFrame(syncLoop);
    }

    selectScene(scenes[0].id);
    requestAnimationFrame(syncLoop);
  }

  function initVideoReels() {
    document.querySelectorAll("[data-video-reel]").forEach((reel) => {
      const plugin = window.LAMINAR_DATA?.plugins.find((p) => p.id === reel.dataset.videoReel);
      if (!plugin || !plugin.reels) return;
      const viewport = reel.querySelector("[data-reel-viewport]");
      const video = reel.querySelector("video");
      const titleEl = reel.querySelector("[data-reel-title]");
      const metaEl = reel.querySelector("[data-reel-meta]");
      const fileTagEl = reel.querySelector("[data-reel-file]");
      const slotButtons = reel.querySelectorAll("[data-reel-slot]");

      const selectSlot = (idx) => {
        const clip = plugin.reels[idx] || plugin.reels[0];
        slotButtons.forEach((b, i) => b.classList.toggle("is-active", i === idx));
        if (titleEl) titleEl.textContent = clip.title;
        if (metaEl) metaEl.textContent = clip.desc;
        if (fileTagEl) fileTagEl.textContent = clip.file;
        if (video && viewport) {
          viewport.classList.remove("has-video");
          video.pause();
          video.removeAttribute("src");
          fetch(clip.file, { method: "HEAD" })
            .then((res) => {
              if (res.ok) {
                video.src = clip.file;
                viewport.classList.add("has-video");
                video.play().catch(() => {});
              }
            })
            .catch(() => {});
        }
      };

      slotButtons.forEach((btn, idx) => btn.addEventListener("click", () => selectSlot(idx)));
      selectSlot(0);
    });
  }

  window.initLaminarMonitors = function () {
    initHeroReels();
    initCardHoverVideos();
    initCompareLab();
    initGlazeLab();
    document.querySelectorAll("[data-instrument-monitor]").forEach((el) => new InstrumentMonitor(el));
    initVideoReels();
  };
})();
