/* Diagnostic probe. Paste into the DevTools console on a page where text
   will not select, or will not copy cleanly. Prints which mechanism the
   page uses, in CONTEXT.md's terms, so the fix goes to the right place.

   Not shipped with the extension — a dev tool, pasted by hand. Run it in
   the page's MAIN world (the console's default top context), or the
   on-property handlers stay invisible. If the content sits in an iframe,
   pick that frame in the console's context dropdown first.

   Select the text you care about first when you can; the probe then tests
   exactly that. Otherwise it picks the longest few runs of visible text on
   the page. It tests several samples because blockers are often registered
   on one container, and a sample from the wrong part of the DOM reads as
   clean — a false all-clear is the one answer worth nothing here.

   Side effects, held to what a behaviour test needs: it dispatches
   synthetic events at each sample (a page can react to those), scrolls
   samples into view, and moves the selection while testing. */
(() => {
  'use strict';

  // Same properties big-boss.js clears. Hand-synced; the probe only reads.
  const BLOCKING_HANDLER_PROPS = [
    'onselectstart', 'onmousedown', 'onmouseup', 'ondragstart',
    'oncontextmenu', 'onkeydown', 'oncopy', 'oncut',
  ];
  const SELECTION_EVENTS = ['selectstart', 'mousedown', 'contextmenu', 'dragstart'];
  const MOUSE_EVENTS = ['mousedown', 'mouseup', 'contextmenu', 'dragstart'];
  const CLIPBOARD_EVENTS = ['copy', 'cut'];
  const SKIP_TAGS = ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'OPTION'];
  const CHROME_SELECTOR = 'footer, nav, header, aside';
  const MAX_SAMPLES = 5;
  // Clipboard listeners are usually registered on one content container, so
  // they only fire for events raised from inside it. The longest few runs of
  // text can all sit outside that container (on vocus.cc the article body
  // ranks 11th behind recommendation cards), so the copy check sweeps far
  // wider than the others — a synthetic ClipboardEvent is cheap and a page
  // cannot act on it beyond reading the selection.
  const CLIPBOARD_SWEEP = 60;
  const MIN_SAMPLE_LEN = 20;
  const LABEL_WIDTH = 27;
  const SRC_LEN = 120;

  const lines = [];
  const hits = [];
  const say = (text) => lines.push(text);
  const clip = (text, len) => (text.length > len ? `${text.slice(0, len)}…` : text);
  const row = (name, hit, detail) => {
    if (hit) hits.push(name);
    say(`${hit ? '[HIT]' : '[ - ]'} ${name.padEnd(LABEL_WIDTH)} ${detail}`);
  };
  const describe = (el) => {
    const cls = typeof el.className === 'string' && el.className.trim()
      ? `.${el.className.trim().split(/\s+/)[0]}`
      : '';
    return `<${el.tagName.toLowerCase()}${cls}>`;
  };

  // --- picking samples ---------------------------------------------------
  // Ranked by the length of an element's own text nodes, not by a tag
  // whitelist: sites put body text in bare divs and spans as often as in
  // <p> (interview.tw does both), and a whitelist reads those as clean.
  // checkVisibility keeps hidden menus and collapsed tables of contents out.
  const ownTextLength = (el) => [...el.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .reduce((total, node) => total + node.data.trim().length, 0);

  const asRange = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range;
  };

  // Cheap text measure first, then the two filters that cost layout.
  const rankedCandidates = () => [...document.querySelectorAll('*')]
    .filter((el) => !SKIP_TAGS.includes(el.tagName))
    .map((el) => ({ el, len: ownTextLength(el) }))
    .filter(({ len }) => len >= MIN_SAMPLE_LEN)
    .sort((a, b) => b.len - a.len)
    .filter(({ el }) => !el.closest(CHROME_SELECTOR))
    .filter(({ el }) => (el.checkVisibility ? el.checkVisibility() : true))
    .slice(0, CLIPBOARD_SWEEP)
    .map(({ el }) => ({ el, range: asRange(el) }));

  const asElement = (node) =>
    !node ? null : node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;

  const selection = window.getSelection();
  const userRange = selection && selection.rangeCount && selection.toString().trim()
    ? selection.getRangeAt(0)
    : null;
  const candidates = userRange
    ? [{ el: asElement(userRange.commonAncestorContainer), range: userRange }].filter((s) => s.el)
    : rankedCandidates();
  const samples = candidates.slice(0, MAX_SAMPLES);

  say('=== select-like-a-boss probe ===');
  say(`url     ${location.href}`);

  if (!samples.length) {
    say('found no visible text to test.');
    say('  Select the text you care about by hand and run again. If there is');
    say('  nothing to select at all, the page may draw its text as canvas or');
    say('  images (Unselectable Text — out of scope for this extension), or');
    say('  the content has not loaded yet, or it sits in an iframe (pick that');
    say('  frame in the console context dropdown).');
    const report = lines.join('\n');
    window.__probeReport = report;
    console.log(report);
    return;
  }

  // Sets the selection so page handlers see one, but reports the range's
  // own text: Selection.toString() comes back empty for user-select: none
  // content, which is exactly the content this tool gets pointed at.
  const select = (sample) => {
    selection.removeAllRanges();
    selection.addRange(sample.range);
    return sample.range.toString();
  };

  say(`samples ${samples.length}${userRange ? ' from your selection' : ` of ${candidates.length} auto-picked, longest visible text`}`);
  say(`text    "${clip(select(samples[0]).trim(), 60)}"`);
  for (const sample of samples.slice(1)) {
    say(`        also ${describe(sample.el)} "${clip(select(sample).trim(), 40)}"`);
  }
  say('');

  // --- CSS Blocking -------------------------------------------------------
  const unselectableAncestor = (el) => {
    for (let node = el; node; node = node.parentElement) {
      if (getComputedStyle(node).userSelect === 'none') return node;
    }
    return null;
  };
  const styled = samples
    .map((sample) => ({ sample, node: unselectableAncestor(sample.el) }))
    .filter(({ node }) => node);
  row('CSS Blocking', styled.length > 0,
    styled.length
      ? `user-select: none on ${describe(styled[0].node)} (${styled.length}/${samples.length} samples)`
      : `user-select: ${getComputedStyle(samples[0].el).userSelect} on every sample`);

  // --- JS Blocking, on-property ------------------------------------------
  const onProps = [];
  for (const [label, target] of [
    ['window', window], ['document', document],
    ['html', document.documentElement], ['body', document.body],
  ]) {
    for (const prop of BLOCKING_HANDLER_PROPS) {
      if (target && target[prop]) {
        onProps.push(`${label}.${prop} = ${clip(String(target[prop]).replace(/\s+/g, ' '), SRC_LEN)}`);
      }
    }
  }
  row('JS Blocking (on-prop)', onProps.length > 0,
    onProps.length ? `${onProps.length} set` : 'none set');
  for (const line of onProps) say(`      ${line}`);

  // --- JS Blocking, behaviour (catches addEventListener too) --------------
  const dispatch = (el, type) => {
    const event = MOUSE_EVENTS.includes(type)
      ? new MouseEvent(type, { bubbles: true, cancelable: true, button: type === 'contextmenu' ? 2 : 0 })
      : new Event(type, { bubbles: true, cancelable: true });
    el.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const cancelled = new Set();
  for (const sample of samples) {
    for (const type of SELECTION_EVENTS.filter((t) => dispatch(sample.el, t))) cancelled.add(type);
  }
  row('JS Blocking (behaviour)', cancelled.size > 0,
    cancelled.size ? `cancelled: ${[...cancelled].join(', ')}` : 'nothing cancelled');

  // --- Overlay stealing the mouse -----------------------------------------
  // Per-line boxes, not the bounding box: on wrapped text the bounding
  // centre can land between lines, and elementFromPoint only answers for
  // points inside the viewport. behavior instant beats a page-level
  // scroll-behavior: smooth (vocus.cc has one), which would leave the
  // measurement below reading the old scroll position.
  const overlayOn = (sample) => {
    // inline too: samples can sit in a horizontally scrolled carousel.
    sample.el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const box = [...sample.range.getClientRects()].find((rect) => {
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      return rect.width > 0 && x >= 0 && y >= 0 && x < window.innerWidth && y < window.innerHeight;
    });
    if (!box) return undefined;
    const onTop = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    if (!onTop || onTop === sample.el) return null;
    // An ancestor is not an overlay: a real stretched link is an empty
    // anchor sitting over the text, so it holds none of the text itself.
    if (sample.el.contains(onTop) || onTop.contains(sample.el)) return null;
    return onTop;
  };
  const overlays = samples.map(overlayOn);
  const covering = overlays.find((result) => result);
  row('Overlay', !!covering,
    covering ? `${describe(covering)} sits on top of the text`
      : overlays.every((result) => result === undefined) ? 'no line box on screen, skipped'
        : 'text is the topmost element');

  // --- Clipboard Hijacking -------------------------------------------------
  for (const type of CLIPBOARD_EVENTS) {
    const rewrites = [];
    let cancelledWithoutData = false;
    for (const sample of candidates) {
      const selected = select(sample);
      const data = new DataTransfer();
      const event = new ClipboardEvent(type, {
        clipboardData: data, bubbles: true, cancelable: true,
      });
      sample.el.dispatchEvent(event);
      const wrote = data.getData('text/plain');
      if (wrote) rewrites.push(wrote.startsWith(selected) ? wrote.slice(selected.length) : wrote);
      else if (event.defaultPrevented) cancelledWithoutData = true;
    }
    row(`Clipboard Hijacking (${type})`, rewrites.length > 0 || cancelledWithoutData,
      rewrites.length
        ? `page rewrote it, added ${JSON.stringify(clip(rewrites[0], SRC_LEN))} (${rewrites.length}/${candidates.length})`
        : cancelledWithoutData ? 'page cancelled it without writing data'
          : `untouched across ${candidates.length} places`);
  }

  // --- verdict --------------------------------------------------------------
  say('');
  say(hits.length ? `verdict: ${hits.join(' + ')}` : 'verdict: nothing detected');
  if (!hits.length) {
    say('  Sites can attach handlers late (vocus.cc does) — let the page finish');
    say('  loading and run again. Selecting the exact text first also helps: a');
    say('  blocker on a container only fires for events from inside it.');
  }

  if (userRange) {
    selection.removeAllRanges();
    selection.addRange(userRange);
  } else {
    selection.removeAllRanges();
    samples[0].el.scrollIntoView({ block: 'center', behavior: 'instant' });
  }

  const report = lines.join('\n');
  window.__probeReport = report;
  console.log(report);
  console.log('(copy(__probeReport) puts this on the clipboard)');
})();
