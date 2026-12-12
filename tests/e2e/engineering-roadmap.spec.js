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

test('includes all discovered domains and workbook classifications in navigation and filtering', async ({page}) => {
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

  const [classification] = summary.classifications;
  if (classification) {
    await page.getByRole('combobox', {name: 'Feature Classification'}).selectOption(classification.label);
    await expect(page.getByRole('status')).toHaveText(
        `${classification.count} of ${summary.total} capabilities`);
  }
});

test('combines delivery classification and status without changing development totals', async ({page}) => {
  const {domains, summary} = snapshot.content;
  const features = domains.flatMap((domain) => domain.features);
  await page.goto('/roadmap/');
  const classification = page.getByRole('combobox', {name: 'Feature Classification'});
  const status = page.getByRole('combobox', {name: 'Status'});
  const results = page.locator('[role="status"]').filter({hasText: /capabilities match|of .* capabilities/});
  const deliveryMix = page.getByRole('region', {name: 'Feature Classification'});
  await expect(page.getByRole('combobox', {name: 'Priority', exact: true})).toHaveCount(0);
  for (const label of ['Core', 'Hybrid', 'Plugin']) {
    await classification.selectOption(label);
    const matching = features.filter((feature) => feature.classification === label);
    const share = Math.round(100 * matching.length / summary.total);
    await expect(deliveryMix.locator(`[data-classification="${label}"] strong`))
        .toHaveText(`${share}%`);
    if (!matching.length) {
      await expect(results).toHaveText(/No capabilities match/);
      continue;
    }
    await expect(results).toHaveText(`${matching.length} of ${summary.total} capabilities`);
    const feature = matching[0];
    await status.selectOption(feature.status.toLowerCase());
    const intersection = matching.filter((entry) => entry.status === feature.status).length;
    await expect(results).toHaveText(`${intersection} of ${summary.total} capabilities`);
    await expect(page.locator(`#${feature.id} summary .roadmap-classification`)).toHaveText(label);
    await expect(classification).toHaveValue(label);
    await status.selectOption('');
  }
  const total = page.getByText('Tracked capabilities', {exact: true}).locator('..');
  await expect(total.locator('dd')).toHaveAttribute('aria-label', String(summary.total));
});

test('keeps the development editorial readable at narrow and ultrawide sizes in both themes', async ({page}) => {
  await page.goto('/roadmap/');
  const editorial = page.getByRole('region', {
    name: 'Development Priorities & Community Contributions',
  });
  const deliveryMix = page.getByRole('region', {name: 'Feature Classification'});
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((root, theme) => {root.dataset.theme = theme;}, theme);
    for (const width of [320, 3440]) {
      await page.setViewportSize({width, height: 900});
      await expect(editorial).toBeVisible();
      await expect(editorial.getByText(/During GridLock's beta phase/)).toBeVisible();
      await expect(deliveryMix.locator('[data-classification]')).toHaveCount(3);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  }
  await expect(editorial.getByRole('navigation').getByRole('link')).toHaveCount(4);
});

test('tracks roadmap anchors in the sticky row in both directions', async ({page}) => {
  const {domains} = snapshot.content;
  await page.setViewportSize({width: 390, height: 844});
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto(`/roadmap/#${domains.at(-1).id}`);
  await expect(page.getByRole('searchbox', {name: 'Find a capability'})).toBeVisible();
  const nav = page.getByRole('navigation', {name: 'Roadmap sections'});
  const current = nav.locator('[aria-current="location"]');
  await expect(nav.getByRole('link')).toHaveCount(domains.length + 2);
  await expect(current).toHaveAttribute('href', `#${domains.at(-1).id}`);
  await expect(current).toBeInViewport({ratio: 1});
  await nav.getByRole('link', {name: 'Overview', exact: true}).press('Enter');
  await expect(current).toHaveAttribute('href', '#tracked-heading');
  const first = page.locator(`#${domains[0].id}`);
  await first.evaluate((element) => element.scrollIntoView());
  await expect(current).toHaveAttribute('href', `#${domains[0].id}`);
  const header = await page.locator('.site-header').boundingBox();
  const bar = await nav.boundingBox();
  expect(bar.y).toBeGreaterThanOrEqual(header.y + header.height);
  expect((await first.boundingBox()).y).toBeGreaterThanOrEqual(bar.y + bar.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
