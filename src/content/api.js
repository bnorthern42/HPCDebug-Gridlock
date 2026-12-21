import fs from 'node:fs';
import path from 'node:path';

const API_ROOT = import.meta.env?.DOCS_API_ROOT ||
  path.resolve(process.cwd(), '.work/generated/api');

/** Reads the generated API index without failing when API docs are absent. */
export function loadApiIndex() {
  const indexFile = path.join(API_ROOT, 'index.json');
  if (!fs.existsSync(indexFile)) {
    return {schemaVersion: 1, versions: {}};
  }
  try {
    return JSON.parse(fs.readFileSync(indexFile, 'utf8'));
  } catch {
    return {schemaVersion: 1, versions: {}};
  }
}

/** Reads the generated API manifest for a specific version, or null. */
export function loadApiManifest(versionId) {
  const manifestFile = path.join(API_ROOT, versionId, 'manifest.json');
  if (!fs.existsSync(manifestFile)) {
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Splits a qualified C++ symbol name (e.g. gridlock::core::execution::TriggerScope)
 * into namespace prefix segments and the terminal symbol name so headings can
 * wrap cleanly at :: boundaries without splitting identifiers mid-word.
 */
export function splitQualifiedSymbol(title) {
  const text = String(title || '');
  const parts = text.split('::');
  if (parts.length <= 1) {
    return {namespaces: [], leaf: text};
  }
  return {
    namespaces: parts.slice(0, -1),
    leaf: parts[parts.length - 1],
  };
}

/**
 * Normalizes MrDocs HTML fragments for responsive table scrolling and clean
 * namespace wrapping without altering upstream extracted content.
 */
export function formatCppReferenceHtml(html) {
  if (typeof html !== 'string' || !html) {
    return '';
  }
  return html
      // Remove inline fixed table-layout so CSS controls content-aware columns.
      .replace(
          /<table\s+style="[^"]*"/gi,
          '<table',
      )
      // Add scope="col" to table header cells for screen-reader accessibility.
      .replace(
          /<th>/gi,
          '<th scope="col">',
      )
      // Wrap tables in a keyboard-scrollable landmark container.
      .replace(
          /<table\b[^>]*>[\s\S]*?<\/table>/gi,
          (tableHtml) =>
            '<div class="cpp-table-scroll" tabindex="0" role="region" ' +
            `aria-label="Scrollable symbol table">${tableHtml}</div>`,
      )
      // Insert <wbr> after :: inside inline <code> tags (not <pre><code>).
      .replace(
          /(?<!<pre>)<code>([^<]*::[^<]*)<\/code>/g,
          (_match, inner) => `<code>${inner.replace(/::/g, '::<wbr>')}</code>`,
      );
}

/** Reads a processed MrDocs HTML fragment for a version and relative file. */
export function loadApiPageHtml(versionId, relFile) {
  const pageFile = path.join(API_ROOT, versionId, 'pages', relFile);
  return formatCppReferenceHtml(fs.readFileSync(pageFile, 'utf8'));
}

const PLUGIN_HEADER_ORDER = [
  'plugin_api.h',
  'plugin_core_api.h',
  'plugin_buf_api.h',
  'plugin_keymap_api.h',
  'plugin_autocmd_api.h',
  'plugin_dbg_api.h',
  'plugin_ui_api.h',
  'plugin_editor_extras_api.h',
];

const PLUGIN_HEADER_DESCRIPTIONS = {
  'include/gridlock/plugin_api.h': 'Entry-point contract, ABI version, host API root table, and plugin descriptor.',
  'include/gridlock/plugin_core_api.h': 'Allocator, logging, workspace paths, trust state, and deferred callbacks.',
  'include/gridlock/plugin_buf_api.h': 'Buffer handles, text edits, virtual buffers, and AnchorStore extmarks.',
  'include/gridlock/plugin_keymap_api.h': 'Command registry, modal/chord keymap trie bindings, and dispatch hooks.',
  'include/gridlock/plugin_autocmd_api.h': 'Lifecycle, buffer, and debugger autocmd subscriptions and event payloads.',
  'include/gridlock/plugin_dbg_api.h': 'Async GDB/MI queries, memory/register reads, event points, and type visualizers.',
  'include/gridlock/plugin_ui_api.h': 'Declarative plugin panels, custom canvases, colormaps, and status badges.',
  'include/gridlock/plugin_editor_extras_api.h': 'Diagnostics, squiggles, marks, registers, and auxiliary editor surfaces.',
};

/** Extracts the repo-relative source file path from a MrDocs HTML fragment. */
export function extractSourceFilePath(html) {
  if (typeof html !== 'string' || !html) {
    return '';
  }
  const match = html.match(/\/blob\/[0-9a-f]{40}\/([^"#?]+)/i);
  if (!match) {
    return '';
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

/**
 * Groups all MrDocs-extracted public header symbols declared anywhere under
 * ./include/ from the repository root (C, C++, structs, callbacks, enums,
 * aliases, functions) by header file path.
 */
export function loadPluginHeaderGroups(versionId = 'latest') {
  const manifest = loadApiManifest(versionId);
  if (!manifest || manifest.status !== 'generated') {
    return {manifest: null, groups: [], totalSymbols: 0};
  }
  const baseHref = versionId === 'latest' ?
    '/docs/cpp/' : `/docs/${encodeURIComponent(versionId)}/cpp/`;
  const byHeader = new Map();
  let totalSymbols = 0;

  for (const entry of manifest.routes || []) {
    if (!entry.route || entry.kind === 'namespace') {
      continue;
    }
    // Only top-level declarations (skip struct/class member sub-pages).
    const pageFile = path.join(API_ROOT, versionId, 'pages', entry.file);
    if (!fs.existsSync(pageFile)) {
      continue;
    }
    const raw = fs.readFileSync(pageFile, 'utf8');
    const sourcePath = extractSourceFilePath(raw);
    if (!sourcePath.startsWith('include/')) {
      continue;
    }
    // Skip struct/class member pages (e.g. gridlock_host_api_t/core)
    if (entry.route.includes('/') && !entry.route.startsWith('gridlock/')) {
      continue;
    }
    const briefMatch = raw.match(/<div class="brief">\s*<p>([\s\S]*?)<\/p>/i);
    const brief = briefMatch ?
      briefMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';

    if (!byHeader.has(sourcePath)) {
      byHeader.set(sourcePath, []);
    }
    byHeader.get(sourcePath).push({
      title: entry.title,
      route: entry.route,
      href: `${baseHref}${entry.route}/`,
      brief,
    });
    totalSymbols++;
  }

  const orderedPaths = [
    ...PLUGIN_HEADER_ORDER
        .map((h) => `include/gridlock/${h}`)
        .filter((p) => byHeader.has(p)),
    ...[...byHeader.keys()]
        .filter((p) => !PLUGIN_HEADER_ORDER.includes(path.posix.basename(p)))
        .sort(),
  ];

  const groups = orderedPaths.map((headerPath) => {
    const symbols = byHeader.get(headerPath).sort((a, b) =>
      a.title.localeCompare(b.title));
    return {
      header: path.posix.basename(headerPath),
      path: headerPath,
      description: PLUGIN_HEADER_DESCRIPTIONS[headerPath] ||
        `Public header declarations from ${headerPath}.`,
      symbols,
    };
  });

  return {manifest, groups, totalSymbols};
}

/** Backwards-compatible alias for loadPluginHeaderGroups. */
export const loadPluginAbiGroups = loadPluginHeaderGroups;

/**
 * Groups MrDocs-extracted testing framework and harness symbols declared under
 * ./tests/ or ./testing/ by directory/file path.
 */
export function loadTestingGroups(versionId = 'latest') {
  const manifest = loadApiManifest(versionId);
  if (!manifest || manifest.status !== 'generated') {
    return {manifest: null, groups: [], totalSymbols: 0};
  }
  const baseHref = versionId === 'latest' ?
    '/docs/cpp/' : `/docs/${encodeURIComponent(versionId)}/cpp/`;
  const byFile = new Map();
  let totalSymbols = 0;

  for (const entry of manifest.routes || []) {
    if (!entry.route || entry.kind === 'namespace') {
      continue;
    }
    const pageFile = path.join(API_ROOT, versionId, 'pages', entry.file);
    if (!fs.existsSync(pageFile)) {
      continue;
    }
    const raw = fs.readFileSync(pageFile, 'utf8');
    const sourcePath = extractSourceFilePath(raw);
    if (!sourcePath.startsWith('tests/') && !sourcePath.startsWith('testing/')) {
      continue;
    }
    if (entry.route.split('/').length > 2) {
      continue;
    }
    const briefMatch = raw.match(/<div class="brief">\s*<p>([\s\S]*?)<\/p>/i);
    const brief = briefMatch ?
      briefMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';

    if (!byFile.has(sourcePath)) {
      byFile.set(sourcePath, []);
    }
    byFile.get(sourcePath).push({
      title: entry.title,
      route: entry.route,
      href: `${baseHref}${entry.route}/`,
      brief,
    });
    totalSymbols++;
  }

  const groups = [...byFile.keys()].sort().map((filePath) => ({
    file: path.posix.basename(filePath),
    path: filePath,
    symbols: byFile.get(filePath).sort((a, b) => a.title.localeCompare(b.title)),
  }));

  return {manifest, groups, totalSymbols};
}
