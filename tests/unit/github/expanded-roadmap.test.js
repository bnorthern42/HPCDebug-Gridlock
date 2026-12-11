import {expect, test} from 'vitest';

import {normalizeWorkbook} from '../../../tooling/lib/roadmap/workbook.js';

const headers = [
  'Feature / Item Name', 'Description', 'Execution Model / Target',
  'Status', 'Priority / Backlog Tier', 'Integration Hook / Notes',
];

function worksheet(sheet, title, feature, status, priority = '') {
  return {sheet, data: [
    [null, `GridLock Parallel IDE — ${title}`],
    ['Domain description.'],
    ['Total Features', 'Done', 'In Progress', 'Planned / Backlog'],
    [999, 999, 0, 0],
    headers,
    [feature, 'Feature description.', 'Target', status, priority, 'Hook'],
  ]};
}

test('retains dashboard groupings as indexed domains grow, even with different punctuation', () => {
  const core = worksheet('Core area', 'Core area', 'Inspect ranks', 'Done');
  const expansion = worksheet('Expansion area', 'Expansion area', 'Inspect clusters', 'Planned');
  const added = worksheet('Data IO', 'Parallel data transfer', 'Queue transfers', 'Backlog', 'Hybrid');
  const dashboard = {sheet: 'Dashboard', data: [
    ['Overview of 1 core subsystem and 1 strategic expansion area'],
    ['#', 'Tab / Domain', 'Description', 'Total'],
    [1, 'Core area', 'Stable core', 1],
    [2, 'Expansion area', 'Growth', 1],
    [3, 'Data I/O', 'Data transfer', 1],
  ]};
  const diagnostics = [];
  const content = normalizeWorkbook([
    dashboard, core, expansion, added,
    {sheet: 'Notes', data: [['Notes on planning'], ['Not a capability table.']]},
  ], (sheet) => diagnostics.push(sheet));

  expect(content.domains.map(({title, category}) => ({title, category}))).toEqual([
    {title: 'Core area', category: 'Core subsystems'},
    {title: 'Expansion area', category: 'Strategic expansion'},
    {title: 'Parallel data transfer', category: 'Strategic expansion'},
  ]);
  expect(content.summary).toMatchObject({
    total: 3,
    statuses: [
      {label: 'Done', count: 1}, {label: 'Planned', count: 1}, {label: 'Backlog', count: 1},
    ],
    classifications: [{label: 'Hybrid', count: 1}],
  });
  expect(diagnostics).toEqual(['Notes']);

  added.data.push(added.data.at(-1));
  expect(() => normalizeWorkbook([dashboard, core, expansion, added]))
      .toThrow(/Duplicate capability identity/);
});

test('reports a malformed public worksheet explicitly', () => {
  const supported = worksheet('Core area', 'Core area', 'Inspect ranks', 'Done');
  expect(() => normalizeWorkbook([
    supported, {sheet: 'Broken', data: [['GridLock Parallel IDE — Broken'], ['Notes only']]},
  ])).toThrow(/Expected one capability table on worksheet "Broken"/);
});

test('reads delivery models from Priority without changing status or capability identity', () => {
  const domain = worksheet('Tracing', 'Tracing', 'Inspect ranks', 'Done', ' core ');
  domain.data[4] = headers.map((header) => header === 'Priority / Backlog Tier' ?
    'Priority' : header);
  const normalized = () => normalizeWorkbook([domain]).domains[0];
  const original = normalized().features[0];
  expect(original.classification).toBe('Core');
  for (const [value, classification] of [
    ['HYBRID', 'Hybrid'], ['plugin', 'Plugin'], ['High', ''], [1, ''],
  ]) {
    domain.data[5][4] = value;
    const {features, summary} = normalized();
    expect(features[0]).toEqual({...original, classification});
    expect(summary.statuses).toEqual([{label: 'Done', count: 1}]);
    expect(summary.classifications).toEqual(classification ? [{label: classification, count: 1}] : []);
  }
});
