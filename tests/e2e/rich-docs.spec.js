import {expect, test} from '@playwright/test';

const MERMAID_ROUTES = [
  {route: '/docs/developer/developer-architecture-and-testing/', expected: 1},
  {route: '/docs/user/mpi-diagnostics-and-hpc-analysis/', expected: 1},
  {route: '/docs/developer/plugin-api-hub/', expected: 1},
  {route: '/docs/developer/plugin-architecture-and-lifecycle/', expected: 2},
  {route: '/docs/developer/plugin-cpp23-api/', expected: 1},
  {route: '/docs/user/server-rack-view/', expected: 1},
];

test.describe('Rich Markdown: YouTube embeds, GitHub alerts, and Mermaid diagrams', () => {
  test('renders GDB YouTube tutorial gallery with click-to-play privacy-enhanced facade', async ({page}) => {
    await page.goto('/docs/user/gdb-reference/');

    const gallery = page.locator('.yt-gallery').first();
    await expect(gallery).toBeVisible();
    const cards = page.locator('[data-youtube-embed="true"]');
    expect(await cards.count()).toBeGreaterThanOrEqual(5);

    // No YouTube iframe should load before user interaction.
    await expect(page.locator('iframe[src*="youtube"]')).toHaveCount(0);

    // Clicking the first facade loads youtube-nocookie.com iframe.
    await cards.first().getByRole('button', {name: /Play video:/}).click();
    const iframe = cards.first().locator('iframe');
    await expect(iframe).toBeVisible();
    await expect(iframe).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}/);

    // Verify [!TIP] alert rendered as Starlight aside without raw marker.
    await expect(page.locator('.starlight-aside--tip').first()).toBeVisible();
    await expect(page.locator('.sl-markdown-content')).not.toContainText('[!TIP]');
  });

  test('renders all five GitHub Markdown alert types without raw markers', async ({page}) => {
    await page.goto('/docs/user/plugins/');
    await expect(page.locator('.starlight-aside--tip').first()).toBeVisible();
    await expect(page.locator('.starlight-aside--note').first()).toBeVisible();
    await expect(page.locator('.starlight-aside--caution').first()).toBeVisible();
    await expect(page.locator('.starlight-aside--danger').first()).toBeVisible();
    await expect(page.locator('.sl-markdown-content')).not.toContainText(/\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/);

    await page.goto('/docs/user/memory-reverse-engineering-and-profiling/');
    await expect(page.locator('.starlight-aside--note').first()).toBeVisible();
  });

  test('renders every Mermaid diagram in the corpus and supports interactive viewer', async ({page}) => {
    for (const {route, expected} of MERMAID_ROUTES) {
      await page.goto(route);
      const rendered = page.locator('[data-mermaid-rendered="true"]');
      await expect(rendered).toHaveCount(expected, {timeout: 15000});
      for (let i = 0; i < expected; i++) {
        await expect(rendered.nth(i).locator('svg').first()).toBeVisible();
      }
      await expect(page.locator('[role="alert"]')).toHaveCount(0);
    }

    // Verify interactive viewer modal (expand, zoom, Escape).
    await page.goto('/docs/developer/developer-architecture-and-testing/');
    await page.locator('[data-mermaid-rendered="true"]').first()
        .getByRole('button', {name: 'Expand diagram'}).click();
    const dialog = page.getByRole('dialog', {name: 'Interactive Mermaid diagram viewer'});
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', {name: 'Zoom in'}).click();
    await expect(dialog).toContainText('125%');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});
