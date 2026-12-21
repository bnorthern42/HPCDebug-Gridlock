import {expect, test} from '@playwright/test';

import {latestTag} from '../helpers/stable-release.js';

test.describe('Pagefind documentation and C++ Source Reference search', () => {
  test('opens with Ctrl+K, manages focus, and closes with Escape', async ({page}) => {
    await page.goto('/docs/user/quickstart-and-workflows/');
    const trigger = page.getByRole('button', {name: 'Search documentation and API'});
    await expect(trigger).toHaveAttribute('data-hydrated', 'true');

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', {name: 'Search documentation and C++ Source Reference'});
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Search query')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('searches MPI terminology and filters by User Guide, Developer Guide, and version', async ({page}) => {
    await page.goto('/docs/user/quickstart-and-workflows/');
    const trigger = page.getByRole('button', {name: 'Search documentation and API'});
    await expect(trigger).toHaveAttribute('data-hydrated', 'true');
    await trigger.click();

    const dialog = page.getByRole('dialog', {name: 'Search documentation and C++ Source Reference'});
    const input = dialog.getByLabel('Search query');
    await input.fill('MPIR');

    const results = dialog.getByRole('listbox');
    await expect(results).toBeVisible();
    await expect(results.locator('a').first()).toContainText(/MPI/i);

    await dialog.getByRole('button', {name: 'User Guide', exact: true}).click();
    await dialog.getByLabel('Filter by version').selectOption(latestTag);
    await expect(results.locator('a[href^="/docs/user/"]').first()).toBeVisible();
    await expect(results.locator('a[href^="/docs/nightly/"]')).toHaveCount(0);
    await expect(results.locator('a[href^="/docs/latest/"]')).toHaveCount(0);
  });

  test('searches C++ symbols via lazy cpp-symbols.json and navigates via keyboard', async ({page}) => {
    let symbolRequests = 0;
    page.on('request', (req) => {
      if (new URL(req.url()).pathname === '/cpp-symbols.json') {
        symbolRequests++;
      }
    });

    await page.goto('/docs/');
    const trigger = page.getByRole('button', {name: 'Search documentation and API'});
    await expect(trigger).toHaveAttribute('data-hydrated', 'true');
    // Must not fetch /cpp-symbols.json on initial page load.
    expect(symbolRequests).toBe(0);

    await trigger.click();
    const dialog = page.getByRole('dialog', {name: 'Search documentation and C++ Source Reference'});
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', {name: 'C++ Reference', exact: true}).click();
    const input = dialog.getByLabel('Search query');
    await input.fill('DetachablePaneHost');

    const symbolsGroup = dialog.getByRole('group', {name: /C\+\+ & Plugin Symbols/});
    await expect(symbolsGroup).toBeVisible();
    const detachLink = symbolsGroup.locator('a[href="/docs/cpp/gridlock/ui/DetachablePaneHost/"]');
    await expect(detachLink).toBeVisible();
    expect(symbolRequests).toBe(1);

    // Search a C99 plugin header symbol and verify plugin scope badge + direct URL.
    await input.fill('gridlock_plugin_init');
    const pluginLink = symbolsGroup.locator('a[href="/docs/cpp/gridlock_plugin_init/"]');
    await expect(pluginLink).toBeVisible();
    await expect(pluginLink).toContainText('plugin');

    // Keyboard Enter navigates directly to the active symbol result.
    await input.fill('ClangdLspClient');
    await expect(symbolsGroup.locator('a[href="/docs/cpp/gridlock/core/ClangdLspClient/"]')).toBeVisible();
    await input.press('Enter');
    await expect(page).toHaveURL(/\/docs\/cpp\/gridlock\/core\/ClangdLspClient\/$/);
  });

  test('works on mobile viewports', async ({page}) => {
    await page.setViewportSize({width: 375, height: 812});
    await page.goto('/docs/user/quickstart-and-workflows/');
    const trigger = page.getByRole('button', {name: 'Search documentation and API'});
    await expect(trigger).toHaveAttribute('data-hydrated', 'true');
    await trigger.click();

    const dialog = page.getByRole('dialog', {name: 'Search documentation and C++ Source Reference'});
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Search query').fill('Quickstart');
    await expect(dialog.getByRole('listbox').locator('a').first()).toBeVisible();
  });
});
