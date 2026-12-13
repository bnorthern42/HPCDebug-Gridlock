import childProcess from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {devNull} from 'node:os';

import {createProjectConfig} from '../../../config/project.js';
import {inspectPath} from '../filesystem/path-resolution.js';
import {GitError} from './errors.js';
import {isObjectId, isRefName, validateTreePath} from './git-input.js';

export const GIT_LIMITS = Object.freeze({
  timeoutMs: 10000,
  maxOutputBytes: 16 * 1024 * 1024,
  maxBlobBytes: 16 * 1024 * 1024,
});

function invalidInput() {
  return new GitError('INVALID_GIT_INPUT',
      'Use the documented arguments and limits for the Git operation.');
}

function requireObjectId(input) {
  if (!isObjectId(input)) {
    throw invalidInput();
  }
  return input;
}

function noInput(input) {
  if (input !== undefined) {
    throw invalidInput();
  }
}

const COMMANDS = Object.freeze({
  identity(input) {
    noInput(input);
    return ['rev-parse', '--show-object-format'];
  },
  tags(input) {
    noInput(input);
    return ['for-each-ref',
      '--format=%(refname)%00%(objectname)%00%(objecttype)', 'refs/tags/'];
  },
  reference(input) {
    if (!isRefName(input)) {
      throw invalidInput();
    }
    return ['rev-parse', '--verify', '--end-of-options', input];
  },
  peelCommit(input) {
    return ['rev-parse', '--verify', '--end-of-options',
      `${requireObjectId(input)}^{commit}`];
  },
  objectType(input) {
    return ['cat-file', '-t', requireObjectId(input)];
  },
  commit(input) {
    return ['cat-file', 'commit', requireObjectId(input)];
  },
  blob(input) {
    return ['cat-file', 'blob', requireObjectId(input)];
  },
  tree(input) {
    if (!input || Object.keys(input).some((key) =>
      key !== 'commit' && key !== 'prefix')) {
      throw invalidInput();
    }
    const args = ['ls-tree', '-rtz', '--full-tree', '--long',
      requireObjectId(input.commit), '--'];
    if (input.prefix !== undefined) {
      args.push(validateTreePath(input.prefix));
    }
    return args;
  },
});

function runnerLimits(options) {
  if (!options || Object.keys(options).some((key) =>
    key !== 'timeoutMs' && key !== 'maxOutputBytes')) {
    throw invalidInput();
  }
  const {timeoutMs = GIT_LIMITS.timeoutMs,
    maxOutputBytes = GIT_LIMITS.maxOutputBytes} = options;
  for (const [value, max] of [
    [timeoutMs, GIT_LIMITS.timeoutMs],
    [maxOutputBytes, GIT_LIMITS.maxOutputBytes],
  ]) {
    if (!Number.isSafeInteger(value) || value < 1 || value > max) {
      throw invalidInput();
    }
  }
  return {timeoutMs, maxOutputBytes};
}

function requireOrdinaryMetadata(directory) {
  const pending = [directory];
  while (pending.length) {
    const parent = pending.pop();
    const entries = fs.opendirSync(parent);
    try {
      for (let entry; (entry = entries.readSync()) !== null;) {
        if (entry.isDirectory()) {
          pending.push(path.join(parent, entry.name));
        } else if (!entry.isFile()) {
          throw new Error('Git metadata must be an ordinary directory tree.');
        }
      }
    } finally {
      entries.closeSync();
    }
  }
}

