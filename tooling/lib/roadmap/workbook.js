import {createHash} from 'node:crypto';

import readWorkbook from 'read-excel-file/node';

import {normalizeWorkbook as normalize, summarize} from
  '../../../integrations/google-apps-script/normalization.js';

import {statusPresentation, statusTotals} from '../../../src/content/roadmap-status.js';
import {configuredStatuses} from './status-validation.js';

export {summarize};

export function normalizeWorkbook(sheets, reportUnsupported) {
  return normalize(sheets, contentHash, reportUnsupported);
}

export function contentHash(content) {
  return createHash('sha256').update(JSON.stringify(content)).digest('hex');
}

export async function parseWorkbook(bytes, reportUnsupported) {
  if (bytes.length < 4 || bytes.readUInt32LE(0) !== 0x04034b50) {
    throw new Error('Roadmap response is empty or lacks an XLSX archive signature.');
  }
  const sheets = await readWorkbook(bytes);
  const content = normalizeWorkbook(sheets, reportUnsupported);
  const options = configuredStatuses(bytes, sheets, content.domains);
  return options.length ? {...content, configuredStatuses: options} : content;
}

// Spreadsheet strings are plain text, including any Markdown and URLs.
function escapeMarkdown(value) {
  return value.replace(/[!-/:-@[-`{-~]/g, (char) =>
    `&#${char.charCodeAt(0)};`);
}

export function roadmapMarkdown({content}) {
  const {domains, summary} = content;
  const completed = statusTotals(summary.statuses).complete;
  const statusText = (label) => escapeMarkdown(label) +
    (statusPresentation(label).group === 'unclassified' ? ' (unclassified)' : '');
  const lines = [
    '# GridLock engineering roadmap',
    '',
    `${summary.total} tracked capabilities across ${domains.length} engineering domains.`,
    '',
    'Development status covers tracked items. See the changelog for published releases.',
    'Feature classification describes intended delivery: Core, Hybrid, or Plugin.',
    '',
    `${completed} completed (${Math.round(completed / summary.total * 100)}%).`,
    '',
    ...summary.statuses.map(({label, count}) => `- ${statusText(label)} — ${count}`),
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
    if (domain.summary.classifications.length) {
      const counts = domain.summary.classifications.map(({label, count}) => `${label} ${count}`);
      lines.push(`**Feature classification:** ${counts.join(', ')}`, '');
    }
    for (const feature of domain.features) {
      lines.push(`### ${escapeMarkdown(feature.name)}`, '',
          `**Status:** ${statusText(feature.status)}`, '',
          escapeMarkdown(feature.description), '');
      for (const [field, label] of [
        ['execution', 'Execution model / target'], ['classification', 'Feature Classification'],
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
