/* DIALFIT — Horology Fitting Studio
 * Pure browser-only client. Powered directly by gen.pollinations.ai.
 */

const DIALFIT_CONFIG = {
  APP_KEY: "pk_Aq0DbnL2feuU2ZyS", // Publishable app key (Earnings off)
  API_BASE: "https://gen.pollinations.ai",
  ENTER_AUTH: "https://enter.pollinations.ai/authorize",
  STORAGE_KEY: "dialfit_polli_sk",
  MAX_LOOKBOOK: 8,
  CACHE_DB: "dialfit_cache_v1",
  CACHE_STORE: "renders",
  CACHE_TTL_MS: 30 * 24 * 60 * 60 * 1000, // 30 days
};

const MODEL_HINTS = {
  "black-forest-labs/flux.2-klein-4b": "~$0.005",
  "microsoft/mai-image-2.7-flash": "Token",
  "black-forest-labs/flux.2-flex": "~$0.0375",
};

const state = {
  apiKey: "",
  wristSource: "assets/wrist-light.png",
  wristLabel: "Fair studio wrist",
  wristBlob: null,
  wristPreviewUrl: "assets/wrist-light.png",

  watchSource: "assets/watch-field-38.png",
  watchTitle: "Heritage Field 38",
  watchBlob: null,
  watchPreviewUrl: "assets/watch-field-38.png",

  wristSize: "17 cm",
  caseSize: "38mm",

  currentRender: null,
  lookbook: [],
  pickedForAB: [],
  zoomed: false,
  cameraStream: null,
};

const els = {
  alertBar: document.getElementById("alertBar"),
  alertText: document.getElementById("alertText"),
  btnDismissAlert: document.getElementById("btnDismissAlert"),
  extensionBanner: document.getElementById("extensionBanner"),
  extensionBannerText: document.getElementById("extensionBannerText"),

  btnConnect: document.getElementById("btnConnect"),
  keyPill: document.getElementById("keyPill"),
  keyBalanceText: document.getElementById("keyBalanceText"),
  btnDisconnect: document.getElementById("btnDisconnect"),

  wristPresets: document.getElementById("wristPresets"),
  wristFileInput: document.getElementById("wristFileInput"),
  wristStatusText: document.getElementById("wristStatusText"),
  btnCamera: document.getElementById("btnCamera"),

  watchPresets: document.getElementById("watchPresets"),
  watchFileInput: document.getElementById("watchFileInput"),
  watchUrlInput: document.getElementById("watchUrlInput"),
  btnLoadWatchUrl: document.getElementById("btnLoadWatchUrl"),
  watchStatusText: document.getElementById("watchStatusText"),

  wristSizeChips: document.getElementById("wristSizeChips"),
  wristSizeVal: document.getElementById("wristSizeVal"),
  caseSizeChips: document.getElementById("caseSizeChips"),
  caseSizeVal: document.getElementById("caseSizeVal"),
  fitStyleSelect: document.getElementById("fitStyleSelect"),
  sceneSelect: document.getElementById("sceneSelect"),
  modelSelect: document.getElementById("modelSelect"),
  btnRender: document.getElementById("btnRender"),
  btnCostHint: document.getElementById("btnCostHint"),

  stageStatusDot: document.getElementById("stageStatusDot"),
  stageStatusText: document.getElementById("stageStatusText"),
  btnNewPreview: document.getElementById("btnNewPreview"),
  btnLoupe: document.getElementById("btnLoupe"),
  btnCritique: document.getElementById("btnCritique"),
  btnDownload: document.getElementById("btnDownload"),

  mirrorViewport: document.getElementById("mirrorViewport"),
  previewPair: document.getElementById("previewPair"),
  previewWristImg: document.getElementById("previewWristImg"),
  previewWristLabel: document.getElementById("previewWristLabel"),
  previewWatchImg: document.getElementById("previewWatchImg"),
  previewWatchLabel: document.getElementById("previewWatchLabel"),
  previewCaseLabel: document.getElementById("previewCaseLabel"),

  compareWrap: document.getElementById("compareWrap"),
  beforeImg: document.getElementById("beforeImg"),
  afterImg: document.getElementById("afterImg"),
  afterClip: document.getElementById("afterClip"),
  compareDivider: document.getElementById("compareDivider"),
  compareRange: document.getElementById("compareRange"),

  abWrap: document.getElementById("abWrap"),
  abImgA: document.getElementById("abImgA"),
  abImgB: document.getElementById("abImgB"),
  abLabelA: document.getElementById("abLabelA"),
  abLabelB: document.getElementById("abLabelB"),
  btnCloseAB: document.getElementById("btnCloseAB"),

  loadingOverlay: document.getElementById("loadingOverlay"),
  loadingTitle: document.getElementById("loadingTitle"),
  loadingSub: document.getElementById("loadingSub"),

  critiqueCard: document.getElementById("critiqueCard"),
  critiqueVerdict: document.getElementById("critiqueVerdict"),
  critiqueScore: document.getElementById("critiqueScore"),
  critiqueLabel: document.getElementById("critiqueLabel"),
  critiqueMetal: document.getElementById("critiqueMetal"),
  critiqueOccasion: document.getElementById("critiqueOccasion"),
  critiqueTip: document.getElementById("critiqueTip"),

  lookbookCount: document.getElementById("lookbookCount"),
  cacheMetaNote: document.getElementById("cacheMetaNote"),
  lookbookStrip: document.getElementById("lookbookStrip"),
  btnCompareAB: document.getElementById("btnCompareAB"),
  btnExportAB: document.getElementById("btnExportAB"),
  btnClearCache: document.getElementById("btnClearCache"),
  lastMeta: document.getElementById("lastMeta"),

  cameraModal: document.getElementById("cameraModal"),
  cameraVideo: document.getElementById("cameraVideo"),
  btnCloseCamera: document.getElementById("btnCloseCamera"),
  btnCancelCamera: document.getElementById("btnCancelCamera"),
  btnSnapCamera: document.getElementById("btnSnapCamera"),

  extensionModal: document.getElementById("extensionModal"),
  btnExtensionModal: document.getElementById("btnExtensionModal"),
  btnCloseExtModal: document.getElementById("btnCloseExtModal"),
  btnCloseExtOk: document.getElementById("btnCloseExtOk"),
};

