import {describe, expect, it} from 'vitest';

import {
  buildFileGroupedScope,
  buildNamespaceHierarchy,
  classifySourceScope,
  isDetailNamespace,
  parseNamespaceSymbols,
} from '../../../src/content/cpp-sidebar.js';

describe('MrDocs C++ sidebar hierarchy builder', () => {
  it('classifies source paths into src, testing, and plugin scopes', () => {
    expect(classifySourceScope('include/gridlock/plugin_api.h')).toBe('plugin');
    expect(classifySourceScope('include/custom/sdk.hpp')).toBe('plugin');
    expect(classifySourceScope('tests/core/test_config.cpp')).toBe('testing');
    expect(classifySourceScope('testing/harness.hpp')).toBe('testing');
    expect(classifySourceScope('src/core/execution/TriggerScope.hpp')).toBe('src');
    expect(classifySourceScope('plugins/gridlock_lua/LuaVmRuntime.hpp')).toBe('src');
  });

  it('groups ./include header symbols cleanly by header path', () => {
    const byFile = new Map([
      ['include/gridlock/plugin_api.h', {
        types: [{name: 'gridlock_host_api_t', route: 'gridlock_host_api_t', href: '/docs/cpp/gridlock_host_api_t/', kind: 'type'}],
        functions: [],
        enumsAndAliases: [],
      }],
    ]);
    const scope = buildFileGroupedScope(byFile, {indexHref: '/docs/cpp/plugin/'});
    expect(scope.domains).toHaveLength(1);
    expect(scope.domains[0].label).toBe('include/gridlock/');
    expect(scope.domains[0].nodes[0].shortName).toBe('plugin_api.h');
    expect(scope.totalSymbols).toBe(1);
  });

  it('detects detail and internal namespaces', () => {
    expect(isDetailNamespace('gridlock::core::detail')).toBe(true);
    expect(isDetailNamespace('gridlock::detail')).toBe(true);
    expect(isDetailNamespace('gridlock::core::internal')).toBe(true);
    expect(isDetailNamespace('gridlock::core::execution')).toBe(false);
    expect(isDetailNamespace('gridlock::ui')).toBe(false);
  });

  it('extracts Types, Functions, and Enums & Aliases from MrDocs HTML', () => {
    const sampleHtml = `
      <h2>Types</h2>
      <table><tbody>
        <tr><td><a href="/docs/cpp/gridlock/core/execution/TriggerScope/"><code>TriggerScope</code></a></td><td>Scope</td></tr>
      </tbody></table>
      <h2>Enums</h2>
      <table><tbody>
        <tr><td><a href="/docs/cpp/gridlock/core/execution/HitPolicyKind/"><code>HitPolicyKind</code></a></td><td>Policy</td></tr>
      </tbody></table>
      <h2>Type Aliases</h2>
      <table><tbody>
        <tr><td><a href="/docs/cpp/gridlock/core/execution/RankId/"><code>RankId</code></a></td><td>Alias</td></tr>
      </tbody></table>
      <h2>Functions</h2>
      <table><tbody>
        <tr><td><a href="/docs/cpp/gridlock/core/execution/deserializeSpecJson/"><code>deserializeSpecJson</code></a></td></tr>
      </tbody></table>
    `;
    const parsed = parseNamespaceSymbols(sampleHtml, '/docs/cpp/');
    expect(parsed.types.map((s) => s.name)).toEqual(['TriggerScope']);
    expect(parsed.functions.map((s) => s.name)).toEqual(['deserializeSpecJson']);
    expect(parsed.enumsAndAliases.map((s) => s.name)).toEqual([
      'HitPolicyKind',
      'RankId',
    ]);
  });

  it('builds a nested subsystem tree with gridlock pinned and domains grouped', () => {
    const makeNode = (name) => ({
      name,
      shortName: name.split('::').pop(),
      route: name.replace(/::/g, '/'),
      href: `/docs/cpp/${name.replace(/::/g, '/')}/`,
      isGlobal: false,
      isDetail: isDetailNamespace(name),
      counts: {types: 1, functions: 0, enumsAndAliases: 0, total: 1},
      symbols: {types: [], functions: [], enumsAndAliases: []},
      children: [],
    });

    const hierarchy = buildNamespaceHierarchy([
      makeNode('gridlock'),
      makeNode('gridlock::core'),
      makeNode('gridlock::core::execution'),
      makeNode('gridlock::core::detail'),
      makeNode('gridlock::mi'),
      makeNode('gridlock::ui'),
      makeNode('gridlock::ui::dialogs'),
    ]);

    expect(hierarchy.pinnedRoot?.name).toBe('gridlock');
    const coreDomain = hierarchy.domains.find((d) => d.id === 'core');
    expect(coreDomain?.nodes[0].name).toBe('gridlock::core');
    expect(coreDomain?.nodes[0].children.map((c) => c.name)).toEqual([
      'gridlock::core::execution',
      'gridlock::core::detail',
    ]);
    const uiDomain = hierarchy.domains.find((d) => d.id === 'ui');
    expect(uiDomain?.nodes[0].children.map((c) => c.shortName)).toEqual(['dialogs']);
  });
});
