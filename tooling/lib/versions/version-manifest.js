import {GitError} from '../git/errors.js';
import {inventoryDocumentation} from './documentation-inventory.js';
import {validateManifest} from './manifest-validation.js';
import {discoverVersionTags} from './version-discovery.js';
import {selectLatest} from './version-selection.js';

/** Builds the public manifest and local discovery statistics. */
export function buildVersionManifest(reader, branch, project = 'GridLock') {
  const pinnedNightly = reader.resolveBranch(branch);
  const {candidates, report} = discoverVersionTags(reader);
  if (report.conflicts.length) {
    throw new GitError('VERSION_COLLISION',
        'Local version tags collide after route normalization.',
        {conflicts: report.conflicts, report});
  }

  const inventories = new Map();
  function sourceRecord(revision) {
    if (!inventories.has(revision.commitSha)) {
      inventories.set(
          revision.commitSha, inventoryDocumentation(reader, revision));
    }
    return {
      sourceRef: revision.sourceRef,
      commitSha: revision.commitSha,
      documentation: inventories.get(revision.commitSha),
      apiReference: {status: 'not-generated'},
      publication: {status: 'not-published'},
    };
  }

  const nightly = {
    channel: 'development',
    ...sourceRecord(pinnedNightly),
  };
  const versions = candidates.map(({record, ...info}) => ({
    ...info,
    ...sourceRecord(reader.resolveListedTag(record)),
    releaseVerification: {status: 'unverified'},
  }));
  const manifest = validateManifest({
    schemaVersion: 1,
    project,
    nightly,
    latest: selectLatest(versions),
    versions,
  });
  const withMarkdown = (record) => record.documentation.markdownFileCount > 0;
  const releaseWithMarkdown = versions.filter(withMarkdown).length;
  const distinctWithMarkdown = [...inventories.values()]
      .filter((inventory) => inventory.markdownFileCount > 0).length;
  return {
    manifest,
    report: {
      ...report,
      nightlyCommit: nightly.commitSha,
      nightlyDocumentation: nightly.documentation,
      releaseCandidatesWithMarkdown: releaseWithMarkdown,
      releaseCandidatesWithoutMarkdown: versions.length - releaseWithMarkdown,
      revisionsWithMarkdown: distinctWithMarkdown,
      revisionsWithoutMarkdown: inventories.size - distinctWithMarkdown,
      releaseVerification: 'unverified',
      latest: manifest.latest,
    },
  };
}

/** Validates and emits canonical key order, two spaces, and one trailing LF. */
export function serializeManifest(manifest) {
  validateManifest(manifest);
  return JSON.stringify(manifest, (_key, value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return value;
    }
    return Object.fromEntries(Object.keys(value).sort().map((key) =>
      [key, value[key]]));
  }, 2) + '\n';
}
