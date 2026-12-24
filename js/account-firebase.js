/* ==========================================================================
   LAMINAR LABS — Production Laminar ID (Firebase Auth + Full Studio Profile)
   ========================================================================== */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  getAdditionalUserInfo,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const SESSION_HINT_KEY = "laminar-session-active";
const PROFILE_UI_KEY = "laminar-profile-ui";
const DISPATCH_KEY = "laminar-dispatch-email";
const PREORDER_RECEIPT_KEY = "laminar-preorder-receipt";

const PRODUCT_META = {
  speed: { name: "Laminar Speed", logo: "assets/logos/laminar-speed.jpg", accent: "var(--c-speed)", soft: "var(--c-speed-soft)", border: "var(--c-speed-border)" },
  glaze: { name: "Laminar Glaze", logo: "assets/logos/laminar-glaze.jpg", accent: "var(--c-glaze)", soft: "var(--c-glaze-soft)", border: "var(--c-glaze-border)" },
  depth: { name: "Laminar Depth", logo: "assets/logos/laminar-depth.jpg", accent: "var(--c-depth)", soft: "var(--c-depth-soft)", border: "var(--c-depth-border)" },
  suite: { name: "Laminar Full Suite", logo: "assets/logos/laminar-brand.jpg", accent: "var(--accent)", soft: "var(--accent-soft)", border: "var(--accent-border)" }
};

function uiToast(msg) {
  if (window.LAMINAR_UI && typeof window.LAMINAR_UI.showToast === "function") {
    window.LAMINAR_UI.showToast(msg);
  }
}

function uiTrack(name, params) {
  if (typeof window.laminarTrack === "function") {
    window.laminarTrack(name, params || {});
  }
}

async function uiSubscribeNewsletter(email, opts) {
  if (window.LAMINAR_UI && typeof window.LAMINAR_UI.subscribeToNewsletter === "function") {
    return window.LAMINAR_UI.subscribeToNewsletter(email, opts);
  }
  return { ok: false };
}

