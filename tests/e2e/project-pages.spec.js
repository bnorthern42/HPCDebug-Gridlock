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

  test('renders governance pages, legal page, and footer governance links', async ({page}) => {
    for (const [route, expectedHeading, expectedText] of [
      ['/docs/project/contributing/', 'Contributing to HPCDebug.com', 'pnpm test:e2e'],
      ['/docs/project/security/', 'Security Policy', 'v0.18.x'],
      ['/docs/project/accessibility/', 'Accessibility Statement', 'WCAG 2.2 Level AA'],
      ['/docs/project/code-of-conduct/', 'Code of Conduct', 'Contributor Covenant'],
      ['/docs/project/license/', 'License', 'Brad Northern'],
      ['/legal/', 'Privacy & Legal', 'bnorthern42/HPCDebug-Gridlock'],
    ]) {
      await page.goto(route);
      await expect(page.getByRole('heading', {level: 1, name: expectedHeading})).toBeVisible();
      await expect(page.locator('main')).toContainText(expectedText);
    }

    await page.goto('/');
    const footerNav = page.getByRole('navigation', {name: 'Footer navigation'});
    await expect(footerNav.getByRole('link', {name: 'Security'})).toHaveAttribute('href', '/docs/project/security/');
    await expect(footerNav.getByRole('link', {name: 'Accessibility'})).toHaveAttribute('href', '/docs/project/accessibility/');
    await expect(footerNav.getByRole('link', {name: 'License'})).toHaveAttribute('href', '/docs/project/license/');
    await expect(footerNav.getByRole('link', {name: 'Privacy & Legal'})).toHaveAttribute('href', '/legal/');
  });

  test('renders Git, Refactor, and Caliper gallery categories with valid assets', async ({page, request}) => {
    await page.goto('/gallery/');
    await expect(page.getByRole('heading', {name: 'GridLock Screenshot Gallery'})).toBeVisible();

    for (const [catId, label] of [
      ['git', 'Git'],
      ['refactor', 'Refactor'],
      ['caliper', 'Caliper'],
    ]) {
      const btn = page.locator(`[data-category-filter="${catId}"]`);
      await expect(btn).toHaveText(label);
      await btn.click();
      await expect(btn).toHaveAttribute('aria-pressed', 'true');
      const cards = page.locator(`.gallery-card[data-category="${catId}"]:not([hidden])`);
      expect(await cards.count(), `${label} gallery cards`).toBeGreaterThan(0);
      const firstSrc = await cards.first().locator('img').getAttribute('src');
      expect(firstSrc).toMatch(/^\/docs\/assets\/.+\.(webp|png|jpe?g)$/);
      const res = await request.get(firstSrc);
      expect(res.ok(), `${label} asset ${firstSrc}`).toBe(true);
    }
  });
});
