/* Big Boss Mode, JS step: Selection Unlock + Clean Copy.

   Two kinds of page script get in the way:
   - JS Blocking through on-properties. The "WP Content Copy Protection"
     WordPress plugin assigns document.onmousedown = () => false, so a
     selection can never start. Clearing those properties unlocks the page.
   - Clipboard Hijacking through a 'copy' listener that rewrites
     clipboardData. vocus.cc appends the article URL to everything you copy.

   Must run in the page's MAIN world: handlers assigned by page scripts are
   invisible from the content-script isolated world. One-shot by design —
   a reload brings the page's handlers back.

   Trade-off: a page's own legit handlers go too — the on-properties below,
   and any copy / cut listener, a code block's copy button included. */
(() => {
  'use strict';

  // The on-properties copy-protection scripts abuse. onselectstart /
  // onmousedown / ondragstart block selecting; oncontextmenu / onkeydown /
  // oncopy / oncut block copying what was selected; onmouseup covers
  // blockers that clear the selection after the fact.
  const BLOCKING_HANDLER_PROPS = [
    'onselectstart',
    'onmousedown',
    'onmouseup',
    'ondragstart',
    'oncontextmenu',
    'onkeydown',
    'oncopy',
    'oncut',
  ];

  // Events a page rewrites to smuggle its own text into your clipboard.
  const HIJACKED_CLIPBOARD_EVENTS = ['copy', 'cut'];

  const targets = [window, document, document.documentElement, document.body];

  for (const target of targets) {
    if (!target) continue;
    for (const prop of BLOCKING_HANDLER_PROPS) {
      target[prop] = null;
    }
  }

  // Kill the event at window capture, the first stop of the propagation
  // path, so no page listener runs. Nothing then calls preventDefault, so
  // the browser's own copy puts the plain selection on the clipboard. Only
  // misses a page listener sitting on window capture itself — none seen yet.
  for (const type of HIJACKED_CLIPBOARD_EVENTS) {
    window.addEventListener(type, (e) => e.stopImmediatePropagation(), true);
  }
})();
