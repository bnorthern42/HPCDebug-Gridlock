import {GitError} from './errors.js';
import {decodeUtf8, isObjectId, validateTreePath} from './git-input.js';

export const MARKDOWN_EXTENSION = /\.(?:md|markdown|mdown|mdx)$/i;

const TYPES = Object.freeze({
  '040000': ['tree', 'directory'],
  '100644': ['blob', 'file'],
  '100755': ['blob', 'file'],
  '120000': ['blob', 'symlink'],
  '160000': ['commit', 'submodule'],
});

function invalidTree() {
  return new GitError('INVALID_TREE',
      'Git returned a malformed or unsupported tree entry.');
}

export function parseTree(bytes, oidLength) {
  const raw = decodeUtf8(bytes, 'INVALID_TREE',
      'Git returned a path that cannot be represented as UTF-8.');
  const entries = raw.split('\0');
  if (entries.pop() !== '') {
    throw invalidTree();
  }
  const paths = new Set();
  const records = entries.map((entry) => {
    const match = /^(\d{6}) (\w+) ([0-9a-f]+) +(-|\d+)\t/.exec(entry);
    if (!match) {
      throw invalidTree();
    }
    const [header, mode, type, objectId, size] = match;
    const spec = TYPES[mode];
    const sizeBytes = size === '-' ? null : Number(size);
    const validSize = type === 'blob' ?
      Number.isSafeInteger(sizeBytes) : sizeBytes === null;
    if (!spec || spec[0] !== type || !isObjectId(objectId, oidLength) ||
        !validSize) {
      throw invalidTree();
    }
    let name;
    try {
      name = validateTreePath(entry.slice(header.length));
    } catch (error) {
      if (error.code === 'INVALID_TREE_PATH') {
        throw invalidTree();
      }
      throw error;
    }
    if (paths.has(name)) {
      throw invalidTree();
    }
    paths.add(name);
    const kind = spec[1] === 'file' && MARKDOWN_EXTENSION.test(name) ?
      'markdown' : spec[1];
    return Object.freeze({path: name, objectId, type, mode, kind, sizeBytes});
  });
  return Object.freeze(records.sort((first, second) =>
    first.path < second.path ? -1 : Number(first.path > second.path)));
}

/** Enumerates literal paths in the tree of a pinned commit. */
export function createTreeReader(runner, commitOf, oidLength) {
  return (revision, {prefix} = {}) => {
    const commit = commitOf(revision);
    const scope = typeof prefix === 'string' ?
      prefix.replace(/\/$/, '') : prefix;
    if (scope !== undefined) {
      validateTreePath(scope);
    }
    return parseTree(runner.run('tree', {commit, prefix: scope}), oidLength);
  };
}
