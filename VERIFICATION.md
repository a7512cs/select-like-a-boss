# Manual Verification Checklist

This repo has no automated tests (see CLAUDE.md). Run this checklist after
any change to core logic. Load via chrome://extensions → Load unpacked.

## Link-drag Select

- [ ] On google.com results: drag horizontally across a link → text gets
      selected, the link does not drag and does not open on release
- [ ] Same link: drag vertically → native link drag still works
- [ ] Same link: plain click still opens it
- [ ] Select some plain text, then drag the selected text → native drag of
      the selection still works
- [ ] Ctrl+drag inside a table cell, or Alt+drag → native behavior preserved

## Big Boss Mode

CSS Blocking site:

- [ ] https://interview.tw/c/Vemx : interview text is NOT selectable by default
- [ ] Click icon → Big Boss button → text becomes selectable and copyable

JS Blocking site (WP Content Copy Protection plugin):

- [ ] https://vivianexplore.tw/taiwan-resorts/ : by default drag-select does
      nothing, right click is blocked, Ctrl+C shows a "not allowed" message
- [ ] Click icon → Big Boss button → drag-select, right click and Ctrl+C
      all work again

Clipboard Hijacking site:

- [ ] https://vocus.cc/article/69fa0108fd897800012f08d1 : copy a sentence
      from the article → the paste has the article URL appended
- [ ] Click icon → Big Boss button → copy the same sentence → the paste is
      just the sentence

All three sites:

- [ ] Icon shows the "BB" badge while active; button shows the active label
- [ ] Reload the page → the site's blocking is back, badge is gone

## Per-site Disable

- [ ] Check "在此網站停用" → Big Boss button greys out immediately
- [ ] After reload, link-drag select no longer runs on that site
- [ ] Other sites are unaffected; unchecking restores behavior after reload
- [ ] chrome:// pages: popup shows "不支援" and controls are disabled

## Do-not-break list

- [ ] Google Docs: typing, selecting, and drag-select work normally
- [ ] Notion: drag-and-drop of blocks still works
