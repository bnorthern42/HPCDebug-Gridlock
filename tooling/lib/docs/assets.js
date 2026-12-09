import {createHash} from 'node:crypto';
import fs from 'node:fs';

import {inspectPath} from '../filesystem/path-resolution.js';

export function contentHash(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

export function validateAssetName(name) {
  if (!/^[a-f0-9]{64}\.(?:png|jpg|gif|webp)$/.test(name)) {
    throw new Error('Invalid generated documentation asset name.');
  }
  return name;
}

export function readAssetBytes(root, asset) {
  const {path, stat} = inspectPath(root, validateAssetName(asset.name));
  if (!stat?.isFile() || stat.nlink !== 1 || stat.size !== asset.size) {
    throw new Error(`Generated documentation asset is invalid: ${asset.name}`);
  }
  const bytes = fs.readFileSync(path);
  if (bytes.length !== asset.size ||
      contentHash(bytes) !== asset.name.split('.')[0]) {
    throw new Error(`Generated documentation asset failed digest: ${asset.name}`);
  }
  return bytes;
}
