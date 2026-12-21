import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {repositoryUrl} from '../../src/content/gridlock.js';
import {docsConfig} from '../lib/docs/generated.js';
import {createPathBoundary} from '../lib/filesystem/path-boundary.js';
import {
  buildMrDocsConfig,
  clearDirectory,
  detectMrDocs,
  parseTagFileSummary,
  runMrDocs,
} from '../lib/api/mrdocs.js';
import {prepareMesonBuild} from '../lib/api/meson.js';
import {processMrDocsOutput} from '../lib/api/process.js';
import {
  ensureQtAdvancedStylesheets,
  exportCommittedSnapshot,
} from '../lib/api/snapshot.js';
import {pruneRetainedApiVersions} from '../lib/api/retention.js';
import {writeCppSymbolsIndex} from '../lib/api/symbols-index.js';
import {
  apiIndexPath,
  apiVersionDir,
  validateGeneratedApi,
} from '../lib/api/validate.js';
import {
  generateVersionManifest,
  validateVersionFile,
} from './discover-versions.js';

const API_GENERATOR_CONFIG_HASH = crypto
    .createHash('sha256')
    .update('gridlock-mrdocs-generator-v5-public-protected')
    .digest('hex')
    .slice(0, 16);

function manifestFor(config) {
  const filename = createPathBoundary(config).resolveOutput(
      path.join(config.generatedRoot, 'versions.json'));
  return fs.existsSync(filename) ?
    validateVersionFile(config) : generateVersionManifest(config).manifest;
}

function writeApiIndex(config, versionId, entry) {
  const boundary = createPathBoundary(config);
  const indexFile = boundary.resolveOutput(apiIndexPath(config));
  fs.mkdirSync(path.dirname(indexFile), {recursive: true});
  let existing = {schemaVersion: 1, versions: {}};
  if (fs.existsSync(indexFile)) {
    try {
      existing = JSON.parse(fs.readFileSync(indexFile, 'utf8'));
    } catch {
      existing = {schemaVersion: 1, versions: {}};
    }
  }
  delete existing.versions.nightly;
  existing.versions[versionId] = entry;
  fs.writeFileSync(indexFile, JSON.stringify(existing, null, 2) + '\n', 'utf8');
}

function tryLoadCachedApi(manifestFile, expectedCommitSha) {
  if (!fs.existsSync(manifestFile)) {
    return null;
  }
  try {
    const existing = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
    if (existing.status !== 'generated' ||
        existing.commitSha !== expectedCommitSha ||
        existing.generatorConfigHash !== API_GENERATOR_CONFIG_HASH) {
      return null;
    }
    return existing;
  } catch {
    return null;
  }
}

