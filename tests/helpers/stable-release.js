import fs from 'node:fs';

import {validateManifest} from '../../tooling/lib/versions/manifest-validation.js';

const manifest = JSON.parse(fs.readFileSync('.work/generated/versions.json', 'utf8'));
export const latestTag = validateManifest(manifest).latest;
if (!latestTag) {
  throw new Error('Browser tests require a verified stable GridLock release.');
}
