import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';

import {createProjectConfig} from '../../config/project.js';
import {roadmapSnapshotFile, roadmapSource, roadmapStateFile} from '../../config/roadmap.js';
import {normalizeClassification, summarize} from '../../integrations/google-apps-script/normalization.js';
import {createOutputWriter} from '../lib/filesystem/output-writer.js';
import {createPathBoundary} from '../lib/filesystem/path-boundary.js';
import {contentHash, parseWorkbook, roadmapMarkdown} from '../lib/roadmap/workbook.js';

const byteLimit = 5 * 1024 * 1024;

export function readRoadmapSnapshot(filename) {
  try {
    const snapshot = JSON.parse(fs.readFileSync(filename, 'utf8'));
    if (snapshot.schemaVersion === 3 &&
        Number.isFinite(Date.parse(snapshot.syncedAt)) &&
        Number.isFinite(Date.parse(snapshot.changedAt)) &&
        Array.isArray(snapshot.content?.domains) &&
        snapshot.content.domains.length && snapshot.content.summary?.total > 0 &&
        contentHash(snapshot.content) === snapshot.hash) {
      if (snapshot.content.summary.priorities) {
        // Project older validated snapshots without rewriting a failed sync's cache.
        const domains = snapshot.content.domains.map((domain) => {
          const features = domain.features.map(({priority, id, notes, ...feature}) => ({
            ...feature, classification: normalizeClassification(priority), notes, id,
          }));
          return {...domain, features, summary: summarize(features)};
        });
        const content = {...snapshot.content, domains,
          summary: summarize(domains.flatMap(({features}) => features))};
        return {...snapshot, content, hash: contentHash(content)};
      }
      return snapshot;
    }
  } catch {
    // A missing or invalid snapshot cannot provide a fallback.
  }
  return null;
}

async function download(url, fetchImpl) {
  const response = await fetchImpl(url, {
    signal: AbortSignal.timeout(15_000),
    headers: {'Accept': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Cache-Control': 'no-cache'},
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw Object.assign(new Error(`Workbook export returned HTTP ${response.status}.`),
        {retryable: response.status === 429 || response.status >= 500});
  }
  if (/text\/html/i.test(response.headers.get('content-type') || '')) {
    await response.body?.cancel();
    throw Object.assign(new Error('Workbook export returned HTML.'), {retryable: false});
  }
  if (!response.body || Number(response.headers.get('content-length')) > byteLimit) {
    await response.body?.cancel();
    throw Object.assign(new Error('Workbook export is empty or exceeds 5 MiB.'),
        {retryable: false});
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > byteLimit) {
      throw Object.assign(new Error('Workbook export exceeds 5 MiB.'), {retryable: false});
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

async function retrieve(url, fetchImpl, wait) {
  const address = new URL(url);
  if (address.protocol !== 'https:' || address.username || address.password) {
    throw new Error('Set GRIDLOCK_ROADMAP_URL to an anonymous HTTPS workbook export.');
  }
  for (let attempt = 0; ; attempt++) {
    try {
      return await download(address, fetchImpl);
    } catch (error) {
      if (error.retryable === false || attempt >= 2) {throw error;}
      await wait(500 * 2 ** attempt);
    }
  }
}

export async function syncRoadmap(config, {
  url = process.env.GRIDLOCK_ROADMAP_URL || roadmapSource.exportUrl,
  fetchImpl = globalThis.fetch,
  now = () => new Date(),
  wait = delay,
} = {}) {
  const boundary = createPathBoundary(config);
  const destination = boundary.resolveOutput(
      path.join(config.generatedRoot, roadmapSnapshotFile));
  const statePath = boundary.resolveOutput(
      path.join(config.generatedRoot, roadmapStateFile));
  const markdownPath = boundary.resolveOutput(
      path.join(config.generatedRoot, 'engineering-roadmap.md'));
  const writer = createOutputWriter(config);
  let content;
  let error;
  const unsupported = [];
  try {
    content = await parseWorkbook(await retrieve(url, fetchImpl, wait),
        (sheet) => unsupported.push(sheet));
  } catch (failure) {
    error = [failure.message, failure.cause?.message].filter(Boolean).join(' ');
  }

  const previous = readRoadmapSnapshot(destination);
  if (!content && !previous) {
    throw new Error(`${error} No validated roadmap snapshot is available.`);
  }

  let snapshot = previous;
  let changed = false;
  if (content) {
    const hash = contentHash(content);
    const syncedAt = now().toISOString();
    changed = hash !== previous?.hash;
    snapshot = {
      schemaVersion: 3,
      source: url === roadmapSource.exportUrl ? roadmapSource : {
        name: 'Configured workbook export',
      },
      content, hash, syncedAt,
      changedAt: changed ? syncedAt : previous.changedAt,
    };
    writer.writeText(destination, JSON.stringify(snapshot, null, 2) + '\n');
  }

  // The JSON snapshot is authoritative. Repair missing or interrupted Markdown
  // writes on the next run without rewriting an unchanged document.
  const markdown = roadmapMarkdown(snapshot);
  if (!fs.existsSync(markdownPath) || fs.readFileSync(markdownPath, 'utf8') !== markdown) {
    writer.writeText(markdownPath, markdown);
  }
  writer.writeText(statePath, JSON.stringify({stale: Boolean(error)}) + '\n');
  return {snapshot, changed, error, unsupported};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    // Use the website itself as the read scope. This sync needs no upstream Git checkout.
    const config = createProjectConfig({sourceRoot: 'config'});
    const {snapshot, changed, error, unsupported} = await syncRoadmap(config);
    for (const sheet of unsupported) {
      console.warn('Roadmap worksheet excluded because it has no supported ' +
        `public capability structure: ${JSON.stringify(sheet)}`);
    }
    if (error) {
      const warning = `Roadmap sync failed; using the last validated snapshot. ${error}`;
      console.warn(process.env.GITHUB_ACTIONS ?
        `::warning::${warning.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')}` :
        warning);
    }
    console.log(`Roadmap: ${snapshot.content.summary.total} capabilities across ` +
      `${snapshot.content.domains.length} domains; ${snapshot.hash} ` +
      `(${error ? 'fallback' : changed ? 'changed' : 'unchanged'}).`);
    if (process.env.GITHUB_OUTPUT) {
      fs.appendFileSync(process.env.GITHUB_OUTPUT, `fresh=${!error}\n`);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
