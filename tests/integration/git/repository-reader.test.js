import {expect, test} from 'vitest';

import {createRepositoryReader} from '../../../tooling/lib/git/repository-reader.js';
import {DEVELOPMENT_BRANCH, gitFixture} from '../../helpers/git-repository.js';
import {snapshot} from '../../helpers/workspace.js';

test('reads historical and pinned files independently of the worktree', () => {
  const {git, overrides, sourceRoot, historical, nightly} = gitFixture();
  const reader = createRepositoryReader(overrides);
  const original = reader.resolveBranch(DEVELOPMENT_BRANCH);
  expect(original.commitSha).toBe(nightly);
  const old = reader.resolveCommit(historical);
  git(['update-ref', `refs/heads/${DEVELOPMENT_BRANCH}`, historical]);
  expect(reader.resolveBranch(DEVELOPMENT_BRANCH).commitSha).toBe(historical);
  const before = snapshot(sourceRoot);
  expect(reader.readTextFile(old, 'docs/nested/guide.md'))
      .toBe('# Historical guide\n');
  expect(reader.readTextFile(original, 'docs/nested/guide.md'))
      .toBe('# Committed nightly\n');
  expect(reader.readTextFile(old, 'docs/retired.md')).toBe('# Retired\n');
  for (const missing of ['docs/retired.md', 'docs/current-only.md']) {
    expect(() => reader.readFile(original, missing)).toThrow(
        expect.objectContaining({code: 'FILE_NOT_FOUND'}));
  }
  expect(() => reader.listTree({...original})).toThrow(
      expect.objectContaining({code: 'INVALID_REVISION'}));
  expect(snapshot(sourceRoot)).toEqual(before);
});

test('uses the enumerated tag object when a synthetic tag moves', () => {
  const {git, overrides, historical, nightly} = gitFixture();
  const reader = createRepositoryReader(overrides);
  const tag = reader.listTags().find(({tag}) => tag === 'v0.14.9');
  git(['update-ref', 'refs/tags/v0.14.9', nightly]);
  expect(reader.resolveTag('v0.14.9').commitSha).toBe(nightly);
  expect(reader.resolveListedTag(tag).commitSha).toBe(historical);
});

test('ignores repository replace refs when reading committed objects', () => {
  const {git, overrides, historical, nightly} = gitFixture();
  git(['replace', nightly, historical]);
  const reader = createRepositoryReader(overrides);
  const revision = reader.resolveCommit(nightly);
  expect(reader.readTextFile(revision, 'docs/nested/guide.md'))
      .toBe('# Committed nightly\n');
});
