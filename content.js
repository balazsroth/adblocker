(function () {
  const selectors = [
    // Google AdSense
    '.adsbygoogle',
    'ins.adsbygoogle',
    // Generic ad containers
    '.ad', '.ads', '.ad-container', '.ad-wrapper', '.ad-unit', '.ad-slot',
    '.advertisement', '.advertisements',
    '.banner-ad', '.sidebar-ad', '.leaderboard-ad', '.rectangle-ad',
    '#ad', '#ads', '#advertisement', '#ad-container',
    '[id^="div-gpt-ad"]',
    '[id^="google_ads"]',
    '[id^="ad-unit"]',
    '[class*="ad-slot"]', '[class*="adslot"]',
    '[id*="ad-slot"]',
    '[data-ad-unit]', '[data-ad-slot]', '[data-ad-client]',
    // Taboola
    '.trc_related_container', '#taboola-content', '[id^="taboola-"]',
    // Outbrain
    '.OUTBRAIN', '.ob-widget', '[data-widget-id^="MB_"]',
    // Sponsored content labels
    '[class*="sponsored-content"]', '[id*="sponsored"]',
    // Pop-up overlays (not login walls)
    'div[id*="popup-ad"]', 'div[class*="popup-ad"]',
    // iframe ad holders
    'iframe[src*="doubleclick.net"]',
    'iframe[src*="googlesyndication.com"]',
    'iframe[src*="adnxs.com"]',
  ].join(',');

  const style = document.createElement('style');
  style.textContent = selectors + '{display:none!important;visibility:hidden!important;height:0!important;overflow:hidden!important}';

  const target = document.head || document.documentElement;
  if (target) {
    target.appendChild(style);
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      (document.head || document.documentElement).appendChild(style);
    }, { once: true });
  }
})();
