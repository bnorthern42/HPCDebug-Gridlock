/**
 * Lazy-loaded, cached client-side search engine for public/cpp-symbols.json.
 * Never fetches on initial page load; loads once on first SearchDialog open
 * or query and gracefully falls back to [] on network/parse failures.
 */

const SYMBOLS_URL = '/cpp-symbols.json';

const SCOPE_RANK = {
  src: 1,
  plugin: 2,
  testing: 3,
};

const KIND_RANK = {
  class: 1,
  struct: 2,
  ns: 3,
  fn: 4,
  enum: 5,
  alias: 6,
  macro: 7,
  test: 8,
};

let cachedEntries = null;
let loadPromise = null;

/** Normalizes raw [name, kind, url, scope] tuples and precomputes lowercase keys. */
export function prepareSymbolEntries(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }
  const entries = [];
  for (const tuple of raw) {
    if (!Array.isArray(tuple) || tuple.length < 4) {
      continue;
    }
    const [name, kind, url, scope] = tuple;
    if (typeof name !== 'string' || typeof kind !== 'string' ||
        typeof url !== 'string' || typeof scope !== 'string') {
      continue;
    }
    entries.push({
      name,
      lower: name.toLowerCase(),
      kind,
      url,
      scope,
    });
  }
  return entries;
}

/** Lazy-loads and caches /cpp-symbols.json in module scope. */
export async function loadCppSymbols(fetchImpl = globalThis.fetch) {
  if (cachedEntries !== null) {
    return cachedEntries;
  }
  if (loadPromise) {
    return loadPromise;
  }
  loadPromise = (async () => {
    try {
      if (typeof fetchImpl !== 'function') {
        cachedEntries = [];
        return cachedEntries;
      }
      const response = await fetchImpl(SYMBOLS_URL);
      if (!response.ok) {
        cachedEntries = [];
        return cachedEntries;
      }
      const data = await response.json();
      cachedEntries = prepareSymbolEntries(data);
      return cachedEntries;
    } catch {
      cachedEntries = [];
      return cachedEntries;
    } finally {
      loadPromise = null;
    }
  })();
  return loadPromise;
}

/** Resets module cache (for unit tests). */
export function resetCppSymbolsCache() {
  cachedEntries = null;
  loadPromise = null;
}

/**
 * Deterministically ranks matching C++/Plugin/Testing symbols:
 * 1. Exact case-insensitive match
 * 2. Prefix match
 * 3. Substring match
 */
export function searchCppSymbols(entries, rawQuery, {limit = 10} = {}) {
  const query = String(rawQuery || '').trim().toLowerCase();
  if (query.length < 2 || !Array.isArray(entries) || entries.length === 0) {
    return {items: [], total: 0};
  }

  const exact = [];
  const prefix = [];
  const substring = [];

  for (const entry of entries) {
    if (entry.lower === query) {
      exact.push(entry);
    } else if (entry.lower.startsWith(query)) {
      prefix.push(entry);
    } else if (entry.lower.includes(query)) {
      substring.push(entry);
    }
  }

  const compare = (a, b) =>
    ((SCOPE_RANK[a.scope] ?? 99) - (SCOPE_RANK[b.scope] ?? 99)) ||
    ((KIND_RANK[a.kind] ?? 99) - (KIND_RANK[b.kind] ?? 99)) ||
    (a.name.length - b.name.length) ||
    (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) ||
    (a.url < b.url ? -1 : a.url > b.url ? 1 : 0);

  exact.sort(compare);
  prefix.sort(compare);
  substring.sort(compare);

  const combined = [...exact, ...prefix, ...substring];
  return {
    items: combined.slice(0, limit),
    total: combined.length,
  };
}
