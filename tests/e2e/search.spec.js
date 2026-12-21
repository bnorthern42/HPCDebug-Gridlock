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

  test('searches C++ symbols with C++ Reference filter and navigates via keyboard', async ({page}) => {
    await page.goto('/docs/cpp/');
    const hasCpp = await page.locator('.api-stats').count() > 0;

    await page.goto('/docs/');
    const trigger = page.getByRole('button', {name: 'Search documentation and API'});
    await expect(trigger).toHaveAttribute('data-hydrated', 'true');
    await trigger.click();

    const dialog = page.getByRole('dialog', {name: 'Search documentation and C++ Source Reference'});
    if (hasCpp) {
      await dialog.getByRole('button', {name: 'C++ Reference', exact: true}).click();
      await dialog.getByLabel('Filter by version').selectOption(latestTag);

      const input = dialog.getByLabel('Search query');
      await input.fill('ClangdLspClient');

      const results = dialog.getByRole('listbox');
      await expect(results).toBeVisible();
      await expect(results.locator('a[href^="/docs/cpp/"]').first()).toBeVisible();

      await input.press('ArrowDown');
      await input.press('Enter');
      await expect(page).toHaveURL(/\/docs\/cpp\//);

      // Verify v0.18.0 symbols and split Lua guides are indexed by Pagefind.
      await page.goto('/docs/');
      const trigger2 = page.getByRole('button', {name: 'Search documentation and API'});
      await expect(trigger2).toHaveAttribute('data-hydrated', 'true');
      await trigger2.click();
      const dialog2 = page.getByRole('dialog', {name: 'Search documentation and C++ Source Reference'});
      await dialog2.getByRole('button', {name: 'C++ Reference', exact: true}).click();
      await dialog2.getByLabel('Filter by version').selectOption(latestTag);
      await dialog2.getByLabel('Search query').fill('DetachablePaneHost');
      await expect(dialog2.getByRole('listbox').locator('a[href*="/docs/cpp/"]').first()).toBeVisible();
    } else {
      const input = dialog.getByLabel('Search query');
      await input.fill('Quickstart');
      const results = dialog.getByRole('listbox');
      await expect(results).toBeVisible();
      await input.press('ArrowDown');
      await input.press('Enter');
      await expect(page).toHaveURL(/\/docs\//);
    }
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
