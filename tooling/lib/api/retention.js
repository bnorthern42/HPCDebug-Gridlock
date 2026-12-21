import fs from 'node:fs';
import path from 'node:path';

import {createPathBoundary} from '../filesystem/path-boundary.js';
import {apiIndexPath, apiVersionDir} from './validate.js';

/** Rolling retention cap for versioned MrDocs C++ API references. */
export const MAX_RETAINED_API_VERSIONS = 2;

function minorKey(entry) {
  const raw = String(entry?.version || entry?.tag || entry?.id || entry?.routeId || '')
      .replace(/^v/i, '');
  const match = raw.match(/^(\d+\.\d+)/);
  return match ? match[1] : raw;
}

function entryId(entry) {
  return entry?.routeId ?? entry?.id ?? null;
}

/**
 * Selects up to `limit` (default 2) stable version IDs to retain for docs/cpp:
 * the latest release plus the most recent release from the immediately
 * preceding minor line(s).
 */
export function selectRetainedApiVersions(
    versions = [],
    latestId = null,
    limit = MAX_RETAINED_API_VERSIONS,
) {
  if (!Array.isArray(versions) || versions.length === 0 || limit <= 0) {
    return [];
  }

  // Normalize to newest-first order regardless of whether the caller passed
  // versions.json (oldest-first) or documentation-versions.json (newest-first).
  const firstIdx = versions.findIndex((v) => entryId(v) === latestId);
  const ordered = firstIdx > versions.length / 2 ?
    [...versions].reverse() : [...versions];

  const retained = [];
  const seenMinors = new Set();

  if (latestId) {
    const latest = ordered.find((v) => entryId(v) === latestId);
    if (latest) {
      retained.push(latestId);
      seenMinors.add(minorKey(latest));
    }
  }

  for (const entry of ordered) {
    if (retained.length >= limit) {
      break;
    }
    const id = entryId(entry);
    if (!id || retained.includes(id) || entry.channel === 'prerelease') {
      continue;
    }
    const minor = minorKey(entry);
    if (seenMinors.has(minor)) {
      continue;
    }
    retained.push(id);
    seenMinors.add(minor);
  }

  return retained;
}

/** Returns whether a docs/cpp version ID falls within the rolling retention cap. */
export function isRetainedApiVersion(
    versionId,
    versions = [],
    latestId = null,
    limit = MAX_RETAINED_API_VERSIONS,
) {
  if (versionId === 'latest') {
    return true;
  }
  return selectRetainedApiVersions(versions, latestId, limit)
      .includes(versionId);
}

/**
 * Removes generated MrDocs API directories and index entries outside the
 * rolling 2-version retention window (`latest` + retained release IDs).
 */
export function pruneRetainedApiVersions(
    config,
    manifest,
    limit = MAX_RETAINED_API_VERSIONS,
) {
  const boundary = createPathBoundary(config);
  const indexFile = boundary.resolveOutput(apiIndexPath(config));
  const apiRoot = path.dirname(indexFile);
  const retainedIds = selectRetainedApiVersions(
      manifest?.versions ?? [], manifest?.latest ?? null, limit);
  const allowed = new Set(['latest', ...retainedIds]);
  const pruned = [];

  if (fs.existsSync(apiRoot)) {
    for (const entry of fs.readdirSync(apiRoot, {withFileTypes: true})) {
      if (entry.isDirectory() && !allowed.has(entry.name)) {
        const dir = boundary.resolveDirectory(apiVersionDir(config, entry.name));
        fs.rmSync(dir, {recursive: true, force: true});
        pruned.push(entry.name);
      }
    }
  }

  if (fs.existsSync(indexFile)) {
    try {
      const index = JSON.parse(fs.readFileSync(indexFile, 'utf8'));
      let changed = false;
      for (const key of Object.keys(index.versions || {})) {
        if (!allowed.has(key)) {
          delete index.versions[key];
          if (!pruned.includes(key)) {
            pruned.push(key);
          }
          changed = true;
        }
      }
      if (changed) {
        fs.writeFileSync(indexFile, JSON.stringify(index, null, 2) + '\n', 'utf8');
      }
    } catch {
      // Corrupt index is handled by validateGeneratedApi.
    }
  }

  return {retained: retainedIds, pruned};
}
