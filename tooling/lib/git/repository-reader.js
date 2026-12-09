import {createBlobReader} from './blob-reader.js';
import {GitError} from './errors.js';
import {createGitRunner, GIT_LIMITS} from './git-runner.js';
import {createRevisionResolver} from './revision-resolver.js';
import {createTreeReader} from './tree-reader.js';

/** Binds committed Git reads to one configured and authorized repository. */
export function createRepositoryReader(overrides, options = {}) {
  const {maxBlobBytes = GIT_LIMITS.maxBlobBytes, ...runnerOptions} = options;
  if (!Number.isSafeInteger(maxBlobBytes) || maxBlobBytes < 0 ||
      maxBlobBytes > GIT_LIMITS.maxBlobBytes) {
    throw new GitError('INVALID_GIT_INPUT',
        'Choose a supported blob size limit.');
  }
  const runner = createGitRunner(overrides, runnerOptions);
  const format = runner.run('identity').toString('ascii').trim();
  if (format !== 'sha1' && format !== 'sha256') {
    throw new GitError('INVALID_REPOSITORY',
        'Use a SHA-1 or SHA-256 repository.');
  }
  const oidLength = format === 'sha1' ? 40 : 64;
  const {commitOf, ...resolver} = createRevisionResolver(runner, oidLength);
  const listTree = createTreeReader(runner, commitOf, oidLength);
  return Object.freeze({
    ...resolver, listTree, ...createBlobReader(runner, listTree, maxBlobBytes),
  });
}
