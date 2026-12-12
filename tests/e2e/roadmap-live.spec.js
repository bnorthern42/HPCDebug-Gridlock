import http from 'node:http';

import {expect, test} from '@playwright/test';

import {roadmapSnapshotPath} from '../../config/roadmap.js';
import {readRoadmapSnapshot} from '../../tooling/commands/roadmap.js';
import {contentHash, summarize} from '../../tooling/lib/roadmap/workbook.js';

async function serve(handler) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {server, url: `http://127.0.0.1:${server.address().port}`};
}

test('updates the roadmap through a cross-origin redirect and recovers after going offline', async ({page}) => {
  const initial = readRoadmapSnapshot(roadmapSnapshotPath);
  const content = structuredClone(initial.content);
  const domain = content.domains.find(({features}) => features.length >= 3);
  const [first, retained, removed] = domain.features;
  const updated = {
    ...first,
    status: 'Fixture status',
    classification: first.classification === 'Hybrid' ? 'Plugin' : 'Hybrid',
  };
  const added = {...first, id: 'fixture-new-capability', name: 'Fixture new capability'};
  domain.features.splice(0, 3, updated, retained, added, {...added, id: 'fixture-2', name: 'Fixture two'});
  domain.summary = summarize(domain.features);
  const newDomain = {
    id: 'domain-fixture-extra-area',
    sheet: 'Fixture Extra Area',
    title: 'Fixture Extra Area',
    description: 'A newly published engineering domain.',
    category: 'Strategic expansion',
    features: [{...added, id: 'domain-fixture-extra-area-capability', status: 'Done'}],
  };
  const extended = ['Done', 'In Progress', 'Review', 'QA Pending', 'QA Denied',
    'Planned', 'Backlog', 'Plugin', 'Blocked', 'Deferred', 'Fixture status'];
  newDomain.features.push(...extended.map((status, index) => ({
    ...added, id: `fixture-status-${index}`, name: `Fixture status capability ${index}`, status,
  })));
  content.domains.push({...newDomain, summary: summarize(newDomain.features)});
  content.summary = summarize(content.domains.flatMap(({features}) => features));

  let body = initial.content;
  let offline = false;
  let requests = 0;
  let origin;
  const feed = await serve((request, response) => {
    origin = request.headers.origin;
    response.writeHead(offline ? 503 : 200, {
      'Access-Control-Allow-Origin': '*',
      'Content-Type': 'application/json',
    });
    response.end(JSON.stringify({
      schemaVersion: 1, content: body, hash: contentHash(body),
      retrievedAt: new Date().toISOString(),
    }));
  });
  const redirect = await serve((_, response) => {
    requests++;
    response.writeHead(302, {
      'Access-Control-Allow-Origin': '*', Location: feed.url + '/payload',
    }).end();
  });
  try {
    await page.route('**/roadmap/', async (route) => {
      const response = await route.fetch();
      const html = await response.text();
      const patched = html.replace(
          /(&quot;liveEndpoint&quot;:\[0,&quot;)[^&]*(&quot;\])/,
          `$1${redirect.url}/exec$2`);
      expect(patched).not.toBe(html);
      await route.fulfill({response, body: patched});
    });
    await page.context().grantPermissions(['local-network-access']);
    await page.clock.install();
    await page.goto('/roadmap/');
    const indicator = page.locator('[data-sync-state]');
    await expect(indicator).toHaveText('Live');
    expect(origin).toBeTruthy();
    expect(requests).toBe(1);
    const details = page.locator(`#${retained.id} details`);
    await details.locator('summary').click();
    const search = page.getByRole('searchbox', {name: 'Find a capability'});
    await search.fill(domain.title);
    await details.scrollIntoViewIfNeeded();
    const top = Math.round((await details.boundingBox()).y);

    body = content;
    await page.clock.fastForward(61_000);
    await expect(page.locator('#fixture-new-capability')).toBeVisible();
    await expect(page.getByRole('navigation', {name: 'Engineering domains'})
        .locator(`a[href="#${newDomain.id}"]`)).toContainText(newDomain.title);
    await expect(page.getByRole('navigation', {name: 'Roadmap sections'})
        .locator(`a[href="#${newDomain.id}"]`)).toHaveAttribute('title', newDomain.title);
    await page.clock.runFor(800);
    await expect(page.locator(`#${removed.id}`)).toHaveCount(0);
    await expect(page.locator(`#${first.id} summary`)).toContainText('Fixture status');
    await expect(page.locator(`#${first.id} summary .roadmap-classification`))
        .toHaveText(updated.classification);
    await expect(page.locator('.engineering-roadmap dd')
        .getByText(String(content.summary.total), {exact: true}).first()).toBeVisible();
    await expect(search).toHaveValue(domain.title);
    const statusFilter = page.getByRole('combobox', {name: 'Status'});
    for (const label of extended) {
      await expect(statusFilter.getByRole('option', {name: label, exact: true})).toHaveCount(1);
    }
    const chapter = page.locator(`#${newDomain.id}`);
    await expect(chapter.getByText('17% complete', {exact: true})).toBeVisible();
    await expect(chapter.getByText('Fixture status (unclassified)', {exact: true})).toBeVisible();
    await expect(details).toHaveAttribute('open', '');
    await expect.poll(async () => Math.abs((await details.boundingBox()).y - top)).toBeLessThan(4);

    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', {configurable: true, value: true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.clock.fastForward(120_000);
    expect(requests).toBe(2);

    offline = true;
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', {configurable: true, value: false});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(indicator).toHaveText('Temporarily offline');
    await expect(page.locator('#fixture-new-capability')).toBeVisible();
    offline = false;
    await page.clock.fastForward(61_000);
    await expect(indicator).toHaveText('Live');
    await expect(search).toHaveValue(domain.title);
    await expect(details).toHaveAttribute('open', '');
    expect(requests).toBe(4);
  } finally {
    redirect.server.close();
    feed.server.close();
  }
});
