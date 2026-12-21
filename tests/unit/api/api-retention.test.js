import fs from 'node:fs';
import path from 'node:path';
import {expect, test} from 'vitest';

import {createProjectConfig} from '../../../config/project.js';
import {
  isRetainedApiVersion,
  MAX_RETAINED_API_VERSIONS,
  pruneRetainedApiVersions,
  selectRetainedApiVersions,
} from '../../../tooling/lib/api/retention.js';
import {fixture} from '../../helpers/workspace.js';

const VERSIONS = [
  {routeId: 'v0.14.2', version: '0.14.2', channel: 'stable'},
  {routeId: 'v0.16.0', version: '0.16.0', channel: 'stable'},
  {routeId: 'v0.17', version: '0.17.0', channel: 'stable'},
  {routeId: 'v0.17.1', version: '0.17.1', channel: 'stable'},
  {routeId: 'v0.17.5', version: '0.17.5', channel: 'stable'},
  {routeId: 'v0.18.0', version: '0.18.0', channel: 'stable'},
];

test('retains latest plus the most recent release from the prior minor line', () => {
  expect(MAX_RETAINED_API_VERSIONS).toBe(2);
  expect(selectRetainedApiVersions(VERSIONS, 'v0.18.0'))
      .toEqual(['v0.18.0', 'v0.17.5']);
  expect(selectRetainedApiVersions([...VERSIONS].reverse(), 'v0.18.0'))
      .toEqual(['v0.18.0', 'v0.17.5']);
  expect(isRetainedApiVersion('latest', VERSIONS, 'v0.18.0')).toBe(true);
  expect(isRetainedApiVersion('v0.18.0', VERSIONS, 'v0.18.0')).toBe(true);
  expect(isRetainedApiVersion('v0.17.5', VERSIONS, 'v0.18.0')).toBe(true);
  expect(isRetainedApiVersion('v0.16.0', VERSIONS, 'v0.18.0')).toBe(false);
  expect(isRetainedApiVersion('v0.14.2', VERSIONS, 'v0.18.0')).toBe(false);
});

test('prunes older generated API directories and index entries outside the cap', () => {
  const {overrides} = fixture();
  const config = createProjectConfig(overrides);
  const apiRoot = path.join(config.generatedRoot, 'api');
  for (const dir of ['latest', 'v0.17.5', 'v0.16.0', 'v0.14.2']) {
    fs.mkdirSync(path.join(apiRoot, dir), {recursive: true});
    fs.writeFileSync(path.join(apiRoot, dir, 'manifest.json'), '{}');
  }
  fs.writeFileSync(path.join(apiRoot, 'index.json'), JSON.stringify({
    schemaVersion: 1,
    versions: {
      latest: {status: 'generated'},
      'v0.17.5': {status: 'generated'},
      'v0.16.0': {status: 'generated'},
      'v0.14.2': {status: 'generated'},
    },
  }));

  const result = pruneRetainedApiVersions(config, {
    latest: 'v0.18.0',
    versions: VERSIONS,
  });

  expect(result.retained).toEqual(['v0.18.0', 'v0.17.5']);
  expect(result.pruned.sort()).toEqual(['v0.14.2', 'v0.16.0']);
  expect(fs.existsSync(path.join(apiRoot, 'latest'))).toBe(true);
  expect(fs.existsSync(path.join(apiRoot, 'v0.17.5'))).toBe(true);
  expect(fs.existsSync(path.join(apiRoot, 'v0.16.0'))).toBe(false);
  expect(fs.existsSync(path.join(apiRoot, 'v0.14.2'))).toBe(false);

  const index = JSON.parse(fs.readFileSync(path.join(apiRoot, 'index.json'), 'utf8'));
  expect(Object.keys(index.versions).sort()).toEqual(['latest', 'v0.17.5']);
});
