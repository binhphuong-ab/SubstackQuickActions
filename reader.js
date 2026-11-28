// Substack Quick Actions: Reading mode
//
// While an article is open in Substack's reader (/home/post/p-123,
// /inbox/post/123 and friends):
//   • Substack's left icon rail is hidden and the reader pane takes its space
//     (writer.js already hides the writer column on these pages)
//   • the reader's top bar (Close / Subscribe) and bottom bar (Like / Comment)
//     stop floating over the text: the top bar scrolls away with the start of
//     the article and the bottom bar only shows up at its end
//   • a slider in the top bar sets the width of the text column; the choice is
//     saved and applies to every article.

(() => {
  "use strict";

  const STORE_KEY = "sqaReader";
  // Substack's own text column is 600px (images 700px); keep that as default.
  const DEFAULT_W = 600;
  const MIN_W = 480;
  // No fixed maximum: the slider reaches the width of the article's own box
  // (blocks are centred inside it, so that's as wide as text can get).
  const ABS_MAX = 4000;
  const FALLBACK_MAX = 1100;
  const maxW = () => {
    const box = document.querySelector('[class*="modalViewer-"] .reader2-post-content .body.markup');
    const w = box ? box.clientWidth : 0;
    return w ? Math.max(MIN_W, Math.floor(w / STEP) * STEP) : FALLBACK_MAX;
  };
  const STEP = 20;

  const isReading = () =>
    /\/p-\d+(\/|$)|\/post\/\d+(\/|$)/.test(location.pathname) ||
    !!document.querySelector('[class*="modalViewer-"][class*="active-"] .reader2-post-content');
  const clamp = (w) => Math.min(ABS_MAX, Math.max(MIN_W, Math.round(w / STEP) * STEP));
  const root = document.documentElement;

  let width = DEFAULT_W;
  let ui = null;

  // ---------- extension lifecycle (see writer.js) ----------

  const cleanups = [];
  let dead = false;
  const alive = () => {
    if (dead) return false;
    try { if (chrome.runtime && chrome.runtime.id) return true; } catch (_) { /* invalidated */ }
    dead = true;
    for (const fn of cleanups.splice(0)) { try { fn(); } catch (_) { /* ignore */ } }
    return false;
  };

  // ---------- width ----------

  function applyWidth(w, { save = false } = {}) {
    width = clamp(w);
    root.style.setProperty("--sqa-read-w", `${width}px`);
    if (ui) syncUI();
    if (save && alive()) {
      chrome.storage.local.set({ [STORE_KEY]: { width } }).catch(() => { /* orphaned */ });
    }
  }

  // Show the width you actually get: a saved width wider than the article
  // box is capped by it, so show the cap.
  function syncUI() {
    const max = maxW();
    const shown = Math.min(width, max);
    // Only touch the DOM on a real change: update() calls this from the
    // page's MutationObserver, and rewriting the label would retrigger it.
    if (ui.range.max !== String(max)) ui.range.max = String(max);
    if (ui.range.value !== String(shown)) ui.range.value = String(shown);
    if (ui.value.textContent !== `${shown}px`) ui.value.textContent = `${shown}px`;
  }

  // ---------- control ----------

  function buildUI() {
    const wrap = document.createElement("div");
    wrap.className = "sqa-r-ctl";
    wrap.title = "Text width (double-click the number to reset)";

    const icon = document.createElement("span");
    icon.className = "sqa-r-icon";
    // Lucide "move-horizontal" (ISC)
    icon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 8 4 4-4 4"/><path d="M2 12h20"/><path d="m6 8-4 4 4 4"/></svg>';

    const range = document.createElement("input");
    range.type = "range";
    range.className = "sqa-r-range";
    range.min = String(MIN_W);
    range.max = String(FALLBACK_MAX);
    range.step = String(STEP);
    range.setAttribute("aria-label", "Article text width");
    // Live preview while dragging, save once on release.
    range.addEventListener("input", () => applyWidth(+range.value));
    range.addEventListener("change", () => applyWidth(+range.value, { save: true }));

    const value = document.createElement("span");
    value.className = "sqa-r-value";
    value.addEventListener("dblclick", () => applyWidth(DEFAULT_W, { save: true }));

    wrap.append(icon, range, value);
    return { wrap, range, value };
  }

  // ---------- reader bars ----------
  //
  // Inside the reader pane, the article scrolls in its own box while two
  // absolutely positioned bars sit over it: the top bar (Close, logo,
  // Subscribe) and the bottom bar (Like, Comment, Restack, Share). We tag them
  // with data attributes (React leaves attributes it didn't set alone) and
  // slide them with the scroll position, so they behave as if they were part
  // of the page: the top bar is above the title, the bottom bar below the end.

  let bars = null; // { scroller, top, bottom }

  function findBars() {
    const pane = document.querySelector('[class*="modalViewer-"]');
    const content = pane && pane.querySelector(".reader2-post-content");
    if (!content) return null;
    let scroller = content.parentElement;
    while (scroller && scroller !== pane && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) {
      scroller = scroller.parentElement;
    }
    if (!scroller || scroller === pane) return null;
    const close = pane.querySelector('button[aria-label="Close"]');
    const like = pane.querySelector('button[aria-label="Like"]');
    const topRow = close && close.closest(".pc-justifyContent-space-between");
    const top = topRow && topRow.closest(".pc-position-absolute");
    const bottom = like && like.closest(".pc-position-absolute");
    return { scroller, topRow, top, bottom };
  }

  function syncBars() {
    if (!bars || !bars.scroller.isConnected) return;
    const { scroller, top, bottom } = bars;
    const fromTop = scroller.scrollTop;
    const toEnd = scroller.scrollHeight - scroller.clientHeight - fromTop;
    // Clamp to just past each bar's height: enough to be fully off-screen.
    if (top) top.style.setProperty("--sqa-shift", `${-Math.min(fromTop, top.offsetHeight + 8)}px`);
    if (bottom) bottom.style.setProperty("--sqa-shift", `${Math.max(0, Math.min(toEnd, bottom.offsetHeight + 8))}px`);
  }

  let scrollQueued = false;
  const onScroll = (e) => {
    if (!bars || e.target !== bars.scroller || scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => { scrollQueued = false; syncBars(); });
  };
  // Scroll events don't bubble; capture them from the reader's own scroll box.
  document.addEventListener("scroll", onScroll, true);
  cleanups.push(() => document.removeEventListener("scroll", onScroll, true));

  // ---------- mounting ----------

  function update() {
    const reading = isReading();
    root.classList.toggle("sqa-reading", reading);
    if (!reading) return;
    if (!ui) {
      ui = buildUI();
      applyWidth(width);
    }

    const found = findBars();
    if (!found) return;
    bars = found;
    bars.scroller.dataset.sqaScroller = "1";
    if (bars.top) bars.top.dataset.sqaBar = "top";
    if (bars.bottom) bars.bottom.dataset.sqaBar = "bottom";
    // The slider lives in the top bar, just right of the Close button.
    if (bars.topRow && ui.wrap.parentElement !== bars.topRow) bars.topRow.appendChild(ui.wrap);
    syncBars();
    syncUI();
  }

  const onResize = () => { if (ui) syncUI(); };
  addEventListener("resize", onResize);
  cleanups.push(() => removeEventListener("resize", onResize));

  let queued = false;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; if (alive()) update(); });
  });
  observer.observe(document.body, { childList: true, subtree: true });
  cleanups.push(() => observer.disconnect());

  // Keep other open tabs in step when the width changes in one of them.
  const onStorage = (changes, area) => {
    if (area === "local" && changes[STORE_KEY] && changes[STORE_KEY].newValue) {
      applyWidth(changes[STORE_KEY].newValue.width || DEFAULT_W);
    }
  };
  chrome.storage.onChanged.addListener(onStorage);
  cleanups.push(() => chrome.storage.onChanged.removeListener(onStorage));

  chrome.storage.local.get(STORE_KEY)
    .then((r) => applyWidth((r[STORE_KEY] && r[STORE_KEY].width) || DEFAULT_W))
    .catch(() => applyWidth(DEFAULT_W));

  update();
})();
