import {expect, test} from '@playwright/test';

test('switches product captures and inspects the uncropped original', async ({page}) => {
  await page.goto('/');
  const dark = page.locator('a[href$="/mpi-deadlock-dark.webp"]');
  const light = page.locator('a[href$="/mpi-deadlock-light.webp"]');
  await expect(dark).toBeVisible();
  await expect(light).toBeHidden();

  const toggle = page.getByRole('button', {name: 'Switch to light theme'});
  await expect(toggle).toHaveAttribute('data-hydrated', 'true');
  await toggle.click();
  await expect(dark).toBeHidden();
  await expect(light).toBeVisible();
  await light.scrollIntoViewIfNeeded();
  await expect.poll(() => light.locator('img').evaluate((img) =>
    img.naturalWidth > 0 && img.currentSrc.endsWith('.webp'))).toBe(true);

  await light.click();
  const viewer = page.getByRole('dialog', {name: /Image viewer/});
  await expect(viewer).toBeVisible();
  await expect(viewer.getByRole('img')).toHaveAttribute('src', /mpi-deadlock-light\.webp$/);
  await viewer.getByRole('button', {name: 'Zoom in'}).click();
  await expect(viewer).toContainText('135%');
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(light).toBeFocused();
});
