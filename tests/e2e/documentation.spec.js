import {expect, test} from '@playwright/test';

test.describe('Documentation IA, section switcher, and contextual navigation', () => {
  test('renders three-section /docs/ hub landing page', async ({page}) => {
    await page.goto('/docs/');
    await expect(page.getByRole('heading', {name: 'GridLock Documentation'})).toBeVisible();
    await expect(page.getByRole('link', {name: /User Documentation/})).toHaveAttribute('href', '/docs/user/');
    await expect(page.getByRole('link', {name: /Developer Documentation/})).toHaveAttribute('href', '/docs/developer/');
    await expect(page.getByRole('link', {name: /C\+\+ Source Reference/})).toHaveAttribute('href', '/docs/cpp/');
  });

  test('renders User Guide contextual sidebar, active highlighting, breadcrumbs, and pinned source', async ({page}) => {
    await page.goto('/docs/user/quickstart-and-workflows/');

    const sectionNav = page.getByRole('navigation', {name: 'Documentation sections'});
    await expect(sectionNav.getByRole('link', {name: 'User Guide'})).toHaveAttribute('aria-current', 'page');
    await expect(sectionNav.getByRole('link', {name: 'Developer Guide'})).toHaveAttribute('href', '/docs/developer/');
    await expect(sectionNav.getByRole('link', {name: 'C++ Reference'})).toHaveAttribute('href', '/docs/cpp/');

    const sidebar = page.getByRole('complementary', {name: 'Documentation sidebar'});
    await expect(sidebar).toBeVisible();
    await expect(sidebar.getByRole('button', {name: 'Getting Started'})).toBeVisible();
    await expect(sidebar.getByRole('button', {name: 'MPI and Parallel Debugging'})).toBeVisible();
    // Developer-only categories must not clutter the User Guide sidebar.
    await expect(sidebar.getByRole('button', {name: 'Plugin Development'})).toHaveCount(0);

    const activeLink = sidebar.locator('a[aria-current="page"]');
    await expect(activeLink).toHaveText('Quickstart and Workflows');

    const breadcrumb = page.getByRole('navigation', {name: 'Breadcrumb'});
    await expect(breadcrumb).toContainText('Docs');
    await expect(breadcrumb).toContainText('User Guide');
    await expect(breadcrumb).toContainText('Getting Started');
    await expect(breadcrumb).toContainText('Quickstart and Workflows');

    const sourceLink = page.getByRole('link', {name: 'View source'});
    await expect(sourceLink).toHaveAttribute(
        'href',
        /^https:\/\/github\.com\/bnorthern42\/GridLock\/blob\/[0-9a-f]{40}\/docs\/Quickstart-and-Workflows\.md$/,
    );

    const notice = page.locator('.docs-version-notice');
    await expect(notice).toContainText('latest verified stable documentation');
  });

  test('renders Developer Guide contextual sidebar with C++ Source Reference link', async ({page}) => {
    await page.goto('/docs/developer/plugin-api-hub/');

    const sidebar = page.getByRole('complementary', {name: 'Documentation sidebar'});
    await expect(sidebar.getByRole('button', {name: 'Plugin Development'})).toBeVisible();
    await expect(sidebar.getByRole('button', {name: 'Contributing'})).toBeVisible();
    await expect(sidebar.getByRole('link', {name: 'C++ Source Reference'})).toHaveAttribute('href', '/docs/cpp/');
    // User-only categories must not clutter the Developer Guide sidebar.
    await expect(sidebar.getByRole('button', {name: 'MPI and Parallel Debugging'})).toHaveCount(0);
  });

  test('supports collapsible sidebar groups and previous/next pagination', async ({page}) => {
    await page.goto('/docs/user/quickstart-and-workflows/');

    const sidebar = page.getByRole('complementary', {name: 'Documentation sidebar'});
    const mpiButton = sidebar.getByRole('button', {name: 'MPI and Parallel Debugging'});
    await expect(mpiButton).toHaveAttribute('aria-expanded', 'false');
    await mpiButton.click();
    await expect(mpiButton).toHaveAttribute('aria-expanded', 'true');
    await expect(sidebar.getByRole('link', {name: 'Server Rack View'})).toBeVisible();

    const pager = page.getByRole('navigation', {name: 'Document pagination'});
    const nextLink = pager.locator('.docs-pager-next');
    await expect(nextLink).toBeVisible();
    const nextHref = await nextLink.getAttribute('href');
    await nextLink.click();
    await expect(page).toHaveURL(new RegExp(`${nextHref}$`));

    const prevLink = page.getByRole('navigation', {name: 'Document pagination'})
        .locator('.docs-pager-prev');
    await expect(prevLink).toHaveAttribute('href', '/docs/user/quickstart-and-workflows/');
  });

  test('tracks headings in sticky TOC and copies code blocks', async ({page}) => {
    await page.goto('/docs/user/quickstart-and-workflows/');

    const toc = page.getByRole('navigation', {name: 'On this page'});
    await expect(toc).toBeVisible();
    const tocLinks = toc.locator('a');
    expect(await tocLinks.count()).toBeGreaterThan(1);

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
    await page.goto('/docs/user/quickstart-and-workflows/');

    const sidebar = page.getByRole('complementary', {name: 'Documentation sidebar'});
    await expect(sidebar).toBeHidden();

    const menuButton = page.getByRole('button', {name: 'Documentation menu'});
    await expect(menuButton).toBeVisible();
    await menuButton.click();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true');

    const mobileNav = page.locator('.docs-mobile-nav');
    await mobileNav.getByRole('button', {name: 'Installation'}).click();
    await mobileNav.getByRole('link', {name: 'Installation and Building'}).click();
    await expect(page).toHaveURL(/\/docs\/user\/installation-and-building\/$/);
  });
});

