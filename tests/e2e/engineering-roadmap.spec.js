import {expect, test} from '@playwright/test';

import {roadmapSnapshotPath} from '../../config/roadmap.js';
import {readRoadmapSnapshot} from '../../tooling/commands/roadmap.js';

const snapshot = readRoadmapSnapshot(roadmapSnapshotPath);

test('filters capability records and opens technical details from a permalink', async ({page}) => {
  const {domains, summary} = snapshot.content;
  const feature = domains.flatMap(({features}) => features).find(({notes}) => notes);
  await page.goto('/roadmap/');
  await expect(page.locator('[data-roadmap-hash]')).toHaveAttribute('data-roadmap-hash', snapshot.hash);
  await expect(page.getByRole('navigation', {name: 'Engineering domains'}).getByRole('link'))
      .toHaveCount(domains.length);
  await expect(page.getByRole('status')).toContainText(`${summary.total} of ${summary.total} capabilities`);

  const search = page.getByRole('searchbox', {name: 'Find a capability'});
  await search.fill('zzzz-no-matching-roadmap-capability');
  await expect(page.getByRole('status')).toContainText('No capabilities match');
  await search.clear();

  const {label, count} = summary.statuses[0];
  await page.getByLabel('Status', {exact: true}).selectOption(label.toLowerCase());
  await expect(page.getByRole('status')).toContainText(`${count} of ${summary.total} capabilities`);

  const otherStatus = summary.statuses.find(({label}) => label !== feature.status);
  if (otherStatus) {
    await page.getByLabel('Status', {exact: true}).selectOption(otherStatus.label.toLowerCase());
    await expect(page.locator(`#${feature.id}`)).toHaveCount(0);
  }
  await page.goto(`/roadmap/#${feature.id}`, {waitUntil: 'domcontentloaded'});
  const record = page.locator(`#${feature.id}`);
  await expect(record.locator('details')).toHaveAttribute('open', '');
  await expect(record.getByText(feature.notes, {exact: true})).toBeVisible();
});

test('publishes feature navigation and keyboard disclosures without JavaScript', async ({browser}) => {
  const page = await browser.newPage({javaScriptEnabled: false, viewport: {width: 390, height: 844}});
  try {
    const [first] = snapshot.content.domains;
    await page.goto('/roadmap/');
    await page.getByRole('navigation', {name: 'Engineering domains'})
        .getByRole('link', {name: new RegExp(first.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))})
        .click();
    await expect(page).toHaveURL(new RegExp(`#${first.id}$`));
    const record = page.locator(`#${first.features[0].id}`);
    await record.locator('summary').press('Enter');
    await expect(record.getByText(first.features[0].description, {exact: true})).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  } finally {
    await page.close();
  }
});

test('includes all discovered domains and workbook priorities in navigation and filtering', async ({page}) => {
  const {domains, summary} = snapshot.content;
  await page.goto('/roadmap/');
  const navigation = page.getByRole('navigation', {name: 'Engineering domains'});
  await expect(navigation.getByRole('link')).toHaveCount(domains.length);
  for (const {id, title, category} of domains) {
    await expect(navigation.locator(`a[href="#${id}"]`)).toContainText(title);
    const chapter = page.locator(`section#${id}`);
    await expect(chapter.getByRole('heading', {name: title, exact: true})).toHaveCount(1);
    if (category) {
      await expect(chapter).toContainText(category);
    }
  }

  const [priority] = summary.priorities;
  if (priority) {
    await page.getByRole('combobox', {name: 'Priority'}).selectOption(priority.label);
    await expect(page.getByRole('status')).toHaveText(
        `${priority.count} of ${summary.total} capabilities`);
  }
});
