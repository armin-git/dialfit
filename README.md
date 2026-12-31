# DIALFIT — Horology Fitting Studio

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

Try wristwatches, straps, and bracelets **on your own wrist before you buy** — powered directly by **Pollinations** image-editing models in the browser, with a companion **Chrome / Edge Manifest V3 browser extension**.

- **Live Studio:** https://armin-git.github.io/dialfit/
- **Repository:** https://github.com/armin-git/dialfit
- **Quest:** `#23943` (*Try it on before you buy*)

---

## What Makes DIALFIT Different

- **Built specifically for watches & straps** — compare case diameter (`34mm`–`44mm`), metal finish, and strap tone against your wrist size (`15 cm`–`21 cm`) and skin tone.
- **Two-image real AI try-on** — sends both your wrist photo and the product photo directly to `POST https://gen.pollinations.ai/v1/images/edits` using Quest-credit-eligible multi-reference models (`microsoft/mai-image-2.7-flash` sharp default, `black-forest-labs/flux.2-klein-4b`, `black-forest-labs/flux.2-flex`).
- **Interactive Before / After split slider + 1.6× zoom loupe** — drag smoothly across your bare wrist vs. the rendered try-on.
- **30-day local cache (IndexedDB) + comparison tray** — saves up to 8 renders and critiques privately in your browser, automatically expires entries after 30 days, and lets you compare any two side-by-side or export a PNG sheet.
- **Optional AI Fit & Style Critique** — one-click read from `openai/gpt-6-luna` on lug-to-wrist proportion, metal harmony, and occasion fit (strict JSON validation, no fabricated scores).
- **Private & browser-only** — zero third-party backend; uploaded/camera wrist photos stay in browser memory and are sent directly to Pollinations only when you click **Try It On My Wrist**.

---

## Install the Browser Extension (Chrome / Edge MV3)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder in this repository.
4. Visit any watch or jewelry store:
   - **Hover** over any large product photo and click **Try on Wrist**, OR
   - **Right-click** any image and choose **Try on my wrist with DIALFIT**, OR
   - Open the **DIALFIT popup** to pick from all product images detected on the page.

The studio opens prefilled with the product photo, title, and auto-detected case diameter (e.g. `38mm`, `42mm`).

---

## Real Output Example (`microsoft/mai-image-2.7-flash`)

| Before (`assets/wrist-light.png`) | Watch (`assets/watch-field-38.png`) | After (`assets/sample-tryon.png`) |
| :---: | :---: | :---: |
| <img src="assets/wrist-light.png" width="220" alt="Bare wrist reference"> | <img src="assets/watch-field-38.png" width="220" alt="Field watch reference"> | <img src="assets/sample-tryon.png" width="220" alt="Rendered virtual try-on"> |

---

## Honest Note

AI renders are visual style previews only — they are **not** a millimeter-accurate sizing or lug-to-lug measurement guarantee.
