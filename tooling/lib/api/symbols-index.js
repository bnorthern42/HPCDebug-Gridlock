import fs from 'node:fs';
import path from 'node:path';

import {loadApiManifest} from '../../../src/content/api.js';
import {loadCppSidebarManifest} from '../../../src/content/cpp-sidebar.js';
import {loadTestingManifest} from '../../../src/content/testing.js';

const KIND_PRIORITY = {
  ns: 1,
  class: 2,
  struct: 3,
  fn: 4,
  enum: 5,
  alias: 6,
  macro: 7,
  test: 8,
};

const SCOPE_PRIORITY = {
  src: 1,
  plugin: 2,
  testing: 3,
};

/**
 * Infers a normalized short kind tag ('class', 'struct', 'enum', 'alias',
 * 'fn', 'macro') from a rendered MrDocs symbol HTML page when available.
 */
export function inferMrDocsKind(html, fallbackKind) {
  if (typeof html === 'string' && html) {
    const synMatch = html.match(/<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/i);
    if (synMatch) {
      const code = synMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (/^#\s*define\b/.test(code)) {
        return 'macro';
      }
      if (/^(?:template\s*<[^>]*>\s*)?class\b/.test(code)) {
        return 'class';
      }
      if (/^(?:template\s*<[^>]*>\s*)?struct\b/.test(code)) {
        return 'struct';
      }
      if (/^enum\b/.test(code)) {
        return 'enum';
      }
      if (/^(?:typedef|using)\b/.test(code)) {
        return 'alias';
      }
    }
  }
  switch (fallbackKind) {
    case 'namespace':
    case 'ns':
      return 'ns';
    case 'function':
    case 'fn':
      return 'fn';
    case 'enum':
      return 'enum';
    case 'alias':
      return 'alias';
    case 'struct':
      return 'struct';
    case 'macro':
      return 'macro';
    case 'test':
      return 'test';
    default:
      return 'class';
  }
}

function normalizeUrl(href) {
  const clean = String(href || '').trim();
  if (!clean) {
    return '';
  }
  return clean.startsWith('/') ? clean : `/${clean}`;
}

/**
 * Deduplicates and deterministically sorts compact symbol tuples:
 * [SymbolName, kind, url, scope].
 */
export function normalizeSymbolTuples(rawTuples) {
  const seen = new Set();
  const out = [];
  for (const tuple of rawTuples) {
    const [rawName, rawKind, rawUrl, rawScope] = tuple;
    const name = String(rawName || '').trim();
    const kind = String(rawKind || '').trim();
    const url = normalizeUrl(rawUrl);
    const scope = String(rawScope || '').trim();
    if (!name || !kind || !url || !scope) {
      continue;
    }
    const key = `${name}\0${kind}\0${url}\0${scope}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    out.push([name, kind, url, scope]);
  }
  out.sort((a, b) =>
    (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0) ||
    ((SCOPE_PRIORITY[a[3]] ?? 99) - (SCOPE_PRIORITY[b[3]] ?? 99)) ||
    ((KIND_PRIORITY[a[1]] ?? 99) - (KIND_PRIORITY[b[1]] ?? 99)) ||
    (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0));
  return out;
}

/**
 * Builds the flat tuple-based C++ / Plugin / Testing symbol index from the
 * latest generated MrDocs reference output and testing manifest.
 */
export function buildCppSymbolsTuples(config) {
  const apiManifest = loadApiManifest('latest');
  const tuples = [];

  if (apiManifest && apiManifest.status === 'generated') {
    const pagesDir = path.join(config.generatedRoot, 'api', 'latest', 'pages');
    const routeToFile = new Map();
    for (const r of apiManifest.routes || []) {
      if (r.route && r.file) {
        routeToFile.set(r.route, r.file);
      }
    }

    const kindCache = new Map();
    const resolveKind = (route, fallback) => {
      if (fallback === 'function') {
        return 'fn';
      }
      if (fallback === 'enum' || fallback === 'alias') {
        return fallback;
      }
      if (kindCache.has(route)) {
        return kindCache.get(route);
      }
      const rel = routeToFile.get(route) || `${route}.html`;
      const full = path.join(pagesDir, rel);
      const html = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
      const inferred = inferMrDocsKind(html, fallback);
      kindCache.set(route, inferred);
      return inferred;
    };

    // 1. Namespaces in src scope
    for (const ns of apiManifest.namespaces || []) {
      if (!ns.route || !ns.name || ns.name === '::') {
        continue;
      }
      tuples.push([ns.name, 'ns', `/docs/cpp/${ns.route}/`, 'src']);
    }

    // 2. Scoped symbols from the 3-scope sidebar manifest (src + plugin)
    const {full} = loadCppSidebarManifest('latest');
    if (full?.scopes) {
      for (const scopeKey of ['src', 'plugin']) {
        const byKind = full.scopes[scopeKey]?.byKind;
        if (!byKind) {
          continue;
        }
        for (const group of ['types', 'functions', 'enumsAndAliases']) {
          for (const sym of byKind[group] || []) {
            const kind = resolveKind(sym.route, sym.kind);
            tuples.push([sym.name, kind, sym.href, scopeKey]);
          }
        }
      }
    }
  }

  // 3. Testing scope (files, test suite classes, and test cases/helpers)
  const testingManifest = loadTestingManifest();
  if (testingManifest && Array.isArray(testingManifest.items)) {
    for (const item of testingManifest.items) {
      tuples.push([item.name, 'test', item.href, 'testing']);
      if (item.path && item.path !== item.name) {
        tuples.push([item.path, 'test', item.href, 'testing']);
      }
      for (const suite of item.suites || []) {
        tuples.push([suite, 'class', `${item.href}#suites`, 'testing']);
      }
      for (const testCase of item.cases || []) {
        tuples.push([testCase.name, 'test', `${item.href}#cases`, 'testing']);
      }
      for (const exp of item.exports || []) {
        tuples.push([exp.name, 'fn', `${item.href}#exports`, 'testing']);
      }
    }
  }

  return normalizeSymbolTuples(tuples);
}

/** Writes the compact tuple array to public/cpp-symbols.json atomically. */
export function writeCppSymbolsIndex(config, outputPath) {
  const dest = outputPath || path.join(config.projectRoot, 'public', 'cpp-symbols.json');
  const tuples = buildCppSymbolsTuples(config);
  if (tuples.length === 0 && fs.existsSync(dest)) {
    const existing = JSON.parse(fs.readFileSync(dest, 'utf8'));
    if (Array.isArray(existing) && existing.length > 0) {
      return {
        outputPath: dest,
        count: existing.length,
        bytes: fs.statSync(dest).size,
        preserved: true,
      };
    }
  }
  const serialized = JSON.stringify(tuples) + '\n';
  fs.mkdirSync(path.dirname(dest), {recursive: true});
  const tmp = `${dest}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, serialized, 'utf8');
  fs.renameSync(tmp, dest);
  return {
    outputPath: dest,
    count: tuples.length,
    bytes: Buffer.byteLength(serialized),
    preserved: false,
  };
}
