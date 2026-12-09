import semver from 'semver';

/** Classifies a local tag while preserving the original spelling. */
export function parseVersionTag(tag) {
  if (typeof tag !== 'string') {
    return {tag, channel: 'invalid-version'};
  }
  const candidate = tag.startsWith('v') ? tag.slice(1) : tag;
  const parsed = /^\d/u.test(candidate) ? semver.parse(candidate) : null;
  if (parsed) {
    const build = parsed.build.length ? `+${parsed.build.join('.')}` : '';
    const version = parsed.version + build;
    if (version === candidate) {
      return {
        tag,
        version,
        channel: parsed.prerelease.length ? 'prerelease' : 'stable',
        routeId: `v${parsed.version}`,
      };
    }
  }
  const resemblesVersion = /^(?:v*\d|release[-_/]?\d)/iu.test(tag);
  return {tag, channel: resemblesVersion ? 'invalid-version' : 'non-version'};
}
