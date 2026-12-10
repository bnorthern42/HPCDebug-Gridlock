import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {docsConfig} from '../lib/docs/generated.js';
import {createOutputWriter} from '../lib/filesystem/output-writer.js';
import {createPathBoundary} from '../lib/filesystem/path-boundary.js';
import {
  fetchGitHubDiscussions,
  validateDiscussionsCache,
} from '../lib/github/discussions.js';

const REPOSITORY = 'bnorthern42/GridLock';

export function discussionsCachePath(config) {
  return path.join(config.generatedRoot, 'discussions.json');
}

function readExistingCache(config) {
  const file = createPathBoundary(config).resolveOutput(
      discussionsCachePath(config));
  if (!fs.existsSync(file)) {
    return null;
  }
  try {
    return validateDiscussionsCache(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    return null;
  }
}

export async function syncDiscussions(config, options = {}) {
  const writer = createOutputWriter(config);
  const boundary = createPathBoundary(config);
  const cacheDest = boundary.resolveOutput(discussionsCachePath(config));
  const reportDest = boundary.resolveOutput(
      path.join(config.reportRoot, 'discussions-sync.json'));

  let cache;
  let source = 'github';
  let errorMessage = null;
  let apiRequests = 0;

  try {
    const result = await fetchGitHubDiscussions({
      repository: REPOSITORY,
      fetchImpl: options.fetchImpl,
      token: options.token,
      allowlist: options.allowlist,
    });
    apiRequests = result.apiRequests;
    cache = validateDiscussionsCache({
      schemaVersion: 1,
      repository: REPOSITORY,
      syncedAt: new Date().toISOString(),
      apiRequests,
      categories: result.categories,
      selectedCategories: result.selectedCategories,
      discussions: result.discussions,
    });
    writer.writeText(cacheDest, JSON.stringify(cache, null, 2) + '\n');
  } catch (error) {
    errorMessage = error.message;
    const existing = readExistingCache(config);
    if (!existing) {
      const report = {
        repository: REPOSITORY,
        source: 'unavailable',
        syncedAt: null,
        categoriesCount: 0,
        selectedCategories: [],
        articleCount: 0,
        commentCount: 0,
        apiRequests,
        error: errorMessage,
      };
      writer.writeText(reportDest, JSON.stringify(report, null, 2) + '\n');
      if (options.requireSnapshot) {
        throw new Error(
            `No valid GitHub Discussions snapshot: ${errorMessage}`, {cause: error});
      }
      return {cache: null, report};
    }
    cache = existing;
    source = 'cache-fallback';
  }

  const commentCount = cache.discussions.reduce((n, d) => n + d.commentCount, 0);
  const report = {
    repository: REPOSITORY,
    source,
    syncedAt: cache.syncedAt,
    categoriesCount: cache.categories.length,
    categories: cache.categories.map((c) => c.name),
    selectedCategories: cache.selectedCategories,
    articleCount: cache.discussions.length,
    commentCount,
    apiRequests,
    error: errorMessage,
  };
  writer.writeText(reportDest, JSON.stringify(report, null, 2) + '\n');
  return {cache, report};
}

if (process.argv[1] && path.resolve(process.argv[1]) ===
    fileURLToPath(import.meta.url)) {
  try {
    const {report} = await syncDiscussions(docsConfig(), {
      requireSnapshot: true,
    });
    console.log(
        `Synced ${report.articleCount} discussion blog articles ` +
        `(${report.commentCount} comments/replies, ` +
        `${report.categoriesCount} categories discovered, ` +
        `selected: ${report.selectedCategories.join(', ') || 'none'}) ` +
        `[${report.source}, ${report.apiRequests} API request(s)].`);
    if (report.error) {
      console.warn(`Discussions sync warning: ${report.error}`);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
