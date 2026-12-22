import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/** Resolves the MrDocs executable and returns its version banner, or null. */
export function detectMrDocs(bin = process.env.MRDOCS_BIN || 'mrdocs') {
  const result = spawnSync(bin, ['--version'], {encoding: 'utf8'});
  if (result.error || result.status !== 0) {
    return null;
  }
  return {bin, versionOutput: result.stdout.trim()};
}

/** Builds the MrDocs YAML configuration content for a committed snapshot. */
export function buildMrDocsConfig({
  snapshotDir,
  compileDbPath,
  outputDir,
  repositoryUrl,
  commitSha,
}) {
  const baseUrl = `${repositoryUrl}/blob/${commitSha}/`;
  const lines = [
    `source-root: ${snapshotDir}`,
    `compilation-database: ${compileDbPath}`,
    `output: ${outputDir}`,
    'generator: html',
    'multipage: true',
    'embedded: true',
    'use-system-stdlib: true',
    'use-system-libc: true',
    'defines:',
    "  - 'GRIDLOCK_PLUGIN_EXPORT='",
    "  - 'GRIDLOCK_CALL='",
    'input:',
    `  - ${path.join(snapshotDir, 'src')}`,
    `  - ${path.join(snapshotDir, 'include')}`,
    `  - ${path.join(snapshotDir, 'plugins')}`,
    ...(fs.existsSync(path.join(snapshotDir, 'tests')) ?
      [`  - ${path.join(snapshotDir, 'tests')}`] : []),
    ...(fs.existsSync(path.join(snapshotDir, 'testing')) ?
      [`  - ${path.join(snapshotDir, 'testing')}`] : []),
    'recursive: true',
    'file-patterns:',
    "  - '*.h'",
    "  - '*.hpp'",
    'exclude:',
    `  - ${path.join(snapshotDir, 'external')}`,
    `  - ${path.join(snapshotDir, 'tutorial')}`,
    `  - ${path.join(snapshotDir, 'examples')}`,
    'extract-all: true',
    'extract-private: false',
    'extract-private-virtual: false',
    'extract-private-bases: false',
    'extract-static: false',
    'extract-local-classes: false',
    'extract-anonymous-namespaces: false',
    'extract-empty-namespaces: false',
    'extract-implicit-specializations: false',
    'extract-implicit-base-classes: false',
    'inherit-base-members: never',
    'inherit-hidden-friends: never',
    'show-namespaces: true',
    'overloads: true',
    'sfinae: true',
    'legible-names: true',
    'auto-brief: true',
    'exclude-symbols:',
    "  - 'acss'",
    "  - 'acss::**'",
    "  - 'Q*'",
    "  - 'Qt*'",
    "  - 'std::**'",
    "  - '::qt_*'",
    "  - '**::qt_*'",
    "  - 'gridlock::**::qt_*'",
    "  - '**::QPrivateSignal'",
    "  - '**::metaObject'",
    "  - '**::staticMetaObject'",
    "  - '**::tr'",
    "  - 'gridlock::detail'",
    "  - 'gridlock::detail::**'",
    "  - 'gridlock::**::detail'",
    "  - 'gridlock::**::detail::**'",
    "  - 'gridlock::**::internal'",
    "  - 'gridlock::**::internal::**'",
    "  - 'ompd_*'",
    "  - '_ompd_*'",
    "  - 'mqs_*'",
    `base-url: ${baseUrl}`,
    'ignore-failures: true',
    'ignore-map-errors: true',
    '',
  ];
  return lines.join('\n');
}

/** Parses summary statistics and fatal errors from MrDocs output. */
export function parseMrDocsLog(output) {
  const declMatch = output.match(
      /Extracted (\d+) declarations in ([^\n]+)/);
  const regularMatch = output.match(/-\s+regular symbols:\s+(\d+)/);
  const depMatch = output.match(/-\s+dependency symbols:\s+(\d+)/);
  const pagesMatch = output.match(/Generated (\d+) pages/);
  const fatalErrors = [...output.matchAll(/^.*fatal error:.*$/gm)]
      .map((m) => m[0].trim());

  return {
    declarations: declMatch ? Number(declMatch[1]) : 0,
    extractTime: declMatch ? declMatch[2].trim() : null,
    regularSymbols: regularMatch ? Number(regularMatch[1]) : 0,
    dependencySymbols: depMatch ? Number(depMatch[1]) : 0,
    generatedPages: pagesMatch ? Number(pagesMatch[1]) : 0,
    fatalErrors: [...new Set(fatalErrors)],
  };
}

/** Runs MrDocs against the prepared configuration and returns diagnostics. */
export function runMrDocs(bin, configPath) {
  const started = performance.now();
  const result = spawnSync(bin, [`--config=${configPath}`], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const combined = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
  const stats = parseMrDocsLog(combined);
  return {
    ok: result.status === 0,
    status: result.status,
    durationMs: Math.round(performance.now() - started),
    log: combined,
    stats,
  };
}

/** Counts compound kinds from MrDocs reference.tag.xml when present. */
export function parseTagFileSummary(tagFilePath) {
  if (!fs.existsSync(tagFilePath)) {
    return {namespaces: 0, classes: 0};
  }
  const xml = fs.readFileSync(tagFilePath, 'utf8');
  let namespaces = 0;
  let classes = 0;
  for (const match of xml.matchAll(/<compound kind="([^"]+)"/g)) {
    if (match[1] === 'namespace') {
      namespaces++;
    } else if (match[1] === 'class' || match[1] === 'struct') {
      classes++;
    }
  }
  return {namespaces, classes};
}

export function clearDirectory(dir) {
  fs.rmSync(dir, {recursive: true, force: true});
  fs.mkdirSync(dir, {recursive: true});
}

export function resolveExecutable(name) {
  try {
    return execFileSync('which', [name], {encoding: 'utf8'}).trim();
  } catch {
    return null;
  }
}