test.describe('Version navigation, redirects, and theme selection', () => {
  test('retains current document when switching to a historical version and keeps links pinned', async ({page}) => {
    await page.goto('/docs/user/quickstart-and-workflows/');

    const sidebar = page.getByRole('complementary', {name: 'Documentation sidebar'});
    const selector = sidebar.getByLabel('Documentation version');
    await expect(selector).toHaveAttribute('data-hydrated', 'true');
    await expect(selector.locator('option[value="nightly"]')).toHaveCount(0);

    await selector.selectOption('v0.14.1');
    await expect(page).toHaveURL(/\/docs\/v0\.14\.1\/user\/quickstart-and-workflows\/$/);

    const provenance = page.locator('.docs-provenance');
    await expect(provenance).toContainText('v0.14.1');

    const internalDocLink = page.locator('.docs-article a[href^="/docs/"]').first();
    await expect(internalDocLink).toHaveAttribute('href', /^\/docs\/v0\.14\.1\//);
  });

  test('handles unavailable documents, sparse historical versions, and legacy redirects', async ({page}) => {
    await page.goto('/docs/user/quickstart-and-workflows/');

    const sidebar = page.getByRole('complementary', {name: 'Documentation sidebar'});
    const selector = sidebar.getByLabel('Documentation version');
    await expect(selector).toHaveAttribute('data-hydrated', 'true');
    await selector.selectOption('v0.2.0-beta');
    await expect(page).toHaveURL(/\/docs\/v0\.2\.0-beta\/user\/\?unavailable=user%2Fquickstart-and-workflows/);

    const status = page.getByRole('status');
    await expect(status).toContainText('v0.2.0-beta');

    await page.goto('/docs/v0.1.0-alpha/user/');
    await expect(page.getByRole('note')).toContainText('does not include a docs/ directory');

    await page.goto('/docs/v0.2.0-beta/user/');
    await expect(page.getByRole('note')).toContainText('Sparse historical documentation');

    // Legacy redirects
    await page.goto('/docs/latest/');
    await expect(page).toHaveURL(/\/docs\/$/);

    await page.goto('/docs/quickstart-and-workflows/');
    await expect(page).toHaveURL(/\/docs\/user\/quickstart-and-workflows\/$/);

    await page.goto('/docs/nightly/quickstart-and-workflows/');
    await expect(page).toHaveURL(/\/docs\/user\/quickstart-and-workflows\/$/);
  });

  test('persists theme selection across documentation navigation', async ({page}) => {
    await page.goto('/docs/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const toggle = page.getByRole('button', {name: 'Switch to light theme'});
    await expect(toggle).toHaveAttribute('data-hydrated', 'true');
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.getByRole('link', {name: /User Documentation/}).click();
    await expect(page).toHaveURL(/\/docs\/user\/$/);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });
});

test.describe('MrDocs C++ Source Reference integration', () => {
  test('renders /docs/cpp/, symbol pages, Qt reference links, and legacy /docs/api/ redirects', async ({page}) => {
    await page.goto('/docs/cpp/');
    const hasCpp = await page.locator('.api-stats').count() > 0;
    if (hasCpp) {
      await expect(page.locator('.api-article')).toContainText('gridlock');
      await expect(page.locator('.api-stats')).toContainText('Namespaces');

      await page.goto('/docs/cpp/gridlock/core/ClangdLspClient/');
      const article = page.locator('.api-article');
      await expect(article).toContainText('ClangdLspClient');
      await expect(article.locator('a[href^="https://github.com/bnorthern42/GridLock/blob/"]').first())
          .toBeVisible();
      await expect(article.locator('a[href="https://doc.qt.io/qt-6/reference-overview.html"]').first())
          .toBeVisible();

      // Legacy symbol-level /docs/api/ redirect
      await page.goto('/docs/api/gridlock/core/ClangdLspClient/');
      await expect(page).toHaveURL(/\/docs\/cpp\/gridlock\/core\/ClangdLspClient\/$/);
    } else {
      await expect(page.locator('.docs-article')).toContainText('C++ Source Reference unavailable');
    }

    await page.goto('/docs/api/');
    await expect(page).toHaveURL(/\/docs\/cpp\/$/);

    await page.goto('/docs/nightly/api/');
    await expect(page).toHaveURL(/\/docs\/cpp\/$/);

    await page.goto('/docs/v0.14.1/cpp/');
    await expect(page.locator('.docs-article')).toContainText('not-generated');
  });
});
