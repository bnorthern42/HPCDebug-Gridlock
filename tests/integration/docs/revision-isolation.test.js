import {expect, test} from 'vitest';

import {ingestDocumentation} from '../../../tooling/lib/docs/ingest.js';
import {createRepositoryReader} from '../../../tooling/lib/git/repository-reader.js';
import {DEVELOPMENT_BRANCH, gitFixture} from '../../helpers/git-repository.js';
import {snapshot} from '../../helpers/workspace.js';

test('imports a pinned commit even after the development branch moves', () => {
  const {git, overrides, sourceRoot, historical, nightly} = gitFixture();
  const ref = `refs/heads/${DEVELOPMENT_BRANCH}`;
  git(['update-ref', ref, historical]);
  const reader = createRepositoryReader(overrides);
  const revision = reader.resolveBranch(DEVELOPMENT_BRANCH);
  git(['update-ref', ref, nightly]);
  const before = snapshot(sourceRoot);
  const {bundle} = ingestDocumentation(reader, revision);
  expect(bundle.commitSha).toBe(historical);
  expect(bundle.documents.map(({sourcePath}) => sourcePath)).toEqual([
    'README.md', 'docs/nested/empty.MD', 'docs/nested/guide.md',
    'docs/retired.md',
  ]);
  const guide = bundle.documents.find(({route}) => route === 'user/nested/guide');
  expect(guide.html).toContain('Historical guide');
  expect(guide.html).not.toMatch(/Committed nightly|Uncommitted worktree edit/);
  expect(snapshot(sourceRoot)).toEqual(before);
});
