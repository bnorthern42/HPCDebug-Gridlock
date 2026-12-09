import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import {createPathBoundary} from '../filesystem/path-boundary.js';

const ACSS_SUBMODULE = 'external/Qt-Advanced-Stylesheets';

function run(command, args, options = {}) {
  return execFileSync(command, args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  });
}

/**
 * Exports a committed GridLock revision into an isolated directory under
 * .work/snapshots/ using read-only Git object access.
 */
export function exportCommittedSnapshot(config, commitSha) {
  const boundary = createPathBoundary(config);
  const marker = boundary.resolveOutput(path.join(
      config.generatedRoot, 'api-work', 'snapshots', commitSha,
      '.snapshot-commit'));
  const snapshotDir = path.dirname(marker);
  if (fs.existsSync(marker) &&
      fs.readFileSync(marker, 'utf8').trim() === commitSha) {
    return snapshotDir;
  }

  fs.rmSync(snapshotDir, {recursive: true, force: true});
  fs.mkdirSync(snapshotDir, {recursive: true});

  const gitDir = path.join(config.sourceRoot, '.git');
  const archive = execFileSync(
      'git',
      ['--git-dir', gitDir, 'archive', '--format=tar', commitSha],
      {maxBuffer: 256 * 1024 * 1024},
  );
  execFileSync('tar', ['-x', '-C', snapshotDir], {input: archive});
  fs.writeFileSync(marker, `${commitSha}\n`, 'utf8');
  return snapshotDir;
}

/**
 * Builds QtAdvancedStylesheets from an isolated snapshot submodule checkout or
 * the upstream submodule object store into .work/generated/api-work/deps/
 * when not already installed.
 */
export function ensureQtAdvancedStylesheets(config, snapshotDir = null) {
  const boundary = createPathBoundary(config);
  const cmakeConfig = boundary.resolveOutput(path.join(
      config.generatedRoot, 'api-work', 'deps', 'acss-install', 'lib', 'cmake',
      'QtAdvancedStylesheets', 'QtAdvancedStylesheetsConfig.cmake'));
  const installDir = path.resolve(
      cmakeConfig, '..', '..', '..', '..');
  if (fs.existsSync(cmakeConfig)) {
    return installDir;
  }

  const buildDir = path.dirname(boundary.resolveOutput(path.join(
      config.generatedRoot, 'api-work', 'deps', 'acss-build', 'build.ninja')));
  const snapshotSubmodule = snapshotDir ?
    path.join(snapshotDir, ACSS_SUBMODULE) : null;

  let srcDir;
  if (snapshotSubmodule &&
      fs.existsSync(path.join(snapshotSubmodule, 'CMakeLists.txt'))) {
    srcDir = snapshotSubmodule;
  } else {
    const moduleGitDir = path.join(
        config.sourceRoot, '.git', 'modules', ACSS_SUBMODULE);
    if (!fs.existsSync(moduleGitDir)) {
      return null;
    }

    srcDir = path.dirname(boundary.resolveOutput(path.join(
        config.generatedRoot, 'api-work', 'deps', 'acss-src',
        'CMakeLists.txt')));
    fs.rmSync(srcDir, {recursive: true, force: true});
    fs.mkdirSync(srcDir, {recursive: true});

    const head = run(
        'git', ['--git-dir', moduleGitDir, 'rev-parse', 'HEAD']).trim();
    const archive = execFileSync(
        'git',
        ['--git-dir', moduleGitDir, 'archive', '--format=tar', head],
        {maxBuffer: 64 * 1024 * 1024},
    );
    execFileSync('tar', ['-x', '-C', srcDir], {input: archive});
  }

  fs.rmSync(buildDir, {recursive: true, force: true});
  run('cmake', [
    '-G', 'Ninja',
    '-S', srcDir,
    '-B', buildDir,
    `-DCMAKE_INSTALL_PREFIX=${installDir}`,
    '-DBUILD_EXAMPLES=OFF',
  ]);
  run('cmake', ['--build', buildDir]);
  run('cmake', ['--install', buildDir]);
  return installDir;
}
