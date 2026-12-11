import fs from 'node:fs';
import path from 'node:path';

import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect, test} from 'vitest';

import {createProjectConfig} from '../../../config/project.js';
import {roadmapSnapshotFile} from '../../../config/roadmap.js';
import Roadmap from '../../../src/components/Roadmap.jsx';
import {syncRoadmap} from '../../../tooling/commands/roadmap.js';
import {contentHash} from '../../../tooling/lib/roadmap/workbook.js';
import {fixture} from '../../helpers/workspace.js';

const baseline = fs.readFileSync(new URL('../../fixtures/roadmap/baseline.xlsx', import.meta.url));
const updated = fs.readFileSync(new URL('../../fixtures/roadmap/updated.xlsx', import.meta.url));

test('reflects workbook edits and preserves stable identities across refreshes', async () => {
  const config = createProjectConfig(fixture().overrides);
  let date = '2026-12-10T00:00:00Z';
  const sync = (bytes) => syncRoadmap(config, {
    fetchImpl: async () => new Response(bytes),
    now: () => new Date(date),
  });

  const first = (await sync(baseline)).snapshot;
  expect(first.content.domains.map(({title}) => title)).toEqual(['Tracing', 'Old domain']);
  expect(first.content.summary.statuses).toEqual([
    {label: 'Done', count: 2}, {label: 'Backlog', count: 1},
  ]);

  date = '2026-12-10T01:00:00Z';
  const change = await sync(updated);
  const {snapshot} = change;
  expect(change.changed).toBe(true);
  expect(snapshot.hash).not.toBe(first.hash);
  expect(snapshot.content.domains.map(({title}) => title)).toEqual(['Tracing', 'New domain']);
  expect(snapshot.content.domains[0].description).toBe('About device traces.');
  expect(snapshot.content.domains[0].features.map(({name}) => name)).toEqual([
    'Trace events renamed', 'New item',
  ]);
  expect(snapshot.content.domains[0].features[0]).toMatchObject({
    id: first.content.domains[0].features[0].id,
    description: '<script>unsafe()</script> Inspect devices.',
    classification: '',
    notes: 'Device hook',
  });
  expect(snapshot.content.summary.statuses.map(({label}) => label)).toEqual([
    'In Progress', 'Backlog', 'Experimental',
  ]);
  const html = renderToStaticMarkup(createElement(Roadmap, {content: snapshot.content}));
  expect(html).toContain('Trace events renamed');
  expect(html).toContain('New domain');
  expect(html).toContain('Experimental');
  expect(html).not.toMatch(/<script>|Old domain|Temporary item|Admin record/);
  const markdownPath = path.join(config.generatedRoot, 'engineering-roadmap.md');
  const markdown = fs.readFileSync(markdownPath, 'utf8');
  expect(markdown).toContain('Device hook');
  expect(markdown).not.toMatch(/<script>|Admin record|Temporary item/);

  date = '2026-12-10T02:00:00Z';
  const reexported = Buffer.from(updated);
  // The local file header's modification time can change between exports.
  reexported[10] ^= 1;
  const refresh = await sync(reexported);
  expect(refresh.changed).toBe(false);
  expect(refresh.snapshot.hash).toBe(snapshot.hash);
  expect(refresh.snapshot.syncedAt).toBe(new Date(date).toISOString());
  expect(refresh.snapshot.changedAt).toBe(snapshot.changedAt);
  expect(fs.readFileSync(markdownPath, 'utf8')).toBe(markdown);
});

test('rejects bad exports and falls back without updating the successful synchronization', async () => {
  const config = createProjectConfig(fixture().overrides);
  const sync = (fetchImpl) => syncRoadmap(config, {
    fetchImpl, wait: async () => {},
  });
  const html = async () => new Response('<html>Sign in</html>', {
    headers: {'content-type': 'text/html'},
  });
  await expect(sync(html)).rejects.toThrow(/returned HTML.*no validated roadmap/i);

  const {snapshot} = await sync(async () => new Response(baseline));
  const saved = path.join(config.generatedRoot, roadmapSnapshotFile);
  const raw = fs.readFileSync(saved, 'utf8');
  let attempts = 0;
  const offline = async () => {
    attempts++;
    throw new Error('Network unavailable');
  };
  for (const [fetchImpl, message] of [
    [html, /returned HTML/],
    [async () => new Response(null), /empty/],
    [async () => new Response(Buffer.from('PK\x03\x04broken')), /zip|archive/i],
    [async () => new Response('Unavailable', {status: 503}), /HTTP 503/],
    [offline, /Network unavailable/],
  ]) {
    const fallback = await sync(fetchImpl);
    expect(fallback.error).toMatch(message);
    expect(fallback.snapshot).toEqual(snapshot);
    expect(fs.readFileSync(saved, 'utf8')).toBe(raw);
  }
  expect(attempts).toBe(3);
});

test('renders classifications from a validated older cache during a failed sync', async () => {
  const config = createProjectConfig(fixture().overrides);
  const {snapshot} = await syncRoadmap(config, {
    fetchImpl: async () => new Response(baseline),
  });
  const {content} = snapshot;
  for (const domain of content.domains) {
    domain.features = domain.features.map(({classification, notes, id, ...feature}) =>
      ({...feature, priority: classification || 'P2', notes, id}));
    domain.summary.priorities = [];
    delete domain.summary.classifications;
  }
  content.domains[0].features[0].priority = 'hybrid';
  content.summary.priorities = [];
  delete content.summary.classifications;
  snapshot.hash = contentHash(content);
  const saved = path.join(config.generatedRoot, roadmapSnapshotFile);
  const raw = JSON.stringify(snapshot);
  fs.writeFileSync(saved, raw);

  const fallback = await syncRoadmap(config, {
    fetchImpl: async () => new Response('Unavailable', {status: 503}),
    wait: async () => {},
  });
  expect(fallback.error).toMatch(/HTTP 503/);
  expect(fallback.snapshot).toMatchObject({
    syncedAt: snapshot.syncedAt,
    changedAt: snapshot.changedAt,
  });
  expect(fallback.snapshot.content.summary.statuses).toEqual(content.summary.statuses);
  expect(fallback.snapshot.content.summary.classifications).toEqual([{label: 'Hybrid', count: 1}]);
  expect(fs.readFileSync(saved, 'utf8')).toBe(raw);
});
