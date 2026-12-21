import fs from 'node:fs';
import path from 'node:path';

import {extractSourceFilePath, loadApiManifest} from './api.js';
import {loadTestingManifest} from './testing.js';

const API_ROOT = import.meta.env?.DOCS_API_ROOT ||
  path.resolve(process.cwd(), '.work/generated/api');

const DOMAIN_DEFS = [
  {
    id: 'core',
    label: 'Core & Execution',
    roots: ['gridlock::core', 'gridlock::cli', 'gridlock::models'],
  },
  {
    id: 'backends',
    label: 'Debugger Backends (MI / MPIR)',
    roots: ['gridlock::backend', 'gridlock::mi'],
  },
  {
    id: 'hpc',
    label: 'HPC & Telemetry',
    roots: ['gridlock::hpc'],
  },
  {
    id: 'ui',
    label: 'UI & Editor',
    roots: ['gridlock::ui'],
  },
  {
    id: 'services',
    label: 'Services & Lua Host',
    roots: ['gridlock::services', 'gridlock::lua_host'],
  },
];

const PLUGIN_HEADER_ORDER = [
  'include/gridlock/plugin_api.h',
  'include/gridlock/plugin_core_api.h',
  'include/gridlock/plugin_buf_api.h',
  'include/gridlock/plugin_keymap_api.h',
  'include/gridlock/plugin_autocmd_api.h',
  'include/gridlock/plugin_dbg_api.h',
  'include/gridlock/plugin_ui_api.h',
  'include/gridlock/plugin_editor_extras_api.h',
  'include/gridlock/plugin_mcp_api.h',
];

const manifestCache = new Map();

function decodeHtmlEntities(text) {
  return String(text || '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, '\'');
}

/**
 * Classifies a repo-relative source file path into one of the three reference
 * scopes: 'plugin' (./include), 'testing' (./tests or ./testing), or 'src'.
 */
export function classifySourceScope(sourcePath) {
  const normalized = String(sourcePath || '').replace(/^\/+/, '');
  if (normalized.startsWith('include/')) {
    return 'plugin';
  }
  if (normalized.startsWith('testing/') || normalized.startsWith('tests/')) {
    return 'testing';
  }
  return 'src';
}

/**
 * Checks whether a C++ namespace name represents an internal/detail namespace
 * (e.g. gridlock::detail, gridlock::core::detail).
 */
export function isDetailNamespace(name) {
  return String(name || '')
      .split('::')
      .some((seg) => seg === 'detail' || seg === 'internal');
}

/**
 * Extracts exported Types, Functions, and Enums & Aliases from a MrDocs
 * namespace HTML page.
 */
export function parseNamespaceSymbols(html, baseHref) {
  const types = [];
  const functions = [];
  const enumsAndAliases = [];
  const seen = {
    types: new Set(),
    functions: new Set(),
    enumsAndAliases: new Set(),
  };

  if (typeof html !== 'string' || !html) {
    return {types, functions, enumsAndAliases};
  }

  const sections = html.split(/<h2[^>]*>/).slice(1);
  for (const section of sections) {
    const closeIdx = section.indexOf('</h2>');
    if (closeIdx < 0) {
      continue;
    }
    const heading = section.slice(0, closeIdx).trim();
    let bucketKey = null;
    if (heading === 'Types') {
      bucketKey = 'types';
    } else if (heading === 'Functions') {
      bucketKey = 'functions';
    } else if (heading === 'Enums' || heading === 'Type Aliases') {
      bucketKey = 'enumsAndAliases';
    }
    if (!bucketKey) {
      continue;
    }

    const bucket = bucketKey === 'types' ? types :
      bucketKey === 'functions' ? functions : enumsAndAliases;
    const seenSet = seen[bucketKey];
    const kindLabel = heading === 'Type Aliases' ? 'alias' :
      heading === 'Enums' ? 'enum' :
      heading === 'Functions' ? 'function' : 'type';

    const rowRegex = /<tr><td><a\s+href="([^"]+)"><code>([^<]+)<\/code><\/a>/g;
    for (const match of section.matchAll(rowRegex)) {
      const rawHref = match[1];
      const name = decodeHtmlEntities(match[2]).trim();
      if (!name || !rawHref) {
        continue;
      }
      const href = baseHref !== '/docs/cpp/' && rawHref.startsWith('/docs/cpp/') ?
        `${baseHref}${rawHref.slice('/docs/cpp/'.length)}` : rawHref;
      const route = href
          .replace(baseHref, '')
          .replace(/\/$/, '');
      const dedupeKey = `${route}::${name}`;
      if (seenSet.has(dedupeKey)) {
        continue;
      }
      seenSet.add(dedupeKey);
      bucket.push({name, route, href, kind: kindLabel});
    }
  }

  types.sort((a, b) => a.name.localeCompare(b.name));
  functions.sort((a, b) => a.name.localeCompare(b.name));
  enumsAndAliases.sort((a, b) => a.name.localeCompare(b.name));

  return {types, functions, enumsAndAliases};
}

