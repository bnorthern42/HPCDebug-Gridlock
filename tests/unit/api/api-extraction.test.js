import fs from 'node:fs';
import path from 'node:path';
import {expect, test} from 'vitest';

import {createProjectConfig} from '../../../config/project.js';
import {filterCompileCommands} from '../../../tooling/lib/api/meson.js';
import {
  buildMrDocsConfig,
  parseMrDocsLog,
} from '../../../tooling/lib/api/mrdocs.js';
import {
  QT_DOCS_URL,
  rewriteMrDocsHtml,
  routeFromMrDocsFile,
} from '../../../tooling/lib/api/process.js';
import {validateGeneratedApi} from '../../../tooling/lib/api/validate.js';
import {fixture} from '../../helpers/workspace.js';

test('filters compile_commands to deduplicated first-party C++ units', () => {
  const snapshotDir = '/work/snapshots/abc';
  const buildDir = '/work/builds/abc';
  const entries = [
    {directory: buildDir, file: '../../snapshots/abc/src/core/Version.cpp', command: 'clang++'},
    {directory: buildDir, file: '../../snapshots/abc/src/core/Version.cpp', command: 'clang++'},
    {directory: buildDir, file: '../../snapshots/abc/include/gridlock/plugin_api.h', command: 'clang++'},
    {directory: buildDir, file: 'moc_MainWindow.cpp', command: 'clang++'},
    {directory: buildDir, file: 'qrc_resources.cpp', command: 'clang++'},
    {directory: buildDir, file: '../../snapshots/abc/src/core/hpc/pmpi/gridlock_pmpi.c', command: 'clang'},
    {directory: buildDir, file: '../../snapshots/abc/tests/core/test_version.cpp', command: 'clang++'},
    {directory: buildDir, file: '../../snapshots/abc/external/tomlplusplus/toml.cpp', command: 'clang++'},
  ];

  const filtered = filterCompileCommands(entries, snapshotDir);
  expect(filtered.map((e) => e.file)).toEqual([
    '/work/snapshots/abc/src/core/Version.cpp',
    '/work/snapshots/abc/include/gridlock/plugin_api.h',
  ]);
});

test('builds MrDocs configuration with commit-pinned source URL and exclusions', () => {
  const yml = buildMrDocsConfig({
    snapshotDir: '/work/snapshots/sha1',
    compileDbPath: '/work/builds/sha1/compile_commands.json',
    outputDir: '/work/builds/sha1/out',
    repositoryUrl: 'https://github.com/bnorthern42/GridLock',
    commitSha: 'a'.repeat(40),
  });
  expect(yml).toContain('generator: html');
  expect(yml).toContain('embedded: true');
  expect(yml).toContain('file-patterns:');
  expect(yml).toContain("  - '*.hpp'");
  expect(yml).toContain('extract-static: false');
  expect(yml).toContain('extract-anonymous-namespaces: false');
  expect(yml).toContain('inherit-base-members: never');
  expect(yml).toContain('inherit-hidden-friends: never');
  expect(yml).toContain(`base-url: https://github.com/bnorthern42/GridLock/blob/${'a'.repeat(40)}/`);
  expect(yml).toContain("  - 'Q*'");
  expect(yml).toContain("  - '::qt_*'");
  expect(yml).toContain("  - '**::qt_*'");
  expect(yml).toContain("  - 'gridlock::**::qt_*'");
  expect(yml).toContain("  - 'gridlock::**::detail::**'");
  expect(yml).toContain("  - 'ompd_*'");
  expect(yml).toContain("  - 'mqs_*'");
});

test('parses MrDocs extraction counts and fatal errors from log output', () => {
  const log = [
    '/snap/src/Foo.hpp:10:1: fatal error: \'Missing.hpp\' file not found',
    'Extracted 22686 declarations in 39s 14ms',
    '  - regular symbols: 12578',
    '  - dependency symbols: 10108',
    'Generated 12026 pages',
  ].join('\n');
  expect(parseMrDocsLog(log)).toEqual({
    declarations: 22686,
    extractTime: '39s 14ms',
    regularSymbols: 12578,
    dependencySymbols: 10108,
    generatedPages: 12026,
    fatalErrors: ['/snap/src/Foo.hpp:10:1: fatal error: \'Missing.hpp\' file not found'],
  });
});

test('rewrites MrDocs HTML links to versioned API routes and Qt reference URL', () => {
  const existing = new Set(['index.html', 'gridlock/core/ClangdLspClient.html']);
  const html = [
    '<a href="../../index.html">Root</a>',
    '<a href="./ClangdLspClient.html#method">Client</a>',
    '<a href="./QObject.html">QObject</a>',
    '<a href="./MissingSymbol.html">Missing</a>',
    '<a href="https://github.com/bnorthern42/GridLock/blob/abc/src/Foo.hpp#L1">Src</a>',
  ].join('\n');

  const rewritten = rewriteMrDocsHtml(
      html, 'gridlock/core/Foo.html', existing, 'latest');
  expect(routeFromMrDocsFile('index.html')).toBe('');
  expect(routeFromMrDocsFile('gridlock/core.html')).toBe('gridlock/core');
  expect(rewritten).toContain('href="/docs/cpp/"');
  expect(rewritten).toContain('href="/docs/cpp/gridlock/core/ClangdLspClient/#method"');
  expect(rewritten).toContain(`href="${QT_DOCS_URL}"`);
  expect(rewritten).toContain('class="unresolved-reference"');
  expect(rewritten).toContain('href="https://github.com/bnorthern42/GridLock/blob/abc/src/Foo.hpp#L1"');
});

test('validates generated API manifests and verifies HTML files exist', () => {
  const {overrides} = fixture();
  const config = createProjectConfig(overrides);
  const apiDir = path.join(config.generatedRoot, 'api');
  const nightlyPages = path.join(apiDir, 'nightly', 'pages', 'gridlock');
  fs.mkdirSync(nightlyPages, {recursive: true});
  fs.writeFileSync(path.join(apiDir, 'nightly', 'pages', 'index.html'), '<div>API</div>');
  fs.writeFileSync(path.join(nightlyPages, 'Core.html'), '<div>Core</div>');
  fs.writeFileSync(path.join(apiDir, 'nightly', 'manifest.json'), JSON.stringify({
    status: 'generated',
    outputBytes: 24,
    routes: [
      {route: '', file: 'index.html', title: 'C++ API Reference'},
      {route: 'gridlock/Core', file: 'gridlock/Core.html', title: 'gridlock::Core'},
    ],
  }));
  fs.writeFileSync(path.join(apiDir, 'index.json'), JSON.stringify({
    schemaVersion: 1,
    versions: {
      nightly: {status: 'generated'},
      'v0.14.2': {status: 'not-generated'},
    },
  }));

  const result = validateGeneratedApi(config);
  expect(result.totalPages).toBe(2);
  expect(result.totalBytes).toBe(24);
});
