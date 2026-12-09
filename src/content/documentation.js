import fs from 'node:fs';
import path from 'node:path';

import bundle from '../../.work/generated/documentation.json';
import versionIndexData from '../../.work/generated/documentation-versions.json';

const VERSIONS_DIR = import.meta.env.DOCS_VERSIONS_ROOT ||
  path.resolve(process.cwd(), '.work/generated/versions');

export const documentation = bundle;
export const versionIndex = versionIndexData;

const GROUP_ORDER = [
  'Get Started',
  'User Guide',
  'Parallel Debugging',
  'Analysis',
  'Plugins',
  'Reference',
  'Project',
];

const CANONICAL_GROUPS = new Map([
  // Get Started
  ['docs/Installation-and-Building.md', 'Get Started'],
  ['docs/Quickstart-and-Workflows.md', 'Get Started'],
  ['docs/Tutorials-Walkthrough.md', 'Get Started'],
  ['docs/Gallery.md', 'Get Started'],
  ['README.md', 'Get Started'],
  // User Guide
  ['docs/User-Manual-UI-and-Debugging.md', 'User Guide'],
  ['docs/Configuration-and-Customization.md', 'User Guide'],
  ['docs/View-Modes-and-Layout.md', 'User Guide'],
  ['docs/Vim-Modal-Editing.md', 'User Guide'],
  ['docs/Build-and-Find-in-Files.md', 'User Guide'],
  ['ACCESSIBILITY.md', 'User Guide'],
  // Parallel Debugging
  ['docs/MPI-Diagnostics-and-HPC-Analysis.md', 'Parallel Debugging'],
  ['docs/MPI-Message-Queue-Inspector.md', 'Parallel Debugging'],
  ['docs/Server-Rack-View.md', 'Parallel Debugging'],
  ['docs/OpenMP-OMPD-Inspector.md', 'Parallel Debugging'],
  ['docs/Tutorial-Fortran-OpenMP.md', 'Parallel Debugging'],
  // Analysis
  ['docs/Memory-Reverse-Engineering-and-Profiling.md', 'Analysis'],
  ['docs/Registers-and-SIMD-Inspection.md', 'Analysis'],
  ['docs/Struct-Layout-and-Cache-Line-Inspector.md', 'Analysis'],
  // Plugins
  ['docs/Plugins.md', 'Plugins'],
  ['docs/Plugin-API-Hub.md', 'Plugins'],
  ['docs/Plugin-Authoring.md', 'Plugins'],
  ['docs/Plugin-Authoring-and-UI-Surfaces.md', 'Plugins'],
  ['docs/Plugin-C99-ABI.md', 'Plugins'],
  ['docs/Plugin-C99-ABI-Reference.md', 'Plugins'],
  ['docs/Plugin-CPP23-API.md', 'Plugins'],
  ['docs/Plugin-Lua-API.md', 'Plugins'],
  ['docs/Lua-API.md', 'Plugins'],
  ['docs/Plugin-Architecture-and-Lifecycle.md', 'Plugins'],
  ['docs/plugins/README.md', 'Plugins'],
  ['docs/plugins/c99-api.md', 'Plugins'],
  ['docs/plugins/cpp23-api.md', 'Plugins'],
  ['docs/plugins/lua-api.md', 'Plugins'],
  // Reference
  ['docs/Keyboard-Shortcuts-and-Reference.md', 'Reference'],
  ['docs/GDB-Reference.md', 'Reference'],
  ['docs/Reference-Manual-and-Package-Search.md', 'Reference'],
  // Project
  ['CHANGELOG.md', 'Project'],
  ['docs/ROADMAP.md', 'Project'],
  ['ROADMAP.md', 'Project'],
  ['CONTRIBUTING.md', 'Project'],
  ['docs/Developer-Architecture-and-Testing.md', 'Project'],
  ['CODE_OF_CONDUCT.md', 'Project'],
  ['SECURITY.md', 'Project'],
  ['docs/Stability-Audit.md', 'Project'],
  ['docs/UI-Audit.md', 'Project'],
  ['docs/audits/Stability-Audit-v0.10.0.md', 'Project'],
  ['AGENTS.md', 'Project'],
  ['GEMINI.md', 'Project'],
  ['agent.md', 'Project'],
]);

const CANONICAL_ORDER = new Map(
    [...CANONICAL_GROUPS.keys()].map((sourcePath, index) => [sourcePath, index]));

function classifyGroup(sourcePath) {
  if (CANONICAL_GROUPS.has(sourcePath)) {
    return CANONICAL_GROUPS.get(sourcePath);
  }
  if (!sourcePath.startsWith('docs/')) {
    return 'Project';
  }
  if (/^docs\/hpc_integration\/|mpi|openmp|rack/i.test(sourcePath)) {
    return 'Parallel Debugging';
  }
  if (/^docs\/plugins\/|plugin|lua/i.test(sourcePath)) {
    return 'Plugins';
  }
  if (/^docs\/(architecture|developer|audits)\/|roadmap|audit|testing/i.test(sourcePath)) {
    return 'Project';
  }
  if (/keybinding|shortcut|gdb|reference/i.test(sourcePath)) {
    return 'Reference';
  }
  if (/memory|profil|register|struct|disassembl/i.test(sourcePath)) {
    return 'Analysis';
  }
  if (/quickstart|install|tutorial|getting/i.test(sourcePath)) {
    return 'Get Started';
  }
  return 'User Guide';
}

