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
import {optimizeDocsPngAssets} from '../lib/docs/optimize-assets.js';
import {exportStarlightDocs} from '../lib/docs/starlight-export.js';
import {ingestTestingReference} from '../lib/docs/testing-ingest.js';
import {
  matchReleasesWithManifest,
  validateReleasesCache,
} from '../lib/releases/release-cache.js';
import {serializeManifest} from '../lib/versions/version-manifest.js';
import {
  generateVersionManifest,
  validateVersionFile,
} from './discover-versions.js';

function manifestFor(config) {
  const boundary = createPathBoundary(config);
  const filename = boundary.resolveOutput(
      path.join(config.generatedRoot, 'versions.json'));
  let manifest;
  if (fs.existsSync(filename)) {
    try {
      manifest = validateVersionFile(config);
    } catch {
      manifest = generateVersionManifest(config).manifest;
    }
  } else {
    manifest = generateVersionManifest(config).manifest;
  }

  if (manifest.latest === null) {
    const releasesFile = boundary.resolveOutput(
        path.join(config.generatedRoot, 'releases.json'));
    if (fs.existsSync(releasesFile)) {
      const cache = validateReleasesCache(
          JSON.parse(fs.readFileSync(releasesFile, 'utf8')));
      manifest = matchReleasesWithManifest(manifest, cache.releases);
      createOutputWriter(config).writeText(filename, serializeManifest(manifest));
    }
  }
  return manifest;
}

const GENERATOR_CONFIG_HASH = crypto
    .createHash('sha256')
    .update('gridlock-docs-generator-v6-picture-srcset')
    .digest('hex')
    .slice(0, 16);

function summarizeRoutes(documents) {
  return documents.map(({route, legacyRoute, section, category, title, sourcePath, href}) =>
    ({route, legacyRoute, section, category, title, sourcePath, href}));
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
  if (manifest.latest === null) {
    throw new Error(
        'No verified latest stable release found. Run pnpm releases:sync first.');
  }
  const latestEntry = manifest.versions.find(
      (entry) => entry.routeId === manifest.latest);
  if (!latestEntry || !latestEntry.documentation.available) {
    throw new Error(
        `Latest stable release ${manifest.latest} has no available documentation.`);
  }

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

  // Canonical latest stable documentation at /docs/
  let bundle;
  let report;
  const cachedLatest = !force ?
    tryLoadCachedBundle(config, bundlePath(config), latestEntry.commitSha) :
    null;
  if (cachedLatest) {
    bundle = cachedLatest;
    cacheHits++;
    recordFiles([], bundle.assets);
    report = {
      releaseTag: latestEntry.tag,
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
    const revision = reader.resolveCommit(latestEntry.commitSha);
    const ingested = ingestDocumentation(reader, revision,
        {basePath: '/docs/'});
    bundle = {
      ...ingested.bundle,
      releaseTag: latestEntry.tag,
      generatorConfigHash: GENERATOR_CONFIG_HASH,
    };
    report = {releaseTag: latestEntry.tag, ...ingested.report};
    recordFiles(ingested.files, bundle.assets);
    const latestJson = JSON.stringify(bundle) + '\n';
    totalBytes += Buffer.byteLength(latestJson);
    writer.writeText(bundlePath(config), latestJson);
  }
  const latestRevision = reader.resolveCommit(latestEntry.commitSha);
  let starlightRevision = latestRevision;
  let starlightBundle = bundle;
  const isDefaultWorkspace =
    path.resolve(config.workRoot || path.resolve(config.projectRoot, '.work')) ===
    path.resolve(config.projectRoot, '.work');
  if (isDefaultWorkspace) {
    try {
      const masterRev = reader.resolveBranch('master');
      if (masterRev && masterRev.commitSha !== latestRevision.commitSha) {
        const masterIngested = ingestDocumentation(
            reader, masterRev, {basePath: '/docs/'});
        recordFiles(masterIngested.files, masterIngested.bundle.assets);
        starlightRevision = masterRev;
        starlightBundle = {
          ...masterIngested.bundle,
          releaseTag: latestEntry.tag,
        };
      }
    } catch {
      // Fallback to latest verified release if master branch is unavailable.
    }
  }
  exportStarlightDocs(config, reader, starlightRevision, starlightBundle);
  const testingManifest = ingestTestingReference(
      reader, latestRevision, latestEntry.tag);
  writer.writeText(
      path.join(config.generatedRoot, 'testing.json'),
      JSON.stringify(testingManifest, null, 2) + '\n',
  );

  // Historical release bundles at /docs/<version>/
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

  const indexData = {
    schemaVersion: 2,
    latest: manifest.latest,
    latestRelease: {
      id: latestEntry.routeId,
      tag: latestEntry.tag,
      version: latestEntry.version,
      channel: latestEntry.channel,
      commitSha: latestEntry.commitSha,
      sourceRef: latestEntry.sourceRef,
      available: latestEntry.documentation.available,
      markdownFileCount: latestEntry.documentation.markdownFileCount,
      rootReadmeAvailable: latestEntry.documentation.rootReadmeAvailable,
      releaseVerification: latestEntry.releaseVerification.status,
      publication: latestEntry.publication.status,
      apiReference: latestEntry.apiReference.status,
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

async function main(args) {
  const command = args[0];
  const force = args.includes('--force');
  const config = docsConfig();
  if (command === 'generate' || command === 'generate-all') {
    const report = generateDocumentation(config, {force});
    const opt = await optimizeDocsPngAssets(config);
    console.log(
        `Imported ${report.documents} latest stable (${report.releaseTag}) ` +
        `documents and ${report.versionsGenerated} historical versions ` +
        `(cache hits: ${report.cacheHits}, misses: ${report.cacheMisses}).`);
    console.log(`Assets: ${report.totalUniqueAssets} unique from ` +
        `${report.totalAssetReferences} references ` +
        `(saved ${report.deduplicationSavedBytes} bytes).`);
    if (opt.converted > 0) {
      console.log(`Lossless WebP optimization: converted ${opt.converted} PNGs ` +
          `(saved ${(opt.savedBytes / (1024 * 1024)).toFixed(1)} MB).`);
    }
  } else if (command === 'validate') {
    const manifest = manifestFor(config);
    const {bundle, size} = validateGenerated(config, manifest);
    console.log(`Validated ${bundle.documents.length} latest stable documents ` +
        `(${manifest.latest}) and ${bundle.assets.length} assets (${size} bytes).`);
  } else {
    throw new Error('Use documentation.js generate or validate.');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) ===
    fileURLToPath(import.meta.url)) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
