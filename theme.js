// Substack Quick Actions: publication theme
//
// On publication sites (name.substack.com, or a publication's own domain)
// theme.css repaints the page in a deep-green Dim palette by default. This script applies the saved choice
// (Dim / Dark / original Light) as early as possible and adds a small control
// in the site's top bar: three theme swatches and, on article pages, a
// slider for the width of the text column. Both choices are shared by every
// publication and synced across open tabs; the width is the same setting as
// the reader's slider on substack.com.

(() => {
  "use strict";

  const THEME_KEY = "sqaTheme";
  const WIDTH_KEY = "sqaReader"; // { width }, shared with reader.js
  const THEMES = [
    { key: "off", label: "Original (light)" },
    { key: "dim", label: "Dim" },
    { key: "dark", label: "Dark" },
  ];
  const DEFAULT_W = 728; // Substack's own column on publication sites
  const MIN_W = 480;
  // No fixed maximum: the slider reaches the window width (minus the 24px
  // margins the CSS keeps on each side) and follows it when the window resizes.
  const ABS_MAX = 4000;
  const maxW = () => Math.max(MIN_W, Math.floor((innerWidth - 48) / STEP) * STEP);
  const STEP = 20;

  const root = document.documentElement;
  let theme = "dim";
  let width = null; // null = not chosen yet: leave Substack's layout alone
  let ctl = null;
  let swatches = [];
  let range = null;
  let value = null;

  const alive = () => {
    try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; }
  };
  const save = (obj) => {
    if (alive()) chrome.storage.local.set(obj).catch(() => { /* orphaned */ });
  };
  const clamp = (w) => Math.min(ABS_MAX, Math.max(MIN_W, Math.round(w / STEP) * STEP));

  // ---------- theme ----------

  function applyTheme(next) {
    theme = THEMES.some((t) => t.key === next) ? next : "dim";
    root.classList.toggle("sqa-theme-dark", theme === "dark");
    root.classList.toggle("sqa-theme-off", theme === "off");
    for (const b of swatches) b.setAttribute("aria-pressed", String(b.dataset.theme === theme));
  }

  // ---------- width ----------

  function applyWidth(w) {
    width = w == null ? null : clamp(w);
    root.classList.toggle("sqa-pub-w", width != null);
    if (width != null) root.style.setProperty("--sqa-read-w", `${width}px`);
    // Show the width you actually get: a saved width wider than this window
    // is capped by the CSS, so show the cap.
    const max = maxW();
    const shown = Math.min(width == null ? DEFAULT_W : width, max);
    if (range) { range.max = String(max); range.value = String(shown); }
    if (value) value.textContent = `${shown}px`;
  }

  // ---------- control ----------

  function mount() {
    if (ctl || !document.body) return;
    ctl = document.createElement("div");
    ctl.className = "sqa-t-ctl";
    ctl.setAttribute("role", "group");
    ctl.setAttribute("aria-label", "Reading settings");

    for (const t of THEMES) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "sqa-t-opt";
      b.dataset.theme = t.key;
      b.title = t.label;
      b.setAttribute("aria-label", `${t.label} theme`);
      b.addEventListener("click", () => { applyTheme(t.key); save({ [THEME_KEY]: theme }); });
      swatches.push(b);
      ctl.appendChild(b);
    }

    const wrap = document.createElement("div");
    wrap.className = "sqa-t-width";
    wrap.title = "Text width (double-click the number to reset)";
    // Lucide "move-horizontal" (ISC)
    wrap.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 8 4 4-4 4"/><path d="M2 12h20"/><path d="m6 8-4 4 4 4"/></svg>';
    range = document.createElement("input");
    range.type = "range";
    range.className = "sqa-t-range";
    range.min = String(MIN_W);
    range.max = String(maxW());
    range.step = String(STEP);
    range.setAttribute("aria-label", "Text column width");
    range.addEventListener("input", () => applyWidth(+range.value));
    range.addEventListener("change", () => save({ [WIDTH_KEY]: { width } }));
    value = document.createElement("span");
    value.className = "sqa-t-value";
    // Reset = back to Substack's own layout.
    value.addEventListener("dblclick", () => { applyWidth(null); save({ [WIDTH_KEY]: {} }); });
    wrap.append(range, value);
    ctl.appendChild(wrap);

    place();
    applyTheme(theme);
    applyWidth(width);
    addEventListener("resize", () => applyWidth(width));
    watchPage();
  }

  // The control sits in the top bar's left slot (the empty space opposite the
  // Subscribe button; publications with a logo show it there, and the control
  // follows it). Pages without that bar get it fixed in the top-left corner.
  function place() {
    const slot = document.querySelector('.main-menu [class*="logoContainer-"]');
    const target = slot || document.body;
    if (ctl.parentElement !== target) target.appendChild(ctl);
    ctl.classList.toggle("sqa-t-in-bar", !!slot);
  }

  // The width slider only makes sense on article pages; the site navigates
  // without full reloads (and may re-render the top bar), so re-check when
  // the page content changes.
  function watchPage() {
    const check = () => {
      root.classList.toggle("sqa-pub-post", !!document.querySelector(".single-post-container"));
      place();
    };
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; check(); });
    }).observe(document.body, { childList: true, subtree: true });
    check();
  }

  // ---------- startup ----------

  // This script is loaded on every https page, because publications on their
  // own domain can't be listed in the manifest. Only switch on for Substack:
  // *.substack.com is known from the address alone (we run at document_start,
  // so the theme is in place before the first paint); a custom domain is
  // recognised as soon as the page references Substack's CDN, which its <head>
  // does early on. Anything else: stop and leave the page alone.
  const isSubstackDoc = () =>
    !!document.querySelector('script[src*="substackcdn.com"], link[href*="substackcdn.com"]');

  function init() {
    root.classList.add("sqa-pub");

    // The CSS already paints Dim; only Dark / Light switch after the (fast,
    // local) storage read.
    chrome.storage.local.get([THEME_KEY, WIDTH_KEY])
      .then((r) => {
        applyTheme(r[THEME_KEY] || "dim");
        applyWidth(r[WIDTH_KEY] && r[WIDTH_KEY].width ? r[WIDTH_KEY].width : null);
      })
      .catch(() => applyTheme("dim"));

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !alive()) return;
      if (changes[THEME_KEY]) applyTheme(changes[THEME_KEY].newValue);
      if (changes[WIDTH_KEY]) {
        const v = changes[WIDTH_KEY].newValue;
        applyWidth(v && v.width ? v.width : null);
      }
    });

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mount, { once: true });
    } else {
      mount();
    }
  }

  if (location.hostname.endsWith(".substack.com") || isSubstackDoc()) {
    init();
  } else {
    const watcher = new MutationObserver(() => {
      if (isSubstackDoc()) { watcher.disconnect(); init(); }
    });
    watcher.observe(root, { childList: true, subtree: true });
    // Give up once the document is parsed: not a Substack page.
    document.addEventListener("DOMContentLoaded", () => {
      watcher.disconnect();
      if (!root.classList.contains("sqa-pub") && isSubstackDoc()) init();
    }, { once: true });
  }
})();
