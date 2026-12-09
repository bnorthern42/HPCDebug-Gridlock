import fs from 'node:fs';

import {createProjectConfig} from '../../../config/project.js';
import {FilesystemError} from './errors.js';
import {inspectPath} from './path-resolution.js';

/**
 * Creates a read-only reader for a configured upstream working tree.
 * Relative inputs use the upstream root. Directory listings return names.
 */
export function createSourceReader(overrides) {
  const {sourceRoot} = createProjectConfig(overrides);

  function access(input, kind, operation) {
    try {
      const result = inspectPath(sourceRoot, input);
      if (!result.stat) {
        throw new FilesystemError(
            'SOURCE_NOT_FOUND', `Source path does not exist: ${input}.`);
      }
      if ((kind === 'file' && !result.stat.isFile()) ||
          (kind === 'directory' && !result.stat.isDirectory())) {
        throw new FilesystemError(
            'INVALID_SOURCE', `Expected a source ${kind}: ${input}.`);
      }
      return operation(result);
    } catch (error) {
      if (error.code === 'SOURCE_NOT_FOUND' ||
          error.code === 'UNSAFE_SYMLINK' || error.code === 'INVALID_SOURCE') {
        throw error;
      }
      const code = error.code === 'ENOENT' ?
        'SOURCE_NOT_FOUND' : 'INVALID_SOURCE';
      throw new FilesystemError(
          code, `Cannot access source path: ${error.message}`, error);
    }
  }

  return Object.freeze({
    resolve: (input) => access(input, null, ({path}) => path),
    readText: (input) => access(input, 'file',
        ({path}) => readFile(path, 'utf8')),
    readBinary: (input) => access(input, 'file', ({path}) => readFile(path)),
    stat: (input) => access(input, null, ({stat}) => stat),
    list: (input = '.') => access(input, 'directory',
        ({path}) => fs.readdirSync(path).sort()),
  });
}

function readFile(filename, encoding) {
  const {O_RDONLY, O_NOFOLLOW = 0, O_NONBLOCK = 0} = fs.constants;
  const fd = fs.openSync(filename, O_RDONLY | O_NOFOLLOW | O_NONBLOCK);
  try {
    if (!fs.fstatSync(fd).isFile()) {
      throw new FilesystemError(
          'INVALID_SOURCE', `Expected a regular source file: ${filename}.`);
    }
    return fs.readFileSync(fd, encoding);
  } finally {
    fs.closeSync(fd);
  }
}