function inspectRepository(sourceRoot) {
  function stat(name) {
    return inspectPath(sourceRoot, name).stat;
  }
  try {
    if (stat('.git')?.isDirectory() && stat('.git/HEAD')?.isFile() &&
        stat('.git/config')?.isFile() && stat('.git/objects')?.isDirectory() &&
        !stat('.git/commondir') && !stat('.git/config.worktree') &&
        !stat('.git/objects/info/alternates') &&
        !stat('.git/objects/info/http-alternates')) {
      for (const metadata of ['packed-refs', 'shallow']) {
        const entry = stat(`.git/${metadata}`);
        if (entry && !entry.isFile()) {
          throw new Error('Git metadata must be stored in ordinary files.');
        }
      }
      for (const metadata of ['objects', 'refs', 'reftable', 'info']) {
        const entry = stat(`.git/${metadata}`);
        if (entry) {
          requireOrdinaryMetadata(path.join(sourceRoot, '.git', metadata));
        }
      }
      return path.join(sourceRoot, '.git');
    }
  } catch {
    throw new GitError('INVALID_REPOSITORY',
        'The configured repository has missing or linked Git metadata.');
  }
  throw new GitError('INVALID_REPOSITORY',
      'Use a standalone Git checkout with a local object directory.');
}

function subprocessFailure(result, operation) {
  const {error, status} = result;
  if (error?.code === 'ENOENT') {
    throw new GitError('GIT_NOT_FOUND', 'Make Git available on PATH.');
  }
  if (error?.code === 'ETIMEDOUT') {
    throw new GitError('GIT_TIMEOUT',
        `Git ${operation} exceeded its time limit.`);
  }
  if (error?.code === 'ENOBUFS') {
    throw new GitError('GIT_OUTPUT_LIMIT',
        `Git ${operation} exceeded its output limit.`);
  }
  throw new GitError('GIT_FAILED', `Git ${operation} failed.`,
      {exitCode: status});
}

/** Creates a bounded runner for the fixed read-only operation allowlist. */
export function createGitRunner(overrides, options = {}) {
  const {timeoutMs, maxOutputBytes} = runnerLimits(options);
  const {sourceRoot, projectRoot} = createProjectConfig(overrides);
  const gitDir = inspectRepository(sourceRoot);
  const env = {
    PATH: process.env.PATH,
    LC_ALL: 'C',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: devNull,
    GIT_OPTIONAL_LOCKS: '0',
    GIT_TERMINAL_PROMPT: '0',
    GIT_NO_LAZY_FETCH: '1',
    GIT_NO_REPLACE_OBJECTS: '1',
    GIT_ALLOW_PROTOCOL: '',
  };

  function execute(operation, args, timeout, maxBuffer) {
    const result = childProcess.spawnSync('git', args, {
      cwd: projectRoot,
      env,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout,
      killSignal: 'SIGKILL',
      maxBuffer,
    });
    if (result.error || result.status !== 0) {
      subprocessFailure(result, operation);
    }
    return result.stdout;
  }

  // Inspect only names from the explicitly selected file. Disable Git
  // discovery and includes so this check cannot load the included data.
  const configKeys = execute('config inspection', [
    `--git-dir=${devNull}`, 'config', '--file', path.join(gitDir, 'config'),
    '--no-includes', '--null', '--name-only', '--list',
  ], timeoutMs, GIT_LIMITS.maxOutputBytes);
  if (configKeys.toString('utf8').split('\0').some((raw) => {
    const key = raw.toLowerCase();
    return key === 'include.path' ||
        (key.startsWith('includeif.') && key.endsWith('.path'));
  })) {
    throw new GitError('INVALID_REPOSITORY',
        'Use a repository configuration without local config includes.');
  }

  function run(operation, ...inputs) {
    if (typeof operation !== 'string' || !Object.hasOwn(COMMANDS, operation)) {
      throw new GitError('GIT_OPERATION_NOT_ALLOWED',
          'The requested Git operation is outside the read-only allowlist.');
    }
    if (inputs.length > 1) {
      throw invalidInput();
    }
    const command = COMMANDS[operation](inputs[0]);
    return execute(operation, [
      `--git-dir=${gitDir}`, `--work-tree=${sourceRoot}`,
      '--literal-pathspecs', '-c', 'core.fsmonitor=false',
      '-c', 'protocol.allow=never', ...command,
    ], timeoutMs, maxOutputBytes);
  }

  return Object.freeze({run});
}
