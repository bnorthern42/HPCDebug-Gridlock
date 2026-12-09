import fs from 'node:fs';
import path from 'node:path';
import {expect, test} from 'vitest';

import {createGitRunner} from '../../../tooling/lib/git/git-runner.js';
import {gitFixture} from '../../helpers/git-repository.js';

test('rejects linked object store entries before Git can follow them', () => {
  const {root, sourceRoot, overrides} = gitFixture();
  const outside = path.join(root, 'other-pack');
  fs.writeFileSync(outside, 'synthetic pack');
  fs.symlinkSync(outside,
      path.join(sourceRoot, '.git', 'objects', 'pack', 'pack-test.pack'));
  expect(() => createGitRunner(overrides)).toThrow(
      expect.objectContaining({code: 'INVALID_REPOSITORY'}));
});

test('rejects local config includes without reading the included file', () => {
  const {root, git, overrides} = gitFixture();
  const outside = path.join(root, 'untrusted-configuration');
  fs.writeFileSync(outside, '[invalid');
  git(['config', '--local', '--add', 'include.path', outside]);
  expect(() => createGitRunner(overrides)).toThrow(
      expect.objectContaining({code: 'INVALID_REPOSITORY'}));
});

test('rejects full object IDs with trailing Git input delimiters', () => {
  const {overrides, nightly} = gitFixture();
  const runner = createGitRunner(overrides);
  expect(() => runner.run('objectType', `${nightly}\n`)).toThrow(
      expect.objectContaining({code: 'INVALID_GIT_INPUT'}));
});
