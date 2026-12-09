import bundle from '../../.work/generated/documentation.json';

export const documentation = bundle;

const groups = [
  {title: 'Guides', includes: (name) =>
    name.startsWith('docs/') && name.split('/').length === 2},
  {title: 'Plugin notes', includes: (name) => name.startsWith('docs/plugins/')},
  {title: 'Engineering audits', includes: (name) => name.startsWith('docs/audits/')},
  {title: 'Repository documents', includes: (name) => !name.startsWith('docs/')},
];

const claimed = new Set();
export const documentGroups = groups.map(({title, includes}) => {
  const documents = bundle.documents.filter(({sourcePath}) => includes(sourcePath));
  for (const {sourcePath} of documents) {
    claimed.add(sourcePath);
  }
  return {title, documents};
}).filter(({documents}) => documents.length);
const additional = bundle.documents.filter(({sourcePath}) => !claimed.has(sourcePath));
if (additional.length) {
  documentGroups.push({title: 'More documentation', documents: additional});
}
