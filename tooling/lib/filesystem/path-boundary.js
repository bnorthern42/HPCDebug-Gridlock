import {createProjectConfig} from '../../../config/project.js';
import {FilesystemError} from './errors.js';
import {containsPath, inspectPath, resolveWithin} from './path-resolution.js';

/** Creates directory and file validators restricted to managed output roots. */
export function createPathBoundary(overrides) {
  const {projectRoot, outputRoots} = createProjectConfig(overrides);

  function check(input, directory) {
    const candidate = resolveWithin(projectRoot, input, 'UNAUTHORIZED_OUTPUT');
    if (!outputRoots.some((root) => containsPath(root, candidate))) {
      throw new FilesystemError(
          'UNAUTHORIZED_OUTPUT', `Choose a managed output path for ${input}.`);
    }

    const result = inspectPath(projectRoot, candidate);
    const {stat} = result;
    const expectedType = directory ? 'directory' : 'regular file';
    if ((!directory && outputRoots.includes(candidate)) ||
        (stat && !(directory ? stat.isDirectory() : stat.isFile()))) {
      throw new FilesystemError(
          'UNSAFE_DESTINATION',
          `Expected a managed ${expectedType} at ${candidate}.`);
    }
    if (!directory && stat && stat.nlink !== 1) {
      throw new FilesystemError(
          'UNSAFE_HARD_LINK',
          `Use a singly linked output file instead of ${candidate}.`);
    }
    return result.path;
  }

  return Object.freeze({
    resolveOutput: (input) => check(input, false),
    resolveDirectory: (input) => check(input, true),
  });
}
