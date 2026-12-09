import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import {fixture} from './workspace.js';

export const DEVELOPMENT_BRANCH = 'v0.15.0-stability-run';
export const BINARY = Buffer.from([0, 1, 128, 255]);
export const ODD_PATH = 'docs/nested/tab\tline\nbreak: [α].md';

export function gitFixture({objectFormat = 'sha1'} = {}) {
  const workspace = fixture();
  const sourceRoot = path.join(workspace.root, 'Git repo; literal $ name');
  fs.mkdirSync(sourceRoot);
  function git(args, input) {
    let stdin = 'ignore';
    if (input !== undefined) {
      const inputFile = path.join(workspace.root, 'git-stdin');
      fs.writeFileSync(inputFile, input);
      stdin = fs.openSync(inputFile, 'r');
    }
    let result;
    try {
      result = spawnSync('git', [
        '-c', 'user.name=Synthetic Author',
        '-c', 'user.email=fixture@example.invalid',
        '-c', 'commit.gpgsign=false',
        '-c', 'tag.gpgsign=false',
        '-c', 'core.hooksPath=/dev/null',
        '-c', 'gc.auto=0',
        ...args,
      ], {
        cwd: sourceRoot,
        env: {
          PATH: process.env.PATH,
          LC_ALL: 'C',
          GIT_CONFIG_NOSYSTEM: '1',
          GIT_CONFIG_GLOBAL: '/dev/null',
          GIT_TERMINAL_PROMPT: '0',
          GIT_ALLOW_PROTOCOL: '',
          GIT_AUTHOR_DATE: '2024-01-02T03:04:05Z',
          GIT_COMMITTER_DATE: '2024-01-02T03:04:05Z',
        },
        stdio: [stdin, 'pipe', 'pipe'],
        timeout: 5000,
        maxBuffer: 1024 * 1024,
      });
    } finally {
      if (stdin !== 'ignore') {
        fs.closeSync(stdin);
      }
    }
    if (result.status !== 0) {
      throw new Error(`Synthetic Git ${args[0]} failed: ${result.error ?? result.stderr}`);
    }
    return result.stdout.toString('utf8').trim();
  }

  function write(name, data) {
    const target = path.join(sourceRoot, name);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.writeFileSync(target, data);
  }

  function commit(message) {
    git(['add', '--all']);
    git(['commit', '-m', message]);
    return git(['rev-parse', 'HEAD']);
  }

  git(['init', '--template=', '-b', 'current',
    `--object-format=${objectFormat}`]);
  write('README.md', '# Root only\n');
  write('src/program.cpp', 'int main() {}\n');
  const early = commit('root-only documentation');
  git(['tag', 'v0.9.0']);
  git(['tag', 'notes']);
  git(['tag', 'v01.0.0']);
  git(['tag', 'V0.6.1']);

  write('docs/nested/guide.md', '# Historical guide\n');
  write('docs/nested/empty.MD', '');
  write('docs/retired.md', '# Retired\n');
  const historical = commit('sparse documentation');
  git(['tag', '-a', 'v0.14.9', '-m', 'synthetic annotated tag']);
  git(['tag', 'v0.14.10-rc.2']);
  git(['tag', 'ambiguous']);
  git(['branch', 'ambiguous']);

  write('docs/nested/guide.md', '# Committed nightly\n');
  write('docs/nested/with space.md', '# Spaces\n');
  write(ODD_PATH, '# Unicode and punctuation\n');
  write('docs/-options.md', '# Literal leading dash\n');
  write('docs/nested/screenshot.png', BINARY);
  write('docs/raw.md', BINARY);
  fs.unlinkSync(path.join(sourceRoot, 'docs/retired.md'));
  fs.symlinkSync('../README.md', path.join(sourceRoot, 'docs/alias.md'));
  git(['add', '--all']);
  // A committed gitlink requires no submodule checkout or reference lookup.
  git(['update-index', '--add', '--cacheinfo',
    `160000,${early},docs/vendor`]);
  git(['commit', '-m', 'nightly documentation and documentation assets']);
  const nightly = git(['rev-parse', 'HEAD']);
  git(['tag', 'v0.14.10']);
  git(['branch', DEVELOPMENT_BRANCH, nightly]);

  const emptyTree = git(['mktree'], '');
  const docsTree = git(['mktree'], `040000 tree ${emptyTree}\tdocs\n`);
  const emptyDocs = git(['commit-tree', docsTree], 'empty docs directory\n');
  git(['switch', '--detach', historical]);
  write('docs/nested/guide.md', '# Uncommitted worktree edit\n');
  write('docs/current-only.md', '# Untracked\n');

  return {
    ...workspace,
    sourceRoot,
    overrides: {...workspace.overrides, sourceRoot},
    early,
    emptyDocs,
    historical,
    nightly,
    git,
  };
}
