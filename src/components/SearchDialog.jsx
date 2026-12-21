import * as React from 'react';
import * as Icons from 'lucide-react';
import {AnimatePresence, motion, MotionConfig} from 'motion/react';

import defaultSearchVersions from '../../.work/generated/search-versions.json';
import {loadCppSymbols, searchCppSymbols} from '../lib/cpp-symbol-search.js';
import styles from './SearchDialog.module.css';

const KIND_FILTERS = [
  {id: 'all', label: 'All'},
  {id: 'user', label: 'User Guide'},
  {id: 'developer', label: 'Developer Guide'},
  {id: 'cpp', label: 'C++ Reference'},
  {id: 'roadmap', label: 'Roadmap'},
];

const KIND_LABELS = {
  user: 'User Guide',
  developer: 'Developer Guide',
  cpp: 'C++ Reference',
  roadmap: 'Roadmap',
  project: 'Project',
};

const SYMBOL_RESULT_CAP = 10;

function formatSymbolPath(url) {
  return String(url || '')
      .replace(/^\/docs\/cpp\//, '')
      .replace(/\/$/, '')
      .replace(/\/#/g, ' #');
}

export default function SearchDialog({
  versions = defaultSearchVersions,
  defaultVersion = 'all',
}) {
  const [open, setOpen] = React.useState(false);
  const [hydrated, setHydrated] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [versionFilter, setVersionFilter] = React.useState(defaultVersion);
  const [kindFilter, setKindFilter] = React.useState('all');
  const [docResults, setDocResults] = React.useState([]);
  const [docTotalCount, setDocTotalCount] = React.useState(0);
  const [symbolResults, setSymbolResults] = React.useState([]);
  const [symbolTotalCount, setSymbolTotalCount] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [activeIndex, setActiveIndex] = React.useState(0);

  const pagefindRef = React.useRef(null);
  const triggerRef = React.useRef(null);
  const inputRef = React.useRef(null);
  const listRef = React.useRef(null);
  const wasOpenRef = React.useRef(false);

  React.useEffect(() => {
    setHydrated(true);
  }, []);

  React.useEffect(() => {
    function onKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    function onOpenSearch(event) {
      const requestedKind = event?.detail?.kind;
      if (requestedKind &&
          KIND_FILTERS.some((filter) => filter.id === requestedKind)) {
        setKindFilter(requestedKind);
      }
      setOpen(true);
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('hpcdebug:open-search', onOpenSearch);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('hpcdebug:open-search', onOpenSearch);
    };
  }, []);

  React.useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      // Lazy-load the single-file C++ symbol index only once the dialog opens.
      loadCppSymbols();
      window.requestAnimationFrame(() => inputRef.current?.focus());
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [open]);

  async function ensurePagefind() {
    if (pagefindRef.current) {
      return pagefindRef.current;
    }
    const pagefindUrl = `${window.location.origin}/pagefind/pagefind.js`;
    const mod = await import(/* @vite-ignore */ pagefindUrl);
    await mod.init();
    pagefindRef.current = mod;
    return mod;
  }

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const trimmed = query.trim();
    if (!trimmed) {
      setDocResults([]);
      setDocTotalCount(0);
      setSymbolResults([]);
      setSymbolTotalCount(0);
      setError('');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    const runDocs = kindFilter !== 'cpp';
    const runSymbols = (kindFilter === 'all' || kindFilter === 'cpp') &&
      trimmed.length >= 2;

    const docsPromise = runDocs ? (async () => {
      try {
        const pf = await ensurePagefind();
        const filters = {};
        if (versionFilter !== 'all') {
          filters.version = versionFilter;
        }
        if (kindFilter !== 'all') {
          filters.kind = kindFilter;
        }
        const search = await pf.debouncedSearch(trimmed, {filters}, 120);
        if (!search || cancelled) {
          return {cancelled: true};
        }
        const loaded = await Promise.all(
            search.results.slice(0, 12).map((item) => item.data()));
        return {items: loaded, total: search.results.length, failed: false};
      } catch {
        return {items: [], total: 0, failed: true};
      }
    })() : Promise.resolve({items: [], total: 0, failed: false});

    const symbolsPromise = runSymbols ? (async () => {
      const entries = await loadCppSymbols();
      return searchCppSymbols(entries, trimmed, {limit: SYMBOL_RESULT_CAP});
    })() : Promise.resolve({items: [], total: 0});

    (async () => {
      const [docsOut, symOut] = await Promise.all([docsPromise, symbolsPromise]);
      if (cancelled || docsOut.cancelled) {
        return;
      }
      setDocResults(docsOut.items);
      setDocTotalCount(docsOut.total);
      setSymbolResults(symOut.items);
      setSymbolTotalCount(symOut.total);
      setActiveIndex(0);
      setLoading(false);
      if (docsOut.failed && symOut.items.length === 0) {
        setError('Search index is unavailable in development mode; run pnpm build first.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, query, versionFilter, kindFilter]);

  const navItems = React.useMemo(() => [
    ...docResults.map((item) => ({url: item.url})),
    ...symbolResults.map((item) => ({url: item.url})),
  ], [docResults, symbolResults]);

  const combinedDisplayed = docResults.length + symbolResults.length;
  const combinedTotal = docTotalCount + symbolTotalCount;

  function handleDialogKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === 'Tab') {
      const dialog = event.currentTarget;
      const focusable = Array.from(dialog.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), ' +
          'select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )).filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) {
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (event.key === 'ArrowDown' && navItems.length > 0) {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % navItems.length);
    } else if (event.key === 'ArrowUp' && navItems.length > 0) {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + navItems.length) % navItems.length);
    } else if (event.key === 'Enter' && navItems[activeIndex]?.url) {
      if (document.activeElement === inputRef.current) {
        event.preventDefault();
        window.location.assign(navItems[activeIndex].url);
      }
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        data-hydrated={hydrated ? 'true' : undefined}
        aria-label="Search documentation and API"
        onClick={() => setOpen(true)}
      >
        <Icons.Search size={16} aria-hidden="true" />
        <span className={styles.triggerText}>Search</span>
        <kbd className={styles.shortcut}>Ctrl+K</kbd>
      </button>

      <MotionConfig reducedMotion="user">
        <AnimatePresence>
          {open && (
            <motion.div
              className={styles.backdrop}
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.15}}
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  setOpen(false);
                }
              }}
            >
              <motion.div
                className={styles.dialog}
                role="dialog"
                aria-modal="true"
                aria-label="Search documentation and C++ Source Reference"
                initial={{opacity: 0, y: -10, scale: 0.985}}
                animate={{opacity: 1, y: 0, scale: 1}}
                exit={{opacity: 0, y: -6, scale: 0.985}}
                transition={{duration: 0.16, ease: [0.22, 1, 0.36, 1]}}
                onKeyDown={handleDialogKeyDown}
              >
                <div className={styles.searchBar}>
                  <Icons.Search size={18} className={styles.searchIcon} aria-hidden="true" />
                  <input
                    ref={inputRef}
                    type="search"
                    className={styles.input}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search User Guide, Developer Guide, or C++ symbols..."
                    aria-label="Search query"
                  />
                  <button
                    type="button"
                    className={styles.closeButton}
                    aria-label="Close search"
                    onClick={() => setOpen(false)}
                  >
                    <Icons.X size={18} aria-hidden="true" />
                  </button>
                </div>

                <div className={styles.filters}>
                  <div className={styles.kindPills} role="group" aria-label="Content type filter">
                    {KIND_FILTERS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={styles.pill}
                        aria-pressed={kindFilter === item.id}
                        onClick={() => setKindFilter(item.id)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <select
                    className={styles.versionSelect}
                    value={versionFilter}
                    onChange={(event) => setVersionFilter(event.target.value)}
                    aria-label="Filter by version"
                  >
                    <option value="all">All versions</option>
                    {versions.map((v) => (
                      <option key={v.id} value={v.id}>{v.label}</option>
                    ))}
                  </select>
                </div>

                <div className={styles.body}>
                  {error && <p className={styles.status} role="alert">{error}</p>}
                  {!error && !query.trim() && (
                    <p className={styles.status}>
                      Type to search guides, CLI flags, MPI diagnostics, or C++ symbols.
                    </p>
                  )}
                  {!error && query.trim() && loading && (
                    <p className={styles.status} aria-live="polite">Searching...</p>
                  )}
                  {!error && query.trim() && !loading && combinedDisplayed === 0 && (
                    <p className={styles.status} aria-live="polite">
                      No matching results found.
                    </p>
                  )}
                  {!error && combinedDisplayed > 0 && (
                    <>
                      <p className={styles.count} aria-live="polite">
                        Showing {combinedDisplayed} of {combinedTotal} match{combinedTotal === 1 ? '' : 'es'}
                        {docTotalCount > 0 && symbolTotalCount > 0 ?
                          ` (${docTotalCount} documentation, ${symbolTotalCount} symbols)` : ''}
                      </p>
                      <div
                        ref={listRef}
                        className={styles.resultsContainer}
                        role="listbox"
                        aria-label="Search results"
                      >
                        {docResults.length > 0 && (
                          <div
                            className={styles.section}
                            role="group"
                            aria-labelledby="search-section-docs"
                          >
                            <h2
                              id="search-section-docs"
                              className={styles.sectionTitle}
                              role="presentation"
                            >
                              Documentation
                              <span className={styles.sectionCount}>{docTotalCount}</span>
                            </h2>
                            <ul className={styles.results} role="presentation">
                              {docResults.map((result, index) => {
                                const isActive = index === activeIndex;
                                const ver = result.filters?.version?.[0] ?? '';
                                const kind = result.filters?.kind?.[0] ?? '';
                                return (
                                  <li
                                    key={result.url}
                                    role="option"
                                    aria-selected={isActive}
                                  >
                                    <a
                                      href={result.url}
                                      className={styles.resultLink}
                                      data-active={isActive ? 'true' : undefined}
                                      onMouseEnter={() => setActiveIndex(index)}
                                      onClick={() => setOpen(false)}
                                    >
                                      <div className={styles.resultHeader}>
                                        <strong className={styles.resultTitle}>
                                          {result.meta?.title || result.url}
                                        </strong>
                                        <span className={styles.badges}>
                                          {ver && <span className={styles.badge}>{ver}</span>}
                                          {kind && (
                                            <span className={styles.badge}>
                                              {KIND_LABELS[kind] || kind}
                                            </span>
                                          )}
                                        </span>
                                      </div>
                                      <p
                                        className={styles.excerpt}
                                        dangerouslySetInnerHTML={{__html: result.excerpt}}
                                      />
                                    </a>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        )}

                        {symbolResults.length > 0 && (
                          <div
                            className={styles.section}
                            role="group"
                            aria-labelledby="search-section-symbols"
                          >
                            <h2
                              id="search-section-symbols"
                              className={styles.sectionTitle}
                              role="presentation"
                            >
                              C++ &amp; Plugin Symbols
                              <span className={styles.sectionCount}>{symbolTotalCount}</span>
                            </h2>
                            <ul className={styles.results} role="presentation">
                              {symbolResults.map((sym, symIndex) => {
                                const flatIndex = docResults.length + symIndex;
                                const isActive = flatIndex === activeIndex;
                                return (
                                  <li
                                    key={`${sym.scope}:${sym.kind}:${sym.url}:${sym.name}`}
                                    role="option"
                                    aria-selected={isActive}
                                  >
                                    <a
                                      href={sym.url}
                                      className={styles.resultLink}
                                      data-active={isActive ? 'true' : undefined}
                                      onMouseEnter={() => setActiveIndex(flatIndex)}
                                      onClick={() => setOpen(false)}
                                    >
                                      <div className={styles.resultHeader}>
                                        <strong className={`${styles.resultTitle} ${styles.symbolName}`}>
                                          {sym.name}
                                        </strong>
                                        <span className={styles.badges}>
                                          <span className={`${styles.badge} ${styles.kindBadge}`}>
                                            {sym.kind}
                                          </span>
                                          <span className={`${styles.badge} ${styles.scopeBadge}`}>
                                            {sym.scope}
                                          </span>
                                        </span>
                                      </div>
                                      <p className={styles.symbolPath}>
                                        {formatSymbolPath(sym.url)}
                                      </p>
                                    </a>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    </>
  );
}