function createNode(entry, baseHref, symbols) {
  const isGlobal = !entry.route;
  const segments = isGlobal ? [] : entry.name.split('::');
  const shortName = isGlobal ? 'Global (::)' : segments[segments.length - 1];
  const href = entry.route ? `${baseHref}${entry.route}/` : baseHref;
  const counts = {
    types: symbols.types.length,
    functions: symbols.functions.length,
    enumsAndAliases: symbols.enumsAndAliases.length,
    total: symbols.types.length + symbols.functions.length +
      symbols.enumsAndAliases.length,
  };
  return {
    name: isGlobal ? '::' : entry.name,
    shortName,
    route: entry.route || '',
    href,
    isGlobal,
    isDetail: !isGlobal && isDetailNamespace(entry.name),
    counts,
    symbols,
    children: [],
  };
}

/**
 * Builds the nested namespace tree, architectural domain groups, and flat list
 * for the `src` C++ Reference scope.
 */
export function buildNamespaceHierarchy(namespaceNodes) {
  const byName = new Map();
  for (const node of namespaceNodes) {
    byName.set(node.name, {...node, children: []});
  }

  const rootGridlock = byName.get('gridlock') || null;
  const globalNode = byName.get('::') || null;

  const subsystemRoots = [];
  for (const node of byName.values()) {
    if (node.name === 'gridlock' || node.name === '::') {
      continue;
    }
    const parts = node.name.split('::');
    if (parts.length > 2) {
      const parentName = parts.slice(0, -1).join('::');
      const parent = byName.get(parentName);
      if (parent) {
        parent.children.push(node);
        continue;
      }
    }
    subsystemRoots.push(node);
  }

  const sortRecursive = (nodes) => {
    nodes.sort((a, b) => {
      if (a.isDetail !== b.isDetail) {
        return a.isDetail ? 1 : -1;
      }
      return a.shortName.localeCompare(b.shortName);
    });
    for (const node of nodes) {
      if (node.children.length > 0) {
        sortRecursive(node.children);
      }
    }
  };
  sortRecursive(subsystemRoots);

  const assigned = new Set();
  const domains = [];
  for (const def of DOMAIN_DEFS) {
    const nodes = [];
    for (const rootName of def.roots) {
      const match = subsystemRoots.find((n) => n.name === rootName);
      if (match) {
        nodes.push(match);
        assigned.add(match.name);
      }
    }
    if (nodes.length > 0) {
      domains.push({id: def.id, label: def.label, nodes});
    }
  }

  const remaining = subsystemRoots.filter((n) => !assigned.has(n.name));
  if (globalNode && globalNode.counts.total > 0) {
    remaining.push(globalNode);
  }
  if (remaining.length > 0) {
    domains.push({id: 'other', label: 'Global & Other', nodes: remaining});
  }

  return {
    pinnedRoot: rootGridlock,
    domains,
  };
}

function buildByKind(nodes) {
  const byKind = {types: [], functions: [], enumsAndAliases: []};
  const visit = (node) => {
    for (const kindKey of ['types', 'functions', 'enumsAndAliases']) {
      for (const sym of node.symbols?.[kindKey] || []) {
        byKind[kindKey].push({
          ...sym,
          namespace: node.name,
          isDetail: Boolean(node.isDetail),
        });
      }
    }
    for (const child of node.children || []) {
      visit(child);
    }
  };
  for (const node of nodes) {
    visit(node);
  }
  for (const kindKey of ['types', 'functions', 'enumsAndAliases']) {
    byKind[kindKey].sort((a, b) =>
      a.name.localeCompare(b.name) || a.namespace.localeCompare(b.namespace));
  }
  return byKind;
}

/**
 * Builds a directory/header-grouped tree for `plugin` (./include) or
 * `testing` (./tests & ./testing) scopes from classified symbols.
 */