function getCachedProfileUi() {
  try {
    const raw = localStorage.getItem(PROFILE_UI_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function uiSyncNavbar(profile) {
  try {
    if (profile && (profile.name || profile.email)) {
      localStorage.setItem(SESSION_HINT_KEY, "1");
      localStorage.setItem(PROFILE_UI_KEY, JSON.stringify({
        uid: profile.uid || "",
        name: profile.name || "",
        email: profile.email || "",
        photo: profile.photo || "",
        provider: profile.provider || "",
        joined: profile.joined || "",
        verified: typeof profile.verified === "boolean" ? profile.verified : undefined
      }));
      document.documentElement.classList.add("has-laminar-session");
    } else {
      localStorage.removeItem(SESSION_HINT_KEY);
      localStorage.removeItem(PROFILE_UI_KEY);
      document.documentElement.classList.remove("has-laminar-session");
    }
  } catch {}
  if (window.LAMINAR_UI && typeof window.LAMINAR_UI.applyNavbarProfileChip === "function") {
    window.LAMINAR_UI.applyNavbarProfileChip(profile || null);
  }
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getInitials(name, email) {
  const src = (name || email || "LL").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

function formatJoined(creationTime) {
  if (!creationTime) return "Member since 2026";
  try {
    const d = new Date(creationTime);
    if (isNaN(d.getTime())) return "Member since 2026";
    const fmt = d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    return `Member since ${fmt}`;
  } catch {
    return "Member since 2026";
  }
}

function friendlyAuthError(err) {
  const code = err && err.code ? err.code : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password. Please check your credentials or reset your password.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/weak-password":
      return "Password must be at least 8 characters long.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a minute and try again.";
    case "auth/popup-closed-by-user":
      return "Google sign-in window was closed before completing.";
    case "auth/popup-blocked":
      return "Popup blocked by browser. Redirecting to Google sign-in...";
    case "auth/account-exists-with-different-credential":
      return "This email is already registered with another sign-in method.";
    case "auth/network-request-failed":
      return "Network error while reaching authentication service. Please check your connection.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized for sign-in yet.";
    default:
      return (err && err.message) ? err.message.replace(/^Firebase:\s*/i, "") : "Unable to complete request. Please try again.";
  }
}

function getActionContinueUrl() {
  if (window.location.origin && /^https?:/i.test(window.location.origin)) {
    return window.location.origin + "/account";
  }
  return "https://laminarfx.com/account";
}

function triggerPendingDownload() {
  try {
    const params = new URLSearchParams(window.location.search);
    const dlParam = params.get("download");
    if (dlParam !== "speed" && dlParam !== "speed-macos") return;

    params.delete("download");
    const clean = params.toString();
    const nextUrl = window.location.pathname + (clean ? `?${clean}` : "") + window.location.hash;
    if (history.replaceState) history.replaceState(null, "", nextUrl);

    const isMac = dlParam === "speed-macos";
    const downloads = window.LAMINAR_DATA && window.LAMINAR_DATA.downloads;
    const url = isMac
      ? ((downloads && downloads.speedMacos && downloads.speedMacos.url)
        || "https://github.com/Yozang/laminarfx/releases/download/v5.0.2/Laminar_Speed_v5.0.2_macOS_Universal.dmg")
      : ((downloads && downloads.speed && downloads.speed.url)
        || "https://github.com/Yozang/laminarfx/releases/download/v5.0.2/Laminar_Speed_v5.0.2_Setup.exe");

    const a = document.createElement("a");
    a.href = url;
    a.setAttribute("download", "");
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    uiTrack("download_speed", { source: "post_auth_auto", product: dlParam, os: isMac ? "macos" : "windows" });
    uiToast(isMac ? "Laminar Speed v5.0.2 (macOS) download started" : "Laminar Speed v5.0.2 (Windows) download started");
  } catch {}
}

function initPortal() {
  const authShell = document.querySelector("[data-account-portal]");
  const profileShell = document.querySelector("[data-profile-shell]");
  const profileFooter = document.querySelector("[data-profile-footer]");
  if (!authShell || !profileShell) return;

  const cfg = window.LAMINAR_DATA && window.LAMINAR_DATA.firebase;
  if (!cfg || !cfg.apiKey) return;

  const app = initializeApp(cfg);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });

  // Logged-Out Auth DOM
  const authView = authShell.querySelector("[data-auth-view]");
  const resetView = authShell.querySelector("[data-reset-view]");
  const downloadGateBanner = authShell.querySelector("[data-download-gate-banner]");

  const tabBtns = authShell.querySelectorAll("[data-auth-tab]");
  const nameRow = authShell.querySelector("[data-register-only]");
  const optinRow = authShell.querySelector("[data-register-optin]");
  const forgotRow = authShell.querySelector("[data-forgot-link]");
  const submitBtn = authShell.querySelector("[data-auth-submit]");
  const form = authShell.querySelector("[data-auth-form]");
  const nameInput = authShell.querySelector("#auth-name");
  const emailInput = authShell.querySelector("#auth-email");
  const passInput = authShell.querySelector("#auth-pass");
  const passToggle = authShell.querySelector("[data-pass-toggle]");
  const optinCheckbox = authShell.querySelector("#auth-dispatch-optin");
  const googleBtn = authShell.querySelector("[data-oauth-google]");
  const authAlert = authShell.querySelector("[data-auth-alert]");

  // Reset Password DOM
  const resetForm = authShell.querySelector("[data-reset-form]");
  const resetEmailInput = authShell.querySelector("#reset-email");
  const resetSubmitBtn = authShell.querySelector("[data-reset-submit]");
  const resetBackBtn = authShell.querySelector("[data-reset-back]");
  const resetAlert = authShell.querySelector("[data-reset-alert]");

  // Full-Width Studio Profile DOM
  const avatarEl = profileShell.querySelector("[data-profile-avatar]");
  const vaultNameEl = profileShell.querySelector("[data-vault-name]");
  const vaultEmailEl = profileShell.querySelector("[data-vault-email]");
  const vaultBadgeEl = profileShell.querySelector("[data-vault-badge]");
  const providerChipEl = profileShell.querySelector("[data-profile-provider]");
  const joinedEl = profileShell.querySelector("[data-profile-joined]");
  const statLicensesEl = profileShell.querySelector("[data-stat-licenses]");
  const tabLicenseCountEl = profileShell.querySelector("[data-tab-license-count]");
  const verifyBanner = profileShell.querySelector("[data-verify-banner]");
  const preorderBanner = profileShell.querySelector("[data-preorder-banner]");
  const preorderBannerDesc = profileShell.querySelector("[data-preorder-banner-desc]");
  const preorderPaymentIdEl = profileShell.querySelector("[data-preorder-payment-id]");
  const resendVerifyBtn = profileShell.querySelector("[data-resend-verify]");
  const refreshVerifyBtn = profileShell.querySelector("[data-refresh-verify]");
  const licensesRoot = profileShell.querySelector("[data-vault-licenses]");
  const claimForm = profileShell.querySelector("[data-claim-key-form]");
  const claimInput = profileShell.querySelector("#claim-key-input");
  const claimEmailInput = profileShell.querySelector("#claim-key-email");
  const claimBtn = profileShell.querySelector("[data-claim-key-btn]");
  const claimAlert = profileShell.querySelector("[data-claim-key-alert]");

  const API_BASE = (window.LAMINAR_DATA && window.LAMINAR_DATA.api && window.LAMINAR_DATA.api.baseUrl)
    || "https://api.laminarfx.com";
  const MAX_DEACT_PER_30D = 5;

  // Profile Tabs
  const profileTabBtns = profileShell.querySelectorAll("[data-profile-tab]");
  const profilePanels = profileShell.querySelectorAll("[data-profile-panel]");

  // Settings DOM
  const nameForm = profileShell.querySelector("[data-profile-name-form]");
  const settingsNameInput = profileShell.querySelector("#settings-display-name");
  const saveNameBtn = profileShell.querySelector("[data-save-name-btn]");
  const settingsEmailEl = profileShell.querySelector("[data-settings-email]");
  const settingsProviderEl = profileShell.querySelector("[data-settings-provider]");
  const settingsVerifiedEl = profileShell.querySelector("[data-settings-verified]");
  const settingsResetPassBtn = profileShell.querySelector("[data-settings-reset-pass]");
  const dispatchToggle = profileShell.querySelector("#vault-dispatch-toggle");
  const dispatchHint = profileShell.querySelector("[data-vault-dispatch-hint]");
  const signOutBtns = profileShell.querySelectorAll("[data-sign-out]");

  let mode = "signin";
  let lastVerifySentAt = 0;
  let currentUser = null;
  let pendingRegisterMeta = null;

  function showSurface(which) {
    if (which === "profile") {
      document.documentElement.classList.add("has-laminar-session");
      authShell.style.display = "none";
      profileShell.style.display = "block";
      if (profileFooter) profileFooter.style.display = "block";
      return;
    }
    document.documentElement.classList.remove("has-laminar-session");
    profileShell.style.display = "none";
    if (profileFooter) profileFooter.style.display = "none";
    authShell.style.display = "";
    if (authView) authView.style.display = which === "auth" ? "block" : "none";
    if (resetView) resetView.style.display = which === "reset" ? "block" : "none";
  }

  function switchProfileTab(tabId) {
    profileTabBtns.forEach((btn) => {
      const active = btn.dataset.profileTab === tabId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    profilePanels.forEach((panel) => {
      panel.classList.toggle("is-active", panel.dataset.profilePanel === tabId);
    });
  }

  function setAlert(el, type, text) {
    if (!el) return;
    if (!text) {
      el.hidden = true;
      el.className = "auth-alert";
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.className = `auth-alert auth-alert--${type}`;
    el.textContent = text;
  }

  function setBtnBusy(btn, busy, busyLabel) {
    if (!btn) return;
    if (busy) {
      if (!btn.dataset.origLabel) btn.dataset.origLabel = btn.textContent;
      btn.disabled = true;
      if (busyLabel) btn.textContent = busyLabel;
    } else {
      btn.disabled = false;
      if (btn.dataset.origLabel) btn.textContent = btn.dataset.origLabel;
    }
  }

  function setMode(nextMode) {
    mode = nextMode;
    tabBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.authTab === mode));
    if (nameRow) nameRow.style.display = mode === "register" ? "flex" : "none";
    if (optinRow) optinRow.style.display = mode === "register" ? "flex" : "none";
    if (forgotRow) forgotRow.style.display = mode === "signin" ? "inline" : "none";
    if (passInput) {
      passInput.autocomplete = mode === "register" ? "new-password" : "current-password";
      passInput.placeholder = mode === "register" ? "Minimum 8 characters" : "Enter your password";
    }
    if (submitBtn) {
      const label = mode === "register" ? "Create Laminar ID" : "Sign In to Vault";
      submitBtn.dataset.origLabel = label;
      submitBtn.textContent = label;
    }
    setAlert(authAlert, "", "");
  }

  function renderAvatar(el, name, email, photoUrl) {
    if (!el) return;
    const initials = getInitials(name, email);
    el.innerHTML = "";
    if (photoUrl && /^https:\/\//i.test(photoUrl)) {
      const img = document.createElement("img");
      img.src = photoUrl;
      img.alt = name || "Profile avatar";
      img.referrerPolicy = "no-referrer";
      img.onerror = () => { el.textContent = initials; };
      el.appendChild(img);
    } else {
      el.textContent = initials;
    }
  }

  async function syncUserProfile(user, extra = {}) {
    try {
      const ref = doc(db, "users", user.uid);
      const snap = await getDoc(ref);
      const email = (user.email || "").toLowerCase();
      const providerId = (user.providerData && user.providerData[0] && user.providerData[0].providerId) || "password";
      const fallbackName = extra.displayName || user.displayName || (email ? email.split("@")[0] : "Laminar Artist");

      if (!snap.exists()) {
        const dispatchOptIn = extra.dispatchOptIn !== undefined
          ? Boolean(extra.dispatchOptIn)
          : Boolean(localStorage.getItem(DISPATCH_KEY) === email);
        const payload = {
          displayName: fallbackName.slice(0, 120),
          email,
          dispatchOptIn,
          provider: providerId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        await setDoc(ref, payload);
        return payload;
      }

      const existing = snap.data() || {};
      const nextProfile = {
        displayName: (existing.displayName || fallbackName).slice(0, 120),
        email,
        dispatchOptIn: extra.dispatchOptIn !== undefined ? Boolean(extra.dispatchOptIn) : Boolean(existing.dispatchOptIn),
        provider: providerId,
        updatedAt: serverTimestamp()
      };
      await setDoc(ref, nextProfile, { merge: true });
      return { ...existing, ...nextProfile };
    } catch {
      return {
        displayName: user.displayName || (user.email ? user.email.split("@")[0] : "Laminar Artist"),
        email: user.email || "",
        dispatchOptIn: Boolean(localStorage.getItem(DISPATCH_KEY))
      };
    }
  }

  function readPreorderReceipt() {
    try {
      const raw = localStorage.getItem(PREORDER_RECEIPT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function capturePreorderReturnFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const isSuccess = params.get("purchase") === "success" || params.get("preorder") === "success";
      const requestedTab = params.get("tab") || "";
      if (requestedTab === "licenses" || requestedTab === "settings" || requestedTab === "instruments") {
        switchProfileTab(requestedTab);
      }
      if (!isSuccess) return null;
      const status = (params.get("status") || "succeeded").toLowerCase();
      if (status === "failed" || status === "cancelled" || status === "canceled") return null;
      const paymentId = (params.get("payment_id") || params.get("order_id") || "").trim().slice(0, 80);
      let email = (params.get("email") || "").trim().toLowerCase();
      if (!email) {
        try {
          const pending = JSON.parse(sessionStorage.getItem("laminar-pending-purchase") || sessionStorage.getItem("laminar-pending-preorder") || "null");
          if (pending && pending.email) email = String(pending.email).trim().toLowerCase();
        } catch {}
      }
      const receipt = {
        productId: "glaze",
        productName: "Laminar Glaze v1.0.2",
        paymentId,
        email,
        status: "active",
        ts: Date.now()
      };
      ["purchase", "preorder", "payment_id", "order_id", "status", "email", "tab"].forEach((k) => params.delete(k));
      const rest = params.toString();
      const nextUrl = window.location.pathname + (rest ? `?${rest}` : "") + window.location.hash;
      if (history.replaceState) history.replaceState(null, "", nextUrl);
      return receipt;
    } catch {
      return null;
    }
  }

  function formatSeatDate(tsSec) {
    const n = Number(tsSec);
    if (!Number.isFinite(n) || n <= 0) return "";
    try {
      return new Date(n * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    } catch {
      return "";
    }
  }

  function countRemainingTransfers(lic) {
    const cutoff = Math.floor(Date.now() / 1000) - 30 * 24 * 3600;
    const raw = Array.isArray(lic.deactivateLog)
      ? lic.deactivateLog
      : (Array.isArray(lic.deactHistory) ? lic.deactHistory : []);
    const recent = raw.map(Number).filter((t) => Number.isFinite(t) && t >= cutoff);
    return Math.max(0, MAX_DEACT_PER_30D - recent.length);
  }

  function renderLicenses(items, userEmail, emailVerified) {
    const list = Array.isArray(items) ? items.slice() : [];
    const count = list.length;
    if (statLicensesEl) statLicensesEl.textContent = String(count);
    if (tabLicenseCountEl) tabLicenseCountEl.textContent = String(count);

    if (!licensesRoot) return;
    if (count === 0) {
      const verifyHint = !emailVerified
        ? `<p style="margin:10px 0 0;font-size:12.5px;color:var(--ink-2);">Purchased as a guest with this email? <strong>Verify your email above</strong> to auto-load your key, or paste your <code>LMNR-...</code> code in <strong>Link Existing License Key</strong> below.</p>`
        : "";
      licensesRoot.innerHTML = `
        <div class="vault-card vault-card--muted" style="margin-bottom:0;">
          <div class="vault-section-head">
            <span class="eyebrow"><span class="eyebrow-bar"></span>PAID LICENSES</span>
            <span class="pill-status pill-status--muted">0 Active</span>
          </div>
          <p class="vault-empty-title">No paid licenses on this account yet</p>
          <p class="vault-empty-desc">
            Your Laminar ID is ready. Purchased Laminar Glaze v1.0.2 licenses sync here immediately after checkout, or link an existing <code>LMNR-...</code> code below.
          </p>
          ${verifyHint}
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;">
            <a class="btn btn--accent btn--sm" href="/pricing">Buy Glaze v1.0.2 — $29</a>
            <a class="btn btn--secondary btn--sm" href="/glaze#download">Download Free Trial</a>
          </div>
        </div>
      `;
      return;
    }

    licensesRoot.innerHTML = list.map((lic) => {
      const rawPid = String(lic.productId || lic.product || "suite").toLowerCase();
      const pid = rawPid.includes("glaze") ? "glaze"
        : rawPid.includes("speed") ? "speed"
        : rawPid.includes("depth") ? "depth"
        : "suite";
      const meta = PRODUCT_META[pid] || PRODUCT_META.suite;
      const title = escapeHtml(lic.productName || meta.name);
      const plan = escapeHtml(lic.plan || "Perpetual v1.x");
      const status = String(lic.status || "active").toLowerCase();
      const isActive = status === "active";
      const isRevoked = status === "revoked";
      const key = String(lic.licenseKey || "");
      const keyId = String(lic.keyId || "");
      const maskedKey = !key && lic.keyLast4 ? `LMNR-••••-••••-••••-${String(lic.keyLast4).toUpperCase()}` : "";
      const maxMachines = Number(lic.maxSeats || lic.maxMachines || 2);
      const seatsArr = Array.isArray(lic.seats) ? lic.seats : (Array.isArray(lic.machines) ? lic.machines : []);
      const remainingTransfers = countRemainingTransfers(lic);

      const badgeLabel = isActive ? "Active" : (isRevoked ? "Revoked" : escapeHtml(status));
      const badgeStyle = isActive
        ? `background:${meta.soft};color:${meta.accent};border-color:${meta.border};`
        : `background:var(--bg-subtle);color:var(--ink-3);border-color:var(--line-strong);`;

      const seatsListHtml = seatsArr.length > 0
        ? `<div class="vault-machines">
             <div class="vault-machines__top">
               <span class="vault-machines__label">Activated Workstations (${seatsArr.length} / ${maxMachines})</span>
               <span class="mono vault-transfers-pill">${remainingTransfers} / ${MAX_DEACT_PER_30D} transfers left (30d)</span>
             </div>
             <ul class="vault-seat-list">
               ${seatsArr.map((m, i) => {
                 const isObj = m && typeof m === "object";
                 const label = escapeHtml(isObj ? (m.pcLabel || m.name || `Workstation ${i + 1}`) : String(m));
                 const hwid = isObj ? String(m.hwidHash || "") : "";
                 const actDate = isObj ? formatSeatDate(m.activatedAt) : "";
                 const lastSeen = isObj ? formatSeatDate(m.lastSeenAt) : "";
                 const dateLine = actDate
                   ? `Activated ${actDate}${lastSeen && lastSeen !== actDate ? ` · Last check ${lastSeen}` : ""}`
                   : "Activated workstation";
                 const canUnlink = isActive && Boolean(keyId && hwid);
                 return `
                   <li class="vault-seat-row">
                     <div class="vault-seat-row__info">
                       <strong>${label}</strong>
                       <span class="mono">${escapeHtml(dateLine)}</span>
                     </div>
                     ${canUnlink ? `
                       <button
                         class="btn btn--secondary btn--sm vault-seat-unlink"
                         type="button"
                         data-unlink-seat
                         data-key-id="${escapeHtml(keyId)}"
                         data-hwid="${escapeHtml(hwid)}"
                         data-pc-label="${label}"
                         data-remaining="${remainingTransfers}"
                         ${remainingTransfers <= 0 ? "disabled" : ""}
                       >Unlink PC</button>` : ""}
                   </li>`;
               }).join("")}
             </ul>
           </div>`
        : `<div class="vault-machines">
             <div class="vault-machines__top">
               <span class="vault-machines__label">Workstation Activations: 0 / ${maxMachines} used · Ready for activation inside After Effects</span>
               <span class="mono vault-transfers-pill">${remainingTransfers} / ${MAX_DEACT_PER_30D} transfers left (30d)</span>
             </div>
           </div>`;

      return `
        <div class="vault-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;">
            <div style="display:flex;align-items:center;gap:12px;min-width:0;">
              <div class="plugin-medallion" style="width:44px;height:44px;flex-shrink:0;"><img src="${escapeHtml(meta.logo)}" alt="${title}" /></div>
              <div style="min-width:0;">
                <strong>${title}</strong>
                <div class="mono" style="font-size:11px;color:var(--ink-3);text-transform:uppercase;">${plan} · ${maxMachines} PCs</div>
              </div>
            </div>
            <span class="pill-status" style="${badgeStyle}">${badgeLabel}</span>
          </div>
          ${key ? `
            <div class="checksum-inline" style="margin:0 0 12px;">
              <span class="checksum-inline__label">LICENSE KEY</span>
              <code class="checksum-inline__hash" title="${escapeHtml(key)}">${escapeHtml(key)}</code>
              <button class="checksum-inline__copy" type="button" data-copy-dynamic="${escapeHtml(key)}">Copy</button>
            </div>` : (maskedKey ? `
            <div class="checksum-inline" style="margin:0 0 12px;">
              <span class="checksum-inline__label">LICENSE KEY</span>
              <code class="checksum-inline__hash">${escapeHtml(maskedKey)}</code>
            </div>` : "")}
          ${seatsListHtml}
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
            <a class="btn btn--secondary btn--sm" href="/glaze#download">Download Laminar Glaze v1.0.2</a>
          </div>
        </div>
      `;
    }).join("");

    licensesRoot.querySelectorAll("[data-copy-dynamic]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const val = btn.dataset.copyDynamic;
        if (!val) return;
        try {
          await navigator.clipboard.writeText(val);
          const orig = btn.textContent;
          btn.textContent = "Copied";
          uiToast("License key copied to clipboard");
          setTimeout(() => { btn.textContent = orig; }, 1600);
        } catch {
          uiToast("Copy blocked by browser");
        }
      });
    });

    licensesRoot.querySelectorAll("[data-unlink-seat]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!currentUser) return;
        const keyId = btn.dataset.keyId;
        const hwid = btn.dataset.hwid;
        const pcLabel = btn.dataset.pcLabel || "this workstation";
        const rem = Number(btn.dataset.remaining || 0);
        if (!keyId || !hwid) return;

        const confirmed = window.confirm(
          `Unlink "${pcLabel}" from this license?\n\nThis frees 1 workstation seat immediately and uses 1 of your ${rem} remaining self-service transfers (5 allowed per 30 days).`
        );
        if (!confirmed) return;

        setBtnBusy(btn, true, "Unlinking...");
        try {
          const idToken = await currentUser.getIdToken();
          const resp = await fetch(`${API_BASE}/v1/account/unlink-seat`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${idToken}`
            },
            body: JSON.stringify({ keyId, hwid })
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok || !data.ok) {
            uiToast(data.error || "Could not unlink workstation — try again");
            setBtnBusy(btn, false);
            return;
          }
          uiTrack("license_unlink_seat", { keyId });
          uiToast(`Unlinked ${pcLabel} (${data.remainingDeactivations}/${data.maxDeactivations} transfers left)`);
          await loadUserLicenses(currentUser);
        } catch {
          uiToast("Network error contacting license server. Please try again.");
          setBtnBusy(btn, false);
        }
      });
    });
  }

  async function loadUserLicenses(user, opts = {}) {
    if (!licensesRoot) return 0;
    const isSilentRetry = Boolean(opts.silent);
    if (!isSilentRetry) {
      licensesRoot.innerHTML = `
        <div class="vault-card vault-card--muted" style="margin-bottom:0;">
          <div class="mono" style="font-size:11.5px;color:var(--ink-3);">${opts.awaitingSync ? "Syncing your new license from Dodo Payments..." : "Checking encrypted license vault..."}</div>
        </div>
      `;
    }

    const found = new Map();
    const colRef = collection(db, "licenses");

    try {
      const qUid = query(colRef, where("ownerUid", "==", user.uid));
      const snapUid = await getDocs(qUid);
      snapUid.forEach((d) => found.set(d.id, { id: d.id, ...d.data() }));
    } catch {}

    if (user.emailVerified && user.email) {
      const emailLower = user.email.toLowerCase();
      try {
        const qEmail = query(colRef, where("ownerEmail", "==", emailLower));
        const snapEmail = await getDocs(qEmail);
        snapEmail.forEach((d) => found.set(d.id, { id: d.id, ...d.data() }));
      } catch {}
      try {
        const qCheckout = query(colRef, where("checkoutEmail", "==", emailLower));
        const snapCheckout = await getDocs(qCheckout);
        snapCheckout.forEach((d) => found.set(d.id, { id: d.id, ...d.data() }));
      } catch {}
    }

    if (found.size === 0 && opts.awaitingSync && (opts.retriesLeft || 0) > 0) {
      setTimeout(() => {
        if (currentUser && currentUser.uid === user.uid) {
          loadUserLicenses(user, { awaitingSync: true, retriesLeft: opts.retriesLeft - 1, silent: true });
        }
      }, 2800);
      return 0;
    }

    renderLicenses(Array.from(found.values()), user.email || "", Boolean(user.emailVerified));
    return found.size;
  }

  let freshPreorderReceipt = null;

  async function renderProfile(user) {
    currentUser = user;
    const extra = pendingRegisterMeta || {};
    pendingRegisterMeta = null;

    const email = user.email || "";
    const cachedUi = getCachedProfileUi();
    const cachedName = (cachedUi && cachedUi.email && cachedUi.email.toLowerCase() === email.toLowerCase() && cachedUi.name)
      ? cachedUi.name
      : "";
    const initialName = extra.displayName || user.displayName || cachedName || (email ? email.split("@")[0] : "Laminar Artist");
    const providerId = (user.providerData && user.providerData[0] && user.providerData[0].providerId) || "password";
    const isGoogle = providerId === "google.com";
    const providerShort = isGoogle ? "Google" : "Email ID";
    const providerLabel = isGoogle ? "Google Account" : "Email & Password";
    const joinedText = formatJoined(user.metadata && user.metadata.creationTime);
    const verified = Boolean(user.emailVerified);

    uiSyncNavbar({ uid: user.uid, name: initialName, email, photo: user.photoURL || "", provider: providerShort, joined: joinedText, verified });
    renderAvatar(avatarEl, initialName, email, user.photoURL || "");

    if (vaultNameEl) vaultNameEl.textContent = initialName;
    if (vaultEmailEl) vaultEmailEl.textContent = email;
    if (providerChipEl) providerChipEl.textContent = providerShort;
    if (joinedEl) joinedEl.textContent = joinedText;

    if (vaultBadgeEl) {
      vaultBadgeEl.className = verified ? "vault-badge vault-badge--verified" : "vault-badge vault-badge--pending";
      vaultBadgeEl.textContent = verified ? "Verified ID" : "Verify Email";
    }
    if (verifyBanner) verifyBanner.hidden = verified;

    // Settings fields
    if (settingsNameInput) settingsNameInput.value = initialName;
    if (settingsEmailEl) settingsEmailEl.textContent = email;
    if (settingsProviderEl) settingsProviderEl.textContent = providerLabel;
    if (settingsVerifiedEl) settingsVerifiedEl.textContent = verified ? "Verified" : "Pending Email Verification";
    if (settingsResetPassBtn) settingsResetPassBtn.style.display = isGoogle ? "none" : "inline-flex";

    showSurface("profile");

    // Auto-start Laminar Speed download if user came from Download gate
    triggerPendingDownload();

    const profile = await syncUserProfile(user, extra);
    const resolvedName = profile.displayName || initialName;
    if (resolvedName && user.displayName !== resolvedName) {
      updateProfile(user, { displayName: resolvedName }).catch(() => {});
    }
    if (vaultNameEl) vaultNameEl.textContent = resolvedName;
    if (settingsNameInput) settingsNameInput.value = resolvedName;
    renderAvatar(avatarEl, resolvedName, email, user.photoURL || "");
    uiSyncNavbar({ uid: user.uid, name: resolvedName, email, photo: user.photoURL || "", provider: providerShort, joined: joinedText, verified });

    const justPurchased = Boolean(freshPreorderReceipt);
    if (freshPreorderReceipt && preorderBanner) {
      preorderBanner.hidden = false;
      if (preorderPaymentIdEl && freshPreorderReceipt.paymentId) {
        preorderPaymentIdEl.textContent = `Order ${freshPreorderReceipt.paymentId}`;
        preorderPaymentIdEl.hidden = false;
      }
      switchProfileTab("licenses");
      uiToast("Laminar Glaze v1.0.2 purchase confirmed!");
      freshPreorderReceipt = null;
    }

    if (dispatchToggle) dispatchToggle.checked = Boolean(profile.dispatchOptIn);
    if (dispatchHint) {
      dispatchHint.textContent = profile.dispatchOptIn
        ? "Subscribed to release dispatches for Glaze, Depth, and updates."
        : "Notify me when Glaze, Depth, or major updates launch.";
    }

    await loadUserLicenses(user, { awaitingSync: justPurchased, retriesLeft: justPurchased ? 3 : 0 });
  }

  // Event Listeners — Logged-out Auth Tabs
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.authTab));
  });

  // Profile Dashboard Tabs
  profileTabBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchProfileTab(btn.dataset.profileTab));
  });

  // Password Show/Hide
  if (passToggle && passInput) {
    passToggle.addEventListener("click", () => {
      const showing = passInput.type === "text";
      passInput.type = showing ? "password" : "text";
      passToggle.textContent = showing ? "Show" : "Hide";
    });
  }

  // Forgot Password Switcher
  if (forgotRow) {
    forgotRow.addEventListener("click", (e) => {
      e.preventDefault();
      if (resetEmailInput && emailInput && emailInput.value.trim()) {
        resetEmailInput.value = emailInput.value.trim();
      }
      setAlert(resetAlert, "", "");
      showSurface("reset");
      if (resetEmailInput) resetEmailInput.focus();
    });
  }

  if (resetBackBtn) {
    resetBackBtn.addEventListener("click", () => {
      setAlert(authAlert, "", "");
      showSurface("auth");
    });
  }

  if (resetForm) {
    resetForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = resetEmailInput ? resetEmailInput.value.trim() : "";
      if (!email) {
        setAlert(resetAlert, "error", "Please enter your account email address.");
        return;
      }
      setAlert(resetAlert, "", "");
      setBtnBusy(resetSubmitBtn, true, "Sending Link...");
      try {
        await sendPasswordResetEmail(auth, email, { url: getActionContinueUrl() });
        setAlert(resetAlert, "success", `Reset link sent to ${email}. Check your inbox and spam folder.`);
        uiToast("Password reset link sent");
      } catch (err) {
        setAlert(resetAlert, "error", friendlyAuthError(err));
      } finally {
        setBtnBusy(resetSubmitBtn, false);
      }
    });
  }

  // Email/Password Sign In & Create Account
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = emailInput ? emailInput.value.trim() : "";
      const password = passInput ? passInput.value : "";
      const displayName = nameInput ? nameInput.value.trim() : "";
      const optedIn = Boolean(optinCheckbox && optinCheckbox.checked);

      setAlert(authAlert, "", "");

      if (!email || !password) {
        setAlert(authAlert, "error", "Please enter both your email and password.");
        return;
      }

      if (mode === "register" && password.length < 8) {
        setAlert(authAlert, "error", "Please choose a password with at least 8 characters.");
        if (passInput) passInput.focus();
        return;
      }

      setBtnBusy(submitBtn, true, mode === "register" ? "Creating Account..." : "Signing In...");

      try {
        if (mode === "register") {
          pendingRegisterMeta = { displayName, dispatchOptIn: optedIn };
          const cred = await createUserWithEmailAndPassword(auth, email, password);
          if (displayName) {
            try { await updateProfile(cred.user, { displayName }); } catch {}
          }
          try {
            await sendEmailVerification(cred.user, { url: getActionContinueUrl() });
            lastVerifySentAt = Date.now();
          } catch {}
          if (optedIn) {
            try { localStorage.setItem(DISPATCH_KEY, email.toLowerCase()); } catch {}
            uiSubscribeNewsletter(email, { silent: true });
          }
          uiTrack("signup_complete", { method: "email" });
          uiToast("Account created — check your email to verify");
        } else {
          await signInWithEmailAndPassword(auth, email, password);
          uiTrack("login_complete", { method: "email" });
          uiToast("Welcome back to Laminar ID");
        }
      } catch (err) {
        pendingRegisterMeta = null;
        setAlert(authAlert, "error", friendlyAuthError(err));
      } finally {
        setBtnBusy(submitBtn, false);
      }
    });
  }

  // Google Sign-In
  if (googleBtn) {
    googleBtn.addEventListener("click", async () => {
      setAlert(authAlert, "", "");
      googleBtn.disabled = true;
      const span = googleBtn.querySelector("span");
      const origText = span ? span.textContent : "Continue with Google";
      if (span) span.textContent = "Connecting to Google...";

      try {
        const cred = await signInWithPopup(auth, googleProvider);
        const info = getAdditionalUserInfo(cred);
        uiTrack(info && info.isNewUser ? "signup_complete" : "login_complete", { method: "google" });
        uiToast("Signed in with Google");
      } catch (err) {
        if (err && (err.code === "auth/popup-blocked" || err.code === "auth/cancelled-popup-request")) {
          setAlert(authAlert, "info", "Redirecting to Google sign-in...");
          try {
            await signInWithRedirect(auth, googleProvider);
            return;
          } catch (redirErr) {
            setAlert(authAlert, "error", friendlyAuthError(redirErr));
          }
        } else if (err && err.code !== "auth/popup-closed-by-user") {
          setAlert(authAlert, "error", friendlyAuthError(err));
        }
      } finally {
        googleBtn.disabled = false;
        if (span) span.textContent = origText;
      }
    });
  }

  // Settings: Save Display / Studio Name
  if (nameForm && settingsNameInput) {
    nameForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentUser) return;
      const nextName = settingsNameInput.value.trim().slice(0, 120);
      if (!nextName) {
        uiToast("Please enter a name");
        return;
      }
      setBtnBusy(saveNameBtn, true, "Saving...");
      try {
        await updateProfile(currentUser, { displayName: nextName });
        await setDoc(doc(db, "users", currentUser.uid), {
          displayName: nextName,
          updatedAt: serverTimestamp()
        }, { merge: true });
        if (vaultNameEl) vaultNameEl.textContent = nextName;
        renderAvatar(avatarEl, nextName, currentUser.email || "", currentUser.photoURL || "");
        const providerShort = providerChipEl ? providerChipEl.textContent : "";
        const joinedText = joinedEl ? joinedEl.textContent : "";
        uiSyncNavbar({ uid: currentUser.uid, name: nextName, email: currentUser.email || "", photo: currentUser.photoURL || "", provider: providerShort, joined: joinedText, verified: Boolean(currentUser.emailVerified) });
        uiToast("Studio name updated");
      } catch {
        uiToast("Could not update name — try again");
      } finally {
        setBtnBusy(saveNameBtn, false);
      }
    });
  }

  // Settings: Password Reset for Email/Password accounts
  if (settingsResetPassBtn) {
    settingsResetPassBtn.addEventListener("click", async () => {
      if (!currentUser || !currentUser.email) return;
      setBtnBusy(settingsResetPassBtn, true, "Sending...");
      try {
        await sendPasswordResetEmail(auth, currentUser.email, { url: getActionContinueUrl() });
        uiToast(`Reset link sent to ${currentUser.email}`);
      } catch (err) {
        uiToast(friendlyAuthError(err));
      } finally {
        setBtnBusy(settingsResetPassBtn, false);
      }
    });
  }

  // Verification Banner Actions
  if (resendVerifyBtn) {
    resendVerifyBtn.addEventListener("click", async () => {
      if (!currentUser) return;
      const waitLeft = Math.ceil((60000 - (Date.now() - lastVerifySentAt)) / 1000);
      if (waitLeft > 0) {
        uiToast(`Please wait ${waitLeft}s before requesting another link`);
        return;
      }
      setBtnBusy(resendVerifyBtn, true, "Sending...");
      try {
        await sendEmailVerification(currentUser, { url: getActionContinueUrl() });
        lastVerifySentAt = Date.now();
        uiToast("Verification email sent — check inbox & spam");
      } catch (err) {
        uiToast(friendlyAuthError(err));
      } finally {
        setBtnBusy(resendVerifyBtn, false);
      }
    });
  }

  if (refreshVerifyBtn) {
    refreshVerifyBtn.addEventListener("click", async () => {
      if (!currentUser) return;
      setBtnBusy(refreshVerifyBtn, true, "Checking...");
      try {
        await currentUser.reload();
        if (auth.currentUser && auth.currentUser.emailVerified) {
          uiToast("Email verified — welcome to Laminar ID");
          await renderProfile(auth.currentUser);
        } else {
          uiToast("Not verified yet — click the link in your email first");
        }
      } catch {
        uiToast("Could not refresh status — try again");
      } finally {
        setBtnBusy(refreshVerifyBtn, false);
      }
    });
  }

  // Release Dispatch Toggle
  if (dispatchToggle) {
    dispatchToggle.addEventListener("change", async () => {
      if (!currentUser) return;
      const enabled = dispatchToggle.checked;
      const email = (currentUser.email || "").toLowerCase();

      try {
        await setDoc(doc(db, "users", currentUser.uid), {
          dispatchOptIn: enabled,
          updatedAt: serverTimestamp()
        }, { merge: true });
      } catch {}

      if (enabled && email) {
        try { localStorage.setItem(DISPATCH_KEY, email); } catch {}
        if (dispatchHint) dispatchHint.textContent = "Subscribed to release dispatches for Glaze, Depth, and updates.";
        uiSubscribeNewsletter(email, { silent: true });
        uiToast("Release Dispatch enabled");
      } else {
        try { localStorage.removeItem(DISPATCH_KEY); } catch {}
        if (dispatchHint) dispatchHint.textContent = "Notify me when Glaze, Depth, or major updates launch.";
        uiToast("Release Dispatch preference updated");
      }
    });
  }

  // Link Existing License Key (LMNR-...) for guest or different-email buyers
  if (claimForm && claimInput) {
    claimInput.addEventListener("input", () => {
      claimInput.value = claimInput.value.toUpperCase().replace(/[^A-Z0-9-]/g, "");
    });
    claimForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentUser) return;
      const key = claimInput.value.trim().toUpperCase();
      const purchaseEmail = claimEmailInput ? claimEmailInput.value.trim().toLowerCase() : "";
      setAlert(claimAlert, "", "");
      if (!/^LMNR-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key)) {
        setAlert(claimAlert, "error", "Enter a valid LMNR-XXXX-XXXX-XXXX-XXXX license key from your email.");
        return;
      }
      setBtnBusy(claimBtn, true, "Linking...");
      try {
        const idToken = await currentUser.getIdToken();
        const resp = await fetch(`${API_BASE}/v1/account/claim-key`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`
          },
          body: JSON.stringify({ key, purchaseEmail })
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !data.ok) {
          setAlert(claimAlert, "error", data.error || "Could not link key. Please double-check the code.");
          if (data.code === "email_mismatch" && claimEmailInput) claimEmailInput.focus();
          return;
        }
        claimInput.value = "";
        if (claimEmailInput) claimEmailInput.value = "";
        setAlert(
          claimAlert,
          "success",
          data.alreadyLinked
            ? "This license key is already linked to your Laminar ID."
            : "License key linked to your Laminar ID Vault!"
        );
        uiTrack("license_claim_key", { already_linked: Boolean(data.alreadyLinked) });
        uiToast("License key synced to Vault");
        await loadUserLicenses(currentUser);
      } catch {
        setAlert(claimAlert, "error", "Network error reaching license server. Please try again.");
      } finally {
        setBtnBusy(claimBtn, false);
      }
    });
  }

  // Sign Out
  signOutBtns.forEach((btn) => {
    btn.addEventListener("click", async () => {
      setBtnBusy(btn, true, "Signing Out...");
      try {
        await signOut(auth);
        uiSyncNavbar(null);
        if (passInput) passInput.value = "";
        switchProfileTab("instruments");
        uiToast("Signed out of Laminar ID");
      } catch {
        uiToast("Sign out failed — please try again");
      } finally {
        setBtnBusy(btn, false);
      }
    });
  });

  // Handle pending mobile OAuth redirect
  getRedirectResult(auth).then((cred) => {
    if (cred) {
      const info = getAdditionalUserInfo(cred);
      uiTrack(info && info.isNewUser ? "signup_complete" : "login_complete", { method: "google_redirect" });
    }
  }).catch((err) => {
    if (err) setAlert(authAlert, "error", friendlyAuthError(err));
  });

  // Initialize tabs cleanly without flashing a spinner
  setMode("signin");
  switchProfileTab("instruments");

  // Capture Dodo Payments Pre-Order return (?preorder=success&payment_id=...)
  freshPreorderReceipt = capturePreorderReturnFromUrl();

  // Show download gate banner or pre-order sign-in guidance if logged out
  try {
    const params = new URLSearchParams(window.location.search);
    const dlParam = params.get("download");
    if (downloadGateBanner && (dlParam === "speed" || dlParam === "speed-macos")) {
      downloadGateBanner.hidden = false;
      const titleEl = downloadGateBanner.querySelector(".download-gate-banner__title");
      if (titleEl && dlParam === "speed-macos") {
        titleEl.textContent = "Sign in to download Laminar Speed v5.0.2 for macOS (Free)";
      }
    }
    if (freshPreorderReceipt) {
      if (freshPreorderReceipt.email && emailInput && !emailInput.value) {
        emailInput.value = freshPreorderReceipt.email;
      }
      const orderTag = freshPreorderReceipt.paymentId ? ` (${freshPreorderReceipt.paymentId})` : "";
      setAlert(
        authAlert,
        "success",
        `Purchase Confirmed${orderTag}! Your license key was sent to your email. Sign in or create your Laminar ID below to view your key and manage workstation seats online.`
      );
    }
  } catch {}

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      await renderProfile(user);
    } else {
      currentUser = null;
      uiSyncNavbar(null);
      showSurface("auth");
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initPortal);
} else {
  initPortal();
}
