import {expect, test} from '@playwright/test';

test('keeps chapter jumps and image reveals available in the built homepage', async ({page}) => {
  await page.goto('/');
  const chapters = page.getByRole('navigation', {name: 'Homepage chapters'});
  await expect(chapters.getByRole('link', {name: 'Download'})).toHaveCount(0);
  const plugins = chapters.getByRole('link', {name: 'Plugins'});
  await plugins.click();
  await expect(page).toHaveURL(/#plugins$/);
  await expect(page.getByRole('heading', {name: 'Add tools for your domain.'}))
      .toBeInViewport({timeout: 8_000});
  await expect(page.locator('#plugins')).toBeFocused({timeout: 8_000});
  await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'smooth');
  const captures = page.locator('.tour-figures > figure');
  expect(await captures.count()).toBeGreaterThan(15);
  for (const capture of await captures.all()) {
    await expect(capture).toHaveCSS('animation-name', 'capture-entrance');
  }
  await page.emulateMedia({reducedMotion: 'reduce'});
  await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
  await expect(captures.first()).toHaveCSS('animation-name', 'none');
});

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
