import {expect, test} from 'vitest';

import {parseVersionTag} from '../../../tooling/lib/versions/version-parser.js';

test.each([
  ['v0.14.0', '0.14.0', 'stable', 'v0.14.0'],
  ['v0.14.1', '0.14.1', 'stable', 'v0.14.1'],
  ['v0.15.0', '0.15.0', 'stable', 'v0.15.0'],
  ['v0.17', '0.17.0', 'stable', 'v0.17'],
  ['v1.2', '1.2.0', 'stable', 'v1.2'],
  ['1.0.0', '1.0.0', 'stable', 'v1.0.0'],
  ['v1.0.0-alpha.1', '1.0.0-alpha.1', 'prerelease', 'v1.0.0-alpha.1'],
  ['v1.0.0-beta.2', '1.0.0-beta.2', 'prerelease', 'v1.0.0-beta.2'],
  ['v1.0.0-rc.1', '1.0.0-rc.1', 'prerelease', 'v1.0.0-rc.1'],
  ['v1.0.0+build.42', '1.0.0+build.42', 'stable', 'v1.0.0'],
])('parses %s as SemVer', (tag, version, channel, routeId) => {
  expect(parseVersionTag(tag)).toMatchObject({tag, version, channel, routeId});
});

test.each(['v01.2.3', 'v1.2.3-rc.01', 'v1.2.3-rc..1',
  'release-1.2.3', 'V0.6.1', 'vv1.2.3', 'v1.2.3 '])(
    'classifies unsupported version-like name %s', (tag) => {
      expect(parseVersionTag(tag)).toEqual({tag, channel: 'invalid-version'});
    });

test('classifies unrelated tags without inventing a release', () => {
  expect(parseVersionTag('snapshot-notes')).toEqual({
    tag: 'snapshot-notes', channel: 'non-version',
  });
});
