/** Public GET endpoint. The build prepends the shared workbook normalizer. */
function doGet() {
  const cache = CacheService.getScriptCache();
  const key = 'roadmap-json-gzip-v2';
  const respond = (body) => ContentService.createTextOutput(body)
      .setMimeType(ContentService.MimeType.JSON);
  const unpack = (value) => Utilities.ungzip(
      Utilities.newBlob(Utilities.base64Decode(value), 'application/gzip'))
      .getDataAsString('UTF-8');
  const cached = cache.get(key);
  if (cached) {
    return respond(unpack(cached));
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) {
    return respond(JSON.stringify({error: 'Roadmap refresh is busy.'}));
  }
  try {
    const refreshed = cache.get(key);
    if (refreshed) {
      return respond(unpack(refreshed));
    }
    const {sheets} = Sheets.Spreadsheets.get(workbookId, {
      fields: 'sheets(properties(title,hidden,sheetType))',
    });
    const names = sheets.map(({properties}) => properties)
        .filter(({hidden, sheetType}) => !hidden && sheetType === 'GRID')
        .map(({title}) => title);
    const {valueRanges} = Sheets.Spreadsheets.Values.batchGet(workbookId, {
      ranges: names.map((title) => "'" + title.replace(/'/g, "''") + "'"),
      valueRenderOption: 'UNFORMATTED_VALUE',
    });
    const retrievedAt = new Date().toISOString();
    const content = normalizeWorkbook(names.map((sheet, index) => ({
      sheet, data: valueRanges[index].values || [],
    })), digest, (sheet) => console.warn(
        'Unsupported public roadmap worksheet structure: ' + JSON.stringify(sheet)));
    const body = JSON.stringify({
      schemaVersion: 1, content, hash: digest(content), retrievedAt,
    });
    const bytes = Utilities.newBlob(body, 'application/json');
    const packed = Utilities.base64Encode(Utilities.gzip(bytes).getBytes());
    // Stay within the browser response limit and the cache's per-key quota.
    if (bytes.getBytes().length > 750_000 || packed.length > 100_000) {
      throw new Error('Roadmap exceeds the public feed size limit.');
    }
    cache.put(key, packed, 45);
    return respond(body);
  } catch (error) {
    console.error(error.message);
    return respond(JSON.stringify({error: 'Roadmap is temporarily unavailable.'}));
  } finally {
    lock.releaseLock();
  }
}

function digest(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
      JSON.stringify(value), Utilities.Charset.UTF_8)
      .map((byte) => (byte & 255).toString(16).padStart(2, '0')).join('');
}
