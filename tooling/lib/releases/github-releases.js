const DEFAULT_REPOSITORY = 'bnorthern42/GridLock';
const MAX_PAGES = 10;

function isSafeHttpsUrl(value) {
  if (typeof value !== 'string' || !value) {
    return false;
  }
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** Parses GitHub's Link header and returns the rel="next" URL if present. */
export function parseNextLink(linkHeader) {
  if (typeof linkHeader !== 'string' || !linkHeader) {
    return null;
  }
  for (const part of linkHeader.split(',')) {
    const match = part.match(/<([^>]+)>\s*;\s*rel="([^"]+)"/);
    if (match && match[2] === 'next' && isSafeHttpsUrl(match[1])) {
      return match[1];
    }
  }
  return null;
}

/** Normalizes and validates one GitHub Release record, returning null for drafts. */
export function normalizeRelease(raw) {
  if (!raw || typeof raw !== 'object' || raw.draft === true) {
    return null;
  }
  if (typeof raw.tag_name !== 'string' || !raw.tag_name ||
      !isSafeHttpsUrl(raw.html_url)) {
    throw new Error('GitHub release record is missing tag_name or valid html_url.');
  }
  const assets = Array.isArray(raw.assets) ? raw.assets
      .filter((asset) => asset && typeof asset.name === 'string' &&
          isSafeHttpsUrl(asset.browser_download_url))
      .map((asset) => ({
        id: Number(asset.id ?? 0),
        name: asset.name,
        size: Number(asset.size ?? 0),
        contentType: String(asset.content_type ?? 'application/octet-stream'),
        downloadCount: Number(asset.download_count ?? 0),
        browserDownloadUrl: asset.browser_download_url,
      })) : [];

  return {
    tagName: raw.tag_name,
    name: String(raw.name || raw.tag_name),
    prerelease: Boolean(raw.prerelease),
    publishedAt: raw.published_at ?? null,
    createdAt: raw.created_at ?? null,
    htmlUrl: raw.html_url,
    tarballUrl: isSafeHttpsUrl(raw.tarball_url) ? raw.tarball_url : null,
    zipballUrl: isSafeHttpsUrl(raw.zipball_url) ? raw.zipball_url : null,
    body: typeof raw.body === 'string' ? raw.body : '',
    assets,
  };
}

/**
 * Fetches all non-draft GitHub Releases for the configured repository,
 * handling pagination and rate-limit diagnostics without exposing tokens.
 */
export async function fetchGitHubReleases({
  repository = DEFAULT_REPOSITORY,
  fetchImpl = globalThis.fetch,
  token = process.env.GRIDLOCK_READ_TOKEN ||
    process.env.GITHUB_TOKEN ||
    process.env.GH_TOKEN || '',
} = {}) {
  const headers = {
    'Accept': 'application/vnd.github+json',
    'Cache-Control': 'no-cache',
    'User-Agent': 'HPCDebug-GridLock-Sync',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const releases = [];
  let nextUrl =
    `https://api.github.com/repos/${repository}/releases?per_page=100`;
  let pagesFetched = 0;

  while (nextUrl && pagesFetched < MAX_PAGES) {
    pagesFetched++;
    const response = await fetchImpl(nextUrl, {headers});
    if (response.status === 403 || response.status === 429) {
      const remaining = response.headers.get('x-ratelimit-remaining');
      const reset = response.headers.get('x-ratelimit-reset');
      throw new Error(
          `GitHub API rate limit reached (status ${response.status}, ` +
          `remaining=${remaining ?? 'unknown'}, reset=${reset ?? 'unknown'}).`);
    }
    if (!response.ok) {
      throw new Error(
          `GitHub API request failed with HTTP ${response.status}.`);
    }
    const payload = await response.json();
    if (!Array.isArray(payload)) {
      throw new Error('GitHub Releases API returned an unexpected payload.');
    }
    for (const item of payload) {
      const normalized = normalizeRelease(item);
      if (normalized) {
        releases.push(normalized);
      }
    }
    nextUrl = parseNextLink(response.headers.get('link'));
  }

  return {releases, pagesFetched};
}
