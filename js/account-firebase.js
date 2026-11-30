/* ==========================================================================
   LAMINAR LABS — Production Laminar ID (Firebase Auth + Firestore License Vault)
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
const DISPATCH_KEY = "laminar-dispatch-email";

const PRODUCT_META = {
  speed: { name: "Laminar Speed", logo: "assets/logos/laminar-speed.jpg", accent: "var(--c-speed)", soft: "var(--c-speed-soft)", border: "var(--c-speed-border)" },
  glaze: { name: "Laminar Glaze", logo: "assets/logos/laminar-glaze.jpg", accent: "var(--c-glaze)", soft: "var(--c-glaze-soft)", border: "var(--c-glaze-border)" },
  restyle: { name: "Laminar Restyle", logo: "assets/logos/laminar-restyle.jpg", accent: "var(--c-restyle)", soft: "var(--c-restyle-soft)", border: "var(--c-restyle-border)" },
  depth: { name: "Laminar Depth", logo: "assets/logos/laminar-depth.jpg", accent: "var(--c-depth)", soft: "var(--c-depth-soft)", border: "var(--c-depth-border)" },
  suite: { name: "Laminar Full Suite", logo: "assets/logos/laminar-brand.jpg", accent: "var(--accent)", soft: "var(--accent-soft)", border: "var(--accent-border)" }
};

function uiToast(msg) {
  if (window.LAMINAR_UI && typeof window.LAMINAR_UI.showToast === "function") {
    window.LAMINAR_UI.showToast(msg);
  }
}

async function uiSubscribeNewsletter(email, opts) {
  if (window.LAMINAR_UI && typeof window.LAMINAR_UI.subscribeToNewsletter === "function") {
    return window.LAMINAR_UI.subscribeToNewsletter(email, opts);
  }
  return { ok: false };
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
    return window.location.origin + "/account.html";
  }
  return "https://laminarfx.com/account.html";
}

function initPortal() {
  const root = document.querySelector("[data-account-portal]");
  if (!root) return;

  const cfg = window.LAMINAR_DATA && window.LAMINAR_DATA.firebase;
  if (!cfg || !cfg.apiKey) return;

  const app = initializeApp(cfg);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });

  // DOM References
  const loadingView = root.querySelector("[data-auth-loading]");
  const authView = root.querySelector("[data-auth-view]");
  const resetView = root.querySelector("[data-reset-view]");
  const vaultView = root.querySelector("[data-vault-view]");

  const tabBtns = root.querySelectorAll("[data-auth-tab]");
  const nameRow = root.querySelector("[data-register-only]");
  const optinRow = root.querySelector("[data-register-optin]");
  const forgotRow = root.querySelector("[data-forgot-link]");
  const submitBtn = root.querySelector("[data-auth-submit]");
  const form = root.querySelector("[data-auth-form]");
  const nameInput = root.querySelector("#auth-name");
  const emailInput = root.querySelector("#auth-email");
  const passInput = root.querySelector("#auth-pass");
  const passToggle = root.querySelector("[data-pass-toggle]");
  const optinCheckbox = root.querySelector("#auth-dispatch-optin");
  const googleBtn = root.querySelector("[data-oauth-google]");
  const authAlert = root.querySelector("[data-auth-alert]");

  // Reset Password DOM
  const resetForm = root.querySelector("[data-reset-form]");
  const resetEmailInput = root.querySelector("#reset-email");
  const resetSubmitBtn = root.querySelector("[data-reset-submit]");
  const resetBackBtn = root.querySelector("[data-reset-back]");
  const resetAlert = root.querySelector("[data-reset-alert]");

  // Vault DOM
  const vaultNameEl = root.querySelector("[data-vault-name]");
  const vaultEmailEl = root.querySelector("[data-vault-email]");
  const vaultBadgeEl = root.querySelector("[data-vault-badge]");
  const verifyBanner = root.querySelector("[data-verify-banner]");
  const resendVerifyBtn = root.querySelector("[data-resend-verify]");
  const refreshVerifyBtn = root.querySelector("[data-refresh-verify]");
  const licensesRoot = root.querySelector("[data-vault-licenses]");
  const dispatchToggle = root.querySelector("#vault-dispatch-toggle");
  const dispatchHint = root.querySelector("[data-vault-dispatch-hint]");
  const signOutBtn = root.querySelector("[data-sign-out]");

  let mode = "signin";
  let lastVerifySentAt = 0;
  let currentUser = null;
  let pendingRegisterMeta = null;

  function showView(which) {
    if (loadingView) loadingView.style.display = which === "loading" ? "flex" : "none";
    if (authView) authView.style.display = which === "auth" ? "block" : "none";
    if (resetView) resetView.style.display = which === "reset" ? "block" : "none";
    if (vaultView) vaultView.style.display = which === "vault" ? "block" : "none";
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

  function renderLicenses(items) {
    if (!licensesRoot) return;
    if (!items || items.length === 0) {
      licensesRoot.innerHTML = `
        <div class="vault-card vault-card--muted">
          <div class="vault-section-head">
            <span class="eyebrow"><span class="eyebrow-bar"></span>PAID LICENSES</span>
            <span class="pill-status pill-status--muted">0 Active</span>
          </div>
          <p class="vault-empty-title">No paid licenses on this account yet</p>
          <p class="vault-empty-desc">
            Your Laminar ID is active and ready. When Laminar Glaze, Restyle, or Depth launch, your offline machine keys and workstation activations will appear here automatically.
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
            <a class="btn btn--secondary btn--sm" href="suite.html">Explore Upcoming Suite</a>
          </div>
        </div>
      `;
      return;
    }

    licensesRoot.innerHTML = items.map((lic) => {
      const pid = String(lic.productId || lic.product || "suite").toLowerCase();
      const meta = PRODUCT_META[pid] || PRODUCT_META.suite;
      const title = escapeHtml(lic.productName || meta.name);
      const plan = escapeHtml(lic.plan || "Perpetual License");
      const status = String(lic.status || "active").toLowerCase();
      const isActive = status === "active";
      const key = String(lic.licenseKey || "");
      const maxMachines = Number(lic.maxMachines || 2);
      const machines = Array.isArray(lic.machines) ? lic.machines : [];
      const downloadUrl = typeof lic.downloadUrl === "string" && /^https:\/\//i.test(lic.downloadUrl) ? lic.downloadUrl : "";

      const machinesHtml = machines.length > 0
        ? `<div class="vault-machines">
             <span class="vault-machines__label">Activated Workstations (${machines.length} / ${maxMachines})</span>
             <ul class="vault-machines__list">
               ${machines.map((m) => `<li>${escapeHtml(typeof m === "string" ? m : (m.name || "Workstation"))}</li>`).join("")}
             </ul>
           </div>`
        : `<div class="vault-machines">
             <span class="vault-machines__label">Workstation Activations: 0 / ${maxMachines} used · Ready for offline activation</span>
           </div>`;

      return `
        <div class="vault-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;">
            <div style="display:flex;align-items:center;gap:12px;min-width:0;">
              <div class="plugin-medallion" style="width:42px;height:42px;flex-shrink:0;"><img src="${escapeHtml(meta.logo)}" alt="${title}" /></div>
              <div style="min-width:0;">
                <strong>${title}</strong>
                <div class="mono" style="font-size:11px;color:var(--ink-3);text-transform:uppercase;">${plan} · ${maxMachines} Machines</div>
              </div>
            </div>
            <span class="pill-status" style="background:${isActive ? meta.soft : "var(--bg-subtle)"};color:${isActive ? meta.accent : "var(--ink-3)"};border-color:${isActive ? meta.border : "var(--line-strong)"};">${isActive ? "Active" : escapeHtml(status)}</span>
          </div>
          ${key ? `
            <div class="checksum-inline" style="margin:0 0 12px;">
              <span class="checksum-inline__label">LICENSE KEY</span>
              <code class="checksum-inline__hash" title="${escapeHtml(key)}">${escapeHtml(key)}</code>
              <button class="checksum-inline__copy" type="button" data-copy-dynamic="${escapeHtml(key)}">Copy</button>
            </div>` : ""}
          ${machinesHtml}
          ${downloadUrl ? `
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
              <a class="btn btn--primary btn--sm" href="${escapeHtml(downloadUrl)}" target="_blank" rel="noopener">Download Installer</a>
            </div>` : ""}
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
  }

  async function loadUserLicenses(user) {
    if (!licensesRoot) return;
    licensesRoot.innerHTML = `
      <div class="vault-card vault-card--muted">
        <div class="mono" style="font-size:11.5px;color:var(--ink-3);">Checking encrypted license vault...</div>
      </div>
    `;

    const found = new Map();
    const colRef = collection(db, "licenses");

    try {
      const qUid = query(colRef, where("ownerUid", "==", user.uid));
      const snapUid = await getDocs(qUid);
      snapUid.forEach((d) => found.set(d.id, { id: d.id, ...d.data() }));
    } catch {}

    if (user.emailVerified && user.email) {
      try {
        const qEmail = query(colRef, where("ownerEmail", "==", user.email.toLowerCase()));
        const snapEmail = await getDocs(qEmail);
        snapEmail.forEach((d) => found.set(d.id, { id: d.id, ...d.data() }));
      } catch {}
    }

    renderLicenses(Array.from(found.values()));
  }

  async function renderVault(user) {
    currentUser = user;
    try { localStorage.setItem(SESSION_HINT_KEY, "1"); } catch {}
    document.querySelectorAll(".account-btn").forEach((el) => el.classList.add("is-signed-in"));

    const extra = pendingRegisterMeta || {};
    pendingRegisterMeta = null;

    const email = user.email || "";
    const initialName = extra.displayName || user.displayName || (email ? email.split("@")[0] : "Laminar Artist");

    if (vaultNameEl) vaultNameEl.textContent = initialName;
    if (vaultEmailEl) vaultEmailEl.textContent = email;

    const verified = Boolean(user.emailVerified);
    if (vaultBadgeEl) {
      vaultBadgeEl.className = verified ? "vault-badge vault-badge--verified" : "vault-badge vault-badge--pending";
      vaultBadgeEl.textContent = verified ? "Verified ID" : "Verify Email";
    }
    if (verifyBanner) {
      verifyBanner.hidden = verified;
    }

    showView("vault");

    const profile = await syncUserProfile(user, extra);
    if (vaultNameEl && profile.displayName) vaultNameEl.textContent = profile.displayName;
    if (dispatchToggle) dispatchToggle.checked = Boolean(profile.dispatchOptIn);
    if (dispatchHint) {
      dispatchHint.textContent = profile.dispatchOptIn
        ? "Subscribed to release dispatches for Glaze, Restyle, Depth, and updates."
        : "Notify me when Glaze, Restyle, Depth, or major updates launch.";
    }

    await loadUserLicenses(user);
  }

  // Event Listeners — Tabs
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.authTab));
  });

  // Password show/hide
  if (passToggle && passInput) {
    passToggle.addEventListener("click", () => {
      const showing = passInput.type === "text";
      passInput.type = showing ? "password" : "text";
      passToggle.textContent = showing ? "Show" : "Hide";
    });
  }

  // Forgot password switcher
  if (forgotRow) {
    forgotRow.addEventListener("click", (e) => {
      e.preventDefault();
      if (resetEmailInput && emailInput && emailInput.value.trim()) {
        resetEmailInput.value = emailInput.value.trim();
      }
      setAlert(resetAlert, "", "");
      showView("reset");
      if (resetEmailInput) resetEmailInput.focus();
    });
  }

  if (resetBackBtn) {
    resetBackBtn.addEventListener("click", () => {
      setAlert(authAlert, "", "");
      showView("auth");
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

  // Main Email/Password Sign In & Register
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
          uiToast("Account created — check your email to verify");
        } else {
          await signInWithEmailAndPassword(auth, email, password);
          uiToast("Signed in to Laminar ID");
        }
      } catch (err) {
        pendingRegisterMeta = null;
        setAlert(authAlert, "error", friendlyAuthError(err));
      } finally {
        setBtnBusy(submitBtn, false);
      }
    });
  }

  // Google Sign-In (Popup with clean Redirect fallback on mobile browsers)
  if (googleBtn) {
    googleBtn.addEventListener("click", async () => {
      setAlert(authAlert, "", "");
      googleBtn.disabled = true;
      const span = googleBtn.querySelector("span");
      const origText = span ? span.textContent : "Continue with Google";
      if (span) span.textContent = "Connecting to Google...";

      try {
        await signInWithPopup(auth, googleProvider);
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

  // Email Verification Banner Buttons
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
          await renderVault(auth.currentUser);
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

  // Release Dispatch Toggle (Firestore + Kit)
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
        if (dispatchHint) dispatchHint.textContent = "Subscribed to release dispatches for Glaze, Restyle, Depth, and updates.";
        uiSubscribeNewsletter(email, { silent: true });
        uiToast("Release Dispatch enabled");
      } else {
        try { localStorage.removeItem(DISPATCH_KEY); } catch {}
        if (dispatchHint) dispatchHint.textContent = "Notify me when Glaze, Restyle, Depth, or major updates launch.";
        uiToast("Release Dispatch preference updated");
      }
    });
  }

  // Sign Out
  if (signOutBtn) {
    signOutBtn.addEventListener("click", async () => {
      setBtnBusy(signOutBtn, true, "Signing Out...");
      try {
        await signOut(auth);
        try { localStorage.removeItem(SESSION_HINT_KEY); } catch {}
        document.querySelectorAll(".account-btn").forEach((el) => el.classList.remove("is-signed-in"));
        if (passInput) passInput.value = "";
        uiToast("Signed out of Laminar ID");
      } catch {
        uiToast("Sign out failed — please try again");
      } finally {
        setBtnBusy(signOutBtn, false);
      }
    });
  }

  // Check pending mobile OAuth redirect result
  getRedirectResult(auth).catch((err) => {
    if (err) setAlert(authAlert, "error", friendlyAuthError(err));
  });

  // Live Auth State Observer
  showView("loading");
  setMode("signin");

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      await renderVault(user);
    } else {
      currentUser = null;
      try { localStorage.removeItem(SESSION_HINT_KEY); } catch {}
      document.querySelectorAll(".account-btn").forEach((el) => el.classList.remove("is-signed-in"));
      showView("auth");
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initPortal);
} else {
  initPortal();
}
