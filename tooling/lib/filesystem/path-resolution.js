import fs from 'node:fs';
import path from 'node:path';

import {FilesystemError} from './errors.js';

/** Checks component containment for normalized absolute paths. */
export function containsPath(root, candidate) {
  const relative = path.relative(root, candidate);
  return !path.isAbsolute(relative) && relative !== '..' &&
      relative.split(path.sep)[0] !== '..';
}

/** Rejects malformed path values before passing them to Node. */
export function validatePath(input) {
  if (typeof input !== 'string' || !input.trim() || input.includes('\0')) {
    throw new FilesystemError(
        'INVALID_PATH', 'Provide a nonempty path string without NUL bytes.');
  }
}

/** Resolves an ordinary path under a root without collapsing traversal. */
export function resolveWithin(root, input, code = 'INVALID_PATH') {
  validatePath(input);
  const candidate = path.resolve(root, input);
  const components = process.platform === 'win32' ?
    input.split(/[\\/]/) : input.split('/');
  if (!containsPath(root, candidate) || components.includes('..')) {
    throw new FilesystemError(code, 'Path must stay within the authorized ' +
        `directory and contain no parent traversal: ${JSON.stringify(input)}`);
  }
  return candidate;
}

/**
 * Checks each component below an existing canonical directory.
 * @return {{path: string, stat: ?fs.Stats}} Null stat for a nonexistent path.
 */
export function inspectPath(root, input) {
  const candidate = resolveWithin(root, input);
  if (fs.realpathSync(root) !== root || !fs.lstatSync(root).isDirectory()) {
    throw new FilesystemError(
        'UNSAFE_SYMLINK', 'The canonical root is no longer a real directory.');
  }
  if (candidate === root) {
    return {path: candidate, stat: fs.lstatSync(root)};
  }

  let current = root;
  const components = path.relative(root, candidate).split(path.sep);
  for (const [index, component] of components.entries()) {
    current = path.join(current, component);
    const stat = fs.lstatSync(current, {throwIfNoEntry: false});
    if (!stat) {
      return {path: candidate, stat: null};
    }
    if (stat.isSymbolicLink() || fs.realpathSync(current) !== current) {
      throw new FilesystemError(
          'UNSAFE_SYMLINK', `Use a real path in place of ${current}.`);
    }
    if (index === components.length - 1) {
      return {path: candidate, stat};
    }
    if (!stat.isDirectory()) {
      throw new FilesystemError(
          'INVALID_PATH', `Expected a directory at ${current}.`);
    }
  }
}
