import {createHash} from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
import {gzipSync, gunzipSync} from 'node:zlib';

import readWorkbook from 'read-excel-file/node';
import {expect, test} from 'vitest';

import {validateLiveRoadmap} from '../../../src/components/roadmap-live.js';
import {contentHash, normalizeWorkbook} from '../../../tooling/lib/roadmap/workbook.js';

const integration = new URL('../../../integrations/google-apps-script/', import.meta.url);
const read = (file) => fs.readFileSync(new URL(file, integration), 'utf8');

test('Apps Script shares XLSX identities and summaries and caches successful reads', async () => {
  const worksheets = await readWorkbook(fs.readFileSync(
      new URL('../../fixtures/roadmap/baseline.xlsx', import.meta.url)));
  const bytes = (value) => ({getBytes: () => Buffer.from(value)});
  const cache = new Map();
  let reads = 0;
  const context = vm.createContext({
    ContentService: {
      MimeType: {JSON: 'application/json'},
      createTextOutput: (body) => ({setMimeType: () => body}),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (key) => cache.get(key),
        put: (key, body, ttl) => {
          expect(ttl).toBe(45);
          cache.set(key, body);
        },
      }),
    },
    LockService: {getScriptLock: () => ({tryLock: () => true, releaseLock() {}})},
    Sheets: {
      Spreadsheets: {
        get: () => ({sheets: [
          ...worksheets.map(({sheet}) => ({properties: {title: sheet, sheetType: 'GRID'}})),
          {properties: {title: 'Private', hidden: true, sheetType: 'GRID'}},
        ]}),
        Values: {batchGet: (id, {ranges}) => {
          reads++;
          expect(id).toBe('fixture');
          expect(ranges).toEqual(worksheets.map(({sheet}) => `'${sheet}'`));
          return {valueRanges: worksheets.map(({data}) => ({values: data}))};
        }},
      },
    },
    Utilities: {
      DigestAlgorithm: {SHA_256: 'sha256'}, Charset: {UTF_8: 'utf8'},
      computeDigest: (_, value) => [...createHash('sha256').update(value).digest()],
      newBlob: bytes,
      gzip: (blob) => bytes(gzipSync(blob.getBytes())),
      ungzip: (blob) => ({
        getDataAsString: () => gunzipSync(blob.getBytes()).toString('utf8'),
      }),
      base64Encode: (value) => value.toString('base64'),
      base64Decode: (value) => Buffer.from(value, 'base64'),
    },
    console,
  });
  vm.runInContext("const workbookId = 'fixture';\n" +
    read('normalization.js').replace(/^export /gm, '') + read('Code.gs'), context);
  const first = vm.runInContext('doGet()', context);
  expect(vm.runInContext('doGet()', context)).toBe(first);
  expect(reads).toBe(1);
  const live = await validateLiveRoadmap(JSON.parse(first));
  expect(live.content).toEqual(normalizeWorkbook(worksheets));
  expect(live.hash).toBe(contentHash(live.content));

  const invalid = JSON.parse(first);
  invalid.content.domains[0].features[0].status = 'Done otherwise';
  await expect(validateLiveRoadmap(invalid)).rejects.toThrow('hash mismatch');
});
