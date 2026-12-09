import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import {createPathBoundary} from '../filesystem/path-boundary.js';

/**
 * Filters a Meson compile_commands.json to deduplicated first-party C++
 * translation units under src/, include/, and plugins/, excluding generated
 * MOC/QRC files, C files, tests, and vendored dependencies.
 */
export function filterCompileCommands(entries, snapshotDir) {
  const canonicalRoot = path.resolve(snapshotDir);
  const seen = new Set();
  const filtered = [];

  for (const entry of entries) {
    const resolvedFile = path.resolve(entry.directory, entry.file);
    const basename = path.posix.basename(resolvedFile);
    if (basename.startsWith('moc_') || basename.startsWith('qrc_') ||
        resolvedFile.endsWith('.c')) {
      continue;
    }
    const rel = path.relative(canonicalRoot, resolvedFile);
    const posixRel = rel.split(path.sep).join('/');
    if (!(posixRel.startsWith('src/') || posixRel.startsWith('include/') ||
          posixRel.startsWith('plugins/'))) {
      continue;
    }
    if (seen.has(resolvedFile)) {
      continue;
    }
    seen.add(resolvedFile);
    filtered.push({...entry, file: resolvedFile});
  }

  return filtered;
}

/**
 * Configures Meson in an isolated build directory inside .work/builds/ and
 * emits a filtered compile_commands.json for MrDocs.
 */
export function prepareMesonBuild(config, commitSha, snapshotDir, acssInstallDir) {
  const boundary = createPathBoundary(config);
  const rawCompileDb = boundary.resolveOutput(path.join(
      config.generatedRoot, 'api-work', 'builds', commitSha,
      'compile_commands.json'));
  const buildDir = path.dirname(rawCompileDb);

  if (!fs.existsSync(rawCompileDb)) {
    fs.rmSync(buildDir, {recursive: true, force: true});
    const env = {...process.env, CXX: 'clang++', CC: 'clang'};
    if (acssInstallDir) {
      env.CMAKE_PREFIX_PATH = acssInstallDir;
    }
    execFileSync('meson', [
      'setup',
      buildDir,
      snapshotDir,
      '-Dcapstone=disabled',
    ], {env, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
  }

  const rawEntries = JSON.parse(fs.readFileSync(rawCompileDb, 'utf8'));
  const filteredEntries = filterCompileCommands(rawEntries, snapshotDir);
  const mrdocsDbDir = path.join(buildDir, 'mrdocs-db');
  fs.mkdirSync(mrdocsDbDir, {recursive: true});
  const filteredDbPath = path.join(mrdocsDbDir, 'compile_commands.json');
  fs.writeFileSync(filteredDbPath, JSON.stringify(filteredEntries, null, 2));

  return {
    buildDir,
    rawCompileDb,
    filteredDbPath,
    totalEntries: rawEntries.length,
    firstPartyEntries: filteredEntries.length,
  };
}
