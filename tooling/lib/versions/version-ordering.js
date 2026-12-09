import semver from 'semver';

export function comparePrecedence(first, second) {
  return semver.compare(first, second);
}

/** Orders equal-precedence entries reproducibly, without altering SemVer. */
export function compareVersionEntries(first, second) {
  return comparePrecedence(first.version, second.version) ||
      (first.tag < second.tag ? -1 : Number(first.tag > second.tag));
}
