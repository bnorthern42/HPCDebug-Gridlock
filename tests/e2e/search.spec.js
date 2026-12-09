import {expect, test} from '@playwright/test';

test.describe('Pagefind documentation and API search', () => {
  test('opens with Ctrl+K, manages focus, and closes with Escape', async ({page}) => {
    await page.goto('/docs/nightly/quickstart-and-workflows/');
    const trigger = page.getByRole('button', {name: 'Search documentation and API'});
    await expect(trigger).toHaveAttribute('data-hydrated', 'true');

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', {name: 'Search documentation and C++ API'});
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Search query')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('searches MPI terminology and filters by Docs vs C++ API and version', async ({page}) => {
    await page.goto('/docs/nightly/quickstart-and-workflows/');
    const trigger = page.getByRole('button', {name: 'Search documentation and API'});
    await expect(trigger).toHaveAttribute('data-hydrated', 'true');
    await trigger.click();

    const dialog = page.getByRole('dialog', {name: 'Search documentation and C++ API'});
    const input = dialog.getByLabel('Search query');
    await input.fill('MPIR');

    const results = dialog.getByRole('listbox');
    await expect(results).toBeVisible();
    await expect(results.locator('a').first()).toContainText(/MPI/i);

    await dialog.getByRole('button', {name: 'Docs', exact: true}).click();
    await expect(results.locator('a[href^="/docs/nightly/"]').first()).toBeVisible();

    await dialog.getByLabel('Filter by version').selectOption('v0.14.2');
    await expect(results.locator('a[href^="/docs/v0.14.2/"]').first()).toBeVisible();
    await expect(results.locator('a[href^="/docs/latest/"]')).toHaveCount(0);
  });

  test('searches C++ symbols with API filter and navigates via keyboard', async ({page}) => {
    await page.goto('/docs/nightly/api/');
    const hasApi = await page.locator('.api-stats').count() > 0;

    await page.goto('/docs/');
    const trigger = page.getByRole('button', {name: 'Search documentation and API'});
    await expect(trigger).toHaveAttribute('data-hydrated', 'true');
    await trigger.click();

    const dialog = page.getByRole('dialog', {name: 'Search documentation and C++ API'});
    if (hasApi) {
      await dialog.getByRole('button', {name: 'C++ API', exact: true}).click();
      await dialog.getByLabel('Filter by version').selectOption('nightly');

      const input = dialog.getByLabel('Search query');
      await input.fill('ClangdLspClient');

      const results = dialog.getByRole('listbox');
      await expect(results).toBeVisible();
      await expect(results.locator('a[href*="/docs/nightly/api/"]').first()).toBeVisible();

      await input.press('ArrowDown');
      await input.press('Enter');
      await expect(page).toHaveURL(/\/docs\/nightly\/api\//);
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
    await page.goto('/docs/nightly/quickstart-and-workflows/');
    const trigger = page.getByRole('button', {name: 'Search documentation and API'});
    await expect(trigger).toHaveAttribute('data-hydrated', 'true');
    await trigger.click();

    const dialog = page.getByRole('dialog', {name: 'Search documentation and C++ API'});
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Search query').fill('Quickstart');
    await expect(dialog.getByRole('listbox').locator('a').first()).toBeVisible();
  });
});
