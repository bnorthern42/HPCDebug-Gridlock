import fs from 'node:fs';
import path from 'node:path';

import {createProjectConfig} from '../../../config/project.js';
import {createPathBoundary} from '../filesystem/path-boundary.js';
import {isObjectId} from '../git/git-input.js';
import {readAssetBytes, validateAssetName} from './assets.js';
import {documentRoute} from './ingest.js';

export function docsConfig() {
  const source = process.env.GRIDLOCK_SOURCE_ROOT;
  return createProjectConfig(source ? {sourceRoot: source} : undefined);
}

export function bundlePath(config) {
  return path.join(config.generatedRoot, 'documentation.json');
}

export function versionBundlePath(config, versionId) {
  return path.join(config.generatedRoot, 'versions', `${versionId}.json`);
}

export function versionIndexPath(config) {
  return path.join(config.generatedRoot, 'documentation-versions.json');
}

export function assetPath(config, name) {
  return path.join(config.assetRoot, 'documentation', validateAssetName(name));
}

export function readGeneratedAsset(config, asset) {
  const filename = createPathBoundary(config).resolveOutput(
      assetPath(config, asset.name));
  return readAssetBytes(path.dirname(filename), asset);
}

function validateBundle(bundle, expectedCommitSha, expectedCount, basePath) {
  if (bundle.schemaVersion !== 1 ||
      bundle.commitSha !== expectedCommitSha ||
      !Array.isArray(bundle.documents) || !Array.isArray(bundle.assets)) {
    throw new Error(`Generated documentation for ${basePath} does not match manifest.`);
  }
  const routes = new Set();
  const actualCount = bundle.documents.filter((document) =>
    document.sourcePath.startsWith('docs/')).length;
  if (actualCount !== expectedCount) {
    throw new Error(`Generated documentation count for ${basePath} disagrees with manifest.`);
  }
  for (const item of bundle.documents) {
    const route = documentRoute(item.sourcePath);
    const href = basePath + route.split('/')
        .map(encodeURIComponent).join('/') + '/';
    if (routes.has(route) || item.route !== route || item.href !== href ||
        !isObjectId(item.sourceBlob, bundle.commitSha.length) ||
        typeof item.html !== 'string' || !Array.isArray(item.headings)) {
      throw new Error(`Generated documentation for ${basePath} contains an invalid route.`);
    }
    routes.add(route);
  }
}

export function validateGenerated(config, manifest) {
  const boundary = createPathBoundary(config);
  const filename = boundary.resolveOutput(bundlePath(config));
  const bytes = fs.readFileSync(filename);
  const bundle = JSON.parse(bytes.toString('utf8'));
  validateBundle(bundle, manifest.nightly.commitSha,
      manifest.nightly.documentation.markdownFileCount, '/docs/nightly/');

  let totalSize = bytes.length;
  const assets = new Map();
  for (const asset of bundle.assets) {
    if (assets.has(asset.name)) {
      throw new Error('Duplicate generated documentation asset.');
    }
    assets.set(asset.name, asset);
    readGeneratedAsset(config, asset);
  }

  const indexFilename = boundary.resolveOutput(versionIndexPath(config));
  const indexBytes = fs.readFileSync(indexFilename);
  const index = JSON.parse(indexBytes.toString('utf8'));
  if (index.schemaVersion !== 1 || index.latest !== manifest.latest ||
      !Array.isArray(index.versions) || !Array.isArray(index.assets)) {
    throw new Error('Generated documentation version index is invalid.');
  }
  totalSize += indexBytes.length;

  for (const version of manifest.versions) {
    if (!version.documentation.available) {
      continue;
    }
    const vFilename = boundary.resolveOutput(
        versionBundlePath(config, version.routeId));
    const vBytes = fs.readFileSync(vFilename);
    const vBundle = JSON.parse(vBytes.toString('utf8'));
    validateBundle(vBundle, version.commitSha,
        version.documentation.markdownFileCount, `/docs/${version.routeId}/`);
    totalSize += vBytes.length;
  }

  if (manifest.latest !== null) {
    const latestEntry = manifest.versions.find(
        (entry) => entry.routeId === manifest.latest);
    if (!latestEntry) {
      throw new Error('Manifest latest alias does not match a known version.');
    }
    const lFilename = boundary.resolveOutput(versionBundlePath(config, 'latest'));
    const lBytes = fs.readFileSync(lFilename);
    const lBundle = JSON.parse(lBytes.toString('utf8'));
    validateBundle(lBundle, latestEntry.commitSha,
        latestEntry.documentation.markdownFileCount, '/docs/latest/');
    totalSize += lBytes.length;
  }

  const seenAssets = new Set();
  for (const asset of index.assets) {
    if (seenAssets.has(asset.name)) {
      throw new Error('Duplicate asset in documentation version index.');
    }
    seenAssets.add(asset.name);
    readGeneratedAsset(config, asset);
    totalSize += asset.size;
  }

  return {bundle, size: totalSize};
}
