import * as React from 'react';
import {ChevronDown, ChevronRight, Search, X} from 'lucide-react';

import styles from './CppReferenceSidebar.module.css';

const STORAGE_KEY = 'hpcdebug:cpp-sidebar:v1';
const KIND_GROUPS = [
  {key: 'types', label: 'Types'},
  {key: 'functions', label: 'Functions'},
  {key: 'enumsAndAliases', label: 'Enums & Aliases'},
];
const MAX_BY_KIND_ITEMS = 120;

const clientManifestCache = new Map();

function readPreferences() {
  if (typeof window === 'undefined') {
    return {viewMode: 'tree', hideDetail: true};
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {viewMode: 'tree', hideDetail: true};
    }
    const parsed = JSON.parse(raw);
    const viewMode = ['tree', 'kind', 'flat'].includes(parsed.viewMode) ?
      parsed.viewMode : 'tree';
    const hideDetail = typeof parsed.hideDetail === 'boolean' ?
      parsed.hideDetail : true;
    return {viewMode, hideDetail};
  } catch {
    return {viewMode: 'tree', hideDetail: true};
  }
}

function writePreferences(prefs) {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

function fuzzyMatch(text, query) {
  if (!query) {
    return true;
  }
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  if (lower.includes(q)) {
    return true;
  }
  // Subsequence fuzzy fallback for camelCase/qualified queries.
  let qi = 0;
  for (let i = 0; i < lower.length && qi < q.length; i++) {
    if (lower[i] === q[qi]) {
      qi++;
    }
  }
  return qi === q.length;
}

function HighlightText({text, query}) {
  if (!query) {
    return text;
  }
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  const idx = lower.indexOf(q);
  if (idx >= 0) {
    return (
      <>
        {text.slice(0, idx)}
        <mark className={styles.mark}>{text.slice(idx, idx + q.length)}</mark>
        {text.slice(idx + q.length)}
      </>
    );
  }
  return text;
}

function symbolMatchesRoute(symRoute, currentRoute) {
  if (!currentRoute || !symRoute) {
    return false;
  }
  return currentRoute === symRoute || currentRoute.startsWith(`${symRoute}/`);
}

function namespaceContainsRoute(nsRoute, currentRoute) {
  if (!currentRoute) {
    return false;
  }
  if (!nsRoute) {
    // Global namespace owns top-level routes without a known gridlock/ prefix.
    return !currentRoute.startsWith('gridlock/') && currentRoute !== 'gridlock';
  }
  return currentRoute === nsRoute || currentRoute.startsWith(`${nsRoute}/`);
}

function collectNodes(pinnedRoot, domains) {
  const all = [];
  const visit = (node) => {
    all.push(node);
    for (const child of node.children || []) {
      visit(child);
    }
  };
  if (pinnedRoot) {
    visit(pinnedRoot);
  }
  for (const domain of domains || []) {
    for (const node of domain.nodes || []) {
      visit(node);
    }
  }
  return all;
}

function computeInitialExpanded(pinnedRoot, domains, currentRoute) {
  const openNamespaces = new Set();
  const openKinds = new Set();
  if (!currentRoute) {
    return {openNamespaces, openKinds};
  }
  const allNodes = collectNodes(pinnedRoot, domains);
  for (const node of allNodes) {
    let matchedKind = false;
    for (const {key} of KIND_GROUPS) {
      const list = node.symbols?.[key] || [];
      if (list.some((sym) => symbolMatchesRoute(sym.route, currentRoute))) {
        openKinds.add(`${node.name}:${key}`);
        matchedKind = true;
      }
    }
    if (matchedKind || namespaceContainsRoute(node.route, currentRoute)) {
      openNamespaces.add(node.name);
    }
  }
  return {openNamespaces, openKinds};
}

function countVisibleSymbols(node, hideDetail) {
  if (hideDetail && node.isDetail) {
    return 0;
  }
  let total = node.counts?.total || 0;
  for (const child of node.children || []) {
    total += countVisibleSymbols(child, hideDetail);
  }
  return total;
}

function filterNodeRecursive(node, query, hideDetail) {
  if (hideDetail && node.isDetail) {
    return null;
  }
  const filteredChildren = (node.children || [])
      .map((child) => filterNodeRecursive(child, query, hideDetail))
      .filter(Boolean);

  if (!query) {
    return {
      ...node,
      filteredSymbols: node.symbols || null,
      children: filteredChildren,
      matchedByFilter: false,
    };
  }

  const nsMatches = fuzzyMatch(node.name, query) ||
    fuzzyMatch(node.shortName, query);
  const filteredSymbols = node.symbols ? {
    types: nsMatches ? node.symbols.types :
      node.symbols.types.filter((s) => fuzzyMatch(s.name, query)),
    functions: nsMatches ? node.symbols.functions :
      node.symbols.functions.filter((s) => fuzzyMatch(s.name, query)),
    enumsAndAliases: nsMatches ? node.symbols.enumsAndAliases :
      node.symbols.enumsAndAliases.filter((s) => fuzzyMatch(s.name, query)),
  } : null;

  const hasMatchingSymbol = filteredSymbols ? (
    filteredSymbols.types.length > 0 ||
    filteredSymbols.functions.length > 0 ||
    filteredSymbols.enumsAndAliases.length > 0
  ) : false;

  if (!nsMatches && !hasMatchingSymbol && filteredChildren.length === 0) {
    return null;
  }

  return {
    ...node,
    filteredSymbols,
    children: filteredChildren,
    matchedByFilter: hasMatchingSymbol || filteredChildren.length > 0,
  };
}

function NamespaceNode({
  node,
  currentRoute,
  query,
  hideDetail,
  openNamespaces,
  openKinds,
  onToggleNamespace,
  onToggleKind,
  showFullName = false,
  depth = 0,
}) {
  const isActive = currentRoute === node.route;
  const symbols = node.filteredSymbols || node.symbols || null;
  const hasChildren = (node.children || []).length > 0;
  const hasSymbols = (node.counts?.total || 0) > 0;
  const isExpandable = hasChildren || hasSymbols;
  const isFiltering = Boolean(query);
  const isOpen = isFiltering ?
    (node.matchedByFilter || hasChildren || hasSymbols) :
    openNamespaces.has(node.name);
  const displayName = showFullName ? node.name : node.shortName;
  const displayCount = isFiltering && symbols ?
    symbols.types.length + symbols.functions.length +
      symbols.enumsAndAliases.length :
    (depth === 0 && !showFullName ?
      countVisibleSymbols(node, hideDetail) :
      (node.counts?.total || 0));

  return (
    <div className={styles.nodeWrap} data-namespace={node.name}>
      <div className={`${styles.nodeRow} ${isActive ? styles.nodeRowActive : ''}`}>
        {isExpandable ? (
          <button
            type="button"
            className={styles.chevronBtn}
            aria-expanded={isOpen}
            aria-label={`Toggle ${node.name}`}
            onClick={() => onToggleNamespace(node.name)}
          >
            {isOpen ?
              <ChevronDown size={13} aria-hidden="true" /> :
              <ChevronRight size={13} aria-hidden="true" />}
          </button>
        ) : (
          <span className={styles.chevronSpacer} aria-hidden="true" />
        )}
        <a
          className={`${styles.nsLink} ${isActive ? styles.nsLinkActive : ''}`}
          href={node.href}
          aria-current={isActive ? 'page' : undefined}
          title={node.name}
        >
          <span className={styles.nsName}>
            <HighlightText text={displayName} query={query} />
          </span>
          {displayCount > 0 && (
            <span className={styles.count}>{displayCount}</span>
          )}
        </a>
      </div>

      {isOpen && isExpandable && (
        <div className={styles.children}>
          {hasChildren && node.children.map((child) => (
            <NamespaceNode
              key={child.name}
              node={child}
              currentRoute={currentRoute}
              query={query}
              hideDetail={hideDetail}
              openNamespaces={openNamespaces}
              openKinds={openKinds}
              onToggleNamespace={onToggleNamespace}
              onToggleKind={onToggleKind}
              depth={depth + 1}
            />
          ))}

          {symbols ? KIND_GROUPS.map(({key, label}) => {
            const items = symbols[key] || [];
            if (items.length === 0) {
              return null;
            }
            const kindId = `${node.name}:${key}`;
            const kindOpen = isFiltering || openKinds.has(kindId);
            return (
              <div key={kindId} className={styles.kindSection}>
                <button
                  type="button"
                  className={styles.kindToggle}
                  aria-expanded={kindOpen}
                  onClick={() => onToggleKind(kindId)}
                >
                  {kindOpen ?
                    <ChevronDown size={12} aria-hidden="true" /> :
                    <ChevronRight size={12} aria-hidden="true" />}
                  <span>{label}</span>
                  <span className={styles.kindCount}>{items.length}</span>
                </button>
                {kindOpen && (
                  <ul className={styles.symbolList}>
                    {items.map((sym) => {
                      const symActive = symbolMatchesRoute(sym.route, currentRoute);
                      return (
                        <li key={`${sym.route}:${sym.name}`}>
                          <a
                            className={`${styles.symbolLink} ${symActive ? styles.symbolLinkActive : ''}`}
                            href={sym.href}
                            aria-current={symActive ? 'page' : undefined}
                            title={`${node.name}::${sym.name}`}
                          >
                            <span className={styles.symbolText}>
                              <HighlightText text={sym.name} query={query} />
                            </span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          }) : (hasSymbols && (
            <span className={styles.loadingNote}>Loading symbols…</span>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Interactive nested namespace & symbol-kind sidebar for MrDocs C++ Reference.
 * Hydrates with a tiny SSR skeleton and lazy-loads the version's precomputed
 * sidebar-manifest.json once per session so 11,700+ HTML pages stay lean.
 */
export default function CppReferenceSidebar({
  skeleton = null,
  manifestUrl,
  currentRoute = '',
  activeScope = 'src',
  baseHref = '/docs/cpp/',
}) {
  const [hydrated, setHydrated] = React.useState(false);
  const [activeRoute, setActiveRoute] = React.useState(currentRoute);
  const [fullData, setFullData] = React.useState(() =>
    (manifestUrl && clientManifestCache.get(manifestUrl)) || null);
  const [query, setQuery] = React.useState('');
  const [viewMode, setViewMode] = React.useState('tree');
  const [hideDetail, setHideDetail] = React.useState(true);
  const [openNamespaces, setOpenNamespaces] = React.useState(() => new Set());
  const [openKinds, setOpenKinds] = React.useState(() => new Set());
  const [openByKindGroups, setOpenByKindGroups] = React.useState(
      () => new Set(['types']));

  const rootRef = React.useRef(null);
  const inputRef = React.useRef(null);

  // Sync activeRoute when props change or Astro View Transitions swaps pages.
  React.useEffect(() => {
    setActiveRoute(currentRoute);
  }, [currentRoute]);

  React.useEffect(() => {
    const onPageLoad = () => {
      if (typeof window === 'undefined') {
        return;
      }
      const pathname = window.location.pathname;
      const prefix = baseHref.endsWith('/') ? baseHref : `${baseHref}/`;
      if (pathname.startsWith(prefix)) {
        const nextRoute = pathname.slice(prefix.length).replace(/\/+$/, '');
        setActiveRoute(nextRoute);
      }
    };
    document.addEventListener('astro:page-load', onPageLoad);
    return () => document.removeEventListener('astro:page-load', onPageLoad);
  }, [baseHref]);

  // Restore saved preferences on mount.
  React.useEffect(() => {
    const prefs = readPreferences();
    setViewMode(prefs.viewMode);
    setHideDetail(prefs.hideDetail);
    setHydrated(true);
  }, []);

  // Fetch the version's full sidebar-manifest.json once and cache it.
  React.useEffect(() => {
    if (!manifestUrl) {
      return undefined;
    }
    const applyScopeExpansion = (json, route) => {
      const scopeData = json?.scopes?.[activeScope] || json;
      const init = computeInitialExpanded(
          scopeData?.pinnedRoot, scopeData?.domains, route);
      setOpenNamespaces((prev) => new Set([...prev, ...init.openNamespaces]));
      setOpenKinds((prev) => new Set([...prev, ...init.openKinds]));
    };

    if (clientManifestCache.has(manifestUrl)) {
      const cached = clientManifestCache.get(manifestUrl);
      setFullData(cached);
      applyScopeExpansion(cached, activeRoute);
      return undefined;
    }

    let cancelled = false;
    fetch(manifestUrl)
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (cancelled || !json) {
            return;
          }
          clientManifestCache.set(manifestUrl, json);
          setFullData(json);
          applyScopeExpansion(json, activeRoute);
        })
        .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [manifestUrl, activeRoute, activeScope]);

  // Only scroll active item into view if it lies outside the sidebar viewport.
  React.useEffect(() => {
    if (!fullData || !rootRef.current) {
      return;
    }
    const container = rootRef.current.closest('aside.docs-sidebar');
    if (!container) {
      return;
    }
    const scrollKey = container.getAttribute('data-sidebar-scroll-key');
    if (scrollKey && container.scrollTop === 0) {
      try {
        const saved = sessionStorage.getItem(`hpcdebug:sidebar-scroll:${scrollKey}`);
        if (saved !== null) {
          const top = Number(saved);
          if (Number.isFinite(top) && top > 0) {
            container.scrollTop = top;
            return;
          }
        }
      } catch {
        // Ignore storage errors.
      }
    }
    const activeLink = rootRef.current.querySelector('a[aria-current="page"]');
    if (!activeLink) {
      return;
    }
    const rect = activeLink.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    if (rect.top < containerRect.top || rect.bottom > containerRect.bottom) {
      activeLink.scrollIntoView({block: 'nearest', behavior: 'instant'});
    }
  }, [activeRoute, fullData]);

  const scopeData = fullData?.scopes?.[activeScope] ||
    (activeScope === 'src' ? (fullData || skeleton) : null);
  const activeData = scopeData;
  const trimmedQuery = query.trim();

  const handleModeChange = (nextMode) => {
    setViewMode(nextMode);
    writePreferences({viewMode: nextMode, hideDetail});
  };

  const handleHideDetailChange = (event) => {
    const next = event.target.checked;
    setHideDetail(next);
    writePreferences({viewMode, hideDetail: next});
  };

  const toggleNamespace = (name) => {
    setOpenNamespaces((prev) => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  };

  const toggleKind = (kindId) => {
    setOpenKinds((prev) => {
      const next = new Set(prev);
      if (next.has(kindId)) {
        next.delete(kindId);
      } else {
        next.add(kindId);
      }
      return next;
    });
  };

  const toggleByKindGroup = (key) => {
    setOpenByKindGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const filteredTree = React.useMemo(() => {
    if (!activeData) {
      return {pinnedRoot: null, domains: []};
    }
    const pinnedRoot = activeData.pinnedRoot ?
      filterNodeRecursive(activeData.pinnedRoot, trimmedQuery, hideDetail) :
      null;
    const domains = (activeData.domains || [])
        .map((domain) => ({
          ...domain,
          nodes: (domain.nodes || [])
              .map((n) => filterNodeRecursive(n, trimmedQuery, hideDetail))
              .filter(Boolean),
        }))
        .filter((domain) => domain.nodes.length > 0);
    return {pinnedRoot, domains};
  }, [activeData, trimmedQuery, hideDetail]);

  const flatNodes = React.useMemo(() => {
    if (!activeData) {
      return [];
    }
    const all = collectNodes(activeData.pinnedRoot, activeData.domains)
        .filter((n) => !(hideDetail && n.isDetail))
        .map((n) => ({...n, children: []}))
        .map((n) => filterNodeRecursive(n, trimmedQuery, hideDetail))
        .filter(Boolean);
    all.sort((a, b) => {
      if (a.isGlobal !== b.isGlobal) {
        return a.isGlobal ? 1 : -1;
      }
      return a.name.localeCompare(b.name);
    });
    return all;
  }, [activeData, trimmedQuery, hideDetail]);

  const filteredByKind = React.useMemo(() => {
    const src = activeData?.byKind;
    if (!src) {
      return null;
    }
    const out = {};
    for (const {key} of KIND_GROUPS) {
      out[key] = (src[key] || []).filter((sym) => {
        if (hideDetail && sym.isDetail) {
          return false;
        }
        if (!trimmedQuery) {
          return true;
        }
        return fuzzyMatch(sym.name, trimmedQuery) ||
          fuzzyMatch(sym.namespace, trimmedQuery);
      });
    }
    return out;
  }, [activeData, trimmedQuery, hideDetail]);

  const matchAnnouncement = React.useMemo(() => {
    if (!trimmedQuery) {
      return '';
    }
    if (viewMode === 'kind' && filteredByKind) {
      const total = KIND_GROUPS.reduce(
          (sum, {key}) => sum + (filteredByKind[key]?.length || 0), 0);
      return `${total} matching ${total === 1 ? 'symbol' : 'symbols'}`;
    }
    if (viewMode === 'flat') {
      const total = flatNodes.length;
      return `${total} matching ${total === 1 ? 'entry' : 'entries'}`;
    }
    const countNodes = (node) => {
      let n = 1;
      for (const c of node.children || []) {
        n += countNodes(c);
      }
      return n;
    };
    let total = filteredTree.pinnedRoot ? countNodes(filteredTree.pinnedRoot) : 0;
    for (const d of filteredTree.domains) {
      for (const node of d.nodes) {
        total += countNodes(node);
      }
    }
    return `${total} matching ${total === 1 ? 'entry' : 'entries'}`;
  }, [trimmedQuery, viewMode, filteredByKind, flatNodes, filteredTree]);

  if (!activeData) {
    return (
      <div
        className={styles.root}
        data-hydrated={hydrated ? 'true' : 'false'}
        data-manifest-loaded="false"
        data-scope={activeScope}
      >
        <p className={styles.loadingNote}>Loading symbols…</p>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={styles.root}
      data-hydrated={hydrated ? 'true' : 'false'}
      data-manifest-loaded={fullData ? 'true' : 'false'}
      data-scope={activeScope}
    >
      <div className={styles.controls}>
        <div className={styles.filterWrap}>
          <Search size={13} className={styles.filterIcon} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            className={styles.filterInput}
            placeholder="Filter symbols..."
            aria-label="Filter symbols"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && query) {
                e.preventDefault();
                setQuery('');
              }
            }}
          />
          {query && (
            <button
              type="button"
              className={styles.clearButton}
              aria-label="Clear filter"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className={styles.modeRow}>
          <div className={styles.segmented} role="group" aria-label="Sidebar view mode">
            {[
              {id: 'tree', label: 'Tree'},
              {id: 'kind', label: 'By Kind'},
              {id: 'flat', label: 'Flat'},
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                className={`${styles.modeBtn} ${viewMode === mode.id ? styles.modeBtnActive : ''}`}
                aria-pressed={viewMode === mode.id}
                onClick={() => handleModeChange(mode.id)}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        <label className={styles.detailToggle}>
          <input
            type="checkbox"
            checked={hideDetail}
            onChange={handleHideDetailChange}
          />
          <span>Hide <code>detail</code> namespaces</span>
        </label>
        <div className={styles.srOnly} role="status" aria-live="polite">
          {matchAnnouncement}
        </div>
      </div>

      {viewMode === 'tree' && (
        <div className={styles.tree}>
          {filteredTree.pinnedRoot && (
            <div className={styles.domainGroup}>
              <NamespaceNode
                node={filteredTree.pinnedRoot}
                currentRoute={activeRoute}
                query={trimmedQuery}
                hideDetail={hideDetail}
                openNamespaces={openNamespaces}
                openKinds={openKinds}
                onToggleNamespace={toggleNamespace}
                onToggleKind={toggleKind}
              />
            </div>
          )}

          {filteredTree.domains.map((domain) => (
            <div key={domain.id} className={styles.domainGroup}>
              <p className={styles.domainHeader}>{domain.label}</p>
              {domain.nodes.map((node) => (
                <NamespaceNode
                  key={node.name}
                  node={node}
                  currentRoute={activeRoute}
                  query={trimmedQuery}
                  hideDetail={hideDetail}
                  openNamespaces={openNamespaces}
                  openKinds={openKinds}
                  onToggleNamespace={toggleNamespace}
                  onToggleKind={toggleKind}
                />
              ))}
            </div>
          ))}

          {!filteredTree.pinnedRoot && filteredTree.domains.length === 0 && (
            <p className={styles.emptyState}>
              No matching namespaces or symbols.
            </p>
          )}
        </div>
      )}

      {viewMode === 'flat' && (
        <div className={styles.tree}>
          {flatNodes.length > 0 ? flatNodes.map((node) => (
            <NamespaceNode
              key={node.name}
              node={node}
              currentRoute={activeRoute}
              query={trimmedQuery}
              hideDetail={hideDetail}
              openNamespaces={openNamespaces}
              openKinds={openKinds}
              onToggleNamespace={toggleNamespace}
              onToggleKind={toggleKind}
              showFullName
            />
          )) : (
            <p className={styles.emptyState}>
              No matching namespaces or symbols.
            </p>
          )}
        </div>
      )}

      {viewMode === 'kind' && (
        <div className={styles.tree}>
          {!filteredByKind ? (
            <p className={styles.loadingNote}>Loading symbol index…</p>
          ) : (
            <>
              {KIND_GROUPS.map(({key, label}) => {
                const items = filteredByKind[key] || [];
                if (items.length === 0) {
                  return null;
                }
                const isOpen = Boolean(trimmedQuery) ||
                  openByKindGroups.has(key);
                const visible = trimmedQuery ? items :
                  items.slice(0, MAX_BY_KIND_ITEMS);
                return (
                  <div key={key} className={styles.kindSection}>
                    <button
                      type="button"
                      className={styles.kindToggle}
                      aria-expanded={isOpen}
                      onClick={() => toggleByKindGroup(key)}
                    >
                      {isOpen ?
                        <ChevronDown size={13} aria-hidden="true" /> :
                        <ChevronRight size={13} aria-hidden="true" />}
                      <span>{label}</span>
                      <span className={styles.kindCount}>{items.length}</span>
                    </button>
                    {isOpen && (
                      <ul className={styles.symbolList}>
                        {visible.map((sym) => {
                          const symActive = symbolMatchesRoute(
                              sym.route, activeRoute);
                          const shortNs = sym.namespace === '::' ?
                            '::' : sym.namespace.replace(/^gridlock::/, '');
                          return (
                            <li key={`${sym.route}:${sym.name}`}>
                              <a
                                className={`${styles.symbolLink} ${symActive ? styles.symbolLinkActive : ''}`}
                                href={sym.href}
                                aria-current={symActive ? 'page' : undefined}
                                title={`${sym.namespace}::${sym.name}`}
                              >
                                <span className={styles.symbolText}>
                                  <HighlightText text={sym.name} query={trimmedQuery} />
                                </span>
                                <span className={styles.symbolQualifier}>
                                  {shortNs}
                                </span>
                              </a>
                            </li>
                          );
                        })}
                        {!trimmedQuery && items.length > MAX_BY_KIND_ITEMS && (
                          <li className={styles.moreNote}>
                            Showing {MAX_BY_KIND_ITEMS} of {items.length} — filter to narrow
                          </li>
                        )}
                      </ul>
                    )}
                  </div>
                );
              })}
              {KIND_GROUPS.every(({key}) =>
                (filteredByKind[key] || []).length === 0) && (
                <p className={styles.emptyState}>
                  No matching symbols.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
