import path from 'node:path';
import {expect, test} from 'vitest';

import {createProjectConfig, PROJECT_DEFAULTS} from '../../../config/project.js';
import {fixture, PROJECT_ROOT} from '../../helpers/workspace.js';

test('defines the source spelling, domain, and development branch', () => {
  expect(PROJECT_DEFAULTS).toMatchObject({
    sourceRoot: '../Gridlock',
    productionDomain: 'https://hpcdebug.com',
    initialBranch: 'v0.15.0-stability-run',
  });
});

test('resolves paths relative to the canonical project, regardless of cwd',
    () => {
      const {root, overrides} = fixture();
      const relative = Object.fromEntries(Object.entries(overrides).map(
          ([key, value]) => [key, path.relative(PROJECT_ROOT, value)]));
      const originalCwd = process.cwd();
      try {
        process.chdir(root);
        const config = createProjectConfig(relative);
        expect(config.projectRoot).toBe(PROJECT_ROOT);
        expect(config.sourceRoot).toBe(overrides.sourceRoot);
        expect(config.generatedRoot).toBe(
            path.join(overrides.workRoot, 'generated'));
        expect(config.assetRoot).toBe(path.join(overrides.workRoot, 'assets'));
        expect(config.testRoot).toBe(path.join(overrides.workRoot, 'tests'));
        expect(Object.isFrozen(config.outputRoots)).toBe(true);
      } finally {
        process.chdir(originalCwd);
      }
    });

test.each(['sourceRoot', 'workRoot', 'generatedRoot', 'assetRoot', 'testRoot'])(
    'rejects an empty %s setting', (key) => {
      const {overrides} = fixture();
      expect(() => createProjectConfig({...overrides, [key]: ''})).toThrow(
          expect.objectContaining({
            code: 'INVALID_CONFIG',
            message: expect.stringContaining(key),
          }));
    });

test('rejects a caller-selected website root and out-of-project output', () => {
  const {overrides} = fixture();
  expect(() => createProjectConfig({
    ...overrides, projectRoot: path.dirname(PROJECT_ROOT),
  }))
      .toThrow(expect.objectContaining({code: 'INVALID_CONFIG'}));
  expect(() => createProjectConfig({
    ...overrides, workRoot: path.dirname(PROJECT_ROOT),
  }))
      .toThrow(expect.objectContaining({code: 'INVALID_CONFIG'}));
});

test('rejects outputs outside the work root and overlapping output directories',
    () => {
      const {output, overrides} = fixture();
      expect(() => createProjectConfig({
        ...overrides, generatedRoot: PROJECT_ROOT,
      }))
          .toThrow(expect.objectContaining({code: 'INVALID_CONFIG'}));
      expect(() => createProjectConfig({
        ...overrides, assetRoot: path.join(output, 'child'),
      }))
          .toThrow(expect.objectContaining({code: 'INVALID_CONFIG'}));
    });
