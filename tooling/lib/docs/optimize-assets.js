import fs from 'node:fs';
import path from 'node:path';

import sharp from 'sharp';

import {createPathBoundary} from '../filesystem/path-boundary.js';
import {contentHash} from './assets.js';
import {
  assetPath,
  bundlePath,
  versionBundlePath,
  versionIndexPath,
} from './generated.js';

const CONCURRENCY = 8;

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;
  async function run() {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      results[idx] = await worker(items[idx], idx);
    }
  }
  const count = Math.min(limit, items.length);
  await Promise.all(Array.from({length: count}, run));
  return results;
}

function replaceAssetUrls(text, renameMap) {
  if (!text || renameMap.size === 0) {
    return text;
  }
  return text.replace(
      /\/docs\/assets\/([a-f0-9]{64}\.(?:png|jpe?g))/gi,
      (match, filename) => {
        const mapped = renameMap.get(filename);
        return mapped ? `/docs/assets/${mapped.name}` : match;
      },
  );
}

function rewriteAssetList(assets, renameMap) {
  if (!Array.isArray(assets) || renameMap.size === 0) {
    return assets;
  }
  const merged = new Map();
  for (const asset of assets) {
    const mapped = renameMap.get(asset.name);
    const updated = mapped ? {
      ...asset,
      name: mapped.name,
      mediaType: mapped.mediaType,
      size: mapped.size,
    } : asset;
    if (!merged.has(updated.name)) {
      merged.set(updated.name, updated);
    } else if (Array.isArray(updated.sourcePaths)) {
      const existing = merged.get(updated.name);
      const sources = new Set([
        ...(existing.sourcePaths || []),
        ...updated.sourcePaths,
      ]);
      existing.sourcePaths = [...sources].sort();
    }
  }
  return [...merged.values()].sort((a, b) =>
    a.name < b.name ? -1 : Number(a.name > b.name));
}

function rewriteBundleFile(filePath, renameMap) {
  if (!fs.existsSync(filePath)) {
    return;
  }
  const bundle = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  let changed = false;
  if (Array.isArray(bundle.assets)) {
    const nextAssets = rewriteAssetList(bundle.assets, renameMap);
    if (nextAssets !== bundle.assets) {
      bundle.assets = nextAssets;
      changed = true;
    }
  }
  if (Array.isArray(bundle.documents)) {
    for (const doc of bundle.documents) {
      const nextHtml = replaceAssetUrls(doc.html, renameMap);
      if (nextHtml !== doc.html) {
        doc.html = nextHtml;
        changed = true;
      }
    }
  }
  if (changed) {
    fs.writeFileSync(filePath, JSON.stringify(bundle) + '\n', 'utf8');
  }
}

function rewriteMarkdownTree(rootDir, renameMap) {
  if (!fs.existsSync(rootDir) || renameMap.size === 0) {
    return;
  }
  for (const entry of fs.readdirSync(rootDir, {withFileTypes: true})) {
    const full = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      rewriteMarkdownTree(full, renameMap);
    } else if (entry.name.endsWith('.md')) {
      const original = fs.readFileSync(full, 'utf8');
      const next = replaceAssetUrls(original, renameMap);
      if (next !== original) {
        fs.writeFileSync(full, next, 'utf8');
      }
    }
  }
}

/**
 * Re-encodes generated documentation PNG/JPEG screenshots to near-lossless
 * WebP (RGB pixel-crisp for dark-mode IDE text, ~43% smaller than lossless
 * WebP) and updates all generated manifests and Starlight Markdown references
 * so the published site stays safely below GitHub Pages artifact limits.
 */
export async function optimizeDocsPngAssets(config) {
  const boundary = createPathBoundary(config);
  const indexFile = boundary.resolveOutput(versionIndexPath(config));
  if (!fs.existsSync(indexFile)) {
    return {converted: 0, savedBytes: 0};
  }
  const index = JSON.parse(fs.readFileSync(indexFile, 'utf8'));
  const activeNames = new Set((index.assets || []).map((a) => a.name));
  const firstAsset = (index.assets || [])[0];
  const assetDir = firstAsset ?
    path.dirname(boundary.resolveOutput(assetPath(config, firstAsset.name))) :
    null;
  const pruneOrphans = () => {
    if (assetDir && fs.existsSync(assetDir)) {
      for (const file of fs.readdirSync(assetDir)) {
        if (!activeNames.has(file)) {
          fs.rmSync(path.join(assetDir, file), {force: true});
        }
      }
    }
  };

  const rasterAssets = (index.assets || []).filter(
      (a) => /\.(png|jpe?g)$/i.test(a.name));
  if (rasterAssets.length === 0) {
    pruneOrphans();
    return {converted: 0, savedBytes: 0};
  }

  const renameMap = new Map();
  let savedBytes = 0;

  await mapLimit(rasterAssets, CONCURRENCY, async (asset) => {
    const srcFile = boundary.resolveOutput(assetPath(config, asset.name));
    if (!fs.existsSync(srcFile)) {
      return;
    }
    const srcBytes = fs.readFileSync(srcFile);
    const isPng = asset.name.toLowerCase().endsWith('.png');
    try {
      const webpBytes = await sharp(srcBytes)
          .webp(isPng ?
            {nearLossless: true, quality: 60, effort: 5} :
            {quality: 88, effort: 5})
          .toBuffer();
      if (webpBytes.length >= srcBytes.length) {
        return;
      }
      const webpName = `${contentHash(webpBytes)}.webp`;
      const webpFile = boundary.resolveOutput(assetPath(config, webpName));
      if (!fs.existsSync(webpFile)) {
        fs.writeFileSync(webpFile, webpBytes);
      }
      renameMap.set(asset.name, {
        name: webpName,
        mediaType: 'image/webp',
        size: webpBytes.length,
      });
      savedBytes += srcBytes.length - webpBytes.length;
    } catch {
      // Keep original image if an asset cannot be transcoded.
    }
  });

  if (renameMap.size === 0) {
    return {converted: 0, savedBytes: 0};
  }

  index.assets = rewriteAssetList(index.assets, renameMap);
  fs.writeFileSync(indexFile, JSON.stringify(index) + '\n', 'utf8');

  rewriteBundleFile(boundary.resolveOutput(bundlePath(config)), renameMap);
  for (const version of index.versions || []) {
    if (version.available) {
      rewriteBundleFile(
          boundary.resolveOutput(versionBundlePath(config, version.id)),
          renameMap,
      );
    }
  }

  const defaultWorkRoot = path.resolve(config.projectRoot, '.work');
  const isDefaultWorkspace =
    path.resolve(config.workRoot || defaultWorkRoot) === defaultWorkRoot;
  const starlightRoot = isDefaultWorkspace ?
    path.resolve(config.projectRoot, 'src/content/docs/docs') :
    path.resolve(config.workRoot, 'starlight-docs/docs');
  rewriteMarkdownTree(starlightRoot, renameMap);

  // Remove superseded PNGs no longer referenced by any bundle.
  const nextActive = new Set((index.assets || []).map((a) => a.name));
  if (assetDir && fs.existsSync(assetDir)) {
    for (const file of fs.readdirSync(assetDir)) {
      if (!nextActive.has(file)) {
        fs.rmSync(path.join(assetDir, file), {force: true});
      }
    }
  }

  return {converted: renameMap.size, savedBytes};
}