/* ---------- Alerts & Status ---------- */

function showAlert(message) {
  els.alertText.textContent = message;
  els.alertBar.classList.remove("hidden");
}

function clearAlert() {
  els.alertBar.classList.add("hidden");
}

function setStageStatus(text, mode = "idle") {
  els.stageStatusText.textContent = text;
  els.stageStatusDot.classList.remove("live", "busy");
  if (mode === "live") els.stageStatusDot.classList.add("live");
  if (mode === "busy") els.stageStatusDot.classList.add("busy");
}

function setLoading(active, title = "Fitting watch onto wrist…", sub = "Blending lighting, lugs, and strap perspective") {
  els.loadingTitle.textContent = title;
  els.loadingSub.textContent = sub;
  els.loadingOverlay.classList.toggle("hidden", active === false);
  els.btnRender.disabled = active;
}

/* ---------- Auth (Pollinations Pay / BYOP) ---------- */

function readAuthHash() {
  const hash = window.location.hash;
  if (hash.length <= 1) return;
  const params = new URLSearchParams(hash.slice(1));
  const key = params.get("api_key");
  if (key && key.trim().length > 0) {
    state.apiKey = key.trim();
    localStorage.setItem(DIALFIT_CONFIG.STORAGE_KEY, state.apiKey);
    const cleanUrl = window.location.pathname + window.location.search;
    window.history.replaceState(null, "", cleanUrl);
  }
}

function loadStoredKey() {
  const saved = localStorage.getItem(DIALFIT_CONFIG.STORAGE_KEY);
  if (saved && saved.trim().length > 0) {
    state.apiKey = saved.trim();
  }
}

function renderAuthUI() {
  const connected = state.apiKey.length > 0;
  els.btnConnect.classList.toggle("hidden", connected);
  els.keyPill.classList.toggle("hidden", connected === false);
  if (connected) {
    els.keyBalanceText.textContent = "Connected";
    refreshKeyStatus();
  }
}

async function refreshKeyStatus() {
  if (state.apiKey.length === 0) return;
  try {
    const res = await fetch(`${DIALFIT_CONFIG.API_BASE}/account/balance`, {
      headers: { Authorization: `Bearer ${state.apiKey}` },
    });
    if (res.status === 401 || res.status === 403) {
      els.keyBalanceText.textContent = "Key expired";
      return;
    }
    if (res.ok === false) return;
    const data = await res.json();
    const bal = typeof data.balance === "number" ? data.balance : null;
    if (bal !== null) {
      els.keyBalanceText.textContent = `$${bal.toFixed(2)}`;
    }
  } catch {
    // Keep generic "Connected" label if balance check is blocked or offline
  }
}

function startSignIn() {
  const redirectUrl = window.location.origin + window.location.pathname + window.location.search;
  const authUrl = new URL(DIALFIT_CONFIG.ENTER_AUTH);
  authUrl.searchParams.set("redirect_url", redirectUrl);
  if (DIALFIT_CONFIG.APP_KEY.length > 0) {
    authUrl.searchParams.set("app_key", DIALFIT_CONFIG.APP_KEY);
  }
  window.location.href = authUrl.toString();
}

function disconnectKey() {
  state.apiKey = "";
  localStorage.removeItem(DIALFIT_CONFIG.STORAGE_KEY);
  renderAuthUI();
}

/* ---------- Image Helpers ---------- */

async function resolveBlob(source, existingBlob) {
  if (existingBlob instanceof Blob) return existingBlob;
  const res = await fetch(source);
  if (res.ok === false) {
    throw new Error(`Could not read image (${res.status}). Upload the image directly instead.`);
  }
  return await res.blob();
}

async function downscaleToJpegDataUrl(blob, maxSide = 768, quality = 0.85) {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0, w, h);
  if (typeof bitmap.close === "function") bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}

function updatePreviewImages() {
  els.previewWristImg.src = state.wristPreviewUrl;
  els.previewWristLabel.textContent = state.wristSize;
  els.previewWatchImg.src = state.watchPreviewUrl;
  els.previewWatchLabel.textContent = state.watchTitle;
  els.previewCaseLabel.textContent = state.caseSize;
}

function showDraftPreview() {
  updatePreviewImages();
  els.abWrap.classList.add("hidden");
  els.compareWrap.classList.add("hidden");
  els.previewPair.classList.remove("hidden");
  els.critiqueCard.classList.add("hidden");
  els.btnNewPreview.classList.add("hidden");
  els.btnLoupe.disabled = true;
  els.btnCritique.disabled = true;
  els.btnDownload.disabled = true;
  state.zoomed = false;
  els.compareWrap.classList.remove("zoomed");
  els.btnLoupe.classList.remove("active");
  els.btnLoupe.textContent = "Loupe 1×";
  setStageStatus(`Ready · ${state.watchTitle} (${state.caseSize}) on ${state.wristSize} wrist`, "idle");
}

