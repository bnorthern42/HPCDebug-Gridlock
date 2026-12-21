import {loadCppSidebarManifest} from '../../../../content/cpp-sidebar.js';
import {versionIndex} from '../../../../content/documentation.js';
import {isRetainedApiVersion} from '../../../../../tooling/lib/api/retention.js';

export function getStaticPaths() {
  return (versionIndex.versions || [])
      .filter((v) => v.apiReference === 'generated' &&
        isRetainedApiVersion(v.id, versionIndex.versions, versionIndex.latest))
      .map((v) => ({params: {version: v.id}}));
}

export function GET({params}) {
  const {full} = loadCppSidebarManifest(params.version);
  return new Response(JSON.stringify(full || {
    schemaVersion: 1,
    versionId: params.version,
    baseHref: `/docs/${encodeURIComponent(params.version)}/cpp/`,
    pinnedRoot: null,
    domains: [],
    byKind: {types: [], functions: [], enumsAndAliases: []},
  }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}
