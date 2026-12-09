import {expect, test} from 'vitest';

import {createRepositoryReader} from '../../../tooling/lib/git/repository-reader.js';
import {DEVELOPMENT_BRANCH, gitFixture} from '../../helpers/git-repository.js';

test('resolves exact branches, lightweight tags and annotated tags', () => {
  const {overrides, nightly, early, historical} = gitFixture();
  const reader = createRepositoryReader(overrides);
  const branch = reader.resolveBranch(DEVELOPMENT_BRANCH);
  expect(branch).toMatchObject({
    sourceRef: `refs/heads/${DEVELOPMENT_BRANCH}`,
    refType: 'branch',
    commitSha: nightly,
    commitTimestamp: 1704164645,
  });
  expect(Object.isFrozen(branch)).toBe(true);
  expect(reader.resolveTag('v0.9.0').commitSha).toBe(early);
  expect(reader.resolveTag('v0.14.9').commitSha).toBe(historical);
  expect(reader.resolveRevision(`refs/heads/${DEVELOPMENT_BRANCH}`))
      .toEqual(branch);
  expect(reader.resolveCommit(nightly)).toMatchObject({
    commitSha: nightly, sourceRef: nightly, refType: 'commit',
  });
});

test('supports full SHA-256 commit IDs and rejects other object types', () => {
  const {git, overrides, nightly} = gitFixture({objectFormat: 'sha256'});
  const reader = createRepositoryReader(overrides);
  expect(reader.resolveCommit(nightly).commitSha).toHaveLength(64);
  const blob = git(['rev-parse', 'HEAD:README.md']);
  expect(() => reader.resolveCommit(blob)).toThrow(
      expect.objectContaining({code: 'NOT_A_COMMIT'}));
  const tag = git(['rev-parse', 'refs/tags/v0.14.9']);
  expect(() => reader.resolveCommit(tag)).toThrow(
      expect.objectContaining({code: 'NOT_A_COMMIT'}));
});

test.each(['', 'HEAD', 'ambiguous', 'HEAD~1', '--all',
  'refs/heads/current^', 'refs/tags/v0.9.0^{commit}', 'refs/heads/a;echo x'])(
    'rejects unsupported or ambiguous revision %s', (revision) => {
      const {overrides} = gitFixture();
      expect(() => createRepositoryReader(overrides).resolveRevision(revision))
          .toThrow(expect.objectContaining({code: 'INVALID_REVISION'}));
    });

test('reports unknown branch and pinned commit instead of falling back', () => {
  const {overrides} = gitFixture();
  const reader = createRepositoryReader(overrides);
  for (const lookup of [
    () => reader.resolveBranch('not-found'),
    () => reader.resolveTag('not-found'),
    () => reader.resolveCommit('a'.repeat(40)),
    () => reader.resolveRevision('refs/tags/not-found'),
  ]) {
    expect(lookup).toThrow(
        expect.objectContaining({code: 'REVISION_NOT_FOUND'}));
  }
});

test('rejects a branch name starting with an option prefix', () => {
  const {overrides} = gitFixture();
  expect(() => createRepositoryReader(overrides).resolveBranch('--output'))
      .toThrow(expect.objectContaining({code: 'INVALID_REVISION'}));
});
