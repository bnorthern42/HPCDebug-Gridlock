import {expect, test} from '@playwright/test';

test.describe('Global navigation dropdown interactions', () => {
  test('uses a single unified trigger for Docs text and chevron across hover and clicks', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/');

    const trigger = page.locator(
        'nav[aria-label="Main navigation"] button[aria-controls="header-docs-menu"]');
    const menu = page.locator('#header-docs-menu');

    // Verify DOM structure: exactly one interactive trigger inside the dropdown wrapper.
    await expect(trigger).toHaveCount(1);
    const interactiveTriggerCount = await trigger.evaluate((btn) => {
      const wrap = btn.parentElement;
      return wrap.querySelectorAll(':scope > button, :scope > a').length;
    });
    expect(interactiveTriggerCount).toBe(1);

    const triggerBox = await trigger.boundingBox();
    expect(triggerBox).not.toBeNull();

    const labelX = triggerBox.x + triggerBox.width * 0.3;
    const chevronX = triggerBox.x + triggerBox.width * 0.85;
    const midY = triggerBox.y + triggerBox.height / 2;

    // Clicking the Docs text area opens the dropdown.
    await page.mouse.click(labelX, midY);
    await expect(menu).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // Dismiss via outside click.
    await page.mouse.click(10, 400);
    await expect(menu).toBeHidden();

    // Clicking the chevron area opens the exact same dropdown.
    await page.mouse.click(chevronX, midY);
    await expect(menu).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // Moving back and forth between label and chevron never closes it.
    await page.mouse.move(labelX, midY, {steps: 5});
    await page.waitForTimeout(40);
    await expect(menu).toBeVisible();
    await page.mouse.move(chevronX, midY, {steps: 5});
    await page.waitForTimeout(40);
    await expect(menu).toBeVisible();

    // Move slowly across the vertical bridge into the submenu.
    for (let dy = 2; dy <= 16; dy += 2) {
      await page.mouse.move(chevronX, triggerBox.y + triggerBox.height + dy);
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

    // Click Documentation Overview and verify navigation succeeds.
    await menu.getByRole('link', {name: /Documentation Overview/}).click();
    await expect(page).toHaveURL(/\/docs\/$/);
  });

  test('treats trigger as one tab stop and supports keyboard, Escape, and mobile menu', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/');

    const trigger = page.locator(
        'nav[aria-label="Main navigation"] button[aria-controls="header-docs-menu"]');
    const downloadsLink = page.locator(
        'nav[aria-label="Main navigation"] a[href="/download/"]');
    const menu = page.locator('#header-docs-menu');

    // Single tab stop: pressing Tab once from Docs moves directly to Downloads.
    await trigger.focus();
    await page.keyboard.press('Tab');
    await expect(downloadsLink).toBeFocused();

    // Keyboard ArrowDown opens menu and focuses first submenu link; Escape closes.
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(menu).toBeVisible();
    await expect(menu.locator('a[href]').first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(menu.locator('a[href]').nth(1)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();

    // Mobile menu toggle.
    await page.setViewportSize({width: 390, height: 844});
    const mobileTrigger = page.getByRole('button', {name: 'Toggle site menu'});
    await expect(mobileTrigger).toBeVisible();
    await mobileTrigger.click();
    await expect(page.locator('nav[aria-label="Mobile site navigation"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('nav[aria-label="Mobile site navigation"]')).toBeHidden();
  });
});
