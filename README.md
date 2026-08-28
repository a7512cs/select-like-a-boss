# select-like-a-boss

[繁體中文](./README-zh.md)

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
  none`, clears the script handlers that copy-protection plugins use to
  swallow selection (and right click / Ctrl+C), stops sites from appending
  their URL to what you copy, and lets the mouse fall through
  stretched-link overlays. One-shot — a reload restores the page to
  normal.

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
- **Big Boss Mode does not fix the page**: diagnose it first, so the fix
  has somewhere to go.
  1. Select the text you cannot copy, if the page lets you select at all.
  2. Open DevTools → Console, paste all of `tools/probe.js`, press Enter.
  3. Run `copy(__probeReport)` to take the report.
  4. Paste the report into a Claude Code session in this repo. It names
     the mechanism, so the countermeasure goes to the right place.

## How it works

- `src/link-select.js` — content script for Link-drag Select. Algorithm
  ported from the original "Select like a Boss" (see
  [THIRD-PARTY-LICENSES.md](./THIRD-PARTY-LICENSES.md)).
- `src/big-boss.css` — the Big Boss stylesheet, injected per-tab with
  `origin: 'USER'` so it outranks the page's own `!important` rules.
- `src/big-boss.js` — the Big Boss script, run per-tab in the page's MAIN
  world; clears the on-property handlers that block selection, and stops
  the copy listeners that rewrite the clipboard.
- `src/popup.*` — the toolbar popup: Big Boss button + per-site disable.

## Notes

- Zero build step. Plain JavaScript, no bundler, no framework.
- `tools/probe.js` is a diagnostic dev tool, not shipped with the
  extension. See **Use** above for how to run it.
- No automated tests; changes are checked against
  [VERIFICATION.md](./VERIFICATION.md).
- Domain glossary lives in [CONTEXT.md](./CONTEXT.md).