export function buildFileGroupedScope(symbolsByFile, {
  indexHref,
  preferredOrder = [],
}) {
  const byDir = new Map();
  for (const [filePath, symbols] of symbolsByFile.entries()) {
    const dir = path.posix.dirname(filePath);
    if (!byDir.has(dir)) {
      byDir.set(dir, []);
    }
    const types = symbols.types.sort((a, b) => a.name.localeCompare(b.name));
    const functions = symbols.functions.sort((a, b) => a.name.localeCompare(b.name));
    const enumsAndAliases = symbols.enumsAndAliases
        .sort((a, b) => a.name.localeCompare(b.name));
    const total = types.length + functions.length + enumsAndAliases.length;
    if (total === 0) {
      continue;
    }
    const baseName = path.posix.basename(filePath);
    const anchor = baseName.replace(/[^a-zA-Z0-9_-]/g, '-');
    byDir.get(dir).push({
      name: filePath,
      shortName: baseName,
      route: `file:${filePath}`,
      href: `${indexHref}#${anchor}`,
      isGlobal: false,
      isDetail: false,
      counts: {
        types: types.length,
        functions: functions.length,
        enumsAndAliases: enumsAndAliases.length,
        total,
      },
      symbols: {types, functions, enumsAndAliases},
      children: [],
    });
  }

  const domains = [...byDir.keys()].sort().map((dir) => {
    const nodes = byDir.get(dir).sort((a, b) => {
      const ia = preferredOrder.indexOf(a.name);
      const ib = preferredOrder.indexOf(b.name);
      if (ia !== -1 || ib !== -1) {
        if (ia === -1) {
          return 1;
        }
        if (ib === -1) {
          return -1;
        }
        return ia - ib;
      }
      return a.shortName.localeCompare(b.shortName);
    });
    return {
      id: dir,
      label: `${dir}/`,
      nodes,
    };
  });

  const allNodes = domains.flatMap((d) => d.nodes);
  return {
    pinnedRoot: null,
    domains,
    byKind: buildByKind(allNodes),
    totalSymbols: allNodes.reduce((acc, n) => acc + n.counts.total, 0),
  };
}

/**
 * Builds the `testing` sidebar scope from the extracted testing manifest,
 * organizing C++ suites, harnesses/fixtures, and E2E JS test scripts into
 * collapsible groups with searchable test cases and helpers.
 */
export function buildTestingScopeFromManifest(testingManifest) {
  const categoryOrder = [
    {id: 'cpp-suites', label: 'C++ Unit & Integration Suites'},
    {id: 'harnesses-fixtures', label: 'Test Harnesses & Fixtures'},
    {id: 'e2e-js', label: 'E2E JS Test Scripts'},
  ];

  const domains = [];
  for (const cat of categoryOrder) {
    const items = (testingManifest.items || [])
        .filter((item) => item.categoryId === cat.id);
    if (items.length === 0) {
      continue;
    }

    const nodes = items.map((item) => {
      const types = (item.suites || []).map((suiteName) => ({
        name: suiteName,
        route: `testing/${item.slug}`,
        href: `${item.href}#suites`,
        kind: 'type',
      }));
      const functions = [
        ...(item.cases || []).map((c) => ({
          name: c.name,
          route: `testing/${item.slug}`,
          href: `${item.href}#cases`,
          kind: 'function',
        })),
        ...(item.exports || []).map((fn) => ({
          name: fn.name,
          route: `testing/${item.slug}`,
          href: `${item.href}#exports`,
          kind: 'function',
        })),
      ];
      const enumsAndAliases = (item.cliFlags || []).map((flag) => ({
        name: flag,
        route: `testing/${item.slug}`,
        href: `${item.href}#cli-flags`,
        kind: 'alias',
      }));

      return {
        name: item.path,
        shortName: item.name,
        route: `testing/${item.slug}`,
        href: item.href,
        isGlobal: false,
        isDetail: false,
        counts: {
          types: types.length,
          functions: functions.length,
          enumsAndAliases: enumsAndAliases.length,
          total: types.length + functions.length + enumsAndAliases.length,
        },
        symbols: {types, functions, enumsAndAliases},
        children: [],
      };
    });

    domains.push({id: cat.id, label: cat.label, nodes});
  }

  const allNodes = domains.flatMap((d) => d.nodes);
  return {
    pinnedRoot: null,
    domains,
    byKind: buildByKind(allNodes),
    totalSymbols: allNodes.length,
  };
}

function readSymbolSourcePath(pagesDir, route, routeToFile) {
  const relFile = routeToFile.get(route) || (route ? `${route}.html` : 'index.html');
  const fullPath = path.join(pagesDir, relFile);
  if (!fs.existsSync(fullPath)) {
    return '';
  }
  const html = fs.readFileSync(fullPath, 'utf8');
  return extractSourceFilePath(html);
}

/**
 * Loads (and caches) the precomputed 3-scope MrDocs sidebar manifest
 * (`src`, `testing`, `plugin`) and route-to-scope lookup for a version.
 */
