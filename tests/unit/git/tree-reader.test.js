import {expect, test} from 'vitest';

import {parseTree} from '../../../tooling/lib/git/tree-reader.js';
import {createRepositoryReader} from '../../../tooling/lib/git/repository-reader.js';
import {gitFixture, ODD_PATH} from '../../helpers/git-repository.js';

test('lists typed tree records without following symlinks or gitlinks', () => {
  const {overrides, nightly} = gitFixture();
  const reader = createRepositoryReader(overrides);
  const revision = reader.resolveCommit(nightly);
  const tree = reader.listTree(revision, {prefix: 'docs/'});
  const paths = tree.map(({path}) => path);
  expect(paths).toEqual([...paths].sort());
  expect(paths).not.toContain('README.md');
  expect(tree.find(({path}) => path === ODD_PATH)).toMatchObject({
    mode: '100644', type: 'blob', kind: 'markdown',
    objectId: expect.stringMatching(/^[0-9a-f]{40}$/),
  });
  const byPath = new Map(tree.map((entry) => [entry.path, entry]));
  expect(byPath.get('docs/nested/screenshot.png').kind).toBe('file');
  expect(byPath.get('docs/alias.md').kind).toBe('symlink');
  expect(byPath.get('docs/vendor').kind).toBe('submodule');
  expect(paths.some((path) => path.startsWith('docs/vendor/'))).toBe(false);
  expect(paths).not.toContain('docs/current-only.md');
});

test('distinguishes absent and empty committed docs trees', () => {
  const {overrides, early, emptyDocs} = gitFixture();
  const reader = createRepositoryReader(overrides);
  expect(reader.listTree(reader.resolveCommit(early), {prefix: 'docs'}))
      .toEqual([]);
  expect(reader.listTree(reader.resolveCommit(emptyDocs), {prefix: 'docs'}))
      .toEqual([expect.objectContaining({path: 'docs', kind: 'directory'})]);
});

test.each([
  Buffer.from('not a tree'),
  Buffer.from(`100644 blob ${'0'.repeat(40)} 1\t../invalid\0`),
  Buffer.from(`100755 commit ${'0'.repeat(40)} 1\tdocs/invalid\0`),
  Buffer.concat([
    Buffer.from(`100644 blob ${'0'.repeat(40)} 1\tdocs/`),
    Buffer.from([255, 0]),
  ]),
])('reports malformed and unsupported tree records', (bytes) => {
  expect(() => parseTree(bytes, 40)).toThrow(
      expect.objectContaining({code: 'INVALID_TREE'}));
});
