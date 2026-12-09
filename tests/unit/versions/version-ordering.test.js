import {expect, test} from 'vitest';

import {
  comparePrecedence,
  compareVersionEntries,
} from '../../../tooling/lib/versions/version-ordering.js';
import {parseVersionTag} from '../../../tooling/lib/versions/version-parser.js';

test.each([
  ['0.9.0', '0.10.0'],
  ['0.14.9', '0.14.10'],
  ['1.9.0', '1.10.0'],
  ['1.0.0-alpha.1', '1.0.0-beta.1'],
  ['1.0.0-rc.1', '1.0.0'],
  ['1.0.0-rc.2', '1.0.0-rc.10'],
])('orders %s before %s', (older, newer) => {
  expect(comparePrecedence(older, newer)).toBeLessThan(0);
});

test('breaks display-order ties without changing semantic precedence', () => {
  const first = parseVersionTag('v1.0.0+build.1');
  const second = parseVersionTag('v1.0.0+build.2');
  expect(comparePrecedence(first.version, second.version)).toBe(0);
  expect([second, first].sort(compareVersionEntries)).toEqual([first, second]);
});
