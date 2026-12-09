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

export function generateDocumentation(config) {
  const manifest = manifestFor(config);
  const reader = createRepositoryReader(config);
  const revision = reader.resolveCommit(manifest.nightly.commitSha);
  const {bundle, files, report} = ingestDocumentation(reader, revision);
  const writer = createOutputWriter(config);
  for (const asset of files) {
    writer.writeBinary(assetPath(config, asset.name), asset.bytes);
  }
  const json = JSON.stringify(bundle) + '\n';
  const size = Buffer.byteLength(json) +
    files.reduce((total, asset) => total + asset.bytes.length, 0);
  const result = {...report, generatedBytes: size};
  writer.writeText(path.join(config.reportRoot, 'documentation.json'),
      JSON.stringify(result, null, 2) + '\n');
  writer.writeText(bundlePath(config), json);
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
