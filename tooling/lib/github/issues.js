import {parseNextLink} from '../releases/github-releases.js';
import {renderGitHubMarkdown} from './markdown.js';

const DEFAULT_REPOSITORY = 'bnorthern42/GridLock';
const MAX_PAGES = 25;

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

function normalizeUser(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.login !== 'string') {
    return {login: 'ghost', avatarUrl: null, htmlUrl: null};
  }
  return {
    login: raw.login,
    avatarUrl: isSafeHttpsUrl(raw.avatar_url) ? raw.avatar_url : null,
    htmlUrl: isSafeHttpsUrl(raw.html_url) ? raw.html_url : null,
  };
}

function sanitizeHexColor(color) {
  if (typeof color === 'string' && /^[0-9a-f]{6}$/i.test(color)) {
    return `#${color.toLowerCase()}`;
  }
  return '#62666d';
}

export function normalizeComment(raw, repository = DEFAULT_REPOSITORY) {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const rendered = renderGitHubMarkdown(raw.body || '', {repository});
  return {
    id: Number(raw.id ?? 0),
    author: normalizeUser(raw.user),
    createdAt: raw.created_at ?? null,
    updatedAt: raw.updated_at ?? null,
    htmlUrl: isSafeHttpsUrl(raw.html_url) ? raw.html_url : null,
    bodyHtml: rendered.html,
  };
}

/** Normalizes a GitHub Issue record, returning null for pull requests. */
export function normalizeIssue(raw, comments = [], repository = DEFAULT_REPOSITORY) {
  if (!raw || typeof raw !== 'object' || raw.pull_request) {
    return null;
  }
  if (!Number.isSafeInteger(raw.number) || typeof raw.title !== 'string' ||
      !isSafeHttpsUrl(raw.html_url)) {
    throw new Error('GitHub issue record is missing number, title, or html_url.');
  }
  const rendered = renderGitHubMarkdown(raw.body || '', {
    repository,
    fallbackTitle: raw.title,
  });
  const labels = Array.isArray(raw.labels) ? raw.labels
      .filter((l) => l && typeof l.name === 'string')
      .map((l) => ({
        name: l.name,
        color: sanitizeHexColor(l.color),
        description: typeof l.description === 'string' ? l.description : '',
      })) : [];
  const assignees = Array.isArray(raw.assignees) ?
    raw.assignees.map(normalizeUser) : [];
  const milestone = raw.milestone && typeof raw.milestone.title === 'string' ? {
    title: raw.milestone.title,
    number: Number(raw.milestone.number ?? 0),
    state: String(raw.milestone.state ?? 'open'),
  } : null;

  return {
    number: raw.number,
    title: raw.title,
    state: raw.state === 'closed' ? 'closed' : 'open',
    stateReason: typeof raw.state_reason === 'string' ? raw.state_reason : null,
    author: normalizeUser(raw.user),
    assignees,
    labels,
    milestone,
    commentCount: comments.length,
    createdAt: raw.created_at ?? null,
    updatedAt: raw.updated_at ?? null,
    closedAt: raw.closed_at ?? null,
    htmlUrl: raw.html_url,
    excerpt: rendered.excerpt,
    bodyHtml: rendered.html,
    comments,
  };
}

async function fetchPaginatedJson(startUrl, headers, fetchImpl) {
  const items = [];
  let nextUrl = startUrl;
  let requests = 0;

  while (nextUrl && requests < MAX_PAGES) {
    requests++;
    const response = await fetchImpl(nextUrl, {headers});
    if (response.status === 403 || response.status === 429) {
      const remaining = response.headers.get('x-ratelimit-remaining');
      const reset = response.headers.get('x-ratelimit-reset');
      throw new Error(
          `GitHub Issues API rate limit reached (status ${response.status}, ` +
          `remaining=${remaining ?? 'unknown'}, reset=${reset ?? 'unknown'}).`);
    }
    if (!response.ok) {
      throw new Error(
          `GitHub Issues API request failed with HTTP ${response.status}.`);
    }
    const payload = await response.json();
    if (!Array.isArray(payload)) {
      throw new Error('GitHub Issues API returned an unexpected payload.');
    }
    items.push(...payload);
    nextUrl = parseNextLink(response.headers.get('link'));
  }

  return {items, requests};
}

/**
 * Retrieves all public open and closed issues (excluding pull requests)
 * and their public comment threads from GitHub REST API.
 */
export async function fetchGitHubIssues({
  repository = DEFAULT_REPOSITORY,
  fetchImpl = globalThis.fetch,
  token = process.env.GRIDLOCK_READ_TOKEN ||
    process.env.GITHUB_TOKEN ||
    process.env.GH_TOKEN || '',
} = {}) {
  const headers = {
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'HPCDebug-GridLock-Sync',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const listUrl =
    `https://api.github.com/repos/${repository}/issues?state=all&per_page=100`;
  const {items: rawItems, requests: listRequests} =
    await fetchPaginatedJson(listUrl, headers, fetchImpl);
  let totalRequests = listRequests;

  const issues = [];
  for (const raw of rawItems) {
    if (!raw || raw.pull_request) {
      continue;
    }
    let comments = [];
    if (Number(raw.comments) > 0 && isSafeHttpsUrl(raw.comments_url)) {
      const commentsUrl = `${raw.comments_url}?per_page=100`;
      const {items: rawComments, requests: cReq} =
        await fetchPaginatedJson(commentsUrl, headers, fetchImpl);
      totalRequests += cReq;
      comments = rawComments
          .map((c) => normalizeComment(c, repository))
          .filter(Boolean);
    }
    const normalized = normalizeIssue(raw, comments, repository);
    if (normalized) {
      issues.push(normalized);
    }
  }

  issues.sort((a, b) => b.number - a.number);
  return {issues, apiRequests: totalRequests};
}

/** Validates the cached issues snapshot schema. */
export function validateIssuesCache(cache) {
  if (!cache || typeof cache !== 'object' || cache.schemaVersion !== 1 ||
      typeof cache.repository !== 'string' ||
      typeof cache.syncedAt !== 'string' ||
      !Array.isArray(cache.issues)) {
    throw new Error('Invalid issues cache schema.');
  }
  for (const issue of cache.issues) {
    if (!issue || !Number.isSafeInteger(issue.number) ||
        typeof issue.title !== 'string' ||
        (issue.state !== 'open' && issue.state !== 'closed') ||
        !isSafeHttpsUrl(issue.htmlUrl)) {
      throw new Error(`Invalid issue entry #${issue?.number}.`);
    }
  }
  return cache;
}
