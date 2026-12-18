import crypto from 'node:crypto';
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
  const redirects = Array.isArray(bundle.redirects) ? bundle.redirects : [];
  const routes = new Set();
  const navLabelsBySection = new Map();
  const bodyHashes = new Map();
  const actualCount =
    bundle.documents.filter((document) =>
      document.sourcePath.startsWith('docs/')).length +
    redirects.filter((redirect) =>
      redirect.sourcePath.startsWith('docs/')).length;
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

    // Check for duplicate navigation labels within the same section.
    const section = item.section || 'user';
    const label = (item.navTitle || item.title || '').trim();
    if (!navLabelsBySection.has(section)) {
      navLabelsBySection.set(section, new Map());
    }
    const sectionLabels = navLabelsBySection.get(section);
    if (sectionLabels.has(label)) {
      throw new Error(
          `Duplicate navigation label "${label}" in ${basePath}${section}/ ` +
          `(${sectionLabels.get(label)} and ${item.sourcePath}).`);
    }
    sectionLabels.set(label, item.sourcePath);

    // Check for duplicate indexed content bodies.
    const bodyHash = crypto.createHash('sha256')
        .update(item.html.trim()).digest('hex');
    if (bodyHashes.has(bodyHash)) {
      throw new Error(
          `Duplicate indexed content in ${basePath}: ` +
          `${bodyHashes.get(bodyHash)} and ${item.sourcePath}.`);
    }
    bodyHashes.set(bodyHash, item.sourcePath);

    // Flag unmapped redirect-only stubs remaining in canonical documents.
    const plain = item.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (plain.length < 450 &&
        /see the canonical|canonical.*lives at/i.test(plain)) {
      throw new Error(
          `Unmapped redirect-only stub in ${basePath}: ${item.sourcePath}.`);
    }
  }

  // Validate compatibility redirects: no broken targets or circular loops.
  const redirectMap = new Map();
  for (const redir of redirects) {
    if (!redir.route || !redir.targetRoute || !redir.to) {
      throw new Error(`Malformed redirect entry in ${basePath}.`);
    }
    if (redir.route === redir.targetRoute) {
      throw new Error(`Circular self-redirect in ${basePath}: ${redir.route}.`);
    }
    if (!routes.has(redir.targetRoute)) {
      throw new Error(
          `Broken redirect in ${basePath}: ${redir.route} -> ${redir.targetRoute}.`);
    }
    redirectMap.set(redir.route, redir.targetRoute);
  }
  for (const start of redirectMap.keys()) {
    const visited = new Set([start]);
    let cur = redirectMap.get(start);
    while (redirectMap.has(cur)) {
      if (visited.has(cur)) {
        throw new Error(`Circular redirect chain in ${basePath}: ${start}.`);
      }
      visited.add(cur);
      cur = redirectMap.get(cur);
    }
  }
}

export function validateGenerated(config, manifest) {
  const boundary = createPathBoundary(config);
  if (manifest.latest === null) {
    throw new Error(
        'No verified latest stable release in manifest. Run pnpm releases:sync first.');
  }
  const latestEntry = manifest.versions.find(
      (entry) => entry.routeId === manifest.latest);
  if (!latestEntry) {
    throw new Error('Manifest latest release does not match a known version.');
  }

  const indexFilename = boundary.resolveOutput(versionIndexPath(config));
  const indexBytes = fs.readFileSync(indexFilename);
  const index = JSON.parse(indexBytes.toString('utf8'));
  if (index.schemaVersion !== 2 || index.latest !== manifest.latest ||
      !index.latestRelease ||
      index.latestRelease.id !== latestEntry.routeId ||
      (index.latestRelease.sourceRef !== 'refs/heads/master' &&
        index.latestRelease.commitSha !== latestEntry.commitSha) ||
      !Array.isArray(index.versions) || !Array.isArray(index.assets)) {
    throw new Error('Generated documentation version index is invalid.');
  }

  const filename = boundary.resolveOutput(bundlePath(config));
  const bytes = fs.readFileSync(filename);
  const bundle = JSON.parse(bytes.toString('utf8'));
  validateBundle(bundle, index.latestRelease.commitSha,
      index.latestRelease.markdownFileCount, '/docs/');

  let totalSize = bytes.length + indexBytes.length;
  const assets = new Map();
  for (const asset of bundle.assets) {
    if (assets.has(asset.name)) {
      throw new Error('Duplicate generated documentation asset.');
    }
    assets.set(asset.name, asset);
    readGeneratedAsset(config, asset);
  }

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
