import fs from 'node:fs';
import path from 'node:path';
import {expect, test, vi} from 'vitest';

import {
  generateVersionManifest,
  validateVersionFile,
} from '../../../tooling/commands/discover-versions.js';
import {
  createRepositoryReader,
} from '../../../tooling/lib/git/repository-reader.js';
import {
  buildVersionManifest,
  serializeManifest,
} from '../../../tooling/lib/versions/version-manifest.js';
import {DEVELOPMENT_BRANCH, gitFixture} from '../../helpers/git-repository.js';
import {snapshot} from '../../helpers/workspace.js';

test('writes stable manifest bytes through managed atomic replacement', () => {
  const {overrides, output, sourceRoot} = gitFixture();
  const file = path.join(output, 'versions.json');
  const before = snapshot(sourceRoot);
  const rename = vi.spyOn(fs, 'renameSync');
  generateVersionManifest(overrides);
  const bytes = fs.readFileSync(file);
  generateVersionManifest(overrides);
  expect(fs.readFileSync(file)).toEqual(bytes);
  expect(rename.mock.calls.some(([tmp, target]) =>
    path.dirname(tmp) === output && target === file)).toBe(true);
  expect(validateVersionFile(overrides).schemaVersion).toBe(1);
  expect(snapshot(sourceRoot)).toEqual(before);
});

test('serializes identical manifests regardless of tag enumeration order',
    () => {
      const {overrides} = gitFixture();
      const reader = createRepositoryReader(overrides);
      const first = buildVersionManifest(reader, DEVELOPMENT_BRANCH);
      const second = buildVersionManifest({
        ...reader,
        listTags: () => [...reader.listTags()].reverse(),
      }, DEVELOPMENT_BRANCH);
      expect(serializeManifest(first.manifest))
          .toBe(serializeManifest(second.manifest));
      expect(first.report).toEqual(second.report);
    });

test('reports normalized identity collisions and preserves a prior manifest',
    () => {
      const {git, overrides, historical, output} = gitFixture();
      generateVersionManifest(overrides);
      const file = path.join(output, 'versions.json');
      const before = fs.readFileSync(file);
      git(['tag', '0.14.9', historical]);
      expect(() => generateVersionManifest(overrides)).toThrow(
          expect.objectContaining({code: 'VERSION_COLLISION',
            conflicts: [{routeId: 'v0.14.9', tags: ['0.14.9', 'v0.14.9']}]}));
      expect(fs.readFileSync(file)).toEqual(before);
    });

test('reports build-metadata collisions rather than choosing a route owner',
    () => {
      const {git, overrides, historical} = gitFixture();
      git(['tag', 'v1.0.0+one', historical]);
      git(['tag', 'v1.0.0+two', historical]);
      expect(() => generateVersionManifest(overrides)).toThrow(
          expect.objectContaining({code: 'VERSION_COLLISION'}));
    });

test('rejects unsafe output and leaves existing source files untouched', () => {
  const {overrides, sourceRoot} = gitFixture();
  const before = snapshot(sourceRoot);
  const outputPath = path.join(sourceRoot, 'README.md');
  expect(() => generateVersionManifest(overrides, {outputPath})).toThrow(
      expect.objectContaining({code: 'UNAUTHORIZED_OUTPUT'}));
  expect(snapshot(sourceRoot)).toEqual(before);
});
