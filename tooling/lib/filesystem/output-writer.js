import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';

import {createProjectConfig} from '../../../config/project.js';
import {FilesystemError} from './errors.js';
import {createPathBoundary} from './path-boundary.js';
import {inspectPath} from './path-resolution.js';

function operationError(action, error) {
  if (error instanceof FilesystemError) {
    return error;
  }
  return new FilesystemError('OUTPUT_OPERATION_FAILED',
      `Cannot ${action} (${error.code ?? 'unknown error'}): ${error.message}`,
      error);
}

function sameFile(before, after) {
  return before && after && before.dev === after.dev &&
      before.ino === after.ino;
}

/**
 * Creates managed mkdir and atomic write operations. Relative destinations
 * resolve against the project root. Each operation returns the absolute path.
 */
export function createOutputWriter(overrides) {
  const config = createProjectConfig(overrides);
  const {projectRoot} = config;
  const boundary = createPathBoundary(config);

  function makeDirectory(input) {
    try {
      const directory = boundary.resolveDirectory(input);
      createAncestors(directory);
      return boundary.resolveDirectory(directory);
    } catch (error) {
      throw operationError('create managed directory', error);
    }
  }

  // Call only after checking the complete requested destination.
  function createAncestors(directory) {
    let current = projectRoot;
    const components = path.relative(projectRoot, directory).split(path.sep);
    for (const component of components) {
      current = path.join(current, component);
      if (!inspectPath(projectRoot, current).stat) {
        try {
          fs.mkdirSync(current, {mode: 0o700});
        } catch (error) {
          if (error.code !== 'EEXIST') {
            throw error;
          }
        }
      }
      if (!inspectPath(projectRoot, current).stat?.isDirectory()) {
        throw new FilesystemError(
            'UNSAFE_DESTINATION', `Expected a directory at ${current}.`);
      }
    }
  }

  function write(input, data) {
    let temp;
    let identity;
    try {
      const destination = boundary.resolveOutput(input);
      const directory = path.dirname(destination);
      makeDirectory(directory);
      boundary.resolveOutput(destination);
      temp = boundary.resolveOutput(
          path.join(directory, `.write-${randomUUID()}.tmp`));
      const fd = fs.openSync(temp, 'wx', 0o600);
      try {
        identity = fs.fstatSync(fd);
        fs.writeFileSync(fd, data);
      } finally {
        fs.closeSync(fd);
      }

      boundary.resolveOutput(destination);
      boundary.resolveOutput(temp);
      if (!sameFile(identity, inspectPath(projectRoot, temp).stat)) {
        throw new FilesystemError(
            'UNSAFE_DESTINATION', 'The temporary output file changed.');
      }
      fs.renameSync(temp, destination);
      return destination;
    } catch (error) {
      if (identity) {
        try {
          const {stat} = inspectPath(projectRoot, temp);
          if (sameFile(identity, stat)) {
            fs.unlinkSync(temp);
          }
        } catch (cleanupError) {
          throw new FilesystemError(
              'OUTPUT_OPERATION_FAILED', 'Managed write and cleanup failed.',
              new AggregateError([error, cleanupError]));
        }
      }
      throw operationError('write managed output', error);
    }
  }

  return Object.freeze({
    makeDirectory,
    writeText(input, text) {
      if (typeof text !== 'string') {
        throw new FilesystemError('INVALID_PATH', 'Provide a text string.');
      }
      return write(input, text);
    },
    writeBinary(input, bytes) {
      if (!(bytes instanceof Uint8Array)) {
        throw new FilesystemError('INVALID_PATH', 'Provide binary bytes.');
      }
      return write(input, bytes);
    },
  });
}
