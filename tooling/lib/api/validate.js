import fs from 'node:fs';
import path from 'node:path';

import {createPathBoundary} from '../filesystem/path-boundary.js';

export function apiIndexPath(config) {
  return path.join(config.generatedRoot, 'api', 'index.json');
}

export function apiVersionDir(config, versionId) {
  return path.join(config.generatedRoot, 'api', versionId);
}

/** Validates generated API manifests and verifies all route HTML files exist. */
export function validateGeneratedApi(config, options = {}) {
  const requireLatest = Boolean(options.requireLatest);
  const boundary = createPathBoundary(config);
  const indexFile = boundary.resolveOutput(apiIndexPath(config));
  if (!fs.existsSync(indexFile)) {
    throw new Error('Generated API index is missing. Run pnpm api:generate first.');
  }
  const index = JSON.parse(fs.readFileSync(indexFile, 'utf8'));
  if (index.schemaVersion !== 1 || !index.versions ||
      typeof index.versions !== 'object') {
    throw new Error('Invalid generated API index schema.');
  }

  if (requireLatest) {
    const latestEntry = index.versions.latest;
    if (!latestEntry || latestEntry.status !== 'generated') {
      throw new Error(
          'Latest C++ Source Reference is missing or failed to generate.');
    }
    const versionsFile = boundary.resolveOutput(
        path.join(config.generatedRoot, 'versions.json'));
    if (fs.existsSync(versionsFile)) {
      const versionsManifest = JSON.parse(
          fs.readFileSync(versionsFile, 'utf8'));
      const latestRecord = (versionsManifest.versions || []).find(
          (v) => v.routeId === versionsManifest.latest);
      if (latestRecord && latestEntry.commitSha !== latestRecord.commitSha) {
        throw new Error(
            `C++ Source Reference commit (${latestEntry.commitSha}) does not ` +
            `match latest Markdown release commit (${latestRecord.commitSha}).`,
        );
      }
    }
  }

  let totalPages = 0;
  let totalBytes = 0;
  for (const [versionId, summary] of Object.entries(index.versions)) {
    if (summary.status !== 'generated') {
      continue;
    }
    const manifestFile = boundary.resolveOutput(
        path.join(apiVersionDir(config, versionId), 'manifest.json'));
    const versionDir = path.dirname(manifestFile);
    if (!fs.existsSync(manifestFile)) {
      throw new Error(`Missing API manifest for ${versionId}.`);
    }
    const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
    if (manifest.status !== 'generated' || !Array.isArray(manifest.routes) ||
        manifest.routes.length === 0) {
      throw new Error(`Invalid API manifest for ${versionId}.`);
    }
    const pagesDir = path.join(versionDir, 'pages');
    for (const entry of manifest.routes) {
      const pageFile = path.join(pagesDir, entry.file);
      if (!fs.existsSync(pageFile)) {
        throw new Error(`Missing API HTML page ${entry.file} for ${versionId}.`);
      }
      totalPages++;
    }
    totalBytes += manifest.outputBytes ?? 0;
  }

  if (requireLatest && totalPages === 0) {
    throw new Error('No generated C++ Source Reference pages were found.');
  }

  return {index, totalPages, totalBytes};
}
