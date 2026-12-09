import {renderGitHubMarkdown, slugifyTitle} from './markdown.js';

const DEFAULT_REPOSITORY = 'bnorthern42/GridLock';
const GRAPHQL_URL = 'https://api.github.com/graphql';
const MAX_PAGES = 20;

const ELIGIBLE_CATEGORY_PATTERNS = [
  /announcement/i,
  /blog/i,
  /dev(elopment)?[\s_-]*update/i,
  /news/i,
  /release/i,
  /technical[\s_-]*article/i,
  /article/i,
  /changelog/i,
];

const EXCLUDED_CATEGORY_PATTERNS = [
  /^q\s*&\s*a$/i,
  /question/i,
  /support/i,
  /help/i,
  /general/i,
  /ideas?/i,
  /polls?/i,
  /show\s+and\s+tell/i,
];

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

/** Determines whether a discovered discussion category publishes to /blog/. */
export function isBlogCategory(category, customAllowlist = null) {
  if (!category || typeof category.name !== 'string') {
    return false;
  }
  if (Array.isArray(customAllowlist) && customAllowlist.length > 0) {
    const lower = customAllowlist.map((c) => c.toLowerCase());
    return lower.includes(category.name.toLowerCase()) ||
      lower.includes(String(category.slug || '').toLowerCase());
  }
  const text = `${category.name} ${category.slug || ''}`;
  if (EXCLUDED_CATEGORY_PATTERNS.some((re) => re.test(category.name.trim()))) {
    return false;
  }
  return ELIGIBLE_CATEGORY_PATTERNS.some((re) => re.test(text));
}

/** Builds a stable article slug anchored by the discussion number. */
export function buildDiscussionSlug(number, title) {
  return `${number}-${slugifyTitle(title)}`;
}

function normalizeAuthor(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.login !== 'string') {
    return {login: 'ghost', avatarUrl: null, url: null};
  }
  return {
    login: raw.login,
    avatarUrl: isSafeHttpsUrl(raw.avatarUrl) ? raw.avatarUrl : null,
    url: isSafeHttpsUrl(raw.url) ? raw.url : null,
  };
}

async function runGraphQL(query, variables, token, fetchImpl) {
  if (!token) {
    throw new Error(
        'GRIDLOCK_READ_TOKEN is required to query GitHub Discussions GraphQL API.');
  }
  const response = await fetchImpl(GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'Accept': 'application/vnd.github+json',
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'HPCDebug-GridLock-Sync',
    },
    body: JSON.stringify({query, variables}),
  });
  if (response.status === 403 || response.status === 429) {
    const remaining = response.headers.get('x-ratelimit-remaining');
    const reset = response.headers.get('x-ratelimit-reset');
    throw new Error(
        `GitHub GraphQL rate limit reached (status ${response.status}, ` +
        `remaining=${remaining ?? 'unknown'}, reset=${reset ?? 'unknown'}).`);
  }
  if (!response.ok) {
    throw new Error(`GitHub GraphQL request failed with HTTP ${response.status}.`);
  }
  const json = await response.json();
  if (Array.isArray(json.errors) && json.errors.length > 0) {
    throw new Error(`GitHub GraphQL error: ${json.errors[0].message}`);
  }
  return json.data;
}

const CATEGORIES_AND_DISCUSSIONS_QUERY = `
query($owner: String!, $name: String!, $after: String) {
  repository(owner: $owner, name: $name) {
    discussionCategories(first: 50) {
      nodes {
        id
        name
        slug
        description
        isAnswerable
      }
    }
    pinnedDiscussions(first: 20) {
      nodes {
        discussion {
          number
        }
      }
    }
    discussions(first: 50, after: $after, orderBy: {field: CREATED_AT, direction: DESC}) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        number
        title
        url
        body
        createdAt
        updatedAt
        upvoteCount
        author {
          login
          avatarUrl
          url
        }
        category {
          id
          name
          slug
        }
        comments(first: 50) {
          totalCount
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            id
            url
            body
            createdAt
            updatedAt
            author {
              login
              avatarUrl
              url
            }
            replies(first: 50) {
              pageInfo {
                hasNextPage
                endCursor
              }
              nodes {
                id
                url
                body
                createdAt
                updatedAt
                author {
                  login
                  avatarUrl
                  url
                }
              }
            }
          }
        }
      }
    }
  }
}
`;

