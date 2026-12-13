import fs from 'node:fs';
import path from 'node:path';

const API_ROOT = import.meta.env.DOCS_API_ROOT ||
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
      // Wrap tables in a dedicated scroll container to prevent page overflow.
      .replace(
          /<table\b[^>]*>[\s\S]*?<\/table>/gi,
          (tableHtml) => `<div class="cpp-table-scroll">${tableHtml}</div>`,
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
  'plugin_api.h': 'Entry-point contract, ABI version, host API root table, and plugin descriptor.',
  'plugin_core_api.h': 'Allocator, logging, workspace paths, trust state, and deferred callbacks.',
  'plugin_buf_api.h': 'Buffer handles, text edits, virtual buffers, and AnchorStore extmarks.',
  'plugin_keymap_api.h': 'Command registry, modal/chord keymap trie bindings, and dispatch hooks.',
  'plugin_autocmd_api.h': 'Lifecycle, buffer, and debugger autocmd subscriptions and event payloads.',
  'plugin_dbg_api.h': 'Async GDB/MI queries, memory/register reads, event points, and type visualizers.',
  'plugin_ui_api.h': 'Declarative plugin panels, custom canvases, colormaps, and status badges.',
  'plugin_editor_extras_api.h': 'Diagnostics, squiggles, marks, registers, and auxiliary editor surfaces.',
};

/**
 * Groups MrDocs-extracted C99 Plugin ABI symbols declared under
 * include/gridlock/*.h so plugin authors have a dedicated reference view.
 */
export function loadPluginAbiGroups(versionId = 'latest') {
  const manifest = loadApiManifest(versionId);
  if (!manifest || manifest.status !== 'generated') {
    return {manifest: null, groups: [], totalSymbols: 0};
  }
  const baseHref = versionId === 'latest' ?
    '/docs/cpp/' : `/docs/${encodeURIComponent(versionId)}/cpp/`;
  const byHeader = new Map();
  let totalSymbols = 0;

  for (const entry of manifest.routes || []) {
    if (!entry.route || entry.route.includes('/') ||
        !/^gridlock_/i.test(entry.title || '')) {
      continue;
    }
    const pageFile = path.join(API_ROOT, versionId, 'pages', entry.file);
    if (!fs.existsSync(pageFile)) {
      continue;
    }
    const raw = fs.readFileSync(pageFile, 'utf8');
    const headerMatch = raw.match(/include\/gridlock\/([A-Za-z0-9_.-]+\.h)/);
    if (!headerMatch) {
      continue;
    }
    const header = headerMatch[1];
    const briefMatch = raw.match(/<div class="brief">\s*<p>([\s\S]*?)<\/p>/i);
    const brief = briefMatch ?
      briefMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';

    if (!byHeader.has(header)) {
      byHeader.set(header, []);
    }
    byHeader.get(header).push({
      title: entry.title,
      route: entry.route,
      href: `${baseHref}${entry.route}/`,
      brief,
    });
    totalSymbols++;
  }

  const orderedHeaders = [
    ...PLUGIN_HEADER_ORDER.filter((h) => byHeader.has(h)),
    ...[...byHeader.keys()].filter((h) => !PLUGIN_HEADER_ORDER.includes(h)).sort(),
  ];

  const groups = orderedHeaders.map((header) => {
    const symbols = byHeader.get(header).sort((a, b) =>
      a.title.localeCompare(b.title));
    return {
      header,
      path: `include/gridlock/${header}`,
      description: PLUGIN_HEADER_DESCRIPTIONS[header] ||
        `Public C99 plugin interface declarations from include/gridlock/${header}.`,
      symbols,
    };
  });

  return {manifest, groups, totalSymbols};
}
