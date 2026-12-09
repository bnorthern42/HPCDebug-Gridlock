export const repositoryUrl = 'https://github.com/bnorthern42/GridLock';
export const releasesUrl = `${repositoryUrl}/releases`;
export const guideRevision = '85430b7bdf852b4254cb39ecbae4efcd1a8bb275';

export function guideUrl(page) {
  return `${repositoryUrl}/blob/${guideRevision}/docs/${page}.md`;
}
