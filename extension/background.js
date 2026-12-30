const STUDIO_URL = "https://armin-git.github.io/dialfit/";
const MENU_ID = "dialfit-try-on-wrist";

function detectCaseSize(text) {
  const match = String(text || "").match(/\b(3[2-9]|4[0-9])\s?mm\b/i);
  return match ? `${match[1]}mm` : "";
}

function buildStudioUrl(imageUrl, pageTitle) {
  const url = new URL(STUDIO_URL);
  if (imageUrl) url.searchParams.set("productImg", imageUrl);
  if (pageTitle) url.searchParams.set("productTitle", pageTitle.slice(0, 64));
  const size = detectCaseSize(pageTitle);
  if (size) url.searchParams.set("productSize", size);
  return url.toString();
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Try on my wrist with DIALFIT",
    contexts: ["image"],
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || !info.srcUrl) return;
  const target = buildStudioUrl(info.srcUrl, tab?.title || "");
  chrome.tabs.create({ url: target });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "DIALFIT_OPEN_STUDIO" && message.imageUrl) {
    const title = message.title || sender?.tab?.title || "";
    const url = buildStudioUrl(message.imageUrl, title);
    chrome.tabs.create({ url });
    sendResponse({ ok: true });
  }
});
