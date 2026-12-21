import {beforeEach, expect, test, vi} from 'vitest';

import {
  loadCppSymbols,
  prepareSymbolEntries,
  resetCppSymbolsCache,
  searchCppSymbols,
} from '../../../src/lib/cpp-symbol-search.js';
import {
  inferMrDocsKind,
  normalizeSymbolTuples,
} from '../../../tooling/lib/api/symbols-index.js';

beforeEach(() => {
  resetCppSymbolsCache();
});

test('ranks exact matches first, prefix second, substring third, and caps results', () => {
  const entries = prepareSymbolEntries([
    ['MyDetachablePaneHostHelper', 'class', '/docs/cpp/gridlock/ui/MyDetachablePaneHostHelper/', 'src'],
    ['DetachablePaneHostChrome', 'class', '/docs/cpp/gridlock/ui/DetachablePaneHostChrome/', 'src'],
    ['DetachablePaneHost', 'class', '/docs/cpp/gridlock/ui/DetachablePaneHost/', 'src'],
    ['gridlock_plugin_init', 'fn', '/docs/cpp/gridlock_plugin_init/', 'plugin'],
  ]);

  const res = searchCppSymbols(entries, 'detachablepanehost', {limit: 10});
  expect(res.total).toBe(3);
  expect(res.items.map((x) => x.name)).toEqual([
    'DetachablePaneHost',
    'DetachablePaneHostChrome',
    'MyDetachablePaneHostHelper',
  ]);

  // Queries shorter than 2 characters return empty without scanning.
  expect(searchCppSymbols(entries, 'd')).toEqual({items: [], total: 0});
});

test('lazy-loads and caches /cpp-symbols.json and falls back gracefully on error', async () => {
  const fetchOk = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => [
      ['gridlock_plugin_init', 'fn', '/docs/cpp/gridlock_plugin_init/', 'plugin'],
    ],
  });

  const first = await loadCppSymbols(fetchOk);
  const second = await loadCppSymbols(fetchOk);
  expect(fetchOk).toHaveBeenCalledTimes(1);
  expect(fetchOk).toHaveBeenCalledWith('/cpp-symbols.json');
  expect(first).toBe(second);
  expect(first[0].lower).toBe('gridlock_plugin_init');

  resetCppSymbolsCache();
  const fetchFail = vi.fn().mockRejectedValue(new Error('offline'));
  expect(await loadCppSymbols(fetchFail)).toEqual([]);
});

test('normalizes, deduplicates, and deterministically sorts symbol tuples', () => {
  const tuples = normalizeSymbolTuples([
    ['Foo', 'class', '/docs/cpp/Foo/', 'src'],
    ['Foo', 'class', '/docs/cpp/Foo/', 'src'],
    ['Bar', 'fn', '/docs/cpp/Bar/', 'plugin'],
    ['', 'fn', '/docs/cpp/Bad/', 'src'],
  ]);
  expect(tuples).toEqual([
    ['Bar', 'fn', '/docs/cpp/Bar/', 'plugin'],
    ['Foo', 'class', '/docs/cpp/Foo/', 'src'],
  ]);

  expect(inferMrDocsKind(
      '<pre><code class="source-code cpp">class DetachablePaneHost final</code></pre>',
      'type',
  )).toBe('class');
  expect(inferMrDocsKind(
      '<pre><code class="source-code cpp">struct gridlock_host_api_s</code></pre>',
      'type',
  )).toBe('struct');
});