function selectWristPreset(btn) {
  els.wristPresets.querySelectorAll(".thumb-card").forEach((b) => b.classList.remove("selected"));
  btn.classList.add("selected");
  state.wristSource = btn.dataset.wrist;
  state.wristLabel = btn.dataset.label;
  state.wristBlob = null;
  state.wristPreviewUrl = btn.dataset.wrist;
  els.wristStatusText.textContent = `Selected: ${state.wristLabel}`;
  showDraftPreview();
}

function selectWatchPreset(btn) {
  els.watchPresets.querySelectorAll(".thumb-card").forEach((b) => b.classList.remove("selected"));
  btn.classList.add("selected");
  state.watchSource = btn.dataset.watch;
  state.watchTitle = btn.dataset.title;
  state.watchBlob = null;
  state.watchPreviewUrl = btn.dataset.watch;
  setActiveCaseSize(btn.dataset.size || "38mm");
  els.watchStatusText.textContent = `Selected: ${state.watchTitle} (${state.caseSize})`;
  showDraftPreview();
}

function setActiveCaseSize(val) {
  state.caseSize = val;
  els.caseSizeVal.textContent = val;
  els.caseSizeChips.querySelectorAll(".chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.value === val);
  });
  els.previewCaseLabel.textContent = val;
}

function setActiveWristSize(val) {
  state.wristSize = val;
  els.wristSizeVal.textContent = val;
  els.wristSizeChips.querySelectorAll(".chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.value === val);
  });
  els.previewWristLabel.textContent = val;
}

async function loadWatchFromUrl(rawUrl, customTitle = "", customSize = "") {
  const trimmed = rawUrl.trim();
  if (trimmed.length === 0) return;
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    showAlert("Please enter a valid http/https image URL.");
    return;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    showAlert("Only http/https image URLs are supported.");
    return;
  }

  clearAlert();
  els.watchStatusText.textContent = "Loading product image…";
  try {
    const res = await fetch(parsed.toString());
    if (res.ok === false) {
      throw new Error(`HTTP ${res.status}`);
    }
    const blob = await res.blob();
    if (blob.type.startsWith("image/") === false) {
      throw new Error("URL did not return an image file.");
    }
    els.watchPresets.querySelectorAll(".thumb-card").forEach((b) => b.classList.remove("selected"));
    state.watchBlob = blob;
    state.watchSource = parsed.toString();
    state.watchPreviewUrl = URL.createObjectURL(blob);
    state.watchTitle = customTitle.length > 0 ? customTitle : "Custom Watch";
    if (customSize.length > 0) setActiveCaseSize(customSize);
    els.watchStatusText.textContent = `Loaded: ${state.watchTitle} (${state.caseSize})`;
    showDraftPreview();
  } catch (err) {
    showAlert(`Could not load that image URL directly due to site CORS rules (${err.message}). Download the image and click Upload above.`);
    els.watchStatusText.textContent = "Blocked by source site — please upload the file.";
  }
}

/* ---------- Extension Query Bridge ---------- */

function checkQueryParams() {
  const params = new URLSearchParams(window.location.search);
  const productImg = params.get("productImg");
  const productTitle = params.get("productTitle") || "";
  const productSize = params.get("productSize") || "";
  if (productImg && productImg.trim().length > 0) {
    els.extensionBanner.classList.remove("hidden");
    els.extensionBannerText.textContent = productTitle.length > 0
      ? `Loaded "${productTitle.slice(0, 48)}" from your browser tab`
      : "Loaded product image from your browser tab";
    els.watchUrlInput.value = productImg.trim();
    loadWatchFromUrl(productImg.trim(), productTitle.slice(0, 40), productSize);
  }
}

/* ---------- Camera Modal ---------- */

async function openCamera() {
  clearAlert();
  if (navigator.mediaDevices === undefined || typeof navigator.mediaDevices.getUserMedia !== "function") {
    showAlert("Camera access is not available in this browser. Use Upload instead.");
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment", width: { ideal: 1024 }, height: { ideal: 1024 } },
      audio: false,
    });
    state.cameraStream = stream;
    els.cameraVideo.srcObject = stream;
    els.cameraModal.classList.remove("hidden");
  } catch (err) {
    showAlert(`Camera permission denied or unavailable (${err.message}).`);
  }
}

function closeCamera() {
  if (state.cameraStream !== null) {
    state.cameraStream.getTracks().forEach((t) => t.stop());
    state.cameraStream = null;
  }
  els.cameraVideo.srcObject = null;
  els.cameraModal.classList.add("hidden");
}

function snapCamera() {
  const video = els.cameraVideo;
  if (video.videoWidth === 0 || video.videoHeight === 0) return;
  const side = Math.min(video.videoWidth, video.videoHeight);
  const sx = (video.videoWidth - side) / 2;
  const sy = (video.videoHeight - side) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 768;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(video, sx, sy, side, side, 0, 0, 768, 768);
  canvas.toBlob((blob) => {
    if (blob === null) return;
    els.wristPresets.querySelectorAll(".thumb-card").forEach((b) => b.classList.remove("selected"));
    state.wristBlob = blob;
    state.wristLabel = "Live camera wrist";
    state.wristPreviewUrl = URL.createObjectURL(blob);
    els.wristStatusText.textContent = "Captured live wrist photo (kept in memory)";
    showDraftPreview();
    closeCamera();
  }, "image/jpeg", 0.92);
}

