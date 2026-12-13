import {expect, test} from 'vitest';

import {createRepositoryReader} from '../../../tooling/lib/git/repository-reader.js';
import {BINARY, gitFixture, ODD_PATH} from '../../helpers/git-repository.js';

test('returns committed bytes, empty files and strict UTF-8', () => {
  const {overrides, nightly} = gitFixture();
  const reader = createRepositoryReader(overrides);
  const revision = reader.resolveCommit(nightly);
  expect(reader.readFile(revision, 'docs/nested/screenshot.png')).toEqual(BINARY);
  expect(reader.readTextFile(revision, 'docs/nested/empty.MD')).toBe('');
  expect(reader.readTextFile(revision, ODD_PATH))
      .toBe('# Unicode and punctuation\n');
  expect(reader.readTextFile(revision, 'docs/-options.md'))
      .toBe('# Literal leading dash\n');
  expect(reader.readFile(revision, 'docs/raw.md')).toEqual(BINARY);
  expect(() => reader.readTextFile(revision, 'docs/raw.md')).toThrow(
      expect.objectContaining({code: 'INVALID_UTF8'}));
});

test.each(['/etc/passwd', '../README.md', 'docs/../README.md',
  'docs//nested/guide.md', 'docs/./nested/guide.md', 'docs/file\0name',
  'C:/absolute.md', 'docs\\escape.md'])('rejects unsafe path %s', (name) => {
  const {overrides, nightly} = gitFixture();
  const reader = createRepositoryReader(overrides);
  const revision = reader.resolveCommit(nightly);
  expect(() => reader.readFile(revision, name)).toThrow(
      expect.objectContaining({code: 'INVALID_TREE_PATH'}));
});

test('does not treat option-like paths, symlinks or gitlinks as file data', () => {
  const {overrides, nightly} = gitFixture();
  const reader = createRepositoryReader(overrides);
  const revision = reader.resolveCommit(nightly);
  expect(() => reader.readFile(revision, '--output=private')).toThrow(
      expect.objectContaining({code: 'FILE_NOT_FOUND'}));
  for (const candidate of ['docs/alias.md', 'docs/vendor', 'docs']) {
    expect(() => reader.readFile(revision, candidate)).toThrow(
        expect.objectContaining({code: 'NOT_A_REGULAR_FILE'}));
  }
});

test('rejects blobs beyond the configured per-object limit', () => {
  const {overrides, nightly} = gitFixture();
  const reader = createRepositoryReader(overrides, {maxBlobBytes: 3});
  const revision = reader.resolveCommit(nightly);
  expect(() => reader.readFile(revision, 'docs/raw.md')).toThrow(
      expect.objectContaining({code: 'BLOB_TOO_LARGE'}));
});

test('reads a screenshot as large as the v0.15.0 UI controls image', () => {
  const {overrides, git} = gitFixture();
  const image = Buffer.alloc(11828661, 42);
  const blob = git(['hash-object', '-w', '--stdin'], image);
  const tree = git(['mktree'], `100644 blob ${blob}\tscreenshot.png\n`);
  const commit = git(['commit-tree', tree], 'Large screenshot\n');
  const reader = createRepositoryReader(overrides);
  const revision = reader.resolveCommit(commit);
  expect(reader.readFile(revision, 'screenshot.png').equals(image)).toBe(true);
});
