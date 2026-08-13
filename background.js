const WHITELIST_RULE_ID_START = 100000;

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    enabled: true,
    totalBlocked: 0,
    whitelist: []
  });
});

// Track total blocked count via debug event (available in developer/unpacked mode)
if (chrome.declarativeNetRequest.onRuleMatchedDebug) {
  chrome.declarativeNetRequest.onRuleMatchedDebug.addListener(() => {
    chrome.storage.local.get(['totalBlocked'], (data) => {
      chrome.storage.local.set({ totalBlocked: (data.totalBlocked || 0) + 1 });
    });
  });
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'getState') {
    chrome.storage.local.get(['enabled', 'totalBlocked', 'whitelist'], sendResponse);
    return true;
  }

  if (message.type === 'toggle') {
    const enabled = message.enabled;
    chrome.storage.local.set({ enabled });
    if (enabled) {
      chrome.declarativeNetRequest.updateEnabledRulesets(
        { enableRulesetIds: ['block_ads'], disableRulesetIds: [] },
        () => sendResponse({ ok: true })
      );
    } else {
      chrome.declarativeNetRequest.updateEnabledRulesets(
        { disableRulesetIds: ['block_ads'], enableRulesetIds: [] },
        () => sendResponse({ ok: true })
      );
    }
    return true;
  }

  if (message.type === 'setWhitelist') {
    const { domain, allow } = message;
    chrome.storage.local.get(['whitelist'], (data) => {
      let whitelist = data.whitelist || [];
      if (allow && !whitelist.includes(domain)) {
        whitelist.push(domain);
      } else if (!allow) {
        whitelist = whitelist.filter(d => d !== domain);
      }
      chrome.storage.local.set({ whitelist });
      _syncWhitelistRules(whitelist, () => sendResponse({ ok: true, whitelist }));
    });
    return true;
  }

  if (message.type === 'getTabStats') {
    if (!chrome.declarativeNetRequest.getMatchedRules) {
      sendResponse({ count: null });
      return true;
    }
    chrome.declarativeNetRequest.getMatchedRules(
      { tabId: message.tabId },
      (result) => {
        if (chrome.runtime.lastError) {
          sendResponse({ count: null });
          return;
        }
        sendResponse({ count: (result.rulesMatchedInfo || []).length });
      }
    );
    return true;
  }
});

function _syncWhitelistRules(whitelist, callback) {
  // Remove all existing whitelist dynamic rules, then re-add current list
  chrome.declarativeNetRequest.getDynamicRules((existing) => {
    const removeIds = existing.map(r => r.id);
    const addRules = whitelist.map((domain, i) => ({
      id: WHITELIST_RULE_ID_START + i,
      priority: 2,
      action: { type: 'allowAllRequests' },
      condition: {
        requestDomains: [domain],
        resourceTypes: ['main_frame', 'sub_frame']
      }
    }));
    chrome.declarativeNetRequest.updateDynamicRules(
      { removeRuleIds: removeIds, addRules },
      callback
    );
  });
}