/* ---------- 30-Day Local Cache (IndexedDB) ---------- */

function openCacheDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DIALFIT_CONFIG.CACHE_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (db.objectStoreNames.contains(DIALFIT_CONFIG.CACHE_STORE) === false) {
        db.createObjectStore(DIALFIT_CONFIG.CACHE_STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IndexedDB open failed"));
  });
}

async function saveEntryToCache(entry) {
  try {
    const db = await openCacheDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DIALFIT_CONFIG.CACHE_STORE, "readwrite");
      const store = tx.objectStore(DIALFIT_CONFIG.CACHE_STORE);
      store.put({
        id: entry.id,
        blob: entry.blob,
        beforeBlob: entry.beforeBlob || null,
        watchTitle: entry.watchTitle,
        caseSize: entry.caseSize,
        wristSize: entry.wristSize,
        model: entry.model,
        elapsedSec: entry.elapsedSec,
        critique: entry.critique || null,
        createdAt: entry.createdAt,
        expiresAt: entry.expiresAt,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Gracefully stay in-memory if storage is blocked
  }
}

async function loadEntriesFromCache() {
  try {
    const db = await openCacheDb();
    const now = Date.now();
    const all = await new Promise((resolve, reject) => {
      const tx = db.transaction(DIALFIT_CONFIG.CACHE_STORE, "readonly");
      const req = tx.objectStore(DIALFIT_CONFIG.CACHE_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });

    const expiredIds = [];
    const valid = [];
    for (const item of all) {
      if (typeof item.expiresAt !== "number" || now >= item.expiresAt || (item.blob instanceof Blob) === false) {
        expiredIds.push(item.id);
      } else {
        valid.push(item);
      }
    }

    valid.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    if (valid.length > DIALFIT_CONFIG.MAX_LOOKBOOK) {
      for (const extra of valid.slice(DIALFIT_CONFIG.MAX_LOOKBOOK)) {
        expiredIds.push(extra.id);
      }
    }

    if (expiredIds.length > 0) {
      await new Promise((resolve) => {
        const tx = db.transaction(DIALFIT_CONFIG.CACHE_STORE, "readwrite");
        const store = tx.objectStore(DIALFIT_CONFIG.CACHE_STORE);
        expiredIds.forEach((id) => store.delete(id));
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }

    db.close();
    return valid.slice(0, DIALFIT_CONFIG.MAX_LOOKBOOK).map((item) => ({
      id: item.id,
      blob: item.blob,
      url: URL.createObjectURL(item.blob),
      beforeBlob: item.beforeBlob instanceof Blob ? item.beforeBlob : null,
      beforeUrl: item.beforeBlob instanceof Blob ? URL.createObjectURL(item.beforeBlob) : state.wristPreviewUrl,
      watchTitle: item.watchTitle,
      caseSize: item.caseSize,
      wristSize: item.wristSize,
      model: item.model,
      elapsedSec: item.elapsedSec,
      critique: item.critique || null,
      createdAt: item.createdAt,
      expiresAt: item.expiresAt,
    }));
  } catch {
    return [];
  }
}

async function deleteEntryFromCache(id) {
  try {
    const db = await openCacheDb();
    await new Promise((resolve) => {
      const tx = db.transaction(DIALFIT_CONFIG.CACHE_STORE, "readwrite");
      tx.objectStore(DIALFIT_CONFIG.CACHE_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // Ignore if unavailable
  }
}

async function removeLookbookEntry(id) {
  const idx = state.lookbook.findIndex((item) => item.id === id);
  if (idx === -1) return;
  const [removed] = state.lookbook.splice(idx, 1);
  state.pickedForAB = state.pickedForAB.filter((pid) => pid !== id);
  if (removed && typeof removed.url === "string" && removed.url.startsWith("blob:")) {
    URL.revokeObjectURL(removed.url);
  }
  if (removed && typeof removed.beforeUrl === "string" && removed.beforeUrl.startsWith("blob:")) {
    URL.revokeObjectURL(removed.beforeUrl);
  }
  await deleteEntryFromCache(id);

  if (state.currentRender && state.currentRender.id === id) {
    if (state.lookbook.length > 0) {
      showMirrorRender(state.lookbook[0]);
      setStageStatus(`${state.lookbook[0].watchTitle} · ${state.lookbook[0].caseSize}`, "live");
    } else {
      state.currentRender = null;
      els.abWrap.classList.add("hidden");
      els.compareWrap.classList.add("hidden");
      els.previewPair.classList.remove("hidden");
      els.critiqueCard.classList.add("hidden");
      els.btnNewPreview.classList.add("hidden");
      els.btnLoupe.disabled = true;
      els.btnCritique.disabled = true;
      els.btnDownload.disabled = true;
      els.lastMeta.textContent = "Deleted saved render";
      setStageStatus("Ready · Choose wrist & watch", "idle");
    }
  }
  renderLookbook();
}

async function clearAllCache() {
  state.lookbook = [];
  state.pickedForAB = [];
  state.currentRender = null;
  els.abWrap.classList.add("hidden");
  els.compareWrap.classList.add("hidden");
  els.previewPair.classList.remove("hidden");
  els.critiqueCard.classList.add("hidden");
  els.btnNewPreview.classList.add("hidden");
  els.btnLoupe.disabled = true;
  els.btnCritique.disabled = true;
  els.btnDownload.disabled = true;
  els.lastMeta.textContent = "Cache cleared";
  setStageStatus("Ready · Choose wrist & watch", "idle");
  try {
    const db = await openCacheDb();
    await new Promise((resolve) => {
      const tx = db.transaction(DIALFIT_CONFIG.CACHE_STORE, "readwrite");
      tx.objectStore(DIALFIT_CONFIG.CACHE_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // Ignore if unavailable
  }
  renderLookbook();
}

function formatDaysLeft(expiresAt) {
  const diff = expiresAt - Date.now();
  if (diff <= 0) return "Expired";
  const days = Math.ceil(diff / (24 * 60 * 60 * 1000));
  return days === 1 ? "Expires in 1d" : `Expires in ${days}d`;
}

async function normalizeSquareBlob(blob, size = 1024) {
  const bitmap = await createImageBitmap(blob);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
  if (typeof bitmap.close === "function") bitmap.close();
  return await new Promise((resolve, reject) => {
    canvas.toBlob((out) => (out ? resolve(out) : reject(new Error("Could not normalize wrist image."))), "image/jpeg", 0.92);
  });
}

/* ---------- Core AI Try-On Render ---------- */

function buildTryOnPrompt() {
  const fitStyle = els.fitStyleSelect.value;
  const scene = els.sceneSelect.value;
  return [
    "Edit Image 1 by putting the single wristwatch from Image 2 onto the person's narrow left wrist joint.",
    `The watch sits ${fitStyle} and its strap wraps cleanly around the wrist bone with realistic soft contact shadows.`,
    `Scale the watch naturally for a ${state.caseSize} case diameter on a ${state.wristSize} circumference wrist.`,
    "Keep the back of the hand, knuckles, and all five fingers completely bare skin just like Image 1.",
    "Preserve the exact dial design, indices, hands, bezel, crown, lugs, and strap material from Image 2.",
    `Preserve the exact skin tone, freckles, hand pose, and background surface from Image 1. Lighting: ${scene}.`,
    "Sharp editorial macro photography with natural sapphire crystal reflection.",
  ].join(" ");
}

async function runTryOn() {
  clearAlert();
  if (state.apiKey.length === 0) {
    showAlert("Sign in with Pollinations first (top-right button) to render on your own balance.");
    return;
  }

  const model = els.modelSelect.value;
  const startedAt = performance.now();
  setStageStatus(`Rendering with ${model.split("/")[1]}…`, "busy");
  setLoading(true, "Fitting watch onto wrist…", `Calling ${model} with both reference images`);

  try {
    const [rawWristBlob, watchBlob] = await Promise.all([
      resolveBlob(state.wristSource, state.wristBlob),
      resolveBlob(state.watchSource, state.watchBlob),
    ]);
    const wristSquareBlob = await normalizeSquareBlob(rawWristBlob, 1024);

    const form = new FormData();
    form.append("image", wristSquareBlob, "wrist.jpg");
    form.append("image", watchBlob, "watch.png");
    form.append("model", model);
    form.append("prompt", buildTryOnPrompt());
    form.append("size", "1024x1024");

    const res = await fetch(`${DIALFIT_CONFIG.API_BASE}/v1/images/edits`, {
      method: "POST",
      headers: { Authorization: `Bearer ${state.apiKey}` },
      body: form,
    });

    if (res.ok === false) {
      let detail = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        detail = errJson?.error?.message || errJson?.error || detail;
      } catch {
        // Keep status message
      }
      if (res.status === 401) throw new Error(`Authentication failed (${detail}). Please sign in again.`);
      if (res.status === 402) throw new Error(`Insufficient Pollinations balance (${detail}).`);
      if (res.status === 422) throw new Error(`Image safety filter blocked this input (${detail}).`);
      if (res.status === 429) throw new Error(`Rate limited — please wait a moment and retry (${detail}).`);
      throw new Error(`Render failed: ${detail}`);
    }

    const contentType = res.headers.get("content-type") || "";
    let resultDataUrl = "";
    let resultBlob = null;

    if (contentType.startsWith("image/")) {
      resultBlob = await res.blob();
      resultDataUrl = URL.createObjectURL(resultBlob);
    } else {
      const data = await res.json();
      const first = Array.isArray(data?.data) ? data.data[0] : null;
      if (first && typeof first.b64_json === "string" && first.b64_json.length > 0) {
        resultDataUrl = `data:image/png;base64,${first.b64_json}`;
        const fetched = await fetch(resultDataUrl);
        resultBlob = await fetched.blob();
      } else if (first && typeof first.url === "string" && first.url.length > 0) {
        const imgRes = await fetch(first.url);
        if (imgRes.ok === false) throw new Error("Generated image URL could not be retrieved.");
        resultBlob = await imgRes.blob();
        resultDataUrl = URL.createObjectURL(resultBlob);
      } else {
        throw new Error("API returned an empty image payload.");
      }
    }

    const elapsedSec = ((performance.now() - startedAt) / 1000).toFixed(1);
    const now = Date.now();
    const entry = {
      id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
      url: resultDataUrl,
      blob: resultBlob,
      beforeBlob: wristSquareBlob,
      beforeUrl: URL.createObjectURL(wristSquareBlob),
      watchTitle: state.watchTitle,
      caseSize: state.caseSize,
      wristSize: state.wristSize,
      model,
      elapsedSec,
      critique: null,
      createdAt: now,
      expiresAt: now + DIALFIT_CONFIG.CACHE_TTL_MS,
    };

    state.currentRender = entry;
    state.lookbook.unshift(entry);
    if (state.lookbook.length > DIALFIT_CONFIG.MAX_LOOKBOOK) {
      state.lookbook = state.lookbook.slice(0, DIALFIT_CONFIG.MAX_LOOKBOOK);
    }

    await saveEntryToCache(entry);
    showMirrorRender(entry);
    renderLookbook();
    setStageStatus(`${entry.watchTitle} · ${entry.caseSize} on ${entry.wristSize} wrist (${elapsedSec}s)`, "live");
    els.lastMeta.textContent = `${model} · ${elapsedSec}s`;
    els.critiqueCard.classList.add("hidden");
    refreshKeyStatus();
  } catch (err) {
    showAlert(err.message);
    setStageStatus("Render failed — check message above", "idle");
  } finally {
    setLoading(false);
  }
}

function showMirrorRender(entry) {
  state.currentRender = entry;
  els.previewPair.classList.add("hidden");
  els.abWrap.classList.add("hidden");
  els.compareWrap.classList.remove("hidden");

  els.beforeImg.src = entry.beforeUrl;
  els.afterImg.src = entry.url;
  setSliderPosition(Number(els.compareRange.value));

  els.btnLoupe.disabled = false;
  els.btnCritique.disabled = false;
  els.btnDownload.disabled = false;
  els.btnNewPreview.classList.remove("hidden");

  if (entry.critique) {
    applyCritiqueUI(entry.critique);
  } else {
    els.critiqueCard.classList.add("hidden");
  }
}

function applyCritiqueUI(parsed) {
  els.critiqueScore.textContent = String(Math.round(parsed.proportionScore));
  els.critiqueLabel.textContent = parsed.proportionLabel;
  els.critiqueVerdict.textContent = parsed.verdict;
  els.critiqueMetal.textContent = parsed.metalHarmony;
  els.critiqueOccasion.textContent = parsed.occasionFit;
  els.critiqueTip.textContent = parsed.tip;
  els.critiqueCard.classList.remove("hidden");
}

function setSliderPosition(percent) {
  const clamped = Math.max(0, Math.min(100, percent));
  // Left side (0..clamped) = BEFORE bare wrist; Right side (clamped..100) = TRY-ON result.
  els.afterClip.style.clipPath = `inset(0 0 0 ${clamped}%)`;
  els.compareDivider.style.left = `${clamped}%`;
}

/* ---------- AI Style & Proportion Critique ---------- */

async function runCritique() {
  if (state.currentRender === null) return;
  if (state.apiKey.length === 0) {
    showAlert("Sign in with Pollinations first.");
    return;
  }

  clearAlert();
  els.btnCritique.disabled = true;
  els.btnCritique.textContent = "Analyzing…";

  try {
    const dataUrl = await downscaleToJpegDataUrl(state.currentRender.blob, 640, 0.82);
    const systemPrompt = [
      "You are an honest, concise Swiss watch stylist.",
      "Inspect the attached watch wrist try-on photo and respond ONLY with strict JSON having these exact keys:",
      "{",
      '  "proportionScore": integer 0-100,',
      '  "proportionLabel": short 2-3 word label like "Balanced Classic" or "Bold Oversized",',
      '  "metalHarmony": one concise sentence on how the watch finish complements skin tone,',
      '  "occasionFit": one concise sentence listing best outfits/occasions,',
      '  "verdict": punchy 4-7 word headline,',
      '  "tip": one practical buying/sizing tip (mention lug-to-lug if relevant)',
      "}",
      "No markdown fences, no extra keys.",
    ].join("\n");

    const userText = `Watch: ${state.currentRender.watchTitle}, Case diameter: ${state.currentRender.caseSize}, Wrist circumference: ${state.currentRender.wristSize}.`;

    const res = await fetch(`${DIALFIT_CONFIG.API_BASE}/v1/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${state.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-6-luna",
        max_completion_tokens: 1000,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              { type: "text", text: userText },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
      }),
    });

    if (res.ok === false) {
      throw new Error(`Critique API returned HTTP ${res.status}.`);
    }

    const payload = await res.json();
    const rawText = payload?.choices?.[0]?.message?.content;
    if (typeof rawText !== "string" || rawText.trim().length === 0) {
      throw new Error("Empty critique response from model.");
    }

    const parsed = JSON.parse(rawText);
    const valid =
      typeof parsed.proportionScore === "number" &&
      Number.isFinite(parsed.proportionScore) &&
      parsed.proportionScore >= 0 &&
      parsed.proportionScore <= 100 &&
      typeof parsed.proportionLabel === "string" &&
      typeof parsed.metalHarmony === "string" &&
      typeof parsed.occasionFit === "string" &&
      typeof parsed.verdict === "string" &&
      typeof parsed.tip === "string";

    if (valid === false) {
      throw new Error("Model returned an incomplete critique payload. Please retry.");
    }

    state.currentRender.critique = parsed;
    await saveEntryToCache(state.currentRender);
    applyCritiqueUI(parsed);
    refreshKeyStatus();
  } catch (err) {
    showAlert(`Fit critique failed: ${err.message}`);
  } finally {
    els.btnCritique.disabled = false;
    els.btnCritique.textContent = "AI Fit Critique";
  }
}

/* ---------- Lookbook & Export ---------- */

function renderLookbook() {
  els.lookbookCount.textContent = `${state.lookbook.length} / ${DIALFIT_CONFIG.MAX_LOOKBOOK}`;
  els.btnClearCache.disabled = state.lookbook.length === 0;
  els.lookbookStrip.innerHTML = "";

  if (state.lookbook.length === 0) {
    const empty = document.createElement("div");
    empty.className = "lookbook-empty";
    empty.textContent = "Your rendered try-ons will appear here (saved locally for 30 days).";
    els.lookbookStrip.appendChild(empty);
    els.cacheMetaNote.textContent = "Saved locally in your browser · auto-expires after 30 days.";
    els.btnCompareAB.disabled = true;
    els.btnExportAB.disabled = true;
    return;
  }

  const oldest = state.lookbook[state.lookbook.length - 1];
  els.cacheMetaNote.textContent = `Cached locally (${state.lookbook.length} saved) · oldest ${formatDaysLeft(oldest.expiresAt).toLowerCase()}.`;

  state.lookbook.forEach((entry) => {
    const card = document.createElement("div");
    card.className = "look-item";
    card.setAttribute("role", "button");
    card.tabIndex = 0;
    if (state.currentRender && state.currentRender.id === entry.id) card.classList.add("active");
    const pickIdx = state.pickedForAB.indexOf(entry.id);
    if (pickIdx !== -1) card.classList.add("picked");

    const img = document.createElement("img");
    img.src = entry.url;
    img.alt = `${entry.watchTitle} ${entry.caseSize}`;
    card.appendChild(img);

    if (pickIdx !== -1) {
      const badge = document.createElement("span");
      badge.className = "look-badge";
      badge.textContent = pickIdx === 0 ? "A" : "B";
      card.appendChild(badge);
    }

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "look-delete";
    delBtn.title = "Delete from local cache";
    delBtn.setAttribute("aria-label", `Delete ${entry.watchTitle} ${entry.caseSize}`);
    delBtn.textContent = "×";
    delBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      removeLookbookEntry(entry.id);
    });
    card.appendChild(delBtn);

    const meta = document.createElement("div");
    meta.className = "look-meta";
    meta.textContent = `${entry.caseSize} · ${entry.watchTitle}`;
    card.appendChild(meta);

    const ttl = document.createElement("div");
    ttl.className = "look-ttl";
    ttl.textContent = formatDaysLeft(entry.expiresAt);
    card.appendChild(ttl);

    const selectCard = (ev) => {
      if (ev.shiftKey) {
        togglePickAB(entry.id);
      } else {
        showMirrorRender(entry);
        togglePickAB(entry.id);
      }
      renderLookbook();
    };
    card.addEventListener("click", selectCard);
    card.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        selectCard(ev);
      }
    });

    els.lookbookStrip.appendChild(card);
  });

  const canAB = state.pickedForAB.length === 2 || state.lookbook.length >= 2;
  els.btnCompareAB.disabled = canAB === false;
  els.btnExportAB.disabled = canAB === false;
}

function togglePickAB(id) {
  const existing = state.pickedForAB.indexOf(id);
  if (existing !== -1) {
    state.pickedForAB.splice(existing, 1);
    return;
  }
  state.pickedForAB.push(id);
  if (state.pickedForAB.length > 2) {
    state.pickedForAB.shift();
  }
}

function getABEntries() {
  if (state.pickedForAB.length === 2) {
    const a = state.lookbook.find((x) => x.id === state.pickedForAB[0]);
    const b = state.lookbook.find((x) => x.id === state.pickedForAB[1]);
    if (a && b) return [a, b];
  }
  if (state.lookbook.length >= 2) return [state.lookbook[0], state.lookbook[1]];
  return null;
}

function openABCompare() {
  const pair = getABEntries();
  if (pair === null) return;
  const [a, b] = pair;
  els.previewPair.classList.add("hidden");
  els.compareWrap.classList.add("hidden");
  els.abWrap.classList.remove("hidden");
  els.abImgA.src = a.url;
  els.abLabelA.textContent = `A · ${a.watchTitle} (${a.caseSize})`;
  els.abImgB.src = b.url;
  els.abLabelB.textContent = `B · ${b.watchTitle} (${b.caseSize})`;
}

async function exportABSheet() {
  const pair = getABEntries();
  if (pair === null) return;
  const [a, b] = pair;
  try {
    const [bmpA, bmpB] = await Promise.all([createImageBitmap(a.blob), createImageBitmap(b.blob)]);
    const canvas = document.createElement("canvas");
    canvas.width = 1400;
    canvas.height = 800;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#0b0c10";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#d8b46c";
    ctx.font = "600 28px Georgia, serif";
    ctx.fillText("DIALFIT — Side-by-Side Fitting Sheet", 48, 56);

    ctx.drawImage(bmpA, 48, 86, 628, 628);
    ctx.drawImage(bmpB, 724, 86, 628, 628);

    ctx.fillStyle = "#f3efe6";
    ctx.font = "500 20px monospace";
    ctx.fillText(`A: ${a.watchTitle} (${a.caseSize} / ${a.wristSize})`, 48, 750);
    ctx.fillText(`B: ${b.watchTitle} (${b.caseSize} / ${b.wristSize})`, 724, 750);

    ctx.fillStyle = "#7a7872";
    ctx.font = "400 14px sans-serif";
    ctx.fillText("AI style preview only — not a millimeter-accurate sizing guarantee.", 48, 780);

    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `dialfit-compare-${a.caseSize}-vs-${b.caseSize}.png`;
    link.click();

    if (typeof bmpA.close === "function") bmpA.close();
    if (typeof bmpB.close === "function") bmpB.close();
  } catch (err) {
    showAlert(`Could not export sheet: ${err.message}`);
  }
}

function downloadCurrent() {
  if (state.currentRender === null) return;
  const link = document.createElement("a");
  link.href = state.currentRender.url;
  link.download = `dialfit-${state.currentRender.caseSize}.png`;
  link.click();
}

/* ---------- Wire Events ---------- */

function init() {
  readAuthHash();
  loadStoredKey();
  renderAuthUI();
  checkQueryParams();

  els.btnDismissAlert.addEventListener("click", clearAlert);
  els.btnConnect.addEventListener("click", startSignIn);
  els.btnDisconnect.addEventListener("click", disconnectKey);

  els.wristPresets.querySelectorAll(".thumb-card").forEach((btn) => {
    btn.addEventListener("click", () => selectWristPreset(btn));
  });

  els.watchPresets.querySelectorAll(".thumb-card").forEach((btn) => {
    btn.addEventListener("click", () => selectWatchPreset(btn));
  });

  els.wristFileInput.addEventListener("change", (ev) => {
    const file = ev.target.files?.[0];
    if (file === undefined) return;
    els.wristPresets.querySelectorAll(".thumb-card").forEach((b) => b.classList.remove("selected"));
    state.wristBlob = file;
    state.wristLabel = file.name;
    state.wristPreviewUrl = URL.createObjectURL(file);
    els.wristStatusText.textContent = `Uploaded: ${file.name} (kept in memory)`;
    showDraftPreview();
  });

  els.watchFileInput.addEventListener("change", (ev) => {
    const file = ev.target.files?.[0];
    if (file === undefined) return;
    els.watchPresets.querySelectorAll(".thumb-card").forEach((b) => b.classList.remove("selected"));
    state.watchBlob = file;
    state.watchTitle = file.name.replace(/\.[^.]+$/, "").slice(0, 32);
    state.watchPreviewUrl = URL.createObjectURL(file);
    els.watchStatusText.textContent = `Uploaded: ${file.name} (${state.caseSize})`;
    showDraftPreview();
  });

  els.btnLoadWatchUrl.addEventListener("click", () => loadWatchFromUrl(els.watchUrlInput.value));
  els.watchUrlInput.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") loadWatchFromUrl(els.watchUrlInput.value);
  });

  els.wristSizeChips.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => setActiveWristSize(chip.dataset.value));
  });

  els.caseSizeChips.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => setActiveCaseSize(chip.dataset.value));
  });

  els.modelSelect.addEventListener("change", () => {
    els.btnCostHint.textContent = MODEL_HINTS[els.modelSelect.value] || "Quest";
  });

  els.btnRender.addEventListener("click", runTryOn);
  els.btnNewPreview.addEventListener("click", showDraftPreview);
  els.compareRange.addEventListener("input", () => setSliderPosition(Number(els.compareRange.value)));

  els.btnLoupe.addEventListener("click", () => {
    state.zoomed = state.zoomed === false;
    els.compareWrap.classList.toggle("zoomed", state.zoomed);
    els.btnLoupe.classList.toggle("active", state.zoomed);
    els.btnLoupe.textContent = state.zoomed ? "Loupe 1.6×" : "Loupe 1×";
  });

  els.compareWrap.addEventListener("mousemove", (ev) => {
    if (state.zoomed === false) return;
    const rect = els.compareWrap.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * 100;
    const y = ((ev.clientY - rect.top) / rect.height) * 100;
    els.compareWrap.style.setProperty("--zoom-x", `${x.toFixed(1)}%`);
    els.compareWrap.style.setProperty("--zoom-y", `${y.toFixed(1)}%`);
  });

  els.btnCritique.addEventListener("click", runCritique);
  els.btnDownload.addEventListener("click", downloadCurrent);
  els.btnCompareAB.addEventListener("click", openABCompare);
  els.btnExportAB.addEventListener("click", exportABSheet);
  els.btnClearCache.addEventListener("click", clearAllCache);
  els.btnCloseAB.addEventListener("click", () => {
    if (state.currentRender !== null) showMirrorRender(state.currentRender);
  });

  els.btnCamera.addEventListener("click", openCamera);
  els.btnCloseCamera.addEventListener("click", closeCamera);
  els.btnCancelCamera.addEventListener("click", closeCamera);
  els.btnSnapCamera.addEventListener("click", snapCamera);

  els.btnExtensionModal.addEventListener("click", () => els.extensionModal.classList.remove("hidden"));
  els.btnCloseExtModal.addEventListener("click", () => els.extensionModal.classList.add("hidden"));
  els.btnCloseExtOk.addEventListener("click", () => els.extensionModal.classList.add("hidden"));

  // Restore cached renders (30-day TTL)
  loadEntriesFromCache().then((cached) => {
    if (cached.length > 0) {
      state.lookbook = cached;
      showMirrorRender(cached[0]);
      setStageStatus(`Restored ${cached[0].watchTitle} · ${cached[0].caseSize} from 30d cache`, "live");
      els.lastMeta.textContent = `${cached[0].model} · cached`;
      renderLookbook();
    }
  });
}

init();
