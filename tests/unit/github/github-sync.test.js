import fs from 'node:fs';

import {describe, expect, it} from 'vitest';

import {createProjectConfig} from '../../../config/project.js';
import {discussionsCachePath, syncDiscussions} from '../../../tooling/commands/discussions.js';
import {syncIssues} from '../../../tooling/commands/issues.js';
import {createOutputWriter} from '../../../tooling/lib/filesystem/output-writer.js';
import {
  buildDiscussionSlug,
  fetchGitHubDiscussions,
  isBlogCategory,
} from '../../../tooling/lib/github/discussions.js';
import {fetchGitHubIssues} from '../../../tooling/lib/github/issues.js';
import {renderGitHubMarkdown} from '../../../tooling/lib/github/markdown.js';
import {fixture} from '../../helpers/workspace.js';

function jsonResponse(body, {status = 200, link = null} = {}) {
  const headers = new Map();
  if (link) {
    headers.set('link', link);
  }
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {get: (key) => headers.get(key.toLowerCase()) ?? null},
    json: async () => body,
  };
}

describe('GitHub Issues and Discussions synchronization', () => {
  it('paginates REST issues, fetches comments, and excludes pull requests', async () => {
    const responses = new Map([
      [
        'https://api.github.com/repos/bnorthern42/GridLock/issues?state=all&per_page=100',
        jsonResponse([
          {
            number: 12,
            title: 'MPI deadlock in ring test',
            state: 'open',
            html_url: 'https://github.com/bnorthern42/GridLock/issues/12',
            comments: 1,
            comments_url: 'https://api.github.com/repos/bnorthern42/GridLock/issues/12/comments',
            user: {login: 'alice', avatar_url: 'https://avatars.githubusercontent.com/u/1', html_url: 'https://github.com/alice'},
            labels: [{name: 'bug', color: 'd73a4a'}],
            assignees: [],
            milestone: null,
            body: 'See #10 for context.',
            created_at: '2026-10-01T00:00:00Z',
            updated_at: '2026-10-02T00:00:00Z',
          },
          {
            number: 11,
            title: 'PR should be excluded',
            state: 'closed',
            pull_request: {url: 'https://api.github.com/repos/bnorthern42/GridLock/pulls/11'},
            html_url: 'https://github.com/bnorthern42/GridLock/pull/11',
            comments: 0,
          },
        ], {
          link: '<https://api.github.com/repos/bnorthern42/GridLock/issues?state=all&per_page=100&page=2>; rel="next"',
        }),
      ],
      [
        'https://api.github.com/repos/bnorthern42/GridLock/issues?state=all&per_page=100&page=2',
        jsonResponse([
          {
            number: 10,
            title: 'Closed issue with deleted author',
            state: 'closed',
            html_url: 'https://github.com/bnorthern42/GridLock/issues/10',
            comments: 0,
            user: null,
            labels: [],
            assignees: [],
            milestone: {title: 'v0.14.2', number: 1, state: 'closed'},
            body: 'Resolved in v0.14.2.',
            created_at: '2026-09-01T00:00:00Z',
            updated_at: '2026-09-05T00:00:00Z',
            closed_at: '2026-09-05T00:00:00Z',
          },
        ]),
      ],
      [
        'https://api.github.com/repos/bnorthern42/GridLock/issues/12/comments?per_page=100',
        jsonResponse([
          {
            id: 501,
            user: {login: 'bob', avatar_url: 'https://avatars.githubusercontent.com/u/2', html_url: 'https://github.com/bob'},
            created_at: '2026-10-02T01:00:00Z',
            updated_at: '2026-10-02T01:00:00Z',
            html_url: 'https://github.com/bnorthern42/GridLock/issues/12#issuecomment-501',
            body: 'Confirmed on OpenMPI 5.',
          },
        ]),
      ],
    ]);

    const {issues, apiRequests} = await fetchGitHubIssues({
      fetchImpl: async (url) => responses.get(url) ?? jsonResponse([], {status: 404}),
      token: '',
    });

    expect(apiRequests).toBe(3);
    expect(issues.map((i) => i.number)).toEqual([12, 10]);
    expect(issues[0].comments).toHaveLength(1);
    expect(issues[0].bodyHtml).toContain('https://github.com/bnorthern42/GridLock/issues/10');
    expect(issues[1].author.login).toBe('ghost');
    expect(issues[1].milestone.title).toBe('v0.14.2');
  });

  it('filters discussion categories, paginates discussions/comments/replies, and builds stable slugs', async () => {
    expect(isBlogCategory({name: 'Announcements', slug: 'announcements'})).toBe(true);
    expect(isBlogCategory({name: 'Development Updates', slug: 'dev-updates'})).toBe(true);
    expect(isBlogCategory({name: 'Q&A', slug: 'q-a'})).toBe(false);
    expect(isBlogCategory({name: 'General', slug: 'general'})).toBe(false);
    expect(buildDiscussionSlug(42, 'GridLock v0.14.2: MPI Queue Inspector!')).toBe(
        '42-gridlock-v0-14-2-mpi-queue-inspector');

    let calls = 0;
    const fetchImpl = async (_url, init) => {
      calls++;
      const {query, variables} = JSON.parse(init.body);
      if (query.includes('discussionCategories') && !variables.after) {
        return jsonResponse({
          data: {
            repository: {
              discussionCategories: {
                nodes: [
                  {id: 'c1', name: 'Announcements', slug: 'announcements', description: 'News'},
                  {id: 'c2', name: 'Q&A', slug: 'q-a', description: 'Questions'},
                ],
              },
              pinnedDiscussions: {nodes: [{discussion: {number: 7}}]},
              discussions: {
                pageInfo: {hasNextPage: true, endCursor: 'cur1'},
                nodes: [
                  {
                    number: 7,
                    title: 'Release v0.14.2',
                    url: 'https://github.com/bnorthern42/GridLock/discussions/7',
                    body: '## Highlights\n\nNew MPI inspector.',
                    createdAt: '2026-11-01T00:00:00Z',
                    updatedAt: '2026-11-01T00:00:00Z',
                    upvoteCount: 5,
                    author: {login: 'maintainer', avatarUrl: 'https://avatars.githubusercontent.com/u/1', url: 'https://github.com/maintainer'},
                    category: {id: 'c1', name: 'Announcements', slug: 'announcements'},
                    comments: {
                      totalCount: 1,
                      pageInfo: {hasNextPage: false, endCursor: null},
                      nodes: [{
                        id: 'cm1',
                        url: 'https://github.com/bnorthern42/GridLock/discussions/7#discussioncomment-1',
                        body: 'Great release!',
                        createdAt: '2026-11-02T00:00:00Z',
                        updatedAt: '2026-11-02T00:00:00Z',
                        author: {login: 'user1', avatarUrl: null, url: 'https://github.com/user1'},
                        replies: {
                          pageInfo: {hasNextPage: true, endCursor: 'rcur1'},
                          nodes: [{
                            id: 'r1',
                            url: null,
                            body: 'Reply one',
                            createdAt: '2026-11-02T01:00:00Z',
                            updatedAt: '2026-11-02T01:00:00Z',
                            author: {login: 'maintainer', avatarUrl: null, url: null},
                          }],
                        },
                      }],
                    },
                  },
                ],
              },
            },
          },
        });
      }
      if (query.includes('discussionCategories') && variables.after === 'cur1') {
        return jsonResponse({
          data: {
            repository: {
              discussionCategories: {nodes: []},
              pinnedDiscussions: {nodes: []},
              discussions: {
                pageInfo: {hasNextPage: false, endCursor: null},
                nodes: [{
                  number: 6,
                  title: 'How do I install OpenMPI?',
                  url: 'https://github.com/bnorthern42/GridLock/discussions/6',
                  body: 'Support question',
                  createdAt: '2026-10-15T00:00:00Z',
                  updatedAt: '2026-10-15T00:00:00Z',
                  upvoteCount: 1,
                  author: {login: 'someone', avatarUrl: null, url: null},
                  category: {id: 'c2', name: 'Q&A', slug: 'q-a'},
                  comments: {totalCount: 0, pageInfo: {hasNextPage: false, endCursor: null}, nodes: []},
                }],
              },
            },
          },
        });
      }
      return jsonResponse({
        data: {
          node: {
            replies: {
              pageInfo: {hasNextPage: false, endCursor: null},
              nodes: [{
                id: 'r2',
                url: null,
                body: 'Reply two',
                createdAt: '2026-11-02T02:00:00Z',
                updatedAt: '2026-11-02T02:00:00Z',
                author: null,
              }],
            },
          },
        },
      });
    };

    const result = await fetchGitHubDiscussions({
      fetchImpl,
      token: 'synthetic-token',
    });

    expect(calls).toBe(3);
    expect(result.selectedCategories).toEqual(['Announcements']);
    expect(result.discussions).toHaveLength(1);
    expect(result.discussions[0].slug).toBe('7-release-v0-14-2');
    expect(result.discussions[0].isPinned).toBe(true);
    expect(result.discussions[0].comments[0].replies).toHaveLength(2);
    expect(result.discussions[0].comments[0].replies[1].author.login).toBe('ghost');
  });

  it('sanitizes unsafe HTML, scripts, and javascript URLs in GitHub Markdown', () => {
    const rendered = renderGitHubMarkdown(
        '<script>alert(1)</script>\n\n' +
        '<img src="x" onerror="alert(2)">\n\n' +
        '[Click](javascript:alert(3))\n\n' +
        '<iframe src="https://evil.example"></iframe>\n\nSafe text.');
    expect(rendered.html).not.toContain('<script');
    expect(rendered.html).not.toContain('onerror');
    expect(rendered.html).not.toContain('javascript:');
    expect(rendered.html).not.toContain('<iframe');
    expect(rendered.html).toContain('Safe text.');
  });

  it('requires a usable discussion snapshot for deployment', async () => {
    const {overrides} = fixture();
    const config = createProjectConfig(overrides);
    const options = {token: '', requireSnapshot: true};
    const cachePath = discussionsCachePath(config);
    const writer = createOutputWriter(config);

    await expect(syncDiscussions(config, options)).rejects.toThrow(
        /No valid GitHub Discussions snapshot/);
    expect(fs.existsSync(cachePath)).toBe(false);

    writer.writeText(cachePath, 'invalid snapshot');
    await expect(syncDiscussions(config, options)).rejects.toThrow(
        /No valid GitHub Discussions snapshot/);
    expect(fs.readFileSync(cachePath, 'utf8')).toBe('invalid snapshot');

    const snapshot = {
      schemaVersion: 1,
      repository: 'bnorthern42/GridLock',
      syncedAt: '2026-12-01T00:00:00Z',
      apiRequests: 1,
      categories: [{name: 'Announcements'}],
      selectedCategories: ['Announcements'],
      discussions: [{number: 7, slug: '7-release', title: 'Release', commentCount: 0}],
    };
    const bytes = JSON.stringify(snapshot);
    writer.writeText(cachePath, bytes);
    const fallback = await syncDiscussions(config, options);
    expect(fallback.report.source).toBe('cache-fallback');
    expect(fallback.report.articleCount).toBe(1);
    expect(fs.readFileSync(cachePath, 'utf8')).toBe(bytes);
  });

  it('falls back to cached snapshot when live sync fails and reports unavailable when empty', async () => {
    const {overrides} = fixture();
    const config = createProjectConfig(overrides);

    const unavailable = await syncDiscussions(config, {
      token: '',
      fetchImpl: async () => jsonResponse({}, {status: 500}),
    });
    expect(unavailable.cache).toBeNull();
    expect(unavailable.report.source).toBe('unavailable');

    const okIssues = await syncIssues(config, {
      fetchImpl: async () => jsonResponse([
        {
          number: 1,
          title: 'Initial issue',
          state: 'open',
          html_url: 'https://github.com/bnorthern42/GridLock/issues/1',
          comments: 0,
          user: {login: 'dev', avatar_url: null, html_url: null},
          labels: [],
          assignees: [],
          body: 'Details',
          created_at: '2026-10-01T00:00:00Z',
          updated_at: '2026-10-01T00:00:00Z',
        },
      ]),
    });
    expect(okIssues.report.source).toBe('github');
    expect(okIssues.report.issueCount).toBe(1);

    const fallback = await syncIssues(config, {
      fetchImpl: async () => jsonResponse({}, {status: 403}),
    });
    expect(fallback.report.source).toBe('cache-fallback');
    expect(fallback.report.issueCount).toBe(1);
    expect(fallback.report.syncedAt).toBe(okIssues.report.syncedAt);
  });
});