export function loadCppSidebarManifest(versionId = 'latest') {
  if (manifestCache.has(versionId)) {
    return manifestCache.get(versionId);
  }

  const manifest = loadApiManifest(versionId);
  if (!manifest || manifest.status !== 'generated') {
    const empty = {
      versionId,
      manifestUrl: null,
      full: null,
      routeScopes: new Map(),
    };
    manifestCache.set(versionId, empty);
    return empty;
  }

  const baseHref = versionId === 'latest' ?
    '/docs/cpp/' :
    `/docs/${encodeURIComponent(versionId)}/cpp/`;
  const pagesDir = path.join(API_ROOT, versionId, 'pages');

  const routeToFile = new Map();
  for (const r of manifest.routes || []) {
    if (r.route && r.file) {
      routeToFile.set(r.route, r.file);
    }
  }

  const routeScopes = new Map();
  const pluginByFile = new Map();
  const testingByFile = new Map();
  const srcNamespaceNodes = [];

  const addFileSymbol = (map, filePath, kindKey, sym) => {
    if (!map.has(filePath)) {
      map.set(filePath, {types: [], functions: [], enumsAndAliases: []});
    }
    const bucket = map.get(filePath)[kindKey];
    if (!bucket.some((item) => item.route === sym.route && item.name === sym.name)) {
      bucket.push(sym);
    }
  };

  const namespacesToScan = [...(manifest.namespaces || [])];
  if (!namespacesToScan.some((ns) => !ns.route) &&
      fs.existsSync(path.join(pagesDir, 'index.html'))) {
    namespacesToScan.unshift({route: '', name: '::'});
  }

  for (const ns of namespacesToScan) {
    const relFile = ns.route ? `${ns.route}.html` : 'index.html';
    const fullPath = path.join(pagesDir, relFile);
    const html = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : '';
    const parsed = parseNamespaceSymbols(html, baseHref);

    const srcSymbols = {types: [], functions: [], enumsAndAliases: []};
    for (const kindKey of ['types', 'functions', 'enumsAndAliases']) {
      for (const sym of parsed[kindKey]) {
        const sourcePath = readSymbolSourcePath(pagesDir, sym.route, routeToFile);
        const scope = classifySourceScope(sourcePath);
        routeScopes.set(sym.route, scope);
        if (scope === 'plugin') {
          addFileSymbol(pluginByFile, sourcePath, kindKey, sym);
        } else if (scope === 'testing') {
          addFileSymbol(testingByFile, sourcePath, kindKey, sym);
        } else {
          srcSymbols[kindKey].push(sym);
        }
      }
    }

    srcNamespaceNodes.push(createNode(ns, baseHref, srcSymbols));
  }

  const srcHierarchy = buildNamespaceHierarchy(srcNamespaceNodes);
  const srcRootList = [
    ...(srcHierarchy.pinnedRoot ? [srcHierarchy.pinnedRoot] : []),
    ...srcHierarchy.domains.flatMap((d) => d.nodes),
  ];

  const srcScope = {
    pinnedRoot: srcHierarchy.pinnedRoot,
    domains: srcHierarchy.domains,
    byKind: buildByKind(srcRootList),
    totalSymbols: srcNamespaceNodes.reduce((acc, n) => acc + n.counts.total, 0),
  };

  const pluginScope = buildFileGroupedScope(pluginByFile, {
    indexHref: `${baseHref}plugin/`,
    preferredOrder: PLUGIN_HEADER_ORDER,
  });

  const testingManifest = loadTestingManifest();
  const testingScope = testingManifest && testingManifest.items?.length > 0 ?
    buildTestingScopeFromManifest(testingManifest) :
    buildFileGroupedScope(testingByFile, {
      indexHref: `${baseHref}testing/`,
    });

  const full = {
    schemaVersion: 2,
    versionId,
    baseHref,
    scopes: {
      src: srcScope,
      testing: testingScope,
      plugin: pluginScope,
    },
  };

  const result = {
    versionId,
    manifestUrl: `${baseHref}sidebar-manifest.json`,
    full,
    routeScopes,
  };
  manifestCache.set(versionId, result);
  return result;
}

/**
 * Resolves which sidebar scope ('src', 'testing', or 'plugin') owns a given
 * MrDocs symbol route (including member sub-routes like struct/field).
 */
export function getSymbolScope(versionId, symbolRoute) {
  if (!symbolRoute) {
    return 'src';
  }
  if (symbolRoute === 'plugin' || symbolRoute === 'plugin-abi') {
    return 'plugin';
  }
  if (symbolRoute === 'testing') {
    return 'testing';
  }
  const {routeScopes} = loadCppSidebarManifest(versionId);
  if (routeScopes.has(symbolRoute)) {
    return routeScopes.get(symbolRoute);
  }
  // Check parent symbol route (e.g. gridlock_host_api_t/core -> gridlock_host_api_t).
  const parts = symbolRoute.split('/');
  while (parts.length > 1) {
    parts.pop();
    const candidate = parts.join('/');
    if (routeScopes.has(candidate)) {
      return routeScopes.get(candidate);
    }
  }
  return 'src';
}
