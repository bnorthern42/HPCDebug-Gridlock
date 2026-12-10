import {expect, test} from '@playwright/test';

test('explores parallel debugging with the keyboard and opens the original capture', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/');
  const showcase = page.locator('#parallel .product-showcase');
  const firstTab = showcase.getByRole('tab', {name: 'Deadlock Analyzer'});
  await firstTab.scrollIntoViewIfNeeded();
  await expect(showcase.locator('xpath=ancestor::astro-island[1]'))
      .not.toHaveAttribute('ssr', '');
  await firstTab.focus();
  await firstTab.press('ArrowRight');
  const selected = showcase.getByRole('tab', {name: 'Server Rack'});
  await expect(selected).toHaveAttribute('aria-selected', 'true');
  await expect(selected).toBeFocused();
  await expect(showcase.getByRole('link', {name: 'Server Rack guide'}))
      .toHaveAttribute('href', '/docs/user/server-rack-view/');
  await showcase.getByRole('link', {name: /Inspect full screenshot/}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('wraps mobile install commands and copies the exact text', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/download/');
  const command = page.locator('pre').first();
  const copy = page.getByRole('button', {name: 'Copy install command'}).first();
  await expect(command).toBeVisible();
  expect(await command.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
      await command.evaluate((el) => el.clientWidth));
  await copy.click();
  await expect(copy.getByText('Copied')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      await command.locator('code').textContent());
});
