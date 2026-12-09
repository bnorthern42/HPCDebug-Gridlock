import fs from 'node:fs';
import path from 'node:path';
import {expect, test} from 'vitest';

import {createProjectConfig} from '../../../config/project.js';
import {createPathBoundary} from '../../../tooling/lib/filesystem/path-boundary.js';
import {fixture} from '../../helpers/workspace.js';

test('accepts a regular file and valid nonexistent nested output paths', () => {
  const {output, overrides} = fixture();
  const boundary = createPathBoundary(overrides);
  fs.mkdirSync(output, {recursive: true});
  const existing = path.join(output, 'file');
  fs.writeFileSync(existing, 'data');
  expect(boundary.resolveOutput(existing)).toBe(existing);
  const nested = path.join(output, 'deep/item');
  expect(boundary.resolveOutput(nested)).toBe(nested);
  expect(fs.existsSync(nested)).toBe(false);
});

test('rejects absolute escapes, traversal, and prefix collisions', () => {
  const {root, output, overrides} = fixture();
  const boundary = createPathBoundary(overrides);
  for (const candidate of [
    path.join(root, 'outside'),
    `${output}-external/item`,
    `${output}/../../escaped`,
  ]) {
    expect(() => boundary.resolveOutput(candidate)).toThrow(
        expect.objectContaining({code: 'UNAUTHORIZED_OUTPUT'}));
  }
});

test('rejects filesystem and upstream roots as output roots', () => {
  const {sourceRoot, overrides} = fixture();
  for (const workRoot of [path.parse(sourceRoot).root, sourceRoot,
    path.dirname(sourceRoot), path.join(sourceRoot, 'nested')]) {
    expect(() => createProjectConfig({...overrides, workRoot})).toThrow(
        expect.objectContaining({code: 'INVALID_CONFIG'}));
  }
});

test.each(['external', 'upstream', 'missing', 'loop', 'internal'])(
    'rejects %s symbolic links at the final or intermediate component',
    (kind) => {
      const {root, output, sourceRoot, overrides} = fixture();
      fs.mkdirSync(output, {recursive: true});
      const alias = path.join(output, 'alias');
      const outside = path.join(root, 'outside');
      fs.mkdirSync(outside);
      const target = {
        external: outside,
        upstream: sourceRoot,
        missing: path.join(root, 'missing'),
        loop: alias,
        internal: output,
      }[kind];
      fs.symlinkSync(target, alias);
      const boundary = createPathBoundary(overrides);
      for (const candidate of [alias, path.join(alias, 'new.txt')]) {
        expect(() => boundary.resolveOutput(candidate)).toThrow(
            expect.objectContaining({code: 'UNSAFE_SYMLINK'}));
      }
    });

test('rejects a symlink in the configured output root', () => {
  const {sourceRoot, overrides} = fixture();
  fs.symlinkSync(sourceRoot, overrides.workRoot);
  expect(() => createProjectConfig(overrides)).toThrow(
      expect.objectContaining({code: 'INVALID_CONFIG'}));
});

test('rejects existing multiply linked output files', () => {
  const {output, overrides} = fixture();
  fs.mkdirSync(output, {recursive: true});
  const first = path.join(output, 'first');
  const second = path.join(output, 'second');
  fs.writeFileSync(first, 'linked');
  fs.linkSync(first, second);
  expect(() => createPathBoundary(overrides).resolveOutput(second)).toThrow(
      expect.objectContaining({code: 'UNSAFE_HARD_LINK'}));
});
