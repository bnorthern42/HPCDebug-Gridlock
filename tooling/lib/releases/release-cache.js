import {validateManifest} from '../versions/manifest-validation.js';
import {selectLatest} from '../versions/version-selection.js';

/** Validates the local releases cache schema. */
export function validateReleasesCache(cache) {
  if (!cache || typeof cache !== 'object' || cache.schemaVersion !== 1 ||
      typeof cache.repository !== 'string' ||
      typeof cache.syncedAt !== 'string' ||
      !Array.isArray(cache.releases)) {
    throw new Error('Invalid releases cache schema.');
  }
  for (const release of cache.releases) {
    if (!release || typeof release.tagName !== 'string' ||
        typeof release.prerelease !== 'boolean' ||
        typeof release.htmlUrl !== 'string' ||
        !Array.isArray(release.assets)) {
      throw new Error('Invalid release entry in releases cache.');
    }
    for (const asset of release.assets) {
      if (!asset || typeof asset.name !== 'string' ||
          typeof asset.browserDownloadUrl !== 'string' ||
          typeof asset.size !== 'number') {
        throw new Error(`Invalid asset entry in release ${release.tagName}.`);
      }
    }
  }
  return cache;
}

/**
 * Matches verified GitHub Releases against the local version manifest,
 * updating releaseVerification, publication status, and latest alias.
 */
export function matchReleasesWithManifest(manifest, releases) {
  const byTag = new Map(releases.map((release) => [release.tagName, release]));
  const updatedVersions = manifest.versions.map((entry) => {
    const release = byTag.get(entry.tag);
    if (!release) {
      return {
        ...entry,
        releaseVerification: {status: 'unverified'},
        publication: {status: 'not-published'},
      };
    }
    return {
      ...entry,
      releaseVerification: {status: 'verified'},
      publication: {
        status: entry.documentation.available ? 'published' : 'not-published',
      },
    };
  });

  return validateManifest({
    ...manifest,
    latest: selectLatest(updatedVersions),
    versions: updatedVersions,
  });
}
