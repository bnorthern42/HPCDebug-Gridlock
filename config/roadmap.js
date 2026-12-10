export const roadmapSnapshotFile = 'engineering-roadmap.json';
export const roadmapStateFile = 'engineering-roadmap-state.json';

export const roadmapWorkbookId =
  '1BQCByILiS0-YorHS-IzsudFXKLujpAnWpdDb4XmpapY';

const workbook = `https://docs.google.com/spreadsheets/d/${roadmapWorkbookId}`;

// Paste the anonymous Google Apps Script deployment's /exec URL here.
export const roadmapLiveEndpoint = '';

export const roadmapSource = Object.freeze({
  name: 'GridLock Parallel IDE — Features & Capabilities Roadmap',
  url: `${workbook}/edit`,
  exportUrl: `${workbook}/export?format=xlsx`,
});

export const roadmapSnapshotPath = `.work/generated/${roadmapSnapshotFile}`;
export const roadmapStatePath = `.work/generated/${roadmapStateFile}`;
