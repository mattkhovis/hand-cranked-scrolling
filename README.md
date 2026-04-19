
[![Build](https://img.shields.io/badge/build-passing-brightgreen)](https://shields.io/)


# The Hand-Cranked Scrolling

>A deliberately inconvenient browser extension that overlays a hand-crank on webpages. Turning the crank scrolls the page; stopping lets the page slip back upward.

---

## Features

- **Crank Overlay:** A draggable, resizable crank appears on any webpage.
- **Manual Scrolling:** Turn the crank clockwise to scroll down. If you stop, the page slips back up automatically.
- **Always Slipping:** The page will always slip upward unless you are actively cranking.
- **Customizable:** Adjust the crank’s size and position. Move it by dragging the header, resize from the corner.
- **Persistent Settings:** Your preferences are saved per site.
- **Extension Popup:** Quickly enable/disable the crank, set size, and position from the extension popup.

---

## Installation & Build

1. **Install dependencies:**
	```sh
	npm install
	```
2. **Build the extension:**
	```sh
	npm run build
	```
	This copies the extension files from `public/` into `dist/`.

---

## Loading the Extension (Unpacked)

1. Open your browser’s extensions page (e.g., `chrome://extensions` or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `dist/` folder.

---

## Usage

1. Click the extension icon to open the popup.
2. Use the toggle to enable/disable the crank overlay for the current page.
3. Adjust the crank’s size and position using the sliders.
4. Click **Save to page** to apply your settings.
5. On the page, drag the crank’s header to move it, or drag the corner to resize.
6. Turn the crank to scroll. If you stop, the page will slip back up.

**Note:** The crank only appears when enabled. Settings are saved per site.

---

## Technical Overview

- **Manifest v3:** Uses Chrome Extension Manifest v3.
- **Content Script:** Injects a React-based UI overlay (`content.js`) into every page.
- **Popup UI:** The popup (`popup.html`, `popup.js`) lets you control the crank’s state and settings.
- **Settings Storage:** Uses `chrome.storage.local` for persistent settings.
- **React & Vite:** Built with React, bundled by Vite.
- **Key Files:**
  - `public/content.js`: Main overlay logic and UI.
  - `public/popup.html` / `public/popup.js`: Extension popup.
  - `src/`: React components and styles.
  - `scripts/build-extension.mjs`: Build script.

---

## Development

1. **Install dependencies:**
	```sh
	npm install
	```
2. **Start development build:**
	```sh
	npm run build
	```
	(Re-run after changes, or set up a watcher.)
3. **Load the unpacked extension** as above.

---

## Scripts

- `npm run build` — Build the extension for distribution.
- `npm run test` — Run extension tests (if implemented).


---

## Security & Privacy Note

This extension requires broad permissions (including access to all URLs) in order to overlay the crank on any webpage. No user data is collected, stored, or transmitted outside your browser. All settings are stored locally using Chrome's extension storage. The codebase contains no analytics, tracking, or network requests.

If you have questions or concerns about permissions, please review the code or open an issue.

---

## Credits

Created by Matt Hovis.
