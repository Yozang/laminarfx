/* ==========================================================================
   LAMINAR LABS — Shared UI Logic, Scroll Progress Bar, Staggered Reveals & Auth
   ========================================================================== */

(function () {
  const THEME_KEY = "laminar-theme";
  const SESSION_HINT_KEY = "laminar-session-active";
  const DISPATCH_KEY = "laminar-dispatch-email";

  /* Strip .html and trailing slashes on subpages in production address bar */
  if (typeof history !== "undefined" && typeof history.replaceState === "function" &&
      !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname) && window.location.protocol !== "file:") {
    const rawPath = window.location.pathname || "/";
    let cleanPath = rawPath.replace(/\/index\.html$/i, "/").replace(/\.html$/i, "");
    if (cleanPath.length > 1) cleanPath = cleanPath.replace(/\/+$/, "");
    if (!cleanPath) cleanPath = "/";
    if (cleanPath !== rawPath) {
      history.replaceState(null, "", cleanPath + window.location.search + window.location.hash);
    }
  }

  function trackEvent(name, params = {}) {
    if (!name || /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)) return;
    try {
      if (typeof window.gtag === "function") {
        window.gtag("event", name, params);
      }
    } catch {}
    try {
      const ymId = (window.LAMINAR_DATA && window.LAMINAR_DATA.analytics && window.LAMINAR_DATA.analytics.ymId) || 114784198;
      if (typeof window.ym === "function" && ymId) {
        window.ym(ymId, "reachGoal", name, params);
      }
    } catch {}
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    document.querySelectorAll("[data-theme-label]").forEach((el) => {
      el.textContent = theme === "dark" ? "Dark" : "Light";
    });
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || "light";
    applyTheme(saved);
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        localStorage.setItem(THEME_KEY, next);
        applyTheme(next);
      });
    });
  }

  /* Subtle 2px Architectural Scroll Progress Hairline under Sticky Nav */
  function initScrollProgress() {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const bar = document.createElement("div");
    bar.className = "scroll-progress";
    header.appendChild(bar);

    let ticking = false;
    const update = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
      bar.style.width = `${pct.toFixed(2)}%`;
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  function showToast(message) {
    let toast = document.querySelector("#laminar-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "laminar-toast";
      toast.className = "toast";
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
  }

  function initCopyButtons() {
    document.querySelectorAll("[data-copy-text]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const text = btn.getAttribute("data-copy-text");
        const original = btn.dataset.origLabel || btn.textContent;
        btn.dataset.origLabel = original;
        try { await navigator.clipboard.writeText(text); } catch {}
        btn.textContent = "Copied";
        clearTimeout(btn._resetTimer);
        btn._resetTimer = setTimeout(() => { btn.textContent = original; }, 2000);
        showToast(`Copied: ${text}`);
      });
    });
  }

  function initMobileMenu() {
    const btn = document.querySelector("[data-mobile-toggle]");
    const drawer = document.querySelector("[data-mobile-drawer]");
    if (!btn || !drawer) return;
    btn.addEventListener("click", () => {
      const open = drawer.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", String(open));
    });
  }

  function initFaq() {
    document.querySelectorAll(".faq-item").forEach((item) => {
      const trigger = item.querySelector(".faq-trigger");
      const panel = item.querySelector(".faq-panel");
      if (!trigger || !panel) return;
      trigger.addEventListener("click", () => {
        const isOpen = item.classList.toggle("is-open");
        trigger.setAttribute("aria-expanded", String(isOpen));
        panel.style.maxHeight = isOpen ? `${panel.scrollHeight}px` : "0px";
      });
    });
  }

  const DISPOSABLE_DOMAINS = new Set([
    "mailinator.com", "guerrillamail.com", "guerrillamail.org", "sharklasers.com",
    "10minutemail.com", "10minutemail.net", "tempmail.com", "temp-mail.org",
    "yopmail.com", "trashmail.com", "throwawaymail.com", "dispostable.com",
    "getnada.com", "fakeinbox.com", "mohmal.com", "maildrop.cc", "mintemail.com"
  ]);

  let lastDispatchAt = 0;

  function openKitGuardModal(guardUrl) {
    return new Promise((resolve) => {
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop is-open";
      backdrop.setAttribute("role", "dialog");
      backdrop.setAttribute("aria-modal", "true");
      backdrop.setAttribute("aria-label", "Quick human verification");
      backdrop.innerHTML = `
        <div class="modal-card guard-modal-card">
          <button class="modal-close" type="button" data-guard-close aria-label="Close">×</button>
          <span class="eyebrow"><span class="eyebrow-bar"></span>VERIFICATION</span>
          <h3 class="h3" style="margin-top:8px;">Quick human check</h3>
          <p style="font-size:13px;color:var(--ink-2);margin:6px 0 0;">Complete the quick check below so we can send your confirmation link.</p>
          <iframe class="guard-frame" src="${guardUrl}" title="Subscription verification"></iframe>
          <a class="guard-fallback" href="${guardUrl}" target="_blank" rel="noopener">Having trouble? Open verification in a new tab</a>
        </div>
      `;
      document.body.appendChild(backdrop);

      let settled = false;
      const cleanup = (confirmed) => {
        if (settled) return;
        settled = true;
        window.removeEventListener("message", onMsg);
        document.removeEventListener("keydown", onKey);
        backdrop.remove();
        resolve(confirmed);
      };

      const onMsg = (e) => {
        if (e.data && e.data.name === "ckjs:guard:confirmed") {
          cleanup(true);
        }
      };
      const onKey = (e) => { if (e.key === "Escape") cleanup(false); };

      window.addEventListener("message", onMsg);
      document.addEventListener("keydown", onKey);
      backdrop.querySelector("[data-guard-close]")?.addEventListener("click", () => cleanup(false));
      backdrop.addEventListener("click", (e) => { if (e.target === backdrop) cleanup(false); });
    });
  }

  async function subscribeToNewsletter(email, options = {}) {
    const endpoint = window.LAMINAR_DATA?.newsletter?.endpoint;
    if (!endpoint) return { ok: true, doubleOptIn: true };

    const domain = (email.split("@")[1] || "").toLowerCase();
    if (DISPOSABLE_DOMAINS.has(domain)) {
      return { ok: false, message: "Please use a real personal or studio email address." };
    }

    const now = Date.now();
    if (!options.silent && now - lastDispatchAt < 12000) {
      return { ok: false, message: "Please wait a few seconds before submitting again." };
    }

    const fd = new FormData();
    fd.append("email_address", email);
    fd.append("host", window.location.href);
    fd.append("referrer", document.referrer || "");
    fd.append("search", window.location.search || "");

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        body: fd,
        headers: { Accept: "application/json", "X-CKJS-Version": "6" }
      });

      let data = null;
      try { data = await res.json(); } catch {}

      if (!res.ok) {
        const msg = data?.errors?.messages?.[0] || "Could not process subscription. Please try again.";
        return { ok: false, message: msg };
      }

      if (data && data.status === "quarantined" && data.url) {
        if (options.silent) return { ok: false, message: "Verification required." };
        const passed = await openKitGuardModal(data.url);
        if (passed) {
          lastDispatchAt = Date.now();
          return { ok: true, doubleOptIn: true };
        }
        return { ok: false, message: "Verification was closed before completion — try again anytime." };
      }

      if (data && data.status === "success") {
        lastDispatchAt = Date.now();
        return { ok: true, doubleOptIn: true };
      }

      const errMsg = data?.errors?.messages?.[0] || "Please check your email address and try again.";
      return { ok: false, message: errMsg };
    } catch {
      return { ok: false, message: "Connection interrupted — please try again in a moment." };
    }
  }

  function initSubscribedBanner() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("subscribed") === "1") {
        showToast("Subscription confirmed — welcome to Laminar Labs");
        params.delete("subscribed");
        const clean = params.toString();
        const nextUrl = window.location.pathname + (clean ? `?${clean}` : "") + window.location.hash;
        if (history.replaceState) history.replaceState(null, "", nextUrl);
      }
    } catch {}
  }

  function initDispatchForms() {
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    document.querySelectorAll("[data-dispatch-form]").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const input = form.querySelector("input[type='email']");
        const btn = form.querySelector("button[type='submit']");
        const note = form.parentElement.querySelector("[data-dispatch-status]");
        const email = input ? input.value.trim() : "";

        if (!email || !emailRe.test(email)) {
          showToast("Please enter a valid email address.");
          if (input) input.focus();
          return;
        }

        const origLabel = btn ? (btn.dataset.origLabel || btn.textContent) : "Subscribe";
        if (btn) {
          btn.dataset.origLabel = origLabel;
          btn.disabled = true;
          btn.textContent = "Sending...";
        }
        if (note) note.textContent = "Connecting to Laminar Release Dispatch...";

        const result = await subscribeToNewsletter(email);

        if (result.ok) {
          localStorage.setItem(DISPATCH_KEY, email);
          trackEvent("newsletter_subscribe", { page: window.location.pathname });
          if (btn) {
            btn.disabled = false;
            btn.textContent = "Check Inbox";
          }
          if (input) input.value = "";
          if (note) note.textContent = `Almost done — open ${email} and click Confirm to activate updates.`;
          showToast("Confirmation link sent — check your inbox");
        } else {
          if (btn) {
            btn.disabled = false;
            btn.textContent = origLabel;
          }
          if (note) note.textContent = result.message;
          showToast(result.message);
        }
      });
    });
  }

  function initSuiteFilters() {
    const bar = document.querySelector("[data-suite-filters]");
    const searchInput = document.querySelector("[data-catalog-search]");
    const cards = Array.from(document.querySelectorAll("[data-suite-item]"));
    const countEl = document.querySelector("[data-catalog-count]");
    const emptyEl = document.querySelector("[data-catalog-empty]");
    if (!bar && !searchInput) return;

    let activeFilter = "all";
    let query = "";

    const apply = () => {
      let visible = 0;
      cards.forEach((card) => {
        const tags = (card.dataset.tags || "").toLowerCase();
        const text = (card.textContent || "").toLowerCase();
        const matchCat = activeFilter === "all" || tags.split(/\s+/).includes(activeFilter);
        const matchQuery = !query || text.includes(query) || tags.includes(query);
        const show = matchCat && matchQuery;
        card.style.display = show ? "" : "none";
        if (show) visible += 1;
      });
      if (countEl) countEl.textContent = `${visible} OF ${cards.length} INSTRUMENTS`;
      if (emptyEl) emptyEl.style.display = visible === 0 ? "block" : "none";
    };

    if (bar) {
      bar.querySelectorAll("[data-filter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeFilter = btn.dataset.filter || "all";
          bar.querySelectorAll("[data-filter]").forEach((b) => b.classList.remove("is-active"));
          btn.classList.add("is-active");
          apply();
        });
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        query = searchInput.value.trim().toLowerCase();
        apply();
      });
    }

    apply();
  }

  /* CTRL + SPACE — LAMINAR FX CONSOLE EASTER EGG (AE FX Console Homage) */
  function initFxConsole() {
    const plugins = (window.LAMINAR_DATA && window.LAMINAR_DATA.plugins) || [
      { id: "speed", name: "Laminar Speed", version: "v4.7.2", status: "available", logo: "assets/logos/laminar-speed.jpg", href: "/speed" },
      { id: "glaze", name: "Laminar Glaze", version: "v1.0.2", status: "available", logo: "assets/logos/laminar-glaze.jpg", href: "/glaze" },
      { id: "depth", name: "Laminar Depth", version: "In Dev", status: "development", logo: "assets/logos/laminar-depth.jpg", href: "/depth" }
    ];

    const entries = [
      ...plugins.map((p) => ({
        name: p.name,
        meta: p.status === "available" ? (p.id === "glaze" ? `$29 · ${p.version}` : `Free · ${p.version}`) : "In Dev",
        logo: "/" + p.logo.replace(/^\/+/, ""),
        href: "/" + p.href.replace(/^\/+/, ""),
        group: "Effects",
        keywords: `${p.name} ${p.id} ${p.colorName || ""} ${p.version} ${p.id === "speed" ? "twixtor speedx slowmo slow-mo optical flow rsmb free" : ""} ${p.id === "glaze" ? "color grading halation filmic lut" : ""} ${p.id === "depth" ? "z-depth normals 16-bit geometry" : ""}`.toLowerCase()
      })),
      { name: "All Plugins Catalog", meta: "Suite", logo: "/assets/logos/laminar-brand-sm.jpg", href: "/suite", group: "Studio", keywords: "all plugins catalog suite roadmap directory" },
      { name: "Official Speed Tutorial (YouTube)", meta: "Video", logo: "/assets/logos/laminar-speed.jpg", href: "https://www.youtube.com/watch?v=wdWXKLdQXRM", external: true, group: "Studio", keywords: "tutorial how to use video youtube guide speed slowmo setup" },
      { name: "Pricing & Licensing", meta: "Licenses", logo: "/assets/logos/laminar-glaze.jpg", href: "/pricing", group: "Studio", keywords: "pricing buy purchase launch glaze license dodo refund terms" },
      { name: "Free Twixtor Alternative", meta: "Compare", logo: "/assets/logos/laminar-speed.jpg", href: "/twixtor-alternative", group: "Studio", keywords: "twixtor speedx alternative comparison benchmark free" },
      { name: "AE Slow-Mo Tutorial", meta: "Guide", logo: "/assets/logos/laminar-speed.jpg", href: "/smooth-slow-motion-after-effects", group: "Studio", keywords: "tutorial smooth slow motion 60fps velocity rsmb warping" },
      { name: "Support & Install Guide", meta: "Docs", logo: "/assets/logos/laminar-brand-sm.jpg", href: "/support", group: "Studio", keywords: "support help contact email discord install docs" },
      { name: "Laminar ID Account", meta: "Vault", logo: "/assets/logos/laminar-brand-sm.jpg", href: "/account", group: "Studio", keywords: "account login vault laminar id" }
    ];

    const isMacClient = /mac/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || "") && !/iphone|ipad|ipod/i.test(navigator.userAgent || "");
    const downloadUrl = isMacClient
      ? (window.LAMINAR_DATA?.downloads?.speedMacos?.url || "https://github.com/Yozang/laminarfx/releases/download/v4.7.2/Laminar_Speed_v4.7.2_macOS_Universal.dmg")
      : (window.LAMINAR_DATA?.downloads?.speed?.url || "https://github.com/Yozang/laminarfx/releases/download/v4.7.2/Laminar_Speed_v4.7.2_Setup.exe");
    const downloadProduct = isMacClient ? "speed-macos" : "speed";
    const downloadTitle = isMacClient ? "Download Laminar Speed v4.7.2 (macOS .dmg)" : "Download Laminar Speed v4.7.2 (Windows .exe)";

    const backdrop = document.createElement("div");
    backdrop.className = "fx-console-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "Laminar FX Console Quick Search");
    backdrop.innerHTML = `
      <div class="fx-console">
        <div class="fx-console__bar">
          <div class="fx-console__search">
            <svg class="fx-console__magnifier" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
            <input class="fx-console__input" type="text" placeholder="laminar" autocomplete="off" spellcheck="false" aria-label="Search Laminar effects" />
          </div>
          <div class="fx-console__tools">
            <button class="fx-console__tool-btn" type="button" data-fx-action="theme" title="Toggle Light / Dark Theme" aria-label="Toggle Light or Dark Theme">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            </button>
            <button class="fx-console__tool-btn" type="button" data-fx-action="catalog" title="Plugin Catalog" aria-label="Open Plugin Catalog">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
            </button>
            <button class="fx-console__tool-btn" type="button" data-fx-action="download" title="${downloadTitle}" aria-label="${downloadTitle}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/></svg>
            </button>
            <button class="fx-console__tool-btn" type="button" data-fx-action="support" title="Support & Settings" aria-label="Open Support">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            </button>
          </div>
          <button class="fx-console__brand" type="button" data-fx-action="home" title="Laminar Labs Home" aria-label="Go to Overview">
            <img src="/assets/logos/laminar-brand-sm.jpg" alt="Laminar Labs" />
          </button>
        </div>
        <div class="fx-console__section">
          <span class="fx-console__section-left"><span class="fx-console__dot"></span><span>Effects</span></span>
          <span class="fx-console__hint">LAMINAR FX CONSOLE</span>
        </div>
        <ul class="fx-console__list" role="listbox"></ul>
        <div class="fx-console__footer">
          <span>ENTER Open · ESC Close</span>
          <span>CTRL + SPACE</span>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const consoleEl = backdrop.querySelector(".fx-console");
    const input = backdrop.querySelector(".fx-console__input");
    const listEl = backdrop.querySelector(".fx-console__list");
    let filtered = entries.slice(0, 4);
    let selectedIdx = 0;

    let pointerX = Math.round(window.innerWidth / 2);
    let pointerY = Math.round(window.innerHeight * 0.58);
    let hasMovedPointer = false;

    const recordPointer = (e) => {
      if (typeof e.clientX === "number" && typeof e.clientY === "number") {
        pointerX = e.clientX;
        pointerY = e.clientY;
        hasMovedPointer = true;
      }
    };
    document.addEventListener("pointermove", recordPointer, { passive: true });
    document.addEventListener("pointerdown", recordPointer, { passive: true });

    const close = () => {
      backdrop.classList.remove("is-open");
    };

    const navigate = (item) => {
      if (!item) return;
      close();
      if (item.external) {
        window.open(item.href, "_blank", "noopener");
      } else {
        window.location.href = item.href;
      }
    };

    const positionAboveCursor = () => {
      if (!consoleEl) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const rect = consoleEl.getBoundingClientRect();
      const w = rect.width || Math.min(536, vw - 32);
      const h = rect.height || 260;

      const anchorX = hasMovedPointer ? pointerX : vw / 2;
      const anchorY = hasMovedPointer ? pointerY : vh * 0.58;

      const left = Math.max(16, Math.min(vw - w - 16, anchorX - w / 2));
      const top = Math.max(16, Math.min(vh - h - 16, anchorY - h - 14));

      consoleEl.style.left = `${Math.round(left)}px`;
      consoleEl.style.top = `${Math.round(top)}px`;
    };

    const renderList = () => {
      const q = (input.value || "").trim().toLowerCase();
      filtered = q
        ? entries.filter((item) => item.name.toLowerCase().includes(q) || item.keywords.includes(q))
        : entries.filter((item) => item.group === "Effects");

      if (selectedIdx >= filtered.length) selectedIdx = Math.max(0, filtered.length - 1);

      if (filtered.length === 0) {
        listEl.innerHTML = `<li class="fx-console__empty">No matching Laminar effects found.</li>`;
        return;
      }

      listEl.innerHTML = filtered
        .map((item, idx) => `
          <li class="fx-console__item ${idx === selectedIdx ? "is-selected" : ""}" role="option" aria-selected="${idx === selectedIdx}" data-fx-idx="${idx}">
            <span class="fx-console__item-left">
              <img class="fx-console__thumb" src="${item.logo}" alt="" />
              <span class="fx-console__name">${item.name}</span>
            </span>
            <span class="fx-console__meta">${item.meta}</span>
          </li>`)
        .join("");

      listEl.querySelectorAll(".fx-console__item").forEach((li) => {
        li.addEventListener("mouseenter", () => {
          selectedIdx = parseInt(li.dataset.fxIdx, 10) || 0;
          listEl.querySelectorAll(".fx-console__item").forEach((el, i) => {
            el.classList.toggle("is-selected", i === selectedIdx);
            el.setAttribute("aria-selected", String(i === selectedIdx));
          });
        });
        li.addEventListener("click", () => {
          const idx = parseInt(li.dataset.fxIdx, 10) || 0;
          navigate(filtered[idx]);
        });
      });
    };

    const open = () => {
      input.value = "";
      selectedIdx = 0;
      renderList();
      if (consoleEl) {
        consoleEl.style.visibility = "hidden";
        consoleEl.style.animation = "none";
      }
      backdrop.classList.add("is-open");
      positionAboveCursor();
      if (consoleEl) {
        void consoleEl.offsetWidth;
        consoleEl.style.visibility = "";
        consoleEl.style.animation = "";
      }
      requestAnimationFrame(() => input.focus());
    };

    const toggle = () => {
      if (backdrop.classList.contains("is-open")) close();
      else open();
    };

    input.addEventListener("input", () => {
      selectedIdx = 0;
      renderList();
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (filtered.length) {
          selectedIdx = (selectedIdx + 1) % filtered.length;
          renderList();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (filtered.length) {
          selectedIdx = (selectedIdx - 1 + filtered.length) % filtered.length;
          renderList();
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        navigate(filtered[selectedIdx]);
      } else if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    });

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    backdrop.querySelectorAll("[data-fx-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.dataset.fxAction;
        if (action === "theme") {
          const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
          localStorage.setItem(THEME_KEY, next);
          applyTheme(next);
          showToast(`Switched to ${next === "dark" ? "Dark" : "Light"} mode`);
        } else if (action === "catalog") {
          close();
          window.location.href = "/suite";
        } else if (action === "download") {
          close();
          if (localStorage.getItem(SESSION_HINT_KEY) === "1") {
            trackEvent("download_speed", { source: "fx_console", product: downloadProduct, os: isMacClient ? "macos" : "windows", page: window.location.pathname });
            window.location.href = downloadUrl;
          } else {
            trackEvent("download_gate_redirect", { source: "fx_console", product: downloadProduct, page: window.location.pathname });
            window.location.href = `/account?download=${encodeURIComponent(downloadProduct)}`;
          }
        } else if (action === "support") {
          close();
          window.location.href = "/support";
        } else if (action === "home") {
          close();
          window.location.href = "/";
        }
      });
    });

    document.querySelectorAll("[data-open-fx-console]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        if (typeof e.clientX === "number" && e.clientX > 0) {
          pointerX = e.clientX;
          pointerY = e.clientY;
          hasMovedPointer = true;
        }
        open();
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey && !e.altKey && !e.metaKey && (e.code === "Space" || e.key === " ")) {
        e.preventDefault();
        toggle();
      } else if (e.key === "Escape" && backdrop.classList.contains("is-open")) {
        close();
      }
    });
  }

  function initGlazeCheckout() {
    const backdrop = document.querySelector("#glaze-checkout-modal");
    if (!backdrop) return;
    const form = backdrop.querySelector("[data-glaze-checkout-form]");
    const emailInput = backdrop.querySelector("#glaze-buyer-email");
    const submitBtn = backdrop.querySelector("[data-glaze-checkout-submit]");
    const noteEl = backdrop.querySelector("[data-glaze-checkout-note]");

    const openModal = () => {
      let cached = null;
      try {
        cached = JSON.parse(localStorage.getItem(PROFILE_UI_KEY) || "null");
        if (cached && cached.email && emailInput && !emailInput.value) {
          emailInput.value = cached.email;
        }
      } catch {}
      const idHint = backdrop.querySelector("[data-checkout-id-status]");
      if (idHint) {
        if (cached && cached.email && cached.uid) {
          const safeEmail = cached.email.replace(/[<>&"]/g, "");
          idHint.innerHTML = `<span style="color:#00C982;font-weight:600;">●</span> Linked to Laminar ID <strong>${safeEmail}</strong> — your license key syncs to your Vault automatically, even if you use a different checkout email.`;
          idHint.hidden = false;
        } else {
          idHint.innerHTML = `No account required — your license key arrives immediately by email. Sign in to Laminar ID with the same email later (or link your <code>LMNR-...</code> code) to manage PCs online.`;
          idHint.hidden = false;
        }
      }
      backdrop.classList.add("is-open");
      if (emailInput) setTimeout(() => emailInput.focus(), 60);
      trackEvent("begin_checkout", { product: "laminar_glaze_v1", price: 29, currency: "USD", preorder: false });
    };

    document.querySelectorAll("[data-buy-glaze]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        openModal();
      });
    });

    backdrop.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => backdrop.classList.remove("is-open"));
    });
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.classList.remove("is-open");
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") backdrop.classList.remove("is-open");
    });

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = emailInput ? emailInput.value.trim().toLowerCase() : "";
        if (!email) return;

        const dodoCfg = window.LAMINAR_DATA && window.LAMINAR_DATA.dodo;
        if (dodoCfg && dodoCfg.enabled && dodoCfg.glazeProductId) {
          let cached = null;
          try { cached = JSON.parse(localStorage.getItem(PROFILE_UI_KEY) || "null"); } catch {}

          const params = new URLSearchParams();
          params.set("quantity", "1");
          params.set("email", email);
          const returnOrigin = /^https?:\/\/laminarfx\.com$/i.test(window.location.origin)
            ? window.location.origin
            : "https://laminarfx.com";
          params.set("redirect_url", `${returnOrigin}/success`);
          params.set("metadata_product", "laminar_glaze_v1");
          params.set("metadata_order_type", "launch_v1");

          if (cached && cached.uid) {
            params.set("metadata_firebase_uid", cached.uid);
            params.set("metadata_laminar_email", String(cached.email || email).trim().toLowerCase());
          } else {
            params.set("metadata_laminar_email", email);
          }

          try {
            sessionStorage.setItem("laminar-pending-purchase", JSON.stringify({
              email,
              laminarEmail: (cached && cached.email) ? String(cached.email).trim().toLowerCase() : email,
              uid: (cached && cached.uid) || "",
              ts: Date.now()
            }));
          } catch {}

          const base = dodoCfg.checkoutBaseUrl || "https://checkout.dodopayments.com/buy/";
          const checkoutUrl = `${base}${encodeURIComponent(dodoCfg.glazeProductId)}?${params.toString()}`;

          if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = "Opening Secure Checkout...";
          }
          trackEvent("dodo_checkout_redirect", { product: "laminar_glaze_v1", price: 29, currency: "USD", linked_uid: Boolean(cached && cached.uid) });
          window.location.href = checkoutUrl;
          return;
        }

        const orig = submitBtn ? submitBtn.textContent : "";
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Connecting...";
        }
        const res = await subscribeToNewsletter(email);
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = res.ok ? "Subscribed" : orig;
        }
        if (res.ok) {
          localStorage.setItem(DISPATCH_KEY, email);
          if (noteEl) noteEl.textContent = `Update sent to ${email}.`;
          showToast("Check your inbox for updates");
        } else {
          showToast(res.message || "Please check your email and try again.");
        }
      });
    }
  }

  function initGlazeDownloadSlots() {
    const glazeDl = window.LAMINAR_DATA && window.LAMINAR_DATA.downloads && window.LAMINAR_DATA.downloads.glaze;
    if (!glazeDl) return;

    ["installer", "portable", "macos", "macosPkg"].forEach((slotKey) => {
      const slot = glazeDl[slotKey];
      if (!slot) return;

      document.querySelectorAll(`[data-glaze-sha256="${slotKey}"]`).forEach((el) => {
        el.textContent = slot.sha256;
        if (el.hasAttribute("title")) el.setAttribute("title", slot.sha256);
      });
      document.querySelectorAll(`[data-glaze-sha256-copy="${slotKey}"]`).forEach((btn) => {
        btn.setAttribute("data-copy", slot.sha256);
        if (!slot.ready) {
          btn.disabled = true;
          btn.style.opacity = "0.45";
        }
      });
      document.querySelectorAll(`[data-glaze-size="${slotKey}"]`).forEach((el) => {
        el.textContent = slot.size;
      });
      document.querySelectorAll(`[data-glaze-download="${slotKey}"]`).forEach((link) => {
        if (slot.ready && slot.url) {
          link.setAttribute("href", slot.url);
          link.setAttribute("download", "");
          link.classList.remove("is-pending-build");
          link.addEventListener("click", () => {
            trackEvent("download_glaze", { variant: slotKey, version: glazeDl.version, page: window.location.pathname });
          });
        } else {
          link.setAttribute("href", "#download");
          link.removeAttribute("download");
          link.classList.add("is-pending-build");
          link.addEventListener("click", (e) => {
            e.preventDefault();
            showToast("Final Laminar Glaze v1.0.2 build is being packaged — available momentarily.");
          });
        }
      });
    });
  }

  function initOrderModal() {
    const backdrop = document.querySelector("#order-modal");
    if (!backdrop) return;
    const titleEl = backdrop.querySelector("[data-order-title]");
    const tierEl = backdrop.querySelector("[data-order-tier]");
    const form = backdrop.querySelector("[data-order-form]");
    const optin = backdrop.querySelector("#order-dispatch-optin");

    document.querySelectorAll("[data-open-order]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        if (titleEl) titleEl.textContent = btn.dataset.orderProduct || "Laminar Speed v4.7.2";
        if (tierEl) tierEl.textContent = btn.dataset.orderTier || "Standard License";
        if (optin) optin.checked = false;
        backdrop.classList.add("is-open");
      });
    });

    backdrop.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => backdrop.classList.remove("is-open"));
    });
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) backdrop.classList.remove("is-open"); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") backdrop.classList.remove("is-open"); });

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const email = form.querySelector("input[type='email']")?.value.trim();
        if (!email) return;
        const opted = optin && optin.checked;
        if (opted) localStorage.setItem(DISPATCH_KEY, email);
        backdrop.classList.remove("is-open");
        showToast(opted ? `Access sent to ${email} + subscribed to updates` : `Access details queued for ${email}`);
      });
    }
  }

  const PROFILE_UI_KEY = "laminar-profile-ui";

  function getInitials(name, email) {
    const src = (name || email || "L").trim();
    const parts = src.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return src.slice(0, 2).toUpperCase();
  }

  function applyNavbarProfileChip(profile) {
    document.querySelectorAll(".account-btn").forEach((btn) => {
      if (!btn.dataset.defaultHtml) btn.dataset.defaultHtml = btn.innerHTML;
      if (profile && (profile.name || profile.email)) {
        btn.classList.add("is-signed-in");
        const initials = getInitials(profile.name, profile.email);
        const label = (profile.name || profile.email.split("@")[0]).trim();
        const avatarSpan = document.createElement("span");
        avatarSpan.className = "account-btn__avatar";
        if (profile.photo && /^https:\/\//i.test(profile.photo)) {
          const img = document.createElement("img");
          img.src = profile.photo;
          img.alt = "";
          img.referrerPolicy = "no-referrer";
          img.onerror = () => { avatarSpan.textContent = initials; };
          avatarSpan.appendChild(img);
        } else {
          avatarSpan.textContent = initials;
        }
        const nameSpan = document.createElement("span");
        nameSpan.className = "account-btn__name";
        nameSpan.textContent = label;
        btn.innerHTML = "";
        btn.appendChild(avatarSpan);
        btn.appendChild(nameSpan);
      } else {
        btn.classList.remove("is-signed-in");
        if (btn.dataset.defaultHtml) btn.innerHTML = btn.dataset.defaultHtml;
      }
    });
  }

  function initAccountSessionHint() {
    try { localStorage.removeItem("laminar-demo-user"); } catch {}
    if (localStorage.getItem(SESSION_HINT_KEY) === "1") {
      try {
        const raw = localStorage.getItem(PROFILE_UI_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        if (parsed && (parsed.name || parsed.email)) {
          applyNavbarProfileChip(parsed);
        } else {
          document.querySelectorAll(".account-btn").forEach((el) => el.classList.add("is-signed-in"));
        }
      } catch {
        document.querySelectorAll(".account-btn").forEach((el) => el.classList.add("is-signed-in"));
      }
    }
  }

  function initGatedDownloads() {
    const isSignedIn = () => localStorage.getItem(SESSION_HINT_KEY) === "1";

    document.querySelectorAll("[data-download-auth-hint]").forEach((el) => {
      el.textContent = isSignedIn()
        ? "Signed in to Laminar ID · Direct download ready"
        : "Free with Laminar ID · 1-click Google sign-in";
    });

    document.querySelectorAll("[data-gated-download]").forEach((link) => {
      link.addEventListener("click", (e) => {
        const product = link.dataset.gatedDownload || "speed";
        if (isSignedIn()) {
          trackEvent("download_speed", { source: "direct_button", product, page: window.location.pathname });
          return;
        }
        e.preventDefault();
        trackEvent("download_gate_redirect", { source: "direct_button", product, page: window.location.pathname });
        window.location.href = `/account?download=${encodeURIComponent(product)}`;
      });
    });
  }

  function initAnalyticsListeners() {
    document.addEventListener("click", (e) => {
      const target = e.target && e.target.closest ? e.target.closest("a, button") : null;
      if (!target) return;

      if (target.tagName === "A") {
        const href = target.getAttribute("href") || "";
        if (!target.hasAttribute("data-gated-download") && /\.(exe|dmg)(\?|$)/i.test(href)) {
          trackEvent("download_speed", { source: "vault_direct", os: /\.dmg/i.test(href) ? "macos" : "windows", page: window.location.pathname });
          return;
        }
        if (/discord\.gg/i.test(href)) {
          trackEvent("social_click", { platform: "discord", page: window.location.pathname });
        } else if (/youtube\.com/i.test(href)) {
          trackEvent("social_click", { platform: "youtube", page: window.location.pathname });
        } else if (/t\.me\//i.test(href)) {
          trackEvent("social_click", { platform: "telegram", page: window.location.pathname });
        } else if (/x\.com\//i.test(href)) {
          trackEvent("social_click", { platform: "x", page: window.location.pathname });
        }
      }

      if (target.classList.contains("compare-tab")) {
        const scene = target.textContent ? target.textContent.trim().slice(0, 48) : "scene";
        trackEvent("compare_switch", { scene, page: window.location.pathname });
      }
    });
  }

  window.laminarTrack = trackEvent;
  window.LAMINAR_UI = { showToast, subscribeToNewsletter, applyNavbarProfileChip, trackEvent };

  /* Smooth Scroll to Top When Clicking the Active Tab (No Reload); Brand Logo Reloads Home */
  function initNavSmoothTop() {
    const normalizePage = (pathname) => {
      let p = (pathname || "/").toLowerCase().replace(/\/+$/, "");
      if (!p || p === "/" || p === "/index") return "/";
      return p.replace(/\.html$/, "");
    };

    const currentPage = normalizePage(window.location.pathname);
    const mobileBtn = document.querySelector("[data-mobile-toggle]");
    const mobileDrawer = document.querySelector("[data-mobile-drawer]");

    document.querySelectorAll(".nav-link, .account-btn").forEach((link) => {
      link.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const href = link.getAttribute("href");
        if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("http")) return;
        let targetUrl;
        try { targetUrl = new URL(href, window.location.href); } catch { return; }
        if (targetUrl.origin !== window.location.origin) return;
        if (normalizePage(targetUrl.pathname) !== currentPage) return;

        e.preventDefault();
        if (mobileDrawer && mobileDrawer.classList.contains("is-open")) {
          mobileDrawer.classList.remove("is-open");
          if (mobileBtn) mobileBtn.setAttribute("aria-expanded", "false");
        }
        if (window.location.hash && history.replaceState) {
          history.replaceState(null, "", window.location.pathname);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  /* Centered Smooth Scroll + 1.5s Attention Spotlight for Release Dispatch Anchor */
  function initDispatchSpotlight() {
    const triggerSpotlight = (el) => {
      if (!el) return;
      el.classList.remove("is-spotlight");
      void el.offsetWidth;
      el.classList.add("is-spotlight");
      clearTimeout(el._spotTimer);
      el._spotTimer = setTimeout(() => el.classList.remove("is-spotlight"), 1650);
    };

    document.querySelectorAll('a[href="#dispatch"], a[href="#release-notify"]').forEach((link) => {
      link.addEventListener("click", (e) => {
        const href = link.getAttribute("href");
        const target = href ? document.querySelector(href) : null;
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        if (history.replaceState) history.replaceState(null, "", href);
        setTimeout(() => triggerSpotlight(target), 260);
      });
    });

    if (window.location.hash === "#dispatch" || window.location.hash === "#release-notify") {
      const target = document.querySelector(window.location.hash);
      if (target) {
        setTimeout(() => {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          triggerSpotlight(target);
        }, 120);
      }
    }
  }

  /* Staggered Editorial Scroll Reveal */
  function initReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    items.forEach((el) => obs.observe(el));
  }

  /* Dismissible Top Launch Announcement Strip (macOS Release) */
  function initAnnouncementBar() {
    const bar = document.querySelector("[data-announce-bar]");
    if (!bar) return;
    const key = bar.dataset.announceKey || "laminar-macos-banner-v472";
    try {
      if (sessionStorage.getItem(key) === "1") {
        bar.remove();
        return;
      }
    } catch {}

    const closeBtn = bar.querySelector("[data-announce-dismiss]");
    if (closeBtn) {
      closeBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        try { sessionStorage.setItem(key, "1"); } catch {}
        bar.classList.add("is-dismissed");
        setTimeout(() => bar.remove(), 220);
      });
    }
  }

  /* Subtle OS Auto-Highlight on Dual-Platform Download Buttons & Cards */
  function initOsHighlight() {
    const targets = document.querySelectorAll("[data-os-btn], [data-os-card]");
    if (!targets.length) return;
    const ua = navigator.userAgent || "";
    const plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || ua;
    const isMac = /mac/i.test(plat) && !/iphone|ipad|ipod/i.test(ua);
    const isWin = /win/i.test(plat);
    const detected = isMac ? "macos" : (isWin ? "windows" : "");
    if (!detected) return;
    targets.forEach((el) => {
      const targetOs = el.dataset.osBtn || el.dataset.osCard;
      el.classList.toggle("is-os-match", targetOs === detected);
    });
  }

  /* Zero-Overhead YouTube Lite Embed (Loads iframe only on Play click) */
  function initYouTubeLiteEmbeds() {
    const players = document.querySelectorAll("[data-yt-lite]");
    if (!players.length) return;

    players.forEach((el) => {
      const videoId = (el.dataset.ytLite || "").trim();
      if (!/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) return;
      const title = el.dataset.ytTitle || "Laminar Labs Official Tutorial";

      const activate = () => {
        if (el.classList.contains("is-playing")) return;
        el.classList.add("is-playing");

        const iframe = document.createElement("iframe");
        iframe.className = "yt-lite__iframe";
        iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0&modestbranding=1`;
        iframe.title = title;
        iframe.setAttribute("frameborder", "0");
        iframe.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share");
        iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
        iframe.setAttribute("allowfullscreen", "");

        el.innerHTML = "";
        el.appendChild(iframe);
        trackEvent("tutorial_play", { source: "yt_lite_embed", video_id: videoId, page: window.location.pathname });
      };

      const btn = el.querySelector("[data-yt-play]");
      if (btn) {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          activate();
        });
      }
      el.addEventListener("click", (e) => {
        if (e.target && e.target.closest && e.target.closest("a")) return;
        activate();
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initAnnouncementBar();
    initOsHighlight();
    initYouTubeLiteEmbeds();
    initTheme();
    initScrollProgress();
    initMobileMenu();
    initNavSmoothTop();
    initCopyButtons();
    initFaq();
    initDispatchForms();
    initSubscribedBanner();
    initDispatchSpotlight();
    initSuiteFilters();
    initFxConsole();
    initGlazeCheckout();
    initGlazeDownloadSlots();
    initOrderModal();
    initAccountSessionHint();
    initGatedDownloads();
    initAnalyticsListeners();
    initReveal();
    if (window.initLaminarMonitors) window.initLaminarMonitors();
  });
})();
