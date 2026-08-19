# select-like-a-boss

[繁體中文](./README.zh-Hant.md)

A personal Chrome extension (Manifest V3) that makes any visible page text
selectable — link text, and text that a site tries to block.

![icon](./icons/icon128.png)

## What it does

Two independent features:

- **Link-drag Select** — always on. Dragging across link text selects the
  text instead of dragging the link. A mostly-horizontal drag selects; a
  vertical drag keeps the native link drag.
- **Big Boss Mode** — on demand. Click the toolbar icon, then the button,
  to force-unlock text on the current page: it defeats CSS `user-select:
  none` and lets the mouse fall through stretched-link overlays. One-shot —
  a reload restores the page to normal.

Some blocking cannot be beaten: text drawn to `<canvas>`, images, or
scrambled fonts is not real text, so no extension can select it.

## Install

1. Open `chrome://extensions`
2. Turn on **Developer mode** (top right)
3. Click **Load unpacked** and pick this folder
4. Pin the extension so its icon shows in the toolbar

## Use

- **Selecting link text**: just drag across it — nothing to click.
- **A page blocks selection**: click the icon → **⚡ Big Boss Mode**. The
  icon shows a "BB" badge while active. Reload to undo.
- **The extension breaks a site**: click the icon → tick **Disable on this
  site**, then reload. The whole extension goes dormant on that host.

## How it works

- `src/link-select.js` — content script for Link-drag Select. Algorithm
  ported from the original "Select like a Boss" (see
  [THIRD-PARTY-LICENSES.md](./THIRD-PARTY-LICENSES.md)).
- `src/big-boss.css` — the Big Boss stylesheet, injected per-tab with
  `origin: 'USER'` so it outranks the page's own `!important` rules.
- `src/popup.*` — the toolbar popup: Big Boss button + per-site disable.

## Notes

- Zero build step. Plain JavaScript, no bundler, no framework.
- No automated tests; changes are checked against
  [VERIFICATION.md](./VERIFICATION.md).
- Domain glossary lives in [CONTEXT.md](./CONTEXT.md).
