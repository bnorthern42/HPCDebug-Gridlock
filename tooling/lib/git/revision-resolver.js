import {GitError} from './errors.js';
import {decodeUtf8, isObjectId, isRefName} from './git-input.js';

function invalidRevision() {
  return new GitError('INVALID_REVISION',
      'Use a full local branch ref, tag ref, or full commit ID.');
}

/** Issues immutable revision identities from one repository reader. */
export function createRevisionResolver(runner, oidLength) {
  const revisions = new WeakSet();
  const tags = new WeakSet();
  const timestamps = new Map();

  function readOid(operation, input) {
    const output = runner.run(operation, input).toString('ascii').trim();
    if (!isObjectId(output, oidLength)) {
      throw new GitError('INVALID_OBJECT_ID',
          'Git returned an invalid object ID.');
    }
    return output;
  }

  function resolveIdentity(sourceRef, refType, objectId, knownType) {
    let commitSha;
    try {
      const type = knownType ??
          runner.run('objectType', objectId).toString('ascii').trim();
      if (type === 'commit') {
        commitSha = objectId;
      } else if (type === 'tag' && refType === 'tag') {
        try {
          commitSha = readOid('peelCommit', objectId);
        } catch (error) {
          if (error.code !== 'GIT_FAILED') {
            throw error;
          }
          throw new GitError('NOT_A_COMMIT',
              'The tag does not point to a commit.');
        }
      } else {
        throw new GitError('NOT_A_COMMIT',
            'The requested object is not a commit.');
      }
    } catch (error) {
      if (error.code !== 'GIT_FAILED') {
        throw error;
      }
      throw new GitError('REVISION_NOT_FOUND',
          'The requested revision is unavailable in the local object store.');
    }
    if (!timestamps.has(commitSha)) {
      const header = runner.run('commit', commitSha).toString('latin1')
          .split('\n\n', 1)[0];
      const match = /^committer .+ (-?\d+) [+-]\d{4}$/m.exec(header);
      const timestamp = Number(match?.[1]);
      if (!Number.isSafeInteger(timestamp)) {
        throw new GitError('INVALID_COMMIT',
            'Git commit metadata is malformed.');
      }
      timestamps.set(commitSha, timestamp);
    }
    const revision = Object.freeze({
      sourceRef, refType, commitSha, commitTimestamp: timestamps.get(commitSha),
    });
    revisions.add(revision);
    return revision;
  }

  function resolveRef(namespace, name, type) {
    if (typeof name !== 'string') {
      throw invalidRevision();
    }
    const ref = `refs/${namespace}/${name}`;
    if (!isRefName(ref)) {
      throw invalidRevision();
    }
    let objectId;
    try {
      objectId = readOid('reference', ref);
    } catch (error) {
      if (error.code !== 'GIT_FAILED') {
        throw error;
      }
      throw new GitError('REVISION_NOT_FOUND',
          'The requested branch or tag does not exist locally.');
    }
    return resolveIdentity(ref, type, objectId);
  }

  function resolveBranch(name) {
    return resolveRef('heads', name, 'branch');
  }

  function resolveTag(name) {
    return resolveRef('tags', name, 'tag');
  }

  function resolveCommit(input) {
    if (!isObjectId(input, oidLength)) {
      throw invalidRevision();
    }
    return resolveIdentity(input, 'commit', input);
  }

  function resolveRevision(input) {
    if (typeof input === 'string' && input.startsWith('refs/heads/')) {
      return resolveBranch(input.slice('refs/heads/'.length));
    }
    if (typeof input === 'string' && input.startsWith('refs/tags/')) {
      return resolveTag(input.slice('refs/tags/'.length));
    }
    return resolveCommit(input);
  }

  function listTags() {
    const raw = decodeUtf8(runner.run('tags'), 'INVALID_REFS',
        'Git returned a reference name that is not UTF-8.');
    return Object.freeze(raw.split('\n').filter(Boolean).map((line) => {
      const [ref, objectId, objectType, extra] = line.split('\0');
      if (extra !== undefined || !ref.startsWith('refs/tags/') ||
          !isObjectId(objectId, oidLength) ||
          !['tag', 'commit', 'blob', 'tree'].includes(objectType)) {
        throw new GitError('INVALID_REFS',
            'Git returned malformed tag metadata.');
      }
      const record = Object.freeze({
        tag: ref.slice('refs/tags/'.length),
        sourceRef: ref,
        objectId,
        objectType,
      });
      tags.add(record);
      return record;
    }));
  }

  function resolveListedTag(record) {
    if (!tags.has(record)) {
      throw invalidRevision();
    }
    return resolveIdentity(
        record.sourceRef, 'tag', record.objectId, record.objectType);
  }

  function commitOf(revision) {
    if (!revisions.has(revision)) {
      throw invalidRevision();
    }
    return revision.commitSha;
  }

  return {
    resolveBranch, resolveTag, resolveCommit, resolveRevision, listTags,
    resolveListedTag, commitOf,
  };
}
