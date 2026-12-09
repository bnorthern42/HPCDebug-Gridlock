import fs from 'node:fs';
import path from 'node:path';
import {expect, test, vi} from 'vitest';

import {createSourceReader} from '../../../tooling/lib/filesystem/source-reader.js';
import {createOutputWriter} from '../../../tooling/lib/filesystem/output-writer.js';
import {fixture, snapshot} from '../../helpers/workspace.js';

test('reads text, binary, metadata and directory names without changing source',
    () => {
      const {sourceRoot, overrides} = fixture();
      const before = snapshot(sourceRoot);
      const reader = createSourceReader(overrides);
      const guide = 'docs/nested/guide.md';
      expect(reader.resolve(guide)).toBe(path.join(sourceRoot, guide));
      expect(reader.readText(guide)).toBe('# Synthetic GridLock guide\n');
      expect(reader.readBinary('docs/nested/sample.bin'))
          .toEqual(Buffer.from([0, 1, 255]));
      expect(reader.stat(guide).isFile()).toBe(true);
      expect(reader.list('docs/nested')).toEqual(['guide.md', 'sample.bin']);
      expect(reader.list()).toEqual(['.git', 'docs', 'src']);
      expect(Object.keys(reader).sort()).toEqual(
          ['list', 'readBinary', 'readText', 'resolve', 'stat']);
      expect(snapshot(sourceRoot)).toEqual(before);
    });

test('reports missing, escaping, malformed, and wrong-kind source paths',
    () => {
      const {root, overrides} = fixture();
      const reader = createSourceReader(overrides);
      expect(() => reader.readText('docs/missing.md')).toThrow(
          expect.objectContaining({code: 'SOURCE_NOT_FOUND'}));
      for (const candidate of [
        '../outside', path.join(root, 'outside'), '', 'docs',
      ]) {
        expect(() => reader.readText(candidate)).toThrow(
            expect.objectContaining({code: 'INVALID_SOURCE'}));
      }
    });

test('refuses to follow a source symlink into a synthetic sibling', () => {
  const {root, sourceRoot, overrides} = fixture();
  const outside = path.join(root, 'outside.md');
  fs.writeFileSync(outside, 'outside');
  fs.symlinkSync(outside, path.join(sourceRoot, 'escape.md'));
  const before = snapshot(root);
  expect(() => createSourceReader(overrides).readText('escape.md')).toThrow(
      expect.objectContaining({code: 'UNSAFE_SYMLINK'}));
  expect(snapshot(root)).toEqual(before);
});

test('creates nested outputs and replaces complete files atomically', () => {
  const {sourceRoot, output, overrides} = fixture();
  const before = snapshot(sourceRoot);
  const writer = createOutputWriter(overrides);
  const nested = path.join(output, 'new/deep');
  expect(writer.makeDirectory(nested)).toBe(nested);
  const filename = path.join(nested, 'guide.md');
  expect(writer.writeText(filename, 'old text')).toBe(filename);
  const original = fs.openSync(filename, 'r');
  try {
    writer.writeBinary(filename, Buffer.from([42]));
    expect(fs.readFileSync(original, 'utf8')).toBe('old text');
    expect(fs.readFileSync(filename)).toEqual(Buffer.from([42]));
  } finally {
    fs.closeSync(original);
  }
  const autoCreated = path.join(output, 'auto/deep/item');
  writer.writeText(autoCreated, 'nested');
  expect(fs.readFileSync(autoCreated, 'utf8')).toBe('nested');
  expect(fs.readdirSync(nested)).toEqual(['guide.md']);
  expect(snapshot(sourceRoot)).toEqual(before);
});

test('rejects upstream, escaping and unsafe destination writes without changes',
    () => {
      const {root, output, sourceRoot, overrides} = fixture();
      fs.mkdirSync(output, {recursive: true});
      fs.symlinkSync(sourceRoot, path.join(output, 'alias'));
      const before = snapshot(root);
      const writer = createOutputWriter(overrides);
      for (const [candidate, code] of [
        [path.join(root, 'outside'), 'UNAUTHORIZED_OUTPUT'],
        [path.join(sourceRoot, 'docs/nested/guide.md'), 'UNAUTHORIZED_OUTPUT'],
        [path.join(output, 'alias/docs/new.md'), 'UNSAFE_SYMLINK'],
        [output, 'UNSAFE_DESTINATION'],
      ]) {
        expect(() => writer.writeText(candidate, 'rejected')).toThrow(
            expect.objectContaining({code}));
      }
      expect(snapshot(root)).toEqual(before);
    });

test('preserves a synthetic source inode linked from an output destination',
    () => {
      const {root, output, sourceRoot, overrides} = fixture();
      fs.mkdirSync(output, {recursive: true});
      const source = path.join(sourceRoot, 'docs/nested/guide.md');
      const linked = path.join(output, 'linked.md');
      fs.linkSync(source, linked);
      const before = snapshot(root);
      expect(() => createOutputWriter(overrides).writeText(linked, 'rejected'))
          .toThrow(expect.objectContaining({code: 'UNSAFE_HARD_LINK'}));
      expect(snapshot(root)).toEqual(before);
      expect(fs.statSync(linked).nlink).toBe(2);
      expect(fs.readFileSync(source, 'utf8'))
          .toBe('# Synthetic GridLock guide\n');
    });

test.each([false, true])(
    'cleans an atomic temporary file after rename failure (existing=%s)',
    (exists) => {
      const {output, overrides} = fixture();
      fs.mkdirSync(output, {recursive: true});
      const destination = path.join(output, 'guide.md');
      if (exists) {
        fs.writeFileSync(destination, 'original');
      }
      const replace = vi.spyOn(fs, 'renameSync')
          .mockImplementation((temp, target) => {
            expect(path.dirname(temp)).toBe(output);
            expect(target).toBe(destination);
            expect(fs.readFileSync(temp, 'utf8')).toBe('replacement');
            throw Object.assign(new Error('fixture rename denied'), {
              code: 'EACCES',
            });
          });
      expect(() => createOutputWriter(overrides)
          .writeText(destination, 'replacement'))
          .toThrow(expect.objectContaining({
            code: 'OUTPUT_OPERATION_FAILED',
            message: expect.stringContaining('EACCES'),
          }));
      expect(replace).toHaveBeenCalledOnce();
      expect(fs.readdirSync(output)).toEqual(exists ? ['guide.md'] : []);
      if (exists) {
        expect(fs.readFileSync(destination, 'utf8')).toBe('original');
      }
    });

test(
    'revalidates a destination hard-linked after the temporary file is written',
    () => {
      const {output, sourceRoot, overrides} = fixture();
      const destination = path.join(output, 'linked.md');
      const source = path.join(sourceRoot, 'docs/nested/guide.md');
      const originalWrite = fs.writeFileSync;
      const writer = createOutputWriter(overrides);
      vi.spyOn(fs, 'writeFileSync').mockImplementation((fd, data) => {
        originalWrite(fd, data);
        fs.linkSync(source, destination);
      });
      expect(() => writer.writeText(destination, 'rejected')).toThrow(
          expect.objectContaining({code: 'UNSAFE_HARD_LINK'}));
      expect(fs.readFileSync(source, 'utf8'))
          .toBe('# Synthetic GridLock guide\n');
      expect(fs.readdirSync(output)).toEqual(['linked.md']);
    });
