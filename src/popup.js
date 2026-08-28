/* Popup: one-shot Big Boss Mode + a single per-site disable switch.
   Disabled site = the whole extension does nothing there. */
(() => {
  'use strict';

  const SUPPORTED_PROTOCOLS = ['http:', 'https:', 'file:'];
  const BADGE_TEXT = 'BB';
  const BADGE_COLOR = '#d93025';

  const hostEl = document.getElementById('host');
  const disableRow = document.getElementById('disableRow');
  const disableToggle = document.getElementById('disableToggle');
  const reloadHint = document.getElementById('reloadHint');
  const reloadBtn = document.getElementById('reloadBtn');
  const bigBossBtn = document.getElementById('bigBossBtn');
  const statusEl = document.getElementById('status');

  const showStatus = (message) => {
    statusEl.textContent = message;
    statusEl.hidden = false;
  };

  const disableControls = () => {
    disableToggle.disabled = true;
    disableRow.style.opacity = '0.5';
    bigBossBtn.disabled = true;
  };

  // Big Boss is pointless on a site where the extension is turned off.
  const reflectDisabledState = (isDisabled) => {
    bigBossBtn.disabled = isDisabled;
  };

  const markBigBossActive = () => {
    bigBossBtn.disabled = true;
    bigBossBtn.textContent = 'Big Boss active (reload to undo)';
  };

  const getDisabledHosts = async () => {
    const items = await chrome.storage.sync.get({ disabledHosts: [] });
    return Array.isArray(items.disabledHosts) ? items.disabledHosts : [];
  };

  const init = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) {
      disableControls();
      showStatus('Cannot read this tab');
      return;
    }

    let url;
    try {
      url = new URL(tab.url);
    } catch (_e) {
      disableControls();
      showStatus('This page is not supported');
      return;
    }
    if (!SUPPORTED_PROTOCOLS.includes(url.protocol)) {
      disableControls();
      showStatus('Not supported on browser pages');
      return;
    }

    const host = url.hostname;
    hostEl.textContent = host;

    const disabledHosts = await getDisabledHosts();
    const isDisabled = disabledHosts.includes(host);
    disableToggle.checked = isDisabled;
    reflectDisabledState(isDisabled);

    const badge = await chrome.action.getBadgeText({ tabId: tab.id });
    if (badge === BADGE_TEXT) markBigBossActive();

    disableToggle.addEventListener('change', async () => {
      const disabledNow = disableToggle.checked;
      try {
        const current = await getDisabledHosts();
        const next = disabledNow
          ? [...current.filter((h) => h !== host), host]
          : current.filter((h) => h !== host);
        await chrome.storage.sync.set({ disabledHosts: next });
        reflectDisabledState(disabledNow);
        reloadHint.hidden = false;
      } catch (e) {
        showStatus(`Save failed: ${e.message}`);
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
        // world MAIN: the JS Blocking handlers it clears are set by page
        // scripts, invisible from the isolated world.
        await chrome.scripting.executeScript({
          target: { tabId: tab.id, allFrames: true },
          files: ['src/big-boss.js'],
          world: 'MAIN',
        });
        await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: BADGE_COLOR });
        await chrome.action.setBadgeText({ tabId: tab.id, text: BADGE_TEXT });
        markBigBossActive();
      } catch (e) {
        showStatus(`Unlock failed: ${e.message}`);
      }
    });
  };

  init().catch((e) => {
    disableControls();
    showStatus(`Init failed: ${e.message}`);
  });
})();
