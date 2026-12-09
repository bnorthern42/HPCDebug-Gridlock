import {DEVELOPMENT_BRANCH} from './git-repository.js';

const COMMIT = 'a'.repeat(40);

export function versionRecord(tag = 'v1.0.0') {
  const version = tag.slice(1);
  return {
    tag,
    version,
    routeId: `v${version.split('+')[0]}`,
    sourceRef: `refs/tags/${tag}`,
    commitSha: COMMIT,
    channel: version.includes('-') ? 'prerelease' : 'stable',
    documentation: {
      docsDirectoryExists: true,
      available: true,
      markdownFileCount: 2,
      nonemptyMarkdownFileCount: 1,
      rootReadmeAvailable: true,
    },
    releaseVerification: {status: 'unverified'},
    apiReference: {status: 'not-generated'},
    publication: {status: 'not-published'},
  };
}

export function manifestFixture(versions = [versionRecord()]) {
  const {documentation, apiReference, publication} = versionRecord();
  return {
    schemaVersion: 1,
    project: 'GridLock',
    nightly: {
      sourceRef: `refs/heads/${DEVELOPMENT_BRANCH}`,
      commitSha: COMMIT,
      channel: 'development',
      documentation,
      apiReference,
      publication,
    },
    latest: null,
    versions,
  };
}
