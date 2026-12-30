(() => {
  const MIN_SIZE = 180;
  let hoverEnabled = true;
  let currentImg = null;

  const badge = document.createElement("button");
  badge.type = "button";
  badge.textContent = "Try on Wrist";
  badge.style.cssText = [
    "position: fixed",
    "z-index: 2147483646",
    "display: none",
    "align-items: center",
    "gap: 6px",
    "padding: 6px 12px",
    "border-radius: 999px",
    "border: 1px solid rgba(216, 180, 108, 0.7)",
    "background: rgba(11, 12, 16, 0.92)",
    "color: #ebd092",
    "font: 600 12px/1 system-ui, -apple-system, sans-serif",
    "letter-spacing: 0.03em",
    "box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45)",
    "cursor: pointer",
    "backdrop-filter: blur(8px)",
  ].join(";");
  document.documentElement.appendChild(badge);

  chrome.storage.sync.get({ hoverBadge: true }, (items) => {
    hoverEnabled = items.hoverBadge !== false;
  });

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.hoverBadge) {
      hoverEnabled = changes.hoverBadge.newValue !== false;
      if (hoverEnabled === false) hideBadge();
    }
  });

  function hideBadge() {
    badge.style.display = "none";
    currentImg = null;
  }

  function positionBadge(img) {
    const rect = img.getBoundingClientRect();
    if (rect.width < MIN_SIZE || rect.height < MIN_SIZE) {
      hideBadge();
      return;
    }
    badge.style.top = `${Math.max(8, rect.top + 10)}px`;
    badge.style.left = `${Math.max(8, rect.left + 10)}px`;
    badge.style.display = "inline-flex";
  }

  function getImageSrc(img) {
    return img.currentSrc || img.src || "";
  }

  document.addEventListener(
    "mouseover",
    (ev) => {
      if (hoverEnabled === false) return;
      const target = ev.target;
      if (target === badge) return;
      if (target instanceof HTMLImageElement) {
        const src = getImageSrc(target);
        if (src.startsWith("http://") || src.startsWith("https://")) {
          currentImg = target;
          positionBadge(target);
        }
      }
    },
    true
  );

  document.addEventListener(
    "scroll",
    () => {
      if (currentImg !== null && badge.style.display !== "none") {
        positionBadge(currentImg);
      }
    },
    { passive: true }
  );

  badge.addEventListener("mouseleave", hideBadge);

  badge.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (currentImg === null) return;
    const src = getImageSrc(currentImg);
    if (src.length === 0) return;
    const title = currentImg.alt || document.title || "";
    chrome.runtime.sendMessage({
      type: "DIALFIT_OPEN_STUDIO",
      imageUrl: src,
      title,
    });
  });
})();
