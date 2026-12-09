import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {createOutputWriter} from '../lib/filesystem/output-writer.js';
import {createPathBoundary} from '../lib/filesystem/path-boundary.js';
import {createRepositoryReader} from '../lib/git/repository-reader.js';
import {
  assetPath,
  bundlePath,
  docsConfig,
  validateGenerated,
  versionBundlePath,
  versionIndexPath,
} from '../lib/docs/generated.js';
import {ingestDocumentation} from '../lib/docs/ingest.js';
import {
  generateVersionManifest,
  validateVersionFile,
} from './discover-versions.js';

function manifestFor(config) {
  const filename = createPathBoundary(config).resolveOutput(
      path.join(config.generatedRoot, 'versions.json'));
  return fs.existsSync(filename) ?
    validateVersionFile(config) : generateVersionManifest(config).manifest;
}

function summarizeRoutes(documents) {
  return documents.map(({route, title, sourcePath, href}) =>
    ({route, title, sourcePath, href}));
}

export function generateDocumentation(config) {
  const manifest = manifestFor(config);
  const reader = createRepositoryReader(config);
  const writer = createOutputWriter(config);

  const allAssets = new Map();
  let totalBytes = 0;

  function recordFiles(files, metadata) {
    for (const asset of files) {
      if (!allAssets.has(asset.name)) {
        writer.writeBinary(assetPath(config, asset.name), asset.bytes);
        totalBytes += asset.bytes.length;
      }
    }
    for (const meta of metadata) {
      if (!allAssets.has(meta.name)) {
        allAssets.set(meta.name, meta);
      }
    }
  }

  const revision = reader.resolveCommit(manifest.nightly.commitSha);
  const {bundle, files, report} = ingestDocumentation(reader, revision,
      {basePath: '/docs/nightly/'});
  recordFiles(files, bundle.assets);
  const nightlyJson = JSON.stringify(bundle) + '\n';
  totalBytes += Buffer.byteLength(nightlyJson);
  writer.writeText(bundlePath(config), nightlyJson);

  const versionSummaries = [];
  for (const entry of manifest.versions) {
    let routes = [];
    if (entry.documentation.available) {
      const versionRevision = reader.resolveCommit(entry.commitSha);
      const versionResult = ingestDocumentation(reader, versionRevision,
          {basePath: `/docs/${entry.routeId}/`});
      recordFiles(versionResult.files, versionResult.bundle.assets);
      const vJson = JSON.stringify(versionResult.bundle) + '\n';
      totalBytes += Buffer.byteLength(vJson);
      writer.writeText(versionBundlePath(config, entry.routeId), vJson);
      routes = summarizeRoutes(versionResult.bundle.documents);
    }
    versionSummaries.push({
      id: entry.routeId,
      tag: entry.tag,
      version: entry.version,
      channel: entry.channel,
      commitSha: entry.commitSha,
      sourceRef: entry.sourceRef,
      available: entry.documentation.available,
      markdownFileCount: entry.documentation.markdownFileCount,
      rootReadmeAvailable: entry.documentation.rootReadmeAvailable,
      releaseVerification: entry.releaseVerification.status,
      publication: entry.publication.status,
      apiReference: entry.apiReference.status,
      routes,
    });
  }

  if (manifest.latest !== null) {
    const latestEntry = manifest.versions.find(
        (entry) => entry.routeId === manifest.latest);
    if (latestEntry && latestEntry.documentation.available) {
      const latestRevision = reader.resolveCommit(latestEntry.commitSha);
      const latestResult = ingestDocumentation(reader, latestRevision,
          {basePath: '/docs/latest/'});
      recordFiles(latestResult.files, latestResult.bundle.assets);
      const latestJson = JSON.stringify(latestResult.bundle) + '\n';
      totalBytes += Buffer.byteLength(latestJson);
      writer.writeText(versionBundlePath(config, 'latest'), latestJson);
    }
  }

  const indexData = {
    schemaVersion: 1,
    latest: manifest.latest,
    nightly: {
      id: 'nightly',
      tag: 'nightly',
      version: 'nightly',
      channel: manifest.nightly.channel,
      commitSha: manifest.nightly.commitSha,
      sourceRef: manifest.nightly.sourceRef,
      available: manifest.nightly.documentation.available,
      markdownFileCount: manifest.nightly.documentation.markdownFileCount,
      rootReadmeAvailable: manifest.nightly.documentation.rootReadmeAvailable,
      releaseVerification: 'development',
      publication: manifest.nightly.publication.status,
      apiReference: manifest.nightly.apiReference.status,
      routes: summarizeRoutes(bundle.documents),
    },
    versions: versionSummaries.reverse(),
    assets: [...allAssets.values()].sort((a, b) =>
      a.name < b.name ? -1 : Number(a.name > b.name)),
  };
  const indexJson = JSON.stringify(indexData) + '\n';
  totalBytes += Buffer.byteLength(indexJson);
  writer.writeText(versionIndexPath(config), indexJson);

  const result = {
    ...report,
    versionsGenerated: versionSummaries.filter((v) => v.available).length,
    totalUniqueAssets: allAssets.size,
    generatedBytes: totalBytes,
  };
  writer.writeText(path.join(config.reportRoot, 'documentation.json'),
      JSON.stringify(result, null, 2) + '\n');
  return result;
}

function main(command) {
  const config = docsConfig();
  if (command === 'generate') {
    const report = generateDocumentation(config);
    console.log(`Imported ${report.documents} documents ` +
        `(${report.docsDirectoryDocuments} under docs/) and ` +
        `${report.uniqueAssets} unique assets from ${report.commitSha}.`);
    console.log(`Rewrote ${report.extensionlessLinks} extensionless links. ` +
        `${report.unresolved.length} unresolved, ${report.blocked.length} blocked. ` +
        `Generated ${report.generatedBytes} bytes.`);
    if (report.unresolved.length || report.blocked.length) {
      console.log('See the managed documentation report for diagnostics.');
    }
  } else if (command === 'validate') {
    const {bundle, size} = validateGenerated(config, validateVersionFile(config));
    console.log(`Validated ${bundle.documents.length} routes and ` +
        `${bundle.assets.length} assets (${size} bytes).`);
  } else {
    throw new Error('Use documentation.js generate or validate.');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) ===
    fileURLToPath(import.meta.url)) {
  try {
    main(process.argv[2]);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
