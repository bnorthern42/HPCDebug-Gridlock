import {expect, test} from 'vitest';

import {
  selectLatest,
  selectVersion,
} from '../../../tooling/lib/versions/version-selection.js';
import {
  manifestFixture,
  versionRecord,
} from '../../helpers/version-manifest.js';

function eligible(tag) {
  return {
    ...versionRecord(tag),
    releaseVerification: {status: 'verified'},
    publication: {status: 'published'},
  };
}

test('leaves latest unresolved for unverified and unpublished candidates', () => {
  const unverified = {...eligible('v1.0.0'),
    releaseVerification: {status: 'unverified'}};
  const unpublished = {...eligible('v1.0.1'),
    publication: {status: 'not-published'}};
  const noDocs = eligible('v1.0.2');
  noDocs.documentation.available = false;
  expect(selectLatest([unverified, unpublished, noDocs])).toBeNull();
});

test('selects the highest verified published stable by SemVer precedence', () => {
  const winning = eligible('v1.10.0');
  const versions = [
    winning, eligible('v1.9.0'), eligible('v2.0.0-rc.1'),
    versionRecord('v3.0.0'),
  ];
  expect(selectLatest(versions)).toBe('v1.10.0');
});

test('distinguishes nightly, available published versions and missing aliases',
    () => {
      const stable = eligible('v1.0.0');
      const manifest = manifestFixture([stable, versionRecord('v2.0.0')]);
      expect(selectVersion(manifest, 'nightly')).toBe(manifest.nightly);
      expect(selectVersion(manifest, 'v1.0.0')).toBe(stable);
      for (const [route, code] of [
        ['latest', 'VERSION_UNAVAILABLE'],
        ['v2.0.0', 'VERSION_UNAVAILABLE'],
        ['v2.0.1', 'VERSION_NOT_FOUND'],
      ]) {
        expect(() => selectVersion(manifest, route)).toThrow(
            expect.objectContaining({code}));
      }
    });