export function generateApiForVersion(
    config, versionId = 'latest', options = {}) {
  const force = Boolean(options.force);
  const manifest = manifestFor(config);
  const targetRouteId = versionId === 'latest' ? manifest.latest : versionId;
  if (!targetRouteId) {
    throw new Error(
        'No verified latest stable release in manifest. Run pnpm releases:sync first.');
  }
  const record = manifest.versions.find((v) => v.routeId === targetRouteId);
  if (!record) {
    throw new Error(`Unknown version: ${versionId}`);
  }

  const started = performance.now();
  const boundary = createPathBoundary(config);
  const manifestFile = boundary.resolveOutput(
      path.join(apiVersionDir(config, versionId), 'manifest.json'));
  const processedDir = path.dirname(manifestFile);
  fs.mkdirSync(processedDir, {recursive: true});

  if (!force) {
    const cached = tryLoadCachedApi(manifestFile, record.commitSha);
    if (cached) {
      const summary = {
        versionId,
        releaseTag: record.tag,
        commitSha: record.commitSha,
        status: 'generated',
        cached: true,
        mrdocsVersion: cached.mrdocsVersion,
        durationMs: 0,
        outputBytes: cached.outputBytes,
        stats: cached.stats,
        generatedAt: cached.generatedAt,
      };
      writeApiIndex(config, versionId, summary);
      pruneRetainedApiVersions(config, manifest);
      if (versionId === 'latest') {
        writeCppSymbolsIndex(config);
      }
      return summary;
    }
  }

  const mrdocsInfo = detectMrDocs();
  if (!mrdocsInfo) {
    const failure = {
      schemaVersion: 1,
      versionId,
      releaseTag: record.tag,
      commitSha: record.commitSha,
      status: 'unavailable',
      error: 'MrDocs executable was not found on PATH or MRDOCS_BIN.',
      generatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(
        path.join(processedDir, 'manifest.json'),
        JSON.stringify(failure, null, 2) + '\n',
        'utf8',
    );
    writeApiIndex(config, versionId, failure);
    return failure;
  }

  const snapshotDir = exportCommittedSnapshot(config, record.commitSha);
  const acssInstallDir = ensureQtAdvancedStylesheets(config, snapshotDir);
  const meson = prepareMesonBuild(
      config, record.commitSha, snapshotDir, acssInstallDir);

  const mrdocsWorkDir = path.join(meson.buildDir, 'mrdocs-run');
  const mrdocsOutDir = path.join(mrdocsWorkDir, 'out');
  clearDirectory(mrdocsOutDir);

  const configPath = path.join(mrdocsWorkDir, 'mrdocs.yml');
  fs.writeFileSync(configPath, buildMrDocsConfig({
    snapshotDir,
    compileDbPath: meson.filteredDbPath,
    outputDir: mrdocsOutDir,
    repositoryUrl,
    commitSha: record.commitSha,
  }), 'utf8');

  const run = runMrDocs(mrdocsInfo.bin, configPath);
  const logFile = boundary.resolveOutput(
      path.join(config.reportRoot, `mrdocs-${versionId}.log`));
  fs.mkdirSync(path.dirname(logFile), {recursive: true});
  fs.writeFileSync(logFile, run.log, 'utf8');

  if (!run.ok) {
    const failure = {
      schemaVersion: 1,
      versionId,
      releaseTag: record.tag,
      commitSha: record.commitSha,
      status: 'failed',
      mrdocsVersion: mrdocsInfo.versionOutput,
      error: `MrDocs exited with status ${run.status}.`,
      stats: run.stats,
      generatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(
        path.join(processedDir, 'manifest.json'),
        JSON.stringify(failure, null, 2) + '\n',
        'utf8',
    );
    writeApiIndex(config, versionId, failure);
    return failure;
  }

  const tagSummary = parseTagFileSummary(
      path.join(mrdocsOutDir, 'reference.tag.xml'));
  const apiManifest = processMrDocsOutput({
    mrdocsOutDir,
    processedDir,
    versionId,
    commitSha: record.commitSha,
    stats: {
      ...run.stats,
      compileDbTotal: meson.totalEntries,
      compileDbFirstParty: meson.firstPartyEntries,
    },
    tagSummary,
    durationMs: Math.round(performance.now() - started),
  });
  apiManifest.releaseTag = record.tag;
  apiManifest.mrdocsVersion = mrdocsInfo.versionOutput;
  apiManifest.generatorConfigHash = API_GENERATOR_CONFIG_HASH;
  fs.writeFileSync(
      path.join(processedDir, 'manifest.json'),
      JSON.stringify(apiManifest, null, 2) + '\n',
      'utf8',
  );

  const summary = {
    versionId,
    releaseTag: record.tag,
    commitSha: record.commitSha,
    status: 'generated',
    mrdocsVersion: mrdocsInfo.versionOutput,
    durationMs: apiManifest.durationMs,
    outputBytes: apiManifest.outputBytes,
    stats: apiManifest.stats,
    generatedAt: apiManifest.generatedAt,
  };
  writeApiIndex(config, versionId, summary);
  pruneRetainedApiVersions(config, manifest);
  if (versionId === 'latest') {
    writeCppSymbolsIndex(config);
  }
  return summary;
}

function main(args) {
  const command = args[0];
  const force = args.includes('--force');
  const config = docsConfig();
  if (command === 'generate') {
    const versionArg = args.find((a) => a.startsWith('--version='));
    const versionId = versionArg ?
      versionArg.slice('--version='.length) : 'latest';
    const result = generateApiForVersion(config, versionId, {force});
    if (result.status !== 'generated') {
      console.error(
          `API generation ${result.status} for ${versionId}: ${result.error}`);
      process.exitCode = 1;
      return;
    }
    const cacheNote = result.cached ? ' (cached)' : '';
    console.log(
        `Generated ${result.stats.pagesWritten} API pages ` +
        `(${result.stats.regularSymbols} regular symbols, ` +
        `${result.stats.namespaces} namespaces, ` +
        `${result.stats.classes} classes/structs) for ` +
        `${result.releaseTag} (${versionId})${cacheNote} ` +
        `in ${result.durationMs} ms (${result.outputBytes} bytes).`);
  } else if (command === 'validate') {
    const requireLatest = args.includes('--require-latest');
    const {totalPages, totalBytes} = validateGeneratedApi(
        config, {requireLatest});
    console.log(`Validated ${totalPages} API pages (${totalBytes} bytes).`);
  } else {
    throw new Error(
        'Use api.js generate [--version=<id>] [--force] or ' +
        'validate [--require-latest].');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) ===
    fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
