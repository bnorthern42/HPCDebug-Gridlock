import {expect, test} from '@playwright/test';

test.describe('Global navigation dropdown interactions', () => {
  test('stays open across trigger-to-submenu bridge, diagonal movement, and item click', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/');

    const docsLink = page.locator('nav[aria-label="Main navigation"] a[href="/docs/"]');
    const menu = page.locator('#header-docs-menu');

    const triggerBox = await docsLink.boundingBox();
    expect(triggerBox).not.toBeNull();

    await page.mouse.move(
        triggerBox.x + triggerBox.width / 2,
        triggerBox.y + triggerBox.height / 2,
    );
    await expect(menu).toBeVisible();

    // Move slowly across the vertical boundary (formerly an 8px dead gap).
    for (let dy = 2; dy <= 16; dy += 2) {
      await page.mouse.move(
          triggerBox.x + triggerBox.width / 2,
          triggerBox.y + triggerBox.height + dy,
      );
      await page.waitForTimeout(25);
      await expect(menu).toBeVisible();
    }

    // Hover every submenu item, including diagonal travel to the right column.
    const items = menu.locator('a[href]');
    const count = await items.count();
    expect(count).toBeGreaterThanOrEqual(6);

    for (let i = 0; i < count; i++) {
      const box = await items.nth(i).boundingBox();
      expect(box).not.toBeNull();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
        steps: 8,
      });
      await expect(menu).toBeVisible();
    }

    // Re-enter after brief diagonal excursion within the 200ms close grace period.
    const lastBox = await items.nth(count - 1).boundingBox();
    await page.mouse.move(lastBox.x + lastBox.width + 40, lastBox.y, {steps: 2});
    await page.waitForTimeout(80);
    await page.mouse.move(lastBox.x + lastBox.width / 2, lastBox.y + lastBox.height / 2);
    await page.waitForTimeout(180);
    await expect(menu).toBeVisible();

    // Click a submenu link and verify navigation succeeds.
    await menu.getByRole('link', {name: /Developer Documentation/}).click();
    await expect(page).toHaveURL(/\/docs\/developer\/$/);
  });

  test('supports click toggle, keyboard navigation, Escape, outside click, and mobile menu', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/');

    const toggle = page.getByRole('button', {name: 'Toggle documentation menu'});
    const menu = page.locator('#header-docs-menu');

    // Click to toggle open and closed.
    await toggle.click();
    await expect(menu).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    // Outside click closes menu.
    await page.mouse.click(10, 400);
    await expect(menu).toBeHidden();

    // Keyboard ArrowDown opens menu and focuses first submenu link; Escape closes.
    await toggle.focus();
    await page.keyboard.press('ArrowDown');
    await expect(menu).toBeVisible();
    await expect(menu.locator('a[href]').first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(menu.locator('a[href]').nth(1)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();

    // Mobile touch menu toggle.
    await page.setViewportSize({width: 390, height: 844});
    const mobileTrigger = page.getByRole('button', {name: 'Toggle site menu'});
    await expect(mobileTrigger).toBeVisible();
    await mobileTrigger.click();
    await expect(page.locator('nav[aria-label="Mobile site navigation"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('nav[aria-label="Mobile site navigation"]')).toBeHidden();
  });
});
