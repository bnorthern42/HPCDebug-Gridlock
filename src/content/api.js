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
