import fs from 'node:fs';
import path from 'node:path';
import {expect, test} from 'vitest';

import {createProjectConfig} from '../../../config/project.js';
import {generateDocumentation} from '../../../tooling/commands/documentation.js';
import {ingestDocumentation} from '../../../tooling/lib/docs/ingest.js';
import {
  evaluateSiteSize,
  FAIL_LIMIT_BYTES,
  measureSiteArtifact,
  WARN_LIMIT_BYTES,
} from '../../../tooling/lib/docs/site-size.js';
import {createRepositoryReader} from '../../../tooling/lib/git/repository-reader.js';
import {
  DEVELOPMENT_BRANCH,
  gitFixture,
} from '../../helpers/git-repository.js';
import {fixture} from '../../helpers/workspace.js';

test('isolates historical release links and content per revision', () => {
  const {overrides, historical} = gitFixture();
  const reader = createRepositoryReader(overrides);

  const histRev = reader.resolveCommit(historical);
  const v090Docs = ingestDocumentation(reader, histRev, {basePath: '/docs/v0.9.0/'});
  const v010Docs = ingestDocumentation(reader, histRev, {basePath: '/docs/v0.10.0/'});

  const v090Guide = v090Docs.bundle.documents.find((d) => d.route === 'nested/guide');
  const v010Guide = v010Docs.bundle.documents.find((d) => d.route === 'nested/guide');

  expect(v090Guide.href).toBe('/docs/v0.9.0/nested/guide/');
  expect(v010Guide.href).toBe('/docs/v0.10.0/nested/guide/');
  expect(v090Guide.html).toContain('Historical guide');
  expect(v090Guide.html).not.toContain('/docs/v0.10.0/');
});

test('uses incremental cache on repeated generation unless forced', () => {
  const {git, overrides, historical} = gitFixture();
  git(['update-ref', `refs/heads/${DEVELOPMENT_BRANCH}`, historical]);
  for (const tag of git(['tag', '--list']).split(/\r?\n/).filter(Boolean)) {
    git(['update-ref', `refs/tags/${tag}`, historical]);
  }
  const config = createProjectConfig(overrides);

  const first = generateDocumentation(config, {all: true});
  expect(first.cacheMisses).toBeGreaterThan(0);
  expect(first.cacheHits).toBe(0);

  const second = generateDocumentation(config, {all: true});
  expect(second.cacheHits).toBe(first.cacheMisses);
  expect(second.cacheMisses).toBe(0);

  const forced = generateDocumentation(config, {all: true, force: true});
  expect(forced.cacheHits).toBe(0);
  expect(forced.cacheMisses).toBe(first.cacheMisses);
});

test('evaluates site artifact size thresholds accurately', () => {
  expect(evaluateSiteSize(100_000_000)).toBe('ok');
  expect(evaluateSiteSize(WARN_LIMIT_BYTES)).toBe('ok');
  expect(evaluateSiteSize(WARN_LIMIT_BYTES + 1)).toBe('warn');
  expect(evaluateSiteSize(FAIL_LIMIT_BYTES)).toBe('warn');
  expect(evaluateSiteSize(FAIL_LIMIT_BYTES + 1)).toBe('fail');

  const {root} = fixture();
  const distDir = path.join(root, 'dist-sample');
  fs.mkdirSync(path.join(distDir, 'docs', 'nightly'), {recursive: true});
  fs.writeFileSync(path.join(distDir, 'docs', 'nightly', 'index.html'), 'hello');
  const measured = measureSiteArtifact(distDir);
  expect(measured.totalBytes).toBe(5);
  expect(measured.fileCount).toBe(1);
  expect(measured.status).toBe('ok');
  expect(measured.breakdown['docs/nightly']).toBe(5);
});
