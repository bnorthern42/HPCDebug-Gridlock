import {expect, test} from '@playwright/test';

test.describe('Documentation UI and navigation', () => {
  test('renders audit navigation groups, active highlighting, breadcrumbs, and pinned source', async ({page}) => {
    await page.goto('/docs/quickstart-and-workflows/');

    const sidebar = page.getByRole('complementary', {name: 'Documentation sidebar'});
    await expect(sidebar).toBeVisible();

    for (const group of [
      'Get Started',
      'User Guide',
      'Parallel Debugging',
      'Analysis',
      'Plugins',
      'Reference',
      'Project',
    ]) {
      await expect(sidebar.getByRole('button', {name: group})).toBeVisible();
    }

    const activeLink = sidebar.locator('a[aria-current="page"]');
    await expect(activeLink).toHaveText('Quickstart and Workflows');

    const breadcrumb = page.getByRole('navigation', {name: 'Breadcrumb'});
    await expect(breadcrumb).toContainText('Docs');
    await expect(breadcrumb).toContainText('Latest (v0.14.2)');
    await expect(breadcrumb).toContainText('Get Started');
    await expect(breadcrumb).toContainText('Quickstart and Workflows');

    const sourceLink = page.getByRole('link', {name: 'View source'});
    await expect(sourceLink).toHaveAttribute(
        'href',
        /^https:\/\/github\.com\/bnorthern42\/GridLock\/blob\/[0-9a-f]{40}\/docs\/Quickstart-and-Workflows\.md$/,
    );

    const notice = page.getByRole('note');
    await expect(notice).toContainText('latest verified stable documentation');
  });

  test('supports collapsible sidebar groups and previous/next pagination', async ({page}) => {
    await page.goto('/docs/quickstart-and-workflows/');

    const sidebar = page.getByRole('complementary', {name: 'Documentation sidebar'});
    const pluginsButton = sidebar.getByRole('button', {name: 'Plugins'});
    await expect(pluginsButton).toHaveAttribute('aria-expanded', 'false');
    await pluginsButton.click();
    await expect(pluginsButton).toHaveAttribute('aria-expanded', 'true');
    await expect(sidebar.getByRole('link', {name: 'Using Plugins in GridLock'})).toBeVisible();

    const pager = page.getByRole('navigation', {name: 'Document pagination'});
    const nextLink = pager.locator('.docs-pager-next');
    await expect(nextLink).toBeVisible();
    const nextHref = await nextLink.getAttribute('href');
    await nextLink.click();
    await expect(page).toHaveURL(new RegExp(`${nextHref}$`));

    const prevLink = page.getByRole('navigation', {name: 'Document pagination'})
        .locator('.docs-pager-prev');
    await expect(prevLink).toHaveAttribute('href', '/docs/quickstart-and-workflows/');
  });

  test('tracks headings in sticky TOC and copies code blocks', async ({page}) => {
    await page.goto('/docs/quickstart-and-workflows/');

    const toc = page.getByRole('navigation', {name: 'On this page'});
    await expect(toc).toBeVisible();
    const tocLinks = toc.locator('a');
    const count = await tocLinks.count();
    expect(count).toBeGreaterThan(1);

    const secondLink = tocLinks.nth(1);
    await secondLink.click();
    await expect(secondLink).toHaveAttribute('aria-current', 'location');

    const copyButton = page.locator('.docs-article pre .docs-copy-button').first();
    await expect(copyButton).toBeVisible();
    await expect(copyButton).toHaveText('Copy');
    await copyButton.click();
    await expect(copyButton).toHaveText('Copied');
  });

  test('supports mobile navigation drawer', async ({page}) => {
    await page.setViewportSize({width: 375, height: 812});
    await page.goto('/docs/quickstart-and-workflows/');

    const sidebar = page.getByRole('complementary', {name: 'Documentation sidebar'});
    await expect(sidebar).toBeHidden();

    const menuButton = page.getByRole('button', {name: 'Documentation menu'});
    await expect(menuButton).toBeVisible();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    await menuButton.click();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true');

    const mobileNav = page.locator('.docs-mobile-nav');
    await mobileNav.getByRole('link', {name: 'Installation and Building'}).click();
    await expect(page).toHaveURL(/\/docs\/installation-and-building\/$/);
  });
});