/** Organizes an existing revision's documents into the seven audit groups. */
export function groupDocuments(documents) {
  const buckets = new Map(GROUP_ORDER.map((title) => [title, []]));
  for (const doc of documents) {
    const group = classifyGroup(doc.sourcePath);
    buckets.get(group).push({
      route: doc.route,
      href: doc.href,
      title: doc.title,
      sourcePath: doc.sourcePath,
    });
  }
  const groups = [];
  for (const title of GROUP_ORDER) {
    const items = buckets.get(title);
    if (!items.length) {
      continue;
    }
    items.sort((a, b) => {
      const orderA = CANONICAL_ORDER.get(a.sourcePath);
      const orderB = CANONICAL_ORDER.get(b.sourcePath);
      if (orderA !== undefined && orderB !== undefined) {
        return orderA - orderB;
      }
      if (orderA !== undefined) {
        return -1;
      }
      if (orderB !== undefined) {
        return 1;
      }
      return a.title.localeCompare(b.title);
    });
    groups.push({title, documents: items});
  }
  return groups;
}

export const documentGroups = groupDocuments(bundle.documents);

/** Returns previous and next document links in sidebar order. */
export function findAdjacentDocuments(groups, currentRoute) {
  if (!currentRoute) {
    return {prev: null, next: null};
  }
  const flat = groups.flatMap(({documents}) => documents);
  const index = flat.findIndex(({route}) => route === currentRoute);
  if (index < 0) {
    return {prev: null, next: null};
  }
  return {
    prev: index > 0 ? flat[index - 1] : null,
    next: index + 1 < flat.length ? flat[index + 1] : null,
  };
}

/** Finds the navigation group title containing the active route. */
export function findDocumentGroup(groups, currentRoute) {
  if (!currentRoute) {
    return null;
  }
  const found = groups.find(({documents}) =>
    documents.some(({route}) => route === currentRoute));
  return found?.title ?? null;
}

/** Loads a generated version bundle from disk at build time. */
export function loadVersionBundle(versionId) {
  if (versionId === 'nightly') {
    return documentation;
  }
  const file = path.join(VERSIONS_DIR, `${versionId}.json`);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function versionHref(versionId, routes, currentRoute) {
  const base = `/docs/${encodeURIComponent(versionId)}/`;
  if (!currentRoute) {
    return base;
  }
  const match = routes.find(({route}) => route === currentRoute);
  if (match) {
    return match.href;
  }
  return `${base}?unavailable=${encodeURIComponent(currentRoute)}`;
}

/** Builds version selector options, retaining currentRoute when present. */
export function buildVersionOptions(currentRoute = null) {
  const options = [];
  const nightlyRoutes = versionIndex.nightly.routes ?? [];
  const nightlyHas = !currentRoute ||
    nightlyRoutes.some(({route}) => route === currentRoute);
  options.push({
    id: 'nightly',
    label: 'Nightly (dev)',
    channel: 'development',
    available: versionIndex.nightly.available,
    hasDocument: nightlyHas,
    href: versionHref('nightly', nightlyRoutes, currentRoute),
  });

  if (versionIndex.latest) {
    const latestEntry = versionIndex.versions.find(
        (v) => v.id === versionIndex.latest);
    if (latestEntry) {
      const latestRoutes = latestEntry.routes.map((r) => ({
        ...r,
        href: `/docs/latest/${r.route.split('/').map(encodeURIComponent).join('/')}/`,
      }));
      const latestHas = !currentRoute ||
        latestRoutes.some(({route}) => route === currentRoute);
      options.push({
        id: 'latest',
        label: `Latest (${latestEntry.tag})`,
        channel: 'stable',
        available: true,
        hasDocument: latestHas,
        href: versionHref('latest', latestRoutes, currentRoute),
      });
    }
  }

  for (const entry of versionIndex.versions) {
    const hasDoc = !currentRoute ||
      entry.routes.some(({route}) => route === currentRoute);
    options.push({
      id: entry.id,
      label: entry.available ? entry.tag : `${entry.tag} (no docs)`,
      channel: entry.channel,
      available: entry.available,
      hasDocument: entry.available && hasDoc,
      href: entry.available ?
        versionHref(entry.id, entry.routes, currentRoute) :
        `/docs/${encodeURIComponent(entry.id)}/${currentRoute ? `?unavailable=${encodeURIComponent(currentRoute)}` : ''}`,
    });
  }
  return options;
}
