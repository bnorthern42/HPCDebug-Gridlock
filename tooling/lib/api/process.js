import fs from 'node:fs';
import path from 'node:path';

export const QT_DOCS_URL = 'https://doc.qt.io/qt-6/reference-overview.html';

function collectHtmlFiles(rootDir, currentDir = rootDir, files = []) {
  for (const entry of fs.readdirSync(currentDir, {withFileTypes: true})) {
    const full = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      collectHtmlFiles(rootDir, full, files);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      const rel = path.relative(rootDir, full).split(path.sep).join('/');
      files.push(rel);
    }
  }
  return files;
}

function isQtSymbolFile(relPath) {
  const base = path.posix.basename(relPath, '.html');
  return /^Q[A-Z]/.test(base) || /^Qt/.test(base);
}

export function routeFromMrDocsFile(relPath) {
  if (relPath === 'index.html') {
    return '';
  }
  return relPath.replace(/\.html$/, '');
}

export function rewriteMrDocsHtml(html, relPath, existingFiles, versionId) {
  const baseHref = versionId === 'latest' ?
    '/docs/api/' :
    `/docs/${encodeURIComponent(versionId)}/api/`;
  const currentDir = path.posix.dirname(relPath);

  const withLinks = html.replace(/href="([^"]+)"/g, (match, rawTarget) => {
    if (/^[a-z][a-z\d+.-]*:/i.test(rawTarget) || rawTarget.startsWith('#') ||
        rawTarget.startsWith('//')) {
      return match;
    }
    const hashIndex = rawTarget.indexOf('#');
    const pathname = hashIndex < 0 ? rawTarget : rawTarget.slice(0, hashIndex);
    const fragment = hashIndex < 0 ? '' : rawTarget.slice(hashIndex);
    const resolved = path.posix.normalize(
        currentDir === '.' ? pathname : path.posix.join(currentDir, pathname));

    if (isQtSymbolFile(resolved)) {
      return `href="${QT_DOCS_URL}" target="_blank" rel="noopener noreferrer"`;
    }
    if (!existingFiles.has(resolved)) {
      return 'class="unresolved-reference"';
    }
    const route = routeFromMrDocsFile(resolved);
    if (!route) {
      return `href="${baseHref}${fragment}"`;
    }
    const encodedRoute = route.split('/').map(encodeURIComponent).join('/');
    return `href="${baseHref}${encodedRoute}/${fragment}"`;
  });

  // Link standalone Qt type references (e.g. QObject, QWidget) to Qt 6 docs.
  return withLinks.replace(
      /(<a\b[^>]*>[\s\S]*?<\/a>)|<code>(Q[A-Z][A-Za-z0-9_:]*)<\/code>/g,
      (match, anchor, qtType) => {
        if (anchor) {
          return anchor;
        }
        return `<a href="${QT_DOCS_URL}" target="_blank" rel="noopener noreferrer"><code>${qtType}</code></a>`;
      },
  );
}

function titleFromRoute(route) {
  if (!route) {
    return 'C++ API Reference';
  }
  return route.split('/').join('::');
}

/**
 * Processes raw MrDocs embedded HTML output into .work/generated/api/<version>/
 * and returns a structured manifest of routes, namespaces, and output size.
 */
export function processMrDocsOutput({
  mrdocsOutDir,
  processedDir,
  versionId,
  commitSha,
  stats,
  tagSummary,
  durationMs,
}) {
  const allFiles = collectHtmlFiles(mrdocsOutDir);
  const keptFiles = allFiles.filter((rel) => !isQtSymbolFile(rel));
  const existingFiles = new Set(keptFiles);

  const pagesDir = path.join(processedDir, 'pages');
  fs.rmSync(pagesDir, {recursive: true, force: true});
  fs.mkdirSync(pagesDir, {recursive: true});

  const routes = [];
  const namespaces = [];
  let outputBytes = 0;

  for (const rel of keptFiles) {
    const rawHtml = fs.readFileSync(path.join(mrdocsOutDir, rel), 'utf8');
    const rewritten = rewriteMrDocsHtml(rawHtml, rel, existingFiles, versionId);
    const dest = path.join(pagesDir, rel);
    fs.mkdirSync(path.dirname(dest), {recursive: true});
    fs.writeFileSync(dest, rewritten, 'utf8');
    outputBytes += Buffer.byteLength(rewritten);

    const route = routeFromMrDocsFile(rel);
    const title = titleFromRoute(route);
    routes.push({
      route,
      file: rel,
      title,
    });
    if (route === 'gridlock' ||
        (route.startsWith('gridlock/') &&
         existingFiles.has(`${route}/`) === false &&
         rawHtml.includes('<h2>Namespaces</h2>') ||
         rawHtml.includes('<h2>Types</h2>') && !rawHtml.includes('class="synopsis"'))) {
      namespaces.push({
        route,
        name: title,
        href: `/docs/${encodeURIComponent(versionId)}/api/${route}/`,
      });
    }
  }

  namespaces.sort((a, b) => a.name.localeCompare(b.name));
  routes.sort((a, b) => a.route.localeCompare(b.route));

  const manifest = {
    schemaVersion: 1,
    versionId,
    commitSha,
    status: 'generated',
    generatedAt: new Date().toISOString(),
    durationMs,
    outputBytes,
    stats: {
      ...stats,
      namespaces: tagSummary.namespaces,
      classes: tagSummary.classes,
      pagesWritten: routes.length,
    },
    namespaces,
    routes,
  };

  fs.writeFileSync(
      path.join(processedDir, 'manifest.json'),
      JSON.stringify(manifest, null, 2) + '\n',
      'utf8',
  );
  return manifest;
}
