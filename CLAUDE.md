# select-like-a-boss

Personal Chrome extension (Manifest V3). Vanilla JS, zero build step.
Load via chrome://extensions → Developer mode → Load unpacked.

## Rules

- No automated tests in this repo. The global TDD / 80% coverage rule does
  NOT apply — owner-approved exception. Verify changes with VERIFICATION.md.
- Glossary lives in CONTEXT.md — use its terms in code and docs.
- Keep it zero-build: no npm, no bundler, no TypeScript, no framework.
- v1 scope: Link-drag Select + Big Boss Mode (CSS-based Selection Unlock).
  Countermeasures for JS Blocking are deliberately deferred until a real
  site needs them.

## Layout

- `manifest.json` — MV3 manifest
- `src/link-select.js` — Link-drag Select content script; algorithm ported
  from the MIT original (see THIRD-PARTY-LICENSES.md)
- `src/big-boss.css` — Big Boss Mode stylesheet, inserted per-tab on demand
  with `origin: 'USER'` (outranks page `!important`)
- `src/popup.*` — toolbar popup: per-site toggle + Big Boss button
- `icons/` — generated PNGs
