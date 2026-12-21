import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {docsConfig} from '../lib/docs/generated.js';
import {writeCppSymbolsIndex} from '../lib/api/symbols-index.js';

function main() {
  const config = docsConfig();
  const result = writeCppSymbolsIndex(config);
  const note = result.preserved ? ' (preserved existing index)' : '';
  console.log(
      `Wrote ${result.count} C++/Plugin/Testing symbols to ` +
      `${path.relative(config.projectRoot, result.outputPath)} ` +
      `(${result.bytes} bytes)${note}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) ===
    fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
