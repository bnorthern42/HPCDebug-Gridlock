import {expect, test} from '@playwright/test';

test.describe('Documentation IA, section switcher, and contextual navigation', () => {
  test('renders three-section /docs/ hub landing page', async ({page}) => {
    await page.goto('/docs/');
    await expect(page.getByRole('heading', {name: 'GridLock Documentation'})).toBeVisible();
    await expect(page.getByRole('link', {name: /User Documentation/})).toHaveAttribute('href', '/docs/user/');
    await expect(page.getByRole('link', {name: /Developer Documentation/})).toHaveAttribute('href', '/docs/developer/');
    await expect(page.getByRole('link', {name: /C\+\+ Source Reference/})).toHaveAttribute('href', '/docs/cpp/');
  });

  test('renders Starlight User Guide sidebar, active highlighting, and pinned source link', async ({page}) => {
    await page.goto('/docs/user/quickstart-and-workflows/');

    const sidebar = page.getByRole('navigation', {name: 'Main', exact: true});
    const activeLink = sidebar.locator('a[aria-current="page"]');
    await expect(activeLink).toBeVisible();
    await expect(activeLink).toHaveText('Quickstart and Workflows');

    const sourceLink = page.locator('a[href^="https://github.com/bnorthern42/GridLock/blob/"]').last();
    await expect(sourceLink).toHaveAttribute(
        'href',
        /^https:\/\/github\.com\/bnorthern42\/GridLock\/blob\/[0-9a-f]{40}\/docs\/Quickstart-and-Workflows\.md$/,
    );
  });

  test('renders Starlight Developer Guide sidebar with C++ Source Reference link', async ({page}) => {
    await page.goto('/docs/developer/plugin-api-hub/');

    const sidebar = page.getByRole('navigation', {name: 'Main', exact: true});
    await expect(sidebar.getByRole('link', {name: 'C++ Reference (src)'})).toHaveAttribute('href', '/docs/cpp/');
    await expect(sidebar.getByRole('link', {name: 'Testing Reference'})).toHaveAttribute('href', '/docs/cpp/testing/');
    await expect(sidebar.getByRole('link', {name: 'Plugin ABI & Headers'})).toHaveAttribute('href', '/docs/cpp/plugin/');
    await expect(sidebar.getByRole('link', {name: 'Lua API Hub'})).toHaveAttribute('href', '/docs/developer/lua-api/');
    await expect(sidebar.getByRole('link', {name: 'Lua Layout API'})).toHaveAttribute('href', '/docs/developer/lua-layout-api/');

    // Old single-page Lua alias redirects cleanly to the Lua API Hub.
    await page.goto('/docs/developer/plugin-lua-api/');
    await expect(page).toHaveURL(/\/docs\/developer\/lua-api\/$/);
    await expect(page.getByRole('main').getByRole('link', {name: 'Lua Layout API'})).toBeVisible();
  });

  test('supports Starlight sidebar navigation and previous/next pagination', async ({page}) => {
    await page.goto('/docs/user/quickstart-and-workflows/');

    const nextLink = page.locator('.pagination-links a[rel="next"]');
    await expect(nextLink).toBeVisible();
    const nextHref = await nextLink.getAttribute('href');
    await nextLink.click();
    await expect(page).toHaveURL(new RegExp(`${nextHref}$`));

    const prevLink = page.locator('.pagination-links a[rel="prev"]');
    await expect(prevLink).toHaveAttribute('href', '/docs/user/quickstart-and-workflows/');
  });

  test('tracks headings in Starlight TOC and copies Expressive Code blocks', async ({page}) => {
    await page.goto('/docs/user/quickstart-and-workflows/');

    const toc = page.getByRole('navigation', {name: 'On this page'});
    await expect(toc).toBeVisible();
    const tocLinks = toc.locator('a');
    expect(await tocLinks.count()).toBeGreaterThan(1);

    const secondLink = tocLinks.nth(1);
    await secondLink.click();
    await expect(secondLink).toHaveAttribute('aria-current', 'true');

    const copyButton = page.locator('.expressive-code .copy button').first();
    await expect(copyButton).toBeVisible();
    await copyButton.click();
  });

  test('supports Starlight mobile navigation drawer', async ({page}) => {
    await page.setViewportSize({width: 375, height: 812});
    await page.goto('/docs/user/quickstart-and-workflows/');

    const menuButton = page.locator('button[popovertarget="starlight__sidebar"]');
    await expect(menuButton).toBeVisible();
    await menuButton.click();

    const sidebar = page.getByRole('navigation', {name: 'Main', exact: true});
    await sidebar.getByRole('link', {name: 'Installation and Building'}).click();
    await expect(page).toHaveURL(/\/docs\/user\/installation-and-building\/$/);
  });
});

