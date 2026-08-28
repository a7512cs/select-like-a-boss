# select-like-a-boss

Personal Chrome extension (Manifest V3). Vanilla JS, zero build step.
Load via chrome://extensions → Developer mode → Load unpacked.

## Rules

- No automated tests in this repo. The global TDD / 80% coverage rule does
  NOT apply — owner-approved exception. Verify changes with VERIFICATION.md.
- Glossary lives in CONTEXT.md — use its terms in code and docs.
- A new site that will not select or copy: ask the owner for a
  `tools/probe.js` report before reading the page or guessing. It names
  the mechanism in one step.
- Keep it zero-build: no npm, no bundler, no TypeScript, no framework.
- v1 scope: Link-drag Select + Big Boss Mode (Selection Unlock via CSS,
  clearing on-property JS Blocking, plus Clean Copy). addEventListener
  countermeasures are limited to clipboard events; the ones for JS
  Blocking stay deferred until a real site needs them.

## Layout

- `manifest.json` — MV3 manifest
- `src/link-select.js` — Link-drag Select content script; algorithm ported
  from the MIT original (see THIRD-PARTY-LICENSES.md)
- `src/big-boss.css` — Big Boss Mode stylesheet, inserted per-tab on demand
  with `origin: 'USER'` (outranks page `!important`)
- `src/big-boss.js` — Big Boss Mode script, run per-tab on demand in the
  MAIN world; clears on-property JS Blocking handlers and stops Clipboard
  Hijacking
- `src/popup.*` — toolbar popup: per-site toggle + Big Boss button
- `tools/probe.js` — diagnostic, not shipped: paste into the DevTools
  console on a blocked page and it names the mechanism in CONTEXT.md's
  terms, so a new site takes one look instead of a console session
- `icons/` — generated PNGs
