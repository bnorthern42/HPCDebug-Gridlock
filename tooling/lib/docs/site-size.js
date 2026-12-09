import fs from 'node:fs';
import path from 'node:path';

export const WARN_LIMIT_BYTES = 800 * 1000 * 1000; // 800 MB
export const FAIL_LIMIT_BYTES = 1000 * 1000 * 1000; // 1 GB

function walkDirectory(dir, rootDir, stats) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDirectory(full, rootDir, stats);
    } else if (entry.isFile()) {
      const size = fs.statSync(full).size;
      stats.totalBytes += size;
      stats.fileCount++;
      const rel = path.relative(rootDir, full).split(path.sep);
      const bucket = rel[0] === 'docs' && rel[1] ?
        `docs/${rel[1]}` : rel[0];
      stats.breakdown[bucket] = (stats.breakdown[bucket] ?? 0) + size;
    }
  }
}

/** Evaluates artifact size against 800 MB warning and 1 GB failure limits. */
export function evaluateSiteSize(totalBytes) {
  if (totalBytes > FAIL_LIMIT_BYTES) {
    return 'fail';
  }
  if (totalBytes > WARN_LIMIT_BYTES) {
    return 'warn';
  }
  return 'ok';
}

/** Measures the built static site directory and returns byte breakdown. */
export function measureSiteArtifact(distDir) {
  if (!fs.existsSync(distDir) || !fs.statSync(distDir).isDirectory()) {
    throw new Error(`Build directory does not exist: ${distDir}`);
  }
  const stats = {
    totalBytes: 0,
    fileCount: 0,
    breakdown: {},
  };
  walkDirectory(distDir, distDir, stats);
  const status = evaluateSiteSize(stats.totalBytes);
  return {
    ...stats,
    totalMB: Number((stats.totalBytes / (1000 * 1000)).toFixed(2)),
    status,
    warnLimitBytes: WARN_LIMIT_BYTES,
    failLimitBytes: FAIL_LIMIT_BYTES,
  };
}
