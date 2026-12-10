import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {docsConfig} from '../lib/docs/generated.js';
import {createOutputWriter} from '../lib/filesystem/output-writer.js';
import {createPathBoundary} from '../lib/filesystem/path-boundary.js';

const repository = 'bnorthern42/GridLock';
const sourcePath = 'docs/ROADMAP.md';
const objectId = /^[a-f\d]{40}$/;

export function readRoadmapSnapshot(filename) {
  try {
    const snapshot = JSON.parse(fs.readFileSync(filename, 'utf8'));
    if (snapshot.schemaVersion === 1 && objectId.test(snapshot.commit) &&
        typeof snapshot.markdown === 'string' && snapshot.markdown.trim() &&
        Number.isFinite(Date.parse(snapshot.syncedAt))) {
      return snapshot;
    }
  } catch {
    // A missing or invalid snapshot cannot provide a fallback.
  }
  return null;
}

/** Fetches the latest change to the roadmap, independently of release tags. */
export async function syncRoadmap(config, {
  fetchImpl = globalThis.fetch,
  token = process.env.GRIDLOCK_READ_TOKEN || process.env.GITHUB_TOKEN ||
    process.env.GH_TOKEN || '',
} = {}) {
  const destination = createPathBoundary(config).resolveOutput(
      path.join(config.generatedRoot, 'roadmap.json'));
  const base = `https://api.github.com/repos/${repository}`;
  const headers = {
    'Accept': 'application/vnd.github+json',
    'Cache-Control': 'no-cache',
    'User-Agent': 'HPCDebug-GridLock-Sync',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  async function get(resource) {
    const response = await fetchImpl(base + resource, {headers});
    if (!response.ok) {
      throw new Error(`GitHub roadmap request returned HTTP ${response.status}.`);
    }
    return response.json();
  }

  try {
    const commits = await get(
        `/commits?path=${encodeURIComponent(sourcePath)}&per_page=1`);
    const commit = commits[0]?.sha;
    if (typeof commit !== 'string' || !objectId.test(commit)) {
      throw new Error('GitHub did not return a valid roadmap commit.');
    }
    const content = await get(`/contents/${sourcePath}?ref=${commit}`);
    if (content.type !== 'file' || content.encoding !== 'base64' ||
        typeof content.content !== 'string') {
      throw new Error('GitHub did not return a readable roadmap file.');
    }
    const markdown = Buffer.from(content.content, 'base64').toString('utf8');
    if (!markdown.trim()) {
      throw new Error('GitHub returned an empty roadmap.');
    }
    const snapshot = {
      schemaVersion: 1,
      commit,
      syncedAt: new Date().toISOString(),
      markdown,
    };
    createOutputWriter(config).writeText(
        destination, JSON.stringify(snapshot) + '\n');
    return {snapshot, source: 'github'};
  } catch (error) {
    const snapshot = readRoadmapSnapshot(destination);
    return {
      snapshot,
      source: snapshot ? 'cache-fallback' : 'unavailable',
      error: error.message,
    };
  }
}

export function logRoadmapSync({snapshot, source, error}) {
  console.log(`Roadmap: ${source}${snapshot ?
    `, ${snapshot.commit.slice(0, 12)} at ${snapshot.syncedAt}` : ''}.`);
  if (error) {
    console.warn(`Roadmap sync warning: ${error}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) ===
    fileURLToPath(import.meta.url)) {
  logRoadmapSync(await syncRoadmap(docsConfig()));
}
