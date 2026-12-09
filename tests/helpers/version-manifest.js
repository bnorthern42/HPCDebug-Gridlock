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
  return {
    schemaVersion: 2,
    project: 'GridLock',
    latest: null,
    versions,
  };
}
