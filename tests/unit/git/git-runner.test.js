import childProcess from 'node:child_process';
import path from 'node:path';
import {afterEach, expect, test, vi} from 'vitest';

import {createGitRunner} from '../../../tooling/lib/git/git-runner.js';
import {fixture} from '../../helpers/workspace.js';
import {gitFixture} from '../../helpers/git-repository.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

test('invokes Git with separated arguments and a minimal environment', () => {
  const {overrides, sourceRoot, nightly} = gitFixture();
  const other = gitFixture();
  for (const key of [
    'GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_CONFIG_COUNT',
    'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES',
    'GIT_CONFIG_PARAMETERS', 'GIT_COMMON_DIR', 'GIT_NAMESPACE',
  ]) {
    vi.stubEnv(key, other.sourceRoot);
  }
  const spawn = vi.spyOn(childProcess, 'spawnSync');
  const runner = createGitRunner(overrides);
  expect(runner.run('objectType', nightly).toString()).toBe('commit\n');
  const [executable, args, options] = spawn.mock.lastCall;
  expect(executable).toBe('git');
  expect(args).toContain(`--git-dir=${path.join(sourceRoot, '.git')}`);
  expect(args.slice(-3)).toEqual(['cat-file', '-t', nightly]);
  expect(options).toMatchObject({shell: false, timeout: 10000});
  expect(options.env).toMatchObject({
    GIT_OPTIONAL_LOCKS: '0',
    GIT_TERMINAL_PROMPT: '0',
    GIT_NO_LAZY_FETCH: '1',
    GIT_NO_REPLACE_OBJECTS: '1',
    GIT_ALLOW_PROTOCOL: '',
  });
  expect(options.env).not.toHaveProperty('GIT_DIR');
  expect(options.env).not.toHaveProperty('GIT_CONFIG_COUNT');
  expect(options.env).not.toHaveProperty('GIT_OBJECT_DIRECTORY');
  expect(options.env).not.toHaveProperty('GIT_ALTERNATE_OBJECT_DIRECTORIES');
});

test.each(['checkout', 'fetch', 'config', 'update-index', 'hash-object',
  'cat-file', '-c'])('rejects unapproved runner operation %s', (op) => {
  const {overrides} = gitFixture();
  const runner = createGitRunner(overrides);
  expect(() => runner.run(op)).toThrow(
      expect.objectContaining({code: 'GIT_OPERATION_NOT_ALLOWED'}));
});

test('rejects command-option args and additional Git configuration', () => {
  const {overrides, nightly} = gitFixture();
  const runner = createGitRunner(overrides);
  for (const request of [
    () => runner.run('objectType', '--filters'),
    () => runner.run('tags', ['--format=%(objectname)', '--shell']),
    () => runner.run('tree', {commit: nightly, prefix: '-O; echo unsafe',
      options: ['--abbrev']}),
    () => runner.run('objectType', nightly, '-c'),
    () => createGitRunner(overrides, {gitConfig: ['core.fsmonitor=unexpected']}),
  ]) {
    expect(request).toThrow(expect.objectContaining({code: 'INVALID_GIT_INPUT'}));
  }
});

test('rejects a configured directory that is not a Git repository', () => {
  const {overrides} = fixture();
  expect(() => createGitRunner(overrides)).toThrow(
      expect.objectContaining({code: 'INVALID_REPOSITORY'}));
});

test('reports missing Git and timeouts without disclosing child diagnostics',
    () => {
      const {overrides, nightly} = gitFixture();
      const runner = createGitRunner(overrides, {timeoutMs: 25});
      const spawn = vi.spyOn(childProcess, 'spawnSync');
      for (const [native, expected] of [
        ['ENOENT', 'GIT_NOT_FOUND'], ['ETIMEDOUT', 'GIT_TIMEOUT'],
      ]) {
        spawn.mockReturnValueOnce({
          error: Object.assign(new Error('private child data'), {code: native}),
        });
        expect(() => runner.run('objectType', nightly)).toThrow(
            expect.objectContaining({code: expected}));
        expect(spawn.mock.lastCall[2].timeout).toBe(25);
      }
      spawn.mockReturnValueOnce({
        status: 9, stderr: Buffer.from('private child data'),
      });
      expect(() => runner.run('objectType', nightly)).toThrow(
          expect.objectContaining({code: 'GIT_FAILED', exitCode: 9}));
    });

test('preserves binary output and bounds subprocess buffering', () => {
  const {overrides, nightly} = gitFixture();
  const runner = createGitRunner(overrides, {maxOutputBytes: 32});
  const spawn = vi.spyOn(childProcess, 'spawnSync');
  const buffer = Buffer.from([0, 255, 128]);
  spawn.mockReturnValueOnce({status: 0, stdout: buffer});
  expect(runner.run('blob', nightly)).toEqual(buffer);
  expect(spawn.mock.lastCall[2].maxBuffer).toBe(32);
  spawn.mockReturnValueOnce({error: {code: 'ENOBUFS'}});
  expect(() => runner.run('blob', nightly)).toThrow(
      expect.objectContaining({code: 'GIT_OUTPUT_LIMIT'}));
});
