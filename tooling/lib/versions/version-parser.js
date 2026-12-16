import semver from 'semver';

/** Classifies a local tag while preserving the original spelling. */
export function parseVersionTag(tag) {
  if (typeof tag !== 'string') {
    return {tag, channel: 'invalid-version'};
  }
  const candidate = tag.startsWith('v') ? tag.slice(1) : tag;
  const twoPartMatch =
      /^((?:0|[1-9]\d*)\.(?:0|[1-9]\d*))((?:[-+].*)?)$/u.exec(candidate);
  const normalized = twoPartMatch ?
    `${twoPartMatch[1]}.0${twoPartMatch[2]}` : candidate;
  const parsed = /^\d/u.test(normalized) ? semver.parse(normalized) : null;
  if (parsed) {
    const build = parsed.build.length ? `+${parsed.build.join('.')}` : '';
    const version = parsed.version + build;
    if (version === normalized) {
      return {
        tag,
        version,
        channel: parsed.prerelease.length ? 'prerelease' : 'stable',
        routeId: `v${candidate.split('+')[0]}`,
      };
    }
  }
  const resemblesVersion = /^(?:v*\d|release[-_/]?\d)/iu.test(tag);
  return {tag, channel: resemblesVersion ? 'invalid-version' : 'non-version'};
}
