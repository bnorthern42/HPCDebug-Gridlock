import {GitError} from '../git/errors.js';
import {compareVersionEntries} from './version-ordering.js';

/** Returns the stable published route with the highest SemVer precedence. */
export function selectLatest(versions) {
  let latest = null;
  for (const version of versions) {
    if (version.channel === 'stable' &&
        version.releaseVerification.status === 'verified' &&
        version.publication.status === 'published' &&
        version.documentation.available &&
        (!latest || compareVersionEntries(version, latest) > 0)) {
      latest = version;
    }
  }
  return latest?.routeId ?? null;
}

/** Resolves a manifest route or explains why that route is unavailable. */
export function selectVersion(manifest, route) {
  if (route === 'nightly') {
    return manifest.nightly;
  }
  const routeId = route === 'latest' ? manifest.latest : route;
  if (routeId === null) {
    throw new GitError('VERSION_UNAVAILABLE',
        'Latest has no verified stable release with published documentation.');
  }
  const version = manifest.versions.find((entry) => entry.routeId === routeId);
  if (!version) {
    throw new GitError('VERSION_NOT_FOUND', 'The requested version is absent.');
  }
  if (!version.documentation.available ||
      version.publication.status !== 'published') {
    throw new GitError('VERSION_UNAVAILABLE',
        'The requested version has no published documentation.');
  }
  return version;
}
