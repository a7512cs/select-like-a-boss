# select-like-a-boss

[English](./README.md)

一個自用的 Chrome 擴充功能（Manifest V3），讓網頁上任何看得到的文字都能選取
——包含連結文字，以及網站刻意封鎖選取的文字。

![icon](./icons/icon128.png)

## 功能

兩個互相獨立的功能：

- **連結選取（Link-drag Select）** — 常駐開啟。在連結文字上拖曳會選取文字，
  而不是拖曳連結。橫向拖＝選字，縱向拖＝保留原生的拖連結行為。
- **Big Boss Mode** — 手動觸發。點工具列圖示，再按按鈕，就會強制解鎖當前頁面
  的文字：破解 CSS `user-select: none`、清掉防複製腳本攔截選取（連帶右鍵、
  Ctrl+C）用的 handler、擋掉網站在你複製的內容後面偷加網址，並讓滑鼠穿過
  「整卡可點」的隱形連結。一次性——重新整理後頁面即恢復原狀。

## 安裝

1. 開啟 `chrome://extensions`
2. 開啟右上角的**開發人員模式**
3. 按**載入未封裝項目**，選這個資料夾
4. 把擴充功能釘選到工具列，方便看到圖示

## 使用

- **選取連結文字**：直接拖曳過去即可，不用先點任何東西。
- **頁面禁止選取時**：點圖示 → **⚡ Big Boss Mode**。啟用中圖示會顯示「BB」
  徽章，重新整理即還原。
- **擴充功能把某網站弄壞時**：點圖示 → 勾選 **Disable on this site**，然後重新
  整理。整個擴充功能會在該網站停用。
- **連 Big Boss Mode 都解不掉時**：先診斷，對策才有地方放。
  1. 先選取複製不了的那段文字（如果那頁還選得動的話）。
  2. 開 DevTools → Console，把 `tools/probe.js` 整份貼上，按 Enter。
  3. 執行 `copy(__probeReport)` 把報告複製走。
  4. 把報告貼進這個 repo 的 Claude Code session。它會指名是哪一種機制，
     對策就不用猜。

## 運作原理

- `src/link-select.js` — 連結選取的 content script。演算法移植自原版
  「Select like a Boss」（見 [THIRD-PARTY-LICENSES.md](./THIRD-PARTY-LICENSES.md)）。
- `src/big-boss.css` — Big Boss 的樣式表，以 `origin: 'USER'` 逐分頁注入，
  優先權高於網站自己的 `!important` 規則。
- `src/big-boss.js` — Big Boss 的腳本，逐分頁注入頁面的 MAIN world，清除
  on-property 形式的 JS Blocking handler，並攔下改寫剪貼簿的 copy listener。
- `src/popup.*` — 工具列彈出視窗：Big Boss 按鈕 + 單站停用開關。

## 備註

- 零建置。純 JavaScript，無打包工具、無框架。
- `tools/probe.js` 是開發用的診斷工具，不隨擴充功能出貨；用法見上面「使用」。
- 沒有自動化測試；變更以 [VERIFICATION.md](./VERIFICATION.md) 手動驗證。
- 領域詞彙表在 [CONTEXT.md](./CONTEXT.md)。
