import {expect, test} from '@playwright/test';

import {latestTag} from '../helpers/stable-release.js';
import {readRoadmapSnapshot} from '../../tooling/commands/roadmap.js';
import {roadmapSnapshotPath} from '../../config/roadmap.js';
import {loadReleasesCache} from '../../src/content/releases.js';
import {renderGitHubMarkdown} from '../../tooling/lib/github/markdown.js';

test.describe('Downloads and project pages', () => {
  test('renders verified releases and interactive asset selection on /download/', async ({page}) => {
    await page.goto('/download/');
    await expect(page.getByRole('heading', {name: 'Download GridLock'})).toBeVisible();
    await expect(page.getByRole('link', {name: `Latest stable: ${latestTag}`, exact: true})).toBeVisible();

    const select = page.getByLabel('Select release');
    await expect(select).toHaveAttribute('data-hydrated', 'true');
    await expect(page.getByRole('heading', {name: 'AppImage', exact: true}).first()).toBeVisible();
    await expect(page.getByRole('heading', {name: 'AppImage + Tutorials', exact: true}).first()).toBeVisible();
    await expect(page.getByRole('heading', {name: 'Debian / Ubuntu', exact: true}).first()).toBeVisible();
    await expect(page.getByText(`GridLock-${latestTag.slice(1)}-x86_64.AppImage`, {exact: true}).first()).toBeVisible();
    await expect(page.getByText(`GridLock-${latestTag.slice(1)}-aarch64.AppImage`, {exact: true}).first()).toBeVisible();
    await expect(page.getByText(`GridLock-${latestTag.slice(1)}-Tutorials-aarch64.AppImage`, {exact: true}).first()).toBeVisible();
    await expect(page.getByText(`gridlock_${latestTag.slice(1)}_arm64.deb`, {exact: true}).first()).toBeVisible();
    await expect(page.getByRole('link', {name: /SHA-256 checksum/}).first()).toBeVisible();

    const armFilter = page.getByRole('button', {name: /ARM64 \(aarch64\)/});
    await armFilter.click();
    await expect(armFilter).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText(`gridlock_${latestTag.slice(1)}_arm64.deb`, {exact: true}).first()).toBeVisible();
    await expect(page.locator('article', {hasText: `GridLock-${latestTag.slice(1)}-x86_64.AppImage`})).toHaveCount(0);

    await select.selectOption('v0.14.1');
    await expect(page.getByText('GridLock-0.14.1-x86_64.AppImage', {exact: true}).first()).toBeVisible();
  });

  test('renders blog index and post from Astro content collection', async ({page}) => {
    await page.goto('/blog/');
    await expect(page.getByRole('heading', {name: 'Development updates'})).toBeVisible();
    await page.getByRole('link', {name: /HPCDebug\.com Documentation & Release Portal/}).click();
    await expect(page).toHaveURL(/\/blog\/hpcdebug-portal-launch\/$/);
    await expect(page.getByRole('heading', {name: 'HPCDebug.com Documentation & Release Portal'}))
        .toBeVisible();
  });

  test('renders read-only GitHub issue tracker on /issues/', async ({page}) => {
    await page.goto('/issues/');
    await expect(page.getByRole('heading', {name: 'GridLock Issues'})).toBeVisible();
    await expect(page.getByRole('link', {name: 'Report an Issue'})).toBeVisible();
    await expect(page.getByRole('tab', {name: /Open/})).toBeVisible();
    await expect(page.getByRole('tab', {name: /Closed/})).toBeVisible();
    await expect(page.getByText(/Read-only mirror/)).toBeVisible();
  });

  test('publishes editorial entries from the synchronized release snapshot', async ({page}) => {
    const {releases, repository} = loadReleasesCache();
    expect(releases.length).toBeGreaterThan(0);
    await page.goto('/changelog/');

    const entries = page.locator('main article.release-entry');
    await expect(entries).toHaveCount(releases.length);
    await expect(page.getByRole('heading', {name: 'Timepoints survive a restart'})).toBeVisible();

    for (const release of releases) {
      const id = `release-${encodeURIComponent(release.tagName)}`;
      const entry = page.locator(`article[id="${id}"]`);
      const original = entry.locator('.release-original');
      const {html} = renderGitHubMarkdown(release.body, {
        repository,
        ref: encodeURIComponent(release.tagName),
        anchorPrefix: `${id}-`,
        linkIssues: false,
      });
      if (html) {
        expect(await original.evaluate((node, expected) => {
          const document = new DOMParser().parseFromString(expected, 'text/html');
          return node.innerHTML === document.body.innerHTML;
        }, html), id).toBe(true);
      } else {
        await expect(entry).toContainText('without written notes');
      }
    }
    const latest = page.locator('[id="release-v0.14.2"]');
    await latest.getByText('Full release notes', {exact: true}).click();
    await expect(latest.locator('.release-original')).toBeVisible();
  });

  test('publishes the synchronized workbook with provenance and its Markdown inventory', async ({page, request}) => {
    const snapshot = readRoadmapSnapshot(roadmapSnapshotPath);
    expect(snapshot).not.toBeNull();
    await page.goto('/roadmap/');
    await expect(page.locator('.engineering-source time').first())
        .toHaveAttribute('datetime', snapshot.syncedAt);
    const source = page.getByRole('navigation', {name: 'Roadmap sources and documentation'});
    await expect(source.getByRole('link', {name: 'Google Sheets workbook'}))
        .toHaveAttribute('href', snapshot.source.url);
    const response = await request.get('/roadmap/capabilities.md');
    expect(response.ok()).toBe(true);
    expect(await response.text()).toContain(
        `${snapshot.content.summary.total} tracked capabilities`);
  });

  test('renders imported changelog and contributing pages with provenance', async ({page}) => {
    for (const [route, expectedHeading] of [
      ['/changelog/', /Changelog/i],
      ['/contributing/', /Contributing/i],
    ]) {
      await page.goto(route);
      await expect(page.locator('.docs-provenance')).toContainText('Imported from upstream');
      await expect(page.locator('.docs-article h1').first()).toContainText(expectedHeading);
    }
  });
});
