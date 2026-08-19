/* Popup: per-site toggle for Link-drag Select + one-shot Big Boss Mode. */
(() => {
  'use strict';

  const SUPPORTED_PROTOCOLS = ['http:', 'https:', 'file:'];
  const BADGE_TEXT = 'BB';
  const BADGE_COLOR = '#d93025';

  const hostEl = document.getElementById('host');
  const toggleRow = document.getElementById('toggleRow');
  const siteToggle = document.getElementById('siteToggle');
  const reloadHint = document.getElementById('reloadHint');
  const reloadBtn = document.getElementById('reloadBtn');
  const bigBossBtn = document.getElementById('bigBossBtn');
  const statusEl = document.getElementById('status');

  const showStatus = (message) => {
    statusEl.textContent = message;
    statusEl.hidden = false;
  };

  const disableAll = () => {
    siteToggle.disabled = true;
    toggleRow.style.opacity = '0.5';
    bigBossBtn.disabled = true;
  };

  const markBigBossActive = () => {
    bigBossBtn.disabled = true;
    bigBossBtn.textContent = 'Big Boss 已啟用（重整可還原）';
  };

  const getDisabledHosts = async () => {
    const items = await chrome.storage.sync.get({ disabledHosts: [] });
    return Array.isArray(items.disabledHosts) ? items.disabledHosts : [];
  };

  const init = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) {
      disableAll();
      showStatus('無法讀取此分頁');
      return;
    }

    let url;
    try {
      url = new URL(tab.url);
    } catch (_e) {
      disableAll();
      showStatus('此頁面不支援');
      return;
    }
    if (!SUPPORTED_PROTOCOLS.includes(url.protocol)) {
      disableAll();
      showStatus('此頁面不支援（瀏覽器內建頁面）');
      return;
    }

    const host = url.hostname;
    hostEl.textContent = host;

    const disabledHosts = await getDisabledHosts();
    siteToggle.checked = !disabledHosts.includes(host);

    const badge = await chrome.action.getBadgeText({ tabId: tab.id });
    if (badge === BADGE_TEXT) markBigBossActive();

    siteToggle.addEventListener('change', async () => {
      try {
        const current = await getDisabledHosts();
        const next = siteToggle.checked
          ? current.filter((h) => h !== host)
          : [...current.filter((h) => h !== host), host];
        await chrome.storage.sync.set({ disabledHosts: next });
        reloadHint.hidden = false;
      } catch (e) {
        showStatus(`儲存失敗：${e.message}`);
      }
    });

    reloadBtn.addEventListener('click', () => {
      chrome.tabs.reload(tab.id);
      window.close();
    });

    bigBossBtn.addEventListener('click', async () => {
      try {
        await chrome.scripting.insertCSS({
          target: { tabId: tab.id, allFrames: true },
          files: ['src/big-boss.css'],
          origin: 'USER',
        });
        await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: BADGE_COLOR });
        await chrome.action.setBadgeText({ tabId: tab.id, text: BADGE_TEXT });
        markBigBossActive();
      } catch (e) {
        showStatus(`解鎖失敗：${e.message}`);
      }
    });
  };

  init().catch((e) => {
    disableAll();
    showStatus(`初始化失敗：${e.message}`);
  });
})();
