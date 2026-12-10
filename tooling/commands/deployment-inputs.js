import fs from 'node:fs';

import {roadmapSnapshotPath, roadmapStatePath} from '../../config/roadmap.js';
import {contentHash} from '../lib/roadmap/workbook.js';

function read(filename) {
  if (!fs.existsSync(filename)) {return null;}
  return JSON.parse(fs.readFileSync(filename, 'utf8'));
}

const releases = read('.work/generated/releases.json');
const issues = read('.work/generated/issues.json');
const discussions = read('.work/generated/discussions.json');
const hash = contentHash({
  commit: process.env.GITHUB_SHA,
  roadmap: read(roadmapSnapshotPath).hash,
  roadmapState: read(roadmapStatePath),
  releases: releases?.releases,
  versions: read('.work/generated/versions.json')?.versions,
  issues: issues?.issues,
  discussions: discussions?.discussions,
  discussionCategories: discussions?.selectedCategories,
});

let publish = true;
if (process.env.GITHUB_EVENT_NAME === 'schedule') {
  try {
    const response = await fetch(
        `https://hpcdebug.com/roadmap/deployment.json?run=${process.env.GITHUB_RUN_ID}`,
        {signal: AbortSignal.timeout(10_000), headers: {'Cache-Control': 'no-cache'}});
    if (response.ok) {publish = (await response.json()).hash !== hash;}
  } catch (error) {
    console.warn(`Could not compare deployment inputs: ${error.message}`);
  }
}
console.log(publish ? 'Publishing synchronized site inputs.' : 'Production content is current.');
fs.appendFileSync(process.env.GITHUB_OUTPUT, `publish=${publish}\nhash=${hash}\n`);
