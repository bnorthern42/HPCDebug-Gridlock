import {GitError} from '../git/errors.js';
import {isObjectId, isRefName} from '../git/git-input.js';
import {compareVersionEntries} from './version-ordering.js';
import {parseVersionTag} from './version-parser.js';
import {selectLatest} from './version-selection.js';

function requireField(condition, field) {
  if (!condition) {
    throw new GitError('INVALID_MANIFEST',
        `Invalid version manifest ${field}.`);
  }
}

function shape(value, keys, field) {
  requireField(value && typeof value === 'object' && !Array.isArray(value) &&
      Object.keys(value).length === keys.length &&
      keys.every((key) => Object.hasOwn(value, key)), field);
}

function status(record, choices, field) {
  shape(record, ['status'], field);
  requireField(choices.includes(record.status), field);
}

function documentation(record) {
  shape(record, ['docsDirectoryExists', 'available', 'markdownFileCount',
    'nonemptyMarkdownFileCount', 'rootReadmeAvailable'],
  'documentation fields');
  const {docsDirectoryExists, available, markdownFileCount,
    nonemptyMarkdownFileCount, rootReadmeAvailable} = record;
  requireField(typeof docsDirectoryExists === 'boolean' &&
      typeof available === 'boolean' &&
      typeof rootReadmeAvailable === 'boolean' &&
      Number.isSafeInteger(markdownFileCount) && markdownFileCount >= 0 &&
      Number.isSafeInteger(nonemptyMarkdownFileCount) &&
      nonemptyMarkdownFileCount >= 0 &&
      nonemptyMarkdownFileCount <= markdownFileCount &&
      (docsDirectoryExists || markdownFileCount === 0) &&
      available === (nonemptyMarkdownFileCount > 0), 'documentation counts');
}

function sourceRecord(record, oidLength) {
  requireField(isObjectId(record.commitSha, oidLength), 'commit identity');
  documentation(record.documentation);
  status(record.apiReference, ['not-generated', 'generated'], 'API status');
  status(record.publication, ['not-published', 'published'],
      'publication status');
  requireField(record.publication.status !== 'published' ||
      record.documentation.available, 'published documentation availability');
}

/** Validates schema 1, including exact public fields and derived invariants. */
export function validateManifest(manifest) {
  shape(manifest, ['schemaVersion', 'project', 'nightly', 'latest', 'versions'],
      'root fields');
  requireField(manifest.schemaVersion === 1 &&
      manifest.project === 'GridLock' &&
      Array.isArray(manifest.versions), 'schema, project or versions');
  const nightly = manifest.nightly;
  shape(nightly, ['sourceRef', 'commitSha', 'channel', 'documentation',
    'apiReference', 'publication'], 'nightly fields');
  requireField(nightly.channel === 'development' &&
      isRefName(nightly.sourceRef) &&
      nightly.sourceRef.startsWith('refs/heads/'), 'nightly branch');
  sourceRecord(nightly);

  const routes = new Set();
  let previous;
  for (const entry of manifest.versions) {
    shape(entry, ['tag', 'version', 'sourceRef', 'commitSha', 'channel',
      'routeId',
      'releaseVerification', 'documentation', 'apiReference', 'publication'],
    'version fields');
    const info = parseVersionTag(entry.tag);
    requireField((info.channel === 'stable' || info.channel === 'prerelease') &&
        entry.channel === info.channel && entry.routeId === info.routeId &&
        entry.version === info.version &&
        entry.sourceRef === `refs/tags/${entry.tag}`, 'tag, version or route');
    requireField(!routes.has(entry.routeId), 'duplicate or colliding route');
    routes.add(entry.routeId);
    requireField(!previous || compareVersionEntries(previous, entry) < 0,
        'version ordering');
    previous = entry;
    sourceRecord(entry, nightly.commitSha.length);
    status(entry.releaseVerification, ['unverified', 'verified'],
        'release verification status');
  }
  requireField(manifest.latest === selectLatest(manifest.versions),
      'latest alias');
  return manifest;
}
