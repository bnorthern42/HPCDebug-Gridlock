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

export function assetPath(config, name) {
  return path.join(config.assetRoot, 'documentation', validateAssetName(name));
}

export function readGeneratedAsset(config, asset) {
  const filename = createPathBoundary(config).resolveOutput(
      assetPath(config, asset.name));
  return readAssetBytes(path.dirname(filename), asset);
}

export function validateGenerated(config, manifest) {
  const filename = createPathBoundary(config).resolveOutput(bundlePath(config));
  const bytes = fs.readFileSync(filename);
  const bundle = JSON.parse(bytes.toString('utf8'));
  if (bundle.schemaVersion !== 1 ||
      bundle.commitSha !== manifest.nightly.commitSha ||
      !Array.isArray(bundle.documents) || !Array.isArray(bundle.assets)) {
    throw new Error('Generated documentation does not match the nightly manifest.');
  }
  const expectedCount = manifest.nightly.documentation.markdownFileCount;
  const routes = new Set();
  const actualCount = bundle.documents.filter((document) =>
    document.sourcePath.startsWith('docs/')).length;
  if (actualCount !== expectedCount) {
    throw new Error('Generated documentation count disagrees with the manifest.');
  }
  for (const item of bundle.documents) {
    const route = documentRoute(item.sourcePath);
    const href = '/docs/nightly/' + route.split('/')
        .map(encodeURIComponent).join('/') + '/';
    if (routes.has(route) || item.route !== route || item.href !== href ||
        !isObjectId(item.sourceBlob, bundle.commitSha.length) ||
        typeof item.html !== 'string' || !Array.isArray(item.headings)) {
      throw new Error('Generated documentation contains an invalid route.');
    }
    routes.add(route);
  }
  const assets = new Set();
  for (const asset of bundle.assets) {
    if (assets.has(asset.name)) {
      throw new Error('Duplicate generated documentation asset.');
    }
    assets.add(asset.name);
    readGeneratedAsset(config, asset);
  }
  return {bundle, size: bytes.length +
    bundle.assets.reduce((sum, asset) => sum + asset.size, 0)};
}
