import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {createOutputWriter} from '../lib/filesystem/output-writer.js';
import {docsConfig} from '../lib/docs/generated.js';
import {measureSiteArtifact} from '../lib/docs/site-size.js';

export function checkSiteSize(config, distDir = path.join(config.projectRoot, 'dist')) {
  const report = measureSiteArtifact(distDir);
  const writer = createOutputWriter(config);
  writer.writeText(
      path.join(config.reportRoot, 'site-size.json'),
      JSON.stringify(report, null, 2) + '\n',
  );
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) ===
    fileURLToPath(import.meta.url)) {
  try {
    const report = checkSiteSize(docsConfig());
    console.log(
        `Artifact size: ${report.totalMB} MB (${report.totalBytes} bytes) ` +
        `across ${report.fileCount} files [${report.status.toUpperCase()}].`);
    if (report.status === 'warn') {
      console.warn(
          `WARNING: Site artifact exceeds 800 MB (${report.warnLimitBytes} bytes).`);
    } else if (report.status === 'fail') {
      console.error(
          `ERROR: Site artifact exceeds GitHub Pages 1 GB limit (${report.failLimitBytes} bytes).`);
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
