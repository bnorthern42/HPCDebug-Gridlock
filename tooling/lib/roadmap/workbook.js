import {createHash} from 'node:crypto';

import readWorkbook from 'read-excel-file/node';

const headers = {
  name: 'feature / item name',
  description: 'description',
  execution: 'execution model / target',
  status: 'status',
  priority: 'priority / backlog tier',
  notes: 'integration hook / notes',
  key: 'feature id',
};

const titlePattern = /^GridLock Parallel IDE\s*[—–-]\s*(.+)$/i;
const summaryLabel = /^(?:grand total|total(?:\s+(?:features|capabilities|across.*))?|summary)$/i;
const required = ['name', 'description', 'execution', 'status', 'notes'];

function cell(value) {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return '';
  }
  return String(value).normalize().replace(/\p{Cc}/gu, ' ')
      .replace(/\s+/g, ' ').trim();
}

function digest(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function anchor(prefix, value) {
  const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      .slice(0, 65).replace(/^-|-$/g, '');
  return `${prefix}-${slug || 'entry'}-${digest(value).slice(0, 10)}`;
}

function dashboardDomains(sheets) {
  const rows = sheets.find(({sheet}) => sheet.toLowerCase() === 'dashboard')
      ?.data.map((row) => row.map(cell)) ?? [];
  const header = rows.find((row) => row.includes('Tab / Domain'));
  if (!header) {return new Map();}

  const core = rows.flat().join(' ').match(/(\d+) core (?:implemented )?subsystems/i);
  const expansion = rows.flat().join(' ').match(/(\d+) strategic expansion areas/i);
  const name = header.indexOf('Tab / Domain');
  const description = header.indexOf('Description');
  const order = header.indexOf('#');
  const category = header.indexOf('Category');
  const entries = rows.slice(rows.indexOf(header) + 1)
      .filter((row) => row[name] && /^\d+$/.test(row[order]));
  const hasOrderedGroups = !!(core && expansion &&
    Number(core[1]) + Number(expansion[1]) === entries.length &&
    entries.every((row, index) => Number(row[order]) === index + 1));

  return new Map(entries.map((row, index) => [
    row[name],
    {
      description: row[description] || '',
      category: row[category] || (hasOrderedGroups ?
        (index < Number(core[1]) ? 'Core subsystems' : 'Strategic expansion') :
        ''),
    },
  ]));
}

function fieldColumns(row) {
  const keys = row.map((value) => value.toLowerCase());
  return Object.fromEntries(Object.entries(headers).map(
      ([field, label]) => [field, keys.indexOf(label)]));
}

function normalizeDomain({sheet, data}, metadata, statuses) {
  const rows = data.map((row) => row.map(cell));
  const titles = rows.flatMap((row, index) => {
    const match = row.filter(Boolean).length === 1 ?
      row.find(Boolean).match(titlePattern) : null;
    return match ? [{title: match[1], index}] : [];
  });
  // A public domain identifies itself with the GridLock title convention
  // or appears in the public Dashboard domain index.
  if (!titles.length && !metadata) {return null;}

  const tables = rows.map(fieldColumns).map((columns, index) => ({columns, index}))
      .filter(({columns}) => required.every((field) => columns[field] >= 0));
  if (tables.length !== 1) {
    throw new Error(`Expected one capability table on worksheet "${sheet}".`);
  }

  const [{columns, index}] = tables;
  const title = titles.find((candidate) => candidate.index < index);
  const description = title && rows.slice(title.index + 1, index)
      .find((row) => row.filter(Boolean).length === 1)?.find(Boolean);
  const id = anchor('domain', sheet);
  const features = [];
  const used = new Set();

  for (const row of rows.slice(index + 1)) {
    const feature = Object.fromEntries(Object.entries(columns).map(
        ([field, column]) => [field, row[column] || '']));
    if (!feature.name || summaryLabel.test(feature.name)) {
      continue;
    }
    if (!feature.description && !feature.status && !feature.execution) {continue;}
    if (!feature.description || !feature.status || !/[\p{L}]/u.test(feature.status)) {
      throw new Error(`Incomplete capability row on worksheet "${sheet}".`);
    }
    const statusKey = feature.status.toLowerCase();
    if (!statuses.has(statusKey)) {statuses.set(statusKey, feature.status);}
    feature.status = statuses.get(statusKey);
    const identity = feature.key || feature.name;
    delete feature.key;
    feature.id = anchor(id, identity);
    if (used.has(feature.id)) {
      throw new Error(`Duplicate capability identity on worksheet "${sheet}".`);
    }
    used.add(feature.id);
    features.push(feature);
  }

  return {
    id, sheet, title: title?.title || sheet,
    description: description || metadata?.description || '',
    category: metadata?.category || '',
    features,
  };
}

function breakdown(features, field) {
  const counts = new Map();
  for (const record of features) {
    const label = record[field];
    if (label) {counts.set(label, (counts.get(label) ?? 0) + 1);}
  }
  return Array.from(counts, ([label, count]) => ({label, count}));
}

export function summarize(features) {
  return {
    total: features.length,
    statuses: breakdown(features, 'status'),
    priorities: breakdown(features, 'priority'),
    executionModels: breakdown(features, 'execution'),
  };
}

export function normalizeWorkbook(sheets) {
  const metadata = dashboardDomains(sheets);
  const statuses = new Map();
  const domains = sheets.filter(({sheet}) => sheet.toLowerCase() !== 'dashboard')
      .map((sheet) => normalizeDomain(sheet, metadata.get(sheet.sheet), statuses))
      .filter(Boolean)
      .map((domain) => ({...domain, summary: summarize(domain.features)}));
  const features = domains.flatMap((domain) => domain.features);
  if (!features.length) {
    throw new Error('Workbook contains no publishable capability records.');
  }
  return {domains, summary: summarize(features)};
}

export function contentHash(content) {
  return digest(content);
}

export async function parseWorkbook(bytes) {
  if (bytes.length < 4 || bytes.readUInt32LE(0) !== 0x04034b50) {
    throw new Error('Roadmap response is empty or lacks an XLSX archive signature.');
  }
  return normalizeWorkbook(await readWorkbook(bytes));
}

// Spreadsheet strings are plain text, including any Markdown and URLs.
function escapeMarkdown(value) {
  return value.replace(/[!-/:-@[-`{-~]/g, (char) =>
    `&#${char.charCodeAt(0)};`);
}

export function roadmapMarkdown({content}) {
  const {domains, summary} = content;
  const lines = [
    '# GridLock engineering roadmap',
    '',
    `${summary.total} tracked capabilities across ${domains.length} engineering domains.`,
    '',
    'Development status covers tracked items. See the changelog for published releases.',
    '',
    ...summary.statuses.map(({label, count}) => `- ${escapeMarkdown(label)} — ${count}`),
    '',
  ];
  for (const domain of content.domains) {
    lines.push(`## ${escapeMarkdown(domain.title)}`, '');
    if (domain.category) {
      lines.push(escapeMarkdown(domain.category), '');
    }
    if (domain.description) {
      lines.push(escapeMarkdown(domain.description), '');
    }
    for (const feature of domain.features) {
      lines.push(`### ${escapeMarkdown(feature.name)}`, '',
          `**Status:** ${escapeMarkdown(feature.status)}`, '',
          escapeMarkdown(feature.description), '');
      for (const [field, label] of [
        ['execution', 'Execution model / target'], ['priority', 'Priority'],
        ['notes', 'Technical integration notes'],
      ]) {
        if (feature[field]) {
          lines.push(`**${label}:** ${escapeMarkdown(feature[field])}`, '');
        }
      }
    }
  }
  return lines.join('\n');
}
