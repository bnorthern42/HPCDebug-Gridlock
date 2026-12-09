import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {docsConfig} from '../lib/docs/generated.js';
import {syncDiscussions} from './discussions.js';
import {syncIssues} from './issues.js';
import {syncReleases} from './releases.js';

export async function syncAllGitHub(config, options = {}) {
  const releases = await syncReleases(config, options);
  const issues = await syncIssues(config, options);
  const discussions = await syncDiscussions(config, options);
  return {releases, issues, discussions};
}

if (process.argv[1] && path.resolve(process.argv[1]) ===
    fileURLToPath(import.meta.url)) {
  try {
    const config = docsConfig();
    const {releases, issues, discussions} = await syncAllGitHub(config);
    console.log(
        `Releases: ${releases.report.releasesCount} (${releases.report.source}, ` +
        `latest: ${releases.report.latest ?? 'none'}).`);
    console.log(
        `Issues: ${issues.report.issueCount} (${issues.report.openCount} open, ` +
        `${issues.report.closedCount} closed, ${issues.report.commentCount} comments, ` +
        `${issues.report.source}).`);
    console.log(
        `Discussions: ${discussions.report.articleCount} articles ` +
        `(${discussions.report.commentCount} comments/replies, ${discussions.report.source}).`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
