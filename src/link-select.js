/* Link-drag Select: dragging across link text creates a text selection
   instead of dragging the link. Mostly-horizontal drags select; vertical
   drags keep the native link drag.

   Algorithm ported from "Select like a Boss" (MIT, (c) 2014 Dzianis Rusak),
   with fixes from lcandy2's MV3 rewrite. See THIRD-PARTY-LICENSES.md. */
(() => {
  'use strict';

  const DRAG_THRESHOLD_PX = 3;
  const HORIZONTAL_RATIO = 0.8; // vx/vy above this counts as "selecting"
  const CLICK_SUPPRESS_MS = 111; // swallow the click right after a selection drag
  const ANCHOR_MOVE_CHECKS = 12; // mousemoves to watch for carousels moving the anchor
  const SELECTION_NUDGE_PX = 2; // start the range slightly opposite to drag direction
  const SELECTABLE_CLASS = 'slab-selecting';
  const TABLE_CELL_RE = /^T[HD]$/;

  const selection = document.getSelection();
  if (!selection) return;

  let cursor = { x: 0, y: 0 };
  let movable = null;
  let needDetermineUserSelection = true;
  let needCreateStartSelection = true;
  let userSelecting = false;
  let needStopClick = false;

  const getRangeFromPoint = (x, y) => {
    if (document.caretPositionFromPoint) {
      const p = document.caretPositionFromPoint(x, y);
      if (p && p.offsetNode) {
        const range = document.createRange();
        range.setStart(p.offsetNode, p.offset);
        return range;
      }
    }
    return document.caretRangeFromPoint ? document.caretRangeFromPoint(x, y) : null;
  };

  const getCurrentAnchor = (node) => {
    let n = node;
    while (n && n !== document.body) {
      if (n instanceof HTMLAnchorElement || n instanceof HTMLButtonElement) return n;
      n = n.parentNode;
    }
    return null;
  };

  const stopEvent = (e) => {
    e.preventDefault();
    e.stopPropagation();
    return false;
  };

  // Toggles a class that forces user-select on the pressed anchor.
  // The backing style rule is injected lazily so untouched pages stay untouched.
  const letUserSelect = (() => {
    let current = null;
    let isStyleInjected = false;
    return (node) => {
      if (node && !isStyleInjected) {
        const styleElm = document.createElement('style');
        (document.head || document.documentElement).appendChild(styleElm);
        styleElm.sheet.insertRule(
          `.${SELECTABLE_CLASS}{-webkit-user-select:text!important;user-select:text!important;outline-width:0!important;}`,
          0
        );
        isStyleInjected = true;
      }
      if (node) {
        current = node;
        current.classList.add(SELECTABLE_CLASS);
      } else if (current) {
        current.classList.remove(SELECTABLE_CLASS);
        current = null;
      }
    };
  })();

  const bindHandlers = (events, shouldBind = true) => {
    const list = Array.isArray(events) ? events : [events];
    const method = shouldBind ? 'addEventListener' : 'removeEventListener';
    list.forEach((name) => document[method](name, handlers[name], true));
  };
  const unbindHandlers = (events) => bindHandlers(events, false);

  const abortDrag = () => {
    unbindHandlers(['mousemove', 'mouseup', 'dragend', 'dragstart', 'click']);
    letUserSelect();
    selection.removeAllRanges();
  };

  const onMouseDown = (e) => {
    if (e.button !== 0) return;

    needDetermineUserSelection = true;
    needCreateStartSelection = true;
    userSelecting = false;
    needStopClick = false;
    cursor = { x: e.clientX, y: e.clientY };

    // Mousedown inside an existing selection: keep native drag of that selection.
    if (selection.type === 'Range') {
      const range = getRangeFromPoint(cursor.x, cursor.y);
      if (range && selection.getRangeAt(0).isPointInRange(range.startContainer, range.startOffset)) return;
    }

    letUserSelect();

    let target = e.target;
    if (target.nodeType === Node.TEXT_NODE) target = target.parentNode;
    if (!target) return;

    // Ctrl+drag in table cells / Alt+drag: keep native (column selection etc.).
    if ((e.ctrlKey && TABLE_CELL_RE.test(target.tagName || '')) || e.altKey) return;

    const anchor = getCurrentAnchor(target);
    if (!anchor) return;
    if (target instanceof HTMLTextAreaElement || target instanceof HTMLCanvasElement) return;
    if (target.textContent === '') return;

    const rect = anchor.getBoundingClientRect();
    movable = { n: anchor, x: Math.round(rect.left), y: Math.round(rect.top), c: 0 };
    bindHandlers(['mousemove', 'mouseup', 'dragend', 'dragstart']);
    letUserSelect(anchor);
  };

  const handlers = {
    mousemove: (e) => {
      if (movable) {
        // A draggable non-link target: user likely wants the drag, not a selection.
        if (!(movable.n instanceof HTMLAnchorElement) && movable.n.draggable) {
          movable = null;
          return abortDrag();
        }
        // Anchor moved under the cursor (carousel/slider): keep native behavior.
        if (movable.c++ < ANCHOR_MOVE_CHECKS) {
          const rect = movable.n.getBoundingClientRect();
          if (Math.round(rect.left) !== movable.x || Math.round(rect.top) !== movable.y) {
            return abortDrag();
          }
        } else {
          movable = null;
        }
      }

      const x = e.clientX;
      const y = e.clientY;

      if (needCreateStartSelection) {
        if (!e.altKey || !e.ctrlKey) selection.removeAllRanges();
        const nudge = x > cursor.x ? -SELECTION_NUDGE_PX : SELECTION_NUDGE_PX;
        const range = getRangeFromPoint(x + nudge, y);
        if (range) {
          selection.addRange(range);
          needCreateStartSelection = false;
        }
      }

      if (needDetermineUserSelection) {
        const vx = Math.abs(cursor.x - x);
        const vy = Math.abs(cursor.y - y);
        userSelecting = vy === 0 || vx / vy > HORIZONTAL_RATIO;
        if (vx > DRAG_THRESHOLD_PX || vy > DRAG_THRESHOLD_PX) {
          needDetermineUserSelection = false;
          if (userSelecting) {
            needStopClick = true;
            bindHandlers('click');
          }
        }
      }

      if (userSelecting) {
        const range = getRangeFromPoint(x, y);
        if (range) selection.extend(range.startContainer, range.startOffset);
      }
    },

    dragstart: (e) => {
      unbindHandlers('dragstart');
      if (userSelecting) return stopEvent(e);
    },

    mouseup: () => {
      unbindHandlers(['mousemove', 'mouseup', 'dragstart', 'dragend']);
      if (!userSelecting && needStopClick) needStopClick = false;
      setTimeout(() => unbindHandlers('click'), CLICK_SUPPRESS_MS);
      if (selection.type !== 'Range') letUserSelect();
    },

    dragend: () => {
      unbindHandlers(['dragend', 'mousemove', 'mouseup']);
    },

    click: (e) => {
      unbindHandlers('click');
      if (selection.type !== 'Range') letUserSelect();
      if (needStopClick) return stopEvent(e);
    },
  };

  const enableLinkSelect = () => {
    document.addEventListener('mousedown', onMouseDown, true);
  };

  // Per-site Disable: skip this frame if its host is on the disabled list.
  // On any storage failure, fall back to the default state (enabled).
  try {
    chrome.storage.sync.get({ disabledHosts: [] }, (items) => {
      if (chrome.runtime.lastError) {
        enableLinkSelect();
        return;
      }
      const disabledHosts = Array.isArray(items.disabledHosts) ? items.disabledHosts : [];
      if (!disabledHosts.includes(location.hostname)) enableLinkSelect();
    });
  } catch (_e) {
    enableLinkSelect();
  }
})();
