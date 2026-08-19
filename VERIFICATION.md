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

- [ ] https://interview.tw/c/Vemx : interview text is NOT selectable by default
- [ ] Click icon → Big Boss button → text becomes selectable and copyable
- [ ] Icon shows the "BB" badge while active; button shows the active label
- [ ] Reload the page → selection is blocked again, badge is gone

## Per-site Disable

- [ ] Toggle off on one site → after reload, link-drag select is off there
- [ ] Other sites are unaffected; toggling back on restores behavior
- [ ] chrome:// pages: popup shows "不支援" and controls are disabled

## Do-not-break list

- [ ] Google Docs: typing, selecting, and drag-select work normally
- [ ] Notion: drag-and-drop of blocks still works