test.describe('Version navigation, redirects, and theme selection', () => {
  test('retains current document when switching to a historical version and keeps links pinned', async ({page}) => {
    await page.goto('/docs/v0.14.1/user/quickstart-and-workflows/');

    const sidebar = page.getByRole('complementary', {name: 'Documentation sidebar'});
    const selector = sidebar.getByLabel('Documentation version');
    await expect(selector).toHaveAttribute('data-hydrated', 'true');
    await expect(selector.locator('option[value="nightly"]')).toHaveCount(0);

    const provenance = page.locator('.docs-provenance');
    await expect(provenance).toContainText('v0.14.1');

    const internalDocLink = page.locator('.docs-article a[href^="/docs/"]').first();
    await expect(internalDocLink).toHaveAttribute('href', /^\/docs\/v0\.14\.1\//);

    await selector.selectOption('latest');
    await expect(page).toHaveURL(/\/docs\/user\/quickstart-and-workflows\/$/);
  });

  test('handles unavailable documents, sparse historical versions, and legacy redirects', async ({page}) => {
    await page.goto('/docs/v0.14.1/user/quickstart-and-workflows/');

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

  test('persists theme selection across homepage, docs hub, and Starlight guides', async ({page}) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const toggle = page.getByRole('button', {name: 'Switch to light theme'});
    await expect(toggle).toHaveAttribute('data-hydrated', 'true');
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.goto('/docs/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.goto('/docs/user/quickstart-and-workflows/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('[data-doc-theme="light"]').first()).toBeVisible();
    await expect(page.locator('[data-doc-theme="dark"]').first()).toBeHidden();

    const darkToggle = page.getByRole('button', {name: 'Switch to dark theme'});
    await expect(darkToggle).toHaveAttribute('data-hydrated', 'true');
    await darkToggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('[data-doc-theme="dark"]').first()).toBeVisible();
    await expect(page.locator('[data-doc-theme="light"]').first()).toBeHidden();

    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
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

  test('renders nested MrDocs sidebar with auto-expand, live filter, view modes, and detail toggle', async ({page}) => {
    await page.goto('/docs/cpp/gridlock/core/execution/TriggerScope/');
    const sidebar = page.getByRole('complementary', {name: 'C++ Source Reference navigation'});
    const treeRoot = sidebar.locator('[data-manifest-loaded="true"]');
    await expect(treeRoot).toBeVisible({timeout: 10000});

    // Ancestor path and Types sub-group auto-expand with active TriggerScope highlighted.
    const activeSym = treeRoot.locator('a[aria-current="page"]');
    await expect(activeSym).toBeVisible();
    await expect(activeSym).toContainText('TriggerScope');

    // detail namespaces are excluded from latest MrDocs output; checkbox still persists preference.
    await expect(treeRoot.locator('[data-namespace="gridlock::core::detail"]')).toHaveCount(0);
    const hideDetail = treeRoot.getByRole('checkbox');
    await expect(hideDetail).toBeChecked();
    await hideDetail.uncheck();
    await expect(hideDetail).not.toBeChecked();
    await expect(treeRoot.locator('[data-namespace="gridlock::core::detail"]')).toHaveCount(0);

    // Live filter narrows tree, highlights matches, and Esc resets it.
    const filterInput = treeRoot.getByLabel('Filter symbols');
    await filterInput.fill('ActionPipeline');
    await expect(treeRoot.locator('mark').first()).toContainText('ActionPipeline');
    await filterInput.press('Escape');
    await expect(filterInput).toHaveValue('');

    // Switching view modes updates layout and persists across reload.
    await treeRoot.getByRole('button', {name: 'By Kind'}).click();
    await expect(treeRoot.getByRole('button', {name: 'By Kind'})).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    const reloadedRoot = page.locator('[data-manifest-loaded="true"]');
    await expect(reloadedRoot.getByRole('button', {name: 'By Kind'})).toHaveAttribute('aria-pressed', 'true');
    await expect(reloadedRoot.getByRole('checkbox')).not.toBeChecked();

    // Switch to Flat mode cleanly, then return to Tree mode.
    await reloadedRoot.getByRole('button', {name: 'Flat'}).click();
    await expect(reloadedRoot.getByRole('button', {name: 'Flat'})).toHaveAttribute('aria-pressed', 'true');
    await reloadedRoot.getByRole('button', {name: 'Tree'}).click();
    await expect(reloadedRoot.getByRole('button', {name: 'Tree'})).toHaveAttribute('aria-pressed', 'true');

    // Verify plugin scope shows only ./include headers (no src gridlock::core leak, no C99 label).
    await page.goto('/docs/cpp/plugin/');
    const pluginSidebar = page.getByRole('complementary', {name: 'C++ Source Reference navigation'});
    await expect(pluginSidebar).not.toContainText('Plugin C99 ABI');
    const pluginTree = pluginSidebar.locator('[data-manifest-loaded="true"][data-scope="plugin"]');
    await expect(pluginTree).toBeVisible({timeout: 10000});
    await expect(pluginTree.locator('[data-namespace="include/gridlock/plugin_api.h"]')).toBeVisible();
    await expect(pluginTree.locator('[data-namespace="gridlock::core"]')).toHaveCount(0);

    // Verify plugin header symbol page renders full MrDocs Doxygen docs + plugin sidebar scope.
    await page.goto('/docs/cpp/gridlock_plugin_init/');
    const initArticle = page.locator('.api-article');
    await expect(initArticle).toContainText('Required plugin initialization entrypoint exported by every native plugin.');
    await expect(initArticle).toContainText('Called once on the host GUI thread immediately after dlopen.');
    await expect(initArticle).toContainText('GRIDLOCK_ERR_ABI_MISMATCH');
    await expect(initArticle).toContainText('host [in]');
    await expect(initArticle).toContainText('out_desc [out]');
    await expect(initArticle).toContainText('GRIDLOCK_OK');
    await expect(page.locator('[data-manifest-loaded="true"][data-scope="plugin"]')).toBeVisible({timeout: 10000});

    // Verify legacy /docs/cpp/plugin-abi/ redirects to /docs/cpp/plugin/.
    await page.goto('/docs/cpp/plugin-abi/');
    await expect(page).toHaveURL(/\/docs\/cpp\/plugin\/$/);

    // Verify testing scope is populated with C++ suites, harnesses, and E2E JS scripts.
    await page.goto('/docs/cpp/testing/');
    const testingTree = page.locator('[data-manifest-loaded="true"][data-scope="testing"]');
    await expect(testingTree).toBeVisible({timeout: 10000});
    await expect(testingTree.locator('[data-namespace="gridlock::core"]')).toHaveCount(0);
    await expect(testingTree.locator('[data-namespace="include/gridlock/plugin_api.h"]')).toHaveCount(0);
    await expect(testingTree).toContainText('C++ Unit & Integration Suites');
    await expect(testingTree).toContainText('Test Harnesses & Fixtures');
    await expect(testingTree).toContainText('E2E JS Test Scripts');
    await expect(testingTree.locator('[data-namespace="scripts/e2e_cli_suite.mjs"]')).toBeVisible();
    await expect(testingTree.locator('[data-namespace="tests/e2e/phase0_probe.py"]')).toBeVisible();

    // Verify sidebar scroll persists across same-scope navigation and resets on section switch.
    const testingAside = page.getByRole('complementary', {name: 'C++ Source Reference navigation'});
    await testingAside.evaluate((el) => {
      el.scrollTop = 320;
    });
    const scrolledBefore = await testingAside.evaluate((el) => el.scrollTop);
    expect(scrolledBefore).toBeGreaterThan(100);
    await testingTree.locator('[data-namespace="scripts/e2e_cli_suite.mjs"] a').click();
    await expect(page).toHaveURL(/\/docs\/cpp\/testing\/scripts\/e2e_cli_suite\/$/);
    await expect(page.locator('.api-article')).toContainText('cli/help-banner');
    await expect(page.locator('.api-article')).toContainText('--filter');
    const scrolledAfter = await testingAside.evaluate((el) => el.scrollTop);
    expect(scrolledAfter).toBeGreaterThan(100);

    // Switching top-level section resets sidebar scroll to 0.
    await testingAside.getByRole('link', {name: /plugin · Public Headers/}).click();
    await expect(page).toHaveURL(/\/docs\/cpp\/plugin\/$/);
    const resetTop = await page.getByRole('complementary', {name: 'C++ Source Reference navigation'})
        .evaluate((el) => el.scrollTop);
    expect(resetTop).toBe(0);
  });
});
