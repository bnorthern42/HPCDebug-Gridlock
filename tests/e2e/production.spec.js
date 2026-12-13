import {expect, test} from '@playwright/test';

test.describe('Production metadata, accessibility, and assets', () => {
  test('serves SEO metadata, canonical URLs, Open Graph tags, favicon, robots.txt, sitemap, and 404', async ({page, request}) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/icon.png');
    const favicon = await request.get('/icon.png');
    const brand = await request.get(await page.locator('.site-header .brand-icon').getAttribute('src'));
    expect(favicon.ok()).toBe(true);
    expect(brand.ok()).toBe(true);
    expect(await brand.body()).toEqual(await favicon.body());
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://hpcdebug.com/');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /GridLock/);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://hpcdebug.com/');
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');

    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain('Sitemap: https://hpcdebug.com/sitemap-index.xml');

    const sitemap = await request.get('/sitemap-index.xml');
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain('https://hpcdebug.com/sitemap-0.xml');

    const notFound = await page.goto('/nonexistent-route-check/');
    expect(notFound?.status()).toBe(404);
    await expect(page.getByRole('heading', {name: 'Page not found'})).toBeVisible();
  });

  test('verifies skip link, image alt attributes, and mobile layout without horizontal overflow', async ({page}) => {
    for (const route of ['/', '/docs/', '/docs/user/quickstart-and-workflows/', '/docs/developer/', '/docs/cpp/', '/download/', '/blog/']) {
      await page.setViewportSize({width: 375, height: 812});
      await page.goto(route);

      const skip = page.getByRole('link', {name: 'Skip to content'}).first();
      await expect(skip).toHaveAttribute('href', /^#(main|_top)$/);

      const overflow = await page.evaluate(() =>
        document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow, `Horizontal overflow on ${route}`).toBe(false);

      const missingAlt = await page.evaluate(() =>
        [...document.querySelectorAll('img')].filter((img) => !img.hasAttribute('alt')).length);
      expect(missingAlt, `Missing alt on ${route}`).toBe(0);
    }
  });
});
