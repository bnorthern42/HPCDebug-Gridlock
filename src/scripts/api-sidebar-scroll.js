const PREFIX = 'hpcdebug:sidebar-scroll:';

function getSidebarElement() {
  return globalThis.document?.querySelector(
      'aside.docs-sidebar[data-sidebar-scroll-key]',
  ) || null;
}

function restoreScroll() {
  const el = getSidebarElement();
  if (!el) {
    return;
  }
  const key = PREFIX + el.getAttribute('data-sidebar-scroll-key');
  try {
    const saved = globalThis.sessionStorage.getItem(key);
    if (saved !== null) {
      const top = Number(saved);
      if (Number.isFinite(top) && top > 0 && el.scrollTop === 0) {
        el.scrollTop = top;
      }
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
}

function saveScroll() {
  const el = getSidebarElement();
  if (!el) {
    return;
  }
  const key = PREFIX + el.getAttribute('data-sidebar-scroll-key');
  try {
    globalThis.sessionStorage.setItem(key, String(el.scrollTop));
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
}

function clearSavedScroll() {
  try {
    const storage = globalThis.sessionStorage;
    for (let i = storage.length - 1; i >= 0; i--) {
      const k = storage.key(i);
      if (k && k.startsWith(PREFIX)) {
        storage.removeItem(k);
      }
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
}

function attachScrollListener() {
  const el = getSidebarElement();
  if (el && !el.dataset.scrollTracked) {
    el.dataset.scrollTracked = 'true';
    el.addEventListener('scroll', saveScroll, {passive: true});
  }
  restoreScroll();
}

/**
 * Persists and restores scroll position for the C++ Reference sidebar across
 * full navigations and Astro ViewTransitions page swaps.
 */
export function initApiSidebarScroll() {
  attachScrollListener();
  const win = globalThis.window;
  const doc = globalThis.document;
  if (!win || !doc || win.__hpcdebugSidebarScrollHooked) {
    return;
  }
  win.__hpcdebugSidebarScrollHooked = true;
  doc.addEventListener('astro:before-preparation', saveScroll);
  win.addEventListener('beforeunload', saveScroll);
  doc.addEventListener('astro:page-load', attachScrollListener);
  doc.addEventListener('click', (e) => {
    const ElementCtor = globalThis.Element;
    const link = ElementCtor && e.target instanceof ElementCtor ?
      e.target.closest('[data-reset-sidebar-scroll="true"]') : null;
    if (link) {
      clearSavedScroll();
    }
  });
  doc.addEventListener('change', (e) => {
    const SelectCtor = globalThis.HTMLSelectElement;
    if (SelectCtor && e.target instanceof SelectCtor &&
        e.target.closest('aside.docs-sidebar')) {
      clearSavedScroll();
    }
  });
}
