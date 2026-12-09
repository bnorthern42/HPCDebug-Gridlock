import crypto from 'node:crypto';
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

const GENERATOR_CONFIG_HASH = crypto
    .createHash('sha256')
    .update('gridlock-docs-generator-v1')
    .digest('hex')
    .slice(0, 16);

function summarizeRoutes(documents) {
  return documents.map(({route, title, sourcePath, href}) =>
    ({route, title, sourcePath, href}));
}

function tryLoadCachedBundle(config, filePath, expectedCommitSha) {
  const boundary = createPathBoundary(config);
  const resolved = boundary.resolveOutput(filePath);
  if (!fs.existsSync(resolved)) {
    return null;
  }
  try {
    const bundle = JSON.parse(fs.readFileSync(resolved, 'utf8'));
    if (bundle.schemaVersion !== 1 ||
        bundle.commitSha !== expectedCommitSha ||
        bundle.generatorConfigHash !== GENERATOR_CONFIG_HASH) {
      return null;
    }
    for (const asset of bundle.assets ?? []) {
      const assetFile = boundary.resolveOutput(assetPath(config, asset.name));
      if (!fs.existsSync(assetFile)) {
        return null;
      }
    }
    return bundle;
  } catch {
    return null;
  }
}

export function generateDocumentation(config, options = {}) {
  const force = Boolean(options.force);
  const manifest = manifestFor(config);
  const reader = createRepositoryReader(config);
  const writer = createOutputWriter(config);

  const allAssets = new Map();
  let totalBytes = 0;
  let cacheHits = 0;
  let cacheMisses = 0;
  let unoptimizedAssetBytes = 0;
  let totalAssetReferences = 0;

  function recordFiles(files, metadata) {
    for (const asset of files) {
      if (!allAssets.has(asset.name)) {
        writer.writeBinary(assetPath(config, asset.name), asset.bytes);
        totalBytes += asset.bytes.length;
      }
    }
    for (const meta of metadata) {
      const refCount = Math.max(1, meta.sourcePaths?.length ?? 1);
      totalAssetReferences += refCount;
      unoptimizedAssetBytes += (meta.size ?? 0) * refCount;
      if (!allAssets.has(meta.name)) {
        allAssets.set(meta.name, meta);
      }
    }
  }

  let bundle;
  let report;
  const cachedNightly = !force ?
    tryLoadCachedBundle(config, bundlePath(config), manifest.nightly.commitSha) :
    null;
  if (cachedNightly) {
    bundle = cachedNightly;
    cacheHits++;
    recordFiles([], bundle.assets);
    report = {
      commitSha: bundle.commitSha,
      documents: bundle.documents.length,
      docsDirectoryDocuments: bundle.documents.filter(
          (d) => d.sourcePath.startsWith('docs/')).length,
      extensionlessLinks: 0,
      referencedAssetPaths: bundle.assets.reduce(
          (c, a) => c + (a.sourcePaths?.length ?? 0), 0),
      uniqueAssets: bundle.assets.length,
      unresolved: [],
      blocked: [],
    };
  } else {
    cacheMisses++;
    const revision = reader.resolveCommit(manifest.nightly.commitSha);
    const ingested = ingestDocumentation(reader, revision,
        {basePath: '/docs/nightly/'});
    bundle = {...ingested.bundle, generatorConfigHash: GENERATOR_CONFIG_HASH};
    report = ingested.report;
    recordFiles(ingested.files, bundle.assets);
    const nightlyJson = JSON.stringify(bundle) + '\n';
    totalBytes += Buffer.byteLength(nightlyJson);
    writer.writeText(bundlePath(config), nightlyJson);
  }

  const versionSummaries = [];
  for (const entry of manifest.versions) {
    let routes = [];
    if (entry.documentation.available) {
      const vPath = versionBundlePath(config, entry.routeId);
      const cached = !force ?
        tryLoadCachedBundle(config, vPath, entry.commitSha) : null;
      let vBundle;
      if (cached) {
        vBundle = cached;
        cacheHits++;
        recordFiles([], vBundle.assets);
      } else {
        cacheMisses++;
        const versionRevision = reader.resolveCommit(entry.commitSha);
        const versionResult = ingestDocumentation(reader, versionRevision,
            {basePath: `/docs/${entry.routeId}/`});
        vBundle = {
          ...versionResult.bundle,
          generatorConfigHash: GENERATOR_CONFIG_HASH,
        };
        recordFiles(versionResult.files, vBundle.assets);
        const vJson = JSON.stringify(vBundle) + '\n';
        totalBytes += Buffer.byteLength(vJson);
        writer.writeText(vPath, vJson);
      }
      routes = summarizeRoutes(vBundle.documents);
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
      const lPath = versionBundlePath(config, 'latest');
      const cached = !force ?
        tryLoadCachedBundle(config, lPath, latestEntry.commitSha) : null;
      if (cached) {
        cacheHits++;
        recordFiles([], cached.assets);
      } else {
        cacheMisses++;
        const latestRevision = reader.resolveCommit(latestEntry.commitSha);
        const latestResult = ingestDocumentation(reader, latestRevision,
            {basePath: '/docs/latest/'});
        const lBundle = {
          ...latestResult.bundle,
          generatorConfigHash: GENERATOR_CONFIG_HASH,
        };
        recordFiles(latestResult.files, lBundle.assets);
        const latestJson = JSON.stringify(lBundle) + '\n';
        totalBytes += Buffer.byteLength(latestJson);
        writer.writeText(lPath, latestJson);
      }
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

  const deduplicatedAssetBytes = [...allAssets.values()]
      .reduce((sum, a) => sum + (a.size ?? 0), 0);
  const result = {
    ...report,
    generatorConfigHash: GENERATOR_CONFIG_HASH,
    cacheHits,
    cacheMisses,
    versionsGenerated: versionSummaries.filter((v) => v.available).length,
    totalAssetReferences,
    totalUniqueAssets: allAssets.size,
    unoptimizedAssetBytes,
    deduplicatedAssetBytes,
    deduplicationSavedBytes: Math.max(0, unoptimizedAssetBytes - deduplicatedAssetBytes),
    generatedBytes: totalBytes,
  };
  writer.writeText(path.join(config.reportRoot, 'documentation.json'),
      JSON.stringify(result, null, 2) + '\n');
  return result;
}

function main(args) {
  const command = args[0];
  const force = args.includes('--force');
  const config = docsConfig();
  if (command === 'generate' || command === 'generate-all') {
    const report = generateDocumentation(config, {all: command === 'generate-all', force});
    console.log(`Imported ${report.documents} nightly documents and ` +
        `${report.versionsGenerated} historical versions ` +
        `(cache hits: ${report.cacheHits}, misses: ${report.cacheMisses}).`);
    console.log(`Assets: ${report.totalUniqueAssets} unique from ` +
        `${report.totalAssetReferences} references ` +
        `(saved ${report.deduplicationSavedBytes} bytes).`);
  } else if (command === 'validate') {
    const {bundle, size} = validateGenerated(config, validateVersionFile(config));
    console.log(`Validated ${bundle.documents.length} routes and ` +
        `${bundle.assets.length} assets (${size} bytes).`);
  } else {
    throw new Error('Use documentation.js generate, generate-all, or validate.');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) ===
    fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
