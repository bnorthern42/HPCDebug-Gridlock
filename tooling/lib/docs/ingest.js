import path from 'node:path';

import {repositoryUrl} from '../../../src/content/gridlock.js';
import {MARKDOWN_EXTENSION} from '../git/tree-reader.js';
import {contentHash} from './assets.js';
import {allowedExternal, externalTarget, resolveLocal} from './links.js';
import {parseMarkdown, renderMarkdown, visitElements} from './markdown.js';
import {
  classifyDocument,
  COMPATIBILITY_REDIRECT_MAP,
  sidebarLabel,
} from './sections.js';

const DEFAULT_BASE_PATH = '/docs/';
const ASSET_ROOT = '/docs/assets/';

export function legacyDocumentRoute(sourcePath) {
  const relative = sourcePath.startsWith('docs/') ?
    sourcePath.slice(5) : `project/${sourcePath}`;
  const segments = relative.replace(MARKDOWN_EXTENSION, '').split('/')
      .map((segment) => segment.normalize('NFKD').toLowerCase()
          .replace(/\p{Mark}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '-')
          .replace(/^-|-$/g, ''));
  if (segments.some((segment) => !segment)) {
    throw new Error(`Cannot assign a documentation route to ${sourcePath}.`);
  }
  return segments.join('/');
}

export function documentRoute(sourcePath) {
  const {section} = classifyDocument(sourcePath);
  return `${section}/${legacyDocumentRoute(sourcePath)}`;
}

function assetType(bytes) {
  if (bytes.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return ['png', 'image/png'];
  }
  if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) {
    return ['jpg', 'image/jpeg'];
  }
  const header = bytes.subarray(0, 12).toString('ascii');
  if (header.startsWith('GIF87a') || header.startsWith('GIF89a')) {
    return ['gif', 'image/gif'];
  }
  if (header.startsWith('RIFF') && header.slice(8) === 'WEBP') {
    return ['webp', 'image/webp'];
  }
  return null;
}

export function sourceUrl(revision, sourcePath, directory = false) {
  const location = sourcePath.split('/').map(encodeURIComponent).join('/');
  return `${repositoryUrl}/${directory ? 'tree' : 'blob'}/${revision}/${location}`;
}

function documentHref(route, basePath) {
  return basePath + route.split('/').map(encodeURIComponent).join('/') + '/';
}

function fragmentFor(fragment, document) {
  if (!fragment || fragment === '#') {
    return fragment;
  }
  try {
    const anchor = decodeURIComponent(fragment.slice(1));
    if (document.anchors.has(anchor)) {
      return fragment;
    }
    const prefixed = `user-content-${anchor}`;
    if (document.anchors.has(prefixed)) {
      return `#${encodeURIComponent(prefixed)}`;
    }
  } catch {
    // Fragment validation reports malformed escapes as unresolved.
  }
  return null;
}

