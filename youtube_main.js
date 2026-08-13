'use strict';

// Strips ad-related fields from the YouTube player config object
function stripAds(data) {
  if (!data || typeof data !== 'object') return;
  delete data.adPlacements;
  delete data.playerAds;
  delete data.adSlots;
  delete data.adBreakHeartbeatParams;
}

// 1. Intercept ytInitialPlayerResponse (first page load)
let _stored = window.ytInitialPlayerResponse;
if (_stored) stripAds(_stored);

Object.defineProperty(window, 'ytInitialPlayerResponse', {
  get() { return _stored; },
  set(v) { stripAds(v); _stored = v; },
  configurable: true,
});

// 2. Intercept fetch() for SPA navigation (/youtubei/v1/player calls)
const _origFetch = window.fetch;
window.fetch = async function (input, init) {
  const url = typeof input === 'string' ? input : (input?.url ?? '');
  const response = await _origFetch.call(this, input, init);

  if (url.includes('/youtubei/v1/player')) {
    try {
      const json = await response.clone().json();
      stripAds(json);
      return new Response(JSON.stringify(json), {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    } catch { /* ignore if body is not JSON */ }
  }
  return response;
};

// 3. Intercept XMLHttpRequest (fallback for older YouTube paths)
const _origOpen = XMLHttpRequest.prototype.open;
const _origSend = XMLHttpRequest.prototype.send;

XMLHttpRequest.prototype.open = function (method, url, ...rest) {
  this._adblock_url = url;
  return _origOpen.call(this, method, url, ...rest);
};

XMLHttpRequest.prototype.send = function (body) {
  if (typeof this._adblock_url === 'string' && this._adblock_url.includes('/youtubei/v1/player')) {
    this.addEventListener('load', function () {
      try {
        const json = JSON.parse(this.responseText);
        stripAds(json);
        const patched = JSON.stringify(json);
        Object.defineProperty(this, 'responseText', { get: () => patched });
        Object.defineProperty(this, 'response',     { get: () => patched });
      } catch { /* ignore */ }
    });
  }
  return _origSend.call(this, body);
};
