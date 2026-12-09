import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {docsConfig} from '../lib/docs/generated.js';
import {createOutputWriter} from '../lib/filesystem/output-writer.js';
import {createPathBoundary} from '../lib/filesystem/path-boundary.js';
import {
  fetchGitHubIssues,
  validateIssuesCache,
} from '../lib/github/issues.js';

const REPOSITORY = 'bnorthern42/GridLock';

export function issuesCachePath(config) {
  return path.join(config.generatedRoot, 'issues.json');
}

function readExistingCache(config) {
  const file = createPathBoundary(config).resolveOutput(issuesCachePath(config));
  if (!fs.existsSync(file)) {
    return null;
  }
  try {
    return validateIssuesCache(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    return null;
  }
}

export async function syncIssues(config, options = {}) {
  const writer = createOutputWriter(config);
  const boundary = createPathBoundary(config);
  const cacheDest = boundary.resolveOutput(issuesCachePath(config));
  const reportDest = boundary.resolveOutput(
      path.join(config.reportRoot, 'issues-sync.json'));

  let cache;
  let source = 'github';
  let errorMessage = null;
  let apiRequests = 0;

  try {
    const result = await fetchGitHubIssues({
      repository: REPOSITORY,
      fetchImpl: options.fetchImpl,
      token: options.token,
    });
    apiRequests = result.apiRequests;
    cache = validateIssuesCache({
      schemaVersion: 1,
      repository: REPOSITORY,
      syncedAt: new Date().toISOString(),
      apiRequests,
      issues: result.issues,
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
        issueCount: 0,
        openCount: 0,
        closedCount: 0,
        commentCount: 0,
        apiRequests,
        error: errorMessage,
      };
      writer.writeText(reportDest, JSON.stringify(report, null, 2) + '\n');
      return {cache: null, report};
    }
    cache = existing;
    source = 'cache-fallback';
  }

  const openCount = cache.issues.filter((i) => i.state === 'open').length;
  const closedCount = cache.issues.length - openCount;
  const commentCount = cache.issues.reduce((n, i) => n + i.commentCount, 0);
  const report = {
    repository: REPOSITORY,
    source,
    syncedAt: cache.syncedAt,
    issueCount: cache.issues.length,
    openCount,
    closedCount,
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
    const {report} = await syncIssues(docsConfig());
    console.log(
        `Synced ${report.issueCount} GitHub issues (${report.openCount} open, ` +
        `${report.closedCount} closed, ${report.commentCount} comments) ` +
        `[${report.source}, ${report.apiRequests} API request(s)].`);
    if (report.error) {
      console.warn(`Issues sync warning: ${report.error}`);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
