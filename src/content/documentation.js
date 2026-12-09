import fs from 'node:fs';
import path from 'node:path';

import bundle from '../../.work/generated/documentation.json';
import versionIndexData from '../../.work/generated/documentation-versions.json';
import {
  CANONICAL_ORDER,
  classifyDocument,
  DEVELOPER_CATEGORIES,
  sidebarLabel,
  USER_CATEGORIES,
} from '../../tooling/lib/docs/sections.js';

const VERSIONS_DIR = import.meta.env.DOCS_VERSIONS_ROOT ||
  path.resolve(process.cwd(), '.work/generated/versions');

export const documentation = bundle;
export const versionIndex = versionIndexData;

/** Organizes documents for a single audience section ('user' or 'developer'). */
export function groupDocumentsBySection(documents, section) {
  const categoryOrder = section === 'developer' ?
    DEVELOPER_CATEGORIES :
    USER_CATEGORIES;
  const buckets = new Map(categoryOrder.map((title) => [title, []]));

  for (const doc of documents) {
    const classified = doc.section && doc.category ?
      {section: doc.section, category: doc.category} :
      classifyDocument(doc.sourcePath);
    if (classified.section !== section) {
      continue;
    }
    if (!buckets.has(classified.category)) {
      buckets.set(classified.category, []);
    }
    buckets.get(classified.category).push({
      route: doc.route,
      href: doc.href,
      title: doc.navTitle || sidebarLabel(doc.sourcePath, doc.title),
      fullTitle: doc.title,
      sourcePath: doc.sourcePath,
      section: classified.section,
      category: classified.category,
    });
  }

  const groups = [];
  for (const [title, items] of buckets.entries()) {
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

export const userDocumentGroups = groupDocumentsBySection(
    bundle.documents, 'user');
export const developerDocumentGroups = groupDocumentsBySection(
    bundle.documents, 'developer');

/** Returns previous and next document links in contextual sidebar order. */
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
  if (versionId === 'latest' || versionId === versionIndex.latest) {
    return documentation;
  }
  const file = path.join(VERSIONS_DIR, `${versionId}.json`);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function versionHref(versionId, routes, currentRoute, section) {
  const sectionSuffix = section ? `${section}/` : '';
  const base = versionId === 'latest' ?
    `/docs/${sectionSuffix}` :
    `/docs/${encodeURIComponent(versionId)}/${sectionSuffix}`;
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
export function buildVersionOptions(currentRoute = null, section = 'user') {
  const options = [];
  const latestRelease = versionIndex.latestRelease;

  if (latestRelease) {
    const latestRoutes = latestRelease.routes ?? [];
    const latestHas = !currentRoute ||
      latestRoutes.some(({route}) => route === currentRoute);
    options.push({
      id: 'latest',
      label: `Latest (${latestRelease.tag})`,
      channel: 'stable',
      available: true,
      hasDocument: latestHas,
      href: versionHref('latest', latestRoutes, currentRoute, section),
    });
  }

  for (const entry of versionIndex.versions) {
    if (entry.id === versionIndex.latest) {
      continue;
    }
    const hasDoc = !currentRoute ||
      entry.routes.some(({route}) => route === currentRoute);
    const fallbackBase = `/docs/${encodeURIComponent(entry.id)}/${section ? `${section}/` : ''}`;
    options.push({
      id: entry.id,
      label: entry.available ? entry.tag : `${entry.tag} (no docs)`,
      channel: entry.channel,
      available: entry.available,
      hasDocument: entry.available && hasDoc,
      href: entry.available ?
        versionHref(entry.id, entry.routes, currentRoute, section) :
        `${fallbackBase}${currentRoute ? `?unavailable=${encodeURIComponent(currentRoute)}` : ''}`,
    });
  }
  return options;
}