const MORE_COMMENTS_QUERY = `
query($owner: String!, $name: String!, $number: Int!, $after: String!) {
  repository(owner: $owner, name: $name) {
    discussion(number: $number) {
      comments(first: 50, after: $after) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          id
          url
          body
          createdAt
          updatedAt
          author {
            login
            avatarUrl
            url
          }
          replies(first: 50) {
            pageInfo {
              hasNextPage
              endCursor
            }
            nodes {
              id
              url
              body
              createdAt
              updatedAt
              author {
                login
                avatarUrl
                url
              }
            }
          }
        }
      }
    }
  }
}
`;

const MORE_REPLIES_QUERY = `
query($commentId: ID!, $after: String!) {
  node(id: $commentId) {
    ... on DiscussionComment {
      replies(first: 50, after: $after) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          id
          url
          body
          createdAt
          updatedAt
          author {
            login
            avatarUrl
            url
          }
        }
      }
    }
  }
}
`;

/**
 * Fetches all repository discussion categories and eligible blog discussions,
 * including complete cursor-based pagination for discussions, comments, and
 * nested replies. Strictly read-only.
 */
export async function fetchGitHubDiscussions({
  repository = DEFAULT_REPOSITORY,
  fetchImpl = globalThis.fetch,
  token = process.env.GRIDLOCK_READ_TOKEN || '',
  allowlist = null,
} = {}) {
  const [owner, name] = repository.split('/');
  let apiRequests = 0;
  let after = null;
  let hasNextPage = true;
  let categories = [];
  const pinnedNumbers = new Set();
  const rawDiscussions = [];

  while (hasNextPage && apiRequests < MAX_PAGES) {
    apiRequests++;
    const data = await runGraphQL(
        CATEGORIES_AND_DISCUSSIONS_QUERY,
        {owner, name, after},
        token,
        fetchImpl,
    );
    const repo = data?.repository;
    if (!repo) {
      throw new Error(`Repository ${repository} was not found via GraphQL.`);
    }
    if (categories.length === 0) {
      categories = (repo.discussionCategories?.nodes ?? []).map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description || '',
      }));
      for (const pinned of repo.pinnedDiscussions?.nodes ?? []) {
        if (pinned?.discussion?.number) {
          pinnedNumbers.add(pinned.discussion.number);
        }
      }
    }
    const conn = repo.discussions;
    rawDiscussions.push(...(conn?.nodes ?? []));
    hasNextPage = Boolean(conn?.pageInfo?.hasNextPage);
    after = conn?.pageInfo?.endCursor ?? null;
  }

  const selectedCategories = categories
      .filter((cat) => isBlogCategory(cat, allowlist))
      .map((cat) => cat.name);
  const selectedSet = new Set(selectedCategories);

  const discussions = [];
  for (const raw of rawDiscussions) {
    if (!raw || !raw.category || !selectedSet.has(raw.category.name)) {
      continue;
    }
    const allCommentNodes = [...(raw.comments?.nodes ?? [])];
    let cHasNext = Boolean(raw.comments?.pageInfo?.hasNextPage);
    let cAfter = raw.comments?.pageInfo?.endCursor ?? null;
    let cPages = 0;
    while (cHasNext && cAfter && cPages < MAX_PAGES) {
      cPages++;
      apiRequests++;
      const cData = await runGraphQL(
          MORE_COMMENTS_QUERY,
          {owner, name, number: raw.number, after: cAfter},
          token,
          fetchImpl,
      );
      const conn = cData?.repository?.discussion?.comments;
      allCommentNodes.push(...(conn?.nodes ?? []));
      cHasNext = Boolean(conn?.pageInfo?.hasNextPage);
      cAfter = conn?.pageInfo?.endCursor ?? null;
    }

    const comments = [];
    for (const cNode of allCommentNodes) {
      const replyNodes = [...(cNode.replies?.nodes ?? [])];
      let rHasNext = Boolean(cNode.replies?.pageInfo?.hasNextPage);
      let rAfter = cNode.replies?.pageInfo?.endCursor ?? null;
      let rPages = 0;
      while (rHasNext && rAfter && rPages < MAX_PAGES) {
        rPages++;
        apiRequests++;
        const rData = await runGraphQL(
            MORE_REPLIES_QUERY,
            {commentId: cNode.id, after: rAfter},
            token,
            fetchImpl,
        );
        const conn = rData?.node?.replies;
        replyNodes.push(...(conn?.nodes ?? []));
        rHasNext = Boolean(conn?.pageInfo?.hasNextPage);
        rAfter = conn?.pageInfo?.endCursor ?? null;
      }

      const renderedComment = renderGitHubMarkdown(cNode.body || '', {repository});
      comments.push({
        id: cNode.id,
        url: isSafeHttpsUrl(cNode.url) ? cNode.url : null,
        author: normalizeAuthor(cNode.author),
        createdAt: cNode.createdAt ?? null,
        updatedAt: cNode.updatedAt ?? null,
        bodyHtml: renderedComment.html,
        replies: replyNodes.map((rNode) => ({
          id: rNode.id,
          url: isSafeHttpsUrl(rNode.url) ? rNode.url : null,
          author: normalizeAuthor(rNode.author),
          createdAt: rNode.createdAt ?? null,
          updatedAt: rNode.updatedAt ?? null,
          bodyHtml: renderGitHubMarkdown(rNode.body || '', {repository}).html,
        })),
      });
    }

    const rendered = renderGitHubMarkdown(raw.body || '', {
      repository,
      fallbackTitle: raw.title,
    });
    const replyTotal = comments.reduce((sum, c) => sum + 1 + c.replies.length, 0);

    discussions.push({
      number: raw.number,
      slug: buildDiscussionSlug(raw.number, raw.title),
      title: raw.title,
      url: isSafeHttpsUrl(raw.url) ? raw.url : null,
      author: normalizeAuthor(raw.author),
      category: {
        name: raw.category.name,
        slug: raw.category.slug,
      },
      isPinned: pinnedNumbers.has(raw.number),
      isAnnouncement: /announcement/i.test(raw.category.name),
      createdAt: raw.createdAt ?? null,
      updatedAt: raw.updatedAt ?? null,
      upvoteCount: Number(raw.upvoteCount ?? 0),
      commentCount: replyTotal,
      excerpt: rendered.excerpt,
      headings: rendered.headings,
      bodyHtml: rendered.html,
      comments,
    });
  }

  return {
    categories,
    selectedCategories,
    discussions,
    apiRequests,
  };
}

/** Validates the cached discussions snapshot schema. */
export function validateDiscussionsCache(cache) {
  if (!cache || typeof cache !== 'object' || cache.schemaVersion !== 1 ||
      typeof cache.repository !== 'string' ||
      typeof cache.syncedAt !== 'string' ||
      !Array.isArray(cache.categories) ||
      !Array.isArray(cache.selectedCategories) ||
      !Array.isArray(cache.discussions)) {
    throw new Error('Invalid discussions cache schema.');
  }
  for (const item of cache.discussions) {
    if (!item || !Number.isSafeInteger(item.number) ||
        typeof item.slug !== 'string' || typeof item.title !== 'string') {
      throw new Error(`Invalid discussion entry #${item?.number}.`);
    }
  }
  return cache;
}
