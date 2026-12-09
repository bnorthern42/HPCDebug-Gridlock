import {GitError} from './errors.js';

export function isObjectId(value, length) {
  return typeof value === 'string' &&
      (value.length === 40 || value.length === 64) &&
      (length === undefined || value.length === length) &&
      /^[0-9a-f]+$/.test(value);
}

export function isRefName(value) {
  if (typeof value !== 'string' ||
      !/^refs\/(?:heads|tags)\//.test(value) ||
      [...value].some((char) =>
        char <= ' ' || char === '\x7f' || '^~:?*[\\'.includes(char)) ||
      value.includes('..') || value.includes('@{') || value.endsWith('.') ||
      Buffer.from(value).toString('utf8') !== value) {
    return false;
  }
  return value.split('/').slice(2).every((part) => part &&
      !part.startsWith('.') && !part.startsWith('-') &&
      !part.endsWith('.lock'));
}

/** Checks repository-relative POSIX input without rewriting Git paths. */
export function validateTreePath(value) {
  if (typeof value !== 'string' || /[\\\0]/u.test(value) ||
      /^[a-z]:/i.test(value) || Buffer.from(value).toString('utf8') !== value ||
      value.split('/').some((part) => !part || part === '.' || part === '..' ||
        part.toLowerCase() === '.git')) {
    throw new GitError('INVALID_TREE_PATH',
        'Provide a relative Git tree path without traversal or drive syntax.');
  }
  return value;
}

export function decodeUtf8(bytes, code, message) {
  try {
    const decoder = new TextDecoder('utf-8', {fatal: true, ignoreBOM: true});
    return decoder.decode(bytes);
  } catch (error) {
    if (!(error instanceof TypeError)) {
      throw error;
    }
    throw new GitError(code, message);
  }
}
