import fs from 'node:fs';
import path from 'node:path';

const RELEASES_FILE = path.resolve(
    process.cwd(), '.work/generated/releases.json');

/** Reads the synced GitHub Releases cache without failing when absent. */
export function loadReleasesCache() {
  if (!fs.existsSync(RELEASES_FILE)) {
    return {
      schemaVersion: 1,
      repository: 'bnorthern42/GridLock',
      syncedAt: null,
      releases: [],
    };
  }
  try {
    return JSON.parse(fs.readFileSync(RELEASES_FILE, 'utf8'));
  } catch {
    return {
      schemaVersion: 1,
      repository: 'bnorthern42/GridLock',
      syncedAt: null,
      releases: [],
    };
  }
}
