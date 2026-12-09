import path from 'node:path';

import {MARKDOWN_EXTENSION} from '../git/tree-reader.js';

export function splitTarget(target) {
  const hash = target.indexOf('#');
  const before = hash < 0 ? target : target.slice(0, hash);
  const query = before.indexOf('?');
  return {
    pathname: query < 0 ? before : before.slice(0, query),
    query: query < 0 ? '' : before.slice(query),
    fragment: hash < 0 ? '' : target.slice(hash),
  };
}

export function allowedExternal(target, kind) {
  try {
    const url = new URL(target);
    const web = ['http:', 'https:'].includes(url.protocol);
    return (web || (kind === 'link' && url.protocol === 'mailto:')) &&
      !url.username && !url.password;
  } catch {
    return false;
  }
}

export function externalTarget(target) {
  return /^[a-z][a-z\d+.-]*:/i.test(target) || target.startsWith('//');
}

/** Resolves a link target in the original Git tree, preserving suffixes. */
export function resolveLocal(target, sourcePath, entries) {
  const {pathname, query, fragment} = splitTarget(target);
  let requested;
  try {
    const decoded = decodeURIComponent(pathname);
    if (decoded.includes('\\') || decoded.includes('\0') ||
        decoded.startsWith('//')) {
      return {reason: 'unsafe-path'};
    }
    requested = !decoded ? sourcePath :
      path.posix.normalize(decoded.startsWith('/') ? decoded.slice(1) :
        path.posix.join(path.posix.dirname(sourcePath), decoded));
  } catch {
    return {reason: 'invalid-encoding'};
  }
  requested = requested.replace(/\/$/, '');
  if (requested === '..' || requested.startsWith('../') || !requested) {
    return {reason: 'outside-repository'};
  }

  const direct = entries.get(requested);
  if (direct && direct.kind !== 'directory') {
    return {entry: direct, query, fragment};
  }
  const lower = requested.toLowerCase();
  const matches = [...entries.values()].filter(({path: name, kind}) => {
    if (kind !== 'markdown') {
      return false;
    }
    const stem = name.replace(MARKDOWN_EXTENSION, '');
    const candidate = stem.toLowerCase();
    return candidate === lower || candidate === `${lower}/readme` ||
      candidate === `${lower}/index` || name.toLowerCase() === lower;
  });
  // Prefer the sibling document over a directory introduction.
  const exact = matches.filter(({path: name}) =>
    name.replace(MARKDOWN_EXTENSION, '') === requested);
  if (exact.length === 1) {
    return {entry: exact[0], query, fragment, extensionless: true};
  }
  if (matches.length === 1) {
    return {entry: matches[0], query, fragment,
      extensionless: !MARKDOWN_EXTENSION.test(requested)};
  }
  if (direct && !matches.length) {
    return {entry: direct, query, fragment};
  }
  return {reason: matches.length ? 'ambiguous-target' : 'missing-target'};
}
