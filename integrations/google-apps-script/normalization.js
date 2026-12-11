const headers = {
  name: 'feature / item name',
  description: 'description',
  execution: 'execution model / target',
  status: 'status',
  classification: 'priority',
  notes: 'integration hook / notes',
  key: 'feature id',
};

const titlePattern = /^GridLock Parallel IDE\s*[—–-]\s*(.+)$/i;
const summaryLabel = /^(?:grand total|total(?:\s+(?:features|capabilities|across.*))?|summary)$/i;
const required = ['name', 'description', 'execution', 'status', 'notes'];

export const classifications = Object.freeze(['Core', 'Hybrid', 'Plugin']);

export function normalizeClassification(value) {
  const key = cell(value).toLowerCase();
  return classifications.find((label) => label.toLowerCase() === key) || '';
}

function cell(value) {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return '';
  }
  return String(value).normalize().replace(/\p{Cc}/gu, ' ')
      .replace(/\s+/g, ' ').trim();
}

function domainKey(value) {
  return value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

function anchor(prefix, value, digest) {
  const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      .slice(0, 65).replace(/^-|-$/g, '');
  return `${prefix}-${slug || 'entry'}-${digest(value).slice(0, 10)}`;
}

function dashboardDomains(sheets) {
  const rows = sheets.find(({sheet}) => sheet.toLowerCase() === 'dashboard')
      ?.data.map((row) => row.map(cell)) ?? [];
  const header = rows.find((row) => row.includes('Tab / Domain'));
  if (!header) {return {exact: new Map(), aliases: new Map()};}

  const core = rows.flat().join(' ').match(/(\d+) core (?:implemented )?subsystems?/i);
  const expansion = rows.flat().join(' ').match(/(\d+) strategic expansion areas?/i);
  const name = header.indexOf('Tab / Domain');
  const description = header.indexOf('Description');
  const order = header.indexOf('#');
  const category = header.indexOf('Category');
  const entries = rows.slice(rows.indexOf(header) + 1)
      .filter((row) => row[name] && /^\d+$/.test(row[order]));
  const hasOrderedGroups = !!(core && expansion &&
    Number(core[1]) + Number(expansion[1]) <= entries.length &&
    entries.every((row, index) => Number(row[order]) === index + 1));

  if (new Set(entries.map((row) => row[name])).size !== entries.length) {
    throw new Error('Dashboard contains duplicate domain entries.');
  }
  const exact = new Map(entries.map((row, index) => [
    row[name],
    {
      description: row[description] || '',
      category: row[category] || (hasOrderedGroups ?
        (index < Number(core[1]) ? 'Core subsystems' : 'Strategic expansion') :
        ''),
    },
  ]));
  const aliases = new Map();
  for (const [name, entry] of exact) {
    const key = domainKey(name);
    aliases.set(key, aliases.has(key) ? null : entry);
  }
  return {exact, aliases};
}

function fieldColumns(row) {
  const keys = row.map((value) => value.toLowerCase());
  const columns = Object.fromEntries(Object.entries(headers).map(
      ([field, label]) => [field, keys.indexOf(label)]));
  if (columns.classification === -1) {
    columns.classification = keys.indexOf('priority / backlog tier');
  }
  return columns;
}

function normalizeDomain({sheet, data}, metadata, digest) {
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
  const id = anchor('domain', sheet, digest);
  const features = [];
  const used = new Set();

  for (const row of rows.slice(index + 1)) {
    const feature = Object.fromEntries(Object.entries(columns).map(
        ([field, column]) => [field, row[column] || '']));
    if (!feature.name || summaryLabel.test(feature.name)) {
      continue;
    }
    if (!feature.description && !feature.status && !feature.execution) {continue;}
    if (!feature.description || !feature.status) {
      throw new Error(`Incomplete capability row on worksheet "${sheet}".`);
    }
    const identity = feature.key || feature.name;
    delete feature.key;
    feature.classification = normalizeClassification(feature.classification);
    feature.id = anchor(id, identity, digest);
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
    classifications: breakdown(features, 'classification'),
    executionModels: breakdown(features, 'execution'),
  };
}

export function normalizeWorkbook(sheets, digest, reportUnsupported = () => {}) {
  const {exact, aliases} = dashboardDomains(sheets);
  const domains = sheets.filter(({sheet}) => sheet.toLowerCase() !== 'dashboard')
      .map((sheet) => {
        const metadata = exact.get(sheet.sheet) || aliases.get(domainKey(sheet.sheet));
        const domain = normalizeDomain(sheet, metadata, digest);
        if (!domain && sheet.data.some((row) => row.some((value) => cell(value)))) {
          reportUnsupported(sheet.sheet);
        }
        return domain;
      })
      .filter(Boolean)
      .map((domain) => ({...domain, summary: summarize(domain.features)}));
  const features = domains.flatMap((domain) => domain.features);
  if (!features.length) {
    throw new Error('Workbook contains no publishable capability records.');
  }
  return {domains, summary: summarize(features)};
}
