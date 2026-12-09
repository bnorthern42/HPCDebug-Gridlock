/**
 * Helpers for deriving featured entry points and category grids for
 * documentation landing pages from actual version metadata.
 */

function flattenDocs(groups) {
  const docs = [];
  for (const group of groups || []) {
    for (const doc of group.documents || []) {
      docs.push({...doc, groupTitle: group.title});
    }
  }
  return docs;
}

function findMatchingDoc(docs, patterns, used) {
  for (const pattern of patterns) {
    const match = docs.find((doc) => {
      if (used.has(doc.href)) {
        return false;
      }
      const haystack = `${doc.route || ''} ${doc.title || ''} ${doc.groupTitle || ''}`
          .toLowerCase();
      return pattern.test(haystack);
    });
    if (match) {
      used.add(match.href);
      return match;
    }
  }
  return null;
}

export function buildUserFeatured(groups) {
  const docs = flattenDocs(groups);
  const used = new Set();
  const candidates = [
    {
      patterns: [/quickstart/, /getting-started/, /getting started/],
      title: 'Quickstart',
      description: 'Get your first local or MPI debugging session running.',
      icon: 'rocket',
    },
    {
      patterns: [/installation/, /install/],
      title: 'Installation',
      description: 'Install GridLock on your Linux workstation or cluster.',
      icon: 'download',
    },
    {
      patterns: [/gdb-reference/, /user-manual/, /debugging/],
      title: 'Debugging',
      description: 'Breakpoints, process attachment, GDB/MI, and inspection.',
      icon: 'terminal',
    },
    {
      patterns: [/mpi-diagnostics/, /server-rack/, /openmp/, /parallel/],
      title: 'Parallel computing',
      description: 'Debug MPI ranks, deadlocks, and OpenMP threads.',
      icon: 'network',
    },
  ];

  const featured = [];
  for (const item of candidates) {
    const doc = findMatchingDoc(docs, item.patterns, used);
    if (doc) {
      featured.push({
        title: item.title,
        description: item.description,
        href: doc.href,
        icon: item.icon,
      });
    }
  }
  return featured;
}

export function buildDeveloperFeatured(groups, cppHref = '/docs/cpp/') {
  const docs = flattenDocs(groups);
  const used = new Set();
  const candidates = [
    {
      patterns: [/developer-architecture/, /architecture/],
      title: 'Architecture & Testing',
      description: 'Core subsystems, editor engine, coordinators, and test suites.',
      icon: 'layers',
    },
    {
      patterns: [/plugin-api-hub/, /plugin-architecture/, /plugin-authoring/],
      title: 'Plugin Architecture',
      description: 'Build out-of-tree C99, C++23, and LuaJIT extensions.',
      icon: 'plug',
    },
    {
      patterns: [/plugin-c99/, /plugin-cpp23/, /plugin-lua/],
      title: 'Plugin Interfaces',
      description: 'Host ABI tables, debugger hooks, and declarative UI surfaces.',
      icon: 'code',
    },
  ];

  const featured = [];
  for (const item of candidates) {
    const doc = findMatchingDoc(docs, item.patterns, used);
    if (doc) {
      featured.push({
        title: item.title,
        description: item.description,
        href: doc.href,
        icon: item.icon,
      });
    }
  }

  featured.push({
    title: 'C++ Source Reference',
    description: 'Browse MrDocs namespaces, classes, functions, and source links.',
    href: cppHref,
    icon: 'fileCode',
  });

  return featured.slice(0, 4);
}

export function groupsToCategories(groups) {
  return (groups || [])
      .filter((group) => group.documents && group.documents.length > 0)
      .map((group) => ({
        title: group.title,
        items: group.documents.map((doc) => ({
          title: doc.title,
          href: doc.href,
        })),
      }));
}

export function buildCppFeatured(namespaces = [], baseHref = '/docs/cpp/') {
  const top = (namespaces || [])
      .filter((ns) => ns.route && ns.route.length > 0)
      .slice(0, 4);
  return top.map((ns) => ({
    title: ns.title || ns.route,
    description: 'Explore classes, functions, templates, and pinned source links.',
    href: `${baseHref}${ns.route}/`,
    icon: 'box',
  }));
}
