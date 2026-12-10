import {expect, test} from 'vitest';

import {createProjectConfig} from '../../../config/project.js';
import {syncRoadmap} from '../../../tooling/commands/roadmap.js';
import {structureRoadmap} from '../../../tooling/lib/github/roadmap-editorial.js';
import {fixture} from '../../helpers/workspace.js';

test('refreshes the roadmap independently of releases and retains it after a failed fetch', async () => {
  const config = createProjectConfig(fixture().overrides);
  const sync = (commit, markdown) => syncRoadmap(config, {
    fetchImpl: async (url) => {
      if (url.includes('/commits?')) {
        return Response.json([{sha: commit}]);
      }
      expect(url).toContain(`?ref=${commit}`);
      return Response.json({
        type: 'file',
        encoding: 'base64',
        content: Buffer.from(markdown).toString('base64'),
      });
    },
  });
  await sync('a'.repeat(40), '# Roadmap\n\n## Planned\n- Original item');
  const updated = await sync('b'.repeat(40), '# Roadmap\n\n## Planned\n- Edited item');
  expect(updated.source).toBe('github');
  expect(updated.snapshot.markdown).toContain('Edited item');
  const fallback = await syncRoadmap(config, {
    fetchImpl: async () => new Response('Unavailable', {status: 503}),
  });
  expect(fallback.source).toBe('cache-fallback');
  expect(fallback.snapshot).toEqual(updated.snapshot);
});

test('uses explicit heading and task states without inferring shipped releases', () => {
  const {sections} = structureRoadmap([
    '# Roadmap', '## Completed in v0.9.0', '- [x] **Editor work**',
    '- [ ] **Follow-up**', '## Planned & Exploratory', '### Debugger',
    '- **Next adapter:** Track #14', '## Other', '- **Uncategorized**',
  ].join('\n'));
  expect(sections[0]).toMatchObject({
    release: 'v0.9.0',
    items: [{status: 'Completed'}, {status: 'Open'}],
  });
  expect(sections[2]).toMatchObject({
    status: 'Planned & exploratory', release: null,
    items: [{
      title: 'Next adapter',
      related: ['[Issue #14](https://github.com/bnorthern42/GridLock/issues/14)'],
    }],
  });
  expect(sections[3].items[0].status).toBeNull();
});
