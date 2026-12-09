import {compareVersionEntries} from './version-ordering.js';
import {parseVersionTag} from './version-parser.js';

/** Classifies a snapshot of local tags and reports every route collision. */
export function discoverVersionTags(reader) {
  const candidates = [];
  const owners = new Map();
  const tags = reader.listTags();
  const report = {
    totalTags: tags.length,
    stableCandidates: 0,
    prereleaseCandidates: 0,
    nonVersionTags: [],
    invalidVersionTags: [],
    conflicts: [],
  };
  for (const record of tags) {
    const parsed = parseVersionTag(record.tag);
    if (parsed.channel === 'non-version') {
      report.nonVersionTags.push(record.tag);
    } else if (parsed.channel === 'invalid-version') {
      report.invalidVersionTags.push(record.tag);
    } else {
      candidates.push({...parsed, record});
      const key = parsed.channel === 'stable' ?
        'stableCandidates' : 'prereleaseCandidates';
      report[key]++;
      if (!owners.has(parsed.routeId)) {
        owners.set(parsed.routeId, []);
      }
      owners.get(parsed.routeId).push(record.tag);
    }
  }
  report.nonVersionTags.sort();
  report.invalidVersionTags.sort();
  for (const routeId of [...owners.keys()].sort()) {
    const names = owners.get(routeId);
    if (names.length > 1) {
      report.conflicts.push({routeId, tags: names.sort()});
    }
  }

  return {candidates: candidates.sort(compareVersionEntries), report};
}
