export const roadmapSnapshotFile = 'engineering-roadmap.json';
export const roadmapStateFile = 'engineering-roadmap-state.json';

const workbook = 'https://docs.google.com/spreadsheets/d/' +
  '1BQCByILiS0-YorHS-IzsudFXKLujpAnWpdDb4XmpapY';

export const roadmapSource = Object.freeze({
  name: 'GridLock Parallel IDE — Features & Capabilities Roadmap',
  url: `${workbook}/edit`,
  exportUrl: `${workbook}/export?format=xlsx`,
});

export const roadmapSnapshotPath = `.work/generated/${roadmapSnapshotFile}`;
export const roadmapStatePath = `.work/generated/${roadmapStateFile}`;
