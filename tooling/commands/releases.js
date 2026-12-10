import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {createOutputWriter} from '../lib/filesystem/output-writer.js';
import {createPathBoundary} from '../lib/filesystem/path-boundary.js';
import {docsConfig} from '../lib/docs/generated.js';
import {fetchGitHubReleases} from '../lib/releases/github-releases.js';
import {
  matchReleasesWithManifest,
  validateReleasesCache,
} from '../lib/releases/release-cache.js';
import {serializeManifest} from '../lib/versions/version-manifest.js';
import {
  generateVersionManifest,
  validateVersionFile,
} from './discover-versions.js';

const REPOSITORY = 'bnorthern42/GridLock';

export function releasesCachePath(config) {
  return path.join(config.generatedRoot, 'releases.json');
}

function readExistingCache(config) {
  const boundary = createPathBoundary(config);
  const file = boundary.resolveOutput(releasesCachePath(config));
  if (!fs.existsSync(file)) {
    return null;
  }
  try {
    return validateReleasesCache(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    return null;
  }
}

function manifestFor(config) {
  const filename = createPathBoundary(config).resolveOutput(
      path.join(config.generatedRoot, 'versions.json'));
  return fs.existsSync(filename) ?
    validateVersionFile(config) : generateVersionManifest(config).manifest;
}

export async function syncReleases(config, options = {}) {
  const writer = createOutputWriter(config);
  const boundary = createPathBoundary(config);
  const cacheDest = boundary.resolveOutput(releasesCachePath(config));
  const reportDest = boundary.resolveOutput(
      path.join(config.reportRoot, 'releases-sync.json'));

  let cache;
  let source = 'github';
  let errorMessage = null;

  try {
    const {releases, pagesFetched} = await fetchGitHubReleases({
      repository: REPOSITORY,
      fetchImpl: options.fetchImpl,
      token: options.token,
    });
    if (options.requireFresh && releases.length === 0) {
      throw new Error('GitHub returned no published releases.');
    }
    cache = validateReleasesCache({
      schemaVersion: 1,
      repository: REPOSITORY,
      syncedAt: new Date().toISOString(),
      pagesFetched,
      releases,
    });
    writer.writeText(cacheDest, JSON.stringify(cache, null, 2) + '\n');
  } catch (error) {
    errorMessage = error.message;
    if (options.requireFresh) {
      throw error;
    }
    const existing = readExistingCache(config);
    if (!existing) {
      throw error;
    }
    cache = existing;
    source = 'cache-fallback';
  }

  const manifest = manifestFor(config);
  const updatedManifest = matchReleasesWithManifest(manifest, cache.releases);
  const versionsDest = boundary.resolveOutput(
      path.join(config.generatedRoot, 'versions.json'));
  writer.writeText(versionsDest, serializeManifest(updatedManifest));

  const verifiedCount = updatedManifest.versions.filter(
      (v) => v.releaseVerification.status === 'verified').length;
  const report = {
    repository: REPOSITORY,
    source,
    syncedAt: cache.syncedAt,
    releasesCount: cache.releases.length,
    verifiedManifestTags: verifiedCount,
    latest: updatedManifest.latest,
    error: errorMessage,
  };
  writer.writeText(reportDest, JSON.stringify(report, null, 2) + '\n');
  return {cache, manifest: updatedManifest, report};
}

if (process.argv[1] && path.resolve(process.argv[1]) ===
    fileURLToPath(import.meta.url)) {
  try {
    const {report} = await syncReleases(docsConfig(), {
      requireFresh: process.argv.includes('--require-fresh'),
    });
    if (report.source === 'cache-fallback') {
      console.warn(`GitHub Releases unavailable: ${report.error}`);
    }
    console.log(
        `Synced ${report.releasesCount} GitHub releases (${report.source}); ` +
        `${report.verifiedManifestTags} matched local tags; ` +
        `latest stable: ${report.latest ?? 'none'}.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
