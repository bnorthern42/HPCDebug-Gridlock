import fs from 'node:fs';
import path from 'node:path';

const ISSUES_FILE = path.resolve(process.cwd(), '.work/generated/issues.json');
const DISCUSSIONS_FILE = path.resolve(
    process.cwd(), '.work/generated/discussions.json');

/** Loads cached GitHub issues snapshot without fabricating data when absent. */
export function loadIssuesSnapshot() {
  if (!fs.existsSync(ISSUES_FILE)) {
    return {
      available: false,
      repository: 'bnorthern42/GridLock',
      syncedAt: null,
      issues: [],
    };
  }
  try {
    const data = JSON.parse(fs.readFileSync(ISSUES_FILE, 'utf8'));
    return {
      available: true,
      repository: data.repository || 'bnorthern42/GridLock',
      syncedAt: data.syncedAt || null,
      issues: Array.isArray(data.issues) ? data.issues : [],
    };
  } catch {
    return {
      available: false,
      repository: 'bnorthern42/GridLock',
      syncedAt: null,
      issues: [],
    };
  }
}

/** Loads cached GitHub Discussions snapshot without fabricating data when absent. */
export function loadDiscussionsSnapshot() {
  if (!fs.existsSync(DISCUSSIONS_FILE)) {
    return {
      available: false,
      repository: 'bnorthern42/GridLock',
      syncedAt: null,
      categories: [],
      selectedCategories: [],
      discussions: [],
    };
  }
  try {
    const data = JSON.parse(fs.readFileSync(DISCUSSIONS_FILE, 'utf8'));
    return {
      available: true,
      repository: data.repository || 'bnorthern42/GridLock',
      syncedAt: data.syncedAt || null,
      categories: Array.isArray(data.categories) ? data.categories : [],
      selectedCategories: Array.isArray(data.selectedCategories) ?
        data.selectedCategories : [],
      discussions: Array.isArray(data.discussions) ? data.discussions : [],
    };
  } catch {
    return {
      available: false,
      repository: 'bnorthern42/GridLock',
      syncedAt: null,
      categories: [],
      selectedCategories: [],
      discussions: [],
    };
  }
}