test.describe('Version navigation, redirects, and theme selection', () => {
  test('retains current document when switching to a historical version and keeps links pinned', async ({page}) => {
    await page.goto('/docs/quickstart-and-workflows/');

    const sidebar = page.getByRole('complementary', {name: 'Documentation sidebar'});
    const selector = sidebar.getByLabel('Documentation version');
    await expect(selector).toHaveAttribute('data-hydrated', 'true');
    await expect(selector.locator('option[value="nightly"]')).toHaveCount(0);

    await selector.selectOption('v0.14.1');
    await expect(page).toHaveURL(/\/docs\/v0\.14\.1\/quickstart-and-workflows\/$/);

    const provenance = page.locator('.docs-provenance');
    await expect(provenance).toContainText('v0.14.1');

    const internalDocLink = page.locator('.docs-article a[href^="/docs/"]').first();
    await expect(internalDocLink).toHaveAttribute('href', /^\/docs\/v0\.14\.1\//);
  });

  test('handles documents unavailable in another version, versions without docs, and legacy redirects', async ({page}) => {
    await page.goto('/docs/quickstart-and-workflows/');

    const sidebar = page.getByRole('complementary', {name: 'Documentation sidebar'});
    const selector = sidebar.getByLabel('Documentation version');
    await expect(selector).toHaveAttribute('data-hydrated', 'true');
    await selector.selectOption('v0.2.0-beta');
    await expect(page).toHaveURL(/\/docs\/v0\.2\.0-beta\/\?unavailable=quickstart-and-workflows/);

    const status = page.getByRole('status');
    await expect(status).toContainText('quickstart-and-workflows');
    await expect(status).toContainText('v0.2.0-beta');

    await page.goto('/docs/v0.1.0-alpha/');
    await expect(page.getByRole('note')).toContainText('does not include a docs/ directory');

    await page.goto('/docs/v0.2.0-beta/');
    await expect(page.getByRole('note')).toContainText('Sparse historical documentation');

    await page.goto('/docs/latest/');
    await expect(page).toHaveURL(/\/docs\/$/);

    await page.goto('/docs/nightly/quickstart-and-workflows/');
    await expect(page).toHaveURL(/\/docs\/quickstart-and-workflows\/$/);
  });

  test('persists theme selection across documentation navigation', async ({page}) => {
    await page.goto('/docs/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const toggle = page.getByRole('button', {name: 'Switch to light theme'});
    await expect(toggle).toHaveAttribute('data-hydrated', 'true');
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.locator('.docs-directory a').first().click();
    await expect(page).toHaveURL(/\/docs\/.+\/$/);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });
});

test.describe('MrDocs API reference integration', () => {
  test('renders latest stable C++ API index, symbol page, Qt reference link, and version status', async ({page}) => {
    await page.goto('/docs/api/');
    const hasApi = await page.locator('.api-stats').count() > 0;
    if (hasApi) {
      await expect(page.locator('.api-article')).toContainText('gridlock');
      await expect(page.locator('.api-stats')).toContainText('Regular symbols');

      await page.goto('/docs/api/gridlock/core/ClangdLspClient/');
      const article = page.locator('.api-article');
      await expect(article).toContainText('ClangdLspClient');
      await expect(article.locator('a[href^="https://github.com/bnorthern42/GridLock/blob/"]').first())
          .toBeVisible();
      await expect(article.locator('a[href="https://doc.qt.io/qt-6/reference-overview.html"]').first())
          .toBeVisible();
    } else {
      await expect(page.locator('.docs-article')).toContainText('C++ API Reference unavailable');
    }

    await page.goto('/docs/nightly/api/');
    await expect(page).toHaveURL(/\/docs\/api\/$/);

    await page.goto('/docs/v0.14.1/api/');
    await expect(page.locator('.docs-article')).toContainText('not-generated');
  });
});
