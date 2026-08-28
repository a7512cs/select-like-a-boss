# Select like a Boss

A personal Chrome extension that makes any visible page text selectable: link text, and text a site blocks from selection.

## Language

**Link-drag Select**:
Dragging across link text creates a text selection instead of dragging the link.
_Avoid_: link selection, drag select

**Selection Blocking**:
Anything a site does to stop the user from selecting visible text.
_Avoid_: copy protection (that is about copying, not selecting)

**Selection Unlock**:
Defeating Selection Blocking so visible text becomes selectable again.
_Avoid_: bypass, crack

**CSS Blocking**:
Selection Blocking done purely with styles, no scripts involved. What interview.tw uses.

**JS Blocking**:
Selection Blocking done by page scripts swallowing selection-related events.

**Clipboard Hijacking**:
A page rewriting what a copy puts on the clipboard, e.g. appending its own URL to the copied text. What vocus.cc does. Selecting still works; only the paste is dirty.

**Clean Copy**:
Stopping Clipboard Hijacking so a copy yields exactly the selected text.

**Unselectable Text**:
Text that is not real DOM text (canvas, images, scrambled fonts). No extension can select it; out of scope.

**Per-site Disable**:
Turning all extension features off for one site. The extension is on everywhere by default.
_Avoid_: blacklist, blocklist

**Big Boss Mode**:
A one-shot action that applies Selection Unlock and Clean Copy to the current page. It does not persist: a reload or revisit returns the page to normal.
_Avoid_: enhanced mode, injection mode, force mode
