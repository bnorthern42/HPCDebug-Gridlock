import fs from 'node:fs';

import {expect, test} from 'vitest';

import {createProjectConfig} from '../../../config/project.js';
import {releasesCachePath, syncReleases} from '../../../tooling/commands/releases.js';

import {
  fetchGitHubReleases,
  normalizeRelease,
  parseNextLink,
} from '../../../tooling/lib/releases/github-releases.js';
import {
  matchReleasesWithManifest,
  validateReleasesCache,
} from '../../../tooling/lib/releases/release-cache.js';
import {gitFixture} from '../../helpers/git-repository.js';
import {
  manifestFixture,
  versionRecord,
} from '../../helpers/version-manifest.js';

test('parses GitHub Link pagination header safely', () => {
  const header =
    '<https://api.github.com/repos/bnorthern42/GridLock/releases?page=2>; rel="next", ' +
    '<https://api.github.com/repos/bnorthern42/GridLock/releases?page=5>; rel="last"';
  expect(parseNextLink(header)).toBe(
      'https://api.github.com/repos/bnorthern42/GridLock/releases?page=2');
  expect(parseNextLink('<http://insecure.example/next>; rel="next"')).toBeNull();
  expect(parseNextLink('')).toBeNull();
});

test('normalizes GitHub releases, skips drafts, and filters unsafe asset URLs', () => {
  expect(normalizeRelease({draft: true, tag_name: 'v0.15.0'})).toBeNull();

  const normalized = normalizeRelease({
    tag_name: 'v0.14.2',
    name: 'v0.14.2',
    prerelease: false,
    published_at: '2026-10-01T00:00:00Z',
    html_url: 'https://github.com/bnorthern42/GridLock/releases/tag/v0.14.2',
    tarball_url: 'https://api.github.com/repos/bnorthern42/GridLock/tarball/v0.14.2',
    zipball_url: 'https://api.github.com/repos/bnorthern42/GridLock/zipball/v0.14.2',
    assets: [
      {
        id: 1,
        name: 'GridLock-0.14.2-x86_64.AppImage',
        size: 1024,
        content_type: 'application/octet-stream',
        download_count: 5,
        browser_download_url: 'https://github.com/bnorthern42/GridLock/releases/download/v0.14.2/GridLock-0.14.2-x86_64.AppImage',
      },
      {
        id: 2,
        name: 'unsafe.exe',
        size: 10,
        browser_download_url: 'javascript:alert(1)',
      },
    ],
  });

  expect(normalized.tagName).toBe('v0.14.2');
  expect(normalized.assets).toHaveLength(1);
  expect(normalized.assets[0].name).toBe('GridLock-0.14.2-x86_64.AppImage');
});

test('handles paginated GitHub responses and rate limits without exposing tokens', async () => {
  const calls = [];
  const fakeFetch = async (url) => {
    calls.push(url);
    if (calls.length === 1) {
      return new Response(JSON.stringify([{
        tag_name: 'v0.14.2',
        html_url: 'https://github.com/bnorthern42/GridLock/releases/tag/v0.14.2',
        assets: [],
      }]), {
        status: 200,
        headers: {
          'link': '<https://api.github.com/repos/bnorthern42/GridLock/releases?page=2>; rel="next"',
        },
      });
    }
    return new Response(JSON.stringify([{
      tag_name: 'v0.14.1',
      html_url: 'https://github.com/bnorthern42/GridLock/releases/tag/v0.14.1',
      assets: [],
    }]), {status: 200});
  };

  const {releases, pagesFetched} = await fetchGitHubReleases({
    fetchImpl: fakeFetch,
    token: 'secret-token-value',
  });
  expect(pagesFetched).toBe(2);
  expect(releases.map((r) => r.tagName)).toEqual(['v0.14.2', 'v0.14.1']);

  const rateLimitedFetch = async () => new Response('rate limited', {
    status: 403,
    headers: {'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '12345'},
  });
  await expect(fetchGitHubReleases({
    fetchImpl: rateLimitedFetch,
    token: 'secret-token-value',
  })).rejects.toThrow(/rate limit/i);
});

test('validates release cache and matches only published releases to manifest', () => {
  const cache = validateReleasesCache({
    schemaVersion: 1,
    repository: 'bnorthern42/GridLock',
    syncedAt: '2026-12-08T00:00:00Z',
    releases: [
      {
        tagName: 'v0.14.2',
        name: 'v0.14.2',
        prerelease: false,
        htmlUrl: 'https://github.com/bnorthern42/GridLock/releases/tag/v0.14.2',
        assets: [{
          name: 'GridLock.AppImage',
          size: 123,
          browserDownloadUrl: 'https://github.com/bnorthern42/GridLock/releases/download/v0.14.2/GridLock.AppImage',
        }],
      },
      {
        tagName: 'v0.14.0-rc.1',
        name: 'v0.14.0-rc.1',
        prerelease: true,
        htmlUrl: 'https://github.com/bnorthern42/GridLock/releases/tag/v0.14.0-rc.1',
        assets: [],
      },
    ],
  });

  const manifest = manifestFixture([
    versionRecord('v0.14.0-rc.1'),
    versionRecord('v0.14.1'),
    versionRecord('v0.14.2'),
  ]);
  const updated = matchReleasesWithManifest(manifest, cache.releases);
  expect(updated.latest).toBe('v0.14.2');
  expect(updated.versions.find((v) => v.tag === 'v0.14.1').releaseVerification.status)
      .toBe('unverified');
  expect(updated.versions.find((v) => v.tag === 'v0.14.2').publication.status)
      .toBe('published');
  expect(updated.versions.find((v) => v.tag === 'v0.14.0-rc.1').releaseVerification.status)
      .toBe('verified');
});

test('production sync rejects a restored snapshot when GitHub is unavailable', async () => {
  const {overrides} = gitFixture();
  const config = createProjectConfig(overrides);
  const release = {
    tag_name: 'v0.14.9',
    name: 'Initial headline',
    html_url: 'https://github.com/bnorthern42/GridLock/releases/tag/v0.14.9',
    body: 'Initial release notes.',
  };
  const sync = (record) => syncReleases(config, {
    requireFresh: true,
    fetchImpl: async () => Response.json([record]),
  });
  await sync(release);
  const edited = await sync({
    ...release,
    name: 'Corrected headline',
    body: 'Corrected release notes for the same tag.',
  });
  expect(edited.cache.releases).toMatchObject([{
    tagName: release.tag_name,
    name: 'Corrected headline',
    body: 'Corrected release notes for the same tag.',
  }]);
  const stored = fs.readFileSync(releasesCachePath(config), 'utf8');
  expect(JSON.parse(stored).releases[0].body).toContain('Corrected release notes');
  await expect(syncReleases(config, {
    requireFresh: true,
    fetchImpl: async () => new Response('Unavailable', {status: 503}),
  })).rejects.toThrow('HTTP 503');
  expect(fs.readFileSync(releasesCachePath(config), 'utf8')).toBe(stored);
});
