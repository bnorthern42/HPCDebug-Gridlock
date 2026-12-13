import {loadCppSidebarManifest} from '../../../content/cpp-sidebar.js';

export function GET() {
  const {full} = loadCppSidebarManifest('latest');
  return new Response(JSON.stringify(full || {
    schemaVersion: 1,
    versionId: 'latest',
    baseHref: '/docs/cpp/',
    pinnedRoot: null,
    domains: [],
    byKind: {types: [], functions: [], enumsAndAliases: []},
  }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}
