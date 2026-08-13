'use strict';

const SKIP_SELECTORS = [
  '.ytp-skip-ad-button',
  '.ytp-ad-skip-button',
  '.ytp-ad-skip-button-modern',
  'button[class*="skip"]',
].join(',');

function trySkip() {
  // 1. Click skip button if visible
  const skipBtn = document.querySelector(SKIP_SELECTORS);
  if (skipBtn) {
    skipBtn.click();
    return;
  }

  // 2. Close overlay/banner ads
  const overlayClose = document.querySelector(
    '.ytp-ad-overlay-close-button, .ytp-ad-overlay-close-container'
  );
  if (overlayClose) overlayClose.click();

  // 3. Fast-forward video ads (seek to end)
  const player = document.querySelector('.html5-video-player');
  if (player && player.classList.contains('ad-showing')) {
    const video = document.querySelector('video');
    if (video && isFinite(video.duration) && video.duration > 0) {
      video.currentTime = video.duration;
    }
  }
}

let _timer = setInterval(trySkip, 300);

// Restart polling after YouTube SPA navigation
document.addEventListener('yt-navigate-start',  () => clearInterval(_timer));
document.addEventListener('yt-navigate-finish', () => { _timer = setInterval(trySkip, 300); });
