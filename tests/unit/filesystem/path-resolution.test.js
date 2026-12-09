import path from 'node:path';
import {expect, test} from 'vitest';

import {containsPath, inspectPath} from '../../../tooling/lib/filesystem/path-resolution.js';
import {fixture} from '../../helpers/workspace.js';

test('uses components and case for path containment', () => {
  const {root} = fixture();
  const site = path.join(root, 'site');
  expect(containsPath(site, site)).toBe(true);
  expect(containsPath(site, path.join(site, 'child'))).toBe(true);
  expect(containsPath(site, path.join(root, 'site-external'))).toBe(false);
  expect(containsPath(site, path.join(root, 'Site', 'child'))).toBe(false);
});

test('normalizes existing and nonexistent paths under a canonical root', () => {
  const {root, sourceRoot} = fixture();
  const existing = inspectPath(root, 'upstream//./docs/nested/guide.md');
  expect(existing.path).toBe(path.join(sourceRoot, 'docs/nested/guide.md'));
  expect(existing.stat.isFile()).toBe(true);
  const missing = inspectPath(root, 'site/deep/file');
  expect(missing).toEqual({
    path: path.join(root, 'site/deep/file'), stat: null,
  });
});

test('rejects a regular file as an intermediate component', () => {
  const {root} = fixture();
  expect(() => inspectPath(root, 'upstream/docs/nested/guide.md/child'))
      .toThrow(expect.objectContaining({code: 'INVALID_PATH'}));
});

test.each(['', ' ', 'nul\0file', null, 42, new URL('file:///invalid')])(
    'rejects malformed path %s', (value) => {
      const {root} = fixture();
      expect(() => inspectPath(root, value)).toThrow(
          expect.objectContaining({code: 'INVALID_PATH'}));
    });
