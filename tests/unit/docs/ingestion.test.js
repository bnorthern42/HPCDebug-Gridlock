import {expect, test} from 'vitest';

import {ingestDocumentation} from '../../../tooling/lib/docs/ingest.js';

const SHA = 'a'.repeat(40);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0' +
    'lEQVR42mP8/x8AAwMCAO+XcdsAAAAASUVORK5CYII=', 'base64');

function importFixture(documents, assets = {}) {
  const list = [
    ...Object.keys(documents).map((path) => ({path, kind: 'markdown'})),
    ...Object.keys(assets).map((path) => ({path, kind: 'file'})),
  ].map((entry) => ({...entry, objectId: SHA}));
  return ingestDocumentation({
    listTree: () => list,
    readTextFile: (_revision, name) => documents[name],
    readFile: (_revision, name) => assets[name],
  }, {commitSha: SHA});
}

test('rejects colliding documentation routes before output', () => {
  expect(() => importFixture({
    'docs/Guide One.md': '# First',
    'docs/guide-one.md': '# Second',
  })).toThrow(/route collision/i);
});

test('rewrites links and references with queries and GitHub heading fragments',
    () => {
      const {bundle, report} = importFixture({
        'docs/start.md': '# Start\n\n[Guide][a]\n\n' +
          '[a]: nested/Using-GridLock?source=docs#some-options\n\n' +
          '[Missing](nowhere#nope) [Bad fragment](nested/Using-GridLock#gone)',
        'docs/nested/Using-GridLock.md': '# Guide\n\n## Some Options\n\n' +
          '[Back](../start.md#start)\n\n## Some Options',
      });
      const [start, guide] = bundle.documents;
      expect(start.html).toContain(
          'href="/docs/nightly/nested/using-gridlock/?source=docs#some-options"');
      expect(guide.html).toContain('href="/docs/nightly/start/#start"');
      expect(guide.headings.map(({id}) => id))
          .toEqual(['guide', 'some-options', 'some-options-1']);
      expect(report.extensionlessLinks).toBe(2);
      expect(report.unresolved.map(({reason}) => reason))
          .toEqual(['missing-target', 'missing-fragment']);
    });

test('deduplicates referenced committed raster images by byte digest', () => {
  const {bundle, files, report} = importFixture({
    'docs/start.md': '# Start\n\n![One](media/a.png) ![Two](media/b.png)',
  }, {
    'docs/media/a.png': PNG,
    'docs/media/b.png': PNG,
    'docs/media/unreferenced.png': PNG,
  });
  expect(bundle.assets).toHaveLength(1);
  expect(files[0].bytes).toEqual(PNG);
  expect(bundle.assets[0].sourcePaths)
      .toEqual(['docs/media/a.png', 'docs/media/b.png']);
  expect(report.referencedAssetPaths).toBe(2);
  expect(bundle.documents[0].html.split(bundle.assets[0].name)).toHaveLength(3);
});

test('sanitizes HTML and URLs while preserving source code and GFM', () => {
  const {bundle, report} = importFixture({
    'docs/start.md': [
      '# Example', '',
      '<script>throw Error("execute")</script>', '',
      '<img src="data:text/html,bad" onerror="alert(1)">', '',
      '<a href="javascript:alert(1)" onclick="alert(1)">Unsafe</a>', '',
      '<iframe src="https://example.test"></iframe>', '',
      '<details><summary>Proof</summary><strong>Safe</strong></details>', '',
      '{process.exit()}',
      '',
      '| Key | Value |', '| --- | --- |', '| A | B |', '',
      '```js', 'const x = "<script>";', '```',
    ].join('\n'),
  });
  const {html} = bundle.documents[0];
  expect(html).not.toMatch(/<script|<iframe|onerror=|onclick=|javascript:|data:text/);
  expect(html).toContain('<details>');
  expect(html).toContain('<table>');
  expect(html).toContain('class="hljs language-js"');
  expect(html).toContain('{process.exit()}');
  expect(report.blocked).toHaveLength(2);
});
