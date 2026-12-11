import fs from 'node:fs';

import {strFromU8, strToU8, unzipSync, zipSync} from 'fflate';
import {expect, test} from 'vitest';

import {validateLiveRoadmap} from '../../../src/components/roadmap-live.js';
import {statusPresentation, statusTotals} from '../../../src/content/roadmap-status.js';
import {contentHash, parseWorkbook, roadmapMarkdown} from '../../../tooling/lib/roadmap/workbook.js';

test('reads configured and observed statuses without counting unused options', async () => {
  const fixture = fs.readFileSync(new URL('../../fixtures/roadmap/baseline.xlsx', import.meta.url));
  const files = unzipSync(fixture);
  const sheet = 'xl/worksheets/sheet2.xml';
  const title = 'Hardware Topology & Composable Infrastructure';
  const statuses = [
    'Done', 'In Progress', 'Review', 'QA Pending', 'QA Denied',
    'Planned', 'Backlog', 'Plugin', 'Blocked', 'Deferred', 'Needs Sign-off',
  ];
  const rows = statuses.map((label, index) => {
    const row = 5 + index;
    const cells = [`Capability ${index}`, 'Fixture description', 'CPU', label].map(
        (value, column) => `<c r="${'ABCD'[column]}${row}" t="inlineStr"><is><t>${value}</t></is></c>`);
    return `<row r="${row}">${cells.join('')}</row>`;
  }).join('');
  const validation = '<dataValidations count="2">' +
    '<dataValidation type="list" sqref="D5:D100">' +
    '<formula1>&quot;Done,Waiting &amp; Ready&quot;</formula1></dataValidation>' +
    '<dataValidation type="list" sqref="E5:E100">' +
    '<formula1>&quot;Unrelated priority&quot;</formula1></dataValidation></dataValidations>';
  files[sheet] = strToU8(strFromU8(files[sheet])
      .replace('GridLock Parallel IDE — Old domain', `GridLock Parallel IDE — ${title.replace('&', '&amp;')}`)
      .replace(/<row r="5">.*<\/row>/, rows)
      .replace('</worksheet>', validation + '</worksheet>'));

  const content = await parseWorkbook(Buffer.from(zipSync(files)));
  const domain = content.domains.find((domain) => domain.title === title);
  expect(domain.features.map(({status}) => status)).toEqual(statuses);
  expect(domain.summary.statuses).toEqual(statuses.map((label) => ({label, count: 1})));
  expect(statusTotals(domain.summary.statuses)).toEqual({
    complete: 1, active: 3, future: 2, exceptional: 4, unclassified: 1,
  });
  expect(content.summary.statuses.reduce((sum, {count}) => sum + count, 0))
      .toBe(content.summary.total);
  expect(content.configuredStatuses).toEqual(['Done', 'Waiting & Ready']);
  expect(statusPresentation('Needs Sign-off')).toEqual({group: 'unclassified', tone: 'gray'});
  expect(roadmapMarkdown({content})).toContain('Needs Sign&#45;off (unclassified)');

  const hash = contentHash(content);
  await expect(validateLiveRoadmap({
    schemaVersion: 1, content, hash, retrievedAt: new Date().toISOString(),
  })).resolves.toMatchObject({content, hash});
});
