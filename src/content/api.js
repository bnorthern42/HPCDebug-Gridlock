import fs from 'node:fs';
import path from 'node:path';

const API_ROOT = import.meta.env.DOCS_API_ROOT ||
  path.resolve(process.cwd(), '.work/generated/api');

/** Reads the generated API index without failing when API docs are absent. */
export function loadApiIndex() {
  const indexFile = path.join(API_ROOT, 'index.json');
  if (!fs.existsSync(indexFile)) {
    return {schemaVersion: 1, versions: {}};
  }
  try {
    return JSON.parse(fs.readFileSync(indexFile, 'utf8'));
  } catch {
    return {schemaVersion: 1, versions: {}};
  }
}

/** Reads the generated API manifest for a specific version, or null. */
export function loadApiManifest(versionId) {
  const manifestFile = path.join(API_ROOT, versionId, 'manifest.json');
  if (!fs.existsSync(manifestFile)) {
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  } catch {
    return null;
  }
}

/** Reads a processed MrDocs HTML fragment for a version and relative file. */
export function loadApiPageHtml(versionId, relFile) {
  const pageFile = path.join(API_ROOT, versionId, 'pages', relFile);
  return fs.readFileSync(pageFile, 'utf8');
}
