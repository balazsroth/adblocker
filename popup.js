const $ = id => document.getElementById(id);

async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function getDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function formatNumber(n) {
  if (n == null) return '–';
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}

async function loadState() {
  const tab = await getCurrentTab();
  const domain = tab?.url ? getDomain(tab.url) : null;

  // Get storage state from background
  const state = await new Promise(resolve =>
    chrome.runtime.sendMessage({ type: 'getState' }, resolve)
  );

  const enabled = state?.enabled ?? true;
  const totalBlocked = state?.totalBlocked ?? 0;
  const whitelist = state?.whitelist ?? [];
  const isWhitelisted = domain ? whitelist.includes(domain) : false;

  // Update toggle
  $('enableToggle').checked = enabled;

  // Update status label
  const statusLabel = $('statusLabel');
  if (!enabled) {
    statusLabel.textContent = 'Kikapcsolva';
    statusLabel.className = 'app-sub disabled';
    document.querySelector('.container').classList.add('disabled');
  } else if (isWhitelisted) {
    statusLabel.textContent = 'Whitelist';
    statusLabel.className = 'app-sub whitelisted';
  } else {
    statusLabel.textContent = 'Aktív';
    statusLabel.className = 'app-sub';
  }

  // Total blocked
  $('totalCount').textContent = formatNumber(totalBlocked);

  // Tab blocked count
  if (tab?.id && enabled) {
    const tabStats = await new Promise(resolve =>
      chrome.runtime.sendMessage({ type: 'getTabStats', tabId: tab.id }, resolve)
    );
    $('tabCount').textContent = formatNumber(tabStats?.count);
  } else {
    $('tabCount').textContent = '–';
  }

  // Current site
  if (domain) {
    $('siteDomain').textContent = domain;
    const btn = $('whitelistBtn');
    if (isWhitelisted) {
      $('whitelistBtnText').textContent = 'Whitelist eltávolítása';
      btn.classList.add('active');
    } else {
      $('whitelistBtnText').textContent = 'Whitelist hozzáadása';
      btn.classList.remove('active');
    }
    btn.onclick = () => toggleWhitelist(domain, !isWhitelisted);
  } else {
    $('siteDomain').textContent = 'Nem elérhető';
    $('whitelistBtn').disabled = true;
    $('whitelistBtn').style.opacity = '0.4';
  }
}

async function toggleWhitelist(domain, allow) {
  await new Promise(resolve =>
    chrome.runtime.sendMessage({ type: 'setWhitelist', domain, allow }, resolve)
  );
  await loadState();
}

$('enableToggle').addEventListener('change', async (e) => {
  const enabled = e.target.checked;
  await new Promise(resolve =>
    chrome.runtime.sendMessage({ type: 'toggle', enabled }, resolve)
  );
  await loadState();
});

loadState();