/** Builds a deterministic HTML bundle and its content-addressed assets. */
export function ingestDocumentation(reader, revision, options = {}) {
  const rawBase = options.basePath ?? DEFAULT_BASE_PATH;
  const basePath = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const tree = reader.listTree(revision);
  const entries = new Map(tree.map((entry) => [entry.path, entry]));
  const documents = new Map();
  const routes = new Map();
  const assets = new Map();
  const cachedAssets = new Map();
  const unresolved = [];
  const blocked = [];
  const extensionless = new Set();

  function assetFor(entry) {
    if (!cachedAssets.has(entry.path)) {
      const bytes = reader.readFile(revision, entry.path);
      const type = assetType(bytes);
      let asset = null;
      if (type) {
        const [extension, mediaType] = type;
        const hash = contentHash(bytes);
        const name = `${hash}.${extension}`;
        if (!assets.has(name)) {
          assets.set(name, {name, mediaType, bytes, sourcePaths: []});
        }
        asset = assets.get(name);
        asset.sourcePaths.push(entry.path);
      }
      cachedAssets.set(entry.path, asset);
    }
    return cachedAssets.get(entry.path);
  }

  for (const entry of tree) {
    if (entry.kind !== 'markdown' ||
        (!entry.path.startsWith('docs/') && entry.path.includes('/'))) {
      continue;
    }
    const route = documentRoute(entry.path);
    if (routes.has(route)) {
      throw new Error(`Documentation route collision: ${routes.get(route)} ` +
          `and ${entry.path} both map to ${route}.`);
    }
    routes.set(route, entry.path);
    const markdown = reader.readTextFile(revision, entry.path);
    const parsed = parseMarkdown(markdown, path.posix.basename(entry.path),
        (raw) => visitElements(raw, (node) => {
          for (const [property, kind] of [['href', 'link'], ['src', 'image']]) {
            const target = node.properties[property];
            if (typeof target === 'string' && externalTarget(target) &&
                !allowedExternal(target, kind)) {
              delete node.properties[property];
              blocked.push({sourcePath: entry.path, kind,
                reason: 'unsafe-url'});
            }
          }
        }));
    documents.set(entry.path, {...parsed, route, sourcePath: entry.path,
      sourceBlob: entry.objectId, href: documentHref(route, basePath),
      rawTextLength: markdown.replace(/\s+/g, ' ').trim().length,
      rawMarkdown: markdown});
  }

  // Identify compatibility redirect stubs per release revision. Only mark a
  // file as a redirect when its canonical target exists in this revision and
  // the source file is actually a short redirect notice (never discard full
  // historical content).
  const stubTargets = new Map();
  for (const [sourcePath, targetPath] of COMPATIBILITY_REDIRECT_MAP.entries()) {
    const stubDoc = documents.get(sourcePath);
    const targetDoc = documents.get(targetPath);
    if (!stubDoc || !targetDoc || sourcePath === targetPath) {
      continue;
    }
    const isExactDuplicate =
      stubDoc.rawMarkdown.trim() === targetDoc.rawMarkdown.trim();
    const isStub = stubDoc.rawTextLength < 900 &&
      /canonical|lives at|see the canonical|moved to|superseded/i.test(
          stubDoc.rawMarkdown);
    if (isStub || isExactDuplicate) {
      stubTargets.set(sourcePath, targetDoc);
    }
  }

  function rewrite(target, document, kind) {
    const {sourcePath} = document;
    if (externalTarget(target)) {
      return allowedExternal(target, kind) ? target : null;
    }
    const {entry, query, fragment, reason, extensionless: extended} =
      resolveLocal(target, sourcePath, entries);
    function problem(problemKind) {
      unresolved.push({sourcePath, target, kind, reason: problemKind});
      return null;
    }
    if (!entry) {
      return problem(reason);
    }
    if (kind === 'image' || /\.(png|jpe?g|gif|webp)$/i.test(entry.path)) {
      if (entry.kind !== 'file') {
        return problem('unsupported-asset');
      }
      const asset = assetFor(entry);
      return asset ? `${ASSET_ROOT}${asset.name}${query}${fragment}` :
        problem('unsupported-asset');
    }
    const rawDest = documents.get(entry.path);
    const destination = stubTargets.get(entry.path) ?? rawDest;
    if (destination) {
      if (extended) {
        extensionless.add(`${sourcePath}\0${target}`);
      }
      const anchor = fragmentFor(fragment, destination);
      if (anchor === null) {
        problem('missing-fragment');
      }
      return destination.href + query + (anchor ?? fragment);
    }
    if (entry.kind === 'symlink' || entry.kind === 'submodule') {
      return problem('unsupported-git-entry');
    }
    return sourceUrl(revision.commitSha, entry.path, entry.kind === 'directory') +
      query + fragment;
  }

  const rendered = [];
  const redirects = [];
  for (const document of documents.values()) {
    const {route, href, headings, title, showTitle, sourcePath, sourceBlob} =
      document;
    const legacyRoute = legacyDocumentRoute(sourcePath);
    if (stubTargets.has(sourcePath)) {
      const targetDoc = stubTargets.get(sourcePath);
      redirects.push({
        route,
        legacyRoute,
        sourcePath,
        to: targetDoc.href,
        targetRoute: targetDoc.route,
        title: targetDoc.title,
      });
      continue;
    }
    const start = unresolved.length;
    visitElements(document.tree, (node) => {
      if (node.tagName === 'source') {
        const key = typeof node.properties.srcSet === 'string' ?
          'srcSet' : (typeof node.properties.srcset === 'string' ? 'srcset' : null);
        if (!key) {
          return;
        }
        const rawSrcSet = node.properties[key].trim();
        const parts = rawSrcSet.split(',').map((entry) => {
          const tokens = entry.trim().split(/\s+/);
          const url = tokens[0];
          if (!url) {
            return null;
          }
          const rewritten = rewrite(url, document, 'image');
          if (rewritten === null) {
            return null;
          }
          return tokens.length > 1 ?
            `${rewritten} ${tokens.slice(1).join(' ')}` : rewritten;
        }).filter(Boolean);
        if (parts.length > 0) {
          node.properties[key] = parts.join(', ');
        } else {
          delete node.properties[key];
        }
        return;
      }
      const kind = node.tagName === 'img' ? 'image' : 'link';
      const property = kind === 'image' ? 'src' : 'href';
      const target = node.properties[property];
      if (typeof target !== 'string' || (kind === 'link' && node.tagName !== 'a')) {
        return;
      }
      const rewritten = rewrite(target, document, kind);
      if (rewritten !== null) {
        node.properties[property] = rewritten;
        if (kind === 'image') {
          node.properties.loading = 'lazy';
          node.properties.decoding = 'async';
        }
      } else {
        delete node.properties[property];
        node.properties.className = ['unresolved-reference'];
        if (kind === 'image') {
          node.tagName = 'span';
          node.children = [{type: 'text',
            value: node.properties.alt || 'Unresolved image'}];
          delete node.properties.alt;
        }
      }
    });
    const {section, category} = classifyDocument(sourcePath);
    rendered.push({
      route,
      legacyRoute,
      section,
      category,
      href,
      headings,
      title,
      navTitle: sidebarLabel(sourcePath, title),
      showTitle,
      sourcePath,
      sourceBlob,
      unresolvedCount: unresolved.length - start,
      html: renderMarkdown(document.tree),
    });
  }

  if (options.includeScreenshots) {
    for (const entry of tree) {
      if (entry.kind === 'file' &&
          entry.path.startsWith('docs/screenshots/') &&
          /\.(png|jpe?g|gif|webp)$/i.test(entry.path)) {
        assetFor(entry);
      }
    }
  }

  const files = [...assets.values()].sort((left, right) =>
    left.name < right.name ? -1 : Number(left.name > right.name));
  const metadata = files.map(({bytes, sourcePaths, ...file}) =>
    ({...file, size: bytes.length, sourcePaths: sourcePaths.sort()}));
  const bundle = {schemaVersion: 1, commitSha: revision.commitSha,
    documents: rendered, redirects, assets: metadata};
  const report = {commitSha: revision.commitSha,
    documents: rendered.length,
    redirects: redirects.length,
    docsDirectoryDocuments: rendered.filter(({sourcePath}) =>
      sourcePath.startsWith('docs/')).length,
    extensionlessLinks: extensionless.size,
    referencedAssetPaths: files.reduce((count, asset) =>
      count + asset.sourcePaths.length, 0),
    uniqueAssets: files.length, unresolved, blocked};
  return {bundle, files, report};
}
