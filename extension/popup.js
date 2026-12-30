const STUDIO_URL = "https://armin-git.github.io/dialfit/";
const pageTitleEl = document.getElementById("pageTitle");
const imageGridEl = document.getElementById("imageGrid");
const openBtn = document.getElementById("openBtn");
const hoverToggle = document.getElementById("hoverToggle");

let selectedSrc = "";
let tabTitle = "";

chrome.storage.sync.get({ hoverBadge: true }, (items) => {
  hoverToggle.checked = items.hoverBadge !== false;
});

hoverToggle.addEventListener("change", () => {
  chrome.storage.sync.set({ hoverBadge: hoverToggle.checked });
});

function detectCaseSize(text) {
  const match = String(text || "").match(/\b(3[2-9]|4[0-9])\s?mm\b/i);
  return match ? `${match[1]}mm` : "";
}

function renderImages(urls) {
  imageGridEl.innerHTML = "";
  if (urls.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "No large product images found on this page. Right-click any watch image instead.";
    imageGridEl.appendChild(empty);
    openBtn.disabled = true;
    return;
  }

  urls.slice(0, 12).forEach((src, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = index === 0 ? "thumb selected" : "thumb";
    const img = document.createElement("img");
    img.src = src;
    img.alt = "Detected product";
    btn.appendChild(img);
    btn.addEventListener("click", () => {
      imageGridEl.querySelectorAll(".thumb").forEach((el) => el.classList.remove("selected"));
      btn.classList.add("selected");
      selectedSrc = src;
      openBtn.disabled = false;
    });
    imageGridEl.appendChild(btn);
  });

  selectedSrc = urls[0];
  openBtn.disabled = false;
}

openBtn.addEventListener("click", () => {
  if (selectedSrc.length === 0) return;
  const target = new URL(STUDIO_URL);
  target.searchParams.set("productImg", selectedSrc);
  if (tabTitle.length > 0) target.searchParams.set("productTitle", tabTitle.slice(0, 64));
  const size = detectCaseSize(tabTitle);
  if (size.length > 0) target.searchParams.set("productSize", size);
  chrome.tabs.create({ url: target.toString() });
});

chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
  const tab = tabs[0];
  if (!tab || !tab.id) {
    pageTitleEl.textContent = "Open a shopping page to detect watches.";
    renderImages([]);
    return;
  }
  tabTitle = tab.title || "";
  pageTitleEl.textContent = tabTitle || tab.url || "Current tab";

  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const seen = new Set();
        const found = [];
        document.querySelectorAll("img").forEach((img) => {
          const rect = img.getBoundingClientRect();
          const src = img.currentSrc || img.src || "";
          if (rect.width >= 150 && rect.height >= 150 && /^https?:\/\//.test(src) && seen.has(src) === false) {
            seen.add(src);
            found.push(src);
          }
        });
        return found;
      },
    });
    const urls = results?.[0]?.result || [];
    renderImages(urls);
  } catch {
    renderImages([]);
  }
});
