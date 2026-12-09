import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {createProjectConfig} from '../../config/project.js';
import {createOutputWriter} from '../lib/filesystem/output-writer.js';
import {createPathBoundary} from '../lib/filesystem/path-boundary.js';
import {GitError} from '../lib/git/errors.js';
import {decodeUtf8} from '../lib/git/git-input.js';
import {createRepositoryReader} from '../lib/git/repository-reader.js';
import {validateManifest} from '../lib/versions/manifest-validation.js';
import {
  buildVersionManifest,
  serializeManifest,
} from '../lib/versions/version-manifest.js';

const MANIFEST_BYTES_LIMIT = 16 * 1024 * 1024;

export function generateVersionManifest(overrides, {outputPath} = {}) {
  const started = performance.now();
  const config = createProjectConfig(overrides);
  const writer = createOutputWriter(config);
  const boundary = createPathBoundary(config);
  const destination = boundary.resolveOutput(
      outputPath ?? path.join(config.generatedRoot, 'versions.json'));
  const reportPath = boundary.resolveOutput(
      path.join(config.reportRoot, 'version-discovery.json'));
  if (destination === reportPath) {
    throw new GitError('INVALID_MANIFEST',
        'Keep manifest and report paths distinct.');
  }

  let result;
  try {
    const reader = createRepositoryReader(config);
    result = buildVersionManifest(reader, config.initialBranch, config.product);
  } catch (error) {
    if (error.code === 'VERSION_COLLISION') {
      writer.writeText(reportPath, JSON.stringify({
        ...error.report, status: 'failed', errorCode: error.code,
        durationMs: Math.round(performance.now() - started),
      }, null, 2) + '\n');
    }
    throw error;
  }
  const bytes = serializeManifest(result.manifest);
  if (Buffer.byteLength(bytes) > MANIFEST_BYTES_LIMIT) {
    throw new GitError('INVALID_MANIFEST',
        'The manifest exceeds its size limit.');
  }
  const report = {
    ...result.report,
    status: 'validated',
    durationMs: Math.round(performance.now() - started),
    output: path.relative(config.projectRoot, destination),
  };
  writer.writeText(reportPath, JSON.stringify(report, null, 2) + '\n');
  writer.writeText(destination, bytes);
  return {manifest: result.manifest, report};
}

/** Validates a generated manifest without launching Git. */
export function validateVersionFile(overrides) {
  const config = createProjectConfig(overrides);
  const input = createPathBoundary(config).resolveOutput(
      path.join(config.generatedRoot, 'versions.json'));
  let manifest;
  try {
    const fd = fs.openSync(input, fs.constants.O_RDONLY |
        (fs.constants.O_NOFOLLOW ?? 0) | (fs.constants.O_NONBLOCK ?? 0));
    try {
      const stat = fs.fstatSync(fd);
      if (!stat.isFile() || stat.size > MANIFEST_BYTES_LIMIT) {
        throw new Error('Invalid manifest file.');
      }
      const bytes = Buffer.alloc(stat.size + 1);
      let length = 0;
      while (length < bytes.length) {
        const remaining = bytes.length - length;
        const read = fs.readSync(fd, bytes, length, remaining, null);
        if (!read) {
          break;
        }
        length += read;
      }
      if (length !== stat.size) {
        throw new Error('The manifest size changed while reading.');
      }
      manifest = JSON.parse(decodeUtf8(bytes.subarray(0, length),
          'INVALID_MANIFEST', 'Manifest must be strict UTF-8.'));
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    throw new GitError('INVALID_MANIFEST',
        'Cannot read the generated manifest. Run versions:discover first.');
  }
  return validateManifest(manifest);
}

function main(args) {
  try {
    if (args.length === 0) {
      const {report} = generateVersionManifest();
      console.log(`Local tags: ${report.totalTags}; ` +
          `stable: ${report.stableCandidates}; ` +
          `prerelease: ${report.prereleaseCandidates}; ` +
          `non-version: ${report.nonVersionTags.length}; ` +
          `invalid: ${report.invalidVersionTags.length}; ` +
          `conflicts: ${report.conflicts.length}.`);
      console.log(`With docs Markdown: ${report.revisionsWithMarkdown}; ` +
          `without: ${report.revisionsWithoutMarkdown}.`);
      console.log(`Nightly: ${report.nightlyCommit}.`);
      console.log(`Releases: ${report.releaseVerification}; ` +
          `latest: ${report.latest ?? 'unresolved'}. ` +
          `Manifest: ${report.output} (${report.durationMs} ms).`);
    } else if (args.length === 1 && args[0] === '--validate') {
      const manifest = validateVersionFile();
      console.log(`Valid schema ${manifest.schemaVersion}; ` +
          `${manifest.versions.length} local candidates.`);
    } else {
      throw new GitError('INVALID_ARGUMENTS',
          'Run versions:discover or versions:validate.');
    }
  } catch (error) {
    console.error(error instanceof GitError ?
      `${error.code}: ${error.message}` :
      'Check the configured source and managed output directories.');
    if (error.code === 'VERSION_COLLISION') {
      console.error(`Conflicting routes: ${error.conflicts.map(({routeId}) =>
        routeId).join(', ')}. See the managed discovery report.`);
    }
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) ===
    fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
