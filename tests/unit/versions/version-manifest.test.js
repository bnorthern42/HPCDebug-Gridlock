import {expect, test} from 'vitest';

import {
  validateManifest,
} from '../../../tooling/lib/versions/manifest-validation.js';
import {
  serializeManifest,
} from '../../../tooling/lib/versions/version-manifest.js';
import {
  manifestFixture,
  versionRecord,
} from '../../helpers/version-manifest.js';

test('validates public provenance and serializes deterministically', () => {
  const manifest = manifestFixture();
  expect(validateManifest(manifest)).toBe(manifest);
  const reverse = Object.fromEntries(Object.entries(manifest).reverse());
  const text = serializeManifest(manifest);
  expect(serializeManifest(reverse)).toBe(text);
  expect(text).toMatch(/^\{\n {2}"/);
  expect(text.endsWith('}\n')).toBe(true);
  expect(JSON.parse(text)).toEqual(manifest);
  expect(text).not.toMatch(/\/home\/|ssh:\/\/|uncommitted/);
});

test.each([
  (manifest) => { manifest.schemaVersion = 9; },
  (manifest) => { delete manifest.nightly.commitSha; },
  (manifest) => { manifest.nightly.sourceRef = 'HEAD'; },
  (manifest) => { manifest.versions[0].routeId = '../private'; },
  (manifest) => { manifest.versions[0].routeId = 'v1.0.0%2fextra'; },
  (manifest) => { manifest.versions[0].version = '0.0.0'; },
  (manifest) => { manifest.versions[0].sourceRef = 'refs/tags/other'; },
  (manifest) => { manifest.versions[0].channel = 'prerelease'; },
  (manifest) => { manifest.versions[0].documentation.markdownFileCount = 0; },
  (manifest) => { manifest.versions[0].publication.status = 'invented'; },
  (manifest) => { manifest.versions[0].apiReference.status = 'invented'; },
  (manifest) => { manifest.versions[0].releaseVerification.status = 'invented'; },
  (manifest) => { manifest.nightly.sourcePath = '/home/private/upstream'; },
  (manifest) => { manifest.remote = 'ssh://credential@invalid.example'; },
  (manifest) => { manifest.latest = 'nightly'; },
])('rejects invalid, inconsistent or non-schema manifest data', (mutate) => {
  const manifest = manifestFixture();
  mutate(manifest);
  expect(() => validateManifest(manifest)).toThrow(
      expect.objectContaining({code: 'INVALID_MANIFEST'}));
});

test('rejects duplicate tags and route collisions from build metadata', () => {
  for (const rows of [
    [versionRecord(), versionRecord()],
    [versionRecord('v1.0.0+one'), versionRecord('v1.0.0+two')],
  ]) {
    expect(() => validateManifest(manifestFixture(rows))).toThrow(
        expect.objectContaining({code: 'INVALID_MANIFEST'}));
  }
});
