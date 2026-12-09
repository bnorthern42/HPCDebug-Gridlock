import {GitError} from './errors.js';
import {decodeUtf8, validateTreePath} from './git-input.js';

export function createBlobReader(runner, listTree, maxBlobBytes) {
  function readFile(revision, input) {
    const name = validateTreePath(input);
    const record = listTree(revision, {prefix: name})
        .find((entry) => entry.path === name);
    if (!record) {
      throw new GitError('FILE_NOT_FOUND',
          'The requested file is absent from the committed tree.');
    }
    if (record.kind !== 'file' && record.kind !== 'markdown') {
      throw new GitError('NOT_A_REGULAR_FILE',
          'The requested Git path does not identify a regular file.');
    }
    if (record.sizeBytes > maxBlobBytes) {
      throw new GitError('BLOB_TOO_LARGE',
          'The committed blob exceeds the configured per-object limit.');
    }
    const bytes = runner.run('blob', record.objectId);
    if (bytes.length !== record.sizeBytes) {
      throw new GitError('INVALID_BLOB',
          'Git blob size did not match tree metadata.');
    }
    return bytes;
  }

  function readTextFile(revision, input) {
    return decodeUtf8(readFile(revision, input), 'INVALID_UTF8',
        'The committed file is not valid UTF-8. Read it as bytes instead.');
  }

  return {readFile, readTextFile};
}
