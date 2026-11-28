// Substack Quick Actions: skip the subscribe splash
//
// Opening a publication's home page (name.substack.com, or a custom domain such
// as www.personalcanon.com) can show a full-page "Subscribe" cover with an
// "I'll subscribe later" button underneath. This presses that button for you,
// the same as clicking it: Substack records it and shows the page.
//
// Custom domains can't be listed in the manifest ahead of time, so this script
// is loaded on every https page. It returns at once on anything that isn't a
// Substack page (no Substack CDN assets) and never reads or sends anything.

(() => {
  "use strict";

  const SKIP = 'button[class*="maybeLater-"]'; // "I'll subscribe later :')"
  const pressed = new WeakSet();

  const isSubstack = () =>
    location.hostname === "substack.com" ||
    location.hostname.endsWith(".substack.com") ||
    !!document.querySelector('script[src*="substackcdn.com"], link[href*="substackcdn.com"]');

  function skip() {
    for (const b of document.querySelectorAll(SKIP)) {
      if (pressed.has(b)) continue;
      pressed.add(b);
      b.click();
    }
  }

  function start() {
    if (!isSubstack()) return;
    skip();
    // The cover can also appear after in-site navigation; batch checks to
    // one per animation frame.
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; skip(); });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
