import {expect, test} from 'vitest';

import {
  createRepositoryReader,
} from '../../../tooling/lib/git/repository-reader.js';
import {
  inventoryDocumentation,
} from '../../../tooling/lib/versions/documentation-inventory.js';
import {
  buildVersionManifest,
} from '../../../tooling/lib/versions/version-manifest.js';
import {DEVELOPMENT_BRANCH, gitFixture} from '../../helpers/git-repository.js';

test('discovers independently pinned local versions and documentation', () => {
  const {overrides, nightly, historical, early, emptyDocs} = gitFixture();
  const reader = createRepositoryReader(overrides);
  const {manifest, report} = buildVersionManifest(reader, DEVELOPMENT_BRANCH);
  expect(manifest.nightly).toMatchObject({
    commitSha: nightly, channel: 'development',
    documentation: {markdownFileCount: 6, nonemptyMarkdownFileCount: 5},
  });
  expect(manifest.latest).toBeNull();
  expect(manifest.versions.map(({tag}) => tag)).toEqual([
    'v0.9.0', 'v0.14.9', 'v0.14.10-rc.2', 'v0.14.10',
  ]);
  expect(manifest.versions[0]).toMatchObject({
    commitSha: early,
    documentation: {docsDirectoryExists: false, available: false,
      markdownFileCount: 0, rootReadmeAvailable: true},
  });
  expect(manifest.versions[1]).toMatchObject({
    commitSha: historical,
    documentation: {available: true,
      markdownFileCount: 3, nonemptyMarkdownFileCount: 2},
  });
  expect(manifest.versions[2]).toMatchObject({
    channel: 'prerelease', commitSha: historical,
    releaseVerification: {status: 'unverified'},
    publication: {status: 'not-published'},
    apiReference: {status: 'not-generated'},
  });
  expect(report).toMatchObject({
    totalTags: 8, stableCandidates: 3, prereleaseCandidates: 1,
    nonVersionTags: ['ambiguous', 'notes'], invalidVersionTags: [
      'V0.6.1', 'v01.0.0',
    ],
    conflicts: [],
  });
  expect(inventoryDocumentation(reader, reader.resolveCommit(emptyDocs)))
      .toMatchObject({docsDirectoryExists: true, available: false,
        markdownFileCount: 0, rootReadmeAvailable: false});
});

test('counts empty Markdown as a file without claiming available content',
    () => {
      const {git, overrides, early} = gitFixture();
      const blob = git(['hash-object', '-w', '--stdin'], '');
      const docs = git(['mktree'], `100644 blob ${blob}\tREADME.md\n`);
      const root = git(['mktree'], `040000 tree ${docs}\tdocs\n`);
      const commit = git(['commit-tree', root, '-p', early], 'empty Markdown');
      const reader = createRepositoryReader(overrides);
      expect(inventoryDocumentation(reader, reader.resolveCommit(commit)))
          .toMatchObject({docsDirectoryExists: true, available: false,
            markdownFileCount: 1, nonemptyMarkdownFileCount: 0});
    });

test('refuses to silently fall back when the development branch is missing',
    () => {
      const {overrides} = gitFixture();
      const reader = createRepositoryReader(overrides);
      expect(() => buildVersionManifest(reader, 'missing-dev'))
          .toThrow(expect.objectContaining({code: 'REVISION_NOT_FOUND'}));
    });

test('reuses documentation inventory for identical commits', () => {
  const {overrides} = gitFixture();
  const reader = createRepositoryReader(overrides);
  const commits = [];
  buildVersionManifest({
    ...reader,
    listTree(revision, options) {
      commits.push(revision.commitSha);
      return reader.listTree(revision, options);
    },
  }, DEVELOPMENT_BRANCH);
  expect(commits).toHaveLength(3);
  expect(new Set(commits).size).toBe(3);
});
